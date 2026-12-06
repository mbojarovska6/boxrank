---
name: add-api-endpoint
description: Use when adding a new REST endpoint to the BoxRank backend (a new route in backend/src/routes or a new service function), including exposing it in the frontend API client. Covers route, service, auth, validation, error handling, client function and tests.
---

# Add a new API endpoint

Follow these steps in order. Read `AGENTS.md` first if you have not yet.

## 1. Decide the shape

- Method + path in the existing style: plural resource, kebab-case
  (`GET /fights/my`, `PUT /boxers/:id/suspend`). Put it in the matching
  `backend/src/routes/<resource>.routes.ts`. A fixed path such as `/my` or `/pending`
  must be registered **before** any `/:id` route of the same method.
- Who may call it: public, any logged-in user (`authenticate`) or a role
  (`authenticate, requireRole(Role.promoter)`).
- Check `docs/05-uporabniske-zgodbe.md` for the acceptance criteria.
- If it needs a database change, stop and ask the user (schema and migrations are protected).

## 2. Service (business rules)

In `backend/src/services/<resource>.service.ts` add an exported `async function`:

```ts
export async function getMine(promoterId: number) {
  const club = await prisma.club.findUnique({ where: { promoterId } });
  if (!club) throw Object.assign(new Error('Nimate dodeljenega kluba.'), { status: 404 });
  return prisma.fight.findMany({ where: { submittedById: promoterId }, include: fightInclude });
}
```

- Throw errors as `Object.assign(new Error('<Slovenian message>'), { status })`.
- Reuse existing `include` objects so responses have the same shape.
- No `any`; use Prisma types.

## 3. Route (HTTP layer)

```ts
// GET /fights/my – promotor
router.get('/my', authenticate, requireRole(Role.promoter), async (req: Request, res: Response): Promise<void> => {
  try {
    res.json(await svc.getMine(req.user!.id));
  } catch (e) {
    const err = e as { status?: number; message?: string };
    res.status(err.status ?? 500).json({ message: err.message });
  }
});
```

- Validate bodies and query strings with `zod` (`safeParse`, answer 400 with the first error).
- Add a one-line comment above the route: `// METHOD /path – role`.

## 4. Frontend API client

In `frontend/src/api/index.ts` add the call to the matching object
(e.g. `fights.getMine: () => api.get<Fight[]>('/fights/my')`) and extend the types at the
bottom of the file if the response has new fields. Never call axios directly from a page.

## 5. Tests

Use the `write-tests` skill: at least one test for the success case and one per error
status the service can throw.

## 6. Check

In `backend/` (and `frontend/` if changed): `npm run lint`, `npm test`, and `npm run build`
in `frontend/`. Everything must pass before you report the endpoint as done.
