import { memo, useState } from 'react';
import { serebiiUrl, spriteUrl } from '../sprites';
import { useProgressStore } from '../store/progressStore';
import { GAME_LABELS, type DexEntry, type DexType } from '../types';

const TOGGLES: { dex: DexType; icon: string; title: string }[] = [
  { dex: 'living', icon: '▣', title: 'Living Dex (owned in HOME)' },
  { dex: 'shiny', icon: '★', title: 'Shiny' },
];

export const PokemonCard = memo(function PokemonCard({ entry }: { entry: DexEntry }) {
  const flags = useProgressStore((s) => s.entries[entry.key]);
  const toggle = useProgressStore((s) => s.toggle);
  const [spriteFailed, setSpriteFailed] = useState(false);
  const shiny = flags?.shiny === true;

  return (
    <div className={`card ${flags?.living ? 'card-owned' : ''}`} data-key={entry.key}>
      <a
        className="card-link"
        href={serebiiUrl(entry.name)}
        target="_blank"
        rel="noopener noreferrer"
        title={`Open ${entry.name} on Serebii`}
      >
        <div className="card-sprite">
          {spriteFailed ? (
            <span className="sprite-fallback" aria-hidden>
              ?
            </span>
          ) : (
            <img
              src={spriteUrl(entry.key, shiny)}
              alt={`${entry.name}${entry.formName ? ` (${entry.formName})` : ''}`}
              loading="lazy"
              width={96}
              height={96}
              onError={() => setSpriteFailed(true)}
            />
          )}
        </div>
        <div className="card-number">#{String(entry.speciesId).padStart(4, '0')}</div>
        <div className="card-name">{entry.name}</div>
        {entry.formName && <div className="card-form">{entry.formName}</div>}
      </a>
      <div className="card-types">
        {entry.types.map((t) => (
          <span key={t} className={`type-badge type-${t}`}>
            {t}
          </span>
        ))}
      </div>
      <div className="card-toggles">
        {TOGGLES.map(({ dex, icon, title }) => (
          <button
            key={dex}
            className={`toggle toggle-${dex} ${flags?.[dex] ? 'toggle-on' : ''}`}
            title={title}
            aria-pressed={flags?.[dex] === true}
            aria-label={`${title}: ${entry.name}${entry.formName ? ` ${entry.formName}` : ''}`}
            onClick={() => toggle(entry.key, dex)}
          >
            {icon}
          </button>
        ))}
      </div>
      <div className="card-games" title="Obtainable in (approximate)">
        {entry.games.map((g) => (
          <span key={g} className={`game-chip game-${g}`} title={GAME_LABELS[g]}>
            {g.toUpperCase()}
          </span>
        ))}
      </div>
    </div>
  );
});
