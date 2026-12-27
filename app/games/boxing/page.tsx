"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { createClient } from "@supabase/supabase-js";

type Team = "blue" | "red";
type Lang = "ky" | "ru";
type SubjectId =
  | "history"
  | "math"
  | "kyrgyz"
  | "geography"
  | "biology"
  | "cs"
  | "physics"
  | "chemistry"
  | "literature"
  | "english";

interface ColorOption {
  id: string;
  labelKy: string;
  labelRu: string;
  hex: number;
  swatchClass: string;
  lightHex: number;
}

const COLOR_OPTIONS: ColorOption[] = [
  { id: "blue", labelKy: "Көк", labelRu: "Синий", hex: 0x2563eb, swatchClass: "bg-blue-600", lightHex: 0x38bdf8 },
  { id: "red", labelKy: "Кызыл", labelRu: "Красный", hex: 0xdc2626, swatchClass: "bg-red-600", lightHex: 0xf87171 },
  { id: "emerald", labelKy: "Жашыл", labelRu: "Зелёный", hex: 0x059669, swatchClass: "bg-emerald-600", lightHex: 0x34d399 },
  { id: "amber", labelKy: "Сары", labelRu: "Жёлтый", hex: 0xd97706, swatchClass: "bg-amber-500", lightHex: 0xfbbf24 },
  { id: "violet", labelKy: "Кызгылт көк", labelRu: "Фиолетовый", hex: 0x7c3aed, swatchClass: "bg-violet-600", lightHex: 0xa78bfa },
  { id: "cyan", labelKy: "Бирюза", labelRu: "Бирюзовый", hex: 0x0891b2, swatchClass: "bg-cyan-600", lightHex: 0x22d3ee },
  { id: "pink", labelKy: "Мала", labelRu: "Розовый", hex: 0xdb2777, swatchClass: "bg-pink-600", lightHex: 0xf472b6 },
  { id: "slate", labelKy: "Күмүш", labelRu: "Серебро", hex: 0x94a3b8, swatchClass: "bg-slate-400", lightHex: 0xe2e8f0 },
];

interface LocalizedText {
  ky: string;
  ru: string;
}

type Question =
  | {
      id: string;
      kind: "numeric";
      q: LocalizedText;
      answer: string;
    }
  | {
      id: string;
      kind: "choice";
      q: LocalizedText;
      options: {
        ky: [string, string, string, string];
        ru: [string, string, string, string];
      };
      answerIndex: number;
    };

interface DbBoxingQuestion {
  id: string;
  subject: SubjectId;
  kind: "numeric" | "choice";
  q_ky: string;
  q_ru: string;
  answer: string | null;
  opt_ky_0: string | null;
  opt_ky_1: string | null;
  opt_ky_2: string | null;
  opt_ky_3: string | null;
  opt_ru_0: string | null;
  opt_ru_1: string | null;
  opt_ru_2: string | null;
  opt_ru_3: string | null;
  answer_index: number | null;
}

