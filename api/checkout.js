// Only these merchant-controlled links can supply Stripe prices. The module is
// the one shared accessory without a standalone link. All amounts are cents.
const links = {
  drone: 'plink_1Un7xgFb1FLXOkojQ6dWjEVx',
  props: 'plink_1Un7y4Fb1FLXOkojbxlRymnr',
  spool: 'plink_1Un7xvFb1FLXOkoj2CibxKNG',
};
const cents = { drone: 59900, props: 7900, spool: 24900, module: 14900 };
const shop = 'https://www.boxboxdrone.com/buy';

function validCart(body) {
  const items = body?.items;
  return body?.terms === true && Object.keys(body).length === 2 &&
    items && typeof items === 'object' && !Array.isArray(items) &&
    Object.entries(items).every(([sku, qty]) =>
      Object.hasOwn(cents, sku) && Number.isInteger(qty) && qty >= 0 && qty <= 3
    ) && Object.values(items).some(qty => qty > 0);
}

// Best-effort per warm instance. Vercel overwrites x-forwarded-for at the edge.
const attempts = new Map();
let minute;
function rateLimited(ip) {
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) {
    attempts.clear();
    minute = now;
  }
  const count = attempts.get(ip) ?? 0;
  if (count >= 10 || (!count && attempts.size >= 2048)) return true;
  attempts.set(ip, count + 1);
  return false;
}

async function stripe(path, signal, body, attempt) {
  const headers = {
    Authorization: `Bearer ${process.env.BOXBOX_STRIPE_KEY}`,
    'Stripe-Version': '2026-11-18.endive',
  };
  if (body) headers['Idempotency-Key'] = `boxbox-buy-${attempt}`;
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? 'POST' : 'GET', headers, body, signal, redirect: 'error',
  });
  if (!response.ok) throw new Error('Stripe unavailable');
  return response.json();
}

function verifyPrice(price, sku) {
  if (!price?.active || !price.livemode || price.currency !== 'usd' ||
      price.type !== 'one_time' || price.billing_scheme !== 'per_unit' ||
      price.transform_quantity || price.custom_unit_amount || price.unit_amount !== cents[sku] ||
      !/^price_[a-zA-Z0-9]+$/.test(price.id) || !/^prod_[a-zA-Z0-9]+$/.test(price.product)) {
    throw new Error('Unexpected price');
  }
  return price;
}

function shippingRate({ shipping_rate }) {
  return typeof shipping_rate === 'string' ? shipping_rate : shipping_rate?.id;
}

async function getCatalog(items, signal) {
  const needed = Object.keys(links).filter(sku => items[sku] || items.module);
  // Only the primary line contains a Price object. Optional items carry price IDs.
  const expand = items.module ? 'expand[]=line_items&expand[]=optional_items' : 'expand[]=line_items';
  const sources = await Promise.all(needed.map(sku =>
    stripe(`payment_links/${links[sku]}?${expand}`, signal)
  ));
  const prices = {};
  for (const [i, link] of sources.entries()) {
    const sku = needed[i];
    if (link.id !== links[sku] || !link.livemode || !link.active || link.currency !== 'usd' ||
        link.restrictions?.completed_sessions || !link.automatic_tax?.enabled ||
        !link.shipping_address_collection?.allowed_countries.includes('US') ||
        link.shipping_options.some(option => option.shipping_amount !== 0 || !/^shr_[a-zA-Z0-9]+$/.test(shippingRate(option))) ||
        link.line_items.has_more || link.line_items.data.length !== 1 || link.line_items.data[0].quantity !== 1) {
      throw new Error('Unexpected payment link');
    }
    prices[sku] = verifyPrice(link.line_items.data[0].price, sku);
  }

  if (items.module) {
    const primary = Object.values(prices).map(price => price.id);
    const shared = sources[0].optional_items.filter(({ price }) =>
      !primary.includes(price) && sources.every(link => link.optional_items.some(item => item.price === price))
    );
    if (shared.length !== 1 || !/^price_[a-zA-Z0-9]+$/.test(shared[0].price)) {
      throw new Error('Ambiguous module');
    }
    prices.module = verifyPrice(await stripe(`prices/${shared[0].price}`, signal), 'module');
    if (prices.module.id !== shared[0].price) throw new Error('Unexpected module');
  }
  if (new Set(Object.values(prices).map(price => price.product)).size !== Object.keys(prices).length) {
    throw new Error('Duplicate product');
  }
  return { prices, source: sources[0] };
}

