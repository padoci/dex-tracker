import type { DexType, ExportFile, ProgressEntries } from '../types';

const DEX_TYPES: DexType[] = ['caught', 'living', 'shiny'];

export function exportProgress(entries: ProgressEntries): void {
  const file: ExportFile = {
    app: 'dex-tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    entries,
  };
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dex-tracker-backup-${file.exportedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ImportResult {
  entries: ProgressEntries;
  dropped: string[];
}

/** Parses and validates an exported file. Throws with a readable message on bad input. */
export function parseImport(text: string, validKeys: Set<string>): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Not a valid JSON file.');
  }
  if (typeof raw !== 'object' || raw === null || (raw as ExportFile).app !== 'dex-tracker') {
    throw new Error('Not a dex-tracker backup file.');
  }
  const file = raw as ExportFile;
  if (file.version !== 1 || typeof file.entries !== 'object' || file.entries === null) {
    throw new Error(`Unsupported backup version: ${String(file.version)}`);
  }
  const entries: ProgressEntries = {};
  const dropped: string[] = [];
  for (const [key, flags] of Object.entries(file.entries)) {
    if (!validKeys.has(key) || typeof flags !== 'object' || flags === null) {
      dropped.push(key);
      continue;
    }
    const clean: Partial<Record<DexType, true>> = {};
    for (const dex of DEX_TYPES) {
      if (flags[dex] === true) clean[dex] = true;
    }
    if (Object.keys(clean).length > 0) entries[key] = clean;
  }
  return { entries, dropped };
}
