import { api } from "@/lib/api";
import type { Task, TaskInput } from "@/types";

export function createTask(input: TaskInput) {
  return api<Task>("/tasks", { method: "POST", body: JSON.stringify(input) });
}

export function updateTask(id: string, input: Partial<TaskInput>) {
  return api<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function deleteTask(id: string) {
  return api<void>(`/tasks/${id}`, { method: "DELETE" });
}
