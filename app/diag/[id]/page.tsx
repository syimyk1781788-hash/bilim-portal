"use client";

// Файл: app/diag/[id]/page.tsx  (окуучу шилтеме аркылуу ушул баракчага кирет)

export const dynamic = "force-dynamic";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

let supabaseClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient | null {
  if (supabaseClient) return supabaseClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  supabaseClient = createClient(url, key);
  return supabaseClient;
}

type Lang = "ky" | "ru";

interface Q {
  id: string;
  questionNumber?: number;
  sectionTitle: string;
  questionText: string;
  options: string[];
  correctIndex: number;
}

interface Sess {
  id: string;
  classGrade: string;
  subjectLabel: string;
  durationMinutes: number;
  lang: Lang;
  questions: Q[];
  expiresAt: string;
}

const T = {
  ky: {
    loading: "Жүктөлүүдө...",
    notFound: "Тест табылган жок. Мугалимден жаңы шилтеме сураңыз.",
    expired: "Бул тесттин мөөнөтү бүттү.",
    name: "Аты-жөнүңүз",
    namePh: "Мисалы: Алина Каримова",
    start: "Тестти баштоо",
    enterName: "Тестти баштоо үчүн аты-жөнүңүздү жазыңыз.",
    questions: "суроо",
    minutes: "мүн.",
    answered: "Белгиленди",
    submit: "Тестти аяктоо",
    submitting: "Сакталууда...",
    confirmLeft: "Жооп берилбеген суроолор бар. Баары бир аяктайсызбы?",
    doneTitle: "Тест аяктады!",
    doneText: "Жыйынтыгыңыз мугалимге жөнөтүлдү.",
    score: "Упайыңыз",
    already: "Бул аты-жөн менен тест буга чейин тапшырылган.",
    saveError: "Жыйынтык сакталган жок. Интернетти текшерип, кайра басыңыз.",
    timeUp: "убакыт бүттү",
    noAnswer: "жоопсуз",
    mainSection: "Негизги бөлүм",
    noMistakes: "Ката табылган жок",
  },
  ru: {
    loading: "Загрузка...",
    notFound: "Тест не найден. Попросите у учителя новую ссылку.",
    expired: "Срок действия этого теста истёк.",
    name: "Ваше имя и фамилия",
    namePh: "Например: Алина Каримова",
    start: "Начать тест",
    enterName: "Введите имя и фамилию, чтобы начать тест.",
    questions: "вопросов",
    minutes: "мин.",
    answered: "Отвечено",
    submit: "Завершить тест",
    submitting: "Сохранение...",
    confirmLeft: "Есть вопросы без ответа. Всё равно завершить?",
    doneTitle: "Тест завершён!",
    doneText: "Ваш результат отправлен учителю.",
    score: "Ваш балл",
    already: "Тест под этим именем уже был сдан.",
    saveError: "Результат не сохранён. Проверьте интернет и нажмите ещё раз.",
    timeUp: "время вышло",
    noAnswer: "без ответа",
    mainSection: "Основной раздел",
    noMistakes: "Ошибок нет",
  },
} as const;

