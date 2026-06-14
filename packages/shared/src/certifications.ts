import { selectLatestPerName } from "./latest";
import { computeStatus, remainingDays } from "./status";
import type { Certification, CertSummary, CredlyBadge } from "./types";

/** Attach derived status + remaining days to a badge. */
export function toCertification(badge: CredlyBadge, now: Date = new Date()): Certification {
  return {
    ...badge,
    status: computeStatus(badge.expiresAt, now),
    daysUntilExpiry: remainingDays(badge.expiresAt, now),
  };
}

// Sort by soonest expiry first; non-expiring certs sink to the bottom.
function sortKey(cert: Certification): number {
  return cert.daysUntilExpiry ?? Number.POSITIVE_INFINITY;
}

/**
 * Turn mapped badges into the dashboard list: collapse re-certifications to the
 * latest, compute status, and sort by days remaining (expired first).
 */
export function buildCertifications(
  badges: CredlyBadge[],
  now: Date = new Date(),
): Certification[] {
  return selectLatestPerName(badges)
    .map((b) => toCertification(b, now))
    .sort((a, b) => sortKey(a) - sortKey(b));
}

/** Count certifications by status for the summary bar. */
export function summarize(certs: Certification[]): CertSummary {
  const summary: CertSummary = {
    total: certs.length,
    valid: 0,
    expiringSoon: 0,
    expired: 0,
    noExpiry: 0,
  };
  for (const c of certs) {
    if (c.status === "VALID") summary.valid += 1;
    else if (c.status === "EXPIRING_SOON") summary.expiringSoon += 1;
    else if (c.status === "EXPIRED") summary.expired += 1;
    else summary.noExpiry += 1;
  }
  return summary;
}
