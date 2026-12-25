/*
 * 果凍主題（預設給宿舍）：門口住著一隻半透明的果凍，牠認得你。接著鋪其他畫面，照這十行用零件就好：
 *  1 scene('姿勢', HTML, {cls})：鋪好那個姿勢的色場，文字顏色自動跟著口味換；body('姿勢')：放果凍本人（含眨眼），一頁只放一隻。
 *  2 口味＝狀態，不當裝飾：葡萄 f-grape＝平常與選擇、萊姆 f-lime＝可以、柚子 f-yuzu＝等一下、葡萄柚 f-blood＝還不行。
 *  3 姿勢對應的狀態、佔的高度、字能放哪裡，都寫在下面 POSE 表；素材檔就是 assets/<姿勢>-bg（色場）、-jelly（去背果凍）、-blink（眨眼）。
 *  4 文字：.hd 裡放 say(行陣列, 44–60) 主句 → sub() 22px → note() 17px，最多三層。
 *  5 按鍵：.ft 裡放 keys(actions) 就會自動選：第一顆 primary＝奶凍 milk()、其他＝透明凍 water()、返回與取消＝只有字 bare()。
 *  6 密碼、房號：numpad(v)＝會吃數字的長條果凍＋十二顆按鍵；時鐘：body('clock', hands('16:20')) 指針會指到真正的時間。
 *  7 動作：boing() 壓扁彈起（所有進場）、shake() 搖頭、drop() 新口味從按下的位置滴開、rise()／pop() 字與按鍵依序進場。
 *  8 每一頁用哪個姿勢、擺哪裡都在 PLACE 表；put('姿勢', {x, y, s, flip}) 位移、縮放、鏡射，動作照樣作用在裡面那隻身上。
 *  9 重算素材：src/build.py（Blender，一個姿勢一個函式）→ src/pack.py（收成 webp）→ src/black.py（黑底版的輪廓光）。
 */
