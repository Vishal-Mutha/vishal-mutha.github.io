import { test, expect } from '@playwright/test';

const pages = ['/', '/work/esp32s3-foc-bldc/', '/work/eyecandy-robotics/'];

for (const width of [390, 768, 1440]) {
  test(`no horizontal page scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const url of pages) {
      await page.goto(url);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(sw, url).toBeLessThanOrEqual(width);
    }
  });
}

test('every image has an alt attribute', async ({ page }) => {
  for (const url of pages) {
    await page.goto(url);
    expect(await page.locator('img:not([alt])').count(), url).toBe(0);
  }
});

test('keyboard focus is visible', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const cs = getComputedStyle(el);
      return { tag: el.tagName, style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
    });
    expect(outline.tag).toBe('A');
    expect(outline.style).not.toBe('none');
    expect(outline.width).toBeGreaterThan(0);
  }
});

test('a skip link jumps past the header', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const first = page.locator(':focus');
  await expect(first).toHaveText('Skip to content');
  await expect(first).toBeVisible();
});

test('home page has no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.mouse.wheel(0, 4000);
  await page.waitForTimeout(800);
  expect(errors).toEqual([]);
});
