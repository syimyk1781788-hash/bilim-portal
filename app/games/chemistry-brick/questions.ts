export type Lang = "ky" | "ru";

export interface ChemQuestion {
  id: string;
  ky: { q: string; options: string[] };
  ru: { q: string; options: string[] };
  answerIndex: number;
}

interface ElementData {
  z: number;
  sym: string;
  ky: string;
  ru: string;
  ar: number;
  group: number;
  period: number;
}

const ELEMENTS: ElementData[] = [
  { z: 1, sym: "H", ky: "Суутек", ru: "Водород", ar: 1, group: 1, period: 1 },
  { z: 2, sym: "He", ky: "Гелий", ru: "Гелий", ar: 4, group: 18, period: 1 },
  { z: 3, sym: "Li", ky: "Литий", ru: "Литий", ar: 7, group: 1, period: 2 },
  { z: 4, sym: "Be", ky: "Бериллий", ru: "Бериллий", ar: 9, group: 2, period: 2 },
  { z: 5, sym: "B", ky: "Бор", ru: "Бор", ar: 11, group: 13, period: 2 },
  { z: 6, sym: "C", ky: "Көмүртек", ru: "Углерод", ar: 12, group: 14, period: 2 },
  { z: 7, sym: "N", ky: "Азот", ru: "Азот", ar: 14, group: 15, period: 2 },
  { z: 8, sym: "O", ky: "Кычкылтек", ru: "Кислород", ar: 16, group: 16, period: 2 },
  { z: 9, sym: "F", ky: "Фтор", ru: "Фтор", ar: 19, group: 17, period: 2 },
  { z: 10, sym: "Ne", ky: "Неон", ru: "Неон", ar: 20, group: 18, period: 2 },
  { z: 11, sym: "Na", ky: "Натрий", ru: "Натрий", ar: 23, group: 1, period: 3 },
  { z: 12, sym: "Mg", ky: "Магний", ru: "Магний", ar: 24, group: 2, period: 3 },
  { z: 13, sym: "Al", ky: "Алюминий", ru: "Алюминий", ar: 27, group: 13, period: 3 },
  { z: 14, sym: "Si", ky: "Кремний", ru: "Кремний", ar: 28, group: 14, period: 3 },
  { z: 15, sym: "P", ky: "Фосфор", ru: "Фосфор", ar: 31, group: 15, period: 3 },
  { z: 16, sym: "S", ky: "Күкүрт", ru: "Сера", ar: 32, group: 16, period: 3 },
  { z: 17, sym: "Cl", ky: "Хлор", ru: "Хлор", ar: 35.5, group: 17, period: 3 },
  { z: 18, sym: "Ar", ky: "Аргон", ru: "Аргон", ar: 40, group: 18, period: 3 },
  { z: 19, sym: "K", ky: "Калий", ru: "Калий", ar: 39, group: 1, period: 4 },
  { z: 20, sym: "Ca", ky: "Кальций", ru: "Кальций", ar: 40, group: 2, period: 4 },
  { z: 22, sym: "Ti", ky: "Титан", ru: "Титан", ar: 48, group: 4, period: 4 },
  { z: 24, sym: "Cr", ky: "Хром", ru: "Хром", ar: 52, group: 6, period: 4 },
  { z: 25, sym: "Mn", ky: "Марганец", ru: "Марганец", ar: 55, group: 7, period: 4 },
  { z: 26, sym: "Fe", ky: "Темир", ru: "Железо", ar: 56, group: 8, period: 4 },
  { z: 27, sym: "Co", ky: "Кобальт", ru: "Кобальт", ar: 59, group: 9, period: 4 },
  { z: 28, sym: "Ni", ky: "Никель", ru: "Никель", ar: 59, group: 10, period: 4 },
  { z: 29, sym: "Cu", ky: "Жез", ru: "Медь", ar: 64, group: 11, period: 4 },
  { z: 30, sym: "Zn", ky: "Цинк", ru: "Цинк", ar: 65, group: 12, period: 4 },
  { z: 35, sym: "Br", ky: "Бром", ru: "Бром", ar: 80, group: 17, period: 4 },
  { z: 47, sym: "Ag", ky: "Күмүш", ru: "Серебро", ar: 108, group: 11, period: 5 },
  { z: 50, sym: "Sn", ky: "Калай", ru: "Олово", ar: 119, group: 14, period: 5 },
  { z: 53, sym: "I", ky: "Йод", ru: "Йод", ar: 127, group: 17, period: 5 },
  { z: 56, sym: "Ba", ky: "Барий", ru: "Барий", ar: 137, group: 2, period: 6 },
  { z: 74, sym: "W", ky: "Вольфрам", ru: "Вольфрам", ar: 184, group: 6, period: 6 },
  { z: 78, sym: "Pt", ky: "Платина", ru: "Платина", ar: 195, group: 10, period: 6 },
  { z: 79, sym: "Au", ky: "Алтын", ru: "Золото", ar: 197, group: 11, period: 6 },
  { z: 80, sym: "Hg", ky: "Сымап", ru: "Ртуть", ar: 201, group: 12, period: 6 },
  { z: 82, sym: "Pb", ky: "Коргошун", ru: "Свинец", ar: 207, group: 14, period: 6 },
  { z: 92, sym: "U", ky: "Уран", ru: "Уран", ar: 238, group: 3, period: 7 },
];

