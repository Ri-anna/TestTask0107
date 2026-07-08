import { Page, Locator, expect } from '@playwright/test';

/**
 * Page Object for https://www.booking.com/cars/index.html
 *
 * NOTE ON SELECTORS: booking.com is a large third-party production site whose
 * markup changes frequently and varies by locale/A-B test cohort. Locators
 * below favor resilient, semantic strategies (getByRole/getByPlaceholder with
 * case-insensitive regex, with `.or()` fallbacks) over brittle CSS/XPath.
 * If a locator stops matching after a site update, this is the file to fix.
 */
export class CarSearchPage {
  readonly page: Page;
  readonly cookieAcceptButton: Locator;
  readonly pickupLocationInput: Locator;
  readonly locationSuggestion: Locator;
  readonly searchButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.cookieAcceptButton = page
      .getByRole('button', { name: /accept/i })
      .or(page.locator('#onetrust-accept-btn-handler'));

    this.pickupLocationInput = page
      .getByPlaceholder(/airport, city, region or specific address/i)
      .or(page.getByPlaceholder(/pick-up location/i))
      .or(page.getByRole('combobox', { name: /pick-up/i }))
      .or(page.getByRole('textbox', { name: /pick-up/i }));

    this.locationSuggestion = page
      .getByRole('option')
      .or(page.locator('[data-testid="autocomplete-result"]'))
      .or(page.locator('li[role="option"]'));

    this.searchButton = page
      .getByRole('button', { name: /search/i })
      .or(page.locator('button[type="submit"]'));
  }

  async goto(): Promise<void> {
    await this.page.goto('/cars/index.html');
  }

  async acceptCookiesIfPresent(): Promise<void> {
    try {
      await this.cookieAcceptButton.click({ timeout: 5_000 });
    } catch {
      // Banner not shown (already dismissed / different locale) - safe to continue.
    }
  }

  async searchPickupLocation(location: string): Promise<void> {
    await this.pickupLocationInput.click();
    await this.pickupLocationInput.fill(location);
    // Wait for the autocomplete dropdown to render, then pick the first match.
    await this.locationSuggestion.first().waitFor({ state: 'visible', timeout: 10_000 });
    await this.locationSuggestion.first().click();
  }

  /**
   * Dates are left as whatever the widget defaults to (booking.com pre-fills a
   * pick-up/drop-off date a few days out) to avoid coupling this flow to a
   * specific date-picker DOM structure, which is the most volatile part of the
   * widget. TC-089's preconditions only require a browser + internet access,
   * so the default dates satisfy the test.
   */
  async submitSearch(): Promise<void> {
    await this.searchButton.click();
  }

  async assertLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/cars\//);
    await expect(this.pickupLocationInput).toBeVisible();
  }
}
