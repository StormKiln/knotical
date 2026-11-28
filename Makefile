.PHONY: icons install dev lint typecheck test build ci preview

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

# Everything CI runs, in order.
ci: lint typecheck test build
