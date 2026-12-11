"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as THREE from "three";

const KOMUZ_AUDIO_URL =
  "https://wmqpcnucatwokebntovi.supabase.co/storage/v1/object/sign/audio/komuz.mp3?token=eyJraWQiOiJkZjY3OWMxNS00YzBmLTQ5MmQtYWFiYS03NDEyOTQ5M2M4NDAiLCJhbGciOiJFUzI1NiJ9.eyJ1cmwiOiJhdWRpby9rb211ei5tcDMiLCJzY29wZSI6ImRvd25sb2FkIiwiaWF0IjoxNzk2ODg2NzUxLCJleHAiOjIxMTIyNDY3NTF9.xBgoPU74UFNcEfwMfF95xBpOozeTuoUJ8iQ29B312cJjnUQN3DTNlKowHUN_cCesqQPoVoeBM69bHkyJvY4ICA";

type QuestionItem = {
  prompt: string;
  options: string[];
  correctIndex: number;
};

type ShuffledQuestion = {
  prompt: string;
  options: string[];
  correctIndex: number;
};

type BozUyPart = {
  id: string;
  order: number;
  nameKy: string;
  nameRu: string;
  spokenPlacedKy: string;
  audioKy: string;
  meaningKy: string;
  meaningRu: string;
  hintKy: string;
  hintRu: string;
  factKy: string;
  factRu: string;
  motifKy: string;
  motifRu: string;
  flyOffset: [number, number, number];
  questionsKy: QuestionItem[];
  questionsRu: QuestionItem[];
};

type PlayerResult = {
  name: string;
  score: number;
  mistakes: number;
  elapsedSec: number;
};

