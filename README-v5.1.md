# Verific Imobil v5.1 Standalone — pregătire pentru publicare
## Pornire Next.js
Node.js 22/24. Dezarhivează în rădăcina repository-ului GitHub, apoi:
```sh
npm ci
npm test
npm run build
npm start
```
În Vercel: proiect Next.js, Root Directory la rădăcina repository-ului, build `npm run build`. Pentru evaluarea de bază nu este necesară nicio variabilă de mediu, nici OPENAI_API_KEY. Pentru fișierul HTML offline nu este necesar un server.
Nu publica directorul .next sau node_modules în GitHub. Arhiva de surse include package-lock.json și app/globals.css. Directorul istoric „verific-imobil-export 2” este păstrat pentru verificarea integrității și nu reprezintă rădăcina aplicației.

## Cont și istoric
Conectare opțională: test / test123. Contul demonstrativ este local în browser, nu este autentificare securizată. Nu stoca date confidențiale. Istoricul nu este sincronizat între dispozitive. Pentru lansare comercială cu conturi reale trebuie implementate autentificarea, baza de date și politica de confidențialitate corespunzătoare operatorului. Analiza și compararea fără cont funcționează independent.

## Modificări v5.1
- Negociere: slider, preseturi, buget imediat, țintă/pornire/plafon din date existente, mesaj editabil și copiere; indică dacă mesajul trebuie regenerat după schimbarea scenariului. Dacă prețul sau reperul nu sunt cunoscute, se afișează câmpurile necesare și butonul de completare, nu o sumă inventată.
- Comparabile: se încearcă același cartier și același număr de camere, suprafață ±15%, apoi ±25% și alte cartiere ale aceleiași localități. Selecția folosește anunțuri reale furnizate de o sursă autorizată; minimum 3 din același cartier pentru o mediană. Alte cartiere sunt alternative distincte. Scenariul de ofertare poate ține cont de mediana eligibilă fără a rescrie scorurile originale. Dacă nu există suficiente oferte, se afișează câte sunt și indisponibilitatea, fără date fictive.
- Locuință: două secțiuni pliabile, Analiza comparativă și Analiza avansată, scoruri/subcriterii originale, ponderi, contribuții și justificări. Eliminarea vizuală a celor trei secțiuni cerute nu elimină date din model.
- Zonă: date despre cartier, reper, microzonă, facilități, indicii citate din anunț (neconfirmate) și checklist. Nu indică distanțe, timpi de deplasare ori niveluri de zgomot neobservate.
- Riscuri și acte: date structurale și energetice extrase, semnale de verificat, progres documente, grupuri tematice și surse oficiale. Scorul structural nu stabilește clasa de risc seismic. Bifele nu constituie confirmare legală sau expertiză.
- Telefon: carduri într-o singură coloană, tabele derulabile, checklist-uri vizibile; PDF utiliza funcția de imprimare a browserului.

## Configurare opțională comparabile reale
În .env.example sunt enumerate setările:
- COMPARABLES_PROVIDER=tavily sau feed
- COMPARABLES_ALLOWED_DOMAINS=imobiliare.ro (Tavily), sau lista domeniilor permise de furnizorul autorizat.
- TAVILY_API_KEY pentru modul Tavily, numai cu permisiunea de acces/reutilizare a sursei; nu e o cheie OpenAI.
- COMPARABLES_FEED_URL și COMPARABLES_FEED_TOKEN pentru un feed real autorizat.
Nu introduce secrete în repo sau în client. Providerul feed primește pentru căutarea inițială city, zone, rooms, minArea, maxArea, updatedSince, limit, transaction, propertyType, currency, iar pentru căutare extinsă city și zones (lista cartierelor acceptate), cu suprafață ±25%. Contractul sursei: COMPARABILE-LIVE-v5.0.md și codul route.js. Feed-ul trebuie să accepte și cererea extinsă; dacă o respinge, aplicația păstrează selecția inițială. Nu a fost furnizat un cont/cheie/feed autorizat: integrarea reală nu a putut fi verificată live. Fără sursă, endpointul returnează 503 și zero oferte, nu date fictive. HTML offline nu caută anunțuri online.
Fără Market 360.

## Surse pentru verificare individuală, consultate la 26 decembrie 2026
- [CTP Cluj-Napoca – Orare](https://ctpcj.ro/index.php/ro/orare-linii)
- [Primăria Cluj-Napoca – GIS](https://primariaclujnapoca.ro/informatii-publice/comunicate/eliberarea-automata-a-certificatelor-de-urbanism-de-informare-gis/)
- [ANCPI – consultare imobile](https://geoportal.ancpi.ro/imobile.html)
- [OCPI – MyEterra](https://nt.ancpi.ro/myeterra-3/)
- [OCPI – solicitare extrase online](https://bn.ancpi.ro/intrebari-frecvente/)

## Validare
38 teste automate trecute, incl. integritatea algoritmilor originali. app/lib/standalone-analysis.js SHA-256 3064226ab2536a6fb7ac9f909770a1523d79224929df1f2c2878fb6764f474ed, identic cu v5.0 Standalone. Build Next.js complet fără cheie OpenAI. Flux interfață în DOM simulat (raport, negociere, slider/preset, buget, compunere/copiere mesaj, secțiuni pliabile, checklist-uri, declanșare print, autentificare demo și persistența istoricului). Nu a fost posibilă inspecția vizuală și exportul PDF real în Chromium; nu este un audit de securitate sau juridic.
