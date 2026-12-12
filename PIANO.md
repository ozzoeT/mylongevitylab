# Longevity Lab — Piano di sviluppo

_Ultimo aggiornamento: 12 dicembre 2026_

## Obiettivo
Webapp per un preparatore atletico (Emanuele Di Nicola) focalizzato su salute fisica e longevità: libreria di video-esercizi per categoria,
questionario di profilazione per suggerire i contenuti più adatti, prova gratuita 20 giorni + abbonamento mensile.

## Stack attuale
- **Next.js 15 (App Router) + TypeScript + Tailwind CSS 4**: frontend e backend in un unico progetto
- **Database**: Neon Postgres (progetto `super-silence-84716964`). L'intero datastore è un unico documento JSONB nella tabella `app_state`;
  l'accesso passa solo da `src/lib/db.ts` (`readData` / `mutate`, transazione con lock di riga). Le tabelle vere sono un'evoluzione futura.
- **Auth**: sessione firmata in cookie (HMAC, `SESSION_SECRET`), password con scrypt. Ruoli `ADMIN` e `MEMBER`.
- **Email transazionali**: Resend (dominio `mylongevitylab.it` verificato), mittente `noreply@mylongevitylab.it`. Codice in `src/lib/email.ts`.
- **Hosting**: Render (web service `mylongevitylab`, Francoforte, piano Free), deploy automatico da `main`.
- **Dominio**: `mylongevitylab.it` acquistato su Tophost; DNS su Tophost puntano a Render (record A `@`, CNAME `www`).
- **Video**: file caricati in `storage/videos` (non persistenti su Render) oppure link YouTube/Vimeo.
- **Pagamenti**: **simulati** (nessun addebito reale).

## Variabili d'ambiente
`DATABASE_URL`, `SESSION_SECRET`, `APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`. In locale stanno in `.env.local` (ignorato da git);
su Render sono impostate nelle Environment del service. Mai committare chiavi o password.

## Identità visiva
- Terra cotta, carta, anelli di crescita, riviste di wellness — editoriale, caldo, materico
- Palette: Terra battuta `#B5532F`, Salvia `#7C8B6F`, Bosco `#1F3A2E`, Crema `#F4EEE4`, Sabbia `#E3D5C1`, Inchiostro `#22201C`
- Tipografia: **Fraunces** (titoli) + **Manrope** (testo)
- Niente gradienti viola, glassmorphism o emoji; angoli poco arrotondati, linee sottili, numerazioni editoriali

## Fatto
- Sito pubblico: home, Chi sono (testi segnaposto), prezzi/FAQ, registrazione, accesso
- Questionario in 5 passi e motore di raccomandazione a regole
- Area iscritto: percorso, libreria per categoria, player, completamento, abbonamento
- Allenamenti guidati con timer di riposo, scaletta, Wake Lock
- Pannello istruttore: statistiche, video (upload o link), categorie, iscritti, costruttore di allenamenti
- Trial 20 giorni con blocco accesso alla scadenza
- Migrazione del datastore da file JSON a Neon Postgres
- Deploy su Render con dominio personalizzato (www ok; certificato della radice `mylongevitylab.it` in attesa)
- Recupero password via email (`/password-dimenticata`, `/reimposta-password`), link a scadenza 1 ora
- Conferma email obbligatoria per i nuovi iscritti (`/verifica-email`, `/conferma-email`), link a scadenza 24 ore, reinvio
- Credenziali demo rimosse dalla pagina di login; password dell'istruttore sostituita

## Da fare prima del lancio (in ordine consigliato)
1. **Dominio**: attendere/ritentare il certificato HTTPS di `mylongevitylab.it`, poi impostare `APP_URL=https://mylongevitylab.it`.
2. **Video in cloud**: integrare Bunny Stream (libreria, upload dall'admin, player con URL firmati) al posto di `storage/videos`.
   Passare Render a un piano sempre attivo (Starter) per evitare lo spegnimento per inattività.
3. **Pagamenti reali**: Stripe Billing in modalità test, poi live — Checkout ospitato, Customer Portal, webhook per attivazione,
   rinnovo, mancato pagamento e disdetta. Valutare PayPal/Satispay solo dopo, se Stripe non li copre per gli abbonamenti.
   Se c'è partita IVA: fatturazione elettronica (SDI) con un gestionale esterno.
4. **Sicurezza**: limite ai tentativi di login/registrazione, disconnessione delle altre sessioni dopo il cambio password,
   rimozione dell'account demo, risoluzione delle vulnerabilità segnalate da `npm audit`, monitoraggio errori e uptime.
5. **Legale** (da far verificare a un professionista): privacy GDPR (il questionario tratta dati sulla salute), cookie policy,
   termini di servizio, recesso e rinnovo automatico, avvertenza sanitaria, biografia reale in "Chi sono".
6. **Email**: promemoria prima della fine della prova, conferma abbonamento, ricevute.
7. **Qualità**: test automatici sui flussi critici (registrazione, accesso, pagamento), backup periodico del database,
   eliminazione account ed export dati.

## Dopo il lancio
- Passare da documento JSONB a tabelle relazionali (utenti, video, allenamenti, pagamenti) quando cresce il numero di iscritti
- Statistiche per l'istruttore: completamenti, retention, video più guardati
- Raccomandazioni più raffinate (storico, feedback degli iscritti)
