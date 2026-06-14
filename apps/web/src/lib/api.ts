"use client";

import type { CertificationsResponse } from "@aws-cert-mgmt/shared";
import { config } from "./config";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Fetch a user's AWS certifications from the stateless API proxy. */
export async function fetchCertifications(username: string): Promise<CertificationsResponse> {
  let res: Response;
  try {
    res = await fetch(
      `${config.apiUrl}/v1/certifications?username=${encodeURIComponent(username)}`,
    );
  } catch {
    throw new ApiError(0, "network error");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, (body as { error?: string }).error ?? res.statusText);
  }
  return body as CertificationsResponse;
}
