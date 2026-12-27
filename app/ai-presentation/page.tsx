"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type Lang = "ky" | "ru";
type StudioMode = "presentation" | "lesson_plan" | "test";
type GalleryFilter = "all" | "recent" | "mine" | "favorites";

interface SlideItem {
  number: number;
  title: string;
  subtitle?: string;
  points: string[];
  speakerNote: string;
  imageQuery?: string;
  imageUrl?: string;
}

interface PresentationData {
  grade: string;
  subject: string;
  topic: string;
  slides: SlideItem[];
}

interface LessonStage {
  stage: string;
  minutes: number;
  teacherAction: string;
  studentAction: string;
}

interface LessonPlanData {
  grade: string;
  subject: string;
  topic: string;
  objectives: string[];
  materials: string[];
  stages: LessonStage[];
  homework: string;
}

interface TestQuestion {
  number: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface TestData {
  grade: string;
  subject: string;
  topic: string;
  questions: TestQuestion[];
}

interface DeckCard {
  id: string;
  title: string;
  subtitle: string;
  grade: string;
  subject: string;
  mode: StudioMode;
  updatedLabelKy: string;
  updatedLabelRu: string;
  favorite: boolean;
  mine: boolean;
  accentBg: string;
  presentation?: PresentationData;
  lessonPlan?: LessonPlanData;
  testData?: TestData;
}

const COMPANY_NAME = 'ООО "Ордо Прогресс"';
const MONTHLY_CREDITS = 20;

const COPY = {
  ky: {
    home: "← Башкы бетке кайтуу",
    studioTitle: "AI Мугалим Студиясы",
    creditsLabel: "Кредит",
    creditsUnit: "презентация / ай",
    all: "Баары",
    recent: "Акыркы көрүлгөндөр",
    recentShort: "Акыркы",
    mine: "Менин материалдарым",
    mineShort: "Мен түзгөн",
    favorites: "Тандалгандар",
    search: "Издөө...",
    createPresentation: "+ Презентация түзүү",
    createLessonPlan: "+ Сабактык иштелме түзүү",
    createTest: "+ Тест түзүү",
    grid: "Торчо",
    list: "Тизме",
    slide: "Слайд",
    lessonPlan: "Сабактык иштелме",
    test: "Тест",
    open: "Ачуу",
    close: "Жабуу",
    createBtn: "Түзүү",
    generating: "Түзүлүүдө...",
    loadingTitle: "AI материал түзүп жатат...",
    step1: "Тема жана класс талданууда...",
    step2: "Слайддар жана тезистер жазылууда...",
    step3: "Визуалдык блоктор даярдалууда...",
    stepDone: "Даяр болду!",
    topicPlaceholder: "Сабактын темасын жазыңыз (мис: Күч жана кыймыл)...",
    gradePlaceholder: "9-класс",
    subjectPlaceholder: "Предмет",
    countLabel: "Көлөмү",
    slidesUnit: "слайд",
    questionsUnit: "суроо",
    objectives: "Сабактын максаттары",
    materials: "Керектүү каражаттар",
    stages: "Сабактын жүрүшү",
    teacher: "Мугалим: ",
    student: "Окуучу: ",
    homework: "Үй тапшырмасы: ",
    speakerNote: "Мугалимге эскертме: ",
    showAnswers: "Жоопторду көрсөтүү",
    hideAnswers: "Жоопторду жашыруу",
    exportPng: "PNG жүктөө",
    exportPptx: "PowerPoint (.pptx)",
    exportPdf: "PDF / Басып чыгаруу",
    saving: "Сакталууда...",
    opened: "ачылды.",
    createdNotice: "түзүлдү жана галереяга кошулду.",
    limitExhaustedTitle: "Лимитиңиз түгөндү",
    limitExhaustedDesc: "Тариф жаңыланганда лимит берилет.",
    noChargeOnError: "Ката болгондуктан кредит алынган жок.",
    fallbackNotice:
      "Эскертүү: AI сервери убактылуу жооп берген жок — кредит алынган жок, резервдик мазмун көрсөтүлдү.",
    visualFallback: "Темалык визуалдык блок",
    billingNote: `Төлөм эсеби: ${COMPANY_NAME} • Айына ${MONTHLY_CREDITS} презентация`,
  },
  ru: {
    home: "← На главную",
    studioTitle: "AI Студия Учителя",
    creditsLabel: "Кредиты",
    creditsUnit: "презентаций / мес",
    all: "Все",
    recent: "Недавние",
    recentShort: "Недавние",
    mine: "Мои материалы",
    mineShort: "Созданные вами",
    favorites: "Избранное",
    search: "Поиск...",
    createPresentation: "+ Создать презентацию",
    createLessonPlan: "+ Создать план урока",
    createTest: "+ Создать тест",
    grid: "Сетка",
    list: "Список",
    slide: "Слайд",
    lessonPlan: "План урока",
    test: "Тест",
    open: "Открыть",
    close: "Закрыть",
    createBtn: "Создать",
    generating: "Создание...",
    loadingTitle: "ИИ создаёт материал...",
    step1: "Анализируем тему и класс...",
    step2: "Формируем слайды и тезисы...",
    step3: "Готовим визуальные блоки...",
    stepDone: "Готово!",
    topicPlaceholder: "Введите тему урока (напр.: Сила и движение)...",
    gradePlaceholder: "9-класс",
    subjectPlaceholder: "Предмет",
    countLabel: "Объём",
    slidesUnit: "слайдов",
    questionsUnit: "вопросов",
    objectives: "Цели урока",
    materials: "Оборудование",
    stages: "Ход урока",
    teacher: "Учитель: ",
    student: "Ученик: ",
    homework: "Домашнее задание: ",
    speakerNote: "Заметка учителю: ",
    showAnswers: "Показать ответы",
    hideAnswers: "Скрыть ответы",
    exportPng: "Скачать PNG",
    exportPptx: "PowerPoint (.pptx)",
    exportPdf: "PDF / Печать",
    saving: "Сохранение...",
    opened: "открыт.",
    createdNotice: "создан и добавлен в галерею.",
    limitExhaustedTitle: "Лимит исчерпан",
    limitExhaustedDesc: "Лимит начислится при обновлении тарифа.",
    noChargeOnError: "Из-за ошибки кредит не списан.",
    fallbackNotice:
      "Примечание: сервер ИИ временно не ответил — кредит не списан, показан резервный контент.",
    visualFallback: "Тематический визуальный блок",
    billingNote: `Счёт оплаты: ${COMPANY_NAME} • ${MONTHLY_CREDITS} презентаций в месяц`,
  },
} as const;

function buildFallbackPresentation(
  grade: string,
  subject: string,
  topic: string,
  count: number,
  lang: Lang
): PresentationData {
  const slides: SlideItem[] = Array.from({ length: count }, (_, idx) => {
    const n = idx + 1;
    return {
      number: n,
      title:
        n === 1
          ? topic
          : lang === "ky"
          ? `${n}-бөлүк: ${topic}`
          : `Раздел ${n}: ${topic}`,
      subtitle: `${grade} • ${subject}`,
      points:
        lang === "ky"
          ? [
              `«${topic}» темасынын негизги түшүнүгү`,
              "Турмуштагы мисалдар менен салыштыруу",
              "Жыйынтык жана текшерүү суроосу",
            ]
          : [
              `Ключевое понятие темы «${topic}»`,
              "Сравнение с примерами из практики",
              "Итог и контрольный вопрос",
            ],
      speakerNote:
        lang === "ky"
          ? "Окуучулар менен бирге талкуулаңыз."
          : "Обсудите пример вместе с классом.",
    };
  });
  return { grade, subject, topic, slides };
}

function buildFallbackLessonPlan(
  grade: string,
  subject: string,
  topic: string,
  lang: Lang
): LessonPlanData {
  return {
    grade,
    subject,
    topic,
    objectives:
      lang === "ky"
        ? [
            `«${topic}» темасынын маңызын түшүнүү`,
            "Практикалык көнүгүүлөрдү аткаруу",
          ]
        : [
            `Понять суть темы «${topic}»`,
            "Выполнить практические задания",
          ],
    materials:
      lang === "ky"
        ? ["Окуу китеби", "Доска жана бор", "Презентация"]
        : ["Учебник", "Доска и мел", "Презентация"],
    stages: [
      {
        stage: lang === "ky" ? "Уюштуруу" : "Организация",
        minutes: 5,
        teacherAction:
          lang === "ky" ? "Максатты жарыялайт." : "Объявляет цели.",
        studentAction:
          lang === "ky" ? "Даярданат." : "Готовятся к уроку.",
      },
      {
        stage: lang === "ky" ? "Жаңы тема" : "Новая тема",
        minutes: 25,
        teacherAction:
          lang === "ky"
            ? `«${topic}» темасын түшүндүрөт.`
            : `Объясняет тему «${topic}».`,
        studentAction: lang === "ky" ? "Жазат." : "Записывают.",
      },
      {
        stage: lang === "ky" ? "Бышыктоо" : "Закрепление",
        minutes: 15,
        teacherAction: lang === "ky" ? "Текшерет." : "Проверяет.",
        studentAction: lang === "ky" ? "Аткарат." : "Выполняют.",
      },
    ],
    homework:
      lang === "ky"
        ? `«${topic}» темасын кайталоо.`
        : `Повторить тему «${topic}».`,
  };
}

function buildFallbackTest(
  grade: string,
  subject: string,
  topic: string,
  count: number,
  lang: Lang
): TestData {
  const questions: TestQuestion[] = Array.from({ length: count }, (_, i) => ({
    number: i + 1,
    question:
      lang === "ky"
        ? `«${topic}» боюнча ${i + 1}-суроо`
        : `Вопрос ${i + 1} по теме «${topic}»`,
    options:
      lang === "ky"
        ? ["А варианты", "Б варианты", "В варианты", "Г варианты"]
        : ["Вариант А", "Вариант Б", "Вариант В", "Вариант Г"],
    correctIndex: 0,
    explanation:
      lang === "ky" ? "Биринчи вариант туура." : "Первый вариант верен.",
  }));
  return { grade, subject, topic, questions };
}

const INITIAL_DECKS: DeckCard[] = [
  {
    id: "d1",
    title: "Күч жана кыймыл",
    subtitle: "9-класс • Физика жана астрономия",
    grade: "9-класс",
    subject: "Физика жана астрономия",
    mode: "presentation",
    updatedLabelKy: "Жакында көрүлдү",
    updatedLabelRu: "Недавно просмотрено",
    favorite: true,
    mine: true,
    accentBg: "from-[#1e293b] via-[#0f172a] to-[#020617]",
    presentation: buildFallbackPresentation(
      "9-класс",
      "Физика жана астрономия",
      "Күч жана кыймыл",
      4,
      "ky"
    ),
  },
  {
    id: "d2",
    title: "Эко-көндүмдөр: Таза чөйрө",
    subtitle: "7-класс • Биология",
    grade: "7-класс",
    subject: "Биология",
    mode: "lesson_plan",
    updatedLabelKy: "1 күн мурун",
    updatedLabelRu: "1 день назад",
    favorite: false,
    mine: true,
    accentBg: "from-[#134e4a] via-[#0f766e] to-[#115e59]",
    lessonPlan: buildFallbackLessonPlan(
      "7-класс",
      "Биология",
      "Эко-көндүмдөр: Таза чөйрө",
      "ky"
    ),
  },
  {
    id: "d3",
    title: "Арифметика жана сандар",
    subtitle: "6-класс • Математика",
    grade: "6-класс",
    subject: "Математика",
    mode: "presentation",
    updatedLabelKy: "3 күн мурун",
    updatedLabelRu: "3 дня назад",
    favorite: false,
    mine: false,
    accentBg: "from-[#1d4ed8] via-[#1e40af] to-[#172554]",
    presentation: buildFallbackPresentation(
      "6-класс",
      "Математика",
      "Арифметика жана сандар",
      4,
      "ky"
    ),
  },
];

function GammaStudioContent() {
  const searchParams = useSearchParams();
  const viewerRef = useRef<HTMLDivElement>(null);

  const [lang, setLang] = useState<Lang>("ky");
  const t = COPY[lang];

  const [creditsRemaining, setCreditsRemaining] = useState<number>(MONTHLY_CREDITS);
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [decks, setDecks] = useState<DeckCard[]>(INITIAL_DECKS);
  const [activeDeck, setActiveDeck] = useState<DeckCard | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showAnswers, setShowAnswers] = useState(true);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newGrade, setNewGrade] = useState("9-класс");
  const [newSubject, setNewSubject] = useState("Физика жана астрономия");
  const [newMode, setNewMode] = useState<StudioMode>("presentation");
  const [count, setCount] = useState(6);

  // 0 -> 100% жүктөө индикатору
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadingStep, setLoadingStep] = useState("");

  const [exporting, setExporting] = useState<"png" | "pptx" | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const g = searchParams?.get("grade");
    const s = searchParams?.get("subject");
    if (g) setNewGrade(g.includes("класс") ? g : `${g}-класс`);
    if (s) setNewSubject(s.replace(/[_-]+/g, " ").trim());
  }, [searchParams]);

  function openCreateModal(mode: StudioMode) {
    if (creditsRemaining <= 0) {
      setNotice(`${t.limitExhaustedTitle} — ${t.limitExhaustedDesc}`);
      return;
    }
    setNewMode(mode);
    setCreateOpen(true);
  }

  const filteredDecks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return decks.filter((d) => {
      if (filter === "favorites" && !d.favorite) return false;
      if (filter === "mine" && !d.mine) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q) ||
        d.grade.toLowerCase().includes(q)
      );
    });
  }, [decks, filter, search]);

  async function handleCreateDeck(e: React.FormEvent) {
    e.preventDefault();
    const topic = newTitle.trim();
    if (!topic || generating) return;

    if (creditsRemaining <= 0) {
      setCreateOpen(false);
      setNotice(`${t.limitExhaustedTitle} — ${t.limitExhaustedDesc}`);
      return;
    }

    setGenerating(true);
    setProgress(4);
    setLoadingStep(t.step1);
    setNotice(null);
    setIsFallback(false);

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev < 94 ? prev + Math.floor(Math.random() * 7) + 3 : prev;
        if (next >= 30 && next < 68) setLoadingStep(t.step2);
        else if (next >= 68) setLoadingStep(t.step3);
        return Math.min(next, 94);
      });
    }, 240);

    let presentation: PresentationData | undefined;
    let lessonPlan: LessonPlanData | undefined;
    let testData: TestData | undefined;
    let usedFallback = false;
    let serverCredits: number | null = null;

    try {
      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), 25000);
      const res = await fetch("/api/ai-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          mode: newMode,
          grade: newGrade,
          subject: newSubject,
          topic,
          count,
          lang,
        }),
      });
      clearTimeout(abortTimer);

      const json = await res.json().catch(() => ({}));

      if (res.status === 402 || json?.code === "NO_CREDITS") {
        clearInterval(timer);
        setCreditsRemaining(0);
        setGenerating(false);
        setCreateOpen(false);
        setProgress(0);
        setNotice(`${t.limitExhaustedTitle} — ${t.limitExhaustedDesc}`);
        return;
      }

      if (typeof json?.creditsRemaining === "number") {
        serverCredits = json.creditsRemaining;
      }

      if (res.ok && json?.data && !json?.fallback) {
        if (newMode === "presentation") presentation = json.data as PresentationData;
        else if (newMode === "lesson_plan") lessonPlan = json.data as LessonPlanData;
        else testData = json.data as TestData;
      } else {
        usedFallback = true;
      }
    } catch {
      usedFallback = true;
    }

    if (usedFallback) {
      if (newMode === "presentation") {
        presentation = buildFallbackPresentation(newGrade, newSubject, topic, count, lang);
      } else if (newMode === "lesson_plan") {
        lessonPlan = buildFallbackLessonPlan(newGrade, newSubject, topic, lang);
      } else {
        testData = buildFallbackTest(newGrade, newSubject, topic, count, lang);
      }
    }

    clearInterval(timer);
    setProgress(100);
    setLoadingStep(t.stepDone);
    setIsFallback(usedFallback);

    // Кредит AI ийгиликтүү жооп бергенде гана кемийт
    if (!usedFallback) {
      setCreditsRemaining((prev) =>
        serverCredits !== null ? Math.max(0, serverCredits) : Math.max(0, prev - 1)
      );
    }

    const created: DeckCard = {
      id: `d-${Date.now()}`,
      title: topic,
      subtitle: `${newGrade} • ${newSubject}`,
      grade: newGrade,
      subject: newSubject,
      mode: newMode,
      updatedLabelKy: "Азыр түзүлдү",
      updatedLabelRu: "Только что",
      favorite: true,
      mine: true,
      accentBg:
        newMode === "lesson_plan"
          ? "from-[#134e4a] via-[#0f766e] to-[#115e59]"
          : newMode === "test"
          ? "from-[#312e81] via-[#3730a3] to-[#1e1b4b]"
          : "from-[#0f172a] via-[#1e3a8a] to-[#0f172a]",
      presentation,
      lessonPlan,
      testData,
    };

    setTimeout(() => {
      setDecks((prev) => [created, ...prev]);
      setActiveDeck(created);
      setActiveSlideIdx(0);
      setNewTitle("");
      setCreateOpen(false);
      setGenerating(false);
      setProgress(0);
      setNotice(
        usedFallback
          ? `«${topic}» ${t.opened} ${t.noChargeOnError}`
          : `«${topic}» ${t.createdNotice}`
      );
    }, 350);
  }

  async function handleSavePng() {
    if (!viewerRef.current || !activeDeck) return;
    setExporting("png");
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(viewerRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
      });
      const link = document.createElement("a");
      link.download = `${activeDeck.title.replace(/[^\p{L}\p{N}_-]+/gu, "_")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setExporting(null);
    }
  }

  async function handleSavePptx() {
    if (!activeDeck?.presentation) return;
    setExporting("pptx");
    try {
      const PptxGenJS = (await import("pptxgenjs")).default;
      const pptx = new PptxGenJS();
      pptx.layout = "LAYOUT_WIDE";
      activeDeck.presentation.slides.forEach((sl) => {
        const slide = pptx.addSlide();
        slide.background = { color: "0F172A" };
        slide.addText(sl.title, {
          x: 0.6,
          y: 0.7,
          w: 12.1,
          h: 1,
          fontSize: 30,
          bold: true,
          color: "FFFFFF",
        });
        slide.addText(
          sl.points.map((pt) => ({
            text: pt,
            options: {
              bullet: true,
              breakLine: true,
              fontSize: 20,
              color: "E2E8F0",
            },
          })),
          { x: 0.6, y: 2.0, w: 12.1, h: 4.2 }
        );
      });
      await pptx.writeFile({
        fileName: `${activeDeck.title.replace(/[^\p{L}\p{N}_-]+/gu, "_")}.pptx`,
      });
    } finally {
      setExporting(null);
    }
  }

  const currentSlide =
    activeDeck?.presentation?.slides?.[activeSlideIdx] ||
    activeDeck?.presentation?.slides?.[0];

  const slideImageKey = activeDeck ? `${activeDeck.id}-${activeSlideIdx}` : "";
  const showImage =
    Boolean(currentSlide?.imageUrl) && !brokenImages[slideImageKey];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex relative">
      {/* 0 -> 100% санаган загрузка оверлейи */}
      {generating && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/85 p-6 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-white/10 p-8 text-center text-white shadow-2xl">
            <div className="mx-auto mb-5 h-20 w-20 rounded-full border-4 border-white/20 border-t-amber-400 animate-spin" />
            <div className="mb-2 text-5xl font-black tracking-tight text-amber-300">
              {progress}%
            </div>
            <h2 className="mb-1 text-lg font-bold">{t.loadingTitle}</h2>
            <p className="mb-6 text-sm text-slate-300">{loadingStep}</p>
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-400 to-amber-300 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <aside className="print:hidden hidden md:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-3">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-black text-white">
            B
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-slate-900">
              Bilim Bulagy Studio
            </div>
            <div className="text-[10px] font-bold text-indigo-600">
              {t.creditsLabel}: {creditsRemaining} / {MONTHLY_CREDITS}
            </div>
          </div>
        </div>

        <nav className="mt-4 space-y-1 text-xs font-semibold">
          {(
            [
              { id: "all", label: t.all, count: decks.length },
              { id: "recent", label: t.recent },
              { id: "mine", label: t.mine },
              { id: "favorites", label: t.favorites },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveDeck(null);
                setFilter(item.id);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 cursor-pointer ${
                filter === item.id && !activeDeck
                  ? "bg-slate-100 text-slate-900 font-bold"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>{item.label}</span>
              {"count" in item && (
                <span className="text-[11px] text-slate-400">{item.count}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 space-y-1.5">
          <div className="font-bold text-slate-800">{COMPANY_NAME}</div>
          <div className="text-[10px] text-slate-500">
            {MONTHLY_CREDITS} {t.creditsUnit}
          </div>
          <Link
            href="/"
            className="inline-block pt-1 font-bold text-indigo-600 hover:underline"
          >
            {t.home}
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="print:hidden sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-extrabold text-slate-900">
              {t.studioTitle}
            </h1>
            <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
              {creditsRemaining}/{MONTHLY_CREDITS}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.search}
              className="w-36 sm:w-52 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
            <button
              type="button"
              onClick={() => openCreateModal("presentation")}
              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 cursor-pointer"
            >
              {t.createPresentation}
            </button>
            <button
              type="button"
              onClick={() => openCreateModal("lesson_plan")}
              className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
            >
              {t.createLessonPlan}
            </button>
            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang("ky")}
                className={`rounded-lg px-2 py-1 cursor-pointer ${
                  lang === "ky"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                КЫР
              </button>
              <button
                type="button"
                onClick={() => setLang("ru")}
                className={`rounded-lg px-2 py-1 cursor-pointer ${
                  lang === "ru"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                РУС
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 space-y-5">
          {creditsRemaining <= 0 && (
            <div className="print:hidden rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
              <div className="text-sm font-extrabold">{t.limitExhaustedTitle}</div>
              <div className="mt-0.5 text-xs font-medium">
                {t.limitExhaustedDesc}
              </div>
              <div className="mt-1.5 text-[11px] text-amber-800">
                {t.billingNote}
              </div>
            </div>
          )}

          {notice && (
            <div className="print:hidden rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-900">
              {notice}
            </div>
          )}

          {isFallback && activeDeck && (
            <div className="print:hidden rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
              {t.fallbackNotice}
            </div>
          )}

          {activeDeck ? (
            <div className="space-y-4">
              <div className="print:hidden flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDeck(null)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  ← {t.all}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={() => void handleSavePng()}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    {exporting === "png" ? t.saving : t.exportPng}
                  </button>
                  {activeDeck.mode === "presentation" && (
                    <button
                      type="button"
                      disabled={exporting !== null}
                      onClick={() => void handleSavePptx()}
                      className="rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-700 cursor-pointer"
                    >
                      {exporting === "pptx" ? t.saving : t.exportPptx}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {t.exportPdf}
                  </button>
                </div>
              </div>

              <div
                ref={viewerRef}
                className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5"
              >
                {activeDeck.mode === "presentation" &&
                activeDeck.presentation &&
                currentSlide ? (
                  <>
                    <div
                      className={`rounded-2xl bg-gradient-to-br ${activeDeck.accentBg} p-7 sm:p-10 text-white min-h-[360px] flex flex-col justify-between`}
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        <div className="lg:col-span-7">
                          <div className="flex items-center justify-between text-xs opacity-85 mb-3">
                            <span>{activeDeck.subtitle}</span>
                            <span className="font-mono">
                              #{activeSlideIdx + 1} /{" "}
                              {activeDeck.presentation.slides.length}
                            </span>
                          </div>
                          <h2 className="text-3xl sm:text-4xl font-black">
                            {currentSlide.title}
                          </h2>
                          <ul className="mt-4 space-y-2 text-sm sm:text-base">
                            {currentSlide.points.map((pt, idx) => (
                              <li
                                key={idx}
                                className="rounded-xl bg-white/10 px-4 py-2.5"
                              >
                                • {pt}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="lg:col-span-5">
                          {showImage ? (
                            <img
                              src={currentSlide.imageUrl}
                              alt={currentSlide.title}
                              onError={() =>
                                setBrokenImages((prev) => ({
                                  ...prev,
                                  [slideImageKey]: true,
                                }))
                              }
                              className="h-56 w-full rounded-2xl object-cover border border-white/20 shadow-lg"
                            />
                          ) : (
                            <div className="flex h-56 w-full flex-col items-center justify-center rounded-2xl border border-white/20 bg-white/10 p-5 text-center">
                              <div className="text-xs uppercase tracking-wider text-white/70">
                                {t.visualFallback}
                              </div>
                              <div className="mt-2 text-lg font-extrabold text-white">
                                {currentSlide.title}
                              </div>
                              <div className="mt-1 text-xs text-white/75">
                                {activeDeck.subject}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {currentSlide.speakerNote && (
                        <div className="mt-6 rounded-xl bg-black/25 px-4 py-3 text-xs">
                          <strong>{t.speakerNote}</strong>
                          {currentSlide.speakerNote}
                        </div>
                      )}
                    </div>

                    <div className="print:hidden flex flex-wrap gap-2">
                      {activeDeck.presentation.slides.map((sl, idx) => (
                        <button
                          key={sl.number}
                          type="button"
                          onClick={() => setActiveSlideIdx(idx)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                            idx === activeSlideIdx
                              ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                              : "border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          #{sl.number} {sl.title}
                        </button>
                      ))}
                    </div>
                  </>
                ) : activeDeck.mode === "lesson_plan" && activeDeck.lessonPlan ? (
                  <div className="space-y-5">
                    <div className="border-b border-slate-200 pb-4">
                      <div className="text-xs font-bold text-indigo-600">
                        {activeDeck.lessonPlan.grade} •{" "}
                        {activeDeck.lessonPlan.subject}
                      </div>
                      <h2 className="text-2xl font-black text-slate-900">
                        {activeDeck.lessonPlan.topic}
                      </h2>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <h3 className="text-sm font-extrabold mb-2">
                          {t.objectives}
                        </h3>
                        <ul className="list-disc pl-5 text-sm space-y-1">
                          {activeDeck.lessonPlan.objectives.map((o, i) => (
                            <li key={i}>{o}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <h3 className="text-sm font-extrabold mb-2">
                          {t.materials}
                        </h3>
                        <ul className="list-disc pl-5 text-sm space-y-1">
                          {activeDeck.lessonPlan.materials.map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-extrabold">{t.stages}</h3>
                      {activeDeck.lessonPlan.stages.map((st, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-slate-200 p-4"
                        >
                          <div className="flex justify-between font-bold text-sm">
                            <span>{st.stage}</span>
                            <span className="text-indigo-600">
                              {st.minutes} мин
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-slate-700">
                            <strong>{t.teacher}</strong>
                            {st.teacherAction}
                          </p>
                          <p className="mt-1 text-sm text-slate-700">
                            <strong>{t.student}</strong>
                            {st.studentAction}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                      <strong>{t.homework}</strong>
                      {activeDeck.lessonPlan.homework}
                    </div>
                  </div>
                ) : activeDeck.testData ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                      <h2 className="text-2xl font-black text-slate-900">
                        {activeDeck.testData.topic}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowAnswers((p) => !p)}
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        {showAnswers ? t.hideAnswers : t.showAnswers}
                      </button>
                    </div>
                    {activeDeck.testData.questions.map((q) => (
                      <div
                        key={q.number}
                        className="rounded-2xl border border-slate-200 p-4 space-y-2"
                      >
                        <div className="font-bold text-sm">
                          {q.number}. {q.question}
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {q.options.map((opt, idx) => (
                            <div
                              key={idx}
                              className={`rounded-xl border px-3 py-2 text-xs ${
                                showAnswers && idx === q.correctIndex
                                  ? "border-emerald-400 bg-emerald-50 font-bold text-emerald-900"
                                  : "border-slate-200 bg-slate-50"
                              }`}
                            >
                              {opt}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: "all", label: t.all },
                      { id: "recent", label: t.recentShort },
                      { id: "mine", label: t.mineShort },
                      { id: "favorites", label: t.favorites },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        filter === tab.id
                          ? "bg-slate-900 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                      viewMode === "grid"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    {t.grid}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                      viewMode === "list"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    {t.list}
                  </button>
                </div>
              </div>

              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {filteredDecks.map((deck) => (
                    <div
                      key={deck.id}
                      onClick={() => {
                        setActiveDeck(deck);
                        setActiveSlideIdx(0);
                        setNotice(`«${deck.title}» ${t.opened}`);
                      }}
                      className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div
                        className={`flex h-36 flex-col justify-between bg-gradient-to-br ${deck.accentBg} p-4 text-white`}
                      >
                        <span className="w-fit rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                          {deck.mode === "presentation"
                            ? t.slide
                            : deck.mode === "lesson_plan"
                            ? t.lessonPlan
                            : t.test}
                        </span>
                        <div className="line-clamp-2 text-sm font-extrabold leading-snug">
                          {deck.title}
                        </div>
                      </div>
                      <div className="p-3.5">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {deck.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="truncate">{deck.subtitle}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDecks((prev) =>
                                prev.map((item) =>
                                  item.id === deck.id
                                    ? { ...item, favorite: !item.favorite }
                                    : item
                                )
                              );
                            }}
                            className="text-amber-500 cursor-pointer"
                          >
                            {deck.favorite ? "★" : "☆"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                  {filteredDecks.map((deck) => (
                    <div
                      key={deck.id}
                      onClick={() => {
                        setActiveDeck(deck);
                        setActiveSlideIdx(0);
                        setNotice(`«${deck.title}» ${t.opened}`);
                      }}
                      className="flex cursor-pointer items-center justify-between px-4 py-3 hover:bg-slate-50"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">
                          {deck.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {deck.subtitle}
                        </div>
                      </div>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                        {t.open}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {createOpen && (
        <div
          onClick={() => !generating && setCreateOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleCreateDeck}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {newMode === "presentation"
                  ? t.createPresentation
                  : newMode === "lesson_plan"
                  ? t.createLessonPlan
                  : t.createTest}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              {(
                [
                  { id: "presentation", label: t.slide },
                  { id: "lesson_plan", label: t.lessonPlan },
                  { id: "test", label: t.test },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setNewMode(m.id)}
                  className={`rounded-lg py-1.5 cursor-pointer ${
                    newMode === m.id
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                placeholder={t.gradePlaceholder}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder={t.subjectPlaceholder}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
            </div>

            {newMode !== "lesson_plan" && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t.countLabel}
                </label>
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold bg-white"
                >
                  {[5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n}{" "}
                      {newMode === "presentation"
                        ? t.slidesUnit
                        : t.questionsUnit}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t.topicPlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
              >
                {t.close}
              </button>
              <button
                type="submit"
                disabled={generating}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 cursor-pointer"
              >
                {generating ? t.generating : t.createBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AiPresentationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
          Жүктөлүүдө...
        </div>
      }
    >
      <GammaStudioContent />
    </Suspense>
  );
}
