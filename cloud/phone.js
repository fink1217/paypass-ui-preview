/* 手機頁：打開就是通行碼。頁面與狀態代號照 HT.pages.phone。 */
(function () {
  'use strict';
  const { btn, band, icon } = HC;

  /** 整天都能進的人；會員、持票人、房務要看他的票有沒有寫時段 */
  const always = (v) => /^(resident|family|student|employee|worker|lead)$/.test(v.role) || (/^(member|holder|staff)$/.test(v.role) && v.ctxId !== 'venue' && !v.vars.from && !v.vars.until);
  /** 會籍或票券到期的人，續約就能再用；碼上另外寫了時段的，過的是那個時段 */
  const lapsed = (v) => /^(member|holder)$/.test(v.role) && v.ctxId !== 'venue';
  /** 這張碼今天能進的時段（分鐘）。時間帶、標題、副標都從這裡來，才不會互相矛盾。 */
  HC.span = (v) => {
    const now = v.now, snap = (m) => Math.round(m / 60) * 60;
    if (v.vars.memberHours) {
      const [a, b] = HC.memberHours[0];
      return { lo: 0, hi: 1440, step: 360, now, a, b };
    }
    if (always(v) && !/early|soon|expired/.test(v.state)) return { lo: 0, hi: 1440, step: 360, now, a: 0, b: 1440, all: true };
    const st = v.state;
    let a = snap(now) - 60, b = a + 180;
    /* 會籍、票券是一天一天算的：昨天到期，今天整天都不能進 */
    if (st === 'expired' && lapsed(v)) return { lo: 0, hi: 1440, step: 360, now, a: 0, b: 0, lapsed: true };
    if (st === 'early') { a = HC.min(v.vars.from || HC.hm(Math.ceil((now + 30) / 10) * 10)); b = a + 100; }
    if (st === 'soon') { b = now + 10; a = b - 115; }
    if (st === 'expired') { b = now - 15; a = b - 120; }
    if (v.vars.from) a = HC.min(v.vars.from);
    if (v.vars.until) b = HC.min(v.vars.until);
    if (a >= b) a = b - 120;
    /* 快到期就把尺放大，結束的時刻剛好是一格，看得出還剩多少 */
    if (st === 'soon') return { lo: b - Math.max(40, Math.ceil((b - now + 10) / 20) * 20), hi: b + 20, step: 20, now, a, b };
    /* 時段越長，刻度越疏：六小時內每小時一格，半天內兩小時，再長就畫整天 */
    const long = Math.max(b, now) - Math.min(a, now), step = long > 600 ? 360 : long > 300 ? 120 : 60, lo = Math.floor((Math.min(a, now) - 20) / step) * step;
    return { lo: Math.max(0, lo), hi: Math.min(1440, Math.max(lo + step * 4, Math.ceil((Math.max(b, now) + 20) / step) * step)), step, now, a, b };
  };
  /** 走到這幾頁，就知道這張碼變成什麼樣子；沒列到的頁不影響它 */
  const tells = { 'help:early': 'early', 'help:expired': 'expired', 'help:used': 'used', 'help:revoked': 'revoked', 'membership:expired': 'expired', 'bookings:active': 'ok', 'bookings:soon': 'soon', 'bookings:ended': 'expired', 'stay:out': 'revoked' };
  /** 這張碼現在的狀態：看過的頁講過就照那個，沒講過就看現在幾點；付完款帶著新的時間來問，給 card:'' 重算 */
  HC.card = (v) => {
    if (v.card || always(v)) return v.card || 'ok';
    const { from, until } = v.vars;
    return from && v.now < HC.min(from) ? 'early' : until && v.now > HC.min(until) ? 'expired' : 'ok';
  };
  /** 每個地方、每個身分各記一張，換到別人的手機不會記錯。連到 'pass:'（不寫狀態）＝回到他現在這張，是什麼樣子就什麼樣子 */
  const view = HT.Phone.prototype.view;
  HT.Phone.prototype.view = function () {
    const v = view.call(this), k = `${v.ctxId}/${v.role}`, told = v.page === 'pass' ? v.state : tells[`${v.page}:${v.state}`], cards = (this.cards = this.cards || {});
    if (told) cards[k] = told;
    v.card = cards[k] || '';
    if (v.page === 'pass' && !v.state) v.state = this.s.state = HC.card(v);
    return v;
  };
  /** 狀態代號：流程資料用 revoked／entered，通行碼外觀用 paused／in */
  const face = { revoked: 'paused', entered: 'in' };
  const why = { early: 'early', expired: 'expired', used: 'used', revoked: 'revoked' };

  /** 門內也要刷碼的地方：人進去以後，同一張碼留著出門用（vars.out＝1）。出門不看時間和次數，沒有碼也出得去 */
  const leave = () => btn('出門刷同一張碼', { ...keep({ out: 1 }), go: 'pass:ok', icon: 'qr-code' });
  const free = `<p class="pass-hint">${icon('door-open')}沒有碼，也能直接開門出去</p>`;
  /** 用過的那張：[現在要做的, 下次才要做的]。剛買了新的就只要開新的，不再叫他買；要刷碼出門的地方，先給他出門用 */
  const used = (v) => {
    if (v.vars.newer) return [btn('打開新的那張', { ...keep({ newer: 0 }), go: 'pass:ok', icon: 'qr-code' }), ''];
    const first = v.ctx.exit === 'gate' ? leave() : '', buy = own(v).used;
    return first ? [first, two(buy ? '下次再來，再買一次' : `請${ask(v)}重發一張`, { ...(buy ? buy[1] : { go: 'help:resend', icon: 'paper-plane-tilt' }), cls: 'later' })] : [remedy(v, 'used'), ''];
  };
  /** 證底下那一排：平常只問「進不去？」；不能用的時候，解法直接放在這裡，少按一次。有底部選單時只放得下一排，第二件事在「進不去？」裡 */
  const under = (v, st, dock) => {
    const help = (kind, o) => btn('進不去？', { go: 'help:' + (why[st] || 'door'), kind, ...o });
    if (st === 'preparing') return `<div class="pass-do">${two(`請${helper(v)}查這筆付款`, { go: 'pay:review', icon: 'magnifying-glass' })}</div>`;
    if (st === 'entered') return v.ctx.exit === 'gate' ? `<div class="pass-do">${leave()}<p class="pass-side">沒有碼，也能<br>直接開門出去</p></div>` : `<p class="pass-hint">${icon('door-open')}出門按門內的按鈕，不用碼</p>`;
    if (st === 'ok' && v.vars.out) return free;
    const [cure, later] = st === 'used' ? used(v) : [/expired|revoked/.test(st) || (st === 'soon' && own(v).soon) ? remedy(v, st) : '', ''];
    return cure ? `<div class="pass-do">${cure}${help('secondary', { icon: '' })}${dock ? '' : later}</div>` : help('plain', { cls: 'pass-help', icon: 'caret-right' });
  };

  HC.phone.pass = {
    render(v) {
      const w = HC.span(v), st = v.state || 'ok', dock = HC.dock(v, 0), live = /^(ok|early|soon|offline)$/.test(st) && !v.vars.out, kind = /expired|used/.test(st) ? 'past' : /revoked|preparing/.test(st) ? 'other' : '';
      const marks = st === 'entered' ? [[w.now, '']] : st === 'used' ? [[w.now - 25, '']] : [];
      return `${HC.apphead(v)}
        <div class="pass-deck ${v.vars.next ? 'has-next' : ''}">${v.vars.next ? '<div class="pass-next"></div>' : ''}<div class="pass-card"></div></div>
        <div class="pass-band">${band({ ...w, spans: [[Math.max(w.a, w.lo), Math.min(w.b, w.hi), kind]], marks })}</div>
        ${v.vars.memberHours ? `<p class="pass-hint">02、03　${HC.memberHours[1].map(HC.hm).join('–')}</p>` : ''}
        ${under(v, st, dock)}
        ${dock || (live ? `<p class="pass-hint">${icon('arrow-down', 'bold')}把這張碼對準門機下方的藍圈</p>` : '')}`;
    },
    mount(el, v) {
      const w = HC.span(v), st = v.state || 'ok';
      const o = { ...(v.vars.door ? { door: v.vars.door } : {}), theme: v.theme, ctx: v.ctxId, state: face[st] || st, from: HC.hm(w.a), until: HC.hm(w.b), time: v.time };
      if (v.vars.memberHours) o.sub = `01　${HC.hm(w.a)}–${HC.hm(w.b)}`;
      if (w.all && /^(ok|offline)$/.test(st)) o.sub = st === 'ok' ? '今天整天都可以' : '';
      if (w.lapsed) o.sub = '昨天就到期了';
      if (st === 'soon') o.sub = `再 ${w.b - v.now} 分鐘就不能用`;
      if (st === 'ok' && v.vars.out) Object.assign(o, { title: '出門刷這張', sub: '隨時都能出去' });
      if (st === 'revoked') o.sub = `請聯絡${ask(v)}`;
      HT.mountPass(el.querySelector('.pass-card'), o);
      if (v.vars.next) HT.mountPass(el.querySelector('.pass-next'), { theme: HT.contexts[v.vars.next].theme, ctx: v.vars.next, state: 'ok' });
    }
  };

  /* ───── 其他頁共用的骨架：上半頁整片是答案，時間帶貼在答案底邊；下半頁是細節，最下面是動作 ───── */
  const hm = HC.hm, pad = (n) => String(n).padStart(2, '0');
  /** 時間帶的刻度字：hours(9, 18, 3) → 09 12 15 18（輸入小時） */
  const hours = (lo, hi, step = 1) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => (lo + i * step) * 60).map((m) => [m, m % 60 ? hm(m) : pad((m / 60) % 24 || (m >= 1440 ? 24 : 0))]);
  /**
   * 任何單位都能用的時間帶；o：{lo, hi, nums:[[值,字]], now, nowText, spans:[[起,迄,'past|other|soft|',字]], marks:[[值,'out|no|help|']], fine 小格數, major 幾格一大格, lead 第幾格才是第一個大格, gap:[起,迄,字]}
   */
  const strip = (o) => {
    const at = (m) => ((m - o.lo) / (o.hi - o.lo)) * 100, n = o.fine || 48, big = o.major || 12, k = o.lead || 0;
    const t = Array.from({ length: n + 1 }, (_, i) => `<i class="${(i - k) % big === 0 ? 'major' : (i - k) % (big / 2) === 0 ? 'half' : ''}" style="left:${(i / n) * 100}%"></i>`).join('');
    const show = (m) => at(m) > 3 && at(m) < 97 && (o.now == null || Math.abs(at(m) - at(o.now)) > (o.clear || 9));
    const spans = o.spans || [], solid = spans.filter((s) => !/other|soft/.test(s[2] || ''));
    /* 字有多寬、橘線在哪一邊：--fw 是這段字能用的寬（佔整條的幾成），放不下就不寫 */
    const word = (x, s) => { const f = HC.fit(x, s, o.now); return `<em style="--tw:${f.w}px;--fw:${((at(s[1]) - at(s[0])) / 100) * (1 - f.l - f.r)}${f.l ? `;left:${f.l * 100}%` : ''}${f.r ? `;right:${f.r * 100}%` : ''}">${x}</em>`; };
    return `<div class="band ${o.cls || ''}" style="${o.now != null ? `--now:${at(o.now)}%` : ''}">
      <div class="band-nums">${(o.nums || []).filter(([m]) => show(m)).map(([m, x]) => `<span style="left:${at(m)}%">${x}</span>`).join('')}</div>
      <div class="band-rail">${spans.map(([a, b, k, x]) => `<div class="band-span ${k || ''}" style="--a:${at(a)}%;--b:${at(b)}%">${x ? word(x, [a, b, k]) : ''}</div>`).join('')}
        <div class="band-ticks">${t}</div>${solid.map(([a, b]) => `<div class="band-ticks lit" style="clip-path:inset(0 ${100 - at(b)}% 0 ${at(a)}%)">${t}</div>`).join('')}
        ${o.gap ? `<div class="band-gap" style="left:${at(o.gap[0])}%;width:${at(o.gap[1]) - at(o.gap[0])}%"><em>${o.gap[2]}</em></div>` : ''}</div>
      ${(o.marks || []).map(([m, k]) => `<i class="band-mark ${k || ''}" style="--at:${at(m)}%"></i>`).join('')}
      ${o.now != null && o.nowText !== '' ? `<div class="band-now ${at(o.now) < 9 ? 'l' : at(o.now) > 91 ? 'r' : ''}"><b>${o.nowText || hm(o.now)}</b></div>` : ''}</div>`;
  };
  /** 這一頁是不是這個人底部的入口：是＝有底部選單、沒有返回鍵；不是＝一定有返回鍵 */
  const tab = (v, o) => (o.dock === 2 || (o.dock === 1 && (HC.middle(v.ctxId, v.role) || [''])[0].split(':')[0] === v.page) ? HC.dock(v, o.dock) : '');
  /** o：{tone:'go 可以|info 進行中|hold 要處理|end 結束', name, back（不寫＝上一頁；'頁:狀態'＝固定回那裡；false＝沒有）, top, eye, big, size, lead, art, band, body, foot, dock:第幾格} */
  const page = (v, o) => { const dock = tab(v, o); return `<div class="pg ${o.body ? '' : 'full'} ${dock ? 'has-dock' : ''} p-${v.page} s-${v.state}">
    <section class="ans t-${o.tone || 'go'}">${dock ? HC.apphead(v, o.right) : `<header class="bar">${o.back === false ? '' : `<button ${o.back ? `data-go="${o.back}"` : 'data-back'} aria-label="返回">${icon('arrow-left', 'bold')}</button>`}<span>${o.name || HT.pages.phone[v.page].cn}</span>${o.right || ''}</header>`}
      ${o.top || ''}${o.eye ? `<p class="eye">${o.eye}</p>` : ''}${o.big ? `<h1 class="${o.size || ''}">${o.big.replace(/(^|<br>)（/g, '$1<i class="hg">（</i>')}</h1>` : ''}${o.lead ? `<p class="lead">${o.lead}</p>` : ''}${o.art || ''}${o.band ? `<div class="ans-band">${strip(o.band)}</div>` : ''}</section>
    ${o.body ? `<div class="body">${o.body}</div>` : ''}${o.foot ? `<div class="foot">${o.foot}</div>` : ''}${dock}</div>`; };
  /** 一行就看懂的小時間帶，放在清單裡；參數同 strip，不寫字 */
  const mini = (o) => { const at = (m) => ((m - o.lo) / (o.hi - o.lo)) * 100; return `<div class="mini">${(o.spans || []).map(([a, b, k]) => `<i class="${k || ''}" style="left:${at(a)}%;width:${at(b) - at(a)}%"></i>`).join('')}${(o.marks || []).map(([m, k]) => `<b class="${k || ''}" style="left:${at(m)}%"></b>`).join('')}${o.now != null ? `<u style="left:${at(o.now)}%"></u>` : ''}</div>`; };
  const root = window.HC_ROOT || '';
  /** 場所的小場景，淺底會融進色塊 */
  const scene = (id, cls = '') => `<img class="scene ${cls}" src="${root}assets/places/${id}.webp" alt="">`;
  const row = (k, x, o = {}) => (o.go || o.act ? `<button class="row ${o.cls || ''}" ${o.go ? `data-go="${o.go}"` : ''} ${o.act ? `data-act="${o.act}"` : ''} ${o.attr || ''}><span>${k}</span><span class="rv">${x}${icon(o.icon || 'caret-right', 'bold')}</span></button>` : `<div class="row ${o.cls || ''}"><span>${k}</span><span class="rv ${/）$/.test(x) ? 'hang' : ''}">${x}</span></div>`);
  const two = (text, o) => btn(text, { kind: 'secondary', ...o });
  const quiet = (text, o) => btn(text, { kind: 'plain', icon: 'caret-right', ...o });
  const nt = (n) => 'NT$ ' + n.toLocaleString('en-US'), money = (n) => `<b class="num">${nt(n)}</b>`;
  /** 帶著走的資料：剛選的時間、日期、場地、要付哪一筆。下一頁、付款、通行碼讀同一份，才不會各說各話。用法 btn(字, { ...keep({bill:'stay'}), go }) */
  const keep = (o = {}) => ({ act: 'keep', attr: `data-keep='${JSON.stringify(o)}'` });
  HT.Phone.prototype.acts = { keep(app, b) { const r = app.el.querySelector('.range'), picks = [...app.el.querySelectorAll('[data-pick]')].map((s) => [s.dataset.pick, s.value]); app.s.vars = { ...app.s.vars, ...(r && { at: [+r.dataset.a, +r.dataset.b] }), ...Object.fromEntries(picks), ...JSON.parse(b.dataset.keep || '{}') }; } };
  /** 上一頁＝剛剛看的那一格，同一頁換狀態也記得。走到這幾格就從頭記：做完的事不能退回去再做一次 */
  const fresh = /^(pass:|me:profile|walkin:pending|join:(pending|approved)|invite:(new|list)|guests:(list|arrived|capacity)|stay:(in|room|out)|meeting:(slots|booked)|membership:(active|next)|bookings:(list|booked|cancelled)|attendance:today|crew:today|pay:(checking|paid|failed|review|refund))/;
  HT.Phone.prototype.go = function (id, state = '', more = {}) { this.back = fresh.test(`${id}:${state}`) ? [] : [...this.back, [this.s.page, this.s.state]]; Object.assign(this.s, { page: id, state }, more); this.draw(); };
  const field = (label, value, o = {}) => `<label class="fld"><span>${label}</span><input value="${value}" ${o.type ? `type="${o.type}" inputmode="${o.type}"` : ''} aria-label="${label}">${o.hint ? `<em>${o.hint}</em>` : ''}</label>`;
  /** 短訊息：示範動作的回應 */
  const say = (app, text) => { const old = app.el.querySelector('.toast'); if (old) old.remove(); const d = Object.assign(document.createElement('div'), { className: 'toast', textContent: text }); d.setAttribute('role', 'status'); app.el.append(d); setTimeout(() => d.remove(), 2600); };
  /** 誰發的碼、誰能幫忙 */
  const helper = (v) => (v.role === 'host' ? '管理員' : v.ctx.helper);
  const issuer = (v) => ({ 'worksite/worker': '工班主管', 'hotel/guest': '櫃台', 'hotel/companion': '房客', 'hotel/staff': '櫃台', 'worksite/temp': '工班主管', 'worksite/visitor': '工務所', 'event/guest': '主辦人', 'event/vendor': '主辦人', 'office/vendor': '櫃台', 'gym/coach': '櫃台' })[`${v.ctxId}/${v.role}`] || (/visitor|courier|cleaner/.test(v.role) ? '邀請你的人' : helper(v));
  /** 按鈕上用的簡稱：受邀的人對「對方」說話，不寫成「請邀請你的人」 */
  const ask = (v) => (issuer(v) === '邀請你的人' ? '對方' : issuer(v));
  const roleName = (v) => (HT.stories[v.ctxId].roles.find((r) => r.id === v.role) || {}).name || '成員';
  /** 自己就能解決的那一件事：{狀態:[字, 按鈕]}；沒列到的就是請人重發 */
  const own = (v) => {
    const longer = ['延長時間', { go: 'bookings:extend', icon: 'clock' }], again = ['再訂一段時間', { go: 'reserve:slots', icon: 'calendar-plus' }], buy = ['再買一次', { go: 'membership:buy', icon: 'ticket' }], night = ['再住一晚', { go: 'stay:extend', icon: 'bed' }];
    const renew = (base) => ['續約', { ...keep({ base, term: 0 }), go: 'membership:renew', icon: 'arrows-clockwise' }];
    if (v.ctxId === 'venue' || v.role === 'day') return { soon: longer, expired: again };
    if (/member|holder/.test(v.role)) return { soon: renew('soon'), expired: renew('expired') };
    if (v.ctxId === 'hotel' && v.role === 'guest') return { soon: night, expired: night };
    return v.role === 'once' ? { expired: buy, used: buy } : {};
  };
  const call = (v, kind) => btn(`通知${helper(v)}`, { kind: kind || 'secondary', go: 'help:sent', icon: 'bell' });
  /** 這個狀態的解法，通行碼和「進不去？」用同一顆 */
  const remedy = (v, st) => (own(v)[st] ? btn(...own(v)[st]) : st === 'revoked' && v.role === 'member' ? call(v, 'primary') : btn(`請${ask(v)}重發一張`, { go: 'help:resend', icon: 'paper-plane-tilt' }));
  HC.ui = { hours, strip, page, row, two, quiet, money, nt, keep, field, say, helper, issuer, ask, roleName, mini, scene, root, call, btn, icon, hm, pad };

  /* ───── 進不去？ ───── */
  /** 等人來幫忙的那條帶子：0–3 分第一位、3–5 分下一位、之後照現場告示 */
  const wait = (now, text, marks) => ({ lo: 0, hi: 6.5, fine: 39, major: 6, nums: [[1, '1'], [2, '2'], [3, '3 分'], [4, '4'], [5, '5 分']], now, nowText: text, marks, spans: [[0, 3, now < 3 ? '' : 'past', marks ? '' : '第一位'], [3, 5, now < 3 ? 'other' : now < 5 ? '' : 'past', '下一位'], [5, 6.5, 'soft', '現場告示']], clear: 10 });
  const doorArt = (from, to) => `<div class="doors walk"><figure class="dr here"><i></i><figcaption>${from}</figcaption></figure><span class="walk-to">${icon('arrow-right', 'bold')}</span><figure class="dr goal"><i></i><figcaption>${to}</figcaption></figure></div>`;
  const helps = {
    door: (v) => ({ tone: 'hold', big: '你在<br>哪一扇門？', lead: `走對門還是進不去，就直接通知${helper(v)}。`,
      art: `<div class="doors pick3">${[1, 2, 3].map((n) => `<button class="dr ${n === 1 ? 'goal' : ''}" data-go="help:${n === 1 ? v.vars.why || 'sent' : 'wrongdoor'}"><i><b>${n}</b></i><span>（門名）</span>${n === 1 ? '<em>這張碼開的門</em>' : ''}</button>`).join('')}</div>`,
      foot: quiet(`不確定，直接找${helper(v)}`, { go: 'help:sent' }) }),
    early: (v) => { const w = HC.span({ ...v, state: 'early' }), left = w.a - v.now; return { tone: 'info', eye: '這張碼還沒開始', big: `<b class="num">${hm(w.a)}</b><small>起可以進</small>`, size: 'clock', lead: `還有 ${left >= 60 ? Math.floor(left / 60) + ' 小時' + (left % 60 ? ` ${left % 60} 分` : '') : left + ' 分鐘'}${/venue|gym|cowork/.test(v.ctxId) ? '，已經包含提早 10 分鐘' : ''}`,
      band: { lo: w.lo, hi: w.hi, nums: hours(w.lo / 60, w.hi / 60), now: v.now, spans: [[w.a, w.b]], gap: [v.now, w.a, ''] },
      foot: btn('時間到了提醒我', { act: 'remind', icon: 'bell-ringing' }) + (/booker|member|host/.test(v.role) ? call(v) : two(`請${ask(v)}改早一點`, { go: 'help:resend', icon: 'paper-plane-tilt' })) }; },
    wrongdoor: (v) => ({ tone: 'hold', big: '這張碼開的是<br>另一扇門', ...(v.vars.destination ? { lead: `請走 ${v.vars.destination}（門名）` } : { art: doorArt('你在這裡', '請走（門名）') }), foot: btn('我到了，打開通行碼', { go: 'pass:', icon: 'qr-code' }) + call(v) }),
    expired: (v) => { const b = v.now - 15; return { tone: 'hold', big: '過期<br>15 分鐘了', lead: `${hm(b)} 就到期了。${/續約/.test(own(v).expired) ? '續約後，原來的通行碼就能繼續用。' : ''}`,
      band: { lo: b - 55, hi: v.now + 20, fine: 18, major: 6, nums: [[b - 30, hm(b - 30)], [b, hm(b)]], now: v.now, spans: [[b - 55, b, 'past']], gap: [b, v.now, '晚了'] , clear: 5 }, foot: remedy(v, 'expired') + call(v) }; },
    used: (v) => { const at = v.now - 25; return { tone: 'hold', big: `<b class="num">${hm(at)}</b><small>已經用過了</small>`, size: 'clock', lead: `這張碼只能進一次。${v.vars.newer ? '你剛買的那張還沒用過。' : v.ctx.exit === 'gate' ? '出門刷同一張碼，沒有碼也能直接開門出去。' : '出門按門內的按鈕，不用碼。'}`,
      band: { lo: v.now - 105, hi: v.now + 75, fine: 36, major: 12, nums: [[900, '15'], [960, '16']], now: v.now, spans: [[at - 20, at + 100, 'other']], marks: [[at, '']] }, foot: used(v).join('') + call(v) }; },
    revoked: (v) => ({ tone: 'hold', eye: '今天 14:30', big: '這張碼<br>已經停用', lead: `${issuer(v)}停用了它，不是你的手機有問題。`, band: { lo: 780, hi: 1020, nums: hours(13, 17), now: v.now, spans: [[780, 870], [870, 1020, 'other']] },
      foot: v.role === 'member' ? call(v, 'primary') : remedy(v, 'revoked') + call(v) }),
    resend: (v) => ({ tone: 'info', big: `已經請${issuer(v) === '邀請你的人' ? '（姓名）' : issuer(v)}<br>重發一張`, lead: '新的通行碼會自動換到這支手機，不用重新加入。', body: HC.progress([`${hm(v.now)} 你送出要求`, '對方在 LINE 按同意', '新的通行碼出現在這裡'], 1), foot: two('等不及，通知' + helper(v), { go: 'help:sent', icon: 'bell' }) }),
    sent: (v) => ({ tone: 'info', big: '正在通知<br>（姓名）', lead: '請在門口等一下，不用再按。', band: wait(0.7, '0:40'), body: row('在哪裡', '01（門名）') + row('他會看到', '你的名字和進不去的原因'), foot: two('取消通知', { go: 'help:door', icon: 'x' }) }),
    accepted: (v) => ({ tone: 'go', big: '（姓名）<br>收到了', lead: '正在處理，請在門口等一下。', band: wait(1.3, '1:20', [[1.1, '']]), body: row('在哪裡', '01（門名）') + row('等一下會', '幫你開門，或打電話給你'), foot: two('打開通行碼', { go: 'pass:', icon: 'qr-code' }) }),
    next: (v) => ({ tone: 'hold', big: '改找<br>下一位', lead: '第一位 3 分鐘沒有接，已經通知（姓名）。', band: wait(3.2, '3:10'), body: row('在哪裡', '01（門名）') + row('再 2 分鐘沒人接', '會給你值班電話'), foot: two('先打值班電話', { go: 'help:noanswer', icon: 'phone' }) }),
    noanswer: (v) => ({ tone: 'hold', big: '還沒有人接', lead: '直接打電話最快。人在門口時，也可以照門旁的告示做。', band: wait(5.1, '5:06'), art: '<p class="tel num"><i class="hg">（</i>電話）</p>', foot: btn('打給值班人員', { act: 'call', icon: 'phone' }) + two('再通知一次', { go: 'help:sent', icon: 'bell' }) }),
    unknown: (v) => ({ tone: 'hold', big: '還不確定<br>有沒有送到', lead: '先不要重按，正在查。', body: HC.progress([`${hm(v.now)} 手機送出`, '確認對方有沒有收到', '告訴你結果'], 1), foot: two('打給值班人員', { act: 'call', icon: 'phone' }) })
  };
  HC.phone.help = {
    render(v) {
      if (v.state === 'renew' || (v.state === 'expired' && lapsed(v))) return HC.phone.membership.render({ ...v, state: v.state });
      if (v.state === 'extend') return HC.phone.bookings.render({ ...v, state: 'extend' });
      return page(v, { name: '進不去？', ...(helps[v.state] || helps.door)(v) });
    },
    act: { remind: (app) => say(app, '時間到了，LINE 會通知你'), call: (app) => say(app, '示範：會打給（電話）'), months: (app, b) => HC.phone.membership.act.months(app, b), more: (app, b) => HC.phone.bookings.act.more(app, b) }
  };
})();
