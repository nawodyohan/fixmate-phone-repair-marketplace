# FixMate — Mobile Repair & Technician Finder

Native Android app built from the FixMate concept document. Kotlin, Jetpack
Compose (Material 3), Navigation Compose, ViewModel + StateFlow, local mock
data — exactly the stack named in section 11 of the concept.

**Package:** `com.example.fixmate` · **Tagline:** "What's wrong with your phone?"

---

## Opening the project

1. Android Studio → **File ▸ Open** → select the `fixmate` folder (the one with
   `settings.gradle.kts`). Do not open the `app` folder on its own.
2. Let Gradle sync. It downloads the Android Gradle Plugin, Compose and the
   other dependencies on first sync, so the machine needs internet once.
3. Run the `app` configuration on an emulator or a device (Android 8.0 / API 26
   or newer).

From the command line instead: `gradlew.bat assembleDebug` on Windows, or
`./gradlew assembleDebug` on macOS/Linux.

### Requirements

| | |
|---|---|
| Android Studio | Ladybug (2024.2) or newer |
| JDK | 17 or newer (Android Studio ships one) |
| Gradle | 8.9 — fetched automatically by the wrapper |
| Android Gradle Plugin | 8.7.2 |
| Kotlin | 2.0.21 |
| compileSdk / targetSdk | 35 |
| minSdk | 26 (Android 8.0) |

**This project has never been compiled.** It was written in an environment with
no Android SDK and no access to Google's Maven repository, so a Gradle build was
impossible there. Every file passed static checks instead: brace balance, import
resolution, cross-file symbol reachability, and every call site validated
against the declared parameter names of the function it calls. That catches
missing imports, renamed parameters and typos, but not type inference. If the
first sync reports something, it will almost certainly be a small, local fix
rather than a structural one.

---

## Three interfaces in one app

The concept document describes a customer app, a technician dashboard and an
admin panel. All three are built, and the first screen lets you choose which to
open, since there is no real authentication in a demo build.

| Choose | What you get |
|---|---|
| **Customer** | Goes through a login screen (any credentials work) into the main app |
| **Technician** | Signs straight into the dashboard for *FixPoint Mobile Care* |
| **Admin** | Signs straight into the admin panel |

Sign out from any of them to return to the picker.

---

## What is implemented, by concept-document section

| Section | Feature | Where it lives |
|---|---|---|
| 6.1 | Location detection, nearby ranking, manual change | `ui/screens/profile/LocationPickerScreen`, location bar on Home |
| 6.2 | Diagnose flow: brand → model → problem → photos/notes | `ui/screens/diagnose/` (4 steps, 9 brands, 38 models, 15 faults) |
| 6.3 | Repair-cost estimation with part/labour split and a range | `domain/EstimateEngine.kt`, estimate screen |
| 6.4 | Spare-parts finder, all 12 categories, suppliers, stock | `ui/screens/parts/` |
| 6.5 | Technician finder: map view, list view, sort and filters | `ui/screens/technicians/` |
| 6.6 | 1–5 star rating plus the four sub-scores and a review | `ui/screens/requests/RateRepairScreen` |
| 6.7 | Repair requests and side-by-side quotation comparison | `ui/screens/requests/RequestDetailScreen` |
| 6.8 | In-app chat, call / WhatsApp / navigate, location share | `ui/screens/chat/` |
| 6.9 | User dashboard: requests, history, saved items, settings | `ui/screens/profile/` |
| 6.10 | Technician dashboard: leads, quotations, jobs, services, parts, ratings, earnings | `ui/screens/technician/` |
| 6.11 | Admin panel: users, technicians, verification, suppliers, catalogue, cost ranges, moderation, reports | `ui/screens/admin/` |
| 7 | Clean light theme, brand palette, five-tab bottom navigation | `ui/theme/`, `navigation/FixMateApp.kt` |
| 8 | Commission model surfaced in technician earnings and admin revenue | `TechEarningsScreen`, `AdminOverviewScreen` |

### The flow worth demonstrating first

Customer → *Diagnose my phone* → Samsung → Galaxy A34 → Display broken →
add a photo, write a note, set a budget → the estimate appears with the part
cost, labour, total band, repair time and the required disclaimer → *Send
repair request*. Then open **Repairs ▸ req-1001**, which already has three
quotations seeded: 11,800 (copy display), 16,500 (OEM grade A) and 21,500
(genuine service pack). They are tagged *Lowest price* and *Highest rated*, and
accepting one declines the rest and assigns that technician.

To see the other side of the same mechanism: sign out, open as **Technician**,
and the inbound request list shows leads that match that shop's repair
categories, with *Send a quotation* writing a real quotation back into the
customer's comparison screen.

---

