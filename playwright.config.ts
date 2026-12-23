import { defineConfig, devices } from '@playwright/test';

// Tests run against `wrangler dev` serving the built dist/ plus the Worker,
// so they exercise the same routing as production (assets + /api/*).
// Set PLAYWRIGHT_BASE_URL to test a deployed URL (preview or production) instead.
const PORT = 8787;
const remoteBaseURL = process.env['PLAYWRIGHT_BASE_URL'];

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: remoteBaseURL ?? `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    // Sound goes to a silent output with its own clock, so audio tests don't depend on (or play from) the machine.
    launchOptions: { args: ['--disable-audio-output'] },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  ...(remoteBaseURL ? {} : { webServer: {
    // wrangler.jsonc's build.command builds dist/ before the dev server starts.
    command: `npx wrangler dev --port ${PORT} --ip 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
    env: { WRANGLER_SEND_METRICS: 'false' },
  } }),
});
