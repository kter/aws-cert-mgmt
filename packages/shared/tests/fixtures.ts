import { AWS_ISSUER } from "../src/awsIssuer.js";

// A raw badge shaped like Credly's badges.json entries (only the fields we read,
// plus a couple of extras to prove unknown fields are ignored).
export function rawBadge(opts: {
  id?: string | null;
  name?: string | null;
  issuer?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  imageUrl?: string | null;
  url?: string | null;
}): Record<string, unknown> {
  return {
    id: opts.id === undefined ? "badge-" + (opts.name ?? "x") : opts.id,
    issued_at: opts.issuedAt === undefined ? "2024-01-01T00:00:00.000Z" : opts.issuedAt,
    expires_at: opts.expiresAt === undefined ? null : opts.expiresAt,
    image_url: opts.imageUrl === undefined ? "https://img.example/badge.png" : opts.imageUrl,
    url: opts.url === undefined ? "https://www.credly.com/badges/abc" : opts.url,
    accepted_at: "2024-01-02T00:00:00.000Z",
    state: "accepted",
    badge_template:
      opts.name === null ? null : { name: opts.name ?? "AWS Certified Cloud Practitioner" },
    issuer: {
      entities: [{ entity: { name: opts.issuer === undefined ? AWS_ISSUER : opts.issuer } }],
    },
  };
}

/** A realistic single-page badges.json with a mix of AWS and non-AWS badges. */
export function badgesResponse(badges: unknown[], totalPages = 1) {
  return {
    data: badges,
    metadata: { count: badges.length, total_count: badges.length, total_pages: totalPages },
  };
}

/** Snapshot-ish subset of tomohiko-takahashi's real AWS badges (verified live). */
export const TOMOHIKO_AWS_BADGES = [
  rawBadge({
    name: "AWS Certified Machine Learning Engineer – Associate",
    issuedAt: "2025-02-21T00:00:00.000Z",
    expiresAt: "2028-02-20T00:00:00.000Z",
  }),
  rawBadge({
    name: "AWS Certified Cloud Practitioner",
    issuedAt: "2024-05-19T00:00:00.000Z",
    expiresAt: "2028-10-07T00:00:00.000Z",
  }),
  rawBadge({
    name: "AWS Certified Advanced Networking – Specialty",
    issuedAt: "2023-08-29T00:00:00.000Z",
    expiresAt: "2026-08-28T00:00:00.000Z",
  }),
  rawBadge({
    name: "AWS Certified AI Practitioner Early Adopter",
    issuedAt: "2024-12-13T00:00:00.000Z",
    expiresAt: null,
  }),
];
