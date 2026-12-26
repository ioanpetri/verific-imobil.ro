# Verific Imobil v4.7 — candidat pentru revizie

Bază: arhiva `verific-imobil.ro-main.zip`, commit f4dbf299cd14248aa44961f630beba272f16a1a2. Nu a fost publicat.

## Integritate

- API-urile `app/api/analyze/route.js` și `app/api/investment-score/route.js`, toate fișierele din `app/lib`, `app/config`, `app/data`, `app/components`, documentația și testele originale sunt byte-identice. Testul nou `tests/main-preservation.mjs` verifică 54 de fișiere cu SHA-256.
- Schimbările sunt în interfață, stiluri, imagine, metadate de pachet și lockfile. Dependențele MAIN rămân Next 15.5.12, React/ReactDOM 19.1.1. Nu există integration Market 360 nouă.
- Formularele admit URL, descriere sau ambele, conform contractului MAIN; după eșecul importului, descrierea se deschide și URL-ul se păstrează; fallback explicit numai text.
- Rapoartele păstrează componentele originale (valoare, patru scoruri globale, 8 criterii și subcriterii, investiție, completitudine, proveniență și analiză avansată). Comparația, checklists și PDF reprezintă funcții de interfață, nu intră în calculul scorurilor.

## Verificări

- `npm test`: 10/10 (9 teste originale + integritate).
- `npm run build`: succes, ambele rute API incluse.
- 10 verificări programatice pentru fluxurile formularului și rapoarte; teste Chromium pe interfața HTML și aplicația compilată: import nereușit, descriere, raport, reanaliză, taburi, comparație, checklist, ecran 390 px, imprimare. Pentru răspunsuri de analiză s-au utilizat mock-uri în test, nu în aplicație.
- API real local fără cheie: `/api/analyze` răspunde 503 conform MAIN; `/api/investment-score` acceptă cererea și returnează 200.

## Limite

- Testarea efectivă a portalurilor imobiliare, a contului OpenAI și a setărilor Vercel rămâne necesară pe un deployment Preview autorizat. Nu au fost folosite chei API reale. Nicio integrare externă nu a fost publicată sau testată live.
- MAIN folosește o regulă convențională pentru reperul prețului și note neutre/estimative pentru informații insuficiente. Aceste formule nu au fost modificate; nu sunt valori de tranzacție sau comparabile individuale verificate. Datele istorice rămân cele din MAIN. Confirmă dreptul de acces automat la portaluri înainte de activarea importului într-un mediu public.
- Rapoartele sunt stocate numai în sesiunea paginii. PDF se produce prin dialogul de imprimare al browserului.

## Testare locală după aprobare

`npm ci`, `npm test`, `npm run build`, `npm start`. Pentru analiză reală, configurează `OPENAI_API_KEY` pe server. Nu include secrete în GitHub. Testează mai întâi într-o ramură de Preview, nu în producție.
