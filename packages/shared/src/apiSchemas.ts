import { z } from "zod";

// Credly usernames appear in profile URLs like credly.com/users/<username>.
// Allow letters, digits, and . _ - with an alphanumeric start/end.
export const usernameSchema = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(
    /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?$/,
    "Username may contain letters, digits, dots, underscores and hyphens",
  );

/** Parse/normalize a candidate username; returns null when invalid. */
export function normalizeUsername(input: string): string | null {
  const result = usernameSchema.safeParse(input);
  return result.success ? result.data : null;
}
