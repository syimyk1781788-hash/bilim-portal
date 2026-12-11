"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

type SlideLayout = "cover" | "split-right" | "split-left" | "cards" | "big-number";
type VisualTopic = "math" | "science" | "humanities" | "tech" | "general";

type Slide = {
  number: number;
  layout?: SlideLayout;
  title: string;
  subtitle?: string;
  points: string[];
  statNumber?: string;
  speakerNote: string;
  visualTopic: VisualTopic;
  imageUrl?: string;
};

type Mode = "topic" | "text";

type SlideThemeStyle = {
  id: string;
  indexNumber: number;
  nameKy: string;
  nameRu: string;
  categoryKey: string;
  categoryKy: string;
  categoryRu: string;
  isChalkboard?: boolean;
  previewBg: string;
  previewAccent: string;
  stageOuterStyle: React.CSSProperties;
  stageInnerStyle: React.CSSProperties;
  titleStyle: React.CSSProperties;
  subtitleStyle: React.CSSProperties;
  bulletColor: string;
  textStyle: React.CSSProperties;
  mutedStyle: React.CSSProperties;
  badgeStyle: React.CSSProperties;
  subCardStyle: React.CSSProperties;
  pptxBg: string;
  pptxTitle: string;
  pptxText: string;
  topics: VisualTopic[];
};

const GRADE_OPTIONS = [
  "Башка тема",
  "1-класс",
  "2-класс",
  "3-класс",
  "4-класс",
  "5-класс",
  "6-класс",
  "7-класс",
  "7-класс(11)",
  "7-класс(12)",
  "8-класс",
  "9-класс",
  "10-класс",
  "11-класс",
];

const SUBJECT_OPTIONS = [
  "Башка тема",
  "Кыргыз тили",
  "Кыргыз адабияты",
  "Орус тили",
  "Орус адабияты",
  "Математика",
  "Алгебра",
  "Геометрия",
  "Физика",
  "Астрономия",
  "Тарых",
  "География",
  "Биология",
  "Химия",
  "Информатика",
  "Англис тили",
  "Диндердин өнүгүү тарыхы",
  "Адеп",
  "Технология",
  "Дене тарбия",
  "Көркөм өнөр / Сүрөт",
  "Музыка",
];

