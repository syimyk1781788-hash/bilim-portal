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

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const STUDENT_DEVICE_ID_KEY = "quarter_test_browser_device_id";
const KYRGYZ_FONT_STYLE: React.CSSProperties = {
  fontFamily: '"Noto Sans", "Inter", "Segoe UI", Arial, sans-serif',
};

interface QuarterQuestionItem {
  id: string;
  teacherId?: string;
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

interface ParsedBulkQuestionDraft {
  sectionTitle: string;
  questionText: string;
  options: string[];
  correctIndex: number;
}

interface QuarterSubmissionRow {
  id: string;
  teacherId?: string;
  sessionId?: string;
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
  autoClosed: boolean;
  closeReason?: string | null;
  submittedAt: string;
  deleteAt?: string | null;
}

interface StudentFinishedSummary {
  studentName: string;
  score: number;
  wrongCount: number;
  maxScore: number;
  percent: number;
  gradeLabel: string;
  autoClosed: boolean;
  timeExpired: boolean;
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
    clearTable: "🗑 Тазалоо",
    clearingTable: "Тазаланууда...",
    tableClearedMsg:
      "Жыйынтык таблицасы бардык жактан (базадан жана түзмөктөн) толук тазаланды.",
    saveImg: "🖼 Ведомость (PNG) сактоо",
    savingImg: "Сакталууда...",
    saveExcel: "📊 Excel (CSV) сактоо",
    excelSavedDelete15m:
      "Ведомость CSV (Excel) форматында сакталды. Жыйынтыктар 15 мүнөттөн кийин автоматтык түрдө өчөт.",
    deleteCountdownPrefix: "15 мүнөттүк өчүрүүгө калды",
    quarterHeaderTitle: "Чейректик текшерүү тести",
    selectQuarterLabel: "Чейректи тандаңыз:",
    quarterUnit: "-чейрек",
    langLabel: "Тили:",
    qLimitLabel: "Суроо саны",
    timeLimitLabel: "Убакыт (мүн)",
    timeUnit: "мүн",
    timeLeftLabel: "Калган убакыт",
    timeExpiredReason: "убакыт бүттү",
    timeExpiredTitle: "Убактыңыз аяктады.",
    timeExpiredBadge: "Убактысы аяктап калды",
    enrolledLabel: "Класстагы окуучу саны",
    kyBtn: "Кыргызча",
    ruBtn: "Орусча",
    baseTabBtn: "📚 Базадагы тест",
    teacherTabBtn: "👩‍🏫 Мугалимдин өзүнчө тести",
    addQuestionBtn: "➕ Суроо кошуу",
    hideAddFormBtn: "Форманы жабуу",
    singleAddTabBtn: "Бирден кошуу",
    bulkAddTabBtn: "Көп суроону чогуу кошуу",
    bulkTopicLabel: "Жалпы тема / бөлүм (милдеттүү эмес)",
    bulkTextLabel: "Суроолорду чаптаңыз (Word / WhatsApp / AI'дан)",
    bulkPlaceholder:
      "1. Суунун формуласы кайсы?\nA) CO2\nB) H2O\nC) NaCl\nD) O2\nЖооп: B\n\n2. Экинчи суроо...\nА) ...\nБ) ...\nВ) ...\nГ) ...\nЖооп: А",
    bulkParseBtn: "Текшерүү / Алдын ала көрүү",
    bulkSaveBtn: "Баарын өзүнчө тестке сактоо",
    bulkSavingBtn: "Сакталууда...",
    bulkClearBtn: "Тазалоо",
    bulkPreviewTitle: "Таанылган суроолор",
    bulkEmptyErr: "Суроолордун текстин чаптаңыз.",
    bulkNoneParsedErr:
      "Бир да суроо таанылган жок. Суроонун текстин жана A/B/C/D (же А/Б/В/Г) варианттарын текшериңиз.",
    bulkAddedPrefix: "Кошулду:",
    addPanelTitle: "Мугалимдин өзүнчө тестине суроо кошуу (48 саат сакталат)",
    editPanelTitle: "Мугалимдин суроосун оңдоо (редактор)",
    addPanelNote:
      "Бул суроолор базадагы суроолорго аралашпайт, башка түзмөктөрдөн да ачылат жана 48 сааттан кийин өчөт.",
    topicLabel: "Тема / Бөлүм",
    topicPlaceholder: "Мисалы: Өткөн чак жана этиш",
    qTextLabel: "Суроонун тексти",
    qTextPlaceholder: "Суроону жазыңыз...",
    optLabel: "Вариант",
    correctOptLabel: "Туура жооп",
    saveCustomQBtn: "Суроону өзүнчө тестке сактоо",
    updateCustomQBtn: "Өзгөртүүнү сактоо",
    cancelEditBtn: "Оңдоону жокко чыгаруу",
    customQAdded:
      "Суроо кошулду! Ал базага аралашкан жок, өзүнчө тестке берилди жана 48 саат сакталат.",
    customQUpdated: "Суроо ийгиликтүү оңдолду!",
    fillQuestionErr: "Суроонун текстин жана жооп варианттарын толтуруңуз.",
    customListTitle: "Мугалим кошкон суроолордун тизмеси (өзүнчө тест)",
    noCustomQuestions:
      "Бул чейрекке мугалимдин өзүнчө суроолору азырынча кошула элек.",
    editQBtn: "Оңдоо",
    deleteQBtn: "Өчүрүү",
    left48h: "48 сааттан калды",
    expired48h: "48 саат өттү",
    copyLinkBtn: "🔗 Шилтемени көчүрүү",
    renewLinkBtn: "🔄 Шилтемени жаңылоо",
    linkCopied: "Окуучуга арналган шилтеме көчүрүлдү!",
    linkRenewed: "Жаңы шилтеме түзүлдү жана көчүрүлдү!",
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
    unansweredAlertPrefix: "Толук белгилеңиз! Белгиленбеген суроолор:",
    unansweredBadge: "Белгиленбей калды",
    submitTestBtn: "Тестти аяктоо",
    submittingTestBtn: "Сакталууда...",
    resultCardTitle: "Сиздин тест жыйынтыгыңыз",
    correctCountLabel: "Туура жооп",
    wrongCountLabel: "Туура эмес",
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
    colScore: "Алган упай",
    colPercent: "Пайызы (%)",
    colMark: "Чейректик баасы",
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
    clearTable: "🗑 Очистить",
    clearingTable: "Очистка...",
    tableClearedMsg:
      "Таблица результатов полностью очищена (из базы и устройства).",
    saveImg: "🖼 Сохранить ведомость (PNG)",
    savingImg: "Сохранение...",
    saveExcel: "📊 Сохранить Excel (CSV)",
    excelSavedDelete15m:
      "Ведомость сохранена в формате CSV (Excel). Результаты автоматически удалятся через 15 минут.",
    deleteCountdownPrefix: "До удаления (15 мин.) осталось",
    quarterHeaderTitle: "Четвертной проверочный тест",
    selectQuarterLabel: "Выберите четверть:",
    quarterUnit: "-я четверть",
    langLabel: "Язык:",
    qLimitLabel: "Кол-во вопросов",
    timeLimitLabel: "Время (мин)",
    timeUnit: "мин",
    timeLeftLabel: "Осталось времени",
    timeExpiredReason: "время вышло",
    timeExpiredTitle: "Ваше время истекло.",
    timeExpiredBadge: "Время истекло",
    enrolledLabel: "Учеников в классе",
    kyBtn: "Кыргызский",
    ruBtn: "Русский",
    baseTabBtn: "📚 Тест из базы",
    teacherTabBtn: "👩‍🏫 Отдельный тест учителя",
    addQuestionBtn: "➕ Добавить вопрос",
    hideAddFormBtn: "Скрыть форму",
    singleAddTabBtn: "По одному",
    bulkAddTabBtn: "Добавить много сразу",
    bulkTopicLabel: "Общая тема / раздел (необязательно)",
    bulkTextLabel: "Вставьте вопросы (из Word / WhatsApp / ИИ)",
    bulkPlaceholder:
      "1. Формула воды?\nA) CO2\nB) H2O\nC) NaCl\nD) O2\nОтвет: B\n\n2. Второй вопрос...\nА) ...\nБ) ...\nВ) ...\nГ) ...\nОтвет: А",
    bulkParseBtn: "Проверить / Предпросмотр",
    bulkSaveBtn: "Сохранить все в отдельный тест",
    bulkSavingBtn: "Сохранение...",
    bulkClearBtn: "Очистить",
    bulkPreviewTitle: "Распознанные вопросы",
    bulkEmptyErr: "Вставьте текст вопросов.",
    bulkNoneParsedErr:
      "Не удалось распознать вопросы. Проверьте текст и варианты A/B/C/D (или А/Б/В/Г).",
    bulkAddedPrefix: "Добавлено:",
    addPanelTitle:
      "Добавление вопроса в отдельный тест учителя (хранится 48 часов)",
    editPanelTitle: "Редактирование вопроса учителя (редактор)",
    addPanelNote:
      "Эти вопросы не смешиваются с базой, открываются на других устройствах и удаляются через 48 часов.",
    topicLabel: "Тема / Раздел",
    topicPlaceholder: "Например: Прошедшее время и глагол",
    qTextLabel: "Текст вопроса",
    qTextPlaceholder: "Введите текст вопроса...",
    optLabel: "Вариант",
    correctOptLabel: "Правильный ответ",
    saveCustomQBtn: "Сохранить вопрос в отдельный тест",
    updateCustomQBtn: "Сохранить изменения",
    cancelEditBtn: "Отменить редактирование",
    customQAdded:
      "Вопрос добавлен! Он не смешан с базой, вынесен в отдельный тест и хранится 48 часов.",
    customQUpdated: "Вопрос успешно обновлён!",
    fillQuestionErr: "Заполните текст вопроса и варианты ответа.",
    customListTitle: "Список вопросов учителя (отдельный тест)",
    noCustomQuestions:
      "В этой четверти пока нет отдельных вопросов, добавленных учителем.",
    editQBtn: "Изменить",
    deleteQBtn: "Удалить",
    left48h: "осталось из 48 ч.",
    expired48h: "48 часов истекли",
    copyLinkBtn: "🔗 Копировать ссылку",
    renewLinkBtn: "🔄 Обновить ссылку",
    linkCopied: "Ссылка для ученика скопирована!",
    linkRenewed: "Новая ссылка создана и скопирована!",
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
    unansweredAlertPrefix: "Отметьте все вопросы! Не отмечены:",
    unansweredBadge: "Не отмечено",
    submitTestBtn: "Завершить тест",
    submittingTestBtn: "Сохранение...",
    resultCardTitle: "Ваш результат теста",
    correctCountLabel: "Правильных",
    wrongCountLabel: "Неправильных",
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

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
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
    const key = "bilim_quarter_teacher_account_key";
    const existing = window.localStorage.getItem(key);
    if (existing && existing.trim()) return existing.trim();
    const created = generateId("anon_teacher");
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return "fallback-teacher";
  }
}