function levelLabel(percent: number, lang: Lang): string {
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

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Ар окуучуга суроолордун тартиби жана варианттар (A/B/C/D) өзүнчө аралашат
function prepareForStudent(questions: Q[]): Q[] {
  return shuffle(questions).map((q) => {
    const correct = q.options[q.correctIndex];
    const opts = shuffle(q.options);
    return { ...q, options: opts, correctIndex: opts.indexOf(correct) };
  });
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function StudentDiagnosticContent() {
  const params = useParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(params?.id)
    ? String(params.id[0] ?? "")
    : String(params?.id ?? "");

  const [session, setSession] = useState<Sess | null>(null);
  const [state, setState] = useState<"loading" | "notfound" | "expired" | "ready">("loading");
  const [name, setName] = useState("");
  const [started, setStarted] = useState(false);
  const [qs, setQs] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState<{ score: number; max: number } | null>(null);

  const answersRef = useRef<Record<string, number>>({});
  const submittedRef = useRef(false);
  answersRef.current = answers;

  const lang: Lang = session?.lang ?? "ky";
  const t = T[lang];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!sessionId) {
        if (!cancelled) setState("notfound");
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) {
        if (!cancelled) setState("notfound");
        return;
      }
      let sess: Sess | null = null;
      try {
        const { data } = await supabase
          .from("diagnostic_sessions")
          .select("*")
          .eq("id", sessionId)
          .maybeSingle();
        if (data) {
          sess = {
            id: data.id,
            classGrade: data.class_grade,
            subjectLabel: data.subject_label,
            durationMinutes: Number(data.duration_minutes) || 15,
            lang: data.lang === "ru" ? "ru" : "ky",
            questions: Array.isArray(data.questions_snapshot) ? data.questions_snapshot : [],
            expiresAt: data.expires_at,
          };
        }
      } catch {
        // ignore
      }
      if (cancelled) return;
      if (!sess || sess.questions.length === 0) {
        setState("notfound");
        return;
      }
      if (new Date(sess.expiresAt).getTime() <= Date.now()) {
        setSession(sess);
        setState("expired");
        return;
      }
      setSession(sess);
      setState("ready");
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const submit = useCallback(
    async (auto: boolean) => {
      if (!session || submittedRef.current) return;
      const supabase = getSupabaseClient();
      if (!supabase) {
        setMsg(t.saveError);
        return;
      }
      submittedRef.current = true;
      setSubmitting(true);
      setMsg(null);

      const cleanName = name.trim();
      const accountKey = cleanName.toLowerCase().replace(/\s+/g, "_");
      const cur = answersRef.current;

      let score = 0;
      const missed = new Map<string, string[]>();
      qs.forEach((q) => {
        const chosen = cur[q.id];
        if (chosen === q.correctIndex) {
          score += 1;
          return;
        }
        const sec = q.sectionTitle || t.mainSection;
        const num = q.questionNumber ?? qs.indexOf(q) + 1;
        const tag = chosen === undefined ? `№${num} (${t.noAnswer})` : `№${num}`;
        missed.set(sec, [...(missed.get(sec) || []), tag]);
      });

      const max = qs.length;
      const percent = max > 0 ? Math.round((score / max) * 1000) / 10 : 0;
      const missedSections =
        Array.from(missed.entries())
          .map(([sec, nums]) => `${sec} (${nums.join(", ")})`)
          .join("; ") || t.noMistakes;

      // recommendation бош калат: мугалимдин таблицасы ар окуучуга өзүнчө кеңешти өзү түзөт
      const { error } = await supabase.from("diagnostic_submissions").insert({
        id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        session_id: session.id,
        account_key: accountKey,
        student_name: cleanName,
        score,
        max_score: max,
        percent,
        level_label: levelLabel(percent, lang),
        missed_sections: missedSections,
        recommendation: "",
        auto_closed: auto,
        close_reason: auto ? t.timeUp : null,
        submitted_at: new Date().toISOString(),
        expires_at: session.expiresAt,
      });

      if (error) {
        submittedRef.current = false;
        setSubmitting(false);
        setMsg(t.saveError);
        return;
      }

      const result = { score, max };
      setDone(result);
      setSubmitting(false);
    },
    [session, qs, name, lang, t]
  );

  // таймер
  useEffect(() => {
    if (!started || !session) return;
    const endAt = Math.min(
      Date.now() + session.durationMinutes * 60000,
      new Date(session.expiresAt).getTime()
    );
    const tick = () => {
      const left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) submit(true);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [started, session, submit]);

  const handleStart = async () => {
    const clean = name.trim();
    if (!clean) {
      setMsg(t.enterName);
      return;
    }
    setMsg(null);
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data } = await supabase
          .from("diagnostic_submissions")
          .select("id")
          .eq("session_id", sessionId)
          .eq("account_key", clean.toLowerCase().replace(/\s+/g, "_"))
          .limit(1);
        if (data && data.length > 0) {
          setMsg(t.already);
          return;
        }
      } catch {
        // ignore
      }
    }
    setAnswers({});
    setQs(prepareForStudent(session?.questions ?? []));
    submittedRef.current = false;
    setStarted(true);
  };

  const handleSubmitClick = () => {
    const total = qs.length;
    if (Object.keys(answers).length < total && !window.confirm(t.confirmLeft)) return;
    submit(false);
  };

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen bg-slate-100 px-3 py-5 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-4">{children}</div>
    </div>
  );

  if (state === "loading")
    return shell(<p className="p-6 text-center text-sm font-bold">{t.loading}</p>);
  if (state === "notfound")
    return shell(<p className="rounded-2xl bg-white p-6 text-center text-sm font-bold">{t.notFound}</p>);
  if (state === "expired")
    return shell(<p className="rounded-2xl bg-white p-6 text-center text-sm font-bold">{t.expired}</p>);
  if (!session) return null;

  if (done) {
    return shell(
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-extrabold text-emerald-700">{t.doneTitle}</h1>
        <p className="mt-2 text-sm font-semibold text-slate-700">{t.doneText}</p>
        <p className="mt-4 text-2xl font-extrabold text-[#1b4f8c]">
          {t.score}: {done.score} / {done.max}
        </p>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;

  return shell(
    <>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h1 className="text-base font-extrabold text-[#1b4f8c]">
          {session.subjectLabel} • {session.classGrade}
        </h1>
        <p className="mt-1 text-xs font-semibold text-slate-600">
          {session.questions.length} {t.questions} • {session.durationMinutes} {t.minutes}
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-900">
          {msg}
        </div>
      )}

      {!started ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="block text-xs font-bold text-slate-800">{t.name}</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.namePh}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold"
          />
          <button
            type="button"
            style={{ touchAction: "manipulation" }}
            onClick={handleStart}
            className="w-full rounded-xl bg-[#1b4f8c] py-3 text-sm font-extrabold text-white hover:bg-[#153e70] cursor-pointer"
          >
            {t.start}
          </button>
        </div>
      ) : (
        <>
          <div className="sticky top-0 z-10 flex items-center justify-between rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold shadow">
            <span>{name}</span>
            <span>
              {t.answered}: {answeredCount} / {qs.length}
            </span>
            <span className={secondsLeft <= 60 ? "text-rose-600" : "text-slate-900"}>
              ⏳ {fmt(secondsLeft)}
            </span>
          </div>

          {qs.map((q, qIdx) => (
            <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500">{q.sectionTitle}</div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {qIdx + 1}. {q.questionText}
              </div>
              <div className="mt-3 space-y-2">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={`${q.id}-opt-${optIdx}`}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      style={{ touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`flex min-h-[48px] w-full select-none items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-xs font-bold cursor-pointer sm:text-sm ${
                        selected
                          ? "border-blue-600 bg-blue-50 text-blue-950"
                          : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold ${
                          selected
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
          ))}

          <button
            type="button"
            disabled={submitting}
            style={{ touchAction: "manipulation" }}
            onClick={handleSubmitClick}
            className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t.submitting : t.submit}
          </button>
        </>
      )}
    </>
  );
}

export default function StudentDiagnosticPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 px-3 py-5 text-slate-900 sm:px-6">
          <div className="mx-auto max-w-2xl space-y-4">
            <p className="p-6 text-center text-sm font-bold">Жүктөлүүдө...</p>
          </div>
        </div>
      }
    >
      <StudentDiagnosticContent />
    </Suspense>
  );
}