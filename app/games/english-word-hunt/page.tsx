"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  GRADE_DATA,
  type GradeNum,
  type UiLang,
  type WordItem,
} from "./english-word-hunt-data";

const ROUND_CHOICES = [10, 20, 30] as const;
const OPTION_LETTERS = ["A", "B", "C", "D"];
const PREFS_STORAGE_KEY = "bilim_ewh_prefs_v3";
const CYRILLIC_FONT_STACK =
  '"Noto Sans", "Inter", "Segoe UI", Roboto, Arial, sans-serif';

const OPTION_STYLES = [
  "from-rose-500/20 to-pink-500/10 border-rose-400/50 active:border-rose-300 hover:border-rose-300",
  "from-sky-500/20 to-cyan-500/10 border-sky-400/50 active:border-sky-300 hover:border-sky-300",
  "from-amber-500/20 to-orange-500/10 border-amber-400/50 active:border-amber-300 hover:border-amber-300",
  "from-violet-500/20 to-fuchsia-500/10 border-violet-400/50 active:border-violet-300 hover:border-violet-300",
];

const UI_TEXT = {
  ky: {
    home: "← Башкы",
    stepBack: "← Артка",
    title: "🇬🇧 English Word Hunt",
    chooseGradeBtn: "Класстар",
    fullscreenOpen: "⛶ Экран",
    fullscreenExit: "Кичирейтүү",
    lobbyHeading: "Кайсы класстын сөздөрүн табабыз?",
    lobbyDesc:
      "Ар бир класстын сөздөрү толук өтүлмөйүнчө кайталанбайт. Ар киргенде оюндун шарты сакталат, жооп басылганда англисче сөз окулуп, кийинки сөзгө өтөт.",
    roundWordsLabel: "Раунд:",
    gradeSuffix: "-класс",
    startBtn: "Баштоо →",
    resetCycle: "↻ Нөлдөө",
    roundDoneBadge: "Раунд аяктады",
    congrats: "Азаматсыңар! 🎉",
    correctWords: "Туура сөз",
    wrongWords: "Ката сөз",
    accuracy: "Натыйжа",
    nextWordsBtn: "↻ Кийинки сөздөр",
    poolProgress: "Базада",
    speakBtn: "🔊 Окуп берүү",
    autoNextNotice: "Окулуп жатат → кийинки сөзгө өтүүдө...",
  },
  ru: {
    home: "← Главная",
    stepBack: "← Назад",
    title: "🇬🇧 English Word Hunt",
    chooseGradeBtn: "Классы",
    fullscreenOpen: "⛶ Экран",
    fullscreenExit: "Свернуть",
    lobbyHeading: "Слова какого класса будем угадывать?",
    lobbyDesc:
      "Все слова класса идут без повторов, пока не пройдут полностью. При каждом входе правила и прогресс сохраняются, после ответа слово озвучивается.",
    roundWordsLabel: "Раунд:",
    gradeSuffix: " класс",
    startBtn: "Начать →",
    resetCycle: "↻ Сброс",
    roundDoneBadge: "Раунд завершён",
    congrats: "Отлично! 🎉",
    correctWords: "Верно слов",
    wrongWords: "Ошибок",
    accuracy: "Результат",
    nextWordsBtn: "↻ Следующие слова",
    poolProgress: "В базе",
    speakBtn: "🔊 Озвучить",
    autoNextNotice: "Озвучивается → переход к следующему слову...",
  },
} as const;

function storageKeyForGrade(grade: GradeNum, lang: UiLang): string {
  return `bilim_ewh_seen_v3_grade_${grade}_${lang}`;
}

