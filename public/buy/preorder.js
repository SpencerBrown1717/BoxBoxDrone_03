document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const stage = gallery.querySelector('[data-stage]');
  const caption = gallery.querySelector('[data-cap-el]');
  const note = gallery.querySelector('[data-sub-el]');
  const thumbnails = gallery.querySelectorAll('[data-full-src]');
  let current = 0;

  function show(index) {
    current = (index + thumbnails.length) % thumbnails.length;
    const selected = thumbnails[current];
    stage.src = selected.dataset.fullSrc;
    stage.alt = selected.dataset.alt || selected.getAttribute('aria-label').replace(/^View: /, '');
    caption.textContent = selected.dataset.cap;
    note.textContent = selected.dataset.sub;
    thumbnails.forEach((thumbnail) => {
      const active = thumbnail === selected;
      thumbnail.classList.toggle('sel', active);
      thumbnail.setAttribute('aria-pressed', String(active));
    });
  }

  thumbnails.forEach((thumbnail, index) => {
    thumbnail.addEventListener('click', () => show(index));
  });
  gallery.querySelector('[data-prev]').addEventListener('click', () => show(current - 1));
  gallery.querySelector('[data-next]').addEventListener('click', () => show(current + 1));
});

document.querySelectorAll('[data-buybox]').forEach(function(box){
  // Quantity and add-ons are chosen on Stripe's checkout; the page only gates the link on the terms box.
  var cta = box.querySelector('[data-cta]');
  var terms = box.querySelector('[data-terms]');
  var wrap = box.querySelector('[data-terms-wrap]');
  cta.addEventListener('click', function(e){
    if (!terms.checked){
      e.preventDefault();
      wrap.classList.remove('nudge');
      void wrap.offsetWidth;
      wrap.classList.add('nudge');
      terms.focus();
    }
  });
  terms.addEventListener('change', function(){ wrap.classList.remove('nudge'); });
});
