"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

const subjectNames: Record<string, string> = {
  math: "Математика",
  matematika: "Математика",
  "kyrgyz-language": "Кыргыз тили",
  "kyrgyz-tili": "Кыргыз тили",
  kyrgyz_tili: "Кыргыз тили",
  "kyrgyz-literature": "Кыргыз адабияты",
  "kyrgyz-adabiyaty": "Кыргыз адабияты",
  kyrgyz_adabiyaty: "Кыргыз адабияты",
  history: "Тарых",
  tarykh: "Тарых",
  tarikh: "Тарых",
  biology: "Биология",
  biologiya: "Биология",
  geography: "География",
  geografiya: "География",
  informatics: "Информатика",
  informatika: "Информатика",
  english: "Англис тили",
  "anglis-tili": "Англис тили",
  anglis_tili: "Англис тили",
};

const quarterOptions = [
  { quarter: 1, label: "1-чейрек" },
  { quarter: 2, label: "2-чейрек" },
  { quarter: 3, label: "3-чейрек" },
  { quarter: 4, label: "4-чейрек" },
];

function safeDecode(value: string): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function formatGradeDisplay(rawGrade: string): string {
  const decoded = safeDecode(rawGrade).trim();
  if (!decoded) return "";
  if (decoded === "7-класс(11)" || decoded === "7-класс(12)") {
    return decoded;
  }
  const cleaned = decoded.replace(/-класс$/i, "").trim();
  if (cleaned === "7-класс(11)" || cleaned === "7-класс(12)") {
    return cleaned;
  }
  return `${cleaned}-класс`;
}

function formatSubjectDisplay(rawSubject: string): string {
  const decoded = safeDecode(rawSubject).trim();
  if (!decoded) return "";
  const normalized = decoded.toLowerCase().replace(/\s+/g, "-");
  if (subjectNames[normalized]) {
    return subjectNames[normalized];
  }
  const withSpaces = decoded.replace(/[-_]+/g, " ").trim();
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1);
}

