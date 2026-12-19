(() => {
  'use strict';

  const KEY = 'elenetaria:language';
  const params = new URLSearchParams(location.search);
  let language = params.get('lang') === 'en' ? 'en' : params.get('lang') === 'ru' ? 'ru' : null;
  try {
    if (!language) language = localStorage.getItem(KEY) === 'en' ? 'en' : 'ru';
  } catch { language = language || 'ru'; }

  document.documentElement.lang = language;
  document.documentElement.dataset.language = language;

  const dictionary = {
    'Перейти к содержимому':'Skip to content',
    'Анонс':'Announcement',
    'Проектируется отдельная химическая лаборатория с вычислительным движком и конструкторами для расчётов, химических законов, растворов и реакций.':'A separate chemistry laboratory is being designed. It will include a calculation engine and tools for chemical laws, solutions and reactions.',
    'Подробнее':'Details',
    'Что планируется:':'Planned modules:',
    'Движок вычислительных инструментов для расчётов по формулам и законам химии':'A calculation engine for chemical formulas and laws',
    'Конструкторы для построения уравнений реакций и расчёта стехиометрии':'Tools for building reaction equations and performing stoichiometric calculations',
    'Модули работы с растворами: концентрация, разбавление, pH':'Solution modules: concentration, dilution and pH',
    'База знаний о химических реакциях и их классификация':'A reference collection of chemical reactions and their classification',
    'Статус: проектирование. Состав и выпуск модулей будут определены отдельной дорожной картой.':'Status: design phase. Modules and release schedule will be specified in a separate roadmap.',
    'Проект на базе искусственного интеллекта: ассистент для изучения химии, разбора задач и объяснения расчётов.':'An artificial intelligence project: an assistant for learning chemistry, solving problems and explaining calculations.',
    'Ориентир: ближе к версии 0.6.':'Target: closer to version 0.6.',
    'Щелочной металл':'Alkali metal',
    'Щёлочноземельный металл':'Alkaline earth metal',
    'Переходный металл':'Transition metal',
    'Постпереходный металл':'Post-transition metal',
    'Полуметалл':'Metalloid',
    'Неметалл':'Nonmetal',
    'Галоген':'Halogen',
    'Благородный газ':'Noble gas',
    'Лантаноид':'Lanthanide',
    'Актиноид':'Actinide',
    'ЩЕЛОЧНОЙ МЕТАЛЛ':'ALKALI METAL',
    'ЩЁЛОЧНОЗЕМЕЛЬНЫЙ МЕТАЛЛ':'ALKALINE EARTH METAL',
    'ПЕРЕХОДНЫЙ МЕТАЛЛ':'TRANSITION METAL',
    'ПОСТПЕРЕХОДНЫЙ МЕТАЛЛ':'POST-TRANSITION METAL',
    'ПОЛУМЕТАЛЛ':'METALLOID',
    'НЕМЕТАЛЛ':'NONMETAL',
    'ГАЛОГЕН':'HALOGEN',
    'БЛАГОРОДНЫЙ ГАЗ':'NOBLE GAS',
    'ЛАНТАНОИД':'LANTHANIDE',
    'АКТИНОИД':'ACTINIDE',
    'S-БЛОК':'S BLOCK',
    'P-БЛОК':'P BLOCK',
    'D-БЛОК':'D BLOCK',
    'F-БЛОК':'F BLOCK',
    'ПЕРИОД':'PERIOD',
    'АТОМНЫЙ НОМЕР':'ATOMIC NUMBER',
    'сильное':'strong',
    'слабое':'weak',
    'амфотерное':'amphoteric',
    'Гидроксид':'Hydroxide',
    'Аммиак (водный раствор)':'Aqueous ammonia',
    'малорастворим':'slightly soluble',
    'практически нерастворим':'practically insoluble',
    'смешивается с водой':'miscible with water',
    'протонов в ядре. В нейтральном атоме число электронов равно числу протонов.':'protons in the nucleus. In a neutral atom, the number of electrons equals the number of protons.',
    'РАЗДЕЛЫ':'SECTIONS',
    'Разделы':'Sections',
    'МОЁ':'MY ITEMS',
    'Моё':'My items',
    'Справочник элементов · 1–118':'Element reference · 1–118',
    'Обзор':'Overview',
    'Периодическая система':'Periodic table',
    'Сравнение':'Comparison',
    'Конструктор соединений':'Compound builder',
    'Инструменты':'Tools',
    'Практика':'Practice',
    'Справочник':'Reference guide',
    'Таблицы':'Tables',
    'Избранные элементы':'Favourite elements',
    'Работает офлайн':'Available offline',
    'После первого открытия':'After the first visit',
    'Каталог':'Catalogue',
    'Семейство оформления':'Theme family',
    'Вольфрам':'Tungsten',
    'Уран':'Uranium',
    'Золото':'Gold',
    'Серебро':'Silver',
    'Медь':'Copper',
    'Открыть меню':'Open menu',
    'Найти элемент…':'Find an element…',
    'Открыть практику':'Open practice',
    'Переключить язык интерфейса':'Switch interface language',
    'Английская версия':'English version',
    'Русская версия':'Russian version',
    'С чего начать':'Getting started',
    'Просматривай и изучай':'Browse and study',
    'Периодическую таблицу: от водорода до оганесона':'the periodic table, from hydrogen to oganesson',
    'Открывай карточки элементов, смотри, как устроен атом, сравнивай вещества и проверяй себя в коротких заданиях. После первого запуска работает даже без интернета.':'Open element records, examine atomic structure, compare substances and test your knowledge. After the first visit, the application also works offline.',
    'элементов':'elements',
    'Структура':'Structure',
    'периодов таблицы':'periods',
    'Классификация':'Classification',
    'групп элементов':'element groups',
    'химических инструментов':'chemistry tools',
    'Интерактивный каталог':'Interactive catalogue',
    'Периодическая':'Periodic',
    'система':'table',
    'Все 118 элементов в единой таблице. Фильтруй по группам, ищи по символу и открывай подробные карточки.':'All 118 elements in one table. Filter by group, search by symbol and open detailed element records.',
    'Открыть таблицу':'Open table',
    'Строение вещества':'Atomic structure',
    'Модель атома':'Atomic model',
    'Протоны, нейтроны, электронные оболочки и конфигурации.':'Protons, neutrons, electron shells and configurations.',
    'Выбрать элемент':'Select an element',
    'Закрепление':'Practice',
    'Проверь знания':'Test your knowledge',
    'Небольшие задания по символам, номерам и периодическим закономерностям.':'Short exercises on symbols, atomic numbers and periodic trends.',
    'Перейти к практике':'Go to practice',
    'Для начала':'Start here',
    'Элементы для начала':'Elements to explore',
    'Вся таблица':'Full table',
    'Элементы 1–118':'Elements 1–118',
    'система.':'table.',
    'Нажми на ячейку, чтобы открыть карточку: свойства, строение атома и история открытия.':'Select a cell to open an element record with its properties, atomic structure and discovery history.',
    'элементов в таблице':'elements in the table',
    'Избранное':'Favourites',
    'Сбросить фильтры':'Reset filters',
    'Семейство':'Category',
    'Все категории':'All categories',
    'Щелочные металлы':'Alkali metals',
    'Щёлочноземельные металлы':'Alkaline earth metals',
    'Переходные металлы':'Transition metals',
    'Постпереходные металлы':'Post-transition metals',
    'Полуметаллы':'Metalloids',
    'Неметаллы':'Nonmetals',
    'Галогены':'Halogens',
    'Благородные газы':'Noble gases',
    'Лантаноиды':'Lanthanides',
    'Актиноиды':'Actinides',
    'Блок':'Block',
    'Все блоки':'All blocks',
    'Состояние (20 °C)':'State (20 °C)',
    'Любое состояние':'Any state',
    'Твёрдое':'Solid',
    'Жидкость':'Liquid',
    'Газ':'Gas',
    'Не установлено':'Unknown',
    'Кристаллическая решётка':'Crystal structure',
    'Любая решётка':'Any structure',
    'Радиоактивность':'Radioactivity',
    'Все элементы':'All elements',
    'Без радиоактивных изотопов в записи':'No radioactive isotopes listed',
    'С указанным периодом полураспада':'Half-life available',
    'Фильтры применяются вместе':'Filters are combined',
    'Лантаноиды и актиноиды вынесены отдельно, чтобы таблица не разъезжалась':'Lanthanides and actinides are displayed separately for clarity.',
    'Нажми на ячейку ·':'Select a cell ·',
    'открыть ·':'open ·',
    'закрыть':'close',
    'Добавь до трёх элементов и сравни их положение в таблице, строение атома и физические свойства.':'Add up to three elements to compare their position, atomic structure and physical properties.',
    'Набор сравнения':'Comparison set',
    'Выбери элементы в таблице или через поиск':'Select elements in the table or use search',
    'Добавить элемент…':'Add an element…',
    'Конструктор':'Builder',
    'соединений.':'compounds.',
    'Выбери два элемента и их степени окисления — получится Формула простого бинарного соединения.':'Select two elements and their oxidation states to construct a simple binary formula.',
    'Исходные данные':'Input data',
    'Два элемента':'Two elements',
    'Элемент A':'Element A',
    'Элемент B':'Element B',
    'Степень окисления':'Oxidation state',
    'Составить формулу':'Build formula',
    'Примеры':'Examples',
    'Результат':'Result',
    'Выбери два элемента — подберу формулу.':'Select two elements to calculate the formula.',
    'Нужны степени окисления с разными знаками: например, +1 у натрия и −1 у хлора. Индексы я подберу сам.':'The oxidation states must have opposite signs, for example +1 for sodium and −1 for chlorine. Subscripts are calculated automatically.',
    'Как это считается':'Calculation method',
    'Суммарный заряд формулы равен нулю.':'The total charge of the formula is zero.',
    'Индексы подбираются так, чтобы положительный и отрицательный заряды уравновесились.':'Subscripts are selected to balance positive and negative charges.',
    'Расчёты':'Calculations',
    'Химические':'Chemical',
    'инструменты.':'tools.',
    'Молярная масса':'Molar mass',
    'По формуле вещества':'From a chemical formula',
    'Количество вещества':'Amount of substance',
    'Масса, моли и частицы':'Mass, moles and particles',
    'Растворы':'Solutions',
    'Молярность и разбавление':'Molarity and dilution',
    'Кислотность pH':'Acidity (pH)',
    'Для разбавленных растворов':'For dilute solutions',
    'Балансировка реакций':'Reaction balancing',
    'Коэффициенты в уравнении':'Equation coefficients',
    'Изотопный состав':'Isotopic composition',
    'Протоны, нейтроны, электроны':'Protons, neutrons and electrons',
    'Ионные уравнения':'Ionic equations',
    'Полное и сокращённое':'Complete and net ionic equations',
    'pH слабой кислоты':'Weak-acid pH',
    'Через константу Ka':'Using the Ka constant',
    'Эмпирическая формула':'Empirical formula',
    'По массовым долям':'From mass fractions',
    'Стехиометрия':'Stoichiometry',
    'Ограничивающий реагент и выход':'Limiting reagent and yield',
    'Средняя атомная масса':'Average atomic mass',
    'По изотопному составу':'From isotopic composition',
    'Конвертер единиц':'Unit converter',
    'Масса, объём, давление…':'Mass, volume, pressure…',
    'Молярная масса вещества':'Molar mass of a substance',
    'Введи формулу — можно со скобками и кристаллогидратами.':'Enter a formula. Parentheses and hydrates are supported.',
    'Формула ВЕЩЕСТВА':'CHEMICAL FORMULA',
    'Рассчитать':'Calculate',
    'Результат появится здесь':'The result will appear here',
    'Формула разберётся на элементы и индексы.':'The formula will be parsed into elements and subscripts.',
    'Переведи массу в моли и число частиц — или обратно.':'Convert mass to moles and number of particles, or the other way around.',
    'Формула':'Formula',
    'Известное значение':'Known value',
    'Единица измерения':'Unit',
    'Масса, г':'Mass, g',
    'Количество, моль':'Amount, mol',
    'Число частиц':'Number of particles',
    'Объём идеального газа, л (н.у.)':'Ideal gas volume, L (STP)',
    'Пересчитать':'Convert',
    'Введи исходные данные':'Enter input data',
    'Растворы и концентрация':'Solutions and concentration',
    'Молярная концентрация и разбавление по формуле C₁V₁ = C₂V₂.':'Molar concentration and dilution using C₁V₁ = C₂V₂.',
    'Молярная концентрация':'Molar concentration',
    'Количество вещества, моль':'Amount of substance, mol',
    'Объём раствора':'Solution volume',
    'Единица объёма':'Volume unit',
    'Найти концентрацию':'Calculate concentration',
    'Разбавление раствора':'Solution dilution',
    'НАЧАЛЬНАЯ КОНЦЕНТРАЦИЯ, моль/л':'INITIAL CONCENTRATION, mol/L',
    'ВЗЯТЫЙ ОБЪЁМ, мл':'VOLUME TAKEN, mL',
    'ЦЕЛЕВАЯ КОНЦЕНТРАЦИЯ, моль/л':'TARGET CONCENTRATION, mol/L',
    'Найти итоговый объём':'Calculate final volume',
    'Считаем, что при разбавлении количество вещества не меняется, а объёмы просто складываются. В реальности при смешении объём может немного меняться.':'The amount of solute is assumed to remain constant during dilution. Volumes are treated as additive; actual mixed volumes may differ slightly.',
    'Расчёт pH и pOH':'pH and pOH calculation',
    'Оценка кислотности для разбавленных растворов сильных одноосновных кислот и оснований.':'Estimate pH for dilute solutions of strong monoprotic acids and bases.',
    'Тип раствора':'Solution type',
    'Сильная одноосновная кислота':'Strong monoprotic acid',
    'Сильное однокислотное основание':'Strong monobasic base',
    'КОНЦЕНТРАЦИЯ, моль/л':'CONCENTRATION, mol/L',
    'Рассчитать pH':'Calculate pH',
    'Балансировка химических реакций':'Chemical reaction balancing',
    'Введи реагенты и продукты без коэффициентов, раздели их стрелкой или знаком равенства.':'Enter reactants and products without coefficients; separate them with an arrow or an equals sign.',
    'Уравнение реакции':'Reaction equation',
    'Уравнять':'Balance',
    'Горение пропана':'Propane combustion',
    'Здесь появится уравнение с коэффициентами':'The balanced equation will appear here',
    'Модуль подбирает целые коэффициенты так, чтобы число атомов каждого элемента совпало слева и справа. Он не проверяет, идёт ли реакция на самом деле, и не разбирает электронный баланс ОВР.':'The module selects integer coefficients so that each element has the same number of atoms on both sides. It does not predict whether the reaction occurs or perform redox electron balancing.',
    'Изотопный калькулятор':'Isotope calculator',
    'Выбери элемент и массовое число — получится состав атома или иона.':'Select an element and mass number to calculate the composition of an atom or ion.',
    'Химический элемент':'Chemical element',
    'Массовое число A':'Mass number A',
    'Заряд иона':'Ion charge',
    '0 · нейтральный атом':'0 · neutral atom',
    'Рассчитать состав':'Calculate composition',
    'Состав изотопа появится здесь':'Isotope composition will appear here',
    'Число частиц считается по Z, A и заряду. Калькулятор не проверяет, устойчив ли изотоп и существует ли он вообще.':'Particle counts are calculated from Z, A and charge. The calculator does not determine whether an isotope is stable or experimentally known.',
    'Молекулярное уравнение превращается в полное и сокращённое ионное — с зарядами ионов.':'Convert a molecular equation into complete and net ionic equations with ion charges.',
    'Молекулярное уравнение':'Molecular equation',
    'Показать ионы':'Show ions',
    'Здесь появятся полное и сокращённое уравнения':'The complete and net ionic equations will appear here',
    'Расчёт по константе диссоциации Ka с квадратным уравнением, а не по упрощённой формуле.':'Calculate using the dissociation constant Ka and a quadratic equation rather than a simplified approximation.',
    'Кислота':'Acid',
    'Ka, моль/л':'Ka, mol/L',
    'Концентрация, моль/л':'Concentration, mol/L',
    'По массовым долям элементов находят простейшую формулу вещества.':'Determine the empirical formula from the mass fractions of its elements.',
    'Массовые доли, % — по одному элементу в строке или через точку с запятой':'Mass fractions, % — one element per line or separated by semicolons',
    'Найти формулу':'Calculate formula',
    'Практические задания':'Exercises',
    'Справочные таблицы':'Reference tables',
    'Таблицы и справочники.':'Tables and reference data.',
    'Растворимость':'Solubility',
    'Кислоты':'Acids',
    'Основания':'Bases',
    'Электроотрицательность':'Electronegativity',
    'Электродные потенциалы':'Electrode potentials',
    'Индикаторы':'Indicators',
    'Изотопы':'Isotopes',
    'Таблица растворимости':'Solubility table',
    'Растворимость солей в воде при 20–25 °C.':'Solubility of salts in water at 20–25 °C.',
    'растворим':'soluble',
    'нерастворим':'insoluble',
    'малорастворим':'slightly soluble',
    'разлагается':'decomposes',
    'Справочник кислот':'Acid reference',
    'Основные кислоты с константами диссоциации pKa при 25 °C.':'Selected acids with dissociation constants pKa at 25 °C.',
    'Название':'Name',
    'Тип':'Type',
    'Категория':'Category',
    'Справочник оснований':'Base reference',
    'Гидроксиды металлов и аммиак: сила, растворимость, принадлежность к группе.':'Metal hydroxides and ammonia: strength, solubility and group.',
    'Шкала электроотрицательности':'Electronegativity scale',
    'Значения по Полингу. Чем выше значение, тем сильнее атом притягивает электроны.':'Pauling scale values. Higher values indicate a stronger attraction for electrons.',
    'Стандартные электродные потенциалы':'Standard electrode potentials',
    'Потенциалы стандартных полуреакций восстановления относительно стандартного водородного электрода. Водные растворы, 25 °C, стандартные состояния.':'Standard reduction potentials relative to the standard hydrogen electrode. Aqueous solutions, 25 °C, standard states.',
    'Полуреакция восстановления':'Reduction half-reaction',
    'Чем положительнее E°, тем легче протекает восстановление соответствующей формы окислителя в стандартных условиях. Значения не следует переносить на другие температуры, концентрации и растворители без пересчёта.':'The more positive E° is, the more favourable the reduction under standard conditions. Values must not be applied to other temperatures, concentrations or solvents without recalculation.',
    'Кислотно-основные индикаторы':'Acid–base indicators',
    'Ориентировочные интервалы изменения окраски в водном растворе. Фактический переход зависит от состава среды и условий измерения.':'Approximate colour-transition ranges in aqueous solution. The observed transition depends on solution composition and measurement conditions.',
    'Индикатор':'Indicator',
    'Интервал pH':'pH range',
    'Цвет в кислой форме':'Colour in acidic form',
    'Цвет в основной форме':'Colour in basic form',
    'Сводная таблица изотопов':'Isotope summary table',
    'Изотопы и значения относительной распространённости из локальных карточек элементов. Для радиоактивных элементов без естественной изотопной доли приводятся только имеющиеся массовые числа.':'Isotopes and relative abundances from the local element records. For radioactive elements without natural abundance data, only listed mass numbers are shown.',
    'Распространённость указана в атомных процентах. Пустое значение означает, что доля изотопа в используемой справочной записи не установлена.':'Abundance is given in atomic percent. A blank value means that the isotope abundance is not specified in the local reference record.',
    'Символ':'Symbol',
    'Элемент':'Element',
    'Изотопы и относительная распространённость':'Isotopes and relative abundance',
    'Период полураспада':'Half-life',
    'Катион':'Cation',
    'Анион':'Anion',
    'Электронные оболочки':'Electron shells',
    'Конфигурация':'Configuration',
    'Строение атома':'Atomic structure',
    'Протон':'Proton',
    'Нейтрон':'Neutron',
    'Электрон':'Electron',
    'Свойства':'Properties',
    'Химия':'Chemistry',
    'История':'History',
    'ОБЩИЕ СВЕДЕНИЯ':'OVERVIEW',
    'РАДИУСЫ АТОМА':'ATOMIC RADII',
    'СЕМЕЙСТВО':'CATEGORY',
    'ИЗВЕСТНЫЕ СТЕПЕНИ ОКИСЛЕНИЯ':'KNOWN OXIDATION STATES',
    'Применение и биологическая роль':'Uses and biological role',
    'Открыть карточку →':'Open record →',
    'Добавить к сравнению':'Add to comparison',
    'Назад':'Back',
    'Следующий':'Next',
    'Предыдущий':'Previous',
    'Закрыть карточку':'Close record',
    'Добавить в избранное':'Add to favourites',
    'Удалить из избранного':'Remove from favourites',
    'Ничего не найдено':'No results found',
    'Нет данных':'No data',
    'Доля не указана':'Abundance not specified',
    'следы':'trace',
    'Состояние не установлено':'State unknown',
    'Нет элементов по выбранным фильтрам':'No elements match the selected filters',
    'Браузер не разрешил сохранить данные локально':'The browser did not allow local storage',
    'Не удалось загрузить базу 118 химических элементов. Проверьте assets/data/elements.js.':'Could not load the 118-element database. Check assets/data/elements.js.',
    'Не удалось выполнить расчёт':'Calculation failed',
    'Проверь введённые данные.':'Check the input data.',
    'Введи числовое значение.':'Enter a numeric value.',
    'Неизвестная единица измерения.':'Unknown unit.',
    'Масса':'Mass',
    'Объём':'Volume',
    'Давление':'Pressure',
    'Энергия':'Energy',
    'Длина':'Length',
    'Температура':'Temperature',
    'килограмм':'kilogram',
    'грамм':'gram',
    'миллиграмм':'milligram',
    'тонна':'tonne',
    'литр':'litre',
    'миллилитр':'millilitre',
    'моль':'mol',
    'миллимоль':'millimole',
    'киломоль':'kilomole',
    'паскаль':'pascal',
    'килопаскаль':'kilopascal',
    'мегапаскаль':'megapascal',
    'атмосфера':'atmosphere',
    'джоуль':'joule',
    'килоджоуль':'kilojoule',
    'калория':'calorie',
    'метр':'metre',
    'сантиметр':'centimetre',
    'миллиметр':'millimetre',
    'нанометр':'nanometre',
    'пикометр':'picometre',
    'кельвин':'kelvin',
    'градус Цельсия':'degree Celsius',
    'градус Фаренгейта':'degree Fahrenheit',
    'сильная':'strong',
    'слабая':'weak',
    'амфотерное':'amphoteric',
    'растворимая':'soluble',
    'Карточка элемента':'Element record',
    'Открытие':'Discovery',
    'атомный номер':'atomic number',
    'Период':'Period',
    'Группа':'Group',
    'Плотность':'Density',
    'Температура плавления':'Melting point',
    'Температура кипения':'Boiling point',
    'Атомная масса':'Atomic mass',
    'Электроотрицательность (Полинг)':'Electronegativity (Pauling)',
    'Первая энергия ионизации':'First ionization energy',
    'Сродство к электрону':'Electron affinity',
    'Агрегатное состояние (20 °C)':'Physical state (20 °C)',
    'Кристаллическая решётка':'Crystal lattice',
    'Средняя атомная масса по':'Average atomic mass from',
    'Ограничивающий реагент':'Limiting reagent',
    'Ионов-зрителей':'Spectator ions',
    'Полное ионное уравнение':'Complete ionic equation',
    'Сокращённое ионное уравнение':'Net ionic equation',
    'Вещество':'Substance',
    'Простейшая формула':'Empirical formula',
    'Молярная масса':'Molar mass',
    'Исходное значение':'Input value',
    'Результат':'Result',
    'Теоретическая масса':'Theoretical mass',
    'Практическая масса при выходе':'Actual mass at given yield',
    'Теоретическое количество продукта':'Theoretical amount of product',
    'Стандартная атомная масса':'Standard atomic weight',
    'Разница с расчётом':'Difference from calculated value',
    'Проект на базе AI':'AI-based project',
    'РАЗДЕЛЫ':'SECTIONS',
    'МОЁ':'MY ITEMS'
  };

  const elementNames = (() => {
    const map = new Map();
    const records = window.PERIODIC_DATA?.elements || [];
    for (const element of records) if (element.ru && element.en) map.set(element.ru, element.en);
    return map;
  })();

  const entries = Object.entries(dictionary).sort((a, b) => b[0].length - a[0].length);
  function translateText(value) {
    let output = value;
    for (const [source, target] of entries) {
      if (/\s/.test(source)) {
        if (output.includes(source)) output = output.split(source).join(target);
        continue;
      }
      let from = 0;
      while (from < output.length) {
        const index = output.indexOf(source, from);
        if (index < 0) break;
        const previous = index > 0 && /[А-Яа-яЁё]/.test(output[index - 1]);
        const nextIndex = index + source.length;
        const following = nextIndex < output.length && /[А-Яа-яЁё]/.test(output[nextIndex]);
        if (!previous && !following) {
          output = output.slice(0, index) + target + output.slice(nextIndex);
          from = index + target.length;
        } else {
          from = nextIndex;
        }
      }
    }
    for (const [source, target] of elementNames) {
      let from = 0;
      while (from < output.length) {
        const index = output.indexOf(source, from);
        if (index < 0) break;
        const previous = index > 0 && /[А-Яа-яЁё]/.test(output[index - 1]);
        const nextIndex = index + source.length;
        const next = nextIndex < output.length && /[А-Яа-яЁё]/.test(output[nextIndex]);
        if (!previous && !next) {
          output = output.slice(0, index) + target + output.slice(nextIndex);
          from = index + target.length;
        } else {
          from = nextIndex;
        }
      }
    }
    return output;
  }

  function translateNode(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE || !node.nodeValue.trim()) return;
    const parent = node.parentElement;
    if (!parent || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|CODE|PRE|KBD|SVG)$/.test(parent.tagName)) return;
    const translated = translateText(node.nodeValue);
    if (translated !== node.nodeValue) node.nodeValue = translated;
  }

  function translateAttributes(root) {
    const nodes = [root, ...(root.querySelectorAll ? root.querySelectorAll('*') : [])].filter(Boolean);
    for (const element of nodes) {
      for (const attr of ['aria-label', 'title', 'placeholder', 'alt']) {
        const value = element.getAttribute?.(attr);
        if (!value) continue;
        const translated = translateText(value);
        if (translated !== value) element.setAttribute(attr, translated);
      }
    }
  }

  function applyLanguage() {
    document.documentElement.lang = language;
    document.documentElement.dataset.language = language;
    if (language === 'en') {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(translateNode);
      translateAttributes(document.body);
    }
    const button = document.getElementById('language-toggle');
    if (button) {
      button.textContent = language === 'en' ? 'RU' : 'EN';
      button.setAttribute('aria-label', language === 'en' ? 'Switch to Russian' : 'Переключить язык интерфейса');
      button.title = language === 'en' ? 'Russian version' : 'English version';
    }
  }

  function setLanguage(next) {
    language = next === 'en' ? 'en' : 'ru';
    try { localStorage.setItem(KEY, language); } catch { /* storage is optional */ }
    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    location.href = url.href;
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('#language-toggle');
    if (button) setLanguage(language === 'en' ? 'ru' : 'en');
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyLanguage, { once:true });
  } else {
    applyLanguage();
  }

  if (language === 'en') {
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') translateNode(record.target);
        for (const node of record.addedNodes || []) {
          if (node.nodeType === Node.TEXT_NODE) translateNode(node);
          else if (node.nodeType === Node.ELEMENT_NODE) {
            const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);
            nodes.forEach(translateNode);
            translateAttributes(node);
          }
        }
      }
    });
    observer.observe(document.documentElement, { subtree:true, childList:true, characterData:true });
  }
})();