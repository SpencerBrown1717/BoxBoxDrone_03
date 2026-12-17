import { expect, test } from '@playwright/test';

test('Sky Canvas downloads remain available and ground replay is retired', async ({ page, request }) => {
  expect((await request.get('/ground-replay', { maxRedirects: 0 })).status()).toBe(404);
  for (const path of ['/buy', '/sky-canvas', '/download']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('a[href*="/ground-replay"]')).toHaveCount(0);
    const main = page.getByRole('main');
    if (path !== '/download') {
      await expect(main.locator('a[href="/download"], a[href^="/download#"]').first()).toBeVisible();
    }
    if (path === '/sky-canvas') {
      await expect(main.locator('a[href^="/downloads/skycanvas-preview-"][href$=".tgz"]')).toHaveCount(1);
    }
  }
});

test('Argus shares a simulated sighting and returns to Sky Canvas', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/sky-canvas');
  await page.locator('main a[href="/argus"]').first().click();
  await expect(page.locator('#dots')).toHaveText('1,000 of 1,000 displayed');
  await page.locator('#pattern').selectOption('heart');
  await page.locator('#play').click();
  await expect(page.locator('#play')).toContainText('Pause');
  await page.locator('#first').click();
  await expect(page.locator('#readings')).toContainText('D1');
  await page.locator('#link').click();
  await expect(page.locator('#total')).toHaveText('0 active');
  await page.locator('#link').click();
  await expect(page.locator('#total')).toHaveText('1 active');
  await page.locator('#close').click();
  await expect(page).toHaveURL(/\/sky-canvas$/);
  expect(errors).toEqual([]);
});
