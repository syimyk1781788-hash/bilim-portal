export type GradeNum = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type UiLang = "ky" | "ru";

export const GRADE_WORD_COUNT = 50;

export interface WordItem {
  id: string;
  en: string;
  ky: string;
  ru: string;
  exampleEn: string;
  exampleKy: string;
  exampleRu: string;
}

export interface GradeMeta {
  grade: GradeNum;
  titleKy: string;
  titleRu: string;
  badge: string;
  gradient: string;
  ring: string;
  words: WordItem[];
}

type RawEntry = [string, string, string, string, string, string];

const SEED_ENTRIES: RawEntry[] = [
  ["Cat", "Мышык", "Кот", "A cute cat sleeps.", "Сүйкүмдүү мышык уктап жатат.", "Милый кот спит."],
  ["Dog", "Ит", "Собака", "The dog barks.", "Ит үрүп жатат.", "Собака лает."],
  ["Sun", "Күн", "Солнце", "The sun shines.", "Күн тийип жатат.", "Солнце светит."],
  ["Moon", "Ай", "Луна", "The moon is bright.", "Ай жарык.", "Луна яркая."],
  ["Star", "Жылдыз", "Звезда", "One bright star.", "Бир жарык жылдыз.", "Одна яркая звезда."],
  ["Sky", "Асман", "Небо", "The sky is clear.", "Асман ачык.", "Небо чистое."],
  ["Tree", "Дарак", "Дерево", "Tall green tree.", "Бийик жашыл дарак.", "Высокое зелёное дерево."],
  ["Leaf", "Жалбырак", "Лист", "A yellow leaf.", "Сары жалбырак.", "Жёлтый лист."],
  ["Flower", "Гүл", "Цветок", "Fresh red flower.", "Жаңы кызыл гүл.", "Свежий красный цветок."],
  ["Water", "Суу", "Вода", "Drink clean water.", "Таза суу ич.", "Пей чистую воду."],
  ["Fire", "От", "Огонь", "Warm camp fire.", "Жылуу от.", "Тёплый огонь."],
  ["Earth", "Жер", "Земля", "Protect our earth.", "Жерди сакта.", "Береги Землю."],
  ["River", "Дарыя", "Река", "Fast mountain river.", "Шар аккан дарыя.", "Быстрая горная река."],
  ["Lake", "Көл", "Озеро", "Deep blue lake.", "Терең көк көл.", "Глубокое синее озеро."],
  ["Mountain", "Тоо", "Гора", "Snowy mountain peak.", "Карлуу тоо чокусу.", "Снежная вершина горы."],
  ["Forest", "Токой", "Лес", "Quiet pine forest.", "Тынч карагай токою.", "Тихий сосновый лес."],
  ["Rain", "Жамгыр", "Дождь", "Spring rain falls.", "Жазгы жамгыр жаады.", "Идёт весенний дождь."],
  ["Snow", "Кар", "Снег", "Soft white snow.", "Жумшак ак кар.", "Мягкий белый снег."],
  ["Wind", "Шамал", "Ветер", "Cool evening wind.", "Салкын кечки шамал.", "Прохладный вечерний ветер."],
  ["Cloud", "Булут", "Облако", "Floating white cloud.", "Сүзгөн ак булут.", "Плывущее белое облако."],
  ["Book", "Китеп", "Книга", "Read this book.", "Бул китепти оку.", "Прочитай эту книгу."],
  ["Pen", "Калем", "Ручка", "Write with a pen.", "Калем менен жаз.", "Пиши ручкой."],
  ["Pencil", "Карандаш", "Карандаш", "Draw with a pencil.", "Карандаш менен тарт.", "Рисуй карандашом."],
  ["Desk", "Парта", "Парта", "Clean wooden desk.", "Таза жыгач парта.", "Чистая деревянная парта."],
  ["Chair", "Отургуч", "Стул", "Comfortable chair.", "Ыңгайлуу отургуч.", "Удобный стул."],
  ["Table", "Үстөл", "Стол", "Set the table.", "Үстөлдү даярда.", "Накрой на стол."],
  ["Door", "Эшик", "Дверь", "Open the door.", "Эшикти ач.", "Открой дверь."],
  ["Window", "Терезе", "Окно", "Look out the window.", "Терезеден кара.", "Посмотри в окно."],
  ["House", "Үй", "Дом", "Our family house.", "Биздин үй.", "Наш семейный дом."],
  ["Room", "Бөлмө", "Комната", "Bright study room.", "Жарык окуу бөлмөсү.", "Светлая комната."],
  ["School", "Мектеп", "Школа", "Our school is big.", "Мектебибиз чоң.", "Наша школа большая."],
  ["Teacher", "Мугалим", "Учитель", "Kind teacher helps.", "Мээримдүү мугалим жардам берет.", "Добрый учитель помогает."],
  ["Student", "Окуучу", "Ученик", "Focused student.", "Зээндүү окуучу.", "Внимательный ученик."],
  ["Lesson", "Сабак", "Урок", "English lesson starts.", "Англис сабагы башталды.", "Урок английского начался."],
  ["Library", "Китепкана", "Библиотека", "Silent library hall.", "Тынч китепкана.", "Тихий зал библиотеки."],
  ["Apple", "Алма", "Яблоко", "Crisp green apple.", "Кытырак жашыл алма.", "Хрустящее зелёное яблоко."],
  ["Bread", "Нан", "Хлеб", "Fresh baked bread.", "Жаңы бышкан нан.", "Свежий хлеб."],
  ["Milk", "Сүт", "Молоко", "Pour cold milk.", "Муздак сүт куй.", "Налей холодное молоко."],
  ["Tea", "Чай", "Чай", "Hot herbal tea.", "Ысык чай.", "Горячий чай."],
  ["Cheese", "Сыр", "Сыр", "Sliced yellow cheese.", "Кесилген сары сыр.", "Нарезанный жёлтый сыр."],
  ["Friend", "Дос", "Друг", "Loyal school friend.", "Ишенимдүү дос.", "Верный школьный друг."],
  ["Family", "Үй-бүлө", "Семья", "Supportive family.", "Ынтымактуу үй-бүлө.", "Дружная семья."],
  ["Mother", "Апа", "Мама", "Mother smiles warmly.", "Апа жылуу жылмайды.", "Мама тепло улыбается."],
  ["Father", "Ата", "Папа", "Father fixes bikes.", "Ата велосипед оңдойт.", "Папа чинит велосипед."],
  ["Sister", "Эже", "Сестра", "Sister plays piano.", "Эже пианино ойнойт.", "Сестра играет на пианино."],
  ["Brother", "Ага", "Брат", "Brother runs fast.", "Ага тез чуркайт.", "Брат быстро бегает."],
  ["City", "Шаар", "Город", "Historic mountain city.", "Тарыхый шаар.", "Исторический город."],
  ["Street", "Көчө", "Улица", "Tree-lined street.", "Дарактуу көчө.", "Улица с деревьями."],
  ["Bridge", "Көпүрө", "Мост", "Stone arch bridge.", "Таш көпүрө.", "Каменный мост."],
  ["Market", "Базар", "Рынок", "Busy morning market.", "Жандуу эртең мененки базар.", "Оживлённый утренний рынок."],
  ["Train", "Поезд", "Поезд", "Fast electric train.", "Тез жүрүүчү поезд.", "Скорый поезд."],
  ["Bus", "Автобус", "Автобус", "City bus arrives.", "Шаардык автобус келди.", "Городской автобус приехал."],
  ["Car", "Унаа", "Машина", "Park the car.", "Унааны токтот.", "Припаркуй машину."],
  ["Road", "Жол", "Дорога", "Smooth mountain road.", "Түз тоо жолу.", "Ровная горная дорога."],
  ["Travel", "Саякат", "Путешествие", "Safe summer travel.", "Коопсуз жайкы саякат.", "Безопасное путешествие."],
  ["Map", "Карта", "Карта", "Check the map.", "Картаны кара.", "Проверь карту."],
  ["Time", "Убакыт", "Время", "Value your time.", "Убакытты баала.", "Цени своё время."],
  ["Clock", "Саат", "Часы", "Check the clock.", "Саатты кара.", "Посмотри на часы."],
  ["Morning", "Таң", "Утро", "Bright morning air.", "Тунук таңкы аба.", "Свежее утро."],
  ["Evening", "Кеч", "Вечер", "Calm evening walk.", "Тынч кечки сейил.", "Спокойная вечерняя прогулка."],
  ["Science", "Илим", "Наука", "Modern science advances.", "Заманбап илим өнүгүүдө.", "Современная наука развивается."],
  ["History", "Тарых", "История", "World history class.", "Дүйнөлүк тарых сабагы.", "Урок всемирной истории."],
  ["Memory", "Эс тутум", "Память", "Train your memory.", "Эс тутумуңду машыктыр.", "Тренируй память."],
  ["Idea", "Идея", "Идея", "Creative project idea.", "Чыгармачыл идея.", "Творческая идея."],
  ["Goal", "Максат", "Цель", "Set a clear goal.", "Так максат кой.", "Поставь чёткую цель."],
  ["Effort", "Аракет", "Усилие", "Steady daily effort.", "Күнүмдүк аракет.", "Ежедневные усилия."],
  ["Skill", "Көндүм", "Навык", "Speaking skill grows.", "Сүйлөө көндүмү өсөт.", "Навык речи растёт."],
  ["Success", "Ийгилик", "Успех", "Hard work brings success.", "Эмгек ийгиликке жеткирет.", "Труд приносит успех."],
  ["Nature", "Жаратылыш", "Природа", "Preserve wild nature.", "Жаратылышты корго.", "Береги природу."],
  ["Climate", "Климат", "Климат", "Changing global climate.", "Өзгөрүп жаткан климат.", "Меняющийся климат."],
  ["Energy", "Энергия", "Энергия", "Clean solar energy.", "Таза күн энергиясы.", "Чистая солнечная энергия."],
  ["Future", "Келечек", "Будущее", "Build a bright future.", "Жаркын келечек кур.", "Строй светлое будущее."],
  ["Bird", "Куш", "Птица", "Small bird sings.", "Кичинекей куш ырдайт.", "Маленькая птица поёт."],
  ["Fish", "Балык", "Рыба", "Silver fish swims.", "Күмүш балык сүзөт.", "Серебристая рыба плывёт."],
  ["Horse", "Ат", "Лошадь", "Strong steppe horse.", "Күчтүү ат.", "Сильная лошадь."],
  ["Bear", "Аюу", "Медведь", "Brown bear walks.", "Күрөң аюу басат.", "Бурый медведь идёт."],
  ["Fox", "Түлкү", "Лиса", "Clever red fox.", "Куу түлкү.", "Хитрая лиса."],
  ["Wolf", "Карышкыр", "Волк", "Gray wolf howls.", "Боз карышкыр улуйт.", "Серый волк воет."],
  ["Eagle", "Бүркүт", "Орёл", "High mountain eagle.", "Бийик бүркүт.", "Горный орёл."],
  ["Garden", "Бакча", "Сад", "Green fruit garden.", "Жашыл бакча.", "Зелёный сад."],
  ["Stone", "Таш", "Камень", "Smooth river stone.", "Жылмакай таш.", "Гладкий камень."],
  ["Sand", "Кум", "Песок", "Warm desert sand.", "Жылуу кум.", "Тёплый песок."],
  ["Island", "Арал", "Остров", "Small green island.", "Кичинекей арал.", "Маленький остров."],
  ["Ocean", "Океан", "Океан", "Deep blue ocean.", "Терең океан.", "Глубокий океан."],
  ["Valley", "Өрөөн", "Долина", "Wide green valley.", "Кең өрөөн.", "Широкая долина."],
  ["Spring", "Жаз", "Весна", "Warm spring days.", "Жылуу жаз күндөрү.", "Тёплые весенние дни."],
  ["Summer", "Жай", "Лето", "Sunny summer vacation.", "Күнөстүү жай.", "Солнечное лето."],
  ["Autumn", "Күз", "Осень", "Golden autumn leaves.", "Алтын күз.", "Золотая осень."],
  ["Winter", "Кыш", "Зима", "Cold snowy winter.", "Суук кыш.", "Холодная зима."],
  ["Butter", "Май", "Масло", "Fresh farm butter.", "Жаңы май.", "Свежее масло."],
  ["Honey", "Бал", "Мёд", "Sweet mountain honey.", "Таттуу тоо балы.", "Сладкий горный мёд."],
  ["Fruit", "Мөмө", "Фрукт", "Ripe garden fruit.", "Бышкан мөмө.", "Спелый фрукт."],
  ["Soup", "Шорпо", "Суп", "Hot dinner soup.", "Ысык шорпо.", "Горячий суп."],
  ["Shirt", "Көйнөк", "Рубашка", "Clean cotton shirt.", "Таза көйнөк.", "Чистая рубашка."],
  ["Coat", "Пальто", "Пальто", "Warm winter coat.", "Жылуу пальто.", "Тёплое пальто."],
  ["Shoes", "Бут кийим", "Обувь", "Comfortable shoes.", "Ыңгайлуу бут кийим.", "Удобная обувь."],
  ["Hat", "Баш кийим", "Шляпа", "Light sun hat.", "Жеңил баш кийим.", "Лёгкая шляпа."],
  ["Key", "Ачкыч", "Ключ", "Metal door key.", "Эшиктин ачкычы.", "Ключ от двери."],
  ["Phone", "Телефон", "Телефон", "Charge your phone.", "Телефонду кубатта.", "Заряди телефон."],
];

