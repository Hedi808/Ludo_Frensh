import { defineConfig } from '@playwright/test';
const baseURL = 'http://127.0.0.1:4179';
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 55_000,
  expect: { timeout: 7000 },
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    channel: 'chromium',
    viewport: { width: 1440, height: 900 },
    locale: 'fr-FR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run start -- --port 4179',
    url: `${baseURL}/healthz`,
    env: { PUBLIC_ORIGIN: baseURL },
    reuseExistingServer: false,
    timeout: 25_000,
  },
});
