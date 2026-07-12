import { useMemo } from 'react';
import type { DexEntry, DexType, FormCategory, GameId, ProgressEntries } from '../types';

export interface Filters {
  search: string;
  generations: Set<number>;
  types: Set<string>;
  /** Empty = any game; otherwise entry must be obtainable in AT LEAST ONE selected game. */
  games: Set<GameId>;
  /**
   * DLC availability lens, scoped to the selected games (or all games if none):
   * 'all' = no filter; 'without' = obtainable without any paid DLC;
   * 'only' = obtainable only through paid DLC.
   */
  dlc: 'all' | 'without' | 'only';
  /** Which non-base form categories are shown (base species are always shown). */
  formCategories: Set<Exclude<FormCategory, 'base'>>;
  dexType: DexType;
  status: 'all' | 'caught' | 'missing';
}

export const DEFAULT_FILTERS: Filters = {
  search: '',
  generations: new Set(),
  types: new Set(),
  games: new Set(),
  dlc: 'all',
  formCategories: new Set(['regional', 'form', 'gender']),
  dexType: 'living',
  status: 'all',
};

/** Entries in the currently-enabled form categories (base always included). */
export function inEnabledCategories(entries: DexEntry[], filters: Filters): DexEntry[] {
  return entries.filter(
    (e) =>
      e.formCategory === 'base' ||
      filters.formCategories.has(e.formCategory as Exclude<FormCategory, 'base'>)
  );
}

export function useFilteredEntries(
  entries: DexEntry[],
  filters: Filters,
  progress: ProgressEntries
): DexEntry[] {
  return useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    // "25", "#25" and "0025" all mean National Dex number 25.
    const numericSearch = /^#?\d+$/.test(search) ? String(Number(search.replace('#', ''))) : null;
    return inEnabledCategories(entries, filters).filter((e) => {
      if (search) {
        const label = `${e.name} ${e.formName ?? ''}`.toLowerCase();
        const matchesNumber = numericSearch !== null && String(e.speciesId) === numericSearch;
        if (!label.includes(search) && !matchesNumber) return false;
      }
      if (filters.generations.size > 0 && !filters.generations.has(e.generation)) return false;
      if (filters.types.size > 0 && !e.types.some((t) => filters.types.has(t))) return false;
      if (filters.games.size > 0 && !e.games.some((g) => filters.games.has(g))) return false;
      if (filters.dlc !== 'all') {
        // Scope to the games under consideration (the selected ones, or all).
        const relevant = e.games.filter((g) => filters.games.size === 0 || filters.games.has(g));
        const gated = (g: GameId) => e.dlc?.[g] !== undefined;
        const ok =
          filters.dlc === 'without'
            ? relevant.some((g) => !gated(g)) // reachable without paying for DLC
            : relevant.some((g) => gated(g)); // reachable via DLC
        if (!ok) return false;
      }
      if (filters.status !== 'all') {
        const done = progress[e.key]?.[filters.dexType] === true;
        if (filters.status === 'caught' && !done) return false;
        if (filters.status === 'missing' && done) return false;
      }
      return true;
    });
  }, [entries, filters, progress]);
}
