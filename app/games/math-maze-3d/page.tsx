"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type GradeGroup = "1-2" | "3-4" | "5-6" | "7-9";

type MazeQuestion = {
  prompt: string;
  options: [number, number, number];
  correctLane: 0 | 1 | 2;
  answer: number;
  hint: string;
  isCustom?: boolean;
};

type MistakeItem = {
  prompt: string;
  chosen: number;
  answer: number;
};

const TOTAL_GATES = 6;

const GRADE_LABELS: Record<GradeGroup, string> = {
  "1-2": "1–2-класс",
  "3-4": "3–4-класс",
  "5-6": "5–6-класс",
  "7-9": "7–9-класс",
};

const INITIAL_QUESTION: MazeQuestion = {
  prompt: "8 × 7 = ?",
  options: [48, 56, 64],
  correctLane: 1,
  answer: 56,
  hint: "8 × 7 = 56",
};

function generateQuestion(grade: GradeGroup, step: number): MazeQuestion {
  const rand = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  let prompt = "";
  let answer = 0;
  let hint = "";

  if (grade === "1-2") {
    const mode = step % 3;
    if (mode === 0) {
      const a = rand(4, 15);
      const b = rand(3, 14);
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      hint = `${a} + ${b} = ${answer}`;
    } else if (mode === 1) {
      const a = rand(12, 29);
      const b = rand(2, a - 1);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      hint = `${a} − ${b} = ${answer}`;
    } else {
      const a = rand(10, 45);
      const b = rand(5, 25);
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      hint = `${a} + ${b} = ${answer}`;
    }
  } else if (grade === "3-4") {
    const mode = step % 3;
    if (mode === 0) {
      const a = rand(2, 9);
      const b = rand(3, 9);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      hint = `${a} × ${b} = ${answer}`;
    } else if (mode === 1) {
      const b = rand(2, 9);
      const ans = rand(2, 9);
      const a = b * ans;
      answer = ans;
      prompt = `${a} ÷ ${b} = ?`;
      hint = `${b} × ${ans} = ${a}`;
    } else {
      const a = rand(120, 450);
      const b = rand(40, 220);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      hint = `${a} − ${b} = ${answer}`;
    }
  } else if (grade === "5-6") {
    const mode = step % 3;
    if (mode === 0) {
      const b = rand(6, 12);
      const ans = rand(7, 16);
      const a = b * ans;
      answer = ans;
      prompt = `${a} ÷ ${b} = ?`;
      hint = `${b} × ${ans} = ${a}`;
    } else if (mode === 1) {
      const a = rand(11, 24);
      const b = rand(3, 8);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      hint = `${a} × ${b} = ${answer}`;
    } else {
      const a = rand(10, 20);
      const b = rand(2, 5);
      const c = rand(6, 25);
      answer = a * b + c;
      prompt = `${a} × ${b} + ${c} = ?`;
      hint = `Алгач ${a} × ${b} = ${a * b}, анан + ${c} = ${answer}`;
    }
  } else {
    // 7-9 класс: квадраттар, көбөйтүү жана кашаалуу мисалдар
    const mode = step % 3;
    if (mode === 0) {
      const base = rand(6, 15);
      answer = base * base;
      prompt = `${base}² = ?`;
      hint = `${base} × ${base} = ${answer}`;
    } else if (mode === 1) {
      const a = rand(14, 35);
      const b = rand(4, 15);
      const c = rand(2, 6);
      answer = (a - b) * c;
      prompt = `(${a} − ${b}) × ${c} = ?`;
      hint = `Кашаанын ичи ${a - b}, анан × ${c} = ${answer}`;
    } else {
      const a = rand(12, 28);
      const b = rand(4, 9);
      const c = rand(10, 35);
      answer = a * b - c;
      prompt = `${a} × ${b} − ${c} = ?`;
      hint = `Алгач ${a} × ${b} = ${a * b}, анан − ${c} = ${answer}`;
    }
  }

  const wrongSet = new Set<number>();
  while (wrongSet.size < 2) {
    const spread = grade === "1-2" ? 6 : grade === "3-4" ? 10 : 18;
    const delta = rand(-spread, spread);
    const candidate = answer + (delta === 0 ? 3 : delta);
    if (candidate > 0 && candidate !== answer) {
      wrongSet.add(candidate);
    }
  }
  const wrongs = Array.from(wrongSet);

  const correctLane = rand(0, 2) as 0 | 1 | 2;
  const options: [number, number, number] = [0, 0, 0];
  let wIdx = 0;
  for (let i = 0; i < 3; i++) {
    if (i === correctLane) {
      options[i] = answer;
    } else {
      options[i] = wrongs[wIdx++];
    }
  }

  return { prompt, options, correctLane, answer, hint };
}

