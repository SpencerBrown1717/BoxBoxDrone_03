import { test } from 'node:test';
import assert from 'node:assert/strict';
import checkout from '../api/checkout.js';

const origin = 'https://www.boxboxdrone.com';
const target = origin + '/api/checkout';
const hosted = 'https://checkout.stripe.com/c/pay/example#local';
const ids = {
  drone: 'plink_1Un7xgFb1FLXOkojQ6dWjEVx',
  props: 'plink_1Un7y4Fb1FLXOkojbxlRymnr',
  spool: 'plink_1Un7xvFb1FLXOkoj2CibxKNG',
};
const amounts = { drone: 59900, props: 7900, spool: 24900, module: 14900 };
const order = { items: { drone: 1, props: 2, spool: 1, module: 3 }, terms: true };
let clientNumber = 0;

function price(sku) {
  return {
    id: 'price_' + sku, product: 'prod_' + sku, currency: 'usd', unit_amount: amounts[sku],
    type: 'one_time', active: true, livemode: true, billing_scheme: 'per_unit',
  };
}

function paymentLink(sku) {
  return {
    id: ids[sku], active: true, livemode: true, currency: 'usd',
    shipping_options: [{ shipping_amount: 0, shipping_rate: 'shr_free' }],
    shipping_address_collection: { allowed_countries: ['US'] },
    automatic_tax: { enabled: true }, phone_number_collection: { enabled: true },
    line_items: { has_more: false, data: [{ price: price(sku), quantity: 1 }] },
    optional_items: ['module', 'props', 'spool'].filter(name => name !== sku)
      .map(name => ({ price: 'price_' + name, quantity: 1 })),
  };
}