function cleanQuestionDisplayText(rawText: string): string {
  return rawText
    .replace(/\[[^\]]*\]/g, "")
    .replace(/^(?:\d+\s*-\s*)?(?:Вопрос|Суроо)\s*№?\d+\s*:?\s*/i, "")
    .replace(
      /(?:выберите правильный ответ\.?|туура жоопту белгилеңиз\.?)/gi,
      ""
    )
    .replace(/^\s*[:\-–—•]+\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function parseAnswerLetterToIndex(rawLetter: string): number {
  const ch = rawLetter.trim().toUpperCase();
  if (ch === "A" || ch === "А" || ch === "1") return 0;
  if (ch === "B" || ch === "Б" || ch === "2") return 1;
  if (ch === "C" || ch === "В" || ch === "3") return 2;
  if (ch === "D" || ch === "Г" || ch === "4") return 3;
  return 0;
}

function parseBulkQuestionsText(
  rawText: string,
  defaultTopic: string,
  lang: "ky" | "ru"
): ParsedBulkQuestionDraft[] {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const results: ParsedBulkQuestionDraft[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    let correctIndex = 0;
    const optionBuckets: Record<number, string> = {};
    const questionLines: string[] = [];

    for (const line of lines) {
      const ansMatch = line.match(
        /^(?:жооп|туура\s*жооп|ответ|правильный\s*ответ|answer|ans)\s*[:=\-]?\s*([A-Da-dА-Га-г1-4])\b/i
      );
      if (ansMatch) {
        correctIndex = parseAnswerLetterToIndex(ansMatch[1]);
        continue;
      }

      const optMatch = line.match(
        /^([A-Da-dА-Га-г1-4])\s*[\)\.\:\-]\s*(.+)$/
      );
      if (optMatch) {
        const optIdx = parseAnswerLetterToIndex(optMatch[1]);
        optionBuckets[optIdx] = optMatch[2].trim();
        continue;
      }

      questionLines.push(line.replace(/^\d+\s*[\)\.\-]\s*/, "").trim());
    }

    const qText = cleanQuestionDisplayText(questionLines.join(" "));
    if (!qText) continue;

    const options = [0, 1, 2, 3].map((idx) => {
      const found = optionBuckets[idx];
      if (found && found.trim()) return found.trim();
      const label = lang === "ru" ? "Вариант" : "Вариант";
      return `${label} ${String.fromCharCode(65 + idx)}`;
    });

    results.push({
      sectionTitle: defaultTopic.trim(),
      questionText: qText,
      options,
      correctIndex,
    });
  }

  return results;
}

