"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type BlitzStatement = {
  id: number;
  subject: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
};

const STATEMENTS: BlitzStatement[] = [
  {
    id: 1,
    subject: "Математика",
    statement: "8 × 7 = 56 болот.",
    isTrue: true,
    explanation: "8 × 7 чынында эле 56.",
  },
  {
    id: 2,
    subject: "География",
    statement: "Ысык-Көл дүйнөдөгү эң терең көлдөрдүн бири.",
    isTrue: true,
    explanation: "Туура, Ысык-Көл — терең тоо көлү.",
  },
  {
    id: 3,
    subject: "Математика",
    statement: "Тик бурчтуктун бардык жактары сөзсүз бирдей болот.",
    isTrue: false,
    explanation: "Карама-каршы жактары гана бирдей; баары бирдей болсо — квадрат.",
  },
  {
    id: 4,
    subject: "Табият таануу",
    statement: "Суу 100°C температурада (нормалдуу басымда) кайнатат.",
    isTrue: true,
    explanation: "Туура, 100°C — суунун кайнаган чекити.",
  },
  {
    id: 5,
    subject: "Кыргыз тили",
    statement: "«Китеп» сөзүндө 3 үндүү тыбыш бар.",
    isTrue: false,
    explanation: "«Китеп» сөзүндө 2 үндүү тыбыш бар: и, е.",
  },
  {
    id: 6,
    subject: "Математика",
    statement: "1 километрде 1000 метр бар.",
    isTrue: true,
    explanation: "Туура, 1 км = 1000 м.",
  },
  {
    id: 7,
    subject: "Астрономия",
    statement: "Жер Күндү 24 саатта бир жолу толук айланып чыгат.",
    isTrue: false,
    explanation: "24 саатта өз огун айланат, ал эми Күндү 1 жылда айланат.",
  },
  {
    id: 8,
    subject: "Тарых",
    statement: "Бишкек — Кыргыз Республикасынын борбор шаары.",
    isTrue: true,
    explanation: "Туура, Бишкек — борбор шаар.",
  },
];

const TOTAL_TIME = 40;

