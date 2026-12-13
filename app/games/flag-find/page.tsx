"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type RegionGroup = "all" | "asia_turkic" | "europe" | "world_rest";
type PlayMode = "two_teams" | "solo_mobile";

type CountryItem = {
  code: string;
  name: string;
  capital: string;
  region: Exclude<RegionGroup, "all">;
};

type FlagQuestion = {
  id: string;
  countryCode: string;
  promptTitle: string;
  promptSub: string;
  options: [CountryItem, CountryItem, CountryItem, CountryItem];
  correctCode: string;
};

const COUNTRIES: CountryItem[] = [
  // Азия жана Түрк тилдүү (36)
  { code: "KG", name: "Кыргызстан", capital: "Бишкек", region: "asia_turkic" },
  { code: "TR", name: "Түркия", capital: "Анкара", region: "asia_turkic" },
  { code: "KZ", name: "Казакстан", capital: "Астана", region: "asia_turkic" },
  { code: "UZ", name: "Өзбекстан", capital: "Ташкент", region: "asia_turkic" },
  { code: "AZ", name: "Азербайжан", capital: "Баку", region: "asia_turkic" },
  { code: "TM", name: "Түркмөнстан", capital: "Ашхабад", region: "asia_turkic" },
  { code: "JP", name: "Япония", capital: "Токио", region: "asia_turkic" },
  { code: "KR", name: "Түштүк Корея", capital: "Сеул", region: "asia_turkic" },
  { code: "CN", name: "Кытай", capital: "Пекин", region: "asia_turkic" },
  { code: "IN", name: "Индия", capital: "Нью-Дели", region: "asia_turkic" },
  { code: "SA", name: "Сауд Арабиясы", capital: "Эр-Рияд", region: "asia_turkic" },
  { code: "AE", name: "БАЭ", capital: "Абу-Даби", region: "asia_turkic" },
  { code: "TH", name: "Таиланд", capital: "Бангкок", region: "asia_turkic" },
  { code: "VN", name: "Вьетнам", capital: "Ханой", region: "asia_turkic" },
  { code: "ID", name: "Индонезия", capital: "Жакарта", region: "asia_turkic" },
  { code: "MY", name: "Малайзия", capital: "Куала-Лумпур", region: "asia_turkic" },
  { code: "PK", name: "Пакистан", capital: "Исламабад", region: "asia_turkic" },
  { code: "IR", name: "Иран", capital: "Тегеран", region: "asia_turkic" },
  { code: "IL", name: "Израил", capital: "Иерусалим", region: "asia_turkic" },
  { code: "SG", name: "Сингапур", capital: "Сингапур", region: "asia_turkic" },
  { code: "PH", name: "Филиппин", capital: "Манила", region: "asia_turkic" },
  { code: "GE", name: "Грузия", capital: "Тбилиси", region: "asia_turkic" },
  { code: "AM", name: "Армения", capital: "Ереван", region: "asia_turkic" },
  { code: "QA", name: "Катар", capital: "Доха", region: "asia_turkic" },
  { code: "KW", name: "Кувейт", capital: "Эль-Кувейт", region: "asia_turkic" },
  { code: "JO", name: "Иордания", capital: "Амман", region: "asia_turkic" },
  { code: "LB", name: "Ливан", capital: "Бейрут", region: "asia_turkic" },
  { code: "IQ", name: "Ирак", capital: "Багдад", region: "asia_turkic" },
  { code: "OM", name: "Оман", capital: "Маскат", region: "asia_turkic" },
  { code: "BH", name: "Бахрейн", capital: "Манама", region: "asia_turkic" },
  { code: "BD", name: "Бангладеш", capital: "Дакка", region: "asia_turkic" },
  { code: "LK", name: "Шри-Ланка", capital: "Шри-Джаяварденепура-Котте", region: "asia_turkic" },
  { code: "NP", name: "Непал", capital: "Катманду", region: "asia_turkic" },
  { code: "MN", name: "Монголия", capital: "Улан-Батор", region: "asia_turkic" },
  { code: "TJ", name: "Тажикстан", capital: "Душанбе", region: "asia_turkic" },
  { code: "CY", name: "Кипр", capital: "Никосия", region: "asia_turkic" },

  // Европа (34)
  { code: "DE", name: "Германия", capital: "Берлин", region: "europe" },
  { code: "FR", name: "Франция", capital: "Париж", region: "europe" },
  { code: "IT", name: "Италия", capital: "Рим", region: "europe" },
  { code: "ES", name: "Испания", capital: "Мадрид", region: "europe" },
  { code: "GB", name: "Улуу Британия", capital: "Лондон", region: "europe" },
  { code: "UA", name: "Украина", capital: "Киев", region: "europe" },
  { code: "PL", name: "Польша", capital: "Варшава", region: "europe" },
  { code: "SE", name: "Швеция", capital: "Стокгольм", region: "europe" },
  { code: "NO", name: "Норвегия", capital: "Осло", region: "europe" },
  { code: "FI", name: "Финляндия", capital: "Хельсинки", region: "europe" },
  { code: "CH", name: "Швейцария", capital: "Берн", region: "europe" },
  { code: "GR", name: "Греция", capital: "Афина", region: "europe" },
  { code: "PT", name: "Португалия", capital: "Лиссабон", region: "europe" },
  { code: "NL", name: "Нидерланд", capital: "Амстердам", region: "europe" },
  { code: "RU", name: "Орусия", capital: "Москва", region: "europe" },
  { code: "BY", name: "Беларусь", capital: "Минск", region: "europe" },
  { code: "AT", name: "Австрия", capital: "Вена", region: "europe" },
  { code: "BE", name: "Бельгия", capital: "Брюссель", region: "europe" },
  { code: "DK", name: "Дания", capital: "Копенгаген", region: "europe" },
  { code: "IE", name: "Ирландия", capital: "Дублин", region: "europe" },
  { code: "CZ", name: "Чехия", capital: "Прага", region: "europe" },
  { code: "SK", name: "Словакия", capital: "Братислава", region: "europe" },
  { code: "HU", name: "Венгрия", capital: "Будапешт", region: "europe" },
  { code: "RO", name: "Румыния", capital: "Бухарест", region: "europe" },
  { code: "BG", name: "Болгария", capital: "София", region: "europe" },
  { code: "HR", name: "Хорватия", capital: "Загреб", region: "europe" },
  { code: "RS", name: "Сербия", capital: "Белград", region: "europe" },
  { code: "SI", name: "Словения", capital: "Любляна", region: "europe" },
  { code: "EE", name: "Эстония", capital: "Таллин", region: "europe" },
  { code: "LV", name: "Латвия", capital: "Рига", region: "europe" },
  { code: "LT", name: "Литва", capital: "Вильнюс", region: "europe" },
  { code: "IS", name: "Исландия", capital: "Рейкьявик", region: "europe" },
  { code: "LU", name: "Люксембург", capital: "Люксембург", region: "europe" },
  { code: "MT", name: "Мальта", capital: "Валлетта", region: "europe" },

  // Америка, Африка жана Океания (30)
  { code: "US", name: "АКШ", capital: "Вашингтон", region: "world_rest" },
  { code: "CA", name: "Канада", capital: "Оттава", region: "world_rest" },
  { code: "BR", name: "Бразилия", capital: "Бразилиа", region: "world_rest" },
  { code: "AR", name: "Аргентина", capital: "Буэнос-Айрес", region: "world_rest" },
  { code: "MX", name: "Мексика", capital: "Мехико", region: "world_rest" },
  { code: "CL", name: "Чили", capital: "Сантьяго", region: "world_rest" },
  { code: "CO", name: "Колумбия", capital: "Богота", region: "world_rest" },
  { code: "PE", name: "Перу", capital: "Лима", region: "world_rest" },
  { code: "UY", name: "Уругвай", capital: "Монтевидео", region: "world_rest" },
  { code: "VE", name: "Венесуэла", capital: "Каракас", region: "world_rest" },
  { code: "EC", name: "Эквадор", capital: "Кито", region: "world_rest" },
  { code: "BO", name: "Боливия", capital: "Сукре", region: "world_rest" },
  { code: "PY", name: "Парагвай", capital: "Асунсьон", region: "world_rest" },
  { code: "CU", name: "Куба", capital: "Гавана", region: "world_rest" },
  { code: "PA", name: "Панама", capital: "Панама", region: "world_rest" },
  { code: "CR", name: "Коста-Рика", capital: "Сан-Хосе", region: "world_rest" },
  { code: "EG", name: "Египет", capital: "Каир", region: "world_rest" },
  { code: "ZA", name: "Түштүк Африка", capital: "Претория", region: "world_rest" },
  { code: "NG", name: "Нигерия", capital: "Абуджа", region: "world_rest" },
  { code: "MA", name: "Марокко", capital: "Рабат", region: "world_rest" },
  { code: "KE", name: "Кения", capital: "Найроби", region: "world_rest" },
  { code: "ET", name: "Эфиопия", capital: "Аддис-Абеба", region: "world_rest" },
  { code: "GH", name: "Гана", capital: "Аккра", region: "world_rest" },
  { code: "TN", name: "Тунис", capital: "Тунис", region: "world_rest" },
  { code: "DZ", name: "Алжир", capital: "Алжир", region: "world_rest" },
  { code: "SN", name: "Сенегал", capital: "Дакар", region: "world_rest" },
  { code: "TZ", name: "Танзания", capital: "Додома", region: "world_rest" },
  { code: "CM", name: "Камерун", capital: "Яунде", region: "world_rest" },
  { code: "AU", name: "Австралия", capital: "Канберра", region: "world_rest" },
  { code: "NZ", name: "Жаңы Зеландия", capital: "Веллингтон", region: "world_rest" },
];

