import { NextRequest, NextResponse } from "next/server";

type StudioMode = "presentation" | "lesson_plan" | "test";
type Lang = "ky" | "ru";

const MONTHLY_CREDITS = 20;
const COMPANY_NAME = 'ООО "Ордо Прогресс"';

const DEFAULT_MODELS = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.0-flash",
];

const PRESENTATION_SCHEMA = {
  type: "OBJECT",
  properties: {
    grade: { type: "STRING" },
    subject: { type: "STRING" },
    topic: { type: "STRING" },
    slides: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          number: { type: "NUMBER" },
          title: { type: "STRING" },
          subtitle: { type: "STRING" },
          points: { type: "ARRAY", items: { type: "STRING" } },
          speakerNote: { type: "STRING" },
          imageQuery: { type: "STRING" },
        },
        required: ["number", "title", "points", "speakerNote", "imageQuery"],
      },
    },
  },
  required: ["grade", "subject", "topic", "slides"],
};

const LESSON_PLAN_SCHEMA = {
  type: "OBJECT",
  properties: {
    grade: { type: "STRING" },
    subject: { type: "STRING" },
    topic: { type: "STRING" },
    objectives: { type: "ARRAY", items: { type: "STRING" } },
    materials: { type: "ARRAY", items: { type: "STRING" } },
    stages: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          stage: { type: "STRING" },
          minutes: { type: "NUMBER" },
          teacherAction: { type: "STRING" },
          studentAction: { type: "STRING" },
        },
        required: ["stage", "minutes", "teacherAction", "studentAction"],
      },
    },
    homework: { type: "STRING" },
  },
  required: [
    "grade",
    "subject",
    "topic",
    "objectives",
    "materials",
    "stages",
    "homework",
  ],
};

const TEST_SCHEMA = {
  type: "OBJECT",
  properties: {
    grade: { type: "STRING" },
    subject: { type: "STRING" },
    topic: { type: "STRING" },
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          number: { type: "NUMBER" },
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correctIndex: { type: "NUMBER" },
          explanation: { type: "STRING" },
        },
        required: ["number", "question", "options", "correctIndex", "explanation"],
      },
    },
  },
  required: ["grade", "subject", "topic", "questions"],
};

function cleanModelName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[^a-zA-Z0-9._-]/g, "");
}

function getModelCandidates(): string[] {
  const envModel = cleanModelName(process.env.GEMINI_MODEL);
  const list = envModel ? [envModel, ...DEFAULT_MODELS] : DEFAULT_MODELS;
  return Array.from(new Set(list.filter(Boolean))).slice(0, 3);
}

