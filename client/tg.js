// Вид внутри Телеграма: цвет шапки, кнопка «Назад», жесты
if (tg) {
  const can = v => tg.isVersionAtLeast(v), root = document.documentElement;
  // Что закрывает «Назад», сверху вниз
  const BACK = [[() => Eye.now, () => Eye.close()], [() => S.sheet, () => A.close()], [() => S.kit, () => A.kitok()], [() => S.set && prof, () => A.unset()], [() => S.sum || S.tab !== 'day', () => A.tab('day')], [() => S.day !== today(), () => A.day(gap(S.day, today()))]];
  const back = () => BACK.find(([on]) => on()); let bg = '';
  const look = () => {
    if (can('6.1')) { if (back()) tg.BackButton.show(); else tg.BackButton.hide() }
    const c = getComputedStyle(root).getPropertyValue('--bg').trim(); if (c === bg || !can('6.1')) return; bg = c; tg.setHeaderColor(c); tg.setBackgroundColor(c); if (can('7.10')) tg.setBottomBarColor(c);
  };
  // На телефоне открываемся во весь экран. На компьютере остаёмся окном: приложение на весь монитор только мешает
  tg.ready(); tg.expand(); if (can('8.0') && /^(ios|android)/.test(tg.platform)) tg.requestFullscreen(); if (can('7.7')) tg.disableVerticalSwipes(); if (can('6.1')) { tg.BackButton.onClick(() => back()?.[1]()); navigator.vibrate = () => tg.HapticFeedback.notificationOccurred('success') }
  new MutationObserver(look).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-tab', 'style'] });
}
// В обычном браузере приложение открывается и без сети
navigator.serviceWorker?.register('sw.js').catch(() => {});
