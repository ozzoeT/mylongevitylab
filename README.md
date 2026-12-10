# Longevity Lab

Webapp per preparatore atletico focalizzato su salute fisica e longevità: libreria video per categoria, questionario di profilazione
che consiglia il percorso più adatto, prova gratuita di 20 giorni e abbonamento mensile (pagamento **simulato**).

Il piano di sviluppo completo è in [PIANO.md](./PIANO.md).

## Avvio

```powershell
npm install
npm run dev        # http://localhost:3000
```

In sviluppo non serve nessun servizio esterno: senza `DATABASE_URL` i dati stanno in un Postgres integrato (`data/pglite`),
senza Bunny i video caricati finiscono in `storage/videos`. Per ripartire dai dati demo: `npm run reset-data`.
Le variabili disponibili sono descritte in [`.env.example`](./.env.example).

> Gli script usano `node node_modules/next/...` perché sulle macchine aziendali `npx`/`.cmd` possono essere bloccati dai criteri di gruppo.

## Account demo

| Ruolo | Email | Password |
|---|---|---|
| Istruttore (admin) | istruttore@longevitylab.it | longevity2026 |
| Iscritto | demo@longevitylab.it | demo2026 |

Pagamento simulato: carta `4242 4242 4242 4242` (ok) oppure `4000 0000 0000 0002` (rifiutata), scadenza futura `MM/AA`, CVC qualsiasi.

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
src/lib/db.ts          accesso ai dati (Postgres/Neon, oppure PGlite in sviluppo) e schema delle tabelle
src/lib/sql.ts         client SQL: pg con DATABASE_URL, PGlite altrimenti
src/lib/bunny.ts       Bunny Stream: creazione video, permessi di upload, stato, link firmati
src/lib/playback.ts    sorgente di riproduzione di un video (Bunny, file locale, YouTube/Vimeo)
src/lib/auth.ts        sessione con cookie firmato HMAC, guardie per ruolo
src/app/(site)         pagine pubbliche
src/app/area           area iscritti
src/app/admin          pannello istruttore
src/app/api            upload video, webhook Bunny, streaming dei file locali (con Range)
```

## Presentazione demo

`demo/Longevity-Lab-presentazione.html` è uno slide deck interattivo in un unico file (screenshot inclusi): aprilo con il browser.
Frecce ← → per navigare, `O` panoramica, `F` schermo intero. Include un simulatore del motore di raccomandazione.

## Messa in produzione (Neon + Bunny Stream + Render)

Guida passo passo per chi crea gli account: [docs/GUIDA-MESSA-IN-PRODUZIONE.md](./docs/GUIDA-MESSA-IN-PRODUZIONE.md).

**1. Neon (database)** — crea un progetto (regione Europa, es. Frankfurt) e copia la *connection string* "pooled".
Le tabelle vengono create da sole al primo avvio.

**2. Bunny Stream (video)** — su bunny.net: *Stream → Add Video Library* (regione Europa). Dalla libreria:
- scheda **API**: copia *Video Library ID*, *API Key* e *CDN Hostname* (`vz-….b-cdn.net`);
- **Security**: attiva *CDN Token Authentication* e copia la chiave (i link ai video scadono dopo qualche ora e funzionano solo
  per chi è abbonato); in *Allowed Referrers* metti il dominio del sito;
- **Webhooks**: URL `https://<tuo-dominio>/api/bunny/webhook?secret=<BUNNY_WEBHOOK_SECRET>` (avvisa l'app quando un video è pronto;
  in sua assenza lo stato viene comunque aggiornato aprendo *Admin → Video*).

**3. Render (app)** — *New → Blueprint* e scegli questo repository: `render.yaml` crea il servizio e chiede i valori segreti
(`DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, chiavi Bunny). `SESSION_SECRET` e `BUNNY_WEBHOOK_SECRET` vengono generati.
Al primo avvio viene creato l'account istruttore con `ADMIN_EMAIL`/`ADMIN_PASSWORD` e le categorie di base; i contenuti demo
solo con `SEED_DEMO=1`. Gli account demo del README **non** esistono in produzione.

**Come funzionano i video**: l'istruttore sceglie il file e il browser lo carica direttamente su Bunny (caricamento ripristinabile:
se cade la connessione riprende da dove era), senza passare dal server. Bunny prepara in automatico le diverse qualità;
finché non ha finito gli iscritti vedono "Video in preparazione". La riproduzione usa il nostro player (HLS con qualità adattiva),
così gli allenamenti guidati continuano a partire e a passare da soli all'esercizio successivo.

## Prossimi passi

- Stripe Billing al posto di `mockCheckout` (`src/app/actions/member.ts`): **oggi il pagamento è simulato**
- Email transazionali e recupero password
- Biografia, foto e contatti reali dell'istruttore
