import process from 'node:process';
import { expect, test } from '@playwright/test';

test('the app loads, and shows that the server and database work', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'TusDineros' })).toBeVisible();
  await expect(page.getByText('Server: OK')).toBeVisible();
  await expect(page.getByText('Database: OK')).toBeVisible();
  const environment = process.env.E2E_ENVIRONMENT ?? 'LOCAL';
  await expect(page.getByText(`Environment: ${environment}`)).toBeVisible();
  const version = process.env.E2E_VERSION ?? 'temporary copy';
  await expect(page.getByText(`Version: ${version}`)).toBeVisible();
});