interface SubjectMeta {
  id: SubjectId;
  title: LocalizedText;
  subtitle: LocalizedText;
  badge: string;
  accent: string;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const BG_MUSIC_URL =
  "https://wmqpcnucatwokebntovi.supabase.co/storage/v1/object/sign/muzik/Boxing_Music___Workout_&_Training_Motivation_Music___Dark_Cinematic.m4a?token=eyJraWQiOiJkZjY3OWMxNS00YzBmLTQ5MmQtYWFiYS03NDEyOTQ5M2M4NDAiLCJhbGciOiJFUzI1NiJ9.eyJ1cmwiOiJtdXppay9Cb3hpbmdfTXVzaWNfX19Xb3Jrb3V0XyZfVHJhaW5pbmdfTW90aXZhdGlvbl9NdXNpY19fX0RhcmtfQ2luZW1hdGljLm00YSIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTgzNzM0ODMsImV4cCI6MjI3MTQxMzQ4M30.YIQBAxg4qEUTrBlTfwuXNyPJtiMtgiGTk9HYUInBhcJei4UcUwdNVpsKdba0wyig5iiCeP1AJHM-HNw21AK1MA";

const UI_TEXT = {
  ky: {
    backGames: "← Артка",
    backSubjects: "← Сабактар",
    brand: "Билим Булагы · Бокс-Викторина 360°",
    soundOn: "🔊 Үн күйүк",
    soundOff: "🔇 Үн өчүк",
    musicOn: "🎵 Музыка",
    musicOff: "🎵 Өчүк",
    badgeMode: "🥊 Аралаш режим: Сандык + A/B/C/D варианттар",
    title: "Бокс-Викторина",
    heroDesc:
      "Туура жооп берсеңиз атаандаштын жаны азаят, жаңылсаңыз өзүңүз сокку жейсиз. Убакыт бүтсө жаны аз команда жеңилет, же мөөнөтүнөн мурун жаны түгөнгөнү жеңилет.",
    timeLabel: "Убакыт:",
    minuteShort: "м",
    startBtn: "▶ Оюну баштоо",
    statSubjects: "Сабак",
    statBank: "Уникалдуу банк",
    statRetreat: "Качуу",
    chooseSubject: "Сабакты тандаңыз",
    perSubject: "Ар биринде 100 суроо + Supabase база",
    cardBadge: "Аралаш · База",
    playBtn: "Ойноо",
    colorModalTitle: "Командалардын атын жана түсүн тандаңыз",
    colorModalSub: "Оюн башталардан мурун 1-Команда менен 2-Команданын атын жазып, түсүн белгилеңиз.",
    teamNamePlaceholder1: "Мисалы: Ала-Тоо / 1-Команда",
    teamNamePlaceholder2: "Мисалы: Манас / 2-Команда",
    cancel: "Жабуу",
    confirmStart: "🥊 Беттешти баштоо",
    front: "Түз",
    side: "Каптал",
    top: "Үстүнөн",
    team1: "1-Команда",
    team2: "2-Команда",
    choiceTag: "Вариант",
    numericTag: "Сандык",
    submit: "✓ Алга",
    retreating: "🏃‍♂️ Жеңилген команда артка качып баратат...",
    win1Suffix: "жеңди!",
    win2Suffix: "жеңди!",
    draw: "Достук жеңди (Тең чыгуу)!",
    restart: "Кайра баштоо (жаңы суроолор)",
    otherSubject: "Башка сабак тандоо",
    loadingAnims: "3 анимация жүктөлүүдө...",
    reserve: "резерв",
    dbSource: "Базадан (Supabase)",
    localSource: "Локалдык банк",
    dbCountPrefix: "Базада",
    dbCountSuffix: "суроо",
  },
  ru: {
    backGames: "← Назад",
    backSubjects: "← Предметы",
    brand: "Билим Булагы · Бокс-Викторина 360°",
    soundOn: "🔊 Звук вкл",
    soundOff: "🔇 Звук выкл",
    musicOn: "🎵 Музыка",
    musicOff: "🎵 Выкл",
    badgeMode: "🥊 Смешанный режим: Числа + варианты A/B/C/D",
    title: "Бокс-Викторина",
    heroDesc:
      "При верном ответе у соперника падает HP, при ошибке вы получаете удар. По истечении времени проигрывает команда с меньшим HP, а при обнулении HP — досрочно.",
    timeLabel: "Время:",
    minuteShort: "м",
    startBtn: "▶ Начать игру",
    statSubjects: "Предметов",
    statBank: "Уникальный банк",
    statRetreat: "Отход",
    chooseSubject: "Выберите предмет",
    perSubject: "В каждом по 100 вопросов + Supabase",
    cardBadge: "Микс · База",
    playBtn: "Играть",
    colorModalTitle: "Введите названия и выберите цвета команд",
    colorModalSub: "Перед стартом боя укажите названия и цвета для 1-й и 2-й команд.",
    teamNamePlaceholder1: "Например: Ала-Тоо / 1-Команда",
    teamNamePlaceholder2: "Например: Манас / 2-Команда",
    cancel: "Закрыть",
    confirmStart: "🥊 Начать бой",
    front: "Прямо",
    side: "Сбоку",
    top: "Сверху",
    team1: "1-Команда",
    team2: "2-Команда",
    choiceTag: "Вариант",
    numericTag: "Число",
    submit: "✓ Ввод",
    retreating: "🏃‍♂️ Проигравшая команда отступает...",
    win1Suffix: "победила!",
    win2Suffix: "победила!",
    draw: "Ничья!",
    restart: "Начать заново (новые вопросы)",
    otherSubject: "Выбрать другой предмет",
    loadingAnims: "Загрузка 3 анимаций...",
    reserve: "резерв",
    dbSource: "Из базы (Supabase)",
    localSource: "Локальный банк",
    dbCountPrefix: "В базе",
    dbCountSuffix: "вопр.",
  },
} as const;

const SUBJECTS: SubjectMeta[] = [
  { id: "history", title: { ky: "Тарых", ru: "История" }, subtitle: { ky: "Кыргызстан жана дүйнө тарыхы", ru: "История Кыргызстана и мира" }, badge: "🏛️", accent: "from-amber-500 to-orange-600" },
  { id: "math", title: { ky: "Математика", ru: "Математика" }, subtitle: { ky: "Эсептөө, геометрия жана логика", ru: "Счёт, геометрия и логика" }, badge: "📐", accent: "from-blue-500 to-indigo-600" },
  { id: "kyrgyz", title: { ky: "Кыргыз тили", ru: "Кыргызский язык" }, subtitle: { ky: "Грамматика, фонетика жана эрежелер", ru: "Грамматика, фонетика и правила" }, badge: "📚", accent: "from-emerald-500 to-teal-600" },
  { id: "geography", title: { ky: "География", ru: "География" }, subtitle: { ky: "Материктер, өлкөлөр жана тоолор", ru: "Материки, океаны и горы" }, badge: "🌍", accent: "from-cyan-500 to-sky-600" },
  { id: "biology", title: { ky: "Биология", ru: "Биология" }, subtitle: { ky: "Өсүмдүк, жаныбар жана анатомия", ru: "Растения, животные и анатомия" }, badge: "🧬", accent: "from-lime-500 to-green-600" },
  { id: "cs", title: { ky: "Информатика", ru: "Информатика" }, subtitle: { ky: "Алгоритм, коддор жана санарип", ru: "Алгоритмы, коды и технологии" }, badge: "💻", accent: "from-violet-500 to-purple-600" },
  { id: "physics", title: { ky: "Физика", ru: "Физика" }, subtitle: { ky: "Механика, жылуулук жана электр", ru: "Механика, теплота и электричество" }, badge: "⚡", accent: "from-yellow-500 to-amber-600" },
  { id: "chemistry", title: { ky: "Химия", ru: "Химия" }, subtitle: { ky: "Элементтер жана реакциялар", ru: "Элементы и реакции" }, badge: "🧪", accent: "from-pink-500 to-rose-600" },
  { id: "literature", title: { ky: "Адабият", ru: "Литература" }, subtitle: { ky: "Эпостор, акындар жана чыгармалар", ru: "Эпосы, поэты и произведения" }, badge: "✒️", accent: "from-fuchsia-500 to-purple-600" },
  { id: "english", title: { ky: "Англис тили", ru: "Английский язык" }, subtitle: { ky: "Сөздүк, котормо жана эрежелер", ru: "Словарь, перевод и грамматика" }, badge: "🇬🇧", accent: "from-sky-500 to-blue-600" },
];

const DURATION_MINUTES = [1, 2, 3, 4, 5] as const;

type NumericSeed = { ky: string; ru: string; answer: string };
type ChoiceSeed = {
  ky: string;
  ru: string;
  optsKy: [string, string, string, string];
  optsRu: [string, string, string, string];
  answerIndex: number;
};

function normalizeTextKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function getQuestionSimilaritySignature(q: Question): string {
  const ky = normalizeTextKey(q.q.ky);
  const ru = normalizeTextKey(q.q.ru);
  const ans =
    q.kind === "numeric"
      ? `num:${normalizeTextKey(q.answer)}`
      : `choice:${q.answerIndex}:${normalizeTextKey(q.options.ky[q.answerIndex] ?? "")}`;
  return `${ky}||${ru}||${ans}`;
}

function filterSimilarQuestions(items: Question[]): Question[] {
  const seenIds = new Set<string>();
  const seenSigs = new Set<string>();
  const unique: Question[] = [];
  for (const q of items) {
    const sig = getQuestionSimilaritySignature(q);
    if (seenIds.has(q.id) || seenSigs.has(sig)) continue;
    seenIds.add(q.id);
    seenSigs.add(sig);
    unique.push(q);
  }
  return unique;
}

function mapDbQuestion(row: DbBoxingQuestion): Question | null {
  const qKy = (row.q_ky || row.q_ru || "").trim();
  const qRu = (row.q_ru || row.q_ky || "").trim();
  if (!qKy && !qRu) return null;

  if (row.kind === "numeric") {
    const ans = (row.answer ?? "").trim();
    if (!ans) return null;
    return {
      id: `db-${row.id}`,
      kind: "numeric",
      q: { ky: qKy, ru: qRu },
      answer: ans,
    };
  }

  const idx = row.answer_index ?? 0;
  const kyOpts: [string, string, string, string] = [
    row.opt_ky_0 || row.opt_ru_0 || "A",
    row.opt_ky_1 || row.opt_ru_1 || "B",
    row.opt_ky_2 || row.opt_ru_2 || "C",
    row.opt_ky_3 || row.opt_ru_3 || "D",
  ];
  const ruOpts: [string, string, string, string] = [
    row.opt_ru_0 || row.opt_ky_0 || "A",
    row.opt_ru_1 || row.opt_ky_1 || "B",
    row.opt_ru_2 || row.opt_ky_2 || "C",
    row.opt_ru_3 || row.opt_ky_3 || "D",
  ];

  return {
    id: `db-${row.id}`,
    kind: "choice",
    q: { ky: qKy, ru: qRu },
    options: { ky: kyOpts, ru: ruOpts },
    answerIndex: Math.max(0, Math.min(3, idx)),
  };
}

async function fetchSubjectQuestionsFromDb(subject: SubjectId): Promise<Question[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("boxing_questions")
    .select(
      "id,subject,kind,q_ky,q_ru,answer,opt_ky_0,opt_ky_1,opt_ky_2,opt_ky_3,opt_ru_0,opt_ru_1,opt_ru_2,opt_ru_3,answer_index"
    )
    .eq("subject", subject)
    .eq("is_active", true);

  if (error || !data) return [];
  return filterSimilarQuestions(
    (data as DbBoxingQuestion[])
      .map(mapDbQuestion)
      .filter((q): q is Question => q !== null)
  );
}

function buildVerified100Bank(subject: SubjectId): Question[] {
  if (subject === "math") {
    const items: Question[] = [];
    for (let i = 1; i <= 25; i++) {
      const a = 12 + i * 7;
      const b = 5 + ((i * 3) % 29);
      items.push({
        id: `math-add-${i}`,
        kind: "numeric",
        q: { ky: `${a} + ${b} = ?`, ru: `${a} + ${b} = ?` },
        answer: String(a + b),
      });
    }
    for (let i = 1; i <= 15; i++) {
      const a = 120 + i * 9;
      const b = 20 + i * 4;
      items.push({
        id: `math-sub-${i}`,
        kind: "numeric",
        q: { ky: `${a} − ${b} = ?`, ru: `${a} − ${b} = ?` },
        answer: String(a - b),
      });
    }
    const mathChoices: ChoiceSeed[] = [
      { ky: "Үч бурчтуктун канча жагы бар?", ru: "Сколько сторон у треугольника?", optsKy: ["3", "4", "5", "6"], optsRu: ["3", "4", "5", "6"], answerIndex: 0 },
      { ky: "Тик бурчтуктун аянтын табуу формуласы?", ru: "Формула площади прямоугольника?", optsKy: ["a × b", "2(a + b)", "a + b", "a²"], optsRu: ["a × b", "2(a + b)", "a + b", "a²"], answerIndex: 0 },
      { ky: "Квадраттын периметринин формуласы?", ru: "Формула периметра квадрата?", optsKy: ["4a", "a²", "2a", "a/4"], optsRu: ["4a", "a²", "2a", "a/4"], answerIndex: 0 },
      { ky: "Түз бурчтун градустук чени?", ru: "Градусная мера прямого угла?", optsKy: ["90°", "45°", "180°", "360°"], optsRu: ["90°", "45°", "180°", "360°"], answerIndex: 0 },
      { ky: "1 метрде канча сантиметр бар?", ru: "Сколько сантиметров в 1 метре?", optsKy: ["100", "10", "1000", "50"], optsRu: ["100", "10", "1000", "50"], answerIndex: 0 },
    ];
    mathChoices.forEach((c, idx) => {
      items.push({
        id: `math-c-${idx + 1}`,
        kind: "choice",
        q: { ky: c.ky, ru: c.ru },
        options: { ky: c.optsKy, ru: c.optsRu },
        answerIndex: c.answerIndex,
      });
    });
    return filterSimilarQuestions(items).slice(0, 100);
  }

  const numMap: Record<Exclude<SubjectId, "math">, NumericSeed[]> = {
    history: [
      { ky: "КР Эгемендүүлүк алган жыл?", ru: "Год независимости КР?", answer: "1991" },
      { ky: "Кыргыз сому кирген жыл?", ru: "Год введения кыргызского сома?", answer: "1993" },
      { ky: "Талас салгылашы кайсы кылымда (сан)?", ru: "В каком веке произошла Таласская битва (число)?", answer: "8" },
    ],
    kyrgyz: [{ ky: "Кыргыз алфавитинде канча тамга бар?", ru: "Сколько букв в кыргызском алфавите?", answer: "36" }],
    geography: [{ ky: "Жер шарында канча материк бар?", ru: "Сколько материков на Земле?", answer: "6" }],
    biology: [{ ky: "Адамдын жүрөгү канча камералуу?", ru: "Сколько камер в сердце человека?", answer: "4" }],
    cs: [{ ky: "1 байтта канча бит бар?", ru: "Сколько бит в 1 байте?", answer: "8" }],
    physics: [{ ky: "Суунун кайнар температурасы (°C)?", ru: "Температура кипения воды (°C)?", answer: "100" }],
    chemistry: [{ ky: "Суутек атомунун катар номери?", ru: "Порядковый номер водорода?", answer: "1" }],
    literature: [{ ky: "«Манас» трилогиясында канча бөлүк?", ru: "Сколько частей в трилогии «Манас»?", answer: "3" }],
    english: [{ ky: "How many letters are in the English alphabet?", ru: "Сколько букв в английском алфавите?", answer: "26" }],
  };

  const baseChoiceMap: Record<Exclude<SubjectId, "math">, ChoiceSeed[]> = {
    history: [
      { ky: "Кыргызстандын биринчи борбору кайсы шаар болгон?", ru: "Какой город был первой столицей?", optsKy: ["Ош", "Ташкент", "Бишкек", "Нарын"], optsRu: ["Ош", "Ташкент", "Бишкек", "Нарын"], answerIndex: 1 },
    ],
    kyrgyz: [
      { ky: "«Китеп» — кайсы сөз түркүмү?", ru: "«Китеп» — какая часть речи?", optsKy: ["Зат атооч", "Сын атооч", "Этиш", "Тактооч"], optsRu: ["Существительное", "Прилагательное", "Глагол", "Наречие"], answerIndex: 0 },
    ],
    geography: [
      { ky: "Дүйнөдөгү эң терең көл?", ru: "Самое глубокое озеро мира?", optsKy: ["Байкал", "Ысык-Көл", "Виктория", "Титикака"], optsRu: ["Байкал", "Иссык-Куль", "Виктория", "Титикака"], answerIndex: 0 },
    ],
    biology: [
      { ky: "Фотосинтез кайда жүрөт?", ru: "Где идёт фотосинтез?", optsKy: ["Хлоропласт", "Митохондрия", "Ядро", "Рибосома"], optsRu: ["Хлоропласт", "Митохондрия", "Ядро", "Рибосома"], answerIndex: 0 },
    ],
    cs: [
      { ky: "CPU эмнени билдирет?", ru: "Что такое CPU?", optsKy: ["Процессор", "Монитор", "Клавиатура", "Батарея"], optsRu: ["Процессор", "Монитор", "Клавиатура", "Батарея"], answerIndex: 0 },
    ],
    physics: [
      { ky: "Күчтүн СИ бирдиги?", ru: "Единица силы в СИ?", optsKy: ["Ньютон", "Ватт", "Вольт", "Ом"], optsRu: ["Ньютон", "Ватт", "Вольт", "Ом"], answerIndex: 0 },
    ],
    chemistry: [
      { ky: "H2O эмненин формуласы?", ru: "Формула чего — H2O?", optsKy: ["Суу", "Туз", "Кычкылтек", "Көмүр"], optsRu: ["Вода", "Соль", "Кислород", "Углерод"], answerIndex: 0 },
    ],
    literature: [
      { ky: "«Кылым карытар бир күн» автору?", ru: "Автор «И дольше века длится день»?", optsKy: ["Ч. Айтматов", "Т. Сыдыкбеков", "А. Осмонов", "К. Тыныстанов"], optsRu: ["Ч. Айтматов", "Т. Сыдыкбеков", "А. Осмонов", "К. Тыныстанов"], answerIndex: 0 },
    ],
    english: [
      { ky: "Translate: 'Book'", ru: "Перевод: 'Book'", optsKy: ["Китеп", "Калем", "Үй", "Суу"], optsRu: ["Книга", "Ручка", "Дом", "Вода"], answerIndex: 0 },
    ],
  };

  const out: Question[] = [];
  numMap[subject].forEach((n, idx) => {
    out.push({ id: `${subject}-n-${idx + 1}`, kind: "numeric", q: { ky: n.ky, ru: n.ru }, answer: n.answer });
  });
  baseChoiceMap[subject].forEach((c, idx) => {
    out.push({
      id: `${subject}-c-${idx + 1}`,
      kind: "choice",
      q: { ky: c.ky, ru: c.ru },
      options: { ky: c.optsKy, ru: c.optsRu },
      answerIndex: c.answerIndex,
    });
  });
  return filterSimilarQuestions(out).slice(0, 100);
}

const QUESTION_BANKS: Record<SubjectId, Question[]> = {
  history: buildVerified100Bank("history"),
  math: buildVerified100Bank("math"),
  kyrgyz: buildVerified100Bank("kyrgyz"),
  geography: buildVerified100Bank("geography"),
  biology: buildVerified100Bank("biology"),
  cs: buildVerified100Bank("cs"),
  physics: buildVerified100Bank("physics"),
  chemistry: buildVerified100Bank("chemistry"),
  literature: buildVerified100Bank("literature"),
  english: buildVerified100Bank("english"),
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function splitIntoDecks(pool: Question[], count: number): [Question[], Question[]] {
  const shuffled = shuffleArray(filterSimilarQuestions(pool));
  if (shuffled.length === 0) return [[], []];
  if (shuffled.length === 1) return [shuffled, shuffled];
  const blue = shuffled.slice(0, Math.min(count, shuffled.length));
  const redShuffled = shuffleArray(shuffled);
  const red = redShuffled.slice(0, Math.min(count, redShuffled.length));
  return [blue, red];
}

function pickNonRepeatingPair(subject: SubjectId, count: number): [Question[], Question[]] {
  const bank = filterSimilarQuestions(QUESTION_BANKS[subject]);
  const sessionKey = `bilim_boxing_used_${subject}`;
  let usedIds: string[] = [];

  if (typeof window !== "undefined") {
    try {
      const rawIds = window.sessionStorage.getItem(sessionKey);
      if (rawIds) usedIds = JSON.parse(rawIds) as string[];
    } catch {
      usedIds = [];
    }
  }

  let freshPool = bank.filter((item) => !usedIds.includes(item.id));
  if (freshPool.length < count * 2) {
    usedIds = [];
    freshPool = [...bank];
  }

  const [safeBlue, safeRed] = splitIntoDecks(freshPool, count);

  const nextUsedIds = Array.from(
    new Set([...usedIds, ...safeBlue.map((c) => c.id), ...safeRed.map((c) => c.id)])
  );

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(sessionKey, JSON.stringify(nextUsedIds));
    } catch {
      // ignore
    }
  }

