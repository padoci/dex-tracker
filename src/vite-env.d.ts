/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the sync Worker, e.g. https://dex-tracker-sync.<acct>.workers.dev. Sync UI is hidden when unset. */
  readonly VITE_SYNC_URL?: string;
}
