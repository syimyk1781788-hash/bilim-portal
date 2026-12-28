"use client";

import { Suspense, useState } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import { useLanguage } from "@/app/language-context";
import { ChemistryBrickGame } from "@/app/games/chemistry-brick/page";
import { MathRaceGame, type GradeChoice } from "../../../../math-race/MathRaceGame";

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
  href?: string;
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

const KYRGYZ_LANGUAGE_OR_LITERATURE_GAMES_LIST: InteractiveGameItem[] = [
  {
    id: "sentence-builder",
    icon: "✍️",
    titleKy: "Сүйлөм устаты",
    titleRu: "Мастер предложений",
    descKy: "Сөздөрдөн жана тыныш белгилеринен туура сүйлөм чогултуп, каталарды оңдоңуз!",
    descRu: "Собирайте правильные предложения из слов и знаков препинания и исправляйте ошибки!",
    badgeKy: "3–11-класс",
    badgeRu: "3–11 классы",
    accentClass:
      "from-indigo-500/20 to-sky-500/20 border-indigo-400/60 hover:border-indigo-300",
    ready: true,
  },
];

const GEOGRAPHY_GAMES_LIST: InteractiveGameItem[] = [
  {
    id: "geo-rocket-duel",
    icon: "🚀",
    titleKy: "География Ракета Дуэли 3D",
    titleRu: "География: Ракетная дуэль 3D",
    descKy: "200 суроо • Борбор шаар, валюта, экспорт жана өнөр жай боюнча 2 командалык жарыш!",
    descRu: "200 вопросов • Дуэль 2 команд по столицам, валютам, экспорту и промышленности!",
    badgeKy: "7–11-класс",
    badgeRu: "7–11 классы",
    accentClass:
      "from-sky-500/20 to-indigo-500/20 border-sky-400/60 hover:border-sky-300",
    ready: true,
    href: "/games/geo-rocket-duel",
  },
];

const ENGLISH_GAMES_LIST: InteractiveGameItem[] = [
  {
    id: "english-word-hunt",
    icon: "🇬🇧",
    titleKy: "English Word Hunt",
    titleRu: "English Word Hunt",
    descKy: "Англисче сөздөрдү кайталанбай табуу оюну (10, 20, 30 раунд, үн менен).",
    descRu: "Игра на поиск английских слов без повторов (раунды 10, 20, 30, с озвучкой).",
    badgeKy: "2–11-класс",
    badgeRu: "2–11 классы",
    accentClass:
      "from-emerald-500/20 to-cyan-500/20 border-emerald-400/60 hover:border-emerald-300",
    ready: true,
    href: "/games/english-word-hunt",
  },
];

function isChemistrySubject(subjectSlug: string): boolean {
  const s = decodeURIComponent(subjectSlug).toLowerCase().trim();
  return s.includes("chem") || s.includes("himiya") || s.includes("химия");
}

function isGeographySubject(subjectSlug: string): boolean {
  const s = decodeURIComponent(subjectSlug).toLowerCase().trim();
  return (
    s.includes("geo") ||
    s.includes("geografiya") ||
    s.includes("geography") ||
    s.includes("география")
  );
}

function isEnglishOrForeignLanguageSubject(subjectSlug: string): boolean {
  const s = decodeURIComponent(subjectSlug).toLowerCase().trim();
  return (
    s.includes("chet-tili") ||
    s.includes("чет-тили") ||
    s.includes("anglis-tili") ||
    s.includes("англис-тили") ||
    s.includes("english") ||
    s.includes("foreign")
  );
}

function isMathOrAlgebraSubject(subjectSlug: string): boolean {
  const s = decodeURIComponent(subjectSlug).toLowerCase().trim();
  return (
    s.includes("math") ||
    s.includes("matemat") ||
    s.includes("algebra") ||
    s.includes("алгебра") ||
    s.includes("математика")
  );
}

function isKyrgyzLanguageOrLiteratureSubject(subjectSlug: string): boolean {
  const s = decodeURIComponent(subjectSlug).toLowerCase().trim();
  return (
    s.includes("kyrgyz-tili") ||
    s.includes("kyrgyz-adabiyaty") ||
    s.includes("кыргыз-тили") ||
    s.includes("кыргыз-адабияты") ||
    s.includes("кыргыз тили") ||
    s.includes("кыргыз адабияты")
  );
}

function getGradeNumber(rawGrade: string): number | null {
  const match = decodeURIComponent(rawGrade).match(/(\d+)/);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isNaN(num) ? null : num;
}

