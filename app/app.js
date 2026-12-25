/* 總入口：首頁、走一遍、主題、手機、後台、流程圖、規則。網址用 # 記位置，離線可直接開。 */
(function () {
  'use strict';
  const HT = window.HT, C = HT.contexts, ctxs = HT.contextOrder;
  const A = (window.A = { theme: null, time: '15:45', clean: [] });
  const main = document.getElementById('view');
  const icon = (n, w) => HT.icon(n, w || 'bold');
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const themeIds = () => HT.themeOrder.filter((t) => HT.themes[t]);
  const count = () => ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][themeIds().length] || themeIds().length;
  const themeOf = (ctx) => (A.theme && HT.themes[A.theme] ? A.theme : HT.themes[C[ctx].theme] ? C[ctx].theme : themeIds()[0]);
  const sw = (id) => `<span class="a-sw">${HT.themes[id].swatch.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
  const pressed = (b) => `aria-pressed="${!!b}"`;
  const go = (h) => { location.hash = h; };
  const later = (fn) => A.clean.push(fn);
  const STATES = [['home', '沒有人'], ['main-search', '有人來'], ['pass-face', '刷臉進門'], ['pass-qr', '刷碼進門'], ['reject-time', '還沒到時間'], ['help', '需要協助'], ['pin', '輸入密碼'], ['call-sent', '正在通知']];
  const FAMS = [['idle', '沒有人的時候'], ['main', '有人來'], ['wait', '讀取與等待'], ['pass', '進門與出門'], ['reject', '現在不能進'], ['menu', '選單'], ['keypad', '輸入數字'], ['cool', '輸錯太多次'], ['status', '通知與回報'], ['reg', '登記臉部'], ['closed', '暫停使用'], ['slider', '調整設定']];
  const roleOf = (ctx, id) => HT.stories[ctx].roles.find((r) => r.id === id) || HT.stories[ctx].roles[0];
  /** 會拿手機走進門的人；值班的人（desk）只在走一遍和流程圖裡 */
  const guests = (ctx) => HT.stories[ctx].roles.filter((r) => r.id !== 'desk');
  /** 後台每一頁都接著上一頁講同一件事（哪扇門、什麼理由、怎麼處理的），所以把到這一步為止的後台頁照順序走一次 */
  const replay = (ad, path, record = {}) => {
    ad.job = null; ad.s.vars = {};
    const pages = path.filter(({ s }) => s.admin);
    for (const { s } of pages) {
      const x = s.admin, final = s === pages.at(-1).s, vars = { ...x.vars };
      // 只在最後一幕合併實際操作，避免前面的劇本再做一次。
      if (final) {
        Object.assign(vars, record.vars);
        if (record.job) ad.job = { ...record.job };
      }
      ad.go(x.page, x.state, { vars, role: x.role, time: s.t });
      ad.job = { ...ad.job, ...x.job, ...(final && record.job) };
    }
  };
  /** 步驟的字：單字接英文、引號裡的按鈕名稱都不拆成兩行 */
  const say = (t) => t.replace(/([從用在到選按]) (?=[A-Z0-9])/g, '$1&nbsp;').replace(/「[^」]{1,6}」/g, '<nobr>$&</nobr>');
  const placeImg = (c) => `assets/places/${c}.webp`;
  const when = (x) => (x.day ? `12/${x.day} ` : '') + x.t;
  const all = ctxs.flatMap((c) => HT.stories[c].roles);
  /** 圖冊裡示範「還沒到時間」用的時刻，跟門機上的一樣 */
  const sample = (state) => (state === 'early' ? { from: '17:00', until: '19:00' } : {});
  /** 門機沒有人時的狀況，一句話；亮著就是空字串 */
  const dark = (d) => (!d.bright ? '沒有人，螢幕關了，碰一下就亮' : d.bright < HT.idle.on ? '沒有人，螢幕先變暗' : '');
  /** 沒有人的時候：門機自己沿著這條軸走，也可以拖著快轉。回傳 { el, sync } */
  const restBar = (door) => {
    /* 橘線會走過整條，所以字都放在條外：亮度在上、幾秒在下 */
    const I = HT.idle, tail = 12, end = I.offAt + tail, nums = (...t) => `<div class="a-rest-nums" aria-hidden="true">${[0, I.dimAt, I.offAt].map((x, k) => `<span style="left:${(x / end) * 100}%">${t[k]}</span>`).join('')}</div>`;
    const el = make(`<div class="a-rest"><p><b>沒有人的時候</b><output></output></p>${nums(`亮度 ${I.on}`, `亮度 ${I.dim}`, '關')}
      <div class="a-rest-bar"><i style="flex:${I.dimAt}"></i><i style="flex:${I.offAt - I.dimAt}"></i><i style="flex:${tail}"></i><input type="range" min="0" max="${end}" value="0" aria-label="已經幾秒沒有人"></div>${nums('有人離開', `${I.dimAt} 秒`, `${I.offAt} 秒`)}</div>`), bar = el.querySelector('input'), out = el.querySelector('output');
    bar.oninput = () => { const d = door(), sec = +bar.value; if (!HT.screens[d.id].rest) d.go('home'); d.rest(sec); };
    return { el, sync: (d) => { const on = HT.screens[d.id] && HT.screens[d.id].rest, q = d.quiet; bar.value = q; out.textContent = !on ? '有人在，一直亮著' : q < I.dimAt ? `再 ${I.dimAt - q} 秒變暗` : q < I.offAt ? `再 ${I.offAt - q} 秒關掉` : '碰一下螢幕就亮'; } };
  };
  /** 捲到附近才掛畫面，避免一次開幾百個 */
  const lazy = (el, fn) => { const io = new IntersectionObserver((x) => { if (x.some((e) => e.isIntersecting)) { io.disconnect(); fn(el); } }, { rootMargin: '600px' }); io.observe(el); later(() => io.disconnect()); };
  const door = (el, o) => { const d = new HT.Door(el, { time: A.time, live: false, ...o }); later(() => d.destroy()); return d; };
  const device = (el, o) => { const d = new HT.Device(el, { ...o, door: { time: A.time, live: false, ...o.door } }); later(() => d.destroy()); return d; };
  const phone = (el, scale, o) => { const p = new HT.Phone(HT.fit(el, 390, 844, scale), { time: A.time, ...o }); later(() => p.destroy()); return p; };
  const admin = (el, scale, o) => { const m = o.device === 'mobile', p = new HT.Admin(HT.fit(el, m ? 390 : 1440, m ? 844 : 900, scale), { time: A.time, ...o }); later(() => p.destroy()); return p; };
  const swatches = (cur, cb) => { const el = make(`<div class="a-sws">${themeIds().map((t) => `<button data-t="${t}" ${pressed(t === cur)} title="${HT.themes[t].name}" aria-label="主題：${HT.themes[t].name}">${sw(t)}</button>`).join('')}</div>`); el.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { el.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); cb(b.dataset.t); } }; return el; };
  const select = (label, items, value, cb, wrap = false) => { const el = make(`<label class="a-pick">${label}<select>${items.map(([k, n]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`);
    const menu = el.querySelector('select');
    menu.onchange = (e) => cb(e.target.value);
    // 原生選單的已選文字不能折行，長狀態用同一個選項的文字排版。
    if (wrap) {
      const text = make('<span aria-hidden="true"></span>');
      el.classList.add('a-wrap-pick');
      el.append(text);
      el.sync = () => { text.textContent = menu.selectedOptions[0]?.textContent || ''; };
      menu.addEventListener('change', el.sync);
      el.sync();
    }
    return el;
  };
  const placeGrid = () => `<div class="a-places wrap-zh">${ctxs.map((c) => `<a class="a-place" href="#/walk/${c}"><figure><img src="${placeImg(c)}" alt="" loading="lazy" onerror="this.remove()"></figure><b>${C[c].name}</b><span>${HT.stories[c].roles.map((r) => `<nobr>${r.name}</nobr>`).join('、')}</span></a>`).join('')}</div>`;
  const views = {};

  /* ---------- 首頁 ---------- */
  views.home = (el) => {
    const t0 = themeOf('hotel'), narrow = innerWidth <= 760;
    el.innerHTML = `<section class="a-hero"><div class="a-hero-text wrap-zh"><h1 class="a-h1">${count()}種門口，<br>同一台門機。</h1>
        <p class="a-p">從手機打開通行碼，到門口刷進去，再到後台看得到，整條路都能走一遍。</p><a class="a-btn" href="#/walk/${ctxs[0]}">從${C[ctxs[0]].name}開始走${icon('arrow-right')}</a>
        <nav class="a-index" aria-label="還可以看">${[['#/theme', '門口主題', `${count()}套，每套 ${Object.keys(HT.screens).length} 張畫面`], ['#/phone', '手機', `${Object.keys(HT.pages.phone).length} 種頁面`], ['#/admin', '後台', `${Object.keys(HT.pages.admin).length} 種頁面，電腦和手機都有`], ['#/flow', '流程圖', `${all.length} 種身分，${all.reduce((n, r) => n + r.branches.length, 0)} 種其他情況`], ['#/notes', '待確認', `${HT.unsure.length} 件要先確認的事`]].map(([h, n, t]) => `<a href="${h}"><b>${n}</b><span>${t}</span>${icon('arrow-right')}</a>`).join('')}</nav></div>
      <div class="a-hero-device"><div></div></div>
      <div class="a-hero-side wrap-zh"><div class="a-themes"></div><div class="a-tabs" style="margin:0">${STATES.map(([s, n]) => `<button data-s="${s}" ${pressed(s === 'home')}>${n}</button>`).join('')}</div><p class="a-p a-dark" aria-live="polite">螢幕可以直接按。</p></div></section>
      <section class="a-sec" id="places"><header class="wrap-zh"><h2 class="a-h2">選一個地方，走進去</h2><p class="a-p">十種場所，每種都從手機、門口走到後台。</p></header>${placeGrid()}</section>
      <section class="a-sec" id="wall"><header class="wrap-zh"><h2 class="a-h2">同一個狀況，每套都不一樣</h2><div class="a-tabs">${STATES.map(([s, n]) => `<button data-w="${s}" ${pressed(s === 'pass-qr')}>${n}</button>`).join('')}</div></header><div class="a-wall"></div></section>
      <section class="a-sec" id="three"><header class="wrap-zh"><h2 class="a-h2">手機上的通行碼，跟門口同一個樣子</h2><p class="a-p">打開 LINE 就是這張碼。下面的時間帶告訴你什麼時候能進。</p></header><div class="a-row a-passes"></div></section>`;
    const hero = el.querySelector('.a-hero'), slot = el.querySelector('.a-hero-device>div'), list = el.querySelector('.a-themes'), say = el.querySelector('.a-dark');
    const h = Math.max(596, Math.min(innerHeight, 1100) - 64), w = narrow ? Math.min(448, innerWidth - 42) : Math.min(454, (h - 55) * HT.body.ratio);
    let cur = t0, scr = 'home', dev = null, timer = 0;
    const ctxOf = (t) => ctxs.find((c) => C[c].theme === t) || 'home';
    const show = () => {
      if (dev) dev.destroy(); slot.innerHTML = ''; dev = new HT.Device(slot.appendChild(document.createElement('div')), { w, door: { theme: cur, ctx: ctxOf(cur), screen: scr, live: true, time: null, onRest: (d) => { say.textContent = dark(d) || '螢幕可以直接按。'; } } });
      hero.style.setProperty('--glow', HT.themes[cur].glow || HT.themes[cur].swatch[1]);
      if (narrow) return;
      list.innerHTML = themeIds().map((t) => `<button data-t="${t}" ${pressed(t === cur)}>${sw(t)}<span>${HT.themes[t].name}</span><span>${ctxs.filter((c) => C[c].theme === t).map((c) => C[c].name).join('、')}</span></button>`).join(''); HC.tidy(list);
    };
    show(); later(() => { clearInterval(timer); dev && dev.destroy(); });
    const stop = () => clearInterval(timer);
    timer = setInterval(() => { const l = themeIds(); cur = l[(l.indexOf(cur) + 1) % l.length]; if (narrow) hero.querySelector('select').value = cur; show(); }, 5200);
    slot.addEventListener('pointerdown', stop);
    if (narrow) {
      const side = list.parentElement;
      hero.insertBefore(side, slot.parentElement);
      side.classList.add('a-fields');
      const theme = select('主題', themeIds().map((t) => [t, HT.themes[t].name]), cur, (t) => { stop(); cur = t; show(); });
      const state = select('狀況', STATES, scr, (s) => { stop(); scr = s; dev.door.go(s); });
      side.replaceChildren(theme, state, say);
      side.onpointerdown = stop;
      side.onfocusin = stop;
      el.querySelector('#wall .a-tabs').replaceWith(select('狀況', STATES, 'pass-qr', (s) => doors.forEach((d) => d.go(s))));
    }
    list.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { stop(); cur = b.dataset.t; show(); } };
    if (!narrow) el.querySelector('.a-hero-side .a-tabs').onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; stop(); scr = b.dataset.s; el.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', x === b)); dev.door.go(scr); };
    const wall = el.querySelector('.a-wall'), doors = [];
    lazy(wall, () => themeIds().forEach((t) => { const f = make(`<figure><div class="a-glass"><div></div></div><figcaption><a href="#/theme/${t}">${HT.themes[t].name}</a><span>看全部畫面</span></figcaption></figure>`); wall.append(f); doors.push(door(f.querySelector('.a-glass>div'), { theme: t, ctx: ctxOf(t), screen: 'pass-qr' })); }));
    if (!narrow) el.querySelector('#wall .a-tabs').onclick = (e) => { const b = e.target.closest('[data-w]'); if (!b) return; el.querySelectorAll('[data-w]').forEach((x) => x.setAttribute('aria-pressed', x === b)); doors.forEach((d, i) => setTimeout(() => d.go(b.dataset.w), i * 70)); };
    const row = el.querySelector('.a-passes');
    lazy(row, () => themeIds().forEach((t) => { const c = ctxOf(t), f = make('<div class="a-phone"><div></div></div>'); row.append(f);
      if (narrow) f.classList.remove('a-phone');
      phone(f.firstChild, narrow ? row.clientWidth / 390 : 0.72, { ctx: c, role: HT.stories[c].roles.find((r) => HC.middle(c, r.id))?.id || HT.stories[c].roles[0].id, theme: t, page: 'pass', state: 'ok' }); }));
  };

  /* ---------- 走一遍 ---------- */
  views.walk = (el, [ctx, roleId, step, brId]) => {
    if (!C[ctx]) { el.innerHTML = `<section class="a-sec"><header class="wrap-zh"><h1 class="a-h2">選一個地方，走進去</h1><p class="a-p">走進門的人和值班的人都有。選好之後，手機、門機、後台會一起動。</p></header>${placeGrid()}</section>`; return; }
    const roles = HT.stories[ctx].roles, role = roleOf(ctx, roleId), br = role.branches.find((b) => b.id === brId), path = HT.path(role, br);
    /* 走完這個身分就接下一個，再接下一個地方，所以一直按下一步能把全部走完 */
    const nr = roles[roles.indexOf(role) + 1], nc = ctxs[(ctxs.indexOf(ctx) + 1) % ctxs.length], then = nr ? [nr.name, `#/walk/${ctx}/${nr.id}/1`] : [C[nc].name, `#/walk/${nc}`];
    let i = Math.min(path.length, Math.max(1, +step || 1)) - 1, theme = themeOf(ctx), auto = 0, busy = 0;
    const url = (k, b) => `#/walk/${ctx}/${role.id}/${k + 1}${b ? '/' + b : ''}`;
    el.innerHTML = `<section class="a-walk"><div class="a-story"><header><h1>${C[ctx].name}</h1></header>
        <div class="a-roles a-tabs" style="margin:0">${roles.map((r) => `<button data-r="${r.id}" ${pressed(r === role)}>${r.name}</button>`).join('')}</div><p class="a-goal wrap-zh">${role.goal}</p><ol class="a-steps wrap-zh"></ol>
        <footer><button class="a-line" data-prev aria-label="上一步">${icon('arrow-left')}</button><button class="a-line" data-auto aria-label="自動播放">${icon('play')}</button><button class="a-btn" data-next><span>下一步</span>${icon('arrow-right')}</button></footer></div>
      <div class="a-stage"><div class="a-stage-bg" style="background-image:url('${placeImg(ctx)}')"></div><div class="a-stagebar"><span class="a-p" style="font-size:15px">畫面可以直接按；按「下一步」照左邊的步驟走</span><button class="a-chip" data-reset hidden style="text-decoration:underline;text-underline-offset:4px">回到這一步</button></div>
        <div class="a-floor"><figure class="a-actor phone"><figcaption></figcaption><div class="a-phone"><div></div></div></figure><figure class="a-actor door"><figcaption></figcaption><div></div></figure><figure class="a-actor admin"><figcaption></figcaption><div class="a-phone"><div></div></div></figure></div></div></section>`;
    const $ = (q) => el.querySelector(q), floor = $('.a-floor'), list = $('.a-steps'), acts = { phone: $('.a-actor.phone'), door: $('.a-actor.door'), admin: $('.a-actor.admin') };
    const narrow = matchMedia('(max-width:760px)');
    const header = $('.a-story>header');
    const place = select('換地方', ctxs.map((c) => [c, C[c].name]), ctx, (v) => go('#/walk/' + v));
    const person = select('身分', roles.map((r) => [r.id, r.name]), role.id, (v) => go(`#/walk/${ctx}/${v}/1`));
    header.append(place, person);
    const tabs = make('<div class="a-devices a-tabs" aria-label="查看裝置"></div>');
    floor.before(tabs);
    const buttons = {};
    const choose = (key) => {
      for (const [id, actor] of Object.entries(acts)) {
        actor.inert = id !== key;
        buttons[id].setAttribute('aria-pressed', id === key);
      }
      buttons[key].classList.remove('changed');
    };
    for (const key of Object.keys(acts)) {
      const button = make(`<button data-device="${key}"></button>`);
      button.onclick = () => choose(key);
      tabs.append(button);
      buttons[key] = button;
    }
    $('.a-stagebar').append(swatches(theme, (t) => { theme = A.theme = t; dev.door.setTheme(t); ph.set({ theme: t }); ad.set({ theme: t }); }));
    /* 走到第 k 步時，門機和手機各是什麼樣子；這一步沒寫的，就停在最近一次的樣子和時刻 */
    let record = { vars: {} };
    // 由原劇本和本次操作推算每一步，不改共用的劇本物件。
    const script = path.map(({ s }) => s);
    const resolve = (s) => {
      const a = s.admin, bill = record.vars.bills?.[a?.vars.bill || 'own'];
      // 櫃台也能讓訪客直接進眼前這扇門，後面的通行碼和進門紀錄要用同一個門號。
      const entry = record.job?.enter;
      if (ctx === 'office' && desk && entry === '02' && a?.page === 'help' && s.phone) {
        const phone = { ...s.phone, page: 'pass', state: 'ok', vars: { ...s.phone.vars, door: '01、02（門名）' } };
        if (s.phone.state === 'wrongdoor') {
          return { ...s, phone, do: `已加上 ${entry}，訪客可以用原本的通行碼`, door: { go: 'main-search', at: entry + ' 門口', vars: phone.vars } };
        }
        if (s.door?.go === 'pass-visitor') return { ...s, phone, do: `在 ${entry} 刷同一張碼，門開了`, door: { ...s.door, at: entry + ' 門口' } };
      }
      if (a?.page === 'orders' && a.state === 'refund' && bill?.s === 'back') {
        return { ...s, t: bill.at, do: `已退好 ${bill.n} 元`, why: '',
          admin: { ...a, state: 'refunded', vars: { ...a.vars, whole: bill.whole } },
          phone: s.phone && { ...s.phone, vars: { ...s.phone.vars, returned: bill } } };
      }
      if (a?.page === 'codes' && a.state === 'resend') {
        const code = record.vars.sent?.find((c) => c.reissued && c.who === a.role);
        if (code) return { ...s, do: `${code.reissued} 已補發`, why: '', admin: { ...a, state: 'active', vars: { code } } };
      }
      if (s.vars.bill === 'extend' && s.vars.until && record.more != null) {
        const { end } = HC.playing(ctx, HC.min(s.t)), until = HC.hm(end + HC.extensions[record.more][1]);
        const vars = { ...s.vars, more: record.more, until };
        return { ...s, vars, do: `已付款，同一張碼用到 ${until}`, phone: { ...s.phone, vars: { ...s.phone.vars, ...vars } } };
      }
      return s;
    };
    const last = (k, key) => path.slice(0, k + 1).reverse().find((x) => x.s[key]);
    const at = (k) => {
      const d = last(k, 'door'), p = last(k, 'phone');
      const door = d ? { ...d.s.door } : { go: 'home', vars: {} };
      const phone = p ? { ...p.s.phone, t: p.s.t } : { page: 'pass', state: 'ok', role: role.id, vars: role.vars, t: path[k].s.t };
      if (p?.s.admin?.page === 'requests' && phone.state === 'approved') phone.vars = { ...phone.vars, memberHours: true };
      const refund = record.vars.bills?.[phone.vars.bill];
      if (refund?.nocode && !phone.vars.out) {
        phone.page = 'pay';
        phone.state = 'refund';
        phone.t = refund.at;
        phone.vars = { ...phone.vars, refund, returned: refund.s === 'back' && refund };
      }
      if (record.job?.until && phone.page === 'pass' && !phone.vars.out && phone.role === 'visitor') {
        phone.vars = { ...phone.vars, until: record.job.until };
        if (phone.state === 'expired') phone.state = HC.card({ role: phone.role, vars: phone.vars, now: HC.min(path[k].s.t) });
        door.vars = { ...door.vars, until: record.job.until };
      }
      if (phone.state === 'wrongdoor') {
        const destination = record.job?.enter || p.s.admin?.job?.enter;
        if (destination) {
          phone.vars = { ...phone.vars, destination };
          door.go = 'reject-wrongdoor';
          door.vars = { ...door.vars, door: ' ' + destination + '（門名）' };
        }
      }
      const code = record.vars.sent?.find((x) => x.guest && x.who === phone.role);
      if (code && phone.page === 'pass' && !phone.vars.out) {
        const names = code.doors.map((n) => n + '（門名）').join('、');
        phone.vars = { ...phone.vars, door: names, from: HC.hm(code.a), until: HC.hm(code.b) };
        door.at = code.doors[0] + ' 門口';
        door.vars = { ...door.vars, passLine: names };
      }
      return { door, phone };
    };
    /* 值班的人拿的是後台，所以後台一直在場上；其他人拿的是手機 */
    const desk = role.id === 'desk', holder = (id) => (!desk && id === 'visitor' ? role : roles.find((r) => r.id === id) || role).name;
    let ph = null, ad = null, dev = null, want = '', seen = '';
    // 分頁只列出這一步用到的裝置，保留三個畫布的實際寬度給時間軸量測。
    const updateTabs = (s, now, visible, editing) => {
      const { phone, door } = now;
      buttons.phone.hidden = !visible;
      buttons.door.hidden = !s.door && !s.press && phone.state !== 'wrongdoor';
      buttons.admin.hidden = !desk && !s.admin;
      buttons.phone.textContent = holder(phone.role) + '的手機';
      buttons.door.textContent = '門機';
      buttons.admin.textContent = roles.find((r) => r.id === 'desk').name + '的後台';
      if (editing) {
        if (JSON.stringify(phone) !== seen) buttons.phone.classList.add('changed');
        if (door.go === 'reject-wrongdoor' && dev.door.s.door !== door.vars.door) {
          dev.door.go(door.go, door.vars);
          buttons.door.classList.add('changed');
        }
        return;
      }
      const previous = i ? at(i - 1) : {};
      const changed = (id) => JSON.stringify(now[id]) !== JSON.stringify(previous[id]);
      buttons.phone.classList.toggle('changed', !!visible && changed('phone'));
      buttons.door.classList.toggle('changed', !buttons.door.hidden && changed('door'));
      buttons.admin.classList.toggle('changed', !!s.admin);
      const reacts = s.door && (!/^(main-search|home|idle|ud-idle|exit-idle)/.test(door.go) || door.vars.lang);
      if (desk) choose('admin');
      else if (reacts || s.press || (!s.phone && s.door)) choose('door');
      else choose(visible ? 'phone' : 'admin');
    };
    const size = () => {
      if (narrow.matches) return { ps: floor.clientWidth / 390, dw: Math.max(390, floor.clientWidth) };   // 再窄的手機，門機也不縮，兩側機身裁掉一點
      const H = Math.max(200, floor.clientHeight - 76), W = floor.clientWidth - 68;
      const ps = Math.min(1, H / 862), dw = Math.min(454, H * HT.body.ratio), k = Math.min(1, W / (408 * ps + dw + 60));
      return { ps: ps * k, dw: dw * k };
    };
    const caption = () => { const d = at(i).door, x = dev && dev.door.bright != null ? dark(dev.door) : ''; acts.door.querySelector('figcaption').textContent = x || (d.at || (/^(exit|ud-exit)/.test(d.go) ? '門內' : '門口')) + '的門機'; };
    const build = () => {
      place.firstChild.data = narrow.matches ? '場所' : '換地方';
      person.hidden = !narrow.matches;
      for (const actor of Object.values(acts)) {
        actor.inert = false;
        actor.style.transform = '';
      }
      floor.style.removeProperty('--fit');
      const { ps, dw } = size(); [ph, ad, dev].forEach((x) => x && x.destroy()); seen = '';
      const mount = (f, K, o) => { const box = f.querySelector('.a-phone'); box.style.padding = 9 * ps + 'px'; box.style.borderRadius = 44 * ps + 'px'; box.innerHTML = '<div></div>'; box.firstChild.style.borderRadius = 35 * ps + 'px'; return new K(HT.fit(box.firstChild, 390, 844, ps), { ctx, role: role.id, theme, time: path[i].s.t, ...o }); };
      ph = mount(acts.phone, HT.Phone, { page: 'pass', state: 'ok' }); ad = mount(acts.admin, HT.Admin, { device: 'mobile', page: 'home', state: 'todo' });
      // 只有真人操作會走到這裡，劇本重播、換主題與縮放都不寫入。
      const remember = (app) => {
        if (app.s.page === 'bookings' && app.s.state === 'extend' && app.s.vars.more != null) record.more = app.s.vars.more;
      };
      ph.el.addEventListener('click', () => remember(ph));
      ad.el.addEventListener('click', () => {
        remember(ad);
        Object.assign(record.vars, HC.adm.kept(ad.s.vars));
        if (ad.job.took || ad.job.did || ad.s.page === 'remote') record.job = { ...ad.job };
        showPhone(path[i].s, at(i), true, true);
      });
      const box = acts.door.lastElementChild, d = at(i).door; box.innerHTML = '';
      dev = new HT.Device(box.appendChild(document.createElement('div')), { w: dw, door: { theme, ctx, screen: d.go, vars: { lang: '', ...d.vars }, live: false, time: path[i].s.t, day: path[i].s.day, onChange: (id) => { $('[data-reset]').hidden = id === want; }, onRest: () => caption() } });
      box.onpointerdown = () => { dev.door.o.live = true; stop(); };
    };
    const paint = () => {
      list.innerHTML = path.map((p, k) => { const forks = !br && k === i ? role.branches.filter((b) => b.at === p.n) : []; return `<li class="${k < i ? 'done' : ''} ${k === i ? 'on' : ''} ${p.fork ? 'fork' : ''}"><button data-i="${k}" data-n="${k + 1}"><small><b>${when(p.s)}</b>${p.s.who}</small>${say(p.s.do)}</button>${k === i && p.s.why ? `<p class="why">${p.s.why}</p>` : ''}${forks.length ? `<div class="a-ifs">${forks.map((b) => `<button data-b="${b.id}">${icon('arrow-right')}如果${b.name}</button>`).join('')}</div>` : ''}${br && k === br.at - 1 ? `<div class="a-ifs"><button data-b="">${icon('x')}改看一般情況</button></div>` : ''}</li>`; }).join('');
      HC.tidy(list);
      const on = list.querySelector('.on');
      if (narrow.matches) {
        const progress = make(`<strong>第 ${i + 1} 步／共 ${path.length} 步</strong>`);
        on.querySelector('small').prepend(progress);
        on.querySelector('button').disabled = true;
      } else if (on) list.scrollTo({ top: on.offsetTop - list.clientHeight / 3, behavior: 'smooth' });
      $('[data-prev]').disabled = i === 0; $('[data-next] span').innerHTML = i < path.length - 1 ? '下一步' : `<small>接著走</small>${then[0]}`;
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    /* 把手機移到掃碼環上，再讓門機換畫面 */
    const scan = async (goDoor) => {
      if (narrow.matches) {
        dev.ring('green');
        await wait(640);
        goDoor();
        return;
      }
      const p = acts.phone.getBoundingClientRect(), r = acts.door.querySelector('.dv-ring').getBoundingClientRect(), f = acts.phone, z = p.width / f.offsetWidth;
      f.style.transform = `translate(${(r.left + r.width / 2 - (p.left + p.width / 2)) / z}px,${(r.top + r.height / 2 - (p.top + p.height * 0.46)) / z}px) scale(.62) rotate(-3deg)`;
      await wait(640); dev.ring('green'); await wait(180); goDoor(); await wait(760); f.style.transform = ''; await wait(420);
    };
    const end = (message) => {
      stop();
      list.innerHTML = '<li class="on"><p class="why"></p><div class="a-ifs"><button data-restart>從頭走</button><button data-resume>回到照步驟走</button></div></li>';
      list.querySelector('p').textContent = message;
      record.ended = message;
      $('.a-story footer').style.display = 'none';
      if (narrow.matches) list.scrollIntoView({ behavior: 'instant' });
    };
    // 後台操作與切步共用手機更新流程，保留後台目前的頁面。
    const showPhone = (s, now, fwd, editing = false) => {
      const p = now.phone;
      const visible = s.phone || p.vars.refund?.nocode || (record.job?.until && p.role === 'visitor' && p.page === 'pass');
      acts.phone.classList.toggle('hide', !visible && (desk || !!s.admin)); acts.admin.classList.toggle('hide', !s.admin && !desk);
      acts.phone.classList.toggle('rest', !visible); acts.admin.classList.toggle('rest', !s.admin); acts.door.classList.toggle('rest', !s.door && !!(visible || s.admin));
      if (narrow.matches) {
        updateTabs(s, now, visible, editing);
      } else {
        const tall = Math.max(acts.phone.offsetHeight, acts.door.offsetHeight) + 66;
        const need = acts.phone.offsetWidth * 2 + acts.door.offsetWidth + parseFloat(getComputedStyle(floor).columnGap) * 2;
        floor.style.setProperty('--fit', Math.min(1, floor.clientHeight / tall, visible && (s.admin || desk) ? (floor.clientWidth - 68) / need : 1));
      }
      const sig = JSON.stringify(p);
      acts.phone.querySelector('figcaption').textContent = holder(p.role) + '的手機'; acts.admin.querySelector('figcaption').textContent = desk ? `${role.name}的後台` : '後台';
      if (sig !== seen || !fwd) { ph.closeSheet(); ph.go(p.page, p.state, { vars: { ...p.vars }, role: p.role, time: p.t }); seen = sig; }
    };
    const enter = async (k, fwd, scroll = true) => {
      if (record.ended) return;
      path.forEach((p, index) => { p.s = resolve(script[index]); });
      // 點左欄跳步也要檢查中途的發碼，出門則一律放行。
      const paid = last(k, 'admin')?.s.admin;
      const bill = paid?.page === 'orders' && paid.state === 'paid' && record.vars.bills?.[paid.vars.bill || 'hold'];
      if (bill && bill.s !== 'sent' && !path[k].s.press && !path[k].s.phone?.vars.out) {
        return end(bill.s === 'back' ? `已全退 ${bill.n} 元，不發碼` : '正在退，不發碼');
      }
      const my = ++busy, had = path[i].s.phone, s = path[k].s, now = at(k), d = dev.door; i = k; paint(); history.replaceState(null, '', url(i, br && br.id));
      showPhone(s, now, fwd);
      if (narrow.matches && scroll) list.scrollIntoView({ behavior: 'instant' });
      $('.a-exit')?.remove(); if (s.press) $('.a-stage').append(make('<div class="a-exit press"><i></i>門內的按鈕，按了就出去</div>'));
      const setDoor = () => {
        want = now.door.go === 'home' ? d.home : now.door.go; d.o.live = false; d.o.time = s.t; d.o.day = s.day;
        const v = { lang: '', ...now.door.vars };   // 沒寫語言就是中文，前一步換過也要換回來
        if (d.id !== want || d.s.lang !== v.lang || (s.door && s.door.at)) d.go(want, v); else { Object.assign(d.s, v); d.sync(); d.rest(0); }
        d.o.live = !!HT.screens[want].rest; $('[data-reset]').hidden = true; caption();   // 沒有人的畫面照真的時間變暗、關掉
      };
      const setAdmin = () => {
        /* 這一步沒寫後台：往前走就停在剛才的樣子，自己按過的也留著 */
        const x = last(k, 'admin'); if (!x || (!s.admin && (!desk || fwd))) return;
        const { page, state, vars } = x.s.admin; if (fwd && ad.s.page === page && ad.s.state === state && JSON.stringify(ad.s.vars) === JSON.stringify(vars)) return;
        replay(ad, path.slice(0, k + 1), record);
      };
      const show = () => {
        setDoor(); setAdmin(); ad.s.time = s.t;
        const facts = s.vars;
        if (facts.restored) ad.s.vars.restored = facts.restored;
        if (facts.bill === 'extend' && facts.until) {
          const { name, a } = HC.playing(ctx, HC.min(s.t));
          const turn = (ad.s.vars.turn || []).filter((x) => x.n !== name || x.a !== a);
          ad.set({ vars: { ...ad.s.vars, extended: facts.until, turn: [...turn, { n: name, day: 0, was: a, a, b: HC.min(facts.until) }] } });
        }
      };
      const scanning = fwd && s.door && (had || desk) && s.phone && s.phone.page === 'pass' && /^(pass-qr|pass-visitor|reject-|exit-pass)/.test(s.door.go) && !matchMedia('(prefers-reduced-motion:reduce)').matches;
      if (scanning && (!narrow.matches || !desk)) await scan(() => { if (my === busy) show(); }); else show();
    };
    const stop = () => { clearInterval(auto); auto = 0; $('[data-auto]').innerHTML = icon('play'); };
    const next = () => { if (i < path.length - 1) enter(i + 1, true); else if (auto) stop(); else go(then[1]); };
    const prev = () => { stop(); if (i) enter(i - 1, false); };
    el.onclick = (e) => {
      /* 手機、門機、後台裡的按鈕自己會換頁，不能被當成左欄的步驟；按完那顆可能已經不在畫面上，所以查按下當時的路徑 */
      const b = e.target.closest('button'); if (!b || e.composedPath().includes(floor)) return; const d = b.dataset;
      if ('restart' in d || 'resume' in d) {
        record = { vars: {} };
        $('.a-story footer').style.display = '';
        return enter('restart' in d ? 0 : i, false);
      }
      if (d.r) return go(`#/walk/${ctx}/${d.r}/1`);
      if (d.b !== undefined && b.closest('.a-ifs')) return go(d.b ? url(role.branches.find((x) => x.id === d.b).at - 1, d.b) : url(br.at - 1));
      if (d.i !== undefined) { stop(); return enter(+d.i, +d.i === i + 1); }
      if ('next' in d) { stop(); next(); } if ('prev' in d) prev();
      if ('reset' in d) enter(i, false);
      if ('auto' in d) { if (auto) stop(); else { b.innerHTML = icon('pause'); if (i === path.length - 1) enter(0, false); else next(); if (!record.ended) auto = setInterval(next, 4200); } }
    };
    const key = (e) => { if (e.target.closest('input,select')) return; if (e.key === 'ArrowRight') { stop(); next(); } if (e.key === 'ArrowLeft') prev(); };
    let rz, width = innerWidth;
    const onSize = () => {
      if (narrow.matches && width === innerWidth) return;
      width = innerWidth;
      clearTimeout(rz);
      rz = setTimeout(() => {
        const message = record.ended;
        record.ended = false;
        build();
        enter(i, false, false);
        if (message) end(message);
      }, 250);
    };
    addEventListener('keydown', key); addEventListener('resize', onSize);
    later(() => { removeEventListener('keydown', key); removeEventListener('resize', onSize); clearTimeout(rz); clearInterval(auto); busy++; [ph, ad, dev].forEach((x) => x && x.destroy()); el.onclick = null; });
    build(); enter(i, false, false);
  };

  /* ---------- 主題詳頁 ---------- */
  views.theme = (el, [id]) => {
    if (!HT.themes[id]) id = themeIds()[0];
    const narrow = innerWidth <= 760, T = HT.themes[id]; let ctx = ctxs.find((c) => C[c].theme === id) || 'home', lang = '';
    const names = { hero: '主角', material: '材質與光', type: '字', layout: '構圖', keys: '按鍵', motion: '動作', fit: '適合' };
    el.innerHTML = `<section class="a-sec" style="padding-top:34px"><div class="a-tabs" style="margin:0 0 34px">${themeIds().map((t) => `<button data-t="${t}" ${pressed(t === id)}>${HT.themes[t].name}</button>`).join('')}</div>
      <div class="a-split"><div class="a-big"></div><div class="wrap-zh"><h1 class="a-h1">${T.name}</h1><p class="a-p" style="font-size:21px;margin-top:13px">${T.about.world}</p><div class="a-tabs a-try" style="margin:26px 0 0">${STATES.map(([s, n]) => `<button data-s="${s}" ${pressed(s === 'home')}>${n}</button>`).join('')}</div><div class="a-restbox"></div>
      <dl class="a-dna">${Object.entries(names).filter(([k]) => T.about[k]).map(([k, n]) => `<div><dt>${n}</dt><dd>${T.about[k]}</dd></div>`).join('')}</dl></div></div>
      <div class="a-fam"><h3>手機上的通行碼</h3><div class="a-row a-pass"></div></div><div class="a-pickctx" style="margin-top:55px"></div><div class="a-all"></div></section>`;
    const rest = restBar(() => big.door), fields = el.querySelector('.a-pickctx');
    const mark = (k) => {
      if (narrow) {
        const pick = fields.children[1];
        pick.querySelector('select').value = k;
        pick.sync();
      }
      else el.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.s === k));
    };
    if (narrow) {
      fields.removeAttribute('style');
      fields.classList.add('a-fields');
      el.querySelector('.a-tabs').replaceWith(fields);
      el.querySelector('.a-try').remove();
      const screens = Object.entries(HT.screens).map(([k, s]) => [k, s.cn || s.name || k]);
      fields.append(select('主題', themeIds().map((t) => [t, HT.themes[t].name]), id, (v) => go('#/theme/' + v)),
        select('狀況', screens, '', (k) => big.door.go(k, { lang }, { lang: true }), true));
    }
    el.querySelector('.a-restbox').append(rest.el);
    const big = device(el.querySelector('.a-big'), { w: narrow ? Math.min(448, innerWidth - 42) : Math.min(innerWidth - 42, Math.max(340, Math.min(454, (innerHeight - 104) * HT.body.ratio))), door: { theme: id, ctx, screen: 'home', live: true, time: null, onRest: rest.sync, onChange: (k, d) => { mark(!narrow && HT.screens[k].rest ? 'home' : k); rest.sync(d); } } });
    if (!narrow) el.querySelector('.a-try').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) big.door.go(b.dataset.s); };
    if (!narrow) el.querySelector('.a-tabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) go('#/theme/' + b.dataset.t); };
    const pass = el.querySelector('.a-pass'), all = el.querySelector('.a-all');
    const card = (slot, s, scale) => {
      const d = HT.fit(slot, 342, 452, scale);
      d.style.borderRadius = '26px'; d.style.overflow = 'hidden';
      HT.mountPass(d.appendChild(document.createElement('div')), { theme: id, state: s, ctx });
    };
    const showPass = (s) => {
      const popup = make(`<dialog class="a-pass-view"><div></div><button class="a-line">關閉</button></dialog>`);
      el.append(popup);
      card(popup.firstChild, s, Math.min(1, (innerWidth - 26) / 342));
      popup.lastChild.onclick = () => popup.close();
      popup.onclose = () => popup.remove();
      popup.showModal();
    };
    const cards = () => Object.keys(HT.passStates).forEach((s) => {
      const f = make(`<figure><div></div><figcaption>${HT.passStates[s].cn}</figcaption></figure>`);
      pass.append(f);
      if (!narrow) return card(f.firstChild, s, 0.7);
      const b = make(`<button class="a-preview" aria-label="${HT.passStates[s].cn}"></button>`);
      f.firstChild.replaceWith(b);
      b.onclick = () => showPass(s);
      lazy(b, () => card(b, s, b.clientWidth / 342));
    });
    if (!narrow) lazy(pass, cards);
    const mounted = [];
    const clearDoors = () => mounted.splice(0).forEach((d) => d.destroy());
    if (narrow) later(clearDoors);
    const draw = () => {
      clearDoors();
      all.innerHTML = '';
      if (narrow) { pass.replaceChildren(); cards(); }
      for (const [f, n] of FAMS) {
        const ids = Object.keys(HT.screens).filter((k) => HT.screens[k].fam === f && (!lang || HT.words[lang].page[k]));
        if (!ids.length) continue;
        const sec = make(narrow ? `<details class="a-family"><summary>${n}（${ids.length}）</summary><div class="a-row"></div></details>` : `<div class="a-fam"><h3>${n}</h3><div class="a-row"></div></div>`);
        all.append(sec);
        const fill = () => ids.forEach((k) => {
          const name = HT.screens[k].cn || HT.screens[k].name || k;
          const g = make(`<figure><div style="width:204px;height:360px;background:#111"></div><figcaption>${name}</figcaption></figure>`);
          sec.lastChild.append(g);
          if (narrow) {
            const b = make(`<button class="a-preview" aria-label="${name}"><div inert></div></button>`);
            g.firstChild.replaceWith(b);
            b.onclick = () => {
              big.door.go(k, { lang }, { lang: true });
              big.el.querySelector('.dv-screen').scrollIntoView({ block: 'center', behavior: 'instant' });
            };
            lazy(b, () => {
              if (!b.isConnected) return;
              mounted.push(new HT.Door(b.firstChild, { theme: id, ctx, screen: k, scale: b.clientWidth / 272, vars: { lang }, live: false, time: A.time }));
            });
          } else lazy(g.firstChild, (x) => { x.style.cssText = ''; door(x, { theme: id, ctx, screen: k, scale: 0.75, vars: { lang } }); });
        });
        if (!narrow) fill();
        else {
          sec.ontoggle = () => { if (sec.open && !sec.lastChild.childElementCount) fill(); };
          sec.open = sec === all.firstChild;
        }
      }
    };
    /* 英文和日文只有客人會看到的畫面；上面那台也一起換 */
    fields.append(select(narrow ? '場所' : '全部畫面，看它在', ctxs.map((c) => [c, C[c].name]), ctx, (v) => { ctx = v; if (narrow) { big.door.o.ctx = ctx; big.door.go('home', { lang }, { lang: true }); } draw(); }),
      select('語言', [['', '中文'], ...Object.keys(HT.words).map((l) => [l, l])], '', (v) => { lang = v; big.door.go(v && !HT.words[v].page[big.door.id] ? 'main-search' : big.door.id, { lang: v }, { lang: true }); draw(); }));
    draw();
  };

  /* ---------- 手機與後台 ---------- */
  const library = (app) => (el, [page, state, ctx, role]) => {
    const pages = HT.pages[app], ph = app === 'phone', first = (p) => Object.keys(pages[p].states)[0];
    if (!pages[page]) page = Object.keys(pages)[0]; if (!(state in pages[page].states)) state = first(page);
    /* 這一頁哪些場所有；沒列就是每種都有 */
    const only = (p) => (HT.pageOnly[app][p] || '').split(' ').filter(Boolean), away = (p, c) => only(p).length > 0 && !only(p).includes(c);
    /* 這一頁是誰在用：底部選單中間那一格就是它的人，發臨時碼的是工班主管 */
    const user = (p, c) => guests(c).find((r) => (HC.middle(c, r.id) || [''])[0].split(':')[0] === p || (p === 'temp' && r.id === 'lead'));
    if (!C[ctx]) { ctx = A.ctx || 'home'; if (away(page, ctx)) ctx = only(page)[0]; } A.ctx = ctx; role = (guests(ctx).find((r) => r.id === role) || user(page, ctx) || guests(ctx).find((r) => HC.middle(ctx, r.id)) || guests(ctx)[0]).id;
    const narrow = innerWidth <= 760;
    const mobile = !ph && (A.adminMobile ?? narrow), tall = ph || mobile, url = (p, s, c, r) => `#/${app}/${p}/${s}/${c}${ph ? '/' + r : ''}`, base = { ctx, role, theme: themeOf(ctx), device: mobile ? 'mobile' : '', vars: sample(state) };
    el.innerHTML = `<section class="a-sec" style="padding-top:34px"><div class="a-lib"><nav class="a-list wrap-zh" aria-label="頁面">${[0, 1].map((x) => { const l = Object.keys(pages).filter((p) => away(p, ctx) === !!x); return (x && l.length ? '<h2>其他場所才有</h2>' : '') + l.map((p) => `<button data-p="${p}" ${pressed(p === page)}>${pages[p].cn}${x ? `<small>${C[only(p)[0]].name}</small>` : ''}</button>`).join(''); }).join('')}</nav>
      <div><header class="a-bar"></header><div class="a-show ${tall ? 'tall' : ''}"><div class="a-one"></div><div class="a-thumbs wrap-zh"></div></div></div></div></section>`;
    const bar = el.querySelector('.a-bar'), box = el.querySelector('.a-one'), thumbs = el.querySelector('.a-thumbs');
    const choose = (p) => {
      const c = away(p, ctx) ? only(p)[0] : ctx;
      go(url(p, first(p), c, (user(p, c) || { id: c === ctx ? role : '' }).id));
    };
    const change = (s) => {
      one.closeSheet();
      one.go(page, s, { vars: sample(s) });
      history.replaceState(null, '', url(page, s, ctx, role));
    };
    if (narrow) {
      el.querySelector('.a-list').remove();
      bar.classList.add('a-fields');
      const pick = select('頁面', Object.entries(pages).map(([p, v]) => [p, v.cn]), page, choose);
      const menu = pick.querySelector('select'), other = make('<optgroup label="其他場所才有"></optgroup>');
      for (const option of [...menu.options]) {
        if (!away(option.value, ctx)) continue;
        option.textContent += '（' + C[only(option.value)[0]].name + '）';
        other.append(option);
      }
      if (other.children.length) menu.append(other);
      bar.append(pick, select('狀態', Object.entries(pages[page].states), state, change, true));
      if (!tall) bar.after(make('<p class="a-p a-hint">電腦版比較寬，左右滑著看</p>'));
    }
    bar.append(select('場所', ctxs.map((c) => [c, C[c].name]), ctx, (v) => { const p = away(page, v) ? Object.keys(pages)[0] : page; go(url(p, p === page ? state : first(p), v, '')); }));
    if (ph) bar.append(select('誰在用', guests(ctx).map((r) => [r.id, r.name]), role, (v) => go(url(page, state, ctx, v))));
    else bar.append(select('用什麼看', [['', '電腦'], ['1', '手機']], mobile ? '1' : '', (v) => { A.adminMobile = !!v; route(); }));
    if (ph) bar.append(swatches(themeOf(ctx), (t) => {
      A.theme = t;
      if (narrow) base.theme = t;
      one.set({ theme: t });
      if (narrow) previews.forEach((p) => p.set({ theme: t }));
    }));
    let one;
    /* 手機加外框是 408 寬，窄螢幕放不下就連外框一起縮 */
    if (narrow) {
      box.classList.toggle('a-pan', !tall);
      const frame = box.appendChild(document.createElement('div'));
      one = (ph ? phone : admin)(frame, tall ? box.clientWidth / 390 : 0.62, { ...base, page, state });
    }
    else if (tall) { const f = make('<div class="a-phone"><div></div></div>'), s = Math.min(1, el.querySelector('.a-show').clientWidth / 408); box.append(f); f.style.padding = 9 * s + 'px'; f.style.borderRadius = 44 * s + 'px'; f.firstChild.style.borderRadius = 35 * s + 'px'; one = (ph ? phone : admin)(f.firstChild, s, { ...base, page, state }); }
    else { const f = make('<div class="a-desk"><div></div></div>'), s = Math.min(1, box.clientWidth / 1440); box.append(f); f.style.width = 1440 * s + 'px'; one = admin(f.firstChild, s, { ...base, page, state }); }
    /* 這一頁的每個狀態都擺出來，點一下就換 */
    const small = narrow ? (thumbs.clientWidth - 13) / 2 / (tall ? 390 : 1440) : tall ? 0.36 : 0.19;
    const previews = [];
    const drawThumbs = () => {
      previews.splice(0).forEach((p) => p.destroy());
      thumbs.replaceChildren();
      Object.entries(pages[page].states).forEach(([s, n]) => {
        const f = make(`<button class="a-thumb" data-s="${s}" ${pressed(s === state)}><span></span>${n}</button>`), m = f.firstChild;
        m.style.cssText = `width:${(tall ? 390 : 1440) * small}px;height:${(tall ? 844 : 900) * small}px`;
        thumbs.append(f);
        lazy(m, () => {
          if (!m.isConnected) return;
          const p = (ph ? phone : admin)(m, small, { ...base, page, state: s, vars: sample(s) });
          p.el.setAttribute('inert', '');
          previews.push(p);
        });
      });
    };
    drawThumbs();
    one.o.onChange = (s) => {
      if (narrow) {
        const [p, st] = bar.querySelectorAll('select');
        if (pages[s.page] && p.value !== s.page) {
          p.value = s.page;
          st.replaceChildren(...Object.entries(pages[s.page].states).map(([k, n]) => new Option(n, k)));
          page = s.page;
          drawThumbs();
        }
        st.value = s.state || st.options[0].value;
        st.parentElement.sync();
      }
      el.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', s.page === page && x.dataset.s === s.state)); el.querySelectorAll('[data-p]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.p === s.page)); };
    if (!narrow) el.querySelector('.a-list').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) choose(b.dataset.p); };
    thumbs.onclick = (e) => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      change(b.dataset.s);
      if (narrow) { box.scrollLeft = 0; box.scrollIntoView({ behavior: 'instant' }); }
    };
  };
  views.phone = library('phone'); views.admin = library('admin');

  /* ---------- 流程圖 ---------- */
  views.flow = (el, [ctx, roleId]) => {
    if (!C[ctx]) ctx = 'home'; const role = roleOf(ctx, roleId), theme = themeOf(ctx);
    el.innerHTML = `<section class="a-sec" style="padding-top:34px"><div class="a-tabs a-c" style="margin:0 0 21px">${ctxs.map((c) => `<button data-c="${c}" ${pressed(c === ctx)}>${C[c].name}</button>`).join('')}</div>
      <header class="wrap-zh" style="margin-bottom:21px"><h1 class="a-h2">${role.name}：${role.goal}</h1><div class="a-tabs a-r">${HT.stories[ctx].roles.map((r) => `<button data-r="${r.id}" ${pressed(r === role)}>${r.name}</button>`).join('')}</div></header><p class="a-p wrap-zh" style="margin-bottom:26px">${HT.stories[ctx].lead}　點任何一張小圖，就從那一步開始走。</p><div class="a-flow"></div></section>`;
    const box = el.querySelector('.a-flow'), narrow = innerWidth <= 760;
    if (narrow) {
      const fields = make('<div class="a-fields"></div>');
      fields.append(select('場所', ctxs.map((c) => [c, C[c].name]), ctx, (c) => go('#/flow/' + c)),
        select('身分', HT.stories[ctx].roles.map((r) => [r.id, r.name]), role.id, (r) => go(`#/flow/${ctx}/${r}`)));
      el.querySelector('.a-c').replaceWith(fields);
      el.querySelector('.a-r').remove();
    }
    /* path：到第 i 格為止的整條路；from：第一格是第幾步 */
    const lanes = (steps, link, from, path) => {
      const g = make('<div class="a-lanes"></div>'), rows = [['act', '做什麼'], ['phone', '手機'], ['door', '門機'], ['admin', '後台']].filter(([k]) => k === 'act' || steps.some((s) => s[k]));
      if (narrow) g.className = 'a-flow-steps';
      for (const [k, n] of rows) {
        const r = narrow ? null : g.appendChild(make(`<div class="a-lane"><b>${n}</b></div>`));
        let last = '';
        steps.forEach((s, i) => {
          const c = r?.appendChild(make(`<div class="a-cell ${k === 'act' ? 'act wrap-zh' : k}"></div>`));
          if (narrow && k === 'act') {
            const step = make(`<article class="a-step wrap-zh"><header>第 ${from + i} 步　${when(s)}　${s.who}</header><h3>${say(s.do)}</h3><div></div></article>`);
            g.append(step);
            return;
          }
          if (k === 'act') { c.innerHTML = `<i>${from + i}</i><br><small>${when(s)}　${s.who}</small>${say(s.do)}`; return; }
          const x = s[k]; if (!x) { last = ''; return; } const sig = JSON.stringify([x.go || x.page, x.state, x.role, x.at, x.vars]); if (sig === last) { if (c) c.innerHTML = '<span class="a-same">畫面不變</span>'; return; } last = sig;
          const m = make('<div class="a-mini"></div>');
          if (narrow) {
            const a = make(`<a href="${link(i)}">${n}</a>`);
            g.children[i].lastChild.append(a);
            a.append(m); m.inert = true;
            m.style.aspectRatio = k === 'door' ? '272 / 480' : '390 / 844';
          } else {
            c.append(m); m.onclick = () => go(link(i));
            m.style.cssText = k === 'door' ? 'width:109px;height:192px' : 'width:109px;height:236px';
          }
          lazy(m, () => {
            const width = narrow ? m.clientWidth : 0;
            m.style.cssText = '';
            if (k === 'door') {
              door(m, { theme, ctx, screen: x.go, vars: x.vars, time: s.t, day: s.day, scale: narrow ? width / 272 : 0.4 }).box.style.pointerEvents = 'none';
              return;
            }
            const o = { ctx, role: x.role, theme, time: s.t, page: x.page, state: x.state, vars: x.vars || {}, device: k === 'admin' ? 'mobile' : '' };
            const a = (k === 'phone' ? phone : admin)(m, narrow ? width / 390 : 0.28, o);
            a.el.style.pointerEvents = 'none';
            if (k === 'admin') replay(a, path.slice(0, from + i));
          });
        });
      }
      return g;
    };
    box.append(lanes(role.steps, (i) => `#/walk/${ctx}/${role.id}/${i + 1}`, 1, HT.path(role)));
    role.branches.forEach((b) => {
      const title = `第 ${b.at} 步，如果${b.name}`;
      const d = make(narrow ? `<details class="a-family"><summary>${title}</summary></details>` : `<div class="a-branch"><h4 class="wrap-zh">${title}</h4></div>`);
      const fill = () => {
        d.append(lanes(b.steps, (i) => `#/walk/${ctx}/${role.id}/${b.at + i}/${b.id}`, b.at, HT.path(role, b)));
        d.append(make(`<p class="a-p" style="font-size:15px">${b.back ? `接著回到第 ${b.back} 步` : '這樣就走完了'}</p>`));
      };
      if (narrow) d.ontoggle = () => { if (d.open && d.childElementCount === 1) fill(); };
      else fill();
      box.append(d);
    });
    if (narrow) return;
    el.querySelector('.a-c').onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) go('#/flow/' + b.dataset.c); };
    el.querySelector('.a-r').onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) go(`#/flow/${ctx}/${b.dataset.r}`); };
  };

  /* ---------- 規則與待確認 ---------- */
  views.notes = (el) => {
    const cell = (r) => `<div><b>${r.t}</b><p>${r.d}</p></div>`, who = [...new Set(HT.unsure.map((r) => r.who))];
    el.innerHTML = `<section class="a-sec" style="padding-top:55px"><header class="wrap-zh"><h1 class="a-h2">還要確認的事</h1><p class="a-p">每一條都寫了要確認什麼，還有確認以前畫面先怎麼做。</p></header>${who.map((w) => `<h3 class="a-kind">${w}</h3><div class="a-rules wrap-zh">${HT.unsure.filter((r) => r.who === w).map(cell).join('')}</div>`).join('')}</section>
      <section class="a-sec"><header class="wrap-zh"><h2 class="a-h2">不能變的規則</h2><p class="a-p">不管放在哪裡、用哪一套主題都一樣。</p></header><div class="a-rules wrap-zh">${HT.rules.map(cell).join('')}</div></section>
      <section class="a-sec"><header class="wrap-zh"><h2 class="a-h2">哪個地方用哪套</h2><p class="a-p">這是預設，後台可以替每一扇門換。</p></header><div class="a-rules wrap-zh">${ctxs.map((c) => `<div><b>${C[c].name}</b><p>${HT.themes[C[c].theme].name}。${C[c].exit === 'gate' ? '門內也有門機，出門刷同一張碼。' : '門內是按鈕，按了就出去。'}</p></div>`).join('')}</div></section>
      <section class="a-sec"><header class="wrap-zh"><h2 class="a-h2">這次的設計決定</h2></header><div class="a-rules wrap-zh">${HT.decisions.map(cell).join('')}</div></section>`;
  };

  function route() {
    A.clean.splice(0).forEach((f) => { try { f(); } catch (e) { console.error(e); } });
    const [, v = 'home', ...rest] = decodeURIComponent(location.hash).split('/'), name = views[v] ? v : 'home';
    main.onclick = null; main.innerHTML = ''; const box = main.appendChild(document.createElement('div'));
    document.querySelectorAll('.a-top nav a').forEach((a) => { const on = a.getAttribute('href').split('/')[1] === name, nav = a.parentNode; a.classList.toggle('on', on); if (on) nav.scrollLeft = a.offsetLeft - nav.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2; });   // 手機寬度時，選到的那一項要看得到
    const menu = document.querySelector('.a-menu');
    document.querySelector('.a-current').textContent = document.querySelector('.a-top nav .on')?.textContent || '首頁';
    const open = (yes) => { menu.setAttribute('aria-expanded', yes); menu.textContent = yes ? '關閉' : '選單'; }, close = () => open(false);
    const outside = (e) => {
      if (menu.contains(e.target) || menu.getAttribute('aria-expanded') !== 'true') return;
      // 點到壓暗的地方只關選單，不要按到底下的東西
      if (!e.target.closest('#a-nav')) { e.preventDefault(); e.stopPropagation(); }
      close();
    };
    const escape = (e) => {
      if (e.key !== 'Escape' || menu.getAttribute('aria-expanded') !== 'true') return;
      close();
      menu.focus();
    };
    menu.onclick = () => open(menu.getAttribute('aria-expanded') !== 'true');
    document.addEventListener('click', outside, true);
    document.addEventListener('keydown', escape);
    later(() => {
      close();
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', escape);
    });
    views[name](box, rest); box.querySelectorAll('.wrap-zh').forEach(HC.tidy); scrollTo(0, 0); document.body.dataset.ready = 1;
  }
  A.route = route;
  addEventListener('hashchange', route);
  A.start = () => {
    /* 某套主題從 HT.themeOrder 拿掉後，原本預設用它的場所改用還在的 */
    const left = themeIds(); ctxs.forEach((c, i) => { if (!left.includes(C[c].theme)) C[c].theme = left[i % left.length]; });
    document.fonts.ready.then(route);
  };
})();
