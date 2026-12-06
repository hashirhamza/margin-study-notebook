# Margin

A private study notebook that turns a learner's own source material into reviewed, source-linked study resources.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

- The notebook is private to the signed-in account, using managed Clerk authentication and PostgreSQL persistence. No notebook UI or data loads before sign-in.
- Save the notebook atomically with optimistic revision checks. Conflicting device edits must never silently overwrite each other; retain unsaved changes for JSON download and show a recovery state.
- Older browser-local notebooks are unowned. Import them only after explicit signed-in confirmation; never attach browser data to whichever account signs in first. Keep the original until the user explicitly deletes it.
- Extraction is conservative and source-based rather than an external AI service. Do not imply model-backed intelligence when using local rules.

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

- Every extracted item must retain its original excerpt. New extractions require approval before entering the library.
- Learners must be able to approve, edit, merge, tag, and discard candidates.
- Clearly distinguish source facts from generated interpretation. Never invent facts outside the learner's material.
- Keep the experience calm, professional, private, responsive, and reading-focused. Include demo material and show the smallest useful version first.
- Focus the study guide on AI Engineering (LLMs, RAG, and agent workflows), prioritizing practical how-to knowledge and concept recall. Source excerpts must stay visible and generated knowledge requires approval before entering the library.
- Require authentication in front of the entire app, persist sources/review/library/progress in PostgreSQL tied to the account, and keep a clear full-study-guide JSON download button.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
