.PHONY: icons install dev lint typecheck test build check-preloads ci preview

# Regenerate the committed PWA icon PNGs from public/favicon.svg.
icons:
	node scripts/gen-icons.mjs

install:
	npm ci

dev:
	npm run dev

lint:
	npm run lint

typecheck:
	npm run typecheck

test:
	npm test

build:
	npm run build

preview:
	npm run preview

# The home page must not load course content, and no chunk but the live chart's map may pass 500 kB (run after build).
check-preloads:
	node scripts/check-preloads.mjs
	node scripts/check-chunk-sizes.mjs

# Everything CI runs, in order.
ci: lint typecheck test build check-preloads
