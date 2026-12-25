/*
 * 後台。桌機：左邊整片色塊是「答案與動作」，右邊是證據（像列車時刻表，橘線＝現在，穿過每一列）；手機：同一份內容上下疊。
 * page(v, o)：{tone, back, eye, big, size, lead, art, side（標題旁的門機）, band, main（右邊）, foot（動作）}；board(o) 是時刻表。
 * 頁面與狀態代號照 HT.pages.admin；kit/stories.js 沒有、但現有後台有的功能在這裡補上代號。
 */
(function () {
  'use strict';
  Object.assign(HT.pages.admin, {
    login: { cn: '登入', states: { in: '登入', code: '第二步：驗證碼', first: '第一次設定' } },
    device: { cn: '單一門機', states: { status: '現在的狀況', update: '更新', restart: '重新開機', replace: '換一台', wifi: '網路' } },
    blocked: { cn: '不讓進的人', states: { list: '名單', add: '加一位' } },
    import: { cn: '匯入成員', states: { file: '選檔案', check: '核對', done: '匯入完成' } },
    billing: { cn: '帳單', states: { now: '這個月', history: '過去的帳單' } },
    platform: { cn: '平台總覽', states: { clients: '客戶', stock: '裝置庫存', plans: '收費方案', agents: '代理商', switches: '功能總開關' } },
    more: { cn: '所有功能', states: { map: '每個功能在哪裡' } }
  });
  /** 原本的頁裡多出來的狀態，排在 after 後面 */
  const addState = (page, after, id, cn) => { const x = HT.pages.admin[page]; x.states = Object.fromEntries(Object.entries(x.states).flatMap((s) => (s[0] === after ? [s, [id, cn]] : [s]))); };
  addState('help', 'accepted', 'told', '通知了，等他進門');
  addState('person', 'revoke', 'gone', '停用了，看每扇門收到沒有');
  addState('codes', 'active', 'extend', '延長這一張');
  addState('records', 'missing', 'fill', '補登離開時間');
  const U = HC.ui, { strip, hours, mini, row, two, quiet, btn, icon, hm, say } = U, A = HC.admin;

  /** 依場所多出來的入口 */
  const extra = {
    worksite: [['crew', '工班', 'today', 'hard-hat'], ['hours', '工時', 'today', 'clock']], hotel: [['rooms', '房間', 'list', 'bed'], ['stays', '入住退房', 'in', 'key']], dorm: [['rooms', '房間', 'occupants', 'bed'], ['guests', '訪客規則', 'time', 'user-plus']],
    office: [['meetings', '會議室', 'slots', 'calendar-check']], cowork: [['membership', '會籍', 'list', 'identification-card'], ['bookings', '預約', 'slots', 'calendar-check'], ['orders', '訂單', 'list', 'receipt']], gym: [['membership', '會籍', 'list', 'identification-card'], ['bookings', '預約', 'slots', 'calendar-check'], ['orders', '訂單', 'list', 'receipt']],
    venue: [['bookings', '預約', 'slots', 'calendar-check'], ['orders', '訂單', 'list', 'receipt']], event: [['event', '活動', 'schedule', 'confetti']], home: [], other: [['membership', '月票', 'tickets', 'ticket']]
  };
  /** 每一頁屬於哪個入口 */
  const home = { help: 'home', why: 'why', records: 'home', person: 'people', requests: 'people', codes: 'people', blocked: 'people', import: 'people', remote: 'doors', theme: 'doors', device: 'doors', billing: 'settings', more: 'settings', orders: 'orders' };
  const tabs = (v) => [['home', '今天', 'todo', 'sun'], ['people', '人員', 'list', 'users'], ['doors', '門', 'list', 'door'], ...(extra[v.ctxId] || []), ['settings', '設定', 'place', 'gear-six']];
  const nav = (v) => { const on = home[v.page] || v.page; return `<nav class="anav">${tabs(v).map(([p, n, s]) => `<button data-go="${p}:${s}" class="${on === p ? 'on' : ''}">${n}</button>`).join('')}<button class="ask ${on === 'why' ? 'on' : ''}" data-go="why:search">${icon('magnifying-glass', 'bold')}誰進不去？</button></nav>`; };
  const dock = (v) => { const on = home[v.page] || v.page, more = extra[v.ctxId] || [], x = more.find(([p]) => p === on) || more[0]; return `<nav class="dock">${[['home', '今天', 'todo', 'sun'], ['people', '人員', 'list', 'users'], ['why', '誰進不去', 'search', 'magnifying-glass'], ['doors', '門', 'list', 'door'], x || ['settings', '設定', 'place', 'gear-six']].map(([p, n, s, i]) => `<button data-go="${p}:${s}" class="${on === p ? 'on' : ''}">${icon(i, on === p ? 'bold' : 'regular')}${n}</button>`).join('')}</nav>`; };
  /** 手機底部只放得下一個場所入口，同一場所的其他入口（工班／工時、預約／訂單）放在最上面一列互換 */
  const sib = (v, o) => { const on = home[v.page] || v.page, all = extra[v.ctxId] || []; return o.plain || o.back || all.length < 2 || !all.some(([p]) => p === on) ? '' : `<nav class="sib">${all.map(([p, n, s]) => `<button data-go="${p}:${s}" class="${on === p ? 'on' : ''}">${n}</button>`).join('')}</nav>`; };
  const page = (v, o) => `<div class="pg adm t-${o.tone || 'go'} q-${v.page} s-${v.state} ${o.main ? '' : 'solo'} ${o.foot ? '' : 'nofoot'} ${o.cls || ''}">
    <section class="ans"><header class="ahead">${HC.brand()}${sib(v, o)}${o.plain ? '' : `<button class="where" data-go="settings:place" aria-label="${v.ctx.name}的設定">${v.ctx.name}${icon('gear-six', 'regular')}</button>`}</header>
      ${o.back ? `<button class="abak" data-go="${o.back[1]}">${icon('arrow-left', 'bold')}${o.back[0]}</button>` : ''}${o.eye ? `<p class="eye">${o.eye}</p>` : ''}<h1 class="${o.size || ''}">${o.big.replace(/(^|<br>)（/g, '$1<i class="hg">（</i>').replace(/）(?=[？，。、])/g, '<i class="tg">）</i>')}</h1>${o.lead ? `<p class="lead">${o.lead}</p>` : ''}${o.art || ''}${o.band ? `<div class="ans-band">${strip(o.band)}</div>` : ''}</section>
    ${o.main ? `<div class="body">${o.plain ? '' : nav(v)}<div class="main">${o.main}</div></div>` : ''}${o.foot ? `<div class="foot">${o.foot}</div>` : ''}${o.side || ''}${o.plain ? '' : dock(v)}</div>`;

  /**
   * 時刻表；o：{lo, hi, nums, now, nowText, cols 幾條直線, rows:[{lab, sub, spans:[[起,迄,種類,字]], marks:[[值,種類,字]], end, go, cls, attr 按鈕上多帶的資料}], lab, end（欄寬）, cls}
   * 「現在」的線穿過時段時，字自己讓到線較寬的那一邊；放不下就換成第五個值（短的說法），再放不下就不寫；cls 加 tuck：手機上右欄的字收進「現在」後面那段空白。
   * 時段種類：''可以進｜past 過去｜other 別人的或停用｜plus 要加上的｜gap 早了多少｜gap late 晚了多少；cls：big 高一點的列｜line 每列畫一條線（一扇門、一天）。
   */
  const board = (o) => {
    const at = (m) => ((m - o.lo) / (o.hi - o.lo)) * 100, far = (m) => (o.now == null ? 99 : Math.abs(at(m) - at(o.now)));
    const cell = (r) => `<span class="tb-lab ${/^\d+$/.test(r.lab) ? 'n' : ''}"><b>${r.lab}</b>${r.sub ? `<em>${r.sub}</em>` : ''}</span><div class="tb-track">${(r.spans || []).map(([a, b, k, x, s]) => { const f = HC.fit(x || '', [a, b, k], o.now); return `<i class="${k || ''}" style="left:${at(a)}%;width:${at(b) - at(a)}%;--el:${f.l};--er:${f.r}">${x ? `<em style="--tw:${f.w}px">${x}</em>` : ''}${s ? `<em class="s" style="--tw:${f.w}px;--ts:${HC.fit(s, [a, b, k], o.now).w}px">${s}</em>` : ''}</i>`; }).join('')}${(r.marks || []).map(([m, k, x]) => `<b class="${k || ''}" style="left:${at(m)}%">${x ? `<em>${x}</em>` : ''}</b>`).join('')}</div><span class="tb-end">${r.end || ''}</span>`;
    return `<div class="tb ${o.cls || ''}" style="--lab:${o.lab || 118}px;--end:${o.end ?? 144}px;--n:${o.cols || 10}${o.now != null ? `;--now:${at(o.now)}%` : ''}">
      <div class="tb-axis"><span></span><div>${o.nums.filter(([m]) => far(m) > 8.5).map(([m, t]) => `<span class="${far(m) < 21 ? 'nr' : ''}" style="left:${at(m)}%">${t}</span>`).join('')}${o.now != null ? `<b>${o.nowText || hm(o.now)}</b>` : ''}</div><span></span></div>
      <div class="tb-rows">${o.rows.map((r) => (r.go || r.act ? `<button data-${r.go ? 'go' : 'act'}="${r.go || r.act}" class="tb-row ${r.cls || ''}" ${r.attr || ''}>${cell(r)}</button>` : `<div class="tb-row ${r.cls || ''}">${cell(r)}</div>`)).join('')}${o.now != null ? '<u class="tb-now"><s></s></u>' : ''}</div></div>`;
  };
  /** 一般表：heads 欄名；rows:[{c:[欄…], go, cls, attr}]；w 欄寬；mw 手機欄寬（不給就收成兩行：第一欄與最後一欄在上，其他在下） */
  const table = (heads, rows, w, mw) => { const tr = (r) => r.c.map((x, i) => `<span data-h="${heads[i]}">${x}</span>`).join(''); return `<div class="tbl ${mw ? 'keep' : ''}" style="--w:${w || heads.map(() => '1fr').join(' ')};--mw:${mw || ''}"><div class="tr th">${heads.map((h) => `<span>${h}</span>`).join('')}</div>${rows.map((r) => (r.go ? `<button data-go="${r.go}" class="tr ${r.cls || ''}" ${r.attr || ''}>${tr(r)}</button>` : `<div class="tr ${r.cls || ''}">${tr(r)}</div>`)).join('')}</div>`; };
  const head = (t, link) => `<header class="mh"><h2>${t}</h2>${link ? `<button data-go="${link[1]}" ${link[2] || ''}>${link[0]}${icon('arrow-right', 'bold')}</button>` : ''}</header>`;
  const key = (...k) => `<p class="keys">${k.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join('')}</p>`;
  const evt = (t, who, what, go, bad, attr = '') => `<button class="evt ${bad ? 'bad' : ''}" data-go="${go || 'records:list'}" ${attr}><time>${t}</time><span>${who}</span><span>${what}</span>${icon('arrow-right', 'regular')}</button>`;
  /** 用標題點的分頁：同一頁的不同看法 */
  const views = (v, items) => `<div class="views">${items.map(([s, t]) => `<button data-go="${v.page}:${s}" class="${v.state === s ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  /** 真的門機：gate(v, 畫面代號, {w 機身寬, theme, go, cap 下面的字, cls})；真的通行碼：card(v, {state, …同 HT.mountPass})。畫面由 fill() 放進去，用 put() 做的頁會自己放 */
  const gate = (v, screen, o = {}) => { const t = o.go ? 'button' : 'div', light = /^(pass-|exit-pass|scanning)/.test(screen) ? 'go' : /^(idle$|idle-hotel|main)/.test(screen) ? 'blue' : ''; return `<${t} class="gate ${o.cls || ''}" style="--w:${o.w || 200}" data-gate="${screen}" data-theme="${o.theme || v.theme}" ${o.go ? `data-go="${o.go}"` : ''}><span class="gb"><img src="${U.root}assets/body/front-shadow.webp" alt=""><img src="${U.root}assets/body/front.webp" alt="門機"><i class="gs" inert><i></i></i><i class="gr ${light}"></i></span>${o.cap ? `<span class="gc">${o.cap}</span>` : ''}</${t}>`; };
  const card = (v, o = {}) => `<div class="mypass"><div data-pass="${HT.esc(JSON.stringify({ theme: v.theme, ctx: v.ctxId, ...o }))}"></div></div>`;
  const fill = (el, v) => {
    const live = [...el.querySelectorAll('[data-gate]')].map((g) => new HT.Door(g.querySelector('.gs>i'), { theme: g.dataset.theme, ctx: v.ctxId, screen: g.dataset.gate, scale: (+g.style.getPropertyValue('--w') * 816) / 1344 / 272, live: false, time: v.time }));
    el.querySelectorAll('[data-pass]').forEach((p) => HT.mountPass(p, JSON.parse(p.dataset.pass)));
    return () => live.forEach((d) => d.destroy());
  };
  const put = (id, table_, more = {}) => { A[id] = { render: (v) => page(v, (table_[v.state] || table_[Object.keys(table_)[0]])(v)), ...more, mount(el, v, app) { const a = fill(el, v), b = more.mount && more.mount(el, v, app); return () => { a(); b && b(); }; } }; };
  /** 分鐘 → 2 小時 15 分 */
  const long = (m) => [m >= 60 ? `${Math.floor(m / 60)} 小時` : '', m % 60 || !m ? `${m % 60} 分` : ''].filter(Boolean).join(' ');
  /** 一張碼今天要畫多寬：前後各留一小時，整點起訖；超過七小時，每兩小時寫一個刻度 */
  const dayOf = (a, b) => { const lo = Math.max(0, Math.min(840, Math.floor(a / 60) * 60 - 60)), hi = Math.min(1440, Math.max(1140, Math.ceil(b / 60) * 60 + 60)), wide = hi - lo > 420; return { lo, hi, nums: hours(lo / 60, hi / 60, wide ? 2 : 1), cols: (hi - lo) / (wide ? 60 : 30) }; };
  HC.adm = { ...U, page, board, table, head, key, evt, views, put, extra, tabs, gate, card, fill, long, dayOf };

  /* ───── 帶著走的東西 ───── */
  /** 用法 btn(字, { go, attr: hold({ code: {…} }) })，下一頁從 vars 讀；跟手機的 keep 一樣 */
  const hold = (o) => `data-act="hold" data-hold="${HT.esc(JSON.stringify(o))}"`;
  /** 每一頁都按得到的動作 */
  HT.Admin.prototype.acts = {
    hold: (app, b) => { app.s.vars = { ...app.s.vars, ...JSON.parse(b.dataset.hold) }; },
    tell: (app) => say(app, '已經通知現場的人，請他看著 03')
  };
  /**
   * 只跟著這幾頁走，離開就放下，才不會過了幾頁又冒出上一位的：
   * code 一張碼｜whom 看哪一個人｜past 週四那一筆｜bill、by、at、got 哪一筆訂單、怎麼付的、幾點付的、幾點拿到碼｜nocode、whole 為什麼全退｜book 哪一段預約｜day 選了哪一天｜form 正在填下一位來賓｜guest 從來賓名單過來發碼
   */
  const ORDER = /^orders:(?!list$|due$)/, holds = { detail: /^records:missing$/, code: /^codes:(?!list$|issue$)/, whom: /^person:/, past: /^why:expired$/, form: /^event:list$/, guest: /^codes:issue$/, bill: ORDER, by: ORDER, at: ORDER, got: ORDER, nocode: ORDER, whole: ORDER, book: /^(bookings:(booked|change|cancel)|orders:(review|refund|refunded))$/, day: /^(guests:time|bookings:change)$/ };
  /**
   * 這次處理過的事只記在下面這幾格：換到哪一頁都帶著，每一頁都讀它，走回來才不會忘了剛才做過什麼。
   * moved 撞期改好了｜turn 改期、取消、剛付好的預約｜bills 每一筆訂單後來怎麼了、found 查到有扣款｜fixed 少的那筆工時補上了、left 補登的離開時間｜
   * added 加了幾位來賓、came 他幾點刷進來、empty 場內看過了｜sent 給出去的碼、codes 清單上哪一張後來怎麼了｜joined 申請的結果、member 那個人停用了沒｜rooms、beds、renewed 房間、床、續約
   */
  const DONE = ['moved', 'turn', 'bills', 'found', 'fixed', 'left', 'added', 'came', 'empty', 'sent', 'codes', 'joined', 'member', 'rooms', 'beds', 'renewed', 'who'], go = HT.Admin.prototype.go;
  const kept = HC.adm.kept = (vars) => Object.fromEntries(DONE.filter((k) => vars[k] != null).map((k) => [k, vars[k]]));
  /** 換頁時整組換成新的 vars，處理過的事也照樣帶著；從頭走一遍（job 清掉）才從頭記 */
  HT.Admin.prototype.go = function (page, state, more = {}) { return go.call(this, page, state, more.vars && this.job ? { ...more, vars: { ...kept(this.s.vars), ...more.vars } } : more); };
  /** 記一件：app 是這個後台 */
  const did = (app, o) => { app.s.vars = { ...app.s.vars, ...o }; };
  /**
   * 一張碼一份資料，通行碼那幾頁都讀這一份：who 誰的（身分代號）、name 名單上才有的稱呼；a、b 今天幾點到幾點（一直有效和住宿的碼不寫）、always 一直有效；
   * free 時間內不限次數；s 現在怎樣（active｜check｜used｜expired｜revoked）；at 幾點刷過、no 幾點刷了沒能進門、off 幾點停用；doors 能進哪些門；note 這張碼剛剛發生的事
   */
  const codeOf = (who, o) => hold({ code: { who, s: 'active', ...o } });
  const VISITOR = { id: 'visitor', name: '訪客' }, roleOf = (v, id) => HT.stories[v.ctxId].roles.find((r) => r.id === id && id !== 'desk');
  /** 這種身分的碼平常從幾點到幾點（stories 裡寫的）；現在還不能用的，先用三點到六點示範 */
  const hoursOf = (r) => { const t = (r && r.vars) || {}, a = t.from ? HC.min(t.from) : 900, b = t.until ? HC.min(t.until) : 1080; return a <= 945 && 945 < b ? { a, b } : { a: 900, b: 1080 }; };
  /** 出門怎麼出去：門內是門機，還是只有按鈕 */
  const wayOut = (v) => (v.ctx.exit === 'gate' ? '可刷同一張碼出門，沒有碼也能直接出去' : '門內按鈕、直接開門出去');
  Object.assign(HC.adm, { hold, codeOf, VISITOR, roleOf, hoursOf, wayOut, did });

  /* ───── 手上這件事 ───── */
  /** 開門的理由只有這一份：門口求助、遠端開門、紀錄都寫一樣的字 */
  const PHONE = '沒帶手機或沒電', CODE = '通行碼有問題', WRONG = '走錯門了';
  /**
   * 人在哪扇門 door、為什麼進不去 cause、開門的理由 reason、怎麼處理的 did、最後從哪扇門進來 enter；
   * took、at 幾點接手、幾點處理的；asked＝有人在門口求助，不是自己從「門」那頁要開的。走到哪一頁就照那一頁記，後面每一頁都讀這一份，
   * 回到「今天」仍要看得到處理中的求助，直到確認進門。
   * 求助頁的原因：前面查到什麼就是什麼；直接打開的，用這種地方最常碰到的（usual），其他地方是過期。
   */
  const start = /^(home:(?!help$)|doors:)|^why:search$/, asking = /^(home:help$|help:)/, view = HT.Admin.prototype.view;
  /** 修的那三頁各修一種原因，從通行碼、紀錄直接進來的也算得出來 */
  const mends = { extend: 'expired', allow: 'wrongdoor', resend: 'used' };
  const usual = { hotel: 'nophone', gym: 'nocode' }, because = (reason) => Object.keys(cause).find((k) => cause[k].reason === reason);
  HT.Admin.prototype.view = function () {
    const at = `${this.s.page}:${this.s.state}`; this.s.vars = Object.fromEntries(Object.entries(this.s.vars).filter(([x]) => !holds[x] || holds[x].test(at)));
    const v = view.call(this), k = mends[v.state] || v.state, c = v.page === 'why' && !v.vars.past && cause[k], ask = asking.test(at);
    const ongoing = at === 'home:todo' && (this.job?.took || this.job?.did);
    if (!this.job || (start.test(at) && !ongoing) || (ask && !this.job.asked)) this.job = { door: at === 'doors:list' ? '' : '01', cause: '', reason: '', asked: v.page !== 'doors' };
    if (c && this.job.cause !== k) this.job = { door: c.door, cause: k, reason: c.reason, asked: true };
    const j = this.job;
    if (ask && !j.cause) j.cause = because(j.reason) || (j.did ? 'nophone' : usual[v.ctxId] || 'expired');
    if (/^(remote|help):/.test(at) && !j.reason) j.reason = j.cause ? cause[j.cause].reason : PHONE;
    if (/^remote:(sent|opened|unknown)$/.test(at)) Object.assign(j, { did: `遠端開 ${j.door}，理由是${j.reason}`, at: j.at || v.time });
    if (at === 'help:accepted' || (at === 'stays:guests' && j.cause === 'nophone')) j.took = j.took || v.time;
    if (at === 'help:told') {
      j.at ||= v.time;
      if (!j.did && j.cause) Object.assign(j, { did: cause[j.cause].fix[1].did, enter: cause[j.cause].fix[1].enter });
    }
    if (at === 'help:done') j.inside ||= v.time;
    return { ...v, job: j };
  };
  const spot = (v) => `${v.job.door}（門名）`;
  /** 他是誰：過期、早到、走錯門、單次碼都是有時段的碼，每個地方拿這種碼的人叫法不同；誰都可能碰到的（any）照流程帶進來的身分 */
  const caller = { hotel: 'guest', cowork: 'day', gym: 'once', venue: 'booker', event: 'guest', worksite: 'temp' };
  const atDoor = (v) => {
    const r = roleOf(v, v.role), c = cause[v.job.cause], timed = c && !c.any;
    return timed && (!r || /^(resident|family|student|employee|member|holder|worker|lead|host|staff)$/.test(r.id)) ? roleOf(v, caller[v.ctxId]) || VISITOR : r || { name: kinds[v.ctxId][0] };
  };
  const whose = (v) => atDoor(v).name;
  /** 一鍵修好的按鈕；o：did 記進經過的話，enter 他最後從哪扇門進來（不寫＝原來那扇），say 按完的回應。按下去只是通知他，真的刷進去才結案 */
  const solve = (text, ic, o, kind) => btn(text, { act: 'fixed', kind, icon: ic, attr: Object.entries(o).map(([k, x]) => `data-${k}="${x}"`).join(' ') });
  const settle = {
    call: (app) => say(app, app.job.reason === PHONE ? '示範：會打給現場的人，請他過去看' : '示範：會打給（電話）'),
    fixed: (app, b) => { const { did, enter, until, say: t } = b.dataset; Object.assign(app.job, { did, until, enter: enter || app.job.door, at: app.s.time }); app.go('help', 'told'); say(app, t || '傳到他的手機了'); },
    ended: (app) => { const j = app.job; Object.assign(j, { did: j.did || '看過了，讓他進門', enter: j.enter || j.door }); app.go('help', 'done'); say(app, '記下來了'); }
  };

  /* ───── 今天的門：每扇一條軌道 ───── */
  const N = 945, ASKED = 944, dayNums = hours(8, 18, 2);
  const track = [
    { lab: '01', sub: '（門名）', marks: [[496], [538], [581], [630, 'out'], [688], [742, 'out'], [788], [842, 'out'], [905]] },
    { lab: '02', sub: '（門名）', marks: [[502], [555], [640, 'out'], [701], [760, 'out'], [812], [886]] },
    { lab: '03', sub: '（門名）', marks: [[495], [577], [655, 'out'], [718], [790, 'out'], [871]], off: 924 },
    { lab: '04', sub: '（門名）', marks: [[520], [610, 'out'], [733], [820, 'out'], [898]] }
  ];
  /** 03 從 15:24 起斷線：cutOff 現在斷了沒，cutFor 斷了幾分鐘 */
  const OFF = track[2].off, cutOff = (v) => v.now > OFF && !v.vars.restored, cutFor = (v) => Math.max(1, v.now - OFF);
  /** o.ask＝有人在哪扇門求助，o.off＝把斷線的那扇畫出來 */
  const doorRows = (v, o = {}) => track.map((d, i) => { const ask = d.lab === o.ask, cut = d.off && o.off && cutOff(v); return { lab: d.lab, sub: d.sub, go: ask ? 'help:new' : 'doors:' + (cut ? 'offline' : 'last'), marks: [...d.marks, ...(ask ? [[ASKED, 'help']] : [])], spans: [...(cut ? [[d.off, v.now, 'other']] : []), ...((o.spans || {})[i] || [])], cls: cut || ask ? 'bad' : '', end: d.off && v.vars.restored ? `${v.vars.restored} 恢復連線` : cut ? `<b class="todo">斷線 ${cutFor(v)} 分</b>` : ask ? '<b class="todo">有人求助</b>' : `${hm(d.marks[d.marks.length - 1][0])}（姓名）` }; });
  const total = track.reduce((n, d) => n + d.marks.length, 0);
  const doorBoard = (v, o) => board({ lo: 480, hi: 1080, nums: dayNums, now: v.now, cols: 5, rows: doorRows(v, o), end: 134, cls: 'line tuck' });
  const doorKeys = (o = {}) => key(['in', '進門'], ['out', '出門'], ...(o.ask ? [['help', '求助']] : []), ...(o.off ? [['other', '斷線']] : []));
  /** 門口求助等多久 */
  const waitBand = (now, text) => ({ lo: 0, hi: 6.5, fine: 39, major: 6, nums: [[1, '1'], [2, '2'], [3, '3分'], [4, '4'], [5, '5分']], now, nowText: text, spans: [[0, 3, now < 3 ? '' : 'past', '你'], [3, 5, now < 3 ? 'other' : now < 5 ? '' : 'past', '下一位'], [5, 6.5, 'soft', '值班電話']], clear: 10 });
  const JOINED = { yes: ['approved', '申請加入，你同意了'], no: ['denied', '申請加入，你沒有同意'] };
  const special = {
    join: (v) => { const [to, t] = JOINED[v.vars.joined] || ['pending', '申請加入']; return v.now < HC.asked ? '' : evt(hm(HC.asked), '（姓名）', t, 'requests:' + to); },
    off: (v) => (cutOff(v) ? evt(hm(OFF), '03（門名）', '斷線', 'doors:offline', 1) : '')
  };
  /** 門口那個人怎麼稱呼：沒有刷碼就還不知道是誰 */
  const asker = (v) => cause[v.job.cause || usual[v.ctxId] || 'expired'].who || '（姓名）';
  const ringing = (v) => evt(hm(ASKED), asker(v), `在 ${v.job.door} 進不去，按了求助`, 'help:new', 1);
  /** 剛剛發生的事：先放這個狀態真的有的事（寫代號，或直接給一列），再接一般進出；還沒發生的不寫 */
  const events = (v, ...k) => k.map((x) => (special[x] ? special[x](v) : x)).filter(Boolean).concat(calm);
  /** 清單直接從上面的軌道算出來，兩邊的時間才會一樣 */
  const flow = track.flatMap((d) => d.marks.map(([m, k]) => [m, d.lab, k])).sort((a, b) => b[0] - a[0]);
  const calm = flow.map(([m, d, k]) => evt(hm(m), '（姓名）', `從 ${d} ${k ? '出' : '進'}門`, k ? 'records:exit' : 'records:entered'));
  const today = (v, o, list) => head('今天的門', ['看每扇門', 'doors:list']) + doorBoard(v, o) + doorKeys(o) + head('剛剛', ['全部紀錄', 'records:list']) + `<div class="evts">${list.slice(0, 5).join('')}</div>`;
  /** 每小時進出幾次，從色塊底邊長出來；跟右邊的軌道同一份資料 */
  const hourly = () => `<div class="hist" style="--now:${((N - 480) / 600) * 100}%">${Array.from({ length: 10 }, (_, i) => { const n = flow.filter(([m]) => Math.floor(m / 60) === 8 + i).length; return `<i class="${Math.floor(N / 60) === 8 + i ? 'cur' : ''}" style="--c:${n}">${n ? `<b>${n}</b>` : ''}<em>${U.pad(8 + i)}</em></i>`; }).join('')}<u><b>${hm(N)}</b></u></div>`;
  /** 等著處理的事，一行一件：[什麼事, 多久了, 去哪一頁] */
  const queue = (items) => `<div class="queue">${items.map(([t, x, go]) => `<button data-go="${go}">${t}<em>${x}</em>${icon('arrow-right', 'bold')}</button>`).join('')}</div>`;
  /** 想加入的人叫什麼：跟著場所的身分名稱 */
  const join = (v) => ({ worksite: '師傅', dorm: '住宿生', home: '住戶', office: '員工', hotel: '房客', event: '來賓', other: '成員' })[v.ctxId] || '會員';
  const todos = (v) => [...(cutOff(v) ? [['03（門名）斷線', `${cutFor(v)} 分鐘`, 'doors:offline']] : []), ...(v.now >= HC.asked && !v.vars.joined ? [[`1 位${join(v)}想加入`, hm(HC.asked), 'requests:pending']] : []), ...(/cowork|gym|venue/.test(v.ctxId) && !(v.vars.bills || {}).check ? [['1 筆付款對不上', 'NT$ 400', 'orders:checking']] : [])];
  const calmDay = (v) => ({ tone: 'go', eye: '12 月 25 日　星期五', big: '現在<br>沒有事', lead: `4 扇門都正常。今天進出 ${total} 次，都順利。`, art: U.scene(v.ctxId), main: today(v, {}, calm) });
  put('home', {
    todo: (v) => {
      const j = v.job;
      if (!j.inside && (j.did || j.took)) {
        const status = j.did ? `${j.at || v.time} 已通知，等他進門` : '你已接手';
        const target = j.did ? 'help:told' : lost(v) ? cause.nophone.fix[1](v) : 'help:accepted';
        return { tone: 'info', eye: spot(v), big: status, foot: btn('繼續處理', { go: target }), main: today(v, { ask: j.door }, [evt(j.at || j.took, '（姓名）', status, target), ringing(v)]) };
      }
      const t = todos(v); return !t.length ? calmDay(v) : { tone: 'hold', eye: '門口沒有人在等', big: `<span class="num">${t.length}</span> 件事<br>等你處理`, art: queue(t), foot: btn('從第一件開始', { go: t[0][2] }), main: today(v, { off: 1 }, events(v, 'join', 'off')) }; },
    help: (v) => (v.job.did ? told(v) : { tone: 'hold', eye: `${spot(v)}，現在有人在等`, big: `${asker(v)}<br>進不去`, lead: `${v.now === ASKED ? '剛收到求助' : '等了 1 分鐘'}。<br>${caseOf(v).tell}`, side: gate(v, 'call-sent', { w: v.mobile ? 118 : 150, cls: 'side' }), band: v.now === ASKED ? waitBand(0, '0:00') : waitBand(1, '1:00'), foot: rescue(v), main: today(v, { ask: v.job.door, off: 1 }, events(v, ringing(v), 'join', 'off')) }),
    empty: calmDay,
    requests: (v) => ({ tone: 'info', eye: '現在要處理 1 件事', big: `1 位${join(v)}<br>想加入`, lead: `（姓名），${hm(HC.asked)} 送出。`, foot: btn('看資料', { go: 'requests:pending' }), main: today(v, {}, events(v, 'join')) }),
    offline: (v) => ({ tone: 'hold', eye: '現在要處理 1 件事', big: `03 斷線<br><span class="num">${cutFor(v)}</span> 分鐘`, lead: '已經拿到的通行碼照常能進。遠端開門和刷臉要等它恢復。', foot: btn('看怎麼處理', { go: 'doors:offline' }), main: today(v, { off: 1 }, events(v, 'off')) }),
    payment: (v) => ({ tone: 'hold', eye: '現在要處理 1 件事', big: '1 筆付款<br>對不上', lead: '（姓名）說付了 NT$ 400，系統還沒查到。', foot: btn('去核對', { go: 'orders:checking' }), main: today(v, {}, calm) }),
    doors: (v) => ({ tone: 'go', eye: '每扇門的近況', big: '<span class="num">4</span> 扇門<br>都正常', art: U.scene(v.ctxId), main: head('今天的門', ['看每扇門', 'doors:list']) + doorBoard(v, {}) + doorKeys() + head('最後進門的人') + `<div class="evts">${calm.filter((x) => x.includes('進門')).slice(0, 5).join('')}</div>` }),
    today: (v) => ({ tone: 'go', eye: '12 月 25 日　星期五', big: `今天進出<br><span class="num">${total}</span> 次`, lead: `${miss.length} 次沒能進門，都查得到原因。`, art: hourly(), main: head('今天發生的事', ['全部紀錄', 'records:list']) + `<div class="evts">${events(v, ringing(v), 'join', 'off').slice(0, 7).join('')}</div>` + head('今天的門') + doorBoard(v, { ask: v.job.door, off: 1 }) })
  }, { act: settle });

  /* ───── 門口求助 ───── */
  /** 手機沒帶或沒電的人沒有刷碼：還不知道是誰，也打不通他的電話，手機上也看不到回覆 */
  const lost = (v) => v.job.cause === 'nophone';
  /** 沒刷碼就還不知道是誰：先去核對，對過了那一頁才開得了門 */
  const whois = (v, take = '') => btn(`${take}核對${v.ctxId === 'hotel' ? '是哪位房客' : '他是誰'}`, { go: cause.nophone.fix[1](v), icon: 'identification-card' });
  /** 知道是誰的，第一顆就開門；接手只是讓對方知道有人在處理 */
  const rescue = (v) => (lost(v) ? whois(v, '接手，') + two('先接手，等一下再核對', { go: 'help:accepted', icon: 'hand-palm' }) : btn('幫他開門', { go: 'remote:reason', icon: 'door-open' }) + `<div class="pair long">${two('先接手，不開門', { go: 'help:accepted', icon: 'hand-palm' })}${two('打給他', { act: 'call', icon: 'phone' })}</div>`);
  /** 門口那個人的事；付了錢沒拿到碼的，那筆錢退掉以後就不再叫人補碼 */
  const caseOf = (v) => { const c = cause[v.job.cause], b = (v.vars.bills || {}).once; return v.job.cause === 'nocode' && b && b.s !== 'sent' ? { ...c, say: '這筆錢全退了，不發碼', tell: '這筆錢全退了，不發碼。', fix: 0 } : c; };
  /** 每一頁等了多久；下面那張表的「現在」跟著走，不會上面等了三分鐘、下面還停在剛按的時候 */
  const waited = { new: [1, '1:00'], accepted: [1.3, '1:20'], told: [1.7, '1:40'], next: [3.2, '3:10'], noanswer: [5.1, '5:06'], done: [3, '3:00'] };
  const wait = (v) => waitBand(...waited[v.state]);
  const why1 = (v) => { const c = caseOf(v); return head('他為什麼進不去', c.more) + proof(v.job.cause, ASKED + Math.floor(waited[v.state][0])) + `<div class="fix"><h3>${c.say}</h3>${c.fix && !lost(v) ? cure(v, c, 'secondary') : ''}</div>`; };
  const duty = (n) => head('誰會接到通知') + table(['順序', '誰', '狀況'], [{ c: ['第一位', '你', ['正在響，1 分鐘', '15:45 接手了', '3 分鐘沒接', '3 分鐘沒接'][n]], cls: n === 0 ? 'now' : '' }, { c: ['下一位', '（姓名）', ['15:47 還沒人接就通知', '不用通知', '正在響，10 秒', '2 分鐘沒接'][n]], cls: n === 2 ? 'now' : '' }, { c: ['再來', '值班電話', n === 3 ? '請直接打（電話）' : n === 1 ? '不用通知' : '5 分鐘沒人接時'], cls: n === 3 ? 'now' : '' }], '105px 1fr 1.4fr', '63px 72px 1fr');
  /** 到現在為止的經過；人進來了才有最後那一筆。幾點按的就寫幾點，最早是 15:45 接手的時候 */
  const sofar = (v, inside) => {
    const j = v.job, c = cause[j.cause], how = j.did ? j : { did: c.did, ...c.fix[1] }, to = how.enter || j.door, at = (t) => hm(Math.max(N, HC.min(t || '15:45')));
    const list = [[hm(c.at), '（姓名）', c.first || `在 ${j.door} 刷碼，沒有進門`], [hm(ASKED), '（姓名）', '按了求助'], [at(j.took || j.at), '你', '接手'], [at(j.at), '你', how.did], inside ? [j.inside || '15:47', '（姓名）', `從 ${to} 進門`] : ['現在', '（姓名）', `還沒從 ${to} 進門`]];
    return { eye: `${to}（門名）`, main: head('經過') + `<div class="evts">${list.map((x, i) => evt(x[0], x[1], x[2], 'records:list', !inside && i === 4)).join('')}</div>` };
  };
  /** 處理過了，等他進門。再打開求助那幾頁也停在這裡，不會又叫人處理一次 */
  const told = (v) => { const far = /^遠端開/.test(v.job.did || ''); return { tone: 'info', back: ['今天', 'home:todo'], big: `${far ? '送出開門了' : '已通知'}，<br>等他進門`, lead: v.job.enter && v.job.enter !== v.job.door ? `請走 ${v.job.enter}（門名）` : far ? '看到他走進去，才算處理好。' : '他刷了碼、門開了，才算處理好。', band: waitBand(...waited.told), foot: btn('他進去了，結束', { act: 'ended', icon: 'check' }) + two(lost(v) ? '問現場的人' : '打給他', { act: 'call', icon: 'phone' }) + quiet(far ? '門沒開，再送一次' : '還是進不去，幫他開門', { go: 'remote:reason' }), ...sofar(v) }; };
  const unless = (f) => (v) => (v.job.did ? told(v) : f(v));
  put('help', {
    new: unless((v) => ({ tone: 'hold', back: ['今天', 'home:help'], eye: spot(v), big: `${asker(v)}<br>在等你`, lead: '等了 1 分鐘。', band: wait(v), foot: rescue(v), main: why1(v) + duty(0) })),
    accepted: unless((v) => ({ tone: 'go', back: ['今天', 'home:help'], eye: spot(v), big: '你接手了', lead: lost(v) ? '門機上看得到<br>「有人在處理」。' : '（姓名）的手機和門機上<br>都看得到「有人在處理」。', band: wait(v), foot: (lost(v) ? whois(v) : btn('幫他開門', { go: 'remote:reason', icon: 'door-open' })) + two('他進去了，結束', { act: 'ended', icon: 'check' }), main: why1(v) + duty(1) })),
    next: unless((v) => ({ tone: 'hold', back: ['今天', 'home:help'], eye: spot(v), big: '換（姓名）<br>處理', lead: '第一位 3 分鐘沒接，已經通知下一位。', band: wait(v), foot: btn('還是我接手', { go: 'help:accepted', icon: 'hand-palm' }), main: why1(v) + duty(2) })),
    noanswer: unless((v) => ({ tone: 'hold', back: ['今天', 'home:help'], eye: spot(v), big: '還沒有人接', lead: `等了 5 分鐘。${lost(v) ? '門機' : '他的手機'}上已經顯示值班電話。`, band: wait(v), foot: btn('先接手，不開門', { go: 'help:accepted', icon: 'hand-palm' }) + two('打給值班人員', { act: 'call', icon: 'phone' }), main: why1(v) + duty(3) })),
    told,
    done: (v) => ({ tone: 'end', back: ['今天', 'home:todo'], big: '處理好了', lead: `${v.job.inside} 進門，等了 ${v.now - ASKED} 分鐘`, band: { ...waitBand(v.now - ASKED, `${v.now - ASKED}:00`), spans: [[0, v.now - ASKED, '', `等了 ${v.now - ASKED} 分鐘`]] }, foot: two('還有事等你處理', { go: 'home:todo', icon: 'arrow-right' }), ...sofar(v, 1) })
  }, { act: settle });

  /* ───── 為什麼進不去：一句話答案＋證據＋一鍵修好 ───── */
  const trail = (list) => head('發生了什麼') + `<div class="evts plain">${list.map(([t, x]) => `<div class="evt"><time>${t}</time><span>${x}</span></div>`).join('')}</div>`;
  /** k 是原因：看的就是門口這一位（person 那幾頁的 them）；停用的人直接到恢復使用 */
  const cardOf = (k, o) => head('這張通行碼', k === 'revoked' ? ['看這個人', 'person:resume'] : ['看這個人', 'person:codes', hold({ whom: k })]) + `<div class="facts">${Object.entries(o).map(([t, x]) => row(t, x)).join('')}</div>`;
  const tap = (t, o) => ({ lab: '他刷碼', sub: t, ...o });
  /**
   * 進不去的每一種原因只寫在這裡，求助頁、原因頁、「誰進不去」的清單都讀這一份，時間和門才會一樣。
   * at 他刷碼的時刻；a、b 這張碼今天幾點到幾點，once 用掉一次的時刻；door 他人在哪扇門（不寫＝01），opens 這張碼開的門（不寫＝同一扇）；short、note 清單上的說法；
   * say 一句話原因，tell 求助頁的說法；fix：[按鈕字, 要去的頁, 圖示]，當場就能修好的第二格改寫 solve() 的資料；did 修好後記進經過的話；
   * reason 要遠端開門時先替他選好的理由（不寫＝通行碼有問題）；also 另一個做法；any＝誰都可能碰到，不只拿限時碼的人；
   * proof 給 board()：上面是能進的，下面是他刷的那一刻；more 標題旁的連結（不寫＝這個原因的那一頁）；first 經過的第一句
   */
  const cause = {
    expired: { at: 943, a: 900, b: 930, short: '通行碼過期', note: '晚了 13 分鐘', say: '通行碼 15:30 過期，晚了 13 分鐘', tell: '通行碼 15:30 過期了。', did: '延長通行碼 1 小時', big: '通行碼過期<br><span class="num">13</span> 分鐘', lead: '（姓名）15:43 在 01（門名）刷碼，這張碼 15:30 就到期了。', fix: ['延長 1 小時', 'why:extend', 'clock'],
      proof: { lo: 885, hi: 975, nums: [[900, '15:00'], [930, '15:30'], [960, '16:00']], cols: 6, rows: [{ lab: '可以進', spans: [[900, 930, 'past', '15:00–15:30', '到 15:30']] }, tap('15:43', { spans: [[930, 943, 'gap late', '晚了 13 分']], marks: [[943, 'no']] })] },
      list: [['15:00', '通行碼開始能用'], ['15:30', '通行碼到期'], ['15:43', '在 01 刷碼，沒有進門'], ['15:44', '按了求助']] },
    early: { at: 922, a: 980, b: 1080, seen: '15:22 來刷過，<br>那時還不能進。', short: '還沒到時間', note: '早了 58 分鐘', say: '早到了 58 分鐘，16:20 才能進', tell: '他早到了，碼 16:20 才能用。', tone: 'info', big: '早到了<br><span class="num">58</span> 分鐘', lead: '（姓名）15:22 在 01（門名）刷碼，這張碼 16:20 才開始。', fix: ['改成現在就能進', { did: '改成現在就能進' }, 'check'],
      proof: { lo: 900, hi: 1110, nums: hours(15, 18), cols: 7, rows: [{ lab: '可以進', spans: [[980, 1080, '', '16:20–18:00']] }, tap('15:22', { spans: [[922, 980, 'gap', '早了 58 分']], marks: [[922, 'no']] })] },
      list: [['15:22', '在 01 刷碼，還沒到時間'], ['16:20', '通行碼開始能用'], ['18:00', '通行碼到期']] },
    wrongdoor: { at: 943, a: 900, b: 1080, seen: '15:43 在 02 刷過，<br>這張碼開的是 01。', door: '02', opens: '01', short: '走錯門', note: '他的碼開 01', reason: WRONG, say: '他人在 02，這張碼開的是 01', tell: '他走錯門了，碼開的是 01。', big: '走錯門了，<br>請他走 01', lead: '（姓名）在 02 刷碼，這張碼開的是 01。', fix: ['請他走 01', { did: '請他走 01', enter: '01', say: '傳到他的手機了：請走 01（門名）' }, 'arrow-right'], also: ['也讓他進 02', { go: 'why:allow', icon: 'plus' }],
      proof: { lo: 870, hi: 1110, nums: hours(15, 18), cols: 8, rows: [{ lab: '01', sub: '（門名）', spans: [[900, 1080, '', '這張碼開這扇']] }, { lab: '02', sub: '（門名）', marks: [[943, 'no', '他在這裡刷']] }] },
      list: [['15:43', '在 02 刷碼，這張碼不能開 02'], ['15:43', '門機請他走 01']] },
    used: { at: 941, a: 900, b: 1080, once: 920, door: '04', short: '單次碼用過了', note: '15:20 用掉了', say: '只能進一次的碼，15:20 用掉了', tell: '只能進一次的碼，15:20 用掉了。', did: '重發一張通行碼', big: '這張碼<br>已經用過', lead: '只能進一次的碼，<br>（姓名）15:20 進門時用掉了。', fix: ['重發一張', 'why:resend', 'paper-plane-tilt'],
      proof: { lo: 870, hi: 1110, nums: hours(15, 18), cols: 8, rows: [{ lab: '可以進', sub: '一次', spans: [[900, 920, 'past'], [920, 1080, 'other', '15:20 用掉了']], marks: [[920]] }, tap('15:41', { marks: [[941, 'no', '再刷一次']] })] },
      list: [['15:20', '從 04 進門，碼用掉了'], ['15:41', '在 04 再刷一次，沒有進門']] },
    /* 停用的人今天可能刷過好幾次，那一頁只寫「今天」 */
    revoked: { at: 943, any: 1, short: '已停用', note: '12/20 起暫停', say: '12/20 起停用了', tell: '他的碼 12/20 起停用了。', did: '恢復使用', big: '這張碼<br>停用了', lead: '（姓名）12/20 起暫停使用，<br>通行碼一起停用。', fix: ['恢復使用', 'person:resume', 'check'], time: '停用中',
      proof: { lo: 17, hi: 27, nums: [[18, '12/18'], [20, '12/20'], [22, '12/22'], [24, '12/24']], now: 25.66, nowText: '現在', cols: 10, rows: [{ lab: '可以進', spans: [[17, 20, 'past'], [20, 27, 'other', '12/20 起停用']] }, tap('今天', { marks: [[25.66, 'no']] })] },
      list: [['12/20', '由（姓名）暫停使用'], ['今天', '在 01 刷碼，沒有進門']] },
    /* 下面兩種沒有碼可以查，只在求助頁出現 */
    nophone: { at: 943, any: 1, who: '有人', reason: PHONE, more: 0, say: '他沒有刷碼，可能沒帶手機或沒電', tell: '他沒有刷碼，可能是沒帶手機或沒電。', first: '沒有刷碼，在門口進不去', did: `遠端開 01，理由是${PHONE}`, fix: ['核對他是誰', (v) => (v.ctxId === 'hotel' ? 'stays:guests' : 'person:doors'), 'identification-card'],
      proof: { lo: 915, hi: 990, nums: [[930, '15:30'], [960, '16:00']], cols: 5, rows: [{ lab: '他刷碼', spans: [[915, 990, 'other', '沒有刷過']] }, { lab: '按求助', sub: '15:44', marks: [[ASKED, 'help']] }] } },
    nocode: { at: 931, more: ['看這筆訂單', 'orders:missing'], say: '15:31 付了錢，通行碼沒發出去', tell: '他付了錢，通行碼還沒來。', first: '付了錢，通行碼沒發出去', fix: ['補發通行碼', { did: '補發通行碼', say: '通行碼傳到他的手機了' }, 'paper-plane-tilt'],
      proof: { lo: 915, hi: 990, nums: [[930, '15:30'], [960, '16:00']], cols: 5, rows: [{ lab: '付款', sub: '15:31', spans: [[931, 990, '', '收到 NT$ 200', '收到錢']] }, { lab: '通行碼', spans: [[931, 990, 'other', '還沒發出去']] }] } }
  };
  for (const [k, c] of Object.entries(cause)) cause[k] = { door: '01', reason: CODE, more: ['看詳細', 'why:' + k], ...(c.a ? { time: `今天 ${hm(c.a)}–${hm(c.b)}${c.once ? '，一次' : ''}` } : {}), ...c };
  cause.timeline = cause.expired;
  const proof = (k, now = N) => board({ now, end: 0, cls: 'big', ...cause[k].proof });
  const cure = (v, { fix: [t, to, i] }, kind) => (to.did ? solve(t, i, to, kind) : btn(t, { go: typeof to === 'function' ? to(v) : to, icon: i, kind }));
  /** 例外開門一定寫出是哪一扇 */
  const once = (c) => { const b = two(c.door !== '01' ? `只開 ${c.door} 這一次` : '只開這一次門', { go: 'remote:reason', icon: 'door-open' }); return c.also ? `<div class="pair">${b}${two(...c.also)}</div>` : b; };
  const whyPage = (k) => (v) => { const c = cause[k]; return { tone: c.tone || 'hold', back: ['再查一個', 'why:search'], big: c.big, lead: c.lead, foot: cure(v, c) + once(c), main: head('差在哪裡') + proof(k) + `<div class="cols"><div>${trail(c.list)}</div><div>${cardOf(k === 'timeline' ? 'expired' : k, { 是誰: `（姓名），${whose(v)}`, 能進的門: `${c.opens || c.door}（門名）`, 能進的時間: c.time, 誰發的: '（姓名）' })}</div></div>` }; };
  /**
   * 週四沒能進門的那一次：b 那張碼到期，at 刷碼，fix 幾點怎麼修的，back 幾點進門。住的地方那一次，跟手機「進出紀錄」寫的是同一次。
   * 早就處理好了，從那個人的紀錄點進來只給看，不再叫人延長
   */
  const slip = (v) => (/home|dorm/.test(v.ctxId) ? { b: 1140, at: 1152, fix: 1197, how: '重發一張通行碼', back: 1200 } : { b: 480, at: 498, fix: 508, how: '延長通行碼 1 小時', back: 510 });
  const before = (v) => {
    const s = slip(v), late = s.at - s.b, lo = s.b - 45, hi = s.back + 30, every = hi - lo > 120 ? 60 : 30, nums = []; for (let m = Math.ceil(lo / every) * every; m < hi; m += every) nums.push([m, hm(m)]);
    return { tone: 'end', back: ['他的進出', 'person:records'], eye: '12/24（四），01（門名）', big: `通行碼過期<br><span class="num">${late}</span> 分鐘`, lead: `${hm(s.at)} 刷碼沒有進門。<br>已經處理好，${hm(s.back)} 進去了。`, foot: two('看他最近進出', { go: 'person:records', icon: 'arrow-left' }),
      main: head('差在哪裡') + board({ lo, hi, nums, end: 0, cols: 9, cls: 'big', rows: [{ lab: '可以進', spans: [[lo, s.b, 'past', `到 ${hm(s.b)}`]] }, { lab: '他刷碼', sub: hm(s.at), spans: [[s.b, s.at, 'gap late', `晚了 ${late} 分`]], marks: [[s.at, 'no'], [s.back, '']] }] }) + trail([[hm(s.b), '通行碼到期'], [hm(s.at), '在 01 刷碼，沒有進門'], [hm(s.fix), `（姓名）${s.how}`], [hm(s.back), '再刷一次，從 01 進門']]) };
  };
  /**
   * 延長：從原來的迄再加一小時，已經過期的從現在算起；右邊那一端可以拖。門口求助的、通行碼那幾頁的，都用這一份。
   * to 延到幾點；range 拖的那條；rows 時刻表（下面可以多加幾列）；follow 拖的時候跟著改字
   */
  const stretch = ({ a, b }) => {
    const from = Math.max(b, N), to = Math.min(1440, from + 60), day = dayOf(a, to), room = day.hi - day.lo;
    return { to, range: HC.range({ lo: day.lo, hi: day.hi, a, b: to, step: room > 420 ? 120 : 60, snap: 15, least: from + 15 - a, hint: '右邊那一端可以拖' }),
      rows: (more = []) => board({ ...day, now: N, end: 0, cls: 'big', rows: [{ lab: '可以進', spans: [[a, b, b > N ? '' : 'past'], [b, to, 'plus', '多給的時間', '加長']] }, ...more] }),
      follow: (el, then) => { HC.bindRange(el, (_, t) => { const s = el.querySelector('.tb-track .plus').style, f = HC.fit('多給的時間', [b, t, 'plus'], N); s.width = `${((t - b) / room) * 100}%`; s.setProperty('--el', f.l); s.setProperty('--er', f.r); el.querySelector('.ans h1 .num').textContent = hm(t); then(t); }); el.querySelector('.range .grip').remove(); } };
  };
  Object.assign(HC.adm, { stretch, cutFor });
  /** 今天沒能進門的 5 次；停用那位 08:50 來過，之後才又按求助 */
  const miss = [['expired'], ['wrongdoor'], ['used'], ['early'], ['revoked', 530]].map(([k, at = cause[k].at]) => ({ k, at, door: cause[k].door, why: cause[k].short, note: cause[k].note }));
  HC.adm.miss = miss;
  const found = (v) => head('今天沒能進門的 5 次') + table(['時間', '誰', '門', '為什麼'], miss.map((m) => ({ c: [`<time>${hm(m.at)}</time>`, '（姓名）', m.door, m.why], go: 'why:' + m.k })), '105px 1fr 80px 1.4fr', '63px 80px 34px 1fr');
  put('why', {
    search: (v) => ({ tone: 'info', big: '誰進不去？', lead: '名字、電話末四碼、或大概幾點。', art: `<label class="seek">${icon('magnifying-glass', 'regular')}<input aria-label="查誰進不去" placeholder="例如 15:40"></label>`, foot: btn('查原因', { go: 'why:expired', icon: 'arrow-right' }), main: found(v) }),
    timeline: whyPage('timeline'), expired: (v) => (v.vars.past ? before : whyPage('expired'))(v), early: whyPage('early'), wrongdoor: whyPage('wrongdoor'), used: whyPage('used'), revoked: whyPage('revoked'),
    extend: () => { const c = cause.expired, s = stretch(c); return { tone: 'go', back: ['回原因', 'why:expired'], big: `延長到<br><span class="num">${hm(s.to)}</span>`, lead: '（姓名）原來的通行碼馬上能用，<br>不用重傳。', art: s.range, foot: solve('延長', 'check', { did: `延長通行碼到 ${hm(s.to)}`, until: hm(s.to), say: '延長了，他手上那張馬上能用' }), main: head('延長後') + s.rows([tap(hm(c.at), { marks: [[c.at, '', '再刷就能進']] })]) + trail([[hm(c.at), '在 01 刷碼，沒有進門'], ['現在', '延長後，他再刷一次就能進']]) }; },
    resend: (v) => { const c = cause.used; return { tone: 'go', back: ['回原因', 'why:used'], big: '重發一張<br>給（姓名）', lead: `一樣到 ${hm(c.b)}，只能進一次。<br>舊的那張 ${hm(c.once)} 用掉了。`, foot: solve('用 LINE 傳給他', 'paper-plane-tilt', { did: '重發一張通行碼', enter: c.door }), main: `<div class="cols show"><div>${head('他會收到的通行碼')}${card(v, { until: hm(c.b) })}</div><div>${head('這張碼')}<div class="facts">${row('能進的門', `${c.door}（門名）`)}${row('時間', `今天 ${hm(N)}–${hm(c.b)}`)}${row('原來那張', c.time.replace('今天 ', ''))}${row('傳到', '他的 LINE')}</div></div></div>` }; },
    allow: (v) => ({ tone: 'go', back: ['回原因', 'why:wrongdoor'], big: '讓他也能進<br>02（門名）', size: 'm', lead: '只加這一扇，時間照原來的 15:00–18:00。', foot: solve('加上 02', 'check', { did: '讓他也能進 02', enter: '02', say: '加上了，他手上那張馬上能開 02' }), main: head('（姓名）能進的門') + board({ lo: 840, hi: 1140, nums: hours(14, 19), now: N, cols: 5, end: 0, rows: [{ lab: '01', sub: '（門名）', spans: [[900, 1080, '', '本來就能進']] }, { lab: '02', sub: '（門名）', spans: [[900, 1080, 'plus', '要加上的']] }, { lab: '03', sub: '（門名）' }, { lab: '04', sub: '（門名）' }] }) })
  }, { mount(el, v, app) { const q = el.querySelector('.seek input'); if (q) q.onkeydown = (e) => { if (e.key === 'Enter') app.go('why', 'expired'); }; if (v.state === 'extend') stretch(cause.expired).follow(el, (t) => { Object.assign(el.querySelector('[data-did]').dataset, { did: `延長通行碼到 ${hm(t)}`, until: hm(t) }); }); }, act: settle });

  /* ───── 遠端開門：理由 → 確認是你 → 有沒有真的打開 ───── */
  const step = (n) => HC.progress(['選理由', '確認是你本人', '送出開門', '門真的打開'], n);
  /** 走錯門的人先列「走錯門了」；從「門」那頁來的還沒說要開哪一扇，要先選（03 斷線，不能遠端開） */
  const reasons = (v) => [...(v.job.cause === 'wrongdoor' ? [WRONG, PHONE] : [PHONE, CODE]), '送貨、搬東西', '其他'];
  const picks = (act, items, on, cls = '') => `<div class="picks ${cls}">${items.map((t) => `<button data-act="${act}" class="${t === on ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  /** 有人求助就回到他那裡；自己從「門」那頁要開的，就回門那一頁 */
  const ways = (v) => (v.job.asked ? { back: ['門口求助', 'help:new'], see: ['看門口的人', 'help:accepted', 'user'], end: ['他進去了，結束', 'help:done'] } : { back: ['全部的門', 'doors:list'], see: ['看每一扇門', 'doors:list', 'door'], end: ['好了', 'doors:last'] });
  const info = (v, n, screen) => head('走到哪一步') + `<div class="steps">${step(n)}</div><div class="cols show ${screen ? 'slim' : ''}"><div>${head('會留下的紀錄')}<div class="facts">${row('哪一扇門', v.job.door ? spot(v) : '還沒選')}${row('給誰', v.job.asked ? `（姓名），${whose(v)}` : '門口的人')}${row('誰開的', '你')}${row('理由', v.job.reason, { cls: 'why-now' })}${row('結果', ['還沒送出', '還沒送出', '', screen ? '等門回應' : '沒有收到回應', '15:46 打開'][n])}</div></div><div>${screen ? head('門機上會顯示') + gate(v, screen, { w: 246 }) : head('先這樣做') + '<ol class="todo3"><li>問門口的人，門開了沒。</li><li>還沒開，再送一次就好。</li><li>兩次都沒回應，看這扇門有沒有斷線。</li></ol>'}</div></div>`;
  put('remote', {
    reason: (v) => ({ tone: 'hold', back: ways(v).back, eye: v.job.door ? `遠端開 ${spot(v)}` : '遠端開哪一扇？', big: '為什麼<br>要開？', lead: v.job.cause === 'wrongdoor' ? '他的碼開的是 01，這次例外開 02。<br>會記下是你開的。' : '開一次，會記下是你開的。', art: (v.job.asked ? '' : picks('pickdoor', ['01', '02', '04'], v.job.door, 'three')) + picks('pickone', reasons(v), v.job.reason), foot: btn('下一步', { act: 'next' }), main: info(v, 0, 'call-accepted') }),
    verify: (v) => ({ tone: 'hold', back: ['改理由', 'remote:reason'], eye: `遠端開 ${spot(v)}`, big: '確認<br>是你本人', art: `<label class="fld"><span>你的登入密碼</span><input type="password" value="••••••••" aria-label="你的登入密碼"></label>`, foot: btn('開門', { go: 'remote:sent', act: 'send', icon: 'door-open', cls: 'risk' }) + two('不開了', { go: ways(v).back[1], icon: '' }), main: info(v, 1, 'call-accepted') }),
    sent: (v) => ({ tone: 'info', eye: spot(v), big: '已經送出，<br>等門回應', lead: '門還沒說它開了，先不要跟對方說可以進。', art: '<div class="pulse"><i></i><i></i><i></i></div>', foot: ((s) => two(s[0], { go: s[1], icon: s[2] }))(ways(v).see), main: info(v, 3, 'lk-wait') }),
    opened: (v) => ({ tone: 'go', eye: spot(v), big: '門打開了', lead: '15:46 打開。有沒有人走進去，門機不一定知道，請跟對方確認。', foot: btn(ways(v).end[0], { go: ways(v).end[1], icon: 'check' }), main: info(v, 4, whose(v) === '訪客' ? 'pass-visitor' : 'pass-qr') }),
    unknown: (v) => ({ tone: 'hold', eye: spot(v), big: '不確定<br>有沒有開', lead: '30 秒沒有收到門的回應。先問門口的人，不要一直重按。', foot: btn('問他門開了沒', { act: 'call', icon: 'phone' }) + two('再送一次', { go: 'remote:reason', icon: 'arrows-clockwise' }), main: info(v, 3) })
  }, { act: { send: (app) => setTimeout(() => { if (app.el.firstChild && app.s.page === 'remote' && app.s.state === 'sent') app.go('remote', 'opened'); }, 2800), call: settle.call, next: (app) => (app.job.door ? app.go('remote', 'verify') : say(app, '先選要開哪一扇門')),
    pickdoor: (app, b) => { app.job.door = b.textContent; app.draw(true); },
    pickone: (app, b) => { app.job.reason = b.textContent; b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); app.el.querySelector('.why-now .rv').textContent = b.textContent; } } });

  /* ───── 門 ───── */
  const doorViews = (v) => views(v, [['list', '全部'], ['last', '最近進出'], ['offline', '斷線'], ['closed', '暫停使用'], ['notice', '現場告示']]);
  const tools = `<div class="tools">${[['theme:choose', 'paint-brush', '門口的樣子'], ['device:status', 'wrench', '門機維護'], ['remote:reason', 'door-open', '遠端開門']].map(([g, i, t]) => `<button data-go="${g}">${icon(i, 'light')}${t}</button>`).join('')}</div>`;
  /** 每扇門掛的主題；01 跟這個場所預設的一樣 */
  const looks = (v) => [v.theme, ...['jelly', 'dots', 'ticket', 'lantern'].filter((t) => t !== v.theme && HT.themes[t])].slice(0, 4);
  const oneDoor = (v, screen) => gate(v, screen, { w: v.mobile ? 118 : 150, cls: 'side' });
  put('doors', {
    list: (v) => ({ tone: 'go', big: '<span class="num">4</span> 扇門', lead: cutOff(v) ? `3 扇正常，1 扇斷線 ${cutFor(v)} 分鐘。` : '4 扇都正常。', art: tools, main: doorViews(v) + doorBoard(v, { off: 1 }) + doorKeys({ off: 1 }) + `<div class="gates">${track.map((d, i) => [d, i, d.off && cutOff(v)]).map(([d, i, cut]) => gate(v, cut ? 'idle-offline' : 'idle', { w: v.mobile ? 132 : 142, theme: looks(v)[i], go: cut ? 'doors:offline' : 'doors:online', cap: `<b>${d.lab}</b>（門名）<em>${d.off && v.vars.restored ? `${v.vars.restored} 恢復連線` : cut ? `<b class="todo">斷線 ${cutFor(v)} 分</b>` : `${HT.themes[looks(v)[i]].name}，開了 ${d.marks.length} 次`}</em>` })).join('')}</div>` }),
    online: (v) => ({ tone: 'go', back: ['全部的門', 'doors:list'], eye: '01（門名）', big: '正常', lead: '現在連著線，<br>今天開了 9 次。', side: oneDoor(v, 'idle'), art: tools, main: head('今天') + board({ lo: 480, hi: 1080, nums: dayNums, now: N, cols: 5, end: 0, cls: 'line', rows: [{ lab: '刷碼', marks: track[0].marks.filter((_, i) => i % 3) }, { lab: '刷臉', marks: track[0].marks.filter((_, i) => !(i % 3)) }, { lab: '沒能進門', marks: miss.filter((m) => m.door === '01').map((m) => [m.at, 'no']) }] }) + head('最近進出', ['全部紀錄', 'records:list']) + `<div class="evts">${calm.filter((_, i) => flow[i][1] === '01').slice(0, 4).join('')}</div>` }),
    offline: (v) => ({ tone: 'hold', back: ['全部的門', 'doors:list'], eye: '03（門名）', big: `斷線<br><span class="num">${cutFor(v)}</span> 分`, lead: `拿到的通行碼照常能進。<br>${hm(OFF)} 以後才停用的，在這裡還刷得進去，請先派人看著。`, side: oneDoor(v, 'idle-offline'), band: { lo: 900, hi: 960, fine: 24, major: 6, nums: [[915, '15:15'], [930, '15:30']], now: v.now, spans: [[900, OFF], [OFF, v.now, 'other', '沒有連線']], clear: 12 }, foot: btn('看門機狀況', { go: 'device:status', icon: 'wrench' }) + two('通知現場的人', { act: 'tell', icon: 'bell' }), main: head('現在什麼能用、什麼不能用') + `<div class="twocol"><div class="good"><h3>${icon('check', 'bold')}照常能用</h3><p>已經拿到的通行碼</p><p>${wayOut(v)}</p></div><div class="bad"><h3>${icon('x', 'bold')}要等它恢復</h3><p>刷臉進門</p><p>遠端開門</p><p>停用通行碼，門上還沒收到</p></div></div>` + head('可以先試的三件事') + `<ol class="todo3"><li>看門機螢幕亮不亮，不亮先查電源。</li><li>同一層的其他設備有沒有網路。</li><li>都正常，重新開機一次。</li></ol>` }),
    last: (v) => ({ tone: 'go', big: '最近<br>誰進出', lead: `最後一位 15:05 從 01 進門。`, main: doorViews(v) + `<div class="evts">${calm.slice(0, 13).join('')}</div>` }),
    closed: (v) => ({ tone: 'end', back: ['全部的門', 'doors:list'], eye: '04（門名）', big: '暫停<br>使用', lead: '18:00 恢復。', side: oneDoor(v, 'ud-idle'), band: { lo: 840, hi: 1140, fine: 60, major: 12, nums: hours(14, 19), now: N, spans: [[900, 1080, 'other', '暫停']] }, foot: btn('現在就恢復', { act: 'open', icon: 'check' }), main: doorViews(v) + `<div class="twocol"><div class="bad"><h3>${icon('x', 'bold')}先不能用</h3><p>從這扇門進來，刷臉和通行碼都一樣</p></div><div class="good"><h3>${icon('check', 'bold')}照常能用</h3><p>從裡面開門出去</p><p>其他 3 扇門</p></div></div>` + head('要讓大家知道的話') + `<div class="facts">${row('門機上寫', '暫停使用，請聯絡' + v.ctx.helper)}${row('通行碼上寫', '請走 01（門名）')}${row('誰設定的', '（姓名），今天 15:00')}</div>` }),
    notice: (v) => ({ tone: 'info', big: '門旁邊<br>要貼什麼', lead: '沒電、斷網、沒人接的時候，看告示就知道怎麼辦。', foot: btn('印出來', { act: 'print', icon: 'printer' }), main: doorViews(v) + `<div class="poster"><h3>進不去的時候</h3><ol><li><span>打開 LINE 上的通行碼，按「進不去？」</span></li><li><span>打給值班人員<b>（電話）</b></span></li><li><span>沒人接，照這裡的備用方式：<b>（現場填寫）</b></span></li></ol><p>要出去的時候，直接開門就好。</p></div>` })
  }, { act: { open: (app) => { app.go('doors', 'online'); say(app, '04 恢復使用'); }, print: (app) => say(app, '示範：會開啟列印') } });

  /* ───── 人員 ───── */
  /**
   * doors 能進的門；a、b 一天裡幾點到幾點；until 清單上寫的，when 他的頁上寫的（不寫＝同一句）；last 最近一次進門；off 停用中，seen 停用前最後一次。
   * 第一位的碼和紀錄比較多，寫在 person 那幾頁；其他人只有一張碼
   */
  const people = [
    { doors: ['01', '02', '03'], until: '一直有效', last: 905 }, { doors: ['01'], a: 360, b: 1320, always: 1, until: '一直有效', last: 898 }, { doors: ['01'], a: 900, b: 1080, until: '今天 18:00', when: '今天 15:00–18:00', last: 920 },
    { doors: ['01', '03'], a: 780, b: 1020, until: '每週五 13–17', when: '每週五 13:00–17:00', last: 782 }, { doors: ['04'], a: 480, b: 1080, until: '12/28', when: '每天 08:00–18:00，到 12/28' }, { doors: ['01', '02'], until: '停用', off: 1, seen: '12/19' }
  ];
  const kinds = { worksite: ['師傅', '主管', '臨時', '廠商'], office: ['員工', '訪客', '廠商', '管理員'], dorm: ['住宿生', '管理員', '訪客', '廠商'], hotel: ['房客', '房務', '櫃台', '廠商'], home: ['住戶', '家人', '訪客', '清潔'], cowork: ['會員', '單次客', '訪客', '人員'], gym: ['會員', '教練', '單次客', '人員'], venue: ['會員', '單次客', '人員', '廠商'], event: ['來賓', '主辦人', '廠商', '人員'], other: ['成員', '月票', '訪客', '人員'] };
  /** 剛剛暫停或停用的是名單上第一位 */
  const roster = (v) => (v.vars.member ? [{ ...people[0], off: 1, ...{ gone: { until: '停用', go: 'person:gone' }, paused: { until: '暫停' } }[v.vars.member] }, ...people.slice(1)] : people);
  const pTable = (v, rows) => table(['名字', '身分', '能進的門', '用到', '最近進出'], rows.map((r, i) => ({ c: ['<b>（姓名）</b>', kinds[v.ctxId][i % 4], r.doors.join('、'), r.until, r.last ? hm(r.last) : r.seen || '—'], go: r.go || (r.off ? 'person:resume' : 'person:doors'), attr: i && !r.off ? hold({ whom: i }) : '', cls: r.off ? 'dim' : '' })), '1.2fr .8fr 1fr 1fr .8fr');
  const pViews = (v) => views(v, [['list', '全部'], ['soon', '快到期 3'], ['review', `要處理 ${v.vars.joined ? 1 : 2}`], ['vendors', '外來廠商']]);
  const find = `<label class="find">${icon('magnifying-glass', 'regular')}<input aria-label="找人" placeholder="找名字、身分或哪扇門"></label>`;
  const share = (v) => `<div class="share">${kinds[v.ctxId].map((k, i) => `<div style="--p:${[62, 21, 12, 5][i]}"><b class="num">${[79, 27, 16, 6][i]}</b>${k}</div>`).join('')}</div>`;
  /** 示範的這個人能進前三扇；off＝停用中 */
  const REACH = HC.memberHours.length;
  const slots = (v, i, off) => {
    if (i >= REACH) return [];
    const [a, b] = HC.memberHours[i];
    return [[a, b, off ? 'other at0' : '', v.mobile ? `${a / 60}–${b / 60}點` : `${hm(a)}–${hm(b)}`]];
  };
  put('people', {
    list: (v) => ({ tone: 'go', big: `<span class="num">${v.vars.member ? 127 : 128}</span><br>位可以進門`, art: share(v), foot: btn('加人', { go: 'people:invite', icon: 'user-plus' }) + quiet('一次匯入很多人', { go: 'import:file' }), main: pViews(v) + find + pTable(v, roster(v)) + quiet('看更多人', { act: 'more', icon: 'caret-down', cls: 'more' }) }),
    invite: (v) => ({ tone: 'info', back: ['全部的人', 'people:list'], big: '加一位', lead: '傳連結給他，他自己填名字和電話，不用下載 App。', art: `<div class="qrbox">${HT.qrSVG('HUTONG-DEMO-JOIN', { fg: '#111' })}</div>`, foot: btn('用 LINE 傳連結', { act: 'sent', icon: 'paper-plane-tilt' }), main: head('他是誰') + `<div class="picks light">${kinds[v.ctxId].map((k, i) => `<button data-act="pickone" class="${i ? '' : 'on'}">${k}</button>`).join('')}</div>` + head('能進哪些門、什麼時候') + board({ lo: 360, hi: 1320, nums: hours(6, 22, 4), cols: 4, lab: 118, end: 90, rows: track.map((d, i) => ({ lab: d.lab, sub: d.sub, spans: slots(v, i), end: i < REACH ? '可以進' : '不能進' })) }) }),
    soon: (v) => ({ tone: 'hold', big: '<span class="num">3</span> 位<br>快到期', lead: '到期前 LINE 會自動提醒他們。', foot: btn('一起延長一個月', { act: 'renew', icon: 'arrows-clockwise' }), main: pViews(v) + board({ lo: 24, hi: 36, nums: [[28, '12/28'], [32, '1/1'], [36, '1/5']], now: 25.65, nowText: '今天', cols: 3, lab: 130, end: 110, rows: [['（姓名）', 28], ['（姓名）', 30], ['（姓名）', 33]].map(([n, d]) => ({ lab: n, spans: [[25, d, '']], end: `還有 ${d - 25} 天`, go: 'person:doors' })) }) }),
    review: (v) => ({ tone: 'hold', big: `<span class="num">${v.vars.joined ? 1 : 2}</span> 位<br>要你看一下`, main: pViews(v) + table(['誰', '什麼事', ''], [...(v.vars.joined ? [] : [{ c: ['<b>（姓名）</b>', '申請加入，資料對得上', hm(HC.asked)], go: 'requests:pending' }]), { c: ['<b>（姓名）</b>', '申請刪除自己的資料', '昨天'], go: 'person:revoke' }], '1fr 2fr 90px') }),
    vendors: (v) => ({ tone: 'go', big: '外來廠商<br><span class="num">2</span> 家', foot: btn('給廠商一張限時的碼', { go: 'codes:issue', icon: 'plus' }), main: pViews(v) + board({ lo: 480, hi: 1080, nums: hours(8, 18, 2), now: N, cols: 5, lab: 150, end: 120, rows: [{ lab: '（公司）', sub: '電梯保養', spans: [[780, 960, '', '13:00–16:00']], marks: [[786]], end: '在裡面' }, { lab: '（公司）', sub: '送貨', spans: [[600, 660, 'past']], marks: [[604], [641, 'out']], end: '離開了' }] }) })
  }, { act: { sent: (app) => say(app, '已經送出'), renew: (app) => { app.go('people', 'list'); say(app, '3 位都延長了一個月'); }, pickone: (app, b) => { b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); },
    more: (app, b) => { const t = app.el.querySelector('.tbl'); [...t.querySelectorAll('button.tr')].slice(0, 6).forEach((r) => t.append(r.cloneNode(true))); if (t.children.length > 18) b.remove(); } },
  mount(el) { const f = el.querySelector('.find input'); if (f) f.oninput = () => el.querySelectorAll('button.tr').forEach((r) => { r.hidden = !r.textContent.includes(f.value.trim()); }); } });

  const who = (v) => kinds[v.ctxId][0];
  /** off(i)＝第 i 扇門收到停用了；ends 右邊要寫別的字 */
  const access = (v, off = () => 0, ends = []) => board({ lo: 360, hi: 1320, nums: hours(6, 22, 4), now: v.now, cols: 4, lab: 118, end: 90, rows: track.map((d, i) => ({ lab: d.lab, sub: d.sub, spans: slots(v, i, off(i)), end: ends[i] || (i < REACH ? (off(i) ? '停用' : '可以進') : '不能進') })) });
  const pv = (v) => views(v, [['doors', '能進哪些門'], ['codes', '手上的碼'], ['records', '最近進出']]);
  /** 住的地方是早上出門、晚上回來；上班的地方反過來；旅宿和活動的人今天才來。最後一格寫了字，那天就有一次沒能進門 */
  const week = (v) => {
    const s = slip(v), thu = `${hm(s.at)} 沒進去`; if (/hotel|event/.test(v.ctxId)) return [['今天', [[v.ctxId === 'event' ? 939 : 905]]]];
    return /home|dorm/.test(v.ctxId)
      ? [['今天', [[505, 'out'], [760]]], ['週四', [[490, 'out'], [s.at, 'no'], [s.back]], thu], ['週三', [[498, 'out'], [1115]]], ['週二', [[495, 'out'], [1090], [1230, 'out'], [1260]]], ['週一', [[500, 'out'], [1130]]]]
      : [['今天', [[505], [725, 'out'], [782]]], ['週四', [[s.at, 'no'], [s.back], [1085, 'out']], thu], ['週三', [[498], [1092, 'out']]], ['週二', [[495], [1090, 'out']]], ['週一', [[500], [1100, 'out']]]];
  };
  const weekLead = (v) => { const w = week(v), all = w.flatMap(([, m]) => m), n = all.filter((m) => !m[1]).length, no = all.filter((m) => m[1] === 'no').length; return `${w.length > 1 ? '這週' : '今天'}進門 ${n} 次，${no ? `${no} 次沒能進門` : '都很順利'}。`; };
  /** 這個人自己的身分、那張碼、用到什麼時候；訪客碼只有住的地方和辦公室的人發得出去 */
  const self = (v) => HT.stories[v.ctxId].roles.find((r) => r.name === who(v));
  const own = (v) => (v.ctxId === 'event' ? hoursOf(self(v)) : {}), gives = (v) => /home|dorm|office/.test(v.ctxId);
  const until = (v) => { const { a, b } = own(v); return a ? [`今天 ${hm(a)}–${hm(b)}`, `${hm(b)} 前都可以`] : v.ctxId === 'hotel' ? ['用到 12/27', '12/27 11:00 前都可以'] : ['一直有效', '今天整天都可以']; };
  /** 從「為什麼進不去」或人員名單點過來的那一位（vars.whom）：他只有一張碼，能進的門、碼、紀錄三頁都從這裡來 */
  const them = (v) => {
    const k = v.vars.whom, c = cause[k], p = people[k];
    if (p) return { ...p, name: kinds[v.ctxId][k % 4], when: p.when || p.until, s: 'active', free: 1, say: '使用中', marks: p.last ? [[p.last]] : [], back: ['全部的人', 'people:list'] };
    if (!c) return null;
    const { id, name } = atDoor(v), s = { expired: 'expired', used: 'used' }[k] || 'active', say = { expired: `${hm(c.b)} 過期`, used: `${hm(c.once)} 用掉了` }[k] || (c.a > N ? `${hm(c.a)} 才能進` : '使用中');
    return { id, name, doors: [c.opens || c.door], a: c.a, b: c.b, when: c.time, s, say, marks: [...(c.once ? [[c.once]] : []), [c.at, 'no']], end: c.short, go: 'why:' + k, back: ['回原因', 'why:' + k], note: c.seen, at: c.once, no: s === 'expired' ? c.at : undefined };
  };
  const oneOf = {
    doors: (v, t) => ({ lead: `能進 ${t.doors.join('、')}，<br>${t.when}。`, main: pv(v) + board({ lo: 360, hi: 1320, nums: hours(6, 22, 4), now: v.now, cols: 4, lab: 118, end: 118, rows: track.map((d) => { const on = t.doors.includes(d.lab); return { lab: d.lab, sub: d.sub, spans: on ? [[t.a, t.b, t.s === 'active' ? '' : 'past', `${hm(t.a)}–${hm(t.b)}`, `到 ${hm(t.b)}`]] : [], end: !on ? '不能進' : t.say === '使用中' ? '可以進' : t.say }; }) }) }),
    codes: (v, t) => ({ lead: '手上有 1 張碼。', main: pv(v) + table(['碼', '門', '時間', '狀況'], [{ c: ['<b>通行碼</b>', t.doors.join('、'), t.when, t.say], go: 'codes:' + t.s, attr: t.code }], '1fr .8fr 1.6fr 1.2fr') + head('他手機上看到的') + card(v, { state: t.s === 'active' ? (t.a > N ? 'early' : 'ok') : t.s, from: hm(t.a), until: hm(t.b), ...(t.always ? { sub: '今天整天都可以' } : {}) }) }),
    records: (v, t) => ({ lead: t.end ? '今天有 1 次沒能進門。' : t.last ? `今天 ${hm(t.last)} 進門。` : '今天還沒有來。', main: pv(v) + board({ lo: 360, hi: 1440, nums: hours(6, 24, 6), cols: 3, lab: 90, end: 130, cls: 'line', rows: [{ lab: '今天', marks: t.marks, end: t.end ? `<b class="todo">${t.end}</b>` : '', go: t.go }] }) + key(['in', '進門'], ...(t.end ? [['no', '沒能進門']] : [])) })
  };
  /** 沒有指定看誰，就是名單上的第一位 */
  const seen = (page, first) => (v) => {
    const t = them(v); if (!t) return first(v);
    t.code = codeOf(t.id, { name: t.name, s: t.s, a: t.a, b: t.b, always: t.always, free: t.free, doors: t.doors, at: t.at, no: t.no, note: t.note });
    return { tone: t.s === 'active' ? 'go' : 'hold', back: t.back, eye: t.name, big: '（姓名）', foot: btn('看他的通行碼', { go: 'codes:' + t.s, icon: 'qr-code', attr: t.code }), ...oneOf[page](v, t) };
  };
  /** 有人在門口沒帶手機，從求助頁過來核對是誰，核對完要回得去 */
  const checking = (v) => v.job.asked && lost(v) && !v.job.did, personBack = (v) => (checking(v) ? ['門口求助', 'help:new'] : ['全部的人', 'people:list']);
  const personFoot = `<div class="pair">${two('暫停', { go: 'person:pause', icon: 'pause' })}${two('停用', { go: 'person:revoke', icon: 'prohibit' })}</div>`;
  put('person', {
    doors: seen('doors', (v) => ({ tone: 'go', back: personBack(v), eye: who(v), big: '（姓名）', lead: checking(v) ? '他說的名字、電話，<br>跟這裡一樣才開門。' : '現在可以進 01、02、03。<br>沒有登記臉部，用通行碼。', foot: checking(v) ? btn(`只開 ${v.job.door} 這一次`, { go: 'remote:verify', icon: 'door-open' }) : btn('改能進的門和時間', { act: 'edit', icon: 'pencil-simple' }) + personFoot, main: pv(v) + access(v) + head('聯絡') + `<div class="facts">${row('電話', '（電話）')}${row('LINE', '已經連結')}${row('加入', '9/14，（姓名）同意的')}</div>` })),
    codes: seen('codes', (v) => { const mine = codeOf(self(v).id, own(v)), gave = gives(v) ? [{ c: ['<b>給訪客（姓名）</b>', '01、02、03', '今天 15:00–18:00', '還沒用'], go: 'codes:active', attr: codeOf('visitor', { a: 900, b: 1080 }) }, { c: ['<b>給訪客（姓名）</b>', '01、02、03', '今天 13:30–15:30', '過期，沒有來'], go: 'codes:expired', cls: 'dim', attr: codeOf('visitor', { a: 810, b: 930, s: 'expired' }) }] : [];
      return { tone: 'go', back: ['全部的人', 'people:list'], eye: who(v), big: '（姓名）', lead: `手上有 ${gave.length || 1} 張能用的碼。`, foot: btn('重發一張', { go: 'codes:resend', icon: 'paper-plane-tilt', attr: mine }) + personFoot, main: pv(v) + table(['碼', '門', '時間', '狀況'], [{ c: ['<b>自己的通行碼</b>', '01、02、03', until(v)[0], '使用中'], go: 'codes:active', attr: mine }, ...gave], '1.4fr .8fr 1.4fr 1fr') + head('他自己的這張，手機上看到的') + card(v, { sub: until(v)[1] }) }; }),
    records: seen('records', (v) => ({ tone: 'go', back: ['全部的人', 'people:list'], eye: who(v), big: '（姓名）', lead: weekLead(v), foot: personFoot, main: pv(v) + board({ lo: 360, hi: 1440, nums: hours(6, 24, 6), cols: 3, lab: 90, end: 130, cls: 'line', rows: week(v).map(([d, m, e]) => ({ lab: d, marks: m, end: e ? `<b class="todo">${e}</b>` : '', go: e ? 'why:expired' : '', attr: e ? hold({ past: 1 }) : '' })) }) + key(['in', '進門'], ['out', '出門'], ['no', '沒能進門']) })),
    pause: (v) => ({ tone: 'hold', back: ['（姓名）', 'person:doors'], big: '暫停<br>（姓名）？', lead: '先不能進門，之後可以恢復。人還在裡面的話，照常能出來。', foot: btn('暫停', { go: 'person:resume', icon: 'pause', cls: 'risk', attr: hold({ member: 'paused' }) }) + two('不要', { go: 'person:doors', icon: '' }), main: head('暫停後') + `<div class="twocol"><div class="bad"><h3>${icon('x', 'bold')}馬上停掉</h3><p>自己的通行碼、刷臉</p>${gives(v) ? '<p>他發出去、還沒用的訪客碼 1 張</p>' : ''}</div><div class="good"><h3>${icon('check', 'bold')}不受影響</h3><p>出門</p><p>過去的進出紀錄</p></div></div>` + `<p class="warn">${icon('warning', 'regular')}03 現在斷線，要等它恢復才會知道他被暫停。</p>` }),
    revoke: (v) => ({ tone: 'hold', back: ['（姓名）', 'person:doors'], big: '停用<br>（姓名）？', lead: '不能再進門，臉部資料一起刪除。要再用得重新加入。', foot: btn('停用', { go: 'person:gone', icon: 'prohibit', cls: 'risk' }) + two('先暫停就好', { go: 'person:pause', icon: 'pause' }), main: head('停用後') + `<div class="twocol"><div class="bad"><h3>${icon('x', 'bold')}不能復原</h3><p>通行碼、臉部資料</p>${gives(v) ? '<p>他發出去的訪客碼</p>' : ''}</div><div class="good"><h3>${icon('check', 'bold')}會留著</h3><p>過去的進出紀錄，依規定保存</p><p>還沒付清的費用</p></div></div>` + `<p class="warn">${icon('warning', 'regular')}03 現在斷線，要等它恢復才會停。</p>` }),
    /* 停用是一扇一扇收到的：斷線的那扇還進得去，不能一句「已經停用」帶過 */
    gone: (v) => (did(v.app, { member: 'gone' }), { tone: 'hold', back: ['全部的人', 'people:list'], eye: `（姓名），${who(v)}`, big: '01、02<br>已經停用', lead: '03 斷線中，舊碼還刷得進去。<br>請先派人看著。', foot: btn('通知現場的人', { act: 'tell', icon: 'bell' }) + two('看 03 的狀況', { go: 'doors:offline', icon: 'door' }), main: head('每扇門收到了沒') + access(v, (i) => i < 2, ['停了', '停了', '<b class="todo">還進得去</b>']) + `<div class="twocol"><div class="good"><h3>${icon('check', 'bold')}已經停掉</h3><p>01、02 的通行碼和刷臉</p>${gives(v) ? '<p>他發出去的訪客碼</p>' : ''}</div><div class="bad"><h3>${icon('x', 'bold')}03 還差一步</h3><p>恢復連線，就會自動停</p></div></div>` }),
    resume: (v) => ({ tone: 'info', back: ['全部的人', 'people:list'], eye: `${who(v)}，暫停中`, big: '讓（姓名）<br>恢復使用', lead: '12/20 起暫停。<br>恢復後，原來的通行碼馬上能用。', foot: btn('恢復', { act: 'back', icon: 'check' }) + quiet('維持暫停', { go: 'people:list' }), main: head('恢復後能進的門') + access(v, () => 1) + head('之前為什麼暫停') + `<div class="facts">${row('原因', '費用還沒付')}${row('誰處理的', '（姓名），12/20')}${row('現在', '已經付清')}</div>` })
  }, { act: {
    edit: (app) => { const s = app.sheet('（姓名）能進的門和時間', `<div class="picks light">${track.map((d, i) => `<button data-act="pickmany" class="${i < REACH ? 'on' : ''}" aria-pressed="${i < REACH}">${d.lab}</button>`).join('')}</div>${HC.range({ lo: 360, hi: 1320, a: 480, b: 1080, step: 240, snap: 30 })}${btn('存起來', { act: 'saved', icon: 'check' })}`); HC.bindRange(s); },
    pickmany: (app, b) => b.setAttribute('aria-pressed', b.classList.toggle('on')),
    saved: (app) => { app.closeSheet(); say(app, '改好了，馬上生效'); }, back: (app) => { did(app, { member: null }); app.go('person', 'doors'); say(app, '（姓名）可以進門了'); } } });

  /** miss＝名單上找不到他 */
  const form = (v, miss) => { const unit = { dorm: '寢室', home: '戶號' }[v.ctxId] || '單位'; return head('他填的資料') + `<div class="facts">${row('名字', '（姓名）')}${row('電話', '（電話）')}${row(unit, `（${unit}），${miss ? '<b class="todo">名單上沒有這個人</b>' : '名單上有這個人'}`)}${row('怎麼來的', '掃門旁的 QR')}</div>`; };
  put('requests', {
    pending: (v) => ({ tone: 'info', back: ['人員', 'people:list'], eye: `${hm(HC.asked)} 送出`, big: `（姓名）<br>想加入`, lead: '填的資料和名單對得上。', foot: btn('同意', { go: 'requests:approved', icon: 'check' }) + two('不同意', { act: 'match', go: 'requests:denied', icon: 'x' }), main: form(v) + head('同意後能進的門') + access(v) }),
    approved: (v) => (did(v.app, { joined: 'yes' }), { tone: 'go', back: ['人員', 'people:list'], big: '（姓名）<br>可以進了', lead: '通行碼已經傳到他的 LINE。', foot: two('看這個人', { go: 'person:doors', icon: 'user' }), main: form(v) + head('能進的門') + access(v) }),
    /* 從「想加入」按過來的，資料本來就對得上（vars.match＝1），理由不能寫對不上 */
    denied: (v) => (did(v.app, { joined: 'no' }), { tone: 'end', back: ['人員', 'people:list'], big: '沒有同意', lead: `他會看到你寫的原因，${v.vars.match ? '之後還能再送' : '可以改好再送一次'}。`, art: `<label class="fld"><span>告訴他原因</span><input value="${v.vars.match ? `請先跟${v.ctx.helper}說一聲` : '資料和名單對不上'}" aria-label="告訴他原因"></label>`, foot: btn('傳給他', { act: 'done', icon: 'paper-plane-tilt' }) + two('改成同意', { go: 'requests:approved', icon: 'check' }), main: form(v, !v.vars.match) })
  }, { act: { match: (app) => { app.s.vars = { ...app.s.vars, match: 1 }; }, done: (app) => { app.go('people', 'list'); say(app, '已經通知對方'); } } });
})();
