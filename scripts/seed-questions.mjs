import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

// .env.local файлын окуу
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Ката: .env.local ичинде NEXT_PUBLIC_SUPABASE_URL жана KEY табылган жок.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const BASE_QUESTIONS = [
  {
    q: "Атты токууда эң биринчи эмне төшөлөт?",
    opts: ["Ичмек / Тердик", "Ээр", "Үзөңгү", "Жүгөн"],
    ans: 0,
    t: 15,
  },
  {
    q: "Ээр жылбай бекем турушу үчүн эмне тартылат?",
    opts: ["Басмайыл", "Калпак", "Көмөлдүрүк", "Камчы"],
    ans: 0,
    t: 15,
  },
  {
    q: "Кыргыздын улуттук боз үйүнүн эң жогорку жыгач бөлүгү кайсы?",
    opts: ["Түндүк", "Кереге", "Уук", "Босого"],
    ans: 0,
    t: 15,
  },
  {
    q: "Боз үйдүн керегеси менен түндүгүн бириктирип турган ийилген жыгачтар эмне деп аталат?",
    opts: ["Уук", "Үзүк", "Туурдук", "Жабык баш"],
    ans: 0,
    t: 15,
  },
  {
    q: "Кыргыздын салттуу ат үстүндөгү оюндарынын бири кайсы?",
    opts: ["Көкбөрү", "Волейбол", "Теннис", "Гольф"],
    ans: 0,
    t: 15,
  },
  {
    q: "Ысык-Көл Кыргызстандын кайсы бөлүгүндө жайгашкан?",
    opts: ["Түндүк-чыгышында", "Түштүк-батышында", "Батышында", "Түштүгүндө"],
    ans: 0,
    t: 15,
  },
  {
    q: "Кыргызстандын эң бийик чокусу кайсы?",
    opts: ["Жеңиш чокусу", "Сулайман-Тоо", "Хан-Теңири", "Алай кырка тоосу"],
    ans: 0,
    t: 15,
  },
  {
    q: "2 + 2 × 2 канчага барабар?",
    opts: ["6", "8", "4", "10"],
    ans: 0,
    t: 15,
  },
  {
    q: "Жылдагы кайсы айларда кеминде 28 күн бар?",
    opts: ["Бардык 12 айда", "Февралда гана", "Январда жана июлда", "Кебиз жылда гана"],
    ans: 0,
    t: 15,
  },
  {
    q: "Суу кайнаганда кандай абалга өтөт?",
    opts: ["Бууга", "Музга", "Катуу ташка", "Металлга"],
    ans: 0,
    t: 15,
  },
];