// Every test replaces fetch before supplying the fake key. No Stripe calls.
function fixture(t) {
  const key = process.env.BOXBOX_STRIPE_KEY;
  t.after(() => {
    if (key === undefined) delete process.env.BOXBOX_STRIPE_KEY;
    else process.env.BOXBOX_STRIPE_KEY = key;
  });
  const requests = [];
  const data = {
    links: Object.fromEntries(Object.keys(ids).map(sku => [sku, paymentLink(sku)])),
    module: price('module'),
    session: {
      object: 'checkout.session', url: hosted, mode: 'payment', currency: 'usd',
      amount_subtotal: 145300, status: 'open', payment_status: 'unpaid', livemode: true,
      automatic_tax: { enabled: true }, total_details: { amount_shipping: null },
      shipping_address_collection: { allowed_countries: ['US'] },
    },
  };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const { pathname } = new URL(url);
    requests.push({ url, ...options });
    if (pathname === '/v1/checkout/sessions') return Response.json(data.session);
    if (pathname === '/v1/prices/price_module') return Response.json(data.module);
    const sku = Object.keys(ids).find(name => pathname === '/v1/payment_links/' + ids[name]);
    return Response.json(data.links[sku]);
  });
  process.env.BOXBOX_STRIPE_KEY = 'placeholder';
  const ip = '192.0.2.' + ++clientNumber;
  const post = (body = order, headers = {}) => checkout.fetch(new Request(target, {
    method: 'POST',
    headers: { origin, 'x-forwarded-for': ip, 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
  return { data, requests, post };
}

test('exact mixed order with Stripe tax and a fixed US address restriction', async t => {
  const { post, requests } = fixture(t);
  const key = crypto.randomUUID();
  const result = await post(order, { 'Idempotency-Key': key });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await result.json(), { url: hosted });
  assert.equal(requests.length, 5);
  for (const request of requests.slice(0, 3)) {
    assert.deepEqual(new URL(request.url).searchParams.getAll('expand[]'), ['line_items', 'optional_items']);
  }
  for (const req of requests) {
    assert.equal(new URL(req.url).origin, 'https://api.stripe.com');
    assert.equal(req.headers['Stripe-Version'], '2026-11-18.endive');
    assert.equal(req.redirect, 'error');
  }
  const { body, headers, method } = requests.at(-1);
  assert.equal(method, 'POST');
  assert.equal(headers['Idempotency-Key'], 'boxbox-buy-' + key);
  assert.deepEqual([...body].filter(([k]) => k.startsWith('line_items')).map(([, v]) => v),
    ['price_drone', '1', 'price_props', '2', 'price_spool', '1', 'price_module', '3']);
  assert.equal(body.get('shipping_address_collection[allowed_countries][0]'), 'US');
  assert.equal(body.get('shipping_options[0][shipping_rate]'), 'shr_free');
  assert.equal(body.get('automatic_tax[enabled]'), 'true');
  assert.equal(body.get('phone_number_collection[enabled]'), 'true');
  assert.equal(body.get('success_url'), origin + '/buy?checkout=returned');
  assert.equal(body.get('cancel_url'), origin + '/buy?checkout=cancelled');
  assert.equal(body.get('mode'), 'payment');
  await post(order, { 'Idempotency-Key': key });
  assert.deepEqual(requests.at(-1).headers, headers);
  assert.equal(requests.at(-1).body.toString(), body.toString());
});

test('read the primary Price without an extra expansion and accept a hydrated shipping rate', async t => {
  const { post, data, requests } = fixture(t);
  data.links.drone.shipping_options[0].shipping_rate = { id: 'shr_free', object: 'shipping_rate' };
  data.session.amount_subtotal = amounts.drone;
  data.session.total_details.amount_shipping = 0;
  const result = await post({ items: { drone: 1 }, terms: true });
  assert.equal(result.status, 200);
  assert.equal(requests.length, 2);
  assert.deepEqual(new URL(requests[0].url).searchParams.getAll('expand[]'), ['line_items']);
  assert.equal(requests[1].body.get('shipping_options[0][shipping_rate]'), 'shr_free');
});

test('any single item works, including the optional replacement module', async t => {
  const { post, data, requests } = fixture(t);
  for (const [sku, value] of Object.entries(amounts)) {
    data.session.amount_subtotal = value * 2;
    const result = await post({ items: { drone: 0, [sku]: 2 }, terms: true });
    assert.equal(result.status, 200, sku);
    const form = requests.at(-1).body;
    assert.equal(form.get('line_items[0][price]'), 'price_' + sku);
    assert.equal(form.get('line_items[0][quantity]'), '2');
    assert.equal(form.has('line_items[1][price]'), false);
  }
});

test('UI can distinguish missing configuration without a request to Stripe', async t => {
  const { requests, post } = fixture(t);
  delete process.env.BOXBOX_STRIPE_KEY;
  const res = await post();
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { code: 'unconfigured' });
  assert.equal(requests.length, 0);
});

test('reject malformed or cross-origin orders without invoking Stripe', async t => {
  const { requests, post } = fixture(t);
  assert.equal((await checkout.fetch(new Request(target))).status, 405);
  assert.equal((await post(order, { origin: 'https://other.example' })).status, 403);
  assert.equal((await post(order, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post(order, { 'Content-Length': '3000' })).status, 413);
  assert.equal((await post(order, { 'Idempotency-Key': 'guessable' })).status, 400);
  for (const items of [null, [], {}, { drone: 0 }, { props: -1 }, { spool: 1.5 }, { drone: 4 },
    { module: '1' }, { drone: true }, { other: 1 }, { constructor: 1 }, { drone: 1, price: 1 }]) {
    assert.equal((await post({ items, terms: true })).status, 400);
  }
  for (const bad of [null, '{', { ...order, terms: false }, { ...order, terms: 'true' },
    { ...order, success_url: 'https://other.example' }, { ...order, amount: 1 }]) {
    assert.equal((await post(bad)).status, 400);
  }
  assert.equal(requests.length, 0);
});

test('refuse unsafe prices, shipping drift and ambiguous or disabled sources before creating a session', async t => {
  const { requests, post, data } = fixture(t);
  const original = structuredClone(data);
  const mutations = [
    d => d.links.drone.active = false,
    d => d.links.drone.restrictions = { completed_sessions: { limit: 100 } },
    d => d.links.props.line_items.data[0].price.unit_amount++,
    d => d.links.props.line_items.data[0].price = null,
    d => d.links.props.line_items.data[0].quantity = 2,
    d => d.links.spool.automatic_tax.enabled = false,
    d => d.links.spool.shipping_options[0].shipping_amount = 2500,
    d => d.links.spool.shipping_options[0].shipping_rate = {},
    d => d.links.props.line_items.has_more = true,
    d => d.links.spool.optional_items.shift(),
    d => d.links.drone.optional_items.push({ price: 'price_module' }),
    d => d.module.currency = 'cad',
    d => d.module.type = 'recurring',
    d => d.module.active = false,
    d => d.module.product = 'prod_props',
    d => d.module.id = 'price_other',
    d => d.module.transform_quantity = { divide_by: 2 },
  ];
  for (const mutate of mutations) {
    Object.assign(data, structuredClone(original));
    mutate(data);
    const result = await post(order, { 'x-forwarded-for': '192.0.2.' + ++clientNumber });
    assert.equal(result.status, 502, String(mutate));
  }
  assert.equal(requests.some(req => req.method === 'POST'), false);
});

test('reject a changed subtotal and untrusted destinations and mask upstream errors', async t => {
  const { data, post } = fixture(t);
  for (const update of [{ amount_subtotal: 14900 }, { url: 'https://checkout.stripe.com.example.org/' },
    { url: 'https://checkout.stripe.com@other.example/' }, { status: 'expired' }, { livemode: false },
    { url: 'blob:https://checkout.stripe.com/c/pay/fake' }, { mode: 'subscription' }, { payment_status: 'paid' },
    { shipping_address_collection: { allowed_countries: ['US', 'CA'] } }, { automatic_tax: { enabled: false } },
    { total_details: { amount_shipping: 200 } }]) {
    const prev = data.session;
    data.session = { ...prev, ...update };
    assert.equal((await post(order, { 'x-forwarded-for': '192.0.2.' + ++clientNumber })).status, 502);
    data.session = prev;
  }
  globalThis.fetch.mock.mockImplementation(async () => { throw Error('hidden upstream details'); });
  const result = await post();
  assert.deepEqual(await result.json(), { code: 'checkout_unavailable' });
  assert.equal(result.status, 502);
});

test('burst limit rejects excess requests before contacting Stripe', async t => {
  const { post, requests } = fixture(t);
  t.mock.method(Date, 'now', () => 120000);
  for (let i = 0; i < 10; i++) assert.equal((await post()).status, 200);
  const count = requests.length;
  assert.equal((await post()).status, 429);
  assert.equal(requests.length, count);
});
