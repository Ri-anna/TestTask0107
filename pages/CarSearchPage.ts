import { Locator, Page } from '@playwright/test';
import {
  LOCATOR_MATCH_TIMEOUT,
  SHORT_MATCH_TIMEOUT,
  LOCATION_SUGGESTION_TIMEOUT,
  SEARCH_RESULTS_URL_TIMEOUT,
  SEARCH_PAGE_LOADED_TIMEOUT,
} from '../tests/utils/constants';

/**
 * Page Object for https://www.booking.com/cars/index.html
 *
 * NOTE ON SELECTORS
 * ------------------
 * booking.com is a large third-party production site whose markup changes
 * frequently and varies by locale/A-B test cohort. Every locator below is
 * built with `firstMatch()`, which tries a list of plausible role/label/
 * placeholder/testid based candidates and uses whichever one actually
 * resolves on the page. This keeps the test resilient to minor markup
 * differences, but if booking.com's markup has changed more substantially,
 * re-record the flow with codegen and update the candidate arrays below.
 */
export class CarSearchPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto('/cars/index.html');
    await this.dismissCookieBannerIfPresent();
  }

  /** Returns the first locator (in order) that is attached/visible on the page. */
  private async firstMatch(candidates: Locator[], timeout = LOCATOR_MATCH_TIMEOUT): Promise<Locator> {
    for (const locator of candidates) {
      try {
        await locator.first().waitFor({ state: 'visible', timeout });
        return locator.first();
      } catch {
        // try next candidate
      }
    }
    throw new Error('None of the candidate locators resolved to a visible element.');
  }

  private cookieAcceptCandidates(): Locator[] {
    return [
      this.page.getByRole('button', { name: /accept/i }),
      this.page.getByRole('button', { name: /^ok$/i }),
      this.page.locator('#onetrust-accept-btn-handler'),
      this.page.locator('[data-testid="accept-cookies-button"]'),
    ];
  }

  private locationInputCandidates(): Locator[] {
    return [
      // this.page.getByPlaceholder(/airport, city, region or specific address/i),
      // this.page.getByPlaceholder(/pick-up location/i),
      // this.page.getByRole('combobox', { name: /pick-up location|location/i }),
      // this.page.getByLabel(/pick-up location/i),
      // this.page.locator('[data-testid="input-location-field"]'),
      // this.page.locator('[data-testid="destination-input"]'),
      // this.page.locator('input[name="pickupLocation"]'),
      this.page.getByRole('combobox', { name: 'Pick-up location' })
    ];
  }

  private locationSuggestionCandidates(text: string): Locator[] {
    return [
      this.page.getByRole('option', { name: new RegExp(text, 'i') }),
      this.page.locator('[data-testid="autocomplete-result"]', { hasText: new RegExp(text, 'i') }),
      this.page.locator('li[role="option"]', { hasText: new RegExp(text, 'i') }),
      this.page.locator('li', { hasText: new RegExp(text, 'i') }),
    ];
  }

  private searchButtonCandidates(): Locator[] {
    return [
      // this.page.getByRole('button', { name: /^search$/i }),
      // this.page.getByTestId('search-button'),
      // this.page.locator('button[type="submit"]'),
      this.page.getByRole('button', { name: 'Search' })
    ];
  }

  /** Accepts/dismisses the cookie consent banner if one is shown. */
  async dismissCookieBannerIfPresent(): Promise<void> {
    for (const locator of this.cookieAcceptCandidates()) {
      try {
        if (await locator.first().isVisible({ timeout: SHORT_MATCH_TIMEOUT })) {
          await locator.first().click();
          return;
        }
      } catch {
        // not present, keep trying
      }
    }
  }

  /** Types the given free-text query into the pick-up location field. */
  async fillPickupLocation(query: string): Promise<void> {
    const input = await this.firstMatch(this.locationInputCandidates());
    await input.click();
    await input.fill('');
    await input.type(query, { delay: 50 });
  }

  /**
   * Waits for the autocomplete suggestion list and clicks the first
   * suggestion whose text contains `text` (case-insensitive).
   */
  async selectLocationSuggestion(text: string): Promise<void> {
    const suggestion = await this.firstMatch(this.locationSuggestionCandidates(text), LOCATION_SUGGESTION_TIMEOUT);
    await suggestion.click();
  }

  /**
   * Combines fillPickupLocation + selectLocationSuggestion, matching TC-089
   * step 2 ("Enter a pick-up location and submit the search").
   */
  async searchPickupLocation(location: string): Promise<void> {
    await this.fillPickupLocation(location);
    await this.selectLocationSuggestion(location);
  }

  /**
   * Dates are left as whatever the widget defaults to (booking.com pre-fills a
   * pick-up/drop-off date a few days out) to avoid coupling this flow to a
   * specific date-picker DOM structure, which is the most volatile part of the
   * widget. TC-089's preconditions only require a browser + internet access,
   * so the default dates satisfy the test.
   */
  async submitSearch(): Promise<void> {
    const button = await this.firstMatch(this.searchButtonCandidates());
    await Promise.all([
      this.page.waitForURL(/search|results/i, { timeout: SEARCH_RESULTS_URL_TIMEOUT }),
      button.click(),
    ]);
  }

  /**
   * Waits for the search page to finish loading and returns the resolved
   * pick-up location input locator. Assertions are left to the caller (see
   * testing conventions: "keep assertions in tests whenever possible").
   */
  async waitForLoaded(): Promise<Locator> {
    await this.page.waitForURL(/\/cars\//, { timeout: SEARCH_PAGE_LOADED_TIMEOUT });
    return this.firstMatch(this.locationInputCandidates());
  }
}
