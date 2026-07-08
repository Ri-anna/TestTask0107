import { Page, Locator, expect } from '@playwright/test';

/** Page Object for the car search results listing. */
export class CarResultsPage {
  readonly page: Page;
  readonly resultCards: Locator;
  readonly selectCarButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.resultCards = page
      .locator('[data-testid="car-card"]')
      .or(page.getByRole('listitem').filter({ hasText: /per day|total/i }))
      .or(page.locator('li').filter({ hasText: /rental|car/i }));

    this.selectCarButton = page
      .getByRole('button', { name: /select|view deal|book now/i })
      .or(page.getByRole('link', { name: /select|view deal|book now/i }));
  }

  async waitForResults(): Promise<void> {
    await expect(this.page).toHaveURL(/search|results/i, { timeout: 30_000 });
    await this.resultCards.first().waitFor({ state: 'visible', timeout: 30_000 });
  }

  async resultCount(): Promise<number> {
    return this.resultCards.count();
  }

  async selectFirstCar(): Promise<void> {
    const firstCard = this.resultCards.first();
    const buttonInCard = this.selectCarButton.first();
    // Prefer a button scoped to the first card if present, else fall back to
    // the first select/book button on the page.
    if (await firstCard.locator(this.selectCarButton).count()) {
      await firstCard.locator(this.selectCarButton).first().click();
    } else {
      await buttonInCard.click();
    }
  }
}
