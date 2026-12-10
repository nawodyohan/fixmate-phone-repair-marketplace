# FixHub — Phone Repair Marketplace 🇱🇰

**Diagnose. Estimate. Repair.** Know the fair price before you hand over your phone.

### ▶ Live app: **[fixhub-rosy.vercel.app](https://fixhub-rosy.vercel.app)**

![FixHub home](images/fixhub_home.png)

## Why FixHub

When a phone breaks, the owner has no information. FixHub fixes five gaps:

| Problem | FixHub's answer |
|---|---|
| No idea what a repair should cost | An instant **price-range estimate**, before contacting anyone |
| Can't tell a good technician from a bad one | Shops **verified by an admin**, rated only by real customers |
| Genuine part or cheap copy? | Every spare part states its **quality grade and warranty** |
| No accountability | Reviews only after a **finished job**, one per job, with four scores |
| Walking shop to shop for quotes | One request reaches **every nearby verified shop**; quotations come back |

## ⭐ Quick Login — the most important idea in FixHub

<p align="center"><img src="images/fixhub_quick_login.jpg" width="720" alt="Quick login"></p>

**The real problem:** your display is smashed and you are on the road. You **cannot read your own
phone**, so "just open the app" is useless. Typing your e-mail and password into a stranger's phone
is slow and risky.

**FixHub's answer:** every customer gets a **Quick ID** like `FIX-7KQ2-9M4X` (no look-alike
characters, so it can be read out over a call). On **any borrowed phone**, open the website — no app
to install — type the code, and get a **view-only session**:

| A quick session CAN | A quick session CANNOT |
|---|---|
| Find and map verified repair shops | Buy parts or place orders |
| See your own repairs, quotations and history | Post, change or cancel a repair request |
| See your saved shops | Accept or reject a quotation |
| Chat with a repair shop | Change profile, phone number, address or password |

**Why it is safe:**
- Enforced by the **database (Row Level Security)**, not by hiding buttons — a quick session holds no
  login token, so private tables refuse it.
- Closes after **30 minutes** (owner can switch the timer off).
- The owner gets a **notification** with the device type, and can change the ID or close all sessions at once.
- **10 wrong tries in 10 minutes** and that code stops answering.
- Messages are marked **"via quick login"**, so the shop knows the customer's screen is broken.

**Why it matters:** the moment a person most needs a repair app is exactly when their phone is
broken. Quick Login makes FixHub usable **at that moment**, from any phone, without risking the account.

## Features

- **Diagnose & estimate:** brand → model → problem → photos; price **range** with a confidence level.
  12 brands, 108 models, 15 problems. Estimates improve from what customers actually paid.
- **Nearby technicians:** live OpenStreetMap map, GPS or manual district/town, 3–50 km radius,
  sort and filter, call / WhatsApp / chat / directions.
- **Requests & quotations:** shops see the fault but **not the customer's name or address** until a
  quote is accepted; side-by-side comparison; accepting one closes the rest.
- **Repair tracking:** 8 forward-only stages with a timeline and automatic warranty date.
- **Spare-parts shop:** 14 part types, quality grade (Original / OEM / High copy / Copy), cart,
  checkout, order tracking; prices and stock computed in the database.
- **Reviews:** 4 scores (quality, service, price, time), only after a completed job.
- **Technician dashboard** (13 sections) and **Admin panel** (13 sections: verification, price book,
  analytics, CSV / Google Sheet export).
- Light / dark mode, phone-first, WCAG AA colours.

## Security

54 Row Level Security policies on 27 tables, 28 triggers, 49 database functions,
**79 automated security tests** run as real customer, technician and admin users.
Nobody can make themselves admin; shops cannot verify themselves or edit their own rating.

## Tech stack

React · TypeScript · Vite · Tailwind CSS · React Router · Leaflet + OpenStreetMap ·
**Supabase** (PostgreSQL, Auth, Storage, Realtime) · Vercel

<p align="center"><img src="images/fixhub_mobile.png" width="260" alt="FixHub on a phone"></p>

---

## About this repository

This repository holds the **Supabase build of the project** (web app, API server, Expo mobile app
and the native Android app). It was first named *FixMate*, so some code and screens below still use
that name.

> **Now runs on Supabase, with a phone app.** The web app and the Expo (Expo Go) mobile app share one
> live database: add a repair in one and the other updates instantly.
> Start with **SUPABASE-SETUP.md**. The sections below describe the original local-server version,
> which still works offline (`VITE_DB_DRIVER=server`, `npm run seed`, `npm run dev:offline`).


> **What's wrong with your phone?**
> Diagnose. Estimate. Repair. Trusted technicians, nearby.

