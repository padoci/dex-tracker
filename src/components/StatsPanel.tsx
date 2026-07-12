import type { Stats } from '../hooks/useStats';
import { DEX_TYPE_LABELS, type DexType } from '../types';
import { ProgressBar } from './ProgressBar';

export function StatsPanel({ stats, dexType }: { stats: Stats; dexType: DexType }) {
  const { byGeneration } = stats.perDex[dexType];
  const gens = [...byGeneration.entries()].sort((a, b) => a[0] - b[0]);
  return (
    <details className="stats-panel">
      <summary>{DEX_TYPE_LABELS[dexType]} Dex progress by generation</summary>
      <div className="stats-grid">
        {gens.map(([gen, tally]) => (
          <ProgressBar key={gen} label={`Gen ${gen}`} tally={tally} />
        ))}
      </div>
    </details>
  );
}
