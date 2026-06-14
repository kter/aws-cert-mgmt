/** Credly issuer name for AWS certifications. */
export const AWS_ISSUER = "Amazon Web Services Training and Certification";

/** True when an issuer string identifies AWS Training and Certification. */
export function isAwsIssuer(issuer: string | null | undefined): boolean {
  return (issuer ?? "").trim().toLowerCase() === AWS_ISSUER.toLowerCase();
}
