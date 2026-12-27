/* 文字切換：一次只看一塊。沒有 JS 時全部攤開；網址 #名字 直接開到那一塊，上一頁也回得去。 */
(() => {
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const links = [...box.querySelectorAll('.tabs a[href^="#"]')], panel = (a) => document.getElementById(a.hash.slice(1)), tabs = box.querySelector('.tabs');
    const mine = () => links.find((a) => a.hash === location.hash), track = box.querySelector('.track'), swipe = matchMedia('(max-width:599px), (min-width:900px) and (min-aspect-ratio:1/1)');
    let at;
    function show(a) {
      mark(a);
      links.forEach((x) => { panel(x).hidden = x !== a; });
      if (swipe.matches) track.scrollTo({ left: links.indexOf(a) * track.clientWidth, behavior: 'instant' });
    }
    function mark(a) {
      at = a; links.forEach((x) => { x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); });
      if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: a.offsetLeft - (tabs.clientWidth - a.offsetWidth) / 2, behavior: swipe.matches ? 'smooth' : 'instant' });
    }
    /* 手機是左右滑：六塊都在，滑到哪一塊，上面的名字跟著換 */
    track.addEventListener('scroll', () => { if (!swipe.matches) return; const a = links[Math.round(track.scrollLeft / track.clientWidth)]; if (a && a !== at) { mark(a); history.replaceState(null, '', a.hash); } }, { passive: true });
    swipe.addEventListener('change', () => show(at));
    links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); show(a); history.replaceState(null, '', a.hash); }));
    const go = () => { const a = mine(); if (a) { show(a); tabs.scrollIntoView({ block: 'start', behavior: 'instant' }); } };
    addEventListener('hashchange', go);
    show(mine() || links[0]); go();
  });
})();
/* 洽詢表單：正式站由官方的 lead.*.js 處理；沒有那支的時候就是預覽，按了只說明、不送出。 */
addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('lead-form');
  if (!form || document.querySelector('script[src*="lead."]')) return;
  const out = document.getElementById('lead-result');
  document.getElementById('lead-wait').hidden = true; form.querySelector('[type="submit"]').disabled = false;
  form.addEventListener('submit', (e) => { e.preventDefault(); out.className = 'result'; out.textContent = '預覽，不會真的送出'; out.hidden = false; out.focus(); });
});
