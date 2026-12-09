import type { CookieOptions, Request, Response } from "express";
import type { AuthResponse } from "../../types";
import { currentUser } from "../middleware/auth.middleware";
import * as authService from "../services/auth.service";
import { AppError } from "../utils/app-error";
import { loginSchema, registerSchema } from "../validators/auth.validator";
import { FIFTEEN_MINUTES_MS, SEVEN_DAYS_MS } from "../config/contants";



function cookieOptions(req: Request): CookieOptions {
  return { httpOnly: true, sameSite: "lax", secure: req.secure };
}

function setAuthCookies(req: Request, res: Response, { accessToken, refreshToken }: AuthResponse) {
  res.cookie("token", accessToken, { ...cookieOptions(req), maxAge: FIFTEEN_MINUTES_MS });
  res.cookie("refreshToken", refreshToken, { ...cookieOptions(req), path: "/auth", maxAge: SEVEN_DAYS_MS });
}

export async function register(req: Request, res: Response) {
  const input = registerSchema.parse(req.body);
  const result = await authService.register(input);
  setAuthCookies(req, res, result);
  res.status(201).json({ user: result.user });
}

export async function login(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const result = await authService.login(input);
  setAuthCookies(req, res, result);
  res.json({ user: result.user });
}

export async function refresh(req: Request, res: Response) {
  const refreshToken: string | undefined = req.cookies.refreshToken;
  if (!refreshToken) {
    throw new AppError(401, "Not logged in");
  }

  const result = await authService.refresh(refreshToken);
  setAuthCookies(req, res, result);
  res.json({ user: result.user });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.cookies.refreshToken);
  res.clearCookie("token", cookieOptions(req));
  res.clearCookie("refreshToken", { ...cookieOptions(req), path: "/auth" });
  res.status(204).send();
}

export function me(req: Request, res: Response) {
  res.json(currentUser(req));
}
