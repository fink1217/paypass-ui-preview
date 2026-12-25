/*
 * 手機頁與後台共用的底：畫面切換、時間帶、按鈕、小窗。
 * 頁面定義放 HC.phone[頁代號] 與 HC.admin[頁代號]＝{ render(v) 回傳 HTML, mount?(el, v, app) 回傳清理函式, act?:{動作名(app, 按鈕)} }。
 * 代號與狀態照 kit/stories.js 的 HT.pages。圖檔路徑一律從根目錄算（assets/…）；從子資料夾開的頁面先設 window.HC_ROOT='../'。
 *
 *   const p = new HT.Phone(el, { ctx:'home', role:'resident', theme:'dusk', page:'pass', state:'ok' });
 *   p.go('help', 'expired');  p.set({ theme:'dots' });  p.destroy();
 *
 * 畫面裡的按鈕：data-go="頁:狀態" 換頁；data-act="名稱" 執行該頁的 act；data-close 關小窗；data-back 上一頁。
 */
(function () {
  'use strict';
  const HT = (window.HT = window.HT || {}), HC = (window.HC = { phone: {}, admin: {} });
  const root = window.HC_ROOT || '';
  const pad = (n) => String(n).padStart(2, '0');
  /** 分鐘 → 15:45 */
  HC.hm = (m) => (m === 1440 ? '24:00' : `${pad(Math.floor(m / 60) % 24)}:${pad(Math.floor(m % 60))}`);
  /** 15:45 → 分鐘 */
  HC.min = (t) => { const [h, m] = String(t).split(':'); return +h * 60 + +m; };
  HC.icon = (name, weight) => HT.icon(name, weight || 'regular');
  HC.brand = () => `<span class="brand"><img src="${root}assets/brand/hutong-wordmark-mono-black.svg" alt="虎通"><img src="${root}assets/brand/paypass-mono-black.svg" alt="PAYPASS"></span>`;
  /** 按鈕；o：{go, act, icon, kind:'primary|secondary|plain', cls, attr} */
  HC.btn = (text, o = {}) => `<button class="${o.kind || 'primary'} ${o.cls || ''}" ${o.go ? `data-go="${o.go}"` : ''} ${o.act ? `data-act="${o.act}"` : ''} ${o.attr || ''}>${text}${o.icon === '' ? '' : HC.icon(o.icon || 'arrow-right', 'bold')}</button>`;
  HC.pick = (key, items, value, label) => `<label class="pick"><select aria-label="${label}" data-pick="${key}">${Object.entries(items).map(([k, n]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${n}</option>`).join('')}</select>${HC.icon('caret-down', 'bold')}</label>`;
  HC.progress = (lines, done) => `<ol class="progress" aria-live="polite">${lines.map((l, i) => `<li class="${i < done ? 'done' : ''}">${l}</li>`).join('')}</ol>`;

  /*
   * 斷行：一個詞、數字和單位、時間、門名都不拆成兩行，每行字數接近。
   * base.css 先規定「字和字中間不能斷」，這裡再在詞和詞中間放 <wbr>，告訴瀏覽器哪裡可以斷；數字和單位包成 <nobr>。
   * 只多標籤、不改字，搜尋、比對、朗讀都和原本一樣。手機和後台的按鈕、時間帶、時刻表、門機和通行碼不碰。
   */
  const UNIT = /(?:[在從到開] )?\d{2}（[^（）]{1,6}）|NT\$ ?[\d,]+|(?:(?:今天|明天|昨天|每?週.) ?)?(?:\d{1,2}:\d\d(?:[–-]\d{1,2}:\d\d)?|\d{1,2}[–-]\d{1,2}(?!\/))|\d{1,2}\/\d{1,2}(?:[–-]\d{1,2}\/\d{1,2})?|\d+ 月 \d+ 日|(?:第 ?)?\d[\d,.]* ?(?:小時|分鐘|分|秒|位|扇|間|張|次|筆|天|晚|個月|個|月|日|號|年|度|台|家|項|列|組|床|則|元|件|班|點|顆|步|人|吋|%)|[A-Z] (?:班|床|欄)|LINE Pay|QR Code/g;
  const ONLY = new RegExp(`^(?:${UNIT.source})$`);
  /** 瀏覽器的斷詞會切錯的詞；第一個是「一顆一顆」「一位一位」這種疊字 */
  const WORDS = /一([\u3400-\u9fff])一\1|虎通|通行[碼證]|(?:訪客|臨時|單次|驗證)碼|掃碼圈|值班電話|(?:值班|服務|管理)人?員|進不去|[對找看收等來]不[上到及]|[對看找]得[上到]|不一定|沒有人|沒人接|怎麼辦|[這那]一?(?:扇門|張碼|分鐘|段時間|間房|條線)|一條線|[這上下]個月|一個月|出現|空出來|場館|關門|開門|[進出]門|門[機內外口旁上]|刷臉|藍圈|大家|照常|打開|[裡外後前]面|已經|還沒|還在|才[會能]|不[會能用要]|沒有|可以|需要|怎麼|什麼|哪[裡一]|多久/g;
  const HAN = /^[\u3400-\u9fff]/, HEAD = /^[不沒再又也都就才很最更只先要會能可在從到把被跟和用給讓為這那每第兩幾各本該請已還太是等按剩共約或與及並若如叫幫替由]$/, TAIL = /^(?:[的了嗎呢吧著].*|[過裡上下中內外後前時得地個張扇位間筆次天台家頁欄列格段種件條把碼圈卡機人者員客生票房室廳場館費錢表號起到去來完好掉住開出入回門])$/;
  const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
  /** rule 抓到的整塊留著，其餘交給 rest 再切 */
  const slice = (t, rule, rest) => { const out = []; let at = 0; for (const m of t.matchAll(rule)) { out.push(...rest(t.slice(at, m.index)), m[0]); at = m.index + m[0].length; } return [...out, ...rest(t.slice(at))].filter(Boolean); };
  const words = (t) => slice(t, WORDS, (x) => [...segmenter.segment(x)].map((s) => s.segment));
  /** 一段字切成小塊；unit＝不能拆的整塊，cut＝這一塊後面可以換行。單獨一個字永遠跟著旁邊的詞走 */
  const pieces = (t) => {
    let len = 0; const solid = (x) => !!x && (HAN.test(x) || ONLY.test(x));
    return slice(t, UNIT, words).map((x, i, all) => {
      const y = all[i + 1]; len = solid(x) ? len + x.length : 0;
      const cut = len > 1 && solid(y) && !HEAD.test(x) && !TAIL.test(y) && (y.length > 1 || solid(all[i + 2])); if (cut) len = 0;
      return { x, unit: x.length > 1 && ONLY.test(x), cut };
    });
  };
  const LEAVE = '.ht-stage,[data-pass],.pass-card,.pass-next,.tb,.band,svg,select,nobr,.num', tidied = new WeakSet();
  const make = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
  /** 要不要拆、怎麼拆：只讀不改。solo＝直接放在 flex／grid 裡的字，包了標籤會變成好幾格，只放斷點 */
  const plan = (n) => { const bits = pieces(n.data); tidied.add(n); return bits.some((b) => b.unit || b.cut) ? [{ n, bits, solo: /flex|grid/.test(getComputedStyle(n.parentElement).display) }] : []; };
  const split = ({ n, bits, solo }) => {
    const out = document.createDocumentFragment(); let text = '';
    const flush = () => { if (!text) return; const t = document.createTextNode(text); tidied.add(t); out.append(t); text = ''; };
    for (const { x, unit, cut } of bits) {
      if (unit && !solo) { flush(); out.append(make('nobr', x)); } else text += x;
      if (cut) { flush(); out.append(make('wbr')); }
    }
    flush(); n.replaceWith(out);
  };
  /** 畫面換過、字改過之後叫一次；整理過的不會重做。root 要已經放進頁面，外層是 .hc 或 .wrap-zh */
  HC.tidy = (root) => {
    /* 答案底下的說明：一句一塊，放得下就只在標點後面換行 */
    root.querySelectorAll('.lead').forEach((p) => { if ([...p.childNodes].every((c) => c.nodeType === 3 || c.tagName === 'BR')) [...p.childNodes].forEach((c) => c.nodeType === 3 && c.replaceWith(...(c.data.match(/[^，。；？！]+[，。；？！]?/g) || []).map((t) => make('span', t, 'cl')))); });
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) { const n = w.currentNode; if (!tidied.has(n) && /[\u3400-\u9fff]/.test(n.data) && !n.parentElement.matches('.hc button') && !n.parentElement.closest(LEAVE)) list.push(n); }
    list.flatMap(plan).forEach(split);   // 先全部讀完再一起改；交替著做，瀏覽器每一段都要重算一次樣式
  };
  /**
   * 時段 [起, 迄, 種類] 裡的字要多寬、放哪一邊：「現在」的線穿過這一段時，字放線較寬的那一邊，左右各讓出 l、r（0–1）。
   * 放不放得下由樣式決定，放不下就不寫，不會讓線穿過字。
   */
  HC.fit = (t, [a, b, k = ''], now) => {
    const f = now != null && now > a && now < b ? (now - a) / (b - a) : 0, w = [...String(t).replace(/<[^>]*>/g, '')].reduce((n, c) => n + (/[（）]/.test(c) ? 8 : c > '\u2e80' ? 15.3 : 9.1), 4);
    return { w: Math.round(w + (f ? (/other/.test(k) ? 26 : 14) : 0)), l: f < 0.5 ? f : 0, r: f < 0.5 ? 0 : 1 - f };
  };

  const ticks = (total, major, half) => Array.from({ length: total + 1 }, (_, i) => `<i class="${i % major === 0 ? 'major' : i % half === 0 ? 'half' : ''}" style="left:${(i / total) * 100}%"></i>`).join('');
  /**
   * 時間帶；o：{lo, hi, step（刻度間隔分鐘）, now（可省略）, spans:[[起,迄,'past|other|']], marks:[[時刻,'out|no|help|']], tone}，全部用「午夜起算的分鐘」。
   */
  HC.band = (o) => {
    const pct = (m) => `${((m - o.lo) / (o.hi - o.lo)) * 100}%`, step = o.step || 60, n = Math.round((o.hi - o.lo) / step), t = ticks(n * 12, 12, 6);
    /* 寫到分的時刻有五個字，放在兩端會貼到手機邊，所以兩端不寫；離橘色「現在」太近的也不寫 */
    const nums = Array.from({ length: n + 1 }, (_, i) => o.lo + i * step).filter((m) => !(step % 60 && (m === o.lo || m === o.hi)) && (o.now == null || Math.abs(m - o.now) / (o.hi - o.lo) > 0.055));
    return `<div class="band" style="${o.tone ? `--tone:${o.tone};` : ''}${o.now != null ? `--now:${pct(o.now)}` : ''}">
      <div class="band-nums">${nums.map((m) => `<span style="left:${pct(m)}">${step % 60 ? HC.hm(m) : pad((m / 60) % 24 || (m >= 1440 ? 24 : 0))}</span>`).join('')}</div>
      <div class="band-rail">${(o.spans || []).map(([a, b, k]) => `<div class="band-span ${k || ''}" style="--a:${pct(a)};--b:${pct(b)}"></div>`).join('')}
        <div class="band-ticks">${t}</div>${(o.spans || []).filter((s) => s[2] !== 'other').map(([a, b]) => `<div class="band-ticks lit" style="clip-path:inset(0 calc(100% - ${pct(b)} - 1px) 0 ${pct(a)})">${t}</div>`).join('')}</div>
      ${(o.marks || []).map(([m, k]) => `<i class="band-mark ${k || ''}" style="--at:${pct(m)}"></i>`).join('')}
      ${o.now != null ? `<div class="band-now"><b>${HC.hm(o.now)}</b></div>` : ''}</div>`;
  };
  /** 可以拖的時段；HC.range({lo,hi,a,b,step}) 放進頁面，mount 時呼叫 HC.bindRange(el, (a,b)=>…) */
  HC.range = (o) => `<div class="range" data-lo="${o.lo}" data-hi="${o.hi}" data-a="${o.a}" data-b="${o.b}" data-snap="${o.snap || 30}" data-least="${o.least || 30}"><div class="measure"><output>${HC.hm(o.a)}</output>${HC.icon('arrow-right', 'light')}<output>${HC.hm(o.b)}</output></div>
    ${HC.band({ lo: o.lo, hi: o.hi, step: o.step || 120, spans: [[o.a, o.b], ...(o.busy || []).map(([a, b]) => [a, b, 'other'])] })}<p class="hint">${o.hint || '拖動兩端調整時間'}</p></div>`;
  HC.bindRange = (el, onChange) => el.querySelectorAll('.range').forEach((box) => {
    const d = box.dataset, band = box.querySelector('.band'), lo = +d.lo, hi = +d.hi, out = box.querySelectorAll('output'), span = box.querySelector('.band-span:not(.other)'), lit = box.querySelector('.band-ticks.lit');
    const pct = (m) => ((m - lo) / (hi - lo)) * 100;
    const paint = () => { const a = +d.a, b = +d.b; out[0].textContent = HC.hm(a); out[1].textContent = HC.hm(b); span.style.setProperty('--a', pct(a) + '%'); span.style.setProperty('--b', pct(b) + '%'); lit.style.clipPath = `inset(0 ${100 - pct(b)}% 0 ${pct(a)}%)`; grips.a.style.left = pct(a) + '%'; grips.b.style.left = pct(b) + '%'; };
    const move = (k, m) => { m = Math.round(m / +d.snap) * +d.snap; d[k] = k === 'a' ? Math.max(lo, Math.min(m, +d.b - +d.least)) : Math.min(hi, Math.max(m, +d.a + +d.least)); paint(); onChange && onChange(+d.a, +d.b); };
    const grips = {};
    for (const k of ['a', 'b']) {
      const g = document.createElement('button'); g.className = 'grip'; g.setAttribute('role', 'slider'); g.setAttribute('aria-label', k === 'a' ? '開始時間' : '結束時間'); band.append(g); grips[k] = g;
      g.onpointerdown = (e) => g.setPointerCapture(e.pointerId);
      g.onpointermove = (e) => { if (!g.hasPointerCapture(e.pointerId)) return; const r = band.getBoundingClientRect(); move(k, lo + ((e.clientX - r.left) / r.width) * (hi - lo)); };
      g.onkeydown = (e) => { if (e.key === 'ArrowLeft') move(k, +d[k] - +d.snap); if (e.key === 'ArrowRight') move(k, +d[k] + +d.snap); };
    }
    paint();
  });

  /* ───── 手機和後台都會寫到的示範資料：只寫在這裡，兩邊才不會各說各話 ───── */
  /**
   * 場地表。每個場地：[名稱, 開, 關, 每小時, 幾個人, 今天訂走的, 小圖, 空位的說法]；座位不逐筆列，寫還剩幾個。
   * 訂走的一段：[起, 迄, 字, 實際離開]；寫了「實際離開」＝多用了時間，費用還沒付。
   */
  const badminton = ['羽球場', 540, 1320, 200, 8, [[600, 720, '', 760], [810, 930, '', 945], [1140, 1230], [1200, 1290]], 'venue'];
  const PLACES = {
    venue: [['籃球場', 540, 1320, 200, 12, [[600, 690], [720, 810, '', 840], [840, 960], [1065, 1185]], 'venue'], ['活動廳', 540, 1320, 800, 58, [[810, 1110, '包場'], [1230, 1320]], 'event'], badminton],
    cowork: [['靠窗座位', 540, 1320, 200, 10, [], 'cowork', '還有 6 個位子'], ['會議室', 540, 1320, 300, 8, [[600, 720, '', 760], [780, 870, '', 890], [900, 1020], [990, 1080]], 'office'], ['活動廳', 540, 1320, 800, 58, [[540, 1320, '包場']], 'event']],
    gym: [['團課教室', 540, 1320, 200, 20, [[600, 660], [720, 810], [930, 990], [960, 1050], [1110, 1200]], 'gym'], ['籃球場', 540, 1320, 200, 12, [[600, 690], [840, 960], [1080, 1200]], 'venue'], ['教室', 540, 1080, 300, 20, [[600, 720, '', 760], [810, 930, '', 945]], 'office']],
    event: [['活動廳', 540, 1320, 800, 58, [[780, 1110, '包場'], [1110, 1230]], 'event'], ['教室', 540, 1320, 300, 40, [[690, 930, '包場']], 'cowork'], badminton]
  };
  HC.places = (ctx) => PLACES[ctx] || PLACES.venue;
  /** 從 from 到 to 之間沒有人訂的段落（30 分鐘以上才算） */
  HC.gaps = (busy, from, to) => { const out = []; let t = from; for (const [a, b] of [...busy, [to, to]]) { if (a - t >= 30) out.push([t, a]); t = Math.max(t, b); } return out; };
  /** 從 from 起最早能連用兩小時的整點或半點；沒有就是 undefined */
  HC.twoHours = (busy, from, to = 1320) => (HC.gaps(busy, from, to).map(([a, b]) => [Math.ceil(a / 30) * 30, b]).find(([a, b]) => b - a >= 120) || [])[0];
  /** 兩筆撞在一起的地方：前一筆還沒結束、後一筆就開始 */
  HC.clashIn = (list) => { for (const p of list) for (let i = 1; i < p[5].length; i++) if (p[5][i][0] < p[5][i - 1][1]) return { name: p[0], one: p[5][i - 1], next: p[5][i], hit: p[5][i - 1][1] - p[5][i][0] }; return null; };
  /** 拿來說「正在用、接下來」的那個場地：後面還有人訂、又沒有撞期的第一個；座位不逐筆列，也可以。list＝改過的場地表 */
  HC.mainPlace = (ctx, now, list = HC.places(ctx)) => { const c = HC.clashIn(HC.places(ctx)); return list.find((p) => !p[5].length || (p[5].some(([a]) => a > now) && !(c && c.name === p[0]))) || list[0]; };
  /** 場上正在用的那一組：{ name, a, end, next 下一組 }；座位和包場沒有逐筆列，用兩點到四點示範 */
  HC.extensions = [['30 分鐘', 30], ['1 小時', 60], ['1.5 小時', 90]];
  HC.playing = (ctx, now, list) => { const p = HC.mainPlace(ctx, now, list), on = p[5].find(([a, b, t]) => !t && a <= now && now < b), [a, end] = on || [840, 960]; return { name: p[0], a, end, next: on ? p[5].find(([x]) => x >= end) : null }; };
  /** 還沒選場地時先給的那一個：四點到六點空著的第一個，跟流程裡的例子同一段時間 */
  HC.openPlace = (ctx) => HC.places(ctx).find((p) => HC.twoHours(p[5], 960) === 960) || HC.places(ctx)[0];
  /** 接下來五天訂走的時段，改期和訂別天都讀它：[日, 星期, 時段] */
  HC.ahead = [['26', '六', [[600, 720], [780, 960], [1140, 1260]]], ['27', '日', [[540, 900], [1020, 1200]]], ['28', '一', [[1140, 1260]]], ['29', '二', [[600, 660], [1080, 1200]]], ['30', '三', [[1140, 1260]]]];
  /** 多用的時間怎麼算錢：每 30 分鐘 NT$ 100，不到 30 分鐘算 30 分鐘 */
  HC.overFee = (min) => Math.ceil(min / 30) * 100;
  /** 活動開放進場以後，31 位來賓到場的時刻 */
  HC.came = [930, 930.4, 930.9, 931.2, 931.6, 932, 932.7, 933, 933.2, 933.6, 934.1, 934.5, 935, 935.3, 935.7, 936, 936.5, 937, 937.4, 937.8, 938.2, 938.9, 939, 939.6, 940, 940.5, 941.2, 942, 942.6, 943.3, 944];
  /** 想加入的那一位幾點送出申請 */
  HC.asked = 940;

  /** 底部中間那個入口：依場所與身分；沒有的人（訪客、來賓、臨時碼）只有通行碼，不出現底部選單 */
  HC.middle = (ctx, role) => ({
    'home/resident': ['invite:new', 'user-plus', '邀請訪客'], 'home/family': ['invite:new', 'user-plus', '邀請訪客'], 'dorm/student': ['invite:new', 'user-plus', '邀請訪客'],
    'hotel/guest': ['stay:in', 'bed', '我的住宿'], 'office/employee': ['meeting:slots', 'calendar-check', '會議室'],
    'cowork/member': ['membership:active', 'identification-card', '會籍'], 'gym/member': ['membership:active', 'identification-card', '會籍'],
    'venue/booker': ['bookings:list', 'calendar-check', '我的預約'], 'venue/member': ['bookings:list', 'calendar-check', '我的預約'],
    'event/host': ['guests:list', 'users-three', '名單'], 'worksite/worker': ['attendance:today', 'clock', '我的出勤'], 'worksite/lead': ['crew:today', 'hard-hat', '我的工班'],
    'other/member': ['membership:active', 'identification-card', '會籍'], 'other/holder': ['membership:active', 'identification-card', '票券']
  })[`${ctx}/${role}`];
  HC.dock = (v, on) => { const m = HC.middle(v.ctxId, v.role); return m ? `<nav class="dock">${[['pass:', 'qr-code', '通行'], v.card === 'expired' ? [m[0].replace('membership:active', 'membership:expired'), m[1], m[2]] : m, ['me:profile', 'user', '我的']].map(([go, i, n], k) => `<button data-go="${go}" class="${on === k ? 'on' : ''}">${HC.icon(i, on === k ? 'bold' : 'regular')}${n}</button>`).join('')}</nav>` : ''; };
  HC.apphead = (v, right) => `<header class="apphead">${HC.brand()}${right || `<span class="where">${v.ctx.name}</span>`}</header>`;

  /** 一個可以換頁的畫面（手機或後台） */
  // 新成員拿到的碼和後台的開門時段共用同一張表。
  HC.memberHours = [[360, 1320], [480, 1080], [480, 1080]];
  class App {
    constructor(el, o) {
      this.el = el; this.o = o; this.back = [];
      this.s = { ctx: 'home', time: '15:45', vars: {}, state: '', ...o };
      if (!this.s.theme) this.s.theme = HT.contexts[this.s.ctx].theme;
      el.classList.add('hc', this.kind); el.classList.toggle('is-mobile', o.device === 'mobile');
      this.onClick = (e) => this.click(e); el.addEventListener('click', this.onClick);
      this.draw(true);
    }
    view() { const s = this.s; return { ...s, ctxId: s.ctx, ctx: HT.contexts[s.ctx], now: HC.min(s.time), app: this, mobile: s.device === 'mobile', esc: HT.esc }; }
    go(page, state, more = {}) { if (page !== this.s.page) this.back.push([this.s.page, this.s.state]); Object.assign(this.s, { page, state: state || '' }, more); this.draw(); }
    set(o) { Object.assign(this.s, o); if (o.device) this.el.classList.toggle('is-mobile', o.device === 'mobile'); this.draw(true); }
    draw(still) {
      if (this.clean) { this.clean(); this.clean = null; }
      const v = this.view(), p = this.pages[v.page] || { render: () => `<div style="padding:120px 32px"><h2>${v.page}</h2><p>${v.state}</p></div>` };
      this.el.innerHTML = `<div class="view ${still ? 'still' : ''}">${p.render(v)}</div>`;
      this.el.dataset.page = v.page; this.el.dataset.state = v.state; this.page = p;
      this.clean = (p.mount && p.mount(this.el.firstChild, v, this)) || null;
      HC.tidy(this.el);
      this.o.onChange && this.o.onChange(this.s);
    }
    sheet(title, html) { this.closeSheet(); const d = document.createElement('div'); d.className = 'overlay'; d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><header><h3>${title}</h3><button data-close aria-label="關閉">${HC.icon('x', 'bold')}</button></header>${html}</div>`; this.el.append(d); HC.tidy(d); return d.firstChild; }
    closeSheet() { const d = this.el.querySelector(':scope>.overlay'); if (d) d.remove(); }
    click(e) {
      if (e.target.classList.contains('overlay')) return this.closeSheet();
      const b = e.target.closest('[data-go],[data-act],[data-close],[data-back]'); if (!b || !this.el.contains(b)) return;
      if ('close' in b.dataset) return this.closeSheet();
      if ('back' in b.dataset) { const p = this.back.pop() || ['pass', '']; Object.assign(this.s, { page: p[0], state: p[1] }); this.closeSheet(); this.draw(); return; }
      if (b.dataset.act) { const f = (this.page.act || {})[b.dataset.act] || (this.acts || {})[b.dataset.act]; if (f) f(this, b); HC.tidy(this.el); this.o.onAct && this.o.onAct(b.dataset.act, this.s); }
      if (b.dataset.go) { this.closeSheet(); const [p, s] = b.dataset.go.split(':'); this.go(p, s); }
    }
    destroy() { if (this.clean) this.clean(); this.el.removeEventListener('click', this.onClick); this.el.innerHTML = ''; }
  }
  HT.Phone = class extends App { get kind() { return 'hc-phone'; } get pages() { return HC.phone; } };
  HT.Admin = class extends App { get kind() { return 'hc-admin'; } get pages() { return HC.admin; } };
})();