const COLOR_FAMILIES = [
  {
    key: "chalkboard",
    ky: "Бор доска",
    ru: "Школьная доска",
    isChalkboard: true,
    previewBg: "#1b3a2b",
    previewAccent: "#fde68a",
    outerBg: "#a16236",
    outerBorder: "#6b3e1e",
    innerBg: "radial-gradient(circle at 25% 20%, #244b39 0%, #163024 68%, #10241b 100%)",
    innerBorder: "#4e7c66",
    titleColor: "#ffffff",
    subtitleColor: "#fde68a",
    bulletColor: "#fcd34d",
    textColor: "#f8fafc",
    mutedColor: "#cbd5e1",
    badgeBg: "rgba(255,255,255,0.12)",
    badgeColor: "#fef08a",
    subBg: "rgba(15, 23, 42, 0.35)",
    pptxBg: "163024",
    pptxTitle: "FFFFFF",
    pptxText: "F8FAFC",
    topics: ["math", "general", "science"] as VisualTopic[],
  },
  {
    key: "blue",
    ky: "Классикалык көк",
    ru: "Классический синий",
    isChalkboard: false,
    previewBg: "#eff6ff",
    previewAccent: "#1e3a8a",
    outerBg: "#dbeafe",
    outerBorder: "#93c5fd",
    innerBg: "#ffffff",
    innerBorder: "#bfdbfe",
    titleColor: "#1e3a8a",
    subtitleColor: "#1d4ed8",
    bulletColor: "#1e3a8a",
    textColor: "#0f172a",
    mutedColor: "#475569",
    badgeBg: "#dbeafe",
    badgeColor: "#1e3a8a",
    subBg: "#f8fafc",
    pptxBg: "FFFFFF",
    pptxTitle: "1E3A8A",
    pptxText: "0F172A",
    topics: ["math", "general"] as VisualTopic[],
  },
  {
    key: "emerald",
    ky: "Илим & Табият",
    ru: "Наука и природа",
    isChalkboard: false,
    previewBg: "#ecfdf5",
    previewAccent: "#047857",
    outerBg: "#d1fae5",
    outerBorder: "#6ee7b7",
    innerBg: "#f0fdf4",
    innerBorder: "#86efac",
    titleColor: "#065f46",
    subtitleColor: "#047857",
    bulletColor: "#059669",
    textColor: "#064e3b",
    mutedColor: "#047857",
    badgeBg: "#d1fae5",
    badgeColor: "#065f46",
    subBg: "#ffffff",
    pptxBg: "ECFDF5",
    pptxTitle: "065F46",
    pptxText: "064E3B",
    topics: ["science"] as VisualTopic[],
  },
  {
    key: "amber",
    ky: "Академиялык жылуу",
    ru: "Тёплый академический",
    isChalkboard: false,
    previewBg: "#fffbeb",
    previewAccent: "#d97706",
    outerBg: "#fef3c7",
    outerBorder: "#fcd34d",
    innerBg: "#fffdf7",
    innerBorder: "#fde68a",
    titleColor: "#92400e",
    subtitleColor: "#b45309",
    bulletColor: "#d97706",
    textColor: "#451a03",
    mutedColor: "#92400e",
    badgeBg: "#fef3c7",
    badgeColor: "#92400e",
    subBg: "#ffffff",
    pptxBg: "FFFBEB",
    pptxTitle: "92400E",
    pptxText: "451A03",
    topics: ["humanities"] as VisualTopic[],
  },
  {
    key: "dark-tech",
    ky: "Проектор / Караңгы",
    ru: "Проектор / Тёмный",
    isChalkboard: false,
    previewBg: "#0f172a",
    previewAccent: "#38bdf8",
    outerBg: "#1e293b",
    outerBorder: "#334155",
    innerBg: "#0b1120",
    innerBorder: "#1e3a8a",
    titleColor: "#7dd3fc",
    subtitleColor: "#38bdf8",
    bulletColor: "#38bdf8",
    textColor: "#f8fafc",
    mutedColor: "#94a3b8",
    badgeBg: "#1e293b",
    badgeColor: "#7dd3fc",
    subBg: "#111827",
    pptxBg: "0B1120",
    pptxTitle: "7DD3FC",
    pptxText: "F8FAFC",
    topics: ["tech"] as VisualTopic[],
  },
  {
    key: "indigo",
    ky: "Индиго Илимий",
    ru: "Индиго научный",
    isChalkboard: false,
    previewBg: "#eef2ff",
    previewAccent: "#4338ca",
    outerBg: "#e0e7ff",
    outerBorder: "#a5b4fc",
    innerBg: "#f8faff",
    innerBorder: "#c7d2fe",
    titleColor: "#3730a3",
    subtitleColor: "#4338ca",
    bulletColor: "#4f46e5",
    textColor: "#1e1b4b",
    mutedColor: "#4338ca",
    badgeBg: "#e0e7ff",
    badgeColor: "#3730a3",
    subBg: "#ffffff",
    pptxBg: "EEF2FF",
    pptxTitle: "3730A3",
    pptxText: "1E1B4B",
    topics: ["math", "tech"] as VisualTopic[],
  },
  {
    key: "rose",
    ky: "Маржан & Чыгармачыл",
    ru: "Коралл и творчество",
    isChalkboard: false,
    previewBg: "#fff1f2",
    previewAccent: "#e11d48",
    outerBg: "#ffe4e6",
    outerBorder: "#fda4af",
    innerBg: "#fffafa",
    innerBorder: "#fecdd3",
    titleColor: "#9f1239",
    subtitleColor: "#be123c",
    bulletColor: "#e11d48",
    textColor: "#4c0519",
    mutedColor: "#9f1239",
    badgeBg: "#ffe4e6",
    badgeColor: "#9f1239",
    subBg: "#ffffff",
    pptxBg: "FFF1F2",
    pptxTitle: "9F1239",
    pptxText: "4C0519",
    topics: ["humanities", "general"] as VisualTopic[],
  },
  {
    key: "teal",
    ky: "Фирюза & География",
    ru: "Бирюза и география",
    isChalkboard: false,
    previewBg: "#f0fdfa",
    previewAccent: "#0f766e",
    outerBg: "#ccfbf1",
    outerBorder: "#5eead4",
    innerBg: "#f6fffd",
    innerBorder: "#99f6e4",
    titleColor: "#115e59",
    subtitleColor: "#0f766e",
    bulletColor: "#0d9488",
    textColor: "#134e4a",
    mutedColor: "#0f766e",
    badgeBg: "#ccfbf1",
    badgeColor: "#115e59",
    subBg: "#ffffff",
    pptxBg: "F0FDFA",
    pptxTitle: "115E59",
    pptxText: "134E4A",
    topics: ["science", "general"] as VisualTopic[],
  },
  {
    key: "violet",
    ky: "Кызгылт Көк Модерн",
    ru: "Фиолетовый модерн",
    isChalkboard: false,
    previewBg: "#f5f3ff",
    previewAccent: "#6d28d9",
    outerBg: "#ede9fe",
    outerBorder: "#c4b5fd",
    innerBg: "#faf8ff",
    innerBorder: "#ddd6fe",
    titleColor: "#5b21b6",
    subtitleColor: "#6d28d9",
    bulletColor: "#7c3aed",
    textColor: "#2e1065",
    mutedColor: "#5b21b6",
    badgeBg: "#ede9fe",
    badgeColor: "#5b21b6",
    subBg: "#ffffff",
    pptxBg: "F5F3FF",
    pptxTitle: "5B21B6",
    pptxText: "2E1065",
    topics: ["tech", "general"] as VisualTopic[],
  },
];

const STYLE_VARIANTS = [
  { ky: "Академиялык", ru: "Академический" },
  { ky: "Интерактив", ru: "Интерактив" },
  { ky: "Визуалдык", ru: "Визуальный" },
  { ky: "Конспект", ru: "Конспект" },
  { ky: "Олимпиада", ru: "Олимпиада" },
  { ky: "Практика", ru: "Практика" },
  { ky: "Заманбап", ru: "Современный" },
  { ky: "Кыска & Так", ru: "Краткий" },
  { ky: "Талдоо", ru: "Анализ" },
  { ky: "Долбоор", ru: "Проект" },
  { ky: "Эксперттик", ru: "Экспертный" },
  { ky: "Сабак+", ru: "Урок+" },
];

const TEMPLATES: SlideThemeStyle[] = COLOR_FAMILIES.flatMap((fam, fIdx) =>
  STYLE_VARIANTS.map((st, sIdx) => {
    const idx = fIdx * STYLE_VARIANTS.length + sIdx + 1;
    return {
      id: `tpl-${idx}-${fam.key}`,
      indexNumber: idx,
      nameKy: idx === 1 ? "Бор доска" : `${fam.ky} • ${st.ky} #${idx}`,
      nameRu: idx === 1 ? "Школьная доска" : `${fam.ru} • ${st.ru} #${idx}`,
      categoryKey: fam.key,
      categoryKy: fam.ky,
      categoryRu: fam.ru,
      isChalkboard: fam.isChalkboard,
      previewBg: fam.previewBg,
      previewAccent: fam.previewAccent,
      stageOuterStyle: {
        backgroundColor: fam.outerBg,
        borderColor: fam.outerBorder,
      },
      stageInnerStyle: {
        background: fam.innerBg,
        borderColor: fam.innerBorder,
      },
      titleStyle: {
        color: fam.titleColor,
      },
      subtitleStyle: {
        color: fam.subtitleColor,
      },
      bulletColor: fam.bulletColor,
      textStyle: {
        color: fam.textColor,
      },
      mutedStyle: {
        color: fam.mutedColor,
      },
      badgeStyle: {
        backgroundColor: fam.badgeBg,
        color: fam.badgeColor,
      },
      subCardStyle: {
        backgroundColor: fam.subBg,
        borderColor: fam.innerBorder,
        color: fam.textColor,
      },
      pptxBg: fam.pptxBg,
      pptxTitle: fam.pptxTitle,
      pptxText: fam.pptxText,
      topics: fam.topics,
    };
  })
);

