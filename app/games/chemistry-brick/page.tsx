"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { buildFullChemistryBank, ChemQuestion, Lang } from "./questions";

type BonusType = "NONE" | "CATALYST" | "EXOTHERMIC" | "INHIBITOR" | "RESONANCE";

interface Brick {
  id: number;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  color: string;
  bonus: BonusType;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

interface AcidBeam {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  hitBrickIds: Set<number>;
}

interface FloatingScore {
  id: number;
  x: number;
  y: number;
  label: string;
  alpha: number;
  vy: number;
}

interface ExplosionEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface ShuffledQuestion {
  base: ChemQuestion;
  ky: { q: string; options: string[]; answerIndex: number };
  ru: { q: string; options: string[]; answerIndex: number };
}

type GamePhase =
  | "SETUP"
  | "COIN_SPIN"
  | "QUESTION"
  | "TEAM_TRANSFER"
  | "AIMING"
  | "SHOOTING"
  | "TURN_SUMMARY"
  | "GAMEOVER";

export interface ChemistryBrickGameProps {
  initialGrade?: number;
  onBack?: () => void;
}

const STORAGE_KEY = "bilim_bulagy_chem_brick_used_v1";
const LAST_STARTER_KEY = "bilim_bulagy_chem_brick_last_starter_v1";
const COLS = 13;
const ROWS = 12;
const BASE_BALL_COUNT = 22;
const QUESTION_SECONDS = 15;
const TRANSFER_SECONDS = 3;
const QUESTION_COUNTS = [10, 20, 30, 40, 50, 60] as const;

function createShuffledQuestion(q: ChemQuestion): ShuffledQuestion {
  const indices = [0, 1, 2, 3];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  return {
    base: q,
    ky: {
      q: q.ky.q,
      options: indices.map((idx) => q.ky.options[idx]),
      answerIndex: indices.indexOf(q.answerIndex),
    },
    ru: {
      q: q.ru.q,
      options: indices.map((idx) => q.ru.options[idx]),
      answerIndex: indices.indexOf(q.answerIndex),
    },
  };
}

const UI_TEXT = {
  ky: {
    title: "Химиялык Блок Жаргыч",
    subtitle: "2 командалык интерактивдик химия оюну",
    selectCount: "Тест суроолорунун санын тандаңыз:",
    questionsWord: "суроо",
    startGame: "Оюнду баштоо",
    spinningTitle: "Кайсы команда баштайт?",
    spinIdleSub: "Төмөнкү «Баштоо» баскычын басып команданы тандаңыз",
    spinningSub: "Рулетка айланып жатат...",
    starterChosen: "Баштай турган команда белгиленди:",
    spinStartBtn: "🎯 Баштоо",
    beginQuizBtn: "▶ Суроо бериле баштасын",
    langToggle: "КЫР → РУС",
    fullscreen: "Толук экран",
    homeBtn: "Башкы бет",
    soundOn: "Үн: КҮЙҮК",
    soundOff: "Үн: ӨЧҮК",
    turnLabel: "Кезек:",
    secWord: "сек",
    finalDoubleTag: "🔥 ФИНАЛ x2",
    timeUpReason: "15 сек убакыт бүттү!",
    wrongReason: "Туура эмес жооп берилди!",
    transferTitlePrefix: "Кезек",
    transferTitleSuffix: "командасына өттү!",
    transferSub: "Жаңы 15 секунд берилет. Команда жооп берүүгө даярданыңыз!",
    bothFailedPrefix: "Эки команда тең таба алган жок! Туура жооп:",
    correctBanner: "Туура! Суроо өчтү — аткычты жылдырып же мээлеп атыңыз!",
    speedBonusBanner: "⚡ Тездик бонусу: 6 сек ичинде туура! +4 шарик кошулду!",
    acidPulseBtn: "⚡ Кислота импульсу",
    acidReadyHint: "⚡ Кислота импульсу даяр! Оң бурчтагы баскычты басып блокторду тешип өтүңүз!",
    aimHint: "Сол/Оң баскыч же экранды сүйрөп аткычты жылдырып, коё берип атыңыз!",
    moveLeft: "◀ Сол",
    moveRight: "Оң ▶",
    turnPoints: "Бул кезектеги упай:",
    nextQuestionBtn: "Кийинки суроого өтүү ▶",
    progressQ: "Суроо:",
    remainingBank: "Базада жаңы:",
    resetBank: "Суроолорду жаңылоо",
    wowBanner: "ВАУ! ЭҢ СОНУН ЖЕҢИШ!",
    gameOver: "Оюн аяктады!",
    winner: "Жеңүүчү команда:",
    championSub: "Алтын кубок менен куттуктайбыз! 🎉🧪",
    draw: "Тең чыгуу! Эки команда тең мыкты!",
    playAgain: "Кайра ойноо",
    bonusCatalyst: "🧪 Катализатор: упай x2 жана +5 шарик!",
    bonusExo: "💣 Экзотермикалык жарылуу: 3×3 блоктор жардырылды!",
    bonusInhibitor: "❄️ Ингибитор: кийинки катар 1 раундга токтоду!",
    bonusResonance: "⚛️ Резонанс толкуну: +35 упай жана кошумча сокку!",
    comboBonus: "🔥 Комбо сокку! 10+ тийүү: +30 упай!",
    freezeActive: "❄️ Ингибитор активдүү: катар түшпөйт",
  },
  ru: {
    title: "Химический Блок-Брейкер",
    subtitle: "Интерактивная командная игра по химии",
    selectCount: "Выберите количество тестовых вопросов:",
    questionsWord: "вопросов",
    startGame: "Начать игру",
    spinningTitle: "Какая команда начинает?",
    spinIdleSub: "Нажмите «Старт», чтобы выбрать начинающую команду",
    spinningSub: "Рулетка крутится...",
    starterChosen: "Определена начинающая команда:",
    spinStartBtn: "🎯 Старт",
    beginQuizBtn: "▶ Начать задавать вопросы",
    langToggle: "РУС → КЫР",
    fullscreen: "Весь экран",
    homeBtn: "Главная",
    soundOn: "Звук: ВКЛ",
    soundOff: "Звук: ВЫКЛ",
    turnLabel: "Ход:",
    secWord: "сек",
    finalDoubleTag: "🔥 ФИНАЛ x2",
    timeUpReason: "15 сек вышло!",
    wrongReason: "Дан неверный ответ!",
    transferTitlePrefix: "Ход перешёл команде",
    transferTitleSuffix: "!",
    transferSub: "Даются новые 15 секунд. Приготовьтесь к ответу!",
    bothFailedPrefix: "Обе команды ошиблись! Правильный ответ:",
    correctBanner: "Верно! Вопрос закрыт — двигайте пушку или цельтесь для выстрела!",
    speedBonusBanner: "⚡ Бонус скорости: верно за 6 сек! Добавлено +4 шарика!",
    acidPulseBtn: "⚡ Кислотный импульс",
    acidReadyHint: "⚡ Кислотный импульс готов! Нажмите кнопку в правом верхнем углу!",
    aimHint: "Двигайте пушку влево/вправо или тяните по экрану и отпустите для выстрела!",
    moveLeft: "◀ Влево",
    moveRight: "Вправо ▶",
    turnPoints: "Очков за ход:",
    nextQuestionBtn: "Следующий вопрос ▶",
    progressQ: "Вопрос:",
    remainingBank: "Новых в базе:",
    resetBank: "Сбросить базу",
    wowBanner: "ВАУ! ПОТРЯСАЮЩАЯ ПОБЕДА!",
    gameOver: "Игра окончена!",
    winner: "Победитель:",
    championSub: "Поздравляем с золотым кубком! 🎉🧪",
    draw: "Ничья! Обе команды молодцы!",
    playAgain: "Играть снова",
    bonusCatalyst: "🧪 Катализатор: очки x2 и +5 шариков!",
    bonusExo: "💣 Экзотермический взрыв: взорван блок 3×3!",
    bonusInhibitor: "❄️ Ингибитор: спуск ряда остановлен на 1 раунд!",
    bonusResonance: "⚛️ Резонансная волна: +35 очков и доп. удар!",
    comboBonus: "🔥 Комбо-удар! 10+ попаданий: +30 очков!",
    freezeActive: "❄️ Ингибитор активен: спуска нет",
  },
};

export function ChemistryBrickGame({ initialGrade, onBack }: ChemistryBrickGameProps) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("ky");
  const t = UI_TEXT[lang];

