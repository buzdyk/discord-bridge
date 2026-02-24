.PHONY: setup build smoke clean proxy-dev proxy-deploy

# --- Setup ---

setup: ## Install dependencies
	npm install

# --- Build ---

build: ## Compile TypeScript
	npx tsc

# --- Test ---

smoke: build ## Run smoke test (requires env vars set)
	npx tsx test/smoke.ts

# --- Proxy ---

proxy-dev: ## Start proxy worker locally (requires wrangler)
	cd proxy && npm install && npx wrangler dev

proxy-deploy: ## Deploy proxy worker to Cloudflare
	cd proxy && npm install && npx wrangler deploy

# --- Cleanup ---

clean: ## Remove build artifacts
	rm -rf dist

# --- Help ---

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
