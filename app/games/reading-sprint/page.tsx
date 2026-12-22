'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

type WordState = 1 | 2; // 1: окулду / прочитано, 2: ката / ошибка
type UiLang = 'ky' | 'ru';

interface StudentRecord {
  id: string;
  name: string;
  gradeBand: string;
  durationSec: number;
  readCount: number;
  errorCount: number;
  wpm: number;
  accuracy: number;
  levelIndex: number;
  textId: string;
  createdAt: string;
}

interface QuestionItem {
  q: string;
  options: string[];
  correct: number;
}

interface ReadingTextItem {
  id: string;
  title: string;
  gradeBand: string;
  topic: string;
  text: string;
  questions: QuestionItem[];
  isPro?: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const GRADE_BANDS = [
  '1-класс',
  '2-класс',
  '3-класс',
  '4-класс',
  '5-6-класс',
  '7-9-класс',
  '9-11-класс',
] as const;

const GRADE_NORMS: Record<string, { min: number; good: number; great: number }> = {
  '1-класс': { min: 20, good: 35, great: 50 },
  '2-класс': { min: 35, good: 55, great: 75 },
  '3-класс': { min: 50, good: 75, great: 95 },
  '4-класс': { min: 65, good: 90, great: 115 },
  '5-6-класс': { min: 75, good: 105, great: 130 },
  '7-9-класс': { min: 90, good: 120, great: 150 },
  '9-11-класс': { min: 105, good: 135, great: 170 },
};

const UI_TEXT = {
  ky: {
    clear: 'Тазалоо',
    norm: 'Норма',
    wpmUnit: 'сөз/мүн',
    start: 'Баштоо',
    pause: 'Тыныгуу',
    fullscreen: 'Экран',
    exitFullscreen: 'Чыгуу',
    settings: 'Жөндөөлөр',
    panelMode: 'Панель режими',
    voiceUnsupported: 'Колдоого алынбайт',
    voiceListening: 'Угууда (токтотуу)',
    voiceBtn: 'Үн менен',
    nextText: 'Кийинки текст',
    randomText: 'Кокустук',
    proActive: 'Pro активдүү (демо)',
    proDemo: 'Pro режимин сынап көрүү',
    timeLabel: 'Убакыт',
    sec: 'сек',
    fontLabel: 'Шрифт',
    soundOn: 'Үн күйүк',
    soundOff: 'Үн өчүк',
    closeEditor: 'Редакторду жабуу',
    customText: 'Өз текст',
    titlePlaceholder: 'Тексттин аталышы',
    textPlaceholder: 'Өзүңүздүн текстиңизди жазыңыз же чаптаңыз...',
    hint: '1 басуу: окулду · 2 басуу: ката · 3 басуу: тазалоо · Сүрүү: окулду · 🎤 Үн менен: авто-белгилөө',
    allWords: 'Бардык сөздөр',
    errorsOnly: 'Каталарды гана',
    read: 'Окулду',
    errors: 'Ката',
    speed: 'Ылдамдык',
    accuracy: 'Тактык',
    level: 'Деңгээл',
    closeQuiz: 'Суроолорду жабуу',
    openQuiz: 'Түшүнүү суроолору',
    timeUp: 'Убакыт бүттү! Жыйынтык:',
    gradeLabel: 'класс',
    studentPlaceholder: 'Окуучунун аты-жөнү',
    saveJournal: 'Журналга сактоо',
    journalPro: 'Журнал (Pro)',
    score: 'Упай',
    journalTitle: 'Класс журналы',
    exportCsv: 'CSV / Excel жүктөө',
    colStudent: 'Окуучу',
    colGrade: 'Класс',
    colText: 'Текст',
    colErrors: 'Ката',
    colAccuracy: 'Тактык',
    colLevel: 'Деңгээл',
    heardPrefix: 'Угулган:',
    speakPrompt: 'сүйлөп көрүңүз...',
    langPrefix: 'Тил:',
    errLangNotSupported: 'Бул браузерде ky-KG колдолбойт — «RU» тандап көрүңүз',
    errMic: 'Микрофон катасы:',
    levels: ['Төмөн', 'Орточо', 'Жакшы', 'Мыкты'] as const,
    defaultStudent: 'Окуучу',
    topicQ: 'тексти кайсы темага арналган?',
    topicOpt1: 'Спорттук жарыш',
    topicOpt2: 'Космос кемеси',
    focusQ: 'Текстте эмнеге көңүл бурулат?',
    focusOpt0: 'Убакытты текке кетирүүгө',
    focusOpt1: 'Негизги маанини түшүнүүгө',
    focusOpt2: 'Сөздөрдү өткөрүп жиберүүгө',
    extraPart: (v: number) =>
      ` Бул ${v}-бөлүктө окуучулар негизги ойду бекемдеп, фактыларды салыштырат.`,
  },
  ru: {
    clear: 'Очистить',
    norm: 'Норма',
    wpmUnit: 'слов/мин',
    start: 'Старт',
    pause: 'Пауза',
    fullscreen: 'Экран',
    exitFullscreen: 'Выход',
    settings: 'Настройки',
    panelMode: 'Режим панели',
    voiceUnsupported: 'Не поддерживается',
    voiceListening: 'Слушаю (стоп)',
    voiceBtn: 'Голосом',
    nextText: 'След. текст',
    randomText: 'Случайный',
    proActive: 'Pro активен (демо)',
    proDemo: 'Проверить Pro режим',
    timeLabel: 'Время',
    sec: 'сек',
    fontLabel: 'Шрифт',
    soundOn: 'Звук вкл',
    soundOff: 'Звук выкл',
    closeEditor: 'Скрыть редактор',
    customText: 'Свой текст',
    titlePlaceholder: 'Название текста',
    textPlaceholder: 'Введите или вставьте свой текст...',
    hint: '1 клик: прочитано · 2 клика: ошибка · 3 клика: сброс · Свайп: прочитано · 🎤 Голосом: авто-отметка',
    allWords: 'Все слова',
    errorsOnly: 'Только ошибки',
    read: 'Прочитано',
    errors: 'Ошибок',
    speed: 'Скорость',
    accuracy: 'Точность',
    level: 'Уровень',
    closeQuiz: 'Скрыть вопросы',
    openQuiz: 'Вопросы на понимание',
    timeUp: 'Время вышло! Результат:',
    gradeLabel: 'класс',
    studentPlaceholder: 'ФИО ученика',
    saveJournal: 'В журнал',
    journalPro: 'Журнал (Pro)',
    score: 'Баллы',
    journalTitle: 'Журнал класса',
    exportCsv: 'Скачать CSV / Excel',
    colStudent: 'Ученик',
    colGrade: 'Класс',
    colText: 'Текст',
    colErrors: 'Ошибок',
    colAccuracy: 'Точность',
    colLevel: 'Уровень',
    heardPrefix: 'Распознано:',
    speakPrompt: 'начните читать вслух...',
    langPrefix: 'Язык:',
    errLangNotSupported: 'Браузер не поддерживает ky-KG — переключите на «RU»',
    errMic: 'Ошибка микрофона:',
    levels: ['Низкий', 'Средний', 'Хороший', 'Отличный'] as const,
    defaultStudent: 'Ученик',
    topicQ: 'какой теме посвящён текст?',
    topicOpt1: 'Спортивные гонки',
    topicOpt2: 'Космический корабль',
    focusQ: 'На что обращается внимание в тексте?',
    focusOpt0: 'На трату времени',
    focusOpt1: 'На понимание главного смысла',
    focusOpt2: 'На пропуск слов',
    extraPart: (v: number) =>
      ` В ${v}-й части ученики закрепляют главную мысль и сравнивают факты.`,
  },
} as const;

function getLevelIndex(wpm: number, gradeBand: string, accuracy: number): number {
  const norm = GRADE_NORMS[gradeBand] ?? { min: 70, good: 95, great: 125 };
  let idx = 0;
  if (wpm >= norm.great) idx = 3;
  else if (wpm >= norm.good) idx = 2;
  else if (wpm >= norm.min) idx = 1;

  if (accuracy < 75 && idx > 0) idx -= 1;
  else if (accuracy < 88 && idx === 3) idx = 2;

  return idx;
}

type SeedTemplate = {
  topicKy: string;
  topicRu: string;
  titleKy: string;
  titleRu: string;
  sentencesKy: string[];
  sentencesRu: string[];
};

const SEEDS_BY_GRADE: Record<string, SeedTemplate[]> = {
  '1-класс': [
    {
      topicKy: 'Табият',
      topicRu: 'Природа',
      titleKy: 'Күн жана ай',
      titleRu: 'Солнце и луна',
      sentencesKy: ['Таң атты.', 'Күн чыкты.', 'Асман ачык.', 'Чымчык сайрады.', 'Кеч кирди.'],
      sentencesRu: ['Наступило утро.', 'Взошло солнце.', 'Небо ясное.', 'Запела птица.', 'Пришёл вечер.'],
    },
    {
      topicKy: 'Үй-бүлө',
      topicRu: 'Семья',
      titleKy: 'Менин үйүм',
      titleRu: 'Мой дом',
      sentencesKy: ['Биздин үй чоң.', 'Апам чай куят.', 'Атам китеп окуйт.', 'Иним ойнойт.', 'Баарыбыз бирге.'],
      sentencesRu: ['Наш дом большой.', 'Мама наливает чай.', 'Папа читает книгу.', 'Брат играет.', 'Мы все вместе.'],
    },
    {
      topicKy: 'Жаныбарлар',
      topicRu: 'Животные',
      titleKy: 'Ак мышык',
      titleRu: 'Белый кот',
      sentencesKy: ['Үйдө мышык бар.', 'Ал сүт ичет.', 'Терезеде уктайт.', 'Чычкан аңдыйт.', 'Абдан шамдагай.'],
      sentencesRu: ['Дома живёт кот.', 'Он пьёт молоко.', 'Спит на окне.', 'Караулит мышь.', 'Очень ловкий.'],
    },
    {
      topicKy: 'Мектеп',
      topicRu: 'Школа',
      titleKy: 'Жаңы баштык',
      titleRu: 'Новый рюкзак',
      sentencesKy: ['Баштык жаңы.', 'Ичинде дептер бар.', 'Калем да жатат.', 'Мен сабакка барам.', 'Мугалим кубанат.'],
      sentencesRu: ['Рюкзак новый.', 'Внутри есть тетрадь.', 'Лежит и ручка.', 'Я иду на урок.', 'Учитель рад.'],
    },
    {
      topicKy: 'Мезгил',
      topicRu: 'Времена года',
      titleKy: 'Жаз келди',
      titleRu: 'Пришла весна',
      sentencesKy: ['Кар эриди.', 'Суу акты.', 'Бүрү ойгонду.', 'Күн жылыды.', 'Гүл ачты.'],
      sentencesRu: ['Растаял снег.', 'Потекла вода.', 'Проснулись почки.', 'Солнце пригрело.', 'Расцвёл цветок.'],
    },
    {
      topicKy: 'Тамак-аш',
      topicRu: 'Еда',
      titleKy: 'Таттуу алма',
      titleRu: 'Сладкое яблоко',
      sentencesKy: ['Бакта алма бышты.', 'Ал кызыл.', 'Биз үздүк.', 'Жууп жедик.', 'Абдан таттуу.'],
      sentencesRu: ['В саду поспело яблоко.', 'Оно красное.', 'Мы сорвали.', 'Помыли и съели.', 'Очень сладкое.'],
    },
  ],
  '2-класс': [
    {
      topicKy: 'Табият',
      topicRu: 'Природа',
      titleKy: 'Токойдогу сейил',
      titleRu: 'Прогулка в лесу',
      sentencesKy: ['Биз токойго бардык.', 'Бактар бийик.', 'Шамал акырын согот.', 'Куштар ырдайт.', 'Аба таза.'],
      sentencesRu: ['Мы пошли в лес.', 'Деревья высокие.', 'Ветер дует тихо.', 'Птицы поют.', 'Воздух чистый.'],
    },
    {
      topicKy: 'Достук',
      topicRu: 'Дружба',
      titleKy: 'Чыныгы дос',
      titleRu: 'Настоящий друг',
      sentencesKy: ['Азат менин досум.', 'Экөөбүз чогуу окуйбуз.', 'Оюнчукту бөлүшөбүз.', 'Бири-бирибизге жардам беребиз.', 'Достук бекем.'],
      sentencesRu: ['Азат мой друг.', 'Мы учимся вместе.', 'Делимся игрушками.', 'Помогаем друг другу.', 'Дружба крепкая.'],
    },
    {
      topicKy: 'Кесиптер',
      topicRu: 'Профессии',
      titleKy: 'Дарыгер',
      titleRu: 'Врач',
      sentencesKy: ['Дарыгер ооруканада иштейт.', 'Ал балдарды карайт.', 'Жылуу сөз айтат.', 'Дары жазып берет.', 'Элге кызмат кылат.'],
      sentencesRu: ['Врач работает в больнице.', 'Он лечит детей.', 'Говорит добрые слова.', 'Выписывает лекарства.', 'Служит людям.'],
    },
    {
      topicKy: 'Транспорт',
      topicRu: 'Транспорт',
      titleKy: 'Кызыл автобус',
      titleRu: 'Красный автобус',
      sentencesKy: ['Аялдамага автобус келди.', 'Эл отурду.', 'Айдоочу кылдат айдайт.', 'Мектепке тез жеттик.', 'Баары ыраазы.'],
      sentencesRu: ['К остановке подошёл автобус.', 'Люди вошли.', 'Водитель ведёт аккуратно.', 'До школы доехали быстро.', 'Все довольны.'],
    },
    {
      topicKy: 'Спорт',
      topicRu: 'Спорт',
      titleKy: 'Эртең мененки машыгуу',
      titleRu: 'Утренняя зарядка',
      sentencesKy: ['Эрте турам.', 'Колду сууйм.', 'Секирем.', 'Чуркайм.', 'Ден соолук чың.'],
      sentencesRu: ['Встаю рано.', 'Умываюсь.', 'Прыгаю.', 'Бегаю.', 'Здоровье крепкое.'],
    },
    {
      topicKy: 'Жаныбарлар',
      topicRu: 'Животные',
      titleKy: 'Күчүк Бек',
      titleRu: 'Щенок Бек',
      sentencesKy: ['Күчүктүн аты Бек.', 'Ал үрөт.', 'Сөөк кемирет.', 'Короону кайтарат.', 'Ишенимдүү дос.'],
      sentencesRu: ['Щенка зовут Бек.', 'Он лает.', 'Грызёт кость.', 'Охраняет двор.', 'Верный друг.'],
    },
  ],
  '3-класс': [
    {
      topicKy: 'Тарых',
      topicRu: 'История',
      titleKy: 'Байыркы жол',
      titleRu: 'Древняя дорога',
      sentencesKy: ['Ата-бабалар тоо менен жүрүшкөн.', 'Кербендер соода кылган.', 'Жолдо булактар болгон.', 'Эл меймандос эле.', 'Тарых унутулбайт.'],
      sentencesRu: ['Предки шли через горы.', 'Караваны вели торговлю.', 'В пути были родники.', 'Народ был гостеприимным.', 'История не забывается.'],
    },
    {
      topicKy: 'География',
      topicRu: 'География',
      titleKy: 'Тоо суусу',
      titleRu: 'Горная река',
      sentencesKy: ['Мөңгү эрип сууга айланат.', 'Суу ылдый агат.', 'Таштарды жылмалайт.', 'Өрөөндү жашылдантат.', 'Өмүр берет.'],
      sentencesRu: ['Ледник тает и питает реку.', 'Вода течёт вниз.', 'Обтачивает камни.', 'Оживляет долину.', 'Дарит жизнь.'],
    },
    {
      topicKy: 'Эмгек',
      topicRu: 'Труд',
      titleKy: 'Бак тигүү',
      titleRu: 'Посадка сада',
      sentencesKy: ['Жазында көчөт отургуздук.', 'Күн сайын сугардык.', 'Жерди жумшарттык.', 'Күздө мөмө берет.', 'Эмгек акталат.'],
      sentencesRu: ['Весной посадили саженцы.', 'Поливали каждый день.', 'Рыхлили землю.', 'Осенью будет урожай.', 'Труд окупается.'],
    },
    {
      topicKy: 'Маданият',
      topicRu: 'Культура',
      titleKy: 'Боз үй',
      titleRu: 'Юрта',
      sentencesKy: ['Боз үй жеңил жана жылуу.', 'Түндүгүнөн жарык түшөт.', 'Ичи кооз оймолуу.', 'Көчмөн турмуштун белгиси.', 'Сыймык менен сакталат.'],
      sentencesRu: ['Юрта лёгкая и тёплая.', 'Сверху падает свет.', 'Внутри красивые узоры.', 'Символ кочевой жизни.', 'Бережно хранится.'],
    },
    {
      topicKy: 'Тил',
      topicRu: 'Язык',
      titleKy: 'Китеп — билим булагы',
      titleRu: 'Книга — источник знаний',
      sentencesKy: ['Китеп ойду өстүрөт.', 'Сөз байлыгын арттырат.', 'Жаңы дүйнөнү ачат.', 'Китепти таза кармайлы.', 'Окуу — өнүгүү.'],
      sentencesRu: ['Книга развивает мышление.', 'Обогащает речь.', 'Открывает новый мир.', 'Бережём книги.', 'Чтение — развитие.'],
    },
    {
      topicKy: 'Коопсуздук',
      topicRu: 'Безопасность',
      titleKy: 'Жол эрежеси',
      titleRu: 'Правила дороги',
      sentencesKy: ['Жолдон өтүүдө эки жакты кара.', 'Светофордун түсүн байка.', 'Жөө адам өтмөгү менен бас.', 'Эреже өмүрдү сактайт.', 'Ар дайым сак бол.'],
      sentencesRu: ['Переходя дорогу, посмотри по сторонам.', 'Следи за светофором.', 'Иди по зебре.', 'Правила берегут жизнь.', 'Будь внимателен.'],
    },
  ],
  '4-класс': [
    {
      topicKy: 'География',
      topicRu: 'География',
      titleKy: 'Ала-Тоо чокулары',
      titleRu: 'Вершины Ала-Тоо',
      sentencesKy: ['Кыргызстандын тоолору асман тирейт.', 'Мөңгүлөр дарыяларды толуктайт.', 'Жайлоодо мал оттойт.', 'Абасы мөлтүр.', 'Табиятты коргоо — парз.'],
      sentencesRu: ['Горы Кыргызстана уходят в небо.', 'Ледники питают реки.', 'На жайлоо пасётся скот.', 'Воздух прозрачный.', 'Охранять природу — долг.'],
    },
    {
      topicKy: 'Табият',
      topicRu: 'Природа',
      titleKy: 'Кызыл китеп',
      titleRu: 'Красная книга',
      sentencesKy: ['Сейрек кездешүүчү жаныбарлар корголот.', 'Илбирс тоонун көркү.', 'Алардын санын көбөйтүү керек.', 'Жаратылыш тең салмакта болот.', 'Ар бир адам жооптуу.'],
      sentencesRu: ['Редкие виды находятся под защитой.', 'Барс — украшение гор.', 'Важно сохранять их численность.', 'Природа держится на равновесии.', 'Каждый несёт ответственность.'],
    },
    {
      topicKy: 'Илим',
      topicRu: 'Наука',
      titleKy: 'Суунун айланышы',
      titleRu: 'Круговорот воды',
      sentencesKy: ['Күн нуру сууну буулантат.', 'Буу булутка айланат.', 'Жамгыр болуп жерге түшөт.', 'Дарыяларга кошулат.', 'Табиятта тынымсыз жүрөт.'],
      sentencesRu: ['Солнце испаряет воду.', 'Пар превращается в облака.', 'Дождь падает на землю.', 'Вода возвращается в реки.', 'Процесс идёт непрерывно.'],
    },
    {
      topicKy: 'Маданият',
      topicRu: 'Культура',
      titleKy: 'Комуз үнү',
      titleRu: 'Звук комуза',
      sentencesKy: ['Комуз үч кылдан турат.', 'Күүлөр муундан муунга өтөт.', 'Жүрөккө жылуулук берет.', 'Кыргыз элинин мурасы.', 'Дүйнөгө таанымал.'],
      sentencesRu: ['У комуза три струны.', 'Мелодии передаются поколениями.', 'Согревают душу.', 'Наследие кыргызского народа.', 'Известно в мире.'],
    },
    {
      topicKy: 'Экология',
      topicRu: 'Экология',
      titleKy: 'Таза айлана-чөйрө',
      titleRu: 'Чистая среда',
      sentencesKy: ['Таштандыны өз ордуна ташта.', 'Пластикти азайтуу пайдалуу.', 'Бак-дарактар абаны тазалайт.', 'Тазалык ден соолуктун кепилдиги.', 'Келечекке кам көр.'],
      sentencesRu: ['Сортируйте отходы.', 'Сокращайте пластик.', 'Деревья очищают воздух.', 'Чистота — залог здоровья.', 'Берегите будущее.'],
    },
    {
      topicKy: 'Тарых',
      topicRu: 'История',
      titleKy: 'Улуу Жибек жолу',
      titleRu: 'Великий Шёлковый путь',
      sentencesKy: ['Байыркы соода каттамы өткөн.', 'Маданияттар алмашкан.', 'Шаарлар өнүккөн.', 'Элдер жакындашкан.', 'Мурас сакталган.'],
      sentencesRu: ['Проходил древний торговый путь.', 'Обменивались культуры.', 'Росли города.', 'Сближались народы.', 'Наследие сохранилось.'],
    },
  ],
  '5-6-класс': [
    {
      topicKy: 'География',
      topicRu: 'География',
      titleKy: 'Ысык-Көл сырлары',
      titleRu: 'Тайны Иссык-Куля',
      sentencesKy: ['Ысык-Көл бийик тоолордун койнунда жайгашкан.', 'Туздуулугунан улам кышында тоңбойт.', 'Жээгинде кумдуу пляждар көп.', 'Эл аралык курорттук аймак.', 'Экологиясын сактоо маанилүү.'],
      sentencesRu: ['Иссык-Куль лежит между высокими хребтами.', 'Из-за солёности не замерзает зимой.', 'На берегах много песчаных пляжей.', 'Международный курортный край.', 'Важно беречь экологию.'],
    },
    {
      topicKy: 'Тарых',
      topicRu: 'История',
      titleKy: 'Сулайман-Тоо',
      titleRu: 'Сулайман-Тоо',
      sentencesKy: ['Ош шаарынын борборунда орун алган.', 'Байыркы зыярат жана тарыхый жай.', 'Үңкүрлөрү жана таш сүрөттөрү бар.', 'Маданий мурастар тизмесине кирген.', 'Урпактарга аманат.'],
      sentencesRu: ['Расположена в центре города Ош.', 'Древний исторический памятник.', 'Есть пещеры и наскальные рисунки.', 'Входит в список наследия.', 'Достояние поколений.'],
    },
    {
      topicKy: 'Биология',
      topicRu: 'Биология',
      titleKy: 'Өсүмдүктөрдүн дем алуусу',
      titleRu: 'Дыхание растений',
      sentencesKy: ['Жалбырактар көмүр кычкыл газын сиңирет.', 'Фотосинтез процессинде кычкылтек бөлүнөт.', 'Жарык жана суу негизги шарт.', 'Токойлор планетанын өпкөсү.', 'Жашыл аймакты кеңейтели.'],
      sentencesRu: ['Листья поглощают углекислый газ.', 'При фотосинтезе выделяется кислород.', 'Свет и вода — главные условия.', 'Леса — лёгкие планеты.', 'Расширяем зелёные зоны.'],
    },
    {
      topicKy: 'Математика',
      topicRu: 'Математика',
      titleKy: 'Сандардын сыры',
      titleRu: 'Тайна чисел',
      sentencesKy: ['Математика логикалык ой жүгүртүүнү өстүрөт.', 'Эсептөө турмушта күн сайын керек.', 'Маселе чыгаруу чыдамкайлыкты үйрөтөт.', 'Формулалар тартипти түшүндүрөт.', 'Машыгуу тактыкты берет.'],
      sentencesRu: ['Математика развивает логику.', 'Счёт нужен каждый день.', 'Решение задач учит терпению.', 'Формулы объясняют порядок.', 'Практика даёт точность.'],
    },
    {
      topicKy: 'Адабият',
      topicRu: 'Литература',
      titleKy: 'Жомоктун мааниси',
      titleRu: 'Смысл сказки',
      sentencesKy: ['Жомоктордо жакшылык дайыма жеңет.', 'Каармандар акылмандык көрсөтөт.', 'Тарбиялык мааниси терең.', 'Кыялды байытат.', 'Окууну кызыктуу кылат.'],
      sentencesRu: ['В сказках добро побеждает зло.', 'Герои проявляют мудрость.', 'Воспитательный смысл глубок.', 'Развивает воображение.', 'Делает чтение живым.'],
    },
    {
      topicKy: 'Санарип',
      topicRu: 'Цифра',
      titleKy: 'Компьютердик сабаттуулук',
      titleRu: 'Цифровая грамотность',
      sentencesKy: ['Маалыматты туура издөө зарыл.', 'Булактын ишенимдүүлүгүн текшер.', 'Жеке маалыматты корго.', 'Технология окууга көмөктөшөт.', 'Ченем менен колдон.'],
      sentencesRu: ['Важно правильно искать данные.', 'Проверяйте источники.', 'Защищайте личные данные.', 'Технологии помогают учёбе.', 'Соблюдайте меру.'],
    },
  ],
  '7-9-класс': [
    {
      topicKy: 'Адабият',
      topicRu: 'Литература',
      titleKy: 'Манас эпосунун кубаты',
      titleRu: 'Сила эпоса Манас',
      sentencesKy: ['Эпос элдин тарыхын жана философиясын камтыйт.', 'Манасчылар оозеки өнөрдү сактаган.', 'Биримдик жана эркиндик идеясы өлбөс.', 'Дүйнөлүк эпостордун катарында турат.', 'Терең изилдөөгө татыктуу.'],
      sentencesRu: ['Эпос хранит историю и философию народа.', 'Манасчи сберегли устное искусство.', 'Идеи единства и свободы вечны.', 'Занимает место в мировом наследии.', 'Заслуживает глубокого изучения.'],
    },
    {
      topicKy: 'Физика',
      topicRu: 'Физика',
      titleKy: 'Энергиянын сакталуу мыйзамы',
      titleRu: 'Закон сохранения энергии',
      sentencesKy: ['Энергия жоктан пайда болбойт жана жоголбойт.', 'Ал бир түрүнөн экинчисине өтөт.', 'Техниканын өнүгүшүнө негиз болот.', 'Табият кубулуштарын түшүндүрөт.', 'Илимдин таянычы.'],
      sentencesRu: ['Энергия не возникает из ниоткуда и не исчезает.', 'Она переходит из одной формы в другую.', 'Лежит в основе техники.', 'Объясняет природные явления.', 'Опора науки.'],
    },
    {
      topicKy: 'Тарых',
      topicRu: 'История',
      titleKy: 'Мамлекеттүүлүктүн калыптанышы',
      titleRu: 'Становление государственности',
      sentencesKy: ['Тарыхый окуялар себеп-натыйжа менен байланышат.', 'Архивдер өткөндүн күбөсү.', 'Улуттук баалуулуктар убакыт сыноосунан өтөт.', 'Сабак алуу келечекти бекемдейт.', 'Талдоо маанилүү.'],
      sentencesRu: ['События связаны причинно-следственно.', 'Архивы хранят свидетельства.', 'Ценности проходят проверку временем.', 'Выводы укрепляют будущее.', 'Важен анализ.'],
    },
    {
      topicKy: 'География',
      topicRu: 'География',
      titleKy: 'Климаттын өзгөрүшү',
      titleRu: 'Изменение климата',
      sentencesKy: ['Глобалдык температура акырындык менен өсүүдө.', 'Мөңгүлөрдүн азайышы суу ресурстарына таасир этет.', 'Жашыл энергетикага өтүү актуалдуу.', 'Эл аралык кызматташтык зарыл.', 'Чечимдер бүгүн кабыл алынат.'],
      sentencesRu: ['Глобальная температура постепенно растёт.', 'Таяние ледников влияет на водные ресурсы.', 'Актуален переход к зелёной энергии.', 'Нужно международное сотрудничество.', 'Решения принимаются сегодня.'],
    },
    {
      topicKy: 'Информатика',
      topicRu: 'Информатика',
      titleKy: 'Алгоритм жана логика',
      titleRu: 'Алгоритм и логика',
      sentencesKy: ['Алгоритм — маселени чечүүнүн так тартиби.', 'Структураланган ой жүгүртүү катаны азайтат.', 'Код жазуу чыгармачылыкты талап кылат.', 'Автоматташтыруу эмгекти жеңилдетет.', 'Үзгүлтүксүз үйрөнүү керек.'],
      sentencesRu: ['Алгоритм — точный порядок решения задачи.', 'Структурное мышление снижает ошибки.', 'Программирование требует творчества.', 'Автоматизация облегчает труд.', 'Нужно учиться постоянно.'],
    },
    {
      topicKy: 'Коом',
      topicRu: 'Общество',
      titleKy: 'Жарандык жоопкерчилик',
      titleRu: 'Гражданская ответственность',
      sentencesKy: ['Укук менен милдет эриш-аркак жүрөт.', 'Коомдук демилгелер аймакты өнүктүрөт.', 'Сынчыл ой жүгүртүү жалган маалыматтан коргойт.', 'Диалог — туруктуулуктун негизи.', 'Активдүү жаран болуу маанилүү.'],
      sentencesRu: ['Права и обязанности идут рядом.', 'Инициативы развивают регион.', 'Критическое мышление защищает от фейков.', 'Диалог — основа устойчивости.', 'Важно быть активным гражданином.'],
    },
  ],
  '9-11-класс': [
    {
      topicKy: 'Илим',
      topicRu: 'Наука',
      titleKy: 'Жасалма интеллект жана билим',
      titleRu: 'ИИ и образование',
      sentencesKy: ['Заманбап моделдер окуу материалдарын тез талдайт.', 'Мугалимдин ордун баспай, курал катары кызмат кылат.', 'Этика жана автордук укук маселелери маанилүү.', 'Текшерүү жана сын көз караш зарыл.', 'Сапаттуу билимге жол ачат.'],
      sentencesRu: ['Современные модели быстро анализируют материалы.', 'Они служат инструментом, не заменяя педагога.', 'Важны вопросы этики и авторского права.', 'Необходимы проверка и критика.', 'Открывают путь к знаниям.'],
    },
    {
      topicKy: 'Экономика',
      topicRu: 'Экономика',
      titleKy: 'Туруктуу өнүгүү',
      titleRu: 'Устойчивое развитие',
      sentencesKy: ['Экономикалык өсүш экологияга зыян келтирбеши керек.', 'Инновация жана билим капиталы чечүүчү роль ойнойт.', 'Ресурстарды натыйжалуу бөлүштүрүү маанилүү.', 'Ишкердик демилге жаңы мүмкүнчүлүктөрдү ачат.', 'Узак мөөнөттүү пландоо зарыл.'],
      sentencesRu: ['Рост экономики не должен вредить экологии.', 'Ключевую роль играют инновации и знания.', 'Важно эффективно распределять ресурсы.', 'Предпринимательство открывает возможности.', 'Нужно долгосрочное планирование.'],
    },
    {
      topicKy: 'Философия',
      topicRu: 'Философия',
      titleKy: 'Сынчыл ой жүгүртүү',
      titleRu: 'Критическое мышление',
      sentencesKy: ['Ар бир пикир далилге таянышы керек.', 'Когнитивдик каталарды таануу чечимди тактайт.', 'Суроо берүү — билимдин башаты.', 'Ар түрдүү көз карашты угуу маданияты зарыл.', 'Өз алдынчалыкты калыптандырат.'],
      sentencesRu: ['Любое суждение должно опираться на факты.', 'Учёт когнитивных искажений уточняет выбор.', 'Вопрос — начало познания.', 'Важна культура дискуссии.', 'Формирует самостоятельность.'],
    },
    {
      topicKy: 'Тарых',
      topicRu: 'История',
      titleKy: 'Глобалдашуу доору',
      titleRu: 'Эпоха глобализации',
      sentencesKy: ['Маалымат чек арасыз тез тарайт.', 'Улуттук тилди жана маданиятты сактоо артыкчылык.', 'Санариптик экономика жаңы кесиптерди жаратат.', 'Атаандаштык билимге байланган.', 'Ийкемдүүлүк — башкы сапат.'],
      sentencesRu: ['Информация распространяется без границ.', 'Сохранение языка и культуры — приоритет.', 'Цифровая экономика создаёт профессии.', 'Конкурентоспособность зависит от знаний.', 'Гибкость — ключевой навык.'],
    },
    {
      topicKy: 'Биология',
      topicRu: 'Биология',
      titleKy: 'Генетика жана медицина',
      titleRu: 'Генетика и медицина',
      sentencesKy: ['Илимдеги ачылыштар дарылоо ыкмаларын өзгөрттү.', 'Профилактика жана сергек жашоо негизги орунду ээлейт.', 'Биоэтика коомдук көзөмөлдү талап кылат.', 'Изилдөө маданияты өмүрдү узартат.', 'Илимге ишеним маанилүү.'],
      sentencesRu: ['Открытия изменили подходы к лечению.', 'Профилактика и ЗОЖ выходят на первый план.', 'Биоэтика требует контроля общества.', 'Научная культура продлевает жизнь.', 'Важно доверие к науке.'],
    },
    {
      topicKy: 'Кесип',
      topicRu: 'Карьера',
      titleKy: 'Өмүр бою окуу',
      titleRu: 'Обучение всю жизнь',
      sentencesKy: ['Технология тез өзгөргөн заманда кайра үйрөнүү зарыл.', 'Практикалык көндүмдөр теорияны бекемдейт.', 'Командада иштөө ийгиликке жеткирет.', 'Максатты так коюу мотивация берет.', 'Ар бир кадам тажрыйба.'],
      sentencesRu: ['В эпоху перемен важно переобучаться.', 'Практика закрепляет теорию.', 'Работа в команде ведёт к успеху.', 'Чёткая цель мотивирует.', 'Каждый шаг — опыт.'],
    },
  ],
};

function buildTextsForGrade(
  gradeBand: string,
  uiLang: UiLang,
  targetCount = 30
): ReadingTextItem[] {
  const seeds = SEEDS_BY_GRADE[gradeBand] ?? SEEDS_BY_GRADE['5-6-класс'];
  const t = UI_TEXT[uiLang];
  const items: ReadingTextItem[] = [];

  for (let i = 0; i < targetCount; i += 1) {
    const seed = seeds[i % seeds.length];
    const variant = Math.floor(i / seeds.length) + 1;
    const baseTitle = uiLang === 'ky' ? seed.titleKy : seed.titleRu;
    const topic = uiLang === 'ky' ? seed.topicKy : seed.topicRu;
    const sentences = uiLang === 'ky' ? seed.sentencesKy : seed.sentencesRu;
    const extraLine = variant === 1 ? '' : t.extraPart(variant);

    items.push({
      id: `${gradeBand}-${i + 1}`,
      title: variant === 1 ? baseTitle : `${baseTitle} (${variant})`,
      gradeBand,
      topic,
      text: `${sentences.join(' ')}${extraLine}`.trim(),
      isPro: gradeBand === '9-11-класс' && i >= 25,
      questions: [
        {
          q: `"${baseTitle}" ${t.topicQ}`,
          options: [topic, t.topicOpt1, t.topicOpt2],
          correct: 0,
        },
        {
          q: t.focusQ,
          options: [t.focusOpt0, t.focusOpt1, t.focusOpt2],
          correct: 1,
        },
      ],
    });
  }

  return items;
}

const TEXT_BANK: Record<UiLang, Record<string, ReadingTextItem[]>> = {
  ky: Object.fromEntries(GRADE_BANDS.map((g) => [g, buildTextsForGrade(g, 'ky', 30)])),
  ru: Object.fromEntries(GRADE_BANDS.map((g) => [g, buildTextsForGrade(g, 'ru', 30)])),
};

function toComparableToken(w: string): string {
  return w
    .toLowerCase()
    .replace(/[.,!?;:«»"()—–-]/g, '')
    .replace(/ё/g, 'е')
    .trim();
}

function isTokenMatch(targetRaw: string, spokenRaw: string): boolean {
  const t = toComparableToken(targetRaw);
  const s = toComparableToken(spokenRaw);
  if (!t || !s) return false;
  if (t === s) return true;
  if (t.length >= 4 && s.length >= 4) {
    const prefixLen = Math.min(t.length, s.length, 5);
    if (t.slice(0, prefixLen) === s.slice(0, prefixLen)) return true;
  }
  return false;
}

export default function ReadingSprintPage() {
  const [uiLang, setUiLang] = useState<UiLang>('ky');
  const t = UI_TEXT[uiLang];

  const [isProUser, setIsProUser] = useState(false);
  const [gradeBand, setGradeBand] = useState<string>('5-6-класс');
  const [textIndex, setTextIndex] = useState(0);
  const [isCustomText, setIsCustomText] = useState(false);

  const gradeItems = TEXT_BANK[uiLang][gradeBand] ?? TEXT_BANK[uiLang]['5-6-класс'];
  const currentItem = gradeItems[textIndex % gradeItems.length];

  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');
  const [customQuestions, setCustomQuestions] = useState<QuestionItem[]>([]);

  const title = isCustomText ? customTitle : currentItem.title;
  const text = isCustomText ? customText : currentItem.text;
  const activeQuestions = isCustomText ? customQuestions : currentItem.questions;

  const [durationSec, setDurationSec] = useState(60);
  const [timeLeft, setTimeLeft] = useState(60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  const [panelMode, setPanelMode] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [fontScale, setFontScale] = useState<number>(24);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [voiceLang, setVoiceLang] = useState<'ky-KG' | 'ru-RU'>('ky-KG');
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'unsupported'>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceEnabledRef = useRef(false);
  const cursorRef = useRef(0);

  const [states, setStates] = useState<Record<number, WordState>>({});
  const isPointerDownRef = useRef(false);
  const lastSwipedIdxRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  const [studentName, setStudentName] = useState('');
  const [records, setRecords] = useState<StudentRecord[]>([]);

  const words = useMemo(
    () => text.trim().split(/\s+/).filter(Boolean),
    [text]
  );

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const stopVoiceListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setVoiceEnabled(false);
    setVoiceStatus((prev) => (prev === 'unsupported' ? 'unsupported' : 'idle'));
  };

  const playTone = (freq: number, durationMs = 140) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
      setTimeout(() => ctx.close().catch(() => {}), durationMs + 50);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          setFinished(true);
          stopVoiceListening();
          playTone(880, 320);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled]);

  useEffect(() => {
    const onUp = () => {
      isPointerDownRef.current = false;
      lastSwipedIdxRef.current = null;
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopVoiceListening();
    };
  }, []);

  const readCount = useMemo(
    () => Object.values(states).filter((v) => v === 1).length,
    [states]
  );
  const errorCount = useMemo(
    () => Object.values(states).filter((v) => v === 2).length,
    [states]
  );

  const elapsedSec = Math.max(1, durationSec - timeLeft);
  const wpm = finished
    ? Math.round((readCount / durationSec) * 60)
    : Math.round((readCount / elapsedSec) * 60);

  const totalMarked = readCount + errorCount;
  const accuracy =
    totalMarked > 0 ? Math.round((readCount / totalMarked) * 100) : 100;

  const levelIndex = getLevelIndex(wpm, gradeBand, accuracy);
  const level = t.levels[levelIndex];

  const markSpokenTranscript = (transcript: string) => {
    const spokenTokens = transcript
      .split(/\s+/)
      .map(toComparableToken)
      .filter(Boolean);

    if (spokenTokens.length === 0 || words.length === 0) return;

    setStates((prev) => {
      const next = { ...prev };
      let pos = cursorRef.current;

      for (const token of spokenTokens) {
        let matchedIdx = -1;
        const limit = Math.min(words.length - 1, pos + 10);
        for (let i = pos; i <= limit; i += 1) {
          if (isTokenMatch(words[i], token)) {
            matchedIdx = i;
            break;
          }
        }
        if (matchedIdx !== -1) {
          next[matchedIdx] = 1;
          pos = Math.max(pos, matchedIdx + 1);
        }
      }

      cursorRef.current = pos;
      return next;
    });
  };

  const toggleVoiceListening = () => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceStatus('unsupported');
      return;
    }

