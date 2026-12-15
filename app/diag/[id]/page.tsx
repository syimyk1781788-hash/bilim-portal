"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
);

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
    if (existing && existing.trim()) return existing.trim();
    const generated = `dev_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    window.localStorage.setItem(STUDENT_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return "fallback-device";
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
    [copy[i], copy[j]] = [copy[j], copy[i]];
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

function getKnowledgeLevelLabel(percent: number, lang: "ky" | "ru"): string {
  if (lang === "ru") {
    if (percent >= 85) return "Высокий («5»)";
    if (percent >= 65) return "Средний («4»)";
    if (percent >= 45) return "Удовлетв. («3»)";
    return "Низкий («2»)";
  }
  if (percent >= 85) return "Жогорку («5»)";
  if (percent >= 65) return "Орто («4»)";
  if (percent >= 45) return "Жетиштүү («3»)";
  return "Төмөн («2»)";
}

function buildPersonalizedAdvice(
  studentName: string,
  percent: number,
  missedSummary: string,
  lang: "ky" | "ru",
  autoClosed = false,
  closeReason?: string | null
): string {
  const seed =
    Math.abs(
      (studentName || "")
        .split("")
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) +
        Math.round(percent) * 7
    ) || 1;

  if (
    !missedSummary ||
    missedSummary.includes("Ката табылган жок") ||
    missedSummary.includes("Ошибок нет")
  ) {
    return lang === "ru"
      ? `${studentName}: отличный результат (${percent}%)! Ошибок нет — попробуйте задания повышенной сложности.`
      : `${studentName}: эң сонун жыйынтык (${percent}%)! Ката табылган жок — татаалдыгы жогору маселелерди иштеп көрүңүз.`;
  }

  const segments = missedSummary
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  const tips = segments.map((seg, idx) => {
    const match = seg.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    const secName = match ? match[1].trim() : seg;
    const qLabel = match ? match[2].trim() : seg;

    if (lang === "ru") {
      const variants = [
        `По ${qLabel} в теме «${secName}» разберите правило заново и выполните 3 тренировочных задания.`,
        `В разделе «${secName}» (${qLabel}) выпишите ключевые определения и проверьте причину ошибки.`,
        `Для устранения пробелов по ${qLabel} («${secName}») составьте краткую таблицу и решите похожие примеры.`,
      ];
      return variants[(seed + idx) % variants.length];
    }

    const kyVariants = [
      `${qLabel} («${secName}») боюнча эрежени кайра карап, ушул типтеги 3 көнүгүүнү өз алдынча чыгарыңыз.`,
      `«${secName}» бөлүмүндөгү ${qLabel} суроолоруна негизги түшүнүктөрдү дептерге жазып, катанын себебин аныктаңыз.`,
      `${qLabel} («${secName}») темасындагы боштукту жоюу үчүн салыштырма схема түзүп, окшош мисалдарды иштеңиз.`,
    ];
    return kyVariants[(seed + idx) % kyVariants.length];
  });

  const pace =
    lang === "ru"
      ? percent < 45
        ? "Рекомендуется заниматься по 15–20 минут ежедневно."
        : "Небольшая доработка слабых мест позволит поднять результат до высокого уровня."
      : percent < 45
      ? "Күн сайын 15–20 мүнөт бөлүп, ар бир суроонун жообун текшерип машыгуу сунушталат."
      : "Бир нече бөлүмдү тактасаңыз, жыйынтыгыңызды жогорку деңгээлге чыгара аласыз.";

  const prefix = autoClosed
    ? lang === "ru"
      ? `Тест завершён досрочно (${closeReason || "выход с экрана"}). `
      : `Тест мөөнөтүнөн мурда аяктады (${closeReason || "экрандан чыгуу"}). `
    : "";

  return `${prefix}${tips.join(" ")} ${pace}`;
}

function StudentDiagnosticSessionContent() {
  const params = useParams<{
    sessionId?: string | string[];
    id?: string | string[];
  }>();
  const rawParam = params?.sessionId ?? params?.id;
  const rawSessionId = Array.isArray(rawParam)
    ? String(rawParam[0] ?? "")
    : String(rawParam ?? "");
  const sessionId = decodeURIComponent(rawSessionId).trim();

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<DiagnosticSessionRecord | null>(null);
  const [studentName, setStudentName] = useState("");
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dbSaveError, setDbSaveError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<DiagnosticQuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [resultSummary, setResultSummary] = useState<{
    score: number;
    maxScore: number;
    percent: number;
    levelLabel: string;
    missedSections: string;
    recommendation: string;
  } | null>(null);

  const submittedRef = useRef(false);
  const autoExitRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      if (!sessionId) {
        setLoading(false);
        return;
      }

      let found: DiagnosticSessionRecord | null = null;

      try {
        const { data } = await supabase
          .from("diagnostic_sessions")
          .select("*")
          .eq("id", sessionId)
          .gt("expires_at", new Date().toISOString())
          .maybeSingle();

        if (data) {
          found = {
            id: data.id,
            classGrade: data.class_grade,
            subject: data.subject,
            subjectLabel: data.subject_label,
            questionCount: data.question_count,
            durationMinutes: data.duration_minutes,
            lang: data.lang === "ru" ? "ru" : "ky",
            questions: Array.isArray(data.questions_snapshot)
              ? data.questions_snapshot
              : [],
            createdAt: data.created_at,
            expiresAt: data.expires_at,
          };
        }
      } catch {
        // fallback to localStorage
      }

      if (!found && typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(
            `bilim_diag_session_lookup:${sessionId}`
          );
          if (raw) {
            const parsed = JSON.parse(raw) as DiagnosticSessionRecord;
            if (new Date(parsed.expiresAt).getTime() > Date.now()) {
              found = parsed;
            }
          }
        } catch {
          // ignore
        }
      }

      if (!active) return;
      setSession(found);
      setLoading(false);
    }

    loadSession();
    return () => {
      active = false;
    };
  }, [sessionId]);

  const lang: "ky" | "ru" = session?.lang === "ru" ? "ru" : "ky";

  const checkDuplicateAttempt = useCallback(
    async (cleanName: string): Promise<boolean> => {
      if (!session) return false;
      const normName = cleanName.trim().toLowerCase();
      const baseAccountKey = normName.replace(/\s+/g, "_");
      const deviceId = getOrCreateDeviceId();

      if (typeof window !== "undefined") {
        try {
          if (
            window.localStorage.getItem(
              `bilim_diag_used:${session.id}:${baseAccountKey}`
            ) ||
            window.localStorage.getItem(
              `bilim_diag_used:${session.id}:${deviceId}`
            )
          ) {
            return true;
          }
        } catch {
          // ignore
        }
      }

      try {
        const { data: existingRows } = await supabase
          .from("diagnostic_submissions")
          .select("id, student_name, account_key")
          .eq("session_id", session.id);

        if (Array.isArray(existingRows)) {
          const matched = existingRows.some((row) => {
            const rowName = String(row.student_name || "")
              .trim()
              .toLowerCase();
            const rowAcc = String(row.account_key || "");
            return (
              rowName === normName ||
              rowAcc === baseAccountKey ||
              rowAcc.startsWith(`${baseAccountKey}_`) ||
              rowAcc.endsWith(`_${deviceId}`)
            );
          });
          if (matched) return true;
        }
      } catch {
        // ignore network error
      }

      return false;
    },
    [session]
  );

  const submitTest = useCallback(
    async (autoClosed = false, closeReason: string | null = null) => {
      if (!session || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setDbSaveError(null);

      const cleanName =
        studentName.trim() || (lang === "ru" ? "Ученик" : "Окуучу");
      const activeQs = questions.length > 0 ? questions : session.questions;

      let score = 0;
      const missedBySection = new Map<string, string[]>();

      activeQs.forEach((q, idx) => {
        const qNum = idx + 1;
        const chosen = answers[q.id];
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
        }
      });

      const maxScore = activeQs.length || session.questionCount;
      const percent =
        maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
      const levelLabel = getKnowledgeLevelLabel(percent, lang);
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
        autoClosed,
        closeReason
      );

      const normNameKey = cleanName.toLowerCase().replace(/\s+/g, "_");
      const deviceId = getOrCreateDeviceId();
      const rowUuid = generateUuid();

      const submissionPayload = {
        id: rowUuid,
        session_id: session.id,
        account_key: `${normNameKey}_${deviceId}`,
        student_name: cleanName,
        score,
        max_score: maxScore,
        percent,
        level_label: levelLabel,
        missed_sections: missedSections,
        recommendation,
        auto_closed: autoClosed,
        close_reason: closeReason,
        submitted_at: new Date().toISOString(),
        expires_at: session.expiresAt,
      };

      try {
        const { error: insErr } = await supabase
          .from("diagnostic_submissions")
          .insert(submissionPayload);
        if (insErr) {
          console.error("DIAGNOSTIC SUBMISSION INSERT ERROR:", insErr);
          setDbSaveError(insErr.message || "Базага жазууда ката кетти");
        }
      } catch (err: any) {
        console.error("DIAGNOSTIC SUBMISSION INSERT EXCEPTION:", err);
        setDbSaveError(err?.message || "Базага туташууда ката кетти");
      }

      try {
        const key = `bilim_diag_subs_v2:${session.id}`;
        const prev = JSON.parse(window.localStorage.getItem(key) || "[]");
        prev.push({
          id: submissionPayload.id,
          sessionId: submissionPayload.session_id,
          accountKey: submissionPayload.account_key,
          studentName: submissionPayload.student_name,
          score: submissionPayload.score,
          maxScore: submissionPayload.max_score,
          percent: submissionPayload.percent,
          levelLabel: submissionPayload.level_label,
          missedSections: submissionPayload.missed_sections,
          recommendation: submissionPayload.recommendation,
          autoClosed: submissionPayload.auto_closed,
          closeReason: submissionPayload.close_reason,
          submittedAt: submissionPayload.submitted_at,
          expiresAt: submissionPayload.expires_at,
        });
        window.localStorage.setItem(key, JSON.stringify(prev));
        window.localStorage.setItem(
          `bilim_diag_used:${session.id}:${normNameKey}`,
          "1"
        );
        window.localStorage.setItem(
          `bilim_diag_used:${session.id}:${deviceId}`,
          "1"
        );
      } catch {
        // ignore
      }

      setResultSummary({
        score,
        maxScore,
        percent,
        levelLabel,
        missedSections,
        recommendation,
      });
      setSubmitting(false);
      setFinished(true);
    },
    [session, studentName, lang, questions, answers]
  );

  useEffect(() => {
    if (!started || finished || submitting) return;

    const reasonText =
      lang === "ru"
        ? "выход на другую страницу / вкладку"
        : "башка бетке / өтмөккө чыгуу";

    const handleAutoExit = () => {
      if (autoExitRef.current || submittedRef.current) return;
      autoExitRef.current = true;
      void submitTest(true, reasonText);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handleAutoExit();
      }
    };

    const onBlur = () => {
      handleAutoExit();
    };

    const onPageHide = () => {
      handleAutoExit();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [started, finished, submitting, submitTest, lang]);

  useEffect(() => {
    if (!started || finished || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitTest(true, lang === "ru" ? "Время истекло" : "Убакыт бүттү");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, finished, secondsLeft, submitTest, lang]);

  const handleStart = async () => {
    if (!session) return;
    const clean = studentName.trim();
    if (!clean) {
      setErrorMsg(
        lang === "ru"
          ? "Введите ваше имя и фамилию."
          : "Аты-жөнүңүздү жазыңыз."
      );
      return;
    }

    const alreadyUsed = await checkDuplicateAttempt(clean);
    if (alreadyUsed) {
      setErrorMsg(
        lang === "ru"
          ? "Этот аккаунт / ФИО уже проходил этот тест. Повторный вход запрещён."
          : "Бул аккаунт / аты-жөн менен бул тесттен мурда кирип тапшыргансыз. Кайра кирүүгө болбойт."
      );
      return;
    }

    submittedRef.current = false;
    autoExitRef.current = false;
    setErrorMsg(null);
    const seed = `${session.id}__${getOrCreateDeviceId()}__${clean.toLowerCase()}__${Date.now()}`;
    setQuestions(prepareQuestionsForStudent(session.questions, seed));
    setSecondsLeft(Math.max(1, session.durationMinutes) * 60);
    setStarted(true);
  };

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [secondsLeft]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm font-bold text-slate-800">
        Тест жүктөлүүдө...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-extrabold text-slate-900">
            Тест табылган жок. Мугалимден жаңы шилтеме сураңыз.
          </p>
        </div>
      </div>
    );
  }

  if (finished && resultSummary) {
    return (
      <div className="min-h-screen bg-slate-100 px-3 py-6 text-slate-900 sm:px-6">
        <div className="mx-auto max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-center text-sm font-extrabold text-emerald-900">
            {lang === "ru"
              ? "Тест завершён! Ваш результат отправлен учителю."
              : "Тест аяктады! Жыйынтыгыңыз мугалимге жөнөтүлдү."}
          </div>

          {dbSaveError && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              База катасы: {dbSaveError}
            </div>
          )}

          <div className="space-y-2 text-sm">
            <div>
              <strong>{lang === "ru" ? "Ученик:" : "Окуучу:"}</strong>{" "}
              {studentName}
            </div>
            <div>
              <strong>
                {lang === "ru" ? "Предмет / Класс:" : "Предмет / Класс:"}
              </strong>{" "}
              {session.subjectLabel}, {session.classGrade}
            </div>
            <div>
              <strong>{lang === "ru" ? "Баллы:" : "Упай:"}</strong>{" "}
              {resultSummary.score} / {resultSummary.maxScore} (
              {resultSummary.percent}%)
            </div>
            <div>
              <strong>{lang === "ru" ? "Уровень:" : "Деңгээл:"}</strong>{" "}
              {resultSummary.levelLabel}
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-slate-800">
              <strong>
                {lang === "ru"
                  ? "Ошибки по разделам:"
                  : "Ката кетирилген бөлүмдөр:"}
              </strong>{" "}
              {resultSummary.missedSections}
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-xs text-slate-800">
              <strong>
                {lang === "ru"
                  ? "Индивидуальная рекомендация:"
                  : "Жекече кеңеш:"}
              </strong>{" "}
              {resultSummary.recommendation}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-3 py-6 text-slate-900">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="space-y-1">
            <span className="inline-block rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-blue-700">
              {session.classGrade} • {session.subjectLabel}
            </span>
            <h1 className="text-lg font-extrabold text-slate-900">
              {lang === "ru" ? "Диагностический тест" : "Диагностикалык тест"}
            </h1>
            <p className="text-xs font-semibold text-slate-600">
              {lang === "ru"
                ? `Вопросов: ${session.questionCount} • Время: ${session.durationMinutes} мин.`
                : `Суроолор: ${session.questionCount} • Убакыт: ${session.durationMinutes} мүн.`}
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === "ru" ? "Имя и фамилия ученика" : "Окуучунун аты-жөнү"}
            </label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder={
                lang === "ru"
                  ? "Например: Алина Каримова"
                  : "Мисалы: Алина Каримова"
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>

          <button
            type="button"
            style={{ touchAction: "manipulation" }}
            onClick={handleStart}
            className="w-full rounded-xl bg-[#1b4f8c] py-3 text-sm font-extrabold text-white hover:bg-[#153e70] cursor-pointer"
          >
            {lang === "ru" ? "Начать тест" : "Тестти баштоо"}
          </button>
        </div>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="min-h-screen bg-slate-100 px-3 py-4 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="sticky top-2 z-10 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div className="text-xs font-extrabold text-slate-900">
            {studentName} • {answeredCount}/{questions.length}
          </div>
          <div className="rounded-xl bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
            ⏳ {formattedTimer}
          </div>
        </div>

        <div className="space-y-3">
          {questions.map((q, qIdx) => {
            const chosenIdx = answers[q.id];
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
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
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
                        <span className="flex-1 leading-snug">{opt}</span>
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
          style={{ touchAction: "manipulation" }}
          onClick={() => submitTest(false, null)}
          className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          {submitting
            ? lang === "ru"
              ? "Сохранение..."
              : "Жыйынтык жөнөтүлүүдө..."
            : lang === "ru"
            ? "Завершить тест"
            : "Тестти аяктоо"}
        </button>
      </div>
    </div>
  );
}

export default function StudentDiagnosticSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm font-bold text-slate-800">
          Тест жүктөлүүдө...
        </div>
      }
    >
      <StudentDiagnosticSessionContent />
    </Suspense>
  );
}
