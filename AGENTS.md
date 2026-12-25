# AGENTS.md – BoxRank

Instructions for coding agents (Claude Code, Codex, OpenCode …) working on this repository.
BoxRank is a web app for boxing clubs: promoters submit fights, an admin confirms them,
and confirmed fights update each boxer's Elo rating and the rankings per weight class.

## Commands

Run every command from the folder named in the first column.

| Folder | Install | Start (dev) | Lint | Tests | Build |
|---|---|---|---|---|---|
| `backend/` | `npm ci` then `npx prisma generate` | `npm run dev` (port 3000) | `npm run lint` | `npm test` | `npm run build` |
| `frontend/` | `npm ci` | `npm run dev` (port 5173) | `npm run lint` | `npm test` | `npm run build` |

- Database for local development: `docker compose up -d db` in the repository root, then in
  `backend/`: `npx prisma migrate deploy` and `npm run db:seed`.
- Coverage: `npm run test:coverage` in either folder.
- Backend tests do not need a database (Prisma is mocked with `vi.mock`).

## Rule: check before you hand over

Before you say a change is done, run **lint and tests in every folder you changed**
(`npm run lint` and `npm test`, and `npm run build` for the frontend). All must pass.
CI (`.github/workflows/ci-cd.yml`) runs the same commands and blocks merging into `main`.

## Project structure

```
backend/                 Node.js + Express + TypeScript REST API
  src/index.ts           app setup and route mounting
  src/routes/*.routes.ts HTTP layer: zod validation, auth, status codes
  src/services/*.service.ts  business rules and Prisma queries
  src/middleware/auth.middleware.ts  authenticate (JWT) and requireRole(...)
  prisma/schema.prisma   data model; prisma/migrations/ ; prisma/seed.ts test data
  tests/*.test.ts        Vitest unit tests
frontend/                React 18 + TypeScript + Vite
  src/api/index.ts       all API calls and shared types (axios client in api/client.ts)
  src/pages/*.tsx        one component per page (PromoterDashboard, AdminDashboard …)
  src/components/        Navbar, ProtectedRoute
  src/context/AuthContext.tsx  logged-in user and token
  tests/*.test.tsx       Vitest + Testing Library tests (jsdom)
docs/                    project documentation (Slovenian)
.claude/skills/          repeatable procedures for the agent
.github/workflows/ci-cd.yml  CI/CD: lint, build, test, deploy
```

## Documentation – when to read it

| File | Read it when |
|---|---|
| `docs/05-uporabniske-zgodbe.md` | implementing or changing a feature – user stories and acceptance criteria |
| `docs/03-podatkovni-model.md` | touching the database or Prisma models |
| `docs/04-arhitektura-in-tehnoloski-sklad.md` | adding a layer, library or service |
| `docs/adr/*.md` | before changing an architectural decision; write a new ADR for a new one |
| `docs/07-pregled-projekta.md` | to know which features are missing or incomplete |
| `docs/specs/<nnn>-<name>/` | working on a feature that has a spec: follow spec → plan → tasks |

## Conventions

- Language: code, identifiers and comments in English; **user-facing messages in Slovenian**
  (e.g. `'Dvoboj ne obstaja.'`), matching the existing UI.
- Backend layering: routes only validate input (zod), check auth and map errors to HTTP;
  all business rules live in services.
- Errors in services: `throw Object.assign(new Error('<sporočilo>'), { status: <code> })`;
  routes answer `res.status(err.status ?? 500).json({ message: err.message })`.
- Auth on routes: `authenticate` then `requireRole(Role.admin | Role.promoter | …)`.
- No `any`: use Prisma types (e.g. `Prisma.BoxerWhereInput`) or explicit interfaces.
- File names: backend `camelCase.routes.ts` / `camelCase.service.ts`; frontend pages and
  components `PascalCase.tsx`; tests `<name>.test.ts(x)` in the `tests/` folder.
- Frontend calls the backend only through `src/api/index.ts`; never hard-code URLs
  (production uses `VITE_API_URL`).