function normalizeGradeSelectValue(raw?: string | null): string {
  if (!raw) return "5-класс";
  const cleaned = raw.trim();
  if (cleaned === "Башка тема") return "Башка тема";
  if (cleaned === "7-класс(11)" || cleaned === "7-класс(12)") return cleaned;
  const match = cleaned.match(/(\d{1,2})\s*-?\s*класс/i);
  if (match) {
    const candidate = `${match[1]}-класс`;
    if (GRADE_OPTIONS.includes(candidate)) return candidate;
  }
  if (/^\d{1,2}$/.test(cleaned)) {
    const candidate = `${cleaned}-класс`;
    if (GRADE_OPTIONS.includes(candidate)) return candidate;
  }
  return "Башка тема";
}

function normalizeSubjectSelectValue(raw?: string | null): string {
  if (!raw) return "Математика";
  const cleaned = raw.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  const exact = SUBJECT_OPTIONS.find(
    (s) => s.toLowerCase() === cleaned.toLowerCase()
  );
  if (exact) return exact;
  if (/geograf|географ/i.test(cleaned)) return "География";
  if (/matemat|математ/i.test(cleaned)) return "Математика";
  if (/kyrgyz.*til|кыргыз тил/i.test(cleaned)) return "Кыргыз тили";
  if (/kyrgyz.*adab|кыргыз адаб/i.test(cleaned)) return "Кыргыз адабияты";
  if (/orus.*adab|орус адаб/i.test(cleaned)) return "Орус адабияты";
  if (/orus.*til|орус тил/i.test(cleaned)) return "Орус тили";
  if (/tarih|тарых|истор/i.test(cleaned)) return "Тарых";
  if (/biolog|биолог/i.test(cleaned)) return "Биология";
  if (/him|хим/i.test(cleaned)) return "Химия";
  if (/fiz|физ/i.test(cleaned)) return "Физика";
  if (/inform|информ/i.test(cleaned)) return "Информатика";
  if (/engl|англ/i.test(cleaned)) return "Англис тили";
  return "Башка тема";
}

function detectVisualTopic(subject: string, text: string): VisualTopic {
  const hay = `${subject} ${text}`.toLowerCase();
  if (
    /математ|геометр|алгебра|сан|амал|бөлчөк|теңдеме|физик|формул|эсеп|матем|геометр|дроб|уравнен|физик/i.test(
      hay
    )
  ) {
    return "math";
  }
  if (
    /табият|суу|өсүмдүк|жаныбар|экология|географ|аба|жер|климат|биолог|химия|тоо|природ|вод|растен|эколог|географ|биолог|хими/i.test(
      hay
    )
  ) {
    return "science";
  }
  if (
    /тарых|адабият|тил|кыргыз|орус|маданият|эпос|акын|жазуучу|адеп|дин|истор|литератур|язык|культур/i.test(
      hay
    )
  ) {
    return "humanities";
  }
  if (
    /информатик|компьютер|программ|код|алгоритм|интернет|технология|космос|астроном|информат|алгоритм|технолог/i.test(
      hay
    )
  ) {
    return "tech";
  }
  return "general";
}

function pickTemplateForTopicAndText(
  visualTopic: VisualTopic,
  fullText: string
): string {
  const candidates = TEMPLATES.filter((t) => t.topics.includes(visualTopic));
  const pool = candidates.length > 0 ? candidates : TEMPLATES;
  let hash = 0;
  for (let i = 0; i < fullText.length; i++) {
    hash = (hash * 31 + fullText.charCodeAt(i)) % 100000;
  }
  return pool[hash % pool.length].id;
}

function pickStockImageByText(text: string, _visualTopic: VisualTopic): string {
  const t = text.toLowerCase();
  if (/тоо|ала-тоо|чоку|пейзаж|жаратылыш|географ|климат/i.test(t)) {
    return "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80";
  }
  if (/суу|көл|дарыя|деңиз|ысык-көл|океан/i.test(t)) {
    return "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80";
  }
  if (/космос|планета|жылдыз|астрономия|ай|күн/i.test(t)) {
    return "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80";
  }
  if (/код|программа|компьютер|технология|санарип|информатик/i.test(t)) {
    return "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80";
  }
  if (/тарых|китеп|адабият|эпос|маданият|тил|адеп/i.test(t)) {
    return "https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&w=900&q=80";
  }
  if (/биология|химия|өсүмдүк|жаныбар|экология/i.test(t)) {
    return "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=900&q=80";
  }
  if (/математика|геометрия|формула|сан|эсеп|физик|алгебра/i.test(t)) {
    return "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80";
  }
  return "";
}

function splitIntoSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
}

function summarizePoint(sentence: string, maxLen = 115): string {
  const cleaned = sentence.replace(/^[-*•\d.)]+\s*/, "").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen).replace(/\s+\S*$/, "") + "…";
}