function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server-device";
  try {
    const existing = window.localStorage.getItem(STUDENT_DEVICE_ID_KEY);
    if (existing && existing.trim()) return existing.trim();
    const generated = generateId("qdev");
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

function formatRemaining48h(
  expiresAtIso: string | undefined,
  lang: "ky" | "ru"
): string {
  if (!expiresAtIso) return "";
  const diff = new Date(expiresAtIso).getTime() - Date.now();
  if (diff <= 0) return UI_TEXT[lang].expired48h;
  const totalMins = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return lang === "ru"
    ? `${hrs} ч. ${mins} мин. (${UI_TEXT.ru.left48h})`
    : `${hrs} саат ${mins} мүн. (${UI_TEXT.ky.left48h})`;
}

function formatRemainingMinutesSec(deleteAtIso: string): string {
  const diff = Math.max(0, new Date(deleteAtIso).getTime() - Date.now());
  const totalSec = Math.floor(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatCountdownSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function isTimeExpiredSubmission(sub: QuarterSubmissionRow): boolean {
  const reason = (sub.closeReason || "").toLowerCase();
  return (
    reason.includes("убакыт бүттү") ||
    reason.includes("время вышло") ||
    reason.includes("time")
  );
}

export function normalizeGradeKey(rawGrade: string): string {
  const decoded = safeDecode(rawGrade).trim();
  if (!decoded) return "8-класс";

  const compact = decoded.replace(/\s+/g, "").toLowerCase();
  if (
    compact === "7-класс(11)" ||
    compact === "7(11)" ||
    compact.includes("7-класс(11)")
  ) {
    return "7-класс(11)";
  }
  if (
    compact === "7-класс(12)" ||
    compact === "7(12)" ||
    compact.includes("7-класс(12)")
  ) {
    return "7-класс(12)";
  }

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
          String(row.question ?? row.question_text ?? row.questionText ?? "")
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
        questionText: `Тестовое задание (${num})`,
        options: [
          `Вариант 1 (${num})`,
          `Вариант 2 (${num})`,
          `Вариант 3 (${num})`,
          `Вариант 4 (${num})`,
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
      questionText: `Тест суроосу (${num})`,
      options: [
        `1-вариант (${num})`,
        `2-вариант (${num})`,
        `3-вариант (${num})`,
        `4-вариант (${num})`,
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
  const deadlineRef = useRef<number | null>(null);
  const activeStudentNameRef = useRef<string>("");
  const questionCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const rawGrade = Array.isArray(params?.grade)
    ? String(params.grade[0] ?? "9")
    : String(params?.grade ?? "9");
  const rawSubject = Array.isArray(params?.subject)
    ? String(params.subject[0] ?? "")
    : String(params?.subject ?? "");

  const [teacherKey, setTeacherKey] = useState<string>("");
  const [sessionId, setSessionId] = useState<string>("default");
  const [quarter, setQuarter] = useState<number>(1);
  const [lang, setLang] = useState<"ky" | "ru">("ky");
  const [questionLimit, setQuestionLimit] = useState<number>(15);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(20);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(20 * 60);
  const [totalEnrolled, setTotalEnrolled] = useState<number>(30);
  const [testSource, setTestSource] = useState<"base" | "teacher">("base");
  const [isStudentLink, setIsStudentLink] = useState<boolean>(false);

  const [baseQuestions, setBaseQuestions] = useState<QuarterQuestionItem[]>([]);
  const [teacherQuestions, setTeacherQuestions] = useState<
    QuarterQuestionItem[]
  >([]);
  const [, setLoadingQuestions] = useState<boolean>(true);

  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [addModeTab, setAddModeTab] = useState<"single" | "bulk">("single");
  const [bulkTopic, setBulkTopic] = useState<string>("");
  const [bulkRawText, setBulkRawText] = useState<string>("");
  const [bulkPreview, setBulkPreview] = useState<ParsedBulkQuestionDraft[]>([]);
  const [bulkSaving, setBulkSaving] = useState<boolean>(false);

  const [showTeacherList, setShowTeacherList] = useState<boolean>(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );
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
  const [unansweredIds, setUnansweredIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [studentSummary, setStudentSummary] =
    useState<StudentFinishedSummary | null>(null);

  const [submissions, setSubmissions] = useState<QuarterSubmissionRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportingImg, setExportingImg] = useState<boolean>(false);
  const [clearingTable, setClearingTable] = useState<boolean>(false);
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
      setShowTeacherList(false);
    }
    const limitParam = Number(sp.get("limit"));
    if ([10, 15, 20, 25, 30, 35, 40].includes(limitParam)) {
      setQuestionLimit(limitParam);
    }
    const timeParam = Number(sp.get("time"));
    if (Number.isFinite(timeParam) && timeParam >= 1 && timeParam <= 240) {
      const mins = Math.round(timeParam);
      setTimeLimitMinutes(mins);
      setRemainingSeconds(mins * 60);
    }
    const teacherParam = sp.get("teacher");
    const sessionParam = sp.get("session");
    const isStudent = sp.get("student") === "1" || sp.get("role") === "student";

    if (teacherParam) {
      setTeacherKey(teacherParam);
    }
    if (sessionParam) {
      setSessionId(sessionParam);
    }

    if (isStudent) {
      setIsStudentLink(true);
      setShowTestForm(true);
    } else if (!teacherParam) {
      resolveTeacherAccountKey().then((k) => {
        setTeacherKey(k);
        setSessionId((prev) => (prev === "default" ? k : prev));
      });
    }
  }, []);

  const effectiveTeacherKey = teacherKey || "pending-teacher";
  const effectiveSessionId = sessionId || effectiveTeacherKey;

  const customQuestionsKey = useMemo(
    () =>
      `bilim_quarter_teacher_qs_48h:${effectiveTeacherKey}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${lang}`,
    [effectiveTeacherKey, gradeLabel, subjectInfo.slug, quarter, lang]
  );

  const legacyCustomQuestionsKey = useMemo(
    () =>
      `bilim_quarter_teacher_qs_12h:${effectiveTeacherKey}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${lang}`,
    [effectiveTeacherKey, gradeLabel, subjectInfo.slug, quarter, lang]
  );

  const submissionsStorageKey = useMemo(
    () =>
      `bilim_quarter_subs_v2:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${lang}`,
    [
      effectiveTeacherKey,
      effectiveSessionId,
      gradeLabel,
      subjectInfo.slug,
      quarter,
      testSource,
      lang,
    ]
  );

  const deleteSubmissionsFromDbByIds = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    try {
      await supabase.from("quarter_submissions").delete().in("id", ids);
    } catch {
      // ignore if table not created yet
    }
  }, []);

  const pruneExpiredSubmissions = useCallback(
    (rows: QuarterSubmissionRow[]): {
      active: QuarterSubmissionRow[];
      expiredIds: string[];
    } => {
      const nowMs = Date.now();
      const active: QuarterSubmissionRow[] = [];
      const expiredIds: string[] = [];
      for (const item of rows) {
        if (item.deleteAt && new Date(item.deleteAt).getTime() <= nowMs) {
          expiredIds.push(item.id);
        } else {
          active.push(item);
        }
      }
      return { active, expiredIds };
    },
    []
  );

  const loadCustomQuestions48h = useCallback(async (): Promise<
    QuarterQuestionItem[]
  > => {
    if (!teacherKey) return [];
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const mergedMap = new Map<string, QuarterQuestionItem>();
    const expiredTeacherIds: string[] = [];

    if (typeof window !== "undefined") {
      for (const storageKey of [customQuestionsKey, legacyCustomQuestionsKey]) {
        try {
          const raw = window.localStorage.getItem(storageKey);
          if (raw) {
            const parsed = JSON.parse(raw) as QuarterQuestionItem[];
            for (const item of parsed) {
              if (!item?.id) continue;
              if (item?.teacherId && item.teacherId !== teacherKey) continue;
              if (
                item?.expiresAt &&
                new Date(item.expiresAt).getTime() <= nowMs
              ) {
                expiredTeacherIds.push(item.id);
                continue;
              }
              mergedMap.set(item.id, item);
            }
          }
        } catch {
          // ignore
        }
      }
    }

    try {
      const { data: dbTeacherRows, error } = await supabase
        .from("quarter_teacher_questions")
        .select("*")
        .eq("teacher_id", teacherKey)
        .eq("class_grade", gradeLabel)
        .eq("subject", subjectInfo.slug)
        .eq("quarter", quarter)
        .eq("lang", lang)
        .order("created_at", { ascending: true });

      if (!error && Array.isArray(dbTeacherRows)) {
        for (const r of dbTeacherRows) {
          const expiresAtStr = r.expires_at ? String(r.expires_at) : undefined;
          const idStr = String(r.id);
          if (expiresAtStr && new Date(expiresAtStr).getTime() <= nowMs) {
            expiredTeacherIds.push(idStr);
            mergedMap.delete(idStr);
            continue;
          }
          const opts = Array.isArray(r.options) ? r.options : [];
          const existing = mergedMap.get(idStr);
          mergedMap.set(idStr, {
            id: idStr,
            teacherId: String(r.teacher_id ?? teacherKey),
            quarter: Number(r.quarter ?? quarter),
            sectionTitle: String(r.section_title ?? existing?.sectionTitle ?? ""),
            questionNumber: 0,
            questionText: cleanQuestionDisplayText(
              String(r.question_text ?? "")
            ),
            options: opts,
            correctIndex: Number(r.correct_index ?? 0),
            isTeacherCustom: true,
            createdAt: String(r.created_at ?? existing?.createdAt ?? nowIso),
            expiresAt:
              expiresAtStr ||
              existing?.expiresAt ||
              new Date(nowMs + FORTY_EIGHT_HOURS_MS).toISOString(),
          });
        }
      }
    } catch {
      // ignore if table not created yet
    }

    if (expiredTeacherIds.length > 0) {
      const uniqueExpired = Array.from(new Set(expiredTeacherIds));
      try {
        await supabase
          .from("quarter_teacher_questions")
          .delete()
          .in("id", uniqueExpired)
          .eq("teacher_id", teacherKey);
      } catch {
        // ignore
      }
    }

    const normalized = Array.from(mergedMap.values()).map((q, idx) => ({
      ...q,
      teacherId: teacherKey,
      questionText: cleanQuestionDisplayText(q.questionText),
      isTeacherCustom: true,
      expiresAt:
        q.expiresAt || new Date(nowMs + FORTY_EIGHT_HOURS_MS).toISOString(),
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
  }, [
    teacherKey,
    customQuestionsKey,
    legacyCustomQuestionsKey,
    gradeLabel,
    subjectInfo.slug,
    quarter,
    lang,
  ]);

  const loadQuarterData = useCallback(async () => {
    setLoadingQuestions(true);

    // 1) Базадагы чейректик суроолорду жаңы схема (`grade`, `quarter`, `created_at`) менен окуу
    let dbRows: any[] = [];
    try {
      const gradeQueryValue = rawGrade.replace(/-класс$/i, "").trim();
      const { data, error } = await supabase
        .from("quarter_test_questions")
        .select("*")
        .in("grade", [gradeQueryValue, gradeLabel])
        .eq("subject", subjectInfo.slug)
        .eq("quarter", quarter)
        .eq("lang", lang)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("quarter_test_questions query error:", error.message);
      } else if (Array.isArray(data)) {
        dbRows = data;
      }
    } catch (err) {
      console.error("quarter_test_questions fallback error:", err);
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
    const loadedTeacher = await loadCustomQuestions48h();
    setTeacherQuestions(loadedTeacher);
    setLoadingQuestions(false);

    if (!teacherKey) return;

    let localSubs: QuarterSubmissionRow[] = [];
    try {
      const raw = window.localStorage.getItem(submissionsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as QuarterSubmissionRow[];
        const { active, expiredIds } = pruneExpiredSubmissions(parsed);
        localSubs = active;
        if (expiredIds.length > 0) {
          void deleteSubmissionsFromDbByIds(expiredIds);
        }
        window.localStorage.setItem(
          submissionsStorageKey,
          JSON.stringify(localSubs)
        );
      }
    } catch {
      // ignore
    }

    try {
      const { data: dbSubs, error: dbSubsError } = await supabase
        .from("quarter_submissions")
        .select("*")
        .eq("teacher_id", teacherKey)
        .eq("class_grade", gradeLabel)
        .eq("subject", subjectInfo.slug)
        .eq("quarter", quarter)
        .eq("test_source", testSource)
        .order("submitted_at", { ascending: true });

      if (dbSubsError) {
        setStatusMsg(`Базадан окуу катасы: ${dbSubsError.message}`);
      } else if (Array.isArray(dbSubs)) {
        const mapped: QuarterSubmissionRow[] = dbSubs.map((d) => ({
          id: String(d.id),
          teacherId: String(d.teacher_id ?? teacherKey),
          sessionId: String(d.session_id ?? effectiveSessionId),
          quarter: Number(d.quarter ?? quarter),
          testSource: d.test_source === "teacher" ? "teacher" : "base",
          accountKey: String(d.account_key ?? ""),
          deviceId: String(d.device_id ?? ""),
          studentName: String(d.student_name ?? ""),
          score: Number(d.score ?? 0),
          maxScore: Number(d.max_score ?? 1),
          percent: Number(d.percent ?? 0),
          gradeMark: (d.grade_mark || "2") as "5" | "4" | "3" | "2",
          levelLabel: String(d.level_label ?? ""),
          autoClosed: Boolean(d.auto_closed),
          closeReason: d.close_reason ?? null,
          submittedAt: String(d.submitted_at ?? new Date().toISOString()),
          deleteAt: d.delete_at ?? null,
        }));
        const { active, expiredIds } = pruneExpiredSubmissions(mapped);
        localSubs = active;
        if (expiredIds.length > 0) {
          void deleteSubmissionsFromDbByIds(expiredIds);
        }
        try {
          window.localStorage.setItem(
            submissionsStorageKey,
            JSON.stringify(localSubs)
          );
        } catch {
          // ignore
        }
      }
    } catch (err: any) {
      setStatusMsg(`Базага туташуу катасы: ${err?.message || "белгисиз"}`);
    }

    setSubmissions(localSubs);
  }, [
    rawGrade,
    teacherKey,
    effectiveSessionId,
    gradeLabel,
    subjectInfo.slug,
    subjectInfo.label,
    quarter,
    lang,
    testSource,
    loadCustomQuestions48h,
    submissionsStorageKey,
    pruneExpiredSubmissions,
    deleteSubmissionsFromDbByIds,
  ]);

  useEffect(() => {
    void loadQuarterData();
    const timer = setInterval(() => {
      void loadCustomQuestions48h().then((fresh) => setTeacherQuestions(fresh));
      setSubmissions((prev) => {
        const { active, expiredIds } = pruneExpiredSubmissions(prev);
        if (expiredIds.length > 0) {
          void deleteSubmissionsFromDbByIds(expiredIds);
          if (typeof window !== "undefined") {
            try {
              window.localStorage.setItem(
                submissionsStorageKey,
                JSON.stringify(active)
              );
            } catch {
              // ignore
            }
          }
          return active;
        }
        return prev;
      });
      setClockTick((c) => c + 1);
    }, 1000);

    const channel = supabase
      .channel(
        `quarter-subs-${effectiveTeacherKey}-${gradeLabel}-${subjectInfo.slug}-q${quarter}-${testSource}`
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "quarter_submissions",
        },
        () => {
          void loadQuarterData();
        }
      )
      .subscribe();

    return () => {
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [
    loadQuarterData,
    loadCustomQuestions48h,
    pruneExpiredSubmissions,
    deleteSubmissionsFromDbByIds,
    submissionsStorageKey,
    effectiveTeacherKey,
    gradeLabel,
    subjectInfo.slug,
    quarter,
    testSource,
  ]);

  const activeDeleteAt = useMemo(() => {
    const scheduled = submissions
      .map((s) => (s.deleteAt ? new Date(s.deleteAt).getTime() : 0))
      .filter((ts) => ts > Date.now());
    if (scheduled.length === 0) return null;
    return new Date(Math.min(...scheduled)).toISOString();
  }, [submissions]);

  const handleClearTableEverywhere = async () => {
    setClearingTable(true);
    const removedRows = [...submissions];
    setSubmissions([]);

    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(submissionsStorageKey);
        for (const sub of removedRows) {
          if (sub.accountKey) {
            window.localStorage.removeItem(
              `bilim_qtest_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${sub.accountKey}`
            );
          }
          if (sub.deviceId) {
            window.localStorage.removeItem(
              `bilim_qtest_dev_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${sub.deviceId}`
            );
          }
        }
        const lockPrefix = `bilim_qtest_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:`;
        const devPrefix = `bilim_qtest_dev_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:`;
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && (k.startsWith(lockPrefix) || k.startsWith(devPrefix))) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      } catch {
        // ignore
      }
    }

    let dbDeleteError: string | null = null;
    try {
      const idsToDelete = removedRows.map((r) => r.id).filter(Boolean);
      if (idsToDelete.length > 0) {
        const { error: byIdErr } = await supabase
          .from("quarter_submissions")
          .delete()
          .in("id", idsToDelete);
        if (byIdErr) dbDeleteError = byIdErr.message;
      }

      const { error: byScopeErr } = await supabase
        .from("quarter_submissions")
        .delete()
        .eq("teacher_id", effectiveTeacherKey)
        .eq("class_grade", gradeLabel)
        .eq("subject", subjectInfo.slug)
        .eq("quarter", quarter)
        .eq("test_source", testSource);
      if (byScopeErr && !dbDeleteError) {
        dbDeleteError = byScopeErr.message;
      }
    } catch (err: any) {
      dbDeleteError = err?.message || "белгисиз ката";
    }

    setClearingTable(false);
    setStatusMsg(
      dbDeleteError
        ? `Базадан өчүрүүдө ката: ${dbDeleteError}`
        : t.tableClearedMsg
    );
  };

  const handleSelectQuarter = (nextQuarter: number) => {
    setQuarter(nextQuarter);
    setEditingQuestionId(null);
    setStudentStarted(false);
    setStudentSummary(null);
    if (!isStudentLink) {
      setShowTestForm(false);
    }
    setStudentAnswers({});
    setUnansweredIds([]);
    setStatusMsg(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("quarter", String(nextQuarter));
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleSwitchTestSource = (nextSource: "base" | "teacher") => {
    if (nextSource === "teacher") {
      if (testSource === "teacher" && !isStudentLink) {
        setShowTeacherList((prev) => !prev);
      } else if (!isStudentLink) {
        setShowTeacherList(true);
      }
    } else {
      setShowTeacherList(false);
    }

    setTestSource(nextSource);
    setStudentStarted(false);
    setStudentSummary(null);
    setStudentAnswers({});
    setUnansweredIds([]);
    setStatusMsg(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("mode", nextSource);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleStartEditQuestion = (tq: QuarterQuestionItem) => {
    setEditingQuestionId(tq.id);
    setAddModeTab("single");
    setShowAddForm(true);
    setCustomTopic(tq.sectionTitle || "");
    setCustomQuestionText(tq.questionText || "");
    setCustomOptions([
      tq.options?.[0] ?? "",
      tq.options?.[1] ?? "",
      tq.options?.[2] ?? "",
      tq.options?.[3] ?? "",
    ]);
    setCustomCorrectIndex(Number(tq.correctIndex ?? 0));
    setStatusMsg(null);
  };

  const handleCancelEditQuestion = () => {
    setEditingQuestionId(null);
    setCustomTopic("");
    setCustomQuestionText("");
    setCustomOptions(["", "", "", ""]);
    setCustomCorrectIndex(0);
  };

  const handleParseBulkQuestions = () => {
    if (!bulkRawText.trim()) {
      setStatusMsg(t.bulkEmptyErr);
      return;
    }
    const parsed = parseBulkQuestionsText(bulkRawText, bulkTopic, lang);
    setBulkPreview(parsed);
    if (parsed.length === 0) {
      setStatusMsg(t.bulkNoneParsedErr);
    } else {
      setStatusMsg(null);
    }
  };

  const handleSaveBulkQuestions = async () => {
    const drafts =
      bulkPreview.length > 0
        ? bulkPreview
        : parseBulkQuestionsText(bulkRawText, bulkTopic, lang);

    if (drafts.length === 0) {
      setStatusMsg(
        bulkRawText.trim() ? t.bulkNoneParsedErr : t.bulkEmptyErr
      );
      return;
    }

    setBulkSaving(true);
    try {
      const ownerKey =
        teacherKey && teacherKey !== "pending-teacher"
          ? teacherKey
          : await resolveTeacherAccountKey();
      setTeacherKey(ownerKey);

      const now = new Date();
      const expiresAt = new Date(now.getTime() + FORTY_EIGHT_HOURS_MS);
      const baseTime = Date.now();

      const newItems: QuarterQuestionItem[] = drafts.map((d, idx) => ({
        id: `tq-${(baseTime + idx).toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        teacherId: ownerKey,
        quarter,
        sectionTitle: d.sectionTitle,
        questionNumber: teacherQuestions.length + idx + 1,
        questionText: d.questionText,
        options: d.options,
        correctIndex: d.correctIndex,
        isTeacherCustom: true,
        createdAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      }));

      const nextList = [...teacherQuestions, ...newItems].map((item, i) => ({
        ...item,
        questionNumber: i + 1,
      }));

      setTeacherQuestions(nextList);
      if (typeof window !== "undefined") {
        try {
          const mobileStorageKey = `bilim_quarter_teacher_qs_48h:${ownerKey}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${lang}`;
          window.localStorage.setItem(
            mobileStorageKey,
            JSON.stringify(nextList)
          );
        } catch {
          // ignore
        }
      }

      let dbErrText: string | null = null;
      try {
        const { error: insertErr } = await supabase
          .from("quarter_teacher_questions")
          .upsert(
            newItems.map((item) => ({
              id: item.id,
              teacher_id: ownerKey,
              class_grade: gradeLabel,
              subject: subjectInfo.slug,
              quarter: item.quarter,
              lang,
              section_title: item.sectionTitle,
              question_text: item.questionText,
              options: item.options,
              correct_index: item.correctIndex,
              created_at: item.createdAt,
              expires_at: item.expiresAt,
            })),
            { onConflict: "id" }
          );
        if (insertErr) dbErrText = insertErr.message;
      } catch (err: any) {
        dbErrText = err?.message || "белгисиз ката";
      }

      setBulkRawText("");
      setBulkTopic("");
      setBulkPreview([]);
      setTestSource("teacher");
      setShowTeacherList(true);
      setStatusMsg(
        dbErrText
          ? `${t.bulkAddedPrefix} ${newItems.length} ${t.questionsUnit} (түзмөктө сакталды; база катасы: ${dbErrText})`
          : `${t.bulkAddedPrefix} ${newItems.length} ${t.questionsUnit}. ${t.customQAdded}`
      );
    } finally {
      setBulkSaving(false);
    }
  };

  const handleAddTeacherQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const qText = cleanQuestionDisplayText(customQuestionText);
    const cleanOpts = customOptions.map(
      (o, idx) => o.trim() || `${t.optLabel} ${String.fromCharCode(65 + idx)}`
    );

    if (!qText) {
      setStatusMsg(t.fillQuestionErr);
      return;
    }

    const ownerKey =
      teacherKey && teacherKey !== "pending-teacher"
        ? teacherKey
        : await resolveTeacherAccountKey();
    setTeacherKey(ownerKey);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + FORTY_EIGHT_HOURS_MS);
    const topicLabel = customTopic.trim();
    const mobileStorageKey = `bilim_quarter_teacher_qs_48h:${ownerKey}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${lang}`;

    if (editingQuestionId) {
      const targetExisting = teacherQuestions.find(
        (item) => item.id === editingQuestionId
      );
      const updatedItem: QuarterQuestionItem = {
        id: editingQuestionId,
        teacherId: ownerKey,
        quarter,
        sectionTitle: topicLabel,
        questionNumber: targetExisting?.questionNumber ?? 1,
        questionText: qText,
        options: cleanOpts,
        correctIndex: customCorrectIndex,
        isTeacherCustom: true,
        createdAt: targetExisting?.createdAt ?? now.toISOString(),
        expiresAt: targetExisting?.expiresAt ?? expiresAt.toISOString(),
      };

      const nextList = teacherQuestions
        .map((item) => (item.id === editingQuestionId ? updatedItem : item))
        .map((item, i) => ({ ...item, questionNumber: i + 1 }));

      setTeacherQuestions(nextList);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            mobileStorageKey,
            JSON.stringify(nextList)
          );
        } catch {
          // ignore
        }
      }

      let dbErrText: string | null = null;
      try {
        const { error: updErr } = await supabase
          .from("quarter_teacher_questions")
          .update({
            section_title: topicLabel,
            question_text: updatedItem.questionText,
            options: updatedItem.options,
            correct_index: updatedItem.correctIndex,
          })
          .eq("id", editingQuestionId)
          .eq("teacher_id", ownerKey);
        if (updErr) dbErrText = updErr.message;
      } catch (err: any) {
        dbErrText = err?.message || "белгисиз ката";
      }

      setEditingQuestionId(null);
      setCustomTopic("");
      setCustomQuestionText("");
      setCustomOptions(["", "", "", ""]);
      setCustomCorrectIndex(0);
      setTestSource("teacher");
      setShowTeacherList(true);
      setStatusMsg(
        dbErrText
          ? `Түзмөктө жаңыланды; база катасы: ${dbErrText}`
          : t.customQUpdated
      );
      return;
    }

    const newItem: QuarterQuestionItem = {
      id: `tq-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
      teacherId: ownerKey,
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
        window.localStorage.setItem(mobileStorageKey, JSON.stringify(nextList));
      } catch {
        // ignore
      }
    }

    let dbErrText: string | null = null;
    try {
      const { error: insErr } = await supabase
        .from("quarter_teacher_questions")
        .upsert(
          {
            id: newItem.id,
            teacher_id: ownerKey,
            class_grade: gradeLabel,
            subject: subjectInfo.slug,
            quarter: newItem.quarter,
            lang,
            section_title: topicLabel,
            question_text: newItem.questionText,
            options: newItem.options,
            correct_index: newItem.correctIndex,
            created_at: newItem.createdAt,
            expires_at: newItem.expiresAt,
          },
          { onConflict: "id" }
        );
      if (insErr) dbErrText = insErr.message;
    } catch (err: any) {
      dbErrText = err?.message || "белгисиз ката";
    }

    setCustomTopic("");
    setCustomQuestionText("");
    setCustomOptions(["", "", "", ""]);
    setCustomCorrectIndex(0);
    setTestSource("teacher");
    setShowTeacherList(true);
    setStatusMsg(
      dbErrText
        ? `Суроо түзмөктө сакталды; база катасы: ${dbErrText}`
        : t.customQAdded
    );
  };

  const handleDeleteTeacherQuestion = async (id: string) => {
    if (editingQuestionId === id) {
      handleCancelEditQuestion();
    }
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
      await supabase
        .from("quarter_teacher_questions")
        .delete()
        .eq("id", id)
        .eq("teacher_id", effectiveTeacherKey);
    } catch {
      // ignore
    }
  };

  const buildShareUrl = async (renewSession = false): Promise<string> => {
    const ownerKey = teacherKey || (await resolveTeacherAccountKey());
    if (!teacherKey) setTeacherKey(ownerKey);
    const activeSess = renewSession
      ? generateId("sess")
      : sessionId || ownerKey;
    if (renewSession) {
      setSessionId(activeSess);
    }
    const url = new URL(window.location.href);
    url.searchParams.set("quarter", String(quarter));
    url.searchParams.set("lang", lang);
    url.searchParams.set("limit", String(questionLimit));
    url.searchParams.set("time", String(timeLimitMinutes));
    url.searchParams.set("mode", testSource);
    url.searchParams.set("teacher", ownerKey);
    url.searchParams.set("session", activeSess);
    url.searchParams.set("student", "1");
    return url.toString();
  };

  const handleCopyShareLink = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = await buildShareUrl(false);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMsg(t.linkCopied);
    } catch {
      setStatusMsg(shareUrl);
    }
  };

  const handleRenewShareLink = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = await buildShareUrl(true);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMsg(t.linkRenewed);
    } catch {
      setStatusMsg(shareUrl);
    }
  };

  const rawPool = testSource === "teacher" ? teacherQuestions : baseQuestions;
  const currentPool = useMemo(
    () => rawPool.slice(0, questionLimit),
    [rawPool, questionLimit]
  );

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
        const accountLock = `bilim_qtest_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${accountKey}`;
        const deviceLock = `bilim_qtest_dev_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${deviceId}`;
        if (
          window.localStorage.getItem(accountLock) ||
          window.localStorage.getItem(deviceLock)
        ) {
          return true;
        }
      }
      return false;
    },
    [
      submissions,
      effectiveTeacherKey,
      effectiveSessionId,
      gradeLabel,
      subjectInfo.slug,
      quarter,
      testSource,
    ]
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
    deadlineRef.current = null;
    activeStudentNameRef.current = clean;
    setStudentSummary(null);
    const seed = `q${quarter}__${testSource}__${deviceId}__${accountKey}__${Date.now()}`;
    setStudentQuestions(personalizeQuestionsForStudent(currentPool, seed));
    setStudentAnswers({});
    setUnansweredIds([]);
    setRemainingSeconds(Math.max(1, timeLimitMinutes) * 60);
    setStudentStarted(true);
    setStatusMsg(null);
  };

  const finalizeQuarterSubmission = useCallback(
    async (
      autoClosed = false,
      closeReason?: string | null,
      requireAllAnswered = false
    ) => {
      const clean = (studentName || activeStudentNameRef.current).trim();
      if (!clean) return;
      const accountKey = clean.toLowerCase().replace(/\s+/g, "_");
      const deviceId = getOrCreateDeviceId();
      if (hasAlreadySubmitted(accountKey, clean, deviceId)) {
        setStudentStarted(false);
        return;
      }

      const qs = studentQuestions.length > 0 ? studentQuestions : currentPool;

      if (requireAllAnswered) {
        const missing = qs
          .map((q, idx) => ({ q, num: idx + 1 }))
          .filter(({ q }) => studentAnswers[q.id] === undefined);

        if (missing.length > 0) {
          setUnansweredIds(missing.map((m) => m.q.id));
          const numsText = missing.map((m) => `${m.num}`).join(", ");
          setStatusMsg(`${t.unansweredAlertPrefix} ${numsText}`);
          const firstEl = questionCardRefs.current[missing[0].q.id];
          if (firstEl) {
            firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          return;
        }
      }

      setSubmitting(true);
      let score = 0;

      qs.forEach((q) => {
        if (studentAnswers[q.id] === q.correctIndex) {
          score += 1;
        }
      });

      const maxScore = qs.length || 1;
      const wrongCount = Math.max(0, maxScore - score);
      const percent = Math.round((score / maxScore) * 1000) / 10;
      const gInfo = getQuarterGrade(percent, lang);

      const reasonLower = (closeReason || "").toLowerCase();
      const timeExpired =
        reasonLower.includes("убакыт бүттү") ||
        reasonLower.includes("время вышло") ||
        reasonLower.includes("time");

      const resolvedReason = timeExpired
        ? t.timeExpiredReason
        : autoClosed
        ? closeReason ?? t.leftTabReason
        : null;

      const newRow: QuarterSubmissionRow = {
        id: `qsub-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        teacherId: effectiveTeacherKey,
        sessionId: effectiveSessionId,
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
        autoClosed,
        closeReason: resolvedReason,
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
          `bilim_qtest_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${accountKey}`,
          "1"
        );
        window.localStorage.setItem(
          `bilim_qtest_dev_lock:${effectiveTeacherKey}:${effectiveSessionId}:${gradeLabel}:${subjectInfo.slug}:q${quarter}:${testSource}:${deviceId}`,
          "1"
        );
      } catch {
        // ignore
      }

      let dbSavedMsg: string | null = null;
      try {
        const { error: insertErr } = await supabase
          .from("quarter_submissions")
          .insert({
            id: newRow.id,
            teacher_id: effectiveTeacherKey,
            session_id: effectiveSessionId,
            class_grade: gradeLabel,
            subject: subjectInfo.slug,
            quarter: newRow.quarter,
            test_source: newRow.testSource,
            lang,
            account_key: newRow.accountKey,
            device_id: newRow.deviceId,
            student_name: newRow.studentName,
            score: newRow.score,
            max_score: newRow.maxScore,
            percent: newRow.percent,
            grade_mark: newRow.gradeMark,
            level_label: newRow.levelLabel,
            auto_closed: newRow.autoClosed,
            close_reason: newRow.closeReason,
            submitted_at: newRow.submittedAt,
            delete_at: newRow.deleteAt,
          });
        if (insertErr) {
          dbSavedMsg = `Жыйынтык базага сакталган жок: ${insertErr.message}`;
        }
      } catch (err: any) {
        dbSavedMsg = `Жыйынтык базага сакталган жок: ${
          err?.message || "белгисиз"
        }`;
      }

      deadlineRef.current = null;
      activeStudentNameRef.current = "";
      setUnansweredIds([]);
      setStudentSummary({
        studentName: clean,
        score,
        wrongCount,
        maxScore,
        percent,
        gradeLabel: gInfo.label,
        autoClosed,
        timeExpired,
      });
      setSubmitting(false);
      setStudentStarted(false);
      setStudentQuestions([]);
      setStudentAnswers({});
      setStudentName("");
      setStatusMsg(timeExpired ? t.timeExpiredTitle : dbSavedMsg);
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
      t.timeExpiredReason,
      t.timeExpiredTitle,
      t.unansweredAlertPrefix,
      activeDeleteAt,
      effectiveTeacherKey,
      effectiveSessionId,
      gradeLabel,
      subjectInfo.slug,
      submissions,
      submissionsStorageKey,
    ]
  );

  const finalizeRef = useRef(finalizeQuarterSubmission);
  useEffect(() => {
    finalizeRef.current = finalizeQuarterSubmission;
  }, [finalizeQuarterSubmission]);

  useEffect(() => {
    if (!showTestForm || !studentStarted || submitting) return;

    const triggerAutoClose = () => {
      if (autoExitTriggeredRef.current) return;
      autoExitTriggeredRef.current = true;
      void finalizeRef.current(true, t.leftTabReason, false);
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
  }, [showTestForm, studentStarted, submitting, t.leftTabReason]);

  useEffect(() => {
    if (!showTestForm || !studentStarted || submitting) {
      deadlineRef.current = null;
      return;
    }

    if (!deadlineRef.current) {
      deadlineRef.current =
        Date.now() + Math.max(1, timeLimitMinutes) * 60 * 1000;
    }

    const tick = () => {
      if (!deadlineRef.current) return;
      const left = Math.max(
        0,
        Math.ceil((deadlineRef.current - Date.now()) / 1000)
      );
      setRemainingSeconds(left);

      if (left <= 0 && !autoExitTriggeredRef.current) {
        autoExitTriggeredRef.current = true;
        deadlineRef.current = null;
        void finalizeRef.current(true, UI_TEXT[lang].timeExpiredReason, false);
      }
    };

    tick();
    const interval = setInterval(tick, 500);

    return () => clearInterval(interval);
  }, [showTestForm, studentStarted, submitting, timeLimitMinutes, lang]);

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

  const handleSaveExcel = async () => {
    const todayStr = formatDotDate(new Date());
    const avgGradeLabel = getQuarterGrade(stats.avgPercent, lang).label;
    const kindText =
      testSource === "teacher" ? t.teacherKindText : t.baseKindText;

    const csvEscape = (v: string | number) =>
      `"${String(v).replace(/"/g, '""')}"`;

    const lines: string[] = [
      [t.tableTitle].map(csvEscape).join(";"),
      [
        `${t.subjectClass}: ${subjectInfo.label}, ${gradeLabel} | ${t.quarterLabel}: ${quarter}${t.quarterUnit} | ${t.testKindLabel}: ${kindText} | ${t.dateLabel}: ${todayStr}`,
      ]
        .map(csvEscape)
        .join(";"),
      [t.colNo, t.colName, t.colMax, t.colScore, t.colPercent, t.colMark]
        .map(csvEscape)
        .join(";"),
    ];

    if (submissions.length === 0) {
      lines.push(
        ["", t.emptySubmissions, "", "", "", ""].map(csvEscape).join(";")
      );
    } else {
      submissions.forEach((s, idx) => {
        const badgeText = isTimeExpiredSubmission(s)
          ? t.timeExpiredBadge
          : s.autoClosed
          ? t.autoClosedBadge
          : "";
        const nameDisplay = badgeText
          ? `${s.studentName} (${badgeText})`
          : s.studentName;
        lines.push(
          [
            idx + 1,
            nameDisplay,
            s.maxScore,
            s.score,
            `${s.percent}%`,
            getQuarterGrade(s.percent, lang).label,
          ]
            .map(csvEscape)
            .join(";")
        );
      });
    }

    lines.push(
      [
        t.avgRow,
        "",
        stats.maxScore,
        stats.avgScore,
        `${stats.avgPercent}%`,
        avgGradeLabel,
      ]
        .map(csvEscape)
        .join(";")
    );

    const blob = new Blob(["\ufeff" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cheirektik-test-${gradeLabel}-${subjectInfo.slug}-q${quarter}-${testSource}.csv`;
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
      try {
        await supabase
          .from("quarter_submissions")
          .update({ delete_at: deleteAtIso })
          .eq("teacher_id", effectiveTeacherKey)
          .eq("class_grade", gradeLabel)
          .eq("subject", subjectInfo.slug)
          .eq("quarter", quarter)
          .eq("test_source", testSource);
      } catch {
        // ignore if table not created yet
      }
    }
    setStatusMsg(t.excelSavedDelete15m);
  };

  const handleSavePng = () => {
    setExportingImg(true);
    try {
      const width = 1140;
      const rowH = 38;
      const height = 230 + Math.max(1, submissions.length) * rowH;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#0f766e";
      ctx.font = 'bold 22px "Noto Sans", "Segoe UI", Arial, sans-serif';
      ctx.fillText(
        `${t.tableTitle} — ${gradeLabel}, ${subjectInfo.label} (${quarter}${t.quarterUnit})`,
        30,
        44
      );

      ctx.fillStyle = "#334155";
      ctx.font = 'bold 14px "Noto Sans", "Segoe UI", Arial, sans-serif';
      ctx.fillText(
        `${t.dateLabel}: ${formatDotDate(new Date())} | ${t.qualityLabel}: ${
          stats.qualityRate
        }% | ${t.passLabel}: ${stats.passRate}%`,
        30,
        74
      );

      const cols = [
        { x: 30, w: 60, label: t.colNo, align: "center" as const },
        { x: 90, w: 390, label: t.colName, align: "left" as const },
        { x: 480, w: 130, label: t.colMax, align: "center" as const },
        { x: 610, w: 130, label: t.colScore, align: "center" as const },
        { x: 740, w: 130, label: t.colPercent, align: "center" as const },
        { x: 870, w: 240, label: t.colMark, align: "left" as const },
      ];

      let y = 110;
      cols.forEach((col) => {
        ctx.fillStyle = "#0f766e";
        ctx.fillRect(col.x, y, col.w, rowH);
        ctx.strokeStyle = "#cbd5e1";
        ctx.strokeRect(col.x, y, col.w, rowH);

        ctx.fillStyle = "#ffffff";
        ctx.font = 'bold 13px "Noto Sans", "Segoe UI", Arial, sans-serif';
        const textX = col.align === "center" ? col.x + col.w / 2 : col.x + 10;
        ctx.textAlign = col.align;
        ctx.fillText(col.label, textX, y + 24);
      });

      y += rowH;
      submissions.forEach((s, idx) => {
        const bg = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
        const badgeText = isTimeExpiredSubmission(s)
          ? t.timeExpiredBadge
          : s.autoClosed
          ? t.autoClosedBadge
          : "";
        const rowValues = [
          String(idx + 1),
          badgeText ? `${s.studentName} (${badgeText})` : s.studentName,
          String(s.maxScore),
          String(s.score),
          `${s.percent}%`,
          getQuarterGrade(s.percent, lang).label,
        ];

        cols.forEach((col, cIdx) => {
          ctx.fillStyle = bg;
          ctx.fillRect(col.x, y, col.w, rowH);
          ctx.strokeStyle = "#cbd5e1";
          ctx.strokeRect(col.x, y, col.w, rowH);

          ctx.fillStyle = cIdx === 3 ? "#0f766e" : "#0f172a";
          ctx.font =
            cIdx === 1 || cIdx === 3
              ? 'bold 13px "Noto Sans", "Segoe UI", Arial, sans-serif'
              : '13px "Noto Sans", "Segoe UI", Arial, sans-serif';
          const textX = col.align === "center" ? col.x + col.w / 2 : col.x + 10;
          ctx.textAlign = col.align;
          ctx.fillText(rowValues[cIdx], textX, y + 24);
        });
        y += rowH;
      });

      ctx.textAlign = "left";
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
    <div
      style={KYRGYZ_FONT_STYLE}
      className="min-h-screen bg-slate-100 px-3 py-5 text-slate-900 sm:px-6 lg:px-8"
    >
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
              <span className="rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-800">
                ⏱ {timeLimitMinutes} {t.timeUnit}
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
                onClick={() => void loadQuarterData()}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.refresh}
              </button>
              <button
                type="button"
                onClick={() => void handleSaveExcel()}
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
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-900">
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
                    onClick={() => {
                      if (showAddForm) handleCancelEditQuestion();
                      setShowAddForm((prev) => !prev);
                    }}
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

                  <button
                    type="button"
                    onClick={() => void handleRenewShareLink()}
                    className="rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-xs font-extrabold text-teal-900 hover:bg-teal-100 cursor-pointer"
                  >
                    {t.renewLinkBtn}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-slate-600">
                      {t.qLimitLabel}:
                    </label>
                    <select
                      value={questionLimit}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setQuestionLimit(val);
                        if (typeof window !== "undefined") {
                          const url = new URL(window.location.href);
                          url.searchParams.set("limit", String(val));
                          window.history.replaceState({}, "", url.toString());
                        }
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      {[10, 15, 20, 25, 30, 35, 40].map((num) => (
                        <option key={num} value={num}>
                          {num} {t.questionsUnit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-slate-600">
                      {t.timeLimitLabel}:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={timeLimitMinutes}
                      onChange={(e) => {
                        const val = Math.max(
                          1,
                          Math.min(240, Number(e.target.value) || 20)
                        );
                        setTimeLimitMinutes(val);
                        setRemainingSeconds(val * 60);
                        if (typeof window !== "undefined") {
                          const url = new URL(window.location.href);
                          url.searchParams.set("time", String(val));
                          window.history.replaceState({}, "", url.toString());
                        }
                      }}
                      className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                    />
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
              </div>
            </>
          )}

          {!isStudentLink && testSource === "teacher" && showTeacherList && !showAddForm && (
            <div className="mt-5 rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-4 sm:p-5">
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
                          {formatRemaining48h(tq.expiresAt, lang)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStartEditQuestion(tq)}
                          className="rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                          {t.editQBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTeacherQuestion(tq.id)}
                          className="rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          {t.deleteQBtn}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!isStudentLink && showAddForm && (
            <div className="mt-5 rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-amber-950">
                    {editingQuestionId ? t.editPanelTitle : t.addPanelTitle}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-amber-900">
                    {t.addPanelNote}
                  </p>
                </div>

                {!editingQuestionId && (
                  <div className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setAddModeTab("single")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                        addModeTab === "single"
                          ? "bg-amber-600 text-white"
                          : "text-slate-700 hover:bg-amber-50"
                      }`}
                    >
                      {t.singleAddTabBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddModeTab("bulk")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                        addModeTab === "bulk"
                          ? "bg-teal-700 text-white"
                          : "text-slate-700 hover:bg-teal-50"
                      }`}
                    >
                      {t.bulkAddTabBtn}
                    </button>
                  </div>
                )}
              </div>

              {addModeTab === "bulk" && !editingQuestionId ? (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-800">
                      {t.bulkTopicLabel}
                    </label>
                    <input
                      type="text"
                      value={bulkTopic}
                      onChange={(e) => setBulkTopic(e.target.value)}
                      placeholder={t.topicPlaceholder}
                      autoCapitalize="sentences"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-800">
                      {t.bulkTextLabel}
                    </label>
                    <textarea
                      rows={9}
                      value={bulkRawText}
                      onChange={(e) => {
                        setBulkRawText(e.target.value);
                        if (bulkPreview.length > 0) setBulkPreview([]);
                      }}
                      placeholder={t.bulkPlaceholder}
                      autoCapitalize="sentences"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleParseBulkQuestions}
                      className="rounded-xl border border-teal-700 bg-teal-50 px-4 py-2.5 text-xs font-extrabold text-teal-900 hover:bg-teal-100 cursor-pointer"
                    >
                      {t.bulkParseBtn}
                    </button>
                    <button
                      type="button"
                      disabled={bulkSaving}
                      onClick={() => void handleSaveBulkQuestions()}
                      className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                    >
                      {bulkSaving ? t.bulkSavingBtn : t.bulkSaveBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBulkRawText("");
                        setBulkTopic("");
                        setBulkPreview([]);
                        setStatusMsg(null);
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {t.bulkClearBtn}
                    </button>
                  </div>

                  {bulkPreview.length > 0 && (
                    <div className="rounded-xl border border-teal-200 bg-white p-3.5">
                      <div className="text-xs font-extrabold text-teal-900">
                        {t.bulkPreviewTitle} ({bulkPreview.length})
                      </div>
                      <div className="mt-2 space-y-2">
                        {bulkPreview.map((item, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                          >
                            <div className="font-bold text-slate-900">
                              {i + 1}. {item.questionText}{" "}
                              <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
                                {t.correctOptLabel}:{" "}
                                {String.fromCharCode(65 + item.correctIndex)}
                              </span>
                            </div>
                            <div className="mt-1 grid grid-cols-1 gap-1 text-[11px] text-slate-700 sm:grid-cols-2">
                              {item.options.map((opt, oIdx) => (
                                <div key={oIdx}>
                                  {String.fromCharCode(65 + oIdx)}) {opt}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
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
                      autoCapitalize="sentences"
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
                      autoCapitalize="sentences"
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
                          autoCapitalize="sentences"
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

                    <div className="flex flex-wrap items-center gap-2">
                      {editingQuestionId && (
                        <button
                          type="button"
                          onClick={handleCancelEditQuestion}
                          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {t.cancelEditBtn}
                        </button>
                      )}
                      <button
                        type="submit"
                        className="rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        {editingQuestionId
                          ? t.updateCustomQBtn
                          : t.saveCustomQBtn}
                      </button>
                    </div>
                  </div>
                </form>
              )}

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
                            {formatRemaining48h(tq.expiresAt, lang)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEditQuestion(tq)}
                            className="rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                          >
                            {t.editQBtn}
                          </button>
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
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {showTestForm && (
            <div className="rounded-2xl border border-teal-200 bg-white p-6 sm:p-10 shadow-sm">
              {studentSummary ? (
                <div className="mx-auto max-w-2xl rounded-2xl border border-teal-200 bg-white px-6 py-8 text-center shadow-xs sm:px-10">
                  <div
                    className={`text-lg font-extrabold sm:text-xl ${
                      studentSummary.timeExpired
                        ? "text-rose-700"
                        : "text-teal-800"
                    }`}
                  >
                    {studentSummary.timeExpired
                      ? t.timeExpiredTitle
                      : t.resultCardTitle}
                  </div>
                  <div className="mt-2 text-sm font-bold text-slate-800">
                    {studentSummary.studentName}
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl bg-teal-50/70 p-4 sm:grid-cols-3">
                    <div className="rounded-xl bg-white/80 px-3 py-3">
                      <div className="text-xs font-bold text-slate-600">
                        {t.yourScoreLabel}
                      </div>
                      <div className="mt-1 text-2xl font-extrabold text-slate-900 whitespace-nowrap">
                        {studentSummary.score} / {studentSummary.maxScore}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/80 px-3 py-3">
                      <div className="text-xs font-bold text-slate-600">
                        {t.yourPercentLabel}
                      </div>
                      <div className="mt-1 text-2xl font-extrabold text-slate-900 whitespace-nowrap">
                        {studentSummary.percent}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/80 px-3 py-3">
                      <div className="text-xs font-bold text-slate-600">
                        {t.yourMarkLabel}
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-teal-900 leading-snug">
                        {studentSummary.gradeLabel}
                      </div>
                    </div>
                  </div>

                  {studentSummary.timeExpired && (
                    <p className="mt-3 text-xs font-extrabold text-rose-700">
                      {t.timeExpiredTitle} ({t.timeExpiredBadge})
                    </p>
                  )}
                  {!studentSummary.timeExpired && studentSummary.autoClosed && (
                    <p className="mt-3 text-xs font-bold text-rose-700">
                      {t.autoClosedNote}
                    </p>
                  )}
                </div>
              ) : !studentStarted ? (
                <div className="mx-auto max-w-md space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/50 px-3.5 py-2 text-xs font-extrabold text-teal-900">
                    <span>{t.timeLimitLabel}</span>
                    <span>
                      ⏱ {timeLimitMinutes} {t.timeUnit}
                    </span>
                  </div>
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
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-xs">
                    <span>{studentName}</span>
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          remainingSeconds <= 60
                            ? "bg-rose-100 text-rose-800"
                            : "bg-teal-50 text-teal-900"
                        }`}
                      >
                        ⏱ {t.timeLeftLabel}:{" "}
                        {formatCountdownSeconds(remainingSeconds)}
                      </span>
                      <span>
                        {t.answeredLabel}: {answeredCount} /{" "}
                        {activeQuestions.length}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950">
                    {t.stayOnTestHint}
                  </div>

                  {unansweredIds.length > 0 && (
                    <div className="rounded-xl border-2 border-rose-400 bg-rose-50 px-4 py-2.5 text-xs font-extrabold text-rose-900">
                      {t.unansweredAlertPrefix}{" "}
                      {activeQuestions
                        .map((q, idx) =>
                          unansweredIds.includes(q.id) ? `${idx + 1}` : null
                        )
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  )}

                  <div className="space-y-3">
                    {activeQuestions.map((q, qIdx) => {
                      const chosenIdx = studentAnswers[q.id];
                      const isMissing = unansweredIds.includes(q.id);
                      const cleanTitle = cleanQuestionDisplayText(q.questionText);
                      return (
                        <div
                          key={q.id}
                          ref={(el) => {
                            questionCardRefs.current[q.id] = el;
                          }}
                          className={`rounded-2xl border p-4 shadow-xs ${
                            isMissing
                              ? "border-2 border-rose-500 bg-rose-50/40"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="text-sm font-bold text-slate-900">
                              {qIdx + 1}. {cleanTitle}
                            </div>
                            {isMissing && (
                              <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
                                {t.unansweredBadge}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = chosenIdx === optIdx;
                              return (
                                <button
                                  key={`${q.id}-opt-${optIdx}`}
                                  type="button"
                                  onClick={() => {
                                    setStudentAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: optIdx,
                                    }));
                                    setUnansweredIds((prev) =>
                                      prev.filter((id) => id !== q.id)
                                    );
                                  }}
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
                    onClick={() =>
                      void finalizeQuarterSubmission(false, null, true)
                    }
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-teal-800 sm:text-xl">
                  {t.tableTitle}
                </h2>
                <button
                  type="button"
                  disabled={clearingTable || submissions.length === 0}
                  onClick={() => void handleClearTableEverywhere()}
                  className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-1.5 text-xs font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                >
                  {clearingTable ? t.clearingTable : t.clearTable}
                </button>
              </div>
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
                  </tr>
                </thead>

                <tbody>
                  {submissions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-slate-300 px-4 py-6 text-center text-xs font-semibold text-slate-500"
                      >
                        {t.emptySubmissions}
                      </td>
                    </tr>
                  ) : (
                    submissions.map((sub, idx) => {
                      const expiredByTime = isTimeExpiredSubmission(sub);
                      return (
                        <tr key={sub.id} className="even:bg-slate-50/70">
                          <td className="border border-slate-300 px-2.5 py-2 font-bold">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-300 px-3 py-2 font-bold text-slate-900">
                            <div>{sub.studentName}</div>
                            {expiredByTime ? (
                              <span className="mt-0.5 inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                                {t.timeExpiredBadge}
                              </span>
                            ) : sub.autoClosed ? (
                              <span className="mt-0.5 inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                                {t.autoClosedBadge}
                              </span>
                            ) : null}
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
                        </tr>
                      );
                    })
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
        <div
          style={KYRGYZ_FONT_STYLE}
          className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm font-bold text-slate-900"
        >
          {UI_TEXT.ky.loading}
        </div>
      }
    >
      <QuarterTestContent />
    </Suspense>
  );
}
