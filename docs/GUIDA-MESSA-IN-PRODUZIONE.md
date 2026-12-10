# Longevity Lab: going to production, step by step

Three services, all in the **site owner's** name (the costs are theirs). The developer joins the setup to link the GitHub
repository and check that everything works.

| Service | What it does | Who creates it | Expected cost |
|---|---|---|---|
| **Neon** | Database (users, subscriptions, questionnaires, video catalogue) | Owner | €0 (free plan) |
| **Bunny Stream** | Hosts and streams the videos, at several qualities | Owner | about $1–5/month at the start |
| **Render** | Runs the web app | Owner | $7/month (Starter plan) |

Estimated total at the start: **about €8–12 a month**, growing with views (mainly Bunny).

> Allow **about 1 hour** together. Have ready: an email for the accounts (ideally a shared one of the owner's, e.g.
> `tech@domain`), a payment card, and a password manager to store the keys.
> **Never send keys and passwords by email or chat**: paste them directly into the services' screens.

---

## 0. Before you start (developer)

1. **Merge the code into the main branch.** The production work is on the `claude/beautiful-ptolemy-ihnlj1` branch: merge it into
   `main` (pull request on GitHub → *Merge*). Render publishes `main`.
2. **Decide whether the repository stays public.** Today it is public. It contains no secrets (keys live only on Render), but it is
   the client's product: making it private is advisable (GitHub → *Settings → General → Danger Zone → Change visibility*).
3. Prepare the instructor's email and an **initial password of at least 10 characters**: it will be used for the first admin login.

---

## 1. Neon: the database (owner, ~10 minutes)

1. Go to **neon.com** → *Sign up* (with the owner's email or Google account).
2. Create the project:
   - **Project name**: `longevity-lab`
   - **Postgres version**: the one suggested
   - **Region**: **AWS Europe Central (Frankfurt)**. Same region as Render, so the site is faster.
3. On the project dashboard click **Connect**:
   - database `neondb`, role suggested;
   - turn on **Connection pooling** ("pooled");
   - copy the **connection string** (starts with `postgresql://` and ends with `?sslmode=require`).
4. Keep it in the password manager as **`DATABASE_URL`**. You'll paste it into Render in step 3.

No need to create tables: the app creates them by itself on first start.

**Optional, recommended:** *Settings → Billing* stays on **Free**. The free plan suspends the database only if you exceed the
limits (1 GB of data, 5 GB of traffic a month), which won't happen with this app because the videos are not in the database.

---

## 2. Bunny Stream: the videos (owner, ~15 minutes)

1. Go to **bunny.net** → *Sign up*. Bunny works with **prepaid credit**: from *Billing* add a card and top up the
   credit (the minimum is a few dollars; consumption at the start is around $1/month).
2. In the side menu: **Stream → Add Video Library**:
   - **Name**: `longevity-lab`
   - **Regions**: tick **Europe** only (fewer copies = lower cost; more can be added later).
3. Open the library you just created. In the **API** tab copy these three values:

   | Value in Bunny | Name for Render |
   |---|---|
   | *Video Library ID* (a number) | `BUNNY_LIBRARY_ID` |
   | *API Key* | `BUNNY_API_KEY` |
   | *CDN Hostname* (e.g. `vz-a1b2c3d4-e5f.b-cdn.net`) | `BUNNY_CDN_HOSTNAME` |

4. **Video protection**: in the library's **Security** section (in some versions it's in the library's
   linked *CDN* / Pull Zone, under *Security*):
   - turn on **Token Authentication** and copy the key → **`BUNNY_TOKEN_KEY`**.
     Video links then expire after a few hours and are only issued to people with an active trial or subscription.
   - **Leave "Allowed referrers" empty for now**: fill it in at step 4, once you know the site address.
5. Recommended in the **Encoding** tab: keep the 360p, 480p, 720p and 1080p qualities. 4K isn't needed and costs more.

