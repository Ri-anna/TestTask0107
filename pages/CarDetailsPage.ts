import { Locator, Page, expect } from '@playwright/test';

/**
 * Page Object for the car details / extras page reached after selecting a
 * car from the results list. This is the end of the TC-089 flow - the test
 * stops short of entering payment/personal details, which this project's
 * safety policy prohibits automating on a real booking site.
 *
 * Uses the same `firstMatch()` candidate-list pattern as the other page
 * objects in this suite.
 */
export class CarDetailsPage {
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

  private headingCandidates(): Locator[] {
    return [
      this.page.getByRole('heading', { level: 1 }),
      this.page.getByRole('heading', { level: 2 }),
    ];
  }

  private priceSummaryCandidates(): Locator[] {
    return [
      this.page.getByText(/price summary|total price|your price/i),
      this.page.locator('[data-testid="price-summary"]'),
    ];
  }

  async assertReached(): Promise<void> {
    await expect(this.page).not.toHaveURL(/search|results/i);
    const heading = await this.firstMatch(this.headingCandidates(), 20_000);
    await expect(heading).toBeVisible();
  }

  /** Best-effort check that a price summary is shown on the details/extras page. */
  async expectPriceSummaryVisible(): Promise<void> {
    const priceSummary = await this.firstMatch(this.priceSummaryCandidates(), 10_000);
    await expect(priceSummary).toBeVisible();
  }
}
