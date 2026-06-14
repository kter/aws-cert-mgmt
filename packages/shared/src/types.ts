/** Status of a certification relative to its expiry date (computed JST). */
export type CertStatus = "VALID" | "EXPIRING_SOON" | "EXPIRED" | "NO_EXPIRY";

/** A Credly badge mapped to the fields we care about (before status computation). */
export interface CredlyBadge {
  /** Credly's badge id (stable per badge). */
  badgeId: string;
  /** Certification name, from badge_template.name. */
  name: string;
  /** Issuing organization name. */
  issuer: string;
  /** Badge image URL, if any. */
  imageUrl: string | null;
  /** Public Credly badge page URL, if any. */
  badgeUrl: string | null;
  /** ISO timestamp the badge was issued, if known. */
  issuedAt: string | null;
  /** ISO timestamp the badge expires, or null for non-expiring badges. */
  expiresAt: string | null;
}

/** A certification surfaced to the UI, with derived status and remaining days. */
export interface Certification extends CredlyBadge {
  status: CertStatus;
  /** Whole days until expiry (JST). Negative when expired, null when no expiry. */
  daysUntilExpiry: number | null;
}

/** Roll-up counts for the dashboard summary bar. */
export interface CertSummary {
  total: number;
  valid: number;
  expiringSoon: number;
  expired: number;
  noExpiry: number;
}

/** Response body of GET /v1/certifications. */
export interface CertificationsResponse {
  username: string;
  certifications: Certification[];
  summary: CertSummary;
  /** ISO timestamp the data was fetched from Credly. */
  fetchedAt: string;
}
