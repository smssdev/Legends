// [Sprint 30 G8] The critical path end to end in a real browser (Chromium, a phone's width, Arabic): sign-up, a league
// and its team, the lineup, a match, its report; and an accessibility check (axe) of the main screens. It starts the
// API (SQLite, the game's data imported) and the web, or uses them when already running (`composer dev`).
import { defineConfig, devices } from '@playwright/test'

// [X109] The API on another port when 8000 is taken on this computer (vite.config.ts reads the same variable).
const api = process.env.GLM_API_PORT || '8000'

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  // [Sprint 66 T5] One at a time: some journeys move the game's clock (clock:travel), which every test shares.
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    // [Sprint 48 L1] The game is played sideways: a phone turned on its side (upright, the rotate card covers it).
    ...devices['Pixel 7 landscape'],
    locale: 'ar',
    trace: 'retain-on-failure',
    // In the cloud sessions the preinstalled browser; in CI the one `npx playwright install chromium` fetches.
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  webServer: [
    {
      command: `php artisan serve --port=${api}`,
      cwd: process.env.GLM_BACKEND_DIR || '../backend',
      url: `http://localhost:${api}/api/v1/health`,
      reuseExistingServer: true,
      timeout: 120_000,
      // [Sprint 66 T5] Each journey signs up a coach: the sign-up limits raised for this server only.
      env: { AUTH_PER_MINUTE: '500', AUTH_IP_PER_MINUTE: '500' },
    },
    { command: 'npx vite --port 5173', url: 'http://localhost:5173', reuseExistingServer: true, timeout: 120_000 },
  ],
})
