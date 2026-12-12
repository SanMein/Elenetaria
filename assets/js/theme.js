(() => {
  'use strict';

  const ROOT = document.documentElement;
  const KEY = 'elenetaria:theme';
  const FAMILIES = ['wolfram', 'uranium', 'gold', 'silver', 'copper'];
  const MODES = ['light', 'dark'];
  const FAMILY_NAMES = { wolfram:'Вольфрам', uranium:'Уран', gold:'Золото', silver:'Серебро', copper:'Медь' };
  const select = document.getElementById('theme-family');
  const toggle = document.getElementById('theme-mode');
  const meta = document.querySelector('meta[name="theme-color"]');
  const manifest = document.getElementById('app-manifest');

  const read = () => {
    const family = FAMILIES.includes(ROOT.dataset.themeFamily) ? ROOT.dataset.themeFamily : 'wolfram';
    const mode = MODES.includes(ROOT.dataset.theme) ? ROOT.dataset.theme : 'dark';
    return { family, mode };
  };
  const persist = theme => {
    try { localStorage.setItem(KEY, JSON.stringify(theme)); } catch { /* приватный режим */ }
  };
  const surfaceColor = () => getComputedStyle(ROOT).getPropertyValue('--bg-canvas').trim() || '#121417';

  function sync(theme) {
    if (select) select.value = theme.family;
    if (toggle) {
      const light = theme.mode === 'light';
      toggle.setAttribute('aria-pressed', String(light));
      const label = light ? 'Светлый режим включён. Переключить на тёмный' : 'Тёмный режим включён. Переключить на светлый';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
    }
    if (meta) meta.setAttribute('content', surfaceColor());
    if (manifest) manifest.setAttribute('href', `theme-${theme.family}-${theme.mode}.webmanifest`);
    ROOT.style.colorScheme = theme.mode;
  }

  function apply(next, save = true) {
    ROOT.setAttribute('data-theme-family', next.family);
    ROOT.setAttribute('data-theme', next.mode);
    if (save) persist(next);
    sync(next);
    document.dispatchEvent(new CustomEvent('elenetaria:themechange', { detail:next }));
  }

  sync(read());

  select?.addEventListener('change', () => apply({ family: select.value, mode: read().mode }));
  toggle?.addEventListener('click', () => {
    const theme = read();
    apply({ family:theme.family, mode: theme.mode === 'light' ? 'dark' : 'light' });
  });

  // Системная настройка важна только до первого осознанного выбора хранимой темы.
  window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', event => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* нет доступа */ }
    if (saved?.family) return;
    apply({ family: read().family, mode: event.matches ? 'light' : 'dark' }, false);
  });

  window.ElenetariaTheme = { families:FAMILIES, modes:MODES, names:FAMILY_NAMES, current:read, apply };
})();
