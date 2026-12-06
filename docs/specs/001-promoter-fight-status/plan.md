# Plan 001 – Promotor vidi status svojih dvobojev in razlog zavrnitve

Tehnični plan za [spec.md](spec.md). Naslednji korak: `tasks.md`.

## Povzetek

Dodamo eno novo končno točko `GET /fights/my` (samo vloga `promoter`), ki vrne dvoboje,
ki jih je vnesel prijavljeni promotor (`Fight.submittedById`), urejene od najnovejšega vnosa.
V `PromoterDashboard.tsx` dodamo četrti zavihek **»Moji dvoboji«**, ki te dvoboje prikaže
v tabeli s statusom in razlogom zavrnitve.

Podatkovni model, migracije, seed, odvisnosti in CI ostanejo nespremenjeni.

## Obstoječe stanje (kar uporabimo)

| Kaj | Kje | Opomba |
|---|---|---|
| `Fight.submittedById`, `status`, `rejectReason`, `createdAt` | `backend/prisma/schema.prisma` | Vsi potrebni podatki že obstajajo. `submittedById` ni relacija in nima indeksa; za obseg tega projekta to ni težava (sprememba sheme je izven obsega). |
| `submittedById` = ID promotorja | `fight.routes.ts`, `POST /fights` | Nastavi se na `req.user!.id`, zato je filter po `submittedById` pravilen. |
| `fightInclude` | `fight.service.ts` | Vrne `boxer1`, `boxer2`, `winner`, `event` – isto obliko kot `/fights/pending`. |
| `authenticate`, `requireRole` | `auth.middleware.ts` | Vrneta 401 (brez/neveljaven žeton) in 403 (napačna vloga) – pokrije AC 6. |
| Tip `Fight` | `frontend/src/api/index.ts` | Že vsebuje `status` in `rejectReason?`; razširitev tipov ni potrebna. |
| CSS razredi `.badge-green`, `.badge-red`, `.badge-gray`, `.empty`, `.error` | `frontend/src/*.css` | Za prikaz statusov, praznega stanja in napake; nov CSS ni potreben. |

## Backend

### Servis – `backend/src/services/fight.service.ts`

Nova funkcija:

```ts
export async function getMine(promoterId: number) {
  return prisma.fight.findMany({
    where: { submittedById: promoterId },
    include: fightInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
}
```

- Vrne **vse** statuse (`pending`, `confirmed`, `rejected`) – AC 2.
- Razvrščanje po `createdAt` padajoče (»od najnovejšega vnosa«), `id` kot drugi ključ za
  stabilen vrstni red pri enakem času.
- **Odločitev:** brez preverjanja kluba. Primer v skillu `add-api-endpoint` vrne 404, če
  promotor nima kluba, vendar spec tega ne zahteva: promotor brez kluba ne more vnesti
  dvoboja, zato dobi prazen seznam in vidi sporočilo iz AC 5. Tako je manj poti napak.
- `rejectReason` je že del modela in ga `findMany` vrne brez dodatnega `select`.

### Route – `backend/src/routes/fight.routes.ts`

```ts
// GET /fights/my – promotor
router.get('/my', authenticate, requireRole(Role.promoter), async (req, res) => { ... });
```

- Postavimo jo ob `GET /pending`, pred `GET /boxer/:boxerId`. Trenutno ni nobene
  `GET /:id` route, a fiksne poti po pravilu vedno registriramo pred parametriziranimi.
- Ni vhodnih podatkov (ID promotorja pride iz žetona), zato zod validacija ni potrebna.
- Napake: običajen vzorec `res.status(err.status ?? 500).json({ message: err.message })`.
- Varnost (AC 6): ID se vzame izključno iz `req.user!.id`; ni parametra, s katerim bi
  promotor zahteval dvoboje drugega promotorja. Admin in boksar dobita 403, brez žetona 401.

## Frontend

### API klient – `frontend/src/api/index.ts`

```ts
export const fights = {
  ...
  getMine: () => api.get<Fight[]>('/fights/my'),
};
```

### Stran – `frontend/src/pages/PromoterDashboard.tsx`

1. Razširimo tip zavihka: `'boxers' | 'fight' | 'event' | 'mine'` in dodamo gumb
   **»Moji dvoboji«** v `tab-bar` (AC 1).
2. Stanje: `myFights: Fight[] | null` (`null` = še ni naloženo) in `myFightsError: string`.
3. Nalaganje: ob vsakem odprtju zavihka (`useEffect` na `tab === 'mine'`) pokličemo
   `fights.getMine()`. Tako se dvoboj, oddan v zavihku »Vnesi dvoboj«, takoj pokaže.
   Ob napaki: `<p className="error">Dvobojev ni bilo mogoče naložiti.</p>`.
4. Prikaz:
   - `myFights === null` → nič ali »Nalagam …« (da prazno sporočilo ne utripne).
   - prazen seznam → `<p className="empty">Niste še vnesli nobenega dvoboja.</p>` (AC 5).
   - sicer tabela s stolpci (AC 3):
     **Datum | Boksar 1 | Boksar 2 | Dogodek | Izid | Zmagovalec | Status**