const QUESTION_COUNTS = [10, 15, 20, 30] as const;
const OPTION_LETTERS = ["A", "B", "C", "D"] as const;
const FINISH_DISTANCE = 100;
const SEEN_FLAGS_KEY = "bilim_bulagy_flag_find_seen_v9";
const VISIT_COUNT_KEY = "bilim_bulagy_flag_find_visits_v8";

function createSeededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 123456789;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffleWithSeed<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildFlagQuestions(count: number, region: RegionGroup): FlagQuestion[] {
  const pool =
    region === "all" ? COUNTRIES : COUNTRIES.filter((c) => c.region === region);
  const sourcePool = pool.length >= 4 ? pool : COUNTRIES;

  let seenIds: string[] = [];
  let visitCount = 1;

  if (typeof window !== "undefined") {
    try {
      const rawSeen = window.localStorage.getItem(SEEN_FLAGS_KEY);
      if (rawSeen) {
        const parsed = JSON.parse(rawSeen);
        if (Array.isArray(parsed)) {
          seenIds = parsed.filter((x): x is string => typeof x === "string");
        }
      }
      const rawVisits = window.localStorage.getItem(VISIT_COUNT_KEY);
      visitCount = (rawVisits ? parseInt(rawVisits, 10) : 0) + 1;
      if (!Number.isFinite(visitCount) || visitCount < 1) visitCount = 1;
      window.localStorage.setItem(VISIT_COUNT_KEY, String(visitCount));
    } catch {
      seenIds = [];
      visitCount = 1;
    }
  }

  const seed = ((Date.now() % 2147483647) ^ (visitCount * 2654435761)) >>> 0;
  const rng = createSeededRandom(seed);

  const makeKey = (c: CountryItem, mode: "name" | "capital") => `${mode}-${c.code}`;
  const candidates: { country: CountryItem; mode: "name" | "capital"; id: string }[] = [];

  for (const c of sourcePool) {
    candidates.push({ country: c, mode: "name", id: makeKey(c, "name") });
    candidates.push({ country: c, mode: "capital", id: makeKey(c, "capital") });
  }

  let unseen = candidates.filter((item) => !seenIds.includes(item.id));
  if (unseen.length < count) {
    const remaining = shuffleWithSeed(unseen, rng);
    const recycled = shuffleWithSeed(
      candidates.filter((item) => seenIds.includes(item.id)),
      rng
    );
    unseen = [...remaining, ...recycled];
    seenIds = [];
  }

  const picked = shuffleWithSeed(unseen, rng).slice(0, count);
  const questions: FlagQuestion[] = [];

  for (const item of picked) {
    const distractors = shuffleWithSeed(
      COUNTRIES.filter((c) => c.code !== item.country.code),
      rng
    ).slice(0, 3);
    const four = shuffleWithSeed([item.country, ...distractors], rng) as [
      CountryItem,
      CountryItem,
      CountryItem,
      CountryItem,
    ];

    questions.push({
      id: item.id,
      countryCode: item.country.code,
      promptTitle:
        item.mode === "name"
          ? `${item.country.name} мамлекетинин желегин табыңыз`
          : `Борбору ${item.country.capital} болгон мамлекеттин желегин табыңыз`,
      promptSub:
        item.mode === "name"
          ? `Борбору: ${item.country.capital}`
          : "Төмөнкү 4 желектин ичинен туурасын басыңыз",
      options: four,
      correctCode: item.country.code,
    });
  }

  if (typeof window !== "undefined") {
    try {
      const updated = Array.from(new Set([...seenIds, ...questions.map((q) => q.id)]));
      window.localStorage.setItem(SEEN_FLAGS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage error
    }
  }

  return questions;
}

function renderFlagBody(code: string): React.ReactNode {
  switch (code) {
    case "KG":
      return (
        <>
          <rect width="120" height="72" fill="#e11d48" />
          <circle cx="60" cy="36" r="16" fill="#facc15" />
          <path
            d="M46 36 C52 28, 68 28, 74 36 M46 39 C53 33, 67 33, 74 39 M48 33 C55 41, 65 41, 72 33"
            stroke="#e11d48"
            strokeWidth="2.2"
            fill="none"
          />
        </>
      );
    case "TR":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <circle cx="48" cy="36" r="16" fill="#ffffff" />
          <circle cx="52" cy="36" r="12.8" fill="#dc2626" />
          <polygon points="74,36 66,38.8 68.5,31 68.5,41 66,33.2" fill="#ffffff" />
        </>
      );
    case "KZ":
      return (
        <>
          <rect width="120" height="72" fill="#0ea5e9" />
          <rect x="10" y="10" width="6" height="52" fill="#facc15" />
          <circle cx="64" cy="36" r="13" fill="#facc15" />
        </>
      );
    case "UZ":
      return (
        <>
          <rect width="120" height="23" fill="#0284c7" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="49" width="120" height="23" fill="#16a34a" />
          <rect y="22.5" width="120" height="2" fill="#dc2626" />
          <rect y="47.5" width="120" height="2" fill="#dc2626" />
          <circle cx="26" cy="11.5" r="6.5" fill="#ffffff" />
          <circle cx="28.5" cy="11.5" r="5" fill="#0284c7" />
        </>
      );
    case "AZ":
      return (
        <>
          <rect width="120" height="24" fill="#0284c7" />
          <rect y="24" width="120" height="24" fill="#dc2626" />
          <rect y="48" width="120" height="24" fill="#16a34a" />
          <circle cx="58" cy="36" r="8.5" fill="#ffffff" />
          <circle cx="60.5" cy="36" r="6.8" fill="#dc2626" />
          <circle cx="71" cy="36" r="4.5" fill="#ffffff" />
        </>
      );
    case "TM":
      return (
        <>
          <rect width="120" height="72" fill="#15803d" />
          <rect x="16" width="18" height="72" fill="#b91c1c" />
          <circle cx="74" cy="24" r="9" fill="#ffffff" />
          <circle cx="77" cy="24" r="7.2" fill="#15803d" />
          <circle cx="88" cy="22" r="2.5" fill="#ffffff" />
          <circle cx="93" cy="28" r="2.5" fill="#ffffff" />
        </>
      );
    case "JP":
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          <circle cx="60" cy="36" r="18" fill="#dc2626" />
        </>
      );
    case "KR":
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          <circle cx="60" cy="36" r="15" fill="#dc2626" />
          <path d="M45 36 A15 15 0 0 0 75 36 A7.5 7.5 0 0 1 60 36 A7.5 7.5 0 0 0 45 36" fill="#2563eb" />
        </>
      );
    case "CN":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <polygon points="24,16 27,25 36,25 29,30 31.5,39 24,33.5 16.5,39 19,30 12,25 21,25" fill="#facc15" />
          <circle cx="44" cy="14" r="3" fill="#facc15" />
          <circle cx="49" cy="22" r="3" fill="#facc15" />
          <circle cx="49" cy="32" r="3" fill="#facc15" />
          <circle cx="44" cy="40" r="3" fill="#facc15" />
        </>
      );
    case "IN":
      return (
        <>
          <rect width="120" height="24" fill="#f97316" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#16a34a" />
          <circle cx="60" cy="36" r="9.5" fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
        </>
      );
    case "SA":
      return (
        <>
          <rect width="120" height="72" fill="#15803d" />
          <line x1="28" y1="30" x2="92" y2="30" stroke="#ffffff" strokeWidth="3.5" />
          <line x1="28" y1="44" x2="92" y2="44" stroke="#ffffff" strokeWidth="3.5" />
        </>
      );
    case "AE":
      return (
        <>
          <rect x="30" width="90" height="24" fill="#16a34a" />
          <rect x="30" y="24" width="90" height="24" fill="#ffffff" />
          <rect x="30" y="48" width="90" height="24" fill="#0f172a" />
          <rect width="30" height="72" fill="#dc2626" />
        </>
      );
    case "TH":
      return (
        <>
          <rect width="120" height="12" fill="#dc2626" />
          <rect y="12" width="120" height="12" fill="#ffffff" />
          <rect y="24" width="120" height="24" fill="#1e3a8a" />
          <rect y="48" width="120" height="12" fill="#ffffff" />
          <rect y="60" width="120" height="12" fill="#dc2626" />
        </>
      );
    case "VN":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <polygon points="60,15 65,30 81,30 68,39 73,54 60,45 47,54 52,39 39,30 55,30" fill="#facc15" />
        </>
      );
    case "ID":
      return (
        <>
          <rect width="120" height="36" fill="#dc2626" />
          <rect y="36" width="120" height="36" fill="#ffffff" />
        </>
      );
    case "MY":
      return (
        <>
          {[0, 12, 24, 36, 48, 60].map((y, i) => (
            <rect key={y} y={y} width="120" height="6" fill={i % 2 === 0 ? "#dc2626" : "#ffffff"} />
          ))}
          <rect width="60" height="40" fill="#1e3a8a" />
          <circle cx="28" cy="20" r="11" fill="#facc15" />
          <circle cx="32" cy="20" r="9" fill="#1e3a8a" />
        </>
      );
    case "PK":
      return (
        <>
          <rect width="30" height="72" fill="#ffffff" />
          <rect x="30" width="90" height="72" fill="#15803d" />
          <circle cx="76" cy="36" r="14" fill="#ffffff" />
          <circle cx="80" cy="33" r="12" fill="#15803d" />
          <polygon points="82,25 84,30 89,30 85,33 86.5,38 82,35 77.5,38 79,33 75,30 80,30" fill="#ffffff" />
        </>
      );
    case "IR":
      return (
        <>
          <rect width="120" height="24" fill="#16a34a" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "IL":
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          <rect y="10" width="120" height="9" fill="#1d4ed8" />
          <rect y="53" width="120" height="9" fill="#1d4ed8" />
          <polygon points="60,23 71,43 49,43" fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
          <polygon points="60,49 71,29 49,29" fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
        </>
      );
    case "SG":
      return (
        <>
          <rect width="120" height="36" fill="#dc2626" />
          <rect y="36" width="120" height="36" fill="#ffffff" />
          <circle cx="34" cy="18" r="10" fill="#ffffff" />
          <circle cx="38" cy="18" r="8.5" fill="#dc2626" />
        </>
      );
    case "PH":
      return (
        <>
          <rect width="120" height="36" fill="#1d4ed8" />
          <rect y="36" width="120" height="36" fill="#dc2626" />
          <polygon points="0,0 56,36 0,72" fill="#ffffff" />
          <circle cx="20" cy="36" r="8" fill="#facc15" />
        </>
      );
    case "GE":
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          <rect x="54" width="12" height="72" fill="#dc2626" />
          <rect y="30" width="120" height="12" fill="#dc2626" />
        </>
      );
    case "AM":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#1d4ed8" />
          <rect y="48" width="120" height="24" fill="#f97316" />
        </>
      );
    case "QA":
      return (
        <>
          <rect width="34" height="72" fill="#ffffff" />
          <rect x="34" width="86" height="72" fill="#7f1d1d" />
          <polygon points="34,0 42,8 34,16 42,24 34,36 42,48 34,56 42,64 34,72" fill="#ffffff" />
        </>
      );
    case "KW":
      return (
        <>
          <rect width="120" height="24" fill="#15803d" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
          <polygon points="0,0 36,24 36,48 0,72" fill="#0f172a" />
        </>
      );
    case "JO":
      return (
        <>
          <rect width="120" height="24" fill="#0f172a" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#15803d" />
          <polygon points="0,0 48,36 0,72" fill="#dc2626" />
        </>
      );
    case "LB":
      return (
        <>
          <rect width="120" height="18" fill="#dc2626" />
          <rect y="18" width="120" height="36" fill="#ffffff" />
          <rect y="54" width="120" height="18" fill="#dc2626" />
          <polygon points="60,21 71,44 54,44 65,28 49,44 66,44" fill="#15803d" />
        </>
      );
    case "IQ":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#0f172a" />
        </>
      );
    case "OM":
      return (
        <>
          <rect x="34" width="86" height="24" fill="#ffffff" />
          <rect x="34" y="24" width="86" height="24" fill="#dc2626" />
          <rect x="34" y="48" width="86" height="24" fill="#15803d" />
          <rect width="34" height="72" fill="#dc2626" />
        </>
      );
    case "BH":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <polygon points="0,0 32,0 44,9 32,18 44,27 32,36 44,45 32,54 44,63 32,72 0,72" fill="#ffffff" />
        </>
      );
    case "BD":
      return (
        <>
          <rect width="120" height="72" fill="#15803d" />
          <circle cx="54" cy="36" r="18" fill="#dc2626" />
        </>
      );
    case "LK":
      return (
        <>
          <rect width="120" height="72" fill="#f59e0b" />
          <rect x="8" y="8" width="22" height="56" fill="#15803d" />
          <rect x="34" y="8" width="22" height="56" fill="#ea580c" />
          <rect x="60" y="8" width="52" height="56" fill="#881337" />
        </>
      );
    case "NP":
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          <polygon points="16,4 88,36 16,36" fill="#dc2626" stroke="#1d4ed8" strokeWidth="4" />
          <polygon points="16,32 96,68 16,68" fill="#dc2626" stroke="#1d4ed8" strokeWidth="4" />
        </>
      );
    case "MN":
      return (
        <>
          <rect width="40" height="72" fill="#dc2626" />
          <rect x="40" width="40" height="72" fill="#1d4ed8" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
        </>
      );
    case "TJ":
      return (
        <>
          <rect width="120" height="20" fill="#dc2626" />
          <rect y="20" width="120" height="32" fill="#ffffff" />
          <rect y="52" width="120" height="20" fill="#15803d" />
        </>
      );
    case "CY":
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          <path d="M40 50 Q60 58 80 50" stroke="#15803d" strokeWidth="4" fill="none" />
        </>
      );
    case "DE":
      return (
        <>
          <rect width="120" height="24" fill="#0f172a" />
          <rect y="24" width="120" height="24" fill="#dc2626" />
          <rect y="48" width="120" height="24" fill="#facc15" />
        </>
      );
    case "BE":
      return (
        <>
          <rect width="40" height="72" fill="#0f172a" />
          <rect x="40" width="40" height="72" fill="#facc15" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
        </>
      );
    case "FR":
      return (
        <>
          <rect width="40" height="72" fill="#1d4ed8" />
          <rect x="40" width="40" height="72" fill="#ffffff" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
        </>
      );
    case "IE":
      return (
        <>
          <rect width="40" height="72" fill="#16a34a" />
          <rect x="40" width="40" height="72" fill="#ffffff" />
          <rect x="80" width="40" height="72" fill="#f97316" />
        </>
      );
    case "IT":
      return (
        <>
          <rect width="40" height="72" fill="#16a34a" />
          <rect x="40" width="40" height="72" fill="#ffffff" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
        </>
      );
    case "ES":
      return (
        <>
          <rect width="120" height="18" fill="#dc2626" />
          <rect y="18" width="120" height="36" fill="#facc15" />
          <rect y="54" width="120" height="18" fill="#dc2626" />
        </>
      );
    case "GB":
      return (
        <>
          <rect width="120" height="72" fill="#1e3a8a" />
          <line x1="0" y1="0" x2="120" y2="72" stroke="#ffffff" strokeWidth="10" />
          <line x1="120" y1="0" x2="0" y2="72" stroke="#ffffff" strokeWidth="10" />
          <line x1="0" y1="0" x2="120" y2="72" stroke="#dc2626" strokeWidth="4" />
          <line x1="120" y1="0" x2="0" y2="72" stroke="#dc2626" strokeWidth="4" />
          <rect x="50" width="20" height="72" fill="#ffffff" />
          <rect y="26" width="120" height="20" fill="#ffffff" />
          <rect x="53" width="14" height="72" fill="#dc2626" />
          <rect y="29" width="120" height="14" fill="#dc2626" />
        </>
      );
    case "UA":
      return (
        <>
          <rect width="120" height="36" fill="#2563eb" />
          <rect y="36" width="120" height="36" fill="#facc15" />
        </>
      );
    case "PL":
      return (
        <>
          <rect width="120" height="36" fill="#ffffff" />
          <rect y="36" width="120" height="36" fill="#dc2626" />
        </>
      );
    case "SE":
      return (
        <>
          <rect width="120" height="72" fill="#0284c7" />
          <rect x="34" width="12" height="72" fill="#facc15" />
          <rect y="30" width="120" height="12" fill="#facc15" />
        </>
      );
    case "NO":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <rect x="32" width="16" height="72" fill="#ffffff" />
          <rect y="28" width="120" height="16" fill="#ffffff" />
          <rect x="35" width="10" height="72" fill="#1e3a8a" />
          <rect y="31" width="120" height="10" fill="#1e3a8a" />
        </>
      );
    case "DK":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <rect x="34" width="12" height="72" fill="#ffffff" />
          <rect y="30" width="120" height="12" fill="#ffffff" />
        </>
      );
    case "FI":
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          <rect x="34" width="14" height="72" fill="#1d4ed8" />
          <rect y="29" width="120" height="14" fill="#1d4ed8" />
        </>
      );
    case "CH":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <rect x="54" y="16" width="12" height="40" fill="#ffffff" />
          <rect x="40" y="30" width="40" height="12" fill="#ffffff" />
        </>
      );
    case "GR":
      return (
        <>
          {[0, 8, 16, 24, 32, 40, 48, 56, 64].map((y, i) => (
            <rect key={y} y={y} width="120" height="8" fill={i % 2 === 0 ? "#1d4ed8" : "#ffffff"} />
          ))}
          <rect width="40" height="40" fill="#1d4ed8" />
          <rect x="16" width="8" height="40" fill="#ffffff" />
          <rect y="16" width="40" height="8" fill="#ffffff" />
        </>
      );
    case "PT":
      return (
        <>
          <rect width="48" height="72" fill="#15803d" />
          <rect x="48" width="72" height="72" fill="#dc2626" />
        </>
      );
    case "NL":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#1d4ed8" />
        </>
      );
    case "RU":
      return (
        <>
          <rect width="120" height="24" fill="#ffffff" />
          <rect y="24" width="120" height="24" fill="#1d4ed8" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "BY":
      return (
        <>
          <rect x="18" width="102" height="48" fill="#dc2626" />
          <rect x="18" y="48" width="102" height="24" fill="#16a34a" />
          <rect width="18" height="72" fill="#ffffff" />
        </>
      );
    case "AT":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "CZ":
      return (
        <>
          <rect width="120" height="36" fill="#ffffff" />
          <rect y="36" width="120" height="36" fill="#dc2626" />
          <polygon points="0,0 56,36 0,72" fill="#1d4ed8" />
        </>
      );
    case "SK":
      return (
        <>
          <rect width="120" height="24" fill="#ffffff" />
          <rect y="24" width="120" height="24" fill="#1d4ed8" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "HU":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#15803d" />
        </>
      );
    case "RO":
      return (
        <>
          <rect width="40" height="72" fill="#1d4ed8" />
          <rect x="40" width="40" height="72" fill="#facc15" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
        </>
      );
    case "BG":
      return (
        <>
          <rect width="120" height="24" fill="#ffffff" />
          <rect y="24" width="120" height="24" fill="#15803d" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "HR":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#1d4ed8" />
        </>
      );
    case "RS":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#1d4ed8" />
          <rect y="48" width="120" height="24" fill="#ffffff" />
        </>
      );
    case "SI":
      return (
        <>
          <rect width="120" height="24" fill="#ffffff" />
          <rect y="24" width="120" height="24" fill="#1d4ed8" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "EE":
      return (
        <>
          <rect width="120" height="24" fill="#1d4ed8" />
          <rect y="24" width="120" height="24" fill="#0f172a" />
          <rect y="48" width="120" height="24" fill="#ffffff" />
        </>
      );
    case "LV":
      return (
        <>
          <rect width="120" height="28" fill="#881337" />
          <rect y="28" width="120" height="16" fill="#ffffff" />
          <rect y="44" width="120" height="28" fill="#881337" />
        </>
      );
    case "LT":
      return (
        <>
          <rect width="120" height="24" fill="#facc15" />
          <rect y="24" width="120" height="24" fill="#15803d" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "IS":
      return (
        <>
          <rect width="120" height="72" fill="#1d4ed8" />
          <rect x="32" width="16" height="72" fill="#ffffff" />
          <rect y="28" width="120" height="16" fill="#ffffff" />
          <rect x="35" width="10" height="72" fill="#dc2626" />
          <rect y="31" width="120" height="10" fill="#dc2626" />
        </>
      );
    case "LU":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#38bdf8" />
        </>
      );
    case "MT":
      return (
        <>
          <rect width="60" height="72" fill="#ffffff" />
          <rect x="60" width="60" height="72" fill="#dc2626" />
        </>
      );
    case "US": {
      const cols = [7, 16, 25, 34, 43, 48];
      const rows = [5, 11, 17, 23, 29, 34];
      return (
        <>
          <rect width="120" height="72" fill="#ffffff" />
          {[0, 5.5, 11, 16.5, 22, 27.5, 33, 38.5, 44, 49.5, 55, 60.5, 66].map((y, idx) =>
            idx % 2 === 0 ? (
              <rect key={y} y={y} width="120" height="5.5" fill="#dc2626" />
            ) : null
          )}
          <rect width="54" height="39" fill="#1e3a8a" />
          {rows.map((cy, rIdx) =>
            cols.map((cx, cIdx) => {
              if (cIdx === cols.length - 1 && rIdx % 2 === 1) return null;
              return <circle key={`${rIdx}-${cIdx}`} cx={cx} cy={cy} r="1.45" fill="#ffffff" />;
            })
          )}
        </>
      );
    }
    case "CA":
      return (
        <>
          <rect width="30" height="72" fill="#dc2626" />
          <rect x="30" width="60" height="72" fill="#ffffff" />
          <rect x="90" width="30" height="72" fill="#dc2626" />
          <polygon points="60,16 66,30 76,26 70,38 78,42 62,44 62,56 58,56 58,44 42,42 50,38 44,26 54,30" fill="#dc2626" />
        </>
      );
    case "BR":
      return (
        <>
          <rect width="120" height="72" fill="#16a34a" />
          <polygon points="60,10 104,36 60,62 16,36" fill="#facc15" />
          <circle cx="60" cy="36" r="14" fill="#1d4ed8" />
          <path d="M47 35 Q60 31 73 39" stroke="#ffffff" strokeWidth="2.5" fill="none" />
        </>
      );
    case "AR":
      return (
        <>
          <rect width="120" height="24" fill="#38bdf8" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#38bdf8" />
          <circle cx="60" cy="36" r="8.5" fill="#f59e0b" />
        </>
      );
    case "MX":
      return (
        <>
          <rect width="40" height="72" fill="#15803d" />
          <rect x="40" width="40" height="72" fill="#ffffff" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
        </>
      );
    case "CL":
      return (
        <>
          <rect width="42" height="36" fill="#1d4ed8" />
          <rect x="42" width="78" height="36" fill="#ffffff" />
          <rect y="36" width="120" height="36" fill="#dc2626" />
          <polygon points="21,8 24,16 32,16 26,21 28,29 21,24 14,29 16,21 10,16 18,16" fill="#ffffff" />
        </>
      );
    case "CO":
      return (
        <>
          <rect width="120" height="36" fill="#facc15" />
          <rect y="36" width="120" height="18" fill="#1d4ed8" />
          <rect y="54" width="120" height="18" fill="#dc2626" />
        </>
      );
    case "PE":
      return (
        <>
          <rect width="40" height="72" fill="#dc2626" />
          <rect x="40" width="40" height="72" fill="#ffffff" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
        </>
      );
    case "UY":
      return (
        <>
          {[0, 16, 32, 48, 64].map((y, i) => (
            <rect key={y} y={y} width="120" height="8" fill={i % 2 === 0 ? "#ffffff" : "#1d4ed8"} />
          ))}
          <rect width="40" height="40" fill="#ffffff" />
          <circle cx="20" cy="20" r="10" fill="#f59e0b" />
        </>
      );
    case "VE":
      return (
        <>
          <rect width="120" height="24" fill="#facc15" />
          <rect y="24" width="120" height="24" fill="#1d4ed8" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "EC":
      return (
        <>
          <rect width="120" height="36" fill="#facc15" />
          <rect y="36" width="120" height="18" fill="#1d4ed8" />
          <rect y="54" width="120" height="18" fill="#dc2626" />
        </>
      );
    case "BO":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#facc15" />
          <rect y="48" width="120" height="24" fill="#15803d" />
        </>
      );
    case "PY":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#1d4ed8" />
        </>
      );
    case "CU":
      return (
        <>
          {[0, 14.4, 28.8, 43.2, 57.6].map((y, i) => (
            <rect key={y} y={y} width="120" height="14.4" fill={i % 2 === 0 ? "#1d4ed8" : "#ffffff"} />
          ))}
          <polygon points="0,0 54,36 0,72" fill="#dc2626" />
          <polygon points="18,26 21,34 29,34 22.5,39 25,47 18,42 11,47 13.5,39 7,34 15,34" fill="#ffffff" />
        </>
      );
    case "PA":
      return (
        <>
          <rect width="60" height="36" fill="#ffffff" />
          <rect x="60" width="60" height="36" fill="#dc2626" />
          <rect y="36" width="60" height="36" fill="#1d4ed8" />
          <rect x="60" y="36" width="60" height="36" fill="#ffffff" />
        </>
      );
    case "CR":
      return (
        <>
          <rect width="120" height="12" fill="#1d4ed8" />
          <rect y="12" width="120" height="12" fill="#ffffff" />
          <rect y="24" width="120" height="24" fill="#dc2626" />
          <rect y="48" width="120" height="12" fill="#ffffff" />
          <rect y="60" width="120" height="12" fill="#1d4ed8" />
        </>
      );
    case "EG":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#ffffff" />
          <rect y="48" width="120" height="24" fill="#0f172a" />
        </>
      );
    case "ZA":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="48" width="120" height="24" fill="#1d4ed8" />
          <rect y="24" width="120" height="24" fill="#15803d" />
          <polygon points="0,0 52,36 0,72" fill="#0f172a" />
          <polyline points="0,8 42,36 0,64" fill="none" stroke="#facc15" strokeWidth="6" />
        </>
      );
    case "NG":
      return (
        <>
          <rect width="40" height="72" fill="#15803d" />
          <rect x="40" width="40" height="72" fill="#ffffff" />
          <rect x="80" width="40" height="72" fill="#15803d" />
        </>
      );
    case "MA":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <polygon points="60,18 72,50 44,30 76,30 48,50" fill="none" stroke="#15803d" strokeWidth="3" />
        </>
      );
    case "KE":
      return (
        <>
          <rect width="120" height="20" fill="#0f172a" />
          <rect y="20" width="120" height="5" fill="#ffffff" />
          <rect y="25" width="120" height="22" fill="#dc2626" />
          <rect y="47" width="120" height="5" fill="#ffffff" />
          <rect y="52" width="120" height="20" fill="#15803d" />
        </>
      );
    case "ET":
      return (
        <>
          <rect width="120" height="24" fill="#16a34a" />
          <rect y="24" width="120" height="24" fill="#facc15" />
          <rect y="48" width="120" height="24" fill="#dc2626" />
        </>
      );
    case "GH":
      return (
        <>
          <rect width="120" height="24" fill="#dc2626" />
          <rect y="24" width="120" height="24" fill="#facc15" />
          <rect y="48" width="120" height="24" fill="#15803d" />
          <polygon points="60,24 63,33 72,33 65,38 67,47 60,42 53,47 55,38 48,33 57,33" fill="#0f172a" />
        </>
      );
    case "TN":
      return (
        <>
          <rect width="120" height="72" fill="#dc2626" />
          <circle cx="60" cy="36" r="18" fill="#ffffff" />
          <circle cx="58" cy="36" r="11" fill="#dc2626" />
          <circle cx="61" cy="36" r="9" fill="#ffffff" />
        </>
      );
    case "DZ":
      return (
        <>
          <rect width="60" height="72" fill="#15803d" />
          <rect x="60" width="60" height="72" fill="#ffffff" />
          <circle cx="60" cy="36" r="14" fill="#dc2626" />
          <circle cx="63" cy="36" r="11" fill="#ffffff" />
          <polygon points="68,36 62,38 64,32 64,40 62,34" fill="#dc2626" />
        </>
      );
    case "SN":
      return (
        <>
          <rect width="40" height="72" fill="#15803d" />
          <rect x="40" width="40" height="72" fill="#facc15" />
          <rect x="80" width="40" height="72" fill="#dc2626" />
          <polygon points="60,26 62.5,33 70,33 64,37.5 66,45 60,40.5 54,45 56,37.5 50,33 57.5,33" fill="#15803d" />
        </>
      );
    case "TZ":
      return (
        <>
          <polygon points="0,0 120,0 0,72" fill="#16a34a" />
          <polygon points="120,0 120,72 0,72" fill="#0284c7" />
          <line x1="0" y1="72" x2="120" y2="0" stroke="#facc15" strokeWidth="14" />
          <line x1="0" y1="72" x2="120" y2="0" stroke="#0f172a" strokeWidth="8" />
        </>
      );
    case "CM":
      return (
        <>
          <rect width="40" height="72" fill="#15803d" />
          <rect x="40" width="40" height="72" fill="#dc2626" />
          <rect x="80" width="40" height="72" fill="#facc15" />
          <polygon points="60,25 62.5,32 70,32 64,36.5 66,44 60,39.5 54,44 56,36.5 50,32 57.5,32" fill="#facc15" />
        </>
      );
    case "AU":
      return (
        <>
          <rect width="120" height="72" fill="#1e3a8a" />
          <rect width="54" height="34" fill="#1e3a8a" />
          <line x1="0" y1="0" x2="54" y2="34" stroke="#ffffff" strokeWidth="5" />
          <line x1="54" y1="0" x2="0" y2="34" stroke="#ffffff" strokeWidth="5" />
          <rect x="23" width="8" height="34" fill="#ffffff" />
          <rect y="13" width="54" height="8" fill="#ffffff" />
          <circle cx="86" cy="20" r="4" fill="#ffffff" />
          <circle cx="96" cy="36" r="4" fill="#ffffff" />
          <circle cx="84" cy="52" r="4" fill="#ffffff" />
        </>
      );
    case "NZ":
      return (
        <>
          <rect width="120" height="72" fill="#172554" />
          <line x1="0" y1="0" x2="54" y2="34" stroke="#ffffff" strokeWidth="5" />
          <line x1="54" y1="0" x2="0" y2="34" stroke="#ffffff" strokeWidth="5" />
          <rect x="23" width="8" height="34" fill="#ffffff" />
          <rect y="13" width="54" height="8" fill="#ffffff" />
          <circle cx="88" cy="18" r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx="98" cy="34" r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx="86" cy="50" r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
        </>
      );
    default:
      return <rect width="120" height="72" fill="#ffffff" />;
  }
}

