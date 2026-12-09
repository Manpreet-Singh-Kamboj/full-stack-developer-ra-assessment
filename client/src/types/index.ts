export type TaskStatus = "todo" | "in-progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  completedAt: string | null;
}

export interface TaskInput {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
}

export interface User {
  id: string;
  email: string;
}

export interface AuthResponse {
  user: User;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  averageCompletionTimeHours: number | null;
}

export interface TaskForecast {
  method: string;
  completedLast28Days: number;
  dailyAverage: number;
  predictedNext7Days: number;
}

export interface FieldIssue {
  field: string;
  message: string;
}