5. Pretvorbe za prikaz (majhne pomožne funkcije/konstante v isti datoteki):

   | Polje | Vrednost → prikaz |
   |---|---|
   | `date` | `new Date(date).toLocaleDateString('sl-SI')` (kot pri dogodkih) |
   | `result` | `KO` → KO, `TKO` → TKO, `decision` → Odločitev sodnikov, `draw` → Neodločeno (iste oznake kot v obrazcu) |
   | zmagovalec | `result === 'draw'` → »neodločeno«, sicer `winner.firstName winner.lastName` |
   | `status` | `pending` → `badge-gray` **V potrjevanju**, `confirmed` → `badge-green` **Potrjen**, `rejected` → `badge-red` **Zavrnjen** |

6. Razlog zavrnitve (AC 4): pri `status === 'rejected'` pod oznako statusa prikažemo
   `Razlog: {rejectReason}` (v isti celici, manjša pisava). Pri drugih statusih se ne
   prikaže. Če je `rejectReason` prazen (stari podatki), prikažemo samo oznako.

Komponenta je že dolga; tabelo lahko izločimo v lokalno funkcijo `MyFightsTable` v isti
datoteki. Nove datoteke v `components/` ne odpiramo, ker se tabela uporablja samo tu.

## Testi

### Backend – `backend/tests/fight.service.test.ts`

V obstoječi `vi.mock` dodamo `fight.findMany` in nov `describe('fight.service getMine')`:

- vrne dvoboje promotorja in pokliče `findMany` z `where: { submittedById: 10 }`;
- razvršča po `createdAt` padajoče (preveri argument `orderBy`);
- vrne prazen seznam, ko promotor nima dvobojev.

AC 6 (401/403) zagotavlja obstoječi middleware, ki je že pokrit v
`tests/auth.middleware.test.ts`. Testov HTTP routes ne dodajamo, ker projekt nima
`supertest` (nova odvisnost bi zahtevala potrditev) – preverimo ročno (spodaj).

### Frontend – nov `frontend/tests/PromoterDashboard.test.tsx`

- `vi.mock('../src/api', …)`: `weightClasses.getAll`, `events.getAll`, `clubs.getMy`,
  `clubs.getBoxers` vrnejo prazne podatke; `fights.getMine` vrne testne dvoboje.
- Render v `MemoryRouter` (stran uporablja `Link`), klik na »Moji dvoboji«.
- Primeri:
  1. prikaže vse tri oznake statusa: »V potrjevanju«, »Potrjen«, »Zavrnjen«;
  2. pri zavrnjenem dvoboju prikaže razlog, pri potrjenem ne;
  3. pri neodločenem dvoboju prikaže »neodločeno« namesto zmagovalca;
  4. pri praznem seznamu prikaže »Niste še vnesli nobenega dvoboja.«;
  5. ob napaki API-ja prikaže »Dvobojev ni bilo mogoče naložiti.«
- `cleanup()` v `afterEach`.

## Ročno preverjanje

Z lokalno bazo in seedom (`docker compose up -d db`, `npm run db:seed`):

1. Kot promotor oddaj dvoboj → v »Moji dvoboji« je status *V potrjevanju*.
2. Kot admin en dvoboj potrdi, drugega zavrni z razlogom → promotor vidi *Potrjen* in
   *Zavrnjen* z razlogom.
3. `GET /fights/my` brez žetona → 401; z žetonom admina → 403; drugi promotor ne vidi
   dvobojev prvega.

## Datoteke, ki se spremenijo

| Datoteka | Sprememba |
|---|---|
| `backend/src/services/fight.service.ts` | nova funkcija `getMine` |
| `backend/src/routes/fight.routes.ts` | nova route `GET /fights/my` |
| `backend/tests/fight.service.test.ts` | testi za `getMine` |
| `frontend/src/api/index.ts` | `fights.getMine` |
| `frontend/src/pages/PromoterDashboard.tsx` | zavihek »Moji dvoboji« |
| `frontend/tests/PromoterDashboard.test.tsx` | nov test |
| `docs/07-pregled-projekta.md` | US-04 vrstica »promotor prejme razlog«: ⚠️ → ✅ |

Zaščitene datoteke (shema, migracije, seed, `package.json`, workflowi, Docker) se **ne**
spreminjajo. ADR ni potreben – ni nove arhitekturne odločitve.

## Tveganja in odprta vprašanja

- **Seed nima dvobojev:** `prisma/seed.ts` ustvari dva promotorja, dvobojev pa ne. Za ročni
  test jih vnesemo prek aplikacije (korak 1–2); seeda ne spreminjamo (zaščitena datoteka).
- **Ni paginacije:** promotor dobi vse svoje dvoboje. Za pričakovani obseg (klubski
  promotor, desetine dvobojev) zadošča; paginacija je možna kasneje.
- **Dvoboji, ki jih je vnesel promotor, nato pa zamenjal klub:** filter je po
  vnašalcu, ne po klubu, kar ustreza AC 2 (»ki jih je vnesel prijavljeni promotor«).

## Preverjanje pred predajo (AGENTS.md)

- `backend/`: `npm run lint`, `npm test`
- `frontend/`: `npm run lint`, `npm test`, `npm run build`

Delo poteka na veji `feature/001-promoter-fight-status`, PR v `main`.
