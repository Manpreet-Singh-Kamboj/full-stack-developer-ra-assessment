import { and, desc, eq, gte } from "drizzle-orm";
import type { NewTask, Task, TaskChanges } from "../../types";
import { db } from "../db";
import { tasks } from "../db/schema";

export async function findTasksByUser(userId: string): Promise<Task[]> {
  return db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(desc(tasks.createdAt));
}

export async function findTaskById(id: string): Promise<Task | undefined> {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
  return task;
}

export async function insertTask(data: NewTask): Promise<Task> {
  const [task] = await db.insert(tasks).values(data).returning();
  return task;
}

export async function updateTask(id: string, changes: TaskChanges): Promise<Task> {
  const [task] = await db.update(tasks).set(changes).where(eq(tasks.id, id)).returning();
  return task;
}

export async function deleteTask(id: string): Promise<void> {
  await db.delete(tasks).where(eq(tasks.id, id));
}

export async function countCompletedSince(userId: string, since: Date): Promise<number> {
  return db.$count(tasks, and(eq(tasks.userId, userId), gte(tasks.completedAt, since)));
}
