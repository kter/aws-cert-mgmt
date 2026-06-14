import { z } from "zod";
import { isAwsIssuer } from "./awsIssuer";
import type { CredlyBadge } from "./types";

// Credly's public badges.json is unofficial; parse defensively and ignore
// unknown fields. Anything that doesn't match is skipped rather than fatal.

const entitySchema = z
  .object({
    entity: z.object({ name: z.string().nullish() }).nullish(),
  })
  .passthrough();

const badgeSchema = z
  .object({
    id: z.string().nullish(),
    issued_at: z.string().nullish(),
    expires_at: z.string().nullish(),
    image_url: z.string().nullish(),
    url: z.string().nullish(),
    badge_template: z.object({ name: z.string().nullish() }).passthrough().nullish(),
    issuer: z
      .object({ entities: z.array(entitySchema).nullish() })
      .passthrough()
      .nullish(),
  })
  .passthrough();

const responseSchema = z
  .object({
    data: z.array(z.unknown()).nullish(),
    metadata: z
      .object({
        total_pages: z.number().nullish(),
        current_page: z.number().nullish(),
        total_count: z.number().nullish(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

export interface ParsedBadgesPage {
  badges: CredlyBadge[];
  totalPages: number;
}

function issuerName(badge: z.infer<typeof badgeSchema>): string {
  const entities = badge.issuer?.entities ?? [];
  for (const e of entities) {
    const name = e?.entity?.name;
    if (name) return name;
  }
  return "";
}

/** Map a single raw badge object to CredlyBadge, or null if unusable. */
export function mapBadge(raw: unknown): CredlyBadge | null {
  const parsed = badgeSchema.safeParse(raw);
  if (!parsed.success) return null;
  const b = parsed.data;
  const id = b.id ?? null;
  const name = b.badge_template?.name ?? null;
  // Without a stable id and a name we can't dedupe or display it.
  if (!id || !name) return null;
  return {
    badgeId: id,
    name,
    issuer: issuerName(b),
    imageUrl: b.image_url ?? null,
    badgeUrl: b.url ?? null,
    issuedAt: b.issued_at ?? null,
    expiresAt: b.expires_at ?? null,
  };
}

/**
 * Parse one badges.json page into mapped badges plus the total page count.
 * Returns an empty page (totalPages 1) if the payload is unrecognizable.
 */
export function parseBadgesPage(json: unknown): ParsedBadgesPage {
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) return { badges: [], totalPages: 1 };
  const data = parsed.data.data ?? [];
  const badges: CredlyBadge[] = [];
  for (const raw of data) {
    const mapped = mapBadge(raw);
    if (mapped) badges.push(mapped);
  }
  const totalPages = parsed.data.metadata?.total_pages ?? 1;
  return { badges, totalPages: totalPages > 0 ? totalPages : 1 };
}

/** Keep only AWS Training and Certification badges. */
export function filterAwsBadges(badges: CredlyBadge[]): CredlyBadge[] {
  return badges.filter((b) => isAwsIssuer(b.issuer));
}
