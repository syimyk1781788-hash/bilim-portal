"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  ArrowLeft,
  Home,
  Users,
  Plus,
  Copy,
  Check,
  Play,
  Clock,
  Smartphone,
  Monitor,
  Share2,
  RotateCcw,
  RefreshCw,
  UserCheck,
  QrCode,
  X,
  Maximize2,
  Sparkles,
  FolderOpen,
  Database,
  Trash2,
  Volume2,
  VolumeX,
  ArrowRight,
  BarChart3,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const BACKGROUND_MUSIC_URL =
  "https://wmqpcnucatwokebntovi.supabase.co/storage/v1/object/sign/bilim-quiz-muzik/bilim-quiz.mpeg?token=eyJraWQiOiJkZjY3OWMxNS00YzBmLTQ5MmQtYWFiYS03NDEyOTQ5M2M4NDAiLCJhbGciOiJFUzI1NiJ9.eyJ1cmwiOiJiaWxpbS1xdWl6LW11emlrL2JpbGltLXF1aXoubXBlZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTc0MzYwMzQsImV4cCI6MjExMjc5NjAzNH0.-ByiO9MHdFGxfNhNslpaCbwHGrB5ibLTvmVoX_eXgcw16EGZu5BMsXLq5k1QUhQ1KfGro4UkNKLBfbUbYtfGdg";

type Question = {
  id: string;
  tour: 1 | 2 | 3;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  expires_at?: string | null;
};

type PlayerMode = "phone-question" | "board-only";

type JoinedPlayer = {
  id?: string;
  nickname: string;
  avatar: string;
  colorClass: string;
  points: number;
  selectedOption?: number | null;
  lastAnsweredAt?: string | null;
  answeredInCurrentRound?: boolean;
};

const FOLDER_STORAGE_KEY_PREFIX = "bilim_quiz_personal_folder_v2";
const USED_DB_QUESTIONS_KEY_PREFIX = "bilim_quiz_used_db_ids_v2";
const TEACHER_KEY_STORAGE = "bilim_quiz_teacher_account_key";
const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

