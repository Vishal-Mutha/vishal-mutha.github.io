import { test, expect, type Page } from '@playwright/test';

const realIds = (page: Page) =>
  page.locator('[data-belt] [data-tile]:not([data-copy])').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
const trackState = (page: Page, row: string) =>
  page.locator(`[data-row="${row}"] .belt__track`).evaluate((el) => getComputedStyle(el).animationPlayState);
const firstX = (page: Page, row: string) =>
  page.locator(`[data-row="${row}"] [data-tile]`).first().evaluate((el) => el.getBoundingClientRect().left);

test('two rows of photos move right to left', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-belt]')).toHaveClass(/is-ready/);
  const a = await firstX(page, 'a');
  await page.waitForTimeout(800);
  expect(await firstX(page, 'a')).toBeLessThan(a);
  expect(await page.locator('[data-row="b"] [data-tile]').count()).toBeGreaterThan(1);
});

test('bricks take the shape of their photo', async ({ page }) => {
  await page.goto('/');
  const widths = await page.locator('[data-row="a"] [data-tile]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
  const height = await page.locator('[data-row="a"] [data-tile]').first().evaluate((e) => e.getBoundingClientRect().height);
  for (const w of widths) {
    expect(w).toBeGreaterThanOrEqual(Math.floor(height * 0.6));
    expect(w).toBeLessThanOrEqual(Math.ceil(height * 1.9));
  }
});

test('the order is shuffled on each visit, and every item is still there', async ({ page }) => {
  const orders = new Set<string>();
  let sorted = '';
  for (let i = 0; i < 4; i++) {
    await page.goto('/');
    await expect(page.locator('[data-belt]')).toHaveClass(/is-ready/);
    const ids = await realIds(page);
    orders.add(ids.join('|'));
    const s = [...ids].sort().join('|');
    if (sorted) expect(s).toBe(sorted);
    sorted = s;
  }
  expect(orders.size).toBeGreaterThan(1);
});

test('hovering anywhere on the belt stops both rows', async ({ page }) => {
  await page.goto('/');
  expect(await trackState(page, 'a')).toBe('running');
  await page.locator('[data-row="b"]').hover();
  expect(await trackState(page, 'a')).toBe('paused');
  expect(await trackState(page, 'b')).toBe('paused');
  await page.mouse.move(5, 5);
  expect(await trackState(page, 'a')).toBe('running');
});

test('clicking a photo opens it big, with arrows, a link to the project and Esc to close', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-row="a"]').hover();
  await page.locator('[data-row="a"] [data-tile]:not([data-copy])').first().click();
  const box = page.locator('[data-lightbox]');
  await expect(box).toBeVisible();
  await expect(box.locator('[data-lb-media] img, [data-lb-media] video')).toBeVisible();
  await expect(box.getByRole('link', { name: /^Read about / })).toHaveAttribute('href', /^\/work\/[\w-]+\/$/);
  const count = box.locator('[data-lb-count]');
  const first = await count.textContent();
  await page.keyboard.press('ArrowRight');
  await expect(count).not.toHaveText(first!);
  await page.keyboard.press('ArrowLeft');
  await expect(count).toHaveText(first!);
  expect(await trackState(page, 'a')).toBe('paused'); // stays still behind the photo
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
});

test('after closing a photo with the mouse, the belt moves again', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-row="a"]').hover();
  await page.locator('[data-row="a"] [data-tile]:not([data-copy])').first().click();
  await page.locator('[data-lightbox]').getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('[data-lightbox]')).toBeHidden();
  await page.mouse.move(5, 5);
  expect(await trackState(page, 'a')).toBe('running');
});

test('copies of photos are hidden from screen readers and the tab order', async ({ page }) => {
  await page.goto('/');
  const copies = page.locator('[data-tile][data-copy]');
  expect(await copies.count()).toBeGreaterThan(0);
  await expect(copies.first()).toHaveAttribute('aria-hidden', 'true');
  await expect(copies.first()).toHaveAttribute('tabindex', '-1');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('the belt holds still and shows each photo once', async ({ page }) => {
    await page.goto('/');
    const anim = await page.locator('[data-row="a"] .belt__track').evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe('none');
    await expect(page.locator('[data-tile][data-copy]').first()).toBeHidden();
  });
});
