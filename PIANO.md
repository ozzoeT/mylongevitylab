# Longevity Lab — Piano di sviluppo

## Obiettivo
Webapp per un preparatore atletico focalizzato su salute fisica e longevità: libreria di video-esercizi per categoria,
questionario di profilazione per suggerire i contenuti più adatti, prova gratuita 20 giorni + abbonamento mensile (pagamento mock).

## Stack proposto
- **Next.js 15 (App Router) + TypeScript** — frontend e backend in un unico progetto
- **Prisma + SQLite** in sviluppo (migrazione facile a PostgreSQL in produzione)
- **Auth.js (credenziali email/password)**, ruoli `ADMIN` (istruttore) e `MEMBER`
- **Video**: upload locale in `/uploads` (dev); poi storage dedicato (Mux / Cloudflare Stream / S3) per streaming adattivo
- **Tailwind CSS** con design system custom (niente look "app AI")
- **Pagamenti**: provider mock con interfaccia sostituibile da Stripe Billing

## Identità visiva
- Ispirazione: terra cotta, carta, anelli di crescita, riviste di wellness — editoriale, caldo, materico
- Palette: Terra battuta `#B5532F`, Salvia `#7C8B6F`, Bosco `#1F3A2E`, Crema `#F4EEE4`, Sabbia `#E3D5C1`, Inchiostro `#22201C`
- Tipografia: **Fraunces** (titoli, serif) + **Manrope** (testo)
- Niente gradienti viola, glassmorphism o emoji; angoli poco arrotondati, linee sottili, fotografia/texture, numerazioni editoriali

## Modello dati
- `User` (ruolo, trialEndsAt, subscriptionStatus)
- `Questionnaire` (età, livello di preparazione, obiettivo, frequenza, eventuali limitazioni)
- `Category` (es. Mobilità, Forza, Prevenzione infortuni, Resistenza ed equilibrio, Respirazione/Recupero)
- `Video` (titolo, descrizione, categoria, livello, fascia d'età, obiettivi, durata, file, thumbnail)
- `Subscription` / `Payment` (mock)

## Motore di raccomandazione (v1, a regole)
Punteggio per video in base a: livello ↔ preparazione, obiettivo ↔ tag obiettivi, fascia d'età, limitazioni.
Output: categoria consigliata + percorso ordinato di video. Rifacibile ogni volta che l'utente aggiorna il questionario.

## Pagine
**Pubbliche**: Home (landing), Chi sono, Come funziona / Prezzi, Login, Registrazione
**Membro**: Onboarding questionario → Il mio percorso (consigliati) → Libreria per categoria → Player video → Profilo & abbonamento
**Admin (istruttore)**: Dashboard, gestione categorie, upload/modifica video con tag, elenco iscritti e stato abbonamento

## Accesso e abbonamento
- Alla registrazione: trial 20 giorni (`trialEndsAt = now + 20gg`)
- Middleware: se trial scaduto e nessun abbonamento attivo → redirect a pagina "Attiva abbonamento"
- Checkout mock: simula pagamento mensile, imposta `ACTIVE` con rinnovo +30gg; possibilità di annullare

## Fasi
1. **Setup** — progetto Next.js, Tailwind, design tokens, font, layout base
2. **Dati & Auth** — Prisma schema, seed (admin + categorie + video demo), login/registrazione, ruoli
3. **Pagine pubbliche** — Home, Chi sono (contenuti placeholder), Prezzi
4. **Questionario & raccomandazioni** — onboarding multi-step, motore a regole, "Il mio percorso"
5. **Libreria & player** — elenco per categoria, filtri, pagina video, segna come completato
6. **Area admin** — CRUD categorie, upload video, tagging, elenco iscritti
7. **Trial & abbonamento mock** — gating, pagina checkout mock, gestione profilo
8. **Rifinitura** — responsive/mobile, accessibilità, stati vuoti, verifica end-to-end

## Fuori scope (fase successiva)
Stripe reale, email transazionali, contenuti reali "Chi sono". (Database Neon, video su Bunny Stream e deploy su Render: fatti, vedi README.)
