.PHONY: setup build smoke clean

# --- Setup ---

setup: ## Install dependencies
	npm install

# --- Build ---

build: ## Compile TypeScript
	npx tsc

# --- Test ---

smoke: build ## Run smoke test (requires env vars set)
	npx tsx test/smoke.ts

# --- Config ---

config: ## Create .env from example if it doesn't exist
	@test -f .env && echo ".env already exists" || (cp .env.example .env && echo "Created .env — fill in your values")

# --- Cleanup ---

clean: ## Remove build artifacts
	rm -rf dist

# --- Help ---

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
