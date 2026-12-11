"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type RegionId = "tien-shan" | "alai" | "pamir" | "alps";
type FeatureKind = "peak" | "pass" | "valley" | "lake" | "river";
type GameMode = "find-point" | "name-feature";

interface ReliefFeature {
  id: string;
  region: RegionId;
  kind: FeatureKind;
  nameKy: string;
  nameRu: string;
  x: number;
  z: number;
  elevation: number;
  hintKy: string;
  hintRu: string;
  factKy: string;
  factRu: string;
}

interface RegionMeta {
  id: RegionId;
  titleKy: string;
  titleRu: string;
  subtitleKy: string;
  subtitleRu: string;
  baseHeight: number;
}

const GOAL_CORRECT_ANSWERS = 10;

const REGIONS: RegionMeta[] = [
  {
    id: "tien-shan",
    titleKy: "Теңир-Тоо",
    titleRu: "Тянь-Шань",
    subtitleKy: "10 географиялык чекит: чокулар, Ысык-Көл, ашуулар, өрөөндөр жана дарыялар",
    subtitleRu: "10 точек: вершины, Иссык-Куль, перевалы, долины и реки",
    baseHeight: 1.08,
  },
  {
    id: "alai",
    titleKy: "Алай тоолору",
    titleRu: "Алайский хребет",
    subtitleKy: "10 географиялык чекит: Алай өрөөнү, чокулар, ашуулар, көлдөр жана суулар",
    subtitleRu: "10 точек: Алайская долина, вершины, перевалы, озёра и реки",
    baseHeight: 0.98,
  },
  {
    id: "pamir",
    titleKy: "Памир",
    titleRu: "Памир",
    subtitleKy: "10 географиялык чекит: бийик чокулар, Сарез көлү, ашуулар жана өрөөндөр",
    subtitleRu: "10 точек: высокие вершины, Сарезское озеро, перевалы и долины",
    baseHeight: 1.2,
  },
  {
    id: "alps",
    titleKy: "Альп тоолору",
    titleRu: "Альпы",
    subtitleKy: "10 географиялык чекит: Монблан, Женева көлү, ашуулар жана дарыялар",
    subtitleRu: "10 точек: Монблан, Женевское озеро, перевалы и реки",
    baseHeight: 1.04,
  },
];

