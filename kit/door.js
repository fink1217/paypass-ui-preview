/*
 * 門機共用核心：畫面清單、文案、狀態機、掛載。
 * 主題用 HT.theme({...}) 註冊，只負責「長相」；這裡不提供任何版面。
 */
(function () {
  const HT = (window.HT = window.HT || {});
  HT.themes = HT.themes || {};
  HT.theme = (t) => { HT.themes[t.id] = t; return t; };

  /* ───────── 沒有人的時候螢幕多亮 ─────────
   * 亮度 0–100，秒數從最後一次動作算起：dimAt 秒後變暗、offAt 秒後整片關掉。
   * levels 是設定頁能選的亮度，每格 15，平常的 70 就是正中間那格。
   * 數字只寫在這裡；門機、主題頁的時間軸、說明文字都讀它。 */
  HT.idle = { on: 70, dim: 15, dimAt: 20, offAt: 60, levels: [40, 55, 70, 85, 100] };
  HT.brightAt = (sec) => (sec >= HT.idle.offAt ? 0 : sec >= HT.idle.dimAt ? HT.idle.dim : HT.idle.on);

  /* ───────── 畫面清單：fam 是版面家族，cn 是給人看的名字，rest＝沒有人時會變暗、關掉 ───────── */
  HT.screens = {
    'idle': { fam: 'idle', cn: '待機', rest: true },
    'idle-offline': { fam: 'idle', cn: '待機・沒有網路' },
    'idle-hotel': { fam: 'idle', cn: '待機・可換語言', rest: true },
    'lang': { fam: 'menu', cn: '選語言' },
    'main-search': { fam: 'main', cn: '有人來了' },
    'main-aligned': { fam: 'main', cn: '正在辨識' },
    'main-unrec': { fam: 'main', cn: '沒認出來' },
    'main-offline': { fam: 'main', cn: '沒有網路時有人來' },
    'scanning': { fam: 'wait', cn: '讀取通行碼' },
    'pass-face': { fam: 'pass', cn: '刷臉進門' },
    'pass-qr': { fam: 'pass', cn: '刷碼進門' },
    'pass-visitor': { fam: 'pass', cn: '訪客進門' },
    'exit-idle': { fam: 'idle', cn: '出口待機', rest: true },
    'exit-pass': { fam: 'pass', cn: '出門' },
    'exit-overtime': { fam: 'pass', cn: '出門・超過時間' },
    'reject-qr': { fam: 'reject', cn: '通行碼過期' },
    'reject-used': { fam: 'reject', cn: '通行碼用過了' },
    'reject-revoked': { fam: 'reject', cn: '通行碼已停用' },
    'reject-wrongdoor': { fam: 'reject', cn: '走錯門' },
    'reject-unknown': { fam: 'reject', cn: '讀不到這張碼' },
    'reject-time': { fam: 'reject', cn: '還沒到時間' },
    'reject-late': { fam: 'reject', cn: '時間已經過了' },
    'reject-face': { fam: 'reject', cn: '這扇門還沒開通' },
    'reject-gen': { fam: 'reject', cn: '其他原因' },
    'help': { fam: 'menu', cn: '需要協助' },
    'visitor': { fam: 'menu', cn: '沒有通行碼怎麼辦' },
    'pin': { fam: 'keypad', cn: '輸入密碼' },
    'pin-error': { fam: 'keypad', cn: '密碼不對' },
    'pin-unit': { fam: 'keypad', cn: '先輸入戶號' },
    'pin-cooldown': { fam: 'cool', cn: '密碼先暫停' },
    'lk-locked': { fam: 'cool', cn: '輸錯太多次' },
    'bell-room': { fam: 'keypad', cn: '按門鈴選戶' },
    'bell-sent': { fam: 'status', cn: '門鈴響了' },
    'call-sent': { fam: 'status', cn: '正在通知' },
    'call-accepted': { fam: 'status', cn: '有人收到了' },
    'call-noanswer': { fam: 'status', cn: '還沒有人接' },
    'call-unknown': { fam: 'status', cn: '不確定有沒有送到' },
    'reg-scan': { fam: 'reg', cn: '登記臉部・掃碼' },
    'reg-choice': { fam: 'reg', cn: '要不要登記臉部' },
    'reg-capture': { fam: 'reg', cn: '登記臉部中' },
    'reg-pass': { fam: 'pass', cn: '臉部登記好了' },
    'lk-wait': { fam: 'wait', cn: '正在開門' },
    'lk-down': { fam: 'status', cn: '門沒有打開' },
    'ud-idle': { fam: 'closed', cn: '暫停使用' },
    'ud-exit-idle': { fam: 'closed', cn: '出口暫停使用' },
    'ud-idle-hotel': { fam: 'closed', cn: '暫停使用・可換語言' },
    'ud-na': { fam: 'closed', cn: '還沒開放' },
    'admin-verify': { fam: 'keypad', cn: '管理員密碼' },
    'admin-settings': { fam: 'menu', cn: '設定' },
    'brightness': { fam: 'slider', cn: '螢幕亮度' },
    'usb_pick_t': { fam: 'menu', cn: '安裝：選單位' },
    'usb_pick_s': { fam: 'menu', cn: '安裝：選場所' },
    'usb_confirm': { fam: 'menu', cn: '安裝：確認' },
    'usb_wait': { fam: 'wait', cn: '安裝：套用中' },
    'usb_done': { fam: 'status', cn: '安裝：完成' },
    'usb_fail': { fam: 'status', cn: '安裝：沒有完成' }
  };
  /** 舊版有、這次併掉的畫面，以及併到哪裡 */
  HT.merged = {
    'bell-ring': '門鈴鍵直接放在主畫面，按一下就響，不再多一頁',
    'other': '戶號併進門鈴與密碼；登記臉部從 LINE 開始；設定改成角落圖示'
  };
  /** 使用者最常看到的八個畫面，做方向比較時用 */
  HT.keyScreens = ['idle', 'main-search', 'pass-face', 'pass-qr', 'reject-time', 'help', 'pin', 'call-sent'];

  /* ───────── 文案：一個畫面一份資料，主題照自己的版面擺 ───────── */
  const label = (act, x) => ({
    bell: '按門鈴', help: '需要協助', pin: '輸入密碼', call: '呼叫' + x.helper,
    visitor: x.walkIn ? '還沒有通行碼' : '我是訪客'
  })[act];
  const icon = { bell: 'bell', help: 'question', pin: 'password', call: 'phone-call', visitor: 'user' };
  const act = (a, x, kind) => ({ act: a, label: label(a, x), icon: icon[a], kind: kind || 'secondary' });
  const fill = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

  /** 設定頁「網路」會出現的三種字：連著、按下去重新檢查、連不上 */
  const NET = ['已連線', '檢查中', '沒有網路'];
  /** 換成別的語言：標題與說明整份換，按鈕照中文字查；字句在 words.js，沒有寫的就維持中文 */
  HT.words = HT.words || {};
  const translate = (c, id, w, x, s) => {
    const p = { ...w.page[id], ...(x.walkIn && w.open[id]), ...(w.at[x.id] && w.at[x.id][id]) }, who = w.who[x.helper];
    const names = { who, Who: who[0].toUpperCase() + who.slice(1), ask: w.ask[x.helper], giver: w.ask[x.giver || x.helper] };
    /* @passLine、@expiredDo 是跟著場所走的那一句 */
    const say = (t) => (t[0] === '@' ? w.line[s[t.slice(1)]] || w.line[x[t.slice(1)]] : t).replace(/\{(who|Who|ask|giver)\}/g, (_, k) => names[k]);
    for (const k in p) c[k] = Array.isArray(p[k]) ? p[k].map(say) : say(p[k]);
    c.title = c.lines.join(w.gap);
    [...(c.actions || []), ...(c.items || [])].forEach((b) => { b.label = w.label[b.label] || b.label; });
  };

  /**
   * 取得一個畫面要顯示的全部資料。
   * @param {string} id 畫面代號  @param {object} x 情境  @param {object} s 目前狀態值
   */
  HT.copy = function (id, x, s) {
    if (id === 'lang') s = { ...s, lang: 'English' };
    const T = (lines, sub, more) => ({ title: [].concat(lines).join(''), lines: [].concat(lines), sub: fill(sub, s), ...(more || {}) });
    const back = { act: 'back', label: '返回', kind: 'back' };
    const giver = '請聯絡' + (x.giver || x.helper);
    const mains = x.main.map((a, i) => act(a, x, i ? 'secondary' : 'primary'));
    const callBtn = act('call', x, 'primary');
    const again = { act: 'retry', label: '再試一次', kind: 'primary' };
    const room = x.id === 'home' ? '戶' : '間';
    const langs = x.langs || ['中文', 'English', '日本語'];
    /* 主畫面的語言入口：只列另外兩種，點了就換；沒有外語的場所沒有 */
    const main = { actions: mains, gear: true, tongues: x.langs && langs.filter((l) => l !== (s.lang || langs[0])).map((l) => ({ label: l, tag: HT.words[l] ? HT.words[l].tag : 'zh-Hant' })) };
    const table = {
      'idle': () => T('', ''),
      'idle-offline': () => T('', '', { note: '沒有網路，通行碼照常可用' }),
      'idle-hotel': () => T('', '', { langs }),
      'exit-idle': () => T(['出門請刷', '同一張碼'], '沒有碼，也能直接開門出去'),
      'main-search': () => T(['請刷', '通行碼'], '對準下方', main),
      'main-aligned': () => T('正在辨識', '也可以直接刷通行碼', main),
      'main-unrec': () => T('沒認出來', '請刷通行碼，或拿下口罩再試', { note: '對準下方', ...main }),
      'main-offline': () => T(['請刷', '通行碼'], '沒有網路，刷臉先暫停', { note: '對準下方', ...main }),
      'scanning': () => T('讀取中', '手機先別移開'),
      'pass-face': () => T('請進', s.passLine || x.passLine, { name: s.name }),
      'pass-qr': () => T('請進', s.passLine || x.passLine, { name: s.name }),
      'pass-visitor': () => T('請進', '{until} 前有效', { name: '訪客', note: s.name + '邀請' }),
      'exit-pass': () => T(x.byeTitle, x.byeLine || '{time} 已記錄離開', { name: s.name }),
      'exit-overtime': () => T(x.byeTitle, '超過使用時間，費用請看 LINE', { name: s.name }),
      'reg-pass': () => T('登記好了', '下次看鏡頭就能進門', { name: s.name }),
      'reject-qr': () => T(['通行碼', '過期了'], x.expiredDo, { actions: [callBtn] }),
      'reject-used': () => T(['這張碼', '用過了'], x.walkIn ? '請打開 LINE 看最新的碼' : giver, { actions: [callBtn] }),
      'reject-revoked': () => T(['通行碼', '已停用'], '請聯絡' + x.helper, { actions: [callBtn] }),
      'reject-wrongdoor': () => T(['不是', '這扇門'], '請走' + s.door, { actions: [callBtn] }),
      'reject-unknown': () => T(['讀不到', '這張碼'], '請重新打開通行碼，再試一次', { actions: [callBtn] }),
      'reject-time': () => T(['還沒', '到時間'], '{from} 起可以進門', { big: s.from, actions: [callBtn] }),
      'reject-late': () => T(['時間', '已經過了'], x.walkIn ? '請打開 LINE 重新預約' : giver, { actions: [callBtn] }),
      'reject-face': () => T(['這扇門', '還沒開通'], '請聯絡' + x.helper, { actions: [callBtn] }),
      'reject-gen': () => T(['現在', '不能進門'], s.reason || '還有費用沒付，請打開 LINE', { actions: [callBtn] }),
      'lang': () => T('Language', '', { items: langs.map((l) => ({ act: 'lang', label: l })), actions: [back] }),
      'help': () => T('需要協助', '', { items: x.menu.map((a) => act(a, x)), actions: [back] }),
      'visitor': () => T(label('visitor', x), '', {
        steps: x.walkIn
          ? ['用 LINE 掃門旁邊的 QR', '登記或付款後，通行碼會傳到 LINE', '把通行碼對準下方']
          : ['請邀請你的人用 LINE 傳通行碼給你', '收到後，把通行碼對準下方'],
        actions: [callBtn, back]
      }),
      'pin': () => T('輸入密碼', '', { max: 8, min: 4, dots: 8, ok: '確定', clear: '清除', actions: [back] }),
      'pin-error': () => T('密碼不對', '請再輸入一次', { max: 8, min: 4, dots: 8, ok: '確定', clear: '清除', actions: [back] }),
      'pin-unit': () => T('先輸入' + (room === '戶' ? '戶號' : '房號'), '', { max: 6, min: 1, show: true, ok: '下一步', clear: '清除', actions: [back] }),
      'bell-room': () => T('要找哪一' + room + '？', '', { max: 6, min: 1, show: true, ok: '按門鈴', clear: '清除', actions: [back] }),
      'admin-verify': () => T('管理員密碼', '', { max: 8, min: 4, dots: 8, ok: '確定', clear: '清除', actions: [back] }),
      'pin-cooldown': () => T(['密碼', '先暫停'], '刷臉和通行碼，照常可以用', { big: '0:45', unit: '後可以再輸入', actions: [back] }),
      'lk-locked': () => T(['輸錯', '太多次'], '請改用通行碼，或聯絡' + x.helper, { big: '1:00', unit: '後可以再輸入', actions: [callBtn] }),
      'bell-sent': () => T('門鈴響了', '請在門口等一下', { tone: 'wait', actions: [{ act: 'back', label: '取消', kind: 'back' }] }),
      'call-sent': () => T(['正在通知', x.helper], '請在門口等一下', { tone: 'wait', actions: [{ act: 'back', label: '取消', kind: 'back' }] }),
      'call-accepted': () => T([x.helper, '收到了'], '正在處理，請等一下', { tone: 'good', actions: [{ act: 'home', label: '知道了', kind: 'back' }] }),
      'call-noanswer': () => T(['還沒有', '人接'], '可以打（值班電話）', { tone: 'warn', actions: [{ act: 'call', label: '再通知一次', kind: 'primary' }, back] }),
      'call-unknown': () => T(['還不確定', '有沒有送到'], '請等一下，先不要重按', { tone: 'warn', actions: [back] }),
      'reg-scan': () => T('登記臉部', '把 LINE 裡的登記碼對準下方', { actions: [back] }),
      'reg-choice': () => T(['要登記', '臉部嗎？'], '不登記，也能用通行碼進門', { note: '{left} 秒後自動略過', left: 20, actions: [{ act: 'reg', label: '登記', kind: 'primary' }, { act: 'skip', label: '先不要', kind: 'secondary' }] }),
      'reg-capture': () => T(['請看', '上方鏡頭'], '正在登記', { pct: s.pct ?? 60, actions: [{ act: 'cancel', label: '取消', kind: 'back' }] }),
      'lk-wait': () => T('正在開門', '請等一下'),
      'lk-down': () => T(['門沒有', '打開'], '請再試一次', { tone: 'warn', actions: [again, act('call', x, 'secondary')] }),
      'ud-idle': () => T('暫停使用', '請聯絡' + x.helper),
      'ud-exit-idle': () => T('暫停使用', '可以直接開門出去'),
      'ud-idle-hotel': () => T('暫停使用', '請聯絡' + x.helper, { langs }),
      'ud-na': () => T('還沒開放', '請改用其他方式', { actions: [back] }),
      'admin-settings': () => T('設定', '', { items: [{ act: 'bl', label: '螢幕亮度', icon: 'sun', value: (s.bl ?? HT.idle.on) + '%' }, { act: 'net', label: '網路', icon: 'wifi-high', value: s.net || NET[s.offline ? 2 : 0] }], actions: [{ act: 'home', label: '離開', kind: 'back' }] }),
      'brightness': () => T('螢幕亮度', '', { value: s.bl ?? HT.idle.on, levels: HT.idle.levels, actions: [{ act: 'save', label: '儲存', kind: 'primary' }, back] }),
      'usb_pick_t': () => T('選單位', '', { items: [1, 2, 3].map((n) => ({ act: 'usb-t', label: '（單位）' })), actions: [{ act: 'home', label: '取消', kind: 'back' }] }),
      'usb_pick_s': () => T('選場所', '', { items: [1, 2, 3].map((n) => ({ act: 'usb-s', label: '（場所）' })), actions: [back] }),
      'usb_confirm': () => T(['套用', '這個設定？'], '', { rows: [['單位', '（單位）'], ['場所', '（場所）']], actions: [{ act: 'usb-ok', label: '套用', kind: 'primary' }, back] }),
      'usb_wait': () => T(['正在', '連線後台'], '請等一下'),
      'usb_done': () => T('設定完成', '這扇門可以用了', { tone: 'good', actions: [{ act: 'home', label: '完成', kind: 'primary' }] }),
      'usb_fail': () => T(['設定', '沒有完成'], '請再試一次', { tone: 'warn', actions: [{ act: 'usb-retry', label: '再試一次', kind: 'primary' }, { act: 'home', label: '離開', kind: 'back' }] })
    };
    const c = table[id](), w = HT.words[s.lang];
    if (w && w.page[id]) translate(c, id, w, x, s);
    for (const k of ['sub', 'note']) if (c[k]) c[k] = fill(c[k], { ...s, left: s.left ?? c.left });
    return c;
  };

  /* ───────── 狀態機：畫面停多久、下一步去哪 ───────── */
  /** 幾毫秒後自動去哪裡；home 代表回待機 */
  HT.timeouts = {
    'main-unrec': [9000, 'main-search'], 'pass-face': [5000, 'home'], 'pass-qr': [5000, 'home'], 'pass-visitor': [5000, 'home'],
    'reg-pass': [4000, 'home'], 'exit-pass': [5000, 'home'], 'exit-overtime': [5000, 'home'], 'lk-down': [15000, 'home'],
    'help': [30000, 'home'], 'lang': [15000, 'main-search'], 'visitor': [30000, 'home'], 'pin': [20000, 'home'], 'pin-error': [20000, 'home'], 'pin-unit': [20000, 'home'],
    'bell-room': [20000, 'home'], 'admin-verify': [20000, 'home'], 'bell-sent': [30000, 'home'], 'call-sent': [60000, 'call-noanswer'],
    'call-noanswer': [60000, 'home'], 'call-unknown': [60000, 'home'], 'call-accepted': [60000, 'home'], 'reg-choice': [20000, 'home'],
    'reg-capture': [30000, 'home'], 'pin-cooldown': [45000, 'home'], 'lk-locked': [60000, 'home'], 'ud-na': [30000, 'home'],
    'admin-settings': [60000, 'home'], 'brightness': [60000, 'home'], 'usb_done': [20000, 'home']
  };
  Object.keys(HT.screens).filter((k) => HT.screens[k].fam === 'reject').forEach((k) => { HT.timeouts[k] = [8000, 'home']; });

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  HT.esc = esc;

  /** 一台門機。el 會被放進 272×480 的舞台；scale 只做向量縮放，不放大像素。layer：art 只畫圖不畫字、text 只畫字不畫圖（見 layers.js） */
  HT.Door = class {
    constructor(el, o) {
      this.el = el;
      this.o = { theme: 'lantern', ctx: 'home', screen: 'home', scale: 1, live: true, exit: false, ...o };
      this.s = { name: '（姓名）', door: '（門名）', until: '18:00', from: '17:00', member: '1/31', digits: '', wrong: 0, bl: HT.idle.on, offline: false, ...(o && o.vars) };
      this.trail = [];
      el.classList.add('ht-door');
      el.style.cssText += `;position:relative;overflow:hidden;width:${272 * this.o.scale}px;height:${480 * this.o.scale}px`;
      this.box = document.createElement('div');
      this.box.style.cssText = `position:absolute;left:0;top:0;width:272px;height:480px;transform-origin:0 0;transform:scale(${this.o.scale})`;
      el.appendChild(this.box);
      /* 亮度是疊在最上面的一層黑，不碰主題的樣式；全黑時它接住第一下，只喚醒、不會按到底下的按鈕 */
      this.shade = document.createElement('div'); this.shade.className = 'ht-shade';
      this.shade.addEventListener('click', () => (this.s.lang ? this.go(this.id) : this.rest(0)));
      el.appendChild(this.shade);
      this.bind();
      this.clock = setInterval(() => this.tick(), 1000);
      this.go(this.o.screen, {}, { first: true });
    }
    get ctx() { return HT.contexts[this.o.ctx]; }
    get home() {
      if (this.o.closed) return this.o.exit ? 'ud-exit-idle' : this.ctx.langs ? 'ud-idle-hotel' : 'ud-idle';
      if (this.o.exit) return 'exit-idle';
      return this.s.offline ? 'idle-offline' : this.ctx.langs ? 'idle-hotel' : 'idle';
    }
    /** 現在時間；o.time 有給就固定，畫圖冊與走流程時用；o.day 是十二月的哪一天 */
    time() {
      const d = this.o.time ? new Date(2026, 11, this.o.day || 25, ...this.o.time.split(':').map(Number)) : new Date();
      const p = (n) => String(n).padStart(2, '0');
      return { hh: p(d.getHours()), mm: p(d.getMinutes()), time: p(d.getHours()) + ':' + p(d.getMinutes()), month: d.getMonth() + 1, day: d.getDate(), date: d.getMonth() + 1 + '/' + d.getDate(), weekday: '週' + '日一二三四五六'[d.getDay()], hour: d.getHours(), min: d.getMinutes() };
    }
    view(id) {
      const t = this.time(), s = id === 'lang' ? { ...this.s, lang: 'English' } : this.s;
      return { id, fam: HT.screens[id].fam, ctx: this.ctx, t, s, c: HT.copy(id, this.ctx, { ...s, time: t.time }), px: this.o.scale * (window.devicePixelRatio || 1), cam: () => HT.camHTML(this.ctx.cam), icon: HT.icon, qr: HT.qr, esc, door: this };
    }
    /** 換到某個畫面。main-* 之間換是同一頁，主題可用 update 原地變化 */
    go(id, vars, opt) {
      if (id === 'home') id = this.home;
      if (!HT.screens[id]) return;
      const from = this.id;
      Object.assign(this.s, vars || {});
      if (HT.screens[id].fam === 'keypad' && !(vars && 'digits' in vars)) this.s.digits = '';
      if (/^(idle|exit-idle|ud-)/.test(id)) { this.trail = []; this.s.wrong = 0; if (!(opt && (opt.lang || opt.first))) this.s.lang = ''; }
      else if (from && from !== id && !(opt && opt.back)) this.trail.push(from);
      clearTimeout(this.timer);
      this.rest(0);
      const T = HT.themes[this.o.theme];
      const v = this.view(id);
      const old = this.stage, turn = !!old && old.dataset.fam === v.fam && old.dataset.tongue !== (this.s.lang || '');   // 換了語言：整份字換掉，不在原地改
      const swap = turn && from === id;   // 同一頁只換語言：不重播進場
      this.id = id;
      if (old && from && !turn && T.update && T.update(old, v, from) === true) { old.dataset.screen = id; old.dataset.fam = v.fam; }
      else {
        const st = document.createElement('div');
        st.className = `ht-stage t-${T.id}${swap ? ' ht-still' : ''}${this.o.layer ? ' lay-' + this.o.layer : ''}`;
        st.dataset.screen = id; st.dataset.fam = v.fam; st.dataset.ctx = this.ctx.id; st.dataset.tongue = this.s.lang || '';
        st.lang = id === 'lang' ? 'en' : HT.words[this.s.lang]?.page[id] ? HT.words[this.s.lang].tag : 'zh-Hant';
        st.style.cssText = 'position:absolute;inset:0;width:272px;height:480px;overflow:hidden';
        st.innerHTML = T.render(v);
        this.box.appendChild(st);
        this.stage = st;
        if (this.unmount) { const u = this.unmount; setTimeout(u, 900); this.unmount = null; }
        const un = T.mount && T.mount(st, v, from);
        if (typeof un === 'function') this.unmount = un;
        if (old) {
          old.style.pointerEvents = 'none';
          let ms = 180;
          if (T.transition && !swap && !(opt && opt.first)) ms = T.transition(old, st, from, id, v) ?? 180;
          else old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }), this.box.insertBefore(st, old);
          setTimeout(() => old.remove(), ms);
        }
      }
      this.sync();
      this.left = null;
      const to = HT.timeouts[id];
      if (this.o.live && to) { this.left = Math.round(to[0] / 1000); this.timer = setTimeout(() => this.go(to[1]), to[0]); }
      if (this.o.live && id === 'scanning') this.timer = setTimeout(() => this.go(this.s.next || 'pass-qr'), 1100);
      if (this.o.live && id === 'lk-wait') this.timer = setTimeout(() => this.go('pass-face'), 1200);
      if (this.o.live && id === 'main-aligned') this.timer = setTimeout(() => this.go('pass-face'), 1100);
      if (this.o.live && id === 'usb_wait') this.timer = setTimeout(() => this.go('usb_done'), 2400);
      if (this.o.live && id === 'reg-capture') this.ramp();
      this.o.onChange && this.o.onChange(id, this);
    }
    ramp() { this.s.pct = 0; const f = () => { if (this.id !== 'reg-capture') return; this.s.pct = Math.min(100, this.s.pct + 4); this.sync(); this.s.pct < 100 ? setTimeout(f, 90) : this.go('reg-pass'); }; f(); }
    /** 只更新會變的字：data-show 與 data-digit，不重畫整頁 */
    sync() {
      const t = this.time(), st = this.stage; if (!st) return;
      const val = { ...t, digits: this.s.digits, pct: this.s.pct, bl: this.s.bl, left: this.left ?? (this.id === 'reg-choice' ? 20 : ''), mmss: this.left == null ? '' : Math.floor(this.left / 60) + ':' + String(this.left % 60).padStart(2, '0') };
      st.querySelectorAll('[data-show]').forEach((e) => { const x = String(val[e.dataset.show] ?? ''); if ((x || e.dataset.show === 'digits') && e.textContent !== x) e.textContent = x; });
      st.querySelectorAll('[data-digit]').forEach((e) => e.classList.toggle('on', +e.dataset.digit < this.s.digits.length));
      st.dataset.len = this.s.digits.length;
      st.style.setProperty('--len', this.s.digits.length); st.style.setProperty('--pct', this.s.pct ?? 60); st.style.setProperty('--bl', this.s.bl);
      const c = HT.copy(this.id, this.ctx, { ...this.s, time: t.time });
      st.classList.toggle('can-ok', this.s.digits.length >= (c.min || 1));
      /* 設定頁的網路狀態、選了哪種語言：只換字與選取狀態，不重畫 */
      st.querySelectorAll('[data-act=net], [data-act=net] *').forEach((e) => { if (!e.children.length && NET.includes(e.textContent.trim())) e.textContent = c.items.find((i) => i.act === 'net').value; });
      if (this.s.lang && c.langs) st.querySelectorAll('[data-act=lang]').forEach((e) => e.setAttribute('aria-pressed', e.textContent.trim() === this.s.lang));
      const T = HT.themes[this.o.theme]; T.sync && T.sync(st, { ...this.view(this.id), left: this.left });
    }
    tick() { if (this.left > 0) this.left--; if (this.o.live && HT.screens[this.id].rest) this.rest(this.quiet + 1); this.sync(); }
    /** 已經幾秒沒有人；螢幕亮度只跟這個數字走，0 就是有人在 */
    rest(sec) {
      const b = HT.brightAt(sec), c = this.shade.classList;
      this.quiet = sec; this.bright = b;
      /* 亮度是光量，換成畫面上的明暗要開 2.2 次方，看起來才像真的把螢幕調暗 */
      this.shade.style.setProperty('--dark', 1 - (b / HT.idle.on) ** (1 / 2.2));
      c.toggle('low', b < HT.idle.on); c.toggle('off', !b);
      this.o.onRest && this.o.onRest(this);
    }
    bind() {
      const up = () => { this.down && this.down.classList.remove('is-down'); this.down = null; };
      this.box.addEventListener('pointerdown', (e) => { this.rest(0); const b = e.target.closest('[data-act],[data-key]'); if (b) { this.down = b; b.classList.add('is-down'); } });
      window.addEventListener('pointerup', () => setTimeout(up, 110));
      this.box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act],[data-key]');
        if (b && b.dataset.key != null) return this.key(b.dataset.key);
        if (b) return this.act(b.dataset.act, b);
        if (/^idle/.test(this.id)) this.go('main-search');
      });
    }
    key(k) {
      const c = HT.copy(this.id, this.ctx, this.s);
      if (!c.max) return;
      if (this.id === 'pin-error') return this.go('pin', { digits: String(k) });
      if (this.s.digits.length < c.max) this.s.digits += k;
      this.poke(); this.sync();
    }
    poke() { const to = HT.timeouts[this.id]; if (!this.o.live || !to) return; clearTimeout(this.timer); this.left = Math.round(to[0] / 1000); this.timer = setTimeout(() => this.go(to[1]), to[0]); }
    act(a, b) {
      const id = this.id, d = this.s.digits, c = HT.copy(id, this.ctx, this.s);
      if (a === 'clear') { this.s.digits = ''; this.poke(); return this.sync(); }
      if (a === 'del') { this.s.digits = d.slice(0, -1); this.poke(); return this.sync(); }
      if (a === 'ok') {
        if (d.length < (c.min || 1)) return;
        if (id === 'pin-unit') return this.go('pin', { unitNo: d });
        if (id === 'bell-room') return this.go('bell-sent', { room: d });
        if (id === 'admin-verify') return this.go('admin-settings');
        if (/^0+$/.test(d)) { this.s.wrong++; return this.go(this.s.wrong >= 3 ? 'pin-cooldown' : 'pin-error'); }
        return this.go('lk-wait');
      }
      if (a === 'back') { let p = this.trail.pop(); while (p && /^(scanning|lk-wait|pin-error|pin|bell-|call-)/.test(p)) p = this.trail.pop(); return this.go(p || this.home, {}, { back: true }); }
      if (a === 'bl-set') { this.s.bl = +b.dataset.val; return this.sync(); }
      if (a === 'net') { this.s.net = NET[1]; this.poke(); this.sync(); clearTimeout(this.probe); this.probe = setTimeout(() => { this.s.net = ''; this.sync(); }, 1000); return; }
      if (a === 'tongue') return this.go('lang');
      if (a === 'lang' && id === 'lang') return this.go(this.trail.pop() || 'main-search', { lang: c.items.find((i) => b.textContent.includes(i.label)).label }, { back: true, lang: true });
      if (a === 'lang') return this.go(/^idle/.test(id) ? 'main-search' : id, { lang: b.textContent.trim() }, { back: true, lang: true });
      const map = { home: 'home', help: 'help', visitor: 'visitor', call: 'call-sent', gear: 'admin-verify', bl: 'brightness', save: 'admin-settings', reg: 'reg-capture', skip: 'home', cancel: 'home', retry: 'lk-wait', bell: this.ctx.unit ? 'bell-room' : 'bell-sent', pin: this.ctx.unit ? 'pin-unit' : 'pin', 'usb-t': 'usb_pick_s', 'usb-s': 'usb_confirm', 'usb-ok': 'usb_wait', 'usb-retry': 'usb_pick_t' };
      if (map[a]) this.go(map[a]);
    }
    /** 模擬門口發生的事：near 有人靠近、leave 走開、face 刷臉、qr 出示通行碼、net 網路、call 後台回應 */
    fire(ev, arg) {
      const fam = HT.screens[this.id].fam;
      if (ev === 'near' && fam === 'idle' && !this.o.exit) return this.go(this.s.offline ? 'main-offline' : 'main-search');
      if (ev === 'leave') return this.go('home');
      if (ev === 'face') { if (this.s.offline) return this.go('main-offline'); return this.go(arg === false ? 'main-unrec' : 'main-aligned'); }
      if (ev === 'qr') return this.go('scanning', { next: arg || (this.o.exit ? 'exit-pass' : 'pass-qr') });
      if (ev === 'net') { this.s.offline = !arg; if (fam === 'idle' || fam === 'main') this.go('home'); return; }
      if (ev === 'call') return this.go(['call-sent', 'call-noanswer', 'call-unknown', 'call-accepted', 'home'][arg]);
    }
    setTheme(t) { this.o.theme = t; if (this.unmount) { this.unmount(); this.unmount = null; } this.box.innerHTML = ''; this.stage = null; this.go(this.id, { digits: this.s.digits }, { first: true, back: true }); }
    setCtx(c) { this.o.ctx = c; this.trail = []; this.box.innerHTML = ''; this.stage = null; this.go('home', {}, { first: true }); }
    destroy() { clearInterval(this.clock); clearTimeout(this.timer); clearTimeout(this.probe); this.unmount && this.unmount(); this.el.innerHTML = ''; }
  };

  /** 鏡頭畫面：背景＋占位人形兩層，會很輕地動；不是真人照片 */
  HT.camHTML = (place) => `<div class="ht-cam"><i class="ht-cam-bg" style="background-image:url(${window.HC_ROOT || ''}assets/camera/${place}.webp)"></i><i class="ht-cam-man" style="background-image:url(${window.HC_ROOT || ''}assets/camera/person.webp)"></i></div>`;
})();
