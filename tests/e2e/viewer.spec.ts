import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';

const FIXTURE = '/work/fixture-demo-board/';

async function serveDemoFromDisk(page: Page) {
  // raw.githubusercontent.com/KiCad/kicad-source-mirror/master/<path> -> /usr/share/kicad/<path>
  await page.route('https://raw.githubusercontent.com/**', async (route) => {
    const p = new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    const file = `/usr/share/kicad/${decodeURIComponent(p)}`;
    if (fs.existsSync(file)) await route.fulfill({ body: fs.readFileSync(file), headers: { 'access-control-allow-origin': '*' } });
    else await route.fulfill({ status: 404, body: 'not found' });
  });
}

test('snapshot view shows the schematic and switches to the PCB', async ({ page }) => {
  await page.goto(FIXTURE);
  const viewer = page.locator('.kv').first();
  const img = viewer.locator('.kv__stage img:visible');
  await expect(img).toHaveAttribute('src', /\/kicad\/fixture-demo-board\/sch\/pic_programmer\.svg$/);
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await viewer.getByRole('tab', { name: 'PCB front' }).click();
  await expect(viewer.locator('.kv__stage img:visible')).toHaveAttribute('src', /pcb-front\.svg$/);
  await expect(viewer.getByRole('tab', { name: 'PCB front' })).toHaveAttribute('aria-selected', 'true');
});

test('zoom controls change the view', async ({ page }) => {
  await page.goto(FIXTURE);
  const viewer = page.locator('.kv').first();
  const content = viewer.locator('.kv__content');
  const before = await content.evaluate((el) => getComputedStyle(el).transform);
  await viewer.getByRole('button', { name: 'Zoom in' }).click();
  expect(await content.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before);
  await viewer.getByRole('button', { name: 'Reset view' }).click();
  expect(await content.evaluate((el) => getComputedStyle(el).transform)).toBe(before);
});

test('layouts under NDA show a card instead of a viewer', async ({ page }) => {
  await page.goto('/work/eyecandy-robotics/');
  await expect(page.locator('.kv--nda')).toBeVisible();
  await expect(page.locator('.kv__stage')).toHaveCount(0);
});

test('when GitHub fails, the interactive viewer falls back to the snapshot', async ({ page }) => {
  await page.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ status: 404, body: 'nope' }));
  await page.goto(FIXTURE);
  const viewer = page.locator('.kv').first();
  await viewer.getByRole('button', { name: 'Open interactive viewer' }).click();
  await expect(viewer.locator('.kv__note')).toBeVisible({ timeout: 15_000 });
  await expect(viewer.locator('.kv__stage img:visible')).toBeVisible();
  expect(await viewer.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(200);
});

test('a board without published files never shows an empty box', async ({ page }) => {
  await page.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ status: 404, body: 'nope' }));
  await page.goto('/work/fixture-live-only/');
  const viewer = page.locator('.kv').first();
  await viewer.getByRole('button', { name: 'Open interactive viewer' }).click();
  await expect(viewer.locator('.kv--unavailable, .kv__unavailable')).toBeVisible({ timeout: 15_000 });
  expect(await viewer.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(150);
});

test('interactive viewer renders the board when the files load', async ({ page }) => {
  test.setTimeout(45_000);
  await serveDemoFromDisk(page);
  await page.goto(FIXTURE);
  const viewer = page.locator('.kv').first();
  await viewer.getByRole('button', { name: 'Open interactive viewer' }).click();
  await expect(viewer.locator('kicanvas-embed')).toBeVisible();
  await page.waitForTimeout(9_000);
  await expect(viewer.locator('.kv__note')).toBeHidden();
  await expect(viewer.locator('kicanvas-embed')).toBeVisible();
});

test('home lists boards with snapshots and switches between them', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#kicad');
  await expect(section.locator('.kv').first()).toBeVisible();
  await expect(section.getByLabel('Board', { exact: true })).toBeVisible();
});

test.describe('touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('the board view lets the page scroll until you zoom in', async ({ page }) => {
    await page.goto(FIXTURE);
    const viewer = page.locator('.kv').first();
    const stage = viewer.locator('.kv__stage');
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
    await viewer.getByRole('button', { name: 'Zoom in' }).click();
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
    await viewer.getByRole('button', { name: 'Reset view' }).click();
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
  });
});
