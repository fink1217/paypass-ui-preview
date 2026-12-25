/*
 * 手機上的通行碼：狀態與文案在這裡，外觀由主題的 passCard(p) 決定。
 * 一張證 342×452；QR 白底、至少 224×224（含四周留白），不能用的狀態不畫 QR，避免拿去白刷。
 */
(function () {
  const HT = (window.HT = window.HT || {});
  HT.passStates = {
    ok: { cn: '可以用', title: '現在可以進', sub: '{until} 前都可以', qr: true },
    early: { cn: '還沒到時間', title: '還沒到時間', sub: '{from} 起可以進', big: '{from}', qr: true },
    soon: { cn: '快到期', title: '快到時間了', sub: '再 10 分鐘就不能用', qr: true },
    in: { cn: '剛進門', title: '已經進門', sub: '{time} 進門', qr: false },
    offline: { cn: '沒有網路', title: '現在可以進', sub: '沒有網路，這張照常可以用', qr: true },
    preparing: { cn: '已付款，準備中', title: '通行碼準備中', sub: '已經付款，不用再付一次', qr: false },
    expired: { cn: '過期', title: '這張過期了', sub: '{until} 就到期了', qr: false },
    used: { cn: '用過了', title: '這張用過了', sub: '一張只能進一次', qr: false },
    paused: { cn: '停用', title: '這張已停用', sub: '請聯絡{helper}', qr: false }
  };
  const fill = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  /** 把一張證放進 el；o：{theme, state, ctx, door, name, until, from, time, title, sub, qrText} */
  HT.mountPass = function (el, o) {
    const v = { state: 'ok', ctx: 'home', door: '（門名）', name: '（姓名）', until: '18:00', from: '17:00', time: '15:45', ...o };
    v.helper = HT.contexts[v.ctx].helper;
    const st = HT.passStates[v.state], T = HT.themes[v.theme];
    const p = { ...v, place: HT.contexts[v.ctx].name, title: v.title || fill(st.title, v), sub: v.sub || fill(st.sub, v), big: fill(st.big, v), qr: st.qr ? HT.qrSVG(v.qrText || 'HUTONG-DEMO-PASS', { fg: '#111' }) : '', icon: HT.icon, esc: HT.esc };
    el.className = `ht-stage ht-pass t-${T.id}`; el.dataset.state = v.state;
    el.style.cssText += ';position:relative;width:342px;height:452px;overflow:hidden';
    el.innerHTML = T.passCard ? T.passCard(p) : `<div style="padding:24px;background:#fff;color:#111;height:100%">${p.title}<br>${p.sub}<div style="width:224px;margin:20px auto">${p.qr}</div></div>`;
    return p;
  };
})();
