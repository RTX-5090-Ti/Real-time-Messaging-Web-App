import { defineConfig, devices } from '@playwright/test';
const staging = process.env.E2E_TARGET === 'staging';
export default defineConfig({
  testDir: './tests', globalSetup: './tests/support/global-setup.js',
  fullyParallel: false, forbidOnly: !!process.env.CI, retries: 0, workers: 2,
  timeout: 90000, expect: { timeout: 15000 }, outputDir: 'test-results',
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: { baseURL: staging ? process.env.E2E_BASE_URL : 'http://localhost:4174',
    screenshot: 'only-on-failure', trace: 'retain-on-failure', video: 'retain-on-failure', colorScheme: 'light', actionTimeout: 15000 },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 13'] } },
  ],
});
