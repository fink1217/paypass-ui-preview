// 第一屏只有兩個狀態：loud（吵）與 quiet（靜）。動效全在 CSS，這裡只負責切換與計時。
(() => {
  const hero = document.querySelector('.scene');
  const btn = document.querySelector('.act');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LOUD_MS = 3000;   // 吵到最後一通未接來電冒出來之後才收
  const SETTLE_MS = 2500; // 從開始收到「請進」亮起來、門打開
  let timer = 0;
  let settled = false;    // 畫面真的安靜了沒

  const quiet = () => {
    clearTimeout(timer);
    hero.dataset.state = 'quiet';
    timer = setTimeout(() => { settled = true; btn.textContent = '再吵一次'; }, calm ? 0 : SETTLE_MS);
  };
  const loud = () => {
    settled = false;
    hero.classList.add('again');
    hero.dataset.state = 'loud';
    btn.textContent = '讓它安靜';
    if (!calm) timer = setTimeout(quiet, LOUD_MS);
  };

  btn.addEventListener('click', () => {
    if (hero.dataset.state === 'loud') quiet();
    else if (settled) loud();   // 還在收就等它安靜
  });
  // 沒按就往下捲的人，也要看到它安靜下來
  addEventListener('scroll', () => { if (scrollY > 40 && hero.dataset.state === 'loud') quiet(); }, { passive: true });

  if (calm) quiet();   // 減少動態：直接給結果，想看吵的樣子自己按
  // 圖都解好才開始計時，避免收到一半閃白
  else Promise.all([...hero.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))).then(() => { if (hero.dataset.state === 'loud') timer = setTimeout(quiet, LOUD_MS); });
})();

// 頁首：離開第一屏後變成細細一條跟著走
(() => {
  const top = document.querySelector('.top');
  const menu = document.querySelector('.menu');
  new IntersectionObserver(([e]) => top.classList.toggle('stuck', !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '-80px 0px 0px' }).observe(document.querySelector('.hero'));
  const shut = (e) => {
    const esc = e.key === 'Escape';
    if (!menu.open || !(esc || (e.type === 'click' && !menu.contains(e.target)))) return;
    menu.open = false;
    if (esc) menu.querySelector('summary').focus();
  };
  addEventListener('click', shut);
  addEventListener('keydown', shut);
})();

// 四個門口：按過的就一直安靜，那句話不再回來
document.querySelectorAll('.gate input').forEach((i) => {
  const gate = i.closest('.gate');
  if (i.checked) gate.classList.add('done');
  i.addEventListener('change', () => gate.classList.add('done'));
});
