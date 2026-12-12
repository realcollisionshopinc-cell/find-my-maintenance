# Find My Maintenance

A free car maintenance app that works as a website and as an icon on your phone. It has no accounts and no server, and it works offline after the first visit. Cars and service logs stay on the phone. A backup button saves them to a file.

## What's in the folder

| File | What it is |
|---|---|
| `index.html` | The page |
| `css/app.css` | The "Warm Graphite" look, light and dark |
| `js/i18n.js` | Every word in English and Spanish |
| `js/core.js` | Schedule math, the free data sources and the mileage estimate |
| `js/app.js` | The screens and buttons |
| `data/schedules.json` | **The interval table**: the one file to edit when you want to change or add a schedule |
| `sw.js` | Offline support. Change `VERSION` each time you publish new files |
| `manifest.webmanifest`, `icons/` | App name and icon for the Home Screen |

## Free data sources (tested live on 2026-12-10)

Each phone calls these directly. Nothing goes through a server of yours.

- **NHTSA vPIC**: decodes a VIN into year, make, model, engine and fuel type. Free, no key.
- **NHTSA recalls API**: open safety recalls by make, model and year. Free, no key. When a model has no recalls it answers with an error code and an empty list; the app treats that as "no recalls".
- **fueleconomy.gov**: the year, make, model and engine drop-downs, plus fuel type and MPG. Free, no key.
- **Service schedules**: there is no free official API for these. They are researched by hand into `data/schedules.json`, with the source link and date on every item.
- **Odometer photo reading**: Tesseract.js, which runs on the phone. The first photo downloads about 5 MB from the free jsDelivr CDN.
- **"Add from my manual" PDF reading**: pdf.js, also on the phone and also from jsDelivr.

## Hosting for free

The app is plain static files, so any free static host works. Two good options (free-plan limits as I understand them; check their pricing pages before you rely on them):

- **Cloudflare Pages** (recommended): no credit card needed. Bandwidth and requests are unlimited on the free plan. The limits are 500 deploys a month, 20,000 files per site and 25 MB per file. This app uses about 15 files and under 200 KB, so heavy use won't run it out.
- **GitHub Pages**: also free. The limits are a 1 GB site and a soft limit of 100 GB of traffic a month. At about 200 KB per first visit that's roughly 500,000 first visits a month, and after the first visit the app loads from the phone's cache. Going over gets you a polite email from GitHub, not a bill.

Where things could run out:

- **NHTSA and fueleconomy.gov** publish no usage limits, but they could slow down very heavy traffic. Each phone counts separately, so many users don't share one limit. If a source is down, the app says so and keeps using the last saved data (drop-down lists and recalls are cached).
- **jsDelivr** (for the photo reader and the PDF reader) is free with no published limit for normal use.

Nothing here can charge you money. No accounts, no database, no paid notification service.

## Phone notifications: the honest version

- On iPhone (iOS 16.4 or newer), web apps can show notifications only after you add them to the Home Screen. Even then, this free app has no server, so it can only notify you when you open it.
- For reminders while the app is closed, **Alerts → "Add reminders to my calendar"** saves a calendar file. Your iPhone Calendar then reminds you, for free, 2 weeks before each service.
- Alerts, the bell badge and the red banner inside the app always work.
- Reading miles straight from the car (an OBD Bluetooth plug) can't work on iPhone in a web app. It's an optional later upgrade for Android only.

## Data safety on iPhone

Safari may delete website data after a few weeks of not using the site. Adding the app to the Home Screen protects it. So does using **Settings → Save a backup file** now and then (on iPhone that opens the Share sheet, then choose "Save to Files").

## Changing a schedule

Open `data/schedules.json`:

The app picks a schedule in this order: **this exact car** (`researched`) → **the carmaker's general schedule** (`brands`) → **typical** (`typical`).

- `researched`: schedules for exact cars, taken from the carmaker's own documents. Each one has a `match` (make, `model` or `models`, years, optional engine size and fuel), a `manualUrl`, a `sourceTitle` and a `checkedOn` date. Its items come either as a full `items` list, or as `"base": "<template>"` plus changes.
- `templates`: shared starting points (toyota, toyota-hybrid, subaru, nissan, hyundai, mazda, ford, gm, jeep, tesla). A template starts from the typical items for the car's fuel, then applies `drop` (ids to remove), `set` (new intervals for an id) and `add` (new items; `like` copies the words of a typical item, `awd: true` skips it on 2WD cars). Anything a template does not set stays labeled "Typical, not from the manual".
- `brands`: used when the exact car is not listed. Each one has `makes`, optional `fuels` and a `base` template, and shows as "Carmaker's general schedule (similar cars)". `typicalOnly: true` (Honda) means no official numbers exist to copy: typical items plus the brand's note.
- `typical`: the last fallback. Every item in it shows as "Typical, not from the manual".
- Item fields: `miles`/`months` (whichever comes first), optional `firstMiles`/`firstMonths`, `severeMiles`/`severeMonths`, `severeOnly`, `action` (`replace` or `inspect`).

Checked so far (2026-12-11), all from the carmakers' own guides or manuals:
- **Toyota:** Camry, Camry Hybrid (through 2026), Corolla, Corolla Cross, RAV4, RAV4 Hybrid (incl. 2026 Hybrid and Plug-in Hybrid), Highlander and Grand Highlander 2.4T (through 2026), Highlander Hybrid 2026, Tacoma (incl. 2024-2026 gas 2.4T and hybrid), 4Runner (incl. 2025-2026 gas and hybrid), Tundra (incl. 2026 gas and hybrid), Corolla (through 2026), Corolla Cross (incl. 2026 gas and hybrid), Sienna (through 2026), Prius.
- **Nissan:** Rogue, Altima, Sentra, Pathfinder, Frontier, Kicks, Murano, Versa (year by year, through 2026).
- **Hyundai / Kia:** Elantra, Tucson, Sonata, Sportage.
- **Lexus:** RX 350 (2023-2026). **Tesla:** Model Y, Model 3.
- **Others:** Mazda CX-5, CX-90, Subaru (all 2022 models), Ford F-150, Chevrolet Silverado / GMC Sierra, Jeep Wrangler.
- **Carmaker general schedules:** Toyota, Toyota hybrids, Lexus, Nissan, Hyundai/Kia/Genesis, Mazda, Subaru, Ford/Lincoln, GM (Chevrolet, GMC, Buick, Cadillac), Stellantis (Ram, Jeep, Dodge, Chrysler), Volkswagen, Tesla. Honda and Acura stay typical on purpose: their Maintenance Minder decides.

When two entries fit a car, the more specific one wins (Corolla Cross over Corolla, a single model over a group).

Inside the app you can also edit any interval (it then shows "Edited by me") or use **Add from my manual**. You upload the PDF or take photos of the schedule pages, and the app reads them on the phone and updates the matching items by itself, with Undo. As a safety check, a number far from the current one (under half or over 2.5 times) is skipped. **Check or fix the details** shows every row so you can correct it by hand.

## Running it on your computer

Any static file server works. For example, if you have Python installed:

```
python -m http.server 8123
```

Then open http://localhost:8123.