function buildSmartSlides(params: {
  mode: Mode;
  grade: string;
  subject: string;
  topic: string;
  sourceText: string;
  slideCount: number;
  lang: "ky" | "ru";
}): Slide[] {
  const { mode, grade, subject, topic, sourceText, slideCount, lang } = params;
  const cleanSubject = subject.trim() || (lang === "ky" ? "Башка тема" : "Другая тема");
  const cleanGrade = grade.trim() || (lang === "ky" ? "Башка тема" : "Другая тема");

  const sentences = splitIntoSentences(sourceText);
  const paragraphs = sourceText
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const derivedTitle =
    topic.trim() ||
    (sentences[0] ? summarizePoint(sentences[0], 60) : "") ||
    (lang === "ky"
      ? "Арифметикалык амалдар жана алардын тартиби"
      : "Арифметические действия и порядок вычислений");

  const baseVisual = detectVisualTopic(cleanSubject, `${derivedTitle} ${sourceText}`);
  const layoutCycle: SlideLayout[] = ["split-right", "cards", "split-left", "big-number"];
  const slides: Slide[] = [];

  slides.push({
    number: 1,
    layout: "cover",
    title: derivedTitle,
    subtitle:
      lang === "ky"
        ? `${cleanSubject} • ${cleanGrade} — Негизги түшүнүктөрдү жана эрежелерди туура колдонууну үйрөнөбүз.`
        : `${cleanSubject} • ${cleanGrade} — Изучаем основные правила и примеры применения.`,
    points:
      lang === "ky"
        ? [
            "Сабактын максаты жана негизги түшүнүктөр",
            "Эрежелер, мисалдар жана өз алдынча бышыктоо",
          ]
        : [
            "Цель урока и ключевые понятия",
            "Правила, примеры и самостоятельное закрепление",
          ],
    speakerNote:
      lang === "ky"
        ? `Саламдашуу жана «${derivedTitle}» темасынын сабактагы максатын тактап айтуу.`
        : `Приветствие и постановка цели урока по теме «${derivedTitle}».`,
    visualTopic: baseVisual,
    imageUrl: pickStockImageByText(`${derivedTitle} ${sourceText}`, baseVisual),
  });

  if (mode === "text" && sentences.length > 0) {
    const contentSlots = Math.max(2, slideCount - 2);
    const chunkSize = Math.max(1, Math.ceil(sentences.length / contentSlots));

    for (let i = 0; i < contentSlots; i++) {
      const start = i * chunkSize;
      const chunk = sentences.slice(start, start + chunkSize);
      if (chunk.length === 0) break;

      const headingSource = paragraphs[i] || chunk[0];
      const headingWords = headingSource
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .trim()
        .split(/\s+/)
        .filter((w) => w.length > 2)
        .slice(0, 4)
        .join(" ");

      const slideTitle =
        headingWords.length >= 3
          ? `${i + 1}-бөлүк: ${summarizePoint(headingWords, 45)}`
          : lang === "ky"
          ? `${i + 1}-бөлүк: Негизги ойлор`
          : `Раздел ${i + 1}: Основные тезисы`;

      const points = chunk.slice(0, 4).map((s) => summarizePoint(s, 120));
      const layout = layoutCycle[i % layoutCycle.length];
      const vTopic = detectVisualTopic(cleanSubject, `${slideTitle} ${points.join(" ")}`);

      slides.push({
        number: slides.length + 1,
        layout,
        title: slideTitle,
        points,
        statNumber: layout === "big-number" ? `${i + 1}-бөлүк` : undefined,
        speakerNote: chunk.join(" "),
        visualTopic: vTopic,
        imageUrl: pickStockImageByText(`${slideTitle} ${points.join(" ")}`, vTopic),
      });
    }
  } else {
    const templatesKy = [
      {
        title: `«${derivedTitle}» боюнча негизги эреже`,
        points: [
          `${derivedTitle} — ${cleanSubject} (${cleanGrade}) сабагынын маанилүү бөлүгү`,
          "Алгач кашаанын ичиндеги амалдар аткарылат",
          "Андан кийин солдон оңго карай көбөйтүү жана бөлүү, анан кошуу жана кемитүү",
        ],
        note: "Тактага жөнөкөй туюнтма жазып, ар бир амалдын кезегин белгилеңиз.",
      },
      {
        title: "Кадамдык талдоо жана мисалдар",
        points: [
          "1-кадам: Туюнтмада кашаа бар же жок экенин аныктоо",
          "2-кадам: Көбөйтүү же бөлүү амалын эсептөө",
          "3-кадам: Кошуу же кемитүү аркылуу жыйынтык чыгаруу",
        ],
        note: "Окуучулар менен чогуу бир мисалды кадамдап чыгарып көрүңүз.",
      },
      {
        title: "Көп кездешүүчү каталардан сактануу",
        points: [
          "Амалдардын тартибин бузбоо — эң башкы шарт",
          "Сандарды көчүрүүдө жана эсептөөдө кунт коюу",
          "Жоопту кайра текшерип коюу адатын калыптандыруу",
        ],
        note: "Окуучулардан кайсы жерде ката кетүү мүмкүн экенин сураңыз.",
      },
      {
        title: "Өз алдынча иштөө жана бышыктоо",
        points: [
          "Тема боюнча эки мисалды өз алдынча чыгаруу",
          "Жуп менен жоопторду салыштыруу",
          "Кыйынчылык жараткан кадамды талкуулоо",
        ],
        note: "Окуучуларга 3 мүнөт берип, тандалган жоопторду доскада талкуулаңыз.",
      },
    ];

    const templatesRu = [
      {
        title: `Основное правило по теме «${derivedTitle}»`,
        points: [
          `${derivedTitle} — ключевая тема курса «${cleanSubject}» (${cleanGrade})`,
          "Сначала выполняются действия в скобках",
          "Затем слева направо умножение и деление, после — сложение и вычитание",
        ],
        note: "Разберите на доске пример и отметьте порядок действий.",
      },
      {
        title: "Пошаговый разбор примеров",
        points: [
          "Шаг 1: определить наличие скобок",
          "Шаг 2: выполнить умножение или деление",
          "Шаг 3: выполнить сложение или вычитание и проверить ответ",
        ],
        note: "Предложите ученикам прокомментировать каждый шаг решения.",
      },
      {
        title: "Типичные ошибки и самопроверка",
        points: [
          "Нарушение порядка выполнения действий",
          "Невнимательность при переносе чисел и вычислениях",
          "Обязательная проверка полученного результата",
        ],
        note: "Обсудите, как избежать типичных ошибок при самостоятельной работе.",
      },
      {
        title: "Закрепление и практика",
        points: [
          "Самостоятельное решение двух заданий по теме",
          "Взаимопроверка в парах",
          "Краткий разбор сложных моментов",
        ],
        note: "Дайте ученикам время на выполнение и проверьте ответы вместе.",
      },
    ];

    const pool = lang === "ky" ? templatesKy : templatesRu;
    const needed = Math.max(2, slideCount - 2);

    for (let i = 0; i < needed; i++) {
      const item = pool[i % pool.length];
      const layout = layoutCycle[i % layoutCycle.length];
      slides.push({
        number: slides.length + 1,
        layout,
        title: i >= pool.length ? `${item.title} (${i + 1})` : item.title,
        points: item.points,
        statNumber: layout === "big-number" ? `${i + 2}-бөлүк` : undefined,
        speakerNote: item.note,
        visualTopic: baseVisual,
        imageUrl: pickStockImageByText(`${derivedTitle} ${item.title}`, baseVisual),
      });
    }
  }

  slides.push({
    number: slides.length + 1,
    layout: "split-right",
    title:
      lang === "ky"
        ? "Сабактын жыйынтыгы жана үй тапшырмасы"
        : "Итоги урока и домашнее задание",
    points:
      lang === "ky"
        ? [
            `«${derivedTitle}» боюнча негизги эрежелер бышыкталды`,
            "Үй тапшырмасы: тема боюнча 3–4 мисал чыгаруу жана эрежени кайталоо",
            "Суроолор жана жыйынтыктоо",
          ]
        : [
            `Закреплены основные правила по теме «${derivedTitle}»`,
            "Домашнее задание: решить 3–4 примера и повторить правило",
            "Ответы на вопросы и подведение итогов",
          ],
    speakerNote:
      lang === "ky"
        ? "Сабакты жыйынтыктап, үй тапшырмасын түшүндүрүңүз."
        : "Подведите итог урока и поясните домашнее задание.",
    visualTopic: baseVisual,
    imageUrl: pickStockImageByText(`${derivedTitle} жыйынтык`, baseVisual),
  });

  return slides;
}

