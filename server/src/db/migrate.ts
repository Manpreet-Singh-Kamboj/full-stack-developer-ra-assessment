import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { env } from "../config/env";

async function runMigrations() {
  const client = postgres(env.DATABASE_URL, { max: 1 });

  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  await client.end();

  console.log("Migrations applied");
}

runMigrations().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
