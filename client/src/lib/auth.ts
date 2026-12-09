import { api, USER_KEY } from "@/lib/api";
import type { AuthResponse, User } from "@/types";

export async function login(email: string, password: string) {
  const { user } = await api<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function register(email: string, password: string) {
  const { user } = await api<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function logout() {
  localStorage.removeItem(USER_KEY);
  await api<void>("/auth/logout", { method: "POST" }).catch(() => {});
}

export function getUser(): User | null {
  const saved = localStorage.getItem(USER_KEY);
  return saved ? (JSON.parse(saved) as User) : null;
}

export function isLoggedIn() {
  return getUser() !== null;
}
