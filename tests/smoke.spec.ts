import { expect, test } from '@playwright/test';

// 1025 base + 57 regional + 30 form + 4 gender (cosmetic hidden by default)
const DEFAULT_VISIBLE = 1116;
// + 119 cosmetic (Vivillon patterns, all 28 Unown, Flabébé colours, Furfrou trims, …)
const WITH_COSMETIC = 1235;

test('loads the dex grid with default form categories', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'HOME Dex Tracker' })).toBeVisible();
  await expect(page.locator('.result-count')).toContainText(`${DEFAULT_VISIBLE} shown`);
  await expect(page.locator('.gen-section h2').first()).toContainText('Generation 1');
});

test('regional forms group beside their species generation', async ({ page }) => {
  await page.goto('/');
  await page.locator('.filter-more > summary').click(); // reveal the Generation & type filters
  await page.getByRole('button', { name: 'Gen 1', exact: true }).click();
  await expect(page.locator('.card[data-key="raichu-alola"]')).toBeAttached();
});

test('cosmetic forms are hidden by default and shown via the filter chip', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('vivillon');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Cosmetic', exact: true }).click();
  const count = await page.locator('.card').count();
  expect(count).toBeGreaterThan(15); // all Vivillon patterns
  await page.getByLabel('Search').fill('');
  await expect(page.locator('.result-count')).toContainText(`${WITH_COSMETIC} shown`);
});

test('search narrows the grid', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('pikachu');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card-name')).toHaveText('Pikachu');
});

test('search accepts padded dex numbers', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('#0025');
  await expect(page.locator('.card[data-key="pikachu"]')).toBeAttached();
});

test('toggling living persists across reload and updates stats', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('bulbasaur');
  const toggle = page.locator('.card .toggle-living');
  await toggle.click();
  await expect(toggle).toHaveClass(/toggle-on/);
  await expect(page.locator('.progress').first()).toContainText(`1/${DEFAULT_VISIBLE}`);

  await page.reload();
  await page.getByLabel('Search').fill('bulbasaur');
  await expect(page.locator('.card .toggle-living')).toHaveClass(/toggle-on/);
});

test('shiny dex view highlights shiny completion', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Dex type').selectOption('shiny');
  await page.getByLabel('Search').fill('charmander');
  const card = page.locator('.card[data-key="charmander"]');
  await expect(card).toHaveClass(/card-shiny-view/);
  await expect(card).not.toHaveClass(/card-owned/);
  await card.locator('.toggle-shiny').click();
  await expect(card).toHaveClass(/card-owned/);
});

test('Legends: Z-A availability is filterable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Legends: Z-A', exact: true }).click();
  await page.getByLabel('Search').fill('floette');
  await expect(page.locator('.card[data-key="floette-eternal"]')).toBeAttached();
});

test('DLC-gated availability is marked and filterable', async ({ page }) => {
  await page.goto('/');
  // Kantonian Tauros is obtainable in SwSh only via the Isle of Armor DLC.
  await page.getByLabel('Search').fill('tauros');
  const swshChip = page.locator('.card[data-key="tauros"] .game-swsh');
  await expect(swshChip).toHaveClass(/game-chip-dlc/);
  await expect(swshChip.locator('.dlc-mark')).toBeVisible();

  // A base-Paldea species (Lechonk) carries no DLC mark on its SV chip.
  await page.getByLabel('Search').fill('lechonk');
  await expect(page.locator('.card[data-key="lechonk"] .game-sv')).not.toHaveClass(
    /game-chip-dlc/
  );

  // The "DLC only" filter keeps DLC-gated species and drops the rest.
  await page.getByLabel('Search').fill('');
  await page.getByRole('button', { name: 'DLC only', exact: true }).click();
  await expect(page.locator('.card[data-key="tauros"]')).toBeAttached();
  await expect(page.locator('.card[data-key="lechonk"]')).toHaveCount(0);

  // "No DLC" scoped to Scarlet/Violet: base-Paldea Lechonk stays, but Bulbasaur
  // (obtainable in SV only via the Indigo Disk DLC) drops out.
  await page.getByRole('button', { name: 'Scarlet/Violet', exact: true }).click();
  await page.getByRole('button', { name: 'No DLC', exact: true }).click();
  await page.getByLabel('Search').fill('lechonk');
  await expect(page.locator('.card[data-key="lechonk"]')).toBeAttached();
  await page.getByLabel('Search').fill('bulbasaur');
  await expect(page.locator('.card[data-key="bulbasaur"]')).toHaveCount(0);
});

test('multiple game chips filter with OR semantics', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: "Let's Go", exact: true }).click();
  const lgpeOnly = await page.locator('.card').count();
  expect(lgpeOnly).toBeGreaterThan(150);
  expect(lgpeOnly).toBeLessThan(200);
  await page.getByRole('button', { name: 'Legends: Arceus', exact: true }).click();
  const lgpeOrPla = await page.locator('.card').count();
  expect(lgpeOrPla).toBeGreaterThan(lgpeOnly);
});

test('card links to Serebii', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('pikachu');
  await expect(page.locator('.card .card-link')).toHaveAttribute(
    'href',
    'https://www.serebii.net/pokemon/pikachu/'
  );
});

test('export produces a backup download', async ({ page }) => {
  await page.goto('/');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^dex-tracker-backup-.*\.json$/);
});
