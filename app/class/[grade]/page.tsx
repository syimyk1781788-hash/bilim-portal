"use client";

import React, { Suspense, useEffect, useLayoutEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface SubjectItem {
  id: string;
  slug: string;
  title: string;
  icon: string;
}

const SEVEN_CLASS_ELEVEN_SUBJECTS: SubjectItem[] = [
  { id: "7-11-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
  {
    id: "7-11-2",
    slug: "kyrgyz-zhana-duyno-adabiyaty",
    title: "Кыргыз жана дүйнө адабияты",
    icon: "🪶",
  },
  { id: "7-11-3", slug: "orus-tili", title: "Орус тили", icon: "📘" },
  {
    id: "7-11-4",
    slug: "orus-zhana-duyno-adabiyaty",
    title: "Орус жана дүйнө адабияты",
    icon: "📚",
  },
  { id: "7-11-5", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
  {
    id: "7-11-6",
    slug: "matematika",
    title: "Математика (Алгебра, Геометрия)",
    icon: "📐",
  },
  {
    id: "7-11-7",
    slug: "taryh",
    title: "Тарых (Кыргызстан тарыхы, Дүйнө тарыхы)",
    icon: "🏛️",
  },
  {
    id: "7-11-8",
    slug: "dinderdin-onuguu-taryhy",
    title: "Диндердин өнүгүү тарыхы",
    icon: "🕌",
  },
  { id: "7-11-9", slug: "adam-zhana-koom", title: "Адам жана коом", icon: "👥" },
  { id: "7-11-10", slug: "biologiya", title: "Биология", icon: "🌱" },
  { id: "7-11-11", slug: "fizika", title: "Физика", icon: "⚡" },
  { id: "7-11-12", slug: "himiya", title: "Химия", icon: "🧪" },
  { id: "7-11-13", slug: "geografiya", title: "География", icon: "🗺️" },
  { id: "7-11-14", slug: "informatika", title: "Информатика", icon: "💻" },
  { id: "7-11-15", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
];

const SEVEN_CLASS_TWELVE_SUBJECTS: SubjectItem[] = [
  { id: "7-12-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
  {
    id: "7-12-2",
    slug: "kyrgyz-zhana-duyno-adabiyaty",
    title: "Кыргыз жана дүйнө адабияты",
    icon: "🪶",
  },
  { id: "7-12-3", slug: "orus-tili", title: "Орус тили", icon: "📘" },
  {
    id: "7-12-4",
    slug: "orus-zhana-duyno-adabiyaty",
    title: "Орус жана дүйнө адабияты",
    icon: "📚",
  },
  { id: "7-12-5", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
  {
    id: "7-12-6",
    slug: "matematika",
    title: "Математика (Алгебра, Геометрия)",
    icon: "📐",
  },
  {
    id: "7-12-7",
    slug: "taryh",
    title: "Тарых (Кыргызстан тарыхы, Дүйнө тарыхы)",
    icon: "🏛️",
  },
  {
    id: "7-12-8",
    slug: "dinderdin-onuguu-taryhy",
    title: "Диндердин өнүгүү тарыхы",
    icon: "🕌",
  },
  { id: "7-12-9", slug: "adam-zhana-koom", title: "Адам жана коом", icon: "👥" },
  { id: "7-12-10", slug: "biologiya", title: "Биология", icon: "🌱" },
  { id: "7-12-11", slug: "fizika", title: "Физика", icon: "⚡" },
  { id: "7-12-12", slug: "himiya", title: "Химия", icon: "🧪" },
  { id: "7-12-13", slug: "geografiya", title: "География", icon: "🗺️" },
  { id: "7-12-14", slug: "informatika", title: "Информатика", icon: "💻" },
  { id: "7-12-15", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
];

const SUBJECTS_BY_GRADE: Record<string, SubjectItem[]> = {
  "1": [
    { id: "1-1", slug: "kyrgyz-tili-zhana-okuu", title: "Кыргыз тили жана окуу", icon: "📖" },
    { id: "1-2", slug: "orus-tili-zhana-okuu", title: "Орус тили жана окуу", icon: "📘" },
    { id: "1-3", slug: "matematika", title: "Математика (Алгебра, Геометрия)", icon: "📐" },
    {
      id: "1-4",
      slug: "men-zhana-duyno",
      title: "Мен жана дүйнө (Мекен таануу, Табият таануу, Адеп, ТТКХ)",
      icon: "🌍",
    },
    {
      id: "1-5",
      slug: "korkom-onor-zhana-tehnologiya",
      title: "Көркөм өнөр жана технология",
      icon: "🎨",
    },
    { id: "1-6", slug: "muzyka", title: "Музыка", icon: "🎵" },
    { id: "1-7", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
  ],
  "2": [
    { id: "2-1", slug: "kyrgyz-tili-zhana-okuu", title: "Кыргыз тили жана окуу", icon: "📖" },
    { id: "2-2", slug: "orus-tili-zhana-okuu", title: "Орус тили жана окуу", icon: "📘" },
    { id: "2-3", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "2-4", slug: "matematika", title: "Математика (Алгебра, Геометрия)", icon: "📐" },
    {
      id: "2-5",
      slug: "men-zhana-duyno",
      title: "Мен жана дүйнө (Мекен таануу, Табият таануу, Адеп, ТТКХ)",
      icon: "🌍",
    },
    {
      id: "2-6",
      slug: "korkom-onor-zhana-tehnologiya",
      title: "Көркөм өнөр жана технология",
      icon: "🎨",
    },
    { id: "2-7", slug: "muzyka", title: "Музыка", icon: "🎵" },
    { id: "2-8", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
  ],
  "3": [
    { id: "3-1", slug: "kyrgyz-tili-zhana-okuu", title: "Кыргыз тили жана окуу", icon: "📖" },
    { id: "3-2", slug: "orus-tili-zhana-okuu", title: "Орус тили жана окуу", icon: "📘" },
    { id: "3-3", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "3-4", slug: "matematika", title: "Математика (Алгебра, Геометрия)", icon: "📐" },
    {
      id: "3-5",
      slug: "men-zhana-duyno",
      title: "Мен жана дүйнө (Мекен таануу, Табият таануу, Адеп, ТТКХ)",
      icon: "🌍",
    },
    {
      id: "3-6",
      slug: "korkom-onor-zhana-tehnologiya",
      title: "Көркөм өнөр жана технология",
      icon: "🎨",
    },
    { id: "3-7", slug: "muzyka", title: "Музыка", icon: "🎵" },
    { id: "3-8", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
  ],
  "4": [
    {
      id: "4-1",
      slug: "kyrgyz-tili-zhana-adabiy-okuu",
      title: "Кыргыз тили жана адабий окуу",
      icon: "📖",
    },
    { id: "4-2", slug: "orus-tili-zhana-okuu", title: "Орус тили жана окуу", icon: "📘" },
    { id: "4-3", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "4-4", slug: "matematika", title: "Математика", icon: "📐" },
    { id: "4-5", slug: "men-zhana-duyno", title: "Мен жана дүйнө", icon: "🌍" },
    { id: "4-6", slug: "korkom-onor", title: "Көркөм өнөр", icon: "🎨" },
    { id: "4-7", slug: "muzyka", title: "Музыка", icon: "🎵" },
    { id: "4-8", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
  ],
  "5": [
    { id: "5-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
    {
      id: "5-2",
      slug: "kyrgyz-zhana-duyno-adabiyaty",
      title: "Кыргыз жана дүйнө адабияты",
      icon: "🪶",
    },
    { id: "5-3", slug: "orus-tili-zhana-okuu", title: "Орус тили жана окуу", icon: "📘" },
    { id: "5-4", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "5-5", slug: "matematika", title: "Математика (Алгебра, Геометрия)", icon: "📐" },
    { id: "5-6", slug: "taryh", title: "Тарых (Кыргызстан тарыхы, Дүйнө тарыхы)", icon: "🏛️" },
    {
      id: "5-7",
      slug: "men-zhana-duyno",
      title: "Мен жана дүйнө (Мекен таануу, Табият таануу, Адеп, ТТКХ)",
      icon: "🌍",
    },
    { id: "5-8", slug: "tabiyat-taanuu", title: "Табият тануу", icon: "🌿" },
    { id: "5-9", slug: "informatika", title: "Информатика", icon: "💻" },
    {
      id: "5-10",
      slug: "korkom-onor-zhana-tehnologiya",
      title: "Көркөм өнөр жана технология",
      icon: "🎨",
    },
    { id: "5-11", slug: "muzyka", title: "Музыка", icon: "🎵" },
    { id: "5-12", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
  ],
  "7": [
    { id: "7-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
    {
      id: "7-2",
      slug: "kyrgyz-zhana-duyno-adabiyaty",
      title: "Кыргыз жана дүйнө адабияты",
      icon: "🪶",
    },
    { id: "7-3", slug: "orus-tili", title: "Орус тили", icon: "📘" },
    {
      id: "7-4",
      slug: "orus-zhana-duyno-adabiyaty",
      title: "Орус жана дүйнө адабияты",
      icon: "📚",
    },
    { id: "7-5", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "7-6", slug: "matematika", title: "Математика (Алгебра, Геометрия)", icon: "📐" },
    { id: "7-7", slug: "taryh", title: "Тарых (Кыргызстан тарыхы, Дүйнө тарыхы)", icon: "🏛️" },
    {
      id: "7-8",
      slug: "dinderdin-onuguu-taryhy",
      title: "Диндердин өнүгүү тарыхы",
      icon: "🕌",
    },
    { id: "7-9", slug: "adam-zhana-koom", title: "Адам жана коом", icon: "👥" },
    { id: "7-10", slug: "biologiya", title: "Биология", icon: "🌱" },
    { id: "7-11", slug: "fizika", title: "Физика", icon: "⚡" },
    { id: "7-12", slug: "himiya", title: "Химия", icon: "🧪" },
    { id: "7-13", slug: "geografiya", title: "География", icon: "🗺️" },
    { id: "7-14", slug: "informatika", title: "Информатика", icon: "💻" },
    { id: "7-15", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
    { id: "7-16", slug: "emgek-praktikasy", title: "Эмгек практикасы", icon: "🛠️" },
  ],
  "7-класс(11)": SEVEN_CLASS_ELEVEN_SUBJECTS,
  "7-класс(12)": SEVEN_CLASS_TWELVE_SUBJECTS,
  "8": [
    { id: "8-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
    {
      id: "8-2",
      slug: "kyrgyz-zhana-duyno-adabiyaty",
      title: "Кыргыз жана дүйнө адабияты",
      icon: "🪶",
    },
    { id: "8-3", slug: "orus-tili", title: "Орус тили", icon: "📘" },
    {
      id: "8-4",
      slug: "orus-zhana-duyno-adabiyaty",
      title: "Орус жана дүйнө адабияты",
      icon: "📚",
    },
    { id: "8-5", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "8-6", slug: "matematika", title: "Математика (Алгебра, Геометрия)", icon: "📐" },
    { id: "8-7", slug: "taryh", title: "Тарых (Кыргызстан тарыхы, Дүйнө тарыхы)", icon: "🏛️" },
    {
      id: "8-8",
      slug: "dinderdin-onuguu-taryhy",
      title: "Диндердин өнүгүү тарыхы",
      icon: "🕌",
    },
    { id: "8-9", slug: "adam-zhana-koom", title: "Адам жана коом", icon: "👥" },
    { id: "8-10", slug: "biologiya", title: "Биология", icon: "🌱" },
    { id: "8-11", slug: "fizika", title: "Физика", icon: "⚡" },
    { id: "8-12", slug: "himiya", title: "Химия", icon: "🧪" },
    { id: "8-13", slug: "geografiya", title: "География", icon: "🗺️" },
    { id: "8-14", slug: "informatika", title: "Информатика", icon: "💻" },
    { id: "8-15", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
    {
      id: "8-16",
      slug: "profilge-cheyinki-komponent",
      title: "Профилге чейинки компонент",
      icon: "🎯",
    },
  ],
  "9": [
    { id: "9-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
    { id: "9-2", slug: "kyrgyz-adabiyaty", title: "Кыргыз адабияты", icon: "🪶" },
    { id: "9-3", slug: "orus-tili", title: "Орус тили", icon: "📘" },
    { id: "9-4", slug: "orus-adabiyaty", title: "Орус адабияты", icon: "📚" },
    { id: "9-5", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "9-6", slug: "taryh", title: "Тарых", icon: "🏛️" },
    { id: "9-7", slug: "adam-zhana-koom", title: "Адам жана коом", icon: "👥" },
    {
      id: "9-8",
      slug: "dinderdin-onuguu-taryhy",
      title: "Диндердин өнүгүү тарыхы",
      icon: "🕌",
    },
    { id: "9-9", slug: "algebra", title: "Алгебра", icon: "📐" },
    { id: "9-10", slug: "geometriya", title: "Геометрия", icon: "📏" },
    { id: "9-11", slug: "biologiya", title: "Биология", icon: "🌱" },
    { id: "9-12", slug: "geografiya", title: "География", icon: "🗺️" },
    { id: "9-13", slug: "fizika-astronomiya", title: "Физика. Астрономия", icon: "⚡" },
    { id: "9-14", slug: "himiya", title: "Химия", icon: "🧪" },
    { id: "9-15", slug: "informatika", title: "Информатика", icon: "💻" },
    {
      id: "9-16",
      slug: "tehnologiya",
      title: "Технология (эмгек, чийме жана дизайн)",
      icon: "🛠️",
    },
    { id: "9-17", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
  ],
  "10": [
    { id: "10-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
    { id: "10-2", slug: "kyrgyz-adabiyaty", title: "Кыргыз адабияты", icon: "🪶" },
    { id: "10-3", slug: "orus-tili", title: "Орус тили", icon: "📘" },
    { id: "10-4", slug: "orus-adabiyaty", title: "Орус адабияты", icon: "📚" },
    { id: "10-5", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "10-6", slug: "taryh", title: "Тарых", icon: "🏛️" },
    { id: "10-7", slug: "adam-zhana-koom", title: "Адам жана коом", icon: "👥" },
    { id: "10-8", slug: "algebra", title: "Алгебра", icon: "📐" },
    { id: "10-9", slug: "geometriya", title: "Геометрия", icon: "📏" },
    { id: "10-10", slug: "biologiya", title: "Биология", icon: "🌱" },
    { id: "10-11", slug: "geografiya", title: "География", icon: "🗺️" },
    { id: "10-12", slug: "fizika-astronomiya", title: "Физика. Астрономия", icon: "⚡" },
    { id: "10-13", slug: "himiya", title: "Химия", icon: "🧪" },
    { id: "10-14", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
    {
      id: "10-15",
      slug: "askerge-cheyinki-dayardyk",
      title: "Аскерге чейинки даярдык",
      icon: "🛡️",
    },
  ],
  "11": [
    { id: "11-1", slug: "kyrgyz-tili", title: "Кыргыз тили", icon: "📖" },
    { id: "11-2", slug: "kyrgyz-adabiyaty", title: "Кыргыз адабияты", icon: "🪶" },
    { id: "11-3", slug: "orus-tili", title: "Орус тили", icon: "📘" },
    { id: "11-4", slug: "orus-adabiyaty", title: "Орус адабияты", icon: "📚" },
    { id: "11-5", slug: "chet-tili", title: "Чет тили", icon: "🌐" },
    { id: "11-6", slug: "taryh", title: "Тарых", icon: "🏛️" },
    { id: "11-7", slug: "adam-zhana-koom", title: "Адам жана коом", icon: "👥" },
    { id: "11-8", slug: "algebra", title: "Алгебра", icon: "📐" },
    { id: "11-9", slug: "geometriya", title: "Геометрия", icon: "📏" },
    { id: "11-10", slug: "biologiya", title: "Биология", icon: "🌱" },
    { id: "11-11", slug: "geografiya", title: "География", icon: "🗺️" },
    { id: "11-12", slug: "fizika-astronomiya", title: "Физика. Астрономия", icon: "⚡" },
    { id: "11-13", slug: "himiya", title: "Химия", icon: "🧪" },
    { id: "11-14", slug: "dene-tarbiya", title: "Дене тарбия", icon: "🏃" },
    {
      id: "11-15",
      slug: "askerge-cheyinki-dayardyk",
      title: "Аскерге чейинки даярдык",
      icon: "🛡️",
    },
  ],
};

function readSavedScroll(key: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const fromSession = window.sessionStorage.getItem(key);
    if (fromSession) {
      const n = Number(fromSession);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {
    // игнорировать
  }
  try {
    const match = window.name.match(new RegExp(`(?:^|;)\\s*${key}=(\\d+)`));
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {
    // игнорировать
  }
  return 0;
}

function writeSavedScroll(key: string, y: number): void {
  if (typeof window === "undefined") return;
  const val = String(Math.max(0, Math.round(y)));
  try {
    window.sessionStorage.setItem(key, val);
  } catch {
    // игнорировать
  }
  try {
    const cleaned = window.name
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part && !part.startsWith(`${key}=`));
    cleaned.push(`${key}=${val}`);
    window.name = cleaned.join("; ");
  } catch {
    // игнорировать
  }
}

function ClassSubjectsContent() {
  const params = useParams<{ grade?: string }>();
  const rawGrade = (params?.grade ?? "2").trim();
  const decodedGrade = useMemo(() => {
    try {
      return decodeURIComponent(rawGrade).trim();
    } catch {
      return rawGrade;
    }
  }, [rawGrade]);

  const grade = useMemo(() => {
    const compact = decodedGrade.replace(/\s+/g, "").toLowerCase();
    if (compact === "7-класс(11)" || compact === "7-11" || compact === "7класс(11)") {
      return "7-класс(11)";
    }
    if (compact === "7-класс(12)" || compact === "7-12" || compact === "7класс(12)") {
      return "7-класс(12)";
    }
    return rawGrade;
  }, [decodedGrade, rawGrade]);

  const subjects = useMemo(() => {
    return SUBJECTS_BY_GRADE[grade] ?? SUBJECTS_BY_GRADE["2"] ?? [];
  }, [grade]);

  const scrollStorageKey = `bilim_bulagy_scroll_${grade}`;

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const targetY = readSavedScroll(scrollStorageKey);
    if (targetY <= 0) return;

    let cancelled = false;

    const cancelRestoreOnUserScroll = () => {
      cancelled = true;
    };

    window.addEventListener("wheel", cancelRestoreOnUserScroll, { passive: true, once: true });
    window.addEventListener("touchstart", cancelRestoreOnUserScroll, { passive: true, once: true });
    window.addEventListener("pointerdown", cancelRestoreOnUserScroll, { passive: true, once: true });

    const applyScroll = () => {
      if (cancelled) return;
      if (Math.abs(window.scrollY - targetY) > 2) {
        window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
      }
    };

    applyScroll();
    const raf1 = window.requestAnimationFrame(applyScroll);
    const raf2 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(applyScroll);
    });
    const t1 = window.setTimeout(applyScroll, 60);
    const t2 = window.setTimeout(applyScroll, 180);
    const t3 = window.setTimeout(applyScroll, 420);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener("wheel", cancelRestoreOnUserScroll);
      window.removeEventListener("touchstart", cancelRestoreOnUserScroll);
      window.removeEventListener("pointerdown", cancelRestoreOnUserScroll);
    };
  }, [scrollStorageKey, subjects.length]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const savePosition = () => {
      if (window.scrollY > 0) {
        writeSavedScroll(scrollStorageKey, window.scrollY);
      }
    };

    window.addEventListener("scroll", savePosition, { passive: true });
    window.addEventListener("pagehide", savePosition);
    window.addEventListener("beforeunload", savePosition);

    return () => {
      savePosition();
      window.removeEventListener("scroll", savePosition);
      window.removeEventListener("pagehide", savePosition);
      window.removeEventListener("beforeunload", savePosition);
    };
  }, [scrollStorageKey]);

  const handleSubjectClick = () => {
    if (typeof window === "undefined") return;
    writeSavedScroll(scrollStorageKey, window.scrollY);
  };

  const displayGradeText =
    grade === "7-класс(11)"
      ? "7-класс(11)"
      : grade === "7-класс(12)"
      ? "7-класс(12)"
      : `${grade}-класс`;

  return (
    <main className="min-h-screen overflow-x-hidden bg-gradient-to-b from-sky-50/90 via-[#f2f7ff] to-[#e6f0ff] text-slate-900 px-2.5 sm:px-6 lg:px-8 pt-5 pb-24 sm:pb-10">
      {/* Баракты ылдый жылдырганда да дайыма көрүнүп туруучу артка кайтуу баскычы */}
      <Link
        href="/"
        className="fixed top-3 left-2.5 sm:top-4 sm:left-4 z-40 inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-white/95 hover:bg-blue-600 active:scale-95 text-sky-950 hover:text-white border border-sky-200 hover:border-blue-600 text-[11px] sm:text-xs font-extrabold shadow-md shadow-blue-950/10 backdrop-blur-xs transition-all duration-200"
      >
        <span>←</span>
        <span className="sm:hidden">Артка</span>
        <span className="hidden sm:inline">БИЛИМ БУЛАГЫ</span>
      </Link>

      <div className="w-full max-w-[1480px] 2xl:max-w-[1620px] mx-auto space-y-3.5 sm:space-y-5 pt-10 sm:pt-7">
        <div className="flex items-center justify-end text-[11px] sm:text-xs text-sky-900/75">
          <span className="shrink-0 px-3 py-1 rounded-full bg-sky-100/95 text-sky-900 font-bold border border-sky-200/70">
            {displayGradeText} • Предметтер ({subjects.length})
          </span>
        </div>

        <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 text-white px-4 py-3.5 sm:px-6 sm:py-5 shadow-sm">
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight">
            {displayGradeText}
          </h1>
          <p className="text-[11px] sm:text-sm text-sky-100 mt-1 leading-snug sm:leading-relaxed">
            Керектүү предметти тандаңыз. Ар бир предметке киргенде Mbank аркылуу төлөм жүргүзүлөт.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-3.5">
          {subjects.map((subj) => (
            <Link
              key={subj.id}
              href={`/class/${grade}/${subj.slug}`}
              onClick={handleSubjectClick}
              className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-50 via-blue-50/90 to-indigo-100/80 border border-sky-200/90 hover:border-blue-500 active:scale-[0.99] p-3 sm:p-4 flex flex-col justify-between min-h-[118px] sm:min-h-[136px] transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:shadow-blue-900/10"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-6 h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-sky-400/25 group-hover:bg-blue-500/30 group-hover:scale-125 group-hover:-translate-x-1.5 group-hover:translate-y-1.5 transition-all duration-300"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 bottom-2 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-blue-400/0 group-hover:bg-blue-400/20 group-hover:scale-150 transition-all duration-300"
              />

              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-white/95 text-base sm:text-lg shadow-2xs ring-1 ring-sky-200 group-hover:bg-blue-600 group-hover:text-white group-hover:scale-105 transition-all duration-300">
                  {subj.icon}
                </span>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sky-300/80 group-hover:bg-blue-600 group-hover:scale-125 transition-all duration-300" />
              </div>

              <div className="relative z-10 space-y-1.5 pt-2 min-w-0">
                <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-950 leading-snug break-words transition-colors">
                  {subj.title}
                </div>
                <div className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-extrabold text-blue-700 group-hover:text-blue-900">
                  <span>Кирүү</span>
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 group-hover:bg-blue-600 group-hover:text-white group-hover:translate-x-1 transition-all duration-300">
                    →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function ClassPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-sky-50 text-sm font-bold text-sky-900">
          Жүктөлүүдө...
        </div>
      }
    >
      <ClassSubjectsContent />
    </Suspense>
  );
}