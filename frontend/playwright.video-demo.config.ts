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
        command: 'npm run dev',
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
  testMatch: 'demo-all-roles-video.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 15 * 60 * 1000,
  expect: {
    timeout: 15_000,
  },
  retries: 0,
  reporter: [['list']],
  outputDir: 'test-results/video-demo',
  use: {
    baseURL,
    trace: 'off',
    screenshot: 'off',
    video: 'on',
  },
  webServer,
  projects: [
    {
      name: 'video-demo',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
