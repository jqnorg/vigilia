import { expect, test } from '@playwright/test';

test('el juego arranca con la semilla de la URL y dibuja el canvas', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });

  await page.goto('/?semilla=prueba-e2e');

  const canvas = page.locator('#juego canvas');
  await expect(canvas).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__vigilia?.semilla)).toBe('prueba-e2e');
  expect(errores).toEqual([]);
});

test('sin semilla en la URL, genera una legible', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__vigilia?.semilla)).toMatch(/^[a-z2-9]{8}$/);
});
