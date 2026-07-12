import type { Tally } from '../hooks/useStats';

export function ProgressBar({ label, tally }: { label: string; tally: Tally }) {
  const pct = tally.total === 0 ? 0 : Math.round((tally.done / tally.total) * 1000) / 10;
  return (
    <div className="progress" title={`${label}: ${tally.done}/${tally.total} (${pct}%)`}>
      <div className="progress-label">
        <span>{label}</span>
        <span>
          {tally.done}/{tally.total} · {pct}%
        </span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
