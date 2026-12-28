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
const STUDENT_DEVICE_ID_KEY = "diag_test_browser_device_id";

interface DiagnosticQuestionItem {
  id: string;
  sectionTitle: string;
  questionNumber: number;
  questionText: string;
  options: string[];
  correctIndex: number;
}

interface DiagnosticSessionRecord {
  id: string;
  teacherId?: string;
  classGrade: string;
  subject: string;
  subjectLabel: string;
  questionCount: number;
  durationMinutes: number;
  lang: "ky" | "ru";
  questions: DiagnosticQuestionItem[];
  createdAt: string;
  expiresAt: string;
}

interface DiagnosticSubmissionRow {
  id: string;
  sessionId: string;
  accountKey: string;
  studentName: string;
  score: number;
  maxScore: number;
  percent: number;
  levelLabel: string;
  missedSections: string;
  recommendation: string;
  autoClosed: boolean;
  closeReason?: string | null;
  submittedAt: string;
  expiresAt: string;
}

interface SavedQuestionArchiveRecord {
  sessionId: string;
  classGrade: string;
  subject: string;
  subjectLabel: string;
  lang: "ky" | "ru";
  questions: DiagnosticQuestionItem[];
  savedAt: string;
  expiresAt: string;
}

export interface WrongQuestionDetail {
  questionNumber: number;
  sectionTitle: string;
  questionText: string;
  chosenOption?: string | null;
  correctOption?: string;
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
    loading: "Диагностикалык панель жүктөлүүдө...",
    back: "← Артка",
    timeLeft: "12 сааттык мөөнөт",
    expired: "Мөөнөтү бүткөн (өчүрүлдү)",
    refresh: "↻ Жыйынтыкты жаңылоо",
    saveImg: "🖼 Сүрөт (PNG) сактоо",
    savingImg: "Сакталууда...",
    setupTitle: "1. Диагностикалык тестти баптоо жана баштоо",
    qCountLabel: "Суроолордун саны (10–60)",
    durationLabel: "Убакыты (мүнөт)",
    langLabel: "Тесттин тили",
    enrolledLabel: "Класстагы окуучу саны",
    kyBtn: "Кыргызча",
    ruBtn: "Орусча",
    createBtn: "🔗 Тест баштоо жана шилтеме түзүү",
    creatingBtn: "Түзүлүүдө...",
    takeHereBtn: "📱 Ушул баракчадан тест тапшыруу",
    hideTestBtn: "Тестти жашыруу",
    studentNameLabel: "Окуучунун аты-жөнү",
    studentNamePlaceholder: "Мисалы: Алина Каримова",
    startStudentTestBtn: "Тестти баштоо",
    enterNameFirst: "Тестти баштоо үчүн окуучунун аты-жөнүн жазыңыз.",
    answeredLabel: "Белгиленди",
    submitTestBtn: "Тестти аяктоо жана жыйынтыкты сактоо",
    submittingTestBtn: "Жыйынтык сакталууда...",
    testSubmittedMsg:
      "Тест аяктады! Жыйынтык жана жекече кеңеш таблицага кошулду.",
    copyBtn: "Көчүрүү",
    linkCopied: "Шилтеме көчүрүлдү! Окуучуларга жөнөтсөңүз болот.",
    sessionCreated:
      "Жаңы диагностикалык тест даярдалды! Шилтемени группага жөнөтсөңүз, окуучулар телефондон кирип тапшыра алат.",
    fewQuestions:
      "Базада бул класс/предмет боюнча уникалдуу суроо аз экен: тестке {n} суроо кирди.",
    imgSavedDelete:
      "Таблица PNG катары сакталды. Жыйынтыктар жана сакталган тест суроолору 15 мүнөттөн кийин автоматтык түрдө өчөт.",
    deleteFailed:
      "Таблица сакталды, бирок базадан автоөчүрүү иштеген жок (Supabase SQL аткарылганын текшериңиз).",
    saveFailed:
      "Шилтеме түзүлдү. Базага (Supabase) жазуу үчүн SQL таблицаларын жана .env.local ачкычтарын текшериңиз.",
    tableTitle: "Диагностикалык тесттин бирдиктүү аналитикалык таблицасы",
    subjectClass: "Предмет / Класс",
    testTypeLabel: "Тесттин түрү",
    testTypePrefix: "Диагностикалык тест",
    questionsUnit: "суроо",
    pointsUnit: "упай",
    minutesUnit: "мүн.",
    dateLabel: "Өткөрүлгөн күнү",
    grpStudents: "ОКУУЧУЛАРДЫН ТИЗМЕСИ",
    grpResults: "ЖАЛПЫ НАТЫЙЖА ЖАНА ДЕҢГЭЭЛИ",
    grpAnalysis: "КАТАЛАРДЫН АНАЛИЗИ ЖАНА ЖЕКЕЧЕ КЕҢЕШТЕР",
    colNo: "№",
    colName: "Окуучунун аты-жөнү",
    colMax: "Жалпы упай (макс.)",
    colScore: "Алган упайы",
    colPercent: "Пайызы (%)",
    colLevel: "Билим деңгээли",
    colMissed: "Ката кетирген бөлүмү жана суроолору (№)",
    colRec: "Жекече кеңештер жана сунуштар",
    emptySubmissions:
      "Азырынча бул сессия боюнча тест тапшырган окуучулар жок. Шилтемени окуучуларга жөнөтүңүз же тестти баштаңыз.",
    autoClosedBadge: "Чыгып кеткенде жабылды",
    avgRow: "КЛАССТЫН ОРТОЧО КӨРСӨТКҮЧҮ",
    noTopMissed: "Ката бөлүмдөр белгиленген эмес.",
    mostCommonPrefix: "Эң көп ката",
    errorFreqSuffix: "ката",
    avgAdvice: "Көйгөйлүү темалар боюнча 15 мүн. кайталоо уюштуруу.",
    missedRow: "КАТА КЕТИРИЛГЕН БӨЛҮМДӨР",
    attended: "Катышты",
    studentsWord: "окуучу",
    highestShort: "Эң жогорку",
    lowestShort: "Эң төмөнкү",
    ptsShort: "уп.",
    sectionAnalysisFallback: "Бөлүмдөр боюнча анализ",
    missedAdvice:
      "Төмөнкү упай алган окуучулар менен кошумча кайталоо жана жекече тапшырмаларды аткаруу.",
    qualityRow: "КЛАССТЫН БИЛИМ САПАТЫ",
    classAvgLabel: "Класстын орточо пайызы",
    qualityLabel: "Билим сапаты",
    passLabel: "Жетишүү",
    mainTopicsRepeat: "Негизги темалар боюнча кайталоо",
    levelsBreakdownPrefix: "Деңгээлдер",
    footnote:
      "Эскертүү: Билим сапаты «5» жана «4» алган окуучулардын катышкан окуучуларга болгон пайыздык катышы менен эсептелет. Сессия, жыйынтыктар жана сакталган тест суроолору түзүлгөндөн 12 саат өткөндө автоматтык өчөт.",
    givenTestsTitle:
      "Берилген диагностикалык тесттер (өзүнчө сактагыч — кийин балдардын үстүнөн иштөө үчүн)",
    givenTestsSubtitle:
      "Жыйынтык чыккандан кийин балдарга берилген суроолор өзүнчө сакталып көрсөтүлөт. Таблица өчкөндө бул блок да чогуу өчөт.",
    showGivenTestsBtn: "Берилген тесттерди көрсөтүү",
    hideGivenTestsBtn: "Берилген тесттерди жашыруу",
    testPngSavedMsg: "Берилген тест суроолору сүрөт (PNG) катары сакталды.",
    workWithStudentLabel: "Окуучунун үстүнөн иштөө (машыгуу/кайталоо)",
    allStudentsOption: "Жалпы класс / бардык суроолор",
    wrongOnlyFilter: "Ката кеткен суроолор гана",
    allQuestionsFilter: "Бардык суроолор",
    correctAnswerLabel: "Туура жооп",
    noGivenTestsYet:
      "Жыйынтык чыга элек же тест суроолору азырынча түзүлө элек.",
    savedSeparateBadge: "Өзүнчө сакталды (таблица өчкөндө чогуу өчөт)",
    openPracticeBtn: "Бул суроолор менен машыгууну ачуу",
    closePracticeBtn: "Машыгууну жабуу",
    practiceNote:
      "Тандалган окуучунун/суроолордун үстүнөн кайталоо жана бышыктоо режими.",
  },
  ru: {
    loading: "Загрузка диагностической панели...",
    back: "← Назад",
    timeLeft: "Срок 12 часов",
    expired: "Срок истёк (удалено)",
    refresh: "↻ Обновить результаты",
    saveImg: "🖼 Сохранить фото (PNG)",
    savingImg: "Сохранение...",
    setupTitle: "1. Настройка диагностического теста и запуск",
    qCountLabel: "Количество вопросов (10–60)",
    durationLabel: "Время (минуты)",
    langLabel: "Язык теста",
    enrolledLabel: "Всего учеников в классе",
    kyBtn: "Кыргызский",
    ruBtn: "Русский",
    createBtn: "🔗 Начать тест и создать ссылку",
    creatingBtn: "Создание...",
    takeHereBtn: "📱 Пройти тест прямо на этой странице",
    hideTestBtn: "Скрыть тест",
    studentNameLabel: "Имя и фамилия ученика",
    studentNamePlaceholder: "Например: Алина Каримова",
    startStudentTestBtn: "Начать тест",
    enterNameFirst: "Введите имя и фамилию ученика, чтобы начать тест.",
    answeredLabel: "Отвечено",
    submitTestBtn: "Завершить тест и сохранить результат",
    submittingTestBtn: "Сохранение результата...",
    testSubmittedMsg:
      "Тест завершён! Результат и индивидуальная рекомендация добавлены в таблицу.",
    copyBtn: "Копировать",
    linkCopied: "Ссылка скопирована! Можете отправить её ученикам.",
    sessionCreated:
      "Новый диагностический тест создан! Отправьте ссылку в группу, чтобы ученики могли пройти тест с телефона.",
    fewQuestions:
      "В базе мало уникальных вопросов по этому классу/предмету: в тест вошло {n}.",
    imgSavedDelete:
      "Таблица сохранена как PNG. Результаты и сохранённые вопросы теста автоматически удалятся через 15 минут.",
    deleteFailed:
      "Таблица сохранена, но автоудаление из базы не сработало (проверьте выполнение SQL в Supabase).",
    saveFailed:
      "Ссылка создана. Для сохранения в базе (Supabase) проверьте таблицы SQL и ключи в .env.local.",
    tableTitle: "Единая аналитическая таблица диагностического теста",
    subjectClass: "Предмет / Класс",
    testTypeLabel: "Вид теста",
    testTypePrefix: "Диагностический тест",
    questionsUnit: "вопросов",
    pointsUnit: "баллов",
    minutesUnit: "мин.",
    dateLabel: "Дата проведения",
    grpStudents: "СПИСОК УЧЕНИКОВ",
    grpResults: "ОБЩИЙ РЕЗУЛЬТАТ И УРОВЕНЬ",
    grpAnalysis: "АНАЛИЗ ОШИБОК И ИНДИВИДУАЛЬНЫЕ РЕКОМЕНДАЦИИ",
    colNo: "№",
    colName: "ФИО ученика",
    colMax: "Макс. балл",
    colScore: "Набранный балл",
    colPercent: "Процент (%)",
    colLevel: "Уровень знаний",
    colMissed: "Разделы и номера вопросов с ошибками (№)",
    colRec: "Индивидуальные советы и рекомендации",
    emptySubmissions:
      "Пока никто из учеников не прошёл тест по этой сессии. Отправьте ссылку ученикам или запустите тест.",
    autoClosedBadge: "Закрыто при выходе",
    avgRow: "СРЕДНИЙ ПОКАЗАТЕЛЬ ПО КЛАССУ",
    noTopMissed: "Разделы с ошибками не отмечены.",
    mostCommonPrefix: "Больше всего ошибок",
    errorFreqSuffix: "ошибок",
    avgAdvice: "Провести 15-минутное повторение по проблемным темам.",
    missedRow: "РАЗДЕЛЫ С ОШИБКАМИ",
    attended: "Участвовало",
    studentsWord: "учеников",
    highestShort: "Максимум",
    lowestShort: "Минимум",
    ptsShort: "б.",
    sectionAnalysisFallback: "Анализ по разделам",
    missedAdvice:
      "Дополнительное повторение и индивидуальные задания с учениками, получившими низкие баллы.",
    qualityRow: "КАЧЕСТВО ЗНАНИЙ КЛАССА",
    classAvgLabel: "Средний балл класса",
    qualityLabel: "Качество знаний",
    passLabel: "Успеваемость",
    mainTopicsRepeat: "Повторение основных тем",
    levelsBreakdownPrefix: "Уровни",
    footnote:
      "Примечание: Качество знаний рассчитывается как процент учеников, получивших «5» и «4», от числа участвовавших. Сессия, результаты и сохранённые вопросы теста автоматически удаляются через 12 часов после создания.",
    givenTestsTitle:
      "Выданные диагностические тесты (отдельное хранилище — для последующей работы с учениками)",
    givenTestsSubtitle:
      "После появления результатов вопросы, выданные ученикам, сохраняются отдельно и отображаются здесь. При удалении таблицы этот блок удаляется вместе с ней.",
    showGivenTestsBtn: "Показать выданные тесты",
    hideGivenTestsBtn: "Скрыть выданные тесты",
    testPngSavedMsg: "Выданные вопросы теста сохранены как фото (PNG).",
    workWithStudentLabel: "Работа с учеником (повторение/отработка)",
    allStudentsOption: "Весь класс / все вопросы",
    wrongOnlyFilter: "Только вопросы с ошибками",
    allQuestionsFilter: "Все вопросы",
    correctAnswerLabel: "Правильный ответ",
    noGivenTestsYet:
      "Результаты ещё не получены или вопросы теста пока не сформированы.",
    savedSeparateBadge: "Сохранено отдельно (удаляется вместе с таблицей)",
    openPracticeBtn: "Открыть отработку по этим вопросам",
    closePracticeBtn: "Закрыть отработку",
    practiceNote:
      "Режим повторения и закрепления по выбранному ученику/вопросам.",
  },
} as const;