FixMate is a two-sided marketplace for mobile phone repair. A customer describes
the fault, sees a transparent cost estimate **before contacting anybody**, then
compares quotations from verified technicians near them. Technicians get a
steady stream of qualified leads; spare-part suppliers list stock that both
sides can search.

This repository contains the **web application** and its **API server**, plus
the original **native Android build** in `android-app/`.


## 📱 Android app (Kotlin + Jetpack Compose)

The main FixMate app is a **native Android app** in [`android-app/`](android-app/):
Kotlin, Jetpack Compose (Material 3), Navigation Compose, ViewModel + StateFlow.
One app holds **three interfaces**: Customer, Technician dashboard and Admin panel.

| Feature | Where it lives |
|---|---|
| Location detection and nearby ranking | `ui/screens/profile/`, location bar on Home |
| Diagnose flow: brand → model → problem → photos / notes (9 brands, 38 models, 15 faults) | `ui/screens/diagnose/` |
| Repair-cost estimate with part / labour split and a price range | `domain/EstimateEngine.kt` |
| Spare-parts finder (12 categories, suppliers, stock) | `ui/screens/parts/` |
| Technician finder: map view, list view, sort and filters | `ui/screens/technicians/` |
| Repair requests and side-by-side quotation comparison | `ui/screens/requests/` |
| Star ratings with sub-scores and reviews | `RateRepairScreen` |
| In-app chat, call / WhatsApp / navigate | `ui/screens/chat/` |
| Technician dashboard: leads, quotations, jobs, earnings | `ui/screens/technician/` |
| Admin panel: users, verification, catalogue, cost ranges, reports | `ui/screens/admin/` |

**Cost estimate:** `part = base × tier × brand × model-year`,
`labour = base × (1 + (factor − 1) × 0.45)`, shown as a range with the note
*"This is an estimated price. The final price may change after technician inspection."*

**Open it:** Android Studio → File ▸ Open → `android-app` → let Gradle sync → Run
(Android 8.0 / API 26+). Kotlin 2.0.21, AGP 8.7.2, compileSdk 35.
Full details: [`android-app/README.md`](android-app/README.md).

## Web app screenshots

![Home](images/home.png)

| Diagnose | Technicians near you |
|---|---|
| ![Diagnose](images/diagnose.png) | ![Technicians](images/technicians.png) |

| Spare parts | On a phone |
|---|---|
| ![Spare parts](images/parts.png) | <img src="images/mobile_home.png" width="260" alt="FixMate on a phone"> |

**Tech stack:** React + TypeScript + Vite · Supabase (Postgres, auth, realtime) · Node.js API (no dependencies) · Expo (React Native) mobile app · Kotlin / Jetpack Compose Android app

