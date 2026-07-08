import { defineConfig, devices } from '@playwright/test';

/**
 * Two independent projects live side by side:
 *  - "car-rental-ui" -> TC-089 core car rental flow against booking.com/cars (tests/)
 *  - "api-tests"     -> REST CRUD automation against api.restful-api.dev/objects (APItests/)
 *
 * Run everything:      npx playwright test
 * Run only UI flow:     npm run test:ui
 * Run only API tests:   npm run test:api
 */
export default defineConfig({
  expect: { timeout: 20_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],

  projects: [
    {
      name: 'car-rental-ui',
      testDir: './tests',
      // Bumped up: the live site can take well over 10-20s to navigate from
      // the results page to the details/extras page after "View deal"
      // (price/availability recalculation), and the sign-in-prompt retry
      // loop alone can run up to 60s. Give the overall test plenty of
      // headroom.
      timeout: 150_000,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://www.booking.com',
        actionTimeout: 20_000,
        navigationTimeout: 45_000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
      },
    },
    {
      name: 'api-tests',
      testDir: './APItests',
      timeout: 30_000,
      use: {
        baseURL: 'https://api.restful-api.dev',
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      },
    },
  ],
});
