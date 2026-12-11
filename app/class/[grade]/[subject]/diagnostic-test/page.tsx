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
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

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

const SUBJECT_LABELS_KY: Record<string, string> = {
  math: "Математика",
  matematika: "Математика",
  algebra: "Алгебра",
  geometry: "Геометрия",
  geometriya: "Геометрия",
  kyrgyz: "Кыргыз тили",
  "kyrgyz-tili": "Кыргыз тили",
  "kyrgyz-adabiyaty": "Кыргыз адабияты",
  russian: "Орус тили",
  "orus-tili": "Орус тили",
  english: "Англис тили",
  "anglis-tili": "Англис тили",
  history: "Тарых",
  taryh: "Тарых",
  "dinderdin-onuguu-taryhy": "Диндердин өнүгүү тарыхы",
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
};

const SUBJECT_LABELS_RU: Record<string, string> = {
  math: "Математика",
  matematika: "Математика",
  algebra: "Алгебра",
  geometry: "Геометрия",
  geometriya: "Геометрия",
  kyrgyz: "Кыргызский язык",
  "kyrgyz-tili": "Кыргызский язык",
  "kyrgyz-adabiyaty": "Кыргызская литература",
  russian: "Русский язык",
  "orus-tili": "Русский язык",
  english: "Английский язык",
  "anglis-tili": "Английский язык",
  history: "История",
  taryh: "История",
  "dinderdin-onuguu-taryhy": "История развития религий",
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
    setupTitle: "1. Диагностикалык тестти баптоо жана шилтеме түзүү",
    qCountLabel: "Суроолордун саны (10–60)",
    durationLabel: "Убакыты (мүнөт)",
    langLabel: "Тесттин тили",
    enrolledLabel: "Класстагы окуучу саны",
    kyBtn: "Кыргызча",
    ruBtn: "Орусча",
    createBtn: "🔗 Тест баштоо жана шилтеме түзүү",
    creatingBtn: "Түзүлүүдө...",
    copyBtn: "Көчүрүү",
    linkCopied: "Шилтеме көчүрүлдү! Окуучуларга жөнөтсөңүз болот.",
    sessionCreated:
      "Жаңы диагностикалык тест шилтемеси түзүлдү! Маалыматтар 12 сааттан кийин автоматтык өчөт.",
    imgSaved: "Аналитикалык таблица PNG сүрөт катары сакталды.",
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
      "Азырынча бул сессия боюнча тест тапшырган окуучулар жок. Шилтемени окуучуларга жөнөтүңүз.",
    autoClosedBadge: "Чыгып кеткенде жабылды",
    noMistakes: "Ката табылган жок",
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
    qualityLabel: "Билим сапаты",
    passLabel: "Жетишүү",
    mainTopicsRepeat: "Негизги темалар боюнча кайталоо",
    levelsBreakdownPrefix: "Деңгээлдер",
    footnote:
      "Эскертүү: Билим сапаты «5» жана «4» алган окуучулардын катышкан окуучуларга болгон пайыздык катышы менен эсептелет. Сессия жана жыйынтыктар түзүлгөндөн 12 саат өткөндө автоматтык өчөт.",
  },
  ru: {
    loading: "Загрузка диагностической панели...",
    back: "← Назад",
    timeLeft: "Срок 12 часов",
    expired: "Срок истёк (удалено)",
    refresh: "↻ Обновить результаты",
    saveImg: "🖼 Сохранить фото (PNG)",
    savingImg: "Сохранение...",
    setupTitle: "1. Настройка диагностического теста и создание ссылки",
    qCountLabel: "Количество вопросов (10–60)",
    durationLabel: "Время (минуты)",
    langLabel: "Язык теста",
    enrolledLabel: "Всего учеников в классе",
    kyBtn: "Кыргызский",
    ruBtn: "Русский",
    createBtn: "🔗 Начать тест и создать ссылку",
    creatingBtn: "Создание...",
    copyBtn: "Копировать",
    linkCopied: "Ссылка скопирована! Можете отправить её ученикам.",
    sessionCreated:
      "Новая ссылка на диагностический тест создана! Данные автоматически удалятся через 12 часов.",
    imgSaved: "Аналитическая таблица сохранена как изображение PNG.",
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
      "Пока никто из учеников не прошёл тест по этой сессии. Отправьте ссылку ученикам.",
    autoClosedBadge: "Закрыто при выходе",
    noMistakes: "Ошибок нет",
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
    qualityLabel: "Качество знаний",
    passLabel: "Успеваемость",
    mainTopicsRepeat: "Повторение основных тем",
    levelsBreakdownPrefix: "Уровни",
    footnote:
      "Примечание: Качество знаний рассчитывается как процент учеников, получивших «5» и «4», от числа участвовавших. Сессия и результаты автоматически удаляются через 12 часов после создания.",
  },
} as const;

