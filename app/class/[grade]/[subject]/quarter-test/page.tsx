"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
);

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const STUDENT_DEVICE_ID_KEY = "quarter_test_browser_device_id";

interface QuarterQuestionItem {
  id: string;
  quarter: number;
  sectionTitle: string;
  questionNumber: number;
  questionText: string;
  options: string[];
  correctIndex: number;
  isTeacherCustom?: boolean;
  createdAt?: string;
  expiresAt?: string;
}

interface QuarterSubmissionRow {
  id: string;
  quarter: number;
  testSource: "base" | "teacher";
  accountKey: string;
  deviceId: string;
  studentName: string;
  score: number;
  maxScore: number;
  percent: number;
  gradeMark: "5" | "4" | "3" | "2";
  levelLabel: string;
  missedQuestions: string;
  recommendation: string;
  autoClosed: boolean;
  closeReason?: string | null;
  submittedAt: string;
  deleteAt?: string | null;
}

interface StudentFinishedSummary {
  studentName: string;
  score: number;
  maxScore: number;
  percent: number;
  gradeLabel: string;
  autoClosed: boolean;
}

const SUBJECT_LABELS_KY: Record<string, string> = {
  math: "Математика",
  matematika: "Математика",
  algebra: "Алгебра",
  geometry: "Геометрия",
  geometriya: "Геометрия",
  kyrgyz: "Кыргыз тили",
  "kyrgyz-tili": "Кыргыз тили",
  kyrgyz_tili: "Кыргыз тили",
  "kyrgyz-adabiyaty": "Кыргыз адабияты",
  kyrgyz_adabiyaty: "Кыргыз адабияты",
  russian: "Орус тили",
  "orus-tili": "Орус тили",
  english: "Англис тили",
  "anglis-tili": "Англис тили",
  anglis_tili: "Англис тили",
  history: "Тарых",
  taryh: "Тарых",
  tarykh: "Тарых",
  "dinderdin-onuguu-taryhy": "Диндердин өнүгүү тарыхы",
  dinderdin_onuguu_taryhy: "Диндердин өнүгүү тарыхы",
  geography: "География",
  geografiya: "География",
  biology: "Биология",
  biologiya: "Биология",
  physics: "Физика",
  fizika: "Физика",
  chemistry: "Химия",
  himiya: "Химия",
  informatics: "Информатика",
  informatika: "Информатика",
  "adam-zhana-koom": "Адам жана коом",
  adam_zhana_koom: "Адам жана коом",
};

const SUBJECT_LABELS_RU: Record<string, string> = {
  math: "Математика",
  matematika: "Математика",
  algebra: "Алгебра",
  geometry: "Геометрия",
  geometriya: "Геометрия",
  kyrgyz: "Кыргызский язык",
  "kyrgyz-tili": "Кыргызский язык",
  kyrgyz_tili: "Кыргызский язык",
  "kyrgyz-adabiyaty": "Кыргызская литература",
  kyrgyz_adabiyaty: "Кыргызская литература",
  russian: "Русский язык",
  "orus-tili": "Русский язык",
  english: "Английский язык",
  "anglis-tili": "Английский язык",
  anglis_tili: "Английский язык",
  history: "История",
  taryh: "История",
  tarykh: "История",
  "dinderdin-onuguu-taryhy": "История развития религий",
  dinderdin_onuguu_taryhy: "История развития религий",
  geography: "География",
  geografiya: "География",
  biology: "Биология",
  biologiya: "Биология",
  physics: "Физика",
  fizika: "Физика",
  chemistry: "Химия",
  himiya: "Химия",
  informatics: "Информатика",
  informatika: "Информатика",
  "adam-zhana-koom": "Человек и общество",
  adam_zhana_koom: "Человек и общество",
};

