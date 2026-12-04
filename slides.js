/* Hoppiy Shopiy: 16:9 ad slideshow above the shop. Uses your theme colours (no colour is set here). */
(function () {
  const st = document.createElement('style');
  st.textContent = `
    .hs-ads{max-width:1000px;margin:26px auto 0;padding:0 4vw}
    .hs-track{aspect-ratio:16/9;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;border-radius:22px;
      border:3px solid var(--cream);background:var(--sky-l);scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
    .hs-track::-webkit-scrollbar{display:none}
    .hs-track img{flex:0 0 100%;width:100%;height:100%;object-fit:cover;scroll-snap-align:start;scroll-snap-stop:always;user-select:none;-webkit-user-drag:none}
    .hs-dots{display:flex;gap:7px;justify-content:center;margin-top:10px}
    .hs-dots i{width:9px;height:9px;border-radius:50%;background:var(--line);transition:width .3s}
    .hs-dots i.on{background:var(--denim);width:22px;border-radius:99px}
  `;
  document.head.appendChild(st);

  const sec = document.createElement('section');
  sec.className = 'hs-ads'; sec.id = 'hs-ads'; sec.hidden = true; sec.setAttribute('aria-label', 'Featured photos');
  sec.innerHTML = '<div class="hs-track" id="hs-track"></div><div class="hs-dots" id="hs-dots"></div>';
  document.getElementById('shop').before(sec); // sits just above "Our Collection"

  const track = document.getElementById('hs-track');
  let timer = null, idx = 0, pausedUntil = 0;

  function mark() { [...document.getElementById('hs-dots').children].forEach((d, i) => d.classList.toggle('on', i === idx)); }
  function start() {
    clearInterval(timer);
    if (track.children.length < 2) return;
    timer = setInterval(() => {
      if (Date.now() < pausedUntil || document.hidden) return;
      idx = (idx + 1) % track.children.length;
      track.scrollTo({ left: idx === 0 ? 0 : idx * track.clientWidth, behavior: idx === 0 ? 'auto' : 'smooth' });
      mark();
    }, 3000); // each photo shows about 3 seconds
  }
  function render(list) {
    if (!list.length) { sec.hidden = true; return; }
    sec.hidden = false;
    track.innerHTML = list.map((s, i) => `<img src="${s.url}" alt="Hoppiy Shopiy photo ${i + 1}" loading="${i < 2 ? 'eager' : 'lazy'}">`).join('');
    document.getElementById('hs-dots').innerHTML = list.map(() => '<i></i>').join('');
    idx = 0; mark(); start();
  }
  ['pointerdown', 'touchstart', 'wheel'].forEach(ev => track.addEventListener(ev, () => { pausedUntil = Date.now() + 6000; }, { passive: true }));
  track.addEventListener('scroll', () => { if (track.clientWidth) { idx = Math.round(track.scrollLeft / track.clientWidth); mark(); } }, { passive: true });

  fetch('/api/products', { cache: 'no-store' }).then(r => r.json()).then(d => render(d.slides || [])).catch(() => {});
})();