function SubjectPageContent() {
  const router = useRouter();
  const params = useParams<{ grade: string; subject: string }>();
  const rawGrade = safeDecode(params?.grade ?? "");
  const subject = safeDecode(params?.subject ?? "");
  const gradeLabel = formatGradeDisplay(rawGrade);
  const subjectTitle = formatSubjectDisplay(subject);

  const storageKey = `bilim_paid_${rawGrade}_${subject}`;
  const [isPaid, setIsPaid] = useState(false);
  const [isQuarterTestOpen, setIsQuarterTestOpen] = useState(false);

  useEffect(() => {
    if (!storageKey) return;
    const saved = window.localStorage.getItem(storageKey);
    setIsPaid(saved === "true");
  }, [storageKey]);

  function handleConfirmPayment() {
    setIsPaid(true);
    window.localStorage.setItem(storageKey, "true");
  }

  function handleResetPayment() {
    setIsPaid(false);
    setIsQuarterTestOpen(false);
    window.localStorage.removeItem(storageKey);
  }

  const gradePageHref = rawGrade
    ? `/class/${encodeURIComponent(rawGrade)}`
    : "/class/1";

  function handleGoBack() {
    router.push(gradePageHref);
  }

  const presentationBuilderHref = `/ai-presentation?grade=${encodeURIComponent(
    gradeLabel
  )}&subject=${encodeURIComponent(subjectTitle)}`;

  const aiAssistantHref = `/class/${encodeURIComponent(
    rawGrade
  )}/${encodeURIComponent(subject)}/ai-zhardamchy`;

  const diagnosticTestHref = `/class/${encodeURIComponent(
    rawGrade
  )}/${encodeURIComponent(subject)}/diagnostic-test`;

  const firstTwoSections = [
    {
      title: "Сабактын иштелмеси жана презентация",
      desc: "Сабактын иштелмелери, конспекттер жана даяр презентациялар.",
      href: `/class/${encodeURIComponent(rawGrade)}/${encodeURIComponent(
        subject
      )}/presentation`,
      icon: "📊",
    },
    {
      title: "Көргөзмө куралдар",
      desc: "Сүрөттөр, таблицалар жана сабакка визуалдык материалдар.",
      href: "/materials",
      icon: "🖼️",
    },
  ];

  const remainingSections = [
    {
      title: "Интерактивдүү оюндар",
      desc: "Билимди текшерүүчү кызыктуу оюндар.",
      href: `/class/${encodeURIComponent(rawGrade)}/${encodeURIComponent(
        subject
      )}/game`,
      icon: "🎮",
    },
    {
      title: "Диагностикалык тест",
      desc: "Билим деңгээлин аныктоо жана кайталоо керек темаларды табуу.",
      href: diagnosticTestHref,
      icon: "🩺",
    },
    {
      title: "AI жардамчы",
      desc: "Тема боюнча суроо-жооп жана түшүндүрмө.",
      href: aiAssistantHref,
      icon: "🤖",
    },
    {
      title: "Презентация түзүү",
      desc: "Тема боюнча жаңы слайд жана презентация түзүү.",
      href: presentationBuilderHref,
      icon: "✨",
    },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-sky-100/85 via-slate-50 to-indigo-100/85 text-slate-800">
      <style jsx global>{`
        @keyframes bilimFadeUp {
          0% {
            opacity: 0;
            transform: translateY(12px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes bilimFloatSlow {
          0%,
          100% {
            transform: translate(0px, 0px) scale(1);
          }
          50% {
            transform: translate(16px, -14px) scale(1.05);
          }
        }
        @keyframes bilimPopIn {
          0% {
            opacity: 0;
            transform: translateY(6px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-bilim-fade-up {
          animation: bilimFadeUp 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .animate-bilim-float {
          animation: bilimFloatSlow 9s ease-in-out infinite;
        }
        .animate-bilim-pop {
          animation: bilimPopIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      {/* Кооз арткы фон элементтери */}
      <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-sky-300/35 blur-3xl animate-bilim-float" />
      <div
        className="pointer-events-none absolute top-1/3 -left-24 h-72 w-72 rounded-full bg-indigo-300/30 blur-3xl animate-bilim-float"
        style={{ animationDelay: "1.5s" }}
      />
      <div
        className="pointer-events-none absolute -bottom-28 right-1/4 h-80 w-80 rounded-full bg-emerald-200/35 blur-3xl animate-bilim-float"
        style={{ animationDelay: "3s" }}
      />

      <header className="relative z-10 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-5 flex items-center justify-between gap-2">
          <Link
            href={gradePageHref}
            onClick={(e) => {
              e.preventDefault();
              handleGoBack();
            }}
            className="font-extrabold text-blue-900 hover:text-blue-700 text-xs sm:text-base md:text-lg cursor-pointer transition hover:-translate-x-0.5 truncate"
          >
            ← {gradeLabel ? `${gradeLabel} (Предметтер)` : "Артка"}
          </Link>
          <span className="text-[11px] sm:text-sm font-semibold text-blue-700 bg-blue-50/90 border border-blue-100 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
            {gradeLabel} • {subjectTitle}
          </span>
        </div>
      </header>

      <section className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-bilim-fade-up">
        {!isPaid ? (
          <div className="max-w-xl mx-auto bg-white/90 backdrop-blur-md rounded-3xl border border-white shadow-lg p-6 sm:p-8 text-center animate-bilim-pop">
            <span className="inline-block bg-amber-100 text-amber-800 text-xs font-bold px-4 py-1.5 rounded-full mb-4">
              💳 MBANK ТӨЛӨМҮ
            </span>

            <h1 className="text-xl sm:text-3xl font-extrabold mb-2">
              «{subjectTitle}» ({gradeLabel}) предметине кирүү
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 mb-6">
              Акча которулгандан кийин төмөнкү баскычты басып, предметтин материалдарына кириңиз.
            </p>

            <div className="w-44 h-44 sm:w-56 sm:h-56 mx-auto mb-6 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden p-3 shadow-inner">
              <img
                src="/qr-code.jpeg"
                alt={`${gradeLabel} ${subjectTitle} үчүн Mbank QR-коду`}
                className="w-full h-full object-contain transition duration-300 hover:scale-105"
              />
            </div>

            <div className="text-xs sm:text-sm font-semibold text-slate-700 mb-6">
              Mbank QR-код • {gradeLabel} — {subjectTitle}
            </div>

            <button
              type="button"
              onClick={handleConfirmPayment}
              className="w-full bg-blue-700 text-white font-bold py-3 sm:py-3.5 px-5 sm:px-6 rounded-xl hover:bg-blue-800 active:scale-[0.99] transition cursor-pointer shadow-sm hover:shadow text-sm sm:text-base"
            >
              Акча которулду — Предметке кирүү →
            </button>
          </div>
        ) : (
          <div className="w-full animate-bilim-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6 sm:mb-8">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold">
                  {subjectTitle} ({gradeLabel})
                </h1>
                <p className="text-slate-600 text-xs sm:text-sm mt-0.5 sm:mt-1">
                  Төлөм ырасталды. Керектүү бөлүмдү тандаңыз.
                </p>
              </div>

              <button
                type="button"
                onClick={handleResetPayment}
                className="text-xs sm:text-sm text-slate-500 hover:text-slate-800 underline cursor-pointer transition"
              >
                Төлөм терезесин кайра көрсөтүү
              </button>
            </div>

            <div className="w-full grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-start">
              {/* 1 жана 2-карталар */}
              {firstTwoSections.map((sec, idx) => (
                <Link
                  key={sec.title}
                  href={sec.href}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="w-full bg-white/90 backdrop-blur-md rounded-2xl border border-white/90 p-4 sm:p-6 hover:border-blue-500 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 block animate-bilim-fade-up"
                >
                  <div className="text-2xl sm:text-3xl mb-2.5 sm:mb-3">{sec.icon}</div>
                  <h2 className="text-sm sm:text-xl font-bold leading-snug mb-1">
                    {sec.title}
                  </h2>
                  <p className="text-[11px] sm:text-sm text-slate-500 line-clamp-2">
                    {sec.desc}
                  </p>
                </Link>
              ))}

              {/* 3-карта: Чейректик тест (басканда 1-чейрек..4-чейрек бөлүнөт) */}
              <div
                style={{ animationDelay: "90ms" }}
                className="w-full bg-white/95 backdrop-blur-md rounded-2xl border border-blue-200 p-4 sm:p-6 hover:border-blue-500 hover:shadow-lg transition-all duration-200 animate-bilim-fade-up"
              >
                <button
                  type="button"
                  onClick={() => setIsQuarterTestOpen((prev) => !prev)}
                  className="w-full text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1 mb-2.5 sm:mb-3">
                    <div className="text-2xl sm:text-3xl">📝</div>
                    <span className="text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-3 sm:py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                      {isQuarterTestOpen ? "Жабуу ↑" : "1–4 ↓"}
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-xl font-bold leading-snug mb-1">
                    Чейректик тест
                  </h2>
                  <p className="text-[11px] sm:text-sm text-slate-500 line-clamp-2">
                    1, 2, 3 жана 4-чейрек боюнча тесттер.
                  </p>
                </button>

                {isQuarterTestOpen && (
                  <div className="mt-3 pt-3 border-t border-slate-200/80 grid grid-cols-2 gap-1.5 sm:gap-2 animate-bilim-pop">
                    {quarterOptions.map((q) => (
                      <Link
                        key={q.quarter}
                        href={`/class/${encodeURIComponent(
                          rawGrade
                        )}/${encodeURIComponent(
                          subject
                        )}/quarter-test?quarter=${q.quarter}`}
                        className="rounded-lg sm:rounded-xl border border-blue-200 bg-blue-50/85 hover:bg-blue-100 hover:border-blue-400 px-2 py-1.5 sm:px-3 sm:py-2 transition text-center"
                      >
                        <div className="text-[11px] sm:text-sm font-bold text-blue-950">
                          {q.label}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* 4-картадан баштап калган бөлүмдөр */}
              {remainingSections.map((sec, idx) => (
                <Link
                  key={sec.title}
                  href={sec.href}
                  style={{ animationDelay: `${(idx + 3) * 45}ms` }}
                  className="w-full bg-white/90 backdrop-blur-md rounded-2xl border border-white/90 p-4 sm:p-6 hover:border-blue-500 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 block animate-bilim-fade-up"
                >
                  <div className="text-2xl sm:text-3xl mb-2.5 sm:mb-3">{sec.icon}</div>
                  <h2 className="text-sm sm:text-xl font-bold leading-snug mb-1">
                    {sec.title}
                  </h2>
                  <p className="text-[11px] sm:text-sm text-slate-500 line-clamp-2">
                    {sec.desc}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default function SubjectPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center p-6">
          <div className="text-sm font-semibold text-slate-500 animate-pulse">
            Жүктөлүүдө...
          </div>
        </main>
      }
    >
      <SubjectPageContent />
    </Suspense>
  );
}