function readSeenIds(grade: GradeNum, lang: UiLang): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKeyForGrade(grade, lang));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function writeSeenIds(grade: GradeNum, lang: UiLang, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKeyForGrade(grade, lang), JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getTranslation(word: WordItem, lang: UiLang): string {
  return lang === "ru" ? word.ru : word.ky;
}

function getExample(word: WordItem, lang: UiLang): string {
  return lang === "ru" ? word.exampleRu : word.exampleKy;
}

function buildOptions(target: WordItem, pool: WordItem[], lang: UiLang): string[] {
  const targetVal = getTranslation(target, lang);
  const sameGrade = shuffleArray(
    pool
      .filter((w) => w.id !== target.id && getTranslation(w, lang) !== targetVal)
      .map((w) => getTranslation(w, lang))
  );
  const fallbackPool = GRADE_DATA.flatMap((g) => g.words)
    .filter((w) => getTranslation(w, lang) !== targetVal)
    .map((w) => getTranslation(w, lang));
  const picks = Array.from(new Set([...sameGrade, ...shuffleArray(fallbackPool)])).slice(0, 3);
  return shuffleArray([targetVal, ...picks]);
}

function normalizeRoundSize(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) {
    if (ROUND_CHOICES.includes(val as (typeof ROUND_CHOICES)[number])) {
      return val;
    }
    if (val > 30) return 30;
  }
  return 20;
}

