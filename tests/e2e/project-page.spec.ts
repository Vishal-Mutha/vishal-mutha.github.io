import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const slugs = fs.readdirSync('src/content/work').filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));

test('every work entry has a page', async ({ request }) => {
  for (const slug of slugs) {
    const res = await request.get(`/work/${slug}/`);
    expect(res.status(), slug).toBe(200);
  }
});

test('a project page shows its stages in build order', async ({ page }) => {
  await page.goto('/work/esp32s3-foc-bldc/');
  await expect(page.locator('h1')).toHaveText('ESP32-S3 FOC motor driver');
  await expect(page.locator('.stage__name')).toHaveText(['Schematic', 'Layout', 'Bring-up', 'Firmware and test']);
});

test('an entry without stages shows no empty stage headings', async ({ page }) => {
  await page.goto('/work/sra-electronics-head/');
  await expect(page.locator('.stage')).toHaveCount(0);
  await expect(page.locator('.stages')).toHaveCount(0);
});

test('page links back to the work belt and on to the next entry', async ({ page }) => {
  await page.goto('/work/esp32s3-foc-bldc/');
  await expect(page.getByRole('link', { name: 'All work' })).toHaveAttribute('href', '/#work');
  await expect(page.locator('a[rel="next"]')).toHaveCount(1);
});

test('unknown pages get a 404 with a way home', async ({ page }) => {
  const res = await page.goto('/work/does-not-exist/');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to the homepage' })).toBeVisible();
});
