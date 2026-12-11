"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { MathRaceGame, type GradeChoice } from "@/app/math-race/MathRaceGame";

function GradeMathInteractiveGameContent() {
  const params = useParams<{ grade?: string }>();
  const rawGrade = params?.grade || "";

  let initialGrade: GradeChoice = 3;
  if (rawGrade === "other") {
    initialGrade = "other";
  } else if (rawGrade) {
    const num = Number(rawGrade);
    if (num >= 1 && num <= 11) {
      initialGrade = num as GradeChoice;
    }
  }

  return <MathRaceGame initialGrade={initialGrade} />;
}

export default function GradeMathInteractiveGamePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0b1120] text-white flex items-center justify-center p-4">
          <div className="text-sm font-bold text-slate-300">Жүктөлүүдө...</div>
        </main>
      }
    >
      <GradeMathInteractiveGameContent />
    </Suspense>
  );
}
