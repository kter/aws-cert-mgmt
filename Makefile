# aws-cert-mgmt Makefile
# Single entry point for development, testing, and deployment tasks.

# Configuration
ENV ?= dev

# Disable AWS CLI pager to prevent interactive pager from launching
export AWS_PAGER=

# Disable Terraform interactive input prompts
export TF_INPUT=0

# Resolve tools via mise shims so targets work in non-interactive shells
# (git hooks, agents) that haven't run the direnv/mise activation.
export PATH := $(HOME)/.local/share/mise/shims:$(PATH)
CONFTEST ?= $(shell mise which conftest 2>/dev/null || echo conftest)

# Use ENV as the default AWS profile, but allow override from command line
AWS_PROFILE = $(ENV)
AWS_REGION ?= ap-northeast-1

# Credly profile used by integration/E2E golden-path checks (public, read-only).
CREDLY_FIXTURE_USERNAME ?= tomohiko-takahashi

# Both dev and prd are deployable, but prd is the real production account.
# Mutating targets depend on `guard-env` so an accidental `ENV=prd` is refused
# unless the caller explicitly passes CONFIRM=prd.
.PHONY: guard-env
guard-env:
	@test "$(ENV)" = "dev" -o "$(ENV)" = "prd" || { \
		echo "ENV must be 'dev' or 'prd' (got '$(ENV)')."; exit 1; }
	@if [ "$(ENV)" = "prd" ] && [ "$(CONFIRM)" != "prd" ]; then \
		echo "Refusing to mutate prd without confirmation."; \
		echo "Re-run with: make $(MAKECMDGOALS) ENV=prd CONFIRM=prd"; \
		exit 1; \
	fi

