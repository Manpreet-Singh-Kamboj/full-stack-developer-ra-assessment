import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth.middleware";
import * as taskService from "../services/task.service";
import { createTaskSchema, taskIdSchema, updateTaskSchema } from "../validators/task.validator";

export async function listTasks(req: Request, res: Response) {
  const tasks = await taskService.listTasks(currentUser(req).id);
  res.json(tasks);
}

export async function getTask(req: Request, res: Response) {
  const { id } = taskIdSchema.parse(req.params);
  const task = await taskService.getTask(currentUser(req).id, id);
  res.json(task);
}

export async function createTask(req: Request, res: Response) {
  const input = createTaskSchema.parse(req.body);
  const task = await taskService.createTask(currentUser(req).id, input);
  res.status(201).json(task);
}

export async function updateTask(req: Request, res: Response) {
  const { id } = taskIdSchema.parse(req.params);
  const input = updateTaskSchema.parse(req.body);
  const task = await taskService.updateTask(currentUser(req).id, id, input);
  res.json(task);
}

export async function deleteTask(req: Request, res: Response) {
  const { id } = taskIdSchema.parse(req.params);
  await taskService.deleteTask(currentUser(req).id, id);
  res.status(204).send();
}

export async function getStats(req: Request, res: Response) {
  const stats = await taskService.getStats(currentUser(req).id);
  res.json(stats);
}

export async function getForecast(req: Request, res: Response) {
  const forecast = await taskService.getForecast(currentUser(req).id);
  res.json(forecast);
}
