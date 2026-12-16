import { defineConfig } from '@playwright/test';

const envPort = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  ?.env?.PLAYWRIGHT_PORT;
const port = Number(envPort || 4173);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  workers: 1,
  retries: 0,
  use: {
    baseURL,
    headless: true,
    viewport: { width: 1024, height: 640 },
    launchOptions: {
      args: ['--disable-gpu']
    }
  },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 20_000
  }
});
