import { useRef, useState } from 'react';
import type { Stats } from '../hooks/useStats';
import { DEX_TYPE_LABELS, type DexType } from '../types';
import { exportProgress, parseImport } from '../store/exportImport';
import { useProgressStore } from '../store/progressStore';
import { ProgressBar } from './ProgressBar';
import { SyncControls } from './SyncControls';

const DEX_TYPES: DexType[] = ['living', 'shiny'];

export function Header({ stats, validKeys }: { stats: Stats; validKeys: Set<string> }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const entries = useProgressStore((s) => s.entries);
  const replaceAll = useProgressStore((s) => s.replaceAll);

  const onImportFile = async (file: File) => {
    try {
      const { entries: imported, dropped } = parseImport(await file.text(), validKeys);
      const count = Object.keys(imported).length;
      if (
        !window.confirm(
          `Replace your current progress with this backup (${count} Pokémon marked)?` +
            (dropped.length ? `\n${dropped.length} unknown entries will be skipped.` : '')
        )
      ) {
        return;
      }
      replaceAll(imported);
      setMessage(`Imported ${count} entries${dropped.length ? `, skipped ${dropped.length} unknown` : ''}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  return (
    <header className="header">
      <div className="header-top">
        <h1>HOME Dex Tracker</h1>
        <div className="header-actions">
          <button onClick={() => exportProgress(entries)}>Export backup</button>
          <button onClick={() => fileInput.current?.click()}>Import backup</button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void onImportFile(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>
      <SyncControls />
      {message && (
        <p className="header-message" role="status">
          {message}
        </p>
      )}
      <div className="header-bars">
        {DEX_TYPES.map((dex) => (
          <ProgressBar key={dex} label={DEX_TYPE_LABELS[dex]} tally={stats.perDex[dex].overall} />
        ))}
      </div>
    </header>
  );
}