- New feature = new tests (see skill `write-tests`). Keep functions small; 2-space indent,
  single quotes, semicolons (ESLint enforces the rest).
- Git: work on a branch (`feature/…`, `fix/…`, `docs/…`), open a pull request into `main`.

## Do not change without explicit user confirmation

- `backend/prisma/schema.prisma` and `backend/prisma/migrations/` (database structure)
- `.github/workflows/` (CI/CD pipeline and deployment)
- `docker-compose.yml`, `backend/Dockerfile*`, `frontend/public/_redirects`
- any `.env` / `.env.*` file, `package.json` dependencies, `package-lock.json` by hand
- `backend/prisma/seed.ts` (shared test accounts)

Ask first, explain why the change is needed, then wait for a yes.

## Security restrictions (enforced in `.claude/settings.json`)

- The agent **cannot read** `.env` files, `*.pem`, `*.key` or other secrets.
- The agent **cannot run** `rm -rf`, `git push --force` / `-f`, `git reset --hard`,
  `git clean`, `npx prisma migrate reset`, `docker compose down -v`.
- Editing the protected files listed above **asks the user** for permission first.
- Secrets (GitHub token, database URL, JWT secret) come from environment variables, never
  from files in the repository.

## Automatic feedback

- Hook (`.claude/hooks/lint-changed.mjs`): after every edit of a `.ts`/`.tsx` file in
  `backend/` or `frontend/`, ESLint runs on that file with `--fix` and reports remaining
  errors back to the agent. Fix them before continuing.
- MCP server `github` (`.mcp.json`): read issues, pull requests and CI (Actions) results of
  this repository, and open pull requests. Needs `GITHUB_PERSONAL_ACCESS_TOKEN` in the
  environment. Reading CI results needs the `actions` toolset, enabled through the
  `X-MCP-Toolsets` header in `.mcp.json`; without it the server has no workflow-run tools.
  Keep `actions` in that list when you change it.

## Skills (`.claude/skills/`)

- `add-api-endpoint` – adding a new REST endpoint (route + service + API client + tests)
- `write-tests` – writing backend/frontend tests the way this project does it
- `write-adr` – recording an architectural decision in `docs/adr/`

## Issue workflow (Pullfrog loop)

When you are started from an issue (`@pullfrog`), first read its **Issue Type** and its
**size label** (`gh api repos/{owner}/{repo}/issues/<n> --jq '.type.name, [.labels[].name]'`),
then work as the table says. If the type or the size is missing, ask in the issue and stop.

| Type + size | How to work |
|---|---|
| Bug / Task + `size:small` | Limited change: touch only what the issue needs, add or fix a test that proves it, run lint and tests. |
| Bug / Task + `size:large` | First write a plan (files to change, risks, what to check after the change) at the top of the PR description, then implement and check exactly those points. |
| Feature (any size) | Before code, write `docs/specs/<nnn>-<name>/spec.md`, `plan.md` and `tasks.md` (short for a small feature), then implement task by task and tick the tasks. |

- One issue = one branch (`fix/<n>-…`, `feature/<n>-…`) = one PR into `main`. The PR
  description starts with `Closes #<n>` and says how the change was checked.
- Do not change protected files (list above), `.claude/`, `.mcp.json`, `AGENTS.md` or
  `CLAUDE.md` unless the issue asks for it; then say so in the PR (a human must approve it).
- You never review or approve your own PR: the AI reviewer in
  `.github/workflows/agent-loop.yml` (a different model) does that.
- **Conflicts:** if the issue asks for something that breaks a rule in this file (e.g. English
  user-facing messages), do not decide yourself: explain the conflict in the PR and add `needs-human`.
- **Correction limit:** apply review fixes at most **2 times** per PR. If the PR has the label
  `needs-human`, or a 3rd round would be needed, stop: comment what is left and do not push.
- A pending `merge-gate` status is not a CI error: it means the PR waits for an approval.
  Never try to fix it.
