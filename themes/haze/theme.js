/* 霧光。畫面只消費共用狀態，所有門禁決定都交給門機核心。 */
(() => {
  const { esc } = HT;
  const layer = {
    main: 'lens', pass: 'open', reject: 'jamb', cool: 'narrow',
    status: 'signal', wait: 'signal', closed: 'shutter'
  };
  const light = {
    'main-search': 'scan', 'main-unrec': 'scan', 'main-offline': 'scan', scanning: 'scan', 'reg-scan': 'scan', visitor: 'scan',
    'reg-capture': 'lens', 'pass-face': 'welcome', 'exit-idle': 'scan',
    'reg-pass': 'welcome', 'call-accepted': 'open', 'call-noanswer': 'narrow',
    'call-unknown': 'shutter', 'lk-down': 'jamb', 'lk-wait': 'parting',
    'reject-time': 'narrow', 'reject-late': 'narrow',
    'reject-qr': 'shutter', 'reject-used': 'shutter',
    'reject-revoked': 'shutter', 'reject-unknown': 'shutter',
    'usb_done': 'open', 'usb_fail': 'jamb', help: 'signal',
    'admin-settings': 'signal', brightness: 'signal', 'reg-choice': 'signal',
    'pin-error': 'shutter', 'ud-na': 'narrow'
  };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 換成英文、日文的頁面：標題一行一個詞組，不從字中間斷開。
  const foreign = v => Boolean(HT.words[v.s.lang]?.page[v.id]);
  const stack = lines => lines.map(line => `<span class="hz-row">${esc(line)}</span>`).join('');
  // 外語的字疊在看不見的中文上：鍵寬、圖示、箭頭都由中文撐開，三種語言共用同一份底圖。
  const chinese = v => HT.copy(v.id, v.door.ctx, { ...v.s, lang: '' });
  const over = (text, base) => `<span class="hz-over" data-base="${esc(base)}"><b>${esc(text)}</b></span>`;

  // 外語標題的上限寫在 CSS，這裡只縮到最長那行剛好滿版。
  function fit(el) {
    const title = el.querySelector('.hz-fit');
    if (!title) return;
    title.style.fontSize = '';
    const wide = Math.max(...[...title.children].map(row => row.offsetWidth));
    if (wide <= title.clientWidth) return;
    title.style.fontSize = Math.floor(parseFloat(getComputedStyle(title).fontSize) * title.clientWidth / wide) + 'px';
  }

  function heading(v) {
    const { title, lines } = v.c;
    if (!title) return '';
    if (foreign(v)) return `<h1 class="hz-title hz-fit">${stack(v.id === 'pass-face' ? title.split(' ') : lines)}</h1>`;
    const cut = v.id === 'visitor' ? 3 : 2;
    const rows = lines.length === 1 && title.length > 5
      ? [title.slice(0, cut), title.slice(cut)] : lines;
    const slim = rows.some(line => line.length > 4) ? ' hz-slim' : '';
    return `<h1 class="hz-title${slim}">${rows.map(esc).join('<br>')}</h1>`;
  }

  function wrap(text) {
    // 外語說明排不下時，斷在句子與句子之間。
    const phrases = text.split(/(?<=[.,]) |　/);
    if (phrases.length > 1) return phrases.map(part => `<span class="hz-phrase">${esc(part)}</span>`).join(' ');
    const copy = esc(text);
    const pause = copy.indexOf('，');
    const body = copy.length > 11 && pause > 0
      ? copy.slice(0, pause + 1) + '<br>' + copy.slice(pause + 1) : copy;
    return body.replace(/通行碼|登記碼|服務人員|值班人員|再試一次|延長或重新預約|邀請你的人/g, term => `<span class="hz-term">${term}</span>`);
  }

  function detail(text) {
    return text ? `<p class="hz-detail">${wrap(text)}</p>` : '';
  }

  function action(v, item, twoLines = false, base = '') {
    const { act, label, icon, value, kind } = item;
    const glyph = icon || (kind === 'back' ? 'arrow-left' : '');
    const mark = glyph ? v.icon(glyph, 'regular') : '';
    const split = act === 'visitor' ? 3 : 2;
    const caption = twoLines ? esc(label.slice(0, split)) + '<br>' + esc(label.slice(split)) : esc(label);
    return `<button class="hz-key hz-${kind || 'secondary'}" data-act="${esc(act)}">
      ${mark}${base ? over(label, base) : `<span>${caption}</span>`}${value ? `<span>${esc(value)}</span>` : ''}
    </button>`;
  }

  function controls(v) {
    const items = v.c.actions || [];
    if (!items.length) return '';
    const base = foreign(v) ? chinese(v).actions : [];
    const twoLines = v.fam === 'main' && !foreign(v) && items.some(item => item.label.length > 4);
    return `<div class="hz-controls">${items.map((item, i) => action(v, item, twoLines, base[i]?.label)).join('')}</div>`;
  }

  function clock({ t }) {
    return `<div class="hz-date"><span data-show="date">${esc(t.date)}</span><span data-show="weekday">${esc(t.weekday)}</span></div>
      <div class="hz-clock"><span data-show="hh">${t.hh}</span><span data-show="mm">${t.mm}</span></div>`;
  }

  function idle(v) {
    if (v.c.title) return heading(v) + detail(v.c.sub) + arrow(v, 'down');
    return clock(v) + (v.c.note ? `<aside class="hz-notice">${v.icon('wifi-slash')}${detail(v.c.note)}</aside>` : '') + languages(v);
  }

  function arrow(v, way) {
    return `<div class="hz-${way}">${v.icon('arrow-' + way, 'light')}</div>`;
  }

  function guidance(v) {
    const { sub } = v.c;
    const scan = copy => copy.note || (v.id === 'main-search' ? copy.sub : '');
    const bottom = scan(v.c);
    const words = foreign(v) ? `<p class="hz-detail">${over(bottom, scan(chinese(v)))}</p>` : detail(bottom);
    const qr = bottom ? `<div class="hz-qr">${v.icon('qr-code')}${words}</div>${arrow(v, 'down')}` : '';
    return '<div class="hz-prompt">' + heading(v) + (bottom === sub ? '' : detail(sub)) + '</div>' + qr;
  }

  // 旅宿主畫面的語言入口：箭頭左右各一個，貼齊版心兩緣。放在指示外面，四種狀態換字時不重畫、不移動。
  function tongues(v) {
    return v.c.tongues ? `<div class="hz-tongues">${v.c.tongues.map(({ label, tag }) =>
      `<button data-act="lang" lang="${tag}"><span>${esc(label)}</span></button>`).join('')}</div>` : '';
  }

  function main(v) {
    const settings = v.c.gear ? `<button class="hz-gear" data-act="gear" aria-label="${esc(HT.screens['admin-settings'].cn)}">${v.icon('gear-six')}</button>` : '';
    return settings + `<div class="hz-guidance">${guidance(v)}</div>` + controls(v) + tongues(v);
  }

  function update(el, v, from) {
    // 重試只換指示與光線，讓仍在連按的手指留在同一排鍵上。
    const pin = id => id === 'pin' || id === 'pin-error';
    if (pin(from) && pin(v.id)) {
      el.querySelector('.hz-instruction').innerHTML = heading(v) + detail(v.c.sub);
      fit(el);
      el.querySelector('.hz-glass').className = 'hz-glass hz-' + (light[v.id] || 'dawn');
      return true;
    }
    if (v.fam !== 'main' || HT.screens[from].fam !== 'main') return false;
    const prompt = el.querySelector('.hz-guidance');
    prompt.innerHTML = guidance(v);
    fit(el);
    const pane = el.querySelector('.hz-glass');
    const ray = pane.querySelector('.hz-ray');
    const top = ray.offsetTop;
    pane.className = 'hz-glass hz-' + (light[v.id] || layer.main);
    if (!still()) {
      prompt.animate([{ opacity: .18 }, { opacity: 1 }], { duration: 280 });
      if (top !== ray.offsetTop) {
        const ease = { duration: 470, easing: 'cubic-bezier(.2,.6,.23,1)' };
        ray.animate([{ translate: '0 ' + (top - ray.offsetTop) + 'px' }, { translate: '0 0' }], ease);
        pane.querySelector('.hz-plate').animate([{ opacity: .28 }, { opacity: 1 }], ease);
      }
    }
    return true;
  }

  function pass(v) {
    const { name, note, sub } = v.c;
    const who = `<div class="hz-name">${esc(name)}</div>`;
    if (v.id === 'pass-visitor') {
      return heading(v) + `<div class="hz-guest">${who}${detail(note)}</div>` + detail(sub);
    }
    return heading(v) + who + detail(sub);
  }

  function reject(v) {
    const { title, big, sub, lines } = v.c;
    if (big) return (foreign(v) ? `<h1 class="hz-title hz-fit">${stack([title])}</h1>` : `<h1 class="hz-title hz-slim">${esc(title)}</h1>`)
      + `<div class="hz-hour">${esc(big)}</div>` + detail(sub.slice(big.length)) + controls(v);
    if (foreign(v)) {
      return `<h1 class="${light[v.id] === 'shutter' ? 'hz-reason' : 'hz-title'} hz-fit">${stack(lines)}</h1>` + detail(sub) + controls(v);
    }
    if (light[v.id] === 'shutter') {
      return `<h1 class="hz-reason"><span>${esc(lines[0])}</span>${esc(lines[1])}</h1>`
        + detail(sub) + controls(v);
    }
    if (v.id === 'reject-wrongdoor') {
      return `<h1 class="hz-title hz-slim">${esc(title)}</h1>` + detail(sub) + controls(v);
    }
    return heading(v) + detail(sub) + controls(v);
  }

  function menu(v) {
    const { steps, rows, items } = v.c;
    let content;
    if (steps) {
      content = `<ol>${steps.map((step, i) => `<li><b>${i + 1}. </b>${wrap(step)}</li>`).join('')}</ol>` + arrow(v, 'down');
    } else if (rows) {
      content = `<dl>${rows.map(([key, value]) =>
        `<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join('')}</dl>`;
    } else {
      content = `<div class="hz-options">${items.map(item => action(v, item)).join('')}</div>`;
    }
    return heading(v) + content + controls(v);
  }

  function keypad(v) {
    const { show, dots, clear, ok, actions, sub } = v.c;
    const field = show ? '<span data-show="digits"></span>'
      : Array.from({length: dots}, (_, i) => `<i data-digit="${i}"></i>`).join('');
    const key = n => `<button class="hz-key" data-key="${n}">${n}</button>`;
    return `<div class="hz-instruction">${heading(v)}${detail(sub)}</div>
      <div class="hz-input">
        <div class="hz-entry">${field}</div><button data-act="clear">${esc(clear)}</button>
      </div>
      <div class="hz-pad">
        ${Array.from({length: 9}, (_, i) => key(i + 1)).join('')}
        <button class="hz-key" data-act="back">${esc(actions[0].label)}</button>
        ${key(0)}<button class="hz-key" data-act="ok">${esc(ok)}</button>
      </div>`;
  }

  function languages(v) {
    return v.c.langs ? `<aside class="hz-notice hz-langs">${v.c.langs.map(lang => `<button data-act="lang">${esc(lang)}</button>`).join('')}</aside>` : '';
  }

  function cool(v) {
    return heading(v) + `<div class="hz-count" data-show="mmss">${esc(v.c.big)}</div>`
      + detail(v.c.unit) + detail(v.c.sub) + controls(v);
  }

  function slider(v) {
    const { title, value, levels } = v.c;
    const low = levels[0], high = levels.at(-1);
    return heading(v) + `<div class="hz-count"><span data-show="bl">${value}</span>%</div>
      <div class="hz-dimmer" style="--low:${low};--high:${high}">
        <input type="range" data-act="bl-set" data-val="${value}" aria-label="${esc(title)}"
          min="${low}" max="${high}" step="${levels[1] - low}" value="${value}">
        <i>${v.icon('sun', 'light')}</i>
      </div>` + controls(v);
  }

  function reg(v) {
    const { id, c } = v;
    if (id === 'reg-scan') return scan(v);
    if (id === 'reg-capture') {
      return arrow(v, 'up') + heading(v) + detail(c.sub)
        + `<div class="hz-count"><span data-show="pct">${c.pct}</span>%</div>` + controls(v);
    }
    const note = esc(c.note).replace(/^\d+/, n => `<span data-show="left">${n}</span>`);
    return heading(v) + detail(c.sub) + `<p class="hz-timer">${note}</p>` + controls(v);
  }

  function scan(v) {
    return heading(v) + detail(v.c.sub)
      + `<div class="hz-scan-mark">${v.icon('qr-code', 'light')}</div>`
      + arrow(v, 'down') + controls(v);
  }

  function message(v) {
    return heading(v) + detail(v.c.sub) + languages(v) + controls(v);
  }

  const templates = {
    idle, main, pass, reject, keypad, menu, cool, slider, reg,
    wait: v => v.id === 'scanning' ? scan(v) : message(v),
    status: message, closed: message
  };

  function glass(scene, inside = '') {
    return `<div class="hz-glass hz-${scene}" aria-hidden="true">
      <div class="hz-plate"></div>${inside}
      <div class="hz-ray"><i></i></div><div class="hz-grain"></div>
    </div>`;
  }

  function render(v) {
    const scene = light[v.id] || layer[v.fam] || 'dawn';
    const preview = v.fam === 'main' || v.id === 'reg-capture'
      ? `<div class="hz-window">${v.cam()}</div>` : '';
    return glass(scene, preview) + `<div class="hz-copy">${templates[v.fam](v)}</div>`;
  }

  function mount(el, v) {
    fit(el);
    document.fonts.ready.then(() => fit(el));
    const level = el.querySelector('input[type="range"]');
    if (level) level.addEventListener('input', () => {
      level.dataset.val = level.value;
      v.door.act('bl-set', level);
    });
    // 共用核心會延後放開按鍵。下一次接觸前先消掉上一鍵，避免留下密碼痕跡。
    const release = () => el.querySelectorAll('.is-down').forEach(key => key.classList.remove('is-down'));
    el.addEventListener('pointerdown', release);
    el.addEventListener('pointercancel', release);
  }

  function sync(el, v) {
    // 各首位數字的左側留白不同，讓墨線對齊日期。
    if (v.fam === 'idle') {
      const bearings = [8, 6, 9, 8, 4, 9];
      el.querySelectorAll('.hz-clock span').forEach(line => {
        line.style.marginLeft = -bearings[line.textContent[0]] + 'px';
      });
    }
    // 換頁時核心先同步上一頁的剩餘秒數，這一格使用新狀態的初值。
    if (v.fam === 'cool' || v.id === 'reg-choice') {
      const timer = el.querySelector('[data-show]');
      if (!timer.dataset.fresh) {
        timer.textContent = v.c.big || String(v.c.left);
        timer.dataset.fresh = '1';
      }
    }
    if (v.fam === 'keypad') {
      el.querySelector('[data-act="ok"]').disabled = !el.classList.contains('can-ok');
    }
  }

  // 放行時由光心向兩側展開。拒絕則收攏到橫切面或門邊。
  function aperture(ray, open, travel) {
    const beam = document.createElement('div');
    beam.className = 'hz-aperture';
    ray.after(beam);
    const wide = { transform: 'scale(1.7)', opacity: 0 };
    const slit = { transform: 'scaleX(.04)', opacity: open ? .72 : 0 };
    const centre = { transform: 'scaleX(.63)', opacity: .96, offset: .42 };
    const frames = open ? [slit, centre, wide] : [wide, centre, slit];
    beam.animate(frames, travel).onfinish = () => beam.remove();
  }

  function transition(oldEl, el, from, to, v) {
    if (still()) return 0;
    const before = oldEl.querySelector('.hz-ray');
    const after = el.querySelector('.hz-ray');
    const dx = before.offsetLeft - after.offsetLeft;
    const dy = before.offsetTop - after.offsetTop;
    const easing = 'cubic-bezier(.22,.69,.22,1)';
    const enter = { duration: 480, easing, fill: 'backwards' };
    const travel = { duration: 580, easing: 'cubic-bezier(.32,.18,.18,1)' };
    el.animate([{opacity: 0}, {opacity: 1}], enter);
    // 大幅度升降時讓折射光斑本身經過畫面，直紋和玻璃表面留在原位。
    if (v.fam === 'pass' || v.fam === 'reject') {
      aperture(after, v.fam === 'pass', travel);
    } else if (Math.abs(dy) > 85) {
      el.querySelector('.hz-plate').animate([{opacity: 0}, {}], {
        ...enter, duration: 330, delay: 190
      });
      const sweep = document.createElement('div');
      sweep.className = 'hz-sweep';
      after.after(sweep);
      sweep.animate([
        { transform: `translateY(${dy}px)`, opacity: 0 },
        { opacity: .95, offset: .22 }, { opacity: 1, offset: .55 },
        { transform: 'none', opacity: 0 }
      ], travel).onfinish = () => sweep.remove();
    }
    after.animate([
      { transform: `translate(${dx}px,${dy}px)` },
      { transform: 'none' }
    ], travel);
    oldEl.querySelector('.hz-copy').animate([
      { opacity: 1 }, { opacity: 0, transform: 'translateY(-8px)' }
    ], { duration: 240, easing, fill: 'forwards' });
    if (v.fam === 'menu') {
      el.querySelectorAll('.hz-options .hz-key').forEach((key, i) =>
        key.animate([{ translate: '0 21px' }, { translate: '0 0' }],
          { ...enter, duration: 320, delay: 95 + 44 * i }));
    }
    if (v.fam === 'idle') {
      el.querySelector('.hz-plate').animate([{ scale: '1.055' }, { scale: '1' }], enter);
    }
    el.querySelector('.hz-copy').animate([
      { opacity: 0, transform: 'translateY(13px)' }, { opacity: 1, transform: 'none' }
    ], { ...enter, duration: 360, delay: 86 });
    return 480;
  }

  // 證面上端是門名，持有人與有效期限留在握持端。無碼時整片玻璃顯示光的狀態。
  function passCard(p) {
    const scene = {
      ok: 'dawn', early: 'narrow', soon: 'signal', in: 'welcome',
      offline: 'dawn', preparing: 'signal', expired: 'narrow',
      used: 'shutter', paused: 'jamb'
    }[p.state];
    const caption = p.big ? `<strong>${esc(p.big)}</strong>${esc(p.sub.slice(p.big.length))}` : esc(p.sub);
    // 共用 SVG 的座標只含碼點，留白至少四格，示範碼每格正好八像素。
    const code = p.qr ? `<div class="hz-code">${p.qr}</div>` : '';
    return glass(scene) + `<div class="hz-card">
      <header>${p.icon('door', 'regular')}<span>${esc(p.place)}</span>${esc(p.door)}</header>
      <h1>${esc(p.title)}</h1><p>${caption}</p>
      ${code}
      <footer><span>${esc(p.name)}</span>${p.qr && !p.sub.includes(p.until) ? `<span>${p.icon('clock')}${esc(p.until)}</span>` : ''}</footer>
    </div>`;
  }

  HT.theme({
    id: 'haze', name: '霧光',
    about: {
      world: '早晨的光穿過門口的霧玻璃，停在哪裡，視線就跟到哪裡。',
      hero: '斜光在低處等候，來人時照向底下的掃碼環，認臉時升向鏡頭。門開時光整片散開，時間未到時光退到右側，失效的碼只留橫線，門或權限問題則退到左側。',
      material: '左上方的柔光掠過直紋玻璃，弧面折射將杏色光束分開，表面噴砂讓亮部柔化。',
      type: 'Geist 細數字分行報時，繁中用 HT Sans TC，讓四字指令保有清楚的筆畫空隙。',
      layout: '從左上起讀。通行碼結果全在上方，刷臉成功時讓請進兩字舒展到畫面中央。',
      keys: '厚玻璃鍵的左上稜線迎光，按下去暖光收進指尖，鍵面跟著下沉。',
      motion: '對準時玻璃漸清，放行時光從一線展成滿室，停下來只留光心呼吸。',
      fit: '辦公室與共享空間的入口常有人經過，靜止的大字與低處晨光不打擾工作，靠近才指引方向。'
    },
    swatch: ['#f4f7f8', '#acc4d8', '#ff9f60', '#091929'],
    render, mount, sync, transition, update, passCard
  });
})();
