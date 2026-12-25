/*
 * 後台：預約、訂單、活動、工班、工時。
 * 骨架、時刻表、一般表都在 admin.js 的 HC.adm；這裡只有這五頁的示範資料和排法，畫面上的數字盡量由資料算出來，才不會互相矛盾。
 * 示範數字跟手機頁對得起來：場地表、到場時刻讀 base.js，活動的時間讀 kit/stories.js；活動名單 42 位、最多 50 位；A 班 5 位到了 4 位。
 */
(function () {
  'use strict';
  const { table, head, key, evt, views, btn, two, quiet, row, field, icon, hours, hm, say, scene, put, long, hold, codeOf, dayOf, did } = HC.adm;
  const who = '（姓名）', num = (x) => `<span class="num">${x}</span>`, nt = (n) => `NT$ ${n.toLocaleString('en-US')}`;
  const facts = (o) => `<div class="facts">${Object.entries(o).map(([k, x]) => row(k, x)).join('')}</div>`;
  const evts = (list) => `<div class="evts">${list.join('')}</div>`;
  const log = (list) => `<div class="evts plain">${list.map(([t, x]) => `<div class="evt"><time>${t}</time><span>${x}</span></div>`).join('')}</div>`;
  const good = (t, list) => `<div class="good"><h3>${icon('check', 'bold')}${t}</h3>${list.map((x) => `<p>${x}</p>`).join('')}</div>`;
  const bad = (t, list) => `<div class="bad"><h3>${icon('x', 'bold')}${t}</h3>${list.map((x) => `<p>${x}</p>`).join('')}</div>`;
  const todo = (t) => `<b class="todo">${t}</b>`;
  /** 換頁時整組換成新的值；處理過的事（admin.js 的 DONE）自己會跟著走 */
  const jump = (app, to, vars = {}, text = '') => { const [p, s] = to.split(':'); app.closeSheet(); app.go(p, s, { vars }); if (text) say(app, text); };
  /**
   * 時刻表。寫了字的時段如果被「現在」或撞在一起的斜線切到，字就放進沒被切到、最寬的那一段，橘線才不會壓到字；
   * 那一段再放不下，共用的時刻表會自己不寫。
   */
  const board = (o) => HC.adm.board({ ...o, rows: o.rows.map((r) => {
    const spans = r.spans || [], air = (o.hi - o.lo) * 0.005, cuts = [...(o.now == null ? [] : [[o.now, o.now]]), ...spans.filter((s) => s[2] === 'hit')];
    const place = ([a, b, k = '', t, short]) => {
      if (!t || /hit|gap/.test(k) || !cuts.some(([x, y]) => x < b && y > a)) return [[a, b, k, t, short]];
      const parts = cuts.reduce((all, [x, y]) => all.flatMap(([p, q]) => (x < q && y > p ? [[p, x], [y, q]] : [[p, q]])), [[a, b]]).sort((m, n) => n[1] - n[0] - m[1] + m[0]);
      return [[a, b, k], [parts[0][0] + air, parts[0][1] - air, `${k} text`, t, short]];
    };
    return { ...r, spans: spans.flatMap(place) };
  }) });
  const pickone = (app, b) => b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));

  /* ═════ 預約：場地 × 小時。深＝有人訂，淺＝還空著，斜線＝別人的或不開放 ═════ */
  const { clashIn } = HC;
  /** 撞期的後一筆改去哪裡、幾點到幾點：moved＝1 是晚一點來，不然就是換去的場地名 */
  const settled = ({ name, next: [a, b], hit }, moved) => (moved === 1 ? { to: name, at: [a + hit, b + hit] } : { to: moved, at: [a, b] });
  /** 場地表在 base.js，手機讀同一份；撞期改好以後（vars.moved）就照新的畫。座位不逐筆列，換過去也只算進「還有幾個位子」 */
  const before = (v) => {
    const list = HC.places(v.ctxId), c = v.vars.moved && clashIn(list); if (!c) return list;
    const { to, at } = settled(c, v.vars.moved), busy = (p) => [...p[5].filter((b) => b !== c.next), ...(p[0] === to && !p[7] ? [at] : [])].sort((x, y) => x[0] - y[0]);
    return list.map((p) => [...p.slice(0, 5), busy(p), ...p.slice(6)]);
  };
  /** 改過的預約記在 vars.turn，一筆一份 { n 場地, was 原本幾點開始, day 改到第幾天（0＝今天，不寫＝取消了）, a, b }；剛付好的沒有 was。這裡把某一天的時段換成改過的 */
  const turned = (v, n, day, busy) => { const T = (v.vars.turn || []).filter((x) => x.n === n); return !T.length ? busy : [...busy.filter(([a]) => day || !T.some((x) => x.was === a)), ...T.filter((x) => x.day === day).map((x) => [x.a, x.b])].sort((x, y) => x[0] - y[0]); };
  const turn = (app, x) => did(app, { turn: [...(app.s.vars.turn || []), x] });
  const places = (v) => before(v).map((p) => (p[7] ? p : [...p.slice(0, 5), turned(v, p[0], 0, p[5]), ...p.slice(6)]));
  const place = (v, n) => places(v).find((p) => p[0] === n), PRICE = 200;
  const using = (v, p) => p[5].find(([a, b]) => a <= v.now && v.now < b), coming = (v, p) => p[5].find(([a]) => a > v.now);
  /** 改期、暫停、訂單都拿同一個場地來說：接下來那一筆沒有撞期的第一個。座位不逐筆列，用一般的一天（plain）示範 */
  const plain = [[600, 720], [780, 900], [960, 1080], [1110, 1230]];
  const main = (v) => HC.mainPlace(v.ctxId, v.now, places(v)), thing = (v) => main(v)[0];
  const today = (v, n = thing(v)) => (place(v, n)[5].length ? place(v, n)[5] : plain);
  /** 接下來的第一筆；left＝今天還沒結束的 */
  const slot = (v) => (today(v).find(([a]) => a > v.now) || today(v).at(-1)).slice(0, 2), left = (v) => today(v).filter(([, b]) => b > v.now);
  /** 正在看的那一筆 [場地, 起, 迄]：從哪一列點進來就是哪一筆（vars.book），沒有指定就是接下來的第一筆 */
  const picked = (v) => v.vars.book || [thing(v), ...slot(v)], cost = (v, n, min) => (min / 60) * place(v, n)[3];
  const span = ([a, b]) => `${hm(a)}–${hm(b)}`, gaps = HC.gaps;
  const lane = (v, [n, a, b, , , busy, , free]) => ({ lab: n, spans: [
    ...gaps(busy, Math.max(a, v.now), b).map(([x, y]) => [x, y, 'free', free || `空到 ${hm(y)}`]),
    ...busy.map(([x, y, t]) => [x, y, y <= v.now ? 'past' : '', t || who]),
    ...busy.flatMap(([x], i) => (i && x < busy[i - 1][1] ? [[x, busy[i - 1][1], 'hit']] : []))] });
  const dayBoard = (o) => board({ lo: 540, hi: 1320, nums: hours(10, 20, 2), cols: 13, lab: 118, end: 105, cls: 'wide', ...o });
  const bViews = (v) => views(v, [['slots', '今天'], ['spaces', '可以訂的地方'], ['rules', '規則'], ['closed', '暫停預約']]);
  const laneKeys = key(['past', '用完了'], ['busy', '有人訂'], ['free', '還空著'], ['hit', '撞在一起']);

  /** 這個場地今天加接下來五天：日期、星期、訂走的時段 */
  const days = (v) => { const n = picked(v)[0]; return [['25', '五', today(v, n)], ...HC.ahead.map(([d, w, busy], i) => [d, w, turned(v, n, i + 1, busy)])]; };
  /** 改期那天別人訂走的；今天要扣掉他自己這一筆 */
  const taken = (v, i) => days(v)[i][2].filter(([a]) => i || a !== picked(v)[1]);
  const weekBoard = (v, make) => dayBoard({ lab: 90, end: 97, cls: 'wide big', rows: days(v).map(([d, w, busy], i) => ({ lab: d, sub: `週${w}`, ...make(busy, i) })) });
  const others = (busy) => busy.map(([a, b]) => [a, b, 'other']);
  const free = (v, busy, i) => gaps(busy, i ? 540 : v.now, 1320);
  /** 那天最早能連用兩小時的時刻；都沒有就先給 17:00 */
  const twoHours = (v, busy, i) => HC.twoHours(busy, i ? 540 : v.now) || 1020;
  /** 那段時間還空著的別的場地 */
  const spare = (v, n, a, b) => (places(v).find((p) => p[0] !== n && a >= p[1] && b <= p[2] && !p[5].some(([x, y]) => a < y && b > x)) || [])[0];

  /** 退多少看離開始還有幾小時。桌機照真的時間比例畫，手機把三段放一樣寬才讀得到字 */
  const refund = (v, left) => {
    const at = v.mobile ? (h) => (h > 24 ? 1 - (h - 24) / 6 : h > 2 ? 2 - (h - 2) / 22 : 3 - h / 2) : (h) => 28 - h, hi = v.mobile ? 3 : 28;
    return board({ lo: 0, hi, cols: v.mobile ? 3 : 7, lab: 118, end: 0, cls: 'big wide', nums: [[v.mobile ? 0.6 : at(24), '24 小時前'], [at(2), '2 小時前']], now: left == null ? null : at(left), nowText: '現在',
      rows: [{ lab: '退多少', spans: [[0, at(24), '', '全退'], [at(24), at(2), 'half', '退 50%'], [at(2), hi, 'other', '不退']] }] });
  };
  const more = HC.extensions;

  /* ═════ 要退哪一筆、退多少：預約的「取消」和訂單的「退款」三頁讀同一份 ═════ */
  /** 他自己取消的那一筆：明天 10:00，離開始還有 18 小時 */
  const tomorrow = (v) => [thing(v), cost(v, thing(v), 120), '明天 10:00–12:00'], AHEAD = 18.25;
  /** 照規則退多少：24 小時前全退、2 小時前退一半、不到 2 小時原則不退 */
  const rule = (h, paid) => (h >= 24 ? [paid, '全退'] : h >= 2 ? [paid / 2, '退 50%'] : [0, '原則不退']);
  /**
   * 從訂單點進來就退那一筆（bill），從預約點進來就退那一段（book），都沒有就是明天 10:00 那筆。
   * g 買的東西、paid 付了多少、n 退多少、why 為什麼、h 離開始幾小時（沒訂時段、已經開始的沒有這個數字，規則算不出來）
   */
  const claim = (v) => {
    const { bill, book, nocode, whole } = v.vars, own = !book && (bill || 'own') === 'own', g = own ? tomorrow(v) : book ? lot(v, book[0], book.slice(1)) : goods(v)[bill], paid = g[1];
    const h = own ? AHEAD : g[3] && !nocode && g[3][0] > v.now ? (g[3][0] - v.now) / 60 : null, near = h == null ? '' : h < 2 ? '不到 2 小時' : `${Math.floor(h)} 小時`;
    const [n, why] = whole ? [paid, '場地的問題，全退'] : nocode ? [paid, '碼沒有發出去，全退'] : h == null ? [paid, '你決定的，全退'] : [rule(h, paid)[0], h < 2 ? '不到 2 小時，原則不退' : `${near}前取消，${rule(h, paid)[1]}`];
    return { g, paid, n, why, h, near, how: h == null ? '' : rule(h, paid)[1], ...(bill === 'hold' ? CASH : LINE) };
  };

  put('bookings', {
    slots: (v) => { const p = places(v), open = p.filter((x) => !using(v, x)).length, c = clashIn(p), see = (n, [a, b]) => hold({ book: [n, a, b] }); return { tone: 'go', eye: '12 月 25 日　星期五', big: `現在空著<br>${num(open)} 個地方`,
      lead: p.map((x) => (using(v, x) ? `${x[0]}用到 ${hm(using(v, x)[1])}` : coming(v, x) ? `${x[0]} ${hm(coming(v, x)[0])} 有人來` : '')).filter(Boolean).join('，') + '。',
      foot: c ? btn('處理撞期的 1 筆', { go: 'bookings:conflict' }) : '',
      main: bViews(v) + dayBoard({ now: v.now, cls: 'wide big', rows: p.map((x) => ({ ...lane(v, x), end: using(v, x) ? `用到 ${hm(using(v, x)[1])}` : '現在空著', go: c && c.name === x[0] ? 'bookings:conflict' : x[0] !== thing(v) ? 'bookings:spaces' : using(v, x) ? 'bookings:extend' : 'bookings:booked' })) }) + laneKeys
        + head('接下來') + evts(p.flatMap((x) => x[5].filter(([a]) => a > v.now).map((b) => [x[0], b])).sort((a, b) => a[1][0] - b[1][0]).slice(0, 5).map(([n, b]) => (c && c.next === b ? evt(hm(b[0]), who, `${n}，跟前一筆撞了 ${c.hit} 分鐘`, 'bookings:conflict', 1) : evt(hm(b[0]), who, `${n}，到 ${hm(b[1])}`, 'bookings:booked', 0, see(n, b))))) }; },
    spaces: (v) => { const p = places(v); return { tone: 'go', big: `${num(p.length)} 個地方<br>可以訂`, lead: '每個地方各有自己的開放時間和價錢。', foot: btn('加一個地方', { act: 'add', icon: 'plus' }),
      main: bViews(v) + `<div class="spots">${p.map((x) => `<button data-go="bookings:slots">${scene(x[6])}<b>${x[0]}</b><span>${x[4]} 人</span></button>`).join('')}</div>` + head('開放時間和價錢')
        + dayBoard({ lo: 480, hi: 1380, nums: hours(9, 22, 3), cols: 15, end: 123, rows: p.map((x) => ({ lab: x[0], spans: [[x[1], x[2], '', `${hm(x[1])}–${hm(x[2])}`]], end: `${nt(x[3])}／時` })) }) }; },
    rules: (v) => ({ tone: 'info', big: `早 ${num(10)} 分鐘<br>能進場`, size: 'm', lead: '結束時間不變。用超過了另外算錢，出門不會被擋。', foot: btn('存起來', { act: 'save', icon: 'check' }),
      main: bViews(v) + board({ lo: 930, hi: 1110, nums: hours(16, 18), cols: 6, end: 0, cls: 'wide', rows: [{ lab: '他訂的', spans: [[960, 1080, '', '16:00–18:00']] }, { lab: '能進場', spans: [[950, 960, 'plus'], [960, 1080, '', '15:50–18:00']] }] })
        + head('取消退多少') + refund(v) + head('其他')
        + `<div class="facts">${[['一次最少', HC.pick('least', { a: '30 分鐘', b: '1 小時', c: '2 小時' }, 'b', '一次最少訂多久')], ['付款前', HC.pick('keep', { a: '名額留 15 分鐘', b: '名額留 30 分鐘' }, 'a', '名額留多久')], ['包場時', '布置到撤場，小空間也不能訂']].map(([k, x]) => row(k, x)).join('')}</div>` }),
    booked: (v) => { const [n, a, b] = picked(v), same = { attr: hold({ book: [n, a, b] }) }, t = paidAt(v, n, a); return { tone: 'go', back: ['今天的預約', 'bookings:slots'], eye: `${who}，今天${n}`, big: `${num(hm(a))}<br>到 ${hm(b)}`, lead: '錢收到了，通行碼也傳給他了。', foot: `<div class="pair">${two('改期', { go: 'bookings:change', icon: 'calendar-blank', ...same })}${two('取消', { go: 'bookings:cancel', icon: 'x', ...same })}</div>`,
      main: head(`今天的${n}`) + dayBoard({ now: v.now, end: 0, cls: 'wide big', rows: [{ lab: '這一筆', spans: [[a, b, '', who]] }, { lab: '其他人', spans: taken(v, 0).map(([x, y]) => [x, y, y <= v.now ? 'past' : 'other']) }] })
        + `<div class="cols"><div>${head('走到哪一步') + log([[t, '他用 LINE Pay 付款'], [t, `收到 ${nt(cost(v, n, b - a))}`], [t, '通行碼傳到他的 LINE'], [hm(a - 10), '起就能進場']])}</div><div>${head('這一筆', ['看訂單', 'orders:list']) + facts({ 在哪裡: n, 時間: `今天 ${span([a, b])}`, 金額: nt(cost(v, n, b - a)), 電話: '（電話）' })}</div></div>` }; },
    full: (v) => ({ tone: 'hold', back: ['今天的預約', 'bookings:slots'], eye: `今天，${thing(v)}`, big: '今天<br>都滿了', lead: `要連用 2 小時，最快是明天 ${hm(twoHours(v, HC.ahead[0][2], 1))}。`, foot: btn('改訂明天', { go: 'bookings:change', icon: 'calendar-plus' }) + two('看其他地方', { go: 'bookings:slots', icon: 'squares-four' }),
      main: head('接下來六天哪裡有空') + weekBoard(v, (busy, i) => (i ? { spans: [...others(busy), ...free(v, busy, i).map(([a, b]) => [a, b, 'free', `${hm(a)} 起`])], go: 'bookings:change' } : { spans: [[540, 1320, 'other', '滿了']], cls: 'bad' })) + key(['free', '還空著'], ['other', '別人訂了']) }),
    conflict: (v) => {
      const c = clashIn(HC.places(v.ctxId)), [a, b, t] = c.one, [x, y] = c.next, d = c.hit, to = [x + d, y + d], other = spare(v, c.name, x, y), now = settled(c, v.vars.moved || 1);
      const lo = Math.floor(a / 60) * 60 - 30, hi = Math.min(1350, Math.ceil(to[1] / 60) * 60 + 30), wide = { lo, hi, nums: hours(Math.ceil(lo / 60), Math.floor(hi / 60)), cols: (hi - lo) / 30, end: 0, now: v.now > lo && v.now < hi ? v.now : null }, back = ['今天的預約', 'bookings:slots'], first = (hit) => ({ lab: '前一筆', sub: t || who, spans: [[a, b, '', span([a, b])], ...hit] });
      if (v.vars.moved) return { tone: 'go', back, eye: `今天，${c.name}`, big: '改好了，<br>沒有撞期', size: 'm', lead: `後一筆${now.to === c.name ? '改到' : `換到${now.to}`} ${span(now.at)}。他的通行碼也換好了。`, foot: two('看今天的預約', { go: 'bookings:slots', icon: 'calendar-check' }), main: head('改好以後') + board({ ...wide, cls: 'wide tall', rows: [first([]), { lab: '後一筆', sub: now.to === c.name ? who : now.to, spans: [[...now.at, 'plus', span(now.at)]] }] }) };
      return { tone: 'hold', back, eye: `今天，${c.name}`, big: `兩筆撞了<br>${num(d)} 分鐘`, lead: `前一筆 ${hm(b)} 才結束，後一筆 ${hm(x)} 就要進場。`, foot: btn(`後一筆改到 ${hm(to[0])}`, { act: 'moved', icon: 'check' }) + two('打給後一筆的人', { act: 'call', icon: 'phone' }),
        main: head('撞在哪裡') + board({ ...wide, cls: 'wide tall', rows: [first([[x, b, 'hit', `撞 ${d} 分`]]), { lab: '後一筆', sub: who, spans: [[x, y, '', span([x, y])], [x, b, 'hit']] }] })
          + head('改了會變這樣') + board({ ...wide, now: null, cls: 'wide', rows: [{ lab: `晚 ${d} 分`, sub: '後一筆', spans: [[a, b, 'dim'], [...to, 'plus', span(to)]], act: 'moved' }, ...(other ? [{ lab: '換地方', sub: other, spans: [[x, y, 'plus', span([x, y])]], act: 'moved', attr: `data-to="${other}"` }] : [])] }) };
    },
    extend: (v) => {
      if (v.vars.extended) return { tone: 'go', back: ['今天的預約', 'bookings:slots'], big: `用到 ${v.vars.extended}`, lead: '已付款，同一張碼繼續用。' };
      const { name, a, end, next } = HC.playing(v.ctxId, v.now, places(v)), can = more.filter(([, m]) => !next || end + m <= next[0]), pick = can[v.vars.more ?? 1] || can[0] || more[0], to = end + pick[1], fee = nt(cost(v, name, pick[1])); return { tone: 'info', back: ['今天的預約', 'bookings:slots'], eye: `${who}，正在用${name}`, big: `延到<br>${num(hm(to))}`, lead: `${next ? `下一組人 ${hm(next[0])} 來` : '後面還沒有人訂'}。原來的通行碼會自動延長。`, art: `<div class="picks tri">${can.map((m, k) => `<button data-act="more" data-i="${k}" class="${m === pick ? 'on' : ''}">${m[0]}</button>`).join('')}</div>`, foot: btn(`延長，多收 ${fee}`, { act: 'extended', icon: 'clock' }),
      main: head('延長後') + board({ lo: 810, hi: 1170, nums: hours(14, 19), now: v.now, cols: 12, end: 0, cls: 'wide tall', rows: [{ lab: name, spans: [[Math.max(a, 810), end, '', `用到 ${hm(end)}`], [end, to, 'plus', pick[0]], ...(next ? [[next[0], Math.min(next[1], 1170), 'other', '下一組']] : [])] }] })
        + head('會發生什麼') + facts({ 他的手機: `會看到新的結束時間 ${hm(to)}`, 多收: fee, 怎麼付: '傳到他的 LINE，付完才會延長', 還沒付: `${hm(end)} 照常結束，出門不擋` }) }; },
    change: (v) => { const i = v.vars.day ?? 1, [n, was, end] = picked(v), [date, w] = days(v)[i], busy = taken(v, i), at = twoHours(v, busy, i), to = at + end - was; return { tone: 'info', back: ['這一筆預約', 'bookings:booked'], eye: `${who}，${n}，原本今天 ${hm(was)}`, big: `改到週${w}<br>${date} 日`, size: 'm', art: HC.range({ lo: 540, hi: 1320, a: at, b: to, step: 120, snap: 30, busy, hint: '拖動兩端，斜線是別人訂的' }), foot: btn('改期，通知他', { act: 'changed', icon: 'check' }),
      main: head('選哪一天') + weekBoard(v, (all, k) => ({ spans: [...others(taken(v, k)), ...(k ? [] : [[was, end, '', i || to <= was || at >= end ? '原本' : '']]), ...free(v, all, k).map(([a, b]) => [a, b, 'free']), ...(k === i ? [[at, to, 'plus', '改到這']] : [])], end: k === i ? '<b>選這天</b>' : '', cls: k === i ? 'pick' : '', go: 'bookings:change' })) + key(['free', '還空著'], ['other', '別人訂了'], ['plus', '要改到的時間']) }; },
    cancel: (v) => { const c = claim(v), [n] = c.g; return { tone: 'hold', back: ['這一筆預約', 'bookings:booked'], eye: `${who}，${c.g[2]} ${n}`, big: c.n ? `取消<br>退 ${nt(c.n)}` : '取消<br>不退款', size: 'm', lead: `離開始${c.h < 2 ? '' : '還有 '}${c.near}，照規則${c.how}。`, foot: btn(c.n ? `取消，退 ${nt(c.n)}` : '不退款，還是取消', { ...(c.n ? { go: 'orders:refund' } : { act: 'dropped' }), icon: 'x', cls: 'risk' }) + two('改期就好', { go: 'bookings:change', icon: 'calendar-blank' }),
      main: head('為什麼退這樣', ['看規則', 'bookings:rules']) + refund(v, c.h) + head('取消後') + `<div class="twocol">${bad('馬上停掉', ['他的通行碼', '同行的人手上的碼'])}${good('空出來', [`${c.g[2]} 的${n}`, '別人馬上可以訂'])}</div>` }; },
    closed: (v) => { const p = places(v), l = left(v); return { tone: 'end', eye: '今天 14:00 起', big: `${thing(v)}<br>暫停預約`, lead: `明天 09:00 恢復。已經訂好的 ${l.length} 筆照常能進。`, foot: btn('現在就恢復', { act: 'open', icon: 'check' }) + two(`這 ${l.length} 筆也不能用了`, { act: 'stop2', icon: 'megaphone' }),
      main: bViews(v) + dayBoard({ now: v.now, cls: 'wide big', rows: p.map((x) => (x[0] !== thing(v) ? { ...lane(v, x), end: '照常' } : { lab: x[0], spans: [[840, 1320, 'other'], ...l.map(([a, b]) => [a, b, '', who])], end: todo('暫停中'), cls: 'bad' })) }) + key(['busy', '有人訂，照常能進'], ['free', '還空著'], ['other', '不能再訂']) + head('已經訂好的') + evts(l.map(([a, b]) => evt(hm(a), who, `${thing(v)}，到 ${hm(b)}`, a > v.now ? 'bookings:booked' : 'bookings:extend', 0, hold({ book: [thing(v), a, b] })))) + head('暫停的時候') + facts({ 手機上看到: '暫停預約，明天 09:00 恢復', 誰設定的: `${who}，今天 14:00` }) }; }
  }, {
    mount(el, v, app) {
      const ok = el.querySelector('.foot .primary'), text = ok && ok.innerHTML, day = v.vars.day ?? 1, busy = taken(v, day);
      HC.bindRange(el, (a, b) => {
        const s = el.querySelector('.tb-row.pick .plus'); if (!s) return;
        s.style.left = `${((a - 540) / 780) * 100}%`; s.style.width = `${((b - a) / 780) * 100}%`;
        const clashes = busy.some(([x, y]) => a < y && b > x) || (!day && a < v.now); ok.disabled = clashes; ok.innerHTML = clashes ? '這段有人訂了' : text;
      });
      if (v.state === 'change') el.querySelectorAll('.tb-row').forEach((r, i) => { r.onclick = () => { app.s.vars = { ...app.s.vars, day: i }; }; });
    },
    act: {
      more: (app, b) => { app.s.vars = { ...app.s.vars, more: +b.dataset.i }; app.draw(true); },
      add: (app) => app.sheet('加一個地方', field('名稱', '（場地名稱）') + field('最多幾個人', '12') + field('每小時多少錢', 'NT$ 200') + `<div class="gapy"></div>` + btn('加上去', { act: 'added', icon: 'plus' })),
      stop2: (app) => app.sheet('通知訂好的人', `<h2>場地不能用，<br>要通知 ${left(app.view()).length} 位</h2><p>他們可以自己選改期，或全額退款 ${nt(PRICE * 2)}。這是場地的問題，不會只退一半。</p>` + btn('用 LINE 通知他們', { act: 'told', icon: 'paper-plane-tilt' })),
      added: (app) => { app.closeSheet(); say(app, '加好了，現在就能訂'); }, told: (app) => { app.closeSheet(); say(app, `已經通知 ${left(app.view()).length} 位，等他們選`); },
      save: (app) => say(app, '存好了，下一筆預約開始用'), call: (app) => say(app, '示範：會打給（電話）'),
      moved: (app, b) => jump(app, 'bookings:slots', { moved: b.dataset.to || 1 }, '改好了，他的通行碼也換好了'), dropped: (app) => { const [n, was] = picked(app.view()); turn(app, { n, was }); jump(app, 'bookings:slots', {}, '取消了，這段時間空出來了'); },
      changed: (app) => { const v = app.view(), [n, was] = picked(v), { a, b } = app.el.querySelector('.range').dataset; turn(app, { n, was, day: v.vars.day ?? 1, a: +a, b: +b }); jump(app, 'bookings:slots', {}, '改好了，他的通行碼也換成新的時間'); },
      extended: (app) => jump(app, 'bookings:slots', {}, '付款連結傳給他了，付完就延長'), open: (app) => jump(app, 'bookings:slots', {}, '恢復了，現在就能訂')
    }
  });

  /* ═════ 訂單：每一筆都是「付了 → 收到錢 → 拿到碼」三站，卡在哪一站一眼看到 ═════ */
  /** 今天賣出去的，一筆一份：[名稱, 多少錢, 什麼時候, [能用的起, 迄], 幾點進門用掉的]。訂場地的都是場地表上的一段，會籍沒有時段 */
  const lot = (v, n, [a, b], used) => [n, cost(v, n, b - a), `今天 ${span([a, b])}`, [a, b], used];
  const entry = (at, used) => ['單次入場', 200, '今天 22:00 前，一次', [at, 1320], used];
  /** once 付了錢碼沒發出去｜check 不知道有沒有扣到錢（手機上訂四點到六點的那一位）｜hold 等他付現金｜main 接下來的第一筆｜big、next、dawn 其他付好的 */
  const goods = (now) => {
    const v = { ...now, vars: { ...now.vars, turn: null } };   // 買的當下訂的是哪一段，之後改期、退款都不會變成別段
    const p = main(v), late = (p[5].length && HC.twoHours(p[5], 1080)) || 960, last = (place(v, '活動廳') || p)[5].at(-1) || [960, 1080];
    const rest = /gym|cowork/.test(v.ctxId) ? { once: entry(931), next: entry(890, 893), dawn: entry(580, 583), big: ['會籍一個月', 1200, '到 1/31'] }
      : { once: lot(v, '羽球場', [1200, 1290]), next: lot(v, '羽球場', [1140, 1230]), dawn: lot(v, '羽球場', [600, 720], 595), big: lot(v, '活動廳', last) };
    return { own: tomorrow(v), check: lot(v, HC.openPlace(v.ctxId)[0], [960, 1080]), hold: lot(v, p[0], [late, late + 120]), main: lot(v, p[0], slot(v)), ...rest };
  };
  const stops = ['他付了', '收到錢', '拿到碼'];
  /**
   * 三站路線；rows:[{at:[已經到的站的時刻…], wait 卡住那一段的字, none 不用再往下走時的字, first 第一站還沒到時的字, …board 的列}]
   * 到了的站實心、寫時刻；卡住的那一段是紅虛線，不用再往下走的是灰虛線，字都在線的上方。
   */
  const trip = (rows, o = {}) => board({ lo: 0, hi: 3, nums: (o.stops || stops).map((n, i) => [i + 0.5, n]), cols: 3, lab: 190, end: 105, cls: `trip ${o.cls || ''}`, rows: rows.map(({ at, wait, none, first, ...r }) => ({ ...r,
    spans: [0, 1].map((i) => { const text = at.length === i + 1 ? wait || none || '' : ''; return [i + 0.5, i + 1.5, at.length > i + 1 ? 'thru' : text ? (wait ? 'gap late' : 'gap late ended') : first && !i ? 'later word' : 'later', text]; }),
    marks: [0, 1, 2].map((i) => (at[i] ? [i + 0.5, '', at[i]] : [i + 0.5, 'yet', i || !first ? '' : first])) })) });
  const all3 = (t) => [t, t, t];
  /** 怎麼付的就怎麼退：to 退到哪、next 按了退之後看哪一頁、stops 和 at 三站、end 退好了那句、full 改成全退時說的、wait 等的時候 */
  const LINE = { to: '原來的 LINE Pay', next: 'orders:refund', stops: ['你同意退', '送出去了', '退到他那裡'], at: ['15:45', '15:45', '15:48'], end: '他的 LINE 收到通知了。', full: '改成全退，送給 LINE Pay 了', wait: { 還沒退到: '不會先說退好了' } };
  const CASH = { to: '現金，當面還他', next: 'orders:refunded', stops: ['你同意退', '現金還他', '記進帳裡'], at: all3('15:45'), end: '現金當面還他，記在今天的帳裡。', full: '改成全退，記下來了' };
  /**
   * 每一筆後來怎麼了（vars.bills）：{ s: sent 碼給他了｜going 正在退｜back 退好了, n 退多少, nocode 碼沒發出去過, whole 改成全退 }。
   * 走到「收到了」「正在退」「退好了」，那一筆就是那個樣子；清單、付款卡住那兩頁、求助頁都讀這一份
   */
  const FATE = { paid: 'sent', refund: 'going', refunded: 'back' }, fate = (v, bill) => (v.vars.bills || {})[bill];
  const settle = (v) => {
    const s = FATE[v.state], { book, bills, nocode, whole } = v.vars, { app } = v; if (!s) return v;
    const all = goods(v), bill = book ? Object.keys(all).find((k) => all[k][0] === book[0] && all[k][3] && all[k][3][0] === book[1]) : v.vars.bill || (s === 'sent' ? 'hold' : 'own'), now = fate(v, bill); if (now && (now.s === s || now.s === 'back' || s === 'sent')) return v;
    const g = book ? [book[0], 0, '', book.slice(1)] : all[bill], t = g[3];
    if (bill) did(app, { bills: { ...bills, [bill]: { s, n: s === 'sent' ? 0 : claim(v).n, nocode, whole, at: s === 'back' ? claim(v).at[2] : v.time } } });
    if (t && s === 'going') turn(app, { n: g[0], was: t[0] });
    if (t && s === 'sent' && /check|hold/.test(bill)) turn(app, { n: g[0], day: 0, a: t[0], b: t[1] });
    return { ...v, vars: app.s.vars };
  };
  /** 付好的每一列都帶著自己那一筆：買了什麼（bill）、幾點付（at）、幾點拿到碼（got）；後來補了碼、退了錢，就換成後來的樣子 */
  const sales = (v) => {
    const g = goods(v), done = (at, bill, got = at, by = 'line') => ({ bill, at: [at, at, got], go: 'orders:paid', attr: hold({ bill, by, at, got }) });
    const stuck = { once: { at: ['15:31', '15:31'], wait: '等 14 分', go: 'orders:missing', cls: 'bad' }, check: v.vars.found ? { at: ['15:38', '15:45'], wait: '等你按', go: 'orders:checking', cls: 'bad' } : { at: ['15:38'], wait: '查了 7 分', go: 'orders:checking', cls: 'bad' }, hold: { at: [], first: '等他付現金', go: 'orders:cash' }, own: { at: all3('11:05'), go: 'orders:review', end: '等你退' } };
    const sent = { once: done('15:31', 'once', '15:45'), check: done('15:38', 'check', '15:45'), hold: done('15:45', 'hold', '15:45', '') };
    const row = (x) => { const f = fate(v, x.bill), old = f && f.s === 'sent' ? sent[x.bill] || x : x; if (!f || f.s === 'sent') return old;
      return { ...x, at: f.nocode ? x.at : all3(x.at[0]), wait: '', none: f.nocode ? '不發碼' : '', cls: '', go: f.s === 'back' ? 'orders:refunded' : 'orders:refund', attr: hold({ bill: x.bill, nocode: f.nocode, whole: f.whole }), end: f.s === 'back' ? `<b>${f.n < g[x.bill][1] ? '退了一半' : '已全退'}</b><em>${nt(f.n)}</em>` : '退款中', back: f }; };
    return [{ ...stuck.once, bill: 'once' }, { ...stuck.check, bill: 'check' }, { ...stuck.hold, bill: 'hold' }, done('15:12', 'big'), done('14:50', 'next'), done('13:26', 'main'), { ...stuck.own, bill: 'own' }, done('09:40', 'dawn')].map(row).map((x) => ({ ...x, g: g[x.bill] }));
  };
  /** 這一段是幾點付的：訂單上有就照訂單 */
  const paidAt = (v, n, a) => (sales(v).find((x) => x.at.length > 2 && x.g[0] === n && x.g[3] && x.g[3][0] === a) || { at: ['12:40'] }).at[0];
  /** 這筆錢換到的那張碼：訂場地的早十分鐘能進，單次入場從拿到碼算起，會籍一直有效 */
  const ticket = (v, bill, got) => {
    const [n, , , t, used] = goods(v)[bill], once = n === '單次入場', who = !t || (v.ctxId === 'gym' && !once) ? 'member' : { venue: 'booker', cowork: 'day', gym: 'once' }[v.ctxId] || 'visitor';
    return codeOf(who, !t ? {} : { a: once ? HC.min(got) : t[0] - 10, b: t[1], ...(used ? { s: 'used', at: used } : once ? { note: `${got} 補發的，<br>${hm(t[1])} 前可以進一次。` } : {}) });
  };
  const oViews = (v) => views(v, [['list', '全部'], ['due', '還沒付的'], ['review', '要退款的']]);
  const oneTrip = (o, rest) => trip([{ lab: who, end: '', ...o }], { cls: 'solo1', ...rest });
  const back = ['全部訂單', 'orders:list'];
  /** 這筆錢買到的時段；單次入場沒有訂場地，寫的是他能進到幾點 */
  const spot = (v, g, kind, text) => { const [a, b] = g[3]; return head(/入場/.test(g[0]) ? '他能進的時段' : '他訂的時段') + board({ ...dayOf(a, b), now: v.now, end: 0, cls: 'wide big', rows: [{ lab: g[0], spans: [[a, b, kind, text]] }] }); };
  /** 多用了時間、還沒付的人：場地表上寫了實際離開時刻的那幾筆 */
  const over = (v) => places(v).flatMap(([n, , , , , busy]) => busy.filter((b) => b[3]).map(([a, b, , out]) => ({ n, a, b, out, fee: HC.overFee(out - b) }))).sort((x, y) => x.out - y.out);

  /** 處理好的那一筆：停在結果，走回來不會又叫人補碼、收錢、再退一次 */
  const over1 = (v, bill) => {
    const { s, n, nocode } = fate(v, bill), g = goods(v)[bill], x = sales(v).find((y) => y.bill === bill), full = n === g[1];
    const [big, lead] = { sent: ['碼給他了', '15:45 傳到他的 LINE。同一筆錢只有一張碼能用。'], going: [`正在退<br>${nt(n)}`, nocode ? '退款中，不發碼。' : '等 LINE Pay 回覆退到了沒。'], back: [`${full ? '已全退' : '退了一半'}<br>${nt(n)}`, nocode ? '這筆錢退好了，不發碼。' : '這筆錢退好了，通行碼已經停用。'] }[s];
    return { tone: s === 'going' ? 'info' : 'end', back, eye: `${who}，${g[0]}`, big, size: 'm', lead, foot: two(s === 'sent' ? '看這一筆' : '看退款', { go: x.go, icon: 'arrow-right', attr: x.attr }), main: head('這筆錢走到哪') + trip([{ ...x, lab: who, sub: g[0], end: x.end || nt(g[1]), go: '' }]) + head('這一筆') + facts({ 是什麼: g[0], 時間: g[2], 付了: nt(g[1]), ...(n ? { 退: nt(n) } : {}), 通行碼: s === 'sent' ? '15:45 給他了' : nocode ? '不發碼' : '已經停用' }) };
  };
  const until = (bill, f) => (v) => (fate(v, typeof bill === 'function' ? bill(v) : bill) ? over1(v, typeof bill === 'function' ? bill(v) : bill) : f(v));
  const orders = {
    list: (v) => { const s = sales(v), got = s.filter((x) => x.at.length > 1).reduce((n, x) => n + x.g[1] - (x.back ? x.back.n : 0), 0), miss = !fate(v, 'once'), look = !fate(v, 'check'), k = miss + look; return { tone: k ? 'hold' : 'go', eye: `今天 ${s.length} 筆，收到 ${nt(got)}`, big: k ? `${num(k)} 筆<br>卡住了` : '都處理<br>好了', lead: k ? [miss && '1 筆付了錢還沒拿到碼', look && (v.vars.found ? '1 筆有扣到錢，等你給碼' : '1 筆還不知道有沒有扣款')].filter(Boolean).join('，') + '。' : '付了錢的都拿到碼了。', foot: (miss ? btn('先補那張碼', { go: 'orders:missing' }) : '') + (look ? (miss ? two : btn)('看還在確認的那筆', { go: 'orders:checking', icon: 'magnifying-glass' }) : ''),
      main: oViews(v) + trip(s.map(({ g, back: b, bill, ...x }) => ({ lab: who, sub: g[0], end: nt(g[1]), ...x }))) }; },
    checking: until('check', (v) => { const g = goods(v).check, ok = v.vars.found; return ok
      ? { tone: 'go', back, eye: `${who}，${g[0]}`, big: '有扣到錢<br>名額也在', lead: '金額和時段都對得上，可以把通行碼給他。', foot: btn('給他通行碼', { act: 'take', icon: 'qr-code' }), main: head('這筆錢走到哪') + oneTrip({ at: ['15:38', '15:45'], wait: '等你按' }) + head('對一下') + table(['', '訂單上寫的', 'LINE Pay 查到的'], [{ c: ['金額', nt(g[1]), nt(g[1])] }, { c: ['時間', '15:38', '15:38'] }, { c: ['結果', '—', '<b>有扣款</b>'] }], '118px 1fr 1fr', '63px 1fr 1fr') + spot(v, g, '', '名額還留著') }
      : { tone: 'info', back, eye: `${who}，${g[0]} ${nt(g[1])}`, big: '還不知道<br>有沒有收到', lead: '他 15:38 按了付款，LINE Pay 還沒回覆。先不要請他再付一次。', foot: btn('再查一次', { act: 'look', icon: 'arrows-clockwise' }) + two('告訴他正在查', { act: 'tell', icon: 'chat-circle' }), main: head('這筆錢走到哪') + oneTrip({ at: ['15:38'], wait: '查了 7 分' }) + head('對一下') + table(['', '訂單上寫的', 'LINE Pay 查到的'], [{ c: ['金額', nt(g[1]), '還沒回覆'] }, { c: ['時間', '15:38', '還沒回覆'] }, { c: ['結果', '—', '還沒回覆'] }], '118px 1fr 1fr', '63px 1fr 1fr') + spot(v, g, 'other', '查清楚前先留著') }; }),
    cash: until('hold', (v) => { const g = goods(v).hold; return { tone: 'info', back, eye: `${who}，${g[0]}`, big: `收現金<br>${nt(g[1])}`, size: 'm', lead: '名額留到 16:00。收到錢再按，通行碼會馬上傳給他。', band: { lo: 935, hi: 970, fine: 35, major: 5, nums: [[960, '16:00']], spans: [[945, 960, '', '留給他']], now: v.now, clear: 5 }, foot: btn('錢收到了', { act: 'cashed', icon: 'coins' }) + two('他改用 LINE Pay', { act: 'link', icon: 'device-mobile' }), main: head('這筆錢走到哪') + oneTrip({ at: [], first: '等他付現金' }) + spot(v, g, 'other', '先留著') + head('這一筆') + facts({ 是什麼: g[0], 時間: g[2], 金額: nt(g[1]), 時間過了: '名額放出來，訂單自動取消' }) }; }),
    paid: (v) => { const { by, bill = 'hold', at = '15:31', got = '15:45' } = v.vars, line = by === 'line', g = goods(v)[bill], used = g[4]; return { tone: 'go', back, eye: `${who}，${g[0]}`, big: `收到了<br>${nt(g[1])}`, size: 'm', lead: !line ? '現金，15:45 你收的。通行碼已經傳到他的 LINE。' : used ? `${at} 付的，${hm(used)} 刷碼進門了。` : at === got ? `${at} 付的，通行碼同時傳到他的 LINE。` : '通行碼剛剛傳到他的 LINE。', foot: two('看他的通行碼', { go: `codes:${used ? 'used' : 'active'}`, icon: 'qr-code', attr: ticket(v, bill, got) }) + quiet('要退款', { go: 'orders:review', attr: hold({ bill }) }), main: head('這筆錢走到哪') + oneTrip({ at: line ? [at, at, got] : all3('15:45') }) + (g[3] ? spot(v, g, g[3][1] <= v.now ? 'past' : '', g[2].replace('今天 ', '')) : '') + head('這一筆') + facts({ 是什麼: g[0], 時間: g[2], 怎麼付的: line ? 'LINE Pay' : '現金', 誰收的: line ? 'LINE Pay 自動入帳' : '你，15:45' }) }; },
    missing: until('once', (v) => { const g = goods(v).once; return { tone: 'hold', back, eye: `${who}，${g[0]} ${nt(g[1])}`, big: '錢收到了，<br>碼還沒給', lead: '他 15:31 付的錢，等了 14 分鐘。不用請他再付一次。', foot: btn('補發通行碼', { act: 'issue', icon: 'paper-plane-tilt' }) + two('來不及用了，退款', { go: 'orders:review', icon: 'arrow-u-up-left', attr: hold({ bill: 'once', nocode: 1 }) }), main: head('卡在哪裡') + oneTrip({ at: ['15:31', '15:31'], wait: '等 14 分' }) + head('補發之前') + `<div class="twocol">${good('可以補', ['今天還能進場', '名額還在', '這筆錢沒有發過別張碼'])}<div><h3>補發後</h3><p>碼直接出現在他的手機</p><p>同一筆錢只有一張碼能用</p></div></div>` + head('這一筆') + facts({ 是什麼: g[0], 時間: g[2], 金額: `${nt(g[1])}，LINE Pay`, 電話: '（電話）' }) }; }),
    due: (v) => { const list = over(v); return { tone: 'hold', eye: `${list.length} 位多用了時間`, big: `還沒付<br>${nt(list.reduce((n, x) => n + x.fee, 0))}`, size: 'm', lead: '下次進門前付清就好。今天要出門，照常走。', foot: btn('用 LINE 提醒他們', { act: 'remind', icon: 'bell' }) + quiet('怎麼算的', { act: 'how', icon: 'question' }),
      main: oViews(v) + board({ lo: 570, hi: 990, nums: hours(10, 16), now: v.now, cols: 14, lab: 190, end: 105, cls: 'wide big', rows: list.map(({ n, a, b, out, fee }) => ({ lab: who, sub: n, spans: [[a, b, 'past', span([a, b])], [b, out, 'over']], marks: [[out, 'out']], end: `<b>${nt(fee)}</b><em>多 ${out - b} 分</em>` })) }) + key(['past', '訂的時間'], ['over', '多用的時間'], ['out', '離開']) + head('怎麼算') + facts({ 價錢: `每 30 分鐘 ${nt(100)}`, 他看到的: '多用幾分鐘、要付多少', 金額不對: '他按「找人看」，你會收到' }) }; },
    review: until((v) => (v.vars.book ? '' : v.vars.bill && (fate(v, v.vars.bill) || {}).s === 'sent' ? '' : v.vars.bill || 'own'), (v) => {
      const c = claim(v), { nocode } = v.vars, bill = v.vars.bill === 'own' ? '' : v.vars.bill, [n] = c.g, begins = c.g[2].replace(/–.*$/, ''), unsure = c.h == null && !nocode, go = { go: c.next, icon: 'arrow-u-up-left' };
      const say1 = nocode ? '碼一直沒有發出去，他也還沒進場。' : unsure ? `${c.g[4] ? `他 ${hm(c.g[4])} 進門用掉了` : '這一筆沒有訂時段'}，規則算不出來，由你決定。` : bill ? `離開始${c.h < 2 ? '' : '還有 '}${c.near}，照規則${c.how}。` : `他剛剛取消，離開始還有 ${c.near}，照規則${c.how}。`;
      return { tone: 'hold', ...(bill ? { back: ['這一筆', nocode ? 'orders:missing' : 'orders:paid'] } : {}), eye: `${who}，${nocode ? '今天 15:31 ' : unsure ? '' : `${begins} `}${n}`, big: unsure ? `要不要退<br>${nt(c.n)}` : c.n ? `${c.n < c.paid ? '退一半' : '全退'}<br>${nt(c.n)}` : '照規則<br>不退', size: 'm', lead: say1,
        foot: c.n === c.paid ? btn(`全退 ${nt(c.n)}`, go) + two('先不退', { go: 'orders:list', icon: '' }) : c.n ? btn(`退 ${nt(c.n)}`, go) + two('是場地的問題，全退', { act: 'whole', icon: 'coins' }) : btn('照規則，不退', { act: 'noback', icon: 'check' }) + two('是場地的問題，全退', { act: 'whole', icon: 'coins' }),
        main: oViews(v) + (nocode ? head('這筆錢走到哪') + oneTrip({ at: ['15:31', '15:31'], wait: '碼沒發出去' }) : unsure ? '' : head('照規則退多少', ['看規則', 'bookings:rules']) + refund(v, c.h)) + `<div class="cols"><div>${head('這一筆') + facts({ 是什麼: n, 付了: nt(c.paid), 要退: c.n ? nt(c.n) : '原則不退', ...(c.n ? { 退到: c.to } : {}) })}</div><div>${head('退款後') + facts({ 通行碼: nocode ? '沒有發出去，不用停' : bill ? '馬上停用' : '已經停用', ...(c.h == null ? {} : { 時段: `${begins} 空出來` }), ...c.wait })}</div></div>` };
    }),
    refund: (v) => { const c = claim(v); return { tone: 'info', back, eye: `${who}，${c.g[0]}`, big: `正在退<br>${nt(c.n)}`, size: 'm', lead: '已經送給 LINE Pay。確認退到之前，先不要跟他說退好了。', foot: btn('查退到了沒', { act: 'arrived', icon: 'arrows-clockwise' }) + two('告訴他正在退', { act: 'tell', icon: 'chat-circle' }), main: head('這筆退款走到哪') + oneTrip({ at: c.at.slice(0, 2), wait: '等 LINE Pay' }, { stops: c.stops }) + head('這一筆') + facts({ 付了: nt(c.paid), 退: nt(c.n), 為什麼: c.why, 退到: c.to, 通行碼: v.vars.nocode ? '沒有發出去，不用停' : '已經停用' }) }; },
    refunded: (v) => { const c = claim(v); return { tone: 'end', back, eye: `${who}，${c.g[0]}`, big: `${v.vars.nocode ? '已全退' : '退好了'}<br>${nt(c.n)}`, size: 'm', lead: v.vars.nocode ? `不發碼。${c.end}` : c.end, foot: two('回全部訂單', { go: 'orders:list', icon: 'arrow-right' }), main: head('這筆退款走到哪') + oneTrip({ at: c.at }, { stops: c.stops }) + head('這一筆') + facts({ 付了: nt(c.paid), 退: nt(c.n), 為什麼: c.why, 退到: c.to, 通行碼: v.vars.nocode ? '不發碼' : '已經停用' }) }; }
  };
  put('orders', Object.fromEntries(Object.entries(orders).map(([k, f]) => [k, (v) => f(settle(v))])), { act: {
    look: (app) => { did(app, { found: 1 }); app.draw(true); say(app, 'LINE Pay 回覆了：有扣款'); }, tell: (app) => say(app, 'LINE 告訴他了：正在處理，不用再付一次'),
    take: (app) => jump(app, 'orders:paid', { by: 'line', at: '15:38', bill: 'check' }, '通行碼傳給他了'), cashed: (app) => jump(app, 'orders:paid', {}, '通行碼傳給他了'), issue: (app) => jump(app, 'orders:paid', { by: 'line', bill: 'once' }, '通行碼傳給他了'),
    link: (app) => jump(app, 'orders:list', {}, '付款連結傳給他了，付好就會拿到通行碼'), remind: (app) => say(app, `已經提醒 ${over(app.view()).length} 位`), how: (app) => app.sheet('怎麼算', `<h2>每 30 分鐘<br>${nt(100)}</h2><p>從訂的結束時間算到他離開。不到 30 分鐘算 30 分鐘。</p>` + two('改價錢', { go: 'bookings:spaces', icon: 'pencil-simple' })),
    whole: (app) => { const c = claim(app.view()); jump(app, c.next, { ...app.s.vars, whole: 1 }, c.full); }, arrived: (app) => { app.s.time = LINE.at[2]; jump(app, 'orders:refunded', app.s.vars, 'LINE Pay 說退到了'); }, noback: (app) => jump(app, 'orders:list', {}, '照規則不退，已經告訴他')
  } });

  /* ═════ 包場：布置 → 進場 → 開始 → 結束 → 撤場，一整條帶 ═════ */
  /** 布置、進場、開始、結束、撤完：跟來賓、主辦人、廠商手上那張碼的時段同一份（kit/stories.js） */
  const hand = (id) => HT.stories.event.roles.find((r) => r.id === id).vars, T = { set: HC.min(hand('host').from), open: HC.min(hand('guest').from), start: 960, end: HC.min(hand('guest').until), clear: HC.min(hand('host').until) };
  const LOADED = HC.min(hand('vendor').until), NEXT = HC.places('event')[0][5].find(([a]) => a >= T.clear), STAFF = 8, MAX = 50, LIST = 42, HERE = HC.came.length, last3 = HC.came.slice(-3).reverse().map(hm);
  const phases = (t) => [[t.set, t.open, 'p1', '布置'], [t.open, t.start, 'p2', '進場'], [t.start, t.end, '', '活動'], [t.end, t.clear, 'p1', '撤場']];
  /** 一格就是一個人；groups:[[人數, 說明, 樣式]] */
  const crowd = (groups) => `<div class="crowd">${groups.map(([n, t, k]) => `<div><p><b class="num">${n}</b>${t}</p><div class="${k}">${n ? '<i></i>'.repeat(n) : '<em>沒有名額了</em>'}</div></div>`).join('')}</div>`;
  /** 名單上幾位、到了幾位、還能加幾位；加進來的（added）和刷進來的（came）都算 */
  const roll = (v) => { const add = v.vars.added || 0, here = HERE + (v.vars.came ? 1 : 0); return { add, list: LIST + add, here, late: LIST + add - here, room: MAX - LIST - add }; };
  const eViews = (v) => views(v, [['schedule', '時間'], ['arrived', '誰到了'], ['list', '來賓名單'], ['capacity', '名額'], ['close', '結束後']]);
  const evBoard = (o) => board({ lo: 750, hi: 1140, nums: hours(13, 18), cols: 13, lab: 118, end: 105, cls: 'wide', ...o });
  put('event', {
    schedule: (v) => ({ tone: 'go', eye: '今天，活動廳', big: `正在進場<br>${hm(T.start)} 開始`, size: 'm', lead: `${hm(T.end)} 結束，${hm(T.clear)} 以前撤完場。`, foot: btn('看誰到了', { go: 'event:arrived', icon: 'users-three' }) + two('改時間', { act: 'time', icon: 'clock' }),
      main: eViews(v) + evBoard({ now: v.now, cls: 'wide big', rows: [{ lab: '活動', spans: phases(T), end: '進場中' }, { lab: '主辦人', spans: [[T.set, T.clear, '', span([T.set, T.clear]), `到 ${hm(T.clear)}`]], end: '現在能進' }, { lab: '來賓', spans: [[T.open, T.end, '', span([T.open, T.end]), `到 ${hm(T.end)}`]], end: '現在能進', go: 'event:list' }, { lab: '布置廠商', spans: [[T.set, LOADED, '', span([T.set, LOADED]), hm(T.set)], [T.end, T.clear, '', span([T.end, T.clear]), hm(T.end)]], end: `${hm(T.end)} 再來` }, { lab: '其他人', spans: [[T.set, T.clear, 'other', '不能訂這裡']], end: `${hm(T.clear)} 起` }] })
        + head('這一場') + facts({ 主辦人: '（姓名），（電話）', 名單: `${roll(v).list} 位，最多 ${MAX} 位`, 場地: '活動廳，小空間也一起包下' }) }),
    conflict: (v) => { const x = { lo: 1020, hi: 1290, nums: hours(17, 21), cols: 9, end: 0 }, want = T.clear + 30; return { tone: 'hold', back: ['活動時間', 'event:schedule'], eye: '今天，活動廳', big: '撤場撞到<br>下一筆預約', size: 'm', lead: `主辦人想用到 ${hm(want)}，可是 ${hm(NEXT[0])} 已經有人訂了。`, foot: btn(`照原來的 ${hm(T.clear)} 撤完`, { act: 'keep', icon: 'check' }) + two('問下一筆能不能晚點來', { act: 'ask', icon: 'chat-circle' }),
      main: head('撞在哪裡') + board({ ...x, cls: 'wide tall', rows: [{ lab: '這場活動', spans: [[1020, T.end, '', '活動'], [T.end, T.clear, 'p1', '撤場'], [T.clear, want, 'hit', '撞 30 分']] }, { lab: '下一筆', sub: who, spans: [[NEXT[0], NEXT[1], '', span(NEXT)], [T.clear, want, 'hit']] }] })
        + head('改了會變這樣') + board({ ...x, cls: 'wide', rows: [{ lab: '照原來的', spans: [[T.end, T.clear, 'plus', '撤場'], [NEXT[0], NEXT[1], 'dim']], go: 'event:schedule' }, { lab: '下一筆晚來', spans: [[T.end, want, 'dim'], [NEXT[0] + 30, NEXT[1] + 30, 'plus', span([NEXT[0] + 30, NEXT[1] + 30])]], go: 'bookings:change' }] }) }; },
    capacity: (v) => ({ tone: 'go', eye: '今天，活動廳', big: `最多邀<br>${num(MAX)} 位`, lead: `場地上限 ${MAX + STAFF} 人，扣掉工作人員 ${STAFF} 位。`, foot: btn('登錄來賓', { go: 'event:list', icon: 'user-plus' }) + quiet('工作人員有變', { act: 'staff', icon: 'pencil-simple' }),
      main: eViews(v) + crowd([[STAFF, '工作人員', 'staff'], [roll(v).list, '名單上', 'on'], [roll(v).room, '還能加', 'free']]) + head('上限怎麼來') + facts({ 場地上限: `${MAX + STAFF} 人，要由合格人員確認`, 可以邀的: `${MAX + STAFF} − ${STAFF} = ${MAX} 位` }) }),
    list: (v) => {
      const { add, list, room } = roll(v), { came } = v.vars, codes = (v.vars.sent || []).filter((x) => x.guest), has = '拿到了', pass = codeOf('guest', { a: T.open, b: T.end, doors: ['01'] }), man = (code, here, go, attr) => ({ c: [`<b>${who}</b>`, code, here], go, attr });
      /* 加進來的每一位：剛加的 → 已發碼 → 幾點簽到。form＝正在填下一位 */
      const extra = Array.from({ length: add }, (_, i) => { const c = codes[i], in1 = came && !i; return { ...man(c || in1 ? '已發碼' : '還沒給', in1 ? `${came} 已簽到` : c ? '還沒到' : '剛加的', ...(in1 && !(c && c.free) ? ['codes:used', codeOf('guest', { a: T.open, b: T.end, doors: ['01'], ...c, s: 'used', at: HC.min(came) })] : c || in1 ? ['codes:active', codeOf('guest', { a: T.open, b: T.end, doors: ['01'], ...c })] : ['codes:issue', hold({ guest: 1 })])), cls: 'now' }; }).reverse();
      const form = !add || v.vars.form, all = add <= Math.max(codes.length, came ? 1 : 0), plus = quiet('再加一位', { act: 'again', icon: 'plus' });
      return { tone: form ? 'info' : 'go', eye: `還能加 ${room} 位`, big: `名單上<br>${num(list)} 位`, lead: form ? '名單由管理員登錄，來賓不能再邀別人。' : !all ? '他還沒有通行碼，現在給他。' : came ? `他 ${came} 刷碼進門，簽到了。` : '已發碼，他打開 LINE 就看得到。', art: form && room ? `<div class="form">${field('名字', '（姓名）')}${field('電話', '（電話）')}</div>` : '', foot: form ? (room ? btn('加進名單', { act: 'add', icon: 'user-plus' }) : two('名額滿了，看怎麼辦', { go: 'event:full', icon: 'arrow-right' })) : all ? two('看誰到了', { go: 'event:arrived', icon: 'users-three' }) + plus : btn('給他通行碼', { go: 'codes:issue', icon: 'qr-code', attr: hold({ guest: 1 }) }) + plus,
      main: eViews(v) + table(['名字', '通行碼', '到場'], [...extra, ...last3.map((t) => man(has, t, 'person:doors')), man(has, '還沒到', 'person:doors'), man('傳了，還沒開', todo('還沒到'), 'codes:resend', pass)], '1.2fr 1.4fr 1fr') + head('名額') + crowd([[list, '名單上', 'on'], [room, '還能加', 'free']]) }; },
    arrived: (v) => { const { here, late } = roll(v), { came } = v.vars, marks = came ? [...HC.came, HC.min(came)] : HC.came, last = [...(came ? [came] : []), ...last3]; return { tone: 'go', eye: '今天，活動廳', big: `到了 ${here} 位<br>還差 ${late} 位`, size: 'm', lead: `${hm(T.start)} 開始。每一條線是一個人。`, foot: two('提醒還沒到的人', { act: 'remind', icon: 'bell' }),
      main: eViews(v) + board({ lo: T.open - 5, hi: T.start + 5, nums: [[T.open, hm(T.open)], [T.start, hm(T.start)]], now: v.now, cols: 8, lab: 118, end: 0, cls: 'wide tall', rows: [{ lab: '到場', sub: `${here} 位`, marks: marks.map((m) => [m, 'tick']) }] }) + crowd([[here, '到了', 'in'], [late, '還沒到', 'on']]) + head('剛到的', ['整份名單', 'event:list']) + evts(last.map((t, i) => evt(t, who, `從 ${i < last.length - 1 ? '01' : '02'} 進場`, 'records:entered'))) }; },
    full: (v) => ({ tone: 'hold', back: ['名額', 'event:capacity'], eye: '今天，活動廳', big: `${num(MAX)} 位<br>都滿了`, lead: '原來的名單不變。有人確定不來，才能換人。', foot: btn('告訴主辦人', { act: 'host', icon: 'paper-plane-tilt' }) + two('換掉一位來賓', { go: 'event:list', icon: 'swap' }),
      main: head('名額', ['怎麼算的', 'event:capacity']) + crowd([[46, '到了', 'in'], [4, '還沒到', 'on'], [0, '還能加', 'free']]) + head('還沒到的 4 位') + table(['名字', '通行碼', '電話'], [1, 2, 3, 4].map((i) => ({ c: [`<b>${who}</b>`, i < 4 ? '拿到了' : '傳了，還沒開', '（電話）'] })), '1.2fr 1.4fr 1fr', '1fr 1.4fr 1fr') }),
    close: (v) => { const t = { set: 690, open: 750, start: 780, end: 870, clear: 930 }, x = { lo: 660, hi: 990, nums: hours(12, 16), now: v.now, cols: 11, lab: 118 }; const seen = v.vars.empty; return { tone: seen ? 'end' : 'hold', eye: '上一場，教室，15:30 撤完場', big: seen ? '看過了，<br>場內沒有人' : `${num(3)} 位沒有<br>離開紀錄`, size: 'm', lead: seen ? `${seen} 你確認的。3 位沒有離開紀錄，照實留著。` : '不代表還在裡面。請到場內看過一圈再按。', foot: seen ? two('回活動時間', { go: 'event:schedule', icon: 'arrow-right' }) : btn('看過了，場內沒有人', { act: 'empty', icon: 'check' }) + two('打給這 3 位', { act: 'call', icon: 'phone' }),
      main: eViews(v) + board({ ...x, end: 105, cls: 'wide big', rows: [{ lab: '上一場', spans: phases(t), end: '撤完場了' }, ...[[752, '12:32'], [758, '12:38'], [771, '12:51']].map(([m, s]) => ({ lab: who, sub: '來賓', marks: [[m]], spans: [[m, v.now, 'other', '沒有離開紀錄']], end: `${s} 進場`, go: 'person:records' })), { lab: '其他 33 位', spans: [[750, 922, 'past', '都有離開紀錄']], end: '最後 15:22' }] }) + key(['in', '進場'], ['other', '沒有紀錄'], ['past', '已經離開']) }; }
  }, { mount(el) { const s = el.closest('.hc'); if (s) HC.bindRange(s); }, act: {
    time: (app) => { HC.bindRange(app.sheet('改時間', `<h2>從布置到撤場</h2><p>這段時間活動廳不能訂。</p>` + HC.range({ lo: 720, hi: 1260, a: T.set, b: T.clear + 30, step: 120, snap: 30, busy: [NEXT], hint: '斜線是下一筆預約' }) + btn('改成這樣', { act: 'clash', icon: 'check' }))); },
    clash: (app) => jump(app, 'event:conflict'), keep: (app) => jump(app, 'event:schedule', {}, '照原來的時間，已經告訴主辦人'), ask: (app) => say(app, '已經傳 LINE 問他，等他回覆'),
    staff: (app) => app.sheet('工作人員', field('幾位工作人員', String(STAFF), { hint: '工作人員也算在場地上限裡' }) + '<div class="gapy"></div>' + btn('存起來', { act: 'saved', icon: 'check' })), saved: (app) => { app.closeSheet(); say(app, '存好了，名額重新算過'); },
    add: (app) => jump(app, 'event:list', { added: (app.s.vars.added || 0) + 1 }, '加進名單了'), again: (app) => jump(app, 'event:list', { form: 1 }), remind: (app) => say(app, `已經提醒 ${roll(app.view()).late} 位`), host: (app) => say(app, '已經告訴主辦人：名額滿了，名單不變'),
    empty: (app) => { const { time } = app.s; jump(app, 'event:close', { empty: time }, `記下來了：${time} 你確認場內沒有人`); }, call: (app) => say(app, '示範：會打給（電話）')
  } });

  /* ═════ 工班與工時：同一份資料，工班看「誰到了」，工時看「做了多久」 ═════ */
  /** [工班, 工種, 第一筆進, 中午出, 中午進, 週一到週四各做幾小時（null＝少了紀錄）] */
  const men = [
    ['A', '木工', 452, 722, 777, [9, 9, 11.5, 9]], ['A', '水電', 468, 724, 780, [9, 9, 11, 9]], ['A', '木工', 490, 722, 778, [9, 9, 9, 9]], ['A', '油漆', 516, 0, 0, [8.5, 9, 8.5, 9]], ['A', '水電', 0, 726, 0, [9, 9, 9, 9]],
    ['B', '鋼筋', 460, 723, 775, [9, 9, 9, 10]], ['B', '鋼筋', 461, 723, 776, [9, 9, 9, 9]], ['B', '鋼筋', 472, 725, 778, [9, 9, 9, null]], ['B', '鋼筋', 482, 0, 0, [9, 8.5, 9, 9]],
    ['C', '泥作', 455, 720, 774, [9, 10.5, 9, 9]], ['C', '泥作', 456, 720, 774, [9, 10.5, 9, 9]], ['C', '泥作', 495, 0, 0, [9, 9, 9, 8.5]]
  ];
  const crews = ['A', 'B', 'C'], DAY = 9, SELF = 475;
  /** 今天那一筆補上以後（vars.fixed），每一頁都用補好的時間；最後一格記著是補上的。lack＝還有幾筆少了時間，昨天那筆還在問 */
  const team = (v) => (v.vars.fixed ? men.map((m) => (m[2] ? m : [...m.slice(0, 2), SELF, ...m.slice(3), 1])) : men), lack = (v) => (v.vars.fixed ? 1 : 2);
  const inCrew = (v, c) => team(v).filter((m) => m[0] === c), here = (list) => list.filter((m) => m[2]).length;
  /** 一個人今天的進出：在場的段落是實線，中午出去那段是點線；沒有進場紀錄就不畫線 */
  const stay = (m, now) => (!m[2] ? [] : m[4] ? [[m[2], m[3], 'seg'], [m[3], m[4], 'away'], [m[4], now, 'seg']] : [[m[2], now, 'seg']]);
  const lunch = (m) => [...(m[3] ? [[m[3], 'out']] : []), ...(m[4] ? [[m[4], '']] : [])];
  const siteBoard = (o) => board({ lo: 420, hi: 1080, nums: hours(8, 18, 2), cols: 11, lab: 150, end: 118, cls: 'thin', ...o });
  const cViews = (v) => views(v, [['today', '今天誰到了'], ['list', '全部工班'], ['invite', '邀請連結']]);
  const punchKeys = key(['in', '進場'], ['out', '出場']);
  put('crew', {
    today: (v) => { const all = team(v), came = here(all), lost = all.length - came; return { tone: lost ? 'hold' : 'go', eye: '12 月 25 日　星期五', big: lost ? `到了 ${came} 位<br>還差 ${lost} 位` : `${num(came)} 位<br>都到了`, size: lost ? 'm' : '', lead: lost ? 'A 班水電（姓名）沒有進場紀錄，但是 12:06 有出場。' : `A 班水電（姓名）補上了 ${hm(SELF)} 進場。`, foot: lost ? btn('核對他的時間', { go: 'hours:missing' }) + two('打給 A 班主管', { act: 'call', icon: 'phone' }) : two('看今天的工時', { go: 'hours:today', icon: 'arrow-right' }),
      main: cViews(v) + siteBoard({ now: v.now, rows: crews.flatMap((c) => [{ lab: `${c} 班`, sub: `到 ${here(inCrew(v, c))}／${inCrew(v, c).length}`, cls: 'grp', go: 'crew:members' }, ...inCrew(v, c).map((m) => ({ lab: who, sub: m[1], spans: stay(m, v.now), marks: [...(m[2] ? [[m[2]]] : []), ...lunch(m)], end: m[2] ? `${hm(m[2])} 到` : todo('沒有<wbr>進場紀錄'), cls: m[2] ? '' : 'bad', go: m[2] ? 'person:records' : 'hours:missing' }))]) }) + punchKeys }; },
    list: (v) => ({ tone: 'go', big: `${num(crews.length)} 個工班<br>${men.length} 位師傅`, lead: `今天到了 ${here(team(v))} 位。`, foot: btn('邀請師傅', { go: 'crew:invite', icon: 'user-plus' }) + quiet('加一個工班', { act: 'add', icon: 'plus' }),
      main: cViews(v) + `<div class="squads">${crews.map((c) => `<button data-go="crew:members"><strong>${c} 班</strong><span>主管（姓名）</span><span class="dots">${inCrew(v, c).map((m) => `<i class="${m[2] ? 'in' : ''}"></i>`).join('')}</span><span>到 ${here(inCrew(v, c))}／${inCrew(v, c).length}</span>${icon('arrow-right', 'regular')}</button>`).join('')}</div>` + key(['here', '今天到了'], ['not', '沒有進場紀錄']) + head('這週每天到幾位') + board({ lo: 0, hi: 5, nums: ['一', '二', '三', '四', '今天'].map((t, i) => [i + 0.5, t]), cols: 5, lab: 118, end: 0, cls: 'wide', rows: crews.map((c) => ({ lab: `${c} 班`, marks: [0, 1, 2, 3, 4].flatMap((d) => inCrew(v, c).map((m, i) => [d + 0.5 + (i - (inCrew(v, c).length - 1) / 2) * 0.14, d < 4 || m[2] ? 'man' : 'man off'])) })) }) }),
    members: (v) => ({ tone: 'go', back: ['全部工班', 'crew:list'], eye: '主管（姓名）', big: `A 班<br>${num(inCrew(v, 'A').length)} 位師傅`, lead: '點一個人，可以改能進的門、暫停或換工班。', foot: btn('邀請師傅', { go: 'crew:invite', icon: 'user-plus' }) + `<div class="pair">${two('改名', { act: 'name', icon: 'pencil-simple' })}${two('收起來', { act: 'fold', icon: 'eye-slash' })}</div>`,
      main: head('主管') + table(['名字', '做什麼', '通行碼', '今天'], [{ c: [`<b>${who}</b>`, '工班主管', '可以進場', '<time>07:20</time> 到'], go: 'person:doors' }], '1fr 1fr 1fr 1fr') + head('師傅') + table(['名字', '做什麼', '通行碼', '今天'], inCrew(v, 'A').map((m) => ({ c: [`<b>${who}</b>`, m[1], '可以進場', m[2] ? `<time>${hm(m[2])}</time> 到` : todo('沒有進場紀錄')], go: 'person:doors' })), '1fr 1fr 1fr 1fr') }),
    invite: (v) => ({ tone: 'info', back: ['全部工班', 'crew:list'], big: '給師傅掃，<br>或傳連結', size: 'm', art: `<div class="qrbox">${HT.qrSVG('HUTONG-DEMO-CREW', { fg: '#111' })}</div>`, foot: btn('用 LINE 傳連結', { act: 'sent', icon: 'paper-plane-tilt' }),
      main: head('這條連結給誰用') + `<div class="opts">${[['哪一班', ['A 班', 'B 班', 'C 班']], ['加入後是', ['師傅', '工班主管']], ['幾個人用', ['1 個人', '整班，最多 30 人']], ['幾天有效', ['1 天', '3 天', '7 天']]].map(([t, list]) => `<div><span>${t}</span><div>${list.map((x, i) => `<button data-act="pickone" class="${i ? '' : 'on'}">${x}</button>`).join('')}</div></div>`).join('')}</div>`
        + head('傳出去的連結') + board({ lo: 21, hi: 33, nums: [[23, '12/23'], [27, '12/27'], [31, '12/31']], now: 25.66, nowText: '今天', cols: 12, lab: 150, end: 118, cls: 'wide', rows: [{ lab: 'A 班師傅', spans: [[22, 29, '', '6 位加入']], end: '<button class="stop" data-act="stop">停掉</button>' }, { lab: 'C 班主管', spans: [[23.4, 27, '', '還沒用']], end: '<button class="stop" data-act="stop">停掉</button>' }, { lab: 'B 班師傅', spans: [[21, 24, 'past', '到期']], end: '到期了' }] }) })
  }, { act: {
    pickone, call: (app) => say(app, '示範：會打給（電話）'), sent: (app) => say(app, '示範：會打開 LINE 選人'), stop: (app, b) => { b.closest('.tb-row').querySelectorAll('.tb-track i').forEach((i) => i.classList.add('other')); b.replaceWith('停掉了'); say(app, '停掉了，已經加入的人不受影響'); },
    add: (app) => app.sheet('加一個工班', field('工班名稱', '（工班名稱）') + '<div class="gapy"></div>' + btn('加上去', { act: 'done', icon: 'plus' })), name: (app) => app.sheet('改名', field('工班名稱', 'A 班') + '<div class="gapy"></div>' + btn('存起來', { act: 'done', icon: 'check' })),
    fold: (app) => app.sheet('收起工班', '<h2>A 班收起來？</h2><p>名單和選單不再出現這一班。人員和工時紀錄都留著，之後可以再拿出來。</p>' + btn('收起來', { act: 'done', icon: 'eye-slash' })), done: (app) => { app.closeSheet(); say(app, '好了'); }
  } });

  const hViews = (v) => views(v, [['today', '今天'], ['hours', '工時表'], ['missing', `少了時間 ${lack(v)}`], ['overtime', '加班']]);
  const wk = ['週一', '週二', '週三', '週四'], one = (n) => (Math.round(n * 10) / 10).toString();
  /** 加班：一天超過正常工時的部分 */
  const extra = men.flatMap((m) => m[5].map((h, d) => ({ m, d, h })).filter((x) => x.h > DAY)).sort((a, b) => a.d - b.d);
  const extraSum = extra.reduce((n, x) => n + x.h - DAY, 0);
  const how = `<div class="facts">${row('一天正常', HC.pick('day', { a: '8 小時', b: '9 小時', c: '10 小時' }, 'b', '一天正常幾小時'))}${row('新的一天從', HC.pick('cut', { a: '凌晨 00:00', b: '凌晨 04:00', c: '早上 06:00' }, 'a', '幾點算新的一天'))}</div><p class="gapy">有夜班的話，選下班以後的整點。</p>`;
  const mateIn = men.filter((m) => m[0] === 'A' && m[2]).map((m) => [m[2]]), mateOut = [[1006, 'out'], [1024, 'out'], [1042, 'out']];
  put('hours', {
    today: (v) => { const all = team(v), lost = all.length - here(all), list = [...all].sort((a, b) => (a[2] ? 1 : 0) - (b[2] ? 1 : 0) || a[2] - b[2]); return { tone: lost ? 'hold' : 'go', eye: '12 月 25 日　星期五', big: lost ? `${all.length - lost} 位齊了<br>${lost} 位要補` : `${num(all.length)} 位<br>都齊了`, size: lost ? 'm' : '', lead: '從第一筆進場算到現在，收工出場後才算完。', foot: lost ? btn('補那 1 位的時間', { go: 'hours:missing' }) : two('看工時表', { go: 'hours:hours', icon: 'arrow-right' }),
      main: hViews(v) + siteBoard({ now: v.now, rows: list.map((m) => (m[2] ? { lab: who, sub: `${m[0]} 班${m[1]}`, spans: m[6] ? [[m[2], m[3], 'plus', '補上的'], [m[3], v.now, '']] : [[m[2], v.now, '']], marks: lunch(m), end: long(v.now - m[2]), go: 'person:records' } : { lab: who, sub: `${m[0]} 班${m[1]}`, spans: [[420, m[3], 'other', '沒有進場紀錄']], marks: lunch(m), end: todo('要補'), cls: 'bad', go: 'hours:missing' })) }) + punchKeys }; },
    hours: (v) => { const pickC = v.vars.crew || 'all', list = team(v).filter((m) => pickC === 'all' || m[0] === pickC), so = (m) => (m[2] ? (v.now - m[2]) / 60 : null), sum = (m) => [...m[5], so(m)].reduce((n, h) => n + (h || 0), 0), k = 0.88 / 12; return { tone: 'go', eye: '12/21 週一到現在', big: `這週<br>${num(Math.round(list.reduce((n, m) => n + sum(m), 0)))} 小時`, lead: `有 ${lack(v)} 天少了時間，還沒算進去。`, foot: btn('匯出 12 月的工時表', { act: 'export', icon: 'download-simple' }) + quiet('工時怎麼算', { act: 'how', icon: 'gear-six' }),
      main: hViews(v) + `<header class="mh"><h2>每天幾小時</h2>${HC.pick('crew', { all: '全部工班', A: 'A 班', B: 'B 班', C: 'C 班' }, pickC, '看哪一班')}</header>` + board({ lo: 0, hi: 5, nums: ['一', '二', '三', '四', '今天'].map((t, i) => [i + 0.5, t]), cols: 5, lab: 150, end: 76, cls: 'thin days', rows: list.map((m) => ({ lab: who, sub: `${m[0]} 班${m[1]}`, end: `<b>${one(sum(m))}</b>`, go: [...m[5], so(m)].includes(null) ? 'hours:missing' : 'person:records',
        spans: [...m[5], so(m)].flatMap((h, d) => (h == null ? [[d + 0.06, d + 0.94, 'lost', '缺']] : [[d + 0.06, d + 0.06 + Math.min(h, DAY) * k, d === 4 ? 'run' : '', one(h)], ...(h > DAY ? [[d + 0.06 + DAY * k, d + 0.06 + h * k, 'plus']] : [])])) })) }) + key(['busy', '正常'], ['plus', '加班'], ['run', v.mobile ? '還在算' : '今天還在算'], ['lost', '少了紀錄']) }; },
    missing: (v) => { const now = lack(v) > 1, ask = { act: 'ask', icon: 'chat-circle' }; return { tone: 'hold', eye: now ? '工時表和門的紀錄對過了' : `今天那筆補上了，${hm(SELF)} 進場`, big: now ? `${num(2)} 筆<br>少了時間` : `昨天 ${num(1)} 筆<br>待補`, lead: '只能說沒有紀錄，不代表沒來，也不代表還在裡面。', foot: now ? btn('補今天這筆', { go: 'hours:review', icon: 'pencil-simple' }) + two('請主管確認昨天那筆', ask) : btn('請主管確認昨天那筆', ask),
      main: hViews(v) + (now ? head('今天，A 班水電') + siteBoard({ now: v.now, end: 0, cls: 'wide', rows: [{ lab: who, spans: [[420, 726, 'other', '沒有進場紀錄']], marks: [[726, 'out', '12:06 出場']], cls: 'bad' }, { lab: '同班的人', marks: mateIn }] }) : '') + head('昨天，B 班鋼筋') + siteBoard({ end: 0, cls: 'wide', rows: [{ lab: who, spans: [[470, 1080, 'other', '沒有出場紀錄']], marks: [[470, '']], cls: 'bad' }, { lab: '同班的人', marks: [[460], [461], [482], ...mateOut] }] }) + punchKeys }; },
    review: (v) => ({ tone: 'go', back: ['少了時間的', 'hours:missing'], eye: '今天，A 班水電（姓名）', big: `兩邊都說<br>${num(hm(SELF))}`, lead: '他自己寫的和主管說的一樣，可以補上。', foot: btn(`補上 ${hm(SELF)}`, { act: 'fix', icon: 'check' }) + quiet('時間不對，再問一次', { act: 'ask', icon: 'chat-circle' }),
      main: head('對得上') + board({ lo: 435, hi: 750, nums: hours(8, 12), cols: 21, lab: 118, end: 0, cls: 'wide match', rows: [{ lab: '師傅寫的', marks: [[SELF, '', hm(SELF)]] }, { lab: '主管說的', marks: [[SELF, '', hm(SELF)]] }, { lab: '補上後', spans: [[SELF, 726, 'plus', '4 小時 11 分']], marks: [[726, 'out']] }] })
        + head('昨天那筆還對不上') + board({ lo: 960, hi: 1080, nums: [[990, '16:30'], [1020, '17:00'], [1050, '17:30']], cols: 8, lab: 118, end: 0, cls: 'wide', rows: [{ lab: '師傅寫的', marks: [[1045, 'no', '17:25']] }, { lab: '主管說的', spans: [[1005, 1045, 'gap', '差 40 分']], marks: [[1005, 'no']] }] }) + head('會留下的紀錄') + facts({ 原來: '沒有進場紀錄', 補成: `今天 ${hm(SELF)} 進場`, 誰確認的: '師傅本人、A 班主管', 誰補的: '你，15:45' }) }),
    overtime: (v) => ({ tone: 'go', eye: '12/21 週一到現在', big: `這週加班<br>${num(one(extraSum))} 小時`, lead: `一天超過 ${DAY} 小時才算，含中午休息。`, foot: btn('匯出加班紀錄', { act: 'export', icon: 'download-simple' }) + quiet('改怎麼算', { act: 'how', icon: 'gear-six' }),
      main: hViews(v) + board({ lo: 420, hi: 1170, nums: hours(8, 18, 2), cols: 12.5, lab: 170, end: 118, cls: 'wide', rows: extra.map(({ m, d, h }) => ({ lab: who, sub: `${wk[d]}，${m[1]}`, spans: [[m[2], m[2] + DAY * 60, '', `${DAY} 小時`], [m[2] + DAY * 60, m[2] + h * 60, 'plus', one(h - DAY)]], marks: [], end: `${hm(m[2] + h * 60)} 出場`, go: 'person:records' })) }) + key(['busy', '正常'], ['plus', '加班']) + head('每個人合計') + `<div class="sums">${extra.reduce((all, x) => { const same = all.find((y) => y.m === x.m); if (same) same.n += x.h - DAY; else all.push({ m: x.m, n: x.h - DAY }); return all; }, []).sort((a, b) => b.n - a.n).map(({ m, n }) => `<div><b class="num">${one(n)}</b>${who}<span>${m[0]} 班${m[1]}</span></div>`).join('')}</div>` })
  }, {
    mount(el, v, app) { const s = el.querySelector('[data-pick="crew"]'); if (s) s.onchange = () => { app.s.vars = { ...app.s.vars, crew: s.value }; app.draw(true); }; },
    act: { ask: (app) => say(app, '已經傳 LINE 問工班主管'), fix: (app) => jump(app, 'hours:today', { fixed: 1 }, `補上了，紀錄會寫是你補的`), export: (app) => say(app, '示範：會下載一份表格檔'), how: (app) => app.sheet('工時怎麼算', how + btn('存起來', { act: 'saved', icon: 'check' })), saved: (app) => { app.closeSheet(); say(app, '存好了，工時重新算過'); } }
  });
})();