function generateRandomPin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function resolveTeacherAccountKey(): Promise<string> {
  if (typeof window === "undefined") return "server-teacher";
  try {
    const { data } = await supabase.auth.getUser();
    const userId = data?.user?.id;
    if (userId) return `auth:${userId}`;
  } catch {
    // ignore
  }
  try {
    const existing = window.localStorage.getItem(TEACHER_KEY_STORAGE);
    if (existing && existing.trim()) return existing.trim();
    const created = `anon_teacher_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    window.localStorage.setItem(TEACHER_KEY_STORAGE, created);
    return created;
  } catch {
    return "fallback-teacher";
  }
}

const KYRGYZ_CLEAN_FONT =
  "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans', Arial, sans-serif";

const PLAYER_CARD_COLORS = [
  "bg-gradient-to-r from-rose-500/85 to-pink-500/85 text-white",
  "bg-gradient-to-r from-sky-500/85 to-blue-600/85 text-white",
  "bg-gradient-to-r from-amber-400/90 to-orange-500/90 text-slate-950",
  "bg-gradient-to-r from-emerald-500/85 to-teal-600/85 text-white",
  "bg-gradient-to-r from-violet-500/85 to-purple-600/85 text-white",
  "bg-gradient-to-r from-fuchsia-500/85 to-rose-500/85 text-white",
  "bg-gradient-to-r from-cyan-500/85 to-sky-600/85 text-white",
  "bg-gradient-to-r from-lime-400/90 to-emerald-500/90 text-slate-950",
];

const FIREWORK_BURSTS = [
  { left: "10%", top: "16%", color: "#fb7185", delay: "0s" },
  { left: "22%", top: "24%", color: "#facc15", delay: "0.35s" },
  { left: "35%", top: "13%", color: "#38bdf8", delay: "0.7s" },
  { left: "50%", top: "11%", color: "#34d399", delay: "0.2s" },
  { left: "65%", top: "15%", color: "#e879f9", delay: "0.55s" },
  { left: "78%", top: "23%", color: "#fbbf24", delay: "0.85s" },
  { left: "90%", top: "17%", color: "#22d3ee", delay: "0.4s" },
  { left: "15%", top: "46%", color: "#a78bfa", delay: "0.6s" },
  { left: "86%", top: "46%", color: "#fb923c", delay: "0.3s" },
];

const CONFETTI_PIECES = [
  { left: "6%", color: "bg-rose-400", duration: "3.4s", delay: "0s" },
  { left: "14%", color: "bg-amber-300", duration: "4.1s", delay: "0.5s" },
  { left: "24%", color: "bg-sky-400", duration: "3.7s", delay: "1.1s" },
  { left: "33%", color: "bg-emerald-400", duration: "4.3s", delay: "0.2s" },
  { left: "44%", color: "bg-fuchsia-400", duration: "3.6s", delay: "0.9s" },
  { left: "56%", color: "bg-yellow-300", duration: "4.0s", delay: "0.4s" },
  { left: "67%", color: "bg-cyan-300", duration: "3.8s", delay: "1.3s" },
  { left: "77%", color: "bg-pink-400", duration: "4.2s", delay: "0.7s" },
  { left: "87%", color: "bg-lime-300", duration: "3.5s", delay: "0.15s" },
  { left: "94%", color: "bg-indigo-300", duration: "4.4s", delay: "1.0s" },
];

const OPTION_STYLES = [
  {
    label: "А",
    bg: "bg-gradient-to-br from-rose-500 to-red-600",
    barBg: "bg-gradient-to-t from-rose-600 to-rose-400",
    pillBg: "bg-rose-500 text-white",
  },
  {
    label: "Б",
    bg: "bg-gradient-to-br from-sky-500 to-blue-600",
    barBg: "bg-gradient-to-t from-blue-700 to-sky-400",
    pillBg: "bg-blue-600 text-white",
  },
  {
    label: "В",
    bg: "bg-gradient-to-br from-amber-400 to-orange-500",
    barBg: "bg-gradient-to-t from-amber-500 to-yellow-300",
    pillBg: "bg-amber-400 text-slate-950",
  },
  {
    label: "Г",
    bg: "bg-gradient-to-br from-emerald-500 to-teal-600",
    barBg: "bg-gradient-to-t from-emerald-700 to-emerald-400",
    pillBg: "bg-emerald-600 text-white",
  },
];

function GoldenTrophyIcon({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Кубок"
    >
      <defs>
        <linearGradient id="trophyGoldMain" x1="20" y1="12" x2="76" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF3A1" />
          <stop offset="40%" stopColor="#FBBF24" />
          <stop offset="78%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id="trophyBaseGrad" x1="26" y1="70" x2="70" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      <path
        d="M28 22H16C13.8 22 12 23.8 12 26V31C12 41.5 19.6 49.5 29.8 50.8"
        stroke="url(#trophyGoldMain)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M68 22H80C82.2 22 84 23.8 84 26V31C84 41.5 76.4 49.5 66.2 50.8"
        stroke="url(#trophyGoldMain)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M28 16H68V42C68 54.15 58.15 64 48 64C37.85 64 28 54.15 28 42V16Z"
        fill="url(#trophyGoldMain)"
        stroke="#FEF08A"
        strokeWidth="2.5"
      />
      <path
        d="M36 22V41C36 45.5 38 49.5 41 52"
        stroke="#FFFBEB"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path d="M42 63H54L57 73H39L42 63Z" fill="url(#trophyGoldMain)" />
      <rect
        x="26"
        y="73"
        width="44"
        height="13"
        rx="4"
        fill="url(#trophyBaseGrad)"
        stroke="#F59E0B"
        strokeWidth="2"
      />
      <path
        d="M48 26L50.8 31.7L57 32.6L52.5 37L53.6 43.2L48 40.2L42.4 43.2L43.5 37L39 32.6L45.2 31.7L48 26Z"
        fill="#FFFBEB"
      />
    </svg>
  );
}

const CORE_BASE_QUESTIONS: Omit<Question, "id">[] = [
  {
    tour: 1,
    question: "Кыргызстандын эң бийик чокусу кайсы?",
    options: ["Хан-Теңири", "Жеңиш чокусу", "Ленин чокусу", "Сулайман-Тоо"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "«Манас» эпосу канча бөлүктөн турат?",
    options: ["2 бөлүк", "3 бөлүк", "4 бөлүк", "5 бөлүк"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "Ысык-Көлдүн эң терең жери канча метр?",
    options: ["368 м", "512 м", "668 м", "820 м"],
    correctIndex: 2,
  },
  {
    tour: 1,
    question: "Кыргыз элинин салттуу турак жайы эмне деп аталат?",
    options: ["Боз үй", "Кепе", "Чатыр", "Там"],
    correctIndex: 0,
  },
  {
    tour: 1,
    question: "Кыргыз Республикасынын мамлекеттик тили кайсы?",
    options: ["Орус тили", "Кыргыз тили", "Англис тили", "Казак тили"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "Токтогул Сатылганов кайсы өнөрдүн залкар чебери?",
    options: ["Сүрөтчү", "Төкмө акын жана комузчу", "Театр режиссеру", "Космонавт"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "Кыргызстанда канча облус бар?",
    options: ["5", "6", "7", "8"],
    correctIndex: 2,
  },
  {
    tour: 1,
    question: "Чыңгыз Айтматовдун алгачкы повести кайсы?",
    options: ["«Жамийла»", "«Ак кеме»", "«Бетме-бет»", "«Кылым карытар бир күн»"],
    correctIndex: 2,
  },
  {
    tour: 1,
    question: "Кыргыз желегинде канча нур бар?",
    options: ["20 нур", "30 нур", "40 нур", "50 нур"],
    correctIndex: 2,
  },
  {
    tour: 1,
    question: "Соң-Көл көлү кайсы облуста жайгашкан?",
    options: ["Нарын облусу", "Ысык-Көл облусу", "Талас облусу", "Баткен облусу"],
    correctIndex: 0,
  },
  {
    tour: 1,
    question: "Кыргызстандын эгемендүүлүк күнү качан белгиленет?",
    options: ["31-август", "5-май", "23-сентябрь", "3-март"],
    correctIndex: 0,
  },
  {
    tour: 1,
    question: "Кыргыз улуттук валютасы сом качан жүгүртүүгө киргизилген?",
    options: ["1991-жылы", "1993-жылы", "1995-жылы", "1997-жылы"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "Бурана мунарасы кайсы шаардын жанында жайгашкан?",
    options: ["Ош", "Токмок", "Каракол", "Нарын"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "Сулайман-Тоо кайсы шаарда жайгашкан?",
    options: ["Жалал-Абад", "Баткен", "Ош", "Талас"],
    correctIndex: 2,
  },
  {
    tour: 1,
    question: "Сары-Челек коругу кайсы облуста?",
    options: ["Жалал-Абад облусу", "Чүй облусу", "Нарын облусу", "Ысык-Көл облусу"],
    correctIndex: 0,
  },
  {
    tour: 1,
    question: "Кыргызстандын эң узун дарыясы кайсы?",
    options: ["Чүй", "Талас", "Нарын", "Кара-Дарыя"],
    correctIndex: 2,
  },
  {
    tour: 1,
    question: "Комуздун канча кылы бар?",
    options: ["2 кыл", "3 кыл", "4 кыл", "5 кыл"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "Айгүл гүлү Кыргызстандын кайсы облусунда өсөт?",
    options: ["Талас", "Баткен", "Нарын", "Чүй"],
    correctIndex: 1,
  },
  {
    tour: 1,
    question: "Манастын тулпарынын аты эмне?",
    options: ["Аккула", "Тайбуурул", "Чалкуйрук", "Гүлсарат"],
    correctIndex: 0,
  },
  {
    tour: 1,
    question: "Семетейдин тулпары кайсы?",
    options: ["Аккула", "Тайбуурул", "Сарала", "Торучаар"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Күн системасындагы эң чоң планета кайсы?",
    options: ["Сатурн", "Юпитер", "Нептун", "Уран"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Суунун химиялык формуласы кандай?",
    options: ["CO₂", "H₂O", "O₂", "NaCl"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Бир суткада канча мүнөт бар?",
    options: ["1200 мүнөт", "1440 мүнөт", "1600 мүнөт", "1800 мүнөт"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Үч бурчтуктун ички бурчтарынын суммасы канча градуска барабар?",
    options: ["90°", "180°", "270°", "360°"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Жер планетасы Күндүн айланасын канча күндө толук айланып чыгат?",
    options: ["360 күн", "365 күн", "354 күн", "370 күн"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Алтындын химиялык белгиси кайсы?",
    options: ["Ag", "Au", "Fe", "Cu"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Адамдын денесиндеги эң чоң орган кайсы?",
    options: ["Боор", "Тери", "Жүрөк", "Өпкө"],
    correctIndex: 1,
  },
  {
    tour: 2,
    question: "Дүйнөдөгү эң чоң океан кайсы?",
    options: ["Атлантика океаны", "Инди океаны", "Тынч океаны", "Түндүк Муз океаны"],
    correctIndex: 2,
  },
  {
    tour: 2,
    question: "Кыргыз тилинде канча тамга бар?",
    options: ["33", "35", "36", "38"],
    correctIndex: 2,
  },
  {
    tour: 2,
    question: "«Сынган кылыч» тарыхый романынын автору ким?",
    options: ["Чыңгыз Айтматов", "Төлөгөн Касымбеков", "Аалы Токомбаев", "Түгөлбай Сыдыкбеков"],
    correctIndex: 1,
  },
  {
    tour: 3,
    question: "Дүйнөдөгү эң бийик тоо чокусу кайсы?",
    options: ["Канченджанга", "Эверест (Жомолунгма)", "К2", "Эльбрус"],
    correctIndex: 1,
  },
  {
    tour: 3,
    question: "Эң кичине жөнөкөй сан кайсы?",
    options: ["0", "1", "2", "3"],
    correctIndex: 2,
  },
  {
    tour: 3,
    question: "Кыргызстан БУУга (ООН) кайсы жылы мүчө болгон?",
    options: ["1991-жылы", "1992-жылы", "1993-жылы", "1994-жылы"],
    correctIndex: 1,
  },
  {
    tour: 3,
    question: "Жарыктын вакуумдагы ылдамдыгы болжол менен канча?",
    options: ["150 000 км/с", "300 000 км/с", "450 000 км/с", "600 000 км/с"],
    correctIndex: 1,
  },
  {
    tour: 3,
    question: "Дүйнөдөгү эң узун дарыя кайсы?",
    options: ["Амазонка / Нил", "Волга", "Янцзы", "Миссисипи"],
    correctIndex: 0,
  },
  {
    tour: 3,
    question: "1 мегабайтта канча килобайт бар?",
    options: ["1000 КБ", "1024 КБ", "512 КБ", "2048 КБ"],
    correctIndex: 1,
  },
  {
    tour: 3,
    question: "Өсүмдүктөрдө фотосинтез процесси үчүн кайсы газ керектелет?",
    options: ["Кычкылтек", "Көмүркычкыл газы", "Азот", "Гелий"],
    correctIndex: 1,
  },
  {
    tour: 3,
    question: "«Биринчи мугалим» повестинин башкы каарманы ким?",
    options: ["Дүйшөн", "Танабай", "Ильяз", "Момун чал"],
    correctIndex: 0,
  },
  {
    tour: 3,
    question: "Кыргыз Республикасынын Конституциясы качан кабыл алынган?",
    options: ["1993-жыл 5-май", "1991-жыл 31-август", "1992-жыл 3-март", "1994-жыл 10-май"],
    correctIndex: 0,
  },
  {
    tour: 3,
    question: "Пи (π) санынын болжолдуу мааниси канчага барабар?",
    options: ["2.14", "3.14", "3.41", "4.13"],
    correctIndex: 1,
  },
];

function build500DatabaseQuestions(): Question[] {
  const result: Question[] = [];

  CORE_BASE_QUESTIONS.forEach((q, idx) => {
    result.push({
      ...q,
      id: `db-core-${idx + 1}`,
    });
  });

  let seq = 1;
  while (result.length < 500) {
    const type = seq % 5;
    const tourAssigned: 1 | 2 | 3 = ((seq % 3) + 1) as 1 | 2 | 3;

    if (type === 0) {
      const a = 12 + ((seq * 7) % 85);
      const b = 15 + ((seq * 11) % 75);
      const ans = a + b;
      result.push({
        id: `db-gen-${result.length + 1}`,
        tour: tourAssigned,
        question: `Эсептеңиз: ${a} + ${b} = ?`,
        options: [`${ans - 10}`, `${ans}`, `${ans + 10}`, `${ans + 2}`],
        correctIndex: 1,
      });
    } else if (type === 1) {
      const a = 6 + (seq % 19);
      const b = 4 + ((seq * 3) % 14);
      const ans = a * b;
      result.push({
        id: `db-gen-${result.length + 1}`,
        tour: tourAssigned,
        question: `Көбөйтүндүнү табыңыз: ${a} × ${b} = ?`,
        options: [`${ans}`, `${ans - a}`, `${ans + b}`, `${ans + 12}`],
        correctIndex: 0,
      });
    } else if (type === 2) {
      const x = 5 + (seq % 45);
      const add = 10 + ((seq * 5) % 40);
      const total = x + add;
      result.push({
        id: `db-gen-${result.length + 1}`,
        tour: tourAssigned,
        question: `Теңдемени чыгарыңыз: x + ${add} = ${total}`,
        options: [`x = ${x - 2}`, `x = ${x + 5}`, `x = ${x}`, `x = ${x + 10}`],
        correctIndex: 2,
      });
    } else if (type === 3) {
      const km = 2 + (seq % 30);
      const meters = km * 1000;
      result.push({
        id: `db-gen-${result.length + 1}`,
        tour: tourAssigned,
        question: `${km} километрде канча метр бар?`,
        options: [`${km * 100} м`, `${km * 10} м`, `${km * 10000} м`, `${meters} м`],
        correctIndex: 3,
      });
    } else {
      const hours = 2 + (seq % 12);
      const mins = hours * 60;
      result.push({
        id: `db-gen-${result.length + 1}`,
        tour: tourAssigned,
        question: `${hours} саатта канча мүнөт бар?`,
        options: [`${mins} мүнөт`, `${hours * 30} мүнөт`, `${hours * 100} мүнөт`, `${mins + 20} мүнөт`],
        correctIndex: 0,
      });
    }
    seq++;
  }

  return result;
}

const DATABASE_500_QUESTIONS: Question[] = build500DatabaseQuestions();

function filterActiveFolderQuestions(list: Question[], referenceTimeMs: number): Question[] {
  return list.filter((q) => {
    if (!q.expires_at) return false;
    return new Date(q.expires_at).getTime() > referenceTimeMs;
  });
}

function normalizeChoiceValue(val: unknown): number | null {
  if (typeof val === "number" && Number.isInteger(val) && val >= 0 && val <= 3) {
    return val;
  }
  if (typeof val === "string") {
    const upper = val.trim().toUpperCase();
    if (upper === "0" || upper === "A" || upper === "А") return 0;
    if (upper === "1" || upper === "B" || upper === "Б") return 1;
    if (upper === "2" || upper === "C" || upper === "В") return 2;
    if (upper === "3" || upper === "D" || upper === "Г") return 3;
  }
  return null;
}

function parseSelectedOptionIndex(
  row: Record<string, unknown>,
  questionIndex: number
): number | null {
  const ignoredKeys = new Set([
    "id",
    "room_id",
    "nickname",
    "avatar",
    "score",
    "streak",
    "created_at",
    "updated_at",
    "last_answered_at",
    "answered_at",
  ]);

  for (const [key, val] of Object.entries(row)) {
    if (ignoredKeys.has(key)) continue;
    const lowerKey = key.toLowerCase();
    if (
      lowerKey.includes("option") ||
      lowerKey.includes("answer") ||
      lowerKey.includes("choice") ||
      lowerKey.includes("жооп") ||
      lowerKey.includes("вариант")
    ) {
      if (Array.isArray(val) && val[questionIndex] !== undefined) {
        const idxVal = normalizeChoiceValue(val[questionIndex]);
        if (idxVal !== null) return idxVal;
      } else if (val && typeof val === "object") {
        const obj = val as Record<string, unknown>;
        if (obj[String(questionIndex)] !== undefined) {
          const idxVal = normalizeChoiceValue(obj[String(questionIndex)]);
          if (idxVal !== null) return idxVal;
        }
      } else {
        const directVal = normalizeChoiceValue(val);
        if (directVal !== null) return directVal;
      }
    }
  }

  for (const [key, val] of Object.entries(row)) {
    if (ignoredKeys.has(key)) continue;
    const directVal = normalizeChoiceValue(val);
    if (directVal !== null) return directVal;
  }

  return null;
}

function extractAnsweredTimestamp(row: Record<string, unknown>): string | null {
  const timeKeys = ["last_answered_at", "answered_at", "updated_at"];
  for (const key of timeKeys) {
    const val = row[key];
    if (typeof val === "string" && val.trim()) {
      return val;
    }
  }
  return null;
}

export default function BilimQuizPage() {
  const [teacherKey, setTeacherKey] = useState<string>("");
  const [sourceType, setSourceType] = useState<"database" | "folder">("database");
  const [playerMode, setPlayerMode] = useState<PlayerMode>("phone-question");
  const [tour, setTour] = useState<1 | 2 | 3>(1);
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [timePerQuestion, setTimePerQuestion] = useState<number>(15);
  const [roomCode, setRoomCode] = useState<string>("------");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showLobbyQr, setShowLobbyQr] = useState(true);

  const [nowMs, setNowMs] = useState<number>(0);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);

  const [hostAddress, setHostAddress] = useState<string>("https://bilim-bulagy.kg");

  const [folderQuestions, setFolderQuestions] = useState<Question[]>([]);
  const [usedDbIds, setUsedDbIds] = useState<string[]>([]);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newQText, setNewQText] = useState("");
  const [newOptions, setNewOptions] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
  const [newCorrect, setNewCorrect] = useState<number>(0);

  const [screen, setScreen] = useState<
    "setup" | "waiting-lobby" | "playing" | "question-summary" | "finished"
  >("setup");
  const [joinedPlayers, setJoinedPlayers] = useState<JoinedPlayer[]>([]);

  const lobbyScrollRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef(screen);
  const roomIdRef = useRef<string | null>(roomId);
  const teacherKeyRef = useRef<string>(teacherKey);
  const cleanedUpRoomIdRef = useRef<string | null>(null);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);

  useEffect(() => {
    teacherKeyRef.current = teacherKey;
  }, [teacherKey]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [questionEndTime, setQuestionEndTime] = useState<number>(0);
  const [questionStartIso, setQuestionStartIso] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [answeredPlayers, setAnsweredPlayers] = useState<string[]>([]);
  const summaryShownForIdxRef = useRef<number>(-1);

  const folderStorageKey = useMemo(
    () => `${FOLDER_STORAGE_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const usedDbQuestionsKey = useMemo(
    () => `${USED_DB_QUESTIONS_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const cleanupFinishedRoomData = useCallback(async (targetRoomId?: string | null) => {
    const idToClean = targetRoomId ?? roomIdRef.current;
    if (!idToClean || cleanedUpRoomIdRef.current === idToClean) return;
    cleanedUpRoomIdRef.current = idToClean;

    try {
      await supabase.from("quiz_players").delete().eq("room_id", idToClean);
      await supabase.from("quiz_rooms").delete().eq("id", idToClean);
    } catch {
      // ignore cleanup errors
    }

    if (roomIdRef.current === idToClean) {
      setRoomId(null);
      setJoinedPlayers([]);
      setAnsweredCount(0);
      setAnsweredPlayers([]);
    }
  }, []);

  const ensureBgAudio = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!bgAudioRef.current) {
      const audio = new Audio(BACKGROUND_MUSIC_URL);
      audio.loop = true;
      audio.volume = 0.35;
      audio.preload = "auto";
      bgAudioRef.current = audio;
    }
    return bgAudioRef.current;
  }, []);

  const playBackgroundMusic = useCallback(() => {
    if (!soundEnabled) return;
    const audio = ensureBgAudio();
    if (!audio) return;
    audio.muted = false;
    audio.volume = 0.35;
    audio.play().catch(() => {});
  }, [soundEnabled, ensureBgAudio]);

  useEffect(() => {
    const audio = ensureBgAudio();
    if (!audio) return;

    const isActiveGameplay = screen === "playing" || screen === "question-summary";
    if (isActiveGameplay && soundEnabled) {
      audio.muted = false;
      audio.volume = 0.35;
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [screen, soundEnabled, ensureBgAudio]);

  useEffect(() => {
    return () => {
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
        bgAudioRef.current.currentTime = 0;
      }
      if (screenRef.current === "finished" && roomIdRef.current) {
        void cleanupFinishedRoomData(roomIdRef.current);
      }
    };
  }, [cleanupFinishedRoomData]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleLeaveAfterFinish = () => {
      if (screenRef.current === "finished" && roomIdRef.current) {
        void cleanupFinishedRoomData(roomIdRef.current);
      }
    };

    window.addEventListener("beforeunload", handleLeaveAfterFinish);
    window.addEventListener("pagehide", handleLeaveAfterFinish);

    return () => {
      window.removeEventListener("beforeunload", handleLeaveAfterFinish);
      window.removeEventListener("pagehide", handleLeaveAfterFinish);
    };
  }, [cleanupFinishedRoomData]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);

    const audio = ensureBgAudio();
    if (!audio) return;

    if (next) {
      audio.muted = false;
      audio.volume = 0.35;
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    setRoomCode(generateRandomPin());
    if (window.location.origin) {
      setHostAddress(window.location.origin);
    }

    let cancelled = false;
    resolveTeacherAccountKey().then((resolvedKey) => {
      if (!cancelled) {
        setTeacherKey(resolvedKey);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !teacherKey) return;
    const initialNow = Date.now();
    setNowMs(initialNow);

    try {
      const savedUsed = window.localStorage.getItem(usedDbQuestionsKey);
      if (savedUsed) {
        const parsed = JSON.parse(savedUsed);
        if (Array.isArray(parsed)) {
          setUsedDbIds(parsed);
        }
      } else {
        setUsedDbIds([]);
      }

      const savedFolder = window.localStorage.getItem(folderStorageKey);
      if (savedFolder) {
        const parsedFolder = JSON.parse(savedFolder);
        if (Array.isArray(parsedFolder)) {
          const activeOnly = filterActiveFolderQuestions(parsedFolder, initialNow);
          setFolderQuestions(activeOnly);
          window.localStorage.setItem(folderStorageKey, JSON.stringify(activeOnly));
        }
      } else {
        setFolderQuestions([]);
      }
    } catch {
      // ignore storage errors
    }

    const clockTimer = setInterval(() => {
      const tickNow = Date.now();
      setNowMs(tickNow);
      setFolderQuestions((prev) => {
        const cleaned = filterActiveFolderQuestions(prev, tickNow);
        if (cleaned.length !== prev.length) {
          try {
            window.localStorage.setItem(folderStorageKey, JSON.stringify(cleaned));
          } catch {
            // ignore storage errors
          }
          return cleaned;
        }
        return prev;
      });
    }, 30000);

    return () => clearInterval(clockTimer);
  }, [teacherKey, folderStorageKey, usedDbQuestionsKey]);

  const pickNonRepeatingDatabaseQuestions = useCallback(
    (selectedTour: 1 | 2 | 3, count: number) => {
      const tourPool = DATABASE_500_QUESTIONS.filter((q) => q.tour === selectedTour);
      const pool = tourPool.length > 0 ? tourPool : DATABASE_500_QUESTIONS;

      const usedSet = new Set(usedDbIds);
      let unusedPool = pool.filter((q) => !usedSet.has(q.id));

      let nextUsedIds = [...usedDbIds];
      if (unusedPool.length < count) {
        const poolIds = new Set(pool.map((p) => p.id));
        nextUsedIds = nextUsedIds.filter((id) => !poolIds.has(id));
        unusedPool = [...pool];
      }

      const shuffled = [...unusedPool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }

      const chosen = shuffled.slice(0, Math.min(count, shuffled.length));
      const updatedUsed = Array.from(new Set([...nextUsedIds, ...chosen.map((c) => c.id)]));

      setUsedDbIds(updatedUsed);
      if (typeof window !== "undefined" && teacherKey) {
        window.localStorage.setItem(usedDbQuestionsKey, JSON.stringify(updatedUsed));
      }

      return chosen;
    },
    [usedDbIds, teacherKey, usedDbQuestionsKey]
  );

  const pickFolderQuestions = useCallback(
    (selectedTour: 1 | 2 | 3, count: number) => {
      const currentNow = Date.now();
      const validFolder = filterActiveFolderQuestions(folderQuestions, currentNow);
      const tourMatches = validFolder.filter((q) => q.tour === selectedTour);
      const pool = tourMatches.length > 0 ? tourMatches : validFolder;
      return pool.slice(0, Math.min(count, pool.length));
    },
    [folderQuestions]
  );

  const validFolderList = useMemo(() => {
    if (!nowMs) return folderQuestions;
    return filterActiveFolderQuestions(folderQuestions, nowMs);
  }, [folderQuestions, nowMs]);

  const availableCountForCurrentSource = useMemo(() => {
    if (sourceType === "folder") {
      const tourSpecific = validFolderList.filter((q) => q.tour === tour);
      const pool = tourSpecific.length > 0 ? tourSpecific : validFolderList;
      return Math.min(questionCount, pool.length);
    }
    const tourPool = DATABASE_500_QUESTIONS.filter((q) => q.tour === tour);
    return Math.min(questionCount, tourPool.length);
  }, [sourceType, validFolderList, tour, questionCount]);

  const activeQuestions = sessionQuestions;
  const currentQuestion = activeQuestions[currentIdx];

  const optionVoteCounts = useMemo(() => {
    const counts = [0, 0, 0, 0];

    joinedPlayers.forEach((player) => {
      const hasOption =
        typeof player.selectedOption === "number" &&
        player.selectedOption >= 0 &&
        player.selectedOption <= 3;

      if (hasOption) {
        counts[player.selectedOption!] += 1;
      }
    });

    return counts;
  }, [joinedPlayers]);

  const maxOptionVotes = useMemo(() => {
    return Math.max(1, ...optionVoteCounts);
  }, [optionVoteCounts]);

  const topThreePlayers = useMemo(() => {
    return [...joinedPlayers].sort((a, b) => b.points - a.points).slice(0, 3);
  }, [joinedPlayers]);

  const firstPlace = topThreePlayers[0];
  const secondPlace = topThreePlayers[1];
  const thirdPlace = topThreePlayers[2];

  const cleanHostOrigin = useMemo(() => {
    return hostAddress.trim().replace(/\/+$/, "") || "https://bilim-bulagy.kg";
  }, [hostAddress]);

  const shareUrl = useMemo(() => {
    const params = new URLSearchParams({
      room: roomCode,
      tour: String(tour),
      sec: String(timePerQuestion),
      mode: playerMode,
    });
    return `${cleanHostOrigin}/games/bilim-quiz/play?${params.toString()}`;
  }, [cleanHostOrigin, roomCode, tour, timePerQuestion, playerMode]);

  const qrImageUrl = useMemo(() => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=10&data=${encodeURIComponent(
      shareUrl
    )}`;
  }, [shareUrl]);

  const ensureSupabaseRoom = useCallback(
    async (pin: string) => {
      const cleanPin = pin.trim();
      if (!cleanPin) return null;

      const ownerKey = teacherKeyRef.current || (await resolveTeacherAccountKey());
      if (!teacherKeyRef.current) {
        setTeacherKey(ownerKey);
      }

      const { data: existing } = await supabase
        .from("quiz_rooms")
        .select("id, teacher_id")
        .eq("pin_code", cleanPin)
        .eq("teacher_id", ownerKey)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing?.id) {
        cleanedUpRoomIdRef.current = null;
        await supabase
          .from("quiz_rooms")
          .update({
            status: "waiting",
            current_question_index: 0,
            question_started_at: null,
            sec_per_question: timePerQuestion,
            tour,
          })
          .eq("id", existing.id);

        await supabase.from("quiz_players").delete().eq("room_id", existing.id);
        setRoomId(existing.id);
        return existing.id;
      }

      const { data: created, error } = await supabase
        .from("quiz_rooms")
        .insert({
          pin_code: cleanPin,
          teacher_id: ownerKey,
          status: "waiting",
          current_question_index: 0,
          question_started_at: null,
          sec_per_question: timePerQuestion,
          tour,
        })
        .select("id")
        .single();

      if (error) {
        console.error("quiz_rooms insert error:", error.message);
        return null;
      }
      if (created?.id) {
        cleanedUpRoomIdRef.current = null;
        setRoomId(created.id);
        return created.id;
      }
      return null;
    },
    [timePerQuestion, tour]
  );

  const syncPlayersFromSupabase = useCallback(
    async (targetRoomId: string, qIdx: number) => {
      const { data: players } = await supabase
        .from("quiz_players")
        .select("*")
        .eq("room_id", targetRoomId)
        .order("id", { ascending: true });

      if (!players) return;

      const mappedPlayers: JoinedPlayer[] = players.map((rawRow, idx) => {
        const p = rawRow as Record<string, unknown>;
        const selectedOpt = parseSelectedOptionIndex(p, qIdx);
        const answeredTs = extractAnsweredTimestamp(p);

        const answeredInCurrentRound = selectedOpt !== null;

        return {
          id: typeof p.id === "string" ? p.id : undefined,
          nickname: typeof p.nickname === "string" && p.nickname ? p.nickname : "Оюнчу",
          avatar: typeof p.avatar === "string" && p.avatar ? p.avatar : "😎",
          colorClass: PLAYER_CARD_COLORS[idx % PLAYER_CARD_COLORS.length],
          points: typeof p.score === "number" ? p.score : 0,
          selectedOption: selectedOpt,
          lastAnsweredAt: answeredTs,
          answeredInCurrentRound,
        };
      });

      setJoinedPlayers(mappedPlayers);

      const activeNicknames = new Set(mappedPlayers.map((pl) => pl.nickname));
      const answeredList = mappedPlayers
        .filter((pl) => pl.answeredInCurrentRound)
        .map((pl) => pl.nickname);

      setAnsweredPlayers((prevAnswered) => {
        const stillInRoom = prevAnswered.filter((name) => activeNicknames.has(name));
        return Array.from(new Set([...answeredList, ...stillInRoom]));
      });

      setAnsweredCount(answeredList.length);
    },
    []
  );

  useEffect(() => {
    if (!roomId) return;

    syncPlayersFromSupabase(roomId, currentIdx);

    const channel = supabase
      .channel(`host-room-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "quiz_players",
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          syncPlayersFromSupabase(roomId, currentIdx);
        }
      )
      .subscribe();

    const answerBroadcastChannel = supabase
      .channel(`room-answers-${roomId}`)
      .on(
        "broadcast",
        { event: "player_answer" },
        (msg) => {
          const payload = msg.payload as {
            playerId?: string | null;
            nickname?: string;
            avatar?: string;
            questionIndex?: number;
            selectedOption?: number;
            score?: number;
          };
          if (typeof payload.selectedOption !== "number") return;

          setJoinedPlayers((prev) => {
            const updated = prev.map((p) => {
              const isMatch =
                (payload.playerId && p.id === payload.playerId) ||
                (payload.nickname && p.nickname === payload.nickname);
              if (!isMatch) return p;
              return {
                ...p,
                points: typeof payload.score === "number" ? payload.score : p.points,
                selectedOption: payload.selectedOption!,
                answeredInCurrentRound: true,
              };
            });

            const answeredNames = updated
              .filter((pl) => pl.answeredInCurrentRound)
              .map((pl) => pl.nickname);
            setAnsweredCount(answeredNames.length);
            setAnsweredPlayers(answeredNames);
            return updated;
          });
        }
      )
      .subscribe();

    const presenceChannel = supabase
      .channel(`room-presence-${roomId}`)
      .on(
        "broadcast",
        { event: "player_left" },
        (msg) => {
          const payload = msg.payload as {
            playerId?: string | null;
            nickname?: string;
          };
          setJoinedPlayers((prev) => {
            const filtered = prev.filter((p) => {
              const matchedById = payload.playerId && p.id === payload.playerId;
              const matchedByName = payload.nickname && p.nickname === payload.nickname;
              return !(matchedById || matchedByName);
            });

            const answeredNames = filtered
              .filter((pl) => pl.answeredInCurrentRound)
              .map((pl) => pl.nickname);
            setAnsweredCount(answeredNames.length);
            setAnsweredPlayers(answeredNames);
            return filtered;
          });
        }
      )
      .subscribe();

    const pollTimer = setInterval(() => {
      syncPlayersFromSupabase(roomId, currentIdx);
    }, 1000);

    return () => {
      clearInterval(pollTimer);
      supabase.removeChannel(channel);
      supabase.removeChannel(answerBroadcastChannel);
      supabase.removeChannel(presenceChannel);
    };
  }, [roomId, currentIdx, syncPlayersFromSupabase]);

  useEffect(() => {
    if (screen !== "waiting-lobby") return;
    const el = lobbyScrollRef.current;
    if (!el) return;

    const timer = setInterval(() => {
      if (!lobbyScrollRef.current) return;
      const container = lobbyScrollRef.current;
      const maxScroll = container.scrollHeight - container.clientHeight;
      if (maxScroll <= 4) return;

      if (container.scrollTop + 2 >= maxScroll) {
        container.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        container.scrollBy({ top: 36, behavior: "smooth" });
      }
    }, 1400);

    return () => clearInterval(timer);
  }, [screen, joinedPlayers.length]);

  const handleGenerateNewPin = () => {
    const randomPin = generateRandomPin();
    setRoomCode(randomPin);
    setRoomId(null);
    setJoinedPlayers([]);
    setAnsweredCount(0);
    setAnsweredPlayers([]);
  };

  const handleReturnToSetup = async () => {
    if (screen === "finished" && roomId) {
      await cleanupFinishedRoomData(roomId);
    }
    setScreen("setup");
  };

  const handleOpenLobby = async () => {
    if (sourceType === "folder" && validFolderList.length === 0) {
      setStatusMessage("«Өзүнчө папка» азырынча бош. Алгач «+ Суроо кошуу» аркылуу суроо түзүңүз.");
      return;
    }
    setJoinedPlayers([]);
    setShowLobbyQr(true);
    setScreen("waiting-lobby");
    await ensureSupabaseRoom(roomCode);
  };

  const handleStartGame = async () => {
    playBackgroundMusic();

    let chosen: Question[] = [];

    if (sourceType === "folder") {
      chosen = pickFolderQuestions(tour, questionCount);
      if (chosen.length === 0) {
        setStatusMessage("«Өзүнчө папкада» суроо жок же 12 сааттык мөөнөтү бүткөн.");
        setScreen("setup");
        return;
      }
    } else {
      chosen = pickNonRepeatingDatabaseQuestions(tour, questionCount);
    }

    let activeRoomId = roomId;
    if (!activeRoomId) {
      activeRoomId = await ensureSupabaseRoom(roomCode);
    }

    setSessionQuestions(chosen);

    const now = Date.now();
    const startIso = new Date(now).toISOString();
    const endTime = now + timePerQuestion * 1000;

    summaryShownForIdxRef.current = -1;
    setJoinedPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        points: 0,
        selectedOption: null,
        lastAnsweredAt: null,
        answeredInCurrentRound: false,
      }))
    );
    setCurrentIdx(0);
    setAnsweredCount(0);
    setAnsweredPlayers([]);
    setQuestionStartIso(startIso);
    setQuestionEndTime(endTime);
    setTimeLeft(timePerQuestion);
    setScreen("playing");

    if (activeRoomId) {
      await supabase
        .from("quiz_players")
        .update({ score: 0 })
        .eq("room_id", activeRoomId);

      await supabase
        .from("quiz_rooms")
        .update({
          status: "active",
          current_question_index: 0,
          question_started_at: startIso,
          sec_per_question: timePerQuestion,
          tour,
          questions_json: chosen,
        })
        .eq("id", activeRoomId);
    }
  };

  const openQuestionSummary = useCallback(
    async (idxToShow: number) => {
      if (summaryShownForIdxRef.current === idxToShow) return;
      summaryShownForIdxRef.current = idxToShow;

      if (roomId) {
        await syncPlayersFromSupabase(roomId, idxToShow);
      }
      setScreen("question-summary");
    },
    [roomId, syncPlayersFromSupabase]
  );

  const handleProceedFromSummary = useCallback(async () => {
    playBackgroundMusic();

    if (currentIdx + 1 < activeQuestions.length) {
      const nextIndex = currentIdx + 1;
      const now = Date.now();
      const nextStartIso = new Date(now).toISOString();
      const nextEndTime = now + timePerQuestion * 1000;

      setCurrentIdx(nextIndex);
      setAnsweredCount(0);
      setAnsweredPlayers([]);
      setJoinedPlayers((prev) =>
        prev.map((p) => ({
          ...p,
          selectedOption: null,
          answeredInCurrentRound: false,
        }))
      );
      setQuestionStartIso(nextStartIso);
      setQuestionEndTime(nextEndTime);
      setTimeLeft(timePerQuestion);
      setScreen("playing");

      if (roomId) {
        await supabase
          .from("quiz_rooms")
          .update({
            status: "active",
            current_question_index: nextIndex,
            question_started_at: nextStartIso,
            sec_per_question: timePerQuestion,
          })
          .eq("id", roomId);
      }
    } else {
      setScreen("finished");
      if (roomId) {
        await supabase
          .from("quiz_rooms")
          .update({
            status: "finished",
          })
          .eq("id", roomId);
      }
    }
  }, [currentIdx, activeQuestions.length, timePerQuestion, roomId, playBackgroundMusic]);

  useEffect(() => {
    if (screen !== "playing" || !questionEndTime) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((questionEndTime - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        openQuestionSummary(currentIdx);
      }
    };

    tick();
    const interval = setInterval(tick, 150);
    return () => clearInterval(interval);
  }, [screen, questionEndTime, currentIdx, openQuestionSummary]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQText.trim() || newOptions.some((opt) => !opt.trim())) return;

    const now = Date.now();
    setNowMs(now);
    const expiresAtIso = new Date(now + TWELVE_HOURS_MS).toISOString();
    const cleanedOptions: [string, string, string, string] = [
      newOptions[0].trim(),
      newOptions[1].trim(),
      newOptions[2].trim(),
      newOptions[3].trim(),
    ];

    const created: Question = {
      id: `personal-${now}-${Math.random().toString(36).slice(2, 7)}`,
      tour,
      question: newQText.trim(),
      options: cleanedOptions,
      correctIndex: newCorrect,
      expires_at: expiresAtIso,
    };

    setFolderQuestions((prev) => {
      const updated = [created, ...filterActiveFolderQuestions(prev, now)];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(folderStorageKey, JSON.stringify(updated));
      }
      return updated;
    });

    setSourceType("folder");
    setStatusMessage("Тест жеке «Өзүнчө папка» бөлүмүнө 12 саатка сакталды (башкаларга көрүнбөйт).");
    setNewQText("");
    setNewOptions(["", "", "", ""]);
    setNewCorrect(0);
    setShowAddModal(false);
  };

  const handleDeleteFolderQuestion = (id: string) => {
    setFolderQuestions((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(folderStorageKey, JSON.stringify(updated));
      }
      return updated;
    });
  };

  const isSingleViewportScreen = screen === "finished" || screen === "question-summary";

  return (
    <div
      style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
      className={`w-full bg-cover bg-center bg-no-repeat bg-fixed relative text-slate-800 ${
        isSingleViewportScreen ? "h-screen overflow-hidden" : "min-h-screen"
      }`}
    >
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat -z-10"
        style={{ backgroundImage: `url('/imagesbilim-valley-bg.png')` }}
      />

      <style jsx global>{`
        @keyframes fireworkRing {
          0% {
            transform: scale(0.15);
            opacity: 0;
          }
          35% {
            transform: scale(1.25);
            opacity: 1;
          }
          100% {
            transform: scale(1.9);
            opacity: 0;
          }
        }
        @keyframes confettiFall {
          0% {
            transform: translateY(-10vh) rotate(0deg);
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          100% {
            transform: translateY(95vh) rotate(540deg);
            opacity: 0;
          }
        }
        @keyframes trophyGlow {
          0%, 100% {
            transform: translateY(0px) scale(1);
            filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.65));
          }
          50% {
            transform: translateY(-6px) scale(1.05);
            filter: drop-shadow(0 0 24px rgba(250, 204, 21, 0.95));
          }
        }
        .animate-firework-ring {
          animation: fireworkRing 1.9s infinite ease-out;
        }
        .animate-confetti-fall {
          animation-name: confettiFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .animate-trophy-glow {
          animation: trophyGlow 2s infinite ease-in-out;
        }
      `}</style>

      <div
        className={`w-full bg-sky-900/15 px-3 sm:px-5 flex flex-col ${
          isSingleViewportScreen ? "h-screen py-2 overflow-hidden" : "min-h-screen py-3"
        }`}
      >
        <div
          className={`mx-auto w-full flex-1 flex flex-col ${
            isSingleViewportScreen
              ? "max-w-[1320px] gap-2 min-h-0"
              : screen === "waiting-lobby"
              ? "max-w-[1320px] gap-3.5"
              : "max-w-6xl gap-3.5"
          }`}
        >
          <header className="flex flex-wrap items-center justify-between gap-2 bg-white/88 backdrop-blur-md border border-white shadow-lg rounded-2xl px-4 py-1.5 sm:py-2 z-20 relative shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleReturnToSetup()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Орнотуулар
              </button>

              <a
                href="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs sm:text-sm font-semibold transition"
              >
                <Home className="w-4 h-4" />
                Башкы бет
              </a>

              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
              >
                <Users className="w-4 h-4" />
                Оюнчу бети • PIN:{" "}
                <span className="px-1.5 py-0.5 rounded-md bg-blue-950/40 text-sky-100 font-bold">
                  {roomCode}
                </span>
              </a>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSound}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  soundEnabled
                    ? "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300"
                    : "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300"
                }`}
                title="Фондук музыканы күйгүзүү/өчүрүү"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-amber-600" />
                    Музыка күйүк
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-rose-600" />
                    Музыка өчүк
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenLobby}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-md transition cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                Лобби / QR
              </button>

              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white text-xs sm:text-sm font-semibold shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Суроо кошуу ({validFolderList.length})
              </button>
            </div>
          </header>

          {statusMessage && !isSingleViewportScreen && (
            <div className="bg-emerald-50/95 border border-emerald-300 text-emerald-900 text-xs font-bold px-4 py-2 rounded-2xl flex items-center justify-between shadow-xs shrink-0">
              <span>{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-emerald-700 hover:text-emerald-950 font-black cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {screen === "setup" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 my-auto">
              <section className="lg:col-span-7 bg-white/85 backdrop-blur-md rounded-3xl shadow-xl border border-white p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-3.5">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-600" />
                    Тест булагын жана турду тандоо
                  </h2>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    Билим Арена
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSourceType("database")}
                    className={`p-4 rounded-2xl border-2 text-left font-semibold transition cursor-pointer flex items-center justify-between ${
                      sourceType === "database"
                        ? "border-blue-600 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                        : "border-slate-200 bg-white/90 text-slate-700 hover:border-blue-300"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Database className="w-4 h-4 shrink-0" />
                      База ({DATABASE_500_QUESTIONS.length})
                    </span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        sourceType === "database"
                          ? "bg-white/20 text-white"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {sourceType === "database" ? "Тандалды" : "Тандоо"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSourceType("folder")}
                    className={`p-4 rounded-2xl border-2 text-left font-semibold transition cursor-pointer flex items-center justify-between ${
                      sourceType === "folder"
                        ? "border-amber-500 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md"
                        : "border-slate-200 bg-white/90 text-slate-700 hover:border-amber-300"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 shrink-0" />
                      Өзүнчө папка ({validFolderList.length})
                    </span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        sourceType === "folder"
                          ? "bg-black/15 text-slate-950"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {sourceType === "folder" ? "Тандалды" : "Тандоо"}
                    </span>
                  </button>
                </div>

                {sourceType === "folder" && (
                  <div className="bg-amber-50/95 border border-amber-200 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-950">
                        📂 Жеке папкаңыз ({validFolderList.length} тест — 12 саат сакталат)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAddModal(true)}
                        className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        + Жаңы кошуу
                      </button>
                    </div>

                    {validFolderList.length > 0 ? (
                      <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                        {validFolderList.map((item, i) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-amber-200 text-xs"
                          >
                            <span className="truncate font-semibold text-slate-800">
                              {i + 1}. [{item.tour}-тур] {item.question}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteFolderQuestion(item.id)}
                              title="Өчүрүү"
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-amber-800">
                        Жеке папкаңыз азырынча бош. Түзгөн тестиңиз 12 саат ушул жерде гана сакталат.
                      </p>
                    )}
                  </div>
                )}

                <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-4 space-y-3">
                  <p className="text-xs sm:text-sm font-semibold text-slate-700">
                    📱 Окуучунун телефонунда кандай көрүнсүн?
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPlayerMode("phone-question")}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                        playerMode === "phone-question"
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50/70"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                        <Smartphone className="w-4 h-4 shrink-0" />
                        1. Суроо өз телефонуна чыгып, ошол жактан белгилейт
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPlayerMode("board-only")}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                        playerMode === "board-only"
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50/70"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                        <Monitor className="w-4 h-4 shrink-0" />
                        2. Доскадан окуп, өз телефонунан гана белгилейт
                      </div>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-sm font-semibold text-slate-700">Турду тандаңыз:</span>
                  <div className="flex items-center gap-2">
                    {([1, 2, 3] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTour(t)}
                        className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                          tour === t
                            ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md ring-2 ring-amber-200"
                            : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
                        }`}
                      >
                        {t}-тур
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      {tour}-турдагы суроо саны
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value) || 1)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Ар бир суроого убакыт (сек)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={120}
                      value={timePerQuestion}
                      onChange={(e) => setTimePerQuestion(Number(e.target.value) || 10)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <div className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs sm:text-sm text-center">
                      ⚡ {availableCountForCurrentSource} суроо • {timePerQuestion} сек
                    </div>
                  </div>
                </div>
              </section>

              <section className="lg:col-span-5 bg-white/85 backdrop-blur-md rounded-3xl shadow-xl border border-white p-5 sm:p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 space-y-2">
                      <h2 className="text-sm sm:text-base font-bold text-slate-800">
                        🌐 Катышуучулар кире турган дарек
                      </h2>
                      <input
                        type="text"
                        value={hostAddress}
                        onChange={(e) => setHostAddress(e.target.value)}
                        placeholder="http://192.168.1.5:3000 же https://bilim-bulagy.kg"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="p-2 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-400 transition cursor-pointer shrink-0 flex flex-col items-center"
                      title="QR кодду чоңойтуу"
                    >
                      <img src={qrImageUrl} alt="QR код" className="w-20 h-20 object-contain" />
                      <span className="text-[10px] font-semibold text-blue-700 mt-0.5 flex items-center gap-0.5">
                        <Maximize2 className="w-2.5 h-2.5" /> Чоңойтуу
                      </span>
                    </button>
                  </div>

                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-950 break-all">
                    <span className="font-semibold">🔗 Шилтеме:</span>{" "}
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-blue-700"
                    >
                      {shareUrl}
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          Көчүрүлдү!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Шилтемени көчүрүү
                        </>
                      )}
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `Билим Аренага кошулуңуз! PIN: ${roomCode} — ${shareUrl}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition"
                    >
                      <Share2 className="w-4 h-4" />
                      WhatsApp группага
                    </a>
                  </div>

                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(
                      shareUrl
                    )}&text=${encodeURIComponent(
                      `Билим Арена (${tour}-тур) • PIN: ${roomCode}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition"
                  >
                    ✈️ Telegram группага
                  </a>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-md">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-blue-100">
                      Оюн PIN коду
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold tracking-widest text-white">{roomCode}</p>
                      <button
                        type="button"
                        onClick={handleGenerateNewPin}
                        title="Жаңы PIN түзүү"
                        className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenLobby}
                    className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-bold text-sm sm:text-base shadow-lg transition transform active:scale-95 cursor-pointer"
                  >
                    Оюнга кирүү
                  </button>
                </div>
              </section>
            </div>
          )}

          {screen === "waiting-lobby" && (
            <div className="flex-1 bg-white/25 backdrop-blur-[2px] rounded-3xl shadow-2xl border border-white/70 p-4 sm:p-6 text-slate-900 relative flex flex-col justify-between gap-4">
              <div className="flex flex-col md:flex-row items-center justify-between gap-3 z-20 relative">
                <div className="flex items-center gap-2.5">
                  <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-bold text-base sm:text-lg tracking-wide shadow-md">
                    БИЛИМ АРЕНА
                  </div>
                  <span className="px-3 py-1 rounded-full bg-rose-500/90 text-white text-xs font-bold uppercase tracking-wider shadow-xs">
                    • {tour}-тур ({sourceType === "folder" ? "Өзүнчө папка" : "База"})
                  </span>
                </div>

                <div className="bg-white/95 backdrop-blur-md text-slate-900 rounded-2xl shadow-lg border border-blue-200 flex items-center divide-x divide-blue-100 overflow-hidden">
                  <div className="px-4 py-2 text-left">
                    <p className="text-[10px] font-semibold text-slate-500">
                      Телефондон кирүү дареги:
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-blue-700 truncate max-w-[220px] sm:max-w-xs">
                      {cleanHostOrigin.replace(/^https?:\/\//, "")}/games/bilim-quiz/play
                    </p>
                  </div>
                  <div className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white text-center">
                    <p className="text-[10px] uppercase font-semibold text-blue-100">PIN код:</p>
                    <p className="text-xl sm:text-2xl font-bold tracking-widest text-white">
                      {roomCode.slice(0, 3)} {roomCode.slice(3)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLobbyQr((v) => !v)}
                    className="px-3.5 py-2.5 rounded-2xl bg-white/90 hover:bg-white text-slate-700 border border-white shadow-xs text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center gap-1.5"
                  >
                    <QrCode className="w-4 h-4 text-blue-600" />
                    {showLobbyQr ? "QR жабуу" : "QR ачуу"}
                  </button>

                  <button
                    type="button"
                    onClick={handleStartGame}
                    className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm sm:text-base shadow-lg transition transform active:scale-95 cursor-pointer flex items-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Баштоо ({joinedPlayers.length})
                  </button>
                </div>
              </div>

              <div className="relative flex-1 min-h-[430px] flex items-start justify-start rounded-3xl bg-white/15 border border-white/60 p-4 overflow-hidden">
                <div
                  ref={lobbyScrollRef}
                  className="w-full h-[410px] overflow-y-auto no-scrollbar z-0 flex flex-wrap content-start items-start justify-start gap-2.5 pr-1"
                >
                  {joinedPlayers.map((player) => (
                    <div
                      key={player.nickname}
                      className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 shadow-md backdrop-blur-xs border border-white/60 transition ${player.colorClass}`}
                    >
                      <span className="w-7 h-7 rounded-xl bg-white/30 flex items-center justify-center text-base shrink-0">
                        {player.avatar}
                      </span>
                      <span className="font-bold text-xs sm:text-sm whitespace-nowrap">
                        {player.nickname}
                      </span>
                    </div>
                  ))}
                </div>

                {showLobbyQr && (
                  <div className="absolute inset-0 m-auto w-fit h-fit z-10 bg-white/95 backdrop-blur-md p-4 sm:p-5 rounded-3xl shadow-2xl border-4 border-blue-300/80 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setShowLobbyQr(false)}
                      className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-slate-700 shadow-md border border-slate-200 flex items-center justify-center hover:bg-rose-500 hover:text-white transition cursor-pointer"
                      title="QR кодду жашыруу"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <img
                      src={qrImageUrl}
                      alt="QR Code"
                      className="w-56 h-56 sm:w-64 sm:h-64 object-contain"
                    />
                    <span className="text-xs font-semibold text-blue-800 mt-1.5">
                      📱 Сканерлеп телефондон кириңиз
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-900 bg-white/80 backdrop-blur-xs rounded-xl px-3.5 py-2 font-semibold z-20 relative border border-white">
                <span>👥 Кошулгандар: {joinedPlayers.length}</span>
              </div>
            </div>
          )}

          {screen === "playing" && currentQuestion && (
            <div className="bg-white/90 backdrop-blur-md rounded-3xl shadow-2xl border border-white p-5 sm:p-7 space-y-5 my-auto">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3.5 py-1.5 rounded-full bg-blue-100 text-blue-800 text-xs sm:text-sm font-bold">
                    {tour}-тур • Суроо {currentIdx + 1} / {activeQuestions.length}
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-bold">
                    <UserCheck className="w-4 h-4 text-emerald-700" />
                    Белгилеген оюнчулар: {answeredCount} / {joinedPlayers.length || answeredCount}
                  </span>
                </div>

                <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 font-bold text-xl">
                  <Clock className="w-5 h-5" />
                  {timeLeft} сек
                </div>
              </div>

              <div className="bg-gradient-to-r from-blue-800 via-indigo-800 to-sky-900 text-white rounded-3xl p-6 sm:p-7 text-center shadow-lg">
                <h2 className="text-xl sm:text-3xl font-bold leading-snug">
                  {currentQuestion.question}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {currentQuestion.options.map((opt, idx) => {
                  const style = OPTION_STYLES[idx];
                  return (
                    <div
                      key={idx}
                      className={`p-4 sm:p-5 rounded-2xl text-left font-semibold text-base sm:text-lg shadow-md flex items-center gap-4 text-white ${style.bg}`}
                    >
                      <span className="w-10 h-10 rounded-xl bg-black/20 flex items-center justify-center font-bold shrink-0">
                        {style.label}
                      </span>
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                  <span>✅ Белгилеген оюнчулар ({answeredPlayers.length}):</span>
                </div>

                {answeredPlayers.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {answeredPlayers.map((name, i) => {
                      const found = joinedPlayers.find((p) => p.nickname === name);
                      const badgeColor =
                        found?.colorClass || PLAYER_CARD_COLORS[i % PLAYER_CARD_COLORS.length];
                      return (
                        <span
                          key={`${name}-${i}`}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs border border-white/60 ${badgeColor}`}
                        >
                          <span>{found?.avatar || "✔️"}</span>
                          <span>{name}</span>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    Оюнчулар жооп белгилегенде аттары ушул жерге катар-катар тизилип чыгат...
                  </p>
                )}
              </div>
            </div>
          )}

          {screen === "question-summary" && currentQuestion && (
            <div className="flex-1 min-h-0 bg-white/88 backdrop-blur-md rounded-3xl shadow-2xl border border-white px-4 sm:px-6 py-3 text-slate-900 flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold">
                    <BarChart3 className="w-3.5 h-3.5 text-blue-700" />
                    Жооптордун статистикасы
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-sky-50 border border-sky-200 text-slate-700 text-xs font-semibold">
                    {tour}-тур • Суроо {currentIdx + 1} / {activeQuestions.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleProceedFromSummary}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg transition transform active:scale-95 cursor-pointer"
                >
                  {currentIdx + 1 < activeQuestions.length ? (
                    <>
                      Кийинки суроо
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      Жыйынтыкты көрүү
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="bg-gradient-to-r from-blue-800 via-indigo-800 to-sky-900 border border-white/50 rounded-2xl px-4 py-2 text-center shrink-0 text-white shadow-md">
                <span className="text-[10px] uppercase tracking-wider text-amber-300 font-bold block">
                  Суроо
                </span>
                <h2 className="text-base sm:text-xl font-bold text-white leading-tight truncate">
                  {currentQuestion.question}
                </h2>
              </div>

              <div className="flex-1 min-h-0 bg-sky-50/85 border border-sky-200 rounded-2xl pt-5 pb-2 px-4 sm:px-8 flex flex-col justify-end">
                <div className="grid grid-cols-4 gap-3 sm:gap-8 items-end h-full min-h-0">
                  {currentQuestion.options.map((_, idx) => {
                    const style = OPTION_STYLES[idx];
                    const votes = optionVoteCounts[idx] ?? 0;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    const heightPercent =
                      votes > 0 ? Math.max(20, Math.round((votes / maxOptionVotes) * 100)) : 12;

                    return (
                      <div key={idx} className="flex flex-col items-center justify-end h-full min-h-0">
                        <div
                          className={`mb-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold shadow-sm shrink-0 ${
                            isCorrect
                              ? "bg-emerald-500 text-white ring-2 ring-emerald-200"
                              : "bg-white text-slate-800 border border-slate-200"
                          }`}
                        >
                          {style.label} • {votes}
                        </div>

                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-11 sm:w-14 rounded-t-xl transition-all duration-500 shadow-md border-t-2 min-h-[14px] ${
                            style.barBg
                          } ${isCorrect ? "border-emerald-300 ring-2 ring-emerald-400/70" : "border-white/70"}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
                {currentQuestion.options.map((opt, idx) => {
                  const style = OPTION_STYLES[idx];
                  const votes = optionVoteCounts[idx] ?? 0;
                  const isCorrect = idx === currentQuestion.correctIndex;

                  return (
                    <div
                      key={idx}
                      className={`rounded-xl px-3.5 py-2 flex items-center justify-between gap-2.5 transition border ${
                        isCorrect
                          ? "bg-emerald-50 border-emerald-400 shadow-sm"
                          : "bg-white/90 border-slate-200 opacity-75"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg font-extrabold text-xs flex items-center justify-center shrink-0 ${style.pillBg}`}
                        >
                          {style.label}
                        </span>
                        <span className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                          {opt}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-800">
                          {votes} адам
                        </span>
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                            isCorrect
                              ? "bg-emerald-500 text-white"
                              : "bg-rose-100 text-rose-600"
                          }`}
                        >
                          {isCorrect ? "✓" : "✕"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {screen === "finished" && (
            <div
              style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
              className="relative flex-1 min-h-0 bg-gradient-to-b from-slate-950/75 via-indigo-950/75 to-slate-950/85 backdrop-blur-md rounded-3xl shadow-2xl border border-white/30 px-4 sm:px-7 py-3.5 text-white overflow-hidden flex flex-col justify-between"
            >
              <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
                {FIREWORK_BURSTS.map((fw, idx) => (
                  <span
                    key={idx}
                    style={{
                      left: fw.left,
                      top: fw.top,
                      animationDelay: fw.delay,
                      boxShadow: `0 0 22px 6px ${fw.color}, inset 0 0 12px ${fw.color}`,
                      borderColor: fw.color,
                    }}
                    className="absolute w-7 h-7 rounded-full border-2 animate-firework-ring"
                  />
                ))}

                {CONFETTI_PIECES.map((cf, idx) => (
                  <span
                    key={idx}
                    style={{
                      left: cf.left,
                      animationDuration: cf.duration,
                      animationDelay: cf.delay,
                    }}
                    className={`absolute -top-4 w-2.5 h-4 rounded-xs animate-confetti-fall ${cf.color}`}
                  />
                ))}
              </div>

              <div className="relative z-10 text-center space-y-1 shrink-0">
                <div
                  style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                  className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-300 text-xs font-bold uppercase tracking-wider"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {tour}-тур аяктады • Сыйлык тапшыруу
                </div>

                <h2
                  style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                  className="text-xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow"
                >
                  Жеңүүчүлөрдү куттуктайбыз!
                </h2>

                {firstPlace && (
                  <p
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="text-xs sm:text-sm text-amber-200 font-bold"
                  >
                    Башкы кубок ээси: {firstPlace.avatar} {firstPlace.nickname} ({firstPlace.points} упай)
                  </p>
                )}
              </div>

              <div className="relative z-10 grid grid-cols-3 gap-2.5 sm:gap-5 items-end max-w-4xl w-full mx-auto flex-1 min-h-0 pt-2">
                <div className="flex flex-col items-center h-full justify-end min-h-0">
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="mb-1.5 px-2.5 sm:px-4 py-1.5 rounded-2xl bg-white/95 text-slate-900 shadow-lg border border-slate-200 text-center w-full max-w-[180px]"
                  >
                    <div className="text-lg sm:text-xl leading-none">{secondPlace?.avatar || "🥈"}</div>
                    <p className="font-bold text-xs sm:text-sm truncate mt-0.5">
                      {secondPlace?.nickname || "2-орун"}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      {secondPlace ? `${secondPlace.points} упай` : "Күтүлүүдө"}
                    </p>
                  </div>
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="w-full h-[46%] rounded-t-3xl bg-gradient-to-b from-slate-200 via-slate-300 to-slate-500 text-slate-950 flex flex-col items-center justify-center shadow-xl border-t-4 border-white"
                  >
                    <span className="text-2xl sm:text-3xl font-extrabold">2</span>
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                      2-орун
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center h-full justify-end min-h-0">
                  <div className="mb-1.5 flex flex-col items-center w-full max-w-[205px]">
                    <div className="p-1.5 rounded-2xl bg-gradient-to-b from-amber-300/30 to-amber-500/10 ring-2 ring-amber-300/70 animate-trophy-glow mb-1">
                      <GoldenTrophyIcon className="w-11 h-11 sm:w-14 sm:h-14" />
                    </div>

                    <div
                      style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                      className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-2xl bg-white text-slate-900 shadow-2xl border-2 border-amber-300 text-center w-full"
                    >
                      <div className="text-lg sm:text-xl leading-none">{firstPlace?.avatar || "👑"}</div>
                      <p className="font-extrabold text-xs sm:text-base text-slate-950 truncate mt-0.5">
                        {firstPlace?.nickname || "Чемпион"}
                      </p>
                      <p className="text-[11px] font-bold text-amber-600">
                        {firstPlace ? `${firstPlace.points} упай • 1-ОРУН` : "1-орун"}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="w-full h-[58%] rounded-t-3xl bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 text-slate-950 flex flex-col items-center justify-center shadow-2xl border-t-4 border-yellow-100"
                  >
                    <span className="text-3xl sm:text-4xl font-extrabold">1</span>
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">
                      1-орун • Чемпион
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center h-full justify-end min-h-0">
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="mb-1.5 px-2.5 sm:px-4 py-1.5 rounded-2xl bg-white/95 text-slate-900 shadow-lg border border-amber-200 text-center w-full max-w-[180px]"
                  >
                    <div className="text-lg sm:text-xl leading-none">{thirdPlace?.avatar || "🥉"}</div>
                    <p className="font-bold text-xs sm:text-sm truncate mt-0.5">
                      {thirdPlace?.nickname || "3-орун"}
                    </p>
                    <p className="text-[11px] font-semibold text-amber-700">
                      {thirdPlace ? `${thirdPlace.points} упай` : "Күтүлүүдө"}
                    </p>
                  </div>
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="w-full h-[38%] rounded-t-3xl bg-gradient-to-b from-amber-500 via-amber-600 to-orange-800 text-white flex flex-col items-center justify-center shadow-xl border-t-4 border-amber-300"
                  >
                    <span className="text-2xl sm:text-3xl font-extrabold">3</span>
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                      3-орун
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pt-2 shrink-0">
                <button
                  type="button"
                  onClick={handleStartGame}
                  style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-slate-950 font-bold text-xs sm:text-sm shadow-xl transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Кайра ойноо
                </button>
                <button
                  type="button"
                  onClick={() => void handleReturnToSetup()}
                  style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                  className="px-5 py-2.5 rounded-2xl bg-white/95 hover:bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-lg transition cursor-pointer"
                >
                  Орнотууларга кайтуу
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showQrModal && (
        <div
          onClick={() => setShowQrModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full text-center space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute top-3 right-3 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-bold text-slate-800">📱 Оюнга кошулуу QR-коду</h3>
            <img
              src={qrImageUrl}
              alt="Чоң QR код"
              className="w-64 h-64 mx-auto object-contain border border-slate-200 rounded-2xl p-2"
            />
            <p className="text-xl font-bold tracking-widest text-blue-700">PIN: {roomCode}</p>
            <p className="text-xs text-slate-500 break-all">{shareUrl}</p>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddQuestion}
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">
                ➕ Өзүнчө папкага суроо кошуу ({tour}-тур)
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                ⏳ 12 саат сакталат
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Суроонун тексти
              </label>
              <input
                type="text"
                required
                value={newQText}
                onChange={(e) => setNewQText(e.target.value)}
                placeholder="Мисалы: Бишкек шаары кайсы өрөөндө жайгашкан?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {newOptions.map((opt, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Вариант {OPTION_STYLES[idx].label}
                  </label>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const copy = [...newOptions] as [string, string, string, string];
                      copy[idx] = e.target.value;
                      setNewOptions(copy);
                    }}
                    placeholder={`Жооп ${OPTION_STYLES[idx].label}`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Туура жоопту тандаңыз
              </label>
              <select
                value={newCorrect}
                onChange={(e) => setNewCorrect(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
              >
                {OPTION_STYLES.map((st, idx) => (
                  <option key={st.label} value={idx}>
                    Вариант {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Жабуу
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Папкага сактоо
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
