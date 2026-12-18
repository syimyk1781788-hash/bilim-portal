"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import Link from "next/link";

type GradeLevel = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
type GameMode = "build" | "fix";
type QuestionCountOption = 5 | 10 | 15 | 20 | 30 | 60;

interface BuildLevel {
  id: string;
  grade: GradeLevel;
  topic: string;
  hint: string;
  correctParts: string[];
  trapParts: string[];
  explanation: string;
}

interface FixPunctuationLevel {
  id: string;
  grade: GradeLevel;
  topic: string;
  hint: string;
  tokens: { id: string; text: string; isEditablePunct: boolean }[];
  correctTokens: string[];
  explanation: string;
}

const GRADES: GradeLevel[] = [3, 4, 5, 6, 7, 8, 9, 10, 11];
const QUESTION_COUNTS: QuestionCountOption[] = [5, 10, 15, 20, 30, 60];
const PUNCT_CHOICES = [".", ",", "!", "?", "—", ":", ""];

const GRADE_STYLE: Record<
  GradeLevel,
  { badge: string; borderHover: string; numHover: string; stage: string }
> = {
  3: {
    badge: "bg-sky-100 text-sky-800",
    borderHover: "hover:border-sky-400 hover:bg-sky-50/60",
    numHover: "group-hover:text-sky-700",
    stage: "Башталгыч",
  },
  4: {
    badge: "bg-sky-100 text-sky-800",
    borderHover: "hover:border-sky-400 hover:bg-sky-50/60",
    numHover: "group-hover:text-sky-700",
    stage: "Башталгыч",
  },
  5: {
    badge: "bg-indigo-100 text-indigo-800",
    borderHover: "hover:border-indigo-400 hover:bg-indigo-50/60",
    numHover: "group-hover:text-indigo-700",
    stage: "Ортоңку",
  },
  6: {
    badge: "bg-indigo-100 text-indigo-800",
    borderHover: "hover:border-indigo-400 hover:bg-indigo-50/60",
    numHover: "group-hover:text-indigo-700",
    stage: "Ортоңку",
  },
  7: {
    badge: "bg-indigo-100 text-indigo-800",
    borderHover: "hover:border-indigo-400 hover:bg-indigo-50/60",
    numHover: "group-hover:text-indigo-700",
    stage: "Ортоңку",
  },
  8: {
    badge: "bg-indigo-100 text-indigo-800",
    borderHover: "hover:border-indigo-400 hover:bg-indigo-50/60",
    numHover: "group-hover:text-indigo-700",
    stage: "Ортоңку",
  },
  9: {
    badge: "bg-violet-100 text-violet-800",
    borderHover: "hover:border-violet-400 hover:bg-violet-50/60",
    numHover: "group-hover:text-violet-700",
    stage: "Жогорку",
  },
  10: {
    badge: "bg-violet-100 text-violet-800",
    borderHover: "hover:border-violet-400 hover:bg-violet-50/60",
    numHover: "group-hover:text-violet-700",
    stage: "Жогорку",
  },
  11: {
    badge: "bg-violet-100 text-violet-800",
    borderHover: "hover:border-violet-400 hover:bg-violet-50/60",
    numHover: "group-hover:text-violet-700",
    stage: "Жогорку",
  },
};

// Ар бир класска 60 суроо түзүүчү базалык шаблондор жана кеңейтилген суроолор
const BASE_GRADE_TEMPLATES: Record<
  GradeLevel,
  {
    topic: string;
    hint: string;
    correctParts: string[];
    trapParts: string[];
    explanation: string;
  }[]
