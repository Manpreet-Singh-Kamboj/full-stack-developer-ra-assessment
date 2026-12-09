import { Router } from "express";
import { getForecast, getStats } from "../controllers/task.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { authRoutes } from "./auth.routes";
import { taskRoutes } from "./task.routes";

export const routes = Router();

routes.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

routes.use("/auth", authRoutes);
routes.use("/tasks", taskRoutes);
routes.get("/stats", requireAuth, getStats);
routes.get("/forecast", requireAuth, getForecast);
