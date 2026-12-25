/*
 * 後台的系統頁：設定、登入、單一門機、帳單、平台、所有功能、不讓進的人、匯入。
 * 骨架與元件來自 admin.js 的 HC.adm。同一頁上選了什麼，用 again(app, {…}) 記住再重畫；換頁就忘掉。
 */
(function () {
  'use strict';
  const D = HC.adm, { board, table, head, key, views, row, two, quiet, btn, icon, hm, hours, scene, say, field, root, extra } = D;
  const N = 945, C = HT.contexts, list = HT.contextOrder;
  const num = (n) => `<span class="num">${n}</span>`, cash = (n) => 'NT$ ' + n.toLocaleString('en-US');
  /** 桌機的證據在右邊，手機的在下面 */
  const side = (v) => (v.mobile ? '下面' : '右邊');
  const pays = (v) => /cowork|gym|venue|event|other/.test(v.ctxId);

  /** 記住這一頁上的選擇並重畫 */
  const again = (app, o) => { app.keep = { ...app.kept, ...o, at: `${app.s.page}:${app.s.state}` }; app.draw(true); };
  /** 跟 HC.adm.put 一樣，多了 v.m＝這一頁上記住的選擇 */
  const put = (id, states, more) => {
    D.put(id, states, more);
    const draw = HC.admin[id].render;
    HC.admin[id].render = (v) => { const k = v.app.keep; v.app.keep = null; v.app.kept = k && k.at === `${id}:${v.state}` ? k : {}; return draw({ ...v, m: v.app.kept }); };
  };
  /** 時刻表的列改成執行動作：列的 go 寫 '#0'，按下去就是 data-act=名稱、data-i=0 */
  const acts = (html, name) => html.replace(/data-go="#(\d+)"/g, `data-act="${name}" data-i="$1"`);
  const seg = (items, on = 0, act = 'one') => `<div class="seg">${items.map((t, i) => `<button data-act="${act}" data-i="${i}" class="${i === on ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const tog = (title, sub, on, o = {}) => `<button class="tog ${on ? 'on' : ''}" data-act="${o.act || 'flip'}" ${o.attr || ''} aria-pressed="${!!on}"><span><b>${title}</b>${sub}</span>${o.fixed ? `<em>${o.fixed}</em>` : '<i></i>'}</button>`;
  const facts = (o) => `<div class="facts">${Object.entries(o).map(([k, x]) => row(k, x)).join('')}</div>`;
  const pick = (items, on, label) => HC.pick('set', items, on, label);
  /** 每一頁都用得到的小動作 */
  const common = {
    one: (app, b) => b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)),
    flip: (app, b) => { const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); },
    saved: (app) => { app.closeSheet(); say(app, '存好了'); },
    sent: (app) => { app.closeSheet(); say(app, '示範：會送出去'); }
  };
  const onPick = (el, fn) => el.querySelectorAll('.pick select').forEach((s) => s.addEventListener('change', () => fn(s)));

  /* ───── 真的門機：外框圖加上會動的螢幕 ───── */
  const B = { x: 160, y: 173, w: 1344, h: 2853 };
  const machine = (w) => { const k = w / B.w, at = (x, y, ww, h) => `left:${(x - B.x) * k}px;top:${(y - B.y) * k}px;width:${ww * k}px;height:${h * k}px`, img = (n) => `<img src="${root}assets/body/${n}.webp" alt="" style="left:${-B.x * k}px;top:${-B.y * k}px;width:${1664 * k}px;height:${3200 * k}px">`; return `<div class="dvb" style="width:${w}px;height:${B.h * k}px">${img('front-shadow')}${img('front')}<div class="dvs" data-k="${(816 * k) / 272}" style="${at(424, 893, 816, 1440)}"></div><i class="dvr" style="${at(679, 2433, 306, 306)};--w:${18 * k}px"></i></div>`; };
  const turnOn = (el, v, screen) => { const s = el.querySelector('.dvs'); return s && HT.themes[v.theme] ? new HT.Door(s, { theme: v.theme, ctx: v.ctxId, time: v.time, live: false, scale: +s.dataset.k, screen }) : null; };

  /* ═════ 設定 ═════ */
  const sTabs = (v) => views(v, [['place', '場所'], ['notify', '通知'], ['duty', '值班'], ['line', 'LINE'], ['walkin', '現場登記'], ['shifts', '排班'], ['log', '誰改了什麼']]);
  const tiles = (on, now) => `<div class="tiles">${list.map((k) => `<button data-act="tile" data-id="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}">${scene(k)}<b>${C[k].name}</b>${k === now ? '<em>現在</em>' : ''}</button>`).join('')}</div>`;
  /** 這種地方特別要定的時間 */
  const special = {
    dorm: ['晚上不給進', [[0, 360, 'other', '到 06:00'], [1380, 1440, 'other']], '23:00–06:00'], hotel: ['櫃台有人', [[420, 1380, '', '07:00–23:00', '07–23']], '其他時間找值班'],
    office: ['算加班', [[1110, 1440, 'plus', '18:30 以後']], '18:30 起'], worksite: ['算工時', [[480, 1020, '', '08:00–17:00', '08–17']], '08:00–17:00']
  };
  const placePage = (v) => {
    const to = v.m.to || v.ctxId, c = C[to], move = to !== v.ctxId, sp = special[to], menu = (extra[to] || []).map((x) => x[1]).join('、');
    return {
      tone: move ? 'info' : 'go', eye: move ? '要換成' : '這裡是', big: c.name, lead: move ? '人、通行碼、紀錄都不會動。門機上的字會跟著換。' : `會來的人：${c.who}。`, art: scene(to),
      foot: move ? btn(`換成${c.name}`, { act: 'place', icon: 'check' }) + two('不換', { act: 'stay', icon: '' }) : '',
      main: sTabs(v) + tiles(to, v.ctxId) + `<div class="cols"><div>${head('這種地方怎麼運作')}${facts({ 出門: c.exit === 'gate' ? '門內也刷同一張碼' : '按門內的按鈕', 求助: `找${c.helper}`, 選單: menu ? `多出${menu}` : '只有基本的四項' })}</div>
        <div>${head('新的人怎麼加入')}<div class="asks"><p>誰可以申請</p>${seg(['掃門旁 QR 的人', '收到邀請的人'], /home|office|worksite|event/.test(to) ? 1 : 0)}<p>你要先看過嗎</p>${seg(['我同意才行', '自動同意'], /cowork|gym|venue/.test(to) ? 1 : 0)}</div></div></div>`
        + (sp ? board({ lo: 0, hi: 1440, nums: hours(0, 24, 6), now: N, cols: 8, lab: 118, end: 130, rows: [{ lab: sp[0], spans: sp[1], end: sp[2] }] }) : '')
    };
  };

  /** 通知：左邊拖安靜的時段，右邊每一列跟著變 */
  const evs = (v) => [['門口有人求助', 1, 'LINE、後台'], ['求助沒有人接', 1, 'LINE、後台'], ['遠端開門沒回應', 1, '後台'], ['門沒有連線', 0, 'LINE、後台'], ['停用還沒傳到門上', 0, '後台'], ['有人遠端開了門', 0, '後台'], ['有人想加入', 0, 'LINE'], ...(pays(v) ? [['付款對不上', 0, 'LINE、後台']] : [])];
  const awake = (a, b) => (b <= 1440 ? [[0, a], [b, 1440]] : a <= 1440 ? [[b - 1440, a]] : [[0, a - 1440], [b - 1440, 1440]]);
  const nightly = (a, b) => `${hm(a)} 到 ${hm(b)}，其他的事先收著，早上一次告訴你。`;
  const notifyPage = (v) => ({
    tone: 'go', big: '晚上只有<br>求助會叫你', lead: nightly(1320, 1860), art: HC.range({ lo: 1080, hi: 1980, a: 1320, b: 1860, step: 180, snap: 30, least: 60, hint: '安靜的時段，拖兩端就能改' }),
    main: sTabs(v) + acts(board({ lo: 0, hi: 1440, nums: hours(0, 24, 6), now: N, cols: 8, lab: 168, end: 118, rows: evs(v).map(([t, all, how], i) => ({ lab: t, spans: all ? [[0, 1440]] : awake(1320, 1860), end: how, go: '#' + i, cls: all ? 'always' : '' })) }), 'chan') + key(['fill', '會叫你'], ['nil', '先收著，早上再說'])
  });
  const notifyMount = (el, v, app) => {
    HC.bindRange(el, (a, b) => {
      el.querySelector('.lead').textContent = nightly(a, b); el.querySelector('.tb').classList.add('nosweep');
      el.querySelectorAll('.tb-row:not(.always) .tb-track').forEach((t) => { t.innerHTML = awake(a, b).map(([x, y]) => `<i style="left:${x / 14.4}%;width:${(y - x) / 14.4}%"></i>`).join(''); });
    });
    el.querySelectorAll('.grip').forEach((g) => g.addEventListener('pointerup', () => say(app, '改好了')));
  };
  const chan = (app, b) => { const t = b.querySelector('.tb-lab b').textContent, how = b.querySelector('.tb-end').textContent; app.row = b; app.sheet(t, `${tog('LINE', '傳到你的 LINE', how.includes('LINE'), { attr: 'data-n="LINE"' })}${tog('後台', '出現在「今天」', how.includes('後台'), { attr: 'data-n="後台"' })}<p class="tip">${b.classList.contains('always') ? '這件事晚上也會叫你。' : '晚上安靜的時段會先收著。'}</p>${btn('存好', { act: 'chanok', icon: 'check' })}`); };
  const chanok = (app) => { app.row.querySelector('.tb-end').textContent = [...app.el.querySelectorAll('.sheet .tog.on')].map((x) => x.dataset.n).join('、') || '不通知'; app.closeSheet(); say(app, '改好了'); };

  /** 值班：一週七列；今天那一列有橘線 */
  const who = '<u>（姓名）</u>', workday = [[0, 480, 'other', '值班電話'], [480, 960, '', '早班' + who, '早班'], [960, 1440, 'plus', '晚班' + who, '晚班']], restday = [[0, 540, 'other', '值班電話'], [540, 1260, '', '全天' + who, '全天'], [1260, 1440, 'other']];
  const dutyPage = (v) => ({
    tone: 'go', eye: '有人在門口求助時', big: '現在<br>（姓名）接', lead: '三分鐘沒接就換下一位。五分鐘都沒人接，他的手機會顯示值班電話。',
    band: { lo: 0, hi: 6.5, fine: 39, major: 6, nums: [[1, '1'], [2, '2'], [3, '3 分'], [4, '4'], [5, '5 分']], spans: [[0, 3, '', '（姓名）'], [3, 5, 'past', '下一位'], [5, 6.5, 'soft', '值班電話']] },
    foot: btn('加一班', { act: 'shift', icon: 'plus' }) + two('改值班電話', { act: 'phone', icon: 'phone' }),
    main: sTabs(v) + acts(board({ lo: 0, hi: 1440, nums: hours(0, 24, 6), cols: 8, lab: 118, end: 134, cls: 'week', rows: [['週一', '12/21'], ['週二', '12/22'], ['週三', '12/23'], ['週四', '12/24'], ['週五', '12/25'], ['週六', '12/26'], ['週日', '12/27']].map(([d, t], i) => ({ lab: d, sub: t, spans: i > 4 ? restday : i === 4 && v.mobile ? workday.map((s) => (s[0] < N && N < s[1] ? s.slice(0, 3) : s)) : workday, marks: i === 4 ? [[N, 'at', '15:45']] : [], cls: i === 4 ? 'today' : '', end: '再來（姓名）', go: '#' + i })) }), 'shift') + key(['fill', '第一位'], ['ink', '換班'], ['other', '沒有排人，直接打值班電話'])
  });
  const shiftSheet = (app, b) => { const d = b.dataset.i ? b.querySelector('.tb-lab b').textContent : '加一班', s = app.sheet(d, `${HC.range({ lo: 0, hi: 1440, a: 480, b: 960, step: 360, snap: 30, least: 60, hint: '拖兩端改時間' })}<div class="facts">${row('先通知', pick({ a: '（姓名）', b: '另一位（姓名）' }, 'a', '先通知誰'))}${row('沒接換誰', pick({ a: '（姓名）', b: '另一位（姓名）' }, 'b', '沒接換誰'))}</div>${btn('存好', { act: 'saved', icon: 'check' })}`); HC.bindRange(s); };

  /** LINE：左邊加好友，右邊大家會收到什麼，按一則就看得到樣子 */
  const msgs = [['每天第一次進門', '一天一則', 1, '08:15 從 01（門名）進門', '今天第一次進門。'], ['通行碼快到期', '到期前三天', 1, '你的通行碼 12/28 到期', '要繼續用，按下面就好。', '續約'], ['申請結果', '', '一定會送', '可以進門了', '（姓名）已經同意，打開就是你的通行碼。', '打開通行碼'], ['有人來幫你了', '', '一定會送', '（姓名）正在處理', '請在 01（門名）等一下。'], ['遠端開門的結果', '', '一定會送', '01（門名）打開了', '15:46 打開，請直接進門。']];
  const bubble = (m) => `<div class="bub"><b>${m[3]}</b><p>${m[4]}</p>${m[5] ? `<span>${m[5]}</span>` : ''}</div><time>15:45</time>`;
  const linePage = (v) => ({
    tone: 'go', big: 'LINE<br>通了', lead: '用虎通共用的官方帳號，不用自己設定。請大家掃這個加好友。', art: `<div class="qrbox">${HT.qrSVG('HUTONG-DEMO-LINE', { fg: '#111' })}</div>`,
    foot: btn('傳加好友連結', { act: 'sent', icon: 'paper-plane-tilt' }) + two('改用自己的官方帳號', { act: 'own', icon: 'swap' }),
    main: sTabs(v) + `<div class="lines"><div>${head('大家會收到什麼')}<div class="togs">${msgs.map((m, i) => tog(m[0], m[1], true, { act: 'msg', attr: `data-i="${i}"`, fixed: m[2] === 1 ? '' : m[2] })).join('')}</div></div><div class="chat"><p>虎通 PAYPASS</p><div class="bubs">${bubble(msgs[1])}</div>${quiet('改這則的字', { act: 'words', icon: 'pencil-simple' })}</div></div>`
      + head('這個月夠不夠用') + board({ lo: 0, hi: 100, nums: [[50, '一半']], cols: 10, lab: 118, end: 134, rows: [{ lab: '日子', spans: [[0, 81, 'past', '過了 25 天']], end: '共 31 天' }, { lab: '訊息', spans: [[0, 62, '', '用了 312 則']], end: '共 500 則' }] })
  });

  /** 誰改了什麼：改之前 → 改之後，一行看完 */
  const logs = [['15:00', '（姓名）', '門', '04（門名）', '正常使用', '暫停到 18:00'], ['13:20', '（姓名）', '門', '01 的關門時間', '18:00', '22:00'], ['11:40', '（姓名）', 'no', '想遠端開 02', '', '沒有權限，門沒有開'], ['10:05', '（姓名）', '人', '廠商（姓名）', '沒有這個人', '能進 04，到 12/28'], ['09:12', '（姓名）', '人', '（姓名）的單次碼', '用掉了', '重發一張'], ['00:00', '系統', '人', '到期的通行碼', '3 張有效', '3 張停用']];
  const older = [['17:20', '（姓名）', '設', '通知的安靜時段', '23:00 起', '22:00 起'], ['16:02', '（姓名）', '人', '（姓名）能進的門', '01', '01、02'], ['09:30', '（姓名）', '門', '02 的門口樣子', '白天一套', '晚上換另一套']];
  const logRow = (x) => `<div class="chg ${x[2] === 'no' ? 'no' : ''}" data-k="${x[2]}"><time>${x[0]}</time><span>${x[1]}</span><b>${x[3]}</b><p>${x[4] ? `<s>${x[4]}</s>${icon('arrow-right', 'bold')}` : ''}<strong>${x[5]}</strong></p></div>`;
  const logPage = (v) => ({
    tone: 'end', big: `今天改了<br>${num(logs.length)} 次`, lead: '每一次都查得到是誰、改成什麼。沒有成功的也會記下來。', band: { lo: -60, hi: 1080, fine: 38, major: 6, lead: 2, nums: hours(0, 15, 3), now: N, marks: logs.map((x) => [HC.min(x[0]), x[2] === 'no' ? 'no' : '']) },
    main: sTabs(v) + `<div class="flt">${[['', '全部'], ['人', '人員'], ['門', '門'], ['設', '設定'], ['no', '沒成功 1']].map(([k, t], i) => `<button data-act="flt" data-k="${k}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>` + head('今天') + `<div class="chgs">${logs.map(logRow).join('')}</div>` + head('昨天') + `<div class="chgs">${older.map(logRow).join('')}</div>`
  });
  const flt = (app, b) => { common.one(app, b); app.el.querySelectorAll('.chg').forEach((x) => { x.hidden = !!b.dataset.k && x.dataset.k !== b.dataset.k; }); };

  /** 排班：一個人一列，超過班次就進不來 */
  const jobs = { home: ['管理員', '清潔'], hotel: ['櫃台', '房務'], dorm: ['管理員', '清潔'], office: ['櫃台', '清潔'], cowork: ['服務人員', '清潔'], gym: ['櫃台', '教練'], venue: ['值班', '清潔'], event: ['工作人員', '布置'], worksite: ['工務所', '巡場'], other: ['管理員', '清潔'] };
  const shiftsPage = (v) => { const [a, b] = jobs[v.ctxId]; return {
    tone: 'go', big: `今天排了<br>${num(5)} 個人`, lead: '班次結束，他的碼就不能再進門。人還在裡面，照常能出來。', foot: btn('排一班', { act: 'shift', icon: 'plus' }) + two('固定的上下班時間', { act: 'fixed', icon: 'clock' }),
    main: sTabs(v) + acts(board({ lo: 360, hi: 1440, nums: hours(6, 24, 3), now: N, cols: 18, lab: 150, end: 118, rows: [
      { lab: '（姓名）', sub: a, spans: [[420, 900, 'past', '07:00–15:00', '07–15']], marks: [[412], [904, 'out']], end: '下班了', go: '#0' }, { lab: '（姓名）', sub: a, spans: [[900, 1380, '', '15:00–23:00', '15–23']], marks: [[891]], end: '準時', go: '#1' },
      { lab: '（姓名）', sub: b, spans: [[480, 1020, '', '08:00–17:00', '08–17']], marks: [[492]], end: '<b class="todo">晚 12 分</b>', go: '#2' }, { lab: '（姓名）', sub: b, spans: [[780, 1020, '', '13:00–17:00', '13–17']], marks: [[778]], end: '準時', go: '#3' },
      { lab: '（姓名）', sub: b, spans: [[1020, 1260, 'plus', '17:00–21:00', '17–21']], end: '還沒到班', go: '#4' }] }), 'shift') + key(['in', '進門'], ['out', '出門'], ['ink', '還沒開始']) + head('整間固定的上下班時間') + facts({ 上班: '08:00，晚 10 分鐘內不算遲到', 下班: '17:00，之後算加班', 換班: '按上面任何一列就能改人、改時間' })
  }; };

  /** 現場登記：照著他走的路排，每一站底下就是那一站的設定 */
  const walkinPage = (v) => {
    const on = v.m.on ?? v.ctx.walkIn, fee = /cowork|gym|venue/.test(v.ctxId) ? 'a' : 'c';
    const way = [['掃門旁的 QR', { a: '01、02 都能掃', b: '只有 01', c: '每扇門都能掃' }, 'a'], ['留下資料', { a: 'LINE 加電話', b: 'LINE 加自拍', c: '只用 LINE' }, 'a'], ['你要看過嗎', { a: '付好就自動同意', b: '我同意才行' }, fee === 'a' ? 'a' : 'b'], ['付錢', { a: '一次 NT$ 200', b: '每 30 分 NT$ 50', c: '不收費' }, fee], ['進門', { a: '可以待 2 小時', b: '可以待 4 小時', c: '今天都可以' }, 'a']];
    return {
      tone: on ? 'go' : 'end', cls: on ? '' : 'is-off', eye: '沒有約、直接來的人', big: on ? '可以自己<br>在門口登記' : '要先有人<br>邀請', lead: on ? '今天有 3 位這樣進來。' : `他到門口時，門機會請他找${v.ctx.helper}。`,
      art: `<div class="sign"><b>第一次來？</b>${HT.qrSVG('HUTONG-DEMO-WALKIN', { fg: '#111' })}<span>用 LINE 掃這裡</span></div>`,
      foot: on ? btn('印出來貼在門旁', { act: 'print', icon: 'printer' }) + two('先關掉', { act: 'walk0', icon: 'x' }) : btn('開放現場登記', { act: 'walk1', icon: 'check' }),
      main: sTabs(v) + head(on ? '他會這樣走進來' : '開了之後，他會這樣走進來') + `<ol class="way5">${way.map(([t, o, k]) => `<li><b>${t}</b>${pick(o, k, t)}</li>`).join('')}</ol>`
        + (on ? head('今天自己登記的人') + board({ lo: 600, hi: 1080, nums: hours(11, 17, 2), now: N, cols: 8, lab: 118, end: 100, rows: [{ lab: '（姓名）', spans: [[620, 740, 'past', '10:20–12:20']], marks: [[622], [731, 'out']], end: '離開了' }, { lab: '（姓名）', spans: [[785, 905, 'past', '13:05–15:05']], marks: [[787], [898, 'out']], end: '離開了' }, { lab: '（姓名）', spans: [[910, 1030, '', '15:10–17:10', '到 17:10']], marks: [[913]], end: '在裡面' }] }) : '')
        + head('避免有人亂登記') + `<div class="facts">${row('一扇門一天', pick({ a: '最多 20 位', b: '最多 5 位', c: '最多 1 位' }, 'a', '一扇門一天最多幾位'))}${row('不讓進的人', '3 位', { go: 'blocked:list' })}${row('自拍照片', '保存多久：待確認')}</div>`
    };
  };

  put('settings', { place: placePage, notify: notifyPage, duty: dutyPage, line: linePage, log: logPage, shifts: shiftsPage, walkin: walkinPage }, {
    mount(el, v, app) { if (v.state === 'notify') notifyMount(el, v, app); onPick(el, () => say(app, '改好了')); },
    act: {
      ...common, chan, chanok, flt, shift: shiftSheet, tile: (app, b) => again(app, { to: b.dataset.id }), stay: (app) => again(app, { to: null }),
      place: (app) => { const to = app.kept.to; app.set({ ctx: to, role: HT.stories[to].roles[0].id }); say(app, '換好了，門機上的字會跟著換'); },
      phone: (app) => app.sheet('值班電話', field('都沒人接的時候，請他打這支', '（電話）', { type: 'tel' }) + btn('存好', { act: 'saved', icon: 'check' })),
      msg: (app, b) => { const m = msgs[+b.dataset.i]; if (m[2] === 1) common.flip(app, b); app.el.querySelector('.bubs').innerHTML = bubble(m); },
      words: (app) => app.sheet('改這則的字', field('標題', app.el.querySelector('.bub b').textContent) + `<label class="fld"><span>內容</span><textarea rows="2" aria-label="內容">${app.el.querySelector('.bub p').textContent}</textarea></label>` + '<p class="tip">（姓名）（門名）和時間會自動換成真的。</p>' + btn('存好', { act: 'saved', icon: 'check' })),
      own: (app) => app.sheet('改用自己的官方帳號', '<p class="tip">要先在 LINE 開好官方帳號，再把三組號碼貼進來。已經加入的人要重新連結一次。</p>' + field('官方帳號', '') + field('登入用的號碼', '') + field('通行碼頁面的號碼', '') + btn('檢查看看', { act: 'saved', icon: 'check' })),
      fixed: (app) => { const s = app.sheet('固定的上下班時間', HC.range({ lo: 360, hi: 1320, a: 480, b: 1020, step: 240, snap: 30, least: 60, hint: '算遲到和加班用' }) + `<div class="facts">${row('晚幾分鐘內不算', pick({ a: '10 分鐘', b: '5 分鐘', c: '晚到就算' }, 'a', '遲到寬限'))}</div>` + btn('存好', { act: 'saved', icon: 'check' })); HC.bindRange(s); },
      print: (app) => say(app, '示範：會開啟列印'), walk0: (app) => again(app, { on: false }), walk1: (app) => again(app, { on: true })
    }
  });

  /* ═════ 登入：右邊那台門機跟著你走——沒有人 → 有人來 → 放行 ═════ */
  const stand = `<div class="stand">${machine(357)}</div>`;
  const steps3 = (n) => `<div class="steps">${HC.progress(['什麼地方', '哪些門', '誰一起管'], n)}</div>`;
  const firstPage = (v) => {
    const n = v.m.n || 0, c = v.ctx, next = (t) => btn(t, { act: 'next' }), back = two('上一步', { act: 'prev', icon: 'arrow-left' });
    return [
      { eye: '第一次設定，只問三件事', big: '這裡是<br>什麼地方？', lead: `選了${c.name}，門機上的字和出門方式都會先幫你設好。`, art: scene(v.ctxId), foot: next('就是這種地方'), main: steps3(0) + tiles(v.ctxId) },
      { eye: '第一次設定，第二件', big: '門叫<br>什麼名字？', lead: '寫大家平常叫它的名字，門機和通行碼都會顯示。', art: `<div class="twogate">${['01', '02'].map((x) => `<span class="dr"><i><b>${x}</b></i>（門名）</span>`).join('')}</div>`, foot: next('就這兩扇') + back, main: steps3(1) + `<div class="names">${['01', '02'].map((x) => `<label><b class="num">${x}</b><input placeholder="例如：${x === '01' ? '大門' : '後門'}" aria-label="${x} 的名字"><span>從哪裡出去</span>${pick({ a: '門內也有門機', b: '門內有按鈕' }, c.exit === 'gate' ? 'a' : 'b', x + ' 怎麼出門')}</label>`).join('')}</div>${quiet('還有一扇', { act: 'more1', icon: 'plus' })}` },
      { eye: '第一次設定，最後一件', big: '誰跟你<br>一起管？', lead: '有人在門口求助，三分鐘沒接就會換他。只有你一個人也可以。', foot: btn('好了，開始用', { act: 'finish', icon: 'check' }) + back, main: steps3(2) + `<div class="names two"><label><b>第一位</b><input value="你" aria-label="第一位"><span>先響你的手機</span></label><label><b>下一位</b><input placeholder="名字或電子郵件" aria-label="下一位"><span>三分鐘沒接才換他</span></label></div>` + head('他會接到什麼') + board({ lo: 0, hi: 6.5, nums: [[1, '1'], [3, '3 分'], [5, '5 分']], cols: 6.5, lab: 118, end: 0, rows: [{ lab: '有人求助', spans: [[0, 3, '', '你'], [3, 5, 'plus', '下一位'], [5, 6.5, 'other', '值班電話']] }] }) }
    ].map((o) => ({ plain: 1, tone: 'info', ...o }))[n];
  };
  put('login', {
    in: () => ({ plain: 1, tone: 'go', big: '先確認<br>是你', lead: '只有管理的人要登入。要進門的人，打開 LINE 上的通行碼就好。', art: `<div class="flds">${field('電子郵件', '（電子郵件）')}${field('密碼', '••••••••••', { type: 'password' })}</div>`, foot: btn('登入', { go: 'login:code' }) + two('用 Google 登入', { go: 'login:code', icon: 'arrow-right' }), main: stand }),
    code: () => ({ plain: 1, tone: 'info', back: ['重新登入', 'login:in'], big: '輸入手機上<br>的 6 位數', lead: '打開驗證 App，找「虎通」那一組。', art: '<label class="six"><input inputmode="numeric" maxlength="6" value="204" aria-label="6 位數驗證碼"></label>', band: { lo: 0, hi: 30, fine: 30, major: 10, nums: [[10, '10'], [20, '20 秒']], now: 18, nowText: '還有 12 秒', spans: [[0, 30, '']], clear: 21 }, foot: btn('進去', { act: 'enter' }) + quiet('手機不在身邊，用備用碼', { act: 'spare' }), main: stand }),
    first: firstPage
  }, {
    mount(el, v, app) {
      const d = turnOn(el, v, v.state === 'in' ? 'idle' : 'main-search'), now = el.querySelector('.s-code .band'), six = el.querySelector('.six input'); app.door = d; let s = 18;
      const t = now && setInterval(() => { s = (s + 1) % 30; now.style.setProperty('--now', s / 0.3 + '%'); now.querySelector('.band-now b').textContent = `還有 ${30 - s} 秒`; }, 1000);
      if (six) six.addEventListener('input', () => { six.value = six.value.replace(/\D/g, ''); if (six.value.length === 6) app.page.act.enter(app); });
      return () => { clearInterval(t); clearTimeout(app.wait); if (d) d.destroy(); app.door = null; };
    },
    act: {
      ...common, enter: (app) => { app.closeSheet(); const six = app.el.querySelector('.six input'); if (six) six.value = '204518'; if (app.door) app.door.go('pass-face'); app.el.querySelector('.dvr')?.classList.add('ok'); app.el.querySelector('h1').innerHTML = '是你，<br>請進'; clearTimeout(app.wait); app.wait = setTimeout(() => app.go('home', 'todo'), 1300); },
      spare: (app) => app.sheet('用備用碼', field('抄下來的其中一組，用過就作廢', '') + btn('進去', { act: 'enter' })), tile: (app, b) => app.set({ ctx: b.dataset.id, role: HT.stories[b.dataset.id].roles[0].id }),
      next: (app) => again(app, { n: (app.kept.n || 0) + 1 }), prev: (app) => again(app, { n: app.kept.n - 1 }), more1: (app) => say(app, '示範：會多一行'), finish: (app) => { app.go('home', 'empty'); say(app, '設定好了，可以開始加人'); }
    }
  });

  /* ═════ 單一門機：從「03 斷線」點進來就看 03，其他時候看 01 ═════ */
  const away = (v) => { const p = v.app.back[v.app.back.length - 1]; return !!p && /^(doors|home)$/.test(p[0]) && p[1] === 'offline'; };
  const dHead = (v) => ({ back: away(v) ? ['03 斷線', 'doors:offline'] : ['全部的門', 'doors:list'], eye: (away(v) ? '03' : '01') + '（門名）' });
  const dTabs = (v) => views(v, [['status', '現況'], ['wifi', '網路'], ['update', '更新'], ['restart', '重新開機'], ['replace', '換一台']]);
  const online = (v, o = {}) => board({ lo: 0, hi: 1440, nums: hours(0, 24, 6), now: v.now, cols: 8, lab: 118, end: 118, rows: [{ lab: '連線', spans: away(v) ? [[0, 924], [924, v.now, 'other']] : [[0, v.now]], end: away(v) ? `<b class="todo">斷線 ${D.cutFor(v)} 分</b>` : '沒斷過' }], ...o });
  const note = (y, t, s, x, bad) => `<div class="note ${bad ? 'bad' : ''}" style="top:${y}%"><b>${t}</b><strong>${s}</strong><span>${x}</span></div>`;
  const good = (a, b) => `<div class="twocol"><div class="bad"><h3>${icon('x', 'bold')}${a[0]}</h3>${a.slice(1).map((x) => `<p>${x}</p>`).join('')}</div><div class="good"><h3>${icon('check', 'bold')}${b[0]}</h3>${b.slice(1).map((x) => `<p>${x}</p>`).join('')}</div></div>`;
  const statusPage = (v) => { const off = away(v); return {
    ...dHead(v), tone: off ? 'hold' : 'go', big: off ? '斷線前<br>都正常' : '門機<br>很正常', lead: off ? '最後一次回報是 15:24。先看電源，再看網路。' : '現在連著線，機身 41 度。<nobr>今天開了 9 次門。</nobr>',
    foot: off ? btn('到現場怎麼做', { go: 'device:restart', icon: 'arrow-right' }) : two('看門機現在的畫面', { act: 'shot', icon: 'camera' }) + two('換門口的樣子', { go: 'theme:choose', icon: 'paint-brush' }),
    main: dTabs(v) + `<div class="dv-sheet"><div class="dv-fig ${off ? 'is-off' : ''}">${machine(204)}${note(15.8, '鏡頭', off ? '斷線前正常' : '看得到人', off ? '最後認出人 14:31' : '今天刷臉進門 3 次')}${note(50.5, '螢幕', off ? '不知道亮不亮' : '正常', '沒有人的時候全黑，省螢幕', off)}${note(79.4, '掃碼圈', off ? '斷線前正常' : '正常', off ? '最後刷碼 13:07' : '最後刷碼 15:05')}</div>
      <div class="dv-set">${head('這扇門的設定')}<div class="facts">${row('門開多久', pick({ a: '5 秒', b: '3 秒', c: '8 秒' }, 'a', '門開多久'))}${row('補光燈', pick({ a: '天暗才亮', b: '一直亮', c: '不亮' }, 'a', '補光燈'))}${row('聲音', pick({ a: '有聲音', b: '靜音' }, 'a', '聲音'))}${row('LINE 開門', pick({ a: '不開放', b: '開放給能進的人' }, 'a', '用 LINE 按鈕開這扇門'))}${row('遠端開門', pick({ a: '一小時最多 20 次', b: '一小時最多 5 次' }, 'a', '遠端開門上限'))}</div></div></div>` + head('今天的連線') + online(v)
  }; };
  /** 每個晚上進出的時刻；凌晨三點那一格，七天都空著 */
  const nights = [['週四', [12, 41, 338]], ['週三', [25, 302, 351]], ['週二', [8, 96, 344]], ['週一', [55, 329]], ['週日', [3, 38, 74, 118, 355]], ['週六', [19, 61, 102, 141, 349]], ['週五', [6, 33, 340]]];
  const updatePage = (v) => { const set = v.m.set, off = away(v); return {
    ...dHead(v), tone: set ? 'go' : 'info', big: off ? '連上線<br>再更新' : `今晚<br>${num('3:00')}<br>更新`, lead: off ? '03 現在斷線，更新送不到。恢復以後會排進下一個晚上。' : set ? '排好了。大約 3 分鐘，更新完會自己回來。' : '大約 3 分鐘，不能刷臉和掃碼。出門照常。',
    band: off ? null : { lo: 900, hi: 1800, fine: 60, major: 12, nums: hours(18, 30, 3), now: N, spans: [[1620, 1636, 'plus']], clear: 14 },
    foot: off ? two('先看怎麼恢復連線', { go: 'doors:offline', icon: 'arrow-right' }) : set ? two('取消', { act: 'unset', icon: 'x' }) : btn('就排今晚 3:00', { act: 'setup', icon: 'check' }) + two('現在就更新', { act: 'nowup', icon: 'arrows-clockwise' }),
    main: dTabs(v) + head('為什麼挑 3 點：這七天都沒有人進出') + board({ lo: 0, hi: 360, nums: hours(0, 6), cols: 6, lab: 118, end: 0, rows: nights.map(([d, m]) => ({ lab: d, spans: [[170, 200, 'slot']], marks: m.map((x) => [x]) })) }) + head('更新前後') + facts({ 這次改了: '（更新說明）', 不會動: '名單、通行碼、門口的樣子', 現在這一版: '11/30 裝的' })
  }; };
  const restartPage = (v) => {
    if (away(v)) return { ...dHead(v), tone: 'hold', big: '連不上，<br>要到現場', lead: '遠端重新開機送不到 03。照' + side(v) + '三步做，不用工具。', foot: btn('傳給現場的人', { act: 'sent', icon: 'paper-plane-tilt' }), main: dTabs(v) + head('到現場照這樣做') + '<ol class="todo3 big"><li>把門機的電源拔掉，等 10 秒。</li><li>插回去，螢幕會先黑一下再亮。</li><li>等 1 分鐘，這一頁會自己變成「正常」。</li></ol>' + head('這段時間') + good(['不能用', '刷臉、掃碼', '遠端開門'], ['照常能用', D.wayOut(v), '現場備用的開門方式']) };
    const n = v.m.n || 0, bar = { lo: 0, hi: 60, fine: 60, major: 15, nums: [[15, '15'], [30, '30'], [45, '45 秒']], spans: [[0, 6, 'past'], [6, 48, '', '開機'], [48, 60, 'soft', '連線']] };
    return [
      { ...dHead(v), tone: 'hold', big: `要停<br>${num(1)} 分鐘`, lead: '關掉再打開。這一分鐘不能刷臉和掃碼，出門照常。', band: bar, foot: btn('重新開機', { act: 'boot', icon: 'power', cls: 'risk' }) + two('先不要', { go: 'device:status', icon: '' }) },
      { ...dHead(v), tone: 'info', big: `再等<br><span class="num cnt">60</span> 秒`, lead: '正在重新開機，可以先離開這一頁。', band: { ...bar, now: 0, nowText: '0 秒', clear: 0 }, foot: two('看今天', { go: 'home:todo', icon: 'arrow-right' }) },
      { ...dHead(v), tone: 'go', big: '回來了', lead: '15:46 重新連上，鏡頭、螢幕、掃碼圈都正常。', band: { ...bar, spans: [[0, 58, '', '58 秒']] }, foot: two('看門機現況', { go: 'device:status', icon: 'arrow-right' }) }
    ].map((o) => ({ ...o, main: dTabs(v) + head('現在適合嗎') + board({ lo: 900, hi: 1080, nums: hours(15, 18), now: N, cols: 6, lab: 118, end: v.mobile ? 0 : 118, rows: [{ lab: v.mobile ? '進出' : '走 01 的人', marks: [[905], [980, 'out', v.mobile ? '16:20 才到' : '下一位 16:20 才到']], end: v.mobile ? '' : '現在很空' }] }) + head('這一分鐘') + good(['不能用', '刷臉、掃碼', '遠端開門'], ['照常能用', '出門', '其他三扇門', '名單、通行碼都還在']) + '<p class="warn">' + icon('clock', 'regular') + '同一扇門 10 分鐘內只能重新開機一次。</p>' }))[n];
  };
  const wifiPage = (v) => { const off = away(v), open = v.m.open; return {
    ...dHead(v), tone: off ? 'hold' : 'go', big: off ? `斷線<br>${num(D.cutFor(v))} 分鐘` : `七天只斷<br>${num(6)} 分鐘`, lead: off ? '前六天都很穩，今天 15:24 起沒有回應。' : '12/22 凌晨斷過一次，自己恢復了。斷線時，已經拿到的碼照常能進。',
    foot: off ? btn('到現場怎麼做', { go: 'device:restart', icon: 'arrow-right' }) : open ? btn('修好了，關掉', { act: 'lan0', icon: 'check' }) : two('打開現場維修連線', { act: 'lan1', icon: 'wrench' }),
    main: dTabs(v) + board({ lo: 0, hi: 1440, nums: hours(0, 24, 6), cols: 8, lab: 118, end: 118, cls: 'week', rows: [['今天', '12/25'], ['週四', '12/24'], ['週三', '12/23'], ['週二', '12/22'], ['週一', '12/21'], ['週日', '12/20'], ['週六', '12/19']].map(([d, t], i) => ({ lab: d, sub: t, spans: i ? (i === 3 && !off ? [[0, 124], [124, 142, 'cut'], [142, 1440]] : [[0, 1440]]) : off ? [[0, 924], [924, v.now, 'cut']] : [[0, v.now]], marks: i ? [] : [[v.now, 'at', hm(v.now)]], end: i === 3 && !off ? '<b class="todo">斷 6 分</b>' : i || !off ? '沒斷過' : `<b class="todo">斷 ${D.cutFor(v)} 分</b>`, cls: i ? '' : 'today' })) }) + key(['fill', '有連線'], ['cut', '斷線']) + head('怎麼連的') + facts({ 接法: '網路線', 維修連線: open ? '<b class="todo">開著，同一個網路的電腦都連得到這台門機</b>' : '關著，只有維修人員到場才打開', 斷線時: '門機先記著，恢復後再補傳紀錄' })
  }; };
  const replacePage = (v) => ({
    ...dHead(v), tone: 'info', big: '換新的，<br>碼不用重發', lead: '名單和設定會搬到新的那台。舊的那台馬上不能再開門。', art: `<label class="fld"><span>新門機的序號，貼在機身背面</span><input placeholder="照著打，或用手機掃" aria-label="新門機的序號"></label>`, foot: btn('換成這一台', { act: 'swap', icon: 'swap', cls: 'risk' }) + two('先不要', { go: 'device:status', icon: '' }),
    main: dTabs(v) + `<div class="swap"><div class="old">${machine(148)}<b>舊的</b></div><ul>${['128 人能進的門', '手上的通行碼', '門口的樣子', '這扇門的設定'].map((x) => `<li>${x}${icon('arrow-right', 'bold')}</li>`).join('')}</ul><div>${machine(148)}<b>新的</b></div></div>` + head('要先知道的') + facts({ 臉部資料: '能不能直接搬：待確認，可能要重新登記一次', 以前的紀錄: '都留著，查得到', 要多久: '接好電和網路以後，大約 5 分鐘' })
  });
  put('device', { status: statusPage, update: updatePage, restart: restartPage, replace: replacePage, wifi: wifiPage }, {
    mount(el, v, app) {
      const d = v.state === 'status' && !away(v) ? turnOn(el, v, 'idle') : v.state === 'replace' ? turnOn(el.querySelector('.swap>div:last-child'), v, 'idle') : null; onPick(el, () => say(app, '改好了，門機一分鐘內會照做'));
      let t = 0, s = 0; const band = el.querySelector('.ans .band'), cnt = el.querySelector('.cnt');
      if (cnt) t = setInterval(() => { s += 1; band.style.setProperty('--now', s / 0.6 + '%'); band.querySelector('.band-now b').textContent = s + ' 秒'; band.querySelector('.band-now').classList.toggle('r', s > 54); cnt.textContent = 60 - s; if (s >= 59) { clearInterval(t); again(app, { n: 2 }); } }, 110);
      return () => { clearInterval(t); if (d) d.destroy(); if (app.shot) app.shot.destroy(); app.shot = null; };
    },
    act: { ...common, shot: (app) => { app.sheet('門機現在的畫面', `<div class="shot"><div class="dvs" data-k="1"></div></div><p class="tip">15:45 拍的。每看一次都會記下來。</p>`); app.shot = turnOn(app.el.querySelector('.shot'), app.view(), 'idle'); }, setup: (app) => again(app, { set: 1 }), unset: (app) => again(app, { set: 0 }), nowup: (app) => app.sheet('現在就更新？', '<p class="tip">大約 3 分鐘不能刷臉和掃碼。01 剛剛還有人在門口求助，建議等他進去。</p>' + btn('現在更新', { act: 'sent', icon: 'arrows-clockwise', cls: 'risk' }) + two('等晚上', { act: 'saved', icon: 'moon' })), boot: (app) => again(app, { n: 1 }), lan1: (app) => again(app, { open: 1 }), lan0: (app) => { again(app, { open: 0 }); say(app, '關好了'); }, swap: (app) => { app.go('device', 'status'); say(app, '換好了，舊的那台不能再開門'); } }
  });

  /* ═════ 帳單 ═════ */
  const bill = (v) => { const p = 128 * 30, d = 4 * 400, c = pays(v) ? 32000 * 0.03 : 0; return { p, d, c, sum: p + d + c }; };
  const past = (v) => [6250, 6080, 5760, 5680, 5600, 5440, 5440, 5380, 5320, 5200, 5200].map((x) => (pays(v) ? x : Math.round((x * 0.85) / 10) * 10));
  const bTabs = (v) => views(v, [['now', '這個月'], ['history', '過去的帳單']]);
  put('billing', {
    now: (v) => { const b = bill(v); return {
      tone: 'go', back: ['設定', 'settings:place'], eye: '12 月到今天', big: `<span class="cur">NT$</span><br>${num(b.sum.toLocaleString('en-US'))}`, lead: '1 月 1 日出帳單，1 月 10 日前付。',
      band: { lo: 1, hi: 46, fine: 45, major: 15, nums: [[1, '12/1'], [15, '12/15'], [32, '1/1'], [41, '1/10']], now: 25.66, nowText: '今天', spans: [[1, 25.66], [32, 41, 'other', '付款']], clear: 8 }, foot: two('每月自動付', { act: 'auto', icon: 'arrows-clockwise' }),
      main: bTabs(v) + board({ lo: 1, hi: 32, nums: v.mobile ? [[1, '12/1'], [32, '1/1']] : [[1, '12/1'], [8, '12/8'], [15, '12/15'], [22, '12/22'], [32, '1/1']], now: 25.66, nowText: '今天', cols: v.mobile ? 4 : 31, lab: 184, end: 118, rows: [{ lab: '人數', sub: '一位 NT$ 30', spans: [[1, 25.66, '', v.mobile ? '128 位' : '最多的一天 128 位']], end: `<b>${cash(b.p)}</b>` }, { lab: '門', sub: '一扇 NT$ 400', spans: [[1, 25.66, '', '4 扇']], end: `<b>${cash(b.d)}</b>` }, ...(b.c ? [{ lab: '收款', sub: '收到的 3%', marks: (v.mobile ? [2, 9, 16, 23] : [2, 4, 5, 9, 11, 12, 16, 18, 19, 23, 24]).map((x) => [x + 0.5]), end: `<b>${cash(b.c)}</b>` }] : [])] })
        + `<p class="total"><span>到今天</span><b class="num">${cash(b.sum)}</b></p>` + `<div class="cols"><div>${head('怎麼付')}${facts({ 方式: '收到帳單再付', 收據: '寄到（電子郵件）', 發票: '電子發票還沒開通' })}</div><div>${b.c ? head('幫你收的錢') + facts({ '11 月': 'NT$ 31,000，12/5 匯給你了', '12 月': 'NT$ 32,000，1/5 匯給你', 帳戶: '（銀行帳戶）' }) : head('人數怎麼算') + facts({ 算法: '這個月人最多的那一天', 停用的人: '當天就不算', 訪客: '不算錢' })}</div></div>`
    }; },
    history: (v) => { const h = past(v), top = Math.max(...h); return {
      tone: 'end', back: ['設定', 'settings:place'], big: '到 11 月<br>都付清了', lead: `今年一共 ${cash(h.reduce((a, b) => a + b, 0))}。`, foot: two('全部的收據', { act: 'dl', icon: 'download-simple' }),
      main: bTabs(v) + acts(board({ lo: 0, hi: 7000, nums: v.mobile ? [[2000, '2,000'], [6000, '6,000']] : [[2000, '2,000'], [4000, '4,000'], [6000, '6,000']], cols: 7, lab: 118, end: 160, cls: 'paid', rows: h.map((x, i) => ({ lab: `${11 - i} 月`, sub: `${(12 - i) % 12 || 12}/${[3, 2, 5, 3, 1, 4, 2, 6, 3, 2, 5][i]} 付`, spans: [[0, x, x === top ? '' : 'calm']], end: `<b>${cash(x)}</b>`, go: '#' + i })) }), 'slip')
    }; }
  }, { act: { ...common, auto: (app) => app.sheet('每月自動付', '<p class="tip">帳單出來當天自動扣款，多扣或少扣會算進下個月。示範不會真的扣款。</p>' + btn('設定付款方式', { act: 'sent', icon: 'credit-card' })), dl: (app) => say(app, '示範：會下載 11 張收據'), slip: (app, b) => app.sheet(`${b.querySelector('.tb-lab b').textContent}的收據`, `<p class="slip num">${b.querySelector('.tb-end').textContent}</p>${facts({ 付款日: b.querySelector('.tb-lab em').textContent.replace(' 付', ''), 付款方式: 'LINE Pay', 收據號碼: '（收據號碼）' })}${btn('下載', { act: 'sent', icon: 'download-simple' })}`) } });

  /* ═════ 平台：給虎通自己的人看 ═════ */
  const pTabs = (v) => `<div class="ptop">${views(v, [['clients', '客戶'], ['stock', '門機庫存'], ['plans', '收費方案'], ['agents', '代理商'], ['switches', '功能開關']])}</div>`;
  const clients = [['home', 4, 9.2, 21.2, '<b class="todo">1 扇斷線</b>'], ['hotel', 6, 8, 20, '都正常'], ['gym', 2, 10.5, 13.32, '<b class="todo">剩 16 天</b>'], ['office', 8, 7, 19, '都正常'], ['worksite', 3, 11.4, 17.4, '都正常'], ['cowork', 2, 12.3, 24.3, '都正常'], ['office', 6, 8, 20, '都正常'], ['venue', 2, 9, 21, '都正常'], ['cowork', 3, 10, 22, '都正常'], ['home', 3, 11, 23, '都正常'], ['dorm', 2, 9.2, 21.2, '都正常'], ['worksite', 2, 12.1, 18.1, '都正常']], FIRST = 6;
  /** 門機都裝在哪：前三家分開列，其他的加總 */
  const near = ['home', 'hotel', 'office'].map((k) => clients.find((c) => c[0] === k)), far = clients.filter((c) => !near.includes(c));
  const wares = [['還沒裝', 7, ''], ...near.map(([k, n]) => ['（客戶名）', n, C[k].name]), ['其他客戶', far.reduce((s, c) => s + c[1], 0), `${far.length} 家`]];
  const plan = [['按人數', '每人每月', 30, 128, '位'], ['按門數', '每扇每月', 400, 4, '扇'], ['按收款抽成', '每收 100 元抽', 3, 320, '個 100 元']];
  const planSum = (el) => [...el.querySelectorAll('.plan')].reduce((s, p, i) => { const x = p.classList.contains('on') ? (+p.querySelector('input').value || 0) * plan[i][3] : 0; p.querySelector('.eq').textContent = cash(x); return s + x; }, 0);
  const mods = [['加入', ['傳連結邀請', 1], ['自己申請加入', 1], ['LINE 通行碼', 1]], ['訪客', ['訪客碼', 1], ['現場登記', 1], ['登記要付錢', 1], ['線上付款', 1]], ['門口', ['門口的樣子', 1], ['輸入密碼', 0], ['感應卡', 0], ['記錄出門時間', 1]], ['臉部', ['刷臉進門', 1], ['防照片冒充', 1]], ['管理', ['遠端開門', 1], ['求助和值班', 1], ['下載紀錄', 1], ['給其他系統用', 0]], ['場所', ['旅宿', 0], ['房間和房卡', 0], ['預約', 1], ['工班和工時', 0], ['月票季票', 1], ['超時和欠款', 1]]];
  const inbox = (rows) => `<div class="evts">${rows.map((r) => `<button class="evt" data-act="${r[3]}"><time>${r[0]}</time><span>${r[1]}</span><span>${r[2]}</span>${icon('arrow-right', 'regular')}</button>`).join('')}</div>`;
  put('platform', {
    clients: (v) => ({ plain: 1, tone: 'hold', eye: '平台', big: `${num(clients.length)} 個客戶<br>2 個要看`, lead: '1 家有門斷線，1 家合約快到期。', art: `<div class="share">${[['刷碼', 812], ['刷臉', 164], ['LINE', 31], ['沒開成', 9]].map(([t, n]) => `<div style="--p:${Math.max(2, n / 13.5)}"><b class="num">${n}</b>${t}</div>`).join('')}</div>`, foot: btn('加一個客戶', { act: 'client', icon: 'plus' }),
      main: pTabs(v) + board({ lo: 7, hi: 25, nums: v.mobile ? [[7, '7 月'], [19, '7 月']] : [[7, '7 月'], [10, '10 月'], [16, '4 月'], [19, '7 月'], [22, '10 月']], now: 12.8, nowText: '今天', cols: v.mobile ? 6 : 18, lab: 190, end: 134, rows: (v.m.all ? clients : clients.slice(0, FIRST)).map(([k, n, a, b, s]) => ({ lab: '（客戶名）', sub: `${C[k].name} ${n} 扇`, spans: [[a, b, b < 14 ? 'past' : '', '']], end: s, go: 'home:todo' })) }) + (v.m.all ? '' : quiet(`還有 ${clients.length - FIRST} 家`, { act: 'all', icon: 'caret-down', cls: 'rest' })) + key(['fill', '合約期間'], ['brown', '一個月內到期']) + head('等你回') + inbox([['14:10', '（姓名）', '來詢問，健身房，2 扇門', 'lead'], ['11:32', '（姓名）', '用 Google 登入了，還沒分到客戶', 'assign'], ['12 月', '平台 LINE', '正常，傳了 4,120 則，上限 20,000 則', 'quota']]) }),
    stock: (v) => ({ plain: 1, tone: 'info', eye: '平台', big: `${num(7)} 台<br>還沒裝出去`, lead: `點${side(v)}的門機，選好就能分給客戶。`, foot: btn('分給客戶', { act: 'assign2', icon: 'arrow-right' }) + two('新到一台', { act: 'newone', icon: 'plus' }),
      main: pTabs(v) + `<div class="shelf">${wares.map(([n, c, k], j) => `<section class="${j ? '' : 'free'}"><header><b>${n}</b><span>${k}</span><strong class="num">${c}</strong></header><div>${Array.from({ length: c }, (_, i) => (j ? `<i class="u ${j === 1 && i === 2 ? 'bad' : ''}"></i>` : `<button class="u" data-act="unit" aria-label="第 ${i + 1} 台"></button>`)).join('')}</div></section>`).join('')}</div>` + key(['uon', '裝好了'], ['uoff', '在倉庫'], ['ubad', '斷線']) }),
    plans: (v) => ({ plain: 1, tone: 'go', eye: '以 128 位、4 扇門的客戶來算', big: `<span class="cur">一個月 NT$</span><br>${num('6,400')}`, lead: `三種可以一起開，也可以只開一種。改${side(v)}的數字，這裡會跟著變。`, foot: btn('存成這位客戶的方案', { act: 'saved', icon: 'check' }),
      main: pTabs(v) + `<div class="plans">${plan.map(([t, u, n, x, y]) => `<div class="plan on"><button class="tog on" data-act="planflip" aria-pressed="true" aria-label="${t}"><i></i></button><b>${t}</b><label>${u}<input class="num" inputmode="decimal" value="${n}" aria-label="${u}"></label><span>× ${x} ${y}</span><strong class="num eq">${cash(n * x)}</strong></div>`).join('')}</div>` + head('一直沒付會怎樣') + board({ lo: 0, hi: 42, nums: [[0, '出帳單'], [10, '10 天'], [24, '24 天']], cols: 6, lab: 118, end: 0, cls: 'big', rows: [{ lab: '沒付款', spans: [[0, 10, '', '付款期限'], [10, 24, 'past', '提醒他，照常使用'], [24, 42, 'other', '不能再加新的人']] }] }) + '<p class="warn">' + icon('door-open', 'regular') + '不管欠多久，原來的人照常進門，出門永遠不擋。</p>' }),
    agents: (v) => ({ plain: 1, tone: 'go', eye: '平台', big: `${num(2)} 家<br>代理商`, lead: '帶了 5 個客戶。代理商自己定價，平台再跟代理商算。', foot: btn('加一家代理商', { act: 'agent', icon: 'plus' }),
      main: pTabs(v) + `<div class="tree">${[['（代理商）', 3, 11, 5240, [['gym', 2], ['office', 6], ['cowork', 3]]], ['（代理商）', 2, 5, 2480, [['home', 3], ['worksite', 2]]]].map(([n, c, d, m, kids]) => `<section><header><b>${n}</b><span>${c} 個客戶，${d} 扇門</span><strong class="num">${cash(m)}</strong></header><ul>${kids.map(([k, x]) => `<li><b>（客戶名）</b><span>${C[k].name}</span><em>${x} 扇門</em></li>`).join('')}</ul></section>`).join('')}</div>` + facts({ 平台直營: '7 個客戶', 金額: '這個月平台要跟代理商收的' }) }),
    switches: (v) => ({ plain: 1, tone: 'go', eye: '（客戶名）', big: `開了<br>${num(17)} 項`, lead: '關掉的功能，客戶的後台、手機和門機上都不會出現。', art: `<p class="must">${icon('lock-simple', 'bold')}開門、出門、紀錄、資料保護一定開著。</p>`, foot: btn('存好', { act: 'saved', icon: 'check' }) + two('換一個客戶', { act: 'other', icon: 'buildings' }),
      main: pTabs(v) + `<div class="mods">${mods.map(([g, ...f]) => `<section><h3>${g}</h3>${f.map(([t, on]) => `<button class="tog ${on ? 'on' : ''}" data-act="mod" data-n="${t}" aria-pressed="${!!on}"><b>${t}</b><i></i></button>`).join('')}</section>`).join('')}</div>` })
  }, {
    mount(el) { el.querySelectorAll('.plan input').forEach((x) => x.addEventListener('input', () => { el.querySelector('h1 .num').textContent = planSum(el).toLocaleString('en-US'); })); },
    act: {
      ...common, all: (app) => again(app, { all: 1 }), client: (app) => app.sheet('加一個客戶', field('單位名稱', '') + field('管理的人，電子郵件', '') + btn('建立', { act: 'saved', icon: 'check' })), agent: (app) => app.sheet('加一家代理商', field('代理商名稱', '') + field('管理的人，電子郵件', '') + btn('建立', { act: 'saved', icon: 'check' })),
      lead: (app) => app.sheet('（姓名）來詢問', facts({ 場所: '健身房', 幾扇門: '2 扇', 聯絡: '（電話）', 怎麼知道的: '官網' }) + btn('回過他了', { act: 'saved', icon: 'check' })), assign: (app) => app.sheet('（姓名）要管哪個客戶', facts({ 客戶: pick({ a: '（客戶名）住家', b: '（客戶名）旅宿' }, 'a', '客戶'), 可以做: pick({ a: '全部都能管', b: '只能看' }, 'a', '可以做什麼') }) + btn('分配', { act: 'saved', icon: 'check' })), quota: (app) => app.sheet('平台 LINE', facts({ 狀況: '正常', 這個月: '4,120 則，上限 20,000 則', 一個客戶: '最多 500 則' }) + btn('改上限', { act: 'saved', icon: 'pencil-simple' })),
      unit: (app, b) => { common.flip(app, b); const n = app.el.querySelectorAll('.u.on').length; app.el.querySelector('h1').innerHTML = n ? `選了<br>${num(n)} 台` : `${num(7)} 台<br>還沒裝出去`; },
      assign2: (app) => { const n = app.el.querySelectorAll('.u.on').length; if (!n) return say(app, '先點要分出去的門機'); app.sheet(`${n} 台分給誰`, facts({ 客戶: pick({ a: '（客戶名）住家', b: '（客戶名）旅宿' }, 'a', '客戶') }) + btn('分給他', { act: 'saved', icon: 'check' })); }, newone: (app) => app.sheet('新到一台', field('序號，貼在機身背面', '') + btn('放進倉庫', { act: 'saved', icon: 'check' })),
      planflip: (app, b) => { common.flip(app, b); b.parentNode.classList.toggle('on', b.classList.contains('on')); app.el.querySelector('h1 .num').textContent = planSum(app.el).toLocaleString('en-US'); },
      mod: (app, b) => { common.flip(app, b); const by = (n) => app.el.querySelector(`[data-n="${n}"]`), pay = by('登記要付錢'); if (pay.classList.contains('on') && !(by('現場登記').classList.contains('on') && by('線上付款').classList.contains('on'))) { pay.classList.remove('on'); if (b !== pay) say(app, '「登記要付錢」也一起關了'); else say(app, '要先開「現場登記」和「線上付款」'); } app.el.querySelector('h1 .num').textContent = app.el.querySelectorAll('.mods .on').length; },
      other: (app) => app.sheet('換一個客戶', `<div class="evts">${['home', 'hotel', 'gym', 'office'].map((k) => `<button class="evt" data-close><span>${C[k].name}</span><span>（客戶名）</span><span></span>${icon('arrow-right', 'regular')}</button>`).join('')}</div>`)
    }
  });

  /* ═════ 所有功能：一張地圖，打字就亮起來 ═════ */
  const map = [
    ['今天', [['要處理的事', 'home:todo'], ['門口有人求助', 'help:new', '求助收件匣'], ['誰進不去', 'why:search', '為什麼進不去'], ['進出紀錄', 'records:list'], ['沒能進門的', 'records:denied'], ['今天發生的事', 'home:today', '通知']]],
    ['人員', [['名單', 'people:list', '成員 住戶'], ['加一個人', 'people:invite', '邀請'], ['一次加很多人', 'import:file', '匯入 CSV'], ['想加入的人', 'requests:pending', '加入申請'], ['快到期的人', 'people:soon'], ['外來廠商', 'people:vendors', '工單'], ['通行碼', 'codes:list'], ['卡片和密碼', 'person:codes', '感應卡 個人密碼'], ['暫停、停用', 'person:pause'], ['刪除個人資料', 'people:review'], ['不讓進的人', 'blocked:list', '黑名單 停權 客訴 違規']]],
    ['門', [['每扇門', 'doors:list', '裝置'], ['遠端開門', 'remote:reason', '遠端放行'], ['門口長什麼樣', 'theme:choose', '機身畫面 主題'], ['門機維護', 'device:status', '裝置'], ['網路', 'device:wifi'], ['更新', 'device:update', '版本'], ['重新開機', 'device:restart'], ['換一台', 'device:replace', '轉移'], ['現場告示', 'doors:notice'], ['暫停一扇門', 'doors:closed', '場館停用']]],
    ['場所的事', [['工班', 'crew:today', '', 'worksite'], ['工時和加班', 'hours:hours', '工時表 加班報表', 'worksite'], ['房間', 'rooms:list', '房卡與空間', 'hotel dorm'], ['入住退房', 'stays:in', '旅宿管理 清潔', 'hotel'], ['訪客碼規則', 'guests:limit', '訪客碼政策', 'dorm'], ['會議室', 'meetings:slots', '', 'office'], ['會籍', 'membership:list', '', 'cowork gym'], ['月票和季票', 'membership:tickets', '', 'other'], ['預約', 'bookings:slots', '預約管理 資源', 'cowork gym venue'], ['預約規則', 'bookings:rules', '', 'cowork gym venue'], ['訂單和退款', 'orders:list', '', 'venue'], ['還沒付的錢', 'orders:due', '欠款', 'venue'], ['包場活動', 'event:schedule', '', 'event']]],
    ['設定', [['場所類型', 'settings:place', '場域'], ['通知', 'settings:notify'], ['值班表', 'settings:duty'], ['LINE', 'settings:line'], ['現場登記', 'settings:walkin', '陌生人通行'], ['排班', 'settings:shifts', '班別'], ['誰改了什麼', 'settings:log', '操作紀錄 稽核'], ['帳單', 'billing:now', '月費 發票 撥款'], ['登入和兩步驟', 'login:code', '我的帳號 密碼'], ['第一次設定', 'login:first'], ['給其他系統的鑰匙', '#keys', '服務權杖 串接']]],
    ['平台', [['客戶', 'platform:clients', '使用者 線索 營運數字'], ['門機庫存', 'platform:stock', '裝置庫存'], ['收費方案', 'platform:plans'], ['代理商', 'platform:agents'], ['功能開關', 'platform:switches', '功能總開關']]]
  ];
  const total = map.reduce((n, g) => n + g[1].length, 0);
  put('more', {
    map: (v) => ({ tone: 'info', big: '要找<br>什麼？', lead: `${total} 個功能都在${side(v)}。打字，它就亮起來。`, art: `<label class="seek">${icon('magnifying-glass', 'regular')}<input aria-label="找功能" placeholder="例如 退款"></label>`,
      main: `<div class="fmap">${map.map(([g, items]) => `<section><h2>${g}</h2>${items.map(([t, go, alias, only]) => `<button ${go[0] === '#' ? 'data-act="keys"' : `data-go="${go}"`} data-k="${t} ${alias || ''} ${g}" class="${only && !only.includes(v.ctxId) ? 'else' : ''}">${t}</button>`).join('')}</section>`).join('')}</div>` })
  }, {
    mount(el) { const box = el.querySelector('.fmap'), all = [...box.querySelectorAll('button')], lead = el.querySelector('.lead'), first = lead.textContent; el.querySelector('.seek input').addEventListener('input', (e) => { const q = e.target.value.trim().toLowerCase(), hit = all.filter((b) => { const on = !!q && b.dataset.k.toLowerCase().includes(q); b.classList.toggle('hit', on); return on; }); box.classList.toggle('seeking', !!q); lead.textContent = !q ? first : hit.length ? `找到 ${hit.length} 個，點亮的就是。` : '沒有這個。換個說法試試。'; }); },
    act: { ...common, keys: (app) => app.sheet('給其他系統的鑰匙', '<p class="tip">別的程式要看紀錄或開門時用。只會顯示一次，收回後馬上不能用。</p>' + facts({ '（系統名稱）': '看紀錄，到 3/31', '另一個系統': '開 01，到 12/31' }) + btn('發一把新的', { act: 'saved', icon: 'key' })) }
  });

  /* ═════ 不讓進的人：從哪天到哪天，中間想進來幾次 ═════ */
  const banned = [['（姓名）', '臉、LINE', [11.4, 14], [11.9, 12.32], '一直', '破壞門口設備'], ['（姓名）', 'LINE', [12.3, 13.54], [12.77], '到 1/17', '沒有付款'], ['（姓名）', '電話', [12.62, 13.62], [], '到 1/20', '帶人闖入']];
  const months = { lo: 11, hi: 14, nums: [[11, '11 月'], [12, '12 月'], [13, '1 月'], [14, '2 月']], now: 12.8, nowText: '今天', cols: 3, lab: 168, end: 100 };
  const until = { 一個月: [13.8, '到 1/25'], 三個月: [14, '到 3/25'], 一直: [14, '一直'] };
  put('blocked', {
    list: () => ({ tone: 'end', back: ['人員', 'people:list'], big: `${num(3)} 位<br>不能進`, lead: '擋的是進門。人在裡面，一樣能出去。', foot: btn('加一位', { go: 'blocked:add', icon: 'plus' }),
      main: head('從什麼時候、到什麼時候') + acts(board({ ...months, rows: banned.map(([n, by, s, m, e], i) => ({ lab: n, sub: by, spans: [[s[0], s[1], 'other']], marks: m.map((x) => [x, 'no']), end: e, go: '#' + i })) }), 'ban') + key(['other', '不能進'], ['no', '想進來，沒有開門']) + head('擋得住什麼') + `<div class="twocol"><div class="good"><h3>${icon('check', 'bold')}擋得住</h3><p>同一個 LINE 帳號</p><p>同一支電話申請的碼</p><p>名單上那張臉部照片</p></div><div class="bad"><h3>${icon('x', 'bold')}要靠現場的人</h3><p>跟在別人後面走進來</p><p>換手機、換帳號再來</p></div></div>` }),
    add: () => ({ tone: 'hold', back: ['不讓進的人', 'blocked:list'], big: '誰<br>不能進？', art: `<div class="flds">${field('名字或電話', '（姓名）')}${field('原因，只有管理的人看得到', '')}</div>`, foot: btn('加進名單', { act: 'ban1', icon: 'prohibit', cls: 'risk' }) + two('不加了', { go: 'blocked:list', icon: '' }),
      main: head('擋多久') + `<div class="picks light three">${Object.keys(until).map((k, i) => `<button data-act="dur" data-k="${k}" class="${i ? '' : 'on'}">${k}</button>`).join('')}</div>` + board({ ...months, rows: [{ lab: '（姓名）', spans: [[12.8, 13.8, 'other']], end: '到 1/25' }] }) + head('用什麼認他') + `<div class="togs">${tog('LINE 帳號', '他用這個帳號，就拿不到新的碼', true)}${tog('電話', '用這支電話申請，會直接被擋', true)}${tog('臉部照片', '只認得出同一張照片；同一個人換張照片，待確認', false)}</div>` + '<p class="warn">' + icon('door-open', 'regular') + '現在手上的碼馬上停用。人還在裡面的話，照常能出來。</p>' })
  }, { act: { ...common, dur: (app, b) => { common.one(app, b); const [x, t] = until[b.dataset.k], tr = app.el.querySelector('.tb'); tr.querySelector('.tb-track i').style.width = `${((x - 12.8) / 3) * 100}%`; tr.querySelector('.tb-end').textContent = t; }, ban1: (app) => { app.go('blocked', 'list'); say(app, '加進名單了，手上的碼已經要求停用'); }, ban: (app, b) => { const x = banned[+b.dataset.i]; app.sheet(x[0], facts({ 原因: x[5], 認他用: x[1], 擋多久: x[4], 想進來: x[3].length ? `${x[3].length} 次，都沒有開門` : '沒有再來過' }) + btn('讓他可以再進來', { act: 'free', icon: 'check' }) + two('維持不變', { act: 'shut', icon: '' })); }, free: (app) => { app.closeSheet(); say(app, '移出名單了。要給他新的碼，請重新邀請'); }, shut: (app) => app.closeSheet() } });

  /* ═════ 匯入：左邊一格一個人，右邊就是你那張表 ═════ */
  const kind = { worksite: '師傅', office: '員工', dorm: '住宿生', hotel: '房務', home: '住戶', cowork: '會員', gym: '會員', venue: '會員', event: '來賓', other: '成員' };
  const dots = (bad, n = 45) => `<div class="heads">${Array.from({ length: n }, (_, i) => (bad.includes(i) ? `<i class="bad">${i + 1}</i>` : '<i class="in"></i>')).join('')}</div>`;
  const grid = (rows) => `<div class="xls"><div class="xr xh"><i></i>${['A', 'B', 'C', 'D'].map((x) => `<i>${x}</i>`).join('')}</div>${rows.map(([n, ...c]) => `<div class="xr ${n === 1 ? 'xt' : ''}"><i>${n}</i>${c.map((x) => `<span>${x}</span>`).join('')}</div>`).join('')}</div>`;
  const wrong = [6, 18, 27];
  const checkPage = (v) => {
    const ok = v.m.ok || [], left = wrong.filter((_, i) => !ok.includes(i)), k = kind[v.ctxId], n = v.m.both ? 45 : 44;
    const fix = (i, n, cells, why, how) => `<div class="fx ${ok.includes(i) ? 'done' : ''}"><i>${n}</i><div class="cells">${cells.map((c) => `<span class="${c[1] ? 'bad' : ''}">${c[0]}</span>`).join('')}</div><p>${ok.includes(i) ? icon('check', 'bold') + '改好了' : why}</p>${ok.includes(i) ? '' : `<div class="how">${how}</div>`}</div>`;
    return {
      tone: left.length ? 'hold' : 'go', back: ['重選檔案', 'import:file'], big: left.length ? `還有 ${num(left.length)} 列<br>要改` : `${num(n)} 位<br>可以加了`, lead: left.length ? '其他 42 位都沒問題。全部改好才會一起加，不會只加一半。' : v.m.both ? '三列都改好了。' : '重複的那一位只留一筆，所以是 44 位。', art: dots(left),
      foot: left.length ? two('下載這幾列，改好再傳', { act: 'dl', icon: 'download-simple' }) : btn(`加入這 ${n} 位`, { act: 'join', icon: 'check' }),
      main: head('直接在這裡改') + `<div class="fxs">${fix(0, 7, [['（姓名）'], [k], ['（電話）', 1], ['01、02']], '電話少一碼', '<input value="（電話）" aria-label="第 7 列的電話"><button data-act="fix" data-i="0">改好了</button>')}${fix(1, 19, [['（姓名）', 1], [k], ['（電話）', 1], ['01']], '跟第 3 列是同一個人', '<button data-act="fix" data-i="1">只留一筆</button><button data-act="fix" data-i="1" data-both="1">是不同人</button>')}${fix(2, 28, [['（姓名）'], [k], ['（電話）'], [v.m.door || '05', 1]], '沒有 05 這扇門', ['01', '02', '03', '04'].map((d) => `<button data-act="fix" data-i="2" data-door="${d}">${d}</button>`).join(''))}</div>`
        + head('加進來之後') + facts({ 能進的門: '照表格 D 欄', 什麼時候: '現在起，一直有效', 怎麼通知: '加好以後，再用 LINE 一次傳給大家' })
    };
  };
  put('import', {
    file: (v) => { const k = kind[v.ctxId]; return { tone: 'info', back: ['人員', 'people:list'], big: '一次加<br>很多人', lead: '把名單存成 CSV 檔就能用，一次最多 2,000 位。', art: `<button class="drop" data-go="import:check">${icon('file-text', 'light')}<span>把檔案拖來這裡</span></button>`, foot: btn('選檔案', { go: 'import:check', icon: 'upload-simple' }) + two('先下載空白的表', { act: 'dl', icon: 'download-simple' }),
      main: head('你的表要長這樣') + grid([[1, '姓名', '身分', '電話', '能進的門'], [2, '（姓名）', k, '（電話）', '01、02'], [3, '（姓名）', k, '（電話）', '01'], [4, '（姓名）', '清潔', '（電話）', '01、03'], [5, '', '', '', ''], [6, '', '', '', '']]) + head('常見的問題') + facts({ 姓名: '一定要寫，其他可以先空著', 能進的門: '寫門的號碼，用頓號分開', 傳了以後: '會先檢查給你看，還不會加進去' }) }; },
    check: checkPage,
    done: (v) => { const s = v.m.sent, n = v.app.joined || 44; return { tone: 'go', back: ['人員', 'people:list'], big: s ? `傳給<br>${num(n)} 位了` : `加好<br>${num(n)} 位`, lead: s ? '他們打開 LINE 就看得到通行碼。' : '他們還不知道。傳一則 LINE，打開就是通行碼。', art: dots([], n), foot: s ? two('看名單', { go: 'people:list', icon: 'users' }) : btn('用 LINE 傳給大家', { act: 'tell', icon: 'paper-plane-tilt' }) + two('先不傳，看名單', { go: 'people:list', icon: 'users' }),
      main: head('加了誰') + table(['身分', '幾位', '能進的門', '通行碼'], [[kind[v.ctxId], `${n - 6} 位`, '01、02'], ['清潔', '4 位', '01、03'], ['廠商', '2 位', '04']].map((r) => ({ c: [`<b>${r[0]}</b>`, r[1], r[2], s ? '傳出去了' : '還沒傳'], go: 'people:list' })), '1fr 1fr 1fr 1fr') + head('會收到這一則') + `<div class="chat wide"><p>虎通 PAYPASS</p><div class="bubs">${bubble(['', '', '', '可以進門了', '打開就是你的通行碼，把碼對準門機下方的藍圈。', '打開通行碼'])}</div></div>` }; }
  }, { act: { ...common, dl: (app) => say(app, '示範：會下載檔案'), fix: (app, b) => { const d = b.dataset; again(app, { ok: [...(app.kept.ok || []), +d.i], both: app.kept.both || d.both, door: app.kept.door || d.door }); }, join: (app) => { app.joined = app.kept.both ? 45 : 44; app.go('import', 'done'); }, tell: (app) => again(app, { sent: 1 }) } });
})();
