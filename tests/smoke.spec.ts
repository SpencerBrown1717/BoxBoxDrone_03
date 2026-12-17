import { test, expect, type Page } from '@playwright/test';
import { hubs, topics } from '../src/content/topics';
import { contact } from '../src/content/pages';
import { skyCanvasRelease } from '../src/content/sky-canvas-release';
import { site } from '../src/config/site';

const pages = [
  { path: '/', h1: 'AI models for drones.' },
  { path: hubs.missions.href, h1: hubs.missions.title },
  { path: hubs.technology.href, h1: hubs.technology.title },
  ...topics.map((topic) => ({ path: `/${topic.slug}`, h1: topic.hero.title })),
  { path: '/company', h1: 'AI models for drones, built in Palo Alto.' },
  { path: '/contact', h1: contact.hero.title },
  { path: '/download', h1: 'Sky Canvas' },
  { path: '/sky-canvas', h1: 'Sky Canvas' },
];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

async function walk(page: Page, step = 1) {
  await page.evaluate(async (fraction) => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += Math.round(innerHeight * fraction)) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 40));
    }
  }, step);
}

test('the home page tells the whole story without errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await expect(page).toHaveTitle(site.title);
  for (const id of ['sky', 'model', 'delivery', 'drako', 'shows', 'fleet', 'gap', 'roadmap', 'talk']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  for (const href of ['/delivery', '/drako', '/shows', '/models#how-it-works']) {
    await expect(page.locator(`.scene-link[href="${href}"]`)).toHaveCount(1);
  }
  // Scroll through every scene, so the cost line, the sky and the planner all run
  await walk(page, 1 / 3);
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

for (const { path, h1 } of pages) {
  test(`${path} has one heading, no errors and no sideways scroll`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(h1);
    await walk(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('every topic page shows its picture and cites a source for every number', async ({ page }) => {
  test.slow();
  for (const topic of topics) {
    await page.goto(`/${topic.slug}`);
    const where = `/${topic.slug}`;

    // The hero picture: a drawn scene or a live sky band
    expect(await page.locator('.topic-hero svg, .topic-hero canvas, [data-sky-band] canvas').count(), where).toBeGreaterThan(0);

    // Every superscript points at an entry in the source list, and every entry links out over https
    const cites = await page.locator('sup.cite a').evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    const ids = await page.locator('ol.sources > li').evaluateAll((els) => els.map((el) => `#${el.id}`));
    expect(ids.length, where).toBeGreaterThan(0);
    expect(cites.length, where).toBeGreaterThan(0);
    for (const href of cites) expect(ids, `${where} ${href}`).toContain(href);
    for (const href of await page.locator('ol.sources a').evaluateAll((els) => els.map((el) => el.getAttribute('href')))) {
      expect(href, where).toMatch(/^https:\/\//);
    }

    // Every chart has its numbers in a table too
    const charts = await page.locator('figure.chart').count();
    expect(await page.locator('figure.chart details.chart-data table').count(), where).toBe(charts);
  }
});

test('every internal link leads to a page, and every contact topic exists', async ({ page }) => {
  test.slow();
  const seen = new Set<string>();
  const topicsAsked = new Set<string>();
  for (const { path } of pages) {
    await page.goto(path);
    const hrefs = await page.locator('a[href^="/"]').evaluateAll((els) => els.map((el) => el.getAttribute('href') ?? ''));
    for (const href of hrefs) {
      const url = new URL(href, 'http://localhost');
      seen.add(url.pathname);
      if (url.pathname === '/contact' && url.searchParams.has('topic')) topicsAsked.add(url.searchParams.get('topic')!);
      // In-page anchors must land on something
      if (url.hash && url.pathname === new URL(page.url()).pathname) {
        await expect(page.locator(url.hash), `${path} ${href}`).toHaveCount(1);
      }
    }
  }
  for (const path of seen) expect((await page.request.get(path)).status(), path).toBe(200);

  const ids = new Set(contact.topics.map((t) => t.id));
  for (const id of topicsAsked) expect(ids, `contact topic ${id}`).toContain(id);
});

test('anchors from other pages land on their sections', async ({ page }) => {
  for (const href of ['/models#specialists', '/models#plan', '/models#how-it-works']) {
    await page.goto(href);
    await expect(page.locator(new URL(href, 'http://localhost').hash)).toHaveCount(1);
  }
});

test('the planner switches worlds and conditions from the mouse and the keyboard', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  const worlds = page.getByRole('radiogroup', { name: 'Pick a world' });
  await worlds.scrollIntoViewIfNeeded();
  await expect(page.locator('[data-planner]')).toBeVisible();

  await worlds.getByRole('radio', { name: 'Snow' }).click();
  await expect(worlds.getByRole('radio', { name: 'Snow' })).toHaveAttribute('aria-checked', 'true');
  await expect(worlds.getByRole('radio', { name: 'City' })).toHaveAttribute('aria-checked', 'false');

  // Arrow keys move the choice, wrapping at the ends
  await page.keyboard.press('ArrowRight');
  await expect(worlds.getByRole('radio', { name: 'City' })).toHaveAttribute('aria-checked', 'true');
  await expect(worlds.getByRole('radio', { name: 'City' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(worlds.getByRole('radio', { name: 'Snow' })).toHaveAttribute('aria-checked', 'true');

  const rain = page.getByRole('button', { name: 'Rain', exact: true });
  await rain.click();
  await expect(rain).toHaveAttribute('aria-pressed', 'true');
  await rain.click();
  await expect(rain).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('a chart reads out values on hover', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover is for pointer devices');
  await page.goto('/shows');
  const bar = page.locator('.bar-fill[data-tip]').first();
  await bar.scrollIntoViewIfNeeded();
  await bar.hover();
  const tip = page.locator('.chart-tip').first();
  await expect(tip).toBeVisible();
  expect((await tip.textContent())?.trim().length).toBeGreaterThan(0);
});

test('the header and mobile drawer lead to pre-orders', async ({ page, isMobile }) => {
  for (const path of ['/', '/models', '/company', '/contact']) {
    await page.goto(path);
    const action = page.locator('[data-cta="nav"]');
    await expect(action).toBeVisible();
    await expect(action).toHaveText('Pre-order');
    await expect(action).toHaveAttribute('href', '/buy');
    if (isMobile) {
      await page.getByRole('button', { name: 'Menu', exact: true }).click();
      const drawer = page.locator('[data-cta="menu"]');
      await expect(drawer).toBeVisible();
      await expect(drawer).toHaveText('Pre-order');
      await expect(drawer).toHaveAttribute('href', '/buy');
    }
  }
  await page.locator(isMobile ? '[data-cta="menu"]' : '[data-cta="nav"]').click();
  await expect(page).toHaveURL(/\/buy$/);
  await expect(page.locator('#boombox')).toBeVisible();
});

test.describe('Boombox pre-order', () => {
  test.beforeEach(async ({ context }) => {
    // Never create a real session or load a payment page, even for a pop-up.
    await context.route('**/api/checkout', (route) => route.fulfill({ status: 503, json: { code: 'unconfigured' } }));
    await context.route('https://*.stripe.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'Mock checkout' }));
  });

  test('the toroidal gallery, zoom and hook assembly images load', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/buy');
    const gallery = page.locator('#boombox [data-gallery]');
    const stage = gallery.locator('[data-stage]');
    async function expectStage(name: string) {
      await expect(stage).toHaveAttribute('src', `/buy/images/${name}.webp`);
      await expect.poll(() => stage.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    await expectStage('boombox-toroidal');
    await gallery.locator('[data-next]').click();
    await expectStage('boombox-plan');
    await gallery.locator('[data-zoom]').click();
    await expect(page.locator('#zoom')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#zoom')).toBeHidden();
    await gallery.locator('[data-prev]').click();
    await expectStage('boombox-toroidal');
    for (const name of ['boxwing-push', 'boxwing-seat']) {
      const image = page.locator(`#boxwing-install img[src="/buy/images/${name}.webp"]`);
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test('accessories and quantities update the subtotal and clear consent', async ({ page }) => {
    await page.goto('/buy');
    const total = page.locator('[data-total]');
    const terms = page.locator('[data-terms]');
    await expect(page.locator('[data-item]:checked')).toHaveCount(1);
    await expect(page.locator('[data-item="drone"]')).toBeChecked();
    await expect(total).toHaveText('$599');
    await terms.check();
    await page.locator('[data-item="props"]').check();
    await expect(terms).not.toBeChecked();
    await expect(total).toHaveText('$678');
    await expect(page.locator('#boombox [data-stage]')).toHaveAttribute('src', '/buy/images/boxwing-toroidal-set.webp');
    await page.locator('[data-item="spool"]').check();
    await expect(total).toHaveText('$927');
    await terms.check();
    const qty = page.locator('[data-qty="drone"]');
    await expect(qty.locator('option:not([value="0"])')).toHaveCount(3);
    await qty.selectOption('3');
    await expect(total).toHaveText('$2,125');
    await expect(terms).not.toBeChecked();
    await page.locator('[data-item="spool"]').uncheck();
    await expect(total).toHaveText('$1,876');
  });

  test('the full bundle sends exactly the agreed order to hosted checkout', async ({ page }) => {
    const url = 'https://checkout.stripe.com/c/pay/test';
    const requests: unknown[] = [];
    await page.route('**/api/checkout', (route) => {
      const request = route.request();
      requests.push({ method: request.method(), body: request.postDataJSON() });
      return route.fulfill({ json: { url } });
    });
    await page.goto('/buy');
    await page.locator('[data-qty="drone"]').selectOption('2');
    await page.locator('[data-bundle="full"]').click();
    await expect(page.locator('[data-item]:checked')).toHaveCount(4);
    await expect(page.locator('[data-total]')).toHaveText('$1,076');
    const terms = page.locator('[data-terms]');
    const checkout = page.locator('[data-cta]');
    await expect(terms).not.toBeChecked();
    await checkout.click();
    await expect(terms).toBeFocused();
    expect(requests).toEqual([]);
    await terms.check();
    await checkout.click();
    await expect(page).toHaveURL(url);
    expect(requests).toEqual([{
      method: 'POST',
      body: { items: { drone: 1, props: 1, spool: 1, module: 1 }, terms: true },
    }]);
  });

  test('a bundle requires a handoff before opening a base payment link', async ({ page }) => {
    await page.goto('/buy');
    await page.locator('[data-bundle="full"]').click();
    await page.locator('[data-terms]').check();
    await page.locator('[data-cta]').click();
    const handoff = page.locator('#handoff');
    await expect(handoff).toBeVisible();
    await expect(handoff.locator('[data-payment-link]')).toHaveAttribute('href', site.checkoutUrl);
  });

  test('parts only, empty state and saved order on return from checkout', async ({ page }) => {
    await page.goto('/buy');
    await page.locator('[data-item="drone"]').uncheck();
    await expect(page.locator('[data-cta]')).toBeDisabled();
    await expect(page.locator('[data-total]')).toHaveText('$0');
    await page.locator('[data-item="module"]').check();
    await page.locator('[data-terms]').check();
    await page.locator('[data-cta]').click();
    await expect(page.locator('#error a')).toHaveAttribute('href', '/contact?topic=preorder');
    await page.locator('[data-item="props"]').check();
    await page.locator('[data-qty="props"]').selectOption('2');
    await page.goto('/buy?checkout=cancelled');
    await expect(page.locator('[data-total]')).toHaveText('$307');
    await expect(page.locator('[data-terms]')).not.toBeChecked();
    await expect(page.locator('[data-qty="props"]')).toHaveValue('2');
    await page.locator('[data-qty="module"]').selectOption('0');
    await expect(page.locator('[data-total]')).toHaveText('$158');
  });

  test('hosted checkout shows extras and does not ask for payment for an unsupported part alone', async ({ page }) => {
    await page.route('**/buy', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace('id="order"', 'id="order" data-hosted="true"') });
    });
    await page.goto('/buy');
    await page.locator('[data-bundle="fiber"]').click();
    await expect(page.locator('#hosted-note')).toBeVisible();
    await page.locator('[data-terms]').check();
    await page.locator('[data-cta]').click();
    await expect(page.locator('#instructions')).toContainText('Fiber-Optic Tether Spool');
    await expect(page.locator('[data-expected]')).toHaveText('$848');
    await page.keyboard.press('Escape');
    await page.locator('[data-item="drone"]').uncheck();
    await page.locator('[data-item="spool"]').uncheck();
    await page.locator('[data-item="module"]').check();
    await expect(page.locator('[data-terms]')).toBeHidden();
    await expect(page.locator('[data-cta]')).toHaveText('Request this module');
  });

  for (const [item, url] of Object.entries({
    drone: site.checkoutUrl,
    props: 'https://buy.stripe.com/eVqcN54FAeFEgrcbcb3oA0n',
    spool: 'https://buy.stripe.com/dRmbJ11to7dc3Eqgwv3oA0m',
  })) {
    test(`a single ${item} falls back to its own payment link`, async ({ page }) => {
      await page.goto('/buy');
      if (item !== 'drone') {
        await page.locator(`[data-item="${item}"]`).check();
        await page.locator('[data-item="drone"]').uncheck();
      }
      await page.locator('[data-terms]').check();
      await page.locator('[data-cta]').click();
      await expect(page).toHaveURL(url);
    });
  }
});

test('the menus reach every section', async ({ page, isMobile }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  if (isMobile) await nav.getByRole('button', { name: 'Menu' }).click();

  for (const label of ['Missions', 'Technology']) {
    await expect(nav.getByRole('button', { name: label, exact: true })).toBeVisible();
  }
  await expect(nav.getByRole('link', { name: 'Why America', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Company', exact: true })).toBeVisible();

  const missions = nav.getByRole('button', { name: 'Missions', exact: true });
  await missions.click();
  await expect(missions).toHaveAttribute('aria-expanded', 'true');
  const all = nav.getByRole('link', { name: 'All missions' });
  await expect(all).toBeVisible();
  // Item links carry their description in their name, so match the start
  for (const name of ['Delivery', 'Drako Drones', 'Drone shows', 'Request Drako targets']) {
    await expect(nav.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();
  }

  if (!isMobile) {
    // Escape closes the panel
    await page.keyboard.press('Escape');
    await expect(all).toBeHidden();
    await expect(missions).toHaveAttribute('aria-expanded', 'false');
    await missions.click();
  }

  await nav.getByRole('link', { name: /^Drako Drones/ }).click();
  await expect(page).toHaveURL(/\/drako$/);
  await expect(page.locator('h1')).toHaveText('Built to be shot down.');

  // The menu for the page you're on is marked
  await expect(page.locator('.nav-item.is-current .tab')).toHaveText('Missions');
});

test('Shows opens Argus and links to the verified Sky Canvas downloads', async ({ page }) => {
  const { available, downloads, checksumHref } = skyCanvasRelease;
  await page.goto('/shows');
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Rehearse with Argus' })).toHaveAttribute('href', '/argus');
  const download = main.getByRole('link', { name: 'Download Sky Canvas' });
  if (available) {
    await expect(download).toHaveAttribute('href', '/download');
    await download.click();
  } else {
    await expect(download).toHaveCount(0);
    await page.goto('/download');
  }

  await expect(page).toHaveURL(/\/download$/);
  const assets = main.locator('a[href*="/releases/download/"]');
  await expect(assets).toHaveCount(available ? downloads.length + 1 : 0);
  if (available) {
    await expect(main.getByRole('link', { name: 'Download all checksums' })).toHaveAttribute('href', checksumHref);
    for (const { label, href, sha256 } of downloads) {
      const card = main.getByRole('article').filter({ has: page.getByRole('heading', { name: label, exact: true }) });
      await expect(card.getByRole('link', { name: `Download for ${label}` })).toHaveAttribute('href', href);
      await card.getByText('SHA-256 checksum').click();
      await expect(card.getByText(sha256, { exact: true })).toBeVisible();
    }
  }
});

test('a menu panel previews on hover', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover preview is for pointer devices');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await nav.getByRole('button', { name: 'Technology', exact: true }).hover();
  await expect(nav.getByRole('link', { name: 'All technology' })).toBeVisible();
  await expect(nav.getByRole('link', { name: /^World action model/ })).toBeVisible();
  // Leaving the tab and the panel closes the preview
  await page.mouse.move(720, 890);
  await expect(nav.getByRole('link', { name: 'All technology' })).toBeHidden();
});

test('contact opens with a message form and supports existing topic links', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/contact');
  await expect(page.locator('h1')).toBeInViewport();
  await expect(page.locator('#contact-form')).toBeVisible();
  await expect(page.locator('a[href^="https://buy.stripe.com/"], [data-cta="checkout"]')).toHaveCount(0);
  const topic = page.locator('#f-topic');
  const initial = await topic.inputValue();
  await page.goto('/contact?topic=unknown');
  await expect(topic).toHaveValue(initial);
  await page.goto('/contact?topic=drako');
  await expect(topic).toHaveValue('drako');
  await expect(page.locator('#f-order')).toBeHidden();
  await expect(page.locator('#f-qty')).toBeHidden();
  expect(errors).toEqual([]);
});

test('buy links and contact shortcuts select the right fields', async ({ page }) => {
  await page.goto('/buy');
  await expect(page.locator('a[href="/contact?topic=preorder"]:visible').first()).toBeVisible();
  const quote = page.getByRole('link', { name: 'Request a fleet quote' });
  await expect(quote).toHaveAttribute('href', '/contact?topic=fleet');
  await quote.click();
  const topic = page.locator('#f-topic');
  const active = page.locator('[data-topic][aria-pressed="true"]');
  await expect(topic).toHaveValue('fleet');
  await expect(topic).toBeInViewport();
  await expect(active).toHaveAttribute('data-topic', 'fleet');
  await expect(page.locator('#f-qty')).toBeVisible();
  await expect(page.locator('#f-order')).toBeHidden();

  await page.locator('[data-topic="order"]').click();
  await expect(topic).toHaveValue('order');
  await expect(page.locator('#f-qty')).toBeHidden();
  await expect(page.locator('#f-order')).toBeVisible();
  await topic.selectOption('general');
  await expect(active).toHaveAttribute('data-topic', 'general');
  await expect(page.locator('#f-order')).toBeHidden();
  await expect(page.locator('#f-org')).toBeVisible();
});

test('a fleet inquiry sends only the relevant details and clears them after success', async ({ page }) => {
  const posts: Record<string, unknown>[] = [];
  await page.route('https://submit-form.com/**', (route) => {
    if (route.request().method() === 'POST') posts.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, json: {} });
  });
  await page.goto('/contact?topic=fleet');
  await page.fill('#f-qty', '12');
  await page.fill('#f-org', 'Example Studio');
  await page.fill('#f-email', 'buyer@example.com');
  await page.fill('#f-msg', '   ');
  await page.locator('#f-send').click();
  await expect(page.locator('#f-msg')).toBeFocused();
  expect(posts).toHaveLength(0);
  await page.fill('#f-msg', 'Could you quote a fleet for a show?');
  await page.locator('#f-send').click();
  await expect(page.locator('#f-sent')).toBeFocused();
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({ topic: 'Fleet quote', drones: '12', organization: 'Example Studio' });
  expect(posts[0]).not.toHaveProperty('orderNumber');
  await page.locator('#f-another').click();
  await expect(page.locator('#f-email')).toBeFocused();
  for (const field of ['#f-msg', '#f-email', '#f-org', '#f-qty']) await expect(page.locator(field)).toHaveValue('');
});

test('contact preserves a failed Formspark submission and confirms a successful retry', async ({ page }) => {
  const posts: Record<string, unknown>[] = [];
  await page.route('https://submit-form.com/**', (route) => {
    if (route.request().method() === 'POST') posts.push(route.request().postDataJSON());
    return route.fulfill({ status: posts.length === 1 ? 503 : 200, json: {} });
  });
  await page.goto('/contact?topic=preorder');
  await expect(page.locator('[data-topic="preorder"]')).toHaveAttribute('aria-pressed', 'true');
  const form = page.locator('#contact-form');
  await expect(form).toHaveAttribute('data-endpoint', `https://submit-form.com/${site.formspark}`);
  await page.fill('#f-msg', 'Can I change my shipping address?');
  await page.locator('#f-send').click();
  await expect(page.locator('#f-email')).toBeFocused();
  expect(posts).toHaveLength(0);
  await page.fill('#f-email', 'buyer@example.com');
  await page.locator('#f-topic').selectOption('fleet');
  await page.fill('#f-qty', '25');
  await page.locator('#f-topic').selectOption('order');
  await page.fill('#f-order', 'BB-42');
  await page.locator('#f-send').click();
  await expect(page.locator('#f-error')).toBeVisible();
  await expect(page.locator('#f-sent')).toBeHidden();
  await expect(page.locator('#f-msg')).toHaveValue('Can I change my shipping address?');
  await expect(page.locator('#f-send')).toBeEnabled();
  expect(posts).toHaveLength(1);
  await page.locator('#f-send').click();
  await expect(page.locator('#f-sent')).toBeVisible();
  await expect(form).toBeHidden();
  expect(posts).toHaveLength(2);
  expect(posts[1]).toEqual(posts[0]);
  expect(posts[1]).toMatchObject({
    topic: contact.topics.find((t) => t.id === 'order')!.title,
    email: 'buyer@example.com',
    message: 'Can I change my shipping address?',
    orderNumber: 'BB-42',
    _email: { subject: expect.stringContaining('BoxBox') },
  });
  expect(posts[1]).not.toHaveProperty('drones');
});

test('search and share metadata are in place', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${site.url}/`);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `${site.url}/og.png`);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}');
  expect(ld['@graph'].map((node: { '@type': string }) => node['@type'])).toEqual(['Organization', 'WebSite']);
  for (const file of ['/robots.txt', '/sitemap-index.xml', '/llms.txt', '/og.png', '/favicon.svg', '/site.webmanifest']) {
    expect((await page.request.get(file)).status(), file).toBe(200);
  }

  // Inner pages: canonical without a trailing slash, and a breadcrumb trail for search
  await page.goto('/drako');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${site.url}/drako`);
  const crumbs = await page.locator('script[type="application/ld+json"]').evaluateAll((els) =>
    els.map((el) => JSON.parse(el.textContent ?? '{}')).find((node) => node['@type'] === 'BreadcrumbList'),
  );
  expect(crumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(['Missions', 'Drako Drones']);

  const llms = await (await page.request.get('/llms.txt')).text();
  for (const topic of topics) expect(llms, topic.slug).toContain(`${site.url}/${topic.slug})`);
});

test('retired addresses redirect to their pages', async ({ request }) => {
  const moved: [string, number, string][] = [
    ['/drako-drones', 308, '/drako'],
    ['/wam', 308, '/models'],
    ['/why-now', 308, '/why-america'],
    ['/products', 308, '/missions'],
    ['/hub', 307, '/'],
    ['/parts', 307, '/'],
  ];
  for (const [path, status, location] of moved) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(status);
    expect(response.headers().location, path).toBe(location);
  }
});

test('unknown addresses show the not-found page', async ({ page }) => {
  const response = await page.goto('/nothing-here');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Lost link.');
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the finished frame with nothing hidden', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/motion-ok/);
    await expect(page.locator('[data-layer="then"]')).toBeHidden();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('[data-hero-cta] a')).toBeVisible();
    // Nothing moves, so there is nothing to pause
    await expect(page.locator('[data-motion-toggle]:visible')).toHaveCount(0);
  });

  test('topic pictures hold still', async ({ page }) => {
    await page.goto('/models');
    const scene = page.locator('[data-scene-figure]').first();
    await expect(scene).toBeVisible();
    await expect(scene).not.toHaveClass(/is-animated/);
    await page.goto('/drako');
    await expect(page.locator('[data-sky-band] canvas')).toBeVisible();
    await expect(page.locator('[data-motion-toggle]:visible')).toHaveCount(0);
  });
});
