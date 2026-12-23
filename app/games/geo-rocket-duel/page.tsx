"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/app/language-context";

const RocketDuel3DStage = dynamic(
  () => import("@/app/components/games/RocketDuel3DStage"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-52 sm:h-64 md:h-72 rounded-2xl border border-blue-900/60 bg-[#080e24] flex items-center justify-center text-xs font-bold text-slate-400">
        3D сахна жүктөлүүдө...
      </div>
    ),
  }
);

type Category =
  | "capital"
  | "currency"
  | "export"
  | "industry"
  | "continent"
  | "hemisphere"
  | "region"
  | "code";

type TeamColorKey = "sky" | "rose" | "emerald" | "amber" | "purple" | "cyan";

type TeamTheme = {
  key: TeamColorKey;
  labelKy: string;
  labelRu: string;
  hex: string;
  dot: string;
  swatch: string;
  text: string;
  border: string;
  borderSoft: string;
  trackBg: string;
  panelBg: string;
  btnHover: string;
  btnBorder: string;
  inputFocus: string;
  glow: string;
};

const TEAM_THEMES: Record<TeamColorKey, TeamTheme> = {
  sky: {
    key: "sky",
    labelKy: "Көк",
    labelRu: "Синий",
    hex: "#38bdf8",
    dot: "bg-sky-400",
    swatch: "bg-sky-500",
    text: "text-sky-400",
    border: "border-sky-500/40",
    borderSoft: "border-sky-700/70",
    trackBg: "bg-sky-500/25",
    panelBg: "bg-sky-950/30",
    btnHover: "hover:bg-sky-900/80",
    btnBorder: "border-sky-700/50",
    inputFocus: "focus:border-sky-400",
    glow: "drop-shadow-[0_0_16px_rgba(56,189,248,0.95)]",
  },
  rose: {
    key: "rose",
    labelKy: "Кызыл",
    labelRu: "Красный",
    hex: "#fb7185",
    dot: "bg-rose-400",
    swatch: "bg-rose-500",
    text: "text-rose-400",
    border: "border-rose-500/40",
    borderSoft: "border-rose-700/70",
    trackBg: "bg-rose-500/25",
    panelBg: "bg-rose-950/30",
    btnHover: "hover:bg-rose-900/80",
    btnBorder: "border-rose-700/50",
    inputFocus: "focus:border-rose-400",
    glow: "drop-shadow-[0_0_16px_rgba(244,63,94,0.95)]",
  },
  emerald: {
    key: "emerald",
    labelKy: "Жашыл",
    labelRu: "Зелёный",
    hex: "#34d399",
    dot: "bg-emerald-400",
    swatch: "bg-emerald-500",
    text: "text-emerald-400",
    border: "border-emerald-500/40",
    borderSoft: "border-emerald-700/70",
    trackBg: "bg-emerald-500/25",
    panelBg: "bg-emerald-950/30",
    btnHover: "hover:bg-emerald-900/80",
    btnBorder: "border-emerald-700/50",
    inputFocus: "focus:border-emerald-400",
    glow: "drop-shadow-[0_0_16px_rgba(52,211,153,0.95)]",
  },
  amber: {
    key: "amber",
    labelKy: "Сары",
    labelRu: "Жёлтый",
    hex: "#fbbf24",
    dot: "bg-amber-400",
    swatch: "bg-amber-400",
    text: "text-amber-300",
    border: "border-amber-500/40",
    borderSoft: "border-amber-700/70",
    trackBg: "bg-amber-500/25",
    panelBg: "bg-amber-950/25",
    btnHover: "hover:bg-amber-900/70",
    btnBorder: "border-amber-700/50",
    inputFocus: "focus:border-amber-400",
    glow: "drop-shadow-[0_0_16px_rgba(251,191,36,0.95)]",
  },
  purple: {
    key: "purple",
    labelKy: "Сыя",
    labelRu: "Фиолетовый",
    hex: "#c084fc",
    dot: "bg-purple-400",
    swatch: "bg-purple-500",
    text: "text-purple-300",
    border: "border-purple-500/40",
    borderSoft: "border-purple-700/70",
    trackBg: "bg-purple-500/25",
    panelBg: "bg-purple-950/30",
    btnHover: "hover:bg-purple-900/80",
    btnBorder: "border-purple-700/50",
    inputFocus: "focus:border-purple-400",
    glow: "drop-shadow-[0_0_16px_rgba(192,132,252,0.95)]",
  },
  cyan: {
    key: "cyan",
    labelKy: "Бирюза",
    labelRu: "Бирюзовый",
    hex: "#22d3ee",
    dot: "bg-cyan-400",
    swatch: "bg-cyan-400",
    text: "text-cyan-300",
    border: "border-cyan-500/40",
    borderSoft: "border-cyan-700/70",
    trackBg: "bg-cyan-500/25",
    panelBg: "bg-cyan-950/30",
    btnHover: "hover:bg-cyan-900/80",
    btnBorder: "border-cyan-700/50",
    inputFocus: "focus:border-cyan-400",
    glow: "drop-shadow-[0_0_16px_rgba(34,211,238,0.95)]",
  },
};

const COLOR_KEYS: TeamColorKey[] = ["sky", "rose", "emerald", "amber", "purple", "cyan"];

type GeoQuestion = {
  id: string;
  category: Category;
  promptKy: string;
  promptRu: string;
  optionsKy: [string, string, string, string];
  optionsRu: [string, string, string, string];
  correctIndex: number;
};

type CountrySeed = {
  code: string;
  ky: string;
  ru: string;
  capitalKy: string;
  capitalRu: string;
  currencyKy: string;
  currencyRu: string;
  exportKy: string;
  exportRu: string;
  industryKy: string;
  industryRu: string;
  continentKy: string;
  continentRu: string;
  hemisphereKy: string;
  hemisphereRu: string;
  regionKy: string;
  regionRu: string;
};

