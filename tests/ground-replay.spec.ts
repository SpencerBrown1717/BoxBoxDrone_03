import { expect, test } from '@playwright/test';

test('the store and both Sky Canvas pages lead to the browser replay', async ({ page }) => {
  for (const path of ['/buy', '/sky-canvas', '/download']) {
    await page.goto(path);
    const main = page.getByRole('main');
    if (path !== '/download') {
      await expect(main.locator('a[href="/download"], a[href^="/download#"]').first()).toBeVisible();
    }
    if (path === '/sky-canvas') {
      await expect(main.locator('a[href^="/downloads/skycanvas-preview-"][href$=".tgz"]')).toHaveCount(1);
    }
    await main.locator('a[href="/ground-replay"]').first().click();
    await expect(page).toHaveURL(/\/ground-replay$/);
    await expect(page.getByRole('heading', { name: 'Ground reference' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download Sky Canvas' })).toHaveAttribute('href', '/download');
  }
});

test('the synthetic replay runs locally with all scenarios, playback and map review', async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', request => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin) errors.push(request.url());
  });
  await page.goto('/ground-replay');
  await expect(page.locator('script:not([src]), style, [style]')).toHaveCount(0);
  const cases = {
    'GPS mismatch': 'Readings disagree',
    'Brief GPS loss': 'Image match only',
    'Long GPS loss': 'Image match only',
    'Covered lens': 'View obscured',
    'Identical blocks': 'Two possible locations',
    'Old map': 'Map out of date',
    'Baseline': 'Readings agree',
    'Changed roof': 'No matching image',
  };
  for (const [name, status] of Object.entries(cases)) {
    const option = page.getByRole('button', { name, exact: true });
    await option.click();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#result')).toHaveText(status);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  const frame = page.getByRole('slider', { name: 'Replay frame' });
  const event = await frame.inputValue();
  const camera = () => page.locator('#camera').evaluate(node => (node as HTMLCanvasElement).toDataURL());
  const before = await camera();
  await page.getByLabel('Use the reviewed map').check();
  await expect(page.locator('#result')).toHaveText('Readings agree');
  expect(await camera()).toBe(before);
  await page.getByLabel('Use the reviewed map').uncheck();
  await expect(page.locator('#result')).toHaveText('No matching image');
  await frame.press('Home');
  await expect(frame).toHaveValue('0');
  await page.getByRole('button', { name: 'Next frame' }).click();
  await expect(frame).toHaveValue('1');
  await page.getByRole('button', { name: 'Jump to event' }).click();
  await expect(frame).toHaveValue(event);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(frame).not.toHaveValue(event);
  await page.getByRole('button', { name: 'Pause' }).click();
  await frame.press('End');
  await expect(page.getByRole('button', { name: 'Next frame' })).toBeDisabled();
  expect(errors).toEqual([]);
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
