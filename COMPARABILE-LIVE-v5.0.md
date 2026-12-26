# Verific Imobil v5.0 — comparabile automate din surse reale

## Ce se schimbă
În Negociere, căutarea pornește automat la deschiderea tabului, din cartierul, numărul de camere și suprafața utilă identificabile în raport. Nu există formular de introducere a comparabilelor, buton pentru exemple fictive sau fallback cu valori generate de AI. Dacă informațiile proprietății sunt insuficiente, clientul este rugat să completeze descrierea și să reanalizeze. Dacă furnizorul lipsește, eșuează sau nu returnează suficiente anunțuri, se afișează explicit această stare; minimum trei oferte eligibile pentru mediană și interval. Varianta offline nu execută căutări live și nu include comparabile sintetice.

Motorul MAIN, scorurile, ponderile, prețul de referință și formulele de negociere rămân intacte. Mediana comparabilelor este un reper separat, nu înlocuiește evaluarea inițială. Fără integrare Market 360 în căutarea de comparabile. Eventualele agregate istorice păstrate în MAIN nu sunt surse ale noii căutări.

## Configurare pentru publicare — alege o sursă autorizată
Nu a fost conectat niciun furnizor live în acest export. Verifică în scris dreptul de a căuta, extrage, afișa și păstra datele anunțurilor în aplicația comercială. Cheia unui motor de căutare nu acordă automat permisiunea de reutilizare a datelor portalurilor. Imobiliare.ro și Storia au termeni proprii; nu ocoli autentificarea, blocajele sau restricțiile. Pentru lansare, varianta preferabilă este un feed licențiat/contractual.

### A. Feed JSON autorizat de la un partener
În Vercel Environment Variables (server only):
- `COMPARABLES_PROVIDER=feed`
- `COMPARABLES_ALLOWED_DOMAINS` = domeniile-sursă autorizate, separate prin virgulă. Nu include Market 360 și nu include domenii pentru care nu există drepturi de utilizare.
- `COMPARABLES_FEED_URL` = endpointul HTTPS convenit cu furnizorul, nu un URL de anunț sau pagină de căutare.
- `COMPARABLES_FEED_TOKEN` = tokenul furnizorului, numai pe server.

Interfața de integrare a feed-ului: cerere POST JSON Bearer cu `city`, `zone`, `rooms`, `minArea`, `maxArea`, `updatedSince` (YYYY-MM-DD), `limit` (40), `transaction` (sale), `propertyType` (apartment), `currency` (EUR). Răspuns: obiect cu `listings` array; fiecare element trebuie să ofere `url` (link public real), `status` (active), `transaction` (sale), `propertyType` (apartment), `currency` (EUR), `city`, `zone`, `rooms` (integer), `area` (numeric, utilă), `price` (numeric), `publishedAt` și/sau `updatedAt` (date ISO; cel puțin una explicită), opțional `year`, `floor`. Sunt excluse datele marcate `isTest: true` sau `environment` diferit de live. Acesta este contractul adaptorului Verific Imobil, nu pretindem că orice furnizor îl implementează nativ; adaptează schema furnizorului autorizat la acest contract.

### B. Motor de căutare Tavily, numai cu permisiunea sursei
Codul are integrare concretă cu `POST https://api.tavily.com/search`, cheie Bearer, răspuns `raw_content` și filtru strict de domeniu. Nu folosește răspunsurile generate de AI sau fragmentele ca sursă a cifrelor. În această versiune, parserul web este suportat numai pentru pagini individuale Imobiliare.ro `/oferta/apartament-de-vanzare-...-id`. Activare numai după confirmarea autorizării reutilizării și verificarea condițiilor comerciale.
- `COMPARABLES_PROVIDER=tavily`
- `COMPARABLES_ALLOWED_DOMAINS=imobiliare.ro` (numai dacă ai acordul necesar)
- `TAVILY_API_KEY` = propria cheie obținută prin Tavily, secretă, server-only.

Documentație: https://docs.tavily.com/ ; https://docs.tavily.com/documentation/best-practices/best-practices-search ; https://help.tavily.com/articles/4716869118-attribution-third-party-content-rights ; https://help.tavily.com/articles/5880393096-permitted-use-customer-applications ; https://www.imobiliare.ro/termeni-si-conditii . Alte portaluri sunt suportabile printr-un feed autorizat, nu prin presupunerea unui parser universal.

## Selecție și afișare
- Vânzare de apartament, EUR, cartier și camere identice, suprafață utilă ±15%, publicat sau actualizat explicit în ultimele 180 de zile. Pentru Florești/Baciu/Apahida localitatea este localitatea respectivă, nu Cluj-Napoca. Date incomplete, contradictorii sau expirate sunt excluse. Nu se confundă data indexării cu data anunțului. Publicarea și actualizarea sunt etichetate distinct.
- Pentru web, parserul utilizează secțiunea anunțului principal din corpul paginii, nu recomandările, calculatorul de credit sau conținutul generat. Linkul trebuie să corespundă unei oferte individuale și domeniului aprobat. Nu se face scraping direct, nu se accesează pagini protejate și nu se urmăresc redirecționări necunoscute de la API. Disponibilitatea exactă la momentul vizionării trebuie reconfirmată la sursă.
- Eliminarea URL-ului proprietății analizate, duplicatelor URL și ofertelor cu aceleași caracteristici identice; sortare după apropierea suprafeței și data recentă, maximum 12. Dublurile între agenții nu pot fi eliminate perfect fără identificator comun. Oferta echivalentă se ajustează numai cu suprafața; lipsa anului/etajului rămâne vizibilă, fără valori inventate. Nu se aplică coeficienți neverificați.
- Păstrează numai câmpuri factuale, linkuri, tipul datei și ora preluării; nu păstra text, fotografii, contacte sau adrese ale proprietarilor. Cont conectat: selecția este salvată în raport, cu ora preluării. Vechile comparabile manuale nu sunt afișate și sunt înlocuite la salvarea noii secțiuni. Dacă actualizarea eșuează, o selecție salvată anterior este afișată doar cu data ei, nu drept căutare live reușită. Fără cont, datele sunt temporare în sesiune.

## Costuri și limite
Backend separat `/api/comparables`, maximum 1 solicitare unui furnizor / căutare; cache temporar și reunire a cererilor identice 15 min, maximum 3 cereri simultane pe instanță. Limitele locale nu sunt un rate-limit distribuit. Înainte de producție configurează rate limiting/WAF pentru această rută publică, bugetul și alertele furnizorului, precum și drepturile de retenție a datelor și politica de confidențialitate. Utilizatorii nu primesc cheile. Redeploy în Vercel după setarea variabilelor. Urmează checklist-ul din `PUBLICARE-v4.8.md` și documentația anterioară de conturi.

## Validare
30/30 teste automate trecute, inclusiv 54 fișiere originale MAIN verificate. Teste ale parserului și contractelor API folosesc exclusiv răspunsuri controlate, nu date live și nu sunt incluse în paginile publice. Build Next.js reușit. Chromium: ruta reală neconfigurată returnează disponibilitate indisponibilă și mediană goală; cu răspuns controlat, selecția este afișată automat/actualizată, linkurile, datele, mediana, simulatorul, prețul nemodificat, mobile și PDF verificate. HTML offline verificat fără formular sau comparabile fictive. Nu s-a testat cu cheie Tavily/partener live și nu s-a publicat. Verifică pe Vercel Preview că furnizorul autorizat returnează anunțuri reale și confirmă manual cel puțin câteva linkuri, valori, zone, suprafețe și date la sursă înainte de activarea comercială.
