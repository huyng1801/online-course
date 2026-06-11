import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3000';
const apiBaseURL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000/api/v1';
const reuseExistingServer = process.env.PLAYWRIGHT_REUSE_SERVER === 'true';

const webServer: PlaywrightTestConfig['webServer'] = process.env.PLAYWRIGHT_SKIP_WEBSERVER === 'true'
  ? undefined
  : [
      {
        command: 'npm --prefix ../backend run prisma:bootstrap && npm --prefix ../backend run start',
        url: 'http://127.0.0.1:4000/api/v1/courses?limit=1',
        reuseExistingServer,
        timeout: 120_000,
        env: {
          ...process.env,
          BACKEND_PORT: process.env.BACKEND_PORT ?? '4000',
          CORS_ORIGIN: process.env.CORS_ORIGIN ?? baseURL,
          FRONTEND_URL: process.env.FRONTEND_URL ?? baseURL,
          BLOCKCHAIN_ENABLED: process.env.BLOCKCHAIN_ENABLED ?? 'false',
          ZALOPAY_REDIRECT_URL: process.env.ZALOPAY_REDIRECT_URL ?? `${baseURL}/payments/zalopay-return`,
        },
      },
      {
        command: 'npm run start',
        url: baseURL,
        reuseExistingServer,
        timeout: 120_000,
        env: {
          ...process.env,
          FRONTEND_PORT: process.env.FRONTEND_PORT ?? '3000',
          NEXT_PUBLIC_API_BASE_URL: apiBaseURL,
          NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? apiBaseURL,
          NEXT_PUBLIC_E2E_FAKE_PAYMENTS: process.env.NEXT_PUBLIC_E2E_FAKE_PAYMENTS ?? 'true',
        },
      },
    ];

export default defineConfig({
  testDir: './e2e',
  testMatch: 'docs-screenshots.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'off',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  webServer,
  projects: [
    {
      name: 'docs-desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'docs-mobile',
      use: { ...devices['Pixel 7'] },
    },
  ],
});
