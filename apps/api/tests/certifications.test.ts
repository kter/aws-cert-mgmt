import { CredlyFetchError, CredlyNotFoundError, type CredlyBadge } from "@aws-cert-mgmt/shared";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";

const config = loadConfig({
  ENVIRONMENT: "local",
  CORS_ORIGINS: "*",
  CACHE_MAX_AGE_SECONDS: "300",
});

function awsBadge(name: string, issuedAt: string | null, expiresAt: string | null): CredlyBadge {
  return {
    badgeId: name,
    name,
    issuer: "Amazon Web Services Training and Certification",
    imageUrl: null,
    badgeUrl: null,
    issuedAt,
    expiresAt,
  };
}

function appWith(fetchCertifications: (u: string) => Promise<CredlyBadge[]>) {
  return createApp({ config, fetchCertifications });
}

describe("GET /healthz", () => {
  it("reports ok", async () => {
    const app = appWith(async () => []);
    const res = await app.request("/healthz");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, environment: "local" });
  });
});

describe("GET /v1/certifications", () => {
  it("returns built + summarized certs with Cache-Control", async () => {
    const future = new Date(Date.now() + 400 * 86400000).toISOString();
    const app = appWith(async () => [
      awsBadge("AWS Certified Cloud Practitioner", "2024-01-01T00:00:00Z", future),
    ]);
    const res = await app.request("/v1/certifications?username=tomohiko-takahashi");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
    const body = await res.json();
    expect(body.username).toBe("tomohiko-takahashi");
    expect(body.certifications).toHaveLength(1);
    expect(body.certifications[0].status).toBe("VALID");
    expect(body.summary).toMatchObject({ total: 1, valid: 1 });
    expect(typeof body.fetchedAt).toBe("string");
  });

  it("collapses re-certs and sorts by days remaining", async () => {
    const soon = new Date(Date.now() + 30 * 86400000).toISOString();
    const far = new Date(Date.now() + 800 * 86400000).toISOString();
    const expired = new Date(Date.now() - 10 * 86400000).toISOString();
    const app = appWith(async () => [
      awsBadge("SA Associate", "2020-01-01T00:00:00Z", expired),
      awsBadge("SA Associate", "2024-01-01T00:00:00Z", far), // re-cert wins
      awsBadge("Security", "2023-01-01T00:00:00Z", soon),
    ]);
    const res = await app.request("/v1/certifications?username=someone");
    const body = await res.json();
    expect(body.certifications.map((c: any) => c.name)).toEqual(["Security", "SA Associate"]);
    expect(body.summary.total).toBe(2);
  });

  it("400 on missing username", async () => {
    const app = appWith(async () => []);
    const res = await app.request("/v1/certifications");
    expect(res.status).toBe(400);
  });

  it("400 on invalid username", async () => {
    const app = appWith(async () => []);
    const res = await app.request("/v1/certifications?username=has%20space");
    expect(res.status).toBe(400);
  });

  it("404 when the Credly profile is missing", async () => {
    const app = appWith(async () => {
      throw new CredlyNotFoundError("ghost");
    });
    const res = await app.request("/v1/certifications?username=ghost");
    expect(res.status).toBe(404);
  });

  it("502 when Credly fails", async () => {
    const app = appWith(async () => {
      throw new CredlyFetchError("boom");
    });
    const res = await app.request("/v1/certifications?username=someone");
    expect(res.status).toBe(502);
  });

  it("does not call Credly for invalid usernames", async () => {
    const spy = vi.fn(async () => []);
    const app = appWith(spy);
    await app.request("/v1/certifications?username=a");
    expect(spy).not.toHaveBeenCalled();
  });
});