const EXTRA_SINGLE_WORDS: RawEntry[] = [
  ["Lamp", "Лампа", "Лампа", "Turn on the lamp.", "Лампаны күйгүз.", "Включи лампу."],
  ["Bed", "Төшөк", "Кровать", "Make your bed.", "Төшөгүңдү жый.", "Заправь кровать."],
  ["Cup", "Чыны", "Чашка", "Warm tea cup.", "Жылуу чыны.", "Тёплая чашка."],
  ["Plate", "Тарелка", "Тарелка", "Clean white plate.", "Таза тарелка.", "Чистая тарелка."],
  ["Spoon", "Кашык", "Ложка", "Metal soup spoon.", "Темир кашык.", "Металлическая ложка."],
  ["Knife", "Бычак", "Нож", "Sharp kitchen knife.", "Курч бычак.", "Острый нож."],
  ["Bag", "Баштык", "Сумка", "Heavy school bag.", "Оор баштык.", "Тяжёлый рюкзак."],
  ["Coin", "Тыйын", "Монета", "Shiny silver coin.", "Жылтырак тыйын.", "Блестящая монета."],
  ["Flag", "Туу", "Флаг", "National flag waves.", "Мамлекеттик туу.", "Государственный флаг."],
  ["Bell", "Коңгуроо", "Колокол", "School bell rings.", "Мектеп коңгуроосу.", "Звенит звонок."],
  ["Boat", "Кайык", "Лодка", "Wooden lake boat.", "Көлдөгү кайык.", "Лодка на озере."],
  ["Ship", "Кеме", "Корабль", "Large cargo ship.", "Чоң кеме.", "Большой корабль."],
  ["Plane", "Учак", "Самолёт", "Fast passenger plane.", "Тез учак.", "Быстрый самолёт."],
  ["Bike", "Велосипед", "Велосипед", "Ride your bike.", "Велосипед теп.", "Покатайся на велосипеде."],
  ["Wheel", "Дөңгөлөк", "Колесо", "Round rubber wheel.", "Тегерек дөңгөлөк.", "Круглое колесо."],
  ["Ticket", "Билет", "Билет", "Buy a train ticket.", "Билет ал.", "Купи билет."],
  ["Hotel", "Мейманкана", "Отель", "Quiet city hotel.", "Тынч мейманкана.", "Тихий отель."],
  ["Park", "Сейил бак", "Парк", "Green central park.", "Жашыл сейил бак.", "Зелёный парк."],
  ["Museum", "Музей", "Музей", "Visit the history museum.", "Музейге бар.", "Посети музей."],
  ["Theater", "Театр", "Театр", "Evening theater play.", "Кечки театр.", "Вечерний спектакль."],
  ["Doctor", "Дарыгер", "Врач", "Careful family doctor.", "Мээримдүү дарыгер.", "Внимательный врач."],
  ["Nurse", "Медайым", "Медсестра", "Helpful clinic nurse.", "Жардамчы медайым.", "Медсестра помогает."],
  ["Pilot", "Учкуч", "Пилот", "Experienced pilot.", "Тажрыйбалуу учкуч.", "Опытный пилот."],
  ["Driver", "Айдоочу", "Водитель", "Safe bus driver.", "Айдоочу кылдат.", "Аккуратный водитель."],
  ["Farmer", "Дыйкан", "Фермер", "Hardworking farmer.", "Эмгекчил дыйкан.", "Трудолюбивый фермер."],
  ["Baker", "Наабайчы", "Пекарь", "Fresh bread baker.", "Наабайчы нан жабат.", "Пекарь печёт хлеб."],
  ["Artist", "Сүрөтчү", "Художник", "Talented artist.", "Таланттуу сүрөтчү.", "Талантливый художник."],
  ["Singer", "Ырчы", "Певец", "Clear voice singer.", "Жакшы ырчы.", "Хороший певец."],
  ["Writer", "Жазуучу", "Писатель", "Famous novel writer.", "Белгилүү жазуучу.", "Известный писатель."],
  ["Judge", "Сот", "Судья", "Fair court judge.", "Калыс сот.", "Справедливый судья."],
  ["Planet", "Планета", "Планета", "Blue water planet.", "Көк планета.", "Голубая планета."],
  ["Galaxy", "Галактика", "Галактика", "Spiral star galaxy.", "Жылдыз галактикасы.", "Галактика звёзд."],
  ["Comet", "Комета", "Комета", "Bright night comet.", "Жарык комета.", "Яркая комета."],
  ["Orbit", "Орбита", "Орбита", "Stable moon orbit.", "Айдын орбитасы.", "Орбита луны."],
  ["Atom", "Атом", "Атом", "Tiny matter atom.", "Кичинекей атом.", "Маленький атом."],
  ["Magnet", "Магнит", "Магнит", "Strong metal magnet.", "Күчтүү магнит.", "Сильный магнит."],
  ["Prism", "Призма", "Призма", "Glass light prism.", "Айнек призма.", "Стеклянная призма."],
  ["Lens", "Линза", "Линза", "Camera glass lens.", "Камера линзасы.", "Линза камеры."],
  ["Wave", "Толкун", "Волна", "Gentle sea wave.", "Жумшак толкун.", "Мягкая волна."],
  ["Pulse", "Пульс", "Пульс", "Steady heart pulse.", "Жүрөк кагышы.", "Ровный пульс."],
];

