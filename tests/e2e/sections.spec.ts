import { test, expect } from '@playwright/test';

test('process shows the five build steps in order', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#process .process__name')).toHaveText([
    'Schematic', 'Layout', 'Assembly', 'Bring-up', 'Firmware and AI test',
  ]);
});

test('timeline lists experience and recognition newest first, linking to pages', async ({ page }) => {
  await page.goto('/');
  const items = page.locator('#experience .timeline__item');
  await expect(items).toHaveCount(4);
  const hrefs = await items.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs).toEqual([
    '/work/eyecandy-robotics/',
    '/work/workshops-250/',
    '/work/kdail-uwb-rtls/',
    '/work/sra-electronics-head/',
  ]);
});

test('about has the bio and skill groups', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#about')).toContainText('VJTI');
  await expect(page.locator('#about .skills__group')).toHaveCount(4);
});

test('contact offers email, LinkedIn, GitHub and a working résumé', async ({ page, request }) => {
  await page.goto('/');
  const c = page.locator('#contact');
  await expect(c.locator('a[href^="mailto:vdmutha_b23@el.vjti.ac.in"]').first()).toBeVisible();
  await expect(c.locator('a[href="https://github.com/Vishal-Mutha"]')).toBeVisible();
  await expect(c.locator('a[href^="https://linkedin.com/in/vishal-mutha-"]')).toBeVisible();
  await expect(c.locator('a[href="/resume.pdf"]')).toBeVisible();
  expect((await request.get('/resume.pdf')).status()).toBe(200);
});

test('footer carries fab notes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText('Fab notes');
});
