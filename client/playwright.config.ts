import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const port = Number(process.env.LISTY_E2E_PORT ?? 4175);
const baseURL = `http://127.0.0.1:${port}`;
const testDir = defineBddConfig({
  features: 'e2e/features/**/*.feature',
  steps: 'e2e/**/*.steps.ts',
});

export default defineConfig({
  testDir,
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `../bin/listy -addr 127.0.0.1:${port} -assets dist`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
  },
});
