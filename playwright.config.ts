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
  webServer: [
    {
      command: 'npm run start -- --port 4179',
      url: `${baseURL}/healthz`,
      // This isolated loopback fixture also works from a shell configured for a
      // LAN TLS preview; certificate verification has its own two-transport check.
      env: { PUBLIC_ORIGIN: baseURL, LF_TLS_CERT: '', LF_TLS_KEY: '', LF_MOTION_REVIEW: '' },
      reuseExistingServer: false,
      timeout: 25_000,
    },
    {
      command: 'npm run start -- --port 4180',
      url: 'http://127.0.0.1:4180/healthz',
      env: {
        PUBLIC_ORIGIN: 'http://127.0.0.1:4180',
        LF_MOTION_REVIEW: '1',
        LF_TLS_CERT: '',
        LF_TLS_KEY: '',
      },
      reuseExistingServer: false,
      timeout: 25000,
    },
  ],
});
