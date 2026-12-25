/*
 * 後台：門口長什麼樣（theme）、通行碼（codes）、進出紀錄（records）。
 * theme 的左邊是一面牆，掛著一台真的門機（可以點）；右邊選到誰，誰就飛過去裝上，牆也跟著重新上色。
 * 選好的樣子記在 app.look：每扇門一份 {ctx, day, night, on, off}，換分頁不會不見；used 是門口現在真的在用的，prev 是上一次的，用來換回去。
 * 主題一律從 HT.themeOrder 讀，增減都不用改這裡。
 */
(function () {
  'use strict';
  const D = HC.adm, { page, board, table, head, key, evt, views, put, row, two, quiet, btn, icon, hm, say, hours } = D, A = HC.admin, root = D.root;
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ═════ 門口長什麼樣 ═════ */
  /** 機身圖 assets/body/front.webp 上的座標（圖上像素） */
  const B = { w: 1664, h: 3200, x: 160, y: 173, bw: 1344, bh: 2853, sx: 424, sy: 893, sw: 816, sh: 1440, rx: 832, ry: 2586, rr: 153 };
  /** 整台門機；w 是機身寬。.scr 裡放螢幕，.ring 是下方掃碼的藍圈 */
  const body = (w) => {
    const k = w / B.bw, px = (n) => (n * k).toFixed(2) + 'px', img = (f) => `<img src="${root}assets/body/${f}.webp" alt="" style="left:${px(-B.x)};top:${px(-B.y)};width:${px(B.w)};height:${px(B.h)}">`;
    return `<div class="unit" style="width:${px(B.bw)};height:${px(B.bh)}">${img('front-shadow')}${img('front')}<i class="ring" style="left:${px(B.rx - B.x)};top:${px(B.ry - B.y)};width:${px(B.rr * 2)};height:${px(B.rr * 2)};--rw:${px(18)}"></i><div class="scr" style="left:${px(B.sx - B.x)};top:${px(B.sy - B.y)};width:${px(B.sw)};height:${px(B.sh)}"></div></div>`;
  };
  /**
   * 掛真的畫面用的隔離區：後台的 .foot、.num 這些共用樣式滲不進去，門機看到的才會跟門口一模一樣。
   * 樣式都載好才呼叫 make(內層元素)；host 已經拿掉就不做。
   */
  const shelter = (host, sheets, make) => {
    const sh = host.attachShadow({ mode: 'open' }), el = document.createElement('div'), links = sheets.map((f) => Object.assign(document.createElement('link'), { rel: 'stylesheet', href: root + f })); let left = links.length;
    el.style.cssText = 'all:initial;display:block';
    links.forEach((l) => { l.onload = l.onerror = () => { if (!--left && host.isConnected) make(el.appendChild(document.createElement('div'))); }; });
    sh.append(...links, el);
  };
  const skin = (t) => ['kit/door.css', `themes/${t}/theme.css`];
  /** 通行碼卡片；host 會被換成新的一塊，重複呼叫沒問題 */
  const card = (host, o) => { const n = document.createElement('div'); n.className = 'pc'; host.append(n); shelter(n, skin(o.theme), (el) => { HT.mountPass(el, o); while (host.firstChild !== n) host.firstChild.remove(); }); };
  const ids = () => (HT.themeOrder || Object.keys(HT.themes)).filter((t) => HT.themes[t] && t !== 'sample');
  const T = (t) => HT.themes[t];
  /** 牆面夠不夠深，決定上面的字用白或黑；沒寫在樣式裡的主題用第一個代表色當牆 */
  const dark = (t) => { if (/haze|ticket/.test(t)) return false; const [r, g, b] = (T(t).swatch[0].match(/\w\w/g) || []).map((x) => parseInt(x, 16) / 255); return t === 'lightdoor' || .3 * r + .59 * g + .11 * b < .62; };
  const known = /^(dots|haze|ticket|lantern|jelly|dusk|lightdoor|court)$/;
  const wall = (t) => `class="wall w-${t}" ${known.test(t) ? '' : `style="background:${T(t).swatch[0]}"`}`;
  /** 主題名字用它自己門口的字 */
  const nm = (t) => `<b class="nm n-${t}">${T(t).name}</b>`;
  /** 03 現在斷線（和「門」那幾頁同一個例子）：送過去的東西要等它恢復連線才會換 */
  const OFFLINE = 2;
  const doorName = (i) => (i === 'all' ? '四扇門' : `0${i + 1}（門名）`);

  const looks = (v) => {
    const k = v.ctxId + v.theme, a = v.app;
    if (!a.look || a.look.k !== k) {
      const has = (t) => (T(t) ? t : v.theme);
      a.look = { k, door: 0, set: [v.theme, 'jelly', v.theme, 'ticket'].map((t) => ({ ctx: v.ctxId, day: has(t), night: has(t === 'dusk' ? 'lantern' : 'dusk'), on: 1140, off: 360, used: { ctx: v.ctxId, day: has(t) }, prev: {} })) };
    }
    return a.look;
  };
  /** 畫面上看的是哪一份；選「四扇門」時看第一扇的 */
  const cur = (v) => { const l = looks(v); return l.set[l.door] || l.set[0]; };
  /** 按下去會換到的門 */
  const picked = (v) => { const l = looks(v); return l.door === 'all' ? l.set : [l.set[l.door]]; };
  /** 某個時刻門口用哪一套 */
  const at = (L, m) => (L.on > L.off ? m >= L.on || m < L.off : m >= L.on && m < L.off) ? L.night : L.day;

  const LOOKVIEWS = [['choose', '主題'], ['place', '場所'], ['door', '各種畫面'], ['pass', '手機通行碼'], ['schedule', '晚上換一套']];
  /** 這一頁的骨架：左邊牆上寫這一套的名字、掛著門機；右邊上方固定是分頁與哪一扇門 */
  const frame = (v, main, foot) => {
    const L = cur(v), t = v.state === 'schedule' ? at(L, PEEK) : L.day;
    return page(v, {
      tone: 'go', cls: `look ${dark(t) ? 'dark' : ''}`, big: nm(t), lead: T(t).about.world, art: `<div class="walls"><div ${wall(t)}></div></div><div class="hang">${body(v.mobile ? 164 : 330)}</div>`,
      main: `<div class="lookbar">${views(v, LOOKVIEWS)}<div class="which">${HC.pick('door', Object.fromEntries([0, 1, 2, 3, 'all'].map((i) => [i, doorName(i)])), String(looks(v).door), '哪一扇門')}</div></div>${main}${foot ? `<div class="lookfoot" aria-live="polite">${foot}</div>` : ''}`
    });
  };
  const nameOf = { day: (t) => T(t).name, ctx: (c) => HT.contexts[c].name };
  /**
   * 換之前一句話講完：換哪幾扇、什麼時候算數、能換回哪一套；換完之後留一顆換回去的按鈕。
   * k：day＝換主題，ctx＝換場所的說法
   */
  const foot = (v, k) => {
    const L = cur(v), who = looks(v).door, d = doorName(who), n = nameOf[k], old = L.prev[k], done = picked(v).every((x) => x.used[k] === L[k]);
    const plan = who === OFFLINE ? `${d}現在斷線，恢復連線才會換。` : who === 'all' ? '四扇門一起換，能換回原來的。03 恢復連線才換。' : `只換 ${d}，按下就換，能換回「${n(L.used[k])}」。`;
    if (!done) return `<p class="using">${plan}</p>${btn(`換成「${n(L[k])}」`, { act: 'use', icon: 'check' })}`;
    const now = old && who === OFFLINE ? `記下來了，${d}恢復連線就換。` : old && who === 'all' ? '01、02、04 換好了，03 恢復連線就換。' : old ? `${d}${k === 'day' ? '換好了，手機上也是' : '現在用'}「${n(L[k])}」${k === 'day' ? '' : '的說法'}。` : `${d}現在${who === 'all' ? '都' : '就'}是「${n(L[k])}」。`;
    return `<p class="using ok">${icon('check-circle', 'bold')}${now}</p>${old ? two(who === 'all' ? '都換回原來的' : `換回「${n(old)}」`, { act: 'undo', icon: 'arrow-u-up-left' }) : ''}`;
  };
  /** 門口現在真的亮著哪一套：斷線的那扇還沒收到，就還是原來的 */
  const shown = (v) => { const L = cur(v); return (looks(v).door === OFFLINE && L.prev.day) || L.used.day; };
  /** 晚上換一套的那一句 */
  const planLine = (v) => { const who = looks(v).door, d = doorName(who); return who === OFFLINE ? `${d}現在斷線，恢復連線才會照著換。` : who === 'all' ? '四扇門一起照這樣換。03 恢復連線才換。' : `只換 ${d}，按下就照這樣換，隨時能改。`; };
  const mini = (o, k) => `<span class="mini-door" style="width:${272 * k}px;height:${480 * k}px;background:${T(o.theme).swatch[0]}" data-mini='${JSON.stringify(o)}' data-k="${k}"></span>`;

  /** 一進來看 23:30：指針在晚上那段的尾巴，不會壓到帶子上的名字 */
  const PEEK = 1410;
  const SCREENS = [['idle', '沒有人'], ['main-search', '有人來'], ['pass-face', '刷臉進門'], ['pass-qr', '刷碼進門'], ['reject-time', '還沒到時間'], ['help', '需要協助'], ['pin', '輸入密碼'], ['call-sent', '正在通知']];
  const PASSES = ['ok', 'early', 'soon', 'in', 'expired', 'paused'];
  const placeFacts = (c) => { const x = HT.contexts[c]; return row('出門', x.exit === 'gate' ? '門內也有一台，刷同一張碼' : '按門內的按鈕') + row('找誰幫忙', x.helper) + row('沒有碼的人', x.walkIn ? '可以在門口掃碼，自己登記或付款' : '要有人邀請，請他重傳一張'); };

  const lookPages = {
    choose: (v) => { const L = cur(v); return frame(v, `<div class="lks">${ids().map((t) => `<button class="lk ${t === L.day ? 'on' : ''} ${t === shown(v) ? 'used' : ''} ${dark(t) ? 'dk' : ''}" data-act="wear" data-theme="${t}" aria-pressed="${t === L.day}"><i ${wall(t)}></i>${mini({ theme: t, screen: 'pass-face' }, v.mobile ? 0.25 : 0.3)}<span class="lk-t"><span class="lk-n">${nm(t)}<i>${icon('check-circle', 'bold')}<em>現在用</em></i></span><span class="lk-s lead">${T(t).about.world}</span></span></button>`).join('')}</div>`, foot(v, 'day')); },
    place: (v) => { const L = cur(v); return frame(v, `<div class="pls">${HT.contextOrder.map((c) => `<button class="pl ${c === L.ctx ? 'on' : ''}" data-act="place" data-ctx="${c}" aria-pressed="${c === L.ctx}"><img src="${root}assets/places/${c}.webp" alt=""><span><b>${HT.contexts[c].name}</b>${HT.contexts[c].who}</span></button>`).join('')}</div><div class="facts place-facts">${placeFacts(L.ctx)}</div>`, foot(v, 'ctx')); },
    door: (v) => { const L = cur(v); return frame(v, `<div class="scrs">${SCREENS.map(([s, n], i) => `<button class="sc ${i ? '' : 'on'}" data-act="show" data-screen="${s}">${mini({ theme: L.day, screen: s }, v.mobile ? 0.27 : 0.58)}<span>${n}</span></button>`).join('')}</div>`, foot(v, 'day')); },
    pass: (v) => frame(v, `<div class="pass-view"><div class="pass-fly"><div class="pass-one"></div></div><div class="pass-side"><p class="pass-say">門口換哪一套，手機上的通行碼也跟著換樣子。</p><div class="pss">${PASSES.map((s, i) => `<button class="ps ${i ? '' : 'on'}" data-act="pstate" data-ps="${s}"><span class="ps-card"><span data-pass="${s}"></span></span><span>${HT.passStates[s].cn}</span></button>`).join('')}</div>${btn('拿去門口刷刷看', { act: 'scan', icon: 'scan' })}</div></div>`),
    schedule: (v) => {
      const L = cur(v), line = (k, n) => `<div class="when"><span>${n}</span><div class="when-row">${ids().map((t) => `<button class="wh ${L[k] === t ? 'on' : ''}" data-act="${k}" data-theme="${t}" aria-label="${n}用${T(t).name}">${mini({ theme: t, screen: 'pass-face' }, v.mobile ? 0.2 : 0.24)}<span>${T(t).name}</span></button>`).join('')}</div></div>`;
      return frame(v, `<h2 class="night"><span class="num" data-t="on">${hm(L.on)}</span>換成${nm(L.night)}</h2><p class="lead2"><span data-t="off">${hm(L.off)}</span> 再換回${nm(L.day)}，每天都一樣。</p><div class="day24"></div>${line('day', '白天')}${line('night', '晚上')}`, `<p class="using">${planLine(v)}</p>` + btn('照這樣換', { act: 'plan', icon: 'check' }));
    }
  };

  /** 24 小時的帶子：兩套各占自己的時段；兩端可以拖，黑色指針拖到幾點，左邊的門就變成幾點的樣子 */
  const day24 = (L, peek) => {
    const p = (m) => (m / 1440) * 100, seg = (a, b, t, k) => (b > a ? `<div class="seg24 ${k} ${dark(t) ? 'dk' : ''}" style="left:${p(a)}%;width:${p(b - a)}%"><i ${wall(t)}></i>${b - a > 180 ? nm(t) : ''}</div>` : '');
    const parts = L.on > L.off ? [[0, L.off, L.night], [L.off, L.on, L.day], [L.on, 1440, L.night]] : [[0, L.on, L.day], [L.on, L.off, L.night], [L.off, 1440, L.day]];
    return `<div class="nums24">${[0, 6, 12, 18, 24].map((h) => `<span style="left:${p(h * 60)}%">${String(h).padStart(2, '0')}</span>`).join('')}</div><div class="rail24">${parts.map(([a, b, t]) => seg(a, b, t, '')).join('')}</div>
      <button class="grip24" data-k="on" role="slider" aria-label="晚上那套從幾點開始" aria-valuetext="${hm(L.on)}" style="left:${p(L.on)}%"></button><button class="grip24" data-k="off" role="slider" aria-label="幾點換回白天那套" aria-valuetext="${hm(L.off)}" style="left:${p(L.off)}%"></button>
      <button class="peek24 ${p(peek) > 92 ? 'r' : ''}" data-k="peek" role="slider" aria-label="看幾點的樣子" aria-valuetext="${hm(peek)}" style="left:${p(peek)}%"><b>看 ${hm(peek)}</b></button><u class="now24" style="left:${p(945)}%"><b>現在</b></u>`;
  };

  /** 左邊那台門機與牆；wear() 換樣子：from 是右邊按到的小門機，會從那裡飛過去 */
  const stage = (el, v) => {
    const pg = el.classList.contains('pg') ? el : el.querySelector('.pg'), scr = pg.querySelector('.scr'), ring = pg.querySelector('.ring'), walls = pg.querySelector('.walls');
    const k = parseFloat(scr.style.width) / 272, live = [], timers = []; let door = null, turn = 0, wallOf = '';
    const light = (id) => { ring.dataset.light = /^(pass-|exit-|reg-pass|scanning)/.test(id) ? 'green' : /^(idle|main|visitor|reg-scan)/.test(id) ? 'blue' : 'off'; };
    const S = {
      pg, scr, ring,
      get door() { return door; },
      paint(t) {
        if (t === wallOf) return; const first = !wallOf; wallOf = t; pg.classList.toggle('dark', dark(t)); if (first) return;
        pg.querySelector('.ans>h1').innerHTML = nm(t); pg.querySelector('.ans>.lead').textContent = T(t).about.world; HC.tidy(pg);
        const w = document.createElement('div'); w.innerHTML = `<div ${wall(t)}></div>`; const n = w.firstChild; walls.append(n);
        const done = () => { while (walls.firstChild !== n && walls.firstChild) walls.firstChild.remove(); };
        if (calm()) return done();
        n.animate([{ clipPath: 'circle(0% at 50% 58%)' }, { clipPath: 'circle(112% at 50% 58%)' }], { duration: 720, easing: 'cubic-bezier(.3,.6,.2,1)' }).onfinish = done;
      },
      wear(o, from) {
        const L = cur(v), z = pg.getBoundingClientRect().width / pg.offsetWidth || 1, set = { theme: L.day, ctx: L.ctx, time: v.time, live: false, scale: k, ...o }, a = from && from.getBoundingClientRect(), my = ++turn, n = document.createElement('div');
        n.className = 'fly'; scr.append(n); S.paint(set.theme); if (from) S.top();
        shelter(n, skin(set.theme), (host) => {
          if (my !== turn) return n.remove();
          const old = [...scr.children].filter((x) => x !== n), od = door; door = new HT.Door(host, { ...set, onChange: (id) => { light(id); S.onScreen && S.onScreen(id); } }); live.push(door);
          const drop = () => { old.forEach((x) => x.remove()); if (od) { od.destroy(); live.splice(live.indexOf(od), 1); } };
          if (!od || calm()) return drop();
          const b = scr.getBoundingClientRect();
          (a && a.width ? n.animate([{ transform: `translate(${(a.left - b.left) / z}px,${(a.top - b.top) / z}px) scale(${a.width / b.width})`, boxShadow: '0 8px 13px -3px #0006' }, { boxShadow: '0 55px 89px -21px #000c', offset: .5 }, { transform: 'none', boxShadow: '0 0 0 0 #0000' }], { duration: 560, easing: 'cubic-bezier(.34,.72,.16,1)' })
            : n.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'cubic-bezier(.2,.72,.24,1)' })).onfinish = drop;
        });
      },
      minis(sel) { pg.querySelectorAll(sel || '[data-mini]').forEach((h, i) => S.later(() => { if (!h.isConnected) return; const o = JSON.parse(h.dataset.mini), n = document.createElement('div'); h.append(n); shelter(n, skin(o.theme), (el) => { live.push(new HT.Door(el, { ctx: cur(v).ctx, time: v.time, live: false, scale: +h.dataset.k, ...o })); while (h.firstChild !== n) h.firstChild.remove(); }); }, 20 + i * 24)); },
      later(fn, ms) { timers.push(setTimeout(fn, ms)); },
      /** 手機版：門機在最上面，選了東西就捲回去看它變 */
      top() { if (v.mobile) pg.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); },
      end() { turn++; timers.forEach(clearTimeout); live.forEach((d) => d.destroy()); }
    };
    /* 手一碰到螢幕，門機就照真的時間自己走 */
    scr.addEventListener('pointerdown', () => { if (door) door.o.live = true; });
    return S;
  };
  /** 右邊哪一格是現在用的 */
  const mark = (el, sel, b) => { el.querySelectorAll(sel).forEach((x) => { x.classList.toggle('on', x === b); if (x.hasAttribute('aria-pressed')) x.setAttribute('aria-pressed', x === b); }); if (b) center(b.closest(ROWS), calm() ? 'auto' : 'smooth'); };
  /** 手機上會左右滑的那幾列：選中的那格捲到中間，才不會被螢幕邊切掉 */
  const ROWS = '.views,.lks,.pss,.when-row';
  const center = (r, behavior) => { const on = r && r.querySelector('.on'); if (!on) return; const a = r.getBoundingClientRect(), b = on.getBoundingClientRect(); r.scrollTo({ left: r.scrollLeft + b.left + b.width / 2 - a.left - a.width / 2, behavior }); };

  A.theme = {
    render: (v) => (lookPages[v.state] || lookPages.choose)(v),
    mount(el, v, app) {
      const S = (app.stage = stage(el, v)), L = cur(v), st = lookPages[v.state] ? v.state : 'choose'; let peek = PEEK, pstate = 'ok';
      const hhmm = (m) => hm(m % 1440);
      S.v = v; S.wear(st === 'schedule' ? { theme: at(L, peek), time: hhmm(peek), screen: 'idle' } : { screen: { choose: 'pass-face', place: 'main-search', door: 'idle', pass: 'main-search' }[st] });
      S.minis();
      el.querySelector('.which select').onchange = (e) => { looks(v).door = e.target.value === 'all' ? 'all' : +e.target.value; app.draw(true); };
      S.key = st === 'place' ? 'ctx' : 'day';
      S.foot = () => { el.querySelector('.lookfoot').innerHTML = foot(v, S.key); el.querySelectorAll('.lk').forEach((x) => x.classList.toggle('used', x.dataset.theme === shown(v))); };
      /** 換場所：門上的字換成那個地方用的說法 */
      S.toPlace = (c) => { cur(v).ctx = c; S.wear({ screen: 'main-search' }); el.querySelector('.place-facts').innerHTML = placeFacts(c); mark(el, '.pl', el.querySelector(`.pl[data-ctx="${c}"]`)); S.foot(); S.top(); };
      /** 通行碼：右邊小張點了換大張 */
      S.card = (s, first) => {
        pstate = s; const X = cur(v), one = el.querySelector('.pass-one'), o = { theme: X.day, ctx: X.ctx, role: (HT.stories[X.ctx].roles.find((r) => HC.middle(X.ctx, r.id)) || HT.stories[X.ctx].roles[0]).id, page: 'pass', state: { in: 'entered', paused: 'revoked' }[s] || s, time: v.time };
        if (v.mobile) card(one, { theme: X.day, ctx: X.ctx, state: s, time: v.time }); else { const n = document.createElement('div'); one.append(n); shelter(n, ['cloud/base.css', 'cloud/phone.css', ...skin(X.day)], (host) => { if (S.phone) S.phone.destroy(); S.phone = new HT.Phone(host, o); while (one.firstChild !== n) one.firstChild.remove(); }); }
        if (first) el.querySelectorAll('[data-pass]').forEach((h) => card(h, { theme: X.day, ctx: X.ctx, state: h.dataset.pass, time: v.time }));
      };
      if (st === 'pass') S.card('ok', 1);
      S.pstate = () => pstate;
      S.onScreen = (id) => { if (st === 'door') mark(el, '.sc', el.querySelector(`.sc[data-screen="${id}"]`)); };

      el.querySelectorAll(ROWS).forEach((r) => center(r, 'auto'));
      if (st === 'schedule') {
        const box = el.querySelector('.day24'), snap = (m) => Math.round(m / 30) * 30;
        const texts = () => { el.querySelector('[data-t=on]').textContent = hm(L.on); el.querySelector('[data-t=off]').textContent = hm(L.off); };
        const show = () => { const t = at(L, peek), d = S.door; if (!d || d.o.theme !== t) S.wear({ theme: t, time: hhmm(peek), screen: 'idle' }); else { d.o.time = hhmm(peek); d.go('idle', {}, { first: true }); } };
        const draw = () => { box.innerHTML = day24(L, peek); texts(); };
        const move = (k, m) => { m = Math.max(0, Math.min(1440, snap(m))); if (k === 'peek') peek = Math.min(1439, m); else { const o = k === 'on' ? 'off' : 'on'; if (Math.abs(m - L[o]) < 60 || (k === 'on' && m === 1440)) return; L[k] = m; peek = Math.min(1439, m); } draw(); show(); };
        const to = (e) => { const r = box.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 1440; };
        let hold = null;
        box.onpointerdown = (e) => { hold = (e.target.closest('[data-k]') || { dataset: { k: 'peek' } }).dataset.k; box.setPointerCapture(e.pointerId); move(hold, to(e)); };
        box.onpointermove = (e) => { if (hold) { const m = snap(to(e)); if (m !== (hold === 'peek' ? peek : L[hold])) move(hold, m); } };
        box.onpointerup = box.onpointercancel = () => { hold = null; };
        box.onkeydown = (e) => { const g = e.target.closest('[data-k]'), s = { ArrowLeft: -30, ArrowRight: 30 }[e.key]; if (!g || !s) return; e.preventDefault(); const k = g.dataset.k; move(k, (k === 'peek' ? peek : L[k]) + s); box.querySelector(`[data-k=${k}]`).focus(); };
        S.plan = (k, t, from) => { L[k] = t; peek = k === 'night' ? PEEK : 720; draw(); el.querySelector('.night .nm').outerHTML = nm(L.night); el.querySelector('.lead2 .nm').outerHTML = nm(L.day); S.wear({ theme: at(L, peek), time: hhmm(peek), screen: 'idle' }, from); };
        draw();
      }
      return () => { if (S.phone) S.phone.destroy(); S.end(); app.stage = null; };
    },
    act: {
      wear(app, b) { const S = app.stage, t = b.dataset.theme; if (S.door && S.door.o.theme === t && S.door.id === 'pass-face') return; cur(S.v).day = t; mark(S.pg, '.lk', b); S.wear({ screen: 'pass-face' }, b.querySelector('.mini-door')); S.foot(); },
      /** 真的換上去；換之前那一套留在 prev。結果就寫在按鈕旁邊，不另外跳提示 */
      use(app) {
        const S = app.stage, k = S.key, to = cur(S.v)[k];
        picked(S.v).forEach((x) => { x.prev[k] = x.used[k]; x[k] = x.used[k] = to; }); S.foot();
      },
      /** 換回去：卡片還在就從卡片飛回門上，沒有卡片的分頁整頁重畫 */
      undo(app) {
        const S = app.stage, k = S.key; picked(S.v).forEach((x) => { x[k] = x.used[k] = x.prev[k]; delete x.prev[k]; });
        const L = cur(S.v), b = S.pg.querySelector(`.lk[data-theme="${L.day}"]`);
        if (k === 'ctx') S.toPlace(L.ctx); else if (b) A.theme.act.wear(app, b); else app.draw(true);
      },
      place(app, b) { app.stage.toPlace(b.dataset.ctx); },
      show(app, b) { const S = app.stage; mark(S.pg, '.sc', b); S.wear({ screen: b.dataset.screen }, b.querySelector('.mini-door')); },
      pstate(app, b) { const S = app.stage; mark(S.pg, '.ps', b); S.card(b.dataset.ps); const c = S.pg.querySelector('.pass-one'); if (!calm()) c.animate([{ transform: 'translateY(21px) rotate(1.2deg)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.72,.24,1)' }); },
      /** 把手機上的證拿到藍圈前面，門照這張證的狀況回應 */
      scan(app) {
        const S = app.stage, on = S.pg.classList; if (on.contains('scanning')) return;
        const f = S.pg.querySelector('.pass-fly'), z = S.pg.getBoundingClientRect().width / S.pg.offsetWidth || 1, a = f.getBoundingClientRect(), r = S.ring.getBoundingClientRect();
        const to = { early: 'reject-time', expired: 'reject-qr', paused: 'reject-revoked', in: 'pass-qr' }[S.pstate()] || 'pass-qr', go = () => S.door && S.door.go(to);
        if (calm()) return go(); on.add('scanning'); S.top();
        const dx = (r.left + r.width / 2 - a.left - a.width / 2) / z, dy = (r.top + r.height / 2 - a.top - a.height * .4) / z, there = `translate(${dx}px,${dy}px) scale(.62) rotate(-3deg)`;
        S.later(go, 700);
        f.animate([{ transform: 'none', easing: 'cubic-bezier(.4,.1,.2,1)' }, { transform: there, offset: .38 }, { transform: there, offset: .62, easing: 'cubic-bezier(.4,0,.2,1)' }, { transform: 'none' }], { duration: 1700 }).onfinish = () => on.remove('scanning');
      },
      day(app, b) { mark(b.parentNode, '.wh', b); app.stage.plan('day', b.dataset.theme, b.querySelector('.mini-door')); },
      night(app, b) { mark(b.parentNode, '.wh', b); app.stage.plan('night', b.dataset.theme, b.querySelector('.mini-door')); },
      plan(app) {
        const v = app.stage.v, L = cur(v), who = looks(v).door;
        picked(v).forEach((x) => { if (x.used.day !== L.day) x.prev.day = x.used.day; Object.assign(x, { day: L.day, night: L.night, on: L.on, off: L.off }); x.used.day = L.day; });
        say(app, who === OFFLINE ? `記下來了，${doorName(who)}恢復連線就照這樣換` : `設定好了，每天 ${hm(L.on)} 換成「${T(L.night).name}」`);
      }
    }
  };

  /* ═════ 三件事：碼驗證過、門打開了、人進去了。各佔一列，沒有紀錄就空著，不拿前一件去猜後一件 ═════ */
  const N = 945, THREE = ['碼驗證過', '門打開了', '人進去了'];
  /** t：三件事各自的時刻，沒有紀錄給 null；why 是第三件看不出來的原因 */
  /** 15:43 那次離現在只有兩分鐘，軸要縮短才看得出一段 */
  const SHORT = { lo: 938, hi: 952, nums: [[940, '15:40'], [945, '15:45'], [950, '15:50']], cols: 7 };
  /** 三點多那幾次共用的刻度；手機上 15 分鐘只有 40px 寬，整點用兩個字才不會擠到 */
  const QUARTER = [[900, '15'], [915, '15:15'], [960, '16']];
  /** 某個時刻所在的那一小時 */
  const hourOf = (m) => { const lo = Math.floor((m - 5) / 60) * 60; return { lo, hi: lo + 60, nums: [[lo, hm(lo).slice(0, 2)], [lo + 15, hm(lo + 15)], [lo + 60, hm(lo + 60).slice(0, 2)]] }; };
  const three = (t, o = {}) => board({ lo: o.lo || 930, hi: o.hi || 960, nums: o.nums || [[935, '15:35'], [940, '15:40'], [945, '15:45'], [950, '15:50'], [955, '15:55']], now: o.hi < N ? null : Math.max(N, ...t), cols: o.cols || 6, lab: 118, end: 118, cls: 'big three', rows: THREE.map((n, i) => ({ lab: n, marks: t[i] ? [[t[i], '']] : [], spans: t[i] ? [] : [[t.find((x) => x), N, 'none', '']], end: t[i] ? `<time>${hm(t[i])}</time>` : '<b class="none">沒有紀錄</b>' })) });
  const { long, hoursOf, roleOf, VISITOR } = D;
  /** 一直能進的人；其他身分拿的都是有時段的碼 */
  const always = (r) => /^(resident|family|student|employee|member|coach|worker|lead|staff|holder)$/.test(r.id);
  /** 今天發出去的碼都是給這些人；第一個是這種地方最常被處理的 */
  const guests = (v) => HT.stories[v.ctxId].roles.filter((r) => r.id !== 'desk' && !always(r));
  /** 住宿的人拿的碼到退房都能用，不是只能進一次 */
  const stays = (v, r) => v.ctxId === 'hotel' && r.id !== 'visitor';
  const singles = (v) => { const L = guests(v).filter((r) => !stays(v, r)); return L.length ? L : [VISITOR]; };
  /** 延長、用過了、過期：講的都是有時段的碼 */
  const single = (s) => /^(extend|used|expired)$/.test(s);
  /** 03 從 15:24 斷線到 16:05；在那之後才要求停用，03 要等恢復才收得到 */
  const CUT = 924, BACK = 965;

  /** 沒有從別頁拿著碼過來，就用這一頁最常見的那一張 */
  const first = (v) => {
    const r = roleOf(v, v.role) || guests(v)[0] || VISITOR, who = single(v.state) && (always(r) || stays(v, r)) ? singles(v)[0] : r;
    const t = always(who) || stays(v, who) ? {} : v.state === 'expired' ? { a: 810, b: 930 } : hoursOf(who);
    return { who: who.id, s: 'active', ...t, ...({ active: { at: 943 }, check: { at: 943 }, used: { at: Math.max(920, (t.a || 0) + 5) }, revoked: { off: 920 }, resend: { off: 920, s: 'revoked' } })[v.state] };
  };
  /** 手上這張碼（資料的樣子見 admin.js 的 codeOf）。拿到手上以後，走到哪一頁都是同一張；走到「用過了」「過期」那種頁，它就是那個樣子 */
  const inHand = (v) => {
    const c = { ...(v.app.s.vars.code || first(v)) }; if (/^(active|check|used|expired|revoked)$/.test(v.state)) c.s = v.state;
    holdOn(v.app, c); v.vars = v.app.s.vars; return c;
  };
  /** 手上這張改成這個樣子；從清單點進來的（i 是第幾張），清單上那一列也跟著換 */
  const holdOn = (app, c) => D.did(app, { code: c, ...(c.i == null ? {} : { codes: { ...app.s.vars.codes, [c.i]: c } }) });
  const mark1 = (app, o) => holdOn(app, { ...app.s.vars.code, ...o });
  /**
   * 這張碼畫出來要用的：who 稱呼、when 什麼時候、big 現在能不能進、a–b 時段、ax 那條軸、doors 門名；free＝時間內不限次數，timed＝今天幾點到幾點的碼。
   * on 把今天的分鐘換成那條軸上的位置（旅宿的軸是日子）
   */
  const sample = (v) => {
    const c = inHand(v), r = roleOf(v, c.who) || VISITOR, base = { ...c, who: c.name || r.name, id: r.id, on: (m) => m, doors: (c.doors || ['01', '02', '03']).map((d) => d + '（門名）') };
    if (c.always || (c.a == null && always(r))) { const ax = D.dayOf(900, 1080); return { ...base, when: '一直有效', big: '一直<br>有效', sub: '今天整天都可以', a: ax.lo, b: ax.hi, ax, twice: '不限次數', always: 1, free: 1 }; }
    if (c.a == null && stays(v, r)) return { ...base, when: '今天 15:00 到 12/27 11:00', big: '可以用到<br><span class="num">27</span> 日', sub: '12/27 11:00 前都可以', a: 25.625, b: 27.458, on: (m) => 25 + m / 1440, ax: { lo: 25, hi: 28, nums: [[25.04, ''], [26, '12/26'], [27, '12/27']], cols: 6 }, doors: ['01（門名）', '02（門名）'], twice: '時間內不限次數', free: 1 };
    const N = v.now, { a, b } = c.a == null ? hoursOf(r) : c, num = (x) => `<span class="num">${x}</span>`;
    return { ...base, a, b, now: N, timed: 1, when: `今天 ${hm(a)}–${hm(b)}`, ax: D.dayOf(a, b), twice: c.free ? '時間內不限次數' : '一次', big: a > N ? `${num(hm(a))}<br>才能進` : b - N <= 15 ? `再 ${num(b - N)} 分鐘<br>就不能進` : `可以用到<br>${num(hm(b))}` };
  };
  /** 「使用中」要說的那句：剛剛發生的事先說，沒有就說現在能不能進 */
  const nowSay = (c, N = c.now) => c.note || (c.timed && c.a <= N && N < c.b && !c.free && !c.at ? `現在可以進，${hm(c.b)} 前有效` : '') || (c.at === 943 ? `15:43 那次門沒有開${c.free ? '' : '，不算次數'}。<br>原來的碼再刷一次就好。` : c.free ? '時間內不限次數，<br>每次進門都刷這一張。' : c.a > N ? `還要等 ${long(c.a - N)}。<br>現在刷，門不會開。` : c.b - N <= 15 ? `${hm(c.b)} 就到期。<br>還要用的話，先延長。` : `他還沒有刷過。<br>${hm(c.b)} 前可以進一次。`);
  const axis = (c, now = c.now ?? N) => ({ ...c.ax, now: c.on(now), nowText: hm(now) });
  const backCodes = ['通行碼', 'codes:list'], holder = (c) => `（姓名），${c.who}`;
  const codeFacts = (v, more = {}) => { const c = sample(v); return `<div class="facts">${Object.entries({ 給誰: holder(c), 能進的門: `<span>${c.doors.join('、')}</span>`, 什麼時候: c.when, 可以進幾次: c.twice, ...more }).map(([k, x]) => row(k, x)).join('')}</div>`; };
  /** 停用在 m 那一刻，這張碼那一條切成兩段；還沒開始就停的，整條都是停用 */
  const cut = (c, m, text) => { const x = Math.max(c.a, c.on(m)); return [...(x > c.a ? [[c.a, x, 'past']] : []), [x, c.b, 'other', text]]; };
  /** 每扇門什麼時候真的停掉；stop[i]＝那扇門收到停用的時刻，null＝還能進 */
  const doorCuts = (v, stop, note = [], now = N) => { const c = sample(v); return board({ ...axis(c, now), lab: 118, end: 134, cls: 'big', rows: c.doors.map((d, i) => ({ lab: d.replace(/（.*/, ''), sub: /（/.test(d) ? '（門名）' : '', spans: stop[i] ? cut(c, stop[i], '停用') : [[c.a, c.b, '']], end: note[i] || '' })) }); };
  const cutOff = (d) => d.startsWith('03'), bare = (c) => c.doors.map((d) => d.replace('（門名）', ''));

  /** 今天發出去的碼，一列一張；點進去看的就是這一張，時段才會跟清單上的一樣 */
  const CODES = [{ s: 'active' }, { s: 'active', a: 780, b: 960 }, { s: 'check', at: 943 }, { s: 'active', a: 1020, b: 1140 }, { s: 'used', at: 920 }, { s: 'expired', a: 810, b: 930 }, { s: 'revoked', off: 920 }];
  /** 這張碼現在怎樣，一句話；停用了、03 還沒收到的，要說還差 03 */
  const state = (c, days) => (c.s === 'active' ? (c.off ? '<b class="todo">還差 03</b>' : days ? '到 27 日' : c.a > N ? `${hm(c.a)} 起` : c.b - N <= 15 ? `剩 ${c.b - N} 分` : '使用中') : { check: '<b class="todo">等你核對</b>', used: '用過了', expired: '過期', revoked: '停用' }[c.s]);
  /** 剛剛發出去的（vars.sent）排在最上面；來賓刷進來就寫已簽到 */
  const given = (v) => (v.vars.sent || []).map((x, k) => { const i = `n${k}`, now = (v.vars.codes || {})[i], came = !now && x.guest && v.vars.came, code = now || { ...x, i, ...(came && !x.free ? { s: 'used', at: HC.min(came) } : {}) }; return { r: roleOf(v, x.who) || VISITOR, code, end: came ? '已簽到' : now ? state(now, now.a == null) : x.note || '剛發的' }; }).reverse();
  const issued = (v) => given(v).concat(CODES.map((c, i) => {
    const L = c.a || single(c.s) ? singles(v) : guests(v), r = L[i % L.length], days = !c.a && stays(v, r), now = (v.vars.codes || {})[i], code = now || { ...(c.a || days ? {} : hoursOf(r)), ...c, i }; if (!now && c.at === 920) code.at = Math.max(920, code.a + 5);
    return { r, code, end: state(code, days) };
  }));
  const codeBoard = (v) => board({ lo: 750, hi: 1170, nums: hours(13, 19), now: N, cols: 14, lab: 158, end: 118, rows: issued(v).map(({ r, code, end }) => {
    const c = { on: (m) => m, a: Math.max(750, code.a || 900), b: Math.min(1170, code.b || 1170) }, { s } = code;
    return { lab: '（姓名）', sub: r.name, go: `codes:${s === 'active' && code.off ? 'revoked' : s}`, attr: D.codeOf(r.id, code), cls: s === 'check' ? 'bad' : '', spans: s === 'used' ? cut(c, code.at) : s === 'revoked' ? cut(c, code.off) : [[c.a, c.b, s === 'expired' ? 'past' : c.a > N ? 'soon' : '']], marks: s === 'used' ? [[code.at, '']] : s === 'check' ? [[943, 'help']] : [], end };
  }) });
  const seek = (ph) => `<label class="seek">${icon('magnifying-glass', 'regular')}<input aria-label="${ph}" placeholder="${ph}"></label>`;
  /** 他手機上會看到的那張證，和門口同一套 */
  const willSee = (title) => `${head(title)}<div class="will"><div class="will-card"></div></div>`;
  /** 停用以後重發的理由跟著拿碼的人；沒寫到的照原來的時間和門 */
  const resendWhy = { hotel: { guest: '舊的已經停用，新的照原來的住宿時間。', companion: '舊的已經停用，新的照原來的住宿時間。' }, cowork: { day: '已經付款，名額還在。一筆付款只有一張能用。' }, gym: { once: '已經付款，還沒進場。一筆付款只有一張能用。' }, venue: { booker: '已經付款，時段還在。一筆付款只有一張能用。' }, event: { guest: '他在來賓名單上。舊的那張已經停用。' } };
  /** 重發的那張從幾點到幾點：原來那張還沒到期，就用到同一個時刻；過期的，照原來的長度從現在算 */
  const anew = (c) => { const from = c.on(c.off > CUT && c.doors.some(cutOff) ? BACK : N); return c.b > from ? [Math.max(from, c.a), c.b] : [from, from + c.b - c.a]; };
  /** 舊的那張怎麼了：[畫成什麼樣, 為什麼重發, 新的時段怎麼來的] */
  const oldOne = (v, c) => ({
    expired: () => [[[c.a, c.b, 'past', '過期']], `舊的那張 ${hm(c.b)} 過期了。<br>照原來的 ${long(c.b - c.a)}，從現在算起。`, `原來 ${hm(c.a)}–${hm(c.b)}，一樣 ${long(c.b - c.a)}`],
    used: () => [cut(c, c.at, '用掉了'), `舊的那張 ${hm(c.at)} 用掉了。<br>一樣到 ${hm(c.b)}，再給他進一次。`, `跟原來一樣，到 ${hm(c.b)}`],
    active: () => [cut(c, N, '停用'), '時間和門都照原來的。<br>傳出去，舊的那張就停用。', c.timed ? `跟原來一樣，到 ${hm(c.b)}` : '跟原來一樣'],
    revoked: () => [cut(c, c.off || 920, '停用'), (resendWhy[v.ctxId] || {})[c.id] || '時間和門都照原來的，舊的那張不能再用。', c.timed ? `跟原來一樣，到 ${hm(c.b)}` : '跟原來一樣']
  })[c.s === 'check' ? 'active' : c.s]();
  /** 發新的一張：活動的來賓照活動的時段，其他地方先給四點到六點 */
  const fresh = (v) => { const { a, b } = v.ctxId === 'event' ? hoursOf(roleOf(v, 'guest')) : { a: 960, b: 1080 }; return [a, b]; };

  /** 「發一張碼」那一頁上選好的：哪幾扇門、幾點到幾點、是不是不限次數 */
  const chosen = (el, v) => { const { a, b } = el.querySelector('.range').dataset, on = (q) => [...el.querySelectorAll(`.picks4${q} .on`)].map((x) => x.textContent); return { who: v.ctxId === 'event' ? 'guest' : 'visitor', s: 'active', doors: on(':not(.two)'), a: +a, b: +b, free: on('.two')[0] !== '一次' }; };
  /** 重發的那張：同一個人、同樣的門，時段照重發那頁算好的 */
  const again = (v) => { const c = sample(v), { who, name, doors, always, free } = v.vars.code, [a, b] = c.timed ? anew(c) : []; return { who, name, doors, always, free, s: 'active', a, b, reissued: v.time, note: `${v.time} 已補發` }; };

  put('codes', {
    list: (v) => ({ tone: 'go', big: `<span class="num">${issued(v).filter(({ code: c }) => c.s === 'active' && (c.a || 0) <= N).length}</span> 張碼<br>現在能用`, lead: issued(v).some(({ code: c }) => c.s === 'check') ? '還有 1 張刷過了，等你核對人進去沒有。' : '點一張，看它能進哪些門。', art: seek('名字或電話末四碼'), foot: btn('發一張碼', { go: 'codes:issue', icon: 'plus' }), main: head('今天的碼') + codeBoard(v) + key(['bar', '能進'], ['bar soon', '還沒開始'], ['bar past', '用過或過期'], ['help', '等你核對'], ['other', '不能再用']) }),
    issue: (v) => { const [a, b] = fresh(v); return { tone: 'go', back: v.vars.guest ? ['來賓名單', 'event:list'] : backCodes, big: '給（姓名）<br>一張碼', size: 'm', art: `<div class="ask-door"><p>能進哪些門</p><div class="picks4">${[1, 2, 3, 4].map((n) => `<button data-act="door" class="${n === 1 ? 'on' : ''}" aria-pressed="${n === 1}" aria-label="0${n}（門名）">0${n}</button>`).join('')}</div><p>可以進幾次</p><div class="picks4 two"><button class="on" data-act="times" aria-pressed="true">一次</button><button data-act="times" aria-pressed="false">時間內不限</button></div></div>${HC.range({ lo: 840, hi: 1320, a, b, step: 120, snap: 30, hint: v.ctxId === 'event' ? '先照活動的時段，拖兩端就能改' : '今天什麼時候能進，拖兩端就能改' })}`, foot: btn('用 LINE 傳給他', { act: 'send', icon: 'paper-plane-tilt' }), main: head('他會收到這張') + `<div class="will send"><div class="will-card"></div><div><div class="facts">${row('能進的門', '<span data-w="doors">01（門名）</span>')}${row('什麼時候', `<span data-w="time">今天 ${hm(a)}–${hm(b)}</span>`)}${row('可以進幾次', '<span data-w="times">一次，出門不算</span>')}${row('誰發的', '你')}</div></div></div>` }; },
    active: (v) => { const N = v.now, c = sample(v), stop = two('停用', { go: 'codes:stop', icon: 'prohibit' }), more = c.timed ? two('延長', { go: 'codes:extend', icon: 'clock' }) : c.always ? '' : two('再住一晚', { go: 'stays:extend', icon: 'moon' }); return { tone: c.a > N ? 'info' : 'go', back: backCodes, eye: holder(c), big: c.big, lead: nowSay(c), foot: more ? `<div class="pair">${more}${stop}</div>` : stop, main: head('什麼時候能進') + board({ ...axis(c), lab: 118, end: 0, cls: 'big', rows: [{ lab: '能進', spans: [[c.a, c.b, c.a > N ? 'soon' : '']] }] }) + (c.at === 943 ? head('15:43 那一次', ['看怎麼核對的', 'codes:check']) + three([943, null, null], SHORT) : '') + head('這張碼') + codeFacts(v, { 可以進幾次: c.free ? c.twice : '一次，還沒用掉' }) }; },
    extend: (v) => { const c = sample(v), s = D.stretch(c), old = c.b <= N; return { tone: 'go', back: ['這張碼', `codes:${old ? 'expired' : 'active'}`], eye: holder(c), big: `延長到<br><span class="num">${hm(s.to)}</span>`, lead: old ? `原來那張 ${hm(c.b)} 過期。<br>延長後馬上能用，不用重傳。` : `原來到 ${hm(c.b)}。<br>他手上那張不用換。`, art: s.range, foot: btn('延長', { act: 'longer', icon: 'check', attr: `data-to="${s.to}"` }), main: head('延長後') + s.rows() + head('這張碼') + codeFacts(v, { 什麼時候: `<span data-w="when">今天 ${hm(c.a)}–${hm(s.to)}</span>`, 原來: `${hm(c.a)}–${hm(c.b)}` }) }; },
    check: (v) => { const c = sample(v); return { tone: 'hold', back: backCodes, eye: '01（門名），15:43', big: '（姓名）<br>進去了嗎？', size: 'm', lead: '碼驗證過，但沒有收到門打開的紀錄。問一聲再決定。', foot: btn(c.free ? '沒進去，請他再刷一次' : '沒進去，這次不算', { act: 'giveback', icon: 'arrow-u-up-left' }) + `<div class="pair">${two('進去了', { ...(c.free ? { act: 'went' } : { go: 'codes:used' }), icon: 'check' })}${two('打給他', { act: 'call', icon: 'phone' })}</div>`, main: head('有紀錄的只有一件') + three([943, null, null], SHORT) + `<p class="warn">${icon('info', 'regular')}<span class="lead">${c.free ? '這張碼不限次數，核對時他還是能刷。' : '確定之前，這張碼先不能再刷，也先不扣次數。'}</span></p>` + head('這張碼') + codeFacts(v) }; },
    /* 15:43 那次是問過才算進去的，門那邊沒有紀錄，不能寫成三件事都有 */
    used: (v) => { const c = sample(v), asked = c.at === 943; return { tone: 'end', back: backCodes, eye: holder(c), big: `<span class="num">${hm(c.at)}</span><br>用掉了`, lead: `${asked ? '你問過了，他進去了。<br>' : ''}只能進一次。${v.ctx.exit === 'gate' ? '出門刷同一張，不會多算。' : '出門不用碼，按門內的按鈕。'}`, foot: two('重發一張', { go: 'codes:resend', icon: 'paper-plane-tilt' }), main: head(asked ? '有紀錄的只有一件' : '三件事都有紀錄') + three(asked ? [943, null, null] : [c.at, c.at, Math.min(c.at + 1, Math.max(N, c.at))], asked ? SHORT : hourOf(c.at)) + head('這張碼') + codeFacts(v, { 可以進幾次: '一次，用掉了' }) }; },
    expired: (v) => { const c = sample(v); return { tone: 'end', back: backCodes, eye: holder(c), big: `過期<br><span class="num">${N - c.b}</span> 分鐘`, lead: `${hm(c.b)} 到期。${c.no ? `<br>${hm(c.no)} 才來刷，沒有進門。` : '他沒有來過。'}`, foot: btn('延長 1 小時', { go: 'codes:extend', icon: 'clock' }) + two('重發一張', { go: 'codes:resend', icon: 'paper-plane-tilt' }), main: head('什麼時候能進') + board({ ...axis(c), end: 0, cls: 'big', rows: [{ lab: '能進', spans: [[c.a, c.b, 'past', `${hm(c.a)}–${hm(c.b)}`, `到 ${hm(c.b)}`]] }, { lab: '刷過', sub: c.no ? '1 次' : '0 次', marks: c.no ? [[c.no, 'no']] : [] }] }) + head('這張碼') + codeFacts(v, { 可以進幾次: '一次，沒有用到' }) }; },
    stop: (v) => { const c = sample(v), off = c.doors.some(cutOff); return { tone: 'hold', back: ['這張碼', 'codes:active'], eye: holder(c), big: '停用<br>這張碼？', lead: `每扇門收到，才算真的停了。${off ? '03 正在斷線，要等它恢復。' : ''}`, foot: btn('停用', { act: 'stop', icon: 'prohibit', cls: 'risk' }) + two('先不要', { go: 'codes:active', icon: '' }), main: head('現在這張碼能進的門') + `<div class="cuts">${doorCuts(v, [], c.doors.map((d) => (cutOff(d) ? `<b class="todo">斷線 ${D.cutFor(v)} 分</b>` : '連著線')))}</div>` + head('停用後') + `<div class="twocol"><div class="bad"><h3>${icon('x', 'bold')}不能再進門</h3><p>這張碼，不能復原</p></div><div class="good"><h3>${icon('check', 'bold')}不受影響</h3><p>人在裡面，照常能出門</p></div></div>` }; },
    revoked: (v) => { const c = sample(v), t = c.off || 920, d = bare(c), late = t > CUT && d.some(cutOff), all = d.map((x) => (late && cutOff(x) ? BACK : t)), here = d.filter((x) => !late || !cutOff(x)), many = d.length > 1; return { tone: 'end', back: backCodes, eye: holder(c), big: '確認<br>停用了', lead: late ? `${many ? `${d.length} 扇門都` : `${d[0]} `}收到了。<br>03 斷線，${hm(BACK)} 恢復才停。` : `${d.join('、')} ${many ? '都' : ''}停用了，<br>${hm(t)} ${many ? '一起' : ''}停的。`, foot: btn('補一張新的給他', { go: 'codes:resend', icon: 'paper-plane-tilt' }) + quiet('不用補，回通行碼', { go: 'codes:list' }), main: head('每扇門什麼時候停的') + doorCuts(v, all, all.map((m) => `<time>${hm(m)}</time>`), late ? BACK : N) + head('經過') + `<div class="evts plain">${[[t, '你要求停用'], [t, `${here.join('、')} 收到，馬上停了`], ...(late ? [[BACK, '03 恢復連線，也停了']] : [])].map(([m, x]) => `<div class="evt"><time>${hm(m)}</time><span>${x}</span></div>`).join('')}</div>` }; },
    resend: (v) => { const c = sample(v), [a, b] = anew(c), [was, why, from] = oldOne(v, c), late = a > c.on(N) && c.a <= c.on(N); return { tone: 'go', back: backCodes, big: '補一張<br>給（姓名）', lead: why, foot: btn('用 LINE 傳給他', { act: 'send', icon: 'paper-plane-tilt' }), main: head('舊的和新的') + board({ ...axis(c.timed ? { ...c, ax: D.dayOf(c.a, b) } : c, late ? BACK : N), lab: 118, end: 0, cls: 'big', rows: [{ lab: '舊的', spans: was }, { lab: '新的', spans: [[a, b, 'plus', c.a > N ? '時間到了就能進' : '傳出去就能進']] }] }) + `<div class="cols will-cols"><div>${head('新的這張') + codeFacts(v, { ...(c.timed ? { 什麼時候: `今天 ${hm(a)}–${hm(b)}` } : {}), 時間怎麼來的: from })}</div><div>${willSee('他會收到這張')}</div></div>` }; }
  }, {
    mount(el, v, app) {
      const slot = el.querySelector('.will-card'), c = v.vars.code && sample(v), tm = el.querySelector('[data-w=time]');
      if (v.state === 'extend') D.stretch(c).follow(el, (t) => { el.querySelector('[data-to]').dataset.to = t; el.querySelector('[data-w=when]').textContent = `今天 ${hm(c.a)}–${hm(t)}`; });
      if (!slot) return;
      const show = (a, b, more = {}) => { if (tm) tm.textContent = `今天 ${hm(a)}–${hm(b)}`; card(slot, { theme: v.theme, ctx: v.ctxId, state: a > v.now ? 'early' : 'ok', from: hm(a), until: hm(b), time: v.time, ...more }); };
      if (v.state === 'issue') { show(...fresh(v)); HC.bindRange(el, show); } else if (c.timed) show(...anew(c), c.a > N ? {} : { state: 'ok' }); else show(900, 1080, { sub: c.sub });
    },
    act: {
      call: (app) => say(app, '示範：會打給（電話）'),
      /** 傳出去的這張記下來，清單上寫的就是剛剛選的門和時間；從來賓名單過來的，發完回名單 */
      send: (app) => { const v = app.view(), { sent = [], guest } = v.vars; app.go(guest ? 'event' : 'codes', 'list', { vars: { sent: [...sent, v.state === 'issue' ? { ...chosen(app.el, v), guest } : again(v)] } }); say(app, '傳出去了，他打開 LINE 就看得到'); },
      longer: (app, b) => { const to = +b.dataset.to; mark1(app, { b: to, s: 'active', no: undefined, note: `剛剛延長到 ${hm(to)}。<br>他手上那張不用換。` }); app.go('codes', 'active'); say(app, '延長了，他手上那張馬上能用'); },
      went: (app) => { mark1(app, { s: 'active', at: undefined }); app.go('codes', 'list'); say(app, '記下來了：15:43 進門'); },
      giveback: (app) => { app.go('codes', 'active'); say(app, sample(app.view()).free ? '跟他說再刷一次就好' : '還他一次，可以再刷了'); },
      door: (app, b) => { const on = b.parentNode.querySelectorAll('.on'); if (b.classList.contains('on') && on.length === 1) return; b.setAttribute('aria-pressed', b.classList.toggle('on')); app.el.querySelector('[data-w=doors]').textContent = [...b.parentNode.querySelectorAll('.on')].map((x) => x.textContent + '（門名）').join('、'); },
      times: (app, b) => { mark(b.parentNode, 'button', b); app.el.querySelector('[data-w=times]').textContent = b.previousElementSibling ? '時間內不限次數' : '一次，出門不算'; },
      /** 要求停用：連著線的門馬上收到，斷線的那扇還能進，要說清楚；沒有斷線的門就直接停好了 */
      stop(app) {
        const el = app.el, v = app.view(), c = sample(v), far = c.doors.map(cutOff), n = far.filter((x) => !x).length; mark1(app, { off: N });
        if (n === far.length) return app.go('codes', 'revoked');
        el.querySelector('.cuts').innerHTML = doorCuts(v, far.map((x) => (x ? null : N)), far.map((x) => (x ? '<b class="todo">還沒收到</b>' : '<b class="ok">停了</b>')));
        el.querySelector('.ans h1').innerHTML = `停了 ${n} 扇<br>還差 03`; el.querySelector('.ans .lead').innerHTML = '03 恢復連線就會自動停。<br>在那之前還進得了 03，請現場的人看著。';
        el.querySelector('.main .mh h2').textContent = '每扇門收到了沒';
        el.querySelector('.foot').innerHTML = btn('通知現場的人', { act: 'tell', icon: 'bell' }) + two('等它恢復，看結果', { go: 'codes:revoked', icon: 'arrow-right' });
      }
    }
  });

  /* ═════ 進出紀錄 ═════ */
  const LOG = [['15:43', '01', [1, 0, 0], '碼驗證過，不知道門有沒有開', 'checked'], ['15:43', '02', 'no', '沒能進門，走錯門', 'denied'], ['15:31', '02', [1, 1, 0], '門打開了', 'opened'], ['15:12', '01', 'out', '出門', 'exit'], ['15:05', '01', [1, 1, 1], '進門', 'entered'], ['14:58', '04', [1, 1, 1], '進門', 'entered'], ['14:46', '02', [1, 1, 1], '進門', 'entered'], ['14:02', '01', 'out', '出門', 'exit'], ['13:51', '03', [1, 1, 1], '進門', 'entered']];
  const dots = (k) => (k === 'out' ? '<em>出門</em>' : k === 'left' ? '<em>離開（補登）</em>' : k === 'no' ? '<em class="todo">沒能進門</em>' : `<span class="tri">${k.map((x, i) => `<i class="${x ? '' : 'no'}" title="${THREE[i]}${x ? '' : '：沒有紀錄'}"></i>`).join('')}</span>`);
  const logRows = (v) => { const { left } = v.vars, all = left ? [...LOG, [left, '01', 'left', '補登的', 'missing']].sort((a, b) => HC.min(b[0]) - HC.min(a[0])) : LOG; return `<div class="log"><div class="lg th"><span>時間</span><span>誰</span><span>門</span><span class="tri3">${(v.mobile ? ['驗碼', '開門', '進門'] : THREE).map((t) => `<span>${t}</span>`).join('')}</span></div>${all.map(([t, d, k, x, s]) => `<button class="lg ${k === 'no' ? 'bad' : ''}" data-go="records:${s}" ${k === 'left' ? D.hold({ detail: true }) : ''}><time>${t}</time><span>（姓名）</span><span>${d}<em>（門名）</em></span>${dots(k)}</button>`).join('')}</div>`; };
  const recViews = (v) => views(v, [['list', '全部'], ['denied', '沒能進門 5'], ['missing', `沒有離開紀錄 ${v.vars.left ? 0 : 1}`]]);
  const back = ['進出紀錄', 'records:list'];
  const one = (v, t, d) => `<div class="facts">${row('誰', '（姓名）', { go: 'person:records' })}${row('哪扇門', d + '（門名）')}${row('怎麼進的', '通行碼')}${row('時間', '今天 ' + t)}</div>`;
  /** 這筆紀錄是誰的：流程帶進來的身分 */
  const whom = (v) => { const r = roleOf(v, v.role); return `（姓名）${r ? `，${r.name}` : ''}`; };
  /** 一個人在裡面多久：進門到出門一條 */
  const inside = (v, out) => board({ lo: 480, hi: 1080, nums: hours(8, 18, 2), now: N, cols: 10, lab: 118, end: 134, cls: 'big', rows: [{ lab: '（姓名）', spans: out ? [[542, out, '', `在裡面 ${long(out - 542)}`]] : [[542, N, 'none', '']], marks: out ? [[542, ''], [out, 'out']] : [[542, '']], end: out ? `<time>${hm(out)}</time>` : '<b class="none">沒有紀錄</b>' }] });
  /** 離開的時間要在進門之後、現在之前 */
  const leftAt = (t) => /^\s*\d{1,2}:[0-5]\d\s*$/.test(t) && HC.min(t.trim()) > 542 && HC.min(t.trim()) <= N;
  /** 時間、門、原因跟「誰進不去」同一份；這裡只配每一種按下去要做什麼 */
  const MEND = { expired: ['延長 1 小時', 'why:extend', 'clock'], wrongdoor: ['也讓他進 02', 'why:allow', 'door-open'], used: ['重發一張', 'why:resend', 'paper-plane-tilt'], early: ['改成早一點', 'why:early', 'clock'], revoked: ['恢復使用', 'person:resume', 'check'] };

  put('records', {
    list: (v) => ({ tone: 'go', big: '今天進出<br><span class="num">27</span> 次', lead: '碼驗證過、門打開了、人進去了，<br>是三件事，分開記。', art: seek('名字、門或幾點'), main: recViews(v) + logRows(v) }),
    checked: (v) => ({ tone: 'hold', back, eye: '01（門名），15:43', big: '只知道<br>碼驗證過', size: 'm', lead: '門有沒有打開、人有沒有進去，都沒有紀錄。', foot: btn('去核對', { go: 'codes:check', icon: 'arrow-right' }), main: head('三件事') + three([943, null, null], SHORT) + head('這一次') + one(v, '15:43', '01') }),
    opened: (v) => ({ tone: 'info', back, eye: '02（門名），15:31', big: '門打開了', lead: '有沒有人走進去，這扇門看不出來。', main: head('三件事') + three([931, 931, null], { lo: 915, hi: 960, nums: [[915, ''], [930, '15:30'], [960, '']] }) + head('這一次') + one(v, '15:31', '02') }),
    entered: (v) => ({ tone: 'go', back, eye: '01（門名）', big: '<span class="num">15:05</span><br>進門', lead: '三件事都有紀錄。', main: head('三件事') + three([905, 905, 906], { lo: 890, hi: 960, nums: QUARTER }) + head('這一次') + one(v, '15:05', '01') }),
    exit: (v) => (v.ctx.exit === 'gate'
      ? { tone: 'go', back, eye: '01（門名）', big: '<span class="num">15:12</span><br>出門', lead: '09:02 進門，待了 6 小時 10 分鐘。', main: head('今天在裡面的時間') + inside(v, 912) + key(['', '進門'], ['out', '出門']) + head('這一次') + `<div class="facts">${row('誰', '（姓名）', { go: 'person:records' })}${row('怎麼出去的', '在門內刷同一張碼')}${row('進門', '09:02，01（門名）')}</div>` }
      : { tone: 'info', back, eye: '01（門名）', big: '<span class="num">15:12</span><br>有人出門', lead: '按門內的按鈕出去的，不會記下是誰。', main: head('今天從裡面開門的時間') + board({ lo: 480, hi: 1080, nums: hours(8, 18, 2), now: N, cols: 10, lab: 118, end: 118, cls: 'line', rows: [{ lab: '01', sub: '（門名）', marks: [[596, 'out'], [742, 'out'], [842, 'out'], [912, 'out']], end: '4 次' }, { lab: '02', sub: '（門名）', marks: [[640, 'out'], [760, 'out']], end: '2 次' }] }) + `<p class="warn">${icon('info', 'regular')}<span class="lead">這裡出門不用碼，所以只知道有人出去，不能拿來算誰還在裡面。</span></p>` }),
    missing: (v) => (v.vars.left && !v.vars.detail ? { tone: 'go', big: '沒有待補紀錄', main: recViews(v) } : v.vars.left ? { tone: 'go', back: ['全部', 'records:list'], eye: whom(v), big: '離開時間<br>補上了', lead: `09:02 進門，${v.vars.left} 離開（補登）。`, foot: two('時間不對，重新補', { go: 'records:fill', icon: 'pencil-simple' }), main: inside(v, HC.min(v.vars.left)) + head('這個人今天') + `<div class="evts plain">${[['09:02', '從 01（門名）進門'], [v.vars.left, '離開（補登），你 15:45 補的']].map(([t, x]) => `<div class="evt"><time>${t}</time><span>${x}</span></div>`).join('')}</div>` } : { tone: 'hold', back, eye: whom(v), big: '沒有<br>離開紀錄', lead: '今天 09:02 進門，之後沒有紀錄。可能還在裡面，也可能走的時候沒刷。', foot: btn('打給他問一聲', { act: 'call', icon: 'phone' }) + two('補登離開時間', { go: 'records:fill', icon: 'pencil-simple' }), main: recViews(v) + inside(v, 0) + `<p class="warn">${icon('info', 'regular')}<span class="lead">系統不會自己猜一個離開時間。問到了再補，會記下是誰補的。</span></p>` + head('這個人今天') + `<div class="evts plain"><div class="evt"><time>09:02</time><span>從 01（門名）進門</span></div></div>` }),
    /** 只補這一位離開的時間；問到了才填，不替他猜 */
    fill: (v) => ({ tone: 'info', back: ['沒有離開紀錄', 'records:missing'], eye: `${whom(v)}，09:02 進門`, big: '他幾點<br>離開的？', lead: '問到了再填，會記下是你補的。', art: '<label class="fld"><span>離開時間</span><input inputmode="numeric" placeholder="例如 14:30" aria-label="離開時間"></label>', foot: btn('補上離開時間', { act: 'filled', icon: 'check' }) + two('還沒問到，打給他', { act: 'call', icon: 'phone' }), main: head('今天的紀錄') + inside(v, 0) + head('會留下的紀錄') + `<div class="facts">${row('原來', '沒有離開紀錄')}${row('補成', '<span data-w="out">問到再填</span>')}${row('誰補的', '你，15:45')}</div>` }),
    denied: (v) => ({ tone: 'hold', big: '<span class="num">5</span> 次<br>沒能進門', lead: '原因旁邊那顆按下去，就會帶你去處理。', main: recViews(v) + `<div class="dn">${D.miss.map((m) => { const [f, go, i] = MEND[m.k]; return `<div class="dn-r"><time>${hm(m.at)}</time><button class="dn-w" data-go="why:${m.k}"><b>${m.why}</b><span>（姓名），${m.door}（門名），${m.note}</span></button>${two(f, { go, icon: i })}</div>`; }).join('')}</div>` })
  }, { 
    mount(el) { const f = el.querySelector('.fld input'), w = el.querySelector('[data-w=out]'); if (f) f.oninput = () => { w.textContent = leftAt(f.value) ? `今天 ${f.value.trim()} 離開` : '問到再填'; }; },
    act: { call: (app) => say(app, '示範：會打給（電話）'), filled: (app) => { const f = app.el.querySelector('.fld input'), t = f.value.trim(); if (!leftAt(t)) { f.focus(); return say(app, '先填問到的時間，例如 14:30'); } app.go('records', 'list', { vars: { left: t } }); say(app, `補上了，${t} 離開`); } } });
})();
