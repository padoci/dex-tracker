import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

// Prefer an explicitly-pinned Chromium (PLAYWRIGHT_CHROMIUM_PATH), then the
// pre-installed one in Claude's remote containers; otherwise fall back to
// Playwright's own managed browsers (`npx playwright install chromium`).
const chromiumPath =
  process.env.PLAYWRIGHT_CHROMIUM_PATH ??
  (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

export default defineConfig({
  testDir: 'tests',
  use: {
    baseURL: 'http://localhost:4173/dex-tracker/',
    ...(chromiumPath ? { launchOptions: { executablePath: chromiumPath } } : {}),
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/dex-tracker/',
    reuseExistingServer: !process.env.CI,
  },
});
