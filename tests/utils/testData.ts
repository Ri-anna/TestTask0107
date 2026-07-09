/** Shared payload builder for restful-api.dev /objects tests. */
export function buildObjectPayload(suffix: string) {
  return {
    name: `Playwright Test Object ${suffix}`,
    data: {
      year: 2026,
      price: 499.99,
      'CPU model': 'Test-CPU',
      'Hard disk size': '512 GB',
    },
  };
}
