import { expect, test } from '@playwright/test';

// Dex scopes: base species / + regional formes / all HOME formes.
const LIVING = 1025;
const REGIONAL = 1082;
const ALL_FORMS = 1235;

test('loads the dex grid in the default Living Dex scope', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'HOME Dex Tracker' })).toBeVisible();
  await expect(page.locator('.result-count')).toContainText(`${LIVING} shown`);
  await expect(page.locator('.gen-section h2').first()).toContainText('Generation 1');
});

test('the dex scope grows the roster from species to all formes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.result-count')).toContainText(`${LIVING} shown`);
  await page.getByLabel('Dex scope').selectOption('regional');
  await expect(page.locator('.result-count')).toContainText(`${REGIONAL} shown`);
  await page.getByLabel('Dex scope').selectOption('forms');
  await expect(page.locator('.result-count')).toContainText(`${ALL_FORMS} shown`);
  // Cosmetic formes (all Vivillon patterns) appear only in the All Forms scope.
  await page.getByLabel('Search').fill('vivillon');
  expect(await page.locator('.card').count()).toBeGreaterThan(15);
});

test('regional forms group beside their species generation', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Dex scope').selectOption('regional');
  await page.locator('.filter-more > summary').click(); // reveal the Generation & type filters
  await page.getByRole('button', { name: 'Gen 1', exact: true }).click();
  await expect(page.locator('.card[data-key="raichu-alola"]')).toBeAttached();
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
  await expect(page.locator('.progress').first()).toContainText(`1/${LIVING}`);

  await page.reload();
  await page.getByLabel('Search').fill('bulbasaur');
  await expect(page.locator('.card .toggle-living')).toHaveClass(/toggle-on/);
});

test('shiny view highlights shiny completion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('checkbox', { name: 'Shiny' }).check();
  await page.getByLabel('Search').fill('charmander');
  const card = page.locator('.card[data-key="charmander"]');
  await expect(card).toHaveClass(/card-shiny-view/);
  await expect(card).not.toHaveClass(/card-owned/);
  await card.locator('.toggle-shiny').click();
  await expect(card).toHaveClass(/card-owned/);
});

test('a fully-owned Pokémon shows its shiny sprite in every view', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('bulbasaur');
  const img = page.locator('.card[data-key="bulbasaur"] .card-sprite img');
  // Living view, not owned → normal sprite.
  await expect(img).toHaveAttribute('src', /\/home\/bulbasaur\.png$/);
  await page.locator('.card[data-key="bulbasaur"] .toggle-living').click();
  await page.locator('.card[data-key="bulbasaur"] .toggle-shiny').click();
  // Both owned → shiny sprite even though we're in the Living view.
  await expect(img).toHaveAttribute('src', /\/home-shiny\/bulbasaur\.png$/);
});

test('Legends: Z-A availability is filterable', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Dex scope').selectOption('forms');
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
