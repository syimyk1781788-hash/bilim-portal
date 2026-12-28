"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
);

const GRADES = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "7-класс(11)",
  "7-класс(12)",
  "8",
  "9",
  "10",
  "11",
];

const SUBJECTS = [
  { code: "matematika", label: "Математика" },
  { code: "algebra", label: "Алгебра" },
  { code: "geometriya", label: "Геометрия" },
  { code: "kyrgyz-tili", label: "Кыргыз тили" },
  { code: "kyrgyz-adabiyaty", label: "Кыргыз адабияты" },
  { code: "orus-tili", label: "Орус тили" },
  { code: "orus-adabiyaty", label: "Орус адабияты" },
  { code: "anglis-tili", label: "Англис тили" },
  { code: "chet-tili", label: "Чет тили" },
  { code: "tarykh", label: "Тарых" },
  { code: "adam-zhana-koom", label: "Адам жана коом" },
  { code: "dinderdin-onuguu-taryhy", label: "Диндердин өнүгүү тарыхы" },
  { code: "biologiya", label: "Биология" },
  { code: "geografiya", label: "География" },
  { code: "fizika", label: "Физика" },
  { code: "fizika-astronomiya", label: "Физика. Астрономия" },
  { code: "khimiya", label: "Химия" },
  { code: "informatika", label: "Информатика" },
  { code: "tekhnologiya", label: "Технология" },
  { code: "dene-tarbiya", label: "Дене тарбия" },
];

const QUARTERS = [1, 2, 3, 4];
const OPTION_LABELS = ["А", "Б", "В", "Г"];

interface DbQuestionRow {
  id: string;
  grade: string;
  subject: string;
  quarter: number;
  question: string;
  options: string[];
  correct_index: number;
  teacher_id?: string | null;
  author_role?: string | null;
  created_at: string;
}

interface BulkQuestionInput {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  correct_index?: number;
  section_title?: string;
  sectionTitle?: string;
}

interface LessonMaterialRow {
  id: string;
  grade: string;
  subject: string;
  quarter: number;
  material_type: "lesson_plan" | "presentation";
  title: string;
  summary: string | null;
  content_text: string | null;
  file_url: string | null;
  author_role?: string | null;
  created_at: string;
}

interface DiagnosticQuestionRow {
  id: string;
  class_grade: string;
  subject: string;
  section_title: string;
  lang: "ky" | "ru";
  question_text: string;
  options: string[];
  correct_index: number;
  created_at?: string;
}

function formatGradeTitle(raw: string): string {
  if (raw === "7-класс(11)" || raw === "7-класс(12)") return raw;
  return `${raw}-класс`;
}

function getStorageGradeFolder(rawGrade: string): string {
  if (rawGrade === "7-класс(11)") return "grade-7-11";
  if (rawGrade === "7-класс(12)") return "grade-7-12";
  const cleaned = rawGrade.replace(/[^a-zA-Z0-9_-]/g, "");
  return `grade-${cleaned || "unknown"}`;
}

function getStorageSubjectFolder(rawSubject: string): string {
  if (rawSubject === "geografiya") return "geography";
  if (rawSubject === "tarykh") return "history";
  if (rawSubject === "biologiya") return "biology";
  if (rawSubject === "informatika") return "informatics";
  if (rawSubject === "matematika") return "math";
  if (rawSubject === "fizika" || rawSubject === "fizika-astronomiya")
    return "physics";
  if (rawSubject === "khimiya") return "chemistry";
  if (rawSubject === "orus-tili") return "russian";
  if (rawSubject === "orus-adabiyaty") return "russian-literature";
  if (rawSubject === "chet-tili") return "foreign-language";
  if (rawSubject === "dene-tarbiya") return "pe";
  if (rawSubject === "tekhnologiya") return "technology";
  return rawSubject;
}

function parseBulkTextQuestions(
  rawText: string,
  defaultSection?: string
): {
  items: Array<{
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    sectionTitle?: string;
  }>;
  error?: string;
} {
  const blocks = rawText
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return { items: [], error: "Текст бош." };
  }

  const items: Array<{
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    sectionTitle?: string;
  }> = [];

  const optionRegex = /^(?:[АаAaБбBbВвCcГгDd1-4])[.)\]:-]\s*(.+)$/;
  const answerRegex =
    /^(?:жооп|ответ|туура|correct)\s*[:=-]?\s*([АаAaБбBbВвCcГгDd1-4])/i;

  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i]
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 5) {
      return {
        items: [],
        error: `${i + 1}-блок толук эмес: суроо жана 4 вариант (А, Б, В, Г) керек.`,
      };
    }

    let question = lines[0].replace(/^\d+[.)]\s*/, "").trim();
    const options: string[] = [];
    let correctIndex = 0;
    let sectionTitle = defaultSection;

    for (let j = 1; j < lines.length; j++) {
      const line = lines[j];
      const ansMatch = line.match(answerRegex);
      if (ansMatch) {
        const token = ansMatch[1].toUpperCase();
        if (token === "А" || token === "A" || token === "1") correctIndex = 0;
        else if (token === "Б" || token === "B" || token === "2")
          correctIndex = 1;
        else if (token === "В" || token === "C" || token === "3")
          correctIndex = 2;
        else if (token === "Г" || token === "D" || token === "4")
          correctIndex = 3;
        continue;
      }

      const secMatch = line.match(/^(?:бөлүм|раздел)\s*[:=-]\s*(.+)$/i);
      if (secMatch) {
        sectionTitle = secMatch[1].trim();
        continue;
      }

      const optMatch = line.match(optionRegex);
      if (optMatch) {
        options.push(optMatch[1].trim());
      } else if (options.length === 0) {
        question = `${question} ${line}`.trim();
      }
    }

    if (!question || options.length !== 4 || options.some((o) => !o)) {
      return {
        items: [],
        error: `${i + 1}-суроонун форматы туура эмес (суроо + 4 вариант болушу керек).`,
      };
    }

    items.push({
      question,
      options: [options[0], options[1], options[2], options[3]],
      correctIndex,
      sectionTitle,
    });
  }

  return { items };
}