function playTone(ok: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = ok ? "triangle" : "sawtooth";
    osc.frequency.setValueAtTime(ok ? 520 : 180, ctx.currentTime);
    if (ok) {
      osc.frequency.exponentialRampToValueAtTime(840, ctx.currentTime + 0.16);
    }
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch {
    // аудио бөгөттөлсө этибарга албайбыз
  }
}

export default function MathMaze3DPage() {
  const router = useRouter();

  const [grade, setGrade] = useState<GradeGroup>("5-6");
  const [gateIndex, setGateIndex] = useState(0);
  const [question, setQuestion] = useState<MazeQuestion>(INITIAL_QUESTION);
  const [playerLane, setPlayerLane] = useState<0 | 1 | 2>(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [gateOpen, setGateOpen] = useState(false);
  const [wrongLane, setWrongLane] = useState<number | null>(null);
  const [botProgress, setBotProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [secondsOnGate, setSecondsOnGate] = useState(0);
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  const [showCustomBox, setShowCustomBox] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [customAnswer, setCustomAnswer] = useState("");
  const [customW1, setCustomW1] = useState("");
  const [customW2, setCustomW2] = useState("");

  useEffect(() => {
    setQuestion(generateQuestion("5-6", 0));
  }, []);

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  useEffect(() => {
    if (finished || gateOpen) return;
    const t = window.setInterval(() => {
      setSecondsOnGate((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [finished, gateOpen]);

  useEffect(() => {
    if (finished || gateOpen) return;
    const speedMap: Record<GradeGroup, number> = {
      "1-2": 0.5,
      "3-4": 0.65,
      "5-6": 0.85,
      "7-9": 1.0,
    };
    const stepSize = speedMap[grade];
    const interval = window.setInterval(() => {
      setBotProgress((prev) =>
        prev >= 95 ? 95 : Math.min(95, prev + stepSize)
      );
    }, 900);
    return () => window.clearInterval(interval);
  }, [finished, gateOpen, grade]);

  const handleSelectLane = useCallback(
    (lane: 0 | 1 | 2) => {
      if (gateOpen || finished) return;
      setPlayerLane(lane);

      if (lane === question.correctLane) {
        const turboBonus = secondsOnGate <= 7 ? 10 : 0;
        const gained = 20 + streak * 5 + turboBonus;
        setScore((prev) => prev + gained);
        setStreak((prev) => prev + 1);
        setGateOpen(true);
        setWrongLane(null);
        if (soundOn) playTone(true);
        setStatusMsg({
          ok: true,
          text: `Мыкты! ${lane + 1}-тилке ачылды (+${gained} упай${
            turboBonus > 0 ? ", +10 турбо бонус!" : ""
          }). ${question.hint}`,
        });
      } else {
        setStreak(0);
        setWrongLane(lane);
        setMistakes((prev) => [
          ...prev,
          {
            prompt: question.prompt,
            chosen: question.options[lane],
            answer: question.answer,
          },
        ]);
        if (soundOn) playTone(false);
        setStatusMsg({
          ok: false,
          text: `Бул дарбаза жабык! ${question.options[lane]} туура эмес. Башка тилкени тандаңыз!`,
        });
      }
    },
    [finished, gateOpen, question, secondsOnGate, soundOn, streak]
  );

  const handleAdvanceNext = useCallback(() => {
    setGateOpen(false);
    setWrongLane(null);
    setStatusMsg(null);
    setPlayerLane(1);
    setSecondsOnGate(0);

    const nextIdx = gateIndex + 1;
    if (nextIdx >= TOTAL_GATES) {
      setFinished(true);
    } else {
      setGateIndex(nextIdx);
      setQuestion(generateQuestion(grade, nextIdx));
    }
  }, [gateIndex, grade]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finished || showCustomBox) return;
      if (gateOpen) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleAdvanceNext();
        }
        return;
      }
      if (e.key === "1" || e.key === "ArrowLeft") handleSelectLane(0);
      if (e.key === "2" || e.key === "ArrowUp") handleSelectLane(1);
      if (e.key === "3" || e.key === "ArrowRight") handleSelectLane(2);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finished, gateOpen, handleAdvanceNext, handleSelectLane, showCustomBox]);

  const handleAddCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const ans = Number(customAnswer.trim());
    const w1 = Number(customW1.trim());
    const w2 = Number(customW2.trim());
    const title = customPrompt.trim();

    if (!title || Number.isNaN(ans) || Number.isNaN(w1) || Number.isNaN(w2)) {
      return;
    }

    const correctLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const wrongs = [w1, w2];
    const options: [number, number, number] = [0, 0, 0];
    let wi = 0;
    for (let i = 0; i < 3; i++) {
      options[i] = i === correctLane ? ans : wrongs[wi++];
    }

    setQuestion({
      prompt: title.includes("=") || title.includes("?") ? title : `${title} = ?`,
      options,
      correctLane,
      answer: ans,
      hint: `Туура жооп: ${ans}`,
      isCustom: true,
    });
    setGateOpen(false);
    setWrongLane(null);
    setStatusMsg(null);
    setSecondsOnGate(0);
    setCustomPrompt("");
    setCustomAnswer("");
    setCustomW1("");
    setCustomW2("");
    setShowCustomBox(false);
  };

  const restartGame = (newGrade: GradeGroup = grade) => {
    setGrade(newGrade);
    setGateIndex(0);
    setQuestion(generateQuestion(newGrade, 0));
    setPlayerLane(1);
    setScore(0);
    setStreak(0);
    setGateOpen(false);
    setWrongLane(null);
    setBotProgress(0);
    setSecondsOnGate(0);
    setMistakes([]);
    setStatusMsg(null);
    setFinished(false);
  };

  const playerProgress = finished
    ? 100
    : Math.round(((gateIndex + (gateOpen ? 1 : 0)) / TOTAL_GATES) * 100);

  const laneXClass =
    playerLane === 0
      ? "left-[17%]"
      : playerLane === 1
      ? "left-1/2"
      : "left-[83%]";

  return (
    <main className="min-h-screen bg-[#f4f7fc] text-slate-900">
      <style jsx>{`
        @keyframes roadScroll {
          0% {
            transform: translateY(-28px);
            opacity: 0.2;
          }
          50% {
            opacity: 0.85;
          }
          100% {
            transform: translateY(36px);
            opacity: 0.2;
          }
        }
        .animate-road-line {
          animation: roadScroll 1.1s linear infinite;
        }
      `}</style>

      <header className="bg-[#1e40af] text-white px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleGoBack}
          className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-bold cursor-pointer transition shrink-0"
        >
          ← Артка
        </button>

        <h1 className="text-xs sm:text-base font-extrabold truncate">
          🏎️ 3D Сандар лабиринти &amp; Жарыш ({GRADE_LABELS[grade]})
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs cursor-pointer"
            title="Үн"
          >
            {soundOn ? "🔊" : "🔇"}
          </button>
          <span className="px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-xs font-extrabold">
            {score} упай
          </span>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* КЛАССТЫ ТАНДОО БАСКЫЧТАРЫ */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              {(["1-2", "3-4", "5-6", "7-9"] as GradeGroup[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => restartGame(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    grade === g
                      ? "bg-blue-700 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {GRADE_LABELS[g]}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowCustomBox((v) => !v)}
                className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-300 hover:bg-amber-400 text-slate-950 cursor-pointer transition"
              >
                {showCustomBox ? "✕ Жабуу" : "+ Өз мисалыңды кош"}
              </button>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 text-xs font-extrabold text-slate-700">
              <span>⏱️ {secondsOnGate} сек</span>
              <span>
                Дарбаза: {Math.min(gateIndex + 1, TOTAL_GATES)} / {TOTAL_GATES}
              </span>
              <span className="text-amber-600">🔥 Серия: {streak}</span>
            </div>
          </div>

          {showCustomBox && (
            <form
              onSubmit={handleAddCustomQuestion}
              className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Мисал (мисалы: 15 × 3)
                </label>
                <input
                  type="text"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="15 × 3"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Туура жооп
                </label>
                <input
                  type="number"
                  value={customAnswer}
                  onChange={(e) => setCustomAnswer(e.target.value)}
                  placeholder="45"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  2 башка вариант
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    value={customW1}
                    onChange={(e) => setCustomW1(e.target.value)}
                    placeholder="35"
                    className="w-1/2 px-2 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold outline-none"
                  />
                  <input
                    type="number"
                    value={customW2}
                    onChange={(e) => setCustomW2(e.target.value)}
                    placeholder="50"
                    className="w-1/2 px-2 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold cursor-pointer transition"
              >
                Колдонуу ✓
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <div className="flex justify-between text-[11px] font-extrabold text-blue-800 mb-1">
                <span>🏎️ Сиздин машинаңыз</span>
                <span>{playerProgress}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${playerProgress}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-extrabold text-slate-600 mb-1">
                <span>🤖 Робот-атаандаш</span>
                <span>{Math.round(botProgress)}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-500"
                  style={{ width: `${botProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {finished ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center shadow-sm space-y-5">
            <div className="text-5xl">
              {playerProgress >= botProgress ? "🏆" : "🥈"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {playerProgress >= botProgress
                ? "Жеңиш! Сиз роботтон биринчи келдиңиз!"
                : "Лабиринт аяктады! Дагы бир жолу сынап көрүңүз!"}
            </h2>
            <p className="text-sm text-slate-600">
              Класс: <strong>{GRADE_LABELS[grade]}</strong> • Жалпы упайыңыз:{" "}
              <strong>{score} упай</strong>
            </p>

            {mistakes.length > 0 && (
              <div className="max-w-lg mx-auto text-left rounded-xl bg-rose-50/70 border border-rose-200 p-4 space-y-2">
                <div className="text-xs font-extrabold text-rose-900">
                  Кайталоо үчүн ката кеткен мисалдар ({mistakes.length}):
                </div>
                {mistakes.map((m, idx) => (
                  <div
                    key={idx}
                    className="text-xs text-slate-800 flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-rose-100"
                  >
                    <span className="font-bold">{m.prompt}</span>
                    <span>
                      Сиз: <strong className="text-rose-600">{m.chosen}</strong> •
                      Туура: <strong className="text-emerald-700">{m.answer}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => restartGame(grade)}
                className="px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-extrabold cursor-pointer transition"
              >
                Жаңы мисалдар менен ойноо
              </button>
              <button
                type="button"
                onClick={handleGoBack}
                className="px-6 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold cursor-pointer transition"
              >
                Артка кайтуу
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-2xl bg-gradient-to-b from-[#060d24] via-[#0c1e4a] to-[#12337a] text-white p-4 sm:p-5 relative overflow-hidden min-h-[390px] flex flex-col justify-between shadow-lg border border-blue-900/60">
              <div className="z-20 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-cyan-200">
                  3D Лабиринт трассасы
                </span>
                <div className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-md">
                  {question.prompt}
                </div>
                <span className="text-[11px] font-bold text-sky-200 hidden sm:inline">
                  {secondsOnGate <= 7
                    ? "⚡ Турбо бонус активдүү!"
                    : "1 / 2 / 3 баскычтары"}
                </span>
              </div>

              <div
                className="my-2 relative h-64 flex items-center justify-center overflow-hidden rounded-xl bg-slate-950/70 border border-cyan-400/20"
                style={{ perspective: "650px" }}
              >
                <div className="pointer-events-none absolute top-3 w-48 h-20 rounded-full bg-cyan-400/25 blur-xl" />

                <div
                  className="relative w-[88%] sm:w-[82%] h-60 bg-gradient-to-t from-slate-900 via-blue-950 to-indigo-950 border-x-4 border-cyan-400 shadow-[0_0_40px_rgba(34,211,238,0.25)] flex flex-col justify-between p-3 overflow-hidden"
                  style={{
                    transform: "rotateX(36deg)",
                    transformStyle: "preserve-3d",
                  }}
                >
                  <div className="animate-road-line pointer-events-none absolute inset-y-0 left-1/3 w-0.5 border-r-2 border-dashed border-cyan-300/40" />
                  <div className="animate-road-line pointer-events-none absolute inset-y-0 left-2/3 w-0.5 border-r-2 border-dashed border-cyan-300/40" />

                  <div className="relative z-20 grid grid-cols-3 gap-2 pt-1">
                    {question.options.map((opt, idx) => {
                      const laneIdx = idx as 0 | 1 | 2;
                      const isCorrectOpen =
                        gateOpen && laneIdx === question.correctLane;
                      const isWrong = wrongLane === laneIdx;

                      return (
                        <button
                          key={`${gateIndex}-${idx}`}
                          type="button"
                          disabled={gateOpen}
                          onClick={() => handleSelectLane(laneIdx)}
                          className={`py-2.5 px-1 rounded-xl border-2 font-extrabold text-sm sm:text-base transition-all duration-300 cursor-pointer ${
                            isCorrectOpen
                              ? "bg-emerald-500 border-emerald-200 text-white shadow-[0_0_20px_rgba(16,185,129,0.85)] scale-105"
                              : isWrong
                              ? "bg-rose-600/80 border-rose-300 text-white"
                              : "bg-amber-400 hover:bg-amber-300 border-amber-100 text-slate-950 shadow-lg"
                          }`}
                        >
                          {isCorrectOpen ? `🔓 ${opt}` : opt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative h-14 w-full">
                    <div
                      className={`absolute bottom-1 -translate-x-1/2 ${laneXClass} transition-all duration-500 ${
                        gateOpen ? "-translate-y-20 scale-105" : "translate-y-0"
                      }`}
                    >
                      <div className="px-3 py-1.5 rounded-2xl bg-white text-slate-950 font-extrabold text-xs sm:text-sm shadow-[0_8px_20px_rgba(0,0,0,0.6)] border-2 border-cyan-400 flex items-center gap-1 whitespace-nowrap">
                        <span>🏎️</span>
                        <span>Сиз</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-cyan-100/90 text-center z-20">
                Тандалган класс: <strong>{GRADE_LABELS[grade]}</strong> • 7
                секунддун ичинде тапсаңыз <strong>+10 турбо упай</strong>!
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-blue-700">
                    Мисалды чыгарыңыз
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    {question.isCustom
                      ? "★ Өз мисал"
                      : `${gateIndex + 1}-тоскоолдук`}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100 text-center">
                  <div className="text-3xl font-extrabold text-slate-900">
                    {question.prompt}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {question.options.map((opt, idx) => {
                    const laneIdx = idx as 0 | 1 | 2;
                    const laneNames = ["Сол тилке", "Ортоңку тилке", "Оң тилке"];
                    const isWrong = wrongLane === laneIdx;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={gateOpen}
                        onClick={() => handleSelectLane(laneIdx)}
                        className={`w-full py-3 px-4 rounded-xl border-2 text-left font-extrabold cursor-pointer transition flex items-center justify-between ${
                          isWrong
                            ? "border-rose-400 bg-rose-50 text-rose-800"
                            : "border-slate-200 hover:border-blue-600 hover:bg-blue-50 text-slate-900"
                        } disabled:opacity-60`}
                      >
                        <span className="text-base">
                          <span className="inline-block w-6 text-xs text-blue-700">
                            [{idx + 1}]
                          </span>
                          {opt}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          {laneNames[idx]} →
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {statusMsg && (
                <div
                  className={`rounded-xl border p-3.5 text-xs font-bold space-y-2.5 ${
                    statusMsg.ok
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-rose-50 border-rose-200 text-rose-900"
                  }`}
                >
                  <div>{statusMsg.text}</div>
                  {gateOpen && (
                    <button
                      type="button"
                      onClick={handleAdvanceNext}
                      className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition"
                    >
                      {gateIndex + 1 >= TOTAL_GATES
                        ? "Жыйынтыкты көрүү →"
                        : "Алдыга өтүү (Enter) →"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}