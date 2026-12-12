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