const FEATURES: ReliefFeature[] = [
  // 1. Теңир-Тоо (10 суроо / чекит)
  {
    id: "ts-1",
    region: "tien-shan",
    kind: "peak",
    nameKy: "Жеңиш чокусу",
    nameRu: "Пик Победы",
    x: 0.62,
    z: -0.45,
    elevation: 7439,
    hintKy: "Теңир-Тоонун эң бийик карлуу чокусу (чыгыш тарапта).",
    hintRu: "Самая высокая снежная вершина Тянь-Шаня на востоке.",
    factKy: "Жеңиш чокусу 7439 м бийиктикте жайгашкан.",
    factRu: "Пик Победы находится на высоте 7439 м.",
  },
  {
    id: "ts-2",
    region: "tien-shan",
    kind: "peak",
    nameKy: "Хан-Теңири чокусу",
    nameRu: "Пик Хан-Тенгри",
    x: 0.36,
    z: -0.55,
    elevation: 7010,
    hintKy: "Пирамида сымал кооз кар чоку.",
    hintRu: "Высокая пирамидальная снежная вершина.",
    factKy: "Хан-Теңири — күн тийгенде кызгылт түскө боёлгон кооз чоку.",
    factRu: "Хан-Тенгри на закате приобретает розоватый оттенок.",
  },
  {
    id: "ts-3",
    region: "tien-shan",
    kind: "lake",
    nameKy: "Ысык-Көл",
    nameRu: "Озеро Иссык-Куль",
    x: 0.24,
    z: -0.04,
    elevation: 1606,
    hintKy: "Тоолор курчап турган терең, тунук көл.",
    hintRu: "Глубокое горное озеро среди хребтов.",
    factKy: "Ысык-Көл 1606 м бийиктикте, кышында тоңбойт.",
    factRu: "Иссык-Куль лежит на высоте 1606 м и не замерзает.",
  },
  {
    id: "ts-4",
    region: "tien-shan",
    kind: "lake",
    nameKy: "Соң-Көл",
    nameRu: "Озеро Сон-Куль",
    x: -0.05,
    z: -0.15,
    elevation: 3016,
    hintKy: "Бийик тоолуу жайлоо көлү.",
    hintRu: "Высокогорное озеро среди пастбищ.",
    factKy: "Соң-Көл 3016 м бийиктиктеги ири тоо көлү.",
    factRu: "Сон-Куль — крупное высокогорное озеро на высоте 3016 м.",
  },
  {
    id: "ts-5",
    region: "tien-shan",
    kind: "pass",
    nameKy: "Төө-Ашуу",
    nameRu: "Перевал Тоо-Ашуу",
    x: -0.25,
    z: 0.12,
    elevation: 3586,
    hintKy: "Түндүк менен түштүктү байланыштырган ашуу.",
    hintRu: "Перевал между севером и югом.",
    factKy: "Төө-Ашуу аркылуу өткөн жол 3500 мден бийик өтөт.",
    factRu: "Дорога через Тоо-Ашуу проходит выше 3500 м.",
  },
  {
    id: "ts-6",
    region: "tien-shan",
    kind: "pass",
    nameKy: "Чыйырчык ашуусу",
    nameRu: "Перевал Чыйырчык",
    x: -0.46,
    z: -0.18,
    elevation: 2406,
    hintKy: "Батыш тараптагы тоо ашуусу.",
    hintRu: "Горный перевал на западной стороне.",
    factKy: "Ашуулар кырка тоолордон ашып өтүүгө жардам берет.",
    factRu: "Перевалы позволяют переходить через горные хребты.",
  },
  {
    id: "ts-7",
    region: "tien-shan",
    kind: "valley",
    nameKy: "Чүй өрөөнү",
    nameRu: "Чуйская долина",
    x: -0.35,
    z: 0.56,
    elevation: 750,
    hintKy: "Түндүктөгү кенен түзөң өрөөн.",
    hintRu: "Широкая долина на севере.",
    factKy: "Өрөөндөр тоолорго салыштырмалуу төмөн жайгашат.",
    factRu: "Долины расположены ниже горных хребтов.",
  },
  {
    id: "ts-8",
    region: "tien-shan",
    kind: "valley",
    nameKy: "Кетмен-Төбө өрөөнү",
    nameRu: "Кетмень-Тюбинская долина",
    x: -0.58,
    z: 0.25,
    elevation: 900,
    hintKy: "Тоолор курчаган өрөөн.",
    hintRu: "Межгорная долина.",
    factKy: "Тоо аралык өрөөндөрдө суу жана эгин талаалары болот.",
    factRu: "В межгорных долинах развито земледелие.",
  },
  {
    id: "ts-9",
    region: "tien-shan",
    kind: "river",
    nameKy: "Нарын дарыясынын агымы",
    nameRu: "Течение реки Нарын",
    x: 0.08,
    z: 0.38,
    elevation: 1850,
    hintKy: "Тоолор арасынан агып өткөн дарыя нугу.",
    hintRu: "Русло реки среди гор.",
    factKy: "Нарын — Теңир-Тоонун эң узун дарыяларынын бири.",
    factRu: "Нарын — одна из главных рек Тянь-Шаня.",
  },
  {
    id: "ts-10",
    region: "tien-shan",
    kind: "river",
    nameKy: "Чүй дарыясынын агымы",
    nameRu: "Течение реки Чу",
    x: 0.42,
    z: 0.46,
    elevation: 1120,
    hintKy: "Өрөөнгө карай аккан дарыя агымы.",
    hintRu: "Поток реки к долине.",
    factKy: "Дарыялар бийик тоо мөңгүлөрүнөн башталат.",
    factRu: "Реки берут начало в высокогорных ледниках.",
  },

  // 2. Алай тоолору (10 суроо / чекит)
  {
    id: "al-1",
    region: "alai",
    kind: "peak",
    nameKy: "Чоң-Алай кар чокусу",
    nameRu: "Заалайская снежная вершина",
    x: -0.45,
    z: -0.42,
    elevation: 5480,
    hintKy: "Батыштагы карлуу чоку.",
    hintRu: "Снежная вершина на западе.",
    factKy: "Бийик чокуларда түбөлүк кар жатат.",
    factRu: "Высокие вершины покрыты вечными снегами.",
  },
  {
    id: "al-2",
    region: "alai",
    kind: "peak",
    nameKy: "Алай кырка чокусу",
    nameRu: "Вершина Алайского хребта",
    x: 0.48,
    z: -0.48,
    elevation: 5120,
    hintKy: "Чыгыш тараптагы тоо чокусу.",
    hintRu: "Горная вершина на востоке.",
    factKy: "Алай кырка тоосу өрөөндү түндүктөн курчайт.",
    factRu: "Алайский хребет обрамляет долину с севера.",
  },
  {
    id: "al-3",
    region: "alai",
    kind: "valley",
    nameKy: "Алай өрөөнү",
    nameRu: "Алайская долина",
    x: 0.0,
    z: 0.25,
    elevation: 2950,
    hintKy: "Эки кырка тоонун ортосундагы өрөөн.",
    hintRu: "Долина между двумя хребтами.",
    factKy: "Алай өрөөнү 2950 м бийиктикте жатат.",
    factRu: "Алайская долина расположена на высоте 2950 м.",
  },
  {
    id: "al-4",
    region: "alai",
    kind: "valley",
    nameKy: "Гүлчө өрөөнү",
    nameRu: "Гульчинская долина",
    x: 0.26,
    z: 0.48,
    elevation: 1650,
    hintKy: "Түштүк-чыгыш тараптагы өрөөн.",
    hintRu: "Долина на юго-востоке.",
    factKy: "Өрөөн аркылуу тоо жолдору жана суулар өтөт.",
    factRu: "По долине проходят дороги и горные реки.",
  },
  {
    id: "al-5",
    region: "alai",
    kind: "pass",
    nameKy: "Талдык ашуусу",
    nameRu: "Перевал Талдык",
    x: 0.36,
    z: -0.22,
    elevation: 3615,
    hintKy: "Алай тоолорундагы бийик ашуу.",
    hintRu: "Высокий перевал в Алайских горах.",
    factKy: "Талдык ашуусу 3615 м бийиктикте.",
    factRu: "Перевал Талдык лежит на высоте 3615 м.",
  },
  {
    id: "al-6",
    region: "alai",
    kind: "pass",
    nameKy: "Кызыл-Арт ашуусу",
    nameRu: "Перевал Кызыл-Арт",
    x: -0.22,
    z: -0.18,
    elevation: 4280,
    hintKy: "Өтө бийик тоо ашуусу.",
    hintRu: "Очень высокий перевал.",
    factKy: "Кызыл-Арт 4000 метрден бийик ашуу.",
    factRu: "Кызыл-Арт превышает 4000 метров.",
  },
  {
    id: "al-7",
    region: "alai",
    kind: "lake",
    nameKy: "Тулпар-Көл",
    nameRu: "Озеро Тулпар-Куль",
    x: -0.32,
    z: 0.16,
    elevation: 3200,
    hintKy: "Өрөөндүн батышындагы көл.",
    hintRu: "Озеро в западной части долины.",
    factKy: "Тоо көлдөрү мөңгү сууларынан толот.",
    factRu: "Горные озёра питаются талыми водами.",
  },
  {
    id: "al-8",
    region: "alai",
    kind: "lake",
    nameKy: "Көк-Көл",
    nameRu: "Озеро Кок-Куль",
    x: 0.48,
    z: 0.25,
    elevation: 3120,
    hintKy: "Чыгыш бөлүктөгү тоо көлү.",
    hintRu: "Горное озеро на востоке.",
    factKy: "Көлдүн суусу тунук жана салкын болот.",
    factRu: "Вода в горных озёрах чистая и прохладная.",
  },
  {
    id: "al-9",
    region: "alai",
    kind: "river",
    nameKy: "Кызыл-Суунун агымы",
    nameRu: "Течение Кызыл-Суу",
    x: -0.05,
    z: 0.55,
    elevation: 2400,
    hintKy: "Өрөөн боюнча аккан дарыя.",
    hintRu: "Река, текущая вдоль долины.",
    factKy: "Кызыл-Суу өрөөндөгү сууларды чогултат.",
    factRu: "Кызыл-Суу собирает притоки долины.",
  },
  {
    id: "al-10",
    region: "alai",
    kind: "river",
    nameKy: "Гүлчө дарыясынын агымы",
    nameRu: "Течение реки Гульча",
    x: 0.34,
    z: 0.62,
    elevation: 1500,
    hintKy: "Түндүккө карай аккан дарыя.",
    hintRu: "Река, текущая на север.",
    factKy: "Дарыялар өрөөндүн эңкейиши менен агат.",
    factRu: "Реки текут по уклону местности.",
  },

  // 3. Памир (10 суроо / чекит)
  {
    id: "pm-1",
    region: "pamir",
    kind: "peak",
    nameKy: "Исмоил Сомони чокусу",
    nameRu: "Пик Исмоила Сомони",
    x: 0.15,
    z: -0.48,
    elevation: 7495,
    hintKy: "Памирдин эң бийик чокусу.",
    hintRu: "Высшая точка Памира.",
    factKy: "Памирди «Дүйнөнүн чатыры» деп аташат.",
    factRu: "Памир называют «Крышей мира».",
  },
  {
    id: "pm-2",
    region: "pamir",
    kind: "peak",
    nameKy: "Ленин чокусу",
    nameRu: "Пик Ленина",
    x: -0.42,
    z: -0.46,
    elevation: 7134,
    hintKy: "Батыш тараптагы кар чоку.",
    hintRu: "Снежная вершина на западе.",
    factKy: "Бийик чокуларда мөңгүлөр көп.",
    factRu: "На высоких вершинах много ледников.",
  },
  {
    id: "pm-3",
    region: "pamir",
    kind: "lake",
    nameKy: "Сарез көлү",
    nameRu: "Сарезское озеро",
    x: 0.45,
    z: -0.05,
    elevation: 3263,
    hintKy: "Терең жана узун тоо көлү.",
    hintRu: "Глубокое протяжённое озеро.",
    factKy: "Сарез көлү 3263 м бийиктикте жатат.",
    factRu: "Сарезское озеро лежит на высоте 3263 м.",
  },
  {
    id: "pm-4",
    region: "pamir",
    kind: "lake",
    nameKy: "Кара-Көл",
    nameRu: "Озеро Каракуль",
    x: 0.12,
    z: 0.08,
    elevation: 3914,
    hintKy: "Бийик тоолуу туздуу көл.",
    hintRu: "Высокогорное озеро.",
    factKy: "Кара-Көл 3900 метрден бийик жайгашкан.",
    factRu: "Каракуль расположен выше 3900 метров.",
  },
  {
    id: "pm-5",
    region: "pamir",
    kind: "pass",
    nameKy: "Ак-Байтал ашуусу",
    nameRu: "Перевал Ак-Байтал",
    x: -0.35,
    z: -0.15,
    elevation: 4655,
    hintKy: "Эң бийик ашуулардын бири.",
    hintRu: "Один из самых высоких перевалов.",
    factKy: "Ак-Байтал 4655 м бийиктикте.",
    factRu: "Ак-Байтал находится на высоте 4655 м.",
  },
  {
    id: "pm-6",
    region: "pamir",
    kind: "pass",
    nameKy: "Кыз-Арт ашуусу",
    nameRu: "Перевал Кыз-Арт",
    x: 0.44,
    z: -0.34,
    elevation: 4336,
    hintKy: "Чыгыш Памирдеги ашуу.",
    hintRu: "Перевал на востоке Памира.",
    factKy: "Ашуулар бийик кыркалардан өтүүгө мүмкүндүк берет.",
    factRu: "Перевалы ведут через высокие хребты.",
  },
  {
    id: "pm-7",
    region: "pamir",
    kind: "valley",
    nameKy: "Мургаб өрөөнү",
    nameRu: "Мургабская долина",
    x: -0.25,
    z: 0.45,
    elevation: 3600,
    hintKy: "Бийик тоолуу өрөөн.",
    hintRu: "Высокогорная долина.",
    factKy: "Мургаб өрөөнү 3600 м бийиктикте.",
    factRu: "Мургабская долина на высоте 3600 м.",
  },
  {
    id: "pm-8",
    region: "pamir",
    kind: "valley",
    nameKy: "Бартаң өрөөнү",
    nameRu: "Бартангская долина",
    x: -0.52,
    z: 0.22,
    elevation: 2500,
    hintKy: "Тар капчыгайлуу өрөөн.",
    hintRu: "Долина с крутыми склонами.",
    factKy: "Өрөөн аркылуу шар аккан суу өтөт.",
    factRu: "По долине течёт бурная река.",
  },
  {
    id: "pm-9",
    region: "pamir",
    kind: "river",
    nameKy: "Пяндж дарыясынын агымы",
    nameRu: "Течение реки Пяндж",
    x: 0.25,
    z: 0.52,
    elevation: 2100,
    hintKy: "Түштүктөгү ири дарыя нугу.",
    hintRu: "Крупная река на юге.",
    factKy: "Пяндж дарыясы терең капчыгайларды түзөт.",
    factRu: "Пяндж образует глубокие ущелья.",
  },
  {
    id: "pm-10",
    region: "pamir",
    kind: "river",
    nameKy: "Мургаб дарыясынын агымы",
    nameRu: "Течение реки Мургаб",
    x: 0.48,
    z: 0.44,
    elevation: 2800,
    hintKy: "Өрөөндү кесип өткөн дарыя.",
    hintRu: "Река, пересекающая долину.",
    factKy: "Тоо дарыялары мөңгүлөрдөн суу алат.",
    factRu: "Горные реки питаются ледниками.",
  },

  // 4. Альп тоолору (10 суроо / чекит)
  {
    id: "alps-1",
    region: "alps",
    kind: "peak",
    nameKy: "Монблан чокусу",
    nameRu: "Гора Монблан",
    x: -0.35,
    z: -0.35,
    elevation: 4808,
    hintKy: "Альптын эң бийик чокусу.",
    hintRu: "Высшая вершина Альп.",
    factKy: "Монблан 4808 м бийиктикте.",
    factRu: "Монблан достигает высоты 4808 м.",
  },
  {
    id: "alps-2",
    region: "alps",
    kind: "peak",
    nameKy: "Маттерхорн чокусу",
    nameRu: "Гора Маттерхорн",
    x: 0.35,
    z: -0.45,
    elevation: 4478,
    hintKy: "Учтуу пирамида түрүндөгү чоку.",
    hintRu: "Остроконечная вершина.",
    factKy: "Маттерхорн — Альптын эң таанымал чокуларынын бири.",
    factRu: "Маттерхорн — одна из самых узнаваемых вершин Альп.",
  },
  {
    id: "alps-3",
    region: "alps",
    kind: "lake",
    nameKy: "Женева көлү",
    nameRu: "Женевское озеро",
    x: -0.45,
    z: 0.22,
    elevation: 372,
    hintKy: "Тоо этегиндеги ири көл.",
    hintRu: "Крупное озеро у подножия гор.",
    factKy: "Женева көлү 372 м бийиктикте.",
    factRu: "Женевское озеро на высоте 372 м.",
  },
  {
    id: "alps-4",
    region: "alps",
    kind: "lake",
    nameKy: "Комо көлү",
    nameRu: "Озеро Комо",
    x: 0.34,
    z: 0.05,
    elevation: 198,
    hintKy: "Түштүк этектеги терең көл.",
    hintRu: "Глубокое озеро на южном склоне.",
    factKy: "Комо көлү терең жана көркөм.",
    factRu: "Озеро Комо известно своей глубиной и природой.",
  },
  {
    id: "alps-5",
    region: "alps",
    kind: "pass",
    nameKy: "Сен-Готард ашуусу",
    nameRu: "Перевал Сен-Готард",
    x: 0.22,
    z: -0.25,
    elevation: 2106,
    hintKy: "Борбордук Альптагы тарыхый ашуу.",
    hintRu: "Исторический перевал в Альпах.",
    factKy: "Сен-Готард 2106 м бийиктикте.",
    factRu: "Перевал Сен-Готард на высоте 2106 м.",
  },
  {
    id: "alps-6",
    region: "alps",
    kind: "pass",
    nameKy: "Бреннер ашуусу",
    nameRu: "Перевал Бреннер",
    x: 0.56,
    z: -0.22,
    elevation: 1370,
    hintKy: "Чыгыш тараптагы тоо ашуусу.",
    hintRu: "Перевал на востоке.",
    factKy: "Бреннер — Альптагы эң төмөнкү ашуулардын бири.",
    factRu: "Бреннер — один из самых низких перевалов Альп.",
  },
  {
    id: "alps-7",
    region: "alps",
    kind: "valley",
    nameKy: "Рона өрөөнү",
    nameRu: "Долина Роны",
    x: 0.08,
    z: 0.35,
    elevation: 620,
    hintKy: "Тоолор арасындагы узун өрөөн.",
    hintRu: "Протяжённая долина между гор.",
    factKy: "Рона өрөөнү аркылуу суу агат.",
    factRu: "По долине Роны течёт река.",
  },
  {
    id: "alps-8",
    region: "alps",
    kind: "valley",
    nameKy: "Инн өрөөнү",
    nameRu: "Долина Инна",
    x: 0.42,
    z: 0.34,
    elevation: 580,
    hintKy: "Чыгыш бөлүктөгү өрөөн.",
    hintRu: "Долина в восточной части.",
    factKy: "Өрөөндөрдө шаарлар жана жолдор жайгашат.",
    factRu: "В долинах располагаются города и дороги.",
  },
  {
    id: "alps-9",
    region: "alps",
    kind: "river",
    nameKy: "Рейн дарыясынын багыты",
    nameRu: "Направление Рейна",
    x: 0.52,
    z: 0.12,
    elevation: 950,
    hintKy: "Альптан башталган ири дарыя агымы.",
    hintRu: "Поток крупной реки из Альп.",
    factKy: "Рейн — Батыш Европанын маанилүү дарыясы.",
    factRu: "Рейн — важная река Западной Европы.",
  },
  {
    id: "alps-10",
    region: "alps",
    kind: "river",
    nameKy: "Рона дарыясынын агымы",
    nameRu: "Направление Роны",
    x: -0.15,
    z: 0.52,
    elevation: 450,
    hintKy: "Өрөөн боюнча аккан дарыя нугу.",
    hintRu: "Русло реки вдоль долины.",
    factKy: "Рона мөңгүлөрдөн жана көлдөрдөн суу толуктайт.",
    factRu: "Рона питается ледниками и озёрами.",
  },
];

