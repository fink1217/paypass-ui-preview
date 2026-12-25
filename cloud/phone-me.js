/* 手機頁：活動名單、出勤、工班、我的、進出紀錄。骨架在 phone.js 的 HC.ui。 */
(function () {
  'use strict';
  const { hours, page, row, two, quiet, say, roleName, btn, icon, hm, mini, scene } = HC.ui;
  const P = HC.phone;
  const byState = (id, table, extra) => { P[id] = { render: (v) => page(v, (table[v.state] || table[Object.keys(table)[0]])(v)), ...extra }; };
  const line = (name, note, o = {}) => `<${o.go ? `button data-go="${o.go}"` : 'div'} class="item"><span class="who">${name}</span><span class="when">${o.mid || ''}</span><span class="st ${o.todo ? 'todo' : ''}">${note}</span></${o.go ? 'button' : 'div'}>`;

  /* ───── 活動名單：一格就是一個人 ───── */
  const seats = (n, inn, all = 50) => `<div class="seats">${Array.from({ length: all }, (_, i) => `<i class="${i < inn ? 'in' : i < n ? 'on' : ''}"></i>`).join('')}</div>`;
  /** 三個問題看同一張圖：名單、到了、還能邀；圓點的位置都一樣，切換時不會跳 */
  const tabs = (on) => `<div class="seg">${[['list', '名單'], ['arrived', '到了'], ['capacity', '還能邀']].map(([s, t]) => `<button data-go="guests:${s}" class="${s === on ? 'on' : ''}" aria-pressed="${s === on}">${t}</button>`).join('')}</div>`;
  const came = HC.came.slice(-6).reverse().map(HC.hm);
  byState('guests', {
    list: () => ({ tone: 'go', dock: 1, big: '名單上 42 位', lead: '2 位還沒打開通行碼。', art: seats(42, 0), body: tabs('list') + [1, 1, 0, 0, 0, 0].map((n) => line('（姓名）', n ? '還沒打開' : '拿到通行碼', { todo: n })).join('') }),
    capacity: () => ({ tone: 'go', dock: 1, big: '還能邀 8 位', lead: '名單 42 位，最多 50 位。', art: seats(42, 0), body: tabs('capacity'), foot: btn('請管理員加人', { act: 'more', icon: 'user-plus' }) }),
    arrived: () => ({ tone: 'go', dock: 1, big: '到了 31 位', lead: '還有 11 位沒到。', art: seats(42, 31), body: tabs('arrived') + came.map((t) => line('（姓名）', t)).join('') }),
    full: () => ({ tone: 'hold', name: '名單', back: 'guests:list', big: '50 位<br>都滿了', lead: '再來的人刷碼會進不去，要先加名額。', art: seats(50, 46), foot: btn('請管理員加名額', { act: 'more', icon: 'user-plus' }) + quiet('看誰到了', { go: 'guests:arrived' }) })
  }, { act: { more: (app) => say(app, '已經傳給管理員') } });

  /* ───── 我的出勤（工地）：第一筆進、最後一筆出 ───── */
  const day = (d, a, b, note, go) => `<${go ? `button data-go="${go}"` : 'div'} class="dayrow"><span>${d}</span>${mini({ lo: 390, hi: 1110, spans: b ? [[a, b]] : [[a, a + 60, 'past']], marks: b ? [] : [[a + 60, 'no']] })}<em class="${b ? '' : 'todo'}">${note}</em></${go ? 'button' : 'div'}>`;
  byState('attendance', {
    today: (v) => ({ tone: 'go', dock: 1, eye: '今天', big: '<b class="num">07:52</b><small>到工地</small>', size: 'clock', lead: '到現在 7 小時 53 分。出門刷碼就會記下離場。', band: { lo: 390, hi: 1110, nums: hours(7, 18, 2), now: v.now, spans: [[472, v.now]], fine: 48, major: 8, clear: 7 }, body: row('07:52 進', '01（門名）') + row('12:05 出，12:58 進', '02（門名）'), foot: quiet('看過去的紀錄', { go: 'attendance:history' }) }),
    history: (v) => ({ tone: 'info', name: '我的出勤', back: 'attendance:today', big: '這週<br>來了 5 天', body: day('五', 472, 945, '還在場') + day('四', 470, 0, '少了離場', 'attendance:missing') + day('三', 482, 1025, '17:05') + day('二', 475, 1030, '17:10') + day('一', 468, 1022, '17:02') }),
    missing: (v) => ({ tone: 'hold', name: '我的出勤', back: 'attendance:history', eye: '昨天 12/24（四）', big: '少了<br>離場時間', lead: '那天出門沒有刷到。要請工班主管核對後補上。', band: { lo: 390, hi: 1110, nums: hours(7, 18, 2), spans: [[470, 545], [545, 1080, 'other', '不確定']], marks: [[470, '']], fine: 48, major: 8 }, foot: btn('請工班主管補上', { act: 'fix', icon: 'paper-plane-tilt' }) + quiet('看其他天', { go: 'attendance:history' }) })
  }, { act: { fix: (app) => say(app, '已經傳給工班主管') } });

  /* ───── 我的工班（主管）：戴手套也按得到 ───── */
  const crew = [['木工', '07:32'], ['水電', '07:48'], ['木工', '08:10'], ['油漆', '08:36'], ['水電', '']];
  byState('crew', {
    today: (v) => ({ tone: 'go', dock: 1, right: `<button class="headlink" data-go="crew:members">全部師傅${icon('caret-right', 'bold')}</button>`, big: '到了 4 位<br>還差 1 位', band: { lo: 420, hi: 1080, nums: hours(8, 18, 2), now: v.now, spans: [[452, v.now]], marks: crew.filter((c) => c[1]).map((c) => [HC.min(c[1]), 'tick']), fine: 44, major: 8, clear: 7 }, body: crew.slice().reverse().map(([t, at]) => line('（姓名）', at || '還沒到', { mid: t, todo: !at, go: at ? '' : 'crew:absent' })).join(''), foot: btn('發一張臨時碼', { go: 'temp:new', icon: 'plus' }) }),
    absent: (v) => ({ tone: 'hold', name: '我的工班', back: 'crew:today', big: v.vars.exited ? '（姓名）<br>缺進場紀錄' : '（姓名）<br>還沒到', lead: v.vars.exited ? `${v.vars.exited} 有出場` : '水電，今天沒有進場紀錄。', band: { lo: 420, hi: 1080, nums: hours(8, 18, 2), now: v.now, spans: [[420, 1080, 'other']], fine: 44, major: 8, clear: 7 }, foot: btn('打電話給他', { act: 'call', icon: 'phone' }) + two('找人代班，發臨時碼', { go: 'temp:new', icon: 'plus' }) }),
    members: (v) => ({ tone: 'info', name: '我的工班', back: 'crew:today', big: '5 位師傅', body: crew.map(([t], i) => line('（姓名）', i === 3 ? '停用' : '可以進場', { mid: t, todo: i === 3, go: i === 3 ? 'crew:paused' : '' })).join(''), foot: btn('邀請師傅加入', { go: 'crew:invite', icon: 'user-plus' }) }),
    invite: (v) => ({ tone: 'info', name: '邀請師傅', back: 'crew:members', big: '給師傅掃，<br>或傳連結', size: 'm', art: `<div class="qrbox">${HT.qrSVG('HUTONG-DEMO-CREW', { fg: '#111' })}</div>`, lead: '他加入後，你會在名單上看到。', foot: btn('用 LINE 傳連結', { act: 'send', icon: 'paper-plane-tilt' }) }),
    paused: (v) => ({ tone: 'end', name: '我的工班', back: 'crew:members', big: '（姓名）<br>已經停用', lead: '他不能再進場。人還在工地裡，照常能出去。', art: scene(v.ctxId), foot: btn('讓他恢復進場', { act: 'back', icon: 'check' }) })
  }, { act: { call: (app) => say(app, '示範：會打給（電話）'), send: (app) => say(app, '已經傳給師傅'), back: (app) => { app.go('crew', 'members'); say(app, '（姓名）可以進場了'); } } });

  /* ───── 我的 ───── */
  const how = [['qr-code', '進門', '通行碼對準門機下方的藍圈'], ['scan-smiley', '有登記臉部', '看著門機上方的鏡頭就好'], ['door-open', '出門', '按門內按鈕，或刷同一張碼。沒有碼也能出去']];
  const other = { home: ['office', 'gym'], office: ['home', 'cowork'], hotel: ['home', 'office'], dorm: ['gym', 'home'], cowork: ['home', 'gym'], gym: ['home', 'office'], venue: ['home', 'gym'], event: ['home', 'office'], worksite: ['home', 'gym'], other: ['home', 'office'] };
  /** 換到那個地方時的身分 */
  const roleAt = (id) => ({ home: 'resident' })[id] || HT.stories[id].roles[0].id;
  const toggle = (t, d, on) => `<button class="tog ${on ? 'on' : ''}" data-act="flip" role="switch" aria-checked="${on}"><span><b>${t}</b>${d}</span><i></i></button>`;
  byState('me', {
    profile: (v) => ({ tone: 'end', dock: 2, big: '（姓名）', lead: `${v.ctx.name}，${roleName(v)}`, body: row('其他地方的通行碼', '2 張', { go: 'me:places' }) + row('進出紀錄', '看這週', { go: 'records:list' }) + row('刷臉進門', '沒有登記', { go: 'me:face' }) + row('通知', '開著', { go: 'me:notify' }) + row('怎麼用', '三個動作', { act: 'how' }) + row('刪除我的資料', '', { go: 'me:remove' }) }),
    places: (v) => ({ tone: 'info', name: '我的', back: 'me:profile', big: '3 個地方<br>都能進', size: 'm', body: [v.ctxId, ...other[v.ctxId]].map((id, i) => `<button class="spot ${i ? '' : 'on'}" data-act="place" data-id="${id}">${scene(id)}<span><b>${HT.contexts[id].name}</b>${i ? roleName({ ctxId: id, role: roleAt(id) }) : '現在用這張'}</span>${icon(i ? 'arrow-right' : 'check', 'bold')}</button>`).join('') }),
    notify: (v) => ({ tone: 'info', name: '我的', back: 'me:profile', big: '哪些事<br>要通知你？', size: 'm', body: toggle('通行碼快到期', '到期前 10 分鐘', 1) + (/home|dorm|office/.test(v.ctxId) ? toggle('訪客到了', '他進門的時候', 1) : '') + toggle('付款和退款', '有結果的時候', 1) }),
    face: (v) => ({ ...P.face.table.choice(v), back: 'me:profile' }),
    remove: (v) => ({ tone: 'hold', name: '我的', back: 'me:profile', big: '刪除<br>我的資料？', lead: '管理員同意後，通行碼會停用，臉部資料一起刪除。', body: row('要先付清', '沒有欠款') + row('進出紀錄', '依場所規定保存'), foot: btn('送出申請', { go: 'me:pending', icon: 'trash', cls: 'risk' }) + two('先不要', { go: 'me:profile', icon: '' }) }),
    pending: (v) => ({ tone: 'info', name: '我的', back: 'me:profile', big: '等管理員<br>處理', lead: '處理好之前，通行碼照常能用。', body: HC.progress([`${hm(v.now)} 你送出申請`, '管理員核對', '資料刪除，通知你'], 1), foot: two('不刪了，收回申請', { act: 'undo', icon: 'arrow-u-up-left' }) })
  }, { act: {
    how: (app) => app.sheet('怎麼用', `<ol class="how">${how.map(([i, t, d]) => `<li>${icon(i, 'light')}<div><b>${t}</b><p>${d}</p></div></li>`).join('')}</ol>`),
    flip: (app, b) => { const on = b.classList.toggle('on'); b.setAttribute('aria-checked', on); },
    place: (app, b) => { const id = b.dataset.id; app.set({ ctx: id, role: id === app.s.ctx ? app.s.role : roleAt(id), theme: HT.contexts[id].theme, page: 'pass', state: '', vars: id === app.s.ctx ? app.s.vars : {} }); },
    stay: (app) => P.face.act.stay(app),
    undo: (app) => { app.go('me', 'profile'); say(app, '申請已經收回'); }
  } });

  /* ───── 進出紀錄 ───── */
  /** 一天一列。次數從記號數出來，標題的總數也是，才不會各寫各的 */
  const week = [['五', [[505, 'out'], [700, ''], [790, 'out'], [925, '']]], ['四', [[490, 'out'], [1152, 'no'], [1200, '']]], ['三', [[498, 'out'], [1115, '']]], ['二', [[495, 'out'], [1090, ''], [1260, '']]], ['一', [[500, 'out'], [1130, '']]]];
  const times = (marks, k = '') => marks.filter((m) => m[1] === k).length;
  const rec = ([d, marks]) => { const no = times(marks, 'no'); return `<${no ? 'button data-go="records:failed"' : 'div'} class="dayrow"><span>${d}</span>${mini({ lo: 360, hi: 1440, marks })}<em>${times(marks)} 次${no ? `<b class="todo">${no} 次沒進去</b>` : ''}</em></${no ? 'button' : 'div'}>`; };
  byState('records', {
    list: (v) => ({ tone: 'info', name: '進出紀錄', big: `這週<br>進門 ${times(week.flatMap((d) => d[1]))} 次`, body: `<div class="axis mono in">${['06', '12', '18', '24'].map((t, i) => `<span style="left:${(i / 3) * 100}%">${t}</span>`).join('')}</div>` + week.map(rec).join('') + '<p class="legend"><span><b></b>進門</span><span><b class="out"></b>出門</span><span><b class="no"></b>沒進去</span></p>' }),
    empty: (v) => ({ tone: 'end', name: '進出紀錄', big: '還沒有<br>紀錄', lead: '第一次進門後，這裡就會有。', art: scene(v.ctxId), foot: btn('打開通行碼', { go: 'pass:', icon: 'qr-code' }) }),
    failed: (v) => ({ tone: 'hold', name: '進出紀錄', back: 'records:list', eye: '12/24（四）01（門名）', big: '<b class="num">19:12</b><small>沒能進門</small>', size: 'clock', lead: '通行碼 19:00 就過期了。換了新的碼，20:00 進去了。', band: { lo: 1050, hi: 1230, fine: 36, major: 12, nums: hours(18, 20), spans: [[1050, 1140, 'past']], marks: [[1152, 'no'], [1200, '']] }, foot: two('覺得不對，找人看', { go: 'help:sent', icon: 'bell' }) })
  });
})();
