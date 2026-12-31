import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173/leituras/',
    trace: 'on-first-retry',
  },
  webServer: {
    command:
      'VITE_ENABLE_SW=false VITE_E2E=true npm run build && npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173/leituras/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
  {
    name: 'chromium',
    use: { ...devices['iPhone 13'] },
    testMatch: /.*\.spec\.ts/,
    testIgnore: /pwa-update\.spec\.ts/,
  },
  {
    name: 'webkit',
    use: { ...devices['iPhone 13'] },
    testMatch: /(app|insights-editing)\.spec\.ts/,
  },
  {
    name: 'pwa-update',
    use: {
      ...devices['iPhone 13'],
      serviceWorkers: 'allow',
    },
    testMatch: /pwa-update\.spec\.ts/,
    timeout: 360_000,
    dependencies: ['chromium', 'webkit'],
  },
  ],
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: process.env.CI ? 0.14 : 0.03,
    },
  },
  snapshotPathTemplate: '{testDir}/{testFileDir}/{testFileName}-snapshots/{arg}{ext}',
})