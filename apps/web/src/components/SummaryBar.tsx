"use client";

import type { CertStatus, CertSummary } from "@aws-cert-mgmt/shared";
import { useLanguage } from "@/contexts/LanguageContext";
import { statusClass } from "@/lib/status";

export function SummaryBar({ summary }: { summary: CertSummary }) {
  const { t } = useLanguage();
  const items: { status: CertStatus; count: number }[] = [
    { status: "VALID", count: summary.valid },
    { status: "EXPIRING_SOON", count: summary.expiringSoon },
    { status: "EXPIRED", count: summary.expired },
    { status: "NO_EXPIRY", count: summary.noExpiry },
  ];
  return (
    <div className="summary-bar" data-testid="summary-bar">
      <div className="summary-item summary-total">
        <span className="summary-count">{summary.total}</span>
        <span className="summary-label">{t.summaryTotal}</span>
      </div>
      {items.map((item) => (
        <div key={item.status} className={`summary-item ${statusClass(item.status)}`}>
          <span className="summary-count">{item.count}</span>
          <span className="summary-label">{t.statusLabel[item.status]}</span>
        </div>
      ))}
    </div>
  );
}
