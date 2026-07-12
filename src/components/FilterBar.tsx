import { DEFAULT_FILTERS, type Filters } from '../hooks/useFilteredEntries';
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
const GAMES: GameId[] = ['za', 'sv', 'swsh', 'bdsp', 'pla', 'lgpe', 'go'];
const DEX_TYPES: DexType[] = ['living', 'shiny'];
const FORM_CATEGORIES = Object.keys(FORM_CATEGORY_LABELS) as Exclude<FormCategory, 'base'>[];
const DLC_OPTIONS: { value: Filters['dlc']; label: string; title: string }[] = [
  { value: 'all', label: 'Any', title: 'No DLC filter' },
  {
    value: 'without',
    label: 'No DLC',
    title: 'Only Pokémon obtainable without paid DLC (within a selected game, if any)',
  },
  {
    value: 'only',
    label: 'DLC only',
    title: 'Only Pokémon that require paid DLC to obtain (within a selected game, if any)',
  },
];

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
  resultCount: number;
}

const sameSet = <T,>(a: Set<T>, b: Set<T>) => a.size === b.size && [...a].every((v) => b.has(v));

export function FilterBar({ filters, onChange, resultCount }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });

  const toggleInSet = <T,>(current: Set<T>, value: T): Set<T> => {
    const next = new Set(current);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  // dexType is a view, not a filter — resetting keeps it.
  const isDefault =
    filters.search === '' &&
    filters.status === 'all' &&
    filters.generations.size === 0 &&
    filters.types.size === 0 &&
    filters.games.size === 0 &&
    filters.dlc === 'all' &&
    sameSet(filters.formCategories, DEFAULT_FILTERS.formCategories);

  const taxonomyActive = filters.generations.size + filters.types.size;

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
        {!isDefault && (
          <button
            className="reset-filters"
            onClick={() => set({ ...DEFAULT_FILTERS, dexType: filters.dexType })}
          >
            Reset filters
          </button>
        )}
      </div>
      <div className="filter-row chips" aria-label="Obtainable in games">
        <span className="chip-row-label">Games:</span>
        {GAMES.map((g) => (
          <button
            key={g}
            className={`chip ${filters.games.has(g) ? 'chip-on' : ''}`}
            aria-pressed={filters.games.has(g)}
            onClick={() => set({ games: toggleInSet(filters.games, g) })}
          >
            {GAME_LABELS[g]}
          </button>
        ))}
        <span className="chip-row-label">DLC:</span>
        <span className="chip-group" role="group" aria-label="DLC availability">
          {DLC_OPTIONS.map((o) => (
            <button
              key={o.value}
              className={`chip ${filters.dlc === o.value ? 'chip-on' : ''}`}
              aria-pressed={filters.dlc === o.value}
              title={o.title}
              onClick={() => set({ dlc: o.value })}
            >
              {o.label}
            </button>
          ))}
        </span>
        <span className="chip-row-label">Forms:</span>
        {FORM_CATEGORIES.map((c) => (
          <button
            key={c}
            className={`chip ${filters.formCategories.has(c) ? 'chip-on' : ''}`}
            aria-pressed={filters.formCategories.has(c)}
            onClick={() => set({ formCategories: toggleInSet(filters.formCategories, c) })}
          >
            {FORM_CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <details className="filter-more">
        <summary>
          Generation &amp; type
          {taxonomyActive > 0 && <span className="filter-more-count">{taxonomyActive} active</span>}
        </summary>
        <div className="filter-row chips">
          <span className="chip-row-label">Gen:</span>
          {GENERATIONS.map((gen) => (
            <button
              key={gen}
              className={`chip ${filters.generations.has(gen) ? 'chip-on' : ''}`}
              aria-pressed={filters.generations.has(gen)}
              onClick={() => set({ generations: toggleInSet(filters.generations, gen) })}
            >
              Gen {gen}
            </button>
          ))}
        </div>
        <div className="filter-row chips">
          <span className="chip-row-label">Type:</span>
          {TYPES.map((t) => (
            <button
              key={t}
              className={`chip type-${t} ${filters.types.has(t) ? 'chip-on' : ''}`}
              aria-pressed={filters.types.has(t)}
              onClick={() => set({ types: toggleInSet(filters.types, t) })}
            >
              {t}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
