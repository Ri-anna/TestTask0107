import { test, expect } from '@playwright/test';
import { buildObjectPayload } from '../utils/testData';

/** DELETE coverage for https://api.restful-api.dev/objects */
test.describe('DELETE /objects', () => {
  test('deletes an existing object', async ({ request }) => {
    const payload = buildObjectPayload(`${Date.now()}-to-delete`);
    const createResponse = await request.post('/objects', { data: payload });
    const created = await createResponse.json();

    const deleteResponse = await request.delete(`/objects/${created.id}`);
    expect(deleteResponse.status()).toBe(200);

    const body = await deleteResponse.json();
    expect(body.message).toContain(created.id);
  });

  test('object is no longer retrievable after deletion', async ({ request }) => {
    const payload = buildObjectPayload(`${Date.now()}-verify-gone`);
    const createResponse = await request.post('/objects', { data: payload });
    const created = await createResponse.json();

    await request.delete(`/objects/${created.id}`);

    const getResponse = await request.get(`/objects/${created.id}`);
    expect(getResponse.status()).toBe(404);
  });
});
