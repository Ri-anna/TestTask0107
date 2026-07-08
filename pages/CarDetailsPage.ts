import { Page, Locator, expect } from '@playwright/test';

/**
 * Page Object for the car details / extras page reached after selecting a
 * car from the results list. This is the end of the TC-089 flow - the test
 * stops short of entering payment/personal details, which this project's
 * safety policy prohibits automating on a real booking site.
 */
export class CarDetailsPage {
  readonly page: Page;
  readonly priceSummary: Locator;
  readonly heading: Locator;

  constructor(page: Page) {
    this.page = page;

    this.priceSummary = page
      .getByText(/price summary|total price|your price/i)
      .or(page.locator('[data-testid="price-summary"]'));

    this.heading = page.getByRole('heading', { level: 1 }).or(page.getByRole('heading', { level: 2 }));
  }

  async assertReached(): Promise<void> {
    await expect(this.page).not.toHaveURL(/search|results/i);
    await expect(this.heading.first()).toBeVisible({ timeout: 20_000 });
  }
}
