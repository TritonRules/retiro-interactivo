import { expect, test } from '@playwright/test';

test.use({
  launchOptions: {
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  },
  viewport: { width: 390, height: 844 },
});

test.beforeEach(async ({ page }) => {
  await page.route(/tiles\.openfreemap\.org/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        version: 8,
        sources: {},
        layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': '#e8efe4' } }],
      }),
    }),
  );
});

test('buscador y lista sincronizada con el mapa', async ({ page }) => {
  await page.goto('', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.mapa-explorer')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.maplibregl-marker.place-marker').first()).toBeVisible({
    timeout: 30_000,
  });

  const hint = page.locator('.mapa-filters__hint');
  const thirdChip = page.locator('.mapa-filters .filtro-chip').nth(2);
  await expect(hint).toBeVisible();
  const hintBox = await hint.boundingBox();
  const chipBox = await thirdChip.boundingBox();
  expect(hintBox && chipBox).toBeTruthy();
  if (hintBox && chipBox) {
    const overlap =
      hintBox.x < chipBox.x + chipBox.width &&
      hintBox.x + hintBox.width > chipBox.x &&
      hintBox.y < chipBox.y + chipBox.height &&
      hintBox.y + hintBox.height > chipBox.y;
    expect(overlap).toBe(false);
  }

  await page.getByPlaceholder('Buscar por nombre, categoría o etiqueta').fill('cristal');
  await page.getByRole('button', { name: 'Ver lista' }).click();
  const list = page.getByRole('listbox', { name: 'Lista de puntos del parque' });
  await expect(list.getByRole('option', { name: 'Palacio de Cristal Cultura' })).toBeVisible();
  await expect(list.getByRole('option', { name: /Estanque Grande/ })).toHaveCount(0);

  await list.getByRole('option', { name: 'Palacio de Cristal Cultura' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('heading', { name: /Palacio de Cristal/ })).toBeVisible();
  await expect(page).toHaveURL(/lugar=palacio-de-cristal/);
  await expect(list.getByRole('option', { name: 'Palacio de Cristal Cultura' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('bottom sheet de 3 alturas y pin visible', async ({ page }) => {
  await page.goto('?lugar=palacio-de-cristal', { waitUntil: 'domcontentloaded' });
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible({ timeout: 30_000 });
  await expect(sheet).toHaveAttribute('data-snap', 'medium');

  const handle = sheet.getByRole('button', { name: /Ficha a media altura/ });
  await handle.click();
  await expect(sheet).toHaveAttribute('data-snap', 'expanded');
  await sheet.locator('.ficha__handle').focus();
  await page.keyboard.press('ArrowDown');
  await expect(sheet).toHaveAttribute('data-snap', 'medium');
  await page.keyboard.press('ArrowDown');
  await expect(sheet).toHaveAttribute('data-snap', 'collapsed');

  await sheet.locator('.ficha__handle').click({ force: true });
  await expect(sheet).toHaveAttribute('data-snap', 'medium');

  const marker = page.getByRole('button', { name: /Palacio de Cristal/ }).first();
  await expect(marker).toBeVisible();
  const markerBox = await marker.boundingBox();
  const sheetBox = await sheet.boundingBox();
  expect(markerBox && sheetBox).toBeTruthy();
  if (markerBox && sheetBox) {
    expect(markerBox.y + markerBox.height).toBeLessThanOrEqual(sheetBox.y + 8);
  }
});