const KIND_LABEL_KY: Record<FeatureKind, string> = {
  peak: "Чоку",
  pass: "Ашуу",
  valley: "Өрөөн",
  lake: "Көл",
  river: "Дарыя багыты",
};

const KIND_LABEL_RU: Record<FeatureKind, string> = {
  peak: "Вершина",
  pass: "Перевал",
  valley: "Долина",
  lake: "Озеро",
  river: "Направление реки",
};

function getTerrainHeight(x: number, z: number, region: RegionId, baseHeight: number): number {
  // Түшүнүктүү тоо кыркалары жана чокулар (торчо эмес, жумшак рельеф)
  const backRange = Math.exp(-Math.pow((z + 0.36) * 2.5, 2)) * 0.78;
  const eastPeak =
    Math.exp(-(Math.pow((x - 0.52) * 3.4, 2) + Math.pow((z + 0.42) * 3.4, 2))) * 0.68;
  const westPeak =
    Math.exp(-(Math.pow((x + 0.44) * 3.2, 2) + Math.pow((z + 0.36) * 3.2, 2))) * 0.52;
  const midPassDip =
    Math.exp(-(Math.pow((x + 0.22) * 5.2, 2) + Math.pow((z - 0.1) * 4.8, 2))) * 0.22;

  const frontValley = Math.exp(-Math.pow((z - 0.4) * 3.2, 2)) * 0.26;
  const lakeBasin =
    region === "tien-shan"
      ? Math.exp(-(Math.pow((x - 0.24) * 5.6, 2) + Math.pow((z + 0.04) * 6.8, 2))) * 0.34
      : Math.exp(-(Math.pow((x - 0.28) * 5.4, 2) + Math.pow((z - 0.05) * 5.4, 2))) * 0.25;

  const h =
    (0.24 + backRange + eastPeak + westPeak - midPassDip - frontValley - lakeBasin) * baseHeight;
  return Math.max(0.02, h);
}

