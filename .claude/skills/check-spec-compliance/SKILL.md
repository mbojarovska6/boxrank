---
name: check-spec-compliance
description: Use after a pull request is merged into main (or when asked to check a PR) to compare its changes with the matching spec in docs/specs and the ADRs in docs/adr, report deviations with location, requirement and proposed fix, and open a GitHub issue for each real deviation.
---

# Check a merged PR against specs and ADRs

Input: a pull request number (e.g. `#9`). If none is given, use the last PR merged into `main`.

## 1. Collect the change
- Read the PR title, description and linked issue (GitHub MCP, or `gh pr view <n>`).
- Get the diff of the merge: `git show --stat <merge-commit>` and `git diff <merge-commit>^1 <merge-commit>`.
- List the changed files and group them: backend (routes, services, prisma), frontend, tests, docs.

## 2. Find the documents that apply
- **Spec:** the folder in `docs/specs/<nnn>-<name>/` named in the PR or issue, or whose
  user story matches the change. Read `spec.md` (acceptance criteria, out of scope),
  `plan.md` and `tasks.md`.
- **User stories:** `docs/05-uporabniske-zgodbe.md` (the US-xx the change belongs to).
- **ADRs:** every `docs/adr/*.md` with status `sprejeto` whose decision touches the changed
  area (e.g. 0003 JWT for auth, 0004 promoter submits / admin confirms for fights,
  0001 separate frontend/backend, 0002 PostgreSQL, 0005 Docker Compose).
- Also check the rules in `AGENTS.md` (layering, error format, Slovenian messages).

## 3. Compare
For every acceptance criterion and every relevant ADR decision, decide:
- ✅ **met** – point to the code that implements it;
- ❌ **deviation** – the code does something else, less, or more than allowed
  (also: something listed as *out of scope* was implemented, or a task in `tasks.md`
  is ticked but not done);
- ❓ **cannot be assessed** – the requirement is unclear, missing, or contradicts another
  document. Say exactly what is unclear.

Only report real deviations you can point to in the code. Do not report style issues.

## 4. Report (always)
Write the result in English, in this format:

```
## Spec/ADR compliance – PR #<n> <title>
Documents used: <spec folder>, <ADRs>, <user stories>
Summary: <1–3 sentences: compliant / N deviations / M not assessable>

| # | Location (file:line) | Requirement / ADR | Deviation | Proposed fix |
|---|---|---|---|---|

Not assessable:
- <requirement> – <why: unclear / missing documentation>
```

Save it as `docs/compliance/pr-<n>.md` and show it to the user.

## 5. Issues
For each ❌ deviation create **one GitHub issue** (ask the user before creating it):
- Title: `Spec deviation: <short description> (PR #<n>)`
- Body: location, the requirement or ADR quoted, what the code does, the proposed fix,
  and a link to the PR.
- Type `Bug` (or `Task` for documentation gaps), label `size:small` or `size:large`.
If there are no deviations, create no issue and say so in the report.