const UI_TEXT = {
  ky: {
    loading: "Чейректик тест жүктөлүүдө...",
    back: "← Артка",
    refresh: "↻ Жаңылоо",
    saveImg: "🖼 Ведомость (PNG) сактоо",
    savingImg: "Сакталууда...",
    saveExcel: "📊 Excel сактоо",
    excelSavedDelete15m:
      "Ведомость Excel форматында сакталды. Жыйынтыктар 15 мүнөттөн кийин автоматтык түрдө өчөт.",
    deleteCountdownPrefix: "15 мүнөттүк өчүрүүгө калды",
    quarterHeaderTitle: "Чейректик текшерүү тести",
    selectQuarterLabel: "Чейректи тандаңыз:",
    quarterUnit: "-чейрек",
    langLabel: "Тили:",
    enrolledLabel: "Класстагы окуучу саны",
    kyBtn: "Кыргызча",
    ruBtn: "Орусча",
    baseTabBtn: "📚 Базадагы тест",
    teacherTabBtn: "👩‍🏫 Мугалимдин өзүнчө тести",
    addQuestionBtn: "➕ Суроо кошуу",
    hideAddFormBtn: "Форманы жабуу",
    addPanelTitle: "Мугалимдин өзүнчө тестине суроо кошуу (12 саат сакталат)",
    addPanelNote:
      "Бул суроолор базадагы суроолорго аралашпайт, башка түзмөктөрдөн да ачылат жана 12 сааттан кийин өчөт.",
    topicLabel: "Тема / Бөлүм",
    topicPlaceholder: "Мисалы: Өткөн чак жана этиш",
    qTextLabel: "Суроонун тексти",
    qTextPlaceholder: "Суроону жазыңыз...",
    optLabel: "Вариант",
    correctOptLabel: "Туура жооп",
    saveCustomQBtn: "Суроону өзүнчө тестке сактоо",
    customQAdded:
      "Суроо кошулду! Ал базага аралашкан жок, өзүнчө тестке берилди жана 12 саат сакталат.",
    fillQuestionErr: "Суроонун текстин жана жооп варианттарын толтуруңуз.",
    customListTitle: "Мугалим кошкон суроолордун тизмеси (өзүнчө тест)",
    noCustomQuestions:
      "Бул чейрекке мугалимдин өзүнчө суроолору азырынча кошула элек.",
    deleteQBtn: "Өчүрүү",
    left12h: "12 сааттан калды",
    expired12h: "12 саат өттү",
    copyLinkBtn: "🔗 Шилтемени көчүрүү",
    linkCopied: "Окуучуга арналган шилтеме көчүрүлдү!",
    studentNameLabel: "Окуучунун аты-жөнү",
    studentNamePlaceholder: "Мисалы: Алина Каримова",
    startStudentTestBtn: "Тестке кирүү",
    enterNameFirst: "Тестти баштоо үчүн аты-жөнүңүздү жазыңыз.",
    alreadySubmittedError:
      "Бул аккаунт / окуучу бул тестти мурда тапшырган. Бир аккаунт бир эле жолу кире алат.",
    leftTabReason: "башка өтмөккө / бетке чыгуу",
    stayOnTestHint:
      "Эскертүү: Тест учурунда башка бетке же өтмөккө чыкпаңыз — чыксаңыз тест автоматтык жабылат.",
    answeredLabel: "Жооп берилди",
    submitTestBtn: "Тестти аяктоо",
    submittingTestBtn: "Сакталууда...",
    resultCardTitle: "Сиздин тест жыйынтыгыңыз",
    yourScoreLabel: "Алган упайыңыз",
    yourPercentLabel: "Пайызы",
    yourMarkLabel: "Бааңыз",
    autoClosedNote: "Башка өтмөккө/бетке чыккандыктан тест автоматтык аяктады.",
    tableTitle: "Чейректик тесттин жыйынтык ведомосту",
    subjectClass: "Предмет / Класс",
    quarterLabel: "Чейрек",
    testKindLabel: "Тесттин түрү",
    baseKindText: "Базадагы суроолор",
    teacherKindText: "Мугалимдин өзүнчө тести",
    questionsUnit: "суроо",
    dateLabel: "Күнү",
    colNo: "№",
    colName: "Окуучунун аты-жөнү",
    colMax: "Макс. упай",
    colScore: "Алган упайы",
    colPercent: "Пайызы (%)",
    colMark: "Чейректик баасы",
    colMissed: "Ката кетирген тема / суроолор",
    colRec: "Сунуш",
    emptySubmissions: "Бул тест боюнча азырынча тапшырган окуучулар жок.",
    autoClosedBadge: "Чыгып кеткенде жабылды",
    avgRow: "КЛАССТЫН ОРТОЧО КӨРСӨТКҮЧҮ",
    qualityLabel: "Билим сапаты («5» жана «4»)",
    passLabel: "Жетишүү",
  },
  ru: {
    loading: "Загрузка четвертного теста...",
    back: "← Назад",
    refresh: "↻ Обновить",
    saveImg: "🖼 Сохранить ведомость (PNG)",
    savingImg: "Сохранение...",
    saveExcel: "📊 Сохранить Excel",
    excelSavedDelete15m:
      "Ведомость сохранена в Excel. Результаты автоматически удалятся через 15 минут.",
    deleteCountdownPrefix: "До удаления (15 мин.) осталось",
    quarterHeaderTitle: "Четвертной проверочный тест",
    selectQuarterLabel: "Выберите четверть:",
    quarterUnit: "-я четверть",
    langLabel: "Язык:",
    enrolledLabel: "Учеников в классе",
    kyBtn: "Кыргызский",
    ruBtn: "Русский",
    baseTabBtn: "📚 Тест из базы",
    teacherTabBtn: "👩‍🏫 Отдельный тест учителя",
    addQuestionBtn: "➕ Добавить вопрос",
    hideAddFormBtn: "Скрыть форму",
    addPanelTitle:
      "Добавление вопроса в отдельный тест учителя (хранится 12 часов)",
    addPanelNote:
      "Эти вопросы не смешиваются с базой, открываются на других устройствах и удаляются через 12 часов.",
    topicLabel: "Тема / Раздел",
    topicPlaceholder: "Например: Прошедшее время и глагол",
    qTextLabel: "Текст вопроса",
    qTextPlaceholder: "Введите текст вопроса...",
    optLabel: "Вариант",
    correctOptLabel: "Правильный ответ",
    saveCustomQBtn: "Сохранить вопрос в отдельный тест",
    customQAdded:
      "Вопрос добавлен! Он не смешан с базой, вынесен в отдельный тест и хранится 12 часов.",
    fillQuestionErr: "Заполните текст вопроса и варианты ответа.",
    customListTitle: "Список вопросов учителя (отдельный тест)",
    noCustomQuestions:
      "В этой четверти пока нет отдельных вопросов, добавленных учителем.",
    deleteQBtn: "Удалить",
    left12h: "осталось из 12 ч.",
    expired12h: "12 часов истекли",
    copyLinkBtn: "🔗 Копировать ссылку",
    linkCopied: "Ссылка для ученика скопирована!",
    studentNameLabel: "Имя и фамилия ученика",
    studentNamePlaceholder: "Например: Алина Каримова",
    startStudentTestBtn: "Начать тест",
    enterNameFirst: "Введите имя и фамилию ученика, чтобы начать тест.",
    alreadySubmittedError:
      "Этот аккаунт / ученик уже проходил тест. Повторный вход невозможен.",
    leftTabReason: "выход на другую вкладку / страницу",
    stayOnTestHint:
      "Внимание: не переключайтесь на другие вкладки и страницы — при выходе тест закроется автоматически.",
    answeredLabel: "Отвечено",
    submitTestBtn: "Завершить тест",
    submittingTestBtn: "Сохранение...",
    resultCardTitle: "Ваш результат теста",
    yourScoreLabel: "Набрано баллов",
    yourPercentLabel: "Процент",
    yourMarkLabel: "Оценка",
    autoClosedNote:
      "Тест завершён автоматически из-за перехода на другую вкладку или страницу.",
    tableTitle: "Итоговая ведомость четвертного теста",
    subjectClass: "Предмет / Класс",
    quarterLabel: "Четверть",
    testKindLabel: "Тип теста",
    baseKindText: "Вопросы из базы",
    teacherKindText: "Отдельный тест учителя",
    questionsUnit: "вопросов",
    dateLabel: "Дата",
    colNo: "№",
    colName: "ФИО ученика",
    colMax: "Макс. балл",
    colScore: "Набранный балл",
    colPercent: "Процент (%)",
    colMark: "Четвертная оценка",
    colMissed: "Ошибки по темам / вопросам",
    colRec: "Рекомендация",
    emptySubmissions: "По этому тесту пока нет сдавших учеников.",
    autoClosedBadge: "Закрыто при выходе",
    avgRow: "СРЕДНИЙ ПОКАЗАТЕЛЬ ПО КЛАССУ",
    qualityLabel: "Качество знаний («5» и «4»)",
    passLabel: "Успеваемость",
  },
} as const;

function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

function escapeHtml(val: string | number): string {
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanQuestionDisplayText(rawText: string): string {
  return rawText
    .replace(/^\[[^\]]*\]\s*/g, "")
    .replace(/^(?:Вопрос|Суроо)\s*№?\d+\s*:\s*/i, "")
    .replace(
      /^(?:выберите правильный ответ\.?|туура жоопту белгилеңиз\.?)\s*/i,
      ""
    )
    .trim();
}

