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
  Minimize2,
  Sparkles,
  FolderOpen,
  FolderPlus,
  Database,
  Trash2,
  Volume2,
  VolumeX,
  ArrowRight,
  BarChart3,
  Trophy,
  BookOpen,
  Pencil,
  Layers,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const BACKGROUND_MUSIC_URL =
  "https://wmqpcnucatwokebntovi.supabase.co/storage/v1/object/sign/bilim-quiz-muzik/bilim-quiz.mpeg?token=eyJraWQiOiJkZjY3OWMxNS00YzBmLTQ5MmQtYWFiYS03NDEyOTQ5M2M4NDAiLCJhbGciOiJFUzI1NiJ9.eyJ1cmwiOiJiaWxpbS1xdWl6LW11emlrL2JpbGltLXF1aXoubXBlZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTc0MzYwMzQsImV4cCI6MjExMjc5NjAzNH0.-ByiO9MHdFGxfNhNslpaCbwHGrB5ibLTvmVoX_eXgcw16EGZu5BMsXLq5k1QUhQ1KfGro4UkNKLBfbUbYtfGdg";

const SUBJECT_NAMES = [
  "Кыргыз тили",
  "Кыргыз адабияты",
  "Орус тили",
  "Орус адабияты",
  "Чет тили",
  "Тарых",
  "Адам жана коом",
  "Диндердин өнүгүү тарыхы",
  "Алгебра",
  "Геометрия",
  "Биология",
  "География",
  "Физика. Астрономия",
  "Химия",
  "Информатика",
  "Технология (эмгек, чийме жана дизайн)",
  "Дене тарбия",
] as const;

type SubjectName = (typeof SUBJECT_NAMES)[number];
type SourceKind = "database" | "folder" | "subjects";
type UiLang = "ky" | "ru";

type Question = {
  id: string;
  tour: 1 | 2 | 3;
  subject?: SubjectName;
  folderId?: string;
  folderName?: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  expires_at?: string | null;
};

type ParsedBulkQuestion = {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
};

type CustomFolder = {
  id: string;
  name: string;
  createdAt: number;
  expires_at: string;
};

type TourRoundFolder = {
  id: string;
  name: string;
  tour: 1 | 2 | 3;
  questionIds: string[];
  createdAt: number;
};

type TourSourceConfig = {
  sourceType: SourceKind;
  subject: SubjectName;
  folderId: string | null;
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

const FOLDER_STORAGE_KEY_PREFIX = "bilim_quiz_personal_folder_v3";
const FOLDERS_META_KEY_PREFIX = "bilim_quiz_personal_folders_meta_v1";
const TOUR_FOLDERS_KEY_PREFIX = "bilim_quiz_round_folders_v1";
const USED_DB_QUESTIONS_KEY_PREFIX = "bilim_quiz_used_db_ids_v3";
const USED_SUBJECT_QUESTIONS_KEY_PREFIX = "bilim_quiz_used_subject_ids_v2";
const USED_FOLDER_QUESTIONS_KEY_PREFIX = "bilim_quiz_used_folder_ids_v1";
const TEACHER_KEY_STORAGE = "bilim_quiz_teacher_account_key";
const UI_LANG_STORAGE_KEY = "bilim_quiz_ui_lang_v1";
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
const MAX_QUESTIONS_PER_FOLDER = 60;
const ROOM_CLEANUP_DELAY_MS = 8000;

function parseBulkQuestionsText(rawText: string): ParsedBulkQuestion[] {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const parsed: ParsedBulkQuestion[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;

    let questionText = "";
    const optionMap: Record<number, string> = {};
    let correctIndex = 0;
    let hasExplicitAnswer = false;

    for (const line of lines) {
      const answerMatch = line.match(
        /^(?:жооп|туура\s*жооп|ответ|answer|ans)\s*[:\-–—]?\s*([A-Da-dА-Га-г1-4])/i
      );
      if (answerMatch) {
        const token = answerMatch[1].toUpperCase();
        if (token === "A" || token === "А" || token === "1") correctIndex = 0;
        else if (token === "B" || token === "Б" || token === "2") correctIndex = 1;
        else if (token === "C" || token === "В" || token === "3") correctIndex = 2;
        else if (token === "D" || token === "Г" || token === "4") correctIndex = 3;
        hasExplicitAnswer = true;
        continue;
      }

      const optMatch = line.match(/^([A-Da-dА-Га-г1-4])[\)\.\:\-–—]\s*(.+)$/);
      if (optMatch) {
        const token = optMatch[1].toUpperCase();
        let idx = -1;
        if (token === "A" || token === "А" || token === "1") idx = 0;
        else if (token === "B" || token === "Б" || token === "2") idx = 1;
        else if (token === "C" || token === "В" || token === "3") idx = 2;
        else if (token === "D" || token === "Г" || token === "4") idx = 3;

        if (idx >= 0) {
          let val = optMatch[2].trim();
          if (val.endsWith("*") || val.endsWith("✓") || val.endsWith("✅")) {
            val = val.replace(/[\*✓✅]+$/g, "").trim();
            if (!hasExplicitAnswer) {
              correctIndex = idx;
              hasExplicitAnswer = true;
            }
          }
          optionMap[idx] = val;
          continue;
        }
      }

      const cleanedQ = line.replace(/^\d+[\)\.\:\-–—]\s*/, "").trim();
      questionText = questionText ? `${questionText} ${cleanedQ}` : cleanedQ;
    }

    if (!questionText) continue;

    const options: [string, string, string, string] = [
      optionMap[0] || "Вариант А",
      optionMap[1] || "Вариант Б",
      optionMap[2] || "Вариант В",
      optionMap[3] || "Вариант Г",
    ];

    parsed.push({
      question: questionText,
      options,
      correctIndex,
    });
  }

  return parsed;
}

const SUBJECT_RU_MAP: Record<string, string> = {
  "Кыргыз тили": "Кыргызский язык",
  "Кыргыз адабияты": "Кыргызская литература",
  "Орус тили": "Русский язык",
  "Орус адабияты": "Русская литература",
  "Чет тили": "Иностранный язык",
  "Тарых": "История",
  "Адам жана коом": "Человек и общество",
  "Диндердин өнүгүү тарыхы": "История развития религий",
  "Алгебра": "Алгебра",
  "Геометрия": "Геометрия",
  "Биология": "Биология",
  "География": "География",
  "Физика. Астрономия": "Физика. Астрономия",
  "Химия": "Химия",
  "Информатика": "Информатика",
  "Технология (эмгек, чийме жана дизайн)": "Технология (труд, черчение и дизайн)",
  "Дене тарбия": "Физическая культура",
};

function normalizeSubjectName(raw: string): SubjectName | null {
  const lower = raw.trim().replace(/\s+/g, " ").toLowerCase();
  if (lower.includes("физик")) return "Физика. Астрономия";
  if (lower.includes("англис") || lower.includes("чет тил")) return "Чет тили";
  const exact = SUBJECT_NAMES.find((s) => s.toLowerCase() === lower);
  return exact ?? null;
}

const KY_TO_RU_PHRASES: Array<[RegExp, string]> = [
  [/Эсептеңиз:\s*/gi, "Вычислите: "],
  [/Көбөйтүндүнү табыңыз:\s*/gi, "Найдите произведение: "],
  [/Теңдемени чыгарыңыз:\s*/gi, "Решите уравнение: "],
  [/(\d+)\s*километрде канча метр бар\?/gi, "Сколько метров в $1 километрах?"],
  [/(\d+)\s*саатта канча мүнөт бар\?/gi, "Сколько минут в $1 часах?"],
  [/(\d+)\s*мүнөт/gi, "$1 минут"],
  [/Кыргызстандын эң бийик чокусу кайсы\?/gi, "Какая самая высокая вершина Кыргызстана?"],
  [/Жеңиш чокусу/gi, "Пик Победы"],
  [/Ленин чокусу/gi, "Пик Ленина"],
  [/«Манас» эпосу канча бөлүктөн турат\?/gi, "Из скольких частей состоит эпос «Манас»?"],
  [/бөлүк/gi, "части"],
  [/Ысык-Көлдүн эң терең жери канча метр\?/gi, "Какова наибольшая глубина Иссык-Куля?"],
  [/Кыргыз элинин салттуу турак жайы эмне деп аталат\?/gi, "Как называется традиционное жилище кыргызов?"],
  [/Боз үй/gi, "Юрта"],
  [/Кыргыз Республикасынын мамлекеттик тили кайсы\?/gi, "Какой государственный язык Кыргызской Республики?"],
  [/Кыргыз тили/gi, "Кыргызский язык"],
  [/Орус тили/gi, "Русский язык"],
  [/Англис тили/gi, "Английский язык"],
  [/Казак тили/gi, "Казахский язык"],
  [/Кыргызстанда канча облус бар\?/gi, "Сколько областей в Кыргызстане?"],
  [/Кыргыз желегинде канча нур бар\?/gi, "Сколько лучей на флаге Кыргызстана?"],
  [/нур/gi, "лучей"],
  [/облусу/gi, "область"],
  [/облуста/gi, "области"],
  [/Күн системасындагы эң чоң планета кайсы\?/gi, "Какая самая большая планета Солнечной системы?"],
  [/Суунун химиялык формуласы кандай\?/gi, "Какова химическая формула воды?"],
  [/Бир суткада канча мүнөт бар\?/gi, "Сколько минут в сутках?"],
  [/Алтындын химиялык белгиси кайсы\?/gi, "Какой химический символ золота?"],
  [/Адамдын денесиндеги эң чоң орган кайсы\?/gi, "Какой самый большой орган тела человека?"],
  [/Дүйнөдөгү эң чоң океан кайсы\?/gi, "Какой самый большой океан в мире?"],
  [/Дүйнөдөгү эң бийик тоо чокусу кайсы\?/gi, "Какая самая высокая горная вершина в мире?"],
  [/Дүйнөдөгү эң узун дарыя кайсы\?/gi, "Какая самая длинная река в мире?"],
];

