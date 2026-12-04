/* Hoppiy Shopiy extras: "Give size" for Clothing + big product preview.
   Uses your existing theme colours (no colour is set here). */
(function () {
  const SIZE_LIST = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const isCloth = p => !!p && String(p.category || '').toLowerCase() === 'clothing';

  const st = document.createElement('style');
  st.textContent = `
    .xs-big{background:var(--sky-l);border-radius:18px 18px 0 0;overflow:hidden;margin:-22px -22px 0}
    .xs-big img{width:100%;max-height:70vh;object-fit:contain;display:block;margin:auto}
    .xs-pv{padding-top:14px}
    .xs-pv h4{margin:4px 0 6px}
    .xs-pv p{margin:8px 0}
    .xs-sizes{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
    .xs-size{min-width:52px;border:2px solid var(--line);background:var(--cream);color:inherit;border-radius:10px;padding:9px 12px;font-weight:800;cursor:pointer}
    .xs-size[aria-pressed="true"]{border-color:var(--denim);background:var(--denim);color:var(--cream)}
  `;
  document.head.appendChild(st);

  /* 1) Tap the photo or name -> big picture first. Tap "Order" -> order form as before. */
  document.getElementById('grid').addEventListener('click', function (e) {
    if (e.target.closest('.add')) return;
    const v = e.target.closest('[data-id]');
    if (!v) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    openPreview(v.dataset.id);
  }, true);

  function openPreview(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    cur = p;
    document.getElementById('sheet').innerHTML = `
      <button class="x" aria-label="Close" onclick="closeModal()">×</button>
      <div class="xs-big"><img src="${esc(p.image)}" alt="${esc(p.name)}"></div>
      <div class="xs-pv">
        <div class="cat">${esc(p.category || '')}</div>
        <h4>${esc(p.name)}</h4>
        <div class="pr">${taka(p.price)} ${p.unit ? `<small>${esc(p.unit)}</small>` : ''}</div>
        ${p.desc ? `<p>${esc(p.desc)}</p>` : ''}
        ${p.colours ? `<div class="muted">Colours: ${esc(p.colours)}</div>` : ''}
        <button class="btn wide" id="xs-order">Order this</button>
      </div>`;
    document.getElementById('xs-order').onclick = () => openOrder(p.id);
    document.getElementById('modal').classList.add('open');
    document.body.classList.add('lock');
  }

  /* 2) "Give size" appears on the order form for Clothing items only */
  const baseStep = stepForm;
  stepForm = function () {
    baseStep();
    if (!isCloth(cur)) return;
    const opts = document.querySelector('#o-same').closest('.opts');
    const colourLabel = opts.previousElementSibling;
    const wrap = document.createElement('div');
    wrap.innerHTML = `<label>Give size</label><div class="xs-sizes">${SIZE_LIST.map(s =>
      `<button type="button" class="xs-size" data-s="${s}" aria-pressed="${form.size === s}">${s}</button>`).join('')}</div>`;
    colourLabel.parentNode.insertBefore(wrap, colourLabel);
    wrap.querySelectorAll('.xs-size').forEach(b => b.onclick = () => {
      form.size = b.dataset.s;
      wrap.querySelectorAll('.xs-size').forEach(x => x.setAttribute('aria-pressed', x === b));
    });
  };

  /* 3) Size is required for Clothing and is written into the Instagram message */
  const baseSubmit = submit;
  submit = function () {
    if (isCloth(cur) && !form.size) {
      const err = document.getElementById('err');
      err.style.display = 'block'; err.textContent = 'Please choose your size.';
      return;
    }
    baseSubmit();
    if (isCloth(cur) && form.size && document.querySelector('.sum')) {
      msg = msg.replace(/(Quantity: [^\n]*\n)/, `$1Size: ${form.size}\n`);
      document.querySelector('.sum').textContent = msg;
    }
  };
})();