async function translateQuestionBlock(params: {
  sourceLang: "ky" | "ru";
  targetLang: "ky" | "ru";
  question: string;
  options: string[];
}): Promise<{ question: string; options: [string, string, string, string] }> {
  const { sourceLang, targetLang, question, options } = params;
  const prompt =
    sourceLang === "ky"
      ? `Төмөнкү кыргызча тест суроосун жана 4 вариантын так орус тилине котор. Жоопту БОЛГОНУ таза JSON объект түрүндө кайтар:
{"question":"...","options":["...","...","...","..."]}

Суроо: ${question}
Варианттар: ${JSON.stringify(options)}`
      : `Переведи следующий русский тестовый вопрос и 4 варианта ответа точно на кыргызский язык. Верни ответ ТОЛЬКО в виде чистого JSON-объекта:
{"question":"...","options":["...","...","...","..."]}

Вопрос: ${question}
Варианты: ${JSON.stringify(options)}`;

  const res = await fetch("/api/ai-assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, message: prompt, lang: targetLang }),
  });

  if (!res.ok) {
    throw new Error(`AI котормо катасы (${res.status})`);
  }

  const data = await res.json();
  const rawText = String(
    data?.reply ?? data?.answer ?? data?.text ?? data?.message ?? ""
  ).trim();
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Которулган JSON форматы табылган жок");
  }

  const parsed = JSON.parse(jsonMatch[0]) as {
    question?: string;
    options?: string[];
  };
  const q = String(parsed.question ?? "").trim();
  const opts = Array.isArray(parsed.options)
    ? parsed.options.map((o) => String(o ?? "").trim())
    : [];

  if (!q || opts.length !== 4) {
    throw new Error("Которулган суроо же варианттар толук эмес");
  }

  return {
    question: q,
    options: [
      opts[0] || options[0] || "",
      opts[1] || options[1] || "",
      opts[2] || options[2] || "",
      opts[3] || options[3] || "",
    ],
  };
}

