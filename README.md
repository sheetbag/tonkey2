# Tonkey

Personlig, daglig gehørtrening for gitarister.

- `index.html` – hjemskjerm med Dagens økt, streak, ukestripe og fri øving
- `okt.html` – skjermen når en økt er fullført
- `core.js` – felles kjerne: lagring per dag og øvingspunkt, repetisjon, streak med frys, XP og planlegging av Dagens økt
- `sw.js` – offline (nettverk først, cache som reserve)
- `formogfarge/` – Form & Farge, Finn noten, Finn tonen og Intervaller
- `bunnlinja/` – Bunnlinja
- `gitar/` – Gitarøkta: 12 minutter gitarøving med klokke (oppvarming, lyntest, dagens pilar, musikk). `innhold.js` har stoffet, `lyd.js` metronom og backing, `okt.js` flyten. `spilldata.js` og `spill.js` er de fem spillene (ett per pilar, ti nivåer hver): Nærmeste vei, Nedover, Koblingen, Tempotrappa og Heisen. Fremgang i `gitar.v1`

Spillene kan kjøres som stasjoner i en økt med `?okt=<nr>`. Alt lagres i nettleseren (`localStorage`).
