import { useState } from 'react';
import {
  disableSync,
  enableSync,
  generateCode,
  isValidCode,
  syncAvailable,
  syncNow,
  useSyncState,
} from '../store/sync';

export function SyncControls() {
  const { code, status, lastSynced, error } = useSyncState();
  const [show, setShow] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (!syncAvailable) return null;

  if (!code) {
    return (
      <div className="sync">
        <button onClick={() => enableSync(generateCode())}>Enable sync</button>
        <button
          onClick={() => {
            const input = window.prompt('Paste your sync code from your other device:')?.trim();
            if (!input) return;
            if (!isValidCode(input)) setNote('That doesn’t look like a valid sync code.');
            else {
              setNote(null);
              enableSync(input);
            }
          }}
        >
          Use sync code
        </button>
        {note && <span className="sync-note">{note}</span>}
      </div>
    );
  }

  const label =
    status === 'syncing'
      ? 'Syncing…'
      : status === 'error'
        ? `Sync error: ${error}`
        : lastSynced
          ? `Synced ${new Date(lastSynced).toLocaleTimeString()}`
          : 'Sync on';

  return (
    <div className="sync">
      <span className="sync-note" role="status">
        {label}
      </span>
      <button onClick={() => void syncNow()}>Sync now</button>
      <button onClick={() => setShow((v) => !v)}>{show ? 'Hide code' : 'Show code'}</button>
      <button
        onClick={() => {
          if (window.confirm('Turn off sync on this device? Your local progress is kept.')) {
            disableSync();
          }
        }}
      >
        Turn off
      </button>
      {show && (
        <p className="sync-code">
          Enter this code on your other devices. Anyone with it can edit your progress, so keep it
          private.
          <br />
          <code>{code}</code>
        </p>
      )}
    </div>
  );
}
