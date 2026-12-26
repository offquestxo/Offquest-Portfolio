import { defineConfig, devices } from '@playwright/test';

// Tests run against `wrangler dev` serving the built dist/ plus the Worker,
// so they exercise the same routing as production (assets + /api/*).
// Set PLAYWRIGHT_BASE_URL to test a deployed URL (preview or production) instead.
//
// `npm test` runs Chromium and Firefox. `npm run test:webkit` (WEBKIT=1) runs Safari's engine, over
// HTTPS: it obeys the CSP's upgrade-insecure-requests on 127.0.0.1 too, where the others don't
// (decision 019).
const webkit = !!process.env['WEBKIT'];
const origin = webkit ? 'https://127.0.0.1:8788' : 'http://127.0.0.1:8787';
const { protocol, port } = new URL(origin);
const remoteBaseURL = process.env['PLAYWRIGHT_BASE_URL'];
// Sound goes to a silent output with its own clock, so audio tests don't depend on (or play from) the machine.
const silent = { launchOptions: { args: ['--disable-audio-output'] } };

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: remoteBaseURL ?? origin,
    // Only the local HTTPS server's own certificate; a deployed site's must be valid.
    ignoreHTTPSErrors: webkit && !remoteBaseURL,
    trace: 'retain-on-failure',
  },
  projects: webkit
    ? [
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        { name: 'iphone', use: { ...devices['iPhone 15'] } },
      ]
    : [
        { name: 'chromium', use: { ...devices['Desktop Chrome'], ...silent } },
        { name: 'mobile', use: { ...devices['Pixel 7'], ...silent } },
        { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
      ],
  ...(remoteBaseURL ? {} : { webServer: {
    // wrangler.jsonc's build.command builds dist/ before the dev server starts.
    command: `npx wrangler dev --port ${port} --ip 127.0.0.1 --local-protocol ${protocol.replace(':', '')}`,
    url: `${origin}/api/health`,
    ignoreHTTPSErrors: true,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
    env: { WRANGLER_SEND_METRICS: 'false' },
  } }),
});
