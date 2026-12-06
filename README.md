# Margin

### A private, source-grounded living study guide

Margin turns your own notes into a study notebook you can review, search, and keep improving. Add source material, check extracted ideas beside their exact source passages, and approve what belongs in your Library before studying it.

Built from AI Engineering notes on RAG, embeddings, tool calling, and LLM evaluation, Margin works with material from any subject. Its central design choice is human review: extracted content is a draft, not automatically trusted knowledge.

**[Open the live demo →](https://margin-study-notebook.replit.app)**

Sign-in is required. Each account has its own private notebook.

## Key features

- **Source upload and paste** — add notes with a course or topic, or open `.txt`, `.md`, and `.markdown` files up to 2 MB per source. Original source text remains available for reference.
- **Human-in-the-loop Review Queue** — inspect concepts, terminology, systems, processes, how-to instructions, and questions beside their exact source excerpts. Approve, edit, merge, tag, or discard candidates before they enter the Library.
- **Searchable Library** — search approved material by title, text, tags, source titles, and cited excerpts; filter by item type, tag, or course. Browse source-linked summaries and how-to guides.
- **Flashcards and cloze quizzes** — practice recall using approved items, reveal source-grounded answers, rate recall, and answer fill-in-the-blank questions drawn from suitable source passages.
- **Understanding dashboard** — track quiz accuracy, self-rated recall, recent attempts, and items needing more practice. These are study signals, not an objective measure of mastery.
- **Private accounts** — Clerk authentication protects the notebook UI and API. Signed-out visitors see only the sign-in/sign-up experience.
- **PostgreSQL persistence** — sources, pending and discarded review items, approved cards, citations, tags, and study attempts are saved to the signed-in account.
- **Full JSON backups** — download the entire saved study guide from the app header. JSON restore is available in **Privacy & data** and requires confirmation before replacing account data.
- **Calm, responsive reading experience** — a notebook-inspired interface with source passages kept close to the material being reviewed or studied.

### How the workflow works

1. **Bring a source:** paste notes or open a supported text file.
2. **Review candidates:** inspect each extracted passage, its classification, and its source.
3. **Build your Library:** approve useful items; edit, merge, tag, or discard the rest.
4. **Study and revisit:** use flashcards, cloze quizzes, summaries, and the understanding dashboard.
5. **Keep a copy:** download a full JSON backup whenever you need one.

**Extraction is deterministic and source-based.** The current implementation splits and classifies source passages using local rules; it does not call an external LLM, generate embeddings, or run a RAG pipeline. No AI-provider API key is required. Study prompts and derived views remain linked to the approved material and its citations.

Demo material can be loaded from **Privacy & data**. Review the confirmation before loading a demo or restoring a backup, and export your current notebook first.

## Tech stack

| Layer | Implementation |
| --- | --- |
| Client | React 19, TypeScript 5.9, Vite 7 |
| Styling and UI | Tailwind CSS 4, Radix UI primitives, shadcn-style components, Lucide icons |
| Client routing | Wouter |
| Authentication | Clerk React and Express SDKs; Replit-managed Clerk in the hosted project |
| API | Express 5 on Node.js, Pino request logging |
| Database | PostgreSQL, `pg`, Drizzle ORM, Drizzle Kit |
| API contract and validation | OpenAPI, Orval-generated TypeScript client and Zod schemas |
| Workspace and builds | pnpm workspaces, TypeScript project references, Vite client build, esbuild API bundle |

## Architecture and persistence

The React app uses same-origin `/api` requests. The API derives notebook ownership from the authenticated Clerk session, never from a client-supplied account ID.

The Drizzle schema defines a single `margin_notebooks` table:

| Column | PostgreSQL type | Purpose |
| --- | --- | --- |
| `user_id` | `text`, primary key | Clerk account identifier; one notebook per account |
| `revision` | `integer`, default `0` | Optimistic concurrency control |
| `data` | `jsonb` | Complete versioned notebook |
| `updated_at` | `timestamp with time zone` | Last successful save |

The JSON document contains `version`, `sources`, `items`, and `attempts`. Sources include their original text and metadata; items include review status and citations; attempts record flashcard ratings or quiz results. Uploaded files are read as text—the database stores the source text, not original binary files.

Saves update the notebook atomically and increment its revision. A stale revision receives `409 Conflict` instead of silently overwriting newer changes from another session. Failed saves offer recovery actions, including an unsaved JSON download.

Notebook responses use `Cache-Control: no-store, private`. Account data is not intended to be cached in browser storage. Older browser-local notebooks can be explicitly recovered after sign-in; they are never automatically assigned to whichever account signs in first.

Account privacy is enforced through authentication and server-side access checks. This is **not end-to-end encryption**. Downloaded JSON files contain source text and should be kept private.

## Routes

### App

| Route | Page |
| --- | --- |
| `/sign-in`, `/sign-up` | Authentication |
| `/` | Notebook overview |
| `/sources`, `/sources/:id` | Source collection and source reader |
| `/review` | Review Queue |
| `/library`, `/library/:id` | Approved Library and item detail |
| `/study` | Flashcards and cloze quizzes |
| `/understanding` | Study history and understanding signals |
| `/settings` | Privacy, demo material, import/export, and recovery |

All notebook pages require sign-in.

### API

| Method | Endpoint | Behavior |
| --- | --- | --- |
| `GET` | `/api/healthz` | Public health check; no study data |
| `GET` | `/api/notebook` | Load the current account's `{ revision, data }` snapshot |
| `PUT` | `/api/notebook` | Validate and save `{ revision, data }`; reject stale revisions |
| `GET` | `/api/notebook/export` | Download the current account's complete notebook JSON |

Notebook endpoints require a valid session. The server also mounts `/api/__clerk` for the hosted production authentication proxy.

## Project structure

```text
.
├── artifacts/
│   ├── margin/                  # React application
│   │   ├── public/              # Margin logo and static assets
│   │   ├── src/
│   │   │   ├── components/      # Auth boundary, shell, review/editor UI, backups
│   │   │   ├── lib/             # Models, extraction, study logic, account storage
│   │   │   └── pages/           # Sources, Review, Library, Study, Understanding
│   │   └── vite.config.ts
│   ├── api-server/
│   │   └── src/
│   │       ├── middlewares/     # Clerk proxy
│   │       └── routes/          # Health, authenticated notebook, JSON export
│   └── mockup-sandbox/          # Design/component preview workspace
├── lib/
│   ├── api-spec/                # OpenAPI contract and Orval configuration
│   ├── api-client-react/        # Generated client functions and query hooks
│   ├── api-zod/                 # Generated validation schemas
│   └── db/                     # PostgreSQL connection and Drizzle schema
├── scripts/                    # Workspace utilities
├── package.json
├── pnpm-workspace.yaml
└── replit.md                    # Project context and conventions
```

## Local setup

### Prerequisites

- **Node.js 24** and **pnpm 10**.
- A development PostgreSQL database.
- A compatible Clerk development application/configuration.
- A single origin that routes `/api/*` to Express and other requests to Vite.

The checked-in workspace targets Linux x64; native dependency overrides in `pnpm-workspace.yaml` may need adjustment on other platforms. Use pnpm, not npm or Yarn.

### 1. Install dependencies

From the repository root:

```sh
pnpm install
```

### 2. Configure environment variables

Provide values through process environment variables or your workspace's Secrets/configuration. **Never commit credentials or populated environment files.** The API and database scripts do not automatically load a root `.env` file.

| Variable | Used by | Requirement |
| --- | --- | --- |
| `DATABASE_URL` | API and Drizzle Kit | Required PostgreSQL connection string |
| `CLERK_SECRET_KEY` | API | Required server-only Clerk key |
| `CLERK_PUBLISHABLE_KEY` | API | Required Clerk publishable key |
| `VITE_CLERK_PUBLISHABLE_KEY` | Client | Required fallback publishable key for development |
| `PORT` | Each service | Required per process: API `8080`; client `24074` |
| `BASE_PATH` | Client | Required; use `/` for this app |
| `VITE_CLERK_PROXY_URL` | Client | Optional authentication proxy override; leave unset for ordinary local development |
| `NODE_ENV` | API | The API `dev` script sets `development`; use `production` for a production runtime |

The frontend and backend Clerk keys must belong to the same development application. Only publishable keys may use the `VITE_` prefix; Vite exposes those variables to the browser. `SESSION_SECRET` is not read by the current application.

**On Replit:** the hosted project uses managed Clerk and managed PostgreSQL configuration. Replit supplies the managed authentication keys and `DATABASE_URL`; do not replace them with unrelated credentials. The existing managed workflows supply service-specific ports and the client base path.

**Outside Replit:** provide your own development database and compatible Clerk configuration, including any required local-origin configuration. The hosted authentication setup is not a promise of a credential-free standalone clone.

### 3. Create the development schema

With `DATABASE_URL` exported in your shell:

```sh
pnpm --filter @workspace/db run push
```

This runs `drizzle-kit push`. Check that the connection points to a **development database** before applying schema changes.

### 4. Start the services

Run these from the repository root in separate terminals, with the appropriate variables above exported.

**API**

```sh
PORT=8080 pnpm --filter @workspace/api-server run dev
```

The API development script builds the server and starts the bundle; restart it after backend changes.

**Client**

```sh
PORT=24074 BASE_PATH=/ pnpm --filter @workspace/margin run dev
```

**Local routing**

There is no Vite `/api` development proxy configured in this repository. Opening Vite directly is not sufficient for the complete workflow: the app deliberately uses same-origin API requests.

On Replit, the managed preview handles routing. For another local environment, use a reverse proxy. For example, with Caddy installed separately, save this configuration as `Caddyfile` in a local working directory and run `caddy run --config ./Caddyfile` there:

```caddyfile
http://localhost:3000 {
    handle /api/* {
        reverse_proxy 127.0.0.1:8080
    }
    handle {
        reverse_proxy 127.0.0.1:24074
    }
}
```

Open `http://localhost:3000`, not the Vite port. Preserve the `/api` prefix and public host headers when configuring another proxy.

### Checks and builds

```sh
# Typecheck libraries, applications, and scripts
pnpm run typecheck

# Regenerate the API client and validation schemas after contract changes
pnpm --filter @workspace/api-spec run codegen

# Build the app and API separately
PORT=24074 BASE_PATH=/ pnpm --filter @workspace/margin run build
pnpm --filter @workspace/api-server run build
```

The frontend build is written to `artifacts/margin/dist/public`; the server bundle is `artifacts/api-server/dist/index.mjs`. Build commands run directly from a shell need the client `PORT` and `BASE_PATH` values; managed workflows inject them.

To check the running API through the shared local origin:

```sh
curl http://localhost:3000/api/healthz
```

Without a session, `/api/notebook` and `/api/notebook/export` should return `401`. For a functional walkthrough, sign in, add a source, approve one candidate while leaving another pending, complete a study attempt, reload, and download a JSON backup.
