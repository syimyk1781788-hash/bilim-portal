"use client";

import React, { Suspense, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function LessonPlansFolderContent() {
  const params = useParams<{ grade?: string; subject?: string }>();

  const rawGrade = params?.grade ? safeDecode(params.grade) : "1";
  const rawSubject = params?.subject ? safeDecode(params.subject) : "subject";
  const subjectTitle = useMemo(
    () => rawSubject.replace(/-/g, " ").trim() || "Предмет",
    [rawSubject]
  );
  const gradeTitle = useMemo(() => {
    const clean = rawGrade.replace(/-класс$/i, "").trim();
    return clean === "7-класс(11)" || clean === "7-класс(12)"
      ? clean
      : `${clean}-класс`;
  }, [rawGrade]);

  return (
    <main className="min-h-screen bg-[#f4f7fc] text-slate-900 px-3 sm:px-6 lg:px-10 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <Link
            href={`/class/${encodeURIComponent(rawGrade)}/${encodeURIComponent(rawSubject)}`}
            className="inline-flex items-center gap-1.5 font-bold text-[#123272] hover:text-blue-700 transition"
          >
            <span>←</span>
            <span>{subjectTitle} ({gradeTitle})</span>
          </Link>
          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700">
            Сабактын иштелмеси жана презентация
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Сабактын иштелмеси жана презентация
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            {gradeTitle} • {subjectTitle} боюнча сабактын иштелмелери жана презентация материалдары ушул бөлүмгө жайгаштырылат.
          </p>
        </div>
      </div>
    </main>
  );
}

export default function LessonPlansFolderPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f4f7fc] text-slate-900 flex items-center justify-center p-4">
          <div className="text-sm font-bold text-slate-600">Жүктөлүүдө...</div>
        </main>
      }
    >
      <LessonPlansFolderContent />
    </Suspense>
  );
}