function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

export function normalizeGradeKey(rawGrade: string, lang: "ky" | "ru" = "ky"): string {
  const decoded = safeDecode(rawGrade).trim();
  const suffix = lang === "ru" ? "класс" : "класс";
  if (!decoded) return `8-${suffix}`;
  if (decoded.includes("11")) return `7-${suffix}(11)`;
  if (decoded.includes("12")) return `7-${suffix}(12)`;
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
          .split("-")
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(" ")
      : lang === "ru"
      ? "Предмет"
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
    if (percent >= 85) return { label: "Высокий («5»)", gradeMark: "5", tier: "high" };
    if (percent >= 65) return { label: "Средний («4»)", gradeMark: "4", tier: "mid" };
    if (percent >= 45) return { label: "Удовлетв. («3»)", gradeMark: "3", tier: "low" };
    return { label: "Низкий («2»)", gradeMark: "2", tier: "poor" };
  }
  if (percent >= 85) return { label: "Жогорку («5»)", gradeMark: "5", tier: "high" };
  if (percent >= 65) return { label: "Орто («4»)", gradeMark: "4", tier: "mid" };
  if (percent >= 45) return { label: "Жетиштүү («3»)", gradeMark: "3", tier: "low" };
  return { label: "Төмөн («2»)", gradeMark: "2", tier: "poor" };
}

function buildFallbackQuestions(
  gradeLabel: string,
  subjectLabel: string,
  count: number,
  lang: "ky" | "ru"
): DiagnosticQuestionItem[] {
  const sectionsKy = [
    "1-бөлүм: Негизги түшүнүктөр",
    "2-бөлүм: Темалык талдоо",
    "3-бөлүм: Практикалык колдонуу",
    "4-бөлүм: Жалпылоо жана карта/схема",
  ];
  const sectionsRu = [
    "Раздел 1: Основные понятия",
    "Раздел 2: Тематический анализ",
    "Раздел 3: Практическое применение",
    "Раздел 4: Обобщение и схемы",
  ];

  const list: DiagnosticQuestionItem[] = [];
  for (let i = 0; i < count; i++) {
    const qNum = i + 1;
    const sec =
      lang === "ru"
        ? sectionsRu[i % sectionsRu.length]
        : sectionsKy[i % sectionsKy.length];

    if (lang === "ru") {
      list.push({
        id: `fallback-${qNum}`,
        sectionTitle: sec,
        questionNumber: qNum,
        questionText: `[${gradeLabel}, ${subjectLabel}] Вопрос №${qNum} (${sec}): выберите верный вариант.`,
        options: [
          `Вариант А (основное правило №${qNum})`,
          `Вариант Б (дополнительный признак)`,
          `Вариант В (исключение из правила)`,
          `Вариант Г (неверный вариант)`,
        ],
        correctIndex: 0,
      });
    } else {
      list.push({
        id: `fallback-${qNum}`,
        sectionTitle: sec,
        questionNumber: qNum,
        questionText: `[${gradeLabel}, ${subjectLabel}] ${qNum}-суроо (${sec}): туура жоопту белгилеңиз.`,
        options: [
          `А варианты (${qNum}-негизги эреже)`,
          `Б варианты (кошумча белги)`,
          `В варианты (өзгөчөлүк учур)`,
          `Г варианты (туура эмес жооп)`,
        ],
        correctIndex: 0,
      });
    }
  }
  return list;
}