function formatGradeTitle(rawGrade: string, lang: string): string {
  const decoded = decodeURIComponent(rawGrade).trim();
  if (!decoded) return "";
  if (/класс/i.test(decoded)) {
    return decoded;
  }
  return lang === "ky" ? `${decoded}-класс` : `${decoded} класс`;
}

function ClassSubjectGameContent() {
  const router = useRouter();
  const { lang, toggleLang } = useLanguage();
  const params = useParams<{ grade?: string; subject?: string }>();

  const rawGrade = decodeURIComponent(params?.grade || "");
  const rawSubject = decodeURIComponent(params?.subject || "");

  const [chemistryGameOpen, setChemistryGameOpen] = useState<boolean>(false);
  const [activeMathGameId, setActiveMathGameId] = useState<string | null>(null);

  const isChem = Boolean(rawSubject) && isChemistrySubject(rawSubject);
  const isGeo = Boolean(rawSubject) && isGeographySubject(rawSubject);
  const isEnglish = Boolean(rawSubject) && isEnglishOrForeignLanguageSubject(rawSubject);
  const isMath = Boolean(rawSubject) && isMathOrAlgebraSubject(rawSubject);
  const isKyrgyzLangOrLit =
    Boolean(rawSubject) && isKyrgyzLanguageOrLiteratureSubject(rawSubject);

  if (!isChem && !isGeo && !isEnglish && !isMath && !isKyrgyzLangOrLit) {
    notFound();
  }

  const gradeNum = getGradeNumber(rawGrade);

  if (isChem && (gradeNum === null || gradeNum < 7 || gradeNum > 11)) {
    notFound();
  }

  if (isGeo && (gradeNum === null || gradeNum < 7 || gradeNum > 11)) {
    notFound();
  }

  if (isEnglish && (gradeNum === null || gradeNum < 2 || gradeNum > 11)) {
    notFound();
  }

  if (isKyrgyzLangOrLit && (gradeNum === null || gradeNum < 1 || gradeNum > 11)) {
    notFound();
  }

  let parsedMathGrade: GradeChoice = 3;
  if (rawGrade === "other") {
    parsedMathGrade = "other";
  } else if (gradeNum !== null && gradeNum >= 1 && gradeNum <= 11) {
    parsedMathGrade = gradeNum as GradeChoice;
  }

  const subjectBackHref = `/class/${encodeURIComponent(rawGrade)}/${encodeURIComponent(rawSubject)}`;
  const gradeTitle = formatGradeTitle(rawGrade, lang);

  const handleBackOneStep = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(subjectBackHref);
    }
  };

  if (isChem && chemistryGameOpen && gradeNum !== null) {
    return (
      <ChemistryBrickGame
        initialGrade={gradeNum}
        onBack={() => setChemistryGameOpen(false)}
      />
    );
  }

  if (isMath && activeMathGameId === "math-race") {
    return (
      <MathRaceGame
        initialGrade={parsedMathGrade}
        onBack={() => setActiveMathGameId(null)}
        backHref={subjectBackHref}
      />
    );
  }

  return (
    <main className="min-h-screen bg-[#0b1120] text-white flex flex-col">
      <header className="w-full bg-[#172554] border-b border-blue-800/70 min-h-14 py-2 shrink-0">
        <div className="max-w-7xl h-full mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackOneStep}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-bold transition cursor-pointer shrink-0"
          >
            ← {lang === "ky" ? "Артка" : "Назад"}
          </button>

          <div className="min-w-0 text-xs sm:text-base font-extrabold tracking-tight flex items-center gap-1.5 sm:gap-2 truncate">
            <span className="shrink-0">{isChem ? "🧪" : isGeo ? "🌍" : isEnglish ? "🇬🇧" : "🎮"}</span>
            <span className="truncate">
              {isChem
                ? lang === "ky"
                  ? `${gradeTitle} • Химия • Интерактивдүү оюндар`
                  : `${gradeTitle} • Химия • Интерактивные игры`
                : isGeo
                ? lang === "ky"
                  ? `${gradeTitle} • География • Интерактивдүү оюндар`
                  : `${gradeTitle} • География • Интерактивные игры`
                : isEnglish
                ? lang === "ky"
                  ? `${gradeTitle} • Англис тили • Интерактивдүү оюндар`
                  : `${gradeTitle} • Английский язык • Интерактивные игры`
                : lang === "ky"
                ? `${gradeTitle} • Интерактивдүү оюндар`
                : `${gradeTitle} • Интерактивные игры`}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] sm:text-xs font-extrabold cursor-pointer transition shrink-0"
          >
            {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
          </button>
        </div>
      </header>

      <section className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-7">
        <div className="mb-4 sm:mb-5">
          <h1 className="text-lg sm:text-xl font-extrabold text-white">
            {lang === "ky" ? "Оюнду тандаңыз" : "Выберите игру"}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {isChem
              ? lang === "ky"
                ? "Сабакты кызыктуу өтүү үчүн Химиялык Блок оюнун басыңыз."
                : "Нажмите на игру «Химический Блок» для проведения урока."
              : isGeo
              ? lang === "ky"
                ? "Сабакты кызыктуу өтүү үчүн География Ракета Дуэли 3D оюнун басыңыз."
                : "Нажмите на игру «География: Ракетная дуэль 3D» для проведения урока."
              : isEnglish
              ? lang === "ky"
                ? "Сабакты кызыктуу өтүү үчүн English Word Hunt оюнун басыңыз."
                : "Нажмите на игру «English Word Hunt» для проведения урока."
              : lang === "ky"
              ? "Сабакты кызыктуу өтүү үчүн интерактивдүү оюндардын бирин басыңыз."
              : "Нажмите на одну из интерактивных игр для проведения урока."}
          </p>
        </div>

        {isChem ? (
          <div className="w-full max-w-[168px] sm:max-w-[184px]">
            <button
              type="button"
              onClick={() => setChemistryGameOpen(true)}
              className="w-full text-left rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border-2 border-cyan-400/60 hover:border-cyan-300 overflow-hidden transition shadow-lg flex flex-col cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]"
            >
              <div className="w-full aspect-[16/10] bg-slate-950 overflow-hidden border-b border-cyan-400/20">
                <img
                  src="/chemistry-brick.png"
                  alt={lang === "ky" ? "Химиялык Блок" : "Химический Блок"}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-2.5 flex flex-col justify-between gap-1.5 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold truncate">
                    {gradeTitle}
                  </span>
                  <span className="text-[10px] font-bold text-cyan-300 shrink-0">
                    {lang === "ky" ? "Химия" : "Химия"}
                  </span>
                </div>

                <div>
                  <h2 className="text-xs font-extrabold text-white leading-tight line-clamp-1">
                    {lang === "ky" ? "Химиялык Блок" : "Химический Блок"}
                  </h2>
                  <p className="text-[10px] text-slate-300 mt-0.5 leading-tight line-clamp-2">
                    {lang === "ky"
                      ? "2 командалык интерактивдик химия оюну."
                      : "2-командная игра по химии."}
                  </p>
                </div>

                <div className="pt-0.5 flex items-center justify-between text-[11px] font-extrabold text-emerald-300">
                  <span>{lang === "ky" ? "Ачуу →" : "Открыть →"}</span>
                </div>
              </div>
            </button>
          </div>
        ) : isGeo ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {GEOGRAPHY_GAMES_LIST.map((game) => (
              <button
                key={game.id}
                type="button"
                disabled={!game.ready}
                onClick={() => game.ready && game.href && router.push(game.href)}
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
                  <span>{lang === "ky" ? "Оюнду ачуу →" : "Открыть игру →"}</span>
                </div>
              </button>
            ))}
          </div>
        ) : isEnglish ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ENGLISH_GAMES_LIST.map((game) => (
              <button
                key={game.id}
                type="button"
                disabled={!game.ready}
                onClick={() =>
                  game.ready &&
                  game.href &&
                  router.push(`${game.href}?grade=${gradeNum}`)
                }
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
                  <span>{lang === "ky" ? "Оюнду ачуу →" : "Открыть игру →"}</span>
                </div>
              </button>
            ))}
          </div>
        ) : isKyrgyzLangOrLit ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {KYRGYZ_LANGUAGE_OR_LITERATURE_GAMES_LIST.map((game) => (
              <button
                key={game.id}
                type="button"
                disabled={!game.ready}
                onClick={() =>
                  game.ready &&
                  router.push(
                    `/games/sentence-builder?grade=${gradeNum}&subject=${encodeURIComponent(
                      rawSubject
                    )}`
                  )
                }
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
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MATH_GAMES_LIST.map((game) => (
              <button
                key={game.id}
                type="button"
                disabled={!game.ready}
                onClick={() => game.ready && setActiveMathGameId(game.id)}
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
        )}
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
