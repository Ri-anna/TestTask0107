import { test, expect } from '@playwright/test';

/**
 * GET coverage for https://api.restful-api.dev/objects
 * Public, unauthenticated endpoint - no API key required.
 */
test.describe('GET /objects', () => {
  test('returns a non-empty list of objects', async ({ request }) => {
    const response = await request.get('/objects');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);

    const first = body[0];
    expect(first).toHaveProperty('id');
    expect(first).toHaveProperty('name');
  });

  test('returns a single object by id', async ({ request }) => {
    // Seed a known object first so this test doesn't depend on fixture data
    // that might change upstream.
    const createResponse = await request.post('/objects', {
      data: { name: 'Get-By-Id Fixture', data: { color: 'blue' } },
    });
    expect(createResponse.status()).toBe(200);
    const created = await createResponse.json();

    const getResponse = await request.get(`/objects/${created.id}`);
    expect(getResponse.status()).toBe(200);

    const body = await getResponse.json();
    expect(body.id).toBe(created.id);
    expect(body.name).toBe('Get-By-Id Fixture');

    // Cleanup: remove the fixture object we just created.
    await request.delete(`/objects/${created.id}`);
  });

  test('returns 404 for a non-existent id', async ({ request }) => {
    const response = await request.get('/objects/does-not-exist-123456');
    expect(response.status()).toBe(404);
  });

  test('supports filtering by multiple ids via query params', async ({ request }) => {
    const response = await request.get('/objects?id=3&id=5&id=10');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    for (const item of body) {
      expect(['3', '5', '10']).toContain(String(item.id));
    }
  });
});
