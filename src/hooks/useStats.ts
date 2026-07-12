import { useMemo } from 'react';
import type { DexEntry, DexType, ProgressEntries } from '../types';

export interface Tally {
  done: number;
  total: number;
}

export interface Stats {
  perDex: Record<DexType, { overall: Tally; byGeneration: Map<number, Tally> }>;
}

const DEX_TYPES: DexType[] = ['caught', 'living', 'shiny'];

/**
 * Caught/Shiny dex completion counts species (any one form registers the
 * species, matching HOME's dex); Living Dex counts every form entry.
 */
export function useStats(entries: DexEntry[], progress: ProgressEntries): Stats {
  return useMemo(() => {
    const perDex = {} as Stats['perDex'];
    for (const dex of DEX_TYPES) {
      const overall: Tally = { done: 0, total: 0 };
      const byGeneration = new Map<number, Tally>();
      const bump = (gen: number, done: boolean) => {
        overall.total++;
        if (done) overall.done++;
        let g = byGeneration.get(gen);
        if (!g) byGeneration.set(gen, (g = { done: 0, total: 0 }));
        g.total++;
        if (done) g.done++;
      };
      if (dex === 'living') {
        for (const e of entries) bump(e.generation, progress[e.key]?.living === true);
      } else {
        const speciesDone = new Map<number, { gen: number; done: boolean }>();
        for (const e of entries) {
          const done = progress[e.key]?.[dex] === true;
          const prev = speciesDone.get(e.speciesId);
          if (!prev) {
            speciesDone.set(e.speciesId, { gen: e.generation, done });
          } else {
            // Species generation = generation of its base form (lowest).
            prev.gen = Math.min(prev.gen, e.generation);
            prev.done = prev.done || done;
          }
        }
        for (const { gen, done } of speciesDone.values()) bump(gen, done);
      }
      perDex[dex] = { overall, byGeneration };
    }
    return { perDex };
  }, [entries, progress]);
}
