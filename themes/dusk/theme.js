/*
 * 夜歸。同一棟房子三個距離：街上（整棟樓）→ 你家的窗 → 牆上的壁龕與小窗。
 * 規則：
 * 1. 沒有人、刷碼的結果、通知，都在「街上」看：字在天空，下半部給樓，掃碼時手機擋住的正好是樓。
 * 2. 有人來、看臉的結果，走近「窗」：人出現在窗玻璃裡；認得你，窗裡的燈就亮。
 * 3. 需要動手的（協助、數字）在「牆」上：每個選擇是一個亮著的壁龕或一扇窗。碼本身不能用時，也走到牆邊看一件東西。
 * 燈＝結果：你家的窗亮＝可以進；只剩門燈＝現在不行；一層一層亮＝正在找人。
 * 天色跟著時間走（五段）。street() 出街景，room() 出窗，wall() 出牆，keys() 出底座按鍵。素材由 src/render_all.sh → bake.py 產生。
 */
(() => {
  'use strict';
  const { esc } = HT;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 天色：清晨、白天、斜陽、黃昏、夜 */
  const sky = (t) => { const h = t.hour + t.min / 60; return h < 5 || h >= 18.5 ? 'night' : h < 7 ? 'dawn' : h < 15 ? 'day' : h < 17 ? 'gold' : 'dusk'; };
  /* 待機是真黑：房子和天空都不畫，只留門口的燈和一扇鄰居的窗；你家那扇等你回來才亮。 */
  /** 街景的燈 */
  const lit = {
    'pass-qr': 'stair f2 home', 'pass-visitor': 'stair f1', 'exit-pass': 'f1 f2 home', 'exit-overtime': 'f1',
    'exit-idle': 'f1 door', 'call-sent': 'stair f1 f2 home', 'bell-sent': 'home', 'call-accepted': 'f2', 'call-noanswer': '',
    'call-unknown': 'stair', scanning: 'stair', 'lk-wait': 'stair door', 'lk-down': 'stair', usb_wait: 'stair f1', usb_done: 'stair f1 f2 home wing', usb_fail: '', 'reject-wrongdoor': 'wing', 'reg-scan': 'f1'
  };
  const layers = (names, cls = '') => names.split(' ').filter(Boolean).map((n, i) => `<i class="du-lt lt-${n} ${cls}" style="--i:${i}"></i>`).join('');
  const street = (v, behind = '', on = lit[v.id] ?? '', open = false) => `<div class="du-view du-street"><i class="du-sky"></i>${behind}<i class="du-bd"></i>${layers(on, /sent|wait|scan/.test(v.id) ? 'climb' : '')}${open ? '<i class="du-op"></i>' : ''}</div>`;
  const room = (v, inside, kind) => `<div class="du-view du-room"><div class="du-pane">${inside}</div><i class="du-wn wn-${kind}"></i></div>`;
  const wall = (kind) => `<div class="du-view du-wall wl-${kind}"></div>`;
  /** 碼不能用的三種：過期＝窗簾拉上了；用過了＝鑰匙掛回去了；讀不到＝玻璃磚只亮了零零落落的幾格 */
  const SPENT = { 'reject-qr': 'curtain', 'reject-used': 'keys', 'reject-unknown': 'blocks' };

  /** 換成英文、日文的頁面：標題一行一個詞組、不折行；ONE 這幾頁位置矮，標題併成一行 */
  const foreign = (v) => Boolean(HT.words[v.s.lang]?.page[v.id]);
  const ONE = /^(main-unrec|reject-time)$/;
  const title = (v, cls = '') => (v.c.title ? `<h1 class="${cls}${foreign(v) ? ' fit' : ''}">${(foreign(v) && ONE.test(v.id) ? [v.c.title] : v.c.lines).map((l) => `<span>${esc(l)}</span>`).join('')}</h1>` : '');
  /** 外語標題的上限寫在 CSS，這裡只縮到最長那行剛好滿版 */
  const fit = (el) => el.querySelectorAll('h1.fit').forEach((h) => {
    h.style.fontSize = '';
    const wide = Math.max(...[...h.children].map((s) => s.offsetWidth));
    if (wide > h.clientWidth) h.style.fontSize = Math.floor(parseFloat(getComputedStyle(h).fontSize) * h.clientWidth / wide) + 'px';
  });
  /** 外語說明排不下時斷在句子之間；中文只保護詞組 */
  const say = (s) => /[.,] |　/.test(s) ? s.split(/(?<=[.,]) |　/).map((x) => `<span class="ph">${esc(x)}</span>`).join(' ') : esc(s).replace(/(對準下方|通行碼|登記碼|LINE|服務人員|值班人員|邀請你的人|再試一次|工務所|管理員|主辦人)/g, '<span class="nb">$1</span>');
  const p = (s, cls = '') => (s ? `<p class="${cls}">${say(s)}</p>` : '');
  /** zh：換成外語時同一顆鍵的中文。圖示有沒有、放哪裡都照中文，三種語言才用得了同一張底圖 */
  const key = (v, a, zh) => {
    const sign = a.icon || (a.kind === 'back' && /返回|取消/.test((zh || a).label) ? 'arrow-left' : '');
    return `<button class="du-key ${a.kind === 'primary' ? 'lamp' : 'wood'}" data-act="${esc(a.act)}"${zh ? ` style="--n:${zh.label.length}"` : ''}>${sign ? v.icon(sign, 'regular') : ''}<span>${esc(a.label)}</span></button>`;
  };
  /** 底座：最該按的那顆是亮著的窗，其他是木塊 */
  const keys = (v) => {
    const l = v.c.actions || [], zh = foreign(v) ? HT.copy(v.id, v.ctx, { ...v.s, lang: '' }).actions : [];
    return l.length ? `<div class="du-keys n${l.length}">${l.map((a, i) => key(v, a, zh[i])).join('')}</div>` : '';
  };
  const langs = (v) => (v.c.langs ? `<div class="du-langs">${v.c.langs.map((l) => `<button data-act="lang">${esc(l)}</button>`).join('')}</div>` : '');
  /** 主畫面的語言入口：跟「對準下方」同一排、靠右，四張都在同一個位置 */
  const tongues = (v) => (v.c.tongues ? `<div class="du-tongues">${v.c.tongues.map((t) => `<button data-act="lang" lang="${t.tag}"><span>${esc(t.label)}</span></button>`).join('')}</div>` : '');
  const gear = (v) => (v.c.gear ? `<button class="du-gear" data-act="gear" aria-label="設定">${v.icon('gear-six', 'regular')}</button>` : '');

  const guide = (v) => {
    const { sub, note } = v.c, scan = note || (v.id === 'main-search' ? sub : ''), row = v.c.tongues, down = v.icon('arrow-down', 'bold');   // 有語言可選時這一排右邊要放語言，QR 圖示的位子讓給箭頭
    return `${title(v)}${scan === sub ? '' : p(sub)}${scan ? `<p class="du-scan${row ? ' row' : ''}">${row ? down : v.icon('qr-code', 'regular')}<span>${say(scan)}</span>${row ? '' : down}</p>` : ''}`;
  };

  const page = {
    idle(v) {
      if (v.id === 'exit-idle') return street(v) + `<div class="du-air">${title(v, 'mid')}${p(v.c.sub)}</div>`;
      const { t, c } = v;
      return street(v, `<div class="du-time" data-bleed><b data-show="hh">${t.hh}</b><b data-show="mm">${t.mm}</b></div>`, 'f1 door') +
        `<div class="du-date ${c.note || c.langs ? '' : 'foot'}"><span data-show="date">${t.date}</span><span data-show="weekday">${t.weekday}</span></div>${c.note ? `<p class="du-off">${v.icon('wifi-slash', 'regular')}<span>${say(c.note)}</span></p>` : ''}${langs(v)}`;
    },
    main: (v) => room(v, v.cam(), 'hole') + gear(v) + `<div class="du-low du-guide">${guide(v)}</div>` + tongues(v) + keys(v),
    pass(v) {
      const { name, note, sub } = v.c, who = `<h2>${esc(name)}</h2>${p(note)}${p(sub)}`;
      if (v.id === 'pass-face' || v.id === 'reg-pass') return room(v, '', 'room') + `<div class="du-low">${title(v, v.c.title.length < 3 ? 'big' : 'mid')}${who}</div>`;
      return street(v, '', undefined, true) + `<div class="du-air">${title(v, ['', '', 'big', 'big n3'][v.c.title.length] || 'mid')}${who}</div>`;
    },
    reject(v) {
      const { big, sub, title: t } = v.c;
      if (big) return street(v) + `<div class="du-air">${title(v, 'line')}<div class="du-num">${esc(big)}</div>${p(sub.slice(big.length).trim())}</div>` + keys(v);
      if (v.id !== 'reject-face') return (SPENT[v.id] ? wall(SPENT[v.id]) : street(v)) + `<div class="du-air">${title(v, 'mid')}${p(sub, v.id === 'reject-wrongdoor' ? 'to' : '')}</div>` + keys(v);
      return room(v, '', 'dark') + `<div class="du-low">${title(v, 'mid')}${p(sub)}</div>` + keys(v);
    },
    menu(v) {
      const { items, steps, rows } = v.c;
      if (v.id === 'help') return wall('help') + title(v, 'head') + items.map((a, i) => `<button class="du-niche n${i}" data-act="${esc(a.act)}"><i></i><span>${esc(a.label)}</span></button>`).join('') + keys(v);
      const body = steps ? `<ol class="du-steps">${steps.map((s, i) => `<li><b>${i + 1}</b>${say(s)}</li>`).join('')}</ol><i class="du-down">${v.icon('arrow-down', 'light')}</i>`
        : rows ? `<dl class="du-rows">${rows.map(([k, x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('')}</dl>`
          : `<div class="du-list">${items.map((a) => `<button class="du-key wood" data-act="${esc(a.act)}">${a.icon ? v.icon(a.icon, 'regular') : ''}<span>${esc(a.label)}</span>${a.value ? `<em>${esc(a.value)}</em>` : ''}</button>`).join('')}</div>`;
      return wall('plain') + title(v, 'head') + body + keys(v);
    },
    keypad(v) {
      const c = v.c, cell = (n, k) => `<button class="du-w c${k}" ${/^\d$/.test(n) ? `data-key="${n}"` : `data-act="${n}"`}><i></i><span>${n === 'ok' ? esc(c.ok) : n === 'clear' ? esc(c.clear) : n}</span></button>`;
      return wall('pin') + `<div class="du-ask">${title(v, 'head')}${c.show ? '' : p(c.sub)}</div>` +
        (c.show ? '<div class="du-digits"><span data-show="digits"></span></div>' : `<div class="du-dots">${Array.from({ length: 8 }, (_, i) => `<i data-digit="${i}"></i>`).join('')}</div>`) +
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'ok'].map(cell).join('') + keys(v);
    },
    cool: (v) => wall('plain') + `<div class="du-mid">${title(v, 'mid')}<div class="du-num" data-show="mmss">${esc(v.c.big)}</div>${p(v.c.unit)}${p(v.c.sub, 'soft')}</div>` + keys(v),
    status: (v) => street(v) + `<div class="du-air">${title(v, 'mid')}${p(v.c.sub)}</div>` + keys(v),
    wait: (v) => street(v) + `<div class="du-air">${title(v, 'mid')}${p(v.c.sub)}</div>` + keys(v),
    reg(v) {
      const c = v.c;
      if (v.id === 'reg-capture') return room(v, v.cam(), 'hole') + `<div class="du-low">${title(v)}${p(c.sub)}<div class="du-bar"><i style="width:${c.pct}%"></i></div></div>` + keys(v);
      if (v.id === 'reg-scan') return street(v) + `<div class="du-air">${title(v, 'mid')}${p(c.sub)}</div>` + keys(v);
      return room(v, '', 'dark') + `<div class="du-low">${title(v, 'mid')}${p(c.sub)}<p class="soft">${esc(c.note).replace(/^\d+/, (n) => `<span data-show="left">${n}</span>`)}</p></div>` + keys(v);
    },
    closed: (v) => (/^ud-(idle|exit)/.test(v.id) ? street(v, '', 'f1 door') : room(v, '', 'dark')) + `<div class="du-low">${title(v, 'mid')}${p(v.c.sub)}</div>` + langs(v) + keys(v),
    slider: (v) => wall('plain') + title(v, 'head') + `<div class="du-mid du-dim"><div class="du-num"><span data-show="bl">${v.c.value}</span><small>%</small></div><input type="range" data-act="bl-set" data-val="${v.c.value}" aria-label="${esc(v.c.title)}" min="${v.c.levels[0]}" max="${v.c.levels.at(-1)}" step="${v.c.levels[1] - v.c.levels[0]}" value="${v.c.value}"></div>` + keys(v)
  };

  HT.theme({
    id: 'dusk', name: '夜歸',
    about: {
      world: '回到家，你家的那扇窗亮了。',
      hero: '一棟三層樓的小房子。沒有人時只有鄰居的燈；有人來，鏡頭畫面出現在你家的窗玻璃裡；放行，燈亮、門開；不行，就只剩門口那盞燈。碼本身不能用，走到牆邊看：窗簾拉上了、鑰匙掛回去了、玻璃磚只亮了幾格。',
      material: 'Blender 做的石膏、木頭、布簾和玻璃磚，分成十組燈各自算，所以每扇窗都能單獨亮。天色分清晨、白天、斜陽、黃昏、夜五段，跟著時間走。',
      type: '數字用 Hanken Grotesk 細體，大到像天色的一部分，下緣被屋頂遮住；中文用朱古力黑體，筆畫有手寫的溫度。',
      layout: '字在天空、樓在下面。掃碼時手機擋住的正好是樓，結果永遠看得到。',
      keys: '最該按的那顆是亮著的窗，其他是門邊的木塊；數字鍵是十二扇窗，按過的會亮一下再暗。',
      motion: '走近：從街上推進到你家的窗；放行時門開、光灑到地上，窗一扇一扇亮。',
      fit: '住家、旅宿、宿舍。有人住的地方，回來的那一刻值得好好做。'
    },
    swatch: ['#22436b', '#e9a878', '#ffd9a0', '#4a3426'], glow: '#e9b58a',
    render(v) { const s = sky(v.t); return `<div class="du du-${s} ${/dawn|day/.test(s) ? 'du-l' : 'du-d'} id-${v.id}">${page[v.fam](v)}</div>`; },
    /* 有人來 → 對準 → 沒認出來：人一直在同一扇窗裡，只換光和字 */
    update(el, v, from) {
      const f = HT.screens[from].fam;
      if (v.fam === 'main' && f === 'main') {
        const root = el.querySelector('.du'), g = root.querySelector('.du-guide');
        root.className = root.className.replace(/id-\S+/, 'id-' + v.id); g.innerHTML = guide(v); fit(g);
        if (!still()) g.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' });
        return true;
      }
      if (/^pin(-error)?$/.test(from) && /^pin(-error)?$/.test(v.id)) { el.querySelector('.du-ask').innerHTML = title(v, 'head') + p(v.c.sub); fit(el); el.querySelector('.du').classList.toggle('id-pin-error', v.id === 'pin-error'); return true; }
      return false;
    },
    /* 三個距離之間像走路：往前是推近，往回是退遠 */
    transition(oldEl, newEl, from, to) {
      if (still()) return 0;
      const far = (id) => { const k = page[HT.screens[id].fam]; return /du-street/.test((id === from ? oldEl : newEl).innerHTML) ? 0 : /du-room/.test((id === from ? oldEl : newEl).innerHTML) ? 1 : 2; };
      const a = far(from), b = far(to), e = 'cubic-bezier(.45,.05,.2,1)', o = { duration: 620, easing: e, fill: 'both' };
      const va = oldEl.querySelector('.du-view'), vb = newEl.querySelector('.du-view');
      newEl.animate([{ opacity: 0 }, { opacity: 0, offset: a === b ? 0 : .32 }, { opacity: 1 }], a === b ? { duration: 420, easing: 'ease' } : o);
      if (a !== b) {
        const zoom = a === 0 || b === 0 ? '85% 53%' : '50% 40%', near = Math.abs(a - b) > 1 ? 3.2 : a + b === 1 ? 3.4 : 1.5;
        for (const x of [va, vb]) x.style.transformOrigin = zoom;
        va.animate([{ transform: 'none' }, { transform: `scale(${b > a ? near : .8})` }], o);
        vb.animate([{ transform: `scale(${b > a ? .82 : near})` }, { transform: 'none' }], o);
        [...oldEl.querySelectorAll('.du > :not(.du-view)')].forEach((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'both' }));
      }
      return a === b ? 420 : 620;
    },
    mount(el, v) {
      fit(el); document.fonts.ready.then(() => fit(el));
      const r = el.querySelector('input[type=range]');
      if (r) r.addEventListener('input', () => { r.dataset.val = r.value; v.door.act('bl-set', r); });
    },
    sync(el, v) { if (v.fam === 'keypad') { const ok = el.querySelector('[data-act=ok]'); if (ok) ok.classList.toggle('off', !el.classList.contains('can-ok')); } },
    /* 通行證：現在能進＝你家的燈亮著；其他狀態只換燈和天色 */
    passCard(c) {
      const on = /^(ok|soon|offline)$/.test(c.state), s = { ok: 'dusk', soon: 'dusk', offline: 'dusk', in: 'dusk', early: 'gold', preparing: 'gold' }[c.state] || 'night';
      return `<div class="du du-card du-${s} du-d s-${c.state}"><div class="du-view du-street"><i class="du-sky"></i><i class="du-bd"></i>${layers(on ? 'home stair f1' : c.state === 'in' ? 'home f1 f2 stair' : c.state === 'preparing' ? 'stair' : '')}${c.state === 'in' ? '<i class="du-op"></i>' : ''}</div>
        <div class="du-ct"><b>${esc(c.title)}</b><span>${esc(c.sub)}</span></div>${c.qr ? `<div class="du-qr">${c.qr}</div>` : ''}<div class="du-cf"><span>${esc(c.door)}</span><span>${esc(c.name)}</span></div></div>`;
    }
  });
})();
