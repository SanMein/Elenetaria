(() => {
  'use strict';

  // ============ ТАБЛИЦА РАСТВОРИМОСТИ ============
  const solubilityCations = [
    { id: 'Na+', label: 'Na⁺', name: 'Натрий' },
    { id: 'K+', label: 'K⁺', name: 'Калий' },
    { id: 'NH4+', label: 'NH₄⁺', name: 'Аммоний' },
    { id: 'Li+', label: 'Li⁺', name: 'Литий' },
    { id: 'Ca2+', label: 'Ca²⁺', name: 'Кальций' },
    { id: 'Mg2+', label: 'Mg²⁺', name: 'Магний' },
    { id: 'Ba2+', label: 'Ba²⁺', name: 'Барий' },
    { id: 'Sr2+', label: 'Sr²⁺', name: 'Стронций' },
    { id: 'Ag+', label: 'Ag⁺', name: 'Серебро' },
    { id: 'Pb2+', label: 'Pb²⁺', name: 'Свинец' },
    { id: 'Hg2^2+', label: 'Hg₂²⁺', name: 'Ртуть(I)' },
    { id: 'Cu2+', label: 'Cu²⁺', name: 'Медь(II)' },
    { id: 'Fe2+', label: 'Fe²⁺', name: 'Железо(II)' },
    { id: 'Fe3+', label: 'Fe³⁺', name: 'Железо(III)' },
    { id: 'Zn2+', label: 'Zn²⁺', name: 'Цинк' },
    { id: 'Al3+', label: 'Al³⁺', name: 'Алюминий' },
    { id: 'Cr3+', label: 'Cr³⁺', name: 'Хром(III)' },
    { id: 'Ni2+', label: 'Ni²⁺', name: 'Никель' },
    { id: 'Co2+', label: 'Co²⁺', name: 'Кобальт' },
    { id: 'Mn2+', label: 'Mn²⁺', name: 'Марганец' }
  ];

  const solubilityAnions = [
    { id: 'Cl-', label: 'Cl⁻', name: 'Хлорид' },
    { id: 'Br-', label: 'Br⁻', name: 'Бромид' },
    { id: 'I-', label: 'I⁻', name: 'Иодид' },
    { id: 'SO4^2-', label: 'SO₄²⁻', name: 'Сульфат' },
    { id: 'CO3^2-', label: 'CO₃²⁻', name: 'Карбонат' },
    { id: 'PO4^3-', label: 'PO₄³⁻', name: 'Фосфат' },
    { id: 'OH-', label: 'OH⁻', name: 'Гидроксид' },
    { id: 'NO3-', label: 'NO₃⁻', name: 'Нитрат' },
    { id: 'S^2-', label: 'S²⁻', name: 'Сульфид' },
    { id: 'CrO4^2-', label: 'CrO₄²⁻', name: 'Хромат' },
    { id: 'C2O4^2-', label: 'C₂O₄²⁻', name: 'Оксалат' },
    { id: 'SiO3^2-', label: 'SiO₃²⁻', name: 'Силикат' }
  ];

  const R = 'р', N = 'н', M = 'м', L = 'л';
  const solubilityMatrix = {
    'Na+':    { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': R, 'PO4^3-': R, 'OH-': R, 'NO3-': R, 'S^2-': R, 'CrO4^2-': R, 'C2O4^2-': R, 'SiO3^2-': R },
    'K+':     { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': R, 'PO4^3-': R, 'OH-': R, 'NO3-': R, 'S^2-': R, 'CrO4^2-': R, 'C2O4^2-': R, 'SiO3^2-': R },
    'NH4+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': R, 'PO4^3-': R, 'OH-': R, 'NO3-': R, 'S^2-': R, 'CrO4^2-': R, 'C2O4^2-': R, 'SiO3^2-': R },
    'Li+':    { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': M, 'PO4^3-': N, 'OH-': M, 'NO3-': R, 'S^2-': R, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Ca2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': M, 'CO3^2-': N, 'PO4^3-': N, 'OH-': M, 'NO3-': R, 'S^2-': L, 'CrO4^2-': M, 'C2O4^2-': N, 'SiO3^2-': N },
    'Mg2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': L, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Ba2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': N, 'CO3^2-': N, 'PO4^3-': N, 'OH-': M, 'NO3-': R, 'S^2-': N, 'CrO4^2-': N, 'C2O4^2-': N, 'SiO3^2-': N },
    'Sr2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': M, 'CO3^2-': N, 'PO4^3-': N, 'OH-': M, 'NO3-': R, 'S^2-': N, 'CrO4^2-': M, 'C2O4^2-': N, 'SiO3^2-': N },
    'Ag+':    { 'Cl-': N, 'Br-': N, 'I-': N, 'SO4^2-': M, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': N, 'C2O4^2-': N, 'SiO3^2-': N },
    'Pb2+':   { 'Cl-': M, 'Br-': M, 'I-': N, 'SO4^2-': N, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': N, 'C2O4^2-': N, 'SiO3^2-': N },
    'Hg2^2+': { 'Cl-': N, 'Br-': N, 'I-': N, 'SO4^2-': N, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': N, 'C2O4^2-': N, 'SiO3^2-': N },
    'Cu2+':   { 'Cl-': R, 'Br-': R, 'I-': L, 'SO4^2-': R, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Fe2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Fe3+':   { 'Cl-': R, 'Br-': R, 'I-': L, 'SO4^2-': R, 'CO3^2-': L, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': L, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Zn2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Al3+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': L, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': L, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Cr3+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': L, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': L, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Ni2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Co2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N },
    'Mn2+':   { 'Cl-': R, 'Br-': R, 'I-': R, 'SO4^2-': R, 'CO3^2-': N, 'PO4^3-': N, 'OH-': N, 'NO3-': R, 'S^2-': N, 'CrO4^2-': R, 'C2O4^2-': N, 'SiO3^2-': N }
  };

  // ============ СПРАВОЧНИК КИСЛОТ ============
  const acids = [
    { formula: 'HCl', name: 'Соляная кислота', pKa1: -7, pKa2: null, type: 'сильная', category: 'галогеноводородная' },
    { formula: 'HBr', name: 'Бромоводородная кислота', pKa1: -9, pKa2: null, type: 'сильная', category: 'галогеноводородная' },
    { formula: 'HI', name: 'Иодоводородная кислота', pKa1: -10, pKa2: null, type: 'сильная', category: 'галогеноводородная' },
    { formula: 'HNO3', name: 'Азотная кислота', pKa1: -1.4, pKa2: null, type: 'сильная', category: 'оксокислота' },
    { formula: 'H2SO4', name: 'Серная кислота', pKa1: -3, pKa2: 1.92, type: 'сильная', category: 'оксокислота' },
    { formula: 'HClO4', name: 'Хлорная кислота', pKa1: -10, pKa2: null, type: 'сильная', category: 'оксокислота' },
    { formula: 'HClO3', name: 'Хлорноватая кислота', pKa1: -1, pKa2: null, type: 'сильная', category: 'оксокислота' },
    { formula: 'HBrO4', name: 'Бромная кислота', pKa1: -2, pKa2: null, type: 'сильная', category: 'оксокислота' },
    { formula: 'HIO4', name: 'Иодная кислота', pKa1: 1.64, pKa2: null, type: 'средняя', category: 'оксокислота' },
    { formula: 'H2SeO4', name: 'Селеновая кислота', pKa1: -3, pKa2: 1.92, type: 'сильная', category: 'оксокислота' },
    { formula: 'HF', name: 'Фтороводородная кислота', pKa1: 3.17, pKa2: null, type: 'слабая', category: 'галогеноводородная' },
    { formula: 'HCN', name: 'Синильная кислота', pKa1: 9.21, pKa2: null, type: 'слабая', category: 'цианистая' },
    { formula: 'H2S', name: 'Сероводород', pKa1: 7.0, pKa2: 12.9, type: 'слабая', category: 'халькогеноводородная' },
    { formula: 'H2Se', name: 'Селеноводород', pKa1: 3.89, pKa2: 11.0, type: 'слабая', category: 'халькогеноводородная' },
    { formula: 'H2Te', name: 'Теллуроводород', pKa1: 2.64, pKa2: 11.0, type: 'слабая', category: 'халькогеноводородная' },
    { formula: 'H3PO4', name: 'Ортофосфорная кислота', pKa1: 2.15, pKa2: 7.20, type: 'слабая', category: 'оксокислота' },
    { formula: 'H3PO3', name: 'Фосфористая кислота', pKa1: 1.3, pKa2: 6.7, type: 'слабая', category: 'оксокислота' },
    { formula: 'H3BO3', name: 'Борная кислота', pKa1: 9.24, pKa2: null, type: 'слабая', category: 'оксокислота' },
    { formula: 'H2CO3', name: 'Угольная кислота', pKa1: 6.35, pKa2: 10.33, type: 'слабая', category: 'оксокислота' },
    { formula: 'H2SO3', name: 'Сернистая кислота', pKa1: 1.81, pKa2: 7.2, type: 'слабая', category: 'оксокислота' },
    { formula: 'HNO2', name: 'Азотистая кислота', pKa1: 3.35, pKa2: null, type: 'слабая', category: 'оксокислота' },
    { formula: 'HClO', name: 'Хлорноватистая кислота', pKa1: 7.53, pKa2: null, type: 'слабая', category: 'оксокислота' },
    { formula: 'HBrO', name: 'Бромноватистая кислота', pKa1: 8.69, pKa2: null, type: 'слабая', category: 'оксокислота' },
    { formula: 'HIO', name: 'Иодноватистая кислота', pKa1: 10.8, pKa2: null, type: 'слабая', category: 'оксокислота' },
    { formula: 'H2CrO4', name: 'Хромовая кислота', pKa1: -0.8, pKa2: 6.5, type: 'средняя', category: 'оксокислота' },
    { formula: 'H2SiO3', name: 'Кремниевая кислота', pKa1: 9.84, pKa2: 13.2, type: 'слабая', category: 'оксокислота' },
    { formula: 'CH3COOH', name: 'Уксусная кислота', pKa1: 4.76, pKa2: null, type: 'слабая', category: 'карбоновая' },
    { formula: 'HCOOH', name: 'Муравьиная кислота', pKa1: 3.75, pKa2: null, type: 'слабая', category: 'карбоновая' },
    { formula: 'C2H5COOH', name: 'Пропионовая кислота', pKa1: 4.87, pKa2: null, type: 'слабая', category: 'карбоновая' },
    { formula: 'C3H7COOH', name: 'Масляная кислота', pKa1: 4.82, pKa2: null, type: 'слабая', category: 'карбоновая' },
    { formula: 'H2C2O4', name: 'Щавелевая кислота', pKa1: 1.25, pKa2: 4.27, type: 'слабая', category: 'карбоновая' },
    { formula: 'HOOC-CH2-COOH', name: 'Малоновая кислота', pKa1: 2.83, pKa2: 5.69, type: 'слабая', category: 'карбоновая' },
    { formula: 'HOOC-CH2-CH2-COOH', name: 'Янтарная кислота', pKa1: 4.21, pKa2: 5.64, type: 'слабая', category: 'карбоновая' },
    { formula: 'C6H5COOH', name: 'Бензойная кислота', pKa1: 4.20, pKa2: null, type: 'слабая', category: 'ароматическая' },
    { formula: 'C6H5OH', name: 'Фенол', pKa1: 9.95, pKa2: null, type: 'слабая', category: 'фенол' },
    { formula: 'CCl3COOH', name: 'Трихлоруксусная кислота', pKa1: 0.7, pKa2: null, type: 'средняя', category: 'карбоновая' }
  ];

  // ============ СПРАВОЧНИК ОСНОВАНИЙ ============
  const bases = [
    { formula: 'NaOH', name: 'Гидроксид натрия', type: 'сильное', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'KOH', name: 'Гидроксид калия', type: 'сильное', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'RbOH', name: 'Гидроксид рубидия', type: 'сильное', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'CsOH', name: 'Гидроксид цезия', type: 'сильное', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'LiOH', name: 'Гидроксид лития', type: 'слабое', solubility: 'растворим', group: 'щелочной металл' },
    { formula: 'Ba(OH)2', name: 'Гидроксид бария', type: 'сильное', solubility: 'растворим', group: 'щёлочноземельный металл' },
    { formula: 'Sr(OH)2', name: 'Гидроксид стронция', type: 'среднее', solubility: 'малорастворим', group: 'щёлочноземельный металл' },
    { formula: 'Ca(OH)2', name: 'Гидроксид кальция', type: 'слабое', solubility: 'малорастворим', group: 'щёлочноземельный металл' },
    { formula: 'Mg(OH)2', name: 'Гидроксид магния', type: 'слабое', solubility: 'нерастворим', group: 'щёлочноземельный металл' },
    { formula: 'Be(OH)2', name: 'Гидроксид бериллия', type: 'амфотерное', solubility: 'нерастворим', group: 'щёлочноземельный металл' },
    { formula: 'NH3·H2O', name: 'Гидроксид аммония', type: 'слабое', solubility: 'растворим', group: 'аммиак' },
    { formula: 'N2H4·H2O', name: 'Гидрат гидразина', type: 'слабое', solubility: 'растворим', group: 'амин' },
    { formula: 'Fe(OH)2', name: 'Гидроксид железа(II)', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Fe(OH)3', name: 'Гидроксид железа(III)', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Cu(OH)2', name: 'Гидроксид меди(II)', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Zn(OH)2', name: 'Гидроксид цинка', type: 'амфотерное', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Ni(OH)2', name: 'Гидроксид никеля', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Co(OH)2', name: 'Гидроксид кобальта', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Mn(OH)2', name: 'Гидроксид марганца(II)', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Cr(OH)3', name: 'Гидроксид хрома(III)', type: 'амфотерное', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'AgOH', name: 'Гидроксид серебра', type: 'слабое', solubility: 'нерастворим', group: 'переходный металл' },
    { formula: 'Al(OH)3', name: 'Гидроксид алюминия', type: 'амфотерное', solubility: 'нерастворим', group: 'постпереходный металл' },
    { formula: 'Ga(OH)3', name: 'Гидроксид галлия', type: 'амфотерное', solubility: 'нерастворим', group: 'постпереходный металл' },
    { formula: 'In(OH)3', name: 'Гидроксид индия', type: 'амфотерное', solubility: 'нерастворим', group: 'постпереходный металл' },
    { formula: 'Sn(OH)2', name: 'Гидроксид олова(II)', type: 'амфотерное', solubility: 'нерастворим', group: 'постпереходный металл' },
    { formula: 'Pb(OH)2', name: 'Гидроксид свинца(II)', type: 'амфотерное', solubility: 'нерастворим', group: 'постпереходный металл' }
  ];

  // ============ ШКАЛА ЭЛЕКТРООТРИЦАТЕЛЬНОСТИ (Полинг) ============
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

  // ============ СТАНДАРТНЫЕ ЭЛЕКТРОДНЫЕ ПОТЕНЦИАЛЫ ============
  const electrodePotentials = [
    { halfReaction: 'Li⁺ + e⁻ → Li', E: -3.04 },
    { halfReaction: 'K⁺ + e⁻ → K', E: -2.93 },
    { halfReaction: 'Ba²⁺ + 2e⁻ → Ba', E: -2.90 },
    { halfReaction: 'Ca²⁺ + 2e⁻ → Ca', E: -2.87 },
    { halfReaction: 'Na⁺ + e⁻ → Na', E: -2.71 },
    { halfReaction: 'Mg²⁺ + 2e⁻ → Mg', E: -2.37 },
    { halfReaction: 'Al³⁺ + 3e⁻ → Al', E: -1.66 },
    { halfReaction: 'Mn²⁺ + 2e⁻ → Mn', E: -1.18 },
    { halfReaction: 'Zn²⁺ + 2e⁻ → Zn', E: -0.76 },
    { halfReaction: 'Cr³⁺ + 3e⁻ → Cr', E: -0.74 },
    { halfReaction: 'Fe²⁺ + 2e⁻ → Fe', E: -0.44 },
    { halfReaction: 'Cd²⁺ + 2e⁻ → Cd', E: -0.40 },
    { halfReaction: 'Co²⁺ + 2e⁻ → Co', E: -0.28 },
    { halfReaction: 'Ni²⁺ + 2e⁻ → Ni', E: -0.25 },
    { halfReaction: 'Sn²⁺ + 2e⁻ → Sn', E: -0.14 },
    { halfReaction: 'Pb²⁺ + 2e⁻ → Pb', E: -0.13 },
    { halfReaction: '2H⁺ + 2e⁻ → H₂', E: 0.00 },
    { halfReaction: 'Cu²⁺ + 2e⁻ → Cu', E: 0.34 },
    { halfReaction: 'I₂ + 2e⁻ → 2I⁻', E: 0.54 },
    { halfReaction: 'Fe³⁺ + e⁻ → Fe²⁺', E: 0.77 },
    { halfReaction: 'Ag⁺ + e⁻ → Ag', E: 0.80 },
    { halfReaction: 'Hg₂²⁺ + 2e⁻ → 2Hg', E: 0.79 },
    { halfReaction: 'Br₂ + 2e⁻ → 2Br⁻', E: 1.07 },
    { halfReaction: 'O₂ + 4H⁺ + 4e⁻ → 2H₂O', E: 1.23 },
    { halfReaction: 'Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O', E: 1.33 },
    { halfReaction: 'Cl₂ + 2e⁻ → 2Cl⁻', E: 1.36 },
    { halfReaction: 'Au³⁺ + 3e⁻ → Au', E: 1.50 },
    { halfReaction: 'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O', E: 1.51 },
    { halfReaction: 'H₂O₂ + 2H⁺ + 2e⁻ → 2H₂O', E: 1.78 },
    { halfReaction: 'S₂O₈²⁻ + 2e⁻ → 2SO₄²⁻', E: 2.01 },
    { halfReaction: 'F₂ + 2e⁻ → 2F⁻', E: 2.87 }
  ];

  // ============ КИСЛОТНО-ОСНОВНЫЕ ИНДИКАТОРЫ ============
  const indicators = [
    { name: 'Тимоловый синий', formula: 'C₂₇H₃₀O₅S', acidColor: 'красный', baseColor: 'жёлтый', pHMin: 1.2, pHMax: 2.8 },
    { name: 'Метиловый оранжевый', formula: 'C₁₄H₁₄N₃NaO₃S', acidColor: 'красный', baseColor: 'жёлтый', pHMin: 3.1, pHMax: 4.4 },
    { name: 'Метиловый красный', formula: 'C₁₅H₁₅N₃O₂', acidColor: 'красный', baseColor: 'жёлтый', pHMin: 4.4, pHMax: 6.2 },
    { name: 'Лакмус', formula: 'смесь', acidColor: 'красный', baseColor: 'синий', pHMin: 5.0, pHMax: 8.0 },
    { name: 'Бромтимоловый синий', formula: 'C₂₇H₂₈Br₂O₅S', acidColor: 'жёлтый', baseColor: 'синий', pHMin: 6.0, pHMax: 7.6 },
    { name: 'Фенолфталеин', formula: 'C₂₀H₁₄O₄', acidColor: 'беспл.', baseColor: 'малиновый', pHMin: 8.2, pHMax: 10.0 },
    { name: 'Тимолфталеин', formula: 'C₂₈H₃₀O₄', acidColor: 'беспл.', baseColor: 'синий', pHMin: 9.3, pHMax: 10.5 },
    { name: 'Алиizarин жёлтый R', formula: 'C₁₅H₁₀N₂O₅', acidColor: 'жёлтый', baseColor: 'красный', pHMin: 10.1, pHMax: 12.0 },
    { name: 'Нитразин жёлтый', formula: 'C₁₄H₉N₃O₅', acidColor: 'беспл.', baseColor: 'красный', pHMin: 11.0, pHMax: 13.0 }
  ];

  // ============ СВОДНАЯ ТАБЛИЦА ИЗОТОПОВ ============
  const isotopesSummary = [
    { z: 1, symbol: 'H', name: 'Водород', isotopes: '¹H (99.985%), ²H (0.015%), ³H (радиоакт.)' },
    { z: 2, symbol: 'He', name: 'Гелий', isotopes: '³He (0.0002%), ⁴He (99.9998%)' },
    { z: 3, symbol: 'Li', name: 'Литий', isotopes: '⁶Li (7.59%), ⁷Li (92.41%)' },
    { z: 4, symbol: 'Be', name: 'Бериллий', isotopes: '⁹Be (100%)' },
    { z: 5, symbol: 'B', name: 'Бор', isotopes: '¹⁰B (19.9%), ¹¹B (80.1%)' },
    { z: 6, symbol: 'C', name: 'Углерод', isotopes: '¹²C (98.93%), ¹³C (1.07%), ¹⁴C (радиоакт.)' },
    { z: 7, symbol: 'N', name: 'Азот', isotopes: '¹⁴N (99.636%), ¹⁵N (0.364%)' },
    { z: 8, symbol: 'O', name: 'Кислород', isotopes: '¹⁶O (99.757%), ¹⁷O (0.038%), ¹⁸O (0.205%)' },
    { z: 9, symbol: 'F', name: 'Фтор', isotopes: '¹⁹F (100%)' },
    { z: 10, symbol: 'Ne', name: 'Неон', isotopes: '²⁰Ne (90.48%), ²¹Ne (0.27%), ²²Ne (9.25%)' },
    { z: 11, symbol: 'Na', name: 'Натрий', isotopes: '²³Na (100%)' },
    { z: 12, symbol: 'Mg', name: 'Магний', isotopes: '²⁴Mg (78.99%), ²⁵Mg (10.00%), ²⁶Mg (11.01%)' },
    { z: 13, symbol: 'Al', name: 'Алюминий', isotopes: '²⁷Al (100%)' },
    { z: 14, symbol: 'Si', name: 'Кремний', isotopes: '²⁸Si (92.223%), ²⁹Si (4.685%), ³⁰Si (3.092%)' },
    { z: 15, symbol: 'P', name: 'Фосфор', isotopes: '³¹P (100%)' },
    { z: 16, symbol: 'S', name: 'Сера', isotopes: '³²S (94.99%), ³³S (0.75%), ³⁴S (4.25%), ³⁶S (0.01%)' },
    { z: 17, symbol: 'Cl', name: 'Хлор', isotopes: '³⁵Cl (75.76%), ³⁷Cl (24.24%)' },
    { z: 18, symbol: 'Ar', name: 'Аргон', isotopes: '³⁶Ar (0.3336%), ³⁸Ar (0.0629%), ⁴⁰Ar (99.6035%)' },
    { z: 19, symbol: 'K', name: 'Калий', isotopes: '³⁹K (93.2581%), ⁴⁰K (0.0117%, радиоакт.), ⁴¹K (6.7302%)' },
    { z: 20, symbol: 'Ca', name: 'Кальций', isotopes: '⁴⁰Ca (96.941%), ⁴²Ca (0.647%), ⁴³Ca (0.135%), ⁴⁴Ca (2.086%), ⁴⁶Ca (0.004%), ⁴⁸Ca (0.187%)' },
    { z: 26, symbol: 'Fe', name: 'Железо', isotopes: '⁵⁴Fe (5.845%), ⁵⁶Fe (91.754%), ⁵⁷Fe (2.119%), ⁵⁸Fe (0.282%)' },
    { z: 29, symbol: 'Cu', name: 'Медь', isotopes: '⁶³Cu (69.15%), ⁶⁵Cu (30.85%)' },
    { z: 30, symbol: 'Zn', name: 'Цинк', isotopes: '⁶⁴Zn (49.17%), ⁶⁶Zn (27.73%), ⁶⁷Zn (4.04%), ⁶⁸Zn (18.45%), ⁷⁰Zn (0.61%)' },
    { z: 47, symbol: 'Ag', name: 'Серебро', isotopes: '¹⁰⁷Ag (51.839%), ¹⁰⁹Ag (48.161%)' },
    { z: 50, symbol: 'Sn', name: 'Олово', isotopes: '¹¹²Sn–¹²⁴Sn (10 стабильных изотопов)' },
    { z: 53, symbol: 'I', name: 'Иод', isotopes: '¹²⁷I (100%)' },
    { z: 79, symbol: 'Au', name: 'Золото', isotopes: '¹⁹⁷Au (100%)' },
    { z: 80, symbol: 'Hg', name: 'Ртуть', isotopes: '¹⁹⁶Hg–²⁰⁴Hg (7 стабильных изотопов)' },
    { z: 82, symbol: 'Pb', name: 'Свинец', isotopes: '²⁰⁴Pb (1.4%), ²⁰⁶Pb (24.1%), ²⁰⁷Pb (22.1%), ²⁰⁸Pb (52.4%)' },
    { z: 92, symbol: 'U', name: 'Уран', isotopes: '²³⁴U (0.0054%), ²³⁵U (0.7204%), ²³⁸U (99.2742%)' }
  ];

  window.ELENETARIA_REFERENCES = {
    solubility: { cations: solubilityCations, anions: solubilityAnions, matrix: solubilityMatrix },
    acids: acids,
    bases: bases,
    electronegativity: electronegativity,
    electrodePotentials: electrodePotentials,
    indicators: indicators,
    isotopesSummary: isotopesSummary
  };
})();
