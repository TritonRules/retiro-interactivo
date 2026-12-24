import { expect, test } from '@playwright/test';

test.use({
  launchOptions: {
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  },
});

const FROZEN = new Date('2026-09-06T08:00:00.000Z');

test('agenda compacta con filtros de fecha', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: new Date(FROZEN.getTime() - 60_000) });
  await page.goto('agenda/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Agenda del Retiro' })).toBeVisible();
  await page.clock.pauseAt(FROZEN);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));

  const dates = page.getByRole('group', { name: 'Filtrar por fecha' });
  await expect(dates.getByRole('button', { name: 'Hoy' })).toBeVisible();
  await dates.getByRole('button', { name: 'Hoy' }).click();
  await expect(page).toHaveURL(/fecha=hoy/);
  await expect(page.getByRole('heading', { name: 'Próximamente' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Exposición BIC del Retiro' }).first()).toBeVisible();

  await dates.getByRole('button', { name: 'Esta semana' }).click();
  await expect(page).toHaveURL(/fecha=semana/);

  await dates.getByRole('button', { name: 'Todas las fechas' }).click();
  await expect(page).not.toHaveURL(/fecha=/);

  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThan(14000);
});

test('Mi visita incluye eventos del día y ruta peatonal numerada', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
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
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 40.415227, longitude: -3.688, accuracy: 8 });

  await page.goto('mi-visita/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Agenda de hoy' })).toBeVisible();

  await page.goto('?lugar=palacio-de-cristal', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /^Guardar .* en Mi visita$/ }).click();
  await page.goto('?lugar=estanque-grande', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /^Guardar .* en Mi visita$/ }).click();

  await page.goto('mi-visita/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('mi-visita-resumen')).toContainText('2 paradas');
  await expect(page.locator('.mi-visita__num').first()).toHaveText('1');

  await page.getByRole('link', { name: 'Ver ruta en el mapa' }).click();
  const card = page.getByRole('region', { name: 'Ruta activa' });
  await expect(card).toBeVisible({ timeout: 30_000 });
  await expect(card).toContainText('caminos peatonales');
  await expect(page.locator('.route-stop-marker')).toHaveCount(2);
  await expect(page.locator('.route-stop-marker').nth(0)).toContainText('1');
  await expect(page.locator('.route-stop-marker').nth(1)).toContainText('2');
  const points = Number(await card.getAttribute('data-path-points'));
  expect(points).toBeGreaterThan(4);

  await card.getByRole('button', { name: /Ver paradas/ }).click();
  await expect(card.getByRole('button', { name: /1\./ })).toBeVisible();
});
