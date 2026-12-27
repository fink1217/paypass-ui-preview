/* 只做一件事：第四屏的門機換螢幕。看到時自己換一輪就停；按「換一種」由人換。 */
(() => {
  const unit = document.querySelector('.unit'), faces = [...unit.querySelectorAll('.lcd img')], which = document.querySelector('.which'), name = which.querySelector('p');
  const go = document.querySelector('.look .say .link');
  let now = 0, timer = 0, left = faces.length;
  const aim = () => { if (unit.offsetParent) go.href = 'screens.html#' + (faces[now].dataset.src || faces[now].getAttribute('src')).match(/screen-(\w+)/)[1]; };
  const load = (i) => { if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src; } return i.decode().catch(() => {}); };
  async function next() {
    const from = faces[now], to = faces[now = (now + 1) % faces.length];
    await load(to);
    if (to !== faces[now]) return;
    faces.forEach((f) => { f.classList.toggle('on', f === to); f.alt = f === to ? `${f.dataset.name}的門機畫面：請進` : ''; });
    name.textContent = to.dataset.name; aim();
  }
  const stop = () => { clearInterval(timer); timer = 0; left = 0; };
  which.hidden = false; aim();
  which.querySelector('button').addEventListener('click', () => { stop(); next(); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  new IntersectionObserver(([e]) => {
    clearInterval(timer); timer = 0;
    if (!e.isIntersecting || !left) return;
    faces.forEach(load);
    timer = setInterval(() => { if (document.hidden) return; next(); if (!--left) stop(); }, 2200);
  }, { threshold: 0.6 }).observe(unit);
})();