.PHONY: help
help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-22s\033[0m %s\n", $$1, $$2}'

# =============================================================================
# Development
# =============================================================================

.PHONY: install
install: ## Install npm dependencies for all workspaces
	npm install

.PHONY: dev-api
dev-api: ## Run the API locally on :8000 (stateless Credly proxy)
	cd apps/api && \
	  ENVIRONMENT=local \
	  CORS_ORIGINS=http://localhost:3000 \
	  PORT=8000 \
	  npx tsx watch src/local.ts

.PHONY: dev-web
dev-web: ## Run the web frontend locally on :3000
	cd apps/web && \
	  NEXT_PUBLIC_API_URL=http://localhost:8000 \
	  NEXT_PUBLIC_ENVIRONMENT=local \
	  npm run dev

.PHONY: dev-stack
dev-stack: ## Run API (8000) + web (3000) together
	@echo "Starting local dev stack:"
	@echo "  api -> http://localhost:8000 (stateless Credly proxy)"
	@echo "  web -> http://localhost:3000"
	@echo "Press Ctrl-C to stop both."
	@trap 'kill 0' INT TERM EXIT; \
	  ( cd apps/api && \
	    ENVIRONMENT=local \
	    CORS_ORIGINS=http://localhost:3000 \
	    PORT=8000 \
	    npx tsx watch src/local.ts ) & \
	  ( cd apps/web && \
	    NEXT_PUBLIC_API_URL=http://localhost:8000 \
	    NEXT_PUBLIC_ENVIRONMENT=local \
	    npm run dev ) & \
	  wait

# =============================================================================
# Build & Deployment
# =============================================================================

.PHONY: build-shared
build-shared: ## Build the shared package (consumed by api/web)
	cd packages/shared && npm run build

.PHONY: build-api
build-api: build-shared ## Bundle the API Lambda via esbuild
	cd apps/api && npm run build
	@echo "Lambda bundle: apps/api/dist/lambda.zip"

.PHONY: deploy-api
deploy-api: guard-env build-api tf-switch ## Build and deploy the API Lambda via Terraform
	cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform apply -auto-approve
	@echo "API deployed!"

.PHONY: build-frontend
build-frontend: tf-switch build-shared ## Build frontend for the selected environment
	$(eval API_URL := $(shell cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform output -raw api_url))
	$(eval WEBSITE_URL := $(shell cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform output -raw website_url))
	cd apps/web && \
	  NEXT_PUBLIC_API_URL=$(API_URL) \
	  NEXT_PUBLIC_ENVIRONMENT=$(ENV) \
	  NEXT_PUBLIC_SITE_URL=$(WEBSITE_URL) \
	  npm run build

.PHONY: deploy-frontend
deploy-frontend: guard-env build-frontend ## Build and deploy frontend to S3 + CloudFront invalidation
	$(eval BUCKET := $(shell cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform output -raw frontend_bucket_name))
	$(eval CF_DIST := $(shell cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform output -raw cloudfront_distribution_id))
	aws s3 sync apps/web/out/ s3://$(BUCKET) --delete --profile $(AWS_PROFILE)
	aws cloudfront create-invalidation --distribution-id $(CF_DIST) --paths "/*" --profile $(AWS_PROFILE)
	@echo "Frontend deployed to $(BUCKET) (CloudFront invalidation in progress)"

.PHONY: deploy
deploy: guard-env ## Full deploy: API + frontend + integration smoke
	@$(MAKE) --no-print-directory deploy-api ENV=$(ENV) CONFIRM=$(CONFIRM)
	@$(MAKE) --no-print-directory deploy-frontend ENV=$(ENV) CONFIRM=$(CONFIRM)
	@$(MAKE) --no-print-directory test-integration ENV=$(ENV)
	@echo "Full deployment and verification complete!"

# =============================================================================
# Terraform
# =============================================================================

TF_SENTINEL := terraform/.terraform/.initialized_env

.PHONY: tf-bootstrap
tf-bootstrap: ## Create the Terraform state bucket and lock table (one-time per account)
	./scripts/bootstrap_tf_state.sh $(ENV) $(AWS_REGION)

.PHONY: tf-switch
tf-switch: ## Initialize backend and switch workspace based on ENV (dev/prd)
	@CURRENT=$$(cat $(TF_SENTINEL) 2>/dev/null || echo ""); \
	if [ "$$CURRENT" != "$(ENV)" ]; then \
		echo "Switching to $(ENV) environment (re-initializing Terraform backend)..."; \
		cd terraform && \
		export AWS_PROFILE=$(AWS_PROFILE) && \
		rm -f .terraform/environment && \
		terraform init -reconfigure -backend-config=backends/$(ENV).hcl && \
		(terraform workspace select $(ENV) || terraform workspace new $(ENV)) && \
		echo "$(ENV)" > .terraform/.initialized_env; \
	else \
		echo "Already initialized for $(ENV) environment, selecting workspace..."; \
		cd terraform && export AWS_PROFILE=$(AWS_PROFILE) && \
		(terraform workspace select $(ENV) || terraform workspace new $(ENV)); \
	fi

.PHONY: tf-init
tf-init: tf-switch ## Initialize Terraform for the current environment

.PHONY: tf-plan
tf-plan: tf-switch ## Run Terraform plan and validate with conftest policies
	cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform plan -out=tfplan.tfplan
	cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform show -json tfplan.tfplan > tfplan.json
	$(CONFTEST) test terraform/tfplan.json --policy terraform/policies/

.PHONY: tf-policy
tf-policy: ## Run conftest policy checks on an existing plan (run tf-plan first)
	$(CONFTEST) test terraform/tfplan.json --policy terraform/policies/

.PHONY: conftest-verify
conftest-verify: ## Check OPA policy syntax — fast, no AWS credentials needed
	$(CONFTEST) verify --policy terraform/policies/

.PHONY: conftest-test-fixtures
conftest-test-fixtures: conftest-verify ## Verify policy behaviour: valid plan passes, violation plan fails
	$(CONFTEST) test terraform/policies/testdata/valid_plan.json --policy terraform/policies/
	@$(CONFTEST) test terraform/policies/testdata/violation_plan.json --policy terraform/policies/; \
		rc=$$?; \
		test $$rc -ne 0 || (echo "FAIL: violation_plan.json passed — policy regression detected" >&2; exit 1)

.PHONY: tf-apply
tf-apply: guard-env tf-switch ## Run Terraform apply
	cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform apply -auto-approve

.PHONY: tf-output
tf-output: tf-switch ## Show Terraform outputs
	cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform output

.PHONY: tf-fmt
tf-fmt: ## Format Terraform configuration
	cd terraform && terraform fmt -recursive

.PHONY: tf-validate
tf-validate: ## Validate Terraform configuration
	cd terraform && terraform validate

# =============================================================================
# Testing
# =============================================================================

.PHONY: test
test: test-unit lint ## Run the default fast suite: unit tests + lint

.PHONY: test-unit
test-unit: ## Run all unit tests across workspaces
	npm run test --workspaces --if-present

.PHONY: test-api
test-api: ## Run API handler tests (Credly fetch is mocked)
	cd apps/api && npm run test

.PHONY: test-integration
test-integration: tf-switch ## Hit the deployed API golden path (ENV=dev|prd)
	$(eval API_URL := $(shell cd terraform && AWS_PROFILE=$(AWS_PROFILE) terraform output -raw api_url))
	cd apps/api && API_URL=$(API_URL) \
		CREDLY_FIXTURE_USERNAME=$(CREDLY_FIXTURE_USERNAME) \
		npm run test:integration

.PHONY: test-e2e-local
test-e2e-local: ## Run Playwright Chromium against the local stack (requires `make dev-stack` running)
	cd apps/web && E2E_TARGET=local npx playwright test --project=chromium $(TEST_ARGS)

.PHONY: test-e2e-dev
test-e2e-dev: ## Run E2E tests against the deployed dev environment (chromium + Mobile Chrome)
	cd apps/web && E2E_TARGET=dev npx playwright test --project=chromium $(TEST_ARGS)
	cd apps/web && E2E_TARGET=dev npx playwright test --project="Mobile Chrome" $(TEST_ARGS)

.PHONY: test-e2e-prd
test-e2e-prd: ## Run E2E tests against the deployed prd environment
	cd apps/web && E2E_TARGET=prd npx playwright test --project=chromium $(TEST_ARGS)

.PHONY: test-all
test-all: test-unit lint test-api test-integration test-e2e-dev ## Run the full suite

.PHONY: stop-hook-unit-tests
stop-hook-unit-tests: ## Run unit tests from Claude/Codex Stop hooks
	@$(MAKE) --no-print-directory test-unit

.PHONY: test-claude-hooks
test-claude-hooks: ## Verify Claude Code hook behaviour
	./scripts/test_claude_pre_tool_use_guard.sh

# =============================================================================
# Formatting & Linting
# =============================================================================

FILE_PATH ?=

.PHONY: format
format: ## Run project auto-formatters (prettier + terraform fmt)
	npm run format
	cd terraform && terraform fmt -recursive 2>/dev/null || true

.PHONY: format-check
format-check: ## Run formatter checks without modifying files
	npm run format:check
	cd terraform && terraform fmt -check -recursive 2>/dev/null || true

.PHONY: lint
lint: ## Run ESLint across all workspaces
	npm run lint

.PHONY: lint-fix
lint-fix: ## Run ESLint with auto-fixes
	npm run lint:fix

.PHONY: claude-post-tool-use
claude-post-tool-use: ## Run hook-safe format/lint steps for a single edited file (FILE_PATH=...)
	@if [ -z "$(FILE_PATH)" ]; then \
		echo "FILE_PATH is required"; \
		exit 1; \
	fi
	@file_path="$(FILE_PATH)"; \
	case "$$file_path" in \
		*.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs) \
			npx prettier --write "$$file_path" >/dev/null 2>&1 || true; \
			npx eslint --fix "$$file_path" || true ;; \
		terraform/*.tf|terraform/*.tfvars) \
			cd terraform && terraform fmt "$${file_path#terraform/}" ;; \
		terraform/policies/*.rego|terraform/policies/**/*.rego) \
			$(MAKE) --no-print-directory conftest-verify ;; \
		*) \
			true ;; \
	esac

.PHONY: claude-pre-tool-use
claude-pre-tool-use: ## Block destructive Claude Bash commands based on CLAUDE_HOOK_COMMAND
	@node scripts/claude_pre_tool_use_guard.mjs

.PHONY: install-hooks
install-hooks: ## Install git hooks via lefthook
	mise exec -- lefthook install
	@echo "Git hooks installed via lefthook."

# =============================================================================
# Utilities
# =============================================================================

.PHONY: logs
logs: ## Tail Lambda logs
	aws logs tail /aws/lambda/aws-cert-mgmt-api-$(ENV) --follow --profile $(AWS_PROFILE)

.PHONY: clean
clean: ## Clean build artifacts
	rm -rf apps/web/out apps/web/.next apps/api/dist packages/shared/dist
	rm -f $(TF_SENTINEL)
