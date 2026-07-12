/**
 * Generates src/data/pokedex.json from @pkmn/dex (Pokémon Showdown data)
 * plus the curated override files in scripts/overrides/.
 *
 * Run with: npm run generate-data
 *
 * Availability semantics are approximate ("can be obtained in / transferred
 * from this game era") — see README for caveats and how to correct entries
 * via availability-overrides.json.
 */
import { Dex } from '@pkmn/dex';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

type GameId = 'za' | 'sv' | 'swsh' | 'bdsp' | 'pla' | 'lgpe' | 'go';

const GAME_ORDER: GameId[] = ['za', 'sv', 'swsh', 'bdsp', 'pla', 'lgpe', 'go'];
type FormCategory = 'base' | 'regional' | 'form' | 'gender' | 'cosmetic';
type DlcPack =
  | 'Isle of Armor'
  | 'Crown Tundra'
  | 'Teal Mask'
  | 'Indigo Disk'
  | 'Mega Dimension';

interface DexEntry {
  key: string;
  speciesId: number;
  name: string;
  formName: string | null;
  generation: number;
  types: string[];
  games: GameId[];
  dlc?: Partial<Record<GameId, DlcPack>>;
  formCategory: FormCategory;
}

const here = dirname(fileURLToPath(import.meta.url));
const overridesDir = join(here, 'overrides');
const readJson = (file: string) => JSON.parse(readFileSync(join(overridesDir, file), 'utf8'));

const formRules = readJson('form-rules.json') as {
  blockKeys: string[];
  allowRequiredItemKeys: string[];
  genderKeys: string[];
  cosmeticPrefixes: string[];
  cosmeticKeys: string[];
};
const hisuiSpecies = new Set<number>(readJson('hisui-dex.json').species);
const zaSpecies = new Set<number>(readJson('za-dex.json').species);
const goUnreleased = new Set<number>(readJson('go-unreleased.json').species);
const availabilityOverrides = readJson('availability-overrides.json').overrides as Record<
  string,
  { add?: GameId[]; remove?: GameId[] }
>;
// Per-entry DLC availability: game id -> DLC pack that is the only in-game source.
const dlcAvailability = readJson('dlc-availability.json').overrides as Record<
  string,
  Partial<Record<GameId, DlcPack>>
>;

/**
 * Records the DLC packs for an entry and guarantees each DLC game is present in
 * `games` (a Mega Dimension–only species has no other route to its `za` flag).
 * Returns the `dlc` map to attach, or undefined when nothing applies.
 */
const applyDlc = (key: string, games: Set<GameId>): DexEntry['dlc'] => {
  const marks = dlcAvailability[key];
  if (!marks) return undefined;
  const dlc: Partial<Record<GameId, DlcPack>> = {};
  for (const [game, pack] of Object.entries(marks) as [GameId, DlcPack][]) {
    games.add(game);
    dlc[game] = pack;
  }
  return dlc;
};

const MAX_SPECIES = 1025;
const toId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Showdown sprite id: base species id, plus "-formeid" for non-base forms. */
const entryKey = (baseSpecies: string, forme: string) =>
  forme ? `${toId(baseSpecies)}-${toId(forme)}` : toId(baseSpecies);

const g9 = Dex.forGen(9);
const g8 = Dex.forGen(8);

const blockKeys = new Set(formRules.blockKeys);
const allowRequiredItem = new Set(formRules.allowRequiredItemKeys);
const genderKeys = new Set(formRules.genderKeys);
const cosmeticKeys = new Set(formRules.cosmeticKeys);

const categorize = (key: string, forme: string): FormCategory => {
  if (!forme) return 'base';
  if (genderKeys.has(key)) return 'gender';
  // Explicit cosmetic keys win over the regional prefix — "pikachu-alola" is the
  // Alola Cap event Pikachu, not a regional form.
  if (cosmeticKeys.has(key) || formRules.cosmeticPrefixes.some((p) => key.startsWith(p))) {
    return 'cosmetic';
  }
  if (/^(Alola|Galar|Hisui|Paldea)/.test(forme)) return 'regional';
  return 'form';
};

const KANTO_MAX = 151;

// Generation of the SPECIES (National Dex ranges), used for display grouping so
// regional forms sit beside their species. Showdown's per-form gen (s.gen) is
// still used internally for availability rules.
const GEN_BOUNDS = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
const speciesGen = (num: number) => GEN_BOUNDS.findIndex((max) => num <= max) + 1;

