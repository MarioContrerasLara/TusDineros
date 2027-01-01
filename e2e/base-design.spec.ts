import process from 'node:process';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const environment = process.env.E2E_ENVIRONMENT ?? 'LOCAL';

// Every page, with its title in English and Spanish.
const pages = [
  { path: '/', en: 'Overview', es: 'Resumen' },
  { path: '/holdings', en: 'Holdings', es: 'Cartera' },
  { path: '/transactions', en: 'Transactions', es: 'Movimientos' },
  { path: '/accounts', en: 'Accounts', es: 'Cuentas' },
  { path: '/settings', en: 'Settings', es: 'Ajustes' },
  { path: '/settings/building-blocks', en: 'Building blocks', es: 'Componentes' },
  { path: '/does-not-exist', en: 'Page not found', es: 'Página no encontrada' },
] as const;

const phone = { width: 360, height: 740 };
const computer = { width: 1280, height: 800 };
const sizes = { phone, tablet: { width: 768, height: 1024 }, computer };

const background = { light: 'rgb(255, 255, 255)', dark: 'rgb(16, 23, 29)' };
const opposite = { light: 'dark', dark: 'light' } as const;

// Nothing here may depend on the computer that runs the tests.
test.use({ locale: 'en-GB', colorScheme: 'light', viewport: computer });

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const menu = (page: Page) => page.getByRole('navigation');
const colour = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

// What the browser remembers from an earlier visit.
async function remembered(page: Page, choices: Record<string, string>) {
  await page.addInitScript((given) => {
    for (const [name, value] of Object.entries(given)) localStorage.setItem(name, value);
  }, choices);
}

test.describe('every page', () => {
  for (const [size, viewport] of Object.entries(sizes)) {
    for (const language of ['en', 'es'] as const) {
      for (const appearance of ['light', 'dark'] as const) {
        test(`works on a ${size}, in ${language} and ${appearance}`, async ({ page }, info) => {
          test.slow();
          await page.setViewportSize(viewport);
          // The browser asks for the other language and appearance: the user's choice must win.
          await page.emulateMedia({ colorScheme: opposite[appearance] });
          await remembered(page, { language, appearance });
          const own = new URL(info.project.use.baseURL ?? '').origin;
          const elsewhere: string[] = [];
          page.on('request', (request) => {
            const url = new URL(request.url());
            if (url.protocol.startsWith('http') && url.origin !== own) elsewhere.push(url.href);
          });

          for (const { path, [language]: name } of pages) {
            await page.goto(path);
            await expect(title(page, name)).toBeVisible();
            await expect(page).toHaveTitle(`${name} · TusDineros`);
            await expect(page.locator('html')).toHaveAttribute('lang', language);
            expect(await colour(page)).toBe(background[appearance]);
            await expect(page.getByRole('banner').getByText(environment)).toBeVisible();
            await expect(page.getByRole('group').first()).toBeVisible();

            const sideways = await page.evaluate(() => {
              const { scrollWidth, clientWidth } = document.documentElement;
              return scrollWidth - clientWidth;
            });
            expect(sideways, `${path} scrolls sideways`).toBe(0);

            const { violations } = await new AxeBuilder({ page }).analyze();
            const problems = violations.map(({ id, nodes }) => [id, nodes.map((n) => n.html)]);
            expect(problems, `accessibility of ${path}`).toEqual([]);
          }

          const typeface = await page.evaluate(() =>
            document.fonts.check('16px "Inter Variable"', 'Aa€'),
          );
          expect(typeface, 'Inter is loaded').toBe(true);
          expect(elsewhere, 'requests to other sites').toEqual([]);
        });
      }
    }
  }
});

test('pages forbid Cloudflare to add its analytics script, and large files stay compressed', async ({
  page,
}) => {
  const script = page.waitForResponse(/\/assets\/.*\.js$/);
  for (const path of ['/', '/settings', '/does-not-exist']) {
    const response = await page.goto(path);
    expect(response?.headers()['cache-control'], path).toContain('no-transform');
  }
  expect((await script).headers()['cache-control']).not.toContain('no-transform');
});

test.describe('language', () => {
  for (const [locale, name] of [
    ['es-ES', 'Resumen'],
    ['en-GB', 'Overview'],
    ['fr-FR', 'Overview'],
  ] as const) {
    test.describe(`in a browser that prefers ${locale}`, () => {
      test.use({ locale });
      test(`the first visit shows ${name}`, async ({ page }) => {
        await page.goto('/');
        await expect(title(page, name)).toBeVisible();
      });
    });
  }

  test('changes the whole page at once, keeps what was typed, and survives a reload', async ({
    page,
  }) => {
    await page.goto('/settings/building-blocks');
    await page.getByLabel('Asset').fill('An invented asset');

    await page.getByRole('button', { name: 'Español' }).click();

    await expect(title(page, 'Componentes')).toBeVisible();
    await expect(menu(page).getByRole('link', { name: 'Cartera' })).toBeVisible();
    await expect(page.getByLabel('Activo')).toHaveValue('An invented asset');
    await expect(page.getByText('1.234,50 €')).toBeVisible();
    await page.reload();
    await expect(title(page, 'Componentes')).toBeVisible();
  });
});

