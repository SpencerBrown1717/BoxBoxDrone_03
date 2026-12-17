import { bundles, kit, price, products, subtotal, type Item } from '../content/shop';

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const stage = find<HTMLImageElement>('[data-stage]');
const zoom = find<HTMLDialogElement>('#zoom');
const views = all('[data-view]');
let current = 0;

function show(index: number) {
  current = (index + views.length) % views.length;
  const view = views[current];
  views.forEach(button => button.setAttribute('aria-pressed', String(view === button)));
  for (const img of [stage, find<HTMLImageElement>('#zoom img')]) {
    img.setAttribute('src', view.querySelector('img')!.getAttribute('src')!);
    img.alt = view.dataset.alt!;
  }
  find('[data-index]').textContent = (current + 1) + ' / ' + views.length;
  find('[data-caption-text]').textContent = find('.zoom-controls span').textContent = view.dataset.caption!;
  zoom.classList.remove('magnify');
  find('.zoom-area').scrollTo(0, 0);
}
function preview(id: Item) {
  const key = id === 'spool' && cart.drone ? 'wire' : id;
  show(views.findIndex(view => view.dataset.view === key));
}
views.forEach((button, i) => button.addEventListener('click', () => show(i)));
all('[data-next]').forEach(button => button.addEventListener('click', () => show(current + 1)));
all('[data-prev]').forEach(button => button.addEventListener('click', () => show(current - 1)));
find('[data-zoom]').addEventListener('click', () => { show(current); zoom.showModal(); });
find<HTMLImageElement>('#zoom img').addEventListener('click', event => {
  const pane = find('.zoom-area');
  const img = find<HTMLImageElement>('#zoom img');
  const x = event.offsetX / img.clientWidth;
  const y = event.offsetY / img.clientHeight;
  if (zoom.classList.toggle('magnify')) pane.scrollTo(x * img.clientWidth - pane.clientWidth / 2, y * img.clientHeight - pane.clientHeight / 2);
});
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}
for (const gallery of [find('[data-gallery]'), zoom]) {
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
      if (document.activeElement?.hasAttribute('data-view')) views[current].focus();
    }
  });
  let start: Touch | undefined;
  gallery.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && !(zoom.open && zoom.classList.contains('magnify')) ? event.touches[0] : undefined;
  }, { passive: true });
  gallery.addEventListener('touchend', event => {
    if (!start || (zoom.open && zoom.classList.contains('magnify'))) return;
    const end = event.changedTouches[0];
    const distance = end.clientX - start.clientX;
    if (Math.abs(distance) > Math.max(44, Math.abs(end.clientY - start.clientY) * 1.5)) show(current + (distance > 0 ? -1 : 1));
    start = undefined;
  }, { passive: true });
}

const order = find<HTMLFormElement>('#order');
const cta = find<HTMLButtonElement>('[data-cta]');
const terms = find<HTMLInputElement>('[data-terms]');
const error = find('#error');
const handoff = find<HTMLDialogElement>('#handoff');
const key = 'boombox-order-v1';
const hostedOnly = order.dataset.hosted === 'true';
function moduleOnly() { return cart.module > 0 && !cart.drone && !cart.props && !cart.spool; }
let cart = kit(['drone']);
let attempt = '';
let busy = false;

function render() {
  const total = subtotal(cart);
  const count = Object.values(cart).reduce((sum, n) => sum + n, 0);
  for (const { id, price: unit } of products) {
    const qty = cart[id];
    find<HTMLInputElement>('[data-item="' + id + '"]').checked = !!qty;
    const line = find('[data-line="' + id + '"]');
    line.hidden = !qty;
    line.querySelector('select')!.value = String(qty || 1);
    line.querySelector('[data-amount]')!.textContent = price(unit * qty);
    const add = find('[data-add="' + id + '"]');
    if (add) add.textContent = qty ? 'Remove from order' : 'Add to order';
  }
  for (const bundle of bundles) {
    const selected = products.every(p => cart[p.id] === +bundle.items.includes(p.id));
    const button = find('[data-bundle="' + bundle.id + '"]');
    button.setAttribute('aria-pressed', String(selected));
    button.querySelector('.bundle-action')!.textContent = selected ? 'Selected' : 'Select bundle';
  }
  find('[data-count]').textContent = String(count);
  find('[data-total]').textContent = find('[data-mobile-price]').textContent = price(total);
  find('#empty').hidden = count > 0;
  find('[data-shipping]').textContent = cart.drone ? 'Free U.S. delivery' : 'U.S. delivery';
  find('[data-ship-date]').textContent = cart.drone ? 'We aim to ship the first 100 drones by Christmas 2027.'
    : cart.spool && !cart.props && !cart.module ? 'Ships directly from the factory.' : 'Spare parts ship with the first batch.';
  const inquire = hostedOnly && moduleOnly();
  find('.terms').hidden = inquire;
  find('#hosted-note').hidden = !hostedOnly || count <= 1 || inquire;
  terms.checked = false;
  terms.disabled = !count || inquire;
  cta.disabled = !count;
  cta.textContent = inquire ? 'Request this module' : 'Pre-order now';
  error.hidden = true;
  attempt = '';
  try { sessionStorage.setItem(key, JSON.stringify(cart)); } catch { /* Storage is optional. */ }
}