const speciesWithHisuianForm = new Set(
  g9.species.all().filter((s) => s.forme === 'Hisui').map((s) => s.num)
);

const entries: DexEntry[] = [];
const skipped: string[] = [];

for (const s of g9.species.all()) {
  if (s.num < 1 || s.num > MAX_SPECIES) continue; // CAP / custom
  if (s.isNonstandard && !['Past', 'LGPE', 'Gigantamax'].includes(s.isNonstandard)) continue;
  const key = entryKey(s.baseSpecies, s.forme);
  if (blockKeys.has(key)) continue;
  if (s.isMega || s.isPrimal) continue;
  if (/Gmax|Totem/i.test(s.forme)) continue;
  if (s.battleOnly) continue;
  if (s.isNonstandard === 'Gigantamax') continue;
  if (s.requiredItems?.length && !allowRequiredItem.has(key)) {
    skipped.push(`${key} (requiredItem)`);
    continue;
  }

  const formCategory = categorize(key, s.forme);
  const isHisuian = s.forme === 'Hisui';
  // "pikachu-alola" is the Alola Cap event Pikachu, not the regional form.
  const isAlolan = s.forme === 'Alola' && formCategory !== 'cosmetic';
  const isBase = !s.forme;

  const games = new Set<GameId>();

  const in9 = g9.species.get(s.name);
  if (in9?.exists && !in9.isNonstandard) games.add('sv');
  const in8 = g8.species.get(s.name);
  if (in8?.exists && !in8.isNonstandard) games.add('swsh');
  if (s.num <= 493 && s.gen <= 4) games.add('bdsp');
  // A Hisui-dex species is catchable in PLA as its Hisuian form when it has one,
  // otherwise as its base form. Other formes (event caps, Therians, Rotom
  // appliances, …) are NOT obtainable there — the ones that are (White-Striped
  // Basculin, Origin trio, …) get explicit entries in availability-overrides.json.
  if (hisuiSpecies.has(s.num) && (isHisuian || (isBase && !speciesWithHisuianForm.has(s.num)))) {
    games.add('pla');
  }
  // Legends: Z-A rosters base formes (both genders); other formes obtainable
  // there (Eternal Flower Floette, Zygarde 10%, …) come from overrides.
  if (zaSpecies.has(s.num) && (isBase || formCategory === 'gender')) games.add('za');
  if (s.num <= KANTO_MAX && (isBase || isAlolan)) games.add('lgpe');
  if (!goUnreleased.has(s.num)) games.add('go');

  // Regional forms only exist in games of/after their region (plus GO/HOME).
  if (isAlolan) {
    games.delete('bdsp');
    games.delete('pla');
  }
  if (s.forme === 'Galar' || s.forme?.startsWith('Galar')) {
    games.delete('bdsp');
    games.delete('pla');
    games.delete('lgpe');
  }
  if (isHisuian) {
    games.delete('bdsp');
    games.delete('lgpe');
  }
  if (s.forme?.startsWith('Paldea')) {
    games.delete('bdsp');
    games.delete('pla');
    games.delete('lgpe');
    games.delete('swsh');
  }

  const ov = availabilityOverrides[key];
  for (const g of ov?.add ?? []) games.add(g);
  for (const g of ov?.remove ?? []) games.delete(g);

  const dlc = applyDlc(key, games);

  entries.push({
    key,
    speciesId: s.num,
    name: s.baseSpecies,
    formName: s.forme || null,
    generation: speciesGen(s.num),
    types: s.types.map((t) => t.toLowerCase()),
    games: GAME_ORDER.filter((g) => games.has(g)),
    ...(dlc ? { dlc } : {}),
    formCategory,
  });
}

