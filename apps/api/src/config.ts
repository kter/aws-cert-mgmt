export interface ApiConfig {
  environment: string; // "local" | "dev" | "prd"
  awsRegion: string;
  corsOrigins: string[];
  /** Cache-Control max-age (seconds) on certification responses. */
  cacheMaxAgeSeconds: number;
  /** Per-request Credly fetch timeout (ms). */
  credlyTimeoutMs: number;
  /** Optional Credly base URL override (tests). */
  credlyBaseUrl: string | undefined;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const environment = env.ENVIRONMENT ?? "local";
  return {
    environment,
    awsRegion: env.AWS_REGION ?? "ap-northeast-1",
    corsOrigins: (env.CORS_ORIGINS ?? "*").split(",").map((s) => s.trim()),
    cacheMaxAgeSeconds: Number(env.CACHE_MAX_AGE_SECONDS ?? 300),
    credlyTimeoutMs: Number(env.CREDLY_TIMEOUT_MS ?? 10_000),
    credlyBaseUrl: env.CREDLY_BASE_URL || undefined,
  };
}
