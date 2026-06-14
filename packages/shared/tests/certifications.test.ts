import { describe, expect, it } from "vitest";
import { buildCertifications, summarize, toCertification } from "../src/certifications.js";
import { parseBadgesPage } from "../src/credlyMap.js";
import type { CredlyBadge } from "../src/types.js";
import { badgesResponse, rawBadge } from "./fixtures.js";

const NOW = new Date("2026-06-14T03:00:00.000Z");

function aws(name: string, issuedAt: string | null, expiresAt: string | null): CredlyBadge {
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

describe("toCertification", () => {
  it("adds derived status and days", () => {
    const cert = toCertification(aws("X", "2023-01-01T00:00:00Z", "2026-06-24T00:00:00Z"), NOW);
    expect(cert.status).toBe("EXPIRING_SOON");
    expect(cert.daysUntilExpiry).toBe(10);
  });
});

describe("buildCertifications", () => {
  it("collapses re-certs, sorts by days remaining, expired first, no-expiry last", () => {
    const certs = buildCertifications(
      [
        aws("Expired Cert", "2020-01-01T00:00:00Z", "2025-01-01T00:00:00Z"),
        aws("Soon Cert", "2023-01-01T00:00:00Z", "2026-07-01T00:00:00Z"),
        aws("Valid Cert", "2024-01-01T00:00:00Z", "2030-01-01T00:00:00Z"),
        aws("Forever Cert", "2024-01-01T00:00:00Z", null),
        // re-cert of "Soon Cert" issued later but expiring further out
        aws("Soon Cert", "2025-06-01T00:00:00Z", "2031-01-01T00:00:00Z"),
      ],
      NOW,
    );
    expect(certs.map((c) => c.name)).toEqual([
      "Expired Cert",
      "Valid Cert",
      "Soon Cert", // latest re-cert wins -> now VALID, far out
      "Forever Cert",
    ]);
    const soon = certs.find((c) => c.name === "Soon Cert")!;
    expect(soon.expiresAt).toBe("2031-01-01T00:00:00Z");
  });
});

describe("summarize", () => {
  it("counts each status bucket", () => {
    const certs = buildCertifications(
      [
        aws("a", "2024-01-01T00:00:00Z", "2025-01-01T00:00:00Z"), // expired
        aws("b", "2024-01-01T00:00:00Z", "2026-07-01T00:00:00Z"), // soon
        aws("c", "2024-01-01T00:00:00Z", "2030-01-01T00:00:00Z"), // valid
        aws("d", "2024-01-01T00:00:00Z", null), // no expiry
      ],
      NOW,
    );
    expect(summarize(certs)).toEqual({
      total: 4,
      valid: 1,
      expiringSoon: 1,
      expired: 1,
      noExpiry: 1,
    });
  });
});

describe("end-to-end from a Credly page", () => {
  it("parses, filters AWS, builds and summarizes", () => {
    const { badges } = parseBadgesPage(
      badgesResponse([
        rawBadge({ name: "AWS Certified Cloud Practitioner", expiresAt: "2028-10-07T00:00:00Z" }),
        rawBadge({ name: "Azure", issuer: "Microsoft", expiresAt: "2026-07-01T00:00:00Z" }),
      ]),
    );
    const certs = buildCertifications(
      badges.filter((b) => b.issuer.includes("Amazon")),
      NOW,
    );
    expect(certs).toHaveLength(1);
    expect(summarize(certs).total).toBe(1);
  });
});