const COMPOUNDS = [
  { f: "H₂O", ky: "Суу", ru: "Вода", mr: 18 },
  { f: "CO₂", ky: "Көмүр кычкыл газы", ru: "Углекислый газ", mr: 44 },
  { f: "H₂SO₄", ky: "Күкүрт кислотасы", ru: "Серная кислота", mr: 98 },
  { f: "HCl", ky: "Туз кислотасы", ru: "Соляная кислота", mr: 36.5 },
  { f: "HNO₃", ky: "Азот кислотасы", ru: "Азотная кислота", mr: 63 },
  { f: "NaOH", ky: "Натрий гидроксиди (жегич натр)", ru: "Гидроксид натрия", mr: 40 },
  { f: "Ca(OH)₂", ky: "Кальций гидроксиди (өчүрүлгөн акиташ)", ru: "Гидроксид кальция", mr: 74 },
  { f: "NaCl", ky: "Аш тузу (натрий хлориди)", ru: "Поваренная соль (хлорид натрия)", mr: 58.5 },
  { f: "CaCO₃", ky: "Кальций карбонаты (бор, акиташ)", ru: "Карбонат кальция (мел)", mr: 100 },
  { f: "NH₃", ky: "Аммиак", ru: "Аммиак", mr: 17 },
  { f: "CH₄", ky: "Метан", ru: "Метан", mr: 16 },
  { f: "C₂H₅OH", ky: "Этанол (этил спирти)", ru: "Этанол (этиловый спирт)", mr: 46 },
  { f: "C₆H₁₂O₆", ky: "Глюкоза", ru: "Глюкоза", mr: 180 },
  { f: "NaHCO₃", ky: "Аш содасы (натрий гидрокарбонаты)", ru: "Пищевая сода", mr: 84 },
  { f: "KMnO₄", ky: "Калий перманганаты (марганцовка)", ru: "Перманганат калия", mr: 158 },
  { f: "Fe₂O₃", ky: "Темир (III) оксиди", ru: "Оксид железа (III)", mr: 160 },
  { f: "CuSO₄", ky: "Жез (II) сульфаты", ru: "Сульфат меди (II)", mr: 160 },
  { f: "H₃PO₄", ky: "Ортофосфор кислотасы", ru: "Ортофосфорная кислота", mr: 98 },
  { f: "Na₂CO₃", ky: "Кальцийленген сода", ru: "Кальцинированная сода", mr: 106 },
  { f: "CaO", ky: "Кальций оксиди (өчүрүлбөгөн акиташ)", ru: "Оксид кальция (негашеная известь)", mr: 56 },
  { f: "SO₂", ky: "Күкүрт (IV) оксиди", ru: "Оксид серы (IV)", mr: 64 },
  { f: "N₂O", ky: "Азот (I) оксиди", ru: "Оксид азота (I)", mr: 44 },
  { f: "Al₂O₃", ky: "Алюминий оксиди", ru: "Оксид алюминия", mr: 102 },
  { f: "KOH", ky: "Калий гидроксиди", ru: "Гидроксид калия", mr: 56 },
  { f: "AgNO₃", ky: "Күмүш нитраты", ru: "Нитрат серебра", mr: 170 },
  { f: "BaSO₄", ky: "Барий сульфаты", ru: "Сульфат бария", mr: 233 },
  { f: "CH₃COOH", ky: "Уксус кислотасы", ru: "Уксусная кислота", mr: 60 },
  { f: "C₂H₂", ky: "Ацетилен", ru: "Ацетилен", mr: 26 },
  { f: "C₂H₄", ky: "Этилен", ru: "Этилен", mr: 28 },
  { f: "C₆H₆", ky: "Бензол", ru: "Бензол", mr: 78 },
];