  return [safeBlue, safeRed];
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const PUNCH_MODEL_URLS = [
  "/games/boxing/Punching-Bag.fbx",
  "/games/boxing/Punching%20Bag.fbx",
  "/games/boxing/punching-bag.fbx",
];

const IDLE_MODEL_URLS = [
  "/games/boxing/Short-Left-Side-Step2.fbx",
  "/games/boxing/short-left-side-step.fbx",
];

const LOSE_MODEL_URLS = [
  "/games/boxing/Backward-Walking-Turn.fbx",
  "/games/boxing/Backward%20Walking%20Turn.fbx",
];

const BASE_X = 1.25;
const FIGHTER_HEIGHT = 2.45;

function createFighterHpSprite(label: string, colorHex: number): {
  sprite: THREE.Sprite;
  update: (hp: number) => void;
  dispose: () => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.55, 0.39, 1);

  const hexCss = `#${colorHex.toString(16).padStart(6, "0")}`;

  const update = (hp: number) => {
    if (!ctx) return;
    const clamped = Math.max(0, Math.min(100, hp));
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
    ctx.beginPath();
    ctx.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 12);
    ctx.fill();

    ctx.strokeStyle = hexCss;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 17px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, 18, 29);

    ctx.textAlign = "right";
    ctx.fillStyle = "#fde047";
    ctx.fillText(`${clamped} HP`, canvas.width - 18, 29);

    const barX = 18;
    const barY = 38;
    const barW = canvas.width - 36;
    const barH = 12;
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(barX, barY, barW, barH);

    ctx.fillStyle = clamped > 35 ? "#facc15" : "#ef4444";
    ctx.fillRect(barX, barY, (barW * clamped) / 100, barH);

    texture.needsUpdate = true;
  };

  update(100);
  return {
    sprite,
    update,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}

function getAudioContext(muted: boolean): AudioContext | null {
  if (typeof window === "undefined" || muted) return null;
  const w = window as unknown as { __bilimBoxingCtx?: AudioContext };
  if (!w.__bilimBoxingCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    w.__bilimBoxingCtx = new AudioCtx();
  }
  if (w.__bilimBoxingCtx.state === "suspended") {
    w.__bilimBoxingCtx.resume().catch(() => {});
  }
  return w.__bilimBoxingCtx;
}

function createImpactBus(c: AudioContext): DynamicsCompressorNode {
  const comp = c.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-10, c.currentTime);
  comp.knee.setValueAtTime(18, c.currentTime);
  comp.ratio.setValueAtTime(6, c.currentTime);
  comp.attack.setValueAtTime(0.002, c.currentTime);
  comp.release.setValueAtTime(0.16, c.currentTime);
  comp.connect(c.destination);
  return comp;
}

function playWhoosh(muted: boolean) {
  const c = getAudioContext(muted);
  if (!c) return;
  const now = c.currentTime;
  const dur = 0.16;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);

  const src = c.createBufferSource();
  src.buffer = buf;

  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(750, now);
  bp.frequency.exponentialRampToValueAtTime(2800, now + dur);
  bp.Q.value = 1.4;

  const g = c.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.75, now + 0.025);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);

  const bus = createImpactBus(c);
  src.connect(bp);
  bp.connect(g);
  g.connect(bus);
  src.start(now);
}

function playHit(muted: boolean) {
  const c = getAudioContext(muted);
  if (!c) return;
  const now = c.currentTime;
  const bus = createImpactBus(c);

  const osc = c.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);

  const g = c.createGain();
  g.gain.setValueAtTime(1.0, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

  osc.connect(g);
  g.connect(bus);
  osc.start(now);
  osc.stop(now + 0.27);
}

function playCheer(muted: boolean, intensity = 1) {
  const c = getAudioContext(muted);
  if (!c) return;
  const now = c.currentTime;
  const dur = 0.85;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);

  const src = c.createBufferSource();
  src.buffer = buf;

  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(800, now);
  bp.frequency.linearRampToValueAtTime(1350, now + 0.25);
  bp.Q.value = 0.7;

  const g = c.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.12);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(bp);
  bp.connect(g);
  g.connect(c.destination);
  src.start(now);
}

function playWrong(muted: boolean) {
  const c = getAudioContext(muted);
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(200, now);
  osc.frequency.linearRampToValueAtTime(115, now + 0.18);

  const g = c.createGain();
  g.gain.setValueAtTime(0.28, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

  osc.connect(g);
  g.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.21);
}

