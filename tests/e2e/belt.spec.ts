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
    // rows stay full (padding repeats are hidden copies, not extra real tiles)
    expect(await page.locator(`[data-row="${row}"] [data-tile]`).count()).toBeGreaterThanOrEqual(24);
    expect(await page.locator(`[data-row="${row}"] [data-tile]:not([data-copy])`).count()).toBe(1);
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

test.describe('final review fixes', () => {
  test.describe('reduced motion with a small filter', () => {
    test.use({ reducedMotion: 'reduce' });
    test('padding repeats are hidden and not focusable', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Experience' }).click();
      expect(await page.locator('[data-row="a"] [data-tile]:visible').count()).toBe(1);
      expect(await page.locator('[data-row="b"] [data-tile]:visible').count()).toBe(1);
      const focusable = await page.locator('[data-row="a"] [data-tile]:not([tabindex="-1"]), [data-row="b"] [data-tile]:not([tabindex="-1"])').count();
      expect(focusable).toBe(2);
    });
  });

  test.describe('very wide screen', () => {
    test.use({ viewport: { width: 2560, height: 1200 } });
    test('each loop period covers the whole viewport, even with a 2-item filter', async ({ page }) => {
      await page.goto('/');
      for (const filter of ['All', 'Experience']) {
        await page.getByRole('button', { name: filter, exact: true }).click();
        for (const row of ['a', 'b']) {
          const ok = await page.locator(`[data-row="${row}"] .belt__track`).evaluate((t) => {
            const offset = -parseFloat(getComputedStyle(t).marginLeft) || 0;
            return t.scrollWidth / 2 - offset >= innerWidth;
          });
          expect(ok, `${filter} row ${row}`).toBe(true);
        }
      }
    });
  });

  test('the loop period is a whole number of tiles, so the seam does not jump', async ({ page }) => {
    await page.goto('/');
    const r = await page.locator('[data-row="a"] .belt__track').evaluate((t) => {
      const tiles = t.querySelectorAll('[data-tile]');
      const pitch = tiles[1].getBoundingClientRect().left - tiles[0].getBoundingClientRect().left;
      return { half: t.getBoundingClientRect().width / 2, period: (tiles.length / 2) * pitch };
    });
    expect(Math.abs(r.half - r.period)).toBeLessThan(1);
  });
});
