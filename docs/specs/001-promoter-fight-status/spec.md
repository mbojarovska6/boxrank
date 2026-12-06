# Spec 001 – Promotor vidi status svojih dvobojev in razlog zavrnitve

## Uporabniška zgodba

Kot **promotor** želim videti seznam dvobojev, ki sem jih vnesel, z njihovim statusom
in razlogom zavrnitve, da vem, kateri rezultati so bili potrjeni in kaj moram popraviti
pri zavrnjenih.

Ozadje: US-04 zahteva, da »promotor prejme razlog zavrnitve«. Razlog se že shranjuje
(`Fight.rejectReason`), vendar ga promotor nikjer ne vidi (`docs/07-pregled-projekta.md`).

## Acceptance criteria

1. Na nadzorni plošči promotorja je nov zavihek **»Moji dvoboji«**.
2. Zavihek prikaže vse dvoboje, ki jih je vnesel prijavljeni promotor, urejene od
   najnovejšega vnosa naprej.
3. Vsaka vrstica prikaže datum, oba boksarja, dogodek, način zmage, zmagovalca
   (oz. »neodločeno«) in status: **V potrjevanju** / **Potrjen** / **Zavrnjen**.
4. Pri zavrnjenem dvoboju je prikazan razlog zavrnitve, ki ga je vnesel admin.
5. Če promotor še ni vnesel nobenega dvoboja, se prikaže sporočilo
   »Niste še vnesli nobenega dvoboja.«
6. Promotor vidi samo dvoboje, ki jih je vnesel sam; drugi promotorji in neprijavljeni
   uporabniki do teh podatkov ne morejo dostopati (401 brez prijave, 403 za drugo vlogo).

## Izven obsega

- Urejanje ali ponovna oddaja zavrnjenega dvoboja.
- Obvestila (e-pošta, push) ob potrditvi ali zavrnitvi.
- Spremembe podatkovnega modela (vsi potrebni podatki že obstajajo).

## Opombe

- Backend: nova končna točka za promotorja, ki vrne njegove dvoboje.
- Frontend: nov zavihek v `PromoterDashboard.tsx`.
- Testi za backend (servis) in frontend (prikaz statusov in razloga).
