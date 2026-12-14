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
import { getKnowledgeLevel } from "../../../lib/knowledgeLevel";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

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

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(
  q: DiagnosticQuestionItem
): DiagnosticQuestionItem {
  const safeOptions = Array.isArray(q.options) ? q.options : [];
  if (safeOptions.length < 2) {
    return { ...q, options: safeOptions };
  }

  const hasOrderDependentOption = safeOptions.some((opt) => {
    const normalized = String(opt ?? "").trim().toLowerCase();
    return (
      normalized.startsWith("баары туура") ||
      normalized.startsWith("все ответы") ||
      normalized.includes("а жана б") ||
      normalized.includes("а и б")
    );
  });

  if (hasOrderDependentOption) {
    return { ...q, options: [...safeOptions] };
  }

  const tagged = safeOptions.map((text, originalIdx) => ({
    text,
    isCorrect: originalIdx === Number(q.correctIndex),
  }));

  const shuffled = shuffleArray(tagged);
  const nextCorrectIndex = Math.max(
    0,
    shuffled.findIndex((item) => item.isCorrect)
  );

  return {
    ...q,
    options: shuffled.map((item) => item.text),
    correctIndex: nextCorrectIndex,
  };
}

function summarizeQuestionNumbers(nums: number[]): string {
  const uniqueSorted = Array.from(
    new Set(nums.filter((n) => Number.isFinite(n) && n > 0))
  ).sort((a, b) => a - b);
  return uniqueSorted.map((n) => `№${n}`).join(", ");
}

function buildPersonalizedStudentFeedback(params: {
  lang: "ky" | "ru";
  questions: DiagnosticQuestionItem[];
  answers: Record<number, number>;
  score: number;
  maxScore: number;
  percent: number;
  autoClosed: boolean;
  closeReason?: string;
}): {
  missedSectionsText: string;
  recommendationText: string;
} {
  const { lang, questions, answers, autoClosed, closeReason } = params;

  const wrongBySection = new Map<
    string,
    { wrongNums: number[]; unansweredNums: number[]; badPickNums: number[] }
  >();

  questions.forEach((q, idx) => {
    const qNum = Number(q.questionNumber) || idx + 1;
    const secName =
      String(q.sectionTitle || "").trim() ||
      (lang === "ru" ? "Общий раздел" : "Жалпы бөлүм");
    const chosen = answers[idx];
    const hasChosen = chosen !== undefined && chosen !== null;

    if (!hasChosen || chosen !== q.correctIndex) {
      const wInfo = wrongBySection.get(secName) ?? {
        wrongNums: [],
        unansweredNums: [],
        badPickNums: [],
      };
      wInfo.wrongNums.push(qNum);
      if (!hasChosen) {
        wInfo.unansweredNums.push(qNum);
      } else {
        wInfo.badPickNums.push(qNum);
      }
      wrongBySection.set(secName, wInfo);
    }
  });

  if (wrongBySection.size === 0) {
    if (lang === "ru") {
      return {
        missedSectionsText: "Ошибок нет",
        recommendationText: autoClosed
          ? "Пройдите тест заново без выхода с экрана, чтобы зафиксировать полный результат."
          : "Переходите к более сложным задачам, аналитическим вопросам и олимпиадным заданиям по курсу.",
      };
    }
    return {
      missedSectionsText: "Ката табылган жок",
      recommendationText: autoClosed
        ? "Толук жыйынтыкты бекемдөө үчүн тест учурунда өтмөктөн чыкпай кайра аткарып көрүңүз."
        : "Эми татаалыраак маселелерди, талдоочу суроолорду жана олимпиадалык тапшырмаларды аткарыңыз.",
    };
  }

  const sortedWrongSections = Array.from(wrongBySection.entries()).sort(
    (a, b) => b[1].wrongNums.length - a[1].wrongNums.length
  );

  const missedSectionsText = sortedWrongSections
    .map(([sec, info]) => {
      const numsText = summarizeQuestionNumbers(info.wrongNums);
      const extraTag =
        info.unansweredNums.length > 0
          ? lang === "ru"
            ? `, без ответа: ${summarizeQuestionNumbers(info.unansweredNums)}`
            : `, жоопсуз: ${summarizeQuestionNumbers(info.unansweredNums)}`
          : "";
      return `${sec} (${numsText}${extraTag})`;
    })
    .join("; ");

  const perItemAdvices = sortedWrongSections.map(([sec, info]) => {
    const qList = summarizeQuestionNumbers(info.wrongNums);
    const hasUnanswered = info.unansweredNums.length > 0;
    const hasBadPick = info.badPickNums.length > 0;

    if (lang === "ru") {
      const stateHint =
        hasUnanswered && hasBadPick
          ? "проверьте невыбранные и ошибочно отмеченные варианты"
          : hasUnanswered
          ? "дайте ответ на пропущенные вопросы"
          : "сверьте правила и выберите верный вариант";
      return `${qList} («${sec}»): ${stateHint} и разберите аналогичные задания по этому разделу.`;
    }

    const kyStateHint =
      hasUnanswered && hasBadPick
        ? "белгиленбей калган жана туура эмес тандалган суроолорду тактаңыз"
        : hasUnanswered
        ? "белгиленбей калган суроолорго жооп берип көрүңүз"
        : "эрежесин кайталап, туура вариантын табыңыз";
    return `${qList} («${sec}»): ${kyStateHint} жана ушул бөлүмдөгү окшош мисалдарды иштеңиз.`;
  });

  if (autoClosed) {
    const closeNote =
      lang === "ru"
        ? `Из-за выхода с экрана (${closeReason || "выход"}) не дорешаны ${perItemAdvices.join(" ")}`
        : `Экрандан чыгып кеткендиктен (${closeReason || "чыгуу"}) төмөнкү суроолор боюнча кайталаңыз: ${perItemAdvices.join(" ")}`;
    return {
      missedSectionsText,
      recommendationText: closeNote,
    };
  }

  return {
    missedSectionsText,
    recommendationText: perItemAdvices.join(" "),
  };
}

