"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Inter } from "next/font/google";
import { useLanguage } from "./language-context";
import { supabase } from "./lib/supabase";

const inter = Inter({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const grades = Array.from({ length: 11 }, (_, i) => i + 1);

const CONTACT_CONFIG = {
  phoneRaw: "996771060691",
  phoneHref: "tel:+996771060691",
  smsHref: "sms:+996771060691",
  whatsappUrl: "https://wa.me/996771060691",
  telegramUrl: "https://t.me/996771060691",
  instagramUrl: "https://instagram.com/bilim-bulagy.kg",
};

const MOUNTAIN_RIGHT_IMAGE =
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1920&q=85";

const MATH_MAZE_3D_IMAGE =
  "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80";

const RELIEF_3D_IMAGE =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80";

const BOZ_UY_3D_IMAGE = "/Gemini_Generated_Image_gitp1sgitp1sgitp.png";

const FLAG_FIND_IMAGE = "/flag-find.png";

const CHEMISTRY_BRICK_IMAGE = "/chemistry-brick.png";

const BILIM_QUIZ_IMAGE = "/bilim-quiz.png";

const BILIM_BOX_IMAGE = "/bilimboks.png";

const LOGO_IMAGE = "/logoooo.png";

const CLASSES_SHOWCASE_IMAGE =
  "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=900&q=80";

const TRUE_FALSE_IMAGE =
  "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=900&q=80";

const MATH_RACE_IMAGE =
  "https://images.unsplash.com/photo-1511882150382-421056c89033?auto=format&fit=crop&w=900&q=80";

const floatingIcons = [
  { icon: "✏️", top: "42%", right: "3%", size: "text-2xl sm:text-3xl", delay: "1.2s", duration: "6s" },
  { icon: "🎓", top: "64%", left: "2%", size: "text-3xl", delay: "0.7s", duration: "7s" },
  { icon: "📐", top: "76%", right: "3%", size: "text-2xl sm:text-3xl", delay: "1.8s", duration: "5.5s" },
];

type ChatMessage = {
  id: string;
  sender: "bot" | "user";
  text: string;
};

type RegisteredUser = {
  name: string;
  email: string;
  avatarUrl?: string;
  provider: "google";
  permissionGranted: boolean;
  registeredAt: string;
};

type KnowledgeItem = {
  keys: string[];
  bodyKy: string;
  bodyRu: string;
};

const PAGE_KNOWLEDGE_BASE: KnowledgeItem[] = [
  {
    keys: ["bilim quiz", "билим квиз", "квиз", "pin", "тур", "оюнчу бети"],
    bodyKy:
      "«Bilim Quiz» — PIN код аркылуу окуучулар кошулуп, 1–3-тур боюнча суроолорго жооп берип, упай жана рейтинг топтогон интерактивдүү викторина оюну (/games/bilim-quiz).",
    bodyRu:
      "«Bilim Quiz» — интерактивная викторина с подключением по PIN-коду, выбором туров (1–3 тур), таймером и таблицей рейтинга (/games/bilim-quiz).",
  },
  {
    keys: ["боз үй", "юрт", "14 бөлүг", "14 детал", "улуттук"],
    bodyKy:
      "«3D Боз үй» — улуттук маданиятты таанытуучу интерактивдүү 3D оюн. Боз үйдүн 14 бөлүгүн туура иретте таап, 1 же 2 окуучу менен чогултууга болот (/games/boz-uy).",
    bodyRu:
      "«3D Юрта» — интерактивная 3D-игра по национальной культуре: нужно найти и установить 14 деталей юрты в правильном порядке для 1 или 2 учеников (/games/boz-uy).",
  },
  {
    keys: ["химия", "блок жаргыч", "chemistry", "brick", "химиялык"],
    bodyKy:
      "«Химиялык Блок Жаргыч» — 2 командалык интерактивдүү химия оюну: суроолорго жооп берип, шариктер жана бонустар менен блокторду жардыруу оюну (/games/chemistry-brick).",
    bodyRu:
      "«Химический Блок-Брейкер» — интерактивная командная игра по химии для 2 команд с вопросами, шариками и бонусами (/games/chemistry-brick).",
  },
  {
    keys: ["суроо-жооп", "вопрос-ответ", "рейтинг", "упай"],
    bodyKy:
      "«Кыргызча суроо-жооп» мугалимге суроолорду түзүүгө, жоопторду белгилөөгө жана упай/рейтинг эсептөөгө жардам берет (/games/kyrgyz-suroo).",
    bodyRu:
      "«Кыргызча суроо-жооп» позволяет создавать вопросы, отмечать ответы учеников и вести рейтинг очков (/games/kyrgyz-suroo).",
  },
  {
    keys: ["машина жарыш", "жарыш", "гонк", "math-race", "эки окуучу"],
    bodyKy:
      "«Математика машина жарыш» — эки окуучу мисалдарды чыгарып, жарыш жолунда мелдешкен оюн (/math-race).",
    bodyRu:
      "«Математика машина жарыш» — соревновательная игра для двух учеников, где они решают примеры на скорость и точность (/math-race).",
  },
  {
    keys: ["туура жана ката", "верно", "неверно", "пикир", "текшерүү"],
    bodyKy:
      "«Туура жана ката» — берилген пикирлердин туура же ката экенин тез аныктап, упай топтоочу оюн (/games/true-false-blitz).",
    bodyRu:
      "«Туура жана ката» — игра на проверку знаний, где нужно определять верность утверждений и набирать очки (/games/true-false-blitz).",
  },
  {
    keys: ["лабиринт", "сандар", "чисел", "дарбаза", "math-maze"],
    bodyKy:
      "«3D Сандар лабиринти» — 3D жолдо жүрүп, мисалды туура тапканда дарбаза ачылып кийинки этапка өтүүчү оюн (/games/math-maze-3d).",
    bodyRu:
      "«3D Лабиринт чисел» — 3D-игра, где ворота на следующие этапы открываются при правильном решении примеров (/games/math-maze-3d).",
  },
  {
    keys: ["география", "тоо", "өрөөн", "чоку", "ашуу", "көл", "дарыя", "рельеф", "горы", "вершин"],
    bodyKy:
      "«Тоо, өрөөн жана чокуларды тап» — 3D рельефтен чокуну, ашууну, өрөөндү, көлдү же дарыя багытын табуу оюну (/games/relief-3d).",
    bodyRu:
      "3D-игра по географии помогает находить на рельефе вершины, перевалы, долины, озёра и направления рек (/games/relief-3d).",
  },
  {
    keys: ["желек", "мамлекет", "флаг", "flag-find"],
    bodyKy:
      "«Мамлекеттин желегин тап» — мамлекеттердин желегин табууга арналган интерактивдүү оюн (/games/flag-find).",
    bodyRu:
      "«Мамлекеттин желегин тап» — интерактивная игра по определению флагов государств (/games/flag-find).",
  },
  {
    keys: ["окуу спринти", "бат окуу", "reading sprint", "ылдамдык"],
    bodyKy:
      "«Окуу спринти» — окуу ылдамдыгын жана тактыгын өлчөөчү машыктыргыч оюн (/games/reading-sprint).",
    bodyRu:
      "«Спринт чтения» — тренажёр скорости и точности чтения (/games/reading-sprint).",
  },
  {
    keys: ["билим бокс", "бокс", "boxing", "таймаш"],
    bodyKy:
      "«Билим Бокс» — эки командалык 3D бокс-викторина оюну: туура жооп бергенде атаандаштын HP азаят (/games/boxing).",
    bodyRu:
      "«Билим Бокс» — 3D бокс-викторина для двух команд: при верном ответе у соперника снижается HP (/games/boxing).",
  },
  {
    keys: ["ачд", "нвп", "курал", "тренажер", "ak47-trainer"],
    bodyKy:
      "«АЧД — 3D Курал Тренажери» — 3D курал моделдерин стандарттык иретте чачып жана чогултуучу окуу тренажери (/games/ak47-trainer).",
    bodyRu:
      "«НВП — 3D Тренажер Оружия» — учебный 3D-тренажёр по сборке и разборке моделей оружия (/games/ak47-trainer).",
  },
  {
    keys: ["класс", "7-класс", "11", "12", "ресурс", "программа"],
    bodyKy:
      "1–11-класстардын (анын ичинде 7-класс(11) жана 7-класс(12)) бөлүмдөрү «Издөө» сабынан кийин эле жайгашкан. Каалаган классты басып, ошол баскычка кире аласыз.",
    bodyRu:
      "Разделы с 1 по 11 класс (включая 7 класс(11) и 7 класс(12)) расположены сразу после поиска. Нажмите на нужный класс, чтобы перейти к материалам.",
  },
];

function getRichPageBotReply(query: string, lang: "ky" | "ru"): string {
  const q = query.toLowerCase().trim();

  if (
    q.includes("баракча") ||
    q.includes("сайт") ||
    q.includes("эмне бар") ||
    q.includes("баары") ||
    q.includes("түшүндүр") ||
    q.includes("что на странице") ||
    q.includes("обзор")
  ) {
    return lang === "ky"
      ? "Бул «Билим Булагы» платформасы. Баракчада 1–11-класстар (7-класс(11), 7-класс(12)), интерактивдүү оюндар (3D Боз үй, Кыргызча суроо-жооп, Математика машина жарыш, Туура жана ката, 3D Сандар лабиринти, 3D География, Мамлекеттин желегин тап, Химиялык Блок Жаргыч, Окуу спринти, Билим Бокс, АЧД — 3D Курал Тренажери, Bilim Quiz) жана окуу/AI бөлүмдөрү бар."
      : "Это платформа «Билим Булагы». На странице есть 1–11 классы (7 класс(11), 7 класс(12)), интерактивные игры (включая Химический Блок-Брейкер, Спринт чтения, Билим Бокс, НВП — 3D Тренажер Оружия и Bilim Quiz) и разделы материалов, тестов и AI.";
  }

  for (const item of PAGE_KNOWLEDGE_BASE) {
    if (item.keys.some((k) => q.includes(k))) {
      return lang === "ky" ? item.bodyKy : item.bodyRu;
    }
  }

  if (
    q.includes("байланыш") ||
    q.includes("номер") ||
    q.includes("чалуу") ||
    q.includes("смс") ||
    q.includes("sms") ||
    q.includes("whatsapp") ||
    q.includes("telegram") ||
    q.includes("instagram") ||
    q.includes("996771060691")
  ) {
    return lang === "ky"
      ? `Байланыш номери: ${CONTACT_CONFIG.phoneRaw}. Оң ылдыйкы бурчтагы чалуу баскычын бассаңыз Telegram, WhatsApp, Instagram жана СМС чыгат.`
      : `Номер связи: ${CONTACT_CONFIG.phoneRaw}. Нажмите кнопку связи в правом нижнем углу, чтобы открыть Telegram, WhatsApp, Instagram или СМС.`;
  }

  return lang === "ky"
    ? `«${query}» боюнча сурооңузду түшүндүм. Класстар, оюндар же платформанын бөлүмдөрү жөнүндө кененирээк сурасаңыз, толук түшүндүрүп берем.`
    : `Понял ваш вопрос по теме «${query}». Спросите подробнее о классах, играх или разделах платформы, и я подробно объясню.`;
}

function getUserInitial(user: RegisteredUser | null): string {
  const source = (user?.name || user?.email || "").trim();
  if (!source) return "К";
  return Array.from(source)[0].toUpperCase();
}

function BilimLogoIcon({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <img
      src={LOGO_IMAGE}
      alt="Билим Булагы лого"
      className={`${className} object-contain shrink-0`}
    />
  );
}

function GoogleIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.78-.07-1.53-.2-2.25H12v4.26h6.45c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1C3.25 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27A7.24 7.24 0 0 1 4.89 12c0-.79.14-1.56.38-2.27v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.27 6.63l4 3.1c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

export default function Home() {
  const [search, setSearch] = useState("");
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  // Бир жолу катталгандан кийин өмүр бою кайра катталууга сүйрөбөө
  const [regModalOpen, setRegModalOpen] = useState(false);
  const [regError, setRegError] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [registeredUser, setRegisteredUser] = useState<RegisteredUser | null>(null);

  const [gamesMenuOpen, setGamesMenuOpen] = useState(false);

  const [botOpen, setBotOpen] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const [botInput, setBotInput] = useState("");
  const [botLoading, setBotLoading] = useState(false);
  const [botMessages, setBotMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-msg",
      sender: "bot",
      text: "Саламатсызбы! Баракчадагы класстарды, оюндарды жана бөлүмдөрдү кенен түшүндүрүп бере алам. Эмне сурайсыз?",
    },
  ]);

  const { lang: contextLang, setLang: contextSetLang } = useLanguage();
  const [lang, setLocalLang] = useState<"ky" | "ru">(contextLang);

  useEffect(() => {
    setLocalLang(contextLang);
  }, [contextLang]);

  useEffect(() => {
    const onLangChange = (e: Event) => {
      const next = (e as CustomEvent<"ky" | "ru">).detail;
      if (next === "ky" || next === "ru") {
        setLocalLang(next);
      }
    };
    window.addEventListener("bilim-lang-change", onLangChange);
    return () => window.removeEventListener("bilim-lang-change", onLangChange);
  }, []);

  const handleSelectLang = (next: "ky" | "ru") => {
    setLocalLang(next);
    contextSetLang(next);
    try {
      window.localStorage.setItem("bilim_lang", next);
      window.dispatchEvent(new CustomEvent("bilim-lang-change", { detail: next }));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const savedScroll = sessionStorage.getItem("homeScrollY");
    if (savedScroll) {
      const y = parseInt(savedScroll, 10);
      sessionStorage.removeItem("homeScrollY");
      requestAnimationFrame(() => {
        window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      });
    }

    let isMounted = true;

    const syncAuthSession = async () => {
      let cachedUser: RegisteredUser | null = null;
      try {
        const savedReg = localStorage.getItem("bilim_bulagy_user");
        if (savedReg) {
          cachedUser = JSON.parse(savedReg);
          if (isMounted && cachedUser) {
            setRegisteredUser(cachedUser);
          }
        }
      } catch {
        // ignore storage errors
      }

      try {
        const { data } = await supabase.auth.getSession();
        const authUser = data.session?.user;
        if (authUser && isMounted) {
          const email = authUser.email || "";
          const name =
            (authUser.user_metadata?.full_name as string | undefined) ||
            (authUser.user_metadata?.name as string | undefined) ||
            (email ? email.split("@")[0] : "Google Колдонуучу");
          const avatarUrl =
            (authUser.user_metadata?.avatar_url as string | undefined) ||
            (authUser.user_metadata?.picture as string | undefined) ||
            cachedUser?.avatarUrl ||
            "";

          const userData: RegisteredUser = {
            name,
            email,
            avatarUrl,
            provider: "google",
            permissionGranted: true,
            registeredAt: cachedUser?.registeredAt || new Date().toISOString(),
          };
          setRegisteredUser(userData);
          try {
            localStorage.setItem("bilim_bulagy_user", JSON.stringify(userData));
          } catch {
            // ignore storage errors
          }

          await supabase.from("катталгандар").upsert(
            [
              {
                user_id: authUser.id,
                email,
                full_name: name,
                avatar_url: avatarUrl || null,
                is_paid: false,
              },
            ],
            { onConflict: "email" }
          );
        } else if (cachedUser?.email && isMounted) {
          const { data: dbRow } = await supabase
            .from("катталгандар")
            .select("email, full_name, avatar_url")
            .eq("email", cachedUser.email)
            .maybeSingle();

          if (dbRow && isMounted) {
            const restored: RegisteredUser = {
              name: dbRow.full_name || cachedUser.name,
              email: dbRow.email || cachedUser.email,
              avatarUrl: dbRow.avatar_url || cachedUser.avatarUrl || "",
              provider: "google",
              permissionGranted: true,
              registeredAt: cachedUser.registeredAt,
            };
            setRegisteredUser(restored);
            try {
              localStorage.setItem("bilim_bulagy_user", JSON.stringify(restored));
            } catch {
              // ignore storage errors
            }
          }
        }
      } catch {
        // ignore session check errors
      }
    };

    syncAuthSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user;
      if (authUser && isMounted) {
        const email = authUser.email || "";
        const name =
          (authUser.user_metadata?.full_name as string | undefined) ||
          (authUser.user_metadata?.name as string | undefined) ||
          (email ? email.split("@")[0] : "Google Колдонуучу");
        const avatarUrl =
          (authUser.user_metadata?.avatar_url as string | undefined) ||
          (authUser.user_metadata?.picture as string | undefined) ||
          "";

        const userData: RegisteredUser = {
          name,
          email,
          avatarUrl,
          provider: "google",
          permissionGranted: true,
          registeredAt: new Date().toISOString(),
        };
        setRegisteredUser(userData);
        try {
          localStorage.setItem("bilim_bulagy_user", JSON.stringify(userData));
        } catch {
          // ignore storage errors
        }
      }
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleOpenGoogleFlow = async () => {
    if (regLoading) return;
    setRegError("");
    setRegLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) {
        setRegError(error.message);
        setRegLoading(false);
      }
    } catch {
      setRegError(
        lang === "ky"
          ? "Google менен кирүүдө ката кетти. Кайра аракет кылыңыз."
          : "Ошибка входа через Google. Попробуйте ещё раз."
      );
      setRegLoading(false);
    }
  };

  useEffect(() => {
    if (!regModalOpen || registeredUser) return;
    const timer = setTimeout(() => {
      handleOpenGoogleFlow();
    }, 650);
    return () => clearTimeout(timer);
  }, [regModalOpen, registeredUser]);

  const handleLogoutRegister = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore sign out error
    }
    try {
      localStorage.removeItem("bilim_bulagy_user");
    } catch {
      // ignore storage errors
    }
    setRegisteredUser(null);
    setRegError("");
    setRegLoading(false);
  };

  const saveScrollPosition = (sourceSlug?: string) => {
    sessionStorage.setItem("homeScrollY", String(window.scrollY));
    if (sourceSlug) {
      sessionStorage.setItem("homeReturnTarget", sourceSlug);
    }
  };

  const handleBellClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!registeredUser) {
      setRegModalOpen(true);
      return;
    }
    saveScrollPosition("ai");
    window.location.href = "/ai";
  };

  const handleBotSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = botInput.trim();
    if (!trimmed || botLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };

    setBotMessages((prev) => [...prev, userMsg]);
    setBotInput("");
    setBotLoading(true);

    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          prompt: `Баракча: Билим Булагы (1-11-класстар, 3D Боз үй, Кыргызча суроо-жооп, Математика машина жарыш, Туура жана ката, 3D Сандар лабиринти, 3D География, Мамлекеттин желегин тап, Химиялык Блок Жаргыч, Окуу спринти, Билим Бокс, АЧД — 3D Курал Тренажери, Bilim Quiz).\nСуроо: ${trimmed}`,
          lang,
          detailed: true,
        }),
      });

      let replyText = "";
      if (res.ok) {
        const data = await res.json();
        replyText =
          data?.reply ||
          data?.response ||
          data?.message ||
          data?.answer ||
          "";
      }

      if (!replyText) {
        replyText = getRichPageBotReply(trimmed, lang);
      }

      setBotMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          sender: "bot",
          text: replyText,
        },
      ]);
    } catch {
      setBotMessages((prev) => [
        ...prev,
        {
          id: `b-err-${Date.now() + 1}`,
          sender: "bot",
          text: getRichPageBotReply(trimmed, lang),
        },
      ]);
    } finally {
      setBotLoading(false);
    }
  };

  const cleanQuery = search.toLowerCase().trim();
  const isSearching = cleanQuery.length > 0;

  const matchesQuery = (...texts: (string | undefined)[]) => {
    if (!cleanQuery) return true;
    return texts.some((text) => text && text.toLowerCase().includes(cleanQuery));
  };

  const getGradeLabel = (grade: number) => {
    if (grade === 6) {
      return lang === "ky" ? "7-класс(11)" : "7 класс(11)";
    }
    if (grade === 7) {
      return lang === "ky" ? "7-класс(12)" : "7 класс(12)";
    }
    return lang === "ky" ? `${grade}-класс` : `${grade} класс`;
  };

  const getGradeHref = (grade: number) => {
    if (grade === 6) return `/class/${encodeURIComponent("7-класс(11)")}`;
    if (grade === 7) return `/class/${encodeURIComponent("7-класс(12)")}`;
    return `/class/${grade}`;
  };

  const filteredGrades = grades.filter((grade) => {
    if (!cleanQuery) return true;
    const label = getGradeLabel(grade).toLowerCase();
    const plainLabel = (lang === "ky" ? `${grade}-класс` : `${grade} класс`).toLowerCase();
    return (
      `${grade}`.includes(cleanQuery) ||
      label.includes(cleanQuery) ||
      plainLabel.includes(cleanQuery)
    );
  });

  const interactiveGames =
    lang === "ky"
      ? [
          {
            slug: "boz-uy",
            tag: "УЛУТТУК 3D ОЮН",
            title: "3D Боз үй",
            desc: "Боз үйдүн 14 бөлүгүн туура иретте таап, 1 же 2 окуучу менен жарышып чогултуңуз.",
            badge: "🏕️",
            href: "/games/boz-uy",
            image: BOZ_UY_3D_IMAGE,
          },
          {
            slug: "kyrgyz-suroo",
            tag: "СУРОО-ЖООП",
            title: "Кыргызча суроо-жооп",
            desc: "Суроолорду түзүп, окуучулардын жоопторун белгилеп, упай жана рейтинг топтоңуз.",
            badge: "❓",
            href: "/games/kyrgyz-suroo",
            image: "",
          },
          {
            slug: "math-race",
            tag: "ТЕСТ ЖАНА ТАПШЫРМА",
            title: "Математика машина жарыш",
            desc: "Эки окуучу мисалдарды чыгарып, машина жарышында мелдешет.",
            badge: "🏎️",
            href: "/math-race",
            image: MATH_RACE_IMAGE,
          },
          {
            slug: "true-false-blitz",
            tag: "ТЕКШЕРҮҮ ОЮНУ",
            title: "Туура жана ката",
            desc: "Берилген пикирлердин туура же ката экенин бат аныктап, упай топтоңуз.",
            badge: "✅",
            href: "/games/true-false-blitz",
            image: TRUE_FALSE_IMAGE,
          },
          {
            slug: "math-maze-3d",
            tag: "3D ОЮН • МАТЕМАТИКА",
            title: "3D Сандар лабиринти",
            desc: "3D жолдо алдыга жүрүп, мисалды туура тапсаңыз дарбаза ачылып кийинки этапка өтөсүз.",
            badge: "🧊",
            href: "/games/math-maze-3d",
            image: MATH_MAZE_3D_IMAGE,
          },
          {
            slug: "relief-3d",
            tag: "3D ОЮН • ГЕОГРАФИЯ",
            title: "Тоо, өрөөн жана чокуларды тап",
            desc: "3D ландшафтта чокуну, ашууну, өрөөндү, көлдү же дарыя багытын таап, упай топтоңуз.",
            badge: "🏔️",
            href: "/games/relief-3d",
            image: RELIEF_3D_IMAGE,
          },
          {
            slug: "flag-find",
            tag: "ГЕОГРАФИЯ • ОЮН",
            title: "Мамлекеттин желегин тап",
            desc: "Мамлекеттердин желегин таап, упай топтоңуз.",
            badge: "🚩",
            href: "/games/flag-find",
            image: FLAG_FIND_IMAGE,
          },
          {
            slug: "chemistry-brick",
            tag: "ХИМИЯ • ОЮН",
            title: "Химиялык Блок Жаргыч",
            desc: "2 командалык интерактивдик химия оюну: суроолорго жооп берип, блокторду жарыңыз.",
            badge: "🧪",
            href: "/games/chemistry-brick",
            image: CHEMISTRY_BRICK_IMAGE,
          },
          {
            slug: "reading-sprint",
            tag: "ОКУУ • ОЮН",
            title: "Окуу спринти",
            desc: "Окуу ылдамдыгын жана тактыгын өлчөөчү машыктыргыч.",
            badge: "📖",
            href: "/games/reading-sprint",
            image: "",
          },
          {
            slug: "boxing",
            tag: "3D БОКС • ОЮН",
            title: "Билим Бокс",
            desc: "Эки командалык 3D бокс-викторина: туура жооп бергенде атаандаштын HP азаят.",
            badge: "🥊",
            href: "/games/boxing",
            image: BILIM_BOX_IMAGE,
          },
          {
            slug: "ak47-trainer",
            tag: "АЧД • 3D ОЮН",
            title: "АЧД — 3D Курал Тренажери",
            desc: "3D курал моделдерин стандарттык иретте чачып жана чогултуучу окуу тренажери.",
            badge: "🎯",
            href: "/games/ak47-trainer",
            image: "",
          },
        ]
      : [
          {
            slug: "boz-uy",
            tag: "НАРОДНАЯ 3D ИГРА",
            title: "3D Юрта",
            desc: "Найдите и установите 14 деталей юрты в правильном порядке для 1 или 2 учеников.",
            badge: "🏕️",
            href: "/games/boz-uy",
            image: BOZ_UY_3D_IMAGE,
          },
          {
            slug: "kyrgyz-suroo",
            tag: "ВОПРОС-ОТВЕТ",
            title: "Кыргызча суроо-жооп",
            desc: "Создавайте вопросы, отмечайте ответы учеников и ведите рейтинг очков.",
            badge: "❓",
            href: "/games/kyrgyz-suroo",
            image: "",
          },
          {
            slug: "math-race",
            tag: "ТЕСТЫ И ЗАДАНИЯ",
            title: "Математика машина жарыш",
            desc: "Два ученика решают примеры и соревнуются в гонке.",
            badge: "🏎️",
            href: "/math-race",
            image: MATH_RACE_IMAGE,
          },
          {
            slug: "true-false-blitz",
            tag: "ИГРА НА ПРОВЕРКУ",
            title: "Туура жана ката",
            desc: "Определяйте, верно или неверно утверждение, и набирайте очки.",
            badge: "✅",
            href: "/games/true-false-blitz",
            image: TRUE_FALSE_IMAGE,
          },
          {
            slug: "math-maze-3d",
            tag: "3D ИГРА • МАТЕМАТИКА",
            title: "3D Лабиринт чисел",
            desc: "Продвигайтесь по 3D-трассе и открывайте ворота, правильно решая примеры.",
            badge: "🧊",
            href: "/games/math-maze-3d",
            image: MATH_MAZE_3D_IMAGE,
          },
          {
            slug: "relief-3d",
            tag: "3D ИГРА • ГЕОГРАФИЯ",
            title: "Найди горы, долины и вершины",
            desc: "Находите на 3D-рельефе вершины, перевалы, долины, озёра и направления рек.",
            badge: "🏔️",
            href: "/games/relief-3d",
            image: RELIEF_3D_IMAGE,
          },
          {
            slug: "flag-find",
            tag: "ГЕОГРАФИЯ • ИГРА",
            title: "Мамлекеттин желегин тап",
            desc: "Найдите флаги государств и набирайте очки.",
            badge: "🚩",
            href: "/games/flag-find",
            image: FLAG_FIND_IMAGE,
          },
          {
            slug: "chemistry-brick",
            tag: "ХИМИЯ • ИГРА",
            title: "Химический Блок-Брейкер",
            desc: "Интерактивная командная игра по химии: отвечайте на вопросы и разбивайте блоки.",
            badge: "🧪",
            href: "/games/chemistry-brick",
            image: CHEMISTRY_BRICK_IMAGE,
          },
          {
            slug: "reading-sprint",
            tag: "ЧТЕНИЕ • ИГРА",
            title: "Спринт чтения",
            desc: "Тренажёр скорости и точности чтения.",
            badge: "📖",
            href: "/games/reading-sprint",
            image: "",
          },
          {
            slug: "boxing",
            tag: "3D БОКС • ИГРА",
            title: "Билим Бокс",
            desc: "3D бокс-викторина для двух команд: при верном ответе у соперника снижается HP.",
            badge: "🥊",
            href: "/games/boxing",
            image: BILIM_BOX_IMAGE,
          },
          {
            slug: "ak47-trainer",
            tag: "НВП • 3D ИГРА",
            title: "НВП — 3D Тренажер Оружия",
            desc: "Учебный 3D-тренажёр по сборке и разборке моделей оружия.",
            badge: "🎯",
            href: "/games/ak47-trainer",
            image: "",
          },
        ];

  const heroShowcaseSlides =
    lang === "ky"
      ? [
          {
            id: "slide-boz-uy",
            slug: "boz-uy",
            badge: "🏕️",
            category: "УЛУТТУК 3D",
            title: "3D Боз үй",
            image: BOZ_UY_3D_IMAGE,
            href: "/games/boz-uy",
          },
          {
            id: "slide-bilim-quiz",
            slug: "bilim-quiz",
            badge: "🧠",
            category: "ВИКТОРИНА",
            title: "Bilim Quiz",
            image: BILIM_QUIZ_IMAGE,
            href: "/games/bilim-quiz",
          },
          {
            id: "slide-boxing",
            slug: "boxing",
            badge: "🥊",
            category: "3D БОКС",
            title: "Билим Бокс",
            image: BILIM_BOX_IMAGE,
            href: "/games/boxing",
          },
          {
            id: "slide-classes",
            slug: "hero-classes",
            badge: "🎓",
            category: "КЛАССТАР",
            title: "1–11-класстар",
            image: CLASSES_SHOWCASE_IMAGE,
            href: "#classes",
          },
          {
            id: "slide-math-race",
            slug: "math-race",
            badge: "🏎️",
            category: "ЖАРЫШ ОЮНУ",
            title: "Машина жарыш",
            image: MATH_RACE_IMAGE,
            href: "/math-race",
          },
          {
            id: "slide-math-maze",
            slug: "math-maze-3d",
            badge: "🧊",
            category: "3D МАТЕМАТИКА",
            title: "3D Сандар лабиринти",
            image: MATH_MAZE_3D_IMAGE,
            href: "/games/math-maze-3d",
          },
          {
            id: "slide-relief",
            slug: "relief-3d",
            badge: "🏔️",
            category: "3D ГЕОГРАФИЯ",
            title: "Тоо жана чокулар",
            image: RELIEF_3D_IMAGE,
            href: "/games/relief-3d",
          },
          {
            id: "slide-true-false",
            slug: "true-false-blitz",
            badge: "✅",
            category: "ТЕКШЕРҮҮ",
            title: "Туура жана ката",
            image: TRUE_FALSE_IMAGE,
            href: "/games/true-false-blitz",
          },
          {
            id: "slide-chemistry-brick",
            slug: "chemistry-brick",
            badge: "🧪",
            category: "ХИМИЯ ОЮНУ",
            title: "Химиялык Блок Жаргыч",
            image: CHEMISTRY_BRICK_IMAGE,
            href: "/games/chemistry-brick",
          },
        ]
      : [
          {
            id: "slide-boz-uy",
            slug: "boz-uy",
            badge: "🏕️",
            category: "НАРОДНАЯ 3D",
            title: "3D Юрта",
            image: BOZ_UY_3D_IMAGE,
            href: "/games/boz-uy",
          },
          {
            id: "slide-bilim-quiz",
            slug: "bilim-quiz",
            badge: "🧠",
            category: "ВИКТОРИНА",
            title: "Bilim Quiz",
            image: BILIM_QUIZ_IMAGE,
            href: "/games/bilim-quiz",
          },
          {
            id: "slide-boxing",
            slug: "boxing",
            badge: "🥊",
            category: "3D БОКС",
            title: "Билим Бокс",
            image: BILIM_BOX_IMAGE,
            href: "/games/boxing",
          },
          {
            id: "slide-classes",
            slug: "hero-classes",
            badge: "🎓",
            category: "КЛАССЫ",
            title: "1–11 классы",
            image: CLASSES_SHOWCASE_IMAGE,
            href: "#classes",
          },
          {
            id: "slide-math-race",
            slug: "math-race",
            badge: "🏎️",
            category: "ГОНКА",
            title: "Машина жарыш",
            image: MATH_RACE_IMAGE,
            href: "/math-race",
          },
          {
            id: "slide-math-maze",
            slug: "math-maze-3d",
            badge: "🧊",
            category: "3D МАТЕМАТИКА",
            title: "3D Лабиринт чисел",
            image: MATH_MAZE_3D_IMAGE,
            href: "/games/math-maze-3d",
          },
          {
            id: "slide-relief",
            slug: "relief-3d",
            badge: "🏔️",
            category: "3D ГЕОГРАФИЯ",
            title: "Горы и вершины",
            image: RELIEF_3D_IMAGE,
            href: "/games/relief-3d",
          },
          {
            id: "slide-true-false",
            slug: "true-false-blitz",
            badge: "✅",
            category: "ПРОВЕРКА",
            title: "Туура жана ката",
            image: TRUE_FALSE_IMAGE,
            href: "/games/true-false-blitz",
          },
          {
            id: "slide-chemistry-brick",
            slug: "chemistry-brick",
            badge: "🧪",
            category: "ХИМИЯ ИГРА",
            title: "Химический Блок-Брейкер",
            image: CHEMISTRY_BRICK_IMAGE,
            href: "/games/chemistry-brick",
          },
        ];

  useEffect(() => {
    if (heroPaused) return;
    const timer = setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % heroShowcaseSlides.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [heroPaused, heroShowcaseSlides.length]);

  const topThreeCards = Array.from({ length: 3 }, (_, idx) => {
    const item = heroShowcaseSlides[(heroSlideIdx + idx) % heroShowcaseSlides.length];
    return { ...item, slot: `top-${idx}` };
  });

  const bottomTwoCards = Array.from({ length: 2 }, (_, idx) => {
    const item = heroShowcaseSlides[(heroSlideIdx + 3 + idx) % heroShowcaseSlides.length];
    return { ...item, slot: `bottom-${idx}` };
  });

  const sideLessonGuide =
    lang === "ky"
      ? {
          badge: "САБАК ПЛАНДАРЫ ЖАНА...",
          title: "Интерактивдүү тапшырмалар",
          desc: "Класстар жана темалар боюнча даяр пландар, тесттер жана оюндар менен сабакты кызыктуу өтүңүз.",
          cta: "Материалдар →",
          href: "/class/9",
        }
      : {
          badge: "ПЛАНЫ УРОКОВ И...",
          title: "Интерактивные задания",
          desc: "Проводите уроки увлекательно с готовыми планами, тестами и играми по классам и темам.",
          cta: "Материалы →",
          href: "/class/9",
        };

  const bottomFourCards =
    lang === "ky"
      ? [
          {
            icon: "📄",
            title: "Методикалык материалдар",
            desc: "Сабак пландары жана окуу колдонмолору.",
            href: "/class/9",
            image: "",
            bg: "bg-[#edf2fa] hover:bg-[#e3ecfa] border-blue-200/70",
            iconColor: "text-blue-700",
          },
          {
            icon: "🧠",
            title: "Bilim Quiz",
            desc: "PIN код менен турлар боюнча интерактивдүү викторина оюну.",
            href: "/games/bilim-quiz",
            image: BILIM_QUIZ_IMAGE,
            bg: "bg-[#fdf3ea] hover:bg-[#fbe9d9] border-orange-200/70",
            iconColor: "text-blue-700",
          },
          {
            icon: "☑️",
            title: "Тесттер жана тапшырмалар",
            desc: "Интерактивдүү оюндар жана текшерүүлөр.",
            href: "/games",
            image: "",
            bg: "bg-[#eef4fc] hover:bg-[#e2ecfa] border-sky-200/70",
            iconColor: "text-blue-700",
          },
          {
            icon: "📊",
            title: "Аналитика жана отчеттор",
            desc: "AI жардамчы жана окуу көрсөткүчтөрү.",
            href: "/ai",
            image: "",
            bg: "bg-[#eef2fa] hover:bg-[#e2e8f8] border-indigo-200/70",
            iconColor: "text-blue-700",
          },
        ]
      : [
          {
            icon: "📄",
            title: "Методические материалы",
            desc: "Поурочные планы и учебные пособия.",
            href: "/class/9",
            image: "",
            bg: "bg-[#edf2fa] hover:bg-[#e3ecfa] border-blue-200/70",
            iconColor: "text-blue-700",
          },
          {
            icon: "🧠",
            title: "Bilim Quiz",
            desc: "Интерактивная викторина по турам с подключением по PIN-коду.",
            href: "/games/bilim-quiz",
            image: BILIM_QUIZ_IMAGE,
            bg: "bg-[#fdf3ea] hover:bg-[#fbe9d9] border-orange-200/70",
            iconColor: "text-blue-700",
          },
          {
            icon: "☑️",
            title: "Тесты и задания",
            desc: "Интерактивные игры и проверки.",
            href: "/games",
            image: "",
            bg: "bg-[#eef4fc] hover:bg-[#e2ecfa] border-sky-200/70",
            iconColor: "text-blue-700",
          },
          {
            icon: "📊",
            title: "Аналитика и отчёты",
            desc: "AI-помощник и учебные показатели.",
            href: "/ai",
            image: "",
            bg: "bg-[#eef2fa] hover:bg-[#e2e8f8] border-indigo-200/70",
            iconColor: "text-blue-700",
          },
        ];

  const extraTools =
    lang === "ky"
      ? [
          {
            icon: "🤖",
            title: "Жасалма интеллект",
            desc: "Билим берүү үчүн AI куралдары.",
            href: "/ai",
          },
          {
            icon: "🖼️",
            title: "Көргөзмө материалдар",
            desc: "Сүрөттөр жана визуалдык каражаттар.",
            href: "/class/9",
          },
          {
            icon: "📝",
            title: "Конспекттер",
            desc: "Темалар боюнча окуу материалдары.",
            href: "#classes",
          },
        ]
      : [
          {
            icon: "🤖",
            title: "Искусственный интеллект",
            desc: "AI-инструменты для обучения.",
            href: "/ai",
          },
          {
            icon: "🖼️",
            title: "Наглядные материалы",
            desc: "Иллюстрации и визуальные пособия.",
            href: "/class/9",
          },
          {
            icon: "📝",
            title: "Конспекты",
            desc: "Учебные материалы по темам.",
            href: "#classes",
          },
        ];

  const filteredGames = interactiveGames.filter((game) =>
    matchesQuery(game.title, game.tag, game.desc, game.slug)
  );

  const showSideGuide =
    !isSearching ||
    matchesQuery(sideLessonGuide.badge, sideLessonGuide.title, sideLessonGuide.desc);

  const filteredBottomCards = bottomFourCards.filter((card) =>
    matchesQuery(card.title, card.desc)
  );

  const filteredExtraTools = extraTools.filter((tool) =>
    matchesQuery(tool.title, tool.desc)
  );

  const searchResults = [
    ...filteredGrades.map((grade) => ({
      id: `grade-${grade}`,
      category: lang === "ky" ? "Класс" : "Класс",
      icon: "🎓",
      title: getGradeLabel(grade),
      desc:
        lang === "ky"
          ? `${getGradeLabel(grade)} боюнча окуу материалдары жана сабактар.`
          : `Учебные материалы и уроки для ${getGradeLabel(grade)}.`,
      href: getGradeHref(grade),
    })),
    ...filteredGames.map((game) => ({
      id: `game-${game.slug}`,
      category: lang === "ky" ? "Интерактивдүү оюн" : "Интерактивная игра",
      icon: game.badge,
      title: game.title,
      desc: game.desc,
      href: game.href,
    })),
    ...filteredBottomCards.map((card) => ({
      id: `bottom-${card.title}`,
      category: lang === "ky" ? "Бөлүм" : "Раздел",
      icon: card.icon,
      title: card.title,
      desc: card.desc,
      href: card.href,
    })),
    ...filteredExtraTools.map((tool) => ({
      id: `tool-${tool.title}`,
      category: lang === "ky" ? "Курал" : "Инструмент",
      icon: tool.icon,
      title: tool.title,
      desc: tool.desc,
      href: tool.href,
    })),
  ];

  const dropdownGames = [
    ...interactiveGames.slice(0, 9),
    {
      slug: "bilim-quiz",
      tag: lang === "ky" ? "ВИКТОРИНА" : "ВИКТОРИНА",
      title: "Bilim Quiz",
      desc: "",
      badge: "🧠",
      href: "/games/bilim-quiz",
      image: BILIM_QUIZ_IMAGE,
    },
    interactiveGames[9],
    interactiveGames[10],
  ];

  const dropdownCategories =
    lang === "ky"
      ? [
          { title: "3D оюндар", count: "3", href: "/games/boz-uy", icon: "🧊" },
          { title: "Викториналар", count: "2", href: "/games/bilim-quiz", icon: "🧠" },
          { title: "Математика", count: "2", href: "/math-race", icon: "🏎️" },
          { title: "География", count: "2", href: "/games/relief-3d", icon: "🏔️" },
          { title: "Окуу жана тил", count: "1", href: "/games/reading-sprint", icon: "📖" },
        ]
      : [
          { title: "3D игры", count: "3", href: "/games/boz-uy", icon: "🧊" },
          { title: "Викторины", count: "2", href: "/games/bilim-quiz", icon: "🧠" },
          { title: "Математика", count: "2", href: "/math-race", icon: "🏎️" },
          { title: "География", count: "2", href: "/games/relief-3d", icon: "🏔️" },
          { title: "Чтение и язык", count: "1", href: "/games/reading-sprint", icon: "📖" },
        ];

  const dropdownMore =
    lang === "ky"
      ? [
          { title: "Бардык оюндар", href: "/games", badge: "БАары", icon: "🎮" },
          { title: "AI жардамчы", href: "/ai", badge: "AI", icon: "🤖" },
          { title: "Сабак пландары", href: "/class/9", badge: "9-кл", icon: "📄" },
        ]
      : [
          { title: "Все игры", href: "/games", badge: "ВСЕ", icon: "🎮" },
          { title: "AI помощник", href: "/ai", badge: "AI", icon: "🤖" },
          { title: "Планы уроков", href: "/class/9", badge: "9-кл", icon: "📄" },
        ];

  return (
    <main
      id="top"
      className={`${inter.className} relative min-h-screen w-full overflow-x-clip bg-[#f4f7fc] text-slate-800`}
    >
      <style jsx>{`
        @keyframes floatSlow {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-10px) rotate(5deg);
          }
        }
        @keyframes portraitSway {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(-0.8deg);
          }
          25% {
            transform: translateX(3.5px) translateY(-2.5px) rotate(0.85deg);
          }
          50% {
            transform: translateX(0px) translateY(2px) rotate(-0.5deg);
          }
          75% {
            transform: translateX(-3.5px) translateY(-2px) rotate(0.75deg);
          }
        }
        @keyframes popSwap {
          0% {
            opacity: 0.35;
            transform: scale(0.92);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-float-slow {
          animation-name: floatSlow;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        .animate-portrait-sway {
          animation: portraitSway 4.2s ease-in-out infinite;
          transform-origin: top center;
        }
        .animate-pop-swap {
          animation: popSwap 0.4s cubic-bezier(0.22, 1, 0.36, 1);
        }
      `}</style>

      <div className="pointer-events-none hidden md:block fixed inset-0 z-0 overflow-hidden">
        {floatingIcons.map((item, idx) => (
          <div
            key={idx}
            style={{
              top: item.top,
              left: item.left,
              right: item.right,
              animationDelay: item.delay,
              animationDuration: item.duration,
            }}
            className={`animate-float-slow absolute ${item.size} opacity-15 select-none`}
          >
            {item.icon}
          </div>
        ))}
      </div>

      {/* ОҢОЙ GOOGLE АРКЫЛУУ КИРҮҮ / КАТТОО ТЕРЕЗЕСИ */}
      {regModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BilimLogoIcon className="w-7 h-6" />
                <span className="text-sm font-extrabold text-[#123272]">
                  Билим Булагы
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRegModalOpen(false);
                  setRegError("");
                  setRegLoading(false);
                }}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2 py-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="Закрыть"
              >
                ✕
              </button>
            </div>

            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#eef4ff] border border-blue-200 flex items-center justify-center">
                <BilimLogoIcon className="w-8 h-7" />
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ky" ? "Кош келиңиздер" : "Добро пожаловать"}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {registeredUser
                    ? lang === "ky"
                      ? "Сиз мурунтан катталгансыз"
                      : "Вы уже зарегистрированы"
                    : lang === "ky"
                    ? "Google аккаунтуңуз менен кирүүгө өтүүдө..."
                    : "Переход ко входу через аккаунт Google..."}
                </p>
              </div>

              {registeredUser ? (
                <>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs text-emerald-800 font-semibold space-y-0.5">
                    <div>✓ {registeredUser.name}</div>
                    <div className="text-[11px] font-normal">{registeredUser.email}</div>
                  </div>
                  <div className="pt-1 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={handleLogoutRegister}
                      className="text-xs font-bold text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      {lang === "ky" ? "Аккаунттан чыгуу" : "Выйти из аккаунта"}
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenGoogleFlow}
                  disabled={regLoading}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-2xs transition cursor-pointer disabled:opacity-60"
                >
                  <GoogleIcon className="w-4 h-4 shrink-0" />
                  <span>
                    {regLoading
                      ? lang === "ky"
                        ? "Google баракчасына өтүүдө..."
                        : "Переход в Google..."
                      : lang === "ky"
                      ? "Google аркылуу кирүү"
                      : "Войти через Google"}
                  </span>
                </button>
              )}

              {regError && (
                <div className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {regError}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ОҢ ЫЛДЫЙКЫ БУРЧТАГЫ ВИДЖЕТ (ак фонсуз, бот солдо, чалуу оңдо) */}
      <div className="fixed right-3 sm:right-5 bottom-3 sm:bottom-5 z-40 flex flex-col items-end gap-2.5">
        {botOpen && (
          <div className="w-80 sm:w-96 rounded-xl bg-white border border-slate-300 shadow-2xl overflow-hidden flex flex-col max-h-[420px]">
            <div className="bg-[#0f275c] text-white px-4 py-2.5 flex items-center justify-between gap-2 border-b border-blue-900">
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold tracking-tight truncate">
                  {lang === "ky"
                    ? "Билим Булагы • Кеңешчи Бот"
                    : "Билим Булагы • Бот-консультант"}
                </div>
                <div className="text-[10px] text-amber-300 font-semibold truncate">
                  {lang === "ky"
                    ? "Баракчадагы бардык бөлүмдөр боюнча түшүндүрөт"
                    : "Подробно объясняет все разделы страницы"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBotOpen(false)}
                className="text-white/80 hover:text-white text-xs font-bold px-2 py-1 rounded-md hover:bg-white/10 cursor-pointer"
                aria-label="Закрыть бот"
              >
                ✕
              </button>
            </div>

            <div className="p-3 space-y-2.5 overflow-y-auto flex-1 bg-slate-50 text-xs whitespace-pre-line">
              {botMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3 py-2 leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-[#0f275c] text-white font-medium shadow-sm"
                        : "bg-white text-slate-800 border border-slate-200 shadow-sm"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {botLoading && (
                <div className="text-[11px] text-slate-500 italic px-1">
                  {lang === "ky" ? "Кеңешчи жооп даярдап жатат..." : "Готовлю подробный ответ..."}
                </div>
              )}
            </div>

            <form
              onSubmit={handleBotSend}
              className="p-2 bg-white border-t border-slate-200 flex items-center gap-1.5"
            >
              <input
                type="text"
                value={botInput}
                onChange={(e) => setBotInput(e.target.value)}
                placeholder={
                  lang === "ky"
                    ? "Оюн, класс же бөлүм жөнүндө сураңыз..."
                    : "Спросите об игре, классе или разделе..."
                }
                className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-lg outline-none focus:border-[#0f275c] text-slate-900 placeholder-slate-400"
              />
              <button
                type="submit"
                disabled={botLoading}
                className="px-3.5 py-1.5 rounded-lg bg-[#0f275c] hover:bg-blue-900 text-white font-bold text-xs cursor-pointer shrink-0 transition"
              >
                {lang === "ky" ? "Жиберүү" : "Отправить"}
              </button>
            </form>
          </div>
        )}

        {contactsOpen && (
          <div className="flex flex-col items-end gap-1.5">
            <a
              href={CONTACT_CONFIG.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#0f275c] hover:bg-blue-900 text-white text-xs font-bold border border-blue-800 shadow-lg flex items-center gap-2 transition"
            >
              <span>✈️</span>
              <span>Telegram</span>
            </a>

            <a
              href={CONTACT_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#0f275c] hover:bg-blue-900 text-white text-xs font-bold border border-blue-800 shadow-lg flex items-center gap-2 transition"
            >
              <span>💬</span>
              <span>WhatsApp</span>
            </a>

            <a
              href={CONTACT_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#0f275c] hover:bg-blue-900 text-white text-xs font-bold border border-blue-800 shadow-lg flex items-center gap-2 transition"
            >
              <span>📷</span>
              <span>Instagram</span>
            </a>

            <a
              href={CONTACT_CONFIG.smsHref}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border border-amber-500 shadow-lg flex items-center gap-2 transition"
            >
              <span>✉️</span>
              <span>{lang === "ky" ? "СМС" : "СМС"}</span>
            </a>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setBotOpen((prev) => !prev)}
            title={lang === "ky" ? "Бот" : "Бот"}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#0f275c] hover:bg-blue-900 text-amber-300 border border-blue-800 shadow-xl flex items-center justify-center text-lg sm:text-xl transition cursor-pointer"
          >
            🤖
          </button>

          <button
            type="button"
            onClick={() => setContactsOpen((prev) => !prev)}
            title={lang === "ky" ? "Чалуу жана байланыш" : "Звонок и связь"}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-500 shadow-xl flex items-center justify-center text-lg sm:text-xl transition cursor-pointer"
          >
            📞
          </button>
        </div>
      </div>

      {/* Шапка */}
      <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="w-full px-2.5 sm:px-6 lg:px-10 h-12 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4">
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2 group shrink-0">
            <BilimLogoIcon className="w-7 h-6 sm:w-11 sm:h-10 group-hover:scale-105 transition-transform shrink-0" />
            <div className="leading-tight">
              <div className="text-[12px] sm:text-[19px] font-extrabold text-[#123272] tracking-tight whitespace-nowrap">
                Билим Булагы
              </div>
              <div className="hidden sm:block text-[11px] font-medium text-slate-500 truncate">
                {lang === "ky"
                  ? "Мугалимдер платформасы"
                  : "Платформа для учителей"}
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-3 lg:gap-5 text-[12px] lg:text-[13px] font-bold text-slate-700">
            <a
              href="#top"
              className="px-3 py-1.5 rounded-lg bg-[#eef4ff] text-[#15459c] font-extrabold flex items-center gap-1.5 shrink-0"
            >
              <span>🏠</span>
              <span>{lang === "ky" ? "Башкы бет" : "Главная"}</span>
            </a>
            <a
              href="#classes"
              className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-[#15459c] transition shrink-0"
            >
              {lang === "ky" ? "Ресурстар" : "Ресурсы"}
            </a>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setGamesMenuOpen((prev) => !prev)}
                className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-[#15459c] transition shrink-0 flex items-center gap-1 cursor-pointer"
              >
                <span>{lang === "ky" ? "Оюндар" : "Игры"}</span>
                <span className="text-[10px]">{gamesMenuOpen ? "▴" : "▾"}</span>
              </button>

              {gamesMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setGamesMenuOpen(false)}
                  />
                  <div className="fixed left-1/2 -translate-x-1/2 top-16 z-40 w-[min(94vw,980px)] rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 sm:p-5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-left">
                      <div className="md:col-span-6">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                          {lang === "ky" ? "ОЮНДАР" : "ИГРЫ"}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[340px] overflow-y-auto pr-1">
                          {dropdownGames.map((g) => (
                            <Link
                              key={g.slug}
                              href={g.href}
                              onClick={() => {
                                setGamesMenuOpen(false);
                                saveScrollPosition(`menu-${g.slug}`);
                              }}
                              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 hover:bg-blue-50 transition group"
                            >
                              <span className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-sm shrink-0">
                                {g.badge}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-slate-900 group-hover:text-blue-700 truncate">
                                    {g.title}
                                  </span>
                                  {g.slug === "reading-sprint" && (
                                    <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white shrink-0">
                                      {lang === "ky" ? "ЖАҢЫ" : "НОВЫЙ"}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>

                      <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                          {lang === "ky" ? "КАТЕГОРИЯЛАР" : "КАТЕГОРИИ"}
                        </div>
                        <div className="space-y-1">
                          {dropdownCategories.map((cat) => (
                            <Link
                              key={cat.title}
                              href={cat.href}
                              onClick={() => {
                                setGamesMenuOpen(false);
                                saveScrollPosition(`cat-${cat.title}`);
                              }}
                              className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span>{cat.icon}</span>
                                <span className="truncate">{cat.title}</span>
                              </span>
                              <span className="text-[11px] text-slate-400 font-semibold">
                                {cat.count}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>

                      <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                          {lang === "ky" ? "ДАГЫ" : "ЕЩЁ"}
                        </div>
                        <div className="space-y-1.5">
                          {dropdownMore.map((item) => (
                            <Link
                              key={item.title}
                              href={item.href}
                              onClick={() => {
                                setGamesMenuOpen(false);
                                saveScrollPosition(`more-${item.title}`);
                              }}
                              className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span>{item.icon}</span>
                                <span className="truncate">{item.title}</span>
                              </span>
                              <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white shrink-0">
                                {item.badge}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            <a
              href="#interactive-games"
              className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-[#15459c] transition shrink-0"
            >
              {lang === "ky" ? "Интерактивдүү оюндар" : "Интерактивные игры"}
            </a>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setRegModalOpen(true)}
              title={registeredUser ? registeredUser.name : undefined}
              className={`px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-xs font-extrabold active:scale-95 transition cursor-pointer whitespace-nowrap border max-w-[82px] sm:max-w-none truncate ${
                registeredUser
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                  : "bg-[#fbbf24] border-amber-400 text-slate-950 hover:bg-amber-400"
              }`}
            >
              {registeredUser ? (
                <>
                  <span className="sm:hidden">✓ {registeredUser.name.split(" ")[0]}</span>
                  <span className="hidden sm:inline">✓ {registeredUser.name}</span>
                </>
              ) : lang === "ky" ? (
                "Каттоо"
              ) : (
                "Регистрация"
              )}
            </button>

            <div
              className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[9px] sm:text-xs font-extrabold shadow-2xs shrink-0"
              title={lang === "ky" ? "Русский язык" : "Кыргыз тили"}
            >
              <button
                type="button"
                onClick={() => handleSelectLang("ky")}
                className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg transition cursor-pointer whitespace-nowrap ${
                  lang === "ky"
                    ? "bg-[#123272] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                КЫР
              </button>
              <button
                type="button"
                onClick={() => handleSelectLang("ru")}
                className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg transition cursor-pointer whitespace-nowrap ${
                  lang === "ru"
                    ? "bg-[#123272] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                РУС
              </button>
            </div>

            <button
              type="button"
              onClick={handleBellClick}
              disabled={!registeredUser}
              aria-disabled={!registeredUser}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center text-xs transition shrink-0 ${
                registeredUser
                  ? "bg-slate-100 border-slate-200 hover:border-blue-400 cursor-pointer"
                  : "bg-slate-100/70 border-slate-200/70 opacity-45 cursor-not-allowed"
              }`}
              title={
                registeredUser
                  ? lang === "ky"
                    ? "Билдирүүлөр"
                    : "Уведомления"
                  : lang === "ky"
                  ? "Билдирүүлөр катталган колдонуучуларга гана"
                  : "Уведомления только для зарегистрированных"
              }
            >
              🔔
            </button>

            <Link
              href="/class/1"
              onClick={() => saveScrollPosition("class-1")}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border border-[#123272] bg-[#123272] text-white flex items-center justify-center hover:opacity-90 transition shrink-0"
              title={registeredUser?.name || (lang === "ky" ? "Кабинет" : "Кабинет")}
            >
              {registeredUser?.avatarUrl ? (
                <img
                  src={registeredUser.avatarUrl}
                  alt={registeredUser.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] sm:text-xs font-extrabold leading-none">
                  {getUserInitial(registeredUser)}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* БАШКЫ HERO БАННЕР */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative z-10 w-full overflow-hidden bg-[#102d6b] text-white pt-5 pb-12 sm:pt-12 sm:pb-24"
      >
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[66%] bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url("${MOUNTAIN_RIGHT_IMAGE}")` }}
        />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(96deg, #0e2860 0%, #13357c 46%, rgba(19,53,124,0.72) 72%, rgba(19,53,124,0.28) 100%)",
          }}
        />

        <div
          className="pointer-events-none absolute bottom-0 inset-x-0 h-12 sm:h-20 z-10"
          style={{
            background:
              "linear-gradient(180deg, rgba(160,118,84,0) 0%, rgba(154,112,78,0.85) 45%, #8c6239 100%)",
          }}
        />

        <svg
          viewBox="0 0 1440 110"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-8 sm:h-16 z-20"
        >
          <path
            d="M0,30 C320,95 680,105 1040,58 C1240,32 1360,36 1440,52 L1440,110 L0,110 Z"
            fill="#f4f7fc"
          />
        </svg>

        <div className="relative z-20 w-full px-3 sm:px-6 lg:px-10 grid lg:grid-cols-12 gap-5 sm:gap-6 items-center">
          <div className="lg:col-span-6 min-w-0">
            {lang === "ky" ? (
              <h1 className="text-[22px] sm:text-[36px] lg:text-[42px] font-extrabold leading-[1.18] tracking-[-0.02em] break-words">
                <span className="block text-white">Билим Булагы –</span>
                <span className="block text-[#fbbf24]">мугалимдер үчүн</span>
                <span className="block text-[#fbbf24]">ишенимдүү жардамчы!</span>
              </h1>
            ) : (
              <h1 className="text-[22px] sm:text-[36px] lg:text-[42px] font-extrabold leading-[1.18] tracking-[-0.02em] break-words">
                <span className="block text-white">Билим Булагы –</span>
                <span className="block text-[#fbbf24]">надёжный помощник</span>
                <span className="block text-[#fbbf24]">для учителей!</span>
              </h1>
            )}

            {lang === "ky" ? (
              <p className="text-blue-50/95 mt-2 sm:mt-4 text-[12px] sm:text-[15px] leading-[1.5] font-normal break-words">
                <span className="block">Сабакты сапаттуу өткөрүүгө керектүү</span>
                <span className="block">материалдар, куралдар жана мүмкүнчүлүктөр</span>
                <span className="block">бир платформада.</span>
              </p>
            ) : (
              <p className="text-blue-50/95 mt-2 sm:mt-4 text-[12px] sm:text-[15px] leading-[1.5] font-normal break-words">
                <span className="block">Материалы, инструменты и возможности</span>
                <span className="block">для качественного проведения уроков</span>
                <span className="block">на одной платформе.</span>
              </p>
            )}

            <div className="mt-3.5 sm:mt-6 w-full max-w-[500px] flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-white rounded-full shadow-xl p-1 sm:p-1.5 pl-3 sm:pl-4 gap-1 flex-1 min-w-[240px]">
                <span className="text-slate-400 text-xs sm:text-sm pr-1.5 sm:pr-2.5 select-none shrink-0">
                  🔍
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    lang === "ky"
                      ? "Издөө... (оюн, тест, 7-класс)"
                      : "Поиск... (игра, тест, 7 класс)"
                  }
                  className="w-full min-w-0 py-1 sm:py-1.5 px-1 bg-transparent text-slate-900 placeholder-slate-400 text-xs sm:text-sm font-medium outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 px-1.5 py-0.5 cursor-pointer shrink-0"
                  >
                    ✕
                  </button>
                )}
                <a
                  href="#classes"
                  className="bg-[#fbbf24] hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm px-4 sm:px-6 py-1.5 sm:py-2.5 rounded-full transition shrink-0 shadow-sm"
                >
                  {lang === "ky" ? "Издөө" : "Найти"}
                </a>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-6 flex-col items-end w-full gap-2 min-w-0">
            <div className="grid grid-cols-3 gap-2 w-full max-w-[405px]">
              {topThreeCards.map((card, idx) => (
                <div
                  key={`sway-top-${idx}`}
                  style={{
                    animationDelay: `${idx * 0.4}s`,
                    animationDuration: `${3.8 + idx * 0.35}s`,
                  }}
                  className="animate-portrait-sway min-w-0"
                >
                  <Link
                    key={`${heroSlideIdx}-${card.slot}-${card.id}`}
                    href={card.href}
                    onClick={() => saveScrollPosition(`top3-${card.slug}`)}
                    className="animate-pop-swap group rounded-xl bg-white p-1.5 border border-white/90 shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between min-w-0"
                  >
                    <div className="relative aspect-[3/2] w-full rounded-lg overflow-hidden bg-slate-100">
                      <img
                        src={card.image}
                        alt={card.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-1 left-1 w-4 h-4 rounded bg-white/95 flex items-center justify-center text-[8px] shadow-sm">
                        {card.badge}
                      </span>
                    </div>

                    <div className="pt-1 px-0.5 flex items-end justify-between gap-1">
                      <div className="min-w-0">
                        <div className="text-[7px] font-extrabold uppercase tracking-wider text-blue-700 truncate">
                          {card.category}
                        </div>
                        <div className="text-[10px] font-extrabold text-slate-900 group-hover:text-blue-700 truncate leading-tight">
                          {card.title}
                        </div>
                      </div>
                      <span className="w-5 h-5 rounded-md bg-[#1d4ed8] group-hover:bg-blue-800 text-white flex items-center justify-center text-[7px] shrink-0">
                        ▶
                      </span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 w-[66%] max-w-[270px]">
              {bottomTwoCards.map((card, idx) => (
                <div
                  key={`sway-bot-${idx}`}
                  style={{
                    animationDelay: `${1.1 + idx * 0.5}s`,
                    animationDuration: `${4.1 + idx * 0.4}s`,
                  }}
                  className="animate-portrait-sway min-w-0"
                >
                  <Link
                    key={`${heroSlideIdx}-${card.slot}-${card.id}`}
                    href={card.href}
                    onClick={() => saveScrollPosition(`bot2-${card.slug}`)}
                    className="animate-pop-swap group rounded-xl bg-white p-1.5 border border-white/90 shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between min-w-0"
                  >
                    <div className="relative aspect-[3/2] w-full rounded-lg overflow-hidden bg-slate-100">
                      <img
                        src={card.image}
                        alt={card.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-1 left-1 w-4 h-4 rounded bg-white/95 flex items-center justify-center text-[8px] shadow-sm">
                        {card.badge}
                      </span>
                    </div>

                    <div className="pt-1 px-0.5 flex items-end justify-between gap-1">
                      <div className="min-w-0">
                        <div className="text-[7px] font-extrabold uppercase tracking-wider text-blue-700 truncate">
                          {card.category}
                        </div>
                        <div className="text-[10px] font-extrabold text-slate-900 group-hover:text-blue-700 truncate leading-tight">
                          {card.title}
                        </div>
                      </div>
                      <span className="w-5 h-5 rounded-md bg-[#1d4ed8] group-hover:bg-blue-800 text-white flex items-center justify-center text-[7px] shrink-0">
                        ▶
                      </span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-1.5 w-full max-w-[405px]">
              <button
                type="button"
                aria-label={lang === "ky" ? "Мурунку" : "Назад"}
                onClick={() =>
                  setHeroSlideIdx(
                    (prev) =>
                      (prev - 1 + heroShowcaseSlides.length) %
                      heroShowcaseSlides.length
                  )
                }
                className="w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer"
              >
                ‹
              </button>

              <div className="flex items-center gap-1">
                {heroShowcaseSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={s.title}
                    onClick={() => setHeroSlideIdx(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === heroSlideIdx
                        ? "w-5 bg-[#fbbf24]"
                        : "w-1.5 bg-white/45 hover:bg-white/75"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                aria-label={lang === "ky" ? "Кийинки" : "Далее"}
                onClick={() =>
                  setHeroSlideIdx((prev) => (prev + 1) % heroShowcaseSlides.length)
                }
                className="w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Издөөдөн кийин дароо Класстар чыгуучу бөлүм */}
      <div className="relative z-10 w-full px-2.5 sm:px-6 lg:px-10 pt-2 sm:pt-3 pb-8 sm:pb-10 space-y-4 sm:space-y-6">
        {(!isSearching || filteredGrades.length > 0) && (
          <section
            id="classes"
            className="bg-white/95 rounded-2xl border border-slate-200/80 p-3 sm:p-5 shadow-sm"
          >
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
              {filteredGrades.map((grade) => {
                const label = getGradeLabel(grade);
                return (
                  <Link
                    key={grade}
                    href={getGradeHref(grade)}
                    onClick={() => saveScrollPosition(`grade-${grade}`)}
                    className="group rounded-xl border border-[#dbe7fb] bg-[#f4f8ff] hover:bg-[#e8f0fe] hover:border-blue-400 px-2.5 py-2.5 sm:px-4 sm:py-3 text-center transition shadow-sm min-w-0"
                  >
                    <span className="text-[11px] sm:text-sm font-extrabold text-[#163d82] group-hover:text-blue-900 block truncate">
                      {label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {isSearching && (
          <section
            id="search-results"
            className="bg-white/95 rounded-2xl border border-blue-200 p-3 sm:p-5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
              <h2 className="text-xs sm:text-lg font-extrabold text-slate-900 flex items-center gap-2 min-w-0">
                <span>🔎</span>
                <span className="truncate">
                  {lang === "ky"
                    ? `Издөө жыйынтыктары (${searchResults.length})`
                    : `Результаты поиска (${searchResults.length})`}
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-[11px] sm:text-sm font-bold text-blue-700 hover:underline cursor-pointer shrink-0"
              >
                {lang === "ky" ? "Тазалоо" : "Очистить"}
              </button>
            </div>

            {searchResults.length === 0 ? (
              <div className="text-center bg-slate-50 rounded-xl p-5">
                <p className="font-bold text-slate-800 text-xs sm:text-sm">
                  {lang === "ky"
                    ? "Мындай маалымат табылган жок"
                    : "По вашему запросу ничего не найдено"}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {searchResults.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => saveScrollPosition(item.id)}
                    className="group rounded-xl border border-slate-200 hover:border-blue-500 bg-slate-50/70 hover:bg-white p-3 sm:p-3.5 transition flex items-start gap-2.5 sm:gap-3 min-w-0"
                  >
                    <span className="text-lg sm:text-xl shrink-0 mt-0.5">{item.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] sm:text-[10px] font-extrabold uppercase text-blue-700">
                        {item.category}
                      </div>
                      <div className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-blue-700 break-words">
                        {item.title}
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {(!isSearching || filteredGames.length > 0 || showSideGuide) && (
          <section
            id="interactive-games"
            className="bg-white/95 rounded-2xl border border-slate-200/80 p-3 sm:p-5 shadow-sm space-y-3 sm:space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-xl font-extrabold text-[#12264e] flex items-center gap-2 min-w-0">
                <span className="text-base sm:text-xl shrink-0">🎮</span>
                <span className="truncate">
                  {lang === "ky" ? "Интерактивдүү оюндар" : "Интерактивные игры"}
                </span>
              </h2>
              <Link
                href="/games"
                onClick={() => saveScrollPosition("all-games")}
                className="text-[11px] sm:text-sm font-bold text-[#17469e] hover:underline flex items-center gap-1 shrink-0"
              >
                <span>{lang === "ky" ? "Бардык оюндар" : "Все игры"}</span>
                <span>→</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
              {(!isSearching || filteredGames.length > 0) && (
                <div
                  className={`${
                    showSideGuide ? "lg:col-span-9" : "lg:col-span-12"
                  } grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5`}
                >
                  {filteredGames.map((game) => (
                    <Link
                      key={game.slug}
                      href={game.href}
                      onClick={() => saveScrollPosition(game.slug)}
                      className="group rounded-xl border border-slate-200/90 hover:border-blue-400 bg-[#f8faff] hover:bg-white px-2.5 py-2 transition shadow-sm hover:shadow flex items-center gap-2 min-w-0"
                    >
                      {game.image ? (
                        <img
                          src={game.image}
                          alt={game.title}
                          className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-sm shrink-0">
                          {game.badge}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="text-[8px] font-extrabold uppercase tracking-wider text-[#1d4ed8] truncate">
                          {game.tag}
                        </div>
                        <h3 className="text-xs font-extrabold text-[#12264e] group-hover:text-blue-700 leading-tight truncate">
                          {game.title}
                        </h3>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {showSideGuide && (
                <div
                  className={`${
                    !isSearching || filteredGames.length > 0
                      ? "lg:col-span-3"
                      : "lg:col-span-12"
                  } rounded-xl border border-[#e7d8c5] bg-gradient-to-b from-[#fffaf2] to-[#faefe1] p-3 sm:p-4 flex flex-col justify-between shadow-sm min-w-0`}
                >
                  <div>
                    <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#9a5b13] truncate">
                      {sideLessonGuide.badge}
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#12264e] mt-1 leading-snug">
                      {sideLessonGuide.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 mt-1.5 leading-relaxed line-clamp-3">
                      {sideLessonGuide.desc}
                    </p>
                  </div>

                  <Link
                    href={sideLessonGuide.href}
                    onClick={() => saveScrollPosition("side-lesson-guide")}
                    className="mt-3 inline-flex items-center justify-center rounded-lg bg-[#123272] hover:bg-blue-900 text-white text-[11px] sm:text-xs font-bold px-3.5 py-2 transition w-full sm:w-auto self-start"
                  >
                    {sideLessonGuide.cta}
                  </Link>
                </div>
              )}
            </div>
          </section>
        )}

        {(!isSearching || filteredBottomCards.length > 0) && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 pt-0.5 sm:pt-1">
            {filteredBottomCards.map((card) => (
              <Link
                key={card.title}
                href={card.href}
                onClick={() => saveScrollPosition(card.title)}
                className={`group rounded-xl sm:rounded-2xl border p-3 sm:p-4 transition duration-200 flex items-start gap-2.5 sm:gap-3 shadow-sm hover:shadow min-w-0 ${card.bg}`}
              >
                {card.image ? (
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <span className={`text-base sm:text-xl shrink-0 mt-0.5 ${card.iconColor}`}>
                    {card.icon}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-xs sm:text-sm text-[#12264e] group-hover:text-blue-800 leading-snug">
                    {card.title}
                  </div>
                  <p className="text-[10px] sm:text-xs text-slate-600 mt-0.5 leading-snug">
                    {card.desc}
                  </p>
                </div>
              </Link>
            ))}
          </section>
        )}

        {(!isSearching || filteredExtraTools.length > 0) && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
            {filteredExtraTools.map((tool) => (
              <Link
                key={tool.title}
                href={tool.href}
                onClick={() => saveScrollPosition(tool.title)}
                className="group rounded-xl sm:rounded-2xl border border-slate-200/80 bg-white/90 hover:bg-white hover:border-blue-300 p-3 sm:p-4 transition flex items-start gap-2.5 sm:gap-3 shadow-sm min-w-0"
              >
                <span className="text-base sm:text-xl shrink-0 mt-0.5">{tool.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-xs sm:text-sm text-[#12264e] group-hover:text-blue-800 leading-snug">
                    {tool.title}
                  </div>
                  <p className="text-[10px] sm:text-xs text-slate-600 mt-0.5 leading-snug">
                    {tool.desc}
                  </p>
                </div>
              </Link>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
