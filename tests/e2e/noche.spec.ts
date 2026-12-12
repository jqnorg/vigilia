import { expect, test, type Page } from '@playwright/test';

async function resumen(page: Page) {
  return page.evaluate(() => window.__vigilia!.resumen());
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?semilla=prueba-e2e&reducido=0');
  await expect(page.locator('#juego canvas')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__vigilia?.semilla)).toBe('prueba-e2e');
});

test('la simulación avanza sola y el objetivo empieza a la vista', async ({ page }) => {
  const antes = await resumen(page);
  expect(antes.fase).toBe('jugando');
  expect(antes.objetivo.visto).toBe(true);
  await expect.poll(async () => (await resumen(page)).tick).toBeGreaterThan(antes.tick + 5);
});

test('el teclado mueve al vigilante y R rebobina', async ({ page }) => {
  const inicio = await resumen(page);
  const tecla = (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'] as const)[inicio.vigilante.dir >= 2 && inicio.vigilante.dir <= 4 ? 2 : 0]!;
  await page.keyboard.down(tecla);
  await page.waitForTimeout(600);
  await page.keyboard.up(tecla);
  const despues = await resumen(page);
  expect(despues.vigilante.x !== inicio.vigilante.x || despues.vigilante.y !== inicio.vigilante.y).toBe(true);

  const tickAntesDeRebobinar = despues.tick;
  await page.keyboard.down('KeyR');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyR');
  const rebobinado = await resumen(page);
  expect(rebobinado.tick).toBeLessThan(tickAntesDeRebobinar);
});

test('espacio reinicia con la misma semilla y N cambia de semilla', async ({ page }) => {
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await resumen(page)).tick).toBeLessThan(6);
  await page.keyboard.press('KeyN');
  await expect.poll(() => page.evaluate(() => window.__vigilia?.semilla)).not.toBe('prueba-e2e');
});

test('sin mirarlo, el objetivo avisa (tiembla) antes de derivar', async ({ page }) => {
  // Darse vuelta y quedarse quieto: el objetivo sale del cono.
  const inicio = await resumen(page);
  const contraria = ((inicio.vigilante.dir + 4) % 8) as number;
  const teclas: Record<number, string> = { 0: 'ArrowRight', 2: 'ArrowDown', 4: 'ArrowLeft', 6: 'ArrowUp' };
  const tecla = teclas[contraria - (contraria % 2)] ?? 'ArrowLeft';
  await page.keyboard.press(tecla);
  await expect.poll(async () => (await resumen(page)).objetivo.temblando, { timeout: 15_000 }).toBe(true);
});
