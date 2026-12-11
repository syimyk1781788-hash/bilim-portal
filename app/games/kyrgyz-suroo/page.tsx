"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../../language-context";

type QuestionItem = {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  isCustom?: boolean;
};

type AnswerLog = {
  questionId: string;
  questionText: string;
  studentName: string;
  chosenOption: string;
  isCorrect: boolean;
  points: number;
};

const STORAGE_CUSTOM_QUESTIONS = "bilim_custom_kyrgyz_questions_v1";
const STORAGE_ANSWER_LOGS = "bilim_kyrgyz_game_logs_v1";

const DEFAULT_QUESTIONS: QuestionItem[] = [
  {
    id: "q1",
    category: "Адабият",
    question: "«Манас» эпосунун башкы каарманы ким?",
    options: ["Манас", "Семетей", "Курманбек"],
    correctIndex: 0,
  },
  {
    id: "q2",
    category: "Кыргыз тили",
    question: "Кыргыз тилинде канча үндүү тыбыш бар?",
    options: ["12 үндүү", "14 үндүү", "10 үндүү"],
    correctIndex: 1,
  },
  {
    id: "q3",
    category: "География",
    question: "Кыргызстандын түштүгүндөгү ыйык тоо кайсы?",
    options: ["Сулайман-Тоо", "Хан-Теңири", "Ала-Тоо"],
    correctIndex: 0,
  },
  {
    id: "q4",
    category: "Тарых",
    question: "Кыргыз Республикасынын Мамлекеттик туусу качан кабыл алынган?",
    options: ["1992-жылдын 3-мартында", "1991-жылдын 31-августунда", "1993-жылдын 5-майында"],
    correctIndex: 0,
  },
  {
    id: "q5",
    category: "Макал-лакап",
    question: "«Билим — ... жол.» Көп чекиттин ордуна кайсы сөз келет?",
    options: ["келечекке", "тоолорго", "деңизге"],
    correctIndex: 0,
  },
];

const QUICK_STUDENTS = ["Азамат", "Айдана", "Нурэл", "Бегимай", "Умар", "Сезим"];

