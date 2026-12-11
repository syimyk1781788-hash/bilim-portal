"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
);

const subjectNames: Record<string, string> = {
  math: "Математика",
  matematika: "Математика",
  "kyrgyz-language": "Кыргыз тили",
  "kyrgyz-tili": "Кыргыз тили",
  kyrgyz_tili: "Кыргыз тили",
  "kyrgyz-literature": "Кыргыз адабияты",
  "kyrgyz-adabiyaty": "Кыргыз адабияты",
  kyrgyz_adabiyaty: "Кыргыз адабияты",
  history: "Тарых",
  tarykh: "Тарых",
  tarikh: "Тарых",
  "dinderdin-onuguu-taryhy": "Диндердин өнүгүү тарыхы",
  dinderdin_onuguu_taryhy: "Диндердин өнүгүү тарыхы",
  biology: "Биология",
  biologiya: "Биология",
  geography: "География",
  geografiya: "География",
  informatics: "Информатика",
  informatika: "Информатика",
  english: "Англис тили",
  "anglis-tili": "Англис тили",
  anglis_tili: "Англис тили",
};

const STUDENT_DEVICE_ID_KEY = "quarter_test_browser_device_id";
const TEACHER_OWNER_ID_KEY = "quarter_test_teacher_owner_id";
const TEACHER_LOCAL_Q_META_KEY = "quarter_test_teacher_q_meta_v1";
const STUDENT_SAVED_NAME_KEY = "quarter_test_student_personal_name";
const STUDENT_ATTEMPTED_SESSIONS_KEY = "quarter_test_attempted_sessions";

const EXPORT_CLEANUP_DELAY_MS = 15 * 60 * 1000; // 15 мүнөт
const SAVED_PAGE_TTL_MS = 12 * 60 * 60 * 1000; // 12 саат
const TEACHER_QUESTION_TTL_MS = 12 * 60 * 60 * 1000; // Мугалимдин суроосу 12 саат сакталат
const PENDING_EXPORT_STORAGE_KEY = "quarter_test_pending_export_deletes";
const SAVED_BATCH_PAGES_STORAGE_KEY = "quarter_test_saved_result_pages_v1";

const QUESTION_COUNT_OPTIONS = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];

interface PendingDeleteEntry {
  id: string;
  deleteAfter: number;
}

interface QuestionItem {
  id: string | number;
  question: string;
  options: string[];
  correctIndex: number;
  isCustom?: boolean;
}

interface DbQuestionRow {
  id: string;
  grade: string;
  subject: string;
  quarter: number;
  question: string;
  options: string[];
  correct_index: number;
  teacher_id?: string | null;
  author_role?: string | null;
  created_at: string;
}

interface TestSession {
  id: string;
  grade: string;
  subject: string;
  quarter: number;
  join_code: string;
  duration_minutes: number;
  question_limit?: number;
  teacher_id?: string | null;
  question_ids?: string[] | null;
  is_active: boolean;
  created_at: string;
}

interface TestResult {
  id: string;
  session_id: string;
  grade: string;
  subject: string;
  quarter: number;
  student_name: string;
  student_account?: string | null;
  score: number;
  total_questions: number;
  percentage: number;
  status: string;
  violation_reason: string | null;
  submitted_at: string;
}

interface SavedResultPage {
  id: string;
  scopeKey: string;
  title: string;
  savedAt: string;
  gradeLabel: string;
  subjectTitle: string;
  quarter: number;
  results: TestResult[];
}

// Seeded PRNG (Mulberry32) — ар бир окуучу/түзмөк/сессия үчүн туруктуу, бирок башка окуучулардан айырмаланган аралаштыруу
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

// Ар бир суроонун варианттарын (А, Б, В, Г) аралаштырып, туура жооптун жаңы индексин эсептөө
function shuffleQuestionOptions(
  q: QuestionItem,
  seedString: string
): QuestionItem {
  const indexedOptions = q.options.map((text, origIdx) => ({
    text,
    isCorrect: origIdx === q.correctIndex,
  }));

  const shuffled = shuffleWithSeed(indexedOptions, `${seedString}__opt__${q.id}`);
  const newCorrectIndex = shuffled.findIndex((item) => item.isCorrect);

  return {
    ...q,
    options: shuffled.map((item) => item.text),
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : q.correctIndex,
  };
}

// Окуучуга суроолордун тартибин да, варианттардын ордун да аралаштырып даярдоо
function prepareShuffledQuestionsForStudent(
  sourceQuestions: QuestionItem[],
  seedString: string
): QuestionItem[] {
  const shuffledOrder = shuffleWithSeed(sourceQuestions, `${seedString}__q_order`);
  return shuffledOrder.map((q) => shuffleQuestionOptions(q, seedString));
}

function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server-device";
  try {
    const existing = window.localStorage.getItem(STUDENT_DEVICE_ID_KEY);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `dev_${crypto.randomUUID()}`
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(STUDENT_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return "fallback-device";
  }
}

