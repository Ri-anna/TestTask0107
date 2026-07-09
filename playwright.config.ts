import { defineConfig, devices } from '@playwright/test';
import {
  DEFAULT_EXPECT_TIMEOUT,
  CAR_RENTAL_TEST_TIMEOUT,
  CAR_RENTAL_ACTION_TIMEOUT,
  CAR_RENTAL_NAVIGATION_TIMEOUT,
  API_TEST_TIMEOUT,
} from './tests/utils/constants';

/**
 * Independent projects live side by side:
 *  - "car-rental-ui"          -> TC-089 core car rental flow against booking.com/cars (tests/car-rental/), Chromium
 *  - "car-rental-ui-firefox"  -> same flow, Firefox
 *  - "car-rental-ui-webkit"   -> same flow, WebKit
 *  - "api-tests"              -> REST CRUD automation against api.restful-api.dev/objects (tests/objects-api/)
 *
 * Shared page objects live in the top-level pages/ (testing conventions §1 —
 * page objects sit alongside tests/, not nested inside it), custom fixtures
 * in tests/fixtures/, shared helpers in tests/utils/, and shared timeout
 * constants in tests/utils/constants.ts (testing conventions §19).
 *
 * Run everything:            npx playwright test
 * Run only UI flow (all browsers): npm run test:ui
 * Run only Chromium UI flow: npm run test:ui:chromium
 * Run only API tests:        npm run test:api
 */
export default defineConfig({
  expect: { timeout: DEFAULT_EXPECT_TIMEOUT },
  // Off by default: the UI flow hits a live, fragile third-party site
  // (sign-in-prompt retries, long navigation waits) and is safer run
  // serially. Individual projects below opt back into parallelism where
  // it's safe (see "api-tests").
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],

  projects: [
    {
      name: 'car-rental-ui',
      testDir: './tests/car-rental',
      // Bumped up: the live site can take well over 10-20s to navigate from
      // the results page to the details/extras page after "View deal"
      // (price/availability recalculation), and the sign-in-prompt retry
      // loop alone can run up to 60s. Give the overall test plenty of
      // headroom.
      timeout: CAR_RENTAL_TEST_TIMEOUT,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://www.booking.com',
        actionTimeout: CAR_RENTAL_ACTION_TIMEOUT,
        navigationTimeout: CAR_RENTAL_NAVIGATION_TIMEOUT,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
      },
    },
    {
      name: 'car-rental-ui-firefox',
      testDir: './tests/car-rental',
      timeout: CAR_RENTAL_TEST_TIMEOUT,
      use: {
        ...devices['Desktop Firefox'],
        baseURL: 'https://www.booking.com',
        actionTimeout: CAR_RENTAL_ACTION_TIMEOUT,
        navigationTimeout: CAR_RENTAL_NAVIGATION_TIMEOUT,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
      },
    },
    {
      name: 'car-rental-ui-webkit',
      testDir: './tests/car-rental',
      timeout: CAR_RENTAL_TEST_TIMEOUT,
      use: {
        ...devices['Desktop Safari'],
        baseURL: 'https://www.booking.com',
        actionTimeout: CAR_RENTAL_ACTION_TIMEOUT,
        navigationTimeout: CAR_RENTAL_NAVIGATION_TIMEOUT,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
      },
    },
    {
      name: 'api-tests',
      testDir: './tests/objects-api',
      timeout: API_TEST_TIMEOUT,
      // Safe to parallelize: every test creates its own object (unique
      // name/id via Date.now()) and cleans up after itself, so tests never
      // share state (testing conventions §11, Test independence).
      fullyParallel: true,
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
