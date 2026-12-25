# Spec 002 – Admin upravlja kategorije teže v aplikaciji

Issue: #18

## Uporabniška zgodba

Kot **admin** želim v aplikaciji videti, dodajati, urejati in brisati kategorije teže,
da lestvice in dvoboji uporabljajo pravilne kategorije.

Ozadje: US-10 je podprta samo v API-ju (`GET/POST/PUT/DELETE /weight-classes`, spremembe
samo admin). Strani zanjo ni (`docs/07-pregled-projekta.md`).

## Acceptance criteria

1. Nova stran **»Kategorije teže«** je dostopna samo adminu; povezava v navigaciji je vidna
   samo adminu. Neprijavljen uporabnik je preusmerjen na prijavo, druge vloge na začetno stran.
2. Tabela prikaže vse kategorije: ime, minimalna in maksimalna teža (kg).
3. Obrazec doda novo kategorijo. Ime je obvezno, maksimalna teža mora biti večja od
   minimalne. Če API zavrne vnos, se prikaže njegovo sporočilo, vneseni podatki pa ostanejo.
4. Kategorijo je mogoče urediti kar v vrstici tabele in shraniti ali preklicati urejanje.
5. Kategorija se izbriše šele po potrditvi. Če API brisanje zavrne (npr. kategorija ima
   boksarje), se prikaže njegovo sporočilo in kategorija ostane v tabeli.
6. Po vsaki uspešni spremembi tabela prikaže novo stanje.
7. Vsa besedila, tudi sporočila API-ja za neveljaven vnos in podvojeno ime, so v slovenščini.
8. Klici API-ja gredo samo prek `frontend/src/api/index.ts`.

## Izven obsega

- Spremembe podatkovnega modela, poti in pravic API-ja.
- Samodejno prerazporejanje boksarjev ob spremembi razpona (US-10 to izrecno izključuje).
- Posebno sporočilo, če kategorijo medtem izbriše drug admin (API vrne neprevedeno napako 500).
