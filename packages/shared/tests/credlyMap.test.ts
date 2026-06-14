import { describe, expect, it } from "vitest";
import { filterAwsBadges, mapBadge, parseBadgesPage } from "../src/credlyMap.js";
import { badgesResponse, rawBadge, TOMOHIKO_AWS_BADGES } from "./fixtures.js";

describe("mapBadge", () => {
  it("maps the fields we care about and ignores unknown ones", () => {
    const badge = mapBadge(
      rawBadge({
        id: "abc123",
        name: "AWS Certified Developer – Associate",
        issuedAt: "2020-11-07T00:00:00.000Z",
        expiresAt: "2028-10-07T00:00:00.000Z",
        imageUrl: "https://img/x.png",
        url: "https://www.credly.com/badges/abc123",
      }),
    );
    expect(badge).toEqual({
      badgeId: "abc123",
      name: "AWS Certified Developer – Associate",
      issuer: "Amazon Web Services Training and Certification",
      imageUrl: "https://img/x.png",
      badgeUrl: "https://www.credly.com/badges/abc123",
      issuedAt: "2020-11-07T00:00:00.000Z",
      expiresAt: "2028-10-07T00:00:00.000Z",
    });
  });

  it("returns null when id or name is missing", () => {
    expect(mapBadge(rawBadge({ id: null }))).toBeNull();
    expect(mapBadge(rawBadge({ name: null }))).toBeNull();
  });

  it("returns null for non-object / garbage input", () => {
    expect(mapBadge("nope")).toBeNull();
    expect(mapBadge(null)).toBeNull();
    expect(mapBadge(42)).toBeNull();
  });

  it("keeps expires_at null for non-expiring badges", () => {
    const badge = mapBadge(rawBadge({ name: "X", expiresAt: null }));
    expect(badge?.expiresAt).toBeNull();
  });
});

describe("parseBadgesPage", () => {
  it("parses a page and reads total_pages from metadata", () => {
    const page = parseBadgesPage(badgesResponse(TOMOHIKO_AWS_BADGES, 1));
    expect(page.badges).toHaveLength(4);
    expect(page.totalPages).toBe(1);
  });

  it("defaults total_pages to 1 when absent or invalid", () => {
    expect(parseBadgesPage({ data: [] }).totalPages).toBe(1);
    expect(parseBadgesPage({ data: [], metadata: { total_pages: 0 } }).totalPages).toBe(1);
  });

  it("skips unparseable entries but keeps good ones", () => {
    const page = parseBadgesPage(
      badgesResponse([rawBadge({ name: "Good" }), { junk: true }, "string-entry"]),
    );
    expect(page.badges.map((b) => b.name)).toEqual(["Good"]);
  });

  it("returns an empty page for completely broken payloads", () => {
    expect(parseBadgesPage("not json-ish")).toEqual({ badges: [], totalPages: 1 });
    expect(parseBadgesPage(null)).toEqual({ badges: [], totalPages: 1 });
    expect(parseBadgesPage({})).toEqual({ badges: [], totalPages: 1 });
  });
});

describe("filterAwsBadges", () => {
  it("keeps only AWS Training and Certification badges", () => {
    const { badges } = parseBadgesPage(
      badgesResponse([
        rawBadge({ name: "AWS Certified Cloud Practitioner" }),
        rawBadge({ name: "Microsoft Certified: Azure", issuer: "Microsoft" }),
        rawBadge({ name: "GCP ACE", issuer: "Google Cloud" }),
      ]),
    );
    const aws = filterAwsBadges(badges);
    expect(aws.map((b) => b.name)).toEqual(["AWS Certified Cloud Practitioner"]);
  });

  it("matches the issuer case-insensitively", () => {
    const badge = mapBadge(
      rawBadge({ name: "X", issuer: "amazon web services training and certification" }),
    );
    expect(filterAwsBadges([badge!])).toHaveLength(1);
  });
});
