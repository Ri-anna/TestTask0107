import { Locator, Page } from '@playwright/test';
import {
  LOCATOR_MATCH_TIMEOUT,
  SHORT_MATCH_TIMEOUT,
  PROMPT_CHECK_TIMEOUT,
  SEARCH_RESULTS_URL_TIMEOUT,
  SIGN_IN_PROMPT_RETRY_WINDOW,
  DEAL_PAGE_POPUP_TIMEOUT,
} from '../tests/utils/constants';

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

  private signInPromptDialogCandidates(): Locator[] {
    return [
      // "Genius - Sign in, save money" modal that booking.com shows over the
      // results page (sometimes after a delay - it's not tied to any
      // action, so it can appear at any point while this page is up).
      // While open it marks the page behind it aria-hidden, which makes
      // every role-based locator below invisible to Playwright until it's
      // dismissed.
      this.page.getByRole('dialog').filter({ hasText: /genius|sign in.*save money/i }),
      this.page.getByRole('dialog'),
    ];
  }

  private signInPromptCloseCandidates(dialog: Locator | null): Locator[] {
    const candidates: Locator[] = [
      // Exact path captured from a live run (the modal is a custom
      // "search_mfe_*" component with no ARIA dialog role/name, so
      // role-based lookups above never find it). Class names are
      // build-hashed and may drift on a booking.com deploy - if this ever
      // stops matching, re-capture the selector via codegen/inspect.
      this.page.locator(
        'body > div.search_mfe_eae229e9.search_mfe_e82466a5 > div > div > div > div > div.search_mfe_b6cf8edd.search_mfe_d8538eee > div > div > button'
      ),
      this.page.getByRole('button', { name: /close/i }),
      this.page.getByRole('button', { name: /dismiss/i }),
      this.page.locator('[aria-label="Close"]'),
      this.page.locator('button[aria-label*="close" i]'),
    ];
    if (dialog) {
      candidates.push(
        dialog.getByRole('button', { name: /close/i }),
        dialog.locator('[aria-label="Close"]'),
        // The close control is often an icon-only button with no accessible
        // name; it's reliably the first button rendered inside the dialog.
        dialog.locator('button').first()
      );
    }
    return candidates;
  }

  /**
   * DOM-level fallback: finds the "Sign in, save money" heading and tags
   * whichever nearby button has the smallest bounding box (the CTA "Sign
   * in or register" is a wide labeled button; the close control is a small
   * icon-only button with no accessible name/label/testid, so "smallest
   * nearby button" reliably picks it out regardless of markup/class-name
   * changes). The tagged element is then clicked via Playwright itself
   * (real dispatched mouse events over `element.click()`, which some
   * pointerdown/mousedown-based close handlers don't respond to).
   */
  private async closeSignInPromptViaDom(): Promise<boolean> {
    const markerAttr = 'data-tc089-close-target';
    const tagged = await this.page.evaluate((attr) => {
      const heading = Array.from(document.querySelectorAll('h1, h2, h3')).find((h) =>
        /sign in,?\s*save money/i.test(h.textContent || '')
      );
      if (!heading) return false;

      let container: HTMLElement | null = heading.parentElement;
      while (container && container.querySelectorAll('button').length < 2) {
        container = container.parentElement;
      }
      if (!container) return false;

      const buttons = Array.from(container.querySelectorAll('button')) as HTMLElement[];
      let best: HTMLElement | null = null;
      let bestArea = Infinity;
      for (const button of buttons) {
        const rect = button.getBoundingClientRect();
        const area = rect.width * rect.height;
        if (rect.width > 0 && rect.height > 0 && area < bestArea) {
          bestArea = area;
          best = button;
        }
      }
      if (!best) return false;
      best.setAttribute(attr, 'true');
      return true;
    }, markerAttr);

    if (!tagged) return false;

    const target = this.page.locator(`[${markerAttr}="true"]`).first();
    try {
      await target.click({ timeout: SHORT_MATCH_TIMEOUT });
      return true;
    } catch {
      return false;
    } finally {
      await target.evaluate((el, attr) => el.removeAttribute(attr), markerAttr).catch(() => {});
    }
  }

  /**
   * Dismisses the "Sign in, save money" (Genius) modal if it's shown.
   * Tries a DOM-level heuristic first (robust to the modal's lack of ARIA
   * role/name and to build-hashed class names), then a captured selector
   * and role-based dialog detection, then Escape as a last resort. Safe to
   * call repeatedly - it's a no-op once the modal is gone.
   */
  async dismissSignInPromptIfPresent(): Promise<void> {
    try {
      if (await this.closeSignInPromptViaDom()) {
        return;
      }
    } catch {
      // fall through to locator-based attempts
    }

    let dialog: Locator | null = null;
    for (const candidate of this.signInPromptDialogCandidates()) {
      try {
        await candidate.first().waitFor({ state: 'visible', timeout: PROMPT_CHECK_TIMEOUT });
        dialog = candidate.first();
        break;
      } catch {
        // dialog didn't show up for this candidate, try the next
      }
    }

    for (const locator of this.signInPromptCloseCandidates(dialog)) {
      try {
        if (await locator.first().isVisible({ timeout: PROMPT_CHECK_TIMEOUT })) {
          await locator.first().click();
          if (dialog) {
            await dialog.waitFor({ state: 'hidden', timeout: SHORT_MATCH_TIMEOUT }).catch(() => {});
          }
          return;
        }
      } catch {
        // try next candidate
      }
    }

    if (dialog) {
      // Last resort: Escape commonly closes modal dialogs.
      await this.page.keyboard.press('Escape').catch(() => {});
    }
  }

  /**
   * Repeatedly (re-)checks for and dismisses the sign-in prompt while
   * waiting for `check` to succeed, since the modal can pop up mid-wait
   * (it isn't tied to any particular action). Retries `check` for up to
   * `timeoutMs`, re-running the dismiss step before every attempt.
   */
  private async retryDismissingPromptUntil<T>(check: () => Promise<T>, timeoutMs: number): Promise<T> {
    const deadline = Date.now() + timeoutMs;
    let lastError: unknown;
    while (Date.now() < deadline) {
      await this.dismissSignInPromptIfPresent();
      try {
        return await check();
      } catch (err) {
        lastError = err;
        // No fixed sleep here: dismissSignInPromptIfPresent() and check()
        // (via firstMatch's locator.waitFor) already block on real page
        // state before the next attempt, so retries are naturally paced
        // without an unconditional page.waitForTimeout().
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Timed out waiting on results page.');
  }

  private resultCardCandidates(): Locator[] {
    return [
      // Real DOM (observed via trace): each result is a role="group" block
      // containing a car-name heading and a "View deal" link - no
      // data-testid/listitem/li markup is present, so lead with this.
      this.page.getByRole('group').filter({ has: this.page.getByRole('link', { name: /view deal/i }) }),
      this.page.getByRole('group').filter({ has: this.page.getByRole('heading', { level: 2 }) }),
      this.page.locator('[data-testid="car-card"]'),
      this.page.getByTestId('search-result-item'),
      this.page.locator('[data-testid*="car-card"]'),
      this.page.getByRole('listitem').filter({ hasText: /per day|total/i }),
      this.page.locator('li').filter({ hasText: /rental|car/i }),
    ];
  }

  private selectCarButtonCandidates(): Locator[] {
    return [
      // "View deal" is a link, not a button, on the live site.
      this.page.getByRole('link', { name: /view deal/i }),
      this.page.getByRole('button', { name: /select|view deal|book now/i }),
      this.page.getByRole('link', { name: /select|book now/i }),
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

  /**
   * Waits for the results page to load and a result card to become
   * visible, then returns that card locator. Assertions are left to the
   * caller (see testing conventions: "keep assertions in tests whenever
   * possible").
   */
  async waitForResults(): Promise<Locator> {
    await this.page.waitForURL(/search|results/i, { timeout: SEARCH_RESULTS_URL_TIMEOUT });
    // The sign-in prompt can appear at any point (not tied to this specific
    // action), so keep re-checking for and dismissing it while waiting for
    // a result card to become visible, instead of a single dismiss-then-wait.
    return this.retryDismissingPromptUntil(
      () => this.firstMatch(this.resultCardCandidates(), SHORT_MATCH_TIMEOUT),
      SIGN_IN_PROMPT_RETRY_WINDOW
    );
  }

  async resultCount(): Promise<number> {
    const cards = await this.resolvedResultCards();
    return cards.count();
  }

  /**
   * Clicks "View deal" for the first result and returns the page the deal
   * actually opens on.
   *
   * Confirmed from a live trace: "View deal" opens in a **new browser tab**
   * (a `popup`/`newPage` event), not a same-tab navigation - every earlier
   * "the screenshot looks right but the test still fails" report was this:
   * we kept asserting against the original results-page `Page` object,
   * which never navigates anywhere, while the real deal content rendered
   * on a second `Page` we never captured. Everything after "View deal"
   * (CarDetailsPage) must be driven off the page returned here, not off
   * `this.page`.
   */
  async selectFirstCar(): Promise<Page> {
    await this.dismissSignInPromptIfPresent();
    const cards = await this.resolvedResultCards();
    const firstCard = cards.first();

    const context = this.page.context();
    const popupPromise = context.waitForEvent('page', { timeout: DEAL_PAGE_POPUP_TIMEOUT });

    let clicked = false;
    // Prefer a button scoped to the first card if present, else fall back to
    // the first select/book button on the page.
    for (const candidate of this.selectCarButtonCandidates()) {
      const scoped = firstCard.locator(candidate);
      if ((await scoped.count()) > 0) {
        await scoped.first().click();
        clicked = true;
        break;
      }
    }
    if (!clicked) {
      const pageWideButton = await this.firstMatch(this.selectCarButtonCandidates());
      await pageWideButton.click();
    }

    // If it didn't open a new tab after all (e.g. a future markup change
    // makes it a same-tab navigation), fall back to the original page
    // instead of hanging on an event that will never fire.
    const dealPage = await popupPromise.catch(() => this.page);
    await dealPage.waitForLoadState('domcontentloaded').catch(() => {});
    return dealPage;
  }
}
