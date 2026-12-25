/*
 * 給門機輸出用：把一個畫面拆成「圖」和「字」兩層。
 *   new HT.Door(el, { …, layer: 'art' })   只畫圖。字的位置都留著、不畫；圖示算圖
 *   new HT.Door(el, { …, layer: 'text' })  只畫字，底是透明的
 *   HT.texts(door.stage)                   這一刻畫面上每一行字：內容、字型、大小、顏色、位置、角度、濃淡
 * 動作途中每一格叫一次 HT.texts，就是文字自己的動線。原型本身用不到這個檔。
 */
(function () {
  const HT = (window.HT = window.HT || {});
  const pen = document.createElement('canvas').getContext('2d');
  const num = (s) => parseFloat(s) || 0, near = (n) => Math.round(n * 100) / 100;

  /** 從 el 往上到舞台，累積角度與縮放（不含位移）、濃淡，並記下會讓字跟底圖混在一起的樣式 */
  const chain = (el, stage) => {
    let m = new DOMMatrix(), fade = 1; const tied = new Set();
    for (let e = el; e && e !== stage.parentNode; e = e.parentElement) {
      const c = getComputedStyle(e), t = new DOMMatrix(c.transform === 'none' ? '' : c.transform);
      if (c.scale !== 'none') t.scaleSelf(...c.scale.split(' ').map(Number));
      if (c.rotate !== 'none') t.rotateSelf(num(c.rotate));
      m = new DOMMatrix([t.a, t.b, t.c, t.d, 0, 0]).multiply(m); fade *= +c.opacity;
      if (c.mixBlendMode !== 'normal') tied.add('混色');
      if (/text/.test(c.webkitBackgroundClip || c.backgroundClip) && c.backgroundImage !== 'none') tied.add(/url/.test(c.backgroundImage) ? '用圖填字' : '漸層填字');
      if ((c.maskImage || c.webkitMaskImage || 'none') !== 'none') tied.add('遮罩');
      if (c.filter !== 'none') tied.add('濾鏡');
      if (c.backdropFilter && c.backdropFilter !== 'none') tied.add('毛玻璃');
    }
    return { m, fade, tied };
  };

  /** 一段文字拆成畫面上的一行一行：往回走超過半個字就是換行 */
  const rows = (node, down) => {
    const out = [], r = document.createRange(), d = node.data; let row = null, end = 0;
    for (let i = 0; i < d.length;) {
      const w = d.codePointAt(i) > 65535 ? 2 : 1; r.setStart(node, i); r.setEnd(node, i + w); i += w;
      const b = r.getClientRects()[0]; if (!b || !b.width || !b.height) continue;
      const at = down ? b.top + b.height / 2 : b.left + b.width / 2;
      if (!row || at < end - 1) out.push((row = { text: '', l: b.left, t: b.top, r: b.right, b: b.bottom }));
      row.text += d.slice(i - w, i); row.l = Math.min(row.l, b.left); row.t = Math.min(row.t, b.top); row.r = Math.max(row.r, b.right); row.b = Math.max(row.b, b.bottom); end = at;
    }
    return out.filter((x) => x.text.trim());
  };

  /** 畫面上每一行字。x、y 是這行字左下角的基線起點（直排是這一行的正上方中心），matrix 是角度與縮放；font 依序找，第一個有這個字的就是；tied 有東西的字要靠底圖才成立 */
  HT.texts = (stage) => {
    const out = [], R = stage.getBoundingClientRect(), k = R.width / 272, w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT), own = new Set([...document.fonts].map((x) => x.family.replace(/"/g, '')));
    while (w.nextNode()) {
      const n = w.currentNode, el = n.parentElement; if (!n.data.trim()) continue;
      const c = getComputedStyle(el); if (c.visibility === 'hidden' || c.display === 'none' || /^(STYLE|SCRIPT)$/.test(el.tagName)) continue;
      const down = c.writingMode !== 'horizontal-tb', { m, fade, tied } = chain(el, stage), show = el.closest('[data-show]');
      pen.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; const f = pen.measureText('國'), up = f.fontBoundingBoxAscent, all = up + f.fontBoundingBoxDescent;
      for (const q of rows(n, down)) {
        const W = (q.r - q.l) / k, H = (q.b - q.t) / k, D = Math.abs(m.a * m.d) - Math.abs(m.b * m.c);
        const w0 = D ? (Math.abs(m.d) * W - Math.abs(m.c) * H) / D : W, h0 = D ? (Math.abs(m.a) * H - Math.abs(m.b) * W) / D : H;   // 還沒轉之前的寬高
        const cx = ((q.l + q.r) / 2 - R.left) / k, cy = ((q.t + q.b) / 2 - R.top) / k, px = down ? 0 : -w0 / 2, py = down ? -h0 / 2 : (up / all - 0.5) * h0;
        out.push({
          text: c.textTransform === 'uppercase' ? q.text.toUpperCase() : q.text, show: show ? show.dataset.show : '', key: el.closest('[data-act],[data-key]') ? 1 : 0, down: down ? 1 : 0,
          x: near(cx + m.a * px + m.c * py), y: near(cy + m.b * px + m.d * py), w: near(w0), h: near(h0), matrix: [m.a, m.b, m.c, m.d].map((v) => Math.round(v * 1e4) / 1e4),
          font: c.fontFamily.replace(/"/g, '').split(', ').filter((x) => own.has(x)), weight: +c.fontWeight, italic: c.fontStyle === 'normal' ? 0 : 1, size: num(c.fontSize), gap: num(c.letterSpacing), feature: c.fontFeatureSettings === 'normal' ? '' : c.fontFeatureSettings,
          align: c.textAlign, color: c.webkitTextFillColor || c.color, stroke: num(c.webkitTextStrokeWidth) ? `${c.webkitTextStrokeWidth} ${c.webkitTextStrokeColor}` : '', shadow: c.textShadow === 'none' ? '' : c.textShadow, fade: near(fade), tied: [...tied]
        });
      }
    }
    /* 燈珠拼的字畫在畫布上，由主題自己寫明內容與位置 */
    stage.querySelectorAll('[data-led]').forEach((e) => { try { out.push(...[].concat(JSON.parse(e.dataset.led))); } catch (x) { console.error('data-led 格式不對', x.message); } });
    return out;
  };
})();
