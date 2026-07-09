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
eslint.config.mjs
pages/
├── CarSearchPage.ts    Page object for the homepage/search widget
├── CarResultsPage.ts   Page object for the search results listing
└── CarDetailsPage.ts   Page object for the car details/extras page
tests/
├── car-rental/
│   └── tc-089-core-rental-flow.spec.ts   TC-089
├── objects-api/
│   ├── objects-get.spec.ts
│   ├── objects-post.spec.ts
│   └── objects-delete.spec.ts
├── fixtures/
│   └── pages.fixture.ts   Provides searchPage/resultsPage fixtures
└── utils/
    ├── testData.ts     Shared API request payload builder
    └── constants.ts    Named timeout constants (no magic numbers)
```

`pages/` sits at the top level, alongside `tests/`, rather than nested inside it (testing conventions §1) — page objects aren't test files, so they don't belong under `tests/`.

Projects (see `playwright.config.ts`):

- `car-rental-ui` / `car-rental-ui-firefox` / `car-rental-ui-webkit` — TC-089 across Chromium, Firefox, and WebKit.
- `api-tests` — REST CRUD suite; runs with `fullyParallel: true` since every test creates and cleans up its own data.

## Setup

```bash
npm install
npx playwright install --with-deps chromium firefox webkit
```

## Run

```bash
npm test
# UI flow, all three browsers:
npm run test:ui
# UI flow, one browser:
npm run test:ui:chromium
npm run test:ui:firefox
npm run test:ui:webkit
# API CRUD suite only:
npm run test:api
# headed (watch it run in a real browser window):
npm run test:headed          # Chromium
npm run test:headed:firefox
npm run test:headed:webkit
# step-through debugging (Playwright inspector):
npm run test:debug           # Chromium
npm run test:debug:firefox
npm run test:debug:webkit
# view HTML report:
npm run report
```

## Lint / typecheck

```bash
npm run lint        # ESLint, including @typescript-eslint/no-floating-promises
npm run lint:fix
npm run typecheck    # tsc --noEmit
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
