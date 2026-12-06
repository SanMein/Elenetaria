/* Elenetaria — interactive periodic archive
   No build step, framework, backend, or external runtime dependency. */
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
  const categoryOrder = ['alkali','alkaline','transition','post','metalloid','nonmetal','halogen','noble','lanthanide','actinide'];
  const categoryColors = {
    alkali:'#e4a46f', alkaline:'#e8c77d', transition:'#b49af5', post:'#83b8e4',
    metalloid:'#65c7bb', nonmetal:'#8ab7e9', halogen:'#d49bdd', noble:'#9aa9cf',
    lanthanide:'#8fc5a3', actinide:'#d68b9e'
  };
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
    view:'table', query:'', category:'all', block:'all', physicalState:'all', favoritesOnly:false,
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
    if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return 'Нет данных';
    return Number(value).toLocaleString('ru-RU', {maximumFractionDigits:digits});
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
    const matchesQuery = !q || [element.symbol, element.ru, element.en, String(element.z), element.category]
      .some(value => String(value).toLocaleLowerCase('ru').includes(q));
    const matchesCategory = state.category === 'all' || element.kind === state.category;
    const matchesBlock = state.block === 'all' || element.block === state.block;
    const matchesState = state.physicalState === 'all' || (state.physicalState === 'unknown' ? !p.state : p.state === state.physicalState);
    const matchesFav = !state.favoritesOnly || state.favorites.has(element.z);
    return matchesQuery && matchesCategory && matchesBlock && matchesState && matchesFav;
  }
  function setView(view) {
    if (!$('#view-' + view)) return;
    state.view = view;
    $$('.view').forEach(section => { section.hidden = section.id !== `view-${view}`; });
    $$('.nav-item[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view));
    const labels = {overview:'Обзор',table:'Периодическая система',compare:'Сравнение',lab:'Конструктор соединений',practice:'Практика',guide:'Справочник'};
    $('#breadcrumb-current').textContent = labels[view] || 'Каталог';
    $('#sidebar').classList.remove('mobile-open');
    if (view === 'compare') renderCompare();
    if (view === 'lab') renderCompoundLab();
    if (view === 'overview') renderStarters();
    if (view === 'table') renderTable();
    history.replaceState(null, '', `#${view}`);
    window.scrollTo({top:0, behavior:'smooth'});
  }
  function renderElementCell(element, compact = false) {
    const selected = state.activeElement?.z === element.z;
    const favorite = state.favorites.has(element.z);
    const p = properties[element.z] || {};
    return `<button type="button" class="element-cell ${compact?'compact-cell':''} ${selected?'is-selected':''}" data-element="${element.z}" data-kind="${element.kind}" style="--element-accent:${categoryColors[element.kind]}" aria-label="${element.z}. ${escapeHTML(element.ru)}, ${escapeHTML(element.symbol)}" title="${escapeHTML(element.ru)} · № ${element.z}">
      <span class="cell-number">${String(element.z).padStart(3,'0')}</span><span class="cell-symbol">${element.symbol}</span><span class="cell-name">${element.ru}</span>${favorite?'<span class="cell-favorite">★</span>':''}<span class="cell-state">${p.state === 'Газ'?'G':p.state === 'Жидкость'?'L':p.state === 'Твёрдое'?'S':'·'}</span>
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
    const cx = 280, cy = 280, nucleusR = Math.min(42, 17 + Math.sqrt(model.A)*1.5);
    const ringGap = Math.min(30, 190 / Math.max(1, shells.length));
    const outer = 64 + ringGap * shells.length;
    let markup = `<svg class="atom-svg" viewBox="0 0 560 560" role="img" aria-label="Учебная модель атома ${escapeHTML(element.ru)}: ${model.protons} протонов, ${model.neutrons} нейтронов и ${model.electrons} электронов">`;
    markup += `<defs><radialGradient id="${idPrefix}-glow"><stop offset="0" stop-color="#b9a2ff" stop-opacity=".22"/><stop offset="1" stop-color="#b9a2ff" stop-opacity="0"/></radialGradient><filter id="${idPrefix}-soft"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
    markup += `<circle cx="${cx}" cy="${cy}" r="${outer+46}" fill="url(#${idPrefix}-glow)"/>`;
    shells.forEach((count, index) => {
      const radius = 64 + ringGap * index;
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
    // Nucleons are laid out in a compact deterministic hexagonal cluster.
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
  function renderNucleusCluster(element, idPrefix='nucleus') {
    const model = atomicModel(element);
    const count = model.A;
    const points = [];
    for (let row=-14; row<=14; row++) for (let col=-14; col<=14; col++) {
      const x=col*6.8+((row&1)?3.4:0), y=row*5.9;
      if (x*x+y*y<=Math.pow(41,2)) points.push([x,y]);
    }
    points.sort((a,b)=>(a[0]*a[0]+a[1]*a[1])-(b[0]*b[0]+b[1]*b[1]) || a[1]-b[1] || a[0]-b[0]);
    const n = Math.min(count, points.length);
    let dots='';
    for(let i=0;i<n;i++) {
      const isProton=Math.floor((i+1)*model.protons/model.A)>Math.floor(i*model.protons/model.A);
      dots += `<circle class="${isProton?'proton-dot':'neutron-dot'}" cx="${(60+points[i][0]).toFixed(1)}" cy="${(60+points[i][1]).toFixed(1)}" r="3"/>`;
    }
    return `<svg class="nucleus-svg" viewBox="0 0 120 120" role="img" aria-label="Схема ядра: ${model.protons} протонов и ${model.neutrons} нейтронов"><circle cx="60" cy="60" r="54" fill="rgba(255,255,255,.035)" stroke="rgba(255,255,255,.22)"/>${dots}</svg>`;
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
    favoriteButton.textContent = state.favorites.has(element.z) ? '★' : '♡';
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
    $('#record-art').style.setProperty('--element-accent-soft', `${categoryColors[element.kind]}33`);
    $('#back-atom-visual').innerHTML = renderNucleusCluster(element);
    $('#back-protons').textContent = model.protons;
    $('#back-neutrons').textContent = model.neutrons;
    $('#back-electrons').textContent = model.electrons;
    $('#back-config').textContent = shortConfig(element);
    $('#back-summary').textContent = `${element.ru} имеет ${model.protons} протонов в ядре. Для нейтрального атома число электронов равно числу протонов.`;
    $('#modal-position-label').textContent = `${String(element.z).padStart(3,'0')} / 118`;
    $('#previous-element').disabled = element.z === 1;
    $('#next-element').disabled = element.z === 118;
    renderDetailTab(element, 'overview');
  }
  function propertyCard(label, value, unit='') {
    const shown = value === null || value === undefined ? 'Нет данных' : (typeof value === 'string' ? escapeHTML(value) : fmt(value));
    return `<div class="property-card"><span>${label}</span><b>${shown}${value === null || value === undefined ? '' : unit}</b></div>`;
  }
  function renderDetailTab(element, tab) {
    state.detailTab = tab;
    $$('.detail-tab').forEach(button => {
      const active = button.dataset.detailTab === tab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    const p = properties[element.z] || {};
    const model = atomicModel(element);
    const fact = DATA.facts[element.z] || 'Специальное описание для этого элемента пока не внесено в локальную базу. Основные справочные параметры приведены отдельно.';
    let html = '';
    if (tab === 'overview') {
      html = `<div class="detail-intro"><span class="detail-kicker">ОБЩИЕ СВЕДЕНИЯ</span><p>${escapeHTML(fact)}</p><div class="detail-chips"><span>${escapeHTML(element.category)}</span><span>${element.block}-блок</span><span>${p.state || 'Состояние не установлено'}</span></div></div><div class="detail-grid">${propertyCard('Атомная масса',displayMass(element),' u')}${propertyCard('Электроотрицательность',p.en)}${propertyCard('Температура плавления',p.mp,' K')}${propertyCard('Температура кипения',p.bp,' K')}</div><div class="detail-footnote">Атомная масса приведена в относительных атомных единицах. Для радиоактивных элементов в квадратных скобках указан массовый номер.</div>`;
    } else if (tab === 'atom') {
      const shells = electronShells(element);
      const shellHTML = shells.map((value,index) => value ? `<div class="shell-row"><span>${shellNames[index]} <small>n=${index+1}</small></span><div class="shell-track"><i style="width:${Math.min(100,value/Math.max(2,Math.max(...shells))*100)}%"></i></div><b>${value}</b></div>` : '').join('');
      html = `<div class="atom-detail-layout"><div class="atom-stage">${drawAtomSVG(element,`detail-${element.z}`)}<div class="atom-legend"><span><i class="proton-dot"></i> Протон</span><span><i class="neutron-dot"></i> Нейтрон</span><span><i class="electron-key"></i> Электрон</span></div></div><div class="atom-info"><span class="detail-kicker">NUCLEAR STRUCTURE / MODEL</span><h3>Строение атома</h3><div class="nucleon-stats"><div><b>${model.protons}</b><span>Протоны</span></div><div><b>${model.neutrons}</b><span>Нейтроны</span></div><div><b>${model.electrons}</b><span>Электроны</span></div></div><h4>Электронные оболочки</h4>${shellHTML}<h4>Конфигурация</h4><code class="config-code">${escapeHTML(shortConfig(element))}</code><p class="fine-print">На схеме используется учебная модель оболочек. Точные состояния электронов описываются квантовыми орбиталями, а не круговыми траекториями. Количество нейтронов рассчитано по массовому числу, указанному в справочной записи.</p></div></div>`;
    } else if (tab === 'properties') {
      html = `<span class="detail-kicker">PHYSICAL & ATOMIC PROPERTIES</span><div class="property-grid">${propertyCard('Физическое состояние (20 °C)',p.state || 'Нет данных')}${propertyCard('Плотность',p.density,' г/см³')}${propertyCard('Температура плавления',p.mp,' K')}${propertyCard('Температура кипения',p.bp,' K')}${propertyCard('Электроотрицательность (Полинг)',p.en)}${propertyCard('Первая энергия ионизации',p.ie,' эВ')}${propertyCard('Сродство к электрону',p.ea,' эВ')}${propertyCard('Атомная масса',displayMass(element),' u')}</div><div class="detail-footnote">Значения, отсутствующие в локальной справочной базе, не экстраполируются. Температуры приведены в кельвинах. Электроотрицательность — по шкале Полинга.</div>`;
    } else if (tab === 'chemistry') {
      const desc = DATA.descriptions[element.kind] || 'Краткое описание семейства не внесено.';
      html = `<span class="detail-kicker">CHEMICAL BEHAVIOUR</span><div class="chemistry-panel"><div class="chemistry-family" style="--element-accent:${categoryColors[element.kind]}"><span>СЕМЕЙСТВО</span><strong>${escapeHTML(element.category)}</strong><small>${element.blockName} · ${element.group ? `группа ${element.group}` : 'группа не указана'}</small></div><p>${escapeHTML(desc)}</p><div class="oxidation-panel"><span>ИЗВЕСТНЫЕ СТЕПЕНИ ОКИСЛЕНИЯ</span><b>${escapeHTML(DATA.oxidation[element.z] || 'Нет данных')}</b></div><div class="chemistry-note">Степени окисления приведены как справочный перечень. Реальная устойчивость и набор значений зависят от химического соединения и условий.</div></div>`;
    } else if (tab === 'history') {
      const year = p.year || 'Нет данных';
      html = `<span class="detail-kicker">DISCOVERY & HISTORY</span><div class="history-panel"><div class="history-year">${escapeHTML(year)}</div><div><h3>История открытия</h3><p>${year === 'Древность' ? 'Элемент и/или его соединения были известны людям с древних времён; точная дата открытия не устанавливается.' : year === 'Нет данных' ? 'В доступной локальной базе год открытия не указан.' : `В справочной записи указан ${year} год открытия элемента.`}</p><p class="fine-print">История открытия в этой версии ограничена годом или отметкой о древнем происхождении. Имена первооткрывателей и история наименования не добавляются без отдельной проверенной записи.</p></div></div>`;
    }
    $('#detail-content').innerHTML = `${html}${derivedHTML(element, tab)}<div class="detail-action-row"><button class="secondary-button" data-add-compare="${element.z}">⇄ Добавить к сравнению</button><button class="secondary-button" data-copy-element="${element.z}">▣ Скопировать сводку</button></div>`;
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
  function exportCSV() {
    const headings=['Атомный номер','Символ','Название','English name','Атомная масса','Период','Группа','Семейство','Блок','Состояние при 20 °C','Плотность, г/см³','Плавление, K','Кипение, K','Электроотрицательность','Первая энергия ионизации, эВ','Сродство к электрону, эВ','Степени окисления','Электронная конфигурация','Оболочки','Протоны','Нейтроны (модель)','Электроны','Год открытия','Описание'];
    const rows=DATA.elements.filter(elementMatches).map(e=>{
      const p=properties[e.z]||{}, model=atomicModel(e);
      return [e.z,e.symbol,e.ru,e.en,displayMass(e),e.period,e.group||'',e.category,e.blockName,p.state||'',p.density??'',p.mp??'',p.bp??'',p.en??'',p.ie??'',p.ea??'',DATA.oxidation[e.z]||'',electronConfiguration(e),electronShells(e).filter(Boolean).join(' '),model.protons,model.neutrons,model.electrons,p.year||'',DATA.facts[e.z]||''];
    });
    const encode=value=>'"'+String(value??'').replace(/"/g,'""')+'"';
    const csv='\uFEFF'+[headings,...rows].map(row=>row.map(encode).join(';')).join('\r\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='elenetaria-elements.csv';document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
    toast(`Экспортировано элементов: ${rows.length}`);
  }
  function toggleFavorite(z) {
    if (state.favorites.has(z)) { state.favorites.delete(z); toast('Удалено из избранного'); }
    else { state.favorites.add(z); toast('Добавлено в избранное'); }
    writeJSON('elenetaria:favorites',[...state.favorites]);
    updateCounts();
    if (state.activeElement?.z === z) {
      const button = $('#favorite-button');
      button.textContent = state.favorites.has(z) ? '★' : '♡';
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
      container.innerHTML = `<div class="empty-state"><div class="empty-glyph">⇄</div><h2>Пока нечего сравнивать.</h2><p>Найди элементы в таблице или используй поле добавления выше. В сравнении одновременно может находиться до трёх элементов.</p><button class="primary-button" data-go="table">Открыть таблицу <span>↗</span></button></div>`;
      return;
    }
    const rows = [
      ['Атомный номер',e=>e.z],['Символ',e=>e.symbol],['Название',e=>e.ru],['Период',e=>e.period],['Группа',e=>e.group || '—'],['Семейство',e=>e.category],['Блок',e=>e.blockName],
      ['Атомная масса',e=>displayMass(e)+' u'],['Состояние',e=>(properties[e.z]||{}).state || 'Нет данных'],['Плотность',e=>fmt((properties[e.z]||{}).density)+' г/см³'],
      ['Плавление',e=>fmt((properties[e.z]||{}).mp)+' K'],['Кипение',e=>fmt((properties[e.z]||{}).bp)+' K'],['Электроотрицательность',e=>fmt((properties[e.z]||{}).en)],
      ['Первая энергия ионизации',e=>fmt((properties[e.z]||{}).ie)+' эВ'],['Степени окисления',e=>DATA.oxidation[e.z] || 'Нет данных'],['Электронные оболочки',e=>electronShells(e).filter(Boolean).join(' · ')],
      ['Электронная конфигурация',e=>shortConfig(e)]
    ];
    container.innerHTML = `<div class="compare-grid" style="--compare-count:${elements.length}"><div class="compare-label-column"><div class="compare-label-head">ПАРАМЕТР</div>${rows.map(([label])=>`<div class="compare-label">${label}</div>`).join('')}</div>${elements.map(e=>`<div class="compare-column" style="--element-accent:${categoryColors[e.kind]}"><div class="compare-element-head"><button class="compare-remove" data-remove-compare="${e.z}" aria-label="Убрать ${e.ru}">×</button><span class="compare-z">${String(e.z).padStart(3,'0')}</span><strong>${e.symbol}</strong><b>${e.ru}</b><small>${e.category}</small><button class="text-button" data-element="${e.z}">Открыть карточку →</button></div>${rows.map(([,getter])=>`<div class="compare-value">${escapeHTML(getter(e))}</div>`).join('')}</div>`).join('')}</div>`;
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
    if (a.z===b.z) { output.innerHTML='<span class="panel-kicker">INPUT ERROR</span><h2>Выбраны одинаковые элементы.</h2><p>Для бинарного соединения выбери два разных химических элемента.</p>'; return; }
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
    output.innerHTML=`<div class="compound-output-top"><span class="panel-kicker">02 / FORMULA RESULT</span><span class="compound-valid"><i></i>ЭЛЕКТРОНЕЙТРАЛЬНО</span></div><div class="compound-formula">${formula}</div><h2>${positive.element.ru} + ${negative.element.ru}</h2><div class="compound-equation">${left} <span>+</span> ${right} <span>→</span> <b>${formula}</b></div><div class="compound-balance"><div><span>ПОЛОЖИТЕЛЬНЫЙ ВКЛАД</span><b>${positiveCount} × (+${positive.charge}) = +${positiveCount*positive.charge}</b></div><div><span>ОТРИЦАТЕЛЬНЫЙ ВКЛАД</span><b>${negativeCount} × (${negative.charge}) = ${negativeCount*negative.charge}</b></div><div><span>СУММАРНЫЙ ЗАРЯД</span><b>${chargeTotal}</b></div></div><p>Минимальное отношение атомов: <strong>${positive.element.symbol} : ${negative.element.symbol} = ${positiveCount} : ${negativeCount}</strong>. Индексы сокращены до наименьших целых чисел.</p><div class="compound-actions"><button class="secondary-button" data-element="${positive.element.z}">Карточка ${positive.element.symbol}</button><button class="secondary-button" data-element="${negative.element.z}">Карточка ${negative.element.symbol}</button></div>`;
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
      panel.innerHTML=`<div class="quiz-start"><div class="quiz-number">10<span>ВОПРОСОВ</span></div><div><span class="panel-kicker">READY / KNOWLEDGE CHECK</span><h3>Начать тренировку?</h3><p>Вопросы выбираются случайно из всех 118 элементов. После каждого ответа появится пояснение.</p><button class="primary-button" id="start-quiz">Начать раунд <span>↗</span></button></div></div>`;
      return;
    }
    const quiz=state.quiz;
    if(quiz.finished){
      const percent=Math.round(quiz.score/quiz.questions.length*100);
      panel.innerHTML=`<div class="quiz-result"><div class="result-score">${quiz.score}<small>/ 10</small></div><span class="panel-kicker">ROUND COMPLETE</span><h3>${percent>=80?'Отличный результат':percent>=60?'Хорошая работа':'Раунд завершён'}</h3><p>Правильных ответов: ${quiz.score} из 10 (${percent}%).</p><div class="result-meter"><i style="width:${percent}%"></i></div><button class="primary-button" id="start-quiz">Новый раунд <span>↻</span></button></div>`;
      return;
    }
    const q=quiz.questions[quiz.index];
    panel.innerHTML=`<div class="quiz-progress-line"><span>ВОПРОС ${quiz.index+1} / 10</span><b>${quiz.score} правильных</b></div><div class="quiz-progress"><i style="width:${(quiz.index/10)*100}%"></i></div><div class="quiz-question"><span class="question-tag">${q.type==='symbol'?'SYMBOL':q.type==='number'?'ATOMIC NUMBER':q.type==='name'?'ELEMENT NAME':'FAMILY'}</span><h3>${escapeHTML(q.prompt)}</h3><div class="quiz-options">${q.options.map((option,i)=>`<button class="quiz-option" data-quiz-option="${i}" ${quiz.answered?'disabled':''}> <span>${String.fromCharCode(65+i)}</span>${escapeHTML(option)}${quiz.answered && option===q.correct?'<b class="answer-check">✓</b>':''}${quiz.answered && quiz.selected===option && option!==q.correct?'<b class="answer-cross">×</b>':''}</button>`).join('')}</div></div>${quiz.answered?`<div class="quiz-feedback ${quiz.selected===q.correct?'correct':'incorrect'}"><strong>${quiz.selected===q.correct?'Верно':'Неверно'}</strong><p>${escapeHTML(q.element.ru)} — ${escapeHTML(q.element.symbol)}, атомный номер ${q.element.z}. ${escapeHTML(DATA.facts[q.element.z]||'Справочная запись доступна в карточке элемента.')}</p><button class="primary-button" id="quiz-next">${quiz.index===9?'Показать результат':'Следующий вопрос'} <span>→</span></button></div>`:''}`;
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
  function copySummary(z) {
    const e=byZ.get(z), p=properties[z]||{}, atom=atomicModel(e);
    const text=`${e.ru} (${e.en})\nСимвол: ${e.symbol}\nАтомный номер: ${e.z}\nАтомная масса: ${displayMass(e)} u\nПериод: ${e.period}; группа: ${e.group||'нет данных'}\nСемейство: ${e.category}; блок: ${e.blockName}\nПротоны: ${atom.protons}; нейтроны (модель): ${atom.neutrons}; электроны: ${atom.electrons}\nЭлектронная конфигурация: ${shortConfig(e)}\nСтепени окисления: ${DATA.oxidation[z]||'нет данных'}`;
    if(navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(()=>toast('Сводка скопирована')).catch(()=>fallbackCopy(text));
    else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const area=document.createElement('textarea');area.value=text;document.body.appendChild(area);area.select();
    try{document.execCommand('copy');toast('Сводка скопирована');}catch{toast('Не удалось скопировать текст');}
    area.remove();
  }
  function syncSearch(value) {
    state.query=value;
    $('#table-search').value=value;
    $('#global-search').value=value;
    if(state.view!=='table')setView('table');else renderTableSoon();
  }
  function bindEvents() {
    $$('.nav-item[data-view]').forEach(button=>button.addEventListener('click',()=>setView(button.dataset.view)));
    $('.brand').addEventListener('click',event=>{event.preventDefault();setView('table');});
    $('#favorites-shortcut').addEventListener('click',()=>{state.favoritesOnly=true;setView('table');renderTable();});
    $('#study-shortcut').addEventListener('click',()=>setView('practice'));
    $('#export-csv').addEventListener('click',exportCSV);
    $('#table-search').addEventListener('input',event=>{state.query=event.target.value;$('#global-search').value=state.query;renderTableSoon();});
    $('#global-search').addEventListener('input',event=>syncSearch(event.target.value));
    $('#category-filter').addEventListener('change',event=>{state.category=event.target.value;renderTable();});
    $('#block-filter').addEventListener('change',event=>{state.block=event.target.value;renderTable();});
    $('#state-filter').addEventListener('change',event=>{state.physicalState=event.target.value;renderTable();});
    $('#favorites-filter').addEventListener('click',()=>{state.favoritesOnly=!state.favoritesOnly;renderTable();});
    $('#reset-filters').addEventListener('click',()=>{state.query='';state.category='all';state.block='all';state.physicalState='all';state.favoritesOnly=false;$('#table-search').value='';$('#global-search').value='';$('#category-filter').value='all';$('#block-filter').value='all';$('#state-filter').value='all';renderTable();});
    $('#theme-toggle').addEventListener('click',()=>{const dark=document.documentElement.dataset.theme!=='light';document.documentElement.dataset.theme=dark?'light':'dark';document.querySelector('meta[name=theme-color]').content=dark?'#f7f6fb':'#0b0b10';writeJSON('elenetaria:theme',dark?'light':'dark');});
    $('#menu-toggle').addEventListener('click',()=>$('#sidebar').classList.toggle('mobile-open'));
    document.addEventListener('click',event=>{
      const go=event.target.closest('[data-go]');if(go){setView(go.dataset.go);return;}
      const elementButton=event.target.closest('[data-element]');
      if(elementButton){openElement(Number(elementButton.dataset.element),elementButton);return;}
      const close=event.target.closest('[data-close-card]');if(close){closeElement();return;}
      const compare=event.target.closest('[data-add-compare]');if(compare){addCompare(Number(compare.dataset.addCompare));return;}
      const remove=event.target.closest('[data-remove-compare]');if(remove){removeCompare(Number(remove.dataset.removeCompare));return;}
      const pick=event.target.closest('[data-compare-pick]');if(pick){addCompare(Number(pick.dataset.comparePick));$('#compare-search').value='';$('#compare-suggestions').hidden=true;return;}
      const copy=event.target.closest('[data-copy-element]');if(copy){copySummary(Number(copy.dataset.copyElement));return;}
      const option=event.target.closest('[data-quiz-option]');if(option){answerQuiz(Number(option.dataset.quizOption));return;}
    });
    $('#close-card').addEventListener('click',closeElement);
    $('#favorite-button').addEventListener('click',()=>{if(state.activeElement)toggleFavorite(state.activeElement.z);});
    $('#flip-trigger').addEventListener('click',()=>{state.flipped=true;flipCard.classList.add('is-flipped');});
    $('#flip-back-trigger').addEventListener('click',()=>{state.flipped=false;flipCard.classList.remove('is-flipped');});
    $$('.detail-tab').forEach(button=>button.addEventListener('click',()=>{if(state.activeElement)renderDetailTab(state.activeElement,button.dataset.detailTab);}));
    $('#previous-element').addEventListener('click',()=>{if(state.activeElement?.z>1)openElement(state.activeElement.z-1);});
    $('#next-element').addEventListener('click',()=>{if(state.activeElement?.z<118)openElement(state.activeElement.z+1);});
    $('#compare-search').addEventListener('input',event=>showCompareSuggestions(event.target.value));
    $('#compare-search').addEventListener('keydown',event=>{if(event.key==='Enter'){const first=$('[data-compare-pick]');if(first)first.click();}});
    $('#compound-element-a').addEventListener('change',()=>updateOxidationSelect('compound-element-a','compound-oxidation-a',1));
    $('#compound-element-b').addEventListener('change',()=>updateOxidationSelect('compound-element-b','compound-oxidation-b',-1));
    $('#build-compound').addEventListener('click',buildCompound);
    $$('.builder-examples [data-compound-example]').forEach(button=>button.addEventListener('click',()=>setCompoundExample(button.dataset.compoundExample)));
    
    $('#quiz-panel').addEventListener('click',event=>{if(event.target.closest('#start-quiz'))startQuiz();if(event.target.closest('#quiz-next'))nextQuiz();});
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
    const savedTheme=readJSON('elenetaria:theme','dark');
    document.documentElement.dataset.theme=savedTheme;
    renderLegend();renderTable();renderStarters();renderCompare();renderCompoundLab();renderQuiz();bindEvents();updateCounts();
    const route=location.hash.replace('#','');
    if(['overview','table','compare','lab','practice','guide'].includes(route))setView(route);
    else setView('table');
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
  init();
})();
