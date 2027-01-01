import process from 'node:process';
import { expect, test } from '@playwright/test';

const deployed = Boolean(process.env.E2E_BASE_URL);
// The test token on a deployment, or the first pretend user in a temporary copy.
const user = deployed
  ? (process.env.ACCESS_CLIENT_ID ?? '').toLowerCase()
  : 'pretend-a@example.com';

test.use({ locale: 'en-GB' });

test('Settings shows who is signed in, and a way to log out', async ({ page }) => {
  await page.goto('/settings');

  await expect(page.getByRole('heading', { name: 'Signed in as' })).toBeVisible();
  await expect(page.getByText(user)).toBeVisible();
  const logout = page.getByRole('link', { name: 'Log out' });
  await expect(logout).toHaveAttribute('href', '/cdn-cgi/access/logout');
});

test('each person sees only their own record', async ({ request }) => {
  test.skip(deployed, 'pretend users exist only in the temporary copy');
  const me = async (who: 'a' | 'b') =>
    (await request.get('/api/me', { headers: { 'X-Pretend-User': who } })).json();

  const first = await me('a');
  const second = await me('b');

  expect(first.login).toBe('pretend-a@example.com');
  expect(second.login).toBe('pretend-b@example.com');
  expect(second.id).not.toBe(first.id);
  // A second login is the same record.
  expect(await me('a')).toEqual(first);
});