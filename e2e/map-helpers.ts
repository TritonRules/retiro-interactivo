import { expect, type Page } from '@playwright/test';

export async function markerScale(page: Page): Promise<number> {
  return page
    .locator('.mapa-canvas')
    .evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--marker-scale') || '1'));
}

export async function stopScale(page: Page): Promise<number> {
  return page
    .locator('.mapa-canvas')
    .evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--stop-scale') || '1'));
}

async function waitForScaleSettled(page: Page, read: (page: Page) => Promise<number>) {
  let previous = Number.NaN;
  await expect
    .poll(
      async () => {
        const current = await read(page);
        const settled = Number.isFinite(previous) && current === previous;
        previous = current;
        return settled;
      },
      { timeout: 8_000, intervals: [80, 120, 160, 200] },
    )
    .toBe(true);
}

/** Pulsa zoom y espera a que la escala de marcadores se estabilice. */
export async function zoomTimes(page: Page, name: 'Acercar mapa' | 'Alejar mapa', times: number) {
  for (let i = 0; i < times; i += 1) {
    await page.getByRole('button', { name }).click();
    await waitForScaleSettled(page, markerScale);
  }
}

export async function waitForStopScaleSettled(page: Page) {
  await waitForScaleSettled(page, stopScale);
}
