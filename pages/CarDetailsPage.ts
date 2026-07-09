import { Locator, Page } from '@playwright/test';
import { DETAILS_PAGE_URL_TIMEOUT, DETAILS_MARKER_VISIBLE_TIMEOUT } from '../tests/utils/constants';

/**
 * Page Object for the car details / extras page reached after selecting a
 * car from the results list ("Your deal" step). This is the end of the
 * TC-089 flow - the test stops short of entering payment/personal details,
 * which this project's safety policy prohibits automating on a real
 * booking site.
 *
 * Confirmed from a live run: clicking "View deal" DOES navigate to a real
 * new URL - `cars.booking.com/package/deal/<token>/<id>` - it just wasn't
 * given enough time to get there in earlier runs. The page itself is
 * identified by its "Back to Search results" link plus a fixed set of
 * literal strings ("Your deal", "Next... Add extras", the free-cancellation
 * note, "Great choice!") and the "Car price breakdown" section.
 */
export class CarDetailsPage {
  readonly page: Page;

  readonly backToSearchResultsLink: Locator;
  readonly yourDealText: Locator;
  readonly nextAddExtrasText: Locator;
  readonly freeCancellationText: Locator;
  readonly greatChoiceText: Locator;
  readonly carPriceBreakdownText: Locator;

  constructor(page: Page) {
    this.page = page;

    // Not a real <a> tag - this app treats it as in-app client-side
    // navigation, so it has no accessible "link" role (confirmed live: a
    // role-based lookup for it timed out with "element(s) not found" even
    // though the text is clearly visible). Match on visible text instead,
    // which doesn't assume any particular element/role.
    this.backToSearchResultsLink = page.getByText(/Back to Search results/i);
    this.yourDealText = page.getByText(/your deal/i);
    // getByText matches the combined text of a single element - it won't
    // stitch "Next..." and "Add extras" together if the real markup renders
    // them as separate sibling elements rather than one text node. Falling
    // back to "Add extras" alone (the durable step-name part) removes that
    // assumption instead of betting on both fragments sharing a container.
    this.nextAddExtrasText = page.getByText(/next\.\.\.\s*add extras/i).or(page.getByText(/add extras/i));
    // Same risk as above with a longer phrase: fall back to the shorter,
    // more durable "Free cancellation" fragment in case the full sentence
    // is split across inline elements (e.g. an icon + separately wrapped
    // text) rather than living in one text node.
    this.freeCancellationText = page
      .getByText(/free cancellation up to 48 hours before pick-up/i)
      .or(page.getByText(/free cancellation/i));
    this.greatChoiceText = page.getByText(/great choice!?/i);
    this.carPriceBreakdownText = page.getByText(/car price breakdown/i);
  }

  /**
   * After clicking "View deal" the live site re-checks availability/pricing
   * before navigating to `cars.booking.com/package/deal/...`, which can
   * comfortably take longer than the default expect timeout - so the first
   * check here waits well beyond it.
   */
  /**
   * Waits for the details/extras page to finish loading (URL plus the key
   * page markers). Assertions are left to the caller (see testing
   * conventions: "keep assertions in tests whenever possible") — this only
   * waits for state, it doesn't assert on it.
   */
  async waitForReached(): Promise<void> {
    await this.page.waitForURL(/\/package\/deal\//i, { timeout: DETAILS_PAGE_URL_TIMEOUT });

    await this.backToSearchResultsLink.first().waitFor({ state: 'visible', timeout: DETAILS_MARKER_VISIBLE_TIMEOUT });
    await this.yourDealText.first().waitFor({ state: 'visible', timeout: DETAILS_MARKER_VISIBLE_TIMEOUT });
    await this.nextAddExtrasText.first().waitFor({ state: 'visible', timeout: DETAILS_MARKER_VISIBLE_TIMEOUT });
    await this.freeCancellationText.first().waitFor({ state: 'visible', timeout: DETAILS_MARKER_VISIBLE_TIMEOUT });
    await this.greatChoiceText.first().waitFor({ state: 'visible', timeout: DETAILS_MARKER_VISIBLE_TIMEOUT });
  }
}