function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server-device";
  try {
    const existing = window.localStorage.getItem(STUDENT_DEVICE_ID_KEY);
    if (existing && existing.trim()) return existing.trim();
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `qdev_${crypto.randomUUID()}`
        : `qdev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(STUDENT_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return "fallback-qdevice";
  }
}

function createSeededRandom(seedString: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedString.length; i++) {
    h ^= seedString.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed<T>(items: T[], seedString: string): T[] {
  const rng = createSeededRandom(seedString);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function formatRemaining12h(
  expiresAtIso: string | undefined,
  lang: "ky" | "ru"
): string {
  if (!expiresAtIso) return "";
  const diff = new Date(expiresAtIso).getTime() - Date.now();
  if (diff <= 0) return UI_TEXT[lang].expired12h;
  const totalMins = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return lang === "ru"
    ? `${hrs} ч. ${mins} мин. (${UI_TEXT.ru.left12h})`
    : `${hrs} саат ${mins} мүн. (${UI_TEXT.ky.left12h})`;
}

function formatRemainingMinutesSec(deleteAtIso: string): string {
  const diff = Math.max(0, new Date(deleteAtIso).getTime() - Date.now());
  const totalSec = Math.floor(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function normalizeGradeKey(rawGrade: string): string {
  const decoded = safeDecode(rawGrade).trim();
  if (!decoded) return "8-класс";
  if (decoded.includes("11")) return "7-класс(11)";
  if (decoded.includes("12")) return "7-класс(12)";
  const cleaned = decoded.replace(/-класс$/i, "").trim();
  return `${cleaned}-класс`;
}

export function normalizeSubjectKey(
  rawSubject: string,
  lang: "ky" | "ru" = "ky"
): { slug: string; label: string } {
  const decoded = safeDecode(rawSubject).trim().toLowerCase();
  const dict = lang === "ru" ? SUBJECT_LABELS_RU : SUBJECT_LABELS_KY;
  const label =
    dict[decoded] ||
    SUBJECT_LABELS_KY[decoded] ||
    (decoded
      ? decoded
          .split(/[-_]+/)
          .filter(Boolean)
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(" ")
      : "Предмет");
  return { slug: decoded || "subject", label };
}

function getQuarterGrade(
  percent: number,
  lang: "ky" | "ru"
): { mark: "5" | "4" | "3" | "2"; label: string } {
  if (lang === "ru") {
    if (percent >= 85) return { mark: "5", label: "«5» (Отлично)" };
    if (percent >= 65) return { mark: "4", label: "«4» (Хорошо)" };
    if (percent >= 45) return { mark: "3", label: "«3» (Удовл.)" };
    return { mark: "2", label: "«2» (Неудовл.)" };
  }
  if (percent >= 85) return { mark: "5", label: "«5» (Эң жакшы)" };
  if (percent >= 65) return { mark: "4", label: "«4» (Жакшы)" };
  if (percent >= 45) return { mark: "3", label: "«3» (Канааттандырарлык)" };
  return { mark: "2", label: "«2» (Канааттандырарлык эмес)" };
}

function buildBaseQuarterQuestions(
  gradeLabel: string,
  subjectLabel: string,
  quarter: number,
  lang: "ky" | "ru",
  dbRows: any[] = []
): QuarterQuestionItem[] {
  const matched = dbRows.filter((row) => Number(row.quarter ?? 1) === quarter);

  if (matched.length > 0) {
    return matched.map((row, idx) => {
      const opts = Array.isArray(row.options) ? row.options : [];
      return {
        id: String(row.id ?? `qt-${quarter}-${idx + 1}`),
        quarter,
        sectionTitle: "",
        questionNumber: idx + 1,
        questionText: cleanQuestionDisplayText(
          String(row.question_text ?? row.questionText ?? `${idx + 1}-суроо`)
        ),
        options:
          opts.length > 0
            ? opts
            : lang === "ru"
            ? ["Вариант А", "Вариант Б", "Вариант В", "Вариант Г"]
            : ["А варианты", "Б варианты", "В варианты", "Г варианты"],
        correctIndex: Number(row.correct_index ?? row.correctIndex ?? 0),
        isTeacherCustom: false,
      };
    });
  }

  return Array.from({ length: 15 }, (_, idx) => {
    const num = idx + 1;
    if (lang === "ru") {
      return {
        id: `q-fallback-${quarter}-${num}`,
        quarter,
        sectionTitle: "",
        questionNumber: num,
        questionText: `Выберите правильный ответ по теме №${num}.`,
        options: [
          `Верный ответ по программе ${quarter}-й четверти (№${num})`,
          `Неточный вариант (№${num})`,
          `Ошибочное утверждение (№${num})`,
          `Неверный вариант ответа (№${num})`,
        ],
        correctIndex: 0,
        isTeacherCustom: false,
      };
    }
    return {
      id: `q-fallback-${quarter}-${num}`,
      quarter,
      sectionTitle: "",
      questionNumber: num,
      questionText: `${num}-суроонун туура жообун белгилеңиз.`,
      options: [
        `${quarter}-чейректин программасы боюнча туура жооп (№${num})`,
        `Так эмес вариант (№${num})`,
        `Туура эмес жыйынтык (№${num})`,
        `Башка темага тиешелүү жооп (№${num})`,
      ],
      correctIndex: 0,
      isTeacherCustom: false,
    };
  });
}

function personalizeQuestionsForStudent(
  questions: QuarterQuestionItem[],
  seed: string
): QuarterQuestionItem[] {
  const ordered = shuffleWithSeed(questions, `${seed}__order`);
  return ordered.map((q, idx) => {
    const indexed = q.options.map((text, optIdx) => ({
      text,
      isCorrect: optIdx === q.correctIndex,
    }));
    const shuffledOpts = shuffleWithSeed(indexed, `${seed}__opts__${q.id}`);
    const nextCorrect = shuffledOpts.findIndex((o) => o.isCorrect);
    return {
      ...q,
      questionNumber: idx + 1,
      options: shuffledOpts.map((o) => o.text),
      correctIndex: nextCorrect >= 0 ? nextCorrect : 0,
    };
  });
}

function buildQuarterAdvice(
  studentName: string,
  quarter: number,
  percent: number,
  missedSummary: string,
  lang: "ky" | "ru",
  autoClosed = false,
  closeReason?: string | null
): string {
  const prefix = autoClosed
    ? lang === "ru"
      ? `Тест закрыт досрочно (${closeReason || "выход со страницы"}). `
      : `Тест мөөнөтүнөн мурда жабылды (${closeReason || "беттен чыгуу"}). `
    : "";

  if (
    !missedSummary ||
    missedSummary === "Ошибок нет" ||
    missedSummary === "Ката жок"
  ) {
    return lang === "ru"
      ? `${prefix}${studentName}, материал ${quarter}-й четверти усвоен отлично (${percent}%).`
      : `${prefix}${studentName}, ${quarter}-чейректин темалары эң жакшы өздөштүрүлдү (${percent}%).`;
  }

  return lang === "ru"
    ? `${prefix}Повторить темы ${quarter}-й четверти по вопросам: ${missedSummary}.`
    : `${prefix}${quarter}-чейректеги төмөнкү суроолор боюнча темаларды кайталоо керек: ${missedSummary}.`;
}

function formatDotDate(dateObj: Date): string {
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = String(dateObj.getFullYear());
  return `${day}.${month}.${year}`;
}

function QuarterTestContent() {
  const params = useParams<{
    grade?: string | string[];
    subject?: string | string[];
  }>();
  const router = useRouter();
  const autoExitTriggeredRef = useRef(false);

  const rawGrade = Array.isArray(params?.grade)
    ? String(params.grade[0] ?? "9")
    : String(params?.grade ?? "9");
  const rawSubject = Array.isArray(params?.subject)
    ? String(params.subject[0] ?? "")
    : String(params?.subject ?? "");

  const [quarter, setQuarter] = useState<number>(1);
  const [lang, setLang] = useState<"ky" | "ru">("ky");
  const [totalEnrolled, setTotalEnrolled] = useState<number>(30);
  const [testSource, setTestSource] = useState<"base" | "teacher">("base");
  const [isStudentLink, setIsStudentLink] = useState<boolean>(false);

  const [baseQuestions, setBaseQuestions] = useState<QuarterQuestionItem[]>([]);
  const [teacherQuestions, setTeacherQuestions] = useState<
    QuarterQuestionItem[]
  >([]);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(true);

  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [customTopic, setCustomTopic] = useState<string>("");
  const [customQuestionText, setCustomQuestionText] = useState<string>("");
  const [customOptions, setCustomOptions] = useState<string[]>([
    "",
    "",
    "",
    "",
  ]);
  const [customCorrectIndex, setCustomCorrectIndex] = useState<number>(0);

  const [showTestForm, setShowTestForm] = useState<boolean>(false);
  const [studentName, setStudentName] = useState<string>("");
  const [studentStarted, setStudentStarted] = useState<boolean>(false);
  const [studentQuestions, setStudentQuestions] = useState<
    QuarterQuestionItem[]
  >([]);
  const [studentAnswers, setStudentAnswers] = useState<Record<string, number>>(
    {}
  );
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [studentSummary, setStudentSummary] =
    useState<StudentFinishedSummary | null>(null);

  const [submissions, setSubmissions] = useState<QuarterSubmissionRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportingImg, setExportingImg] = useState<boolean>(false);
  const [, setClockTick] = useState<number>(0);

  const t = UI_TEXT[lang];
  const gradeLabel = useMemo(() => normalizeGradeKey(rawGrade), [rawGrade]);
  const subjectInfo = useMemo(
    () => normalizeSubjectKey(rawSubject, lang),
    [rawSubject, lang]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const qNum = Number(sp.get("quarter"));
    if ([1, 2, 3, 4].includes(qNum)) {
      setQuarter(qNum);
    }
    const lParam = sp.get("lang");
    if (lParam === "ru" || lParam === "ky") {
      setLang(lParam);
    }
    const modeParam = sp.get("mode");
    if (modeParam === "teacher" || modeParam === "base") {
      setTestSource(modeParam);
    }
    if (sp.get("student") === "1" || sp.get("role") === "student") {
      setIsStudentLink(true);
      setShowTestForm(true);
    }
  }, []);

  const customQuestionsKey = useMemo(
    () =>
      `bilim_quarter_teacher_qs_12h:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${lang}`,
    [gradeLabel, subjectInfo.slug, quarter, lang]
  );

  const submissionsStorageKey = useMemo(
    () =>
      `bilim_quarter_subs_v2:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${lang}`,
    [gradeLabel, subjectInfo.slug, quarter, testSource, lang]
  );

  const pruneExpiredSubmissions = useCallback(
    (rows: QuarterSubmissionRow[]): QuarterSubmissionRow[] => {
      const nowMs = Date.now();
      return rows.filter((item) => {
        if (!item.deleteAt) return true;
        return new Date(item.deleteAt).getTime() > nowMs;
      });
    },
    []
  );

  const loadCustomQuestions12h = useCallback(async (): Promise<
    QuarterQuestionItem[]
  > => {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let list: QuarterQuestionItem[] = [];

    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(customQuestionsKey);
        if (raw) {
          const parsed = JSON.parse(raw) as QuarterQuestionItem[];
          list = parsed.filter((item) => {
            if (!item?.expiresAt) return true;
            return new Date(item.expiresAt).getTime() > nowMs;
          });
        }
      } catch {
        // ignore
      }
    }

    try {
      const { data: dbTeacherRows } = await supabase
        .from("quarter_teacher_questions")
        .select("*")
        .eq("class_grade", gradeLabel)
        .eq("subject", subjectInfo.slug)
        .eq("quarter", quarter)
        .eq("lang", lang)
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: true });

      if (Array.isArray(dbTeacherRows) && dbTeacherRows.length > 0) {
        const mergedMap = new Map<string, QuarterQuestionItem>();
        for (const q of list) {
          mergedMap.set(q.id, q);
        }
        for (const r of dbTeacherRows) {
          const opts = Array.isArray(r.options) ? r.options : [];
          mergedMap.set(String(r.id), {
            id: String(r.id),
            quarter: Number(r.quarter ?? quarter),
            sectionTitle: String(r.section_title ?? ""),
            questionNumber: 0,
            questionText: String(r.question_text ?? ""),
            options: opts,
            correctIndex: Number(r.correct_index ?? 0),
            isTeacherCustom: true,
            createdAt: String(r.created_at ?? nowIso),
            expiresAt: String(r.expires_at ?? nowIso),
          });
        }
        list = Array.from(mergedMap.values()).filter((item) => {
          if (!item?.expiresAt) return true;
          return new Date(item.expiresAt).getTime() > nowMs;
        });
      }
    } catch {
      // ignore if table not created yet
    }

    const normalized = list.map((q, idx) => ({
      ...q,
      isTeacherCustom: true,
      questionNumber: idx + 1,
    }));

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          customQuestionsKey,
          JSON.stringify(normalized)
        );
      } catch {
        // ignore
      }
    }

    return normalized;
  }, [customQuestionsKey, gradeLabel, subjectInfo.slug, quarter, lang]);

  const loadQuarterData = useCallback(async () => {
    setLoadingQuestions(true);

    let dbRows: any[] = [];
    try {
      const { data } = await supabase
        .from("quarter_test_questions")
        .select("*")
        .eq("class_grade", gradeLabel)
        .eq("subject", subjectInfo.slug)
        .eq("lang", lang);
      if (Array.isArray(data)) {
        dbRows = data;
      }
    } catch {
      // fallback below
    }

    setBaseQuestions(
      buildBaseQuarterQuestions(
        gradeLabel,
        subjectInfo.label,
        quarter,
        lang,
        dbRows
      )
    );
    const loadedTeacher = await loadCustomQuestions12h();
    setTeacherQuestions(loadedTeacher);
    setLoadingQuestions(false);

    let localSubs: QuarterSubmissionRow[] = [];
    try {
      const raw = window.localStorage.getItem(submissionsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as QuarterSubmissionRow[];
        localSubs = pruneExpiredSubmissions(parsed);
        window.localStorage.setItem(
          submissionsStorageKey,
          JSON.stringify(localSubs)
        );
      }
    } catch {
      // ignore
    }

    setSubmissions(localSubs);
  }, [
    gradeLabel,
    subjectInfo.slug,
    subjectInfo.label,
    quarter,
    lang,
    loadCustomQuestions12h,
    submissionsStorageKey,
    pruneExpiredSubmissions,
  ]);

  useEffect(() => {
    loadQuarterData();
    const timer = setInterval(() => {
      void loadCustomQuestions12h().then((fresh) => setTeacherQuestions(fresh));
      setSubmissions((prev) => {
        const next = pruneExpiredSubmissions(prev);
        if (next.length !== prev.length && typeof window !== "undefined") {
          try {
            window.localStorage.setItem(
              submissionsStorageKey,
              JSON.stringify(next)
            );
          } catch {
            // ignore
          }
        }
        return next;
      });
      setClockTick((c) => c + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [
    loadQuarterData,
    loadCustomQuestions12h,
    pruneExpiredSubmissions,
    submissionsStorageKey,
  ]);

  const activeDeleteAt = useMemo(() => {
    const scheduled = submissions
      .map((s) => (s.deleteAt ? new Date(s.deleteAt).getTime() : 0))
      .filter((ts) => ts > Date.now());
    if (scheduled.length === 0) return null;
    return new Date(Math.min(...scheduled)).toISOString();
  }, [submissions]);

  const handleSelectQuarter = (nextQuarter: number) => {
    setQuarter(nextQuarter);
    setStudentStarted(false);
    setStudentSummary(null);
    if (!isStudentLink) {
      setShowTestForm(false);
    }
    setStudentAnswers({});
    setStatusMsg(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("quarter", String(nextQuarter));
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleSwitchTestSource = (nextSource: "base" | "teacher") => {
    setTestSource(nextSource);
    setStudentStarted(false);
    setStudentSummary(null);
    setStudentAnswers({});
    setStatusMsg(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("mode", nextSource);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleAddTeacherQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const qText = customQuestionText.trim();
    const cleanOpts = customOptions.map(
      (o, idx) => o.trim() || `${t.optLabel} ${String.fromCharCode(65 + idx)}`
    );

    if (!qText) {
      setStatusMsg(t.fillQuestionErr);
      return;
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + TWELVE_HOURS_MS);
    const topicLabel =
      customTopic.trim() ||
      (lang === "ru"
        ? `${quarter}-я четверть • Вопрос учителя`
        : `${quarter}-чейрек • Мугалимдин суроосу`);

    const newItem: QuarterQuestionItem = {
      id: `tq-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
      quarter,
      sectionTitle: topicLabel,
      questionNumber: teacherQuestions.length + 1,
      questionText: qText,
      options: cleanOpts,
      correctIndex: customCorrectIndex,
      isTeacherCustom: true,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };

    const nextList = [...teacherQuestions, newItem].map((item, i) => ({
      ...item,
      questionNumber: i + 1,
    }));

    setTeacherQuestions(nextList);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(customQuestionsKey, JSON.stringify(nextList));
      } catch {
        // ignore
      }
    }

    try {
      await supabase.from("quarter_teacher_questions").insert({
        id: newItem.id,
        class_grade: gradeLabel,
        subject: subjectInfo.slug,
        quarter: newItem.quarter,
        lang,
        section_title: newItem.sectionTitle,
        question_text: newItem.questionText,
        options: newItem.options,
        correct_index: newItem.correctIndex,
        created_at: newItem.createdAt,
        expires_at: newItem.expiresAt,
      });
    } catch {
      // ignore if table not created yet
    }

    setCustomQuestionText("");
    setCustomOptions(["", "", "", ""]);
    setCustomCorrectIndex(0);
    setTestSource("teacher");
    setStatusMsg(t.customQAdded);
  };

  const handleDeleteTeacherQuestion = async (id: string) => {
    const filtered = teacherQuestions
      .filter((q) => q.id !== id)
      .map((q, idx) => ({ ...q, questionNumber: idx + 1 }));
    setTeacherQuestions(filtered);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(customQuestionsKey, JSON.stringify(filtered));
      } catch {
        // ignore
      }
    }
    try {
      await supabase.from("quarter_teacher_questions").delete().eq("id", id);
    } catch {
      // ignore
    }
  };

  const handleCopyShareLink = async () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("quarter", String(quarter));
    url.searchParams.set("lang", lang);
    url.searchParams.set("mode", testSource);
    url.searchParams.set("student", "1");
    try {
      await navigator.clipboard.writeText(url.toString());
      setStatusMsg(t.linkCopied);
    } catch {
      setStatusMsg(url.toString());
    }
  };

  const currentPool =
    testSource === "teacher" ? teacherQuestions : baseQuestions;

  const hasAlreadySubmitted = useCallback(
    (accountKey: string, cleanName: string, deviceId: string) => {
      const norm = cleanName.trim().toLowerCase();
      if (
        submissions.some(
          (s) =>
            s.accountKey === accountKey ||
            s.studentName.trim().toLowerCase() === norm ||
            (s.deviceId && s.deviceId === deviceId)
        )
      ) {
        return true;
      }
      if (typeof window !== "undefined") {
        const accountLock = `bilim_qtest_lock:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${accountKey}`;
        const deviceLock = `bilim_qtest_dev_lock:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${deviceId}`;
        if (
          window.localStorage.getItem(accountLock) ||
          window.localStorage.getItem(deviceLock)
        ) {
          return true;
        }
      }
      return false;
    },
    [submissions, gradeLabel, subjectInfo.slug, quarter, testSource]
  );

  const handleStartStudent = () => {
    const clean = studentName.trim();
    if (!clean) {
      setStatusMsg(t.enterNameFirst);
      return;
    }
    if (currentPool.length === 0) {
      setStatusMsg(t.noCustomQuestions);
      return;
    }
    const accountKey = clean.toLowerCase().replace(/\s+/g, "_");
    const deviceId = getOrCreateDeviceId();
    if (hasAlreadySubmitted(accountKey, clean, deviceId)) {
      setStatusMsg(t.alreadySubmittedError);
      return;
    }

    autoExitTriggeredRef.current = false;
    setStudentSummary(null);
    const seed = `q${quarter}__${testSource}__${deviceId}__${accountKey}__${Date.now()}`;
    setStudentQuestions(personalizeQuestionsForStudent(currentPool, seed));
    setStudentAnswers({});
    setStudentStarted(true);
    setStatusMsg(null);
  };

  const finalizeQuarterSubmission = useCallback(
    async (autoClosed = false, closeReason?: string | null) => {
      const clean = studentName.trim();
      if (!clean) return;
      const accountKey = clean.toLowerCase().replace(/\s+/g, "_");
      const deviceId = getOrCreateDeviceId();
      if (hasAlreadySubmitted(accountKey, clean, deviceId)) {
        setStudentStarted(false);
        return;
      }

      setSubmitting(true);
      const qs = studentQuestions.length > 0 ? studentQuestions : currentPool;
      let score = 0;
      const missedList: string[] = [];

      qs.forEach((q, idx) => {
        const chosen = studentAnswers[q.id];
        if (chosen === q.correctIndex) {
          score += 1;
        } else {
          missedList.push(
            chosen === undefined
              ? lang === "ru"
                ? `№${idx + 1} (нет ответа)`
                : `№${idx + 1} (жоопсуз)`
              : `№${idx + 1}`
          );
        }
      });

      const maxScore = qs.length || 1;
      const percent = Math.round((score / maxScore) * 1000) / 10;
      const gInfo = getQuarterGrade(percent, lang);
      const missedQuestions =
        missedList.length > 0
          ? missedList.join(", ")
          : lang === "ru"
          ? "Ошибок нет"
          : "Ката жок";
      const recommendation = buildQuarterAdvice(
        clean,
        quarter,
        percent,
        missedQuestions,
        lang,
        autoClosed,
        closeReason
      );

      const newRow: QuarterSubmissionRow = {
        id: `qsub-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        quarter,
        testSource,
        accountKey,
        deviceId,
        studentName: clean,
        score,
        maxScore,
        percent,
        gradeMark: gInfo.mark,
        levelLabel: gInfo.label,
        missedQuestions,
        recommendation,
        autoClosed,
        closeReason: autoClosed ? closeReason ?? t.leftTabReason : null,
        submittedAt: new Date().toISOString(),
        deleteAt: activeDeleteAt,
      };

      const nextSubs = [...submissions, newRow];
      setSubmissions(nextSubs);
      try {
        window.localStorage.setItem(
          submissionsStorageKey,
          JSON.stringify(nextSubs)
        );
        window.localStorage.setItem(
          `bilim_qtest_lock:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${accountKey}`,
          "1"
        );
        window.localStorage.setItem(
          `bilim_qtest_dev_lock:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${deviceId}`,
          "1"
        );
      } catch {
        // ignore
      }

      setStudentSummary({
        studentName: clean,
        score,
        maxScore,
        percent,
        gradeLabel: gInfo.label,
        autoClosed,
      });
      setSubmitting(false);
      setStudentStarted(false);
      setStudentQuestions([]);
      setStudentAnswers({});
      setStudentName("");
      setStatusMsg(null);
    },
    [
      studentName,
      hasAlreadySubmitted,
      studentQuestions,
      currentPool,
      studentAnswers,
      lang,
      quarter,
      testSource,
      t.leftTabReason,
      activeDeleteAt,
      gradeLabel,
      subjectInfo.slug,
      submissions,
      submissionsStorageKey,
    ]
  );

  useEffect(() => {
    if (!showTestForm || !studentStarted || submitting) return;

    const triggerAutoClose = () => {
      if (autoExitTriggeredRef.current) return;
      autoExitTriggeredRef.current = true;
      void finalizeQuarterSubmission(true, t.leftTabReason);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") triggerAutoClose();
    };
    const onBlur = () => triggerAutoClose();
    const onPageHide = () => triggerAutoClose();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [
    showTestForm,
    studentStarted,
    submitting,
    finalizeQuarterSubmission,
    t.leftTabReason,
  ]);

  const stats = useMemo(() => {
    const count = submissions.length;
    const maxScore = currentPool.length || 0;
    const avgScore =
      count > 0
        ? Math.round(
            (submissions.reduce((a, b) => a + b.score, 0) / count) * 10
          ) / 10
        : 0;
    const avgPercent =
      count > 0
        ? Math.round(
            (submissions.reduce((a, b) => a + b.percent, 0) / count) * 10
          ) / 10
        : 0;
    const count5 = submissions.filter((s) => s.gradeMark === "5").length;
    const count4 = submissions.filter((s) => s.gradeMark === "4").length;
    const count3 = submissions.filter((s) => s.gradeMark === "3").length;
    const count2 = submissions.filter((s) => s.gradeMark === "2").length;

    const qualityRate =
      count > 0 ? Math.round(((count5 + count4) / count) * 1000) / 10 : 0;
    const passRate =
      count > 0
        ? Math.round(((count5 + count4 + count3) / count) * 1000) / 10
        : 0;

    return {
      count,
      maxScore,
      avgScore,
      avgPercent,
      count5,
      count4,
      count3,
      count2,
      qualityRate,
      passRate,
    };
  }, [submissions, currentPool.length]);

  const handleSaveExcel = () => {
    const todayStr = formatDotDate(new Date());
    const avgGradeLabel = getQuarterGrade(stats.avgPercent, lang).label;
    const kindText =
      testSource === "teacher" ? t.teacherKindText : t.baseKindText;

    const bodyRowsHtml =
      submissions.length === 0
        ? `<tr><td colspan="8" style="text-align:center;color:#64748b;padding:10px;">${escapeHtml(
            t.emptySubmissions
          )}</td></tr>`
        : submissions
            .map((s, idx) => {
              const nameDisplay = s.autoClosed
                ? `${s.studentName} (${t.autoClosedBadge}${
                    s.closeReason ? `: ${s.closeReason}` : ""
                  })`
                : s.studentName;
              return `<tr>
                <td style="text-align:center;">${idx + 1}</td>
                <td>${escapeHtml(nameDisplay)}</td>
                <td style="text-align:center;">${s.maxScore}</td>
                <td style="text-align:center;">${s.score}</td>
                <td style="text-align:center;">${s.percent}%</td>
                <td>${escapeHtml(getQuarterGrade(s.percent, lang).label)}</td>
                <td>${escapeHtml(s.missedQuestions)}</td>
                <td>${escapeHtml(s.recommendation)}</td>
              </tr>`;
            })
            .join("");

    const excelHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; font-size: 12pt; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; }
    th { background-color: #0f766e; color: #ffffff; font-weight: bold; }
    .meta { font-weight: bold; margin-bottom: 10px; }
    .avg-row td { background-color: #f0fdfa; font-weight: bold; }
  </style>
</head>
<body>
  <h2>${escapeHtml(t.tableTitle)}</h2>
  <div class="meta">
    ${escapeHtml(t.subjectClass)}: ${escapeHtml(
      subjectInfo.label
    )}, ${escapeHtml(gradeLabel)} |
    ${escapeHtml(t.quarterLabel)}: ${quarter}${escapeHtml(t.quarterUnit)} |
    ${escapeHtml(t.testKindLabel)}: ${escapeHtml(kindText)} |
    ${escapeHtml(t.dateLabel)}: ${escapeHtml(todayStr)}
  </div>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(t.colNo)}</th>
        <th>${escapeHtml(t.colName)}</th>
        <th>${escapeHtml(t.colMax)}</th>
        <th>${escapeHtml(t.colScore)}</th>
        <th>${escapeHtml(t.colPercent)}</th>
        <th>${escapeHtml(t.colMark)}</th>
        <th>${escapeHtml(t.colMissed)}</th>
        <th>${escapeHtml(t.colRec)}</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRowsHtml}
      <tr class="avg-row">
        <td colspan="2">${escapeHtml(t.avgRow)}</td>
        <td style="text-align:center;">${stats.maxScore}</td>
        <td style="text-align:center;">${stats.avgScore}</td>
        <td style="text-align:center;">${stats.avgPercent}%</td>
        <td>${escapeHtml(avgGradeLabel)}</td>
        <td colspan="2">${escapeHtml(
          `${t.qualityLabel}: ${stats.qualityRate}% • ${t.passLabel}: ${stats.passRate}% («5»: ${stats.count5}, «4»: ${stats.count4}, «3»: ${stats.count3}, «2»: ${stats.count2})`
        )}</td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;

    const blob = new Blob(["\ufeff", excelHtml], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cheirektik-test-${gradeLabel}-${subjectInfo.slug}-q${quarter}-${testSource}.xls`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    if (submissions.length > 0) {
      const deleteAtIso = new Date(Date.now() + FIFTEEN_MINUTES_MS).toISOString();
      const updated = submissions.map((s) => ({
        ...s,
        deleteAt: deleteAtIso,
      }));
      setSubmissions(updated);
      try {
        window.localStorage.setItem(
          submissionsStorageKey,
          JSON.stringify(updated)
        );
      } catch {
        // ignore
      }
      setStatusMsg(t.excelSavedDelete15m);
    } else {
      setStatusMsg(t.excelSavedDelete15m);
    }
  };

  const handleSavePng = () => {
    setExportingImg(true);
    try {
      const width = 1400;
      const rowH = 38;
      const height = 220 + Math.max(1, submissions.length) * rowH;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#0f766e";
      ctx.font = "bold 22px Arial, sans-serif";
      ctx.fillText(
        `${t.tableTitle} — ${gradeLabel}, ${subjectInfo.label} (${quarter}${t.quarterUnit})`,
        30,
        44
      );

      ctx.fillStyle = "#334155";
      ctx.font = "bold 14px Arial, sans-serif";
      ctx.fillText(
        `${t.dateLabel}: ${formatDotDate(new Date())} | ${t.qualityLabel}: ${
          stats.qualityRate
        }% | ${t.passLabel}: ${stats.passRate}%`,
        30,
        74
      );

      let y = 110;
      ctx.fillStyle = "#0f766e";
      ctx.fillRect(30, y, width - 60, rowH);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px Arial, sans-serif";
      ctx.fillText(
        `${t.colNo}   ${t.colName}                          ${t.colScore}      ${t.colPercent}      ${t.colMark}            ${t.colMissed}`,
        42,
        y + 24
      );

      y += rowH;
      submissions.forEach((s, idx) => {
        ctx.fillStyle = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
        ctx.fillRect(30, y, width - 60, rowH);
        ctx.strokeStyle = "#cbd5e1";
        ctx.strokeRect(30, y, width - 60, rowH);

        ctx.fillStyle = "#0f172a";
        ctx.font = "13px Arial, sans-serif";
        ctx.fillText(
          `${idx + 1}.   ${s.studentName}   |   ${s.score}/${s.maxScore}   |   ${
            s.percent
          }%   |   ${s.levelLabel}   |   ${s.missedQuestions}`,
          42,
          y + 24
        );
        y += rowH;
      });

      const link = document.createElement("a");
      link.download = `cheirektik-test-${gradeLabel}-${subjectInfo.slug}-q${quarter}-${testSource}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setExportingImg(false);
    }
  };

  const activeQuestions =
    studentQuestions.length > 0 ? studentQuestions : currentPool;
  const answeredCount = Object.keys(studentAnswers).length;

  return (
    <div className="min-h-screen bg-slate-100 px-3 py-5 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        {!isStudentLink && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/class/${encodeURIComponent(rawGrade)}/${encodeURIComponent(
                      rawSubject
                    )}`
                  )
                }
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {t.back}
              </button>
              <span className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-extrabold text-teal-800">
                {gradeLabel}
              </span>
              <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                {subjectInfo.label}
              </span>
              <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800">
                {quarter}
                {t.quarterUnit}
              </span>
              {activeDeleteAt && (
                <span className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-700">
                  ⏱ {t.deleteCountdownPrefix}:{" "}
                  {formatRemainingMinutesSec(activeDeleteAt)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={loadQuarterData}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.refresh}
              </button>
              <button
                type="button"
                onClick={handleSaveExcel}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
              >
                {t.saveExcel}
              </button>
              <button
                type="button"
                disabled={exportingImg || submissions.length === 0}
                onClick={handleSavePng}
                className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {exportingImg ? t.savingImg : t.saveImg}
              </button>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-900">
            {statusMsg}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {!isStudentLink && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  {t.quarterHeaderTitle} ({gradeLabel} • {subjectInfo.label})
                </h1>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">
                    {t.langLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLang("ky")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                      lang === "ky"
                        ? "bg-teal-700 text-white"
                        : "border border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    {t.kyBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang("ru")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                      lang === "ru"
                        ? "bg-teal-700 text-white"
                        : "border border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    {t.ruBtn}
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-2 text-xs font-bold text-slate-600">
                  {t.selectQuarterLabel}
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[1, 2, 3, 4].map((qNum) => (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => handleSelectQuarter(qNum)}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold transition cursor-pointer ${
                        quarter === qNum
                          ? "border-teal-700 bg-teal-700 text-white shadow-xs"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {qNum}
                      {t.quarterUnit}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSwitchTestSource("base")}
                  className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                    testSource === "base"
                      ? "border-teal-700 bg-teal-50 text-teal-900"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t.baseTabBtn} ({baseQuestions.length} {t.questionsUnit})
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchTestSource("teacher")}
                  className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                    testSource === "teacher"
                      ? "border-amber-600 bg-amber-50 text-amber-950"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t.teacherTabBtn} ({teacherQuestions.length} {t.questionsUnit})
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-amber-700 cursor-pointer"
                  >
                    {showAddForm ? t.hideAddFormBtn : t.addQuestionBtn}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink()}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    {t.copyLinkBtn}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-600">
                    {t.enrolledLabel}:
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={totalEnrolled}
                    onChange={(e) =>
                      setTotalEnrolled(Math.max(1, Number(e.target.value) || 30))
                    }
                    className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                  />
                </div>
              </div>
            </>
          )}

          {!isStudentLink && showAddForm && (
            <div className="mt-5 rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-4 sm:p-5">
              <h2 className="text-sm font-extrabold text-amber-950">
                {t.addPanelTitle}
              </h2>
              <p className="mt-1 text-xs font-medium text-amber-900">
                {t.addPanelNote}
              </p>

              <form
                onSubmit={(e) => void handleAddTeacherQuestion(e)}
                className="mt-4 space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800">
                    {t.topicLabel}
                  </label>
                  <input
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder={t.topicPlaceholder}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800">
                    {t.qTextLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={customQuestionText}
                    onChange={(e) => setCustomQuestionText(e.target.value)}
                    placeholder={t.qTextPlaceholder}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {customOptions.map((optVal, idx) => (
                    <div key={idx}>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {t.optLabel} {String.fromCharCode(65 + idx)}
                      </label>
                      <input
                        type="text"
                        value={optVal}
                        onChange={(e) => {
                          const next = [...customOptions];
                          next[idx] = e.target.value;
                          setCustomOptions(next);
                        }}
                        placeholder={`${t.optLabel} ${String.fromCharCode(
                          65 + idx
                        )}`}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-slate-800">
                      {t.correctOptLabel}:
                    </label>
                    <select
                      value={customCorrectIndex}
                      onChange={(e) =>
                        setCustomCorrectIndex(Number(e.target.value))
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                    >
                      <option value={0}>A</option>
                      <option value={1}>Б / B</option>
                      <option value={2}>В / C</option>
                      <option value={3}>Г / D</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-amber-700 cursor-pointer"
                  >
                    {t.saveCustomQBtn}
                  </button>
                </div>
              </form>

              <div className="mt-5 border-t border-amber-200 pt-4">
                <div className="text-xs font-extrabold text-slate-900">
                  {t.customListTitle} ({teacherQuestions.length})
                </div>

                {teacherQuestions.length === 0 ? (
                  <p className="mt-2 text-xs font-medium text-slate-600">
                    {t.noCustomQuestions}
                  </p>
                ) : (
                  <div className="mt-2.5 space-y-2">
                    {teacherQuestions.map((tq, idx) => (
                      <div
                        key={tq.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-900">
                            {idx + 1}. {tq.questionText}
                          </div>
                          <div className="text-[11px] font-semibold text-amber-800">
                            {tq.sectionTitle} •{" "}
                            {formatRemaining12h(tq.expiresAt, lang)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDeleteTeacherQuestion(tq.id)
                          }
                          className="rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          {t.deleteQBtn}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {showTestForm && (
            <div className="rounded-2xl border-2 border-teal-200 bg-teal-50/40 p-4 sm:p-5">
              {studentSummary ? (
                <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-teal-200 bg-white p-6 text-center shadow-sm">
                  <div className="text-base font-extrabold text-teal-800">
                    {t.resultCardTitle}
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {studentSummary.studentName}
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-teal-50 p-3">
                    <div>
                      <div className="text-[11px] font-bold text-slate-600">
                        {t.yourScoreLabel}
                      </div>
                      <div className="mt-0.5 text-lg font-extrabold text-teal-900">
                        {studentSummary.score} / {studentSummary.maxScore}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-600">
                        {t.yourPercentLabel}
                      </div>
                      <div className="mt-0.5 text-lg font-extrabold text-slate-900">
                        {studentSummary.percent}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-600">
                        {t.yourMarkLabel}
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold text-emerald-800">
                        {studentSummary.gradeLabel}
                      </div>
                    </div>
                  </div>

                  {studentSummary.autoClosed && (
                    <p className="text-xs font-bold text-rose-700">
                      {t.autoClosedNote}
                    </p>
                  )}
                </div>
              ) : !studentStarted ? (
                <div className="mx-auto max-w-md space-y-3">
                  <label className="block text-xs font-bold text-slate-800">
                    {t.studentNameLabel}
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder={t.studentNamePlaceholder}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold"
                  />
                  <button
                    type="button"
                    onClick={handleStartStudent}
                    className="w-full rounded-xl bg-teal-700 py-3 text-sm font-extrabold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    {t.startStudentTestBtn}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-xs">
                    <span>{studentName}</span>
                    <span>
                      {t.answeredLabel}: {answeredCount} /{" "}
                      {activeQuestions.length}
                    </span>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950">
                    {t.stayOnTestHint}
                  </div>

                  <div className="space-y-3">
                    {activeQuestions.map((q, qIdx) => {
                      const chosenIdx = studentAnswers[q.id];
                      const cleanTitle = cleanQuestionDisplayText(q.questionText);
                      return (
                        <div
                          key={q.id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                        >
                          <div className="text-sm font-bold text-slate-900">
                            {qIdx + 1}. {cleanTitle}
                          </div>

                          <div className="mt-3 space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = chosenIdx === optIdx;
                              return (
                                <button
                                  key={`${q.id}-opt-${optIdx}`}
                                  type="button"
                                  onClick={() =>
                                    setStudentAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: optIdx,
                                    }))
                                  }
                                  className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition cursor-pointer sm:text-sm ${
                                    isSelected
                                      ? "border-teal-600 bg-teal-50 text-teal-950"
                                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                                  }`}
                                >
                                  <span
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold ${
                                      isSelected
                                        ? "border-teal-600 bg-teal-600 text-white"
                                        : "border-slate-400 text-slate-500"
                                    }`}
                                  >
                                    {String.fromCharCode(65 + optIdx)}
                                  </span>
                                  <span className="flex-1">{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void finalizeQuarterSubmission(false, null)}
                    className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? t.submittingTestBtn : t.submitTestBtn}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {!isStudentLink && (
          <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white p-4 shadow-md sm:p-6">
            <div className="mb-3 border-b-2 border-teal-700 pb-2.5">
              <h2 className="text-lg font-extrabold text-teal-800 sm:text-xl">
                {t.tableTitle}
              </h2>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs font-semibold text-slate-700">
                <span>
                  <strong>{t.subjectClass}:</strong> {subjectInfo.label},{" "}
                  {gradeLabel}
                </span>
                <span>
                  <strong>{t.quarterLabel}:</strong> {quarter}
                  {t.quarterUnit} ({stats.maxScore} {t.questionsUnit})
                </span>
                <span>
                  <strong>{t.testKindLabel}:</strong>{" "}
                  {testSource === "teacher" ? t.teacherKindText : t.baseKindText}
                </span>
                <span>
                  <strong>{t.dateLabel}:</strong> {formatDotDate(new Date())}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-teal-700 text-white">
                    <th className="border border-slate-300 px-2.5 py-2 font-bold">
                      {t.colNo}
                    </th>
                    <th className="border border-slate-300 px-3 py-2 font-bold">
                      {t.colName}
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 font-bold">
                      {t.colMax}
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 font-bold">
                      {t.colScore}
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 font-bold">
                      {t.colPercent}
                    </th>
                    <th className="border border-slate-300 px-3 py-2 font-bold">
                      {t.colMark}
                    </th>
                    <th className="border border-slate-300 px-3 py-2 font-bold">
                      {t.colMissed}
                    </th>
                    <th className="border border-slate-300 px-3 py-2 font-bold">
                      {t.colRec}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {submissions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="border border-slate-300 px-4 py-6 text-center text-xs font-semibold text-slate-500"
                      >
                        {t.emptySubmissions}
                      </td>
                    </tr>
                  ) : (
                    submissions.map((sub, idx) => (
                      <tr key={sub.id} className="even:bg-slate-50/70">
                        <td className="border border-slate-300 px-2.5 py-2 font-bold">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-bold text-slate-900">
                          <div>{sub.studentName}</div>
                          {sub.autoClosed && (
                            <span className="mt-0.5 inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                              {t.autoClosedBadge}
                              {sub.closeReason ? `: ${sub.closeReason}` : ""}
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2">
                          {sub.maxScore}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 font-extrabold text-teal-900">
                          {sub.score}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 font-bold">
                          {sub.percent}%
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-extrabold">
                          {getQuarterGrade(sub.percent, lang).label}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">
                          {sub.missedQuestions}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">
                          {sub.recommendation}
                        </td>
                      </tr>
                    ))
                  )}

                  <tr className="bg-teal-50/80 font-bold text-slate-900">
                    <td
                      colSpan={2}
                      className="border border-slate-300 px-3 py-2"
                    >
                      {t.avgRow}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2">
                      {stats.maxScore}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-teal-900">
                      {stats.avgScore}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2">
                      {stats.avgPercent}%
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      {getQuarterGrade(stats.avgPercent, lang).label}
                    </td>
                    <td
                      colSpan={2}
                      className="border border-slate-300 px-3 py-2"
                    >
                      {t.qualityLabel}: {stats.qualityRate}% • {t.passLabel}:{" "}
                      {stats.passRate}% («5»: {stats.count5}, «4»: {stats.count4},
                      «3»: {stats.count3}, «2»: {stats.count2})
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuarterTestPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm font-bold text-slate-900">
          {UI_TEXT.ky.loading}
        </div>
      }
    >
      <QuarterTestContent />
    </Suspense>
  );
}
