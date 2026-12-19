#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const fail = message => { console.error(`✗ ${message}`); process.exitCode = 1; failures++; };
const pass = message => console.log(`✓ ${message}`);
const walk = directory => fs.readdirSync(directory, { withFileTypes:true }).flatMap(item => {
  const target = path.join(directory, item.name);
  return item.isDirectory() ? walk(target) : [target];
});

const files = walk(ROOT).filter(file => !file.includes(`${path.sep}.git${path.sep}`));
const htmlFiles = files.filter(file => file.endsWith('.html'));

/* ---------- 1. Синтаксис ---------- */
const jsFiles = files.filter(file => file.endsWith('.js') || file.endsWith('.mjs'));
let syntaxOk = true;
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding:'utf8' });
  if (result.status !== 0) {
    syntaxOk = false;
    fail(`Синтаксическая ошибка: ${path.relative(ROOT, file)}\n${result.stderr}`);
  }
}
if (syntaxOk) pass(`Синтаксис проверен: ${jsFiles.length} JavaScript-файлов`);

/* ---------- 2. База элементов ---------- */
let DATA = null;
try {
  const context = { window:{} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/data/elements.js'), 'utf8'), context, { timeout:3000 });
  DATA = context.window.PERIODIC_DATA;
  const elements = DATA?.elements || [];
  if (elements.length !== 118) fail(`Ожидалось 118 элементов, найдено ${elements.length}`);
  else pass('База содержит ровно 118 элементов');
  const symbols = new Set(elements.map(item => item.symbol));
  if (symbols.size !== elements.length) fail('В базе обнаружены повторяющиеся химические символы');
  else pass('Химические символы уникальны');
  if (elements.some((item, index) => item.z !== index + 1)) fail('Атомные номера не идут подряд от 1 до 118');
  else pass('Атомные номера идут последовательно от 1 до 118');
  if (elements.some(item => !item.symbol || !item.ru || !Number.isFinite(Number(item.massValue)) || Number(item.massValue) <= 0)) {
    fail('В базе есть запись без символа, названия или корректной атомной массы');
  } else pass('Обязательные поля элементов заполнены');
} catch (error) {
  fail(`Не удалось прочитать базу элементов: ${error.message}`);
}

/* ---------- 3. Расширенные профили и источники ---------- */
let PROFILES = null;
let SOURCES = null;
try {
  const context = { window:{} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/data/sources.js'), 'utf8'), context, { timeout:3000 });
  SOURCES = context.window.ELENETARIA_SOURCES?.sources || {};
  const ids = Object.keys(SOURCES);
  const approved = ids.filter(id => SOURCES[id].approved);
  if (ids.length < 8) fail(`В реестре источников только ${ids.length} записей`);
  else if (approved.length < 7) fail('В реестре меньше семи утверждённых источников');
  else pass(`Реестр источников: ${ids.length} записей, ${approved.length} из утверждённого перечня`);
  for (const id of ids) {
    if (!SOURCES[id].title || !SOURCES[id].short) fail(`Источник ${id} без названия или сокращения`);
    if (SOURCES[id].approved && !SOURCES[id].url) fail(`Утверждённый источник ${id} без ссылки`);
  }
  for (const required of ['iupac-name','ciaaw-aw','nist-asd','nist-webbook','crc','ciaaw-iso','nubase']) {
    if (!SOURCES[required]) fail(`Нет обязательного источника: ${required}`);
  }
  pass('Обязательные источники IUPAC, CIAAW, NIST, CRC и NUBASE присутствуют');

  const profileContext = { window:{} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/data/element-profiles.js'), 'utf8'), profileContext, { timeout:3000 });
  PROFILES = profileContext.window.PERIODIC_PROFILES;
  const map = PROFILES.profiles;
  if (Object.keys(map).length !== 118) fail(`Профилей ${Object.keys(map).length}, ожидалось 118`);
  else pass('Расширенные профили заполнены для всех 118 элементов');

  const count = key => Object.values(map).filter(profile => profile[key] !== null && profile[key] !== undefined && profile[key] !== '' && !(Array.isArray(profile[key]) && !profile[key].length)).length;
  const expectations = {
    config: 118, isotopes: 118, etymology: 118, discovery: 118, uses: 118, biologicalRole: 118,
    crystal: 100, radiusAtomic: 95, radiusCovalent: 95, radiusVdw: 90,
    heatCapacity: 90, conductivity: 90
  };
  const shortages = Object.entries(expectations).filter(([key, minimum]) => count(key) < minimum);
  if (shortages.length) {
    for (const [key, minimum] of shortages) fail(`Поле ${key}: заполнено ${count(key)} из 118, ожидалось не меньше ${minimum}`);
  } else {
    pass('Расширенные поля заполнены: ' + Object.entries(expectations).map(([key, minimum]) => `${key} ≥ ${minimum}`).join(', '));
  }

  const fieldSources = PROFILES.fieldSources;
  const requiredFields = ['mass','config','crystal','radiusAtomic','radiusCovalent','radiusVdw','heatCapacity','conductivity','discovery','etymology','isotopes','halfLife','uses','biologicalRole','oxidation','electronegativity','ionizationEnergy','electronAffinity','melting','boiling','density','state'];
  const noSource = requiredFields.filter(field => !fieldSources[field] || !SOURCES[fieldSources[field]]);
  if (noSource.length) fail(`Поля без ссылки на источник: ${noSource.join(', ')}`);
  else pass(`Каждое из ${requiredFields.length} полей связано с источником`);

  const radioactive = Object.entries(map).filter(([, profile]) => profile.halfLife);
  if (radioactive.length < 25) fail(`Период полураспада указан только у ${radioactive.length} элементов`);
  else pass(`Период полураспада указан у ${radioactive.length} элементов с радиоактивными изотопами`);

  const badIsotopes = Object.entries(map).filter(([, profile]) => profile.isotopes.some(isotope => !/^\d{1,3}[A-Za-z]{0,2}$/.test(isotope.label)));
  if (badIsotopes.length) fail(`Некорректные обозначения изотопов: ${badIsotopes.map(([z]) => z).join(', ')}`);
  else pass('Обозначения изотопов корректны у всех элементов');

  const supplementary = requiredFields.filter(field => SOURCES[fieldSources[field]].approved === false);
  if (supplementary.length) pass(`Поля вне утверждённого перечня помечены отдельно: ${supplementary.join(', ')}`);
} catch (error) {
  fail(`Не удалось прочитать расширенные данные: ${error.message}`);
}

/* ---------- 4. Разбор формул, балансировка и расчёты ---------- */
try {
  const toolsSource = fs.readFileSync(path.join(ROOT, 'assets/js/tools.js'), 'utf8');
  const hook = 'if(document.readyState===\'loading\')';
  const injected = toolsSource.replace(hook, 'window.__testAPI = { parseFormula, parseReaction, formatFormula, buildIonic, weakAcidPH, empiricalFormula, stoichiometry, averageAtomicMass, convertUnit }; ' + hook);
  if (injected === toolsSource) throw new Error('Не найдена точка подключения тестового API');
  const toolContext = {
    window:{ PERIODIC_DATA:DATA },
    document:{ readyState:'loading', addEventListener(){} }
  };
  vm.runInNewContext(injected, toolContext, { timeout:4000 });
  const api = toolContext.window.__testAPI;
  const { parseFormula, parseReaction, formatFormula } = api;
  const SUPERSCRIPTS = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'−' };
  const plain = html => String(html)
    .replace(/<sup>([^<]*)<\/sup>/g, (match, value) => value.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, char => SUPERSCRIPTS[char]))
    .replace(/<sub>(\d+)<\/sub>/g, '$1')
    .replace(/<[^>]+>/g, '');

  const caoh2 = parseFormula('Ca(OH)2');
  if (caoh2.atomCount !== 5) fail('Парсер Ca(OH)2 вернул неверное число атомов');
  else pass('Парсер формул: вложенные круглые скобки');
  const alum = parseFormula('Al2(SO4)3');
  if (alum.atomCount !== 17 || alum.atoms.find(atom=>atom.symbol==='O')?.count !== 12) fail('Парсер Al2(SO4)3 вернул неверный состав');
  else pass('Парсер формул: групповые индексы');
  const hydrate = parseFormula('CuSO4·5H2O');
  const hydrateMap = Object.fromEntries(hydrate.atoms.map(atom=>[atom.symbol,atom.count]));
  if (hydrate.atomCount !== 21 || hydrateMap.H !== 10 || hydrateMap.O !== 9) fail('Парсер кристаллогидрата вернул неверный состав');
  else pass('Парсер формул: кристаллогидраты');
  const complex = parseFormula('K4[Fe(CN)6]');
  if (complex.atomCount !== 17 || complex.atoms.find(atom=>atom.symbol==='C')?.count !== 6) fail('Парсер вложенных квадратных скобок вернул неверный состав');
  else pass('Парсер формул: вложенные квадратные и круглые скобки');
  for (const invalid of ['Xx','H0O','2H2O','Ca(OH2']) {
    let rejected = false; try { parseFormula(invalid); } catch { rejected = true; }
    if (!rejected) fail(`Парсер принял некорректную формулу: ${invalid}`);
  }
  const ironOxide = parseReaction('Fe + O2 -> Fe2O3');
  const propane = parseReaction('C3H8 + O2 -> CO2 + H2O');
  if (ironOxide.coefficients.join(',') !== '4,3,2') fail('Балансировщик неверно сбалансировал Fe + O2 → Fe2O3');
  else pass('Балансировка: Fe + O2 → Fe2O3');
  if (propane.coefficients.join(',') !== '1,5,3,4') fail('Балансировщик неверно сбалансировал горение пропана');
  else pass('Балансировка: горение пропана');
  if (!formatFormula('CuSO4·5H2O').includes('hydrate-coefficient')) fail('Форматирование кристаллогидрата не отделяет множитель');
  else pass('Форматирование индексов и коэффициента кристаллогидрата');

  // 4.1 Ионные уравнения
  const ionic = api.buildIonic('AgNO3 + NaCl -> AgCl + NaNO3');
  if (plain(ionic.net).trim() !== 'Ag+ + Cl− → AgCl') fail(`Сокращённое ионное уравнение неверно: ${plain(ionic.net)}`);
  else pass('Ионные уравнения: Ag⁺ + Cl⁻ → AgCl');
  if (!plain(ionic.full).includes('NO3') || !plain(ionic.full).includes('Na')) fail('Полное ионное уравнение потеряло ионы-зрители');
  else pass('Ионные уравнения: полное уравнение сохраняет ионы-зрители');
  const neutral = api.buildIonic('NaCl + KNO3 -> NaNO3 + KCl');
  if (!neutral.noReaction || neutral.net !== '') fail('Реакция без осадка/газа/воды не распознана как отсутствие ионного обмена');
  else pass('Ионные уравнения: случай без реакции распознан');
  const acidBase = api.buildIonic('HCl + NaOH -> NaCl + H2O');
  if (plain(acidBase.net).trim() !== 'H+ + OH− → H2O') fail(`Нейтрализация разобрана неверно: ${plain(acidBase.net)}`);
  else pass('Ионные уравнения: нейтрализация H⁺ + OH⁻ → H₂O');

  // 4.2 pH слабой кислоты
  const weak = api.weakAcidPH(1.8e-5, 0.1);
  if (Math.abs(weak.pH - 2.874) > 0.02) fail(`pH уксусной кислоты ${weak.pH.toFixed(3)}, ожидалось ≈ 2.874`);
  else if (Math.abs(weak.alpha - 0.0133) > 0.002) fail(`Степень диссоциации ${weak.alpha.toFixed(4)}, ожидалось ≈ 0.0133`);
  else pass('pH слабой кислоты: 0,1 М CH₃COOH → pH 2,87');

  // 4.3 Эмпирическая формула
  const empirical = api.empiricalFormula('C 40; H 6,7; O 53,3');
  if (empirical.formula !== 'CH2O') fail(`Эмпирическая формула ${empirical.formula}, ожидалась CH2O`);
  else pass('Эмпирическая формула: C 40 % / H 6,7 % / O 53,3 % → CH₂O');
  const ironOxideEmpirical = api.empiricalFormula('Fe 69,9; O 30,1');
  if (ironOxideEmpirical.formula !== 'Fe2O3') fail(`Эмпирическая формула ${ironOxideEmpirical.formula}, ожидалась Fe2O3`);
  else pass('Эмпирическая формула: Fe 69,9 % / O 30,1 % → Fe₂O₃');

  // 4.4 Стехиометрия
  const stoich = api.stoichiometry('Fe2O3 + CO -> Fe + CO2', [{ value:160, unit:'g' }, { value:56, unit:'g' }], 'Fe', 90);
  if (stoich.limiting.formula !== 'CO') fail(`Ограничивающий реагент определён как ${stoich.limiting.formula}`);
  else if (Math.abs(stoich.theoreticalMass - 74.43) > 0.1) fail(`Теоретическая масса ${stoich.theoreticalMass.toFixed(2)} г`);
  else if (Math.abs(stoich.actualMass - 66.99) > 0.1) fail(`Масса с выходом ${stoich.actualMass.toFixed(2)} г`);
  else pass('Стехиометрия: ограничивающий реагент, теоретическая и практическая масса');

  // 4.5 Средняя атомная масса
  const average = api.averageAtomicMass('35 75,78; 37 24,22');
  if (Math.abs(average.average - 35.484) > 0.01) fail(`Средняя масса ${average.average.toFixed(3)} u, ожидалось 35.484`);
  else pass('Средняя атомная масса по изотопному составу: 35,484 u');

  // 4.6 Конвертер единиц
  if (Math.abs(api.convertUnit('temperature', 100, 'C', 'F') - 212) > 1e-9) fail('Конвертер: 100 °C ≠ 212 °F');
  else if (Math.abs(api.convertUnit('pressure', 1, 'atm', 'kPa') - 101.325) > 1e-6) fail('Конвертер: 1 атм ≠ 101,325 кПа');
  else if (Math.abs(api.convertUnit('mass', 1, 'kg', 'g') - 1000) > 1e-9) fail('Конвертер: 1 кг ≠ 1000 г');
  else pass('Конвертер единиц: температура, давление, масса');
} catch (error) {
  fail(`Проверка расчётных модулей: ${error.message}`);
}

/* ---------- 5. SVG-модель атома ---------- */
const featureHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const mainApp = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
const toolSource = fs.readFileSync(path.join(ROOT, 'assets/js/tools.js'), 'utf8');
try {
  const instrumented = mainApp.replace(/\s+init\(\);\s+\}\)\(\);\s*$/, '\n  window.__testAPI = { drawAtomSVG, atomicModel, electronShells };\n})();');
  if (instrumented === mainApp) throw new Error('Не найдена точка подключения тестового API app.js');
  const appContext = {
    window:{ PERIODIC_DATA:DATA, PERIODIC_PROFILES:PROFILES, ELENETARIA_SOURCES:{ sources:SOURCES } },
    document:{ querySelector(){ return null; }, querySelectorAll(){ return []; }, body:{}, addEventListener(){} },
    localStorage:{ getItem(){ return null; }, setItem(){} },
    console, setTimeout, clearTimeout, history:{}, location:{ hash:'', search:'' }, URLSearchParams
  };
  vm.runInNewContext(instrumented, appContext, { timeout:5000 });
  const atomApi = appContext.window.__testAPI;
  for (const element of DATA.elements) {
    const svg = atomApi.drawAtomSVG(element, `test-${element.z}`);
    if (!svg.startsWith('<svg') || !svg.endsWith('</svg>') || svg.includes('NaN')) throw new Error(`Некорректная SVG-модель для ${element.symbol}`);
    const electronCount = (svg.match(/class="atom-electron"/g) || []).length;
    if (electronCount !== element.z) throw new Error(`${element.symbol}: ожидалось ${element.z} электронов, получено ${electronCount}`);
  }
  pass('SVG-модель строится для всех 118 элементов; число электронов совпадает с Z');
} catch (error) { fail(`Проверка SVG-модели атома: ${error.message}`); }

