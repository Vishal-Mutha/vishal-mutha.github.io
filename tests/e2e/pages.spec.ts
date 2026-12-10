import { test, expect } from '@playwright/test';

const PAGES = [
  { path: '/', nav: undefined },
  { path: '/work/', nav: 'work' },
  { path: '/work/esp32s3-foc-bldc/', nav: 'work' },
  { path: '/boards/', nav: 'boards' },
  { path: '/notebook/', nav: 'notebook' },
  { path: '/about/', nav: 'about' },
  { path: '/contact/', nav: 'say hi' },
];

test('pages use the matte-black theme', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Vishal Mutha/);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(19, 18, 17)');
});

for (const { path, nav } of PAGES) {
  test(`${path} has one heading, marks its nav item, and logs no errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    const current = page.locator('header nav [aria-current="page"]');
    if (nav) await expect(current).toHaveText(nav);
    else await expect(current).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('home stays short: no more than about four screens on a laptop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(900 * 4);
});

test('home links to every other page', async ({ page }) => {
  await page.goto('/');
  for (const href of ['/work/', '/boards/', '/notebook/', '/about/', '/contact/']) {
    await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
  }
});

test('the copper line joining the home page links draws in', async ({ page }) => {
  await page.goto('/');
  const line = page.locator('main [data-trace]').first();
  await line.scrollIntoViewIfNeeded();
  await expect(line).toHaveClass(/is-drawn/);
});

test('404 page offers a way home', async ({ page }) => {
  await page.goto('/nope/');
  await expect(page.getByRole('link', { name: 'Back to the homepage' })).toBeVisible();
});

test('skip link jumps to the content', async ({ page }) => {
  await page.goto('/about/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const { path } of PAGES) {
    test(`${path} fits the screen`, async ({ page }) => {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
  test('menu opens and closes', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('header').getByRole('link', { name: 'notebook', exact: true });
    await expect(link).toBeHidden();
    await page.getByText('menu', { exact: true }).click();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/notebook\/$/);
  });
});

test('contact page copies the email address', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/contact/');
  await page.getByRole('button', { name: 'Copy address' }).click();
  await expect(page.getByText('copied!')).toBeVisible();
});
