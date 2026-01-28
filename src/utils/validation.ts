import { badRequest } from "./errors";

export const requireString = (value: unknown, field: string): string => {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw badRequest(`Invalid or missing field: ${field}`);
  }
  return value.trim();
};

export const requireNumber = (value: unknown, field: string): number => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw badRequest(`Invalid or missing field: ${field}`);
  }
  return value;
};

export const optionalString = (value: unknown): string | null => {
  if (value === undefined) {
    return null;
  }
  if (value === null) {
    return null;
  }
  if (typeof value !== "string") {
    throw badRequest("Invalid field type");
  }
  return value.trim();
};

export const requireObject = (
  value: unknown,
  field: string
): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw badRequest(`Invalid or missing field: ${field}`);
  }
  return value as Record<string, unknown>;
};

export const requireEnum = <T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[]
): T => {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw badRequest(`Invalid or missing field: ${field}`);
  }
  return value as T;
};
