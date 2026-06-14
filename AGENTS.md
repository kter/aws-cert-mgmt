# AGENTS.md

Repository instructions for AI coding agents (Claude Code, Codex, etc.).

## What this is

aws-cert-mgmt — a personal dashboard that shows your AWS certification expiry dates.
You enter your Credly username (or open `/u/<username>`) and the app fetches your AWS
certification badges from Credly's **public** badges endpoint and shows each cert's
days-to-expiry and status (VALID / EXPIRING_SOON / EXPIRED / NO_EXPIRY).

## Key design decision: login-less and stateless

Credly badge data is fully public (`https://www.credly.com/users/<username>/badges.json`,
no auth). So this app deliberately has **no login, no database, no scheduler**. The backend
is a single thin Hono-on-Lambda proxy that exists only to bypass browser CORS; it fetches
live on each request. The username is kept in the browser's localStorage; the URL path
`/u/<username>` makes a dashboard shareable/bookmarkable. Do not reintroduce auth/DB unless
private data or cross-device sync is genuinely required.

Stack: TypeScript monorepo (npm workspaces) — Hono on Lambda (API Gateway HTTP API),
Next.js static export on S3 + CloudFront. Infra: Terraform with S3 remote state, conftest policies.

## Shared rules

- **Use the root `Makefile` for all commands.** Never run raw `terraform apply`,
  `aws s3 sync`, or ad-hoc deploy commands — use the make targets.
- Tool versions are pinned in `mise.toml`; run via mise (direnv activates it).
- **Deploys to both `dev` and `prd`** (`ENV=dev|prd`, AWS profile = workspace name).
  prd apply/deploy is gated behind a `CONFIRM=prd` guard to prevent accidents. Deploy dev first.
- Always add tests: unit tests for shared/api changes, Playwright E2E for user-facing flows.
- The Credly response shape is parsed defensively with zod; only AWS-issued badges
  (issuer `Amazon Web Services Training and Certification`) are surfaced.
- Status/expiry are computed JST (Asia/Tokyo); EXPIRING_SOON threshold is 90 days.

## Common commands

- `make install` / `make install-hooks` — npm deps, lefthook git hooks
- `make dev-stack` — local API (:8000) + web (:3000)
- `make test` — unit tests + lint (fast default)
- `make test-api` — API handler tests (mocked Credly)
- `make test-e2e-local` / `make test-e2e-dev` — Playwright
- `make tf-plan ENV=dev` — terraform plan + conftest policy check
- `make deploy ENV=dev` — full deploy (API + frontend + integration)
- `make deploy ENV=prd CONFIRM=prd` — deploy to prd (guarded)
