import { describe, expect, it } from "vitest";
import { computeStatus, daysUntil, EXPIRING_SOON_DAYS, remainingDays } from "../src/status.js";

// Fixed "now": 2026-06-14 12:00 JST (== 2026-06-14T03:00:00Z).
const NOW = new Date("2026-06-14T03:00:00.000Z");

describe("daysUntil (JST calendar days)", () => {
  it("returns 0 for an expiry later today (JST)", () => {
    // 2026-06-14T10:00Z == 2026-06-14 19:00 JST -> same JST day as NOW.
    expect(daysUntil("2026-06-14T10:00:00.000Z", NOW)).toBe(0);
  });

  it("counts whole days ahead", () => {
    expect(daysUntil("2026-06-24T00:00:00.000Z", NOW)).toBe(10);
  });

  it("is negative for past dates", () => {
    expect(daysUntil("2026-06-13T00:00:00.000Z", NOW)).toBe(-1);
  });

  it("uses JST day boundaries, not UTC", () => {
    // 2026-06-15T16:00Z is 2026-06-16 01:00 JST -> 2 JST days ahead of the 14th.
    expect(daysUntil("2026-06-15T16:00:00.000Z", NOW)).toBe(2);
  });
});

describe("computeStatus", () => {
  it("NO_EXPIRY when expiresAt is null", () => {
    expect(computeStatus(null, NOW)).toBe("NO_EXPIRY");
  });

  it("EXPIRED when in the past", () => {
    expect(computeStatus("2026-06-01T00:00:00.000Z", NOW)).toBe("EXPIRED");
  });

  it("EXPIRING_SOON at the 90-day boundary", () => {
    const at90 = new Date(NOW.getTime() + EXPIRING_SOON_DAYS * 86400000).toISOString();
    expect(computeStatus(at90, NOW)).toBe("EXPIRING_SOON");
  });

  it("VALID just past the threshold", () => {
    const at91 = new Date(NOW.getTime() + (EXPIRING_SOON_DAYS + 1) * 86400000 + 3600000);
    expect(computeStatus(at91.toISOString(), NOW)).toBe("VALID");
  });

  it("EXPIRING_SOON when expiring today (0 days)", () => {
    expect(computeStatus("2026-06-14T10:00:00.000Z", NOW)).toBe("EXPIRING_SOON");
  });

  it("treats unparseable dates as NO_EXPIRY", () => {
    expect(computeStatus("not-a-date", NOW)).toBe("NO_EXPIRY");
  });
});

describe("remainingDays", () => {
  it("returns null when non-expiring", () => {
    expect(remainingDays(null, NOW)).toBeNull();
  });

  it("returns the day count otherwise", () => {
    expect(remainingDays("2026-06-24T00:00:00.000Z", NOW)).toBe(10);
  });
});