    if (voiceEnabled) {
      stopVoiceListening();
      return;
    }

    setVoiceError('');
    const rec = new SpeechRecognition();
    rec.lang = voiceLang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let combined = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        combined += ` ${event.results[i][0].transcript}`;
      }
      const clean = combined.trim();
      setLiveTranscript(clean);
      markSpokenTranscript(clean);
    };

    rec.onerror = (event) => {
      const errCode = event?.error || 'error';
      setVoiceError(
        errCode === 'language-not-supported'
          ? t.errLangNotSupported
          : `${t.errMic} ${errCode}`
      );
      stopVoiceListening();
    };

    rec.onend = () => {
      if (voiceEnabledRef.current && recognitionRef.current === rec && !finished) {
        try {
          rec.start();
        } catch {
          stopVoiceListening();
        }
      }
    };

    recognitionRef.current = rec;
    setVoiceEnabled(true);
    setVoiceStatus('listening');
    if (finished) {
      resetSession();
    }
    if (!running) {
      setRunning(true);
    }
    try {
      rec.start();
    } catch {
      stopVoiceListening();
    }
  };

  const cycleWordState = (idx: number, forceRead = false) => {
    if (finished) return;
    if (!running) setRunning(true);

    setStates((prev) => {
      const current = prev[idx];
      const next = { ...prev };
      if (forceRead) {
        if (!current) {
          next[idx] = 1;
          playTone(520, 70);
        }
        return next;
      }
      if (!current) {
        next[idx] = 1;
        playTone(520, 70);
      } else if (current === 1) {
        next[idx] = 2;
        playTone(240, 120);
      } else {
        delete next[idx];
      }
      return next;
    });
  };

  const enterFullscreenIfNeeded = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const exitFullscreenIfNeeded = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const resetSession = (newDuration = durationSec) => {
    stopVoiceListening();
    cursorRef.current = 0;
    setLiveTranscript('');
    setVoiceError('');
    setRunning(false);
    setFinished(false);
    setErrorsOnly(false);
    setQuizAnswers({});
    setDurationSec(newDuration);
    setTimeLeft(newDuration);
    setStates({});
  };

  const applyItem = (item: ReadingTextItem, idx: number) => {
    if (item.isPro && !isProUser) return;
    setIsCustomText(false);
    setTextIndex(idx);
    resetSession();
  };

  const handleGradeChange = (nextGrade: string) => {
    setGradeBand(nextGrade);
    setIsCustomText(false);
    setTextIndex(0);
    resetSession();
  };

  const handleUiLangChange = (nextLang: UiLang) => {
    setUiLang(nextLang);
    setVoiceLang(nextLang === 'ky' ? 'ky-KG' : 'ru-RU');
    setQuizAnswers({});
    setVoiceError('');
  };

  const handleNextText = () => {
    const nextIdx = (textIndex + 1) % gradeItems.length;
    applyItem(gradeItems[nextIdx], nextIdx);
  };

  const handleRandomText = () => {
    const randIdx = Math.floor(Math.random() * gradeItems.length);
    applyItem(gradeItems[randIdx], randIdx);
  };

  const handleStartOrPause = async () => {
    if (running) {
      stopVoiceListening();
      setRunning(false);
      return;
    }
    if (finished) {
      resetSession();
    }
    setPanelMode(true);
    setShowEditor(false);
    setShowQuiz(false);
    setRunning(true);
    await enterFullscreenIfNeeded();
  };

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await exitFullscreenIfNeeded();
    } else {
      await enterFullscreenIfNeeded();
    }
  };

  const saveStudentRecord = () => {
    if (!isProUser) return;
    const cleanName = studentName.trim() || `${t.defaultStudent} #${records.length + 1}`;
    const newRec: StudentRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      gradeBand,
      durationSec,
      readCount,
      errorCount,
      wpm,
      accuracy,
      levelIndex,
      textId: currentItem.id,
      createdAt: new Date().toLocaleTimeString(uiLang === 'ky' ? 'ky-KG' : 'ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setRecords((prev) => [newRec, ...prev]);
    setStudentName('');
  };

  const exportCsv = () => {
    if (!isProUser || records.length === 0) return;
    const headers = [
      'Time',
      t.colStudent,
      t.colGrade,
      t.colText,
      t.timeLabel,
      t.read,
      t.colErrors,
      'WPM',
      t.colAccuracy,
      t.colLevel,
    ];
    const rows = records.map((r) => {
      const bankItem =
        (TEXT_BANK[uiLang][r.gradeBand] ?? TEXT_BANK[uiLang]['5-6-класс']).find(
          (item) => item.id === r.textId
        ) ?? currentItem;
      return [
        r.createdAt,
        r.name,
        r.gradeBand,
        bankItem.title,
        r.durationSec,
        r.readCount,
        r.errorCount,
        r.wpm,
        r.accuracy,
        t.levels[r.levelIndex] ?? t.levels[0],
      ];
    });
    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        )
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bilim-bulagy-reading-sprint.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const quizScore = useMemo(() => {
    let correct = 0;
    activeQuestions.forEach((item, i) => {
      if (quizAnswers[i] === item.correct) correct += 1;
    });
    return { correct, total: activeQuestions.length };
  }, [activeQuestions, quizAnswers]);

  const isStageLocked = running || isFullscreen;
  const activeNorm = GRADE_NORMS[gradeBand] ?? { min: 70, good: 95, great: 125 };

  return (
    <div
      ref={containerRef}
      className={`min-h-screen bg-slate-50 text-slate-900 ${
        isStageLocked
          ? 'fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto p-3 sm:p-6'
          : 'p-2 sm:p-5'
      }`}
    >
      <div
        className={`mx-auto w-full rounded-3xl bg-white shadow-sm border border-slate-200 flex flex-col justify-between ${
          isStageLocked
            ? 'max-w-none flex-1 p-5 sm:p-8 gap-6'
            : 'max-w-6xl p-4 sm:p-7 gap-5'
        }`}
      >
        {/* Верхняя панель */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => resetSession()}
              className="rounded-xl px-3 py-2 text-sm font-semibold bg-slate-100 hover:bg-slate-200"
            >
              ✕ {t.clear}
            </button>
            <div>
              <h1 className="text-lg sm:text-2xl font-bold leading-tight">
                {title}
              </h1>
              <p className="text-xs text-slate-500">
                {gradeBand} · {currentItem.topic} · {t.norm}: {activeNorm.min}–{activeNorm.great}+ {t.wpmUnit}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-slate-300 overflow-hidden text-xs font-bold">
              <button
                type="button"
                onClick={() => handleUiLangChange('ky')}
                className={`px-2.5 py-2 ${
                  uiLang === 'ky' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                }`}
              >
                КЫР
              </button>
              <button
                type="button"
                onClick={() => handleUiLangChange('ru')}
                className={`px-2.5 py-2 ${
                  uiLang === 'ru' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                }`}
              >
                РУС
              </button>
            </div>

            <div className="rounded-full bg-teal-50 border border-teal-200 px-4 py-1.5 text-lg sm:text-2xl font-mono font-bold text-teal-700">
              ⏱ {formatTimer(timeLeft)}
            </div>

            <button
              type="button"
              onClick={() => setVoiceLang((l) => (l === 'ky-KG' ? 'ru-RU' : 'ky-KG'))}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
              title="Speech recognition language"
            >
              {voiceLang === 'ky-KG' ? 'KY' : 'RU'}
            </button>

            <button
              type="button"
              onClick={toggleVoiceListening}
              className={`rounded-xl border px-3 py-2 text-sm font-semibold ${
                voiceEnabled
                  ? 'bg-rose-600 text-white border-rose-700'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              {voiceStatus === 'unsupported'
                ? `🎤 ${t.voiceUnsupported}`
                : voiceEnabled
                ? `🎤 ${t.voiceListening}`
                : `🎤 ${t.voiceBtn}`}
            </button>

            <button
              type="button"
              onClick={handleStartOrPause}
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm sm:text-base font-semibold text-white hover:bg-teal-700"
            >
              {running ? t.pause : t.start}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
            >
              {isFullscreen ? `⛶ ${t.exitFullscreen}` : `⛶ ${t.fullscreen}`}
            </button>

            {!running && (
              <button
                type="button"
                onClick={() => setPanelMode((p) => !p)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
              >
                {panelMode ? t.settings : t.panelMode}
              </button>
            )}
          </div>
        </div>

        {(voiceEnabled || voiceError || liveTranscript) && (
          <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span>
              {voiceError ? (
                <strong className="text-rose-600">{voiceError}</strong>
              ) : (
                <>
                  {t.heardPrefix}{' '}
                  <strong>{liveTranscript || t.speakPrompt}</strong>
                </>
              )}
            </span>
            <span className="text-slate-500">
              {t.langPrefix} {voiceLang}
            </span>
          </div>
        )}

        {/* Настройки */}
        {!panelMode && !running && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={gradeBand}
                  onChange={(e) => handleGradeChange(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold"
                >
                  {GRADE_BANDS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleNextText}
                  className="rounded-xl bg-slate-900 text-white px-3.5 py-1.5 text-xs sm:text-sm font-semibold hover:bg-slate-800"
                >
                  {t.nextText} ({(textIndex % gradeItems.length) + 1}/{gradeItems.length})
                </button>

                <button
                  type="button"
                  onClick={handleRandomText}
                  className="rounded-xl bg-white border border-slate-300 text-slate-800 px-3 py-1.5 text-xs sm:text-sm font-semibold hover:bg-slate-100"
                >
                  🎲 {t.randomText}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsProUser((v) => !v)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  isProUser
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}
              >
                {isProUser ? `✓ ${t.proActive}` : t.proDemo}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-500">{t.timeLabel}:</span>
                {[30, 60, 90].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => resetSession(sec)}
                    className={`rounded-lg px-3 py-1 font-semibold ${
                      durationSec === sec
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    {sec} {t.sec}
                  </button>
                ))}

                <span className="ml-2 text-slate-500">{t.fontLabel}:</span>
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.max(16, s - 2))}
                  className="rounded-lg bg-white border border-slate-300 px-2.5 py-1 font-bold"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.min(44, s + 2))}
                  className="rounded-lg bg-white border border-slate-300 px-2.5 py-1 font-bold"
                >
                  A+
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className="rounded-lg bg-white border border-slate-300 px-3 py-1 text-xs font-semibold"
                >
                  {soundEnabled ? `🔊 ${t.soundOn}` : `🔇 ${t.soundOff}`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditor((e) => !e)}
                  className="rounded-lg bg-white border border-slate-300 px-3 py-1 text-xs font-semibold"
                >
                  {showEditor ? t.closeEditor : t.customText}
                </button>
              </div>
            </div>

            {showEditor && (
              <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={customTitle}
                    onChange={(e) => {
                      setIsCustomText(true);
                      setCustomTitle(e.target.value);
                    }}
                    placeholder={t.titlePlaceholder}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    value={gradeBand}
                    onChange={(e) => handleGradeChange(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {GRADE_BANDS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={customText}
                  onChange={(e) => {
                    setIsCustomText(true);
                    setCustomText(e.target.value);
                    if (!customQuestions.length) {
                      setCustomQuestions(currentItem.questions);
                    }
                    setStates({});
                    cursorRef.current = 0;
                  }}
                  rows={3}
                  placeholder={t.textPlaceholder}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
            )}
          </div>
        )}

        {/* Подсказка */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-500">
          <span>{t.hint}</span>
          {errorCount > 0 && (
            <button
              type="button"
              onClick={() => setErrorsOnly((v) => !v)}
              className={`rounded-lg px-3 py-1 font-semibold border ${
                errorsOnly
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {errorsOnly ? t.allWords : `${t.errorsOnly} (${errorCount})`}
            </button>
          )}
        </div>

        {/* Блоки слов */}
        <div className="flex-1 flex flex-wrap content-start gap-2.5 sm:gap-3 select-none touch-none">
          {words.map((word, idx) => {
            const st = states[idx];
            if (errorsOnly && st !== 2) return null;

            const cls =
              st === 1
                ? 'bg-teal-600 text-white border-teal-700'
                : st === 2
                ? 'bg-rose-500 text-white border-rose-600'
                : 'bg-teal-50/70 text-slate-900 border-teal-200 hover:bg-teal-100';

            return (
              <button
                key={`${idx}-${word}`}
                type="button"
                style={{ fontSize: `${isStageLocked ? fontScale + 4 : fontScale}px` }}
                onPointerDown={() => {
                  isPointerDownRef.current = true;
                  lastSwipedIdxRef.current = idx;
                  cycleWordState(idx, false);
                }}
                onPointerEnter={() => {
                  if (
                    isPointerDownRef.current &&
                    lastSwipedIdxRef.current !== idx
                  ) {
                    lastSwipedIdxRef.current = idx;
                    cycleWordState(idx, true);
                  }
                }}
                className={`rounded-xl border px-4 py-2.5 font-medium transition active:scale-95 ${cls}`}
              >
                {word}
              </button>
            );
          })}
        </div>

        {/* Строка результатов */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-sm sm:text-base">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <span>
              ✓ {t.read}: <strong className="text-teal-700">{readCount}</strong>
            </span>
            <span>
              ✕ {t.errors}: <strong className="text-rose-600">{errorCount}</strong>
            </span>
            <span>
              ⚡ {t.speed}: <strong>{wpm} {t.wpmUnit}</strong>
            </span>
            <span>
              🎯 {t.accuracy}: <strong>{accuracy}%</strong>
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs sm:text-sm font-semibold">
              {t.level}: {level}
            </span>
          </div>

          {!running && (
            <button
              type="button"
              onClick={() => setShowQuiz((q) => !q)}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {showQuiz ? t.closeQuiz : t.openQuiz}
            </button>
          )}
        </div>

        {finished && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="font-semibold text-amber-950">
              {t.timeUp} {wpm} {t.wpmUnit} ({readCount} {t.read},{' '}
              {errorCount} {t.errors}, {t.accuracy} {accuracy}%, {t.gradeLabel}: {gradeBand}, {t.level}: {level}).
            </div>
            <div className="flex items-center gap-2">
              <input
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder={t.studentPlaceholder}
                className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={saveStudentRecord}
                disabled={!isProUser}
                className="rounded-xl bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {isProUser ? t.saveJournal : t.journalPro}
              </button>
            </div>
          </div>
        )}

        {/* Вопросы на понимание */}
        {showQuiz && !running && (
          <div className="rounded-2xl bg-indigo-50/60 border border-indigo-200 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-indigo-950">{t.openQuiz}</h2>
              <span className="text-sm font-semibold text-indigo-800">
                {t.score}: {quizScore.correct} / {quizScore.total}
              </span>
            </div>
            {activeQuestions.map((item, qIdx) => (
              <div key={item.q} className="space-y-2">
                <p className="font-medium text-slate-900">
                  {qIdx + 1}. {item.q}
                </p>
                <div className="flex flex-wrap gap-2">
                  {item.options.map((opt, oIdx) => {
                    const picked = quizAnswers[qIdx] === oIdx;
                    const isCorrect = oIdx === item.correct;
                    const cls = picked
                      ? isCorrect
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-rose-600 text-white border-rose-700'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100';
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                        }
                        className={`rounded-xl border px-3 py-1.5 text-sm font-medium ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Журнал класса + CSV (Pro) */}
        {records.length > 0 && !running && (
          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {t.journalTitle} ({records.length})
              </h2>
              <button
                type="button"
                onClick={exportCsv}
                disabled={!isProUser}
                className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {t.exportCsv}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">{t.colStudent}</th>
                    <th className="py-2 pr-3">{t.colGrade}</th>
                    <th className="py-2 pr-3">{t.colText}</th>
                    <th className="py-2 pr-3">WPM</th>
                    <th className="py-2 pr-3">{t.colErrors}</th>
                    <th className="py-2 pr-3">{t.colAccuracy}</th>
                    <th className="py-2">{t.colLevel}</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => {
                    const bankItem =
                      (TEXT_BANK[uiLang][r.gradeBand] ?? TEXT_BANK[uiLang]['5-6-класс']).find(
                        (item) => item.id === r.textId
                      ) ?? currentItem;
                    return (
                      <tr key={r.id} className="border-b border-slate-100">
                        <td className="py-2 pr-3 font-medium">{r.name}</td>
                        <td className="py-2 pr-3">{r.gradeBand}</td>
                        <td className="py-2 pr-3">{bankItem.title}</td>
                        <td className="py-2 pr-3 font-bold text-teal-700">
                          {r.wpm}
                        </td>
                        <td className="py-2 pr-3 text-rose-600">{r.errorCount}</td>
                        <td className="py-2 pr-3">{r.accuracy}%</td>
                        <td className="py-2">{t.levels[r.levelIndex] ?? t.levels[0]}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
