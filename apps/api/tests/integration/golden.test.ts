import { describe, expect, it } from "vitest";

// Hits the DEPLOYED API (set by `make test-integration`). Reads the real,
// public Credly profile — no auth needed since the app is stateless.
const API_URL = process.env.API_URL;
const USERNAME = process.env.CREDLY_FIXTURE_USERNAME ?? "tomohiko-takahashi";

describe.skipIf(!API_URL)("deployed API golden path", () => {
  it("healthz responds", async () => {
    const res = await fetch(`${API_URL}/healthz`);
    expect(res.status).toBe(200);
  });

  it("returns AWS certifications for the fixture profile", async () => {
    const res = await fetch(`${API_URL}/v1/certifications?username=${USERNAME}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.username).toBe(USERNAME);
    expect(Array.isArray(body.certifications)).toBe(true);
    expect(body.certifications.length).toBeGreaterThan(0);
    // Every surfaced cert is AWS-issued and carries a computed status.
    for (const cert of body.certifications) {
      expect(cert.issuer).toContain("Amazon Web Services");
      expect(["VALID", "EXPIRING_SOON", "EXPIRED", "NO_EXPIRY"]).toContain(cert.status);
    }
    expect(body.summary.total).toBe(body.certifications.length);
  });

  it("400 on an invalid username", async () => {
    const res = await fetch(`${API_URL}/v1/certifications?username=%20`);
    expect(res.status).toBe(400);
  });
});
