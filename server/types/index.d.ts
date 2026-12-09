import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { z } from "zod";
import type { tasks, users } from "../src/db/schema";
import type { loginSchema, registerSchema } from "../src/validators/auth.validator";
import type { createTaskSchema, updateTaskSchema } from "../src/validators/task.validator";

export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;

export type Task = InferSelectModel<typeof tasks>;
export type NewTask = InferInsertModel<typeof tasks>;
export type TaskStatus = Task["status"];
export type TaskPriority = Task["priority"];

export type TaskChanges = Partial<Pick<NewTask, "title" | "description" | "status" | "priority" | "completedAt">>;

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export type TokenType = "access" | "refresh";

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

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
