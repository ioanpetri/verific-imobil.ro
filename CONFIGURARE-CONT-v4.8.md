# Verific Imobil v4.8 — cont opțional

## Experiență
- Aplicația rămâne publică: link sau text, raport, reanaliză, taburi, comparație (maximum 3 selectate), PDF. Nu există middleware care cere cont.
- Toate căutările reușite din sesiunea vizitatorului rămân în memoria paginii; selecția de comparație este separată. Fără cont nu persistă după închiderea/reîncărcarea paginii.
- Conectarea prin cod unic primit pe e-mail creează contul la prima folosire. Noile analize reușite se salvează automat. Reanaliza generează o intrare distinctă și nu șterge raportul anterior. Comparațiile între 2–3 rapoarte se salvează automat când sunt deschise, fără duplicate pentru același set. Istoricul este paginat, rapoartele vechi se pot deschide și adăuga în selecție. Rapoartele din sesiunea fără cont sunt transferate doar prin confirmarea explicită a utilizatorului.
- În caz de eroare de sincronizare, raportul rămâne disponibil în sesiune și apare opțiunea de reîncercare. Deconectarea elimină datele private din interfața curentă; istoricul rămâne în baza de date a contului. Ștergerea unui raport elimină comparațiile care îl referă.

## Configurare Supabase (necesară doar pentru conturi)
1. Creează un proiect Supabase sau folosește un proiect autorizat. Înainte de orice lansare verifică limitele și costurile planului ales.
2. În SQL Editor, rulează o singură dată `supabase/001_optional_account.sql` în proiectul destinat Verific Imobil. Scriptul creează două tabele, indecși, RLS și trigger de curățare. Nu dezactiva RLS. Nu folosi cheia secretă sau service_role în frontend.
3. În Authentication activează providerul Email și în template-ul **Magic Link** setează trimiterea tokenului OTP (de exemplu `Codul tău Verific Imobil: {{ .Token }}`), nu link de confirmare. Verifică și configurația de trimitere a e-mailurilor/SMTP, limitele de OTP și protecția anti-abuz; pentru lansare publică configurează un furnizor de e-mail autorizat. OTP permite atât crearea contului, cât și reconectarea. Nu colectăm parole.
4. În proiectul Vercel > Settings > Environment Variables setează:
   - `NEXT_PUBLIC_SUPABASE_URL`: URL-ul HTTPS al proiectului Supabase (`https://...supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: cheia **publishable**, cu prefixul `sb_publishable_` (nu cheia secretă). Aceasta este publică intenționat; izolarea se realizează prin RLS.
   - `OPENAI_API_KEY`: păstrează variabila MAIN server-only existentă.
5. Redeploy într-un Preview al proiectului; variabilele NEXT_PUBLIC sunt încorporate la build. Fără primele două variabile, conturile sunt dezactivate graceful, iar toate funcționalitățile publice rămân accesibile. Nu se cere nicio cheie Supabase de la client.
6. Verifică doi utilizatori independenți (OTP real, logare după refresh și pe alt dispozitiv, salvare, citire, comparație, ștergere, deconectare). Validează politica de confidențialitate, păstrarea/ștergerea datelor și limitele de trafic înainte de producție. Nu testa cu date personale reale fără acord; analiza MAIN poate trimite descrierea către OpenAI, conform configurării existente.

## Securitate
Politicile Postgres limitează SELECT/INSERT/UPDATE/DELETE la `auth.uid()` pentru ambele tabele. Rolul anonim nu primește permisiuni. O comparație poate referi numai rapoarte distincte ale aceluiași cont. FK la auth.users și trigger-ul de ștergere nu lasă comparații orfane. Clientul folosește SDK-ul oficial Supabase și cheia publicabilă. Baza stochează linkul/descrierea, JSON-ul raportului și bifele; nu se deduc date suplimentare, nu există conturi/rapoarte demonstrative în aplicația de producție. Pentru testarea HTML se simulează separat contul.

## Motorul original
Rutele `/api/analyze`, `/api/investment-score`, algoritmii, formulele, datele și documentația protejate rămân neschimbate; testul de integritate verifică 54 de fișiere. Nu există integrare Market 360 nouă. Acesta nu este un serviciu de date de piață live.

Documentația oficială: https://supabase.com/docs/reference/javascript/auth-signinwithotp ; https://supabase.com/docs/reference/javascript/auth-verifyotp ; https://supabase.com/docs/guides/database/postgres/row-level-security .