function formatRemainingTime(expiresAtIso: string, lang: "ky" | "ru"): string {
  const diff = new Date(expiresAtIso).getTime() - Date.now();
  if (diff <= 0) return UI_TEXT[lang].expired;
  const totalMins = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return lang === "ru" ? `${hrs} ч. ${mins} мин.` : `${hrs} саат ${mins} мүн.`;
}

function formatDotDate(dateObj: Date): string {
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = String(dateObj.getFullYear());
  return `${day}.${month}.${year}`;
}

function buildAdviceFromMissedString(
  localizedMissed: string,
  lang: "ky" | "ru",
  autoClosed: boolean,
  closeReason?: string | null
): string {
  const segments = localizedMissed
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  const items = segments.map((seg) => {
    const match = seg.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    const secName = match ? match[1].trim() : seg;
    const numsRaw = match ? match[2].trim() : "";
    const hasUnanswered =
      numsRaw.includes("жоопсуз") || numsRaw.includes("без ответа");
    const qNumsOnly = numsRaw
      .replace(/,?\s*(жоопсуз|без ответа):.*$/i, "")
      .trim();
    const qLabel = qNumsOnly || seg;

    if (lang === "ru") {
      const action = hasUnanswered
        ? "ответьте на пропущенные вопросы и повторите тему"
        : "повторите правило и решите похожие задания по разделу";
      return `${qLabel} («${secName}»): ${action}.`;
    }

    const kyAction = hasUnanswered
      ? "белгиленбей калган суроолорго жооп берип, теманы кайталаңыз"
      : "эрежесин кайталап, ушул бөлүмгө окшош тапшырмаларды иштеңиз";
    return `${qLabel} («${secName}»): ${kyAction}.`;
  });

  if (autoClosed) {
    return lang === "ru"
      ? `Из-за выхода с экрана (${closeReason || "выход"}) ${items.join(" ")}`
      : `Экрандан чыккандыктан (${closeReason || "чыгуу"}) ${items.join(" ")}`;
  }

  return items.join(" ");
}

