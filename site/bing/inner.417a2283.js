// 手機選單：點外面或按 Esc 就收起來
(() => {
  const menu = document.querySelector('.menu');
  const shut = (e) => {
    const esc = e.key === 'Escape';
    if (!menu.open || !(esc || (e.type === 'click' && !menu.contains(e.target)))) return;
    menu.open = false;
    if (esc) menu.querySelector('summary').focus();
  };
  addEventListener('click', shut);
  addEventListener('keydown', shut);
})();