async function createSession(items, attempt) {
  const signal = AbortSignal.timeout(9000);
  const { prices, source } = await getCatalog(items, signal);
  const form = new URLSearchParams({
    mode: 'payment',
    success_url: shop + '?checkout=returned',
    cancel_url: shop + '?checkout=cancelled',
    'adaptive_pricing[enabled]': 'false',
    'automatic_tax[enabled]': 'true',
    'shipping_address_collection[allowed_countries][0]': 'US',
    'phone_number_collection[enabled]': String(source.phone_number_collection.enabled),
    'metadata[storefront]': 'boxbox-buy',
    'metadata[preorder_terms]': 'accepted',
    'payment_intent_data[metadata][storefront]': 'boxbox-buy',
  });
  source.shipping_options.forEach((option, i) => {
    form.set(`shipping_options[${i}][shipping_rate]`, shippingRate(option));
  });
  if (source.consent_collection?.terms_of_service === 'required') {
    form.set('consent_collection[terms_of_service]', 'required');
  }
  if (source.custom_text?.submit?.message) form.set('custom_text[submit][message]', source.custom_text.submit.message);

  let subtotal = 0;
  Object.keys(cents).filter(sku => items[sku]).forEach((sku, i) => {
    form.set(`line_items[${i}][price]`, prices[sku].id);
    form.set(`line_items[${i}][quantity]`, String(items[sku]));
    subtotal += cents[sku] * items[sku];
  });

  const session = await stripe('checkout/sessions', signal, form, attempt);
  const url = new URL(session.url);
  const destinations = session.shipping_address_collection?.allowed_countries;
  if (session.object !== 'checkout.session' || !session.livemode || session.mode !== 'payment' ||
      session.status !== 'open' || session.payment_status !== 'unpaid' || session.currency !== 'usd' ||
      session.amount_subtotal !== subtotal || !session.automatic_tax?.enabled || session.total_details?.amount_shipping ||
      destinations?.length !== 1 || destinations[0] !== 'US' ||
      url.protocol !== 'https:' || url.origin !== 'https://checkout.stripe.com' ||
      url.username || url.password) {
    throw new Error('Unexpected checkout session');
  }
  return session.url;
}

async function checkout(request) {
  const reply = (status, data, headers) =>
    Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
  if (request.method !== 'POST') return reply(405, { code: 'method_not_allowed' }, { Allow: 'POST' });
  const headers = request.headers;
  const url = new URL(request.url);
  const origin = headers.get('origin');
  const host = headers.get('host') ?? url.host;
  if (origin !== `https://${host}` && !(url.protocol === 'http:' && origin === url.origin)) {
    return reply(403, { code: 'invalid_origin' });
  }
  if (headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return reply(415, { code: 'json_required' });
  }
  if (Number(headers.get('content-length')) > 1024) return reply(413, { code: 'too_large' });
  const body = await request.json().catch(() => null);
  if (!validCart(body)) return reply(400, { code: 'invalid_order' });
  if (!process.env.BOXBOX_STRIPE_KEY) return reply(503, { code: 'unconfigured' });
  const attempt = headers.get('idempotency-key') ?? crypto.randomUUID();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attempt)) {
    return reply(400, { code: 'invalid_attempt' });
  }
  if (rateLimited(headers.get('x-forwarded-for'))) {
    return reply(429, { code: 'rate_limited' }, { 'Retry-After': '60' });
  }
  try {
    return reply(200, { url: await createSession(body.items, attempt) });
  } catch {
    // No Stripe responses, credentials, or customer data should reach a client or log.
    return reply(502, { code: 'checkout_unavailable' });
  }
}

export default { fetch: checkout };
