/* 手機頁：第一次來、加入、邀請訪客、發臨時碼、登記臉部。骨架在 phone.js 的 HC.ui。 */
(function () {
  'use strict';
  const { hours, page, row, two, quiet, keep, field, say, helper, roleName, call, btn, icon, hm, mini, scene, root } = HC.ui;
  const P = HC.phone, pick = HC.pick;
  /** 剛剛選的時段、門、次數；分享出去的那張碼、回上一頁再改，都讀同一份 */
  const at = (v) => v.vars.at || [960, 1080], door = (v) => v.vars.door || 'a', many = (v) => v.vars.times === 'many';
  const range = (v, o) => HC.range({ lo: 840, hi: 1320, a: at(v)[0], b: at(v)[1], step: 120, hint: '拖動兩端改時間', ...o });
  const doors = { a: '01（門名）', b: '02（門名）', c: '03（門名）' };
  /** 發出去就清掉，下一張從頭選 */
  const sent = (app, page, state) => { app.s.vars = { ...app.s.vars, at: null, door: '', times: '' }; app.go(page, state); say(app, '已經傳給（姓名）'); };
  /** 對方會收到的那張碼，從色塊底邊升上來 */
  const peek = '<div class="peek"><div></div></div>';
  const putCard = (el, v, o) => HT.mountPass(el.querySelector('.peek>div'), { theme: v.theme, ctx: v.ctxId, state: 'early', door: doors[door(v)], from: hm(at(v)[0]), until: hm(at(v)[1]), ...o });
  /** 幾點送出的：後台「想加入」寫的是同一個時刻 */
  const sentAt = (v) => Math.min(v.now, HC.asked);
  const byState = (id, table, extra) => { P[id] = { table, render: (v) => page(v, (table[v.state] || table[Object.keys(table)[0]])(v)), ...extra }; };

  /* ───── 第一次來 ───── */
  P.walkin = {
    render(v) {
      const s = v.state;
      /** 登記完接哪裡：要付錢的地方先選時間或次數；不收費的地方一律等人同意，同意後才有通行碼 */
      const [next, to] = { cowork: ['下一步，選時間', 'reserve:slots'], venue: ['下一步，選時間', 'reserve:slots'], gym: ['下一步，選次數', 'membership:buy'] }[v.ctxId] || [`送出，等${helper(v)}同意`, 'walkin:pending'];
      const why = { hotel: '訂房的人會先拿到通行碼。還沒訂房，請找櫃台。', event: '名單上的人才能進。請主辦人把你加進名單。', worksite: '要有碼才能進場。請工班主管用 LINE 傳給你。' }[v.ctxId] || '要有人邀請才能進。請對方用 LINE 傳通行碼給你。';
      if (s === 'scan' || !s) return `<div class="pg vf"><div class="vf-view" style="background-image:url(${root}assets/places/${v.ctxId}.webp)"><header class="bar"><span>掃門旁的 QR</span></header>
        <div class="vf-frame"><div class="vf-sign"><b>第一次來</b>${HT.qrSVG('HUTONG-DEMO-WALKIN', { fg: '#111' })}<span>掃這裡</span></div></div><p>用 LINE 掃，不用下載 App</p></div><div class="foot">${btn(v.ctx.walkIn ? '掃到了，開始登記' : '掃到了', { go: v.ctx.walkIn ? 'walkin:register' : 'walkin:closed', icon: 'arrow-right' })}</div></div>`;
      const t = {
        register: { tone: 'info', name: '第一次來', big: '先留稱呼<br>和電話', lead: '只用來發通行碼和聯絡你。不用拍照。', body: field('稱呼', '（姓名）') + field('手機', '（電話）'), back: 'walkin:scan', foot: btn(next, { go: to }) },
        pending: { tone: 'info', name: '第一次來', back: false, big: `等${helper(v)}<br>同意`, lead: '同意後，LINE 會把通行碼傳給你。可以先關掉這一頁。', body: HC.progress([`${hm(sentAt(v))} 你送出資料`, `${helper(v)}查看`, '通行碼傳到你的 LINE'], 1), foot: two(`我在門口，通知${helper(v)}`, { go: 'help:sent', icon: 'bell' }) },
        retry: { tone: 'hold', name: '第一次來', back: 'walkin:scan', big: '這個 QR<br>已經換掉了', lead: '你沒有做錯。請掃門旁現在貼的那一張。', art: scene(v.ctxId), foot: btn('重新掃', { go: 'walkin:scan', icon: 'qr-code' }) + call(v) },
        closed: { tone: 'hold', name: '第一次來', back: 'walkin:scan', big: '這裡不開放<br>現場登記', lead: why, art: scene(v.ctxId), foot: call(v) }
      };
      if (s === 'pay') return P.pay.render({ ...v, state: 'choose' });
      return page(v, t[s]);
    },
    act: { way: (app, b) => P.pay.act.way(app, b), payGo: (app) => P.pay.act.payGo(app) }
  };

  /* ───── 加入場所 ───── */
  const place = (v) => `（${v.ctx.name}名稱）`;
  byState('join', {
    invite: (v) => ({ tone: 'info', name: '邀請', eye: '（姓名）邀請你加入', big: place(v), size: 'm', art: scene(v.ctxId), body: row('你是', roleName(v)) + row('可以進', '01、02、03（門名）'), foot: btn('加入', { go: 'join:approved', icon: 'check' }) }),
    apply: (v) => ({ tone: 'info', name: '申請加入', big: '讓管理員<br>知道你是誰', body: field('稱呼', '（姓名）') + field('手機', '（電話）') + field(v.ctxId === 'dorm' ? '寢室和床位' : v.ctxId === 'home' ? '哪一戶' : '單位', v.ctxId === 'dorm' ? '（寢室）' : v.ctxId === 'home' ? '（戶號）' : '（單位）'), foot: btn('送出申請', { go: 'join:pending' }) }),
    pending: (v) => ({ tone: 'info', name: '申請加入', back: false, big: '等管理員<br>同意', lead: '有結果時 LINE 會通知你。', body: HC.progress([`${hm(sentAt(v))} 你送出申請`, '管理員核對資料', '拿到自己的通行碼'], 1), foot: two('通知管理員', { go: 'help:sent', icon: 'bell' }) }),
    approved: (v) => ({ tone: 'go', name: '加入', back: false, eye: place(v), big: '可以進了', lead: '通行碼已經在這支手機裡。', art: scene(v.ctxId), foot: btn('打開通行碼', { go: 'pass:ok', icon: 'qr-code' }) }),
    denied: (v) => ({ tone: 'hold', name: '申請加入', big: '這次<br>沒有通過', lead: '管理員說：資料和名單對不上。', body: row('你填的', '（姓名）') + row('要改的', v.ctxId === 'dorm' ? '寢室和床位' : '單位'), foot: btn('改好再送一次', { go: 'join:apply', icon: 'pencil-simple' }) + call(v) })
  });

  /* ───── 邀請訪客 ───── */
  const item = (name, time, note, o, go) => `<button class="item" data-go="${go}"><span class="who">${name}</span><span class="when mono">${time}</span>${mini({ lo: 780, hi: 1320, now: 945, ...o })}<span class="st">${note}</span></button>`;
  byState('invite', {
    new: (v) => ({ tone: 'go', dock: 1, right: `<button class="headlink" data-go="invite:list">已經發出 3 張${icon('caret-right', 'bold')}</button>`, big: '訪客<br>什麼時候來？', size: 'm', art: range(v), body: `<div class="row"><span>進哪一扇門</span>${pick('door', doors, door(v), '門')}</div><div class="row"><span>可以進幾次</span>${pick('times', { one: '一次', many: '時間內都可以' }, many(v) ? 'many' : 'one', '次數')}</div>`, foot: btn('用 LINE 傳給訪客', { ...keep(), go: 'invite:share', icon: 'paper-plane-tilt' }) }),
    share: (v) => ({ tone: 'go', name: '邀請訪客', big: '訪客會收到<br>這張', size: 'm', lead: `走 ${doors[door(v)]}，${many(v) ? '時間內都可以進' : '只能進一次'}。`, art: peek, foot: btn('選 LINE 好友', { act: 'send', icon: 'paper-plane-tilt' }) + quiet('改時間', { go: 'invite:new' }) }),
    list: (v) => ({ tone: 'go', name: '已經發出的', back: 'invite:new', big: '還有 1 位<br>沒到', body: item('（姓名）', '16:00–18:00', '還沒來', { spans: [[960, 1080]] }, 'invite:revoke') + item('（姓名）', '15:00–17:00', '15:20 進來了', { spans: [[900, 1020]], marks: [[920]] }, 'invite:used') + item('（姓名）', '13:30–15:30', '過期了，沒有來', { spans: [[810, 930, 'past']] }, 'invite:resend'), foot: btn('邀請另一位', { go: 'invite:new', icon: 'plus' }) }),
    used: (v) => ({ tone: 'go', name: '訪客碼', back: 'invite:list', eye: '（姓名）', big: '<b class="num">15:20</b><small>進來了</small>', size: 'clock', lead: '走 01（門名）。只能進一次，已經用完。', band: { lo: 855, hi: 1065, nums: hours(15, 17), now: v.now, spans: [[900, 1020]], marks: [[920]], fine: 42 }, foot: btn('再發一張給他', { go: 'invite:resend', icon: 'paper-plane-tilt' }) }),
    revoke: (v) => ({ tone: 'hold', name: '訪客碼', back: 'invite:list', eye: '給（姓名）的', big: '停用<br>這張碼？', lead: '他會收到通知，不能再用它進門。人已經在裡面，照常能出去。', band: { lo: 900, hi: 1140, nums: hours(15, 19), now: v.now, spans: [[960, 1080]] }, foot: btn('停用', { act: 'stop', icon: 'prohibit', cls: 'risk' }) + two('先留著', { go: 'invite:list', icon: '' }) }),
    resend: (v) => ({ tone: 'info', name: '訪客碼', big: '重發一張<br>給（姓名）', size: 'm', lead: '舊的那張會同時失效。', art: range(v), foot: btn('重發', { ...keep(), go: 'invite:share', icon: 'paper-plane-tilt' }) })
  }, {
    mount(el, v) { if (el.querySelector('.range')) HC.bindRange(el); if (v.state === 'share') putCard(el, v); },
    act: { send: (app) => sent(app, 'invite', 'list'), stop: (app) => { app.go('invite', 'list'); say(app, '這張已經停用'); } }
  });

  /* ───── 工班主管發臨時碼 ───── */
  byState('temp', {
    new: (v) => ({ tone: 'go', name: '臨時碼', big: '師傅今天<br>幾點到幾點？', size: 'm', art: range(v, { lo: 360, hi: 1200 }), body: field('師傅的名字', '（姓名）') + `<div class="row"><span>走哪一扇門</span>${pick('door', doors, door(v), '門')}</div>`, foot: btn('用 LINE 傳給師傅', { ...keep(), go: 'temp:share', icon: 'paper-plane-tilt' }) }),
    share: (v) => ({ tone: 'go', name: '臨時碼', big: '師傅會收到<br>這張', size: 'm', lead: `走 ${doors[door(v)]}，今天用。`, art: peek, foot: btn('選 LINE 好友', { act: 'send', icon: 'paper-plane-tilt' }) + quiet('改時間', { go: 'temp:new' }) })
  }, { mount(el, v) { if (el.querySelector('.range')) HC.bindRange(el); if (v.state === 'share') putCard(el, v); }, act: { send: (app) => sent(app, 'crew', 'today') } });

  /* ───── 登記臉部：自願，而且兩個選擇一樣大 ───── */
  /** 不登記就直接回通行碼，不用再按一次 */
  const stay = (app) => { app.go('pass'); say(app, '沒問題，用通行碼就好'); };
  byState('face', {
    choice: (v) => ({ tone: 'info', name: '登記臉部', big: '要不要<br>刷臉進門？', lead: '不登記，用通行碼一樣能進門。之後隨時能改。', body: `<div class="fork"><button data-go="face:door">${icon('scan-smiley', 'light')}<b>登記</b><span>空手也能進門</span></button><button data-act="stay">${icon('qr-code', 'light')}<b>不登記</b><span>用通行碼就好</span></button></div>` }),
    door: (v) => ({ tone: 'info', name: '登記臉部', big: '到哪一扇門<br>登記？', lead: '登記要看門上的鏡頭，手機不會拍你。', art: `<div class="doors pick3">${[1, 2, 3].map((n) => `<button class="dr" data-go="face:code"><i><b>${n}</b></i><span>（門名）</span></button>`).join('')}</div>`, foot: quiet('先不登記', { go: 'face:skip' }) }),
    code: (v) => ({ tone: 'info', name: '登記臉部', big: '對準門機<br>下方的藍圈', size: 'm', art: `<div class="qrbox">${HT.qrSVG('HUTONG-DEMO-FACE', { fg: '#111' })}</div>`, lead: '這是登記碼，不能用來開門。', foot: btn('讀到了', { go: 'face:camera', icon: 'check' }) + quiet('先不登記', { go: 'face:skip' }) }),
    camera: (v) => ({ tone: 'info', name: '登記臉部', big: '手機收起來，<br>看上方鏡頭', size: 'm', art: '<div class="minidoor"><div></div></div>', foot: two('登記好了，回通行碼', { go: 'pass:', icon: 'qr-code' }) + quiet('重新出示登記碼', { go: 'face:code' }) }),
    skip: (v) => ({ tone: 'go', name: '登記臉部', big: '沒問題，<br>用通行碼就好', lead: '門口一樣快。改變主意時，到「我的」再登記。', art: scene(v.ctxId), foot: btn('打開通行碼', { go: 'pass:', icon: 'qr-code' }) })
  }, { mount(el, v) { if (v.state !== 'camera') return null; const d = new HT.Door(el.querySelector('.minidoor>div'), { theme: v.theme, ctx: v.ctxId, screen: 'reg-capture', scale: .72, live: false }); return () => d.destroy(); }, act: { stay } });
})();