function buildGeminiEndpoint(model: string): string {
  const safeModel = cleanModelName(model) || "gemini-2.5-flash";
  return `https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:generateContent`;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function extractCandidateText(result: unknown): string {
  const obj = result as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const parts = obj?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .map((p) => (typeof p?.text === "string" ? p.text : ""))
    .join("")
    .trim();
}

function pickSlideImage(subject: string, topic: string, index: number): string {
  const hay = `${subject} ${topic}`.toLowerCase();
  const pools: Record<string, string[]> = {
    physics: [
      "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85",
    ],
    bio: [
      "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85",
    ],
    math: [
      "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=1200&q=85",
    ],
    general: [
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=85",
    ],
  };

  let list = pools.general;
  if (/физик|астрон|космос|күч|энерг|оптика|сила|движен/i.test(hay)) {
    list = pools.physics;
  } else if (/биолог|химия|эколог|табият|природ/i.test(hay)) {
    list = pools.bio;
  } else if (/математ|алгебра|геометр|сан|уравнен/i.test(hay)) {
    list = pools.math;
  }

  return list[index % list.length];
}

function attachPresentationImages(
  data: {
    grade?: string;
    subject?: string;
    topic?: string;
    slides?: Array<{
      number?: number;
      title?: string;
      subtitle?: string;
      points?: string[];
      speakerNote?: string;
      imageQuery?: string;
      imageUrl?: string;
    }>;
  },
  fallbackGrade: string,
  fallbackSubject: string,
  fallbackTopic: string
) {
  const grade = String(data?.grade || fallbackGrade);
  const subject = String(data?.subject || fallbackSubject);
  const topic = String(data?.topic || fallbackTopic);

  const slides = Array.isArray(data?.slides)
    ? data.slides.map((sl, idx) => ({
        number: Number(sl?.number || idx + 1),
        title: String(sl?.title || topic),
        subtitle: String(sl?.subtitle || `${grade} • ${subject}`),
        points: Array.isArray(sl?.points) ? sl.points.map(String) : [],
        speakerNote: String(sl?.speakerNote || ""),
        imageQuery: String(
          sl?.imageQuery || `${subject} ${topic} educational illustration`
        ),
        imageUrl: sl?.imageUrl || pickSlideImage(subject, topic, idx),
      }))
    : [];

  return { grade, subject, topic, slides };
}

function buildFallbackData(
  mode: StudioMode,
  grade: string,
  subject: string,
  topic: string,
  count: number,
  lang: Lang
) {
  const isRu = lang === "ru";

  if (mode === "lesson_plan") {
    return {
      grade,
      subject,
      topic,
      objectives: isRu
        ? [
            `Усвоить основные понятия по теме «${topic}»`,
            "Научиться применять правила при решении задач",
          ]
        : [
            `«${topic}» темасы боюнча негизги түшүнүктөрдү өздөштүрүү`,
            "Эрежелерди мисалдарда туура колдонуу",
          ],
      materials: isRu
        ? ["Доска и мел", "Учебник", "Карточки с заданиями"]
        : ["Доска жана бор", "Окуу китеби", "Таратма карточкалар"],
      stages: [
        {
          stage: isRu ? "Организационный момент" : "Уюштуруу",
          minutes: 5,
          teacherAction: isRu
            ? "Приветствует класс, задаёт вводный вопрос."
            : "Саламдашат, киришүү суроо берет.",
          studentAction: isRu
            ? "Готовятся к уроку, отвечают."
            : "Сабакка даярданат, жооп берет.",
        },
        {
          stage: isRu ? "Объяснение темы" : "Жаңы тема",
          minutes: 15,
          teacherAction: isRu
            ? `Объясняет тему «${topic}» и разбирает примеры.`
            : `«${topic}» темасын түшүндүрөт, мисал талдайт.`,
          studentAction: isRu
            ? "Записывают правила и примеры."
            : "Эреже жана мисалдарды жазат.",
        },
        {
          stage: isRu ? "Закрепление" : "Бышыктоо",
          minutes: 15,
          teacherAction: isRu
            ? "Проверяет самостоятельную работу."
            : "Өз алдынча ишти текшерет.",
          studentAction: isRu
            ? "Решают задания в парах."
            : "Жупташып тапшырма аткарат.",
        },
        {
          stage: isRu ? "Итоги и ДЗ" : "Жыйынтык жана үй тапшырма",
          minutes: 10,
          teacherAction: isRu
            ? "Подводит итоги, задаёт ДЗ."
            : "Жыйынтыктайт, үй тапшырма берет.",
          studentAction: isRu
            ? "Формулируют вывод, записывают ДЗ."
            : "Жыйынтык чыгарат, тапшырма жазат.",
        },
      ],
      homework: isRu
        ? `Повторить тему «${topic}» и выполнить 3 задания.`
        : `«${topic}» темасын кайталап, 3 мисал чыгаруу.`,
    };
  }

  if (mode === "test") {
    const questions = Array.from({ length: count }, (_, idx) => ({
      number: idx + 1,
      question: isRu
        ? `Вопрос ${idx + 1} по теме «${topic}» (${grade})`
        : `«${topic}» темасы боюнча ${idx + 1}-суроо (${grade})`,
      options: isRu
        ? ["Вариант А", "Вариант Б", "Вариант В", "Вариант Г"]
        : ["А варианты", "Б варианты", "В варианты", "Г варианты"],
      correctIndex: 0,
      explanation: isRu
        ? `Базовое правило по теме «${topic}».`
        : `«${topic}» темасынын негизги эрежеси.`,
    }));
    return { grade, subject, topic, questions };
  }

  const slides = Array.from({ length: count }, (_, idx) => ({
    number: idx + 1,
    title:
      idx === 0
        ? topic
        : isRu
        ? `Раздел ${idx}: ${topic}`
        : `${idx}-бөлүк: ${topic}`,
    subtitle: `${grade} • ${subject}`,
    points: isRu
      ? [
          `Ключевые положения темы «${topic}»`,
          "Разбор примеров и проверка решения",
        ]
      : [
          `«${topic}» темасынын негизги ойлору`,
          "Мисалдарды талдоо жана текшерүү",
        ],
    speakerNote: isRu
      ? "Обсудите пример с классом."
      : "Мисалды класс менен талкуулаңыз.",
    imageQuery: `${subject} ${topic} educational illustration`,
    imageUrl: pickSlideImage(subject, topic, idx),
  }));
  return { grade, subject, topic, slides };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 22000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAi(params: {
  systemInstruction: string;
  prompt: string;
}): Promise<{ ok: boolean; data?: unknown; error?: string; model: string }> {
  const openaiKey = String(process.env.OPENAI_API_KEY || "").trim();
  const model = String(process.env.OPENAI_MODEL || "gpt-4o-mini").trim();

  if (!openaiKey) {
    return { ok: false, error: "OPENAI_API_KEY_MISSING", model };
  }

  try {
    const response = await fetchWithTimeout(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: params.systemInstruction },
            { role: "user", content: params.prompt },
          ],
        }),
      },
      22000
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      return {
        ok: false,
        model,
        error: `OPENAI_HTTP_${response.status}:${errText.slice(0, 160)}`,
      };
    }

    const json = await response.json();
    const rawText = json?.choices?.[0]?.message?.content || "";
    if (!rawText) {
      return { ok: false, model, error: "OPENAI_EMPTY_CONTENT" };
    }

    const parsed = JSON.parse(extractJsonText(rawText));
    return { ok: true, model, data: parsed };
  } catch (err) {
    const e = err as { message?: string; cause?: { code?: string } };
    const code = e?.cause?.code ? `${e.cause.code}:` : "";
    return {
      ok: false,
      model,
      error: `OPENAI_EXCEPTION:${code}${e?.message || "unknown"}`,
    };
  }
}