const THEORY_BANK: ChemQuestion[] = [
  {
    id: "th_1",
    ky: { q: "Лакмус индикатору кислоталык чөйрөдө кандай түскө өзгөрөт?", options: ["Кызыл", "Көк", "Сары", "Түссүз"] },
    ru: { q: "Какой цвет приобретает индикатор лакмус в кислой среде?", options: ["Красный", "Синий", "Жёлтый", "Бесцветный"] },
    answerIndex: 0,
  },
  {
    id: "th_2",
    ky: { q: "Фенолфталеин щелочтук (негиздик) чөйрөдө кандай түскө боёлот?", options: ["Малина (кочкул кызыл)", "Көк", "Жашыл", "Сары"] },
    ru: { q: "Какую окраску приобретает фенолфталеин в щелочной среде?", options: ["Малиновую", "Синюю", "Зелёную", "Жёлтую"] },
    answerIndex: 0,
  },
  {
    id: "th_3",
    ky: { q: "Абанын курамында эң көп көлөмдү ээлеген газ кайсы?", options: ["Азот (78%)", "Кычкылтек (21%)", "Көмүр кычкыл газы", "Аргон"] },
    ru: { q: "Какой газ занимает наибольший объём в составе воздуха?", options: ["Азот (78%)", "Кислород (21%)", "Углекислый газ", "Аргон"] },
    answerIndex: 0,
  },
  {
    id: "th_4",
    ky: { q: "Кадимки шартта суюк абалда болуучу жалгыз металл кайсы?", options: ["Сымап (Hg)", "Галлий (Ga)", "Натрий (Na)", "Коргошун (Pb)"] },
    ru: { q: "Какой единственный металл находится в жидком состоянии при обычных условиях?", options: ["Ртуть (Hg)", "Галлий (Ga)", "Натрий (Na)", "Свинец (Pb)"] },
    answerIndex: 0,
  },
  {
    id: "th_5",
    ky: { q: "Заттын санынын (моль) өлчөө бирдиги эмне?", options: ["Моль", "Грамм", "Литр", "Паскаль"] },
    ru: { q: "В каких единицах измеряется количество вещества?", options: ["Моль", "Грамм", "Литр", "Паскаль"] },
    answerIndex: 0,
  },
  {
    id: "th_6",
    ky: { q: "Авогадро саны канчага барабар?", options: ["6.02 × 10²³ моль⁻¹", "22.4 л/моль", "8.31 Дж/(моль·К)", "1.6 × 10⁻¹⁹ Кл"] },
    ru: { q: "Чему равно число Авогадро?", options: ["6.02 × 10²³ моль⁻¹", "22.4 л/моль", "8.31 Дж/(моль·К)", "1.6 × 10⁻¹⁹ Кл"] },
    answerIndex: 0,
  },
  {
    id: "th_7",
    ky: { q: "Нормалдуу шартта (н.ш.) 1 моль каалаган газдын көлөмү канча?", options: ["22.4 л", "11.2 л", "44.8 л", "18 л"] },
    ru: { q: "Чему равен молярный объём любого газа при нормальных условиях (н.у.)?", options: ["22.4 л", "11.2 л", "44.8 л", "18 л"] },
    answerIndex: 0,
  },
  {
    id: "th_8",
    ky: { q: "Нейтралдуу чөйрөдө суутек көрсөткүчү (pH) канчага барабар?", options: ["pH = 7", "pH < 7", "pH > 7", "pH = 0"] },
    ru: { q: "Чему равен водородный показатель (pH) в нейтральной среде?", options: ["pH = 7", "pH < 7", "pH > 7", "pH = 0"] },
    answerIndex: 0,
  },
  {
    id: "th_9",
    ky: { q: "Эң жеңил газ кайсы?", options: ["Суутек (H₂)", "Гелий (He)", "Азот (N₂)", "Метан (CH₄)"] },
    ru: { q: "Какой газ является самым лёгким?", options: ["Водород (H₂)", "Гелий (He)", "Азот (N₂)", "Метан (CH₄)"] },
    answerIndex: 0,
  },
  {
    id: "th_10",
    ky: { q: "Кычкылдануу процессинде атом электрондорду...", options: ["Берет (жоготот)", "Кошуп алат", "Өзгөртпөйт", "Бөлүп чыгарат"] },
    ru: { q: "В процессе окисления атом электроны...", options: ["Отдаёт", "Принимает", "Не изменяет", "Нейтрализует"] },
    answerIndex: 0,
  },
];

