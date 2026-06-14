import { filterAwsBadges, parseBadgesPage } from "./credlyMap";
import type { CredlyBadge } from "./types";

export const DEFAULT_CREDLY_BASE_URL = "https://www.credly.com";

// A browser-like UA; Credly's public endpoint can be picky about default agents.
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) " +
  "Chrome/126.0.0.0 Safari/537.36 aws-cert-mgmt/0.1";

/** The Credly profile/username could not be found (HTTP 404). */
export class CredlyNotFoundError extends Error {
  constructor(public readonly username: string) {
    super(`Credly profile not found: ${username}`);
    this.name = "CredlyNotFoundError";
  }
}

/** Any other failure talking to Credly (network, timeout, 5xx, etc.). */
export class CredlyFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CredlyFetchError";
  }
}

export interface FetchOptions {
  /** Injectable for tests; defaults to global fetch. */
  fetchImpl?: typeof fetch;
  /** Override Credly base URL (tests). */
  baseUrl?: string;
  /** Safety cap on pages fetched. */
  maxPages?: number;
  /** Per-request timeout in ms. */
  timeoutMs?: number;
}

function badgesUrl(baseUrl: string, username: string, page: number): string {
  return `${baseUrl}/users/${encodeURIComponent(username)}/badges.json?page=${page}`;
}

async function fetchPage(
  fetchImpl: typeof fetch,
  url: string,
  username: string,
  timeoutMs: number,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: controller.signal,
    });
  } catch (err) {
    throw new CredlyFetchError(`Failed to reach Credly: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 404) throw new CredlyNotFoundError(username);
  if (!res.ok) throw new CredlyFetchError(`Credly returned HTTP ${res.status}`);

  try {
    return await res.json();
  } catch {
    throw new CredlyFetchError("Credly returned a non-JSON response");
  }
}

/**
 * Fetch a user's AWS certification badges from Credly's public endpoint,
 * following pagination. Throws CredlyNotFoundError / CredlyFetchError.
 */
export async function fetchAwsCertifications(
  username: string,
  options: FetchOptions = {},
): Promise<CredlyBadge[]> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl ?? DEFAULT_CREDLY_BASE_URL;
  const maxPages = options.maxPages ?? 10;
  const timeoutMs = options.timeoutMs ?? 10_000;

  const all: CredlyBadge[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const json = await fetchPage(
      fetchImpl,
      badgesUrl(baseUrl, username, page),
      username,
      timeoutMs,
    );
    const { badges, totalPages: tp } = parseBadgesPage(json);
    all.push(...badges);
    totalPages = tp;
    page += 1;
  } while (page <= totalPages && page <= maxPages);

  return filterAwsBadges(all);
}
