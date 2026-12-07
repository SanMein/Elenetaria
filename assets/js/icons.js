/* Lucide icon helper. Icons are served by a pinned jsDelivr package version. */
(() => {
  'use strict';
  const CDN = 'https://cdn.jsdelivr.net/npm/lucide-static@1.88.0/icons/';
  window.ElenetariaIcon = (name, className = 'ui-icon', label = '') => {
    const safeName = String(name).replace(/[^a-z0-9-]/gi, '');
    const safeClass = String(className).replace(/[^a-z0-9 _-]/gi, '');
    const alt = String(label).replace(/[&<>"']/g, '');
    return `<img class="${safeClass}" src="${CDN}${safeName}.svg" alt="${alt}" loading="lazy" decoding="async">`;
  };
})();