export default function Relief3DSimulatorPage() {
  const [lang, setLang] = useState<"ky" | "ru">("ky");
  const [regionId, setRegionId] = useState<RegionId>("tien-shan");
  const [mode, setMode] = useState<GameMode>("find-point");

  const [yaw, setYaw] = useState<number>(-0.48);
  const [pitch, setPitch] = useState<number>(0.56);
  const [zoom, setZoom] = useState<number>(1.04);
  const [sizeTick, setSizeTick] = useState<number>(0);

  const [riderPos, setRiderPos] = useState<{ x: number; z: number; facingRight: boolean }>({
    x: -0.66,
    z: 0.5,
    facingRight: true,
  });
  const [riderGoal, setRiderGoal] = useState<{ x: number; z: number; featureId?: string } | null>(
    null
  );
  const [gallopStep, setGallopStep] = useState<number>(0);

  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    dragging: boolean;
    moved: boolean;
    lastX: number;
    lastY: number;
  }>({
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });

  const projectedPointsRef = useRef<Array<{ id: string; sx: number; sy: number; r: number }>>([]);

  const region = useMemo(
    () => REGIONS.find((r) => r.id === regionId) ?? REGIONS[0],
    [regionId]
  );

  const regionFeatures = useMemo(
    () => FEATURES.filter((f) => f.region === regionId),
    [regionId]
  );

  const targetFeature = useMemo(() => {
    if (regionFeatures.length === 0) return FEATURES[0];
    return regionFeatures[questionIndex % regionFeatures.length];
  }, [regionFeatures, questionIndex]);

  const isCompletedGoal = correctCount >= GOAL_CORRECT_ANSWERS;

  const choicesForNameMode = useMemo(() => {
    const pool = [...regionFeatures];
    const rotated = pool.sort((a, b) => {
      const aScore = (a.id.charCodeAt(a.id.length - 1) + questionIndex * 3) % 13;
      const bScore = (b.id.charCodeAt(b.id.length - 1) + questionIndex * 3) % 13;
      return aScore - bScore;
    });
    const picked = rotated.slice(0, 4);
    if (!picked.some((p) => p.id === targetFeature.id)) {
      picked[0] = targetFeature;
    }
    return picked.sort((a, b) => a.nameKy.localeCompare(b.nameKy));
  }, [regionFeatures, targetFeature, questionIndex]);

  const handleEvaluateGuess = useCallback(
    (guessedId: string) => {
      if (isCompletedGoal) return;
      const isCorrect = guessedId === targetFeature.id;
      setSelectedFeatureId(guessedId);

      if (isCorrect) {
        const gained = 100 + streak * 25;
        const nextCorrect = correctCount + 1;
        setScore((s) => s + gained);
        setStreak((st) => st + 1);
        setCorrectCount(nextCorrect);

        if (nextCorrect >= GOAL_CORRECT_ANSWERS) {
          setFeedback({
            type: "success",
            text:
              lang === "ky"
                ? `Куттуктайбыз! 10 суроого тең туура жооп берип, тоо саякатын ийгиликтүү аяктадыңыз!`
                : `Поздравляем! Вы правильно ответили на 10 вопросов и завершили горный маршрут!`,
          });
        } else {
          setFeedback({
            type: "success",
            text:
              lang === "ky"
                ? `Туура! (${nextCorrect}/${GOAL_CORRECT_ANSWERS}) +${gained} упай. ${targetFeature.factKy}`
                : `Верно! (${nextCorrect}/${GOAL_CORRECT_ANSWERS}) +${gained} очков. ${targetFeature.factRu}`,
          });
          setTimeout(() => {
            setQuestionIndex((q) => q + 1);
            setSelectedFeatureId(null);
          }, 1150);
        }
      } else {
        setStreak(0);
        setFeedback({
          type: "error",
          text:
            lang === "ky"
              ? `Азырынча туура эмес. Кеңеш: ${targetFeature.hintKy}`
              : `Пока неверно. Подсказка: ${targetFeature.hintRu}`,
        });
      }
    },
    [isCompletedGoal, targetFeature, streak, correctCount, lang]
  );

  const sendRiderToFeature = (feat: ReliefFeature) => {
    setRiderGoal({ x: feat.x, z: feat.z, featureId: feat.id });
    setSelectedFeatureId(feat.id);
    setFeedback({
      type: "info",
      text:
        lang === "ky"
          ? `Ат «${feat.nameKy}» (${feat.elevation} м) тарапка бара жатат...`
          : `Всадник скачет к «${feat.nameRu}» (${feat.elevation} м)...`,
    });
  };

  const moveRiderByStep = useCallback((dx: number, dz: number) => {
    setRiderGoal(null);
    setGallopStep((g) => g + 1);
    setRiderPos((prev) => ({
      x: Math.max(-0.85, Math.min(0.85, +(prev.x + dx).toFixed(3))),
      z: Math.max(-0.85, Math.min(0.85, +(prev.z + dz).toFixed(3))),
      facingRight: dx > 0.001 ? true : dx < -0.001 ? false : prev.facingRight,
    }));
  }, []);

  const resetGameGoal = () => {
    setCorrectCount(0);
    setScore(0);
    setStreak(0);
    setQuestionIndex(0);
    setSelectedFeatureId(null);
    setFeedback(null);
    setRiderGoal(null);
    setRiderPos({ x: -0.66, z: 0.5, facingRight: true });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const step = 0.065;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        moveRiderByStep(0, -step);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        moveRiderByStep(0, step);
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        moveRiderByStep(-step, 0);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        moveRiderByStep(step, 0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moveRiderByStep]);

  useEffect(() => {
    if (!riderGoal) return;
    const timer = setInterval(() => {
      setRiderPos((prev) => {
        const dx = riderGoal.x - prev.x;
        const dz = riderGoal.z - prev.z;
        const dist = Math.hypot(dx, dz);
        setGallopStep((g) => g + 1);

        if (dist < 0.045) {
          const arrivedId = riderGoal.featureId;
          setRiderGoal(null);
          if (arrivedId && mode === "find-point") {
            setTimeout(() => handleEvaluateGuess(arrivedId), 120);
          }
          return {
            x: riderGoal.x,
            z: riderGoal.z,
            facingRight: dx >= 0 ? true : false,
          };
        }

        const speed = 0.05;
        return {
          x: prev.x + (dx / dist) * speed,
          z: prev.z + (dz / dist) * speed,
          facingRight: dx >= 0 ? true : false,
        };
      });
    }, 45);

    return () => clearInterval(timer);
  }, [riderGoal, mode, handleEvaluateGuess]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      setSizeTick((t) => t + 1);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(300, canvas.clientWidth || 760);
    const height = Math.max(300, canvas.clientHeight || 420);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Асман фону
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, "#7dd3fc");
    skyGrad.addColorStop(0.55, "#e0f2fe");
    skyGrad.addColorStop(1, "#f8fafc");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Алыскы табигый тоо кыркалары
    ctx.fillStyle = "rgba(100, 116, 139, 0.25)";
    ctx.beginPath();
    ctx.moveTo(0, height * 0.44);
    ctx.lineTo(width * 0.18, height * 0.2);
    ctx.lineTo(width * 0.36, height * 0.37);
    ctx.lineTo(width * 0.62, height * 0.15);
    ctx.lineTo(width * 0.84, height * 0.33);
    ctx.lineTo(width, height * 0.22);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    const cx = width * 0.5;
    const cy = height * 0.6;
    const scale = Math.min(width, height) * 0.35 * zoom;

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const project3D = (x: number, y: number, z: number) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const fov = 3.2;
      const persp = fov / (fov + z2 + 1.2);
      return {
        sx: cx + x1 * scale * persp,
        sy: cy - y2 * scale * persp,
        depth: z2,
      };
    };

    // Жумшак 3D рельеф полигондору (көрүнөө торчо сызыктары жок)
    const gridN = 36;
    const heights: number[][] = [];
    for (let iz = 0; iz <= gridN; iz++) {
      const z = (iz / gridN) * 2 - 1;
      const row: number[] = [];
      for (let ix = 0; ix <= gridN; ix++) {
        const x = (ix / gridN) * 2 - 1;
        row.push(getTerrainHeight(x, z, regionId, region.baseHeight));
      }
      heights.push(row);
    }

    const quads: Array<{
      pts: Array<{ sx: number; sy: number }>;
      avgZ: number;
      avgH: number;
      shade: number;
    }> = [];

    for (let iz = 0; iz < gridN; iz++) {
      const z0 = (iz / gridN) * 2 - 1;
      const z1 = ((iz + 1) / gridN) * 2 - 1;
      for (let ix = 0; ix < gridN; ix++) {
        const x0 = (ix / gridN) * 2 - 1;
        const x1 = ((ix + 1) / gridN) * 2 - 1;

        const h00 = heights[iz][ix];
        const h10 = heights[iz][ix + 1];
        const h11 = heights[iz + 1][ix + 1];
        const h01 = heights[iz + 1][ix];

        const p00 = project3D(x0, h00, z0);
        const p10 = project3D(x1, h10, z0);
        const p11 = project3D(x1, h11, z1);
        const p01 = project3D(x0, h01, z1);

        // Каптал эңкейишке жараша жарык-көлөкө
        const slopeX = h10 - h00;
        const slopeZ = h01 - h00;
        const shade = Math.max(-0.22, Math.min(0.22, -slopeX * 0.45 - slopeZ * 0.35));

        quads.push({
          pts: [p00, p10, p11, p01],
          avgZ: (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25,
          avgH: (h00 + h10 + h11 + h01) * 0.25,
          shade,
        });
      }
    }

    quads.sort((a, b) => b.avgZ - a.avgZ);

    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      for (let i = 1; i < q.pts.length; i++) {
        ctx.lineTo(q.pts[i].sx, q.pts[i].sy);
      }
      ctx.closePath();

      // Табигый тоо түстөрү: өрөөн (жашыл) -> тоо капталы (зайтун/күрөң) -> чоку (кар)
      let r = 74;
      let g = 222;
      let b = 128;

      if (q.avgH < 0.24) {
        r = 110;
        g = 211;
        b = 125;
      } else if (q.avgH < 0.5) {
        r = 77;
        g = 156;
        b = 62;
      } else if (q.avgH < 0.78) {
        r = 146;
        g = 112;
        b = 72;
      } else {
        r = 241;
        g = 247;
        b = 255;
      }

      const adj = q.shade * 110;
      const cr = Math.max(0, Math.min(255, Math.round(r + adj)));
      const cg = Math.max(0, Math.min(255, Math.round(g + adj)));
      const cb = Math.max(0, Math.min(255, Math.round(b + adj)));

      const color = `rgb(${cr}, ${cg}, ${cb})`;
      ctx.fillStyle = color;
      ctx.fill();
      // Чек араны жумшак түс менен бириктирүү (торчо көрүнбөшү үчүн)
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Дарыя агымдары
    const riverFeats = regionFeatures.filter((f) => f.kind === "river");
    for (const rv of riverFeats) {
      ctx.beginPath();
      for (let step = 0; step <= 16; step++) {
        const t = step / 16;
        const rx = rv.x - 0.34 + t * 0.68;
        const rz = rv.z - 0.14 + Math.sin(t * Math.PI * 2.2) * 0.07 + t * 0.16;
        const rh = getTerrainHeight(rx, rz, regionId, region.baseHeight) + 0.015;
        const pr = project3D(rx, rh, rz);
        if (step === 0) ctx.moveTo(pr.sx, pr.sy);
        else ctx.lineTo(pr.sx, pr.sy);
      }
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    // Географиялык чекиттер
    const hitList: Array<{ id: string; sx: number; sy: number; r: number }> = [];

    for (const feat of regionFeatures) {
      const fh = getTerrainHeight(feat.x, feat.z, regionId, region.baseHeight);
      const p = project3D(feat.x, fh, feat.z);

      const isTarget = feat.id === targetFeature.id && !isCompletedGoal;
      const isSelected = feat.id === selectedFeatureId;

      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.lineTo(p.sx, p.sy - 16);
      ctx.strokeStyle = isTarget ? "#dc2626" : "#334155";
      ctx.lineWidth = isTarget ? 2.4 : 1.4;
      ctx.stroke();

      const radius = isTarget || isSelected ? 10 : 7.5;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy - 18, radius, 0, Math.PI * 2);

      if (mode === "name-feature" && isTarget) {
        ctx.fillStyle = "#f59e0b";
      } else if (isSelected) {
        ctx.fillStyle = "#16a34a";
      } else if (feat.kind === "lake" || feat.kind === "river") {
        ctx.fillStyle = "#0284c7";
      } else if (feat.kind === "pass") {
        ctx.fillStyle = "#9333ea";
      } else if (feat.kind === "valley") {
        ctx.fillStyle = "#15803d";
      } else {
        ctx.fillStyle = "#dc2626";
      }
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      if (isTarget) {
        ctx.beginPath();
        ctx.arc(p.sx, p.sy - 18, 15, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(239, 68, 68, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (showLabels) {
        const labelText = lang === "ky" ? feat.nameKy : feat.nameRu;
        ctx.font = "bold 11px sans-serif";
        ctx.fillStyle = "#0f172a";
        ctx.fillText(labelText, p.sx + 11, p.sy - 15);
      }

      hitList.push({ id: feat.id, sx: p.sx, sy: p.sy - 18, r: 18 });
    }

    // Тоого ат менен бара жаткан каарман
    const riderH = getTerrainHeight(riderPos.x, riderPos.z, regionId, region.baseHeight);
    const rp = project3D(riderPos.x, riderH, riderPos.z);
    const bob = Math.sin(gallopStep * 0.7) * 3;

    ctx.save();
    ctx.translate(rp.sx, rp.sy - 6 + bob);
    if (!riderPos.facingRight) {
      ctx.scale(-1, 1);
    }

    ctx.fillStyle = "rgba(15, 23, 42, 0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 7 - bob, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.roundRect(-11, -7, 22, 10, 4);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(7, -5);
    ctx.lineTo(15, -14);
    ctx.lineTo(19, -11);
    ctx.lineTo(12, -2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -7);
    ctx.lineTo(14, -13);
    ctx.stroke();

    const legSwing = Math.sin(gallopStep * 0.8) * 3.5;
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-7, 3);
    ctx.lineTo(-7 - legSwing, 9);
    ctx.moveTo(-3, 3);
    ctx.lineTo(-3 + legSwing, 9);
    ctx.moveTo(5, 3);
    ctx.lineTo(5 + legSwing, 9);
    ctx.moveTo(9, 3);
    ctx.lineTo(9 - legSwing, 9);
    ctx.stroke();

    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.roundRect(-4, -16, 8, 10, 3);
    ctx.fill();

    ctx.fillStyle = "#fed7aa";
    ctx.beginPath();
    ctx.arc(0, -19, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4.5, -21);
    ctx.lineTo(-3, -27);
    ctx.lineTo(3, -27);
    ctx.lineTo(4.5, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    projectedPointsRef.current = hitList;
  }, [
    regionId,
    region.baseHeight,
    regionFeatures,
    yaw,
    pitch,
    zoom,
    sizeTick,
    riderPos,
    gallopStep,
    targetFeature,
    selectedFeatureId,
    isCompletedGoal,
    mode,
    showLabels,
    lang,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      dragging: true,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    setYaw((prev) => prev + dx * 0.01);
    setPitch((prev) => Math.max(0.22, Math.min(1.15, prev + dy * 0.008)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDragging = dragRef.current.dragging;
    const wasMoved = dragRef.current.moved;
    dragRef.current.dragging = false;
    dragRef.current.moved = false;

    if (!wasDragging || wasMoved) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let closest: { id: string; dist: number } | null = null;
    for (const pt of projectedPointsRef.current) {
      const dist = Math.hypot(pt.sx - clickX, pt.sy - clickY);
      if (dist <= pt.r + 8 && (!closest || dist < closest.dist)) {
        closest = { id: pt.id, dist };
      }
    }

    if (closest) {
      const feat = regionFeatures.find((f) => f.id === closest!.id);
      if (feat) {
        setRiderGoal({ x: feat.x, z: feat.z, featureId: feat.id });
        setSelectedFeatureId(feat.id);
      }
    }
  };

  const activeKindText = (k: FeatureKind) =>
    lang === "ky" ? KIND_LABEL_KY[k] : KIND_LABEL_RU[k];

  return (
    <main className="min-h-screen bg-[#f4f7fc] text-slate-900 pb-12">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/games"
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-800 shrink-0"
          >
            ← {lang === "ky" ? "Оюндар" : "Игры"}
          </Link>
          <h1 className="text-sm sm:text-lg font-extrabold text-[#123272] truncate">
            🐎{" "}
            {lang === "ky"
              ? "Тоого ат менен саякат (3D Рельеф)"
              : "Путешествие на коне в горы (3D Рельеф)"}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3 py-1 rounded-full bg-blue-100 text-blue-950 text-xs font-extrabold">
            🎯 {correctCount} / {GOAL_CORRECT_ANSWERS}
          </div>
          <div className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
            ⭐ {score}
          </div>
          <button
            type="button"
            onClick={() => setLang((l) => (l === "ky" ? "ru" : "ky"))}
            className="px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-[#123272] text-xs font-extrabold cursor-pointer"
          >
            {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-5 space-y-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {REGIONS.map((reg) => {
              const active = reg.id === regionId;
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => {
                    setRegionId(reg.id);
                    setRiderPos({ x: -0.66, z: 0.5, facingRight: true });
                    setRiderGoal(null);
                    setQuestionIndex(0);
                    setSelectedFeatureId(null);
                    setFeedback(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    active
                      ? "bg-[#123272] text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {lang === "ky" ? reg.titleKy : reg.titleRu}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("find-point");
                setSelectedFeatureId(null);
                setFeedback(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                mode === "find-point"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              🐎 {lang === "ky" ? "Чекитке бар" : "Доскачи до точки"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("name-feature");
                setSelectedFeatureId(null);
                setFeedback(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                mode === "name-feature"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              🏷️ {lang === "ky" ? "Атын тап" : "Узнай название"}
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-blue-700">
                  {lang === "ky" ? region.titleKy : region.titleRu}
                </div>
                <div className="text-[11px] text-slate-500">
                  {lang === "ky" ? region.subtitleKy : region.subtitleRu}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setYaw((y) => y - 0.25)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                >
                  ↺
                </button>
                <button
                  type="button"
                  onClick={() => setYaw((y) => y + 0.25)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                >
                  ↻
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabels((s) => !s)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    showLabels ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {lang === "ky" ? "Аттары" : "Метки"}
                </button>
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-sky-50">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={() => {
                  dragRef.current.dragging = false;
                  dragRef.current.moved = false;
                }}
                className="w-full h-[380px] sm:h-[440px] block cursor-grab active:cursor-grabbing touch-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-600 mr-1">
                  {lang === "ky" ? "Атты башкаруу:" : "Управление конём:"}
                </span>
                <button
                  type="button"
                  onClick={() => moveRiderByStep(-0.07, 0)}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => moveRiderByStep(0, -0.07)}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold cursor-pointer"
                >
                  ↑ {lang === "ky" ? "Тоого" : "В горы"}
                </button>
                <button
                  type="button"
                  onClick={() => moveRiderByStep(0, 0.07)}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold cursor-pointer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => moveRiderByStep(0.07, 0)}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold cursor-pointer"
                >
                  →
                </button>
              </div>

              <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                <span>🔴 {lang === "ky" ? "Чоку" : "Вершина"}</span>
                <span>🟣 {lang === "ky" ? "Ашуу" : "Перевал"}</span>
                <span>🟢 {lang === "ky" ? "Өрөөн" : "Долина"}</span>
                <span>🔵 {lang === "ky" ? "Көл / Дарыя" : "Озеро / Река"}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[10px] font-extrabold uppercase">
                  {activeKindText(targetFeature.kind)} • {targetFeature.elevation} м
                </span>
                <span className="text-xs font-extrabold text-slate-700">
                  {correctCount}/{GOAL_CORRECT_ANSWERS}{" "}
                  {lang === "ky" ? "туура жооп" : "верных"}
                </span>
              </div>

              {isCompletedGoal ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2.5">
                  <div className="text-sm font-extrabold text-emerald-950">
                    🏆{" "}
                    {lang === "ky"
                      ? "10 суроого туура жооп берип максатка жеттиңиз!"
                      : "Вы достигли цели — 10 верных ответов!"}
                  </div>
                  <p className="text-xs text-emerald-900">
                    {lang === "ky"
                      ? `Жалпы упай: ${score}. Кааласаңыз кайрадан баштап же башка тоо системасын тандап ойноңуз.`
                      : `Всего очков: ${score}. Можете начать заново или выбрать другой горный регион.`}
                  </p>
                  <button
                    type="button"
                    onClick={resetGameGoal}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {lang === "ky" ? "Кайра баштоо" : "Начать заново"}
                  </button>
                </div>
              ) : mode === "find-point" ? (
                <>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {lang === "ky"
                      ? `Ат менен барыңыз: «${targetFeature.nameKy}»`
                      : `Доскачите до точки: «${targetFeature.nameRu}»`}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === "ky"
                      ? "10 туура жоопко жетиңиз. «Баруу →» баскычын, 3D чекитти басыңыз же жебе баскычтар менен атты айдап барыңыз."
                      : "Достигните 10 верных ответов. Нажмите «К точке →», точку на 3D-карте или ведите всадника стрелками."}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {lang === "ky"
                      ? "Сары жанып турган 3D белгинин аты эмне?"
                      : "Как называется подсвеченный 3D-объект?"}
                  </h2>
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {choicesForNameMode.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleEvaluateGuess(opt.id)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-blue-500 bg-slate-50 hover:bg-blue-50 text-xs font-extrabold text-slate-900 transition cursor-pointer"
                      >
                        {lang === "ky" ? opt.nameKy : opt.nameRu}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {feedback && (
                <div
                  className={`rounded-xl p-3 text-xs font-semibold leading-relaxed ${
                    feedback.type === "success"
                      ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                      : feedback.type === "error"
                      ? "bg-rose-50 text-rose-900 border border-rose-200"
                      : "bg-blue-50 text-blue-900 border border-blue-200"
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                {lang === "ky"
                  ? `3D объекттер (${regionFeatures.length} чекит)`
                  : `3D-объекты (${regionFeatures.length} точек)`}
              </div>
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                {regionFeatures.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => sendRiderToFeature(item)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 text-left transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {lang === "ky" ? item.nameKy : item.nameRu}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {activeKindText(item.kind)} • {item.elevation} м
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-blue-700 shrink-0">
                      {lang === "ky" ? "Баруу →" : "К точке →"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}