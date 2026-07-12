export type GameId = 'sv' | 'swsh' | 'bdsp' | 'pla' | 'lgpe' | 'go';
export type DexType = 'caught' | 'living' | 'shiny';

export const GAME_LABELS: Record<GameId, string> = {
  sv: 'Scarlet/Violet',
  swsh: 'Sword/Shield',
  bdsp: 'BDSP',
  pla: 'Legends: Arceus',
  lgpe: "Let's Go",
  go: 'GO',
};

export const DEX_TYPE_LABELS: Record<DexType, string> = {
  caught: 'Caught',
  living: 'Living',
  shiny: 'Shiny',
};

export interface DexEntry {
  /** Stable unique key, also the Showdown sprite id (e.g. "raichu-alola"). */
  key: string;
  /** National Dex number. */
  speciesId: number;
  name: string;
  formName: string | null;
  /** Generation the form was introduced in (Alolan forms = 7, Hisuian = 8, ...). */
  generation: number;
  types: string[];
  /** Games this entry can be obtained in (approximate; see README). */
  games: GameId[];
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
