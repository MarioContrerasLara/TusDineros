import process from 'node:process';
import { expect, test } from '@playwright/test';
import { idOf } from '../test-data/random.ts';

test('the temporary copy starts filled, and the first pretend user is "main"', async ({
  request,
}) => {
  // On a deployment "main" is the first invited person, and these tests sign in with a test token.
  test.skip(Boolean(process.env.E2E_BASE_URL), 'pretend users exist only in the temporary copy');

  const user = await (await request.get('/api/me')).json();

  // The app gives a new user a random ID. This one is known before, so the test data was loaded.
  expect(user).toMatchObject({ id: idOf(1, 'main'), login: 'pretend-a@example.com' });
});