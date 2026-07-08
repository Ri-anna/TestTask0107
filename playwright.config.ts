import { defineConfig, devices } from '@playwright/test';

/**
 * TC-089 - Core car rental flow (search -> results -> details/extras page)
 * against https://www.booking.com/cars/
 */
export default defineConfig({
  testDir: './tests',
  // Bumped up: the live site can take well over 10-20s to navigate from the
  // results page to the details/extras page after "View deal" (price/
  // availability recalculation), and the sign-in-prompt retry loop alone
  // can run up to 45s. Give the overall test plenty of headroom.
  timeout: 150_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'https://www.booking.com',
    actionTimeout: 20_000,
    navigationTimeout: 45_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
});
