/* 手機頁：預約、我的預約、會議室、住宿、會籍、付款。骨架在 phone.js 的 HC.ui。 */
(function () {
  'use strict';
  const { hours, page, row, two, quiet, money, nt, keep, say, helper, call, btn, icon, hm, mini, scene } = HC.ui;
  const P = HC.phone, pick = HC.pick;
  const byState = (id, table, extra) => { P[id] = { render: (v) => page(v, (table[v.state] || table[Object.keys(table)[0]])(v)), ...extra }; };
  const price = 200, cost = (min) => (min / 60) * price; // 示範金額，每小時

  /** 能訂的地方：跟後台讀同一份場地表（base.js） */
  const spots = (v) => HC.places(v.ctxId);
  const spot = (v) => spots(v).find((s) => s[0] === v.vars.spot) || HC.openPlace(v.ctxId), thing = (v) => spot(v)[0];
  /** 這個場地什麼時候有空 */
  const about = (v, [, , shut, , , busy, , left]) => {
    const [a, b] = HC.gaps(busy, v.now, shut)[0] || []; if (left) return left; if (!a) return busy.some((x) => x[2]) ? '今天整天包場' : '今天都訂滿了';
    return a > v.now ? (b < shut ? `${hm(a)}–${hm(b)} 有空` : `${hm(a)} 起有空`) : b < shut ? `${hm(b)} 前有空` : '今天都有空';
  };
  /** 選的那一天已經被訂走的時段 */
  const taken = (v, d = 'a') => ({ b: HC.ahead[0][2], c: HC.ahead[1][2] })[v.vars.day || d] || spot(v)[5];
  const fee = (v, min) => (min / 60) * spot(v)[3];
  /** 這次選的時段；還沒選就給四點以後第一段空著的兩小時 */
  const slot = (v) => { if (v.vars.at) return v.vars.at; const a = HC.twoHours(taken(v), 960) || 960; return [a, a + 120]; };
  const range = (o) => HC.range({ lo: 840, hi: 1320, step: 120, hint: `拖動兩端改時間${(o.busy || []).length ? '，斜線是別人訂的' : ''}`, ...o });
  /** 拖到別人訂走的時段，就擋在這一頁，不讓人走到下一頁才知道 */
  const guard = (el, busy, then) => HC.bindRange(el, (a, b) => { const hit = busy.some(([x, y]) => a < y && b > x), h = el.querySelector('.range .hint'); h.dataset.was = h.dataset.was || h.textContent; h.textContent = hit ? '這段有人訂了，換一段' : h.dataset.was; h.classList.toggle('bad', hit); el.querySelector('.foot .primary').disabled = hit; then && then(a, b); });
  /** 換了日期就換那一天的空檔，不留著前一天拖好的時段 */
  const redate = (el, app) => { const s = el.querySelector('[data-pick="day"]'); if (s) s.onchange = () => { app.s.vars = { ...app.s.vars, day: s.value, at: null }; app.draw(true); }; };
  const days = (v, d) => pick('day', { a: '今天 12/25（五）', b: '明天 12/26（六）', c: '12/27（日）' }, v.vars.day || d || 'a', '日期');
  const dayName = (v) => ({ b: '明天', c: '12/27（日）' })[v.vars.day] || '今天';
  /** 一段時間放在前後各留一點的時間帶裡；不是今天就不畫「現在」 */
  const around = (v, a, b, today) => { const lo = Math.floor((today && v.now > a - 120 ? Math.min(a, v.now) - 30 : a - 30) / 60) * 60, hi = Math.ceil((b + 30) / 60) * 60; return { lo, hi, nums: hours(lo / 60, hi / 60), now: today && v.now > lo ? v.now : null, spans: [[a, b]], fine: (hi - lo) / 5, major: 12 }; };
  const seg = (items, on, act) => `<div class="seg">${items.map((t, i) => `<button data-act="${act}" data-i="${i}" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}">${t}</button>`).join('')}</div>`;
  /** 金額已經在眼前就直接付，不再多一頁選付款方式；要付現金的人按下面那一個 */
  const payFoot = (bill, n, extra) => { const cash = quiet('我要付現金', { ...keep({ bill }), go: 'pay:cash' }); return btn(`用 LINE Pay 付 ${nt(n)}`, { ...keep({ bill, demo: 1 }), go: 'pay:line', icon: 'arrow-up-right' }) + (extra ? `<div class="pair">${cash}${extra}</div>` : cash); };
  /** 付好、訂好以後打開的那一張：帶著新的時間，現在能不能進也照新的時間算 */
  const opened = (v, time = {}) => btn('打開通行碼', { ...keep({ ...time, out: 0, newer: 0 }), go: 'pass:' + HC.card({ ...v, card: '', vars: { ...v.vars, ...time } }), icon: 'qr-code' });
  const setVar = (key) => (app, b) => { app.s.vars = { ...app.s.vars, [key]: +b.dataset.i }; app.draw(true); };

  /* ───── 預約 ───── */
  /** 訂不到的那個場地和最近能訂的兩小時，都從場地表找。word＝找包場的；座位不逐筆列，滿了就給 18:30 */
  const packed = (v, word) => { const p = [...spots(v), ...HC.places('venue')].find((s) => (!word && !s[5].length) || s[5].some(([a, b, t = '']) => a < 1080 && b > 960 && (word ? t === word : !t))), at = p[5].length ? HC.twoHours(p[5], 960, p[2]) : 1110; return { p, at }; };
  const later = ({ p, at }) => (at ? btn(`改訂 ${hm(at)} 到 ${hm(at + 120)}`, { ...keep({ spot: p[0], at: [at, at + 120], day: 'a' }), go: 'reserve:confirm' }) : btn('訂明天', { ...keep({ spot: p[0], day: 'b', at: null }), go: 'reserve:slots', icon: 'calendar-plus' }));
  /** 今天下午這個場地：別人訂走的，和最近能訂的那兩小時 */
  const evening = (v, { p, at }) => { const hi = Math.max(1260, Math.ceil(((at || 0) + 120) / 60) * 60), gone = p[5].length ? p[5].filter(([, b]) => b > 900) : [[930, 1110]]; return { lo: 900, hi, nums: hours(15, hi / 60), now: v.now, spans: [...gone.map(([a, b, t]) => [Math.max(a, 900), Math.min(b, hi), 'other', t || '別人訂了']), ...(at ? [[at, at + 120]] : [])], fine: (hi - 900) / 10, major: 6 }; };
  byState('reserve', {
    choose: (v) => ({ tone: 'info', name: '預約', big: '要訂哪裡？', size: 'm', body: spots(v).map((s) => `<button class="spot" data-act="keep" data-keep='${JSON.stringify({ spot: s[0], at: null, day: HC.twoHours(s[5], 960, s[2]) ? 'a' : 'b' })}' data-go="reserve:slots">${scene(s[6])}<span><b>${s[0]}</b>${about(v, s)}</span>${icon('arrow-right', 'bold')}</button>`).join('') }),
    slots: (v) => { const [a, b] = slot(v); return { tone: 'info', name: '預約' + thing(v), big: '什麼時候用？', size: 'm', art: range({ a, b, busy: taken(v) }), body: `<div class="row"><span>日期</span>${days(v)}</div>` + row('在哪裡', thing(v), { go: 'reserve:choose' }) + `<div class="row"><span>費用</span><span class="rv fee">${money(fee(v, b - a))}</span></div>`, foot: btn('下一步', { ...keep({ moved: 0 }), go: 'reserve:confirm' }) }; },
    confirm: (v) => { const [a, b] = slot(v), d = dayName(v), today = d === '今天', soon = today && a - v.now < 120; return { tone: 'info', name: '核對預約', eye: `${d}，${thing(v)}`, big: `<b class="num">${hm(a)}</b><small>到 ${hm(b)}</small>`, size: 'clock', band: around(v, a, b, today), body: row('最早進場', hm(a - 10)) + row('24 小時前取消', '全退') + row('2 小時前取消', '退一半') + row(`不到 2 小時取消${soon ? '，這次就是' : ''}`, '原則不退', { cls: soon ? 'hot' : '' }), foot: payFoot('reserve', fee(v, b - a)) }; },
    full: (v) => { const x = packed(v); return { tone: 'hold', name: '預約' + x.p[0], big: '今天 16 點<br>滿了', lead: x.at ? `最近能訂的是 ${hm(x.at)}。` : '今天沒有連續兩小時的空檔。', band: evening(v, x), foot: later(x) + two('換一天', { ...keep({ day: 'b', at: null }), go: 'reserve:slots', icon: 'calendar-blank' }) }; },
    conflict: (v) => { const x = packed(v, '包場'); return { tone: 'hold', name: '預約' + x.p[0], big: '這段時間<br>已經包場', lead: `從布置到撤場都不能訂。${x.at ? `${hm(x.at)} 起開放。` : '今天沒有別的空檔。'}`, band: evening(v, x), foot: later(x) + two('換一個場地', { go: 'reserve:choose', icon: 'squares-four' }) }; },
    closed: (v) => ({ tone: 'end', name: '預約', big: '今天<br>暫停預約', lead: '明天 09:00 恢復。已經訂好的不受影響。', art: scene(v.ctxId), foot: btn('訂明天', { ...keep({ day: 'b', at: null }), go: 'reserve:slots', icon: 'calendar-plus' }) + quiet('看我的預約', { go: 'bookings:list' }) })
  }, { mount(el, v, app) { if (v.state !== 'slots') return; redate(el, app); guard(el, taken(v), (a, b) => { el.querySelector('.fee .num').textContent = nt(Math.round(fee(v, b - a))); }); } });

  /* ───── 我的預約 ───── */
  /** 三筆預約：[哪天, 開始, 結束, 離開始還有幾小時] */
  const mine = [['今天', 960, 1080, .25], ['明天 12/26（六）', 600, 720, 18], ['12/28（一）', 1140, 1260, 75]];
  /** 退款規則：24 小時前全退、2–24 小時退一半、不到 2 小時原則不退；at 是「現在」在三段裡的位置 */
  const refund = (h, paid) => (h >= 24 ? { n: paid, how: '全退', at: .16 } : h >= 2 ? { n: paid / 2, how: '退一半', at: 1 + (24 - h) / 22 } : { n: 0, how: '原則不退', at: 2.16 });
  const owed = (v) => v.vars.refund || { n: price, why: '18 小時前取消，退一半' };
  const more = HC.extensions;
  /** 正在用的那一組：自己訂的時段開始了就是自己，還沒開始就說場上那一組，跟後台「延長」是同一組。next＝下一組 */
  const inUse = (v) => { const [a, end] = v.vars.at || [960, 1080]; return a <= v.now && v.now < end ? { name: thing(v), a, end, next: spot(v)[5].find(([x]) => x >= end) } : HC.playing(v.ctxId, v.now); };
  const lasts = (m) => [m >= 60 ? `${Math.floor(m / 60)} 小時` : '', m % 60 ? `${m % 60} 分鐘` : ''].filter(Boolean).join(' ');
  /** 能延多久：不能延到下一組的時間 */
  const longs = (v) => { const { end, next } = inUse(v); return more.filter(([, m]) => !next || end + m <= next[0]); };
  const longer = (v) => longs(v)[v.vars.more ?? 1] || longs(v)[0], ends = (v) => inUse(v).end + longer(v)[1], extra = (v) => (longer(v)[1] / 60) * spots(v).find((s) => s[0] === inUse(v).name)[3];
  const extend = (v, add) => { const { end, next } = inUse(v), lo = end - 60, hi = end + 135; return { lo, hi, fine: 39, major: 12, nums: hours(Math.ceil(lo / 60), Math.floor(hi / 60)), now: v.now, spans: [[lo, end, ''], ...(add ? [[end, end + add, 'plus']] : []), ...(next && next[0] < hi ? [[next[0], hi, 'other']] : [])], clear: 6 }; };
  /** 要改到什麼時候：流程裡的例子是 16:30–18:30；那天那段有人訂，就給最早空著的兩小時。自己原來那一筆不算 */
  const others = (v) => { const [d, a] = mine[v.vars.mine ?? 1], on = v.vars.day || 'b'; return taken(v, 'b').filter(([x]) => !(x === a && d.startsWith({ a: '今天', b: '明天' }[on] || '—'))); };
  const moveTo = (v) => { const busy = others(v), ok = !busy.some(([x, y]) => x < 1110 && y > 990), a = ok ? 990 : HC.twoHours(busy, 960) || 960; return { a, b: a + 120, busy }; };
  /** 多用了時間的那一次：場地表上最後離開的那一位，後台「還沒付的」列的是同一筆 */
  const over = (v) => { const [a, b, , out] = spots(v).flatMap((s) => s[5].filter((x) => x[3])).sort((x, y) => y[3] - x[3])[0]; return { a, b, out, min: out - b, n: HC.overFee(out - b) }; };
  byState('bookings', {
    list: (v) => ({ tone: 'go', dock: 1, eye: `下一個，今天${thing(v)}`, big: '<b class="num">16:00</b><small>還有 15 分鐘</small>', size: 'clock', band: { lo: 900, hi: 1140, nums: hours(15, 19), now: v.now, spans: [[960, 1080]] }, body: `<div class="pair">${two('改期', { ...keep({ mine: 0 }), go: 'bookings:change', icon: 'calendar-blank' })}${two('取消', { ...keep({ mine: 0 }), go: 'bookings:cancel', icon: 'x' })}</div>` + mine.slice(1).map(([d, a, b], i) => `<button class="item" data-act="keep" data-keep='{"mine":${i + 1}}' data-go="bookings:change"><span class="who">${d}</span><span class="when mono">${hm(a)}–${hm(b)}${icon('caret-right', 'bold')}</span></button>`).join(''), foot: quiet('再訂一個', { go: 'reserve:choose' }) }),
    empty: (v) => ({ tone: 'info', name: '我的預約', big: '還沒有<br>預約', art: scene(v.ctxId), foot: btn('去預約', { go: 'reserve:choose', icon: 'calendar-plus' }) }),
    booked: (v) => { const [a, b] = v.vars.at || [960, 1080], d = dayName(v), today = d === '今天'; return { tone: 'go', name: '我的預約', back: 'bookings:list', eye: `${v.vars.moved ? '改好了' : '訂好了'}，${d}${thing(v)}`, big: `<b class="num">${hm(a)}</b><small>到 ${hm(b)}</small>`, size: 'clock', lead: `${hm(a - 10)} 起就能進場。${v.vars.moved ? '通行碼已經換成新的時間。' : ''}`, band: { ...around(v, a, b, today), spans: [[a - 10, b]] }, foot: (today ? opened(v, { from: hm(a - 10), until: hm(b) }) : btn('看全部預約', { go: 'bookings:list', icon: 'calendar-check' })) + quiet('再改一次', { go: 'bookings:change' }) }; },
    active: (v) => { const { name, a, end } = inUse(v); return { tone: 'go', name: '我的預約', eye: `正在用${name}`, big: `<b class="num">${hm(end)}</b><small>前都可以用</small>`, size: 'clock', lead: `還有 ${lasts(end - v.now)}。要先走，直接出門就好。`, band: { lo: a - 60, hi: end + 60, nums: hours(Math.ceil(a / 60), Math.floor(end / 60)), now: v.now, spans: [[a, end]] }, foot: btn('延長時間', { go: 'bookings:extend', icon: 'clock' }) + quiet('打開通行碼', { go: 'pass:ok' }) }; },
    soon: (v) => { const { name, end, next } = inUse(v); return { tone: 'hold', name: '我的預約', eye: `${name}，用到 ${hm(end)}`, big: `<b class="num">${end - v.now}</b><small>分鐘後結束</small>`, size: 'clock', lead: next ? `下一組 ${hm(next[0])} 才來，可以延長。` : '後面還沒有人訂，可以延長。', band: extend(v), foot: btn('延長', { go: 'bookings:extend', icon: 'clock' }) + quiet('不延長，回通行碼', { go: 'pass:soon' }) }; },
    extend: (v) => ({ tone: 'info', name: '延長時間', eye: inUse(v).next ? `${inUse(v).name}，${hm(inUse(v).next[0])} 有下一組人` : `${inUse(v).name}，後面沒有人訂`, big: `<b class="num">${hm(ends(v))}</b><small>才結束</small>`, size: 'clock', band: extend(v, longer(v)[1]), body: seg(longs(v).map((m) => m[0]), longs(v).indexOf(longer(v)), 'more'), foot: payFoot('extend', extra(v)) }),
    /* 不能再延：離下一組只剩一刻鐘，不夠再用半小時；時間照場地表 */
    full: (v) => { const [name, , , , , busy] = [...spots(v).filter((s) => s[0] === inUse(v).name), ...spots(v)].find((s) => s[5].some(([x]) => x > v.now)), end = busy.find(([x]) => x > v.now)[0] - 15, to = end + 15, lo = end - 60, hi = end + 135; return { tone: 'hold', name: '延長時間', eye: `${name}，用到 ${hm(end)}`, big: '後面<br>有人訂了', lead: `下一組 ${hm(to)} 就來，請在 ${hm(end)} 前離場。`, band: { lo, hi, fine: 39, major: 12, nums: hours(Math.ceil(lo / 60), Math.floor(hi / 60)), now: end - 10, spans: [[lo, end], [to, hi, 'other', '下一組']], clear: 6 }, foot: btn('改訂別的時間', { ...keep({ at: null }), go: 'reserve:slots', icon: 'calendar-plus' }) }; },
    change: (v) => { const [d, a, b] = mine[v.vars.mine ?? 1]; return { tone: 'info', name: '改期', eye: `原本 ${d.split(' ')[0]} ${hm(a)}–${hm(b)}`, big: '改到什麼時候？', size: 'm', art: range(moveTo(v)), body: `<div class="row"><span>日期</span>${days(v, 'b')}</div>` + row('費用', '不用補差額'), foot: btn('確定改期', { ...keep({ moved: 1 }), go: 'bookings:booked', icon: 'check' }) + quiet('不去了，取消預約', { go: 'bookings:cancel' }) }; },
    cancel: (v) => { const [d, a, b, h] = mine[v.vars.mine ?? 1], r = refund(h, cost(b - a)), left = h >= 48 ? `${Math.floor(h / 24)} 天` : `${h} 小時`; return { tone: 'hold', name: '取消預約', eye: `${d.split(' ')[0]} ${hm(a)}，${thing(v)}`, big: r.n ? `現在取消<br>退 <span class="num">${nt(r.n)}</span>` : '現在取消<br>不退款', lead: r.n ? `離開始還有 ${left}，${r.how}。` : `離開始不到 2 小時。有特別原因，可以找${helper(v)}。`, band: { lo: 0, hi: 3, fine: 36, major: 12, nums: [[.66, '24 小時前'], [1.7, '2 小時前']], now: r.at, nowText: '現在', clear: 0, spans: [[0, 1, 'zone', '全退'], [1, 2, '', '退一半'], [2, 3, 'other', '不退']] }, foot: btn(r.n ? `取消，退 ${nt(r.n)}` : '不退款，還是取消', { ...keep({ refund: { n: r.n, why: `${left}前取消，${r.how}` } }), go: 'bookings:cancelled', icon: 'x', cls: 'risk' }) + two('改期就好', { go: 'bookings:change', icon: 'calendar-blank' }) }; },
    cancelled: (v) => { const r = owed(v); return { tone: 'end', name: '我的預約', back: 'bookings:list', big: '已經取消', lead: '通行碼同時停用。', body: r.n ? row('退款', nt(r.n), { go: 'pay:refund' }) + row('退到', '原來的 LINE Pay') : row('退款', '不到 2 小時，原則不退'), foot: btn('重新預約', { go: 'reserve:choose', icon: 'calendar-plus' }) }; },
    overtime: (v) => { const o = over(v), lo = o.b - 75, hi = o.out + 15; return { tone: 'hold', name: '我的預約', big: `多用了<br>${o.min} 分鐘`, lead: '費用下次進門前付清就好。現在要出門，直接走。', band: { lo, hi, fine: Math.round((hi - lo) / 5), major: 6, lead: 3, nums: [o.b - 60, o.b - 30, o.b].map((m) => [m, hm(m)]), now: v.now <= hi ? v.now : null, spans: [[lo, o.b, 'past']], gap: [o.b, o.out, '超過'], clear: 12 }, foot: payFoot('overtime', o.n, quiet('金額不對', { go: 'help:sent' })) }; },
    ended: (v) => ({ tone: 'end', name: '我的預約', big: '這次<br>結束了', lead: `${thing(v)}用到 15:30。人還在裡面，也能直接出門。`, band: { lo: 780, hi: 1020, nums: hours(13, 17), now: v.now, spans: [[810, 930, 'past']] }, foot: btn('再訂一次', { ...keep({ at: null }), go: 'reserve:slots', icon: 'calendar-plus' }) }),
    closed: (v) => ({ tone: 'hold', name: '我的預約', eye: '今天 16:00', big: '場地<br>臨時暫停', lead: '不是你的問題。改期或全額退款都可以。', art: scene(v.ctxId), foot: btn('改期', { ...keep({ mine: 0 }), go: 'bookings:change', icon: 'calendar-blank' }) + two(`全額退款 ${nt(price * 2)}`, { ...keep({ refund: { n: price * 2, why: '場地臨時暫停，全退' } }), go: 'pay:refund', icon: 'receipt' }) })
  }, { mount(el, v, app) { if (v.state !== 'change') return; redate(el, app); guard(el, others(v)); }, act: { more: setVar('more') } });

  /* ───── 會議室：三間並排看，空的地方就能訂 ───── */
  /** [名稱, 人數, 已經訂走的, 最近的空檔] */
  const rooms = [['A 會議室', 8, [[540, 660], [840, 930]], 960], ['B 會議室', 4, [[600, 720], [930, 1020]], 1020], ['C 會議室', 12, [[780, 1020]], 1020]];
  const room = (v) => rooms[v.vars.room || 0];
  /** 訂的是幾點：指定過就照指定的，沒有就是那間最近的空檔 */
  const begin = (v) => v.vars.start || room(v)[3];
  const board = (v, on) => `<div class="axis mono">${['09', '12', '15', '18'].map((t, i) => `<span style="left:${(i / 3) * 100}%">${t}</span>`).join('')}</div>` + rooms.map(([n, p, busy, a], i) => `<button class="room ${i === on ? 'on' : ''}" data-act="room" data-i="${i}" aria-pressed="${i === on}"><span><b>${n}</b>${p} 人</span>${mini({ lo: 540, hi: 1080, now: v.now, spans: [...busy.map(([x, y]) => [x, y, 'other']), ...(i === on ? [[a, a + 60, 'pick']] : [])] })}</button>`).join('');
  byState('meeting', {
    slots: (v) => { const [n, , , a] = room(v); return { tone: 'info', dock: 1, eye: '今天最近的空檔', big: `<b class="num">${hm(a)}</b><small>${n}有空</small>`, size: 'clock', body: board(v, v.vars.room || 0), foot: btn(`訂 ${hm(a)} 到 ${hm(a + 60)}`, { ...keep({ start: 0 }), go: 'meeting:booked', icon: 'calendar-check' }) }; },
    booked: (v) => { const [n] = room(v), a = begin(v); return { tone: 'go', name: '會議室', back: 'meeting:slots', eye: `訂好了，${n}`, big: `<b class="num">${hm(a)}</b><small>到 ${hm(a + 60)}</small>`, size: 'clock', band: { ...around(v, a, a + 60, true) }, foot: btn('邀請訪客一起來', { go: 'meeting:invite', icon: 'user-plus' }) + quiet('改時間', { go: 'meeting:slots' }) }; },
    invite: () => ({ tone: 'go', name: '邀請訪客', big: '訪客會收到<br>這張', size: 'm', art: '<div class="peek"><div></div></div>', foot: btn('選 LINE 好友', { act: 'send', icon: 'paper-plane-tilt' }) }),
    full: (v) => ({ tone: 'hold', name: '會議室', back: 'meeting:slots', eye: 'A 會議室', big: '16 點<br>有人訂了', lead: '17:00 起有空。', band: { lo: 900, hi: 1080, fine: 36, major: 12, nums: hours(15, 18), now: v.now, spans: [[960, 1020, 'other', '別人訂了'], [1020, 1080]] }, foot: btn('改訂 17:00', { ...keep({ room: 0, start: 1020 }), go: 'meeting:booked', icon: 'calendar-check' }) + two('看其他會議室', { go: 'meeting:slots', icon: 'squares-four' }) })
  }, { mount(el, v) { const a = begin(v); if (v.state === 'invite') HT.mountPass(el.querySelector('.peek>div'), { theme: v.theme, ctx: v.ctxId, state: 'early', from: hm(a - 10), until: hm(a + 60) }); }, act: { room: setVar('room'), send: (app) => { app.go('meeting', 'booked'); say(app, '已經傳給（姓名）'); } } });

  /* ───── 我的住宿：用「天」的時間帶。0＝12/24 零點，每 1 是一天 ───── */
  const nights = (o) => ({ lo: .55, hi: 3.95, fine: 34, major: 10, nums: [[1, '12/25'], [2, '26'], [3, '27']], now: 1.66, nowText: '今天', ...o });
  const guest = (note, todo) => `<button class="item" data-act="share"><span class="who">（姓名）</span><span class="st ${todo ? 'todo' : ''}">${note}</span></button>`;
  byState('stay', {
    room: () => ({ tone: 'go', dock: 1, eye: '你的房間', big: '（房號）', lead: '12/25 15:00 入住，12/27 11:00 退房。', band: nights({ spans: [[1.62, 3.46]] }), body: row('同行的人', '2 位', { go: 'stay:guests' }) + row('第一次刷碼', '就算入住'), foot: btn('打開房間的通行碼', { go: 'pass:', icon: 'qr-code' }) }),
    guests: () => ({ tone: 'go', name: '同行的人', big: '分開進出，<br>各領一張', size: 'm', lead: '一起走就不用。', body: guest('已經領了') + guest('還沒領，再傳一次', 1), foot: btn('傳給同行的人', { act: 'share', icon: 'paper-plane-tilt' }) }),
    in: () => ({ tone: 'go', dock: 1, eye: '（房號）', big: '還能住<br>2 晚', band: nights({ spans: [[1.62, 3.46]] }), body: row('退房', '12/27 11:00') + row('同行的人', '2 位', { go: 'stay:guests' }), foot: `<div class="pair">${two('再住一晚', { go: 'stay:extend', icon: 'moon' })}${two('退房', { go: 'stay:checkout', icon: 'sign-out' })}</div>` }),
    extend: () => ({ tone: 'info', name: '再住一晚', big: '住到 12/28<br>11:00', lead: '同一間房，通行碼不用換。', band: nights({ lo: 1.3, hi: 4.8, fine: 35, nums: [[2, '26'], [3, '27'], [4, '28']], spans: [[1.62, 3.46], [3.46, 4.46, 'plus']] }), body: row('多一晚', '12/27 到 12/28') + row('房間', '不用換'), foot: payFoot('stay', 2400) }),
    checkout: () => ({ tone: 'hold', name: '退房', big: '現在退房？', lead: '退房後不能再進房間。人還在裡面，隨時都能出來。', band: nights({ spans: [[1.62, 3.46]] }), body: row('房裡的東西', '請先帶走'), foot: btn('退房', { go: 'stay:out', icon: 'sign-out', cls: 'risk' }) + two('先不要', { go: 'stay:in', icon: '' }) }),
    out: () => ({ tone: 'end', name: '我的住宿', eye: '（房號）', big: '已經退房', lead: '今天 10:40 退房，已經通知房務整理。', art: scene('hotel'), foot: two('有東西忘在房裡', { go: 'help:sent', icon: 'bell' }) })
  }, { act: { share: (app) => say(app, '示範：會用 LINE 傳給同行的人') } });

  /* ───── 會籍與票：用「月」的時間帶。1＝12/1，2＝1/1 … ───── */
  const plan = (v) => (v.role === 'holder' ? '月票' : '會籍');
  const months = (o) => ({ lo: 1.45, hi: 4.4, fine: 36, major: 12, nums: [[2, '1 月'], [3, '2 月'], [4, '3 月']], now: 1.8, nowText: '今天', ...o });
  const terms = [['1 個月', 1, 1200], ['3 個月', 3, 3300], ['6 個月', 6, 6000]], packs = [['1 次', 1, 200], ['5 次', 5, 900], ['10 次', 10, 1600]];
  /** 從哪天接著算：[那天, 在時間帶上的位置, 買 1／3／6 個月後到哪天] */
  const bases = { active: ['1/31', 2.98, ['2/28', '4/30', '7/31']], soon: ['12/28', 1.9, ['1/28', '3/28', '6/28']], expired: ['今天', 1.8, ['1/25', '3/25', '6/25']], month: ['1/24', 2.77, ['2/24', '4/24', '7/24']], season: ['3/24', 4.77, ['4/24', '6/24', '9/24']] };
  /** 這次續約的結果：從哪天、到哪天、多少錢 */
  const deal = (v) => { const [from, x, to] = bases[v.vars.base] || bases.active, i = v.vars.term || 0, [name, n, fee] = terms[i]; return { from, x, to: to[i], i, name, n, fee }; };
  const renew = (text, base, term = 0) => btn(text, { ...keep({ base, term }), go: 'membership:renew', icon: 'arrows-clockwise' });
  const holes = (n) => `<div class="holes">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? 'on' : ''}">${i + 1}</i>`).join('')}</div>`;
  const open = row('可以進的時間', '每天 06:00–22:00');
  byState('membership', {
    active: (v) => ({ tone: 'go', dock: 1, eye: plan(v), big: '<b class="num">1/31</b><small>前都能用</small>', size: 'clock', band: months({ spans: [[1.45, 2.98]] }), body: open + row('付款紀錄', '看明細', { ...keep({ bill: 'last' }), go: 'pay:paid' }), foot: renew('續約', 'active') }),
    soon: (v) => ({ tone: 'hold', name: plan(v), eye: '用到 12/28（一）', big: '<b class="num">3</b><small>天後到期</small>', size: 'clock', lead: '現在續約，會從到期那天接著算。', band: months({ spans: [[1.45, 1.9]] }), foot: renew('續約', 'soon') }),
    expired: (v) => ({ tone: 'hold', name: plan(v), big: '昨天<br>到期了', lead: '續約後，原來的通行碼就能繼續用。', band: months({ lo: 1.3, hi: 3.3, fine: 24, nums: [[2, '1 月'], [3, '2 月']], spans: [[1.3, 1.77, 'past']] }), foot: renew('續約', 'expired') + call(v) }),
    renew: (v) => { const d = deal(v), hi = Math.max(8.6, d.x + d.n + .5); return { tone: 'info', name: '續約', eye: '付款後用到', big: `<b class="num">${d.to}</b>`, size: 'clock', lead: d.from === '今天' ? '從今天開始算。' : `從 ${d.from} 接著算，不會少一天。`, band: months({ lo: 1.6, hi, fine: Math.round((hi - 1.6) * 5), major: 5, nums: [[3, '2 月'], [5, '4 月'], [7, '6 月'], [9, '8 月']].filter(([m]) => hi - m > .4), spans: [...(d.from === '今天' ? [] : [[1.6, d.x]]), [d.x, d.x + d.n, 'plus']] }), body: seg(terms.map((x) => x[0]), d.i, 'months'), foot: payFoot('renew', d.fee) }; },
    buy: (v) => { const i = v.vars.pack || 0, t = packs[i]; return { tone: 'info', name: '買次數', big: `進場 ${t[1]} 次`, lead: '進門用掉一次，出門不算。', art: holes(t[1]), body: seg(packs.map((x) => x[0]), i, 'packs'), foot: payFoot('packs', t[2]) }; },
    month: () => ({ tone: 'go', dock: 1, name: '票券', eye: '月票', big: '<b class="num">1/24</b><small>前都能用</small>', size: 'clock', band: months({ spans: [[1.77, 2.77]] }), body: open + row('改買 3 個月', `省 ${nt(terms[0][2] * 3 - terms[1][2])}`, { ...keep({ base: 'month', term: 1 }), go: 'membership:renew' }), foot: renew('續買一個月', 'month') }),
    season: () => ({ tone: 'go', name: '票券', eye: '季票', big: '<b class="num">3/24</b><small>前都能用</small>', size: 'clock', band: months({ lo: 1.6, hi: 5.2, spans: [[1.77, 4.77]] }), body: open, foot: renew('續買一季', 'season', 1) }),
    next: (v) => { const d = deal(v); return { tone: 'go', name: plan(v), back: 'membership:active', eye: '已經續買', big: `<b class="num">${d.to}</b><small>前都能用</small>`, size: 'clock', lead: `${d.from} 用完，自動接著下一張。`, band: months({ spans: [[1.45, d.x], [d.x, d.x + d.n, 'plus']] }), foot: opened(v) }; }
  }, { act: { months: setVar('term'), packs: setVar('pack') } });

  /* ───── 付款：金額就是答案；不確定的時候絕不叫人重付 ───── */
  const sum = (n) => `<small class="cur">NT$</small><b class="num ${n > 999 ? 'k' : ''}">${n.toLocaleString('en-US')}</b>`;
  /** 收現金的人；包場的錢是場地方收，不是主辦人自己 */
  const cashier = (v) => (v.ctxId === 'event' ? '管理員' : helper(v));
  /** 能付的每一種：n 金額、t 這筆是什麼、done 付好後得到什麼、then 付好會自動發生什麼、hold 要先留住的東西、pass 通行碼換成什麼時間、to 今天不用碼時付好後去哪裡、when 以前付的 */
  const code = '通行碼出現在這裡', seen = ['看我的預約', { go: 'bookings:list', icon: 'calendar-check' }];
  const bills = {
    reserve: (v) => { const [a, b] = slot(v), d = dayName(v); return { n: fee(v, b - a), t: `${thing(v)}，${d} ${hm(a)}–${hm(b)}`, done: '通行碼已經準備好。', then: code, hold: '時段', ...(d === '今天' ? { pass: { from: hm(a - 10), until: hm(b) } } : { to: seen }) }; },
    extend: (v) => ({ n: extra(v), t: `延長 ${longer(v)[0]}`, done: `可以用到 ${hm(ends(v))}。`, then: '結束時間自動延後', pass: { until: hm(ends(v)) } }),
    overtime: (v) => ({ n: over(v).n, t: `上次多用了 ${over(v).min} 分鐘`, done: '付清了，下次直接進門。', then: '這筆費用付清', to: seen }),
    stay: () => ({ n: 2400, t: '再住一晚，到 12/28', done: '可以住到 12/28 11:00。', then: '退房時間自動改好' }),
    renew: (v) => { const d = deal(v); return { n: d.fee, t: `${plan(v)}，${d.name}`, done: `可以用到 ${d.to}，原來的通行碼不用換。`, then: '期限自動延長' }; },
    last: (v) => ({ n: 1200, t: `${plan(v)}，1 個月`, done: '用到 1/31。', when: '12/1 10:20' }),
    packs: (v) => { const p = packs[v.vars.pack || 0]; return { n: p[2], t: p[1] > 1 ? `進場 ${p[1]} 次` : '單次入場', done: '通行碼已經準備好。', then: code }; },
    deposit: () => ({ n: 5000, t: '包場訂金，1/16（六）', done: '這一天留給你了。', then: '這一天留給你', hold: '日期', to: ['看活動名單', { go: 'guests:list', icon: 'users-three' }] })
  };
  /** 沒有從哪一頁帶過來時，看場所和身分猜最可能的那一筆 */
  const usual = (v) => ({ hotel: 'stay', event: 'deposit', gym: v.role === 'once' ? 'packs' : 'renew', other: 'renew', cowork: v.role === 'member' ? 'renew' : 'reserve' })[v.ctxId] || 'reserve';
  const bill = (v) => bills[v.vars.bill || usual(v)](v);
  const seat = { lo: 935, hi: 970, fine: 35, major: 5, nums: [[960, '16:00']], clear: 5 };
  /** 幫他留到什麼時候；沒有東西要留就不畫 */
  const holding = (v) => (bill(v).hold ? { ...seat, now: v.now, spans: [[945, 960, '', `${bill(v).hold}留給你`]] } : null);
  byState('pay', {
    choose: (v) => { const b = bill(v), i = v.vars.way || 0; return { tone: 'info', name: '付款', eye: b.t, big: sum(b.n), size: 'sum', body: [['LINE Pay', 'device-mobile', '付完自動回到這裡'], ['付現金', 'coins', b.hold ? `${b.hold}先留 15 分鐘` : `直接交給${cashier(v)}`]].map(([n, ic, t], k) => `<button class="way ${k === i ? 'on' : ''}" data-act="way" data-i="${k}" aria-pressed="${k === i}">${icon(ic, 'light')}<span><b>${n}</b>${t}</span><u>${k === i ? icon('check', 'bold') : ''}</u></button>`).join(''), foot: btn(i ? '我去付現金' : '用 LINE Pay 付款', { act: 'payGo', icon: i ? 'arrow-right' : 'arrow-up-right' }) }; },
    line: (v) => ({ tone: 'info', name: 'LINE Pay', eye: bill(v).t, big: '正在打開<br>LINE Pay', lead: '付完會自動回到這裡，不用再按。', art: `<p class="sumline num ${bill(v).n > 999 ? 'k' : ''}">${nt(bill(v).n)}</p>`, foot: btn('沒有打開？再開一次', { go: 'pay:checking', icon: 'arrow-up-right' }) + quiet('改付現金', { ...keep({ demo: 0 }), go: 'pay:cash' }) }),
    cash: (v) => ({ tone: 'info', name: '付現金', eye: bill(v).t, big: `${cashier(v) === '櫃台' ? '到櫃台付' : `交給${cashier(v)}`}<br><span class="num">${nt(bill(v).n)}</span>`, lead: `${bill(v).hold ? `${bill(v).hold}留到 16:00。` : ''}${cashier(v)}收到錢，這裡就會更新。`, band: holding(v), foot: two('改用 LINE Pay', { ...keep({ demo: 1 }), go: 'pay:line', icon: 'device-mobile' }) }),
    checking: (v) => ({ tone: 'info', name: '付款', back: false, big: '正在確認<br>付款', lead: '先不要再付一次。有結果會通知你，可以關掉這一頁。', body: HC.progress([`${hm(v.now - 1)} 你在 LINE Pay 按了付款`, '確認有沒有扣款', bill(v).then], 1), foot: two(`請${cashier(v)}查這筆付款`, { go: 'pay:review', icon: 'magnifying-glass' }) }),
    paid: (v) => { const b = bill(v); return { tone: 'go', name: b.when ? '付款紀錄' : '付款', back: b.when ? 'membership:active' : false, big: '付好了', lead: b.done, body: row('這筆是', b.t.split('，')[0]) + row('金額', nt(b.n)) + row('付款方式', 'LINE Pay') + row('時間', b.when || `今天 ${hm(v.now)}`), foot: b.when ? quiet('看會籍', { go: 'membership:active' }) : b.to ? btn(...b.to) : opened(v, b.pass) }; },
    failed: (v) => ({ tone: 'hold', name: '付款', back: 'pay:choose', big: '沒有<br>扣到錢', lead: `已經查清楚，可以放心再付一次。${bill(v).hold ? `${bill(v).hold}還幫你留到 16:00。` : ''}`, band: holding(v), foot: btn(`重新付 ${nt(bill(v).n)}`, { ...keep({ demo: 1 }), go: 'pay:line', icon: 'arrows-clockwise' }) + two('改付現金', { go: 'pay:cash', icon: 'coins' }) }),
    review: (v) => ({ tone: 'info', name: '付款', back: false, big: `已經請${cashier(v)}<br>查這筆付款`, size: 'm', lead: `不用再付一次。${bill(v).hold ? `${bill(v).hold}會留到查清楚為止。` : ''}`, body: HC.progress([`${hm(v.now)} 付款資料交給${cashier(v)}`, '核對 LINE Pay 紀錄', `${bill(v).then}，或把錢退給你`], 1), foot: two(`我在門口，通知${cashier(v)}`, { go: 'help:sent', icon: 'bell' }) }),
    refund: (v) => {
      const r = owed(v), back = v.vars.returned;
      if (back) return { tone: 'go', name: '退款', back: 'bookings:list', big: `已退回<br>${nt(back.n)}`, lead: `${back.at} 已退回原來的 LINE Pay。` };
      return { tone: 'info', name: '退款', back: 'bookings:list', big: `正在退<br><span class="num">${nt(r.n)}</span>`,
        lead: r.nocode ? '退款中，不發碼。會退回原來的 LINE Pay。' : '會退回原來的 LINE Pay。',
        body: HC.progress([r.nocode ? '已申請退款' : '預約已經取消', '退款送出，等 LINE Pay 處理', '退好了通知你'], 2),
        foot: quiet('看我的預約', { go: 'bookings:list' }) };
    },
    refunded: (v) => ({ tone: 'go', name: '退款', back: 'bookings:list', big: `退好了<br><span class="num">${nt(owed(v).n)}</span>`, body: row('退到', '原來的 LINE Pay') + row('原因', owed(v).why), foot: quiet('看我的預約', { go: 'bookings:list' }) }),
    due: (v) => ({ tone: 'hold', name: '付款', big: `還有<br><span class="num">${nt(over(v).n)}</span> 沒付`, lead: '下次進門前付清就好。現在要出門，直接走。', body: row('這筆是', bills.overtime(v).t, { go: 'bookings:overtime' }), foot: payFoot('overtime', over(v).n) })
  }, {
    /** 示範時自己往下走：打開 LINE Pay → 正在確認 → 付好了。只有真的按過付款才會動，直接開這一頁不會 */
    mount(el, v, app) { const to = v.vars.demo && v.page === 'pay' && { line: 'checking', checking: 'paid' }[v.state]; if (!to) return null; const t = setTimeout(() => app.go('pay', to), 1700); return () => clearTimeout(t); },
    act: { way: setVar('way'), payGo: (app) => { const cash = app.s.vars.way; app.s.vars = { ...app.s.vars, demo: cash ? 0 : 1 }; app.go('pay', cash ? 'cash' : 'line'); } }
  });
})();