function build1050Questions() {
  const list = [];

  // 1. Баштапкы суроолор (варианттары аралаштырылат)
  for (let i = 0; i < BASE_QUESTIONS.length; i++) {
    const item = BASE_QUESTIONS[i];
    const shift = i % 4;
    const rotated = [0, 1, 2, 3].map((k) => item.opts[(k + 4 - shift) % 4]);
    list.push({
      question: item.q,
      options: rotated,
      correct_index: shift,
      time_limit: item.t,
      is_user_created: false,
      expires_at: null,
    });
  }

  // 2. Математикалык суроолор (340 суроо)
  for (let i = 1; i <= 340; i++) {
    const a = (i % 25) + 4;
    const b = ((i * 3) % 12) + 2;
    const c = ((i * 5) % 19) + 1;
    const correct = a * b + c;
    const ansIdx = i % 4;

    const distractors = [correct + 2, Math.max(1, correct - 3), correct + b, a + b + c];
    const options = [0, 1, 2, 3].map((idx) =>
      idx === ansIdx ? String(correct) : String(distractors[idx] ?? correct + idx + 1)
    );

    list.push({
      question: `[Математика #${i}] ${a} × ${b} + ${c} канча болот?`,
      options,
      correct_index: ansIdx,
      time_limit: 15,
      is_user_created: false,
      expires_at: null,
    });
  }

  // 3. Кыргыз маданияты, каада-салт жана ат жабдыктары (350 суроо)
  const tradPairs = [
    ["Ак калпак эмнеден жасалган жогорку сапаттуу кийизден тигилет?", "Ак кийизден", "Темирден", "Айнектен", "Пластмассадан"],
    ["Кыргыз элинин улуу эпосу кайсы?", "Манас", "Шахнаме", "Одиссея", "Илиада"],
    ["Комуз канча кылдуу музыкалык аспап?", "3 кылдуу", "12 кылдуу", "6 кылдуу", "1 кылдуу"],
    ["Аттын оозуна салынып, башкарууга жардам берүүчү жабдык кайсы?", "Ооздук / Жүгөн", "Үзөңгү", "Тердик", "Көмөлдүрүк"],
    ["Атка мингенде бутту таяп туруучу темир же булгаары бөлүк эмне?", "Үзөңгү", "Жүгөн", "Басмайыл", "Ээр"],
  ];

  for (let i = 1; i <= 350; i++) {
    const p = tradPairs[i % tradPairs.length];
    const ansIdx = (i + 1) % 4;
    const wrongPool = [p[2], p[3], p[4], "Башка вариант"];
    let wCursor = 0;
    const options = [0, 1, 2, 3].map((idx) => {
      if (idx === ansIdx) return p[1];
      const val = wrongPool[wCursor % wrongPool.length];
      wCursor++;
      return val;
    });

    list.push({
      question: `[Кыргыз мурасы #${i}] ${p[0]}`,
      options,
      correct_index: ansIdx,
      time_limit: 15,
      is_user_created: false,
      expires_at: null,
    });
  }

  // 4. Жалпы билим, география жана логика (350 суроо)
  const genPairs = [
    ["Жер планетасы Күндүн айланасын болжол менен канча убакытта айланып чыгат?", "365 күн", "24 саат", "30 күн", "7 күн"],
    ["Бир саатта канча мүнөт бар?", "60 мүнөт", "100 мүнөт", "30 мүнөт", "24 мүнөт"],
    ["Кыргызстандын борбор шаары кайсы?", "Бишкек", "Ош", "Нарын", "Талас"],
    ["Эң чоң материк кайсы?", "Евразия", "Африка", "Австралия", "Антарктида"],
    ["Эгер бүгүн шаршемби болсо, 7 күндөн кийин кайсы күн болот?", "Шаршемби", "Дүйшөмбү", "Жума", "Ишемби"],
  ];

  for (let i = 1; i <= 350; i++) {
    const g = genPairs[i % genPairs.length];
    const ansIdx = (i + 2) % 4;
    const wrongPool = [g[2], g[3], g[4], "Белгисиз"];
    let wCursor = 0;
    const options = [0, 1, 2, 3].map((idx) => {
      if (idx === ansIdx) return g[1];
      const val = wrongPool[wCursor % wrongPool.length];
      wCursor++;
      return val;
    });

    list.push({
      question: `[Жалпы билим #${i}] ${g[0]}`,
      options,
      correct_index: ansIdx,
      time_limit: 15,
      is_user_created: false,
      expires_at: null,
    });
  }

  return list.slice(0, 1050);
}

async function run() {
  const rows = build1050Questions();
  console.log(`Жүктөлө турган суроолордун саны: ${rows.length}`);

  const chunkSize = 100;
  let inserted = 0;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from("quiz_questions").insert(chunk);
    if (error) {
      console.error(`Пакет ${i}..${i + chunk.length} жүктөлүүдө ката:`, error.message);
      process.exit(1);
    }
    inserted += chunk.length;
    console.log(`Жүктөлдү: ${inserted} / ${rows.length}`);
  }

  console.log("Даяр! 1050 суроо базага ийгиликтүү кошулду.");
}

run();