/* 光門：一面灰泥牆、一扇門、一道光。主角是門縫的光，「門開多大」就是狀態；光照到哪裡，下一步就在哪裡，一張畫面只有一個亮區。
 * 亮暗規則（分配新畫面照這條）：需要你動手的頁是亮的（選、輸入、站進光裡、調亮度、走進去），門替你做事或在等的頁是暗的（讀取、開門、通知、冷卻、不放行），暗頁裡只有「下一步」那塊石頭被照亮；
 *   掛著等人的頁（idle*、exit-idle、暫停使用）是真黑，只留必要的亮點。
 * 每種結果的光（底圖名）：idle 一道縫＝待機｜main 光柱直通鏡頭＝請看這裡（mainn 收窄＝沒認出來，main_cut 光斷成下半截＝沒網路、往下看）｜open 整扇門開＝刷臉放行、出門｜openq 光鋪到腳邊＝刷碼放行
 *   不放行：reject 門縫還很窄＋刻痕透光的時刻＝還沒到時間｜rj_late 光正在收、只剩牆腳＝過期｜rj_shut 門關死只剩門框＝用過、停用、沒開通｜rj_next 光從隔壁那扇來＝走錯門｜rj_dash 光斷成幾截＝讀不到｜reject 沒有時刻＝其他原因
 *   help／steps2／steps4 台階＝選單與步驟，最下面一級是按鍵｜pin 照亮鍵盤＝輸入｜wait 光從門框漏出＝等待（wait_ok 光滿出來＝收到了，wait_half 只亮一邊＝不確定，half 爬到一半停了＝沒人接、沒完成，jam 歪的楔形＝門卡住）｜floor 光鋪到掃碼環＝手機放下面｜crack 開了四分之一＝正在開門
 * 零件函式：wall(底圖)｜couplet(v,{right,top 或 bottom}) 直排門聯標題｜heading(v,'lt') 橫排標題｜stone(動作,'a|b|A|B|r|c','lt|st') 石塊按鍵｜back(v) 右上返回
 *   carved('15:45') 待機刻在牆上的時間｜glyphs('17:00',y,'big') 發光的大數字（真的字，一格一個）｜tongues(v) 主畫面地上的語言鍵｜doors(n) 輸入位數｜keys(v) 十二鍵｜mirror(v) 鏡頭｜aim(v) 地上的「對準下方」｜fold(句子,幾個字) 折行。新畫面＝wall＋標題＋stone，加進 FAM。
 * class：.lt 暗處的字（米白）、.st 亮處的字（深藍），先看字落在亮區還是暗區再選，不另外挑色；一行字要整行在同一邊，不可以一半亮一半暗；.stone／.key 石塊、.dn 壓下去的底圖、.breath 會呼吸的疊層
 * 座標：各底圖的亮區暗區寫在 POSE，石塊寫在 STONE。按鍵只用底圖裡已經有的石塊，不用 CSS 畫框。
 * 底圖：src/lightset.py 用 Blender 算；rj_*、wait_*、steps*、two、half、jam、crack、floor* 是 src/variants.py 把同一批線性光加減出來的，不必重算 Blender。
 * 換語言：底圖三種語言盡量同一張，中文的位置不動。英文一個字一行往下疊，就是英文的門聯（立在光旁邊、門框裡、門裡的光中）；單獨一個長字（Checking、Opening、Goodbye）縮到放得進同一邊。
 *   日文照中文直排，QR 站著。couplet 的 o.en／o.ja 是那個語言自己的框；字級由 big() 照框的大小算，不用一頁一頁調。英文的 main-aligned 與 reg-capture 光柱要收窄才放得下字（theme.css 的 --slim）。
 * 鏡頭：在門機上是墊在最底下的另一層彩色畫面，上面只能蓋半透明的東西（.me::after：上緣是光、往下摻一點灰藍），不可以調色或混色。
 * 換頁：舊的光先收，連續圖播出石塊推出、光打開；回待機是倒著播。--u（0→1）是光走到哪裡，字的出場掛在 --u 上，不另外寫時間。 */
