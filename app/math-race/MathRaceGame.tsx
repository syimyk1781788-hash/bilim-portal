"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../language-context";

export type GradeChoice = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | "other";
type GoalChoice = 10 | 12 | 15 | 18 | 20;

type Problem = {
  id: string;
  question: string;
  options: string[];
  answer: string;
  topicKy: string;
  topicRu: string;
};

type TeamConfig = {
  id: number;
  nameKy: string;
  nameRu: string;
  accentText: string;
  badgeBg: string;
  carColor: "blue" | "gold" | "emerald" | "rose";
  btnClass: string;
  borderClass: string;
};

const QUESTIONS_PER_GRADE = 100;
const EXTRA_100_QUESTIONS = 100;
const GOAL_OPTIONS: GoalChoice[] = [10, 12, 15, 18, 20];
const GRADE_LIST: Array<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11> = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
];

const TEAM_PALETTE: TeamConfig[] = [
  {
    id: 0,
    nameKy: "1-команда",
    nameRu: "Команда 1",
    accentText: "text-sky-300",
    badgeBg: "bg-blue-950 text-sky-200",
    carColor: "blue",
    btnClass: "bg-blue-600 hover:bg-blue-500 text-white",
    borderClass: "border-blue-600/70",
  },
  {
    id: 1,
    nameKy: "2-команда",
    nameRu: "Команда 2",
    accentText: "text-amber-300",
    badgeBg: "bg-amber-950 text-amber-200",
    carColor: "gold",
    btnClass: "bg-amber-500 hover:bg-amber-400 text-slate-950",
    borderClass: "border-amber-500/70",
  },
  {
    id: 2,
    nameKy: "3-команда",
    nameRu: "Команда 3",
    accentText: "text-emerald-300",
    badgeBg: "bg-emerald-950 text-emerald-200",
    carColor: "emerald",
    btnClass: "bg-emerald-500 hover:bg-emerald-400 text-slate-950",
    borderClass: "border-emerald-500/70",
  },
  {
    id: 3,
    nameKy: "4-команда",
    nameRu: "Команда 4",
    accentText: "text-rose-300",
    badgeBg: "bg-rose-950 text-rose-200",
    carColor: "rose",
    btnClass: "bg-rose-600 hover:bg-rose-500 text-white",
    borderClass: "border-rose-500/70",
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function deterministicOrder<T>(arr: T[], seedOffset = 0): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (i * 7 + seedOffset * 13 + 3) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeNumericOptions(correct: number, seed = 1): string[] {
  const set = new Set<number>([correct]);
  let guard = 0;
  while (set.size < 3 && guard < 120) {
    guard++;
    const step = Math.abs(correct) > 60 ? 20 : Math.abs(correct) > 20 ? 9 : 5;
    const span = step * 2 + 1;
    const rawDelta = (((seed + guard * 5) % span) + span) % span - step;
    const cand = correct + (rawDelta === 0 ? 4 : rawDelta);
    if (cand !== correct) {
      set.add(cand);
    }
  }
  return deterministicOrder(Array.from(set).map(String), seed + correct);
}

function build100QuestionsForGrade(
  grade: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
): Problem[] {
  const items: Problem[] = [];
  const seen = new Set<string>();
  let seed = 1;

  while (items.length < QUESTIONS_PER_GRADE && seed < 10000) {
    seed++;
    let qText = "";
    let ansStr = "";
    let topicKy = "";
    let topicRu = "";
    let customOptions: string[] | null = null;

    if (grade === 1) {
      const m = seed % 3;
      if (m === 0) {
        const a = ((seed * 3) % 14) + 1;
        const b = ((seed * 5) % 9) + 1;
        qText = `${a} + ${b} = ?`;
        ansStr = String(a + b);
        topicKy = "Кошуу";
        topicRu = "Сложение";
      } else if (m === 1) {
        const b = ((seed * 2) % 8) + 1;
        const ans = ((seed * 4) % 13) + 1;
        qText = `${b + ans} - ${b} = ?`;
        ansStr = String(ans);
        topicKy = "Кемитүү";
        topicRu = "Вычитание";
      } else {
        const a = ((seed * 7) % 18) + 2;
        qText = `${a} + 0 = ?`;
        ansStr = String(a);
        topicKy = "Нөл менен эсептөө";
        topicRu = "Счёт с нулём";
      }
    } else if (grade === 2) {
      const m = seed % 2;
      if (m === 0) {
        const a = 12 + ((seed * 7) % 65);
        const b = 5 + ((seed * 3) % 24);
        qText = `${a} + ${b} = ?`;
        ansStr = String(a + b);
        topicKy = "100гө чейин кошуу";
        topicRu = "Сложение до 100";
      } else {
        const b = 4 + ((seed * 5) % 28);
        const ans = 10 + ((seed * 6) % 60);
        qText = `${b + ans} - ${b} = ?`;
        ansStr = String(ans);
        topicKy = "100гө чейин кемитүү";
        topicRu = "Вычитание до 100";
      }
    } else if (grade === 3) {
      const m = seed % 3;
      if (m === 0) {
        const a = ((seed * 3) % 8) + 2;
        const b = ((seed * 5) % 8) + 2;
        qText = `${a} × ${b} = ?`;
        ansStr = String(a * b);
        topicKy = "Көбөйтүү жадыбалы";
        topicRu = "Таблица умножения";
      } else if (m === 1) {
        const b = ((seed * 2) % 8) + 2;
        const ans = ((seed * 4) % 8) + 2;
        qText = `${b * ans} ÷ ${b} = ?`;
        ansStr = String(ans);
        topicKy = "Бөлүү амалы";
        topicRu = "Деление";
      } else {
        const a = 40 + ((seed * 11) % 140);
        const b = 15 + ((seed * 7) % 85);
        qText = `${a} + ${b} = ?`;
        ansStr = String(a + b);
        topicKy = "Көп орундуу кошуу";
        topicRu = "Сложение чисел";
      }
    } else if (grade === 4) {
      const m = seed % 2;
      if (m === 0) {
        const a = ((seed * 3) % 8) + 2;
        const b = ((seed * 5) % 8) + 2;
        const c = ((seed * 7) % 65) + 5;
        qText = `${a} × ${b} + ${c} = ?`;
        ansStr = String(a * b + c);
        topicKy = "Амалдардын тартиби";
        topicRu = "Порядок действий";
      } else {
        const b = ((seed * 2) % 8) + 2;
        const ans = ((seed * 3) % 9) + 2;
        const c = ((seed * 5) % 40) + 4;
        qText = `${b * ans} ÷ ${b} + ${c} = ?`;
        ansStr = String(ans + c);
        topicKy = "Бөлүү жана кошуу";
        topicRu = "Деление и сложение";
      }
    } else if (grade === 5) {
      const m = seed % 2;
      if (m === 0) {
        const x = ((seed * 3) % 60) + 2;
        const k = ((seed * 7) % 50) + 10;
        qText = `x + ${k} = ${x + k}  ⇒  x = ?`;
        ansStr = String(x);
        topicKy = "Теңдеме";
        topicRu = "Уравнение";
      } else {
        const a = ((seed * 5) % 14) + 2;
        const x = ((seed * 3) % 18) + 2;
        qText = `${a} · x = ${a * x}  ⇒  x = ?`;
        ansStr = String(x);
        topicKy = "Көбөйтүү теңдемеси";
        topicRu = "Уравнение с умножением";
      }
    } else if (grade === 6) {
      const m = seed % 2;
      if (m === 0) {
        const pctList = [10, 20, 25, 50, 75];
        const pct = pctList[seed % pctList.length];
        const base = (((seed * 4) % 30) + 2) * 20;
        const ans = (base * pct) / 100;
        qText = `${base}дүн ${pct}%ы = ?`;
        ansStr = String(ans);
        topicKy = "Пайыздар";
        topicRu = "Проценты";
      } else {
        const a = -(((seed * 3) % 45) + 5);
        const b = ((seed * 5) % 50) + 2;
        qText = `(${a}) + ${b} = ?`;
        ansStr = String(a + b);
        topicKy = "Бүтүн сандар";
        topicRu = "Целые числа";
      }
    } else if (grade === 7) {
      const m = seed % 2;
      if (m === 0) {
        const x = ((seed * 3) % 30) + 1;
        const a = ((seed * 2) % 7) + 2;
        const b = ((seed * 5) % 25) + 1;
        qText = `${a}x + ${b} = ${a * x + b}  ⇒  x = ?`;
        ansStr = String(x);
        topicKy = "Сызыктуу теңдеме";
        topicRu = "Линейное уравнение";
      } else {
        const n = ((seed * 3) % 24) + 2;
        const k = ((seed * 2) % 20) + 1;
        qText = `${n}² + ${k} = ?`;
        ansStr = String(n * n + k);
        topicKy = "Даражалар";
        topicRu = "Степени";
      }
    } else if (grade === 8) {
      const m = seed % 2;
      if (m === 0) {
        const n = ((seed * 3) % 28) + 2;
        const add = ((seed * 5) % 25) + 1;
        qText = `√${n * n} + ${add} = ?`;
        ansStr = String(n + add);
        topicKy = "Квадраттык тамыр";
        topicRu = "Квадратный корень";
      } else {
        const n = ((seed * 4) % 24) + 2;
        const sub = ((seed * 3) % 12) + 1;
        qText = `√${n * n} - ${sub} = ?`;
        ansStr = String(n - sub);
        topicKy = "Тамыр жана кемитүү";
        topicRu = "Корни и вычитание";
      }
    } else if (grade === 9) {
      const m = seed % 2;
      if (m === 0) {
        const a1 = ((seed * 3) % 30) + 1;
        const d = ((seed * 2) % 9) + 2;
        const step = (seed % 4) + 3;
        const terms = Array.from({ length: step }, (_, i) => a1 + i * d);
        qText = `${terms.join(", ")}, ... (${step + 1}-мүчөсү)?`;
        ansStr = String(a1 + step * d);
        topicKy = "Прогрессия";
        topicRu = "Прогрессия";
      } else {
        const r = ((seed * 3) % 25) + 2;
        qText = `x² - ${r * r} = 0 (оң тамыр) x = ?`;
        ansStr = String(r);
        topicKy = "Квадраттык теңдеме";
        topicRu = "Квадратное уравнение";
      }
    } else if (grade === 10) {
      const trigBank: Array<{ q: string; ans: string; opts: string[] }> = [
        { q: "sin 30° = ?", ans: "1/2", opts: ["1/2", "√3/2", "0"] },
        { q: "cos 60° = ?", ans: "1/2", opts: ["1/2", "1", "-1/2"] },
        { q: "tg 45° = ?", ans: "1", opts: ["1", "0", "√2"] },
        { q: "sin 90° = ?", ans: "1", opts: ["1", "0", "1/2"] },
        { q: "cos 0° = ?", ans: "1", opts: ["1", "0", "-1"] },
        { q: "sin 0° = ?", ans: "0", opts: ["0", "1", "1/2"] },
        { q: "cos 90° = ?", ans: "0", opts: ["0", "1", "-1"] },
        { q: "sin²α + cos²α = ?", ans: "1", opts: ["1", "0", "2"] },
        { q: "1 + tg²α = ?", ans: "1/cos²α", opts: ["1/cos²α", "sin²α", "0"] },
        { q: "sin 45° = ?", ans: "√2/2", opts: ["√2/2", "1/2", "1"] },
        { q: "cos 30° = ?", ans: "√3/2", opts: ["√3/2", "1/2", "0"] },
        { q: "tg 0° = ?", ans: "0", opts: ["0", "1", "√3"] },
      ];
      if (seed <= trigBank.length + 2) {
        const t = trigBank[seed % trigBank.length];
        qText = t.q;
        ansStr = t.ans;
        customOptions = deterministicOrder(t.opts, seed);
        topicKy = "Тригонометрия";
        topicRu = "Тригонометрия";
      } else {
        const k = seed;
        const m = ((seed * 3) % 15) + 2;
        qText = `3 × ${k} - ${m} = ?`;
        ansStr = String(3 * k - m);
        topicKy = "Алгебралык эсептөө";
        topicRu = "Алгебраический счёт";
      }
    } else {
      const m = seed % 3;
      if (m === 0) {
        const base = (seed % 4) + 2;
        const exp = (seed % 4) + 1;
        const val = Math.pow(base, exp);
        qText = `log_${base}(${val}) = ?`;
        ansStr = String(exp);
        topicKy = "Логарифм";
        topicRu = "Логарифм";
      } else if (m === 1) {
        const x = ((seed * 2) % 28) + 1;
        qText = `(x³)' туундусу, x = ${x}?`;
        ansStr = String(3 * x * x);
        topicKy = "Туунду";
        topicRu = "Производная";
      } else {
        const x = ((seed * 3) % 25) + 1;
        const c = ((seed * 5) % 18) + 1;
        qText = `(x² + ${c}x)' туундусу, x = ${x}?`;
        ansStr = String(2 * x + c);
        topicKy = "Туунду эсептөө";
        topicRu = "Вычисление производной";
      }
    }

    if (!qText || seen.has(qText)) {
      continue;
    }
    seen.add(qText);

    items.push({
      id: `g${grade}-q${items.length + 1}`,
      question: qText,
      options: customOptions ?? makeNumericOptions(Number(ansStr), seed + grade),
      answer: ansStr,
      topicKy,
      topicRu,
    });
  }

  return items;
}

function buildExtra100Questions(globalSeen: Set<string>): Problem[] {
  const extra: Problem[] = [];
  let n = 1;

  while (extra.length < EXTRA_100_QUESTIONS && n < 10000) {
    n++;
    const type = n % 4;
    let qText = "";
    let ans = 0;
    let topicKy = "Кошумча суроо";
    let topicRu = "Доп. задача";

    if (type === 0) {
      const a = ((n * 3) % 24) + 4;
      const b = ((n * 5) % 18) + 3;
      qText = `Жактары ${a} жана ${b} болгон тик бурчтуктун аянты?`;
      ans = a * b;
      topicKy = "Геометрия (аянт)";
      topicRu = "Геометрия (площадь)";
    } else if (type === 1) {
      const a = ((n * 4) % 35) + 3;
      qText = `Жагы ${a} болгон квадраттын периметри?`;
      ans = 4 * a;
      topicKy = "Периметр";
      topicRu = "Периметр";
    } else if (type === 2) {
      const x = ((n * 7) % 60) + 10;
      const y = ((n * 3) % 30) + 5;
      const z = ((n * 2) % 20) + 2;
      qText = `${x} + ${y} - ${z} = ?`;
      ans = x + y - z;
      topicKy = "Амалдар";
      topicRu = "Вычисления";
    } else {
      const k = ((n * 3) % 16) + 2;
      const m = ((n * 2) % 9) + 2;
      qText = `(${k} × ${m}) ÷ ${m} + 7 = ?`;
      ans = k + 7;
      topicKy = "Логикалык эсеп";
      topicRu = "Логический счёт";
    }

    if (globalSeen.has(qText)) continue;
    globalSeen.add(qText);

    extra.push({
      id: `extra-100-${extra.length + 1}`,
      question: qText,
      options: makeNumericOptions(ans, n + 77),
      answer: String(ans),
      topicKy,
      topicRu,
    });
  }

  return extra;
}

function buildAllGradePools(): Record<GradeChoice, Problem[]> {
  const map = {} as Record<GradeChoice, Problem[]>;
  const mixedAll: Problem[] = [];
  const globalSeen = new Set<string>();

  for (const g of GRADE_LIST) {
    const q100 = build100QuestionsForGrade(g).filter((item) => {
      if (globalSeen.has(item.question)) return false;
      globalSeen.add(item.question);
      return true;
    });
    map[g] = q100;
    mixedAll.push(...q100);
  }

  const extra100 = buildExtra100Questions(globalSeen);
  mixedAll.push(...extra100);

  map.other = deterministicOrder(mixedAll, 19);
  return map;
}

const GRADE_POOLS = buildAllGradePools();

function RaceCarSvg({ color }: { color: "blue" | "gold" | "emerald" | "rose" }) {
  const palette = {
    blue: { body: "#2563eb", accent: "#38bdf8", dark: "#1e3a8a" },
    gold: { body: "#f59e0b", accent: "#fef08a", dark: "#b45309" },
    emerald: { body: "#10b981", accent: "#6ee7b7", dark: "#047857" },
    rose: { body: "#e11d48", accent: "#fda4af", dark: "#9f1239" },
  }[color];

  return (
    <svg
      viewBox="0 0 120 44"
      className="w-20 sm:w-24 h-7 sm:h-8 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
      fill="none"
    >
      <path d="M8 10H18L22 22H11L8 10Z" fill={palette.dark} />
      <rect x="6" y="8" width="14" height="3.5" rx="1.5" fill={palette.accent} />
      <path
        d="M14 25C14 20 22 17 34 16L54 11C61 9.5 69 10 76 14L104 20C111 21.5 114 25 114 29C114 32 110 34 104 34H20C16 34 14 31 14 25Z"
        fill={palette.body}
      />
      <path
        d="M44 16L56 12.5C61 11.5 67 12.5 72 16.5L52 18.5H44V16Z"
        fill="#0f172a"
      />
      <path d="M55 13.5L65 14.5L59 17.5H51L55 13.5Z" fill={palette.accent} opacity="0.75" />
      <path d="M22 25H98" stroke={palette.accent} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M105 22L113 24.5L106 27Z" fill="#fef9c3" />
      <circle cx="31" cy="34" r="8.5" fill="#090d16" stroke="#cbd5e1" strokeWidth="2" />
      <circle cx="31" cy="34" r="3.5" fill={palette.accent} />
      <circle cx="91" cy="34" r="8.5" fill="#090d16" stroke="#cbd5e1" strokeWidth="2" />
      <circle cx="91" cy="34" r="3.5" fill={palette.accent} />
    </svg>
  );
}

export function MathRaceGame({
  initialGrade,
  onBack,
  backHref,
}: {
  initialGrade?: GradeChoice;
  onBack?: () => void;
  backHref?: string;
}) {
  const router = useRouter();
  const { lang, toggleLang } = useLanguage();
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [stage, setStage] = useState<"setup" | "race">("setup");

  const [selectedGrade, setSelectedGrade] = useState<GradeChoice>(initialGrade ?? 3);
  const [teamCount, setTeamCount] = useState<2 | 3 | 4>(2);
  const [finishGoal, setFinishGoal] = useState<GoalChoice>(10);

  useEffect(() => {
    if (initialGrade !== undefined) {
      setSelectedGrade(initialGrade);
    }
  }, [initialGrade]);

  const handleGoBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backHref) {
      router.push(backHref);
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const [teamNames, setTeamNames] = useState<string[]>([
    "1-команда",
    "2-команда",
    "3-команда",
    "4-команда",
  ]);

  const [scores, setScores] = useState<number[]>([0, 0, 0, 0]);
  const [pool, setPool] = useState<Problem[]>(() =>
    GRADE_POOLS[initialGrade ?? 3] || GRADE_POOLS[3]
  );
  const [usedIds, setUsedIds] = useState<Set<string>>(() => new Set());
  const [problems, setProblems] = useState<Problem[]>(() => {
    const p = GRADE_POOLS[initialGrade ?? 3] || GRADE_POOLS[3];
    return [p[0], p[1], p[2], p[3]];
  });
  const [teamAnim, setTeamAnim] = useState<Array<"idle" | "boost" | "miss">>([
    "idle",
    "idle",
    "idle",
    "idle",
  ]);

  const playTone = (type: "start" | "correct" | "wrong" | "win") => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const beep = (
        freq: number,
        startOffset: number,
        duration: number,
        wave: OscillatorType = "triangle",
        gainVal = 0.14
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(gainVal, now + startOffset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.02);
      };

      if (type === "start") {
        beep(392, 0, 0.12, "triangle", 0.15);
        beep(523.25, 0.13, 0.12, "triangle", 0.15);
        beep(659.25, 0.26, 0.22, "triangle", 0.18);
      } else if (type === "correct") {
        beep(587.33, 0, 0.09, "sine", 0.16);
        beep(880, 0.08, 0.16, "triangle", 0.16);
      } else if (type === "wrong") {
        beep(220, 0, 0.14, "sawtooth", 0.11);
        beep(165, 0.13, 0.18, "sawtooth", 0.11);
      } else if (type === "win") {
        beep(523.25, 0, 0.14, "triangle", 0.18);
        beep(659.25, 0.15, 0.14, "triangle", 0.18);
        beep(783.99, 0.3, 0.14, "triangle", 0.18);
        beep(1046.5, 0.45, 0.35, "triangle", 0.22);
      }
    } catch {
      // аудио бөгөттөлсө ката чыгарбайт
    }
  };

  const getGradeLabel = (g: GradeChoice) => {
    if (g === "other") return lang === "ky" ? "Башка адамдар" : "Другие люди";
    if (g === 6) return lang === "ky" ? "7-класс(11)" : "7 класс(11)";
    if (g === 7) return lang === "ky" ? "7-класс(12)" : "7 класс(12)";
    return lang === "ky" ? `${g}-класс` : `${g} класс`;
  };

  const pickNonRepeatingProblem = (
    currentPool: Problem[],
    currentUsed: Set<string>,
    activeProblemIds: string[]
  ): { problem: Problem; nextUsed: Set<string>; nextPool: Problem[] } => {
    let workingPool = currentPool;
    let workingUsed = new Set(currentUsed);

    let candidates = workingPool.filter(
      (p) => !workingUsed.has(p.id) && !activeProblemIds.includes(p.id)
    );

    if (candidates.length === 0) {
      workingPool = shuffle(GRADE_POOLS[selectedGrade] || []);
      workingUsed = new Set<string>();
      candidates = workingPool.filter((p) => !activeProblemIds.includes(p.id));
    }

    const chosen = candidates[0] || workingPool[0];
    workingUsed.add(chosen.id);

    return {
      problem: chosen,
      nextUsed: workingUsed,
      nextPool: workingPool,
    };
  };

  const startRace = () => {
    const freshPool = shuffle(GRADE_POOLS[selectedGrade] || []);
    const initialQs = Array.from({ length: 4 }, (_, idx) => freshPool[idx % freshPool.length]);
    const initialUsed = new Set<string>(initialQs.slice(0, teamCount).map((q) => q.id));

    setPool(freshPool);
    setUsedIds(initialUsed);
    setProblems(initialQs);
    setScores([0, 0, 0, 0]);
    setTeamAnim(["idle", "idle", "idle", "idle"]);
    setStage("race");
    playTone("start");
  };

  const activeTeams = TEAM_PALETTE.slice(0, teamCount);

  const winnerIndex = activeTeams.findIndex((t) => scores[t.id] >= finishGoal);
  const winnerName =
    winnerIndex !== -1
      ? teamNames[winnerIndex]?.trim() ||
        (lang === "ky"
          ? activeTeams[winnerIndex].nameKy
          : activeTeams[winnerIndex].nameRu)
      : null;

  const handleAnswer = (teamIdx: number, option: string) => {
    if (winnerName) return;

    const currentProb = problems[teamIdx];
    if (!currentProb) return;

    if (option === currentProb.answer) {
      const nextScore = Math.min(finishGoal, (scores[teamIdx] ?? 0) + 1);
      setScores((prev) => prev.map((val, idx) => (idx === teamIdx ? nextScore : val)));
      setTeamAnim((prev) => prev.map((st, idx) => (idx === teamIdx ? "boost" : st)));
      playTone(nextScore >= finishGoal ? "win" : "correct");

      const activeIds = problems.slice(0, teamCount).map((p) => p.id);
      const picked = pickNonRepeatingProblem(pool, usedIds, activeIds);
      setPool(picked.nextPool);
      setUsedIds(picked.nextUsed);
      setProblems((prev) => prev.map((p, idx) => (idx === teamIdx ? picked.problem : p)));
    } else {
      setTeamAnim((prev) => prev.map((st, idx) => (idx === teamIdx ? "miss" : st)));
      playTone("wrong");
    }

    setTimeout(() => {
      setTeamAnim((prev) => prev.map((st, idx) => (idx === teamIdx ? "idle" : st)));
    }, 450);
  };

  const boardGridClass =
    teamCount === 2
      ? "grid-cols-1 md:grid-cols-2"
      : teamCount === 3
      ? "grid-cols-1 md:grid-cols-3"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <main className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#0b1120] text-white selection:bg-amber-400 selection:text-slate-950 flex flex-col">
      <style jsx>{`
        @keyframes asphaltMove {
          0% {
            background-position: 0 0;
          }
          100% {
            background-position: -96px 0;
          }
        }
        @keyframes nitroPulse {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-2px) scale(1.03);
          }
        }
        .asphalt-lines {
          background-image: repeating-linear-gradient(
            90deg,
            rgba(255, 255, 255, 0.75) 0px,
            rgba(255, 255, 255, 0.75) 34px,
            transparent 34px,
            transparent 64px
          );
          animation: asphaltMove 0.75s linear infinite;
        }
        .car-body-anim {
          animation: nitroPulse 0.4s ease-in-out infinite;
        }
      `}</style>

      {/* ЖОГОРКУ ПАНЕЛЬ — БИР КАДАМ АРТКА КАЙТУУ */}
      <header className="w-full bg-[#172554] border-b border-blue-800/70 h-12 shrink-0">
        <div className="max-w-7xl h-full mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleGoBack}
            className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-bold transition shrink-0 cursor-pointer"
          >
            ← {lang === "ky" ? "Артка" : "Назад"}
          </button>

          <div className="text-xs sm:text-base font-extrabold tracking-tight flex items-center gap-1.5 truncate">
            <span>🏎️</span>
            <span>
              {lang === "ky" ? "Математика машина жарыш" : "Математика автогонки"}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-extrabold cursor-pointer transition"
              title={lang === "ky" ? "Үн" : "Звук"}
            >
              {soundEnabled ? "🔊" : "🔇"}
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer transition"
            >
              {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
            </button>
          </div>
        </div>
      </header>

      {/* 1-ЭКРАН: ТАНДОО ПАНЕЛИ */}
      {stage === "setup" ? (
        <section className="max-w-6xl w-full mx-auto px-3 sm:px-6 py-2.5 flex-1 flex items-center">
          <div className="w-full rounded-3xl bg-gradient-to-b from-slate-900 to-[#111827] border border-slate-700/80 p-4 sm:p-6 shadow-2xl space-y-3.5">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                <span>🏁</span>
                <span>{lang === "ky" ? "Командалык жарыш" : "Командная гонка"}</span>
              </span>
              <h1 className="text-xl sm:text-3xl font-extrabold text-white mt-1.5">
                {lang === "ky"
                  ? "Классты, команданы жана суроо санын тандаңыз!"
                  : "Выберите класс, команды и длину дистанции!"}
              </h1>
            </div>

            {/* 1. КЛАСС ТАНДОО + БАШКА АДАМДАР */}
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                1. {lang === "ky" ? "Классты тандаңыз:" : "Выберите класс:"}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                {GRADE_LIST.map((g) => {
                  const active = selectedGrade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSelectedGrade(g)}
                      className={`py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition cursor-pointer ${
                        active
                          ? "bg-amber-400 text-slate-950 border-amber-300 shadow-md"
                          : "bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700"
                      }`}
                    >
                      {getGradeLabel(g)}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedGrade("other")}
                  className={`col-span-2 sm:col-span-2 lg:col-span-1 py-2.5 px-2.5 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition cursor-pointer truncate ${
                    selectedGrade === "other"
                      ? "bg-amber-400 text-slate-950 border-amber-300 shadow-md"
                      : "bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-200 border-indigo-700/70"
                  }`}
                >
                  👥 {lang === "ky" ? "Башка адамдар" : "Другие люди"}
                </button>
              </div>
            </div>

            {/* 2 ЖАНА 3 КАТАР: КОМАНДАЛАР + СУРОО САНЫ (10-20) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  2. {lang === "ky" ? "Канча командага бөлүнөсүздөр?" : "На сколько команд делимся?"}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 3, 4] as const).map((cnt) => {
                    const isSel = teamCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setTeamCount(cnt)}
                        className={`py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition cursor-pointer ${
                          isSel
                            ? "bg-sky-500 text-slate-950 border-sky-300 shadow-md"
                            : "bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700"
                        }`}
                      >
                        {lang === "ky" ? `${cnt} команда` : `${cnt} команды`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  3. {lang === "ky" ? "Мара суроо саны (10–20):" : "Вопросов до финиша (10–20):"}
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {GOAL_OPTIONS.map((goal) => {
                    const active = finishGoal === goal;
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => setFinishGoal(goal)}
                        className={`py-2.5 px-2 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition cursor-pointer ${
                          active
                            ? "bg-emerald-400 text-slate-950 border-emerald-200 shadow-md"
                            : "bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700"
                        }`}
                      >
                        {goal}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 4. КОМАНДАЛАРДЫН АТЫ */}
            <div
              className={`grid gap-2.5 ${
                teamCount === 4
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                  : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {activeTeams.map((team, idx) => (
                <div
                  key={team.id}
                  className="rounded-2xl bg-slate-950/75 border border-slate-700 px-3.5 py-2.5"
                >
                  <label className={`block text-xs font-extrabold mb-1 ${team.accentText}`}>
                    🏎️ {lang === "ky" ? `${idx + 1}-команданын аты` : `Название ${idx + 1}-й команды`}
                  </label>
                  <input
                    type="text"
                    value={teamNames[idx] ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTeamNames((prev) => prev.map((n, i) => (i === idx ? val : n)));
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-bold outline-none focus:border-amber-400"
                  />
                </div>
              ))}
            </div>

            {/* БАШТОО БАСКЫЧЫ */}
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={startRace}
                className="w-full sm:w-auto px-10 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-green-500 hover:from-emerald-300 hover:to-green-400 text-slate-950 font-extrabold text-base sm:text-lg shadow-xl cursor-pointer transition active:scale-95"
              >
                🚀{" "}
                {lang === "ky"
                  ? `Баштоо (${getGradeLabel(selectedGrade)} • ${finishGoal} суроо)`
                  : `Начать (${getGradeLabel(selectedGrade)} • ${finishGoal} вопр.)`}
              </button>
            </div>
          </div>
        </section>
      ) : (
        /* 2-ЭКРАН: ЖАРЫШ */
        <section className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-2.5 flex-1 flex flex-col justify-between gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setStage("setup")}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-bold cursor-pointer transition"
            >
              🎓 {lang === "ky" ? "Орнотууга кайтуу" : "К настройкам"}
            </button>

            <div className="px-3.5 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 font-extrabold text-amber-300">
              {getGradeLabel(selectedGrade)} • {teamCount}{" "}
              {lang === "ky" ? "команда" : "команды"} •{" "}
              {lang === "ky" ? `Мара: ${finishGoal}` : `Финиш: ${finishGoal}`}
            </div>
          </div>

          {/* АСФАЛЬТ ТРАССА */}
          <div className="rounded-2xl bg-slate-900 border-2 border-slate-700 overflow-hidden shadow-xl shrink-0">
            {activeTeams.map((team, idx) => {
              const sc = scores[idx] ?? 0;
              const pct = Math.round((sc / finishGoal) * 100);
              const anim = teamAnim[idx] ?? "idle";
              const displayName =
                teamNames[idx]?.trim() || (lang === "ky" ? team.nameKy : team.nameRu);

              return (
                <div
                  key={team.id}
                  className={`bg-[#1b2438] px-3 sm:px-4 ${
                    teamCount >= 3 ? "py-1.5" : "py-2"
                  } ${
                    idx < activeTeams.length - 1
                      ? "border-b border-dashed border-slate-500/80"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold mb-1">
                    <span className={`${team.accentText} flex items-center gap-1.5`}>
                      <span>{displayName}</span>
                      <span className={`px-1.5 py-0.5 rounded ${team.badgeBg}`}>
                        {sc}/{finishGoal}
                      </span>
                      {anim === "boost" && (
                        <span className="text-emerald-400 animate-pulse">⚡ +1</span>
                      )}
                    </span>
                    <span className={team.accentText}>{pct}%</span>
                  </div>

                  <div
                    className={`relative ${
                      teamCount >= 3 ? "h-9" : "h-11"
                    } rounded-xl bg-[#090d16] border border-slate-700 flex items-center px-2 overflow-hidden`}
                  >
                    <div className="asphalt-lines absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 opacity-55" />
                    <div className="absolute right-3 inset-y-0 w-3 bg-[repeating-linear-gradient(45deg,#fff_0,#fff_6px,#000_6px,#000_12px)] rounded-xs" />

                    <div
                      className="relative z-10 transition-all duration-300 ease-out flex items-center"
                      style={{ left: `calc(${Math.min(82, pct * 0.82)}%)` }}
                    >
                      <div
                        className={
                          anim === "boost"
                            ? "car-body-anim flex items-center"
                            : "flex items-center"
                        }
                      >
                        {anim === "boost" && (
                          <span className="text-xs mr-0.5 select-none">🔥</span>
                        )}
                        <RaceCarSvg color={team.carColor} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ЖЕҢҮҮЧҮ */}
          {winnerName && (
            <div className="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 border-2 border-emerald-300 p-3 text-center shadow-xl shrink-0">
              <div className="text-lg sm:text-xl font-extrabold text-white">
                🏆🏁{" "}
                {lang === "ky"
                  ? `Жеңүүчү: ${winnerName}!`
                  : `Победитель: ${winnerName}!`}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={startRace}
                  className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer transition"
                >
                  🔄 {lang === "ky" ? "Кайра жарышуу" : "Реванш"}
                </button>
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="px-4 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition"
                >
                  ← {lang === "ky" ? "Артка" : "Назад"}
                </button>
              </div>
            </div>
          )}

          {/* КОМАНДАЛАРДЫН МИСАЛ ТАКТАЛАРЫ */}
          <div className={`grid ${boardGridClass} gap-2.5 shrink-0`}>
            {activeTeams.map((team, idx) => {
              const prob = problems[idx] || problems[0];
              const anim = teamAnim[idx] ?? "idle";
              const displayName =
                teamNames[idx]?.trim() || (lang === "ky" ? team.nameKy : team.nameRu);

              return (
                <div
                  key={team.id}
                  className={`rounded-2xl p-3 border-2 transition flex flex-col justify-between ${
                    anim === "boost"
                      ? "bg-emerald-950/60 border-emerald-400"
                      : anim === "miss"
                      ? "bg-rose-950/60 border-rose-500"
                      : `bg-slate-900 ${team.borderClass}`
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className={`font-extrabold text-xs sm:text-sm truncate ${team.accentText}`}>
                      🏎️ {displayName}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${team.badgeBg}`}>
                      {lang === "ky" ? prob.topicKy : prob.topicRu}
                    </span>
                  </div>

                  <div
                    className={`my-1.5 py-2.5 px-2 rounded-xl bg-slate-950 border border-slate-800 text-center font-extrabold text-white tracking-wide ${
                      teamCount === 2 ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
                    }`}
                  >
                    {prob.question}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {prob.options.map((opt, oIdx) => (
                      <button
                        key={`t${idx}-${prob.id}-${opt}-${oIdx}`}
                        type="button"
                        disabled={Boolean(winnerName)}
                        onClick={() => handleAnswer(idx, opt)}
                        className={`py-2.5 rounded-xl font-extrabold text-sm sm:text-base shadow cursor-pointer active:scale-95 disabled:opacity-40 transition ${team.btnClass}`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
