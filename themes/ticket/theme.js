/* 紙面只填共用資料。進場時間、日期及星期由門機時鐘同步。
 *
 * 票的角度只有一條規則：
 *   沒有人　　　票斜放 -3.5°，只剩線（待機）
 *   有人來、要操作　擺正 0°，好讀也好按
 *   可以進　　　跳起來，往右 +2.75°
 *   不能進　　　被退回來，往左 -2.5°，每種原因再有自己的裁法或印法（見 BACK）
 */
(() => {
  'use strict';

  /* 待機是同一張票，關了燈只剩線：齒孔、撕線、拱門，和一輪還沒打掉的太陽。 */
  const teeth = (x, y, step, sweep) => Array.from({ length: 11 }, () => `h${step * 4}a${Math.abs(step) * 6} ${Math.abs(step) * 6} 0 0 ${sweep} ${step * 12} 0`).join('') + `h${step * 4}`;
  const outline = `<svg viewBox="0 0 272 480" fill="none" aria-hidden="true">
    <g stroke="#f9f3df" stroke-width="1.7"><path d="M46 62${teeth(0, 0, 1, 0)}V334a11 11 0 0 0 0 22V432${teeth(0, 0, -1, 0)}V356a11 11 0 0 0 0-22Z"/><path d="M62 345H210" stroke-dasharray="5 6"/></g>
    <path d="M66 226V150a70 70 0 0 1 140 0V226" stroke="#f9f3df" stroke-width="2.4"/><path d="M80 226V150a56 56 0 0 1 112 0V226" stroke="#ff5a1f" stroke-width="2.4"/><path d="M94 226V150a42 42 0 0 1 84 0V226" stroke="#f9f3df" stroke-width="2.4"/>
    <circle cx="136" cy="158" r="22" fill="#ff4b0f"/>
    <path d="M129.53 262.80h12.93v10.77h-12.93ZM129.53 289.51h12.93v10.77h-12.93Z" fill="#f9f3df"/></svg>`;   // 最後一筆是時間的冒號，釘在票的正中央

  const idle = v => `
    <section class="tk-idle">
      ${outline}
      <time class="tk-clock"><b data-show="hh">${v.t.hh}</b><b data-show="mm">${v.t.mm}</b></time>
      ${v.c.note || v.c.langs ? stub(v.c) : `<div class="tk-date"><b data-show="date">${v.t.date}</b> <span data-show="weekday">${v.t.weekday}</span></div>`}
    </section>`;

  const text = HT.esc;
  const icon = (name) => HT.icon(name, 'bold');
  const tagOf = v => HT.words[v.s.lang]?.page[v.id] ? HT.words[v.s.lang].tag : '';

  /* 一行有幾個字寬（em）。英文、日文的標題拿最長一行去除版心，字級就剛好排滿；中文不用這個數字。 */
  const SLIM = { I: .23, ' ': .23, '\'': .21, E: .41, F: .4, L: .4, T: .4, Y: .45, M: .75, W: .71 };   // Anton 大寫，其餘 .49
  const span = line => /^[ -~]+$/.test(line)
    ? [...line.toUpperCase()].reduce((sum, ch) => sum + (SLIM[ch] || .49), 0)
    : [...line].reduce((sum, ch) => sum + (ch < '~' ? .72 : ch < '\u3100' ? .91 : .97), 0);
  const title = lines => `<h1 class="tk-title" style="--em:${Math.max(...lines.map(span)).toFixed(2)}">${lines.map(text).join('<br>')}</h1>`;

  /* 中文句子只有在空間不足時分行，保留逗號和詞組；英文在句點、日文在空格換行。 */
  const pause = html => html.replace('. ', '.<br>').replace('　', '<br>');
  function phrase(line) {
    return pause(text(line).replace(/[^，]+，|通行碼|重新預約|延長|帽子|登記碼|門旁邊|服務人員|值班人員|管理員|工務所/g,
      word => `<span class="tk-word">${word}</span>`));
  }

  /* 拱門只有 188px 寬，兩句話就從逗號分兩行。 */
  const halves = line => pause(text(line).replace('，', '，<br>'));

  function stub(c) {
    if (c.note) return `<p class="tk-offline">${phrase(c.note)}</p>`;
    return `<div class="tk-lang">${c.langs.map(l => `<button type="button" data-act="lang">${text(l)}</button>`).join('')}</div>`;
  }

  /* 票根印場所與時刻；場所名只有中文，英文、日文改印日期。 */
  const place = v => `<div class="tk-date">${tagOf(v) ? `<b data-show="date">${v.t.date}</b>` : `<span>${text(v.ctx.name)}</span>`}<b data-show="time">${v.t.time}</b></div>`;

  function button(a, style = '', mark = '') {
    return `<button type="button" class="tk-btn ${style}" data-act="${text(a.act)}"${a.han ? ` style="--han:${a.han};--em:${span(a.label).toFixed(2)}"` : ''}>
      ${mark ? icon(mark) : ''}<span>${text(a.label)}</span>
    </button>`;
  }

  function actions(c) {
    return (c.actions || []).map(a => button(a,
      a.kind === 'primary' ? 'tk-solid' : 'tk-back',
      a.kind === 'back' && a.act === 'back' ? 'arrow-u-up-left' : a.icon
    )).join('');
  }

  /* ───────── 出口待機、暫停使用：整天亮著，跟待機一樣只留線；有字要讀，所以擺正 ───────── */
  const run = dir => Array.from({ length: 13 }, () => `h${dir * 4}a6 6 0 0 0 ${dir * 12} 0`).join('') + `h${dir * 4}`;
  function wire(v) {
    const { c, id } = v;
    const exit = id === 'exit-idle';
    const arch = (r, ink) => `<path d="M${136 - r} 158V126a${r} ${r} 0 0 1 ${r * 2} 0V158" stroke="${ink}"/>`;
    return `<section class="tk-wire ${exit ? '' : 'tk-closed'}">
      <svg viewBox="0 0 272 480" fill="none" aria-hidden="true">
        <g stroke="#f9f3df" stroke-width="1.7"><path d="M30 28${run(1)}V346a11 11 0 0 0 0 22V452${run(-1)}V368a11 11 0 0 0 0-22Z"/><path d="M46 357H226" stroke-dasharray="5 6"/></g>
        <g stroke-width="2.4">${arch(70, '#f9f3df')}${arch(56, '#ff5a1f')}${arch(42, '#f9f3df')}
        ${exit ? '' : '<path d="M136 84V158M94 158H178" stroke="#f9f3df"/><path d="M129 128v.1M143 128v.1" stroke="#ff5a1f" stroke-width="6" stroke-linecap="round"/>'}</g>
        ${exit ? '<circle cx="136" cy="408" r="27" fill="#ff4b0f"/>' : ''}
      </svg>
      ${title(c.lines)}<p class="tk-note">${phrase(c.sub)}</p>
      ${exit ? icon('arrow-down') : c.langs ? stub(c) : place(v)}
    </section>`;
  }

  /* ───────── 有人來了：同一張票、同一個拱門窗，四種狀態只換油墨和窗裡的內容 ─────────
   * 找人時兩版油墨鬆鬆地錯開；對準就疊印到位，兩道橘線從兩側合上；
   * 沒認出來兩版錯位；沒有網路只印得出深藍那一版，窗裡改放說明。 */
  function guide({ id, c }) {
    const under = id === 'main-unrec' || id === 'reg-scan';
    return `${title(c.lines)}${id === 'reg-capture' ? icon('arrow-up') : ''}${under ? `<p>${phrase(c.sub)}</p>` : ''}`;
  }

  /* 換語言：「對準下方」左右各一個，四種狀態都在同一個位置，換狀態時不重畫。 */
  const tongues = list => list ? `<div class="tk-tongues">${list.map(l => `<button type="button" data-act="lang" lang="${l.tag}">${text(l.label)}</button>`).join('')}</div>` : '';

  function hint({ id, c }) {
    if (id === 'reg-scan') return icon('arrow-down');
    if (id === 'reg-choice') return `<span>${text(c.note).replace(String(c.left), '<span data-show="left">' + c.left + '</span>')}</span>`;
    const down = id !== 'main-aligned' && id !== 'reg-capture';
    return `${down ? icon('qr-code') : ''}<span>${text(c.note || c.sub)}</span>${down ? icon('arrow-down') : ''}
      ${c.pct != null ? '<b><span data-show="pct">' + text(c.pct) + '</span>%</b>' : ''}`;
  }

  function panel({ id, c }) {
    const mark = { 'main-offline': 'wifi-slash', 'reg-scan': 'qr-code', 'reg-choice': 'scan-smiley' }[id];
    const line = id === 'main-offline' || id === 'reg-choice' ? c.sub : '';
    return (mark ? icon(mark) : '') + (line ? `<p>${halves(line)}</p>` : '');
  }

  function camera(v) {
    const c = v.c;
    const gear = c.gear ? `<button class="tk-gear" data-act="gear" aria-label="${text(HT.screens['admin-settings'].cn)}">${icon('gear-six')}</button>` : '';
    return `<section class="tk-sheet tk-feed">
      <div class="tk-lead">${guide(v)}</div>${gear}
      <div class="tk-window">
        <div class="tk-lens">${v.cam()}<i class="tk-veil"></i><div class="tk-panel">${panel(v)}</div></div>
        <svg class="tk-ring" viewBox="0 0 224 177" fill="none" aria-hidden="true"><path pathLength="100" d="M26 181V115a86 86 0 0 1 86-86h1"/><path pathLength="100" d="M198 181V115a86 86 0 0 0-86-86h-1"/></svg>
        <i class="tk-red"></i><i class="tk-key"></i>
      </div>
      ${tongues(c.tongues)}<div class="tk-hint">${hint(v)}</div>
      <div class="tk-stubs">${actions(c)}</div>
    </section>`;
  }

  /* ───────── 可以進：日輪被打掉。讀取中是同一張票，日輪還在 ───────── */
  function admit(v) {
    const { c, id } = v;
    const face = id === 'pass-face' || id === 'reg-pass';
    const wait = id === 'scanning';
    const lines = tagOf(v) === 'ja' ? c.lines.flatMap(line => line.split(/(?<=[を録])(?=[つし])/)) : c.lines;   // お気を／つけて、登録／しました
    return `<section class="tk-sheet tk-pass ${face ? 'tk-face' : 'tk-scan'} ${wait ? 'tk-unpunched' : ''}" data-n="${c.title.length}">
      <div class="tk-hole">${wait ? '' : icon(id === 'exit-pass' ? 'hand-waving' : 'check')}</div>
      ${title(lines)}
      <div class="tk-record">
        ${c.name ? `<p>${text(c.name)}</p>` : ''}<p>${phrase(c.sub)}</p>
        ${c.note ? `<p>${text(c.note)}</p>` : ''}
      </div>
    </section>`;
  }

  /* ───────── 不能進：票被退回來，太陽或拱門出了什麼事，就是原因 ───────── */
  const BACK = {
    'reject-qr': 'expired',          // 過期：整張褪色，銷票戳蓋過日輪
    'reject-used': 'used',           // 用過了：日輪早就打掉，剩一個黑洞
    'reject-revoked': 'revoked',     // 停用：剪刀斜剪成兩半
    'reject-wrongdoor': 'wrongdoor', // 走錯門：左右兩半的拱門對不起來
    'reject-unknown': 'unknown',     // 讀不到：網點粗到看不出圖
    'reject-late': 'late',           // 時間過了：太陽下山，印成夜景
    'reject-face': 'shut',           // 還沒開通：拱門裡的門板關著
    'reject-gen': 'sealed',          // 其他原因：一道封條封住日輪
    'exit-overtime': 'late',         // 超過時間：同一幅日落，但可以走，所以不歪
    'lk-wait': 'shut'                // 正在開門：門板還關著，下一張就打開
  };                                 // 還沒到時間：沿撕線撕成兩截，見 torn

  function returned(v) {
    const { c, id, fam } = v;
    return `<section class="tk-sheet tk-back-sheet tk-b-${BACK[id]} ${fam === 'reject' ? 'tk-lean' : ''}">
      ${title(c.lines)}${c.name ? `<p>${text(c.name)}</p>` : ''}<p>${phrase(c.sub)}</p>
      ${c.actions ? actions(c) : place(v)}
    </section>`;
  }

  function torn({ c }) {
    return `<section class="tk-sheet tk-return tk-early">
      ${title([c.title])}
      <time class="tk-clock">${text(c.big)}</time>
      <p>${text(c.sub.slice(c.big.length).trim())}</p>
    </section>
    <section class="tk-sheet tk-contact">
      <div class="tk-shut">${icon('minus')}</div>
      ${actions(c)}
    </section>`;
  }

  function menu({ c }) {
    const items = c.items.map(a => `
      <button class="tk-option" data-act="${text(a.act)}">
        ${a.icon ? icon(a.icon) : ''}<span>${text(a.label)}</span>
        ${a.value ? `<b>${text(a.value)}</b>` : icon('arrow-up-right')}
      </button>`).join('');
    return `<section class="tk-sheet tk-menu">
      <div class="tk-crown"></div>${title(c.lines)}
      <div class="tk-options">${items}</div>
      <div class="tk-foot">${actions(c)}</div>
    </section>`;
  }

  /* 每顆數字鍵是一枚還沒敲下來的票孔，按下去就看得到底下的桌面。 */
  function keypad({ c }) {
    const field = c.show ? '<span data-show="digits"></span>' : c.sub ? `<p>${text(c.sub)}</p>` :
      Array.from({ length: c.dots }, (_, i) => `<i data-digit="${i}"></i>`).join('');
    const key = n => `<button data-key="${n}"><span>${n}</span></button>`;
    return `<section class="tk-sheet tk-keys">
      ${title([c.title])}<div class="tk-input ${c.show ? 'tk-line' : ''}">${field}</div>
      <div class="tk-pad">
        ${[1,2,3,4,5,6,7,8,9].map(key).join('')}
        <button data-act="clear"><span>${text(c.clear)}</span></button>${key(0)}
        <button data-act="ok"><span>${text(c.ok)}</span></button>
      </div>
      <div class="tk-foot">${actions(c)}</div>
    </section>`;
  }

  /* 要等的時候，倒數就是主角。 */
  function cooling(v) {
    const { c } = v;
    return `<section class="tk-sheet tk-keys tk-cool">
      <div class="tk-crown"></div>${title(tagOf(v) === 'ja' ? c.lines : [c.title])}
      <time class="tk-clock" data-show="mmss">${text(c.big)}</time>
      <p class="tk-unit">${text(c.unit)}</p><p class="tk-note">${phrase(c.sub)}</p>
      <div class="tk-foot">${actions(c)}</div>
    </section>`;
  }

  /* ───────── 等人回應與結果：日輪裡的記號就是進度 ───────── */
  const SIGN = {
    'bell-sent': 'bell-ringing', 'call-sent': 'phone-call', 'call-accepted': 'headset',
    'call-noanswer': 'phone-slash', 'call-unknown': 'question', 'usb_wait': 'dots-three',
    'usb_done': 'check', 'usb_fail': 'x'
  };
  function notice(v) {
    const { c, id } = v;
    const two = (c.actions || []).length > 1;
    const wide = Math.max(...c.lines.map(l => l.length)) > 4;
    return `<section class="tk-sheet tk-call ${two ? 'tk-feed tk-two' : ''} ${c.lines.length < 2 ? 'tk-one' : ''} ${wide ? 'tk-wide' : ''}">
      <div class="tk-signal ${SIGN[id] ? '' : 'tk-doors'}">${SIGN[id] ? icon(SIGN[id]) : ''}</div>
      ${title(c.lines)}<p>${phrase(c.sub)}</p>
      ${two ? `<div class="tk-stubs">${actions(c)}</div>` : c.actions ? `<div class="tk-foot">${actions(c)}</div>` : place(v)}
    </section>`;
  }

  /* 沒有通行碼怎麼辦：一步一聯，號碼就是票號。 */
  function steps({ c }) {
    const lines = c.title.length === 6 ? [c.title.slice(0, 3), c.title.slice(3)] : c.lines;
    return `<section class="tk-sheet tk-keys tk-steps" data-n="${c.steps.length}">
      ${title(lines)}
      <ol>${c.steps.map((s, i) => `<li><b>${i + 1}</b><span>${phrase(s)}</span></li>`).join('')}</ol>
      <div class="tk-foot">${[...c.actions].reverse().map(a => button(a, a.kind === 'primary' ? 'tk-solid' : 'tk-back')).join('')}</div>
    </section>`;
  }

  function slip(v) {
    const { c, fam } = v;
    const main = fam === 'slider' ? `
      <b class="tk-level"><span data-show="bl">${text(c.value)}</span>%</b>
      <div class="tk-levels">${c.levels.map(n =>
        `<button data-act="bl-set" data-val="${n}"><span>${n}</span></button>`).join('')}</div>`
      : `<dl>${c.rows.map(([k, x]) => `<div><dt>${text(k)}</dt><dd>${text(x)}</dd></div>`).join('')}</dl>`;
    return `<section class="tk-sheet tk-feed tk-slip">
      ${title(c.lines)}${main}
      <div class="tk-stubs">${actions(c)}</div>
    </section>`;
  }

  function render(v) {
    const { id, fam, c } = v;
    /* 英文、日文的按鍵記住中文那句有幾個字，圖示才會留在同一點（底圖只要一份）。 */
    if (tagOf(v) && c.actions) HT.copy(id, v.ctx, { ...v.s, lang: '' }).actions.forEach((a, i) => { c.actions[i].han = a.label.length; });
    if (id.startsWith('idle')) return idle(v);
    if (id === 'exit-idle' || (fam === 'closed' && !c.actions)) return wire(v);
    if (fam === 'main' || fam === 'reg') return camera(v);
    if (BACK[id]) return returned(v);
    if (fam === 'reject') return torn(v);
    if (fam === 'pass' || id === 'scanning') return admit(v);
    if (c.items) return menu(v);
    if (c.steps) return steps(v);
    if (c.rows || fam === 'slider') return slip(v);
    if (fam === 'keypad') return keypad(v);
    if (fam === 'cool') return cooling(v);
    return notice(v);
  }

  /* 快速連按時，共用核心的延遲放開可能落到下一鍵。只清理本張票。 */
  function mount(el) {
    const release = () => el.querySelector('.is-down')?.classList.remove('is-down');
    el.addEventListener('pointerdown', release);
    el.addEventListener('pointercancel', release);
    return () => {
      el.removeEventListener('pointerdown', release);
      el.removeEventListener('pointercancel', release);
    };
  }

  /* 有人來了的四種狀態是同一張票：窗框不動，只換字、油墨和窗裡的內容。 */
  function update(el, v) {
    if (v.fam !== 'main' || el.dataset.fam !== 'main') return false;
    el.classList.remove('tk-enter');
    const put = (at, html) => { el.querySelector(at).innerHTML = html; };
    put('.tk-lead', guide(v));
    put('.tk-hint', hint(v));
    if (panel(v)) put('.tk-panel', panel(v));
    return true;
  }

  /* 目前的亮度是被打掉的那一孔；房號一個字一格，再打字時前面的不會動。 */
  function sync(el, v) {
    el.querySelectorAll('[data-val]').forEach(b => b.classList.toggle('on', +b.dataset.val === +v.s.bl));
    const line = el.querySelector('.tk-line span');
    if (line && line.children.length !== v.s.digits.length) line.innerHTML = [...v.s.digits].map(n => `<b>${n}</b>`).join('');
  }

  function transition(oldEl, newEl, from, to, v) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    /* 讀到通行碼：票留在原地，直接打掉日輪。 */
    if (from === 'scanning' && newEl.querySelector('.tk-scan')) {
      newEl.classList.add('tk-struck');
      return 0;
    }
    oldEl.classList.add('tk-out');
    oldEl.parentNode.appendChild(oldEl);
    newEl.classList.add(v.fam === 'reject' ? 'tk-recoil' : 'tk-enter');
    return 440;
  }

  /* ───────── 手機通行證 342×452：門機給你的就是這一張 ─────────
   * 有碼時 QR 站在拱門裡，靠兩版油墨分狀態；沒有碼時跟門機的退票同一種印法。 */
  function passCard(p) {
    const rest = p.big ? p.sub.slice(p.big.length).trim() : p.sub;
    const head = `<header><h1>${text(p.title)}</h1>${p.big ? `<strong>${text(p.big)}</strong>` : ''}<p>${phrase(rest)}</p></header>`;
    const foot = `<footer><span>${text(p.place)}</span><b>${text(p.door)}</b><b>${text(p.name)}</b></footer>`;
    const art = p.qr ? `<i class="pc-red"></i><i class="pc-key"></i><div class="pc-qr">${p.qr}</div>` : '<div class="pc-art"><i></i></div>';
    const over = { in: `<div class="pc-hole">${icon('check')}</div>`, used: '<div class="pc-hole pc-void"></div>', expired: '<i class="pc-cancel"></i>', preparing: '<i class="pc-head"></i>', offline: icon('wifi-slash') }[p.state] || '';
    const sheet = `<i class="pc-paper"></i>${art}${over}${head}${foot}`;
    /* 沒有碼的狀態標題放大；六個字以上再收一級 */
    const plain = p.qr ? '' : p.title.length > 5 ? 'pc-plain pc-long' : 'pc-plain';
    return p.state === 'paused'
      ? `<div class="pc pc-paused pc-plain"><div class="pc-half">${sheet}</div><div class="pc-half" aria-hidden="true">${sheet}</div></div>`
      : `<div class="pc pc-${p.state} ${plain}">${sheet}</div>`;
  }

  HT.theme({
    id: 'ticket', name: '票根',
    swatch: ['#ff4b0f', '#14223d', '#f9f3df', '#ffaf58'], glow: '#ff8a45',
    about: {
      world: '門口是一座小劇院，可以進場時，你面前的票會被打掉一輪太陽。',
      hero: '拱門裡的那輪太陽。沒有人時只剩線，有人來時拱門變成鏡頭窗。可以進，太陽被打掉。不能進，看太陽出了什麼事：過期是整張褪色再蓋銷票戳，還沒到時間是撕成兩截，用過了只剩黑洞，停用被斜剪，走錯門是拱門對不上，時間過了是太陽下山。',
      material: '象牙紙、深藍與橘紅兩版油墨。左上方的光在紙纖維、齒孔和撕線上留下明暗，孔底透出橘紅桌面。',
      type: 'Anton 把時刻排成醒目的窄體數字，黑體粗字保留票券的印刷份量，日期用 Barlow Condensed。',
      layout: '票身承載結果，票根承載下一步。沒有人時票斜放，有人來就擺正，可以進往右跳，不能進往左歪。掃碼時結果和下一步都在手機擋不到的上方。',
      keys: '數字鍵是一枚枚還沒敲下來的票孔，按下去就掉下去，露出底下的橘紅。協助選單一聯一個選項。',
      motion: '可以進時紙面受壓，太陽翻落，孔底留下勾記。兩版油墨疊得準不準，就是認得準不準。',
      fit: '適合付費場館和包場活動，把入場、驗票和時間限制串在同一張票上。'
    },
    render, mount, update, sync, transition, passCard
  });
})();
