/* 七頁手機版的互動，只在 599px 以下動。沒有這支的時候：規矩全部攤開，內容一樣看得到。 */
(() => {
  const small = matchMedia('(max-width:599px)'), $$ = (s, r = document) => [...r.querySelectorAll(s)];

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

  /* 手機鍵盤彈出來時，把送出鈕墊到鍵盤上面 */
  const view = window.visualViewport;
  if (view && document.getElementById('lead-form')) { const lift = () => document.documentElement.style.setProperty('--kb', small.matches ? `${Math.max(0, Math.round(innerHeight - view.height - view.offsetTop))}px` : '0px'); view.addEventListener('resize', lift); view.addEventListener('scroll', lift); }

  const run = () => facts(small.matches);
  small.addEventListener('change', run); run();
})();
/* 頁尾進畫面時，網頁底色換成夜色 */
new IntersectionObserver(([e]) => document.documentElement.classList.toggle('end', e.isIntersecting)).observe(document.querySelector('footer'));
