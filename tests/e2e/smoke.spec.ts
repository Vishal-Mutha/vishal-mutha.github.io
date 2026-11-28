import { test, expect } from '@playwright/test';

test('home renders with pcb theme', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Vishal Mutha/);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(11, 13, 12)');
});