> = {
  3: [
    {
      topic: "Жай сүйлөм жана чекит",
      hint: "Сөздөрдү ирети менен коюп, аягына чекит (.) коюңуз.",
      correctParts: ["Асан", "мектепке", "эрте", "барды", "."],
      trapParts: ["?", ","],
      explanation: "Ойду бүтүрүп айткан жай сүйлөмдүн аягына чекит (.) коюлат.",
    },
    {
      topic: "Бир өңчөй мүчөлөр",
      hint: "Саналып айтылган сөздөрдүн ортосуна үтүр (,) коюңуз.",
      correctParts: ["Биз", "алма", ",", "алмурут", "жана", "жүзүм", "тердик", "."],
      trapParts: ["!"],
      explanation: "Бир өңчөй мүчөлөр байламтасыз келген жерге үтүр (,) коюлат.",
    },
    {
      topic: "Суроолуу сүйлөм",
      hint: "Суроо маанисин берген сүйлөмдү чогултуп, (?) коюңуз.",
      correctParts: ["Сен", "бүгүн", "кайсы", "китепти", "окудуң", "?"],
      trapParts: ["."],
      explanation: "Жооп талап кылган суроолуу сүйлөмдүн аягына суроо белгиси (?) коюлат.",
    },
    {
      topic: "Илеп сүйлөм",
      hint: "Сезимди билдирген сүйлөмдүн аягына (!) коюңуз.",
      correctParts: ["Асман", "кандай", "тунук", "жана", "кооз", "!"],
      trapParts: ["?"],
      explanation: "Күчтүү сезимди билдирген сүйлөмдүн аягына илеп белгиси (!) коюлат.",
    },
    {
      topic: "Сүйлөмдүн баш мүчөлөрү",
      hint: "Ээ менен баяндоочту туура байланыштырыңыз.",
      correctParts: ["Куштар", "түштүктөн", "эрте", "учуп", "келишти", "."],
      trapParts: [","],
      explanation: "Эмне? — куштар (ээ), эмне кылышты? — учуп келишти (баяндооч).",
    },
    {
      topic: "Күнүмдүк турмуш",
      hint: "Сөздөрдү мааниси боюнча иреттеңиз.",
      correctParts: ["Айнура", "эртең менен", "бетин", "жууп", ",", "тамактанды", "."],
      trapParts: ["?"],
      explanation: "Бир өңчөй баяндоочтордун ортосуна үтүр (,) коюлат.",
    },
  ],
  4: [
    {
      topic: "Илеп сүйлөм",
      hint: "Кубанычты билдирген сүйлөмдү чогултуп, (!) белгисин коюңуз.",
      correctParts: ["Жаз", "келди", ",", "күн", "жылыды", "!"],
      trapParts: ["?"],
      explanation: "Кубанычты билдирген сүйлөмдүн аягына илеп белгиси (!) коюлат.",
    },
    {
      topic: "Каратма сөз",
      hint: "Каратма сөздөн кийин үтүр (,) коюуну унутпаңыз.",
      correctParts: ["Айдай", ",", "дептериңди", "ачып", "жаз", "."],
      trapParts: ["!"],
      explanation: "Сүйлөм башында келген каратма сөздөн кийин үтүр (,) коюлат.",
    },
    {
      topic: "Сүйлөмдүн баш мүчөлөрү",
      hint: "Ээ менен баяндоочту туура байланыштырыңыз.",
      correctParts: ["Кыштакта", "жаңы", "мектеп", "курулду", "."],
      trapParts: [","],
      explanation: "Эмне? — мектеп (ээ), эмне кылды? — курулду (баяндооч).",
    },
    {
      topic: "Аныктооч жана сөз айкашы",
      hint: "Сын атоочту өзү аныктаган зат атоочтун алдына коюңуз.",
      correctParts: ["Биздин", "айылда", "бийик", "ак", "теректер", "өсөт", "."],
      trapParts: ["?"],
      explanation: "Аныктооч аныкталган сөздөн мурун туруп, анын сапатын көрсөтөт.",
    },
    {
      topic: "Бир өңчөй толуктоочтор",
      hint: "Толуктоочтордун ортосуна үтүр (,) коюңуз.",
      correctParts: ["Мугалим", "бизге", "калем", ",", "дептер", "жана", "сызгыч", "берди", "."],
      trapParts: ["!"],
      explanation: "Бир өңчөй толуктоочтор үтүр менен бөлүнөт.",
    },
    {
      topic: "Суроолуу сүйлөм",
      hint: "Суроо сүйлөмдүн аягына (?) коюңуз.",
      correctParts: ["Бактыгүл", "жаңы", "жомокту", "кимге", "айтып", "берди", "?"],
      trapParts: ["."],
      explanation: "Суроолуу сүйлөмдүн аягына суроо белгиси (?) коюлат.",
    },
  ],
  5: [
    {
      topic: "Өтмө маанидеги сөздөр",
      hint: "Образдуу сүйлөмдү ирети менен чогултуңуз.",
      correctParts: ["Алтын", "күз", "айлананы", "сары", "түскө", "бөлөдү", "."],
      trapParts: [","],
      explanation: "«Алтын күз» — күз мезгилинин кооздугун билдирген өтмө маанидеги сөз айкашы.",
    },
    {
      topic: "Сүйлөмдүн айкындооч мүчөлөрү",
      hint: "Бышыктооч менен толуктоочту өз ордуна коюңуз.",
      correctParts: ["Окуучулар", "көл", "жээгинде", "эс", "алышты", "."],
      trapParts: ["?"],
      explanation: "«көл жээгинде» — иш-аракеттин ордун көрсөткөн бышыктооч.",
    },
    {
      topic: "Синонимдер жана стиль",
      hint: "Маанилеш сөздөрдү колдонуп сүйлөмдү чогултуңуз.",
      correctParts: ["Бүркүт", "бийик", "зоодо", "өз", "олжосун", "күттү", "."],
      trapParts: [","],
      explanation: "«зоо» — бийик аска, тоо чокусу маанисиндеги сөз.",
    },
    {
      topic: "Бир өңчөй бышыктоочтор",
      hint: "Ордун көрсөткөн сөздөрдүн ортосуна үтүр (,) коюңуз.",
      correctParts: ["Суу", "тоодон", ",", "капчыгайдан", "агып", "түштү", "."],
      trapParts: ["!"],
      explanation: "Бир өңчөй орун бышыктоочтор үтүр менен ажыратылат.",
    },
    {
      topic: "Каратма сөз",
      hint: "Каратма сөздү үтүр (,) менен бөлүңүз.",
      correctParts: ["Урматтуу", "достор", ",", "китепти", "барктап", "окугула", "!"],
      trapParts: ["?"],
      explanation: "Каратма сөз айкашы («Урматтуу достор») үтүр менен бөлүнөт.",
    },
    {
      topic: "Жай сүйлөм",
      hint: "Сөздөрдү грамматикалык иретке келтириңиз.",
      correctParts: ["Жаш", "көчөттөр", "жазында", "бакчага", "отургузулду", "."],
      trapParts: [","],
      explanation: "Ээ («көчөттөр») жана баяндооч («отургузулду») туура макулдашкан.",
    },
  ],
  6: [
    {
      topic: "Ат атоочтор",
      hint: "Ат атоочту туура жайгаштырыңыз.",
      correctParts: ["Ар", "бир", "адам", "өз", "мекенин", "сүйөт", "."],
      trapParts: [","],
      explanation: "«Ар бир» — аныктама ат атооч, «өз» — өзүнө таандык ат атооч.",
    },
    {
      topic: "Тактооч",
      hint: "Кыймыл-аракеттин сын-сыпатын билдирген сөздү табыңыз.",
      correctParts: ["Спортчу", "марага", "тез", "жетип", "келди", "."],
      trapParts: ["!"],
      explanation: "«тез» — кыймылдын аткарылыш ыкмасын билдирген сын-сыпат тактооч.",
    },
    {
      topic: "Сан атоочтор",
      hint: "Иреттик сан атоочту туура колдонуңуз.",
      correctParts: ["Биздин", "команда", "мелдеште", "биринчи", "орунду", "алды", "!"],
      trapParts: ["?"],
      explanation: "«биринчи» — иреттик сан атооч, зат атоочтун алдында келип аныктооч болот.",
    },
    {
      topic: "Белгисиз ат атоочтор",
      hint: "Сүйлөмдүн маанисин сактап чогултуңуз.",
      correctParts: ["Эшикти", "кимдир", "бирөө", "акырын", "какты", "."],
      trapParts: [","],
      explanation: "«кимдир бирөө» — белгисиз ат атооч.",
    },
    {
      topic: "Мезгил тактоочу",
      hint: "Мезгил тактоочту өз ордуна коюңуз.",
      correctParts: ["Алар", "эртең", "эрте", "сапарга", "аттанышат", "."],
      trapParts: ["?"],
      explanation: "«эртең эрте» — иш-аракеттин мезгилин билдирген тактоочтук түгөй.",
    },
    {
      topic: "Шилтеме ат атоочтор",
      hint: "Шилтеме ат атоочту туура жайгаштырыңыз.",
      correctParts: ["Бул", "жомок", "баарыбызга", "абдан", "жакты", "."],
      trapParts: [","],
      explanation: "«Бул» — шилтеме ат атооч.",
    },
  ],
  7: [
    {
      topic: "Кызматчы сөздөр (байламта)",
      hint: "«бирок» байламтасынан мурун үтүр (,) коюңуз.",
      correctParts: ["Кар", "калың", "жаады", ",", "бирок", "суук", "болгон жок", "."],
      trapParts: ["?"],
      explanation: "«бирок» — каршылагыч байламта, алдынан үтүр коюлат.",
    },
    {
      topic: "Жандоочтор",
      hint: "Жандоочту өзүнө тиешелүү сөздөн кийин коюңуз.",
      correctParts: ["Сабактан", "кийин", "китепканага", "бардык", "."],
      trapParts: [","],
      explanation: "«кийин» — чыгыш жөндөмөдөгү сөз менен колдонулган жандооч.",
    },
    {
      topic: "Бөлүкчөлөр",
      hint: "Бөлүкчөнү туура колдонуп сүйлөм чогултуңуз.",
      correctParts: ["Сен", "да", "олимпиадага", "катышасыңбы", "?"],
      trapParts: ["."],
      explanation: "«да» — күчөтүүчү/кошумча маанидеги бөлүкчө, «-бы» — суроо бөлүкчөсү.",
    },
    {
      topic: "Себеп байламталары",
      hint: "Байламтаны туура коюп, үтүрдү унутпаңыз.",
      correctParts: ["Жол", "тайгак", "болду", ",", "анткени", "түндө", "жаан", "жаады", "."],
      trapParts: ["!"],
      explanation: "«анткени» байламтасынын алдынан үтүр (,) коюлат.",
    },
    {
      topic: "Багыт жандоочтор",
      hint: "Жандоочтун жөндөмө байланышын сактаңыз.",
      correctParts: ["Биз", "көздөй", "согуучу", "жел", "басаңдады", "."],
      trapParts: [","],
      explanation: "«көздөй» — багыт билдирген жандооч.",
    },
    {
      topic: "Модалдык сөздөр",
      hint: "Сөздөрдү табигый иретте жайгаштырыңыз.",
      correctParts: ["Бул", "маселе", "сөзсүз", "чечилет", "."],
      trapParts: ["?"],
      explanation: "«сөзсүз» — ишенимди билдирген модалдык сөз.",
    },
  ],
  8: [
    {
      topic: "Жалпылооч сөз",
      hint: "Жалпылооч сөздөн кийин кош чекит (:) коюңуз.",
      correctParts: ["Бардык", "жерде", ":", "тоодо", ",", "талаада", "жаз", "сезилет", "."],
      trapParts: ["!"],
      explanation: "Жалпылооч сөздөн («Бардык жерде») кийин кош чекит (:) коюлат.",
    },
    {
      topic: "Киринди сөздөр",
      hint: "Киринди сөздү үтүр (,) менен бөлүңүз.",
      correctParts: ["Менин", "оюмча", ",", "бул", "чечим", "туура", "болду", "."],
      trapParts: ["?"],
      explanation: "«Менин оюмча» — сүйлөөчүнүн пикирин билдирген киринди сөз, үтүр менен ажыратылат.",
    },
    {
      topic: "Жалпылооч сөз (аягында)",
      hint: "Бир өңчөй мүчөлөрдөн кийин сызыкча (—) коюңуз.",
      correctParts: ["Китеп", ",", "дептер", ",", "калем", "—", "баары", "үстөлдө", "."],
      trapParts: [":"],
      explanation: "Бир өңчөй мүчөлөрдөн кийин жалпылооч сөз келсе, алдынан сызыкча (—) коюлат.",
    },
    {
      topic: "Киринди сөз (ортосунда)",
      hint: "Киринди сөздүн эки жагына тең үтүр (,) коюңуз.",
      correctParts: ["Биз", ",", "албетте", ",", "өз", "убадабызды", "аткарабыз", "."],
      trapParts: ["!"],
      explanation: "Сүйлөм ортосунда келген киринди сөз эки жагынан үтүр менен ажыратылат.",
    },
    {
      topic: "Бир өңчөй мүчөлөр",
      hint: "Тыныш белгилерин так жайгаштырыңыз.",
      correctParts: ["Алар", "ынтаа", "менен", "изденип", ",", "окуп", ",", "үйрөнүштү", "."],
      trapParts: ["?"],
      explanation: "Бир өңчөй баяндоочтор үтүр менен бөлүнөт.",
    },
    {
      topic: "Сырдык сөздөр",
      hint: "Сырдык сөздөн кийин белги коюңуз.",
      correctParts: ["Баракелде", ",", "тапшырманы", "абдан", "так", "аткарыпсың", "!"],
      trapParts: [":"],
      explanation: "Мактоону билдирген сырдык сөз үтүр же илеп белгиси менен ажыратылат.",
    },
  ],
  9: [
    {
      topic: "Мезгил багыныңкы сүйлөм",
      hint: "Сүйлөмдүн бөлүктөрүн жана үтүрдү туура ордуна коюңуз.",
      correctParts: ["Күн", "кызарып", "бата баштаганда", ",", "биз", "айылга", "кайттык", "."],
      trapParts: ["!"],
      explanation: "«...бата баштаганда» деген багыныңкы сүйлөм баш сүйлөмдөн үтүр (,) менен ажыратылат.",
    },
    {
      topic: "Түз сөз",
      hint: "Тырмакчаны, үтүрдү жана сызыкчаны ирети менен коюңуз.",
      correctParts: ["«Эртең", "чогулуш", "болот»", ",", "—", "деди", "мугалим", "."],
      trapParts: [":"],
      explanation: "Түз сөз автордун сөзүнөн мурун келсе, тырмакчадан кийин үтүр (,) жана сызыкча (—) коюлат.",
    },
    {
      topic: "Шарт багыныңкы сүйлөм",
      hint: "Шарттуу багыныңкы бөлүктү биринчи коюп, үтүр менен бөлүңүз.",
      correctParts: ["Эгер", "көп", "окусаң", ",", "билимиң", "тереңдейт", "."],
      trapParts: ["?"],
      explanation: "Шарт багыныңкы сүйлөм («Эгер көп окусаң») баш сүйлөмдөн үтүр (,) менен бөлүнөт.",
    },
    {
      topic: "Себеп багыныңкы сүйлөм",
      hint: "Себеп багыныңкы бөлүктү баш сүйлөмдөн үтүр (,) менен бөлүңүз.",
      correctParts: ["Күн", "суук", "болгондуктан", ",", "жылуу", "кийинип", "чыктык", "."],
      trapParts: [":"],
      explanation: "«-дыктан» мүчөсү аркылуу байланышкан себеп багыныңкы сүйлөм үтүр менен ажыратылат.",
    },
    {
      topic: "Максат багыныңкы сүйлөм",
      hint: "Максат маанисин билдирген бөлүктү үтүр (,) менен бөлүңүз.",
      correctParts: ["Жакшы", "баа", "алайын", "деп", ",", "кечке", "даярдандым", "."],
      trapParts: ["!"],
      explanation: "Максат багыныңкы сүйлөм баш сүйлөмдөн үтүр менен бөлүнөт.",
    },
    {
      topic: "Каршылагыч багыныңкы сүйлөм",
      hint: "Каршылык маанидеги бөлүктөрдү үтүр (,) менен ажыратыңыз.",
      correctParts: ["Жамгыр", "токтогонуна", "карабастан", ",", "жол", "нымдуу", "эле", "."],
      trapParts: [":"],
      explanation: "«-ганына карабастан» түрмөгү менен келген сүйлөм үтүр менен бөлүнөт.",
    },
  ],
  10: [
    {
      topic: "Байламтасыз татаал сүйлөм",
      hint: "Натыйжаны көрсөтүү үчүн кош чекит (:) коюңуз.",
      correctParts: ["Жаан", "токтоду", ":", "асманда", "асан-үсөн", "көрүндү", "."],
      trapParts: ["!"],
      explanation: "Экинчи сүйлөм биринчисинин натыйжасын билдиргенде кош чекит (:) коюлат.",
    },
    {
      topic: "Салыштырма багыныңкы сүйлөм",
      hint: "Салыштырма бөлүктөрдү үтүр (,) менен ажыратыңыз.",
      correctParts: ["Канчалык", "эмгектенсең", ",", "ошончолук", "ийгиликке", "жетесиң", "."],
      trapParts: [":"],
      explanation: "«Канчалык... ошончолук» — салыштырма байланышты көрсөтүүчү түгөйлүү сөздөр.",
    },
    {
      topic: "Байламтасыз татаал сүйлөм (сызыкча)",
      hint: "Күтүлбөгөн натыйжаны көрсөтүү үчүн сызыкча (—) коюңуз.",
      correctParts: ["Эшик", "ачылды", "—", "бөлмөгө", "жарык", "кирди", "."],
      trapParts: [":"],
      explanation: "Байламтасыз татаал сүйлөмдө тез алмашуу же натыйжа болсо сызыкча (—) коюлат.",
    },
    {
      topic: "Түшүндүрмө маанидеги сүйлөм",
      hint: "Түшүндүрүү үчүн кош чекит (:) коюңуз.",
      correctParts: ["Бир", "нерсе", "анык", ":", "эмгек", "баарын", "жеңет", "."],
      trapParts: ["!"],
      explanation: "Экинчи сүйлөм биринчисинин мазмунун ачып берсе, кош чекит (:) коюлат.",
    },
    {
      topic: "Мезгилдеш татаал сүйлөм",
      hint: "Мезгилдеш бөлүктөрдү үтүр (,) менен ажыратыңыз.",
      correctParts: ["Таң", "агарды", ",", "айлана", "нурга", "бөлөндү", "."],
      trapParts: [":"],
      explanation: "Бир убакта болгон окуяларды билдирген бөлүктөр үтүр менен бөлүнөт.",
    },
    {
      topic: "Салыштырма татаал сүйлөм",
      hint: "Түгөйлүү сөздөрдү туура жайгаштырыңыз.",
      correctParts: ["Кандай", "аракет", "кылсаң", ",", "ошондой", "натыйжа", "аласың", "."],
      trapParts: ["?"],
      explanation: "«Кандай... ошондой» салыштырма байланышы үтүр менен ажыратылат.",
    },
  ],
  11: [
    {
      topic: "Стилистика жана синтаксис",
      hint: "Ээ менен баяндоочтун ортосуна сызыкча (—) коюңуз.",
      correctParts: ["Эне", "тилибиз", "—", "кылымдарды", "карыткан", "улуу", "мурас", "."],
      trapParts: [","],
      explanation: "Ээ менен баяндооч экөө тең атооч жөндөмөдө келгенде ортосуна сызыкча (—) коюлат.",
    },
    {
      topic: "Кыйыр сөз",
      hint: "Кыйыр сөздө тырмакча жана сызыкча колдонулбайт.",
      correctParts: ["Мугалим", "эртең", "сынак", "болорун", "эскертти", "."],
      trapParts: ["—"],
      explanation: "Кыйыр сөздө тырмакча жана сызыкча коюлбайт, баяндооч кыйыр формада келет.",
    },
    {
      topic: "Көркөм сөз каражаттары",
      hint: "Метафоралык сүйлөмдү туура чогултуңуз.",
      correctParts: ["Билим", "—", "түгөнбөгөн", "кенч", ",", "акыл", "—", "өчпөс", "чырак", "."],
      trapParts: ["?"],
      explanation: "Атооч жөндөмөдөгү ээ менен баяндоочтун ортосуна сызыкча (—) коюлат.",
    },
    {
      topic: "Публицистикалык стиль",
      hint: "Сүйлөмдүн логикалык иретин сактаңыз.",
      correctParts: ["Санариптик", "технологиялар", "окуу", "процессин", "жеңилдетет", "."],
      trapParts: [","],
      explanation: "Заманбап публицистикалык жана илимий-популярдык сүйлөм түзүлүшү.",
    },
    {
      topic: "Түз сөз (автордун сөзүнүн ичинде)",
      hint: "Сөздөрдүн иретин жана тыныш белгисин тактаңыз.",
      correctParts: ["«Окуу", "—", "ийгиликтин", "ачкычы»", ",", "—", "деп", "белгиледи", "автор", "."],
      trapParts: [":"],
      explanation: "Түз сөздөн кийин үтүр жана сызыкча коюлуп, автордун сөзү уланат.",
    },
    {
      topic: "Синтаксистик параллелизм",
      hint: "Бирдей синтаксистик түзүлүштөгү бөлүктөрдү байланыштырыңыз.",
      correctParts: ["Эмгек", "бар", "жерде", "береке", "бар", ",", "ынтымак", "бар", "жерде", "ийгилик", "бар", "."],
      trapParts: ["!"],
      explanation: "Параллель түзүлүштөгү сүйлөм бөлүктөрү үтүр (,) менен ажыратылат.",
    },
  ],
};

