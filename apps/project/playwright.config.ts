import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;
const isCI = Boolean(process.env.CI);
const enableVisual = process.env.PLAYWRIGHT_VISUAL === '1';
const enableCrossBrowser = process.env.PLAYWRIGHT_CROSS_BROWSER === '1';

const projects = [
  {
    name: 'desktop-chromium',
    testIgnore: [/visual\.spec\.ts/],
    use: {
      ...devices['Desktop Chrome'],
      viewport: { width: 1280, height: 800 },
    },
  },
  {
    name: 'mobile-chromium',
    testMatch: /responsive\.spec\.ts/,
    use: {
      ...devices['Pixel 5'],
      viewport: { width: 390, height: 844 },
    },
  },
  ...(enableVisual
    ? [
        {
          name: 'visual-chromium',
          testMatch: /visual\.spec\.ts/,
          use: {
            ...devices['Desktop Chrome'],
            viewport: { width: 1280, height: 800 },
            reducedMotion: 'reduce' as const,
          },
        },
      ]
    : []),
  ...(enableCrossBrowser
    ? [
        {
          name: 'desktop-webkit',
          testIgnore: [/visual\.spec\.ts/, /accessibility\.spec\.ts/],
          use: {
            ...devices['Desktop Safari'],
            viewport: { width: 1280, height: 800 },
          },
        },
        {
          name: 'desktop-firefox',
          testIgnore: [/visual\.spec\.ts/, /accessibility\.spec\.ts/],
          use: {
            ...devices['Desktop Firefox'],
            viewport: { width: 1280, height: 800 },
          },
        },
      ]
    : []),
];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      maxDiffPixelRatio: 0.02,
    },
  },
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects,
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: isCI
          ? 'pnpm start:standalone'
          : `pnpm exec next dev --turbopack -H 127.0.0.1 -p ${port}`,
        url: `${baseURL}/api/health`,
        env: {
          PORT: String(port),
          HOSTNAME: '127.0.0.1',
        },
        reuseExistingServer: !isCI,
        timeout: 120_000,
      },
});