function CountryFlagSvg({ code }: { code: string }) {
  return (
    <div className="w-36 sm:w-44 aspect-[5/3] mx-auto rounded-lg border border-slate-300 bg-white overflow-hidden shrink-0">
      <svg viewBox="0 0 120 72" className="w-full h-full block">
        {renderFlagBody(code)}
      </svg>
    </div>
  );
}

export default function FlagFindGamePage() {
  const router = useRouter();
  const audioCtxRef = useRef<AudioContext | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const [setupOpen, setSetupOpen] = useState(true);
  const [selectedCount, setSelectedCount] = useState<number>(15);
  const [region, setRegion] = useState<RegionGroup>("all");
  const [playMode, setPlayMode] = useState<PlayMode>("two_teams");
  const [questions, setQuestions] = useState<FlagQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [team1Score, setTeam1Score] = useState(0);
  const [team2Score, setTeam2Score] = useState(0);
  const [team1Progress, setTeam1Progress] = useState(0);
  const [team2Progress, setTeam2Progress] = useState(0);
  const [team1Locked, setTeam1Locked] = useState(false);
  const [team2Locked, setTeam2Locked] = useState(false);
  const [revealCorrect, setRevealCorrect] = useState(false);
  const [banner, setBanner] = useState(
    "Туура желекти бассаңыз — упай кошулуп, алдыга жыласыз!"
  );
  const [winner, setWinner] = useState<"team1" | "team2" | "solo" | null>(null);
  const [soundOn, setSoundOn] = useState(true);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const playSound = useCallback(
    (kind: "ok" | "bad" | "win") => {
      if (!soundOn || typeof window === "undefined") return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "closed") return;
        if (ctx.state === "suspended") void ctx.resume();

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === "bad" ? "sawtooth" : "triangle";

        if (kind === "ok") {
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
        } else if (kind === "bad") {
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(130, now + 0.18);
        } else {
          osc.frequency.setValueAtTime(587.33, now);
          osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.35);
        }

        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      } catch {
        // ignore audio error
      }
    },
    [soundOn]
  );

  const startGame = useCallback(
    (count: number, nextRegion: RegionGroup, nextMode: PlayMode, withSound = true) => {
      clearAdvanceTimer();
      setSelectedCount(count);
      setRegion(nextRegion);
      setPlayMode(nextMode);
      setQuestions(buildFlagQuestions(count, nextRegion));
      setQIndex(0);
      setTeam1Score(0);
      setTeam2Score(0);
      setTeam1Progress(0);
      setTeam2Progress(0);
      setTeam1Locked(false);
      setTeam2Locked(false);
      setRevealCorrect(false);
      setWinner(null);
      setSetupOpen(false);
      setBanner(`Жаңы оюн башталды (${count} суроо)! 4 желектен туурасын табыңыз.`);
      if (withSound) {
        playSound("ok");
      }
    },
    [clearAdvanceTimer, playSound]
  );

  const resetSeenHistory = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(SEEN_FLAGS_KEY);
      } catch {
        // ignore storage error
      }
    }
    setBanner("Суроолордун кайталанбоо тарыхы тазаланды!");
  }, []);

  useEffect(() => {
    setQuestions(buildFlagQuestions(15, "all"));
    return () => {
      clearAdvanceTimer();
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      if (ctx && ctx.state !== "closed") {
        void ctx.close().catch(() => {
          // ignore already closed context
        });
      }
    };
  }, [clearAdvanceTimer]);

  const currentQ = useMemo(
    () =>
      questions.length > 0
        ? questions[qIndex % questions.length]
        : {
            id: "loading",
            countryCode: "KG",
            promptTitle: "Суроолор жүктөлүүдө...",
            promptSub: "Сураныч, күтө туруңуз",
            options: [COUNTRIES[0], COUNTRIES[1], COUNTRIES[2], COUNTRIES[3]] as [
              CountryItem,
              CountryItem,
              CountryItem,
              CountryItem,
            ],
            correctCode: "KG",
          },
    [questions, qIndex]
  );

  const stepPercent = useMemo(
    () => Math.max(5, Math.round(FINISH_DISTANCE / Math.max(1, selectedCount))),
    [selectedCount]
  );

  const moveToNextQuestion = useCallback(
    (nextIdx: number) => {
      setTeam1Locked(false);
      setTeam2Locked(false);
      setRevealCorrect(false);
      if (nextIdx >= selectedCount) {
        setWinner(playMode === "solo_mobile" ? "solo" : team1Score > team2Score ? "team1" : "team2");
        return;
      }
      setQIndex(nextIdx);
    },
    [playMode, selectedCount, team1Score, team2Score]
  );

  const scheduleBothWrongAdvance = useCallback(
    (targetName: string) => {
      setRevealCorrect(true);
      setBanner(`❌ Экөө тең туура эмес басты! Туура жооп: ${targetName}`);
      clearAdvanceTimer();
      if (typeof window !== "undefined") {
        advanceTimerRef.current = window.setTimeout(() => {
          moveToNextQuestion(qIndex + 1);
        }, 1500);
      }
    },
    [clearAdvanceTimer, moveToNextQuestion, qIndex]
  );

  const handlePick = (team: "team1" | "team2" | "solo", chosenCode: string) => {
    if (winner || setupOpen || questions.length === 0 || revealCorrect) return;
    const isRight = chosenCode === currentQ.correctCode;
    const targetName =
      COUNTRIES.find((c) => c.code === currentQ.correctCode)?.name ?? "";

    if (team === "solo") {
      if (isRight) {
        const nextIndex = qIndex + 1;
        const nextP = Math.min(
          FINISH_DISTANCE,
          Math.round((nextIndex / Math.max(1, selectedCount)) * FINISH_DISTANCE)
        );
        setTeam1Score((s) => s + 100);
        setTeam1Progress(nextP);
        if (nextIndex >= selectedCount) {
          playSound("win");
          setBanner(`🏆 Бардык ${selectedCount} суроо бүттү! Сонун жыйынтык!`);
          setWinner("solo");
          return;
        }
        playSound("ok");
        setBanner(`✅ Туура! (${targetName})`);
        setQIndex(nextIndex);
      } else {
        playSound("bad");
        setBanner(`❌ Туура эмес — дагы бир желекти тандаңыз!`);
      }
      return;
    }

    if (team === "team1") {
      if (team1Locked) return;
      if (isRight) {
        const nextP = Math.min(FINISH_DISTANCE, team1Progress + stepPercent);
        setTeam1Progress(nextP);
        setTeam1Score((s) => s + 100);
        playSound(nextP >= FINISH_DISTANCE ? "win" : "ok");
        setBanner(`✅ 1-команда туура тапты (${targetName})!`);
        if (nextP >= FINISH_DISTANCE) {
          setWinner("team1");
          return;
        }
        moveToNextQuestion(qIndex + 1);
      } else {
        playSound("bad");
        setTeam1Locked(true);
        if (team2Locked) {
          scheduleBothWrongAdvance(targetName);
        } else {
          setBanner(`❌ 1-команда жаңылды (эми басылбайт) — 2-командага мүмкүнчүлүк!`);
        }
      }
      return;
    }

    if (team2Locked) return;
    if (isRight) {
      const nextP = Math.min(FINISH_DISTANCE, team2Progress + stepPercent);
      setTeam2Progress(nextP);
      setTeam2Score((s) => s + 100);
      playSound(nextP >= FINISH_DISTANCE ? "win" : "ok");
      setBanner(`✅ 2-команда туура тапты (${targetName})!`);
      if (nextP >= FINISH_DISTANCE) {
        setWinner("team2");
        return;
      }
      moveToNextQuestion(qIndex + 1);
    } else {
      playSound("bad");
      setTeam2Locked(true);
      if (team1Locked) {
        scheduleBothWrongAdvance(targetName);
      } else {
        setBanner(`❌ 2-команда жаңылды (эми басылбайт) — 1-командага мүмкүнчүлүк!`);
      }
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-sky-200 via-blue-50 to-amber-100 text-slate-950 p-2 sm:p-4 flex flex-col gap-2.5 sm:gap-3">
      <header className="w-full max-w-[1680px] mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="px-3 py-2 rounded-2xl bg-white hover:bg-amber-50 border-2 border-indigo-300 text-xs sm:text-sm font-bold text-indigo-950 cursor-pointer"
          >
            ← Артка
          </button>
          <Link
            href="/"
            className="px-3 py-2 rounded-2xl bg-white hover:bg-slate-50 border border-indigo-200 text-xs sm:text-sm font-semibold text-slate-900"
          >
            🏠 Башкы бет
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() =>
              startGame(
                selectedCount,
                region,
                playMode === "two_teams" ? "solo_mobile" : "two_teams",
                false
              )
            }
            className="px-3 py-2 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-xs sm:text-sm font-extrabold text-indigo-950 cursor-pointer"
          >
            {playMode === "two_teams" ? "📱 Телефон режими" : "🖥️ Панель (2 команда)"}
          </button>
          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="px-3 py-2 rounded-2xl bg-white hover:bg-indigo-50 border border-indigo-300 text-xs sm:text-sm font-extrabold text-indigo-950 cursor-pointer"
          >
            ⚙️ ({selectedCount} суроо • {COUNTRIES.length} өлкө)
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="px-3 py-2 rounded-2xl bg-white border border-slate-300 text-xs sm:text-sm font-bold cursor-pointer"
          >
            {soundOn ? "🔊 Үн" : "🔇 Өчүк"}
          </button>
          <button
            type="button"
            onClick={() => startGame(selectedCount, region, playMode, true)}
            className="px-3 py-2 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            🔄 Жаңы суроо
          </button>
        </div>
      </header>

      <main className="w-full max-w-[1680px] mx-auto flex-1 flex flex-col gap-2.5 sm:gap-3">
        <div className="bg-white/95 border-2 border-indigo-200 rounded-3xl p-3 sm:p-4 shadow-md space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold">
            <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-950">
              {playMode === "solo_mobile"
                ? `⭐ Упай: ${team1Score} (${team1Progress}%)`
                : `🚩 1-команда: ${team1Score} упай (${team1Progress}%)`}
            </span>
            <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-950 text-center">
              {banner}
            </span>
            {playMode === "two_teams" && (
              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-950">
                🏁 2-команда: {team2Score} упай (${team2Progress}%)
              </span>
            )}
          </div>

          {playMode === "two_teams" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span>1-команда</span>
                  <span>{team1Progress}% / 100%</span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-rose-600 transition-all duration-300"
                    style={{ width: `${team1Progress}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span>2-команда</span>
                  <span>{team2Progress}% / 100%</span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${team2Progress}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${team1Progress}%` }}
              />
            </div>
          )}
        </div>

        <div className="bg-white/95 border-2 border-indigo-200 rounded-3xl p-3.5 sm:p-6 shadow-xl space-y-4 sm:space-y-5">
          <div className="text-center space-y-1">
            <span className="inline-block px-3.5 py-1 rounded-full bg-amber-200 text-amber-950 text-xs font-extrabold">
              География • Туусун тап • Суроо #{Math.min(qIndex + 1, selectedCount)} /{" "}
              {selectedCount}
            </span>
            <h1 className="text-lg sm:text-2xl lg:text-3xl font-extrabold text-slate-950">
              {currentQ.promptTitle}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-700">
              {currentQ.promptSub}
            </p>
          </div>

          {playMode === "solo_mobile" ? (
            <div className="max-w-2xl mx-auto w-full bg-emerald-50/70 border-2 border-emerald-200 rounded-2xl p-3 sm:p-4 space-y-3">
              <div className="text-xs sm:text-sm font-extrabold text-emerald-950 text-center">
                📱 4 желектен туурасын басыңыз
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                {currentQ.options.map((item, idx) => (
                  <button
                    key={`solo-${item.code}-${idx}`}
                    type="button"
                    disabled={Boolean(winner) || questions.length === 0}
                    onClick={() => handlePick("solo", item.code)}
                    className="p-2.5 sm:p-3 rounded-2xl bg-white hover:bg-emerald-100/70 border-2 border-slate-200 hover:border-emerald-500 flex flex-col items-center gap-2 cursor-pointer transition active:scale-95 disabled:opacity-50"
                  >
                    <div className="w-full flex items-center justify-between text-xs font-extrabold text-slate-800 px-1">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-900">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span>#{idx + 1}</span>
                    </div>
                    <div className="w-full flex items-center justify-center py-0.5">
                      <CountryFlagSvg code={item.code} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div
                className={`border-2 rounded-2xl p-3 sm:p-4 space-y-3 ${
                  team1Locked
                    ? "bg-slate-100/80 border-slate-300 opacity-75"
                    : "bg-rose-50/70 border-rose-200"
                }`}
              >
                <div className="text-sm font-extrabold text-rose-950 text-center">
                  {team1Locked
                    ? "🔒 1-команда — бул суроодо ката басты"
                    : "🚩 1-команда — 4 желектен тандаңыз"}
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {currentQ.options.map((item, idx) => {
                    const isCorrectOption = revealCorrect && item.code === currentQ.correctCode;
                    return (
                      <button
                        key={`t1-${item.code}-${idx}`}
                        type="button"
                        disabled={
                          Boolean(winner) ||
                          questions.length === 0 ||
                          team1Locked ||
                          revealCorrect
                        }
                        onClick={() => handlePick("team1", item.code)}
                        className={`p-2.5 rounded-2xl bg-white border-2 flex flex-col items-center gap-2 transition ${
                          isCorrectOption
                            ? "border-emerald-500 ring-4 ring-emerald-200"
                            : "hover:bg-rose-100/60 border-slate-200 hover:border-rose-400 active:scale-95"
                        } cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <div className="w-full flex items-center justify-between text-xs font-extrabold text-slate-800 px-1">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-900">
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span>{isCorrectOption ? "✅ Туура" : `Желек #${idx + 1}`}</span>
                        </div>
                        <div className="w-full flex items-center justify-center py-0.5">
                          <CountryFlagSvg code={item.code} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className={`border-2 rounded-2xl p-3 sm:p-4 space-y-3 ${
                  team2Locked
                    ? "bg-slate-100/80 border-slate-300 opacity-75"
                    : "bg-blue-50/70 border-blue-200"
                }`}
              >
                <div className="text-sm font-extrabold text-blue-950 text-center">
                  {team2Locked
                    ? "🔒 2-команда — бул суроодо ката басты"
                    : "🏁 2-команда — 4 желектен тандаңыз"}
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {currentQ.options.map((item, idx) => {
                    const isCorrectOption = revealCorrect && item.code === currentQ.correctCode;
                    return (
                      <button
                        key={`t2-${item.code}-${idx}`}
                        type="button"
                        disabled={
                          Boolean(winner) ||
                          questions.length === 0 ||
                          team2Locked ||
                          revealCorrect
                        }
                        onClick={() => handlePick("team2", item.code)}
                        className={`p-2.5 rounded-2xl bg-white border-2 flex flex-col items-center gap-2 transition ${
                          isCorrectOption
                            ? "border-emerald-500 ring-4 ring-emerald-200"
                            : "hover:bg-blue-100/60 border-slate-200 hover:border-blue-400 active:scale-95"
                        } cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <div className="w-full flex items-center justify-between text-xs font-extrabold text-slate-800 px-1">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-900">
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span>{isCorrectOption ? "✅ Туура" : `Желек #${idx + 1}`}</span>
                        </div>
                        <div className="w-full flex items-center justify-center py-0.5">
                          <CountryFlagSvg code={item.code} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {setupOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-indigo-400 rounded-3xl p-5 sm:p-6 max-w-lg w-full space-y-4 sm:space-y-5 shadow-2xl">
            <div className="text-center space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold text-indigo-950">
                🏳️ «Туусун тап» — Жөндөө ({COUNTRIES.length} мамлекет)
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 font-semibold">
                Режимди, суроолордун санын жана аймакты тандаңыз.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-900">1. Оюн режими:</div>
              <div className="grid grid-cols-2 gap-2 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setPlayMode("two_teams")}
                  className={`py-2.5 px-3 rounded-xl border text-left cursor-pointer ${
                    playMode === "two_teams"
                      ? "bg-indigo-600 text-white border-indigo-700"
                      : "bg-slate-50 text-slate-900 border-slate-300"
                  }`}
                >
                  🖥️ Панель (2 команда)
                </button>
                <button
                  type="button"
                  onClick={() => setPlayMode("solo_mobile")}
                  className={`py-2.5 px-3 rounded-xl border text-left cursor-pointer ${
                    playMode === "solo_mobile"
                      ? "bg-indigo-600 text-white border-indigo-700"
                      : "bg-slate-50 text-slate-900 border-slate-300"
                  }`}
                >
                  📱 Телефон / Жеке
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-900">2. Суроолордун саны:</div>
              <div className="grid grid-cols-4 gap-2">
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setSelectedCount(cnt)}
                    className={`py-2.5 rounded-xl border text-sm font-extrabold cursor-pointer ${
                      selectedCount === cnt
                        ? "bg-indigo-600 text-white border-indigo-700"
                        : "bg-slate-50 text-slate-900 border-slate-300"
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-900">3. Аймак / бөлүм:</div>
              <div className="grid grid-cols-2 gap-2 text-xs font-extrabold">
                {[
                  { id: "all" as RegionGroup, label: "🌍 Бүткүл дүйнө (100)" },
                  { id: "asia_turkic" as RegionGroup, label: "🇰🇬 Азия жана Түрк (36)" },
                  { id: "europe" as RegionGroup, label: "🇪🇺 Европа (34)" },
                  { id: "world_rest" as RegionGroup, label: "🌎 Америка, Африка, Океания (30)" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRegion(item.id)}
                    className={`py-2.5 px-3 rounded-xl border text-left cursor-pointer ${
                      region === item.id
                        ? "bg-emerald-600 text-white border-emerald-700"
                        : "bg-slate-50 text-slate-900 border-slate-300"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={resetSeenHistory}
                className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-extrabold cursor-pointer"
              >
                🧹 Тарыхты тазалоо
              </button>
              <button
                type="button"
                onClick={() => startGame(selectedCount, region, playMode, true)}
                className="flex-1 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-extrabold shadow-md cursor-pointer"
              >
                🚀 Оюнду баштоо ({selectedCount} суроо)
              </button>
            </div>
          </div>
        </div>
      )}

      {winner && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-amber-400 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-2xl">
            <div className="text-5xl">🏆</div>
            <h2 className="text-2xl font-extrabold text-indigo-950">
              {winner === "solo"
                ? "Оюн сонун аяктады!"
                : winner === "team1"
                  ? "1-команда жеңди!"
                  : "2-команда жеңди!"}
            </h2>
            <p className="text-sm font-bold text-slate-700">
              {winner === "solo"
                ? `Жыйынтык: ${team1Score} упай (${team1Progress}%)`
                : `1-команда: ${team1Score} упай (${team1Progress}%) • 2-команда: ${team2Score} упай (${team2Progress}%)`}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => startGame(selectedCount, region, playMode, true)}
                className="px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-extrabold cursor-pointer"
              >
                🔄 Жаңы суроолор менен ойноо
              </button>
              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className="px-5 py-2.5 rounded-2xl bg-indigo-100 hover:bg-indigo-200 text-indigo-950 text-sm font-bold cursor-pointer"
              >
                ⚙️ Жөндөө
              </button>
              <button
                type="button"
                onClick={() => router.push("/")}
                className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold cursor-pointer"
              >
                🏠 Башкы бет
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}