"use client";

import type { Certification } from "@aws-cert-mgmt/shared";
import { useLanguage } from "@/contexts/LanguageContext";
import { statusClass } from "@/lib/status";
import { StatusBadge } from "./StatusBadge";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  // Stable YYYY-MM-DD in JST.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function CertCard({ cert }: { cert: Certification }) {
  const { t } = useLanguage();

  let remaining: string;
  if (cert.status === "NO_EXPIRY" || cert.daysUntilExpiry === null) {
    remaining = t.noExpiryNote;
  } else if (cert.daysUntilExpiry < 0) {
    remaining = t.expiredAgo(Math.abs(cert.daysUntilExpiry));
  } else if (cert.daysUntilExpiry === 0) {
    remaining = t.expiresToday;
  } else {
    remaining = t.daysLeft(cert.daysUntilExpiry);
  }

  return (
    <article className={`cert-card ${statusClass(cert.status)}`} data-testid="cert-card">
      <div className="cert-card-head">
        {cert.imageUrl ? (
          <img className="cert-img" src={cert.imageUrl} alt="" width={56} height={56} />
        ) : (
          <div className="cert-img cert-img-placeholder" aria-hidden="true" />
        )}
        <StatusBadge status={cert.status} />
      </div>
      <h3 className="cert-name">{cert.name}</h3>
      <dl className="cert-meta">
        <div>
          <dt>{t.issued}</dt>
          <dd>{formatDate(cert.issuedAt)}</dd>
        </div>
        <div>
          <dt>{t.expires}</dt>
          <dd>{cert.expiresAt ? formatDate(cert.expiresAt) : t.noExpiryNote}</dd>
        </div>
      </dl>
      <p className="cert-remaining" data-testid="cert-remaining">
        {remaining}
      </p>
      {cert.badgeUrl ? (
        <a className="cert-link" href={cert.badgeUrl} target="_blank" rel="noreferrer">
          {t.viewOnCredly}
        </a>
      ) : null}
    </article>
  );
}
