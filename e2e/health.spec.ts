import process from 'node:process';
import { expect, test } from '@playwright/test';

test.use({ locale: 'en-GB' });

test('Settings shows what runs where, and that the server and database work', async ({ page }) => {
  await page.goto('/settings');

  const about = page.getByRole('status');
  await expect(about).toHaveText(
    `Environment${process.env.E2E_ENVIRONMENT ?? 'LOCAL'}` +
      `Version${process.env.E2E_VERSION ?? 'temporary copy'}` +
      'ServerWorkingDatabaseWorking',
  );
});