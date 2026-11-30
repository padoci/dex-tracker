import { useMemo, useState } from 'react';
import pokedex from './data/pokedex.json';
import {
  defaultFilters,
  inScope,
  useFilteredEntries,
  type Filters,
} from './hooks/useFilteredEntries';
import { useStats } from './hooks/useStats';
import { useProgressStore } from './store/progressStore';
import { useAutoSync } from './store/sync';
import type { Dataset, DexEntry } from './types';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { DexGrid } from './components/DexGrid';
import { StatsPanel } from './components/StatsPanel';

const dataset = pokedex as Dataset;
const allEntries: DexEntry[] = dataset.entries;

export default function App() {
  useAutoSync();
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const progress = useProgressStore((s) => s.entries);
  const validKeys = useMemo(() => new Set(allEntries.map((e) => e.key)), []);

  const filtered = useFilteredEntries(allEntries, filters, progress);
  const statsEntries = useMemo(() => inScope(allEntries, filters.scope), [filters.scope]);
  const stats = useStats(statsEntries, progress);

  return (
    <div className="app">
      <Header stats={stats} validKeys={validKeys} />
      <StatsPanel stats={stats} dexType={filters.dexType} />
      <FilterBar filters={filters} onChange={setFilters} resultCount={filtered.length} />
      <DexGrid entries={filtered} dexType={filters.dexType} />
      <footer className="footer">
        <p>
          Game availability is approximate (dex membership ≈ obtainable); Pokémon GO data
          especially so. A game chip marked <span className="dlc-legend">SV<sup>+</sup></span>{' '}
          means that game reaches the Pokémon only through paid DLC (hover for the pack).
          Progress is stored in this browser — use Export backup regularly.
        </p>
      </footer>
    </div>
  );
}
