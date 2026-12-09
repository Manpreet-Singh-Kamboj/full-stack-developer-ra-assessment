import type { CreateTaskInput, Task, TaskChanges, TaskForecast, TaskStats, UpdateTaskInput } from "../../types";
import { LOOKBACK_DAYS, ONE_DAY_MS } from "../config/contants";
import * as taskRepository from "../repositories/task.repository";
import { AppError } from "../utils/app-error";

async function getOwnedTask(userId: string, taskId: string): Promise<Task> {
  const task = await taskRepository.findTaskById(taskId);

  if (!task || task.userId !== userId) {
    throw new AppError(404, "Task not found");
  }

  return task;
}

export function listTasks(userId: string): Promise<Task[]> {
  return taskRepository.findTasksByUser(userId);
}

export function getTask(userId: string, taskId: string): Promise<Task> {
  return getOwnedTask(userId, taskId);
}

export function createTask(userId: string, input: CreateTaskInput): Promise<Task> {
  const status = input.status ?? "todo";

  return taskRepository.insertTask({
    ...input,
    userId,
    status,
    completedAt: status === "done" ? new Date() : null,
  });
}

export async function updateTask(userId: string, taskId: string, input: UpdateTaskInput): Promise<Task> {
  const task = await getOwnedTask(userId, taskId);
  const changes: TaskChanges = { ...input };

  if (input.status && input.status !== task.status) {
    changes.completedAt = input.status === "done" ? new Date() : null;
  }

  return taskRepository.updateTask(task.id, changes);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const task = await getOwnedTask(userId, taskId);
  await taskRepository.deleteTask(task.id);
}

export async function getStats(userId: string): Promise<TaskStats> {
  const tasks = await taskRepository.findTasksByUser(userId);
  const doneTasks = tasks.filter((task) => task.status === "done");

  let totalCompletionMs = 0;
  for (const task of doneTasks) {
    if (task.completedAt) {
      totalCompletionMs += task.completedAt.getTime() - task.createdAt.getTime();
    }
  }

  const averageMs = doneTasks.length > 0 ? totalCompletionMs / doneTasks.length : null;

  return {
    total: tasks.length,
    completed: doneTasks.length,
    pending: tasks.length - doneTasks.length,
    averageCompletionTimeHours: averageMs === null ? null : Number((averageMs / 3600000).toFixed(2)),
  };
}

export async function getForecast(userId: string): Promise<TaskForecast> {
  const since = new Date(Date.now() - LOOKBACK_DAYS * ONE_DAY_MS);
  const completedLast28Days = await taskRepository.countCompletedSince(userId, since);

  const dailyAverage = completedLast28Days / LOOKBACK_DAYS;

  return {
    method: "28-day moving average",
    completedLast28Days,
    dailyAverage: Number(dailyAverage.toFixed(2)),
    predictedNext7Days: Math.round(dailyAverage * 7),
  };
}