> The webhook (Bunny's notice to the site when a video is ready) is set in step 4, because it needs the site address.

---

## 3. Render: the app (owner and developer together, ~20 minutes)

### 3a. Account and repository link

1. The owner goes to **render.com** → *Get Started* and creates the account with their own email.
   Under **Billing** they add the card (needed for the Starter plan at $7/month).
2. **Link the repository.** The repository is in the developer's GitHub account. The simplest way, done together:
   - in Render: **New → Blueprint** → *Connect GitHub*;
   - in the GitHub window that opens, **the developer** logs in and installs the Render app choosing
     **"Only select repositories" → `mylongevitylab`** (not all of them).
   - That way the owner's Render account sees only that repository, and every push to `main` updates the site automatically.

   > If one day the developer stops working on the project: transfer the repository to the owner's GitHub account
   > (or to a GitHub organization of theirs) and reconnect it in Render. The site keeps working throughout.

### 3b. Creating the service from the Blueprint

1. In **New → Blueprint** choose the `mylongevitylab` repository, branch `main`.
   Render reads the `render.yaml` file and proposes the `longevity-lab` service (region Frankfurt, Starter plan).
2. Render asks for the secret values. Paste them **from the password manager**:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | the Neon string from step 1 |
   | `ADMIN_EMAIL` | the instructor's email (it will be the admin login) |
   | `ADMIN_PASSWORD` | the initial password, at least 10 characters |
   | `BUNNY_LIBRARY_ID` | from step 2 |
   | `BUNNY_API_KEY` | from step 2 |
   | `BUNNY_CDN_HOSTNAME` | from step 2 (only the name, without `https://`) |
   | `BUNNY_TOKEN_KEY` | from step 2 |

   `SESSION_SECRET` and `BUNNY_WEBHOOK_SECRET` are **generated automatically** by Render: don't touch them.
3. Click **Apply**. The first build takes 3–5 minutes. At the end the service is **Live** and has an address like
   `https://longevity-lab.onrender.com` (or with a suffix: copy it from the service page).
4. Open the address: the site's home page should appear. Log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` and you'll find
   the instructor panel with the base categories already created.

> **If the first start fails** (*Logs* tab on the service): the most common message is
> "imposta ADMIN_EMAIL e ADMIN_PASSWORD" (password too short or missing). Fix it under *Environment*
> and choose *Save, rebuild and deploy*.

---

## 4. Completing Bunny with the site address (~5 minutes)

1. In Render, service → **Environment**: copy the value of **`BUNNY_WEBHOOK_SECRET`**.
2. In Bunny, library → **API** tab (or *Webhooks*) → **Webhook URL**:
   ```
   https://<site-address>/api/bunny/webhook?secret=<BUNNY_WEBHOOK_SECRET>
   ```
   This way the site learns by itself when a video has finished processing.
   (Even without the webhook, the status updates whenever the instructor opens *Admin → Video*.)
3. In Bunny, **Security → Allowed referrers**: add the site address without `https://`
   (e.g. `longevity-lab.onrender.com`) and, if you have one, the final domain (e.g. `www.mylongevitylab.it`).
   Videos then won't play if someone embeds them on other sites.

---

## 5. Your own domain (optional, ~15 minutes + DNS wait time)

1. Render → service → **Settings → Custom Domains → Add**: type e.g. `www.mylongevitylab.it`.
2. Render shows the DNS records to create (usually a `CNAME` to `longevity-lab.onrender.com`).
   Add them in the domain provider's panel (Aruba, Register, GoDaddy…).
3. Within a few minutes to a few hours the domain goes active, with the HTTPS certificate included.
4. Remember to add the new domain to Bunny's **Allowed referrers** (step 4.3) and update the webhook URL.

---

## 6. Final check (together, ~10 minutes)

- [ ] Instructor login works; *Admin → Iscritti* is empty, *Admin → Categorie* shows the 5 base categories.
- [ ] **Test upload**: *Admin → Video → Nuovo video*, a short video (1–2 minutes). The progress bar reaches 100%, then
      the list shows "In preparazione…" and after a few minutes **"Video pronto"**.
- [ ] Register a **test member** from another browser (or private window) and complete the questionnaire.
- [ ] As the member, open the test video: it plays, and **on mobile** the quality adapts to the connection.
- [ ] Copy the address of a video page and open it while **logged out**: you're sent to the login page.
- [ ] In Bunny, *Statistics* shows the first views.
- [ ] Delete the test member (or leave it as a demo account) and the test video.

---

## 7. After launch: who keeps what

| Who | What |
|---|---|
| **Owner** | The Neon, Bunny and Render accounts, billing, keys in the password manager |
| **Developer** | The code on GitHub: every change merged into `main` is published by Render automatically |

Recommended:
- **Spending alerts**: in Bunny (*Billing → Low balance notifications*) and Render (*Billing*), with the owner's email.
- **Access for the developer**: if the owner wants it, they can invite the developer as a member in Render, Neon and Bunny
  (each service's team settings), instead of sharing passwords.
- **Backups**: Neon keeps the history of changes for a few hours on the free plan (*Restore*); for longer backups
  a paid plan is needed later on.

## Still to do before a real launch

- **Payments are simulated**: today anyone can "subscribe" with test card 4242… without paying. Real
  Stripe integration is needed before opening the site to the public.
- Emails (welcome, password recovery, subscription expiring).
- Real content on the *Chi sono* page.
