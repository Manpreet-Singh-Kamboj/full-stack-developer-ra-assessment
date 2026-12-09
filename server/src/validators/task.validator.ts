import { z } from "zod";
import { taskPriority, taskStatus } from "../db/schema";

const title = z.string().trim().min(1, "Title is required").max(200);
const description = z.string().trim().max(2000);
const status = z.enum(taskStatus.enumValues);
const priority = z.enum(taskPriority.enumValues);

export const taskIdSchema = z.object({
  id: z.uuid("Task id must be a valid UUID"),
});

export const createTaskSchema = z.object({
  title,
  description: description.optional(),
  status: status.optional(),
  priority: priority.optional(),
});

export const updateTaskSchema = z
  .object({
    title: title.optional(),
    description: description.nullable().optional(),
    status: status.optional(),
    priority: priority.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "Send at least one field to update");
