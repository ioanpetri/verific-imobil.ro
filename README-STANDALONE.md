# Verific Imobil v5.0 — Standalone

Restaurat din arhiva v5.0 furnizată. Nu necesită OPENAI_API_KEY, Neon, Better Auth, Supabase sau Resend pentru analiza locală și contul demonstrativ.

## Pornire din sursă / GitHub / Vercel

Node.js 22 sau 24 recomandat. Din directorul proiectului:
```sh
npm ci
npm test
npm run build
npm start
```
Vercel: importă repo-ul și utilizează presetul Next.js. Nu trebuie setate variabile de mediu pentru analiza de bază. Nu publica acest cont demonstrativ drept autentificare reală pentru clienți.

## Cont demonstrativ
- Utilizator: test
- Parolă: test123

Conectarea este opțională. Rapoartele generate după conectare, comparațiile și bifele sunt salvate în localStorage în browser, nu într-o bază de date. După deconectare și reconectare, istoricul rămâne disponibil pe același browser. Rapoartele generate fără cont în sesiunea curentă se pot transfera prin „Salvează rapoartele sesiunii”. Sesiunea de conectare este în sessionStorage. Datele pot dispărea dacă browserul șterge datele site-ului; nu sunt sincronizate între dispozitive. Parola demonstrativă este vizibilă în codul clientului, nu oferă protecție pentru date sensibile. Nu utiliza acest cont pentru publicarea unei aplicații cu autentificare reală.

## Analiza
Ambele câmpuri sunt vizibile. Lipește descrierea sau introdu un link HTTPS de pe un portal acceptat. Dacă descrierea are minimum 30 de caractere, ea este utilizată direct; linkul rămâne referință, fără preluare suplimentară. Cu link singur, serverul încearcă metadatele publice ale anunțului; dacă accesul/importul nu reușește, formularul păstrează linkul și solicită descrierea. HTML-ul offline nu poate importa linkuri de pe alte domenii (CORS); descrierea generează efectiv raportul fără internet.

Ponderile și formulele deterministe v5.0 rămân neschimbate; motorul de extragere/interpretare AI este înlocuit cu reguli locale prudente. Scorurile pot fi diferite de cele produse anterior de AI. Criteriile necunoscute sunt neutre conform convenției originale. Reperul de preț nu se calculează când lipsesc suprafața ori localizarea relevantă. Nu se inventează comparabile: modulul v5.0 pentru oferte reale rămâne disponibil în versiunea server, dar cere un furnizor de date autorizat (variabile opționale în .env.example). HTML-ul offline nu caută comparabile online. Nu s-a adăugat Market 360.

## Validare
34 de teste automate au trecut, inclusiv testele originale și testele pentru analiză fără cheie, cont, persistarea și redeschiderea istoricului, comparații și ștergerea raportului. Fișierul original al rutei de analiză este arhivat în legacy/analyze-main.js.txt pentru verificarea integrității; modulele algoritmice originale sunt verificate prin hash. Build Next.js complet reușit; server standalone pornit fără cheie; API analiză 200, date insuficiente 422, comparabile fără furnizor 503 (fără valori imaginare).

HTML offline: verificare funcțională într-un DOM simulat (generare raport, conectare, transfer raport de vizitator, analiză fără preț, deconectare/reconectare și istoric). Nu s-a executat test vizual într-un browser real, deoarece executabilul Chromium nu a fost disponibil.
