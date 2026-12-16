// /buy page controls: the gallery and the pre-order terms checkbox.
// Lives in its own file because the site CSP blocks inline scripts.
(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.thumbs button'));
  var mainImg = document.getElementById('mainImg');
  var caption = document.getElementById('viewCaption');
  var current = 0;
  function show(i) {
    current = (i + buttons.length) % buttons.length;
    buttons.forEach(function (b, j) { b.setAttribute('aria-pressed', j === current ? 'true' : 'false'); });
    var b = buttons[current];
    mainImg.src = b.dataset.src;
    mainImg.alt = b.dataset.alt;
    caption.textContent = b.dataset.caption;
  }
  buttons.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
  document.getElementById('galPrev').addEventListener('click', function () { show(current - 1); });
  document.getElementById('galNext').addEventListener('click', function () { show(current + 1); });

  // Reserve now waits for the pre-order terms checkbox.
  var box = document.getElementById('termsBox');
  var cta = document.getElementById('reserveCta');
  var note = document.getElementById('termsNote');
  cta.addEventListener('click', function (e) {
    if (box.checked) return;
    e.preventDefault();
    note.hidden = false;
    box.focus();
  });
  box.addEventListener('change', function () { if (box.checked) note.hidden = true; });
})();