export default function TrueFalseBlitzPage() {
  const router = useRouter();

  const [phase, setPhase] = useState<"start" | "playing" | "finished">("start");
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [stepIndex, setStepIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const currentItem = STATEMENTS[stepIndex % STATEMENTS.length];

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  useEffect(() => {
    if (phase !== "playing") return;

    if (timeLeft <= 0) {
      setPhase("finished");
      return;
    }

    const id = window.setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(id);
  }, [phase, timeLeft]);

  const startGame = () => {
    setTimeLeft(TOTAL_TIME);
    setStepIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setLastFeedback(null);
    setPhase("playing");
  };

  const handleAnswer = useCallback(
    (choice: boolean) => {
      if (phase !== "playing") return;

      setAnsweredCount((prev) => prev + 1);

      if (choice === currentItem.isTrue) {
        const nextStreak = streak + 1;
        const bonus = Math.min((nextStreak - 1) * 20, 100);
        const earned = 100 + bonus;

        setStreak(nextStreak);
        setBestStreak((prev) => Math.max(prev, nextStreak));
        setCorrectCount((prev) => prev + 1);
        setScore((prev) => prev + earned);
        setLastFeedback({
          ok: true,
          text: `+${earned} упай • ${currentItem.explanation}`,
        });
      } else {
        setStreak(0);
        setLastFeedback({
          ok: false,
          text: `Ката! ${currentItem.explanation}`,
        });
      }

      setStepIndex((prev) => prev + 1);
    },
    [currentItem, phase, streak]
  );

  useEffect(() => {
    if (phase !== "playing") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "1") {
        handleAnswer(true);
      } else if (e.key === "ArrowRight" || e.key === "2") {
        handleAnswer(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleAnswer, phase]);

  const accuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const progressPercent = Math.max(0, (timeLeft / TOTAL_TIME) * 100);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#1e40af] text-white px-6 py-4 shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <button
            type="button"
            onClick={handleGoBack}
            className="rounded-lg bg-white/15 px-3.5 py-1.5 text-sm font-medium hover:bg-white/25 transition cursor-pointer"
          >
            ← Артка
          </button>
          <h1 className="text-lg font-bold">«Туура же Ката» блиц</h1>
          <span className="text-xs bg-white/15 px-3 py-1 rounded-full">
            40 сек
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        {phase === "start" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-3xl">
              ⚡
            </div>
            <h2 className="mb-3 text-3xl font-extrabold text-slate-900">
              «Туура же Ката» блиц
            </h2>
            <p className="mx-auto mb-6 max-w-xl text-slate-600">
              40 секунддун ичинде экрандагы ырастоонун туура же ката экенин бат белгилеңиз. Ката кетирбей удаа туура тапкан сайын серия өсүп, кошумча упай берилет!
            </p>

            <div className="mx-auto mb-8 grid max-w-lg grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                <div className="font-bold text-blue-700">40 сек</div>
                <div className="text-slate-500">Жалпы убакыт</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                <div className="font-bold text-emerald-700">+100 &amp; бонус</div>
                <div className="text-slate-500">Серия упайы</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                <div className="font-bold text-amber-700">1 / 2 баскыч</div>
                <div className="text-slate-500">Тез башкаруу</div>
              </div>
            </div>

            <button
              onClick={startGame}
              className="rounded-xl bg-[#1e40af] px-8 py-4 text-lg font-bold text-white shadow hover:bg-blue-800 transition cursor-pointer"
            >
              Блицти баштоо
            </button>
          </div>
        )}

        {phase === "playing" && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-center">
              <div>
                <div className="text-xs text-slate-500">Убакыт</div>
                <div
                  className={`text-2xl font-extrabold ${
                    timeLeft <= 8 ? "text-rose-600" : "text-blue-700"
                  }`}
                >
                  {timeLeft} сек
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Серия</div>
                <div className="text-2xl font-extrabold text-amber-600">
                  🔥 {streak}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Упай</div>
                <div className="text-2xl font-extrabold text-emerald-600">
                  {score}
                </div>
              </div>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 mb-4">
                {currentItem.subject} • #{answeredCount + 1}
              </span>

              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
                {currentItem.statement}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => handleAnswer(true)}
                className="flex flex-col items-center justify-center rounded-2xl bg-emerald-600 py-6 px-4 text-white shadow hover:bg-emerald-700 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="text-2xl font-extrabold">✓ Туура</span>
                <span className="mt-1 text-xs text-emerald-100">
                  Баскыч: 1 же ←
                </span>
              </button>

              <button
                onClick={() => handleAnswer(false)}
                className="flex flex-col items-center justify-center rounded-2xl bg-rose-600 py-6 px-4 text-white shadow hover:bg-rose-700 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="text-2xl font-extrabold">✕ Ката</span>
                <span className="mt-1 text-xs text-rose-100">
                  Баскыч: 2 же →
                </span>
              </button>
            </div>

            {lastFeedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                  lastFeedback.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {lastFeedback.text}
              </div>
            )}
          </div>
        )}

        {phase === "finished" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="mb-2 text-3xl font-extrabold text-slate-900">
              Блиц аяктады!
            </h2>
            <p className="mb-6 text-slate-600">
              Мыкты аракет! Төмөндө сиздин жыйынтыгыңыз:
            </p>

            <div className="mx-auto mb-8 grid max-w-xl grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <div className="text-xs text-slate-500">Жалпы упай</div>
                <div className="text-2xl font-extrabold text-blue-700">
                  {score}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <div className="text-xs text-slate-500">Туура жооп</div>
                <div className="text-2xl font-extrabold text-emerald-600">
                  {correctCount}/{answeredCount}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <div className="text-xs text-slate-500">Тактык</div>
                <div className="text-2xl font-extrabold text-slate-900">
                  {accuracy}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <div className="text-xs text-slate-500">Макс. серия</div>
                <div className="text-2xl font-extrabold text-amber-600">
                  🔥 {bestStreak}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={startGame}
                className="rounded-xl bg-[#1e40af] px-7 py-3.5 font-bold text-white hover:bg-blue-800 transition cursor-pointer"
              >
                Кайра ойноо
              </button>
              <Link
                href="/games"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3.5 font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Башка оюндар
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}