## How the cost estimate works

A single figure would be a false promise, so the engine produces a band.
Each fault carries a base part cost and labour charge for a mid-tier handset,
which is then scaled:

```
part cost  = base × tier × brand × model-year
labour     = base × (1 + (combined factor − 1) × 0.45)
```

- **Tier** — budget 0.72, mid 1.0, flagship 1.85
- **Brand** — reflects local spare-part supply, not build quality: Apple 1.35,
  Google 1.20, Samsung 1.15, Huawei 1.10, Honor 0.95, Oppo/Vivo 0.92, Xiaomi 0.90
- **Model year** — a small premium while parts are still scarce

Labour scales far less steeply than parts, because a technician's time does not
rise with the price of the glass. An iPhone 13 battery lands at
LKR 12,000–18,750 and a Galaxy A34 display at LKR 13,600–19,650 — both in line
with the Colombo market, and both consistent with the seeded quotations.

Every estimate screen carries the disclaimer the concept document asks for:
*"This is an estimated price. The final price may change after technician
inspection."*

---

## Project layout

```
app/src/main/java/com/example/fixmate/
├── MainActivity.kt              single activity; everything above it is Compose
├── navigation/
│   ├── Routes.kt                route table and argument keys
│   └── FixMateApp.kt            role-based graphs + bottom navigation
├── domain/
│   ├── Models.kt                Technician, SparePart, Problem, Review, RepairRequest, Quotation…
│   ├── EstimateEngine.kt        module 6.3
│   └── Format.kt                LKR / distance / rating formatting
├── data/
│   ├── MockCatalog.kt           brands, models, the 15 faults, service areas
│   ├── MockPeople.kt            12 technicians, 7 suppliers, users, reviews, reports
│   ├── MockParts.kt             37 spare parts across all 12 categories
│   ├── MockRequests.kt          seeded requests, quotations, chat threads
│   └── AppStore.kt              in-memory store; every screen reads its StateFlows
├── ui/theme/                    brand palette, typography, shapes
├── ui/components/               cards, pills, stars, map placeholder, timeline, scaffolds
├── ui/vm/                       DiagnoseViewModel, BrowseViewModel
└── ui/screens/                  auth · home · diagnose · technicians · parts ·
                                 requests · chat · profile · technician · admin
```

`AppStore` is the seam for the future backend. Screens never mutate mock data
directly — they observe its `StateFlow`s and call its functions, so replacing
each function body with a REST or Firebase call leaves the UI untouched.

---

## Brand palette (section 7)

| Token | Hex | Used for |
|---|---|---|
| Ink | `#1B2430` | primary text, hero card, dark surfaces |
| Copper | `#C1743C` | accent, prices, primary buttons |
| Teal | `#2B6E68` | secondary, verified, available, success |
| Amber | `#D98E2B` | ratings, warnings, pending verification |
| Red | `#BD4438` | alerts, cancel, blocked, hidden reviews |
| Paper | `#EFF2EF` | background |

A dark scheme mirrors it for users with the system setting on; the light scheme
is the design target.

---

## Known limits of the demo build

These are deliberate, and each one is where the corresponding real integration
goes:

- **No backend.** All state is in memory and resets when the process dies.
  Nothing is persisted to disk or to a database.
- **Authentication is simulated.** Any credentials sign you in; the role picker
  stands in for real accounts.
- **Maps are a placeholder.** `MapPlaceholder` plots technicians by their real
  coordinates and behaves like a map (tap a pin, see the card), but the Google
  Maps SDK needs an API key, so it is not wired in. Swap this one composable.
- **Location is mock.** The permission is declared in the manifest but never
  requested; "use my current location" resets to the seeded home area.
- **Photo and video upload is counted, not stored.** The diagnose flow records
  how many files you attached, which is what the quotation screens display.
- **Call, WhatsApp and navigation buttons are inert.** In a live build these
  fire `Intent`s to the phone's own apps.
- **Chat is local.** Messages are stored in memory; nothing is sent, and the
  other side does not reply on its own.
- **Technician parts inventory** is scoped to one seeded supplier record rather
  than a per-technician stock table.

## Next steps toward the roadmap (section 10)

1. Replace the bodies of `AppStore`'s functions with a REST client or Firebase,
   keeping its `StateFlow` signatures.
2. Drop in the Google Maps SDK behind `MapPlaceholder`, with a key in
   `local.properties`.
3. Add a real photo picker and object storage, then pass URLs through
   `RepairRequest.attachmentCount`'s replacement field.
4. Wire `Intent`s for dial, WhatsApp and Maps navigation.
5. Add payments, appointment booking and the AI photo diagnosis described in the
   roadmap, in that order — each one is additive to the existing screens.
