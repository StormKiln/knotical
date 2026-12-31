# Knotical

An interactive study guide for the **Sail Canada Basic Cruising** course, built for a small group of students in Ottawa.

Twenty sections, one per buoy on a hand-drawn chart. Each section has short lessons with interactive diagrams, and a quiz that draws a fresh random set of questions every time. There's also a mock exam drawn from every section (the real exam pass mark is 70%).

**Live site:** https://stormkiln.github.io/knotical/

## What's inside

- Parts of the boat (tap-the-diagram), points of sail dial, tacking and gybing animation
- Transport Canada equipment checklists with a self-test mode
- Cold water 1-10-1, hypothermia, CO, fire, refuelling, flares, float plans
- Navigation lights explorer (walk around a vessel at night), right-of-way trainer with random scenarios, playable sound signals
- Canadian regulations, weather and a live sea-state wind slider
- Buoys (lateral, cardinal, special) with real light rhythms, chart symbols
- Tide and current explorers built on the handout's Point Perfection and Strong Water Pass tables
- Anchoring scope calculator, knots with 30-second timers, docking lines, Mayday script builder
- Outboard engine checklists and the crew-overboard triangle method, step by step

Question types: multiple choice, true/false, select-all, matching, ordering, fill-in (text and numeric), tap-the-diagram, and generated scenarios (right of way, night lights, tide depth, scope, DST conversion, buoy identification).

Progress is saved in your browser (localStorage). Students can carry it to another device with a link, or turn on device sync, which keeps an encrypted copy on a small Cloudflare Worker. There are no accounts of our own; signing in with Google is optional.

## Develop

Node 26 (see `.nvmrc`).

```bash
make install   # npm ci
make dev       # local dev server
make ci        # lint, typecheck, test, build (what CI runs)
```

Every pull request runs `make ci` through `.github/workflows/ci.yml`. Pushing to `main` runs the same checks, then deploys to GitHub Pages through `.github/workflows/pages.yml`.

## Device sync

`sync/` is a Cloudflare Worker with one Durable Object per sync code. It stores one encrypted copy with a revision number and nothing else: the app encrypts with a key made from the student's code, and does all the merging (`src/lib/sync.ts`, `syncMerge.ts`, `syncCrypto.ts`). A copy nobody writes to for 400 days deletes itself.

The app finds the service through `VITE_SYNC_URL` in `.env.production`. Leave it empty and sync is switched off. `ALLOWED_ORIGINS` in `sync/wrangler.jsonc` lists the sites that may call it.

**Google sign-in** is optional for students. The service checks Google's token and keeps the sync code against a hash of the account number, so signing in on another device finds the code. That means whoever runs the service could decrypt those students' copies; `public/privacy.html` says so, and must be kept true. The client ID is in both `.env.production` and `sync/wrangler.jsonc`. In the Google Cloud console, the client needs the site's origin as an authorized JavaScript origin and the exact app address (`https://stormkiln.github.io/knotical/`) as an authorized redirect URI.

To run both locally:

```bash
cd sync && npm ci && npm run dev                     # the service, on :8787
VITE_SYNC_URL=http://localhost:8787 npm run dev      # the app, on :5173, from the repo root
```

## Where things live

- `src/content/` – lessons and question banks, one `Section` per buoy (`sectionsA`–`E`)
- `src/quiz/` – question types, randomizing helpers, the quiz runner
- `src/visuals/` – SVG diagrams: boat profile, top-down boats, buoys, lights, chart symbols, tide graphs
- `src/components/widgets/` – the interactive lesson widgets

To add a question, append to a section's `bank.items`. Use the helpers in `src/quiz/helpers.ts` (`mc`, `tf`, `multiFrom`, `fill`, `num`, `glossary`; `glossary` explains every question it generates, so no wrapper is needed), or add a function that returns a new question each time it's called.

## A note on the content

Lessons are written from the Basic Cruising standard and the course's supplemental handout, rewritten in plain language and filled out with standard Canadian boating knowledge. This project isn't affiliated with Sail Canada or Advantage Boating. Where the handout's answer key differs from current official sources (for example the strong wind warning range), the lesson says so. When in doubt, your instructor's answer is the one that counts.
