import process from 'node:process';
import { expect, test } from '@playwright/test';

test.use({ locale: 'en-GB' });

test('Settings shows what runs where, and that the server and database work', async ({ page }) => {
  await page.goto('/settings');

  const settings = page.getByRole('main');
  await expect(settings.getByText('Server and database OK')).toBeVisible();
  const environment = process.env.E2E_ENVIRONMENT ?? 'LOCAL';
  await expect(settings.getByText(`Environment ${environment}`)).toBeVisible();
  const version = process.env.E2E_VERSION ?? 'temporary copy';
  await expect(settings.getByText(`Version ${version}`)).toBeVisible();
});