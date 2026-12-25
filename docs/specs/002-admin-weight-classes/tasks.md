# Naloge 002 – Admin upravlja kategorije teže v aplikaciji

Razdelitev [plan.md](plan.md) na majhne korake. Veja: `pullfrog/18-admin-weight-classes`.

## Backend

### 1. Sporočila API-ja

- [ ] Slovenska sporočila v `bodySchema` (`weightClass.routes.ts`).
- [ ] `checkName` v `weightClass.service.ts`, klican v `create` in `update` (409).
- [ ] Testi v `backend/tests/weightClass.service.test.ts`.

## Frontend

### 2. Stran, pot in povezava

- [ ] `WeightClasses.tsx` s tabelo, stanjem nalaganja, praznim stanjem in napako.
- [ ] Pot `/admin/weight-classes` v `App.tsx` (samo admin) in povezava v `Navbar.tsx`.

### 3. Dodajanje

- [ ] Obrazec z imenom ter minimalno in maksimalno težo; prikaz sporočila API-ja.

### 4. Urejanje v vrstici

- [ ] Gumbi »Uredi«, »Shrani«, »Prekliči«; slog vnosnih polj v tabeli.

### 5. Brisanje

- [ ] Modalno okno za potrditev; prikaz sporočila, če API brisanje zavrne.

### 6. Testi

- [ ] `frontend/tests/WeightClasses.test.tsx`: seznam, dodajanje, napaka, urejanje, brisanje, dostop.

## Zaključek

- [ ] `docs/07-pregled-projekta.md`: US-10 ima stran.
- [ ] `backend/`: `npm run lint`, `npm test`, `npm run build`.
- [ ] `frontend/`: `npm run lint`, `npm test`, `npm run build`.
