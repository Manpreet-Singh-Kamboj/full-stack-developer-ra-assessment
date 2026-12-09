import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { env } from "../src/config/env";
import { db } from "../src/db";
import { users } from "../src/db/schema";

const API_URL = process.env.BENCHMARK_API_URL ?? "http://localhost:4000";
const PASSWORD = "12345678";
const BENCHMARK_EMAIL = "benchmark-user@example.com";
const OTHER_EMAIL = "benchmark-other@example.com";
const BENCHMARK_USER_TASKS = 200_000;
const OTHER_USER_TASKS = 300_000;
const WARMUP_REQUESTS = 20;
const MEASURED_REQUESTS = 200;

const dbHost = new URL(env.DATABASE_URL).hostname;
if (!["db", "localhost", "127.0.0.1"].includes(dbHost)) {
  console.error(`Refusing to add benchmark data to ${dbHost}. Run this against the Docker database.`);
  process.exit(1);
}

async function createUserWithTasks(email: string, taskCount: number) {
  const [existing] = await db.select().from(users).where(eq(users.email, email));
  if (existing) return existing.id;

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const [user] = await db.insert(users).values({ email, passwordHash }).returning();

  await db.execute(sql`
    insert into tasks (user_id, title, status, priority, created_at, completed_at)
    select
      ${user.id},
      'Benchmark task ' || i,
      (case i % 3 when 0 then 'done' when 1 then 'todo' else 'in-progress' end)::task_status,
      (case i % 3 when 0 then 'high' when 1 then 'medium' else 'low' end)::task_priority,
      now() - ((i % 730) + 1) * interval '1 day',
      case when i % 3 = 0 then now() - ((i % 730) + 1) * interval '1 day' + interval '5 hours' end
    from generate_series(1, ${taskCount}) as i
  `);
  return user.id;
}

async function login(): Promise<string> {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: BENCHMARK_EMAIL, password: PASSWORD }),
  });
  const tokenCookie = res.headers.getSetCookie().find((cookie) => cookie.startsWith("token="));
  if (!tokenCookie) throw new Error(`Login failed with status ${res.status}`);
  return tokenCookie.split(";")[0];
}

async function timeRequest(cookie: string): Promise<number> {
  const start = performance.now();
  const res = await fetch(`${API_URL}/forecast`, { headers: { Cookie: cookie } });
  await res.json();
  return performance.now() - start;
}

function percentile(sorted: number[], p: number) {
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

async function main() {
  console.log("Preparing dataset...");
  const userId = await createUserWithTasks(BENCHMARK_EMAIL, BENCHMARK_USER_TASKS);
  await createUserWithTasks(OTHER_EMAIL, OTHER_USER_TASKS);
  await db.execute(sql`vacuum analyze tasks`);

  const [{ count }] = await db.execute<{ count: number }>(sql`select count(*)::int as count from tasks`);
  const indexes = await db.execute<{ indexname: string }>(
    sql`select indexname from pg_indexes where tablename = 'tasks' order by indexname`,
  );

  const since = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();
  const [explain] = await db.execute<{ "QUERY PLAN": [{ Plan: { Plans?: [{ "Node Type": string }] }; "Execution Time": number }] }>(
    sql`explain (analyze, format json) select count(*) from tasks where user_id = ${userId} and completed_at >= ${since}`,
  );
  const plan = explain["QUERY PLAN"][0];

  const cookie = await login();
  for (let i = 0; i < WARMUP_REQUESTS; i++) await timeRequest(cookie);

  const times: number[] = [];
  for (let i = 0; i < MEASURED_REQUESTS; i++) times.push(await timeRequest(cookie));
  times.sort((a, b) => a - b);

  const average = times.reduce((sum, t) => sum + t, 0) / times.length;
  const format = (ms: number) => `${ms.toFixed(2)} ms`;

  console.log(`
Tasks in table:      ${count.toLocaleString()} (${BENCHMARK_USER_TASKS.toLocaleString()} belong to the benchmark user)
Indexes on tasks:    ${indexes.map((row) => row.indexname).join(", ")}
Query plan:          ${plan.Plan.Plans?.[0]["Node Type"] ?? "unknown"}
Query time (DB):     ${format(plan["Execution Time"])}

GET /forecast, ${MEASURED_REQUESTS} requests after ${WARMUP_REQUESTS} warm-up:
  average  ${format(average)}
  p50      ${format(percentile(times, 50))}
  p95      ${format(percentile(times, 95))}
  min/max  ${format(times[0])} / ${format(times[times.length - 1])}
`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Benchmark failed:", error);
    process.exit(1);
  });
