import { test, expect } from '@playwright/test';
import { buildObjectPayload } from '../utils/testData';

/** POST coverage for https://api.restful-api.dev/objects */
test.describe('POST /objects', () => {
  test('creates a new object and echoes back the payload', async ({ request }) => {
    const payload = buildObjectPayload(Date.now().toString());

    const response = await request.post('/objects', { data: payload });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty('id');
    expect(body.name).toBe(payload.name);
    expect(body.data).toMatchObject(payload.data);
    expect(body).toHaveProperty('createdAt');

    // Cleanup: remove the object we just created.
    const cleanup = await request.delete(`/objects/${body.id}`);
    expect(cleanup.status()).toBe(200);
  });

  test('created object is retrievable via GET', async ({ request }) => {
    const payload = buildObjectPayload(`${Date.now()}-retrievable`);

    const createResponse = await request.post('/objects', { data: payload });
    const created = await createResponse.json();

    const getResponse = await request.get(`/objects/${created.id}`);
    expect(getResponse.status()).toBe(200);
    const fetched = await getResponse.json();
    expect(fetched.name).toBe(payload.name);

    await request.delete(`/objects/${created.id}`);
  });
});
