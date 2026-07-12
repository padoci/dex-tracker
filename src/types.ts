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

export const FORM_CATEGORY_LABELS: Record<Exclude<FormCategory, 'base'>, string> = {
  regional: 'Regional',
  form: 'Alternate',
  gender: 'Gender',
  cosmetic: 'Cosmetic',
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
