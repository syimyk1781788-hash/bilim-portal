"use client";

import React, {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface MaterialItem {
  id: string;
  grade: number | string;
  subject: string;
  quarter: number;
  kind: "presentation" | "lesson_plan" | string;
  title: string;
  topic?: string | null;
  summary?: string | null;
  content_text?: string | null;
  file_url?: string | null;
}

const SUBJECT_MAP: Record<
  string,
  { code: string; label: string; aliases: string[] }
> = {
  math: { code: "math", label: "Математика", aliases: ["math", "matematika"] },
  matematika: {
    code: "matematika",
    label: "Математика",
    aliases: ["math", "matematika"],
  },
  algebra: { code: "algebra", label: "Алгебра", aliases: ["algebra"] },
  geometry: {
    code: "geometry",
    label: "Геометрия",
    aliases: ["geometry", "geometriya"],
  },
  geometriya: {
    code: "geometriya",
    label: "Геометрия",
    aliases: ["geometry", "geometriya"],
  },
  kyrgyz: {
    code: "kyrgyz",
    label: "Кыргыз тили",
    aliases: ["kyrgyz", "kyrgyz-tili", "kyrgyz-language"],
  },
  "kyrgyz-tili": {
    code: "kyrgyz-tili",
    label: "Кыргыз тили",
    aliases: ["kyrgyz", "kyrgyz-tili", "kyrgyz-language"],
  },
  "kyrgyz-language": {
    code: "kyrgyz-language",
    label: "Кыргыз тили",
    aliases: ["kyrgyz", "kyrgyz-tili", "kyrgyz-language"],
  },
  "kyrgyz-adabiyaty": {
    code: "kyrgyz-adabiyaty",
    label: "Кыргыз адабияты",
    aliases: ["kyrgyz-adabiyaty", "kyrgyz-literature", "kyrgyz_literature"],
  },
  "kyrgyz-literature": {
    code: "kyrgyz_literature",
    label: "Кыргыз адабияты",
    aliases: ["kyrgyz-adabiyaty", "kyrgyz-literature", "kyrgyz_literature"],
  },
  kyrgyz_literature: {
    code: "kyrgyz_literature",
    label: "Кыргыз адабияты",
    aliases: ["kyrgyz-adabiyaty", "kyrgyz-literature", "kyrgyz_literature"],
  },
  russian: {
    code: "russian",
    label: "Орус тили",
    aliases: ["russian", "orus-tili"],
  },
  "orus-tili": {
    code: "orus-tili",
    label: "Орус тили",
    aliases: ["russian", "orus-tili"],
  },
  "russian-literature": {
    code: "russian_literature",
    label: "Орус адабияты",
    aliases: ["russian-literature", "russian_literature"],
  },
  russian_literature: {
    code: "russian_literature",
    label: "Орус адабияты",
    aliases: ["russian-literature", "russian_literature"],
  },
  english: {
    code: "english",
    label: "Англис тили",
    aliases: ["english", "anglis-tili"],
  },
  "anglis-tili": {
    code: "anglis-tili",
    label: "Англис тили",
    aliases: ["english", "anglis-tili"],
  },
  history: { code: "history", label: "Тарых", aliases: ["history", "taryh"] },
  taryh: { code: "taryh", label: "Тарых", aliases: ["history", "taryh"] },
  geography: {
    code: "geography",
    label: "География",
    aliases: ["geography", "geografiya"],
  },
  geografiya: {
    code: "geografiya",
    label: "География",
    aliases: ["geography", "geografiya"],
  },
  biology: {
    code: "biology",
    label: "Биология",
    aliases: ["biology", "biologiya"],
  },
  biologiya: {
    code: "biologiya",
    label: "Биология",
    aliases: ["biology", "biologiya"],
  },
  physics: {
    code: "physics",
    label: "Физика",
    aliases: ["physics", "fizika"],
  },
  fizika: {
    code: "fizika",
    label: "Физика",
    aliases: ["physics", "fizika"],
  },
  chemistry: {
    code: "chemistry",
    label: "Химия",
    aliases: ["chemistry", "himiya"],
  },
  himiya: {
    code: "himiya",
    label: "Химия",
    aliases: ["chemistry", "himiya"],
  },
  informatics: {
    code: "informatics",
    label: "Информатика",
    aliases: ["informatics", "informatika"],
  },
  informatika: {
    code: "informatika",
    label: "Информатика",
    aliases: ["informatics", "informatika"],
  },
  "adam-jana-koom": {
    code: "civics",
    label: "Адам жана коом",
    aliases: ["adam-jana-koom", "civics"],
  },
  civics: {
    code: "civics",
    label: "Адам жана коом",
    aliases: ["adam-jana-koom", "civics"],
  },
  music: { code: "music", label: "Музыка", aliases: ["music", "muzyka"] },
  muzyka: { code: "muzyka", label: "Музыка", aliases: ["music", "muzyka"] },
  art: {
    code: "art",
    label: "Көркөм өнөр",
    aliases: ["art", "korkom-onor"],
  },
  "korkom-onor": {
    code: "korkom-onor",
    label: "Көркөм өнөр",
    aliases: ["art", "korkom-onor"],
  },
  pe: {
    code: "pe",
    label: "Дене тарбия",
    aliases: ["pe", "dene-tarbiya"],
  },
  "dene-tarbiya": {
    code: "dene-tarbiya",
    label: "Дене тарбия",
    aliases: ["pe", "dene-tarbiya"],
  },
  technology: {
    code: "technology",
    label: "Технология",
    aliases: ["technology", "tehnologiya"],
  },
  tehnologiya: {
    code: "tehnologiya",
    label: "Технология",
    aliases: ["technology", "tehnologiya"],
  },
  astronomy: {
    code: "astronomy",
    label: "Астрономия",
    aliases: ["astronomy", "astronomiya"],
  },
  astronomiya: {
    code: "astronomiya",
    label: "Астрономия",
    aliases: ["astronomy", "astronomiya"],
  },
  ecology: {
    code: "ecology",
    label: "Экология",
    aliases: ["ecology", "ekologiya"],
  },
  ekologiya: {
    code: "ekologiya",
    label: "Экология",
    aliases: ["ecology", "ekologiya"],
  },
  ethics: { code: "ethics", label: "Адеп", aliases: ["ethics", "adep"] },
  adep: { code: "adep", label: "Адеп", aliases: ["ethics", "adep"] },
  reading: {
    code: "reading",
    label: "Адабий окуу",
    aliases: ["reading", "adabiy-okuu"],
  },
  "adabiy-okuu": {
    code: "adabiy-okuu",
    label: "Адабий окуу",
    aliases: ["reading", "adabiy-okuu"],
  },
  homeland: {
    code: "homeland",
    label: "Мекен таануу",
    aliases: ["homeland", "meken-taanuu"],
  },
  "meken-taanuu": {
    code: "meken-taanuu",
    label: "Мекен таануу",
    aliases: ["homeland", "meken-taanuu"],
  },
  "world-history": {
    code: "world_history",
    label: "Дүйнө тарыхы",
    aliases: ["world-history", "world_history"],
  },
  world_history: {
    code: "world_history",
    label: "Дүйнө тарыхы",
    aliases: ["world-history", "world_history"],
  },
  "kyrgyzstan-history": {
    code: "kyrgyzstan_history",
    label: "Кыргызстан тарыхы",
    aliases: ["kyrgyzstan-history", "kyrgyzstan_history"],
  },
  kyrgyzstan_history: {
    code: "kyrgyzstan_history",
    label: "Кыргызстан тарыхы",
    aliases: ["kyrgyzstan-history", "kyrgyzstan_history"],
  },
  german: {
    code: "german",
    label: "Немис тили",
    aliases: ["german", "nemis-tili"],
  },
  "nemis-tili": {
    code: "nemis-tili",
    label: "Немис тили",
    aliases: ["german", "nemis-tili"],
  },
  french: {
    code: "french",
    label: "Француз тили",
    aliases: ["french", "francuz-tili"],
  },
  "francuz-tili": {
    code: "francuz-tili",
    label: "Француз тили",
    aliases: ["french", "francuz-tili"],
  },
  turkish: {
    code: "turkish",
    label: "Түрк тили",
    aliases: ["turkish", "turk-tili"],
  },
  "turk-tili": {
    code: "turk-tili",
    label: "Түрк тили",
    aliases: ["turkish", "turk-tili"],
  },
  "pre-military": {
    code: "pre_military",
    label: "Аскерге чейинки даярдык",
    aliases: ["pre-military", "pre_military"],
  },
  pre_military: {
    code: "pre_military",
    label: "Аскерге чейинки даярдык",
    aliases: ["pre-military", "pre_military"],
  },
  "life-safety": {
    code: "life_safety",
    label: "Жашоо коопсуздугу",
    aliases: ["life-safety", "life_safety"],
  },
  life_safety: {
    code: "life_safety",
    label: "Жашоо коопсуздугу",
    aliases: ["life-safety", "life_safety"],
  },
  drawing: { code: "drawing", label: "Чийүү", aliases: ["drawing", "chiyuu"] },
  chiyuu: { code: "chiyuu", label: "Чийүү", aliases: ["drawing", "chiyuu"] },
};

function safeDecode(val: string): string {
  if (!val) return "";
  try {
    return decodeURIComponent(val);
  } catch {
    return val;
  }
}

function compactGradeKey(val: unknown): string {
  return safeDecode(String(val ?? ""))
    .replace(/\s+/g, "")
    .trim()
    .toLowerCase();
}

function isSpecial7_11(val: unknown): boolean {
  const k = compactGradeKey(val);
  return k === "7-класс(11)" || k === "7(11)" || k.includes("7-класс(11)");
}

function isSpecial7_12(val: unknown): boolean {
  const k = compactGradeKey(val);
  return k === "7-класс(12)" || k === "7(12)" || k.includes("7-класс(12)");
}

function matchesGradeStrict(
  rowGrade: number | string | null | undefined,
  currentGradeRaw: string
): boolean {
  if (rowGrade === null || rowGrade === undefined) return false;
  const rowKey = compactGradeKey(rowGrade);
  const curKey = compactGradeKey(currentGradeRaw);
  if (!rowKey || !curKey) return false;

  if (isSpecial7_11(curKey)) return isSpecial7_11(rowKey);
  if (isSpecial7_12(curKey)) return isSpecial7_12(rowKey);

  if (isSpecial7_11(rowKey) || isSpecial7_12(rowKey)) return false;

  const curNum = curKey.replace(/-класс$/i, "").match(/^(\d+)/)?.[1];
  const rowNum = rowKey.replace(/-класс$/i, "").match(/^(\d+)/)?.[1];
  if (curNum && rowNum) return curNum === rowNum;

  return rowKey === curKey;
}

function formatGradeLabel(rawGrade: string): string {
  const decoded = safeDecode(rawGrade).trim();
  if (!decoded) return "5-класс";
  if (decoded === "7-класс(11)" || decoded === "7-класс(12)") {
    return decoded;
  }
  const cleaned = decoded.replace(/-класс$/i, "").trim();
  if (cleaned === "7-класс(11)" || cleaned === "7-класс(12)") {
    return cleaned;
  }
  return `${cleaned}-класс`;
}

function getGradeQueryCandidates(rawGrade: string): Array<number | string> {
  const decoded = safeDecode(rawGrade).trim();
  const candidates: Array<number | string> = [];

  if (decoded) {
    candidates.push(decoded);
  }

  const cleaned = decoded.replace(/-класс$/i, "").trim();
  if (cleaned) {
    candidates.push(cleaned);
  }

  const leadingNumberMatch = decoded.match(/^(\d+)/);
  if (leadingNumberMatch) {
    const num = Number(leadingNumberMatch[1]);
    if (!Number.isNaN(num)) {
      candidates.push(num);
    }
  } else if (/^\d+$/.test(decoded)) {
    candidates.push(Number(decoded));
  }

  return Array.from(new Set(candidates));
}

function detectMaterialKind(
  rawKind?: string | null,
  fileUrl?: string | null,
  title?: string | null
): "presentation" | "lesson_plan" {
  const val = String(rawKind || "")
    .trim()
    .toLowerCase();

  if (
    val.includes("present") ||
    val.includes("prezint") ||
    val.includes("презент") ||
    val.includes("слайд") ||
    val.includes("slide") ||
    val.includes("ppt")
  ) {
    return "presentation";
  }

  const url = String(fileUrl || "").toLowerCase();
  if (
    /\.(ppt|pptx)(\?|#|$)/i.test(url) ||
    url.includes("presentation") ||
    url.includes("prezint")
  ) {
    return "presentation";
  }

  const t = String(title || "").toLowerCase();
  const looksLikeLessonPlan =
    t.includes("иштелме") ||
    t.includes("конспект") ||
    t.includes("план") ||
    val.includes("lesson");

  if (!looksLikeLessonPlan && (t.includes("презентация") || t.includes("слайд"))) {
    return "presentation";
  }

  return "lesson_plan";
}

function isExactGradeForPresentation(
  rowGrade: number | string | null | undefined,
  currentGradeRaw: string
): boolean {
  return matchesGradeStrict(rowGrade, currentGradeRaw);
}

function extractTopicOrderNumber(item: MaterialItem): number | null {
  const text = `${item.title || ""} ${item.topic || ""}`.trim();
  const temaMatch = text.match(
    /(?:^|\s)(\d+)\s*[-–—.)]?\s*(?:тема|сабак|параграф|практикалык)/i
  );
  if (temaMatch) {
    return Number(temaMatch[1]);
  }
  const leadingMatch = text.match(/^(\d+)(?:[\s.\-–—:)]|$)/);
  if (leadingMatch) {
    return Number(leadingMatch[1]);
  }
  return null;
}

