# aws-cert-mgmt

A personal dashboard for tracking **AWS certification expiry dates**, sourced from your
public [Credly](https://www.credly.com/) profile. Enter your Credly username (or open
`/u/<username>`) and see every AWS certification with its remaining days and status:
**VALID / EXPIRING_SOON (≤90 days) / EXPIRED / NO_EXPIRY**, sorted by soonest expiry.

## Why it's login-less and stateless

Credly badge data is fully public (`https://www.credly.com/users/<username>/badges.json`).
There's nothing to protect with a login, so there isn't one — and with no accounts there's
no need for a database or scheduled refresh. The whole backend is a thin
[Hono](https://hono.dev/) Lambda that exists only to bypass the browser's CORS restriction;
it fetches Credly live on each request. The username is remembered in `localStorage`, and the
URL path `/u/<username>` makes any dashboard shareable.

## Architecture

```
Browser ──> CloudFront + S3 (Next.js static export)
   │
   └─ fetch ─> API Gateway HTTP API ─> Lambda (Hono)
                                          └─ live fetch ─> credly.com/users/<u>/badges.json
```

- **`packages/shared`** — Credly fetch/parse, AWS-issuer filter, status computation (JST, 90-day
  threshold), latest-per-name aggregation, zod schemas. Fully unit-tested.
- **`apps/api`** — stateless Hono Lambda: `GET /v1/certifications?username=` + `GET /healthz`.
- **`apps/web`** — Next.js static export SPA: single dashboard, `/u/<username>` routing, JA/EN i18n.
- **`terraform`** — Lambda + API Gateway + CloudFront + S3 + Route53/ACM; conftest policies.

## Prerequisites

The toolchain (Node, Terraform, awscli, lefthook, conftest) is pinned in
[`mise.toml`](./mise.toml). Install [mise](https://mise.jdx.dev/), then from the repo root:

```bash
mise install          # install the pinned tool versions
```

If you use [direnv](https://direnv.net/), the included `.envrc` auto-activates these tools
when you `cd` in (`direnv allow` once). Either way the `make` targets resolve tools via
mise shims, so they work even without direnv. No AWS account or `.env` is needed for local
development — the API fetches Credly's public endpoint live.

## Local development

```bash
make install          # npm deps for all workspaces
make install-hooks    # lefthook git hooks
make dev-stack        # API on :8000 + web on :3000
```

Open http://localhost:3000 and enter a Credly username (e.g. `tomohiko-takahashi`).

## Testing

```bash
make test             # unit tests + lint (fast)
make test-api         # API handler tests (Credly mocked)
make test-e2e-local   # Playwright against the local stack (needs `make dev-stack` running)
make test-integration ENV=dev   # golden path against deployed dev
make test-e2e-dev     # Playwright against deployed dev
```

The Playwright targets need browsers installed once: `cd apps/web && npx playwright install chromium`.

## Deployment

Deploys to **dev** and **prd** (AWS profile = workspace name). prd is guarded.

```bash
# one-time per account
make tf-bootstrap ENV=dev

# deploy
make tf-plan ENV=dev          # plan + conftest policy check
make deploy ENV=dev           # API + frontend + integration smoke

# prd (requires explicit confirmation)
make tf-bootstrap ENV=prd
make deploy ENV=prd CONFIRM=prd
```

- dev: https://aws-cert-mgmt.dev.devtools.site
- prd: https://aws-cert-mgmt.devtools.site
