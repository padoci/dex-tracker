export type GameId = 'za' | 'sv' | 'swsh' | 'bdsp' | 'pla' | 'lgpe' | 'go';
export type DexType = 'living' | 'shiny';
export type FormCategory = 'base' | 'regional' | 'form' | 'gender' | 'cosmetic';

export const GAME_LABELS: Record<GameId, string> = {
  za: 'Legends: Z-A',
  sv: 'Scarlet/Violet',
  swsh: 'Sword/Shield',
  bdsp: 'BDSP',
  pla: 'Legends: Arceus',
  lgpe: "Let's Go",
  go: 'GO',
};

export const DEX_TYPE_LABELS: Record<DexType, string> = {
  living: 'Living',
  shiny: 'Shiny',
};

/** Paid expansions whose Pokédex is the only in-game source for some species. */
export type DlcPack =
  | 'Isle of Armor'
  | 'Crown Tundra'
  | 'Teal Mask'
  | 'Indigo Disk'
  | 'Mega Dimension';

/** Which game each DLC pack belongs to, for labelling. */
export const DLC_GAME: Record<DlcPack, GameId> = {
  'Isle of Armor': 'swsh',
  'Crown Tundra': 'swsh',
  'Teal Mask': 'sv',
  'Indigo Disk': 'sv',
  'Mega Dimension': 'za',
};

/**
 * How much of the dex to track. Each scope is a superset of the previous one:
 * the classic 1025 species, plus regional formes, or every HOME forme.
 */
export type Scope = 'living' | 'regional' | 'forms';

export const SCOPE_LABELS: Record<Scope, string> = {
  living: 'Living Dex (1025)',
  regional: 'Living + Regional',
  forms: 'All Forms',
};

/** Which form categories each scope includes. */
export const SCOPE_CATEGORIES: Record<Scope, ReadonlySet<FormCategory>> = {
  living: new Set(['base']),
  regional: new Set(['base', 'regional']),
  forms: new Set(['base', 'regional', 'form', 'gender', 'cosmetic']),
};

export interface DexEntry {
  /** Stable unique key, also the Showdown sprite id (e.g. "raichu-alola"). */
  key: string;
  /** National Dex number. */
  speciesId: number;
  name: string;
  formName: string | null;
  /** Generation of the species (by National Dex number), so forms group beside their species. */
  generation: number;
  types: string[];
  /** Games this entry can be obtained in (approximate; see README). */
  games: GameId[];
  /**
   * For games where the species is obtainable in-game only through a paid
   * expansion, maps that game id to the DLC pack name. Always a subset of
   * `games`. Absent when no DLC gating applies.
   */
  dlc?: Partial<Record<GameId, DlcPack>>;
  formCategory: FormCategory;
}

export interface Dataset {
  schemaVersion: number;
  entries: DexEntry[];
}

export type ProgressEntries = Record<string, Partial<Record<DexType, true>>>;

export interface ExportFile {
  app: 'dex-tracker';
  version: 1;
  exportedAt: string;
  entries: ProgressEntries;
}
