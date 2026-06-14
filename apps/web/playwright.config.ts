import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";

// Playwright runs with cwd = apps/web, so a relative path is fine here.
dotenv.config({ path: ".env.local", quiet: true });

const ENV_URLS = {
  local: "http://localhost:3000",
  dev: "https://aws-cert-mgmt.dev.devtools.site",
  prd: "https://aws-cert-mgmt.devtools.site",
};

const targetEnv = (process.env.E2E_TARGET || "local") as keyof typeof ENV_URLS;
const baseURL = ENV_URLS[targetEnv] || targetEnv; // allow passing a raw URL
const isLocal = targetEnv === "local" || baseURL.includes("localhost");

console.log(`[E2E] Target: ${targetEnv}  Base URL: ${baseURL}`);

export default defineConfig({
  testDir: "./tests",
  timeout: isLocal ? 30000 : 60000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: isLocal ? undefined : 1,
  reporter: process.env.CI ? "html" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    headless: true,
  },
  expect: {
    timeout: 15000,
  },

  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "Mobile Chrome", use: { ...devices["Pixel 5"] } },
  ],

  // Local: start the stateless API (:8000) and the web dev server (:3000).
  webServer: isLocal
    ? [
        {
          command:
            "cd ../api && ENVIRONMENT=local CORS_ORIGINS=http://localhost:3000 PORT=8000 npx tsx src/local.ts",
          url: "http://localhost:8000/healthz",
          reuseExistingServer: !process.env.CI,
          timeout: 60000,
        },
        {
          command: "npm run dev",
          url: "http://localhost:3000",
          reuseExistingServer: !process.env.CI,
          timeout: 120000,
          env: {
            NEXT_PUBLIC_API_URL: "http://localhost:8000",
            NEXT_PUBLIC_ENVIRONMENT: "local",
          },
        },
      ]
    : undefined,
});