function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server-device";
  try {
    const existing = window.localStorage.getItem(STUDENT_DEVICE_ID_KEY);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const generated = `dev_${generateUuid()}`;
    window.localStorage.setItem(STUDENT_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return "fallback-device";
  }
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
    const key = "bilim_diag_teacher_account_key";
    const existing = window.localStorage.getItem(key);
    if (existing && existing.trim()) return existing.trim();
    const created = `anon_teacher_${generateUuid()}`;
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return "fallback-teacher";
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

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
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

function prepareQuestionsForStudent(
  sourceQuestions: DiagnosticQuestionItem[],
  seedString: string
): DiagnosticQuestionItem[] {
  const ordered = shuffleWithSeed(sourceQuestions, `${seedString}__q_order`);
  return ordered.map((q, idx) => {
    const opts = Array.isArray(q.options) ? q.options : [];
    const indexed = opts.map((text, origIdx) => ({
      text,
      isCorrect: origIdx === q.correctIndex,
    }));
    const shuffledOpts = shuffleWithSeed(indexed, `${seedString}__opt__${q.id}`);
    const nextCorrect = shuffledOpts.findIndex((item) => item.isCorrect);
    return {
      ...q,
      questionNumber: idx + 1,
      options: shuffledOpts.map((item) => item.text),
      correctIndex: nextCorrect >= 0 ? nextCorrect : 0,
    };
  });
}

export function normalizeGradeKey(
  rawGrade: string,
  lang: "ky" | "ru" = "ky"
): string {
  void lang;
  const decoded = safeDecode(rawGrade).trim();
  const suffix = "класс";
  if (!decoded) return `8-${suffix}`;

  const compact = decoded.replace(/\s+/g, "").toLowerCase();
  if (
    compact === "7-класс(11)" ||
    compact === "7(11)" ||
    compact.includes("7-класс(11)")
  ) {
    return `7-${suffix}(11)`;
  }
  if (
    compact === "7-класс(12)" ||
    compact === "7(12)" ||
    compact.includes("7-класс(12)")
  ) {
    return `7-${suffix}(12)`;
  }

  const cleaned = decoded.replace(/-класс$/i, "").trim();
  return `${cleaned}-${suffix}`;
}


export function normalizeSubjectKey(
  rawSubject: string,
  lang: "ky" | "ru" = "ky"
): {
  slug: string;
  label: string;
} {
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

export function getKnowledgeLevel(
  percent: number,
  lang: "ky" | "ru" = "ky"
): {
  label: string;
  gradeMark: "5" | "4" | "3" | "2";
  tier: "high" | "mid" | "low" | "poor";
} {
  if (lang === "ru") {
    if (percent >= 85)
      return { label: "Высокий («5»)", gradeMark: "5", tier: "high" };
    if (percent >= 65)
      return { label: "Средний («4»)", gradeMark: "4", tier: "mid" };
    if (percent >= 45)
      return { label: "Удовлетв. («3»)", gradeMark: "3", tier: "low" };
    return { label: "Низкий («2»)", gradeMark: "2", tier: "poor" };
  }
  if (percent >= 85)
    return { label: "Жогорку («5»)", gradeMark: "5", tier: "high" };
  if (percent >= 65)
    return { label: "Орто («4»)", gradeMark: "4", tier: "mid" };
  if (percent >= 45)
    return { label: "Жетиштүү («3»)", gradeMark: "3", tier: "low" };
  return { label: "Төмөн («2»)", gradeMark: "2", tier: "poor" };
}

function questionTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function isSimilarQuestion(a: Set<string>, b: Set<string>): boolean {
  if (a.size === 0 || b.size === 0) return false;
  let inter = 0;
  a.forEach((w) => {
    if (b.has(w)) inter++;
  });
  return inter / (a.size + b.size - inter) >= 0.85;
}

function buildUniqueQuestions(
  gradeLabel: string,
  subjectLabel: string,
  count: number,
  lang: "ky" | "ru",
  existingRows: any[] = []
): DiagnosticQuestionItem[] {
  const sectionsKy = [
    "1-бөлүм: Негизги түшүнүктөр",
    "2-бөлүм: Темалык талдоо",
    "3-бөлүм: Практикалык колдонуу",
    "4-бөлүм: Жалпылоо жана талдоо",
    "5-бөлүм: Тереңдетилген маселелер",
  ];
  const sectionsRu = [
    "Раздел 1: Основные понятия",
    "Раздел 2: Тематический анализ",
    "Раздел 3: Практическое применение",
    "Раздел 4: Обобщение и схемы",
    "Раздел 5: Углублённые задания",
  ];

  const seenTexts = new Set<string>();
  const uniquePool: DiagnosticQuestionItem[] = [];
  const keptTokens: Set<string>[] = [];

  for (const q of shuffleArray(existingRows)) {
    const qText = String(q.question_text || q.questionText || "").trim();
    const normKey = qText.toLowerCase();
    if (!qText || seenTexts.has(normKey)) continue;
    const tokens = questionTokens(qText);
    if (keptTokens.some((k) => isSimilarQuestion(k, tokens))) continue;
    keptTokens.push(tokens);
    seenTexts.add(normKey);

    const rawOpts: string[] = Array.isArray(q.options) ? q.options : [];
    const correctIdx = Number(q.correct_index ?? q.correctIndex ?? 0);
    const correctAnswer = rawOpts[correctIdx] ?? rawOpts[0] ?? "";
    const shuffledOpts = shuffleArray(rawOpts);
    const newCorrectIdx = Math.max(0, shuffledOpts.indexOf(correctAnswer));

    uniquePool.push({
      id: String(q.id || `db-q-${uniquePool.length + 1}`),
      sectionTitle:
        String(q.section_title || q.sectionTitle || "").trim() ||
        (lang === "ru"
          ? sectionsRu[uniquePool.length % sectionsRu.length]
          : sectionsKy[uniquePool.length % sectionsKy.length]),
      questionNumber: 0,
      questionText: qText,
      options: shuffledOpts,
      correctIndex: newCorrectIdx,
    });
  }

  const hasDbPool = uniquePool.length > 0;
  let synthIdx = 1;
  while (!hasDbPool && uniquePool.length < count && synthIdx <= count * 4) {
    const sec =
      lang === "ru"
        ? sectionsRu[(synthIdx - 1) % sectionsRu.length]
        : sectionsKy[(synthIdx - 1) % sectionsKy.length];

    const questionText =
      lang === "ru"
        ? `[${gradeLabel}, ${subjectLabel}] Задание №${synthIdx} (${sec}): укажите верный ответ.`
        : `[${gradeLabel}, ${subjectLabel}] ${synthIdx}-суроо (${sec}): туура жоопту белгилеңиз.`;

    const normKey = questionText.toLowerCase();
    if (!seenTexts.has(normKey)) {
      seenTexts.add(normKey);
      const baseOptions =
        lang === "ru"
          ? [
              `Верное утверждение по теме №${synthIdx}`,
              `Частично неверный вариант №${synthIdx}`,
              `Ошибочное обобщение №${synthIdx}`,
              `Несоответствующий признак №${synthIdx}`,
            ]
          : [
              `${synthIdx}-тема боюнча туура жооп`,
              `${synthIdx}-кошумча окшош вариант`,
              `${synthIdx}-туура эмес жыйынтык`,
              `${synthIdx}-башка темага тиешелүү вариант`,
            ];

      const shuffledOpts = shuffleArray(baseOptions);
      const correctIndex = shuffledOpts.indexOf(baseOptions[0]);

      uniquePool.push({
        id: `q-uniq-${synthIdx}-${Math.random().toString(36).slice(2, 6)}`,
        sectionTitle: sec,
        questionNumber: 0,
        questionText,
        options: shuffledOpts,
        correctIndex: Math.max(0, correctIndex),
      });
    }
    synthIdx++;
  }

  return uniquePool.slice(0, count).map((item, idx) => ({
    ...item,
    questionNumber: idx + 1,
  }));
}

function formatRemainingTime(expiresAtIso: string, lang: "ky" | "ru"): string {
  const diff = new Date(expiresAtIso).getTime() - Date.now();
  if (diff <= 0) return UI_TEXT[lang].expired;
  const totalMins = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return lang === "ru"
    ? `${hrs} ч. ${mins} мин.`
    : `${hrs} саат ${mins} мүн.`;
}

function formatDotDate(dateObj: Date): string {
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = String(dateObj.getFullYear());
  return `${day}.${month}.${year}`;
}

function hasKyrgyzLetters(text: string): boolean {
  return /[өүңӨҮҢ]/.test(text);
}

export function buildPersonalizedAdvice(
  studentName: string,
  percent: number,
  missedSummary: string,
  lang: "ky" | "ru",
  studentIndex: number,
  autoClosed = false,
  closeReason?: string | null,
  wrongItems: WrongQuestionDetail[] = []
): string {
  const seed =
    Math.abs(
      (studentName || "")
        .split("")
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) +
        studentIndex * 23 +
        Math.round(percent) * 11 +
        wrongItems.length * 5
    ) || 1;

  const isClean =
    wrongItems.length === 0 &&
    (!missedSummary ||
      missedSummary.toLowerCase().includes("ката табылган жок") ||
      missedSummary.toLowerCase().includes("ошибок нет") ||
      missedSummary.toLowerCase().includes("бардык суроолор туура"));

  if (isClean) {
    if (lang === "ru") {
      const highTipsRu = [
        `${studentName}: отличный результат (${percent}%)! Ошибок нет — попробуйте задания повышенной сложности и олимпиадные задачи.`,
        `${studentName}: тема усвоена уверенно (${percent}%) — закрепите успех разбором нестандартных практических случаев.`,
        `${studentName}: высокий уровень подготовки (${percent}%) — составьте краткую схему по ключевым правилам и проверьте скорость решения.`,
      ];
      return highTipsRu[seed % highTipsRu.length];
    }
    const highTipsKy = [
      `${studentName}: эң сонун жыйынтык (${percent}%)! Ката табылган жок — татаалдыгы жогору маселелерди жана олимпиадалык тапшырмаларды иштеп көрүңүз.`,
      `${studentName}: тема жакшы өздөштүрүлдү (${percent}%) — практикалык мисалдарды тереңдетип талдап, кошумча тапшырма аткарыңыз.`,
      `${studentName}: жогорку көрсөткүч (${percent}%) — негизги эрежелерден кыскача схема түзүп, ылдамдыкка машыгыңыз.`,
    ];
    return highTipsKy[seed % highTipsKy.length];
  }

  const prefix = autoClosed
    ? lang === "ru"
      ? `Тест завершён досрочно (${closeReason || "выход с экрана"}). `
      : `Тест мөөнөтүнөн мурда аяктады (${closeReason || "экрандан чыгуу"}). `
    : "";

  if (wrongItems.length > 0) {
    const itemAdvices = wrongItems.slice(0, 4).map((item, idx) => {
      const shortQ =
        item.questionText.length > 75
          ? `${item.questionText.slice(0, 72).trim()}...`
          : item.questionText;

      if (lang === "ru") {
        if (!item.chosenOption) {
          const unansweredRu = [
            `В вопросе №${item.questionNumber} («${shortQ}») ответ не был выбран — разберите тему «${item.sectionTitle}» и выполните задание на закрепление.`,
            `Вопрос №${item.questionNumber} (${item.sectionTitle}) остался без ответа: повторите правило по «${shortQ}» и решите похожий пример.`,
          ];
          return unansweredRu[(seed + idx) % unansweredRu.length];
        }
        const wrongRu = [
          `По вопросу №${item.questionNumber} («${shortQ}») вы выбрали «${item.chosenOption}», но верный ориентир — «${item.correctOption || "основное правило темы"}». Повторите раздел «${item.sectionTitle}».`,
          `В №${item.questionNumber} («${shortQ}») ошибка связана с выбором «${item.chosenOption}» вместо «${item.correctOption || "точного ответа"}». Сравните эти понятия в теме «${item.sectionTitle}».`,
          `Для исправления ошибки в №${item.questionNumber} (${item.sectionTitle}) разберите, почему «${item.chosenOption}» не подходит к вопросу «${shortQ}», и закрепите на 2–3 примерах.`,
        ];
        return wrongRu[(seed + idx) % wrongRu.length];
      }

      if (!item.chosenOption) {
        const unansweredKy = [
          `${item.questionNumber}-суроого («${shortQ}») жооп белгиленбей калган — «${item.sectionTitle}» бөлүмүн карап, ушул темага көнүгүү иштеңиз.`,
          `${item.questionNumber}-суроо (${item.sectionTitle}) жоопсуз калды: «${shortQ}» боюнча эрежени кайталап, окшош суроого жооп берип көрүңүз.`,
        ];
        return unansweredKy[(seed + idx) % unansweredKy.length];
      }

      const wrongKy = [
        `${item.questionNumber}-суроодо («${shortQ}») «${item.chosenOption}» вариантын тандапсыз, бирок туура багыт — «${item.correctOption || "теманын негизги эрежеси"}». «${item.sectionTitle}» бөлүмүн кайталаңыз.`,
        `${item.questionNumber}-суроонун («${shortQ}») катасы «${item.chosenOption}» менен «${item.correctOption || "туура жооптун"}» айырмасын тактабагандан болгон. «${item.sectionTitle}» темасынан мисалдарды салыштырыңыз.`,
        `${item.questionNumber}-суроону (${item.sectionTitle}) тууралоо үчүн «${shortQ}» суроосуна «${item.chosenOption}» эмне үчүн туура келбесин дептерге жазып, 2–3 мисал чыгарыңыз.`,
      ];
      return wrongKy[(seed + idx) % wrongKy.length];
    });

    const extraCount = wrongItems.length - Math.min(4, wrongItems.length);
    const extraNote =
      extraCount > 0
        ? lang === "ru"
          ? ` Также проверьте остальные ${extraCount} вопроса с ошибками.`
          : ` Ошондой эле калган ${extraCount} ката кеткен суроону да кайталаңыз.`
        : "";

    const pace =
      lang === "ru"
        ? percent < 45
          ? " Занимайтесь по 15–20 минут в день и проверяйте каждый ответ."
          : " Небольшая тренировка по этим вопросам быстро повысит балл."
        : percent < 45
        ? " Күн сайын 15–20 мүнөт бөлүп, ар бир суроону шашпай талдап чыгыңыз."
        : " Ушул суроолорду бир жолу кайталасаңыз, жыйынтыгыңыз кыйла жакшырат.";

    return `${prefix}${itemAdvices.join(" ")}${extraNote}${pace}`;
  }

  const segments = missedSummary
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  const sectionTips = segments.map((seg, idx) => {
    const match = seg.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    const secName = match ? match[1].trim() : seg;
    const numsRaw = match ? match[2].trim() : "";
    const qLabel = numsRaw || seg;

    if (lang === "ru") {
      const variants = [
        `По ${qLabel} в теме «${secName}» разберите правило заново и выполните 3 тренировочных задания.`,
        `В разделе «${secName}» (${qLabel}) выпишите ключевые определения и проверьте причину ошибки.`,
        `Для устранения пробелов по ${qLabel} («${secName}») составьте краткую таблицу и решите похожие примеры.`,
        `Уделите внимание ${qLabel} («${secName}»): перечитайте параграф и сравните похожие понятия.`,
      ];
      return variants[(seed + idx) % variants.length];
    }

    const kyVariants = [
      `${qLabel} («${secName}») боюнча эрежени кайра карап, ушул типтеги 3 көнүгүүнү өз алдынча чыгарыңыз.`,
      `«${secName}» бөлүмүндөгү ${qLabel} суроолоруна негизги түшүнүктөрдү дептерге жазып, катанын себебин аныктаңыз.`,
      `${qLabel} («${secName}») темасындагы боштукту жоюу үчүн салыштырма схема түзүп, окшош мисалдарды иштеңиз.`,
      `${qLabel} («${secName}») боюнча теорияны кайталап, окшош терминдердин айырмасын мисал менен бекемдеңиз.`,
    ];
    return kyVariants[(seed + idx) % kyVariants.length];
  });

  const paceNote =
    lang === "ru"
      ? percent < 45
        ? "Рекомендуется заниматься по 15–20 минут ежедневно с проверкой каждого шага."
        : percent < 65
        ? "Сфокусируйтесь сначала на самом слабом разделе, затем перейдите к остальным."
        : "Небольшая доработка слабых мест позволит поднять результат до высокого уровня."
      : percent < 45
      ? "Күн сайын 15–20 мүнөт бөлүп, ар бир суроонун жообун текшерип машыгуу сунушталат."
      : percent < 65
      ? "Алгач эң көп ката кеткен бөлүмдү бышыктап, андан кийин калганына өтүңүз."
      : "Бир нече бөлүмдү тактасаңыз, жыйынтыгыңызды жогорку деңгээлге чыгара аласыз.";

  return `${prefix}${sectionTips.join(" ")} ${paceNote}`;
}

function localizeSubmissionForDisplay(
  sub: DiagnosticSubmissionRow,
  lang: "ky" | "ru",
  studentIndex: number
): {
  levelLabel: string;
  missedSections: string;
  recommendation: string;
} {
  const lvl = getKnowledgeLevel(sub.percent, lang);
  const rawMissed = String(sub.missedSections || "").trim();

  const isNoMistakeMarker =
    !rawMissed ||
    rawMissed.toLowerCase().includes("ката табылган жок") ||
    rawMissed.toLowerCase().includes("ошибок нет") ||
    rawMissed.toLowerCase().includes("бардык суроолор туура");

  const localizedMissed = isNoMistakeMarker
    ? lang === "ru"
      ? "Ошибок нет"
      : "Ката табылган жок"
    : lang === "ru" && hasKyrgyzLetters(rawMissed)
    ? rawMissed
        .replace(/бөлүм/gi, "раздел")
        .replace(/суроолор/gi, "вопросы")
        .replace(/жоопсуз/gi, "без ответа")
    : rawMissed;

  const savedRec = String(sub.recommendation || "").trim();
  const matchesTargetLang =
    lang === "ru" ? !hasKyrgyzLetters(savedRec) : true;

  const recommendation =
    savedRec &&
    matchesTargetLang &&
    !savedRec.includes("Туура белгиленген суроолор")
      ? savedRec
      : buildPersonalizedAdvice(
          sub.studentName,
          sub.percent,
          localizedMissed,
          lang,
          studentIndex,
          sub.autoClosed,
          sub.closeReason
        );

  return {
    levelLabel: lvl.label,
    missedSections: localizedMissed,
    recommendation,
  };
}

function extractMissedQuestionNumbers(missedSections: string): Set<number> {
  const nums = new Set<number>();
  if (!missedSections) return nums;
  const matches = missedSections.match(/№\s*(\d+)/g) || [];
  for (const m of matches) {
    const n = Number(m.replace(/[^\d]/g, ""));
    if (n > 0) nums.add(n);
  }
  return nums;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = String(text ?? "").trim();
  if (!clean) return [""];
  const paragraphs = clean.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  return lines.length > 0 ? lines : [""];
}

function TeacherDiagnosticContent() {
  const params = useParams<{
    grade?: string | string[];
    subject?: string | string[];
  }>();
  const router = useRouter();
  const tableExportRef = useRef<HTMLDivElement | null>(null);
  const langSyncedForRef = useRef<string | null>(null);
  const saveFailedRef = useRef(false);

  const rawGrade = Array.isArray(params?.grade)
    ? String(params.grade[0] ?? "8")
    : String(params?.grade ?? "8");
  const rawSubject = Array.isArray(params?.subject)
    ? String(params.subject[0] ?? "")
    : String(params?.subject ?? "");

  const [mounted, setMounted] = useState(false);
  const [teacherKey, setTeacherKey] = useState<string>("");
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [durationMinutes, setDurationMinutes] = useState<number>(20);
  const [lang, setLang] = useState<"ky" | "ru">("ky");
  const [totalEnrolled, setTotalEnrolled] = useState<number>(30);

  const [showInPageTest, setShowInPageTest] = useState<boolean>(false);
  const [studentName, setStudentName] = useState<string>("");
  const [studentStarted, setStudentStarted] = useState<boolean>(false);
  const [studentQuestions, setStudentQuestions] = useState<
    DiagnosticQuestionItem[]
  >([]);
  const [studentAnswers, setStudentAnswers] = useState<Record<string, number>>(
    {}
  );
  const [submittingStudent, setSubmittingStudent] = useState<boolean>(false);

  const t = UI_TEXT[lang];
  const gradeLabel = useMemo(
    () => normalizeGradeKey(rawGrade, lang),
    [rawGrade, lang]
  );
  const subjectInfo = useMemo(
    () => normalizeSubjectKey(rawSubject, lang),
    [rawSubject, lang]
  );

  const [session, setSession] = useState<DiagnosticSessionRecord | null>(null);
  const [submissions, setSubmissions] = useState<DiagnosticSubmissionRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [exportingImg, setExportingImg] = useState(false);
  const [exportingTestPng, setExportingTestPng] = useState(false);

  // Өзүнчө сакталган тест суроолору (таблица өчкөндө чогуу өчөт)
  const [savedQuestionsArchive, setSavedQuestionsArchive] =
    useState<SavedQuestionArchiveRecord | null>(null);
  const [showGivenTestsPanel, setShowGivenTestsPanel] =
    useState<boolean>(true);
  const [selectedStudentForWork, setSelectedStudentForWork] =
    useState<string>("ALL");
  const [questionFilterMode, setQuestionFilterMode] = useState<
    "ALL" | "WRONG_ONLY"
  >("ALL");
  const [practiceOpen, setPracticeOpen] = useState<boolean>(false);
  const [practiceAnswers, setPracticeAnswers] = useState<
    Record<string, number>
  >({});

  useEffect(() => {
    setMounted(true);
    let active = true;
    resolveTeacherAccountKey().then((k) => {
      if (active) setTeacherKey(k);
    });
    return () => {
      active = false;
    };
  }, []);

  const effectiveTeacherKey = teacherKey || "pending-teacher";

  const localSessionKey = useMemo(
    () =>
      `bilim_diag_session_v2:${effectiveTeacherKey}:${normalizeGradeKey(
        rawGrade,
        "ky"
      )}:${subjectInfo.slug}`,
    [effectiveTeacherKey, rawGrade, subjectInfo.slug]
  );

  const clearSeparateQuestionStorage = useCallback(async (sessionId: string) => {
    const archiveKey = `bilim_diag_questions_archive_v2:${sessionId}`;
    try {
      window.localStorage.removeItem(archiveKey);
    } catch {
      // ignore
    }
    try {
      await supabase
        .from("diagnostic_session_question_sets")
        .delete()
        .eq("session_id", sessionId);
    } catch {
      // ignore if table not created yet
    }
  }, []);

  const persistQuestionsSeparately = useCallback(
    async (
      sess: DiagnosticSessionRecord,
      subsSnapshot: DiagnosticSubmissionRow[]
    ): Promise<SavedQuestionArchiveRecord | null> => {
      if (!sess || !Array.isArray(sess.questions) || sess.questions.length === 0) {
        return null;
      }
      if (new Date(sess.expiresAt).getTime() <= Date.now()) {
        await clearSeparateQuestionStorage(sess.id);
        setSavedQuestionsArchive(null);
        return null;
      }

      const record: SavedQuestionArchiveRecord = {
        sessionId: sess.id,
        classGrade: sess.classGrade,
        subject: sess.subject,
        subjectLabel: sess.subjectLabel,
        lang: sess.lang,
        questions: sess.questions,
        savedAt: new Date().toISOString(),
        expiresAt: sess.expiresAt,
      };

      const archiveKey = `bilim_diag_questions_archive_v2:${sess.id}`;
      try {
        window.localStorage.setItem(archiveKey, JSON.stringify(record));
      } catch {
        // ignore
      }

      try {
        await supabase.from("diagnostic_session_question_sets").upsert(
          {
            session_id: record.sessionId,
            class_grade: record.classGrade,
            subject: record.subject,
            subject_label: record.subjectLabel,
            lang: record.lang,
            questions_data: record.questions,
            submission_count_at_save: subsSnapshot.length,
            saved_at: record.savedAt,
            expires_at: record.expiresAt,
          },
          { onConflict: "session_id" }
        );
      } catch {
        // ignore if table not present yet
      }

      setSavedQuestionsArchive(record);
      return record;
    },
    [clearSeparateQuestionStorage]
  );

  const pruneAndLoad = useCallback(async () => {
    if (!teacherKey) return;
    const nowMs = Date.now();
    const canonicalGrade = normalizeGradeKey(rawGrade, "ky");

    try {
      await supabase.rpc("cleanup_expired_diagnostics");
    } catch {
      // ignore
    }

    let expiredLocalSessionId: string | null = null;
    let activeSession: DiagnosticSessionRecord | null = null;
    try {
      const rawLocal = window.localStorage.getItem(localSessionKey);
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal) as DiagnosticSessionRecord;
        if (
          parsed.teacherId === teacherKey &&
          new Date(parsed.expiresAt).getTime() > nowMs
        ) {
          activeSession = parsed;
        } else {
          expiredLocalSessionId = parsed.id;
          window.localStorage.removeItem(localSessionKey);
        }
      }
    } catch {
      // ignore
    }

    try {
      const { data: sRows } = await supabase
        .from("diagnostic_sessions")
        .select("*")
        .eq("teacher_id", teacherKey)
        .eq("class_grade", canonicalGrade)
        .eq("subject", subjectInfo.slug)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      if (
        sRows &&
        sRows.length > 0 &&
        (!activeSession ||
          new Date(sRows[0].created_at).getTime() >=
            new Date(activeSession.createdAt).getTime())
      ) {
        const row = sRows[0];
        const sessionLang: "ky" | "ru" = row.lang === "ru" ? "ru" : "ky";
        activeSession = {
          id: row.id,
          teacherId: row.teacher_id || teacherKey,
          classGrade: row.class_grade,
          subject: row.subject,
          subjectLabel:
            normalizeSubjectKey(row.subject, sessionLang).label ||
            row.subject_label,
          questionCount: row.question_count,
          durationMinutes: row.duration_minutes,
          lang: sessionLang,
          questions: Array.isArray(row.questions_snapshot)
            ? row.questions_snapshot
            : [],
          createdAt: row.created_at,
          expiresAt: row.expires_at,
        };
        if (langSyncedForRef.current !== row.id) {
          langSyncedForRef.current = row.id;
          setLang(sessionLang);
        }
        window.localStorage.setItem(
          localSessionKey,
          JSON.stringify(activeSession)
        );
        window.localStorage.setItem(
          `bilim_diag_session_lookup:${activeSession.id}`,
          JSON.stringify(activeSession)
        );
      }
    } catch {
      // ignore
    }

    if (!activeSession) {
      if (expiredLocalSessionId) {
        await clearSeparateQuestionStorage(expiredLocalSessionId);
      }
      setSession(null);
      setSubmissions([]);
      setSavedQuestionsArchive(null);
      setPracticeOpen(false);
      return;
    }

    setSession(activeSession);

    const subStorageKey = `bilim_diag_subs_v2:${teacherKey}:${activeSession.id}`;
    let loadedSubs: DiagnosticSubmissionRow[] = [];

    try {
      const rawSubs = window.localStorage.getItem(subStorageKey);
      if (rawSubs) {
        const arr = JSON.parse(rawSubs) as DiagnosticSubmissionRow[];
        loadedSubs = arr.filter(
          (item) => new Date(item.expiresAt).getTime() > nowMs
        );
        window.localStorage.setItem(subStorageKey, JSON.stringify(loadedSubs));
      }
    } catch {
      // ignore
    }

    try {
      const { data: dbSubs } = await supabase
        .from("diagnostic_submissions")
        .select("*")
        .eq("session_id", activeSession.id)
        .gt("expires_at", new Date().toISOString())
        .order("submitted_at", { ascending: true });

      if (dbSubs && dbSubs.length > 0) {
        loadedSubs = dbSubs.map((d) => ({
          id: d.id,
          sessionId: d.session_id,
          accountKey: d.account_key,
          studentName: d.student_name,
          score: d.score,
          maxScore: d.max_score,
          percent: Number(d.percent),
          levelLabel: d.level_label,
          missedSections: d.missed_sections,
          recommendation: d.recommendation,
          autoClosed: Boolean(d.auto_closed),
          closeReason: d.close_reason,
          submittedAt: d.submitted_at,
          expiresAt: d.expires_at,
        }));
        window.localStorage.setItem(subStorageKey, JSON.stringify(loadedSubs));
      }
    } catch {
      // ignore
    }

    setSubmissions(loadedSubs);

    const archiveKey = `bilim_diag_questions_archive_v2:${activeSession.id}`;
    let loadedArchive: SavedQuestionArchiveRecord | null = null;
    try {
      const rawArch = window.localStorage.getItem(archiveKey);
      if (rawArch) {
        const parsedArch = JSON.parse(rawArch) as SavedQuestionArchiveRecord;
        if (new Date(parsedArch.expiresAt).getTime() > nowMs) {
          loadedArchive = {
            ...parsedArch,
            expiresAt: activeSession.expiresAt,
          };
        } else {
          await clearSeparateQuestionStorage(activeSession.id);
        }
      }
    } catch {
      // ignore
    }

    if (!loadedArchive && loadedSubs.length > 0 && activeSession.questions.length > 0) {
      loadedArchive = await persistQuestionsSeparately(activeSession, loadedSubs);
    }

    setSavedQuestionsArchive(loadedArchive);
  }, [
    teacherKey,
    rawGrade,
    subjectInfo.slug,
    localSessionKey,
    clearSeparateQuestionStorage,
    persistQuestionsSeparately,
  ]);

  useEffect(() => {
    if (!teacherKey) return;
    pruneAndLoad();
    const interval = setInterval(pruneAndLoad, 8000);
    return () => clearInterval(interval);
  }, [teacherKey, pruneAndLoad]);

  const handleSelectLanguage = (nextLang: "ky" | "ru") => {
    setLang(nextLang);
    setStatusMsg(null);
  };

  const prepareSessionRecord = useCallback(
    async (): Promise<DiagnosticSessionRecord> => {
      const ownerKey = teacherKey || (await resolveTeacherAccountKey());
      if (!teacherKey) setTeacherKey(ownerKey);

      const canonicalGrade = normalizeGradeKey(rawGrade, "ky");
      const localizedSubject = normalizeSubjectKey(rawSubject, lang);
      const localizedGrade = normalizeGradeKey(rawGrade, lang);
      const clampedCount = Math.max(
        10,
        Math.min(60, Number(questionCount) || 20)
      );
      const clampedDuration = Math.max(1, Number(durationMinutes) || 15);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + TWELVE_HOURS_MS);
      const sessionId = generateUuid();

      if (session?.id) {
        await clearSeparateQuestionStorage(session.id);
      }

      saveFailedRef.current = false;
      let dbRows: any[] = [];
      try {
        const { data: dbQuestions } = await supabase
          .from("diagnostic_questions")
          .select("*")
          .eq("class_grade", canonicalGrade)
          .eq("subject", localizedSubject.slug)
          .eq("lang", lang);

        if (Array.isArray(dbQuestions) && dbQuestions.length > 0) {
          dbRows = dbQuestions;
        }
      } catch {
        // fallback below
      }

      const selectedQuestions = buildUniqueQuestions(
        localizedGrade,
        localizedSubject.label,
        clampedCount,
        lang,
        dbRows
      );

      const newSession: DiagnosticSessionRecord = {
        id: sessionId,
        teacherId: ownerKey,
        classGrade: canonicalGrade,
        subject: localizedSubject.slug,
        subjectLabel: localizedSubject.label,
        questionCount: selectedQuestions.length,
        durationMinutes: clampedDuration,
        lang,
        questions: selectedQuestions,
        createdAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      };

      try {
        if (
          !process.env.NEXT_PUBLIC_SUPABASE_URL ||
          !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ) {
          saveFailedRef.current = true;
        } else {
          const { error: sessErr } = await supabase
            .from("diagnostic_sessions")
            .insert({
              id: newSession.id,
              teacher_id: newSession.teacherId,
              class_grade: newSession.classGrade,
              subject: newSession.subject,
              subject_label: newSession.subjectLabel,
              question_count: newSession.questionCount,
              duration_minutes: newSession.durationMinutes,
              lang: newSession.lang,
              questions_snapshot: newSession.questions,
              created_at: newSession.createdAt,
              expires_at: newSession.expiresAt,
            });
          if (sessErr) {
            console.warn("diagnostic_sessions insert:", sessErr.message || sessErr);
          }
          saveFailedRef.current = Boolean(sessErr);
        }
      } catch {
        saveFailedRef.current = true;
      }

      const ownerSessionKey = `bilim_diag_session_v2:${ownerKey}:${canonicalGrade}:${localizedSubject.slug}`;
      try {
        window.localStorage.setItem(ownerSessionKey, JSON.stringify(newSession));
        window.localStorage.setItem(
          `bilim_diag_session_lookup:${newSession.id}`,
          JSON.stringify(newSession)
        );
        window.localStorage.removeItem(
          `bilim_diag_subs_v2:${ownerKey}:${newSession.id}`
        );
      } catch {
        // ignore storage errors
      }

      langSyncedForRef.current = newSession.id;
      setSession(newSession);
      setSubmissions([]);
      setSavedQuestionsArchive(null);
      setSelectedStudentForWork("ALL");
      setQuestionFilterMode("ALL");
      setPracticeOpen(false);
      setPracticeAnswers({});
      setStudentAnswers({});
      setStudentQuestions([]);
      setStudentStarted(false);
      return newSession;
    },
    [
      teacherKey,
      rawGrade,
      rawSubject,
      lang,
      questionCount,
      durationMinutes,
      session?.id,
      clearSeparateQuestionStorage,
    ]
  );

  const handleCreateSession = async () => {
    setCreating(true);
    setStatusMsg(null);
    const created = await prepareSessionRecord();
    setCreating(false);
    const requested = Math.max(10, Math.min(60, Number(questionCount) || 20));
    setStatusMsg(
      created.questionCount < requested
        ? UI_TEXT[lang].fewQuestions.replace(
            "{n}",
            String(created.questionCount)
          )
        : UI_TEXT[lang].sessionCreated
    );
  };

  const handleOpenInPageTest = async () => {
    setStatusMsg(null);
    if (!session || session.lang !== lang || session.questions.length === 0) {
      setCreating(true);
      await prepareSessionRecord();
      setCreating(false);
    }
    setShowInPageTest(true);
    setStudentStarted(false);
    setStudentQuestions([]);
    setStudentAnswers({});
  };

  const handleStartStudentInPage = () => {
    const clean = studentName.trim();
    if (!clean) {
      setStatusMsg(t.enterNameFirst);
      return;
    }
    const baseQs = session?.questions || [];
    const seed = `${session?.id || "local"}__${getOrCreateDeviceId()}__${clean.toLowerCase()}__${Date.now()}`;
    setStatusMsg(null);
    setStudentQuestions(prepareQuestionsForStudent(baseQs, seed));
    setStudentAnswers({});
    setStudentStarted(true);
  };

  const handleSelectStudentAnswer = (questionId: string, optIdx: number) => {
    setStudentAnswers((prev) => ({
      ...prev,
      [questionId]: optIdx,
    }));
  };

  const handleSubmitInPageStudentTest = async () => {
    const cleanName = studentName.trim();
    if (!cleanName) {
      setStatusMsg(t.enterNameFirst);
      return;
    }

    const activeSess = session || (await prepareSessionRecord());
    const ownerKey = activeSess.teacherId || teacherKey || "pending-teacher";
    setSubmittingStudent(true);
    setStatusMsg(null);

    const qs =
      studentQuestions.length > 0
        ? studentQuestions
        : activeSess.questions || [];
    let score = 0;
    const missedBySection = new Map<string, string[]>();
    const wrongDetails: WrongQuestionDetail[] = [];

    qs.forEach((q, idx) => {
      const qNum = idx + 1;
      const chosen = studentAnswers[q.id];
      if (chosen === q.correctIndex) {
        score += 1;
      } else {
        const sec =
          q.sectionTitle ||
          (lang === "ru" ? "Основной раздел" : "Негизги бөлүм");
        const tag =
          chosen === undefined
            ? lang === "ru"
              ? `№${qNum} (без ответа)`
              : `№${qNum} (жоопсуз)`
            : `№${qNum}`;
        const list = missedBySection.get(sec) || [];
        list.push(tag);
        missedBySection.set(sec, list);

        wrongDetails.push({
          questionNumber: qNum,
          sectionTitle: sec,
          questionText: q.questionText,
          chosenOption:
            chosen === undefined ? null : q.options[chosen] ?? null,
          correctOption: q.options[q.correctIndex] ?? "",
        });
      }
    });

    const maxScore = qs.length || activeSess.questionCount;
    const percent =
      maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
    const levelLabel = getKnowledgeLevel(percent, lang).label;
    const missedSummary = Array.from(missedBySection.entries())
      .map(([sec, nums]) => `${sec} (${nums.join(", ")})`)
      .join("; ");
    const missedSections =
      missedSummary || (lang === "ru" ? "Ошибок нет" : "Ката табылган жок");
    const recommendation = buildPersonalizedAdvice(
      cleanName,
      percent,
      missedSummary,
      lang,
      submissions.length,
      false,
      null,
      wrongDetails
    );

    const subUuid = generateUuid();
    const newSub: DiagnosticSubmissionRow = {
      id: subUuid,
      sessionId: activeSess.id,
      accountKey: `${cleanName.toLowerCase().replace(/\s+/g, "_")}_${getOrCreateDeviceId()}`,
      studentName: cleanName,
      score,
      maxScore,
      percent,
      levelLabel,
      missedSections,
      recommendation,
      autoClosed: false,
      closeReason: null,
      submittedAt: new Date().toISOString(),
      expiresAt: activeSess.expiresAt,
    };

    try {
      const { error: insErr } = await supabase
        .from("diagnostic_submissions")
        .insert({
          id: newSub.id,
          session_id: newSub.sessionId,
          account_key: newSub.accountKey,
          student_name: newSub.studentName,
          score: newSub.score,
          max_score: newSub.maxScore,
          percent: newSub.percent,
          level_label: newSub.levelLabel,
          missed_sections: newSub.missedSections,
          recommendation: newSub.recommendation,
          auto_closed: newSub.autoClosed,
          close_reason: newSub.closeReason,
          submitted_at: newSub.submittedAt,
          expires_at: newSub.expiresAt,
        });
      if (insErr) {
        console.warn("diagnostic_submissions insert:", insErr.message || insErr);
      }
    } catch {
      // ignore
    }

    const updatedSubs = [...submissions, newSub];
    setSubmissions(updatedSubs);
    try {
      window.localStorage.setItem(
        `bilim_diag_subs_v2:${ownerKey}:${activeSess.id}`,
        JSON.stringify(updatedSubs)
      );
    } catch {
      // ignore
    }

    await persistQuestionsSeparately(activeSess, updatedSubs);
    setShowGivenTestsPanel(true);

    setSubmittingStudent(false);
    setStudentStarted(false);
    setStudentQuestions([]);
    setStudentAnswers({});
    setStudentName("");
    setShowInPageTest(false);
    setStatusMsg(t.testSubmittedMsg);
  };

  const shareUrl = useMemo(() => {
    if (!session) return "";
    if (typeof window === "undefined") return `/diag/${session.id}`;
    return `${window.location.origin}/diag/${session.id}`;
  }, [session]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMsg(t.linkCopied);
    } catch {
      setStatusMsg(shareUrl);
    }
  };

  const analytics = useMemo(() => {
    const maxScore = session?.questionCount || questionCount;
    const count = submissions.length;

    const avgScore =
      count > 0
        ? Math.round(
            (submissions.reduce((a, b) => a + b.score, 0) / count) * 100
          ) / 100
        : 0;
    const avgPercent =
      count > 0
        ? Math.round(
            (submissions.reduce((a, b) => a + b.percent, 0) / count) * 10
          ) / 10
        : 0;
    const classLevel = getKnowledgeLevel(avgPercent, lang);

    const maxEarned =
      count > 0 ? Math.max(...submissions.map((s) => s.score)) : 0;
    const minEarned =
      count > 0 ? Math.min(...submissions.map((s) => s.score)) : 0;

    const enrolled = Math.max(count, Number(totalEnrolled) || count);
    const attendanceRate =
      enrolled > 0 ? Math.round((count / enrolled) * 1000) / 10 : 100;

    const marks = submissions.map(
      (s) => getKnowledgeLevel(s.percent, lang).gradeMark
    );
    const count5 = marks.filter((m) => m === "5").length;
    const count4 = marks.filter((m) => m === "4").length;
    const count3 = marks.filter((m) => m === "3").length;
    const count2 = marks.filter((m) => m === "2").length;

    const qualityRate =
      count > 0 ? Math.round(((count5 + count4) / count) * 1000) / 10 : 0;
    const passRate =
      count > 0
        ? Math.round(((count5 + count4 + count3) / count) * 1000) / 10
        : 0;

    const pct = (n: number) =>
      count > 0 ? Math.round((n / count) * 1000) / 10 : 0;

    const secMap = new Map<string, number>();
    submissions.forEach((s, idx) => {
      const disp = localizeSubmissionForDisplay(s, session?.lang ?? lang, idx);
      if (
        disp.missedSections.toLowerCase().includes("ката табылган жок") ||
        disp.missedSections.toLowerCase().includes("ошибок нет")
      ) {
        return;
      }
      for (const part of disp.missedSections
        .split(";")
        .map((x) => x.replace(/\(№[^)]*\)/g, "").trim())
        .filter(Boolean)) {
        secMap.set(part, (secMap.get(part) || 0) + 1);
      }
    });

    const topMissed = Array.from(secMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(
        ([sec, n]) =>
          `${sec} (${Math.round((n / Math.max(1, count)) * 100)}% ${
            t.errorFreqSuffix
          })`
      );

    return {
      maxScore,
      count,
      avgScore,
      avgPercent,
      classLevel,
      maxEarned,
      minEarned,
      enrolled,
      attendanceRate,
      count5,
      count4,
      count3,
      count2,
      pct5: pct(count5),
      pct4: pct(count4),
      pct3: pct(count3),
      pct2: pct(count2),
      qualityRate,
      passRate,
      topMissed,
    };
  }, [
    session,
    questionCount,
    submissions,
    totalEnrolled,
    lang,
    t.errorFreqSuffix,
  ]);

  const activeQCount = session?.questionCount || questionCount;
  const activeDuration = session?.durationMinutes || durationMinutes;
  const sessionDateText = useMemo(() => {
    if (!mounted) return "";
    if (session?.createdAt) {
      return formatDotDate(new Date(session.createdAt));
    }
    return formatDotDate(new Date());
  }, [mounted, session?.createdAt]);

  const scheduleDeletion = async (): Promise<boolean> => {
    if (!session) return false;
    const ownerKey = session.teacherId || teacherKey || "pending-teacher";
    const deleteAt = new Date(Date.now() + 15 * 60 * 1000);
    if (new Date(session.expiresAt).getTime() <= deleteAt.getTime()) return true;

    let ok = true;
    try {
      const { error } = await supabase.rpc("schedule_diagnostic_deletion", {
        p_session_id: session.id,
        p_minutes: 15,
      });
      if (error) {
        console.warn(
          "schedule_diagnostic_deletion:",
          error.message || error
        );
        ok = false;
      }
    } catch {
      ok = false;
    }

    const iso = deleteAt.toISOString();
    const updatedSession = { ...session, expiresAt: iso };
    const updatedSubs = submissions.map((s) => ({ ...s, expiresAt: iso }));
    const archiveKey = `bilim_diag_questions_archive_v2:${session.id}`;
    try {
      window.localStorage.setItem(
        localSessionKey,
        JSON.stringify(updatedSession)
      );
      window.localStorage.setItem(
        `bilim_diag_session_lookup:${session.id}`,
        JSON.stringify(updatedSession)
      );
      window.localStorage.setItem(
        `bilim_diag_subs_v2:${ownerKey}:${session.id}`,
        JSON.stringify(updatedSubs)
      );
      if (savedQuestionsArchive) {
        const updatedArch: SavedQuestionArchiveRecord = {
          ...savedQuestionsArchive,
          expiresAt: iso,
        };
        window.localStorage.setItem(archiveKey, JSON.stringify(updatedArch));
        setSavedQuestionsArchive(updatedArch);
      }
      try {
        await supabase
          .from("diagnostic_session_question_sets")
          .update({ expires_at: iso })
          .eq("session_id", session.id);
      } catch {
        // ignore
      }
    } catch {
      // ignore
    }
    setSession(updatedSession);
    setSubmissions(updatedSubs);
    return ok;
  };

  const handleSaveAsImage = async () => {
    setExportingImg(true);
    setStatusMsg(null);

    try {
      const tableWidth = 1920;
      const padX = 36;
      const innerWidth = tableWidth - padX * 2;
      const lineHeight = 20;
      const cellPadY = 10;
      const cellPadX = 10;

      const colWidths = [52, 210, 115, 115, 110, 165, 470, 619];

      type TableRowSpec = {
        cells: {
          colSpan: number;
          text: string;
          bg?: string;
          bold?: boolean;
          color?: string;
        }[];
      };

      const rows: TableRowSpec[] = [];

      if (submissions.length === 0) {
        rows.push({
          cells: [
            {
              colSpan: 8,
              text: t.emptySubmissions,
              bg: "#ffffff",
              bold: true,
              color: "#64748b",
            },
          ],
        });
      } else {
        submissions.forEach((sub, idx) => {
          const disp = localizeSubmissionForDisplay(
            sub,
            session?.lang ?? lang,
            idx
          );
          const rowBg = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
          const nameText = sub.autoClosed
            ? `${sub.studentName} [${t.autoClosedBadge}${
                sub.closeReason ? `: ${sub.closeReason}` : ""
              }]`
            : sub.studentName;

          rows.push({
            cells: [
              {
                colSpan: 1,
                text: String(idx + 1),
                bg: rowBg,
                bold: true,
                color: "#0f172a",
              },
              {
                colSpan: 1,
                text: nameText,
                bg: rowBg,
                bold: true,
                color: "#0f172a",
              },
              {
                colSpan: 1,
                text: String(sub.maxScore),
                bg: rowBg,
                bold: false,
                color: "#1e293b",
              },
              {
                colSpan: 1,
                text: String(sub.score),
                bg: rowBg,
                bold: true,
                color: "#1e3a8a",
              },
              {
                colSpan: 1,
                text: `${sub.percent}%`,
                bg: rowBg,
                bold: true,
                color: "#0f172a",
              },
              {
                colSpan: 1,
                text: disp.levelLabel,
                bg: rowBg,
                bold: true,
                color: "#0f172a",
              },
              {
                colSpan: 1,
                text: disp.missedSections,
                bg: rowBg,
                bold: false,
                color: "#334155",
              },
              {
                colSpan: 1,
                text: disp.recommendation,
                bg: rowBg,
                bold: false,
                color: "#334155",
              },
            ],
          });
        });
      }

      rows.push({
        cells: [
          {
            colSpan: 2,
            text: t.avgRow,
            bg: "#eff6ff",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text: String(analytics.maxScore),
            bg: "#eff6ff",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text: String(analytics.avgScore),
            bg: "#eff6ff",
            bold: true,
            color: "#1e3a8a",
          },
          {
            colSpan: 1,
            text: `${analytics.avgPercent}%`,
            bg: "#eff6ff",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text: analytics.classLevel.label,
            bg: "#eff6ff",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text:
              analytics.topMissed.length > 0
                ? `${t.mostCommonPrefix}: ${analytics.topMissed.join("; ")}`
                : t.noTopMissed,
            bg: "#eff6ff",
            bold: false,
            color: "#1e293b",
          },
          {
            colSpan: 1,
            text: t.avgAdvice,
            bg: "#eff6ff",
            bold: false,
            color: "#1e293b",
          },
        ],
      });

      rows.push({
        cells: [
          {
            colSpan: 2,
            text: t.missedRow,
            bg: "#fffbeb",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 4,
            text: `${t.attended}: ${analytics.count} / ${analytics.enrolled} ${t.studentsWord} (${analytics.attendanceRate}%) • ${t.highestShort}: ${analytics.maxEarned} ${t.ptsShort} • ${t.lowestShort}: ${analytics.minEarned} ${t.ptsShort}`,
            bg: "#fffbeb",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text:
              analytics.topMissed.length > 0
                ? analytics.topMissed.join(", ")
                : t.sectionAnalysisFallback,
            bg: "#fffbeb",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text: t.missedAdvice,
            bg: "#fffbeb",
            bold: false,
            color: "#1e293b",
          },
        ],
      });

      rows.push({
        cells: [
          {
            colSpan: 2,
            text: t.qualityRow,
            bg: "#ecfdf5",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 4,
            text: `${t.classAvgLabel}: ${analytics.avgPercent}% • ${t.qualityLabel}: ${analytics.qualityRate}% • ${t.passLabel}: ${analytics.passRate}%`,
            bg: "#ecfdf5",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text: t.mainTopicsRepeat,
            bg: "#ecfdf5",
            bold: true,
            color: "#0f172a",
          },
          {
            colSpan: 1,
            text: `${t.levelsBreakdownPrefix}: «5» ${analytics.count5} ${t.studentsWord} (${analytics.pct5}%) • «4» ${analytics.count4} ${t.studentsWord} (${analytics.pct4}%) • «3» ${analytics.count3} ${t.studentsWord} (${analytics.pct3}%) • «2» ${analytics.count2} ${t.studentsWord} (${analytics.pct2}%)`,
            bg: "#ecfdf5",
            bold: false,
            color: "#1e293b",
          },
        ],
      });

      const measureCanvas = document.createElement("canvas");
      const mCtx = measureCanvas.getContext("2d");
      if (!mCtx) return;

      const getSpanWidth = (startCol: number, colSpan: number) => {
        let sum = 0;
        for (let c = startCol; c < startCol + colSpan; c++) {
          sum += colWidths[c] || 120;
        }
        return sum;
      };

      const computedRowHeights = rows.map((r) => {
        let maxLines = 1;
        let colCursor = 0;
        for (const cell of r.cells) {
          const w = getSpanWidth(colCursor, cell.colSpan) - cellPadX * 2;
          mCtx.font = cell.bold
            ? "bold 14px Arial, sans-serif"
            : "14px Arial, sans-serif";
          const wrapped = wrapCanvasText(mCtx, cell.text, Math.max(60, w));
          if (wrapped.length > maxLines) maxLines = wrapped.length;
          colCursor += cell.colSpan;
        }
        return Math.max(38, maxLines * lineHeight + cellPadY * 2);
      });

      const headerTopH = 38;
      const headerSubH = 44;
      const tableBodyHeight = computedRowHeights.reduce((a, b) => a + b, 0);
      const totalHeight = 140 + headerTopH + headerSubH + tableBodyHeight + 70;

      const canvas = document.createElement("canvas");
      const scale = 2;
      canvas.width = tableWidth * scale;
      canvas.height = totalHeight * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.scale(scale, scale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, tableWidth, totalHeight);

      ctx.fillStyle = "#1b4f8c";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText(t.tableTitle, padX, 46);

      ctx.strokeStyle = "#1b4f8c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, 60);
      ctx.lineTo(padX + innerWidth, 60);
      ctx.stroke();

      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 15px Arial, sans-serif";
      const metaLine = `${t.subjectClass}: ${subjectInfo.label}, ${gradeLabel}     |     ${t.testTypeLabel}: ${t.testTypePrefix} (${activeQCount} ${t.questionsUnit}, ${analytics.maxScore} ${t.pointsUnit}, ${activeDuration} ${t.minutesUnit})     |     ${t.dateLabel}: ${
        sessionDateText || formatDotDate(new Date())
      }`;
      ctx.fillText(metaLine, padX, 88);

      const tableStartY = 112;

      const topGroups = [
        { startCol: 0, span: 2, title: t.grpStudents },
        { startCol: 2, span: 4, title: t.grpResults },
        { startCol: 6, span: 2, title: t.grpAnalysis },
      ];

      ctx.font = "bold 14px Arial, sans-serif";
      for (const grp of topGroups) {
        let gx = padX;
        for (let c = 0; c < grp.startCol; c++) gx += colWidths[c];
        const gw = getSpanWidth(grp.startCol, grp.span);
        ctx.fillStyle = "#1b4f8c";
        ctx.fillRect(gx, tableStartY, gw, headerTopH);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.strokeRect(gx, tableStartY, gw, headerTopH);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(grp.title, gx + cellPadX, tableStartY + 24);
      }

      const subHeaders = [
        t.colNo,
        t.colName,
        t.colMax,
        t.colScore,
        t.colPercent,
        t.colLevel,
        t.colMissed,
        t.colRec,
      ];

      const subHeaderY = tableStartY + headerTopH;
      let sx = padX;
      ctx.font = "bold 13px Arial, sans-serif";
      subHeaders.forEach((hText, idx) => {
        const w = colWidths[idx];
        ctx.fillStyle = "#2c65a8";
        ctx.fillRect(sx, subHeaderY, w, headerSubH);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.strokeRect(sx, subHeaderY, w, headerSubH);
        ctx.fillStyle = "#ffffff";
        const wrappedH = wrapCanvasText(ctx, hText, w - cellPadX * 2);
        wrappedH.slice(0, 2).forEach((wl, lIdx) => {
          ctx.fillText(wl, sx + cellPadX, subHeaderY + 18 + lIdx * 16);
        });
        sx += w;
      });

      let curY = subHeaderY + headerSubH;
      rows.forEach((r, rIdx) => {
        const rh = computedRowHeights[rIdx];
        let colCursor = 0;

        for (const cell of r.cells) {
          let cx = padX;
          for (let c = 0; c < colCursor; c++) cx += colWidths[c];
          const cw = getSpanWidth(colCursor, cell.colSpan);

          ctx.fillStyle = cell.bg || "#ffffff";
          ctx.fillRect(cx, curY, cw, rh);
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1;
          ctx.strokeRect(cx, curY, cw, rh);

          ctx.font = cell.bold
            ? "bold 14px Arial, sans-serif"
            : "14px Arial, sans-serif";
          ctx.fillStyle = cell.color || "#0f172a";

          const wrappedLines = wrapCanvasText(
            ctx,
            cell.text,
            Math.max(60, cw - cellPadX * 2)
          );
          wrappedLines.forEach((wLine, lIdx) => {
            ctx.fillText(
              wLine,
              cx + cellPadX,
              curY + cellPadY + 14 + lIdx * lineHeight
            );
          });

          colCursor += cell.colSpan;
        }

        curY += rh;
      });

      ctx.fillStyle = "#475569";
      ctx.font = "13px Arial, sans-serif";
      const footLines = wrapCanvasText(ctx, t.footnote, innerWidth);
      footLines.forEach((fl, i) => {
        ctx.fillText(fl, padX, curY + 24 + i * 18);
      });

      const link = document.createElement("a");
      link.download = `diagnostika-${gradeLabel}-${subjectInfo.slug}-${lang}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      const deletionOk = await scheduleDeletion();
      setStatusMsg(deletionOk ? t.imgSavedDelete : t.deleteFailed);
    } finally {
      setExportingImg(false);
    }
  };

  const activeQuestions =
    studentQuestions.length > 0 ? studentQuestions : session?.questions || [];
  const answeredCount = Object.keys(studentAnswers).length;

  const archiveQuestions = useMemo(() => {
    if (
      savedQuestionsArchive &&
      Array.isArray(savedQuestionsArchive.questions) &&
      savedQuestionsArchive.questions.length > 0
    ) {
      return savedQuestionsArchive.questions;
    }
    if (submissions.length > 0 && session?.questions?.length) {
      return session.questions;
    }
    return [];
  }, [savedQuestionsArchive, submissions.length, session?.questions]);

  const selectedStudentRow = useMemo(() => {
    if (selectedStudentForWork === "ALL") return null;
    return (
      submissions.find((s) => s.id === selectedStudentForWork) || null
    );
  }, [selectedStudentForWork, submissions]);

  const studentWrongQuestionNumbers = useMemo(() => {
    if (!selectedStudentRow) return new Set<number>();
    return extractMissedQuestionNumbers(selectedStudentRow.missedSections);
  }, [selectedStudentRow]);

  const filteredArchiveQuestions = useMemo(() => {
    if (
      questionFilterMode === "WRONG_ONLY" &&
      selectedStudentRow &&
      studentWrongQuestionNumbers.size > 0
    ) {
      return archiveQuestions.filter((q, idx) =>
        studentWrongQuestionNumbers.has(q.questionNumber || idx + 1)
      );
    }
    return archiveQuestions;
  }, [
    archiveQuestions,
    questionFilterMode,
    selectedStudentRow,
    studentWrongQuestionNumbers,
  ]);

  // Берилген диагностикалык тестти PNG сүрөт катары сактоо
  const handleSaveGivenTestsAsPng = useCallback(async () => {
    const questionsToRender =
      filteredArchiveQuestions.length > 0
        ? filteredArchiveQuestions
        : archiveQuestions;
    if (questionsToRender.length === 0) return;

    setExportingTestPng(true);
    setStatusMsg(null);

    try {
      const imgWidth = 1440;
      const padX = 40;
      const innerW = imgWidth - padX * 2;
      const lineH = 22;

      const measureCanvas = document.createElement("canvas");
      const mCtx = measureCanvas.getContext("2d");
      if (!mCtx) return;

      type QBlockLayout = {
        qNum: number;
        sectionTitle: string;
        qLines: string[];
        optRows: {
          letter: string;
          lines: string[];
          isCorrect: boolean;
          rowH: number;
        }[];
        correctLine: string;
        blockHeight: number;
      };

      const layouts: QBlockLayout[] = questionsToRender.map((q, idx) => {
        const qNum = q.questionNumber || idx + 1;
        mCtx.font = "bold 17px Arial, sans-serif";
        const qLines = wrapCanvasText(
          mCtx,
          `${qNum}. ${q.questionText}`,
          innerW - 36
        );

        mCtx.font = "bold 15px Arial, sans-serif";
        const optRows = (q.options || []).map((opt, optIdx) => {
          const letter = String.fromCharCode(65 + optIdx);
          const lines = wrapCanvasText(mCtx, opt, innerW - 96);
          const rowH = Math.max(36, lines.length * 20 + 16);
          return {
            letter,
            lines,
            isCorrect: optIdx === q.correctIndex,
            rowH,
          };
        });

        const correctText = q.options?.[q.correctIndex]
          ? `${t.correctAnswerLabel}: ${q.options[q.correctIndex]}`
          : "";

        const optsTotalH = optRows.reduce((sum, r) => sum + r.rowH + 8, 0);
        const blockHeight =
          18 + // top pad + section
          22 +
          qLines.length * lineH +
          12 +
          optsTotalH +
          (correctText ? 26 : 6) +
          16;

        return {
          qNum,
          sectionTitle: q.sectionTitle || "",
          qLines,
          optRows,
          correctLine: correctText,
          blockHeight,
        };
      });

      const studentBannerLines: string[] = [];
      if (selectedStudentRow) {
        studentBannerLines.push(
          `${selectedStudentRow.studentName} — ${selectedStudentRow.score}/${selectedStudentRow.maxScore} (${selectedStudentRow.percent}%) • ${selectedStudentRow.levelLabel}`
        );
        studentBannerLines.push(
          `${t.colMissed}: ${selectedStudentRow.missedSections}`
        );
      }

      const headerH = selectedStudentRow ? 185 : 120;
      const bodyH = layouts.reduce((sum, b) => sum + b.blockHeight + 16, 0);
      const totalH = headerH + bodyH + 40;

      const canvas = document.createElement("canvas");
      const scale = 2;
      canvas.width = imgWidth * scale;
      canvas.height = totalH * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.scale(scale, scale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, imgWidth, totalH);

      // Жогорку аталышы
      ctx.fillStyle = "#1b4f8c";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText(t.givenTestsTitle, padX, 44);

      ctx.fillStyle = "#334155";
      ctx.font = "bold 15px Arial, sans-serif";
      const metaText = `${t.subjectClass}: ${subjectInfo.label}, ${gradeLabel}   |   ${t.dateLabel}: ${
        sessionDateText || formatDotDate(new Date())
      }   |   ${questionsToRender.length} ${t.questionsUnit}`;
      ctx.fillText(metaText, padX, 74);

      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX, 92);
      ctx.lineTo(padX + innerW, 92);
      ctx.stroke();

      let curY = 112;

      if (selectedStudentRow) {
        ctx.fillStyle = "#fffbeb";
        ctx.fillRect(padX, curY, innerW, 56);
        ctx.strokeStyle = "#fcd34d";
        ctx.lineWidth = 1;
        ctx.strokeRect(padX, curY, innerW, 56);

        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 15px Arial, sans-serif";
        ctx.fillText(studentBannerLines[0] || "", padX + 16, curY + 23);

        ctx.fillStyle = "#334155";
        ctx.font = "14px Arial, sans-serif";
        ctx.fillText(studentBannerLines[1] || "", padX + 16, curY + 45);
        curY += 72;
      }

      for (const item of layouts) {
        // Суроо карточкасы
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(padX, curY, innerW, item.blockHeight);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.strokeRect(padX, curY, innerW, item.blockHeight);

        let yCursor = curY + 22;

        // Бөлүм аталышы
        ctx.fillStyle = "#64748b";
        ctx.font = "bold 13px Arial, sans-serif";
        ctx.fillText(item.sectionTitle, padX + 18, yCursor);
        yCursor += 24;

        // Суроонун тексти
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 17px Arial, sans-serif";
        item.qLines.forEach((line) => {
          ctx.fillText(line, padX + 18, yCursor);
          yCursor += lineH;
        });

        yCursor += 8;

        // Варианттар
        for (const opt of item.optRows) {
          const optX = padX + 18;
          const optW = innerW - 36;
          ctx.fillStyle = opt.isCorrect ? "#ecfdf5" : "#ffffff";
          ctx.fillRect(optX, yCursor, optW, opt.rowH);
          ctx.strokeStyle = opt.isCorrect ? "#6ee7b7" : "#e2e8f0";
          ctx.lineWidth = 1;
          ctx.strokeRect(optX, yCursor, optW, opt.rowH);

          // A/B/C/D белгиси
          ctx.fillStyle = opt.isCorrect ? "#047857" : "#334155";
          ctx.font = "bold 14px Arial, sans-serif";
          ctx.fillText(`${opt.letter})`, optX + 14, yCursor + 23);

          // Варианттын тексти
          ctx.fillStyle = opt.isCorrect ? "#064e3b" : "#1e293b";
          ctx.font = opt.isCorrect
            ? "bold 15px Arial, sans-serif"
            : "15px Arial, sans-serif";
          opt.lines.forEach((oLine, lIdx) => {
            ctx.fillText(oLine, optX + 44, yCursor + 23 + lIdx * 20);
          });

          yCursor += opt.rowH + 8;
        }

        // Туура жооп сабы
        if (item.correctLine) {
          ctx.fillStyle = "#065f46";
          ctx.font = "bold 14px Arial, sans-serif";
          ctx.fillText(item.correctLine, padX + 18, yCursor + 14);
        }

        curY += item.blockHeight + 16;
      }

      const link = document.createElement("a");
      link.download = `diagnostika-test-${gradeLabel}-${subjectInfo.slug}-${lang}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      setStatusMsg(t.testPngSavedMsg);
    } finally {
      setExportingTestPng(false);
    }
  }, [
    filteredArchiveQuestions,
    archiveQuestions,
    selectedStudentRow,
    t,
    subjectInfo.label,
    subjectInfo.slug,
    gradeLabel,
    sessionDateText,
    lang,
  ]);

  return (
    <div className="min-h-screen bg-slate-100 px-3 py-5 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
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
            <span className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-700">
              {gradeLabel}
            </span>
            <span className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-700">
              {subjectInfo.label}
            </span>
            {mounted && session && (
              <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                ⏳ {t.timeLeft}: {formatRemainingTime(session.expiresAt, lang)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={pruneAndLoad}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t.refresh}
            </button>
            <button
              type="button"
              disabled={exportingImg || submissions.length === 0}
              onClick={handleSaveAsImage}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {exportingImg ? t.savingImg : t.saveImg}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-900">
            {statusMsg}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-extrabold text-slate-800">
            {t.setupTitle} ({gradeLabel} • {subjectInfo.label})
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t.qCountLabel}
              </label>
              <input
                type="number"
                min={10}
                max={60}
                value={questionCount}
                onChange={(e) =>
                  setQuestionCount(
                    Math.max(10, Math.min(60, Number(e.target.value) || 10))
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t.durationLabel}
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(
                    Math.max(1, Number(e.target.value) || 15)
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t.langLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectLanguage("ky")}
                  className={`rounded-xl border py-2 text-xs font-extrabold cursor-pointer ${
                    lang === "ky"
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  {t.kyBtn}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectLanguage("ru")}
                  className={`rounded-xl border py-2 text-xs font-extrabold cursor-pointer ${
                    lang === "ru"
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  {t.ruBtn}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t.enrolledLabel}
              </label>
              <input
                type="number"
                min={1}
                value={totalEnrolled}
                onChange={(e) =>
                  setTotalEnrolled(Math.max(1, Number(e.target.value) || 30))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={creating}
                onClick={handleCreateSession}
                className="rounded-xl bg-[#1b4f8c] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#153e70] disabled:opacity-50 cursor-pointer"
              >
                {creating ? t.creatingBtn : t.createBtn}
              </button>

              <button
                type="button"
                disabled={creating}
                style={{ touchAction: "manipulation" }}
                onClick={() =>
                  showInPageTest
                    ? setShowInPageTest(false)
                    : handleOpenInPageTest()
                }
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                {showInPageTest ? t.hideTestBtn : t.takeHereBtn}
              </button>
            </div>

            {session && (
              <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="min-w-[240px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
                >
                  {t.copyBtn}
                </button>
              </div>
            )}
          </div>

          {showInPageTest && (
            <div className="mt-5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 p-4 sm:p-5">
              {!studentStarted ? (
                <div className="max-w-md space-y-3">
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
                    style={{ touchAction: "manipulation" }}
                    onClick={handleStartStudentInPage}
                    className="w-full rounded-xl bg-[#1b4f8c] py-3 text-sm font-extrabold text-white hover:bg-[#153e70] cursor-pointer"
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

                  <div className="space-y-3">
                    {activeQuestions.map((q, qIdx) => {
                      const chosenIdx = studentAnswers[q.id];
                      return (
                        <div
                          key={q.id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                        >
                          <div className="text-[11px] font-bold text-slate-500">
                            {q.sectionTitle}
                          </div>
                          <div className="mt-1 text-sm font-bold text-slate-900">
                            {qIdx + 1}. {q.questionText}
                          </div>

                          <div className="mt-3 space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = chosenIdx === optIdx;
                              return (
                                <button
                                  key={`${q.id}-opt-${optIdx}`}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  style={{
                                    touchAction: "manipulation",
                                    WebkitTapHighlightColor: "transparent",
                                  }}
                                  onClick={() =>
                                    handleSelectStudentAnswer(q.id, optIdx)
                                  }
                                  className={`flex min-h-[48px] w-full select-none items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-xs font-bold transition active:scale-[0.99] cursor-pointer sm:text-sm ${
                                    isSelected
                                      ? "border-blue-600 bg-blue-50 text-blue-950"
                                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                                  }`}
                                >
                                  <span
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold ${
                                      isSelected
                                        ? "border-blue-600 bg-blue-600 text-white"
                                        : "border-slate-400 text-slate-500"
                                    }`}
                                  >
                                    {String.fromCharCode(65 + optIdx)}
                                  </span>
                                  <span className="flex-1 leading-snug">
                                    {opt}
                                  </span>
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
                    disabled={submittingStudent}
                    style={{ touchAction: "manipulation" }}
                    onClick={handleSubmitInPageStudentTest}
                    className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    {submittingStudent
                      ? t.submittingTestBtn
                      : t.submitTestBtn}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div
          ref={tableExportRef}
          className="overflow-hidden rounded-2xl border border-slate-300 bg-white p-4 shadow-md sm:p-6"
        >
          <div className="mb-3 border-b-2 border-[#1b4f8c] pb-2.5">
            <h1 className="text-lg font-extrabold text-[#1b4f8c] sm:text-xl">
              {t.tableTitle}
            </h1>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs font-semibold text-slate-700">
              <span>
                <strong>{t.subjectClass}:</strong> {subjectInfo.label},{" "}
                {gradeLabel}
              </span>
              <span>
                <strong>{t.testTypeLabel}:</strong> {t.testTypePrefix} (
                {activeQCount} {t.questionsUnit}, {analytics.maxScore}{" "}
                {t.pointsUnit}, {activeDuration} {t.minutesUnit})
              </span>
              <span>
                <strong>{t.dateLabel}:</strong>{" "}
                <strong>{sessionDateText}</strong>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[#1b4f8c] text-white">
                  <th
                    colSpan={2}
                    className="border border-slate-300 px-3 py-2 font-extrabold"
                  >
                    {t.grpStudents}
                  </th>
                  <th
                    colSpan={4}
                    className="border border-slate-300 px-3 py-2 font-extrabold"
                  >
                    {t.grpResults}
                  </th>
                  <th
                    colSpan={2}
                    className="border border-slate-300 px-3 py-2 font-extrabold"
                  >
                    {t.grpAnalysis}
                  </th>
                </tr>
                <tr className="bg-[#2c65a8] text-white">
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
                    {t.colLevel}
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
                  submissions.map((sub, idx) => {
                    const disp = localizeSubmissionForDisplay(
                      sub,
                      session?.lang ?? lang,
                      idx
                    );
                    return (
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
                        <td className="border border-slate-300 px-2.5 py-2 font-semibold">
                          {sub.maxScore}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 font-extrabold text-blue-900">
                          {sub.score}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 font-bold">
                          {sub.percent}%
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-bold">
                          {disp.levelLabel}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">
                          {disp.missedSections}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">
                          {disp.recommendation}
                        </td>
                      </tr>
                    );
                  })
                )}

                <tr className="bg-blue-50/80 font-bold text-slate-900">
                  <td
                    colSpan={2}
                    className="border border-slate-300 px-3 py-2"
                  >
                    {t.avgRow}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2">
                    {analytics.maxScore}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-blue-900">
                    {analytics.avgScore}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2">
                    {analytics.avgPercent}%
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {analytics.classLevel.label}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    {analytics.topMissed.length > 0
                      ? `${t.mostCommonPrefix}: ${analytics.topMissed.join("; ")}`
                      : t.noTopMissed}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    {t.avgAdvice}
                  </td>
                </tr>

                <tr className="bg-amber-50/60 text-slate-900">
                  <td
                    colSpan={2}
                    className="border border-slate-300 px-3 py-2 font-extrabold"
                  >
                    {t.missedRow}
                  </td>
                  <td
                    colSpan={4}
                    className="border border-slate-300 px-3 py-2 font-semibold"
                  >
                    {t.attended}: {analytics.count} / {analytics.enrolled}{" "}
                    {t.studentsWord} ({analytics.attendanceRate}%) •{" "}
                    {t.highestShort}: {analytics.maxEarned} {t.ptsShort} •{" "}
                    {t.lowestShort}: {analytics.minEarned} {t.ptsShort}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold">
                    {analytics.topMissed.length > 0
                      ? analytics.topMissed.join(", ")
                      : t.sectionAnalysisFallback}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {t.missedAdvice}
                  </td>
                </tr>

                <tr className="bg-emerald-50/70 text-slate-900">
                  <td
                    colSpan={2}
                    className="border border-slate-300 px-3 py-2 font-extrabold"
                  >
                    {t.qualityRow}
                  </td>
                  <td
                    colSpan={4}
                    className="border border-slate-300 px-3 py-2 font-bold"
                  >
                    {t.classAvgLabel}: {analytics.avgPercent}% •{" "}
                    {t.qualityLabel}: {analytics.qualityRate}% • {t.passLabel}:{" "}
                    {analytics.passRate}%
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold">
                    {t.mainTopicsRepeat}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    {t.levelsBreakdownPrefix}: «5» {analytics.count5}{" "}
                    {t.studentsWord} ({analytics.pct5}%) • «4»{" "}
                    {analytics.count4} {t.studentsWord} ({analytics.pct4}%) •
                    «3» {analytics.count3} {t.studentsWord} ({analytics.pct3}%)
                    • «2» {analytics.count2} {t.studentsWord} (
                    {analytics.pct2}%)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11px] font-medium text-slate-600">
            {t.footnote}
          </p>
        </div>

        {/* Жыйынтык чыккандан кийин берилген тесттерди өзүнчө сактап көрсөтүү жана кийин балдардын үстүнөн иштөө бөлүгү */}
        {session && submissions.length > 0 && archiveQuestions.length > 0 && (
          <div className="rounded-2xl border border-slate-300 bg-white p-4 shadow-md sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-[#1b4f8c] sm:text-lg">
                    {t.givenTestsTitle}
                  </h2>
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-800">
                    {t.savedSeparateBadge}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  {t.givenTestsSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exportingTestPng}
                  onClick={handleSaveGivenTestsAsPng}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {exportingTestPng ? t.savingImg : t.saveImg}
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeOpen((prev) => !prev)}
                  className="rounded-xl bg-[#1b4f8c] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#153e70] cursor-pointer"
                >
                  {practiceOpen ? t.closePracticeBtn : t.openPracticeBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGivenTestsPanel((prev) => !prev)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {showGivenTestsPanel
                    ? t.hideGivenTestsBtn
                    : t.showGivenTestsBtn}
                </button>
              </div>
            </div>

            {showGivenTestsPanel && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {t.workWithStudentLabel}
                    </label>
                    <select
                      value={selectedStudentForWork}
                      onChange={(e) => {
                        setSelectedStudentForWork(e.target.value);
                        setPracticeAnswers({});
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
                    >
                      <option value="ALL">{t.allStudentsOption}</option>
                      {submissions.map((sub, idx) => (
                        <option key={sub.id} value={sub.id}>
                          {idx + 1}. {sub.studentName} ({sub.score}/{sub.maxScore}{" "}
                          • {sub.percent}%)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {t.colMissed}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setQuestionFilterMode("ALL")}
                        className={`rounded-xl border py-2 text-xs font-extrabold cursor-pointer ${
                          questionFilterMode === "ALL"
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        {t.allQuestionsFilter} ({archiveQuestions.length})
                      </button>
                      <button
                        type="button"
                        disabled={!selectedStudentRow}
                        onClick={() => setQuestionFilterMode("WRONG_ONLY")}
                        className={`rounded-xl border py-2 text-xs font-extrabold disabled:opacity-50 cursor-pointer ${
                          questionFilterMode === "WRONG_ONLY"
                            ? "border-amber-600 bg-amber-600 text-white"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        {t.wrongOnlyFilter}
                      </button>
                    </div>
                  </div>
                </div>

                {selectedStudentRow && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-slate-800">
                    <div className="font-extrabold text-slate-900">
                      {selectedStudentRow.studentName} — {selectedStudentRow.score}/
                      {selectedStudentRow.maxScore} ({selectedStudentRow.percent}
                      %) • {selectedStudentRow.levelLabel}
                    </div>
                    <div className="mt-1 font-semibold text-slate-700">
                      {t.colMissed}: {selectedStudentRow.missedSections}
                    </div>
                    <div className="mt-1 text-slate-700">
                      {t.colRec}: {selectedStudentRow.recommendation}
                    </div>
                  </div>
                )}

                {practiceOpen && (
                  <div className="rounded-xl border-2 border-blue-200 bg-blue-50/40 p-3.5 text-xs font-bold text-blue-950">
                    {t.practiceNote}
                  </div>
                )}

                {filteredArchiveQuestions.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs font-semibold text-slate-500">
                    {t.noGivenTestsYet}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredArchiveQuestions.map((q, idx) => {
                      const qNum = q.questionNumber || idx + 1;
                      const isWrongForSelected =
                        selectedStudentRow &&
                        studentWrongQuestionNumbers.has(qNum);
                      const chosenPracticeIdx = practiceAnswers[q.id];

                      return (
                        <div
                          key={`${q.id}-${qNum}`}
                          className={`rounded-xl border p-4 ${
                            isWrongForSelected
                              ? "border-rose-300 bg-rose-50/40"
                              : "border-slate-200 bg-slate-50/40"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
                            <span>{q.sectionTitle}</span>
                            {isWrongForSelected && (
                              <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                                №{qNum}
                              </span>
                            )}
                          </div>

                          <div className="mt-1 text-sm font-bold text-slate-900">
                            {qNum}. {q.questionText}
                          </div>

                          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {q.options.map((opt, optIdx) => {
                              const isCorrectOpt = optIdx === q.correctIndex;
                              const isChosenPractice =
                                chosenPracticeIdx === optIdx;
                              return (
                                <button
                                  key={`${q.id}-arch-opt-${optIdx}`}
                                  type="button"
                                  disabled={!practiceOpen}
                                  onClick={() =>
                                    setPracticeAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: optIdx,
                                    }))
                                  }
                                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                                    practiceOpen && isChosenPractice
                                      ? isCorrectOpt
                                        ? "border-emerald-600 bg-emerald-100 text-emerald-950"
                                        : "border-rose-600 bg-rose-100 text-rose-950"
                                      : isCorrectOpt
                                      ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                                      : "border-slate-200 bg-white text-slate-700"
                                  } ${practiceOpen ? "cursor-pointer" : "cursor-default"}`}
                                >
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-extrabold">
                                    {String.fromCharCode(65 + optIdx)}
                                  </span>
                                  <span className="flex-1">{opt}</span>
                                </button>
                              );
                            })}
                          </div>

                          {q.options[q.correctIndex] && (
                            <div className="mt-2 text-xs font-bold text-emerald-800">
                              {t.correctAnswerLabel}:{" "}
                              {q.options[q.correctIndex]}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TeacherDiagnosticPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm font-bold text-slate-900">
          {UI_TEXT.ky.loading}
        </div>
      }
    >
      <TeacherDiagnosticContent />
    </Suspense>
  );
}
