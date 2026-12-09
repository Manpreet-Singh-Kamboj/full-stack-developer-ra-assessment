import type { z } from "zod";
import { ApiError } from "@/lib/api";

export type FormErrors = Record<string, string>;

export function zodErrors(error: z.ZodError): FormErrors {
  return Object.fromEntries(error.issues.map((issue) => [issue.path[0], issue.message]));
}

export function apiErrors(error: unknown): FormErrors {
  if (error instanceof ApiError && error.fieldErrors.length > 0) {
    return Object.fromEntries(error.fieldErrors.map((issue) => [issue.field, issue.message]));
  }
  return { form: error instanceof Error ? error.message : "Something went wrong" };
}
