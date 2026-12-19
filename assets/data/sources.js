(() => {
  'use strict';

  const sources = {
    'iupac-name': {
      short: 'IUPAC',
      title: 'IUPAC. Periodic Table of Elements (2021) и Nomenclature of Inorganic Chemistry',
      url: 'https://iupac.org/what-we-do/periodic-table-of-elements/',
      approved: true,
      covers: 'русское и английское название, символ, атомный номер, период, группа, блок'
    },
    'ciaaw-aw': {
      short: 'CIAAW',
      title: 'CIAAW. Atomic weights of the elements 2021 (abridged)',
      url: 'https://ciaaw.org/atomic-weights.htm',
      approved: true,
      covers: 'стандартная атомная масса и её интервал для элементов с переменным составом'
    },
    'nist-asd': {
      short: 'NIST ASD',
      title: 'NIST Atomic Spectra Database, ionization energies and electron configurations',
      url: 'https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html',
      approved: true,
      covers: 'первая и последующие энергии ионизации, электронная конфигурация'
    },
    'nist-webbook': {
      short: 'NIST',
      title: 'NIST Chemistry WebBook, SRD 69 — phase change data',
      url: 'https://webbook.nist.gov/chemistry/',
      approved: true,
      covers: 'температуры плавления и кипения, энтальпии фазовых переходов'
    },
    'crc': {
      short: 'CRC',
      title: 'CRC Handbook of Chemistry and Physics, 97th edition',
      url: 'https://hbcp.chemnetbase.com/',
      approved: true,
      covers: 'агрегатное состояние, плотность, кристаллическая решётка, радиусы атомов, теплоёмкость, теплопроводность, электроотрицательность, сродство к электрону, год и автор открытия'
    },
    'ciaaw-iso': {
      short: 'CIAAW',
      title: 'CIAAW. Isotopic compositions of the elements 2019',
      url: 'https://ciaaw.org/isotopic-abundances.htm',
      approved: true,
      covers: 'природные изотопы и их распространённость'
    },
    'nubase': {
      short: 'NUBASE',
      title: 'NUBASE2020 — Nuclear properties, half-lives and decay modes',
      url: 'https://www-nds.iaea.org/amdc/',
      approved: true,
      covers: 'радиоактивность, период полураспада, массовые числа изотопов'
    },
    'iupac-etym': {
      short: 'IUPAC',
      title: 'IUPAC. Element name etymologies (periodic table notes)',
      url: 'https://iupac.org/what-we-do/periodic-table-of-elements/',
      approved: true,
      covers: 'этимология названия'
    },
    'openstax-potentials': {
      short: 'OpenStax',
      title: 'OpenStax. Chemistry: Atoms First 2e, Appendix L — Standard Electrode (Half-Cell) Potentials',
      url: 'https://openstax.org/books/chemistry-atoms-first-2e/pages/l-standard-electrode-half-cell-potentials',
      approved: true,
      covers: 'стандартные потенциалы полуреакций восстановления относительно стандартного водородного электрода при 25 °C'
    },
    'libretexts-indicators': {
      short: 'Chemistry LibreTexts',
      title: 'Chemistry LibreTexts. Analytical Chemistry 2.1 — Acid–Base Titrations, Table 9.2.3',
      url: 'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_by_David_Harvey/Analytical_Chemistry_Volume_I_(Harvey)/09%3A_Titrimetric_Methods/9.02%3A_AcidBase_Titrations',
      approved: true,
      covers: 'интервалы перехода и изменение окраски кислотно-основных индикаторов'
    },
    'base-strengths': {
      short: 'UT Austin',
      title: 'The University of Texas at Austin. Chemistry Module 8 — Acids, Bases and Solubility',
      url: 'https://basics.cm.utexas.edu/pdf/module_8.pdf#page=3',
      approved: true,
      covers: 'классификация распространённых сильных оснований и пояснение о влиянии растворимости на количество вещества в растворе'
    },
    'ref': {
      short: 'справ.',
      title: 'Общие справочные сведения о применении элемента и его биологической роли',
      url: '',
      approved: false,
      covers: 'применение, биологическая роль — вне утверждённого перечня IUPAC, CIAAW, NIST, CRC'
    }
  };

  window.ELENETARIA_SOURCES = { sources };
})();