const STUDENT_TEXT = {
  ky: {
    loading: "Тест жүктөлүүдө...",
    expiredTitle: "Шилтеме активдүү эмес же 12 сааттык мөөнөтү бүткөн",
    expiredDesc:
      "Диагностикалык тест шилтемеси түзүлгөндөн 12 саат өткөндө автоматтык түрдө өчөт. Мугалимден жаңы шилтеме сураңыз.",
    alreadyTitle: "Бул аккаунт менен тест буга чейин тапшырылган",
    alreadyDesc:
      "Эрежеге ылайык бир аккаунт менен бир жолу гана кирүүгө уруксат берилет.",
    autoClosedTitle: "Тесттен чыккандыктан автоматтык жабылды",
    finishedTitle: "Тест аяктады!",
    studentLabel: "Окуучу",
    pointsLabel: "упай",
    sentToTeacher:
      "Жыйынтыгыңыз мугалимдин аналитикалык таблицасына жөнөтүлдү.",
    entryTitle: "Диагностикалык тестке кирүү",
    qCountShort: "Суроо саны",
    durationShort: "Убакыт",
    minutesShort: "мүн.",
    langShort: "Тил",
    kyName: "Кыргызча",
    ruName: "Орусча",
    warningBox:
      "Эскертүү: Бир аккаунт менен 1 жолу гана тапшыра аласыз. Тест учурунда башка өтмөккө өтсөңүз же экрандан чыксаңыз, тест автоматтык жабылып, жоопторуңуз ошол бойдон жөнөтүлөт.",
    nameInputLabel: "Аты-жөнүңүздү жазыңыз (Фамилиясы, Аты)",
    namePlaceholder: "Мисалы: Асанов Бектур",
    startBtn: "Тестти баштоо",
    doNotLeave:
      "Чыкпаңыз! Башка өтмөккө өтсөңүз тест автоматтык жабылат.",
    submitBtn: "Тестти бүтүрүү жана жөнөтүү",
    reasonTimeOut: "Убакыт бүттү",
    reasonTabSwitch: "Башка өтмөккө/терезеге өттү",
    reasonScreenExit: "Тест экранынан чыкты",
  },
  ru: {
    loading: "Загрузка теста...",
    expiredTitle: "Ссылка неактивна или срок действия 12 часов истёк",
    expiredDesc:
      "Ссылка на диагностический тест автоматически удаляется через 12 часов после создания. Запросите новую ссылку у учителя.",
    alreadyTitle: "Тест по этому аккаунту уже был пройден",
    alreadyDesc:
      "По правилам разрешён только один вход с одного аккаунта.",
    autoClosedTitle: "Тест автоматически закрыт при выходе с экрана",
    finishedTitle: "Тест завершён!",
    studentLabel: "Ученик",
    pointsLabel: "баллов",
    sentToTeacher:
      "Ваш результат отправлен в аналитическую таблицу учителя.",
    entryTitle: "Вход в диагностический тест",
    qCountShort: "Вопросов",
    durationShort: "Время",
    minutesShort: "мин.",
    langShort: "Язык",
    kyName: "Кыргызский",
    ruName: "Русский",
    warningBox:
      "Внимание: Пройти тест можно только 1 раз с одного аккаунта. Если во время теста вы перейдёте на другую вкладку или покинете экран теста, тест автоматически закроется и ответы отправятся в текущем виде.",
    nameInputLabel: "Введите ваши ФИО (Фамилия, Имя)",
    namePlaceholder: "Например: Асанов Бектур",
    startBtn: "Начать тест",
    doNotLeave:
      "Не выходите! При переходе на другую вкладку тест закроется автоматически.",
    submitBtn: "Завершить и отправить тест",
    reasonTimeOut: "Время вышло",
    reasonTabSwitch: "Переход на другую вкладку/окно",
    reasonScreenExit: "Выход с экрана теста",
  },
} as const;

