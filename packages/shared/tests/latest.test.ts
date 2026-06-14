import { describe, expect, it } from "vitest";
import { selectLatestPerName } from "../src/latest.js";
import type { CredlyBadge } from "../src/types.js";

function badge(name: string, issuedAt: string | null, badgeId: string): CredlyBadge {
  return {
    badgeId,
    name,
    issuer: "Amazon Web Services Training and Certification",
    imageUrl: null,
    badgeUrl: null,
    issuedAt,
    expiresAt: null,
  };
}

describe("selectLatestPerName", () => {
  it("keeps the most recently issued badge per certification name", () => {
    const result = selectLatestPerName([
      badge("AWS Certified Solutions Architect – Associate", "2020-03-20T00:00:00Z", "old"),
      badge("AWS Certified Solutions Architect – Associate", "2023-03-20T00:00:00Z", "new"),
      badge("AWS Certified Cloud Practitioner", "2024-05-19T00:00:00Z", "cp"),
    ]);
    const byName = new Map(result.map((b) => [b.name, b.badgeId]));
    expect(result).toHaveLength(2);
    expect(byName.get("AWS Certified Solutions Architect – Associate")).toBe("new");
    expect(byName.get("AWS Certified Cloud Practitioner")).toBe("cp");
  });

  it("treats badges without an issued date as oldest", () => {
    const result = selectLatestPerName([
      badge("X", null, "no-date"),
      badge("X", "2022-01-01T00:00:00Z", "dated"),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]!.badgeId).toBe("dated");
  });

  it("passes distinct names through unchanged", () => {
    const input = [
      badge("A", "2021-01-01T00:00:00Z", "a"),
      badge("B", "2021-01-01T00:00:00Z", "b"),
    ];
    expect(selectLatestPerName(input)).toHaveLength(2);
  });
});