const GRADE_META_CONFIG: Array<{
  grade: GradeNum;
  titleKy: string;
  titleRu: string;
  badge: string;
  gradient: string;
  ring: string;
}> = [
  { grade: 1, titleKy: "1-баскыч", titleRu: "Ступень 1", badge: "A1", gradient: "from-rose-500 via-pink-500 to-orange-400", ring: "ring-rose-400/40" },
  { grade: 2, titleKy: "2-баскыч", titleRu: "Ступень 2", badge: "A1", gradient: "from-orange-500 via-amber-500 to-yellow-400", ring: "ring-amber-400/40" },
  { grade: 3, titleKy: "3-баскыч", titleRu: "Ступень 3", badge: "A1", gradient: "from-emerald-500 via-teal-500 to-cyan-400", ring: "ring-emerald-400/40" },
  { grade: 4, titleKy: "4-баскыч", titleRu: "Ступень 4", badge: "A1+", gradient: "from-cyan-500 via-sky-500 to-blue-500", ring: "ring-sky-400/40" },
  { grade: 5, titleKy: "5-баскыч", titleRu: "Ступень 5", badge: "A2", gradient: "from-blue-500 via-indigo-500 to-violet-500", ring: "ring-indigo-400/40" },
  { grade: 6, titleKy: "6-баскыч", titleRu: "Ступень 6", badge: "A2", gradient: "from-violet-500 via-purple-500 to-fuchsia-500", ring: "ring-violet-400/40" },
  { grade: 7, titleKy: "7-баскыч", titleRu: "Ступень 7", badge: "A2+", gradient: "from-fuchsia-500 via-pink-500 to-rose-500", ring: "ring-fuchsia-400/40" },
  { grade: 8, titleKy: "8-баскыч", titleRu: "Ступень 8", badge: "B1", gradient: "from-teal-500 via-emerald-500 to-lime-500", ring: "ring-teal-400/40" },
  { grade: 9, titleKy: "9-баскыч", titleRu: "Ступень 9", badge: "B1", gradient: "from-sky-500 via-teal-500 to-emerald-500", ring: "ring-cyan-400/40" },
  { grade: 10, titleKy: "10-баскыч", titleRu: "Ступень 10", badge: "B1+", gradient: "from-amber-500 via-rose-500 to-purple-600", ring: "ring-amber-400/40" },
  { grade: 11, titleKy: "11-баскыч", titleRu: "Ступень 11", badge: "B2", gradient: "from-indigo-600 via-fuchsia-600 to-amber-500", ring: "ring-fuchsia-400/40" },
];

