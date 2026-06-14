import { Hono } from "hono";
import { cors } from "hono/cors";
import type { ApiConfig } from "./config.js";
import { createCertificationsRouter, type FetchCertifications } from "./routes/certifications.js";

export interface AppDeps {
  config: ApiConfig;
  /** Injectable Credly fetch (tests); defaults to the real public endpoint. */
  fetchCertifications?: FetchCertifications;
}

export function createApp({ config, fetchCertifications }: AppDeps): Hono {
  const app = new Hono();

  app.get("/healthz", (c) => c.json({ ok: true, environment: config.environment }));

  app.use(
    "/v1/*",
    cors({
      origin: config.corsOrigins.includes("*") ? "*" : config.corsOrigins,
      allowMethods: ["GET", "OPTIONS"],
    }),
  );

  app.route("/v1/certifications", createCertificationsRouter({ config, fetchCertifications }));

  app.onError((err, c) => {
    console.error("unhandled error:", err);
    return c.json({ error: "internal server error" }, 500);
  });

  return app;
}
