(() => {
  'use strict';

  const DATA = window.PERIODIC_DATA;
  if (!DATA || !Array.isArray(DATA.elements) || DATA.elements.length !== 118) {
    document.body.innerHTML = '<main style="padding:3rem;color:#fff;font:16px system-ui">Не удалось загрузить базу 118 химических элементов. Проверьте assets/data/elements.js.</main>';
    return;
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const byZ = new Map(DATA.elements.map(element => [element.z, element]));
  const properties = DATA.properties;
  const PROFILES = window.PERIODIC_PROFILES || { profiles:{}, fieldSources:{} };
  const SOURCES = (window.ELENETARIA_SOURCES || {}).sources || {};
  const profileOf = element => PROFILES.profiles[element.z] || {};
  const crystalOptions = [...new Set(Object.values(PROFILES.profiles).map(profile => profile.crystal).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
  const iconHTML = (name, className = 'ui-icon') => window.ElenetariaIcon ? window.ElenetariaIcon(name, className) : '';
  const categoryOrder = ['alkali','alkaline','transition','post','metalloid','nonmetal','halogen','noble','lanthanide','actinide'];
  const categoryColors = Object.fromEntries(categoryOrder.map(kind => [kind, `var(--cat-${kind})`]));
  const categoryShort = {
    alkali:'Щелочной металл', alkaline:'Щёлочноземельный металл', transition:'Переходный металл',
    post:'Постпереходный металл', metalloid:'Полуметалл', nonmetal:'Неметалл',
    halogen:'Галоген', noble:'Благородный газ', lanthanide:'Лантаноид', actinide:'Актиноид'
  };
  const orbitalOrder = [
    ['1s',2],['2s',2],['2p',6],['3s',2],['3p',6],['4s',2],['3d',10],['4p',6],
    ['5s',2],['4d',10],['5p',6],['6s',2],['4f',14],['5d',10],['6p',6],
    ['7s',2],['5f',14],['6d',10],['7p',6]
  ];
  const superscript = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const shellNames = ['K','L','M','N','O','P','Q'];
  const state = {
    view:'table', query:'', category:'all', block:'all', physicalState:'all', crystal:'all', radioactivity:'all', favoritesOnly:false,
    favorites:new Set(readJSON('elenetaria:favorites', [])), compare:[], activeElement:null,
    detailTab:'overview', flipped:false, quiz:null, quizHistory:[], lastFocus:null, toastTimer:null
  };
  const board = $('#periodic-board');
  const overlay = $('#element-overlay');
  const modal = $('#element-modal');
  const modalPosition = $('#element-modal-position');
  const flipCard = $('#flip-card');

  function readJSON(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
    catch { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { toast('Браузер не разрешил сохранить данные локально'); }
  }
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  function fmt(value, digits = 3) {
    if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return document.documentElement.lang === 'en' ? 'No data' : 'Нет данных';
    const locale = document.documentElement.lang === 'en' ? 'en-US' : 'ru-RU';
    return Number(value).toLocaleString(locale, {maximumFractionDigits:digits});
  }
  function displayMass(element) {
    const rounded = Math.round(element.massValue);
    const bracketed = element.z === 43 || element.z === 61 || (element.z >= 84 && ![90,91,92].includes(element.z));
    return (bracketed ? `[${rounded}]` : fmt(element.massValue, 4));
  }
  function atomicModel(element) {
    const A = Math.round(element.massValue);
    return { A, protons:element.z, neutrons:Math.max(0, A - element.z), electrons:element.z };
  }
  function getElectronConfig(element) {
    const counts = Object.fromEntries(orbitalOrder.map(([orbital]) => [orbital, 0]));
    let left = element.z;
    for (const [orbital, capacity] of orbitalOrder) {
      const fill = Math.min(capacity, left);
      counts[orbital] = fill;
      left -= fill;
      if (left <= 0) break;
    }
    const overrides = DATA.configExceptions[element.z] || {};
    for (const [orbital, value] of Object.entries(overrides)) counts[orbital] = value;
    return counts;
  }
  function electronShells(element) {
    const conf = getElectronConfig(element);
    const shells = Array(7).fill(0);
    for (const [orbital, count] of Object.entries(conf)) {
      if (count > 0) shells[Number(orbital[0]) - 1] += count;
    }
    return shells;
  }
  function electronConfiguration(element) {
    const conf = getElectronConfig(element);
    return orbitalOrder.filter(([orbital]) => conf[orbital] > 0)
      .map(([orbital]) => orbital + [...String(conf[orbital])].map(digit => superscript[Number(digit)]).join('')).join(' ');
  }
  function shortConfig(element) {
    const config = electronConfiguration(element);
    const noble = [...DATA.elements].reverse().find(item => item.z < element.z && [2,10,18,36,54,86].includes(item.z));
    if (!noble) return config;
    const nobleConfig = electronConfiguration(noble).split(' ');
    const parts = config.split(' ');
    let remove = nobleConfig.length;
    while (remove > 0 && parts[0] === nobleConfig[0]) { parts.shift(); nobleConfig.shift(); remove--; }
    return `[${noble.symbol}] ${parts.join(' ')}`;
  }
  function groupLabel(element) { return element.group ? String(element.group) : '—'; }
  function elementMatches(element) {
    const q = state.query.trim().toLocaleLowerCase('ru');
    const p = properties[element.z] || {};
    const profile = profileOf(element);
    const searchable = [element.symbol, element.ru, element.en, String(element.z), element.category,
      properties[element.z]?.state || '', DATA.oxidation[element.z] || '',
      profile.crystal || '', profile.discovery || '', profile.etymology || '',
      profile.uses || '', profile.biologicalRole || '',
      ...(profile.isotopes || []).map(isotope => isotope.label)];
    const matchesQuery = !q || searchable.some(value => String(value).toLocaleLowerCase('ru').includes(q));
    const matchesCategory = state.category === 'all' || element.kind === state.category;
    const matchesBlock = state.block === 'all' || element.block === state.block;
    const matchesState = state.physicalState === 'all' || (state.physicalState === 'unknown' ? !p.state : p.state === state.physicalState);
    const matchesFav = !state.favoritesOnly || state.favorites.has(element.z);
    const matchesCrystal = state.crystal === 'all' || profile.crystal === state.crystal;
    const radioactive = Boolean(profile.halfLife);
    const matchesRadioactivity = state.radioactivity === 'all'
      || (state.radioactivity === 'radioactive' && radioactive)
      || (state.radioactivity === 'stable' && !radioactive);
    return matchesQuery && matchesCategory && matchesBlock && matchesState && matchesCrystal && matchesRadioactivity && matchesFav;
  }
  function setView(view) {
    if (!$('#view-' + view)) return;
    state.view = view;
    $$('.view').forEach(section => { section.hidden = section.id !== `view-${view}`; });
    $$('.nav-item[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view));
    const labels = {overview:'Обзор',table:'Периодическая система',compare:'Сравнение',lab:'Конструктор соединений',tools:'Химические инструменты',practice:'Практика',guide:'Справочник',references:'Таблицы'};
    $('#breadcrumb-current').textContent = labels[view] || 'Каталог';
    $('#sidebar').classList.remove('mobile-open');
    if (view === 'compare') renderCompare();
    if (view === 'lab') renderCompoundLab();
    if (view === 'overview') renderStarters();
    if (view === 'table') renderTable();
    if (view === 'references') renderReferences();
    history.replaceState(null, '', `#${view}`);
    window.scrollTo({top:0, behavior:'smooth'});
  }
  function renderElementCell(element, compact = false) {
    const selected = state.activeElement?.z === element.z;
    const favorite = state.favorites.has(element.z);
    const p = properties[element.z] || {};
    const config = shortConfig(element);
    return `<button type="button" class="element-cell ${compact?'compact-cell':''} ${selected?'is-selected':''}" data-element="${element.z}" data-kind="${element.kind}" style="--element-accent:${categoryColors[element.kind]}" aria-label="${element.z}. ${escapeHTML(element.ru)}, ${escapeHTML(element.symbol)}, конфигурация ${escapeHTML(config)}" title="${escapeHTML(element.ru)} · № ${element.z} · ${escapeHTML(config)}">
      <span class="cell-number">${String(element.z).padStart(3,'0')}</span><span class="cell-symbol">${element.symbol}</span><span class="cell-name">${element.ru}</span><span class="cell-config">${escapeHTML(config)}</span>${favorite?iconHTML('star','cell-favorite-icon'):''}<span class="cell-state">${p.state === 'Газ'?'G':p.state === 'Жидкость'?'L':p.state === 'Твёрдое'?'S':'·'}</span>
    </button>`;
  }
  function renderTable() {
    const groups = Array.from({length:18}, (_, i) => `<span class="group-heading" style="grid-column:${i+1}">${i+1}</span>`).join('');
    let cells = '';
    for (const element of DATA.elements) {
      if ((element.z >= 57 && element.z <= 71) || (element.z >= 89 && element.z <= 103)) continue;
      if (!elementMatches(element)) continue;
      const mainGroup = element.z === 57 ? 3 : element.z === 89 ? 3 : element.group;
      if (!mainGroup) continue;
      cells += `<div class="cell-slot" style="grid-column:${mainGroup};grid-row:${element.period+1}">${renderElementCell(element)}</div>`;
    }
    const showLanthanide = DATA.elements.some(e => e.z >= 57 && e.z <= 71 && elementMatches(e));
    const showActinide = DATA.elements.some(e => e.z >= 89 && e.z <= 103 && elementMatches(e));
    if (showLanthanide) cells += `<div class="f-placeholder" style="grid-column:3;grid-row:7"><b>57—71</b><span>La—Lu</span><small>Лантаноиды</small></div>`;
    if (showActinide) cells += `<div class="f-placeholder" style="grid-column:3;grid-row:8"><b>89—103</b><span>Ac—Lr</span><small>Актиноиды</small></div>`;
    board.innerHTML = groups + cells;
    const lanths = DATA.elements.filter(e => e.z >= 57 && e.z <= 71 && elementMatches(e));
    const acts = DATA.elements.filter(e => e.z >= 89 && e.z <= 103 && elementMatches(e));
    $('#lanthanide-row').innerHTML = lanths.map(e => renderElementCell(e, true)).join('') || '<span class="series-empty">Нет элементов по выбранным фильтрам</span>';
    $('#actinide-row').innerHTML = acts.map(e => renderElementCell(e, true)).join('') || '<span class="series-empty">Нет элементов по выбранным фильтрам</span>';
    $('#visible-count').textContent = `${DATA.elements.filter(elementMatches).length} / 118`;
    $('#filter-note').textContent = state.favoritesOnly ? 'Показаны элементы из избранного' : 'Фильтры работают одновременно';
    $('#favorites-filter').setAttribute('aria-pressed', String(state.favoritesOnly));
    renderLegend();
    updateCounts();
  }
  let typingTimer;
  function renderTableSoon() { clearTimeout(typingTimer); typingTimer = setTimeout(renderTable, 120); }
  function renderLegend() {
    $('#legend').innerHTML = categoryOrder.map(kind => `<span class="legend-item"><i style="--legend-color:${categoryColors[kind]}"></i>${categoryShort[kind]}</span>`).join('');
  }
  function updateCounts() {
    $('#favorite-count').textContent = state.favorites.size;
    $('#compare-count').textContent = state.compare.length;
    $('#compare-subtitle').textContent = state.compare.length ? `${state.compare.length} из 3 элементов в наборе` : 'Выбери элементы в таблице или через поиск';
  }
  function renderStarters() {
    const featured = [1,6,8,26,29,79,92].map(z => byZ.get(z));
    $('#starter-grid').innerHTML = featured.map(element => `<button class="starter-card" data-element="${element.z}" style="--element-accent:${categoryColors[element.kind]}"><span class="starter-no">${String(element.z).padStart(3,'0')}</span><strong>${element.symbol}</strong><span>${element.ru}</span><small>${element.category}</small></button>`).join('');
  }
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('visible'), 2500);
  }
  function drawAtomSVG(element, idPrefix = 'atom') {
    const model = atomicModel(element);
    const shells = electronShells(element).filter((count, i) => count || i < element.period);
    const cx = 280, cy = 280;
    const nucleusR = Math.min(44, 18 + Math.sqrt(model.A) * 1.55);
    const ringGap = Math.min(28, 145 / Math.max(1, shells.length - 1));
    const firstShellRadius = 72;
    const outer = firstShellRadius + ringGap * Math.max(0, shells.length - 1);
    let markup = `<svg class="atom-svg" viewBox="0 0 560 560" role="img" aria-label="Учебная модель атома ${escapeHTML(element.ru)}: ${model.protons} протонов, ${model.neutrons} нейтронов и ${model.electrons} электронов">`;
    markup += `<defs><radialGradient id="${idPrefix}-glow"><stop offset="0" stop-color="#b9a2ff" stop-opacity=".22"/><stop offset="1" stop-color="#b9a2ff" stop-opacity="0"/></radialGradient><filter id="${idPrefix}-soft"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
    markup += `<circle cx="${cx}" cy="${cy}" r="${outer+28}" fill="url(#${idPrefix}-glow)"/>`;
    shells.forEach((count, index) => {
      const radius = firstShellRadius + ringGap * index;
      markup += `<circle class="atom-shell" cx="${cx}" cy="${cy}" r="${radius}"/>`;
      markup += `<g class="electron-orbit" style="animation-duration:${22+index*7}s;animation-direction:${index%2?'reverse':'normal'}">`;
      for (let n = 0; n < count; n++) {
        const angle = (-Math.PI/2) + (2*Math.PI*n/count) + (index%2 ? 0.28 : 0);
        const ex = cx + Math.cos(angle)*radius, ey = cy + Math.sin(angle)*radius;
        markup += `<circle class="atom-electron" cx="${ex.toFixed(2)}" cy="${ey.toFixed(2)}" r="4.6"><title>Электрон, оболочка ${index+1}</title></circle>`;
      }
      markup += `</g>`;
      markup += `<text class="atom-shell-label" x="${cx+radius+7}" y="${cy-4}">${shellNames[index]}</text>`;
    });
    const points = [];
    for (let row=-12; row<=12; row++) {
      for (let col=-12; col<=12; col++) {
        const x = col*7.2 + ((row & 1) ? 3.6 : 0);
        const y = row*6.25;
        if (x*x+y*y <= (nucleusR-2)*(nucleusR-2)) points.push([x,y]);
      }
    }
    points.sort((a,b)=>(a[0]*a[0]+a[1]*a[1])-(b[0]*b[0]+b[1]*b[1]) || a[1]-b[1] || a[0]-b[0]);
    const total = model.protons + model.neutrons;
    const shown = Math.min(total, points.length);
    for (let i=0; i<shown; i++) {
      const isProton = Math.floor((i+1)*model.protons/total) > Math.floor(i*model.protons/total);
      const [x,y] = points[i];
      markup += `<circle class="nucleon ${isProton?'proton-dot':'neutron-dot'}" cx="${(cx+x).toFixed(2)}" cy="${(cy+y).toFixed(2)}" r="3.15"/>`;
    }
    markup += `<circle cx="${cx}" cy="${cy}" r="${nucleusR+4}" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="1"/>`;
    markup += `<text class="atom-core-label" x="${cx}" y="${cy+nucleusR+19}" text-anchor="middle">ЯДРО</text></svg>`;
    return markup;
  }
  function openElement(z, source = null) {
    const element = byZ.get(Number(z));
    if (!element) return;
    state.lastFocus = source || document.activeElement;
    state.activeElement = element;
    state.flipped = false;
    state.detailTab = 'overview';
    flipCard.classList.remove('is-flipped');
    const favoriteButton = $('#favorite-button');
    favoriteButton.innerHTML = iconHTML('heart','ui-icon');
    favoriteButton.setAttribute('aria-pressed',String(state.favorites.has(element.z)));
    favoriteButton.setAttribute('aria-label',state.favorites.has(element.z)?'Удалить из избранного':'Добавить в избранное');
    favoriteButton.classList.toggle('is-favorite', state.favorites.has(element.z));
    populateCard(element);
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('modal-open');
    const from = (source || document.querySelector(`[data-element="${element.z}"]`))?.getBoundingClientRect?.();
    requestAnimationFrame(() => {
      if (from && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const to = modal.getBoundingClientRect();
        const dx = from.left + from.width/2 - (to.left + to.width/2);
        const dy = from.top + from.height/2 - (to.top + to.height/2);
        const sx = Math.max(.08, from.width / Math.max(1,to.width));
        const sy = Math.max(.08, from.height / Math.max(1,to.height));
        modal.animate([
          {transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`, opacity:.3, borderRadius:'24px'},
          {transform:'translate(0,0) scale(1,1)', opacity:1, borderRadius:'24px'}
        ], {duration:560, easing:'cubic-bezier(.18,.82,.22,1)', fill:'both'});
      }
      $('#close-card').focus({preventScroll:true});
    });
  }
  function closeElement() {
    if (!overlay.classList.contains('is-open')) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden','true');
    document.body.classList.remove('modal-open');
    flipCard.classList.remove('is-flipped');
    state.flipped = false;
    state.activeElement = null;
    if (state.lastFocus?.isConnected) state.lastFocus.focus({preventScroll:true});
  }
  function populateCard(element) {
    const p = properties[element.z] || {};
    const model = atomicModel(element);
    const config = electronConfiguration(element);
    $('#card-code').textContent = String(element.z).padStart(3,'0');
    $('#record-symbol').textContent = element.symbol;
    $('#spine-symbol').textContent = element.symbol;
    $('#back-spine-symbol').textContent = element.symbol;
    $('#detail-name').textContent = element.ru;
    $('#detail-english').textContent = element.en;
    $('#detail-mass').textContent = `${displayMass(element)} u`;
    $('#record-kicker').textContent = `${element.category.toUpperCase()} · ${element.block.toUpperCase()}-БЛОК`;
    $('#record-serial').textContent = `№ ${String(element.z).padStart(3,'0')}`;
    $('#record-coordinate').textContent = `${String(element.z).padStart(2,'0')} / ПЕРИОД ${String(element.period).padStart(2,'0')}`;
    $('#record-z').textContent = String(element.z).padStart(2,'0');
    $('#record-period').textContent = String(element.period).padStart(2,'0');
    $('#record-group').textContent = groupLabel(element).padStart(2,'0');
    $('#spine-category').textContent = element.category.toUpperCase();
    $('#record-art').style.setProperty('--element-accent', categoryColors[element.kind]);
    $('#record-art').style.setProperty('--element-accent-soft', `color-mix(in srgb, ${categoryColors[element.kind]} 20%, transparent)`);
    $('#back-atom-visual').innerHTML = drawAtomSVG(element, `card-atom-${element.z}`);
    $('#back-protons').textContent = model.protons;
    $('#back-neutrons').textContent = model.neutrons;
    $('#back-electrons').textContent = model.electrons;
    $('#back-config').textContent = shortConfig(element);
    $('#back-summary').textContent = `${element.ru}: ${model.protons} протонов в ядре. В нейтральном атоме число электронов равно числу протонов.`;
    $('#modal-position-label').textContent = `${String(element.z).padStart(3,'0')} / 118`;
    $('#previous-element').disabled = element.z === 1;
    $('#next-element').disabled = element.z === 118;
    renderDetailTab(element, 'overview');
  }
  function propertyCard(label, value, unit='') {
    const shown = value === null || value === undefined ? 'Нет данных' : (typeof value === 'string' ? escapeHTML(value) : fmt(value));
    return `<div class="property-card"><span>${label}</span><b>${shown}${value === null || value === undefined ? '' : unit}</b></div>`;
  }
  function sourceChip(field) {
    const id = PROFILES.fieldSources[field];
    const source = SOURCES[id];
    if (!source) return '';
    return ` <a class="source-chip" href="sources.html#src-${id}" title="${escapeHTML(source.title)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.short)}</a>`;
  }
  function profileCard(label, value, unit = '', field = '') {
    const missing = value === null || value === undefined || value === '';
    const shown = missing ? '<span class="data-empty">Нет данных</span>'
      : (typeof value === 'string' ? escapeHTML(value) : fmt(value));
    return `<div class="property-card"><span>${label}${missing ? '' : sourceChip(field)}</span><b>${shown}${missing || !unit ? '' : unit}</b></div>`;
  }
  const dataRow = (label, value, field, unit = '') => {
    const missing = value === null || value === undefined || value === '';
    const shown = missing ? '<span class="data-empty">Нет данных</span>'
      : (typeof value === 'string' ? escapeHTML(value) : `${fmt(value)}${unit}`);
    return `<div class="data-row"><dt>${label}${missing ? '' : sourceChip(field)}</dt><dd>${shown}</dd></div>`;
  };
  function formatConfig(config) {
    if (!config) return 'Нет данных';
    return config.replace(/([spdf])(\d+)/g, (match, orbital, digits) =>
      orbital + digits.replace(/\d/g, digit => superscript[Number(digit)]));
  }
  function renderIsotopes(element) {
    const profile = profileOf(element);
    const isotopes = profile.isotopes || [];
    if (!isotopes.length) {
      return `<div class="data-group"><h4>Изотопы</h4><p class="data-note">В утверждённых таблицах изотопный состав для этого элемента не приведён.</p></div>`;
    }
    if (!isotopes.some(isotope => isotope.abundance !== null)) {
      return `<div class="data-group"><h4>Изотопы${sourceChip('isotopes')}</h4><div class="detail-chips">${isotopes.map(isotope => `<span>${escapeHTML(isotope.label)}</span>`).join('')}</div><p class="data-note">Устойчивых изотопов нет: перечислены массовые числа известных изотопов, периоды полураспада — ниже.</p></div>`;
    }
    const abundances = isotopes.map(isotope => isotope.abundance || 0);
    const max = Math.max(...abundances, 0.0001);
    const strip = isotopes.map(isotope => {
      const value = isotope.abundance;
      const width = value === null || value === undefined ? 0 : Math.max(1, value / max * 100);
      const label = value === null || value === undefined ? 'следы' : `${fmt(value, 4)} %`;
      return `<div class="isotope-row"><span>${escapeHTML(isotope.label)}</span><span class="isotope-bar"><i style="width:${width}%"></i></span><small>${label}</small></div>`;
    }).join('');
    return `<div class="data-group"><h4>Природные изотопы и распространённость${sourceChip('isotopes')}</h4><div class="isotope-strip">${strip}</div></div>`;
  }
  function renderDetailTab(element, tab) {
    state.detailTab = tab;
    $$('.detail-tab').forEach(button => {
      const active = button.dataset.detailTab === tab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (active) $('#detail-content').setAttribute('aria-labelledby', button.id);
    });
    const p = properties[element.z] || {};
    const profile = profileOf(element);
    const model = atomicModel(element);
    const fact = DATA.facts[element.z] || 'Специальное описание для этого элемента пока не внесено в локальную базу. Основные справочные параметры приведены отдельно.';
    let html = '';
    if (tab === 'overview') {
      const isotopesShort = (profile.isotopes || []).slice(0, 3).map(isotope => isotope.label).join(', ');
      html = `<div class="detail-intro"><span class="detail-kicker">ОБЩИЕ СВЕДЕНИЯ</span><p>${escapeHTML(fact)}</p><div class="detail-chips"><span>${escapeHTML(element.category)}</span><span>${element.block}-блок</span><span>${escapeHTML(p.state || 'Состояние не установлено')}</span><span>${escapeHTML(profile.crystal || 'Решётка: нет данных')}</span></div></div>
      <div class="detail-grid">${profileCard('Атомная масса',displayMass(element),' u','mass')}${profileCard('Электроотрицательность',p.en,'','electronegativity')}${profileCard('Температура плавления',p.mp,' K','melting')}${profileCard('Температура кипения',p.bp,' K','boiling')}</div>
      <div class="detail-footnote">Атомная масса приведена в относительных атомных единицах. Для элементов без устойчивых изотопов в квадратных скобках указано массовое число наиболее долгоживущего изотопа. ${isotopesShort ? `Природные изотопы: ${escapeHTML(isotopesShort)}.` : ''}</div>`;
    } else if (tab === 'atom') {
      const shells = electronShells(element);
      const shellHTML = shells.map((value,index) => value ? `<div class="shell-row"><span>${shellNames[index]} <small>n=${index+1}</small></span><div class="shell-track"><i style="width:${Math.min(100,value/Math.max(2,Math.max(...shells))*100)}%"></i></div><b>${value}</b></div>` : '').join('');
      const radii = `<div class="property-grid">${profileCard('Атомный радиус',profile.radiusAtomic,' пм','radiusAtomic')}${profileCard('Ковалентный радиус',profile.radiusCovalent,' пм','radiusCovalent')}${profileCard('Радиус Ван-дер-Ваальса',profile.radiusVdw,' пм','radiusVdw')}</div>`;
      html = `<div class="atom-detail-layout"><div class="atom-stage">${drawAtomSVG(element,`detail-${element.z}`)}<div class="atom-legend"><span><i class="proton-dot"></i> Протон</span><span><i class="neutron-dot"></i> Нейтрон</span><span><i class="electron-key"></i> Электрон</span></div></div><div class="atom-info"><span class="detail-kicker">Строение атома</span><h3>Строение атома</h3><div class="nucleon-stats"><div><b>${model.protons}</b><span>Протоны</span></div><div><b>${model.neutrons}</b><span>Нейтроны</span></div><div><b>${model.electrons}</b><span>Электроны</span></div></div><h4>Электронные оболочки</h4>${shellHTML}<h4>Конфигурация${sourceChip('config')}</h4><code class="config-code">${escapeHTML(formatConfig(profile.config || electronConfiguration(element)))}</code><p class="fine-print">На схеме используется учебная модель оболочек. Точные состояния электронов описываются квантовыми орбиталями, а не круговыми траекториями.</p></div></div><div class="detail-lower"><span class="detail-kicker">РАДИУСЫ АТОМА</span>${radii}</div>`;
    } else if (tab === 'properties') {
      html = `<span class="detail-kicker">Физические и атомные свойства</span><div class="property-grid">
        ${profileCard('Агрегатное состояние (20 °C)',p.state || '','', 'state')}
        ${profileCard('Плотность',p.density,' г/см³','density')}
        ${profileCard('Температура плавления',p.mp,' K','melting')}
        ${profileCard('Температура кипения',p.bp,' K','boiling')}
        ${profileCard('Удельная теплоёмкость',profile.heatCapacity,' Дж/(г·K)','heatCapacity')}
        ${profileCard('Теплопроводность',profile.conductivity,' Вт/(м·K)','conductivity')}
        ${profileCard('Электроотрицательность (Полинг)',p.en,'','electronegativity')}
        ${profileCard('Первая энергия ионизации',p.ie,' эВ','ionizationEnergy')}
        ${profileCard('Сродство к электрону',p.ea,' эВ','electronAffinity')}
        ${profileCard('Атомный радиус',profile.radiusAtomic,' пм','radiusAtomic')}
        ${profileCard('Ковалентный радиус',profile.radiusCovalent,' пм','radiusCovalent')}
        ${profileCard('Радиус Ван-дер-Ваальса',profile.radiusVdw,' пм','radiusVdw')}
      </div><div class="data-group"><dl class="data-table">${dataRow('Кристаллическая решётка', profile.crystal, 'crystal')}${dataRow('Атомная масса', displayMass(element), 'mass', ' u')}</dl></div><div class="detail-footnote">Значения, отсутствующие в утверждённых источниках, не экстраполируются и не оцениваются: в ячейке стоит «Нет данных». Температуры приведены в кельвинах. Энергии ионизации — первая ступень; последующие ступени приведены в базе NIST ASD.</div>`;
    } else if (tab === 'chemistry') {
      const desc = DATA.descriptions[element.kind] || 'Краткое описание семейства не внесено.';
      html = `<span class="detail-kicker">Химические свойства</span><div class="chemistry-panel"><div class="chemistry-family" style="--element-accent:${categoryColors[element.kind]}"><span>СЕМЕЙСТВО</span><strong>${escapeHTML(element.category)}</strong><small>${element.blockName} · ${element.group ? `группа ${element.group}` : 'группа не указана'}</small></div><p>${escapeHTML(desc)}</p><div class="oxidation-panel"><span>ИЗВЕСТНЫЕ СТЕПЕНИ ОКИСЛЕНИЯ${sourceChip('oxidation')}</span><b>${escapeHTML(DATA.oxidation[element.z] || 'Нет данных')}</b></div><div class="chemistry-note">Степени окисления приведены как справочный перечень. Реальная устойчивость и набор значений зависят от соединения и условий.</div></div>`;
    } else if (tab === 'isotopes') {
      html = `<span class="detail-kicker">Изотопы и радиоактивность</span>${renderIsotopes(element)}<div class="data-group"><h4>Радиоактивность и период полураспада</h4><dl class="data-table">${dataRow('Период полураспада', profile.halfLife, 'halfLife')}</dl></div><p class="data-note">Распространённость приведена в атомных процентах по данным CIAAW. Для элементов без устойчивых изотопов указаны массовые числа и периоды полураспада по NUBASE. «Следы» означает присутствие ниже точности таблицы.</p>`;
    } else if (tab === 'history') {
      const year = p.year || 'Нет данных';
      const discovery = profile.discovery || (year === 'Нет данных' ? null : year);
      html = `<span class="detail-kicker">История открытия</span><div class="history-panel"><div class="history-year">${escapeHTML(year)}</div><div><h3>История открытия</h3><p>${year === 'Древность' ? 'Элемент и его соединения известны с древности; точная дата открытия не устанавливается.' : year === 'Нет данных' ? 'В доступной локальной базе год открытия не указан.' : `Год открытия — ${escapeHTML(year)}.`}</p><p class="fine-print">${escapeHTML(discovery || 'Автор открытия в утверждённых источниках не указан.')}</p></div></div>
      <div class="data-group"><h4>Этимология названия</h4><dl class="data-table">${dataRow('Происхождение названия', profile.etymology, 'etymology')}</dl></div>
      <div class="data-group"><h4>Применение и биологическая роль</h4><dl class="data-table">${dataRow('Применение', profile.uses, 'uses')}${dataRow('Биологическая роль', profile.biologicalRole, 'biologicalRole')}</dl><p class="data-note">Эти две строки помечены источником «справ.»: они не входят в утверждённый перечень IUPAC, CIAAW, NIST и CRC и приведены как общие справочные сведения.</p></div>`;
    }
    $('#detail-content').innerHTML = `${html}${derivedHTML(element, tab)}<div class="detail-action-row"><button class="secondary-button" data-add-compare="${element.z}">${iconHTML('arrow-left-right','inline-icon')} Добавить к сравнению</button></div>`;
  }

  const ESTIMATED = new Set([85,87,100,101,102,103,104]);
  function derivedHTML(element, tab) {
    const p = properties[element.z] || {};
    const card = (l, v) => `<div class="property-card"><span>${l}</span><b>${v}</b></div>`;
    const c = k => Number.isFinite(k) ? fmt(k - 273.15, 1) + ' °C' : 'Нет данных';
    const rank = key => { const v = DATA.elements.map(e => (properties[e.z] || {})[key]).filter(Number.isFinite); const x = p[key]; return Number.isFinite(x) ? Math.round(v.filter(y => y < x).length / v.length * 100) : null; };
    if (tab === 'properties') {
      const d = p.density, r = rank('density');
      const items = [card('Плавление в градусах Цельсия', c(p.mp)), card('Кипение в градусах Цельсия', c(p.bp)),
        card('Плотность относительно воды', Number.isFinite(d) ? (d >= 1 ? `в ${fmt(d, 2)} раза тяжелее` : `в ${fmt(1 / d, 0)} раз легче`) : 'Нет данных'),
        card('Тяжелее, чем у…', r === null ? 'Нет данных' : `${r}% элементов (по плотности)`)];
      const note = ESTIMATED.has(element.z) ? '<p class="fine-print">Для этого элемента часть значений — расчётные оценки: вещества получено слишком мало, чтобы измерить их напрямую.</p>' : (element.z === 33 ? '<p class="fine-print">Мышьяк при обычном давлении не плавится, а возгоняется (около 887 K); температура плавления указана для повышенного давления.</p>' : '');
      return `<span class="detail-kicker">ЧТО ИЗ ЭТОГО СЛЕДУЕТ</span><div class="property-grid">${items.join('')}</div>${note}`;
    }
    if (tab === 'chemistry') {
      const g = element.group, valence = element.kind === 'lanthanide' || element.kind === 'actinide' ? 'переменное' : g <= 2 ? g : g >= 13 ? (element.z === 2 ? 2 : g - 10) : 'зависит от степени окисления';
      const next = byZ.get(element.z + 1), prev = byZ.get(element.z - 1);
      return `<span class="detail-kicker">ВНЕШНИЙ УРОВЕНЬ И СОСЕДИ</span><div class="property-grid">${card('Валентных электронов (главная группа)', valence)}${card('Предыдущий элемент', prev ? `${prev.symbol} — ${prev.ru}` : '—')}${card('Следующий элемент', next ? `${next.symbol} — ${next.ru}` : '—')}</div>`;
    }
    return '';
  }
  function toggleFavorite(z) {
    if (state.favorites.has(z)) { state.favorites.delete(z); toast('Удалено из избранного'); }
    else { state.favorites.add(z); toast('Добавлено в избранное'); }
    writeJSON('elenetaria:favorites',[...state.favorites]);
    updateCounts();
    if (state.activeElement?.z === z) {
      const button = $('#favorite-button');
      button.innerHTML = iconHTML('heart','ui-icon');
      button.setAttribute('aria-pressed',String(state.favorites.has(z)));
      button.setAttribute('aria-label',state.favorites.has(z)?'Удалить из избранного':'Добавить в избранное');
      button.classList.toggle('is-favorite', state.favorites.has(z));
    }
    renderTable();
    renderStarters();
  }
  function addCompare(z) {
    if (state.compare.includes(z)) { toast('Элемент уже в наборе сравнения'); return; }
    if (state.compare.length >= 3) { toast('Можно сравнить не более трёх элементов'); return; }
    state.compare.push(z);
    updateCounts();
    renderCompare();
    toast(`${byZ.get(z).ru} добавлен к сравнению`);
  }
  function removeCompare(z) {
    state.compare = state.compare.filter(item => item !== z);
    updateCounts();
    renderCompare();
  }
  function renderCompare() {
    const container = $('#compare-content');
    const elements = state.compare.map(z => byZ.get(z));
    if (!elements.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-glyph">${iconHTML('arrow-left-right','empty-icon')}</div><h2>Пока нечего сравнивать.</h2><p>Найди элементы в таблице или используй поле добавления выше. В сравнении одновременно может находиться до трёх элементов.</p><button class="primary-button" data-go="table">Открыть таблицу <span>↗</span></button></div>`;
      return;
    }
    const rows = [
      ['Атомный номер',e=>e.z],['Символ',e=>e.symbol],['Название',e=>e.ru],['Период',e=>e.period],['Группа',e=>e.group || '—'],['Семейство',e=>e.category],['Блок',e=>e.blockName],
      ['Атомная масса',e=>displayMass(e)+' u'],['Состояние',e=>(properties[e.z]||{}).state || 'Нет данных'],['Плотность',e=>fmt((properties[e.z]||{}).density)+' г/см³'],
      ['Плавление',e=>fmt((properties[e.z]||{}).mp)+' K'],['Кипение',e=>fmt((properties[e.z]||{}).bp)+' K'],['Электроотрицательность',e=>fmt((properties[e.z]||{}).en)],
      ['Первая энергия ионизации',e=>fmt((properties[e.z]||{}).ie)+' эВ'],['Степени окисления',e=>DATA.oxidation[e.z] || 'Нет данных'],['Электронные оболочки',e=>electronShells(e).filter(Boolean).join(' · ')],
      ['Электронная конфигурация',e=>shortConfig(e)]
    ];
    container.innerHTML = `<div class="compare-grid" style="--compare-count:${elements.length}"><div class="compare-label-column"><div class="compare-label-head">ПАРАМЕТР</div>${rows.map(([label])=>`<div class="compare-label">${label}</div>`).join('')}</div>${elements.map(e=>`<div class="compare-column" style="--element-accent:${categoryColors[e.kind]}"><div class="compare-element-head"><button class="compare-remove" data-remove-compare="${e.z}" aria-label="Убрать ${e.ru}">${iconHTML('x','ui-icon')}</button><span class="compare-z">${String(e.z).padStart(3,'0')}</span><strong>${e.symbol}</strong><b>${e.ru}</b><small>${e.category}</small><button class="text-button" data-element="${e.z}">Открыть карточку →</button></div>${rows.map(([,getter])=>`<div class="compare-value">${escapeHTML(getter(e))}</div>`).join('')}</div>`).join('')}</div>`;
  }
  function showCompareSuggestions(query) {
    const box = $('#compare-suggestions');
    const q = query.trim().toLocaleLowerCase('ru');
    if (!q) { box.hidden = true; box.innerHTML=''; return; }
    const matches = DATA.elements.filter(e => !state.compare.includes(e.z) && [e.ru,e.en,e.symbol,String(e.z)].some(v=>String(v).toLocaleLowerCase('ru').includes(q))).slice(0,7);
    box.innerHTML = matches.map(e=>`<button data-compare-pick="${e.z}"><b>${e.symbol}</b><span>${e.ru}</span><small>№ ${e.z}</small></button>`).join('') || '<div class="suggestion-empty">Ничего не найдено</div>';
    box.hidden = false;
  }
  function oxidationValues(element) {
    const raw = DATA.oxidation[element.z] || '';
    return [...raw.matchAll(/[−-]?\d+/g)].map(match => Number(match[0].replace('−','-'))).filter(value => value !== 0);
  }
  function updateOxidationSelect(elementSelectId, oxidationSelectId, preferredSign) {
    const element = byZ.get(Number($('#'+elementSelectId).value));
    const values = oxidationValues(element);
    const select = $('#'+oxidationSelectId);
    select.innerHTML = values.length ? values.map(value => `<option value="${value}">${value > 0 ? '+' : '−'}${Math.abs(value)}</option>`).join('') : '<option value="0">Нет данных</option>';
    const preferred = values.find(value => Math.sign(value) === preferredSign);
    if (preferred !== undefined) select.value = String(preferred);
  }
  function renderCompoundLab() {
    const a = $('#compound-element-a'), b = $('#compound-element-b');
    if (!a || !b) return;
    const options = DATA.elements.map(e => `<option value="${e.z}">${String(e.z).padStart(3,'0')} · ${e.symbol} — ${escapeHTML(e.ru)}</option>`).join('');
    if (!a.options.length) { a.innerHTML = options; b.innerHTML = options; a.value = '11'; b.value = '17'; }
    updateOxidationSelect('compound-element-a','compound-oxidation-a',1);
    updateOxidationSelect('compound-element-b','compound-oxidation-b',-1);
  }
  function gcd(a,b) { while(b){const t=b;b=a%b;a=t;} return Math.abs(a); }
  function subscript(value) { return String(value).replace(/[0-9]/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]); }
  function buildCompound() {
    const a=byZ.get(Number($('#compound-element-a').value));
    const b=byZ.get(Number($('#compound-element-b').value));
    const oxA=Number($('#compound-oxidation-a').value), oxB=Number($('#compound-oxidation-b').value);
    const output=$('#compound-output');
    if (a.z===b.z) { output.innerHTML='<span class="panel-kicker">Ошибка ввода</span><h2>Выбраны одинаковые элементы.</h2><p>Для бинарного соединения выбери два разных химических элемента.</p>'; return; }
    if (!oxA || !oxB || Math.sign(oxA)===Math.sign(oxB)) { output.innerHTML='<span class="panel-kicker">INPUT ERROR</span><h2>Нужны противоположные заряды.</h2><p>Укажи положительную степень окисления для одного элемента и отрицательную — для другого. В локальной базе могут отсутствовать подходящие значения.</p>'; return; }
    const positive = oxA > 0 ? {element:a,charge:oxA} : {element:b,charge:oxB};
    const negative = oxA < 0 ? {element:a,charge:oxA} : {element:b,charge:oxB};
    const divisor=gcd(Math.abs(positive.charge),Math.abs(negative.charge));
    const positiveCount=Math.abs(negative.charge)/divisor;
    const negativeCount=Math.abs(positive.charge)/divisor;
    const formula=positive.element.symbol+ (positiveCount>1?subscript(positiveCount):'') + negative.element.symbol + (negativeCount>1?subscript(negativeCount):'');
    const left=positive.element.symbol+(positiveCount>1?`<sub>${positiveCount}</sub>`:'');
    const right=negative.element.symbol+(negativeCount>1?`<sub>${negativeCount}</sub>`:'');
    const chargeTotal=positiveCount*positive.charge+negativeCount*negative.charge;
    output.innerHTML=`<div class="compound-output-top"><span class="panel-kicker">Результат формулы</span><span class="compound-valid"><i></i>ЭЛЕКТРОНЕЙТРАЛЬНО</span></div><div class="compound-formula">${formula}</div><h2>${positive.element.ru} + ${negative.element.ru}</h2><div class="compound-equation">${left} <span>+</span> ${right} <span>→</span> <b>${formula}</b></div><div class="compound-balance"><div><span>ПОЛОЖИТЕЛЬНЫЙ ВКЛАД</span><b>${positiveCount} × (+${positive.charge}) = +${positiveCount*positive.charge}</b></div><div><span>ОТРИЦАТЕЛЬНЫЙ ВКЛАД</span><b>${negativeCount} × (${negative.charge}) = ${negativeCount*negative.charge}</b></div><div><span>СУММАРНЫЙ ЗАРЯД</span><b>${chargeTotal}</b></div></div><p>Минимальное отношение атомов: <strong>${positive.element.symbol} : ${negative.element.symbol} = ${positiveCount} : ${negativeCount}</strong>. Индексы сокращены до наименьших целых чисел.</p><div class="compound-actions"><button class="secondary-button" data-element="${positive.element.z}">Карточка ${positive.element.symbol}</button><button class="secondary-button" data-element="${negative.element.z}">Карточка ${negative.element.symbol}</button></div>`;
  }
  function setCompoundExample(values) {
    const [za,zb,oa,ob]=values.split(',').map(Number);
    $('#compound-element-a').value=String(za);$('#compound-element-b').value=String(zb);
    updateOxidationSelect('compound-element-a','compound-oxidation-a',0);updateOxidationSelect('compound-element-b','compound-oxidation-b',0);
    $('#compound-oxidation-a').value=String(oa);$('#compound-oxidation-b').value=String(ob);
    buildCompound();
  }
  function randomFrom(items) { return items[Math.floor(Math.random()*items.length)]; }
  function startQuiz() {
    const pool = [...DATA.elements];
    const questions = [];
    const types = ['symbol','number','name','family'];
    const picked = shuffle(pool).slice(0, 10);
    for (let i=0;i<10;i++) {
      const element = picked[i];
      const type = types[i%types.length];
      const others = pool.filter(e=>e.z!==element.z);
      let prompt, correct, options;
      if (type==='symbol') { prompt=`Какой химический символ у элемента «${element.ru}»?`; correct=element.symbol; options=[correct,...shuffle(others).slice(0,3).map(e=>e.symbol)]; }
      else if (type==='number') { prompt=`Какой атомный номер у элемента ${element.symbol} (${element.ru})?`; correct=String(element.z); options=[correct,...shuffle(others).slice(0,3).map(e=>String(e.z))]; }
      else if (type==='name') { prompt=`Как называется элемент с символом ${element.symbol}?`; correct=element.ru; options=[correct,...shuffle(others).slice(0,3).map(e=>e.ru)]; }
      else { prompt=`К какому семейству относится элемент ${element.symbol} (${element.ru})?`; correct=element.category; options=[correct,...shuffle(categoryOrder.filter(k=>k!==element.kind)).slice(0,3).map(k=>categoryShort[k])]; }
      questions.push({element,type,prompt,correct,options:shuffle([...new Set(options)])});
    }
    state.quiz={questions,index:0,score:0,answered:false,selected:null,finished:false};
    renderQuiz();
  }
  function shuffle(items) {
    const result=[...items];
    for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function renderQuiz() {
    const panel=$('#quiz-panel');
    if(!state.quiz){
      panel.innerHTML=`<div class="quiz-start"><div class="quiz-number">10<span>ВОПРОСОВ</span></div><div><span class="panel-kicker">ТРЕНИРОВКА ЗНАНИЙ</span><h3>Начать тренировку?</h3><p>Вопросы выбираются случайно из всех 118 элементов. После каждого ответа появится пояснение.</p><button class="primary-button" id="start-quiz">Начать раунд <span>↗</span></button></div></div>`;
      return;
    }
    const quiz=state.quiz;
    if(quiz.finished){
      const percent=Math.round(quiz.score/quiz.questions.length*100);
      panel.innerHTML=`<div class="quiz-result"><div class="result-score">${quiz.score}<small>/ 10</small></div><span class="panel-kicker">РАУНД ЗАВЕРШЁН</span><h3>${percent>=80?'Отличный результат':percent>=60?'Хорошая работа':'Раунд завершён'}</h3><p>Правильных ответов: ${quiz.score} из 10 (${percent}%).</p><div class="result-meter"><i style="width:${percent}%"></i></div><button class="primary-button" id="start-quiz">Новый раунд <span>↻</span></button></div>`;
      return;
    }
    const q=quiz.questions[quiz.index];
    panel.innerHTML=`<div class="quiz-progress-line"><span>ВОПРОС ${quiz.index+1} / 10</span><b>${quiz.score} правильных</b></div><div class="quiz-progress"><i style="width:${(quiz.index/10)*100}%"></i></div><div class="quiz-question"><span class="question-tag">${q.type==='symbol'?'СИМВОЛ':q.type==='number'?'АТОМНЫЙ НОМЕР':q.type==='name'?'НАЗВАНИЕ ЭЛЕМЕНТА':'СЕМЕЙСТВО'}</span><h3>${escapeHTML(q.prompt)}</h3><div class="quiz-options">${q.options.map((option,i)=>`<button class="quiz-option" data-quiz-option="${i}" ${quiz.answered?'disabled':''}> <span>${String.fromCharCode(65+i)}</span>${escapeHTML(option)}${quiz.answered && option===q.correct?`<b class="answer-check">${iconHTML('check','inline-icon')}</b>`:''}${quiz.answered && quiz.selected===option && option!==q.correct?`<b class="answer-cross">${iconHTML('x','inline-icon')}</b>`:''}</button>`).join('')}</div></div>${quiz.answered?`<div class="quiz-feedback ${quiz.selected===q.correct?'correct':'incorrect'}"><strong>${quiz.selected===q.correct?'Верно':'Неверно'}</strong><p>${escapeHTML(q.element.ru)} — ${escapeHTML(q.element.symbol)}, атомный номер ${q.element.z}. ${escapeHTML(DATA.facts[q.element.z]||'Справочная запись доступна в карточке элемента.')}</p><button class="primary-button" id="quiz-next">${quiz.index===9?'Показать результат':'Следующий вопрос'} <span>→</span></button></div>`:''}`;
  }
  function answerQuiz(index) {
    const quiz=state.quiz;
    if(!quiz||quiz.answered||quiz.finished)return;
    const q=quiz.questions[quiz.index];
    const selected=q.options[index];
    quiz.selected=selected; quiz.answered=true;
    if(selected===q.correct)quiz.score++;
    renderQuiz();
  }
  function nextQuiz() {
    const quiz=state.quiz;if(!quiz||!quiz.answered)return;
    if(quiz.index===9)quiz.finished=true;else{quiz.index++;quiz.answered=false;quiz.selected=null;}
    renderQuiz();
  }
  function syncSearch(value) {
    state.query=value;
    $('#table-search').value=value;
    $('#global-search').value=value;
    if(state.view!=='table')setView('table');else renderTableSoon();
  }
  function renderReferences() {
    const refs = window.ELENETARIA_REFERENCES;
    if (!refs) return;

    // Таблица растворимости
    const sol = refs.solubility;
    if (sol) {
      const header = `<tr><th class="sol-cation-head">Катион \\ Анион</th>${sol.anions.map(a => `<th>${a.label}</th>`).join('')}</tr>`;
      const rows = sol.cations.map(c => {
        const cells = sol.anions.map(a => {
          const val = sol.matrix[c.id]?.[a.id] || '—';
          const cls = val === 'р' ? 'sol-r' : val === 'н' ? 'sol-n' : val === 'м' ? 'sol-m' : val === 'л' ? 'sol-l' : '';
          const title = `${c.name} + ${a.name}: ${val === 'р' ? 'растворим' : val === 'н' ? 'нерастворим' : val === 'м' ? 'малорастворим' : val === 'л' ? 'разлагается' : 'нет данных'}`;
          return `<td class="sol-cell ${cls}" title="${title}">${val}</td>`;
        }).join('');
        return `<tr><th class="sol-cation">${c.label}</th>${cells}</tr>`;
      }).join('');
      const el = $('#solubility-table');
      if (el) el.innerHTML = `<table class="data-table sol-table"><thead>${header}</thead><tbody>${rows}</tbody></table>`;
    }

    // Справочник кислот
    if (refs.acids) {
      const rows = refs.acids.map((a, i) => `<tr>
        <td class="mono">${String(i+1).padStart(2,'0')}</td>
        <td><code class="formula">${a.formula}</code></td>
        <td>${a.name}</td>
        <td class="is-num mono">${a.pKa1 !== null ? a.pKa1 : '—'}</td>
        <td class="is-num mono">${a.pKa2 !== null ? a.pKa2 : '—'}</td>
        <td><span class="badge ${a.type === 'сильная' ? 'is-success' : 'is-warning'}">${a.type}</span></td>
        <td class="is-secondary">${a.category}</td>
      </tr>`).join('');
      const el = $('#acids-table');
      if (el) el.innerHTML = `<table class="data-table"><thead><tr><th>#</th><th>Формула</th><th>Название</th><th class="is-num">pK<sub>a1</sub></th><th class="is-num">pK<sub>a2</sub></th><th>Тип</th><th>Категория</th></tr></thead><tbody>${rows}</tbody></table>`;
    }

    // Справочник оснований
    if (refs.bases) {
      const rows = refs.bases.map((b, i) => `<tr>
        <td class="mono">${String(i+1).padStart(2,'0')}</td>
        <td><code class="formula">${b.formula}</code></td>
        <td>${b.name}</td>
        <td><span class="badge ${b.type === 'сильное' ? 'is-success' : b.type === 'амфотерное' ? 'is-accent' : 'is-warning'}">${b.type}</span></td>
        <td>${b.solubility}</td>
        <td class="is-secondary">${b.group}</td>
      </tr>`).join('');
      const el = $('#bases-table');
      if (el) el.innerHTML = `<table class="data-table"><thead><tr><th>#</th><th>Формула</th><th>Название</th><th>Тип</th><th>Растворимость</th><th>Группа</th></tr></thead><tbody>${rows}</tbody></table>`;
    }

    // Шкала электроотрицательности
    if (refs.electronegativity && DATA?.elements) {
      const rows = DATA.elements.map(el => {
        const val = refs.electronegativity[el.z];
        const barWidth = val !== null && val !== undefined ? (val / 4) * 100 : 0;
        const barClass = val === null || val === undefined ? 'en-empty' : val >= 3 ? 'en-high' : val >= 2 ? 'en-mid' : 'en-low';
        return `<tr>
          <td class="mono">${String(el.z).padStart(3,'0')}</td>
          <td><strong>${el.symbol}</strong></td>
          <td>${el.ru}</td>
          <td class="is-num mono">${val !== null && val !== undefined ? val.toFixed(2) : '—'}</td>
          <td><div class="en-bar ${barClass}" style="width:${barWidth}%"></div></td>
        </tr>`;
      }).join('');
      const el = $('#en-table');
      if (el) el.innerHTML = `<table class="data-table"><thead><tr><th>Z</th><th>Символ</th><th>Элемент</th><th class="is-num">χ (Полинг)</th><th>Шкала</th></tr></thead><tbody>${rows}</tbody></table>`;
    }

    // Стандартные электродные потенциалы восстановления
    if (refs.standardPotentials) {
      const rows = [...refs.standardPotentials].sort((a, b) => b.potential - a.potential).map(item => {
        const sign = item.potential > 0 ? '+' : '';
        const cls = item.potential > 0 ? 'potential-positive' : item.potential < 0 ? 'potential-negative' : 'potential-neutral';
        return `<tr><td class="potential-reaction">${item.reaction}</td><td class="is-num mono ${cls}">${sign}${item.potential.toFixed(4)}</td></tr>`;
      }).join('');
      const el = $('#potentials-table');
      if (el) el.innerHTML = `<table class="data-table"><thead><tr><th>Полуреакция восстановления</th><th class="is-num">E° / В</th></tr></thead><tbody>${rows}</tbody></table>`;
    }

    // Кислотно-основные индикаторы
    if (refs.indicators) {
      const rows = refs.indicators.map(item => `<tr>
        <td>${item.name}</td>
        <td class="is-num mono">${item.range}</td>
        <td><span class="indicator-color"><i style="--indicator-color:${item.lowHex}"></i>${item.lowColor}</span></td>
        <td><span class="indicator-color"><i style="--indicator-color:${item.highHex}"></i>${item.highColor}</span></td>
      </tr>`).join('');
      const el = $('#indicators-table');
      if (el) el.innerHTML = `<table class="data-table"><thead><tr><th>Индикатор</th><th class="is-num">Интервал pH</th><th>Цвет в кислой форме</th><th>Цвет в основной форме</th></tr></thead><tbody>${rows}</tbody></table>`;
    }

    // Сводная таблица природных изотопов и массовых чисел из карточек элементов
    if (DATA?.elements && PROFILES?.profiles) {
      const rows = DATA.elements.map(item => {
        const profile = profileOf(item);
        const isotopes = profile.isotopes || [];
        const content = isotopes.length ? isotopes.map(isotope => {
          const abundance = isotope.abundance === null || isotope.abundance === undefined
            ? (isotope.trace ? 'следы' : 'доля не указана')
            : `${fmt(isotope.abundance, 4)} %`;
          return `<span class="isotope-summary-item"><b>${escapeHTML(isotope.label)}</b><small>${abundance}</small></span>`;
        }).join('') : '<span class="data-empty">Нет данных</span>';
        return `<tr>
          <td class="mono">${String(item.z).padStart(3, '0')}</td>
          <td><strong>${escapeHTML(item.symbol)}</strong></td>
          <td>${escapeHTML(item.ru)}</td>
          <td><div class="isotope-summary-list">${content}</div></td>
          <td class="is-secondary">${escapeHTML(profile.halfLife || '—')}</td>
        </tr>`;
      }).join('');
      const el = $('#isotopes-table');
      if (el) el.innerHTML = `<table class="data-table isotope-summary-table"><thead><tr><th>Z</th><th>Символ</th><th>Элемент</th><th>Изотопы и относительная распространённость</th><th>Период полураспада</th></tr></thead><tbody>${rows}</tbody></table>`;
    }

  }
  function bindEvents() {
    $$('.nav-item[data-view]').forEach(button=>button.addEventListener('click',()=>setView(button.dataset.view)));
    $('.brand').addEventListener('click',event=>{event.preventDefault();setView('table');});
    $('#favorites-shortcut').addEventListener('click',()=>{state.favoritesOnly=true;setView('table');renderTable();});
    $('#study-shortcut').addEventListener('click',()=>setView('practice'));
    $('#table-search').addEventListener('input',event=>{state.query=event.target.value;$('#global-search').value=state.query;renderTableSoon();});
    $('#global-search').addEventListener('input',event=>syncSearch(event.target.value));
    $('#category-filter').addEventListener('change',event=>{state.category=event.target.value;renderTable();});
    $('#block-filter').addEventListener('change',event=>{state.block=event.target.value;renderTable();});
    $('#state-filter').addEventListener('change',event=>{state.physicalState=event.target.value;renderTable();});
    $('#crystal-filter').addEventListener('change',event=>{state.crystal=event.target.value;renderTable();});
    $('#radioactivity-filter').addEventListener('change',event=>{state.radioactivity=event.target.value;renderTable();});
    $('#favorites-filter').addEventListener('click',()=>{state.favoritesOnly=!state.favoritesOnly;renderTable();});
    $('#reset-filters').addEventListener('click',()=>{state.query='';state.category='all';state.block='all';state.physicalState='all';state.crystal='all';state.radioactivity='all';state.favoritesOnly=false;$('#table-search').value='';$('#global-search').value='';$('#category-filter').value='all';$('#block-filter').value='all';$('#state-filter').value='all';$('#crystal-filter').value='all';$('#radioactivity-filter').value='all';renderTable();});
    $('#menu-toggle').addEventListener('click',()=>$('#sidebar').classList.toggle('mobile-open'));
    document.addEventListener('click',event=>{
      const go=event.target.closest('[data-go]');if(go){setView(go.dataset.go);return;}
      const elementButton=event.target.closest('[data-element]');
      if(elementButton){openElement(Number(elementButton.dataset.element),elementButton);return;}
      const close=event.target.closest('[data-close-card]');if(close){closeElement();return;}
      const compare=event.target.closest('[data-add-compare]');if(compare){addCompare(Number(compare.dataset.addCompare));return;}
      const remove=event.target.closest('[data-remove-compare]');if(remove){removeCompare(Number(remove.dataset.removeCompare));return;}
      const pick=event.target.closest('[data-compare-pick]');if(pick){addCompare(Number(pick.dataset.comparePick));$('#compare-search').value='';$('#compare-suggestions').hidden=true;return;}
      const option=event.target.closest('[data-quiz-option]');if(option){answerQuiz(Number(option.dataset.quizOption));return;}
    });
    $('#close-card').addEventListener('click',closeElement);
    $('#favorite-button').addEventListener('click',()=>{if(state.activeElement)toggleFavorite(state.activeElement.z);});
    $('#flip-trigger').addEventListener('click',()=>{state.flipped=true;flipCard.classList.add('is-flipped');});
    $('#flip-back-trigger').addEventListener('click',()=>{state.flipped=false;flipCard.classList.remove('is-flipped');});
    $$('.detail-tab').forEach(button=>button.addEventListener('click',()=>{if(state.activeElement)renderDetailTab(state.activeElement,button.dataset.detailTab);}));
    $('.detail-tabs').addEventListener('keydown',event=>{
      const tabs=$$('.detail-tab');
      const index=tabs.indexOf(document.activeElement);
      if(index===-1)return;
      let next=null;
      if(event.key==='ArrowRight')next=(index+1)%tabs.length;
      else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=tabs.length-1;
      if(next===null)return;
      event.preventDefault();
      event.stopPropagation();
      tabs[next].focus();
      if(state.activeElement)renderDetailTab(state.activeElement,tabs[next].dataset.detailTab);
    });
    $('#previous-element').addEventListener('click',()=>{if(state.activeElement?.z>1)openElement(state.activeElement.z-1);});
    $('#next-element').addEventListener('click',()=>{if(state.activeElement?.z<118)openElement(state.activeElement.z+1);});
    $('#compare-search').addEventListener('input',event=>showCompareSuggestions(event.target.value));
    $('#compare-search').addEventListener('keydown',event=>{if(event.key==='Enter'){const first=$('[data-compare-pick]');if(first)first.click();}});
    $('#compound-element-a').addEventListener('change',()=>updateOxidationSelect('compound-element-a','compound-oxidation-a',1));
    $('#compound-element-b').addEventListener('change',()=>updateOxidationSelect('compound-element-b','compound-oxidation-b',-1));
    $('#build-compound').addEventListener('click',buildCompound);
    $$('.builder-examples [data-compound-example]').forEach(button=>button.addEventListener('click',()=>setCompoundExample(button.dataset.compoundExample)));

    $('#quiz-panel').addEventListener('click',event=>{if(event.target.closest('#start-quiz'))startQuiz();if(event.target.closest('#quiz-next'))nextQuiz();});

    const michanesToggle = $('#michanes-toggle');
    if (michanesToggle) {
      michanesToggle.addEventListener('click', () => {
        const details = $('#michanes-details');
        const expanded = michanesToggle.getAttribute('aria-expanded') === 'true';
        michanesToggle.setAttribute('aria-expanded', String(!expanded));
        michanesToggle.textContent = expanded ? 'Подробнее' : 'Свернуть';
        if (details) details.hidden = expanded;
      });
    }

    const voithosToggle = $('#voithos-toggle');
    if (voithosToggle) {
      voithosToggle.addEventListener('click', () => {
        const details = $('#voithos-details');
        const expanded = voithosToggle.getAttribute('aria-expanded') === 'true';
        voithosToggle.setAttribute('aria-expanded', String(!expanded));
        if (details) details.hidden = expanded;
      });
    }

    document.addEventListener('click', event => {
      const voithosDetails = $('#voithos-details');
      const voithosNotice = $('#voithos-notice');
      if (voithosDetails && voithosNotice && !voithosDetails.hidden && !voithosNotice.contains(event.target)) {
        voithosDetails.hidden = true;
        voithosToggle?.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown',event=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();$('#global-search').focus();$('#global-search').select();}
      if(event.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)&&!overlay.classList.contains('is-open')){event.preventDefault();$('#table-search').focus();}
      if(event.key==='Escape'){
        if(overlay.classList.contains('is-open'))closeElement();
        else if(!$('#compare-suggestions').hidden){$('#compare-suggestions').hidden=true;}
        else $('#sidebar').classList.remove('mobile-open');
      }
      if(overlay.classList.contains('is-open')&&event.key==='Tab') {
        const focusable=$$('button:not(:disabled),input,select,a[href],[tabindex]:not([tabindex="-1"])',modal).filter(el=>el.offsetParent!==null);
        const first=focusable[0],last=focusable[focusable.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      }
      if(overlay.classList.contains('is-open')&&state.activeElement){
        if(event.key==='ArrowRight'&&state.activeElement.z<118)openElement(state.activeElement.z+1);
        if(event.key==='ArrowLeft'&&state.activeElement.z>1)openElement(state.activeElement.z-1);
      }
    });
  }
  function init() {
    document.addEventListener('elenetaria:themechange',()=>{ renderLegend(); });
    const crystalFilter = $('#crystal-filter');
    if (crystalFilter) crystalFilter.insertAdjacentHTML('beforeend', crystalOptions.map(name => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join(''));
    renderLegend();renderTable();renderStarters();renderCompare();renderCompoundLab();renderQuiz();bindEvents();updateCounts();
    const params = new URLSearchParams(location.search);
    const deepElement = Number(params.get('element'));
    if (deepElement && byZ.has(deepElement)) {
      setView('table');
      openElement(deepElement, null);
      const deepTab = params.get('tab');
      if (deepTab && ['overview','atom','properties','chemistry','isotopes','history'].includes(deepTab)) {
        renderDetailTab(byZ.get(deepElement), deepTab);
      }
    }
    const route=location.hash.replace('#','');
    if(['overview','table','compare','lab','tools','practice','guide','references'].includes(route))setView(route);
    else setView('table');
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
  init();
})();
