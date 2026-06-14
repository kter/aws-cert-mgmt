import type { CertStatus } from "./types";

/** A certification within this many days of expiry is flagged EXPIRING_SOON. */
export const EXPIRING_SOON_DAYS = 90;

// JST is a fixed UTC+9 offset (no DST), so we can shift and floor to a civil day.
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function jstDayIndex(d: Date): number {
  return Math.floor((d.getTime() + JST_OFFSET_MS) / DAY_MS);
}

/**
 * Whole days from "now" until the expiry date, counted by JST calendar days.
 * 0 means it expires today; negative means already expired.
 */
export function daysUntil(expiresAt: string, now: Date = new Date()): number {
  const exp = new Date(expiresAt);
  if (Number.isNaN(exp.getTime())) return Number.NaN;
  return jstDayIndex(exp) - jstDayIndex(now);
}

/** Derive a status from an expiry date (null = non-expiring). */
export function computeStatus(expiresAt: string | null, now: Date = new Date()): CertStatus {
  if (!expiresAt) return "NO_EXPIRY";
  const days = daysUntil(expiresAt, now);
  if (Number.isNaN(days)) return "NO_EXPIRY";
  if (days < 0) return "EXPIRED";
  if (days <= EXPIRING_SOON_DAYS) return "EXPIRING_SOON";
  return "VALID";
}

/** Remaining whole days (JST), or null for non-expiring / unparseable dates. */
export function remainingDays(expiresAt: string | null, now: Date = new Date()): number | null {
  if (!expiresAt) return null;
  const days = daysUntil(expiresAt, now);
  return Number.isNaN(days) ? null : days;
}
