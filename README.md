# TC-089 Automation

Playwright + TypeScript automation for:

> **TC-089 — Verify core car rental flow from search to details/extras page**
> Land on the cars search page → enter pick-up location "New York" and
> submit the search → confirm results are returned → select the first
> available car → confirm navigation to the details/extras page.

Priority: High | Type: Functional | Module: End-to-End

## Structure

```
package.json
tsconfig.json
playwright.config.ts
pages/CarSearchPage.ts    Page object for the homepage/search widget
pages/CarResultsPage.ts   Page object for the search results listing
pages/CarDetailsPage.ts   Page object for the car details/extras page
tests/tc-089-core-rental-flow.spec.ts   TC-089
```

## Setup

```bash
npm install
npx playwright install chromium
```

## Run

```bash
npm test
# or headed:
npm run test:headed
# view HTML report:
npm run report
```

## Notes

- Targets `https://www.booking.com/cars/index.html`. Selectors follow the
  `firstMatch()` candidate-list pattern (each page object tries a list of
  plausible role/label/placeholder/testid locators in order and uses
  whichever resolves first) since booking.com's markup varies by locale/A-B
  test cohort. If a locator stops matching after a site update, update the
  relevant `*Candidates()` array in the page object.
- Pick-up/drop-off dates are left at the widget's default preselected values.
- The flow intentionally stops at the details/extras page and does not enter
  payment or personal details.
