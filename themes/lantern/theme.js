/*
 * 提燈。一條繩、一盞紙燈，燈在繩上升降、亮滅、收合，就是門的回答。
 * 規則：
 * 1. 中軸是繩。字分在繩的兩側直排，右邊先說、左邊接著說；時間被繩子分成時與分。
 * 2. 有人來，燈升上來亮起，你的影子落在燈紙上，指示用墨字寫在燈上。
 * 3. 可以進：燈往裡走，圓門（刷碼）或庭院（看臉）打開，燈在屋門口等你。
 * 4. 現在不行：燈收成一片。用過、過期、停用：燈還在，火快熄了。
 * 5. 要動手的東西是木：掛著的木札是選項，紙門的格子是數字鍵。淺木最該按，深木是其他。
 * 6. 換語言只換字：燈、繩、木札三種語言是同一張底圖（門機只存一份）。英文、日文的標題橫著掛在繩上，繩從字後面穿過去（中文是繩子把字分兩邊）；
 *    只有主畫面的英文把影子移到正中間，還有 help 的木札橫過來用兩條繩串。日文主畫面照中文直排，QR 站著。字級由 CSS 用「可用長度 ÷ 字寬」算：--em 是標題最長一行、--sm 是說明整句。
 * 7. 鏡頭在最下面，上面蓋一張半透明的燈紙（assets/veil.webp，燈骨不透明）；鏡頭不調色、不混色，門機才疊得出來。
 * lamp(種類, 直徑, 燈心x, 燈心y) 擺燈；plank() 出木札；素材由 src/render_all.sh 算、src/pack.py 收。
 */
