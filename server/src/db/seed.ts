import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import type { NewTask, TaskPriority, TaskStatus } from "../../types";
import { db } from "./index";
import { tasks, users } from "./schema";

const DEMO_EMAIL = "demo-user@gmail.com";
const DEMO_PASSWORD = "12345678";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

interface SeedTask {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdDaysAgo: number;
  hoursToComplete?: number; 
}

const SEED_TASKS: SeedTask[] = [
  // Done 
  { title: "Set up project repository", status: "done", priority: "high", createdDaysAgo: 40, hoursToComplete: 3 },
  { title: "Write project README", status: "done", priority: "medium", createdDaysAgo: 35, hoursToComplete: 26 },
  { title: "Design database schema", status: "done", priority: "high", createdDaysAgo: 27, hoursToComplete: 30 },
  { title: "Create login page", description: "Email and password form with validation", status: "done", priority: "high", createdDaysAgo: 25, hoursToComplete: 48 },
  { title: "Add task list filters", status: "done", priority: "medium", createdDaysAgo: 22, hoursToComplete: 20 },
  { title: "Fix date formatting on task table", status: "done", priority: "low", createdDaysAgo: 20, hoursToComplete: 2 },
  { title: "Book team planning meeting", status: "done", priority: "low", createdDaysAgo: 18, hoursToComplete: 1 },
  { title: "Review pull request for stats endpoint", status: "done", priority: "medium", createdDaysAgo: 15, hoursToComplete: 6 },
  { title: "Add dark mode toggle", status: "done", priority: "low", createdDaysAgo: 12, hoursToComplete: 10 },
  { title: "Write tests for task ownership", status: "done", priority: "high", createdDaysAgo: 10, hoursToComplete: 18 },
  { title: "Set up Docker Compose", status: "done", priority: "medium", createdDaysAgo: 8, hoursToComplete: 30 },
  { title: "Prepare sprint demo slides", status: "done", priority: "medium", createdDaysAgo: 5, hoursToComplete: 8 },
  { title: "Update dependencies", status: "done", priority: "low", createdDaysAgo: 3, hoursToComplete: 4 },
  { title: "Reply to design feedback", status: "done", priority: "medium", createdDaysAgo: 2, hoursToComplete: 5 },

  // In progress
  { title: "Build analytics dashboard", description: "Stat cards, chart and forecast", status: "in-progress", priority: "high", createdDaysAgo: 6 },
  { title: "Set up GitLab CI pipeline", status: "in-progress", priority: "high", createdDaysAgo: 4 },
  { title: "Improve error messages on forms", status: "in-progress", priority: "medium", createdDaysAgo: 3 },
  { title: "Research caching for the forecast endpoint", status: "in-progress", priority: "low", createdDaysAgo: 2 },

  // To do
  { title: "Add pagination to task list", status: "todo", priority: "medium", createdDaysAgo: 4 },
  { title: "Write deployment guide", description: "Steps for running the app with Docker", status: "todo", priority: "medium", createdDaysAgo: 3 },
  { title: "Add due dates to tasks", status: "todo", priority: "high", createdDaysAgo: 2 },
  { title: "Measure API response times", status: "todo", priority: "high", createdDaysAgo: 2 },
  { title: "Clean up unused CSS", status: "todo", priority: "low", createdDaysAgo: 1 },
  { title: "Plan next sprint", status: "todo", priority: "medium", createdDaysAgo: 0 },
];

async function seed() {
  const [existing] = await db.select().from(users).where(eq(users.email, DEMO_EMAIL));
  if (existing) {
    console.log(`${DEMO_EMAIL} already exists, nothing to seed`);
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const [user] = await db.insert(users).values({ email: DEMO_EMAIL, passwordHash }).returning();

  const now = Date.now();
  const rows: NewTask[] = SEED_TASKS.map((task) => {
    const createdAt = new Date(now - task.createdDaysAgo * DAY_MS);
    const completedAt = task.hoursToComplete ? new Date(createdAt.getTime() + task.hoursToComplete * HOUR_MS) : null;

    return {
      userId: user.id,
      title: task.title,
      description: task.description ?? null,
      status: task.status,
      priority: task.priority,
      createdAt,
      completedAt,
    };
  });

  await db.insert(tasks).values(rows);

  console.log(`Seeded ${rows.length} tasks for ${DEMO_EMAIL} (password: ${DEMO_PASSWORD})`);
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  });
