.PHONY: setup proxy-install proxy-dev proxy-deploy proxy-logs proxy-tail smoke clean

# --- Setup ---

setup: proxy-install ## Install all dependencies

# --- Proxy ---

proxy-install: ## Install proxy dependencies
	cd proxy && npm install

proxy-dev: ## Start proxy local dev server
	cd proxy && npm run dev

proxy-deploy: ## Deploy proxy to Cloudflare Workers
	cd proxy && npm run deploy

proxy-logs: ## Stream live logs from deployed proxy
	cd proxy && npx wrangler tail

proxy-tail: ## Stream local dev server logs (alias for dev)
	cd proxy && npm run dev

# --- Test ---

smoke: ## Run smoke test (requires env vars set)
	./test/smoke.sh

# --- Config ---

config: ## Create .env from example if it doesn't exist
	@test -f .env && echo ".env already exists" || (cp .env.example .env && echo "Created .env — fill in your values")

# --- Cleanup ---

clean: ## Remove node_modules and build artifacts
	rm -rf proxy/node_modules proxy/.wrangler

# --- Help ---

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
