/* Elenetaria UI copy deterrent.
   This only blocks ordinary browser selection/copy gestures; it cannot protect
   source files, DevTools, network responses, screenshots or external captures. */
(() => {
  'use strict';
  const cancel = event => {
    event.preventDefault();
    event.stopPropagation();
  };
  ['selectstart', 'copy', 'cut', 'contextmenu', 'dragstart'].forEach(type => {
    document.addEventListener(type, cancel, true);
  });
  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;
    const copyShortcut = modifier && (key === 'c' || key === 'x');
    const insertShortcut = event.ctrlKey && key === 'insert';
    const shiftDelete = event.shiftKey && key === 'delete';
    if (copyShortcut || insertShortcut || shiftDelete) cancel(event);
  }, true);
})();