function SlideVisual({
  slide,
  label,
  isChalkboard,
}: {
  slide: Slide;
  label: string;
  isChalkboard?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (slide.imageUrl && !imgFailed) {
    return (
      <div className="w-full md:w-56 shrink-0 rounded-xl overflow-hidden border border-white/20 bg-black/20">
        <img
          src={slide.imageUrl}
          alt={slide.title}
          onError={() => setImgFailed(true)}
          className="w-full h-36 object-cover"
        />
        <div className="px-2.5 py-1.5 text-[11px] text-white/90 bg-black/40 truncate">
          {label}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full md:w-52 shrink-0 rounded-xl border p-3 flex flex-col items-center justify-between ${
        isChalkboard ? "border-white/20 bg-white/5" : "border-black/10 bg-white/90"
      }`}
    >
      <svg viewBox="0 0 180 120" className="w-full h-28" role="img" aria-label={label}>
        {slide.visualTopic === "math" && (
          <g>
            <rect
              x="12"
              y="12"
              width="156"
              height="96"
              rx="12"
              fill={isChalkboard ? "#132a1f" : "#eff6ff"}
            />
            <circle
              cx="52"
              cy="48"
              r="20"
              fill={isChalkboard ? "#fde68a" : "#1e3a8a"}
              opacity="0.18"
            />
            <polygon
              points="122,26 146,66 98,66"
              fill={isChalkboard ? "#86efac" : "#2563eb"}
              opacity="0.85"
            />
            <rect
              x="34"
              y="76"
              width="54"
              height="10"
              rx="5"
              fill={isChalkboard ? "#fde68a" : "#1e3a8a"}
            />
            <rect
              x="98"
              y="76"
              width="48"
              height="10"
              rx="5"
              fill={isChalkboard ? "#38bdf8" : "#60a5fa"}
            />
            <text
              x="52"
              y="54"
              textAnchor="middle"
              fontSize="18"
              fontWeight="bold"
              fill={isChalkboard ? "#fde68a" : "#1e3a8a"}
            >
              + = ×
            </text>
          </g>
        )}
        {slide.visualTopic === "science" && (
          <g>
            <rect x="12" y="12" width="156" height="96" rx="12" fill="#ecfdf5" />
            <circle cx="132" cy="36" r="14" fill="#fbbf24" opacity="0.85" />
            <path
              d="M42 92 C42 58, 72 34, 106 34 C106 68, 76 92, 42 92 Z"
              fill="#10b981"
            />
          </g>
        )}
        {slide.visualTopic === "humanities" && (
          <g>
            <rect x="12" y="12" width="156" height="96" rx="12" fill="#fffbeb" />
            <path
              d="M36 32 Q64 26 90 36 L90 92 Q64 82 36 88 Z"
              fill="#fef3c7"
              stroke="#d97706"
              strokeWidth="2.5"
            />
            <path
              d="M144 32 Q116 26 90 36 L90 92 Q116 82 144 88 Z"
              fill="#fde68a"
              stroke="#d97706"
              strokeWidth="2.5"
            />
          </g>
        )}
        {slide.visualTopic === "tech" && (
          <g>
            <rect x="12" y="12" width="156" height="96" rx="12" fill="#0f172a" />
            <rect
              x="56"
              y="28"
              width="68"
              height="64"
              rx="10"
              fill="#1e293b"
              stroke="#38bdf8"
              strokeWidth="2.5"
            />
            <circle cx="90" cy="60" r="8" fill="#38bdf8" />
          </g>
        )}
        {slide.visualTopic === "general" && (
          <g>
            <rect x="12" y="12" width="156" height="96" rx="12" fill="#f1f5f9" />
            <circle cx="62" cy="58" r="22" fill="#1e3a8a" opacity="0.18" />
            <circle cx="114" cy="58" r="22" fill="#0ea5e9" opacity="0.22" />
          </g>
        )}
      </svg>
      <span
        className={`text-[11px] font-medium text-center mt-1 line-clamp-1 ${
          isChalkboard ? "text-slate-200" : "text-slate-600"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function AiPresentationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [backHref, setBackHref] = useState<string>("/");
  const [backLabelKy, setBackLabelKy] = useState<string>("Башкы бет");
  const [backLabelRu, setBackLabelRu] = useState<string>("Главная");

  const [lang, setLang] = useState<"ky" | "ru">("ky");
  const [mode, setMode] = useState<Mode>("topic");
  const [templateId, setTemplateId] = useState<string>(TEMPLATES[0].id);
  const [selectedFamilyKey, setSelectedFamilyKey] = useState<string>("all");
  const [showAllManualTemplates, setShowAllManualTemplates] = useState<boolean>(true);
  const [autoDesign, setAutoDesign] = useState(false);
  const [showIllustration, setShowIllustration] = useState(true);
  const [grade, setGrade] = useState("5-класс");
  const [subject, setSubject] = useState("Математика");
  const [topic, setTopic] = useState("Арифметикалык амалдар жана алардын тартиби");
  const [sourceText, setSourceText] = useState("");
  const [slideCount, setSlideCount] = useState(6);
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [slides, setSlides] = useState<Slide[]>(() =>
    buildSmartSlides({
      mode: "topic",
      grade: "5-класс",
      subject: "Математика",
      topic: "Арифметикалык амалдар жана алардын тартиби",
      sourceText: "",
      slideCount: 6,
      lang: "ky",
    })
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);

  useEffect(() => {
    const qGrade = searchParams?.get("grade");
    const qSubject = searchParams?.get("subject");
    const qReturnTo = searchParams?.get("returnTo");

    if (qGrade) setGrade(normalizeGradeSelectValue(qGrade));
    if (qSubject) setSubject(normalizeSubjectSelectValue(qSubject));

    if (qReturnTo && qReturnTo.startsWith("/class/")) {
      setBackHref(qReturnTo);
      const label = qSubject
        ? `${qSubject}${qGrade ? ` (${qGrade})` : ""}`
        : "Предметке кайтуу";
      setBackLabelKy(label);
      setBackLabelRu(label);
      return;
    }

    if (typeof window !== "undefined") {
      const savedUrl = window.sessionStorage.getItem("bilim_return_subject_url");
      const savedLabel = window.sessionStorage.getItem("bilim_return_subject_label");
      if (savedUrl && savedUrl.startsWith("/class/")) {
        setBackHref(savedUrl);
        if (savedLabel) {
          setBackLabelKy(savedLabel);
          setBackLabelRu(savedLabel);
        } else {
          setBackLabelKy("Предметке кайтуу");
          setBackLabelRu("К предмету");
        }
      }
    }
  }, [searchParams]);

  const currentSlide = slides[activeIndex] || slides[0];
  const currentTemplate = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];

  const manualTemplatesList = useMemo(() => {
    const base =
      selectedFamilyKey === "all"
        ? TEMPLATES
        : TEMPLATES.filter((t) => t.categoryKey === selectedFamilyKey);
    return showAllManualTemplates ? base : base.slice(0, 12);
  }, [selectedFamilyKey, showAllManualTemplates]);

  const visualLabel = useMemo(() => {
    const mapKy: Record<VisualTopic, string> = {
      math: "Математика / Эсептөө",
      science: "Табият / Илим",
      humanities: "Китеп / Маданият",
      tech: "Санарип / Технология",
      general: "Окуу иллюстрациясы",
    };
    const mapRu: Record<VisualTopic, string> = {
      math: "Математика / Расчёты",
      science: "Природа / Наука",
      humanities: "Книга / Культура",
      tech: "Технологии",
      general: "Учебная иллюстрация",
    };
    return lang === "ky"
      ? mapKy[currentSlide.visualTopic]
      : mapRu[currentSlide.visualTopic];
  }, [currentSlide.visualTopic, lang]);

  const updateCurrentSlideField = (patch: Partial<Slide>) => {
    setSlides((prev) =>
      prev.map((s, idx) => (idx === activeIndex ? { ...s, ...patch } : s))
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setCopied(false);
    setStatusNote("");
    setIsEditing(false);

    const generatedSlides = buildSmartSlides({
      mode,
      grade,
      subject,
      topic,
      sourceText,
      slideCount,
      lang,
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch("/api/generate-slides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          mode,
          grade,
          subject,
          topic,
          sourceText,
          slideCount,
          lang,
        }),
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.slides) && data.slides.length > 0) {
          const normalized: Slide[] = data.slides.map(
            (item: Partial<Slide>, i: number) => {
              const textBlob = `${item.title || ""} ${(item.points || []).join(" ")}`;
              const vTopic = detectVisualTopic(subject, textBlob);
              return {
                number: typeof item.number === "number" ? item.number : i + 1,
                layout: item.layout || (i === 0 ? "cover" : "split-right"),
                title: item.title || `${i + 1}-слайд`,
                subtitle: item.subtitle || "",
                points: Array.isArray(item.points) ? item.points.map(String) : [],
                statNumber: item.statNumber || "",
                speakerNote: item.speakerNote || "",
                visualTopic: vTopic,
                imageUrl: item.imageUrl || pickStockImageByText(textBlob, vTopic),
              };
            }
          );

          setSlides(normalized);
          setActiveIndex(0);
          if (autoDesign && normalized[0]) {
            setTemplateId(
              pickTemplateForTopicAndText(
                normalized[0].visualTopic,
                `${grade} ${subject} ${topic} ${sourceText} ${normalized[0].title}`
              )
            );
          }
          setStatusNote(
            lang === "ky"
              ? "AI слайддары даярдалды."
              : "Слайды успешно сгенерированы."
          );
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to local smart slides below
    }

    setSlides(generatedSlides);
    setActiveIndex(0);
    if (autoDesign && generatedSlides[0]) {
      setTemplateId(
        pickTemplateForTopicAndText(
          generatedSlides[0].visualTopic,
          `${grade} ${subject} ${topic} ${sourceText}`
        )
      );
    }
    setStatusNote(
      lang === "ky"
        ? "Тема/текст боюнча автоматтык слайддар түзүлдү."
        : "Созданы слайды на основе темы или текста."
    );
    setLoading(false);
  };

  const handleCopySlideText = async () => {
    const lines = [
      `${currentSlide.number}-слайд: ${currentSlide.title}`,
      currentSlide.subtitle ? currentSlide.subtitle : "",
      ...currentSlide.points.map((p) => `• ${p}`),
      currentSlide.speakerNote
        ? `${lang === "ky" ? "Эскертме" : "Заметка"}: ${currentSlide.speakerNote}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadPptx = async () => {
    setExportingPptx(true);
    try {
      const moduleName = "pptxgenjs";
      const mod = await import(/* webpackIgnore: true */ moduleName).catch(
        () => null
      );
      const PptxGenCtor =
        mod?.default || (typeof window !== "undefined" ? (window as unknown as { PptxGenJS?: unknown }).PptxGenJS : null);

      if (typeof PptxGenCtor !== "function") {
        setStatusNote(
          lang === "ky"
            ? "PPTX экспорту үчүн «npm install pptxgenjs» орнотулушу керек."
            : "Для экспорта в PPTX установите «npm install pptxgenjs»."
        );
        setExportingPptx(false);
        return;
      }

      const pptx = new (PptxGenCtor as new () => {
        layout: string;
        addSlide: () => {
          background: { color: string };
          addText: (
            text: string,
            opts: {
              x: number;
              y: number;
              w: number;
              h?: number;
              fontSize?: number;
              bold?: boolean;
              color?: string;
            }
          ) => void;
        };
        writeFile: (opts: { fileName: string }) => Promise<void> | void;
      })();

      pptx.layout = "LAYOUT_WIDE";

      slides.forEach((s) => {
        const slide = pptx.addSlide();
        slide.background = { color: currentTemplate.pptxBg };
        slide.addText(s.title, {
          x: 0.6,
          y: 0.5,
          w: 12,
          h: 0.8,
          fontSize: 26,
          bold: true,
          color: currentTemplate.pptxTitle,
        });

        const bodyLines = [
          s.subtitle ? s.subtitle : "",
          ...s.points.map((pt) => `• ${pt}`),
        ]
          .filter(Boolean)
          .join("\n");

        slide.addText(bodyLines, {
          x: 0.6,
          y: 1.5,
          w: 12,
          h: 4.8,
          fontSize: 17,
          color: currentTemplate.pptxText,
        });
      });

      const safeTitle = (topic || "presentation")
        .replace(/[^\p{L}\p{N}_-]+/gu, "_")
        .slice(0, 40);
      await pptx.writeFile({ fileName: `${safeTitle}.pptx` });
      setStatusNote(
        lang === "ky" ? "PPTX файл жүктөлдү." : "PPTX-файл сохранён."
      );
    } catch {
      setStatusNote(
        lang === "ky"
          ? "PPTX жүктөөдө ката чыкты. Текстти көчүрүп колдоно аласыз."
          : "Ошибка при экспорте PPTX. Вы можете скопировать текст."
      );
    } finally {
      setExportingPptx(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href={backHref}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              ← {lang === "ky" ? backLabelKy : backLabelRu}
            </Link>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            >
              {lang === "ky" ? "Башкы бет" : "Главная"}
            </button>
          </div>

          <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
            {lang === "ky"
              ? "AI Презентация генератору"
              : "Генератор AI-презентаций"}
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === "ky" ? "ru" : "ky"))}
              className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-xs font-extrabold hover:bg-blue-100 transition cursor-pointer"
            >
              {lang === "ky" ? "КЫР → РУС" : "РУС → КЫР"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Settings Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 h-fit"
        >
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode("topic")}
              className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                mode === "topic"
                  ? "bg-white text-blue-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {lang === "ky" ? "Тема боюнча" : "По теме"}
            </button>
            <button
              type="button"
              onClick={() => setMode("text")}
              className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                mode === "text"
                  ? "bg-white text-blue-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {lang === "ky" ? "Тексттен" : "Из текста"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ky" ? "Класс" : "Класс"}
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ky" ? "Предмет" : "Предмет"}
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              {lang === "ky" ? "Сабактын темасы" : "Тема урока"}
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                lang === "ky"
                  ? "Мисалы: Көбөйтүү таблицасы"
                  : "Например: Таблица умножения"
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {mode === "text" && (
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ky" ? "Баштапкы текст" : "Исходный текст"}
              </label>
              <textarea
                rows={5}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder={
                  lang === "ky"
                    ? "Конспект же макала текстин бул жерге чаптаңыз..."
                    : "Вставьте текст конспекта или статьи..."
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ky" ? "Слайд саны" : "Число слайдов"}
              </label>
              <select
                value={slideCount}
                onChange={(e) => setSlideCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {[4, 5, 6, 7, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} {lang === "ky" ? "слайд" : "слайдов"}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-5 space-y-1.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDesign}
                  onChange={(e) => setAutoDesign(e.target.checked)}
                  className="rounded border-slate-300"
                />
                {lang === "ky" ? "Тема боюнча дизайн" : "Автодизайн по теме"}
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showIllustration}
                  onChange={(e) => setShowIllustration(e.target.checked)}
                  className="rounded border-slate-300"
                />
                {lang === "ky" ? "Иллюстрацияны көрсөтүү" : "Показывать иллюстрацию"}
              </label>
            </div>
          </div>

          {/* Theme Family Filter */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-600">
                {lang === "ky" ? "Түстөр тобу" : "Цветовая группа"}
              </span>
              <button
                type="button"
                onClick={() => setShowAllManualTemplates((v) => !v)}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {showAllManualTemplates
                  ? lang === "ky"
                    ? "Кыскартуу"
                    : "Свернуть"
                  : lang === "ky"
                  ? "Баарын көрүү"
                  : "Показать все"}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-2.5">
              <button
                type="button"
                onClick={() => setSelectedFamilyKey("all")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  selectedFamilyKey === "all"
                    ? "bg-blue-900 text-white border-blue-900"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {lang === "ky" ? "Баары" : "Все"}
              </button>
              {COLOR_FAMILIES.map((fam) => (
                <button
                  key={fam.key}
                  type="button"
                  onClick={() => setSelectedFamilyKey(fam.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    selectedFamilyKey === fam.key
                      ? "bg-blue-900 text-white border-blue-900"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {lang === "ky" ? fam.ky : fam.ru}
                </button>
              ))}
            </div>

            <div className="max-h-36 overflow-y-auto grid grid-cols-2 gap-1.5 pr-1">
              {manualTemplatesList.map((tpl) => {
                const selected = tpl.id === currentTemplate.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setAutoDesign(false);
                      setTemplateId(tpl.id);
                    }}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left text-xs transition cursor-pointer ${
                      selected
                        ? "border-blue-600 bg-blue-50 font-bold text-blue-950"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                      style={{
                        backgroundColor: tpl.previewBg,
                        boxShadow: `inset 0 0 0 2px ${tpl.previewAccent}`,
                      }}
                    />
                    <span className="truncate">
                      {lang === "ky" ? tpl.nameKy : tpl.nameRu}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-extrabold shadow-sm transition cursor-pointer"
          >
            {loading
              ? lang === "ky"
                ? "Түзүлүүдө..."
                : "Генерация..."
              : lang === "ky"
              ? "Презентация түзүү"
              : "Создать презентацию"}
          </button>

          {statusNote && (
            <p className="text-xs font-medium text-blue-800 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2">
              {statusNote}
            </p>
          )}
        </form>

        {/* Right Slide Preview & Controls */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                ← {lang === "ky" ? "Мурунку" : "Назад"}
              </button>
              <span className="text-xs sm:text-sm font-extrabold text-slate-800 px-2">
                {activeIndex + 1} / {slides.length}
              </span>
              <button
                type="button"
                disabled={activeIndex >= slides.length - 1}
                onClick={() =>
                  setActiveIndex((i) => Math.min(slides.length - 1, i + 1))
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                {lang === "ky" ? "Кийинки" : "Далее"} →
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing((v) => !v)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {isEditing
                  ? lang === "ky"
                    ? "Бүтүрүү"
                    : "Готово"
                  : lang === "ky"
                  ? "Түзөтүү"
                  : "Редактировать"}
              </button>
              <button
                type="button"
                onClick={handleCopySlideText}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copied
                  ? lang === "ky"
                    ? "Көчүрүлдү!"
                    : "Скопировано!"
                  : lang === "ky"
                  ? "Текстти көчүрүү"
                  : "Копировать"}
              </button>
              <button
                type="button"
                disabled={exportingPptx}
                onClick={handleDownloadPptx}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
              >
                {exportingPptx
                  ? lang === "ky"
                    ? "Жүктөлүүдө..."
                    : "Сохранение..."
                  : "PPTX жүктөө"}
              </button>
            </div>
          </div>

          {/* Slide Stage */}
          <div
            className="rounded-3xl border-4 p-3 sm:p-5 shadow-md transition"
            style={currentTemplate.stageOuterStyle}
          >
            <div
              className="rounded-2xl border p-6 sm:p-8 min-h-[340px] flex flex-col justify-between gap-6"
              style={currentTemplate.stageInnerStyle}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="px-2.5 py-1 rounded-full text-xs font-bold"
                    style={currentTemplate.badgeStyle}
                  >
                    {lang === "ky"
                      ? currentTemplate.nameKy
                      : currentTemplate.nameRu}
                  </span>
                  <span className="text-xs font-bold" style={currentTemplate.mutedStyle}>
                    #{currentSlide.number}
                  </span>
                </div>

                {isEditing ? (
                  <input
                    type="text"
                    value={currentSlide.title}
                    onChange={(e) =>
                      updateCurrentSlideField({ title: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white/95 text-slate-900 px-3 py-2 text-lg font-extrabold"
                  />
                ) : (
                  <h2
                    className="text-2xl sm:text-3xl font-extrabold leading-snug"
                    style={currentTemplate.titleStyle}
                  >
                    {currentSlide.title}
                  </h2>
                )}

                {currentSlide.subtitle && (
                  <p
                    className="text-sm sm:text-base font-medium"
                    style={currentTemplate.subtitleStyle}
                  >
                    {currentSlide.subtitle}
                  </p>
                )}

                <div className="flex flex-col md:flex-row items-start justify-between gap-5 pt-2">
                  <ul className="space-y-2.5 flex-1">
                    {currentSlide.points.map((pt, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm sm:text-base leading-relaxed"
                        style={currentTemplate.textStyle}
                      >
                        <span
                          className="font-extrabold mt-0.5 select-none"
                          style={{ color: currentTemplate.bulletColor }}
                        >
                          •
                        </span>
                        {isEditing ? (
                          <input
                            type="text"
                            value={pt}
                            onChange={(e) => {
                              const nextPoints = [...currentSlide.points];
                              nextPoints[idx] = e.target.value;
                              updateCurrentSlideField({ points: nextPoints });
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white/95 text-slate-900 px-2.5 py-1 text-sm"
                          />
                        ) : (
                          <span>{pt}</span>
                        )}
                      </li>
                    ))}
                  </ul>

                  {showIllustration && (
                    <SlideVisual
                      slide={currentSlide}
                      label={visualLabel}
                      isChalkboard={currentTemplate.isChalkboard}
                    />
                  )}
                </div>
              </div>

              {currentSlide.speakerNote && (
                <div
                  className="rounded-xl border px-4 py-3 text-xs sm:text-sm"
                  style={currentTemplate.subCardStyle}
                >
                  <span className="font-bold mr-1.5">
                    {lang === "ky" ? "Мугалимге эскертме:" : "Заметка учителя:"}
                  </span>
                  <span>{currentSlide.speakerNote}</span>
                </div>
              )}
            </div>
          </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.number}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  idx === activeIndex
                    ? "border-blue-600 bg-blue-50 text-blue-950 font-bold"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="text-[11px] opacity-70">#{s.number}</div>
                <div className="text-xs line-clamp-2 mt-0.5">{s.title}</div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function AiPresentationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center p-6">
          <div className="text-sm font-semibold">Жүктөлүүдө...</div>
        </div>
      }
    >
      <AiPresentationContent />
    </Suspense>
  );
}