/* 七頁手機版的互動，只在 599px 以下動。沒有這支的時候：規矩全部攤開、機器那段是一張張圖，內容一樣看得到。 */
(() => {
  const small = matchMedia('(max-width:599px)'), calm = matchMedia('(prefers-reduced-motion: reduce)'), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* 規矩、還沒做到的：點名稱才打開說明 */
  const rows = $$('.facts div').map((d) => ({ dt: d.querySelector('dt'), dd: d.querySelector('dd') }));
  function facts(on) {
    rows.forEach(({ dt, dd }) => {
      const had = dt.querySelector('button');
      if (on && !had) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = dt.textContent; b.setAttribute('aria-expanded', 'false'); dt.replaceChildren(b); dd.classList.add('shut');
        b.addEventListener('click', () => { const open = dd.classList.toggle('shut') === false; b.setAttribute('aria-expanded', open); });
      } else if (!on && had) { dt.textContent = had.textContent; dd.classList.remove('shut'); }
    });
  }

  /* 門口機器：同一台停著，手指滑到哪一段，螢幕就換成哪一張 */
  const stage = document.querySelector('.stage'), clamp = (v) => Math.min(1, Math.max(0, v)), ease = (t) => t * t * (3 - 2 * t);
  const SHOW = [['come', .2], ['ok', .43], ['early', .66], ['late', .95], ['lang', 1.55], ['bell', 9]], STAY = [.95, .6, .4], IN = .09;
  let lens, now, says, asked = 0;
  function put() {
    asked = 0; if (!stage || !stage.classList.contains('live')) return;
    const y = -stage.getBoundingClientRect().top / lens.clientHeight, k = SHOW.findIndex((s) => y < s[1]);
    lens.querySelectorAll('img').forEach((im, i) => im.classList.toggle('on', i === k));
    now.textContent = says[Math.min(k, 3)];
    let from = 0;
    $$('.say', stage).forEach((s, i, all) => {
      const a = i ? clamp((y - from) / IN) : 1, b = i < all.length - 1 ? clamp((from + STAY[i] - y) / IN) : 1; from += STAY[i];
      const v = ease(Math.min(a, b)); s.style.opacity = v; s.classList.toggle('on', v > .5);
    });
  }
  const ask = () => { if (!asked) asked = requestAnimationFrame(put); };
  function near(on) {
    if (!stage || on === stage.classList.contains('live')) return;
    if (on && !lens) {
      lens = document.createElement('div'); lens.className = 'lens'; lens.setAttribute('aria-hidden', 'true');
      lens.innerHTML = SHOW.map(([n]) => `<img src="img/wall/n-${n}.webp" width="1170" height="1680" alt="" loading="lazy">`).join('');
      now = document.createElement('p'); now.className = 'now'; now.setAttribute('aria-hidden', 'true'); says = $$('.says p', stage).map((p) => p.textContent);
    }
    stage.classList.toggle('live', on);
    if (on) { stage.prepend(lens); stage.querySelector('.say').prepend(now); $$(':scope > section', stage).forEach((s, i) => s.style.setProperty('--stay', STAY[i])); put(); }
    else { lens.remove(); now.remove(); $$('.say', stage).forEach((s) => { s.removeAttribute('style'); s.classList.remove('on'); }); }
  }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);

  /* 手機鍵盤彈出來時，把送出鈕墊到鍵盤上面 */
  const view = window.visualViewport;
  if (view && document.getElementById('lead-form')) { const lift = () => document.documentElement.style.setProperty('--kb', small.matches ? `${Math.max(0, Math.round(innerHeight - view.height - view.offsetTop))}px` : '0px'); view.addEventListener('resize', lift); view.addEventListener('scroll', lift); }

  const run = () => { facts(small.matches); near(small.matches && !calm.matches); };
  small.addEventListener('change', run); calm.addEventListener('change', run); run();
})();
