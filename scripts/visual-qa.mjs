#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const value = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : fallback;
};
const BASE = value('--base', 'http://127.0.0.1:8801').replace(/\/$/, '');
const OUT = path.resolve(value('--out', 'qa'));
const PORT = Number(value('--port', 9333));
const FAMILIES = ['wolfram', 'uranium', 'gold', 'silver', 'copper'];
const MODES = ['light', 'dark'];
const SIZES = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844, mobile: true }
];

fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitForDevtools(tries = 60) {
  for (let index = 0; index < tries; index++) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) return;
    } catch { /* браузер ещё не поднялся */ }
    await sleep(250);
  }
  throw new Error('headless Chrome не открыл порт отладки');
}

class Session {
  constructor(url) { this.url = url; this.id = 0; this.pending = new Map(); this.events = []; }
  async connect() {
    const response = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(this.url)}`, { method:'PUT' });
    const target = await response.json();
    this.ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once:true });
      this.ws.addEventListener('error', reject, { once:true });
    });
    this.ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        message.error ? reject(new Error(message.error.message)) : resolve(message.result);
      } else if (message.method) {
        this.events.push(message);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error(`таймаут ${method}`)); }
      }, 20000);
    });
  }
  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise:true, returnByValue:true });
    return result.result?.value;
  }
  async screenshot(file) {
    const { data } = await this.send('Page.captureScreenshot', { format:'png', captureBeyondViewport:false });
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
  }
  close() { try { this.ws.close(); } catch { /* уже закрыт */ } }
}

function consoleProblems(events) {
  const problems = [];
  for (const event of events) {
    if (event.method === 'Runtime.exceptionThrown') {
      const details = event.params.exceptionDetails;
      problems.push(`исключение: ${details.exception?.description || details.text} (${path.basename(details.url || '')}:${details.lineNumber})`);
    }
    if (event.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(event.params.type)) {
      problems.push(`console.${event.params.type}: ${event.params.args.map(arg => arg.value ?? arg.description).join(' ')}`);
    }
    if (event.method === 'Log.entryAdded' && ['error'].includes(event.params.entry.level)) {
      problems.push(`log: ${event.params.entry.text}`);
    }
  }
  return problems;
}

const chrome = spawn('google-chrome', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-prefers-reduced-motion',
  `--remote-debugging-port=${PORT}`, 'about:blank'
], { stdio:'ignore' });

const report = { started:new Date().toISOString(), base:BASE, screenshots:[], problems:[], checks:[] };

try {
  await waitForDevtools();
  const session = new Session('about:blank');
  await session.connect();
  await session.send('Page.enable');
  await session.send('Runtime.enable');
  await session.send('Log.enable');

  for (const size of SIZES) {
    for (const family of FAMILIES) {
      for (const mode of MODES) {
        session.events.length = 0;
        await session.send('Emulation.setDeviceMetricsOverride', {
          width:size.width, height:size.height, deviceScaleFactor:1, mobile:Boolean(size.mobile)
        });
        const url = `${BASE}/index.html?theme-family=${family}&theme=${mode}`;
        await session.send('Page.navigate', { url });
        await sleep(1400);
        // Проход по всем разделам: каждый рендерится своим кодом.
        await session.evaluate(`(async () => {
          const views = ['overview','table','compare','lab','tools','practice','guide','references'];
          for (const view of views) {
            document.querySelector('[data-view="' + view + '"]')?.click();
            await new Promise(r => setTimeout(r, 120));
          }
          document.querySelector('[data-view="table"]')?.click();
          await new Promise(r => setTimeout(r, 150));
          return document.querySelectorAll('.element-cell').length;
        })()`);
        const cells = await session.evaluate('document.querySelectorAll(".periodic-board .element-cell, .series-row .element-cell").length');
        if (cells !== 118) report.problems.push(`${family}/${mode} ${size.name}: отрисовано ${cells} ячеек вместо 118`);
        const referenceCounts = await session.evaluate(`(async () => {
          document.querySelector('[data-view="references"]')?.click();
          await new Promise(r => setTimeout(r, 220));
          return ['solubility-table','acids-table','bases-table','en-table','potentials-table','indicators-table','isotopes-table']
            .map(id => [id, document.querySelectorAll('#' + id + ' tbody tr').length]);
        })()`);
        for (const [id, count] of referenceCounts || []) {
          if (!count) report.problems.push(family + '/' + mode + ' ' + size.name + ': table ' + id + ' is not rendered');
        }
        await session.evaluate(`document.querySelector('[data-view="table"]')?.click()`);
        await sleep(180);
        // Карточка элемента и все вкладки.
        await session.evaluate(`(async () => {
          const cell = document.querySelector('.element-cell[data-element="92"]');
          cell?.click();
          await new Promise(r => setTimeout(r, 400));
          for (const tab of ['atom','properties','chemistry','isotopes','history','overview']) {
            document.querySelector('[data-detail-tab="' + tab + '"]')?.click();
            await new Promise(r => setTimeout(r, 120));
          }
          document.querySelector('#close-card')?.click();
          await new Promise(r => setTimeout(r, 250));
          return true;
        })()`);
        const theme = await session.evaluate('document.documentElement.dataset.themeFamily + "/" + document.documentElement.dataset.theme');
        if (theme !== `${family}/${mode}`) report.problems.push(`${size.name}: тема ${family}/${mode} не применилась, в DOM ${theme}`);
        const color = await session.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--bg-canvas").trim()');
        const meta = await session.evaluate('document.querySelector("meta[name=theme-color]").content');
        if (meta.toLowerCase() !== color.toLowerCase()) report.problems.push(`${family}/${mode}: meta theme-color ${meta} ≠ ${color}`);
        const file = path.join(OUT, `${size.name}-${family}-${mode}.png`);
        await session.screenshot(file);
        report.screenshots.push({ theme:`${family}/${mode}`, size:size.name, file:path.relative(process.cwd(), file), consoleColor:color });
        const problems = consoleProblems(session.events);
        if (problems.length) report.problems.push(...problems.map(problem => `${family}/${mode} ${size.name}: ${problem}`));
      }
    }
  }
  // Отдельный проход по публичным страницам: они тоже используют тему.
  for (const page of ['about.html','sources.html','accessibility.html','privacy.html','terms.html','contact.html','404.html']) {
    session.events.length = 0;
    await session.send('Emulation.setDeviceMetricsOverride', { width:1440, height:900, deviceScaleFactor:1, mobile:false });
    await session.send('Page.navigate', { url:`${BASE}/${page}?theme-family=copper&theme=light` });
    await sleep(900);
    const problems = consoleProblems(session.events);
    if (problems.length) report.problems.push(...problems.map(problem => `${page}: ${problem}`));
    if (page === 'sources.html') await session.screenshot(path.join(OUT, 'page-sources.png'));
  }
  report.checks.push({ name:'views', ok:true });
  session.close();
} catch (error) {
  report.problems.push(`сбой проверки: ${error.message}`);
} finally {
  chrome.kill('SIGKILL');
}

fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`Скриншотов: ${report.screenshots.length}`);
if (report.problems.length) {
  console.log(`Проблемы (${report.problems.length}):`);
  for (const problem of report.problems) console.log(`✗ ${problem}`);
  process.exitCode = 1;
} else {
  console.log('Ошибок консоли нет ни в одной из 10 тем на 1440 и 390 px.');
}
