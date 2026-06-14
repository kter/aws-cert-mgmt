"use client";

import type { CertStatus } from "@aws-cert-mgmt/shared";
import { useLanguage } from "@/contexts/LanguageContext";
import { statusClass } from "@/lib/status";

export function StatusBadge({ status }: { status: CertStatus }) {
  const { t } = useLanguage();
  return (
    <span className={`badge ${statusClass(status)}`} data-status={status}>
      {t.statusLabel[status]}
    </span>
  );
}
