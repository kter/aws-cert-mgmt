import type { CertStatus } from "@aws-cert-mgmt/shared";

export { EXPIRING_SOON_DAYS } from "@aws-cert-mgmt/shared";

/** CSS modifier class for a status badge / card accent. */
export function statusClass(status: CertStatus): string {
  switch (status) {
    case "VALID":
      return "status-valid";
    case "EXPIRING_SOON":
      return "status-soon";
    case "EXPIRED":
      return "status-expired";
    case "NO_EXPIRY":
      return "status-noexpiry";
  }
}