function sortMaterialsByTopicOrder(items: MaterialItem[]): MaterialItem[] {
  return items
    .map((item, originalIndex) => ({
      item,
      originalIndex,
      orderNum: extractTopicOrderNumber(item),
    }))
    .sort((a, b) => {
      if (a.orderNum !== null && b.orderNum !== null) {
        if (a.orderNum !== b.orderNum) return a.orderNum - b.orderNum;
        return a.originalIndex - b.originalIndex;
      }
      if (a.orderNum !== null) return -1;
      if (b.orderNum !== null) return 1;
      return a.originalIndex - b.originalIndex;
    })
    .map((entry) => entry.item);
}

function isPdfFile(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  const cleanUrl = rawUrl.trim().split("#")[0].split("?")[0].toLowerCase();
  return cleanUrl.endsWith(".pdf");
}

function getSinglePagePdfUrl(rawUrl: string, page: number): string {
  const cleanUrl = rawUrl.trim().split("#")[0];
  return `${cleanUrl}#page=${page}&toolbar=0&navpanes=0&scrollbar=0&view=FitH`;
}

function getOfficeEmbedUrl(rawUrl: string): string {
  const cleanUrl = rawUrl.trim().split("#")[0];
  return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
    cleanUrl
  )}`;
}

function PresentationAndPlanPageContent() {
  const params = useParams();
  const router = useRouter();

  const rawGrade = safeDecode(String(params?.grade || "5"));
  const gradeDisplay = formatGradeLabel(rawGrade);
  const rawSubject = safeDecode(String(params?.subject || "")).toLowerCase();

  const subjectInfo = useMemo(() => {
    const mapped = SUBJECT_MAP[rawSubject];
    if (mapped) {
      return mapped;
    }
    const cleanSlug = rawSubject.replace(/-/g, " ");
    return {
      code: rawSubject,
      label: cleanSlug,
      aliases: Array.from(new Set([rawSubject, cleanSlug])),
    };
  }, [rawSubject]);

  const [selectedQuarter, setSelectedQuarter] = useState<number | null>(null);
  const [activeFolder, setActiveFolder] = useState<
    "lesson_plan" | "presentation"
  >("lesson_plan");
  const [quarterCounts, setQuarterCounts] = useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  });
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [activePresentation, setActivePresentation] =
    useState<MaterialItem | null>(null);
  const [activeLessonPlanReader, setActiveLessonPlanReader] =
    useState<MaterialItem | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showLessonNotes, setShowLessonNotes] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);

  const resetQuarterView = useCallback(() => {
    setSelectedQuarter(null);
    setActiveFolder("lesson_plan");
    setSearchQuery("");
    setMaterials([]);
    setLoading(false);
    setActivePresentation(null);
    setActiveLessonPlanReader(null);
    setCurrentPage(1);
    setShowLessonNotes(false);
  }, []);

  const fetchAllMaterialsForSubject = useCallback(async () => {
    const gradeCandidates = getGradeQueryCandidates(rawGrade);
    const combined: MaterialItem[] = [];

    const { data: adminRows } = await supabase
      .from("lesson_materials")
      .select("*")
      .in("subject", subjectInfo.aliases)
      .order("created_at", { ascending: true });

    if (adminRows && Array.isArray(adminRows)) {
      for (const r of adminRows as Array<{
        id: string;
        grade: number | string;
        subject: string;
        quarter: number;
        material_type?: string;
        kind?: string;
        type?: string;
        category?: string;
        title: string;
        summary?: string | null;
        content_text?: string | null;
        file_url?: string | null;
      }>) {
        const matchesGrade =
          gradeCandidates.length === 0 || matchesGradeStrict(r.grade, rawGrade);

        if (matchesGrade) {
          const rawKind =
            r.kind || r.material_type || r.type || r.category || "lesson_plan";
          combined.push({
            id: `lm-${r.id}`,
            grade: r.grade,
            subject: r.subject,
            quarter: Number(r.quarter),
            kind: detectMaterialKind(rawKind, r.file_url, r.title),
            title: r.title,
            topic: r.summary || null,
            summary: r.summary || null,
            content_text: r.content_text || null,
            file_url: r.file_url || "",
          });
        }
      }
    }

    const { data: legacyRows } = await supabase
      .from("materials")
      .select("*")
      .in("subject", subjectInfo.aliases)
      .order("created_at", { ascending: true });

    if (legacyRows && Array.isArray(legacyRows)) {
      for (const r of legacyRows as Array<
        MaterialItem & {
          material_type?: string;
          type?: string;
          category?: string;
        }
      >) {
        const matchesGrade =
          gradeCandidates.length === 0 || matchesGradeStrict(r.grade, rawGrade);

        if (matchesGrade) {
          const rawKind =
            r.kind || r.material_type || r.type || r.category || "lesson_plan";
          combined.push({
            ...r,
            id: `mat-${r.id}`,
            quarter: Number(r.quarter),
            kind: detectMaterialKind(rawKind, r.file_url, r.title),
          });
        }
      }
    }

    return combined;
  }, [rawGrade, subjectInfo.aliases]);

  const fetchQuarterAvailability = useCallback(async () => {
    const all = await fetchAllMaterialsForSubject();
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const row of all) {
      if (row.quarter >= 1 && row.quarter <= 4) {
        counts[row.quarter] = (counts[row.quarter] || 0) + 1;
      }
    }
    setQuarterCounts(counts);
  }, [fetchAllMaterialsForSubject]);

  useEffect(() => {
    resetQuarterView();
    fetchQuarterAvailability();

    const handlePageShow = () => {
      resetQuarterView();
      fetchQuarterAvailability();
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [rawGrade, rawSubject, resetQuarterView, fetchQuarterAvailability]);

  useEffect(() => {
    if (selectedQuarter === null) {
      setMaterials([]);
      setLoading(false);
      return;
    }

    let isMounted = true;

    async function loadQuarterMaterials() {
      setLoading(true);
      const all = await fetchAllMaterialsForSubject();
      if (!isMounted) return;
      const filtered = sortMaterialsByTopicOrder(
        all.filter((m) => m.quarter === selectedQuarter)
      );
      setMaterials(filtered);
      setLoading(false);
    }

    loadQuarterMaterials();
    return () => {
      isMounted = false;
    };
  }, [selectedQuarter, fetchAllMaterialsForSubject]);

  const handleSelectQuarter = useCallback(
    (q: number) => {
      if (selectedQuarter === q) {
        resetQuarterView();
        return;
      }
      if ((quarterCounts[q] || 0) <= 0) {
        return;
      }
      setSearchQuery("");
      setActiveFolder("lesson_plan");
      setSelectedQuarter(q);
    },
    [selectedQuarter, quarterCounts, resetQuarterView]
  );

  const handleBackClick = useCallback(() => {
    if (selectedQuarter !== null) {
      resetQuarterView();
      return;
    }
    router.back();
  }, [selectedQuarter, resetQuarterView, router]);

  const openPresentation = useCallback((item: MaterialItem) => {
    if (!item.file_url && !item.content_text) return;
    setCurrentPage(1);
    setShowLessonNotes(false);
    setActivePresentation(item);
  }, []);

  const handleCopyLessonText = useCallback(async (item: MaterialItem) => {
    const textToCopy = [
      item.title,
      item.summary || "",
      item.content_text || "",
    ]
      .filter(Boolean)
      .join("\n\n");

    if (textToCopy && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(textToCopy);
        setCopiedId(item.id);
        setTimeout(() => setCopiedId(null), 2000);
      } catch {
        // ignore clipboard error
      }
    }
  }, []);

  const handleTransferLessonPlan = useCallback(
    async (item: MaterialItem) => {
      await handleCopyLessonText(item);
      if (item.file_url) {
        window.open(item.file_url, "_blank", "noopener,noreferrer");
      }
    },
    [handleCopyLessonText]
  );

  const goToSlide = useCallback((direction: "next" | "prev") => {
    setCurrentPage((prev) => {
      if (direction === "next") return prev + 1;
      return prev > 1 ? prev - 1 : 1;
    });
  }, []);

  const handleSlideStageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest("button, select, aside")) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      if (clickX < rect.width * 0.35) {
        goToSlide("prev");
      } else {
        goToSlide("next");
      }
    },
    [goToSlide]
  );

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && stageRef.current) {
        await stageRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  const closeViewer = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore
      }
    }
    setIsFullscreen(false);
    setShowLessonNotes(false);
    setCurrentPage(1);
    setActivePresentation(null);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!activePresentation) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) {
        closeViewer();
      } else if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        goToSlide("next");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToSlide("prev");
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activePresentation, closeViewer, goToSlide, toggleFullscreen]);

  const presentations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = materials.filter((m) => {
      if (m.kind !== "presentation") return false;
      if (!isExactGradeForPresentation(m.grade, rawGrade)) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.topic || "").toLowerCase().includes(q) ||
        (m.content_text || "").toLowerCase().includes(q)
      );
    });
    return sortMaterialsByTopicOrder(list);
  }, [materials, rawGrade, searchQuery]);

  const lessonPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = materials.filter((m) => {
      if (m.kind !== "lesson_plan") return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.topic || "").toLowerCase().includes(q) ||
        (m.content_text || "").toLowerCase().includes(q)
      );
    });
    return sortMaterialsByTopicOrder(list);
  }, [materials, searchQuery]);

  const relatedLessonPlan = useMemo(() => {
    if (!activePresentation) return null;
    const orderNum = extractTopicOrderNumber(activePresentation);
    if (orderNum === null) return null;
    return (
      lessonPlans.find((lp) => extractTopicOrderNumber(lp) === orderNum) || null
    );
  }, [activePresentation, lessonPlans]);

  const hasPresentations = presentations.length > 0;
  const hasLessonPlans = lessonPlans.length > 0;
  const hasAnyMaterialInQuarter = hasPresentations || hasLessonPlans;
  const visibleItems =
    activeFolder === "lesson_plan" ? lessonPlans : presentations;

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-slate-50 via-white to-blue-50/40 text-slate-900">
      {activeLessonPlanReader && (
        <div
          onClick={() => setActiveLessonPlanReader(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-emerald-50/60 px-5 py-4">
              <div>
                <div className="text-[11px] font-extrabold text-emerald-700">
                  {gradeDisplay} • {subjectInfo.label} •{" "}
                  {activeLessonPlanReader.quarter}-чейрек • Сабактын иштелмеси
                </div>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-900 sm:text-lg">
                  {activeLessonPlanReader.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveLessonPlanReader(null)}
                className="rounded-xl bg-slate-200/80 px-3 py-1.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-300"
              >
                ✕ Жабуу
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-slate-800">
              {activeLessonPlanReader.summary && (
                <div className="mb-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 text-xs font-semibold text-emerald-950">
                  {activeLessonPlanReader.summary}
                </div>
              )}

              {activeLessonPlanReader.content_text ? (
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
                  {activeLessonPlanReader.content_text}
                </pre>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-xs text-slate-500">
                  Текст түрүндөгү конспект жазылган эмес. Төмөнкү «Файлды
                  өткөрүү / Ачуу» баскычы аркылуу тиркелген файлды ача
                  аласыз.
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => handleCopyLessonText(activeLessonPlanReader)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 transition hover:bg-slate-100"
              >
                {copiedId === activeLessonPlanReader.id
                  ? "✓ Текст көчүрүлдү"
                  : "📋 Текстти көчүрүү"}
              </button>

              {activeLessonPlanReader.file_url && (
                <button
                  type="button"
                  onClick={() => handleTransferLessonPlan(activeLessonPlanReader)}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700"
                >
                  ⬇ Файлды өткөрүү / Ачуу
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {activePresentation && (
        <div
          ref={stageRef}
          className="fixed inset-0 z-50 flex h-screen w-screen flex-col bg-[#071936] select-none"
        >
          {!isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/95 px-4 py-2.5 text-white">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-blue-300">
                  {gradeDisplay} • {subjectInfo.label} •{" "}
                  {activePresentation.quarter}-чейрек • Слайд: {currentPage}
                </div>
                <div className="truncate text-sm font-extrabold">
                  {activePresentation.title}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(relatedLessonPlan ||
                  activePresentation.summary ||
                  activePresentation.content_text) && (
                  <button
                    type="button"
                    onClick={() => setShowLessonNotes((prev) => !prev)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      showLessonNotes
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {showLessonNotes
                      ? "📖 Конспектти жабуу"
                      : "📖 Сабактын конспекти"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95"
                >
                  ⛶ Толук экран
                </button>

                <button
                  type="button"
                  onClick={closeViewer}
                  className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-500 active:scale-95"
                >
                  ✕ Жабуу
                </button>
              </div>
            </div>
          )}

          {isFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              className="fixed top-3 right-3 z-50 rounded-xl bg-slate-950/50 px-3 py-1.5 text-xs font-bold text-white/70 opacity-30 transition hover:bg-slate-950/90 hover:text-white hover:opacity-100"
            >
              🗗 Кичирейтүү
            </button>
          )}

          <div
            onClick={handleSlideStageClick}
            className="relative flex flex-1 cursor-pointer overflow-hidden bg-[#071936]"
          >
            <div className="flex h-full flex-1 items-center justify-center overflow-hidden p-2 sm:p-4">
              {activePresentation.file_url ? (
                isPdfFile(activePresentation.file_url) ? (
                  <iframe
                    key={`${activePresentation.id}-${currentPage}`}
                    src={getSinglePagePdfUrl(
                      activePresentation.file_url,
                      currentPage
                    )}
                    title={activePresentation.title}
                    className="h-full w-full rounded-xl border-0 bg-white"
                  />
                ) : (
                  <iframe
                    src={getOfficeEmbedUrl(activePresentation.file_url)}
                    title={activePresentation.title}
                    className="h-full w-full rounded-xl border-0 bg-white"
                    allowFullScreen
                  />
                )
              ) : (
                <div className="max-w-2xl rounded-3xl border border-white/15 bg-white/5 p-6 text-white">
                  <h2 className="text-xl font-extrabold">
                    {activePresentation.title}
                  </h2>
                  {activePresentation.summary && (
                    <p className="mt-2 text-sm text-blue-200">
                      {activePresentation.summary}
                    </p>
                  )}
                  {activePresentation.content_text && (
                    <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-100">
                      {activePresentation.content_text}
                    </pre>
                  )}
                </div>
              )}
            </div>

            {showLessonNotes && !isFullscreen && (
              <aside className="w-full max-w-md cursor-default overflow-y-auto border-l border-white/10 bg-slate-900/98 p-5 text-slate-100 shadow-2xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-300">
                    Сабак өтүү конспекти
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowLessonNotes(false)}
                    className="rounded-lg px-2 py-1 text-xs font-bold text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <h3 className="text-base font-extrabold text-white">
                  {relatedLessonPlan?.title || activePresentation.title}
                </h3>

                {(relatedLessonPlan?.summary || activePresentation.summary) && (
                  <p className="mt-2 rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-blue-200">
                    {relatedLessonPlan?.summary || activePresentation.summary}
                  </p>
                )}

                <div className="mt-4 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">
                  {relatedLessonPlan?.content_text ||
                    activePresentation.content_text ||
                    "Бул тема боюнча кошумча текст жазыла элек."}
                </div>
              </aside>
            )}
          </div>

          <button
            type="button"
            onClick={() => goToSlide("prev")}
            disabled={currentPage <= 1}
            className="fixed bottom-4 left-4 z-50 flex h-11 items-center justify-center rounded-2xl bg-slate-950/75 px-4 text-xs font-extrabold text-white shadow-xl ring-1 ring-white/15 backdrop-blur opacity-30 transition hover:bg-slate-950 hover:opacity-100 active:scale-95 disabled:opacity-15 sm:h-12 sm:px-5 sm:text-sm"
          >
            ← Мурунку
          </button>

          <button
            type="button"
            onClick={() => goToSlide("next")}
            className="fixed bottom-4 right-4 z-50 flex h-11 items-center justify-center rounded-2xl bg-blue-600/80 px-5 text-xs font-extrabold text-white shadow-xl backdrop-blur opacity-35 transition hover:bg-blue-600 hover:opacity-100 active:scale-95 sm:h-12 sm:px-6 sm:text-sm"
          >
            Кийинки →
          </button>
        </div>
      )}

      <div className="w-full px-3 py-4 sm:px-6 sm:py-6 lg:px-10">
        <div className="mb-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleBackClick}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  ← Артка
                </button>
                <span className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                  {gradeDisplay}
                </span>
                <span className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">
                  {subjectInfo.label}
                </span>
                {selectedQuarter !== null && (
                  <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                    {selectedQuarter}-чейрек
                  </span>
                )}
              </div>

              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Сабактын иштелмеси жана презентация
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Материал жүктөлгөн чейректи басып кириңиз.
              </p>
            </div>

            {selectedQuarter !== null && hasAnyMaterialInQuarter && (
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:shrink-0 sm:items-center">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5">
                  <div className="text-[11px] font-semibold text-emerald-600">
                    Сабактын иштелмеси
                  </div>
                  <div className="text-lg font-extrabold text-emerald-900">
                    {lessonPlans.length}
                  </div>
                </div>
                <div className="rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-2.5">
                  <div className="text-[11px] font-semibold text-blue-600">
                    Презентация
                  </div>
                  <div className="text-lg font-extrabold text-blue-900">
                    {presentations.length}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:grid-cols-4 sm:gap-3">
            {[1, 2, 3, 4].map((q) => {
              const count = quarterCounts[q] || 0;
              const isActive = selectedQuarter === q;
              const isEnabled = count > 0 || isActive;

              return (
                <button
                  key={q}
                  type="button"
                  disabled={!isEnabled}
                  onClick={() => handleSelectQuarter(q)}
                  className={`flex flex-col items-center justify-center rounded-2xl border px-3 py-3 text-sm font-bold transition-all sm:px-4 sm:py-3.5 ${
                    isActive
                      ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : isEnabled
                      ? "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-300 hover:bg-white cursor-pointer"
                      : "border-slate-100 bg-slate-50/40 text-slate-300 cursor-not-allowed"
                  }`}
                >
                  <span className="text-sm sm:text-base">{q}-чейрек</span>
                  <span
                    className={`mt-0.5 text-[11px] font-medium ${
                      isActive
                        ? "text-blue-100"
                        : isEnabled
                        ? "text-slate-500"
                        : "text-slate-300"
                    }`}
                  >
                    {isActive
                      ? "Ачык • Жабуу үчүн басыңыз"
                      : count > 0
                      ? `${count} материал`
                      : "Материал жок"}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedQuarter !== null && hasAnyMaterialInQuarter && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`${selectedQuarter}-чейректин темасын жазып издеңиз...`}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm font-medium text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100"
                  >
                    ✕
                  </button>
                )}
              </div>
              <div className="shrink-0 text-xs font-semibold text-slate-500">
                Табылды:{" "}
                <span className="font-bold text-slate-800">
                  {visibleItems.length} материал
                </span>
              </div>
            </div>
          )}
        </div>

        {selectedQuarter !== null && !loading && hasAnyMaterialInQuarter && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <aside className="lg:col-span-4 h-fit rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5">
              <div className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Папкалар ({selectedQuarter}-чейрек)
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setActiveFolder("lesson_plan")}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-sm font-extrabold transition cursor-pointer ${
                    activeFolder === "lesson_plan"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "bg-slate-50 text-slate-800 hover:bg-emerald-50"
                  }`}
                >
                  <span>📁 Сабактын иштелмеси</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs ${
                      activeFolder === "lesson_plan"
                        ? "bg-white/20 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {lessonPlans.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFolder("presentation")}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-sm font-extrabold transition cursor-pointer ${
                    activeFolder === "presentation"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-slate-50 text-slate-800 hover:bg-blue-50"
                  }`}
                >
                  <span>📊 Презентациялар</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs ${
                      activeFolder === "presentation"
                        ? "bg-white/20 text-white"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {presentations.length}
                  </span>
                </button>
              </div>
            </aside>

            <section className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-sm ${
                      activeFolder === "lesson_plan"
                        ? "bg-emerald-600"
                        : "bg-blue-600"
                    }`}
                  >
                    {activeFolder === "lesson_plan" ? "📁" : "📊"}
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                      {activeFolder === "lesson_plan"
                        ? "Сабактын иштелмеси"
                        : "Презентациялар"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {gradeDisplay} • {subjectInfo.label} •{" "}
                      {selectedQuarter}-чейрек (1, 2, 3... катар менен)
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  {visibleItems.length}
                </span>
              </div>

              {visibleItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                  Бул папкада материал табылган жок.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleItems.map((item, idx) => {
                    const topicNum = extractTopicOrderNumber(item) ?? idx + 1;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 transition hover:border-blue-200 hover:bg-white sm:flex-row sm:items-center"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white ${
                              activeFolder === "lesson_plan"
                                ? "bg-emerald-600"
                                : "bg-blue-600"
                            }`}
                          >
                            {topicNum}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-slate-400">
                              {subjectInfo.label} • {topicNum}-катар
                            </div>
                            <div className="text-sm font-extrabold text-slate-900 sm:text-base">
                              {item.title}
                            </div>
                            {item.summary && (
                              <p className="mt-1 text-xs text-slate-600">
                                {item.summary}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                          {activeFolder === "presentation" ? (
                            <button
                              type="button"
                              onClick={() => openPresentation(item)}
                              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 cursor-pointer"
                            >
                              ▶ Сабак өтүү / Көрүү
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveLessonPlanReader(item)}
                              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-95 cursor-pointer"
                            >
                              📖 Окуу / Көрүү
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PresentationAndPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-bold text-slate-600">
          Жүктөлүүдө...
        </div>
      }
    >
      <PresentationAndPlanPageContent />
    </Suspense>
  );
}
