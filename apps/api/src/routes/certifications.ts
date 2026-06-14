import {
  buildCertifications,
  CredlyNotFoundError,
  fetchAwsCertifications,
  normalizeUsername,
  summarize,
  type CertificationsResponse,
  type CredlyBadge,
} from "@aws-cert-mgmt/shared";
import { Hono } from "hono";
import type { ApiConfig } from "../config.js";

export type FetchCertifications = (username: string) => Promise<CredlyBadge[]>;

export interface CertRouterDeps {
  config: ApiConfig;
  /** Injectable Credly fetch (defaults to the real public endpoint). */
  fetchCertifications?: FetchCertifications;
}

export function createCertificationsRouter({ config, fetchCertifications }: CertRouterDeps): Hono {
  const fetchImpl: FetchCertifications =
    fetchCertifications ??
    ((username) =>
      fetchAwsCertifications(username, {
        baseUrl: config.credlyBaseUrl,
        timeoutMs: config.credlyTimeoutMs,
      }));

  const router = new Hono();

  router.get("/", async (c) => {
    const username = normalizeUsername(c.req.query("username") ?? "");
    if (!username) {
      return c.json({ error: "invalid or missing username" }, 400);
    }

    let badges: CredlyBadge[];
    try {
      badges = await fetchImpl(username);
    } catch (err) {
      if (err instanceof CredlyNotFoundError) {
        return c.json({ error: "Credly profile not found", username }, 404);
      }
      console.error("credly fetch failed:", err);
      return c.json({ error: "failed to fetch from Credly", username }, 502);
    }

    const certifications = buildCertifications(badges);
    const body: CertificationsResponse = {
      username,
      certifications,
      summary: summarize(certifications),
      fetchedAt: new Date().toISOString(),
    };

    c.header("Cache-Control", `public, max-age=${config.cacheMaxAgeSeconds}`);
    return c.json(body);
  });

  return router;
}