// Purely-visual formes Showdown stores only in `cosmeticFormes` (Unown letters,
// Sawsbuck seasons, Flabébé/Floette/Florges colours, Furfrou trims, Alcremie
// Salted Cream). Some of these ALSO appear in species.all() (Deerling, Vivillon,
// Minior, …) — those were already emitted above and are deduped here. All are
// visible, persistent forms in HOME. They inherit availability from their base
// forme, then apply their own overrides.
{
  const emitted = new Set(entries.map((e) => e.key));
  const baseByNum = new Map(entries.filter((e) => !e.formName).map((e) => [e.speciesId, e]));
  for (const s of g9.species.all()) {
    if (s.num < 1 || s.num > MAX_SPECIES || s.forme || !s.cosmeticFormes?.length) continue;
    const base = baseByNum.get(s.num);
    if (!base) continue; // base species itself excluded
    for (const cosmetic of s.cosmeticFormes) {
      const forme = cosmetic.startsWith(`${s.baseSpecies}-`)
        ? cosmetic.slice(s.baseSpecies.length + 1)
        : cosmetic;
      const cKey = entryKey(s.baseSpecies, forme);
      if (emitted.has(cKey) || blockKeys.has(cKey)) continue;
      emitted.add(cKey);
      const games = new Set(base.games);
      const ov = availabilityOverrides[cKey];
      for (const g of ov?.add ?? []) games.add(g);
      for (const g of ov?.remove ?? []) games.delete(g);
      entries.push({
        ...base,
        key: cKey,
        formName: forme,
        games: GAME_ORDER.filter((g) => games.has(g)),
        dlc: undefined, // set uniformly for all cosmetics in the post-pass below
        formCategory: 'cosmetic',
      });
    }
  }
}

// Cosmetic formes are the same Pokémon as their base species, so they share its
// Z-A availability and DLC gating — but Showdown-native cosmetics (Gourgeist
// sizes, Minior colours, event-Cap Pikachus, …) were emitted in the main loop
// with their own game set and never picked those up. Propagate from the base
// forme here so every cosmetic is consistent. Event-Cap Pikachus are the lone
// exception: the organizer confirms they are not in the Z-A Pokédex.
{
  const baseByNum = new Map(entries.filter((e) => !e.formName).map((e) => [e.speciesId, e]));
  const isEventCapPikachu = (e: DexEntry) => e.speciesId === 25 && e.formCategory === 'cosmetic';
  for (const e of entries) {
    if (e.formCategory !== 'cosmetic') continue;
    const base = baseByNum.get(e.speciesId);
    if (!base) continue;
    const games = new Set(e.games);
    if (base.games.includes('za') && !isEventCapPikachu(e)) games.add('za');
    const dlc: Partial<Record<GameId, DlcPack>> = { ...base.dlc };
    for (const g of Object.keys(dlc) as GameId[]) if (!games.has(g)) delete dlc[g];
    e.games = GAME_ORDER.filter((g) => games.has(g));
    e.dlc = Object.keys(dlc).length ? dlc : undefined;
  }
}

entries.sort((a, b) => a.speciesId - b.speciesId || (a.formName ? 1 : 0) - (b.formName ? 1 : 0) || a.key.localeCompare(b.key));

// ---- Assertions ----
const fail = (msg: string) => {
  console.error(`ASSERTION FAILED: ${msg}`);
  process.exitCode = 1;
};

const keys = new Set<string>();
for (const e of entries) {
  if (keys.has(e.key)) fail(`duplicate key ${e.key}`);
  keys.add(e.key);
}

const speciesSeen = new Set(entries.map((e) => e.speciesId));
for (let i = 1; i <= MAX_SPECIES; i++) {
  if (!speciesSeen.has(i)) fail(`missing species #${i}`);
}

const byKey = new Map(entries.map((e) => [e.key, e]));
const expect = (key: string, check: (e: DexEntry) => boolean, desc: string) => {
  const e = byKey.get(key);
  if (!e) return fail(`spot-check: ${key} missing from dataset`);
  if (!check(e)) fail(`spot-check: ${key} — expected ${desc}, got ${JSON.stringify(e)}`);
};

