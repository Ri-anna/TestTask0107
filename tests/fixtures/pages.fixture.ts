import { test as base } from '@playwright/test';
import { CarSearchPage } from '../../pages/CarSearchPage';
import { CarResultsPage } from '../../pages/CarResultsPage';

/**
 * Custom fixtures that hand tests pre-built Page Objects instead of every
 * test constructing `new CarSearchPage(page)` / `new CarResultsPage(page)`
 * itself (see testing conventions: "Use fixtures").
 *
 * CarDetailsPage isn't included here: it's only instantiated mid-flow, off
 * the *new tab* that "View deal" opens (see CarResultsPage.selectFirstCar),
 * not off the fixture-provided `page` - a fixture can't express that
 * dependency, so it's still built directly in the test once that page
 * exists.
 */
type PageFixtures = {
  searchPage: CarSearchPage;
  resultsPage: CarResultsPage;
};

export const test = base.extend<PageFixtures>({
  searchPage: async ({ page }, use) => {
    await use(new CarSearchPage(page));
  },
  resultsPage: async ({ page }, use) => {
    await use(new CarResultsPage(page));
  },
});

export { expect } from '@playwright/test';