  const [phase, setPhase] = useState<GamePhase>("SETUP");
  const [selectedQuestionCount, setSelectedQuestionCount] = useState<number>(20);
  const [askedInSession, setAskedInSession] = useState<number>(0);

  const [teamNames, setTeamNames] = useState<[string, string]>(["1-команда", "2-команда"]);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [turnEarnedScore, setTurnEarnedScore] = useState<number>(0);
  const [activeTeam, setActiveTeam] = useState<0 | 1>(0);
  const [questionOwnerTeam, setQuestionOwnerTeam] = useState<0 | 1>(0);

  const [transferTargetTeam, setTransferTargetTeam] = useState<0 | 1>(1);
  const [transferReason, setTransferReason] = useState<string>("");
  const [transferSecondsLeft, setTransferSecondsLeft] = useState<number>(TRANSFER_SECONDS);

  const [spinStatus, setSpinStatus] = useState<"IDLE" | "SPINNING" | "DONE">("IDLE");
  const [spinnerHighlightTeam, setSpinnerHighlightTeam] = useState<0 | 1>(0);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [freezeNextDrop, setFreezeNextDrop] = useState<boolean>(false);
  const [bonusBanner, setBonusBanner] = useState<string>("");
  const [showAimTip, setShowAimTip] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_SECONDS);
  const [timerCycleKey, setTimerCycleKey] = useState<number>(0);
  const [speedBonusBalls, setSpeedBonusBalls] = useState<number>(0);
  const [acidPulseAvailable, setAcidPulseAvailable] = useState<boolean>(false);

  const [allQuestions] = useState<ChemQuestion[]>(() => buildFullChemistryBank());
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
  const [currentQuestion, setCurrentQuestion] = useState<ShuffledQuestion | null>(null);
  const [disabledOptions, setDisabledOptions] = useState<number[]>([]);
  const [revealedCorrectIndex, setRevealedCorrectIndex] = useState<number | null>(null);
  const [isStealTurn, setIsStealTurn] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const bgmTimerRef = useRef<number | null>(null);
  const bgmStepRef = useRef<number>(0);
  const soundEnabledRef = useRef<boolean>(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (!soundEnabledRef.current || typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playTone = useCallback(
    (
      freq: number,
      duration: number,
      type: OscillatorType = "sine",
      gainVal: number = 0.08,
      endFreq?: number
    ) => {
      const ctx = ensureAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    [ensureAudioContext]
  );

  const playCorrectSound = useCallback(() => {
    playTone(523.25, 0.14, "triangle", 0.12);
    setTimeout(() => playTone(659.25, 0.14, "triangle", 0.12), 110);
    setTimeout(() => playTone(783.99, 0.24, "triangle", 0.14), 220);
  }, [playTone]);

  const playWrongSound = useCallback(() => {
    playTone(240, 0.18, "sawtooth", 0.09, 150);
    setTimeout(() => playTone(180, 0.22, "sawtooth", 0.09, 110), 160);
  }, [playTone]);

  const playShootSound = useCallback(() => {
    playTone(580, 0.08, "sine", 0.06, 290);
  }, [playTone]);

  const playAcidBeamSound = useCallback(() => {
    playTone(920, 0.26, "sawtooth", 0.11, 220);
  }, [playTone]);

  const playHitSound = useCallback(
    (destroyed: boolean, bonus: BonusType = "NONE") => {
      if (bonus === "EXOTHERMIC") {
        playTone(160, 0.28, "sawtooth", 0.14, 55);
      } else if (bonus === "CATALYST") {
        playTone(660, 0.14, "triangle", 0.11, 1320);
      } else if (bonus === "INHIBITOR") {
        playTone(880, 0.18, "sine", 0.1, 440);
      } else if (bonus === "RESONANCE") {
        playTone(540, 0.2, "triangle", 0.12, 1080);
      } else if (destroyed) {
        playTone(460, 0.15, "square", 0.08, 920);
      } else {
        playTone(320, 0.07, "triangle", 0.06, 250);
      }
    },
    [playTone]
  );

  const playTurnFanfare = useCallback(() => {
    playTone(587.33, 0.14, "triangle", 0.12);
    setTimeout(() => playTone(783.99, 0.16, "triangle", 0.12), 130);
    setTimeout(() => playTone(1046.5, 0.28, "triangle", 0.14), 270);
  }, [playTone]);

  const playChampionFanfare = useCallback(() => {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    melody.forEach((f, idx) => {
      setTimeout(
        () => playTone(f, idx === melody.length - 1 ? 0.45 : 0.16, "triangle", 0.15),
        idx * 140
      );
    });
  }, [playTone]);

  useEffect(() => {
    if (bgmTimerRef.current) {
      window.clearInterval(bgmTimerRef.current);
      bgmTimerRef.current = null;
    }

    if (!soundEnabled || phase === "SETUP" || phase === "GAMEOVER") return;

    const notes = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0];
    bgmTimerRef.current = window.setInterval(() => {
      if (!soundEnabledRef.current || phaseRef.current === "GAMEOVER") return;
      const ctx = audioCtxRef.current;
      if (!ctx || ctx.state !== "running") return;
      const freq = notes[bgmStepRef.current % notes.length];
      bgmStepRef.current += 1;
      playTone(freq, 0.2, "sine", 0.024);
    }, 380);

    return () => {
      if (bgmTimerRef.current) {
        window.clearInterval(bgmTimerRef.current);
        bgmTimerRef.current = null;
      }
    };
  }, [soundEnabled, phase, playTone]);

  useEffect(() => {
    if (phase !== "AIMING") {
      setShowAimTip(false);
      return;
    }
    setShowAimTip(true);
    const timer = window.setTimeout(() => {
      setShowAimTip(false);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bricksRef = useRef<Brick[]>([]);
  const ballsRef = useRef<Ball[]>([]);
  const acidBeamsRef = useRef<AcidBeam[]>([]);
  const floatingScoresRef = useRef<FloatingScore[]>([]);
  const explosionsRef = useRef<ExplosionEffect[]>([]);
  const floatingIdRef = useRef<number>(1);

  const rawTurnPointsRef = useRef<number>(0);
  const multiplierRef = useRef<number>(1);
  const extraBallsQueuedRef = useRef<number>(0);
  const speedBonusBallsRef = useRef<number>(0);
  const hitStreakRef = useRef<number>(0);
  const comboAwardedRef = useRef<boolean>(false);
  const freezeNextDropRef = useRef<boolean>(false);
  const totalScheduledBallsRef = useRef<number>(BASE_BALL_COUNT);

  const launcherXRef = useRef<number>(0.5);
  const aimAngleRef = useRef<number>(-Math.PI / 2);
  const isAimingDragRef = useRef<boolean>(false);
  const moveDirRef = useRef<-1 | 0 | 1>(0);

  const activeTeamRef = useRef<0 | 1>(0);
  const questionOwnerTeamRef = useRef<0 | 1>(0);
  const phaseRef = useRef<GamePhase>("SETUP");
  const roundNumberRef = useRef<number>(1);
  const askedCountRef = useRef<number>(0);
  const targetCountRef = useRef<number>(20);
  const brickIdCounter = useRef<number>(1);

  const isFinalDoubleQuestion =
    (phase === "QUESTION" || phase === "TEAM_TRANSFER") &&
    selectedQuestionCount - askedInSession < 3;

  useEffect(() => {
    activeTeamRef.current = activeTeam;
  }, [activeTeam]);

  useEffect(() => {
    questionOwnerTeamRef.current = questionOwnerTeam;
  }, [questionOwnerTeam]);

  useEffect(() => {
    phaseRef.current = phase;
    if (phase === "GAMEOVER") {
      playChampionFanfare();
    }
  }, [phase, playChampionFanfare]);

  useEffect(() => {
    targetCountRef.current = selectedQuestionCount;
  }, [selectedQuestionCount]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setUsedIds(new Set(JSON.parse(saved)));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const markQuestionUsed = useCallback((id: string) => {
    setUsedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const presentQuestionForTeam = useCallback(
    (ownerTeam: 0 | 1, customUsed?: Set<string>) => {
      if (askedCountRef.current >= targetCountRef.current) {
        phaseRef.current = "GAMEOVER";
        setPhase("GAMEOVER");
        return;
      }

      const used = customUsed ?? usedIds;
      let available = allQuestions.filter((q) => !used.has(q.id));
      if (available.length === 0) {
        const empty = new Set<string>();
        setUsedIds(empty);
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
        available = allQuestions;
      }
      const randomIndex = Math.floor(Math.random() * available.length);
      const chosen = available[randomIndex];
      markQuestionUsed(chosen.id);

      const nextAsked = askedCountRef.current + 1;
      askedCountRef.current = nextAsked;
      setAskedInSession(nextAsked);

      questionOwnerTeamRef.current = ownerTeam;
      setQuestionOwnerTeam(ownerTeam);
      activeTeamRef.current = ownerTeam;
      setActiveTeam(ownerTeam);

      setTimeLeft(QUESTION_SECONDS);
      setTimerCycleKey((k) => k + 1);
      setCurrentQuestion(createShuffledQuestion(chosen));
      setDisabledOptions([]);
      setRevealedCorrectIndex(null);
      setIsStealTurn(false);
      setStatusMessage("");
      phaseRef.current = "QUESTION";
      setPhase("QUESTION");
    },
    [allQuestions, usedIds, markQuestionUsed]
  );

  const startTeamTransferScreen = useCallback(
    (nextTeam: 0 | 1, reasonText: string) => {
      activeTeamRef.current = nextTeam;
      setActiveTeam(nextTeam);
      setTransferTargetTeam(nextTeam);
      setTransferReason(reasonText);
      setTransferSecondsLeft(TRANSFER_SECONDS);
      setIsStealTurn(true);
      setStatusMessage("");
      phaseRef.current = "TEAM_TRANSFER";
      setPhase("TEAM_TRANSFER");
    },
    []
  );

  useEffect(() => {
    if (phase !== "TEAM_TRANSFER") return;

    const countdown = window.setInterval(() => {
      setTransferSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(countdown);
          setTimeLeft(QUESTION_SECONDS);
          setTimerCycleKey((k) => k + 1);
          phaseRef.current = "QUESTION";
          setPhase("QUESTION");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(countdown);
  }, [phase]);

  useEffect(() => {
    if (phase !== "QUESTION" || !currentQuestion || revealedCorrectIndex !== null) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          playWrongSound();

          if (!isStealTurn) {
            const otherTeam: 0 | 1 = activeTeamRef.current === 0 ? 1 : 0;
            startTeamTransferScreen(otherTeam, t.timeUpReason);
            return 0;
          } else {
            const nextOwner: 0 | 1 = questionOwnerTeamRef.current === 0 ? 1 : 0;
            setRevealedCorrectIndex(currentQuestion[lang].answerIndex);
            const correctAnswerText = currentQuestion[lang].options[currentQuestion[lang].answerIndex];
            setStatusMessage(`${t.bothFailedPrefix} ${correctAnswerText}`);
            window.setTimeout(() => {
              presentQuestionForTeam(nextOwner);
            }, 2300);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    phase,
    currentQuestion,
    revealedCorrectIndex,
    isStealTurn,
    timerCycleKey,
    lang,
    playWrongSound,
    startTeamTransferScreen,
    presentQuestionForTeam,
    t.timeUpReason,
    t.bothFailedPrefix,
  ]);

  const spawnTopRow = useCallback((currentRound: number): boolean => {
    let moved = bricksRef.current;

    if (!freezeNextDropRef.current) {
      moved = bricksRef.current.map((b) => ({ ...b, row: b.row + 1 }));
      if (moved.some((b) => b.row >= ROWS - 1)) {
        phaseRef.current = "GAMEOVER";
        setPhase("GAMEOVER");
        return true;
      }
    } else {
      freezeNextDropRef.current = false;
      setFreezeNextDrop(false);
    }

    const palette = ["#22c55e", "#3b82f6", "#f59e0b"];
    const bonusPool: BonusType[] = ["CATALYST", "EXOTHERMIC", "INHIBITOR", "RESONANCE"];
    const patternType = Math.floor(Math.random() * 5);
    const densityRoll = Math.random();
    const baseProbability =
      densityRoll < 0.25 ? 0.42 : densityRoll < 0.7 ? 0.72 : 0.96;

    const newRow: Brick[] = [];

    for (let c = 0; c < COLS; c++) {
      let shouldPlace = Math.random() < baseProbability;

      if (patternType === 1) {
        shouldPlace = (c + currentRound) % 2 === 0 ? Math.random() < 0.92 : Math.random() < 0.35;
      } else if (patternType === 2) {
        const edgeBoost = c < 3 || c >= COLS - 3 ? 0.92 : 0.45;
        shouldPlace = Math.random() < edgeBoost;
      } else if (patternType === 3) {
        const centerBoost = c >= 4 && c <= 8 ? 0.94 : 0.38;
        shouldPlace = Math.random() < centerBoost;
      } else if (patternType === 4) {
        shouldPlace = c % 2 === 0 ? Math.random() < 0.75 : Math.random() < 0.25;
      }

      if (shouldPlace) {
        const baseHp = (Math.floor(Math.random() * 7) + 5) * 10 + (currentRound - 1) * 20;
        const color = baseHp >= 90 ? palette[2] : baseHp >= 70 ? palette[0] : palette[1];
        const bonus: BonusType =
          Math.random() < 0.28
            ? bonusPool[Math.floor(Math.random() * bonusPool.length)]
            : "NONE";

        newRow.push({
          id: brickIdCounter.current++,
          row: 1,
          col: c,
          hp: baseHp,
          maxHp: baseHp,
          color,
          bonus,
        });
      }
    }
    bricksRef.current = [...moved, ...newRow];
    return false;
  }, []);

  const prepareGameAndOpenSpinner = () => {
    ensureAudioContext();
    targetCountRef.current = selectedQuestionCount;
    askedCountRef.current = 0;
    setAskedInSession(0);
    setScores([0, 0]);
    setTurnEarnedScore(0);
    rawTurnPointsRef.current = 0;
    multiplierRef.current = 1;
    extraBallsQueuedRef.current = 0;
    speedBonusBallsRef.current = 0;
    hitStreakRef.current = 0;
    comboAwardedRef.current = false;
    setSpeedBonusBalls(0);
    setAcidPulseAvailable(false);
    freezeNextDropRef.current = false;
    setFreezeNextDrop(false);
    setBonusBanner("");
    roundNumberRef.current = 1;
    launcherXRef.current = 0.5;
    aimAngleRef.current = -Math.PI / 2;
    bricksRef.current = [];
    ballsRef.current = [];
    acidBeamsRef.current = [];
    floatingScoresRef.current = [];
    explosionsRef.current = [];

    const initialRows = Math.floor(Math.random() * 3) + 3;
    for (let r = 0; r < initialRows; r++) {
      if (spawnTopRow(r + 1)) return;
    }

    setSpinStatus("IDLE");
    setSpinnerHighlightTeam(0);
    phaseRef.current = "COIN_SPIN";
    setPhase("COIN_SPIN");
  };

  const handleSpinWheel = () => {
    if (spinStatus !== "IDLE") return;
    ensureAudioContext();

    let lastStarter: 0 | 1 | null = null;
    try {
      const raw = localStorage.getItem(LAST_STARTER_KEY);
      if (raw === "0" || raw === "1") {
        lastStarter = Number(raw) as 0 | 1;
      }
    } catch {
      // ignore
    }

    let chosenStarter: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    if (lastStarter !== null && Math.random() < 0.8) {
      chosenStarter = lastStarter === 0 ? 1 : 0;
    }
    try {
      localStorage.setItem(LAST_STARTER_KEY, String(chosenStarter));
    } catch {
      // ignore
    }

    setSpinStatus("SPINNING");
    setSpinnerHighlightTeam(chosenStarter === 0 ? 1 : 0);

    let ticks = 0;
    const totalTicks = 15;
    const spinInterval = window.setInterval(() => {
      ticks += 1;
      playTone(ticks % 2 === 0 ? 640 : 480, 0.06, "triangle", 0.06);
      setSpinnerHighlightTeam((prev) => (prev === 0 ? 1 : 0));

      if (ticks >= totalTicks) {
        window.clearInterval(spinInterval);
        setSpinnerHighlightTeam(chosenStarter);
        setSpinStatus("DONE");
        playTone(880, 0.24, "triangle", 0.13);
      }
    }, 115);
  };

  const handleStartQuestionsFromSpinner = () => {
    if (spinStatus !== "DONE") return;
    ensureAudioContext();
    presentQuestionForTeam(spinnerHighlightTeam);
  };

  const handleAnswerClick = (optIndex: number) => {
    ensureAudioContext();
    if (!currentQuestion || phase !== "QUESTION") return;
    if (disabledOptions.includes(optIndex) || revealedCorrectIndex !== null) return;

    const correctIdx = currentQuestion[lang].answerIndex;

    if (optIndex === correctIdx) {
      playCorrectSound();

      const elapsedSec = QUESTION_SECONDS - timeLeft;
      const fastBonus = elapsedSec <= 6 ? 4 : 0;
      speedBonusBallsRef.current = fastBonus;
      setSpeedBonusBalls(fastBonus);

      const acidReady = roundNumberRef.current % 3 === 0;
      setAcidPulseAvailable(acidReady);

      const finalMult = selectedQuestionCount - askedInSession < 2 ? 2 : 1;
      rawTurnPointsRef.current = 0;
      multiplierRef.current = finalMult;
      extraBallsQueuedRef.current = 0;
      hitStreakRef.current = 0;
      comboAwardedRef.current = false;
      setTurnEarnedScore(0);
      setBonusBanner(fastBonus > 0 ? t.speedBonusBanner : "");
      setStatusMessage(t.correctBanner);
      setCurrentQuestion(null);
      phaseRef.current = "AIMING";
      setPhase("AIMING");
    } else {
      playWrongSound();
      if (!isStealTurn) {
        const otherTeam: 0 | 1 = activeTeamRef.current === 0 ? 1 : 0;
        setDisabledOptions((prev) => [...prev, optIndex]);
        startTeamTransferScreen(otherTeam, t.wrongReason);
      } else {
        const nextOwner: 0 | 1 = questionOwnerTeamRef.current === 0 ? 1 : 0;
        setDisabledOptions((prev) => [...prev, optIndex]);
        setRevealedCorrectIndex(correctIdx);
        const correctAnswerText = currentQuestion[lang].options[correctIdx];
        setStatusMessage(`${t.bothFailedPrefix} ${correctAnswerText}`);

        setTimeout(() => {
          presentQuestionForTeam(nextOwner);
        }, 2300);
      }
    }
  };

  const handleContinueAfterTurnSummary = useCallback(() => {
    if (phaseRef.current !== "TURN_SUMMARY") return;

    const finalTurnPoints = rawTurnPointsRef.current * multiplierRef.current;
    const shootingTeam = activeTeamRef.current;
    setScores((prev) => {
      const copy: [number, number] = [...prev];
      copy[shootingTeam] += finalTurnPoints;
      return copy;
    });

    const nextQuestionOwner: 0 | 1 =
      shootingTeam !== questionOwnerTeamRef.current
        ? shootingTeam
        : questionOwnerTeamRef.current === 0
        ? 1
        : 0;

    if (nextQuestionOwner === 0) {
      roundNumberRef.current += 1;
    }

    const isGameOver = spawnTopRow(roundNumberRef.current);
    if (!isGameOver) {
      presentQuestionForTeam(nextQuestionOwner);
    }
  }, [presentQuestionForTeam, spawnTopRow]);

  const fireBalls = useCallback(() => {
    if (phaseRef.current !== "AIMING") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setShowAimTip(false);
    setAcidPulseAvailable(false);
    rawTurnPointsRef.current = 0;
    extraBallsQueuedRef.current = 0;
    hitStreakRef.current = 0;
    comboAwardedRef.current = false;
    setTurnEarnedScore(0);

    const countToFire = BASE_BALL_COUNT + speedBonusBallsRef.current;
    speedBonusBallsRef.current = 0;
    setSpeedBonusBalls(0);
    totalScheduledBallsRef.current = countToFire;

    phaseRef.current = "SHOOTING";
    setPhase("SHOOTING");

    const startX = launcherXRef.current * canvas.width;
    const startY = canvas.height - 44;
    const speed = Math.max(canvas.height, canvas.width) * 0.0056;
    const angle = aimAngleRef.current;

    ballsRef.current = [];
    for (let i = 0; i < countToFire; i++) {
      setTimeout(() => {
        if (phaseRef.current !== "SHOOTING") return;
        playShootSound();
        ballsRef.current.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          active: true,
        });
      }, i * 145);
    }
  }, [playShootSound]);

  const triggerAcidPulse = useCallback(() => {
    if (phaseRef.current !== "AIMING" || !acidPulseAvailable) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setAcidPulseAvailable(false);
    setShowAimTip(false);
    playAcidBeamSound();

    const startX = launcherXRef.current * canvas.width;
    const startY = canvas.height - 44;
    const speed = Math.max(canvas.height, canvas.width) * 0.014;
    const angle = aimAngleRef.current;

    acidBeamsRef.current.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      hitBrickIds: new Set<number>(),
    });
  }, [acidPulseAvailable, playAcidBeamSound]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== "AIMING") return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        moveDirRef.current = -1;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        moveDirRef.current = 1;
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        fireBalls();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (
        e.key === "ArrowLeft" ||
        e.key === "a" ||
        e.key === "A" ||
        e.key === "ArrowRight" ||
        e.key === "d" ||
        e.key === "D"
      ) {
        moveDirRef.current = 0;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [fireBalls]);

  useEffect(() => {
    let animId: number;
    let firstLandedX: number | null = null;
    let totalFiredThisTurn = 0;
    let returnedCount = 0;

    const addPointsVisual = (x: number, y: number, pts: number, labelText?: string) => {
      rawTurnPointsRef.current += pts;
      setTurnEarnedScore(rawTurnPointsRef.current * multiplierRef.current);

      floatingScoresRef.current.push({
        id: floatingIdRef.current++,
        x,
        y,
        label: labelText ?? `+${pts}`,
        alpha: 1,
        vy: -1.1,
      });
    };

    const renderLoop = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        animId = requestAnimationFrame(renderLoop);
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const parent = canvas.parentElement;
      if (parent) {
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      }

      const W = canvas.width;
      const H = canvas.height;
      const cellW = W / COLS;
      const cellH = (H - 85) / ROWS;

      const brickW = Math.max(24, cellW * 0.84);
      const brickH = Math.max(18, cellH * 0.62);
      const getBrickRect = (b: Brick) => ({
        bx: b.col * cellW + (cellW - brickW) / 2,
        by: b.row * cellH + (cellH - brickH) / 2,
        bw: brickW,
        bh: brickH,
      });

      if (phaseRef.current === "AIMING" && moveDirRef.current !== 0) {
        launcherXRef.current = Math.min(
          0.92,
          Math.max(0.08, launcherXRef.current + moveDirRef.current * 0.007)
        );
      }

      ctx.fillStyle = "#172554";
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cellW, 0);
        ctx.lineTo(c * cellW, H - 60);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * cellH);
        ctx.lineTo(W, r * cellH);
        ctx.stroke();
      }

      bricksRef.current.forEach((b) => {
        const { bx, by, bw, bh } = getBrickRect(b);

        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5);
        ctx.fill();

        ctx.strokeStyle =
          b.bonus === "CATALYST"
            ? "#facc15"
            : b.bonus === "EXOTHERMIC"
            ? "#fb7185"
            : b.bonus === "INHIBITOR"
            ? "#38bdf8"
            : b.bonus === "RESONANCE"
            ? "#c084fc"
            : "rgba(255,255,255,0.35)";
        ctx.lineWidth = b.bonus !== "NONE" ? 2 : 1.3;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${Math.max(10, Math.floor(bh * 0.48))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(b.hp), bx + bw / 2, by + bh / 2 + 1);

        if (b.bonus !== "NONE") {
          const badge =
            b.bonus === "CATALYST"
              ? "🧪"
              : b.bonus === "EXOTHERMIC"
              ? "💣"
              : b.bonus === "INHIBITOR"
              ? "❄️"
              : "⚛️";
          ctx.font = `${Math.max(9, Math.floor(bh * 0.36))}px sans-serif`;
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          ctx.fillText(badge, bx + 2, by + 1);
        }
      });

      for (let abIdx = acidBeamsRef.current.length - 1; abIdx >= 0; abIdx--) {
        const beam = acidBeamsRef.current[abIdx];
        beam.x += beam.vx;
        beam.y += beam.vy;

        for (let i = bricksRef.current.length - 1; i >= 0; i--) {
          const b = bricksRef.current[i];
          if (beam.hitBrickIds.has(b.id)) continue;
          const { bx, by, bw, bh } = getBrickRect(b);

          if (beam.x > bx - 10 && beam.x < bx + bw + 10 && beam.y > by - 10 && beam.y < by + bh + 10) {
            beam.hitBrickIds.add(b.id);
            b.hp -= 35;
            addPointsVisual(bx + bw / 2, by + bh / 2, 15, "⚡ -35");
            if (b.hp <= 0) {
              bricksRef.current.splice(i, 1);
            }
          }
        }

        ctx.save();
        ctx.shadowColor = "#4ade80";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(beam.x, beam.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (beam.x < 0 || beam.x > W || beam.y < 0 || beam.y > H) {
          acidBeamsRef.current.splice(abIdx, 1);
        }
      }

      for (let e = explosionsRef.current.length - 1; e >= 0; e--) {
        const ex = explosionsRef.current[e];
        ex.radius += (ex.maxRadius - ex.radius) * 0.18;
        ex.alpha -= 0.04;
        if (ex.alpha <= 0) {
          explosionsRef.current.splice(e, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, ex.alpha);
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const lx = launcherXRef.current * W;
      const ly = H - 44;

      if (phaseRef.current === "AIMING") {
        ctx.save();
        ctx.setLineDash([8, 8]);
        ctx.strokeStyle = acidPulseAvailable ? "#4ade80" : "#facc15";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(
          lx + Math.cos(aimAngleRef.current) * 280,
          ly + Math.sin(aimAngleRef.current) * 280
        );
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
      ctx.beginPath();
      ctx.arc(lx, ly, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(lx, ly, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`x${totalScheduledBallsRef.current}`, lx + 22, ly + 5);

      if (phaseRef.current === "SHOOTING") {
        if (extraBallsQueuedRef.current > 0) {
          const addCount = extraBallsQueuedRef.current;
          extraBallsQueuedRef.current = 0;
          totalScheduledBallsRef.current += addCount;
          const speed = Math.max(canvas.height, canvas.width) * 0.0056;
          const angle = aimAngleRef.current;

          for (let k = 0; k < addCount; k++) {
            setTimeout(() => {
              if (phaseRef.current !== "SHOOTING") return;
              playShootSound();
              ballsRef.current.push({
                x: lx,
                y: ly,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                active: true,
              });
            }, k * 110);
          }
        }

        if (ballsRef.current.length > totalFiredThisTurn) {
          totalFiredThisTurn = ballsRef.current.length;
        }

        const radius = 7.5;
        ballsRef.current.forEach((ball) => {
          if (!ball.active) return;

          ball.x += ball.vx;
          ball.y += ball.vy;

          if (ball.x - radius < 0) {
            ball.x = radius;
            ball.vx *= -1;
          } else if (ball.x + radius > W) {
            ball.x = W - radius;
            ball.vx *= -1;
          }

          if (ball.y - radius < 0) {
            ball.y = radius;
            ball.vy *= -1;
          }

          for (let i = bricksRef.current.length - 1; i >= 0; i--) {
            const b = bricksRef.current[i];
            const { bx, by, bw, bh } = getBrickRect(b);

            if (
              ball.x + radius > bx &&
              ball.x - radius < bx + bw &&
              ball.y + radius > by &&
              ball.y - radius < by + bh
            ) {
              const overlapLeft = ball.x + radius - bx;
              const overlapRight = bx + bw - (ball.x - radius);
              const overlapTop = ball.y + radius - by;
              const overlapBottom = by + bh - (ball.y - radius);
              const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

              if (minOverlap === overlapLeft || minOverlap === overlapRight) {
                ball.vx *= -1;
              } else {
                ball.vy *= -1;
              }

              hitStreakRef.current += 1;
              if (hitStreakRef.current >= 10 && !comboAwardedRef.current) {
                comboAwardedRef.current = true;
                setBonusBanner(t.comboBonus);
                addPointsVisual(bx + bw / 2, by - 12, 30, "🔥 COMBO +30");
              }

              const hitBonus = b.bonus;
              b.hp -= 10;
              const destroyed = b.hp <= 0;
              playHitSound(destroyed, hitBonus);

              addPointsVisual(bx + bw / 2, by + bh / 2, 10, "+10");

              if (destroyed) {
                const targetRow = b.row;
                const targetCol = b.col;
                bricksRef.current.splice(i, 1);

                if (hitBonus === "RESONANCE") {
                  setBonusBanner(t.bonusResonance);
                  addPointsVisual(bx + bw / 2, by, 35, "⚛️ +35");
                  explosionsRef.current.push({
                    x: bx + bw / 2,
                    y: by + bh / 2,
                    radius: 12,
                    maxRadius: cellW * 2.4,
                    alpha: 1,
                  });
                  for (let j = bricksRef.current.length - 1; j >= 0; j--) {
                    const nb = bricksRef.current[j];
                    if (nb.row === targetRow && Math.abs(nb.col - targetCol) <= 2) {
                      nb.hp -= 20;
                      if (nb.hp <= 0) {
                        bricksRef.current.splice(j, 1);
                      }
                    }
                  }
                }

                if (hitBonus === "CATALYST") {
                  multiplierRef.current = Math.max(multiplierRef.current, 2);
                  extraBallsQueuedRef.current += 5;
                  setTurnEarnedScore(rawTurnPointsRef.current * multiplierRef.current);
                  setBonusBanner(t.bonusCatalyst);
                  addPointsVisual(bx + bw / 2, by, 20, "🧪 x2 & +5");
                }

                if (hitBonus === "INHIBITOR") {
                  freezeNextDropRef.current = true;
                  setFreezeNextDrop(true);
                  setBonusBanner(t.bonusInhibitor);
                  addPointsVisual(bx + bw / 2, by, 15, "❄️ STOP");
                }

                if (hitBonus === "EXOTHERMIC") {
                  setBonusBanner(t.bonusExo);
                  explosionsRef.current.push({
                    x: bx + bw / 2,
                    y: by + bh / 2,
                    radius: 15,
                    maxRadius: Math.max(cellW, cellH) * 2.1,
                    alpha: 1,
                  });

                  for (let j = bricksRef.current.length - 1; j >= 0; j--) {
                    const nb = bricksRef.current[j];
                    if (
                      Math.abs(nb.row - targetRow) <= 1 &&
                      Math.abs(nb.col - targetCol) <= 1
                    ) {
                      nb.hp -= 30;
                      addPointsVisual(
                        nb.col * cellW + cellW / 2,
                        nb.row * cellH + cellH / 2,
                        20,
                        "💣 +20"
                      );
                      if (nb.hp <= 0) {
                        bricksRef.current.splice(j, 1);
                      }
                    }
                  }
                }
              }
              break;
            }
          }

          if (ball.y + radius >= H - 30 && ball.vy > 0) {
            ball.active = false;
            returnedCount++;
            if (firstLandedX === null) {
              firstLandedX = Math.min(0.92, Math.max(0.08, ball.x / W));
            }
          }

          if (ball.active) {
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        for (let f = floatingScoresRef.current.length - 1; f >= 0; f--) {
          const fs = floatingScoresRef.current[f];
          fs.y += fs.vy;
          fs.alpha -= 0.018;
          if (fs.alpha <= 0) {
            floatingScoresRef.current.splice(f, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, fs.alpha);
          ctx.fillStyle = "#fef08a";
          ctx.font = "bold 20px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(fs.label, fs.x, fs.y);
          ctx.restore();
        }

        if (
          totalFiredThisTurn >= totalScheduledBallsRef.current &&
          returnedCount >= totalFiredThisTurn &&
          totalFiredThisTurn > 0 &&
          acidBeamsRef.current.length === 0
        ) {
          if (firstLandedX !== null) {
            launcherXRef.current = firstLandedX;
          }
          totalFiredThisTurn = 0;
          returnedCount = 0;
          firstLandedX = null;
          ballsRef.current = [];
          floatingScoresRef.current = [];

          setTurnEarnedScore(rawTurnPointsRef.current * multiplierRef.current);
          playTurnFanfare();
          phaseRef.current = "TURN_SUMMARY";
          setPhase("TURN_SUMMARY");
        }
      }

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [
    acidPulseAvailable,
    playHitSound,
    playShootSound,
    playTurnFanfare,
    t.bonusCatalyst,
    t.bonusExo,
    t.bonusInhibitor,
    t.bonusResonance,
    t.comboBonus,
  ]);

  useEffect(() => {
    if (phase !== "TURN_SUMMARY") return;
    const timer = window.setTimeout(() => {
      handleContinueAfterTurnSummary();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [phase, handleContinueAfterTurnSummary]);

  const updateAimFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    if (py > rect.height - 95) {
      launcherXRef.current = Math.min(0.92, Math.max(0.08, px / rect.width));
    }

    const lx = launcherXRef.current * rect.width;
    const ly = rect.height - 44;

    let angle = Math.atan2(py - ly, px - lx);
    if (angle > -0.18) angle = -0.18;
    if (angle < -Math.PI + 0.18) angle = -Math.PI + 0.18;
    aimAngleRef.current = angle;
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const goToHome = () => {
    router.push("/");
  };

  const handleBackStep = () => {
    if (phaseRef.current !== "SETUP") {
      phaseRef.current = "SETUP";
      setPhase("SETUP");
      return;
    }

    if (onBack) {
      onBack();
      return;
    }

    if (typeof window !== "undefined") {
      const refUrl = document.referrer || "";
      const isExternalOrBlank =
        !refUrl ||
        refUrl.startsWith("about:") ||
        refUrl.startsWith("chrome:") ||
        refUrl.includes("/404");

      if (!isExternalOrBlank && window.history.length > 1) {
        router.back();
        return;
      }
    }

    router.push("/");
  };

  const winnerIndex: 0 | 1 | null =
    scores[0] === scores[1] ? null : scores[0] > scores[1] ? 0 : 1;

  const gradeBadgeText = initialGrade
    ? lang === "ky"
      ? `${initialGrade}-класс • Химия`
      : `${initialGrade} класс • Химия`
    : t.subtitle;

  return (
    <div
      ref={containerRef}
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-slate-950 text-white select-none"
      style={{ touchAction: "none" }}
    >
      <header className="z-20 flex flex-wrap items-center justify-between gap-1.5 border-b border-blue-800/60 bg-blue-950/95 px-2.5 py-1.5 shadow-lg sm:px-4 sm:py-2 md:px-6">
        <div
          className={`flex items-center gap-2 rounded-xl px-2.5 py-1 transition-all sm:gap-3 sm:px-3 sm:py-1.5 ${
            activeTeam === 0
              ? "bg-emerald-600 ring-2 ring-yellow-300 shadow-md scale-[1.02]"
              : "bg-blue-900/70 opacity-75"
          }`}
        >
          <span className="text-xs font-bold sm:text-sm md:text-lg">{teamNames[0]}</span>
          <span className="rounded-lg bg-black/35 px-2 py-0.5 text-base font-black text-yellow-300 sm:px-3 sm:text-xl md:text-3xl">
            {scores[0]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {phase !== "SETUP" && (
            <span className="rounded-lg bg-blue-900 px-2.5 py-1 text-[11px] font-extrabold text-yellow-300 sm:text-sm">
              {t.progressQ} {Math.min(askedInSession, selectedQuestionCount)} / {selectedQuestionCount}
            </span>
          )}

          {freezeNextDrop && (
            <span className="rounded-lg bg-sky-500/20 border border-sky-400 px-2 py-0.5 text-[11px] font-extrabold text-sky-300 sm:text-xs">
              {t.freezeActive}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              soundEnabledRef.current = next;
              setSoundEnabled(next);
              if (next) ensureAudioContext();
            }}
            className={`rounded-xl px-2.5 py-1 text-[11px] font-extrabold shadow active:scale-95 sm:px-3 sm:py-1.5 sm:text-xs md:text-sm ${
              soundEnabled ? "bg-sky-500 text-slate-950" : "bg-slate-700 text-slate-200"
            }`}
          >
            {soundEnabled ? `🔊 ${t.soundOn}` : `🔇 ${t.soundOff}`}
          </button>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "ky" ? "ru" : "ky"))}
            className="rounded-xl bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 shadow hover:bg-amber-400 active:scale-95 sm:px-3 sm:py-1.5 sm:text-xs md:text-sm"
          >
            {t.langToggle}
          </button>

          <button
            type="button"
            onClick={toggleFullScreen}
            className="rounded-xl bg-blue-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 active:scale-95 sm:px-3 sm:py-1.5 sm:text-xs md:text-sm"
          >
            ⛶ {t.fullscreen}
          </button>

          <button
            type="button"
            onClick={handleBackStep}
            className="rounded-xl bg-blue-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 active:scale-95 sm:px-3 sm:py-1.5 sm:text-xs md:text-sm"
          >
            {lang === "ky" ? "← Артка" : "← Назад"}
          </button>

          <button
            type="button"
            onClick={goToHome}
            className="rounded-xl bg-blue-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 active:scale-95 sm:px-3 sm:py-1.5 sm:text-xs md:text-sm"
          >
            {t.homeBtn}
          </button>
        </div>

        <div
          className={`flex items-center gap-2 rounded-xl px-2.5 py-1 transition-all sm:gap-3 sm:px-3 sm:py-1.5 ${
            activeTeam === 1
              ? "bg-rose-600 ring-2 ring-yellow-300 shadow-md scale-[1.02]"
              : "bg-blue-900/70 opacity-75"
          }`}
        >
          <span className="text-xs font-bold sm:text-sm md:text-lg">{teamNames[1]}</span>
          <span className="rounded-lg bg-black/35 px-2 py-0.5 text-base font-black text-yellow-300 sm:px-3 sm:text-xl md:text-3xl">
            {scores[1]}
          </span>
        </div>
      </header>

      <main className="relative flex-1 w-full overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (phase !== "AIMING") return;
            e.currentTarget.setPointerCapture(e.pointerId);
            isAimingDragRef.current = true;
            updateAimFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!isAimingDragRef.current || phase !== "AIMING") return;
            updateAimFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (!isAimingDragRef.current || phase !== "AIMING") return;
            isAimingDragRef.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            fireBalls();
          }}
          onPointerCancel={() => {
            isAimingDragRef.current = false;
          }}
          className="block h-full w-full cursor-crosshair touch-none"
        />

        {phase === "COIN_SPIN" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl border-2 border-yellow-300/70 bg-slate-900/95 p-7 text-center shadow-2xl">
              <p className="text-sm font-extrabold uppercase tracking-wider text-amber-300 md:text-base">
                {spinStatus === "DONE" ? t.starterChosen : t.spinningTitle}
              </p>
              <p className="mt-1 text-xs text-slate-300 md:text-sm">
                {spinStatus === "IDLE"
                  ? t.spinIdleSub
                  : spinStatus === "SPINNING"
                  ? t.spinningSub
                  : ""}
              </p>

              <div className="my-6 grid grid-cols-2 gap-4">
                <div
                  className={`rounded-2xl border-2 p-4 transition-all ${
                    spinStatus !== "IDLE" && spinnerHighlightTeam === 0
                      ? "scale-105 border-yellow-300 bg-emerald-600 shadow-lg"
                      : "border-slate-700 bg-slate-800/70 opacity-65"
                  }`}
                >
                  <div className="text-2xl">🟢</div>
                  <div className="mt-1 text-base font-black text-white md:text-lg">
                    {teamNames[0]}
                  </div>
                </div>

                <div
                  className={`rounded-2xl border-2 p-4 transition-all ${
                    spinStatus !== "IDLE" && spinnerHighlightTeam === 1
                      ? "scale-105 border-yellow-300 bg-rose-600 shadow-lg"
                      : "border-slate-700 bg-slate-800/70 opacity-65"
                  }`}
                >
                  <div className="text-2xl">🔴</div>
                  <div className="mt-1 text-base font-black text-white md:text-lg">
                    {teamNames[1]}
                  </div>
                </div>
              </div>

              {spinStatus === "IDLE" && (
                <button
                  type="button"
                  onClick={handleSpinWheel}
                  className="w-full rounded-2xl bg-amber-400 py-3.5 text-lg font-black text-slate-950 shadow-lg hover:bg-amber-300 active:scale-95"
                >
                  {t.spinStartBtn}
                </button>
              )}

              {spinStatus === "DONE" && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-yellow-300/50 bg-black/35 py-2.5 text-2xl font-black text-yellow-300 md:text-3xl">
                    🎯 {teamNames[spinnerHighlightTeam]}
                  </div>

                  <button
                    type="button"
                    onClick={handleStartQuestionsFromSpinner}
                    className="w-full rounded-2xl bg-emerald-600 py-3.5 text-lg font-extrabold text-white shadow-lg hover:bg-emerald-500 active:scale-95"
                  >
                    {t.beginQuizBtn}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {phase === "TEAM_TRANSFER" && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
            <div
              className={`w-full max-w-2xl rounded-3xl border-4 p-8 text-center shadow-2xl transition-all md:p-12 ${
                transferTargetTeam === 0
                  ? "border-emerald-300 bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-950"
                  : "border-rose-300 bg-gradient-to-b from-rose-950 via-slate-900 to-slate-950"
              }`}
            >
              <div className="inline-block rounded-full bg-amber-400 px-5 py-1.5 text-sm font-black uppercase tracking-wider text-slate-950 shadow md:text-base">
                {transferReason}
              </div>

              <div className="my-5 text-5xl md:text-6xl">
                {transferTargetTeam === 0 ? "🟢" : "🔴"}
              </div>

              <p className="text-lg font-extrabold uppercase tracking-wide text-slate-200 md:text-2xl">
                {t.transferTitlePrefix}
              </p>

              <h2 className="my-3 text-4xl font-black text-yellow-300 drop-shadow-lg sm:text-5xl md:text-6xl">
                {teamNames[transferTargetTeam]}
              </h2>

              <p className="text-2xl font-black text-white md:text-4xl">
                {t.transferTitleSuffix}
              </p>

              <p className="mt-4 text-sm font-semibold text-slate-300 md:text-base">
                {t.transferSub}
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-yellow-300/50 bg-black/45 px-6 py-2.5 text-xl font-black text-yellow-300 md:text-2xl">
                <span>⏱ {transferSecondsLeft}</span>
                <span>{t.secWord}</span>
              </div>
            </div>
          </div>
        )}

        {phase === "SHOOTING" && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 z-10 flex w-[90%] max-w-md -translate-x-1/2 flex-col items-center gap-0.5 rounded-xl border border-yellow-300/45 bg-slate-950/75 px-4 py-1.5 text-center shadow-lg backdrop-blur-[1px]">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold text-slate-200 md:text-sm">
                {teamNames[activeTeam]} • {t.turnPoints}
              </span>
              <span className="text-xl font-black text-yellow-300 md:text-2xl">
                +{turnEarnedScore}
              </span>
            </div>
            {bonusBanner && (
              <span className="text-[11px] font-extrabold text-amber-300 md:text-xs">
                {bonusBanner}
              </span>
            )}
          </div>
        )}

        {phase === "TURN_SUMMARY" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]">
            <div className="flex flex-col items-center rounded-3xl border-4 border-yellow-300 bg-slate-900/95 px-10 py-8 text-center shadow-2xl">
              <p className="text-base font-extrabold uppercase tracking-wider text-emerald-300 md:text-xl">
                {teamNames[activeTeam]} • {t.turnPoints}
              </p>
              <div className="my-3 text-6xl font-black text-yellow-300 drop-shadow-lg md:text-8xl">
                +{turnEarnedScore}
              </div>
              {bonusBanner && (
                <p className="mb-2 text-sm font-extrabold text-amber-300">{bonusBanner}</p>
              )}
              <button
                type="button"
                onClick={handleContinueAfterTurnSummary}
                className="mt-2 rounded-2xl bg-amber-500 px-6 py-2.5 text-sm font-black text-slate-950 shadow hover:bg-amber-400 active:scale-95"
              >
                {t.nextQuestionBtn}
              </button>
            </div>
          </div>
        )}

        {phase === "AIMING" && (
          <>
            {acidPulseAvailable && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerAcidPulse();
                }}
                className="fixed top-16 right-3 z-30 rounded-2xl border-2 border-emerald-300 bg-emerald-500 px-3.5 py-2 text-xs font-black text-slate-950 shadow-xl hover:bg-emerald-400 active:scale-95 sm:top-20 sm:right-5 sm:px-5 sm:py-3 sm:text-sm md:text-base"
              >
                {t.acidPulseBtn}
              </button>
            )}

            {showAimTip && (
              <div className="pointer-events-none absolute bottom-16 left-1/2 z-10 w-[90%] max-w-xl -translate-x-1/2 rounded-2xl border border-emerald-400/50 bg-emerald-950/85 px-3.5 py-2 text-center shadow-xl backdrop-blur transition-opacity duration-500 sm:bottom-20">
                <p className="text-xs font-extrabold text-emerald-300 sm:text-sm md:text-base">
                  {speedBonusBalls > 0 ? t.speedBonusBanner : t.correctBanner}
                </p>
                <p className="text-[11px] text-white/90 sm:text-xs md:text-sm">
                  {acidPulseAvailable ? t.acidReadyHint : t.aimHint}
                </p>
              </div>
            )}

            <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-3 pointer-events-none sm:bottom-4 sm:left-5 sm:right-5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  moveDirRef.current = -1;
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  moveDirRef.current = 0;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onPointerCancel={() => {
                  moveDirRef.current = 0;
                }}
                className="pointer-events-auto rounded-2xl border-2 border-yellow-300/60 bg-blue-900/95 px-5 py-3 text-sm font-black text-yellow-300 shadow-lg active:scale-95 sm:px-7 sm:py-3.5 sm:text-base md:px-8 md:py-4 md:text-lg"
              >
                {t.moveLeft}
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  moveDirRef.current = 1;
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  moveDirRef.current = 0;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onPointerCancel={() => {
                  moveDirRef.current = 0;
                }}
                className="pointer-events-auto rounded-2xl border-2 border-yellow-300/60 bg-blue-900/95 px-5 py-3 text-sm font-black text-yellow-300 shadow-lg active:scale-95 sm:px-7 sm:py-3.5 sm:text-base md:px-8 md:py-4 md:text-lg"
              >
                {t.moveRight}
              </button>
            </div>
          </>
        )}

        {phase === "QUESTION" && currentQuestion && (
          <div className="absolute inset-0 z-30 flex items-start justify-center bg-slate-950/60 p-3 pt-4 backdrop-blur-[2px] md:items-center md:p-6">
            <div className="w-full max-w-3xl rounded-3xl border-2 border-blue-400/40 bg-slate-900/95 p-4 shadow-2xl sm:p-6 md:p-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide ring-2 ring-yellow-300 md:text-sm ${
                      activeTeam === 0 ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                    }`}
                  >
                    {t.turnLabel} {teamNames[activeTeam]}
                  </span>

                  {isFinalDoubleQuestion && (
                    <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-black text-slate-950">
                      {t.finalDoubleTag}
                    </span>
                  )}
                </div>

                <span
                  className={`rounded-full px-4 py-1 text-sm font-black md:text-base ${
                    timeLeft <= 5
                      ? "bg-rose-600 text-white animate-pulse"
                      : "bg-amber-400 text-slate-950"
                  }`}
                >
                  ⏱ {timeLeft} {t.secWord}
                </span>

                <span className="text-xs font-semibold text-slate-400">
                  {t.progressQ} {askedInSession}/{selectedQuestionCount} • {t.remainingBank}{" "}
                  {Math.max(0, allQuestions.length - usedIds.size)}
                </span>
              </div>

              {statusMessage && (
                <div className="mb-4 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-center text-sm font-bold text-amber-300 md:text-base">
                  {statusMessage}
                </div>
              )}

              <h2 className="mb-5 text-center text-lg font-extrabold leading-snug text-white sm:text-xl md:mb-6 md:text-3xl">
                {currentQuestion[lang].q}
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
                {currentQuestion[lang].options.map((opt, idx) => {
                  const isDisabled = disabledOptions.includes(idx);
                  const isRevealedCorrect = revealedCorrectIndex === idx;
                  const letters = ["A", "B", "C", "D"];

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isDisabled || revealedCorrectIndex !== null}
                      onClick={() => handleAnswerClick(idx)}
                      className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left text-sm font-bold transition-all sm:p-4 sm:text-base md:p-5 md:text-xl ${
                        isRevealedCorrect
                          ? "border-emerald-300 bg-emerald-600 text-white ring-4 ring-emerald-300/40"
                          : isDisabled
                          ? "cursor-not-allowed border-red-800/50 bg-red-950/40 text-red-400/50 line-through"
                          : "border-blue-500/40 bg-blue-900/50 text-white hover:border-yellow-400 hover:bg-blue-800 active:scale-[0.98]"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white sm:h-9 sm:w-9 sm:text-sm md:h-11 md:w-11 md:text-lg ${
                          isRevealedCorrect ? "bg-emerald-800" : "bg-blue-600"
                        }`}
                      >
                        {letters[idx]}
                      </span>
                      <span className="flex-1 leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {phase === "SETUP" && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-3xl border border-blue-500/30 bg-slate-900 p-6 text-center shadow-2xl md:p-8">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-3xl shadow-lg">
                🧪
              </div>
              <h1 className="text-2xl font-extrabold text-white md:text-3xl">{t.title}</h1>
              <p className="mt-1 text-sm text-blue-300 md:text-base">{gradeBadgeText}</p>

              <div className="mt-5 space-y-3 text-left">
                <div>
                  <label className="mb-1 block text-xs font-bold text-emerald-400">
                    1-команда / Команда 1
                  </label>
                  <input
                    type="text"
                    value={teamNames[0]}
                    onChange={(e) => setTeamNames([e.target.value, teamNames[1]])}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-base font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-rose-400">
                    2-команда / Команда 2
                  </label>
                  <input
                    type="text"
                    value={teamNames[1]}
                    onChange={(e) => setTeamNames([teamNames[0], e.target.value])}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-base font-bold text-white focus:border-rose-500 focus:outline-none"
                  />
                </div>

                <div className="pt-1">
                  <label className="mb-2 block text-xs font-bold text-yellow-300">
                    {t.selectCount}
                  </label>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {QUESTION_COUNTS.map((cnt) => {
                      const active = selectedQuestionCount === cnt;
                      return (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setSelectedQuestionCount(cnt)}
                          className={`rounded-xl border py-2 text-sm font-black transition-all ${
                            active
                              ? "border-yellow-300 bg-amber-500 text-slate-950 shadow-md scale-105"
                              : "border-slate-700 bg-slate-800 text-slate-200 hover:border-blue-400"
                          }`}
                        >
                          {cnt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={prepareGameAndOpenSpinner}
                  className="w-full rounded-2xl bg-emerald-600 py-3.5 text-lg font-extrabold text-white shadow-lg hover:bg-emerald-500 active:scale-95"
                >
                  {t.startGame} ({selectedQuestionCount} {t.questionsWord})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.removeItem(STORAGE_KEY);
                    } catch {
                      // ignore
                    }
                    setUsedIds(new Set());
                  }}
                  className="text-xs font-semibold text-slate-400 underline hover:text-white"
                >
                  {t.resetBank} ({allQuestions.length})
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === "GAMEOVER" && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-yellow-300/70 bg-gradient-to-b from-slate-900 via-blue-950 to-slate-900 p-7 text-center shadow-2xl">
              <div className="inline-block rounded-full bg-amber-400 px-4 py-1 text-xs font-black uppercase tracking-widest text-slate-950 shadow">
                ✨ {t.wowBanner} ✨
              </div>

              <div className="mx-auto my-4 flex h-24 w-24 items-center justify-center rounded-full border-4 border-yellow-300 bg-yellow-400/20 text-6xl shadow-[0_0_35px_rgba(250,204,21,0.65)] animate-bounce">
                🏆
              </div>

              <h2 className="text-3xl font-black text-yellow-300 md:text-4xl">
                {winnerIndex !== null
                  ? `${t.winner} ${teamNames[winnerIndex]}!`
                  : t.draw}
              </h2>

              <p className="mt-2 text-sm font-bold text-emerald-200 md:text-base">
                {winnerIndex !== null ? t.championSub : t.gameOver}
              </p>

              <div className="my-5 flex justify-around rounded-2xl border border-white/10 bg-black/35 p-4">
                <div>
                  <div className="text-sm font-bold text-emerald-400">{teamNames[0]}</div>
                  <div className="text-3xl font-black text-yellow-300">{scores[0]}</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-rose-400">{teamNames[1]}</div>
                  <div className="text-3xl font-black text-yellow-300">{scores[1]}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={prepareGameAndOpenSpinner}
                className="w-full rounded-2xl bg-emerald-600 py-3.5 text-base font-extrabold text-white shadow-lg hover:bg-emerald-500 active:scale-95"
              >
                {t.playAgain}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ChemistryBrickGamePage() {
  return <ChemistryBrickGame />;
}
