(() => {
  'use strict';

  // Таблица растворимости: катионы × анионы
  // Значения: 'р' — растворим, 'н' — нерастворим, 'м' — малорастворим, 'л' — летучий/разлагается
  const solubilityCations = [
    { id: 'Na+', label: 'Na⁺', name: 'Натрий' },
    { id: 'K+', label: 'K⁺', name: 'Калий' },
    { id: 'NH4+', label: 'NH₄⁺', name: 'Аммоний' },
    { id: 'Ca2+', label: 'Ca²⁺', name: 'Кальций' },
    { id: 'Mg2+', label: 'Mg²⁺', name: 'Магний' },
    { id: 'Ba2+', label: 'Ba²⁺', name: 'Барий' },
    { id: 'Sr2+', label: 'Sr²⁺', name: 'Стронций' },
    { id: 'Ag+', label: 'Ag⁺', name: 'Серебро' },
    { id: 'Pb2+', label: 'Pb²⁺', name: 'Свинец' },
    { id: 'Cu2+', label: 'Cu²⁺', name: 'Медь(II)' },
    { id: 'Fe2+', label: 'Fe²⁺', name: 'Железо(II)' },
    { id: 'Fe3+', label: 'Fe³⁺', name: 'Железо(III)' },
    { id: 'Zn2+', label: 'Zn²⁺', name: 'Цинк' },
    { id: 'Al3+', label: 'Al³⁺', name: 'Алюминий' }
  ];

  const solubilityAnions = [
    { id: 'Cl-', label: 'Cl⁻', name: 'Хлорид' },
    { id: 'Br-', label: 'Br⁻', name: 'Бромид' },
    { id: 'I-', label: 'I⁻', name: 'Иодид' },
    { id: 'SO4^2-', label: 'SO₄²⁻', name: 'Сульфат' },
    { id: 'CO3^2-', label: 'CO₃²⁻', name: 'Карбонат' },
    { id: 'PO4^3-', label: 'PO₄³⁻', name: 'Фосфат' },
    { id: 'OH-', label: 'OH⁻', name: 'Гидроксид' },
    { id: 'NO3-', label: 'NO₃⁻', name: 'Нитрат' }
  ];

  // Матрица растворимости [катион][анион]
  const solubilityMatrix = {
    'Na+':    { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'р', 'CO3^2-': 'р', 'PO4^3-': 'р', 'OH-': 'р', 'NO3-': 'р' },
    'K+':     { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'р', 'CO3^2-': 'р', 'PO4^3-': 'р', 'OH-': 'р', 'NO3-': 'р' },
    'NH4+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'р', 'CO3^2-': 'р', 'PO4^3-': 'р', 'OH-': 'р', 'NO3-': 'р' },
    'Ca2+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'м', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'м', 'NO3-': 'р' },
    'Mg2+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'р', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' },
    'Ba2+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'н', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'м', 'NO3-': 'р' },
    'Sr2+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'м', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'м', 'NO3-': 'р' },
    'Ag+':    { 'Cl-': 'н', 'Br-': 'н', 'I-': 'н', 'SO4^2-': 'м', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' },
    'Pb2+':   { 'Cl-': 'м', 'Br-': 'м', 'I-': 'н', 'SO4^2-': 'н', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' },
    'Cu2+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'л', 'SO4^2-': 'р', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' },
    'Fe2+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'р', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' },
    'Fe3+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'л', 'SO4^2-': 'р', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' },
    'Zn2+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'р', 'CO3^2-': 'н', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' },
    'Al3+':   { 'Cl-': 'р', 'Br-': 'р', 'I-': 'р', 'SO4^2-': 'р', 'CO3^2-': 'л', 'PO4^3-': 'н', 'OH-': 'н', 'NO3-': 'р' }
  };

  // Справочник кислот: формула, название, pKa1, pKa2, тип
  const acids = [
    { formula: 'HCl', name: 'Соляная кислота', pKa1: -7, pKa2: null, type: 'сильная', category: 'галогеноводородная' },
    { formula: 'HBr', name: 'Бромоводородная кислота', pKa1: -9, pKa2: null, type: 'сильная', category: 'галогеноводородная' },
    { formula: 'HI', name: 'Иодоводородная кислота', pKa1: -10, pKa2: null, type: 'сильная', category: 'галогеноводородная' },
    { formula: 'HNO3', name: 'Азотная кислота', pKa1: -1.4, pKa2: null, type: 'сильная', category: 'оксокислота' },
    { formula: 'H2SO4', name: 'Серная кислота', pKa1: -3, pKa2: 1.92, type: 'сильная', category: 'оксокислота' },
    { formula: 'HClO4', name: 'Хлорная кислота', pKa1: -10, pKa2: null, type: 'сильная', category: 'оксокислота' },
    { formula: 'H2SO3', name: 'Сернистая кислота', pKa1: 1.81, pKa2: 7.2, type: 'слабая', category: 'оксокислота' },
    { formula: 'H3PO4', name: 'Ортофосфорная кислота', pKa1: 2.15, pKa2: 7.20, type: 'слабая', category: 'оксокислота' },
    { formula: 'H2CO3', name: 'Угольная кислота', pKa1: 6.35, pKa2: 10.33, type: 'слабая', category: 'оксокислота' },
    { formula: 'CH3COOH', name: 'Уксусная кислота', pKa1: 4.76, pKa2: null, type: 'слабая', category: 'карбоновая' },
    { formula: 'H2C2O4', name: 'Щавелевая кислота', pKa1: 1.25, pKa2: 4.27, type: 'слабая', category: 'карбоновая' },
    { formula: 'HF', name: 'Фтороводородная кислота', pKa1: 3.17, pKa2: null, type: 'слабая', category: 'галогеноводородная' },
    { formula: 'HCN', name: 'Синильная кислота', pKa1: 9.21, pKa2: null, type: 'слабая', category: 'цианистая' },
    { formula: 'H2S', name: 'Сероводород', pKa1: 7.0, pKa2: 12.9, type: 'слабая', category: 'халькогеноводородная' },
    { formula: 'H3BO3', name: 'Борная кислота', pKa1: 9.24, pKa2: null, type: 'слабая', category: 'оксокислота' }
  ];

  // Справочник оснований: формула, название, тип, растворимость
  const bases = [
    { formula: 'NaOH', name: 'Гидроксид натрия', type: 'сильное', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'KOH', name: 'Гидроксид калия', type: 'сильное', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'LiOH', name: 'Гидроксид лития', type: 'сильное', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'Ca(OH)2', name: 'Гидроксид кальция', type: 'сильное', solubility: 'малорастворим', group: 'щёлочноземельный металл' },
    { formula: 'Ba(OH)2', name: 'Гидроксид бария', type: 'сильное', solubility: 'растворим', group: 'щёлочноземельный металл' },
    { formula: 'Mg(OH)2', name: 'Гидроксид магния', type: 'сильное', solubility: 'практически нерастворим', group: 'щёлочноземельный металл' },
    { formula: 'NH3·H2O', name: 'Аммиак (водный раствор)', type: 'слабое', solubility: 'смешивается с водой', group: 'аммиак' },
    { formula: 'Al(OH)3', name: 'Гидроксид алюминия', type: 'амфотерное', solubility: 'нерастворим', group: 'постпереходный металл' },
    { formula: 'Zn(OH)2', name: 'Гидроксид цинка', type: 'амфотерное', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Fe(OH)2', name: 'Гидроксид железа(II)', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Fe(OH)3', name: 'Гидроксид железа(III)', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Cu(OH)2', name: 'Гидроксид меди(II)', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' }
  ];

  // Шкала электроотрицательности по Полингу (значения для 118 элементов)
  // null — нет данных
  const electronegativity = {
    1: 2.20, 2: null, 3: 0.98, 4: 1.57, 5: 2.04, 6: 2.55, 7: 3.04, 8: 3.44, 9: 3.98, 10: null,
    11: 0.93, 12: 1.31, 13: 1.61, 14: 1.90, 15: 2.19, 16: 2.58, 17: 3.16, 18: null,
    19: 0.82, 20: 1.00, 21: 1.36, 22: 1.54, 23: 1.63, 24: 1.66, 25: 1.55, 26: 1.83, 27: 1.88, 28: 1.91,
    29: 1.90, 30: 1.65, 31: 1.81, 32: 2.01, 33: 2.18, 34: 2.55, 35: 2.96, 36: 3.00,
    37: 0.82, 38: 0.95, 39: 1.22, 40: 1.33, 41: 1.6, 42: 2.16, 43: 1.9, 44: 2.2, 45: 2.28,
    46: 2.20, 47: 1.93, 48: 1.69, 49: 1.78, 50: 1.96, 51: 2.05, 52: 2.1, 53: 2.66, 54: 2.60,
    55: 0.79, 56: 0.89, 57: 1.10, 58: 1.12, 59: 1.13, 60: 1.14, 61: 1.13, 62: 1.17,
    63: 1.2, 64: 1.20, 65: 1.1, 66: 1.22, 67: 1.23, 68: 1.24, 69: 1.25, 70: 1.1, 71: 1.27,
    72: 1.3, 73: 1.5, 74: 2.36, 75: 1.9, 76: 2.2, 77: 2.20, 78: 2.28, 79: 2.54, 80: 2.00,
    81: 1.62, 82: 1.87, 83: 2.02, 84: 2.0, 85: 2.2, 86: 2.60,
    87: 0.7, 88: 0.9, 89: 1.1, 90: 1.3, 91: 1.5, 92: 1.38, 93: 1.36, 94: 1.28,
    95: 1.3, 96: 1.3, 97: 1.3, 98: 1.3, 99: null, 100: null, 101: null, 102: null, 103: null,
    104: null, 105: null, 106: null, 107: null, 108: null, 109: null, 110: null, 111: null,
    112: null, 113: null, 114: null, 115: null, 116: null, 117: null, 118: null
  };


  // Стандартные потенциалы восстановления относительно стандартного водородного электрода.
  // Водные растворы, 25 °C; значения приведены в вольтах.
  const standardPotentials = [
    { reaction: 'F₂ + 2e⁻ → 2F⁻', potential: 2.866 },
    { reaction: 'H₂O₂ + 2H₃O⁺ + 2e⁻ → 4H₂O', potential: 1.776 },
    { reaction: 'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O', potential: 1.507 },
    { reaction: 'Cl₂ + 2e⁻ → 2Cl⁻', potential: 1.35827 },
    { reaction: 'O₂ + 4H⁺ + 4e⁻ → 2H₂O', potential: 1.229 },
    { reaction: 'Br₂ + 2e⁻ → 2Br⁻', potential: 1.0873 },
    { reaction: 'Ag⁺ + e⁻ → Ag', potential: 0.7996 },
    { reaction: 'Fe³⁺ + e⁻ → Fe²⁺', potential: 0.771 },
    { reaction: 'I₂ + 2e⁻ → 2I⁻', potential: 0.5355 },
    { reaction: 'Cu²⁺ + 2e⁻ → Cu', potential: 0.337 },
    { reaction: '2H₃O⁺ + 2e⁻ → H₂ + 2H₂O', potential: 0.000 },
    { reaction: 'Pb²⁺ + 2e⁻ → Pb', potential: -0.1262 },
    { reaction: 'Sn²⁺ + 2e⁻ → Sn', potential: -0.1375 },
    { reaction: 'Ni²⁺ + 2e⁻ → Ni', potential: -0.257 },
    { reaction: 'Co²⁺ + 2e⁻ → Co', potential: -0.280 },
    { reaction: 'Cd²⁺ + 2e⁻ → Cd', potential: -0.4030 },
    { reaction: 'Fe²⁺ + 2e⁻ → Fe', potential: -0.447 },
    { reaction: 'Cr³⁺ + 3e⁻ → Cr', potential: -0.744 },
    { reaction: 'Zn²⁺ + 2e⁻ → Zn', potential: -0.7618 },
    { reaction: 'Al³⁺ + 3e⁻ → Al', potential: -1.662 },
    { reaction: 'Mg²⁺ + 2e⁻ → Mg', potential: -2.372 },
    { reaction: 'Na⁺ + e⁻ → Na', potential: -2.710 },
    { reaction: 'Ca²⁺ + 2e⁻ → Ca', potential: -2.868 },
    { reaction: 'K⁺ + e⁻ → K', potential: -2.931 },
    { reaction: 'Li⁺ + e⁻ → Li', potential: -3.040 }
  ];

  // Диапазоны перехода и цвета индикаторов приведены как ориентировочные справочные значения.
  const indicators = [
    { name: 'Тимоловый синий (кислая область)', range: '1,2–2,8', lowColor: 'Красный', highColor: 'Жёлтый', lowHex: '#d34b45', highHex: '#e5c747' },
    { name: 'Метиловый оранжевый', range: '3,1–4,4', lowColor: 'Красный', highColor: 'Жёлтый', lowHex: '#d34b45', highHex: '#e5c747' },
    { name: 'Бромкрезоловый зелёный', range: '3,8–5,4', lowColor: 'Жёлтый', highColor: 'Синий', lowHex: '#e5c747', highHex: '#438bd0' },
    { name: 'Метиловый красный', range: '4,2–6,3', lowColor: 'Красный', highColor: 'Жёлтый', lowHex: '#d34b45', highHex: '#e5c747' },
    { name: 'Бромкрезоловый пурпурный', range: '5,2–6,8', lowColor: 'Жёлтый', highColor: 'Пурпурный', lowHex: '#e5c747', highHex: '#9860b8' },
    { name: 'Лакмус', range: '5,0–8,0', lowColor: 'Красный', highColor: 'Синий', lowHex: '#d34b45', highHex: '#438bd0' },
    { name: 'Бромтимоловый синий', range: '6,0–7,6', lowColor: 'Жёлтый', highColor: 'Синий', lowHex: '#e5c747', highHex: '#438bd0' },
    { name: 'Феноловый красный', range: '6,8–8,4', lowColor: 'Жёлтый', highColor: 'Красный', lowHex: '#e5c747', highHex: '#d34b45' },
    { name: 'Крезоловый красный (щелочная область)', range: '7,2–8,8', lowColor: 'Жёлтый', highColor: 'Красный', lowHex: '#e5c747', highHex: '#d34b45' },
    { name: 'Тимоловый синий (щелочная область)', range: '8,0–9,6', lowColor: 'Жёлтый', highColor: 'Синий', lowHex: '#e5c747', highHex: '#438bd0' },
    { name: 'Фенолфталеин', range: '8,3–10,0', lowColor: 'Бесцветный', highColor: 'Малиновый', lowHex: '#d8dce2', highHex: '#d75d91' },
    { name: 'Ализариновый жёлтый R', range: '10,1–12,0', lowColor: 'Жёлтый', highColor: 'Оранжево-красный', lowHex: '#e5c747', highHex: '#d86a32' }
  ];

  window.ELENETARIA_REFERENCES = {
    solubility: { cations: solubilityCations, anions: solubilityAnions, matrix: solubilityMatrix },
    acids: acids,
    bases: bases,
    electronegativity: electronegativity,
    standardPotentials: standardPotentials,
    indicators: indicators
  };
})();
