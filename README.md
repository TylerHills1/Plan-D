# Plan'd

A mobile-first PWA for planning trips and holidays together. Stack: React, Vite, TypeScript, Tailwind CSS, MapLibre GL JS, Cloudflare Workers + D1.

## Status

M1 (Foundation): workspaces, shared core, API health check and web shell. See `AGENTS.md` for working rules.

## Where everything lives

| Path | What it is |
|---|---|
| `AGENTS.md` | Working rules for this project |
| `concept/product-design-brief.md` | Product brief (V1) and technical architecture |
| `web/` | React + Vite + Tailwind PWA (Vercel) |
| `api/` | Cloudflare Worker (Hono), D1 migrations, `wrangler.toml` |
| `packages/shared/` | Types, zod schemas, permissions, approval rules, tests |
| `research/` | Competitor and market notes |
| `backups/` | Project snapshots (kept out of git) |

## Commands

From the project root:

```powershell
npm install
npm run build          # shared typecheck, api typecheck and dry-run bundle, web typecheck and build
npm test               # shared unit tests
```

API, from `api/`:

```powershell
npm run db:migrate:local   # apply migrations to local D1
npm run dev                # local Worker at http://localhost:8787
```
