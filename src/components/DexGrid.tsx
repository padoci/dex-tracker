import { useMemo } from 'react';
import type { DexEntry } from '../types';
import { PokemonCard } from './PokemonCard';

export function DexGrid({ entries }: { entries: DexEntry[] }) {
  const byGeneration = useMemo(() => {
    const map = new Map<number, DexEntry[]>();
    for (const e of entries) {
      let list = map.get(e.generation);
      if (!list) map.set(e.generation, (list = []));
      list.push(e);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [entries]);

  if (entries.length === 0) {
    return <p className="empty">No Pokémon match the current filters.</p>;
  }

  return (
    <div className="dex-grid">
      {byGeneration.map(([gen, list]) => (
        <section key={gen} className="gen-section">
          <h2>
            Generation {gen} <span className="gen-count">({list.length})</span>
          </h2>
          <div className="card-grid">
            {list.map((e) => (
              <PokemonCard key={e.key} entry={e} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