async function callGemini(params: {
  mode: StudioMode;
  systemInstruction: string;
  prompt: string;
}): Promise<{ ok: boolean; data?: unknown; error?: string; model?: string }> {
  const geminiKey = String(process.env.GEMINI_API_KEY || "").replace(/\s+/g, "");
  if (!geminiKey) {
    return { ok: false, error: "GEMINI_API_KEY_MISSING" };
  }

  const schema =
    params.mode === "lesson_plan"
      ? LESSON_PLAN_SCHEMA
      : params.mode === "test"
      ? TEST_SCHEMA
      : PRESENTATION_SCHEMA;

  const errors: string[] = [];

  for (const model of getModelCandidates()) {
    const url = buildGeminiEndpoint(model);
    try {
      const response = await fetchWithTimeout(
        url,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey,
          },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: params.systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: params.prompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json",
              responseSchema: schema,
            },
          }),
        },
        22000
      );

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        errors.push(
          `GEMINI_${model}_HTTP_${response.status}:${errBody.slice(0, 140)}`
        );
        if (
          response.status === 401 ||
          response.status === 403 ||
          response.status === 429
        ) {
          break;
        }
        continue;
      }

      const result = await response.json();
      const rawText = extractCandidateText(result);
      if (!rawText) {
        errors.push(`GEMINI_${model}_EMPTY_TEXT`);
        continue;
      }

      const parsed = JSON.parse(extractJsonText(rawText));
      return { ok: true, model, data: parsed };
    } catch (err) {
      const e = err as { message?: string; cause?: { code?: string } };
      const code = e?.cause?.code ? `${e.cause.code}:` : "";
      errors.push(`GEMINI_${model}_ERR:${code}${e?.message || "unknown"}`);
      continue;
    }
  }

  return { ok: false, error: errors.join(" | ") || "GEMINI_FAILED" };
}

