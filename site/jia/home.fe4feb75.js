/* 甲案互動：選一種生意，整頁跟著變。門機一格都不動，新世界從門機背後撐開（只動 transform／opacity）。 */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement;
  const OUT = 'cubic-bezier(.16,.9,.24,1)', SPRING = 'cubic-bezier(.2,1.35,.4,1)';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  /** 圖還沒載就開始載，載好才算數。 */
  const ready = img => { if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } img.loading = 'eager'; return img.decode().catch(() => {}); };

  /** 從門機的位置把 box 撐滿整屏；內容反向縮放，所以看起來是「牆被掀開」而不是圖被放大。 */
  function burst(box, inner, unit, ms) {
    const s = box.getBoundingClientRect(), m = unit.getBoundingClientRect();
    const o = `${m.left + m.width / 2 - s.left}px ${m.top + m.height / 2 - s.top}px`;
    box.style.transformOrigin = inner.style.transformOrigin = o;
    const sx = m.width * .7 / s.width, sy = m.height * .8 / s.height, a = [], b = [], N = 30;
    const ease = t => 1 - Math.pow(1 - t, 3.4);
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = sx + (1 - sx) * ease(t), y = sy + (1 - sy) * ease(Math.min(1, t * 1.25));
      a.push({ transform: `scale(${x},${y})` });
      b.push({ transform: `scale(${1 / x},${1 / y})` });
    }
    return [box.animate(a, { duration: ms }), ...(inner === box ? [] : [inner.animate(b, { duration: ms })])];
  }

  /** 螢幕翻面：舊面翻出去、新面翻進來。 */
  function flip(from, to) {
    from.classList.remove('on'); to.classList.add('on');
    if (calm.matches || from === to) return [];
    return [
      from.animate([{ opacity: 1, transform: 'rotateY(0)' }, { opacity: 1, transform: 'rotateY(180deg)' }], { duration: 460, easing: OUT }),
      to.animate([{ opacity: 1, transform: 'rotateY(-180deg)' }, { opacity: 1, transform: 'rotateY(0)' }], { duration: 460, easing: OUT })
    ];
  }
  const light = (unit, color) => $$('.ring', unit).forEach(r => r.classList.toggle('on', r.classList.contains(color)));

  /* ───────── 第一屏 ───────── */
  const one = $('#one'), unit1 = $('#unit1'), worlds = $$('.world'), keys = $$('.key'), faces = $$('.face[data-k]', unit1);
  const KINDS = worlds.map(w => w.dataset.k), venue = worlds[0], paying = $('.phone', venue), closed = $('.face.wait', unit1);
  const h1 = $('h1', venue), sub = $('.sub', venue);
  worlds.slice(1).forEach(w => {
    const t = sub.cloneNode(true);
    t.lastElementChild.textContent = '照你的規矩開門、' + w.dataset.tail; // 不收錢的場地不講收錢
    $('.in', w).insertBefore(t, $('.scene', w)).before(h1.cloneNode(true));
  });

  let now = 0, running = [], done = null, steps = [], timer = 0, bar = null, auto = !calm.matches, was = null, seen = true, held = false;
  const stay = () => now ? 3000 : 4800; // 球場要先付錢再開門，多留一點時間

  /** 球場開場：手機要付 400 → 付好了 → 門機說請進。錢和門在同一眼裡連起來。 */
  function unpay() {
    paying.classList.add('paying'); $('.rule', venue).style.opacity = 0;
    closed.classList.add('on'); faces[0].classList.remove('on'); light(unit1, 'blue');
  }
  function paid(move) {
    steps.forEach(clearTimeout); steps = [];
    paying.classList.remove('paying'); $('.rule', venue).style.opacity = '';
    if (closed.classList.contains('on')) { const a = flip(closed, faces[now]); if (!move) a.forEach(x => x.finish()); }
    light(unit1, 'green');
  }
  function pay() {
    steps = [setTimeout(() => {
      paying.classList.remove('paying');
      $('.last', paying).animate([{ opacity: 0, transform: 'translateY(6%)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: OUT });
    }, 1000), setTimeout(() => {
      paid(true);
      $('.rule', venue).animate([{ transform: 'translateX(-88%)' }, { transform: 'none' }], { duration: 520, easing: SPRING });
    }, 1500)];
  }

  function go(i, still) {
    if (i === now) return;
    if (done) done(); // 上一次還沒撐完就按下一個：先把上一個放定
    if (now === 0) paid(false);
    const old = worlds[now], w = worlds[i], f0 = faces[now], quiet = still || calm.matches, first = i === 0 && !quiet;
    keys[now].setAttribute('aria-pressed', 'false'); keys[i].setAttribute('aria-pressed', 'true');
    now = i;
    f0.alt = ''; faces[i].alt = '門機螢幕：請進';
    const settle = () => { if (done !== settle) return; done = null; running.forEach(a => a.finish()); running = []; old.classList.remove('on'); w.classList.remove('coming', 'moving'); w.classList.add('on'); };
    done = settle;
    if (quiet) { flip(f0, faces[i]).forEach(a => a.finish()); settle(); return; }
    if (first) { unpay(); pay(); }
    w.classList.add('coming', 'moving');
    const main = burst(w, $('.in', w), unit1, 560);
    const pop = (s, from, delay) => $(s, w).animate([{ transform: from, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 600 - delay, delay, easing: SPRING, fill: 'backwards' });
    running = [...main, ...flip(f0, first ? closed : faces[i]), pop('.scene', 'translate(30%,12%) scale(.7)', 90), pop('.phone', 'translateX(-75%) rotate(-7deg)', 150), ...(first ? [] : [pop('.rule', 'translateX(-88%)', 60)])];
    Promise.all(running.map(a => a.finished)).then(settle, () => {});
  }

  function play() {
    clearTimeout(timer); if (bar) { bar.cancel(); bar = null; }
    if (!auto || !seen || held || document.hidden) return;
    bar = $('i', keys[now]).animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: stay(), fill: 'forwards' });
    timer = setTimeout(() => { turn(KINDS[(now + 1) % KINDS.length]); play(); }, stay());
  }

  /* ───────── 整頁：一個值決定全部 ───────── */
  const strip = $('#strip'), veil = $('#veil'), below = $$('main > section:not(.hero)');
  /** 換成 k 這門生意：第一屏的世界、下面每一段、切換列一起換。 */
  function turn(k, still) {
    go(KINDS.indexOf(k), still);
    root.dataset.k = k;
    $$('button', strip).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    enter(k);
  }
  /** 使用者自己選的：記在網址上（?ref= 不動），表單的場地類型也先選好。 */
  let typed = false;
  function choose(k, still) {
    auto = false; turn(k, still); play();
    history.replaceState(null, '', '#' + k);
    const kind = $('#f-kind'); if (kind && !typed) kind.value = $(`.go[data-kind]`, $(`.case[data-for=${k}]`)).dataset.kind;
  }
  document.addEventListener('change', e => { if (e.target.id === 'f-kind') typed = true; });
  $$('.go').forEach(a => a.addEventListener('click', () => { typed = true; }));

  keys.forEach((b, i) => b.addEventListener('click', () => {
    const playing = was ?? auto; was = null;
    if (i === now && !calm.matches) { auto = !playing; play(); } else choose(b.dataset.k); // 點正亮著的這塊＝暫停／繼續
  }));
  one.addEventListener('pointerdown', () => { was = auto; auto = false; play(); });
  $('.keys').addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const i = (now + d + keys.length) % keys.length; choose(KINDS[i]); keys[i].focus();
  });
  if (matchMedia('(hover:hover)').matches) ['pointerenter', 'pointerleave'].forEach((e, i) => $('.keys').addEventListener(e, () => { held = !i; play(); }));
  document.addEventListener('visibilitychange', play);
  calm.addEventListener('change', () => { auto = !calm.matches; play(); });

  /** 往下捲之後換生意：新世界的顏色從按下的那塊招牌撐滿畫面，底下換好、圖載好，再掀開。 */
  let turning = false;
  async function sweep(k, from) {
    if (turning || k === root.dataset.k) return;
    turning = true;
    const pics = warm(k), b = from.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
    Object.assign(veil.style, { width: 2 * r + 'px', height: 2 * r + 'px', left: x - r + 'px', top: y - r + 'px', background: getComputedStyle(worlds[KINDS.indexOf(k)].firstElementChild).backgroundColor, visibility: 'visible', opacity: 1 });
    if (!calm.matches) await veil.animate([{ transform: 'scale(.02)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished;
    const s = below.find(e => e.getBoundingClientRect().bottom > innerHeight * .45) || below[0], top = s.getBoundingClientRect().top;
    choose(k, true);
    scrollBy({ top: s.getBoundingClientRect().top - top, behavior: 'instant' }); // 各種生意的段落高度不同，把正在看的那段留在原位
    await Promise.race([pics, wait(900)]);
    if (!calm.matches) await veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240 }).finished;
    Object.assign(veil.style, { visibility: 'hidden', opacity: 0 });
    turning = false;
  }
  /** 先把 k 這門生意下面幾段的圖載好。 */
  const warm = k => Promise.all($$(`[data-f^="${k}/"],[data-for=${k}] img,img[data-for=${k}]`).map(ready));
  $$('button', strip).forEach(b => {
    b.addEventListener('click', () => sweep(b.dataset.k, b));
    ['pointerenter', 'focus'].forEach(e => b.addEventListener(e, () => warm(b.dataset.k)));
  });

  /* ───────── 規矩：店家改一條，門機和手機跟著變 ───────── */
  const two = $('#rules'), unit2 = $('#unit2'), scr = $('.scr', unit2), phone = $('#phone2'), tap = $('#tap'), poke = $('#poke');
  const LAMP = { no: 'red', in: 'green', once: 'green', bye: 'green', scan: 'blue', idle: 'blue' };
  // 每一種狀況＝門機畫面、手機畫面、底色、一句話、手機上可按的位置（文字、高度 %、按下去之後）
  const money = {
    owe: ['no', 'over', 'bad', '要補錢，才能再進門', ['按這裡付', 85.6, 'cleared']],
    over: ['no', 'over', 'bad', '過期了，續買門才開', ['按這裡續買', 84.6, 'cleared']],
    cleared: ['in', 'pass', 'good', '付清了，門就開'],
    free: ['in', 'pass', 'good', '沒超過，照常進門'],
    walk: ['scan', 'pay', 'wait', '付了，門才開', ['按這裡付', 92.4, 'paid']],
    paid: ['in', 'paid', 'good', '錢進來，門就開'],
    cancel: ['idle', 'cancel', 'bad', '退多少，你決定', ['按這裡退', 85, 'refunded']],
    refunded: ['idle', 'refunded', 'good', '照你定的，自動退']
  };
  const STATE = {
    venue: money, gym: { ...money, paid: ['once', 'paid', 'good', '錢進來，門就開'] }, cowork: money,
    hotel: { out: ['no', 'h', 'bad', '過了退房，舊碼打不開門'], in: ['in', 'h', 'good', '還沒到時間，照常進門'] },
    dorm: { late: ['in', 'pass', 'bad', '門照開，記一筆晚歸'], fine: ['in', 'pass', 'good', '門照開，不算晚歸'] },
    worksite: { off: ['bye', 'pass', 'bad', '師傅下班刷出，工時自動記好'], sent: ['idle', 'crew', 'good', '誰到、誰沒到，推給工班主管'] }
  };
  const text = (k, v) => STATE[k].owe ? v : `${String(Math.floor(v / 60) % 24).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
  let kind = '', group = null, input = null, cur = '', busy = [], demo = 0, near = false;
  const played = new Set();

  /** 換一張圖：舊的收掉、新的放上，替代文字跟著走。 */
  function swap(box, key, move) {
    const a = $('.on', box), b = $(`[data-f="${key}"]`, box);
    if (a === b) return;
    if (a) { a.classList.remove('on'); a.alt = ''; }
    ready(b); b.classList.add('on'); b.alt = b.dataset.alt;
    if (a && move) busy.push(...move(a, b));
  }
  const slide = (a, b) => [a.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 260 }), b.animate([{ opacity: 0, transform: 'translateY(6%)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: OUT })];

  function show(name, still) {
    busy.forEach(a => a.finish()); busy = [];
    const [door, page, tint, say, press] = STATE[kind][name], quiet = still || calm.matches, old = two.dataset.tint;
    cur = name;
    $('.res', group).textContent = say;
    swap(scr, `${kind}/${door}`, quiet ? null : flip);
    swap(phone, `${kind}/${page}${page === 'h' ? input.value / 60 : ''}`, quiet ? null : slide);
    light(unit2, LAMP[door]);
    tap.hidden = poke.hidden = !press;
    if (press) { poke.textContent = press[0]; tap.setAttribute('aria-label', press[0]); phone.style.setProperty('--ty', press[1] + '%'); }
    if (old === tint) return;
    two.dataset.tint = tint;
    const box = $('.tints'), t0 = box.lastElementChild, t = document.createElement('div');
    t.className = 'tint ' + tint; box.append(t);
    if (quiet) { t0.remove(); return; }
    const x = burst(t, t, unit2, 520)[0]; $$('.tint', box).slice(0, -2).forEach(e => e.remove());
    x.onfinish = () => t0.remove(); busy.push(x);
  }

  /** 照拉桿現在的值判斷：沒到那條線是一種結果，過了是另一種。 */
  function judge(still) {
    const v = +input.value, d = input.dataset;
    $('output', group).textContent = text(kind, v);
    $('.fill', group).style.transform = `scaleX(${(v - input.min) / (input.max - input.min)})`;
    input.setAttribute('aria-valuetext', text(kind, v));
    const name = v < d.at ? d.low : d.high;
    if (name !== cur || kind === 'hotel') show(name, still);
  }
  /** 換到 k 這門生意的規矩；看得到的時候示範一次。 */
  function enter(k) {
    cancelAnimationFrame(demo);
    kind = k; group = $(`.rules[data-for=${k}]`); input = $('input', group); cur = '';
    pickTab($('.tabs button', group));
    input.value = calm.matches || played.has(k) ? input.dataset.to : input.dataset.from;
    judge(true); show_demo();
  }
  function show_demo() {
    if (!near || calm.matches || played.has(kind)) return;
    played.add(kind);
    const a = +input.dataset.from, b = +input.dataset.to; let t0 = 0;
    const step = t => { t0 ||= t; const p = Math.min(1, Math.max(0, (t - t0 - 1000) / 1100)); input.value = a + (b - a) * p; judge(); demo = p < 1 ? requestAnimationFrame(step) : 0; };
    demo = requestAnimationFrame(step);
  }
  function pickTab(b) {
    if (!b) return;
    $$('.tabs button', group).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $$('.panel', group).forEach(p => { p.hidden = p.dataset.p !== b.dataset.t; });
  }
  two.addEventListener('input', () => judge());
  ['pointerdown', 'keydown'].forEach(e => two.addEventListener(e, () => cancelAnimationFrame(demo), true)); // 一碰就停
  tap.addEventListener('click', () => { const p = STATE[kind][cur][4]; if (p) show(p[2]); });
  $$('.tabs button').forEach(b => b.addEventListener('click', () => { pickTab(b); if (b.dataset.t === 'late') { cur = ''; judge(); } else show(b.dataset.t); }));

  /* ───────── 看到哪裡 ───────── */
  $$('.case').forEach(c => $('.proof', c).prepend($('.art', worlds[KINDS.indexOf(c.dataset.for)]).cloneNode(true)));
  new IntersectionObserver(([e]) => { seen = e.intersectionRatio > .5; play(); }, { threshold: [.5, .51] }).observe(one);
  new IntersectionObserver(([e]) => { near = e.intersectionRatio >= .55; show_demo(); }, { threshold: [.55] }).observe(two);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) warm(root.dataset.k); }, { rootMargin: '60%' }).observe(two);
  const inView = { hero: true, form: false };
  const dock = new IntersectionObserver(l => { l.forEach(e => { inView[e.target.id === 'form' ? 'form' : 'hero'] = e.isIntersecting; }); strip.classList.toggle('show', !inView.hero && !inView.form); }, { rootMargin: '-30% 0px -30% 0px' });
  dock.observe(one); dock.observe($('#form'));

  // 網址可以直接開到某一種：#hotel 或 ?k=hotel
  const asked = [location.hash.slice(1), new URLSearchParams(location.search).get('k')].find(k => KINDS.includes(k));
  if (asked) choose(asked, true);
  else { enter(KINDS[0]); if (auto) unpay(); }
  Promise.all($$('img', one).map(ready)).then(() => { if (auto && now === 0) pay(); else if (now === 0) paid(false); play(); });
})();