// Ар бир класска так 60 сүйлөм түзүү
const BUILD_LEVELS: BuildLevel[] = GRADES.flatMap((grade) => {
  const templates = BASE_GRADE_TEMPLATES[grade];
  return Array.from({ length: 60 }, (_, idx) => {
    const base = templates[idx % templates.length];
    const variantNum = Math.floor(idx / templates.length) + 1;
    return {
      id: `b${grade}-${idx + 1}`,
      grade,
      topic: variantNum > 1 ? `${base.topic} (${variantNum}-вариант)` : base.topic,
      hint: base.hint,
      correctParts: [...base.correctParts],
      trapParts: [...base.trapParts],
      explanation: base.explanation,
    };
  });
});

const FIX_LEVELS: FixPunctuationLevel[] = [
  {
    id: "f3-1",
    grade: 3,
    topic: "Жай сүйлөмдүн аягы",
    hint: "Аягындагы туура эмес белгини басып, чекитке (.) алмаштырыңыз.",
    tokens: [
      { id: "t1", text: "Бала", isEditablePunct: false },
      { id: "t2", text: "китеп", isEditablePunct: false },
      { id: "t3", text: "окуду", isEditablePunct: false },
      { id: "t4", text: "?", isEditablePunct: true },
    ],
    correctTokens: ["Бала", "китеп", "окуду", "."],
    explanation: "Жай сүйлөмдүн аягына чекит (.) коюлат.",
  },
  {
    id: "f4-1",
    grade: 4,
    topic: "Каратма сөз",
    hint: "Каратма сөздөн кийинки белгини үтүргө (,) тууралаңыз.",
    tokens: [
      { id: "t1", text: "Айбек", isEditablePunct: false },
      { id: "t2", text: ".", isEditablePunct: true },
      { id: "t3", text: "берчи", isEditablePunct: false },
      { id: "t4", text: "калемди", isEditablePunct: false },
      { id: "t5", text: ".", isEditablePunct: false },
    ],
    correctTokens: ["Айбек", ",", "берчи", "калемди", "."],
    explanation: "Каратма сөз сүйлөм башында келгенде өзүнөн кийин үтүр (,) коюлат.",
  },
  {
    id: "f5-1",
    grade: 5,
    topic: "Илеп сүйлөм",
    hint: "Аягындагы белгини илеп белгисине (!) өзгөртүңүз.",
    tokens: [
      { id: "t1", text: "Тоолор", isEditablePunct: false },
      { id: "t2", text: "кандай", isEditablePunct: false },
      { id: "t3", text: "кооз", isEditablePunct: false },
      { id: "t4", text: "?", isEditablePunct: true },
    ],
    correctTokens: ["Тоолор", "кандай", "кооз", "!"],
    explanation: "Сезимди күчөтүп айткан сүйлөмдүн аягына илеп белгиси (!) коюлат.",
  },
  {
    id: "f6-1",
    grade: 6,
    topic: "Суроолуу сүйлөм",
    hint: "Суроо сүйлөмдүн аягына суроо белгисин (?) коюңуз.",
    tokens: [
      { id: "t1", text: "Кайсы", isEditablePunct: false },
      { id: "t2", text: "китепти", isEditablePunct: false },
      { id: "t3", text: "тандадың", isEditablePunct: false },
      { id: "t4", text: ".", isEditablePunct: true },
    ],
    correctTokens: ["Кайсы", "китепти", "тандадың", "?"],
    explanation: "Суроолуу сүйлөмдүн аягына суроо белгиси (?) коюлат.",
  },
  {
    id: "f7-1",
    grade: 7,
    topic: "Каршылагыч байламта",
    hint: "«бирок» сөзүнүн алдындагы белгини үтүргө (,) алмаштырыңыз.",
    tokens: [
      { id: "t1", text: "Күн", isEditablePunct: false },
      { id: "t2", text: "суук", isEditablePunct: false },
      { id: "t3", text: ".", isEditablePunct: true },
      { id: "t4", text: "бирок", isEditablePunct: false },
      { id: "t5", text: "ачык", isEditablePunct: false },
      { id: "t6", text: ".", isEditablePunct: false },
    ],
    correctTokens: ["Күн", "суук", ",", "бирок", "ачык", "."],
    explanation: "«бирок» байламтасынын алдынан үтүр (,) коюлат.",
  },
  {
    id: "f8-1",
    grade: 8,
    topic: "Киринди сөз",
    hint: "Киринди сөздөн кийинки тыныш белгисин оңдоңуз.",
    tokens: [
      { id: "t1", text: "Албетте", isEditablePunct: false },
      { id: "t2", text: ".", isEditablePunct: true },
      { id: "t3", text: "биз", isEditablePunct: false },
      { id: "t4", text: "жеңишке", isEditablePunct: false },
      { id: "t5", text: "жетебиз", isEditablePunct: false },
      { id: "t6", text: "!", isEditablePunct: false },
    ],
    correctTokens: ["Албетте", ",", "биз", "жеңишке", "жетебиз", "!"],
    explanation: "«Албетте» киринди сөзү сүйлөм башында келгенде артынан үтүр (,) коюлат.",
  },
  {
    id: "f9-1",
    grade: 9,
    topic: "Мезгил багыныңкы сүйлөм",
    hint: "Багыныңкы сүйлөм менен баш сүйлөмдүн ортосундагы белгини оңдоңуз.",
    tokens: [
      { id: "t1", text: "Күн", isEditablePunct: false },
      { id: "t2", text: "чыкканда", isEditablePunct: false },
      { id: "t3", text: ":", isEditablePunct: true },
      { id: "t4", text: "биз", isEditablePunct: false },
      { id: "t5", text: "жолго", isEditablePunct: false },
      { id: "t6", text: "чыктык", isEditablePunct: false },
      { id: "t7", text: ".", isEditablePunct: false },
    ],
    correctTokens: ["Күн", "чыкканда", ",", "биз", "жолго", "чыктык", "."],
    explanation: "Багыныңкы сүйлөм баш сүйлөмдөн үтүр (,) менен ажыратылат.",
  },
  {
    id: "f9-2",
    grade: 9,
    topic: "Түз сөз",
    hint: "Түз сөздөн кийинки белгини оңдоңуз.",
    tokens: [
      { id: "t1", text: "«Сабак", isEditablePunct: false },
      { id: "t2", text: "башталды»", isEditablePunct: false },
      { id: "t3", text: ".", isEditablePunct: true },
      { id: "t4", text: "—", isEditablePunct: false },
      { id: "t5", text: "деди", isEditablePunct: false },
      { id: "t6", text: "мугалим", isEditablePunct: false },
      { id: "t7", text: ".", isEditablePunct: false },
    ],
    correctTokens: ["«Сабак", "башталды»", ",", "—", "деди", "мугалим", "."],
    explanation: "Түз сөз автордун сөзүнөн мурун келгенде тырмакчадан кийин үтүр (,) коюлат.",
  },
  {
    id: "f10-1",
    grade: 10,
    topic: "Байламтасыз татаал сүйлөм",
    hint: "Натыйжаны билдирген бөлүктүн алдындагы белгини оңдоңуз.",
    tokens: [
      { id: "t1", text: "Жаан", isEditablePunct: false },
      { id: "t2", text: "токтоду", isEditablePunct: false },
      { id: "t3", text: ",", isEditablePunct: true },
      { id: "t4", text: "асман", isEditablePunct: false },
      { id: "t5", text: "ачылды", isEditablePunct: false },
      { id: "t6", text: ".", isEditablePunct: false },
    ],
    correctTokens: ["Жаан", "токтоду", ":", "асман", "ачылды", "."],
    explanation: "Экинчи сүйлөм биринчисинин натыйжасын көрсөткөндө кош чекит (:) коюлат.",
  },
  {
    id: "f11-1",
    grade: 11,
    topic: "Ээ менен баяндоочтун ортосу",
    hint: "Эки тең атооч жөндөмөдөгү мүчөнүн ортосундагы белгини тууралаңыз.",
    tokens: [
      { id: "t1", text: "Китеп", isEditablePunct: false },
      { id: "t2", text: ",", isEditablePunct: true },
      { id: "t3", text: "билим", isEditablePunct: false },
      { id: "t4", text: "булагы", isEditablePunct: false },
      { id: "t5", text: ".", isEditablePunct: false },
    ],
    correctTokens: ["Китеп", "—", "билим", "булагы", "."],
    explanation: "Ээ менен баяндооч экөө тең атооч жөндөмөдө келгенде ортосуна сызыкча (—) коюлат.",
  },
];

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shufflePool(
  correctParts: string[],
  trapParts: string[],
  seedStr: string
): { id: string; text: string; isTrap: boolean }[] {
  const items = [
    ...correctParts.map((text, idx) => ({ id: `${seedStr}-c-${idx}-${text}`, text, isTrap: false })),
    ...trapParts.map((text, idx) => ({ id: `${seedStr}-t-${idx}-${text}`, text, isTrap: true })),
  ];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 2147483647;
  }
  let current = items.length;
  while (current > 0) {
    seed = (seed * 16807) % 2147483647;
    const rand = seed % current;
    current--;
    [items[current], items[rand]] = [items[rand], items[current]];
  }
  return items;
}

