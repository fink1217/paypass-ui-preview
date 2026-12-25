/*
 * 十種場所、每種身分從頭走到尾，加上出錯時的岔路。畫面代號照 kit/door.js 與下面的 HT.pages。
 *
 *   step(時刻, 誰, 做什麼、看到什麼, '門機畫面 @手機頁:狀態 #後台頁:狀態', { why, vars, admin, job, at, press })
 *     沒寫門機＝門機還是上一幕；沒寫 @ 或 #＝這一步沒有人在看手機或後台。
 *     @頁:狀態/身分＝換成別人的手機；#頁:狀態/身分＝後台正在處理誰的事。at＝不是大門時寫在哪一扇門；press＝按門內按鈕。
 *     admin＝後台那一頁要帶的資料；job＝在這一頁按下按鈕後記住的事（怎麼處理的 did、從哪扇門進來 enter），下一頁會寫出來。
 *   role(代號, 稱呼, 要做的事, 時段等資料, [步], [岔路])
 *     vars 的 from／until 是這張碼能用的時段，門機、手機都讀它；passLine 換掉「請進」底下那句。
 *   fork(代號, 如果…, 從第幾步岔開, 回到第幾步（0＝已經走完）, [步], { t：回主線那一步改成幾點，後面跟著延, day, vars })
 *
 * 每個場所最後一位是值班的人（desk）：從他那一邊看同一件事，後台從第一步就在場；手機都是別人的，@ 一定要寫身分。
 *
 * 後台頁的「現在」固定畫在 15:45，所以後台那一步都排在 15:45。只有旅宿提早到例外：入住是 15:00，那一頁也沒有寫時刻。
 */
