import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    // Use a preinstalled Chromium when one is provided (e.g. in agent sandboxes).
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : {},
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 5'],
        // Each project gets its own rate-limit bucket (the app limits game
        // creation per x-forwarded-for), so the projects don't use up each
        // other's allowance.
        extraHTTPHeaders: { 'x-forwarded-for': '10.0.0.1' },
      },
    },
    {
      name: 'desktop',
      use: {
        viewport: { width: 1280, height: 720 },
        extraHTTPHeaders: { 'x-forwarded-for': '10.0.0.2' },
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