export async function POST(req: NextRequest) {
  let mode: StudioMode = "presentation";
  let grade = "10-класс";
  let subject = "Алгебра";
  let topic = "";
  let count = 6;
  let lang: Lang = "ky";

  const debugErrors: string[] = [];

  try {
    const body = await req.json();

    mode =
      body.mode === "lesson_plan"
        ? "lesson_plan"
        : body.mode === "test"
        ? "test"
        : "presentation";
    grade = String(body.grade || "10-класс").trim();
    subject = String(body.subject || "Алгебра").trim();
    topic = String(body.topic || "").trim();
    count = Math.min(Math.max(Number(body.count) || 6, 4), 15);
    lang = body.lang === "ru" ? "ru" : "ky";

    if (!grade || !subject || !topic) {
      return NextResponse.json(
        { error: "Класс, предмет жана теманы толтуруңуз.", fallback: true },
        { status: 400 }
      );
    }

    const systemInstruction =
      lang === "ru"
        ? "Ты опытный школьный методист. Отвечай строго в заданном JSON-формате без markdown."
        : "Сен Кыргызстандын мектептери үчүн тажрыйбалуу методистсиң. Жоопту так JSON форматында кайтар.";

    const langLabel = lang === "ru" ? "орусча" : "кыргызча";
    const prompt =
      mode === "lesson_plan"
        ? `45 мүнөттүк конспект-план түз. Класс: ${grade}, Предмет: ${subject}, Тема: ${topic}, Тил: ${langLabel}`
        : mode === "test"
        ? `Так ${count} тест суроосун түз (4 вариант, correctIndex 0..3). Класс: ${grade}, Предмет: ${subject}, Тема: ${topic}, Тил: ${langLabel}`
        : `Так ${count} слайддан турган презентация түз. Ар бир слайдга англисче кыска imageQuery бер. Класс: ${grade}, Предмет: ${subject}, Тема: ${topic}, Тил: ${langLabel}`;

    // 1) OpenAI биринчи (сиздеги .env.local ачкычына ылайык)
    const openaiRes = await callOpenAi({ systemInstruction, prompt });
    if (openaiRes.ok && openaiRes.data) {
      const normalizedData =
        mode === "presentation"
          ? attachPresentationImages(
              openaiRes.data as Parameters<typeof attachPresentationImages>[0],
              grade,
              subject,
              topic
            )
          : openaiRes.data;

      return NextResponse.json({
        mode,
        provider: "openai",
        model: openaiRes.model,
        fallback: false,
        company: COMPANY_NAME,
        monthlyCredits: MONTHLY_CREDITS,
        debug: debugErrors,
        data: normalizedData,
      });
    }
    if (openaiRes.error) debugErrors.push(openaiRes.error);

    // 2) Резерв: Gemini
    const gemRes = await callGemini({ mode, systemInstruction, prompt });
    if (gemRes.ok && gemRes.data) {
      const normalizedData =
        mode === "presentation"
          ? attachPresentationImages(
              gemRes.data as Parameters<typeof attachPresentationImages>[0],
              grade,
              subject,
              topic
            )
          : gemRes.data;

      return NextResponse.json({
        mode,
        provider: "gemini",
        model: gemRes.model,
        fallback: false,
        company: COMPANY_NAME,
        monthlyCredits: MONTHLY_CREDITS,
        debug: debugErrors,
        data: normalizedData,
      });
    }
    if (gemRes.error) debugErrors.push(gemRes.error);

    // 3) Экөө тең иштебесе — fallback, кредит кемитилбейт
    return NextResponse.json({
      mode,
      provider: "fallback",
      fallback: true,
      company: COMPANY_NAME,
      monthlyCredits: MONTHLY_CREDITS,
      debug: debugErrors,
      data: buildFallbackData(mode, grade, subject, topic, count, lang),
    });
  } catch (err) {
    debugErrors.push(
      `ROUTE_ERR:${err instanceof Error ? err.message : "unknown"}`
    );
    return NextResponse.json({
      mode,
      provider: "fallback",
      fallback: true,
      company: COMPANY_NAME,
      monthlyCredits: MONTHLY_CREDITS,
      debug: debugErrors,
      data: buildFallbackData(
        mode,
        grade,
        subject,
        topic || "Тема",
        count,
        lang
      ),
    });
  }
}
