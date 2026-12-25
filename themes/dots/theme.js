/* 點陣門機，所有燈位都以格為單位，繪圖時才乘上三倍像素間距。 */
(() => {
  'use strict';

  const large = 24;
  const middle = 18;
  const fine = 13;
  const stamps = new Map();
  const colors = {
    amber: [[255, 234, 151], [255, 134, 6], [46, 12, 0]],
    mint: [[207, 255, 233], [28, 255, 144], [0, 29, 11]],
    red: [[255, 193, 126], [255, 63, 12], [46, 6, 0]],
    dim: [[183, 186, 189], [95, 98, 101], [5, 5, 6]],
    still: [[255, 214, 120], [246, 122, 4], [0, 0, 0]]
  };

  // 亮心、透鏡邊緣、散射光各有自己的半徑。只算一次，再把相鄰燈的光疊加。
  // over 給鏡頭前的燈用：帶透明度，亮起來的那顆會換掉底下的畫面，而不是疊上去變白。
  function stamp(pitch, color, over) {
    const id = color + pitch + (over ? '-over' : '');
    if (stamps.has(id)) return stamps.get(id);
    const sprite = document.createElement('canvas');
    const n = sprite.width = sprite.height = pitch * 5;
    const g = sprite.getContext('2d');
    const lamp = g.createImageData(n, n);
    const [core, edge, shine] = colors[color];
    const radius = pitch <= fine ? 0.377 : 0.338;
    for (let i = 0; i < n * n; i++) {
      const x = (i % n + 0.5 - n / 2) / pitch;
      const y = (Math.floor(i / n) + 0.5 - n / 2) / pitch;
      const r = Math.hypot(x, y);
      const lens = 1 / (1 + Math.exp((r - radius) * 65));
      const chip = Math.exp(-((x + 0.021) ** 2 + (y + 0.028) ** 2) / (pitch <= fine ? 0.093 : 0.061));
      const aura = 1.8 * Math.exp(-r * r / 0.176) + 0.52 * Math.exp(-r * r / 1.08);
      for (let c = 0; c < 3; c++) {
        lamp.data[4 * i + c] = lens * (edge[c] + (core[c] - edge[c]) * chip) + shine[c] * aura;
      }
      lamp.data[4 * i + 3] = 255;
      if (!over) continue;
      const at = 4 * i, peak = Math.max(1, lamp.data[at], lamp.data[at + 1], lamp.data[at + 2]);
      for (let c = 0; c < 3; c++) lamp.data[at + c] = lamp.data[at + c] * 255 / peak;
      lamp.data[at + 3] = peak;
    }
    g.putImageData(lamp, 0, 0);
    stamps.set(id, sprite);
    return sprite;
  }

  /** 一扇燈窗：rows 列、燈距 pitch 的燈板。標題自己一張畫布，疊在玻璃前面；圖案另開一張在玻璃後面，見 strip。inner 是小字，back 是燈板背後的東西（鏡頭）。 */
  function panel(rows, pitch = fine, label = '', inner = '', back = '') {
    const height = rows * pitch;
    return `<div class="dt-rim" style="height:${height / 3 + 8}px">
      <div class="dt-field dt-p${pitch}${back ? ' dt-see' : ''}" data-pitch="${pitch}" data-rows="${rows}" role="img" aria-label="${HT.esc(label)}">${back}
        <canvas width="744" height="${height}" data-dt-pitch="${pitch}" data-layer="text"></canvas>${inner}
      </div>
    </div>`;
  }

  /** 這扇燈窗的燈板有幾欄幾列。外語的字可以自己換燈距，但東西擺哪裡一律照燈板算。 */
  function plate(el) {
    const { pitch, rows } = el.querySelector('.dt-field').dataset;
    return { pitch: +pitch, cols: Math.floor(744 / pitch), rows: +rows };
  }

  function surface(canvas) {
    const g = canvas.getContext('2d'), pitch = +canvas.dataset.dtPitch;
    const cols = Math.floor(canvas.width / pitch), rows = canvas.height / pitch;
    const over = canvas.matches('[data-layer="text"], .dt-see canvas, .dt-beam');
    const left = (canvas.width - cols * pitch) / 2 - 2 * pitch;   // 一顆燈連光暈佔五格見方
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = 'lighter';
    const column = x => Math.round(left + x * pitch);
    function dot(x, y, color = 'amber', level = 1) {
      g.globalAlpha = level;
      g.drawImage(stamp(pitch, color, over), column(x), (y - 2) * pitch);
    }
    return { cols, rows, pitch, column, dot };
  }

  const light = (s, lines, color) => lines.forEach(({ cells }) => cells.forEach(([x, y]) => s.dot(x, y, color)));
  const tint = name => '#' + colors[name][0].map((core, c) => Math.round((core + colors[name][1][c]) / 2).toString(16).padStart(2, '0')).join('');

  /** 剛好包住這些燈的框：[左, 上, 幾欄, 幾列]。 */
  function hug(cells) {
    const xs = cells.map(([x]) => x), ys = cells.map(([, y]) => y), left = Math.min(...xs), top = Math.min(...ys);
    return [left, top, Math.max(...xs) - left + 1, Math.max(...ys) - top + 1];
  }

  /**
   * 點亮幾行字，並把每一行的燈位記在畫布上（data-led，座標是 272×480）：門機照這份資料自己用燈珠拼字。
   * lines 每行一筆 { text 內容, show 會跟著變的是哪個值, cells 亮哪幾顆, box 固定的框 }；會變的數字都有 box，換數字時 x、y 不動。
   */
  function write(canvas, lines, color = 'amber') {
    const s = surface(canvas), k = s.pitch / 3, near = n => Math.round(n * 100) / 100;
    const field = 12, down = field + (parseFloat(canvas.style.top) || 0);   // 燈窗從舞台的 (12, 12) 開始
    light(s, lines, color);
    canvas.dataset.led = JSON.stringify(lines.filter(({ cells }) => cells.length).map(({ text, show = '', cells, box }) => {
      const [left, top, cols, high] = box || hug(cells), rows = Array.from({ length: high }, () => Array(cols).fill(0));
      for (const [x, y] of cells) rows[y - top][x - left] = 1;
      return { led: 1, text, show, x: near(field + s.column(left + 2) / 3), y: near(down + top * k), pitch: near(k), color: tint(color), rows: rows.map(row => row.join('')) };
    }));
  }

  // 時鐘採十二欄十九列。轉角削去兩格，數字一與四另留斜筆。
  const segments = ['abcdef', '', 'abdeg', 'abcdg', '', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
  function number(n, x, y) {
    if (n === '1') return y >= 16 || (x >= 5 && x <= 7) ||
      (x < 5 && y + x >= 5 && y + x <= 8 && y <= 6);
    if (n === '4') return (y >= 11 && y < 14) || (x >= 7 && x < 10) ||
      (y < 11 && y + 1.45 * x >= 10 && y + 1.45 * x <= 15);
    if (n === '7') return y < 3 || (x >= 3 && x + 0.42 * y >= 10 && x + 0.42 * y < 13.4);
    const bar = segments[n];
    const dx = Math.min(x, 11 - x);
    const dy = Math.min(y, 18 - y);
    const side = y < 9 ? (x < 6 ? 'f' : 'b') : (x < 6 ? 'e' : 'c');
    if (dy + dx < 2 && bar.includes(side)) return false;
    if (n === '8' && y === 9 && dx === 0) return false;
    if (y < 3 && bar.includes('a') || y > 15 && bar.includes('d')) return true;
    if (y >= 8 && y <= 10 && bar.includes('g')) return true;
    return dx < 3 && bar.includes(side);
  }

  // 待機只亮筆畫的中線：三顆寬的筆畫留中間那一顆，也不畫光暈，旁邊才是真的黑。
  function thin(n, x, y) {
    const on = (a, b) => a >= 0 && a < 12 && b >= 0 && b < 19 && number(n, a, b);
    return on(x, y) && on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1);
  }

  /** 待機的時間，上面是時、下面是分。每個數字固定十二欄，兩個數字連中間三欄整塊一起記。 */
  function clock(t) {
    return [['hh', 8], ['mm', 31]].map(([show, first]) => {
      const cells = [];
      [...t[show]].forEach((n, i) => {
        for (let y = 0; y < 19; y++) for (let x = 0; x < 12; x++) if (thin(n, x, y)) cells.push([2 + i * 15 + x, first + y]);
      });
      return { text: t[show], show, cells, box: [2, first, 27, 19] };
    });
  }

  // 字型的字框寬十三格、高十二格，墨面十一格。六倍取樣避免字型微調把細筆畫分到相鄰燈列。
  const fontReady = document.fonts.load('72px "Cubic 11"');
  const glyphs = new Map();
  function glyph(letter) {
    if (glyphs.has(letter)) return glyphs.get(letter);
    const mask = document.createElement('canvas');
    mask.width = 78;
    mask.height = 96;
    const g = mask.getContext('2d');
    g.font = '72px "Cubic 11"';
    g.fillText(letter, 0, 78);
    const pixels = g.getImageData(0, 0, 78, 96).data;
    const cells = [];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 13; x++) {
        const offset = (y * 6 + 3) * 78 + x * 6 + 3;
        if (pixels[4 * offset + 3] > 127) cells.push([x, y]);
      }
    }
    glyphs.set(letter, cells);
    return cells;
  }

  /** 幾行中文各亮哪幾顆燈。半形寬度的標點只佔自己的墨寬，長標題才排得進一行。 */
  function legend(cols, lines, first, stride = 14) {
    const top = Math.min(...glyph('請').map(([, y]) => y));
    return lines.map((line, i) => {
      const letters = Array.from(line), cells = [];
      const roomy = letters.length * 13 <= cols;
      const faces = letters.map(ch => {
        const dots = glyph(ch);
        if (/[ -~]/.test(ch)) {
          const xs = dots.map(([x]) => x), from = xs.length ? Math.min(...xs) : 0;
          return { dots, shift: -from, width: xs.length ? Math.max(...xs) - from + 3 : 5 };
        }
        if (!/[？！]/.test(ch) || roomy) return { dots, shift: 0, width: roomy ? 13 : 12 };
        const left = Math.min(...dots.map(([x]) => x));
        return { dots, shift: -left, width: Math.max(...dots.map(([x]) => x)) - left + 2 };
      });
      let col = Math.floor((cols - faces.reduce((sum, c) => sum + c.width, 0)) / 2) + (roomy ? 0 : 1);
      faces.forEach(({ dots, shift, width }, j) => {
        const gap = roomy && letters.length % 2 === 0 && j >= letters.length / 2 ? 1 : 0;
        for (const [x, y] of dots) cells.push([col + shift + x + gap, first + i * stride + y - top]);
        col += width;
      });
      return { text: line, cells };
    });
  }

  /* ───────── 英文、日文的標題：照字寬排，不拆字；燈跟筆畫粗細都和中文一樣 ───────── */
  /** 英文大寫燈珠字。筆畫一顆燈寬，切角跟時鐘數字同一種；w 是字寬，行太長就用窄一點的字。 */
  const latin = (() => {
    const ring = q => q.L || q.R || q.T || q.B;
    const shapes = {
      A: q => q.cut(1, 1, 0, 0) && (q.L || q.R || q.T || q.y === Math.round(q.h * 0.56)),
      B: q => q.cut(0, 1, 0, 1) && (ring(q) || q.M) && !(q.R && q.M),
      C: q => q.cut(1, 1, 1, 1) && (q.L || q.T || q.B || q.R && (q.y < q.end || q.b < q.end)),
      D: q => q.cut(0, 1, 0, 1) && ring(q),
      E: q => q.L || q.T || q.B || q.M && !q.R,
      F: q => q.L || q.T || q.M && !q.R,
      G: q => q.cut(1, 1, 1, 1) && (q.L || q.T || q.B || q.R && (q.y < q.end || q.y >= q.mid) || q.M && q.x >= q.w / 2),
      H: q => q.L || q.R || q.M,
      I: () => true,
      J: q => q.cut(0, 0, 1, 1) && (q.R || q.B || q.L && q.b < q.end),
      K: q => q.L || q.at((q.w - 1) * Math.abs(q.y - q.mid) / q.mid),
      L: q => q.L || q.B,
      M: q => q.L || q.R || q.y <= q.dip && q.fork(q.y / q.dip * q.half),
      N: q => q.L || q.R || q.at((q.w - 1) * Math.min(1, Math.max(0, (q.y - q.h * 0.14) / (q.h * 0.72 - 1)))),
      O: q => q.cut(1, 1, 1, 1) && ring(q),
      P: q => q.cut(0, 1, 0, 0) && (q.L || q.T || q.M && !q.R || q.R && q.y < q.mid),
      Q: q => shapes.O(q) || q.x === q.w - 2 && q.b === 1 || q.R && q.B,
      R: q => q.cut(0, 1, 0, 0) && (q.L || q.T || q.R || q.M) && !(q.R && q.M),
      S: q => q.cut(1, 1, 1, 1) && (q.T || q.B || q.M && !q.L && !q.R || q.L && (q.y < q.mid || q.b < q.end) || q.R && (q.y > q.mid || q.y < q.end)),
      T: q => q.T || q.at(q.half),
      U: q => q.cut(0, 0, 1, 1) && (q.L || q.R || q.B),
      V: q => q.fork(Math.floor(Math.max(0, (q.y - q.h * 0.3) / (q.h * 0.7 - 1)) * q.half + 0.34)),
      W: q => q.L || q.R || q.b <= q.dip && q.fork(q.b / q.dip * q.half),
      X: q => q.fork((q.w - 1) * q.y / (q.h - 1)),
      Y: q => q.fork(Math.min(q.half, q.half * q.y / (q.h * 0.46))),
      Z: q => q.T || q.B || q.at((q.w - 1) * (1 - q.y / (q.h - 1))),
      '?': q => q.cut(1, 1, 0, 0) && (q.y < q.mid && (q.T || q.R || q.L && q.y < q.end) || q.M && q.x >= q.half && !q.R || q.y > q.mid && q.b !== 1 && q.at(q.half)),
      "'": q => q.y < q.end,
      '-': q => q.M
    };
    // 有中線的字一定是單數寬，中線才落在一顆燈上。
    function wide(ch, w) {
      if ("I'".includes(ch)) return 1;
      if ('TVY'.includes(ch)) return w - 1 + w % 2;
      if ('MW'.includes(ch)) return w + 1 - w % 2;
      return ch === '-' ? w - 2 : 'EFL?'.includes(ch) && w > 4 ? w - 1 : w;
    }
    return (ch, full) => {
      if (!shapes[ch]) return kana(ch);
      const w = wide(ch, full), h = 11, dots = [];
      const mid = h >> 1, half = (w - 1) / 2, end = Math.round(h * 0.3), dip = Math.round(h * 0.52);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const r = w - 1 - x, b = h - 1 - y, at = p => x === Math.round(p);
        const cut = (tl, tr, bl, br) => !(tl && x + y < 1 || tr && r + y < 1 || bl && x + b < 1 || br && r + b < 1);
        if (shapes[ch]({ x, y, b, w, h, mid, half, end, dip, at, cut, L: !x, R: !r, T: !y, B: !b, M: y === mid, fork: s => at(s) || at(w - 1 - s) })) dots.push([x, y]);
      }
      return { dots, width: w };
    };
  })();

  /** 日文與其他符號：同一套中文點陣字，左右收到墨面為止。 */
  function kana(ch) {
    const cells = glyph(ch), top = Math.min(...glyph('請').map(([, y]) => y)), left = Math.min(...cells.map(([x]) => x));
    const dots = cells.map(([x, y]) => [x - left, y - top]);
    return { dots, width: Math.max(...dots.map(([x]) => x)) + 1 };
  }

  /** 把一行排成一串燈。日文看字形輪廓收緊，兩個字框最多咬進兩顆，上下一列內仍隔著 gap 顆暗燈。 */
  function setLine(line, [latinWidth, gap, space]) {
    const dots = [];
    let col = 0, prev = [];
    for (const ch of line) {
      if (ch === ' ') { col += space; prev = []; continue; }
      const cell = latinWidth ? latin(ch.toUpperCase(), latinWidth) : kana(ch);
      let at = col;
      if (!latinWidth && prev.length) {
        at = col - 2;
        for (const [a, y] of prev) for (const [b, z] of cell.dots) if (Math.abs(y - z) < 2) at = Math.max(at, a - b + gap + 1);
      }
      prev = cell.dots.map(([x, y]) => [at + x, y]);
      dots.push(...prev);
      col = at + cell.width + gap;
    }
    return { text: latinWidth ? line.toUpperCase() : line, dots, width: Math.max(...dots.map(([x]) => x)) + 1 };
  }

  // 由寬到窄試，兩行一起看，第一個排得進 room 顆燈的就用：[英文字寬, 字距, 空格再加幾顆]。
  const grades = {
    en: [[8, 2, 4], [7, 2, 4], [6, 2, 4], [5, 2, 4], [6, 1, 3], [5, 1, 3], [4, 2, 3], [4, 1, 3], [4, 1, 2]],
    ja: [[0, 3], [0, 2], [0, 1]]
  };
  function typeset(tag, lines, room) {
    for (const grade of grades[tag]) {
      const set = lines.map(line => setLine(line, grade));
      if (set.every(line => line.width <= room)) return set;
    }
    return null;
  }

  /** 排好的幾行放到燈板正中間。 */
  function centre(cols, set, first, stride) {
    return set.map(({ text, dots, width }, i) => {
      const left = Math.floor((cols - width) / 2);
      return { text, cells: dots.map(([x, y]) => [left + x, first + i * stride + y]) };
    });
  }

  // 七欄十二列的小數字給輸入中的號碼，十二欄十九列的大數字給倒數與百分比。
  function mini(n, x, y) {
    if (n === '1') return x === 3 || x === 4 || (y === 1 || y === 2) && x === 2 || y === 2 && x === 1;
    if (n === '4') return x >= 5 || (y === 6 || y === 7) || x < 2 && y < 8;
    const bar = segments[n];
    const cut = (x === 0 || x === 6) && (y === 0 || y === 11);
    if (cut) return false;
    return y < 2 && bar.includes('a') || y > 9 && bar.includes('d') || (y === 5 || y === 6) && bar.includes('g') ||
      x < 2 && bar.includes(y < 6 ? 'f' : 'e') || x > 4 && bar.includes(y < 6 ? 'b' : 'c');
  }

  /** 一串會變的數字亮哪幾顆燈，從第 0 列開始；show 是它跟著哪個值變。places 先留好幾位的位置，由左填起，已經打的號碼不會移動。 */
  function digits(cols, text, show, size = 'mini', places = 0) {
    const [w, h, gap, test] = size === 'mini' ? [7, 12, 2, mini] : [12, 19, 3, number];
    const wide = ch => (ch === ':' ? 3 : w);
    const list = Array.from(text), cells = [];
    const span = list.reduce((sum, ch) => sum + wide(ch) + gap, -gap);
    let left = Math.floor((cols - (places ? places * (w + gap) - gap : span)) / 2);
    const box = [left, 0, span, h];
    for (const ch of list) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < wide(ch); x++) {
          const on = ch === ':' ? Math.abs(Math.abs(y - (h - 1) / 2) - h / 4.4) < 1.6
            : ch === '%' ? percent(x, y) : test(ch, x, y);
          if (on) cells.push([left + x, y]);
        }
      }
      left += wide(ch) + gap;
    }
    return { text, show, cells, box };
  }

  /* ───────── 燈珠圖形：原點在中心，單位是一顆燈；回傳 0 不亮、1 全亮、中間值較暗 ───────── */
  const bits = rows => (x, y) => rows[y + (rows.length >> 1)]?.[x + (rows[0].length >> 1)] === '#';
  const question = bits(['..#####..', '.#######.', '###...###', '##.....##', '.......##', '......###', '.....###.',
    '....###..', '...###...', '...##....', '.........', '...##....', '...##....']);
  const segment = (x, y, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };
  const box = (x, y, w, h, r = 2) => {
    const dx = Math.abs(x) - w + r, dy = Math.abs(y) - h + r;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
  };

  const percent = (x, y) => Math.hypot(x - 2, y - 4) < 2.6 || Math.hypot(x - 9, y - 14) < 2.6 || segment(x, y, 10, 1, 1, 17) < 0.95;

  /** 二十九格見方的通行碼，跟真的 QR 一樣有三個定位方塊。 */
  function code(x, y) {
    const i = Math.round(x) + 14, j = Math.round(y) + 14;
    if (i < 0 || j < 0 || i > 28 || j > 28) return false;
    for (const [a, b] of [[3, 3], [25, 3], [3, 25]]) {
      const d = Math.max(Math.abs(i - a), Math.abs(j - b));
      if (d <= 4) return d === 3 || d <= 1;
    }
    const n = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
    return n - Math.floor(n) > 0.47;
  }

  /** 十三格見方的小通行碼：放在手機螢幕裡，或印在票上。 */
  function tiny(x, y) {
    const i = Math.round(x) + 6, j = Math.round(y) + 6;
    if (i < 0 || j < 0 || i > 12 || j > 12) return false;
    for (const [a, b] of [[1.5, 1.5], [10.5, 1.5], [1.5, 10.5]]) {
      const d = Math.max(Math.abs(i - a), Math.abs(j - b));
      if (d < 2.8) return d < 2;
    }
    return Math.sin(i * 7.13 + j * 3.71) > 0;
  }

  /** 螢幕上亮著通行碼的手機，tall 是半高。 */
  const handheld = tall => (x, y) => {
    const d = box(x, y, 9.4, tall, 2.5);
    if (d > 0) return 0;
    if (d > -1.5) return 1;
    if (y > tall - 3.6) return Math.abs(x) < 1.6 && y < tall - 2.4 ? 1 : 0;
    return tiny(x, y + 2) ? 1 : 0;
  };

  const art = {
    // 還沒到時間：放下來的橫桿
    barrier(x, y) {
      if (Math.abs(x) > 25.5 || Math.abs(y) > 8.4) return 0;
      if (Math.abs(y) > 7.4) return 1;
      const d = x + y + 26;
      return Math.abs(y) < 6 && d >= 0.5 && d <= 51.5 && (d % 13 + 13) % 13 < 7.6 ? 1 : 0;
    },
    // 時間已經過了：時鐘，走過的那一塊是亮的
    clock(x, y) {
      const r = Math.hypot(x, y);
      if (r > 14.6) return 0;
      if (r > 12) return 1;
      if (Math.abs(x) <= 1 && y <= 1 && y >= -9 || segment(x, y, 0, 0, 5.6, 4) < 1.35) return 1;
      const turn = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
      return r < 10.4 && turn < 2.19 ? 0.34 : 0;
    },
    // 過期：沙漏，沙全部漏完
    hourglass(x, y) {
      const a = Math.abs(x);
      if (Math.abs(y) > 15) return 0;
      if (Math.abs(y) > 13) return a <= 11 ? 1 : 0;
      const wall = 1 + Math.max(0, Math.abs(y) - 1.2) * 0.72;
      if (Math.abs(a - wall) < 0.95) return 1;
      return a < wall - 1.4 && y > 6 + a * 0.45 ? 1 : 0;
    },
    // 用過了：印著通行碼的票，票根已經撕掉
    torn(x, y) {
      const tooth = Math.abs((y + 40) % 4 - 1.5) < 1 ? 1 : 0;
      if (x < 9) {
        if (x < -24 || x > 5 + tooth || Math.abs(y + 2) > 9 || Math.hypot(x + 25, y + 2) < 3.6) return 0;
        return tiny(x + 9, y + 2) ? 0 : 1;
      }
      return x >= 11 + tooth && x <= 24 && Math.abs(y - 4) <= 9 && !(Math.abs(x - 18.5) < 3 && [1, 4, 7].some(line => Math.abs(y - line) < 0.5)) ? 1 : 0;
    },
    // 已停用：禁止圈
    ban(x, y) {
      const r = Math.hypot(x, y);
      return r < 14.6 && (r > 11.4 || Math.abs(x - y) < 2.4) ? 1 : 0;
    },
    // 不是這扇門：三扇門，中間這扇打叉；不暗示方向
    doors(x, y) {
      if (y > 13 && y <= 14) return Math.abs(x) <= 27 ? 1 : 0;
      const side = Math.abs(x) > 9.5;
      const u = side ? Math.abs(x) - 19 : x;
      const d = box(u, y + 0.5, 6.6, 12.6, 1);
      if (d > 0) return 0;
      if (side) return d > -1.6 || Math.hypot(Math.abs(x) - 22, y) < 0.8 ? 0.55 : 0;
      return Math.abs(Math.abs(u) - Math.abs(y + 0.5)) < 1.3 && Math.abs(u) < 4.6 ? 0 : 1;
    },
    // 讀不到：通行碼缺了一角，變成問號
    unread(x, y) {
      if (x > 1 && y > 0) return question(Math.round(x) - 8, Math.round(y) - 8) ? 1 : 0;
      return code(x, y) ? 0.72 : 0;
    },
    // 還沒開通：鎖頭
    lock(x, y) {
      const r = Math.hypot(x, y + 5);
      if (y < -1) return y < -5 ? (r < 8.6 && r > 5.4 ? 1 : 0) : Math.abs(Math.abs(x) - 7) < 1.7 ? 1 : 0;
      if (box(x, y - 6.5, 12.4, 8, 2) > 0) return 0;
      return Math.hypot(x, y - 4.5) < 2.4 || Math.abs(x) < 1.2 && y > 4 && y < 11 ? 0 : 1;
    },
    // 其他原因：驚嘆號
    alert(x, y) {
      const inner = (14 - y) * 0.95, half = (y + 15) * 0.6;
      const edge = Math.min((half - Math.abs(x)) * 0.86, inner);
      if (y > 14.4 || edge < 0) return 0;
      if (edge < 2.3) return 1;
      return Math.abs(x) < 1.6 && (y > -5 && y < 5.5 || y > 7.4 && y < 10.5) ? 1 : 0;
    },
    check: (x, y) => (Math.min(segment(x, y, -12, 0, -4, 8.5), segment(x, y, -4, 8.5, 13, -10)) < 2.3 ? 1 : 0),
    code: (x, y) => (code(x, y) ? 1 : 0),
    // 正在產生的通行碼：上半已經亮了
    growing: (x, y) => (code(x, y) ? (y < 1 ? 1 : 0.2) : 0),
    bell(x, y) {
      if (Math.hypot(x, y - 10.5) < 2.7 && y > 9.5) return 1;
      if (y > 7.4 || y < -13) return 0;
      if (y < -10.5) return Math.abs(x) < 1.6 ? 1 : 0;
      const w = y < 3 ? 4.5 + Math.sqrt(Math.max(0, y + 10.5)) * 1.35 : 9.4 + (y - 3) * 0.75;
      return Math.abs(x) <= w ? 1 : 0;
    },
    phone: handheld(15),
    // 有人接了：戴著耳機麥克風的值班人員。勾只留給放行
    operator(x, y) {
      const u = Math.abs(x), head = Math.hypot(x, (y + 5) * 0.86), band = Math.hypot(x, y + 6);
      if (head < 5.3) return 1;
      if (y < -5 && band > 8.4 && band < 10.6) return 1;
      if (box(u - 9.5, y + 3.5, 1.6, 3.6, 1) <= 0) return 1;
      if (Math.min(segment(x, y, 9.5, 0, 8, 3.6), segment(x, y, 8, 3.6, 3.4, 4.6)) < 0.8) return 1;
      return y > 7 && y < 15 && Math.hypot(x * 0.6, y - 16) < 9 ? 1 : 0;
    }
  };

  /** 把一個圖形點在燈窗上；k 是倍率，open 小於 1 時從兩側往中間合攏。 */
  function plot(s, shape, cy, { cx = (s.cols - 1) / 2, k = 1, color = 'amber', open = 1, wave } = {}) {
    const w = Math.ceil(28 * k), h = Math.ceil(16 * k);
    for (let y = Math.max(0, Math.floor(cy - h)); y <= Math.min(s.rows - 1, cy + h); y++) {
      for (let x = Math.max(0, Math.floor(cx - w)); x <= Math.min(s.cols - 1, cx + w); x++) {
        if (Math.abs(x - cx) < w * (1 - open)) continue;
        const power = shape((x - cx) / k, (y - cy) / k);
        if (power) s.dot(x, y, color, power * (wave ? wave(x - cx, y - cy) : 1));
      }
    }
  }

  const reasons = {
    'reject-qr': 'hourglass', 'reject-used': 'torn', 'reject-revoked': 'ban', 'reject-wrongdoor': 'doors',
    'reject-unknown': 'unread', 'reject-time': 'barrier', 'reject-late': 'clock', 'reject-face': 'lock', 'reject-gen': 'alert'
  };

  /** 這張畫面用哪一種語言排：en、ja；中文是空的。 */
  const tagOf = v => HT.words[v.s.lang]?.page[v.id] ? HT.words[v.s.lang].tag : '';
  /** 同一張畫面的中文版。燈板、圖形、鍵寬、圖示位置一律照它排，三種語言就是同一張底圖。 */
  function plain(v) {
    const s = { ...v.s, lang: '' };
    return tagOf(v) ? { ...v, s, c: HT.copy(v.id, v.ctx, { ...s, time: v.t.time }) } : v;
  }

  /** 標題怎麼斷行。中文四個字以內照文案，五個字以上拆成兩行；英文、日文照文案，長的一行只在詞與詞之間斷。 */
  function linesOf(v) {
    const { c } = v;
    if (v.fam === 'keypad') return [c.title];
    if (tagOf(v)) return c.lines.flatMap(line => line.split(/(?<=[をて録])(?=[ついし])/));
    if (c.lines.every(line => line.length <= 4)) return c.lines;
    if (c.title.length === 7) return [c.title.slice(0, 4), c.title.slice(4)];
    return c.lines.flatMap(line => {
      if (line.length <= 4 || /[a-z]/i.test(line)) return line;
      const split = line.endsWith('？') ? 2 : 3;
      return [line.slice(0, split), line.slice(split)];
    });
  }
  const isClock = v => v.fam === 'idle' && !v.c.title;
  const isMain = v => v.fam === 'main';
  const isMirror = v => isMain(v) && v.id !== 'main-offline' || v.id === 'reg-capture';
  const isDark = v => v.fam === 'closed' || v.id === 'exit-idle';
  const isExit = v => /^exit-(pass|overtime)$/.test(v.id);
  const isTicket = v => v.id === 'pass-qr' || v.id === 'pass-visitor' || isExit(v);
  const icon = name => (name ? HT.icon(name, 'bold') : '');
  const esc = HT.esc;
  const tongues = langs => langs.map(name => `<button type="button" data-act="lang">${esc(name)}</button>`).join('　');
  // 主畫面的語言入口：箭頭燈左右各一個，只列另外兩種；沒有外語的場所就沒有。
  const sides = c => (c.tongues ? `<div class="dt-sides">${c.tongues.map(({ label, tag }) => `<button type="button" data-act="lang" lang="${tag}">${esc(label)}</button>`).join('')}</div>` : '');

  /* ───────── 按鍵：每一種寬度都是一顆完整算好的鍵帽，一比一放上去；room 是中文有幾個字，圖示照它留位置，換語言不會跑 ───────── */
  function cap(a, finish, size, mark = '', cls = '', room = a.label.length) {
    const attr = a.key != null ? `data-key="${a.key}"` : `data-act="${esc(a.act)}"`;
    const value = a.value ? `<small>${esc(a.value)}</small>` : '';
    return `<button type="button" ${attr} class="dt-key dt-${finish} dt-w${size} ${cls}" style="--room:${room}">
      <span>${icon(mark)}<b>${esc(a.label)}</b>${value}</span></button>`;
  }
  const markOf = a => a.icon || ({ 取消: 'x', Cancel: 'x', キャンセル: 'x', 離開: 'sign-out' })[a.label] ||
    ({ back: 'arrow-u-up-left', home: 'check', skip: 'x', reg: 'user-plus', retry: 'arrows-clockwise', 'usb-retry': 'arrows-clockwise', call: 'phone-call' })[a.act] || 'arrow-right';
  const finishOf = a => (a.kind === 'primary' ? 'signal' : 'carbon');

  /** 底下永遠只有一排鍵：一顆就照字寬，兩顆就一大一小，字長的拿大的；返回固定在左邊。字寬都看中文。 */
  function controls(v) {
    const row = c => [...(c.actions || [])].sort((a, b) => (b.kind === 'back') - (a.kind === 'back'));
    const list = row(v.c), room = row(plain(v).c).map(a => a.label.length);
    if (!list.length) return '';
    if (list.length === 1) {
      const [a] = list;
      const size = a.kind !== 'back' ? 228 : room[0] > 2 ? 132 : 110;
      return `<div class="dt-controls">${cap(a, finishOf(a), size, markOf(a), 'dt-flat', room[0])}</div>`;
    }
    const wide = room[0] > room[1] || room[0] === room[1] && list[0].kind === 'primary' ? 0 : 1;
    const big = list.findIndex(a => a.kind === 'primary');
    const lead = Math.max(...room) > 4 ? wide : big;
    return `<div class="dt-controls dt-pair">${list.map((a, i) => cap(a, finishOf(a), i === lead ? 132 : 88, markOf(a))).join('')}</div>`;
  }

  /* ───────── 各家族的版面 ───────── */
  // 說明在停頓的地方換行：中文的逗號、英文的句點、日文的空格。
  const pause = html => html.replace('，', '，<br>').replace('. ', '.<br>').replace('　', '<br>');
  const say = v => (v.id === 'main-search' ? '' : pause(esc(v.c.sub)));
  // 底下那句話與一道燈：燈孔直接鑽在機殼上，往下指著掃碼環。
  const cue = v => v.id === 'main-aligned' ? '' : `<p>${icon('qr-code')}<span>${esc(v.id === 'main-search' ? v.c.sub : v.c.note || '')}</span></p>
    <canvas class="dt-beam" width="273" height="104" data-dt-pitch="${fine}"></canvas>`;

  function mirror(v) {
    const c = v.c;
    const back = `<div class="dt-cam">${v.cam()}</div><i class="dt-grille"></i><i class="dt-grille dt-open"></i>`;
    const gear = c.gear ? `<button type="button" class="dt-gear" data-act="gear" aria-label="${esc(HT.screens['admin-settings'].cn)}">${icon('gear-six')}</button>` : '';
    if (v.id === 'reg-capture') {
      return panel(86, fine, `${c.title}`, `<div class="dt-say">${esc(c.sub)}<b><span data-show="pct">${c.pct}</span>%</b></div>`, back) + controls(v);
    }
    return panel(73, fine, c.title, `<div class="dt-say">${say(v)}</div>`, back) + gear + controls(v) + `<div class="dt-cue">${cue(v)}</div>` + sides(c);
  }

  function offline(v) {
    const c = v.c;
    return panel(73, fine, c.title, `<div class="dt-reason">${tagOf(v) ? pause(esc(c.sub)) : esc(c.sub)}</div>`) +
      `<button type="button" class="dt-gear" data-act="gear" aria-label="${esc(HT.screens['admin-settings'].cn)}">${icon('gear-six')}</button>` +
      controls(v) + `<div class="dt-cue">${cue(v)}</div>` + sides(c);
  }

  // 只放標題的燈窗：中文字多就整片換密一點的燈。
  function padPitch(v) {
    const n = plain(v).c.title.length;
    return n <= 4 ? 13 : n === 5 ? 11 : 10;
  }

  function menu(v) {
    const { c } = v, pitch = padPitch(v);
    const list = c.items.map(a => cap(a, a.act === 'call' ? 'signal' : 'carbon', 228, markOf(a), 'dt-flat')).join('');
    return panel(Math.round(364 / pitch), pitch, c.title) + `<div class="dt-options">${list}</div>` + controls(v);
  }

  // 五種鍵盤的燈窗一樣高，數字永遠亮在同一個位置。
  function keypad(v) {
    const { c } = v, pitch = padPitch(v);
    const slots = c.show ? '' : Array.from({ length: c.dots }, (_, i) => `<i hidden data-digit="${i}"></i>`).join('');
    const num = k => cap({ key: k, label: k }, 'stone', 71, '', 'dt-num');
    const pad = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(num).join('') +
      cap(c.actions[0], 'carbon', 71) + num(0) + cap({ act: 'clear', label: c.clear }, 'carbon', 71) +
      cap({ act: 'ok', label: c.ok }, 'signal', 229, 'arrow-right', 'dt-confirm', plain(v).c.ok.length);
    return panel(Math.round(396 / pitch), pitch, c.title, `${slots}${c.sub ? `<div class="dt-readout">${esc(c.sub)}</div>` : ''}`) + `<div class="dt-pad">${pad}</div>`;
  }

  // 放行用大顆的燈，字越少燈越大。
  function passPitch(v) {
    const n = plain(v).c.title.length;
    return n < 3 ? large : n < 4 ? middle : fine;
  }

  // 名字照中文標題的下緣放；外語標題比較高的，亮燈的時候再往下讓，見 lettering。
  function pass(v) {
    const c = v.c, pitch = passPitch(v), rows = Math.round(1368 / pitch), count = linesOf(plain(v)).length;
    const extra = c.note ? `<small>${esc(c.note)}</small>` : '';
    const end = (firstRow(plain(v), count, { rows, cols: Math.floor(744 / pitch) }) + count * 13 - 2) * pitch / 3;
    const top = Math.round(end + (!isTicket(v) ? 10 : pitch === large ? 6 : 2));
    return panel(rows, pitch, c.title, `<div class="dt-record" style="top:${top}px"><b>${esc(c.name)}${extra}</b><p>${pause(esc(c.sub))}</p></div>`);
  }

  const keep = text => esc(text).replace(/通行碼|登記碼|對準下方|重新預約|邀請你的人|延長|再試一次|LINE/g, word => `<span class="dt-term">${word}</span>`);

  function reject(v) {
    const { c } = v;
    const text = c.big && c.sub.startsWith(c.big) ? `<strong>${esc(c.big)}</strong>${esc(c.sub.slice(c.big.length))}` : pause(keep(c.sub));
    return panel(86, fine, c.title, `<div class="dt-reason">${text}</div>`) + controls(v);
  }

  /** 標題從第 first 列開始時，底下的白字該放在燈窗裡的哪個高度。 */
  const under = (v, first) => Math.round((first + linesOf(v).length * 13) * fine / 3 + 5);

  /** 狀態頁：上面一個燈珠圖形、中間大字、下面一句話。 */
  const figures = {
    'bell-sent': 'bell', 'call-sent': 'handset', 'call-accepted': 'operator', 'call-noanswer': 'handset',
    'lk-down': 'alert', 'usb_done': 'check', 'usb_fail': 'alert'
  };
  function status(v) {
    const c = v.c;
    return panel(70, fine, c.title) + `<div class="dt-below"><p>${pause(keep(c.sub))}</p></div>` + controls(v);
  }

  /** 一整片燈窗，沒有鍵：讀取中、正在開門、暫停使用、出口待機。 */
  function whole(v) {
    const c = v.c;
    return panel(105, fine, c.title, `<div class="dt-record" style="top:${under(v, 5)}px"><p>${pause(keep(c.sub))}</p>${c.langs ? `<p class="dt-langs">${tongues(c.langs)}</p>` : ''}</div>`) + controls(v);
  }

  function cooling(v) {
    const { c } = v;
    return panel(70, fine, `${c.title} ${c.big}`, `<div class="dt-unit">${esc(c.unit)}</div>`) + `<div class="dt-below"><p>${pause(keep(c.sub))}</p></div>` + controls(v);
  }

  function choice(v) {
    const { c } = v;
    return panel(86, fine, c.title, `<div class="dt-say">${pause(keep(c.sub))}<small>${esc(c.note).replace(/^\d+/, n => `<span data-show="left">${n}</span>`)}</small></div>`) + controls(v);
  }

  function guide(v) {
    const { c } = v, list = c.steps.map((step, i) => `<li><b>${i + 1}</b><span>${keep(step)}</span></li>`).join('');
    return panel(86, fine, c.title, `<ol class="dt-steps" style="top:${under(v, 3) + 5}px">${list}</ol>`) + controls(v);
  }

  function confirm(v) {
    const { c } = v;
    const rows = c.rows.map(([k, x]) => `<div><span>${esc(k)}</span><b>${esc(x)}</b></div>`).join('');
    return panel(86, fine, c.title, `<div class="dt-rows">${rows}</div>`) + controls(v);
  }

  // 五格亮度：按得到的範圍五等分到螢幕兩邊，看得到的鍵帽兩端跟燈窗外框切齊。
  function slider(v) {
    const { c } = v;
    const levels = c.levels.map(n => `<button type="button" class="dt-level" data-act="bl-set" data-val="${n}"><i class="dt-key dt-stone dt-w40 dt-num"><span><b>${n}</b></span></i></button>`).join('');
    return panel(66, fine, `${c.title} ${c.value}%`) + `<div class="dt-levels">${levels}</div>` + controls(v);
  }

  function render(v) {
    const c = v.c;
    if (isClock(v)) return panel(57, large, v.t.time) +
      (c.note || c.langs ? `<div class="dt-idle-note">${c.note ? esc(c.note) : tongues(c.langs)}</div>` : '');
    if (isMirror(v)) return mirror(v);
    if (isMain(v)) return offline(v);
    if (v.fam === 'pass') return pass(v);
    if (v.fam === 'reject') return reject(v);
    if (c.items) return menu(v);
    if (v.fam === 'keypad') return keypad(v);
    if (v.fam === 'slider') return slider(v);
    if (v.fam === 'cool') return cooling(v);
    if (c.steps) return guide(v);
    if (c.rows) return confirm(v);
    if (v.id === 'reg-choice') return choice(v);
    if (isDark(v) || v.fam === 'wait') return whole(v);
    return status(v);
  }

  /* ───────── 會動的燈：每一段都只重畫自己那幾列 ───────── */
  // 一道箭頭：登記臉部時在最上面指鏡頭；刷碼時在最底下指掃碼環，光從兩端往尖端流。
  function chevron(s, top, phase, down) {
    for (let x = -8; x <= 8; x++) {
      const depth = Math.round(Math.abs(x) * 0.5);
      const power = 0.66 + 0.34 * Math.cos(phase * Math.PI * 2 + depth * 0.62);
      for (let j = 0; j < 2; j++) s.dot((s.cols - 1) / 2 + x, top + j + (down ? 4 - depth : depth), 'amber', power);
    }
  }

  // 臉的外框：對準之後一顆一顆繞著亮起來，登記時照進度亮。
  const orbit = Array.from({ length: 720 }, (_, i) => {
    const t = i / 720 * Math.PI * 2;
    return `${Math.round(28 + 13 * Math.sin(t))},${Math.round(17.5 - 17 * Math.cos(t))}`;
  }).filter((p, i, all) => all.indexOf(p) === i).map(p => p.split(',').map(Number));
  function halo(s, progress, color = 'amber', top = 0) {
    orbit.forEach(([x, y], i) => s.dot(x, top + y, color, i / orbit.length < progress ? 1 : 0.16));
  }

  function passage(s, progress, mode) {
    // 正面看是兩扇滑開的門；掃碼時是往裡收的車道，出門則反過來往外開。
    const mid = (s.cols - 1) / 2;
    const pair = (x, y, power = 1) => {
      const dx = Math.round(x * progress);
      s.dot(mid - dx, y, 'mint', power);
      if (dx > 0) s.dot(mid + dx, y, 'mint', power);
    };
    if (mode === 'face') {
      const reach = Math.round(mid * 22 / 15), slant = Math.round(mid * 13 / 15);
      for (let y = -reach; y <= reach; y++) {
        const cut = Math.max(0, Math.abs(y) - slant), row = (s.rows >> 1) + y;
        pair(mid - 1 - cut, row, cut === 0 ? 0.64 : 1);
        if (cut > 1) pair(mid - cut, row);
      }
      return;
    }
    for (let y = 0; y <= 24; y++) {
      const depth = mode === 'exit' ? 24 - y : y;
      const edge = 4 + Math.floor(depth * 0.4);
      pair(edge, y + 2);
      pair(edge + 1, y + 2);
      if ([1, 2, 7, 8, 9, 15, 16, 17, 18, 19].includes(depth)) s.dot(15, y + 2, 'mint', progress * 0.83);
    }
  }

  const receiver = [
    '011111', '111111', '1111111', '1111111', '11111111', '11111111', '1111111',
    '011111', '011111', '0011111', '00111111', '000111111',
    '0000111111100011', '000001111111111111', '00000011111111111111',
    '00000000111111111111', '00000000011111111111', '00000000000111111111',
    '0000000000000011111'
  ];
  function handset(s, phase, silent) {
    receiver.forEach((line, y) => [...line].forEach((bit, x) => {
      if (bit === '1') s.dot(17 + x, 11 + y);
    }));
    for (let x = 0; x <= 13; x++) {
      for (let y = 0; y <= 13; y++) {
        const r = Math.hypot(x, y);
        if (r < 4 || r >= 14 || (r - 4) % 4 > 1.85) continue;
        const wave = 0.68 + 0.32 * Math.cos(phase * Math.PI * 2 - r * 0.44);
        s.dot(27 + x, 19 - y, 'amber', silent ? 0.16 : wave);
      }
    }
  }

  // 門鈴響：鐘身不動，兩側的聲波往外走。
  function ringing(s, phase) {
    plot(s, art.bell, 17);
    for (let y = 4; y <= 28; y++) {
      for (let x = 13; x <= 26; x++) {
        const r = Math.hypot(x - 2, y - 15), k = Math.floor((r - 13) / 4.4);
        if (k < 0 || k > 2 || (r - 13) % 4.4 > 1.8 || Math.abs(y - 15) > (x - 2) * 0.62) continue;
        const power = 0.62 + 0.38 * Math.cos(phase * Math.PI * 2 - r * 0.5);
        s.dot(28 + x, y, 'amber', power);
        s.dot(28 - x, y, 'amber', power);
      }
    }
  }

  // 兩扇關著的門，中縫的光由下往上走，接到「請進」就往兩邊推開。
  function leaves(s, phase) {
    for (let y = 3; y < 57; y++) {
      for (let x = 0; x <= 19; x++) {
        const frame = x >= 18 || y < 5 || y > 54;
        const seam = x < 2;
        const knob = x >= 4 && x <= 5 && y >= 28 && y <= 33;
        if (!frame && !seam && !knob) continue;
        const power = seam ? 0.3 + 0.7 * Math.max(0, Math.cos(phase * Math.PI * 2 + y * 0.12)) : knob ? 0.9 : 0.5;
        s.dot(28 - x - 0, y, 'amber', power);
        if (x) s.dot(28 + x, y, 'amber', power);
      }
    }
  }

  function scanning(s, phase) {
    const line = 3 + phase * 42;
    plot(s, art.code, 24, { k: 1.4, wave: (x, y) => 0.42 + 0.58 * Math.exp(-(((y + 24 - line) / 5) ** 2)) });
  }

  function dots5(s, phase) {
    for (let i = 0; i < 5; i++) {
      const power = 0.22 + 0.78 * Math.max(0, Math.cos((phase - i / 5) * Math.PI * 2)) ** 2;
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (Math.hypot(x - 2.5, y - 2.5) < 3.1) s.dot(8 + i * 9 - 1 + x, 6 + y, 'amber', power);
    }
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /** 標題從第幾列開始。 */
  function firstRow(v, count, s) {
    if (isMirror(v)) return 47;
    if (isMain(v) || v.fam === 'reject' || v.c.steps || v.c.rows) return 3;
    if (v.id === 'reg-choice') return 33;
    if (isTicket(v)) return s.cols === 31 ? 2 : 4;
    if (v.id === 'reg-pass') return count > 1 ? 50 : 54;
    if (v.fam === 'pass') return Math.floor((s.rows - count * 13 + 2) / 2) - (count > 1 ? 1 : 4);
    if (v.fam === 'keypad') return s.cols > 57 ? 4 : 3;
    if (v.fam === 'slider' || v.fam === 'cool') return 4;
    if (v.fam === 'wait' || isDark(v)) return 5;
    if (v.c.items) return Math.floor((s.rows - 11) / 2);
    return count > 2 ? 25 : count > 1 ? 41 : 47;
  }

  function lettering(v, el) {
    const canvas = el.querySelector('canvas'), board = plate(el), tag = tagOf(v), lines = linesOf(v);
    const color = v.fam === 'pass' ? 'mint' : v.id === 'pin-error' ? 'red' : 'amber', stride = lines.length > 2 ? 14 : 13;
    if (!tag) return write(canvas, legend(board.cols, lines, firstRow(v, lines.length, board), stride), color);

    // 外語的字疊在中文那塊燈板上：燈距由大到小試，第一個排得下的就用，再對齊中文標題的正中間。
    const space = seat(v, lines.length, board), { pitch, set, high } = fit(tag, lines, space);
    const y = Math.max(8, space.mid - high / 2), k = pitch / 3;
    canvas.dataset.dtPitch = pitch;
    canvas.height = (lines.length * 13 + 2) * pitch;   // 上下各多兩列，光暈才不會被切掉
    canvas.style.cssText = `top:${y - 2 * k}px;height:${canvas.height / 3}px`;
    write(canvas, centre(Math.floor(744 / pitch), set, 2, 13), color);
    const record = v.fam === 'pass' && el.querySelector('.dt-record');
    if (record) record.style.top = `${Math.max(parseFloat(record.style.top), Math.round(y + high + (isTicket(v) ? 2 : 10)))}px`;
  }

  /** 外語標題能用的地方，單位是像素：mid 是正中間的高度，wide、high 是最多多寬多高，most 是最大的燈距。 */
  function seat(v, count, board) {
    const zh = plain(v), lines = isTicket(v) ? linesOf(zh).length : count;   // 掃碼放行、道別：不管幾行都對齊中文那一行
    const mid = (firstRow(zh, lines, board) + (lines * 13 - 2) / 2) * board.pitch / 3;
    return { mid, most: Math.max(board.pitch, fine), wide: v.id === 'pass-face' ? 200 : 248, high: isExit(v) ? 104 : 200 };
  }

  function fit(tag, lines, { wide, high, most }) {
    for (const pitch of [24, 21, 18, 15, 13, 12, 11, 10]) {
      const tall = (lines.length * 13 - 2) * pitch / 3, room = Math.min(wide * 3 / pitch, Math.floor(744 / pitch) - 2);   // 左右各留一顆
      const set = pitch <= most && tall <= high && typeset(tag, lines, room);
      if (set) return { pitch, set, high: tall };
    }
  }

  /** 這張畫面會動的燈：top 起共 rows 列；loop 是常駐的慢循環，其餘只在換頁時跑一次。 */
  function signal(v) {
    const id = v.id;
    if (id === 'main-aligned') return { rows: 36, top: 7, frame: (s, t) => halo(s, t) };
    if (id === 'reg-capture') return { rows: 43, still: true, frame: s => { const pct = v.s.pct ?? 60; chevron(s, 1, pct / 20); halo(s, pct / 100, 'amber', 7); } };
    if (id === 'reg-scan') return { rows: 32, top: 5, loop: true, frame: (s, t) => { plot(s, art.phone, 15.5, { cx: 28 }); descend(s, t); } };
    if (v.c.steps && v.c.steps.length < 3) return { rows: 32, top: 50, loop: true, frame: (s, t) => { plot(s, art.phone, 15.5, { cx: 28 }); descend(s, t); } };
    if (id === 'main-offline') return { rows: 32, top: 39, loop: true, frame: (s, t) => { plot(s, art.phone, 15.5, { cx: 28 }); descend(s, t); } };
    if (isMain(v)) return { loop: true };
    if (id === 'call-sent') return { rows: 33, top: 3, loop: true, frame: handset };
    if (id === 'call-noanswer') return { rows: 33, top: 3, still: true, frame: s => handset(s, 0, true) };
    if (id === 'bell-sent') return { rows: 34, top: 5, loop: true, frame: ringing };
    if (id === 'call-unknown') return { rows: 20, top: 5, loop: true, frame: dots5 };
    if (id === 'lk-wait') return { rows: 60, top: 40, loop: true, frame: leaves };
    if (id === 'usb_wait') return { rows: 20, top: 58, loop: true, frame: dots5 };
    if (id === 'scanning') return { rows: 48, top: 46, loop: true, frame: scanning };
    if (figures[id]) return { rows: 35, top: 4, frame: (s, t) => plot(s, art[figures[id]], 17, { open: t }) };
    if (v.fam === 'reject') return { rows: 35, top: 48, frame: (s, t) => plot(s, art[reasons[id]], 17, { color: 'red', open: t }) };
    if (id === 'reg-pass') return { rows: 38, top: 10, frame: (s, t) => { halo(s, t, 'mint'); plot(s, art.check, 18, { k: 0.72, color: 'mint', open: t }); } };
    if (id === 'reg-choice') return { rows: 30, top: 2, still: true, frame: portrait };
    if (isTicket(v) && passPitch(v) === large) return { rows: 29, top: 25, frame: (s, t) => passage(s, t, isExit(v) ? 'exit' : 'scan') };
    if (isExit(v)) return { rows: 42, top: 32, frame: outward };
    if (id === 'pass-face') return { rows: Math.round(1368 / passPitch(v)), frame: (s, t) => passage(s, t, 'face') };
    if (id === 'ud-na' || isDark(v)) return { rows: 35, top: 56, still: true, frame: s => (id === 'exit-idle' ? plot(s, art.phone, 17) : id === 'ud-exit-idle' ? opening(s) : plot(s, art.barrier, 12, { color: 'red' })) };
    return null;
  }

  // 手機兩側往下流的箭頭：把碼拿到下面去。
  function descend(s, phase) {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        for (let x = -4; x <= 4; x++) {
          const y = 6 + k * 8 - Math.abs(x) * 0.75;
          const power = 0.3 + 0.7 * Math.max(0, Math.cos((phase - k / 3) * Math.PI * 2));
          for (let j = 0; j < 2; j++) s.dot(28 + side * 19 + x, Math.round(y) + j, 'amber', power);
        }
      }
    }
  }

  // 三個字的道別用中間密度的燈，車道一樣往外開。
  function outward(s, progress) {
    const length = s.rows - 3;
    for (let y = 0; y < length; y++) {
      const edge = Math.round((5 + (length - 1 - y) * 0.34) * progress);
      for (let k = 0; k < 2; k++) {
        s.dot(20 - edge - k, y + 1, 'mint');
        s.dot(20 + edge + k, y + 1, 'mint');
      }
      if ((y + 4) % 13 < 6) s.dot(20, y + 1, 'mint', progress * 0.83);
    }
  }

  // 一扇開著的門：左邊門框，右邊推開的門片。
  function opening(s) {
    for (let y = 2; y <= 32; y++) {
      for (let x = 14; x <= 42; x++) {
        const frame = (x < 16 || x > 30 && x < 33 || y < 4) && x < 33;
        const slope = (x - 32) * 0.55;
        const leaf = x >= 32 && x <= 41 && (Math.abs(y - 3 - slope) < 1.1 || Math.abs(y - 32 + slope * 0.2) < 1.1 || x > 39.5 && y > 3 + slope);
        if (frame || leaf) s.dot(x, y, 'mint', frame ? 1 : 0.7);
      }
    }
  }

  // 要不要登記臉部：對焦框裡一個半身人形。
  function portrait(s) {
    for (let y = 0; y < 30; y++) {
      for (let x = 11; x <= 45; x++) {
        const u = Math.abs(x - 28), edge = Math.max(u - 15, Math.abs(y - 14.5) - 12.5);
        const corner = edge > 0 && edge <= 2 && u > 9 && Math.abs(y - 14.5) > 7;
        const head = Math.hypot(u, (y - 10) * 0.86) < 5.4;
        const body = y > 17 && y < 26 && Math.hypot(u * 0.86, (y - 27.5) * 0.98) < 9.6;
        if (corner || head || body) s.dot(x, y);
      }
    }
  }

  /** 在燈窗裡另開一張畫布，從燈板第 top 列起共 rows 列；kind 是 text 就只放字，沒寫就是圖案。 */
  function strip(el, rows, top = 0, kind = '') {
    const layer = document.createElement('canvas'), { pitch } = plate(el);
    layer.className = 'dt-strip';
    layer.width = 744;
    layer.height = pitch * rows;
    layer.dataset.dtPitch = pitch;
    if (kind) layer.dataset.layer = kind;
    layer.style.cssText = `top:${top * pitch / 3}px;height:${layer.height / 3}px`;
    el.querySelector('canvas').after(layer);
    return layer;
  }

  /** 開始一張畫面的燈；回傳停止的方法。main 之間切換會重複呼叫，鏡頭不重來。 */
  function start(el, v, from) {
    if (isClock(v)) return () => {};
    let timer = 0, stopped = false;
    const active = () => !stopped && el === v.door.stage;
    fontReady.then(() => { if (!stopped) lettering(v, el); });
    const motion = signal(v);
    const stop = () => { stopped = true; clearTimeout(timer); };
    if (!motion) return stop;

    const layer = motion.rows && strip(el, motion.rows, motion.top);
    const beam = el.querySelector('.dt-beam');
    const paint = t => {
      if (layer) motion.frame(surface(layer), t);
      if (beam) chevron(surface(beam), 1, t, true);
    };
    if (motion.still) el.dtPaint = paint;
    const entering = from && from !== v.id;   // 同一頁只換語言時不重播
    if (motion.still || reduced.matches || !v.door.o.live || (!entering && !motion.loop)) {
      paint(motion.loop ? 0 : 1);
      return stop;
    }
    // 常駐光每 4.8 秒只更新二十格。開閘與合攏在半秒內跑完一次。
    const began = performance.now();
    const length = v.id === 'main-aligned' ? 940 : 510;
    function advance() {
      if (!active()) return;
      const elapsed = performance.now() - began;
      if (motion.loop) {
        paint(Math.floor(elapsed / 240) % 20 / 20);
        timer = setTimeout(advance, 240 - elapsed % 240);
        return;
      }
      const step = Math.min(1, elapsed / length);
      paint(1 - (1 - step) ** 2);
      if (step < 1) timer = setTimeout(advance, 30);
    }
    // 引擎在 mount 之後才把這張設成目前畫面，第一格先畫好、下一輪再開始走。
    paint(motion.loop ? 0 : 0.02);
    timer = setTimeout(advance, 30);
    return stop;
  }

  function mount(el, v, from) {
    el.dtStop = start(el, v, from);
    return () => el.dtStop();
  }

  /** 看鏡頭、辨識中、沒認出來是同一扇窗：只換字和燈的亮度，鏡頭畫面不中斷。 */
  function update(el, v, from) {
    if (!isMain(v) || !isMirror(v) || !/^main-(search|aligned|unrec)$/.test(from)) return false;
    el.dtStop();
    el.querySelectorAll('.dt-strip').forEach(layer => layer.remove());
    el.querySelector('.dt-field').setAttribute('aria-label', v.c.title);
    el.querySelector('.dt-say').innerHTML = say(v);
    el.querySelector('.dt-cue').innerHTML = cue(v);
    el.dtStop = start(el, v, from);
    return true;
  }

  function transition(oldEl, el, from, to) {
    if (reduced.matches) return 0;
    const duration = 280;
    const easing = 'cubic-bezier(.25,.72,.24,1)';
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing });
    if (to === 'pass-face') {
      const result = el.querySelectorAll('[data-layer="text"], .dt-record');
      for (const part of result) {
        part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 245, delay: 260, fill: 'backwards' });
      }
    }
    return duration;
  }

  /** 會跟著數值重畫的那一條燈，第一次用到才建；kind 同 strip。 */
  const band = (el, rows, top, kind = '') => el.querySelector(`.dt-strip${kind ? '[data-layer]' : ':not([data-layer])'}`) || strip(el, rows, top, kind);
  /** 只在數值真的變了才重畫。 */
  function changed(el, value) {
    if (el.dataset.drawn === String(value)) return false;
    el.dataset.drawn = value;
    return true;
  }

  // 四乘四燈組切去四角。空位只亮輪廓，輸入後填滿，單色也能計數。
  function updateKeys(el, v) {
    el.querySelector('[data-act="ok"]').disabled = !el.classList.contains('can-ok');
    const text = v.s.digits;
    if (v.c.sub || !changed(el, text)) return;
    const slots = el.querySelectorAll('[data-digit]'), { cols, rows } = plate(el);
    const area = band(el, 13, Math.round(rows - 14.5), slots.length ? '' : 'text');
    if (!slots.length) return write(area, [digits(cols, text, 'digits', 'mini', v.c.max)]);
    const s = surface(area), first = Math.floor((cols - 47) / 2);
    slots.forEach((slot, i) => {
      const filled = i < text.length;
      const left = first + i * 6 + (i >= 4 ? 1 : 0);
      for (let j = 0; j < 16; j++) {
        const x = j % 4, y = Math.floor(j / 4);
        const outside = Number(x === 0 || x === 3) + Number(y === 0 || y === 3);
        if (outside === 1 || filled && !outside) s.dot(left + x, 5 + y, filled ? 'amber' : 'dim');
      }
    });
  }

  // 亮度：大數字、二十格光條、按著不起來的那顆鍵，三個都跟著同一個值。
  function dim(el, value) {
    write(band(el, 20, 21, 'text'), [digits(57, `${value}%`, 'bl', 'large')]);
    const s = surface(band(el, 16, 47));
    for (let i = 0; i < 20; i++) for (let y = 0; y < 10; y++) for (let x = 0; x < 2; x++) {
      s.dot(-1 + (i * 2.65 + 3 | 0) + x, 2 + y, i < value / 5 ? 'amber' : 'dim', i < value / 5 ? 1 : 0.42);
    }
    el.querySelectorAll('[data-val]').forEach(key => key.classList.toggle('on', +key.dataset.val === value));
  }

  function sync(el, v) {
    if (v.fam === 'keypad') return updateKeys(el, v);
    if (v.fam === 'cool') {
      const text = v.left == null ? v.c.big : `${Math.floor(v.left / 60)}:${String(v.left % 60).padStart(2, '0')}`;
      if (!changed(el, text)) return;
      el.querySelector('.dt-field').setAttribute('aria-label', `${v.c.title} ${text}`);
      return write(band(el, 20, 35, 'text'), [digits(57, text, 'mmss', 'large')]);
    }
    if (v.fam === 'slider') return changed(el, v.s.bl) && dim(el, v.s.bl);
    if (v.id === 'reg-capture' && el.dtPaint && changed(el, v.s.pct)) return el.dtPaint(1);
    if (!isClock(v) || !changed(el, v.t.time)) return;
    const canvas = el.querySelector('canvas');
    canvas.parentElement.setAttribute('aria-label', v.t.time);
    write(canvas, clock(v.t), 'still');
  }

  /* ───────── 手機上的通行證：同一塊鋁、同一種燈 ───────── */
  const cards = {
    ok: ['mint'], offline: ['mint'], early: ['amber'], soon: ['amber'], in: ['mint', 'check', 'mint'],
    preparing: ['amber', 'growing', 'amber'], expired: ['amber', 'hourglass', 'red'], used: ['amber', 'torn', 'red'], paused: ['amber', 'ban', 'red']
  };
  let inked = false;
  fontReady.then(() => { inked = true; });
  function cardLight(p) {
    const [tone, shape, hue] = cards[p.state];
    const canvas = document.createElement('canvas');
    canvas.width = 954;
    canvas.height = (p.qr ? 25 : 84) * fine;
    canvas.dataset.dtPitch = fine;
    const s = surface(canvas), title = Array.from(p.title);
    light(s, legend(s.cols, title.length > 5 ? [title.slice(0, 3).join(''), title.slice(3).join('')] : [p.title], 3, 13), tone);
    if (shape) plot(s, art[shape], title.length > 5 ? 60 : 56, { k: shape === 'torn' ? 1.12 : 1.5, color: hue });
    return canvas.toDataURL();
  }
  let count = 0;
  function passCard(p) {
    const id = `dt-card-${++count}`;
    // 字型還沒到就先留空位，到了再補上燈。
    if (!inked) fontReady.then(() => {
      let tries = 0;
      const fill = () => { const img = document.getElementById(id); if (img) img.src = cardLight(p); else if (++tries < 40) setTimeout(fill, 100); };
      setTimeout(fill);
    });
    const long = p.title.length > 5;
    return `<div class="dt-card ${p.qr ? 'dt-scan' : `dt-shape${long ? ' dt-two' : ''}`}">
      <div class="dt-rim"><div class="dt-field" role="img" aria-label="${esc(p.title)}">
        <img id="${id}" alt="" ${inked ? `src="${cardLight(p)}"` : ''}><p>${esc(p.sub)}</p></div></div>
      ${p.qr ? `<div class="dt-code">${p.qr}</div>` : ''}
      <footer><b>${esc(p.door)}</b><span>${esc(p.name)}</span></footer></div>`;
  }

  HT.theme({
    id: 'dots', name: '點陣',
    about: {
      world: '工地門口的一面燈板。遠看讀得出能不能進，走近才看見一顆一顆的燈珠。',
      hero: '同一面燈窗承載所有狀態。沒人時報時；有人來，每一顆燈珠孔透出鏡頭畫面，看得到自己；對準後孔開大、燈更亮，一圈燈繞著臉亮起來。可以進就從中間往兩邊推開，不能進就從兩側合攏成一個圖形。',
      material: '黑色陽極鋁機殼有橫向髮絲紋與一條倒角高光，燈窗前有一片玻璃。按鍵是一整顆射出成形的霧面鍵帽，鍵面微凹。全部由左上方同一盞柔光算出來。',
      type: '大字與數字都是燈珠：時鐘是自繪的十二欄數字，中文用 Cubic 11 逐格點亮。小字用 HT Sans TC，數字鍵用 Space Grotesk。',
      layout: '全部對齊中軸，上接鏡頭、下接掃碼環。燈窗佔滿上方，底下永遠只有一排鍵。刷臉放行把門向兩側推開，掃碼放行把結果舉到手機上方。',
      keys: '橘色是最該按的，象牙白是數字，深灰是其他。戴手套也按得準，按下去鍵帽往下沉、側面變窄。',
      motion: '可以進，燈從中間往兩邊推開；不能進，燈從兩側往中間合攏。等待時只有箭頭或聲波慢慢起伏。',
      fit: '預設給工地。場館入口、活動報到這種要遠遠看結果的地方也適合。'
    },
    swatch: ['#121315', '#ffb02e', '#ff6a1c', '#5cffab'], glow: '#ff9d2e',
    render, sync, mount, update, transition, passCard
  });
})();
