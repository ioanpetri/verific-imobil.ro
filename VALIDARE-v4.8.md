# Validare v4.8 — cont opțional

- `npm test`: 14 teste trecute, inclusiv cele 9 originale, verificarea integrității a 54 fișiere MAIN și 4 teste pentru modelul cont/historic.
- `npm run build`: compilare Next.js reușită fără variabile Supabase și cu variabile de test. Rutele originale de analiză rămân intacte.
- SQL RLS verificat local în PostgreSQL/PGlite, cu roluri anonim și authenticated și funcția auth.uid simulată: citire/scriere/ștergere încrucișată refuzată, referințe la rapoarte străine refuzate, duplicate refuzate, curățarea comparațiilor la ștergerea unui raport.
- Chromium, aplicația Next.js HTTP locală, API de analiză și Supabase simulate: analiză vizitator fără salvare server, OTP, 2 rapoarte salvate, comparație salvată, reîncărcare, deschidere comparație, logout și analiză fără cont după logout. Nu s-au trimis e-mailuri sau solicitări către servicii reale.
- Chromium, HTML offline: analiză demonstrativă fără cont, continuare ca vizitator, login demonstrativ, import voluntar, comparație, persistență browser, logout/relogin. La 390 px fără overflow orizontal.

## Limită de validare
Nu a fost creat sau conectat un proiect Supabase real, nu a fost verificată livrarea OTP reală, nu a fost publicat nimic pe GitHub sau Vercel. Testele live cu două conturi, SMTP și verificarea configurării Vercel sunt necesare înainte de lansarea conturilor. Vezi `CONFIGURARE-CONT-v4.8.md`. HTML-ul offline este o previzualizare cu exemple fictive, nu sistem de autentificare real sau motor de evaluare live.