function playWin(muted: boolean) {
  const c = getAudioContext(muted);
  if (!c) return;
  playCheer(muted, 1.3);
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const now = c.currentTime + i * 0.11;
    const osc = c.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    const g = c.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  });
}

function createFallbackFighter(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.75, 6, 12), bodyMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), bodyMat);
  head.position.y = 1.92;
  head.castShadow = true;
  g.add(head);

  const leftGlove = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), gloveMat);
  leftGlove.position.set(0.45, 1.35, 0.25);
  g.add(leftGlove);

  const rightGlove = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), gloveMat);
  rightGlove.position.set(0.45, 1.15, -0.25);
  g.add(rightGlove);

  return g;
}

function applyTeamColor(root: THREE.Object3D, hexColor: number) {
  const target = new THREE.Color(hexColor);
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const tintMat = (mat: THREE.Material) => {
      const cloned = mat.clone();
      if ("color" in cloned && cloned.color instanceof THREE.Color) {
        cloned.color.copy(target);
      }
      cloned.needsUpdate = true;
      return cloned;
    };

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(tintMat);
    } else if (mesh.material) {
      mesh.material = tintMat(mesh.material);
    }
  });
}

function normalizeToHeight(obj: THREE.Object3D, targetHeight: number) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0.001) obj.scale.multiplyScalar(targetHeight / size.y);
  const fitted = new THREE.Box3().setFromObject(obj);
  obj.position.y -= fitted.min.y;
}

function sanitizeClip(clip: THREE.AnimationClip) {
  const cloned = clip.clone();
  cloned.tracks = cloned.tracks.filter((tr) => !tr.name.endsWith(".position"));
  return cloned;
}

interface SpectatorItem {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  phase: number;
  baseY: number;
}

function buildBoxingRing(scene: THREE.Scene, blueHex: number, redHex: number): SpectatorItem[] {
  const ringGroup = new THREE.Group();
  const spectators: SpectatorItem[] = [];

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(28, 48),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.95;
  floor.receiveShadow = true;
  ringGroup.add(floor);

  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.9, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 })
  );
  platform.position.y = -0.45;
  platform.receiveShadow = true;
  platform.castShadow = true;
  ringGroup.add(platform);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(7.72, 0.14, 7.72),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  trim.position.y = -0.02;
  ringGroup.add(trim);

  const corners: [number, number, number][] = [
    [-3.55, -3.55, blueHex],
    [3.55, -3.55, redHex],
    [-3.55, 3.55, 0xf8fafc],
    [3.55, 3.55, 0xf8fafc],
  ];

  corners.forEach(([x, z, col]) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 2.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
    );
    post.position.set(x, 1.05, z);
    post.castShadow = true;
    ringGroup.add(post);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 1.55, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
    );
    pad.position.set(x, 1.05, z);
    ringGroup.add(pad);
  });

  const ropeHeights = [0.65, 1.15, 1.65];
  const ropeColors = [redHex, 0xf8fafc, blueHex];
  const ropeMat = ropeColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.2 })
  );

  ropeHeights.forEach((h, idx) => {
    const mat = ropeMat[idx];
    const sides: [number, number, number, number, number][] = [
      [0, h, -3.55, 7.1, 0],
      [0, h, 3.55, 7.1, 0],
      [-3.55, h, 0, 7.1, Math.PI / 2],
      [3.55, h, 0, 7.1, Math.PI / 2],
    ];
    sides.forEach(([x, y, z, len, rotY]) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 10), mat);
      rope.position.set(x, y, z);
      rope.rotation.z = Math.PI / 2;
      rope.rotation.y = rotY;
      ringGroup.add(rope);
    });
  });

  const palette = [blueHex, redHex, 0xf59e0b, 0x10b981, 0xa855f7, 0xe2e8f0];
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
  const armGeo = new THREE.BoxGeometry(0.14, 0.55, 0.14);
  const bodyGeo = new THREE.BoxGeometry(0.52, 0.78, 0.34);
  const headGeo = new THREE.SphereGeometry(0.2, 10, 10);

  const count = 64;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const row = i % 2;
    const radius = 10.6 + row * 1.35;
    const baseY = -0.15 + row * 0.45;

    const person = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({
      color: palette[i % palette.length],
      roughness: 0.75,
    });

    const torso = new THREE.Mesh(bodyGeo, shirtMat);
    torso.position.y = 0.39;
    person.add(torso);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 0.96;
    person.add(head);

    const leftArm = new THREE.Mesh(armGeo, shirtMat);
    leftArm.position.set(-0.36, 0.72, 0);
    person.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, shirtMat);
    rightArm.position.set(0.36, 0.72, 0);
    person.add(rightArm);

    person.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
    person.lookAt(0, baseY + 0.5, 0);
    ringGroup.add(person);

    spectators.push({ group: person, leftArm, rightArm, phase: i * 0.55, baseY });
  }

  scene.add(ringGroup);
  return spectators;
}

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

