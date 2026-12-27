/* 自己按按看：把活的門機裝進機器、換主題、拿手機刷、看全部畫面。
   門機本身（畫面、按鍵、下一步去哪）在 kit.js；這裡只管站在門口的人做了什麼。不送出任何資料。 */
(() => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], put = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  document.documentElement.classList.add('js');
  const unit = $('.unit'), lcd = $('.lcd'), live = $('.live'), cover = $('.cover'), ring = $('.ring'), phone = $('.mobile'), more = $('.more-all'), board = $('#all'), status = $('[role="status"]');
  const looks = all('[name="look"]'), cases = all('[name="case"]'), pick = $('.quick select');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /** 刷了之後機器會說什麼 */
  const RESULT = { ok: 'pass-qr', early: 'reject-time', expired: 'reject-qr', door: 'reject-wrongdoor' };
  const GROUPS = [
    ['平常', 'idle-hotel idle main-search lang idle-offline main-offline ud-idle-hotel ud-idle ud-na'], ['刷碼', 'scanning lk-wait pass-qr pass-visitor lk-down'],
    ['進不去', 'reject-time reject-qr reject-late reject-used reject-revoked reject-wrongdoor reject-unknown reject-gen'], ['要找人', 'help visitor bell-room bell-sent call-sent call-accepted call-noanswer call-unknown'],
    ['密碼', 'pin pin-unit pin-error pin-cooldown lk-locked'], ['出門', 'exit-idle exit-pass exit-overtime ud-exit-idle'],
    ['刷臉', 'main-aligned main-unrec pass-face reject-face reg-scan reg-choice reg-capture reg-pass', '選配，還在驗證']
  ];
  const nameOf = (id) => HT.screens[id].cn;
  const PAUSE = /^(scanning|lk-wait|pass-|reject-|exit-pass|exit-over|main-aligned|reg-capture|reg-pass|call-|bell-sent)/;   // 換主題時不留在一閃而過的畫面
  /** 網址帶 #ticket 這種錨點進來的，要直接看到那一套的全部畫面 */
  const asked = () => looks.find((x) => '#' + x.value === location.hash);
  let door, look = asked() || looks.find((x) => x.checked), turn = 0, kind = 'ok', busy = false, held = false, later = 0, quiet = 0;

  /* ───────── 畫面換了：讀給看不到的人聽 ───────── */
  function changed(id) {
    status.textContent = nameOf(id); clearTimeout(later);
    if (id === 'lang') faces(HT.faces.ja[look.value]);
    if (id === 'call-sent' && !held) later = setTimeout(() => door.id === id && door.fire('call', 3), 3600);   // 示範：有人收到了
    rested();
  }
  /** 40 秒沒人碰，從「請刷通行碼」回到待機 */
  function rested() { clearTimeout(quiet); quiet = setTimeout(() => { if (door && !held && /^main-/.test(door.id)) door.go('home'); }, 40000); }

  /* ───────── 載入一套主題：沒選到的不載 ───────── */
  const room = live.attachShadow({ mode: 'open' }), floor = put('div'); room.append(put('link', { rel: 'stylesheet', href: 'screens/kit.css' }), floor);
  const asset = (e) => new Promise((ok, no) => { e.onload = ok; e.onerror = no; (e.rel ? room : document.head).append(e); });
  /** 字先到齊再排版，標題的大小才量得準 */
  const faces = (list) => Promise.all([...document.fonts].filter((f) => list.includes([f.family.replace(/"/g, ''), f.weight, f.style].join('|'))).map((f) => f.load().catch(() => {})));
  const got = {}, load = (t) => (got[t] = got[t] || Promise.all([asset(put('link', { rel: 'stylesheet', href: `screens/themes/${t}/theme.css` })), asset(put('script', { src: `screens/themes/${t}/theme.js` })), Promise.race([faces(HT.faces.main[t]), wait(3000)])]));
  const shot = (t, id) => `screens/shots/${t}/${id}.webp`, still = (o) => `screens/phones/${o.value}-${kind}.webp`;
  /** 這一頁用到的字型與底圖都到了才算好 */
  async function ready(st) {
    const urls = new Set(); st.querySelectorAll('*').forEach((e) => { for (const m of getComputedStyle(e).backgroundImage.matchAll(/url\("([^"]+)"\)/g)) urls.add(m[1]); if (e.tagName === 'IMG') urls.add(e.src); });
    await Promise.race([Promise.all([document.fonts.ready, ...[...urls].map((src) => put('img', { src }).decode().catch(() => {}))]), wait(2500)]);
  }
  /** 換一套：先放上拍好的同一頁（馬上看得到），活的準備好再掀開 */
  async function wear(to, id, hold, slid) {
    const mine = ++turn; look = to; to.checked = true; held = !!hold;
    const t = to.value, at = id || (door && !PAUSE.test(door.id) && !/^(idle|exit|ud-)/.test(door.id) ? door.id : 'main-search');
    $('.now b').textContent = to.dataset.name; $('.now span').textContent = to.dataset.place;
    pose(); if (location.hash && asked() !== to) history.replaceState(null, '', location.pathname + location.search); if (!board.hidden) gallery();
    if (!calm.matches) $('.now').animate([{ opacity: 0 }, { opacity: 1 }], 260);
    if (!slid) { const im = put('img', { src: shot(t, at) }); await im.decode().catch(() => {}); if (mine !== turn) return; cover.src = im.src; cover.alt = ''; await cover.decode().catch(() => {}); if (mine !== turn) return; cover.classList.add('on'); }
    await Promise.all([load(t), slid ? 0 : wait(calm.matches ? 0 : 220)]); if (mine !== turn) return;
    if (door) { door.o.exit = /exit/.test(at); door.wear(t, to.dataset.ctx, at, hold); } else open(at);
    await ready(door.stage); await wait(260); if (mine !== turn) return;
    cover.classList.remove('on'); cover.style.translate = '';
    near();
  }
  const scale = () => lcd.clientWidth / 272;
  function open(id) { door = new HT.Door(floor, { theme: look.value, ctx: look.dataset.ctx, screen: id, scale: scale(), awake: true, onChange: changed }); if (hidden()) door.sleep(); }
  /** 左右兩套的主畫面先拿好，滑的時候才接得上 */
  const beside = (n) => looks[(looks.indexOf(look) + n + looks.length) % looks.length];
  function near() { if (matchMedia('(hover: none)').matches) [1, -1].forEach((n) => { put('img').src = shot(beside(n).value, 'main-search'); }); }

  /* ───────── 看不到的時候停下來 ───────── */
  let seen = true; const hidden = () => document.hidden || !seen;
  const doze = () => { live.classList.toggle('asleep', hidden()); if (door) hidden() ? door.sleep() : door.awaken(); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; doze(); }).observe(lcd); document.addEventListener('visibilitychange', doze);
  new ResizeObserver(() => door && door.size(scale())).observe(lcd);

  /* ───────── 刷碼 ───────── */
  function scan() {
    if (!door) return; held = false;
    if (/^ud-/.test(door.id)) return door.go('ud-na');
    door.fire('qr', kind === 'ok' ? (door.o.exit ? 'exit-pass' : 'pass-qr') : RESULT[kind]);
  }
  const box = (e) => e.getBoundingClientRect();
  /** 手機上緣停在燈圈正下方，要移多少；機器看得到結果，手機不擋畫面 */
  function reach() { const p = box(phone), r = box(ring); return [r.left + r.width / 2 - p.left - p.width / 2, r.bottom - r.height * .1 - p.top]; }
  const glide = (from, to, ms, ease = 'cubic-bezier(.32,0,.12,1)') => phone.animate([{ translate: from.map((n) => n + 'px').join(' ') }, { translate: to.map((n) => n + 'px').join(' ') }], { duration: calm.matches ? 0 : ms, easing: ease, fill: 'forwards' });
  async function swipe(from = [0, 0], done) {
    if (busy || !door) return; busy = true;
    const to = reach(); let a = null;
    if (!done) { a = glide(from, [from[0] + to[0], from[1] + to[1]], from[0] ? 260 : 680); await a.finished; scan(); await wait(1750); from = [from[0] + to[0], from[1] + to[1]]; }
    const b = glide(from, [0, 0], 620); a && a.cancel(); phone.style.translate = ''; await b.finished; b.cancel(); busy = false;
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
  phone.addEventListener('pointerup', drop); phone.addEventListener('pointercancel', drop);
  phone.addEventListener('click', () => { if (!dragged) swipe(); dragged = false; });

  /* 換一種情況：電腦是一排字，手機是選單，長按「刷一下」也能換 */
  function choose(k) { kind = k; pick.value = k; cases.forEach((c) => { c.checked = c.value === k; }); pose(); }
  /** 手機換一張：新的疊在舊的上面淡進來 */
  async function pose() {
    const src = still(look), [old, top] = phone.children; if (old.src.endsWith(encodeURI(src))) { top.src = src; return; }
    const im = put('img', { src }); await im.decode().catch(() => {}); if (src !== still(look)) return;
    top.src = src; await top.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm.matches ? 0 : 260, fill: 'forwards' }).finished; if (src === still(look)) old.src = src; await old.decode().catch(() => {}); top.getAnimations().forEach((a) => a.cancel());
  }
  cases.forEach((c) => c.addEventListener('change', () => choose(c.value))); pick.addEventListener('change', () => choose(pick.value));
  const go = $('.quick button'); let press = 0, long = false;
  go.addEventListener('pointerdown', () => { long = false; press = setTimeout(() => { long = true; const o = pick.options; choose(o[(pick.selectedIndex + 1) % o.length].value); }, 560); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => go.addEventListener(n, () => clearTimeout(press)));
  go.addEventListener('contextmenu', (e) => e.preventDefault()); go.addEventListener('click', () => { if (!long) swipe(); long = false; });

  /* ───────── 換主題：點色點、方向鍵、在機器上左右滑 ───────── */
  looks.forEach((x) => x.addEventListener('change', () => wear(x)));
  let drag = null, slid = false;
  const slide = (n) => { live.style.translate = n + 'px'; cover.style.translate = n + (n < 0 ? 1 : -1) * lcd.clientWidth + 'px'; };
  lcd.addEventListener('pointerdown', (e) => { held = false; slid = false; rested(); drag = e.pointerType === 'mouse' || busy ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0 }; });
  addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (!slid && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - drag.y) * 1.3) { slid = true; turn++; cover.classList.add('on'); }
    if (!slid) return;
    const side = Math.sign(dx); if (side && side !== drag.side) { drag.side = side; cover.src = shot(beside(-side).value, 'main-search'); } drag.dx = dx; slide(dx);
  });
  const lift = async (e) => {
    if (!drag) return; const d = drag; drag = null; if (!slid) return;
    const w = lcd.clientWidth, yes = e.type === 'pointerup' && (Math.abs(d.dx) > w * .24 || Math.abs(d.dx) / (e.timeStamp - d.t) > .45), end = yes ? Math.sign(d.dx) * w : 0, o = { duration: calm.matches ? 0 : 240, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' };
    const at = end + (d.dx < 0 ? 1 : -1) * w, run = [live.animate([{ translate: d.dx + 'px' }, { translate: end + 'px' }], o), cover.animate([{ translate: cover.style.translate }, { translate: at + 'px' }], o)];
    await Promise.all(run.map((a) => a.finished)); live.style.translate = ''; cover.style.translate = '0px'; run.forEach((a) => a.cancel());
    if (yes) return wear(beside(-Math.sign(d.dx)), 'main-search', false, true);
    cover.classList.remove('on');
  };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  lcd.addEventListener('click', (e) => { if (slid) { e.stopPropagation(); e.preventDefault(); slid = false; } }, true);
  /* 鍵盤：螢幕暗著時按 Enter 也會亮；主題裡用 span 做的按鍵一樣吃 Enter */
  lcd.addEventListener('keydown', (e) => { rested(); if (e.key !== 'Enter' && e.key !== ' ') return; if (e.target === lcd) { e.preventDefault(); if (door) door.fire('near'); } });

  /* ───────── 全部畫面 ───────── */
  const title = $('#all-h'), ms = (n) => ({ duration: calm.matches ? 0 : n, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
  async function gallery() {
    const t = look.value, first = !board.querySelector('ul');
    if (first) GROUPS.forEach(([n, ids, note]) => board.append(put('h3', { textContent: n }, ...(note ? [put('small', { textContent: note })] : [])), put('ul', {}, ...ids.split(' ').map((id) => { const b = put('button', { type: 'button' }, put('img', { alt: '', width: 544, height: 960, loading: 'lazy' }), put('span', { textContent: nameOf(id) })); b.dataset.go = id; return put('li', {}, b); }))));
    const cards = [...board.querySelectorAll('[data-go]')], pics = cards.map((b) => b.firstChild), fill = () => { title.firstChild.textContent = look.dataset.name + '的全部畫面'; cards.forEach((b) => { b.firstChild.src = shot(t, b.dataset.go); }); };
    if (first || board.dataset.of === t) { board.dataset.of = t; return fill(); }
    /* 換主題：整組淡出、換好、再淡入 */
    board.dataset.of = t; const move = [title.firstChild, ...pics]; await Promise.all(move.map((i) => i.animate([{ opacity: 1 }, { opacity: 0 }], ms(150)).finished)); if (board.dataset.of !== t) return;
    fill(); await Promise.race([Promise.all(pics.filter((i) => { const r = box(i); return r.bottom > 0 && r.top < innerHeight; }).map((i) => i.decode().catch(() => {}))), wait(500)]);
    move.forEach((i) => { const old = i.getAnimations(); i.animate([{ opacity: 0 }, { opacity: 1 }], { ...ms(280), fill: 'none' }); old.forEach((x) => x.cancel()); });
  }
  async function expand(show) {
    more.setAttribute('aria-expanded', show); more.textContent = show ? '收起全部畫面' : '看這套的全部畫面';
    if (show) { board.hidden = false; gallery(); return board.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }], { ...ms(340), fill: 'none' }); }
    const a = board.animate([{ opacity: 1 }, { opacity: 0 }], ms(200)); await a.finished; board.hidden = true; a.cancel();
  }
  more.addEventListener('click', () => { const show = board.hidden; expand(show); if (show) { board.scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth' }); title.focus({ preventScroll: true }); } });
  /** 點一張縮圖：那張圖自己飛回機器的螢幕，落定後換成活的 */
  board.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-go]'); if (!b || !door) return; const id = b.dataset.go, from = box(b.firstChild), page = $('#main');
    held = true; door.o.exit = /exit/.test(id); door.s.lang = ''; live.classList.remove('asleep'); door.show(id, true);
    if (calm.matches) { scrollTo({ top: 0, behavior: 'instant' }); return lcd.focus({ preventScroll: true }); }
    const fly = put('img', { className: 'fly', src: b.firstChild.src, alt: '' }); Object.assign(fly.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' }); document.body.append(fly);
    const out = page.animate([{ opacity: 1 }, { opacity: 0 }], ms(150)); await out.finished; scrollTo({ top: 0, behavior: 'instant' });
    const to = box(lcd); page.animate([{ opacity: 0 }, { opacity: 1 }], { ...ms(300), fill: 'none' }); out.cancel(); lcd.focus({ preventScroll: true });
    await fly.animate([{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})` }], ms(340)).finished;
    await fly.animate([{ opacity: 1 }, { opacity: 0 }], ms(180)).finished; fly.remove();
  });
  addEventListener('hashchange', () => { const x = asked(); if (!x) return; if (x !== look) wear(x); if (board.hidden) expand(true); board.scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth' }); });

  /* ───────── 開場：先待機，再自己亮起來 ───────── */
  lcd.tabIndex = 0; choose('ok');
  (async () => {
    look.checked = true; $('.now b').textContent = look.dataset.name; $('.now span').textContent = look.dataset.place;
    const direct = asked(); if (direct) { expand(true); board.scrollIntoView({ behavior: 'instant' }); }
    await load(look.value); open(calm.matches || direct ? 'main-search' : 'idle-hotel'); await ready(door.stage);
    if (!calm.matches) { await wait(1900); if (/^idle/.test(door.id) && !held && !turn) door.fire('near'); } near();
  })();
  window.HTTry = { get door() { return door; } };   // 給檢查程式看
})();
