import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const port = Number(process.env.PORT ?? 8000);

const app = createApp({ config });

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`aws-cert-mgmt api listening on http://localhost:${info.port}`);
});
