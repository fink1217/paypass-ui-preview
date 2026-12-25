/*
 * 真機：外框圖＋可點的螢幕＋掃碼環。
 * const d = new HT.Device(el, { w:452, door:{ theme:'dots', ctx:'worksite', screen:'idle' } });
 * d.door 就是 HT.Door；d.ring('blue'|'green'|'off') 換環燈（真機上環燈是硬體，這裡只是示範）。
 */
(function () {
  'use strict';
  const HT = window.HT;
  /** 座標都是圖上的像素：box＝機身本體（不含四周留的影子），screen＝螢幕，ring＝掃碼環（半徑、線寬） */
  const B = (HT.body = { img: 'assets/body/front.webp', shadow: 'assets/body/front-shadow.webp', w: 1664, h: 3200, box: { x: 160, y: 173, w: 1344, h: 2853 }, screen: { x: 424, y: 893, w: 816, h: 1440 }, ring: { x: 832, y: 2586, r: 153, t: 18 } });
  HT.body.ratio = B.box.w / B.box.h;

  HT.Device = class {
    constructor(el, o) {
      const k = o.w / B.box.w, S = B.screen, R = B.ring, x = (n) => (n - B.box.x) * k + 'px', y = (n) => (n - B.box.y) * k + 'px', img = (s) => `<img src="${s}" alt="" style="left:${x(0)};top:${y(0)};width:${B.w * k}px;height:${B.h * k}px">`;
      this.el = el; this.o = o;
      el.classList.add('dv'); el.style.width = o.w + 'px'; el.style.height = B.box.h * k + 'px';
      el.innerHTML = `${img(B.shadow)}${img(B.img)}
        <div class="dv-screen" style="left:${x(S.x)};top:${y(S.y)};width:${S.w * k}px;height:${S.h * k}px"></div>
        <div class="dv-ring" data-light="blue" style="left:${x(R.x)};top:${y(R.y)};width:${R.r * 2 * k}px;height:${R.r * 2 * k}px;--rw:${R.t * k}px"></div>`;
      const cb = o.door.onChange;
      this.door = new HT.Door(el.querySelector('.dv-screen'), { ...o.door, scale: (S.w * k) / 272, onChange: (id, d) => { this.light(id); cb && cb(id, d); } });
      this.light(this.door.id);
    }
    ring(c) { const r = this.el.querySelector('.dv-ring'); if (r) r.dataset.light = c; }
    light(id) { this.ring(/^(pass-|exit-pass|exit-over|reg-pass|scanning)/.test(id) ? 'green' : /^(idle|main|exit-idle|visitor|reg-scan)/.test(id) ? 'blue' : 'off'); }
    destroy() { this.door.destroy(); this.el.innerHTML = ''; }
  };

  /** 把固定大小的畫布縮放到指定寬度：回傳裡面那個可以掛畫面的元素 */
  HT.fit = (el, w, h, scale) => {
    el.style.cssText += `;width:${w * scale}px;height:${h * scale}px;position:relative`;
    const d = document.createElement('div'); d.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;transform-origin:0 0;transform:scale(${scale})`;
    el.append(d); return d;
  };
})();