/* ---------- 6. Вкладки и доступность карточки ---------- */
if (!featureHtml.includes('role="tabpanel"') || !featureHtml.includes('role="tablist"')) fail('В карточке элемента нет связки tablist/tabpanel');
else pass('Доступность: вкладки карточки связаны с tabpanel');
for (const id of ['detail-tab-overview','detail-tab-atom','detail-tab-properties','detail-tab-chemistry','detail-tab-isotopes','detail-tab-history']) {
  if (!featureHtml.includes(`id="${id}"`)) fail(`Нет вкладки ${id}`);
}
for (const label of ['id="table-search"','id="compare-search"','id="global-search"']) {
  const pattern = new RegExp(`<input[^>]*${label}[^>]*aria-label=`);
  if (!pattern.test(featureHtml)) fail(`У поля ${label} нет доступного имени`);
}
pass('Доступность: у всех поисковых полей есть aria-label');
for (const id of ['guide-ions','guide-bonds','guide-stoich']) {
  if (!featureHtml.includes(`id="${id}"`) || !featureHtml.includes(`href="#${id}"`)) fail(`Учебный раздел ${id} не связан с содержанием`);
}
pass('Разделы справочника связаны с навигацией');

/* ---------- 7. HTML: id, язык, ресурсы ---------- */
let htmlOk = true;
for (const file of htmlFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const ids = [...source.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicates.length) {
    htmlOk = false;
    fail(`${path.relative(ROOT,file)}: повторяющиеся id: ${[...new Set(duplicates)].join(', ')}`);
  }
  if (!/<html\b[^>]*\blang\s*=\s*["']ru["']/i.test(source)) {
    htmlOk = false;
    fail(`${path.relative(ROOT,file)}: отсутствует lang="ru"`);
  }
  if (!source.includes('assets/js/site-protection.js')) {
    htmlOk = false;
    fail(`${path.relative(ROOT,file)}: скрипт ограничения выделения не подключён`);
  }
  if (!source.includes('data-theme-family') && !source.includes('theme-mode')) {
    htmlOk = false;
    fail(`${path.relative(ROOT,file)}: тема не применяется до первой отрисовки`);
  }
  for (const match of source.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const value = match[1].trim();
    if (!value || /^(?:https?:|mailto:|tel:|data:|javascript:|#|\/\/)/i.test(value)) continue;
    const relative = decodeURIComponent(value.split(/[?#]/)[0]);
    if (!relative) continue;
    if (!fs.existsSync(path.resolve(path.dirname(file), relative))) {
      htmlOk = false;
      fail(`${path.relative(ROOT,file)}: локальный ресурс не найден: ${value}`);
    }
  }
}
if (htmlOk) pass(`HTML-проверки пройдены: ${htmlFiles.length} страниц, повторов id и битых локальных ссылок нет`);

/* ---------- 8. Один слой оформления ---------- */
const THEME_SHEETS = ['assets/css/style.css', 'assets/css/theme.css'];
let layersOk = true;
for (const file of htmlFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const linked = [...source.matchAll(/<link[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["']/gi)].map(match => match[1]);
  if (linked.join(' ') !== THEME_SHEETS.join(' ')) {
    layersOk = false;
    fail(`${path.relative(ROOT, file)}: ожидались только style.css и theme.css в этом порядке, найдено: ${linked.join(', ') || 'ничего'}`);
  }
  if (/assets\/css\/(?:glass|polish|public|fluent)\.css/.test(source)) {
    layersOk = false;
    fail(`${path.relative(ROOT, file)}: ссылка на посторонний слой оформления`);
  }
}
for (const removed of ['glass.css','polish.css','public.css','fluent.css']) {
  if (fs.existsSync(path.join(ROOT, 'assets/css', removed))) {
    layersOk = false;
    fail(`Лишний слой оформления остался в проекте: assets/css/${removed}`);
  }
}
if (!fs.existsSync(path.join(ROOT, 'assets/css/style.css'))) fail('Отсутствует style.css со структурой и раскладкой');
if (!layersOk) process.exitCode = 1;
else pass('Оформление: структура в style.css, тема одним слоем theme.css на всех страницах');

/* ---------- 9. Жёстко заданные цвета ---------- */
const styleCss = fs.readFileSync(path.join(ROOT, 'assets/css/style.css'), 'utf8');
const themeCss = fs.readFileSync(path.join(ROOT, 'assets/css/theme.css'), 'utf8');
const literalColors = styleCss.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) || [];
if (literalColors.length) fail(`В style.css осталось ${literalColors.length} литеральных цветов — тема должна задавать их токенами`);
else pass('В style.css нет литеральных цветов: вся окраска идёт через токены');

const themeBlocks = [...themeCss.matchAll(/(:root(?:\[[^\]]+\])+)\s*\{([\s\S]*?)\n\}/g)];
const outsideTokens = (() => {
  let rest = themeCss;
  for (const block of themeBlocks) rest = rest.replace(block[0], '');
  return rest.match(/#[0-9a-fA-F]{3,8}\b(?!\s*;)/g) || [];
})();
const tokenBlocks = themeBlocks.map(block => block[2]).join('\n');
const forbiddenBackgrounds = [...tokenBlocks.matchAll(/--bg-[a-z-]+:\s*(#FFF|#FFFFFF|#000|#000000)\b/gi)];
if (forbiddenBackgrounds.length) fail('В токенах фона использованы чистые #FFF или #000');
else pass('Токены фона не используют чистые #FFFFFF и #000000');
if (outsideTokens.length) fail(`Цвета вне блоков токенов в theme.css: ${outsideTokens.slice(0,5).join(', ')}`);
else pass('theme.css задаёт цвета только в блоках токенов');

/* ---------- 10. Десять вариантов темы ---------- */
const FAMILIES = ['wolfram','uranium','gold','silver','copper'];
const MODES = ['light','dark'];
const REQUIRED = ['bg-canvas','bg-surface','bg-elevated','bg-hover','bg-active','border-subtle','border-strong','specular-top','text-primary','text-secondary','text-disabled','status-success','status-warning','status-danger'];
const palette = {};
let themesOk = true;
for (const family of FAMILIES) {
  for (const mode of MODES) {
    const selector = `:root[data-theme-family="${family}"][data-theme="${mode}"]`;
    const block = themeBlocks.find(item => item[1] === selector);
    if (!block) { themesOk = false; fail(`Нет блока токенов ${family}/${mode}`); continue; }
    const vars = Object.fromEntries([...block[2].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(match => [match[1], match[2].trim()]));
    const missing = REQUIRED.filter(key => !vars[`--${key}`]);
    if (missing.length) { themesOk = false; fail(`${family}/${mode}: нет токенов ${missing.join(', ')}`); }
    const accent = Object.keys(vars).find(key => key.startsWith('--accent-') && !key.endsWith('-hover') && !key.endsWith('-active'));
    const secondary = Object.keys(vars).find(key => key.startsWith('--accent-') && key !== accent && !key.endsWith('-hover') && !key.endsWith('-active'));
    if (!accent || !secondary) { themesOk = false; fail(`${family}/${mode}: не найдены главный и системный акценты`); }
    palette[`${family}/${mode}`] = vars;
  }
}
if (themesOk) pass(`Темы: 10 вариантов (${FAMILIES.length} семейства × ${MODES.length} режима), у каждого полный набор токенов`);

// геометрия и кинематика
const radiusValues = [...themeCss.matchAll(/--radius-[a-z]+:\s*(\d+)px/g)].map(match => Number(match[1]));
if (Math.max(...radiusValues) > 8) fail(`Радиус больше 8px: ${Math.max(...radiusValues)}px`);
else pass(`Геометрия: максимальный радиус ${Math.max(...radiusValues)}px, не больше 8px`);
const bezier = [...themeCss.matchAll(/cubic-bezier\(([^)]+)\)/g)].map(match => match[1].replace(/\s/g, ''));
const wrongBezier = bezier.filter(value => value !== '0.2,0,0,1');
if (wrongBezier.length) fail(`Кинематика: посторонние кривые ${[...new Set(wrongBezier)].join(' | ')}`);
else pass('Кинематика: единственная кривая cubic-bezier(0.2, 0, 0, 1)');

/* ---------- 11. Контраст по §9 ---------- */
const hexToRgb = hex => {
  let value = hex.replace('#','');
  if (value.length === 3) value = value.split('').map(char => char + char).join('');
  return [0,2,4].map(index => parseInt(value.slice(index, index + 2), 16));
};
const channel = value => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = rgb => 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
const contrast = (a, b) => { const [x, y] = [luminance(hexToRgb(a)), luminance(hexToRgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const blend = (a, b, share) => '#' + hexToRgb(a).map((value, index) => Math.round(value * share + hexToRgb(b)[index] * (1 - share)).toString(16).padStart(2, '0')).join('');
function resolve(vars, name, depth = 0) {
  if (depth > 12) return null;
  const raw = vars[name];
  if (!raw) return null;
  const value = raw.trim();
  if (value.startsWith('var(')) return resolve(vars, value.slice(4, -1).split(',')[0].trim(), depth + 1);
  if (value.startsWith('color-mix(')) {
    const inner = value.slice('color-mix('.length, -1);
    const parts = inner.replace(/^in srgb,\s*/, '').split(',');
    const parse = part => {
      const tokens = part.trim().split(/\s+/);
      const name = tokens[0];
      let share = 1;
      let color = name.startsWith('var(') ? resolve(vars, name.slice(4, -1).split(',')[0].trim(), depth + 1) : name;
      const percent = tokens.find(token => token.endsWith('%'));
      if (percent) share = Number(percent.replace('%','')) / 100;
      return { color, share };
    };
    const first = parse(parts[0]);
    const second = parts[1] ? parse(parts[1]) : null;
    if (!first.color || !second || !second.color) return null;
    if (second.share === 1 && !parts[1].includes('%')) second.share = 1 - first.share;
    return blend(first.color, second.color, first.share);
  }
  return value;
}
if (themesOk) {
  const report = [];
  const problems = [];
  for (const [key, vars] of Object.entries(palette)) {
    const surface = resolve(vars, '--bg-surface');
    const canvas = resolve(vars, '--bg-canvas');
    const text = resolve(vars, '--text-primary');
    const secondary = resolve(vars, '--text-secondary');
    if (!surface || !text) { problems.push(`${key}: не удалось прочитать поверхность или основной текст`); continue; }
    const primaryRatio = contrast(text, surface);
    const secondaryRatio = contrast(secondary, surface);
    const canvasRatio = contrast(text, canvas);
    if (primaryRatio < 7) problems.push(`${key}: основной текст к поверхности ${primaryRatio.toFixed(2)} < 7`);
    if (secondaryRatio < 4.5) problems.push(`${key}: вторичный текст ${secondaryRatio.toFixed(2)} < 4.5`);
    if (canvasRatio < 7) problems.push(`${key}: основной текст к фону ${canvasRatio.toFixed(2)} < 7`);
    report.push(`${key}: ${primaryRatio.toFixed(1)} / ${secondaryRatio.toFixed(1)}`);
  }
  if (problems.length) problems.forEach(fail);
  else pass(`Контраст §9: основной текст ≥ 7:1, вторичный ≥ 4.5:1 во всех 10 темах (${report.join('; ')})`);
}

/* ---------- 12. Справочные таблицы и локализация ---------- */
try {
  const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
  const references = fs.readFileSync(path.join(ROOT, 'assets/data/reference-tables.js'), 'utf8');
  const locale = fs.readFileSync(path.join(ROOT, 'assets/js/i18n.js'), 'utf8');
  const plan = fs.readFileSync(path.join(ROOT, 'docs/MICHANES-ENGINE-PLAN.md'), 'utf8');
  const requiredIds = [
    'solubility-table','acids-table','bases-table','en-table',
    'potentials-table','indicators-table','isotopes-table'
  ];
  let tablesOk = true;
  for (const id of requiredIds) {
    if (!index.includes('id="' + id + '"')) {
      tablesOk = false;
      fail('В index.html отсутствует контейнер справочной таблицы: ' + id);
    }
  }
  if (!references.includes('standardPotentials: standardPotentials') || !references.includes('indicators: indicators')) {
    tablesOk = false;
    fail('В reference-tables.js отсутствуют данные электродных потенциалов или индикаторов');
  }
  if (!app.includes('refs.standardPotentials') || !app.includes('refs.indicators') || !app.includes('isotope-summary-table')) {
    tablesOk = false;
    fail('app.js не содержит отрисовку всех новых справочных таблиц');
  }
  if (tablesOk) pass('Справочные таблицы: все семь контейнеров, наборы данных и механизмы отображения найдены');

  if (!index.includes('id="language-toggle"') || !index.includes('assets/js/i18n.js') ||
      !locale.includes('elenetaria:language') || !locale.includes('Switch to Russian')) {
    fail('Переключатель русской и английской локализации не подключён полностью');
  } else {
    pass('Локализация: переключатель языка и сценарий локализации подключены');
  }

  const planned = ['βάρος','σειρά','μερίδια','συγκέντρωση','στοιχειομετρία','αέρια','διάλυμα','διάλυση','ανάμειξη','ρυθμιστικά'];
  const missing = planned.filter(value => !plan.includes(value));
  if (missing.length) fail('В плане Μηχανές отсутствуют подразделы: ' + missing.join(', '));
  else pass('План Μηχανές: все десять расчётных направлений перечислены');
} catch (error) {
  fail('Проверка новых разделов: ' + error.message);
}

/* ---------- 12. APP_SHELL ---------- */
try {
  const swSource = fs.readFileSync(path.join(ROOT, 'service-worker.js'), 'utf8');
  const shellMatch = swSource.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  if (!shellMatch) throw new Error('в service-worker.js не найден список APP_SHELL');
  const shell = [...shellMatch[1].matchAll(/'([^']+)'/g)].map(match => match[1]);
  let shellOk = true;
  for (const entry of shell) {
    const clean = entry.replace(/^\.\//, '');
    if (!clean || clean === '.') continue;
    if (!fs.existsSync(path.join(ROOT, clean))) {
      shellOk = false;
      fail(`APP_SHELL: файла нет в проекте — ${entry}`);
    }
  }
  const normalize = value => `./${value.split(/[?#]/)[0].replace(/^\.\//, '')}`;
  const cached = new Set(shell.map(normalize));
  for (const file of htmlFiles) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
      const value = match[1].trim();
      if (!value || /^(?:https?:|mailto:|tel:|data:|javascript:|#|\/\/)/i.test(value)) continue;
      const target = value.split(/[?#]/)[0];
      if (!/\.(?:css|js|webmanifest)$/i.test(target)) continue;
      if (!cached.has(normalize(target))) {
        shellOk = false;
        fail(`APP_SHELL: нет ${normalize(target)}, файл подключается на ${path.relative(ROOT, file)}`);
      }
    }
  }
  if (shellOk) pass(`APP_SHELL: ${shell.length} записей, все файлы существуют и покрывают подключаемые CSS/JS`);
} catch (error) {
  fail(`Проверка APP_SHELL: ${error.message}`);
}

/* ---------- 13. Манифесты ---------- */
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons || []) {
    if (!fs.existsSync(path.join(ROOT, icon.src))) fail(`PWA-иконка отсутствует: ${icon.src}`);
  }
  if (!manifest.name || !manifest.start_url || !manifest.scope) fail('В манифесте не заполнены обязательные поля');
  else pass('PWA-манифест корректен, ссылки на иконки существуют');
  let manifestOk = true;
  for (const family of FAMILIES) {
    for (const mode of MODES) {
      const file = `theme-${family}-${mode}.webmanifest`;
      const target = path.join(ROOT, file);
      if (!fs.existsSync(target)) { manifestOk = false; fail(`Нет манифеста темы: ${file}`); continue; }
      const data = JSON.parse(fs.readFileSync(target, 'utf8'));
      const expected = palette[`${family}/${mode}`]?.['--bg-canvas'];
      if (!data.theme_color || !data.background_color) { manifestOk = false; fail(`${file}: не заданы theme_color и background_color`); }
      else if (expected && data.theme_color.toLowerCase() !== expected.toLowerCase()) {
        manifestOk = false;
        fail(`${file}: theme_color ${data.theme_color} не совпадает с фоном темы ${expected}`);
      }
    }
  }
  if (manifestOk) pass('Манифесты: у каждой из 10 тем свой theme_color и background_color из §8');
} catch (error) { fail(`Ошибка manifest.webmanifest: ${error.message}`); }

/* ---------- 14. SEO и служебные страницы ---------- */
const css = themeCss;
if (!featureHtml.includes('name="description"') || !featureHtml.includes('property="og:title"') || !featureHtml.includes('application/ld+json')) fail('Не найдены базовые SEO/Open Graph/JSON-LD метаданные');
else pass('SEO: description, Open Graph и JSON-LD присутствуют');
if (!css.includes('prefers-reduced-motion') || !featureHtml.includes('class="skip-link"')) fail('Не найдены базовые элементы доступности');
else pass('Доступность: skip-link и prefers-reduced-motion присутствуют');
if (!fs.existsSync(path.join(ROOT, 'privacy.html')) || !fs.existsSync(path.join(ROOT, 'terms.html')) || !fs.existsSync(path.join(ROOT, 'contact.html'))) fail('Не найдены публичные служебные страницы');
else pass('Публичные страницы политики, условий и обратной связи присутствуют');
const notFound = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
if (!notFound.includes('noindex')) fail('404 не закрыта от индексации');
else pass('404 закрыта от индексации и показывает тему');

if (failures) {
  console.error(`\nПроверка завершилась с ошибками: ${failures}.`);
} else {
  console.log('\nПроверка проекта завершена без обнаруженных ошибок.');
}
