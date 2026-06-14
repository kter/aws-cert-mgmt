import { normalizeUsername } from "@aws-cert-mgmt/shared";

/** Extract a username from a `/u/<username>` path, or null if it doesn't match. */
export function usernameFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/u\/([^/]+)\/?$/);
  if (!match) return null;
  return normalizeUsername(decodeURIComponent(match[1]!));
}

/** Build the canonical path for a username (trailing slash for static export). */
export function pathForUsername(username: string): string {
  return `/u/${encodeURIComponent(username)}/`;
}

export const USERNAME_STORAGE_KEY = "aws-cert-mgmt:username";