test.describe('appearance', () => {
  test('follows the device until the user chooses, and the choice survives a reload', async ({
    page,
  }) => {
    await page.goto('/settings');
    const choice = (name: string) => page.getByRole('button', { name, exact: true });
    await expect(choice('Same as device')).toHaveAttribute('aria-pressed', 'true');
    expect(await colour(page)).toBe(background.light);
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(await colour(page)).toBe(background.dark);

    await choice('Light').click();
    expect(await colour(page)).toBe(background.light);
    await page.reload();
    await expect(choice('Light')).toHaveAttribute('aria-pressed', 'true');
    expect(await colour(page)).toBe(background.light);

    await choice('Same as device').click();
    expect(await colour(page)).toBe(background.dark);
  });

  test('is right before the code of the app has loaded', async ({ page }) => {
    await remembered(page, { appearance: 'dark' });
    await page.route('**/assets/*.js', (route) => route.abort());

    await page.goto('/');

    await expect(page.getByRole('heading')).toHaveCount(0);
    expect(await colour(page)).toBe(background.dark);
  });
});

test('the app works, without remembering, when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) {
      const get = () => {
        throw new DOMException('blocked', 'SecurityError');
      };
      Object.defineProperty(window, name, { get });
    }
  });
  await page.goto('/settings');

  await page.getByRole('button', { name: 'Dark' }).click();
  await page.getByRole('button', { name: 'Español' }).first().click();
  await menu(page).getByRole('link', { name: 'Cuentas' }).click();

  await expect(title(page, 'Cuentas')).toBeVisible();
  expect(await colour(page)).toBe(background.dark);
});

test.describe('with only the keyboard', () => {
  // What has the focus, and whether the user can see it: with an outline, and not behind the menu.
  const focused = (page: Page) =>
    page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const { outlineStyle, outlineWidth } = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + Math.min(box.height / 2, 20);
      const onTop = document.elementFromPoint(x, y);
      return {
        name: element.getAttribute('aria-label') ?? element.textContent ?? '',
        outlined: outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2,
        inFront: element.contains(onTop) || Boolean(onTop?.contains(element)),
      };
    });

  for (const [size, viewport] of Object.entries({ phone, computer })) {
    test(`the focus is always visible on a ${size}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/settings/building-blocks');
      await expect(page.getByRole('button', { name: 'Add account' })).toBeVisible();

      const names: string[] = [];
      for (let stop = 0; stop < 40; stop += 1) {
        await page.keyboard.press('Tab');
        const now = await focused(page);
        if (!now) break;
        expect(now, `stop ${stop + 1}`).toMatchObject({ outlined: true, inFront: true });
        names.push(now.name);
      }

      // From the first section in the menu to the last button of the page.
      expect(names[0]).toBe('Overview');
      expect(names.at(-1)).toBe('Add account');
    });
  }

  test('the menu opens a section, and the focus moves to its title', async ({ page }) => {
    await page.goto('/');
    await expect(title(page, 'Overview')).toBeVisible();

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(menu(page).getByRole('link', { name: 'Holdings' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(title(page, 'Holdings')).toBeFocused();
    const current = menu(page).locator('[aria-current="page"]');
    await expect(current).toHaveText('Holdings');

    // The next stop is the language switch.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(title(page, 'Cartera')).toBeVisible();
  });
});

test('going back and reloading stay in the right section', async ({ page }) => {
  await page.goto('/');
  await menu(page).getByRole('link', { name: 'Transactions' }).click();
  await expect(title(page, 'Transactions')).toBeVisible();
  await menu(page).getByRole('link', { name: 'Accounts' }).click();
  await expect(title(page, 'Accounts')).toBeVisible();

  await page.goBack();
  await expect(title(page, 'Transactions')).toBeVisible();
  await page.reload();
  await expect(title(page, 'Transactions')).toBeVisible();
  await expect(page).toHaveURL('/transactions');
});

test('an unknown address leads back to Overview', async ({ page }) => {
  await page.goto('/holdings/does-not-exist');
  await expect(title(page, 'Page not found')).toBeVisible();

  await page.getByRole('link', { name: 'Go to Overview' }).click();

  await expect(title(page, 'Overview')).toBeVisible();
  await expect(page).toHaveURL('/');
});