(function () {
  const A = 'themes/jelly/assets/';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── 角色：姿勢表 ─────────
   * f 口味、floor 果凍坐的地面 y（壓扁彈起的支點）、blink 眨眼補丁的位置 [左,上,寬,高]
   * 後面註解是「牠在做什麼／字可以放哪裡」 */
  const POSE = {
    idle: { f: 'grape', floor: 458 },                                      // 趴著睡，佔 y>265；字放上面
    main: { f: 'grape', floor: 540, blink: [62, 268, 148, 92] },           // 從底下探頭、抬頭看鏡頭，佔 y>262；可疊在鏡頭畫面上，肚子 y>370 放按鍵
    down: { f: 'grape', floor: 436, blink: [58, 262, 156, 90] },           // 往下看掃碼環，佔 y 228–440；字放上面
    nap: { f: 'grape', floor: 430 },                                       // 坐著睡，佔 y 292–432；字放上面（暫停使用）
    stack: { f: 'grape', floor: 418, blink: [166, 116, 70, 54] },          // 分成三塊，每塊是一個選項：y 172–260／260–338／338–416
    pin: { f: 'grape', floor: 480 },                                       // 長條 y 80–134、按鍵 y 146–399
    clockgrape: { f: 'grape', floor: 396, blink: [72, 208, 128, 76] },     // 肚子裡有時鐘（倒數、暫停），佔 y 192–398
    house: { f: 'lime', floor: 416 },                                      // 撐成一道門；門裡 x 66–206、y 190–410 放直排大字
    leap: { f: 'lime', floor: 456 },                                       // 彈起來，佔 y>200；字放 y<190
    happy: { f: 'lime', floor: 420 },                                      // 開心坐著，佔 y 232–424；字放上面（辦好了）
    call: { f: 'yuzu', floor: 404, blink: [110, 236, 124, 78] },           // 伸長脖子看著飛出去的那一滴，佔 y 210–406
    clock: { f: 'blood', floor: 396, blink: [72, 208, 128, 76] },          // 肚子裡有時鐘，眼睛看著它，佔 y 192–398（跟時間有關的不放行）
    melt: { f: 'blood', floor: 400 },                                      // 化掉了，佔 y 330–405（過期）
    shake: { f: 'blood', floor: 404 },                                     // 閉眼搖頭，佔 y 238–406（用過、停用）
    puzzled: { f: 'blood', floor: 404 },                                   // 歪頭、一眼大一眼小，佔 y 230–406（讀不懂、其他原因）
    shrug: { f: 'blood', floor: 404 },                                     // 兩手一攤、掌心朝上，左右對稱不指方向，佔 y 218–406（走錯門：我們不知道對的門在哪一邊）
    shrink: { f: 'blood', floor: 461, blink: [72, 288, 128, 76] },         // 攤在奶凍按鍵上往下看它；按鍵就是 x 22–250、y 404–461 那塊（.onbar）
    peer: { f: 'blood', floor: 480 },                                      // 整張臉湊到螢幕前看你的碼，一眼瞪大一眼瞇小，佔 y>232（讀不到）
    wall: { f: 'blood', floor: 480 },                                      // 把自己撐成一面牆擋住門口，頂邊是平的，佔 y>240（現在不能進）
    yuzupuzzled: { f: 'yuzu', floor: 404 },                                // 歪頭（不確定有沒有送到）
    yuzushake: { f: 'yuzu', floor: 404 },                                  // 閉眼用力（門推不開）
    yuzumelt: { f: 'yuzu', floor: 400 },                                   // 癱掉了（設定沒完成）
    guide: { f: 'grape', floor: 352 },                                     // 坐在按鍵上，手越過按鍵垂到 y 436，指著螢幕下方的掃碼環；按鍵只能到 x 206
    yuzuhappy: { f: 'yuzu', floor: 420 },                                  // 開心坐著的柚子版：有人收到了，但門還沒開，所以不能是綠的
    cheer: { f: 'lime', floor: 462 },                                      // 舉兩隻手歡迎，佔 y>230（通行碼放行）
    cheerclock: { f: 'lime', floor: 462 },                                 // 同上，肚子側邊多一只懷錶（訪客：有效到幾點）
    waveclock: { f: 'lime', floor: 404 },                                  // 笑著揮手送客，肚子側邊帶懷錶，佔 y 196–406（出門時超過時間）
    wave: { f: 'lime', floor: 404 },                                       // 舉一隻手，佔 y 196–406（出門時是揮別；登記好了是指著上方鏡頭）
    ajar: { f: 'lime', floor: 416 },                                       // 正在把自己撐開，門開到一半，佔 y>134（正在開門，下一張就是 house）
    doze: { f: 'lime', floor: 430 }                                        // 睡著了但是綠的：暫停中，可以直接開門出去
  };

  const DIAL = 344;                                                        // 鐘面中心的 y（隔著果凍看到的位置）

  /* ───────── 零件 ───────── */
  const E = (s) => HT.esc(s);
  const url = (n) => `url(${A}${n}.webp)`;
  /** 整張畫面：色場＋口味＋內容 */
  const scene = (pose, html, o = {}) => `<div class="sc f-${POSE[pose].f} p-${pose} ${o.cls || ''}"><i class="bg" style="background-image:${url((o.bg || pose) + '-bg')}"></i>${html}</div>`;
  /** 果凍本人；layer 是素材的層名（預設 jelly），inner 可以塞跟著牠一起彈的東西（例如時鐘指針） */
  const body = (pose, inner = '', layer = 'jelly') => {
    const p = POSE[pose], b = p.blink;
    return `<div class="jy" data-pose="${pose}" style="--floor:${p.floor}px;--dial:${DIAL}px"><img src="${A}${pose}-${layer}.webp" alt="" draggable="false">${b ? `<i class="bk" style="left:${b[0] + 40}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px;background-image:${url(pose + '-blink')}"></i>` : ''}${inner}</div>`;
  };
  /** 擺放：位移 x、y，縮放 s，flip 左右鏡射；支點是牠坐的地面，壓扁彈起仍作用在裡面那隻 */
  const put = (pose, { x = 0, y = 0, s = 1, flip = 0 } = {}, inner = '', layer = 'jelly') => `<div class="at" style="transform-origin:136px ${POSE[pose].floor}px;transform:translate(${x}px,${y}px) scale(${flip ? -s : s},${s})">${body(pose, inner, layer)}</div>`;
  /* 半形字的寬度與左邊空隙（em×100，ASCII 32–126，量自 gensenrounded-h.woff2）：英文標題要剛好塞滿版心，每一行的字墨都要貼齊左緣 */
  const WIDE = '23,40,63,61,61,99,77,35,40,40,53,61,35,38,35,38,61,61,61,61,61,61,61,61,61,61,35,35,61,61,61,54,104,66,70,67,73,63,60,73,77,35,59,71,60,88,76,79,69,79,71,64,64,76,64,94,66,61,62,40,38,40,61,57,64,61,66,54,66,60,40,62,66,32,32,63,33,98,66,64,66,66,46,51,44,65,61,90,60,60,53,40,31,40,61'.split(',');
  const BEAR = '0,9,9,4,6,3,3,9,8,8,5,4,7,5,7,3,4,9,4,4,2,4,5,5,5,4,7,7,4,4,4,7,6,1,9,5,9,9,9,5,9,9,4,9,9,9,9,5,9,5,9,7,3,8,1,3,4,2,4,10,5,6,8,1,12,5,7,4,4,4,3,4,7,6,-5,7,7,7,7,4,7,4,7,5,2,7,4,5,5,4,4,4,10,6,6'.split(',');
  const half = (ch) => ch.charCodeAt(0) - 32, latin = (t) => /^[\x20-\x7e]+$/.test(t);
  /** 一串字有多寬（em）：半形照表，假名排緊後約 .92，其他全形算 1 */
  const em = (t) => [...t].reduce((n, ch) => n + (WIDE[half(ch)] / 100 || (/[\u3040-\u30ff]/.test(ch) ? 0.92 : 1)), 0);
  /** 主句：給幾行就斷幾行；字級不超過 fs，太寬就縮到剛好塞滿版心。first＝第一行能用的寬（旁邊有齒輪時）。英文小寫矮，同一格高可以大一成 */
  const say = (lines, fs = 56, first = 228) => {
    const en = lines.every(latin), px = Math.floor(Math.min(en ? fs * 1.1 : fs, ...lines.map((l, i) => (i ? 228 : first) / (em(l) - (en ? l.length * 0.02 : 0)))));
    return `<h1 class="say" style="font-size:${px}px">${lines.map((l) => `<span${en ? ` style="margin-left:${(1.5 - BEAR[half(l)] * px / 100).toFixed(1)}px"` : ''}>${E(l)}</span>`).join('')}</h1>`;
  };
  /** 說明：先在標點（日文是全形空白）後面換行；一句還是太長，才在日文的助詞和下一個詞之間換。不會剩一個字掉下來 */
  const nb = (x) => `<span class="nb">${x}</span>`;
  const wrap = (t) => E(t).split(/(?<=，|[.,] |　)|(?=對準下方|照常可以|傳通行碼|通行碼會傳)/).map((x) => { const w = x.split(/(?<=[をにはで](?=[おご])|を(?=[一-龥]))/); return nb(w.length > 1 ? w.map(nb).join('') : x); }).join('');
  /** 外文說明一行放不下；two＝說明會排成兩行（中文看逗號）。這時標題要小一點，兩行才都留在手機擋不到的高度 */
  const long = (t) => /[a-z\u3040-\u30ff]/.test(t) && em(t) * 20 > 238, two = (t) => /，/.test(t) || long(t);
  const sub = (t, cls = '') => (t ? `<p class="sub ${cls}">${wrap(t)}</p>` : '');
  const note = (t) => (t ? `<p class="note">${wrap(t)}</p>` : '');
  /** 按鍵：奶凍（主要）、透明凍（其他）、bare（返回、取消） */
  const key = (skin) => (a, cls = '') => (a ? `<button class="bt ${skin} ${cls}" data-act="${a.act}">${skin === 'bare' ? HT.icon(/知道|^OK$/.test(a.label) ? 'check' : /取消|離開|Cancel|キャンセル/.test(a.label) ? 'x' : 'arrow-left', 'bold') : ''}<span>${E(a.label)}</span></button>` : '');
  const milk = key('milk'), water = key('water'), bare = key('bare');
  /** 兩顆並排：寬度一律照中文字分，換語言時按鍵大小不變（底圖同一份）；字長（例如「還沒有通行碼」）就收小，外文還是放不下才排兩行 */
  const pair = (list, v) => {
    const zh = HT.copy(v.id, v.ctx, { ...v.s, lang: '' }).actions.map((a) => em(a.label)), tight = zh[0] + zh[1] > 9;
    return `<div class="bts${tight ? ' tight' : ''}">${list.map((a, i) => (i ? water : milk)(a, 'short').replace('>', ` style="flex-basis:${zh[i] * (tight ? 17 : 20)}px">`).replace('を', 'を<wbr>')).join('')}</div>`;
  };
  /** 依 kind 自動選外觀：第一顆 primary 是奶凍，另一個選擇是透明凍、跟它並排，返回與取消只有字 */
  const keys = (list, v) => { const go = (list || []).filter((a) => a.kind !== 'back'), no = (list || []).filter((a) => a.kind === 'back'); return (go.length > 1 ? pair(go, v) : go.map((a) => (a.kind === 'primary' ? milk(a) : water(a))).join('')) + no.map((a) => bare(a)).join(''); };
  /** 凍在肚子裡的時鐘：指針指到 t（'HH:MM'）；有給 now 就把「還要等多久」畫成一塊，進場時指針從現在轉過去 */
  const hands = (t, now) => {
    const min = (x) => String(x).split(':').reduce((h, m) => h * 60 + +m, 0), to = min(t), gap = now ? (to - min(now) + 1440) % 1440 : 0, from = to - Math.min(gap, 180);
    const at = (m, r) => `${(Math.sin(m * Math.PI / 30) * r).toFixed(1)} ${(-Math.cos(m * Math.PI / 30) * r).toFixed(1)}`;
    const wait = gap > 0 && gap < 60 ? `<path class="wt" d="M0 0L${at(to - gap, 41)}A41 41 0 ${gap > 30 ? 1 : 0} 1 ${at(to, 41)}Z"/>` : '';
    return `<svg class="hands" viewBox="-50 -50 100 100" aria-hidden="true">${wait}${[0, 15, 30, 45].map((m) => `<circle class="tk" r="2.6" cx="${at(m, 37).split(' ')[0]}" cy="${at(m, 37).split(' ')[1]}"/>`).join('')}<path class="m" data-r="${to * 6}" data-r0="${from * 6}" style="transform:rotate(${to * 6}deg)" d="M0 3V-34"/><path class="h" data-r="${to / 2}" data-r0="${from / 2}" style="transform:rotate(${to / 2}deg)" d="M0 3V-18"/><circle class="o" r="5"/></svg>`;
  };
  const gear = (v) => (v.c.gear ? `<button class="gear" data-act="gear" aria-label="設定">${HT.icon('gear-six', 'fill')}</button>` : '');

  /* ───────── 密碼 ───────── */
  const numpad = (v) => {
    const c = v.c, cell = (i, inner, attr, cls = '') => `<button class="k ${cls}" style="--c:${i % 3};--r:${Math.floor(i / 3)}" ${attr}><span>${inner}</span></button>`;
    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, i) => cell(i, n, `data-key="${n}"`)).join('');
    return `<div class="jy loaf" style="--floor:134px"><img src="${A}pin-loaf.webp" alt="" draggable="false">${c.show ? '<b class="typed" data-show="digits"></b>' : c.sub ? `<b class="again">${E(c.sub)}</b>` : `<div class="beads">${Array.from({ length: c.dots }, (_, i) => `<i data-digit="${i}"></i>`).join('')}</div>`}</div>
      <div class="pad">${nums}${cell(9, E(c.clear), 'data-act="clear"', 'word')}${cell(10, 0, 'data-key="0"')}${cell(11, E(c.ok), 'data-act="ok"', 'word ok')}</div>`;
  };

  /* ───────── 八張關鍵畫面 ───────── */
  const clock = (v) => `<p class="date"><span data-show="date">${v.t.date}</span> <span data-show="weekday">${v.t.weekday}</span></p><b data-show="hh">${v.t.hh}</b><b data-show="mm">${v.t.mm}</b>`;
  /** 待機：只有日期與時間。時間在果凍後面，隔著牠看會被折彎（.ins 是折射後的那一份） */
  const idle = (v, more = '') => scene('idle', `<div class="clk">${clock(v)}</div>${body('idle')}<div class="ins" aria-hidden="true" data-sr><div class="clk">${clock(v)}</div></div>${more}`, { cls: 's-idle' });

  /** 有人來：鏡頭畫面鋪滿，果凍從底下探進來、抬頭跟你一起看鏡頭；肚子上是按鍵，最下面指向掃碼環。字只放在頭頂以上與果凍身上，不蓋到臉 */
  const inLow = (v) => (v.id === 'main-search' || v.id === 'reg-capture' ? v.c.sub : v.c.note);
  /* 標題兩行、說明也兩行（英文、日文才有）：四行一起收小，留在跟中文同一塊底色上，不壓到頭 */
  const mainHead = (v) => { const four = v.c.lines.length > 1 && long(v.c.sub); return `${say(v.c.lines, four ? 33 : 48, v.c.gear ? 192 : 228)}${inLow(v) === v.c.sub ? '' : sub(v.c.sub, four ? 'sm' : '')}`; };
  const mainLow = (v) => (inLow(v) ? `<p class="aim"><span>${E(inLow(v))}</span>${v.c.pct == null ? HT.icon('arrow-down', 'bold') : `<b><i data-show="pct">${v.c.pct}</i>%</b>`}</p>` : '');
  /** 語言入口：人一走近就離開待機，外國人要在這裡才換得到。寫在「對準下方」左右兩側，四種狀態同一個位置（update 不會動到） */
  const tongues = (v) => (v.c.tongues ? `<div class="tgs">${v.c.tongues.map((l) => `<button class="tg" data-act="lang" lang="${l.tag}"><span>${E(l.label)}</span></button>`).join('')}</div>` : '');
  const main = (v) => `<div class="sc f-grape s-main" data-st="${v.id}"><div class="cam">${v.cam()}</div><i class="veil"></i><div class="hd">${mainHead(v)}</div>${gear(v)}${body('main')}${v.c.actions.length > 1 ? pair(v.c.actions, v) : `<div class="bts">${water(v.c.actions[0], 'short')}</div>`}<div class="lo">${mainLow(v)}</div>${tongues(v)}</div>`;

  /** 刷臉放行：果凍撐成一道門，「請進」站在門裡的光裡。中文、日文一字一行，英文一個詞一行；整塊的中心固定在 y 267 */
  const house = (v) => {
    const t = v.c.title, w = latin(t) ? t.split(' ') : [...t], px = Math.floor(Math.min(w.length > 2 ? 58 : 97, 134 / Math.max(...w.map(em))));
    return scene('house', `${body('house', '<canvas class="fr" width="704" height="1080"></canvas>')}<h1 class="door" style="font-size:${px}px;top:${Math.round(267 - px * 0.49 * w.length)}px">${w.map((x) => `<span>${E(x)}</span>`).join('')}</h1><div class="mat">${v.c.name ? `<p>${E(v.c.name)}</p>` : ''}<p>${wrap(v.c.sub)}</p></div>`, { cls: 's-house' });
  };
  /** 通行碼放行：手機擋住下半，字全部在上面。可以進的都是笑眼舉雙手，出門都是揮手；跟時間有關的多一只懷錶（訪客指著有效到幾點、超過時間指著現在） */
  const PASS = { 'pass-visitor': ['cheerclock', {}], 'exit-pass': ['wave', { y: 58 }], 'exit-overtime': ['waveclock', { y: 58 }] };
  const leap = (v) => {
    const [p, at] = PASS[v.id] || ['cheer', {}], t = v.id === 'pass-visitor' ? v.s.until : v.t.time;
    return scene(p, `<div class="hd">${say(v.c.lines, v.c.lines.length > 1 ? 60 : two(v.c.sub) ? 88 : 108)}<p class="sub two">${v.c.name ? `<span>${E(v.c.name)}${v.c.note ? `<em>${E(v.c.note)}</em>` : ''}</span>` : ''}<span>${wrap(v.c.sub)}</span></p></div>${put(p, at, /clock/.test(p) ? hands(t) : '')}`, { cls: 's-leap' });
  };

  /** 不放行：九種原因九個剪影，遮掉文字、變成黑白也分得出來。字在上面（手機擋不到），下一步在最下面 */
  const REJECT = {
    'reject-qr': ['melt', { s: 1.36, y: -8 }],                               // 過期：化掉，攤滿整個寬度
    'reject-used': ['shake', { s: 0.4, y: -62 }],                            // 用過了：只剩一小口
    'reject-revoked': ['shake', {}],                                         // 停用：閉眼搖頭
    'reject-wrongdoor': ['shrug', {}],                                       // 走錯門：兩手一攤，不指方向
    'reject-unknown': ['peer', { y: -13 }],                                  // 讀不到：湊到螢幕前看（往上一點，大眼睛不要貼著按鍵）
    'reject-face': ['shrink', {}],                                           // 還沒開通：攤在按鍵上看著它
    'reject-gen': ['wall', {}],                                              // 不能進：變成一面牆
    'reject-time': ['clock', { y: -1 }],                                     // 還沒到：肚子裡的時鐘轉到可以進門的時間
    'reject-late': ['clock', { x: 62, y: -1 }]                               // 已經過了：跟著時間往右邊走掉
  };
  /** 時間就是答案：時間最大，前面一行說怎麼了，後面一行說下一步 */
  const timeHead = (v, t) => { const c = v.c, rest = c.big && c.sub.startsWith(c.big) ? c.sub.slice(c.big.length).trim() : c.sub; return `${say([c.title], 46)}<b class="when${c.big ? '' : ' gone'}">${E(t)}</b><p class="sub">${wrap(rest)}</p>`; };
  const reject = (v) => {
    const [p, at] = REJECT[v.id] || REJECT['reject-gen'], c = v.c, t = v.id === 'reject-time' ? c.big : v.id === 'reject-late' ? v.s.until || v.t.time : '';
    const head = t ? timeHead(v, t) : `${say(c.lines, two(c.sub) ? 48 : 58)}${sub(c.sub)}`;
    return scene(p, `<div class="hd">${head}</div>${put(p, at, t ? hands(t, c.big && v.t.time) : '')}<div class="ft">${p === 'shrink' ? `<button class="bt onbar" data-act="${c.actions[0].act}"><span>${E(c.actions[0].label)}</span></button>` : keys(c.actions)}</div>`, { cls: `s-reject r-${p}` });
  };

  /** 選單：果凍分成幾塊疊成一落，每一塊是一個選項；最上面那隻往下看著它們。三塊與兩塊各有一張圖 */
  const slabs = (list, y = 0) => `<div class="stk n${list.length}" style="top:${y}px"><i class="sl mini"><i class="bk" style="left:${166 + 40}px;top:0;width:70px;height:54px;background-image:${url('stack-blink')}"></i></i>${list.map((h, i) => h.replace('$', `sl s${list.length === 2 && i ? 2 : i}`)).join('')}</div>`;
  const pick = (v) => scene('stack', `<div class="hd">${say(v.c.lines, 48)}</div>${slabs(v.c.items.map((a) => `<button class="$" data-act="${a.act}"><span>${E(a.label)}${a.value ? `<em>${E(a.value)}</em>` : ''}</span></button>`))}<div class="ft">${keys(v.c.actions)}</div>`, { cls: 's-help' });
  /** 套用前確認：兩塊寫著選了什麼，疊在「套用」上面 */
  const confirm = (v) => scene('stack', `<div class="hd">${say(v.c.lines, 45)}</div>${slabs(v.c.rows.map((r) => `<p class="$"><span><em>${E(r[0])}</em>${E(r[1])}</span></p>`), -66)}<div class="ft">${keys(v.c.actions)}</div>`, { cls: 's-help s-sure' });
  /** 沒有通行碼：步驟在上，果凍坐在按鍵上，手越過按鍵指著螢幕下方的掃碼環 */
  const visitor = (v) => scene('guide', `<div class="hd">${say(v.c.lines, 48)}<ol class="stps">${v.c.steps.map((s, i) => `<li><b>${i + 1}</b><span>${wrap(s)}</span></li>`).join('')}</ol></div><div class="ft">${keys(v.c.actions)}</div>${put('guide')}`, { cls: 's-visitor' });

  const pin = (v) => scene('pin', `<div class="hd">${say(v.c.lines, 44)}</div>${numpad(v)}<div class="ft">${keys(v.c.actions)}</div>`, { cls: 's-pin' });

  /** 通知中：分出一小滴去找人，自己伸長脖子看著它 */
  const dropy = (cls) => `<div class="jy ${cls}" style="--floor:236px"><img src="${A}call-drop.webp" alt="" draggable="false"></div>`;
  const call = (v) => scene('call', `<div class="hd">${say(v.c.lines, 54)}${sub(v.c.sub)}</div>${body('call')}${dropy('dropy')}<div class="ft">${keys(v.c.actions)}</div>`, { cls: 's-call' });

  /** 字在上、一隻果凍在下、按鍵在底；姿勢與位置查 PLACE */
  const PLACE = {
    'exit-idle': ['down', {}], 'scanning': ['down', {}], 'lk-wait': ['ajar', {}], 'usb_wait': ['down', {}],
    'reg-scan': ['down', { y: -26, s: 0.96 }], 'reg-choice': ['down', { y: -34, s: 0.72 }], 'reg-pass': ['wave', { y: 26 }],
    'call-accepted': ['yuzuhappy', { y: -14 }], 'usb_done': ['happy', { y: -16 }],
    'call-noanswer': ['call', { y: -52, s: 0.86, flip: 1 }],                 // 那一滴自己回來了，癱在腳邊
    'call-unknown': ['yuzupuzzled', { y: 4 }], 'lk-down': ['yuzushake', { x: 44 }], 'usb_fail': ['yuzumelt', { y: -48, s: 1.12 }],
    'ud-idle': ['nap', { y: 10 }], 'ud-idle-hotel': ['nap', { y: -40 }], 'ud-na': ['nap', { y: -22 }]
  };
  const langs = (v) => (v.c.langs ? `<div class="langs">${v.c.langs.map((l) => `<button class="bt water short" data-act="lang"><span>${E(l)}</span></button>`).join('')}</div>` : '');
  /** 沒有人時會一直亮著的畫面：跟待機同一種畫法，全黑、只留字與輪廓光（素材是 <姿勢>-rim，由 src/black.py 產生） */
  const NIGHT = /^(exit-idle|ud-idle|ud-exit-idle|ud-idle-hotel)$/;
  const plain = (v) => { const [p, at] = PLACE[v.id] || ['down', {}], night = NIGHT.test(v.id); return scene(p, `<div class="hd">${say(v.c.lines, long(v.c.sub) ? 48 : 54)}${sub(v.c.name)}${sub(v.c.sub)}${note(v.c.note)}</div>${put(p, at, '', night ? 'rim' : 'jelly')}${v.id === 'call-noanswer' ? dropy('fell') : ''}<div class="ft">${keys(v.c.actions, v)}${langs(v)}</div>`, { cls: `s-${v.fam}${night ? ' night' : ''}` }); };
  /** 出口暫停：先看到的是「可以直接開門出去」，暫停使用退成上面一行小字；果凍還在睡，口味是綠的 */
  const wayout = (v) => { const t = [...v.c.sub], h = Math.ceil(t.length / 2); return scene('doze', `<div class="hd"><p class="sub">${E(v.c.title)}</p>${say([t.slice(0, h).join(''), t.slice(h).join('')], 57)}</div>${put('doze', { y: 10 }, '', 'rim')}`, { cls: 's-wayout night' }); };
  /** 倒數：剩多久最大，「後可以再輸入」緊跟在下面。密碼先暫停＝肚子裡的鐘一起倒數；輸錯太多次＝牠先睡一下 */
  const cool = (v) => {
    const p = v.id === 'lk-locked' ? 'nap' : 'clockgrape', at = p === 'nap' ? { y: -22 } : { y: 18, s: 0.79 }, left = v.c.big.split(':').reduce((m, x) => m * 60 + +x, 0);
    return scene(p, `<div class="hd">${em(v.c.title) > 8 ? say(v.c.lines, 36) : say([v.c.title], 46)}<b class="when" data-show="mmss">${E(v.c.big)}</b><p class="sub">${E(v.c.unit)}</p><p class="also">${wrap(v.c.sub)}</p></div>${put(p, at, p === 'nap' ? '' : `<i class="pie" style="--p:${left / 60}"></i>`)}<div class="ft">${keys(v.c.actions)}</div>`, { cls: 's-cool' });
  };
  /** 螢幕亮度：果凍多高就有多亮；按哪個高度，牠就長到那裡（--lv：最暗 0、最亮 1，sync 裡給） */
  const bright = (v) => scene('down', `<div class="hd">${say(v.c.lines, 48)}</div><div class="tall">${body('down')}</div><b class="pct"><i data-show="bl">${v.c.value}</i>%</b><div class="lv">${v.c.levels.map((n) => `<button data-act="bl-set" data-val="${n}" aria-label="${n}%"><i></i></button>`).reverse().join('')}</div><div class="ft">${keys(v.c.actions)}</div>`, { cls: 's-bright' });

  const RENDER = {
    idle: (v) => (v.id === 'exit-idle' ? plain(v) : idle(v, `${v.c.note ? `<p class="float">${wrap(v.c.note)}</p>` : ''}${langs(v)}`)),
    main,
    wait: plain,
    pass: (v) => (v.id === 'pass-face' ? house(v) : v.id === 'reg-pass' ? plain(v) : leap(v)),
    reject,
    menu: (v) => (v.c.steps ? visitor(v) : v.c.rows ? confirm(v) : pick(v)),
    keypad: pin,
    cool,
    status: (v) => (v.c.tone === 'wait' ? call(v) : plain(v)),
    reg: (v) => (v.id === 'reg-capture' ? main(v) : plain(v)),
    closed: (v) => (v.id === 'ud-exit-idle' ? wayout(v) : plain(v)),
    slider: bright
  };

  /* ───────── 動作 ───────── */
  /** 壓扁彈起：高度從 from 開始，衝過頭再收回來，寬度反向變化（體積不變）。支點是果凍的地面 */
  const boing = (el, { from = 0.25, ms = 820, delay = 0, waves = 2.1, damp = 5.2, lift = 0 } = {}) => {
    if (!el || calm()) return;
    const n = 36, kf = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, e = Math.exp(-damp * t) * Math.cos(waves * 2 * Math.PI * t), y = 1 + (from - 1) * e, x = 1 + (1 / Math.sqrt(Math.max(0.25, y)) - 1) * 0.62;
      kf.push({ transform: `translateY(${(lift * e).toFixed(2)}px) scale(${x.toFixed(4)},${y.toFixed(4)})` });
    }
    return el.animate(kf, { duration: ms, delay, fill: 'backwards', easing: 'linear' });
  };
  /** 時鐘從現在轉到可以進門的時間 */
  const spin = (el, delay = 0) => el.querySelectorAll('.hands [data-r]').forEach((h) => h.animate([{ transform: `rotate(${h.dataset.r0}deg)` }, { transform: `rotate(${h.dataset.r}deg)` }], { duration: 1150, delay, easing: 'cubic-bezier(.5,0,.2,1.12)', fill: 'backwards' }));
  /** 搖頭：以地面為支點左右歪，越來越小 */
  const shake = (el, delay = 0) => el && !calm() && el.animate([0, -8, 7, -5, 3.5, -1.5, 0].map((d) => ({ transform: `skewX(${d}deg)` })), { duration: 760, delay, easing: 'ease-in-out' });
  /** 新口味滴下來化開：從 (x,y) 往外擴 */
  const drop = (el, x, y, ms = 460) => el.animate([{ clipPath: `circle(6px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.ceil(Math.hypot(Math.max(x, 272 - x), Math.max(y, 480 - y))) + 8}px at ${x}px ${y}px)` }], { duration: ms, easing: 'cubic-bezier(.32,.72,.24,1)', fill: 'backwards' });
  /** 文字與按鍵進場：往上浮一點點，依序 */
  const rise = (els, delay = 0, gap = 60, dy = 14) => els.forEach((e, i) => e && e.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, delay: delay + i * gap, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' }));
  /** 按鍵進場：一顆一顆彈出來 */
  const pop = (els, delay = 0, gap = 45) => els.forEach((e, i) => e && e.animate([{ transform: 'scale(.4,.3)', opacity: 0 }, { transform: 'scale(1.08,.94)', opacity: 1, offset: 0.5 }, { transform: 'scale(.97,1.04)', offset: 0.74 }, { transform: 'none' }], { duration: 460, delay: delay + i * gap, easing: 'ease-out', fill: 'backwards' }));

  /* 撐開成門的逐格（招牌動作）：先載好，放行時播一次 */
  const FR = Array.from({ length: 9 }, () => null);
  const warm = () => { if (!FR[0]) FR.forEach((_, i) => { FR[i] = Object.assign(new Image(), { src: `${A}open${i}-jelly.webp` }); }); };
  const open = (st, delay, first = 0, step = 42) => {                       // first＝從第幾格開始：門已經半開就接著開
    const c = st.querySelector('.fr'), im = st.querySelector('.jy>img');
    if (!c || !FR[0] || FR.some((f) => !f.complete || !f.naturalWidth)) return boing(st.querySelector('.jy'), { from: first ? 0.8 : 0.3, delay });
    const g = c.getContext('2d'); let i = -1; im.style.visibility = 'hidden'; c.style.display = 'block';
    const t0 = performance.now() + delay;
    const tick = (now) => {
      const k = Math.min(FR.length, first + Math.max(0, Math.floor((now - t0) / step)));
      if (k >= FR.length) { im.style.visibility = ''; c.style.display = 'none'; return boing(st.querySelector('.jy'), { from: 0.985, ms: 700, waves: 1.6, damp: 4 }); }
      if (k !== i) { i = k; g.clearRect(0, 0, c.width, c.height); g.drawImage(FR[k], 0, 0, c.width, c.height); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  let tap = [136, 330];                                   // 最後按下的位置：新口味從那裡滴開
  const $ = (el, s) => [...el.querySelectorAll(s)];

  const transition = (old, el, from, to, v) => {
    if (calm()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); return 170; }
    const fam = v.fam, jy = $(el, '.jy'), was = old.querySelector('.jy');
    const sameField = old.querySelector('.f-grape') && el.querySelector('.f-grape');
    /* 舊的那隻先往下蹲，新的從同一個地方彈起來，看起來是同一隻 */
    const crouch = (ms = 130) => was && was.animate([{ transform: 'none' }, { transform: 'scale(1.16,.62)' }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
    if (fam === 'pass') {
      const going = from === 'lk-wait' && el.querySelector('.fr');          // 門已經開到一半：接著往上撐開，不關起來重來，也不用擦除（兩邊同色）
      if (going) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, fill: 'backwards' });
        jy[0].animate([{ transform: 'scale(1.05,.68)' }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.3,.8,.4,1)', fill: 'backwards' });
      } else { crouch(); drop(el, 136, 360, 520); }
      if (el.querySelector('.fr')) { open(el, going ? 0 : 110, going ? 4 : 0); $(el, '.door span').forEach((s, i) => s.animate([{ transform: `translateY(${-46 / 97}em) scale(.9,1.2)`, opacity: 0 }, { transform: 'translateY(4px) scale(1.06,.92)', opacity: 1, offset: 0.62 }, { transform: 'none' }], { duration: 460, delay: 430 + i * 110, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' })); rise($(el, '.mat p'), 700, 70); return 640; }
      boing(jy[0], { from: 0.16, ms: 980, delay: 120 }); rise($(el, '.hd>*'), 220, 70, 26); return 640;
    }
    if (fam === 'reject') {
      crouch(); drop(el, 136, 360, 460); boing(jy[0], { from: 1.5, ms: 620, delay: 60, waves: 1.4 }); el.querySelector('.hands') ? spin(el, 480) : shake(jy[0], 520);
      rise($(el, '.hd>*'), 160, 70); pop($(el, '.ft .bt'), 380); return 560;
    }
    if (fam === 'main') {                                   // 醒來：鏡頭亮起，牠從底下彈上來
      old.querySelectorAll('.clk,.hd').forEach((e) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }));
      crouch(110); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 230, delay: 90, fill: 'backwards' });
      boing(jy[0], { from: 0.42, ms: 900, delay: 130 }); rise($(el, '.hd>*'), 200, 60, -16); pop($(el, '.bts .bt'), 330); rise($(el, '.lo>*,.tg'), 560); return 330;
    }
    if (fam === 'idle' || fam === 'closed') {               // 回去睡：慢慢攤平
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out', fill: 'backwards' });
      jy[0] && jy[0].animate([{ transform: 'scale(.94,1.22)' }, { transform: 'scale(1.03,.93)', offset: 0.5 }, { transform: 'scale(.995,1.015)', offset: 0.78 }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' });
      return 430;
    }
    if (el.querySelector('.stk')) {                         // 分成幾塊：一塊一塊落下來疊好，小隻最後跳上去
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'backwards' }); crouch();
      ['.s2', '.s1', '.s0', '.mini'].forEach((s, i) => { const e = el.querySelector(s); e && e.animate([{ transform: `translateY(${-150 - i * 30}px) scale(.92,1.12)`, opacity: 0 }, { transform: 'translateY(0) scale(1.06,.80)', opacity: 1, offset: 0.52 }, { transform: 'scale(.98,1.06)', offset: 0.74 }, { transform: 'none' }], { duration: 560, delay: 40 + i * 85, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'backwards' }); });
      rise($(el, '.hd>*,.ft>*'), 120); return sameField ? 260 : 330;
    }
    if (fam === 'keypad') {                                 // 那幾塊再分成十二顆
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'backwards' });
      if (/keypad/.test(HT.screens[from] && HT.screens[from].fam)) { v.id === 'pin-error' && shake(jy[0], 60); return 190; }
      const pad = el.querySelector('.pad'); pad && (pad.classList.add('in'), setTimeout(() => pad.classList.remove('in'), 830));
      const d = (e) => Math.hypot(e.offsetLeft + 35 - tap[0], e.offsetTop + 29 - tap[1]);
      $(el, '.k').sort((a, b) => d(a) - d(b)).forEach((e, i) => pop([e], 60 + i * 26)); boing(jy[0], { from: 0.3, delay: 120, ms: 760 }); rise($(el, '.hd>*'), 60); return 240;
    }
    if (sameField) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'backwards' }); else drop(el, tap[0], tap[1], 460);
    const fly = el.querySelector('.dropy'), fell = el.querySelector('.fell>img');
    if (fell) fell.animate([{ transform: 'translate(0,-150px) scale(.8,1.5)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.55, easing: 'ease-out' }, { transform: 'scale(1.14,.7)', offset: 0.7 }, { transform: 'scale(.97,1.1)', offset: 0.85 }, { transform: 'none' }], { duration: 720, delay: 300, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'backwards' });   // 那一滴自己掉回來
    if (fly) fly.animate([{ transform: 'translate(-30px,104px) scale(.35)', opacity: 0 }, { transform: 'translate(2px,-24px) scale(.86,1.16)', opacity: 1, offset: 0.6 }, { transform: 'translate(0,5px) scale(1.08,.93)', offset: 0.82 }, { transform: 'none' }], { duration: 760, delay: 380, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' });   // 小滴從頭頂彈出去
    crouch(); boing(jy[0], { from: 0.35, delay: 110 }); rise($(el, '.hd>*'), 140); pop($(el, '.ft .bt'), 320); return sameField ? 260 : 480;
  };

  HT.theme({
    id: 'jelly',
    name: '果凍',
    about: {
      world: '門口住著一隻半透明的果凍，牠認得你。',
      hero: '同一隻果凍承載所有狀態：趴著睡（待機）、從底下探頭看鏡頭（有人來）、把自己撐成一道門（刷臉放行）、舉起雙手（通行碼放行）、揮手（出門）、時鐘凍在肚子裡（跟時間有關的都是）、分成幾塊（選單，每塊是一個選項）、變成按鍵（密碼）、分出一小滴去找人（通知）、身高就是亮度（設定）。不能進的九種原因是九個剪影：化掉、只剩一小口、搖頭、攤手、湊近看、變成牆、攤在按鍵上、等時鐘、跟著時間走掉。眼睛、時鐘、密碼珠都是「凍在裡面」的。',
      material: 'Blender 算的凝膠：折射、越厚越濃的吸收、內部散射，左上柔光＋後上逆光，底部有透出來的光斑；主要按鍵是不透明的奶凍。平常是葡萄口味，有結果才換：萊姆＝可以進出或辦好了、柚子＝等一下或再試一次、葡萄柚＝不能進。',
      type: '源泉圓體 900：筆畫末端是圓的，跟果凍同一種邊緣；大字當圖像，待機時間拆成上下兩行，隔著果凍會被折彎。',
      layout: '字在上、果凍在下，果凍一定很大、可以出血；手機會擋住下半，所以結果與下一步都在上面。答案是時間的時候，時間最大。沒有人的時候（待機、出口待機、暫停使用）整面全黑，只留字與輪廓光。',
      keys: '奶凍＝這頁最該按的，一頁最多一顆；透明凍＝其他選擇；返回只有字。按下去整塊變矮變寬，中間凹下去，疊在上面的也會跟著沉。',
      motion: '壓扁彈起：每次換頁舊的先蹲下，新的從同一個地方彈起來；放行時逐格撐開成一道門。新口味從按下的位置滴開。',
      fit: '宿舍、共享空間、親子與包場活動：天天見面的地方需要一個會認人的門口。正式的辦公室與工地較不適合。'
    },
    swatch: ['#8E1360', '#7D26FF', '#14C486', '#FF6F59'],
    glow: '#ff5fb8',
    render: (v) => (RENDER[v.fam] || plain)(v),
    mount: (el, v) => {
      if (v.fam === 'main' || v.fam === 'wait') warm();
      const poke = (e) => {
        const r = el.getBoundingClientRect(), k = 272 / r.width; tap = [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
        if (e.target.closest('[data-act],[data-key]')) return;
        const j = el.querySelector('.jy'); j && tap[1] > 190 && boing(j, { from: 0.86, ms: 900, waves: 3, damp: 4.4 });   // 戳牠一下會抖
      };
      el.addEventListener('pointerdown', poke);
      if (v.fam === 'idle') lens(el);
      return () => el.removeEventListener('pointerdown', poke);
    },
    /** 有人來的四種狀態同一頁原地變化：只換字，果凍用動作回應 */
    update: (el, v, from) => {
      if (v.fam !== 'main' || !HT.screens[from] || HT.screens[from].fam !== 'main') return false;
      const hd = el.querySelector('.hd'), lo = el.querySelector('.lo'), j = el.querySelector('.jy');
      hd.innerHTML = mainHead(v); lo.innerHTML = mainLow(v); el.querySelector('.s-main').dataset.st = v.id;
      if (!calm()) { rise([...hd.children], 0, 50, -10); rise([...lo.children], 60); v.id === 'main-unrec' ? shake(j) : boing(j, { from: v.id === 'main-aligned' ? 1.1 : 0.9, ms: 700 }); }
      return true;
    },
    transition,
    /** 亮度的珠子、倒數的鐘面；每按一個數字，長條果凍吞一下 */
    sync: (el, v) => {
      const lv = v.c.levels; if (lv) el.style.setProperty('--lv', Math.max(0, (v.s.bl - lv[0]) / (lv[lv.length - 1] - lv[0])));
      el.querySelectorAll('.lv button').forEach((b) => b.classList.toggle('on', +b.dataset.val <= v.s.bl));
      const pie = el.querySelector('.pie'); if (pie && v.left != null) pie.style.setProperty('--p', Math.min(1, v.left / 60));
      const n = v.s.digits.length, l = el.querySelector('.loaf'); if (!l) return;
      if (l.dataset.n !== undefined && +l.dataset.n !== n) boing(l, { from: n > +l.dataset.n ? 1.16 : 0.9, ms: 420, waves: 1.5 });
      l.dataset.n = n;
    },
    passCard
  });

  /* ───────── 待機的折射：時間隔著果凍看會被折彎 ───────── */
  function lens(el) {
    const go = () => { const L = HT.jellyLens, i = el.querySelector('.ins'); if (!L || !i) return; i.style.webkitMaskImage = i.style.maskImage = `url(${L.mask})`; i.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute"><filter id="jl-lens" x="0" y="0" width="272" height="480" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-color="#808080" result="z"/><feImage href="${L.map}" x="0" y="240" width="272" height="240" preserveAspectRatio="none" result="m"/><feMerge result="d"><feMergeNode in="z"/><feMergeNode in="m"/></feMerge><feDisplacementMap in="SourceGraphic" in2="d" scale="63.75" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`); i.classList.add('on'); };
    if (HT.jellyLens) return go();
    const s = document.createElement('script'); s.src = A + 'lens.js'; s.onload = go; document.head.append(s);
  }

  /* ───────── 手機上的通行證 342×452 ─────────
   * 能用的狀態：果凍從後面抱著一塊奶凍，QR 就在奶凍上；不能用的狀態：由果凍的姿勢接手那塊位置 */
  function passCard(p) {
    const S = { ok: ['cardlime', 'lime'], offline: ['cardlime', 'lime'], soon: ['cardyuzu', 'yuzu'], early: ['cardyuzu', 'yuzu'], in: ['happy'], preparing: ['call'], expired: ['melt'], used: ['shake'], paused: ['shake'] }[p.state] || ['wall'];
    const head = `<div class="pc-hd"><p class="pc-door"><span><b>${p.esc(p.door)}</b>${p.esc(p.place)}</span><b>${p.esc(p.name)}</b></p>${p.big && p.sub.startsWith(p.big) ? `<p class="pc-sub">${p.esc(p.title)}</p><h1>${p.esc(p.big)}<small>${p.esc(p.sub.slice(p.big.length).trim())}</small></h1>` : `<h1>${p.esc(p.title)}</h1><p class="pc-sub">${p.esc(p.sub)}</p>`}</div>`;
    /* 共用的 HT.qrSVG 已經含四周 4 格留白，這裡只把它放在奶凍上 */
    if (p.qr) return `<div class="pc f-${S[1]}" style="background-image:${url(S[0])}">${head}<div class="pc-qr">${p.qr}</div></div>`;
    return `<div class="pc off f-${POSE[S[0]].f}" style="background-image:${url(S[0] + '-bg')}">${head}<div class="pc-jy pc-${S[0]} pc-${p.state}"><img src="${A}${S[0]}-jelly.webp" alt=""></div></div>`;
  }
})();