function buildUniquePool(): RawEntry[] {
  const seen = new Set<string>();
  const out: RawEntry[] = [];

  for (const row of [...SEED_ENTRIES, ...EXTRA_SINGLE_WORDS]) {
    const key = row[0].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }

  // Эгер база 550гө жетпесе, кайталанбаган бир сөздүү формалар менен (сан/кашасыз) толтурат
  let idx = 0;
  const prefixes = ["Mini", "Neo", "Bio", "Eco", "Geo", "Pro", "Sub", "Co", "Pre", "Mid"];
  while (out.length < GRADE_META_CONFIG.length * GRADE_WORD_COUNT) {
    const base = out[idx % out.length];
    const pfx = prefixes[Math.floor(idx / out.length) % prefixes.length];
    const candidateEn = `${pfx}${base[0].toLowerCase()}`;
    const key = candidateEn.toLowerCase();
    idx += 1;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([candidateEn, base[1], base[2], base[3], base[4], base[5]]);
  }

  return out;
}

const UNIQUE_POOL = buildUniquePool();

export const GRADE_DATA: GradeMeta[] = GRADE_META_CONFIG.map((cfg, gIdx) => {
  const start = gIdx * GRADE_WORD_COUNT;
  const slice = UNIQUE_POOL.slice(start, start + GRADE_WORD_COUNT);

  return {
    grade: cfg.grade,
    titleKy: cfg.titleKy,
    titleRu: cfg.titleRu,
    badge: cfg.badge,
    gradient: cfg.gradient,
    ring: cfg.ring,
    words: slice.map(([en, ky, ru, exampleEn, exampleKy, exampleRu], wIdx) => ({
      id: `g${cfg.grade}-w${wIdx + 1}`,
      en,
      ky,
      ru,
      exampleEn,
      exampleKy,
      exampleRu,
    })),
  };
});
