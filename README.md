# HOME Dex Tracker

A static web app for tracking Pokémon HOME **Living Dex** and **Shiny Dex** completion at
three scopes — the classic 1025 species, plus regional formes (1082), or every form that
can exist in HOME (1235 entries: regionals, distinct forms, the four notable gender
differences, and cosmetic variants including all 28 Unown, Vivillon patterns, Flabébé-line
colours, Furfrou trims, and Alcremie creams — Alcremie sweet decorations are not tracked
separately).

## Features

- ✅ Two independent toggles per Pokémon/form: living, shiny
- 📐 **Dex scope** selector — track the classic **Living Dex (1025)** species, **Living +
  Regional** (1082, adds Alolan/Galarian/Hisuian/Paldean formes), or **All Forms** (1235,
  every HOME-depositable forme: distinct forms, the four notable gender differences, and
  cosmetic variants including all 28 Unown, Vivillon patterns, Flabébé-line colours,
  Furfrou trims, and Alcremie creams). Forms that cannot be deposited in HOME (Shaymin-Sky,
  fusions, mask forms) are excluded entirely.
- ✨ **Shiny toggle** — flip any scope to its shiny version; a Pokémon you own both living
  *and* shiny always shows off its shiny sprite, in any view
- 🔗 Click a Pokémon to open its Serebii page
- 🔎 Filter by generation, type, completion status, obtainable game, DLC gating, and name/number search
- 🎮 Game availability chips per entry (Legends: Z-A, Scarlet/Violet, Sword/Shield, BDSP, Legends: Arceus, Let's Go, GO) for planning catching sessions
- 🧩 **DLC markers** — a game chip gets a small accent `+` (e.g. `SV⁺`) when the species is obtainable in that game *only* through a paid expansion (SwSh: Isle of Armor / Crown Tundra; SV: Teal Mask / Indigo Disk; Legends: Z-A: Mega Dimension), with the pack named on hover; a three-way DLC filter (**Any / No DLC / DLC only**, scoped to any selected games) covers both "what needs the DLC" and "what I can still get without it"
- 📊 Progress bars overall and per generation
- 💾 Progress lives in your browser's localStorage, with JSON export/import backup
- 🚫 No backend, no account — deployable as plain static files (GitHub Pages workflow included)

## Usage

```sh
npm install
npm run dev        # local dev server
npm run build      # type-check + production build to dist/
npm test           # builds, then runs Playwright smoke tests against the preview
```

To publish on GitHub Pages: enable Pages (source: GitHub Actions) in the repo settings;
the included workflow deploys on every push to `main`. The Vite `base` is `/dex-tracker/` —
change it in `vite.config.ts` if your repo is named differently.

**Back up your progress** with the Export button — localStorage is per-browser and can be
cleared by the browser.

## Data

`src/data/pokedex.json` is generated from
[`@pkmn/dex`](https://www.npmjs.com/package/@pkmn/dex) (Pokémon Showdown's data layer)
plus curated overrides. It is not committed — `npm run dev` and `npm run build`
regenerate it automatically, or run it directly:

```sh
npm run generate-data
```

- `scripts/overrides/form-rules.json` — which forms are included/excluded and how they
  are categorized (regional / form / gender / cosmetic); forms that cannot exist in
  HOME are excluded entirely
- `scripts/overrides/hisui-dex.json` — Legends: Arceus roster
- `scripts/overrides/za-dex.json` — base Legends: Z-A (Lumiose City) roster
- `scripts/overrides/go-unreleased.json` — species not yet released in Pokémon GO
- `scripts/overrides/availability-overrides.json` — last-pass per-entry corrections
- `scripts/overrides/dlc-availability.json` — per-entry DLC gating: which game each
  species is obtainable in *only* through a paid expansion, mapped to the pack name.
  generate-data adds the game to the entry (a Mega Dimension–only species has no
  other route to its `za` flag) and records it in the entry's `dlc` map; cosmetic
  formes inherit their base species' marks

The game rosters and DLC gating (Z-A base + Mega Dimension, SwSh/SV expansion dexes)
are reconciled against **Austin John Plays' Pokémon HOME Living Dex Organizer 1.4
(PLZA)**, whose per-species Pokédex columns tag each entry with the sub-dex it appears
in (base game vs. each DLC).

Sprites are hotlinked from Pokémon Showdown's HOME-style render set at runtime, with a
placeholder fallback when an image is unavailable.

### Availability caveats

"Obtainable in game X" is an approximation of *can be obtained in or transferred within
that game's era*:

- Scarlet/Violet and Sword/Shield flags come from Showdown legality data and include
  HOME-transferable species, not just wild encounters.
- Version exclusives within a pair (e.g. Scarlet vs Violet) are not distinguished.
- Legends: Arceus is granted only to base/Hisuian formes of Hisui-dex species; alternate
  formes that are genuinely catchable there (White-Striped Basculin, Origin trio, …) are
  listed explicitly in `availability-overrides.json`.
- The Legends: Z-A roster (`za-dex.json`) is the base Lumiose City Pokédex, reconciled
  against the organizer sheet; the Mega Dimension DLC roster lives in
  `dlc-availability.json` (each such species gets the `za` flag plus a `Mega Dimension`
  DLC mark). Eternal Flower Floette (base Lumiose dex) is tracked as a form; event-Cap
  Pikachus are cosmetic and excluded from Z-A.
- A `DLC` mark means *in-game obtainability* is gated behind an expansion. A species may
  still be HOME-transferable into the base game — the mark reflects "you need the DLC to
  catch it there", which is what matters for planning. Version exclusives within a DLC
  pair are not distinguished.
- Pokémon GO availability is coarse (events/regionals rotate); edit
  `go-unreleased.json` as releases catch up.
- Corrections are one-line edits to `availability-overrides.json` / `dlc-availability.json`
  followed by `npm run generate-data`.

## Cross-device sync (optional)

Progress is always saved in `localStorage`. To also sync between devices without any sign-in,
deploy the small Cloudflare Worker in `worker/` (KV storage, free tier, no inactivity pause):

```bash
cd worker && npm install
npx wrangler kv namespace create PROGRESS   # paste the printed id into wrangler.toml
npx wrangler deploy                         # prints https://dex-tracker-sync.<acct>.workers.dev
```

Then set a GitHub repo **variable** `SYNC_URL` to that URL (Settings → Secrets and variables →
Actions → Variables) and redeploy the site. For local dev, put `VITE_SYNC_URL=<url>` in `.env.local`.
Optionally set `ALLOWED_ORIGIN` in `worker/wrangler.toml` to your Pages origin.

In the app, click **Enable sync** on one device, then **Show code** and enter it via **Use sync code**
on the others. The code is the only credential — anyone holding it can edit your progress.
Devices merge by union, so un-marking a Pokémon on one device won't remove it on another.