export default function EnglishWordHuntPage(): React.JSX.Element {
  const [mounted, setMounted] = useState(false);
  const [lang, setLang] = useState<UiLang>("ky");
  const [roundSize, setRoundSize] = useState<number>(20);
  const [screen, setScreen] = useState<"lobby" | "play">("lobby");
  const [selectedGrade, setSelectedGrade] = useState<GradeNum>(5);
  const [seenCounts, setSeenCounts] = useState<Record<number, number>>({});
  const [queue, setQueue] = useState<WordItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctTotal, setCorrectTotal] = useState(0);
  const [wrongTotal, setWrongTotal] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const autoAdvanceTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const t = UI_TEXT[lang];

  const totalWordsAllGrades = useMemo(
    () => GRADE_DATA.reduce((sum, g) => sum + g.words.length, 0),
    []
  );

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const refreshSeenCounts = useCallback((activeLang: UiLang) => {
    const map: Record<number, number> = {};
    for (const g of GRADE_DATA) {
      const seen = new Set(readSeenIds(g.grade, activeLang));
      map[g.grade] = g.words.filter((w) => seen.has(w.id)).length;
    }
    setSeenCounts(map);
  }, []);

  useEffect(() => {
    setMounted(true);
    let initialLang: UiLang = "ky";
    try {
      const rawPrefs = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs) as {
          lang?: UiLang;
          roundSize?: number;
          grade?: GradeNum;
        };
        if (parsed.lang === "ky" || parsed.lang === "ru") {
          initialLang = parsed.lang;
          setLang(parsed.lang);
        }
        setRoundSize(normalizeRoundSize(parsed.roundSize));
        if (typeof parsed.grade === "number" && parsed.grade >= 1 && parsed.grade <= 11) {
          setSelectedGrade(parsed.grade as GradeNum);
        }
      }
    } catch {
      // ignore storage errors
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    refreshSeenCounts(initialLang);

    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);

    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      clearAutoAdvance();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [clearAutoAdvance, refreshSeenCounts]);

  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ lang, roundSize: normalizeRoundSize(roundSize), grade: selectedGrade })
      );
    } catch {
      // ignore storage errors
    }
  }, [lang, mounted, roundSize, selectedGrade]);

  const currentGradeMeta = useMemo(
    () => GRADE_DATA.find((g) => g.grade === selectedGrade) ?? GRADE_DATA[4],
    [selectedGrade]
  );

  const speakWord = useCallback((text: string) => {
    if (typeof window === "undefined") return;

    const fallbackAudio = () => {
      try {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encodeURIComponent(
          text
        )}`;
        const audio = new Audio(url);
        audioRef.current = audio;
        void audio.play().catch(() => {});
      } catch {
        // ignore audio errors
      }
    };

    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.resume();
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const enVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith("en-us")) ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en"));
        if (enVoice) utter.voice = enVoice;
        utter.lang = "en-US";
        utter.rate = 0.9;
        utter.onerror = () => fallbackAudio();
        window.speechSynthesis.speak(utter);

        window.setTimeout(() => {
          if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
            fallbackAudio();
          }
        }, 250);
        return;
      } catch {
        fallbackAudio();
        return;
      }
    }

    fallbackAudio();
  }, []);

  const startGradeGame = useCallback(
    (grade: GradeNum, forceResetPool = false) => {
      clearAutoAdvance();
      const meta = GRADE_DATA.find((g) => g.grade === grade) ?? GRADE_DATA[0];
      const existingSeen = forceResetPool ? [] : readSeenIds(grade, lang);
      const seenSet = new Set(existingSeen);

      let remaining = meta.words.filter((w) => !seenSet.has(w.id));
      let baseSeen: string[] = existingSeen;
      if (remaining.length === 0) {
        remaining = [...meta.words];
        baseSeen = [];
        writeSeenIds(grade, lang, []);
      }

      const effectiveRound = normalizeRoundSize(roundSize);
      const nextQueue = shuffleArray(remaining).slice(0, Math.min(effectiveRound, remaining.length));
      const firstWord = nextQueue[0];

      const updatedSeen = Array.from(new Set([...baseSeen, ...nextQueue.map((w) => w.id)]));
      writeSeenIds(grade, lang, updatedSeen);

      setSelectedGrade(grade);
      setQueue(nextQueue);
      setCurrentIdx(0);
      setSelectedOption(null);
      setCorrectTotal(0);
      setWrongTotal(0);
      setStreak(0);
      setFinished(false);
      setOptions(firstWord ? buildOptions(firstWord, meta.words, lang) : []);
      setScreen("play");
      refreshSeenCounts(lang);
    },
    [clearAutoAdvance, lang, refreshSeenCounts, roundSize]
  );

  const advanceToIndex = useCallback(
    (nextIdx: number, activeQueue: WordItem[], pool: WordItem[], activeLang: UiLang) => {
      if (nextIdx >= activeQueue.length) {
        setFinished(true);
        return;
      }
      const nextWord = activeQueue[nextIdx];
      setCurrentIdx(nextIdx);
      setSelectedOption(null);
      setOptions(buildOptions(nextWord, pool, activeLang));
    },
    []
  );

  const currentWord = queue[currentIdx] ?? null;

  const handleChoose = (opt: string) => {
    if (!currentWord || selectedOption !== null) return;
    clearAutoAdvance();

    const correctVal = getTranslation(currentWord, lang);
    const wasCorrect = opt === correctVal;

    setSelectedOption(opt);

    if (wasCorrect) {
      setCorrectTotal((c) => c + 1);
      setStreak((s) => s + 1);
    } else {
      setWrongTotal((w) => w + 1);
      setStreak(0);
    }

    speakWord(currentWord.en);

    const nextIdx = currentIdx + 1;
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      advanceToIndex(nextIdx, queue, currentGradeMeta.words, lang);
    }, 1150);
  };

  const handleStepBack = () => {
    clearAutoAdvance();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }

    if (finished) {
      setFinished(false);
      setScreen("play");
      return;
    }

    if (screen === "play") {
      setSelectedOption(null);
      setScreen("lobby");
      return;
    }

    if (typeof window !== "undefined") {
      window.history.back();
    }
  };

  const handleResetGradePool = (grade: GradeNum) => {
    writeSeenIds(grade, lang, []);
    refreshSeenCounts(lang);
  };

  const handleSwitchLang = (nextLang: UiLang) => {
    clearAutoAdvance();
    setLang(nextLang);
    refreshSeenCounts(nextLang);
    if (screen === "play" && currentWord) {
      setOptions(buildOptions(currentWord, currentGradeMeta.words, nextLang));
    }
  };

  const toggleFullscreen = async () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const activeSeenCount = seenCounts[selectedGrade] ?? 0;
  const activePoolSize = currentGradeMeta.words.length;

  return (
    <main
      style={{ fontFamily: CYRILLIC_FONT_STACK, fontSynthesisWeight: "none" }}
      className="min-h-screen overflow-x-hidden touch-manipulation select-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-black text-white px-2.5 sm:px-6 lg:px-8 py-2.5 sm:py-6"
    >
      <div className="mx-auto w-full max-w-[1600px] space-y-3 sm:space-y-6">
        <div className="sticky top-1.5 z-20 flex flex-wrap items-center justify-between gap-1.5 sm:gap-3 rounded-2xl sm:rounded-3xl border border-white/10 bg-slate-950/90 backdrop-blur-md px-2.5 sm:px-5 py-2 sm:py-3.5 shadow-xl">
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap min-w-0">
            {!isFullscreen && (
              <Link
                href="/"
                className="min-h-[40px] inline-flex items-center rounded-xl bg-white/10 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold text-white touch-manipulation"
              >
                {t.home}
              </Link>
            )}
            <button
              type="button"
              onClick={handleStepBack}
              className="min-h-[40px] inline-flex items-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold text-cyan-200 transition touch-manipulation cursor-pointer"
            >
              {t.stepBack}
            </button>
            <h1 className="truncate text-xs sm:text-2xl font-black bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent">
              {t.title}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex rounded-xl border border-white/15 bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => handleSwitchLang("ky")}
                className={`min-h-[36px] rounded-lg px-2 py-1 text-[10px] sm:text-xs font-bold touch-manipulation cursor-pointer ${
                  lang === "ky" ? "bg-emerald-400 text-slate-950" : "text-slate-300"
                }`}
              >
                КЫР
              </button>
              <button
                type="button"
                onClick={() => handleSwitchLang("ru")}
                className={`min-h-[36px] rounded-lg px-2 py-1 text-[10px] sm:text-xs font-bold touch-manipulation cursor-pointer ${
                  lang === "ru" ? "bg-sky-400 text-slate-950" : "text-slate-300"
                }`}
              >
                РУС
              </button>
            </div>

            {screen === "play" && (
              <button
                type="button"
                onClick={() => {
                  clearAutoAdvance();
                  setScreen("lobby");
                }}
                className="min-h-[40px] rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold text-amber-200 touch-manipulation cursor-pointer"
              >
                {t.chooseGradeBtn}
              </button>
            )}
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="min-h-[40px] rounded-xl border border-white/15 bg-white/10 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold touch-manipulation cursor-pointer"
            >
              {isFullscreen ? t.fullscreenExit : t.fullscreenOpen}
            </button>
          </div>
        </div>

        {screen === "lobby" ? (
          <section className="space-y-4">
            <div className="rounded-2xl sm:rounded-3xl border border-white/10 bg-gradient-to-r from-fuchsia-600/25 via-indigo-600/25 to-cyan-500/25 p-4 sm:p-6 text-center space-y-2">
              <div className="inline-block rounded-full bg-white/10 px-3 py-0.5 text-[11px] sm:text-xs font-bold text-amber-300">
                Билим Булагы • {totalWordsAllGrades} сөз
              </div>
              <h2 className="text-lg sm:text-3xl font-bold">{t.lobbyHeading}</h2>
              <p className="text-xs sm:text-base text-slate-300 max-w-3xl mx-auto">{t.lobbyDesc}</p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pb-1 pt-1">
                <span className="shrink-0 text-xs sm:text-sm font-bold text-cyan-200">
                  {t.roundWordsLabel}
                </span>
                {ROUND_CHOICES.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setRoundSize(count)}
                    className={`min-h-[44px] min-w-[50px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-bold touch-manipulation cursor-pointer ${
                      roundSize === count
                        ? "bg-gradient-to-r from-amber-300 to-emerald-300 text-slate-950"
                        : "bg-white/10 text-slate-200"
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
              {GRADE_DATA.map((item) => {
                const seen = mounted ? seenCounts[item.grade] ?? 0 : 0;
                const remaining = Math.max(0, item.words.length - seen);
                const percent = Math.round((seen / item.words.length) * 100);

                return (
                  <div
                    key={item.grade}
                    className={`relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/15 bg-slate-900/90 p-3 sm:p-5 text-left ring-1 ${item.ring}`}
                  >
                    <div
                      className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${item.gradient}`}
                    />
                    <button
                      type="button"
                      onClick={() => startGradeGame(item.grade)}
                      className="w-full text-left touch-manipulation cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span
                          className={`rounded-lg bg-gradient-to-r ${item.gradient} px-2.5 py-0.5 text-[11px] sm:text-sm font-bold text-slate-950`}
                        >
                          {item.grade}
                          {t.gradeSuffix}
                        </span>
                        <span className="text-[10px] sm:text-xs text-slate-300">{item.badge}</span>
                      </div>
                      <div className="line-clamp-2 text-xs sm:text-base font-bold text-white">
                        {lang === "ru" ? item.titleRu : item.titleKy}
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full bg-gradient-to-r ${item.gradient}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] sm:text-xs text-slate-300">
                        <span>
                          {seen}/{item.words.length} ({remaining})
                        </span>
                        <span className="font-bold text-cyan-300">{t.startBtn}</span>
                      </div>
                    </button>
                    {seen > 0 && (
                      <button
                        type="button"
                        onClick={() => handleResetGradePool(item.grade)}
                        className="mt-1.5 min-h-[32px] text-[10px] sm:text-xs text-slate-400 hover:text-amber-300 touch-manipulation cursor-pointer"
                      >
                        {t.resetCycle}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ) : finished ? (
          <section className="rounded-2xl sm:rounded-3xl border border-emerald-400/40 bg-slate-900 p-5 sm:p-8 text-center space-y-5">
            <div className="inline-flex rounded-full bg-emerald-500/20 px-4 py-1 text-xs sm:text-sm font-bold text-emerald-300">
              {selectedGrade}
              {t.gradeSuffix} • {t.roundDoneBadge}
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold">{t.congrats}</h2>
            <div className="grid grid-cols-3 gap-2.5 max-w-2xl mx-auto">
              <div className="rounded-2xl bg-emerald-500/15 p-3">
                <div className="text-[11px] sm:text-xs text-emerald-200">{t.correctWords}</div>
                <div className="text-xl sm:text-3xl font-bold text-emerald-300">
                  {correctTotal}/{queue.length}
                </div>
              </div>
              <div className="rounded-2xl bg-rose-500/15 p-3">
                <div className="text-[11px] sm:text-xs text-rose-200">{t.wrongWords}</div>
                <div className="text-xl sm:text-3xl font-bold text-rose-300">{wrongTotal}</div>
              </div>
              <div className="rounded-2xl bg-amber-500/15 p-3">
                <div className="text-[11px] sm:text-xs text-amber-200">{t.accuracy}</div>
                <div className="text-xl sm:text-3xl font-bold text-amber-300">
                  {queue.length ? Math.round((correctTotal / queue.length) * 100) : 0}%
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={handleStepBack}
                className="min-h-[44px] rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-xs sm:text-sm font-bold text-cyan-200 touch-manipulation cursor-pointer"
              >
                {t.stepBack}
              </button>
              <button
                type="button"
                onClick={() => startGradeGame(selectedGrade, false)}
                className="min-h-[44px] rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-950 touch-manipulation cursor-pointer"
              >
                {t.nextWordsBtn}
              </button>
            </div>
          </section>
        ) : currentWord ? (
          <section className="rounded-2xl sm:rounded-3xl border border-white/15 bg-slate-900/90 p-3 sm:p-8 space-y-3 sm:space-y-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`rounded-lg bg-gradient-to-r ${currentGradeMeta.gradient} px-2.5 py-0.5 font-bold text-slate-950`}
                >
                  {selectedGrade}
                  {t.gradeSuffix}
                </span>
                <span className="font-bold text-slate-300">
                  {currentIdx + 1}/{queue.length}
                </span>
                <span className="rounded-lg bg-white/10 px-2 py-0.5 text-cyan-200">
                  {t.poolProgress}: {activeSeenCount}/{activePoolSize}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-bold">
                <span className="rounded-lg bg-emerald-500/20 px-2.5 py-0.5 text-emerald-300">
                  ✓ {correctTotal}
                </span>
                <span className="rounded-lg bg-rose-500/20 px-2.5 py-0.5 text-rose-300">
                  ✕ {wrongTotal}
                </span>
                <span className="rounded-lg bg-amber-500/20 px-2.5 py-0.5 text-amber-300">
                  🔥 {streak}
                </span>
              </div>
            </div>

            <div
              className={`rounded-2xl sm:rounded-3xl p-[2px] bg-gradient-to-r ${currentGradeMeta.gradient}`}
            >
              <div className="rounded-[14px] sm:rounded-[22px] bg-slate-950 px-3 sm:px-6 py-4 sm:py-8 text-center space-y-2.5 sm:space-y-4">
                <div className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                  English Word • {currentGradeMeta.badge}
                </div>
                <div
                  suppressHydrationWarning
                  className="break-words text-2xl sm:text-6xl font-bold text-white"
                >
                  {mounted ? currentWord.en : currentGradeMeta.words[0].en}
                </div>
                <button
                  type="button"
                  onClick={() => speakWord(currentWord.en)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs sm:text-sm font-bold text-cyan-200 touch-manipulation cursor-pointer"
                >
                  {t.speakBtn}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              {options.map((opt, idx) => {
                const isAnswered = selectedOption !== null;
                const isCorrect = opt === getTranslation(currentWord, lang);
                const isChosen = opt === selectedOption;

                let cardStyle = `bg-gradient-to-br ${OPTION_STYLES[idx % OPTION_STYLES.length]} text-white`;
                if (isAnswered) {
                  if (isCorrect) {
                    cardStyle =
                      "from-emerald-500/35 to-teal-500/20 border-emerald-400 text-emerald-100 ring-2 ring-emerald-400/50";
                  } else if (isChosen) {
                    cardStyle =
                      "from-rose-500/35 to-pink-500/20 border-rose-400 text-rose-100 ring-2 ring-rose-400/50";
                  } else {
                    cardStyle =
                      "from-slate-800/40 to-slate-900/40 border-white/10 text-slate-500";
                  }
                }

                return (
                  <button
                    key={`${currentWord.id}-${opt}`}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleChoose(opt)}
                    className={`min-h-[68px] sm:min-h-[96px] flex items-center gap-2 sm:gap-4 rounded-xl sm:rounded-2xl border bg-gradient-to-br p-2.5 sm:p-5 text-left text-xs sm:text-xl font-bold transition touch-manipulation cursor-pointer ${cardStyle}`}
                  >
                    <span className="flex h-7 w-7 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-black/40 text-xs sm:text-base font-bold text-amber-300">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="line-clamp-2 leading-tight">{opt}</span>
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl sm:rounded-2xl border border-white/15 bg-slate-950/80 px-3.5 py-2.5">
                <div>
                  <div className="text-xs sm:text-base font-bold text-cyan-300">
                    {currentWord.exampleEn}
                  </div>
                  <div className="text-[11px] sm:text-sm text-slate-200">
                    {getExample(currentWord, lang)}
                  </div>
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-emerald-300 animate-pulse">
                  {t.autoNextNotice}
                </span>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}
