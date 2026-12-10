/* Elenetaria UI copy deterrent.
   Блокирует обычное выделение и копирование текста интерфейса, но не мешает
   работе с полями ввода: в input, textarea и select выделение, вставка и
   контекстное меню остаются штатными (важно для Android и длинного нажатия).
   Защитить исходники, DevTools, сетевые ответы и скриншоты это не может. */
(() => {
  'use strict';

  const FIELD_SELECTOR = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]';

  const inEditableField = event => {
    const target = event.target;
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest(FIELD_SELECTOR));
  };

  const cancel = event => {
    if (inEditableField(event)) return;
    event.preventDefault();
    event.stopPropagation();
  };

  ['selectstart', 'copy', 'cut', 'contextmenu', 'dragstart'].forEach(type => {
    document.addEventListener(type, cancel, true);
  });

  document.addEventListener('keydown', event => {
    if (inEditableField(event)) return;
    const key = event.key.toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;
    const copyShortcut = modifier && (key === 'c' || key === 'x');
    const insertShortcut = event.ctrlKey && key === 'insert';
    const shiftDelete = event.shiftKey && key === 'delete';
    if (copyShortcut || insertShortcut || shiftDelete) cancel(event);
  }, true);
})();
