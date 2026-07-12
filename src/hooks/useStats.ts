import { useMemo } from 'react';
import type { DexEntry, DexType, ProgressEntries } from '../types';

export interface Tally {
  done: number;
  total: number;
}

export interface Stats {
  perDex: Record<DexType, { overall: Tally; byGeneration: Map<number, Tally> }>;
}

const DEX_TYPES: DexType[] = ['living', 'shiny'];

/**
 * Both dexes count per entry (every visible form). Pass the entries already
 * filtered to the enabled form categories so hidden categories don't inflate totals.
 */
export function useStats(entries: DexEntry[], progress: ProgressEntries): Stats {
  return useMemo(() => {
    const perDex = {} as Stats['perDex'];
    for (const dex of DEX_TYPES) {
      const overall: Tally = { done: 0, total: 0 };
      const byGeneration = new Map<number, Tally>();
      for (const e of entries) {
        const done = progress[e.key]?.[dex] === true;
        overall.total++;
        if (done) overall.done++;
        let g = byGeneration.get(e.generation);
        if (!g) byGeneration.set(e.generation, (g = { done: 0, total: 0 }));
        g.total++;
        if (done) g.done++;
      }
      perDex[dex] = { overall, byGeneration };
    }
    return { perDex };
  }, [entries, progress]);
}
