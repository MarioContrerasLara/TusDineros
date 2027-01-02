import process from 'node:process';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { idOf } from '../test-data/random.ts';

const deployed = Boolean(process.env.E2E_BASE_URL);

test.use({ locale: 'en-GB', colorScheme: 'light', viewport: { width: 1280, height: 800 } });

// On DEV other tests, and earlier runs, use the same user. So each test has a bank of its own, and
// removes it at the end.
const newBank = () => `Test bank ${Math.random().toString(36).slice(2, 10)}`;

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const button = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name });
// The part of the list that belongs to a bank.
const at = (page: Page, bank: string) =>
  page.locator('section', { has: page.getByRole('heading', { level: 2, name: bank }) });

async function add(page: Page, bank: string, type: string, lastFour = '') {
  await page.goto('/accounts/new');
  await page.getByLabel('Bank or broker').selectOption({ label: 'Another one' });
  await page.getByLabel('Name of the bank or broker').fill(bank);
  await button(page, type).click();
  await page.getByLabel(/^Last 4/).fill(lastFour);
  await button(page, 'Add account').click();
  await expect(at(page, bank)).toBeVisible();
}

async function open(page: Page, bank: string, account: RegExp) {
  await page.goto('/accounts');
  await at(page, bank).getByRole('link', { name: account }).click();
  await expect(button(page, 'Save')).toBeVisible();
}

async function askToRemove(page: Page) {
  await button(page, 'Delete account').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete account' }).click();
}

async function remove(page: Page) {
  await askToRemove(page);
  await expect(title(page, 'Accounts')).toBeVisible();
}

test('a broker with its cash, from adding it to deleting it', async ({ page }) => {
  test.slow();
  const bank = newBank();
  const closedHere = () => at(page, 'Closed').getByRole('link', { name: bank });

  await add(page, bank, 'Investments', '4821');
  await expect(at(page, bank).getByRole('link')).toHaveText([/^Investments.*4821$/, /^Cash$/]);

  await open(page, bank, /^Cash/);
  await page.getByLabel('Name (optional)').fill('Everyday');
  await button(page, 'Save').click();
  await expect(at(page, bank).getByRole('link', { name: /^Everyday/ })).toBeVisible();

  await open(page, bank, /^Everyday/);
  await button(page, 'Close account').click();
  await expect(page.getByRole('alert')).toHaveText(
    'These accounts pay from it: Investments. Close them first.',
  );
  await askToRemove(page);
  await expect(page.getByRole('alert')).toHaveText(
    'These accounts pay from it: Investments. Delete them first.',
  );

  for (const account of [/^Investments/, /^Everyday/]) {
    await open(page, bank, account);
    await button(page, 'Close account').click();
    await expect(title(page, 'Accounts')).toBeVisible();
  }
  await page.reload();
  await expect(closedHere()).toHaveCount(2);
  await expect(at(page, bank)).toHaveCount(0);

  await closedHere().filter({ hasText: 'Investments' }).click();
  await button(page, 'Reopen account').click();
  await expect(at(page, bank).getByRole('link')).toHaveCount(2);

  await open(page, bank, /^Investments/);
  await remove(page);
  await open(page, bank, /^Everyday/);
  await remove(page);
  await expect(page.getByText(bank)).toHaveCount(0);
});

test('a full account number never leaves the browser', async ({ page }) => {
  const bank = newBank();
  const sent: string[] = [];
  page.on('request', (request) => sent.push(request.url() + (request.postData() ?? '')));

  await add(page, bank, 'Savings', 'ES00 1111 2222 3333 4444 4821');

  await expect(at(page, bank).getByRole('link')).toHaveText(/Ending in 4821$/);
  expect(sent.filter((text) => text.includes('4821'))).toHaveLength(1);
  for (const part of ['ES00', '1111', '4444']) expect(sent.join()).not.toContain(part);

  await open(page, bank, /^Savings/);
  await remove(page);
});

test('with only the keyboard', async ({ page }) => {
  const bank = newBank();
  const tab = () => page.keyboard.press('Tab');
  await page.goto('/accounts/new');
  await page.getByLabel('Bank or broker').focus();
  await page.keyboard.type('Another');
  await tab();
  await page.keyboard.type(bank);
  for (const type of ['Investments', 'Cash', 'Savings']) {
    await tab();
    await expect(button(page, type)).toBeFocused();
  }
  await page.keyboard.press('Space');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  // Enter in a field sends the form.
  await page.keyboard.press('Enter');
  await expect(at(page, bank).getByRole('link')).toHaveText('Savings');
  await expect(title(page, 'Accounts')).toBeFocused();

  await open(page, bank, /^Savings/);
  await button(page, 'Delete account').focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Delete Savings?' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button(page, 'Delete account')).toBeFocused();

  await page.keyboard.press('Enter');
  await tab();
  await page.keyboard.press('Enter');
  await expect(page.getByText(bank)).toHaveCount(0);
});

for (const appearance of ['light', 'dark'] as const) {
  test(`forms on a phone fill the screen and are accessible, in ${appearance}`, async ({
    page,
  }) => {
    const bank = newBank();
    await page.emulateMedia({ colorScheme: appearance });
    await page.setViewportSize({ width: 360, height: 740 });
    const check = async (what: string) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const problems = violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)]);
      expect(problems, what).toEqual([]);
      const sideways = await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      });
      expect(sideways, `${what} scrolls sideways`).toBe(0);
    };

    await page.goto('/accounts/new');
    await expect(title(page, 'Add account')).toBeVisible();
    await expect(page.getByRole('navigation')).toBeHidden();
    await button(page, 'Add account').click();
    await expect(page.getByText('Choose a bank or broker.')).toBeVisible();
    await check('the form with an error');
    await page.getByRole('link', { name: 'Close' }).click();
    await expect(page.getByRole('navigation')).toBeVisible();

    await page.getByRole('link', { name: 'Add', exact: true }).click();
    await expect(title(page, 'Add account')).toBeVisible();
    await page.goBack();
    await expect(title(page, 'Accounts')).toBeVisible();

    await add(page, bank, 'Savings');
    await open(page, bank, /^Savings/);
    await check('the page of an account');
    await button(page, 'Delete account').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await check('the question before deleting');
    await page.keyboard.press('Escape');
    await remove(page);
  });
}

test.describe('in the temporary copy', () => {
  test.skip(deployed, 'pretend users exist only in the temporary copy');
  const funds = `/accounts/${idOf(1, 'shared-cash-2')}`;

  test('the main user sees the invented accounts', async ({ page }) => {
    await page.goto('/accounts');
    await expect(at(page, 'Village bank').getByRole('link')).toHaveText(/Holidays.*7315$/);
    await expect(at(page, `Caja "El Ñandú" d'Alcoi & <b>Söhne</b>`)).toBeVisible();
    await page.goto(funds);
    await expect(title(page, 'Fondos')).toBeVisible();
  });

  test('another user has none of them, and cannot open one', async ({ browser }) => {
    const other = await browser.newPage({ extraHTTPHeaders: { 'X-Pretend-User': 'b' } });
    await other.goto('/accounts');
    await expect(other.getByText('No accounts yet')).toBeVisible();
    await other.goto(funds);
    await expect(title(other, 'Page not found')).toBeVisible();
    await other.close();
  });
});