expect('raichu-alola', (e) => e.generation === 1 && e.formCategory === 'regional' && !e.games.includes('bdsp') && !e.games.includes('pla') && e.games.includes('lgpe'), 'species-gen 1 regional, no bdsp/pla, lgpe yes');
expect('pikachu-alola', (e) => e.formCategory === 'cosmetic' && !e.games.includes('lgpe') && !e.games.includes('pla'), 'Alola Cap is cosmetic, not in LGPE/PLA');
expect('pikachu-original', (e) => !e.games.includes('pla'), 'event caps not catchable in PLA');
expect('rotom-wash', (e) => !e.games.includes('pla') && e.games.includes('bdsp'), 'appliance formes not in PLA');
expect('landorus-therian', (e) => !e.games.includes('pla') && e.games.includes('swsh'), 'Therian not in PLA (no Reveal Glass)');
expect('basculin', (e) => !e.games.includes('pla'), 'Red-Striped not in PLA');
expect('basculin-whitestriped', (e) => e.games.includes('pla'), 'White-Striped in PLA');
expect('basculegion-f', (e) => e.games.includes('pla'), 'female Basculegion obtainable in PLA');
expect('togekiss', (e) => e.games.includes('pla'), 'Togepi line is in the Hisui dex');
expect('phione', (e) => e.games.includes('bdsp'), 'Phione breedable in BDSP like Manaphy');
expect('unown-question', (e) => e.formCategory === 'cosmetic' && e.games.includes('pla') && e.games.includes('bdsp'), 'all 28 Unown in PLA/BDSP');
expect('sawsbuck-winter', (e) => e.formCategory === 'cosmetic', 'Sawsbuck seasons included like Deerling');
expect('flabebe-blue', (e) => e.formCategory === 'cosmetic', 'Flabébé colours included');
expect('furfrou-star', (e) => e.formCategory === 'cosmetic', 'Furfrou trims included');
expect('alcremie-saltedcream', (e) => e.formCategory === 'cosmetic', 'all Alcremie creams included');
expect('chikorita', (e) => e.games.includes('za'), 'Z-A starter');
expect('floette-eternal', (e) => e.formCategory === 'form' && e.games.includes('za') && !e.games.includes('go') && !e.games.includes('sv'), 'Eternal Flower obtainable in Z-A only');
expect('zygarde-10', (e) => e.games.includes('za'), 'Zygarde 10% in Z-A');
expect('meowstic-f', (e) => e.games.includes('za'), 'gender formes share Z-A availability');
expect('gourgeist-super', (e) => e.games.includes('za'), 'Pumpkaboo/Gourgeist sizes in Z-A');
expect('flabebe-blue', (e) => e.games.includes('za'), 'cosmetic formes inherit Z-A from base');
expect('raichu-alola', (e) => e.games.includes('za') && !e.dlc?.za, 'Alolan Raichu is in the base Lumiose dex');
expect('zoroark-hisui', (e) => e.games.includes('pla') && !e.games.includes('bdsp'), 'pla yes, bdsp no');
expect('zoroark', (e) => !e.games.includes('pla') && e.games.includes('sv'), 'no pla, sv yes');
expect('kingambit', (e) => e.games.includes('sv') && !e.games.includes('swsh'), 'sv only');
expect('chandelure', (e) => e.games.includes('sv') && e.games.includes('swsh') && !e.games.includes('bdsp'), 'sv+swsh, not bdsp (gen 5)');
expect('pikachu', (e) => e.games.includes('lgpe') && e.games.includes('bdsp') && e.games.includes('pla'), 'lgpe+bdsp+pla');
expect('meltan', (e) => e.games.includes('go') && e.games.includes('lgpe'), 'go+lgpe');
expect('giratina-origin', (e) => e.games.includes('pla') && e.formCategory === 'form', 'pla, form');
expect('zygarde-10', (e) => e.formCategory === 'form', 'included as form');
expect('vivillon-fancy', (e) => e.formCategory === 'cosmetic', 'cosmetic');
expect('meowstic-f', (e) => e.formCategory === 'gender', 'gender');
expect('wormadam-sandy', (e) => e.formCategory === 'form', 'form (distinct typing)');
for (const gone of ['shaymin-sky', 'ogerpon-wellspring', 'kyurem-black', 'pichu-spikyeared', 'hoopa-unbound']) {
  if (byKey.has(gone)) fail(`${gone} should be excluded (cannot exist in HOME)`);
}