(function () {
  const A = HT.base + 'themes/lightdoor/assets/';
  const e = HT.esc;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── 姿勢表：seq＝換頁連續圖，n＝格數，ms＝時間，to＝連續圖只播到第幾成 ───────── */
  const SHUT = { seq: 'reject', n: 12, ms: 700 };
  const POSE = {
    shade: {},                                       // 整面暗牆，地面線 y=396。到處都用 lit
    idle: {},                                        // 門縫在右 x224–236，牆的左邊全暗。地面 y>396 也是暗的
    main: { seq: 'main', n: 12, ms: 620 },           // 光柱 x121–236、y0–324，直通上方鏡頭；左邊 x<110 是暗區；石塊 a（暗）b（亮）
    mainn: { ms: 420 },                              // 同上但光柱收窄成 x158–236：沒認出來、要不要登記用，左邊多出放說明的位置
    open: { seq: 'open', n: 16, ms: 760 },           // 門全開：亮區 x68–236、y44–396（字用 sha）；四周是亮起來的牆
    openq: { seq: 'openq', n: 16, ms: 820 },         // 低頭看：亮區 x40–250、y0–200（字用 sha，全部在 y<187）；下半是鋪到腳邊的光
    crack: { seq: 'open', n: 16, ms: 520, to: .2 },  // 門開了四分之一：亮區 x187–236；左邊 x<175 是暗區。接著播 open 就是門繼續打開
    reject: SHUT, rj_late: SHUT, rj_shut: SHUT, rj_next: SHUT, rj_dash: SHUT, rj_none: SHUT,   // 上方 y<200 全暗（字用 lit）；石塊 r 被照亮。rj_shut 的門框內是 x38–234、y26 以下
    help: { seq: 'help', n: 14, ms: 760 }, lang: { seq: 'help', n: 14, ms: 760 },           // 三級台階，亮區 x20–200（字用 sha）；右邊 x>218 是暗的，放返回與編號
    steps2: { ms: 620 }, steps4: { ms: 620 },        // 兩級（上緣 y136、280）與四級（上緣 y112、190、268、346），最下面都到 y424
    pin: { seq: 'pin', n: 14, ms: 720 },             // 上方 y<120 暗（字用 lit）＋八道小門（pin_top 蓋掉小門）；下方十二塊石頭全亮（字用 sha）
    two: { ms: 460 }, half: { ms: 620 }, jam: { ms: 460 },   // 牆全暗，只有石塊 B 在光裡、A 在暗處；字用 lit，y<316
    wait: { ms: 760 }, wait_ok: { ms: 620 }, wait_half: { ms: 620 }, wait_bare: { ms: 760 },   // 門關著、光從門框漏出來：門內 x46–226、y54–390 全暗（字用 lit）；石塊 c 是門前踏石（wait_bare 沒有踏石）
    floor0: { ms: 760 }                              // 低頭看：牆 y<196 全暗（字用 lit），一條光從牆腳鋪到正下方的掃碼環
  };

  /* ───────── 石塊表：x y w h 是石塊正面；dn 是按下去的底圖、crop 是要換掉的範圍（含影子，不可蓋到字）；沒有 dn 的用 CSS 內影（.sunk） ───────── */
  const STONE = {
    a: { x: 22, y: 324, w: 90, h: 56, dn: 'main_p', crop: [6, 316, 118, 440] },
    b: { x: 124, y: 324, w: 126, h: 56, dn: 'main_p', crop: [118, 306, 272, 440] },
    A: { x: 22, y: 322, w: 91, h: 58 },              // 跟 a、b 同一個位置，用在底圖不是 main 的頁
    B: { x: 124, y: 322, w: 108, h: 58 },
    r: { x: 22, y: 318, w: 228, h: 58 },
    c: { x: 76, y: 412, w: 120, h: 52, dn: 'wait_p', crop: [58, 397, 214, 480] },
    c2: { x: 76, y: 412, w: 107, h: 52 }             // 同一塊踏石，用在門框的光不是全亮的頁
  };

  /* 不放行的五種光：遠看就知道是哪一種 */
  const WHY = { 'reject-qr': 'rj_late', 'reject-late': 'rj_late', 'reject-used': 'rj_shut', 'reject-revoked': 'rj_shut', 'reject-face': 'rj_shut', 'reject-wrongdoor': 'rj_next', 'reject-unknown': 'rj_dash' };

  /** 不放行的標題右邊碰到光之前還有多寬（英文、日文算字級用） */
  const ROOM = { reject: 204, rj_late: 226, rj_shut: 178, rj_next: 188, rj_dash: 194 };

  /* ───────── 零件 ───────── */
  /** 牆：一張姿勢底圖鋪滿 */
  const wall = (n, c) => `<i class="w ${c || ''}" style="background-image:url(${A}${n}.webp)"></i>`;
  /** 光寫的字（用在暗處） */
  const lit = (s, c) => `<span class="lt ${c || ''}">${s}</span>`;
  /** 影子的字（用在亮處） */
  const sha = (s, c) => `<span class="st ${c || ''}">${s}</span>`;
  /** 全形括號開頭的字往左推半格，左緣才會對齊 */
  const hang = (s) => (/^（/.test(s) ? ' hang' : '');
  /** 一句話有幾個字寬：英數算半個字 */
  const wide = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? .55 : 1), 0);
  /** 太長才折行：先折在逗號後面，再來是時刻後面、「對準下方」前面、LINE 後面，都沒有就折在中間；標點不會跑到行首 */
  const fold = (s, n) => {
    if (wide(s) <= n) return [s];
    const m = s.match(/^(.+?，)(.+)$/) || s.match(/^(\d+:\d+) (.+)$/) || s.match(/^(.+)(對準下方)$/) || s.match(/^(.*?LINE) (.+)$/);
    return m ? [m[1], m[2]] : [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))];
  };
  /** 這一頁現在是哪種語言：'en'、'ja'；中文（含沒有翻譯的頁）是空字串 */
  const tongue = (v) => { const w = (HT.words || {})[v.s.lang]; return w && w.page[v.id] ? w.tag : ''; };
  /** HT Sans 的英文字寬（百分之一 em），a–z 照順序；沒列的大寫算 66 */
  const AZ = [56, 62, 51, 62, 55, 32, 56, 60, 27, 27, 54, 28, 92, 61, 60, 62, 62, 38, 46, 37, 60, 51, 79, 49, 51, 47], CAP = { I: 29, M: 81, W: 87, O: 74, N: 72, S: 59, ' ': 22, "'": 27, '?': 47, '-': 34 };
  /** 一行有幾個字寬：漢字與假名算 1 */
  const em = (s) => [...s].reduce((n, c) => n + (c > 'ÿ' ? 100 : AZ[c.charCodeAt(0) - 97] || CAP[c] || 66), 0) / 100;
  /** 英文標題分幾行：只斷在空白，試過所有斷法，挑字能放最大的；多一行至少要大一成才值得 */
  const stack = (t, w, h, max) => { const a = t.split(' '), all = Array.from({ length: 1 << (a.length - 1) }, (_, m) => a.reduce((l, x, i) => (i && !(m >> (i - 1) & 1) ? [...l.slice(0, -1), l[l.length - 1] + ' ' + x] : [...l, x]), []));
    const px = (l) => Math.min(max, w / Math.max(...l.map(em)), h / l.length / 1.02) - Math.max(...l.map(em)) / 100;                                // 一樣大就挑長短比較平均的
    return all.sort((x, y) => x.length - y.length).reduce((b, l) => (px(l) > px(b) * 1.1 || (l.length === b.length && px(l) > px(b)) ? l : b)); };
  /** 直排裡的 QR 站著 */
  const upright = (s) => e(s).replace(/QR/g, '<i class="qr">QR</i>');
  /**
   * 標題的 [內容, style]。中文照原本的字級；英文、日文照框的大小算字級。
   * w 最長一行可以多長（直排就是多高），h 全部行可以多高（英文用），max 字級上限，up 是不是直排
   */
  const big = (v, lines, w, h, max, up) => { const t = tongue(v); if (!t) return [lines.map(e).join('<br>'), ''];
    const a = t === 'en' ? stack(v.c.title, w, h, max) : v.c.lines.length > 1 ? v.c.lines : lines, px = Math.min(max, w / Math.max(...a.map((x) => em(up && t === 'ja' ? x.replace('QR', '字') : x))), t === 'en' ? h / a.length / 1.02 : max);
    return [a.map(t === 'ja' && up ? upright : e).join('<br>'), ` style="font-size:${px.toFixed(1)}px;line-height:${t === 'en' ? 1.02 : up ? 1.09 : 1.14}"`]; };
  /** 一句說明。中文照字數折行；英文、日文一句一塊，讓瀏覽器在空白或詞組之間平均分行，不會斷在字中間 */
  const say = (v, s, n, up) => { const t = tongue(v); if (!t) return fold(s, n).map(e).join('<br>');
    return s.split(/(?<=\.) |　/).map((x, _, l) => (l.length > 1 ? '<span class="ib">' : '<span>') + (t === 'ja' && up ? upright(x) : e(x)) + '</span>').join('<span class="sp"> </span>'); };
  /** 按下去的底圖：蓋在石塊原位，.is-down 時淡入 */
  const down = (k) => { const s = STONE[k]; if (!s.dn) return '<i class="dn sunk"></i>'; const [x0, y0, x1, y1] = s.crop; return `<i class="dn" style="left:${x0 - s.x}px;top:${y0 - s.y}px;width:${x1 - x0}px;height:${y1 - y0}px;background:url(${A}${s.dn}.webp) -${x0}px -${y0}px/272px 480px"></i>`; };
  /** 石塊按鍵：stone(動作, STONE 的代號, 'lt' 或 'st')。小石塊放不下的折成兩行：中文「呼叫｜主辦人」、日文「主催者を｜呼ぶ」；英文自己在空白折 */
  const stone = (a, k, tone) => { if (!a) return ''; const s = STONE[k], t = a.label, two = /^a$/i.test(k) && (t.match(/^(呼叫)(.{3,})$/) || t.match(/^(.+を)(呼ぶ)$/));
    return `<button class="stone ${k.toLowerCase()}${/[AB]/.test(k) ? ' up' : ''}${t.length > 5 ? ' long' : ''}" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px" data-act="${a.act}">${down(k)}<span class="${tone}">${two ? e(two[1]) + '<br>' + e(two[2]) : e(t)}</span></button>`; };
  /** 取某一種動作：primary／secondary／back */
  const by = (v, k) => (v.c.actions || []).find((a) => a.kind === k);
  /** 右上角直排返回，永遠在暗處 */
  const back = (v) => { const a = by(v, 'back'); return a ? `<button class="back" data-act="${a.act}">${lit(e(a.label))}</button>` : ''; };
  /** 兩顆石塊：右邊亮的是下一步，左邊暗的是另一個選擇 */
  const pair = (v) => { const a = v.c.actions, p = by(v, 'primary') || a[0]; return stone(p, 'B', 'st') + stone(a.find((x) => x !== p), 'A', 'lt'); };
  /**
   * 門聯：直排標題＋直排說明，由右往左讀，立在光的旁邊。這套主題的標題都先考慮用它。
   * o：{ right 右緣 px, top 上緣 px 或 bottom 下緣 px（給 bottom 時各欄靠下對齊）, lines 分幾行（預設整句一行）, fold 說明超過幾個字就折成兩行 }
   *   en、ja：那個語言要換掉的值，另外可以給 left 左緣、w／h／max（見 big）、foot 說明橫排放在標題腳下
   */
  const couplet = (v, base) => { const t = tongue(v), o = { left: 22, h: 170, max: t === 'en' ? 56 : 46, ...base, ...base[t] }, s = v.c.sub, box = t === 'en' || o.foot;
    const [h1, size] = big(v, o.lines || [v.c.title], o.w || (t === 'en' ? o.right - o.left : 264), o.h, o.max, true);
    return `<div class="cp ${o.bottom ? 'end' : ''}${o.foot ? ' foot' : ''}" style="${box ? `left:${o.left}px;` : ''}right:${272 - o.right}px;${o.bottom ? `bottom:${480 - o.bottom}px` : `top:${o.top}px`}">
    <h1 class="lt"${size}>${h1}</h1>${s ? `<p class="lt${o.fold && !t && fold(s, o.fold)[1] ? ' two' : ''}">${say(v, s, o.fold || 99, !o.foot)}</p>` : ''}</div>`; };
  /** 橫排標題：放在 y<187，用在手機會擋住下半部的畫面（刷碼之後）與密碼頁。說明折成兩行時標題自動小一號 */
  const heading = (v, tone, lines, c, n, w = 226, h = 104, max = 50) => { const s = v.c.sub, two = s && !tongue(v) && fold(s, n || 10.4)[1], [h1, size] = big(v, lines || v.c.lines, w, h, max);
    return `<div class="hd ${c || ''}${two ? ' two' : ''}"${size && ` style="width:${w}px"`}><h1 class="${tone}"${size}>${h1}</h1>${s ? `<p class="${tone}">${say(v, s, n || 10.4)}</p>` : ''}</div>`; };
  /** 待機：刻在牆上的時間，光填在刻痕裡 */
  const carved = (hhmm) => `<div class="cv digit" role="img" aria-label="${e(hhmm)}">${[0, 1, 2, 3].map((s) => `<i data-slot="${s}" style="--n:${hhmm.replace(':', '')[s]}"></i>`).join('')}</div>`;
  /** 光從刻痕裡透出來的數字，字高 92，y 是字的上緣。它就是答案，所以比牆上任何東西都亮。一個數字一格、在格子裡置中，換數字時別格不動。
   *  from 是這串字從哪裡來（mmss 倒數、big 可以進的時刻）；第 n 格寫成 data-show="mmss.n"，門機拿那串字的第 n 個去換 */
  const glyphs = (s, y, from) => { let x = 40, was = '';
    return `<b class="num ${from}" aria-label="${e(s)}" style="top:${y}px">${[...s].map((d, n) => { if (was) x += d === ':' || was === ':' ? 31 : 43; was = d; return `<i${d === ':' ? ' class="dot"' : ''} data-show="${from}.${n}" style="left:${x}px">${d}</i>`; }).join('')}</b>`; };
  /** 八道小門：按一個數字亮一道 */
  const doors = (n) => `<div class="doors">${Array.from({ length: n }, (_, i) => `<i data-digit="${i}" style="left:${22 + i * 20 - 4}px;background-position:${-(22 + i * 20 - 4)}px -82px"></i>`).join('')}</div>`;
  /** 十二塊石頭：1–9、清除、0、確定。確定在還不能按的時候是平的，夠四碼才從牆裡浮出來 */
  const keys = (v) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'ok'].map((k, i) => {
    const x = 22 + (i % 3) * 79, y = 138 + Math.floor(i / 3) * 82, zh = typeof k === 'string';
    return `<button class="key ${zh ? 'zh ' + k : ''}" style="left:${x}px;top:${y}px" ${zh ? `data-act="${k}"` : `data-key="${k}"`}><i class="dn" style="background:url(${A}pin_p.webp) -${x - 5}px -${y - 5}px/272px 480px"></i>${sha(zh ? e(v.c[k]) : k)}</button>`;
  }).join('');
  /** 鏡頭：人站進光裡。鏡頭在最底下，上面蓋一層半透明的灰泥（.me::after） */
  const mirror = (v) => `<div class="me">${v.cam()}</div><i class="rise"></i>`;

  /** 語言列：每個語言一顆鍵，看起來只是一行字，按得到的範圍有 51px 高 */
  const langs = (v, c) => (v.c.langs ? `<div class="langs ${c || ''}">${v.c.langs.map((x) => `<button data-act="lang">${lit(e(x))}</button>`).join('')}</div>` : '');

  /** 主畫面的語言入口：另外兩種語言，放在地板暗的兩側，中間那片光留給「對準下方」 */
  const tongues = (v) => (v.c.tongues ? `<button class="tg l one" data-act="tongue" aria-label="Language">${v.icon('globe', 'light')}</button>` : '');

  /** 日文的說明太長、旁邊放不下時：標題直排靠著光，說明橫排放在標題腳下 */
  const FOOT = { left: 22, right: 149, w: 196, foot: 1 };
  /** 有人來的門聯：句子短用寬光柱，要多講一句（沒認出來、沒網路）時光柱收窄、門聯往右挪。日文整句一行，跟中文同一個位置 */
  const mainSay = (v) => { const more = /unrec|offline/.test(v.id), c = v.id === 'main-search' ? { ...v.c, sub: '' } : v.c;
    return couplet({ ...v, c: tongue(v) === 'ja' ? { ...c, lines: [c.title] } : c }, { right: more ? 141 : 101, bottom: 314, fold: 9,
      en: v.id === 'main-search' ? { right: 112, bottom: 308 } : { right: 148, w: more ? 125 : 128, h: 176, max: 60 } }); };
  /** 通行碼放哪裡：像畫在地上的標線，影子落在那片光裡；圖示、字、箭頭都對齊正中線（地磚的直縫），正下方就是掃碼環 */
  const aim = (v) => { const s = v.id === 'main-search' ? v.c.sub : v.c.note; return s ? v.icon('qr-code', 'regular') + sha(e(s)) + v.icon('arrow-down', 'regular') : ''; };

  /* ───────── 台階：每一級放一件事，要按的是最下面那級（選單則每一級都能按） ───────── */
  const TREAD = { 2: [136, 280, 424], 3: [122, 218, 320, 424], 4: [112, 190, 268, 346, 424] };
  const steps = (v, n) => (n === 3 ? wall('help') + [0, 1, 2].map((i) => wall('help_p' + i, 'push p' + i)).join('') : wall('shade') + wall('steps' + n, 'fall'));
  /** 三級台階按住時，石面陷下去之後的上緣、下緣、右緣（量自 help_p0–2）；別的級數沒有另外的底圖，就是台階自己的範圍 */
  const SUNK = { 3: [[127, 225, 213], [221, 331, 202], [323, 410, 190]] };
  /** 一級台階：有 act 才是按鍵 */
  const tread = (n, i, html, act, c) => { const t = TREAD[n], w = 208 - i * 12, [a, b, r] = SUNK[n] ? SUNK[n][i] : [t[i], t[i + 1], w];   // w 是被照亮的那一面有多寬
    const pos = `style="top:${t[i]}px;height:${t[i + 1] - t[i]}px;--face:${a - t[i]}px ${272 - r}px ${t[i + 1] - b}px 0"`;
    return act ? `<button class="step s${i} ${c || ''}" ${pos} data-act="${act}">${n === 3 ? '' : `<i class="dn sunk" style="width:${w}px"></i>`}${html}</button>` : `<div class="step ${c || ''}" ${pos}>${html}</div>`; };
  /** 台階頁的標題：寫在最上面那面亮牆 */
  const top = (v, lines) => { const [h1, size] = big(v, lines, 172, 92, lines[1] ? 42 : 46); return `<h1 class="st mt n${h1.split('<br>').length}"${size}>${h1}</h1>`; };
  /** 太長的標題先折三個字：「還沒有｜通行碼」「お困り｜ですか」 */
  const three = (t) => (t.length > 4 ? [t.slice(0, 3), t.slice(3)] : [t]);

  const MENU = {
    /* 沒有通行碼：一步一級往下走，走到最下面那級就是「呼叫」；編號寫在右邊的影子裡 */
    visitor: (v) => { const s = v.c.steps, n = s.length + 1, t = v.c.title, call = by(v, 'primary');
      return steps(v, n) + top(v, three(t)) + back(v) +
        s.map((x, i) => tread(n, i, `<p class="st">${say(v, x, 7)}</p><b class="lt">${i + 1}</b>`, '', 'say')).join('') + tread(n, n - 1, sha(e(call.label)), call.act, n > 3 && call.label.length > 5 ? 'slim' : ''); },
    'admin-settings': (v) => steps(v, 2) + top(v, [v.c.title]) + back(v) + v.c.items.map((x, i) => tread(2, i, sha(e(x.label)) + `<b class="st${/\d/.test(x.value) ? ' fig' : ''}">${e(x.value)}</b>`, x.act, 'val')).join(''),
    usb_confirm: (v) => { const ok = by(v, 'primary');
      return steps(v, 3) + top(v, v.c.lines) + back(v) + v.c.rows.map(([k, x], i) => tread(3, i, `<p class="st">${e(k)}</p><b class="st${hang(x)}">${e(x)}</b>`, '', 'pick')).join('') + tread(3, 2, sha(e(ok.label)), ok.act); }
  };

  /* ───────── 門在等人、在做事的頁 ───────── */
  /** 門框裡的門聯：門內 x46–226 */
  const inside = (v, o) => couplet(v, { right: 214, top: 78, lines: v.c.lines, en: { left: 58 }, ...o });
  const STATE = {
    'call-accepted': (v) => wall('wait_ok') + inside(v) + stone(v.c.actions[0], 'c2', 'lt'),
    'call-unknown': (v) => wall('wait_half') + inside(v) + stone(v.c.actions[0], 'c2', 'lt'),
    'call-noanswer': (v) => wall('half') + inside(v, { top: 50, en: { left: 46 } }) + pair(v),
    'lk-down': (v) => wall('jam') + couplet(v, { right: 182, top: 44, lines: v.c.lines }) + pair(v)
  };
  STATE.usb_done = STATE['call-accepted'];
  STATE.usb_fail = STATE['call-noanswer'];
  /** 門框的光：先是暗的，從門腳一段一段往上亮，亮滿停一下再重來 */
  const climbing = (n) => wall('shade') + wall(n, 'climb dimmed') + wall(n, 'climb seg');

  /* ───────── 版面家族 ───────── */
  const FAM = {
    idle: (v) => (v.id === 'exit-idle' ? wall('idle-black', 'dark') + `<div class="out"><h1 class="lt">${v.c.lines.map(e).join('<br>')}</h1><p class="lt">${say(v, v.c.sub, 8)}</p></div>`
      : wall('idle-black', 'dark') + carved(v.t.hh + ':' + v.t.mm) + `<p class="date lt">${v.t.date}　${v.t.weekday}</p>` +
        (v.c.note ? `<p class="idle-note lt">${e(v.c.note)}</p>` : '') + langs(v)),

    main: (v) => { const m = v.c.actions || [];
      return wall('main') + wall('mainn', 'narrow') + mirror(v) + wall('main_cut', 'cut') + `<div class="say">${mainSay(v)}</div>` +
        stone(m[0], 'b', 'st') + stone(m[1], 'a', 'lt') + `<div class="aim">${aim(v)}</div>` + tongues(v) + `<button class="gear" data-act="gear" aria-label="設定">${v.icon('gear-six', 'light')}</button>`; },

    pass: (v) => {
      const t = tongue(v), c = v.c, name = `<p class="st n${hang(c.name)}">${e(c.name)}</p>`, line = (s, n) => (s ? `<p class="st${hang(s)}">${say(v, s, n)}</p>` : '');
      /* 門裡的光正中間：一欄直排；登記好了兩欄疊成一方印；英文一個字一行 */
      const seal = (lines, n) => { const [h1, size] = big(v, lines, t === 'en' ? 166 : lines[1] ? 204 : 236, 196, t === 'en' ? 92 : 80, true); return wall('open') + `<div class="pf${lines[1] ? ' duo' : ''}"><h1 class="st"${size}>${h1}</h1><p class="st n">${e(c.name)}</p><p class="st">${say(v, c.sub, n)}</p></div>`; };
      if (/^exit/.test(v.id)) { const [h1, size] = big(v, t === 'ja' ? three(c.title) : [c.title], t === 'en' ? 174 : 168, 90, 56); return wall('open') + `<div class="px${c.title.length > 2 ? ' tri' : ''}"><h1 class="st"${size}>${h1}</h1>${name}${line(c.sub, 8)}</div>`; }
      if (v.id === 'reg-pass') return seal([c.title.slice(0, 2), c.title.slice(2)], 8.4);
      if (v.id === 'pass-face') return seal([c.title], 99);
      const [h1, size] = big(v, [c.title], 204, 108, 68);
      return wall('openq') + `<div class="pq ${c.note ? 'four' : ''}"><h1 class="st"${size}>${h1}</h1>${name}${line(c.sub, 99)}${line(c.note, 99)}</div>`; },

    reject: (v) => { const n = WHY[v.id] || 'reject', in_ = n === 'rj_shut';
      return (n === 'rj_late' ? wall('rj_none') + wall(n, 'ebb') : wall(n)) + heading(v, 'lt', v.c.lines, in_ ? 'in' : '', in_ ? 9 : 0, ROOM[n], 104, in_ ? 44 : 50) + (v.c.big ? glyphs(v.c.big, 204, 'big') : '') + stone(v.c.actions[0], 'r', 'st'); },

    menu: (v) => (MENU[v.id] || ((x) => steps(x, 3) + top(x, tongue(x) ? three(x.c.title) : [x.c.title]) + back(x) + (x.c.items || []).slice(0, 3).map((i, n) => tread(3, n, `<span class="st${hang(i.label)}">${e(i.label)}</span>`, i.act)).join('')))(v),

    keypad: (v) => { const [h1, size] = big(v, [v.c.title], 178, 52, 44), plain = v.c.show || v.c.sub;                 // 要顯示號碼、或要說明哪裡不對時，牆上不留小門
      return wall('pin') + (plain ? '<i class="pt"></i>' : '') + back(v) +
        (v.c.show ? `<div class="hd ask"><h1 class="lt">${e(v.c.title)}</h1></div><p class="typed"><b class="lt" data-show="digits"></b><i></i></p>`
          : `<div class="hd${v.c.title.length > 4 ? ' tight' : ''}"><h1 class="lt"${size}>${h1}</h1>${v.c.sub ? `<p class="lt">${e(v.c.sub)}</p>` : ''}</div>`) +
        (plain ? '' : doors(v.c.dots || v.c.max)) + keys(v); },

    /* 冷卻：右邊那道光隨時間往上長，長滿就能再輸入 */
    cool: (v) => wall('rj_none') + '<i class="grow"></i>' + heading(v, 'lt', v.c.lines, '', 0, tongue(v) === 'ja' ? 180 : 196, 82) + glyphs(v.c.big, tongue(v) ? 178 : 200, 'mmss') + `<p class="unit lt">${e(v.c.unit)}</p>` + stone(v.c.actions[0], 'r', 'st'),

    status: (v) => (STATE[v.id] || ((x) => climbing('wait') + inside(x) + stone(x.c.actions[0], 'c', 'lt')))(v),

    wait: (v) => (v.id === 'scanning' ? wall('floor0') + wall('floor', 'run') + heading(v, 'lt')
      : v.id === 'lk-wait' ? wall('crack') + couplet(v, { right: 164, top: 44, en: { w: 148 } })
        : climbing('wait_bare') + inside(v)),

    reg: (v) => { const a = v.c.actions;
      if (v.id === 'reg-scan') return wall('floor0') + wall('floor', 'run') + heading(v, 'lt', [v.c.title], 'scan', 0, 196) + back(v);
      if (v.id === 'reg-choice') return wall('mainn') + couplet(v, { right: 146, bottom: 314, lines: v.c.lines, en: { right: 148, w: 126, h: 150 }, ja: FOOT }) +
        `<p class="later st">${e(v.c.note).replace(/(\d+) ?/, '<span data-show="left">$1</span>')}</p>` + stone(a[0], 'B', 'st') + stone(a[1], 'A', 'lt');
      return wall('main') + wall('mainn', 'narrow') + mirror(v) + '<i class="yet"></i><i class="flat"></i>' + couplet(v, { right: 101, bottom: 314, en: { right: 148, w: 125, h: 200 }, ja: { right: 110, w: 246, max: 40 } }) + `<b class="pct st"><span data-show="pct">${v.c.pct}</span>%</b>` + stone(a[0], 'a', 'lt'); },

    closed: (v) => (v.id === 'ud-na' ? wall('rj_shut') + heading(v, 'lt', v.c.lines, 'in', 0, ROOM.rj_shut, 104, 44) + stone(v.c.actions[0], 'r', 'st')
      : (v.id === 'ud-exit-idle' ? wall('idle-black', 'dark') : '<i class="hair"></i>') + couplet(v, { right: 204, top: 44, en: { right: 226 } }) + langs(v, 'low')),

    /* 亮度：光柱多高就是多亮，點光柱的哪一段就是哪一段；五格，一格 63.6px */
    slider: (v) => wall('two') + wall('main', 'level') + couplet(v, { right: 101, bottom: 314 }) +
      [...v.c.levels].reverse().map((n, i) => `<button class="lv" style="top:${i * 63.6}px" data-act="bl-set" data-val="${n}" aria-label="${n}%"><i></i></button>`).join('') + `<b class="pct st up"><span data-show="bl">${v.c.value}</span>%</b>` + pair(v)
  };

  /** 這張畫面停在哪個姿勢（決定播哪一段連續圖） */
  const poseOf = (st) => { const m = st.querySelector('.climb,.fall') || st.querySelector('.w'); return m ? (m.style.backgroundImage.match(/([\w-]+)\.webp/) || [])[1] : 'shade'; };

  /* ───────── 光的開合：連續圖播放器 ───────── */
  const reel = {};
  const film = (s, n) => (reel[s] = reel[s] || Array.from({ length: n }, (_, i) => { const m = new Image(); m.src = `${A}seq/${s}-${String(i).padStart(2, '0')}.webp`; return m; }));
  const ease = (x) => 1 - Math.pow(1 - x, 3.2);                       // 門很重：一開始快，最後慢慢停住
  /**
   * 播放一段。p 是 POSE 的一列；a→b 是連續圖從第幾成播到第幾成（倒著播就是關門）；hold 是等舊畫面的光收完的毫秒數。
   * 沒有連續圖的姿勢（wait）只推 --u，由 CSS 自己畫。
   */
  function play(st, p, a, b, hold) {
    const im = p.seq ? film(p.seq, p.n) : null, c = document.createElement('canvas'), g = c.getContext('2d');
    if (im) { c.width = 544; c.height = 960; c.className = 'film'; st.querySelector('.w').after(c); st.classList.add('opening'); }
    const draw = (i, o) => { const m = im[i]; if (m && m.complete && m.naturalWidth) { g.globalAlpha = o; g.drawImage(m, 0, 0, 544, 960); } };
    let t0 = 0;
    const tick = (t) => {
      if (!st.isConnected) return;
      t0 = t0 || t;
      const x = Math.min(1, Math.max(0, (t - t0 - hold) / p.ms)), u = ease(x), k = (a + (b - a) * u) * ((p.n || 1) - 1), i = Math.floor(k);
      if (im) { draw(i, 1); if (k > i) draw(i + 1, k - i); }
      st.style.setProperty('--u', u.toFixed(3));
      if (x < 1) return requestAnimationFrame(tick);
      st.style.removeProperty('--u'); st.classList.remove('opening');
      if (im) { c.classList.add('gone'); setTimeout(() => c.remove(), 220); }
    };
    st.style.setProperty('--u', 0);
    requestAnimationFrame(tick);
  }

  HT.theme({
    id: 'lightdoor', name: '光門',
    about: {
      world: '一面灰泥牆，一扇門，一道光。光照到哪裡，下一步就在哪裡。',
      hero: '門縫裡的光。待機只留一道縫；有人來，光往左打開、往上直通鏡頭，人就站在光裡；放行，整扇門打開，光鋪到腳邊。不放行看光就知道原因：還沒到時間是一道窄縫，時刻從牆裡透出光；過期是光正在收；用過或停用是門關死，只剩門框；走錯門是光從隔壁那扇來；讀不到是光斷成幾截。',
      material: '砂質灰泥、磨石地板、石塊，全部由 Blender 在同一個布景裡算出來。光永遠從左前上方來：右緣利、左緣柔。米白是被照亮的牆，石板藍是沒被照到的同一面牆，品牌三色都是光造成的，不是塗上去的。',
      type: '黑體細字，筆畫均一，像一道道光縫。數字用 Big Shoulders，高、瘦、直，跟門縫同一個形狀。暗處的字是光的米白，亮處的字是影子的深藍，只有這兩色。',
      layout: '需要你動手的頁是亮的，門替你做事的頁是暗的，暗頁裡只有下一步那塊石頭被照亮。標題像門聯直排在光的旁邊；刷碼之後手機會擋住下半部，改成橫排放在最上面。看鏡頭時光往上，看掃碼環時光往下鋪。',
      keys: '按鍵是從牆裡推出來的石塊，按下去明暗反過來：亮的陷回牆裡、影子蓋上來，暗的有光打上來；兩顆並排時亮的那顆是下一步。還不能按的「確定」是平的，夠碼才浮出來。',
      motion: '光的開合是唯一的動作：舊的光先收，石塊推出來，新的光再打開。等待時光沿著門框一段一段往上亮。',
      fit: '包場活動與其他場所的預設，也是虎通品牌的本色。適合藝廊、展演、會所、建築感強的空間；安靜、正式，不搶場地的戲。'
    },
    swatch: ['#F4EEE0', '#C9A58C', '#49658B', '#24334A'], glow: '#F4E3C6',

    render: (v) => FAM[v.fam](v),

    mount: (el, v) => {
      if (!v.door.o.live) return;
      const wait = setTimeout(() => Object.values(POSE).forEach((p) => p.seq && film(p.seq, p.n)), 300);   // 先載好連續圖，按下去才不會等
      return () => clearTimeout(wait);
    },

    /* 有人來的四個狀態是同一頁：只換字與光柱寬窄，鏡頭不中斷 */
    update: (el, v, from) => {
      if (v.fam !== 'main' || HT.screens[from].fam !== 'main') return false;
      const s = el.querySelector('.say');
      s.htHTML = mainSay(v); el.querySelector('.aim').htHTML = aim(v);
      if (!calm()) s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
      return true;
    },

    transition: (old, st, from, to) => {
      const now = poseOf(st), was = poseOf(old), p = POSE[now] || {}, slit = /^idle/.test(was);
      const shut = /^idle/.test(now) && (was === 'main' || was === 'open') ? POSE[was] : null;         // 回待機：門關回去
      const on = was === 'crack' && now === 'open' ? .2 : was === 'main' && now === 'open' ? .42 : 0;  // 光本來就開著，從那裡接下去
      const flow = shut || on || (slit && now === 'main') || (was === 'main' && p === SHUT);
      const ms = calm() ? 160 : flow ? 90 : p.ms ? 140 : 420;
      st.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
      if (calm()) return ms + 10;
      if (shut) play(st, shut, 1, 0, 30);
      else if (p.ms) play(st, p, on, p.to || 1, flow ? 30 : 130);
      return ms + 20;
    },

    /* 每分鐘換一次刻在牆上的數字；冷卻時每秒換一次倒數，右邊的光跟著長高 */
    sync: (el, v) => {
      const d = el.querySelector('.cv.digit'), k = el.querySelector('.mmss');
      if (d) {
        const t = v.t.hh + v.t.mm;
        d.querySelectorAll('i').forEach((i) => i.style.setProperty('--n', t[i.dataset.slot]));
        const p = el.querySelector('.date'); if (p) p.textContent = v.t.date + '　' + v.t.weekday;
      }
      if (k && v.left != null) {
        const t = Math.floor(v.left / 60) + ':' + String(v.left % 60).padStart(2, '0');
        k.setAttribute('aria-label', t);
        k.querySelectorAll('i').forEach((i, n) => { if (i.textContent !== t[n]) i.textContent = t[n]; });
        el.style.setProperty('--p', 1 - v.left * 1000 / HT.timeouts[v.id][0]);
      }
    },

    /* 手機上的通行證：QR 貼在被光照到的白石板上；不能用的時候，光收走、石板退回牆裡：過期只剩刻在牆上的時間，用過與停用是門關死 */
    passCard: (p) => {
      const pic = { ok: 'card_ok', soon: 'card_ok', offline: 'card_ok', early: 'card_early', in: 'card_in', preparing: 'card_wait', expired: 'card_shut' }[p.state] || 'card_dead';
      const floor = pic === 'card_ok' || pic === 'card_in' ? 'st' : 'lt';
      return `<i class="w pc" style="background-image:url(${A}${pic}.webp)"></i>
        ${pic === 'card_ok' ? '<i class="pc-dim"></i>' : ''}
        <p class="pc-door lt${hang(p.door)}">${p.esc(p.door)}</p>
        <h1 class="pc-t lt">${p.esc(p.title)}</h1>
        ${p.qr ? `<div class="pc-qr">${p.qr}</div>` : ''}${p.state === 'expired' ? `<b class="pc-big" aria-hidden="true">${p.esc(p.until)}</b>` : ''}
        <p class="pc-sub ${floor}${p.sub.length > 10 ? ' long' : ''}">${p.esc(p.sub)}</p><p class="pc-name ${floor}${hang(p.name)}">${p.esc(p.name)}　${p.esc(p.place)}</p>`;
    }
  });
})();
