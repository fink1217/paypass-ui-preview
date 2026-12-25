/*
 * 後台：房間、入住退房、訪客規則、會議室、會籍。骨架與時刻表在 admin.js 的 HC.adm。
 * 日子用 1＝12/25 零點（每 1 是一天），月份用 1＝12/1。做過的動作記在 app.s.vars，換頁後畫面跟著變。
 * 時刻表多三種時段：free 空著可以用｜plan 留好了、人還沒到｜want 想要的那一欄。
 */
(function () {
  'use strict';
  const { board, table, head, key, views, hours, row, two, quiet, btn, icon, hm, say, money, field, extra } = HC.adm;
  const N = (x) => `<span class="num">${x}</span>`;
  const set = (app, o) => { app.s.vars = { ...app.s.vars, ...o }; };
  const seg = (items, on, act) => `<div class="seg">${items.map((t, i) => `<button data-act="${act}" data-i="${i}" class="${i === on ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  /** 讓時刻表或表格的列可以選：按了先做 act；keep 為真就接著換到那一列原本要去的頁 */
  const tap = (act, html, keep, i = 0) => { return html.replace(/<button data-go="([^"]*)" class="(tb-row|tr)/g, (_, go, c) => `<button data-act="${act}" data-i="${i++}" ${keep ? `data-go="${go}"` : ''} class="${c}`); };
  /** 手機底部只放得下一個場所入口，其餘的接在頁尾 */
  const also = (v) => (extra[v.ctxId] || []).slice(1).filter(([p]) => p !== v.page).map(([p, n, st, i]) => `<button class="also" data-go="${p}:${st}">${icon(i, 'regular')}<span>${n}</span>${icon('arrow-right', 'bold')}</button>`).join('');
  const put = (id, states, more) => HC.adm.put(id, Object.fromEntries(Object.entries(states).map(([k, f]) => [k, (v) => { const o = f(v); return v.mobile && !o.back ? { ...o, main: o.main + also(v) } : o; }])), more);
  /** 按下去只改一個值、原地重畫 */
  const choose = (k) => (app, b) => { set(app, { [k]: +b.dataset.i }); app.draw(true); };
  const sent = (text) => (app) => say(app, text);
  /** 手機上分頁比螢幕寬，把現在這一格捲進來 */
  const reveal = (el) => { const on = el.querySelector('.views .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.firstElementChild.offsetLeft - 48; return null; };
  /** 換一間看，剛剛選的人就不算 */
  const room = (app, b) => set(app, { room: b.dataset.room || b.querySelector('b').textContent, who: null });

  /* ═════ 旅宿的房間 ═════ in 住宿中｜plan 留好了｜free 空房｜dirty 等打掃；was 上一位幾時離開，done 幾分打掃好，next 下一組 */
  const D = (d, h = 0, m = 0) => d - 24 + (h * 60 + m) / 1440, NOW = D(25, 15, 45);
  const date = (x) => { const d = Math.floor(x) + 24; return d > 31 ? `1/${d - 31}` : `12/${d}`; }, mins = (x) => Math.round((x - 1) * 1440);
  const HOTEL = [
    { no: '201', st: 'in', n: 2, a: D(24, 15), b: D(26, 11) },
    { no: '202', st: 'free', was: D(25, 11), done: 760, next: [D(27, 15), D(29, 11)] },
    { no: '203', st: 'in', n: 3, a: D(25, 15, 20), b: D(27, 11), next: [D(29, 15), D(31, 11)] },
    { no: '205', st: 'plan', n: 1, a: D(25, 15), b: D(26, 11), next: [D(28, 15), D(30, 11)] },
    { no: '206', st: 'dirty', was: D(25, 10, 40), next: [D(26, 15), D(28, 11)] },
    { no: '301', st: 'free', next: [D(30, 15), D(32)] },
    { no: '302', st: 'in', n: 1, a: D(23, 15), b: D(28, 11) },
    { no: '303', st: 'plan', n: 2, a: D(25, 15), b: D(27, 11) },
    { no: '305', st: 'in', n: 2, a: D(24, 15), b: D(29, 11) },
    { no: '306', st: 'free', was: D(25, 11), done: 800, next: [D(26, 15), D(27, 11)] }
  ];
  const rooms = (v) => HOTEL.map((r) => ({ ...r, ...(v.vars.rooms || {})[r.no] }));
  const patch = (app, no, o) => { const all = app.s.vars.rooms || {}; set(app, { rooms: { ...all, [no]: { ...all[no], ...o } } }); };
  const of = (v, ...st) => rooms(v).filter((r) => st.includes(r.st));
  /** 現在在看哪一間：選過的，沒有就用示範那間 */
  const one = (v, st, def) => { const l = of(v, ...st); return l.find((r) => r.no === v.vars.room) || l.find((r) => r.no === def) || l[0] || HOTEL.find((r) => r.no === def); };
  /** 空房能連住幾晚、房客還能住幾晚 */
  const free = (r) => (r.next ? Math.floor(r.next[0]) : 8) - 1, left = (r) => Math.floor(r.b) - 1;
  const nos = (l) => l.map((r) => r.no).join('、'), sum = (l) => l.reduce((n, r) => n + r.n, 0);

  const goto = { in: 'stays:in', plan: 'stays:arrival', free: 'rooms:available', dirty: 'stays:clean' }, word = { in: '有人', plan: '留好了', free: '空房', dirty: '等打掃' };
  const cal = (v, rows, o) => board({ lo: 1, hi: 8, cols: 7, now: NOW, nowText: '今天', lab: 76, end: 110, nums: [...'六日一二三四'].map((w, i) => [i + 2.5, v.mobile ? 26 + i : `${26 + i} ${w}`]), rows, ...o });
  const week = (v, rows, o) => tap('room', cal(v, rows, o), 1);
  /** 一間房的一週；o.after：退房後空到什麼時候也畫出來 */
  const line = (v, r, o = {}) => {
    const s = [], add = (a, b, k, ...t) => s.push([Math.max(1, a), Math.min(8, b), k, ...t]);
    if (r.was) add(1, r.was, 'past');
    if (r.st === 'dirty') add(r.was, NOW, 'other');
    if (r.a) add(r.a, r.b, r.st === 'plan' ? 'plan' : '', `（姓名）${r.n} 位`, `${r.n} 位`);
    if (r.st === 'free') add(NOW, r.next ? r.next[0] : 8, 'free', `能住 ${free(r)} 晚`);
    if (o.after && r.b) add(Math.floor(r.b) + .625, r.next ? r.next[0] : 8, 'free', '空著');
    if (r.next) add(r.next[0], r.next[1], 'plan', '有人訂了');
    return { lab: r.no, go: goto[r.st], spans: s, end: r.st === 'dirty' ? '<b class="todo">等打掃</b>' : r.st === 'in' ? `${date(r.b)} 退房` : r.st === 'plan' ? '還沒到' : '今晚空著', ...o };
  };
  /** 門把上的掛牌：一間一張，白的是空房 */
  const tags = (v, ...on) => `<div class="tags">${rooms(v).map((r) => `<button data-act="room" data-room="${r.no}" data-go="${goto[r.st]}" class="k-${r.st} ${on.length && !on.includes(r.st) ? 'dim' : ''}"><b class="num">${r.no}</b><span>${word[r.st]}</span></button>`).join('')}</div>`;
  const count = (v, ...st) => of(v, ...st).length;
  const roomViews = (v) => views(v, [['list', '全部'], ['available', `空房 ${count(v, 'free')}`], ['assigned', `留好了 ${count(v, 'plan')}`], ['occupied', `有人住 ${count(v, 'in')}`], ['dirty', `等打掃 ${count(v, 'dirty')}`], ['occupants', '誰住哪間']]);
  const weekKeys = (v) => `<p class="keys"><span><i class="kb"></i>有人住</span><span><i class="kb plan"></i>訂了</span><span><i class="kb free"></i>空著</span><span><i class="other"></i>等打掃</span></p>`;
  /** 今天退房的每一間：退房 → 打掃 → 可以住 */
  const turn = (v, on, o) => tap('room', board({ lo: 540, hi: 1080, cols: 9, nums: hours(9, 18, 3), now: v.now, lab: 76, end: 118, ...o, rows: rooms(v).filter((r) => r.was).map((r) => { const out = mins(r.was), end = r.done || v.now, wide = !v.mobile;
    return { lab: r.no, cls: r.no === on ? 'sel' : '', go: r.done ? 'stays:done' : 'stays:clean', end: r.done ? `${hm(r.done)} 好了` : '<b class="todo">還沒打掃</b>', spans: [[540, out, 'past', wide ? `${hm(out)} 退房` : ''], ...(end > out ? [[out, end, r.done ? 'other' : 'gap late', r.done ? (wide && end - out > 60 ? '打掃' : '') : `等了 ${Math.max(1, Math.floor((end - out) / 60))} 小時`]] : []), ...(r.done ? [[r.done, 1080, 'free', '可以住', '空著']] : [])] }; }) }), 1);

  const allIn = { tone: 'go', eye: '今天入住', big: '今天的人<br>都到了', lead: '沒有還在等的房間。' };
  const hotel = {
    list: (v) => { const f = of(v, 'free'), d = of(v, 'dirty'); return { tone: 'go', eye: '12 月 25 日　星期五', big: `今晚還有<br>${N(f.length)} 間空房`, lead: d.length ? `${nos(d)} 打掃好，就多 ${d.length} 間。` : '每一間都打掃好了。', art: tags(v), foot: btn('挑一間給客人', { go: 'rooms:available', icon: 'key' }), main: roomViews(v) + week(v, rooms(v).map((r) => line(v, r))) + weekKeys(v) }; },
    available: (v) => { const r = one(v, ['free'], '301'), wash = of(v, 'dirty'), soon = of(v, 'in', 'plan').filter((x) => left(x) === 1); return { tone: 'go', eye: '今晚就能住', big: `${r.no} 能住<br>${N(free(r))} 晚`, lead: r.next ? `${date(r.next[0])} 起有人訂了。` : '接下來一週都沒有人訂。', art: tags(v, 'free'), foot: btn(`把 ${r.no} 留給客人`, { act: 'keep', icon: 'key', attr: `data-room="${r.no}"` }),
      main: roomViews(v) + week(v, of(v, 'free').map((x) => line(v, x, { cls: x.no === r.no ? 'sel' : '' })), { cls: 'big' }) + (wash.length ? head(`打掃好就多 ${wash.length} 間`) + week(v, wash.map((x) => line(v, x))) : '') + head('明天才空出來的') + week(v, soon.map((x) => line(v, x, { after: 1 }))) }; },
    assigned: (v) => { const l = of(v, 'plan'), r = one(v, ['plan'], '205'); if (!l.length) return { ...allIn, art: tags(v, 'in'), main: roomViews(v) + week(v, of(v, 'in').map((x) => line(v, x))) }; return { tone: 'info', eye: '今天入住', big: `${N(l.length)} 組人<br>還沒到`, lead: `${nos(l)} 已經留好。<br>第一次刷碼就算入住。`, art: tags(v, 'plan'), foot: btn(`看 ${r.no} 那一組`, { act: 'room', go: 'stays:arrival', attr: `data-room="${r.no}"` }), main: roomViews(v) + week(v, l.map((r) => line(v, r)), { cls: 'big' }) + head('還沒到的人') + tap('room', table(['房間', '誰', '幾位', '住幾晚', '通行碼'], l.map((r) => ({ go: 'stays:arrival', c: [`<b class="num no">${r.no}</b>`, '（姓名）', `${r.n} 位`, `${left(r)} 晚`, '傳過去了'] })), '90px 1fr 1fr 1fr 90px', '52px 1fr 36px 50px 66px'), 1) }; },
    occupied: (v) => { const l = of(v, 'in').sort((a, b) => a.b - b.b), f = l.filter((r) => left(r) === left(l[0])); return { tone: 'go', eye: '現在', big: `${N(l.length)} 間<br>有人住`, lead: `最快空出來的是 ${nos(f)}，${date(l[0].b)} 11:00 退房。`, art: tags(v, 'in'), foot: btn(`看 ${l[0].no}`, { act: 'room', go: 'stays:in', attr: `data-room="${l[0].no}"` }), main: roomViews(v) + week(v, l.map((r) => line(v, r, { after: 1 })), { cls: 'big' }) + weekKeys(v) }; },
    dirty: (v) => { const r = of(v, 'dirty')[0]; if (!r) return { tone: 'go', big: '每一間<br>都打掃好了', art: tags(v, 'free'), foot: btn('挑一間給客人', { go: 'rooms:available', icon: 'key' }), main: roomViews(v) + turn(v, '', { cls: 'big' }) };
      return { tone: 'hold', eye: `${hm(mins(r.was))} 退房，還沒打掃`, big: wait(v, r), lead: '打掃好，今晚就能給人住。', art: tags(v, 'dirty'), foot: btn('看清潔單', { act: 'room', go: 'stays:clean', icon: 'broom', attr: `data-room="${r.no}"` }), main: roomViews(v) + turn(v, r.no, { cls: 'big' }) + head('明天退房，也要打掃') + week(v, of(v, 'in', 'plan').filter((x) => left(x) === 1).map((x) => line(v, x))) }; },
    occupants: (v) => { const l = of(v, 'in', 'plan'), here = sum(of(v, 'in')), all = sum(l); return { tone: 'go', eye: '誰住在哪一間', big: `今晚住<br>${N(all)} 位`, lead: `${here} 位到了，${all - here} 位還沒到。`, art: tags(v, 'in', 'plan'), main: roomViews(v) + tap('room', table(['房間', '誰', '幾位', '通行碼', '退房'], l.map((r) => { const f = folk(r), k = f.filter((x) => x.has).length; return { go: r.st === 'plan' ? 'stays:arrival' : 'stays:guests', c: [`<b class="num no">${r.no}</b>`, '（姓名）', `<span class="ppl" aria-label="${r.n} 位">${f.map(() => `<i class="${r.st === 'in' ? 'on' : ''}"></i>`).join('')}</span>${v.mobile ? '' : `${r.n} 位`}`, k < r.n && r.st === 'in' ? `<b class="todo">${r.n - k} 位還沒領</b>` : r.st === 'in' ? '都有' : '傳過去了', date(r.b)] }; }), '90px 1fr 1.3fr 1.2fr 84px', '46px 70px 50px 1fr 48px'), 1) + `<p class="keys"><span><i class="dot on"></i>到了</span><span><i class="dot"></i>還沒到</span></p>` }; }
  };
  const wait = (v, r) => { const h = Math.floor((v.now - mins(r.was)) / 60); return h ? `${r.no} 等了<br>${N(h)} 小時` : `${r.no}<br>等打掃`; };
  /** 同房的人：第一位是訂房的人；203 的第三位還沒領碼 */
  const folk = (r) => Array.from({ length: r.n || 1 }, (_, i) => ({ role: i ? '同行' : '房客', has: r.st === 'plan' ? !i : !(r.no === '203' && i === 2) }));

  /* ═════ 宿舍的房間：一間四張床 ═════ ask 名單上有、還沒有通行碼 */
  const BEDS = ['201', '202', '203', '204', '301', '302', '303', '304', '401', '402', '403', '404'], odd = { '302C': 'ask', '304D': 'free', '401A': 'free', '402B': 'plan', '403C': 'dirty' };
  const bed = (v, no, k) => (v.vars.beds || {})[no + k] || odd[no + k] || 'in', four = [...'ABCD'];
  const find = (v, ...st) => BED_ALL.filter(([no, k]) => st.includes(bed(v, no, k))), BED_ALL = BEDS.flatMap((no) => four.map((k) => [no, k]));
  const cell = (v, no, k, on) => `<i class="bed k-${bed(v, no, k)} ${on && on.length && !on.includes(bed(v, no, k)) ? 'dim' : ''}"><b>${k}</b></i>`;
  const floor = (v, on, sel) => `<div class="floor">${BEDS.map((no) => { const e = four.filter((k) => bed(v, no, k) === 'free').length; return `<button data-act="room" data-go="rooms:occupants" data-room="${no}" class="${no === sel ? 'sel' : ''}"><b class="num">${no}</b><em>${e ? `空 ${e} 床` : ''}</em><span>${four.map((k) => cell(v, no, k, on)).join('')}</span></button>`; }).join('')}</div>`;
  const inBed = { in: '（姓名）', ask: '（姓名）', free: '空床', plan: '還沒<br>搬來', dirty: '等打掃' };
  const large = (v, list) => `<div class="large">${list.map(([no, k, t]) => `<i class="bed k-${bed(v, no, k)}"><b>${t || k}</b><em>${inBed[bed(v, no, k)]}</em></i>`).join('')}</div>`;
  const bedViews = (v) => views(v, [['occupants', '誰住哪間'], ['list', '全部'], ['available', `空床 ${find(v, 'free').length}`], ['assigned', `已分床 ${find(v, 'plan').length}`], ['occupied', '有人住'], ['dirty', `等打掃 ${find(v, 'dirty').length}`]]);
  const bedKeys = `<p class="keys"><span><i class="kb"></i>有人住</span><span><i class="kb plan"></i>還沒搬來</span><span><i class="kb none"></i>空床</span><span><i class="other"></i>等打掃</span></p>`;
  /** 一間房這學期誰睡哪一床；9＝9/1，13＝1/1 */
  const term = (v, no) => { const w = !v.mobile, say = { in: [[[9, 14, '', w ? '9/1 起' : '']], '有通行碼'], ask: [[[12.8, 14, 'plus', '']], '<b class="todo">還沒有碼</b>'], free: [[], '空床'], plan: [[[13.03, 14, 'plan', '']], '1/2 搬來'], dirty: [[[9, 12.74, 'past', w ? '12/23 搬走' : '']], '<b class="todo">等打掃</b>'] };
    return board({ lo: 9, hi: 14, cols: 5, nums: w ? [[9.5, '9 月'], [10.5, '10 月'], [11.5, '11 月'], [13.5, '1 月']] : [[9.5, '9 月'], [11.5, '11 月']], now: 12.8, nowText: '今天', lab: 118, end: 110, rows: four.map((k) => { const s = bed(v, no, k); return { lab: k, sub: /in|ask|plan/.test(s) ? '（姓名）' : '', spans: say[s][0], end: say[s][1], cls: s === 'ask' ? 'sel' : '' }; }) }); };
  const bedName = ([no, k]) => `${no} 的 ${k} 床`;
  const dorm = {
    list: (v) => { const f = find(v, 'free'), h = find(v, 'in', 'ask').length; return { tone: 'go', eye: '12 間寢室，48 張床', big: `還有<br>${N(f.length)} 張空床`, lead: `住了 ${h} 位，${find(v, 'plan').length} 位還沒搬來。`, art: large(v, f.slice(0, 4).map(([no, k]) => [no, k, `${no} ${k}`])), foot: btn('安排人住進來', { go: 'people:invite', icon: 'user-plus' }), main: bedViews(v) + floor(v) + bedKeys }; },
    occupants: (v) => { const no = BEDS.includes(v.vars.room) ? v.vars.room : '302', k = four.find((x) => bed(v, no, x) === 'ask'), e = four.filter((x) => bed(v, no, x) === 'free'), h = four.filter((x) => /in|ask/.test(bed(v, no, x))).length, d = four.find((x) => bed(v, no, x) === 'dirty');
      const base = { art: large(v, four.map((x) => [no, x])), main: bedViews(v) + term(v, no) + head('其他寢室') + floor(v, null, no) + bedKeys };
      if (k) return { ...base, tone: 'info', eye: `（姓名）說他住 ${no}`, big: '名單上<br>有他', lead: `${bedName([no, k])}，今天搬來。還沒有碼。`, foot: btn('同意他加入', { act: 'admit', icon: 'check', attr: `data-bed="${no + k}"` }) + two('看他填的資料', { go: 'requests:pending', icon: 'identification-card' }) };
      if (e.length) return { ...base, tone: 'go', eye: `${no} 寢室`, big: `還空著<br>${N(e.length)} 張床`, lead: `${e.join('、')} 床沒有人，另外 ${h} 位都有通行碼。`, foot: btn(`安排人住 ${e[0]} 床`, { go: 'people:invite', icon: 'user-plus' }) };
      if (d) return { ...base, tone: 'hold', eye: `${no} 寢室`, big: `${d} 床<br>等打掃`, lead: '（姓名）12/23 搬走了。', foot: btn('打掃好了', { act: 'swept', icon: 'check', attr: `data-bed="${no + d}"` }) };
      return { ...base, tone: 'go', eye: `${no} 寢室`, big: h === 4 ? '住滿了' : `住了 ${h} 位`, lead: h === 4 ? '4 位都有通行碼。' : '還有 1 位沒搬來。' }; },
    available: (v) => { const f = find(v, 'free'); return { tone: 'go', eye: '現在就能住', big: f.length ? `${bedName(f[0])}<br>空著` : '沒有<br>空床了', size: 'm', lead: f.length > 1 ? `還有 ${f.slice(1).map(bedName).join('、')}。` : '', art: large(v, f.slice(0, 4).map(([no, k]) => [no, k, `${no} ${k}`])), foot: btn('安排人住進來', { go: 'people:invite', icon: 'user-plus' }), main: bedViews(v) + floor(v, ['free']) + bedKeys }; },
    assigned: (v) => { const f = find(v, 'plan'); return { tone: 'info', eye: '床分好了', big: `${N(f.length)} 位<br>還沒搬來`, lead: `1/2 搬進 ${bedName(f[0])}，那天起能進門。`, art: large(v, f.map(([no, k]) => [no, k, `${no} ${k}`])), foot: btn('再傳一次加入連結', { act: 'link', icon: 'paper-plane-tilt' }), main: bedViews(v) + floor(v, ['plan']) + bedKeys }; },
    occupied: (v) => { const h = find(v, 'in', 'ask'), a = find(v, 'ask'); return { tone: 'go', eye: '現在', big: `${N(h.length)} 位<br>住在這裡`, lead: a.length ? `${a.map(bedName).join('、')}那位還沒有通行碼。` : '每一位都有通行碼。', art: large(v, a.map(([no, k]) => [no, k, `${no} ${k}`])), foot: a.length ? btn('看還沒有碼的那位', { act: 'room', go: 'rooms:occupants', attr: `data-room="${a[0][0]}"` }) : '', main: bedViews(v) + floor(v, ['in', 'ask']) + bedKeys }; },
    dirty: (v) => { const f = find(v, 'dirty'); return f.length ? { tone: 'hold', eye: '12/23 搬走', big: `${bedName(f[0])}<br>等打掃`, size: 'm', lead: '打掃好，就能再安排人住。', art: large(v, f.map(([no, k]) => [no, k, `${no} ${k}`])), foot: btn('打掃好了', { act: 'swept', icon: 'check', attr: `data-bed="${f[0].join('')}"` }), main: bedViews(v) + floor(v, ['dirty']) + bedKeys } : { tone: 'go', big: '每張床<br>都打掃好了', foot: btn('安排人住進來', { go: 'people:invite', icon: 'user-plus' }), main: bedViews(v) + floor(v) + bedKeys }; }
  };
  const mark = (app, b, st) => set(app, { beds: { ...app.s.vars.beds, [b.dataset.bed]: st } });
  put('rooms', Object.fromEntries(Object.keys(HT.pages.admin.rooms.states).map((s) => [s, (v) => (v.ctxId === 'dorm' ? dorm : hotel)[s](v)])), { mount: reveal, act: {
    room, link: sent('已經傳到（姓名）的 LINE'),
    keep: (app, b) => { const no = b.dataset.room; patch(app, no, { st: 'plan', n: 1, a: NOW, b: D(26, 11), was: null }); set(app, { room: no }); app.go('rooms', 'assigned'); say(app, `${no} 留好了`); },
    admit: (app, b) => { mark(app, b, 'in'); app.go('requests', 'approved'); },
    swept: (app, b) => { mark(app, b, 'free'); app.go('rooms', 'available'); say(app, '多一張空床了'); }
  } });

  /* ═════ 入住退房：同一間房，從等他來到打掃好 ═════ */
  const band = (o) => ({ lo: 1, hi: 5, fine: 48, major: 12, nums: [2, 3, 4, 5, 6, 7].map((x) => [x, 24 + x]), now: NOW, nowText: '今天', ...o });
  const stayViews = (v) => views(v, [['arrival', `還沒到 ${count(v, 'plan')}`], ['in', `住宿中 ${count(v, 'in')}`], ['out', `今天退房 ${rooms(v).filter((r) => r.was).length}`], ['clean', '清潔單'], ['done', '打掃好了']]);
  /** 「同房的人」那一頁：有人在門口等（沒帶手機），點了是哪一位、核對過才開得了門；同行的人來說手機不見了，就先停他的碼 */
  /** picked＝點過的人；直接打開「再住一晚」還沒點過誰，先算訂房的人和第一位同行 */
  const live = (v) => one(v, ['in', 'plan'], '203'), picked = (v, r) => (v.vars.who || []).filter((i) => i < r.n), who = (v, r) => (picked(v, r).length ? picked(v, r) : [0, 1].filter((i) => i < r.n));
  const back = (r) => [`${r.no} 號房`, 'stays:in'];
  const bill = 2400; // 示範金額，每晚
  const tidy = ['換床單和毛巾', '補備品', '看有沒有東西忘在房裡', '關窗、關燈'];
  put('stays', {
    arrival: (v) => { const r = one(v, ['plan'], '205'); if (!count(v, 'plan')) return { ...allIn, art: HC.ui.scene(v.ctxId), main: stayViews(v) + week(v, of(v, 'in').map((x) => line(v, x))) }; return { tone: 'info', eye: `${r.no} 號房，${r.n} 位`, big: '（姓名）<br>還沒到', lead: '15:00 起就能入住。<br>第一次刷碼就算入住。', band: band({ spans: [[r.a, r.b, 'soft plan', '留給他']] }), foot: btn('他到了，現在入住', { act: 'enter', icon: 'key', attr: `data-room="${r.no}"` }) + two('再傳一次通行碼', { act: 'link', icon: 'paper-plane-tilt' }), main: stayViews(v) + week(v, of(v, 'plan').map((x) => line(v, x, { cls: x.no === r.no ? 'sel' : '' })), { cls: 'big' }) + head('訂房資料') + `<div class="facts">${row('誰訂的', '（姓名），（電話）')}${row('住幾晚', `${left(r)} 晚，${date(r.b)} 11:00 退房`)}${row('通行碼', '傳給訂房的人了，還沒用過')}</div>` }; },
    in: (v) => { const r = live(v), f = folk(r); return { tone: 'go', eye: `${r.no} 號房，${r.n} 位`, big: `還能住<br>${N(left(r))} 晚`, lead: `${date(r.b)} 11:00 自動退房。<br>人還在裡面，照常能出來。`, band: band({ hi: Math.max(5, Math.ceil(r.b)), fine: Math.max(5, Math.ceil(r.b)) * 12 - 12, spans: [[Math.max(1, r.a), r.b]] }), foot: btn('再住一晚', { act: 'room', go: 'stays:extend', icon: 'moon', attr: `data-room="${r.no}"` }) + `<div class="pair">${two('換房', { act: 'room', go: 'stays:change', icon: 'arrows-left-right', attr: `data-room="${r.no}"` })}${two('退房', { act: 'leave', icon: 'sign-out' })}</div>`,
      main: stayViews(v) + week(v, of(v, 'in').map((x) => line(v, x, { cls: x.no === r.no ? 'sel' : '' }))) + head(`${r.no} 住的人`, ['看他們的碼', 'stays:guests']) + table(['誰', '身分', '通行碼', '入住'], f.map((x) => ({ go: 'stays:guests', c: ['<b>（姓名）</b>', x.role, x.has ? `用到 ${date(r.b)} 11:00` : '<b class="todo">還沒領</b>', x.has ? (r.a < 1 ? date(r.a) : hm(mins(r.a))) : '—'] })), '1fr 1fr 1.6fr 90px', '80px 44px 1fr 56px') }; },
    guests: (v) => { const r = live(v), f = folk(r), w = picked(v, r), has = f.filter((x) => x.has).length, ask = v.job.cause === 'nophone' && !v.job.did, sure = w.length === 1, more = two('再住一晚', { act: 'more', icon: 'moon' }), gone = { act: 'lost', icon: 'device-mobile-slash' }; return { tone: 'go', back: ask ? ['門口求助', 'help:new'] : back(r), eye: `${r.no} 號房${ask && v.job.took ? '，你已接手' : ''}`, big: `住 ${N(r.n)} 位<br>${has === r.n ? '都有碼' : `${has} 位有碼`}`, lead: ask ? (sure ? '房號、姓名、訂房的電話都對，<br>再幫他開門。' : '先點他說的是哪一位，<br>再對姓名和訂房的電話。') : w.length ? `選了 ${w.length} 位。接著選要做什麼。` : '先點是哪一位，再選要做什麼。', band: band({ spans: [[Math.max(1, r.a), r.b]] }), foot: ask ? (sure ? btn(`只開 ${v.job.door} 這一次`, { go: 'remote:verify', icon: 'door-open' }) : '') + `<div class="pair">${more}${two('手機不見了', gone)}</div>` : v.role === 'companion' ? btn('手機不見了', gone) + more : `<div class="pair">${more}${two('手機不見了', gone)}</div>`,
      main: head('是哪一位') + tap('who', board({ lo: 1, hi: 5, cols: 4, nums: [[2.5, '26'], [3.5, '27'], [4.5, '28']], now: NOW, nowText: '今天', lab: 130, end: 76, cls: 'big', rows: f.map((x, i) => ({ lab: '（姓名）', sub: x.role, go: 'stays:guests', cls: w.includes(i) ? 'sel' : '', spans: [[Math.max(1, r.a), r.b, x.has ? '' : 'plan', v.mobile ? '' : x.has ? `用到 ${date(r.b)}` : '還沒領碼']], end: `<u class="tick ${w.includes(i) ? 'on' : ''}">${icon('check', 'bold')}</u>` })) }))
        + head('核對是不是本人') + `<div class="facts">${row('誰訂的', '（姓名），（電話）')}${row('住到', `${date(r.b)} 11:00`)}</div><p class="warn">${icon('warning', 'regular')}只說房號和姓名，不能開客房門。</p>` }; },
    extend: (v) => { const r = live(v), f = folk(r), w = who(v, r), max = Math.min(3, r.next ? Math.floor(r.next[0]) - Math.floor(r.b) : 3), k = Math.min(v.vars.nights || 0, max - 1) + 1, to = r.b + k, hi = Math.max(6, Math.ceil(to) + 1);
      if (max < 1) return { tone: 'hold', back: back(r), eye: `${r.no} 號房`, big: '後面<br>有人訂了', lead: `${date(r.next[0])} 15:00 就有人要住。<br>想繼續住，得換一間。`, foot: btn('換一間', { act: 'room', go: 'stays:change', icon: 'arrows-left-right', attr: `data-room="${r.no}"` }), main: head('這間房的一週') + cal(v, [line(v, r)], { cls: 'big' }) };
      const days = Array.from({ length: hi - 2 }, (_, i) => [i + 2.5, 26 + i]), own = [Math.max(1, r.a), r.b];
      return { tone: 'info', back: ['同房的人', 'stays:guests'], eye: `${r.no} 號房，${w.length} 位`, big: `多住到<br>${N(date(to))}`, lead: `11:00 退房，通行碼不用換。${w.length < r.n ? `<br>另外 ${r.n - w.length} 位還是 ${date(r.b)} 退房。` : ''}`, art: seg(['1 晚', '2 晚', '3 晚'].slice(0, max), k - 1, 'nights'), foot: btn(`多住 ${k} 晚`, { act: 'extended', icon: 'check', attr: `data-room="${r.no}" data-k="${k}"` }),
        main: head('這間房後面有沒有人訂') + board({ lo: 1, hi, cols: hi - 1, nums: days, now: NOW, nowText: '今天', lab: 130, end: 110, cls: 'big', rows: [{ lab: r.no, spans: [own, [r.b, to, 'plus', k > 1 || !v.mobile ? '多住' : ''], ...(r.next ? [[r.next[0], Math.min(hi, r.next[1]), 'other', v.mobile ? '' : '有人訂了']] : [])], end: r.next ? `空到 ${date(r.next[0])}` : '後面都空' }] })
          + head('每個人住到哪一天') + board({ lo: 1, hi, cols: hi - 1, nums: days, now: NOW, nowText: '今天', lab: 130, end: 110, rows: f.map((x, i) => ({ lab: '（姓名）', sub: x.role, spans: [x.has ? own : [...own, 'plan'], ...(w.includes(i) ? [[r.b, to, 'plus']] : [])], end: `${date(w.includes(i) ? to : r.b)} 退房` })) }) + `<div class="facts more">${row('多付', money(bill * k))}</div>` }; },
    change: (v) => { const r = live(v), l = of(v, 'free'), ok = (x) => free(x) >= left(r), t = l.find((x) => x.no === v.vars.to && ok(x)) || l.find((x) => x.no === '301') || l.find(ok); if (!t) return { tone: 'hold', back: back(r), big: '沒有<br>能換的房', lead: '今晚的空房都不夠住。', main: week(v, l.map((x) => line(v, x))) };
      return { tone: 'info', back: back(r), eye: `${r.no} 號房，${r.n} 位`, big: `換到<br>${N(t.no)}`, lead: `能住到 ${date(r.b)}，和原來一樣。<br>先停用 ${r.no} 的舊碼，再給新的。`, foot: btn(`換到 ${t.no}`, { act: 'move', icon: 'arrows-left-right', attr: `data-from="${r.no}" data-to="${t.no}" data-n="${r.n}"` }),
        main: head('現在住的') + week(v, [{ lab: r.no, spans: [[Math.max(1, r.a), NOW, ''], [NOW, r.b, 'other', v.mobile ? '' : '換走後空出來']], end: `${date(r.b)} 退房` }]) + head('今晚空著的') + tap('to', cal(v, l.map((x) => { const y = line(v, x), on = x.no === t.no; return { ...y, spans: on ? [...y.spans.map((z) => z.slice(0, 3)), [NOW, r.b, 'plus', '搬過來']] : y.spans, cls: on ? 'sel' : ok(x) ? '' : 'off', end: ok(x) ? `空 ${free(x)} 晚` : `<b class="todo">只空 ${free(x)} 晚</b>` }; }), { cls: 'big' })) }; },
    out: (v) => { const r = one(v, ['dirty'], '206'), t = mins(r.was); return { tone: 'end', eye: `${r.no} 號房`, big: '已經退房', lead: `${hm(t)} 退房，通行碼一起停用。<br>人還在裡面，照常能出來。`, band: { lo: 0, hi: 4, fine: 48, major: 12, nums: [[1, '25'], [2, '26'], [3, '27']], now: NOW, nowText: '今天', spans: [[0, r.was, 'past']] }, foot: btn('看清潔單', { act: 'room', go: 'stays:clean', icon: 'broom', attr: `data-room="${r.no}"` }), main: stayViews(v) + turn(v, r.no, { cls: 'big' }) + head('退房以後') + `<div class="facts">${row('通行碼', `${hm(t)} 起不能再進門`)}${row('清潔單', '開好了，還沒打掃')}${row('下一組', r.next ? `${date(r.next[0])} 15:00 入住` : '還沒有人訂')}</div>` }; },
    clean: (v) => { const r = one(v, ['dirty'], '206'), on = v.vars.tidy || []; return { tone: 'hold', eye: `${hm(mins(r.was))} 退房`, big: wait(v, r), lead: '房務今天 17:00 前都能進這間房，<br>還有 1 小時 15 分。', band: { lo: 540, hi: 1080, fine: 36, major: 4, nums: hours(10, 18, 2), now: v.now, spans: [[540, 1020, '', '房務能進']] }, foot: btn('打掃好了', { act: 'cleaned', icon: 'check', attr: `data-room="${r.no}"` }) + two('房裡還有人', { act: 'still', icon: 'user' }), main: stayViews(v) + turn(v, r.no, { cls: 'big' }) + head(`${r.no} 的清潔單`) + `<div class="tidy">${tidy.map((t, i) => `<button data-act="tidy" data-i="${i}" class="${on.includes(i) ? 'on' : ''}"><u class="tick ${on.includes(i) ? 'on' : ''}">${icon('check', 'bold')}</u>${t}</button>`).join('')}</div>` }; },
    done: (v) => { const all = rooms(v).filter((r) => r.was), r = all.find((x) => x.no === v.vars.room) || all.find((x) => x.no === '206') || HOTEL[4]; const w = r.done ? v : { ...v, vars: { ...v.vars, rooms: { ...v.vars.rooms, [r.no]: { ...r, st: 'free', done: v.now } } } }; return { tone: 'go', eye: `${hm(r.done || v.now)} 打掃好了`, big: `${r.no}<br>可以再住`, lead: `今晚有 ${count(w, 'free')} 間空房。`, band: band({ spans: [[NOW, r.next ? r.next[0] : 5, '', `空 ${free(r)} 晚`]] }), foot: btn(`把 ${r.no} 給客人`, { act: 'offer', icon: 'key', attr: `data-room="${r.no}"` }) + quiet('看全部房間', { go: 'rooms:list' }), main: stayViews(w) + turn(w, r.no, { cls: 'big' }) + head(`${r.no} 接下來`) + week(w, [line(w, rooms(w).find((x) => x.no === r.no))]) }; }
  }, { mount: reveal, act: {
    room, nights: choose('nights'), link: sent('通行碼又傳了一次'), still: sent('先敲門問。等客人同意或離開，再進去打掃'),
    to: (app, b) => { set(app, { to: b.querySelector('b').textContent }); app.draw(true); },
    who: (app, b) => { const i = +b.dataset.i, w = app.s.vars.who || []; set(app, { who: w.includes(i) ? w.filter((x) => x !== i) : [...w, i].sort() }); app.draw(true); },
    more: (app) => { if ((app.s.vars.who || []).length) app.go('stays', 'extend'); else say(app, '先點是哪一位'); },
    /** 停用一次只停一位的碼，才不會停錯人 */
    lost: (app) => { const w = app.s.vars.who || [], n = w.length; if (n === 1) { set(app, { code: { who: w[0] ? 'companion' : 'guest', s: 'active' } }); app.go('codes', 'stop'); } else say(app, n ? '一次停一位的碼，先只選他' : '先點是哪一位'); },
    tidy: (app, b) => { b.classList.toggle('on'); b.firstChild.classList.toggle('on'); set(app, { tidy: [...b.parentNode.children].flatMap((x, i) => (x.classList.contains('on') ? [i] : [])) }); },
    enter: (app, b) => { patch(app, b.dataset.room, { st: 'in', a: NOW }); set(app, { room: b.dataset.room }); app.go('stays', 'in'); say(app, `${b.dataset.room} 入住了`); },
    extended: (app, b) => { const r = rooms(app.view()).find((x) => x.no === b.dataset.room); patch(app, r.no, { b: r.b + +b.dataset.k }); set(app, { room: r.no, who: null }); app.go('stays', 'in'); say(app, `多住 ${b.dataset.k} 晚，（姓名）的手機也更新了`); },
    cleaned: (app, b) => { patch(app, b.dataset.room, { st: 'free', done: app.view().now }); set(app, { room: b.dataset.room, tidy: [] }); app.go('stays', 'done'); },
    offer: (app, b) => { const no = b.dataset.room; patch(app, no, { st: 'free', done: rooms(app.view()).find((r) => r.no === no).done || app.view().now }); set(app, { room: no }); app.go('rooms', 'available'); },
    /** 退房會停掉所有人的碼，所以先說清楚再做 */
    leave: (app) => { const r = live(app.view()); app.sheet(`${r.no} 退房`, `<h2>現在就退房？</h2><p>${r.n} 位的通行碼馬上停用，不能再進門。人還在裡面，照常能出來。</p>${btn('退房', { act: 'left', cls: 'risk', icon: 'sign-out', attr: `data-room="${r.no}"` })}${two('先不要', { icon: '', attr: 'data-close' })}`); },
    left: (app, b) => { patch(app, b.dataset.room, { st: 'dirty', was: NOW, a: null, b: null, done: null }); set(app, { room: b.dataset.room }); app.closeSheet(); app.go('stays', 'out'); },
    /** 換房：舊碼要等門回覆停用了，才發新碼 */
    move: (app, b) => { const { from, to, n } = b.dataset, steps = [`要求 ${from} 停用舊碼`, `${from} 的門回覆：停用了`, `${to} 的新碼傳給 ${n} 位`], box = app.sheet(`換到 ${to}`, '<div class="moving"></div>').querySelector('.moving'); let i = 1;
      const tick = () => { if (!box.isConnected) return; box.innerHTML = HC.progress(steps, i) + (i > 2 ? btn('好了', { act: 'moved', icon: 'check', attr: `data-from="${from}" data-to="${to}"` }) : quiet('門一直沒回覆？請現場的人接手', { go: 'help:accepted' })); if (i++ < 3) setTimeout(tick, 1100); }; tick(); },
    moved: (app, b) => { const { from, to } = b.dataset, r = rooms(app.view()).find((x) => x.no === from); patch(app, to, { st: 'in', n: r.n, a: NOW, b: r.b, was: null }); patch(app, from, { st: 'dirty', was: NOW, a: null, b: null, done: null }); set(app, { room: to }); app.closeSheet(); app.go('stays', 'in'); }
  } });

  /* ═════ 宿舍的訪客規則 ═════ */
  const DAY = [...'一二三四五六日'], OPEN = [[720, 1320], [720, 1320], [720, 1320], [720, 1320], [720, 1380], [540, 1380], [540, 1380]], TODAY = 4;
  const opens = (v) => v.vars.open || OPEN, reach = (v) => { const d = v.vars.day ?? TODAY; return v.vars.span === 2 ? [0, 1, 2, 3, 4, 5, 6] : v.vars.span === 1 ? (d > 4 ? [5, 6] : [0, 1, 2, 3, 4]) : [d]; };
  const span = (m) => (m < 60 ? `${m} 分鐘` : m % 60 ? `${Math.floor(m / 60)}.5 小時` : `${m / 60} 小時`);
  const visitBig = (v, d, [a, b]) => (d !== TODAY ? [`星期${DAY[d]}<br>${hm(a)} 開始`, 'go'] : v.now < a ? [`訪客還要等<br>${span(a - v.now)}`, 'hold'] : v.now < b ? ['訪客現在<br>可以來', 'go'] : ['今天不能<br>再來了', 'hold']);
  const guestViews = (v) => views(v, [['time', '什麼時候來'], ['doors', '走哪幾扇門'], ['limit', '一個人幾張']]);
  const gate = [['01', 0], ['02', 1], ['03', 2], ['04', 3]], openDoors = (v) => v.vars.doors || [0, 1];
  const RES = [['302', 3], ['204', 3], ['401', 2], ['303', 2], ['201', 1], ['404', 1], ['403', 1]];
  const slots = (used, max) => `<span class="slots">${Array.from({ length: Math.max(used, max) }, (_, i) => `<i class="${i < used ? (i < max ? 'on' : 'over') : ''}"></i>`).join('')}</span>`;
  put('guests', {
    time: (v) => { const d = v.vars.day ?? TODAY, o = opens(v), [big, tone] = visitBig(v, d, o[d]), s = v.vars.span || 0; return { tone, eye: d === TODAY ? '今天，星期五' : `每個星期${DAY[d]}`, big, lead: '其他時間，住宿生發不出訪客碼。', art: HC.range({ lo: 360, hi: 1440, a: o[d][0], b: o[d][1], step: 180, snap: 30, least: 60, hint: '拖動兩端改時間' }) + seg([`只改週${DAY[d]}`, d > 4 ? '週六日' : '週一到五', '每一天'], s, 'span'), foot: btn('照這樣開放', { act: 'saved', icon: 'check' }),
      main: guestViews(v) + tap('day', board({ lo: 0, hi: 1440, cols: 8, nums: hours(0, 24, 6), now: v.now, lab: 76, end: 90, rows: o.map(([a, b], i) => ({ lab: DAY[i], sub: i === TODAY ? '今天' : '', go: 'guests:time', cls: reach(v).includes(i) ? 'sel' : '', spans: [[a, b, '', v.mobile ? '' : `${hm(a)}–${hm(b)}`]], marks: i === TODAY ? [[735], [835], [930]] : [], end: span(b - a) })) })) + key(['in', '今天來的訪客']) + head('時間到了以後') + `<div class="facts">${row('訪客碼', '不能再進門')}${row('還在裡面的', '照常能出來')}</div>` }; },
    doors: (v) => { const on = openDoors(v), [a, b] = opens(v)[TODAY]; return { tone: on.length ? 'go' : 'hold', eye: '訪客能走的門', big: on.length ? `${N(on.length)} 扇門<br>能走` : '訪客<br>進不來', lead: on.length ? '其他的門，訪客刷不開。' : '至少留一扇，住宿生才發得出訪客碼。', art: `<div class="doors">${gate.map(([n, i]) => `<button class="dr ${on.includes(i) ? 'goal' : ''}" data-act="door" data-i="${i}" aria-pressed="${on.includes(i)}"><i><b>${i + 1}</b></i><span>（門名）</span></button>`).join('')}</div>`, foot: btn('照這樣開放', { act: 'saved', icon: 'check' }),
      main: guestViews(v) + tap('door', board({ lo: 0, hi: 1440, cols: 8, nums: hours(0, 24, 6), now: v.now, lab: 118, end: 90, cls: 'big', rows: gate.map(([n, i]) => ({ lab: n, sub: '（門名）', go: 'guests:doors', cls: on.includes(i) ? 'sel' : '', spans: on.includes(i) ? [[a, b, '', v.mobile ? '' : `今天 ${hm(a)}–${hm(b)}`]] : [], end: on.includes(i) ? '可以走' : '不能走' })) })) + head('這樣設定以後') + `<div class="facts">${row('住宿生發碼時', '只選得到能走的這幾扇') + row('訪客要出去', '按門內按鈕，直接出去')}</div>` }; },
    limit: (v) => { const k = v.vars.limit || 3, full = RES.filter(([, u]) => u >= k).length; return { tone: 'go', eye: '同時能用的訪客碼', big: `一個人<br>最多 ${N(k)} 張`, lead: '用掉、過期或停用一張，就能再發一張。', art: `<div class="stack">${[1, 2, 3, 4, 5].map((i) => `<button data-act="limit" data-n="${i}" class="${i <= k ? 'on' : ''}" aria-label="最多 ${i} 張">${i <= k ? HT.qrSVG('HUTONG-DEMO', { fg: '#19231f' }) : ''}<b class="num">${i}</b></button>`).join('')}</div>`, foot: btn('就用這個張數', { act: 'saved', icon: 'check' }),
      main: guestViews(v) + table(['寢室', '住宿生', v.mobile ? '能用的碼' : '手上能用的訪客碼', ''], RES.map(([no, u]) => ({ go: 'person:codes', c: [`<b class="num no">${no}</b>`, '（姓名）', slots(u, k), u > k ? `<b class="todo">多 ${u - k} 張</b>` : u === k ? '用滿了' : `還能發 ${k - u} 張`] })), '90px 1fr 2fr 110px', '46px 68px 1fr 86px') + (RES.some(([, u]) => u > k) ? `<p class="warn">${icon('info', 'regular')}已經發出去的不會收回，照常能用到過期。</p>` : `<p class="note">${full} 位已經用滿。</p>`) }; }
  }, {
    mount(el, v, app) {
      reveal(el);
      if (v.state !== 'time' && v.state) return null;
      const rows = el.querySelectorAll('.tb-row'), d = v.vars.day ?? TODAY;
      HC.bindRange(el, (a, b) => {
        set(app, { open: opens(app.view()).map((o, i) => (reach(v).includes(i) ? [a, b] : o)) });
        reach(v).forEach((i) => { const s = rows[i].querySelector('.tb-track>i'); s.style.left = `${a / 14.4}%`; s.style.width = `${(b - a) / 14.4}%`; if (s.firstChild) s.firstChild.textContent = `${hm(a)}–${hm(b)}`; rows[i].querySelector('.tb-end').textContent = span(b - a); });
        const [big, tone] = visitBig(v, d, [a, b]); el.querySelector('h1').innerHTML = big; const p = el.querySelector('.adm'); p.classList.toggle('t-go', tone === 'go'); p.classList.toggle('t-hold', tone === 'hold');
      });
      return null;
    },
    act: {
      span: (app, b) => { const i = +b.dataset.i; set(app, { span: i }); const v = app.view(), o = opens(v), d = v.vars.day ?? TODAY; set(app, { open: o.map((x, k) => (reach(v).includes(k) ? o[d] : x)) }); app.draw(true); },
      day: (app, b) => { set(app, { day: +b.dataset.i, span: 0 }); app.draw(true); },
      door: (app, b) => { const i = +b.dataset.i, on = openDoors(app.view()); set(app, { doors: on.includes(i) ? on.filter((x) => x !== i) : [...on, i].sort() }); app.draw(true); },
      limit: (app, b) => { set(app, { limit: +b.dataset.n }); app.draw(true); },
      saved: sent('好了，之後發的訪客碼都照這樣')
    }
  });

  /* ═════ 會議室 ═════ */
  const MEET = [['A', 8, [[540, 660], [840, 930]]], ['B', 4, [[600, 720], [930, 1050]]], ['C', 12, [[780, 1020]]]], END = 1080;
  const meets = (v, more) => MEET.map(([n, p, busy], i) => { const mine = v.vars.book && v.vars.book[0] === i ? [v.vars.book.slice(1)] : [], all = busy.concat(more && more[i] ? [more[i]] : [], mine).sort((a, b) => a[0] - b[0]), gaps = []; let t = v.now; for (const [a, b] of all) { if (a > t) gaps.push([t, a]); t = Math.max(t, b); } if (t < END) gaps.push([t, END]); return { n, p, i, busy: all, gaps, mine: mine[0] }; });
  /** 一間會議室的一天；空著的整塊亮起來 */
  const meetRow = (v, m, o = {}) => ({ lab: m.n, sub: `${m.p} 人`, go: 'meetings:slots', spans: [...(o.want ? [[...o.want, 'want']] : []), ...m.busy.map(([a, b]) => [a, b, m.mine && m.mine[0] === a ? 'plus' : b <= v.now ? 'past' : '', v.mobile ? '' : m.mine && m.mine[0] === a ? '剛訂的' : '（姓名）']), ...m.gaps.map(([a, b]) => [a, b, 'free', v.mobile || b - a < 50 ? '' : '空著'])], end: m.gaps[0] ? (m.gaps[0][0] === v.now ? '<b>現在空著</b>' : `${hm(m.gaps[0][0])} 空出來`) : '今天滿了', ...o });
  const meetBoard = (v, rows, act) => { const h = board({ lo: 540, hi: END, cols: 9, nums: hours(9, 18, 3), now: v.now, lab: 97, end: 130, cls: 'big', rows }); return act ? tap(act, h) : h; };
  /** 桌子和椅子：一眼看出多大 */
  const desk = (n, on) => { const k = n / 2, w = k * 26 + 10; return `<svg class="desk ${on ? 'on' : ''}" viewBox="0 0 166 84" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<rect class="ch" x="${9 + (i % k) * 26}" y="${i < k ? 2 : 70}" width="18" height="12" rx="4"/>`).join('')}<rect class="tp" y="19" width="${w}" height="46" rx="5"/></svg>`; };
  const meetViews = (v) => views(v, [['slots', '空檔'], ['rooms', '會議室'], ['booked', '剛訂的']]);
  const bookings = (v, l) => { const all = l.flatMap((m) => m.busy.map((b) => [b, m])).sort((a, b) => a[0][0] - b[0][0]); return head('今天的預約') + table(['時間', '誰訂的', v.mobile ? '' : '會議室', ''], all.map(([[a, b], m]) => { const mine = m.mine && m.mine[0] === a; return { cls: mine ? 'now' : b <= v.now ? 'dim' : '', c: [`<time>${hm(a)}–${hm(b)}</time>`, mine ? '你' : '（姓名）', `<b>${m.n}</b>`, b <= v.now ? '結束了' : a <= v.now ? '正在用' : '還沒開始'] }; }), '160px 1fr 1fr 90px', '116px 1fr 22px 66px'); };
  /** 這間最早能訂的一小時；湊不滿半小時就不算 */
  const book = (m) => m.gaps.map(([a, b]) => [m.i, Math.ceil(a / 30) * 30, b]).filter(([, a, b]) => b - a >= 30).map(([i, a, b]) => [i, a, Math.min(b, a + 60)])[0];
  put('meetings', {
    slots: (v) => { const l = meets(v), m = book(l[v.vars.meet || 0]) ? l[v.vars.meet || 0] : l.find(book), g = m.gaps[0], now = g[0] === v.now, b = book(m), rest = l.filter((x) => x !== m && x.gaps[0]);
      return { tone: now ? 'go' : 'info', eye: `${m.n} 會議室，${m.p} 人`, big: now ? `現在空到<br>${N(hm(g[1]))}` : `要等到<br>${N(hm(g[0]))}`, lead: rest.map((x) => `${x.n} ${x.gaps[0][0] === v.now ? '現在也空著' : `${hm(x.gaps[0][0])} 才空出來`}`).join('，') + '。', art: `<div class="hero">${desk(m.p, now)}</div>`, foot: btn(`訂 ${hm(b[1])} 到 ${hm(b[2])}`, { act: 'book', icon: 'calendar-check', attr: `data-b="${b}"` }), main: meetViews(v) + meetBoard(v, l.map((x) => meetRow(v, x, { cls: x === m ? 'sel' : '' })), 'meet') + bookings(v, l) }; },
    rooms: (v) => { const l = meets(v), f = l.filter((m) => m.gaps[0] && m.gaps[0][0] === v.now); return { tone: f.length ? 'go' : 'hold', eye: `${l.length} 間會議室`, big: f.length ? `${f.map((m) => m.n).join('、')} 現在<br>空著` : '現在<br>都有人用', lead: f.length ? `坐得下 ${f[0].p} 個人，${hm(f[0].gaps[0][1])} 前都沒有人訂。` : '看哪一間最快空出來。', art: `<div class="hero">${desk(f.length ? f[0].p : 12, f.length)}</div>`, foot: btn('看空檔', { go: 'meetings:slots', icon: 'calendar-check' }) + quiet('加一間會議室', { act: 'add', icon: 'plus' }),
      main: meetViews(v) + `<div class="halls">${l.map((m) => { const on = m.gaps[0] && m.gaps[0][0] === v.now, cur = m.busy.find(([a, b]) => a <= v.now && b > v.now); return `<button data-act="meet" data-i="${m.i}" data-go="meetings:slots">${desk(m.p, on)}<span><b>${m.n} 會議室</b>${m.p} 個位子</span><em class="${on ? 'on' : ''}">${on ? `空到 ${hm(m.gaps[0][1])}` : cur ? `（姓名）用到 ${hm(cur[1])}` : ''}</em>${icon('arrow-right', 'bold')}</button>`; }).join('')}</div>` }; },
    booked: (v) => { const b = v.vars.book || [0, 960, 1020], w = { ...v, vars: { ...v.vars, book: b } }, l = meets(w), m = l[b[0]]; return { tone: 'go', back: ['看空檔', 'meetings:slots'], eye: `訂好了，${m.n} 會議室`, big: `${N(hm(b[1]))}<br>到 ${hm(b[2])}`, lead: `還有 ${b[1] - v.now} 分鐘開始。`, art: `<div class="hero mine">${desk(m.p)}</div>`, foot: btn('給訪客發通行碼', { go: 'codes:issue', icon: 'user-plus' }) + `<div class="pair">${two('改時間', { act: 'drop', go: 'meetings:slots', icon: 'clock' })}${two('取消', { act: 'cancel', icon: 'x' })}</div>`, main: head('今天的會議室') + meetBoard(w, l.map((x) => meetRow(w, x, { cls: x === m ? 'sel' : '' }))) + bookings(w, l) }; },
    full: (v) => { const more = [[960, 1020]], l = meets({ ...v, vars: {} }, more), f = l.filter((m) => m.gaps.some(([a, b]) => a <= 1020 && b >= 1080)); return { tone: 'hold', back: ['看空檔', 'meetings:slots'], eye: '今天 16:00–17:00', big: '16 點<br>都有人訂', lead: `最快是 17:00，${f.map((m) => m.n).join('、')} 都空著。`, art: `<div class="hero">${desk(8)}</div>`, foot: btn('改訂 A，17:00 到 18:00', { act: 'book', icon: 'calendar-check', attr: 'data-b="0,1020,1080"' }), main: head('16 點這一欄都滿了') + meetBoard(v, l.map((m) => meetRow(v, m, { want: [960, 1020], go: '', end: `${hm(m.gaps.find(([a]) => a > v.now)[0])} 空出來` }))) + bookings(v, l) }; }
  }, { mount: reveal, act: {
    meet: (app, b) => { set(app, { meet: +b.dataset.i }); if (!b.dataset.go) app.draw(true); },
    book: (app, b) => { set(app, { book: b.dataset.b.split(',').map(Number) }); app.go('meetings', 'booked'); },
    drop: (app) => set(app, { book: null }), cancel: (app) => { set(app, { book: null }); app.go('meetings', 'slots'); say(app, '取消了，這段時間空出來'); },
    add: (app) => app.sheet('加一間會議室', field('叫什麼', 'D 會議室') + field('坐得下幾個人', '6', { type: 'number' }) + `<p class="gapy"></p>${btn('加上', { act: 'added', icon: 'check' })}`),
    added: (app) => { app.closeSheet(); say(app, '示範：加好後會出現在這一頁'); }
  } });

  /* ═════ 會籍、票：1＝12/1，每 1 是一個月 ═════ */
  const DAYS = [0, 31, 31, 28, 31, 30, 31, 30, 31, 31], at = ([m, d]) => m + d / DAYS[m], M = (m, d) => at([m, d]), TOD = M(1, 24.6), plan = (v) => (v.ctxId === 'other' ? '月票' : '會籍');
  /** 到期日用 [第幾個月, 幾號]；tag 寫成 1/31，later 往後幾個月（月底對月底），rest 還有幾天 */
  const tag = ([m, d]) => `${((m + 10) % 12) + 1}/${d}`, later = ([m, d], k) => [m + k, Math.min(d, DAYS[m + k])], rest = ([m, d]) => d - 25 + DAYS.slice(1, m).reduce((x, y) => x + y, 0);
  const days = (v, d) => `${v.mobile ? '剩' : '還有'} ${d} 天`;
  const months = (rows, o) => board({ lo: 1, hi: 5, cols: 4, nums: [[1.5, '12 月'], [2.5, '1 月'], [3.5, '2 月'], [4.5, '3 月']], now: TOD, nowText: '今天', lab: 118, end: 110, rows, ...o });
  /** e 到期，s 哪天開始，n 已經續到；後四位已經到期 */
  const LIVE = 8, WHO = [{ e: [1, 28] }, { e: [1, 30] }, { e: [2, 2], s: 1.06 }, { e: [2, 9] }, { e: [2, 15], s: 1.45 }, { e: [2, 31], n: [3, 28] }, { e: [2, 31] }, { e: [3, 28] }, { e: [1, 24] }, { e: [1, 22] }, { e: [1, 19] }, { e: [1, 11] }];
  const members = (v) => WHO.map((m, i) => ({ ...m, i, n: (v.vars.renewed || {})[i] || m.n })), dead = (v) => members(v).slice(LIVE).filter((m) => !m.n);
  const memViews = (v) => (v.ctxId === 'other' ? views(v, [['tickets', '月票與季票'], ['list', '快到期的'], ['active', '使用中'], ['expired', `到期了 ${dead(v).length}`], ['uses', '次數票']]) : views(v, [['list', '快到期的'], ['active', '使用中'], ['expired', `到期了 ${dead(v).length}`], ['uses', '剩幾次'], ['tickets', '月票與季票']]));
  /** 126 位，一位一條線，照到期先後排；月底會一次掉一大截 */
  const cliff = (() => { const l = [M(1, 28), M(1, 30), M(2, 2)]; const add = (n, a, b) => { for (let i = 0; i < n; i++) l.push(a + ((b - a) * (i + .5)) / n); }; add(22, 2.1, 2.95); add(41, 3, 3); add(14, 3.05, 3.92); add(26, 4, 4); add(8, 4.05, 4.9); add(12, 5, 5); return l; })();
  const terms = [['1 個月', 1, 1200], ['3 個月', 3, 3300], ['6 個月', 6, 6000]], nt = (x) => `NT$ ${x.toLocaleString('en-US')}`, USES = [[1, '昨天'], [2, '12/23'], [3, '今天'], [5, '12/21'], [6, '今天'], [8, '12/19'], [9, '12/24']];
  const holes = (n) => Array.from({ length: 10 }, (_, i) => `<i class="${i < 10 - n ? 'used' : 'on'}">${i < 10 - n ? '' : i + 1}</i>`).join('');
  const TIX = [[0, M(1, 28), '12/28', 3], [0, M(1, 30), '12/30', 5], [1, M(2, 2), '1/2', 8], [0, M(2, 9), '1/9', 15, 1], [0, M(2, 24), '1/24', 30], [1, 3.5, '2/14', 51], [1, 4.77, '3/24', 89]];
  put('membership', {
    list: (v) => { const l = members(v).slice(0, LIVE), soon = l.filter((m) => !m.n && rest(m.e) < 9), back = l.filter((m) => m.n); return { tone: soon.length ? 'hold' : 'go', eye: '快到期的排在前面', big: soon.length ? `8 天內<br>${N(soon.length)} 位到期` : '8 天內<br>沒有人到期', lead: '到期前 LINE 會自動提醒他們。', band: { lo: 25, hi: 35, fine: 30, major: 3, nums: soon.map((m) => [25 + rest(m.e), tag(m.e)]), now: 25.65, nowText: '今天', clear: 7, spans: [[25, 35, 'soft']], marks: soon.map((m) => [25 + rest(m.e), 'no']) }, foot: soon.length ? btn(`現在就提醒這 ${soon.length} 位`, { act: 'remind', icon: 'paper-plane-tilt' }) : '',
      main: memViews(v) + tap('mem', months(l.map((m) => { const d = rest(m.e), b = at(m.e), hot = d < 9 && !m.n; return { lab: '（姓名）', go: 'membership:renew', cls: hot ? 'bad' : '', spans: [[m.s || 1, b, '', `到 ${tag(m.e)}`, tag(m.e)], ...(m.n ? [[b, Math.min(5, at(m.n)), 'plus', '已經續約']] : [])], end: hot ? `<b class="todo">${days(v, d)}</b>` : m.n ? `到 ${tag(m.n)}` : days(v, d) }; })), 1) + (back.length ? '<p class="keys"><span><i class="kb plus"></i>已經續約的</span></p>' : '') }; },
    active: (v) => ({ tone: 'go', eye: `${cliff.length} 位正在使用`, big: `1 月底<br>${N(41)} 位到期`, lead: '一次掉這麼多，早一點提醒比較好。', foot: btn('排在 1/17 提醒他們', { act: 'later', icon: 'bell-ringing' }), main: memViews(v) + months([{ lab: '', cls: 'cliff', spans: cliff.map((b) => [1, b]), marks: [[3, 'at c1', '1/31，41 位'], [4, 'at c2', '2/28，26 位'], [5, 'at c3', '3/31，12 位']] }], { lab: 1, end: 1 }) + '<p class="note">一條線是一位，照到期先後排。</p>' }),
    expired: (v) => { const l = dead(v), ago = (m) => (rest(m.e) === -1 ? '昨天' : `${-rest(m.e)} 天前`); if (!l.length) return { tone: 'go', big: '沒有人<br>過期', lead: '到期的都續約了。', main: memViews(v) }; return { tone: 'hold', eye: `${plan(v)}到期，不能進門`, big: `${N(l.length)} 位<br>到期了`, lead: '續約後，原來的通行碼馬上能用。<br>還在裡面的人，照常能出來。', band: { lo: 9, hi: 27, fine: 36, major: 2, nums: l.filter((m) => m.e[1] !== 24).map((m) => [m.e[1], tag(m.e)]).slice(-2), now: 25.65, nowText: '今天', clear: 9, spans: [[9, 27, 'soft']], marks: l.map((m) => [m.e[1], 'no']) }, foot: btn('傳 LINE 請他們續約', { act: 'remind', icon: 'paper-plane-tilt' }),
      main: memViews(v) + tap('dead', months(l.map((m) => ({ lab: '（姓名）', sub: '', go: 'membership:renew', spans: [[1, at(m.e), 'past', `到 ${tag(m.e)}`]], end: `<b class="todo">${ago(m)}${v.mobile ? '' : '到期'}</b>` })), { hi: 2.4, cols: 14, nums: [[M(1, 9), '12/10'], [M(1, 19), '12/20'], [M(2, 4), '1/5']], cls: 'big' }), 1) }; },
    renew: (v) => { const i = v.vars.term || 0, [name, k, cost] = terms[i], m = members(v)[v.vars.mem ?? 6], gone = m.i >= LIVE, from = gone ? [1, 25] : m.n || m.e, to = later(from, k), home = v.ctxId === 'other' ? 'tickets' : gone ? 'expired' : 'list', old = [1, at(m.n || m.e), gone ? 'past' : '', `到 ${tag(m.n || m.e)}`];
      return { tone: 'info', back: [{ tickets: '全部的票', expired: '到期的人', list: '全部的會員' }[home], `membership:${home}`], eye: '（姓名）', big: `續到<br>${N(tag(to))}`, lead: gone ? '已經到期了，從今天開始算。' : `從 ${tag(from)} 接著算，不會少一天。`, art: seg(terms.map((x) => x[0]), i, 'term'), foot: btn(`現場收 ${nt(cost)}`, { act: 'cash', icon: 'coins' }) + two('傳 LINE 請他自己付', { act: 'pay', icon: 'paper-plane-tilt' }),
        main: head('續約前後') + board({ lo: 1, hi: 9, cols: 8, nums: [[1.5, '12 月'], [3.5, '2 月'], [5.5, '4 月'], [7.5, '6 月']], now: TOD, nowText: '今天', lab: 118, end: 90, cls: 'big', rows: [{ lab: '原來', spans: [old], end: tag(m.n || m.e) }, { lab: '續約後', spans: [old.slice(0, 3), [at(from), at(to), 'plus', `多 ${name}`]], end: `<b>${tag(to)}</b>` }] }) + head('這位會員', ['看這個人', 'person:doors']) + `<div class="facts">${row('能進的時間', '每天 06:00–22:00')}${row('通行碼', '原來那張，不用換')}</div>` }; },
    uses: (v) => { const i = v.vars.use || 0, [n, last] = USES[i]; return { tone: n < 3 ? 'hold' : 'go', eye: '（姓名），10 次票', big: `還能進<br>${N(n)} 次`, lead: `出門不扣次數，最近一次是${/\d/.test(last) ? ` ${last}` : last}。`, art: `<div class="holes">${holes(n)}</div>`, foot: btn('請他加購', { act: 'pay', icon: 'ticket' }) + quiet('他說多扣了一次', { go: 'codes:check' }), main: memViews(v) + tap('use', table(['誰', '用掉和剩下的', '還剩', v.mobile ? '最近' : '最近進門'], USES.map(([k, t], j) => ({ go: 'membership:uses', cls: j === i ? 'sel' : '', c: ['<b>（姓名）</b>', `<span class="punch">${holes(k)}</span>`, k < 3 ? `<b class="todo">${k} 次</b>` : `${k} 次`, t] })), '118px 1fr 76px 90px', '74px 1fr 42px 50px')) }; },
    tickets: (v) => ({ tone: 'go', eye: '正在用的票', big: `${N(40)} 張<br>能用`, lead: '這幾天有 3 張到期。', art: '<div class="stubs"><p><b class="num">28</b>月票</p><p><b class="num">12</b>季票</p></div>', foot: btn('賣一張票', { act: 'sell', icon: 'ticket' }), main: memViews(v) + months(TIX.map(([q, b, t, d, n]) => ({ lab: '（姓名）', sub: q ? '季票' : '月票', go: 'membership:renew', cls: q ? 'season' : 'month', spans: [[Math.max(1, b - (q ? 3 : 1)), b, '', `到 ${t}`], ...(n ? [[b, b + 1, 'plus', '下一張']] : [])], end: d < 9 ? `<b class="todo">${days(v, d)}</b>` : days(v, d) })), { lab: 130 }) + '<p class="note">先續買的，會接在原來那張後面。</p>' })
  }, { mount: reveal, act: {
    term: choose('term'), use: choose('use'),
    mem: (app, b) => set(app, { mem: +b.dataset.i, term: 0 }), dead: (app, b) => set(app, { mem: dead(app.view())[+b.dataset.i].i, term: 0 }),
    /** 收錢的事先問清楚，收到了才算續約 */
    cash: (app) => { const v = app.view(), m = members(v)[v.vars.mem ?? 6], [, k, cost] = terms[v.vars.term || 0], to = later(m.i >= LIVE ? [1, 25] : m.n || m.e, k); app.sheet('現場收款', `<h2>收到 ${nt(cost)} 了嗎？</h2><p>按「收到了」，（姓名）就續到 ${tag(to)}，原來的通行碼繼續用。</p>${btn('收到了', { act: 'paid', icon: 'check', attr: `data-i="${m.i}" data-to="${to}"` })}${two('還沒', { icon: '', attr: 'data-close' })}`); },
    paid: (app, b) => { const to = b.dataset.to.split(',').map(Number); set(app, { renewed: { ...app.s.vars.renewed, [b.dataset.i]: to } }); app.closeSheet(); app.go('membership', +b.dataset.i < LIVE ? 'list' : 'expired'); say(app, `續到 ${tag(to)} 了`); },
    /** 票要綁在他的 LINE 上，所以選好票就請他掃碼 */
    sell: (app) => app.sheet('賣一張票', [['月票', 0], ['季票', 1]].map(([n, i]) => `<button class="way" data-act="sold" data-n="${n}">${icon('ticket', 'light')}<span><b>${n}</b>${nt(terms[i][2])}，今天起到 ${tag(later([1, 25], terms[i][1]))}</span>${icon('arrow-right', 'bold')}</button>`).join('')),
    sold: (app, b) => { const n = b.dataset.n; app.closeSheet(); app.go('people', 'invite'); say(app, `選好${n}了，請他掃這張`); }, remind: sent('已經傳 LINE 提醒'), later: sent('排好了，1/17 會傳 LINE'), pay: sent('已經傳到（姓名）的 LINE')
  } });
})();