function localizeSubmissionForDisplay(
  sub: DiagnosticSubmissionRow,
  lang: "ky" | "ru"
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

  if (isNoMistakeMarker) {
    return {
      levelLabel: lvl.label,
      missedSections: lang === "ru" ? "Ошибок нет" : "Ката табылган жок",
      recommendation:
        lang === "ru"
          ? sub.autoClosed
            ? "Пройдите тест заново без выхода с экрана для полного результата."
            : "Переходите к более сложным задачам и олимпиадным заданиям по курсу."
          : sub.autoClosed
          ? "Толук жыйынтык үчүн тесттен чыкпай кайра тапшырып көрүңүз."
          : "Эми татаалыраак тапшырмаларды жана олимпиадалык суроолорду аткарыңыз.",
    };
  }

  const rawRec = String(sub.recommendation || "").trim();
  const looksLikeOnlyAdvice =
    rawRec.length > 0 &&
    !rawRec.includes("Туура белгиленген суроолор") &&
    !rawRec.includes("Верно выполнены вопросы") &&
    (lang === "ru"
      ? /[а-яА-ЯёЁ]/.test(rawRec) && !rawRec.includes("бөлүмүндөгү")
      : /[өүңӨҮҢ]/.test(rawRec) ||
        rawRec.includes("бөлүмүндөгү") ||
        rawRec.includes("суроолорго"));

  return {
    levelLabel: lvl.label,
    missedSections: rawMissed,
    recommendation: looksLikeOnlyAdvice
      ? rawRec
      : buildAdviceFromMissedString(
          rawMissed,
          lang,
          sub.autoClosed,
          sub.closeReason
        ),
  };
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

  const rawGrade = Array.isArray(params?.grade)
    ? String(params.grade[0] ?? "8")
    : String(params?.grade ?? "8");
  const rawSubject = Array.isArray(params?.subject)
    ? String(params.subject[0] ?? "")
    : String(params?.subject ?? "");

  const [mounted, setMounted] = useState(false);
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [durationMinutes, setDurationMinutes] = useState<number>(20);
  const [lang, setLang] = useState<"ky" | "ru">("ky");
  const [totalEnrolled, setTotalEnrolled] = useState<number>(30);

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

  useEffect(() => {
    setMounted(true);
  }, []);

  const localSessionKey = useMemo(
    () =>
      `bilim_diag_session_v2:${normalizeGradeKey(rawGrade, "ky")}:${subjectInfo.slug}`,
    [rawGrade, subjectInfo.slug]
  );

  const pruneAndLoad = useCallback(async () => {
    const nowMs = Date.now();
    const canonicalGrade = normalizeGradeKey(rawGrade, "ky");

    try {
      await supabase.rpc("cleanup_expired_diagnostics");
    } catch {
      // ignore
    }

    let activeSession: DiagnosticSessionRecord | null = null;
    try {
      const rawLocal = window.localStorage.getItem(localSessionKey);
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal) as DiagnosticSessionRecord;
        if (new Date(parsed.expiresAt).getTime() > nowMs) {
          activeSession = parsed;
        } else {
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
        .eq("class_grade", canonicalGrade)
        .eq("subject", subjectInfo.slug)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      if (sRows && sRows.length > 0) {
        const row = sRows[0];
        activeSession = {
          id: row.id,
          classGrade: row.class_grade,
          subject: row.subject,
          subjectLabel: row.subject_label,
          questionCount: row.question_count,
          durationMinutes: row.duration_minutes,
          lang: row.lang === "ru" ? "ru" : "ky",
          questions: Array.isArray(row.questions_snapshot)
            ? row.questions_snapshot
            : [],
          createdAt: row.created_at,
          expiresAt: row.expires_at,
        };
        window.localStorage.setItem(localSessionKey, JSON.stringify(activeSession));
      }
    } catch {
      // ignore
    }

    setSession(activeSession);

    if (!activeSession) {
      setSubmissions([]);
      return;
    }

    const subStorageKey = `bilim_diag_subs_v2:${activeSession.id}`;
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
  }, [rawGrade, subjectInfo.slug, localSessionKey]);

  useEffect(() => {
    pruneAndLoad();
    const interval = setInterval(pruneAndLoad, 30000);
    return () => clearInterval(interval);
  }, [pruneAndLoad]);

  const handleSelectLanguage = (nextLang: "ky" | "ru") => {
    setLang(nextLang);
    setStatusMsg(null);
  };

  const handleCreateSession = async () => {
    setCreating(true);
    setStatusMsg(null);

    const canonicalGrade = normalizeGradeKey(rawGrade, "ky");
    const clampedCount = Math.max(10, Math.min(60, Number(questionCount) || 20));
    const clampedDuration = Math.max(1, Number(durationMinutes) || 15);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + TWELVE_HOURS_MS);
    const sessionId = `${subjectInfo.slug}-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;

    let selectedQuestions: DiagnosticQuestionItem[] = [];

    try {
      const { data: dbQuestions } = await supabase
        .from("diagnostic_questions")
        .select("*")
        .eq("class_grade", canonicalGrade)
        .eq("subject", subjectInfo.slug)
        .eq("lang", lang)
        .limit(clampedCount);

      if (dbQuestions && dbQuestions.length > 0) {
        selectedQuestions = dbQuestions.slice(0, clampedCount).map((q, idx) => ({
          id: q.id,
          sectionTitle:
            q.section_title || (lang === "ru" ? "Раздел 1" : "1-бөлүм"),
          questionNumber: idx + 1,
          questionText: q.question_text,
          options: Array.isArray(q.options) ? q.options : [],
          correctIndex: Number(q.correct_index) || 0,
        }));
      }
    } catch {
      // fallback below
    }

    if (selectedQuestions.length < clampedCount) {
      const extra = buildFallbackQuestions(
        gradeLabel,
        subjectInfo.label,
        clampedCount - selectedQuestions.length,
        lang
      ).map((item, idx) => ({
        ...item,
        questionNumber: selectedQuestions.length + idx + 1,
      }));
      selectedQuestions = [...selectedQuestions, ...extra];
    }

    const newSession: DiagnosticSessionRecord = {
      id: sessionId,
      classGrade: canonicalGrade,
      subject: subjectInfo.slug,
      subjectLabel: subjectInfo.label,
      questionCount: clampedCount,
      durationMinutes: clampedDuration,
      lang,
      questions: selectedQuestions,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };

    try {
      await supabase.from("diagnostic_sessions").insert({
        id: newSession.id,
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
    } catch {
      // ignore
    }

    window.localStorage.setItem(localSessionKey, JSON.stringify(newSession));
    window.localStorage.setItem(
      `bilim_diag_session_lookup:${newSession.id}`,
      JSON.stringify(newSession)
    );
    window.localStorage.removeItem(`bilim_diag_subs_v2:${newSession.id}`);

    setSession(newSession);
    setSubmissions([]);
    setCreating(false);
    setStatusMsg(t.sessionCreated);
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
        ? Math.round((submissions.reduce((a, b) => a + b.score, 0) / count) * 100) /
          100
        : 0;
    const avgPercent =
      count > 0
        ? Math.round((submissions.reduce((a, b) => a + b.percent, 0) / count) * 10) /
          10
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
      count > 0 ? Math.round(((count5 + count4 + count3) / count) * 1000) / 10 : 0;

    const pct = (n: number) =>
      count > 0 ? Math.round((n / count) * 1000) / 10 : 0;

    const secMap = new Map<string, number>();
    for (const s of submissions) {
      const disp = localizeSubmissionForDisplay(s, lang);
      if (
        disp.missedSections.toLowerCase().includes("ката табылган жок") ||
        disp.missedSections.toLowerCase().includes("ошибок нет")
      ) {
        continue;
      }
      for (const part of disp.missedSections
        .split(";")
        .map((x) => x.replace(/\(№[^)]*\)/g, "").trim())
        .filter(Boolean)) {
        secMap.set(part, (secMap.get(part) || 0) + 1);
      }
    }

    const topMissed = Array.from(secMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(
        ([sec, n]) =>
          `${sec} (${Math.round((n / Math.max(1, count)) * 100)}% ${t.errorFreqSuffix})`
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
  }, [session, questionCount, submissions, totalEnrolled, lang, t.errorFreqSuffix]);

  const activeQCount = session?.questionCount || questionCount;
  const activeDuration = session?.durationMinutes || durationMinutes;
  const sessionDateText = useMemo(() => {
    if (!mounted) return "";
    if (session?.createdAt) {
      return formatDotDate(new Date(session.createdAt));
    }
    return formatDotDate(new Date());
  }, [mounted, session?.createdAt]);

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

      // 8 тилкенин туурасы (жалпысы 1848px)
      const colWidths = [
        52,  // 0: №
        210, // 1: Окуучунун аты-жөнү
        115, // 2: Жалпы упай
        115, // 3: Алган упайы
        110, // 4: Пайызы (%)
        165, // 5: Билим деңгээли
        470, // 6: Ката кетирген бөлүмү жана суроолору (№)
        619, // 7: Жекече кеңештер жана сунуштар
      ];

      type TableRowSpec = {
        cells: { colSpan: number; text: string; bg?: string; bold?: boolean; color?: string }[];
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
          const disp = localizeSubmissionForDisplay(sub, lang);
          const rowBg = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
          const nameText = sub.autoClosed
            ? `${sub.studentName} [${t.autoClosedBadge}${sub.closeReason ? `: ${sub.closeReason}` : ""}]`
            : sub.studentName;

          rows.push({
            cells: [
              { colSpan: 1, text: String(idx + 1), bg: rowBg, bold: true, color: "#0f172a" },
              { colSpan: 1, text: nameText, bg: rowBg, bold: true, color: "#0f172a" },
              { colSpan: 1, text: String(sub.maxScore), bg: rowBg, bold: false, color: "#1e293b" },
              { colSpan: 1, text: String(sub.score), bg: rowBg, bold: true, color: "#1e3a8a" },
              { colSpan: 1, text: `${sub.percent}%`, bg: rowBg, bold: true, color: "#0f172a" },
              { colSpan: 1, text: disp.levelLabel, bg: rowBg, bold: true, color: "#0f172a" },
              { colSpan: 1, text: disp.missedSections, bg: rowBg, bold: false, color: "#334155" },
              { colSpan: 1, text: disp.recommendation, bg: rowBg, bold: false, color: "#334155" },
            ],
          });
        });
      }

      // 1. Орточо көрсөткүч сабы
      rows.push({
        cells: [
          { colSpan: 2, text: t.avgRow, bg: "#eff6ff", bold: true, color: "#0f172a" },
          { colSpan: 1, text: String(analytics.maxScore), bg: "#eff6ff", bold: true, color: "#0f172a" },
          { colSpan: 1, text: String(analytics.avgScore), bg: "#eff6ff", bold: true, color: "#1e3a8a" },
          { colSpan: 1, text: `${analytics.avgPercent}%`, bg: "#eff6ff", bold: true, color: "#0f172a" },
          { colSpan: 1, text: analytics.classLevel.label, bg: "#eff6ff", bold: true, color: "#0f172a" },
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
          { colSpan: 1, text: t.avgAdvice, bg: "#eff6ff", bold: false, color: "#1e293b" },
        ],
      });

      // 2. Ката кетирилген бөлүмдөр сабы
      rows.push({
        cells: [
          { colSpan: 2, text: t.missedRow, bg: "#fffbeb", bold: true, color: "#0f172a" },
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
          { colSpan: 1, text: t.missedAdvice, bg: "#fffbeb", bold: false, color: "#1e293b" },
        ],
      });

      // 3. Билим сапаты сабы
      rows.push({
        cells: [
          { colSpan: 2, text: t.qualityRow, bg: "#ecfdf5", bold: true, color: "#0f172a" },
          {
            colSpan: 4,
            text: `${t.qualityLabel}: ${analytics.qualityRate}% • ${t.passLabel}: ${analytics.passRate}%`,
            bg: "#ecfdf5",
            bold: true,
            color: "#0f172a",
          },
          { colSpan: 1, text: t.mainTopicsRepeat, bg: "#ecfdf5", bold: true, color: "#0f172a" },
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

      // Башлык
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
      const metaLine = `${t.subjectClass}: ${subjectInfo.label}, ${gradeLabel}     |     ${t.testTypeLabel}: ${t.testTypePrefix} (${activeQCount} ${t.questionsUnit}, ${analytics.maxScore} ${t.pointsUnit}, ${activeDuration} ${t.minutesUnit})     |     ${t.dateLabel}: ${sessionDateText || formatDotDate(new Date())}`;
      ctx.fillText(metaLine, padX, 88);

      const tableStartY = 112;

      // Топ группа башлыгы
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

      // 8 тилке башлыгы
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

      // Саптарды тартуу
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

      // Эскертүү сабы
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
      setStatusMsg(t.imgSaved);
    } finally {
      setExportingImg(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-3 py-5 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                router.push(`/class/${encodeURIComponent(rawGrade)}/${rawSubject}`)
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
                  setDurationMinutes(Math.max(1, Number(e.target.value) || 15))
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
            <button
              type="button"
              disabled={creating}
              onClick={handleCreateSession}
              className="rounded-xl bg-[#1b4f8c] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#153e70] disabled:opacity-50 cursor-pointer"
            >
              {creating ? t.creatingBtn : t.createBtn}
            </button>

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
                <strong>{t.subjectClass}:</strong> {subjectInfo.label}, {gradeLabel}
              </span>
              <span>
                <strong>{t.testTypeLabel}:</strong> {t.testTypePrefix} ({activeQCount}{" "}
                {t.questionsUnit}, {analytics.maxScore} {t.pointsUnit}, {activeDuration}{" "}
                {t.minutesUnit})
              </span>
              <span>
                <strong>{t.dateLabel}:</strong> <strong>{sessionDateText}</strong>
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
                    const disp = localizeSubmissionForDisplay(sub, lang);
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
                  <td colSpan={2} className="border border-slate-300 px-3 py-2">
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
