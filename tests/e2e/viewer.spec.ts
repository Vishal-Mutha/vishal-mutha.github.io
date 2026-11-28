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

const visibleLayers = (page: Page) =>
  page.locator('[data-panel="pcb"] [data-layer-img]:visible').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.layerImg));

test('schematic view: every sheet can be opened from the sheet list', async ({ page }) => {
  await page.goto(FIXTURE);
  const kv = page.locator('[data-kv]').first();
  await expect(kv.getByRole('tab', { name: 'Schematic' })).toHaveAttribute('aria-selected', 'true');
  const img = kv.locator('[data-panel="sch"] [data-sheet-img]:visible');
  await expect(img).toHaveAttribute('src', /\/sch\/pic_programmer\.svg$/);
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await kv.getByRole('button', { name: 'pic sockets' }).click();
  await expect(kv.locator('[data-panel="sch"] [data-sheet-img]:visible')).toHaveAttribute('src', /pic_programmer-pic_sockets\.svg$/);
  await expect(kv.getByRole('button', { name: 'pic sockets' })).toHaveAttribute('aria-pressed', 'true');
});

test('PCB view: layers stack, toggle one by one, and follow the presets', async ({ page }) => {
  await page.goto(FIXTURE);
  const kv = page.locator('[data-kv]').first();
  await kv.getByRole('tab', { name: 'PCB layers' }).click();
  await expect(kv.locator('[data-panel="pcb"]')).toBeVisible();
  expect(await visibleLayers(page)).toEqual(['F.Cu', 'F.Mask', 'F.Silkscreen', 'Edge.Cuts']);

  await kv.getByLabel('Top copper').uncheck();
  expect(await visibleLayers(page)).not.toContain('F.Cu');
  await expect(kv.getByRole('button', { name: 'Top', exact: true })).toHaveAttribute('aria-pressed', 'false');

  await kv.getByRole('button', { name: 'Copper' }).click();
  expect(await visibleLayers(page)).toEqual(['B.Cu', 'F.Cu', 'Edge.Cuts']);

  await kv.getByRole('button', { name: 'Bottom' }).click();
  expect(await visibleLayers(page)).toEqual(['B.Silkscreen', 'B.Mask', 'B.Cu', 'Edge.Cuts']);
  await expect(kv.getByLabel('View from below')).toBeChecked();
  await expect(kv.locator('[data-board-stack]')).toHaveClass(/is-flipped/);

  await kv.getByRole('button', { name: 'All' }).click();
  expect((await visibleLayers(page)).length).toBe(7);
  await expect(kv.locator('[data-board-stack]')).not.toHaveClass(/is-flipped/);
  const loaded = await kv.locator('[data-layer-img]:visible').evaluateAll((els) => els.every((i) => (i as HTMLImageElement).naturalWidth > 0));
  expect(loaded).toBe(true);
});

test('3D view shows the KiCad render from two angles', async ({ page }) => {
  await page.goto(FIXTURE);
  const kv = page.locator('[data-kv]').first();
  await kv.getByRole('tab', { name: '3D' }).click();
  const img = kv.locator('[data-render-img]:visible');
  await expect(img).toHaveAttribute('alt', /from above/);
  await kv.getByRole('button', { name: 'At an angle' }).click();
  await expect(kv.locator('[data-render-img]:visible')).toHaveAttribute('alt', /at an angle/);
});

test('view tabs work with the arrow keys', async ({ page }) => {
  await page.goto(FIXTURE);
  const kv = page.locator('[data-kv]').first();
  await kv.getByRole('tab', { name: 'Schematic' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(kv.getByRole('tab', { name: 'PCB layers' })).toBeFocused();
  await expect(kv.getByRole('tab', { name: 'PCB layers' })).toHaveAttribute('aria-selected', 'true');
});

test('zoom controls change the view', async ({ page }) => {
  await page.goto(FIXTURE);
  const kv = page.locator('[data-kv]').first();
  const content = kv.locator('[data-panel="sch"] .kv__content');
  const before = await content.evaluate((el) => getComputedStyle(el).transform);
  await kv.locator('[data-panel="sch"]').getByRole('button', { name: 'Zoom in' }).click();
  expect(await content.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before);
  await kv.locator('[data-panel="sch"]').getByRole('button', { name: 'Reset view' }).click();
  expect(await content.evaluate((el) => getComputedStyle(el).transform)).toBe(before);
});

test('layouts under NDA show a note instead of a viewer', async ({ page }) => {
  await page.goto('/work/eyecandy-robotics/');
  await expect(page.getByText('These design files stay with the company')).toBeVisible();
  await expect(page.locator('[data-kv]')).toHaveCount(0);
});

test('when GitHub fails, KiCanvas mode returns to the quick view with a note', async ({ page }) => {
  await page.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ status: 404, body: 'nope' }));
  await page.goto(FIXTURE);
  const kv = page.locator('[data-kv]').first();
  await kv.getByRole('button', { name: 'Open in KiCanvas' }).click();
  await expect(kv.locator('.kv__note')).toBeVisible({ timeout: 15_000 });
  await expect(kv.locator('[data-panel="sch"] [data-sheet-img]:visible')).toBeVisible();
});

test('a live-only board that fails to load says so instead of showing an empty box', async ({ page }) => {
  await page.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ status: 404, body: 'nope' }));
  await page.goto('/work/fixture-live-only/');
  const kv = page.locator('[data-kv]').first();
  await kv.getByRole('button', { name: 'Load board' }).click();
  await expect(kv.getByText("The board files couldn't be loaded")).toBeVisible({ timeout: 15_000 });
  expect(await kv.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(150);
});

test('KiCanvas opens the current view with full controls', async ({ page }) => {
  test.setTimeout(45_000);
  await serveDemoFromDisk(page);
  await page.goto(FIXTURE);
  const kv = page.locator('[data-kv]').first();
  await kv.getByRole('tab', { name: 'PCB layers' }).click();
  await kv.getByRole('button', { name: 'Open in KiCanvas' }).click();
  const embed = kv.locator('kicanvas-embed');
  await expect(embed).toBeVisible();
  await expect(embed).toHaveAttribute('controls', 'full');
  const srcs = await embed.locator('kicanvas-source').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  expect(srcs).toHaveLength(1);
  expect(srcs[0]).toMatch(/\.kicad_pcb$/);
  await page.waitForTimeout(9_000);
  await expect(kv.locator('.kv__note')).toBeHidden();
  await expect(embed).toBeVisible();
  await kv.getByRole('button', { name: 'Back to the quick view' }).click();
  await expect(kv.locator('[data-panel="pcb"]')).toBeVisible();
});

test('boards page switches between boards', async ({ page }) => {
  await page.goto('/boards/');
  const picks = page.locator('[data-pick]');
  expect(await picks.count()).toBeGreaterThan(1);
  const second = picks.nth(1);
  const id = await second.getAttribute('data-pick');
  await second.click();
  await expect(page.locator(`[data-board-item="${id}"]`)).toBeVisible();
  await expect(page.locator('[data-board-item]:visible')).toHaveCount(1);
});

test.describe('touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('the board view lets the page scroll until you zoom in', async ({ page }) => {
    await page.goto(FIXTURE);
    const panel = page.locator('[data-kv] [data-panel="sch"]').first();
    const stage = panel.locator('[data-stage]');
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
    await panel.getByRole('button', { name: 'Zoom in' }).click();
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
    await panel.getByRole('button', { name: 'Reset view' }).click();
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
  });
});