(() => {
  'use strict';
  const { esc } = HT;
  /** 這一頁現在是哪種語言：'en'、'ja'；中文（含沒有翻譯的頁）是空字串 */
  const tongue = (v) => { const w = (HT.words || {})[v.s.lang]; return w && w.page[v.id] ? w.tag : ''; };
  /** 源雲明體的英文字寬（百分之一 em），a–z 照順序；沒列的大寫算 74 */
  const AZ = [57, 66, 55, 65, 56, 40, 58, 68, 34, 33, 63, 35, 99, 67, 61, 66, 63, 48, 49, 38, 67, 56, 86, 58, 57, 51], CAP = { I: 42, M: 99, W: 107, S: 58, ' ': 25, '.': 28, "'": 22, '?': 52, '-': 36 };
  /** 翻譯過的頁，標題橫著掛在繩上、燈掛在字下面；主畫面的字寫在燈紙上，不掛 */
  const hang = (v) => (tongue(v) && v.fam !== 'main' ? 'hang ' : '');
  /** 一行有幾個字寬：漢字與假名算 1；直排時站著的 QR 也算 1 */
  const wide = (t, up) => [...(up ? t.replace('QR', '口') : t)].reduce((n, c) => n + (c > 'ÿ' ? 1 : (AZ[c.charCodeAt(0) - 97] || CAP[c] || 74) / 100), 0);
  /** 標題分幾行：中文、日文照文案；英文一行放得下（字還有 46px）就不拆，放不下又沒給斷行就拆在空白 */
  const lines = (v) => { const { title, lines: l } = v.c; if (tongue(v) !== 'en') return l; return wide(title) < 4.9 || v.fam === 'cool' ? [title] : l.length > 1 ? l : title.split(' '); };
  const fit = (v) => (tongue(v) ? `--em:${Math.max(...lines(v).map((l) => wide(l, !hang(v)))).toFixed(2)};--rows:${lines(v).length};--sm:${(wide(v.c.sub || '') * 1.01).toFixed(2)}` : '');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lamp = (kind, d, y, x = 136, cls = '') => `<i class="la-cord ${cls}" style="left:${x}px;height:${Math.max(0, y - d * .69)}px"></i><div class="la-lamp k-${kind} ${cls}" data-d="${d}" style="--d:${d};--x:${x};--y:${y}">${kind === 'fo' ? '<i class="la-fold"></i>' : ''}<i class="la-body"></i></div>`;
  /** 牆：燈亮著時換成那個燈位照出來的牆（lit 中間、menu 頂端大燈、main 滿版大燈、up 上方小燈） */
  const wall = (at) => `<i class="la-wall"></i>${at ? `<i class="la-wall ${at === 1 ? 'lit' : at}"></i>` : ''}`;
  const word = (s) => esc(s).replace(/(對準下方|通行碼|登記碼|LINE|服務人員|值班人員|邀請你的人|再試一次|工務所|管理員|主辦人)/g, '<span class="nb">$1</span>');
  /** 兩句以上時一句一塊，換行先斷在句子之間；日文用全形空白斷句，換行時那個空白不留 */
  const nb = (s) => s.split(/(?<=[.。]) ?(?=.)|　/).map((x, _, l) => (l.length > 1 ? `<span class="ib">${word(x)}</span>` : word(x))).join('<span class="sp"> </span>');
  /** 直排裡的 QR 站著 */
  const up = (s) => esc(s).replace('QR', '<b class="qr">QR</b>');
  const p = (s, c = '') => (s ? `<p class="${c}">${nb(s)}</p>` : '');
  const flat = (v, c = '') => `<h1 class="flat ${c}">${lines(v).map((l) => `<span>${esc(l)}</span>`).join('')}</h1>`;
  /** 繩的兩側直排：第一行在右、第二行在左；只有一行就全放右邊 */
  const sides = (v, c = '') => { const [a, b] = lines(v); return `<h1 class="${hang(v)}sides ${c} m${Math.max(a.length, (b || '').length)}"><span class="r">${up(a)}</span>${b ? `<span class="l">${up(b)}</span>` : ''}</h1>`; };
  /** 木札：pos 是素材上的位置，按鍵就是那一塊木頭 */
  const plank = (a, pos) => `<button class="la-tag g-${pos} ${a.label.length > 4 ? 'long' : ''}" data-act="${esc(a.act)}"><i></i><span>${esc(a.label)}</span></button>`;
  const keys = (v) => { const l = v.c.actions || []; if (!l.length) return ''; if (l.length === 1) return plank(l[0], l[0].kind === 'primary' ? 'one' : 'dark'); return plank(l[0], 'two-a') + plank(l[1], 'two-b'); };
  const langs = (v) => (v.c.langs ? `<div class="la-langs">${v.c.langs.map((l) => `<button data-act="lang">${esc(l)}</button>`).join('')}</div>` : '');
  /** 主畫面的語言入口：跟「對準下方」同一排，左右各一個，四張都在同一個位置 */
  const tongues = (v) => (v.c.tongues ? `<div class="la-langs duo"><button class="one" data-act="tongue" aria-label="Language">${v.icon('globe', 'regular')}</button></div>` : '');
  const gear = (v) => (v.c.gear ? `<button class="la-gear" data-act="gear" aria-label="設定">${v.icon('gear-six', 'regular')}</button>` : '');
  const ink = (v) => { const [a, b] = lines(v); return `<h1 class="ink"><span>${up(a)}</span>${b ? `<span>${up(b)}</span>` : ''}</h1>`; };
  /** 說明在上、「對準下方」在下；有語言入口時下面那排一定留著，說明才不會跟它擠在同一排 */
  const under = (v) => { const { sub, note } = v.c, scan = note || (v.id === 'main-search' ? sub : ''); return `${scan === sub ? '' : p(sub)}${scan ? `<p class="scan">${v.icon('qr-code', 'regular')}<span>${nb(scan)}</span>${v.icon('arrow-down', 'bold')}</p>` : v.c.tongues ? '<p class="scan"></p>' : ''}`; };
  /** 鏡頭在下、半透明的燈紙在上（燈骨那幾條不透明），人從紙裡透出來。鏡頭本身不調色，門機才疊得出來 */
  const face = (v) => `<div class="la-cam">${v.cam()}<i class="la-veil"></i></div>`;
  /** 燈收平，字寫在下面 */
  const shut = (v, more = '') => wall() + lamp('fo', 200, 152) + `<div class="la-under">${flat(v)}${more || p(v.c.sub)}</div>` + keys(v);
  const news = { 'call-noanswer': 'em', 'call-unknown': 'em', 'lk-down': 'em', usb_fail: 'em' };

  const page = {
    idle(v) {
      const { t, c } = v;
      if (v.id === 'exit-idle') return wall(1) + lamp('on', 168, 316) + sides(v) + `<div class="la-foot">${p(c.sub)}</div>`;
      return wall() + lamp('em', 222, 300) + `<div class="la-time"><b data-show="hh">${t.hh}</b><b data-show="mm">${t.mm}</b></div><div class="la-date"><span data-show="date">${t.date}</span><span data-show="weekday">${t.weekday}</span></div>${c.note ? `<div class="la-foot"><p class="scan">${v.icon('wifi-slash', 'regular')}<span>${nb(c.note)}</span></p></div>` : ''}${langs(v)}`;
    },
    main: (v) => wall('main') + lamp('big', 344, 122) + face(v) + gear(v) + `<div class="la-ink">${ink(v)}</div>` + v.c.actions.map((a, i) => plank(a, i ? 'main-b' : 'main-a')).join('') + `<div class="la-foot low">${under(v)}</div>` + tongues(v),
    pass(v) {
      const { name, note, sub } = v.c, garden = v.id === 'pass-face' || v.id === 'reg-pass';
      return `<i class="la-scene ${garden ? 'garden' : 'gate'}"></i><div class="la-plaque">${flat(v, v.c.title.length < 4 ? 'big' : '')}<h2>${esc(name)}</h2>${tongue(v) ? p(note) + p(sub) : `<p class="">${word([note, sub].filter(Boolean).join('　'))}</p>`}</div>`;
    },
    reject(v) {
      const c = v.c;
      if (c.big) return wall() + lamp('fo', 214, 274) + sides(v) + `<div class="la-big">${esc(c.big)}</div><div class="la-mid">${p(c.sub.slice(c.big.length).trim())}</div>` + keys(v);
      /* 結論都在最上面，因為刷碼時手機擋住下半部。燈說原因：大燈沒亮＝碼不能用；大燈亮著＝去另一扇門（不畫方向，門機不知道在哪一邊） */
      if (/qr|used|revoked|wrongdoor/.test(v.id)) return wall() + lamp(v.id === 'reject-wrongdoor' ? 'on' : 'em', 252, 330, 88) + `<h1 class="${hang(v)}col"><span>${up(c.lines[0])}</span><span>${up(c.lines[1])}</span></h1><p class="colsub">${nb(c.sub)}</p>` + keys(v);
      /* 燈歪過來＝再看一次；掛著沒點＝還沒開通；收成一片＝時間過了，或現在還不能進 */
      if (v.id === 'reject-unknown') return wall(1) + lamp('on', 164, 270, 136, 'peek') + sides(v) + `<div class="la-mid low">${p(c.sub)}</div>` + keys(v);
      if (v.id === 'reject-face') return wall() + lamp('em', 156, 282) + sides(v) + `<div class="la-mid low">${p(c.sub)}</div>` + keys(v);
      return wall() + lamp('fo', 236, 388) + sides(v) + `<div class="la-mid late">${p(c.sub)}</div>` + keys(v);
    },
    menu(v) {
      const { items, steps, rows } = v.c, top = wall('menu') + lamp('big', 400, -92) + `<h1 class="belly">${esc(v.c.title)}</h1>`;
      if (/^(help|lang)$/.test(v.id) && tongue(v) !== 'en') return top + items.map((a, i) => plank(a, 'v' + i)).join('') + keys(v);
      if (steps) return top + `<ol class="la-steps">${steps.map((s, i) => `<li><b>${tongue(v) === 'en' ? i + 1 : '一二三四'[i]}</b>${nb(s)}</li>`).join('')}</ol><i class="la-down">${v.icon('arrow-down', 'light')}</i>` + keys(v);
      if (rows) return top + `<dl class="la-rows">${rows.map(([k, x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('')}</dl>` + keys(v);
      return top + `<div class="la-list${/^(help|lang)$/.test(v.id) ? ' rope' : ''}">${items.map((a) => `<button class="la-tag g-one" data-act="${esc(a.act)}"><i></i><span>${a.icon ? v.icon(a.icon, 'regular') : ''}${esc(a.label)}</span>${a.value ? `<em>${esc(a.value)}</em>` : ''}</button>`).join('')}</div>` + keys(v);
    },
    keypad(v) {
      const c = v.c;
      return '<i class="la-door"></i>' + `<div class="la-ask"><h1>${esc(c.title)}</h1>${c.show ? '' : p(c.sub)}</div>` +
        (c.show ? '<div class="la-digits" data-show="digits"></div>' : `<div class="la-dots">${Array.from({ length: 8 }, (_, i) => `<i data-digit="${i}"></i>`).join('')}</div>`) +
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'ok'].map((n, k) => `<button class="la-w c${k}" ${/^\d$/.test(n) ? `data-key="${n}"` : `data-act="${n}"`}><i></i><span>${n === 'ok' ? esc(c.ok) : n === 'clear' ? esc(c.clear) : n}</span></button>`).join('') +
        c.actions.map((a) => `<button class="la-back" data-act="${esc(a.act)}">${v.icon('arrow-left', 'regular')}<span>${esc(a.label)}</span></button>`).join('');
    },
    cool: (v) => shut(v, `<div class="la-big" data-show="mmss">${esc(v.c.big)}</div>${p(v.c.unit)}${p(v.c.sub, 'soft')}`),
    status: (v) => wall(!news[v.id]) + lamp(news[v.id] || 'on', 148, 274, 136, /sent/.test(v.id) ? 'sway' : '') + sides(v) + `<div class="la-mid low">${p(v.c.sub)}</div>` + keys(v),
    wait: (v) => wall(1) + lamp('on', 190, 300, 136, 'sway') + sides(v) + `<div class="la-foot">${p(v.c.sub)}</div>`,
    reg(v) {
      const c = v.c;
      if (v.id === 'reg-capture') return wall('main') + lamp('big', 344, 122) + face(v) + `<div class="la-ink">${ink(v)}</div><div class="la-mid cap">${p(c.sub)}<div class="la-bar"><i style="width:${c.pct}%"></i></div></div>` + keys(v);
      if (v.id === 'reg-scan') return wall(1) + lamp('on', 148, 274) + sides(v) + `<div class="la-mid low">${p(c.sub)}</div>` + keys(v);
      return wall('up') + lamp('on', 104, 98) + `<div class="la-under up">${flat(v)}${p(c.sub)}<p class="soft">${esc(c.note).replace(/^\d+/, (n) => `<span data-show="left">${n}</span>`)}</p></div>` + keys(v);
    },
    closed: (v) => wall() + (v.c.langs || v.c.actions ? lamp('em', 156, 282) : lamp('em', 200, 296)) + sides(v) + (v.c.langs ? `<div class="la-mid low">${p(v.c.sub)}</div>` + langs(v) : v.c.actions ? `<div class="la-mid low">${p(v.c.sub)}</div>` + keys(v) : `<div class="la-foot">${p(v.c.sub)}</div>`),
    slider: (v) => wall('up') + lamp('em', 236, 170) + `<div class="la-lamp k-on dim" style="--d:236;--x:136;--y:170;opacity:${v.c.value / 100}"><i class="la-body"></i></div><h1 class="onlamp"><small>${esc(v.c.title)}</small><span data-show="bl">${v.c.value}</span></h1><input class="la-range" type="range" data-act="bl-set" data-val="${v.c.value}" aria-label="${esc(v.c.title)}" min="${v.c.levels[0]}" max="${v.c.levels.at(-1)}" step="${v.c.levels[1] - v.c.levels[0]}" value="${v.c.value}">` + keys(v)
  };

  HT.theme({
    id: 'lantern', name: '提燈',
    about: {
      world: '門口掛著一盞紙燈，有人來它就亮，認得你就先走進去替你照路。',
      hero: '一盞和紙提燈。沒有人時只剩餘溫；有人來就升起來亮起，你的影子落在燈紙上；可以進，燈往庭院裡走；不行，燈收成一片。',
      material: 'Blender 算的和紙、竹圈、漆、檜木、土牆與夜裡的庭院，光只從燈裡來，月光在左後方勾邊。',
      type: '源雲明體。筆畫有墨暈，直排，像寫在燈紙和木札上。',
      layout: '一條繩把畫面分成左右，時與分、上句與下句各站一邊。',
      keys: '選項是掛著的木札，按下去會晃；數字是紙門的格子，按到的那格會透光。',
      motion: '同一盞燈在繩上升降、收合；放行時它縮小走進門裡，停在屋門口。',
      fit: '旅宿、茶館、餐館。迎客的地方。'
    },
    swatch: ['#0d1420', '#efe0c4', '#c58d4b', '#2c4632'], glow: '#d9b98a',
    render: (v) => `<div class="la id-${v.id} f-${v.fam}"${tongue(v) ? ` style="${fit(v)}"` : ''}>${page[v.fam](v)}</div>`,
    update(el, v, from) {
      const f = HT.screens[from].fam, root = el.querySelector('.la');
      if (v.fam === 'main' && f === 'main') {
        root.className = `la id-${v.id} f-main`; root.style.cssText = fit(v);
        for (const [s, h] of [['.la-ink', ink(v)], ['.la-foot', under(v)]]) { const x = root.querySelector(s); x.innerHTML = h; if (!still()) x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }); }
        return true;
      }
      if (/^pin(-error)?$/.test(from) && /^pin(-error)?$/.test(v.id)) { el.querySelector('.la-ask').innerHTML = `<h1>${esc(v.c.title)}</h1>${p(v.c.sub)}`; root.classList.toggle('id-pin-error', v.id === 'pin-error'); return true; }
      return false;
    },
    /* 換頁時是同一盞燈在動：記下舊燈的位置，讓新燈從那裡出發 */
    transition(oldEl, newEl, from, to) {
      if (still()) return 0;
      const a = oldEl.querySelector('.la-lamp'), b = newEl.querySelector('.la-lamp'), e = 'cubic-bezier(.3,.05,.15,1)';
      const at = (x) => ({ d: +x.style.getPropertyValue('--d'), x: +x.style.getPropertyValue('--x'), y: +x.style.getPropertyValue('--y') });
      const rest = (el) => [...el.querySelectorAll('.la > :not(.la-lamp):not(.la-cord):not(.la-wall)')];
      rest(oldEl).forEach((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'both' }));
      if (a && b) {
        const p0 = at(a), p1 = at(b);
        b.animate([{ transform: `translate(calc(-50% + ${p0.x - p1.x}px),calc(-50% + ${p0.y - p1.y}px)) scale(${p0.d / p1.d})` }, { transform: 'translate(-50%,-50%) rotate(1.6deg)', offset: .72 }, { transform: 'translate(-50%,-50%) rotate(-.7deg)', offset: .88 }, { transform: 'translate(-50%,-50%)' }], { duration: 820, easing: e });
        rest(newEl).forEach((x, i) => x.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], { duration: 640 + i * 40, easing: 'ease-out' }));
        a.style.visibility = 'hidden'; newEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        return 260;
      }
      if (a && !b && HT.screens[to].fam === 'pass') {
        const g = newEl.querySelector('.la-scene'), garden = g.classList.contains('garden'), p0 = at(a), fly = a.cloneNode(true);
        fly.className = 'la-lamp k-on fly'; fly.dataset.bleed = ''; newEl.querySelector('.la').append(fly);
        fly.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { opacity: 1, offset: .82 }, { transform: `translate(calc(-50% + ${(garden ? 84 : 104) - p0.x}px),calc(-50% + ${(garden ? 291 : 273) - p0.y}px)) scale(${30 / p0.d})`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' }).finished.then(() => fly.remove(), () => {});
        g.animate([{ transform: 'scale(1.16)', opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: e });
        a.style.visibility = 'hidden'; return 420;
      }
      newEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380 }); return 380;
    },
    mount(el, v) {
      const r = el.querySelector('input[type=range]');
      if (r) r.addEventListener('input', () => { r.dataset.val = r.value; el.querySelector('.dim').style.opacity = r.value / 100; v.door.act('bl-set', r); });
    },
    sync(el, v) { if (v.fam === 'keypad') el.querySelector('[data-act=ok]').classList.toggle('off', !el.classList.contains('can-ok')); },
    /* 通行證：能進＝燈亮著、碼貼在燈下的紙上；不能進＝燈收起來 */
    passCard(c) {
      const t = `<h1 class="pt">${esc(c.title)}</h1>`, f = `<div class="pf"><p>${esc(c.sub)}</p><p class="soft">${esc(c.door)}　${esc(c.name)}</p></div>`;
      if (c.qr) return `<div class="la la-card s-${c.state}">${wall(c.state !== 'early' && 'menu')}${lamp(c.state === 'early' ? 'em' : 'big', 420, -124, 171)}${t}<div class="la-paper">${c.qr}</div>${f}</div>`;
      if (c.state === 'in') return `<div class="la la-card s-in"><i class="la-scene garden"></i>${t}${f}</div>`;
      return `<div class="la la-card s-${c.state}">${wall()}${c.state === 'preparing' ? lamp('em', 230, 210, 200, 'sway') : lamp('fo', 230, 250, 200)}${t}${f}</div>`;
    }
  });
})();
