import { useMemo } from 'react';
import type { DexEntry, DexType, GameId, ProgressEntries } from '../types';

export interface Filters {
  search: string;
  generations: Set<number>;
  types: Set<string>;
  game: GameId | null;
  dexType: DexType;
  status: 'all' | 'caught' | 'missing';
}

export const DEFAULT_FILTERS: Filters = {
  search: '',
  generations: new Set(),
  types: new Set(),
  game: null,
  dexType: 'caught',
  status: 'all',
};

export function useFilteredEntries(
  entries: DexEntry[],
  filters: Filters,
  progress: ProgressEntries
): DexEntry[] {
  return useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return entries.filter((e) => {
      if (search) {
        const label = `${e.name} ${e.formName ?? ''}`.toLowerCase();
        if (!label.includes(search) && String(e.speciesId) !== search) return false;
      }
      if (filters.generations.size > 0 && !filters.generations.has(e.generation)) return false;
      if (filters.types.size > 0 && !e.types.some((t) => filters.types.has(t))) return false;
      if (filters.game && !e.games.includes(filters.game)) return false;
      if (filters.status !== 'all') {
        const done = progress[e.key]?.[filters.dexType] === true;
        if (filters.status === 'caught' && !done) return false;
        if (filters.status === 'missing' && done) return false;
      }
      return true;
    });
  }, [entries, filters, progress]);
}
