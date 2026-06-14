import type { CredlyBadge } from "./types";

function issuedTime(badge: CredlyBadge): number {
  if (!badge.issuedAt) return -Infinity;
  const t = new Date(badge.issuedAt).getTime();
  return Number.isNaN(t) ? -Infinity : t;
}

/**
 * Collapse re-certifications: when several badges share the same certification
 * name, keep only the most recently issued one. Order is otherwise preserved.
 */
export function selectLatestPerName(badges: CredlyBadge[]): CredlyBadge[] {
  const byName = new Map<string, CredlyBadge>();
  for (const badge of badges) {
    const existing = byName.get(badge.name);
    if (!existing || issuedTime(badge) > issuedTime(existing)) {
      byName.set(badge.name, badge);
    }
  }
  return [...byName.values()];
}