function TeamOverlayPanel({
  title,
  lang,
  color,
  question,
  stepLabel,
  input,
  disabled,
  onDigit,
  onClear,
  onSubmitNumeric,
  onSelectChoice,
}: {
  title: string;
  lang: Lang;
  tone: Team;
  color: ColorOption;
  hp: number;
  question: Question | undefined;
  stepLabel: string;
  input: string;
  disabled: boolean;
  onDigit: (d: string) => void;
  onClear: () => void;
  onSubmitNumeric: () => void;
  onSelectChoice: (idx: number) => void;
}) {
  const isChoice = question?.kind === "choice";
  const t = UI_TEXT[lang];
  const hexCss = `#${color.hex.toString(16).padStart(6, "0")}`;

  return (
    <div
      style={{ borderColor: `${hexCss}88` }}
      className="pointer-events-auto flex w-full max-w-[360px] sm:w-[270px] lg:w-[244px] xl:w-[268px] shrink-0 flex-col rounded-2xl border backdrop-blur-md shadow-2xl overflow-hidden bg-slate-950/88 touch-manipulation"
    >
      <div style={{ backgroundColor: `${hexCss}e6` }} className="px-3 py-2 text-white">
        <div className="flex items-center justify-between gap-2 text-xs md:text-sm font-black">
          <span className="truncate">{title}</span>
        </div>
      </div>

      <div className="p-2 flex flex-col gap-1.5">
        <div className="flex items-center justify-between px-1 text-[11px] font-bold text-slate-300">
          <span>{isChoice ? t.choiceTag : t.numericTag}</span>
          <span>{stepLabel}</span>
        </div>

        <div
          style={{ borderColor: `${hexCss}55` }}
          className="min-h-[58px] flex items-center justify-center rounded-xl border bg-slate-900/90 p-2 text-center text-xs md:text-[13px] font-bold text-slate-100 leading-snug"
        >
          {question?.q?.[lang] ?? (lang === "ky" ? "Суроо жүктөлүүдө..." : "Загрузка вопроса...")}
        </div>

        {isChoice && question ? (
          <div className="grid grid-cols-1 gap-1.5 pt-0.5">
            {question.options[lang].map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={() => onSelectChoice(idx)}
                style={{ borderColor: `${hexCss}66` }}
                className="flex items-center gap-2 rounded-xl border bg-slate-900/95 hover:bg-slate-800 px-2.5 py-2.5 lg:py-2 text-left text-xs font-bold text-white transition active:scale-95 cursor-pointer disabled:opacity-50 touch-manipulation"
              >
                <span
                  style={{ backgroundColor: hexCss }}
                  className="flex h-6 w-6 lg:h-5 lg:w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-black"
                >
                  {OPTION_LABELS[idx]}
                </span>
                <span className="leading-tight">{opt}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="h-9 flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-base font-black text-white">
              {input || "—"}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={disabled}
                  onClick={() => onDigit(d)}
                  className="rounded-lg bg-slate-800/95 py-2.5 lg:py-1.5 text-sm font-black text-white hover:bg-slate-700 active:scale-95 cursor-pointer disabled:opacity-50 touch-manipulation"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                disabled={disabled}
                onClick={onClear}
                className="rounded-lg bg-rose-900/85 py-2.5 lg:py-1.5 text-sm font-black text-rose-200 active:scale-95 cursor-pointer disabled:opacity-50 touch-manipulation"
              >
                C
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onDigit("0")}
                className="rounded-lg bg-slate-800/95 py-2.5 lg:py-1.5 text-sm font-black text-white hover:bg-slate-700 active:scale-95 cursor-pointer disabled:opacity-50 touch-manipulation"
              >
                0
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={onSubmitNumeric}
                style={{ backgroundColor: hexCss }}
                className="rounded-lg py-2.5 lg:py-1.5 text-xs font-black text-white active:scale-95 cursor-pointer disabled:opacity-50 touch-manipulation"
              >
                {t.submit}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function BoxingQuizPage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(false);
  const musicEnabledRef = useRef(true);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const cameraPresetRef = useRef<((preset: "front" | "side" | "top") => void) | null>(null);
  const retreatTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const matchTimerRef = useRef<number | null>(null);
  const effectTimersRef = useRef<number[]>([]);

  const hpSpritesRef = useRef<{
    blueUpdate: ((hp: number) => void) | null;
    redUpdate: ((hp: number) => void) | null;
  }>({ blueUpdate: null, redUpdate: null });

  const actionStateRef = useRef<{
    blueAttack: number;
    redAttack: number;
    blueHit: number;
    redHit: number;
    bluePunchTrigger: number;
    redPunchTrigger: number;
    blueHitTrigger: number;
    redHitTrigger: number;
    loser: Team | null;
    retreating: boolean;
    crowdHype: number;
  }>({
    blueAttack: 0,
    redAttack: 0,
    blueHit: 0,
    redHit: 0,
    bluePunchTrigger: 0,
    redPunchTrigger: 0,
    blueHitTrigger: 0,
    redHitTrigger: 0,
    loser: null,
    retreating: false,
    crowdHype: 0,
  });

  const [lang, setLang] = useState<Lang>("ky");
  const [screen, setScreen] = useState<"lobby" | "arena">("lobby");
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>("history");
  const [, setQuestionSource] = useState<"db" | "local">("local");
  const [dbCounts, setDbCounts] = useState<Partial<Record<SubjectId, number>>>({});
  const [durationMinutes, setDurationMinutes] = useState<number>(2);
  const [secondsLeft, setSecondsLeft] = useState<number>(120);

  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [pendingSubject, setPendingSubject] = useState<SubjectId>("history");
  const [team1Name, setTeam1Name] = useState<string>("1-Команда");
  const [team2Name, setTeam2Name] = useState<string>("2-Команда");
  const [team1ColorId, setTeam1ColorId] = useState<string>("blue");
  const [team2ColorId, setTeam2ColorId] = useState<string>("red");

  const [blueDeck, setBlueDeck] = useState<Question[]>([]);
  const [redDeck, setRedDeck] = useState<Question[]>([]);
  const [blueIdx, setBlueIdx] = useState(0);
  const [redIdx, setRedIdx] = useState(0);

  const [blueHp, setBlueHp] = useState(100);
  const [redHp, setRedHp] = useState(100);
  const blueHpRef = useRef(100);
  const redHpRef = useRef(100);

  const [blueInput, setBlueInput] = useState("");
  const [redInput, setRedInput] = useState("");
  const [winner, setWinner] = useState<Team | "draw" | null>(null);
  const winnerRef = useRef<Team | "draw" | null>(null);
  const [retreatSecondsLeft, setRetreatSecondsLeft] = useState<number | null>(null);
  const retreatSecondsLeftRef = useRef<number | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const autoOrbitRef = useRef(false);

  const t = UI_TEXT[lang];
  const team1Color = COLOR_OPTIONS.find((c) => c.id === team1ColorId) ?? COLOR_OPTIONS[0];
  const team2Color = COLOR_OPTIONS.find((c) => c.id === team2ColorId) ?? COLOR_OPTIONS[1];
  const displayTeam1Name = team1Name.trim() || t.team1;
  const displayTeam2Name = team2Name.trim() || t.team2;

  const handleBackOneStep = useCallback(() => {
    if (typeof window !== "undefined") {
      const sameOriginRef =
        document.referrer && document.referrer.startsWith(window.location.origin);
      if (window.history.length > 1 || sameOriginRef) {
        router.back();
        return;
      }
    }
    router.replace("/");
  }, [router]);

  useEffect(() => {
    hpSpritesRef.current.blueUpdate?.(blueHp);
  }, [blueHp]);

  useEffect(() => {
    hpSpritesRef.current.redUpdate?.(redHp);
  }, [redHp]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    Promise.all(
      SUBJECTS.map(async (subj) => {
        const { count, error } = await supabase
          .from("boxing_questions")
          .select("id", { count: "exact", head: true })
          .eq("subject", subj.id)
          .eq("is_active", true);

        return { id: subj.id, count: error ? 0 : count ?? 0 };
      })
    ).then((results) => {
      if (!active) return;
      const counts: Partial<Record<SubjectId, number>> = {};
      for (const row of results) {
        counts[row.id] = row.count;
      }
      setDbCounts(counts);
    });

    return () => {
      active = false;
    };
  }, []);

  const openColorPickerForSubject = useCallback((subject: SubjectId) => {
    setPendingSubject(subject);
    setColorPickerOpen(true);
  }, []);

  const handleSelectTeam1Color = useCallback((id: string) => {
    setTeam1ColorId(id);
    setTeam2ColorId((prev) => {
      if (prev !== id) return prev;
      const fallback = COLOR_OPTIONS.find((c) => c.id !== id);
      return fallback ? fallback.id : prev;
    });
  }, []);

  const handleSelectTeam2Color = useCallback((id: string) => {
    setTeam2ColorId(id);
    setTeam1ColorId((prev) => {
      if (prev !== id) return prev;
      const fallback = COLOR_OPTIONS.find((c) => c.id !== id);
      return fallback ? fallback.id : prev;
    });
  }, []);

  const syncBgMusic = useCallback((shouldPlay: boolean) => {
    if (typeof window === "undefined") return;
    if (!bgAudioRef.current) {
      const audio = new Audio(BG_MUSIC_URL);
      audio.loop = true;
      audio.volume = 0.28;
      audio.preload = "auto";
      bgAudioRef.current = audio;
    }
    const audio = bgAudioRef.current;
    audio.muted = mutedRef.current;
    if (shouldPlay && musicEnabledRef.current) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, []);

  useEffect(() => {
    return () => {
      bgAudioRef.current?.pause();
      bgAudioRef.current = null;
    };
  }, []);

  const clearAllTimers = useCallback(() => {
    if (retreatTimerRef.current !== null) {
      window.clearTimeout(retreatTimerRef.current);
      retreatTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (matchTimerRef.current !== null) {
      window.clearInterval(matchTimerRef.current);
      matchTimerRef.current = null;
    }
    for (const id of effectTimersRef.current) {
      window.clearTimeout(id);
    }
    effectTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  useEffect(() => {
    const [bDeck, rDeck] = pickNonRepeatingPair("history", 50);
    setBlueDeck(bDeck);
    setRedDeck(rDeck);
  }, []);

  const triggerMatchEnd = useCallback(
    (result: Team | "draw", loserTeam: Team | null) => {
      if (winnerRef.current !== null || retreatSecondsLeftRef.current !== null) return;
      if (matchTimerRef.current !== null) {
        window.clearInterval(matchTimerRef.current);
        matchTimerRef.current = null;
      }

      winnerRef.current = result;
      setWinner(result);
      setShowResultModal(false);
      actionStateRef.current.loser = loserTeam;
      actionStateRef.current.retreating = loserTeam !== null;
      playWin(mutedRef.current);

      if (loserTeam === null) {
        setShowResultModal(true);
        return;
      }

      retreatSecondsLeftRef.current = 5;
      setRetreatSecondsLeft(5);
      countdownIntervalRef.current = window.setInterval(() => {
        setRetreatSecondsLeft((prev) => {
          if (prev === null || prev <= 1) return 0;
          return prev - 1;
        });
      }, 1000);

      retreatTimerRef.current = window.setTimeout(() => {
        if (retreatTimerRef.current !== null) {
          window.clearTimeout(retreatTimerRef.current);
          retreatTimerRef.current = null;
        }
        if (countdownIntervalRef.current !== null) {
          window.clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
        retreatSecondsLeftRef.current = null;
        actionStateRef.current.retreating = false;
        setRetreatSecondsLeft(null);
        setShowResultModal(true);
      }, 5000);
    },
    []
  );

  const startMatch = useCallback(
    async (subject: SubjectId, minutes: number) => {
      clearAllTimers();
      const dbPool = await fetchSubjectQuestionsFromDb(subject);
      let bDeck: Question[];
      let rDeck: Question[];

      if (dbPool.length > 0) {
        setDbCounts((prev) => ({ ...prev, [subject]: dbPool.length }));
        [bDeck, rDeck] = splitIntoDecks(dbPool, 50);
        setQuestionSource("db");
      } else {
        [bDeck, rDeck] = pickNonRepeatingPair(subject, 50);
        setQuestionSource("local");
      }

      const totalSec = minutes * 60;

      setColorPickerOpen(false);
      setSelectedSubject(subject);
      setDurationMinutes(minutes);
      setSecondsLeft(totalSec);
      setBlueDeck(bDeck);
      setRedDeck(rDeck);
      setBlueIdx(0);
      setRedIdx(0);
      setBlueHp(100);
      setRedHp(100);
      blueHpRef.current = 100;
      redHpRef.current = 100;
      setBlueInput("");
      setRedInput("");
      winnerRef.current = null;
      retreatSecondsLeftRef.current = null;
      setWinner(null);
      setRetreatSecondsLeft(null);
      setShowResultModal(false);
      actionStateRef.current.loser = null;
      actionStateRef.current.retreating = false;
      setScreen("arena");
      syncBgMusic(true);
      playWhoosh(mutedRef.current);

      matchTimerRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            if (matchTimerRef.current !== null) {
              window.clearInterval(matchTimerRef.current);
              matchTimerRef.current = null;
            }
            const bHp = blueHpRef.current;
            const rHp = redHpRef.current;
            if (bHp > rHp) triggerMatchEnd("blue", "red");
            else if (rHp > bHp) triggerMatchEnd("red", "blue");
            else triggerMatchEnd("draw", null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [clearAllTimers, syncBgMusic, triggerMatchEnd]
  );

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (bgAudioRef.current) bgAudioRef.current.muted = next;
      if (!next) playWhoosh(false);
      return next;
    });
  };

  const toggleMusic = () => {
    setMusicEnabled((prev) => {
      const next = !prev;
      musicEnabledRef.current = next;
      syncBgMusic(next && screen === "arena");
      return next;
    });
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && rootRef.current) {
        await rootRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (screen !== "arena") {
      syncBgMusic(false);
      return;
    }
    syncBgMusic(true);

    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.03);

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      120
    );
    camera.position.set(0, 2.15, 5.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.2, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.0;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.update();

    cameraPresetRef.current = (preset) => {
      if (preset === "front") camera.position.set(0, 2.15, 5.4);
      if (preset === "side") camera.position.set(5.8, 2.1, 0);
      if (preset === "top") camera.position.set(0, 7.6, 3.2);
      controls.target.set(0, 1.2, 0);
      controls.update();
    };

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.85));
    const mainSpot = new THREE.DirectionalLight(0xffffff, 1.55);
    mainSpot.position.set(4, 9, 5);
    mainSpot.castShadow = true;
    scene.add(mainSpot);

    const rimLight = new THREE.PointLight(team1Color.lightHex, 2.2, 18);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    const redLight = new THREE.PointLight(team2Color.lightHex, 2.2, 18);
    redLight.position.set(5, 4, 4);
    scene.add(redLight);

    const spectators = buildBoxingRing(scene, team1Color.hex, team2Color.hex);

    const hitFlashGeo = new THREE.SphereGeometry(0.42, 14, 14);
    const hitFlashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 });
    const hitFlash = new THREE.Mesh(hitFlashGeo, hitFlashMat);
    hitFlash.position.set(0, 1.55, 0.15);
    scene.add(hitFlash);

    const blueGroup = new THREE.Group();
    const redGroup = new THREE.Group();
    blueGroup.position.set(-BASE_X, 0, 0);
    redGroup.position.set(BASE_X, 0, 0);
    blueGroup.rotation.y = Math.PI / 2;
    redGroup.rotation.y = -Math.PI / 2;
    scene.add(blueGroup, redGroup);

    const blueHpHud = createFighterHpSprite(displayTeam1Name, team1Color.hex);
    const redHpHud = createFighterHpSprite(displayTeam2Name, team2Color.hex);
    blueHpHud.sprite.position.set(-BASE_X, FIGHTER_HEIGHT + 0.42, 0);
    redHpHud.sprite.position.set(BASE_X, FIGHTER_HEIGHT + 0.42, 0);
    scene.add(blueHpHud.sprite, redHpHud.sprite);
    hpSpritesRef.current = {
      blueUpdate: (hp) => blueHpHud.update(hp),
      redUpdate: (hp) => redHpHud.update(hp),
    };
    blueHpHud.update(blueHpRef.current);
    redHpHud.update(redHpRef.current);

    let blueMixer: THREE.AnimationMixer | null = null;
    let redMixer: THREE.AnimationMixer | null = null;

    let blueIdleAction: THREE.AnimationAction | null = null;
    let redIdleAction: THREE.AnimationAction | null = null;
    let bluePunchAction: THREE.AnimationAction | null = null;
    let redPunchAction: THREE.AnimationAction | null = null;
    let blueLoseAction: THREE.AnimationAction | null = null;
    let redLoseAction: THREE.AnimationAction | null = null;

    let blueAnimTimer = 0;
    let redAnimTimer = 0;
    let blueActiveMode: "idle" | "punch" | "lose" = "idle";
    let redActiveMode: "idle" | "punch" | "lose" = "idle";
    let blueReturnTimer: number | null = null;
    let redReturnTimer: number | null = null;

    let lastBluePunch = 0;
    let lastRedPunch = 0;
    let lastBlueHit = 0;
    let lastRedHit = 0;
    let appliedLoser: Team | null = null;
    let retreatProgress = 0;
    let disposed = false;

    const attachFallback = () => {
      blueGroup.clear();
      redGroup.clear();
      blueGroup.add(createFallbackFighter(team1Color.hex));
      redGroup.add(createFallbackFighter(team2Color.hex));
    };

    const loader = new FBXLoader();

    const playOneShotAction = (
      mixer: THREE.AnimationMixer | null,
      action: THREE.AnimationAction | null,
      fallback: THREE.AnimationAction | null,
      durationSec: number,
      setTimerRef: (id: number | null) => void,
      getTimerRef: () => number | null,
      onDone: () => void
    ) => {
      const prevTimer = getTimerRef();
      if (prevTimer !== null) {
        window.clearTimeout(prevTimer);
        setTimerRef(null);
      }
      if (!mixer || !action) {
        onDone();
        return;
      }

      const clipDur = Math.max(0.15, action.getClip().duration);
      action.enabled = true;
      action.setEffectiveTimeScale(clipDur / durationSec);
      action.setEffectiveWeight(1);
      action.reset();
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = false;
      action.play();

      if (fallback) {
        fallback.enabled = true;
        fallback.setEffectiveTimeScale(1);
        action.crossFadeFrom(fallback, 0.08, false);
      }

      const timerId = window.setTimeout(() => {
        if (disposed) return;
        if (fallback) {
          fallback.enabled = true;
          fallback.setEffectiveWeight(1);
          fallback.reset();
          fallback.setLoop(THREE.LoopRepeat, Infinity);
          fallback.play();
          fallback.crossFadeFrom(action, 0.14, false);
        } else {
          action.stop();
        }
        setTimerRef(null);
        onDone();
      }, durationSec * 1000);

      setTimerRef(timerId);
    };

    const loadFirstAvailable = (
      urls: string[],
      onSuccess: (fbx: THREE.Group, url: string) => void,
      onFail: () => void
    ) => {
      let i = 0;
      const tryNext = () => {
        if (i >= urls.length) {
          onFail();
          return;
        }
        const url = urls[i++];
        loader.load(url, (fbx) => onSuccess(fbx, url), undefined, tryNext);
      };
      tryNext();
    };

    loadFirstAvailable(
      IDLE_MODEL_URLS,
      (idleFbx, idleUrl) => {
        if (disposed) return;
        void idleUrl;

        const blueMesh = skeletonClone(idleFbx) as THREE.Group;
        const redMesh = skeletonClone(idleFbx) as THREE.Group;
        applyTeamColor(blueMesh, team1Color.hex);
        applyTeamColor(redMesh, team2Color.hex);
        normalizeToHeight(blueMesh, FIGHTER_HEIGHT);
        normalizeToHeight(redMesh, FIGHTER_HEIGHT);

        blueGroup.clear();
        redGroup.clear();
        blueGroup.add(blueMesh);
        redGroup.add(redMesh);

        blueMixer = new THREE.AnimationMixer(blueMesh);
        redMixer = new THREE.AnimationMixer(redMesh);

        const idleClip = idleFbx.animations?.[0];
        if (idleClip) {
          const cleanIdle = sanitizeClip(idleClip);
          blueIdleAction = blueMixer.clipAction(cleanIdle);
          redIdleAction = redMixer.clipAction(cleanIdle);
          blueIdleAction.setLoop(THREE.LoopRepeat, Infinity);
          redIdleAction.setLoop(THREE.LoopRepeat, Infinity);
          blueIdleAction.play();
          redIdleAction.play();
        }

        loadFirstAvailable(
          PUNCH_MODEL_URLS,
          (punchFbx) => {
            if (disposed || !blueMixer || !redMixer) return;
            const pClip = punchFbx.animations?.[0];
            if (pClip) {
              const cleanPunch = sanitizeClip(pClip);
              bluePunchAction = blueMixer.clipAction(cleanPunch);
              redPunchAction = redMixer.clipAction(cleanPunch);
            }
          },
          () => {}
        );

        loadFirstAvailable(
          LOSE_MODEL_URLS,
          (loseFbx) => {
            if (disposed || !blueMixer || !redMixer) return;
            const lClip = loseFbx.animations?.[0];
            if (lClip) {
              const cleanLose = sanitizeClip(lClip);
              blueLoseAction = blueMixer.clipAction(cleanLose);
              redLoseAction = redMixer.clipAction(cleanLose);
            }
          },
          () => {}
        );
      },
      () => {
        if (!disposed) attachFallback();
      }
    );

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      elapsed += dt;

      const st = actionStateRef.current;

      if (st.bluePunchTrigger !== lastBluePunch) {
        lastBluePunch = st.bluePunchTrigger;
        st.blueAttack = 1;
        st.crowdHype = 1.4;
        blueAnimTimer = 0.56;
        blueActiveMode = "punch";
        playOneShotAction(
          blueMixer,
          bluePunchAction,
          blueIdleAction,
          0.56,
          (id) => {
            blueReturnTimer = id;
          },
          () => blueReturnTimer,
          () => {
            if (blueActiveMode !== "lose") blueActiveMode = "idle";
          }
        );
      }

      if (st.redPunchTrigger !== lastRedPunch) {
        lastRedPunch = st.redPunchTrigger;
        st.redAttack = 1;
        st.crowdHype = 1.4;
        redAnimTimer = 0.56;
        redActiveMode = "punch";
        playOneShotAction(
          redMixer,
          redPunchAction,
          redIdleAction,
          0.56,
          (id) => {
            redReturnTimer = id;
          },
          () => redReturnTimer,
          () => {
            if (redActiveMode !== "lose") redActiveMode = "idle";
          }
        );
      }

      if (st.blueHitTrigger !== lastBlueHit) {
        lastBlueHit = st.blueHitTrigger;
        st.blueHit = 1;
        hitFlash.position.set(-0.55, 1.52, 0.12);
        hitFlashMat.opacity = 0.95;
      }

      if (st.redHitTrigger !== lastRedHit) {
        lastRedHit = st.redHitTrigger;
        st.redHit = 1;
        hitFlash.position.set(0.55, 1.52, 0.12);
        hitFlashMat.opacity = 0.95;
      }

      if (st.loser && st.loser !== appliedLoser) {
        appliedLoser = st.loser;
        if (st.loser === "blue") {
          blueActiveMode = "lose";
          blueMixer?.stopAllAction();
          if (blueLoseAction) {
            blueLoseAction.reset();
            blueLoseAction.setLoop(THREE.LoopRepeat, Infinity);
            blueLoseAction.play();
          }
        } else {
          redActiveMode = "lose";
          redMixer?.stopAllAction();
          if (redLoseAction) {
            redLoseAction.reset();
            redLoseAction.setLoop(THREE.LoopRepeat, Infinity);
            redLoseAction.play();
          }
        }
      }

      if (blueAnimTimer > 0) blueAnimTimer = Math.max(0, blueAnimTimer - dt);
      if (redAnimTimer > 0) redAnimTimer = Math.max(0, redAnimTimer - dt);

      blueMixer?.update(dt);
      redMixer?.update(dt);

      st.blueAttack = Math.max(0, st.blueAttack - dt * 1.85);
      st.redAttack = Math.max(0, st.redAttack - dt * 1.85);
      st.blueHit = Math.max(0, st.blueHit - dt * 2.2);
      st.redHit = Math.max(0, st.redHit - dt * 2.2);
      st.crowdHype = Math.max(0.25, st.crowdHype - dt * 0.5);

      if (hitFlashMat.opacity > 0) {
        hitFlashMat.opacity = Math.max(0, hitFlashMat.opacity - dt * 4.2);
        const s = 1 + (1 - hitFlashMat.opacity) * 1.45;
        hitFlash.scale.set(s, s, s);
      }

      if (st.retreating) {
        retreatProgress = Math.min(1, retreatProgress + dt * 0.24);
      } else {
        retreatProgress = Math.max(0, retreatProgress - dt * 0.8);
      }

      const blueRetreatX = st.loser === "blue" ? -retreatProgress * 4.6 : 0;
      const redRetreatX = st.loser === "red" ? retreatProgress * 4.6 : 0;

      const blueCurve = Math.pow(Math.sin(st.blueAttack * Math.PI), 0.72);
      const redCurve = Math.pow(Math.sin(st.redAttack * Math.PI), 0.72);
      const blueHitCurve = Math.sin(st.blueHit * Math.PI);
      const redHitCurve = Math.sin(st.redHit * Math.PI);

      const blueForward = st.blueAttack > 0 ? blueCurve * 0.95 : 0;
      const blueRecoil = st.blueHit > 0 ? -blueHitCurve * 0.48 : 0;
      blueGroup.position.x = -BASE_X + blueForward + blueRecoil + blueRetreatX;
      blueGroup.position.y = Math.abs(Math.sin(elapsed * 3.8)) * 0.04;
      blueGroup.rotation.z = blueHitCurve * 0.19 - blueCurve * 0.06;

      const redForward = st.redAttack > 0 ? -redCurve * 0.95 : 0;
      const redRecoil = st.redHit > 0 ? redHitCurve * 0.48 : 0;
      redGroup.position.x = BASE_X + redForward + redRecoil + redRetreatX;
      redGroup.position.y = Math.abs(Math.sin(elapsed * 3.8 + 1.2)) * 0.04;
      redGroup.rotation.z = -redHitCurve * 0.19 + redCurve * 0.06;

      blueHpHud.sprite.position.set(blueGroup.position.x, FIGHTER_HEIGHT + 0.42, 0);
      redHpHud.sprite.position.set(redGroup.position.x, FIGHTER_HEIGHT + 0.42, 0);

      for (const sp of spectators) {
        const speed = 5.5 + st.crowdHype * 6.5;
        const wave = Math.sin(elapsed * speed + sp.phase);
        sp.group.position.y = sp.baseY + Math.abs(wave) * 0.22 * st.crowdHype;
        sp.leftArm.rotation.x = -0.7 - Math.abs(wave) * 1.15;
        sp.rightArm.rotation.x = -0.7 - Math.abs(Math.cos(elapsed * speed + sp.phase)) * 1.15;
      }

      controls.autoRotate = autoOrbitRef.current;
      controls.autoRotateSpeed = 1.4;
      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (blueReturnTimer !== null) window.clearTimeout(blueReturnTimer);
      if (redReturnTimer !== null) window.clearTimeout(redReturnTimer);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      controls.dispose();
      hitFlashGeo.dispose();
      hitFlashMat.dispose();
      blueHpHud.dispose();
      redHpHud.dispose();
      renderer.dispose();
      hpSpritesRef.current = { blueUpdate: null, redUpdate: null };
    };
  }, [
    screen,
    lang,
    team1Color.hex,
    team1Color.lightHex,
    team2Color.hex,
    team2Color.lightHex,
    displayTeam1Name,
    displayTeam2Name,
    syncBgMusic,
  ]);

  const scheduleEffect = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      effectTimersRef.current = effectTimersRef.current.filter((tId) => tId !== id);
      if (winnerRef.current === null && retreatSecondsLeftRef.current === null) {
        fn();
      }
    }, ms);
    effectTimersRef.current.push(id);
  }, []);

  const applyAnswer = useCallback(
    (team: Team, isCorrect: boolean) => {
      if (winnerRef.current !== null || retreatSecondsLeftRef.current !== null) return;

      const damage = 12;
      const st = actionStateRef.current;

      const attacker: Team = isCorrect ? team : team === "blue" ? "red" : "blue";
      const defender: Team = attacker === "blue" ? "red" : "blue";

      if (isCorrect) {
        playWhoosh(mutedRef.current);
        playCheer(mutedRef.current, 1.0);
      } else {
        playWrong(mutedRef.current);
        playWhoosh(mutedRef.current);
      }

      scheduleEffect(() => playHit(mutedRef.current), 220);

      if (attacker === "blue") {
        st.bluePunchTrigger += 1;
        scheduleEffect(() => {
          actionStateRef.current.redHitTrigger += 1;
        }, 190);
      } else {
        st.redPunchTrigger += 1;
        scheduleEffect(() => {
          actionStateRef.current.blueHitTrigger += 1;
        }, 190);
      }

      if (defender === "red") {
        setRedHp((prev) => {
          const next = Math.max(0, prev - damage);
          redHpRef.current = next;
          if (next <= 0) triggerMatchEnd("blue", "red");
          return next;
        });
      } else {
        setBlueHp((prev) => {
          const next = Math.max(0, prev - damage);
          blueHpRef.current = next;
          if (next <= 0) triggerMatchEnd("red", "blue");
          return next;
        });
      }

      if (team === "blue") {
        setBlueIdx((i) => (i + 1) % Math.max(1, blueDeck.length));
      } else {
        setRedIdx((i) => (i + 1) % Math.max(1, redDeck.length));
      }
    },
    [blueDeck.length, redDeck.length, scheduleEffect, triggerMatchEnd]
  );

  const handleSubmitNumeric = (team: Team) => {
    const q = team === "blue" ? blueDeck[blueIdx] : redDeck[redIdx];
    const val = team === "blue" ? blueInput : redInput;
    if (!q || q.kind !== "numeric" || !val.trim()) return;
    applyAnswer(team, val.trim() === q.answer.trim());
    if (team === "blue") setBlueInput("");
    else setRedInput("");
  };

  const handleSelectChoice = (team: Team, optionIndex: number) => {
    const q = team === "blue" ? blueDeck[blueIdx] : redDeck[redIdx];
    if (!q || q.kind !== "choice") return;
    applyAnswer(team, optionIndex === q.answerIndex);
  };

  const currentSubjectMeta = SUBJECTS.find((s) => s.id === selectedSubject) ?? SUBJECTS[0];
  const isMatchLocked = winner !== null || retreatSecondsLeft !== null;

  return (
    <div
      ref={rootRef}
      className="min-h-[100dvh] w-full bg-slate-950 text-white flex flex-col select-none touch-manipulation"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3 md:px-4 py-2.5">
        <div className="flex items-center gap-2 md:gap-3">
          {screen === "arena" ? (
            <button
              type="button"
              onClick={() => {
                clearAllTimers();
                winnerRef.current = null;
                retreatSecondsLeftRef.current = null;
                actionStateRef.current.retreating = false;
                actionStateRef.current.loser = null;
                setWinner(null);
                setRetreatSecondsLeft(null);
                setShowResultModal(false);
                setScreen("lobby");
                syncBgMusic(false);
              }}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold hover:bg-slate-700 cursor-pointer touch-manipulation"
            >
              {t.backSubjects}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBackOneStep}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold hover:bg-slate-700 cursor-pointer touch-manipulation"
            >
              {t.backGames}
            </button>
          )}
          <span className="text-xs md:text-sm font-black tracking-wide text-amber-300">
            {t.brand}
            {screen === "arena" ? ` · ${currentSubjectMeta.title[lang]}` : ""}
          </span>
        </div>

        {screen === "arena" && (
          <div className="rounded-xl border border-amber-400/50 bg-slate-950/90 px-3 md:px-4 py-1 text-sm md:text-base font-black text-amber-300 tabular-nums">
            ⏱ {formatClock(secondsLeft)}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
          <div className="flex rounded-lg bg-slate-800 p-0.5 text-xs font-black">
            <button
              type="button"
              onClick={() => setLang("ky")}
              className={`rounded-md px-2.5 py-1 cursor-pointer touch-manipulation ${
                lang === "ky" ? "bg-amber-400 text-slate-950" : "text-slate-300"
              }`}
            >
              КЫР
            </button>
            <button
              type="button"
              onClick={() => setLang("ru")}
              className={`rounded-md px-2.5 py-1 cursor-pointer touch-manipulation ${
                lang === "ru" ? "bg-amber-400 text-slate-950" : "text-slate-300"
              }`}
            >
              РУС
            </button>
          </div>

          {screen === "arena" && (
            <>
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.("front")}
                className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold hover:bg-slate-700 cursor-pointer touch-manipulation"
              >
                {t.front}
              </button>
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.("side")}
                className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold hover:bg-slate-700 cursor-pointer touch-manipulation"
              >
                {t.side}
              </button>
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.("top")}
                className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold hover:bg-slate-700 cursor-pointer touch-manipulation"
              >
                {t.top}
              </button>
              <button
                type="button"
                onClick={() => {
                  autoOrbitRef.current = !autoOrbitRef.current;
                  setAutoOrbit(autoOrbitRef.current);
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer touch-manipulation ${
                  autoOrbit ? "bg-amber-400 text-slate-950" : "bg-slate-800 hover:bg-slate-700"
                }`}
              >
                360°
              </button>
            </>
          )}
          <button
            type="button"
            onClick={toggleMute}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold hover:bg-slate-700 cursor-pointer touch-manipulation"
          >
            {muted ? t.soundOff : t.soundOn}
          </button>
          <button
            type="button"
            onClick={toggleMusic}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer touch-manipulation ${
              musicEnabled && !muted
                ? "bg-emerald-600 text-white hover:bg-emerald-500"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {musicEnabled && !muted ? t.musicOn : t.musicOff}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold hover:bg-slate-700 cursor-pointer touch-manipulation"
            title="Fullscreen"
          >
            ⛶
          </button>
        </div>
      </header>

      {screen === "lobby" ? (
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-4 py-6 sm:py-8">
          <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/60 p-5 sm:p-6 md:p-8 shadow-2xl">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 text-xs font-bold text-amber-300">
                  {t.badgeMode}
                </div>
                <h1 className="mt-3 text-3xl md:text-4xl font-black tracking-tight">
                  {t.title}
                </h1>
                <p className="mt-2 text-sm md:text-base text-slate-300">{t.heroDesc}</p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 mr-1">{t.timeLabel}</span>
                  {DURATION_MINUTES.map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setDurationMinutes(min)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer transition touch-manipulation ${
                        durationMinutes === min
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                      }`}
                    >
                      {min} {t.minuteShort}
                    </button>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => openColorPickerForSubject(selectedSubject)}
                    className="rounded-2xl bg-amber-400 px-6 py-3 text-sm font-black text-slate-950 hover:bg-amber-300 cursor-pointer touch-manipulation"
                  >
                    {t.startBtn}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="text-2xl font-black text-amber-300">10</div>
                  <div className="text-xs text-slate-400">{t.statSubjects}</div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="text-2xl font-black text-emerald-300">DB+</div>
                  <div className="text-xs text-slate-400">{t.statBank}</div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="text-2xl font-black text-sky-300">5s</div>
                  <div className="text-xs text-slate-400">{t.statRetreat}</div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black">{t.chooseSubject}</h2>
              <span className="text-xs text-slate-400">{t.perSubject}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {SUBJECTS.map((subj) => {
                const count = dbCounts[subj.id] ?? 0;
                return (
                  <div
                    key={subj.id}
                    onClick={() => openColorPickerForSubject(subj.id)}
                    className="group cursor-pointer rounded-2xl border border-slate-800 bg-slate-900/80 p-4 hover:border-amber-400/60 hover:-translate-y-0.5 transition flex flex-col justify-between touch-manipulation"
                  >
                    <div>
                      <div
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${subj.accent} text-2xl shadow-lg`}
                      >
                        {subj.badge}
                      </div>
                      <h3 className="mt-3 text-base font-black">{subj.title[lang]}</h3>
                      <p className="mt-1 text-xs text-slate-400">{subj.subtitle[lang]}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs font-bold text-amber-300">
                      <span>
                        {t.dbCountPrefix}: {count} {t.dbCountSuffix}
                      </span>
                      <span className="group-hover:translate-x-0.5 transition">{t.playBtn} →</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      ) : (
        <div className="relative flex-1 w-full min-h-[calc(100dvh-57px)] overflow-y-auto lg:overflow-hidden bg-slate-950">
          <div ref={mountRef} className="fixed lg:absolute inset-0 h-full w-full" />

          <div className="pointer-events-none relative z-10 flex min-h-full w-full flex-col justify-between p-2 md:p-3 pt-10 lg:pt-16">
            <div className="my-auto grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center justify-items-center lg:justify-between gap-2.5 py-2">
              <TeamOverlayPanel
                title={displayTeam1Name}
                lang={lang}
                tone="blue"
                color={team1Color}
                hp={blueHp}
                question={blueDeck[blueIdx]}
                stepLabel={`#${blueIdx + 1}`}
                input={blueInput}
                disabled={isMatchLocked}
                onDigit={(d) => setBlueInput((v) => (v.length < 8 ? v + d : v))}
                onClear={() => setBlueInput("")}
                onSubmitNumeric={() => handleSubmitNumeric("blue")}
                onSelectChoice={(idx) => handleSelectChoice("blue", idx)}
              />

              <TeamOverlayPanel
                title={displayTeam2Name}
                lang={lang}
                tone="red"
                color={team2Color}
                hp={redHp}
                question={redDeck[redIdx]}
                stepLabel={`#${redIdx + 1}`}
                input={redInput}
                disabled={isMatchLocked}
                onDigit={(d) => setRedInput((v) => (v.length < 8 ? v + d : v))}
                onClear={() => setRedInput("")}
                onSubmitNumeric={() => handleSubmitNumeric("red")}
                onSelectChoice={(idx) => handleSelectChoice("red", idx)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1 text-[11px] text-slate-400 backdrop-blur-md">
                {displayTeam1Name}: {blueIdx} · {displayTeam2Name}: {redIdx}
              </div>
            </div>
          </div>

          {retreatSecondsLeft !== null && winner && winner !== "draw" && (
            <div className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center px-4">
              <div className="rounded-2xl border border-amber-400/70 bg-slate-950/90 px-6 py-3 text-center shadow-2xl backdrop-blur-md">
                <div className="text-sm md:text-base font-black text-amber-300">
                  {t.retreating} ({retreatSecondsLeft}s)
                </div>
              </div>
            </div>
          )}

          {showResultModal && winner && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
                <div className="text-5xl">🏆</div>
                <h2 className="mt-3 text-2xl font-black text-amber-300">
                  {winner === "blue"
                    ? `${displayTeam1Name} ${t.win1Suffix}`
                    : winner === "red"
                    ? `${displayTeam2Name} ${t.win2Suffix}`
                    : t.draw}
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  {displayTeam1Name}: {blueHp} HP · {displayTeam2Name}: {redHp} HP
                </p>
                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => void startMatch(selectedSubject, durationMinutes)}
                    className="rounded-xl bg-amber-400 py-3 text-sm font-black text-slate-950 hover:bg-amber-300 cursor-pointer touch-manipulation"
                  >
                    {t.restart}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearAllTimers();
                      winnerRef.current = null;
                      retreatSecondsLeftRef.current = null;
                      actionStateRef.current.retreating = false;
                      actionStateRef.current.loser = null;
                      setWinner(null);
                      setRetreatSecondsLeft(null);
                      setShowResultModal(false);
                      setScreen("lobby");
                      syncBgMusic(false);
                    }}
                    className="rounded-xl bg-slate-800 py-3 text-sm font-bold text-white hover:bg-slate-700 cursor-pointer touch-manipulation"
                  >
                    {t.otherSubject}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {colorPickerOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-black text-amber-300">{t.colorModalTitle}</h2>
              <button
                type="button"
                onClick={() => setColorPickerOpen(false)}
                className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700 cursor-pointer touch-manipulation"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">{t.colorModalSub}</p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                <label className="block text-xs font-black text-slate-200 mb-1.5">
                  {t.team1}
                </label>
                <input
                  type="text"
                  value={team1Name}
                  maxLength={24}
                  onChange={(e) => setTeam1Name(e.target.value)}
                  placeholder={t.teamNamePlaceholder1}
                  className="mb-3 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-amber-400"
                />
                <div className="grid grid-cols-4 gap-2">
                  {COLOR_OPTIONS.map((opt) => {
                    const active = team1ColorId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectTeam1Color(opt.id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[10px] font-bold cursor-pointer transition touch-manipulation ${
                          active
                            ? "border-amber-300 bg-slate-800 text-white"
                            : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600"
                        }`}
                      >
                        <span className={`h-5 w-5 rounded-full ${opt.swatchClass}`} />
                        <span className="truncate w-full text-center">
                          {lang === "ky" ? opt.labelKy : opt.labelRu}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                <label className="block text-xs font-black text-slate-200 mb-1.5">
                  {t.team2}
                </label>
                <input
                  type="text"
                  value={team2Name}
                  maxLength={24}
                  onChange={(e) => setTeam2Name(e.target.value)}
                  placeholder={t.teamNamePlaceholder2}
                  className="mb-3 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-amber-400"
                />
                <div className="grid grid-cols-4 gap-2">
                  {COLOR_OPTIONS.map((opt) => {
                    const active = team2ColorId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectTeam2Color(opt.id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[10px] font-bold cursor-pointer transition touch-manipulation ${
                          active
                            ? "border-amber-300 bg-slate-800 text-white"
                            : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600"
                        }`}
                      >
                        <span className={`h-5 w-5 rounded-full ${opt.swatchClass}`} />
                        <span className="truncate w-full text-center">
                          {lang === "ky" ? opt.labelKy : opt.labelRu}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setColorPickerOpen(false)}
                className="rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 cursor-pointer touch-manipulation"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => void startMatch(pendingSubject, durationMinutes)}
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300 cursor-pointer touch-manipulation"
              >
                {t.confirmStart}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}