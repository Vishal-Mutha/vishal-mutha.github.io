import { test, expect, type Page } from '@playwright/test';

const firstX = (page: Page, row: string) =>
  page.locator(`[data-row="${row}"] [data-tile]`).first().evaluate((el) => el.getBoundingClientRect().left);

test('two brick-offset rows on desktop', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-row="a"]')).toBeVisible();
  await expect(page.locator('[data-row="b"]')).toBeVisible();
  const w = await page.locator('[data-row="a"] [data-tile]').first().evaluate((el) => el.getBoundingClientRect().width);
  const diff = Math.abs((await firstX(page, 'a')) - (await firstX(page, 'b')));
  expect(Math.abs(diff - w / 2)).toBeLessThan(30);
});

test('belt moves right to left', async ({ page }) => {
  await page.goto('/');
  const a = await firstX(page, 'a');
  await page.waitForTimeout(1000);
  expect(await firstX(page, 'a')).toBeLessThan(a);
});

test('hovering a tile pauses its row', async ({ page }) => {
  await page.goto('/');
  // the pointer reaches the row before it can land on a tile, which stops the tape
  await page.locator('[data-row="a"]').hover();
  await page.locator('[data-row="a"] [data-tile]').nth(1).hover();
  const state = await page.locator('[data-row="a"] .belt__track').evaluate((el) => getComputedStyle(el).animationPlayState);
  expect(state).toBe('paused');
});

test('clicking a tile opens its work page', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-row="a"]').hover();
  const tile = page.locator('[data-row="a"] [data-tile]').nth(1);
  const href = await tile.getAttribute('href');
  await tile.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test('filtering to experience keeps both rows full and only shows experience', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Experience' }).click();
  await expect(page.getByRole('button', { name: 'Experience' })).toHaveAttribute('aria-pressed', 'true');
  for (const row of ['a', 'b']) {
    const types = await page.locator(`[data-row="${row}"] [data-tile]`).evaluateAll((ts) => ts.map((t) => t.getAttribute('data-type')));
    expect(new Set(types)).toEqual(new Set(['experience']));
    expect(await page.locator(`[data-row="${row}"] [data-tile]:not([data-copy])`).count()).toBeGreaterThanOrEqual(8);
  }
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('single swipeable row without page overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-row="b"]')).toBeHidden();
    await expect(page.locator('[data-row="a"]')).toBeHidden();
    await expect(page.locator('[data-row="m"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('belt does not animate', async ({ page }) => {
    await page.goto('/');
    const n = await page.evaluate(() => document.getAnimations().filter((a) => ((a.effect as KeyframeEffect)?.target as Element)?.closest?.('[data-belt]')).length);
    expect(n).toBe(0);
  });
});