export default function AdminQuestionsPage() {
  const [selectedGrade, setSelectedGrade] = useState("8");
  const [selectedSubject, setSelectedSubject] = useState("geografiya");
  const [selectedQuarter, setSelectedQuarter] = useState(1);

  const [questions, setQuestions] = useState<DbQuestionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Бирден суроо кошуу формасы (Чейректик тест)
  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);

  // Көп суроону бир басууда жүктөө (Чейректик тест)
  const [bulkMode, setBulkMode] = useState<"json" | "text">("json");
  const [bulkJson, setBulkJson] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);

  // 1-бөлүк: Иштелме план / Презентация (12 саатта өчпөй туруктуу сакталат)
  const [materialType, setMaterialType] = useState<
    "lesson_plan" | "presentation"
  >("lesson_plan");
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialSummary, setMaterialSummary] = useState("");
  const [materialFileUrl, setMaterialFileUrl] = useState("");
  const [materialFile, setMaterialFile] = useState<File | null>(null);
  const [materialContent, setMaterialContent] = useState("");
  const [materialSaving, setMaterialSaving] = useState(false);
  const [materials, setMaterials] = useState<LessonMaterialRow[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);

  // 3-бөлүк: Диагностикалык тестке суроо кошуу (ky / ru өзүнчө, аралашпайт)
  const [diagLang, setDiagLang] = useState<"ky" | "ru">("ky");
  const [diagSectionKy, setDiagSectionKy] = useState(
    "1-бөлүм: Негизги түшүнүктөр"
  );
  const [diagSectionRu, setDiagSectionRu] = useState(
    "Раздел 1: Основные понятия"
  );
  const [diagCorrectIndex, setDiagCorrectIndex] = useState(0);

  const [diagKyQuestion, setDiagKyQuestion] = useState("");
  const [diagKyOptions, setDiagKyOptions] = useState(["", "", "", ""]);

  const [diagRuQuestion, setDiagRuQuestion] = useState("");
  const [diagRuOptions, setDiagRuOptions] = useState(["", "", "", ""]);

  // Диагностикалык тестке көп суроону бир жүктөө
  const [diagBulkMode, setDiagBulkMode] = useState<"json" | "text">("json");
  const [diagBulkInput, setDiagBulkInput] = useState("");
  const [diagBulkSaving, setDiagBulkSaving] = useState(false);

  const [diagSaving, setDiagSaving] = useState(false);
  const [diagTranslating, setDiagTranslating] = useState(false);
  const [diagQuestions, setDiagQuestions] = useState<DiagnosticQuestionRow[]>([]);
  const [diagLoading, setDiagLoading] = useState(true);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from("quarter_test_questions")
      .select("*")
      .eq("grade", selectedGrade)
      .eq("subject", selectedSubject)
      .eq("quarter", selectedQuarter)
      .order("created_at", { ascending: true });

    if (error) {
      setErrorMsg("Суроолорду жүктөөдө ката кетти: " + error.message);
    } else {
      const rows = (data as DbQuestionRow[]) ?? [];
      const adminOnly = rows.filter(
        (r) => r.author_role !== "teacher" && !r.teacher_id
      );
      setQuestions(adminOnly);
    }

    setLoading(false);
  }, [selectedGrade, selectedSubject, selectedQuarter]);

  const loadMaterials = useCallback(async () => {
    setMaterialsLoading(true);

    const { data, error } = await supabase
      .from("lesson_materials")
      .select("*")
      .eq("grade", selectedGrade)
      .eq("subject", selectedSubject)
      .eq("quarter", selectedQuarter)
      .order("created_at", { ascending: true });

    if (error) {
      setErrorMsg((prev) =>
        prev
          ? prev
          : "Иштелме материалдарын жүктөөдө ката кетти: " + error.message
      );
      setMaterials([]);
    } else {
      setMaterials((data as LessonMaterialRow[]) ?? []);
    }

    setMaterialsLoading(false);
  }, [selectedGrade, selectedSubject, selectedQuarter]);

  const loadDiagnosticQuestions = useCallback(async () => {
    setDiagLoading(true);
    const gradeKey = formatGradeTitle(selectedGrade);

    const { data, error } = await supabase
      .from("diagnostic_questions")
      .select("*")
      .eq("class_grade", gradeKey)
      .eq("subject", selectedSubject)
      .eq("lang", diagLang)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setDiagQuestions(
        data.map((d) => ({
          id: d.id,
          class_grade: d.class_grade,
          subject: d.subject,
          section_title:
            d.section_title || (diagLang === "ru" ? "Раздел 1" : "1-бөлүм"),
          lang: d.lang === "ru" ? "ru" : "ky",
          question_text: d.question_text,
          options: Array.isArray(d.options) ? d.options : [],
          correct_index: Number(d.correct_index) || 0,
          created_at: d.created_at,
        }))
      );
    } else {
      setDiagQuestions([]);
    }

    setDiagLoading(false);
  }, [selectedGrade, selectedSubject, diagLang]);

  useEffect(() => {
    loadQuestions();
    loadMaterials();
  }, [loadQuestions, loadMaterials]);

  useEffect(() => {
    loadDiagnosticQuestions();
  }, [loadDiagnosticQuestions]);

  async function handleAddSingle(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const qTrim = questionText.trim();
    const opts = [
      optionA.trim(),
      optionB.trim(),
      optionC.trim(),
      optionD.trim(),
    ];

    if (!qTrim || opts.some((o) => !o)) {
      setErrorMsg("Суроону жана 4 вариантты (А, Б, В, Г) толук жазыңыз.");
      return;
    }

    setSaving(true);
    const fullPayload: Record<string, unknown> = {
      grade: selectedGrade,
      subject: selectedSubject,
      quarter: selectedQuarter,
      question: qTrim,
      options: opts,
      correct_index: correctIndex,
      author_role: "admin",
      teacher_id: null,
    };

    let { data, error } = await supabase
      .from("quarter_test_questions")
      .insert(fullPayload)
      .select()
      .single();

    if (
      error &&
      (error.message.includes("author_role") ||
        error.message.includes("teacher_id"))
    ) {
      const { author_role: _a, teacher_id: _t, ...fallbackPayload } =
        fullPayload;
      const retry = await supabase
        .from("quarter_test_questions")
        .insert(fallbackPayload)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      setErrorMsg("Сактоодо ката кетти: " + error.message);
    } else if (data) {
      setQuestions((prev) => [...prev, data as DbQuestionRow]);
      setQuestionText("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setOptionD("");
      setCorrectIndex(0);
      setSuccessMsg(
        "✓ Жаңы админ суроосу базага туруктуу сакталды (12 саатта өчпөйт)."
      );
    }
    setSaving(false);
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const rowsToInsert: Record<string, unknown>[] = [];

    if (bulkMode === "json") {
      if (!bulkJson.trim()) {
        setErrorMsg("JSON массивин жазыңыз же чаптаңыз.");
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(bulkJson);
      } catch {
        setErrorMsg(
          "JSON форматы туура эмес. Кашааларды жана үтүрлөрдү текшериңиз."
        );
        return;
      }

      if (!Array.isArray(parsed) || parsed.length === 0) {
        setErrorMsg(
          "JSON маалыматы бош эмес массив [...] түрүндө болушу керек."
        );
        return;
      }

      for (let i = 0; i < parsed.length; i++) {
        const item = parsed[i] as BulkQuestionInput;
        const q =
          typeof item?.question === "string" ? item.question.trim() : "";
        const opts = Array.isArray(item?.options)
          ? item.options.map((o) => String(o ?? "").trim())
          : [];
        const rawIdx =
          item?.correctIndex !== undefined
            ? item.correctIndex
            : item?.correct_index;
        const cIdx = Number(rawIdx);

        if (
          !q ||
          opts.length !== 4 ||
          opts.some((o) => !o) ||
          ![0, 1, 2, 3].includes(cIdx)
        ) {
          setErrorMsg(
            `${
              i + 1
            }-суроонун форматы туура эмес. Ар бир суроодо question, 4 варианттуу options жана 0..3 аралыгындагы correctIndex болушу керек.`
          );
          return;
        }

        rowsToInsert.push({
          grade: selectedGrade,
          subject: selectedSubject,
          quarter: selectedQuarter,
          question: q,
          options: opts,
          correct_index: cIdx,
          author_role: "admin",
          teacher_id: null,
        });
      }
    } else {
      const parsedText = parseBulkTextQuestions(bulkText);
      if (parsedText.error || parsedText.items.length === 0) {
        setErrorMsg(parsedText.error || "Тексттен суроолор табылган жок.");
        return;
      }

      for (const item of parsedText.items) {
        rowsToInsert.push({
          grade: selectedGrade,
          subject: selectedSubject,
          quarter: selectedQuarter,
          question: item.question,
          options: item.options,
          correct_index: item.correctIndex,
          author_role: "admin",
          teacher_id: null,
        });
      }
    }

    setBulkSaving(true);
    let { data, error } = await supabase
      .from("quarter_test_questions")
      .insert(rowsToInsert)
      .select();

    if (
      error &&
      (error.message.includes("author_role") ||
        error.message.includes("teacher_id"))
    ) {
      const fallbackRows = rowsToInsert.map(
        ({ author_role: _a, teacher_id: _t, ...rest }) => rest
      );
      const retry = await supabase
        .from("quarter_test_questions")
        .insert(fallbackRows)
        .select();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      setErrorMsg("Көп суроону сактоодо ката кетти: " + error.message);
    } else if (data) {
      setQuestions((prev) => [...prev, ...(data as DbQuestionRow[])]);
      if (bulkMode === "json") setBulkJson("");
      else setBulkText("");
      setSuccessMsg(
        `✓ ${data.length} админ суроосу тандалган бөлүмгө туруктуу кошулду.`
      );
    }
    setBulkSaving(false);
  }

  async function handleBulkDiagnosticImport() {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!diagBulkInput.trim()) {
      setErrorMsg(
        "Диагностикалык суроолордун тизмесин (JSON же текст) жазыңыз."
      );
      return;
    }

    const gradeKey = formatGradeTitle(selectedGrade);
    const defaultSection =
      diagLang === "ru"
        ? diagSectionRu.trim() || "Раздел 1"
        : diagSectionKy.trim() || "1-бөлүм";

    const rowsToInsert: Record<string, unknown>[] = [];

    if (diagBulkMode === "json") {
      let parsed: unknown;
      try {
        parsed = JSON.parse(diagBulkInput);
      } catch {
        setErrorMsg("JSON форматы туура эмес.");
        return;
      }

      if (!Array.isArray(parsed) || parsed.length === 0) {
        setErrorMsg("JSON массив [...] түрүндө болушу керек.");
        return;
      }

      for (let i = 0; i < parsed.length; i++) {
        const item = parsed[i] as BulkQuestionInput;
        const q =
          typeof item?.question === "string" ? item.question.trim() : "";
        const opts = Array.isArray(item?.options)
          ? item.options.map((o) => String(o ?? "").trim())
          : [];
        const rawIdx =
          item?.correctIndex !== undefined
            ? item.correctIndex
            : item?.correct_index;
        const cIdx = Number(rawIdx);
        const sec = String(
          item?.section_title ?? item?.sectionTitle ?? defaultSection
        ).trim();

        if (
          !q ||
          opts.length !== 4 ||
          opts.some((o) => !o) ||
          ![0, 1, 2, 3].includes(cIdx)
        ) {
          setErrorMsg(
            `${i + 1}-диагностикалык суроонун форматы туура эмес.`
          );
          return;
        }

        rowsToInsert.push({
          class_grade: gradeKey,
          subject: selectedSubject,
          section_title: sec || defaultSection,
          lang: diagLang,
          question_text: q,
          options: opts,
          correct_index: cIdx,
        });
      }
    } else {
      const parsedText = parseBulkTextQuestions(diagBulkInput, defaultSection);
      if (parsedText.error || parsedText.items.length === 0) {
        setErrorMsg(parsedText.error || "Тексттен суроолор табылган жок.");
        return;
      }

      for (const item of parsedText.items) {
        rowsToInsert.push({
          class_grade: gradeKey,
          subject: selectedSubject,
          section_title: item.sectionTitle || defaultSection,
          lang: diagLang,
          question_text: item.question,
          options: item.options,
          correct_index: item.correctIndex,
        });
      }
    }

    setDiagBulkSaving(true);
    const { data, error } = await supabase
      .from("diagnostic_questions")
      .insert(rowsToInsert)
      .select();

    if (error) {
      setErrorMsg(
        `Көп диагностикалык суроону сактоодо ката кетти: ${error.message}`
      );
    } else if (data) {
      const inserted = data as DiagnosticQuestionRow[];
      setDiagQuestions((prev) => [...prev, ...inserted]);
      setDiagBulkInput("");
      setSuccessMsg(
        `✓ ${inserted.length} диагностикалык суроо (${diagLang}) базага сакталды.`
      );
    }
    setDiagBulkSaving(false);
  }

  async function handleDelete(id: string) {
    setErrorMsg(null);
    const { error } = await supabase
      .from("quarter_test_questions")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMsg("Өчүрүүдө ката кетти: " + error.message);
    } else {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    }
  }

  async function handleAddLessonMaterial(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!materialTitle.trim()) {
      setErrorMsg("Иштелме пландын же материалдын аталышын жазыңыз.");
      return;
    }

    setMaterialSaving(true);
    let finalFileUrl = materialFileUrl.trim() || null;

    if (materialFile) {
      const safeFileName = materialFile.name
        .replace(/\s+/g, "-")
        .replace(/[^a-zA-Z0-9._-]/g, "_");
      const gradeFolder = getStorageGradeFolder(selectedGrade);
      const subjectFolder = getStorageSubjectFolder(selectedSubject);
      const kindFolder =
        materialType === "lesson_plan" ? "lesson-plans" : "presentations";
      const storagePath = `${gradeFolder}/${subjectFolder}/q${selectedQuarter}/${kindFolder}/${Date.now()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("materials")
        .upload(storagePath, materialFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        setErrorMsg(
          "Файлды Storage папкасына жүктөөдө ката кетти: " + uploadError.message
        );
        setMaterialSaving(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("materials")
        .getPublicUrl(storagePath);

      finalFileUrl = publicUrlData.publicUrl;
    }

    const { data, error } = await supabase
      .from("lesson_materials")
      .insert({
        grade: selectedGrade,
        subject: selectedSubject,
        quarter: selectedQuarter,
        material_type: materialType,
        title: materialTitle.trim(),
        summary: materialSummary.trim() || null,
        file_url: finalFileUrl,
        content_text: materialContent.trim() || null,
        author_role: "admin",
      })
      .select()
      .single();

    if (error) {
      setErrorMsg("Иштелме планды сактоодо ката кетти: " + error.message);
    } else if (data) {
      setMaterials((prev) => [...prev, data as LessonMaterialRow]);
      setMaterialTitle("");
      setMaterialSummary("");
      setMaterialFileUrl("");
      setMaterialFile(null);
      setMaterialContent("");
      setSuccessMsg(
        "✓ Сабактын иштелмеси Storage папкасына жана базага туруктуу сакталды."
      );
    }
    setMaterialSaving(false);
  }

  async function handleDeleteMaterial(id: string) {
    setErrorMsg(null);
    const { error } = await supabase
      .from("lesson_materials")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMsg("Материалды өчүрүүдө ката кетти: " + error.message);
    } else {
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    }
  }

  async function handleDiagTranslate(direction: "ky_to_ru" | "ru_to_ky") {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (direction === "ky_to_ru") {
      const q = diagKyQuestion.trim();
      const opts = diagKyOptions.map((o) => o.trim());
      if (!q || opts.some((o) => !o)) {
        setErrorMsg(
          "Орусчага которуу үчүн кыргызча диагностикалык суроону жана 4 вариантты толук жазыңыз."
        );
        return;
      }
      setDiagTranslating(true);
      try {
        const res = await translateQuestionBlock({
          sourceLang: "ky",
          targetLang: "ru",
          question: q,
          options: opts,
        });
        setDiagRuQuestion(res.question);
        setDiagRuOptions(res.options);
        setSuccessMsg(
          "✓ Диагностикалык суроо орус тилине автоматтык которулду."
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Которууда ката кетти."
        );
      } finally {
        setDiagTranslating(false);
      }
    } else {
      const q = diagRuQuestion.trim();
      const opts = diagRuOptions.map((o) => o.trim());
      if (!q || opts.some((o) => !o)) {
        setErrorMsg(
          "Кыргызчага которуу үчүн орусча диагностикалык суроону жана 4 вариантты толук жазыңыз."
        );
        return;
      }
      setDiagTranslating(true);
      try {
        const res = await translateQuestionBlock({
          sourceLang: "ru",
          targetLang: "ky",
          question: q,
          options: opts,
        });
        setDiagKyQuestion(res.question);
        setDiagKyOptions(res.options);
        setSuccessMsg(
          "✓ Диагностикалык суроо кыргыз тилине автоматтык которулду."
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Которууда ката кетти."
        );
      } finally {
        setDiagTranslating(false);
      }
    }
  }

  async function handleAddDiagnosticQuestion(
    e?: React.FormEvent | React.MouseEvent
  ) {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const kyQ = diagKyQuestion.trim();
    const kyOpts = diagKyOptions.map((o) => o.trim());
    const hasKyComplete = Boolean(kyQ) && kyOpts.every((o) => Boolean(o));
    const hasKyPartial = Boolean(kyQ) || kyOpts.some((o) => Boolean(o));

    const ruQ = diagRuQuestion.trim();
    const ruOpts = diagRuOptions.map((o) => o.trim());
    const hasRuComplete = Boolean(ruQ) && ruOpts.every((o) => Boolean(o));
    const hasRuPartial = Boolean(ruQ) || ruOpts.some((o) => Boolean(o));

    if (hasKyPartial && !hasKyComplete) {
      setErrorMsg(
        "Кыргызча диагностикалык суроону жана 4 вариантын толук жазыңыз."
      );
      return;
    }
    if (hasRuPartial && !hasRuComplete) {
      setErrorMsg(
        "Орусча диагностикалык суроону жана 4 вариантын толук жазыңыз."
      );
      return;
    }
    if (!hasKyComplete && !hasRuComplete) {
      setErrorMsg(
        "Кыргызча же орусча диагностикалык суроонун жок дегенде бирөөсүн 4 варианты менен жазыңыз."
      );
      return;
    }

    setDiagSaving(true);
    const gradeKey = formatGradeTitle(selectedGrade);
    const rows: Record<string, unknown>[] = [];

    if (hasKyComplete) {
      rows.push({
        class_grade: gradeKey,
        subject: selectedSubject,
        section_title: diagSectionKy.trim() || "1-бөлүм",
        lang: "ky",
        question_text: kyQ,
        options: kyOpts,
        correct_index: diagCorrectIndex,
      });
    }

    if (hasRuComplete) {
      rows.push({
        class_grade: gradeKey,
        subject: selectedSubject,
        section_title: diagSectionRu.trim() || "Раздел 1",
        lang: "ru",
        question_text: ruQ,
        options: ruOpts,
        correct_index: diagCorrectIndex,
      });
    }

    const { data, error } = await supabase
      .from("diagnostic_questions")
      .insert(rows)
      .select();

    if (error) {
      setErrorMsg(
        `Диагностикалык суроону сактоодо ката кетти: ${error.message} (код: ${
          error.code ?? "жок"
        }). SQL скриптти текшериңиз.`
      );
      setDiagSaving(false);
      return;
    }

    if (data) {
      const inserted = data as DiagnosticQuestionRow[];
      const matching = inserted.filter((r) => r.lang === diagLang);
      if (matching.length > 0) {
        setDiagQuestions((prev) => [...prev, ...matching]);
      }
      setDiagKyQuestion("");
      setDiagKyOptions(["", "", "", ""]);
      setDiagRuQuestion("");
      setDiagRuOptions(["", "", "", ""]);
      setDiagCorrectIndex(0);
      setSuccessMsg(
        inserted.length === 2
          ? "✓ Диагностикалык суроо кыргызча жана орусча (2 тилде) өз-өзүнчө базага сакталды."
          : "✓ Диагностикалык суроо тандалган тилде базага сакталды."
      );
    }
    setDiagSaving(false);
  }

  async function handleDeleteDiagnosticQuestion(id: string) {
    setErrorMsg(null);
    const { error } = await supabase
      .from("diagnostic_questions")
      .delete()
      .eq("id", id);
    if (error) {
      setErrorMsg(
        "Диагностикалык суроону өчүрүүдө ката кетти: " + error.message
      );
    } else {
      setDiagQuestions((prev) => prev.filter((q) => q.id !== id));
    }
  }

  const subjectLabel =
    SUBJECTS.find((s) => s.code === selectedSubject)?.label ?? selectedSubject;
  const gradeLabel = formatGradeTitle(selectedGrade);
  const teacherTestUrl = `/class/${encodeURIComponent(
    selectedGrade
  )}/${encodeURIComponent(selectedSubject)}/quarter-test?quarter=${selectedQuarter}`;
  const presentationUrl = `/class/${encodeURIComponent(
    selectedGrade
  )}/${encodeURIComponent(selectedSubject)}/presentation`;
  const diagnosticTeacherUrl = `/class/${encodeURIComponent(
    selectedGrade
  )}/${encodeURIComponent(selectedSubject)}/diagnostic-test`;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="font-extrabold text-blue-900 hover:text-blue-700 text-sm sm:text-base"
            >
              ← Башкы бет
            </Link>
            <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full">
              🛠️ АДМИН ПАНЕЛЬ (ТУРУКТУУ БАЗА)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={presentationUrl}
              className="text-xs sm:text-sm font-bold text-emerald-700 hover:underline"
            >
              Иштелме жана презентация барагы →
            </Link>
            <Link
              href={teacherTestUrl}
              className="text-xs sm:text-sm font-bold text-blue-700 hover:underline"
            >
              Мугалим барагын ачуу →
            </Link>
            <Link
              href={diagnosticTeacherUrl}
              className="text-xs sm:text-sm font-bold text-indigo-700 hover:underline"
            >
              Диагностикалык тест барагы →
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <h1 className="text-xl sm:text-2xl font-extrabold mb-1">
            Тест суроолорун жана иштелме пландарды борборлоштуруп башкаруу
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mb-5">
            Админ кошкон суроолор жана сабактын иштелмелери 12 саатта өчпөйт —
            сиз өчүрмөйүнчө базада туруктуу сакталат жана тандалган класс,
            предмет, чейрекке гана байланат.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Класс
              </label>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {formatGradeTitle(g)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Предмет
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Чейрек
              </label>
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold"
              >
                {QUARTERS.map((q) => (
                  <option key={q} value={q}>
                    {q}-чейрек
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm p-4">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold p-4">
            {successMsg}
          </div>
        )}

        {/* 1. Сабактын иштелмеси / Презентация кошуу */}
        <form
          onSubmit={handleAddLessonMaterial}
          className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-extrabold">
            📁 1. Сабактын иштелмеси / Презентация кошуу ({gradeLabel} •{" "}
            {subjectLabel} • {selectedQuarter}-чейрек)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Материалдын түрү
              </label>
              <select
                value={materialType}
                onChange={(e) =>
                  setMaterialType(
                    e.target.value as "lesson_plan" | "presentation"
                  )
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold"
              >
                <option value="lesson_plan">Сабактын иштелмеси</option>
                <option value="presentation">Презентация</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Аталышы
              </label>
              <input
                type="text"
                required
                value={materialTitle}
                onChange={(e) => setMaterialTitle(e.target.value)}
                placeholder="Мисалы: 1-сабак. Дарыялардын түрлөрү"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Компьютерден файл тандоо (.pdf, .doc, .docx, .ppt, .pptx)
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={(e) => setMaterialFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:font-bold file:text-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Же файл шилтемеси (https://...)
              </label>
              <input
                type="url"
                value={materialFileUrl}
                onChange={(e) => setMaterialFileUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <input
            type="text"
            value={materialSummary}
            onChange={(e) => setMaterialSummary(e.target.value)}
            placeholder="Кыскача мүнөздөмө же максаты (милдеттүү эмес)"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />

          <textarea
            rows={4}
            value={materialContent}
            onChange={(e) => setMaterialContent(e.target.value)}
            placeholder="Сабактын иштелме планынын текстин жазыңыз же чаптаңыз..."
            className="w-full rounded-xl border border-slate-300 p-3.5 text-sm"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={materialSaving}
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
            >
              {materialSaving
                ? "Сакталууда..."
                : "Иштелме планды туруктуу сактоо"}
            </button>
          </div>
        </form>

        {/* Базадагы иштелме пландар жана презентациялар */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold">
            🗂️ Базадагы иштелме пландар жана презентациялар ({gradeLabel} •{" "}
            {subjectLabel} • {selectedQuarter}-чейрек): {materials.length}
          </h2>

          {materialsLoading ? (
            <p className="text-sm text-slate-500">Жүктөлүүдө...</p>
          ) : materials.length === 0 ? (
            <p className="text-sm text-slate-500">
              Бул бөлүмгө азырынча иштелме план же презентация кошула элек.
            </p>
          ) : (
            <div className="space-y-3">
              {materials.map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          m.material_type === "lesson_plan"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {m.material_type === "lesson_plan"
                          ? "Сабактын иштелмеси"
                          : "Презентация"}
                      </span>
                      <span className="font-bold text-sm text-slate-900">
                        {idx + 1}. {m.title}
                      </span>
                    </div>

                    {m.summary && (
                      <p className="text-xs text-slate-600">{m.summary}</p>
                    )}

                    {m.file_url && (
                      <a
                        href={m.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs font-bold text-blue-700 hover:underline"
                      >
                        Файлды / шилтемени ачуу ↗
                      </a>
                    )}

                    {m.content_text && (
                      <pre className="whitespace-pre-wrap text-xs text-slate-700 bg-white rounded-xl border border-slate-200 p-3 font-sans mt-1">
                        {m.content_text}
                      </pre>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteMaterial(m.id)}
                    className="shrink-0 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Өчүрүү
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2. Чейректик тестке бирден суроо кошуу */}
        <form
          onSubmit={handleAddSingle}
          className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-extrabold">
            ➕ 2. Чейректик тестке жаңы суроо кошуу ({gradeLabel} •{" "}
            {subjectLabel} • {selectedQuarter}-чейрек)
          </h2>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Суроонун тексти
            </label>
            <input
              type="text"
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Суроону жазыңыз..."
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={optionA}
              onChange={(e) => setOptionA(e.target.value)}
              placeholder="А варианты"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={optionB}
              onChange={(e) => setOptionB(e.target.value)}
              placeholder="Б варианты"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={optionC}
              onChange={(e) => setOptionC(e.target.value)}
              placeholder="В варианты"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={optionD}
              onChange={(e) => setOptionD(e.target.value)}
              placeholder="Г варианты"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Туура жооп
              </label>
              <select
                value={correctIndex}
                onChange={(e) => setCorrectIndex(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold"
              >
                <option value={0}>А варианты</option>
                <option value={1}>Б варианты</option>
                <option value={2}>В варианты</option>
                <option value={3}>Г варианты</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
            >
              {saving ? "Сакталууда..." : "Суроону сактоо"}
            </button>
          </div>
        </form>

        {/* Чейректик тестке бир нече суроону тез жүктөө (JSON / Текст) */}
        <form
          onSubmit={handleBulkImport}
          className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">
              ⚡ Бир нече суроону тез жүктөө
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkMode("json")}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                  bulkMode === "json"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => setBulkMode("text")}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                  bulkMode === "text"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                Текст (1, 2, 3...)
              </button>
            </div>
          </div>

          {bulkMode === "json" ? (
            <>
              <p className="text-xs text-slate-500">
                <code>correctIndex</code> мааниси: <code>0</code> = А,{" "}
                <code>1</code> = Б, <code>2</code> = В, <code>3</code> = Г.
              </p>
              <textarea
                rows={5}
                value={bulkJson}
                onChange={(e) => setBulkJson(e.target.value)}
                placeholder={`[\n  {\n    "question": "Суроонун тексти?",\n    "options": ["А жооп", "Б жооп", "В жооп", "Г жооп"],\n    "correctIndex": 0\n  }\n]`}
                className="w-full rounded-xl border border-slate-300 p-3.5 text-xs font-mono"
              />
            </>
          ) : (
            <>
              <p className="text-xs text-slate-500">
                Ар бир суроону бош сап менен бөлүңүз. Акырына{" "}
                <code>Жооп: А</code> деп жазсаңыз болот.
              </p>
              <textarea
                rows={6}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`1. Суроонун тексти?\nА) 1-вариант\nБ) 2-вариант\nВ) 3-вариант\nГ) 4-вариант\nЖооп: А\n\n2. Экинчи суроо?\nА) Вариант 1\nБ) Вариант 2\nВ) Вариант 3\nГ) Вариант 4\nЖооп: В`}
                className="w-full rounded-xl border border-slate-300 p-3.5 text-xs"
              />
            </>
          )}

          <button
            type="submit"
            disabled={bulkSaving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
          >
            {bulkSaving ? "Жүктөлүүдө..." : "Тизмени жүктөө"}
          </button>
        </form>

        {/* Тандалган бөлүмдөгү чейректик суроолордун тизмеси */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold">
            📋 Базадагы админ суроолору ({gradeLabel} • {subjectLabel} •{" "}
            {selectedQuarter}-чейрек): {questions.length}
          </h2>

          {loading ? (
            <p className="text-sm text-slate-500">Жүктөлүүдө...</p>
          ) : questions.length === 0 ? (
            <p className="text-sm text-slate-500">
              Бул бөлүмгө азырынча админ суроосу кошула элек.
            </p>
          ) : (
            <div className="space-y-3">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="font-bold text-sm text-slate-900">
                      {idx + 1}. {q.question}
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {q.options.map((opt, oIdx) => (
                        <span
                          key={oIdx}
                          className={`px-2.5 py-1 rounded-lg border ${
                            oIdx === q.correct_index
                              ? "bg-emerald-100 border-emerald-300 text-emerald-900 font-bold"
                              : "bg-white border-slate-200 text-slate-600"
                          }`}
                        >
                          {OPTION_LABELS[oIdx]}: {opt}
                          {oIdx === q.correct_index ? " ✓" : ""}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(q.id)}
                    className="shrink-0 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Өчүрүү
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Диагностикалык тестке суроо кошуу (ky / ru өзүнчө, аралашпайт) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">
                🩺 3. Диагностикалык тестке суроо кошуу ({gradeLabel} •{" "}
                {subjectLabel})
              </h2>
              <p className="text-xs text-slate-500">
                Кыргызча жана орусча суроолор өз-өзүнчө тил менен (ky / ru)
                сакталат — бир тил экинчи тилге аралашпай чыгат.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDiagLang("ky")}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                  diagLang === "ky"
                    ? "bg-blue-700 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                Кыргызча тизме (ky)
              </button>
              <button
                type="button"
                onClick={() => setDiagLang("ru")}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                  diagLang === "ru"
                    ? "bg-indigo-700 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                Орусча тизме (ru)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Кыргызча диагностикалык блок */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-blue-900">
                  🇰🇬 Кыргызча (ky)
                </span>
                <button
                  type="button"
                  disabled={diagTranslating}
                  onClick={() => handleDiagTranslate("ky_to_ru")}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3 py-1.5 cursor-pointer disabled:opacity-60"
                >
                  {diagTranslating ? "Которулууда..." : "⚡ Орусчага которуу →"}
                </button>
              </div>

              <input
                type="text"
                value={diagSectionKy}
                onChange={(e) => setDiagSectionKy(e.target.value)}
                placeholder="Бөлүм (кыргызча), мис: 1-бөлүм: Негизги түшүнүктөр"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold"
              />

              <input
                type="text"
                value={diagKyQuestion}
                onChange={(e) => setDiagKyQuestion(e.target.value)}
                placeholder="Диагностикалык суроо (кыргызча)..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {diagKyOptions.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...diagKyOptions];
                      next[idx] = e.target.value;
                      setDiagKyOptions(next);
                    }}
                    placeholder={`${OPTION_LABELS[idx]} варианты`}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                ))}
              </div>
            </div>

            {/* Орусча диагностикалык блок */}
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-indigo-900">
                  🇷🇺 Орусча / Русский (ru)
                </span>
                <button
                  type="button"
                  disabled={diagTranslating}
                  onClick={() => handleDiagTranslate("ru_to_ky")}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3 py-1.5 cursor-pointer disabled:opacity-60"
                >
                  {diagTranslating ? "Которулууда..." : "← Кыргызчага которуу"}
                </button>
              </div>

              <input
                type="text"
                value={diagSectionRu}
                onChange={(e) => setDiagSectionRu(e.target.value)}
                placeholder="Раздел (на русском), напр.: Раздел 1: Основные понятия"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold"
              />

              <input
                type="text"
                value={diagRuQuestion}
                onChange={(e) => setDiagRuQuestion(e.target.value)}
                placeholder="Диагностический вопрос (на русском)..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {diagRuOptions.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...diagRuOptions];
                      next[idx] = e.target.value;
                      setDiagRuOptions(next);
                    }}
                    placeholder={`${OPTION_LABELS[idx]} вариант`}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                ))}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold p-3">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3">
              {successMsg}
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Туура жооп
              </label>
              <select
                value={diagCorrectIndex}
                onChange={(e) => setDiagCorrectIndex(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold"
              >
                <option value={0}>А варианты</option>
                <option value={1}>Б варианты</option>
                <option value={2}>В варианты</option>
                <option value={3}>Г варианты</option>
              </select>
            </div>

            <button
              type="button"
              disabled={diagSaving}
              onClick={handleAddDiagnosticQuestion}
              className="bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
            >
              {diagSaving
                ? "Сакталууда..."
                : "Диагностикалык суроону сактоо"}
            </button>
          </div>

          {/* Диагностикалык тестке көп суроону бир жүктөө */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800">
                ⚡ Көп диагностикалык суроону бир жүктөө ({diagLang})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDiagBulkMode("json")}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    diagBulkMode === "json"
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => setDiagBulkMode("text")}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    diagBulkMode === "text"
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  Текст
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={diagBulkInput}
              onChange={(e) => setDiagBulkInput(e.target.value)}
              placeholder={
                diagBulkMode === "json"
                  ? `[\n  {\n    "section_title": "1-бөлүм",\n    "question": "Суроо?",\n    "options": ["А", "Б", "В", "Г"],\n    "correctIndex": 0\n  }\n]`
                  : `1. Суроо?\nА) Вариант 1\nБ) Вариант 2\nВ) Вариант 3\nГ) Вариант 4\nЖооп: А`
              }
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs font-mono"
            />

            <div className="flex justify-end">
              <button
                type="button"
                disabled={diagBulkSaving}
                onClick={handleBulkDiagnosticImport}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {diagBulkSaving
                  ? "Жүктөлүүдө..."
                  : "Диагностикалык тизмени жүктөө"}
              </button>
            </div>
          </div>

          {/* Тандалган тилдеги диагностикалык суроолордун тизмеси */}
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">
              🩺 Базадагы диагностикалык суроолор ({gradeLabel} •{" "}
              {subjectLabel} • {diagLang === "ru" ? "Орусча" : "Кыргызча"}):{" "}
              {diagQuestions.length}
            </h3>

            {diagLoading ? (
              <p className="text-xs text-slate-500">Жүктөлүүдө...</p>
            ) : diagQuestions.length === 0 ? (
              <p className="text-xs text-slate-500">
                Бул класс, предмет жана тандалган тил боюнча азырынча
                диагностикалык суроо жок.
              </p>
            ) : (
              <div className="space-y-2.5">
                {diagQuestions.map((dq, idx) => (
                  <div
                    key={dq.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-slate-900">
                        {idx + 1}.{" "}
                        <span className="text-blue-800">
                          [{dq.section_title}]
                        </span>{" "}
                        {dq.question_text}
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {dq.options.map((opt, oIdx) => (
                          <span
                            key={oIdx}
                            className={`px-2 py-0.5 rounded-lg border ${
                              oIdx === dq.correct_index
                                ? "bg-emerald-100 border-emerald-300 text-emerald-900 font-bold"
                                : "bg-white border-slate-200 text-slate-600"
                            }`}
                          >
                            {OPTION_LABELS[oIdx]}: {opt}
                            {oIdx === dq.correct_index ? " ✓" : ""}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteDiagnosticQuestion(dq.id)}
                      className="shrink-0 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      Өчүрүү
                    </button>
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