const COUNTRY_SEEDS: CountrySeed[] = [
  { code: "kg", ky: "Кыргызстан", ru: "Кыргызстан", capitalKy: "Бишкек", capitalRu: "Бишкек", currencyKy: "Сом", currencyRu: "Сом", exportKy: "Алтын жана пахта", exportRu: "Золото и хлопок", industryKy: "Тоо-кен жана энергетика", industryRu: "Горнодобывающая и энергетика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Борбор Азия", regionRu: "Центральная Азия" },
  { code: "kz", ky: "Казакстан", ru: "Казахстан", capitalKy: "Астана", capitalRu: "Астана", currencyKy: "Теңге", currencyRu: "Тенге", exportKy: "Мунай жана уран", exportRu: "Нефть и уран", industryKy: "Нефть-газ жана металлургия", industryRu: "Нефтегаз и металлургия", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Борбор Азия", regionRu: "Центральная Азия" },
  { code: "uz", ky: "Өзбекстан", ru: "Узбекистан", capitalKy: "Ташкент", capitalRu: "Ташкент", currencyKy: "Сум", currencyRu: "Сум", exportKy: "Алтын жана газ", exportRu: "Золото и газ", industryKy: "Текстиль жана химия", industryRu: "Текстиль и химия", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Борбор Азия", regionRu: "Центральная Азия" },
  { code: "tj", ky: "Тажикстан", ru: "Таджикистан", capitalKy: "Душанбе", capitalRu: "Душанбе", currencyKy: "Сомони", currencyRu: "Сомони", exportKy: "Алюминий жана пахта", exportRu: "Алюминий и хлопок", industryKy: "Гидроэнергетика", industryRu: "Гидроэнергетика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Борбор Азия", regionRu: "Центральная Азия" },
  { code: "tm", ky: "Түркмөнстан", ru: "Туркменистан", capitalKy: "Ашхабад", capitalRu: "Ашхабад", currencyKy: "Манат", currencyRu: "Манат", exportKy: "Жаратылыш газы", exportRu: "Природный газ", industryKy: "Газ химиясы", industryRu: "Газохимия", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Борбор Азия", regionRu: "Центральная Азия" },
  { code: "jp", ky: "Япония", ru: "Япония", capitalKy: "Токио", capitalRu: "Токио", currencyKy: "Иена", currencyRu: "Иена", exportKy: "Автомобиль жана электроника", exportRu: "Автомобили и электроника", industryKy: "Робототехника", industryRu: "Робототехника", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Чыгыш Азия", regionRu: "Восточная Азия" },
  { code: "sa", ky: "Сауд Арабиясы", ru: "Саудовская Аравия", capitalKy: "Эр-Рияд", capitalRu: "Эр-Рияд", currencyKy: "Риал", currencyRu: "Риал", exportKy: "Чийки мунай", exportRu: "Сырая нефть", industryKy: "Нефть кайра иштетүү", industryRu: "Нефтепереработка", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Жакынкы Чыгыш", regionRu: "Ближний Восток" },
  { code: "de", ky: "Германия", ru: "Германия", capitalKy: "Берлин", capitalRu: "Берлин", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Машина жана автоунаа", exportRu: "Машины и авто", industryKy: "Автомобиль куруу", industryRu: "Автомобилестроение", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Батыш Европа", regionRu: "Западная Европа" },
  { code: "br", ky: "Бразилия", ru: "Бразилия", capitalKy: "Бразилиа", capitalRu: "Бразилиа", currencyKy: "Реал", currencyRu: "Реал", exportKy: "Соя, кофе жана темир", exportRu: "Соя, кофе и руда", industryKy: "Агроөнөр жай", industryRu: "Агропромышленность", continentKy: "Түштүк Америка", continentRu: "Южная Америка", hemisphereKy: "Түштүк жарым шар", hemisphereRu: "Южное полушарие", regionKy: "Латын Америкасы", regionRu: "Латинская Америка" },
  { code: "kr", ky: "Түштүк Корея", ru: "Южная Корея", capitalKy: "Сеул", capitalRu: "Сеул", currencyKy: "Вон", currencyRu: "Вона", exportKy: "Микросхема жана кеме", exportRu: "Чипы и суда", industryKy: "Электроника жана кеме куруу", industryRu: "Электроника и судостроение", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Чыгыш Азия", regionRu: "Восточная Азия" },
  { code: "tr", ky: "Түркия", ru: "Турция", capitalKy: "Анкара", capitalRu: "Анкара", currencyKy: "Лира", currencyRu: "Лира", exportKy: "Текстиль жана жабдуу", exportRu: "Текстиль и техника", industryKy: "Жеңил өнөр жай", industryRu: "Лёгкая промышленность", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Анатолия / Жакынкы Чыгыш", regionRu: "Анатолия / Ближний Восток" },
  { code: "no", ky: "Норвегия", ru: "Норвегия", capitalKy: "Осло", capitalRu: "Осло", currencyKy: "Крона", currencyRu: "Крона", exportKy: "Мунай, газ жана балык", exportRu: "Нефть, газ и рыба", industryKy: "Деңиз жана энергетика", industryRu: "Морская и энергетика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түндүк Европа", regionRu: "Северная Европа" },
  { code: "cn", ky: "Кытай", ru: "Китай", capitalKy: "Пекин", capitalRu: "Пекин", currencyKy: "Юань", currencyRu: "Юань", exportKy: "Өнөр жай товарлары", exportRu: "Промышленные товары", industryKy: "Көп тармактуу заводдор", industryRu: "Многоотраслевое производство", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Чыгыш Азия", regionRu: "Восточная Азия" },
  { code: "us", ky: "АКШ", ru: "США", capitalKy: "Вашингтон", capitalRu: "Вашингтон", currencyKy: "Доллар", currencyRu: "Доллар", exportKy: "Авиация жана программа", exportRu: "Авиация и ПО", industryKy: "Жогорку технология", industryRu: "Высокие технологии", continentKy: "Түндүк Америка", continentRu: "Северная Америка", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түндүк Америка", regionRu: "Северная Америка" },
  { code: "fr", ky: "Франция", ru: "Франция", capitalKy: "Париж", capitalRu: "Париж", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Аэрокосмос жана азык", exportRu: "Аэрокосмос и продукты", industryKy: "Авиация жана мода", industryRu: "Авиация и мода", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Батыш Европа", regionRu: "Западная Европа" },
  { code: "gb", ky: "Улуу Британия", ru: "Великобритания", capitalKy: "Лондон", capitalRu: "Лондон", currencyKy: "Фунт стерлинг", currencyRu: "Фунт стерлингов", exportKy: "Каржы жана фармацевтика", exportRu: "Финансы и фарм", industryKy: "Фармацевтика", industryRu: "Фармацевтика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Британ аралдары", regionRu: "Британские острова" },
  { code: "in", ky: "Индия", ru: "Индия", capitalKy: "Нью-Дели", capitalRu: "Нью-Дели", currencyKy: "Рупия", currencyRu: "Рупия", exportKy: "IT кызмат жана дары", exportRu: "IT-услуги и лекарства", industryKy: "Программалык камсыздоо", industryRu: "Программное обеспечение", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түштүк Азия", regionRu: "Южная Азия" },
  { code: "ca", ky: "Канада", ru: "Канада", capitalKy: "Оттава", capitalRu: "Оттава", currencyKy: "Канада доллары", currencyRu: "Канадский доллар", exportKy: "Жыгач, мунай жана дан", exportRu: "Лес, нефть и зерно", industryKy: "Токой жана тоо-кен", industryRu: "Лесная и горная", continentKy: "Түндүк Америка", continentRu: "Северная Америка", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түндүк Америка", regionRu: "Северная Америка" },
  { code: "au", ky: "Австралия", ru: "Австралия", capitalKy: "Канберра", capitalRu: "Канберра", currencyKy: "Австралия доллары", currencyRu: "Австралийский доллар", exportKy: "Көмүр, руда жана жүн", exportRu: "Уголь, руда и шерсть", industryKy: "Тоо-кен казуу", industryRu: "Горнодобывающая", continentKy: "Австралия", continentRu: "Австралия", hemisphereKy: "Түштүк жарым шар", hemisphereRu: "Южное полушарие", regionKy: "Австралия жана Океания", regionRu: "Австралия и Океания" },
  { code: "eg", ky: "Египет", ru: "Египет", capitalKy: "Каир", capitalRu: "Каир", currencyKy: "Фунт", currencyRu: "Фунт", exportKy: "Газ жана жер семирткич", exportRu: "Газ и удобрения", industryKy: "Туризм жана химия", industryRu: "Туризм и химия", continentKy: "Африка", continentRu: "Африка", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түндүк Африка", regionRu: "Северная Африка" },
  { code: "ae", ky: "БАЭ", ru: "ОАЭ", capitalKy: "Абу-Даби", capitalRu: "Абу-Даби", currencyKy: "Дирхам", currencyRu: "Дирхам", exportKy: "Мунай жана реэкспорт", exportRu: "Нефть и реэкспорт", industryKy: "Логистика жана каржы", industryRu: "Логистика и финансы", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Перс булуңу", regionRu: "Персидский залив" },
  { code: "id", ky: "Индонезия", ru: "Индонезия", capitalKy: "Жакарта", capitalRu: "Джакарта", currencyKy: "Рупия", currencyRu: "Рупия", exportKy: "Пальма майы жана көмүр", exportRu: "Пальмовое масло и уголь", industryKy: "Плантация жана тоо-кен", industryRu: "Плантации и добыча", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Экватордук (негизинен Түштүк)", hemisphereRu: "Экваториальное (в основном Южное)", regionKy: "Түштүк-Чыгыш Азия", regionRu: "Юго-Восточная Азия" },
  { code: "mx", ky: "Мексика", ru: "Мексика", capitalKy: "Мехико", capitalRu: "Мехико", currencyKy: "Песо", currencyRu: "Песо", exportKy: "Автотетик жана электроника", exportRu: "Автодетали и электроника", industryKy: "Чогултуучу заводдор", industryRu: "Сборочное производство", continentKy: "Түндүк Америка", continentRu: "Северная Америка", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Орто Америка", regionRu: "Центральная Америка" },
  { code: "ar", ky: "Аргентина", ru: "Аргентина", capitalKy: "Буэнос-Айрес", capitalRu: "Буэнос-Айрес", currencyKy: "Песо", currencyRu: "Песо", exportKy: "Соя, эт жана дан", exportRu: "Соя, мясо и зерно", industryKy: "Тамак-аш өнөр жайы", industryRu: "Пищевая промышленность", continentKy: "Түштүк Америка", continentRu: "Южная Америка", hemisphereKy: "Түштүк жарым шар", hemisphereRu: "Южное полушарие", regionKy: "Түштүк Конус", regionRu: "Южный Конус" },
  { code: "cl", ky: "Чили", ru: "Чили", capitalKy: "Сантьяго", capitalRu: "Сантьяго", currencyKy: "Песо", currencyRu: "Песо", exportKy: "Жез жана литий", exportRu: "Медь и литий", industryKy: "Түстүү металлургия", industryRu: "Цветная металлургия", continentKy: "Түштүк Америка", continentRu: "Южная Америка", hemisphereKy: "Түштүк жарым шар", hemisphereRu: "Южное полушарие", regionKy: "Анд аймагы", regionRu: "Андский регион" },
  { code: "za", ky: "ТАР", ru: "ЮАР", capitalKy: "Претория", capitalRu: "Претория", currencyKy: "Рэнд", currencyRu: "Рэнд", exportKy: "Алтын, платина жана көмүр", exportRu: "Золото, платина и уголь", industryKy: "Кен байытуу", industryRu: "Обогащение руд", continentKy: "Африка", continentRu: "Африка", hemisphereKy: "Түштүк жарым шар", hemisphereRu: "Южное полушарие", regionKy: "Түштүк Африка", regionRu: "Южная Африка" },
  { code: "ng", ky: "Нигерия", ru: "Нигерия", capitalKy: "Абуджа", capitalRu: "Абуджа", currencyKy: "Найра", currencyRu: "Найра", exportKy: "Чийки мунай", exportRu: "Сырая нефть", industryKy: "Мунай тармагы", industryRu: "Нефтяной сектор", continentKy: "Африка", continentRu: "Африка", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Батыш Африка", regionRu: "Западная Африка" },
  { code: "se", ky: "Швеция", ru: "Швеция", capitalKy: "Стокгольм", capitalRu: "Стокгольм", currencyKy: "Крона", currencyRu: "Крона", exportKy: "Темир рудасы жана жүк унаа", exportRu: "Руда и грузовики", industryKy: "Машина куруу жана кагаз", industryRu: "Машиностроение и бумага", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Скандинавия", regionRu: "Скандинавия" },
  { code: "ch", ky: "Швейцария", ru: "Швейцария", capitalKy: "Берн", capitalRu: "Берн", currencyKy: "Франк", currencyRu: "Франк", exportKy: "Саат жана фармацевтика", exportRu: "Часы и фармацевтика", industryKy: "Так механика", industryRu: "Точная механика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Альп аймагы", regionRu: "Альпийский регион" },
  { code: "it", ky: "Италия", ru: "Италия", capitalKy: "Рим", capitalRu: "Рим", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Станок, мебель жана кийим", exportRu: "Станки, мебель и одежда", industryKy: "Дизайн жана станок", industryRu: "Дизайн и станкостроение", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түштүк Европа", regionRu: "Южная Европа" },
  { code: "es", ky: "Испания", ru: "Испания", capitalKy: "Мадрид", capitalRu: "Мадрид", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Зайтун майы жана авто", exportRu: "Оливковое масло и авто", industryKy: "Агроөнөр жай", industryRu: "Агропромышленность", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Пиреней жарым аралы", regionRu: "Пиренейский полуостров" },
  { code: "pl", ky: "Польша", ru: "Польша", capitalKy: "Варшава", capitalRu: "Варшава", currencyKy: "Злотый", currencyRu: "Злотый", exportKy: "Эмерек жана тетиктер", exportRu: "Мебель и детали", industryKy: "Кайра иштетүү", industryRu: "Переработка", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Борбордук Европа", regionRu: "Центральная Европа" },
  { code: "ua", ky: "Украина", ru: "Украина", capitalKy: "Киев", capitalRu: "Киев", currencyKy: "Гривна", currencyRu: "Гривна", exportKy: "Дан, май жана металл", exportRu: "Зерно, масло и металл", industryKy: "Агрардык жана металл", industryRu: "Аграрная и металл", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Чыгыш Европа", regionRu: "Восточная Европа" },
  { code: "az", ky: "Азербайжан", ru: "Азербайджан", capitalKy: "Баку", capitalRu: "Баку", currencyKy: "Манат", currencyRu: "Манат", exportKy: "Мунай жана газ", exportRu: "Нефть и газ", industryKy: "Энергетика", industryRu: "Энергетика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түштүк Кавказ", regionRu: "Южный Кавказ" },
  { code: "ge", ky: "Грузия", ru: "Грузия", capitalKy: "Тбилиси", capitalRu: "Тбилиси", currencyKy: "Лари", currencyRu: "Лари", exportKy: "Шарап, жез жана руда", exportRu: "Вино, медь и руда", industryKy: "Агро жана транзит", industryRu: "Агро и транзит", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Кавказ", regionRu: "Кавказ" },
  { code: "ir", ky: "Иран", ru: "Иран", capitalKy: "Тегеран", capitalRu: "Тегеран", currencyKy: "Риал", currencyRu: "Риал", exportKy: "Нефть-химия жана газ", exportRu: "Нефтехимия и газ", industryKy: "Химия жана металлургия", industryRu: "Химия и металлургия", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Иран тайпак тоосу", regionRu: "Иранское нагорье" },
  { code: "pk", ky: "Пакистан", ru: "Пакистан", capitalKy: "Исламабад", capitalRu: "Исламабад", currencyKy: "Рупия", currencyRu: "Рупия", exportKy: "Текстиль жана күрүч", exportRu: "Текстиль и рис", industryKy: "Жеңил өнөр жай", industryRu: "Лёгкая промышленность", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түштүк Азия", regionRu: "Южная Азия" },
  { code: "th", ky: "Таиланд", ru: "Таиланд", capitalKy: "Бангкок", capitalRu: "Бангкок", currencyKy: "Бат", currencyRu: "Бат", exportKy: "Каучук, күрүч жана диск", exportRu: "Каучук, рис и диски", industryKy: "Чогултуу жана туризм", industryRu: "Сборка и туризм", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Индокытай", regionRu: "Индокитай" },
  { code: "vn", ky: "Вьетнам", ru: "Вьетнам", capitalKy: "Ханой", capitalRu: "Ханой", currencyKy: "Донг", currencyRu: "Донг", exportKy: "Смартфон жана бут кийим", exportRu: "Смартфоны и обувь", industryKy: "Электроника чогултуу", industryRu: "Сборка электроники", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Түштүк-Чыгыш Азия", regionRu: "Юго-Восточная Азия" },
  { code: "my", ky: "Малайзия", ru: "Малайзия", capitalKy: "Куала-Лумпур", capitalRu: "Куала-Лумпур", currencyKy: "Ринггит", currencyRu: "Ринггит", exportKy: "Жарым өткөргүч жана май", exportRu: "Полупроводники и масло", industryKy: "Микроэлектроника", industryRu: "Микроэлектроника", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Малай архипелагы", regionRu: "Малайский архипелаг" },
  { code: "sg", ky: "Сингапур", ru: "Сингапур", capitalKy: "Сингапур", capitalRu: "Сингапур", currencyKy: "Сингапур доллары", currencyRu: "Сингапурский доллар", exportKy: "Химия жана порт кызмат", exportRu: "Химия и порты", industryKy: "Порт жана финансы", industryRu: "Порты и финансы", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Малакка кысыгы", regionRu: "Малаккский пролив" },
  { code: "il", ky: "Израиль", ru: "Израиль", capitalKy: "Иерусалим", capitalRu: "Иерусалим", currencyKy: "Шекель", currencyRu: "Шекель", exportKy: "Технология жана алмаз", exportRu: "Технологии и алмазы", industryKy: "Агротехнология жана IT", industryRu: "Агротех и IT", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Леванты", regionRu: "Левант" },
  { code: "ma", ky: "Марокко", ru: "Марокко", capitalKy: "Рабат", capitalRu: "Рабат", currencyKy: "Дирхам", currencyRu: "Дирхам", exportKy: "Фосфат жана автотетик", exportRu: "Фосфаты и автодетали", industryKy: "Химия жана туризм", industryRu: "Химия и туризм", continentKy: "Африка", continentRu: "Африка", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Магриб", regionRu: "Магриб" },
  { code: "pe", ky: "Перу", ru: "Перу", capitalKy: "Лима", capitalRu: "Лима", currencyKy: "Соль", currencyRu: "Соль", exportKy: "Жез, алтын жана балык", exportRu: "Медь, золото и рыба", industryKy: "Тоо-кен казуу", industryRu: "Горнодобывающая", continentKy: "Түштүк Америка", continentRu: "Южная Америка", hemisphereKy: "Түштүк жарым шар", hemisphereRu: "Южное полушарие", regionKy: "Батыш Түштүк Америка", regionRu: "Западная Южная Америка" },
  { code: "co", ky: "Колумбия", ru: "Колумбия", capitalKy: "Богота", capitalRu: "Богота", currencyKy: "Песо", currencyRu: "Песо", exportKy: "Мунай, көмүр жана кофе", exportRu: "Нефть, уголь и кофе", industryKy: "Отун жана агро", industryRu: "Топливо и агро", continentKy: "Түштүк Америка", continentRu: "Южная Америка", hemisphereKy: "Түндүк жарым шар (негизинен)", hemisphereRu: "Северное полушарие (в основном)", regionKy: "Түндүк Анд", regionRu: "Северные Анды" },
  { code: "nl", ky: "Нидерланды", ru: "Нидерланды", capitalKy: "Амстердам", capitalRu: "Амстердам", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Гүл, сүт жана жабдуу", exportRu: "Цветы, молочка и станки", industryKy: "Агрологистика", industryRu: "Агрологистика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Төмөнкү өлкөлөр", regionRu: "Нидерланды / Бенилюкс" },
  { code: "be", ky: "Бельгия", ru: "Бельгия", capitalKy: "Брюссель", capitalRu: "Брюссель", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Химия жана алмаз", exportRu: "Химия и алмазы", industryKy: "Фармацевтика", industryRu: "Фармацевтика", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Бенилюкс", regionRu: "Бенилюкс" },
  { code: "at", ky: "Австрия", ru: "Австрия", capitalKy: "Вена", capitalRu: "Вена", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Машина жана жыгач", exportRu: "Машины и дерево", industryKy: "Машина куруу", industryRu: "Машиностроение", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Борбордук Альп", regionRu: "Центральные Альпы" },
  { code: "fi", ky: "Финляндия", ru: "Финляндия", capitalKy: "Хельсинки", capitalRu: "Хельсинки", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Кагаз, кеме жана байланыш", exportRu: "Бумага, суда и связь", industryKy: "Токой жана телеком", industryRu: "Лесная и телеком", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Фенноскандия", regionRu: "Фенноскандия" },
  { code: "gr", ky: "Греция", ru: "Греция", capitalKy: "Афины", capitalRu: "Афины", currencyKy: "Евро", currencyRu: "Евро", exportKy: "Деңиз ташуу жана май", exportRu: "Судоходство и масло", industryKy: "Флот жана туризм", industryRu: "Флот и туризм", continentKy: "Евразия", continentRu: "Евразия", hemisphereKy: "Түндүк жарым шар", hemisphereRu: "Северное полушарие", regionKy: "Балкан жарым аралы", regionRu: "Балканский полуостров" },
];

function getSeedValue(seed: CountrySeed, category: Category, l: "ky" | "ru"): string {
  switch (category) {
    case "capital":
      return l === "ky" ? seed.capitalKy : seed.capitalRu;
    case "currency":
      return l === "ky" ? seed.currencyKy : seed.currencyRu;
    case "export":
      return l === "ky" ? seed.exportKy : seed.exportRu;
    case "industry":
      return l === "ky" ? seed.industryKy : seed.industryRu;
    case "continent":
      return l === "ky" ? seed.continentKy : seed.continentRu;
    case "hemisphere":
      return l === "ky" ? seed.hemisphereKy : seed.hemisphereRu;
    case "region":
      return l === "ky" ? seed.regionKy : seed.regionRu;
    case "code":
      return seed.code.toUpperCase();
  }
}

function build400UniqueQuestions(): GeoQuestion[] {
  const categories: Category[] = [
    "capital",
    "currency",
    "export",
    "industry",
    "continent",
    "hemisphere",
    "region",
    "code",
  ];
  const questions: GeoQuestion[] = [];

  for (let cIdx = 0; cIdx < categories.length; cIdx++) {
    const category = categories[cIdx];

    for (let i = 0; i < COUNTRY_SEEDS.length; i++) {
      const seed = COUNTRY_SEEDS[i];
      const correctKy = getSeedValue(seed, category, "ky");
      const correctRu = getSeedValue(seed, category, "ru");

      const distractors: CountrySeed[] = [];
      const seenAnswers = new Set<string>([correctKy]);

      for (let step = 1; distractors.length < 3 && step < COUNTRY_SEEDS.length * 2; step++) {
        const cand = COUNTRY_SEEDS[(i + step * 7 + cIdx * 3) % COUNTRY_SEEDS.length];
        if (cand.code === seed.code) continue;
        const candVal = getSeedValue(cand, category, "ky");
        if (!seenAnswers.has(candVal)) {
          seenAnswers.add(candVal);
          distractors.push(cand);
        }
      }

      const pool = [seed, ...distractors];
      const shift = (i + cIdx) % 4;
      const ordered = pool.map((_, idx) => pool[(idx + shift) % pool.length]);
      const correctIndex = ordered.findIndex((item) => item.code === seed.code);

      const promptKy =
        category === "capital"
          ? `${seed.ky} мамлекетинин борбор шаары кайсы?`
          : category === "currency"
          ? `${seed.ky} мамлекетинин улуттук валютасы кайсы?`
          : category === "export"
          ? `${seed.ky} экспортундагы негизги багыт кайсы?`
          : category === "industry"
          ? `${seed.ky} кайсы өнөр жай тармагы менен белгилүү?`
          : category === "continent"
          ? `${seed.ky} кайсы материкте / бөлүктө жайгашкан?`
          : category === "hemisphere"
          ? `${seed.ky} негизинен кайсы жарым шарда?`
          : category === "region"
          ? `${seed.ky} кайсы географиялык аймакка кирет?`
          : `${seed.ky} мамлекетинин эл аралык коду кайсы?`;

      const promptRu =
        category === "capital"
          ? `Какая столица у государства ${seed.ru}?`
          : category === "currency"
          ? `Какая валюта используется в стране ${seed.ru}?`
          : category === "export"
          ? `Что составляет основу экспорта страны ${seed.ru}?`
          : category === "industry"
          ? `Какой отраслью промышленности известна страна ${seed.ru}?`
          : category === "continent"
          ? `На каком материке / в какой части света находится ${seed.ru}?`
          : category === "hemisphere"
          ? `В каком полушарии в основном расположена страна ${seed.ru}?`
          : category === "region"
          ? `К какому региону относится ${seed.ru}?`
          : `Какой международный код у страны ${seed.ru}?`;

      questions.push({
        id: `${category}-${seed.code}`,
        category,
        promptKy,
        promptRu,
        optionsKy: [
          getSeedValue(ordered[0], category, "ky"),
          getSeedValue(ordered[1], category, "ky"),
          getSeedValue(ordered[2], category, "ky"),
          getSeedValue(ordered[3], category, "ky"),
        ],
        optionsRu: [
          getSeedValue(ordered[0], category, "ru"),
          getSeedValue(ordered[1], category, "ru"),
          getSeedValue(ordered[2], category, "ru"),
          getSeedValue(ordered[3], category, "ru"),
        ],
        correctIndex: correctIndex >= 0 ? correctIndex : 0,
      });
    }
  }

  return questions;
}

const GEO_QUESTIONS_400 = build400UniqueQuestions();

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const STORAGE_USED_KEY = "bilim_geo_rocket_used_ids_v3";
const FINISH_SCORE = 100;
const POINTS_PER_HIT = 20;
const QUESTION_COUNT_OPTIONS = [10, 20, 30, 50, 100, 200] as const;

export default function GeoRocketDuelPage() {
  const router = useRouter();
  const { lang: contextLang } = useLanguage();
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playContainerRef = useRef<HTMLDivElement | null>(null);

  const [gameLang, setGameLang] = useState<"ky" | "ru">(
    contextLang === "ru" ? "ru" : "ky"
  );
  const [started, setStarted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [stageMode, setStageMode] = useState<"3d" | "2d">("3d");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [teamAName, setTeamAName] = useState("А Команда");
  const [teamBName, setTeamBName] = useState("Б Команда");
  const [teamAColor, setTeamAColor] = useState<TeamColorKey>("sky");
  const [teamBColor, setTeamBColor] = useState<TeamColorKey>("rose");

  const [questionLimit, setQuestionLimit] = useState<number>(20);
  const [categoryFilter, setCategoryFilter] = useState<"all" | Category>("all");
  const [playMode, setPlayMode] = useState<"board" | "mobile">("board");

  const [usedCount, setUsedCount] = useState<number>(0);
  const [deck, setDeck] = useState<GeoQuestion[]>([]);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<{
    team: "A" | "B";
    correct: boolean;
    optIdx: number;
  } | null>(null);
  const [winner, setWinner] = useState<"A" | "B" | "draw" | null>(null);

  const themeA = TEAM_THEMES[teamAColor];
  const themeB = TEAM_THEMES[teamBColor];

  const syncUsedCount = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_USED_KEY);
      if (!raw) {
        setUsedCount(0);
        return;
      }
      const parsed = JSON.parse(raw);
      setUsedCount(Array.isArray(parsed) ? parsed.length : 0);
    } catch {
      setUsedCount(0);
    }
  }, []);

  useEffect(() => {
    syncUsedCount();
  }, [syncUsedCount]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (playContainerRef.current?.requestFullscreen) {
        await playContainerRef.current.requestFullscreen();
      }
    } catch {
      // ignore fullscreen restrictions
    }
  }, []);

  const handleClearHistory = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_USED_KEY);
    } catch {
      // ignore storage error
    }
    setUsedCount(0);
  }, []);

  const handleGoBack = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        const ref = document.referrer;
        if (ref) {
          const refUrl = new URL(ref);
          if (refUrl.origin === window.location.origin && refUrl.pathname.includes("/game")) {
            router.push(refUrl.pathname + refUrl.search);
            return;
          }
        }
      } catch {
        // ignore referrer parse errors
      }
      if (window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push("/class/9/geografiya/game");
  }, [router]);

  const playTone = useCallback(
    (type: "start" | "correct" | "wrong" | "win") => {
      if (!soundEnabled || typeof window === "undefined") return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          void ctx.resume();
        }

        const now = ctx.currentTime;
        const playNote = (
          freq: number,
          startOffset: number,
          duration: number,
          kind: OscillatorType = "triangle"
        ) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = kind;
          osc.frequency.setValueAtTime(freq, now + startOffset);
          gain.gain.setValueAtTime(0.001, now + startOffset);
          gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + duration + 0.02);
        };

        if (type === "start") {
          playNote(330, 0, 0.12, "sine");
          playNote(440, 0.1, 0.12, "sine");
          playNote(660, 0.2, 0.22, "triangle");
        } else if (type === "correct") {
          playNote(523.25, 0, 0.11, "triangle");
          playNote(659.25, 0.09, 0.11, "triangle");
          playNote(783.99, 0.18, 0.22, "sine");
        } else if (type === "wrong") {
          playNote(240, 0, 0.16, "sawtooth");
          playNote(175, 0.14, 0.24, "sawtooth");
        } else if (type === "win") {
          playNote(523.25, 0, 0.14, "triangle");
          playNote(659.25, 0.14, 0.14, "triangle");
          playNote(783.99, 0.28, 0.16, "triangle");
          playNote(1046.5, 0.44, 0.38, "sine");
        }
      } catch {
        // ignore audio errors
      }
    },
    [soundEnabled]
  );

  const buildFreshDeck = useCallback((cat: "all" | Category, limit: number) => {
    const pool =
      cat === "all"
        ? GEO_QUESTIONS_400
        : GEO_QUESTIONS_400.filter((q) => q.category === cat);

    let usedIds: string[] = [];
    try {
      const raw = window.localStorage.getItem(STORAGE_USED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) usedIds = parsed;
      }
    } catch {
      // ignore storage error
    }

    const usedSet = new Set(usedIds);
    let unused = shuffleArray(pool.filter((q) => !usedSet.has(q.id)));

    if (unused.length < Math.min(limit, pool.length)) {
      const nextUsed = Array.from(usedSet).filter(
        (id) => !pool.some((q) => q.id === id)
      );
      try {
        window.localStorage.setItem(STORAGE_USED_KEY, JSON.stringify(nextUsed));
      } catch {
        // ignore storage error
      }
      const usedPool = shuffleArray(pool.filter((q) => usedSet.has(q.id)));
      unused = [...unused, ...usedPool];
    }

    return unused.slice(0, Math.min(limit, unused.length));
  }, []);

  const markQuestionUsed = useCallback((questionId: string) => {
    try {
      const raw = window.localStorage.getItem(STORAGE_USED_KEY);
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!list.includes(questionId)) {
        list.push(questionId);
        window.localStorage.setItem(STORAGE_USED_KEY, JSON.stringify(list));
        setUsedCount(list.length);
      }
    } catch {
      // ignore storage error
    }
  }, []);

  const startGame = useCallback(
    (cat = categoryFilter, limit = questionLimit) => {
      const fresh = buildFreshDeck(cat, limit);
      setDeck(fresh);
      setQuestionIdx(0);
      setScoreA(0);
      setScoreB(0);
      setLocked(false);
      setFeedback(null);
      setWinner(null);
      setStarted(true);
      playTone("start");
    },
    [buildFreshDeck, categoryFilter, playTone, questionLimit]
  );

  const currentQuestion = useMemo(() => {
    if (deck.length === 0) return GEO_QUESTIONS_400[0];
    return deck[questionIdx % deck.length];
  }, [deck, questionIdx]);

  useEffect(() => {
    if (started && currentQuestion?.id) {
      markQuestionUsed(currentQuestion.id);
    }
  }, [started, currentQuestion?.id, markQuestionUsed]);

  const handleAnswer = (team: "A" | "B", optionIndex: number) => {
    if (locked || winner || deck.length === 0) return;
    setLocked(true);

    const isCorrect = optionIndex === currentQuestion.correctIndex;
    setFeedback({ team, correct: isCorrect, optIdx: optionIndex });
    playTone(isCorrect ? "correct" : "wrong");

    let nextA = scoreA;
    let nextB = scoreB;

    if (playMode === "mobile") {
      if (isCorrect) nextA = Math.min(FINISH_SCORE, scoreA + POINTS_PER_HIT);
    } else if (isCorrect) {
      if (team === "A") nextA = Math.min(FINISH_SCORE, scoreA + POINTS_PER_HIT);
      else nextB = Math.min(FINISH_SCORE, scoreB + POINTS_PER_HIT);
    } else {
      if (team === "A") nextB = Math.min(FINISH_SCORE, scoreB + 10);
      else nextA = Math.min(FINISH_SCORE, scoreA + 10);
    }

    setScoreA(nextA);
    setScoreB(nextB);

    setTimeout(() => {
      if (playMode === "mobile") {
        if (nextA >= FINISH_SCORE) {
          setWinner("A");
          playTone("win");
          return;
        }
      } else {
        if (nextA >= FINISH_SCORE && nextB >= FINISH_SCORE) {
          setWinner("draw");
          playTone("win");
          return;
        }
        if (nextA >= FINISH_SCORE) {
          setWinner("A");
          playTone("win");
          return;
        }
        if (nextB >= FINISH_SCORE) {
          setWinner("B");
          playTone("win");
          return;
        }
      }

      if (questionIdx + 1 >= deck.length) {
        if (playMode === "mobile") {
          setWinner("A");
        } else if (nextA > nextB) {
          setWinner("A");
        } else if (nextB > nextA) {
          setWinner("B");
        } else {
          setWinner("draw");
        }
        playTone("win");
        return;
      }

      setQuestionIdx((prev) => prev + 1);
      setLocked(false);
      setFeedback(null);
    }, 900);
  };

  const options = gameLang === "ky" ? currentQuestion.optionsKy : currentQuestion.optionsRu;
  const prompt = gameLang === "ky" ? currentQuestion.promptKy : currentQuestion.promptRu;

  const rocketPosA = Math.min(86, (scoreA / FINISH_SCORE) * 86);
  const rocketPosB = Math.min(86, (scoreB / FINISH_SCORE) * 86);

  const labelA = teamAName.trim() || (gameLang === "ky" ? "А Команда" : "Команда А");
  const labelB = teamBName.trim() || (gameLang === "ky" ? "Б Команда" : "Команда Б");

  const categoryLabels: Record<"all" | Category, { ky: string; ru: string }> = {
    all: { ky: "Баары (400)", ru: "Все (400)" },
    capital: { ky: "Борбор", ru: "Столицы" },
    currency: { ky: "Валюта", ru: "Валюта" },
    export: { ky: "Экспорт", ru: "Экспорт" },
    industry: { ky: "Өнөр жай", ru: "Пром." },
    continent: { ky: "Материк", ru: "Материки" },
    hemisphere: { ky: "Жарым шар", ru: "Полушария" },
    region: { ky: "Аймак", ru: "Регионы" },
    code: { ky: "Коддор", ru: "Коды" },
  };

  return (
    <main className="min-h-dvh w-full bg-[#070b19] text-white px-2 sm:px-4 py-2 flex flex-col justify-between gap-2 overflow-x-clip">
      {!started ? (
        <div className="w-full max-w-3xl mx-auto my-auto rounded-3xl border border-slate-800 bg-slate-900/95 p-4 sm:p-6 space-y-4 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleGoBack}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold cursor-pointer"
            >
              ← {gameLang === "ky" ? "Артка" : "Назад"}
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-xl bg-slate-800/90 text-[11px] font-bold text-slate-300">
                {gameLang === "ky"
                  ? `Колдонулган: ${usedCount} / ${GEO_QUESTIONS_400.length}`
                  : `Использовано: ${usedCount} / ${GEO_QUESTIONS_400.length}`}
              </span>
              <button
                type="button"
                onClick={handleClearHistory}
                className="px-2.5 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-700/50 text-rose-200 text-xs font-extrabold cursor-pointer"
              >
                {gameLang === "ky" ? "Тарыхты тазалоо" : "Сбросить историю"}
              </button>
              <button
                type="button"
                onClick={() => setGameLang((prev) => (prev === "ky" ? "ru" : "ky"))}
                className="px-3 py-1.5 rounded-xl bg-blue-900/70 hover:bg-blue-800 border border-blue-600/50 text-xs font-black cursor-pointer"
              >
                {gameLang === "ky" ? "КЫЗ / РУС" : "РУС / КЫЗ"}
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold cursor-pointer"
              >
                {soundEnabled ? "🔊 Үн күйүк" : "🔇 Үн өчүк"}
              </button>
            </div>
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-xl sm:text-3xl font-black text-amber-300">
              🚀 {gameLang === "ky" ? "География Ракета Дуэли 3D" : "География: Ракетная дуэль 3D"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              {gameLang === "ky"
                ? "Базада 400 уникалдуу суроо бар (Кыргызча / Русский) • Кайталанбайт"
                : "В базе 400 уникальных вопросов (Кыргызча / Русский) • Без повторов"}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className={`space-y-2 rounded-2xl border ${themeA.borderSoft} ${themeA.panelBg} p-3`}>
              <label className={`text-xs font-extrabold flex items-center gap-1.5 ${themeA.text}`}>
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeA.dot}`} />
                {gameLang === "ky" ? "А команданын аты жана түсү" : "Название и цвет команды А"}
              </label>
              <input
                type="text"
                value={teamAName}
                onChange={(e) => setTeamAName(e.target.value)}
                maxLength={24}
                className={`w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm font-bold text-white outline-none ${themeA.inputFocus}`}
              />
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                {COLOR_KEYS.map((key) => {
                  const t = TEAM_THEMES[key];
                  const active = teamAColor === key;
                  return (
                    <button
                      key={`a-color-${key}`}
                      type="button"
                      onClick={() => setTeamAColor(key)}
                      title={gameLang === "ky" ? t.labelKy : t.labelRu}
                      className={`w-7 h-7 rounded-full ${t.swatch} cursor-pointer transition ${
                        active ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110" : "opacity-65 hover:opacity-100"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className={`space-y-2 rounded-2xl border ${themeB.borderSoft} ${themeB.panelBg} p-3`}>
              <label className={`text-xs font-extrabold flex items-center gap-1.5 ${themeB.text}`}>
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeB.dot}`} />
                {gameLang === "ky" ? "Б команданын аты жана түсү" : "Название и цвет команды Б"}
              </label>
              <input
                type="text"
                value={teamBName}
                onChange={(e) => setTeamBName(e.target.value)}
                maxLength={24}
                className={`w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm font-bold text-white outline-none ${themeB.inputFocus}`}
              />
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                {COLOR_KEYS.map((key) => {
                  const t = TEAM_THEMES[key];
                  const active = teamBColor === key;
                  return (
                    <button
                      key={`b-color-${key}`}
                      type="button"
                      onClick={() => setTeamBColor(key)}
                      title={gameLang === "ky" ? t.labelKy : t.labelRu}
                      className={`w-7 h-7 rounded-full ${t.swatch} cursor-pointer transition ${
                        active ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110" : "opacity-65 hover:opacity-100"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-slate-300">
              {gameLang === "ky" ? "Канча суроодон ойнойбуз?" : "Сколько вопросов в раунде?"}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {QUESTION_COUNT_OPTIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setQuestionLimit(count)}
                  className={`py-2 rounded-xl text-xs font-black cursor-pointer transition ${
                    questionLimit === count
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  "all",
                  "capital",
                  "currency",
                  "export",
                  "industry",
                  "continent",
                  "hemisphere",
                  "region",
                  "code",
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                    categoryFilter === cat
                      ? "bg-blue-600 text-white"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {gameLang === "ky" ? categoryLabels[cat].ky : categoryLabels[cat].ru}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setPlayMode("board")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                  playMode === "board"
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                🖥️ {gameLang === "ky" ? "Доска" : "Доска"}
              </button>
              <button
                type="button"
                onClick={() => setPlayMode("mobile")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                  playMode === "mobile"
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                📱 {gameLang === "ky" ? "Телефон" : "Телефон"}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startGame(categoryFilter, questionLimit)}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-base cursor-pointer shadow-lg transition"
          >
            🚀{" "}
            {gameLang === "ky"
              ? `Оюнга кирүү (${questionLimit} суроо)`
              : `Войти в игру (${questionLimit} вопросов)`}
          </button>
        </div>
      ) : (
        <div
          ref={playContainerRef}
          className="w-full h-full bg-[#070b19] flex flex-col gap-2 flex-1 justify-between"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setStarted(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-extrabold cursor-pointer shrink-0"
              >
                ← {gameLang === "ky" ? "Жөндөө" : "Меню"}
              </button>
              <div className="text-xs sm:text-sm font-black text-amber-300 truncate">
                {gameLang === "ky"
                  ? `Суроо ${questionIdx + 1} / ${deck.length}`
                  : `Вопрос ${questionIdx + 1} / ${deck.length}`}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setGameLang((prev) => (prev === "ky" ? "ru" : "ky"))}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-black cursor-pointer"
              >
                {gameLang === "ky" ? "РУС" : "КЫЗ"}
              </button>
              <button
                type="button"
                onClick={() => setStageMode((prev) => (prev === "3d" ? "2d" : "3d"))}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11px] font-black cursor-pointer"
                title={gameLang === "ky" ? "Сахна режими" : "Режим сцены"}
              >
                {stageMode === "3d" ? "3D" : "2D"}
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-black cursor-pointer"
                title={gameLang === "ky" ? "Үн" : "Звук"}
              >
                {soundEnabled ? "🔊" : "🔇"}
              </button>
              <button
                type="button"
                onClick={() => setPlayMode((prev) => (prev === "board" ? "mobile" : "board"))}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[11px] font-black cursor-pointer"
              >
                {playMode === "board" ? "📱" : "🖥️"}
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-2.5 py-1 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-[11px] font-black cursor-pointer"
                title={gameLang === "ky" ? "Толук бет" : "Полный экран"}
              >
                ⛶{" "}
                {gameLang === "ky"
                  ? isFullscreen
                    ? "Чыгуу"
                    : "Толук"
                  : isFullscreen
                  ? "Выйти"
                  : "Экран"}
              </button>
              <button
                type="button"
                onClick={() => startGame(categoryFilter, questionLimit)}
                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] font-black cursor-pointer"
              >
                ↻ {gameLang === "ky" ? "Жаңы" : "Новый"}
              </button>
            </div>
          </header>

          <section
            className="rounded-2xl border border-blue-900/60 p-2.5 sm:p-3.5 relative overflow-hidden space-y-2"
            style={{
              background: "linear-gradient(170deg, #0a1128 0%, #0d1b3e 55%, #151136 100%)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black px-1">
              <span className={`flex items-center gap-1.5 ${themeA.text}`}>
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeA.dot}`} />
                {labelA}: {scoreA}/{FINISH_SCORE}
              </span>
              {playMode === "board" && (
                <span className={`flex items-center gap-1.5 ${themeB.text}`}>
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeB.dot}`} />
                  {labelB}: {scoreB}/{FINISH_SCORE}
                </span>
              )}
            </div>

            {stageMode === "3d" ? (
              <RocketDuel3DStage
                scoreA={scoreA}
                scoreB={scoreB}
                finishScore={FINISH_SCORE}
                colorA={themeA.hex}
                colorB={themeB.hex}
                isMobileMode={playMode === "mobile"}
              />
            ) : (
              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-xs font-black px-1 mb-0.5">
                    <span className={`flex items-center gap-1.5 ${themeA.text}`}>
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeA.dot}`} />
                      {labelA}: {scoreA}/{FINISH_SCORE}
                    </span>
                    <span className="text-amber-300 text-sm">🏁</span>
                  </div>
                  <div className={`relative h-14 sm:h-16 rounded-xl bg-slate-950/80 border ${themeA.border} overflow-hidden`}>
                    <div
                      className={`h-full ${themeA.trackBg} transition-all duration-500`}
                      style={{ width: `${(scoreA / FINISH_SCORE) * 100}%` }}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 transition-all duration-500 flex items-center"
                      style={{ left: `${rocketPosA}%` }}
                    >
                      <span className={`text-4xl sm:text-5xl leading-none ${themeA.glow}`}>
                        🚀
                      </span>
                    </div>
                  </div>
                </div>

                {playMode === "board" && (
                  <div>
                    <div className="flex justify-between text-xs font-black px-1 mb-0.5">
                      <span className={`flex items-center gap-1.5 ${themeB.text}`}>
                        <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeB.dot}`} />
                        {labelB}: {scoreB}/{FINISH_SCORE}
                      </span>
                      <span className="text-amber-300 text-sm">🏁</span>
                    </div>
                    <div className={`relative h-14 sm:h-16 rounded-xl bg-slate-950/80 border ${themeB.border} overflow-hidden`}>
                      <div
                        className={`h-full ${themeB.trackBg} transition-all duration-500`}
                        style={{ width: `${(scoreB / FINISH_SCORE) * 100}%` }}
                      />
                      <div
                        className="absolute top-1/2 -translate-y-1/2 transition-all duration-500 flex items-center"
                        style={{ left: `${rocketPosB}%` }}
                      >
                        <span className={`text-4xl sm:text-5xl leading-none ${themeB.glow}`}>
                          🛸
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {winner ? (
            <section className="rounded-3xl border-2 border-amber-400 bg-slate-900/95 p-6 sm:p-8 text-center space-y-3 my-auto max-w-2xl w-full mx-auto">
              <div className="text-5xl">🏆</div>
              <h2 className="text-2xl sm:text-3xl font-black text-amber-300">
                {playMode === "mobile"
                  ? `${labelA} — ${gameLang === "ky" ? "марага жетти!" : "финиш!"}`
                  : winner === "draw"
                  ? gameLang === "ky"
                    ? "Тең чыгуу!"
                    : "Ничья!"
                  : winner === "A"
                  ? `${labelA} ${gameLang === "ky" ? "жеңди!" : "победила!"}`
                  : `${labelB} ${gameLang === "ky" ? "жеңди!" : "победила!"}`}
              </h2>
              <p className="text-base font-extrabold text-slate-200">
                {playMode === "mobile"
                  ? `${scoreA} упай`
                  : `${labelA}: ${scoreA}  •  ${labelB}: ${scoreB}`}
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => startGame(categoryFilter, questionLimit)}
                  className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer"
                >
                  {gameLang === "ky" ? "Жаңы раунд" : "Новый раунд"}
                </button>
                <button
                  type="button"
                  onClick={() => setStarted(false)}
                  className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm cursor-pointer"
                >
                  {gameLang === "ky" ? "Аттарды / түстөрдү өзгөртүү" : "Изменить команды"}
                </button>
              </div>
            </section>
          ) : (
            <section className="flex flex-col gap-2.5 flex-1 justify-between">
              <div className="rounded-2xl border border-slate-700 bg-[#0d1633]/95 px-4 py-3 sm:py-4 text-center space-y-1.5">
                <span className="inline-block px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-black uppercase">
                  {gameLang === "ky"
                    ? categoryLabels[currentQuestion.category].ky
                    : categoryLabels[currentQuestion.category].ru}
                </span>
                <h2 className="text-lg sm:text-3xl font-black leading-tight">
                  {prompt}
                </h2>
                {feedback && (
                  <div
                    className={`text-xs sm:text-sm font-black ${
                      feedback.correct ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {feedback.correct
                      ? `${feedback.team === "A" ? labelA : labelB}: ${
                          gameLang === "ky" ? "Туура (+20)" : "Верно (+20)"
                        }`
                      : `${feedback.team === "A" ? labelA : labelB}: ${
                          gameLang === "ky" ? "Ката (атаандашка +10)" : "Ошибка (сопернику +10)"
                        }`}
                  </div>
                )}
              </div>

              {playMode === "mobile" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {options.map((opt, idx) => {
                    const isSelected = feedback?.optIdx === idx;
                    const style = isSelected
                      ? feedback.correct
                        ? "bg-emerald-600 border-emerald-300 text-white"
                        : "bg-rose-600 border-rose-300 text-white"
                      : `bg-slate-900 ${themeA.btnHover} ${themeA.btnBorder} text-white`;
                    return (
                      <button
                        key={`m-${idx}`}
                        type="button"
                        disabled={locked}
                        onClick={() => handleAnswer("A", idx)}
                        className={`rounded-2xl border-b-4 px-4 py-4 sm:py-5 text-base sm:text-xl font-black text-left cursor-pointer transition ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 flex-1">
                  <div className={`rounded-2xl border ${themeA.borderSoft} ${themeA.panelBg} p-2.5 sm:p-3 flex flex-col gap-2`}>
                    <div className={`text-sm sm:text-base font-black px-1 flex items-center gap-1.5 ${themeA.text}`}>
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeA.dot}`} />
                      {labelA}
                    </div>
                    <div className="grid grid-cols-2 gap-2 flex-1">
                      {options.map((opt, idx) => {
                        const isSelected = feedback?.team === "A" && feedback.optIdx === idx;
                        const style = isSelected
                          ? feedback.correct
                            ? "bg-emerald-600 border-emerald-300 text-white"
                            : "bg-rose-600 border-rose-300 text-white"
                          : `bg-slate-900 ${themeA.btnHover} ${themeA.btnBorder} text-white`;
                        return (
                          <button
                            key={`a-${idx}`}
                            type="button"
                            disabled={locked}
                            onClick={() => handleAnswer("A", idx)}
                            className={`rounded-2xl border-b-4 px-3 py-3 sm:py-4 text-sm sm:text-xl font-black text-left cursor-pointer transition flex items-center ${style}`}
                          >
                            <span className="leading-snug">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`rounded-2xl border ${themeB.borderSoft} ${themeB.panelBg} p-2.5 sm:p-3 flex flex-col gap-2`}>
                    <div className={`text-sm sm:text-base font-black px-1 flex items-center gap-1.5 ${themeB.text}`}>
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${themeB.dot}`} />
                      {labelB}
                    </div>
                    <div className="grid grid-cols-2 gap-2 flex-1">
                      {options.map((opt, idx) => {
                        const isSelected = feedback?.team === "B" && feedback.optIdx === idx;
                        const style = isSelected
                          ? feedback.correct
                            ? "bg-emerald-600 border-emerald-300 text-white"
                            : "bg-rose-600 border-rose-300 text-white"
                          : `bg-slate-900 ${themeB.btnHover} ${themeB.btnBorder} text-white`;
                        return (
                          <button
                            key={`b-${idx}`}
                            type="button"
                            disabled={locked}
                            onClick={() => handleAnswer("B", idx)}
                            className={`rounded-2xl border-b-4 px-3 py-3 sm:py-4 text-sm sm:text-xl font-black text-left cursor-pointer transition flex items-center ${style}`}
                          >
                            <span className="leading-snug">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </main>
  );
}
