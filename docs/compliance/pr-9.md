## Spec/ADR compliance – PR #9 Promoter sees fight status and rejection reason (spec 001)

Checked with the skill `.claude/skills/check-spec-compliance` on the merge commit `d6214e9`.

Documents used: `docs/specs/001-promoter-fight-status/` (spec, plan, tasks), US-04 in
`docs/05-uporabniske-zgodbe.md`, ADR 0001, 0003, 0004, rules in `AGENTS.md`.

Summary: the change is **compliant** with spec 001 and the ADRs – all 6 acceptance criteria are
met and nothing out of scope was implemented. **0 deviations**, 1 point that cannot be fully
assessed, 1 note. No issue was opened.

| # | Acceptance criterion / ADR | Status | Location |
|---|---|---|---|
| 1 | New tab "Moji dvoboji" on the promoter dashboard | ✅ met | `frontend/src/pages/PromoterDashboard.tsx:164` |
| 2 | All fights of the logged-in promoter, newest first | ✅ met | `backend/src/services/fight.service.ts:72-76` (`submittedById`, `createdAt desc`) |
| 3 | Row: date, both boxers, event, method, winner / "neodločeno", status V potrjevanju / Potrjen / Zavrnjen | ✅ met | `PromoterDashboard.tsx:11-15, 31-51` |
| 4 | Rejection reason shown for rejected fights | ✅ met | `PromoterDashboard.tsx:24` |
| 5 | Empty state "Niste še vnesli nobenega dvoboja." | ✅ met | `PromoterDashboard.tsx:273` |
| 6 | Only own fights; 401 without login, 403 for other roles | ✅ met | `backend/src/routes/fight.routes.ts:50` (`authenticate`, `requireRole(Role.promoter)`, `req.user.id`) |
| – | Out of scope: no data model change, no editing, no notifications | ✅ respected | no change in `backend/prisma/` |
| – | ADR 0004 (promoter submits, admin confirms) | ✅ respected | new endpoint is read-only |
| – | ADR 0003 (JWT) / ADR 0001 (separate frontend–backend) | ✅ respected | JWT middleware; frontend calls the API only through `frontend/src/api/index.ts` |

Deviations: none.

Not assessable:
- **US-04 "promotor prejme razlog zavrnitve"** – "prejme" (receives) can mean a notification or
  only that the reason is visible. Spec 001 chose "visible in the dashboard" and put
  notifications out of scope, but US-04 itself was not updated. Proposed fix: clarify US-04 in
  `docs/05-uporabniske-zgodbe.md`.

Note (not a deviation):
- AC 6 (401/403) is enforced by the existing middleware but has no automated test at route
  level; the spec only asks for service and frontend tests. Proposed improvement: add a route
  test for `GET /fights/my` without a token (401) and with an admin token (403).
- The PR also changed `.mcp.json` and `AGENTS.md` (GitHub MCP `actions` toolset). This is not
  part of spec 001, but it is explained in the PR description as a confirmed intervention.
