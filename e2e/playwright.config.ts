import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;

// E2E tests run against the real app: backend (Express + PostgreSQL with seed data)
// on port 3000 and the frontend (Vite, proxies /api to the backend) on port 5173.
export default defineConfig({
  testDir: './tests',
  // Tests share one database, so they run one after another.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: CI,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'results.json' }],
  ],
  use: {
    baseURL: 'http://localhost:5173',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    locale: 'sl-SI',
    timezoneId: 'Europe/Ljubljana',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {}),
      },
    },
  ],
  webServer: [
    {
      command: 'npm run start',
      cwd: '../backend',
      url: 'http://localhost:3000/health',
      reuseExistingServer: !CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      cwd: '../frontend',
      url: 'http://localhost:5173',
      reuseExistingServer: !CI,
      timeout: 120_000,
    },
  ],
});
