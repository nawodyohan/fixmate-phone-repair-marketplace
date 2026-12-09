# FixMate on Supabase: web app + phone app, one live database

Everything you add in one app shows up in the other within a second or two.
Add a repair on the phone and the technician's web dashboard lights up; a
technician sends a quotation from the web and your phone shows a banner.

Total time: about 20 minutes. Everything used here is free.

```
  Web app (React, VS Code)  ───┐
                               ├──►  Supabase (Postgres + Auth + Realtime)
  Phone app (Expo Go)       ───┘
```

---

## Part A - Supabase (once)

1. Go to **supabase.com** → sign in → **New project**. Pick a name, a database
   password and the **Singapore** region (closest to Sri Lanka). Wait about a minute.
2. **Authentication → Providers → Email**: switch **Confirm email OFF**, then Save.
   (Otherwise sign-up waits for an email link and the demo can't sign in.)
3. **SQL Editor → New query**: paste all of `supabase/schema.sql` → **Run**.
   You should see "Success. No rows returned".
4. New query again: paste all of `supabase/seed.sql` → **Run**.
5. **Project Settings → API**. Copy three things:
   - **Project URL**
   - **anon / publishable key** (safe for the apps)
   - **service_role / secret key** (private, used once in step 7)

## Part B - Web app (VS Code)

6. Open the `FixMate` folder in VS Code. In the terminal:
   ```
   npm install
   ```
   Copy `.env.example` to `.env` and fill in:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon / publishable key>
   VITE_DB_DRIVER=supabase
   ```
7. Open `server.env`, fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   (the **service_role** key; never put it in `.env`). Then create the demo
   accounts and demo repairs:
   ```
   npm run demo:users
   ```
8. Start the web app:
   ```
   npm run dev
   ```
   Open http://localhost:5173 and sign in with `methsara@example.com` / `fixmate123`.

No local server runs any more; the browser talks straight to Supabase.

## Part C - Phone app (Expo Go)

9. Install **Expo Go** from the App Store / Google Play on your phone.
10. In the VS Code terminal, in the `FixMate` folder:
    ```
    npm run mobile:setup
    ```
    This creates `fixmate-mobile/`, installs what it needs and copies your
    Supabase keys over from `.env`. (Needs internet; about 2-3 minutes.)
11. ```
    cd fixmate-mobile
    npx expo start -c
    ```
    Scan the QR code with Expo Go (Android: inside Expo Go; iPhone: the Camera app).
    Phone and laptop must be on the same Wi-Fi. If the QR does not connect, run
    `npx expo start --tunnel` instead.

## Part D - Installable Android APK (works on any network, no laptop needed)

An APK is a normal Android app file. Once installed it talks straight to Supabase,
so it works on Wi-Fi or mobile data, anywhere, with your laptop off.

1. Make a free account at **expo.dev**.
2. Make sure `fixmate-mobile/.env` has your Supabase URL and anon key, then run
   `npm run mobile:setup` again (it writes `eas.json` and the app id from your keys).
3. In the VS Code terminal:
   ```
   cd fixmate-mobile
   npm install -g eas-cli
   eas login
   eas init
   eas build -p android --profile preview
   ```
   Answer **Y** to any question about generating a keystore. The build runs on
   Expo's servers and takes about 10-20 minutes (free tier can queue longer).
4. When it finishes you get a download link and QR code for the `.apk`.
   Open it on your Android phone, allow "Install unknown apps" when asked, and install.

Supabase must be set up first (Parts A-B). Send the link to other people and they
can install it too. If the app says "Supabase is not set up", the keys in
`eas.json` were empty: fill in `.env`, run `npm run mobile:setup` again, and rebuild.

---

## See the live connection (2 minutes)

1. **Phone**: sign in as the customer `methsara@example.com`.
2. **Web**: open a private window, sign in as the technician
   `fixpoint.mobile.care@example.com` and open **Leads**.
3. **Phone**: tap **Diagnose my phone** → Samsung → Galaxy S23 → Display broken →
   **Send repair request**.
4. **Web**: the new request appears in the technician's leads on its own, with a
   notification toast. Open it and **Send quotation**.
5. **Phone**: a banner appears and the quotation is on the repair. Tap **Accept**.
6. **Web**: the job moves to the technician's active jobs. Send a chat message
   and it appears on the phone instantly.

It works the other way round too: create a repair on the web and watch it land on the phone.

## Accounts (password `fixmate123`)

| Role | Email |
|---|---|
| Customer | methsara@example.com |
| Technician | fixpoint.mobile.care@example.com |
| Supplier | pettah.spare.centre@example.com (web only) |
| Admin | admin@fixmate.lk (web only) |

The phone app has the customer and technician screens. Supplier and admin tools stay on the web.

## How it is wired

- `supabase/schema.sql`: 11 tables, row-level security, column guards (nobody can make
  themselves admin or fake a rating), triggers for notifications, ratings and request
  status, and Realtime switched on for requests, quotations, messages and notifications.
- `src/shared/`: the data layer both apps use. It is copied into the phone app by
  `npm run mobile:sync`, so the rules can never drift apart.
- Offline demo: set `VITE_DB_DRIVER=server` in `.env`, run `npm run seed` once, then
  `npm run dev:offline`. This uses the old local server and does not sync with the phone.

## If something goes wrong

| What you see | Fix |
|---|---|
| "Supabase is not set up yet" | `.env` missing or values still say YOUR-PROJECT. Save it and restart `npm run dev` |
| Sign-up says to confirm email | Step 2: turn Confirm email off |
| `npm run demo:users` says "No technicians found" | Run `supabase/seed.sql` first (step 4) |
| Sign-in says "No FixMate profile" | Run `supabase/schema.sql` again, then `npm run demo:users` |
| SQL editor shows an error on Run | Copy the full message and send it to me |
| Phone shows "Supabase is not set up" | Edit `fixmate-mobile/.env`, then `npx expo start -c` |
| Changes do not appear live | Be signed in on both; Supabase > Database > Replication should list the tables |

Never put the **service_role** key in `.env`, the phone app, or anything you share.