window.HT = window.HT || {};
(function () {
  const HT = window.HT;
  const step = (t, who, text, see, more = {}) => {
    const s = { t, day: more.day, who, do: text, phone: null, admin: null, why: more.why, press: more.press, vars: more.vars || {} };
    for (const x of see.split(' ').filter(Boolean)) {
      const [page, state, role] = x.slice(1).split(/[:/]/);
      if (x[0] === '@') s.phone = { page, state, role };
      else if (x[0] === '#') s.admin = { page, state, role, vars: more.admin || {}, job: more.job };
      else s.door = { go: x === 'idle' ? 'home' : x, at: more.at };   // 沒有人時就是這扇門自己的待機
    }
    return s;
  };
  const button = (t, who, text, see, more) => step(t, who, text, see, { press: true, ...more });
  const fork = (id, name, at, back, steps, after = {}) => ({ id, name, at, back, steps, after });
  /** 把身分的時段資料併進每一步的門機與手機 */
  const role = (id, name, goal, vars, steps, branches) => {
    const fit = (s) => {
      const v = { ...vars, ...s.vars };
      if (s.door) s.door.vars = v;
      if (s.phone) { s.phone.role = s.phone.role || id; s.phone.vars = s.door && s.door.go === 'exit-pass' ? { ...v, out: 1 } : v; }   // 要出門時，手機寫的是「出門刷這張」
      if (s.admin) s.admin.role = s.admin.role || (id === 'desk' ? '' : id);
      return s;
    };
    steps.forEach(fit); branches.forEach((b) => b.steps.forEach(fit));
    return { id, name, goal, vars, steps, branches };
  };
  const minutes = (t) => { const [h, m] = t.split(':'); return +h * 60 + +m; };
  const clock = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  /** 走完岔路再接回主線：時刻往後延，時段換成新的 */
  const later = (s, add, { day, vars }) => ({ ...s, t: clock(minutes(s.t) + add), day: day || s.day, door: s.door && { ...s.door, vars: { ...s.door.vars, ...vars } }, phone: s.phone && { ...s.phone, vars: { ...s.phone.vars, ...vars } } });
  /** 從第一步到最後一步的完整路線：[{ s 這一步, n 編號, fork 是不是岔路 }] */
  HT.path = (r, b) => {
    const main = r.steps.map((s, i) => ({ s, n: i + 1 }));
    if (!b) return main;
    const rest = b.back ? main.slice(b.back - 1) : [], add = b.after.t ? minutes(b.after.t) - minutes(rest[0].s.t) : 0;
    return [...main.slice(0, b.at - 1), ...b.steps.map((s, i) => ({ s, n: i + 1, fork: true })), ...rest.map(({ s, n }) => ({ s: later(s, add, b.after), n }))];
  };

  /* 常用的時段：手機上的邀請、預約、改期都用 16:00–18:00 當例子 */
  const visit = { from: '16:00', until: '18:00' }, slot = { from: '15:50', until: '18:00' }, open = { from: '06:00', until: '22:00' };

  HT.stories = {
    home: {
      lead: '住戶用自己的碼，受邀的人用收到的碼。出門按門內按鈕，不用碼。',
      roles: [
        role('visitor', '訪客', '第一次到朋友家作客', visit, [
          step('16:05', '訪客', '走到大門，從 LINE 打開朋友傳來的通行碼', 'main-search @pass:ok', { why: '不用註冊，也不用登記臉部。' }),
          step('16:05', '訪客', '把通行碼對準螢幕下方的藍圈，門開了', 'pass-visitor @pass:ok'),
          button('17:40', '訪客', '離開時按門內按鈕，門就開了', 'idle')
        ], [
          fork('early', '比約好的時間早到', 1, 1, [step('15:40', '訪客', '刷碼，門機寫著 16:00 起可以進門', 'reject-time @pass:early')]),
          fork('expired', '通行碼過期了', 1, 1, [
            step('15:45', '訪客', '刷碼，門機說通行碼過期了', 'reject-qr @pass:expired', { vars: { until: '15:30' } }),
            step('15:46', '訪客', '點手機上的「進不去？」，請朋友重發一張', '@help:resend'),
            step('15:48', '住戶', '選好新的時間，按重發', 'idle @invite:resend/resident')
          ]),
          fork('bell', '朋友忘了傳通行碼', 1, 1, [
            step('15:50', '訪客', '在門機按門鈴，輸入朋友家的戶號', 'bell-room'),
            step('15:51', '住戶', '聽到門鈴，用 LINE 傳一張訪客碼給他', 'bell-sent @invite:share/resident')
          ])
        ]),
        role('resident', '住戶', '下班回家，不用登記臉部', {}, [
          step('18:32', '住戶', '走到大門，從 LINE 打開通行碼', 'main-search @pass:ok'),
          step('18:32', '住戶', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          button('20:10', '住戶', '再出門時，按門內按鈕就好', 'idle')
        ], [
          fork('face', '登記過臉部', 1, 3, [step('18:32', '住戶', '不拿手機，抬頭看上方鏡頭，門開了', 'pass-face', { why: '自己選擇登記過，才會刷臉。' })]),
          fork('miss', '鏡頭沒認出來', 1, 2, [step('18:32', '住戶', '門機說沒認出來，改拿手機刷碼', 'main-unrec')]),
          fork('offline', '門機沒有網路', 1, 3, [
            step('18:32', '住戶', '門機說沒有網路，照樣打開原來的通行碼', 'main-offline @pass:ok'),
            step('18:33', '住戶', '對準下方藍圈，門一樣會開', 'pass-qr @pass:ok', { why: '已經拿到的碼，門機自己就能認。' })
          ]),
          fork('battery', '手機沒電', 1, 3, [
            step('18:32', '住戶', '在門機點「需要協助」，選「輸入密碼」', 'help'),
            step('18:32', '住戶', '輸入戶號，按下一步', 'pin-unit', { vars: { digits: '12' } }),
            step('18:33', '住戶', '輸入先前設好的密碼，按確定，門開了', 'pin', { vars: { digits: '1234' }, why: '這扇門要先設好密碼才能用。' })
          ])
        ]),
        role('courier', '外送員', '住戶同意後，把餐點送上樓', { from: '18:10', until: '18:40' }, [
          step('18:12', '外送員', '走到大門，打開住戶傳來的上樓碼', 'main-search @pass:ok/visitor', { why: '平常送到大門就好，住戶要你上樓才會傳碼。' }),
          step('18:12', '外送員', '對準下方藍圈，大門開了', 'pass-visitor @pass:ok/visitor'),
          step('18:14', '外送員', '到樓層門口，再刷一次同一張碼', 'pass-visitor @pass:ok/visitor', { at: '樓層門口', why: '三十分鐘內走一趟，只算一次。' }),
          button('18:19', '外送員', '送到了，回大門按門內按鈕出去', 'idle')
        ], [
          fork('wrongdoor', '走到另一個入口', 1, 1, [step('18:10', '外送員', '刷碼，門機寫出該走哪一扇門', 'reject-wrongdoor @pass:ok/visitor', { at: '另一個入口' })])
        ]),
        role('cleaner', '清潔人員', '在約好的時間到住家打掃', visit, [
          step('16:02', '清潔人員', '走到大門，打開住戶傳來的訪客碼', 'main-search @pass:ok/visitor'),
          step('16:02', '清潔人員', '對準下方藍圈，門開了', 'pass-visitor @pass:ok/visitor', { why: '住戶會收到一則「人到了」的通知。' }),
          button('17:50', '清潔人員', '打掃完，按門內按鈕出去', 'idle')
        ], [
          fork('used', '打開的是上次那張碼', 1, 1, [step('16:01', '清潔人員', '刷碼，門機說用過了，按「打開新的那張」', 'reject-used @pass:used/visitor', { vars: { newer: 1 } })])
        ]),
        role('desk', '管理員', '搬走的人停用，新住戶開通', {}, [
          step('15:30', '管理員', '有一戶搬走了，找到他的名字，按停用', 'idle #person:revoke/resident', { why: '不停用，原來的通行碼還進得來。' }),
          step('15:38', '搬走的人', '回來刷碼，門機說通行碼已停用', 'reject-revoked @pass:revoked/resident'),
          step('15:45', '管理員', '有新住戶想加入，戶號對得上，按同意', 'idle @join:pending/resident #requests:pending/resident'),
          step('15:45', '新住戶', '手機馬上收到通行碼，不用跑來拿', '@join:approved/resident #requests:approved/resident'),
          step('15:47', '新住戶', '走到大門，把通行碼對準藍圈，門開了', 'pass-qr @pass:ok/resident')
        ], [
          fork('offline', '有一扇門斷線，還不知道他停用了', 2, 3, [step('15:45', '管理員', '03 斷線了，剛停用的碼在那裡還能刷', 'idle-offline #doors:offline/resident', { at: '03 門口', why: '先請人顧著 03，恢復連線後就會跟著停。' })])
        ])
      ]
    },

    hotel: {
      lead: '第一次刷碼就算入住，時間到自動退房。出門按門內按鈕，人在裡面隨時都能出去。',
      roles: [
        role('guest', '房客', '不用排櫃台，自己入住', { from: '15:00', until: '24:00' }, [
          step('15:38', '房客', '走到門口，從 LINE 打開訂房的通行碼', 'main-search @pass:ok'),
          step('15:38', '房客', '把通行碼對準螢幕下方的藍圈，門開了', 'pass-qr @pass:ok', { why: '第一次刷碼就算入住。' }),
          step('15:40', '房客', '在「我的住宿」看房號和退房時間', 'idle-hotel @stay:room'),
          button('18:20', '房客', '出去吃飯，按門內按鈕就好', 'idle-hotel', { why: '不用退房，同一張碼還能再進來。' })
        ], [
          fork('early', '還不能入住就到了', 1, 1, [
            step('14:20', '房客', '刷碼，門機寫著 15:00 起可以進門', 'reject-time @pass:early'),
            step('14:25', '櫃台', '看房間好了沒，好了就能提早入住', 'idle-hotel #rooms:list', { why: '還沒好，就等到 15:00 再來。' })
          ]),
          fork('english', '看不懂中文', 1, 3, [
            step('15:38', '房客', '在門機按 English，畫面換成英文', 'main-search @pass:ok', { vars: { lang: 'English' }, why: '走進去以後，門機會換回中文。' }),
            step('15:38', '房客', '照著刷通行碼，門開了', 'pass-qr @pass:ok', { vars: { lang: 'English' } })
          ]),
          fork('extend', '想再住一晚', 4, 4, [
            step('15:43', '房客', '在「我的住宿」選再住一晚', 'idle-hotel @stay:extend'),
            step('15:45', '櫃台', '確認有空房，把退房時間延到隔天', '#stays:extend'),
            step('15:47', '房客', '付完款，看到可以住到 12/28', '@pay:paid')
          ]),
          fork('checkout', '要退房了', 4, 0, [
            step('10:38', '房客', '收好行李，在「我的住宿」按退房', 'idle-hotel @stay:checkout', { day: 27, why: '忘了按也沒關係，11:00 會自動退房。' }),
            step('10:40', '房客', '手機寫著已經退房', '@stay:out', { day: 27 }),
            button('10:41', '房客', '按門內按鈕出去，門就開了', 'idle-hotel', { day: 27, why: '退房後人還在裡面，一樣能出去。' })
          ])
        ]),
        role('companion', '同行的人', '跟房客住同一間，各自進出', { from: '15:00', until: '24:00' }, [
          step('15:50', '同行的人', '走到門口，打開自己的通行碼', 'main-search @pass:ok', { why: '要分開進出，才各自領一張。' }),
          step('15:50', '同行的人', '對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          button('18:20', '同行的人', '出去時按門內按鈕', 'idle-hotel')
        ], [
          fork('together', '跟房客一起回來', 1, 3, [step('15:50', '房客', '刷自己的碼，兩個人一起進去', 'pass-qr @pass:ok/guest', { why: '一起走就不用多領一張。' })]),
          fork('lost', '手機不見了', 1, 1, [
            step('15:43', '櫃台', '核對本人和同房的名單', 'idle-hotel #stays:guests', { why: '只說得出房號和姓名還不夠。' }),
            step('15:45', '櫃台', '停用舊的通行碼', '#codes:stop'),
            step('15:45', '櫃台', '確認已經停用，再補發一張新的', '#codes:resend', { why: '還沒確認前先由現場的人開門，同房的人不受影響。' })
          ])
        ]),
        role('staff', '房務人員', '照清潔單打掃指派的客房', { from: '09:00', until: '17:00' }, [
          step('11:05', '房務人員', '走到門口，打開上班用的通行碼', 'main-search @pass:ok'),
          step('11:05', '房務人員', '對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('11:10', '房務人員', '到指派的客房，刷同一張碼', 'pass-qr @pass:ok', { at: '客房門口', why: '只在上班時間、只能進指派的客房。' }),
          button('16:40', '房務人員', '打掃完，按門內按鈕出去', 'idle-hotel')
        ], [
          fork('occupied', '客房裡還有人', 3, 3, [step('11:08', '房務人員', '先敲門問一聲，等房客說可以', 'idle-hotel', { at: '客房門口', why: '退房時間到了，不代表人已經離開。' })])
        ]),
        role('desk', '櫃台', '房客沒帶手機，確認是本人再幫他開門', { from: '15:00', until: '24:00' }, [
          step('15:44', '房客', '手機忘在房間，在門機點「呼叫櫃台」', 'call-sent #home:help/guest'),
          step('15:45', '櫃台', '接手，核對房號、姓名和訂房的電話', 'call-accepted #stays:guests/guest', { why: '只說得出房號和姓名，還不夠。' }),
          step('15:45', '櫃台', '確認理由是『沒帶手機或沒電』，輸入自己的密碼', '#remote:verify/guest', { why: '誰開的、為什麼開，都會留下紀錄。' }),
          step('15:45', '櫃台', '送出開門，等門機回報', 'lk-wait #remote:sent/guest', { why: '送出不等於門開了，先不要說可以進。' }),
          step('15:46', '房客', '門回報打開了，他走進去', 'pass-qr #remote:opened/guest', { why: '通行碼還在他的手機裡，不用補發。' })
        ], [
          fork('silent', '送出了，門卻沒有回報', 5, 5, [
            step('15:46', '櫃台', '等了 30 秒沒有回報，先問他門開了沒', 'lk-wait #remote:unknown/guest', { why: '不要一直按，門可能已經開了。' }),
            step('15:46', '櫃台', '門還關著，就再送一次', 'lk-wait #remote:sent/guest')
          ])
        ])
      ]
    },

    dorm: {
      lead: '住宿生用自己的碼，訪客用收到的碼。出門按門內按鈕，不用碼。',
      roles: [
        role('student', '住宿生', '回宿舍，順手邀朋友來', {}, [
          step('15:38', '住宿生', '走到宿舍門口，從 LINE 打開通行碼', 'main-search @pass:ok'),
          step('15:38', '住宿生', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('15:45', '住宿生', '在「邀請訪客」選哪扇門、什麼時間', 'idle @invite:new'),
          step('15:46', '住宿生', '用 LINE 把這張碼傳給朋友', '@invite:share'),
          button('18:10', '住宿生', '出門時按門內按鈕', 'idle')
        ], [
          fork('join', '剛搬進來，還沒有通行碼', 1, 2, [
            step('15:40', '住宿生', '用 LINE 掃門旁的 QR，填資料送出', 'idle @join:apply'),
            step('15:45', '管理員', '對過房間名單，按同意', '@join:pending #requests:pending'),
            step('15:46', '住宿生', 'LINE 通知可以進了', '@join:approved')
          ], { t: '15:47' }),
          fork('unknown', '門機讀不到這張碼', 2, 2, [step('15:38', '住宿生', '照門機說的，重新打開通行碼再試一次', 'reject-unknown @pass:ok')])
        ]),
        role('visitor', '訪客', '在可以探訪的時間進宿舍', visit, [
          step('16:05', '訪客', '走到宿舍門口，打開朋友傳來的通行碼', 'main-search @pass:ok', { why: '不用加入宿舍，也不用登記臉部。' }),
          step('16:05', '訪客', '對準下方藍圈，門開了', 'pass-visitor @pass:ok'),
          button('17:50', '訪客', '離開時按門內按鈕', 'idle')
        ], [
          fork('early', '還沒到探訪時間', 1, 1, [step('15:40', '訪客', '刷碼，門機寫著 16:00 起可以進門', 'reject-time @pass:early')]),
          fork('bell', '朋友忘了傳通行碼', 1, 1, [
            step('15:50', '訪客', '在門機按門鈴，輸入朋友的房號', 'bell-room'),
            step('15:51', '住宿生', '聽到門鈴，用 LINE 傳一張訪客碼給他', 'bell-sent @invite:share/student')
          ])
        ]),
        role('desk', '管理員', '新住宿生開通，訪客過了時間幫他延長', { from: '15:00', until: '16:45' }, [
          step('15:45', '管理員', '有新住宿生想加入，打開看資料', 'idle @join:pending/student #home:requests/student'),
          step('15:45', '管理員', '寢室和名單對得上，按同意', '@join:approved/student #requests:approved/student', { why: '通行碼會傳到他的 LINE，不用來領。' }),
          step('15:45', '訪客', '碼過期了，已等管理員 1 分鐘', 'call-sent @pass:expired/visitor #home:help/visitor', { vars: { until: '15:30' } }),
          step('15:45', '管理員', '問過住宿生，把時間延長到 16:45', 'call-accepted #why:extend/visitor', { why: '不用重傳，他手上那張馬上能用。', job: { did: '延長通行碼到 16:45' } }),
          step('15:47', '訪客', '同一張碼再刷一次，門開了', 'pass-visitor @pass:ok/visitor #help:done/visitor')
        ], [
          fork('busy', '管理員在忙，三分鐘沒接到', 4, 0, [
            step('15:47', '管理員', '通知換到下一位，訪客的手機也看得到', 'call-noanswer @help:next/visitor #help:next/visitor'),
            step('15:48', '下一位', '他接手，替訪客延長到 16:45', 'call-accepted'),
            step('15:49', '訪客', '同一張碼再刷一次，門開了', 'pass-visitor @pass:ok/visitor')
          ])
        ])
      ]
    },

    office: {
      lead: '員工照班表、訪客照邀請進門。出門在門內刷同一張碼，沒帶碼也能直接開門。',
      roles: [
        role('employee', '員工', '上班進門，下班出門，刷同一張碼', {}, [
          step('08:52', '員工', '走到公司門口，從 LINE 打開通行碼', 'main-search @pass:ok'),
          step('08:52', '員工', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok', { why: '公司有用打卡時，今天第一次進門就是上班時間。' }),
          step('18:05', '員工', '下班時，在門內刷同一張碼', 'exit-pass @pass:ok', { why: '今天最後一次刷出去就是下班時間。' })
        ], [
          fork('face', '登記過臉部', 1, 3, [step('08:52', '員工', '不拿手機，抬頭看上方鏡頭，門開了', 'pass-face')]),
          fork('miss', '鏡頭沒認出來', 1, 2, [step('08:52', '員工', '門機說沒認出來，改拿手機刷碼', 'main-unrec')]),
          fork('help', '外出回來，手機沒電', 3, 3, [
            step('15:43', '員工', '在門機點「需要協助」，再點「呼叫櫃台」', 'help'),
            step('15:45', '櫃台', '接到通知，核對他是誰、能不能進這扇門', 'call-accepted #person:doors'),
            step('15:45', '櫃台', '選「沒帶手機或沒電」當理由', '#remote:reason'),
            step('15:45', '櫃台', '輸入自己的密碼，送出開門', '#remote:verify'),
            step('15:45', '櫃台', '等門機回報，先不說可以進', 'lk-wait #remote:sent', { why: '送出不等於門開了。' }),
            step('15:46', '員工', '門回報打開了，走進去', 'pass-qr #remote:opened')
          ]),
          fork('nocode', '下班時找不到手機', 3, 0, [step('18:05', '員工', '不用刷碼，直接開門出去', 'exit-idle', { why: '少的那筆下班時間，之後找主管補，系統不會亂猜。' })])
        ]),
        role('visitor', '訪客', '到公司開約好的會', { from: '15:50', until: '17:00' }, [
          step('15:52', '訪客', '走到公司門口，打開收到的會議通行碼', 'main-search @pass:ok'),
          step('15:52', '訪客', '把通行碼對準下方藍圈，門開了', 'pass-visitor @pass:ok'),
          step('16:55', '訪客', '開完會，在門內刷同一張碼出去', 'exit-pass @pass:ok', { why: '找不到碼，也能直接開門出去。' })
        ], [
          fork('wrongdoor', '走到另一扇門', 1, 1, [step('15:50', '訪客', '刷碼，門機寫出該走哪一扇門', 'reject-wrongdoor @pass:ok', { at: '另一扇門' })]),
          fork('revoked', '邀請被取消了', 1, 1, [
            step('15:40', '訪客', '刷碼，門機說通行碼已停用', 'reject-revoked @pass:revoked'),
            step('15:41', '訪客', '點「進不去？」看原因，請員工重發', '@help:revoked'),
            step('15:44', '員工', '確定會議還要開，重新傳一張邀請', 'idle @meeting:invite/employee')
          ]),
          fork('late', '晚到了，碼已經過期', 1, 3, [
            step('15:43', '訪客', '刷碼，門機說過期了，點「呼叫櫃台」', 'reject-qr @pass:expired', { vars: { from: '15:00', until: '15:30' } }),
            step('15:45', '櫃台', '手機跳出有人求助，寫著碼過期了', 'call-sent #home:help'),
            step('15:45', '櫃台', '延長到 16:45', 'call-accepted #why:extend', { why: '不用重傳，他手上那張馬上能用。' }),
            step('15:46', '訪客', '同一張碼再刷一次，門開了', 'pass-visitor @pass:ok', { vars: { from: '15:00', until: '16:45' } })
          ], { t: '16:40', vars: { from: '15:00', until: '16:45' } })
        ]),
        role('vendor', '維修廠商', '到指定的地方做維修', { from: '13:00', until: '16:00' }, [
          step('13:05', '維修廠商', '走到公司門口，打開維修用的通行碼', 'main-search @pass:ok'),
          step('13:05', '維修廠商', '對準下方藍圈，門開了', 'pass-qr @pass:ok', { why: '只在約好的時間、只能進指定的門。' }),
          step('15:40', '維修廠商', '修好了，在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('early', '比約好的時間早到', 1, 1, [step('12:40', '維修廠商', '刷碼，門機寫著 13:00 起可以進門', 'reject-time @pass:early')]),
          fork('closed', '出口的門機暫停使用', 3, 0, [step('15:40', '維修廠商', '照門機寫的，直接開門出去', 'ud-exit-idle')])
        ]),
        role('desk', '櫃台', '訪客走錯門，告訴他走哪一扇', { from: '15:00', until: '18:00' }, [
          step('15:43', '訪客', '來開會的訪客走到 02，刷碼進不去', 'reject-wrongdoor @pass:ok/visitor #meetings:booked/visitor', { at: '02 門口', why: '門機請他走 01，他找不到，點了「呼叫櫃台」。' }),
          step('15:45', '櫃台', '接手，後台寫著：走錯門了，請他走 01', 'call-accepted #why:wrongdoor/visitor', { at: '02 門口' }),
          step('15:45', '櫃台', '按「請他走 01」，他的手機就看得到', '@help:wrongdoor/visitor #help:told/visitor', { job: { did: '請他走 01', enter: '01' } }),
          step('15:47', '訪客', '走到 01，同一張碼刷一次，門開了', 'pass-visitor @pass:ok/visitor #help:done/visitor', { at: '01 門口', why: '碼沒有問題，不用補發。' })
        ], [
          fork('heavy', '他搬著東西，不方便繞過去', 3, 0, [
            step('15:45', '櫃台', '按「只開 02 這一次」，理由是走錯門了', '#remote:reason/visitor', { why: '以後都要走 02，才按「也讓他進 02」。' }),
            step('15:45', '櫃台', '輸入自己的密碼送出，等門機回報', 'lk-wait #remote:sent/visitor', { at: '02 門口' }),
            step('15:46', '訪客', '02 打開了，他走進去', 'pass-visitor #remote:opened/visitor', { at: '02 門口' })
          ])
        ])
      ]
    },

    cowork: {
      lead: '會員整天都能進，單次客買一個時段。出門在門內刷同一張碼，沒帶碼也能直接開門。',
      roles: [
        role('member', '會員', '來工作，中午出去再回來', open, [
          step('09:10', '會員', '走到入口，從 LINE 打開通行碼', 'main-search @pass:ok'),
          step('09:10', '會員', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('12:05', '會員', '出去吃飯，在門內刷同一張碼', 'exit-pass @pass:ok'),
          step('13:02', '會員', '回來再刷一次，照樣能進', 'pass-qr @pass:ok')
        ], [
          fork('missed', '出去時忘了刷碼', 3, 4, [step('12:05', '會員', '直接開門出去', 'exit-idle', { why: '少一筆離開紀錄，不影響再進來。' })]),
          fork('expired', '會籍到期了', 1, 1, [
            step('09:02', '會員', '刷碼，門機說通行碼過期了', 'reject-qr @membership:expired'),
            step('09:05', '會員', '在手機按續約，用 LINE Pay 付好', 'idle @pay:paid', { why: '原來的通行碼繼續用，不用換。' })
          ])
        ]),
        role('day', '單次客', '第一次來，買一個時段的位子', slot, [
          step('15:34', '單次客', '用 LINE 掃門旁的 QR，留稱呼和電話', 'visitor @walkin:register', { why: '門機的「還沒有通行碼」也寫著怎麼做。' }),
          step('15:36', '單次客', '選 16:00 到 18:00 的位子', 'idle @reserve:slots'),
          step('15:38', '單次客', '用 LINE Pay 付款', '@pay:paid'),
          step('15:52', '單次客', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok', { why: '可以早十分鐘進，結束時間不變。' }),
          step('17:55', '單次客', '用完，在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('full', '想訂的時段滿了', 2, 4, [
            step('15:36', '單次客', '16:00 滿了，改選 18:30', 'idle @reserve:full'),
            step('15:38', '單次客', '用 LINE Pay 付款', '@pay:paid')
          ], { t: '18:22', vars: { from: '18:20', until: '20:30' } }),
          fork('payment', '付了錢，一直沒有結果', 3, 4, [
            step('15:39', '單次客', '手機寫著正在確認，先不要再付一次', '@pay:checking'),
            step('15:44', '單次客', '等太久了，按「請服務人員查這筆付款」', '@pay:review'),
            step('15:45', '服務人員', '查到有扣款，把通行碼給他', '#orders:checking', { admin: { found: 1 }, why: '時段過了或位子沒了，就退款。' })
          ]),
          fork('cash', '想付現金', 3, 4, [
            step('15:38', '單次客', '選現場付，把錢交給服務人員', '@pay:cash', { why: '位子先留到 16:00。' }),
            step('15:45', '服務人員', '收到錢，按已收款', '#orders:cash')
          ])
        ]),
        role('visitor', '訪客', '來找在這裡工作的朋友', visit, [
          step('16:05', '訪客', '走到入口，打開朋友傳來的通行碼', 'main-search @pass:ok'),
          step('16:05', '訪客', '對準下方藍圈，門開了', 'pass-visitor @pass:ok'),
          step('17:45', '訪客', '在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('phone', '手機沒有網路', 1, 3, [
            step('16:05', '訪客', '打開存在手機裡的那張碼', 'main-search @pass:offline'),
            step('16:06', '訪客', '照樣對準藍圈，門開了', 'pass-visitor @pass:offline')
          ])
        ]),
        role('desk', '服務人員', '會籍快到期先提醒，有人來就看位子夠不夠', slot, [
          step('15:45', '服務人員', '8 天內有 3 位會籍到期，按一下就提醒', 'idle @membership:soon/member #membership:list/member', { why: '會員在手機上續約，原來的通行碼不用換。' }),
          step('15:45', '服務人員', '看下午的位子，靠窗還有 6 個', '#bookings:slots/day'),
          step('15:45', '單次客', '有人來買 16:00 的位子，想付現金', 'visitor @pay:cash/day #orders:cash/day'),
          step('15:45', '服務人員', '錢收到了，按下去，通行碼就傳給他', 'idle @pass:early/day #orders:paid/day', { why: '可以早十分鐘進，結束時間不變。' }),
          step('15:52', '單次客', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok/day')
        ], [
          fork('clash', '兩個人訂的會議室撞在一起', 3, 3, [
            step('15:45', '服務人員', '前一筆 17:00 才結束，打給後一筆的人', '#bookings:conflict/member'),
            step('15:45', '服務人員', '他說好，按「後一筆改到 17:00」', '@bookings:booked/member #bookings:conflict/member', { vars: { spot: '會議室', at: [1020, 1110], moved: 1 }, admin: { moved: 1 }, why: '手機上的時間和通行碼會一起換。' })
          ])
        ])
      ]
    },

    gym: {
      lead: '會員看會籍、教練看班表、單次客買一次。出門在門內刷同一張碼，沒帶碼也能直接開門。',
      roles: [
        role('member', '會員', '下班去運動', open, [
          step('19:02', '會員', '走到門口，從 LINE 打開通行碼', 'main-search @pass:ok'),
          step('19:02', '會員', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('20:30', '會員', '運動完，在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('face', '登記過臉部', 1, 3, [step('19:02', '會員', '不拿手機，抬頭看上方鏡頭，門開了', 'pass-face')]),
          fork('renew', '會籍到期了', 1, 1, [
            step('18:50', '會員', '刷碼，門機說通行碼過期了', 'reject-qr @membership:expired'),
            step('18:53', '會員', '在手機按續約，用 LINE Pay 付好', 'idle @pay:paid', { why: '原來的通行碼繼續用，不用換。' })
          ], { vars: { member: '2/28' } }),
          fork('paused', '會籍被停用', 1, 1, [
            step('15:43', '會員', '刷碼，門機說已停用，點「呼叫櫃台」', 'reject-revoked @pass:revoked'),
            step('15:45', '櫃台', '接手，看是什麼原因停用的', 'call-accepted #why:revoked'),
            step('15:45', '櫃台', '確認可以恢復，按「恢復」', '#person:resume')
          ], { t: '15:47' })
        ]),
        role('once', '單次客', '沒有會籍，買一次入場', { until: '22:00', passLine: '單次入場' }, [
          step('15:27', '單次客', '用 LINE 掃門旁的 QR，留稱呼和電話', 'visitor @walkin:register', { why: '門機的「還沒有通行碼」也寫著怎麼做。' }),
          step('15:29', '單次客', '選買 1 次', 'idle @membership:buy'),
          step('15:31', '單次客', '用 LINE Pay 付款', '@pay:paid'),
          step('15:33', '單次客', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok', { why: '進門用掉一次，出門不算。' }),
          step('17:05', '單次客', '運動完，在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('pending', '付了錢，通行碼還沒來', 4, 4, [
            step('15:33', '單次客', '手機寫著準備中，不用再付一次', '@pass:preparing'),
            step('15:45', '櫃台', '查到這筆付款，補發通行碼', '#orders:missing')
          ], { t: '15:46' }),
          fork('used', '打開的是上次用過的碼', 4, 4, [step('15:32', '單次客', '刷碼，門機說用過了，按「打開新的那張」', 'reject-used @pass:used', { vars: { newer: 1 } })]),
          fork('failed', '付款沒有成功', 3, 3, [step('15:30', '單次客', '手機說沒有扣到錢，可以放心再付', '@pay:failed')])
        ]),
        role('coach', '教練', '照班表來上課', { from: '09:00', until: '18:00', passLine: '班表到 {until}' }, [
          step('09:05', '教練', '走到門口，打開教練的通行碼', 'main-search @pass:ok'),
          step('09:05', '教練', '對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('17:50', '教練', '下課，在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('early', '還沒到上班時間', 1, 1, [step('08:35', '教練', '刷碼，門機寫著 09:00 起可以進門', 'reject-time @pass:early')])
        ]),
        role('desk', '櫃台', '錢付了、碼沒來，查清楚就補給他', { until: '22:00', passLine: '單次入場' }, [
          step('15:45', '單次客', '付了錢卻沒有碼，在門機點「呼叫櫃台」', 'call-sent @pass:preparing/once #orders:list/once', { vars: { bill: 'once' } }),
          step('15:45', '櫃台', '找到他那一筆：15:31 付的，碼沒發出去', 'call-accepted #orders:missing/once', { why: '錢已經收到，不會叫他再付一次。' }),
          step('15:45', '櫃台', '對過電話，按「補發通行碼」', '@pass:ok/once #orders:paid/once', { admin: { by: 'line', bill: 'once' }, why: '同一筆錢只有一張碼能用。' }),
          step('15:46', '單次客', '把新的通行碼對準藍圈，門開了', 'pass-qr @pass:ok/once')
        ], [
          fork('unsure', '另一筆不知道有沒有扣到錢', 4, 4, [
            step('15:45', '櫃台', 'LINE Pay 還沒回覆，先不要請他再付', '#orders:checking/member'),
            step('15:45', '櫃台', '再查一次，有扣到錢，按「給他通行碼」', '#orders:checking/member', { admin: { found: 1 } })
          ])
        ])
      ]
    },

    venue: {
      lead: '訂好的時段前十分鐘就能進。出門在門內刷同一張碼，超過時間或沒帶碼也能直接出去。',
      roles: [
        role('booker', '預約的人', '在門口訂場地，打完球再走', slot, [
          step('15:36', '預約的人', '用 LINE 掃門旁的 QR，留稱呼和電話', 'visitor @walkin:register', { why: '門機的「還沒有通行碼」也寫著怎麼做。' }),
          step('15:38', '預約的人', '選場地，訂 16:00 到 18:00', 'idle @reserve:slots'),
          step('15:41', '預約的人', '用 LINE Pay 付款', '@pay:paid'),
          step('15:52', '預約的人', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok', { why: '可以早十分鐘進，結束時間不變。' }),
          step('17:58', '預約的人', '打完球，在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('conflict', '那段時間已經包場', 2, 4, [
            step('15:38', '預約的人', '18:30 前都包場了，改選 18:30', 'idle @reserve:conflict'),
            step('15:41', '預約的人', '用 LINE Pay 付款', '@pay:paid', { vars: { spot: '活動廳', at: [1110, 1230] } })
          ], { t: '18:22', vars: { from: '18:20', until: '20:30' } }),
          fork('early', '太早到', 4, 4, [step('15:43', '預約的人', '刷碼，門機寫著 15:50 起可以進門', 'reject-time @pass:early')]),
          fork('extend', '想再多打一小時', 5, 5, [
            step('17:50', '預約的人', '手機提醒還有 10 分鐘，按「延長」', 'idle @bookings:soon'),
            step('17:50', '預約的人', '選 1 小時，付完就好，通行碼不用換', '@pay:paid', { vars: { bill: 'extend' } })
          ], { t: '18:58', vars: { until: '19:00' } }),
          fork('overtime', '超過時間才要走', 5, 0, [step('18:20', '預約的人', '照樣直接出門，不用先付錢', 'exit-overtime', { why: '多用的費用之後在 LINE 看，不在出口收。' })])
        ]),
        role('member', '會員', '用訂好的時段進場', slot, [
          step('15:55', '會員', '走到門口，打開這次預約的通行碼', 'main-search @pass:ok'),
          step('15:55', '會員', '對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('17:56', '會員', '在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('closed', '場館臨時暫停', 1, 1, [
            step('15:45', '會員', '門機寫著暫停使用，手機也收到通知', 'ud-idle-hotel @bookings:closed'),
            step('15:47', '會員', '按改期，選明天 16:30 到 18:30', '@bookings:change', { why: '不想改期，可以全額退款。' })
          ], { day: 26, t: '16:25', vars: { from: '16:20', until: '18:30' } }),
          fork('late', '預約的時間已經過了', 1, 1, [
            step('15:38', '會員', '刷碼，門機說時間已經過了', 'reject-late @pass:expired', { vars: { until: '15:30' } }),
            step('15:40', '會員', '在手機重新訂 16:00 到 18:00', 'idle @reserve:slots'),
            step('15:42', '會員', '用 LINE Pay 付款', '@pay:paid')
          ]),
          fork('empty', '出門時找不到手機', 3, 0, [step('17:56', '會員', '不用刷碼，直接開門出去', 'exit-idle')])
        ]),
        role('desk', '值班人員', '有人要退錢，有人想多打一小時', slot, [
          step('15:45', '預約的人', '有人取消明天的場地，照規則退一半', 'idle @bookings:cancelled/booker #orders:review/booker', { why: '離開始剩 18 小時；24 小時前取消才全退。' }),
          step('15:45', '值班人員', '按「退 NT$ 200」，告訴他正在退', '@pay:refund/booker #orders:refund/booker', { why: 'LINE Pay 還沒回覆前，不說退好了。' }),
          step('15:50', '預約的人', '場上那組想多打一小時，下一組 17:45 才來', '@bookings:extend/booker #bookings:extend/booker'),
          step('15:50', '預約的人', '他付了 NT$ 200，同一張碼用到 17:00', '@pay:paid/booker', { vars: { bill: 'extend', until: '17:00' } }),
          step('16:57', '預約的人', '打完了，在門內刷同一張碼出去', 'exit-pass @pass:ok/booker', { vars: { until: '17:00' } })
        ], [
          fork('late', '有人超過時間才走，費用還沒付', 3, 3, [
            step('15:45', '值班人員', '照樣讓他出門，後台記下多用的時間', 'exit-overtime #orders:due/booker'),
            step('15:45', '值班人員', '按「用 LINE 提醒他們」，下次進門前付清', 'idle @pay:due/booker #orders:due/booker')
          ])
        ])
      ]
    },

    event: {
      lead: '主辦人給名單，來賓刷碼就算簽到。離開在門內刷同一張碼，沒帶碼也能直接開門。',
      roles: [
        role('guest', '來賓', '拿邀請裡的通行碼參加活動', { from: '15:30', until: '18:00' }, [
          step('15:40', '來賓', '走到活動入口，打開邀請裡的通行碼', 'main-search @pass:ok', { why: '在名單上的人不用註冊。' }),
          step('15:40', '來賓', '把通行碼對準下方藍圈，門開了，也簽到了', 'pass-qr @pass:ok'),
          step('17:45', '來賓', '離開時在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('list', '沒收到通行碼', 1, 1, [
            step('15:41', '來賓', '在門機點「我是訪客」，再點「呼叫主辦人」', 'visitor'),
            step('15:42', '主辦人', '看到還有名額，請管理員加人', 'call-accepted @guests:capacity/host'),
            step('15:45', '管理員', '把他加進名單，通行碼會傳到他的 LINE', 'idle #event:list')
          ], { t: '15:47' })
        ]),
        role('host', '主辦人', '先進場布置，最後一個離開', { from: '13:00', until: '18:30', passLine: '{time} 已記錄進門' }, [
          step('13:05', '主辦人', '走到門口，打開主辦人的通行碼', 'main-search @pass:ok'),
          step('13:05', '主辦人', '對準下方藍圈，門開了，進去布置', 'pass-qr @pass:ok'),
          step('15:45', '主辦人', '在手機看誰到了', 'idle @guests:arrived'),
          step('18:20', '主辦人', '看過一圈都沒人了，在門內刷碼出去', 'exit-pass @pass:ok', { why: '時間到了，不代表大家都走了。' })
        ], [
          fork('early', '還不能布置就到了', 1, 1, [step('12:40', '主辦人', '刷碼，門機寫著 13:00 起可以進門', 'reject-time @pass:early')]),
          fork('limit', '想多邀幾個人', 3, 3, [
            step('15:41', '主辦人', '手機寫著還能邀 8 位，要更多就請管理員', 'idle @guests:capacity'),
            step('15:45', '管理員', '看場地最多能放幾人，再決定加不加', '#event:capacity')
          ], { t: '15:47' })
        ]),
        role('vendor', '布置廠商', '在布置時間把器材搬進場', { from: '13:00', until: '15:00', passLine: '{time} 已記錄進門' }, [
          step('13:10', '布置廠商', '走到門口，打開布置用的通行碼', 'main-search @pass:ok'),
          step('13:10', '布置廠商', '對準下方藍圈，門開了，搬器材進去', 'pass-qr @pass:ok'),
          step('14:50', '布置廠商', '布置好了，在門內刷同一張碼出去', 'exit-pass @pass:ok')
        ], [
          fork('wrongdoor', '走到另一個場地', 1, 1, [step('13:06', '布置廠商', '刷碼，門機寫出該走哪一扇門', 'reject-wrongdoor @pass:ok', { at: '另一個場地' })])
        ]),
        role('desk', '場地管理員', '開始前點人數，散場後進去看一圈', { from: '15:30', until: '18:00' }, [
          step('15:45', '場地管理員', '16:00 開始，先看誰到了', 'idle @guests:arrived/host #event:arrived/guest', { why: '主辦人在手機上也看得到。' }),
          step('15:45', '來賓', '有人沒收到通行碼，名單還能加 8 位', 'visitor @guests:capacity/host #event:capacity/guest'),
          step('15:45', '場地管理員', '主辦人說可以，加進名單，給他通行碼', '#event:list/guest', { admin: { added: 1 } }),
          step('15:47', '來賓', '打開 LINE 的通行碼，刷了就算簽到', 'pass-qr @pass:ok/guest #event:list/guest', { admin: { added: 1, came: '15:47' } }),
          step('15:50', '場地管理員', '教室那場散了，3 位沒有離開紀錄，進去看', 'idle #event:close/guest', { why: '沒有紀錄，不代表還在裡面，也不代表走了。' })
        ], [
          fork('longer', '主辦人想用晚一點，撞到下一場', 5, 5, [step('15:48', '主辦人', '想用到 19:00，可是 18:30 有人訂了', 'idle #event:conflict/host', { why: '先問下一場能不能晚點來；不行，就照原來的 18:30 撤完。' })])
        ])
      ]
    },

    worksite: {
      lead: '每個人用自己的碼，臨時師傅跟主管拿。離場在門內刷同一張碼，沒帶碼也能直接開門。',
      roles: [
        role('worker', '師傅', '上工、收工各刷一次', {}, [
          step('07:52', '師傅', '走到工地門口，從 LINE 打開通行碼', 'main-search @pass:ok'),
          step('07:52', '師傅', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('15:45', '師傅', '想知道今天記了什麼，就看「我的出勤」', 'idle @attendance:today'),
          step('17:05', '師傅', '收工，在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('offline', '工地沒有網路', 1, 3, [
            step('07:52', '師傅', '門機說沒有網路，照樣打開原來的碼', 'main-offline @pass:offline'),
            step('07:53', '師傅', '對準下方藍圈，門一樣會開', 'pass-qr @pass:offline', { why: '網路回來後，進場時間會自己補上。' })
          ]),
          fork('join', '第一天來，還沒有通行碼', 1, 1, [
            step('07:36', '工班主管', '拿出邀請碼給他掃，或用 LINE 傳連結', 'idle @crew:invite/lead'),
            step('07:38', '師傅', '打開連結，按加入', '@join:invite')
          ]),
          fork('nocode', '收工時手機沒電', 4, 0, [step('17:05', '師傅', '不用刷碼，直接開門出去', 'exit-idle', { why: '少的那筆離場時間，之後請主管補，系統不會亂猜。' })])
        ]),
        role('lead', '工班主管', '點人頭，替臨時來的師傅準備碼', {}, [
          step('07:25', '工班主管', '走到工地門口，打開自己的通行碼', 'main-search @pass:ok'),
          step('07:25', '工班主管', '對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('15:43', '工班主管', '在「我的工班」看誰到了、誰還沒到', 'idle @crew:today'),
          step('15:45', '工班主管', '找人來代班，填他的名字和時間', '@temp:new'),
          step('15:46', '工班主管', '把臨時碼用 LINE 傳給他', '@temp:share', { why: '每個人刷自己的碼，不借主管的碼。' }),
          step('18:05', '工班主管', '收工，在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('missing', '有人來了，卻沒有進場紀錄', 3, 3, [
            step('15:41', '工班主管', '先問本人幾點到的', 'idle @crew:absent', { why: '時間要問清楚，不能用猜的。' }),
            step('15:45', '人事人員', '照問到的時間補上', '#hours:review')
          ], { t: '15:47' })
        ]),
        role('temp', '臨時師傅', '用主管傳來的臨時碼進場', visit, [
          step('16:00', '臨時師傅', '走到工地門口，打開主管傳來的臨時碼', 'main-search @pass:ok'),
          step('16:00', '臨時師傅', '對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('17:55', '臨時師傅', '收工，在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('expired', '臨時碼過期了', 1, 1, [
            step('15:45', '臨時師傅', '刷碼，門機說通行碼過期了', 'reject-qr @pass:expired', { vars: { until: '15:30' } }),
            step('15:46', '臨時師傅', '點「進不去？」，請主管重發一張', '@help:resend'),
            step('15:48', '工班主管', '改好時間，重新傳一張', 'idle @temp:share/lead')
          ])
        ]),
        role('visitor', '訪客', '到工地拜訪', visit, [
          step('16:05', '訪客', '走到工地門口，打開收到的訪客碼', 'main-search @pass:ok'),
          step('16:05', '訪客', '對準下方藍圈，門開了', 'pass-visitor @pass:ok'),
          step('17:20', '訪客', '離開時在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('noanswer', '沒拿到碼，工務所也沒人接', 1, 1, [
            step('15:40', '訪客', '在門機點「呼叫工務所」', 'call-sent'),
            step('15:41', '訪客', '等了一分鐘沒人接，打門機上的值班電話', 'call-noanswer'),
            step('15:45', '值班人員', '核對邀請，補發一張訪客碼', 'idle #codes:issue')
          ])
        ]),
        role('desk', '工務所', '看今天誰到了，少的那筆問清楚再補', {}, [
          step('15:45', '工務所', '看今天誰到了：12 位，到了 11 位', 'idle #crew:today/worker'),
          step('15:45', '工務所', '一位沒有進場紀錄，打給 A 班主管問', '@crew:absent/lead #hours:missing/worker', { vars: { exited: '12:06' }, why: '他中午有出場紀錄，人應該有來。' }),
          step('15:45', '工務所', '師傅和主管都說 07:55，按「補上 07:55」', '#hours:review/worker', { why: '會記下是誰補的，系統不會自己猜。' }),
          step('15:45', '工務所', '12 位都齊了，收工出場後才算完', '#hours:today/worker', { admin: { fixed: 1 } }),
          step('17:05', '師傅', '收工，在門內刷同一張碼出去', 'exit-pass @pass:ok/worker')
        ], [
          fork('left', '有人進去以後，就沒有紀錄了', 5, 5, [step('15:45', '工務所', '有位訪客 09:02 進門，之後沒有紀錄', '#records:missing/visitor', { why: '打給他問一聲，問到了再補離開時間。' })])
        ])
      ]
    },

    other: {
      lead: '成員、持票人和訪客各用自己的碼。出門在門內刷同一張碼，沒帶碼也能直接開門。',
      roles: [
        role('member', '成員', '第一次來，現場登記', {}, [
          step('15:40', '成員', '用 LINE 掃門旁的 QR，留稱呼和電話', 'visitor @walkin:register', { why: '不用拍照，也不用登記臉部。' }),
          step('15:45', '管理員', '看過資料，按同意', 'idle @join:pending #requests:pending'),
          step('15:46', '成員', 'LINE 通知可以進了', '@join:approved'),
          step('15:47', '成員', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('17:30', '成員', '離開時在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('retry', '掃到舊的 QR', 1, 1, [step('15:38', '成員', '手機說這個 QR 換掉了，改掃門旁現在那張', 'visitor @walkin:retry')])
        ]),
        role('holder', '持票人', '用月票或季票進出', open, [
          step('10:02', '持票人', '走到門口，從 LINE 打開通行碼', 'main-search @pass:ok'),
          step('10:02', '持票人', '把通行碼對準下方藍圈，門開了', 'pass-qr @pass:ok'),
          step('11:40', '持票人', '離開時在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('soon', '想先續買', 1, 1, [
            step('09:50', '持票人', '打開票券，選再買一個月', 'idle @membership:renew'),
            step('09:52', '持票人', '付好了，舊的用完自動接新的', '@membership:next')
          ]),
          fork('expired', '票到期了', 1, 1, [
            step('09:50', '持票人', '刷碼，門機說通行碼過期了', 'reject-qr @membership:expired'),
            step('09:53', '持票人', '在手機按續買，用 LINE Pay 付好', 'idle @pay:paid')
          ])
        ]),
        role('visitor', '訪客', '拿朋友給的碼進門', { from: '15:00', until: '18:00' }, [
          step('15:43', '訪客', '走到門口，打開朋友傳來的通行碼', 'main-search @pass:ok', { why: '有人邀請就直接用這張，不用再登記。' }),
          step('15:43', '訪客', '對準下方藍圈，門開了', 'pass-visitor @pass:ok'),
          step('16:50', '訪客', '離開時在門內刷同一張碼', 'exit-pass @pass:ok')
        ], [
          fork('help', '刷了碼，門卻沒開', 2, 2, [
            step('15:43', '訪客', '門機說門沒有打開，點「呼叫管理員」', 'lk-down @pass:ok'),
            step('15:45', '管理員', '接手，查這張碼剛才有沒有用掉', 'call-accepted #codes:check'),
            step('15:45', '管理員', '確認人沒進去，讓這張碼能再刷', '#codes:active', { why: '沒查清楚前，不先扣次數。' })
          ], { t: '15:47' }),
          fork('noanswer', '門沒開，也沒有人接', 2, 2, [
            step('15:43', '訪客', '門機說門沒有打開，點「呼叫管理員」', 'lk-down @pass:ok'),
            step('15:44', '訪客', '等了一分鐘沒人接，打門機上的值班電話', 'call-noanswer'),
            step('15:45', '值班人員', '確認人沒進去，讓這張碼能再刷', 'idle #codes:active')
          ], { t: '15:47' })
        ]),
        role('desk', '管理員', '一扇門斷線了，先看影響到誰，再請人去看', {}, [
          step('15:45', '管理員', '手機通知：03 斷線 21 分鐘了', 'idle-offline #home:offline/member', { at: '03 門口' }),
          step('15:45', '管理員', '先看什麼還能用：拿到的碼照常能進', 'main-offline #doors:offline/member', { at: '03 門口', why: '刷臉和遠端開門，要等它恢復。' }),
          step('15:46', '成員', '有人來刷碼，03 照樣打開', 'pass-qr @pass:offline/member', { at: '03 門口' }),
          step('15:48', '管理員', '請人去現場看，門旁先貼一張告示', 'idle-offline #doors:notice/member', { at: '03 門口' }),
          step('16:05', '值班人員', '電源和網路線插好，門機自己連回來', 'idle', { at: '03 門口', vars: { restored: '16:05' }, why: '斷線時的進出紀錄，會自己補上。' })
        ], [
          fork('stuck', '有人沒帶手機，卡在斷線的 03', 3, 4, [
            step('15:45', '成員', '門機通知不到人，改打門旁的值班電話', 'call-unknown', { at: '03 門口' }),
            step('15:45', '管理員', '03 斷線開不了，請他走 01，選 01', '#remote:reason/member'),
            step('15:45', '管理員', '輸入自己的密碼送出，等門機回報', 'lk-wait #remote:sent/member', { at: '01 門口' }),
            step('15:46', '成員', '01 打開了，他走進去', 'pass-qr #remote:opened/member', { at: '01 門口' })
          ])
        ])
      ]
    }
  };
})();

// 同一頁換狀態即可，訪客和來賓不需要底部選單。
HT.pages = {
  phone: {
    pass: {
      cn: '通行碼',
      states: { ok: '現在可以進', early: '還沒到時間', soon: '快到期了', expired: '已過期', used: '用過了', revoked: '已停用', offline: '沒有網路，這張碼照常可用', preparing: '已付款，通行碼準備中', entered: '剛剛進門了' }
    },
    help: {
      cn: '進不去？',
      states: { door: '選你所在的門', early: '還沒到時間', wrongdoor: '走錯門了', expired: '通行碼過期了', used: '這張碼用過了', revoked: '通行碼已停用', renew: '續約', extend: '延長時間', resend: '請對方重發', sent: '正在通知', accepted: '有人收到了', next: '還沒人接，改找下一位', noanswer: '沒有人接，請打值班電話', unknown: '還不確定有沒有送到' }
    },
    walkin: {
      cn: '第一次來',
      states: { scan: '掃門旁的 QR', register: '登記資料', pay: '選擇付款方式', pending: '等管理員同意', retry: '請重新掃碼', closed: '這裡不開放現場登記' }
    },
    join: {
      cn: '加入場所',
      states: { invite: '用邀請連結加入', apply: '申請加入', pending: '等管理員同意', approved: '可以加入了', denied: '申請沒通過' }
    },
    invite: {
      cn: '邀請訪客',
      states: { new: '選門和時間', share: '分享訪客碼', list: '已分享的碼', used: '訪客用過了', revoke: '停用訪客碼', resend: '重發訪客碼' }
    },
    stay: {
      cn: '我的住宿',
      states: { room: '房號與入住時間', guests: '同行的人', in: '已入住', extend: '延住', checkout: '退房', out: '已退房' }
    },
    meeting: {
      cn: '會議室',
      states: { slots: '選會議室和時間', booked: '已預約', invite: '邀請訪客', full: '這個時段已有人預約' }
    },
    membership: {
      cn: '會籍與票券',
      states: { active: '使用中', soon: '快到期了', expired: '已到期', renew: '續約', buy: '買次數', month: '月票', season: '季票', next: '已續買，接著生效' }
    },
    reserve: {
      cn: '預約',
      states: { choose: '選場地', slots: '選時段', confirm: '核對預約', full: '名額已滿', conflict: '這個時段已包場', closed: '暫停預約' }
    },
    bookings: {
      cn: '我的預約',
      states: { list: '預約清單', empty: '還沒有預約', booked: '已預約', active: '使用中', soon: '還有十分鐘', extend: '延長時間', full: '沒有空位可延長', change: '改期', cancel: '取消預約', cancelled: '已取消', overtime: '超時費用', ended: '時段已結束', closed: '場地暫停使用' }
    },
    pay: {
      cn: '付款與退款',
      states: { choose: '選擇付款方式', line: '用 LINE Pay 付款', cash: '現場付現金', checking: '正在確認', paid: '已付款', failed: '確定沒扣款', review: '請人員查這筆付款', refund: '退款處理中', refunded: '已退款', due: '還有費用沒付' }
    },
    guests: {
      cn: '活動名單',
      states: { list: '查看來賓名單', capacity: '還能邀請幾人', arrived: '誰已經到場', full: '名額已滿' }
    },
    attendance: {
      cn: '我的出勤',
      states: { today: '今天的進出時間', history: '過去的出勤', missing: '缺少進出紀錄' }
    },
    crew: {
      cn: '我的工班',
      states: { today: '今天誰到了', absent: '誰還沒到', members: '師傅名單', invite: '邀請師傅加入', paused: '已停用' }
    },
    temp: {
      cn: '發臨時碼',
      states: { new: '填名字和使用時間', share: '傳給師傅' }
    },
    me: {
      cn: '我的',
      states: { profile: '我的資料', places: '切換場所', notify: '通知設定', face: '選擇是否登記臉部', remove: '申請刪除資料', pending: '等管理員處理' }
    },
    face: {
      cn: '登記臉部',
      states: { choice: '自願登記或略過', door: '選擇登記的門', code: '出示登記碼', camera: '用門上的鏡頭登記', skip: '先不登記' }
    },
    records: {
      cn: '我的進出紀錄',
      states: { list: '查看自己的進出時間', empty: '還沒有紀錄', failed: '沒能進門' }
    }
  },
  admin: {
    home: {
      cn: '首頁',
      states: { todo: '現在要處理的事', empty: '目前沒有事', help: '門口有人求助', requests: '有人申請加入', offline: '有門沒有連線', payment: '付款對不上', doors: '每扇門的近況與最後進門的人', today: '今天發生的事' }
    },
    help: {
      cn: '門口求助',
      states: { new: '有人求助', accepted: '已接手', next: '換下一位處理', noanswer: '沒有人接', done: '已處理' }
    },
    why: {
      cn: '為什麼進不去',
      states: { search: '用姓名、電話末四碼或時間查詢', timeline: '查看原因和發生時間', early: '還沒到時間', wrongdoor: '走錯門了', expired: '通行碼過期了', used: '通行碼用過了', revoked: '通行碼已停用', extend: '延長時間', resend: '重發通行碼', allow: '開通這扇門' }
    },
    people: {
      cn: '人員',
      states: { list: '成員名單', invite: '邀請加入', soon: '快到期的人', review: '需要處理的人', vendors: '外來廠商' }
    },
    person: {
      cn: '個人資料',
      states: { doors: '能進哪些門和時段', codes: '手上的通行碼', records: '最近進出', pause: '暫停使用', revoke: '停用', resume: '恢復使用' }
    },
    requests: {
      cn: '加入申請',
      states: { pending: '等待處理', approved: '同意加入', denied: '不同意加入' }
    },
    doors: {
      cn: '門',
      states: { list: '每扇門的近況', online: '已連線', offline: '沒有連線', last: '最近進出', closed: '暫停使用', notice: '現場告示' }
    },
    remote: {
      cn: '遠端開門',
      states: { reason: '選擇或填寫理由', verify: '再次確認身分', sent: '已送出', opened: '門已打開', unknown: '沒有收到回應' }
    },
    theme: {
      cn: '門口長什麼樣',
      states: { place: '選這扇門的場所類型', choose: '選主題', door: '預覽門機', pass: '預覽手機通行碼', schedule: '設定更換主題的時段' }
    },
    codes: {
      cn: '通行碼',
      states: { list: '查通行碼', issue: '指定門和時間發碼', active: '使用中', check: '等人核對使用結果', used: '用過了', expired: '已過期', stop: '要求停用', revoked: '已確認停用', resend: '補發通行碼' }
    },
    records: {
      cn: '進出紀錄',
      states: { list: '查看進出時間', checked: '通行碼已驗證', opened: '已確認門打開', entered: '已確認進門', exit: '有出門紀錄', missing: '離開時間待查', denied: '沒能進門' }
    },
    settings: {
      cn: '設定',
      states: { place: '場所類型與加入方式', notify: '通知設定', duty: '值班表', line: 'LINE 設定', log: '操作紀錄', shifts: '排班', walkin: '現場登記方式' }
    },
    crew: {
      cn: '工班',
      states: { list: '工班名單', members: '師傅與主管', today: '今日出勤', invite: '邀請師傅' }
    },
    hours: {
      cn: '工時與打卡',
      states: { today: '今日打卡', hours: '工時表', missing: '缺少打卡紀錄', review: '核對補登時間', overtime: '加班紀錄' }
    },
    rooms: {
      cn: '房間',
      states: { list: '房間總覽', occupants: '誰住在哪一間', available: '空房', assigned: '已分房', occupied: '住宿中', dirty: '待清潔' }
    },
    stays: {
      cn: '入住與退房',
      states: { arrival: '等待入住', guests: '同房的房客', in: '已入住', extend: '辦理延住', change: '換房', out: '已退房', clean: '查看清潔單', done: '清潔完成' }
    },
    guests: {
      cn: '宿舍訪客碼規則',
      states: { time: '可來訪的時間', doors: '可進的門', limit: '可分享幾張碼' }
    },
    meetings: {
      cn: '會議室',
      states: { rooms: '會議室清單', slots: '可預約時段', booked: '已預約', full: '沒有空位' }
    },
    membership: {
      cn: '會籍與票券',
      states: { list: '會員名單', active: '使用中', expired: '已到期', renew: '續約', uses: '剩餘次數', tickets: '月票與季票' }
    },
    bookings: {
      cn: '時段與預約',
      states: { spaces: '可預約的空間', slots: '可用時段', rules: '預約規則', booked: '已預約', full: '已額滿', conflict: '預約撞期', extend: '延長', change: '改期', cancel: '取消', closed: '暫停預約' }
    },
    orders: {
      cn: '訂單與退款',
      states: { list: '訂單清單', checking: '核對付款', cash: '現場收款', paid: '已收款', missing: '已付款但還沒拿到碼', due: '未付費用', review: '審核退款', refund: '退款處理中', refunded: '已退款' }
    },
    event: {
      cn: '包場活動',
      states: { schedule: '布置到撤場的時間', conflict: '空間或時段重疊', capacity: '核對可邀請人數', list: '登錄來賓名單', arrived: '已到場名單', full: '名額已滿', close: '確認場內沒有人' }
    }
  }
};

/** 只有這些場所才有的頁（從每種場所的首頁靠按鈕走一遍得到的）；沒列的每種場所都有。圖冊照它把這裡用不到的頁分開放 */
HT.pageOnly = {
  phone: { invite: 'home dorm', stay: 'hotel', meeting: 'office', membership: 'gym cowork other', reserve: 'venue cowork', bookings: 'venue cowork', pay: 'venue gym cowork hotel other', guests: 'event', attendance: 'worksite', crew: 'worksite', temp: 'worksite' },
  admin: { crew: 'worksite', hours: 'worksite', rooms: 'hotel dorm', stays: 'hotel', guests: 'dorm', meetings: 'office', membership: 'gym cowork other', bookings: 'venue gym cowork', orders: 'venue gym cowork', event: 'event' }
};

/** 不能變的規則：t 一句話，d 補一句；src 是出處，不會出現在畫面上 */
HT.rules = [
  { t: '出門永遠不被擋', d: '沒有碼、過期、超時、還沒付錢，都能直接出去。', src: 'plain.json｜出門永遠不被擋' },
  { t: '進出用同一張碼', d: '門內有門機就刷原來那張，只有按鈕就按一下；出門不算次數。', src: 'contexts.js｜出口類型、最終決議.md｜第 19 題' },
  { t: '刷臉由自己決定', d: '不登記、或鏡頭沒認出來，改刷通行碼就好。', src: '最終決議.md｜第 20 題' },
  { t: '斷網也能用', d: '斷網前拿到、還沒過期的碼，照常能刷。', src: '最終決議.md｜第 16 題' },
  { t: '訪客不用註冊', d: '用收到的碼，在約好的時間進指定的門。', src: '雲端任務書.md｜手機第 7 點、plain.json｜受邀訪客' },
  { t: '要分開走，才各領一張', d: '家人和同房的人一起進出，刷一張就夠。', src: '最終決議.md｜第 32 題' },
  { t: '刷碼就算入住，到時間自動退房', d: '房務會收到清潔單；人還在房裡，一樣能出去。', src: '審核結果.md｜第三批・飯店退房' },
  { t: '單次碼一趟只算一次', d: '從指定的入口進來算一次，再經過可以走的樓層門都不算。', src: '最終決議.md｜第 33 題' },
  { t: '門沒開成，不算用掉', d: '查清楚以前先不能再刷；確定人沒進去，同一張碼就能再用。', src: '最終決議.md｜第 19、28 題' },
  { t: '沒人接就換下一位', d: '有人值班時，三分鐘沒人接就通知下一位，五分鐘還沒人接就照門口的告示求助。', src: '最終決議.md｜第 18、27 題' },
  { t: '不會叫人付兩次', d: '付款還在確認、或錢付了碼還沒到，都由現場的人查這筆付款。', src: '審核結果.md｜第五批・第 25 題、雲端任務書.md｜手機第 6 點' },
  { t: '可以早十分鐘進，結束時間不變', d: '用在收費的場地；時間過了，這筆預約就不能再進門。', src: '最終決議.md｜第 21 題、審核結果.md｜第三批第 6 項' },
  { t: '包場的地方不再讓別人訂', d: '從布置到撤場，包下的空間和裡面的小空間都算。', src: '最終決議.md｜第 26 題' },
  { t: '上下班時間不用猜的', d: '看當天第一次進門和最後一次出門；少一筆就找本人問清楚。', src: '審核結果.md｜第三批・打卡、最終決議.md｜第 27 題' },
  { t: '舊碼停了，才換新碼', d: '換房或手機不見時，只要有一扇門還沒停用成功，就先由現場的人顧著。', src: '最終決議.md｜第 16、18 題' }
];

/** 還要確認的事：who 是誰來確認；d 一句話寫完要確認什麼、確認前畫面先怎麼做 */
HT.unsure = [
  { who: '到門口看一次', t: '宿舍怎麼出門', d: '看門內是按鈕還是另一台門機；確認前先畫按鈕。' },
  { who: '到門口看一次', t: '螢幕會不會自己關、自己亮', d: '門 3 試過，21 秒變暗、61 秒關掉。其他門要一台一台看，也量人走多近才會亮；確認前先照 20 秒變暗、60 秒關掉、碰一下就亮來畫。' },
  { who: '到門口看一次', t: '斷網時，已經拿到的碼照常刷得進去', d: '拔掉網路，用幾支手機各刷一次，也試單次碼會不會被用兩次。' },
  { who: '到門口看一次', t: '門有沒有真的打開', d: '看每扇門能不能知道門開了、人進去了；確認前由管理員問一聲再決定。' },
  { who: '到門口看一次', t: '在後台按開門', d: '站在門口看螢幕會不會跟著換；確認前先畫「正在開門」。' },
  { who: '到門口看一次', t: '按了求助有沒有人接', d: '每扇門試按一次，看誰會收到，沒人接時門口有沒有密碼或備用鑰匙；確認前先畫一分鐘後改打值班電話。' },
  { who: '到門口看一次', t: '第一次來要掃的 QR 貼在哪裡', d: '還沒有通行碼的人，要用 LINE 掃它登記；每扇門走一趟看，確認前都寫貼在門旁。' },
  { who: '到門口看一次', t: '刷臉和卡片', d: '請幾個人到門口試，也試能不能把臉部資料刪乾淨；確認前每個人都先用通行碼。' },
  { who: '請你決定', t: '金額都是示範，要換成正式價目', d: '包場訂金 NT$ 5,000、座位 NT$ 400、單次入場 NT$ 200 都只是例子；拿到價目表再換。' },
  { who: '請你決定', t: '過期的人怎麼刷出門', d: '碼過期後手機就不顯示了，要不要留一張只能出門的碼；決定前一律直接開門讓人出去。' },
  { who: '請你決定', t: '個人資料留多久', d: '電話、進出紀錄和自拍照片各留多久；決定前畫面不寫天數。' },
  { who: '要請別人確認', t: '退款多久到帳', d: '問 LINE Pay 能不能只退一部分、幾天到帳；確認前先照退一半來畫，不寫天數。' },
  { who: '要請別人確認', t: '消防、門鎖和容納人數', d: '由合格的人到場確認；確認前畫面上的人數都是例子。' },
  { who: '要請別人確認', t: '英文和日文', d: '八套門機畫面都能換英文和日文，用字再請懂的人看一次。手機頁目前只有中文。' },
  { who: '要請別人確認', t: '現在的系統做不做得到', d: '活動名單、再住一晚、一間房發好幾張碼、每扇門各用一套主題，請工程師逐頁對過；確認前只當設計稿看。' }
];

/** 這次的設計決定：t 一句話，d 一句理由 */
HT.decisions = [
  { t: '流程和字句共用，版面各做各的', d: '每個地方要做的事一樣，長相可以完全不同；只換顏色，擺在一起會看不出差別。' },
  { t: '每套主題只有一個主角', d: '像提燈，升起來亮了是有人到，收成一片是進不去；站遠一點看形狀就懂。' },
  { t: '主線走通行碼，刷臉是選用', d: '不想登記臉的人，也能一樣順地進出。' },
  { t: '門口的字，寫給要刷碼的人看', d: '主畫面先叫人刷通行碼。登記過臉的人，站著就會認出來，不用讀字。' },
  { t: '手機的上半頁就是答案', d: '站在門口的人只想知道，現在能不能進、幾點以前能進。' },
  { t: '通行碼下面一定有一條時間', d: '早到了還是過期了、幾點能進，看一眼就知道。' },
  { t: '後台左邊是答案，右邊是證據', d: '先看到該做什麼，有疑問再看右邊的紀錄。' },
  { t: '沒有人時真的黑，一分鐘後關燈', d: '門口不刺眼也省電，有人來再亮。' },
  { t: '動畫在真的門機上跑過', d: '提燈在門 3 換了 29 次畫面，平均每秒 46\u00a0格，門 3 最多就是 49\u00a0格；停下來的畫面，跟設計稿一模一樣。' },
  { t: '能三步走完，就不做第四步', d: '走進門的人，一半以上只要走到門口、刷碼、離開；只是在說明的步驟都拿掉了。' }
];
