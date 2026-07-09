// @ts-check
import tseslint from 'typescript-eslint';

/**
 * ESLint flat config (testing conventions §21 — Lint your tests).
 *
 * The key rule here is `@typescript-eslint/no-floating-promises`: Playwright
 * calls are almost all async, and a missing `await` silently no-ops instead
 * of failing, which is one of the most common sources of "flaky" tests that
 * are actually just not waiting on anything. Type-checked linting is what
 * catches that.
 */
export default tseslint.config(
  {
    // eslint.config.mjs itself is excluded: it's not part of tsconfig.json's
    // `include`, so type-checked parsing (below) can't parse it — and a
    // config file doesn't need type-aware linting anyway.
    ignores: [
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'dist/**',
      'eslint.config.mjs',
    ],
  },
  ...tseslint.configs.recommendedTypeChecked,
  {
    // Scoped to .ts so this type-checked block (and its parserOptions.project)
    // never gets applied to eslint.config.mjs or any other non-TS file that
    // `eslint .` picks up.
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      // Page objects intentionally use empty catch blocks for "try candidate,
      // fall through to the next one" locator resolution (see CarSearchPage /
      // CarResultsPage firstMatch()) — that's a deliberate control-flow
      // pattern here, not a bug.
      'no-empty': ['error', { allowEmptyCatch: true }],

      // The API tests work with raw JSON from a third-party REST API
      // (`response.json()` returns `any`) and don't declare response
      // interfaces, so `recommendedTypeChecked`'s "no-unsafe-*" family
      // flags nearly every property access in tests/objects-api/*.spec.ts.
      // Turned off rather than forcing response typing that adds little
      // value here; revisit if those shapes get reused enough to be worth
      // a shared type.
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  }
);
