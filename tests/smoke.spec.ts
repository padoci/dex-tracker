import { expect, test } from '@playwright/test';

test('loads the full dex grid with stats', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'HOME Dex Tracker' })).toBeVisible();
  await expect(page.locator('.result-count')).toContainText('1178 shown');
  await expect(page.locator('.gen-section h2').first()).toContainText('Generation 1');
});

test('search narrows the grid', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('pikachu');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card-name')).toHaveText('Pikachu');
});

test('toggling caught persists across reload and updates stats', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('bulbasaur');
  const toggle = page.locator('.card .toggle-caught');
  await toggle.click();
  await expect(toggle).toHaveClass(/toggle-on/);
  await expect(page.locator('.progress').first()).toContainText('1/1025');

  await page.reload();
  await page.getByLabel('Search').fill('bulbasaur');
  await expect(page.locator('.card .toggle-caught')).toHaveClass(/toggle-on/);
});

test('filters combine: gen 1 + missing + game', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Gen 1', exact: true }).click();
  await page.getByLabel('Obtainable in game').selectOption('lgpe');
  const count = await page.locator('.card').count();
  expect(count).toBeGreaterThan(150); // 151 Kanto + Alolan forms
  expect(count).toBeLessThan(210);
});

test('export produces a backup download', async ({ page }) => {
  await page.goto('/');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^dex-tracker-backup-.*\.json$/);
});
