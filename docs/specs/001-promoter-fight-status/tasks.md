# Naloge 001 – Promotor vidi status svojih dvobojev in razlog zavrnitve

Razdelitev [plan.md](plan.md) na majhne korake. Naloge izvajamo po vrsti; vsaka ima svoje
teste in se zaključi, ko testi in lint v spremenjeni mapi uspejo.
Veja: `feature/001-promoter-fight-status`.

## Backend

### 1. Servis `getMine`

- [x] V `backend/src/services/fight.service.ts` dodaj `export async function getMine(promoterId: number)`:
  `prisma.fight.findMany` z `where: { submittedById: promoterId }`, `include: fightInclude`,
  `orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]`. Brez preverjanja kluba.

**Testi** (`backend/tests/fight.service.test.ts`, v `vi.mock` dodaj `fight.findMany`, nov `describe('fight.service getMine')`):

- [x] `returns the fights submitted by the promoter` – vrne podatke iz `findMany`;
  `findMany` klican z `where: { submittedById: 10 }` in `include` z `boxer1`, `boxer2`, `winner`, `event`.
- [x] `orders fights from the newest entry` – `orderBy` je `[{ createdAt: 'desc' }, { id: 'desc' }]`.
- [x] `returns an empty list when the promoter has no fights` – `findMany` vrne `[]` → rezultat `[]`.

**Končano, ko:** `npm run lint` in `npm test` v `backend/` uspeta.

### 2. Route `GET /fights/my`

- [x] V `backend/src/routes/fight.routes.ts` dodaj `// GET /fights/my – promotor` z
  `authenticate, requireRole(Role.promoter)`, ki vrne `svc.getMine(req.user!.id)`.
  Postavi jo ob `GET /pending`, pred `GET /boxer/:boxerId`.
- [x] Napake po vzorcu `res.status(err.status ?? 500).json({ message: err.message })`.

**Testi:** brez novih avtomatskih testov (ni `supertest`; 401/403 pokriva
`tests/auth.middleware.test.ts`). Preveri v nalogi 7.

**Končano, ko:** `npm run lint`, `npm test` in `npm run build` v `backend/` uspejo.

## Frontend

### 3. API klient

- [x] V `frontend/src/api/index.ts` dodaj v objekt `fights`:
  `getMine: () => api.get<Fight[]>('/fights/my')`. Tip `Fight` že ima `status` in `rejectReason`.

**Testi:** pokrito v nalogi 5 (mock `fights.getMine`).

**Končano, ko:** `npm run lint` in `npm run build` v `frontend/` uspeta.

### 4. Zavihek in nalaganje podatkov

- [x] V `PromoterDashboard.tsx` razširi tip zavihka z `'mine'` in dodaj gumb **»Moji dvoboji«** v `tab-bar`.
- [x] Dodaj stanje `myFights: Fight[] | null` in `myFightsError: string`.
- [x] `useEffect` ob `tab === 'mine'` pokliče `fights.getMine()`; ob napaki nastavi
  `Dvobojev ni bilo mogoče naložiti.`
- [x] Prikaz: `null` → »Nalagam …«; `[]` → `<p className="empty">Niste še vnesli nobenega dvoboja.</p>`;
  napaka → `<p className="error">…</p>`.

**Testi** (nov `frontend/tests/PromoterDashboard.test.tsx`; mock `../src/api`:
`weightClasses.getAll`, `events.getAll`, `clubs.getMy`, `clubs.getBoxers`, `rankings`, `fights.getMine`;
render v `MemoryRouter`; `cleanup()` v `afterEach`):

- [x] `shows the "Moji dvoboji" tab and loads fights when it is opened` – po kliku je `fights.getMine` klican.
- [x] `shows a message when the promoter has no fights` – »Niste še vnesli nobenega dvoboja.«
- [x] `shows an error when the fights cannot be loaded` – `getMine` zavrne → »Dvobojev ni bilo mogoče naložiti.«

**Končano, ko:** `npm run lint`, `npm test` in `npm run build` v `frontend/` uspejo.

### 5. Tabela dvobojev s statusom in razlogom

- [x] Lokalna funkcija `MyFightsTable` v isti datoteki; stolpci
  **Datum | Boksar 1 | Boksar 2 | Dogodek | Izid | Zmagovalec | Status**.
- [x] Datum: `toLocaleDateString('sl-SI')`. Izid: `KO`, `TKO`, `decision` → Odločitev sodnikov, `draw` → Neodločeno.
- [x] Zmagovalec: pri `draw` »neodločeno«, sicer ime in priimek.
- [x] Status: `pending` → `badge-gray` **V potrjevanju**, `confirmed` → `badge-green` **Potrjen**,
  `rejected` → `badge-red` **Zavrnjen**.
- [x] Pri `rejected` z nepraznim `rejectReason` pod oznako prikaži `Razlog: …`.

**Testi** (`frontend/tests/PromoterDashboard.test.tsx`, testni podatki: en `pending`, en
`confirmed`, en `rejected` z razlogom, en `draw`):

- [x] `shows the status labels of all fights` – »V potrjevanju«, »Potrjen«, »Zavrnjen«.
- [x] `shows the rejection reason only for rejected fights` – razlog viden enkrat, pri potrjenem ni »Razlog:«.
- [x] `shows "neodločeno" instead of a winner for a draw`.
- [x] `shows the boxers, the event and the result of each fight` – imena boksarjev, ime dogodka, »Odločitev sodnikov«.

**Končano, ko:** `npm run lint`, `npm test` in `npm run build` v `frontend/` uspejo.

## Zaključek

### 6. Dokumentacija

- [x] V `docs/07-pregled-projekta.md` vrstico US-04 »promoter receives the reason«
  spremeni iz ⚠️ v ✅ in opiši, kje promotor vidi razlog (zavihek »Moji dvoboji«).
- [x] Po potrebi označi opravljene naloge v tem dokumentu.

**Testi:** brez.

### 7. Ročno preverjanje

Lokalno: `docker compose up -d db`, v `backend/` `npx prisma migrate deploy`, `npm run db:seed`,
nato `npm run dev` v `backend/` in `frontend/`. Seed nima dvobojev, zato jih vnesemo prek aplikacije.

- [ ] Kot promotor oddaj dva dvoboja → oba v »Moji dvoboji« s statusom *V potrjevanju*, najnovejši prvi.
- [ ] Kot admin enega potrdi, drugega zavrni z razlogom → promotor vidi *Potrjen* in *Zavrnjen* z razlogom.
- [ ] `GET /fights/my` brez žetona → 401; z žetonom admina → 403.
- [ ] Drugi promotor iz seeda v »Moji dvoboji« ne vidi dvobojev prvega.

### 8. Končna preverba in PR

- [x] `backend/`: `npm run lint`, `npm test` – vse uspe.
- [x] `frontend/`: `npm run lint`, `npm test`, `npm run build` – vse uspe.
- [x] Zaščitene datoteke (shema, migracije, seed, `package.json`, workflowi, Docker) niso spremenjene.
- [ ] Commit na veji `feature/001-promoter-fight-status`, PR v `main`; v opisu povezava na spec
  in število novih testov (3 backend + 7 frontend).
- [ ] CI na PR je zelen.
