"use client";

import { Suspense, useState } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import { MathRaceGame, type GradeChoice } from "../../../../math-race/MathRaceGame";
import { useLanguage } from "@/app/language-context";

type InteractiveGameItem = {
  id: string;
  icon: string;
  titleKy: string;
  titleRu: string;
  descKy: string;
  descRu: string;
  badgeKy: string;
  badgeRu: string;
  accentClass: string;
  ready: boolean;
};

const MATH_GAMES_LIST: InteractiveGameItem[] = [
  {
    id: "math-race",
    icon: "🏎️",
    titleKy: "Математика машина жарыш",
    titleRu: "Математика автогонки",
    descKy: "2–4 командага бөлүнүп, мисалдарды ылдам чыгарып марага биринчи жетиңиз!",
    descRu: "Делитесь на 2–4 команды, решайте примеры на скорость и придите к финишу первыми!",
    badgeKy: "2–4 команда",
    badgeRu: "2–4 команды",
    accentClass:
      "from-amber-500/20 to-emerald-500/20 border-amber-400/60 hover:border-amber-300",
    ready: true,
  },
];

function isMathOrAlgebraSubject(subjectSlug: string): boolean {
  const s = subjectSlug.toLowerCase().trim();
  return (
    s.includes("math") ||
    s.includes("matemat") ||
    s.includes("algebra") ||
    s.includes("алгебра") ||
    s.includes("математика")
  );
}

function ClassSubjectGameContent() {
  const router = useRouter();
  const { lang, toggleLang } = useLanguage();
  const params = useParams<{ grade?: string; subject?: string }>();

  const rawGrade = params?.grade || "";
  const rawSubject = decodeURIComponent(params?.subject || "");
  const [activeGameId, setActiveGameId] = useState<string | null>(null);

  if (rawSubject && !isMathOrAlgebraSubject(rawSubject)) {
    notFound();
  }

  let parsedGrade: GradeChoice = 3;
  if (rawGrade === "other") {
    parsedGrade = "other";
  } else if (rawGrade) {
    const num = Number(rawGrade);
    if (num >= 1 && num <= 11) {
      parsedGrade = num as GradeChoice;
    }
  }

  const subjectBackHref = `/class/${encodeURIComponent(rawGrade)}/${encodeURIComponent(rawSubject)}`;

  const handleBackOneStep = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(subjectBackHref);
    }
  };

  if (activeGameId === "math-race") {
    return (
      <MathRaceGame
        initialGrade={parsedGrade}
        onBack={() => setActiveGameId(null)}
        backHref={subjectBackHref}
      />
    );
  }

  return (
    <main className="min-h-screen bg-[#0b1120] text-white flex flex-col">
      <header className="w-full bg-[#172554] border-b border-blue-800/70 h-14 shrink-0">
        <div className="max-w-7xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackOneStep}
            className="px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            ← {lang === "ky" ? "Артка" : "Назад"}
          </button>

          <div className="text-sm sm:text-base font-extrabold tracking-tight flex items-center gap-2 truncate">
            <span>🎮</span>
            <span>
              {lang === "ky"
                ? `${rawGrade}-класс • Интерактивдүү оюндар`
                : `${rawGrade} класс • Интерактивные игры`}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer transition"
          >
            {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
          </button>
        </div>
      </header>

      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            {lang === "ky" ? "Оюнду тандаңыз" : "Выберите игру"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {lang === "ky"
              ? "Сабакты кызыктуу өтүү үчүн интерактивдүү оюндардын бирин басыңыз."
              : "Нажмите на одну из интерактивных игр для проведения урока."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MATH_GAMES_LIST.map((game) => (
            <button
              key={game.id}
              type="button"
              disabled={!game.ready}
              onClick={() => game.ready && setActiveGameId(game.id)}
              className={`text-left rounded-2xl bg-gradient-to-br ${game.accentClass} border-2 p-5 transition shadow-lg flex flex-col justify-between gap-4 ${
                game.ready
                  ? "cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]"
                  : "opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-900/90 border border-slate-700 flex items-center justify-center text-2xl shrink-0">
                  {game.icon}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-extrabold">
                  {lang === "ky" ? game.badgeKy : game.badgeRu}
                </span>
              </div>

              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  {lang === "ky" ? game.titleKy : game.titleRu}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {lang === "ky" ? game.descKy : game.descRu}
                </p>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs sm:text-sm font-extrabold text-emerald-300">
                <span>
                  {game.ready
                    ? lang === "ky"
                      ? "Оюнду ачуу →"
                      : "Открыть игру →"
                    : lang === "ky"
                    ? "Жакында кошулат"
                    : "Скоро"}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function ClassSubjectGamePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0b1120] text-white flex items-center justify-center p-4">
          <div className="text-sm font-bold text-slate-300">Жүктөлүүдө...</div>
        </main>
      }
    >
      <ClassSubjectGameContent />
    </Suspense>
  );
}