export default function KyrgyzSurooGamePage() {
  const router = useRouter();
  const { lang, toggleLang } = useLanguage();

  const [questions, setQuestions] = useState<QuestionItem[]>(DEFAULT_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Жооп берип жаткан баланын аты
  const [studentName, setStudentName] = useState("");
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [logs, setLogs] = useState<AnswerLog[]>([]);
  const [errorMsg, setErrorMsg] = useState("");

  // Өзү суроо түзүү формасы
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCategory, setNewCategory] = useState("Кыргыз тили");
  const [newQuestion, setNewQuestion] = useState("");
  const [opt1, setOpt1] = useState("");
  const [opt2, setOpt2] = useState("");
  const [opt3, setOpt3] = useState("");
  const [correctIdx, setCorrectIdx] = useState<number>(0);

  useEffect(() => {
    try {
      const savedQ = localStorage.getItem(STORAGE_CUSTOM_QUESTIONS);
      if (savedQ) {
        const parsed: QuestionItem[] = JSON.parse(savedQ);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions([...DEFAULT_QUESTIONS, ...parsed]);
        }
      }
      const savedLogs = localStorage.getItem(STORAGE_ANSWER_LOGS);
      if (savedLogs) {
        const parsedLogs: AnswerLog[] = JSON.parse(savedLogs);
        if (Array.isArray(parsedLogs)) {
          setLogs(parsedLogs);
        }
      }
    } catch {
      // storage окууда ката болсо эске алынбайт
    }
  }, []);

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const saveCustomQuestions = (allList: QuestionItem[]) => {
    const customOnly = allList.filter((item) => item.isCustom);
    try {
      localStorage.setItem(STORAGE_CUSTOM_QUESTIONS, JSON.stringify(customOnly));
    } catch {
      // ignore
    }
  };

  const saveLogs = (nextLogs: AnswerLog[]) => {
    setLogs(nextLogs);
    try {
      localStorage.setItem(STORAGE_ANSWER_LOGS, JSON.stringify(nextLogs));
    } catch {
      // ignore
    }
  };

  const currentQuestion = questions[currentIndex] || questions[0];

  const handleAnswer = (optIndex: number) => {
    if (selectedOption !== null) return;

    const cleanName = studentName.trim();
    if (!cleanName) {
      setErrorMsg(
        lang === "ky"
          ? "Алгач суроого жооп берип жаткан окуучунун атын жазыңыз же тандаңыз!"
          : "Сначала введите или выберите имя ученика, который отвечает!"
      );
      return;
    }

    setErrorMsg("");
    setSelectedOption(optIndex);

    const isCorrect = optIndex === currentQuestion.correctIndex;
    const entry: AnswerLog = {
      questionId: `${currentQuestion.id}-${Date.now()}`,
      questionText: currentQuestion.question,
      studentName: cleanName,
      chosenOption: currentQuestion.options[optIndex],
      isCorrect,
      points: isCorrect ? 10 : 0,
    };

    saveLogs([entry, ...logs]);
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setErrorMsg("");
    setCurrentIndex((prev) => (prev + 1) % questions.length);
  };

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const qText = newQuestion.trim();
    const a = opt1.trim();
    const b = opt2.trim();
    const c = opt3.trim();

    if (!qText || !a || !b || !c) {
      setErrorMsg(
        lang === "ky"
          ? "Суроону жана 3 жооп вариантын толук жазыңыз."
          : "Заполните вопрос и все 3 варианта ответа."
      );
      return;
    }

    const created: QuestionItem = {
      id: `custom-${Date.now()}`,
      category: newCategory.trim() || "Окуучунун суроосу",
      question: qText,
      options: [a, b, c],
      correctIndex: correctIdx,
      isCustom: true,
    };

    const updated = [...questions, created];
    setQuestions(updated);
    saveCustomQuestions(updated);
    setCurrentIndex(updated.length - 1);
    setSelectedOption(null);
    setErrorMsg("");

    setNewQuestion("");
    setOpt1("");
    setOpt2("");
    setOpt3("");
    setCorrectIdx(0);
    setShowCreateForm(false);
  };

  const clearLogs = () => {
    saveLogs([]);
  };

  // Окуучулардын жалпы упай рейтинги
  const scoreboard = Object.values(
    logs.reduce<Record<string, { name: string; points: number; count: number }>>(
      (acc, item) => {
        if (!acc[item.studentName]) {
          acc[item.studentName] = { name: item.studentName, points: 0, count: 0 };
        }
        acc[item.studentName].points += item.points;
        acc[item.studentName].count += 1;
        return acc;
      },
      {}
    )
  ).sort((a, b) => b.points - a.points);

  return (
    <main className="min-h-screen bg-[#f4f7fc] text-slate-800">
      {/* ҮСТҮНКҮ БАР */}
      <header className="w-full bg-[#1e40af] text-white shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleGoBack}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            ← {lang === "ky" ? "Артка" : "Назад"}
          </button>

          <div className="text-xs sm:text-base font-extrabold truncate">
            🇰🇬 {lang === "ky" ? "Кыргызча суроо-жооп & Өз сурооңду түз" : "Кыргызские вопросы и свой конструктор"}
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer transition shrink-0"
          >
            {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
          </button>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* СОЛ ЖАК (7 КОЛОНКА): СУРООГО ЖООП БЕРҮҮ ЖАНА ЖАҢЫ СУРОО ТҮЗҮҮ */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. ОКУУЧУНУН АТЫН ТАНДОО / ЖАЗУУ */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-blue-900 mb-2">
              🙋 {lang === "ky" ? "Кайсы бала жооп берет? (Атын жазыңыз)" : "Кто отвечает на вопрос? (Введите имя)"}
            </label>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder={
                  lang === "ky"
                    ? "Мисалы: Азамат же Айдана..."
                    : "Например: Азамат или Айдана..."
                }
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 outline-none text-sm font-semibold text-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowCreateForm((prev) => !prev)}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer transition shrink-0"
              >
                {showCreateForm
                  ? lang === "ky"
                    ? "✕ Жабуу"
                    : "✕ Закрыть"
                  : lang === "ky"
                  ? "+ Өз сурооңду түз"
                  : "+ Создать свой вопрос"}
              </button>
            </div>

            {/* Тез тандоо үчүн даяр ысымдар */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {QUICK_STUDENTS.map((name) => {
                const active = studentName.trim().toLowerCase() === name.toLowerCase();
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setStudentName(name);
                      setErrorMsg("");
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer transition ${
                      active
                        ? "bg-blue-700 text-white border-blue-700"
                        : "bg-blue-50 hover:bg-blue-100 text-blue-900 border-blue-200"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. ӨЗҮ СУРОО ТҮЗҮҮ ФОРМАСЫ */}
          {showCreateForm && (
            <form
              onSubmit={handleCreateQuestion}
              className="rounded-2xl bg-amber-50/70 border-2 border-amber-300 p-5 space-y-3.5 shadow-xs"
            >
              <h2 className="text-base font-extrabold text-slate-900">
                ✍️ {lang === "ky" ? "Жаңы кыргызча суроо түзүү" : "Создание нового вопроса"}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === "ky" ? "Бөлүм / Предмет" : "Раздел / Предмет"}
                  </label>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === "ky" ? "Туура жооп кайсы вариант?" : "Какой вариант верный?"}
                  </label>
                  <select
                    value={correctIdx}
                    onChange={(e) => setCorrectIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm font-bold outline-none"
                  >
                    <option value={0}>1-вариант</option>
                    <option value={1}>2-вариант</option>
                    <option value={2}>3-вариант</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ky" ? "Суроону жазыңыз" : "Введите текст вопроса"}
                </label>
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder={
                    lang === "ky"
                      ? "Мисалы: Ысык-Көлгө канча дарыя куят?"
                      : "Например: Сколько рек впадает в Иссык-Куль?"
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={opt1}
                  onChange={(e) => setOpt1(e.target.value)}
                  placeholder="1-вариант"
                  className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm outline-none"
                />
                <input
                  type="text"
                  value={opt2}
                  onChange={(e) => setOpt2(e.target.value)}
                  placeholder="2-вариант"
                  className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm outline-none"
                />
                <input
                  type="text"
                  value={opt3}
                  onChange={(e) => setOpt3(e.target.value)}
                  placeholder="3-вариант"
                  className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-extrabold cursor-pointer transition"
                >
                  {lang === "ky" ? "Суроону кошуу жана ойноо →" : "Добавить и играть →"}
                </button>
              </div>
            </form>
          )}

          {/* 3. УЧУРДАГЫ СУРОО КАРТОЧКАСЫ */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-blue-100 text-blue-900 text-xs font-extrabold">
                  {currentQuestion.category}
                </span>
                {currentQuestion.isCustom && (
                  <span className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 text-xs font-extrabold">
                    ★ {lang === "ky" ? "Өз суроо" : "Свой вопрос"}
                  </span>
                )}
              </div>

              <span className="text-xs font-bold text-slate-500">
                {lang === "ky"
                  ? `Суроо ${currentIndex + 1} / ${questions.length}`
                  : `Вопрос ${currentIndex + 1} / ${questions.length}`}
              </span>
            </div>

            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              {currentQuestion.question}
            </h1>

            {errorMsg && (
              <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2 text-xs font-bold">
                ⚠️ {errorMsg}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isRight = idx === currentQuestion.correctIndex;

                let btnStyle =
                  "bg-slate-50 hover:bg-blue-50 border-slate-200 text-slate-800";
                if (selectedOption !== null) {
                  if (isRight) {
                    btnStyle =
                      "bg-emerald-100 border-emerald-500 text-emerald-950 font-extrabold";
                  } else if (isPicked) {
                    btnStyle =
                      "bg-rose-100 border-rose-500 text-rose-950 font-extrabold";
                  }
                }

                return (
                  <button
                    key={`${currentQuestion.id}-${idx}`}
                    type="button"
                    onClick={() => handleAnswer(idx)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition cursor-pointer flex items-center justify-between gap-2 ${btnStyle}`}
                  >
                    <span>
                      <strong className="mr-2">{idx + 1}.</strong>
                      {opt}
                    </span>
                    {selectedOption !== null && isRight && <span>✅</span>}
                    {selectedOption !== null && isPicked && !isRight && <span>❌</span>}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-slate-800">
                  {selectedOption === currentQuestion.correctIndex ? (
                    <span className="text-emerald-700">
                      🎉 {studentName.trim()} туура жооп берди! (+10 упай)
                    </span>
                  ) : (
                    <span className="text-rose-700">
                      {studentName.trim()} жооп берди — туура жооп:{" "}
                      <u>{currentQuestion.options[currentQuestion.correctIndex]}</u>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-extrabold cursor-pointer transition shrink-0"
                >
                  {lang === "ky" ? "Кийинки суроо →" : "Следующий вопрос →"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ОҢ ЖАК (5 КОЛОНКА): КИМ КАЙСЫ СУРООГО ЖООП БЕРГЕНИ ЖАНА УПАЙЛАР */}
        <div className="lg:col-span-5 space-y-5">
          {/* ОКУУЧУЛАРДЫН УПАЙ ТАБЛИЦАСЫ */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                🏆 {lang === "ky" ? "Окуучулардын упайлары" : "Очки учеников"}
              </h2>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={clearLogs}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  {lang === "ky" ? "Тазалоо" : "Очистить"}
                </button>
              )}
            </div>

            {scoreboard.length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === "ky"
                  ? "Азырынча эч ким жооп бере элек. Баланын атын жазып, суроого жооп бериңиз."
                  : "Пока ответов нет. Введите имя ученика и выберите вариант."}
              </p>
            ) : (
              <div className="space-y-2">
                {scoreboard.map((person, idx) => (
                  <div
                    key={person.name}
                    className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-blue-50/70 border border-blue-100 text-xs sm:text-sm"
                  >
                    <span className="font-extrabold text-blue-950">
                      {idx + 1}. {person.name}{" "}
                      <span className="text-[11px] font-semibold text-slate-500">
                        ({person.count} суроо)
                      </span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 font-extrabold text-xs">
                      {person.points} упай
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* КАЙСЫ СУРООГО КАЙСЫ БАЛА ЖООП БЕРГЕН ТАРЫХЫ */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 mb-3">
              📋 {lang === "ky" ? "Кайсы суроого ким жооп берди?" : "Кто на какой вопрос ответил"}
            </h2>

            {logs.length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === "ky"
                  ? "Жооп берилген сайын ар бир суроонун жанында баланын аты жазылып турат."
                  : "После каждого ответа здесь появится имя ученика и текст вопроса."}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {logs.map((item) => (
                  <div
                    key={item.questionId}
                    className={`rounded-xl border p-3 text-xs ${
                      item.isCorrect
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-rose-50/70 border-rose-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-extrabold text-slate-900">
                      <span>
                        👤 {item.studentName} {item.isCorrect ? "✅" : "❌"}
                      </span>
                      <span className="text-[11px] font-bold">
                        {item.isCorrect ? "+10 упай" : "0 упай"}
                      </span>
                    </div>
                    <p className="text-slate-700 mt-1 line-clamp-2">
                      <strong>Суроо:</strong> {item.questionText}
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      <strong>Жообу:</strong> {item.chosenOption}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}