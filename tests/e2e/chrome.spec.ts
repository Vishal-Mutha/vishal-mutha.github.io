import { test, expect } from '@playwright/test';

test('header nav pads link to main sections', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page.locator('header nav a.pad').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs).toEqual(['#work', '#kicad', '#about', '#contact']);
});

test('hero states the role and offers the three actions', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Vishal Mutha');
  const hero = page.locator('.hero');
  await expect(hero.getByRole('link', { name: 'View work' })).toHaveAttribute('href', '#work');
  await expect(hero.getByRole('link', { name: 'Résumé' })).toHaveAttribute('href', '/resume.pdf');
  await expect(hero.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
});

test('background is sparse and faint', async ({ page }) => {
  await page.goto('/');
  const count = await page.locator('.bg [data-part]').count();
  expect(count).toBeGreaterThanOrEqual(15);
  expect(count).toBeLessThanOrEqual(20);
  const opacity = Number(await page.locator('.bg').evaluate((el) => getComputedStyle(el).opacity));
  expect(opacity).toBeGreaterThanOrEqual(0.04);
  expect(opacity).toBeLessThanOrEqual(0.07);
});

test('scrolling lights the via of the section reached', async ({ page }) => {
  await page.goto('/');
  const via = page.locator('#about .via');
  await expect(via).not.toHaveClass(/via--lit/);
  await page.locator('#about').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById('about')!.scrollIntoView({ block: 'start' }));
  await expect(via).toHaveClass(/via--lit/);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('trace drawn fully and background still', async ({ page }) => {
    await page.goto('/');
    const offset = await page.locator('.spine path.spine__trace').evaluate((p) => getComputedStyle(p).strokeDashoffset);
    expect(parseFloat(offset)).toBe(0);
    const running = await page.evaluate(() =>
      document.getAnimations().filter((a) => (a.effect as KeyframeEffect)?.target instanceof Element && ((a.effect as KeyframeEffect).target as Element).closest('.bg')).length,
    );
    expect(running).toBe(0);
  });
});
