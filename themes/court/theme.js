/*
 * 場線。地上有一條線，它怎麼跑就是門的回答。
 * 1. 線只有一條：白漆走在橘紅跑道上。待機時隔開時與分，有人來就繞過人、跑到底下指著掃碼環，可以進就畫成勾。
 * 2. 不能進的每一種原因，線的下場都不同：折返、磨掉、衝過終點、打叉、立成路牌、斷開、跑遠、還沒畫、撞線。
 * 3. 場地與線是 src/lines.py 用同一張高度圖算的光；這裡只用路徑當遮罩，把線沿著跑道揭開。
 * 4. 同一塊的字都在同一條斜軸上；要按的東西是一整條跑道，最該按的那條漆成白的。
 */
(function () {
  'use strict';

  const { esc } = HT;
  const root = () => (window.HC_ROOT || '') + 'themes/court/assets/';
  const icon = (name, weight = 'bold') => HT.icon(name, weight);
  const show = (key, val) => `<span data-show="${key}">${esc(val)}</span>`;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let made = 0;

  /* ───────── 線：run 是會跑的路徑 [路徑, 揭開的寬]，also 是一開始就在的標線。路徑與 src/lines.py 相同 ───────── */
  const FLAT = 'M-50 294H330';
  const LINES = {
    main: { run: [['M34-40V210a52 52 0 0 0 52 52a50 50 0 0 1 50 50V520', 53]], also: '<path d="M-9 320H108M164 320H281" stroke-width="18"/>' },
    lens: { run: [['M246 324V-40', 44]] },
    down: { run: [['M330 366H182a46 46 0 0 0-46 46V520', 58]] },
    face: { run: [['M-65-53L56 95Q79 125 111 102L333-55', 108]] },
    code: { run: [['M-44 225L62 367Q87 401 116 370L334 161', 130]] },
    turn: { run: [['M330 234H142a61 61 0 0 0 0 122H244', 86]], also: '<path d="M28 190V402" stroke-width="20"/>' },
    worn: { run: [['M-40 378L320 208', 112]] },
    used: { run: [[FLAT, 122]], also: '<path d="M214 186V402" stroke-width="136"/>' },
    cross: { run: [[FLAT, 106], ['M46 190L226 398', 48], ['M226 190L46 398', 48]] },
    sign: { run: [['M70 520V204', 108]], also: '<path d="M14 169H262" stroke-width="76"/>' },
    broken: { run: [[FLAT, 210]] },
    gone: { run: [['M-50 236H150a62 62 0 0 1 62 62V500', 102]] },
    draft: { run: [[FLAT, 116]] },
    stop: { run: [['M136 520V238', 118]], also: '<path d="M20 228H252" stroke-width="42"/>' },
    rise: { also: '<path d="M136 520V180" stroke-width="122"/>' },
    hold: { run: [['M-50 356H330', 74]] },
    fork: { run: [['M-50 290H92C140 290 136 258 184 258H330', 58], ['M-50 290H92C140 290 136 322 184 322H330', 58]] }
  };
  /** 主畫面跑道左邊是同一面牆，不透出鏡頭；鏡頭從跑道右緣開始 */
  const WALL = '<path d="M0 0H34V210a52 52 0 0 0 52 52a50 50 0 0 1 50 50V318H0Z" fill="#fff" stroke="none"/>';
  const LAP = 'M100 196H172a72 72 0 0 1 0 144H100a72 72 0 0 1 0-144';

  /** 把一張算好的場地用遮罩揭開；inner 是遮罩裡白色的形狀 */
  function reveal(file, inner, cls = '', box = '0 0 272 480') {
    const id = 'ct' + (++made), [, , w, h] = box.split(' ');
    return `<svg class="ct-line ${cls}" viewBox="${box}" aria-hidden="true"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><g fill="none" stroke="#fff">${inner}</g></mask><image href="${root()}${file}.webp" width="${w}" height="${h}" preserveAspectRatio="none" mask="url(#${id})"/></svg>`;
  }
  function line(name, cls = '') {
    const { run = [], also = '' } = LINES[name];
    return reveal(name, also + run.map(([d, w], i) => `<path class="ct-run" style="--i:${i}" d="${d}" stroke-width="${w}" pathLength="100"/>`).join(''), 'l-' + name + ' ' + cls);
  }
  /** 環形跑道。how：lap 繞圈、full 接上了、stub 停住、loose 斷斷續續 */
  function lap(how) {
    const ring = (cls, w) => `<path class="${cls}" d="${LAP}" stroke-width="${w}" pathLength="100" transform="rotate(-10 136 268)"/>`;
    return reveal('lap', ring('', 57), 'ct-ring') + reveal('lap-on', ring('ct-go is-' + how, 25), 'ct-ring');
  }
  /** 往門口跑的直線跑道，白漆一段一段往上 */
  const climb = () => line('rise') + reveal('rise-on', '<path class="ct-climb" d="M136 520V196" stroke-width="46" pathLength="100"/>');

  /* ───────── 字 ───────── */
  const nb = (s) => esc(s).replace('LINE 看', 'LINE<br>看').replace(/(或拿下口罩再試|這張照常可以用|刷臉和通行碼，?|照常可以用|LINE 裡的|門旁邊的 QR|請在門口|請等一下|等一下|登記碼對準下方|對準下方|通行碼|登記碼|LINE|QR|服務人員|值班人員|邀請你的人|再試一次|再看一次|工務所|管理員|主辦人|重新預約|自動略過|先不要重按|直接開門|開門出去|可以用|（[^）]+）)/g, '<span class="nb">$1</span>');
  /** 外語說明排不下時斷在句子之間；中文只保護詞組 */
  const phrase = (s) => (/[.,] |　/.test(s) ? s.split(/(?<=[.,]) |　/).map((x) => `<span class="ph">${esc(x)}</span>`).join(' ') : nb(s));
  const p = (s, cls = '') => (s ? `<p class="${cls}">${phrase(s)}</p>` : '');
  /** 換成英文、日文的頁面 */
  const foreign = (v) => Boolean(v && HT.words[v.s.lang]?.page[v.id]);
  /** 中文照字數分級；外語一行一個詞組，上限寫在 CSS，再由 fit 縮到最長那行剛好滿版 */
  function heading(v, lines = v.c.lines) {
    const most = Math.max(...lines.map((s) => s.length));
    return `<h1 class="ct-head ${foreign(v) ? 'fit l' + lines.length : most > 6 ? 'nx' : 'n' + most}">${lines.map((s) => `<span>${esc(s)}</span>`).join('')}</h1>`;
  }
  function fit(el) {
    el.querySelectorAll('.fit').forEach((h) => {
      h.style.fontSize = '';
      const css = getComputedStyle(h), room = h.clientWidth - parseFloat(css.paddingLeft) * 2, wide = Math.max(...[...h.children].map((s) => s.offsetWidth));
      if (wide > room) h.style.fontSize = Math.floor(parseFloat(css.fontSize) * room / wide) + 'px';
    });
  }
  const say = (html, cls = '') => `<div class="ct-say ${cls}">${html}</div>`;

  /* ───────── 要按的東西：每個選項是一整條跑道 ───────── */
  function row(a) {
    const back = a.kind === 'back';
    return `<button class="ct-row ct-${a.kind}" data-act="${esc(a.act)}">${back ? icon('arrow-left') : ''}<span>${esc(a.label)}</span>${back ? '' : icon('arrow-right')}</button>`;
  }
  const actions = (c, cls = '') => (c.actions && c.actions.length ? `<div class="ct-actions ${c.actions.length > 1 ? 'two' : ''} ${cls}">${c.actions.map(row).join('')}</div>` : '');
  const languages = (c) => (c.langs ? `<div class="ct-langs">${c.langs.map((s) => `<button data-act="lang">${esc(s)}</button>`).join('')}</div>` : '');
  const gear = (c) => (c.gear ? `<button class="ct-gear" data-act="gear" aria-label="設定">${icon('gear-six')}</button>` : '');

  /* ───────── 待機（已定案） ───────── */
  function paint(contents) {
    return `<svg class="ct-paint" viewBox="0 0 272 480" aria-hidden="true">${contents}</svg>`;
  }
  const stripe = (d, width, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" pathLength="100"/>`;
  function idle(v) {
    const header = v.c.note ? `<p>${esc(v.c.note).replace('，', '，<br>')}</p>` :
      `<b data-show="date">${v.t.date}</b><span data-show="weekday">${v.t.weekday}</span>`;
    const curve = 'M228 -70V148a92 92 0 0 1-92 92 92 92 0 0 0-92 92V550';
    return paint(`
      <g transform="translate(136 240) skewX(-10) translate(-136 -240)">
        ${stripe(curve, 60, 'var(--chalk)') + stripe(curve, 54, '#000') + stripe(curve, 4, 'var(--clay)')}
      </g>
      <g class="ct-numbers ct-raised">
        <text data-show="hh" x="24" y="190" textLength="163" lengthAdjust="spacingAndGlyphs">${v.t.hh}</text>
        <text data-show="mm" x="78" y="409" textLength="158" lengthAdjust="spacingAndGlyphs">${v.t.mm}</text>
      </g>
    `) + `<div class="ct-date">${header}</div>` + languages(v.c);
  }

  /** 長時間亮著的頁：黑底，只留線的邊。出口的線往下帶到掃碼環，暫停使用的線打叉 */
  function dark(v) {
    const { c } = v, edge = (d) => stripe(d, 60, 'var(--chalk)') + stripe(d, 54, '#000') + stripe(d, 4, 'var(--clay)');
    const art = v.fam === 'closed'
      ? `<g transform="translate(136 312) skewX(-10) translate(-136 -312)">${edge('M-40 312H312')}</g><g stroke-linejoin="round">${stripe('M68 236L204 388M204 236L68 388', 34, 'var(--chalk)') + stripe('M70 238L202 386M202 238L70 386', 28, '#000')}</g>`
      : edge('M330 292H214a78 78 0 0 0-78 78V520') + stripe('M121 446l15 15 15-15', 4, 'var(--clay)');
    return paint(art) + say(heading(v) + p(c.sub), 'ct-top') + languages(c);
  }

  /* ───────── 有人來了：滿版鏡頭。線從上面進來，繞過人，從兩個選項中間直直跑到掃碼環 ───────── */
  const aim = (v) => heading(v) + (v.id === 'main-search' ? '' : p(v.c.sub));
  /** 跑道兩側的字都寫成兩行，放得大又不貼邊。英文在空格斷，日文在詞的後面斷 */
  const half = (s) => esc(s).replace(/^(呼叫|需要|我是|對準|還沒有|現場|QRが|.+を)(..+)$/, '$1<br>$2').replace(/ (\w+)$/, '<br>$1');
  /** 箭頭左右：一邊寫怎麼做，一邊是要對準的東西。最下排讓給語言時，兩邊都縮成一行 */
  function foot(v) {
    const hint = v.id === 'main-aligned' ? '' : v.c.note || v.c.sub;
    return (hint && `<p>${v.c.tongues ? esc(hint) : half(hint)}</p>`) + icon('qr-code');
  }
  const tongues = (v) => (v.c.tongues ? `<div class="ct-tongues">${v.c.tongues.map((l) => `<button data-act="lang" lang="${esc(l.tag)}"><span>${esc(l.label)}</span></button>`).join('')}</div>` : '');
  const below = (v) => `<div class="ct-foot ${v.c.tongues ? 'low' : ''}">${foot(v)}</div>` + tongues(v);
  const side = (v, a) => `<button class="ct-row ct-${a.kind} ${foreign(v) ? 'fit' : ''}" data-act="${esc(a.act)}"><span>${half(a.label)}</span></button>`;
  const mirror = (v) => `<div class="ct-cam">${v.cam()}</div><i class="ct-veil"></i><i class="ct-slab"></i>`;
  function main(v) {
    if (v.id === 'main-offline') {
      return line('down') + gear(v.c) + say(heading(v) + p(v.c.sub), 'ct-top') + actions(v.c)
        + (v.c.tongues ? below(v) : `<p class="ct-aside">${esc(v.c.note).replace('對準', '<wbr>對準')}</p>`);
    }
    return mirror(v) + reveal('ground', WALL) + `<div class="ct-sides">${v.c.actions.map((a) => side(v, a)).join('')}</div>` + line('main', 'ct-over') + gear(v.c) + say(aim(v), 'ct-aim') + below(v);
  }
  /** 登記臉部才要看鏡頭：線靠右往上跑，指著鏡頭；標題和臉都在線的左邊 */
  function capture(v) {
    return mirror(v) + line('lens', 'ct-over') + say(heading(v) + p(v.c.sub), 'ct-aim') + `<b class="ct-pct">${show('pct', v.c.pct)}<small>%</small></b>` + actions(v.c);
  }

  /* ───────── 可以進、不能進 ───────── */
  function passed(v) {
    const { c, id } = v, face = id === 'pass-face' || id === 'reg-pass';   // 其他都是刷碼，手機會擋住下半部
    const text = [p(c.name, 'ct-name'), heading(v, id === 'pass-face' && foreign(v) ? c.title.split(' ') : c.lines), p(c.sub), p(c.note)];
    if (!face) text.splice(0, 2, text[1], text[0]);
    return line(face ? 'face' : 'code') + say(text.join(''), face ? 'ct-face' : 'ct-code');
  }
  const WHY = { time: 'turn', qr: 'worn', used: 'used', revoked: 'cross', wrongdoor: 'sign', unknown: 'broken', late: 'gone', face: 'draft', gen: 'stop' };
  function denied(v) {
    const { c } = v;
    const why = WHY[v.id.slice(7)], sign = why === 'sign';
    const text = c.big ? heading(v, [c.title]) + `<p class="ct-when"><b>${esc(c.big)}</b><span>${esc(c.sub.slice(c.big.length).trim())}</span></p>`
      : heading(v) + (sign ? '' : p(c.sub));
    return line(why) + say(text, 'ct-top') + (sign ? `<p class="ct-sign ${c.sub.length > 7 ? 'long' : ''}"><span>${esc(c.sub)}</span></p>` : '') + actions(c);
  }

  /* ───────── 選項、步驟、密碼 ───────── */
  function menu(v) {
    const { c } = v, at = c.items.length;
    return say(heading(v), 'ct-top') + `<div class="ct-options k${at}">${c.items.map((a, i) => `<button class="ct-option" data-act="${esc(a.act)}"><b aria-hidden="true"><i>${i + 1}</i></b><span>${esc(a.label)}</span>${a.value ? `<em>${esc(a.value)}</em>` : icon('arrow-right')}</button>`).join('')}</div>` + actions(c);
  }
  function steps(v) {
    const { c } = v, t = c.title;
    return say(heading(v, t.length > 5 && !foreign(v) ? [t.slice(0, 3), t.slice(3)] : [t]), 'ct-top')
      + `<ol class="ct-steps k${c.steps.length}">${c.steps.map((s, i) => `<li><b aria-hidden="true"><i>${i + 1}</i></b><p>${foreign(v) ? esc(s).replace('　', ' ') : nb(s)}</p></li>`).join('')}</ol>` + actions(c);
  }
  function keypad(v) {
    const { c } = v;
    const entry = c.show ? show('digits', v.s.digits) : Array.from({ length: c.dots }, (_, i) => `<i data-digit="${i}"></i>`).join('');
    const key = (n) => `<button data-key="${n}"><span>${n}</span></button>`;
    return '<i class="ct-plates"></i>' + say(heading(v) + p(c.sub), 'ct-top') + `<div class="ct-entry"><div>${entry}</div><button data-act="clear"><span>${esc(c.clear)}</span></button></div>
      <div class="ct-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(key).join('')}<button data-act="back"><span>${esc(c.actions[0].label)}</span></button>${key(0)}<button data-act="ok"><span>${esc(c.ok)}</span></button></div>`;
  }

  /* ───────── 其他 ───────── */
  const RING = { 'bell-sent': 'lap', 'call-sent': 'lap', 'call-accepted': 'full', 'call-noanswer': 'stub', 'call-unknown': 'loose' };
  const REST = { 'reg-scan': 'down', 'reg-choice': 'fork', 'lk-down': 'stop', 'ud-na': 'draft', usb_done: 'code', usb_fail: 'broken' };
  function other(v) {
    const { c, fam, id } = v;
    if (RING[id]) return `<div class="ct-lapbox">${lap(RING[id])}</div>` + say(heading(v), 'ct-top') + `<p class="ct-mid">${phrase(c.sub).replace('，', '，<br>')}</p>` + actions(c);
    if (fam === 'wait') return climb() + say(heading(v) + p(c.sub), 'ct-top');
    if (fam === 'cool') return line('hold') + say(heading(v) + p(c.sub), 'ct-top') + `<div class="ct-clock"><b>${show('mmss', c.big)}</b><p>${esc(c.unit)}</p></div>` + actions(c);
    if (fam === 'slider') {
      return say(heading(v), 'ct-top') + `<b class="ct-bright">${show('bl', c.value)}<small>%</small></b><div class="ct-level">${c.levels.map((n) => `<button data-act="bl-set" data-val="${n}" style="--n:${n}"><span>${n}</span></button>`).join('')}</div>` + actions(c);
    }
    if (c.rows) return say(heading(v), 'ct-top') + `<dl class="ct-facts">${c.rows.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>` + actions(c);
    const note = c.left ? `<p class="ct-left">${esc(c.note).replace(String(c.left), show('left', c.left))}</p>` : '';
    return line(REST[id] || 'hold') + say(heading(v) + p(c.sub) + note, 'ct-top') + actions(c) + languages(c);
  }

  function render(v) {
    if (v.fam === 'idle' && !v.c.title) return idle(v);
    if (v.fam === 'idle' || (v.fam === 'closed' && !v.c.actions)) return dark(v);
    if (v.fam === 'main') return main(v);
    if (v.id === 'reg-capture') return capture(v);
    if (v.fam === 'pass') return passed(v);
    if (v.fam === 'reject') return denied(v);
    if (v.fam === 'keypad') return keypad(v);
    if (v.c.items) return menu(v);
    if (v.c.steps) return steps(v);
    return other(v);
  }

  function mount(el) {
    fit(el);
    document.fonts.ready.then(() => fit(el));
  }

  /** 找你、認你、沒認出來是同一頁：鏡頭不重來，只換字和最下面那行 */
  function update(el, v, from) {
    const same = (id) => /^main-(search|aligned|unrec)$/.test(id);
    if (!same(from) || !same(v.id)) return false;
    const words = el.querySelector('.ct-aim');
    words.innerHTML = aim(v);
    fit(el);
    el.querySelector('.ct-foot').innerHTML = foot(v);
    if (!still()) words.animate([{ opacity: 0, translate: '-13px 0' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
    return true;
  }

  /** 讓下一條跑道從斜切線接棒。返回時退回原來的方向 */
  function transition(oldEl, newEl, from, to, v) {
    if (still()) return 0;
    const back = v.fam === 'idle' || (to === 'main-search' && !from.startsWith('idle'));
    const start = back ? 'polygon(-25% 0,-25% 0,-45% 100%,-45% 100%)' : 'polygon(145% 0,145% 0,125% 100%,125% 100%)';
    newEl.animate([{ clipPath: start }, { clipPath: 'polygon(0 0,120% 0,100% 100%,-20% 100%)' }], { duration: 310, easing: 'cubic-bezier(.4,0,.16,1)' });
    return 320;
  }

  /* ───────── 手機通行證：同一塊場地，碼是漆在跑道上的一塊白 ───────── */
  const CARD = { ok: 'card-s', offline: 'card-s', soon: 'card-s', early: 'card-wait', in: 'card-check', preparing: 'card-draft', expired: 'card-worn', used: 'card-used', paused: 'card-cross' };
  function passCard(c) {
    const who = `<div class="ct-who"><b>${esc(c.door)}</b><span>${esc(c.name)}</span></div>`;
    const sub = c.big ? `<p class="ct-when"><b>${esc(c.big)}</b><span>${esc(c.sub.slice(c.big.length).trim())}</span></p>`
      : c.state === 'offline' ? `<p>${icon('wifi-slash')}<span>${esc(c.sub).replace('，', '，<br>')}</span></p>` : `<p>${nb(c.sub)}</p>`;
    return `<div class="ct-card s-${c.state} ${c.qr ? 'has-qr' : ''}"><i class="ct-floor" style="background-image:url(${root()}${CARD[c.state]}.webp)"></i>
      ${say(heading(0, [c.title]) + sub)}${c.qr ? `<div class="ct-qr">${c.qr}</div>` : ''}${who}</div>`;
  }

  HT.theme({
    id: 'court', name: '場線',
    about: {
      world: '地上有一條線，跟著它走就對了。',
      hero: '一條走在橘紅跑道上的白漆。待機時隔開時與分；有人來就繞過人，跑到底下指著掃碼環；可以進，它畫成一個勾衝出畫面；不能進，它折返、磨掉、打叉、立成路牌或撞線，每種原因下場都不同。',
      material: '藍色橡膠場地、橘紅跑道、厚白漆，用同一張高度圖算光。光從左上低低掃過來，漆有邊、有影子，踩久的地方會露出底下的顆粒。',
      type: 'Barlow Condensed 粗斜數字，像起跑線上的道次。中文用 HT Sans TC 特粗字，同一塊的字都靠在同一條斜軸上。',
      layout: '有人來了，跑道從中間穿過，左邊是牆、右邊是鏡頭，兩個選項各站一邊。掃碼的結果都在手機遮不到的上方，線佔下半。刷臉放行沒有手機擋，字放到最大。',
      keys: '一個選項就是一整條跑道，最該按的那條漆成白色，按下去反黑。密碼是十塊記分牌，按下會沉。',
      motion: '線沿著跑道跑出來，起跑快、收得穩。通知時白線繞著環形跑道跑，等到有人收到才接成一圈。',
      fit: '健身房、付費場館、活動入口。線會帶動視線，選項整條都能按，站著也好用。'
    },
    swatch: ['#1a45c4', '#f2512b', '#fffdf2', '#040d21'], glow: '#ff7a4d',
    render, mount, update, transition, passCard
  });
})();
