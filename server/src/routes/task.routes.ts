import { Router } from "express";
import * as taskController from "../controllers/task.controller";
import { requireAuth } from "../middleware/auth.middleware";

export const taskRoutes = Router();

taskRoutes.use(requireAuth);

taskRoutes.get("/", taskController.listTasks);
taskRoutes.post("/", taskController.createTask);
taskRoutes.get("/:id", taskController.getTask);
taskRoutes.patch("/:id", taskController.updateTask);
taskRoutes.delete("/:id", taskController.deleteTask);
