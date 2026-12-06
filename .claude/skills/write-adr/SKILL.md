---
name: write-adr
description: Use when an architectural or technology decision is made or changed in BoxRank (new library, new service, data model approach, auth, deployment) and it must be recorded as an ADR in docs/adr.
---

# Write an ADR

1. List `docs/adr/` and take the next number (`0006`, `0007`, …).
2. Copy `docs/adr/adr-template.md` to `docs/adr/<number>-<short-kebab-title>.md`.
3. Fill it in **Slovenian**, like the existing ADRs: context and problem, at least two
   considered alternatives, the chosen one with a reason, and good/bad consequences.
4. Status `predlagano` until the user confirms, then `sprejeto`. Date = today (YYYY-MM-DD).
5. If the ADR replaces an older one, set the old one's status to
   `zamenjano z ADR-<number>` – only after asking the user.
6. Link the new ADR in the pull request description.
