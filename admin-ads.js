/* Hoppiy Shopiy admin: "Ad photos" tab for the 16:9 slideshow. Uses the admin's own styles. */
(function () {
  const tabs = document.querySelector('.tabs');
  const btn = document.createElement('button');
  btn.className = 'tab'; btn.id = 'tAds'; btn.setAttribute('role', 'tab'); btn.setAttribute('aria-selected', 'false');
  btn.textContent = 'Ad photos';
  tabs.appendChild(btn);

  const sec = document.createElement('div');
  sec.id = 'pAds'; sec.hidden = true;
  sec.innerHTML = `<div class="box">
      <h2>Ad slideshow photos</h2>
      <p>These photos show one after another in the big 16:9 box on your shop, about 3 seconds each. Customers can also swipe. Add as many as you like.</p>
      <input id="adFiles" type="file" accept="image/*" multiple>
      <div class="msg" id="adMsg"></div>
      <div id="adList"></div>
    </div>`;
  document.getElementById('app').appendChild(sec);

  let slides = [];
  const msgEl = () => document.getElementById('adMsg');
  function draw() {
    document.getElementById('adList').innerHTML = slides.map((s, i) => `<div class="item">
        <img src="${s.url}" alt="" style="width:120px;height:68px;object-fit:cover;border-radius:8px">
        <div class="info">Photo ${i + 1}</div>
        <button class="btn sm" data-up="${i}" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button class="btn sm" data-dn="${i}" ${i === slides.length - 1 ? 'disabled' : ''}>▼</button>
        <button class="btn red" data-rm="${i}">Delete</button></div>`).join('') || '<p>No ad photos yet.</p>';
  }
  async function load() {
    try { slides = (await (await fetch('/api/products', { cache: 'no-store' })).json()).slides || []; } catch (e) {}
    draw();
  }
  async function save() { await api({ action: 'slides', slides }); draw(); }

  function show() {
    ['#pOrders', '#pProducts'].forEach(s => { const el = document.querySelector(s); if (el) el.hidden = true; });
    document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t === btn));
    sec.hidden = false; load();
  }
  btn.onclick = show;
  ['#tOrders', '#tProducts'].forEach(s => document.querySelector(s).addEventListener('click', () => {
    sec.hidden = true; btn.setAttribute('aria-selected', 'false');
  }));

  document.getElementById('adFiles').onchange = async e => {
    const files = [...e.target.files]; if (!files.length) return;
    try {
      for (let i = 0; i < files.length; i++) {
        say(msgEl(), `Uploading ${i + 1} of ${files.length}...`, true);
        const d = await api({ action: 'upload', data: await shrink(files[i], 1400) });
        slides.push({ url: d.url });
      }
      await save();
      say(msgEl(), 'Done. Your photos are live in the slideshow.', true);
    } catch (err) { say(msgEl(), err.message, false); }
    e.target.value = '';
  };
  document.getElementById('adList').onclick = async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    try {
      if (b.dataset.up !== undefined) { const i = +b.dataset.up; [slides[i - 1], slides[i]] = [slides[i], slides[i - 1]]; }
      else if (b.dataset.dn !== undefined) { const i = +b.dataset.dn; [slides[i + 1], slides[i]] = [slides[i], slides[i + 1]]; }
      else if (b.dataset.rm !== undefined) { if (!confirm('Delete this photo from the slideshow?')) return; slides.splice(+b.dataset.rm, 1); }
      else return;
      await save();
    } catch (err) { alert(err.message); }
  };
})();
