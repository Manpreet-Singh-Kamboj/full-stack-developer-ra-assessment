import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { AuthResponse, AuthUser, LoginInput, RegisterInput, TokenType } from "../../types";
import { env } from "../config/env";
import * as refreshTokenRepository from "../repositories/refresh-token.repository";
import * as userRepository from "../repositories/user.repository";
import { AppError } from "../utils/app-error";
import { tokenPayloadSchema } from "../validators/auth.validator";
import { SEVEN_DAYS_MS, SALT_ROUNDS } from "../config/contants";

async function createSession(user: AuthUser): Promise<AuthResponse> {
  const authUser = { id: user.id, email: user.email };
  const claims = { userId: authUser.id, email: authUser.email };

  const refreshTokenId = await refreshTokenRepository.createRefreshToken(
    authUser.id,
    new Date(Date.now() + SEVEN_DAYS_MS),
  );

  return {
    accessToken: jwt.sign({ ...claims, type: "access" }, env.JWT_SECRET, { expiresIn: "15m", algorithm: "HS256" }),
    refreshToken: jwt.sign({ ...claims, type: "refresh" }, env.JWT_SECRET, {
      expiresIn: "7d",
      algorithm: "HS256",
      jwtid: refreshTokenId,
    }),
    user: authUser,
  };
}

function decodeToken(token: string, type: TokenType) {
  const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  const payload = tokenPayloadSchema.parse(decoded);

  if (payload.type !== type) {
    throw new Error(`Expected a ${type} token`);
  }
  return payload;
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const existing = await userRepository.findUserByEmail(input.email);
  if (existing) {
    throw new AppError(409, "This email is already registered");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await userRepository.createUser({ email: input.email, passwordHash });

  return createSession(user);
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const user = await userRepository.findUserByEmail(input.email);
  const passwordMatches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

  if (!user || !passwordMatches) {
    throw new AppError(401, "Invalid email or password");
  }

  return createSession(user);
}

export async function refresh(refreshToken: string): Promise<AuthResponse> {
  let payload;
  try {
    payload = decodeToken(refreshToken, "refresh");
  } catch {
    throw new AppError(401, "Session expired, please log in again");
  }

  const stillValid = payload.jti ? await refreshTokenRepository.deleteRefreshToken(payload.jti) : false;
  if (!stillValid) {
    throw new AppError(401, "Session expired, please log in again");
  }

  return createSession({ id: payload.userId, email: payload.email });
}

export async function logout(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;

  let payload;
  try {
    payload = decodeToken(refreshToken, "refresh");
  } catch {
    return; 
  }

  if (payload.jti) {
    await refreshTokenRepository.deleteRefreshToken(payload.jti);
  }
}

export function verifyToken(accessToken: string): AuthUser {
  const payload = decodeToken(accessToken, "access");
  return { id: payload.userId, email: payload.email };
}
