import type { NextFunction, Request, Response } from "express";
import type { AuthUser } from "../../types";
import { verifyToken } from "../services/auth.service";
import { AppError } from "../utils/app-error";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token: string | undefined = req.cookies.token;

  if (!token) {
    throw new AppError(401, "Not logged in");
  }

  try {
    req.user = verifyToken(token);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  next();
}

export function currentUser(req: Request): AuthUser {
  if (!req.user) {
    throw new AppError(401, "Not authenticated");
  }
  return req.user;
}
