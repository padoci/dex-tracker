import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DexType, ProgressEntries } from '../types';

interface ProgressState {
  entries: ProgressEntries;
  toggle: (key: string, dex: DexType) => void;
  replaceAll: (entries: ProgressEntries) => void;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      entries: {},
      toggle: (key, dex) =>
        set((state) => {
          const current = { ...(state.entries[key] ?? {}) };
          if (current[dex]) {
            delete current[dex];
          } else {
            current[dex] = true;
          }
          const entries = { ...state.entries };
          if (Object.keys(current).length === 0) {
            delete entries[key];
          } else {
            entries[key] = current;
          }
          return { entries };
        }),
      replaceAll: (entries) => set({ entries }),
    }),
    { name: 'dex-tracker:progress', version: 1 }
  )
);
