// Keeps each Reserve button on /buy pointed at the Stripe payment link for the quantity picked.
// A button lists its links in data-links, one per quantity (1, 2, 3); each link still lets the
// buyer change the quantity in checkout. The page's own script runs the stepper and the terms
// checkbox; this file only swaps the link, so it never blocks or starts a checkout itself.
(function () {
  document.querySelectorAll('[data-buybox]').forEach(function (box) {
    var cta = box.querySelector('[data-cta]');
    var out = box.querySelector('[data-qty-out]');
    if (!cta || !out) return;
    var links = (cta.getAttribute('data-links') || '').split(/\s+/).filter(Boolean);
    if (!links.length) return;
    function sync() {
      var qty = parseInt(out.textContent, 10) || 1;
      cta.href = links[Math.min(Math.max(qty, 1), links.length) - 1];
    }
    box.addEventListener('click', sync);
    sync();
  });
})();
