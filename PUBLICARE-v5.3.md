# Verific Imobil v5.3 — publicare și cont opțional

## Fluxul de cont
Înregistrarea și conectarea sunt direct în portal, fără verificarea sau trimiterea de e-mail.
Adresa de e-mail este identificatorul de conectare (proprietatea adresei nu este verificată).
Parolele au minimum 12 caractere și sunt gestionate de Better Auth.
La înregistrare, codul aleatoriu de recuperare (192 biți) este afișat o singură dată.
Salvează-l într-un manager de parole sau într-un loc securizat. Nu este returnat din
baza de date ulterior; doar hash-ul SHA-256 este stocat. Utilizatorul conectat poate
genera un cod nou după confirmarea parolei. Codul anterior devine invalid.
La recuperare: e-mail, cod, parolă nouă și confirmarea parolei. Codul se rotește după
utilizare și sesiunile anterioare sunt revocate. Noul cod se afișează o singură dată.
Dacă ai pierdut atât parola cât și codul, contul nu se poate recupera automat.
Ștergerea definitivă necesită parola; datele asociate sunt eliminate în cascadă.
Toate funcționalitățile publice, istoricul local opțional și transferul cu acord rămân.

## Configurare Vercel
1. În GitHub, creează un branch de test din main și înlocuiește fișierele cu acest ZIP.
2. Conectează un proiect Neon autorizat prin Vercel Marketplace.
3. Settings → Environment Variables: adaugă:
   - DATABASE_URL: connection string Neon cu TLS, pooled (secret).
   - DATABASE_URL_UNPOOLED: connection string direct pentru migrare (opțional).
   - BETTER_AUTH_SECRET: secret aleator de minimum 32 caractere, de ex. `openssl rand -base64 48`.
   - BETTER_AUTH_URL: adresa exactă HTTPS de producție; pentru Preview folosește adresa
     exactă de test și o bază Neon de test separată.
   - Păstrează OPENAI_API_KEY și configurarea comparabilelor v5.0.
   - Nu este necesar niciun serviciu de e-mail. Elimină variabilele vechi de e-mail
     dacă nu sunt folosite de alte servicii. Nu salva secretele în GitHub.
4. În Codespaces/local, copiază .env.example în .env.local și completează valorile
   proiectului autorizat. Rulează:
   ```bash
   npm ci
   npm run db:migrate
   npm test
   npm run build
   ```
   Scriptul generează/migrează tabelele Better Auth și aplică db/002_history.sql,
   db/003_recovery.sql (idempotente; fără ștergerea istoricului).
5. Redeploy pe Preview. Verifică două conturi, conectare, salvare și recuperare cu cod,
   comparații, ștergere și izolarea datelor. Nu folosi baza de producție pentru teste.
   Verifică politica de confidențialitate, termenii, limitele și procedurile de asistență.
6. După verificare, configurează Production și publică. Fără setările de cont,
   portalul rămâne public fără login.

## Securitate și limite
- Codul nu este transmis prin e-mail, nu este păstrat în localStorage ori loguri.
- Resetarea folosește API-urile server-side Better Auth, care gestionează hash-ul
  parolei, tokenul intern de scurtă durată și revocarea sesiunilor; tokenul intern
  nu este transmis clientului. Rutele publice de resetare standard sunt blocate.
- Rotația codului este serializată în PostgreSQL; limita de încercări este persistentă,
  pe ferestre de 15 minute, în funcție de IP și identificator; Vercel furnizează IP-ul.
- Istoricul este filtrat server-side pe identitatea din sesiune, cu interogări
  parametrizate și protecție de origine. Cheile și conexiunea DB sunt server-only.
- Fără verificarea proprietății e-mailului, o adresă nu constituie o identitate
  dovedită. Nu folosi adresa drept dovadă de identitate sau pentru trimiterea unor
  informații sensibile. Suportul trebuie să explice clar că pierderea parolei și
  codului nu permite recuperarea automată; nu reseta manual conturi fără o procedură
  separată de verificare a identității.
- Conturile Better Auth v5.2 din aceeași bază rămân funcționale; utilizatorii existenți
  trebuie să genereze un cod după conectare. Dacă nu își cunosc parola și nu au cod,
  nu pot face resetare automată. Conturile din infrastructura veche Supabase nu
  sunt importate automat.
- Comparabile reale: COMPARABILE-LIVE-v5.0.md. Nicio sursă nouă de date și niciun
  furnizor de e-mail nu sunt configurate automat.