const PERMUTATIONS_4: [number, number, number, number][] = [
  [0, 1, 2, 3],
  [2, 0, 3, 1],
  [1, 3, 0, 2],
  [3, 2, 1, 0],
  [1, 0, 3, 2],
  [2, 3, 0, 1],
];

function perm4(seed: number): [number, number, number, number] {
  return PERMUTATIONS_4[Math.abs(seed) % PERMUTATIONS_4.length];
}

export function buildFullChemistryBank(): ChemQuestion[] {
  const questions: ChemQuestion[] = [...THEORY_BANK];

  ELEMENTS.forEach((el, idx) => {
    const others = ELEMENTS.filter((e) => e.z !== el.z);

    // 1. Символ -> Аталышы
    const d1 = others.slice(idx % 10, (idx % 10) + 3);
    const opts1Ky = [el.ky, ...d1.map((o) => o.ky)];
    const opts1Ru = [el.ru, ...d1.map((o) => o.ru)];
    const order1 = perm4(idx + 1);
    questions.push({
      id: `el_sym_${el.z}`,
      ky: { q: `«${el.sym}» химиялык символу кайсы элементке таандык?`, options: order1.map((i) => opts1Ky[i]) },
      ru: { q: `Какому элементу соответствует химический символ «${el.sym}»?`, options: order1.map((i) => opts1Ru[i]) },
      answerIndex: order1.indexOf(0),
    });

    // 2. Аталышы -> Катар номери (Z)
    const zWrong = [el.z + 2, el.z > 4 ? el.z - 2 : el.z + 5, el.z + 7].map(String);
    const order2 = perm4(idx + 2);
    const zPool = [String(el.z), ...zWrong];
    questions.push({
      id: `el_z_${el.z}`,
      ky: { q: `${el.ky} (${el.sym}) элементинин Мезгилдик системадагы катар номери канча?`, options: order2.map((i) => zPool[i]) },
      ru: { q: `Какой порядковый номер в Периодической системе у элемента ${el.ru} (${el.sym})?`, options: order2.map((i) => zPool[i]) },
      answerIndex: order2.indexOf(0),
    });

    // 3. Салыштырмалуу атомдук масса (Ar)
    const arWrong = [el.ar + 4, el.ar > 10 ? el.ar - 4 : el.ar + 8, el.ar + 12].map(String);
    const order3 = perm4(idx + 3);
    const arPool = [String(el.ar), ...arWrong];
    questions.push({
      id: `el_ar_${el.z}`,
      ky: { q: `${el.ky} (${el.sym}) элементинин салыштырмалуу атомдук массасы (Ar) канчага барабар?`, options: order3.map((i) => arPool[i]) },
      ru: { q: `Чему равна относительная атомная масса (Ar) элемента ${el.ru} (${el.sym})?`, options: order3.map((i) => arPool[i]) },
      answerIndex: order3.indexOf(0),
    });

    // 4. Протондордун саны
    const pWrong = [el.z + 1, el.z + 3, el.z > 3 ? el.z - 1 : el.z + 6].map(String);
    const order4 = perm4(idx + 4);
    const pPool = [String(el.z), ...pWrong];
    questions.push({
      id: `el_p_${el.z}`,
      ky: { q: `${el.ky} (${el.sym}) атомунун ядросунда канча протон бар?`, options: order4.map((i) => pPool[i]) },
      ru: { q: `Сколько протонов содержится в ядре атома ${el.ru} (${el.sym})?`, options: order4.map((i) => pPool[i]) },
      answerIndex: order4.indexOf(0),
    });

    // 5. Мезгил номери (Период)
    const perPool = [1, 2, 3, 4, 5, 6, 7].filter((p) => p !== el.period).slice(0, 3);
    const allPer = [el.period, ...perPool].map((p) => `${p}`);
    const order5 = perm4(idx + 5);
    questions.push({
      id: `el_per_${el.z}`,
      ky: { q: `${el.ky} (${el.sym}) Мезгилдик системанын кайсы мезгилинде жайгашкан?`, options: order5.map((i) => `${allPer[i]}-мезгил`) },
      ru: { q: `В каком периоде Периодической системы расположен элемент ${el.ru} (${el.sym})?`, options: order5.map((i) => `${allPer[i]}-й период`) },
      answerIndex: order5.indexOf(0),
    });

    // 6. Атомдук масса - Протон = Нейтрондордун саны
    const neutrons = Math.round(el.ar) - el.z;
    const nWrong = [neutrons + 2, neutrons + 4, neutrons > 2 ? neutrons - 1 : neutrons + 6].map(String);
    const nPool = [String(neutrons), ...nWrong];
    const order6 = perm4(idx + 6);
    questions.push({
      id: `el_n_${el.z}`,
      ky: { q: `${el.ky} (Ar=${Math.round(el.ar)}, Z=${el.z}) атомунун ядросунда канча нейтрон бар?`, options: order6.map((i) => nPool[i]) },
      ru: { q: `Сколько нейтронов в ядре атома ${el.ru} (Ar=${Math.round(el.ar)}, Z=${el.z})?`, options: order6.map((i) => nPool[i]) },
      answerIndex: order6.indexOf(0),
    });

    // 7. Электрондордун жалпы саны
    const eWrong = [el.z + 2, el.z + 5, el.z > 2 ? el.z - 1 : el.z + 9].map(String);
    const ePool = [String(el.z), ...eWrong];
    const order7 = perm4(idx + 7);
    questions.push({
      id: `el_e_${el.z}`,
      ky: { q: `Нейтралдуу ${el.ky} (${el.sym}) атомунда канча электрон бар?`, options: order7.map((i) => ePool[i]) },
      ru: { q: `Сколько электронов в нейтральном атоме ${el.ru} (${el.sym})?`, options: order7.map((i) => ePool[i]) },
      answerIndex: order7.indexOf(0),
    });
  });

  COMPOUNDS.forEach((cmp, idx) => {
    const otherCmp = COMPOUNDS.filter((c) => c.f !== cmp.f);
    const d = otherCmp.slice(idx % 12, (idx % 12) + 3);

    // 8. Формула -> Аталышы
    const orderA = perm4(idx + 11);
    const kyOpts = [cmp.ky, ...d.map((x) => x.ky)];
    const ruOpts = [cmp.ru, ...d.map((x) => x.ru)];
    questions.push({
      id: `cmp_name_${idx}`,
      ky: { q: `«${cmp.f}» химиялык формуласы кайсы затка таандык?`, options: orderA.map((i) => kyOpts[i]) },
      ru: { q: `Какому веществу соответствует химическая формула «${cmp.f}»?`, options: orderA.map((i) => ruOpts[i]) },
      answerIndex: orderA.indexOf(0),
    });

    // 9. Аталышы -> Формуласы
    const orderB = perm4(idx + 13);
    const fOpts = [cmp.f, ...d.map((x) => x.f)];
    questions.push({
      id: `cmp_form_${idx}`,
      ky: { q: `«${cmp.ky}» затынын химиялык формуласы кайсы?`, options: orderB.map((i) => fOpts[i]) },
      ru: { q: `Укажите химическую формулу вещества «${cmp.ru}»:`, options: orderB.map((i) => fOpts[i]) },
      answerIndex: orderB.indexOf(0),
    });

    // 10. Салыштырмалуу молекулалык масса (Mr)
    const mrPool = [cmp.mr, cmp.mr + 18, cmp.mr > 20 ? cmp.mr - 16 : cmp.mr + 32, cmp.mr + 44].map(String);
    const orderC = perm4(idx + 17);
    questions.push({
      id: `cmp_mr_${idx}`,
      ky: { q: `${cmp.f} (${cmp.ky}) затынын салыштырмалуу молекулалык массасын (Mr) эсептеңиз:`, options: orderC.map((i) => mrPool[i]) },
      ru: { q: `Вычислите относительную молекулярную массу (Mr) вещества ${cmp.f} (${cmp.ru}):`, options: orderC.map((i) => mrPool[i]) },
      answerIndex: orderC.indexOf(0),
    });
  });

  for (let n = 1; n <= 120; n++) {
    const moles = (n % 5) + 1;
    const ansVol = (moles * 22.4).toFixed(1);
    const vPool = [
      `${ansVol} л`,
      `${((moles + 1) * 22.4).toFixed(1)} л`,
      `${(moles * 11.2).toFixed(1)} л`,
      `${(moles * 44.8).toFixed(1)} л`,
    ];
    const orderV = perm4(n + 3);
    const gasesKy = ["кычкылтек (O₂)", "көмүр кычкыл газы (CO₂)", "азот (N₂)", "суутек (H₂)", "метан (CH₄)"];
    const gasesRu = ["кислорода (O₂)", "углекислого газа (CO₂)", "азота (N₂)", "водорода (H₂)", "метана (CH₄)"];
    const gIdx = n % gasesKy.length;

    questions.push({
      id: `calc_vol_${n}`,
      ky: {
        q: `Нормалдуу шартта (н.ш.) ${moles} моль ${gasesKy[gIdx]} канча көлөмдү (литр) ээлейт?`,
        options: orderV.map((i) => vPool[i]),
      },
      ru: {
        q: `Какой объём (в литрах) при нормальных условиях займёт ${moles} моль ${gasesRu[gIdx]}?`,
        options: orderV.map((i) => vPool[i]),
      },
      answerIndex: orderV.indexOf(0),
    });

    const massH2O = moles * 18;
    const mPool = [`${massH2O} г`, `${moles * 36} г`, `${moles * 9} г`, `${moles * 44} г`];
    const orderM = perm4(n + 7);
    questions.push({
      id: `calc_mass_${n}`,
      ky: {
        q: `${moles} моль суунун (H₂O, Mr=18) массасы канча граммга барабар?`,
        options: orderM.map((i) => mPool[i]),
      },
      ru: {
        q: `Чему равна масса ${moles} моль воды (H₂O, Mr=18) в граммах?`,
        options: orderM.map((i) => mPool[i]),
      },
      answerIndex: orderM.indexOf(0),
    });
  }

  return questions;
}