import { defineConfig, devices } from '@playwright/test'

// Runs against the snapshot, so results never depend on the live index.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  use: { baseURL: 'http://localhost:3100' },
  webServer: { command: 'npm run build && npm run start -- -p 3100', url: 'http://localhost:3100', env: { SUBGRAPH_URL: '' }, reuseExistingServer: !process.env.CI, timeout: 180_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 780 }, hasTouch: true } },
  ],
})
