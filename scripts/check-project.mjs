#!/usr/bin/env node
/**
 * Dependency-free integrity checks for Elenetaria.
 * Run from any directory: node scripts/check-project.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fail = message => { console.error(`✗ ${message}`); process.exitCode = 1; };
const pass = message => console.log(`✓ ${message}`);
const walk = directory => fs.readdirSync(directory, { withFileTypes:true }).flatMap(item => {
  const target = path.join(directory, item.name);
  return item.isDirectory() ? walk(target) : [target];
});

const files = walk(ROOT).filter(file => !file.includes(`${path.sep}.git${path.sep}`));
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

try {
  const context = { window:{} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/data/elements.js'), 'utf8'), context, { timeout:3000 });
  const elements = context.window.PERIODIC_DATA?.elements || [];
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

  // Instrument the closure in memory only; the production bundle exposes no test API.
  const toolsSource = fs.readFileSync(path.join(ROOT, 'assets/js/tools.js'), 'utf8');
  const hook = 'if(document.readyState===\'loading\')';
  const injected = toolsSource.replace(hook, 'window.__testAPI = { parseFormula, parseReaction, formatFormula }; ' + hook);
  if (injected === toolsSource) throw new Error('Не найдена точка подключения тестового API');
  const toolContext = {
    window:{ PERIODIC_DATA:context.window.PERIODIC_DATA },
    document:{ readyState:'loading', addEventListener(){} }
  };
  vm.runInNewContext(injected, toolContext, { timeout:3000 });
  const { parseFormula, parseReaction, formatFormula } = toolContext.window.__testAPI;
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
} catch (error) {
  fail(`Не удалось прочитать базу элементов: ${error.message}`);
}

const featureHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const mainApp = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
const toolSource = fs.readFileSync(path.join(ROOT, 'assets/js/tools.js'), 'utf8');
const themeCss = fs.readFileSync(path.join(ROOT, 'assets/css/fluent.css'), 'utf8');
const protectionPath = path.join(ROOT, 'assets/js/site-protection.js');
if (!fs.existsSync(protectionPath)) fail('Отсутствует скрипт ограничения выделения/копирования');
else pass('Скрипт ограничения выделения/копирования присутствует');
if (!featureHtml.includes('assets/js/site-protection.js') || !themeCss.includes('user-select: none')) fail('Глобальная блокировка выделения текста не подключена');
else pass('Глобальное ограничение обычного выделения текста подключено');
if (mainApp.includes('data-copy-element') || mainApp.includes('navigator.clipboard') || toolSource.includes('data-copy-equation') || featureHtml.includes('id="export-csv"') || mainApp.includes('function exportCSV')) fail('В интерфейсе остались встроенные действия копирования/экспорта текста');
else pass('Встроенные кнопки копирования и экспорта текста удалены');
if (!mainApp.includes("drawAtomSVG(element, `card-atom-${element.z}`)")) fail('Обратная сторона карточки не использует общую SVG-модель атома');
else pass('Обратная сторона карточки использует единый SVG-слой атома');
// Render the atom SVG for every catalogue entry without opening a browser.
try {
  const instrumented = mainApp.replace(/\s+init\(\);\s+\}\)\(\);\s*$/, '\n  window.__testAPI = { drawAtomSVG, atomicModel, electronShells };\n})();');
  if (instrumented === mainApp) throw new Error('Не найдена точка подключения тестового API app.js');
  const freshDataContext = { window:{} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/data/elements.js'), 'utf8'), freshDataContext, { timeout:3000 });
  const testElements = freshDataContext.window.PERIODIC_DATA.elements;
  const appContext = {
    window:{ PERIODIC_DATA:freshDataContext.window.PERIODIC_DATA },
    document:{ querySelector(){ return null; }, querySelectorAll(){ return []; }, body:{} },
    localStorage:{ getItem(){ return null; }, setItem(){} },
    console, setTimeout, clearTimeout, history:{}, location:{ hash:'' }
  };
  vm.runInNewContext(instrumented, appContext, { timeout:5000 });
  const atomApi = appContext.window.__testAPI;
  for (const element of testElements) {
    const svg = atomApi.drawAtomSVG(element, `test-${element.z}`);
    if (!svg.startsWith('<svg') || !svg.endsWith('</svg>') || svg.includes('NaN')) throw new Error(`Некорректная SVG-модель для ${element.symbol}`);
    const electronCount = (svg.match(/class=\"atom-electron\"/g) || []).length;
    if (electronCount !== element.z) throw new Error(`${element.symbol}: ожидалось ${element.z} электронов, получено ${electronCount}`);
  }
  pass('SVG-модель строится для всех 118 элементов; число электронов совпадает с Z');
} catch (error) { fail(`Проверка SVG-модели атома: ${error.message}`); }
for (const id of ['guide-ions','guide-bonds','guide-stoich']) {
  if (!featureHtml.includes(`id="${id}"`) || !featureHtml.includes(`href="#${id}"`)) fail(`Учебный раздел ${id} не связан с содержанием`);
}
pass('Новые разделы справочника связаны с навигацией');

const htmlFiles = files.filter(file => file.endsWith('.html'));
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

// Один визуальный слой: style.css (структура) и fluent.css (тема) на всех страницах.
const THEME_SHEETS = ['assets/css/style.css', 'assets/css/fluent.css'];
let layersOk = true;
for (const file of htmlFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const linked = [...source.matchAll(/<link[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["']/gi)].map(match => match[1]);
  if (linked.join(' ') !== THEME_SHEETS.join(' ')) {
    layersOk = false;
    fail(`${path.relative(ROOT, file)}: ожидались только style.css и fluent.css в этом порядке, найдено: ${linked.join(', ') || 'ничего'}`);
  }
  if (/assets\/css\/(?:glass|polish|public)\.css/.test(source)) {
    layersOk = false;
    fail(`${path.relative(ROOT, file)}: ссылка на удалённый слой оформления`);
  }
}
for (const removed of ['glass.css', 'polish.css', 'public.css']) {
  if (fs.existsSync(path.join(ROOT, 'assets/css', removed))) {
    layersOk = false;
    fail(`Лишний слой оформления остался в проекте: assets/css/${removed}`);
  }
}
if (!fs.existsSync(path.join(ROOT, 'assets/css/style.css'))) fail('Отсутствует style.css со структурой и раскладкой');
if (!layersOk) process.exitCode = 1;
else pass('Оформление: один визуальный слой — style.css и fluent.css на всех страницах');

// APP_SHELL должен совпадать с файлами, которые реально подключают страницы.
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


try {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons || []) {
    if (!fs.existsSync(path.join(ROOT, icon.src))) fail(`PWA-иконка отсутствует: ${icon.src}`);
  }
  if (!manifest.name || !manifest.start_url || !manifest.scope) fail('В манифесте не заполнены обязательные поля');
  else pass('PWA-манифест корректен, ссылки на иконки существуют');
} catch (error) { fail(`Ошибка manifest.webmanifest: ${error.message}`); }

const mainHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'assets/css/fluent.css'), 'utf8');
if (!mainHtml.includes('name="description"') || !mainHtml.includes('property="og:title"') || !mainHtml.includes('application/ld+json')) fail('Не найдены базовые SEO/Open Graph/JSON-LD метаданные');
else pass('SEO: description, Open Graph и JSON-LD присутствуют');
if (!css.includes('prefers-reduced-motion') || !mainHtml.includes('class="skip-link"')) fail('Не найдены базовые элементы доступности');
else pass('Доступность: skip-link и prefers-reduced-motion присутствуют');
if (!fs.existsSync(path.join(ROOT, 'privacy.html')) || !fs.existsSync(path.join(ROOT, 'terms.html')) || !fs.existsSync(path.join(ROOT, 'contact.html'))) fail('Не найдены публичные служебные страницы');
else pass('Публичные страницы политики, условий и обратной связи присутствуют');

if (process.exitCode) {
  console.error('\nПроверка завершилась с ошибками.');
} else {
  console.log('\nПроверка проекта завершена без обнаруженных ошибок.');
}
