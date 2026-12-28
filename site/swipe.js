/* 左右滑：手指和滑鼠共用。手指要先分清楚往哪邊：上下一律是瀏覽器自己捲，手指明顯是橫的，才由這裡帶著走，放手停到最近的一格。
   不用瀏覽器內建的左右捲，是因為它斜過 45 度就整趟都算左右，頁面捲不動；拇指往上滑本來就是斜的弧線。
   沒有這支的時候，照樣可以用內建的左右捲。 */
(() => {
  const finger = matchMedia('(hover: none) and (pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)'), SIDE = 1.7;   // 橫的要比直的多這麼多倍才算左右滑（大約 30 度以內）
  document.querySelectorAll('.run, .track, ul.idle, ul.faces').forEach((box) => {
    if (finger) box.classList.add('by-hand');
    const wide = () => box.scrollWidth - box.clientWidth > 4;   // 這個寬度下它是不是一排可以滑的
    let from = null, on = false, raf = 0, put = 0, path = [];
    const set = (x) => { box.scrollLeft = x; put = box.scrollLeft; };
    /** 每一格停在哪裡；有寫「一次只能過一格」的就一次一格 */
    function stops() {
      const r = box.getBoundingClientRect(), pad = parseFloat(getComputedStyle(box).scrollPaddingLeft) || 0, end = box.scrollWidth - box.clientWidth; let one = false;
      const at = [...box.querySelectorAll('li, section')].filter((e) => { const s = getComputedStyle(e); if (s.scrollSnapAlign === 'none') return false; one = one || s.scrollSnapStop === 'always'; return true; }).map((e) => Math.max(0, Math.min(end, e.getBoundingClientRect().left - r.left + box.scrollLeft - pad)));
      return { at: [...new Set(at.map(Math.round))].sort((a, b) => a - b), one };
    }
    const near = (at, x) => at.reduce((b, v, i) => (Math.abs(v - x) < Math.abs(at[b] - x) ? i : b), 0);
    /** 慢慢停到那一格；中途有別人動了它（點上面的名字），就讓給別人 */
    function settle(to) {
      const rest = () => box.classList.remove('held');   // 停好才把定位點還給瀏覽器，不然會跳
      if (calm.matches) { set(to); return rest(); } let x = box.scrollLeft, last = performance.now(); put = x;
      const step = (t) => { if (Math.abs(box.scrollLeft - put) > 2) return rest(); x = to + (x - to) * Math.exp(-Math.max(0, t - last) / 85); last = t; if (Math.abs(x - to) < .6) x = to; set(x); if (x !== to) raf = requestAnimationFrame(step); else rest(); };
      raf = requestAnimationFrame(step);
    }
    box.addEventListener('touchstart', (e) => { on = false; const p = e.touches[0]; from = finger && wide() && e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }, { passive: true });
    box.addEventListener('touchmove', (e) => {
      if (!from) return; const p = e.touches[0], dx = p.clientX - from.x, dy = p.clientY - from.y;
      if (!on) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        if (!e.cancelable || e.touches.length > 1 || Math.abs(dx) < Math.abs(dy) * SIDE) { from = null; return; }   // 是上下，或瀏覽器已經開始捲了：整趟都不插手
        on = true; cancelAnimationFrame(raf); from = { x: p.clientX, y: p.clientY, at: box.scrollLeft }; path = [];
      }
      e.preventDefault(); set(from.at - (p.clientX - from.x)); path.push([e.timeStamp, p.clientX]); if (path.length > 6) path.shift();
    }, { passive: false });
    const lift = () => {
      if (!on) return; on = false; const { at, one } = stops(), [t0, x0] = path[0], [t1, x1] = path.at(-1), speed = t1 > t0 && performance.now() - t1 < 90 ? (x0 - x1) / (t1 - t0) : 0;   // 每毫秒幾 px，往左滑是正的
      const here = near(at, from.at), moved = box.scrollLeft - from.at, dir = Math.sign(moved); let i = near(at, box.scrollLeft + speed * 160);
      if (i === here && dir && (Math.abs(moved) > box.clientWidth * .14 || speed * dir > .2)) i = here + dir;   // 輕輕一撥就換下一格
      if (one) i = Math.max(here - 1, Math.min(here + 1, i)); from = null; settle(at[Math.max(0, Math.min(at.length - 1, i))]);
    };
    box.addEventListener('touchend', lift); box.addEventListener('touchcancel', lift);

    /* 滑鼠按住拖，跟手指一樣；拖過就不算點。觸控板、方向鍵照瀏覽器原本的 */
    let was = 0;
    box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || !wide()) return; from = { x: e.clientX, at: box.scrollLeft }; was = 0; });
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !from) return; if (!on) { if (Math.abs(e.clientX - from.x) < 5) return; on = true; was = 1; cancelAnimationFrame(raf); path = []; box.classList.add('held'); }
      set(from.at - (e.clientX - from.x)); path.push([e.timeStamp, e.clientX]); if (path.length > 6) path.shift();
    });
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') return; if (on) lift(); else from = null; });
    box.addEventListener('click', (e) => { if (was) { e.preventDefault(); e.stopPropagation(); was = 0; } }, true); box.addEventListener('dragstart', (e) => e.preventDefault());

    /* 旁邊有左右按鈕的話，一次走大約一個畫面寬 */
    const turn = box.parentElement.querySelector('.turn'); if (!turn) return; const [back, next] = turn.children;
    const go = (d) => { const { at } = stops(), x = box.scrollLeft, far = box.clientWidth * .72, on = d > 0 ? at.filter((v) => v > x + 2) : at.filter((v) => v < x - 2).reverse(), to = on.filter((v) => Math.abs(v - x) <= far).at(-1) ?? on[0]; if (to === undefined) return; cancelAnimationFrame(raf); box.classList.add('held'); settle(to); };
    back.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    const edge = () => { back.disabled = box.scrollLeft < 2; next.disabled = box.scrollLeft > box.scrollWidth - box.clientWidth - 2; }; box.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); edge();
  });
})();
/* 頁面高度補到乘上螢幕倍率也是整數（最多多幾個像素），捲到最底才不會露出一條淺色線 */
(() => {
  const root = document.documentElement, foot = document.querySelector('footer'); let add = 0; if (!foot) return;
  const rest = foot.appendChild(document.createElement('div')), off = (h) => Math.abs(h * devicePixelRatio - Math.round(h * devicePixelRatio));
  const fit = () => { const h = root.getBoundingClientRect().height - add; let to = Math.ceil(h - .02); for (let k = 1, n = to; k < 9 && off(to) > .01; k++) if (off(n + k) < off(to)) to = n + k; if (Math.abs(to - h - add) > .02) { add = to - h; rest.style.height = add + 'px'; } };
  new ResizeObserver(fit).observe(root);
})();
