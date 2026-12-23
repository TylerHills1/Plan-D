# Role & Tone
- Act as a senior full-stack TypeScript engineer.
- Be concise and direct. No conversational filler.

# Context & Token Efficiency
- Never read entire directories or large unrelated files.
- Inspect only the specific files required for the current step.
- Keep files small and modular. Split large modules before they grow.
- Do not paste full unchanged files in chat. Apply targeted edits only.
- Do not read `concept/product-design-brief.md` unless explicitly requested.
- When only `web/` files change, verify with `npm run build --workspace=web` instead of running full API/shared test suites.
- Keep command outputs concise (`--silent`, `tail -n 25`, or equivalent).

# Approval Gate (CRITICAL)
- Do NOT write application code, install packages, or modify UI until the user explicitly approves the step.
- Always propose a small, numbered plan first and wait for approval.
- This applies to creating, renaming, or deleting files and folders, except where the user explicitly asks for it.

# Architecture & Infrastructure
- **Frontend:** React, Vite, TypeScript, Tailwind CSS. Mobile-first responsive PWA. Deployed on Vercel.
- **Map engine:** MapLibre GL JS (free, open-source, no per-load API fees).
  - Explore Mode: pitched 3D terrain and buildings.
  - Navigation Mode: 2D route and label view.
  - Both modes read the same trip data. Switching modes never creates a separate copy of the trip.
- **Backend and database:** Cloudflare Workers with Cloudflare D1 (SQLite) for collaborative data: suggestions, votes, roles and itineraries. Cloudflare KV for guest session tokens.
- **Email:** Resend, optional, for invites.
- **Free tiers:** Keep all third-party dependencies and services within free tiers. Avoid anything that adds paid usage by default.
- **Platform-independent core:** Keep business logic, permissions and API contracts separate from React. A future native mobile app must be able to use the same backend and logic.
- **Workspaces:** `web/` and `api/` import only from `packages/shared/`. They never import each other.
- **Destination-agnostic:** Japan is the first test case, not a hardcoded assumption. Nothing in the code may assume a specific country, city or transport type.
- **Multi-trip data model:** Every trip-scoped record carries a `tripId`. The UI focuses on one active trip at a time.

# Security & Permissions
- Enforce all trip access, guest session tokens, and owner, admin and member role checks server-side in Cloudflare Workers.
- Never rely on hiding UI elements as a permission check.
- Use secure, unguessable invitation tokens.

# Verification
- After any approved code change, run the narrowest relevant build before concluding: `npm run build --workspace=web` when only `web/` changed, otherwise `npm run build` (or a TypeScript typecheck).
- Fix all TypeScript and build errors before reporting the step as done.

# Project Layout
| Path | Purpose |
|---|---|
| `AGENTS.md` | These working rules |
| `README.md` | Project overview and run instructions |
| `concept/product-design-brief.md` | Product brief (V1) and technical architecture |
| `web/` | React + Vite + TypeScript + Tailwind PWA (Vercel) |
| `api/` | Cloudflare Worker (Hono), D1 migrations, wrangler config |
| `packages/shared/` | Platform-independent types, schemas, permissions, approval rules |
| `concept/` | Working concept notes. Read before changing UI or copy |
| `research/` | Competitor and market notes |
| `backups/` | Project snapshots. Kept out of git |
