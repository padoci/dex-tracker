# HOME Dex Tracker

A static web app for tracking Pokémon HOME dex completion — **Living Dex** (one of every
form) and **Shiny Dex** — across all 1025 species and every form that can exist in HOME
(1235 entries: regionals, distinct forms, gender differences, and cosmetic variants
including all 28 Unown, Vivillon patterns, Flabébé-line colours, Furfrou trims, and
Alcremie creams — Alcremie sweet decorations are not tracked separately).

## Features

- ✅ Two independent toggles per Pokémon/form: living, shiny
- 🧬 Form-category filter (Regional / Forms / Gender / Cosmetic) — cosmetic variants
  (Vivillon patterns, Minior colours, …) are hidden by default; forms that cannot be
  deposited in HOME (Shaymin-Sky, fusions, mask forms) are excluded entirely
- 🔗 Click a Pokémon to open its Serebii page
- 🔎 Filter by generation, type, completion status (per dex type), obtainable game, and name/number search
- 🎮 Game availability chips per entry (Legends: Z-A, Scarlet/Violet, Sword/Shield, BDSP, Legends: Arceus, Let's Go, GO) for planning catching sessions
- 📊 Progress bars overall and per generation
- 💾 Progress lives in your browser's localStorage, with JSON export/import backup
- 🚫 No backend, no account — deployable as plain static files (GitHub Pages workflow included)

## Usage

```sh
npm install
npm run dev        # local dev server
npm run build      # type-check + production build to dist/
npm test           # Playwright smoke tests against a preview build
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
- `scripts/overrides/za-dex.json` — Legends: Z-A (Lumiose City) roster
- `scripts/overrides/go-unreleased.json` — species not yet released in Pokémon GO
- `scripts/overrides/availability-overrides.json` — last-pass per-entry corrections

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
- The Legends: Z-A roster (`za-dex.json`) is best-effort curation — the Kalos natives,
  starter trios, and Mega-capable families are reliable; verify the long tail against a
  full Lumiose Pokédex listing and correct with one-line edits. Eternal Flower Floette
  (obtainable in Z-A) is tracked as a form.
- Pokémon GO availability is coarse (events/regionals rotate); edit
  `go-unreleased.json` as releases catch up.
- Corrections are one-line edits to `availability-overrides.json` followed by
  `npm run generate-data`.
