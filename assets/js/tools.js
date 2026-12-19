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
  const number = (value, digits = 6) => Number(value).toLocaleString(document.documentElement.lang === 'en' ? 'en-US' : 'ru-RU', {maximumFractionDigits:digits});
  const subscript = value => String(value).replace(/[0-9]/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);
  const icon = (name, className = 'ui-icon') => window.ElenetariaIcon ? window.ElenetariaIcon(name, className) : '';
  const scientific = (value, digits = 2) => {
    if (!Number.isFinite(value) || value === 0) return '0';
    if (Math.abs(value) >= 0.001) return number(value, 6);
    const [mantissa, exponent] = value.toExponential(digits).split('e');
    const power = Number(exponent);
    return `${mantissa.replace('.', ',')} × 10${String(power).replace(/-/g, '⁻').replace(/[0-9]/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`;
  };

  function fail(message) { throw new Error(message); }
  function readNumber(source, cursor) {
    let end = cursor;
    while (end < source.length && /\d/.test(source[end])) end++;
    if (end === cursor) return { value:1, next:cursor };
    const value = Number(source.slice(cursor,end));
    if (!Number.isSafeInteger(value) || value < 1) fail('Индекс или коэффициент должен быть положительным целым числом.');
    return { value, next:end };
  }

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


  /* ---------- 07. Ионные уравнения ---------- */
  const STRONG_ACIDS = new Set(['HCl','HBr','HI','HNO3','H2SO4','HClO4','HClO3','HBrO3','HIO3']);
  const STRONG_BASES = new Set(['LiOH','NaOH','KOH','RbOH','CsOH','Ca(OH)2','Sr(OH)2','Ba(OH)2','TlOH']);
  const ANIONS = [
    ['Cr2O7', -2], ['CH3COO', -1], ['MnO4', -1], ['SiO3', -2], ['CrO4', -2], ['HSO4', -1],
    ['HCO3', -1], ['ClO4', -1], ['ClO3', -1], ['SO4', -2], ['CO3', -2], ['PO4', -3], ['NO3', -1],
    ['NO2', -1], ['SO3', -2], ['SCN', -1], ['CN', -1], ['OH', -1], ['Cl', -1], ['Br', -1],
    ['I', -1], ['F', -1], ['S', -2]
  ];
  const CATIONS = { H:1, Li:1, Na:1, K:1, Rb:1, Cs:1, Ag:1, NH4:1, Cu:2, Mg:2, Ca:2, Ba:2, Sr:2, Zn:2, Fe:2, Pb:2, Ni:2, Mn:2, Hg:2, Sn:2, Cd:2, Co:2, Al:3, Cr:3, Bi:3, Fe3:3 };
  const MOLECULAR_SPECIES = new Set(['H2O','CO2','SO2','NH3','H2S','SiO2','H2CO3','H2SO3','HNO2','CH3COOH','HF','HCN','H2S','NH4OH','AgCl','AgBr','AgI','BaSO4','PbSO4','CaSO4','SrSO4','CaCO3','BaCO3','MgCO3','Fe(OH)2','Fe(OH)3','Al(OH)3','Cu(OH)2','Zn(OH)2','Mg(OH)2','Pb(OH)2','AgOH']);

  function chargeOfCation(symbol) { return CATIONS[symbol] || (symbol.endsWith('3') ? 3 : 1); }
  function superscriptNumber(value) {
    const map = { '-':'⁻', '+':'⁺', '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹' };
    return String(value).split('').map(char => map[char] || char).join('');
  }
  function ionHTML(formula, charge) {
    const magnitude = Math.abs(charge);
    const sign = charge > 0 ? '+' : '−';
    const chargeText = magnitude === 1 ? sign : `${magnitude}${sign}`;
    return `${formatFormula(formula)}<sup>${superscriptNumber(chargeText)}</sup>`;
  }
  function splitSalt(formula) {
    for (const [anion, anionCharge] of ANIONS) {
      const pattern = new RegExp(`^(.*?)(?:\\(${anion}\\)|${anion})(\\d*)$`);
      const match = formula.match(pattern);
      if (!match) continue;
      let prefix = match[1];
      if (!prefix) continue;
      const anionCount = Number(match[2] || 1);
      let cationSymbol, cationCount = 1;
      const elementMatch = prefix.match(/^([A-Z][a-z]?)(\d*)$/);
      const ammoniumMatch = prefix.match(/^\(?NH4\)?(\d*)$/);
      if (ammoniumMatch) { cationSymbol = 'NH4'; cationCount = Number(ammoniumMatch[1] || 1); }
      else if (elementMatch) { cationSymbol = elementMatch[1]; cationCount = Number(elementMatch[2] || 1); }
      else continue;
      const cationCharge = chargeOfCation(cationSymbol);
      if (cationCharge * cationCount !== Math.abs(anionCharge) * anionCount) continue;
      return { cation:{ formula:cationSymbol === 'NH4' ? 'NH4' : cationSymbol, charge:cationCharge, count:cationCount },
               anion:{ formula:anion, charge:anionCharge, count:anionCount } };
    }
    return null;
  }
  function saltSoluble(cation, anion) {
    const alkali = ['Li','Na','K','Rb','Cs','NH4','H'].includes(cation);
    if (['NO3','CH3COO','ClO4','ClO3','HCO3'].includes(anion)) return true;
    if (alkali) return true;
    if (['Cl','Br','I'].includes(anion)) return !['Ag','Pb','Hg'].includes(cation);
    if (anion === 'SO4') return !['Ba','Pb','Ca','Sr'].includes(cation);
    if (anion === 'OH') return ['Ba','Sr','Ca'].includes(cation);
    return false;
  }
  function dissociate(formula) {
    if (MOLECULAR_SPECIES.has(formula)) return null;
    if (STRONG_ACIDS.has(formula)) {
      if (formula === 'H2SO4') return [{ formula:'H', charge:1, count:2 }, { formula:'SO4', charge:-2, count:1 }];
      const match = formula.match(/^H([A-Za-z0-9]+)$/);
      if (!match) return null;
      return [{ formula:'H', charge:1, count:1 }, { formula:match[1], charge:-1, count:1 }];
    }
    if (STRONG_BASES.has(formula)) {
      const split = splitSalt(formula);
      if (!split) return null;
      return [{ formula:split.cation.formula, charge:split.cation.charge, count:split.cation.count },
              { formula:'OH', charge:-1, count:split.anion.count }];
    }
    const split = splitSalt(formula);
    if (!split) return null;
    if (!saltSoluble(split.cation.formula, split.anion.formula)) return null;
    return [{ formula:split.cation.formula, charge:split.cation.charge, count:split.cation.count },
            { formula:split.anion.formula, charge:split.anion.charge, count:split.anion.count }];
  }
  function ionicTerms(formula, coefficient) {
    const ions = dissociate(formula);
    if (!ions) return [{ key:formula, html:formatFormula(formula), count:coefficient }];
    return ions.map(ion => ({
      key:`${ion.formula}|${ion.charge}`,
      html:ionHTML(ion.formula, ion.charge),
      count:coefficient * ion.count
    }));
  }
  function mergeTerms(terms) {
    const map = new Map();
    for (const term of terms) {
      const current = map.get(term.key);
      if (current) current.count += term.count;
      else map.set(term.key, { ...term });
    }
    return [...map.values()];
  }
  function termsToHTML(terms) {
    return terms.map(term => (term.count === 1 ? '' : `${term.count}`) + term.html).join(' + ');
  }
  function buildIonic(reactionText) {
    const reaction = parseReaction(reactionText);
    const left = [], right = [];
    reaction.left.forEach((formula, index) => left.push(...ionicTerms(formula, reaction.coefficients[index])));
    const offset = reaction.left.length;
    reaction.right.forEach((formula, index) => right.push(...ionicTerms(formula, reaction.coefficients[offset + index])));
    const leftMerged = mergeTerms(left);
    const rightMerged = mergeTerms(right);
    const fullLeft = leftMerged.map(term => ({ ...term }));
    const fullRight = rightMerged.map(term => ({ ...term }));
    const spectators = [];
    for (const term of leftMerged) {
      const counterpart = rightMerged.find(item => item.key === term.key);
      if (!counterpart) continue;
      const shared = Math.min(term.count, counterpart.count);
      if (shared > 0) { spectators.push({ html:term.html, count:shared }); term.count -= shared; counterpart.count -= shared; }
    }
    const leftNet = leftMerged.filter(term => term.count > 0);
    const rightNet = rightMerged.filter(term => term.count > 0);
    const all = [...leftNet, ...rightNet].map(term => term.count);
    const divisor = all.reduce((acc, value) => (acc ? gcd(acc, value) : value), 0) || 1;
    leftNet.forEach(term => { term.count /= divisor; });
    rightNet.forEach(term => { term.count /= divisor; });
    return { reaction, full:`${termsToHTML(fullLeft.filter(t => t.count > 0))} → ${termsToHTML(fullRight.filter(t => t.count > 0))}`,
      net:leftNet.length && rightNet.length ? `${termsToHTML(leftNet)} → ${termsToHTML(rightNet)}` : '',
      spectators, leftNet, rightNet, noReaction:!leftNet.length && !rightNet.length };
  }

  /* ---------- 08. pH слабой кислоты через Ka ---------- */
  const WEAK_ACIDS = [
    ['CH3COOH', 'Уксусная кислота', 1.8e-5], ['HCOOH', 'Муравьиная кислота', 1.8e-4],
    ['C6H5COOH', 'Бензойная кислота', 6.3e-5], ['HF', 'Плавиковая кислота', 6.8e-4],
    ['HNO2', 'Азотистая кислота', 4.5e-4], ['HCN', 'Синильная кислота', 6.2e-10],
    ['H2CO3', 'Угольная кислота (Ka1)', 4.3e-7], ['H3PO4', 'Фосфорная кислота (Ka1)', 7.1e-3],
    ['H2S', 'Сероводород (Ka1)', 9.1e-8], ['NH4+', 'Ион аммония', 5.6e-10],
    ['HClO', 'Хлорноватистая кислота', 3.0e-8], ['H2SO3', 'Сернистая кислота (Ka1)', 1.5e-2]
  ];
  function weakAcidPH(ka, concentration) {
    if (!Number.isFinite(ka) || ka <= 0) fail('Ka должна быть положительным числом.');
    if (!Number.isFinite(concentration) || concentration <= 0) fail('Концентрация должна быть больше нуля.');
    const discriminant = ka * ka + 4 * ka * concentration;
    const x = (-ka + Math.sqrt(discriminant)) / 2;
    const pH = -Math.log10(x);
    const alpha = x / concentration;
    const pKa = -Math.log10(ka);
    const assumptionOk = alpha < 0.05;
    return { x, pH, alpha, pKa, assumptionOk };
  }

  /* ---------- 09. Эмпирическая формула по массовым долям ---------- */
  function parseMassPercents(text) {
    const entries = [];
    for (const chunk of String(text).split(/[;\n]+/)) {
      const clean = chunk.trim();
      if (!clean) continue;
      const match = clean.match(/^([A-Z][a-z]?)\s*[:\s=]?\s*([\d.,]+)\s*%?$/);
      if (!match) fail(`Не удалось разобрать «${clean}». Формат: C 40; H 6,7; O 53,3.`);
      const symbol = match[1];
      const element = elementBySymbol.get(symbol);
      if (!element) fail(`Неизвестный символ элемента: ${symbol}.`);
      const percent = Number(match[2].replace(',', '.'));
      if (!Number.isFinite(percent) || percent <= 0) fail(`Доля элемента ${symbol} должна быть больше нуля.`);
      entries.push({ symbol, percent, element });
    }
    if (entries.length < 2) fail('Нужно указать не меньше двух элементов с массовыми долями.');
    const total = entries.reduce((sum, entry) => sum + entry.percent, 0);
    if (Math.abs(total - 100) > 1.5) fail(`Сумма долей должна быть близка к 100 %, сейчас ${number(total, 2)} %.`);
    return entries;
  }
  function empiricalFormula(text) {
    const entries = parseMassPercents(text);
    const moles = entries.map(entry => ({ ...entry, moles:entry.percent / entry.element.massValue }));
    const base = Math.min(...moles.map(item => item.moles));
    const ratios = moles.map(item => ({ ...item, ratio:item.moles / base }));
    let multiplier = 1;
    let precision = 1;
    for (let candidate = 1; candidate <= 6; candidate++) {
      const worst = Math.max(...ratios.map(item => Math.abs(item.ratio * candidate - Math.round(item.ratio * candidate))));
      if (worst < 0.15) { multiplier = candidate; precision = worst; break; }
      if (candidate === 6) { multiplier = 1; precision = Math.max(...ratios.map(item => Math.abs(item.ratio - Math.round(item.ratio)))); }
    }
    const integers = ratios.map(item => ({ ...item, index:Math.max(1, Math.round(item.ratio * multiplier)) }));
    const formula = integers.map(item => item.symbol + (item.index > 1 ? item.index : '')).join('');
    const molarMass = integers.reduce((sum, item) => sum + item.element.massValue * item.index, 0);
    return { formula, integers, molarMass, precision, ratios };
  }

  /* ---------- 10. Стехиометрия с ограничивающим реагентом ---------- */
  function stoichiometry(reactionText, amounts, productFormula, yieldPercent) {
    const reaction = parseReaction(reactionText);
    const rows = [];
    reaction.left.forEach((formula, index) => {
      const coefficient = reaction.coefficients[index];
      const given = amounts[index];
      if (!given || !Number.isFinite(given.value) || given.value <= 0) return;
      const molarMass = parseFormula(formula).molarMass;
      const moles = given.unit === 'g' ? given.value / molarMass : given.value;
      rows.push({ formula, coefficient, molarMass, moles, perCoefficient:moles / coefficient });
    });
    if (rows.length < 2) fail('Укажи количества хотя бы двух реагентов, чтобы найти ограничивающий.');
    const limiting = rows.reduce((best, row) => (row.perCoefficient < best.perCoefficient ? row : best), rows[0]);
    const productIndex = reaction.right.findIndex(formula => formula.replace(/\s/g, '') === productFormula.replace(/\s/g, ''));
    if (productIndex < 0) fail('Выбранный продукт не найден в правой части уравнения.');
    const productCoefficient = reaction.coefficients[reaction.left.length + productIndex];
    const productMolarMass = parseFormula(reaction.right[productIndex]).molarMass;
    const theoreticalMoles = limiting.perCoefficient * productCoefficient;
    const theoreticalMass = theoreticalMoles * productMolarMass;
    const actualMass = theoreticalMass * (yieldPercent / 100);
    return { rows, limiting, product:reaction.right[productIndex], productCoefficient, productMolarMass,
      theoreticalMoles, theoreticalMass, actualMass, excess:rows.filter(row => row !== limiting) };
  }

  /* ---------- 11. Средняя атомная масса по изотопному составу ---------- */
  function averageAtomicMass(text) {
    const parts = [];
    for (const chunk of String(text).split(/[;\n]+/)) {
      const clean = chunk.trim();
      if (!clean) continue;
      const match = clean.match(/^(\d{1,3})\s*[:\s]\s*([\d.,]+)$/);
      if (!match) fail(`Не удалось разобрать «${clean}». Формат: 35 75,78; 37 24,22.`);
      const massNumber = Number(match[1]);
      const abundance = Number(match[2].replace(',', '.'));
      if (!Number.isFinite(abundance) || abundance < 0) fail('Распространённость не может быть отрицательной.');
      parts.push({ massNumber, abundance });
    }
    if (parts.length < 2) fail('Нужно указать хотя бы два изотопа.');
    const total = parts.reduce((sum, part) => sum + part.abundance, 0);
    if (Math.abs(total - 100) > 1) fail(`Сумма распространённостей должна быть 100 %, сейчас ${number(total, 2)} %.`);
    const average = parts.reduce((sum, part) => sum + part.massNumber * part.abundance / 100, 0);
    return { parts, average, total };
  }

  /* ---------- 12. Конвертер единиц ---------- */
  const UNIT_GROUPS = {
    mass: { label:'Масса', units:{ kg:['килограмм',1], g:['грамм',0.001], mg:['миллиграмм',1e-6], t:['тонна',1000], u:['атомная единица массы',1.66053906660e-27], lb:['фунт',0.45359237], oz:['унция',0.028349523125] } },
    volume: { label:'Объём', units:{ m3:['кубический метр',1], l:['литр',0.001], ml:['миллилитр',1e-6], cm3:['кубический сантиметр',1e-6] } },
    amount: { label:'Количество вещества', units:{ mol:['моль',1], mmol:['миллимоль',0.001], kmol:['киломоль',1000] } },
    pressure: { label:'Давление', units:{ Pa:['паскаль',1], kPa:['килопаскаль',1000], MPa:['мегапаскаль',1e6], atm:['атмосфера',101325], bar:['бар',1e5], mmHg:['миллиметр ртутного столба',133.322387415] } },
    energy: { label:'Энергия', units:{ J:['джоуль',1], kJ:['килоджоуль',1000], cal:['калория',4.184], kcal:['килокалория',4184], eV:['электрон-вольт',1.602176634e-19], kWh:['киловатт-час',3.6e6] } },
    length: { label:'Длина', units:{ m:['метр',1], cm:['сантиметр',0.01], mm:['миллиметр',0.001], nm:['нанометр',1e-9], pm:['пикометр',1e-12], A:['ангстрем',1e-10] } },
    temperature: { label:'Температура', units:{ C:['градус Цельсия',1], K:['кельвин',1], F:['градус Фаренгейта',1] } }
  };
  function convertUnit(category, value, from, to) {
    const group = UNIT_GROUPS[category];
    if (!group) fail('Неизвестная категория единиц.');
    if (!group.units[from] || !group.units[to]) fail('Неизвестная единица измерения.');
    if (!Number.isFinite(value)) fail('Введи числовое значение.');
    if (category === 'temperature') {
      const kelvin = from === 'C' ? value + 273.15 : from === 'F' ? (value + 459.67) * 5 / 9 : value;
      const result = to === 'C' ? kelvin - 273.15 : to === 'F' ? kelvin * 9 / 5 - 459.67 : kelvin;
      if (result < 0) fail('Температура ниже абсолютного нуля невозможна.');
      return result;
    }
    return value * group.units[from][1] / group.units[to][1];
  }

  function plainCount(html) {
    return html.split(' + ').length;
  }

  function initIonic() {
    const form = $('#ionic-form');
    if (!form) return;
    const run = () => showResult('#ionic-result', () => {
      const data = buildIonic($('#ionic-reaction').value);
      const spectatorLine = data.spectators.length
        ? `Ионы-зрители: ${data.spectators.map(item => `${item.count > 1 ? item.count : ''}${item.html}`).join(', ')}.`
        : 'Ионов-зрителей нет.';
      const extra = `<div class="data-group"><h4>Полное ионное уравнение</h4><div class="ionic-equation">${data.full}</div></div>
        <div class="data-group"><h4>Сокращённое ионное уравнение</h4><div class="ionic-equation">${data.net || 'Ионы сократились полностью: ионного обмена с образованием осадка, газа или воды не происходит.'}</div></div>
        <p class="result-note">${spectatorLine} Заряды показаны надстрочными знаками. Сумма зарядов слева и справа одинакова — уравнение электронейтрально.</p>`;
      const parsedReaction = parseReaction($('#ionic-reaction').value);
      return resultMarkup('Ионный обмен', `${esc(parsedReaction.left.join(' + '))} → ${esc(parsedReaction.right.join(' + '))}`, [
        ['Частиц в полном уравнении', number(plainCount(data.full), 0)],
        ['Ионов-зрителей', number(data.spectators.length, 0)]
      ], extra);
    });
    form.addEventListener('submit', event => { event.preventDefault(); run(); });
    $$('[data-ionic-example]').forEach(button => button.addEventListener('click', () => {
      $('#ionic-reaction').value = button.dataset.ionicExample;
      form.requestSubmit();
    }));
  }

  function initWeakAcid() {
    const form = $('#ka-form');
    if (!form) return;
    const select = $('#ka-acid');
    select.innerHTML = WEAK_ACIDS.map(([formula, name, ka]) => `<option value="${ka}">${esc(name)} (${esc(formula)})</option>`).join('') + '<option value="custom">Своё значение Ka</option>';
    select.value = String(WEAK_ACIDS[0][2]);
    $('#ka-value').value = String(WEAK_ACIDS[0][2]);
    select.addEventListener('change', () => {
      if (select.value !== 'custom') $('#ka-value').value = select.value;
      $('#ka-value').focus();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#ka-result', () => {
        const ka = Number(String($('#ka-value').value).replace(',', '.'));
        const concentration = positive($('#ka-concentration').value, 'Концентрация');
        const data = weakAcidPH(ka, concentration);
        const rows = [
          ['pH', number(data.pH, 3)], ['pKa', number(data.pKa, 3)],
          ['Концентрация H⁺', `${number(data.x, 4)} моль/л`],
          ['Степень диссоциации', `${number(data.alpha * 100, 3)} %`]
        ];
        const extra = `<p class="result-note">${data.assumptionOk
          ? 'Диссоциация мала (менее 5 %), поэтому приближение «равновесная концентрация кислоты равна исходной» допустимо.'
          : 'Степень диссоциации заметная, поэтому расчёт выполнен по квадратному уравнению с учётом израсходованной кислоты, а не по упрощённой формуле.'} Ka — справочная константа при 25 °C; активности заменены концентрациями.</p>`;
        return resultMarkup('Слабая кислота', `Ka = ${scientific(ka)} · C = ${number(concentration, 4)} моль/л`, rows, extra);
      });
    });
  }

  function initEmpirical() {
    const form = $('#empirical-form');
    if (!form) return;
    $$('[data-empirical-example]').forEach(button => button.addEventListener('click', () => {
      $('#empirical-input').value = button.dataset.empiricalExample;
      form.requestSubmit();
    }));
    form.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#empirical-result', () => {
        const data = empiricalFormula($('#empirical-input').value);
        const rows = data.integers.map(item => `<tr><td><b>${item.symbol}</b></td><td>${number(item.percent, 2)} %</td><td>${number(item.moles, 4)}</td><td>${number(item.ratio, 3)}</td><td>${item.index}</td></tr>`).join('');
        const table = `<div class="breakdown-wrap"><table class="result-table"><thead><tr><th>Элемент</th><th>Массовая доля</th><th>Моли на 100 г</th><th>Отношение</th><th>Индекс</th></tr></thead><tbody>${rows}</tbody></table></div>`;
        const note = data.precision > 0.15
          ? '<p class="result-note">Отношения не целые: возможно, исходные доли округлены или вещество — не эмпирическая формула. Проверьте данные.</p>'
          : '<p class="result-note">Индексы получены делением на наименьшее число молей и округлением до целых.</p>';
        return resultMarkup(`<span class="formula-preview">${formatFormula(data.formula)}</span>`, `Простейшая формула по массовым долям`, [
          ['Простейшая формула', esc(data.formula)], ['Молярная масса', `${number(data.molarMass, 3)} г/моль`]
        ], table + note);
      });
    });
  }

  function buildStoichInputs() {
    const container = $('#stoich-reactants');
    if (!container) return;
    let reaction;
    try { reaction = parseReaction($('#stoich-reaction').value); }
    catch { container.innerHTML = '<p class="result-note">Сначала введите корректное уравнение.</p>'; return; }
    const previous = reaction.left.map((formula, index) => ({
      amount: $(`#stoich-amount-${index}`)?.value || '',
      unit: $(`#stoich-unit-${index}`)?.value || 'g'
    }));
    container.innerHTML = reaction.left.map((formula, index) => `<div class="tool-charge-row"><span>${formatFormula(formula)}</span><input id="stoich-amount-${index}" class="tool-input" type="number" min="0" step="any" placeholder="количество" value="${previous[index]?.amount || ''}" aria-label="Количество ${esc(formula)}"><select id="stoich-unit-${index}" class="tool-input" aria-label="Единица для ${esc(formula)}"><option value="g"${previous[index]?.unit === 'mol' ? '' : ' selected'}>г</option><option value="mol"${previous[index]?.unit === 'mol' ? ' selected' : ''}>моль</option></select></div>`).join('');
    const product = $('#stoich-product');
    product.innerHTML = reaction.right.map(formula => `<option value="${esc(formula)}">${esc(formula)}</option>`).join('');
  }

  function initStoichiometry() {
    const form = $('#stoich-form');
    if (!form) return;
    buildStoichInputs();
    let timer;
    $('#stoich-reaction').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(buildStoichInputs, 300); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#stoich-result', () => {
        const reaction = parseReaction($('#stoich-reaction').value);
        const amounts = reaction.left.map((formula, index) => ({
          value:Number(String($(`#stoich-amount-${index}`)?.value || '0').replace(',', '.')),
          unit:$(`#stoich-unit-${index}`)?.value || 'g'
        }));
        const yieldPercent = Number(String($('#stoich-yield').value || '100').replace(',', '.'));
        if (!Number.isFinite(yieldPercent) || yieldPercent <= 0 || yieldPercent > 100) fail('Выход должен быть от 0 до 100 %.');
        const data = stoichiometry($('#stoich-reaction').value, amounts, $('#stoich-product').value, yieldPercent);
        const rows = data.rows.map(row => `<tr class="${row === data.limiting ? 'is-limit' : ''}"><td>${formatFormula(row.formula)}</td><td>${number(row.moles, 4)}</td><td>${number(row.moles / row.coefficient, 4)}</td><td>${row === data.limiting ? '<span class="result-flag">ограничивающий</span>' : 'в избытке'}</td></tr>`).join('');
        const table = `<div class="breakdown-wrap"><table class="result-table"><thead><tr><th>Реагент</th><th>Моли</th><th>Моли / коэффициент</th><th>Роль</th></tr></thead><tbody>${rows}</tbody></table></div>`;
        return resultMarkup(`Ограничивающий реагент — ${formatFormula(data.limiting.formula)}`, `Целевой продукт: ${formatFormula(data.product)} · выход ${number(yieldPercent, 2)} %`, [
          ['Теоретическое количество продукта', `${number(data.theoreticalMoles, 4)} моль`],
          ['Теоретическая масса', `${number(data.theoreticalMass, 4)} г`],
          ['Практическая масса при выходе', `${number(data.actualMass, 4)} г`],
          ['Молярная масса продукта', `${number(data.productMolarMass, 4)} г/моль`]
        ], table + '<p class="result-note">Ограничивающий реагент — тот, у которого отношение «моли / коэффициент» наименьшее. Расчёт предполагает полное протекание реакции по уравнению и отсутствие побочных процессов.</p>');
      });
    });
  }

  function initAverageMass() {
    const form = $('#avmass-form');
    if (!form) return;
    const select = $('#avmass-element');
    select.innerHTML = '<option value="0">Без сравнения</option>' + DATA.elements.map(element => `<option value="${element.z}">${element.z}. ${esc(element.ru)} (${element.symbol})</option>`).join('');
    form.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#avmass-result', () => {
        const data = averageAtomicMass($('#avmass-input').value);
        const composition = data.parts.map(part => `<tr><td>${part.massNumber}</td><td>${number(part.abundance, 4)} %</td><td>${number(part.massNumber * part.abundance / 100, 4)}</td></tr>`).join('');
        const table = `<div class="breakdown-wrap"><table class="result-table"><thead><tr><th>Массовое число</th><th>Распространённость</th><th>Вклад, u</th></tr></thead><tbody>${composition}</tbody></table></div>`;
        let extra = '<p class="result-note">Средняя масса — взвешенное по распространённости среднее массовых чисел. Точный расчёт использует массы изотопов, а не целые массовые числа, поэтому результат может отличаться на десятые доли.</p>';
        const z = Number(select.value);
        if (z) {
          const element = DATA.elements.find(item => item.z === z);
          const difference = data.average - element.massValue;
          extra += `<div class="data-group"><h4>Сравнение с табличным значением</h4><dl class="data-table"><div class="data-row"><dt>Стандартная атомная масса</dt><dd>${number(element.massValue, 4)} u</dd></div><div class="data-row"><dt>Разница с расчётом</dt><dd>${number(difference, 4)} u</dd></div></dl></div>`;
        }
        return resultMarkup(`${number(data.average, 4)} u`, `Средняя атомная масса по ${data.parts.length} изотопам`, [['Средняя масса', `${number(data.average, 4)} u`], ['Сумма долей', `${number(data.total, 3)} %`]], table + extra);
      });
    });
  }

  function fillUnitOptions() {
    const category = $('#convert-category').value;
    const group = UNIT_GROUPS[category];
    const options = Object.entries(group.units).map(([key, [label]]) => `<option value="${key}">${esc(label)}</option>`).join('');
    $('#convert-from').innerHTML = options;
    $('#convert-to').innerHTML = options;
    const keys = Object.keys(group.units);
    $('#convert-to').value = keys[1] || keys[0];
  }

  function initConverter() {
    const form = $('#convert-form');
    if (!form) return;
    $('#convert-category').innerHTML = Object.entries(UNIT_GROUPS).map(([key, group]) => `<option value="${key}">${esc(group.label)}</option>`).join('');
    fillUnitOptions();
    $('#convert-category').addEventListener('change', fillUnitOptions);
    form.addEventListener('submit', event => {
      event.preventDefault();
      showResult('#convert-result', () => {
        const category = $('#convert-category').value;
        const value = Number(String($('#convert-value').value).replace(',', '.'));
        const from = $('#convert-from').value, to = $('#convert-to').value;
        const result = convertUnit(category, value, from, to);
        const group = UNIT_GROUPS[category];
        return resultMarkup(`${number(result, 8)} ${esc(group.units[to][0])}`, `${number(value, 8)} ${esc(group.units[from][0])} → ${esc(group.units[to][0])}`, [
          ['Исходное значение', `${number(value, 8)} ${esc(group.units[from][0])}`],
          ['Результат', `${number(result, 8)} ${esc(group.units[to][0])}`]
        ], '<p class="result-note">Перевод внутри одной категории. Температура пересчитывается со сдвигом шкалы, остальные единицы — умножением на коэффициент.</p>');
      });
    });
    form.addEventListener('change', () => form.requestSubmit());
  }

  function init() {
    initTabs(); initFormulaCalculator(); initAmountCalculator(); initSolutionTools(); initPH(); initBalancer(); initIsotope();
    initIonic(); initWeakAcid(); initEmpirical(); initStoichiometry(); initAverageMass(); initConverter();
    const hash=location.hash.slice(1);
    if(hash==='tools') $('.nav-item[data-view="tools"]')?.classList.add('active');
    if(window.location.hash.startsWith('#tools/')) {
      const tool=window.location.hash.split('/')[1];
      if($(`.tool-switch[data-tool="${tool}"]`)) $(`.tool-switch[data-tool="${tool}"]`).click();
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