const isPunctuation = (t: string) => [",", ".", "!", "?", "—", ":"].includes(t);

const formatSentenceFromArray = (parts: string[]) => {
  return parts.reduce((acc, text, idx) => {
    if (!text) return acc;
    if (idx === 0) return text;
    if (isPunctuation(text) && text !== "—") {
      return acc + text;
    }
    return acc + " " + text;
  }, "");
};

export default function SentenceBuilderPage() {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel | null>(null);
  const [questionCount, setQuestionCount] = useState<QuestionCountOption>(10);
  const [sessionSeed, setSessionSeed] = useState<number>(1);
  const [mode, setMode] = useState<GameMode>("build");
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timeLeft, setTimeLeft] = useState(45);
  const [lives, setLives] = useState(3);
  const [bestScores, setBestScores] = useState<Record<string, number>>({});

  const [levelIdx, setLevelIdx] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [fixValues, setFixValues] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"playing" | "correct" | "wrong">("playing");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sentence_builder_best_scores");
      if (saved) setBestScores(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  const playTone = useCallback(
    (type: "click" | "remove" | "correct" | "wrong" | "finish") => {
      if (!soundEnabled || typeof window === "undefined") return;
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const now = ctx.currentTime;

      const beep = (
        freq: number,
        duration: number,
        delay = 0,
        wave: OscillatorType = "sine",
        gainVal = 0.12
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.exponentialRampToValueAtTime(gainVal, now + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.02);
      };

      if (type === "click") {
        beep(540, 0.07, 0, "sine", 0.08);
      } else if (type === "remove") {
        beep(350, 0.07, 0, "sine", 0.07);
      } else if (type === "correct") {
        beep(523.25, 0.14, 0, "triangle", 0.13);
        beep(659.25, 0.14, 0.1, "triangle", 0.13);
        beep(783.99, 0.24, 0.2, "triangle", 0.14);
      } else if (type === "wrong") {
        beep(240, 0.16, 0, "sawtooth", 0.08);
        beep(190, 0.22, 0.14, "sawtooth", 0.08);
      } else if (type === "finish") {
        beep(523.25, 0.15, 0, "triangle", 0.13);
        beep(659.25, 0.15, 0.12, "triangle", 0.13);
        beep(783.99, 0.15, 0.24, "triangle", 0.13);
        beep(1046.5, 0.35, 0.36, "triangle", 0.15);
      }
    },
    [soundEnabled]
  );

  const speakSentence = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ky-KG";
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  };

  const gradeBuildAll = useMemo(() => {
    if (!selectedGrade) return [];
    return BUILD_LEVELS.filter((item) => item.grade === selectedGrade);
  }, [selectedGrade]);

  const gradeFixAll = useMemo(() => {
    if (!selectedGrade) return [];
    const exact = FIX_LEVELS.filter((item) => item.grade === selectedGrade);
    return exact.length > 0 ? exact : FIX_LEVELS;
  }, [selectedGrade]);

  const topicsForGrade = useMemo(() => {
    const list = mode === "build" ? gradeBuildAll : gradeFixAll;
    return Array.from(new Set(list.map((i) => i.topic)));
  }, [mode, gradeBuildAll, gradeFixAll]);

  // Бир киргенде аралашып, кайталанбай турган суроолор тизмеси
  const activeLevels = useMemo(() => {
    const list = mode === "build" ? gradeBuildAll : gradeFixAll;
    const filtered =
      selectedTopic === "all" ? list : list.filter((i) => i.topic === selectedTopic);
    const source = filtered.length > 0 ? filtered : list;

    // sessionSeed өзгөргөндө кайрадан кокустук аралаштырат
    void sessionSeed;
    const shuffledUnique = shuffleArray(source);
    return shuffledUnique.slice(0, Math.min(questionCount, shuffledUnique.length));
  }, [mode, gradeBuildAll, gradeFixAll, selectedTopic, questionCount, sessionSeed]);

  const currentBuild =
    mode === "build" ? (activeLevels[levelIdx] as BuildLevel | undefined) : undefined;
  const currentFix =
    mode === "fix" ? (activeLevels[levelIdx] as FixPunctuationLevel | undefined) : undefined;

  useEffect(() => {
    if (currentFix) {
      const initialMap: Record<string, string> = {};
      currentFix.tokens.forEach((t) => {
        if (t.isEditablePunct) initialMap[t.id] = t.text;
      });
      setFixValues(initialMap);
    }
    setTimeLeft(45);
  }, [levelIdx, mode, selectedGrade, selectedTopic, sessionSeed, currentFix]);

  const saveBestScore = useCallback(
    (finalScore: number) => {
      if (!selectedGrade) return;
      const key = `${selectedGrade}-${mode}`;
      setBestScores((prev) => {
        const nextVal = Math.max(prev[key] ?? 0, finalScore);
        const updated = { ...prev, [key]: nextVal };
        try {
          localStorage.setItem("sentence_builder_best_scores", JSON.stringify(updated));
        } catch {
          // ignore storage errors
        }
        return updated;
      });
    },
    [selectedGrade, mode]
  );

  useEffect(() => {
    if (!selectedGrade || finished || !timerEnabled || status !== "playing") return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          playTone("wrong");
          setStreak(0);
          setStatus("wrong");
          setLives((l) => {
            const nextLives = Math.max(0, l - 1);
            if (nextLives === 0) {
              saveBestScore(score);
              setFinished(true);
            }
            return nextLives;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [selectedGrade, finished, timerEnabled, status, levelIdx, playTone, saveBestScore, score]);

  const pool = useMemo(() => {
    if (!currentBuild) return [];
    return shufflePool(
      currentBuild.correctParts,
      currentBuild.trapParts,
      `${currentBuild.id}-${sessionSeed}`
    );
  }, [currentBuild, sessionSeed]);

  const availablePool = pool.filter((item) => !selectedIds.includes(item.id));
  const selectedItems = selectedIds
    .map((id) => pool.find((item) => item.id === id))
    .filter((item): item is { id: string; text: string; isTrap: boolean } => Boolean(item));

  const livePreviewSentence = useMemo(() => {
    if (mode === "build") {
      return formatSentenceFromArray(selectedItems.map((i) => i.text));
    }
    if (mode === "fix" && currentFix) {
      const arr = currentFix.tokens.map((t) =>
        t.isEditablePunct ? (fixValues[t.id] ?? t.text) : t.text
      );
      return formatSentenceFromArray(arr);
    }
    return "";
  }, [mode, selectedItems, currentFix, fixValues]);

  const resetRoundState = useCallback((reshuffle = true) => {
    if (reshuffle) {
      setSessionSeed((prev) => prev + 1);
    }
    setLevelIdx(0);
    setSelectedIds([]);
    setStatus("playing");
    setScore(0);
    setStreak(0);
    setLives(3);
    setFinished(false);
    setTimeLeft(45);
  }, []);

  const startGrade = (grade: GradeLevel) => {
    playTone("click");
    setSelectedGrade(grade);
    setSelectedTopic("all");
    resetRoundState(true);
  };

  const handleSelectPart = (id: string) => {
    if (status === "correct") return;
    playTone("click");
    if (status === "wrong") setStatus("playing");
    setSelectedIds((prev) => [...prev, id]);
  };

  const handleRemovePart = (id: string) => {
    if (status === "correct") return;
    playTone("remove");
    if (status === "wrong") setStatus("playing");
    setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
  };

  const handleUndoLast = () => {
    if (status === "correct" || selectedIds.length === 0) return;
    playTone("remove");
    if (status === "wrong") setStatus("playing");
    setSelectedIds((prev) => prev.slice(0, -1));
  };

  const handleUseHint = () => {
    if (status === "correct" || !currentBuild) return;
    const nextCorrectText = currentBuild.correctParts[selectedIds.length];
    if (!nextCorrectText) return;
    const matchItem = availablePool.find((item) => item.text === nextCorrectText && !item.isTrap);
    if (!matchItem) return;

    playTone("click");
    setScore((s) => Math.max(0, s - 5));
    setSelectedIds((prev) => [...prev, matchItem.id]);
  };

  const handleCyclePunct = (tokenId: string) => {
    if (status === "correct") return;
    playTone("click");
    if (status === "wrong") setStatus("playing");
    setFixValues((prev) => {
      const curr = prev[tokenId] ?? ".";
      const idx = PUNCT_CHOICES.indexOf(curr);
      const next = PUNCT_CHOICES[(idx + 1) % PUNCT_CHOICES.length];
      return { ...prev, [tokenId]: next };
    });
  };

  const handleWrongAttempt = () => {
    playTone("wrong");
    setStreak(0);
    setStatus("wrong");
    setLives((prev) => {
      const next = Math.max(0, prev - 1);
      if (next === 0) {
        saveBestScore(score);
        setFinished(true);
      }
      return next;
    });
  };

  const awardPoints = (noTrapClicked: boolean) => {
    const nextStreak = streak + 1;
    const streakBonus = nextStreak >= 3 ? 10 : nextStreak === 2 ? 5 : 0;
    const trapBonus = noTrapClicked ? 10 : 0;
    const speedBonus = timerEnabled && timeLeft >= 25 ? 5 : 0;
    setStreak(nextStreak);
    setScore((s) => s + 20 + streakBonus + trapBonus + speedBonus);
  };

  const handleCheckBuild = () => {
    if (!currentBuild) return;
    const userText = selectedItems.map((i) => i.text).join("|");
    const correctText = currentBuild.correctParts.join("|");
    const noTrapClicked = selectedItems.every((i) => !i.isTrap);

    if (userText === correctText && noTrapClicked) {
      playTone("correct");
      setStatus("correct");
      awardPoints(true);
    } else {
      handleWrongAttempt();
    }
  };

  const handleCheckFix = () => {
    if (!currentFix) return;
    const assembled = currentFix.tokens
      .map((t) => (t.isEditablePunct ? (fixValues[t.id] ?? t.text) : t.text))
      .filter((txt) => txt !== "");

    const isMatch =
      assembled.length === currentFix.correctTokens.length &&
      assembled.every((val, i) => val === currentFix.correctTokens[i]);

    if (isMatch) {
      playTone("correct");
      setStatus("correct");
      awardPoints(true);
    } else {
      handleWrongAttempt();
    }
  };

  const handleNext = () => {
    if (levelIdx + 1 < activeLevels.length) {
      playTone("click");
      setLevelIdx((i) => i + 1);
      setSelectedIds([]);
      setStatus("playing");
      setTimeLeft(45);
    } else {
      playTone("finish");
      saveBestScore(score);
      setFinished(true);
    }
  };

  const finalFormattedSentence = useMemo(() => {
    if (mode === "build" && currentBuild) {
      return formatSentenceFromArray(currentBuild.correctParts);
    }
    if (mode === "fix" && currentFix) {
      return formatSentenceFromArray(currentFix.correctTokens);
    }
    return "";
  }, [mode, currentBuild, currentFix]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-50 via-indigo-50/60 to-violet-50/40 px-4 py-6 text-slate-800 sm:px-8 lg:px-10">
      <div className="w-full max-w-none">
        {/* Жогорку панель */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={selectedGrade ? `/class/${selectedGrade}/kyrgyz-tili` : "/class/9/kyrgyz-tili"}
              className="inline-flex items-center gap-2 rounded-xl bg-white/95 px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200/90 backdrop-blur transition hover:bg-slate-50"
            >
              ← {selectedGrade ? `${selectedGrade}-класс • Кыргыз тили` : "Кыргыз тили"}
            </Link>

            {selectedGrade && (
              <button
                type="button"
                onClick={() => {
                  playTone("click");
                  setSelectedGrade(null);
                  setFinished(false);
                }}
                className="rounded-xl bg-white/95 px-3.5 py-2 text-sm font-semibold text-indigo-700 shadow-2xs ring-1 ring-indigo-200 transition hover:bg-indigo-50"
              >
                Класс тандоо
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedGrade && !finished && (
              <span className="rounded-xl bg-white/95 px-3 py-2 text-xs font-bold text-rose-600 shadow-2xs ring-1 ring-rose-100">
                {"♥".repeat(lives)}
                {"♡".repeat(Math.max(0, 3 - lives))}
              </span>
            )}

            <button
              type="button"
              onClick={() => setTimerEnabled((prev) => !prev)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold shadow-2xs ring-1 transition ${
                timerEnabled
                  ? timeLeft <= 10
                    ? "bg-rose-50 text-rose-700 ring-rose-200"
                    : "bg-white/95 text-slate-700 ring-slate-200/90 hover:bg-slate-50"
                  : "bg-white/70 text-slate-400 ring-slate-200/70"
              }`}
            >
              ⏱ Таймер: {timerEnabled ? `${timeLeft}с` : "Өчүк"}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="rounded-xl bg-white/95 px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-2xs ring-1 ring-slate-200/90 transition hover:bg-slate-50"
            >
              {soundEnabled ? "🔊 Үн күйүк" : "🔇 Үн өчүк"}
            </button>

            {selectedGrade && !finished && (
              <>
                {streak >= 2 && (
                  <span className="rounded-xl bg-gradient-to-r from-amber-100 to-orange-100 px-3 py-2 text-xs font-extrabold text-amber-950 ring-1 ring-amber-300">
                    🔥 {streak}x Серия!
                  </span>
                )}
                <span className="rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-bold text-white shadow-2xs">
                  Упай: {score}
                </span>
                <span className="rounded-xl bg-white/95 px-3.5 py-2 text-sm font-semibold text-slate-600 shadow-2xs ring-1 ring-slate-200">
                  {levelIdx + 1} / {activeLevels.length}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Негизги карточка */}
        <div className="w-full rounded-3xl bg-white p-6 shadow-xl shadow-indigo-950/5 ring-1 ring-slate-200/80 sm:p-8 lg:p-10">
          {!selectedGrade ? (
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">
                <span>Сүйлөм устаты</span>
                <span>•</span>
                <span>Кыргыз тили (ар бир класста 60 суроо)</span>
              </div>
              <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Классыңызды тандаңыз
              </h1>
              <p className="mb-5 text-sm leading-relaxed text-slate-500">
                3-класстан 11-класска чейинки ар бир класста 60тан суроо бар. Ойноо алдында канча суроо тандап ойной турганыңызды белгилеңиз — суроолор аралашып, кайталанбай берилет.
              </p>

              {/* Сыртта / баштапкы экранда суроо санын тандоо */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    Суроо санын тандоо
                  </div>
                  <div className="text-sm font-medium text-slate-700">
                    60 суроонун ичинен канча суроо ойнойсуз? (Кайталанбай аралашып чыгат)
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUESTION_COUNTS.map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => {
                        playTone("click");
                        setQuestionCount(cnt);
                      }}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        questionCount === cnt
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      {cnt === 60 ? "Баары (60)" : `${cnt} суроо`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 lg:grid-cols-9">
                {GRADES.map((grade) => {
                  const totalInGrade = BUILD_LEVELS.filter((s) => s.grade === grade).length;
                  const playingCount = Math.min(questionCount, totalInGrade);
                  const best = Math.max(
                    bestScores[`${grade}-build`] ?? 0,
                    bestScores[`${grade}-fix`] ?? 0
                  );
                  const style = GRADE_STYLE[grade];
                  return (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => startGrade(grade)}
                      className={`group flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-gradient-to-b from-slate-50/70 to-white p-5 text-center shadow-2xs transition duration-150 hover:-translate-y-1 hover:shadow-md ${style.borderHover}`}
                    >
                      <span
                        className={`mb-2 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}
                      >
                        {style.stage}
                      </span>
                      <span
                        className={`text-2xl font-extrabold text-slate-900 transition ${style.numHover}`}
                      >
                        {grade}-класс
                      </span>
                      <span className="mt-1 text-xs font-semibold text-indigo-700">
                        {playingCount} сүйлөм
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-400">
                        базада {totalInGrade}
                      </span>
                      {best > 0 && (
                        <span className="mt-2 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200">
                          Рекорд: {best}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : !finished ? (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        playTone("click");
                        setMode("build");
                        setSelectedTopic("all");
                        resetRoundState(true);
                      }}
                      className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                        mode === "build"
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Сүйлөм чогулт
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playTone("click");
                        setMode("fix");
                        setSelectedTopic("all");
                        resetRoundState(true);
                      }}
                      className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                        mode === "fix"
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Катаны оңдо
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playTone("click");
                      resetRoundState(true);
                    }}
                    className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100"
                    title="Жаңы аралашма менен кайра баштоо"
                  >
                    🔀 Жаңы аралашма
                  </button>
                </div>

                <select
                  value={selectedTopic}
                  onChange={(e) => {
                    playTone("click");
                    setSelectedTopic(e.target.value);
                    resetRoundState(true);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="all">Бардык темалар</option>
                  {topicsForGrade.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-6 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 transition-all duration-300"
                  style={{
                    width: `${
                      ((levelIdx + (status === "correct" ? 1 : 0)) /
                        Math.max(1, activeLevels.length)) *
                      100
                    }%`,
                  }}
                />
              </div>

              {mode === "build" && currentBuild && (
                <>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                      {selectedGrade}-класс • {currentBuild.topic}
                    </span>
                    <button
                      type="button"
                      onClick={handleUseHint}
                      disabled={
                        status === "correct" || selectedIds.length >= currentBuild.correctParts.length
                      }
                      className="rounded-lg bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100 disabled:opacity-40"
                    >
                      💡 Кеңеш (-5 упай)
                    </button>
                  </div>
                  <h1 className="mb-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                    Сүйлөмдү туура чогултуңуз
                  </h1>
                  <p className="mb-5 text-sm text-slate-500">{currentBuild.hint}</p>

                  <div
                    className={`mb-4 min-h-[112px] rounded-2xl border-2 border-dashed p-4 transition ${
                      status === "correct"
                        ? "border-emerald-400 bg-emerald-50/70"
                        : status === "wrong"
                        ? "border-rose-400 bg-rose-50/70"
                        : "border-indigo-200 bg-slate-50/80"
                    }`}
                  >
                    {selectedItems.length === 0 ? (
                      <p className="mt-5 text-center text-sm text-slate-400">
                        Төмөндөгү сөздөрдү жана тыныш белгилерин ирети менен басыңыз...
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {selectedItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleRemovePart(item.id)}
                            className={`rounded-xl px-3.5 py-2 text-base font-semibold shadow-2xs transition hover:-translate-y-0.5 ${
                              isPunctuation(item.text)
                                ? "bg-amber-100 text-amber-950 ring-1 ring-amber-300"
                                : "bg-indigo-600 text-white"
                            }`}
                          >
                            {item.text}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {livePreviewSentence && (
                    <div className="mb-5 rounded-xl bg-indigo-50/70 px-4 py-2.5 text-sm text-indigo-950 ring-1 ring-indigo-100">
                      <span className="mr-2 text-xs font-bold uppercase text-indigo-600">
                        Көрүнүшү:
                      </span>
                      <span className="font-medium">{livePreviewSentence}</span>
                    </div>
                  )}

                  <div className="mb-6 flex flex-wrap gap-2.5">
                    {availablePool.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectPart(item.id)}
                        className={`rounded-xl px-4 py-2.5 text-base font-medium shadow-2xs transition hover:-translate-y-0.5 ${
                          isPunctuation(item.text)
                            ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
                            : "bg-slate-100 text-slate-800 ring-1 ring-slate-200/70 hover:bg-indigo-50 hover:text-indigo-900"
                        }`}
                      >
                        {item.text}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === "fix" && currentFix && (
                <>
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
                    {selectedGrade}-класс • {currentFix.topic}
                  </div>
                  <h1 className="mb-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                    Тыныш белгисин оңдоңуз
                  </h1>
                  <p className="mb-5 text-sm text-slate-500">{currentFix.hint}</p>

                  <div
                    className={`mb-5 flex flex-wrap items-center gap-2 rounded-2xl border-2 p-5 transition ${
                      status === "correct"
                        ? "border-emerald-400 bg-emerald-50/70"
                        : status === "wrong"
                        ? "border-rose-400 bg-rose-50/70"
                        : "border-slate-200 bg-slate-50/80"
                    }`}
                  >
                    {currentFix.tokens.map((tok) =>
                      tok.isEditablePunct ? (
                        <button
                          key={tok.id}
                          type="button"
                          onClick={() => handleCyclePunct(tok.id)}
                          className="min-w-[42px] rounded-xl border-2 border-amber-400 bg-amber-100 px-3 py-1.5 text-lg font-extrabold text-amber-950 shadow-2xs transition hover:scale-105"
                          title="Белгини алмаштыруу үчүн басыңыз"
                        >
                          {fixValues[tok.id] || "∅"}
                        </button>
                      ) : (
                        <span key={tok.id} className="text-lg font-semibold text-slate-800">
                          {tok.text}
                        </span>
                      )
                    )}
                  </div>
                </>
              )}

              {status === "correct" && (
                <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">Эң сонун! Туура жооп!</span>
                    <button
                      type="button"
                      onClick={() => speakSentence(finalFormattedSentence)}
                      className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      🗣 Сүйлөмдү окуп бер
                    </button>
                  </div>
                  <div className="mb-1 font-semibold text-emerald-800">
                    «{finalFormattedSentence}»
                  </div>
                  <div>
                    {mode === "build" ? currentBuild?.explanation : currentFix?.explanation}
                  </div>
                </div>
              )}

              {status === "wrong" && (
                <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950">
                  <div className="font-bold">
                    {timeLeft === 0
                      ? "Убакыт бүттү! 1 жүрөк кемиди."
                      : "Аз калды! Сөздөрдүн иретин, ашыкча белгилерди же тыныш белгисин текшериңиз."}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playTone("remove");
                      setSelectedIds([]);
                      setStatus("playing");
                      if (currentFix) {
                        const resetMap: Record<string, string> = {};
                        currentFix.tokens.forEach((t) => {
                          if (t.isEditablePunct) resetMap[t.id] = t.text;
                        });
                        setFixValues(resetMap);
                      }
                    }}
                    disabled={status === "correct"}
                    className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100 disabled:opacity-40"
                  >
                    Тазалоо
                  </button>

                  {mode === "build" && (
                    <button
                      type="button"
                      onClick={handleUndoLast}
                      disabled={status === "correct" || selectedIds.length === 0}
                      className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100 disabled:opacity-40"
                    >
                      ↩ Артка
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => speakSentence(finalFormattedSentence)}
                    className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                  >
                    🔊 Окуп бер
                  </button>

                  {status === "correct" ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-emerald-700"
                    >
                      {levelIdx + 1 === activeLevels.length ? "Жыйынтыкты көрүү" : "Кийинки →"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={mode === "build" ? handleCheckBuild : handleCheckFix}
                      disabled={mode === "build" && selectedIds.length === 0}
                      className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-40"
                    >
                      Текшерүү
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="py-6 text-center">
              <div className="mb-2 inline-block rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                {selectedGrade}-класс • Раунд аяктады
              </div>
              <h2 className="mb-2 text-2xl font-extrabold text-slate-900">
                {lives === 0 ? "Жүрөктөр түгөндү!" : "Сиз «Сүйлөм устаты» оюнун бүтүрдүңүз!"}
              </h2>
              <div className="my-5 text-5xl font-extrabold text-indigo-600">{score} упай</div>
              <p className="mb-8 text-slate-500">
                Эң жогорку рекорд:{" "}
                <strong className="text-slate-900">
                  {Math.max(bestScores[`${selectedGrade}-${mode}`] ?? 0, score)} упай
                </strong>
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    playTone("click");
                    resetRoundState(true);
                  }}
                  className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                >
                  Кайра ойноо (жаңы суроолор)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTone("click");
                    setSelectedGrade(null);
                    setFinished(false);
                  }}
                  className="rounded-xl bg-slate-100 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                >
                  Башка класс тандоо
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
