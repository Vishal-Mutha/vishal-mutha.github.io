import { test, expect } from '@playwright/test';

test('work page filters by kind', async ({ page }) => {
  await page.goto('/work/');
  const cards = page.locator('[data-cards] > li:visible');
  const all = await cards.count();
  await page.getByRole('button', { name: /^Experience/ }).click();
  await expect(page.getByRole('button', { name: /^Experience/ })).toHaveAttribute('aria-pressed', 'true');
  const exp = await cards.count();
  expect(exp).toBeGreaterThan(0);
  expect(exp).toBeLessThan(all);
  for (const t of await cards.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.type))) expect(t).toBe('experience');
});

test('a work card opens its page, which reads like a diary entry', async ({ page }) => {
  await page.goto('/work/');
  await page.getByRole('link', { name: /ESP32-S3 FOC motor driver/ }).click();
  await expect(page).toHaveURL(/\/work\/esp32s3-foc-bldc\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ESP32-S3 FOC motor driver');
  await expect(page.getByRole('heading', { name: 'How it went' })).toBeVisible();
  await expect(page.locator('.log__step').first()).toContainText('Schematic');
  await expect(page.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', /github\.com/);
  await expect(page.locator('a[rel="next"]')).toBeVisible();
  await page.getByRole('link', { name: 'All work' }).click();
  await expect(page).toHaveURL(/\/work\/$/);
});

test('notebook lists entries newest first, grouped by year', async ({ page }) => {
  await page.goto('/notebook/');
  const years = await page.locator('.year__label').allTextContents();
  expect(years.length).toBeGreaterThan(1);
  expect([...years].sort().reverse()).toEqual(years);
  await expect(page.locator('.log__entry a').first()).toHaveAttribute('href', /^\/work\//);
});

test('work page is grouped into sections, and empty sections hide when filtering', async ({ page }) => {
  await page.goto('/work/');
  for (const name of ['Hackathon builds', 'SRA projects', 'Internships', 'Side quests']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  const hack = page.locator('[data-group]', { has: page.getByRole('heading', { name: 'Hackathon builds' }) });
  await expect(hack.getByRole('link', { name: /Indian note detection machine/ })).toBeVisible();
  await page.getByRole('button', { name: /^Experience/ }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Hackathon builds' })).toBeHidden();
  await expect(page.getByRole('heading', { level: 2, name: 'Internships' })).toBeVisible();
});
