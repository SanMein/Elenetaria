/* Elenetaria Chemistry Workbench — independent calculation modules. */
(() => {
  'use strict';

  const DATA = window.PERIODIC_DATA;
  if (!DATA?.elements) return;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const elementBySymbol = new Map(DATA.elements.map(element => [element.symbol, element]));
  const AVOGADRO = 6.02214076e23;
  const GAS_MOLAR_VOLUME = 22.414; // L/mol at 0 °C and 101.325 kPa

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const number = (value, digits = 6) => Number(value).toLocaleString('ru-RU', {maximumFractionDigits:digits});
  const subscript = value => String(value).replace(/[0-9]/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);
  const icon = (name, className = 'ui-icon') => window.ElenetariaIcon ? window.ElenetariaIcon(name, className) : '';

  function fail(message) { throw new Error(message); }
  function readNumber(source, cursor) {
    let end = cursor;
    while (end < source.length && /\d/.test(source[end])) end++;
    if (end === cursor) return { value:1, next:cursor };
    const value = Number(source.slice(cursor,end));
    if (!Number.isSafeInteger(value) || value < 1) fail('Индекс или коэффициент должен быть положительным целым числом.');
    return { value, next:end };
  }

  // Parses element symbols, integer indices, nested () / [] groups and hydrate separators.
  function parseFormula(input) {
    const source = String(input).replace(/\s+/g, '').replace(/•/g, '·');
    if (!source) fail('Введи химическую формулу.');
    if (source.length > 80) fail('Формула слишком длинная для этого инструмента.');
    const segments = [];
    let start = 0, depth = 0;
    for (let i = 0; i < source.length; i++) {
      if (source[i] === '(' || source[i] === '[') depth++;
      if (source[i] === ')' || source[i] === ']') depth--;
      if (depth < 0) fail('Лишняя закрывающая скобка в формуле.');
      if ((source[i] === '·' || source[i] === '.') && depth === 0) {
        segments.push(source.slice(start, i)); start = i + 1;
      }
    }
    if (depth !== 0) fail('Не закрыта скобка в формуле.');
    segments.push(source.slice(start));
    const total = new Map();
    const order = [];

    function merge(target, part, multiplier) {
      for (const [symbol, count] of part) {
        if (!target.has(symbol)) { target.set(symbol, 0); order.push(symbol); }
        target.set(symbol, target.get(symbol) + count * multiplier);
      }
    }
    function parseSequence(text) {
      let i = 0;
      const output = new Map();
      while (i < text.length) {
        const char = text[i];
        if (char === ')' || char === ']') break;
        if (char === '(' || char === '[') {
          const closing = char === '(' ? ')' : ']';
          const nested = parseSequence(text.slice(i + 1));
          if (nested.stop !== closing) fail('Скобки в формуле не совпадают.');
          i += 1 + nested.consumed + 1;
          const multiplier = readNumber(text, i); i = multiplier.next;
          for (const [symbol, count] of nested.counts) output.set(symbol, (output.get(symbol) || 0) + count * multiplier.value);
          continue;
        }
        if (/[A-Z]/.test(char)) {
          let end = i + 1;
          if (end < text.length && /[a-z]/.test(text[end])) end++;
          const symbol = text.slice(i, end);
          if (!elementBySymbol.has(symbol)) fail(`Неизвестный химический символ: ${symbol}.`);
          const multiplier = readNumber(text, end); i = multiplier.next;
          output.set(symbol, (output.get(symbol) || 0) + multiplier.value);
          continue;
        }
        fail(`Не удалось разобрать символ «${char}» в формуле.`);
      }
      return { counts:output, consumed:i, stop:text[i] || null };
    }

    for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex++) {
      const segment = segments[segmentIndex];
      if (!segment) fail('Пустой фрагмент формулы.');
      const coefficientMatch = segment.match(/^(\d+)(?=[A-Z([])/);
      if (segmentIndex === 0 && coefficientMatch) fail('Не вводи коэффициент перед формулой. Для кристаллогидрата множитель указывается после точки ·.');
      const coefficient = coefficientMatch ? Number(coefficientMatch[1]) : 1;
      const body = coefficientMatch ? segment.slice(coefficientMatch[1].length) : segment;
      if (!body) fail('После коэффициента отсутствует формула.');
      const part = parseSequence(body);
      if (part.consumed !== body.length) fail('Проверь скобки и индексы формулы.');
      merge(total, part.counts, coefficient);
    }
    if (!total.size) fail('В формуле не найдено ни одного элемента.');
    const atoms = [...total.entries()].map(([symbol, count]) => ({
      symbol, count, element:elementBySymbol.get(symbol), mass:Number(elementBySymbol.get(symbol).massValue)
    }));
    const molarMass = atoms.reduce((sum, atom) => sum + atom.mass * atom.count, 0);
    if (!Number.isFinite(molarMass) || molarMass <= 0) fail('Не удалось вычислить молярную массу.');
    return { formula:source, atoms, molarMass, atomCount:atoms.reduce((sum, atom) => sum + atom.count, 0) };
  }

  function resultMarkup(title, lead, rows, extra = '') {
    return `<div class="result-top"><div><span class="result-overline">РАСЧЁТ ВЫПОЛНЕН</span><h3>${title}</h3><p>${lead}</p></div>${icon('check-circle-2','result-check')}</div><div class="result-values">${rows.map(([label,value]) => `<div class="result-value"><span>${label}</span><b>${value}</b></div>`).join('')}</div>${extra}`;
  }
  function errorMarkup(error) {
    return `<div class="tool-error">${icon('alert-circle','tool-error-icon')}<div><b>Не удалось выполнить расчёт</b><span>${esc(error.message || 'Проверь введённые данные.')}</span></div></div>`;
  }
  function showResult(selector, callback) {
    const target = $(selector);
    try { target.innerHTML = callback(); }
    catch (error) { target.innerHTML = errorMarkup(error); }
  }
  function positive(value, label) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) fail(`${label}: введи число больше нуля.`);
    return parsed;
  }
  function formatFormula(formula) {
    return esc(formula).split(/([·.])/).map((part, index) => {
      if (part === '·' || part === '.') return part;
      if (index > 0) {
        const coefficient = part.match(/^(\d+)/);
        if (coefficient) return `<span class="hydrate-coefficient">${coefficient[1]}</span>${part.slice(coefficient[1].length).replace(/(\d+)/g,'<sub>$1</sub>')}`;
      }
      return part.replace(/(\d+)/g, '<sub>$1</sub>');
    }).join('');
  }

  function renderMolar(parsed) {
    const breakdown = parsed.atoms.map(atom => `<tr><td><b>${atom.symbol}</b></td><td>${esc(atom.element.ru)}</td><td>${atom.count}</td><td>${number(atom.mass,5)}</td><td>${number(atom.mass*atom.count,5)}</td></tr>`).join('');
    const table = `<div class="breakdown-wrap"><table class="breakdown-table"><thead><tr><th>Элемент</th><th>Название</th><th>Атомов</th><th>Ar, u</th><th>Вклад, г/моль</th></tr></thead><tbody>${breakdown}</tbody></table></div>`;
    return resultMarkup(`<span class="chemical-result-formula">${formatFormula(parsed.formula)}</span>`, `${parsed.atoms.length} разных элементов · ${parsed.atomCount} атомов в формульной единице`, [['Молярная масса',`${number(parsed.molarMass,5)} г/моль`],['Число атомов',number(parsed.atomCount,0)],['Компонентов',number(parsed.atoms.length,0)]], table);
  }

  function initTabs() {
    $$('.tool-switch').forEach(button => button.addEventListener('click', () => {
      const name = button.dataset.tool;
      $$('.tool-switch').forEach(item => item.classList.toggle('active', item === button));
      $$('.tool-panel').forEach(panel => {
        const active = panel.id === `tool-${name}`;
        panel.hidden = !active; panel.classList.toggle('active', active);
      });
    }));
  }

  function initFormulaCalculator() {
    $('#molar-form')?.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#molar-result', () => renderMolar(parseFormula($('#molar-formula').value)));
    });
    $$('[data-formula-example]').forEach(button => button.addEventListener('click', () => {
      $('#molar-formula').value = button.dataset.formulaExample;
      $('#molar-form').requestSubmit();
    }));
  }

  function initAmountCalculator() {
    $('#amount-form')?.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#amount-result', () => {
        const parsed = parseFormula($('#amount-formula').value);
        const value = positive($('#amount-value').value, 'Исходное значение');
        const unit = $('#amount-unit').value;
        let moles;
        if (unit === 'g') moles = value / parsed.molarMass;
        else if (unit === 'mol') moles = value;
        else if (unit === 'particles') moles = value / AVOGADRO;
        else moles = value / GAS_MOLAR_VOLUME;
        const grams = moles * parsed.molarMass;
        const particles = moles * AVOGADRO;
        const gasVolume = moles * GAS_MOLAR_VOLUME;
        if (![moles,grams,particles,gasVolume].every(Number.isFinite)) fail('Получено слишком большое или некорректное значение.');
        return resultMarkup(`${formatFormula(parsed.formula)}`, `Молярная масса: ${number(parsed.molarMass,5)} г/моль`, [
          ['Количество вещества',`${number(moles,8)} моль`],['Масса',`${number(grams,7)} г`],['Число частиц',number(particles,5)],['Объём идеального газа при н.у.',`${number(gasVolume,7)} л`]
        ]);
      });
    });
  }

  function initSolutionTools() {
    $('#concentration-form')?.addEventListener('submit', event => {
      event.preventDefault();
      try {
        const n = Number($('#solution-moles').value), rawVolume = positive($('#solution-volume').value, 'Объём');
        if (!Number.isFinite(n) || n < 0) fail('Количество вещества не может быть отрицательным.');
        const volumeL = rawVolume / ($('#solution-volume-unit').value === 'ml' ? 1000 : 1);
        const c = n / volumeL;
        $('#concentration-result').innerHTML = `<span>Молярная концентрация</span><b>${number(c,7)} моль/л</b><small>c = n / V = ${number(n,5)} / ${number(volumeL,6)}</small>`;
      } catch (error) { $('#concentration-result').innerHTML = `<span class="result-warning">${esc(error.message)}</span>`; }
    });
    $('#dilution-form')?.addEventListener('submit', event => {
      event.preventDefault();
      const result = $('#dilution-result');
      try {
        const c1 = positive($('#dilution-c1').value,'Начальная концентрация');
        const v1 = positive($('#dilution-v1').value,'Взятый объём');
        const c2 = positive($('#dilution-c2').value,'Целевая концентрация');
        const target = c1*v1/c2;
        if (target < v1) result.innerHTML = '<span class="result-warning">Целевая концентрация выше исходной: разбавлением получить её нельзя.</span>';
        else result.innerHTML = `<span>Итоговый объём раствора</span><b>${number(target,5)} мл</b><small>Добавить растворитель: ${number(target-v1,5)} мл (идеальная модель).</small>`;
      } catch (error) { result.innerHTML = `<span class="result-warning">${esc(error.message)}</span>`; }
    });
  }

  function initPH() {
    $('#ph-form')?.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#ph-result', () => {
        const c = positive($('#ph-concentration').value,'Концентрация');
        const type = $('#ph-type').value;
        const p = -Math.log10(c);
        const pH = type === 'acid' ? p : 14-p;
        const pOH = 14-pH;
        return resultMarkup(`pH = ${number(pH,5)}`, type === 'acid' ? 'Модель сильной одноосновной кислоты' : 'Модель сильного однокислотного основания', [['pH',number(pH,5)],['pOH',number(pOH,5)],['Концентрация',`${number(c,8)} моль/л`]]);
      });
    });
  }

  function gcd(a,b) { return b ? gcd(b,a%b) : Math.abs(a); }
  function lcm(a,b) { return Math.abs(a*b)/gcd(a,b); }
  function fraction(value) {
    let bestN = Math.round(value), bestD = 1, error = Math.abs(value-bestN);
    for (let d=1; d<=240; d++) {
      const n = Math.round(value*d), e = Math.abs(value-n/d);
      if (e < error) { error=e; bestN=n; bestD=d; }
    }
    if (error > 1e-7) fail('Коэффициенты не удалось представить как простые рациональные числа.');
    const divisor = gcd(Math.abs(bestN),bestD);
    return [bestN/divisor,bestD/divisor];
  }
  function solveNullVector(matrix) {
    const rows = matrix.map(row => row.slice());
    const rowCount = rows.length, colCount = rows[0].length;
    const pivots=[]; let pivotRow=0;
    for (let col=0; col<colCount && pivotRow<rowCount; col++) {
      let best=pivotRow;
      for (let r=pivotRow+1;r<rowCount;r++) if (Math.abs(rows[r][col])>Math.abs(rows[best][col])) best=r;
      if (Math.abs(rows[best][col])<1e-10) continue;
      [rows[pivotRow],rows[best]]=[rows[best],rows[pivotRow]];
      const pivot=rows[pivotRow][col];
      for(let j=col;j<colCount;j++) rows[pivotRow][j]/=pivot;
      for(let r=0;r<rowCount;r++) if(r!==pivotRow){
        const factor=rows[r][col];
        if(Math.abs(factor)>1e-12) for(let j=col;j<colCount;j++) rows[r][j]-=factor*rows[pivotRow][j];
      }
      pivots.push(col); pivotRow++;
    }
    const free=Array.from({length:colCount},(_,i)=>i).filter(i=>!pivots.includes(i));
    if(free.length!==1) fail('Для этого уравнения найдено несколько независимых вариантов коэффициентов или недостаточно данных. Попробуй упростить запись реакции.');
    const vector=Array(colCount).fill(0); vector[free[0]]=1;
    pivots.forEach((col,row)=>{vector[col]=-rows[row][free[0]];});
    const sign=vector.find(v=>Math.abs(v)>1e-10)<0?-1:1;
    const signed=vector.map(v=>v*sign);
    if(signed.some(v=>v<=1e-10)) fail('Получено решение с нулевым или отрицательным коэффициентом. Проверь состав реагентов и продуктов.');
    const parts=signed.map(fraction);
    let common=1; parts.forEach(([,den])=>common=lcm(common,den));
    const ints=parts.map(([num,den])=>num*(common/den));
    const divisor=ints.reduce((a,b)=>gcd(a,b));
    return ints.map(value=>value/divisor);
  }
  function parseReaction(text) {
    const sides=String(text).split(/\s*(?:->|→|=|⟶)\s*/);
    if(sides.length!==2) fail('Запиши ровно одну стрелку: реагенты → продукты.');
    const splitSide=side=>side.split(/\s+\+\s+|\s*\+\s*/).map(x=>x.trim()).filter(Boolean);
    const left=splitSide(sides[0]), right=splitSide(sides[1]);
    if(!left.length||!right.length||left.length+right.length>8) fail('Нужно указать от одного до четырёх веществ с каждой стороны (не более восьми всего).');
    const formulas=[...left,...right];
    if(formulas.some(formula=>/^\d/.test(formula))) fail('Удали коэффициенты перед формулами — их подберёт калькулятор.');
    const parsed=formulas.map(parseFormula);
    const symbols=[...new Set(parsed.flatMap(item=>item.atoms.map(atom=>atom.symbol)))].sort();
    const matrix=symbols.map(symbol=>parsed.map((item,index)=>{
      const count=item.atoms.find(atom=>atom.symbol===symbol)?.count||0;
      return index<left.length?count:-count;
    }));
    const coefficients=solveNullVector(matrix);
    // Verify conservation of every atom after integer normalization.
    for(const symbol of symbols){
      const leftCount=parsed.slice(0,left.length).reduce((sum,item,i)=>sum+item.atoms.reduce((v,a)=>v+(a.symbol===symbol?a.count:0),0)*coefficients[i],0);
      const rightCount=parsed.slice(left.length).reduce((sum,item,i)=>sum+item.atoms.reduce((v,a)=>v+(a.symbol===symbol?a.count:0),0)*coefficients[left.length+i],0);
      if(leftCount!==rightCount) fail('Внутренняя проверка сохранения атомов не пройдена.');
    }
    const render=(side,offset)=>side.map((formula,i)=>`${coefficients[offset+i]===1?'':coefficients[offset+i]+' '}${formatFormula(formula)}`).join(' + ');
    const plainSide=(side,offset)=>side.map((formula,i)=>`${coefficients[offset+i]===1?'':coefficients[offset+i]+' '}${formula}`).join(' + ');
    return {left,right,coefficients,html:`${render(left,0)} <span class="balanced-arrow">→</span> ${render(right,left.length)}`,plain:`${plainSide(left,0)} -> ${plainSide(right,left.length)}`};
  }
  function initBalancer() {
    $('#balance-form')?.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#balance-result', () => {
        const reaction=parseReaction($('#reaction-input').value);
        return resultMarkup('Сбалансированное уравнение', 'Количество атомов каждого элемента совпадает слева и справа.', [['Уравнение',`<span class="balanced-equation">${reaction.html}</span>`],['Коэффициенты',reaction.coefficients.join(' : ')] ]);
      });
    });
    $$('[data-reaction-example]').forEach(button=>button.addEventListener('click',()=>{
      $('#reaction-input').value=button.dataset.reactionExample; $('#balance-form').requestSubmit();
    }));
  }

  function initIsotope() {
    const select=$('#isotope-element');
    if(!select)return;
    select.innerHTML=DATA.elements.map(element=>`<option value="${element.z}">${element.z}. ${esc(element.ru)} (${element.symbol})</option>`).join('');
    select.value='6';
    $('#isotope-mass').value='12';
    select.addEventListener('change',()=>{
      const element=DATA.elements.find(item=>item.z===Number(select.value));
      $('#isotope-mass').value=String(Math.round(element.massValue));
    });
    $('#isotope-form')?.addEventListener('submit',event=>{
      event.preventDefault();
      showResult('#isotope-result',()=>{
        const z=Number(select.value), A=Number($('#isotope-mass').value), charge=Number($('#isotope-charge').value);
        if(!Number.isInteger(A)||A<z) fail(`Массовое число A должно быть целым и не меньше атомного номера Z = ${z}.`);
        const element=DATA.elements.find(item=>item.z===z);
        const neutrons=A-z, electrons=z-charge;
        if(electrons<0) fail('Заданный положительный заряд превышает число протонов.');
        const chargeLabel=charge===0?'':`${charge>0?'+':''}${charge}`;
        return resultMarkup(`${element.symbol}-${A}${chargeLabel}`, `${element.ru} · Z = ${z} · A = ${A}`, [['Протоны',number(z,0)],['Нейтроны',number(neutrons,0)],['Электроны',number(electrons,0)],['Заряд',charge===0?'0':chargeLabel]]);
      });
    });
  }

  function init() {
    initTabs(); initFormulaCalculator(); initAmountCalculator(); initSolutionTools(); initPH(); initBalancer(); initIsotope();
    // Keep tool navigation usable when opened directly by hash or from the sidebar.
    const hash=location.hash.slice(1);
    if(hash==='tools') $('.nav-item[data-view="tools"]')?.classList.add('active');
    if(window.location.hash.startsWith('#tools/')) {
      const tool=window.location.hash.split('/')[1];
      if($(`.tool-switch[data-tool="${tool}"]`)) $(`.tool-switch[data-tool="${tool}"]`).click();
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