// ---- DLC availability (from Austin John Plays' Home Living Dex Organizer 1.4) ----
// Every DLC mark must reference a game the entry is actually obtainable in.
for (const e of entries) {
  for (const g of Object.keys(e.dlc ?? {}) as GameId[]) {
    if (!e.games.includes(g)) fail(`${e.key}: dlc[${g}] not in games ${JSON.stringify(e.games)}`);
  }
}
const dlcPack = (e: DexEntry | undefined, g: GameId) => e?.dlc?.[g];
expect('bulbasaur', (e) => dlcPack(e, 'sv') === 'Indigo Disk', 'Bulbasaur SV only via Indigo Disk');
expect('charmander', (e) => dlcPack(e, 'sv') === 'Indigo Disk' && !e.dlc?.swsh, 'Charmander SV via Indigo Disk, base SwSh');
expect('tauros', (e) => dlcPack(e, 'swsh') === 'Isle of Armor', 'Kantonian Tauros SwSh only via Isle of Armor');
expect('dratini', (e) => dlcPack(e, 'swsh') === 'Crown Tundra', 'Dratini SwSh only via Crown Tundra');
expect('ekans', (e) => dlcPack(e, 'sv') === 'Teal Mask', 'Ekans SV only via Teal Mask');
expect('porygon', (e) => dlcPack(e, 'swsh') === 'Isle of Armor' && dlcPack(e, 'sv') === 'Indigo Disk' && dlcPack(e, 'za') === 'Mega Dimension', 'Porygon gated in all three DLC dexes');
expect('treecko', (e) => e.games.includes('za') && dlcPack(e, 'za') === 'Mega Dimension', 'Hoenn starters are Z-A Mega Dimension DLC');
expect('annihilape', (e) => e.games.includes('za') && dlcPack(e, 'za') === 'Mega Dimension', 'Annihilape is Z-A Mega Dimension DLC');
expect('ursaluna-bloodmoon', (e) => dlcPack(e, 'sv') === 'Teal Mask', 'Bloodmoon Ursaluna is Teal Mask DLC');
expect('basculin-whitestriped', (e) => dlcPack(e, 'sv') === 'Teal Mask', 'White-Striped Basculin SV via Teal Mask');
expect('meowstic', (e) => e.games.includes('za') && !e.dlc?.za && dlcPack(e, 'sv') === 'Indigo Disk', 'Meowstic: base Z-A, Indigo Disk SV');
expect('gimmighoul-roaming', (e) => e.formCategory === 'cosmetic' && dlcPack(e, 'za') === 'Mega Dimension', 'cosmetic formes inherit DLC marks from base');
expect('indeedee-f', (e) => e.games.includes('za') && dlcPack(e, 'za') === 'Mega Dimension', 'gender formes inherit Mega Dimension DLC');
// Z-A roster reconciliation: these are absent from the organizer's PLZA dex.
for (const gone of ['caterpie', 'metapod', 'butterfree', 'magnemite', 'magneton', 'magnezone', 'mewtwo']) {
  expect(gone, (e) => !e.games.includes('za'), 'not in the Z-A Pokédex per the organizer');
}
expect('xerneas', (e) => e.games.includes('za') && !e.dlc?.za, 'Xerneas is in the base Lumiose dex');
expect('yveltal', (e) => e.games.includes('za') && !e.dlc?.za, 'Yveltal is in the base Lumiose dex');

const zeroGames = entries.filter((e) => e.games.length === 0);
const catCount: Record<string, number> = {};
for (const e of entries) catCount[e.formCategory] = (catCount[e.formCategory] ?? 0) + 1;
console.log(`Entries: ${entries.length}`);
console.log(`By category: ${JSON.stringify(catCount)}`);
console.log(`'form' entries: ${entries.filter((e) => e.formCategory === 'form').map((e) => e.key).join(', ')}`);
console.log(`Species covered: ${speciesSeen.size}/${MAX_SPECIES}`);
const zaCount = entries.filter((e) => e.games.includes('za')).length;
const dlcByGame: Record<string, number> = {};
for (const e of entries) for (const g of Object.keys(e.dlc ?? {})) dlcByGame[g] = (dlcByGame[g] ?? 0) + 1;
console.log(`Legends: Z-A entries: ${zaCount}`);
console.log(`DLC-gated chips by game: ${JSON.stringify(dlcByGame)} (${entries.filter((e) => e.dlc).length} entries)`);
console.log(`Skipped (requiredItem heuristic): ${skipped.length}`);
if (skipped.length) console.log('  ' + skipped.join('\n  '));
console.log(`Entries with zero games (review manually): ${zeroGames.length}`);
if (zeroGames.length) console.log('  ' + zeroGames.map((e) => e.key).join('\n  '));

const outPath = join(here, '..', 'src', 'data', 'pokedex.json');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({ schemaVersion: 1, entries }, null, 1) + '\n');
console.log(`Wrote ${outPath}`);
