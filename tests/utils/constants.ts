/**
 * Centralized timeout constants (ms).
 *
 * See testing conventions §19 (Constants) — avoid inline magic numbers
 * scattered across config and page objects; name them by what they mean.
 */

// playwright.config.ts
export const DEFAULT_EXPECT_TIMEOUT = 20_000;
export const CAR_RENTAL_TEST_TIMEOUT = 150_000;
export const CAR_RENTAL_ACTION_TIMEOUT = 20_000;
export const CAR_RENTAL_NAVIGATION_TIMEOUT = 45_000;
export const API_TEST_TIMEOUT = 30_000;

// firstMatch() candidate-locator resolution
export const LOCATOR_MATCH_TIMEOUT = 5_000;
export const SHORT_MATCH_TIMEOUT = 3_000;
export const PROMPT_CHECK_TIMEOUT = 1_500;

// Navigation waits
export const SEARCH_RESULTS_URL_TIMEOUT = 30_000;
export const SEARCH_PAGE_LOADED_TIMEOUT = 20_000;
export const DEAL_PAGE_POPUP_TIMEOUT = 45_000;
export const DETAILS_PAGE_URL_TIMEOUT = 45_000;

// Content visibility waits
export const LOCATION_SUGGESTION_TIMEOUT = 10_000;
export const DETAILS_MARKER_VISIBLE_TIMEOUT = 15_000;

// Sign-in prompt retry loop (CarResultsPage.retryDismissingPromptUntil)
export const SIGN_IN_PROMPT_RETRY_WINDOW = 60_000;