function fallbackTranslateKyToRu(text: string): string {
  let result = text;
  for (const [pattern, replacement] of KY_TO_RU_PHRASES) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

async function translateTextToRussian(text: string): Promise<string> {
  const clean = text.trim();
  if (!clean) return clean;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ky&tl=ru&dt=t&q=${encodeURIComponent(
      clean
    )}`;
    const res = await fetch(url);
    if (!res.ok) return fallbackTranslateKyToRu(clean);
    const data = (await res.json()) as unknown;
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const translated = (data[0] as Array<[string]>)
        .map((chunk) => (Array.isArray(chunk) ? chunk[0] || "" : ""))
        .join("")
        .trim();
      if (translated) return translated;
    }
  } catch {
    // fallback below
  }
  return fallbackTranslateKyToRu(clean);
}

function generateRandomPin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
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
  "bg-gradient-to-r from-rose-500/90 to-pink-500/90 text-white",
  "bg-gradient-to-r from-sky-500/90 to-blue-600/90 text-white",
  "bg-gradient-to-r from-amber-400/95 to-orange-500/95 text-slate-950",
  "bg-gradient-to-r from-emerald-500/90 to-teal-600/90 text-white",
  "bg-gradient-to-r from-violet-500/90 to-purple-600/90 text-white",
  "bg-gradient-to-r from-fuchsia-500/90 to-rose-500/90 text-white",
  "bg-gradient-to-r from-cyan-500/90 to-sky-600/90 text-white",
  "bg-gradient-to-r from-lime-400/95 to-emerald-500/95 text-slate-950",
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
    barBg: "bg-gradient-to-t from-rose-600 via-rose-500 to-pink-400",
    pillBg: "bg-rose-500 text-white",
  },
  {
    label: "Б",
    bg: "bg-gradient-to-br from-sky-500 to-blue-600",
    barBg: "bg-gradient-to-t from-blue-700 via-sky-500 to-cyan-300",
    pillBg: "bg-blue-600 text-white",
  },
  {
    label: "В",
    bg: "bg-gradient-to-br from-amber-400 to-orange-500",
    barBg: "bg-gradient-to-t from-amber-600 via-amber-400 to-yellow-200",
    pillBg: "bg-amber-400 text-slate-950",
  },
  {
    label: "Г",
    bg: "bg-gradient-to-br from-emerald-500 to-teal-600",
    barBg: "bg-gradient-to-t from-emerald-700 via-emerald-500 to-teal-300",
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

function filterActiveFoldersMeta(list: CustomFolder[], referenceTimeMs: number): CustomFolder[] {
  return list.filter((f) => {
    if (!f.expires_at) return false;
    return new Date(f.expires_at).getTime() > referenceTimeMs;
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
    "last_seen_at",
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
  const [uiLang, setUiLang] = useState<UiLang>("ky");
  const [translatedQuestionsCache, setTranslatedQuestionsCache] = useState<
    Record<string, { question: string; options: [string, string, string, string] }>
  >({});

  const [teacherKey, setTeacherKey] = useState<string>("");
  const [sourceType, setSourceType] = useState<SourceKind>("database");
  const [selectedSubject, setSelectedSubject] = useState<SubjectName>("География");
  const [subjectBankMap, setSubjectBankMap] = useState<Record<string, Question[]>>({});
  const [loadingSubjects, setLoadingSubjects] = useState<boolean>(false);

  const [folders, setFolders] = useState<CustomFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [openedFolderViewId, setOpenedFolderViewId] = useState<string | null>(null);

  const [multiTourMode, setMultiTourMode] = useState<boolean>(false);
  const [tourConfigs, setTourConfigs] = useState<Record<1 | 2 | 3, TourSourceConfig>>({
    1: { sourceType: "subjects", subject: "География", folderId: null },
    2: { sourceType: "folder", subject: "География", folderId: null },
    3: { sourceType: "database", subject: "Алгебра", folderId: null },
  });

  const [preparedTourQuestions, setPreparedTourQuestions] = useState<Record<1 | 2 | 3, Question[]>>({
    1: [],
    2: [],
    3: [],
  });
  const [prepTourTab, setPrepTourTab] = useState<1 | 2 | 3>(1);
  const [prepSearch, setPrepSearch] = useState<string>("");

  const [roundFolders, setRoundFolders] = useState<Record<1 | 2 | 3, TourRoundFolder[]>>({
    1: [],
    2: [],
    3: [],
  });
  const [selectedRoundFolderId, setSelectedRoundFolderId] = useState<Record<1 | 2 | 3, string>>({
    1: "",
    2: "",
    3: "",
  });
  const [newRoundFolderName, setNewRoundFolderName] = useState<string>("");

  const [playerMode, setPlayerMode] = useState<PlayerMode>("phone-question");
  const [tour, setTour] = useState<1 | 2 | 3>(1);
  const [plannedToursCount, setPlannedToursCount] = useState<1 | 2 | 3>(1);
  const [activeTourRound, setActiveTourRound] = useState<1 | 2 | 3>(1);
  const [tourQueue, setTourQueue] = useState<Array<1 | 2 | 3>>([1]);
  const [tourQueueIndex, setTourQueueIndex] = useState<number>(0);

  const [questionCount, setQuestionCount] = useState<number>(5);
  const [timePerQuestion, setTimePerQuestion] = useState<number>(15);
  const [roomCode, setRoomCode] = useState<string>("------");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showLobbyQr, setShowLobbyQr] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [nowMs, setNowMs] = useState<number>(0);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);

  const [hostAddress, setHostAddress] = useState<string>("https://bilim-bulagy.kg");

  const [folderQuestions, setFolderQuestions] = useState<Question[]>([]);
  const [usedDbIds, setUsedDbIds] = useState<string[]>([]);
  const [usedSubjectIds, setUsedSubjectIds] = useState<Record<string, string[]>>({});
  const [usedFolderIds, setUsedFolderIds] = useState<Record<string, string[]>>({});
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalTab, setAddModalTab] = useState<"single" | "bulk">("single");
  const [bulkText, setBulkText] = useState("");
  const [bulkPreviewOpen, setBulkPreviewOpen] = useState(true);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [modalFolderId, setModalFolderId] = useState<string>("");
  const [modalFolderName, setModalFolderName] = useState<string>("");
  const [newQText, setNewQText] = useState("");
  const [newOptions, setNewOptions] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
  const [newCorrect, setNewCorrect] = useState<number>(0);

  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [newFolderOnlyName, setNewFolderOnlyName] = useState("");

  const [screen, setScreen] = useState<
    "setup" | "waiting-lobby" | "playing" | "question-summary" | "finished"
  >("setup");
  const [joinedPlayers, setJoinedPlayers] = useState<JoinedPlayer[]>([]);
  const [finalStandings, setFinalStandings] = useState<JoinedPlayer[]>([]);

  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const lobbyScrollRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef(screen);
  const roomIdRef = useRef<string | null>(roomId);
  const teacherKeyRef = useRef<string>(teacherKey);
  const cleanedUpRoomIdRef = useRef<string | null>(null);
  const cleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentIdxRef = useRef<number>(0);
  const questionStartMsRef = useRef<number>(0);
  const activeQuestionsLenRef = useRef<number>(0);
  const timePerQuestionRef = useRef<number>(timePerQuestion);
  const summaryShownForIdxRef = useRef<number>(-1);
  const kickedPlayerIdsRef = useRef<Set<string>>(new Set());
  const kickedNicknamesRef = useRef<Set<string>>(new Set());
  const usedSessionQuestionIdsRef = useRef<Set<string>>(new Set());

  const tText = useCallback(
    (ky: string, ru: string) => (uiLang === "ru" ? ru : ky),
    [uiLang]
  );

  const getSubjectLabel = useCallback(
    (subj: string) => (uiLang === "ru" ? SUBJECT_RU_MAP[subj] || subj : subj),
    [uiLang]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedLang = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (savedLang === "ru" || savedLang === "ky") {
      setUiLang(savedLang);
    }
  }, []);

  const handleToggleLang = () => {
    const next: UiLang = uiLang === "ky" ? "ru" : "ky";
    setUiLang(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(UI_LANG_STORAGE_KEY, next);
    }
  };

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const target = pageContainerRef.current || document.documentElement;
        await target.requestFullscreen();
      }
    } catch {
      // ignore fullscreen errors
    }
  }, []);

  const translateQuestionListToRu = useCallback(async (items: Question[]) => {
    const missing = items.filter((q) => !q.id.startsWith("personal-"));
    if (missing.length === 0) return;

    const batchSize = 8;
    for (let i = 0; i < missing.length; i += batchSize) {
      const batch = missing.slice(i, i + batchSize);
      const updates: Record<string, { question: string; options: [string, string, string, string] }> =
        {};

      await Promise.all(
        batch.map(async (q) => {
          const [qRu, o0, o1, o2, o3] = await Promise.all([
            translateTextToRussian(q.question),
            translateTextToRussian(q.options[0]),
            translateTextToRussian(q.options[1]),
            translateTextToRussian(q.options[2]),
            translateTextToRussian(q.options[3]),
          ]);
          updates[q.id] = {
            question: qRu,
            options: [o0, o1, o2, o3],
          };
        })
      );

      setTranslatedQuestionsCache((prev) => ({ ...prev, ...updates }));
    }
  }, []);

  const localizeQuestion = useCallback(
    (q: Question): Question => {
      if (uiLang !== "ru") return q;
      if (q.id.startsWith("personal-")) return q;
      const cached = translatedQuestionsCache[q.id];
      if (cached) {
        return {
          ...q,
          question: cached.question,
          options: cached.options,
        };
      }
      return {
        ...q,
        question: fallbackTranslateKyToRu(q.question),
        options: [
          fallbackTranslateKyToRu(q.options[0]),
          fallbackTranslateKyToRu(q.options[1]),
          fallbackTranslateKyToRu(q.options[2]),
          fallbackTranslateKyToRu(q.options[3]),
        ],
      };
    },
    [uiLang, translatedQuestionsCache]
  );

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);

  useEffect(() => {
    teacherKeyRef.current = teacherKey;
  }, [teacherKey]);

  useEffect(() => {
    timePerQuestionRef.current = timePerQuestion;
  }, [timePerQuestion]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [questionEndTime, setQuestionEndTime] = useState<number>(0);
  const [questionStartIso, setQuestionStartIso] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [answeredPlayers, setAnsweredPlayers] = useState<string[]>([]);

  useEffect(() => {
    currentIdxRef.current = currentIdx;
  }, [currentIdx]);

  const folderStorageKey = useMemo(
    () => `${FOLDER_STORAGE_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const foldersMetaKey = useMemo(
    () => `${FOLDERS_META_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const tourFoldersStorageKey = useMemo(
    () => `${TOUR_FOLDERS_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const usedDbQuestionsKey = useMemo(
    () => `${USED_DB_QUESTIONS_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const usedSubjectQuestionsKey = useMemo(
    () => `${USED_SUBJECT_QUESTIONS_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const usedFolderQuestionsKey = useMemo(
    () => `${USED_FOLDER_QUESTIONS_KEY_PREFIX}:${teacherKey || "pending"}`,
    [teacherKey]
  );

  const fetchSubjectQuestionsFromSupabase = useCallback(async () => {
    setLoadingSubjects(true);
    try {
      const pageSize = 1000;
      let from = 0;
      let allRows: Array<Record<string, unknown>> = [];

      while (true) {
        const { data, error } = await supabase
          .from("quiz_subject_questions")
          .select("id, subject, tour, question, option_a, option_b, option_c, option_d, correct_index")
          .order("id", { ascending: true })
          .range(from, from + pageSize - 1);

        if (error) {
          console.error("quiz_subject_questions load error:", error.message);
          break;
        }

        if (!Array.isArray(data) || data.length === 0) break;

        allRows = allRows.concat(data);
        if (data.length < pageSize) break;
        from += pageSize;
      }

      if (allRows.length > 0) {
        const grouped: Record<string, Question[]> = {};
        allRows.forEach((row) => {
          const rawSubj = String(row.subject || "");
          const mappedSubj = normalizeSubjectName(rawSubj);
          if (!mappedSubj) return;
          if (!grouped[mappedSubj]) grouped[mappedSubj] = [];
          const tourVal = row.tour === 2 || row.tour === 3 ? row.tour : 1;
          const correctVal =
            typeof row.correct_index === "number" &&
            row.correct_index >= 0 &&
            row.correct_index <= 3
              ? row.correct_index
              : 0;

          grouped[mappedSubj].push({
            id: String(row.id),
            tour: tourVal,
            subject: mappedSubj,
            question: String(row.question || ""),
            options: [
              String(row.option_a || ""),
              String(row.option_b || ""),
              String(row.option_c || ""),
              String(row.option_d || ""),
            ],
            correctIndex: correctVal,
          });
        });
        setSubjectBankMap(grouped);
      }
    } catch (err) {
      console.error("fetchSubjectQuestionsFromSupabase error:", err);
    } finally {
      setLoadingSubjects(false);
    }
  }, []);

  useEffect(() => {
    void fetchSubjectQuestionsFromSupabase();
  }, [fetchSubjectQuestionsFromSupabase]);

  useEffect(() => {
    if (uiLang !== "ru") return;
    if (sessionQuestions.length > 0) {
      void translateQuestionListToRu(sessionQuestions);
    } else if (sourceType === "database") {
      void translateQuestionListToRu(DATABASE_500_QUESTIONS.slice(0, 60));
    } else if (sourceType === "subjects") {
      void translateQuestionListToRu((subjectBankMap[selectedSubject] || []).slice(0, 60));
    }
  }, [
    uiLang,
    sessionQuestions,
    sourceType,
    selectedSubject,
    subjectBankMap,
    translateQuestionListToRu,
  ]);

  const totalLoadedSubjectQuestions = useMemo(() => {
    return Object.values(subjectBankMap).reduce((sum, list) => sum + list.length, 0);
  }, [subjectBankMap]);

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

  const scheduleDelayedCleanup = useCallback(
    (targetRoomId: string) => {
      if (cleanupTimerRef.current) {
        clearTimeout(cleanupTimerRef.current);
      }
      cleanupTimerRef.current = setTimeout(() => {
        if (screenRef.current === "finished" && roomIdRef.current === targetRoomId) {
          void cleanupFinishedRoomData(targetRoomId);
        }
      }, ROOM_CLEANUP_DELAY_MS);
    },
    [cleanupFinishedRoomData]
  );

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
      if (cleanupTimerRef.current) {
        clearTimeout(cleanupTimerRef.current);
      }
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
      const savedRoundFolders = window.localStorage.getItem(tourFoldersStorageKey);
      if (savedRoundFolders) {
        const parsedRF = JSON.parse(savedRoundFolders) as Record<string, TourRoundFolder[]>;
        const nextRF: Record<1 | 2 | 3, TourRoundFolder[]> = {
          1: Array.isArray(parsedRF?.[1]) ? parsedRF[1] : [],
          2: Array.isArray(parsedRF?.[2]) ? parsedRF[2] : [],
          3: Array.isArray(parsedRF?.[3]) ? parsedRF[3] : [],
        };
        setRoundFolders(nextRF);
        setSelectedRoundFolderId({
          1: nextRF[1][0]?.id ?? "",
          2: nextRF[2][0]?.id ?? "",
          3: nextRF[3][0]?.id ?? "",
        });
      }

      const savedUsed = window.localStorage.getItem(usedDbQuestionsKey);
      if (savedUsed) {
        const parsed = JSON.parse(savedUsed);
        if (Array.isArray(parsed)) setUsedDbIds(parsed);
      } else {
        setUsedDbIds([]);
      }

      const savedSubjUsed = window.localStorage.getItem(usedSubjectQuestionsKey);
      if (savedSubjUsed) {
        const parsedSubj = JSON.parse(savedSubjUsed);
        if (parsedSubj && typeof parsedSubj === "object") {
          setUsedSubjectIds(parsedSubj as Record<string, string[]>);
        }
      } else {
        setUsedSubjectIds({});
      }

      const savedFolderUsed = window.localStorage.getItem(usedFolderQuestionsKey);
      if (savedFolderUsed) {
        const parsedFolderUsed = JSON.parse(savedFolderUsed);
        if (parsedFolderUsed && typeof parsedFolderUsed === "object") {
          setUsedFolderIds(parsedFolderUsed as Record<string, string[]>);
        }
      } else {
        setUsedFolderIds({});
      }

      const savedFolder = window.localStorage.getItem(folderStorageKey);
      let activeQuestions: Question[] = [];
      if (savedFolder) {
        const parsedFolder = JSON.parse(savedFolder);
        if (Array.isArray(parsedFolder)) {
          activeQuestions = filterActiveFolderQuestions(parsedFolder, initialNow);
        }
      }

      const savedFoldersMeta = window.localStorage.getItem(foldersMetaKey);
      let activeFolders: CustomFolder[] = [];
      if (savedFoldersMeta) {
        const parsedMeta = JSON.parse(savedFoldersMeta);
        if (Array.isArray(parsedMeta)) {
          activeFolders = filterActiveFoldersMeta(parsedMeta, initialNow);
        }
      }

      if (activeQuestions.length > 0 && activeFolders.length === 0) {
        const defaultFolderId = `folder-default-${initialNow}`;
        const maxExp = Math.max(
          initialNow + FORTY_EIGHT_HOURS_MS,
          ...activeQuestions.map((q) => new Date(q.expires_at || initialNow).getTime())
        );
        const defaultFolder: CustomFolder = {
          id: defaultFolderId,
          name: "Менин папкаң",
          createdAt: initialNow,
          expires_at: new Date(maxExp).toISOString(),
        };
        activeFolders = [defaultFolder];
        activeQuestions = activeQuestions.map((q) => ({
          ...q,
          folderId: q.folderId || defaultFolderId,
          folderName: q.folderName || defaultFolder.name,
        }));
      } else if (activeQuestions.some((q) => !q.folderId) && activeFolders.length > 0) {
        const fallback = activeFolders[0];
        activeQuestions = activeQuestions.map((q) => ({
          ...q,
          folderId: q.folderId || fallback.id,
          folderName: q.folderName || fallback.name,
        }));
      }

      setFolders(activeFolders);
      setFolderQuestions(activeQuestions);

      if (activeFolders.length > 0) {
        setSelectedFolderId((prev) =>
          prev && activeFolders.some((f) => f.id === prev) ? prev : activeFolders[0].id
        );
        setTourConfigs((prev) => ({
          1: { ...prev[1], folderId: prev[1].folderId || activeFolders[0].id },
          2: { ...prev[2], folderId: prev[2].folderId || activeFolders[0].id },
          3: { ...prev[3], folderId: prev[3].folderId || activeFolders[0].id },
        }));
      }

      window.localStorage.setItem(folderStorageKey, JSON.stringify(activeQuestions));
      window.localStorage.setItem(foldersMetaKey, JSON.stringify(activeFolders));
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
            // ignore
          }
          return cleaned;
        }
        return prev;
      });

      setFolders((prev) => {
        const cleanedFolders = filterActiveFoldersMeta(prev, tickNow);
        if (cleanedFolders.length !== prev.length) {
          try {
            window.localStorage.setItem(foldersMetaKey, JSON.stringify(cleanedFolders));
          } catch {
            // ignore
          }
          return cleanedFolders;
        }
        return prev;
      });
    }, 30000);

    return () => clearInterval(clockTimer);
  }, [
    teacherKey,
    folderStorageKey,
    foldersMetaKey,
    tourFoldersStorageKey,
    usedDbQuestionsKey,
    usedSubjectQuestionsKey,
    usedFolderQuestionsKey,
  ]);

  const persistRoundFolders = useCallback(
    (next: Record<1 | 2 | 3, TourRoundFolder[]>) => {
      setRoundFolders(next);
      if (typeof window !== "undefined" && teacherKey) {
        try {
          window.localStorage.setItem(tourFoldersStorageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
    },
    [teacherKey, tourFoldersStorageKey]
  );

  const handleCreateRoundFolder = useCallback(() => {
    const trimmed = newRoundFolderName.trim();
    if (!trimmed) return;
    const created: TourRoundFolder = {
      id: `round-${prepTourTab}-${Date.now()}`,
      name: trimmed,
      tour: prepTourTab,
      questionIds: [],
      createdAt: Date.now(),
    };
    const next: Record<1 | 2 | 3, TourRoundFolder[]> = {
      ...roundFolders,
      [prepTourTab]: [created, ...(roundFolders[prepTourTab] || [])],
    };
    persistRoundFolders(next);
    setSelectedRoundFolderId((prev) => ({ ...prev, [prepTourTab]: created.id }));
    setNewRoundFolderName("");
  }, [newRoundFolderName, prepTourTab, roundFolders, persistRoundFolders]);

  const activeRoundFolder = useMemo(() => {
    const list = roundFolders[prepTourTab] || [];
    const selId = selectedRoundFolderId[prepTourTab];
    return list.find((f) => f.id === selId) ?? null;
  }, [roundFolders, prepTourTab, selectedRoundFolderId]);

  const validFolders = useMemo(() => {
    if (!nowMs) return folders;
    return filterActiveFoldersMeta(folders, nowMs);
  }, [folders, nowMs]);

  const validFolderList = useMemo(() => {
    if (!nowMs) return folderQuestions;
    return filterActiveFolderQuestions(folderQuestions, nowMs);
  }, [folderQuestions, nowMs]);

  const getFolderQuestionsCount = useCallback(
    (folderId: string) => validFolderList.filter((q) => q.folderId === folderId).length,
    [validFolderList]
  );

  const parsedBulkQuestions = useMemo(
    () => parseBulkQuestionsText(bulkText),
    [bulkText]
  );

  const candidateQuestionsForPrep = useMemo(() => {
    const activeCfg: TourSourceConfig = multiTourMode
      ? tourConfigs[prepTourTab]
      : {
          sourceType,
          subject: selectedSubject,
          folderId: selectedFolderId,
        };

    let pool: Question[] = [];
    if (activeCfg.sourceType === "folder") {
      pool = activeCfg.folderId
        ? validFolderList.filter((q) => q.folderId === activeCfg.folderId)
        : validFolderList;
    } else if (activeCfg.sourceType === "subjects") {
      pool = subjectBankMap[activeCfg.subject] || [];
    } else {
      pool = DATABASE_500_QUESTIONS;
    }

    const usedInOtherTours = new Set(
      ([1, 2, 3] as const)
        .filter((t) => t !== prepTourTab)
        .flatMap((t) => (preparedTourQuestions[t] || []).map((q) => q.id))
    );

    const uniquePool = pool.filter((item) => !usedInOtherTours.has(item.id));

    const q = prepSearch.trim().toLowerCase();
    if (!q) return uniquePool.slice(0, 50);
    return uniquePool.filter((item) => item.question.toLowerCase().includes(q)).slice(0, 50);
  }, [
    multiTourMode,
    tourConfigs,
    prepTourTab,
    sourceType,
    selectedSubject,
    selectedFolderId,
    validFolderList,
    subjectBankMap,
    prepSearch,
    preparedTourQuestions,
  ]);

  const handleAddPreparedQuestionToTour = useCallback(
    (targetTour: 1 | 2 | 3, item: Question) => {
      setPreparedTourQuestions((prev) => {
        const current = prev[targetTour] || [];
        if (current.some((x) => x.id === item.id)) return prev;
        return {
          ...prev,
          [targetTour]: [...current, { ...item, tour: targetTour }],
        };
      });
    },
    []
  );

  const handleRemovePreparedQuestionFromTour = useCallback(
    (targetTour: 1 | 2 | 3, questionId: string) => {
      setPreparedTourQuestions((prev) => ({
        ...prev,
        [targetTour]: (prev[targetTour] || []).filter((x) => x.id !== questionId),
      }));
    },
    []
  );

  const handleToggleQuestionInRoundFolder = useCallback(
    (questionId: string) => {
      if (!activeRoundFolder) return;
      const exists = activeRoundFolder.questionIds.includes(questionId);
      const nextIds = exists
        ? activeRoundFolder.questionIds.filter((id) => id !== questionId)
        : [...activeRoundFolder.questionIds, questionId];

      const next: Record<1 | 2 | 3, TourRoundFolder[]> = {
        ...roundFolders,
        [prepTourTab]: (roundFolders[prepTourTab] || []).map((f) =>
          f.id === activeRoundFolder.id ? { ...f, questionIds: nextIds } : f
        ),
      };
      persistRoundFolders(next);
    },
    [activeRoundFolder, roundFolders, prepTourTab, persistRoundFolders]
  );

  const handleAddRoundFolderQuestionsToTour = useCallback(() => {
    if (!activeRoundFolder) return;
    const allPools: Question[] = [
      ...validFolderList,
      ...Object.values(subjectBankMap).flat(),
      ...DATABASE_500_QUESTIONS,
    ];
    const byId = new Map(allPools.map((q) => [q.id, q]));

    for (const qId of activeRoundFolder.questionIds) {
      const found = byId.get(qId);
      if (found) {
        handleAddPreparedQuestionToTour(prepTourTab, found);
      }
    }
  }, [activeRoundFolder, validFolderList, subjectBankMap, prepTourTab, handleAddPreparedQuestionToTour]);

  const pickNonRepeatingDatabaseQuestions = useCallback(
    (selectedTour: 1 | 2 | 3, count: number, excludeIds?: Set<string>) => {
      const tourPool = DATABASE_500_QUESTIONS.filter((q) => q.tour === selectedTour);
      const pool = tourPool.length > 0 ? tourPool : DATABASE_500_QUESTIONS;

      const usedSet = new Set(usedDbIds);
      let unusedPool = pool.filter(
        (q) => !usedSet.has(q.id) && !excludeIds?.has(q.id)
      );

      let nextUsedIds = [...usedDbIds];
      if (unusedPool.length < count) {
        const poolIds = new Set(pool.map((p) => p.id));
        nextUsedIds = nextUsedIds.filter((id) => !poolIds.has(id));
        unusedPool = pool.filter((q) => !excludeIds?.has(q.id));
        if (unusedPool.length === 0) unusedPool = [...pool];
      }

      const chosen = shuffleArray(unusedPool).slice(0, Math.min(count, unusedPool.length));
      const updatedUsed = Array.from(new Set([...nextUsedIds, ...chosen.map((c) => c.id)]));

      setUsedDbIds(updatedUsed);
      if (typeof window !== "undefined" && teacherKey) {
        window.localStorage.setItem(usedDbQuestionsKey, JSON.stringify(updatedUsed));
      }

      return chosen.map((q) => ({ ...q, tour: selectedTour }));
    },
    [usedDbIds, teacherKey, usedDbQuestionsKey]
  );

  const pickNonRepeatingSubjectQuestions = useCallback(
    (
      subj: SubjectName,
      selectedTour: 1 | 2 | 3,
      count: number,
      excludeIds?: Set<string>
    ) => {
      const allSubjPool = subjectBankMap[subj] || [];
      if (allSubjPool.length === 0) return [];

      const prevUsed = usedSubjectIds[subj] || [];
      const usedSet = new Set(prevUsed);

      let candidates = allSubjPool.filter(
        (q) => !excludeIds?.has(q.id) && !usedSet.has(q.id)
      );

      if (candidates.length < count) {
        candidates = allSubjPool.filter((q) => !excludeIds?.has(q.id));
      }

      if (candidates.length === 0) {
        candidates = [...allSubjPool];
      }

      const chosen = shuffleArray(candidates).slice(0, Math.min(count, candidates.length));
      const updatedUsed = Array.from(new Set([...prevUsed, ...chosen.map((c) => c.id)]));

      const nextMap = { ...usedSubjectIds, [subj]: updatedUsed };
      setUsedSubjectIds(nextMap);
      if (typeof window !== "undefined" && teacherKey) {
        window.localStorage.setItem(usedSubjectQuestionsKey, JSON.stringify(nextMap));
      }

      return chosen.map((q) => ({ ...q, tour: selectedTour }));
    },
    [subjectBankMap, usedSubjectIds, teacherKey, usedSubjectQuestionsKey]
  );

  const pickFolderQuestions = useCallback(
    (
      selectedTour: 1 | 2 | 3,
      count: number,
      targetFolderId?: string | null,
      excludeIds?: Set<string>
    ) => {
      const currentNow = Date.now();
      const validFolder = filterActiveFolderQuestions(folderQuestions, currentNow);
      const byFolder = targetFolderId
        ? validFolder.filter((q) => q.folderId === targetFolderId)
        : validFolder;

      const poolBase = byFolder.length > 0 ? byFolder : validFolder;
      if (poolBase.length === 0) return [];

      const folderMeta = folders.find((f) => f.id === targetFolderId);
      const folderKey = targetFolderId || "all";
      const prevUsed = usedFolderIds[folderKey] || [];
      const usedSet = new Set(prevUsed);
      let unusedPool = poolBase.filter(
        (q) => !usedSet.has(q.id) && !excludeIds?.has(q.id)
      );
      let nextUsed = [...prevUsed];

      if (unusedPool.length < count) {
        nextUsed = [];
        unusedPool = poolBase.filter((q) => !excludeIds?.has(q.id));
        if (unusedPool.length === 0) unusedPool = [...poolBase];
      }

      const chosen = shuffleArray(unusedPool).slice(0, Math.min(count, unusedPool.length));
      const updatedUsed = Array.from(new Set([...nextUsed, ...chosen.map((c) => c.id)]));
      const nextMap = { ...usedFolderIds, [folderKey]: updatedUsed };

      setUsedFolderIds(nextMap);
      if (typeof window !== "undefined" && teacherKey) {
        window.localStorage.setItem(usedFolderQuestionsKey, JSON.stringify(nextMap));
      }

      return chosen.map((q) => ({
        ...q,
        tour: selectedTour,
        folderName: q.folderName || folderMeta?.name || "Өзүнчө папка",
      }));
    },
    [folderQuestions, folders, usedFolderIds, teacherKey, usedFolderQuestionsKey]
  );

  const availableCountForCurrentSource = useMemo(() => {
    if (multiTourMode) {
      let total = 0;
      ([1, 2, 3] as const).forEach((t) => {
        const prepared = preparedTourQuestions[t] || [];
        if (prepared.length > 0) {
          total += prepared.length;
          return;
        }
        const cfg = tourConfigs[t];
        if (cfg.sourceType === "folder") {
          const pool = cfg.folderId
            ? validFolderList.filter((q) => q.folderId === cfg.folderId)
            : validFolderList;
          total += Math.min(questionCount, pool.length);
        } else if (cfg.sourceType === "subjects") {
          const pool = subjectBankMap[cfg.subject] || [];
          total += Math.min(questionCount, pool.length);
        } else {
          const pool = DATABASE_500_QUESTIONS.filter((q) => q.tour === t);
          total += Math.min(questionCount, pool.length);
        }
      });
      return total;
    }

    const preparedForTour = preparedTourQuestions[tour] || [];
    if (preparedForTour.length > 0) {
      return preparedForTour.length;
    }

    if (sourceType === "folder") {
      const pool = selectedFolderId
        ? validFolderList.filter((q) => q.folderId === selectedFolderId)
        : validFolderList;
      return Math.min(questionCount, pool.length);
    }
    if (sourceType === "subjects") {
      const subjPool = subjectBankMap[selectedSubject] || [];
      return Math.min(questionCount, subjPool.length);
    }
    const tourPool = DATABASE_500_QUESTIONS.filter((q) => q.tour === tour);
    return Math.min(questionCount, tourPool.length);
  }, [
    multiTourMode,
    preparedTourQuestions,
    tourConfigs,
    sourceType,
    validFolderList,
    selectedFolderId,
    tour,
    questionCount,
    selectedSubject,
    subjectBankMap,
  ]);

  const activeQuestions = useMemo(
    () => sessionQuestions.map(localizeQuestion),
    [sessionQuestions, localizeQuestion]
  );
  const currentQuestion = activeQuestions[currentIdx];

  useEffect(() => {
    activeQuestionsLenRef.current = activeQuestions.length;
  }, [activeQuestions.length]);

  const optionVoteCounts = useMemo(() => {
    const counts = [0, 0, 0, 0];

    joinedPlayers.forEach((player) => {
      const hasOption =
        player.answeredInCurrentRound &&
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

  const rankedPlayers = useMemo(() => {
    return [...joinedPlayers].sort((a, b) => b.points - a.points);
  }, [joinedPlayers]);

  const podiumPlayers = useMemo(() => {
    if (finalStandings.length > 0) {
      return [...finalStandings].sort((a, b) => b.points - a.points);
    }
    return rankedPlayers;
  }, [finalStandings, rankedPlayers]);

  const topThreePlayers = useMemo(() => {
    return podiumPlayers.slice(0, 3);
  }, [podiumPlayers]);

  const firstPlace = topThreePlayers[0];
  const secondPlace = topThreePlayers[1];
  const thirdPlace = topThreePlayers[2];

  const isIntermediateTourFinish = useMemo(() => {
    return screen === "finished" && tourQueueIndex + 1 < tourQueue.length;
  }, [screen, tourQueueIndex, tourQueue.length]);

  const nextTourInQueue = useMemo(() => {
    if (!isIntermediateTourFinish) return null;
    return tourQueue[tourQueueIndex + 1] ?? null;
  }, [isIntermediateTourFinish, tourQueue, tourQueueIndex]);

  const cleanHostOrigin = useMemo(() => {
    const trimmed = hostAddress.trim().replace(/\/+$/, "");
    if (!trimmed || trimmed.includes("localhost") || trimmed.includes("127.0.0.1")) {
      if (
        typeof window !== "undefined" &&
        window.location.origin &&
        !window.location.origin.includes("localhost")
      ) {
        return window.location.origin;
      }
      return trimmed || "https://bilim-bulagy.kg";
    }
    return trimmed;
  }, [hostAddress]);

  const shareUrl = useMemo(() => {
    const params = new URLSearchParams({
      room: roomCode,
      tour: String(activeTourRound),
      sec: String(timePerQuestion),
      mode: playerMode,
      lang: uiLang,
    });
    return `${cleanHostOrigin}/games/bilim-quiz/play?${params.toString()}`;
  }, [cleanHostOrigin, roomCode, activeTourRound, timePerQuestion, playerMode, uiLang]);

  const qrImageUrl = useMemo(() => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=10&data=${encodeURIComponent(
      shareUrl
    )}`;
  }, [shareUrl]);

  const handleKickPlayer = useCallback(async (player: JoinedPlayer) => {
    if (player.id) kickedPlayerIdsRef.current.add(player.id);
    if (player.nickname) kickedNicknamesRef.current.add(player.nickname);

    if (player.id && roomIdRef.current) {
      try {
        await supabase
          .from("quiz_players")
          .delete()
          .eq("id", player.id)
          .eq("room_id", roomIdRef.current);
      } catch {
        // ignore
      }
    }
    setJoinedPlayers((prev) => {
      const filtered = prev.filter((p) =>
        player.id ? p.id !== player.id : p.nickname !== player.nickname
      );
      const answeredNames = Array.from(
        new Set(filtered.filter((pl) => pl.answeredInCurrentRound).map((pl) => pl.nickname))
      );
      setAnsweredCount(answeredNames.length);
      setAnsweredPlayers(answeredNames);
      return filtered;
    });
  }, []);

  const ensureSupabaseRoom = useCallback(
    async (pin: string) => {
      const cleanPin = pin.trim();
      if (!cleanPin) return null;

      if (cleanupTimerRef.current) {
        clearTimeout(cleanupTimerRef.current);
        cleanupTimerRef.current = null;
      }

      const ownerKey = teacherKeyRef.current || (await resolveTeacherAccountKey());
      if (!teacherKeyRef.current) {
        setTeacherKey(ownerKey);
      }

      const activeFolderName =
        validFolders.find((f) => f.id === selectedFolderId)?.name || null;

      try {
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
              folder_name: sourceType === "folder" ? activeFolderName : null,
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
            folder_name: sourceType === "folder" ? activeFolderName : null,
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
      } catch (err) {
        console.error("ensureSupabaseRoom error:", err);
      }
      return null;
    },
    [timePerQuestion, tour, sourceType, selectedFolderId, validFolders]
  );

  const syncPlayersFromSupabase = useCallback(
    async (targetRoomId: string, qIdx: number): Promise<JoinedPlayer[]> => {
      try {
        const { data: players } = await supabase
          .from("quiz_players")
          .select("*")
          .eq("room_id", targetRoomId)
          .order("id", { ascending: true });

        if (!players) return [];

        const currentStartMs = questionStartMsRef.current;
        const staleCutoffMs = Date.now() - 45000;

        const activeRows = players.filter((rawRow) => {
          const p = rawRow as Record<string, unknown>;
          const id = typeof p.id === "string" ? p.id : "";
          const nickname = typeof p.nickname === "string" ? p.nickname : "";

          if (id && kickedPlayerIdsRef.current.has(id)) return false;
          if (!id && nickname && kickedNicknamesRef.current.has(nickname)) return false;

          if (screenRef.current === "waiting-lobby") {
            const seenRaw =
              (typeof p.last_seen_at === "string" && p.last_seen_at) ||
              (typeof p.updated_at === "string" && p.updated_at) ||
              null;
            if (seenRaw && new Date(seenRaw).getTime() < staleCutoffMs) {
              return false;
            }
          }
          return true;
        });

        const mappedPlayers: JoinedPlayer[] = activeRows.map((rawRow, idx) => {
          const p = rawRow as Record<string, unknown>;
          const selectedOpt = parseSelectedOptionIndex(p, qIdx);
          const answeredTs = extractAnsweredTimestamp(p);

          let answeredInCurrentRound = false;
          if (selectedOpt !== null) {
            if (answeredTs && currentStartMs > 0) {
              const ansMs = new Date(answeredTs).getTime();
              answeredInCurrentRound = ansMs >= currentStartMs - 1500;
            } else {
              answeredInCurrentRound = currentStartMs === 0;
            }
          }

          return {
            id: typeof p.id === "string" ? p.id : undefined,
            nickname: typeof p.nickname === "string" && p.nickname ? p.nickname : "Оюнчу",
            avatar: typeof p.avatar === "string" && p.avatar ? p.avatar : "😎",
            colorClass: PLAYER_CARD_COLORS[idx % PLAYER_CARD_COLORS.length],
            points: typeof p.score === "number" ? p.score : 0,
            selectedOption: answeredInCurrentRound ? selectedOpt : null,
            lastAnsweredAt: answeredTs,
            answeredInCurrentRound,
          };
        });

        setJoinedPlayers(mappedPlayers);

        const answeredList = mappedPlayers
          .filter((pl) => pl.answeredInCurrentRound)
          .map((pl) => pl.nickname);

        setAnsweredPlayers(Array.from(new Set(answeredList)));
        setAnsweredCount(answeredList.length);
        return mappedPlayers;
      } catch {
        return [];
      }
    },
    []
  );

  useEffect(() => {
    if (!roomId) return;

    void syncPlayersFromSupabase(roomId, currentIdxRef.current);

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
          void syncPlayersFromSupabase(roomId, currentIdxRef.current);
        }
      )
      .subscribe();

    const answerBroadcastChannel = supabase
      .channel(`room-answers-${roomId}`)
      .on("broadcast", { event: "player_answer" }, (msg) => {
        const payload = msg.payload as {
          playerId?: string | null;
          nickname?: string;
          avatar?: string;
          questionIndex?: number;
          selectedOption?: number;
          score?: number;
        };
        if (typeof payload.selectedOption !== "number") return;
        if (
          typeof payload.questionIndex === "number" &&
          payload.questionIndex !== currentIdxRef.current
        ) {
          return;
        }

        setJoinedPlayers((prev) => {
          const exists = prev.some((p) =>
            payload.playerId
              ? p.id === payload.playerId
              : Boolean(payload.nickname && p.nickname === payload.nickname)
          );

          const nowIso = new Date().toISOString();
          const updated = exists
            ? prev.map((p) => {
                const isMatch = payload.playerId
                  ? p.id === payload.playerId
                  : Boolean(payload.nickname && p.nickname === payload.nickname);
                if (!isMatch) return p;
                return {
                  ...p,
                  points: typeof payload.score === "number" ? payload.score : p.points,
                  selectedOption: payload.selectedOption!,
                  lastAnsweredAt: nowIso,
                  answeredInCurrentRound: true,
                };
              })
            : [
                ...prev,
                {
                  id: payload.playerId || undefined,
                  nickname: payload.nickname || "Оюнчу",
                  avatar: payload.avatar || "😎",
                  colorClass: PLAYER_CARD_COLORS[prev.length % PLAYER_CARD_COLORS.length],
                  points: typeof payload.score === "number" ? payload.score : 0,
                  selectedOption: payload.selectedOption!,
                  lastAnsweredAt: nowIso,
                  answeredInCurrentRound: true,
                },
              ];

          const answeredNames = Array.from(
            new Set(updated.filter((pl) => pl.answeredInCurrentRound).map((pl) => pl.nickname))
          );
          setAnsweredCount(answeredNames.length);
          setAnsweredPlayers(answeredNames);
          return updated;
        });
      })
      .subscribe();

    const presenceChannel = supabase
      .channel(`room-presence-${roomId}`)
      .on("broadcast", { event: "player_joined" }, (msg) => {
        const payload = msg.payload as {
          playerId?: string | null;
          nickname?: string;
          avatar?: string;
          score?: number;
        };
        if (!payload.nickname && !payload.playerId) return;
        if (payload.playerId) kickedPlayerIdsRef.current.delete(payload.playerId);
        if (payload.nickname) kickedNicknamesRef.current.delete(payload.nickname);

        setJoinedPlayers((prev) => {
          const exists = prev.some((p) =>
            payload.playerId
              ? p.id === payload.playerId
              : Boolean(payload.nickname && p.nickname === payload.nickname)
          );
          if (exists) return prev;
          return [
            ...prev,
            {
              id: payload.playerId || undefined,
              nickname: payload.nickname || "Оюнчу",
              avatar: payload.avatar || "😎",
              colorClass: PLAYER_CARD_COLORS[prev.length % PLAYER_CARD_COLORS.length],
              points: typeof payload.score === "number" ? payload.score : 0,
              selectedOption: null,
              answeredInCurrentRound: false,
            },
          ];
        });
      })
      .on("broadcast", { event: "player_left" }, (msg) => {
        const payload = msg.payload as {
          playerId?: string | null;
          nickname?: string;
        };
        if (payload.playerId) kickedPlayerIdsRef.current.add(payload.playerId);
        if (payload.nickname) kickedNicknamesRef.current.add(payload.nickname);

        setJoinedPlayers((prev) => {
          const filtered = prev.filter((p) => {
            const matchedById = payload.playerId
              ? p.id === payload.playerId
              : Boolean(payload.nickname && p.nickname === payload.nickname);
            return !matchedById;
          });

          const answeredNames = Array.from(
            new Set(filtered.filter((pl) => pl.answeredInCurrentRound).map((pl) => pl.nickname))
          );
          setAnsweredCount(answeredNames.length);
          setAnsweredPlayers(answeredNames);
          return filtered;
        });
      })
      .subscribe();

    const pollTimer = setInterval(() => {
      void syncPlayersFromSupabase(roomId, currentIdxRef.current);
    }, 1200);

    return () => {
      clearInterval(pollTimer);
      supabase.removeChannel(channel);
      supabase.removeChannel(answerBroadcastChannel);
      supabase.removeChannel(presenceChannel);
    };
  }, [roomId, syncPlayersFromSupabase]);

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
    kickedPlayerIdsRef.current.clear();
    kickedNicknamesRef.current.clear();
    setRoomCode(randomPin);
    setRoomId(null);
    setJoinedPlayers([]);
    setFinalStandings([]);
    setAnsweredCount(0);
    setAnsweredPlayers([]);
  };

  const handleReturnToSetup = async () => {
    if (cleanupTimerRef.current) {
      clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
    if (screen === "finished" && roomId) {
      await cleanupFinishedRoomData(roomId);
    }
    setFinalStandings([]);
    setScreen("setup");
  };

  const handleOpenLobby = async () => {
    if (multiTourMode) {
      const hasAny = ([1, 2, 3] as const).some((t) => {
        if ((preparedTourQuestions[t] || []).length > 0) return true;
        const cfg = tourConfigs[t];
        if (cfg.sourceType === "folder") {
          return (
            cfg.folderId
              ? validFolderList.filter((q) => q.folderId === cfg.folderId)
              : validFolderList
          ).length > 0;
        }
        if (cfg.sourceType === "subjects") {
          return (subjectBankMap[cfg.subject] || []).length > 0;
        }
        return true;
      });
      if (!hasAny) {
        setStatusMessage(
          tText("Тандалган турларда суроо табылган жок.", "В выбранных турах вопросы не найдены.")
        );
        return;
      }
    } else {
      if ((preparedTourQuestions[tour] || []).length === 0) {
        if (sourceType === "folder") {
          const pool = selectedFolderId
            ? validFolderList.filter((q) => q.folderId === selectedFolderId)
            : validFolderList;
          if (pool.length === 0) {
            setStatusMessage(
              tText(
                "«Өзүнчө папка» азырынча бош. Алгач «+ Жаңы папка» же «+ Суроо кошуу» аркылуу папка жана суроо түзүңүз.",
                "«Отдельная папка» пока пуста. Сначала создайте папку и вопрос."
              )
            );
            return;
          }
        }
        if (sourceType === "subjects") {
          const subjPool = subjectBankMap[selectedSubject] || [];
          if (subjPool.length === 0) {
            setStatusMessage(
              tText(
                `«${selectedSubject}» сабагына базада азырынча суроо жүктөлө элек.`,
                `По предмету «${getSubjectLabel(selectedSubject)}» вопросы ещё не загружены.`
              )
            );
            return;
          }
        }
      }
    }

    kickedPlayerIdsRef.current.clear();
    kickedNicknamesRef.current.clear();
    setJoinedPlayers([]);
    setFinalStandings([]);
    setShowLobbyQr(true);
    setScreen("waiting-lobby");
    await ensureSupabaseRoom(roomCode);
  };

  const buildQuestionsForTour = useCallback(
    (
      cfg: TourSourceConfig,
      targetTour: 1 | 2 | 3,
      count: number,
      excludeIds?: Set<string>
    ): Question[] => {
      const prepared = preparedTourQuestions[targetTour] || [];
      if (prepared.length > 0) {
        return prepared.map((q) => ({ ...q, tour: targetTour }));
      }
      if (cfg.sourceType === "folder") {
        return pickFolderQuestions(targetTour, count, cfg.folderId, excludeIds);
      }
      if (cfg.sourceType === "subjects") {
        return pickNonRepeatingSubjectQuestions(cfg.subject, targetTour, count, excludeIds);
      }
      return pickNonRepeatingDatabaseQuestions(targetTour, count, excludeIds);
    },
    [
      preparedTourQuestions,
      pickFolderQuestions,
      pickNonRepeatingSubjectQuestions,
      pickNonRepeatingDatabaseQuestions,
    ]
  );

  const startTourRound = useCallback(
    async (
      targetTour: 1 | 2 | 3,
      queue: Array<1 | 2 | 3>,
      queueIdx: number,
      options?: {
        overrideFolderId?: string | null;
        resetScores?: boolean;
      }
    ) => {
      playBackgroundMusic();

      if (cleanupTimerRef.current) {
        clearTimeout(cleanupTimerRef.current);
        cleanupTimerRef.current = null;
      }

      if (options?.resetScores) {
        usedSessionQuestionIdsRef.current.clear();
      }

      const targetFolderId =
        options?.overrideFolderId !== undefined ? options.overrideFolderId : selectedFolderId;
      const cfg: TourSourceConfig = multiTourMode
        ? tourConfigs[targetTour]
        : {
            sourceType,
            subject: selectedSubject,
            folderId: targetFolderId,
          };

      const resolvedFolderName =
        cfg.sourceType === "folder"
          ? validFolders.find((f) => f.id === (cfg.folderId ?? targetFolderId))?.name ||
            "Өзүнчө папка"
          : null;

      const chosen = buildQuestionsForTour(
        cfg,
        targetTour,
        questionCount,
        usedSessionQuestionIdsRef.current
      );
      if (chosen.length === 0) {
        setStatusMessage(
          cfg.sourceType === "folder"
            ? tText(
                `${targetTour}-тур үчүн тандалган папкада суроо жок же 48 сааттык мөөнөтү бүткөн.`,
                `Для ${targetTour} тура в папке нет вопросов или истёк срок 48 часов.`
              )
            : tText(
                `${targetTour}-тур үчүн суроолор табылган жок.`,
                `Вопросы для ${targetTour} тура не найдены.`
              )
        );
        setScreen("setup");
        return;
      }

      chosen.forEach((q) => usedSessionQuestionIdsRef.current.add(q.id));

      if (uiLang === "ru") {
        void translateQuestionListToRu(chosen);
      }

      let activeRoomId = roomId;
      if (!activeRoomId) {
        activeRoomId = await ensureSupabaseRoom(roomCode);
      }

      setTourQueue(queue);
      setTourQueueIndex(queueIdx);
      setActiveTourRound(targetTour);
      setSessionQuestions(chosen);
      activeQuestionsLenRef.current = chosen.length;

      const now = Date.now();
      const startIso = new Date(now).toISOString();
      const endTime = now + timePerQuestion * 1000;

      questionStartMsRef.current = now;
      summaryShownForIdxRef.current = -1;
      currentIdxRef.current = 0;

      if (options?.resetScores) {
        setFinalStandings([]);
        setJoinedPlayers((prev) =>
          prev.map((p) => ({
            ...p,
            points: 0,
            selectedOption: null,
            lastAnsweredAt: null,
            answeredInCurrentRound: false,
          }))
        );
      } else {
        setJoinedPlayers((prev) =>
          prev.map((p) => ({
            ...p,
            selectedOption: null,
            lastAnsweredAt: null,
            answeredInCurrentRound: false,
          }))
        );
      }

      setCurrentIdx(0);
      setAnsweredCount(0);
      setAnsweredPlayers([]);
      setQuestionStartIso(startIso);
      setQuestionEndTime(endTime);
      setTimeLeft(timePerQuestion);
      setScreen("playing");

      if (activeRoomId) {
        try {
          if (options?.resetScores) {
            await supabase.from("quiz_players").update({ score: 0 }).eq("room_id", activeRoomId);
          }

          await supabase
            .from("quiz_rooms")
            .update({
              status: "active",
              current_question_index: 0,
              question_started_at: startIso,
              sec_per_question: timePerQuestion,
              tour: targetTour,
              folder_name: resolvedFolderName,
              questions_json: chosen,
            })
            .eq("id", activeRoomId);
        } catch {
          // ignore update errors
        }
      }
    },
    [
      playBackgroundMusic,
      selectedFolderId,
      multiTourMode,
      tourConfigs,
      sourceType,
      selectedSubject,
      validFolders,
      buildQuestionsForTour,
      questionCount,
      tText,
      uiLang,
      translateQuestionListToRu,
      roomId,
      ensureSupabaseRoom,
      roomCode,
      timePerQuestion,
    ]
  );

  const handleStartGame = async (overrideFolderId?: string | null) => {
    const queue: Array<1 | 2 | 3> = multiTourMode
      ? [1, 2, 3]
      : Array.from({ length: plannedToursCount }, (_, i) => (i + 1) as 1 | 2 | 3);
    const firstTour = queue[0] ?? 1;
    await startTourRound(firstTour, queue, 0, {
      overrideFolderId,
      resetScores: true,
    });
  };

  const handleContinueNextTour = async () => {
    if (!nextTourInQueue) return;
    await startTourRound(nextTourInQueue, tourQueue, tourQueueIndex + 1, {
      resetScores: false,
    });
  };

  const handleStartFolderImmediately = async (folderId: string) => {
    setSourceType("folder");
    setSelectedFolderId(folderId);
    setMultiTourMode(false);
    const folderQs = filterActiveFolderQuestions(folderQuestions, Date.now()).filter(
      (q) => q.folderId === folderId
    );
    if (folderQs.length === 0) {
      setStatusMessage(
        tText(
          "Бул папкада азырынча суроо жок. Алгач суроо кошуңуз.",
          "В этой папке пока нет вопросов. Сначала добавьте вопрос."
        )
      );
      return;
    }
    setQuestionCount(Math.min(folderQs.length, MAX_QUESTIONS_PER_FOLDER));
    await handleStartGame(folderId);
  };

  const openQuestionSummary = useCallback(
    async (idxToShow: number) => {
      if (summaryShownForIdxRef.current === idxToShow) return;
      summaryShownForIdxRef.current = idxToShow;

      if (roomIdRef.current) {
        try {
          await Promise.race([
            syncPlayersFromSupabase(roomIdRef.current, idxToShow),
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]);
        } catch {
          // ignore
        }
      }
      setScreen("question-summary");
    },
    [syncPlayersFromSupabase]
  );

  const handleProceedFromSummary = useCallback(async () => {
    playBackgroundMusic();

    const activeRoomId = roomIdRef.current;
    const totalQuestions = activeQuestionsLenRef.current;
    const secPerQ = timePerQuestionRef.current;

    if (currentIdx + 1 < totalQuestions) {
      const nextIndex = currentIdx + 1;
      const now = Date.now();
      const nextStartIso = new Date(now).toISOString();
      const nextEndTime = now + secPerQ * 1000;

      questionStartMsRef.current = now;
      currentIdxRef.current = nextIndex;
      setCurrentIdx(nextIndex);
      setAnsweredCount(0);
      setAnsweredPlayers([]);
      setJoinedPlayers((prev) =>
        prev.map((p) => ({
          ...p,
          selectedOption: null,
          lastAnsweredAt: null,
          answeredInCurrentRound: false,
        }))
      );
      setQuestionStartIso(nextStartIso);
      setQuestionEndTime(nextEndTime);
      setTimeLeft(secPerQ);
      setScreen("playing");

      if (activeRoomId) {
        try {
          await supabase
            .from("quiz_rooms")
            .update({
              status: "active",
              current_question_index: nextIndex,
              question_started_at: nextStartIso,
              sec_per_question: secPerQ,
            })
            .eq("id", activeRoomId);
        } catch {
          // ignore
        }
      }
    } else {
      let latestStandings = [...rankedPlayers];
      if (activeRoomId) {
        try {
          const synced = (await Promise.race([
            syncPlayersFromSupabase(activeRoomId, currentIdx),
            new Promise<JoinedPlayer[]>((resolve) =>
              setTimeout(() => resolve([]), 1500)
            ),
          ])) as JoinedPlayer[];
          if (synced.length > 0) {
            latestStandings = [...synced].sort((a, b) => b.points - a.points);
          }
        } catch {
          // ignore
        }
        const hasMoreTours = tourQueueIndex + 1 < tourQueue.length;
        try {
          await supabase
            .from("quiz_rooms")
            .update({
              status: hasMoreTours ? "waiting" : "finished",
            })
            .eq("id", activeRoomId);
        } catch {
          // ignore
        }
        if (!hasMoreTours) {
          scheduleDelayedCleanup(activeRoomId);
        }
      }
      setFinalStandings(latestStandings);
      setScreen("finished");
    }
  }, [
    currentIdx,
    playBackgroundMusic,
    rankedPlayers,
    syncPlayersFromSupabase,
    tourQueueIndex,
    tourQueue.length,
    scheduleDelayedCleanup,
  ]);

  useEffect(() => {
    if (screen !== "playing" || !questionEndTime) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((questionEndTime - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        void openQuestionSummary(currentIdx);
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

  const handleCreateNewFolderOnly = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newFolderOnlyName.trim();
    if (!cleanName) return;

    const now = Date.now();
    setNowMs(now);
    const expiresAtIso = new Date(now + FORTY_EIGHT_HOURS_MS).toISOString();

    const activeFolders = filterActiveFoldersMeta(folders, now);
    const duplicate = activeFolders.find(
      (f) => f.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      setSelectedFolderId(duplicate.id);
      setOpenedFolderViewId(duplicate.id);
      setSourceType("folder");
      setShowCreateFolderModal(false);
      setNewFolderOnlyName("");
      setStatusMessage(
        tText(
          `«${duplicate.name}» папкасы мурунтан бар, тандалды.`,
          `Папка «${duplicate.name}» уже существует, выбрана.`
        )
      );
      return;
    }

    const createdFolderId = `folder-${now}-${Math.random().toString(36).slice(2, 6)}`;
    const newFolder: CustomFolder = {
      id: createdFolderId,
      name: cleanName,
      createdAt: now,
      expires_at: expiresAtIso,
    };

    const nextFolders = [newFolder, ...activeFolders];
    setFolders(nextFolders);
    setSelectedFolderId(createdFolderId);
    setOpenedFolderViewId(createdFolderId);
    setSourceType("folder");
    setTourConfigs((prev) => ({
      ...prev,
      [tour]: { ...prev[tour], sourceType: "folder", folderId: createdFolderId },
    }));

    if (typeof window !== "undefined") {
      window.localStorage.setItem(foldersMetaKey, JSON.stringify(nextFolders));
    }

    setShowCreateFolderModal(false);
    setNewFolderOnlyName("");
    setStatusMessage(
      tText(
        `«${cleanName}» жаңы папкасы кошулду (48 саат сакталат). Эми ичине суроо кошуңуз.`,
        `Создана новая папка «${cleanName}» (хранится 48 ч). Добавьте вопросы.`
      )
    );
  };

  const openAddModal = (targetFolderId?: string, forceNewFolder = false) => {
    const activeFolder = forceNewFolder
      ? null
      : validFolders.find((f) => f.id === targetFolderId) || null;

    setEditingQuestionId(null);
    setAddModalTab("single");
    setBulkText("");
    setBulkPreviewOpen(true);
    setModalFolderId(activeFolder ? activeFolder.id : "");
    setModalFolderName(activeFolder ? activeFolder.name : "");
    setNewQText("");
    setNewOptions(["", "", "", ""]);
    setNewCorrect(0);
    setShowAddModal(true);
  };

  const openEditModal = (item: Question) => {
    const parentFolder = validFolders.find((f) => f.id === item.folderId);
    setEditingQuestionId(item.id);
    setAddModalTab("single");
    setBulkText("");
    setModalFolderId(item.folderId || "");
    setModalFolderName(item.folderName || parentFolder?.name || "Менин папкаң");
    setNewQText(item.question);
    setNewOptions([...item.options] as [string, string, string, string]);
    setNewCorrect(item.correctIndex);
    setShowAddModal(true);
  };

  const resolveOrCreateFolderForModal = (
    now: number,
    expiresAtIso: string,
    cleanFolderName: string,
    currentFolderId: string
  ) => {
    let resolvedFolderId = currentFolderId;
    let nextFolders = filterActiveFoldersMeta(folders, now);

    const existingById = nextFolders.find((f) => f.id === resolvedFolderId);
    const existingByName = nextFolders.find(
      (f) => f.name.toLowerCase() === cleanFolderName.toLowerCase()
    );

    if (existingById) {
      resolvedFolderId = existingById.id;
      nextFolders = nextFolders.map((f) =>
        f.id === resolvedFolderId ? { ...f, name: cleanFolderName, expires_at: expiresAtIso } : f
      );
    } else if (existingByName) {
      resolvedFolderId = existingByName.id;
      nextFolders = nextFolders.map((f) =>
        f.id === resolvedFolderId ? { ...f, expires_at: expiresAtIso } : f
      );
    } else {
      resolvedFolderId = `folder-${now}-${Math.random().toString(36).slice(2, 6)}`;
      nextFolders = [
        {
          id: resolvedFolderId,
          name: cleanFolderName,
          createdAt: now,
          expires_at: expiresAtIso,
        },
        ...nextFolders,
      ];
    }

    return { resolvedFolderId, nextFolders };
  };

  const handleSaveBulkQuestionsToFolder = () => {
    if (parsedBulkQuestions.length === 0) return;

    const cleanFolderName = modalFolderName.trim() || "Жаңы папка";
    const now = Date.now();
    setNowMs(now);
    const expiresAtIso = new Date(now + FORTY_EIGHT_HOURS_MS).toISOString();

    const { resolvedFolderId, nextFolders } = resolveOrCreateFolderForModal(
      now,
      expiresAtIso,
      cleanFolderName,
      modalFolderId
    );

    const activeQuestionsNow = filterActiveFolderQuestions(folderQuestions, now);
    const folderCurrentCount = activeQuestionsNow.filter(
      (q) => q.folderId === resolvedFolderId
    ).length;
    const remainingCapacity = Math.max(0, MAX_QUESTIONS_PER_FOLDER - folderCurrentCount);

    if (remainingCapacity === 0) {
      setStatusMessage(
        tText(
          `«${cleanFolderName}» папкасында максималдуу ${MAX_QUESTIONS_PER_FOLDER} суроо бар. Башка папка түзүңүз.`,
          `В папке «${cleanFolderName}» максимум ${MAX_QUESTIONS_PER_FOLDER} вопросов. Создайте новую папку.`
        )
      );
      return;
    }

    const toInsert = parsedBulkQuestions.slice(0, remainingCapacity);
    const skippedCount = parsedBulkQuestions.length - toInsert.length;

    const createdItems: Question[] = toInsert.map((pq, i) => ({
      id: `personal-${now}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      tour,
      folderId: resolvedFolderId,
      folderName: cleanFolderName,
      question: pq.question,
      options: pq.options,
      correctIndex: pq.correctIndex,
      expires_at: expiresAtIso,
    }));

    setFolders(nextFolders);
    setSelectedFolderId(resolvedFolderId);
    setTourConfigs((prev) => ({
      ...prev,
      [tour]: { ...prev[tour], sourceType: "folder", folderId: resolvedFolderId },
    }));

    if (typeof window !== "undefined") {
      window.localStorage.setItem(foldersMetaKey, JSON.stringify(nextFolders));
    }

    setFolderQuestions((prev) => {
      const updated = [...createdItems, ...filterActiveFolderQuestions(prev, now)];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(folderStorageKey, JSON.stringify(updated));
      }
      return updated;
    });

    const newTotal = folderCurrentCount + createdItems.length;
    setStatusMessage(
      skippedCount > 0
        ? tText(
            `${createdItems.length} суроо «${cleanFolderName}» папкасына сакталды (${skippedCount} суроо ${MAX_QUESTIONS_PER_FOLDER} чегинен улам өткөрүлдү • 48 саат).`,
            `Сохранено ${createdItems.length} вопросов в «${cleanFolderName}» (пропущено ${skippedCount} из-за лимита ${MAX_QUESTIONS_PER_FOLDER}).`
          )
        : tText(
            `${createdItems.length} суроо «${cleanFolderName}» папкасына сакталды (${newTotal}/${MAX_QUESTIONS_PER_FOLDER} • 48 саат).`,
            `Сохранено ${createdItems.length} вопросов в «${cleanFolderName}» (${newTotal}/${MAX_QUESTIONS_PER_FOLDER} • 48 ч).`
          )
    );

    setSourceType("folder");
    setBulkText("");
    setAddModalTab("single");
    setShowAddModal(false);
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestionId && addModalTab === "bulk") {
      handleSaveBulkQuestionsToFolder();
      return;
    }

    if (!newQText.trim() || newOptions.some((opt) => !opt.trim())) return;

    const cleanFolderName = modalFolderName.trim() || "Жаңы папка";
    const now = Date.now();
    setNowMs(now);
    const expiresAtIso = new Date(now + FORTY_EIGHT_HOURS_MS).toISOString();

    const cleanedOptions: [string, string, string, string] = [
      newOptions[0].trim(),
      newOptions[1].trim(),
      newOptions[2].trim(),
      newOptions[3].trim(),
    ];

    const { resolvedFolderId, nextFolders } = resolveOrCreateFolderForModal(
      now,
      expiresAtIso,
      cleanFolderName,
      modalFolderId
    );

    const activeQuestionsNow = filterActiveFolderQuestions(folderQuestions, now);
    const folderCurrentCount = activeQuestionsNow.filter(
      (q) => q.folderId === resolvedFolderId && q.id !== editingQuestionId
    ).length;

    if (!editingQuestionId && folderCurrentCount >= MAX_QUESTIONS_PER_FOLDER) {
      setStatusMessage(
        tText(
          `«${cleanFolderName}» папкасында максималдуу ${MAX_QUESTIONS_PER_FOLDER} суроо бар. Жаңы суроо кошуу үчүн эскисин өчүрүңүз же башка папка түзүңүз.`,
          `В папке «${cleanFolderName}» максимум ${MAX_QUESTIONS_PER_FOLDER} вопросов. Удалите старый или создайте новую папку.`
        )
      );
      return;
    }

    setFolders(nextFolders);
    setSelectedFolderId(resolvedFolderId);
    setTourConfigs((prev) => ({
      ...prev,
      [tour]: { ...prev[tour], sourceType: "folder", folderId: resolvedFolderId },
    }));

    if (typeof window !== "undefined") {
      window.localStorage.setItem(foldersMetaKey, JSON.stringify(nextFolders));
    }

    if (editingQuestionId) {
      setFolderQuestions((prev) => {
        const active = filterActiveFolderQuestions(prev, now);
        const updated = active.map((item) =>
          item.id === editingQuestionId
            ? {
                ...item,
                tour,
                folderId: resolvedFolderId,
                folderName: cleanFolderName,
                question: newQText.trim(),
                options: cleanedOptions,
                correctIndex: newCorrect,
                expires_at: expiresAtIso,
              }
            : item
        );
        if (typeof window !== "undefined") {
          window.localStorage.setItem(folderStorageKey, JSON.stringify(updated));
        }
        return updated;
      });
      setStatusMessage(
        tText(
          `Суроо «${cleanFolderName}» папкасында жаңыртылды (48 саат сакталат).`,
          `Вопрос обновлён в папке «${cleanFolderName}» (хранится 48 ч).`
        )
      );
    } else {
      const created: Question = {
        id: `personal-${now}-${Math.random().toString(36).slice(2, 7)}`,
        tour,
        folderId: resolvedFolderId,
        folderName: cleanFolderName,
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
      setStatusMessage(
        tText(
          `Суроо «${cleanFolderName}» папкасына сакталды (${folderCurrentCount + 1}/${MAX_QUESTIONS_PER_FOLDER} • 48 саат).`,
          `Вопрос сохранён в папку «${cleanFolderName}» (${folderCurrentCount + 1}/${MAX_QUESTIONS_PER_FOLDER} • 48 ч).`
        )
      );
    }

    setSourceType("folder");
    setEditingQuestionId(null);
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

  const handleDeleteFolder = (folderId: string) => {
    const nextFolders = folders.filter((f) => f.id !== folderId);
    const nextQuestions = folderQuestions.filter((q) => q.folderId !== folderId);
    setFolders(nextFolders);
    setFolderQuestions(nextQuestions);
    if (openedFolderViewId === folderId) setOpenedFolderViewId(null);
    if (selectedFolderId === folderId) {
      setSelectedFolderId(nextFolders[0]?.id ?? null);
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem(foldersMetaKey, JSON.stringify(nextFolders));
      window.localStorage.setItem(folderStorageKey, JSON.stringify(nextQuestions));
    }
  };

  const openedFolder = useMemo(
    () => validFolders.find((f) => f.id === openedFolderViewId) || null,
    [validFolders, openedFolderViewId]
  );

  const openedFolderQuestions = useMemo(() => {
    if (!openedFolderViewId) return [];
    return validFolderList.filter((q) => q.folderId === openedFolderViewId);
  }, [validFolderList, openedFolderViewId]);

  const isSingleViewportScreen = screen === "finished" || screen === "question-summary";

  return (
    <div
      ref={pageContainerRef}
      style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
      className={`w-full bg-cover bg-center bg-no-repeat bg-fixed relative text-slate-800 ${
        isSingleViewportScreen ? "h-screen overflow-hidden" : "min-h-screen"
      }`}
    >
      <div className="fixed inset-0 bg-cover bg-center bg-no-repeat -z-10"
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
          0%,
          100% {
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
        className={`w-full bg-sky-900/15 px-2.5 sm:px-4 flex flex-col ${
          isSingleViewportScreen ? "h-screen py-2 overflow-hidden" : "min-h-screen py-2.5"
        }`}
      >
        <div
          className={`mx-auto w-full flex-1 flex flex-col ${
            isSingleViewportScreen
              ? "max-w-[1440px] gap-2 min-h-0"
              : screen === "waiting-lobby"
              ? "max-w-[1400px] gap-3"
              : "max-w-[1440px] gap-2.5"
          }`}
        >
          <header className="flex flex-wrap items-center justify-between gap-2 bg-white/90 backdrop-blur-md border border-white shadow-lg rounded-2xl px-3.5 py-1.5 z-20 relative shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleReturnToSetup()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {tText("Орнотуулар", "Настройки")}
              </button>

              <a
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs sm:text-sm font-semibold transition"
              >
                <Home className="w-4 h-4" />
                {tText("Башкы бет", "Главная")}
              </a>

              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
              >
                <Users className="w-4 h-4" />
                {tText("Оюнчу бети", "Игроки")} • PIN:{" "}
                <span className="px-1.5 py-0.5 rounded-md bg-blue-950/40 text-sky-100 font-bold">
                  {roomCode}
                </span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleLang}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-300 text-xs sm:text-sm font-bold transition cursor-pointer"
                title="Кыргызча / Русский"
              >
                🌐 {uiLang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
              </button>

              <button
                type="button"
                onClick={handleToggleSound}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  soundEnabled
                    ? "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300"
                    : "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300"
                }`}
                title={tText("Фондук музыканы күйгүзүү/өчүрүү", "Вкл/выкл музыку")}
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-amber-600" />
                    {tText("Музыка күйүк", "Музыка вкл")}
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-rose-600" />
                    {tText("Музыка өчүк", "Музыка выкл")}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenLobby}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-md transition cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                {tText("Лобби / QR", "Лобби / QR")}
              </button>

              <button
                type="button"
                onClick={() => openAddModal(selectedFolderId || undefined, false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white text-xs sm:text-sm font-semibold shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {tText("Суроо кошуу", "Добавить вопрос")} ({validFolderList.length})
              </button>
            </div>
          </header>

          {statusMessage && !isSingleViewportScreen && (
            <div className="bg-emerald-50/95 border border-emerald-300 text-emerald-900 text-xs font-bold px-4 py-1.5 rounded-2xl flex items-center justify-between shadow-xs shrink-0">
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0 items-stretch">
              <section className="lg:col-span-7 bg-white/88 backdrop-blur-md rounded-3xl shadow-xl border border-white p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-0 overflow-y-auto">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                    <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      {tText("Тест булагын жана турду тандоо", "Источник вопросов и выбор тура")}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setMultiTourMode((v) => !v)}
                      className={`text-xs font-bold px-3 py-1 rounded-full border transition cursor-pointer inline-flex items-center gap-1 ${
                        multiTourMode
                          ? "bg-indigo-600 text-white border-indigo-700"
                          : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {multiTourMode
                        ? tText("Ар турду өзүнчө: КҮЙҮК", "Туры раздельно: ВКЛ")
                        : tText("Билим Арена", "Билим Арена")}
                    </button>
                  </div>

                  {multiTourMode ? (
                    <div className="bg-indigo-50/90 border border-indigo-200 rounded-2xl p-3 space-y-2">
                      <span className="text-xs font-extrabold text-indigo-950 block">
                        {tText(
                          "🎯 1-тур, 2-тур жана 3-турга өзүнчө булак тандаңыз",
                          "🎯 Выберите источник для 1, 2 и 3 тура"
                        )}
                      </span>
                      <div className="grid grid-cols-1 gap-2">
                        {([1, 2, 3] as const).map((t) => {
                          const cfg = tourConfigs[t];
                          return (
                            <div
                              key={t}
                              className="bg-white rounded-xl border border-indigo-200 p-2 flex flex-wrap items-center justify-between gap-2"
                            >
                              <span className="text-xs font-extrabold text-indigo-900">
                                {t}-{tText("тур", "тур")}:
                              </span>
                              <select
                                value={cfg.sourceType}
                                onChange={(e) => {
                                  const nextType = e.target.value as SourceKind;
                                  setTourConfigs((prev) => ({
                                    ...prev,
                                    [t]: {
                                      ...prev[t],
                                      sourceType: nextType,
                                      folderId:
                                        nextType === "folder"
                                          ? prev[t].folderId || validFolders[0]?.id || null
                                          : prev[t].folderId,
                                    },
                                  }));
                                }}
                                className="px-2 py-1 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                              >
                                <option value="subjects">{tText("Сабактар", "Предметы")}</option>
                                <option value="folder">{tText("Өзүнчө папка", "Папка")}</option>
                                <option value="database">
                                  {tText("База", "База")} ({DATABASE_500_QUESTIONS.length})
                                </option>
                              </select>

                              {cfg.sourceType === "subjects" && (
                                <select
                                  value={cfg.subject}
                                  onChange={(e) => {
                                    const nextSubj = e.target.value as SubjectName;
                                    setTourConfigs((prev) => ({
                                      ...prev,
                                      [t]: { ...prev[t], subject: nextSubj },
                                    }));
                                  }}
                                  className="px-2 py-1 rounded-lg border border-emerald-300 text-xs font-semibold bg-emerald-50"
                                >
                                  {SUBJECT_NAMES.map((s) => (
                                    <option key={s} value={s}>
                                      {getSubjectLabel(s)}
                                    </option>
                                  ))}
                                </select>
                              )}

                              {cfg.sourceType === "folder" && (
                                <select
                                  value={cfg.folderId || ""}
                                  onChange={(e) => {
                                    const nextFolder = e.target.value || null;
                                    setTourConfigs((prev) => ({
                                      ...prev,
                                      [t]: { ...prev[t], folderId: nextFolder },
                                    }));
                                  }}
                                  className="px-2 py-1 rounded-lg border border-amber-300 text-xs font-semibold bg-amber-50"
                                >
                                  {validFolders.length === 0 && (
                                    <option value="">{tText("Папка жок", "Нет папок")}</option>
                                  )}
                                  {validFolders.map((f) => (
                                    <option key={f.id} value={f.id}>
                                      📁 {f.name} ({getFolderQuestionsCount(f.id)}/
                                      {MAX_QUESTIONS_PER_FOLDER})
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setStatusMessage(null);
                            setSourceType("database");
                          }}
                          className={`p-2.5 rounded-2xl border-2 text-left font-semibold transition cursor-pointer flex flex-col justify-between gap-1 ${
                            sourceType === "database"
                              ? "border-blue-600 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                              : "border-slate-200 bg-white/90 text-slate-700 hover:border-blue-300"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 text-xs">
                            <Database className="w-4 h-4 shrink-0" />
                            {tText("База", "База")} ({DATABASE_500_QUESTIONS.length})
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold w-fit ${
                              sourceType === "database"
                                ? "bg-white/20 text-white"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {sourceType === "database"
                              ? tText("Тандалды", "Выбрано")
                              : tText("Тандоо", "Выбрать")}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setStatusMessage(null);
                            setSourceType("folder");
                          }}
                          className={`p-2.5 rounded-2xl border-2 text-left font-semibold transition cursor-pointer flex flex-col justify-between gap-1 ${
                            sourceType === "folder"
                              ? "border-amber-500 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md"
                              : "border-slate-200 bg-white/90 text-slate-700 hover:border-amber-300"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 text-xs">
                            <FolderOpen className="w-4 h-4 shrink-0" />
                            {tText("Өзүнчө папка", "Папка")} ({validFolderList.length})
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold w-fit ${
                              sourceType === "folder"
                                ? "bg-black/15 text-slate-950"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {sourceType === "folder"
                              ? tText("Тандалды", "Выбрано")
                              : tText("Тандоо", "Выбрать")}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setStatusMessage(null);
                            setSourceType("subjects");
                          }}
                          className={`p-2.5 rounded-2xl border-2 text-left font-semibold transition cursor-pointer flex flex-col justify-between gap-1 ${
                            sourceType === "subjects"
                              ? "border-emerald-600 bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md"
                              : "border-slate-200 bg-white/90 text-slate-700 hover:border-emerald-300"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 text-xs">
                            <BookOpen className="w-4 h-4 shrink-0" />
                            {tText("Сабактар", "Предметы")} ({totalLoadedSubjectQuestions})
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold w-fit ${
                              sourceType === "subjects"
                                ? "bg-white/20 text-white"
                                : "bg-emerald-50 text-emerald-800"
                            }`}
                          >
                            {sourceType === "subjects"
                              ? tText("Тандалды", "Выбрано")
                              : tText("Тандоо", "Выбрать")}
                          </span>
                        </button>
                      </div>

                      {sourceType === "subjects" && (
                        <div className="bg-emerald-50/95 border border-emerald-200 rounded-2xl p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-950">
                              {tText("📚 Сабакты тандаңыз", "📚 Выберите предмет")}{" "}
                              {loadingSubjects
                                ? tText("(жүктөлүүдө...)", "(загрузка...)")
                                : tText("(базадан):", "(из базы):")}
                            </span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900">
                              {getSubjectLabel(selectedSubject)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pr-1">
                            {SUBJECT_NAMES.map((subj) => {
                              const active = selectedSubject === subj;
                              return (
                                <button
                                  key={subj}
                                  type="button"
                                  onClick={() => {
                                    setStatusMessage(null);
                                    setSelectedSubject(subj);
                                  }}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                                    active
                                      ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                                      : "bg-white text-slate-700 border-emerald-200 hover:bg-emerald-100/70"
                                  }`}
                                >
                                  {getSubjectLabel(subj)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {sourceType === "folder" && (
                        <div className="bg-amber-50/95 border border-amber-200 rounded-2xl p-2.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-amber-950">
                              {openedFolder
                                ? `📂 ${openedFolder.name} (${openedFolderQuestions.length}/${MAX_QUESTIONS_PER_FOLDER})`
                                : `📂 ${tText("Папкалар", "Папки")} (${validFolders.length})`}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {openedFolder && (
                                <button
                                  type="button"
                                  onClick={() => setOpenedFolderViewId(null)}
                                  className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
                                >
                                  {tText("← Папкаларга", "← К папкам")}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setNewFolderOnlyName("");
                                  setShowCreateFolderModal(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <FolderPlus className="w-3.5 h-3.5" />
                                {tText("+ Жаңы папка", "+ Новая папка")}
                              </button>
                              {openedFolder && (
                                <button
                                  type="button"
                                  onClick={() => openAddModal(openedFolder.id, false)}
                                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold cursor-pointer"
                                >
                                  {tText("+ Суроо кошуу", "+ Вопрос")}
                                </button>
                              )}
                            </div>
                          </div>

                          {openedFolder ? (
                            openedFolderQuestions.length > 0 ? (
                              <div className="space-y-1.5">
                                <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                                  {openedFolderQuestions.map((item, i) => (
                                    <div
                                      key={item.id}
                                      className="flex items-center justify-between gap-2 bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-xs"
                                    >
                                      <span className="truncate font-semibold text-slate-800">
                                        {i + 1}. {item.question}
                                      </span>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => openEditModal(item)}
                                          className="text-blue-600 hover:text-blue-800 p-0.5 cursor-pointer"
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteFolderQuestion(item.id)}
                                          className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleStartFolderImmediately(openedFolder.id)}
                                  className="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  {tText(
                                    `«${openedFolder.name}» менен баштоо`,
                                    `Начать с «${openedFolder.name}»`
                                  )}
                                </button>
                              </div>
                            ) : (
                              <p className="text-xs text-amber-800">
                                {tText("Бул папкада азырынча суроо жок.", "В этой папке пока нет вопросов.")}
                              </p>
                            )
                          ) : validFolders.length > 0 ? (
                            <div className="grid grid-cols-2 gap-1.5 max-h-24 overflow-y-auto pr-1">
                              {validFolders.map((folder) => {
                                const count = getFolderQuestionsCount(folder.id);
                                const isSelected = selectedFolderId === folder.id;
                                return (
                                  <div
                                    key={folder.id}
                                    className={`flex items-center justify-between gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border text-xs ${
                                      isSelected
                                        ? "border-amber-500 ring-1 ring-amber-300"
                                        : "border-amber-200"
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedFolderId(folder.id);
                                        setOpenedFolderViewId(folder.id);
                                      }}
                                      className="flex-1 text-left truncate font-bold text-slate-800 cursor-pointer"
                                    >
                                      📁 {folder.name} ({count}/{MAX_QUESTIONS_PER_FOLDER})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFolder(folder.id)}
                                      className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-amber-800">
                              {tText(
                                "Жеке папкаңыз азырынча бош. «+ Жаңы папка» басып папка түзүңүз.",
                                "Папка пуста. Нажмите «+ Новая папка»."
                              )}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  <div className="bg-sky-50/85 border border-sky-200 rounded-2xl p-3 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">
                      {tText(
                        "📱 Окуучунун телефонунда кандай көрүнсүн?",
                        "📱 Как отображать на телефоне ученика?"
                      )}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPlayerMode("phone-question")}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          playerMode === "phone-question"
                            ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50/70"
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold text-xs">
                          <Smartphone className="w-4 h-4 shrink-0" />
                          {tText(
                            "1. Суроо өз телефонуна чыгып, ошол жактан белгилейт",
                            "1. Вопрос на телефоне, ответ там же"
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPlayerMode("board-only")}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          playerMode === "board-only"
                            ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50/70"
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold text-xs">
                          <Monitor className="w-4 h-4 shrink-0" />
                          {tText(
                            "2. Доскадан окуп, өз телефонунан гана белгилейт",
                            "2. Читают с доски, отвечают с телефона"
                          )}
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-slate-700">
                      {tText("Турду тандаңыз:", "Выберите тур:")}
                    </span>
                    <div className="flex items-center gap-2">
                      {([1, 2, 3] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setTour(t);
                            setPlannedToursCount(t);
                            setPrepTourTab(t);
                          }}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            plannedToursCount === t
                              ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md ring-2 ring-amber-200"
                              : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
                          }`}
                        >
                          {t}-{tText("тур", "тур")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-50/95 border border-slate-200 rounded-2xl p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-800">
                        {tText(
                          "📝 Ар турга суроо даярдоо (1-тур / 2-тур / 3-тур):",
                          "📝 Подготовка вопросов по турам:"
                        )}
                      </span>
                      <div className="flex items-center gap-1">
                        {([1, 2, 3] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setPrepTourTab(t)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                              prepTourTab === t
                                ? "bg-blue-600 text-white border-blue-700"
                                : "bg-white text-slate-700 border-slate-200"
                            }`}
                          >
                            {t}-{tText("тур", "тур")} ({(preparedTourQuestions[t] || []).length})
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-2 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex gap-1.5 flex-1 min-w-[200px]">
                          <input
                            type="text"
                            value={newRoundFolderName}
                            onChange={(e) => setNewRoundFolderName(e.target.value)}
                            placeholder={tText(
                              `${prepTourTab}-тур үчүн жаңы папка аты...`,
                              `Новая папка для ${prepTourTab} тура...`
                            )}
                            className="flex-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-white text-xs"
                          />
                          <button
                            type="button"
                            onClick={handleCreateRoundFolder}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
                          >
                            + {tText("Папка", "Папка")}
                          </button>
                        </div>

                        {activeRoundFolder && (
                          <button
                            type="button"
                            onClick={handleAddRoundFolderQuestionsToTour}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0"
                          >
                            {tText(
                              `Папкадан ${prepTourTab}-турга кошуу (${activeRoundFolder.questionIds.length})`,
                              `В ${prepTourTab} тур из папки (${activeRoundFolder.questionIds.length})`
                            )}
                          </button>
                        )}
                      </div>

                      {(roundFolders[prepTourTab] || []).length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {(roundFolders[prepTourTab] || []).map((rf) => {
                            const isSel = selectedRoundFolderId[prepTourTab] === rf.id;
                            return (
                              <button
                                key={rf.id}
                                type="button"
                                onClick={() =>
                                  setSelectedRoundFolderId((prev) => ({
                                    ...prev,
                                    [prepTourTab]: rf.id,
                                  }))
                                }
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                                  isSel
                                    ? "bg-amber-500 text-slate-950 border-amber-600"
                                    : "bg-white text-slate-700 border-amber-200"
                                }`}
                              >
                                📁 {rf.name} ({rf.questionIds.length})
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <input
                      type="text"
                      value={prepSearch}
                      onChange={(e) => setPrepSearch(e.target.value)}
                      placeholder={tText(
                        `${prepTourTab}-тур үчүн суроо издөө...`,
                        `Поиск вопроса для ${prepTourTab} тура...`
                      )}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                    />

                    {(preparedTourQuestions[prepTourTab] || []).length > 0 && (
                      <div className="max-h-20 overflow-y-auto space-y-1 pr-1">
                        {(preparedTourQuestions[prepTourTab] || []).map((q, idx) => (
                          <div
                            key={q.id}
                            className="flex items-center justify-between gap-2 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1 text-xs"
                          >
                            <span className="truncate font-semibold text-blue-950">
                              {idx + 1}. {q.question}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemovePreparedQuestionFromTour(prepTourTab, q.id)}
                              className="text-rose-600 hover:text-rose-800 font-bold shrink-0 cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                      {candidateQuestionsForPrep.map((item) => {
                        const alreadyAdded = (preparedTourQuestions[prepTourTab] || []).some(
                          (x) => x.id === item.id
                        );
                        const inRoundFolder = activeRoundFolder
                          ? activeRoundFolder.questionIds.includes(item.id)
                          : false;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs"
                          >
                            <span className="truncate text-slate-800">{item.question}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              {activeRoundFolder && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleQuestionInRoundFolder(item.id)}
                                  className={`px-2 py-0.5 rounded-md font-bold cursor-pointer border ${
                                    inRoundFolder
                                      ? "bg-amber-500 text-slate-950 border-amber-600"
                                      : "bg-amber-50 text-amber-900 border-amber-300"
                                  }`}
                                >
                                  {inRoundFolder ? "📁 ✓" : "+ 📁"}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={alreadyAdded}
                                onClick={() => handleAddPreparedQuestionToTour(prepTourTab, item)}
                                className={`px-2 py-0.5 rounded-md font-bold cursor-pointer ${
                                  alreadyAdded
                                    ? "bg-emerald-100 text-emerald-800 cursor-default"
                                    : "bg-blue-600 hover:bg-blue-700 text-white"
                                }`}
                              >
                                {alreadyAdded ? "✓" : `+ ${prepTourTab}-тур`}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 items-end pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {multiTourMode
                        ? tText("Ар турдагы суроо саны", "Вопросов в туре")
                        : `${tour}-${tText("турдагы суроо саны", "тур: кол-во вопросов")}`}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-sm text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {tText("Ар бир суроого убакыт (сек)", "Время на вопрос (сек)")}
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={120}
                      value={timePerQuestion}
                      onChange={(e) => setTimePerQuestion(Number(e.target.value) || 10)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-sm text-slate-800"
                    />
                  </div>

                  <div className="w-full px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs text-center">
                    ⚡ {availableCountForCurrentSource} {tText("суроо", "вопр.")} • {timePerQuestion}{" "}
                    {tText("сек", "сек")}
                  </div>
                </div>
              </section>

              <section className="lg:col-span-5 bg-white/88 backdrop-blur-md rounded-3xl shadow-xl border border-white p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-0">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 space-y-1.5">
                      <h2 className="text-sm font-bold text-slate-800">
                        {tText("🌐 Катышуучулар кире турган дарек", "🌐 Адрес для участников")}
                      </h2>
                      <input
                        type="text"
                        value={hostAddress}
                        onChange={(e) => setHostAddress(e.target.value)}
                        placeholder="http://192.168.1.5:3000 же https://bilim-bulagy.kg"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-800"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="p-2 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-400 transition cursor-pointer shrink-0 flex flex-col items-center"
                      title={tText("QR кодду чоңойтуу", "Увеличить QR")}
                    >
                      <img src={qrImageUrl} alt="QR код" className="w-20 h-20 object-contain" />
                      <span className="text-[10px] font-semibold text-blue-700 mt-0.5 flex items-center gap-0.5">
                        <Maximize2 className="w-2.5 h-2.5" /> {tText("Чоңойтуу", "Увеличить")}
                      </span>
                    </button>
                  </div>

                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-950 break-all">
                    <span className="font-semibold">🔗 {tText("Шилтеме:", "Ссылка:")}</span>{" "}
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-blue-700"
                    >
                      {shareUrl}
                    </a>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          {tText("Көчүрүлдү!", "Скопировано!")}
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          {tText("Шилтемени көчүрүү", "Копировать ссылку")}
                        </>
                      )}
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `Билим Аренага кошулуңуз! PIN: ${roomCode} — ${shareUrl}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition"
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
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition"
                  >
                    ✈️ Telegram группага
                  </a>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-md">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-blue-100">
                      {tText("Оюн PIN коду", "PIN-код игры")}
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold tracking-widest text-white">{roomCode}</p>
                      <button
                        type="button"
                        onClick={handleGenerateNewPin}
                        title={tText("Жаңы PIN түзүү", "Новый PIN")}
                        className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenLobby}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-bold text-sm sm:text-base shadow-lg transition transform active:scale-95 cursor-pointer"
                  >
                    {tText("Оюнга кирүү", "Войти в игру")}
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
                    • {multiTourMode ? "1–3-тур" : `${plannedToursCount}-${tText("тур", "тур")}`} (
                    {multiTourMode
                      ? tText("Аралаш", "Смешанный")
                      : sourceType === "folder"
                      ? validFolders.find((f) => f.id === selectedFolderId)?.name ||
                        tText("Өзүнчө папка", "Папка")
                      : sourceType === "subjects"
                      ? getSubjectLabel(selectedSubject)
                      : tText("База", "База")}
                    )
                  </span>
                </div>

                <div className="bg-white/95 backdrop-blur-md text-slate-900 rounded-2xl shadow-lg border border-blue-200 flex items-center divide-x divide-blue-100 overflow-hidden">
                  <div className="px-4 py-2 text-left">
                    <p className="text-[10px] font-semibold text-slate-500">
                      {tText("Телефондон кирүү дареги:", "Адрес для входа:")}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-blue-700 truncate max-w-[220px] sm:max-w-xs">
                      {cleanHostOrigin.replace(/^https?:\/\//, "")}/games/bilim-quiz/play
                    </p>
                  </div>
                  <div className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white text-center">
                    <p className="text-[10px] uppercase font-semibold text-blue-100">PIN:</p>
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
                    {showLobbyQr ? tText("QR жабуу", "Скрыть QR") : tText("QR ачуу", "Показать QR")}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleStartGame()}
                    className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm sm:text-base shadow-lg transition transform active:scale-95 cursor-pointer flex items-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {tText("Баштоо", "Старт")} ({joinedPlayers.length})
                  </button>
                </div>
              </div>

              <div className="relative flex-1 min-h-[430px] flex items-start justify-start rounded-3xl bg-white/15 border border-white/60 p-4 overflow-hidden">
                <div
                  ref={lobbyScrollRef}
                  className="w-full h-[410px] overflow-y-auto no-scrollbar z-0 flex flex-wrap content-start items-start justify-start gap-2.5 pr-1"
                >
                  {joinedPlayers.map((player, idx) => (
                    <div
                      key={player.id || `${player.nickname}-${idx}`}
                      className={`group inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 shadow-md backdrop-blur-xs border border-white/60 transition ${player.colorClass}`}
                    >
                      <span className="w-7 h-7 rounded-xl bg-white/30 flex items-center justify-center text-base shrink-0">
                        {player.avatar}
                      </span>
                      <span className="font-bold text-xs sm:text-sm whitespace-nowrap">
                        {player.nickname}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleKickPlayer(player)}
                        title={tText("Лоббиден өчүрүү", "Удалить из лобби")}
                        className="ml-0.5 w-5 h-5 rounded-full bg-black/15 hover:bg-rose-600 text-white flex items-center justify-center opacity-70 hover:opacity-100 transition cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                {showLobbyQr && (
                  <div className="absolute inset-0 m-auto w-fit h-fit z-10 bg-white/95 backdrop-blur-md p-4 sm:p-5 rounded-3xl shadow-2xl border-4 border-blue-300/80 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setShowLobbyQr(false)}
                      className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-slate-700 shadow-md border border-slate-200 flex items-center justify-center hover:bg-rose-500 hover:text-white transition cursor-pointer"
                      title={tText("QR кодду жашыруу", "Скрыть QR")}
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <img
                      src={qrImageUrl}
                      alt="QR Code"
                      className="w-56 h-56 sm:w-64 sm:h-64 object-contain"
                    />
                    <span className="text-xs font-semibold text-blue-800 mt-1.5">
                      {tText("📱 Сканерлеп телефондон кириңиз", "📱 Сканируйте для входа")}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-900 bg-white/80 backdrop-blur-xs rounded-xl px-3.5 py-2 font-semibold z-20 relative border border-white">
                <span>
                  👥 {tText("Кошулгандар:", "Подключились:")} {joinedPlayers.length}
                </span>
              </div>
            </div>
          )}

          {screen === "playing" && currentQuestion && (
            <div className="bg-white/90 backdrop-blur-md rounded-3xl shadow-2xl border border-white p-5 sm:p-7 space-y-5 my-auto">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3.5 py-1.5 rounded-full bg-blue-100 text-blue-800 text-xs sm:text-sm font-bold">
                    {activeTourRound}-{tText("тур", "тур")} • {tText("Суроо", "Вопрос")}{" "}
                    {currentIdx + 1} / {activeQuestions.length}
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-bold">
                    <UserCheck className="w-4 h-4 text-emerald-700" />
                    {tText("Белгилеген оюнчулар:", "Ответили:")} {answeredCount} /{" "}
                    {joinedPlayers.length || answeredCount}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleFullscreen()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
                    title={tText("Толук экран", "Полный экран")}
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="w-4 h-4" />
                        {tText("Чыгуу", "Выйти")}
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-4 h-4" />
                        {tText("Толук экран", "Полный экран")}
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 font-bold text-xl">
                    <Clock className="w-5 h-5" />
                    {timeLeft} {tText("сек", "сек")}
                  </div>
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

              <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                    <span>
                      ✅ {tText("Белгилеген оюнчулар", "Ответили")} ({answeredPlayers.length}):
                    </span>
                  </div>

                  {answeredPlayers.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {answeredPlayers.map((name, i) => {
                        const found = joinedPlayers.find((p) => p.nickname === name);
                        const badgeColor =
                          found?.colorClass || PLAYER_CARD_COLORS[i % PLAYER_CARD_COLORS.length];
                        return (
                          <span
                            key={`${currentIdx}-${name}-${i}`}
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
                      {tText(
                        "Оюнчулар жооп белгилегенде аттары ушул жерге катар-катар тизилип чыгат...",
                        "Имена ответивших игроков появятся здесь..."
                      )}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="shrink-0 bg-white border-2 border-blue-200 hover:border-blue-400 rounded-2xl p-2 shadow-md flex items-center gap-2.5 cursor-pointer transition"
                  title={tText("QR кодду чоңойтуу", "Увеличить QR")}
                >
                  <img
                    src={qrImageUrl}
                    alt="QR код"
                    className="w-16 h-16 object-contain rounded-lg"
                  />
                  <div className="text-left pr-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 block">
                      {tText("Кошулуу QR", "QR вход")}
                    </span>
                    <span className="text-xs font-black text-slate-900 tracking-widest block">
                      PIN: {roomCode}
                    </span>
                    <span className="text-[10px] text-slate-500 flex items-center gap-0.5 mt-0.5">
                      <Maximize2 className="w-2.5 h-2.5" /> {tText("Чоңойтуу", "Увеличить")}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {screen === "question-summary" && currentQuestion && (
            <div className="flex-1 min-h-0 bg-white/40 backdrop-blur-sm rounded-3xl shadow-2xl border border-white/80 px-3.5 sm:px-5 py-2.5 text-slate-900 flex flex-col gap-2.5 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/95 border border-blue-200 text-blue-800 text-xs font-extrabold shadow-xs">
                    <BarChart3 className="w-3.5 h-3.5 text-blue-700" />
                    {tText("Жооптордун статистикасы", "Статистика ответов")}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-white/90 border border-sky-200 text-slate-800 text-xs font-semibold shadow-xs">
                    {activeTourRound}-{tText("тур", "тур")} • {tText("Суроо", "Вопрос")}{" "}
                    {currentIdx + 1} / {activeQuestions.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleProceedFromSummary()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg transition transform active:scale-95 cursor-pointer"
                >
                  {currentIdx + 1 < activeQuestions.length ? (
                    <>
                      {tText("Кийинки суроо", "Следующий вопрос")}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      {tText("Жыйынтыкты көрүү", "Итоги")}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="bg-gradient-to-r from-blue-900/95 via-indigo-900/95 to-sky-950/95 border border-white/40 rounded-2xl px-4 py-2.5 text-center text-white shadow-lg shrink-0">
                <span className="text-[10px] uppercase tracking-wider text-amber-300 font-bold block leading-none mb-0.5">
                  {tText("Суроо", "Вопрос")}
                </span>
                <h2 className="text-sm sm:text-xl font-bold text-white leading-snug line-clamp-2">
                  {currentQuestion.question}
                </h2>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
                <div className="lg:col-span-7 min-h-0 flex flex-col gap-2.5">
                  <div className="flex-1 min-h-0 bg-gradient-to-b from-white/75 to-white/45 backdrop-blur-md border border-white/90 rounded-3xl pt-6 pb-4 px-4 sm:px-8 flex flex-col justify-end shadow-lg relative overflow-hidden">
                    <div className="pointer-events-none absolute inset-x-4 bottom-4 top-6 flex flex-col justify-between opacity-30">
                      <div className="border-t border-dashed border-slate-400" />
                      <div className="border-t border-dashed border-slate-400" />
                      <div className="border-t border-dashed border-slate-400" />
                      <div className="border-t border-dashed border-slate-400" />
                    </div>

                    <div className="relative z-10 grid grid-cols-4 gap-3 sm:gap-6 items-end h-full">
                      {currentQuestion.options.map((_, idx) => {
                        const style = OPTION_STYLES[idx];
                        const votes = optionVoteCounts[idx] ?? 0;
                        const totalVotes = optionVoteCounts.reduce((a, b) => a + b, 0);
                        const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                        const isCorrect = idx === currentQuestion.correctIndex;
                        const heightPercent =
                          votes > 0 ? Math.max(22, Math.round((votes / maxOptionVotes) * 100)) : 12;

                        return (
                          <div key={idx} className="flex flex-col items-center justify-end h-full">
                            <div
                              className={`mb-2 px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold shadow-md flex items-center gap-1.5 ${
                                isCorrect
                                  ? "bg-emerald-500 text-white ring-2 ring-emerald-200"
                                  : "bg-white text-slate-800 border border-slate-200"
                              }`}
                            >
                              <span>{style.label}</span>
                              <span>•</span>
                              <span>{votes}</span>
                              <span className="text-[10px] opacity-85">({pct}%)</span>
                            </div>

                            <div
                              style={{ height: `${heightPercent}%` }}
                              className={`w-16 sm:w-24 rounded-t-2xl transition-all duration-700 shadow-xl border-t-4 min-h-[18px] relative ${
                                style.barBg
                              } ${
                                isCorrect
                                  ? "border-emerald-200 ring-4 ring-emerald-400/50"
                                  : "border-white/80"
                              }`}
                            >
                              {isCorrect && (
                                <span className="absolute -top-3.5 right-1/2 translate-x-1/2 w-7 h-7 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center justify-center shadow-lg ring-2 ring-white">
                                  ✓
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 min-h-0 flex flex-col gap-2 overflow-hidden">
                  <div className="bg-white/92 backdrop-blur-md border border-white rounded-2xl p-2.5 shadow-md shrink-0">
                    <div className="grid grid-cols-2 gap-1.5">
                      {currentQuestion.options.map((opt, idx) => {
                        const style = OPTION_STYLES[idx];
                        const votes = optionVoteCounts[idx] ?? 0;
                        const isCorrect = idx === currentQuestion.correctIndex;

                        return (
                          <div
                            key={idx}
                            className={`rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 border ${
                              isCorrect
                                ? "bg-emerald-50 border-emerald-400 shadow-xs"
                                : "bg-white border-slate-200/90"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-5 h-5 rounded-md font-extrabold text-[10px] flex items-center justify-center shrink-0 ${style.pillBg}`}
                              >
                                {style.label}
                              </span>
                              <span className="font-semibold text-[11px] text-slate-900 truncate">
                                {opt}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-slate-700 shrink-0">
                              {votes}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 flex flex-col bg-white/90 backdrop-blur-md border border-white rounded-2xl p-3 shadow-lg overflow-hidden">
                    <div className="flex items-center justify-between gap-1.5 pb-1.5 mb-1.5 border-b border-slate-200/80 shrink-0">
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5 min-w-0">
                        <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                        <span className="truncate">
                          {tText("Рейтинг жана варианттар", "Рейтинг и ответы")} ({rankedPlayers.length})
                        </span>
                      </h3>
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                        {tText("Туура:", "Верно:")} {OPTION_STYLES[currentQuestion.correctIndex]?.label}
                      </span>
                    </div>

                    {rankedPlayers.length > 0 ? (
                      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto pr-0.5">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 bg-white/95 backdrop-blur-xs z-10">
                            <tr className="border-b border-slate-200 text-slate-500 text-[9px] uppercase tracking-wider">
                              <th className="py-1.5 px-1 w-7">#</th>
                              <th className="py-1.5 px-1">{tText("Оюнчу", "Игрок")}</th>
                              <th className="py-1.5 px-1">{tText("Вариант", "Вариант")}</th>
                              <th className="py-1.5 px-1 text-center">{tText("Статус", "Статус")}</th>
                              <th className="py-1.5 px-1 text-right">{tText("Упай", "Очки")}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {rankedPlayers.map((player, rankIdx) => {
                              const hasChoice =
                                player.answeredInCurrentRound &&
                                typeof player.selectedOption === "number" &&
                                player.selectedOption >= 0 &&
                                player.selectedOption <= 3;
                              const choiceStyle = hasChoice
                                ? OPTION_STYLES[player.selectedOption!]
                                : null;
                              const isCorrect =
                                hasChoice && player.selectedOption === currentQuestion.correctIndex;

                              return (
                                <tr
                                  key={player.id || `${player.nickname}-${rankIdx}`}
                                  className={
                                    rankIdx === 0
                                      ? "bg-amber-50/90 font-bold"
                                      : "hover:bg-slate-50/80"
                                  }
                                >
                                  <td className="py-1.5 px-1">
                                    <span
                                      className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-extrabold ${
                                        rankIdx === 0
                                          ? "bg-amber-400 text-slate-950"
                                          : rankIdx === 1
                                          ? "bg-slate-300 text-slate-900"
                                          : rankIdx === 2
                                          ? "bg-amber-600 text-white"
                                          : "bg-slate-100 text-slate-700"
                                      }`}
                                    >
                                      {rankIdx + 1}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-1">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="text-sm shrink-0">{player.avatar}</span>
                                      <span className="text-slate-900 font-semibold truncate max-w-[95px]">
                                        {player.nickname}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-1.5 px-1">
                                    {choiceStyle ? (
                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold max-w-[115px] truncate ${choiceStyle.pillBg}`}
                                        title={`${choiceStyle.label} • ${
                                          currentQuestion.options[player.selectedOption!]
                                        }`}
                                      >
                                        {choiceStyle.label} •{" "}
                                        {currentQuestion.options[player.selectedOption!]}
                                      </span>
                                    ) : (
                                      <span className="text-slate-400 italic text-[10px]">
                                        {tText("Кирди / жок", "Нет ответа")}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-1.5 px-1 text-center">
                                    {hasChoice ? (
                                      isCorrect ? (
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 whitespace-nowrap">
                                          ✓
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 whitespace-nowrap">
                                          ✕
                                        </span>
                                      )
                                    ) : (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                                        —
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-1.5 px-1 text-right font-extrabold text-indigo-700">
                                    {player.points}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-center p-3">
                        <p className="text-xs text-slate-500 italic">
                          {tText(
                            "Жооп берген оюнчулардын рейтинги ушул жерде көрсөтүлөт.",
                            "Рейтинг игроков появится здесь."
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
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
                  {activeTourRound}-{tText("тур", "тур")}{" "}
                  {tText("аяктады • Сыйлык тапшыруу", "завершён • Награждение")}
                </div>

                <h2
                  style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                  className="text-xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow"
                >
                  {tText("Жеңүүчүлөрдү куттуктайбыз!", "Поздравляем победителей!")}
                </h2>

                {firstPlace && (
                  <p
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="text-xs sm:text-sm text-amber-200 font-bold"
                  >
                    {tText("Башкы кубок ээси:", "Обладатель кубка:")} {firstPlace.avatar}{" "}
                    {firstPlace.nickname} ({firstPlace.points} {tText("упай", "очков")})
                  </p>
                )}
              </div>

              <div className="relative z-10 grid grid-cols-3 gap-2.5 sm:gap-5 items-end max-w-4xl w-full mx-auto flex-1 min-h-0 pt-2">
                <div className="flex flex-col items-center h-full justify-end min-h-0">
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="mb-1.5 px-2.5 sm:px-4 py-1.5 rounded-2xl bg-white/95 text-slate-900 shadow-lg border border-slate-200 text-center w-full max-w-[180px]"
                  >
                    <div className="text-lg sm:text-xl leading-none">
                      {secondPlace?.avatar || "🥈"}
                    </div>
                    <p className="font-bold text-xs sm:text-sm truncate mt-0.5">
                      {secondPlace?.nickname || tText("2-орун", "2 место")}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      {secondPlace
                        ? `${secondPlace.points} ${tText("упай", "очков")}`
                        : tText("Күтүлүүдө", "Ожидание")}
                    </p>
                  </div>
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="w-full h-[46%] rounded-t-3xl bg-gradient-to-b from-slate-200 via-slate-300 to-slate-500 text-slate-950 flex flex-col items-center justify-center shadow-xl border-t-4 border-white"
                  >
                    <span className="text-2xl sm:text-3xl font-extrabold">2</span>
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                      {tText("2-орун", "2 место")}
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
                      <div className="text-lg sm:text-xl leading-none">
                        {firstPlace?.avatar || "👑"}
                      </div>
                      <p className="font-extrabold text-xs sm:text-base text-slate-950 truncate mt-0.5">
                        {firstPlace?.nickname || tText("Чемпион", "Чемпион")}
                      </p>
                      <p className="text-[11px] font-bold text-amber-600">
                        {firstPlace
                          ? `${firstPlace.points} ${tText("упай • 1-ОРУН", "очков • 1 МЕСТО")}`
                          : tText("1-орун", "1 место")}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="w-full h-[58%] rounded-t-3xl bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 text-slate-950 flex flex-col items-center justify-center shadow-2xl border-t-4 border-yellow-100"
                  >
                    <span className="text-3xl sm:text-4xl font-extrabold">1</span>
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">
                      {tText("1-орун • Чемпион", "1 место • Чемпион")}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center h-full justify-end min-h-0">
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="mb-1.5 px-2.5 sm:px-4 py-1.5 rounded-2xl bg-white/95 text-slate-900 shadow-lg border border-amber-200 text-center w-full max-w-[180px]"
                  >
                    <div className="text-lg sm:text-xl leading-none">
                      {thirdPlace?.avatar || "🥉"}
                    </div>
                    <p className="font-bold text-xs sm:text-sm truncate mt-0.5">
                      {thirdPlace?.nickname || tText("3-орун", "3 место")}
                    </p>
                    <p className="text-[11px] font-semibold text-amber-700">
                      {thirdPlace
                        ? `${thirdPlace.points} ${tText("упай", "очков")}`
                        : tText("Күтүлүүдө", "Ожидание")}
                    </p>
                  </div>
                  <div
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="w-full h-[38%] rounded-t-3xl bg-gradient-to-b from-amber-500 via-amber-600 to-orange-800 text-white flex flex-col items-center justify-center shadow-xl border-t-4 border-amber-300"
                  >
                    <span className="text-2xl sm:text-3xl font-extrabold">3</span>
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                      {tText("3-орун", "3 место")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pt-2 shrink-0">
                {isIntermediateTourFinish && nextTourInQueue ? (
                  <button
                    type="button"
                    onClick={() => void handleContinueNextTour()}
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-xl transition cursor-pointer"
                  >
                    {tText(
                      `Уланталы (${nextTourInQueue}-тур)`,
                      `Продолжить (${nextTourInQueue} тур)`
                    )}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleStartGame()}
                    style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-slate-950 font-bold text-xs sm:text-sm shadow-xl transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {tText("Кайра ойноо", "Играть снова")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleReturnToSetup()}
                  style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
                  className="px-5 py-2.5 rounded-2xl bg-white/95 hover:bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-lg transition cursor-pointer"
                >
                  {tText("Орнотууларга кайтуу", "К настройкам")}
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
            <h3 className="text-lg font-bold text-slate-800">
              {tText("📱 Оюнга кошулуу QR-коду", "📱 QR-код для входа")}
            </h3>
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

      {showCreateFolderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNewFolderOnly}
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">
                {tText("📁 Жаңы папка түзүү", "📁 Создать новую папку")}
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                {tText("⏳ 48 саат", "⏳ 48 часов")}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {tText("Папканын аты", "Название папки")}
              </label>
              <input
                type="text"
                required
                autoFocus
                value={newFolderOnlyName}
                onChange={(e) => setNewFolderOnlyName(e.target.value)}
                placeholder={tText("Папканын аты", "Название папки")}
                className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50/40 text-sm font-semibold text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreateFolderModal(false);
                  setNewFolderOnlyName("");
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                {tText("Жабуу", "Закрыть")}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold cursor-pointer"
              >
                {tText("Папка түзүү", "Создать папку")}
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveQuestion}
            className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-800">
                {editingQuestionId
                  ? tText("✏️ Суроону түзөтүү (редактор)", "✏️ Редактировать вопрос")
                  : tText("➕ Суроо кошуу / редактор", "➕ Добавить вопрос")}{" "}
                ({tour}-{tText("тур", "тур")})
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 shrink-0">
                {tText("⏳ 48 саат сакталат", "⏳ 48 часов")}
              </span>
            </div>

            {!editingQuestionId && (
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setAddModalTab("single")}
                  className={`py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    addModalTab === "single"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tText("Бирден кошуу", "По одному")}
                </button>
                <button
                  type="button"
                  onClick={() => setAddModalTab("bulk")}
                  className={`py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    addModalTab === "bulk"
                      ? "bg-amber-400 text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tText("Көп суроону чогуу кошуу", "Добавить списком")}
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {tText(
                  `Папканын аты (${MAX_QUESTIONS_PER_FOLDER} суроого чейин ушул папкага сактайсыз)`,
                  `Название папки (до ${MAX_QUESTIONS_PER_FOLDER} вопросов)`
                )}
              </label>
              <input
                type="text"
                required
                value={modalFolderName}
                onChange={(e) => {
                  setModalFolderName(e.target.value);
                  if (!editingQuestionId) setModalFolderId("");
                }}
                placeholder={tText("Папканын аты", "Название папки")}
                className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50/40 text-sm font-semibold text-slate-800"
              />
            </div>

            {!editingQuestionId && addModalTab === "bulk" ? (
              <div className="space-y-3">
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-[11px] text-amber-950 space-y-1">
                  <p className="font-bold">
                    {tText(
                      "Формат (ар бир суроону бош сап менен бөлүңүз):",
                      "Формат (разделяйте вопросы пустой строкой):"
                    )}
                  </p>
                  <pre className="whitespace-pre-wrap font-mono text-[10px] bg-white/80 p-2 rounded-xl border border-amber-200">
{`1. Кыргызстандын борбору кайсы?
А) Бишкек*
Б) Ош
В) Талас
Г) Нарын
Жооп: А`}
                  </pre>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {tText("Суроолордун тексти", "Текст вопросов")}
                  </label>
                  <textarea
                    rows={7}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={tText(
                      "Ушул жерге көп суроону чаптаңыз...",
                      "Вставьте сюда список вопросов..."
                    )}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs leading-relaxed"
                  />
                </div>

                {parsedBulkQuestions.length > 0 && (
                  <div className="border border-emerald-200 bg-emerald-50/70 rounded-2xl p-3 space-y-2">
                    <button
                      type="button"
                      onClick={() => setBulkPreviewOpen((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-extrabold text-emerald-950 cursor-pointer"
                    >
                      <span>
                        ✓ {tText("Таанылган суроолор:", "Распознано вопросов:")}{" "}
                        {parsedBulkQuestions.length}
                      </span>
                      <span>{bulkPreviewOpen ? "▲" : "▼"}</span>
                    </button>

                    {bulkPreviewOpen && (
                      <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                        {parsedBulkQuestions.map((pq, i) => (
                          <div
                            key={i}
                            className="bg-white rounded-xl border border-emerald-200 px-3 py-1.5 text-xs"
                          >
                            <p className="font-bold text-slate-900">
                              {i + 1}. {pq.question}
                            </p>
                            <p className="text-[11px] text-emerald-800 font-semibold mt-0.5">
                              {tText("Туура жооп:", "Верно:")}{" "}
                              {OPTION_STYLES[pq.correctIndex]?.label} •{" "}
                              {pq.options[pq.correctIndex]}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingQuestionId(null);
                      setBulkText("");
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                  >
                    {tText("Жабуу", "Закрыть")}
                  </button>
                  <button
                    type="button"
                    disabled={parsedBulkQuestions.length === 0}
                    onClick={handleSaveBulkQuestionsToFolder}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 text-sm font-bold cursor-pointer"
                  >
                    {tText(
                      `Папкага сактоо (${parsedBulkQuestions.length})`,
                      `Сохранить в папку (${parsedBulkQuestions.length})`
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {tText("Суроонун тексти", "Текст вопроса")}
                  </label>
                  <input
                    type="text"
                    required
                    value={newQText}
                    onChange={(e) => setNewQText(e.target.value)}
                    placeholder={tText(
                      "Мисалы: Бишкек шаары кайсы өрөөндө жайгашкан?",
                      "Например: В какой долине расположен Бишкек?"
                    )}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {newOptions.map((opt, idx) => (
                    <div key={idx}>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {tText("Вариант", "Вариант")} {OPTION_STYLES[idx].label}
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
                        placeholder={`${tText("Жооп", "Ответ")} ${OPTION_STYLES[idx].label}`}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {tText("Туура жоопту тандаңыз", "Выберите правильный ответ")}
                  </label>
                  <select
                    value={newCorrect}
                    onChange={(e) => setNewCorrect(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
                  >
                    {OPTION_STYLES.map((st, idx) => (
                      <option key={st.label} value={idx}>
                        {tText("Вариант", "Вариант")} {st.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingQuestionId(null);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                  >
                    {tText("Жабуу", "Закрыть")}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    {editingQuestionId
                      ? tText("Өзгөртүүнү сактоо", "Сохранить изменения")
                      : tText("Папкага сактоо", "Сохранить в папку")}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
