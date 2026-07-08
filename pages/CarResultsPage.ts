import { Locator, Page, expect } from '@playwright/test';

/**
 * Page Object for the car search results listing.
 *
 * Uses the same `firstMatch()` candidate-list pattern as CarSearchPage /
 * CarsHomePage: a list of plausible locators is tried in order and the
 * first one that resolves is used, so minor markup drift on booking.com
 * doesn't break the test.
 */
export class CarResultsPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /** Returns the first locator (in order) that is attached/visible on the page. */
  private async firstMatch(candidates: Locator[], timeout = 5_000): Promise<Locator> {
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

  private resultCardCandidates(): Locator[] {
    return [
      this.page.locator('[data-testid="car-card"]'),
      this.page.getByTestId('search-result-item'),
      this.page.locator('[data-testid*="car-card"]'),
      this.page.getByRole('listitem').filter({ hasText: /per day|total/i }),
      this.page.locator('li').filter({ hasText: /rental|car/i }),
    ];
  }

  private selectCarButtonCandidates(): Locator[] {
    return [
      this.page.getByRole('button', { name: /select|view deal|book now/i }),
      this.page.getByRole('link', { name: /select|view deal|book now/i }),
    ];
  }

  /** Returns whichever result-card candidate list actually has matches on the page. */
  private async resolvedResultCards(): Promise<Locator> {
    for (const candidate of this.resultCardCandidates()) {
      if ((await candidate.count()) > 0) {
        return candidate;
      }
    }
    throw new Error('None of the candidate result-card locators matched any elements.');
  }

  async waitForResults(): Promise<void> {
    await expect(this.page).toHaveURL(/search|results/i, { timeout: 30_000 });
    const cards = await this.firstMatch(this.resultCardCandidates(), 30_000);
    await expect(cards).toBeVisible();
  }

  async resultCount(): Promise<number> {
    const cards = await this.resolvedResultCards();
    return cards.count();
  }

  async selectFirstCar(): Promise<void> {
    const cards = await this.resolvedResultCards();
    const firstCard = cards.first();

    // Prefer a button scoped to the first card if present, else fall back to
    // the first select/book button on the page.
    for (const candidate of this.selectCarButtonCandidates()) {
      const scoped = firstCard.locator(candidate);
      if ((await scoped.count()) > 0) {
        await scoped.first().click();
        return;
      }
    }

    const pageWideButton = await this.firstMatch(this.selectCarButtonCandidates());
    await pageWideButton.click();
  }
}
