# Longevity Lab

Webapp per preparatore atletico focalizzato su salute fisica e longevità: libreria video per categoria, questionario di profilazione
che consiglia il percorso più adatto, prova gratuita di 20 giorni e abbonamento mensile (pagamento **simulato**, Stripe in arrivo).

Il piano di sviluppo e lo stato dei lavori sono in [PIANO.md](./PIANO.md).

## Avvio

Servono Node 20+ e un database Neon. Le variabili stanno in `.env.local` (ignorato da git): `DATABASE_URL` (generato da `neon init`),
`SESSION_SECRET`, `APP_URL`, `RESEND_API_KEY` ed `EMAIL_FROM`. Senza le chiavi email, in sviluppo i link di recupero e conferma
vengono stampati nella console del server.

```powershell
npm install
npm run dev        # http://localhost:3000
```

Produzione: `npm run build` poi `npm start`. Al primo avvio l'app crea la tabella `app_state` e inserisce i dati iniziali
(categorie, video e allenamenti di esempio, account istruttore).

> Gli script usano `node node_modules/next/...` perché sulle macchine aziendali `npx`/`.cmd` possono essere bloccati dai criteri di gruppo.

## Accesso

L'account istruttore (admin) viene creato dal seed (`src/lib/seed.ts`); la password va cambiata subito dopo il primo avvio e non va
mai scritta nel repository. Gli iscritti si registrano dal sito e devono confermare l'email.

Pagamento ancora **simulato**: carta `4242 4242 4242 4242` (ok) oppure `4000 0000 0000 0002` (rifiutata), scadenza futura `MM/AA`, CVC qualsiasi.

## Funzionalità

- **Sito pubblico**: home, *Chi sono* (contenuti segnaposto in `src/app/(site)/chi-sono/page.tsx`), prezzi/FAQ, registrazione e accesso.
- **Area iscritto** (`/area`): questionario in 5 passi (età, preparazione, obiettivo, tempo disponibile + attività aerobica, zone delicate),
  percorso consigliato con avanzamento, libreria per categoria con filtro livello, player, "segna come completato", gestione abbonamento.
- **Allenamenti guidati** (`/area/allenamenti`): sequenze di video create dall'istruttore. Il player avvia ogni video, al termine
  fa partire il timer di riposo (anello di avanzamento, segnali acustici, +15 s / salta) e passa da solo all'esercizio successivo.
  Pausa con la barra spaziatrice, → per saltare, scaletta cliccabile, schermo sempre acceso (Wake Lock) e salvataggio del completamento.
  La fine del video è rilevata per i file caricati e per YouTube/Vimeo (postMessage API); per i video senza sorgente
  o se l'API non risponde vale un timer pari alla durata indicata. Nel "Mio percorso" viene consigliato l'allenamento più adatto.
- **Pannello istruttore** (`/admin`): statistiche, upload video (file MP4/WebM/MOV con barra di avanzamento oppure link YouTube/Vimeo),
  tagging per obiettivi / fasce d'età / limitazioni, bozze e pubblicazione, gestione categorie, elenco iscritti con stato prova/abbonamento,
  costruttore di allenamenti guidati (scelta video, ordine, riposo per esercizio, livello e obiettivi).
- **Accesso**: dopo 20 giorni senza abbonamento i contenuti (pagine e stream video) vengono bloccati e l'utente viene portato alla pagina di attivazione.

## Struttura

```
src/lib/options.ts     opzioni questionario, prezzo, durata prova
src/lib/recommend.ts   motore di raccomandazione a regole
src/lib/workouts.ts    allenamenti guidati: durata, step risolti, raccomandazione
src/components/WorkoutRunner.tsx  player guidato (video in sequenza + timer)
src/lib/access.ts      logica prova / abbonamento
src/lib/db.ts          datastore JSON (data/db.json) — da sostituire con Postgres
src/lib/auth.ts        sessione con cookie firmato HMAC, guardie per ruolo
src/app/(site)         pagine pubbliche
src/app/area           area iscritti
src/app/admin          pannello istruttore
src/app/api            upload e streaming video (con Range)
```

## Presentazione demo

`demo/Longevity-Lab-presentazione.html` è uno slide deck interattivo in un unico file (screenshot inclusi): aprilo con il browser.
Frecce ← → per navigare, `O` panoramica, `F` schermo intero. Include un simulatore del motore di raccomandazione.

## Prossimi passi

- Stripe Billing al posto di `mockCheckout` (`src/app/actions/member.ts`)
- Storage/streaming video su cloud (Mux, Cloudflare Stream o S3 + CDN)
- Database Postgres (Prisma), email transazionali, recupero password
- Biografia, foto e contatti reali dell'istruttore
- Impostare `SESSION_SECRET` in produzione