function getOrCreateTeacherId(): string {
  if (typeof window === "undefined") return "server-teacher";
  try {
    const existing = window.localStorage.getItem(TEACHER_OWNER_ID_KEY);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `tch_${crypto.randomUUID()}`
        : `tch_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(TEACHER_OWNER_ID_KEY, generated);
    return generated;
  } catch {
    return "fallback-teacher";
  }
}

function readLocalTeacherQuestionMeta(): Record<
  string,
  { teacherId: string; createdAt: number }
> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(TEACHER_LOCAL_Q_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalTeacherQuestionMeta(
  meta: Record<string, { teacherId: string; createdAt: number }>
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TEACHER_LOCAL_Q_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

function formatDeviceTag(rawAccount?: string | null): string {
  if (!rawAccount || !rawAccount.trim()) return "—";
  const cleaned = rawAccount
    .replace(/^dev_/i, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
  return cleaned ? `DEV-${cleaned.slice(-4)}` : "—";
}

function readPendingExportDeletes(): PendingDeleteEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PENDING_EXPORT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingExportDeletes(entries: PendingDeleteEntry[]) {
  if (typeof window === "undefined") return;
  try {
    if (entries.length === 0) {
      window.localStorage.removeItem(PENDING_EXPORT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        PENDING_EXPORT_STORAGE_KEY,
        JSON.stringify(entries)
      );
    }
  } catch {
    // ignore storage errors
  }
}

function pruneExpiredSavedPages(pages: SavedResultPage[]): SavedResultPage[] {
  const cutoff = Date.now() - SAVED_PAGE_TTL_MS;
  return pages.filter((page) => {
    const ts = new Date(page.savedAt).getTime();
    return Number.isFinite(ts) && ts >= cutoff;
  });
}

function readSavedResultPages(): SavedResultPage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_BATCH_PAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validPages = pruneExpiredSavedPages(parsed);
    if (validPages.length !== parsed.length) {
      window.localStorage.setItem(
        SAVED_BATCH_PAGES_STORAGE_KEY,
        JSON.stringify(validPages)
      );
    }
    return validPages;
  } catch {
    return [];
  }
}

function writeSavedResultPages(pages: SavedResultPage[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      SAVED_BATCH_PAGES_STORAGE_KEY,
      JSON.stringify(pruneExpiredSavedPages(pages))
    );
  } catch {
    // ignore storage errors
  }
}

function hasLocalSessionAttempt(sessionId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(STUDENT_ATTEMPTED_SESSIONS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(sessionId);
  } catch {
    return false;
  }
}

function markLocalSessionAttempt(sessionId: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STUDENT_ATTEMPTED_SESSIONS_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(sessionId)) {
      list.push(sessionId);
      window.localStorage.setItem(
        STUDENT_ATTEMPTED_SESSIONS_KEY,
        JSON.stringify(list)
      );
    }
  } catch {
    // ignore storage errors
  }
}

function safeDecode(value: string): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function formatGradeDisplay(rawGrade: string): string {
  const decoded = safeDecode(rawGrade).trim();
  if (!decoded) return "";
  if (decoded === "7-класс(11)" || decoded === "7-класс(12)") {
    return decoded;
  }
  const cleaned = decoded.replace(/-класс$/i, "").trim();
  if (cleaned === "7-класс(11)" || cleaned === "7-класс(12)") {
    return cleaned;
  }
  return `${cleaned}-класс`;
}

function formatSubjectDisplay(rawSubject: string): string {
  const decoded = safeDecode(rawSubject).trim();
  if (!decoded) return "";
  const normalized = decoded.toLowerCase().replace(/\s+/g, "-");
  if (subjectNames[normalized]) {
    return subjectNames[normalized];
  }
  const withSpaces = decoded.replace(/[-_]+/g, " ").trim();
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1);
}

function generateSixDigitCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function formatClock(totalSeconds: number): string {
  const safeSec = Math.max(0, totalSeconds);
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function buildSampleQuestions(
  gradeLabel: string,
  subjectTitle: string,
  quarter: number,
  count: number
): QuestionItem[] {
  const safeCount = Math.min(60, Math.max(10, Number(count) || 10));
  const key = subjectTitle.toLowerCase();

  const baseBank: QuestionItem[] = key.includes("география")
    ? [
        {
          id: "b-1",
          question: `${gradeLabel} • ${quarter}-чейрек: Кыргызстандын эң бийик чокусу кайсы?`,
          options: ["Жеңиш чокусу", "Ленин чокусу", "Хан-Теңири", "Ала-Тоо"],
          correctIndex: 0,
        },
        {
          id: "b-2",
          question: "Жер шарындагы эң чоң океан кайсы?",
          options: [
            "Атлантика океаны",
            "Тынч океаны",
            "Инди океаны",
            "Түндүк Муз океаны",
          ],
          correctIndex: 1,
        },
        {
          id: "b-3",
          question:
            "Ысык-Көл деңиз деңгээлинен болжол менен канча метр бийиктикте жайгашкан?",
          options: ["1200 м", "1607 м", "2450 м", "3016 м"],
          correctIndex: 1,
        },
        {
          id: "b-4",
          question:
            "Атмосферанын эң төмөнкү жана аба ырайы калыптанган катмары кандай аталат?",
          options: [
            "Стратосфера",
            "Мезосфера",
            "Тропосфера",
            "Термосфера",
          ],
          correctIndex: 2,
        },
        {
          id: "b-5",
          question:
            "Картада бийиктиги бирдей чекиттерди туташтырган сызыктар эмне деп аталат?",
          options: [
            "Меридиандар",
            "Параллелдер",
            "Горизонталдар",
            "Изобаралар",
          ],
          correctIndex: 2,
        },
      ]
    : key.includes("математика")
    ? [
        {
          id: "b-1",
          question: `${gradeLabel} • ${quarter}-чейрек: 3x - 7 = 14 теңдемесинин тамырын табыңыз.`,
          options: ["x = 5", "x = 7", "x = 21", "x = 3"],
          correctIndex: 1,
        },
        {
          id: "b-2",
          question:
            "Үч бурчтуктун ички бурчтарынын суммасы канча градуска барабар?",
          options: ["90°", "180°", "270°", "360°"],
          correctIndex: 1,
        },
        {
          id: "b-3",
          question: "25% ондук бөлчөк түрүндө кандай жазылат?",
          options: ["2,5", "0,025", "0,25", "25,0"],
          correctIndex: 2,
        },
        {
          id: "b-4",
          question:
            "Тик бурчтуктун узуну 8 см, туурасы 5 см болсо, аянты канча?",
          options: ["13 см²", "26 см²", "40 см²", "80 см²"],
          correctIndex: 2,
        },
        {
          id: "b-5",
          question: "(-4) × (-6) туюнтмасынын мааниси канчага барабар?",
          options: ["-24", "-10", "10", "24"],
          correctIndex: 3,
        },
      ]
    : [
        {
          id: "b-1",
          question: `${subjectTitle} (${gradeLabel}, ${quarter}-чейрек) боюнча негизги түшүнүктү табыңыз.`,
          options: ["1-вариант", "2-вариант", "3-вариант", "4-вариант"],
          correctIndex: 0,
        },
        {
          id: "b-2",
          question: `${subjectTitle} (${quarter}-чейрек) боюнча туура аныктама кайсы?`,
          options: ["А жообу", "Б жообу", "В жообу", "Г жообу"],
          correctIndex: 1,
        },
        {
          id: "b-3",
          question: `${subjectTitle} (${gradeLabel}) боюнча практикалык суроонун жообун белгилеңиз.`,
          options: [
            "Биринчи жооп",
            "Экинчи жооп",
            "Үчүнчү жооп",
            "Төртүнчү жооп",
          ],
          correctIndex: 2,
        },
        {
          id: "b-4",
          question: `${subjectTitle} (${quarter}-чейрек) боюнча корутунду ойду тандаңыз.`,
          options: ["Вариант A", "Вариант B", "Вариант C", "Вариант D"],
          correctIndex: 0,
        },
        {
          id: "b-5",
          question: `${subjectTitle} (${gradeLabel}, ${quarter}-чейрек) боюнча текшерүү суроосуна жооп бериңиз.`,
          options: ["1-жооп", "2-жооп", "3-жооп", "4-жооп"],
          correctIndex: 3,
        },
      ];

  const list: QuestionItem[] = [];
  for (let i = 0; i < safeCount; i++) {
    const template = baseBank[i % baseBank.length];
    const cycle = Math.floor(i / baseBank.length) + 1;
    list.push({
      id: `sample-${i + 1}`,
      question:
        cycle === 1
          ? template.question
          : `${template.question} (${cycle}-вариант, №${i + 1})`,
      options: [...template.options],
      correctIndex: template.correctIndex,
    });
  }

  return list;
}

function ResultsTableBlock({
  rows,
  duplicateDeviceTags,
}: {
  rows: TestResult[];
  duplicateDeviceTags: Set<string>;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
            <th className="py-3 px-3">#</th>
            <th className="py-3 px-3">Окуучунун аты-жөнү</th>
            <th className="py-3 px-3">Туура жооп</th>
            <th className="py-3 px-3">Пайыз</th>
            <th className="py-3 px-3">Абалы</th>
            <th className="py-3 px-3">Убактысы</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, index) => {
            const isKicked = r.status !== "completed";
            const deviceTag = formatDeviceTag(r.student_account);
            const isDuplicateDevice =
              deviceTag !== "—" && duplicateDeviceTags.has(deviceTag);

            return (
              <tr
                key={r.id}
                className="border-b border-slate-100 hover:bg-slate-50/80"
              >
                <td className="py-3 px-3 font-semibold text-slate-500">
                  {index + 1}
                </td>
                <td className="py-3 px-3">
                  <div className="font-bold text-slate-900">
                    {r.student_name}
                  </div>
                  <div
                    className={`text-[11px] font-mono mt-0.5 ${
                      isDuplicateDevice
                        ? "text-amber-700 font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    {deviceTag}
                    {isDuplicateDevice ? " • бирдей түзмөк" : ""}
                  </div>
                </td>
                <td className="py-3 px-3 font-semibold">
                  {r.score} / {r.total_questions}
                </td>
                <td className="py-3 px-3 font-bold text-blue-700">
                  {r.percentage}%
                </td>
                <td className="py-3 px-3">
                  {isKicked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-800 px-2.5 py-1 text-xs font-bold">
                      ⚠️ Чыгып кетти ({r.violation_reason ?? "Эреже бузуу"})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-bold">
                      ✓ Тапшырды
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 text-xs text-slate-500">
                  {new Date(r.submitted_at).toLocaleString("ky-KG")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function QuarterTestContent() {
  const router = useRouter();
  const params = useParams<{ grade: string; subject: string }>();
  const searchParams = useSearchParams();

  const rawGrade = safeDecode(params?.grade ?? "");
  const subject = safeDecode(params?.subject ?? "");
  const quarterParam = Number(searchParams.get("quarter") ?? "1");
  const quarter = [1, 2, 3, 4].includes(quarterParam) ? quarterParam : 1;
  const isStudentMode = searchParams.get("mode") === "student";
  const linkSessionCode = (searchParams.get("session") ?? "").trim();

  const gradeLabel = formatGradeDisplay(rawGrade);
  const subjectTitle = formatSubjectDisplay(subject);
  const scopeKey = `${rawGrade}__${subject}__${quarter}`;

  const subjectHubHref = `/class/${encodeURIComponent(
    rawGrade
  )}/${encodeURIComponent(subject)}`;

  // Суроолордун саны (10–60)
  const [questionCountSetting, setQuestionCountSetting] = useState<number>(10);

  // Мугалимдин өзүнүн суроолору (12 саат сакталат, башкага аралашпайт) жана Админ суроолору (өчпөйт)
  const [teacherQuestions, setTeacherQuestions] = useState<DbQuestionRow[]>([]);
  const [adminQuestions, setAdminQuestions] = useState<DbQuestionRow[]>([]);
  const [studentSessionQuestions, setStudentSessionQuestions] = useState<
    QuestionItem[] | null
  >(null);

  // Суроо кошуу / оңдоо формасы
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );
  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Мугалимдин абалы
  const [durationMinutes, setDurationMinutes] = useState<number>(15);
  const [activeSession, setActiveSession] = useState<TestSession | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const [loadingSession, setLoadingSession] = useState(true);
  const [creatingLink, setCreatingLink] = useState(false);
  const [exportingAndClearing, setExportingAndClearing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [teacherSuccess, setTeacherSuccess] = useState<string | null>(null);

  // Сакталган жыйынтыктардын жаңы бети / архиви (12 саат сакталат)
  const [savedPages, setSavedPages] = useState<SavedResultPage[]>([]);
  const [activeSavedPageId, setActiveSavedPageId] = useState<string | null>(
    null
  );
  const [savingBatch, setSavingBatch] = useState(false);

  // Окуучунун абалы
  const [studentName, setStudentName] = useState("");
  const [studentError, setStudentError] = useState<string | null>(null);
  const [startingTest, setStartingTest] = useState(false);
  const [joinedSession, setJoinedSession] = useState<TestSession | null>(null);
  const [testStarted, setTestStarted] = useState(false);
  const [testFinished, setTestFinished] = useState(false);
  const [kickedReason, setKickedReason] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string | number, number>>({});
  const [finalSummary, setFinalSummary] = useState<{
    score: number;
    total: number;
    percentage: number;
    name: string;
  } | null>(null);

  const answersRef = useRef<Record<string | number, number>>({});
  const submittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Активдүү тестте колдонулуучу суроолор
  const questions: QuestionItem[] = useMemo(() => {
    if (isStudentMode && studentSessionQuestions) {
      return studentSessionQuestions;
    }

    if (teacherQuestions.length > 0) {
      const mapped = teacherQuestions.map((row) => ({
        id: row.id,
        question: row.question,
        options: Array.isArray(row.options) ? row.options : [],
        correctIndex: row.correct_index,
        isCustom: true,
      }));
      if (questionCountSetting > 0 && questionCountSetting < mapped.length) {
        return mapped.slice(0, questionCountSetting);
      }
      return mapped;
    }

    if (adminQuestions.length > 0) {
      const mapped = adminQuestions.map((row) => ({
        id: row.id,
        question: row.question,
        options: Array.isArray(row.options) ? row.options : [],
        correctIndex: row.correct_index,
        isCustom: true,
      }));
      if (questionCountSetting > 0 && questionCountSetting < mapped.length) {
        return mapped.slice(0, questionCountSetting);
      }
      return mapped;
    }

    const sampleTarget = questionCountSetting > 0 ? questionCountSetting : 10;
    return buildSampleQuestions(gradeLabel, subjectTitle, quarter, sampleTarget);
  }, [
    isStudentMode,
    studentSessionQuestions,
    teacherQuestions,
    adminQuestions,
    gradeLabel,
    subjectTitle,
    quarter,
    questionCountSetting,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    getOrCreateDeviceId();
    getOrCreateTeacherId();
    try {
      const savedName = window.localStorage.getItem(STUDENT_SAVED_NAME_KEY);
      if (savedName) {
        setStudentName(savedName);
      }
    } catch {
      // ignore storage errors
    }
    const allSaved = readSavedResultPages();
    const scoped = allSaved.filter((p) => p.scopeKey === scopeKey);
    setSavedPages(scoped);
    if (scoped.length > 0) {
      setActiveSavedPageId((prev) => prev ?? scoped[0].id);
    }
  }, [scopeKey]);

  const checkExistingDeviceAttempt = useCallback(
    async (sessionId: string): Promise<boolean> => {
      if (hasLocalSessionAttempt(sessionId)) {
        return true;
      }

      const deviceId = getOrCreateDeviceId();
      const { data, error } = await supabase
        .from("quarter_test_results")
        .select("id, student_account")
        .eq("session_id", sessionId);

      if (!error && Array.isArray(data)) {
        const alreadySubmitted = data.some(
          (row) =>
            typeof row.student_account === "string" &&
            row.student_account.trim() === deviceId
        );
        if (alreadySubmitted) {
          markLocalSessionAttempt(sessionId);
          return true;
        }
      }

      return false;
    },
    []
  );

  const loadQuestionsIsolated = useCallback(async () => {
    if (!rawGrade || !subject) return;

    const now = Date.now();
    const twelveHoursAgoIso = new Date(
      now - TEACHER_QUESTION_TTL_MS
    ).toISOString();
    const currentTeacherId = getOrCreateTeacherId();

    await supabase
      .from("quarter_test_questions")
      .delete()
      .eq("grade", rawGrade)
      .eq("subject", subject)
      .eq("quarter", quarter)
      .eq("author_role", "teacher")
      .lt("created_at", twelveHoursAgoIso);

    const localMeta = readLocalTeacherQuestionMeta();
    const expiredLocalIds: string[] = [];
    const cleanedMeta: Record<string, { teacherId: string; createdAt: number }> =
      {};

    Object.entries(localMeta).forEach(([qId, info]) => {
      if (now - info.createdAt >= TEACHER_QUESTION_TTL_MS) {
        expiredLocalIds.push(qId);
      } else {
        cleanedMeta[qId] = info;
      }
    });

    if (expiredLocalIds.length > 0) {
      await supabase
        .from("quarter_test_questions")
        .delete()
        .in("id", expiredLocalIds);
      writeLocalTeacherQuestionMeta(cleanedMeta);
    }

    const { data, error } = await supabase
      .from("quarter_test_questions")
      .select("*")
      .eq("grade", rawGrade)
      .eq("subject", subject)
      .eq("quarter", quarter)
      .order("created_at", { ascending: true });

    if (!error && Array.isArray(data)) {
      const rows = data as DbQuestionRow[];
      const myTeacherRows: DbQuestionRow[] = [];
      const adminRows: DbQuestionRow[] = [];

      rows.forEach((row) => {
        const localOwner = cleanedMeta[row.id]?.teacherId;
        const dbTeacherId = row.teacher_id;
        const isTeacherRole =
          row.author_role === "teacher" ||
          Boolean(dbTeacherId) ||
          Boolean(localOwner);

        if (isTeacherRole) {
          if (
            dbTeacherId === currentTeacherId ||
            localOwner === currentTeacherId
          ) {
            myTeacherRows.push(row);
          }
        } else {
          adminRows.push(row);
        }
      });

      setTeacherQuestions(myTeacherRows);
      setAdminQuestions(adminRows);
    }
  }, [rawGrade, subject, quarter]);

  const loadTeacherData = useCallback(async () => {
    if (!rawGrade || !subject) return;
    setLoadingSession(true);
    setTeacherError(null);

    await loadQuestionsIsolated();

    const now = Date.now();
    const currentTeacherId = getOrCreateTeacherId();

    const pendingAll = readPendingExportDeletes();
    const dueEntries = pendingAll.filter((item) => item.deleteAfter <= now);
    const remainingPending = pendingAll.filter((item) => item.deleteAfter > now);

    if (dueEntries.length > 0) {
      const dueIds = dueEntries.map((item) => item.id);
      await supabase.from("quarter_test_results").delete().in("id", dueIds);
    }
    writePendingExportDeletes(remainingPending);

    const twelveHoursAgo = new Date(now - 12 * 60 * 60 * 1000).toISOString();

    await supabase
      .from("quarter_test_results")
      .delete()
      .eq("grade", rawGrade)
      .eq("subject", subject)
      .eq("quarter", quarter)
      .lt("submitted_at", twelveHoursAgo);

    const { data: sessionsData, error: sErr } = await supabase
      .from("quarter_test_sessions")
      .select("*")
      .eq("grade", rawGrade)
      .eq("subject", subject)
      .eq("quarter", quarter)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(10);

    if (sErr) {
      setTeacherError("База менен байланышууда ката кетти: " + sErr.message);
      setLoadingSession(false);
      return;
    }

    const sessionsList = (sessionsData as TestSession[] | undefined) ?? [];
    const ownSession =
      sessionsList.find((s) => s.teacher_id === currentTeacherId) ??
      sessionsList[0] ??
      null;

    setActiveSession(ownSession);
    if (ownSession?.duration_minutes) {
      setDurationMinutes(
        Math.min(90, Math.max(1, ownSession.duration_minutes))
      );
    }
    if (typeof ownSession?.question_limit === "number") {
      setQuestionCountSetting(ownSession.question_limit);
    }

    const { data: resultsData, error: rErr } = await supabase
      .from("quarter_test_results")
      .select("*")
      .eq("grade", rawGrade)
      .eq("subject", subject)
      .eq("quarter", quarter)
      .order("submitted_at", { ascending: false });

    if (!rErr && resultsData) {
      setResults(resultsData);
    }

    setLoadingSession(false);
  }, [rawGrade, subject, quarter, loadQuestionsIsolated]);

  useEffect(() => {
    if (!isStudentMode) {
      loadTeacherData();
    } else {
      loadQuestionsIsolated();
      setLoadingSession(false);
    }
  }, [isStudentMode, loadTeacherData, loadQuestionsIsolated]);

  useEffect(() => {
    if (isStudentMode) return;

    const timer = window.setInterval(async () => {
      const now = Date.now();
      const pendingAll = readPendingExportDeletes();
      const due = pendingAll.filter((item) => item.deleteAfter <= now);
      if (due.length > 0) {
        const dueIds = due.map((item) => item.id);
        await supabase.from("quarter_test_results").delete().in("id", dueIds);
        writePendingExportDeletes(
          pendingAll.filter((item) => item.deleteAfter > now)
        );
        setResults((prev) => prev.filter((r) => !dueIds.includes(r.id)));
      }

      const allSaved = readSavedResultPages();
      const scopedSaved = allSaved.filter((p) => p.scopeKey === scopeKey);
      setSavedPages(scopedSaved);
      setActiveSavedPageId((prev) =>
        scopedSaved.some((p) => p.id === prev) ? prev : scopedSaved[0]?.id ?? null
      );

      await loadQuestionsIsolated();
    }, 30000);

    return () => window.clearInterval(timer);
  }, [isStudentMode, scopeKey, loadQuestionsIsolated]);

  async function handleSaveResultsToNewPage() {
    if (results.length === 0) return;

    setSavingBatch(true);
    setTeacherError(null);
    setTeacherSuccess(null);

    try {
      const currentValidSaved = readSavedResultPages();
      const scopedValidSaved = currentValidSaved.filter(
        (p) => p.scopeKey === scopeKey
      );
      const batchNumber = scopedValidSaved.length + 1;
      const nowIso = new Date().toISOString();
      const newPage: SavedResultPage = {
        id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        scopeKey,
        title: `${batchNumber}-сакталган бет (${gradeLabel} • ${subjectTitle} • ${quarter}-чейрек)`,
        savedAt: nowIso,
        gradeLabel,
        subjectTitle,
        quarter,
        results: [...results],
      };

      const updatedAll = [newPage, ...currentValidSaved];
      writeSavedResultPages(updatedAll);

      const scopedUpdated = pruneExpiredSavedPages(updatedAll).filter(
        (p) => p.scopeKey === scopeKey
      );
      setSavedPages(scopedUpdated);
      setActiveSavedPageId(newPage.id);

      const currentIds = results.map((r) => r.id);
      if (currentIds.length > 0) {
        const { error: delErr } = await supabase
          .from("quarter_test_results")
          .delete()
          .in("id", currentIds);

        if (delErr) {
          setTeacherError(
            "Жыйынтык жаңы бетке сакталды, бирок базадан тазалоодо эскертүү: " +
              delErr.message
          );
        }
      }

      const remainingPending = readPendingExportDeletes().filter(
        (entry) => !currentIds.includes(entry.id)
      );
      writePendingExportDeletes(remainingPending);

      setResults([]);
      setTeacherSuccess(
        `✓ Жыйынтыктар "${newPage.title}" жаңы бетине сакталды (12 саат сакталат, 12 сааттан кийин өчөт).`
      );
    } catch {
      setTeacherError("Жыйынтыкты жаңы бетке сактоодо ката кетти.");
    } finally {
      setSavingBatch(false);
    }
  }

  function handleDeleteSavedPage(pageId: string) {
    const allExisting = readSavedResultPages();
    const filteredAll = allExisting.filter((p) => p.id !== pageId);
    writeSavedResultPages(filteredAll);

    const scoped = filteredAll.filter((p) => p.scopeKey === scopeKey);
    setSavedPages(scoped);
    if (activeSavedPageId === pageId) {
      setActiveSavedPageId(scoped[0]?.id ?? null);
    }
  }

  function handleStartEditQuestion(row: DbQuestionRow) {
    setTeacherError(null);
    setTeacherSuccess(null);
    setEditingQuestionId(row.id);
    setQuestionText(row.question);
    setOptionA(row.options?.[0] ?? "");
    setOptionB(row.options?.[1] ?? "");
    setOptionC(row.options?.[2] ?? "");
    setOptionD(row.options?.[3] ?? "");
    setCorrectIndex(
      typeof row.correct_index === "number" ? row.correct_index : 0
    );
  }

  function handleCancelEditQuestion() {
    setEditingQuestionId(null);
    setQuestionText("");
    setOptionA("");
    setOptionB("");
    setOptionC("");
    setOptionD("");
    setCorrectIndex(0);
  }

  async function handleSaveQuestionSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTeacherError(null);
    setTeacherSuccess(null);

    const qTrim = questionText.trim();
    const opts = [
      optionA.trim(),
      optionB.trim(),
      optionC.trim(),
      optionD.trim(),
    ];

    if (!qTrim || opts.some((o) => !o)) {
      setTeacherError(
        "Суроону жана 4 жооп вариантын (А, Б, В, Г) толук жазыңыз."
      );
      return;
    }

    setSavingQuestion(true);
    const currentTeacherId = getOrCreateTeacherId();

    if (editingQuestionId) {
      const { data, error } = await supabase
        .from("quarter_test_questions")
        .update({
          question: qTrim,
          options: opts,
          correct_index: correctIndex,
        })
        .eq("id", editingQuestionId)
        .select()
        .single();

      if (error) {
        setTeacherError("Суроону оңдоодо ката кетти: " + error.message);
      } else if (data) {
        setTeacherQuestions((prev) =>
          prev.map((item) =>
            item.id === editingQuestionId ? (data as DbQuestionRow) : item
          )
        );
        handleCancelEditQuestion();
        setTeacherSuccess("✓ Суроо ийгиликтүү оңдолду!");
      }
      setSavingQuestion(false);
      return;
    }

    const fullInsert: Record<string, unknown> = {
      grade: rawGrade,
      subject,
      quarter,
      question: qTrim,
      options: opts,
      correct_index: correctIndex,
      teacher_id: currentTeacherId,
      author_role: "teacher",
    };

    let { data, error } = await supabase
      .from("quarter_test_questions")
      .insert(fullInsert)
      .select()
      .single();

    if (
      error &&
      (error.message.includes("teacher_id") ||
        error.message.includes("author_role"))
    ) {
      const {
        teacher_id: _t,
        author_role: _a,
        ...basicInsert
      } = fullInsert;
      const retry = await supabase
        .from("quarter_test_questions")
        .insert(basicInsert)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      setTeacherError("Суроону сактоодо ката кетти: " + error.message);
    } else if (data) {
      const inserted = data as DbQuestionRow;
      const localMeta = readLocalTeacherQuestionMeta();
      localMeta[inserted.id] = {
        teacherId: currentTeacherId,
        createdAt: Date.now(),
      };
      writeLocalTeacherQuestionMeta(localMeta);

      setTeacherQuestions((prev) => [...prev, inserted]);
      handleCancelEditQuestion();
      setTeacherSuccess(
        "✓ Суроо кошулду! Сиздин сурооңуз башкаларга аралашпайт жана 12 сааттан кийин базадан автоматтык өчөт."
      );
    }

    setSavingQuestion(false);
  }

  async function handleDeleteQuestion(id: string) {
    setTeacherError(null);
    const { error } = await supabase
      .from("quarter_test_questions")
      .delete()
      .eq("id", id);

    if (error) {
      setTeacherError("Суроону өчүрүүдө ката кетти: " + error.message);
    } else {
      setTeacherQuestions((prev) => prev.filter((item) => item.id !== id));
      if (editingQuestionId === id) {
        handleCancelEditQuestion();
      }
      const localMeta = readLocalTeacherQuestionMeta();
      if (localMeta[id]) {
        delete localMeta[id];
        writeLocalTeacherQuestionMeta(localMeta);
      }
    }
  }

  async function handleCreateOrRefreshLink() {
    setCreatingLink(true);
    setTeacherError(null);
    setTeacherSuccess(null);

    const currentTeacherId = getOrCreateTeacherId();
    const safeMinutes = Math.min(
      90,
      Math.max(1, Number(durationMinutes) || 15)
    );
    const safeLimit =
      questionCountSetting === 0
        ? 0
        : Math.min(60, Math.max(10, Number(questionCountSetting) || 10));

    if (activeSession?.id) {
      await supabase
        .from("quarter_test_sessions")
        .update({ is_active: false })
        .eq("id", activeSession.id);
    }

    const newSessionCode = generateSixDigitCode();

    const selectedTeacherQuestionIds =
      teacherQuestions.length > 0
        ? (safeLimit > 0
            ? teacherQuestions.slice(0, safeLimit)
            : teacherQuestions
          ).map((q) => q.id)
        : null;

    const insertPayload: Record<string, unknown> = {
      grade: rawGrade,
      subject,
      quarter,
      join_code: newSessionCode,
      duration_minutes: safeMinutes,
      question_limit: safeLimit,
      teacher_id: currentTeacherId,
      question_ids: selectedTeacherQuestionIds,
      is_active: true,
    };

    let { data, error } = await supabase
      .from("quarter_test_sessions")
      .insert(insertPayload)
      .select()
      .single();

    if (
      error &&
      (error.message.includes("question_limit") ||
        error.message.includes("teacher_id") ||
        error.message.includes("question_ids"))
    ) {
      const fallbackPayload = {
        grade: rawGrade,
        subject,
        quarter,
        join_code: newSessionCode,
        duration_minutes: safeMinutes,
        is_active: true,
      };
      const retry = await supabase
        .from("quarter_test_sessions")
        .insert(fallbackPayload)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      setTeacherError("Шилтеме түзүүдө ката кетти: " + error.message);
    } else if (data) {
      setActiveSession(data as TestSession);
      const effectiveCount =
        teacherQuestions.length > 0
          ? safeLimit === 0
            ? teacherQuestions.length
            : Math.min(teacherQuestions.length, safeLimit)
          : adminQuestions.length > 0
          ? safeLimit === 0
            ? adminQuestions.length
            : Math.min(adminQuestions.length, safeLimit)
          : safeLimit === 0
          ? 10
          : safeLimit;

      const sourceNote =
        teacherQuestions.length > 0
          ? "сиз түзгөн суроолор менен гана"
          : adminQuestions.length > 0
          ? "админ түзгөн суроолор менен"
          : "үлгү суроолор менен";

      setTeacherSuccess(
        `✓ Жаңы тест шилтемеси түзүлдү (${safeMinutes} мүнөт, ${effectiveCount} суроо, ${sourceNote}).`
      );
    }

    setCreatingLink(false);
  }

  async function handleDownloadAndClear() {
    if (results.length === 0) return;

    setExportingAndClearing(true);
    setTeacherError(null);
    setTeacherSuccess(null);

    try {
      const headers = [
        "№",
        "Окуучунун аты-жөнү",
        "Түзмөк коду",
        "Класс",
        "Предмет",
        "Чейрек",
        "Туура жооп",
        "Жалпы суроо",
        "Пайыз (%)",
        "Абалы",
        "Тапшырган убактысы",
      ];

      const rows = results.map((r, index) => {
        const statusText =
          r.status === "completed"
            ? "Тапшырды"
            : `Чыгып кетти (${r.violation_reason ?? "Эреже бузуу"})`;

        const escapeCsv = (val: string | number) =>
          `"${String(val).replace(/"/g, '""')}"`;

        return [
          index + 1,
          escapeCsv(r.student_name),
          escapeCsv(formatDeviceTag(r.student_account)),
          escapeCsv(gradeLabel),
          escapeCsv(subjectTitle),
          `${r.quarter}-чейрек`,
          r.score,
          r.total_questions,
          `${r.percentage}%`,
          escapeCsv(statusText),
          escapeCsv(new Date(r.submitted_at).toLocaleString("ky-KG")),
        ].join(";");
      });

      const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      link.setAttribute(
        "download",
        `${gradeLabel}_${subjectTitle}_${quarter}-чейрек_жыйынтык_${dateStr}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const deleteAfter = Date.now() + EXPORT_CLEANUP_DELAY_MS;
      const existing = readPendingExportDeletes().filter(
        (entry) => !results.some((r) => r.id === entry.id)
      );
      const updatedEntries: PendingDeleteEntry[] = [
        ...existing,
        ...results.map((r) => ({ id: r.id, deleteAfter })),
      ];
      writePendingExportDeletes(updatedEntries);

      setTeacherSuccess(
        "✓ Жыйынтыктар Excel (CSV) файлга көчүрүлдү! Базадан 15 мүнөттөн кийин автоматтык түрдө тазаланат."
      );
    } catch {
      setTeacherError("Файлды түзүүдө ката кетти.");
    } finally {
      setExportingAndClearing(false);
    }
  }

  const studentInviteLink = useMemo(() => {
    if (typeof window === "undefined") return "";
    const base = `${window.location.origin}/class/${encodeURIComponent(
      rawGrade
    )}/${encodeURIComponent(
      subject
    )}/quarter-test?quarter=${quarter}&mode=student`;
    return activeSession?.join_code
      ? `${base}&session=${encodeURIComponent(activeSession.join_code)}`
      : base;
  }, [rawGrade, subject, quarter, activeSession?.join_code]);

  async function handleCopyLink(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // fallback
    }
  }

  const submitStudentResult = useCallback(
    async (
      session: TestSession,
      name: string,
      status: "completed" | "kicked_tab_switch",
      reason: string | null
    ) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const safeName = name.trim() || "Окуучу";
      const deviceId = getOrCreateDeviceId();

      const currentAnswers = answersRef.current;
      let score = 0;
      questions.forEach((q) => {
        if (currentAnswers[q.id] === q.correctIndex) {
          score += 1;
        }
      });

      const total = questions.length;
      const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

      setFinalSummary({
        score,
        total,
        percentage,
        name: safeName,
      });
      if (reason) {
        setKickedReason(reason);
      }
      setTestStarted(false);
      setTestFinished(true);

      const alreadyExists = await checkExistingDeviceAttempt(session.id);
      markLocalSessionAttempt(session.id);

      if (alreadyExists) {
        return;
      }

      const payload: Record<string, unknown> = {
        session_id: session.id,
        grade: rawGrade,
        subject,
        quarter,
        student_name: safeName,
        student_account: deviceId,
        score,
        total_questions: total,
        percentage,
        status,
        violation_reason: reason,
      };

      const { error } = await supabase
        .from("quarter_test_results")
        .insert(payload);

      if (error && error.message.includes("student_account")) {
        const { student_account: _ignored, ...fallbackPayload } = payload;
        await supabase.from("quarter_test_results").insert(fallbackPayload);
      }
    },
    [questions, rawGrade, subject, quarter, checkExistingDeviceAttempt]
  );

  // Окуучу шилтеме менен кирип тестти баштоосу — суроолорду жана варианттарды аралаштырып берет
  async function handleStudentStart(e: React.FormEvent) {
    e.preventDefault();
    setStudentError(null);

    const trimmedName = studentName.trim();
    if (trimmedName.length < 3) {
      setStudentError("Аты-жөнүңүздү толук жазыңыз.");
      return;
    }

    setStartingTest(true);

    try {
      let query = supabase
        .from("quarter_test_sessions")
        .select("*")
        .eq("grade", rawGrade)
        .eq("subject", subject)
        .eq("quarter", quarter)
        .eq("is_active", true);

      if (linkSessionCode) {
        query = query.eq("join_code", linkSessionCode);
      }

      const { data, error } = await query
        .order("created_at", { ascending: false })
        .limit(1);

      if (error) {
        setStudentError("Текшерүүдө ката кетти. Кайра аракет кылыңыз.");
        return;
      }

      const found = data?.[0] as TestSession | undefined;
      if (!found) {
        setStudentError(
          "Бул тест шилтемесинин мөөнөтү бүткөн же жаңы шилтеме түзүлгөн. Мугалим таштаган акыркы шилтеме менен кириңиз."
        );
        return;
      }

      const alreadyUsed = await checkExistingDeviceAttempt(found.id);
      if (alreadyUsed) {
        setStudentError(
          "Бул телефондон/браузерден бул тестке буга чейин бир жолу тапшырылган. Бир окуучу бир эле жолу тапшыра алат."
        );
        return;
      }

      const now = Date.now();
      const twelveHoursAgoIso = new Date(
        now - TEACHER_QUESTION_TTL_MS
      ).toISOString();

      await supabase
        .from("quarter_test_questions")
        .delete()
        .eq("grade", rawGrade)
        .eq("subject", subject)
        .eq("quarter", quarter)
        .eq("author_role", "teacher")
        .lt("created_at", twelveHoursAgoIso);

      const { data: allQData } = await supabase
        .from("quarter_test_questions")
        .select("*")
        .eq("grade", rawGrade)
        .eq("subject", subject)
        .eq("quarter", quarter)
        .order("created_at", { ascending: true });

      const allQRows = (allQData as DbQuestionRow[] | undefined) ?? [];
      const limitVal =
        typeof found.question_limit === "number" ? found.question_limit : 10;

      let resolvedQuestions: QuestionItem[] = [];

      if (Array.isArray(found.question_ids) && found.question_ids.length > 0) {
        const byId = new Map(allQRows.map((r) => [r.id, r]));
        const matched = found.question_ids
          .map((id) => byId.get(id))
          .filter((r): r is DbQuestionRow => Boolean(r));

        resolvedQuestions = matched.map((row) => ({
          id: row.id,
          question: row.question,
          options: Array.isArray(row.options) ? row.options : [],
          correctIndex: row.correct_index,
          isCustom: true,
        }));
      } else if (found.teacher_id) {
        const teacherOnly = allQRows.filter(
          (r) => r.teacher_id === found.teacher_id
        );
        if (teacherOnly.length > 0) {
          const sliced =
            limitVal > 0 ? teacherOnly.slice(0, limitVal) : teacherOnly;
          resolvedQuestions = sliced.map((row) => ({
            id: row.id,
            question: row.question,
            options: Array.isArray(row.options) ? row.options : [],
            correctIndex: row.correct_index,
            isCustom: true,
          }));
        }
      }

      if (resolvedQuestions.length === 0) {
        const adminOnly = allQRows.filter(
          (r) => r.author_role !== "teacher" && !r.teacher_id
        );
        if (adminOnly.length > 0) {
          const sliced =
            limitVal > 0 ? adminOnly.slice(0, limitVal) : adminOnly;
          resolvedQuestions = sliced.map((row) => ({
            id: row.id,
            question: row.question,
            options: Array.isArray(row.options) ? row.options : [],
            correctIndex: row.correct_index,
            isCustom: true,
          }));
        }
      }

      if (resolvedQuestions.length === 0) {
        resolvedQuestions = buildSampleQuestions(
          gradeLabel,
          subjectTitle,
          quarter,
          limitVal > 0 ? limitVal : 10
        );
      }

      // Окуучуга суроолордун тартибин да, варианттардын ордун да аралаштырып берүү
      const deviceId = getOrCreateDeviceId();
      const shuffleSeed = `${found.id}__${deviceId}__${trimmedName.toLowerCase()}`;
      const shuffledForStudent = prepareShuffledQuestionsForStudent(
        resolvedQuestions,
        shuffleSeed
      );

      setStudentSessionQuestions(shuffledForStudent);

      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(STUDENT_SAVED_NAME_KEY, trimmedName);
        } catch {
          // ignore storage errors
        }
      }

      const mins = Math.min(
        90,
        Math.max(1, Number(found.duration_minutes) || 15)
      );
      submittedRef.current = false;
      setAnswers({});
      setFinalSummary(null);
      setKickedReason(null);
      setJoinedSession(found);
      setRemainingSeconds(mins * 60);
      setTestFinished(false);
      setTestStarted(true);
    } finally {
      setStartingTest(false);
    }
  }

  useEffect(() => {
    if (!isStudentMode || !testStarted || testFinished || !joinedSession) {
      return;
    }

    if (remainingSeconds <= 0) {
      submitStudentResult(joinedSession, studentName, "completed", null);
      return;
    }

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    isStudentMode,
    testStarted,
    testFinished,
    joinedSession,
    remainingSeconds,
    studentName,
    submitStudentResult,
  ]);

  useEffect(() => {
    if (!isStudentMode || !testStarted || testFinished || !joinedSession) {
      return;
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        submitStudentResult(
          joinedSession,
          studentName,
          "kicked_tab_switch",
          "Башка вкладкага же тиркемеге өтүп кетти"
        );
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      submitStudentResult(
        joinedSession,
        studentName,
        "kicked_tab_switch",
        "Баракты жапты же жаңылады"
      );
      e.preventDefault();
      e.returnValue = "";
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [
    isStudentMode,
    testStarted,
    testFinished,
    joinedSession,
    studentName,
    submitStudentResult,
  ]);

  const optionLabels = ["А", "Б", "В", "Г"];

  const duplicateDeviceTags = useMemo(() => {
    const counts = new Map<string, number>();
    results.forEach((r) => {
      const tag = formatDeviceTag(r.student_account);
      if (tag !== "—") {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    });
    const dupes = new Set<string>();
    counts.forEach((count, tag) => {
      if (count > 1) dupes.add(tag);
    });
    return dupes;
  }, [results]);

  const selectedSavedPage = useMemo(
    () =>
      savedPages.find((p) => p.id === activeSavedPageId) ?? savedPages[0] ?? null,
    [savedPages, activeSavedPageId]
  );

  const selectedSavedDuplicates = useMemo(() => {
    if (!selectedSavedPage) return new Set<string>();
    const counts = new Map<string, number>();
    selectedSavedPage.results.forEach((r) => {
      const tag = formatDeviceTag(r.student_account);
      if (tag !== "—") {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    });
    const dupes = new Set<string>();
    counts.forEach((count, tag) => {
      if (count > 1) dupes.add(tag);
    });
    return dupes;
  }, [selectedSavedPage]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-sky-100/80 via-slate-50 to-indigo-100/80 text-slate-800">
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
          {!isStudentMode ? (
            <Link
              href={subjectHubHref}
              onClick={(e) => {
                e.preventDefault();
                router.push(subjectHubHref);
              }}
              className="font-extrabold text-blue-900 hover:text-blue-700 text-sm sm:text-base"
            >
              ← {subjectTitle} ({gradeLabel})
            </Link>
          ) : (
            <span className="font-extrabold text-blue-900 text-sm sm:text-base">
              📝 Чейректик тест
              {studentName.trim() ? ` • ${studentName.trim()}` : ""}
            </span>
          )}

          <span className="text-xs sm:text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">
            {gradeLabel} • {subjectTitle} • {quarter}-чейрек
          </span>
        </div>
      </header>

      <section className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {!isStudentMode ? (
          /* ================= МУГАЛИМДИН ПАНЕЛИ ================= */
          <div className="space-y-6">
            <div className="bg-white/95 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <span className="inline-block bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full mb-2">
                    👩‍🏫 МУГАЛИМ БӨЛҮМҮ
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold">
                    {subjectTitle} ({gradeLabel}) — {quarter}-чейректик тест
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Тест убактысын (90 мүнөткө чейин) жана суроо санын (10–60)
                    тандап, жаңы шилтеме түзүп окуучуларга жөнөтүңүз.
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Тест убактысы
                    </label>
                    <select
                      value={durationMinutes}
                      onChange={(e) =>
                        setDurationMinutes(Number(e.target.value))
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
                    >
                      <option value={5}>5 мүнөт</option>
                      <option value={10}>10 мүнөт</option>
                      <option value={15}>15 мүнөт</option>
                      <option value={20}>20 мүнөт</option>
                      <option value={25}>25 мүнөт</option>
                      <option value={30}>30 мүнөт</option>
                      <option value={45}>45 мүнөт</option>
                      <option value={60}>60 мүнөт</option>
                      <option value={75}>75 мүнөт</option>
                      <option value={90}>90 мүнөт</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Суроо саны (10–60)
                    </label>
                    <select
                      value={questionCountSetting}
                      onChange={(e) =>
                        setQuestionCountSetting(Number(e.target.value))
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
                    >
                      {teacherQuestions.length > 0 && (
                        <option value={0}>
                          Баары ({teacherQuestions.length} суроо)
                        </option>
                      )}
                      {teacherQuestions.length === 0 &&
                        adminQuestions.length > 0 && (
                          <option value={0}>
                            Баары ({adminQuestions.length} админ суроо)
                          </option>
                        )}
                      {QUESTION_COUNT_OPTIONS.map((count) => (
                        <option key={count} value={count}>
                          {count} суроо
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateOrRefreshLink}
                    disabled={creatingLink}
                    className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm px-5 py-3 rounded-xl transition cursor-pointer disabled:opacity-60"
                  >
                    {creatingLink
                      ? "Түзүлүүдө..."
                      : activeSession
                      ? "🔄 Жаңы шилтеме түзүү"
                      : "➕ Тест шилтемесин ачуу"}
                  </button>
                </div>
              </div>

              {teacherError && (
                <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-3.5">
                  {teacherError}
                </div>
              )}

              {teacherSuccess && (
                <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold p-3.5">
                  {teacherSuccess}
                </div>
              )}

              {loadingSession ? (
                <div className="text-sm text-slate-500 py-6">Жүктөлүүдө...</div>
              ) : activeSession ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Окуучулар үчүн тест шилтемеси (группага таштоо үчүн)
                    </span>
                    <span className="text-xs font-extrabold bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full">
                      ⏱ {activeSession.duration_minutes ?? 15} мүнөт •{" "}
                      {questions.length} суроо • Сессия #{activeSession.join_code}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      readOnly
                      value={studentInviteLink}
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(studentInviteLink)}
                      className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl cursor-pointer transition"
                    >
                      {copiedLink ? "✓ Көчүрүлдү" : "Шилтемени көчүрүү"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <p className="text-sm text-slate-600 mb-3">
                    Бул сабак жана {quarter}-чейрек үчүн азырынча активдүү тест
                    шилтемеси түзүлө элек.
                  </p>
                  <button
                    type="button"
                    onClick={handleCreateOrRefreshLink}
                    className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer"
                  >
                    Азыр шилтеме түзүү ({durationMinutes} мүнөт •{" "}
                    {questions.length} суроо)
                  </button>
                </div>
              )}
            </div>

            {/* ================= БИР КАТАРДА: СУРОО ТҮЗҮҮ ЖАНА ЖЫЙЫНТЫКТАР ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* МУГАЛИМ ӨЗҮ СУРОО ТҮЗҮҮ ЖАНА ОҢДОО БӨЛҮМҮ */}
              <div className="bg-white/95 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold">
                      ✏️ Тест суроолорун түзүү ({gradeLabel} • {subjectTitle} •{" "}
                      {quarter}-чейрек)
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      {teacherQuestions.length > 0
                        ? `Сиз түзгөн ${teacherQuestions.length} суроо бар (12 саат сакталат, башка суроого аралашпайт).`
                        : adminQuestions.length > 0
                        ? `Сиз суроо кошпосоңуз админдин ${adminQuestions.length} туруктуу суроосу берилет.`
                        : `Базада суроо жок — азырынча ${questions.length} үлгү суроо берилет.`}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Тесттеги суроо саны (10–60)
                    </label>
                    <select
                      value={questionCountSetting}
                      onChange={(e) =>
                        setQuestionCountSetting(Number(e.target.value))
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
                    >
                      {teacherQuestions.length > 0 && (
                        <option value={0}>
                          Баары ({teacherQuestions.length} суроо)
                        </option>
                      )}
                      {teacherQuestions.length === 0 &&
                        adminQuestions.length > 0 && (
                          <option value={0}>
                            Баары ({adminQuestions.length} админ суроо)
                          </option>
                        )}
                      {QUESTION_COUNT_OPTIONS.map((count) => (
                        <option key={count} value={count}>
                          {count} суроо
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {editingQuestionId && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-bold text-amber-900 flex items-center justify-between gap-2">
                    <span>✏️ Суроону оңдоо режими ачык</span>
                    <button
                      type="button"
                      onClick={handleCancelEditQuestion}
                      className="underline text-amber-800 hover:text-amber-950 cursor-pointer"
                    >
                      Жокко чыгаруу
                    </button>
                  </div>
                )}

                <form onSubmit={handleSaveQuestionSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Суроонун тексти
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={`Мисалы: ${subjectTitle} боюнча суроо...`}
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        А варианты
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="1-жооп"
                        value={optionA}
                        onChange={(e) => setOptionA(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Б варианты
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="2-жооп"
                        value={optionB}
                        onChange={(e) => setOptionB(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        В варианты
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="3-жооп"
                        value={optionC}
                        onChange={(e) => setOptionC(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Г варианты
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="4-жооп"
                        value={optionD}
                        onChange={(e) => setOptionD(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Туура жоопту тандаңыз
                      </label>
                      <select
                        value={correctIndex}
                        onChange={(e) =>
                          setCorrectIndex(Number(e.target.value))
                        }
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
                      >
                        <option value={0}>А варианты</option>
                        <option value={1}>Б варианты</option>
                        <option value={2}>В варианты</option>
                        <option value={3}>Г варианты</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      {editingQuestionId && (
                        <button
                          type="button"
                          onClick={handleCancelEditQuestion}
                          className="rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm px-4 py-2.5 cursor-pointer"
                        >
                          Жокко чыгаруу
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={savingQuestion}
                        className={`${
                          editingQuestionId
                            ? "bg-amber-600 hover:bg-amber-700"
                            : "bg-indigo-600 hover:bg-indigo-700"
                        } text-white font-bold text-sm px-5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60`}
                      >
                        {savingQuestion
                          ? "Сакталууда..."
                          : editingQuestionId
                          ? "💾 Өзгөртүүнү сактоо"
                          : "➕ Суроону кошуу"}
                      </button>
                    </div>
                  </div>
                </form>

                {teacherQuestions.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-700">
                        Сиз кошкон суроолор ({teacherQuestions.length}):
                      </h3>
                      <span className="text-[11px] text-slate-500">
                        12 саат сакталат • 12 сааттан кийин базадан өчөт
                      </span>
                    </div>

                    {teacherQuestions.map((cq, idx) => {
                      const isBeingEdited = editingQuestionId === cq.id;
                      return (
                        <div
                          key={cq.id}
                          className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                            isBeingEdited
                              ? "border-amber-400 bg-amber-50/70"
                              : "border-slate-200 bg-slate-50"
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="font-bold text-sm text-slate-900">
                              {idx + 1}. {cq.question}
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs">
                              {cq.options.map((opt, oIdx) => (
                                <span
                                  key={oIdx}
                                  className={`px-2.5 py-1 rounded-lg border ${
                                    oIdx === cq.correct_index
                                      ? "bg-emerald-100 border-emerald-300 text-emerald-900 font-bold"
                                      : "bg-white border-slate-200 text-slate-600"
                                  }`}
                                >
                                  {optionLabels[oIdx]}: {opt}
                                  {oIdx === cq.correct_index ? " ✓" : ""}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleStartEditQuestion(cq)}
                              className="rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1.5 cursor-pointer"
                            >
                              ✏️ Оңдоо
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(cq.id)}
                              className="rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3 py-1.5 cursor-pointer"
                            >
                              Өчүрүү
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ОКУУЧУЛАРДЫН ЖЫЙЫНТЫКТАРЫ */}
              <div className="bg-white/95 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-xl font-extrabold">
                      📊 Окуучулардын жыйынтыктары ({results.length})
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      {gradeLabel} • {subjectTitle} • {quarter}-чейрек
                      (көчүрүлгөндөн 15 мүнөттө же 12 сааттан кийин тазаланат)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-start gap-2">
                    {results.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDownloadAndClear}
                        disabled={exportingAndClearing}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer transition disabled:opacity-60"
                      >
                        {exportingAndClearing
                          ? "Көчүрүлүүдө..."
                          : "📥 Excel'ге көчүрүү (15 мүнөттө тазаланат)"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={loadTeacherData}
                      className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      🔄 Жаңыртуу
                    </button>

                    {results.length > 0 && (
                      <div className="flex flex-col items-center">
                        <button
                          type="button"
                          onClick={handleSaveResultsToNewPage}
                          disabled={savingBatch}
                          className="rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer transition disabled:opacity-60"
                        >
                          {savingBatch ? "Сакталууда..." : "💾 Сактоо"}
                        </button>
                        <span className="text-[10px] text-slate-500 mt-1 leading-tight text-center">
                          12 саат сакталат • 12 сааттан кийин өчөт
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {results.length === 0 ? (
                  <div className="text-sm text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-2xl">
                    Азырынча бир да окуучу тест тапшыра элек (же жыйынтыктар
                    жаңы бетке сакталган).
                  </div>
                ) : (
                  <ResultsTableBlock
                    rows={results}
                    duplicateDeviceTags={duplicateDeviceTags}
                  />
                )}
              </div>
            </div>

            {savedPages.length > 0 && (
              <div className="bg-white/95 rounded-3xl border border-blue-200 p-6 sm:p-8 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="inline-block bg-indigo-100 text-indigo-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
                      🗂 САКТАЛГАН БЕТТЕР (12 СААТ САКТАЛАТ • 12 СААТТАН КИЙИН ӨЧӨТ)
                    </span>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Сакталган жыйынтыктардын бети ({savedPages.length})
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      «Сактоо» баскычы басылганда түзүлгөн өзүнчө бет — башка
                      класс менен аралашпайт жана 12 сааттан кийин өчөт.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {savedPages.map((page) => {
                      const active = selectedSavedPage?.id === page.id;
                      return (
                        <button
                          key={page.id}
                          type="button"
                          onClick={() => setActiveSavedPageId(page.id)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
                            active
                              ? "bg-blue-700 text-white border-blue-700"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {page.title} ({page.results.length})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedSavedPage && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                          {selectedSavedPage.title}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Сакталган убактысы:{" "}
                          {new Date(selectedSavedPage.savedAt).toLocaleString(
                            "ky-KG"
                          )}{" "}
                          • Окуучулар: {selectedSavedPage.results.length} • 12
                          сааттан кийин өчөт
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteSavedPage(selectedSavedPage.id)}
                        className="rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3.5 py-2 cursor-pointer"
                      >
                        Бул бетти өчүрүү
                      </button>
                    </div>

                    <ResultsTableBlock
                      rows={selectedSavedPage.results}
                      duplicateDeviceTags={selectedSavedDuplicates}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ================= ОКУУЧУНУН РЕЖИМИ (АРАЛАШКАН СУРОО ЖАНА ВАРИАНТТАР) ================= */
          <div className="max-w-2xl mx-auto">
            {!testStarted && !testFinished && (
              <form
                onSubmit={handleStudentStart}
                className="bg-white/95 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-5"
              >
                <div className="text-center">
                  <span className="inline-block bg-blue-100 text-blue-800 text-xs font-bold px-3.5 py-1 rounded-full mb-3">
                    🎓 ЧЕЙРЕКТИК ТЕСТКЕ КИРҮҮ (1 ЖОЛУ)
                  </span>
                  <h1 className="text-2xl font-extrabold">
                    {subjectTitle} ({gradeLabel}) — {quarter}-чейрек
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                    Аты-жөнүңүздү жазып тестти баштаңыз. Суроолор жана жооп
                    варианттары ар бир окуучуга ар башка тартипте берилет.
                  </p>
                </div>

                {studentError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-3.5">
                    {studentError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="student-name-field"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    Аты-жөнүңүз (Фамилия, Аты)
                  </label>
                  <input
                    id="student-name-field"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder="Мисалы: Асанов Нурбек"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={startingTest}
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-3.5 rounded-xl transition cursor-pointer disabled:opacity-60"
                >
                  {startingTest ? "Текшерилүүдө..." : "Тестти баштоо →"}
                </button>
              </form>
            )}

            {testStarted && !testFinished && joinedSession && (
              <div className="bg-white/95 rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-md space-y-6 select-none">
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs sm:text-sm text-amber-900 font-semibold flex flex-wrap items-center justify-between gap-2">
                  <span>👤 Окуучу: {studentName}</span>
                  <span
                    className={`px-3 py-1 rounded-full font-black ${
                      remainingSeconds <= 60
                        ? "bg-red-600 text-white"
                        : "bg-blue-900 text-white"
                    }`}
                  >
                    ⏳ {formatClock(remainingSeconds)}
                  </span>
                </div>

                <div className="space-y-6">
                  {questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 p-4 sm:p-5 bg-slate-50/60"
                    >
                      <div className="font-bold text-base mb-3">
                        {qIdx + 1}. {q.question}
                      </div>
                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = answers[q.id] === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: optIdx,
                                }))
                              }
                              className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition cursor-pointer ${
                                selected
                                  ? "border-blue-600 bg-blue-600 text-white"
                                  : "border-slate-200 bg-white hover:border-blue-400"
                              }`}
                            >
                              {optionLabels[optIdx]
                                ? `${optionLabels[optIdx]}) `
                                : ""}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    submitStudentResult(
                      joinedSession,
                      studentName,
                      "completed",
                      null
                    )
                  }
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition cursor-pointer"
                >
                  Тестти бүтүрүү жана жыйынтыкты жөнөтүү ✓
                </button>
              </div>
            )}

            {testFinished && (
              <div className="bg-white/95 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md text-center space-y-4">
                {kickedReason ? (
                  <div className="inline-block bg-red-100 text-red-800 text-xs font-bold px-4 py-1.5 rounded-full">
                    ⚠️ ТЕСТТЕН ЧЫГАРЫЛДЫҢЫЗ
                  </div>
                ) : (
                  <div className="inline-block bg-emerald-100 text-emerald-800 text-xs font-bold px-4 py-1.5 rounded-full">
                    ✓ ТЕСТ ИЙГИЛИКТҮҮ ТАПШЫРЫЛДЫ
                  </div>
                )}

                <h2 className="text-2xl font-extrabold">
                  {finalSummary?.name || studentName.trim() || "Окуучу"}
                </h2>

                {kickedReason && (
                  <p className="text-sm text-red-600 font-semibold">
                    Себеби: {kickedReason}. Учурдагы упайыңыз мугалимге
                    жөнөтүлдү.
                  </p>
                )}

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5">
                  <div className="text-3xl font-black text-blue-700">
                    {finalSummary?.score ?? 0} /{" "}
                    {finalSummary?.total ?? questions.length} (
                    {finalSummary?.percentage ?? 0}%)
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Жыйынтыгыңыз мугалимдин барагына түштү.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    submittedRef.current = false;
                    setTestFinished(false);
                    setTestStarted(false);
                    setKickedReason(null);
                    setFinalSummary(null);
                    setAnswers({});
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-700 cursor-pointer"
                >
                  ← Кирүү барагына кайтуу
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default function QuarterTestPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="text-sm font-semibold text-slate-500">
            Жүктөлүүдө...
          </div>
        </main>
      }
    >
      <QuarterTestContent />
    </Suspense>
  );
}
