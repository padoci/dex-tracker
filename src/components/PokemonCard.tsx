import { memo, useState } from 'react';
import { serebiiUrl, spriteUrl } from '../sprites';
import { useProgressStore } from '../store/progressStore';
import { GAME_LABELS, type DexEntry, type DexType } from '../types';

const TOGGLES: { dex: DexType; icon: string; title: string }[] = [
  { dex: 'living', icon: '▣', title: 'Living Dex (owned in HOME)' },
  { dex: 'shiny', icon: '★', title: 'Shiny' },
];

export const PokemonCard = memo(function PokemonCard({
  entry,
  dexType,
}: {
  entry: DexEntry;
  dexType: DexType;
}) {
  const flags = useProgressStore((s) => s.entries[entry.key]);
  const toggle = useProgressStore((s) => s.toggle);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  // Browsing the Shiny dex shows shiny artwork; done-state follows the active dex.
  // A fully-owned Pokémon (living + shiny) always shows off its shiny, in any view.
  const done = flags?.[dexType] === true;
  const showShiny = dexType === 'shiny' || (flags?.living === true && flags?.shiny === true);
  const src = spriteUrl(entry.key, showShiny);

  return (
    <div
      className={`card ${done ? 'card-owned' : ''} ${showShiny ? 'card-shiny-view' : ''}`}
      data-key={entry.key}
    >
      <a
        className="card-link"
        href={serebiiUrl(entry.name)}
        target="_blank"
        rel="noopener noreferrer"
        title={`Open ${entry.name} on Serebii`}
      >
        <div className="card-sprite">
          {failedSrc === src ? (
            <span className="sprite-fallback" aria-hidden>
              ?
            </span>
          ) : (
            <img
              src={src}
              alt={`${entry.name}${entry.formName ? ` (${entry.formName})` : ''}`}
              loading="lazy"
              decoding="async"
              width={96}
              height={96}
              onError={() => setFailedSrc(src)}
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
        {entry.games.map((g) => {
          const pack = entry.dlc?.[g];
          return (
            <span
              key={g}
              className={`game-chip game-${g}${pack ? ' game-chip-dlc' : ''}`}
              title={pack ? `${GAME_LABELS[g]} — ${pack} DLC only` : GAME_LABELS[g]}
              aria-label={
                pack
                  ? `${GAME_LABELS[g]}, obtainable only via ${pack} DLC`
                  : GAME_LABELS[g]
              }
            >
              {g.toUpperCase()}
              {pack && (
                <sup className="dlc-mark" aria-hidden>
                  +
                </sup>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
});
