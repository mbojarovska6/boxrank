# Plan 002 – Admin upravlja kategorije teže v aplikaciji

Tehnični plan za [spec.md](spec.md). Naslednji korak: [tasks.md](tasks.md).

## Povzetek

Dodamo stran `WeightClasses.tsx` na poti `/admin/weight-classes` in povezavo v navigaciji.
API klient že ima `weightClasses.getAll/create/update/remove`. V backendu popravimo samo
sporočila napak, ker jih stran prikaže neposredno uporabniku.

## Obstoječe stanje

| Kaj | Kje | Opomba |
|---|---|---|
| CRUD za kategorije | `weightClass.routes.ts`, `weightClass.service.ts` | Prekrivanje razponov in brisanje z boksarji že vrneta 409 s slovenskim sporočilom. |
| Validacija (zod) | `weightClass.routes.ts` | Prazno ime in teža ≤ 0 vrneta privzeto angleško sporočilo; razpon omenja `maxWeight`/`minWeight`. |
| Podvojeno ime | `WeightClass.name @unique` | Ni preverjeno, zato API vrne 500 s surovim sporočilom Prisme. |
| `ProtectedRoute roles={['admin']}` | `ProtectedRoute.tsx` | Pokrije preusmeritve iz AC 1. |
| `.table`, `.form`, `.modal`, `.error`, `.success` | `index.css` | Manjka samo slog za vnosna polja v tabeli. |

## Backend

- `weightClass.routes.ts`: slovenska sporočila v `bodySchema`. Pravila validacije ostanejo enaka.
- `weightClass.service.ts`: `checkName(name, excludeId?)` pred `create` in `update`; ob
  podvojenem imenu vrže 409 »Kategorija s tem imenom že obstaja.«

## Frontend

Stran `frontend/src/pages/WeightClasses.tsx`:

- Stanje: seznam (`null` = se nalaga), obrazec za dodajanje, vrstica v urejanju,
  kategorija za brisanje, sporočilo o uspehu in sporočilo o napaki.
- Obrazec za dodajanje je nad tabelo, sporočila so med njima, da so vidna pri vseh dejanjih.
- Urejanje v vrstici: polja so povezana z obrazcem prek atributa `form`, ker `<form>` ne
  more oviti `<tr>`. Tako delujeta tudi `required` in tipka Enter.
- Brisanje potrdi modalno okno, enako kot zavrnitev dvoboja v `AdminDashboard.tsx`.
- Ime pred pošiljanjem obrežemo (`trim`), da ime iz samih presledkov zavrne API.
- Gumba za shranjevanje sta med pošiljanjem onemogočena, da dvojni klik ne pošlje dveh zahtev.
- Razpon tež preverja samo API, da pravilo in sporočilo nista podvojena.

`App.tsx` dobi pot, `Navbar.tsx` povezavo **»Kategorije teže«** za admina.

## Testi

- `backend/tests/weightClass.service.test.ts`: podvojeno ime (dodajanje, urejanje),
  prekrivanje, uspešna sprememba, brisanje z boksarji in brez njih.
- `frontend/tests/WeightClasses.test.tsx`: seznam, dodajanje, napaka API-ja, urejanje,
  brisanje s potrditvijo in zavrnitvijo, dostop in povezava glede na vlogo.

## Datoteke, ki se spremenijo

| Datoteka | Sprememba |
|---|---|
| `backend/src/routes/weightClass.routes.ts` | slovenska sporočila validacije |
| `backend/src/services/weightClass.service.ts` | preverjanje podvojenega imena |
| `backend/tests/weightClass.service.test.ts` | nov test |
| `frontend/src/pages/WeightClasses.tsx` | nova stran |
| `frontend/src/App.tsx`, `frontend/src/components/Navbar.tsx` | pot in povezava |
| `frontend/src/index.css` | slog vnosnih polj v tabeli |
| `frontend/tests/WeightClasses.test.tsx` | nov test |
| `docs/07-pregled-projekta.md` | US-10 ima stran |

Zaščitene datoteke se ne spreminjajo. ADR ni potreben.

## Tveganja

- Sprememba razpona ne premakne že dodeljenih boksarjev. To je pričakovano po US-10.
- Preverjanje imena in zapis nista v isti transakciji. Ob sočasnem vnosu podatke še vedno
  varuje omejitev `@unique`, uporabnik pa vidi neprevedeno napako Prisme (500).