function toggle(id: Item) {
  if (busy) return;
  cart[id] = cart[id] ? 0 : 1;
  render();
  const shown = cart[id] ? id : products.find(p => cart[p.id])?.id;
  preview(shown ?? 'drone');
}

for (const { id } of products) {
  find('[data-item="' + id + '"]').addEventListener('change', () => toggle(id));
  const qty = find<HTMLSelectElement>('[data-qty="' + id + '"]');
  qty.addEventListener('change', () => {
    if (qty.value === '0') {
      toggle(id);
      find('[data-item="' + id + '"]').focus();
    } else {
      cart[id] = Number(qty.value);
      render();
    }
  });
  find('[data-add="' + id + '"]')?.addEventListener('click', () => {
    toggle(id);
    find('[data-item="' + id + '"]').focus();
  });
}
for (const bundle of bundles) {
  find('[data-bundle="' + bundle.id + '"]').addEventListener('click', () => {
    cart = kit(bundle.items);
    render();
    preview(cart.spool ? 'spool' : 'drone');
    find('[data-item="drone"]').focus({ preventScroll: true });
    find('#boombox').scrollIntoView();
  });
}

function report(message: string) {
  error.textContent = message;
  error.hidden = false;
}

// Payment Links cannot preselect optional items. Never silently send a partial order.
function hostedCheckout() {
  const chosen = products.filter(p => cart[p.id]);
  const primary = chosen.find(p => p.link);
  if (!primary) {
    report('Stripe offers a spare BoxWing as an add-on. To order just the module, ');
    const contact = document.createElement('a');
    contact.href = '/contact?topic=preorder';
    contact.textContent = 'contact BoxBox Drone.';
    error.append(contact);
    return;
  }
  if (chosen.length === 1 && cart[primary.id] === 1) {
    location.assign(primary.link);
    return;
  }
  find('#primary-item').textContent = '1 × ' + primary.name;
  const checkoutNames = { drone: 'Boombox VTOL drone', props: 'Toroidal Quiet Propeller Set (4)', module: 'BoxWing VTOL module', spool: 'Fiber-Optic Tether Spool (5 km)' };
  find('#instructions').replaceChildren(...chosen.map(p => {
    const item = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = cart[p.id] + ' × ' + checkoutNames[p.id];
    item.append(label, price(cart[p.id] * p.price));
    return item;
  }));
  find('[data-expected]').textContent = price(subtotal(cart));
  find<HTMLAnchorElement>('[data-payment-link]').href = primary.link;
  handoff.showModal();
}

function pending(value: boolean) {
  busy = value;
  for (const el of all('.choices, #order, #bundles, #accessories')) el.inert = value;
  cta.textContent = value ? 'Preparing checkout…' : 'Pre-order now';
}

order.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !subtotal(cart)) return;
  if (hostedOnly && moduleOnly()) { location.assign('/contact?topic=preorder'); return; }
  if (!terms.checked) return;
  if (hostedOnly) return hostedCheckout();
  error.hidden = true;
  pending(true);
  try {
    attempt ||= crypto.randomUUID();
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': attempt },
      body: JSON.stringify({ items: cart, terms: true }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404) return hostedCheckout(); // Static preview.
    const result = await response.json();
    if (response.status === 503 && result.code === 'unconfigured') return hostedCheckout();
    if (response.status === 429) return report('Please wait a minute before trying checkout again.');
    if (!response.ok) throw new Error();
    const target = new URL(result.url);
    if (target.protocol !== 'https:' || target.origin !== 'https://checkout.stripe.com' || target.username || target.password) throw new Error();
    location.assign(target.href);
  } catch {
    report('We couldn’t open checkout. Your selection is saved here. Try again or contact us below.');
  } finally {
    pending(false);
  }
});

const status = new URLSearchParams(location.search).get('checkout');
if (status === 'cancelled' || status === 'returned') {
  const note = find('#return-note');
  note.hidden = false;
  note.textContent = status === 'cancelled' ? 'Checkout canceled. Review your order below.'
    : 'Check your email for a Stripe receipt. Contact us if it hasn’t arrived.';
  history.replaceState(null, '', location.pathname);
}
try {
  if (status === 'returned') sessionStorage.removeItem(key);
  const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null');
  if (saved && products.every(p => Number.isInteger(saved[p.id]) && saved[p.id] >= 0 && saved[p.id] <= 3)) {
    for (const p of products) cart[p.id] = saved[p.id];
  }
} catch { /* Keep the default selection. */ }
render();
if (!cart.drone || cart.spool) preview(cart.drone ? 'spool' : products.find(p => cart[p.id])?.id ?? 'drone');
window.addEventListener('pageshow', event => {
  if (event.persisted) { pending(false); render(); }
});
const mobileOrder = find('.mobile-order');
new IntersectionObserver(([entry]) => {
  mobileOrder.hidden = entry.isIntersecting || entry.boundingClientRect.top < 0;
}).observe(order);