function StudentDiagnosticTestContent() {
  const params = useParams<{ sessionId?: string | string[] }>();
  const rawSessionId = params?.sessionId;
  const sessionId = Array.isArray(rawSessionId)
    ? String(rawSessionId[0] ?? "")
    : String(rawSessionId ?? "");

  const [session, setSession] = useState<DiagnosticSessionRecord | null>(null);
  const [shuffledQuestions, setShuffledQuestions] = useState<
    DiagnosticQuestionItem[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [expiredOrMissing, setExpiredOrMissing] = useState(false);

  const [studentName, setStudentName] = useState("");
  const [accountId, setAccountId] = useState("");
  const [started, setStarted] = useState(false);
  const [alreadyUsed, setAlreadyUsed] = useState(false);
  const [finishedSummary, setFinishedSummary] = useState<{
    score: number;
    maxScore: number;
    percent: number;
    autoClosed: boolean;
  } | null>(null);

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const submittedRef = useRef(false);
  const answersRef = useRef<Record<number, number>>({});
  answersRef.current = answers;

  const shuffledQuestionsRef = useRef<DiagnosticQuestionItem[]>([]);
  shuffledQuestionsRef.current = shuffledQuestions;

  const activeLang: "ky" | "ru" = session?.lang === "ru" ? "ru" : "ky";
  const t = STUDENT_TEXT[activeLang];

  useEffect(() => {
    try {
      let existing = window.localStorage.getItem("bilim_student_account_key");
      if (!existing) {
        existing = `acc-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;
        window.localStorage.setItem("bilim_student_account_key", existing);
      }
      setAccountId(existing);
    } catch {
      setAccountId(`acc-${Date.now()}`);
    }
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;

    async function loadSession() {
      setLoading(true);
      const nowMs = Date.now();
      let found: DiagnosticSessionRecord | null = null;

      try {
        const rawLocal = window.localStorage.getItem(
          `bilim_diag_session_lookup:${sessionId}`
        );
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal) as DiagnosticSessionRecord;
          if (new Date(parsed.expiresAt).getTime() > nowMs) {
            found = parsed;
          } else {
            window.localStorage.removeItem(
              `bilim_diag_session_lookup:${sessionId}`
            );
          }
        }
      } catch {
        // ignore
      }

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
        // ignore
      }

      if (cancelled) return;
      if (!found) {
        setExpiredOrMissing(true);
      } else {
        setSession(found);
        setSecondsLeft(found.durationMinutes * 60);

        const shuffleCacheKey = `bilim_diag_shuffled:${found.id}`;
        let prepared: DiagnosticQuestionItem[] | null = null;
        try {
          const cachedRaw = window.sessionStorage.getItem(shuffleCacheKey);
          if (cachedRaw) {
            const parsedCache = JSON.parse(cachedRaw) as DiagnosticQuestionItem[];
            if (Array.isArray(parsedCache) && parsedCache.length > 0) {
              prepared = parsedCache;
            }
          }
        } catch {
          // ignore
        }

        if (!prepared) {
          prepared = (found.questions ?? []).map(shuffleQuestionOptions);
          try {
            window.sessionStorage.setItem(
              shuffleCacheKey,
              JSON.stringify(prepared)
            );
          } catch {
            // ignore
          }
        }

        setShuffledQuestions(prepared);
      }
      setLoading(false);
    }

    loadSession();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const usedKey = useMemo(
    () =>
      `bilim_diag_used:${sessionId}:${accountId}:${studentName.trim().toLowerCase()}`,
    [sessionId, accountId, studentName]
  );

  const finalizeSubmission = useCallback(
    async (autoClosed: boolean, closeReason?: string) => {
      if (!session || submittedRef.current) return;
      submittedRef.current = true;

      const langKey: "ky" | "ru" = session.lang === "ru" ? "ru" : "ky";

      const activeQuestions =
        shuffledQuestionsRef.current.length > 0
          ? shuffledQuestionsRef.current
          : session.questions;

      const currentAnswers = answersRef.current;
      let score = 0;

      activeQuestions.forEach((q, idx) => {
        if (currentAnswers[idx] === q.correctIndex) {
          score += 1;
        }
      });

      const maxScore = activeQuestions.length || session.questionCount;
      const percent =
        maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
      const level = getKnowledgeLevel(percent, langKey);

      const { missedSectionsText, recommendationText } =
        buildPersonalizedStudentFeedback({
          lang: langKey,
          questions: activeQuestions,
          answers: currentAnswers,
          score,
          maxScore,
          percent,
          autoClosed,
          closeReason,
        });

      const row = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sessionId: session.id,
        accountKey: accountId,
        studentName: studentName.trim(),
        score,
        maxScore,
        percent,
        levelLabel: level.label,
        missedSections: missedSectionsText,
        recommendation: recommendationText,
        autoClosed,
        closeReason: closeReason || null,
        submittedAt: new Date().toISOString(),
        expiresAt: session.expiresAt,
      };

      try {
        window.localStorage.setItem(usedKey, "1");
        window.localStorage.setItem(
          `bilim_diag_acc_used:${session.id}:${accountId}`,
          "1"
        );

        const subKey = `bilim_diag_subs_v2:${session.id}`;
        const existingRaw = window.localStorage.getItem(subKey);
        const existingArr = existingRaw ? JSON.parse(existingRaw) : [];
        existingArr.push(row);
        window.localStorage.setItem(subKey, JSON.stringify(existingArr));
      } catch {
        // ignore
      }

      try {
        await supabase.from("diagnostic_submissions").insert({
          session_id: row.sessionId,
          account_key: row.accountKey,
          student_name: row.studentName,
          score: row.score,
          max_score: row.maxScore,
          percent: row.percent,
          level_label: row.levelLabel,
          missed_sections: row.missedSections,
          recommendation: row.recommendation,
          auto_closed: row.autoClosed,
          close_reason: row.closeReason,
          submitted_at: row.submittedAt,
          expires_at: row.expiresAt,
        });
      } catch {
        // ignore
      }

      setStarted(false);
      setFinishedSummary({
        score,
        maxScore,
        percent,
        autoClosed,
      });
    },
    [session, accountId, studentName, usedKey]
  );

  useEffect(() => {
    if (!started || finishedSummary) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finalizeSubmission(true, t.reasonTimeOut);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, finishedSummary, finalizeSubmission, t.reasonTimeOut]);

  useEffect(() => {
    if (!started || finishedSummary) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        finalizeSubmission(true, t.reasonTabSwitch);
      }
    };

    const handleWindowBlur = () => {
      finalizeSubmission(true, t.reasonScreenExit);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [
    started,
    finishedSummary,
    finalizeSubmission,
    t.reasonTabSwitch,
    t.reasonScreenExit,
  ]);

  const handleStartTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !studentName.trim()) return;

    const localAccountUsed =
      window.localStorage.getItem(
        `bilim_diag_acc_used:${session.id}:${accountId}`
      ) === "1";
    const localNameUsed = window.localStorage.getItem(usedKey) === "1";

    let dbUsed = false;
    try {
      const { data } = await supabase
        .from("diagnostic_submissions")
        .select("id")
        .eq("session_id", session.id)
        .eq("account_key", accountId)
        .maybeSingle();
      if (data) dbUsed = true;
    } catch {
      // ignore
    }

    if (localAccountUsed || localNameUsed || dbUsed) {
      setAlreadyUsed(true);
      return;
    }

    submittedRef.current = false;
    setStarted(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm font-bold text-slate-900">
        {t.loading}
      </div>
    );
  }

  if (expiredOrMissing || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-900 shadow-sm">
          <h1 className="text-base font-extrabold text-rose-700">
            {t.expiredTitle}
          </h1>
          <p className="mt-2 text-xs text-slate-700">{t.expiredDesc}</p>
        </div>
      </div>
    );
  }

  if (alreadyUsed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-center text-slate-900 shadow-sm">
          <h1 className="text-base font-extrabold text-amber-800">
            {t.alreadyTitle}
          </h1>
          <p className="mt-2 text-xs text-slate-700">{t.alreadyDesc}</p>
        </div>
      </div>
    );
  }

  if (finishedSummary) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-900 shadow-sm">
          <h1 className="text-lg font-extrabold text-slate-900">
            {finishedSummary.autoClosed
              ? t.autoClosedTitle
              : t.finishedTitle}
          </h1>
          <p className="mt-2 text-xs font-semibold text-slate-700">
            {t.studentLabel}:{" "}
            <strong className="text-slate-900">{studentName}</strong>
          </p>
          <div className="mt-4 rounded-xl bg-blue-50 p-4">
            <p className="text-2xl font-extrabold text-blue-900">
              {finishedSummary.score} / {finishedSummary.maxScore}{" "}
              {t.pointsLabel} ({finishedSummary.percent}%)
            </p>
          </div>
          <p className="mt-3 text-xs text-slate-600">{t.sentToTeacher}</p>
        </div>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <form
          onSubmit={handleStartTest}
          className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm"
        >
          <div>
            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-extrabold text-blue-800">
              {session.classGrade} • {session.subjectLabel}
            </span>
            <h1 className="mt-2 text-lg font-extrabold text-slate-900">
              {t.entryTitle}
            </h1>
            <p className="mt-1 text-xs text-slate-700">
              {t.qCountShort}: <strong>{session.questionCount}</strong> •{" "}
              {t.durationShort}:{" "}
              <strong>
                {session.durationMinutes} {t.minutesShort}
              </strong>{" "}
              • {t.langShort}:{" "}
              <strong>{activeLang === "ru" ? t.ruName : t.kyName}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] font-semibold text-rose-900">
            {t.warningBox}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-900">
              {t.nameInputLabel}
            </label>
            <input
              type="text"
              required
              placeholder={t.namePlaceholder}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 caret-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#1b4f8c] py-3 text-sm font-extrabold text-white hover:bg-[#153e70] cursor-pointer"
          >
            {t.startBtn}
          </button>
        </form>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const displayQuestions =
    shuffledQuestions.length > 0 ? shuffledQuestions : session.questions;

  return (
    <div className="min-h-screen select-none bg-slate-100 px-3 py-5 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="sticky top-2 z-20 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm">
          <div>
            <p className="text-xs font-extrabold text-slate-900">
              {studentName} — {session.subjectLabel} ({session.classGrade})
            </p>
            <p className="text-[11px] font-semibold text-rose-700">
              {t.doNotLeave}
            </p>
          </div>
          <div className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white">
            ⏱ {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
        </div>

        {displayQuestions.map((q, qIdx) => (
          <div
            key={q.id || qIdx}
            className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm"
          >
            <p className="text-[11px] font-bold text-blue-800">
              {q.sectionTitle}
            </p>
            <h2 className="mt-1 text-sm font-extrabold text-slate-900">
              {q.questionNumber}. {q.questionText}
            </h2>

            <div className="mt-3 space-y-2">
              {q.options.map((opt, optIdx) => {
                const checked = answers[qIdx] === optIdx;
                return (
                  <label
                    key={optIdx}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-xs font-semibold transition ${
                      checked
                        ? "border-blue-600 bg-blue-50 text-slate-950"
                        : "border-slate-200 bg-white text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${qIdx}`}
                      checked={checked}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                    <span className="text-slate-900">{opt}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => finalizeSubmission(false)}
            className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
          >
            {t.submitBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StudentDiagnosticTestPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm font-bold text-slate-900">
          {STUDENT_TEXT.ky.loading}
        </div>
      }
    >
      <StudentDiagnosticTestContent />
    </Suspense>
  );
}