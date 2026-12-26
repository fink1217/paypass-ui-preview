/* 甲案內頁：後台和門口機器可以換一門生意看；洽詢頁只有表單自己的程式。 */
(() => {
  const root = document.documentElement, $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)');
  const picks = $$('.picks button');
  if (!picks.length) return;
  const mine = k => $$(`img[data-for="${k}"],[data-for="${k}"] img`);
  const load = k => Promise.all(mine(k).map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); }));
  let want = root.dataset.k;
  /** 圖先載好再換，換的時候只淡入一次；連按時以最後一次為準。 */
  async function turn(k) {
    want = k;
    picks.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    await Promise.race([load(k), new Promise(r => setTimeout(r, 700))]);
    if (want !== k || root.dataset.k === k) return;
    root.dataset.k = k;
    if (!calm.matches) mine(k).forEach(i => i.animate([{ opacity: 0, transform: 'translateY(2.5%)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.16,.9,.24,1)' }));
  }
  picks.forEach(b => {
    b.addEventListener('click', () => { turn(b.dataset.k); history.replaceState(null, '', location.pathname + location.search + '#' + b.dataset.k); });
    ['pointerenter', 'focus'].forEach(e => b.addEventListener(e, () => load(b.dataset.k)));
  });
  $$('.tiles a[data-k]').forEach(a => a.addEventListener('click', () => turn(a.dataset.k))); // 門口機器：點一扇門，下面就換成那一套
  const asked = location.hash.slice(1);
  if (picks.some(b => b.dataset.k === asked)) turn(asked);
})();
