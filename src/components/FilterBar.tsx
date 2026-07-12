import type { Filters } from '../hooks/useFilteredEntries';
import { DEX_TYPE_LABELS, GAME_LABELS, type DexType, type GameId } from '../types';

const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];
const GAMES: GameId[] = ['sv', 'swsh', 'bdsp', 'pla', 'lgpe', 'go'];
const DEX_TYPES: DexType[] = ['caught', 'living', 'shiny'];

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
  resultCount: number;
}

export function FilterBar({ filters, onChange, resultCount }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });

  const toggleInSet = <T,>(current: Set<T>, value: T): Set<T> => {
    const next = new Set(current);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  return (
    <div className="filter-bar">
      <div className="filter-row">
        <input
          type="search"
          placeholder="Search name or dex number…"
          value={filters.search}
          onChange={(e) => set({ search: e.target.value })}
          aria-label="Search"
        />
        <select
          value={filters.dexType}
          onChange={(e) => set({ dexType: e.target.value as DexType })}
          aria-label="Dex type"
        >
          {DEX_TYPES.map((d) => (
            <option key={d} value={d}>
              {DEX_TYPE_LABELS[d]} Dex
            </option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => set({ status: e.target.value as Filters['status'] })}
          aria-label="Status"
        >
          <option value="all">All</option>
          <option value="caught">Done</option>
          <option value="missing">Missing</option>
        </select>
        <select
          value={filters.game ?? ''}
          onChange={(e) => set({ game: (e.target.value || null) as GameId | null })}
          aria-label="Obtainable in game"
        >
          <option value="">Any game</option>
          {GAMES.map((g) => (
            <option key={g} value={g}>
              {GAME_LABELS[g]}
            </option>
          ))}
        </select>
        <span className="result-count">{resultCount} shown</span>
      </div>
      <div className="filter-row chips">
        {GENERATIONS.map((gen) => (
          <button
            key={gen}
            className={`chip ${filters.generations.has(gen) ? 'chip-on' : ''}`}
            onClick={() => set({ generations: toggleInSet(filters.generations, gen) })}
          >
            Gen {gen}
          </button>
        ))}
      </div>
      <div className="filter-row chips">
        {TYPES.map((t) => (
          <button
            key={t}
            className={`chip type-${t} ${filters.types.has(t) ? 'chip-on' : ''}`}
            onClick={() => set({ types: toggleInSet(filters.types, t) })}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
