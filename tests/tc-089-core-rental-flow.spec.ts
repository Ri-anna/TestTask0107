import { Page, test, expect } from '@playwright/test';
import { CarSearchPage } from '../pages/CarSearchPage';
import { CarResultsPage } from '../pages/CarResultsPage';
import { CarDetailsPage } from '../pages/CarDetailsPage';

/**
 * TC-089 - Verify core car rental flow from search to details/extras page
 *
 * Preconditions: Browser open, internet available
 * Test Data: Location: New York
 *
 * Steps:
 *   1. Land on the cars search page
 *   2. Enter a pick-up location and submit the search
 *   3. Confirm results are returned
 *   4. Select the first available car
 *   5. Confirm the details/extras page is reached
 *
 * Expected Result: Search results page displays available cars for New York;
 * selecting the first available car navigates the user to the details/extras
 * page for that car.
 *
 * The flow intentionally stops before any payment or personal-detail entry.
 */
test.describe('TC-089 - Core car rental flow', () => {
  test('user can search for New York and reach the car details/extras page', async ({ page }) => {
    const searchPage = new CarSearchPage(page);
    const resultsPage = new CarResultsPage(page);
    let detailsPage: CarDetailsPage;
    let dealPage: Page;

    await test.step('1. Land on the cars search page', async () => {
      await searchPage.goto();
      await searchPage.assertLoaded();
    });

    await test.step('2. Enter a pick-up location and submit the search', async () => {
      await searchPage.searchPickupLocation('New York');
      await searchPage.submitSearch();
    });

    await test.step('3. Confirm results are returned', async () => {
      await resultsPage.waitForResults();
      const count = await resultsPage.resultCount();
      expect(count).toBeGreaterThan(0);
    });

    await test.step('4. Select the first available car', async () => {
      // "View deal" opens the details/extras page in a new browser tab
      // (confirmed via trace) rather than navigating the current page, so
      // everything from here on must be driven off the page it returns.
      dealPage = await resultsPage.selectFirstCar();
      detailsPage = new CarDetailsPage(dealPage);
    });

    await test.step('5. Confirm the details/extras page is reached', async () => {
      await detailsPage.assertReached();
      await detailsPage.expectPriceBreakdownVisible();
    });
  });
});
