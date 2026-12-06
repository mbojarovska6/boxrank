---
name: write-tests
description: Use when writing or updating automated tests in BoxRank – backend service/middleware tests with Vitest and a mocked Prisma, or frontend component/page tests with Vitest and Testing Library. Use it for every new feature or bug fix.
---

# Write tests the BoxRank way

Tests use **Vitest**. Run them with `npm test` in `backend/` or `frontend/`.
Every new feature gets tests for its success path and for every error it can return.

## Backend (`backend/tests/<name>.test.ts`)

- Test **services** directly; do not start Express and do not use a real database.
- Mock Prisma at the top of the file, listing only the methods the service uses:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/prisma', () => ({
  default: {
    fight: { findMany: vi.fn() },
    club: { findUnique: vi.fn() },
  },
}));

import prisma from '../src/prisma';
import { getMine } from '../src/services/fight.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any;

describe('fight.service getMine', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns the fights submitted by the promoter', async () => {
    db.club.findUnique.mockResolvedValue({ id: 1 });
    db.fight.findMany.mockResolvedValue([{ id: 7, status: 'rejected' }]);
    await expect(getMine(10)).resolves.toHaveLength(1);
    expect(db.fight.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ submittedById: 10 }),
    }));
  });

  it('returns 404 when the promoter has no club', async () => {
    db.club.findUnique.mockResolvedValue(null);
    await expect(getMine(10)).rejects.toMatchObject({ status: 404 });
  });
});
```

- Errors are checked with `rejects.toMatchObject({ status: <code> })`.
- Middleware tests build fake `req`/`res` objects (see `tests/auth.middleware.test.ts`).
- Test names say the expected behaviour in plain English (`'returns 403 when …'`).

## Frontend (`frontend/tests/<Name>.test.tsx`)

- Environment is `jsdom`; `tests/setup.ts` provides `localStorage`. Do not remove it.
- Render with `@testing-library/react`; wrap in `AuthProvider` and `MemoryRouter` when the
  component needs them (see `tests/ProtectedRoute.test.tsx`).
- Mock the API module instead of the network:

```ts
vi.mock('../src/api', async (orig) => ({
  ...(await orig<typeof import('../src/api')>()),
  fights: { getMine: vi.fn().mockResolvedValue({ data: [] }) },
}));
```

- Find elements by visible text (`screen.findByText('Zavrnjen')`), and call `cleanup()`
  in `afterEach`.

## Finish

1. `npm test` in each changed folder – all tests pass.
2. `npm run lint` – 0 errors (tests are linted too).
3. Mention the number of new tests in the pull request description.
