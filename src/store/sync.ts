import { useEffect, useSyncExternalStore } from 'react';
import type { ProgressEntries } from '../types';
import { useProgressStore } from './progressStore';

const CODE_KEY = 'dex-tracker:sync-code';
const CODE_RE = /^[A-Za-z0-9_-]{22,64}$/;
const BASE = (import.meta.env.VITE_SYNC_URL ?? '').replace(/\/$/, '');

export const syncAvailable = BASE !== '';

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'error';
interface SyncState {
  code: string | null;
  status: SyncStatus;
  lastSynced: number | null;
  error: string | null;
}

function readCode(): string | null {
  try {
    const c = localStorage.getItem(CODE_KEY);
    return c && CODE_RE.test(c) ? c : null;
  } catch {
    return null;
  }
}

let state: SyncState = { code: readCode(), status: 'idle', lastSynced: null, error: null };
if (!state.code) state.status = 'off';
const listeners = new Set<() => void>();
function setState(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}

export function mergeEntries(a: ProgressEntries, b: ProgressEntries): ProgressEntries {
  const out: ProgressEntries = {};
  for (const src of [a, b]) {
    for (const [key, flags] of Object.entries(src)) out[key] = { ...out[key], ...flags };
  }
  return out;
}

function sameEntries(a: ProgressEntries, b: ProgressEntries): boolean {
  const ak = Object.keys(a);
  if (ak.length !== Object.keys(b).length) return false;
  return ak.every((k) => !!b[k] && !!a[k].living === !!b[k].living && !!a[k].shiny === !!b[k].shiny);
}

let inFlight = false;
let dirty = false;

/** Pushes local progress to the server and adopts the merged result. */
export async function syncNow(): Promise<void> {
  const code = state.code;
  if (!syncAvailable || !code) return;
  if (inFlight) {
    dirty = true;
    return;
  }
  inFlight = true;
  setState({ status: 'syncing', error: null });
  try {
    const sent = useProgressStore.getState().entries;
    const res = await fetch(`${BASE}/sync/${code}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries: sent }),
    });
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    const { entries: remote } = (await res.json()) as { entries: ProgressEntries };
    // Merge against the *current* local state so edits made mid-request aren't lost.
    const merged = mergeEntries(useProgressStore.getState().entries, remote);
    if (!sameEntries(merged, useProgressStore.getState().entries)) {
      useProgressStore.getState().replaceAll(merged);
    }
    setState({ status: 'idle', lastSynced: Date.now() });
  } catch (err) {
    setState({ status: 'error', error: err instanceof Error ? err.message : 'Sync failed' });
  } finally {
    inFlight = false;
    if (dirty) {
      dirty = false;
      void syncNow();
    }
  }
}

export function generateCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isValidCode(code: string): boolean {
  return CODE_RE.test(code);
}

export function enableSync(code: string): void {
  try {
    localStorage.setItem(CODE_KEY, code);
  } catch {
    /* storage blocked: sync works for this session only */
  }
  setState({ code, status: 'idle', error: null });
  void syncNow();
}

export function disableSync(): void {
  try {
    localStorage.removeItem(CODE_KEY);
  } catch {
    /* ignore */
  }
  setState({ code: null, status: 'off', lastSynced: null, error: null });
}

/** Mount once: syncs on load, on tab focus, and (debounced) after each local change. */
export function useAutoSync(): void {
  useEffect(() => {
    if (!syncAvailable) return;
    void syncNow();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useProgressStore.subscribe((s, prev) => {
      if (s.entries === prev.entries || !state.code) return;
      clearTimeout(timer);
      timer = setTimeout(() => void syncNow(), 1500);
    });
    const onVisible = () => {
      if (document.visibilityState === 'visible') void syncNow();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsub();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
