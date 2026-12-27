/* 自己按按看：左右滑看每個畫面、點場地換主題；電腦版旁邊多一支手機可以拖過去刷。
   門機的每個畫面都是電腦上拍好的圖（shots/），按鍵是疊在圖上的透明按鈕（位置在 spots/，拍圖時從引擎量的）。
   手機只負責顯示圖，不排任何門機的字，所以換哪支手機、字級調多大，螢幕裡都長得一樣。不送出任何資料。 */
(() => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], put = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  const root = document.documentElement; root.classList.add('js');
  const lcd = $('.lcd'), ring = $('.ring'), phone = $('.mobile'), foot = $('.under'), status = $('[role="status"]'), looks = all('[name="look"]'), cases = all('[name="case"]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = (ms) => new Promise((r) => setTimeout(r, ms)), box = (e) => e.getBoundingClientRect();

  /* ───────── 有哪些畫面、停多久、下一步 ───────── */
  /** 左右滑的順序＝在門口會碰到的順序；長得一樣的（只差有沒有語言列）只留一張，最後一張接回第一張 */
  const NAME = {
    'idle-hotel': '待機', 'main-search': '有人來了', lang: '選語言', scanning: '讀取通行碼', 'lk-wait': '正在開門', 'pass-qr': '可以進', 'pass-visitor': '訪客進門', 'lk-down': '門沒有打開',
    'reject-time': '太早到', 'reject-qr': '過期了', 'reject-late': '時間過了', 'reject-used': '用過了', 'reject-revoked': '已停用', 'reject-wrongdoor': '走錯門', 'reject-unknown': '讀不到這張碼', 'reject-gen': '其他原因',
    help: '需要協助', visitor: '還沒有通行碼', 'bell-room': '按門鈴選戶', 'bell-sent': '門鈴響了', 'call-sent': '正在通知', 'call-accepted': '有人收到了', 'call-noanswer': '還沒有人接', 'call-unknown': '不確定送到沒',
    pin: '輸入密碼', 'pin-unit': '先輸入戶號', 'pin-error': '密碼不對', 'pin-cooldown': '密碼先暫停', 'lk-locked': '輸錯太多次', 'exit-idle': '出口待機', 'exit-pass': '出門', 'exit-overtime': '超過時間出門',
    'idle-offline': '沒有網路', 'main-offline': '沒網路時有人來', 'ud-idle-hotel': '暫停使用', 'ud-na': '還沒開放', 'ud-exit-idle': '出口暫停使用',
    'main-aligned': '正在辨識', 'main-unrec': '沒認出來', 'pass-face': '刷臉進門', 'reject-face': '這扇門沒開通', 'reg-scan': '登記臉部，先掃碼', 'reg-choice': '要不要登記', 'reg-capture': '登記臉部中', 'reg-pass': '登記好了'
  };
  const ORDER = Object.keys(NAME), FACE = ORDER.indexOf('main-aligned'), ADMIN = { 'admin-verify': '管理員密碼', 'admin-settings': '設定', brightness: '螢幕亮度' };
  /** 幾秒後自己去哪裡，跟門機引擎同一張表；沒寫的就一直停著 */
  const sec = (n, ids, to = 'home') => ids.split(' ').map((i) => [i, [n * 1000, to]]);
  const NEXT = Object.fromEntries([...sec(5, 'pass-face pass-qr pass-visitor exit-pass exit-overtime'), ...sec(4, 'reg-pass'), ...sec(15, 'lk-down'), ...sec(30, 'help visitor bell-sent ud-na'), ...sec(20, 'pin pin-error pin-unit bell-room admin-verify reg-choice'),
    ...sec(60, 'call-noanswer call-unknown call-accepted lk-locked admin-settings brightness'), ...sec(45, 'pin-cooldown'), ...sec(8, 'reject-time reject-qr reject-late reject-used reject-revoked reject-wrongdoor reject-unknown reject-gen reject-face'),
    ...sec(9, 'main-unrec', 'main-search'), ...sec(15, 'lang', 'main-search'), ...sec(40, 'main-search main-offline'), ...sec(1.2, 'lk-wait', 'pass-face'), ...sec(2.4, 'reg-capture', 'reg-pass'), ...sec(3.6, 'call-sent', 'call-accepted')]);
  /** 刷了之後機器會說什麼；密碼、戶號示範幾位 */
  const RESULT = { ok: 'pass-qr', early: 'reject-time', expired: 'reject-qr', door: 'reject-wrongdoor' }, DIGITS = { pin: 4, 'admin-verify': 4, 'pin-unit': 3, 'bell-room': 3 }, TONGUE = { 中文: 'zh', English: 'en', 日本語: 'ja' };

  /** 網址帶 #ticket 這種錨點進來的，從那一套的黑底待機開始 */
  const asked = () => looks.find((x) => '#' + x.value === location.hash);
  /* 現在站在哪：主題、語言、畫面、按了幾位數字；here 是左右滑名單裡最後站的那張 */
  let look = asked() || looks.find((x) => x.checked), lang = 'zh', id = 'idle-hotel', typed = '', here = id, trail = [], wrong = 0, after = 'pass-qr';
  let kind = 'ok', busy = 0, held = false, turn = 0;
  const book = {}, load = async (t) => { if (!book[t]) { await new Promise((r) => document.head.append(put('script', { src: `screens/spots/${t}.js`, onload: r, onerror: r }))); book[t] = window.HTSpots?.[t] || null; } wire(); return book[t]; };
  const has = (i, l = lang) => l === 'zh' || !book[look.value] || !!book[look.value][l]?.[i], list = () => ORDER.filter((i) => has(i));   // 英文、日文只拍主要流程，滑的時候只走有拍的
  const beside = (n) => { const l = list(); return l[(l.indexOf(here) + n + l.length * 2) % l.length]; };
  const shot = (i, n = 0) => `screens/shots/${look.value}/${lang === 'zh' ? '' : lang + '/'}${i}${n ? '-' + n : ''}.webp`;

  /* ───────── 機器下面那行字：現在是哪個畫面 ───────── */
  const [say, hint] = $('.now').children, HINT = hint.textContent, row = $('.looks');
  function caption(i = id) { say.textContent = NAME[i] || ADMIN[i]; hint.textContent = ORDER.indexOf(i) >= FACE ? '選配' : HINT; status.textContent = `${look.dataset.place}，${say.textContent}`; }

  /* ───────── 四格圖：左、中、右、備用；滑過去就是換位子。按鍵另外一層，只跟著正中間那張 ───────── */
  const GAP = 8, reel = put('div', { className: 'reel' }), keys = put('div', { className: 'keys' });
  let panes = [0, 1, 2, 3].map(() => { const p = { el: put('img', { alt: '', draggable: false, decoding: 'async' }) }; reel.append(p.el); return p; }); reel.append(keys); lcd.append(reel);
  const mid = () => panes[1], wide = () => box(lcd).width;
  function lay() { panes.forEach((p, k) => { p.el.className = 'pane' + (k < 3 ? ' in' : ''); p.el.style.transform = k === 1 || k === 3 ? '' : `translateX(calc(${(k - 1) * 100}% + ${(k - 1) * GAP}px))`; }); }
  function fill(p, i, n) { const src = shot(i, n); p.id = i; if (p.src === src) return p; p.src = src; p.set = false; p.el.src = src; p.shown = p.el.decode().catch(() => {}).then(() => { if (p.src === src) p.set = true; }); return p; }
  /** 左右兩格永遠是前一張、後一張 */
  function seat() { fill(panes[0], beside(-1)); fill(panes[2], beside(1)); }
  /** 等一下可能會用到的先拿好：再過去一張、按鍵會去的地方、下一位數字 */
  let warm = [], soon = 0;
  function ahead() {
    const go = [...keyed().map((x) => x.to), NEXT[id]?.[1]].filter((x) => x && x !== 'home' && has(x)), more = [beside(2), beside(-2), ...go].map((i) => shot(i));
    for (let n = 1; n <= (DIGITS[id] || 0); n++) more.push(shot(id, n));
    warm = [...new Set(more)].map((src) => put('img', { src }));
  }
  const later = () => { clearTimeout(soon); soon = setTimeout(ahead, 350); };

  /* ───────── 按鍵：透明的，按下去那一塊暗一下 ───────── */
  const keyed = () => book[look.value]?.[lang]?.[id] || [];
  let wired = '';
  function wire() {
    const now = [look.value, lang, id, !!book[look.value]].join(); if (now === wired) return; wired = now; const had = keys.contains(document.activeElement);
    keys.replaceChildren(...keyed().map((s) => { const b = put('button', { type: 'button' }), [x, y, w, h] = s.r; b.setAttribute('aria-label', s.n); Object.assign(b.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%', borderRadius: s.c / 272 * wide() + 'px' }); b.addEventListener('click', () => press(s)); return b; })); if (had) (keys.firstChild || lcd).focus({ preventScroll: true });
  }
  keys.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) b.classList.add('down'); });
  const up = () => { const l = [...keys.querySelectorAll('.down')]; if (l.length) setTimeout(() => l.forEach((b) => b.classList.remove('down')), 90); };
  function press(s) {
    held = false; const min = /^(pin|admin-verify)$/.test(id) ? 4 : 1;
    if (s.k != null) { if (id === 'pin-error') { typed = s.k; return go('pin', { n: 1 }); } if (typed.length >= DIGITS[id]) return; typed += s.k; return go(id, { n: typed.length }); }
    if (s.a === 'clear' || s.a === 'del') { typed = s.a === 'del' ? typed.slice(0, -1) : ''; return go(id, { n: typed.length }); }
    if (s.a === 'ok') { if (typed.length < min) return; if (id === 'pin' && /^0+$/.test(typed)) return go(++wrong >= 3 ? 'pin-cooldown' : 'pin-error'); return go({ 'pin-unit': 'pin', 'bell-room': 'bell-sent', 'admin-verify': 'admin-settings' }[id] || 'lk-wait'); }
    if (s.a === 'back') { let p = trail.pop(); while (/^(scanning|lk-wait|pin|bell-|call-|admin-verify)/.test(p || '')) p = trail.pop(); return go(p || 'main-search', { back: true }); }
    if (s.a === 'lang') { lang = TONGUE[Object.keys(TONGUE).find((k) => s.n.includes(k))] || 'zh'; const p = id === 'lang' && trail.pop(); return go(p && has(p) ? p : 'main-search', { back: true }); }
    go(s.to);
  }

  /* ───────── 換到某個畫面：新的那張淡進來 ───────── */
  function go(to, { n = 0, back, ms = 160 } = {}) {
    if (to === 'home') { to = /^(exit|ud-exit)/.test(id) ? 'exit-idle' : 'idle-hotel'; lang = 'zh'; }
    if (to === 'pass-face' && !has(to)) to = 'pass-qr'; if (!has(to)) lang = 'zh';   // 這個語言沒拍的，回到中文
    if (/^(idle|exit-idle|ud-)/.test(to)) { trail = []; wrong = 0; } else if (!back && to !== id) trail.push(id);
    if (!n) typed = ''; if (to === id && n) ms = 60; id = to; if (list().includes(id)) here = id; else if (!list().includes(here)) here = 'main-search'; caption(); return change(n, ms);
  }
  async function change(n, ms) {
    const mine = ++turn; stop(); if (flight) flight.end(); const p = fill(panes[3], id, n); await p.shown; while (mine === turn && moving()) await wait(20); if (mine !== turn) return;
    p.el.className = 'pane in over';
    play(p.el, [{ opacity: 0 }, { opacity: 1 }], ms, 'linear', () => { const [l, m, r] = panes; panes = [l, p, r, m]; lay(); seat(); wire(); later(); clock(); });
  }

  /* ───────── 自己往下走的時間：看不到、正在滑的時候停住 ───────── */
  let job = null, timer = 0; const hidden = () => document.hidden;
  const stop = () => { clearTimeout(timer); job = null; };
  function clock() { stop(); const x = id === 'scanning' ? [1100, after] : NEXT[id]; if (x && !held) { job = { ms: x[0], to: x[1] }; run(); } }
  function run() { clearTimeout(timer); if (!job || hidden() || moving()) return; const j = job; j.at = performance.now(); timer = setTimeout(() => { if (job === j) { job = null; go(j.to); } }, j.ms); }
  function doze() { if (!job) return; if (hidden() || moving()) { if (job.at) { clearTimeout(timer); job.ms = Math.max(300, job.ms - (performance.now() - job.at)); job.at = 0; } } else if (!job.at) run(); }
  document.addEventListener('visibilitychange', doze);

  /* ───────── 左右滑：手指帶著走，放手停好；不到三分之一就彈回 ───────── */
  let off = 0, flight = null, drag = null, slid = false, eat = false, ask = 0; const EASE = 'cubic-bezier(.22,.72,.2,1)', moving = () => !!flight || slid;
  const put3 = (n) => `translate3d(${n}px,0,0)`, slide = (n) => { off = n; reel.style.transform = put3(n); };
  /** 動一段，停下來時收尾；半路被手指接住就從那個位置接著走 */
  function play(el, frames, ms, ease, done) {
    const a = el.animate(frames, { duration: calm.matches ? 0 : ms, easing: ease, fill: 'forwards' }), f = flight = { end() { if (flight !== f) return; flight = null; done(a); a.cancel(); doze(); } };
    a.onfinish = f.end; doze();
  }
  function fly(dir, ms, frames) {
    const to = -dir * (wide() + GAP); if (dir) { held = true; turn++; caption(panes[dir + 1].id); }
    play(reel, frames || [{ transform: put3(off) }, { transform: put3(to) }], ms, frames ? 'ease-in-out' : EASE, () => { const now = new DOMMatrix(getComputedStyle(reel).transform).m41; if (dir) land(dir); slide(Math.abs(now - to) < .5 ? 0 : now - to); if (mid().src !== shot(id, typed.length)) change(typed.length, 160); });   // 剛按了鍵或換了主題、圖還沒到就滑走：停下來再補上
  }
  function land(dir) {
    const [l, m, r, s] = panes; panes = dir > 0 ? [m, r, l, s] : [r, l, m, s]; here = id = mid().id; typed = ''; trail = /^(idle|main|ud|exit)/.test(id) ? [] : ['main-search']; stop(); lay(); seat(); wire(); later();
  }
  /** 箭頭與鍵盤：旁邊那張好了才走 */
  async function step(dir) { const mine = ++ask; if (flight) flight.end(); const p = panes[dir + 1]; if (!p.set) await p.shown; if (mine === ask && !slid) { if (flight) flight.end(); fly(dir, 340); } }
  lcd.addEventListener('pointerdown', (e) => { if (e.button || busy === 1) return; ask++; slid = false; if (flight) flight.end(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: off, dx: off, w: wide() }; });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x;
    if (!slid) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y) * 1.2) return; slid = true; turn++; drag.x += Math.sign(dx) * 8; up(); lcd.setPointerCapture(e.pointerId); doze(); }
    const n = Math.max(-drag.w, Math.min(drag.w, drag.from + e.clientX - drag.x)); drag.dx = panes[n < 0 ? 2 : 0].set ? n : n * .15; slide(drag.dx);   // 旁邊那張還沒到，先拉不動，不露出空白
  });
  const lift = (e) => {
    up(); if (!drag || e.pointerId !== drag.id) return; const d = drag, was = slid; drag = null; slid = false; eat = was; if (was) setTimeout(() => { eat = false; }, 60);
    if (!was && !off) return; const dir = e.type === 'pointerup' && Math.abs(d.dx) > d.w / 3 ? -Math.sign(d.dx) : 0; fly(dir, dir ? 280 : 220);
  };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift); lcd.addEventListener('dragstart', (e) => e.preventDefault());
  lcd.addEventListener('touchmove', (e) => { if (slid && e.cancelable) e.preventDefault(); }, { passive: false });   // 自己接手，瀏覽器才不會當成滑行、把放手後的第一下點擊吃掉
  const near = () => { if (/^idle/.test(id)) { held = false; go(id === 'idle-offline' ? 'main-offline' : 'main-search'); } };
  lcd.addEventListener('click', (e) => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); return; } if (!e.target.closest('.keys button')) near(); }, true);   // 滑過不算按；待機時碰哪裡都會亮
  all('.step').forEach((b) => b.addEventListener('click', () => step(+b.value)));
  addEventListener('keydown', (e) => { if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|SELECT)$/.test(e.target.tagName) || !/^Arrow(Left|Right)$/.test(e.key) || (e.repeat && flight)) return; e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); });
  lcd.tabIndex = 0; lcd.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === lcd) { e.preventDefault(); near(); } });

  /* ───────── 換主題：停在同一個畫面 ───────── */
  /** 場地那排字在手機上可以左右滑，選到的那個帶到中間 */
  function show(how = 'smooth') { const e = look.parentElement; row.scrollTo({ left: e.offsetLeft + e.offsetWidth / 2 - row.clientWidth / 2, behavior: how }); }
  async function wear(to) {
    look = to; to.checked = true; show(); caption(); pose(); if (location.hash && asked() !== to) history.replaceState(null, '', location.pathname + location.search);
    const mine = ++turn; await load(to.value); if (mine !== turn) return; if (!has(id)) lang = 'zh'; caption(); change(typed.length, 240);
  }
  let byKey = false; addEventListener('keydown', () => { byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
  looks.forEach((x) => { x.addEventListener('change', () => wear(x)); x.addEventListener('focus', () => { if (!byKey) x.blur(); }); });   // 用點的就放掉焦點，左右鍵留給畫面
  addEventListener('hashchange', () => { const x = asked(); if (!x) return; here = id = 'idle-hotel'; lang = 'zh'; typed = ''; trail = []; held = true; wear(x); });

  /* ───────── 刷碼 ───────── */
  function scan() { held = false; if (/^ud-/.test(id)) return go('ud-na'); after = kind === 'ok' ? (/^exit/.test(id) ? 'exit-pass' : 'pass-qr') : RESULT[kind]; go('scanning'); }
  /** 手機上緣停在燈圈正下方，要移多少；機器看得到結果，手機不擋畫面 */
  function reach() { const p = box(phone), r = box(ring); return [r.left + r.width / 2 - p.left - p.width / 2, r.bottom - r.height * .1 - p.top]; }
  const glide = (from, to, ms, ease = 'cubic-bezier(.32,0,.12,1)') => phone.animate([{ translate: from.map((n) => n + 'px').join(' ') }, { translate: to.map((n) => n + 'px').join(' ') }], { duration: calm.matches ? 0 : ms, easing: ease, fill: 'forwards' });
  async function swipe(from = [0, 0], done) {
    if (busy) return; busy = 1;
    const to = reach(); let a = null;
    if (!done) { a = glide(from, [from[0] + to[0], from[1] + to[1]], from[0] ? 260 : 680); await a.finished; busy = 2; scan(); await wait(1750); from = [from[0] + to[0], from[1] + to[1]]; }
    const b = glide(from, [0, 0], 620); a && a.cancel(); phone.style.translate = ''; await b.finished; b.cancel(); busy = 0;
  }
  let hold = null, dragged = false;
  phone.addEventListener('pointerdown', (e) => { if (busy || e.button) return; hold = { x: e.clientX, y: e.clientY, at: [0, 0], read: false, far: Math.hypot(...reach()) }; dragged = false; phone.setPointerCapture(e.pointerId); });
  phone.addEventListener('pointermove', (e) => {
    if (!hold) return; hold.at = [e.clientX - hold.x, e.clientY - hold.y]; if (Math.hypot(...hold.at) > 6) dragged = true; if (!dragged) return;
    phone.style.translate = hold.at.map((n) => n + 'px').join(' ');
    const p = box(phone), r = box(ring), x = r.left + r.width / 2, y = r.top + r.height / 2, on = Math.abs(p.left + p.width / 2 - x) < p.width * .55 && p.top < y + r.height * 1.1 && p.top + p.height * .55 > y;
    if (on && !hold.read) { hold.read = true; scan(); } else if (!on && Math.hypot(...reach()) > r.height * 4) hold.read = false;
  });
  /** 放手：讀過了就回去；拖到半路放開，自己走完剩下的 */
  const drop = () => { if (!hold) return; const h = hold; hold = null; if (dragged) swipe(h.at, h.read || Math.hypot(...reach()) > h.far * .85); };
  phone.addEventListener('touchmove', (e) => { if (dragged && e.cancelable) e.preventDefault(); }, { passive: false }); phone.addEventListener('pointerup', drop); phone.addEventListener('pointercancel', drop);
  phone.addEventListener('click', () => { if (!dragged) swipe(); dragged = false; });

  /* 換一種情況：電腦版手機下面那排字 */
  const still = () => `screens/phones/${look.value}-${kind}.webp`;
  function choose(k) { kind = k; cases.forEach((c) => { c.checked = c.value === k; }); pose(); }
  /** 手機換一張：新的疊在舊的上面淡進來 */
  async function pose() {
    const src = still(), [old, top] = phone.children; if (old.src.endsWith(encodeURI(src))) { top.src = src; return; }
    const im = put('img', { src }); await im.decode().catch(() => {}); if (src !== still()) return;
    top.src = src; await top.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm.matches ? 0 : 260, fill: 'forwards' }).finished.catch(() => {}); if (src !== still()) return; old.src = src; await old.decode().catch(() => {}); if (src === still()) top.getAnimations().forEach((a) => a.cancel());
  }
  cases.forEach((c) => c.addEventListener('change', () => choose(c.value)));

  /* 機器下面那幾行有多高，機器就讓出多高：系統字放大時縮的是機器，字不會疊在一起 */
  const fit = () => { document.body.style.setProperty('--foot', foot.offsetHeight + 'px'); wired = ''; wire(); }; new ResizeObserver(fit).observe(foot); addEventListener('resize', fit);

  /* ───────── 開場：先待機，再自己亮起來，然後輕輕帶一下讓人知道可以滑 ───────── */
  let touched = false;
  ['pointerdown', 'keydown'].forEach((n) => addEventListener(n, () => { touched = true; }, true));
  choose('ok');
  (async () => {
    look.checked = true; const direct = asked(); held = !!direct; if (calm.matches && !direct) here = id = 'main-search'; caption(); lay(); fill(mid(), id); fit(); show('instant');
    await Promise.all([load(look.value), mid().shown]); wire(); seat(); later();
    if (calm.matches) return;
    await wait(1700); if (!direct && !touched && id === 'idle-hotel') { go('main-search'); await wait(1000); }
    if (!touched && !moving()) fly(0, 900, [{ transform: put3(0) }, { transform: put3(wide() * -.17), offset: .42 }, { transform: put3(0) }]);
  })();
  window.HTTry = { ORDER, NAME, go, get id() { return id; }, get n() { return typed.length; }, get lang() { return lang; }, get theme() { return look.value; }, get list() { return list(); }, get panes() { return panes; }, get moving() { return moving(); }, get ready() { return panes.slice(0, 3).every((p) => p.set) && !flight; } };   // 給檢查程式看
})();
