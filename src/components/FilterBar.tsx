import type { Filters } from '../hooks/useFilteredEntries';
import {
  DEX_TYPE_LABELS,
  FORM_CATEGORY_LABELS,
  GAME_LABELS,
  type DexType,
  type FormCategory,
  type GameId,
} from '../types';

const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];
const GAMES: GameId[] = ['sv', 'swsh', 'bdsp', 'pla', 'lgpe', 'go'];
const DEX_TYPES: DexType[] = ['living', 'shiny'];
const FORM_CATEGORIES = Object.keys(FORM_CATEGORY_LABELS) as Exclude<FormCategory, 'base'>[];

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
        <span className="result-count">{resultCount} shown</span>
      </div>
      <div className="filter-row chips" aria-label="Obtainable in games">
        <span className="chip-row-label">Games:</span>
        {GAMES.map((g) => (
          <button
            key={g}
            className={`chip ${filters.games.has(g) ? 'chip-on' : ''}`}
            onClick={() => set({ games: toggleInSet(filters.games, g) })}
          >
            {GAME_LABELS[g]}
          </button>
        ))}
        <span className="chip-row-label">Forms:</span>
        {FORM_CATEGORIES.map((c) => (
          <button
            key={c}
            className={`chip ${filters.formCategories.has(c) ? 'chip-on' : ''}`}
            onClick={() => set({ formCategories: toggleInSet(filters.formCategories, c) })}
          >
            {FORM_CATEGORY_LABELS[c]}
          </button>
        ))}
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
