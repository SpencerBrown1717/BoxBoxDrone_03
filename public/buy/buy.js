// /buy page controls: gallery, mission, quantity, Box Wire add-on and the Stripe checkout link.
// Lives in its own file because the site CSP blocks inline scripts.
(function () {
  var PRICE = 599;
  var ADDON_PRICE = 249;
  // Stripe payment links by quantity, without and with the Box Wire.
  var LINKS = {
    "1": {
      "plain": "https://buy.stripe.com/eVqcN50pkgNMej4cgf3oA09",
      "wire": "https://buy.stripe.com/eVqcN50pkgNMej4cgf3oA09"
    },
    "2": {
      "plain": "https://buy.stripe.com/eVqcN50pkgNMej4cgf3oA09",
      "wire": "https://buy.stripe.com/eVqcN50pkgNMej4cgf3oA09"
    },
    "3": {
      "plain": "https://buy.stripe.com/eVqcN50pkgNMej4cgf3oA09",
      "wire": "https://buy.stripe.com/eVqcN50pkgNMej4cgf3oA09"
    }
  };

  var mainImg = document.getElementById('mainImg');
  var viewLabel = document.getElementById('viewLabel');
  var viewCaption = document.getElementById('viewCaption');
  document.querySelectorAll('.thumbs button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.thumbs button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      mainImg.src = b.dataset.src;
      mainImg.alt = b.dataset.alt;
      viewLabel.textContent = b.dataset.label;
      viewCaption.textContent = b.dataset.caption;
    });
  });

  var descs = {
    Show: 'Light shows in Sky Canvas. Two-way: fly out, perform, return. American flag preloaded.',
    Delivery: 'Burrito delivery, starting with batch 1. One-way last-mile flight, no return reserve. Person detection only \u2014 never facial recognition.',
    Drako: 'Reusable target drone. Two-way swarm flights for training ranges \u2014 built to be shot down, cheap to replace.'
  };
  var mission = 'Delivery';
  var qty = 1;
  var addon = false;

  function money(n) { return '$' + n.toLocaleString('en-US') + '.00'; }

  function checkoutUrl() {
    var set = LINKS[String(qty)] || LINKS['1'];
    var url = addon ? set.wire : set.plain;
    // The mission choice rides along on the Checkout Session as its client reference.
    return url + '?client_reference_id=mission-' + mission.toLowerCase();
  }

  function renderBuy() {
    var total = qty * PRICE + (addon ? ADDON_PRICE : 0);
    document.getElementById('qtyOut').textContent = qty;
    document.getElementById('total').textContent = money(total);
    var cta = document.getElementById('reserveCta');
    cta.textContent = 'Reserve now \u2014 ' + money(total);
    cta.href = checkoutUrl();
    document.getElementById('barCta').href = checkoutUrl();
    document.getElementById('barPrice').textContent = '$' + total.toLocaleString('en-US');
  }

  document.querySelectorAll('.variants button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.variants button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      mission = b.dataset.variant;
      document.getElementById('variantDesc').textContent = descs[mission];
      renderBuy();
    });
  });
  document.getElementById('minus').addEventListener('click', function () { if (qty > 1) { qty--; renderBuy(); } });
  document.getElementById('plus').addEventListener('click', function () { if (qty < 3) { qty++; renderBuy(); } });
  document.getElementById('addonBtn').addEventListener('click', function () {
    addon = !addon;
    this.setAttribute('aria-pressed', addon ? 'true' : 'false');
    this.textContent = addon ? 'Added' : 'Add';
    renderBuy();
  });
  renderBuy();
})();
