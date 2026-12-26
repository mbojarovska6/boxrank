# BoxRank

[![CI/CD](https://github.com/mbojarovska6/boxrank/actions/workflows/ci-cd.yml/badge.svg?branch=main)](https://github.com/mbojarovska6/boxrank/actions/workflows/ci-cd.yml)

BoxRank je spletna rešitev, ki centralizira podatke o boksarjih, klubih in dvobojih
ter po vsakem potrjenem dvoboju avtomatsko preračuna rating boksarja (po principu,
podobnem Elo sistemu). Na podlagi ratinga in kategorije teže sistem tudi predlaga
primerne naslednje nasprotnike, kar olajša pošteno organizacijo dvobojev.

Projekt je nastal v okviru predmeta RIRS.

## Ciljni uporabniki

- Lokalne boksarske zveze / krovne organizacije
- Trenerji in promotorji klubov
- Boksarji
- Navijači in širša javnost

## Tehnologije

| Del sistema       | Tehnologija                                   |
|--------------------|------------------------------------------------|
| Frontend           | React (Vite), React Router, Axios/Fetch        |
| Backend            | Node.js, Express.js (REST API)                 |
| Podatkovna baza    | PostgreSQL                                      |
| ORM / migracije    | Prisma                                          |
| Avtentikacija      | JWT, bcrypt                                     |
| Lokalni razvoj     | Docker / Docker Compose                         |

## Struktura repozitorija

```
projekt/
├── README.md
├── .gitignore
├── frontend/           # React SPA (frontend aplikacija)
├── backend/            # Node.js/Express REST API
└── docs/               # projektna dokumentacija
    ├── 01-zasnova-resitve.md
    ├── 02-funkcionalnosti-in-obseg.md
    ├── 03-podatkovni-model.md
    ├── 04-arhitektura-in-tehnoloski-sklad.md
    ├── 05-uporabniske-zgodbe.md
    ├── 06-wireframes.md
    ├── wireframes/      # slike wireframe-ov
    └── adr/             # arhitekturne odločitve (MADR)
```

## Dokumentacija

- [Zasnova rešitve](docs/01-zasnova-resitve.md)
- [Funkcionalnosti in obseg](docs/02-funkcionalnosti-in-obseg.md)
- [Podatkovni model](docs/03-podatkovni-model.md)
- [Arhitektura in tehnološki sklad](docs/04-arhitektura-in-tehnoloski-sklad.md)
- [Uporabniške zgodbe](docs/05-uporabniske-zgodbe.md)
- [Wireframes](docs/06-wireframes.md)
- [Arhitekturne odločitve (ADR)](docs/adr/)

## Razvojni proces

Razvoj poteka po strategiji **GitHub Flow**: veja `main` je zaščitena, vse
spremembe se vanjo združujejo izključno preko pull requestov.

## Quality checks on pull requests

Every pull request into `main` runs these checks in addition to `lint`, `build` and `test`.
Each one writes its result as a comment on the pull request.

| Check | Where | What it does | Blocks merge |
|---|---|---|---|
| `e2e` | `ci-cd.yml`, tests in [`e2e/`](e2e/) | 5 Playwright tests of the main user flows against the real app (PostgreSQL with seed data, backend, frontend): login/logout, adding a boxer, creating an event, submitting and confirming a fight (rating goes up), rejecting a fight with a reason. A failed test fails the check; its video is uploaded as the `e2e-failed-test-videos` artifact and linked in the PR comment. | yes |
| `megalinter` | `megalinter.yml`, [`.mega-linter.yml`](.mega-linter.yml) | MegaLinter on the **changed files**: ESLint for `.ts`/`.tsx` (potential bugs, maintainability, agent shortcuts – rules in `.github/linters/eslint.config.mjs`), duplicate code with jscpd (fails above 5 %, dependencies/build output excluded), Semgrep security rulesets for TypeScript/React/Node/Express/JWT/secrets plus our rules in [`.semgrep/agent-shortcuts.yml`](.semgrep/agent-shortcuts.yml), Trivy for known HIGH/CRITICAL vulnerabilities in backend and frontend dependencies. | yes |
| `agent-scan` | `agent-config-scan.yml` | Snyk Agent Scan of `.mcp.json` and `.claude/skills/` – runs only when a `SKILL.md`, `.claude/**`, `.mcp.json` or `.github/mcp.json` changes. MCP servers are not started. Needs the `SNYK_TOKEN` secret. | shown as failed check |

**Agent shortcuts that are detected:** empty `catch` blocks, `throw new Error('Not implemented')`
stubs, focused or skipped tests (`test.only`, `it.skip`, `describe.only`, `.todo`) and `@ts-ignore`.

**Spec and ADR compliance:** GitHub Agentic Workflows are not available for this repository, so
the skill [`.claude/skills/check-spec-compliance`](.claude/skills/check-spec-compliance/SKILL.md)
tells the coding agent to compare a merged PR with its spec (`docs/specs/`) and the ADRs
(`docs/adr/`), list every deviation with location, requirement and proposed fix, and open an
issue for it. Test run on PR #9: [`docs/compliance/pr-9.md`](docs/compliance/pr-9.md).

Run the E2E tests locally (database running and seeded, see AGENTS.md):
`cd e2e && npm ci && npx playwright install chromium && npx playwright test`

## Deployed application

- Application: https://boxrank-mbojarovska.netlify.app
- Backend API: https://boxrank-backend.onrender.com

The backend runs on Render's free plan and sleeps when it is not used, so the first request can take up to about 50 seconds.

## CI/CD pipeline

The pipeline is defined in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) and runs on every pull request to `main` and on every push to `main`.

| Job | What it does |
|---|---|
| `lint` | Runs ESLint on the backend and the frontend. Any lint error fails the job. |
| `build` | Installs dependencies (with npm caching), builds the backend (TypeScript) and the frontend (Vite), and uploads the builds as artifacts (`backend-build`, `frontend-dist`). |
| `test` | Runs the Vitest tests of the backend and the frontend with coverage and uploads the coverage report as an artifact (`coverage-report`). A failing test fails the job. |
| `deploy` | Runs only on a push to `main` and only after `lint`, `build` and `test` succeed. Uses the `production` environment and the build artifacts (no rebuild): the backend build is packaged as a Docker image and deployed to Render together with a PostgreSQL database, and the frontend is deployed to Netlify. |

The frontend gets the address of the deployed backend from the `VITE_API_URL` variable. Tokens and deploy hooks are stored in GitHub Secrets. The `main` branch is protected: changes are merged only through pull requests, and the `lint`, `build` and `test` checks must pass.

## Loop engineering (AI agent loop)

Issues are solved by an AI agent and merged automatically when it is safe, otherwise after a
human approval.

```
issue (type + size label) ──@pullfrog──▶ Pullfrog agent writes code, opens PR "Closes #n"
        ▼
ai-review: separate reviewer agent ──▶ APPROVE  or  REQUEST_CHANGES ──▶ Pullfrog fixes (max 2×)
        │                                                    └─ 3rd time: label needs-human, stop
        ▼
lint · build · test · merge-gate (required checks) ──▶ auto-merge  or  wait for human approval
```

| Part | Where | What it does |
|---|---|---|
| Implementing agent | Pullfrog (`.github/workflows/pullfrog.yml`), Claude Opus via the owner's Claude subscription | Started by `@pullfrog` in an issue. Reads `AGENTS.md` → *Issue workflow* and adapts to type and size: small Bug/Task = limited change + test; large = plan first; Feature = `spec.md`, `plan.md`, `tasks.md` first. |
| Reviewer agent | `.github/workflows/agent-loop.yml` → `ai-review` (Claude Code, `claude-sonnet-5-5`, posts as `github-actions[bot]`) | A different agent and model than the implementer. Approves only when it finds nothing to fix, otherwise requests changes; Pullfrog's *Address reviews* applies them. After 2 rounds it adds `needs-human` and stops. |
| Merge policy | `agent-loop.yml` → `merge-policy` job (`.github/scripts/merge-gate.mjs`) | Publishes the required status `merge-gate`: pending (yellow) while it waits, success when the PR may be merged. Passes for auto-merge only for type **Bug/Task** + `size:small`, no `needs-human`, no sensitive files, and AI approval of the latest commit. Everything else passes only after a **human approves the latest commit**. When it passes it turns on auto-merge. |
| Repository rules | Ruleset `main` | PR required, 1 approval of the latest push, stale approvals dismissed, required checks `lint`, `build`, `test`, `merge-gate`. The repository admin can always step in (bypass for pull requests). |

**Sensitive files** (never auto-merged): `.github/**` (pipeline and agent workflows),
`.claude/**`, `.mcp.json`, `AGENTS.md`, `CLAUDE.md`, Prisma schema/migrations/seed, `.env*`,
Dockerfiles, `docker-compose*.yml`, `package.json`, `package-lock.json`, `frontend/public/_redirects`.

**Labels:** `size:small`, `size:large` (one per issue) and `needs-human` (PR handed to a human).
Issue types: Bug, Feature, Task.

**Merge queue:** `ci-cd.yml` and `agent-loop.yml` also run on `merge_group`. GitHub offers
*Require merge queue* only for repositories owned by an organization; in this personal
repository auto-merge merges a PR as soon as its required checks pass. In an organization
repository the same files work with the merge queue switched on in the ruleset.

**Secrets:** `CLAUDE_CODE_OAUTH_TOKEN` (reviewer, from `claude setup-token`) and
`AUTOMERGE_TOKEN` (fine-grained token for this repository with *Contents* and *Pull requests*
read/write, so that an auto-merged PR still starts the deploy job). Pullfrog keeps its own
Claude subscription token (`npx pullfrog auth claude`). No secret is stored in the repository.

### Issues solved with the loop

| Issue | Type / size | PR | How it was merged |
|---|---|---|---|
| #14 Fight winner must be one of the two boxers | Bug / size:small | #19 | AI review approved → merge-gate allowed → auto-merged |
| #15 Same boxer as boxer 1 and boxer 2 | Bug / size:small | #21 | AI review approved → auto-merged |
| #16 Rankings "Naprej" opens an empty page | Bug / size:small | #23 | AI review approved → auto-merged |
| #17 "Ereignis" → "Dogodek" | Task / size:small | #20 | AI review approved → auto-merged |
| #18 Admin page for weight classes (major) | Feature / size:large | #22 | spec, plan and tasks first (`docs/specs/002-admin-weight-classes/`); AI review approved; merged only after a **human approval** |

| #25 Fight result with a date in the future | Bug / size:small | #28 | AI review approved → auto-merged (first PR with the `merge-gate` commit status) |
| #26 Rankings: 25 boxers per page, frontend only | Task / size:small | #27 | AI review approved → auto-merged |
| #29 English messages on the admin page | Task / size:small | #30, #33 | conflicts with the AGENTS.md rule "messages in Slovenian": #30 was approved and auto-merged by mistake, reverted in #31, loop made stricter in #32; the rerun #33 got `needs-human`, merge-gate waited, and a human closed it (rule kept) |

The Pullfrog setup PR #12 (no issue, changes `.github/workflows/`) was also stopped by merge-gate until a human approved it.
