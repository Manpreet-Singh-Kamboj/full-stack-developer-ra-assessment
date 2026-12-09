import { z } from "zod";

export const registerSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const tokenPayloadSchema = z.object({
  userId: z.uuid(),
  email: z.email(),
  type: z.enum(["access", "refresh"]),
  jti: z.uuid().optional(), 
});