**Team project** · Author: **Nawod Yohan** · [LinkedIn](https://www.linkedin.com/in/nawod-yohan-mihiranga)

---

## 1. Quick start

You need **Node.js 18.17 or newer** (`node --version` to check).

```bash
npm install        # installs React, Vite and TypeScript (first time only)
npm run seed       # builds the demo database at server-data/db.json
npm run dev        # starts the API on :5174 and the web app on :5173
```

Then open **http://localhost:5173**

> The API server itself has **zero npm dependencies** — it runs on Node's own
> `http` and `crypto` modules. The install is only for the React front end.

### Demo accounts

Every account uses the password **`fixmate123`**.

| Role | Email | What you can see |
|------|-------|------------------|
| Customer | `methsara@example.com` | Diagnose flow, requests, quotation comparison, chat |
| Technician | `fixpoint.mobile.care@example.com` | Leads, quotations, jobs, price list, ratings |
| Supplier | `pettah.spare.centre@example.com` | Spare-part listings and stock |
| Admin | `admin@fixmate.lk` | Verification, moderation, reports, platform overview |

The sign-in page lists these and fills the form when you click one.

### Other commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | API + web app together, with hot reload |
| `npm run dev:web` | Web app only (expects the API on :5174) |
| `npm run dev:server` | API only |
| `npm run seed` | Creates the demo database if it does not exist |
| `npm run reset` | Wipes and rebuilds the demo database |
| `npm run build` | Type-checks and builds the production bundle into `dist/` |
| `npm start` | Builds, then serves the app **and** API from `:5174` alone |

---

## 2. What is implemented

Every module from the FixMate concept document:

| § | Module | Where it lives |
|---|--------|----------------|
| 6.1 | User location (GPS or manual area) | Navbar area picker, `AppContext` |
| 6.2 | Four-step diagnose flow | `src/pages/diagnose/Diagnose.tsx` |
| 6.3 | Repair-cost estimation | `server/lib/estimate.mjs` |
| 6.4 | Spare parts finder | `src/pages/parts/` |
| 6.5 | Nearby technician finder, map + list | `src/pages/technicians/` |
| 6.6 | Technician rating system (4 dimensions) | `TechnicianDetail.tsx`, `/api/technicians/:id/reviews` |
| 6.7 | Repair request + quotation comparison | `src/pages/requests/` |
| 6.8 | In-app chat, call, WhatsApp, maps | `src/pages/messages/`, profile actions |
| 6.9 | Customer dashboard | `src/pages/dashboard/` |
| 6.10 | Technician dashboard (separate interface) | `src/pages/technician/` |
| 6.11 | Admin panel | `src/pages/admin/` |
| — | Supplier interface | `src/pages/supplier/` |

**Seeded with:** 9 brands, 37 phone models, 15 faults, 12 technicians across 5
districts, 7 suppliers, 35 spare parts, 8 repair requests, 6 quotations and 18
reviews — all using realistic Sri Lankan market prices in LKR.

---

## 3. How the cost estimate works

The estimate is deliberately **transparent and reproducible** rather than a
black box, because the whole promise of FixMate is an honest price up front.

Each fault carries a base part cost and labour charge for a mid-tier handset.
Three factors scale it:

| Factor | Why | Range |
|--------|-----|-------|
| **Tier** | Flagship parts cost far more than budget parts | 0.72× – 1.85× |
| **Brand** | Reflects local spare-part supply, not build quality | 0.90× – 1.35× |
| **Age** | New handsets carry a premium while parts are scarce | 0.92× – 1.12× |

Labour tracks handset complexity but much less steeply (45% of the part factor).
The result is shown as a **band**, never a single figure, with a confidence
label and the disclaimer required by the concept document:

> *This is an estimated price. The final price may change after technician inspection.*

See `server/lib/estimate.mjs` — the Kotlin version in `android-app/` uses the
identical formula, so both builds quote the same price.

---

## 4. Project structure

```
FixMate/
├── index.html                 Web app entry
├── package.json               Scripts and front-end dependencies
├── vite.config.ts             Dev server + /api proxy to :5174
├── server.env                 API configuration (copy of server.env.example)
│
├── server/                    API server — no npm dependencies
│   ├── index.mjs              All routes
│   ├── seed.mjs               Builds the demo database
│   ├── schema.sql             PostgreSQL schema for production
│   ├── data/
│   │   ├── catalog.mjs        Brands, models, faults, service areas
│   │   └── people.mjs         Technicians, suppliers, parts, reviews
│   └── lib/
│       ├── auth.mjs           scrypt passwords, HS256 tokens
│       ├── estimate.mjs       Cost-estimation engine
│       ├── geo.mjs            Distance and ranking
│       ├── http.mjs           Router, JSON, CORS, static files
│       └── store.mjs          JSON-file storage layer
│
├── server-data/               Created at runtime (git-ignored)
│   ├── db.json                The database
│   └── uploads/               Photos attached to repair requests
│
├── src/                       React front end
│   ├── App.tsx                Routes
│   ├── index.css              Design system — all brand tokens live here
│   ├── context/AppContext.tsx Session, catalogue, location, saved items
│   ├── lib/api.ts             API client
│   ├── components/            Layout, UI kit, icons, map
│   ├── pages/                 One folder per area of the app
│   ├── types/                 Shared TypeScript types
│   └── utils/                 Formatting and async helpers
│
└── android-app/               Native Android build (Kotlin + Jetpack Compose)
```

---

## 5. Design system

The brand palette from section 7 of the concept document is defined once, as
CSS custom properties at the top of `src/index.css`:

| Token | Hex | Used for |
|-------|-----|----------|
| `--ink` | `#1B2430` | Primary text, dark panels, primary buttons |
| `--copper` | `#C1743C` | Accent, primary actions, active states |
| `--teal` | `#2B6E68` | Success, verified badges, links |
| `--amber` | `#D98E2B` | Ratings, warnings |
| `--red` | `#BD4438` | Alerts, destructive actions |
| `--paper` | `#EFF2EF` | Page background |

Change a value there and it propagates everywhere. The layout is responsive
down to phone width, with the five-item bottom navigation bar (Home, Repairs,
Parts, Technicians, Profile) appearing below 860px exactly as specified.

---

## 6. API reference

All routes are under `/api`. Authenticated routes expect
`Authorization: Bearer <token>`.

### Auth
| Method | Route | Notes |
|--------|-------|-------|
| `POST` | `/auth/register` | Creates a customer, technician or supplier |
| `POST` | `/auth/login` | Returns a token and the user |
| `GET` | `/auth/me` | Current user |
| `PATCH` | `/auth/me` | Update name, phone, area or password |

### Catalogue and estimate
| Method | Route | Notes |
|--------|-------|-------|
| `GET` | `/catalog` | Brands, models, faults, areas, categories |
| `POST` | `/estimate` | `{ problemId, modelId }` → estimate + suggested technicians and parts |

### Technicians
| Method | Route | Notes |
|--------|-------|-------|
| `GET` | `/technicians` | Filter by `category`, `q`, `minRating`, `maxPrice`, `maxDistance`, `available`, `verified`; sort by `distance`, `rating`, `price`, `experience` |
| `GET` | `/technicians/:id` | Profile, reviews and rating breakdown |
| `PATCH` | `/technicians/:id` | Technician edits their own profile; admin sets `verified` |
| `POST` | `/technicians/:id/reviews` | Customer posts a 4-dimension review |

### Parts and suppliers
| Method | Route | Notes |
|--------|-------|-------|
| `GET` | `/parts` | Filter by `category`, `modelId`, `quality`, `inStock`, `maxPrice` |
| `GET` | `/parts/:id` | Part, supplier and alternatives |
| `GET` | `/suppliers` | All suppliers with part counts |
| `GET`/`POST`/`PATCH`/`DELETE` | `/supplier/parts` | Supplier manages their own stock |

### Requests, quotations, chat
| Method | Route | Notes |
|--------|-------|-------|
| `GET`/`POST` | `/requests` | Role-scoped list; create a repair request |
| `GET`/`PATCH` | `/requests/:id` | Detail with quotations; update status |
| `POST` | `/requests/:id/quotations` | Technician quotes (one per request) |
| `PATCH` | `/quotations/:id` | `accept`, `decline` or `withdraw` |
| `GET` | `/technician/leads` | Open requests ranked by skill match and distance |
| `GET` | `/technician/summary` | Stats, jobs, quotations, reviews |
| `GET`/`POST` | `/messages`, `/messages/threads`, `/messages/:threadId` | In-app chat |
| `GET`/`POST` | `/notifications`, `/favorites`, `/uploads` | Bell, saved items, photo upload |

### Admin
`GET /admin/overview`, `GET /admin/users`, `PATCH /admin/users/:id`,
`GET /admin/reviews`, `PATCH /admin/reviews/:id`,
`GET /admin/reports`, `PATCH /admin/reports/:id`

---

## 7. Moving to PostgreSQL

The default storage driver keeps everything in one JSON file so the project
runs with nothing to install. For a real deployment:

```bash
createdb fixmate
psql fixmate -f server/schema.sql
```

Then set `DB_DRIVER=postgres` and `DATABASE_URL` in `server.env`. The schema
mirrors the JSON structure one-to-one, including indexes on the columns the
app filters by (`technicians.categories` GIN, `parts.compatible_models` GIN,
`requests.status`).

---

## 8. Security notes

- Passwords are hashed with **scrypt** and a per-user salt; they are never
  stored or logged in plain text.
- Sessions use **HS256 JSON Web Tokens** signed with a secret that is generated
  on first boot and kept in `server-data/jwt.secret` (git-ignored).
- Every write route checks both authentication *and* ownership — a technician
  cannot edit another technician's profile, a supplier cannot touch another
  supplier's stock, and only an admin can grant the verified badge.
- Uploads are restricted to PNG, JPEG, WebP, GIF and MP4 under 8 MB.
- This is a final-year project demo. Before any real deployment add rate
  limiting, HTTPS, email verification and a proper secrets manager.

---

## 9. The Android build

`android-app/` holds the original native version — Kotlin, Jetpack Compose with
Material 3, Navigation Compose and ViewModel + StateFlow, package
`com.example.fixmate`. Open that folder in Android Studio and run it.

It implements the same modules against local mock data, and shares the exact
cost-estimation formula with the server, so both quote identical prices.

---

## 10. Future roadmap

From section 10 of the concept document, in the order they would be built:

1. **Online payments** — commission per completed repair, held in escrow until
   the customer confirms the work.
2. **Formal technician verification** — document upload, NIC check and workshop
   visit, replacing the current admin toggle.
3. **In-app spare-part ordering** — the parts finder already has stock and
   supplier data; this adds a cart and delivery.
4. **Appointment booking** — technicians publish slots instead of free text.
5. **AI fault diagnosis** — the photo and video that customers already attach to
   a request become the input to an image model that suggests the fault.
