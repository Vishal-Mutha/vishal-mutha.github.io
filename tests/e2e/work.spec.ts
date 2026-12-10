import fs from 'node:fs';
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

test('note detection page: video first, then the description', async ({ page }) => {
  await page.goto('/work/note-detection-machine/');
  await expect(page.getByText('TSEC Tech-a-Thon 2024', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('1st place').first()).toBeVisible();
  const play = page.getByRole('button', { name: /Play video/ });
  const order = await page.evaluate(() => {
    const at = (el: Element | null) => (el ? [...document.querySelectorAll('*')].indexOf(el) : -1);
    return [at(document.querySelector('[data-youtube] button')), at(document.querySelector('.prose'))];
  });
  expect(order[0]).toBeGreaterThan(-1);
  expect(order[0]).toBeLessThan(order[1]);
  await expect(page.locator('iframe')).toHaveCount(0);
  await play.click();
  await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/8mYdH9kHAQE"]')).toHaveCount(1);
});

test('pages without a wiring diagram have no wiring section', async ({ page }) => {
  await page.goto('/work/esp32s3-foc-bldc/');
  await expect(page.getByRole('heading', { name: "How it's wired" })).toHaveCount(0);
});

// runs against the first exported diagram in src/assets/wiring, once there is one
const diagram = fs.readdirSync('src/assets/wiring').find((f) => /\.(svg|png|webp|jpe?g)$/.test(f));
const diagramSlug = diagram?.replace(/\.[^.]+$/, '');

test('a wiring diagram sits after the description, fits a phone and opens full size', async ({ page }) => {
  test.skip(!diagramSlug, 'no wiring diagram exported yet');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/work/${diagramSlug}/`);
  const heading = page.getByRole('heading', { name: "How it's wired" });
  await expect(heading).toBeVisible();
  expect(await page.evaluate(() => {
    const all = [...document.querySelectorAll('*')];
    return all.indexOf(document.querySelector('.prose')!) < all.indexOf(document.querySelector('[data-map]')!);
  })).toBe(true);
  await expect(page.locator('[data-map] .wiring__frame img')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: 'View full size' }).click();
  await expect(page.locator('dialog[open] img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});
