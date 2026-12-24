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

  await page.getByPlaceholder('Buscar lugar, categoría o etiqueta').fill('cristal');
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

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test('Guardar y acciones no se solapan en altura media 390×844', async ({ page }) => {
  await page.goto('?lugar=palacio-de-cristal', { waitUntil: 'domcontentloaded' });
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible({ timeout: 30_000 });
  await expect(sheet).toHaveAttribute('data-snap', 'medium');

  const save = sheet.getByRole('button', { name: /^Guardar .* en Mi visita$/ });
  const actions = sheet.locator('.ficha__actions');
  await expect(save).toBeVisible();
  await expect(actions.getByRole('link', { name: 'Ver lugar' })).toBeVisible();
  await expect(actions.getByRole('link', { name: 'Cómo llegar' })).toBeVisible();
  await expect(actions.getByRole('button', { name: 'Compartir' })).toBeVisible();
  await expect(actions.getByRole('button', { name: 'Cerrar' })).toBeVisible();

  const geometry = await page.evaluate(() => {
    const sheetEl = document.querySelector<HTMLElement>('.ficha--mobile');
    const saveEl = document.querySelector<HTMLElement>('.fav-btn');
    const actionEls = [
      ...document.querySelectorAll<HTMLElement>('.ficha__actions a, .ficha__actions button'),
    ];
    if (!sheetEl || !saveEl || actionEls.length === 0) return null;
    const box = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      sheet: box(sheetEl),
      save: box(saveEl),
      actions: actionEls.map((el) => ({ name: el.textContent?.trim() ?? '', ...box(el) })),
    };
  });

  expect(geometry).toBeTruthy();
  if (!geometry) return;

  const inside = (
    inner: { x: number; y: number; width: number; height: number },
    outer: { x: number; y: number; width: number; height: number },
  ) =>
    inner.x >= outer.x - 0.5 &&
    inner.y >= outer.y - 0.5 &&
    inner.x + inner.width <= outer.x + outer.width + 0.5 &&
    inner.y + inner.height <= outer.y + outer.height + 0.5;

  const viewportBox = {
    x: 0,
    y: 0,
    width: geometry.viewport.width,
    height: geometry.viewport.height,
  };

  expect(geometry.save.height).toBeGreaterThanOrEqual(44);
  expect(geometry.save.width).toBeGreaterThanOrEqual(44);
  expect(inside(geometry.save, geometry.sheet)).toBe(true);
  expect(inside(geometry.save, viewportBox)).toBe(true);

  for (const action of geometry.actions) {
    expect(action.height, action.name).toBeGreaterThanOrEqual(44);
    expect(action.width, action.name).toBeGreaterThanOrEqual(44);
    expect(inside(action, geometry.sheet), action.name).toBe(true);
    expect(inside(action, viewportBox), action.name).toBe(true);
    expect(boxesOverlap(geometry.save, action), `Guardar solapa con ${action.name}`).toBe(false);
  }

  const saveBox = await save.boundingBox();
  expect(saveBox).toBeTruthy();
  if (saveBox) {
    for (const action of geometry.actions) {
      expect(boxesOverlap(saveBox, action), `Guardar solapa con ${action.name}`).toBe(false);
    }
  }

  const marker = page.getByRole('button', { name: /Palacio de Cristal/ }).first();
  await expect(marker).toBeVisible();
  const markerBox = await marker.boundingBox();
  const sheetBox = await sheet.boundingBox();
  expect(markerBox && sheetBox).toBeTruthy();
  if (markerBox && sheetBox) {
    expect(markerBox.y + markerBox.height).toBeLessThanOrEqual(sheetBox.y + 8);
  }

  await save.click();
  await expect(sheet.getByRole('button', { name: /^Quitar .* de Mi visita$/ })).toBeVisible();
});
