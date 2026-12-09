import type { FieldIssue } from "@/types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const USER_KEY = "user";

export class ApiError extends Error {
  status: number;
  fieldErrors: FieldIssue[];

  constructor(status: number, message: string, fieldErrors: FieldIssue[] = []) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function send(path: string, options: RequestInit = {}) {
  return fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  }).catch(() => {
    throw new ApiError(0, "Can't reach the server. Please try again later.");
  });
}

let refreshing: Promise<Response> | null = null;

function refreshSession() {
  refreshing ??= send("/auth/refresh", { method: "POST" }).finally(() => (refreshing = null));
  return refreshing;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res = await send(path, options);

  if (res.status === 401 && !path.startsWith("/auth")) {
    const refreshed = await refreshSession();
    if (refreshed.ok) {
      res = await send(path, options);
    } else {
      localStorage.removeItem(USER_KEY);
      window.location.href = "/login";
    }
  }

  const body = res.status === 204 ? undefined : await res.json();

  if (!res.ok) {
    throw new ApiError(res.status, body.message, body.errors);
  }
  return body as T;
}