const BOZ_UY_PARTS: BozUyPart[] = [
  {
    id: "kerege_1",
    order: 1,
    nameKy: "1-кереге",
    nameRu: "1-й кереге",
    spokenPlacedKy: "Биринчи кереге орнотулду",
    audioKy: "/audio/ky/kerege_1.mp3",
    meaningKy: "Керегенин башын бириктирүү — 1-канат",
    meaningRu: "Соединение кереге — 1-я секция",
    hintKy: "Керегенин башын бириктирип, 1-керегени орнотуңуз.",
    hintRu: "Установите 1-ю секцию кереге.",
    factKy: "Керегелер жайылып, баштары бириктирилип тегерете дубал түзүлөт.",
    factRu: "Секции кереге раскрываются и соединяются по кругу.",
    motifKy: "Керегенин таякчалары кайчылаш бекитилип, боз үйдүн ийкемдүү каркасын түзөт.",
    motifRu: "Рейки кереге скрещиваются, образуя упругий каркас.",
    flyOffset: [5.5, 2.4, 2.5],
    questionsKy: [
      {
        prompt: "Кереге жөнүндө суроо: Кереге боз үйдүн кайсы бөлүгүн түзөт?",
        options: ["Тегерек дубал каркасын", "Түндүктү", "Үзүктү"],
        correctIndex: 0,
      },
      {
        prompt: "Кереге жөнүндө суроо: Керегенин таякчалары кантип бекитилет?",
        options: ["Кайчылаш бириктирилип", "Түз тизилип", "Чапталып"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о кереге: Какую часть юрты образует кереге?",
        options: ["Круглый каркас стен", "Түндүк", "Үзүк"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о кереге: Как соединяются рейки кереге?",
        options: ["Крест-накрест", "В одну прямую линию", "Склеиваются"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "kerege_2",
    order: 2,
    nameKy: "2-кереге",
    nameRu: "2-й кереге",
    spokenPlacedKy: "Экинчи кереге коюлуп жатат",
    audioKy: "/audio/ky/kerege_2.mp3",
    meaningKy: "Керегенин башын бириктирүү — 2-канат",
    meaningRu: "Соединение кереге — 2-я секция",
    hintKy: "Керегенин башын улай бириктирип, 2-керегени коюңуз.",
    hintRu: "Добавьте 2-ю секцию кереге.",
    factKy: "Кереге канаттары бири-бирине баш-аяк кошулуп, айлана дубалды түзөт.",
    factRu: "Секции кереге соединяются друг с другом, формируя круглый каркас.",
    motifKy: "Көкө / кайыш бау менен бекем байланып, шамалга туруктуу болот.",
    motifRu: "Секции связываются для прочности и устойчивости.",
    flyOffset: [6, 2.4, -1.5],
    questionsKy: [
      {
        prompt: "2-кереге жөнүндө суроо: Кереге эмнеден жасалган жыйналуучу дубал каркас?",
        options: ["Кайчылаш жыгач таяктардан", "Кийизден", "Камыштан"],
        correctIndex: 0,
      },
      {
        prompt: "2-кереге жөнүндө суроо: Кереге канаттары эмне менен бекем байланат?",
        options: ["Көкө / кайыш бау менен", "Мык менен", "Зым менен"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о 2-м кереге: Из чего состоит складной каркас кереге?",
        options: ["Из скрещённых деревянных реек", "Из войлока", "Из камыша"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о 2-м кереге: Чем скрепляются секции кереге?",
        options: ["Ремешками / верёвками (бау)", "Гвоздями", "Проволокой"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "kerege_3",
    order: 3,
    nameKy: "3-кереге",
    nameRu: "3-й кереге",
    spokenPlacedKy: "Үчүнчү кереге орнотулду",
    audioKy: "/audio/ky/kerege_3.mp3",
    meaningKy: "Керегенин башын бириктирүү — 3-канат",
    meaningRu: "Соединение кереге — 3-я секция",
    hintKy: "3-керегени орнотуңуз.",
    hintRu: "Установите 3-ю секцию кереге.",
    factKy: "Эшиктин түз маңдайындагы бөлүк төр деп аталат.",
    factRu: "Место прямо напротив входа называется төр.",
    motifKy: "Төр — боз үйдүн эң сыйлуу бөлүгү, коноктор ошол жакка отургузулат.",
    motifRu: "Төр — почётное место прямо напротив входа.",
    flyOffset: [2.5, 2.6, -5.5],
    questionsKy: [
      {
        prompt: "3-кереге жөнүндө суроо: Эшиктин түз маңдайындагы сыйлуу бөлүк кандай аталат?",
        options: ["Төр", "Босого", "Бакан"],
        correctIndex: 0,
      },
      {
        prompt: "3-кереге жөнүндө суроо: Боз үйдө коноктор кайсы жакка отургузулат?",
        options: ["Төргө", "Эшикке", "Түндүккө"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о 3-м кереге: Как называется почётное место напротив входа?",
        options: ["Төр", "Порог", "Бакан"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о 3-м кереге: Куда усаживают гостей в юрте?",
        options: ["На төр", "У двери", "На түндүк"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "kerege_4",
    order: 4,
    nameKy: "4-кереге",
    nameRu: "4-й кереге",
    spokenPlacedKy: "Төртүнчү кереге орнотулду",
    audioKy: "/audio/ky/kerege_4.mp3",
    meaningKy: "Керегенин башын бириктирүү — 4-канат",
    meaningRu: "Соединение кереге — 4-я секция",
    hintKy: "4-керегени кошуңуз.",
    hintRu: "Добавьте 4-ю секцию кереге.",
    factKy: "Кереге канчалык бекем байланса, боз үй ошончолук түз турат.",
    factRu: "Чем крепче связаны секции кереге, тем ровнее остов юрты.",
    motifKy: "Тал же кайың сыяктуу ийилчээк жыгачтан жасалган бөлүктөр сынып кетпейт.",
    motifRu: "Гибкая древесина выдерживает нагрузки.",
    flyOffset: [-3, 2.6, -5.5],
    questionsKy: [
      {
        prompt: "4-кереге жөнүндө суроо: Кереге көбүнчө кайсы жыгачтан жасалат?",
        options: ["Тал же кайыңдан", "Айнектен", "Темирден"],
        correctIndex: 0,
      },
      {
        prompt: "4-кереге жөнүндө суроо: Кереге бекем байланса эмне болот?",
        options: ["Боз үй түз жана бекем турат", "Эшик ачылбай калат", "Түндүк кичиреет"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о 4-м кереге: Из какой древесины чаще делают кереге?",
        options: ["Из ивы или берёзы", "Из стекла", "Из железа"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о 4-м кереге: Что даёт прочное связывание кереге?",
        options: ["Ровный и устойчивый остов юрты", "Не открывается дверь", "Уменьшается түндүк"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "kerege_5",
    order: 5,
    nameKy: "5-кереге",
    nameRu: "5-й кереге",
    spokenPlacedKy: "Бешинчи кереге орнотулду",
    audioKy: "/audio/ky/kerege_5.mp3",
    meaningKy: "Керегенин башын бириктирүү — 5-канат",
    meaningRu: "Соединение кереге — 5-я секция",
    hintKy: "5-керегени орнотуңуз.",
    hintRu: "Установите 5-ю секцию кереге.",
    factKy: "Керегенин баштарында уук сайыла турган жерлер болот.",
    factRu: "В верхних пересечениях кереге закрепляются нижние концы ууков.",
    motifKy: "Керегенин башы — дубал менен күмбөздү байланыштырган түйүн.",
    motifRu: "Верх кереге связывает стены с куполом.",
    flyOffset: [-6, 2.4, -1.5],
    questionsKy: [
      {
        prompt: "5-кереге жөнүндө суроо: Керегенин башына эмне сайылат?",
        options: ["Ууктар", "Босого", "Шырдак"],
        correctIndex: 0,
      },
      {
        prompt: "5-кереге жөнүндө суроо: Керегенин башы эмнени байланыштырат?",
        options: ["Дубал менен күмбөздү", "Эшик менен терезени", "Чөп менен ташты"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о 5-м кереге: Что вставляется в верхние пересечения кереге?",
        options: ["Ууки", "Порог", "Шырдак"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о 5-м кереге: Что связывает верх кереге?",
        options: ["Стены с куполом", "Дверь с окном", "Траву с камнем"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "kerege_6",
    order: 6,
    nameKy: "6-кереге",
    nameRu: "6-й кереге",
    spokenPlacedKy: "Алтынчы кереге орнотулду",
    audioKy: "/audio/ky/kerege_6.mp3",
    meaningKy: "Керегенин башын бириктирүү — айлана дубал толукталат",
    meaningRu: "Соединение кереге — круг стен замкнут",
    hintKy: "6-керегени коюп, керегенин башын бириктириңиз.",
    hintRu: "Поставьте 6-й кереге и замкните круг стен.",
    factKy: "Алты кереге толук бириктирилгенде боз үйдүн дубал каркасы бүтөт.",
    factRu: "С установкой 6-го кереге круглый каркас стен замкнут.",
    motifKy: "Айлана формасы боз үйдүн ичиндеги аба айлануусун бирдей сактайт.",
    motifRu: "Круглая форма равномерно распределяет тепло и воздух.",
    flyOffset: [-5.5, 2.4, 2.5],
    questionsKy: [
      {
        prompt: "6-кереге жөнүндө суроо: 6-кереге орнотулганда эмне бүтөт?",
        options: ["Дубал каркасы толук бүтөт", "Үзүк жабылат", "Эшик алынат"],
        correctIndex: 0,
      },
      {
        prompt: "6-кереге жөнүндө суроо: Айлана формасы боз үйгө эмне берет?",
        options: ["Жылуулук менен абанын бирдей бөлүнүшүн", "Төрт бурчтукту", "Кыйшаюуну"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о 6-м кереге: Что завершается при установке 6-го кереге?",
        options: ["Замыкается круглый каркас стен", "Накрывается үзүк", "Снимается дверь"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о 6-м кереге: Что даёт круглая форма юрты?",
        options: ["Равномерное распределение тепла и воздуха", "Прямые углы", "Наклон стен"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "bosogo",
    order: 7,
    nameKy: "Эшик орнотуу",
    nameRu: "Установка двери",
    spokenPlacedKy: "Эшик коюлду",
    audioKy: "/audio/ky/bosogo.mp3",
    meaningKy: "Боз үйдүн босогосу жана каалгасы коюлат",
    meaningRu: "Устанавливаются босого и дверь юрты",
    hintKy: "Боз үйдүн босогосун жана каалгасын орнотуңуз.",
    hintRu: "Установите босого и дверь.",
    factKy: "Эшик орнотулганда боз үйдүн кире бериши бекилип, туруктуулугу артат.",
    factRu: "Дверь придаёт остову устойчивость и оформляет вход.",
    motifKy: "Кыргыз элинде босогону басып өтпөө — урмат жана берекенин белгиси.",
    motifRu: "Порог в традиции символизирует уважение и порядок.",
    flyOffset: [-5, 2.2, 4],
    questionsKy: [
      {
        prompt: "Эшик жөнүндө суроо: Эшик орнотулганда боз үйдүн эмнеси артат?",
        options: ["Туруктуулугу жана бекемдиги", "Бийиктиги гана", "Түсү"],
        correctIndex: 0,
      },
      {
        prompt: "Эшик жөнүндө суроо: Кыргыз салтында босогого кандай мамиле кылынат?",
        options: ["Урмат менен мамиле жасалып, басып өтпөйт", "Түртүп ачылат", "Кесилет"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о двери: Что повышает установка двери в юрте?",
        options: ["Устойчивость и прочность остова", "Только высоту", "Цвет войлока"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о двери: Как относятся к порогу в традиции?",
        options: ["С уважением, на него не наступают", "Используют как скамью", "Снимают на ночь"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "bakan",
    order: 8,
    nameKy: "Бакан",
    nameRu: "Бакан",
    spokenPlacedKy: "Бакан алынып келинди",
    audioKy: "/audio/ky/bakan.mp3",
    meaningKy: "Түндүктү өйдө көтөрүп турууга колдонулган жыгач",
    meaningRu: "Шест для подъёма и поддержки түндүка",
    hintKy: "Түндүктү көтөрүү үчүн баканды орнотуңуз.",
    hintRu: "Подведите бакан для подъёма түндүка.",
    factKy: "Бакан менен түндүк өйдө көтөрүлүп, керегенин ортосуна туураланат.",
    factRu: "Баканом поднимают и выравнивают түндүк по центру.",
    motifKy: "Бакандын учу түндүктөгү чамгаракка тиреп, күмбөздү коопсуз көтөрөт.",
    motifRu: "Бакан помогает плавно поднять түндүк.",
    flyOffset: [2.2, 2.5, 1.8],
    questionsKy: [
      {
        prompt: "Бакан жөнүндө суроо: Бакан эмне үчүн колдонулат?",
        options: ["Түндүктү өйдө көтөрүп туруу үчүн", "Кийиз жууш үчүн", "Суу ташуу үчүн"],
        correctIndex: 0,
      },
      {
        prompt: "Бакан жөнүндө суроо: Бакандын учу кайда тирелет?",
        options: ["Түндүккө", "Жерге", "Эшикке"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о бакан: Для чего служит бакан?",
        options: ["Для подъёма и поддержки түндүка", "Для стирки войлока", "Для переноски воды"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о бакан: Куда упирается конец бакана?",
        options: ["В түндүк", "В порог", "В стену"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "tunduk",
    order: 9,
    nameKy: "Түндүктү көтөрүү",
    nameRu: "Подъём түндүка",
    spokenPlacedKy: "Түндүк көтөрүлдү",
    audioKy: "/audio/ky/tunduk.mp3",
    meaningKy: "Түндүк көтөрүлүп, керегенин ортосуна туураланат",
    meaningRu: "Түндүк поднимается и выравнивается по центру",
    hintKy: "Түндүктү көтөрүп, керегенин ортосуна тууралаңыз.",
    hintRu: "Поднимите түндүк и выровняйте по центру.",
    factKy: "Түндүк көтөрүлүп ортосуна туураланганда күмбөздүн борбору түзүлөт.",
    factRu: "Поднятый по центру түндүк задаёт вершину купола.",
    motifKy: "Түндүк — үй-бүлөнүн, ынтымактын жана жаңы өмүрдүн символу.",
    motifRu: "Түндүк — символ очага, семьи и единства.",
    flyOffset: [0, 2.0, 0],
    questionsKy: [
      {
        prompt: "Түндүк жөнүндө суроо: Түндүк кайсы жерге туураланып көтөрүлөт?",
        options: ["Керегенин ортосуна", "Босогонун түбүнө", "Сырткы чөпкө"],
        correctIndex: 0,
      },
      {
        prompt: "Түндүк жөнүндө суроо: Түндүк эмненин символу?",
        options: ["Үй-бүлөнүн, очоктун жана ынтымактын", "Жолдун", "Таштын"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о түндүке: Где выравнивается поднятый түндүк?",
        options: ["По центру кереге", "У порога", "Снаружи на траве"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о түндүке: Символом чего является түндүк?",
        options: ["Очага, семьи и единства", "Дороги", "Камня"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "uuk",
    order: 10,
    nameKy: "Ууктарды сайуу",
    nameRu: "Установка ууков",
    spokenPlacedKy: "Ууктар сайылды",
    audioKy: "/audio/ky/uuk.mp3",
    meaningKy: "Ууктун бир учу керегеге, экинчи учу түндүккө бекитилет",
    meaningRu: "Один конец уука крепится к кереге, другой — к түндүку",
    hintKy: "Ууктарды сайып, кереге менен түндүктү бириктириңиз.",
    hintRu: "Вставьте ууки между кереге и түндүком.",
    factKy: "Ууктар сайылганда боз үйдүн күмбөзү (куполу) пайда болот.",
    factRu: "Ууки соединяют кереге с түндүком и образуют купол юрты.",
    motifKy: "Күндүн нурундай чачыраган ууктар боз үйгө жарык жана бекемдик берет.",
    motifRu: "Ууки расходятся как лучи и формируют свод.",
    flyOffset: [-4, 5.5, -3],
    questionsKy: [
      {
        prompt: "Уук жөнүндө суроо: Ууктун эки учу эмнелерди бириктирет?",
        options: ["Кереге менен түндүктү", "Эшик менен жерди", "Чий менен боону"],
        correctIndex: 0,
      },
      {
        prompt: "Уук жөнүндө суроо: Ууктар сайылганда боз үйдүн эмнеси пайда болот?",
        options: ["Күмбөзү (куполу)", "Босогосу", "Эшиги"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос об ууках: Что соединяют концы ууков?",
        options: ["Кереге и түндүк", "Дверь и землю", "Чий и боо"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос об ууках: Что образуется при установке ууков?",
        options: ["Купол юрты", "Порог", "Дверь"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "chii",
    order: 11,
    nameKy: "Чий тартуу",
    nameRu: "Натяжка чия",
    spokenPlacedKy: "Чий тартылды",
    audioKy: "/audio/ky/chii.mp3",
    meaningKy: "Керегенин сыртына чий кармалат",
    meaningRu: "Снаружи кереге устанавливается циновка чий",
    hintKy: "Керегенин сыртына чий тартыңыз.",
    hintRu: "Оберните кереге циновкой чий.",
    factKy: "Чий керегенин сыртына кармалып, дубалды шамалдан жана чаңдан коргойт.",
    factRu: "Чий защищает стены юрты от ветра и пыли.",
    motifKy: "Чырмалган чийге түшкөн оюмдар боз үйдүн тышкы көркүн ачат.",
    motifRu: "Узорчатый чий украшает стены и пропускает воздух.",
    flyOffset: [-6, 2, -2],
    questionsKy: [
      {
        prompt: "Чий жөнүндө суроо: Чий боз үйдүн кайсы жерине тартылат?",
        options: ["Керегенин сыртына", "Түндүктүн ичине", "Эшиктин алдына"],
        correctIndex: 0,
      },
      {
        prompt: "Чий жөнүндө суроо: Чий дубалды эмнеден коргойт?",
        options: ["Шамалдан жана чаңдан", "Кардан гана", "Күндөн гана"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о чие: Куда натягивается чий?",
        options: ["Снаружи кереге", "Внутрь түндүка", "Под дверь"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о чие: От чего защищает чий?",
        options: ["От ветра и пыли", "Только от снега", "Только от солнца"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "tuurduk",
    order: 12,
    nameKy: "Туурдукту жабуу",
    nameRu: "Покрытие туурдук",
    spokenPlacedKy: "Туурдуктар жабылды",
    audioKy: "/audio/ky/tuurduk.mp3",
    meaningKy: "Боз үйдүн кереге жагы туурдук менен жабылат",
    meaningRu: "Боковые стены по кереге покрываются войлоком туурдук",
    hintKy: "Боз үйдүн кереге жагын туурдук менен жабыңыз.",
    hintRu: "Накройте стены войлоком туурдук.",
    factKy: "Туурдук боз үйдүн кереге жагын жылуу жана бекем жаап турат.",
    factRu: "Туурдук утепляет боковые стены юрты.",
    motifKy: "«Кочкор мүйүз» сыяктуу оюмдар күч-кубатты жана берекени билдирет.",
    motifRu: "Орнамент «кочкор мүйүз» символизирует силу и достаток.",
    flyOffset: [6, 2, 2],
    questionsKy: [
      {
        prompt: "Туурдук жөнүндө суроо: Туурдук боз үйдүн кайсы бөлүгүн жабат?",
        options: ["Кереге жагын (каптал дубалды)", "Түндүктүн тешигин", "Босогону"],
        correctIndex: 0,
      },
      {
        prompt: "Туурдук жөнүндө суроо: Туурдуктагы «кочкор мүйүз» оюму эмнени билдирет?",
        options: ["Күч-кубатты жана берекени", "Жаанды", "Суукту"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о туурдук: Какую часть юрты покрывает туурдук?",
        options: ["Боковые стены по кереге", "Отверстие түндүка", "Порог"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о туурдук: Что символизирует орнамент «кочкор мүйүз»?",
        options: ["Силу и достаток", "Дождь", "Холод"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "uzuk",
    order: 13,
    nameKy: "Үзүктү жабуу",
    nameRu: "Покрытие үзүк",
    spokenPlacedKy: "Үзүк жабылды",
    audioKy: "/audio/ky/uzuk.mp3",
    meaningKy: "Ууктун үстү үзүк менен жабылат",
    meaningRu: "Купол по уукам покрывается войлоком үзүк",
    hintKy: "Ууктун үстүн үзүк менен жабыңыз.",
    hintRu: "Накройте ууки покрытием үзүк.",
    factKy: "Үзүк ууктун үстүн жаап, күмбөздү жамгыр-күндөн коргойт.",
    factRu: "Үзүк покрывает ууки и защищает купол от непогоды.",
    motifKy: "Калың ак кийизден жасалган үзүк жайында салкын, кышта жылуу кармайт.",
    motifRu: "Плотный войлок үзк защищает свод в любую погоду.",
    flyOffset: [3, 6.5, -3],
    questionsKy: [
      {
        prompt: "Үзүк жөнүндө суроо: Үзүк эмненин үстүн жабат?",
        options: ["Ууктардын үстүн (күмбөздү)", "Жерди", "Баканды"],
        correctIndex: 0,
      },
      {
        prompt: "Үзүк жөнүндө суроо: Үзүк боз үйдү эмнеден коргойт?",
        options: ["Жамгыр, кар жана күндөн", "Шамалдан гана", "Үндөн"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос об үзүк: Что накрывает үзүк?",
        options: ["Ууки (купол юрты)", "Землю", "Бакан"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос об үзүк: От чего защищает купол үзүк?",
        options: ["От дождя, снега и солнца", "Только от ветра", "От звука"],
        correctIndex: 0,
      },
    ],
  },
  {
    id: "tunduk_jabyk",
    order: 14,
    nameKy: "Түндүк жабуу & Боолор",
    nameRu: "Покрышка и боо",
    spokenPlacedKy: "Түндүк жабуу жабылды",
    audioKy: "/audio/ky/tunduk_jabyk.mp3",
    meaningKy: "Түндүк жабуу коюлат, боолору тартылат жана ичи жасалгаланат",
    meaningRu: "Накрывается түндүк, затягиваются боо и оформляется интерьер",
    hintKy: "Түндүк жабууну коюп, боолорун байлап бүтүрүңүз.",
    hintRu: "Накройте түндүк и затяните боо.",
    factKy: "Боолору эшикти кесип өтпөй, сыртынан бекем тартылат; ичи шырдак, төшөк менен жасалгаланат.",
    factRu: "Боо закрепляются снаружи без перекрытия двери, а внутри стелются шырдаки.",
    motifKy: "Шырдактын оюмдары чеберчиликти жана элдик мурасты даңазалайт.",
    motifRu: "Узоры шырдака отражают народное мастерство.",
    flyOffset: [0, 4, 5],
    questionsKy: [
      {
        prompt: "Түндүк жабуу & Боолор жөнүндө суроо: Боз үйдүн жабдуулары бекемделип, эмнеси тартылат?",
        options: ["Боолору", "Эшиги", "Түндүгү"],
        correctIndex: 0,
      },
      {
        prompt: "Түндүк жабуу & Боолор жөнүндө суроо: Боз үйдүн ичи эмне менен жасалгаланат?",
        options: ["Шырдак, төшөк жана оюмдар менен", "Таш менен", "Кум менен"],
        correctIndex: 0,
      },
    ],
    questionsRu: [
      {
        prompt: "Вопрос о покрышке и боо: Чем закрепляются покрытия юрты?",
        options: ["Боо (ремнями/верёвками)", "Дверью", "Түндүком"],
        correctIndex: 0,
      },
      {
        prompt: "Вопрос о покрышке и боо: Чем украшается интерьер юрты?",
        options: ["Шырдаками и узорами", "Камнями", "Песком"],
        correctIndex: 0,
      },
    ],
  },
];

function PartIllustration({ partId }: { partId: string }) {
  const isKerege = partId.startsWith("kerege_");
  const keregeNum = isKerege ? partId.split("_")[1] : null;

  return (
    <svg viewBox="0 0 96 46" className="w-full h-14" role="img" aria-hidden="true">
      <rect x="2" y="2" width="92" height="42" rx="7" fill="#fffbeb" stroke="#fde68a" />
      {partId === "bosogo" && (
        <g>
          <rect x="34" y="7" width="28" height="32" rx="2" fill="#991b1b" stroke="#450a0a" strokeWidth="1.5" />
          <rect x="38" y="11" width="20" height="28" rx="1" fill="#b91c1c" />
          <circle cx="54" cy="25" r="2" fill="#fde047" />
        </g>
      )}
      {isKerege && (
        <g>
          <g stroke="#b91c1c" strokeWidth="1.5" fill="none">
            <rect x="18" y="9" width="60" height="28" rx="2" fill="#fef2f2" />
            <line x1="18" y1="9" x2="78" y2="37" />
            <line x1="38" y1="9" x2="78" y2="29" />
            <line x1="18" y1="21" x2="54" y2="37" />
            <line x1="78" y1="9" x2="18" y2="37" />
            <line x1="58" y1="9" x2="18" y2="29" />
            <line x1="78" y1="21" x2="42" y2="37" />
          </g>
          <circle cx="75" cy="13" r="7" fill="#991b1b" />
          <text x="75" y="16" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">
            {keregeNum}
          </text>
        </g>
      )}
      {partId === "tunduk" && (
        <g>
          <ellipse cx="48" cy="22" rx="20" ry="8" fill="#991b1b" stroke="#450a0a" strokeWidth="1.5" />
          <ellipse cx="48" cy="21" rx="12" ry="4" fill="#fef08a" />
          <line x1="36" y1="21" x2="60" y2="21" stroke="#991b1b" strokeWidth="1.3" />
          <line x1="48" y1="17" x2="48" y2="25" stroke="#991b1b" strokeWidth="1.3" />
        </g>
      )}
      {partId === "bakan" && (
        <g>
          <line x1="18" y1="35" x2="78" y2="11" stroke="#991b1b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="78" cy="11" r="3" fill="#fde047" />
        </g>
      )}
      {partId === "uuk" && (
        <g stroke="#b91c1c" strokeWidth="1.7" fill="none">
          <path d="M20 37 Q32 15 44 9" />
          <path d="M36 37 Q42 17 47 9" />
          <path d="M50 37 Q50 18 49 9" />
          <path d="M64 37 Q57 17 52 9" />
          <path d="M76 37 Q65 15 55 9" />
        </g>
      )}
      {partId === "chii" && (
        <g>
          <rect x="18" y="10" width="60" height="26" rx="2" fill="#fde68a" stroke="#92400e" strokeWidth="1.5" />
          <line x1="30" y1="10" x2="30" y2="36" stroke="#b45309" strokeWidth="1.2" strokeDasharray="2 2" />
          <line x1="48" y1="10" x2="48" y2="36" stroke="#b45309" strokeWidth="1.2" strokeDasharray="2 2" />
          <line x1="66" y1="10" x2="66" y2="36" stroke="#b45309" strokeWidth="1.2" strokeDasharray="2 2" />
        </g>
      )}
      {partId === "tuurduk" && (
        <g>
          <path d="M18 11 Q48 16 78 11 L78 35 Q48 40 18 35 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.6" />
          <path d="M18 30 Q48 35 78 30 L78 35 Q48 40 18 35 Z" fill="#991b1b" />
        </g>
      )}
      {partId === "uzuk" && (
        <g>
          <path d="M18 34 Q34 12 43 9 L53 9 Q62 12 78 34 Q48 39 18 34 Z" fill="#fffdf7" stroke="#b45309" strokeWidth="1.6" />
          <path d="M21 31 Q48 36 75 31" fill="none" stroke="#be123c" strokeWidth="2" />
        </g>
      )}
      {partId === "tunduk_jabyk" && (
        <g fill="none" stroke="#991b1b" strokeWidth="2">
          <ellipse cx="48" cy="23" rx="19" ry="8" fill="#fef3c7" />
          <path d="M16 29 Q48 36 80 29" />
        </g>
      )}
    </svg>
  );
}

function shuffleParts(list: BozUyPart[]): BozUyPart[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandomQuestionIndices(parts: BozUyPart[]): Record<string, number> {
  const map: Record<string, number> = {};
  parts.forEach((part) => {
    const count = Math.max(1, Math.min(part.questionsKy.length, part.questionsRu.length));
    map[part.id] = Math.floor(Math.random() * count);
  });
  return map;
}

function shuffleQuestionOptions(q: QuestionItem): ShuffledQuestion {
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));

  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }

  if (indexed.length > 1 && indexed[0]?.isCorrect) {
    const swapIdx = 1 + Math.floor(Math.random() * (indexed.length - 1));
    [indexed[0], indexed[swapIdx]] = [indexed[swapIdx], indexed[0]];
  }

  return {
    prompt: q.prompt,
    options: indexed.map((item) => item.text),
    correctIndex: indexed.findIndex((item) => item.isCorrect),
  };
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function BozUyThreeGamePage() {
  const router = useRouter();
  const [lang, setLang] = useState<"ky" | "ru">("ky");
  const [showIntro, setShowIntro] = useState(true);
  const [playerCount, setPlayerCount] = useState<1 | 2>(1);
  const [activePlayerIndex, setActivePlayerIndex] = useState<0 | 1>(0);
  const [player1Name, setPlayer1Name] = useState("1-окуучу");
  const [player2Name, setPlayer2Name] = useState("2-окуучу");
  const [raceResults, setRaceResults] = useState<[PlayerResult | null, PlayerResult | null]>([
    null,
    null,
  ]);

  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [pendingPart, setPendingPart] = useState<BozUyPart | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<ShuffledQuestion | null>(null);
  const [keregeQuestionAsked, setKeregeQuestionAsked] = useState(false);
  const [questionSide, setQuestionSide] = useState<"right" | "left">("right");

  const [quizPos, setQuizPos] = useState<{ x: number; y: number } | null>(null);
  const dragQuizOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const quizBoxRef = useRef<HTMLDivElement | null>(null);

  const [questionIndexMap, setQuestionIndexMap] = useState<Record<string, number>>({});
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState<"day" | "dusk">("day");
  const [message, setMessage] = useState<string | null>(null);
  const [lastFact, setLastFact] = useState<string | null>(null);
  const [lastMotif, setLastMotif] = useState<string | null>(null);
  const [spokenPhrase, setSpokenPhrase] = useState<string | null>(null);
  const [lastAudioUrl, setLastAudioUrl] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [viewMode, setViewMode] = useState<"outside" | "inside">("outside");
  const [xrayCover, setXrayCover] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [showGlossary, setShowGlossary] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [miniQuizAnswers, setMiniQuizAnswers] = useState<[number | null, number | null]>([
    null,
    null,
  ]);
  const [displayParts, setDisplayParts] = useState<BozUyPart[]>(BOZ_UY_PARTS);

  const handleGoBackOneStep = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/games");
    }
  };

  useEffect(() => {
    setDisplayParts(shuffleParts(BOZ_UY_PARTS));
    setQuestionIndexMap(pickRandomQuestionIndices(BOZ_UY_PARTS));
  }, []);

  useEffect(() => {
    if (!pendingPart) {
      setQuizPos(null);
      dragQuizOffsetRef.current = null;
    }
  }, [pendingPart]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragQuizOffsetRef.current) return;
      const boxW = quizBoxRef.current?.offsetWidth ?? 360;
      const boxH = quizBoxRef.current?.offsetHeight ?? 240;
      const maxX = Math.max(8, window.innerWidth - boxW - 8);
      const maxY = Math.max(8, window.innerHeight - boxH - 8);

      const nextX = Math.min(maxX, Math.max(8, e.clientX - dragQuizOffsetRef.current.dx));
      const nextY = Math.min(maxY, Math.max(8, e.clientY - dragQuizOffsetRef.current.dy));
      setQuizPos({ x: nextX, y: nextY });
    };

    const onUp = () => {
      dragQuizOffsetRef.current = null;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const summaryTimerRef = useRef<number | null>(null);
  const voicePlayerRef = useRef<HTMLAudioElement | null>(null);

  const yawRef = useRef(0.35);
  const pitchRef = useRef(0.28);
  const distanceRef = useRef(11.5);
  const viewModeRef = useRef<"outside" | "inside">("outside");
  viewModeRef.current = viewMode;
  const xrayRef = useRef(false);
  xrayRef.current = xrayCover;
  const timeOfDayRef = useRef<"day" | "dusk">("day");
  timeOfDayRef.current = timeOfDay;
  const [yawDeg, setYawDeg] = useState(20);

  const animProgressRef = useRef<Record<string, number>>({});
  const placedIdsRef = useRef<string[]>([]);
  placedIdsRef.current = placedIds;

  // Оюнга киргенде комуз музыка жанык турат; колдонуучу каалаганда өзү өчүрүп/жандырып алат
  const [musicOn, setMusicOn] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sfxCtxRef = useRef<AudioContext | null>(null);

  const isCompleted = placedIds.length === BOZ_UY_PARTS.length;

  const currentPlayerLabel = useMemo(() => {
    if (activePlayerIndex === 0) {
      return player1Name.trim() || (lang === "ky" ? "1-окуучу" : "1-й ученик");
    }
    return player2Name.trim() || (lang === "ky" ? "2-окуучу" : "2-й ученик");
  }, [activePlayerIndex, player1Name, player2Name, lang]);

  useEffect(() => {
    if (showIntro || isCompleted || showSummary) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [showIntro, isCompleted, showSummary]);

  useEffect(() => {
    return () => {
      if (summaryTimerRef.current !== null) {
        window.clearTimeout(summaryTimerRef.current);
      }
      if (voicePlayerRef.current) {
        voicePlayerRef.current.pause();
        voicePlayerRef.current = null;
      }
    };
  }, []);

  const speakKy = (text: string, audioUrl?: string | null) => {
    setSpokenPhrase(text);
    if (audioUrl) {
      setLastAudioUrl(audioUrl);
    }
    if (!voiceOn || typeof window === "undefined") return;

    if (voicePlayerRef.current) {
      voicePlayerRef.current.pause();
      voicePlayerRef.current = null;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const speakWithFallback = () => {
      if (!("speechSynthesis" in window)) {
        setIsSpeaking(false);
        return;
      }
      const voices = window.speechSynthesis.getVoices();
      const chosenVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith("ky")) ||
        voices[0] ||
        null;

      if (!chosenVoice) {
        setIsSpeaking(false);
        return;
      }

      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = chosenVoice;
      utter.lang = chosenVoice.lang;
      utter.rate = 0.95;
      setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    };

    if (audioUrl) {
      const player = new Audio(audioUrl);
      voicePlayerRef.current = player;
      setIsSpeaking(true);
      player.onended = () => setIsSpeaking(false);
      player.onerror = () => {
        setIsSpeaking(false);
        speakWithFallback();
      };
      void player.play().catch(() => {
        setIsSpeaking(false);
        speakWithFallback();
      });
      return;
    }

    if ("speechSynthesis" in window && window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.addEventListener("voiceschanged", speakWithFallback, {
        once: true,
      });
      window.setTimeout(speakWithFallback, 200);
    } else {
      speakWithFallback();
    }
  };

  const playSfx = (type: "ok" | "err") => {
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return;
      if (!sfxCtxRef.current) {
        sfxCtxRef.current = new AudioCtor();
      }
      const ctx = sfxCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === "ok" ? "triangle" : "sine";
      if (type === "ok") {
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
      } else {
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.18);
      }
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // ignore audio context restrictions
    }
  };

  useEffect(() => {
    if (!audioRef.current) {
      const audio = new Audio(KOMUZ_AUDIO_URL);
      audio.loop = true;
      audio.volume = 0.5;
      audioRef.current = audio;
    }

    const audio = audioRef.current;
    if (musicOn) {
      void audio.play().catch(() => {
        const unlockKomuz = () => {
          if (audioRef.current && musicOn) {
            void audioRef.current.play().catch(() => {});
          }
          window.removeEventListener("pointerdown", unlockKomuz);
          window.removeEventListener("keydown", unlockKomuz);
        };
        window.addEventListener("pointerdown", unlockKomuz, { once: true });
        window.addEventListener("keydown", unlockKomuz, { once: true });
      });
    } else {
      audio.pause();
    }

    return () => {
      audio.pause();
    };
  }, [musicOn]);

  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const skyDay = new THREE.Color("#bae6fd");
    const skyDusk = new THREE.Color("#fdba74");
    scene.background = skyDay.clone();
    scene.fog = new THREE.FogExp2("#bae6fd", 0.018);

    const camera = new THREE.PerspectiveCamera(
      56,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      150
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight("#ffffff", "#15803d", 0.9);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight("#fffbeb", 1.35);
    dirLight.position.set(10, 14, 9);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const hearthLight = new THREE.PointLight("#fb923c", 0, 7);
    hearthLight.position.set(0, 1.15, 0);
    scene.add(hearthLight);

    const meadowMat = new THREE.MeshStandardMaterial({ color: "#22c55e", roughness: 0.9 });
    const meadow = new THREE.Mesh(new THREE.CircleGeometry(48, 64), meadowMat);
    meadow.rotation.x = -Math.PI / 2;
    meadow.receiveShadow = true;
    scene.add(meadow);

    const tuftGeo = new THREE.ConeGeometry(0.14, 0.42, 5);
    const tuftMat = new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.8 });
    const flowerGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const flowerMat = new THREE.MeshStandardMaterial({ color: "#fef08a" });

    for (let i = 0; i < 95; i++) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const radius = 4.6 + (i % 19) * 1.1;
      const tuft = new THREE.Mesh(tuftGeo, tuftMat);
      tuft.position.set(Math.cos(angle) * radius, 0.2, Math.sin(angle) * radius);
      scene.add(tuft);

      if (i % 4 === 0) {
        const fl = new THREE.Mesh(flowerGeo, flowerMat);
        fl.position.set(Math.cos(angle) * radius + 0.18, 0.1, Math.sin(angle) * radius + 0.12);
        scene.add(fl);
      }
    }

    const mountainMat = new THREE.MeshStandardMaterial({
      color: "#60a5fa",
      roughness: 0.95,
      flatShading: true,
    });
    const peakPositions = [
      [-22, 0, -28, 12, 9],
      [-6, 0, -32, 15, 11.5],
      [11, 0, -29, 13, 9.5],
      [25, 0, -25, 11, 8],
    ];
    peakPositions.forEach(([px, py, pz, r, h]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountainMat);
      cone.position.set(px, py + h / 2 - 0.5, pz);
      scene.add(cone);
    });

    const yurtGroup = new THREE.Group();
    scene.add(yurtGroup);

    const frameWoodMat = new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.58 });
    const uukWoodMat = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.52 });
    const darkFrameMat = new THREE.MeshStandardMaterial({ color: "#7f1d1d", roughness: 0.65 });
    const feltWallMat = new THREE.MeshStandardMaterial({
      color: "#fef3c7",
      roughness: 0.88,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    const feltDomeMat = new THREE.MeshStandardMaterial({
      color: "#fffbeb",
      roughness: 0.85,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    const chiiMat = new THREE.MeshStandardMaterial({
      color: "#fde68a",
      roughness: 0.85,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    const ornamentMat = new THREE.MeshStandardMaterial({
      color: "#991b1b",
      roughness: 0.6,
      transparent: true,
      opacity: 1,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.4 });
    const shirdakMat = new THREE.MeshStandardMaterial({ color: "#be123c", roughness: 0.85 });

    const coverMaterials = [feltWallMat, feltDomeMat, chiiMat, ornamentMat];

    const wallRadius = 3.0;
    const wallHeight = 1.65;
    const domeHeight = 1.52;
    const crownY = wallHeight + domeHeight;
    const tundukRadius = 0.68;

    const interiorDecorGroup = new THREE.Group();
    const shirdakDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(wallRadius - 0.25, wallRadius - 0.25, 0.03, 40),
      shirdakMat
    );
    shirdakDisc.position.set(0, 0.015, 0);
    const shirdakInner = new THREE.Mesh(
      new THREE.CylinderGeometry(wallRadius - 0.85, wallRadius - 0.85, 0.035, 40),
      feltWallMat
    );
    shirdakInner.position.set(0, 0.018, 0);
    interiorDecorGroup.add(shirdakDisc, shirdakInner);
    yurtGroup.add(interiorDecorGroup);

    const keregeSegmentGroups: THREE.Group[] = [];
    const doorHalfAngle = 0.22;
    const startAngle = Math.PI / 2 + doorHalfAngle;
    const totalArc = Math.PI * 2 - doorHalfAngle * 2;
    const segmentSpan = totalArc / 6;

    for (let s = 0; s < 6; s++) {
      const segGroup = new THREE.Group();
      const segStart = startAngle + s * segmentSpan;
      const segEnd = segStart + segmentSpan;
      const slatsInSeg = 6;

      for (let k = 0; k < slatsInSeg; k++) {
        const localA = segStart + ((k + 0.5) / slatsInSeg) * segmentSpan;
        const x = Math.cos(localA) * (wallRadius - 0.03);
        const z = Math.sin(localA) * (wallRadius - 0.03);

        const slatA = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, wallHeight, 8),
          frameWoodMat
        );
        slatA.position.set(x, wallHeight / 2, z);
        slatA.rotation.y = -localA + Math.PI / 2;
        slatA.rotation.z = 0.34;
        slatA.castShadow = true;

        const slatB = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, wallHeight, 8),
          frameWoodMat
        );
        slatB.position.set(x, wallHeight / 2, z);
        slatB.rotation.y = -localA + Math.PI / 2;
        slatB.rotation.z = -0.34;
        slatB.castShadow = true;

        segGroup.add(slatA, slatB);
      }

      for (const edgeAngle of [segStart, segEnd]) {
        const ex = Math.cos(edgeAngle) * (wallRadius - 0.03);
        const ez = Math.sin(edgeAngle) * (wallRadius - 0.03);
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, wallHeight, 8),
          darkFrameMat
        );
        post.position.set(ex, wallHeight / 2, ez);
        segGroup.add(post);
      }

      const arcPoints: THREE.Vector3[] = [];
      const arcSteps = 10;
      for (let p = 0; p <= arcSteps; p++) {
        const a = segStart + (p / arcSteps) * segmentSpan;
        arcPoints.push(
          new THREE.Vector3(Math.cos(a) * (wallRadius - 0.03), wallHeight, Math.sin(a) * (wallRadius - 0.03))
        );
      }
      const railCurve = new THREE.CatmullRomCurve3(arcPoints);
      const topRail = new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 12, 0.024, 8, false),
        darkFrameMat
      );
      segGroup.add(topRail);

      keregeSegmentGroups.push(segGroup);
      yurtGroup.add(segGroup);
    }

    const bosogoGroup = new THREE.Group();
    const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.56, 0.24), darkFrameMat);
    frameLeft.position.set(-0.52, 0.78, wallRadius);
    frameLeft.castShadow = true;

    const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.56, 0.24), darkFrameMat);
    frameRight.position.set(0.52, 0.78, wallRadius);
    frameRight.castShadow = true;

    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 0.24), darkFrameMat);
    frameTop.position.set(0, 1.58, wallRadius);
    frameTop.castShadow = true;

    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.45, 0.1), frameWoodMat);
    doorLeaf.position.set(0, 0.745, wallRadius);
    doorLeaf.castShadow = true;

    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), goldMat);
    handle.position.set(0.3, 0.745, wallRadius + 0.07);

    bosogoGroup.add(frameLeft, frameRight, frameTop, doorLeaf, handle);
    yurtGroup.add(bosogoGroup);

    const bakanGroup = new THREE.Group();
    const bakanMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.032, 2.75, 10),
      frameWoodMat
    );
    bakanMesh.position.set(0.18, 1.55, 0.14);
    bakanMesh.rotation.z = -0.07;
    bakanMesh.rotation.x = 0.05;
    bakanGroup.add(bakanMesh);
    yurtGroup.add(bakanGroup);

    const tundukGroup = new THREE.Group();
    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(tundukRadius, 0.065, 14, 36),
      darkFrameMat
    );
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.set(0, crownY + 0.08, 0);
    ringMesh.castShadow = true;

    const bar1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, tundukRadius * 2, 8),
      frameWoodMat
    );
    bar1.rotation.z = Math.PI / 2;
    bar1.position.set(0, crownY + 0.08, 0);

    const bar2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, tundukRadius * 2, 8),
      frameWoodMat
    );
    bar2.rotation.x = Math.PI / 2;
    bar2.position.set(0, crownY + 0.08, 0);

    tundukGroup.add(ringMesh, bar1, bar2);
    yurtGroup.add(tundukGroup);

    const uukGroup = new THREE.Group();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * (wallRadius - 0.05), wallHeight - 0.02, Math.sin(a) * (wallRadius - 0.05)),
        new THREE.Vector3(
          Math.cos(a) * (wallRadius * 0.56),
          wallHeight + domeHeight * 0.64,
          Math.sin(a) * (wallRadius * 0.56)
        ),
        new THREE.Vector3(
          Math.cos(a) * (tundukRadius - 0.04),
          crownY + 0.04,
          Math.sin(a) * (tundukRadius - 0.04)
        ),
      ]);
      const uukMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 8, false), uukWoodMat);
      uukGroup.add(uukMesh);
    }
    yurtGroup.add(uukGroup);

    const chiiGroup = new THREE.Group();
    const chiiMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        wallRadius + 0.01,
        wallRadius + 0.01,
        wallHeight - 0.04,
        48,
        1,
        true,
        startAngle - Math.PI / 2,
        totalArc
      ),
      chiiMat
    );
    chiiMesh.position.set(0, wallHeight / 2, 0);
    chiiGroup.add(chiiMesh);
    yurtGroup.add(chiiGroup);

    const tuurdukGroup = new THREE.Group();
    const tuurdukMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        wallRadius + 0.07,
        wallRadius + 0.07,
        wallHeight,
        48,
        1,
        true,
        startAngle - Math.PI / 2,
        totalArc
      ),
      feltWallMat
    );
    tuurdukMesh.position.set(0, wallHeight / 2, 0);
    tuurdukMesh.castShadow = true;

    const hemBand = new THREE.Mesh(
      new THREE.CylinderGeometry(
        wallRadius + 0.08,
        wallRadius + 0.08,
        0.16,
        48,
        1,
        true,
        startAngle - Math.PI / 2,
        totalArc
      ),
      ornamentMat
    );
    hemBand.position.set(0, 0.08, 0);

    tuurdukGroup.add(tuurdukMesh, hemBand);
    yurtGroup.add(tuurdukGroup);

    const uzukGroup = new THREE.Group();
    const uzukMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(tundukRadius + 0.05, wallRadius + 0.12, domeHeight + 0.06, 48, 1, true),
      feltDomeMat
    );
    uzukMesh.position.set(0, wallHeight + (domeHeight + 0.06) / 2, 0);
    uzukMesh.castShadow = true;

    const domeTrim = new THREE.Mesh(
      new THREE.TorusGeometry(wallRadius + 0.11, 0.03, 10, 48),
      ornamentMat
    );
    domeTrim.rotation.x = Math.PI / 2;
    domeTrim.position.set(0, wallHeight + 0.02, 0);

    uzukGroup.add(uzukMesh, domeTrim);
    yurtGroup.add(uzukGroup);

    const jabykArkanGroup = new THREE.Group();
    const jabykDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(tundukRadius + 0.12, tundukRadius + 0.14, 0.06, 36),
      feltWallMat
    );
    jabykDisc.position.set(0, crownY + 0.11, 0);
    jabykDisc.castShadow = true;

    const ropeTop = new THREE.Mesh(
      new THREE.TorusGeometry(wallRadius + 0.14, 0.032, 10, 48, totalArc),
      darkFrameMat
    );
    ropeTop.rotation.x = Math.PI / 2;
    ropeTop.rotation.z = startAngle;
    ropeTop.position.set(0, wallHeight + 0.06, 0);
    ropeTop.castShadow = true;

    const beldemchi = new THREE.Mesh(
      new THREE.TorusGeometry(wallRadius + 0.12, 0.048, 10, 48, totalArc),
      ornamentMat
    );
    beldemchi.rotation.x = Math.PI / 2;
    beldemchi.rotation.z = startAngle;
    beldemchi.position.set(0, wallHeight * 0.56, 0);
    beldemchi.castShadow = true;

    const outerRope = new THREE.Mesh(
      new THREE.TorusGeometry(wallRadius + 0.13, 0.024, 10, 48, totalArc),
      frameWoodMat
    );
    outerRope.rotation.x = Math.PI / 2;
    outerRope.rotation.z = startAngle;
    outerRope.position.set(0, wallHeight * 0.25, 0);

    jabykArkanGroup.add(jabykDisc, ropeTop, beldemchi, outerRope);
    yurtGroup.add(jabykArkanGroup);

    const partGroups: Record<string, THREE.Group> = {
      bosogo: bosogoGroup,
      kerege_1: keregeSegmentGroups[0],
      kerege_2: keregeSegmentGroups[1],
      kerege_3: keregeSegmentGroups[2],
      kerege_4: keregeSegmentGroups[3],
      kerege_5: keregeSegmentGroups[4],
      kerege_6: keregeSegmentGroups[5],
      bakan: bakanGroup,
      tunduk: tundukGroup,
      uuk: uukGroup,
      chii: chiiGroup,
      tuurduk: tuurdukGroup,
      uzuk: uzukGroup,
      tunduk_jabyk: jabykArkanGroup,
    };

    const partMeta: Record<string, BozUyPart> = Object.fromEntries(
      BOZ_UY_PARTS.map((p) => [p.id, p])
    );

    const activePointers = new Map<number, { x: number; y: number }>();
    let prevPinchDist: number | null = null;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const getPinchDistance = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return null;
      const dx = pts[0].x - pts[1].x;
      const dy = pts[0].y - pts[1].y;
      return Math.hypot(dx, dy);
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        isDragging = false;
        prevPinchDist = getPinchDistance();
      } else if (activePointers.size === 1) {
        isDragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (activePointers.size >= 2) {
        const dist = getPinchDistance();
        if (dist !== null && prevPinchDist !== null) {
          const delta = prevPinchDist - dist;
          distanceRef.current = Math.max(2.2, Math.min(20, distanceRef.current + delta * 0.025));
        }
        prevPinchDist = dist;
        return;
      }

      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      yawRef.current -= dx * 0.008;
      pitchRef.current = Math.max(0.05, Math.min(1.15, pitchRef.current + dy * 0.006));
      setYawDeg(Math.round((yawRef.current * 180) / Math.PI) % 360);
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        prevPinchDist = null;
      }
      if (activePointers.size === 0) {
        isDragging = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      distanceRef.current = Math.max(2.2, Math.min(20, distanceRef.current + e.deltaY * 0.006));
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    let frameId = 0;
    const animate = () => {
      frameId = window.requestAnimationFrame(animate);

      const isDusk = timeOfDayRef.current === "dusk";
      const targetSky = isDusk ? skyDusk : skyDay;
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetSky, 0.08);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(targetSky, 0.08);
      }
      dirLight.intensity += ((isDusk ? 0.65 : 1.35) - dirLight.intensity) * 0.08;
      hemiLight.intensity += ((isDusk ? 0.55 : 0.9) - hemiLight.intensity) * 0.08;
      hearthLight.intensity += ((isDusk ? 2.4 : 0) - hearthLight.intensity) * 0.08;
      mountainMat.color.lerp(new THREE.Color(isDusk ? "#818cf8" : "#60a5fa"), 0.08);
      meadowMat.color.lerp(new THREE.Color(isDusk ? "#16a34a" : "#22c55e"), 0.08);

      const isInside = viewModeRef.current === "inside";
      const isXray = xrayRef.current;

      uzukMesh.visible = !isInside;
      interiorDecorGroup.visible = Boolean(placedIdsRef.current.includes("tunduk_jabyk")) || isInside;
      uukGroup.visible =
        Boolean(placedIdsRef.current.includes("uuk")) &&
        (isInside || isXray || !placedIdsRef.current.includes("uzuk"));
      bakanGroup.visible =
        Boolean(placedIdsRef.current.includes("bakan")) &&
        (isInside || isXray || !placedIdsRef.current.includes("uzuk"));

      const targetOpacity = isXray ? 0.25 : 1;
      coverMaterials.forEach((mat) => {
        mat.opacity += (targetOpacity - mat.opacity) * 0.14;
      });

      const placedSet = new Set(placedIdsRef.current);

      Object.entries(partGroups).forEach(([id, grp]) => {
        const isActive = placedSet.has(id);
        const currentP = animProgressRef.current[id] ?? 0;
        const targetP = isActive ? 1 : 0;
        const nextP = currentP + (targetP - currentP) * 0.09;
        animProgressRef.current[id] = nextP;

        if (id !== "uuk" && id !== "bakan") {
          grp.visible = nextP > 0.01;
        }

        const [fx, fy, fz] = partMeta[id]?.flyOffset ?? [0, 3, 0];
        const inv = 1 - nextP;

        if (id === "tunduk") {
          const liftY = -1.25 * inv;
          grp.position.set(fx * inv * 0.2, liftY, fz * inv * 0.2);
        } else {
          grp.position.set(fx * inv, fy * inv, fz * inv);
        }

        const s = 0.72 + 0.28 * nextP;
        grp.scale.set(s, s, s);
      });

      if (isInside) {
        const lookYaw = yawRef.current;
        camera.position.set(Math.sin(lookYaw) * 0.15, 0.85, Math.cos(lookYaw) * 0.15);
        camera.lookAt(Math.sin(lookYaw + 0.3) * 1.9, 2.35, -Math.cos(lookYaw + 0.3) * 1.9);
      } else {
        const r = distanceRef.current;
        const pitch = pitchRef.current;
        const yaw = yawRef.current;

        camera.position.set(
          r * Math.sin(yaw) * Math.cos(pitch),
          r * Math.sin(pitch) + 1.2,
          r * Math.cos(yaw) * Math.cos(pitch)
        );
        camera.lookAt(0, 1.45, 0);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  const nextPart = BOZ_UY_PARTS[placedIds.length] || null;

  const resetBoardForNextRound = () => {
    if (summaryTimerRef.current !== null) {
      window.clearTimeout(summaryTimerRef.current);
      summaryTimerRef.current = null;
    }
    Object.keys(animProgressRef.current).forEach((k) => {
      animProgressRef.current[k] = 0;
    });
    setPlacedIds([]);
    setPendingPart(null);
    setActiveQuestion(null);
    setKeregeQuestionAsked(false);
    setQuestionSide("right");
    setQuizPos(null);
    setShowSummary(false);
    setMiniQuizAnswers([null, null]);
    setViewMode("outside");
    setXrayCover(false);
    setScore(0);
    setMistakes(0);
    setElapsedSec(0);
    setMessage(null);
    setLastFact(null);
    setLastMotif(null);
    setDisplayParts(shuffleParts(BOZ_UY_PARTS));
    setQuestionIndexMap(pickRandomQuestionIndices(BOZ_UY_PARTS));
    yawRef.current = 0.35;
    pitchRef.current = 0.28;
    distanceRef.current = 11.5;
    setYawDeg(20);
  };

  const handleReset = () => {
    setRaceResults([null, null]);
    setActivePlayerIndex(0);
    resetBoardForNextRound();
  };

  const handleStartFromIntro = () => {
    setRaceResults([null, null]);
    setActivePlayerIndex(0);
    setSpokenPhrase(null);
    setLastAudioUrl(null);
    resetBoardForNextRound();
    setShowIntro(false);
    if (musicOn && audioRef.current) {
      void audioRef.current.play().catch(() => {});
    }
    speakKy(
      playerCount === 2
        ? `${player1Name.trim() || "1-окуучу"} жарышты баштады.`
        : "Боз үй оюну башталды."
    );
  };

  const handleStartSecondPlayer = () => {
    setActivePlayerIndex(1);
    resetBoardForNextRound();
    const p2 = player2Name.trim() || (lang === "ky" ? "2-окуучу" : "2-й ученик");
    speakKy(`Эми ${p2} жарышка чыкты!`);
    setMessage(
      lang === "ky"
        ? `Эми ${p2} боз үйдү чогултат!`
        : `Теперь собирает ${p2}!`
    );
  };

  const completePartPlacement = (part: BozUyPart) => {
    speakKy(part.spokenPlacedKy, part.audioKy);
    playSfx("ok");
    animProgressRef.current[part.id] = 0.02;
    const updated = [...placedIds, part.id];
    const nextScore = score + 100;
    setPlacedIds(updated);
    setScore(nextScore);
    setLastFact(lang === "ky" ? part.factKy : part.factRu);
    setLastMotif(lang === "ky" ? part.motifKy : part.motifRu);

    if (updated.length === BOZ_UY_PARTS.length) {
      const currentResult: PlayerResult = {
        name: currentPlayerLabel,
        score: nextScore,
        mistakes,
        elapsedSec,
      };

      if (playerCount === 2 && activePlayerIndex === 0) {
        setRaceResults([currentResult, null]);
        setMessage(
          lang === "ky"
            ? `${currentResult.name} бүттү! Эми 2-окуучунун кезеги.`
            : `${currentResult.name} завершил! Очередь 2-го участника.`
        );
        if (summaryTimerRef.current !== null) {
          window.clearTimeout(summaryTimerRef.current);
        }
        summaryTimerRef.current = window.setTimeout(() => {
          setShowSummary(true);
        }, 1800);
      } else if (playerCount === 2 && activePlayerIndex === 1) {
        setRaceResults((prev) => [prev[0], currentResult]);
        setMessage(
          lang === "ky"
            ? "Экөө тең бүтүрдү! Жарыштын жыйынтыгы чыгат."
            : "Оба участника завершили! Открываются итоги гонки."
        );
        if (summaryTimerRef.current !== null) {
          window.clearTimeout(summaryTimerRef.current);
        }
        summaryTimerRef.current = window.setTimeout(() => {
          setShowSummary(true);
        }, 2000);
      } else {
        setMessage(
          lang === "ky"
            ? "Куттуктайбыз! 3D Боз үй толук тигилди! 5 секунддан кийин жыйынтык чыгат."
            : "Поздравляем! 3D-юрта собрана полностью! Итог откроется через 5 секунд."
        );
        if (summaryTimerRef.current !== null) {
          window.clearTimeout(summaryTimerRef.current);
        }
        summaryTimerRef.current = window.setTimeout(() => {
          setShowSummary(true);
        }, 5000);
      }
    } else if (part.id === "tunduk") {
      setMessage(
        lang === "ky"
          ? "Түндүк көтөрүлүп, керегенин ортосуна туураланды (+100)!"
          : "Түндүк поднят и выровнен по центру (+100)!"
      );
    } else {
      setMessage(
        lang === "ky"
          ? `«${part.spokenPlacedKy}» (+100).`
          : `«${part.nameRu}» установлен на 3D-сцене (+100).`
      );
    }
  };

  const handleSelectPart = (part: BozUyPart) => {
    if (placedIds.includes(part.id) || !nextPart || pendingPart) return;

    if (part.id === nextPart.id) {
      const isKeregePart = part.id.startsWith("kerege_");
      const shouldAskQuestion = !isKeregePart || !keregeQuestionAsked;

      if (shouldAskQuestion) {
        const pool = lang === "ky" ? part.questionsKy : part.questionsRu;
        const qIdx = questionIndexMap[part.id] ?? 0;
        const rawQ = pool[qIdx % Math.max(1, pool.length)];
        if (rawQ) {
          if (isKeregePart) {
            setKeregeQuestionAsked(true);
          }
          setQuizPos(null);
          setQuestionSide((prev) => (prev === "right" ? "left" : "right"));
          setPendingPart(part);
          setActiveQuestion(shuffleQuestionOptions(rawQ));
          return;
        }
      }

      completePartPlacement(part);
    } else {
      playSfx("err");
      setMistakes((prev) => prev + 1);
      setScore((prev) => Math.max(0, prev - 20));
      speakKy(`Башка бөлүк тандалды. ${nextPart.hintKy}`);
      setMessage(
        lang === "ky"
          ? `Башка бөлүк тандалды. ${nextPart.hintKy}`
          : `Выбрана другая деталь. ${nextPart.hintRu}`
      );
    }
  };

  const handleAnswerQuestion = (optionIndex: number) => {
    if (!pendingPart || !activeQuestion) return;

    if (optionIndex === activeQuestion.correctIndex) {
      setScore((prev) => prev + 50);
      const target = pendingPart;
      setPendingPart(null);
      setActiveQuestion(null);
      completePartPlacement(target);
      setMessage(
        lang === "ky"
          ? `Туура жооп (+50)! ${target.spokenPlacedKy}.`
          : `Верный ответ (+50)! «${target.nameRu}» установлен.`
      );
    } else {
      playSfx("err");
      setMistakes((prev) => prev + 1);
      setScore((prev) => Math.max(0, prev - 20));
      speakKy("Туура эмес, дагы бир жолу ойлонуп көрүңүз.");
      setMessage(
        lang === "ky"
          ? "Туура эмес, дагы бир жолу ойлонуп көрүңүз."
          : "Неверно, попробуйте ещё раз."
      );
    }
  };

  const handleHint = () => {
    if (!nextPart || isCompleted) return;
    speakKy(nextPart.hintKy);
    setScore((prev) => Math.max(0, prev - 10));
    setMessage(
      lang === "ky"
        ? `Кеңеш (-10): ${nextPart.hintKy}`
        : `Подсказка (-10): ${nextPart.hintRu}`
    );
  };

  const rotateBy = (deltaDeg: number) => {
    yawRef.current += (deltaDeg * Math.PI) / 180;
    setYawDeg(Math.round((yawRef.current * 180) / Math.PI) % 360);
  };

  const starsCount = useMemo(() => {
    if (mistakes === 0) return 3;
    if (mistakes <= 2) return 2;
    return 1;
  }, [mistakes]);

  const playerTitle = useMemo(() => {
    if (mistakes === 0) {
      return lang === "ky" ? "🏆 Уста чебер" : "🏆 Мастер-строитель";
    }
    if (mistakes <= 2) {
      return lang === "ky" ? "🥈 Чебер өнөктөш" : "🥈 Умелый сборщик";
    }
    return lang === "ky" ? "🥉 Талыкпас үйрөнүүчү" : "🥉 Старательный ученик";
  }, [mistakes, lang]);

  const raceWinnerText = useMemo(() => {
    const [r1, r2] = raceResults;
    if (!r1 || !r2) return null;
    if (r1.score !== r2.score) {
      const win = r1.score > r2.score ? r1 : r2;
      return lang === "ky"
        ? `🥇 Жеңүүчү: ${win.name} (${win.score} упай)`
        : `🥇 Победитель: ${win.name} (${win.score} очков)`;
    }
    if (r1.elapsedSec !== r2.elapsedSec) {
      const win = r1.elapsedSec < r2.elapsedSec ? r1 : r2;
      return lang === "ky"
        ? `🥇 Жеңүүчү: ${win.name} (тезирээк убакыт: ${formatTime(win.elapsedSec)})`
        : `🥇 Победитель: ${win.name} (быстрее: ${formatTime(win.elapsedSec)})`;
    }
    return lang === "ky" ? "🤝 Тең чыгуу!" : "🤝 Ничья!";
  }, [raceResults, lang]);

  const postQuizQuestions = useMemo(
    () =>
      lang === "ky"
        ? [
            {
              q: "Түндүктү өйдө көтөрүүгө колдонулган жыгач эмне деп аталат?",
              options: ["Бакан", "Чий", "Үзүк"],
              correct: 0,
            },
            {
              q: "Керегенин сыртынан шамал-чаңдан коргоо үчүн эмне тартылат?",
              options: ["Боо", "Чий", "Түндүк"],
              correct: 1,
            },
          ]
        : [
            {
              q: "Как называется шест для подъёма түндүка?",
              options: ["Бакан", "Чий", "Үзүк"],
              correct: 0,
            },
            {
              q: "Что оборачивают снаружи кереге для защиты от ветра и пыли?",
              options: ["Боо", "Чий", "Түндүк"],
              correct: 1,
            },
          ],
    [lang]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-sky-200 text-slate-900">
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />

      {showIntro && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-amber-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-extrabold">
                {lang === "ky" ? "🏕️ Кыргыз боз үйүн тигүү" : "🏕️ Сборка кыргызской юрты"}
              </span>
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === "ky" ? "ru" : "ky"))}
                className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-xs font-extrabold hover:bg-blue-100 transition cursor-pointer"
              >
                {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
              </button>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-blue-950">
                {lang === "ky"
                  ? "3D Боз үйгө кош келиңиз!"
                  : "Добро пожаловать в 3D-юрту!"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {lang === "ky"
                  ? "Боз үйдүн 14 бөлүгүн туура иретте таап орнотуңуз. Оюнчулардын санын тандап, чеберчиликти сынап көрүңүз."
                  : "Найдите и установите 14 деталей юрты в правильном порядке. Выберите количество игроков и начните игру."}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-800">
                {lang === "ky" ? "Оюнчуну тандаңыз:" : "Выберите режим игроков:"}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPlayerCount(1)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    playerCount === 1
                      ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 text-emerald-950"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <div className="text-sm font-extrabold">
                    {lang === "ky" ? "👤 1-окуучу" : "👤 1 ученик"}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {lang === "ky" ? "Өз алдынча машыгуу" : "Самостоятельная игра"}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPlayerCount(2)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    playerCount === 2
                      ? "bg-amber-50 border-amber-500 ring-2 ring-amber-200 text-amber-950"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <div className="text-sm font-extrabold">
                    {lang === "ky" ? "👥 2-окуучу (Жарыш)" : "👥 2 ученика (Гонка)"}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {lang === "ky" ? "Кезек менен жарышуу" : "Соревнование по очереди"}
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === "ky" ? "1-окуучунун аты" : "Имя 1-го ученика"}
                </label>
                <input
                  type="text"
                  value={player1Name}
                  onChange={(e) => setPlayer1Name(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-400"
                />
              </div>
              {playerCount === 2 && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {lang === "ky" ? "2-окуучунун аты" : "Имя 2-го ученика"}
                  </label>
                  <input
                    type="text"
                    value={player2Name}
                    onChange={(e) => setPlayer2Name(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-400"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleGoBackOneStep}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                ← Артка
              </button>
              <button
                type="button"
                onClick={handleStartFromIntro}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold transition cursor-pointer"
              >
                {lang === "ky" ? "Оюнду баштоо →" : "Начать игру →"}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="relative z-10 max-w-7xl mx-auto px-3 sm:px-5 pt-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto flex items-center gap-1.5 bg-white/90 backdrop-blur-xs border border-slate-200/90 rounded-xl px-2 py-1 shadow-xs"
        >
          <button
            type="button"
            onClick={() => setShowIntro(true)}
            className="px-2.5 py-1 rounded-lg text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 transition cursor-pointer"
          >
            {playerCount === 2
              ? lang === "ky"
                ? `👥 Жарыш: ${currentPlayerLabel}`
                : `👥 Гонка: ${currentPlayerLabel}`
              : lang === "ky"
              ? `👤 ${currentPlayerLabel}`
              : `👤 ${currentPlayerLabel}`}
          </button>
          <button
            type="button"
            onClick={handleGoBackOneStep}
            className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            ← Артка
          </button>
          <Link
            href="/"
            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            {lang === "ky" ? "Башкы бет" : "Главная"}
          </Link>
        </div>

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto bg-white/90 backdrop-blur-xs border border-emerald-200/90 rounded-xl px-3.5 py-1.5 shadow-xs flex items-center gap-3"
        >
          <span className="text-xs sm:text-sm font-extrabold text-blue-950">
            {lang === "ky" ? "🏕️ 3D Боз үй" : "🏕️ 3D Юрта"}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
            {placedIds.length} / {BOZ_UY_PARTS.length}
          </span>
          <span className="text-xs font-extrabold text-amber-800">
            ⏱️ {formatTime(elapsedSec)}
          </span>
          <span className="text-xs font-extrabold text-blue-900">
            {lang === "ky" ? "Упай:" : "Очки:"} {score}
          </span>
          <span className="text-xs font-extrabold text-rose-600">
            {lang === "ky" ? "Ката:" : "Ошибки:"} {mistakes}
          </span>
        </div>

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto flex items-center gap-1.5 bg-white/90 backdrop-blur-xs border border-slate-200/90 rounded-xl px-2 py-1 shadow-xs"
        >
          <button
            type="button"
            onClick={() =>
              setTimeOfDay((t) => (t === "day" ? "dusk" : "day"))
            }
            className="px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-950 text-xs font-extrabold hover:bg-amber-100 transition cursor-pointer"
          >
            {timeOfDay === "day"
              ? lang === "ky"
                ? "☀️ Күндүз"
                : "☀️ День"
              : lang === "ky"
              ? "🌅 Күүгүм"
              : "🌅 Закат"}
          </button>
          <button
            type="button"
            onClick={() => {
              const nextVoice = !voiceOn;
              setVoiceOn(nextVoice);
              if (nextVoice) {
                speakKy(spokenPhrase || (nextPart ? nextPart.hintKy : "Боз үй оюну"), lastAudioUrl);
              }
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              voiceOn
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {voiceOn
              ? isSpeaking
                ? "🗣️ Сүйлөп жатат..."
                : lang === "ky"
                ? "🗣️ Сүйлөө: Күйүк"
                : "🗣️ Речь: Вкл"
              : lang === "ky"
              ? "🗣️ Сүйлөө: Өчүк"
              : "🗣️ Речь: Выкл"}
          </button>
          <button
            type="button"
            onClick={() =>
              speakKy(spokenPhrase || (nextPart ? nextPart.hintKy : "Боз үй тигилди"), lastAudioUrl)
            }
            className="px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-xs font-extrabold hover:bg-blue-100 transition cursor-pointer"
            title="Кыргызча кайра айтуу"
          >
            🔊
          </button>
          <button
            type="button"
            onClick={() => setMusicOn((m) => !m)}
            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              musicOn
                ? "bg-amber-500 text-white"
                : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
            }`}
          >
            {musicOn
              ? lang === "ky"
                ? "♪ Комуз: Күйүп"
                : "♪ Комуз: Вкл"
              : lang === "ky"
              ? "♪ Комуз: Өчүк"
              : "♪ Комуз: Выкл"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            {lang === "ky" ? "Кайра" : "Заново"}
          </button>
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "ky" ? "ru" : "ky"))}
            className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-xs font-extrabold hover:bg-blue-100 transition cursor-pointer"
          >
            {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
          </button>
        </div>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-5 mt-2 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto flex flex-wrap items-center gap-1 bg-white/90 backdrop-blur-xs border border-slate-200/90 rounded-xl px-2.5 py-1 shadow-xs"
        >
          <button
            type="button"
            onClick={() => rotateBy(-25)}
            className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-bold hover:bg-slate-100 cursor-pointer"
          >
            ↶ {lang === "ky" ? "Сол" : "Лево"}
          </button>
          <button
            type="button"
            onClick={() => rotateBy(25)}
            className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-bold hover:bg-slate-100 cursor-pointer"
          >
            {lang === "ky" ? "Оң" : "Право"} ↷
          </button>
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === "outside" ? "inside" : "outside"))}
            className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
              viewMode === "inside"
                ? "bg-emerald-600 text-white"
                : "border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
            }`}
          >
            {viewMode === "inside"
              ? lang === "ky"
                ? "Сыртына чыгуу"
                : "Наружу"
              : lang === "ky"
              ? "Ичине кирүү"
              : "Внутрь"}
          </button>
          <button
            type="button"
            onClick={() => setXrayCover((x) => !x)}
            className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
              xrayCover
                ? "bg-amber-600 text-white"
                : "border border-amber-200 bg-amber-50 text-amber-950 hover:bg-amber-100"
            }`}
          >
            {xrayCover
              ? lang === "ky"
                ? "Кийиз: Толук"
                : "Войлок: Плотно"
              : lang === "ky"
              ? "Уукту көрүү"
              : "Показать ууки"}
          </button>
          <button
            type="button"
            onClick={handleHint}
            disabled={isCompleted || Boolean(pendingPart)}
            className="px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 text-amber-950 text-xs font-bold hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
          >
            💡 {lang === "ky" ? "Кеңеш" : "Подсказка"}
          </button>
          <button
            type="button"
            onClick={() => setShowGlossary(true)}
            className="px-2.5 py-1 rounded-md border border-blue-200 bg-blue-50 text-blue-950 text-xs font-bold hover:bg-blue-100 cursor-pointer"
          >
            📖 {lang === "ky" ? "Сөздүк" : "Словарь"}
          </button>
          <span className="text-[11px] text-slate-500 ml-1 hidden md:inline">{yawDeg}°</span>
        </div>

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto bg-white/92 backdrop-blur-xs border border-amber-200/90 rounded-xl px-3.5 py-1.5 text-xs text-slate-800 shadow-xs max-w-2xl truncate flex items-center gap-2"
        >
          {spokenPhrase && (
            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 font-bold shrink-0">
              🗣️ «{spokenPhrase}»
            </span>
          )}
          <span className="truncate">
            {message ? (
              <span className="font-bold text-blue-950">{message}</span>
            ) : lastFact ? (
              <span>
                <strong className="font-extrabold text-amber-900">
                  {lang === "ky" ? "Билчү белең?: " : "Факт: "}
                </strong>
                {lastFact}
                {lastMotif ? ` — ${lastMotif}` : ""}
              </span>
            ) : (
              <span className="font-semibold text-slate-700">
                {lang === "ky"
                  ? "Кезектеги бөлүктү таап басыңыз."
                  : "Найдите и выберите следующую деталь."}
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Суроо терезеси: бир суроо оң жакта, кийинкиси сол жакта чыгат; каалаган жерге сүйрөп койсо болот */}
      {pendingPart && activeQuestion && (
        <div
          ref={quizBoxRef}
          onPointerDown={(e) => e.stopPropagation()}
          style={
            quizPos
              ? { left: `${quizPos.x}px`, top: `${quizPos.y}px`, right: "auto" }
              : undefined
          }
          className={`fixed z-30 w-[calc(100vw-1.5rem)] sm:w-96 pointer-events-auto ${
            quizPos
              ? ""
              : questionSide === "right"
              ? "top-36 right-3 sm:right-5"
              : "top-36 left-3 sm:left-5"
          }`}
        >
          <div className="bg-white/95 backdrop-blur-sm border-2 border-amber-300 rounded-2xl p-4 shadow-2xl space-y-3">
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                const rect = quizBoxRef.current?.getBoundingClientRect();
                if (!rect) return;
                dragQuizOffsetRef.current = {
                  dx: e.clientX - rect.left,
                  dy: e.clientY - rect.top,
                };
              }}
              className="flex items-center justify-between gap-2 cursor-move select-none pb-1 border-b border-amber-100"
              title={lang === "ky" ? "Жылдыруу үчүн сүйрөңүз" : "Перетащите, чтобы переместить"}
            >
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                ⋮⋮ {lang === "ky" ? "Билим суроосу" : "Вопрос по теме"} •{" "}
                {lang === "ky" ? pendingPart.nameKy : pendingPart.nameRu}
              </span>
              <div className="flex items-center gap-1">
                {quizPos && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setQuizPos(null)}
                    className="text-[11px] font-bold text-amber-800 hover:bg-amber-100 px-1.5 py-0.5 rounded-md cursor-pointer"
                    title={lang === "ky" ? "Баштапкы орунга" : "Вернуть на место"}
                  >
                    ⟲
                  </button>
                )}
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    setPendingPart(null);
                    setActiveQuestion(null);
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 px-1.5 py-0.5 rounded-md hover:bg-slate-100 cursor-pointer"
                  title={lang === "ky" ? "Жабуу" : "Закрыть"}
                >
                  ✕
                </button>
              </div>
            </div>

            <h2 className="text-sm font-extrabold text-slate-900 leading-snug">
              {activeQuestion.prompt}
            </h2>

            <div className="space-y-1.5">
              {activeQuestion.options.map((opt, idx) => (
                <button
                  key={`${opt}-${idx}`}
                  type="button"
                  onClick={() => handleAnswerQuestion(idx)}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-slate-50/90 hover:bg-amber-50 hover:border-amber-400 text-left text-xs font-bold text-slate-800 transition cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showGlossary && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-2xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base sm:text-lg font-extrabold text-blue-950">
                {lang === "ky"
                  ? "📖 Боз үйдүн жабдыктарынын сөздүгү"
                  : "📖 Словарь деталей юрты"}
              </h2>
              <button
                type="button"
                onClick={() => setShowGlossary(false)}
                className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
              >
                ✕ {lang === "ky" ? "Жабуу" : "Закрыть"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BOZ_UY_PARTS.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
                  <div className="text-xs font-extrabold text-amber-950">
                    {lang === "ky" ? p.nameKy : p.nameRu}
                  </div>
                  <div className="text-[11px] text-slate-700 mt-0.5">
                    {lang === "ky" ? p.meaningKy : p.meaningRu}
                  </div>
                  <div className="text-[11px] text-amber-900 mt-1">
                    {lang === "ky" ? p.motifKy : p.motifRu}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showSummary && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-2xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-emerald-200 rounded-2xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-6 shadow-xl text-center space-y-4">
            <div className="text-3xl tracking-wider">{"⭐".repeat(starsCount)}</div>
            <div className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-extrabold">
              {playerTitle}
            </div>
            <h2 className="text-xl font-extrabold text-blue-950">
              {playerCount === 2 && activePlayerIndex === 0 && !raceResults[1]
                ? lang === "ky"
                  ? `${currentPlayerLabel} бөлүгүн бүтүрдү!`
                  : `${currentPlayerLabel} завершил свой этап!`
                : lang === "ky"
                ? "Боз үй ийгиликтүү чогултулду!"
                : "Юрта успешно собрана!"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {lang === "ky"
                ? `${currentPlayerLabel} боз үйдүн бөлүктөрүн орнотуп чыкты.`
                : `${currentPlayerLabel} установил детали юрты.`}
            </p>
            <div className="flex justify-center gap-5 py-2 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs sm:text-sm font-extrabold">
              <span className="text-amber-800">⏱️ {formatTime(elapsedSec)}</span>
              <span className="text-blue-900">
                {lang === "ky" ? "Упай:" : "Очки:"} {score}
              </span>
              <span className="text-rose-600">
                {lang === "ky" ? "Ката:" : "Ошибки:"} {mistakes}
              </span>
            </div>

            {playerCount === 2 && (
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-left space-y-2">
                <div className="text-xs font-extrabold text-amber-950">
                  {lang === "ky" ? "👥 2-окуучу жарыш таблосу:" : "👥 Таблица гонки 2 учеников:"}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[0, 1].map((idx) => {
                    const res = raceResults[idx as 0 | 1];
                    const defaultName =
                      idx === 0
                        ? player1Name.trim() || (lang === "ky" ? "1-окуучу" : "1-й ученик")
                        : player2Name.trim() || (lang === "ky" ? "2-окуучу" : "2-й ученик");
                    return (
                      <div key={idx} className="p-2.5 rounded-lg bg-white border border-amber-200/80">
                        <div className="font-extrabold text-slate-900">{res?.name || defaultName}</div>
                        {res ? (
                          <div className="text-[11px] text-slate-700 mt-0.5 space-y-0.5">
                            <div>
                              {lang === "ky" ? "Упай:" : "Очки:"} <strong>{res.score}</strong>
                            </div>
                            <div>
                              {lang === "ky" ? "Убакыт:" : "Время:"}{" "}
                              <strong>{formatTime(res.elapsedSec)}</strong>
                            </div>
                            <div>
                              {lang === "ky" ? "Ката:" : "Ошибки:"} <strong>{res.mistakes}</strong>
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-amber-700 mt-1">
                            {lang === "ky" ? "Кезек күтүүдө..." : "Ожидает очереди..."}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {raceWinnerText && (
                  <div className="text-xs font-extrabold text-emerald-900 bg-emerald-100 px-3 py-1.5 rounded-lg text-center">
                    {raceWinnerText}
                  </div>
                )}
              </div>
            )}

            <div className="text-left space-y-3 pt-1 border-t border-slate-100">
              <div className="text-xs font-extrabold text-blue-950">
                {lang === "ky" ? "📝 Теманы бекемдөө суроолору:" : "📝 Мини-проверка знаний:"}
              </div>
              {postQuizQuestions.map((item, qIdx) => {
                const picked = miniQuizAnswers[qIdx];
                return (
                  <div key={item.q} className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-2">
                    <div className="text-xs font-bold text-slate-800">{item.q}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.options.map((opt, oIdx) => {
                        const isPicked = picked === oIdx;
                        const isRight = oIdx === item.correct;
                        let style = "bg-white border-slate-200 text-slate-700 hover:bg-amber-50";
                        if (picked !== null) {
                          if (isRight) {
                            style = "bg-emerald-100 border-emerald-400 text-emerald-950 font-extrabold";
                          } else if (isPicked) {
                            style = "bg-rose-100 border-rose-400 text-rose-900 font-bold";
                          }
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setMiniQuizAnswers((prev) => {
                                const copy: [number | null, number | null] = [...prev] as [
                                  number | null,
                                  number | null
                                ];
                                copy[qIdx] = oIdx;
                                return copy;
                              })
                            }
                            className={`px-2.5 py-1 rounded-lg border text-xs transition cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowSummary(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {lang === "ky" ? "3D үйдү кароо" : "Осмотреть 3D"}
              </button>

              {playerCount === 2 && activePlayerIndex === 0 && !raceResults[1] ? (
                <button
                  type="button"
                  onClick={handleStartSecondPlayer}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  {lang === "ky" ? "2-окуучуну баштоо →" : "Начать за 2-го ученика →"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  {lang === "ky" ? "Кайра баштоо" : "Играть снова"}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowSummary(false);
                  setShowIntro(true);
                }}
                className="px-4 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-900 text-xs font-extrabold hover:bg-blue-100 cursor-pointer"
              >
                {lang === "ky" ? "Режимди алмаштыруу" : "Сменить режим"}
              </button>
            </div>
          </div>
        </div>
      )}

      <section
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed inset-x-0 bottom-2 z-20 px-2 sm:px-4"
      >
        <div className="max-w-7xl mx-auto bg-white/92 backdrop-blur-xs border border-slate-200/95 rounded-2xl p-3 sm:p-3.5 shadow-md">
          <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-14 gap-2 sm:gap-2.5">
            {displayParts.map((part) => {
              const isPlaced = placedIds.includes(part.id);
              return (
                <button
                  key={part.id}
                  type="button"
                  disabled={isPlaced || isCompleted || Boolean(pendingPart) || showIntro}
                  onClick={() => handleSelectPart(part)}
                  className={`relative p-2.5 min-h-[112px] rounded-xl border text-center transition flex flex-col items-center justify-between gap-1.5 ${
                    isPlaced
                      ? "bg-emerald-50/90 border-emerald-300 text-emerald-950 opacity-75 cursor-default"
                      : "bg-slate-50/90 hover:bg-amber-50 active:scale-[0.98] border-slate-200 hover:border-amber-400 text-slate-900 cursor-pointer"
                  }`}
                >
                  <PartIllustration partId={part.id} />
                  <div className="w-full">
                    <div className="text-xs sm:text-[13px] font-extrabold leading-tight line-clamp-2">
                      {lang === "ky" ? part.nameKy : part.nameRu}
                    </div>
                    <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
                      {isPlaced
                        ? lang === "ky"
                          ? "✓ Коюлду"
                          : "✓ Готово"
                        : lang === "ky"
                        ? "Басыңыз"
                        : "Выбрать"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}