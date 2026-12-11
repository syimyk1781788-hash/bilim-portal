import { NextResponse } from "next/server";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

interface RequestPayload {
  messages?: ChatMessage[];
  grade?: string;
  gradeNumber?: number;
  subject?: string;
  topic?: string;
}

interface CacheEntry {
  reply: string;
  expiresAt: number;
}

interface ProviderResult {
  ok: boolean;
  status: number;
  reply?: string;
  errorMessage?: string;
}

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const GEMINI_INTERACTIONS_URL = `${GEMINI_API_BASE}/interactions`;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

const CACHE_TTL_MS = 1000 * 60 * 30; // 30 мүнөт кэш
const MAX_CACHE_SIZE = 500;

const responseCache = new Map<string, CacheEntry>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCachedReply(cacheKey: string): string | null {
  const entry = responseCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(cacheKey);
    return null;
  }
  return entry.reply;
}

function setCachedReply(cacheKey: string, reply: string): void {
  if (responseCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) {
      responseCache.delete(oldestKey);
    }
  }
  responseCache.set(cacheKey, {
    reply,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function buildSystemPrompt(
  gradeLabel: string,
  subjectLabel: string,
  topicName: string
): string {
  const topicLine = topicName
    ? `Учурдагы тандалган тема: "${topicName}".`
    : "Азырынча атайын тар тема көрсөтүлгөн эмес.";

  return `Сен — билим берүү платформасындагы «${gradeLabel} • ${subjectLabel}» бөлүмүнүн акылдуу, сабаттуу жана эркин маектешүүчү AI жардамчысысың. ${topicLine}

НЕГИЗГИ ЭРЕЖЕЛЕР:
1. Каалаган суроого жооп бер жана жөн эле сүйлөшсө да эркин сүйлөш: колдонуучу саламдашса, маанай сураса, жөн эле ой бөлүшсө же каалаган темадан суроо берсе, табигый, жылуу жана түшүнүктүү кыргыз тилинде жооп бер.
2. «5 суроо эмес, 10 суроо түзүп берем»: суроо, тест, викторина же өзүн-өзү текшерүү (сурак) суралганда ар дайым «Мен сизге бул тема боюнча 5 суроо эмес, 10 суроо түзүп берем!» деп баштап, так 10 суроо түзүп бер.
3. Методикалык жардам: түшүндүрмөлөрдү так жана мисалдар менен бер; тапшырма суралса жеңил, стандарттык жана тереңдетилген 3 деңгээлге бөл; оюн же презентация суралса план жана идея бер.`;
}

function fallbackReply(
  query: string,
  gradeLabel: string,
  subjectLabel: string,
  topicName: string,
  reason?: string
): string {
  const lower = query.toLowerCase();
  const note = reason ? `\n\n(Эскертүү: ${reason})` : "";

  if (/суроо|тест|викторина|сурак|10/i.test(lower)) {
    const target = topicName || "тандалган тема";
    return `Мен сизге бул тема боюнча 5 суроо эмес, 10 суроо түзүп берем! (${subjectLabel}, ${gradeLabel} — «${target}»)

1. «${target}» темасынын негизги идеясын өз сөзүңүз менен түшүндүрүп бериңиз.
2. Бул темадагы эң маанилүү түшүнүктү же эрежени атаңыз.
3. «${target}» боюнча себеп-натыйжа байланышын келтириңиз.
4. Темага байланыштуу бир реалдуу мисал жазыңыз.
5. Эки түшүнүктү же элементти салыштырып, айырмасын белгилеңиз.
6. Эгер шарт өзгөрсө, жыйынтык кандай болмок деп ойлойсуз?
7. Бул билимди сабакта же турмушта кантип колдоносуз?
8. Темадагы эң татаал же кызыктуу учур кайсы?
9. Талкуу үчүн 1 суроо сунуштаңыз.
10. Темадан чыгарган негизги жыйынтыгыңызды жазыңыз.${note}`;
  }

  if (/^(салам|саламатсызбы|кандай|жөн эле|сүйлөшөлү)/i.test(lower)) {
    return `Саламатсызбы! Мен бул жердемин (${gradeLabel} • ${subjectLabel}). Жөн эле сүйлөшүүгө да, каалаган суроого жооп берүүгө да даярмын. Эмнеден баштайлы?${note}`;
  }

  return `Сиздин «${query}» деген сурооңузду алдым (${gradeLabel} • ${subjectLabel}${
    topicName ? `, тема: «${topicName}»` : ""
  }). Сурооңузду уланта бериңиз — мен сизге түшүндүрмө, тапшырма же 10 суроо түзүп берүүгө даярмын.${note}`;
}

function extractInteractionText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const obj = data as Record<string, unknown>;

  if (typeof obj.output_text === "string" && obj.output_text.trim()) {
    return obj.output_text.trim();
  }

  if (Array.isArray(obj.outputs)) {
    const texts: string[] = [];
    for (const item of obj.outputs) {
      if (item && typeof item === "object") {
        const entry = item as Record<string, unknown>;
        if (typeof entry.text === "string" && entry.text.trim()) {
          texts.push(entry.text.trim());
        } else if (
          entry.content &&
          typeof entry.content === "object" &&
          typeof (entry.content as Record<string, unknown>).text === "string"
        ) {
          texts.push(((entry.content as Record<string, unknown>).text as string).trim());
        }
      }
    }
    if (texts.length > 0) return texts.join("\n").trim();
  }

  return "";
}

async function callGeminiInteractions(
  apiKey: string,
  systemPrompt: string,
  cleanMessages: ChatMessage[]
): Promise<ProviderResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  const conversationTurns = cleanMessages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    content: m.text.trim(),
  }));

  const payload = {
    model: GEMINI_MODEL,
    system_instruction: systemPrompt,
    input: conversationTurns,
    store: false,
  };

  try {
    const response = await fetch(GEMINI_INTERACTIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify(payload),
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const reply = extractInteractionText(data);
      if (reply) {
        return { ok: true, status: 200, reply };
      }
      return {
        ok: false,
        status: 200,
        errorMessage: "Interactions API бош жооп кайтарды",
      };
    }

    const errData = await response.json().catch(() => ({}));
    const errMsg =
      errData?.error?.message || `Interactions API HTTP ${response.status}`;
    return { ok: false, status: response.status, errorMessage: errMsg };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      ok: false,
      status: 500,
      errorMessage:
        err instanceof Error ? err.message : "Interactions API тармактык ката",
    };
  }
}

async function callGeminiGenerateContentWithRetry(
  apiKey: string,
  systemPrompt: string,
  cleanMessages: ChatMessage[],
  maxRetries = 2
): Promise<ProviderResult> {
  let lastStatus = 500;
  let lastError = "Белгисиз ката";

  const contents = cleanMessages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.text.trim() }],
  }));

  const payload = {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents,
    generationConfig: {
      temperature: 0.7,
    },
  };

  const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent`;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });

      clearTimeout(timeoutId);
      lastStatus = response.status;

      if (response.ok) {
        const data = await response.json();
        const parts = data?.candidates?.[0]?.content?.parts;
        const text = Array.isArray(parts)
          ? parts
              .map((p: { text?: string }) =>
                typeof p?.text === "string" ? p.text : ""
              )
              .join("")
              .trim()
          : "";

        if (text) {
          return { ok: true, status: 200, reply: text };
        }
        lastError = "Gemini generateContent бош жооп кайтарды";
      } else {
        const errData = await response.json().catch(() => ({}));
        lastError =
          errData?.error?.message || `Gemini HTTP ${response.status}`;

        if (
          (response.status === 429 || response.status >= 500) &&
          attempt < maxRetries
        ) {
          const waitMs =
            500 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
          await sleep(waitMs);
          continue;
        }
        return { ok: false, status: response.status, errorMessage: lastError };
      }
    } catch (err) {
      clearTimeout(timeoutId);
      lastError =
        err instanceof Error ? err.message : "Gemini тармактык ката";
      if (attempt < maxRetries) {
        const waitMs =
          500 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
        await sleep(waitMs);
        continue;
      }
    }
  }

  return { ok: false, status: lastStatus, errorMessage: lastError };
}

async function callGeminiWithRetry(
  apiKey: string,
  systemPrompt: string,
  cleanMessages: ChatMessage[]
): Promise<ProviderResult> {
  const interactionsResult = await callGeminiInteractions(
    apiKey,
    systemPrompt,
    cleanMessages
  );
  if (interactionsResult.ok) {
    return interactionsResult;
  }

  console.warn(
    "[GEMINI INTERACTIONS FALLBACK -> GENERATE_CONTENT]:",
    interactionsResult.status,
    interactionsResult.errorMessage
  );

  return callGeminiGenerateContentWithRetry(apiKey, systemPrompt, cleanMessages);
}

async function callOpenAIWithRetry(
  apiKey: string,
  systemPrompt: string,
  cleanMessages: ChatMessage[],
  maxRetries = 2
): Promise<ProviderResult> {
  let lastStatus = 500;
  let lastError = "Белгисиз ката";

  const payload = {
    model: OPENAI_MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      ...cleanMessages.map((m) => ({ role: m.role, content: m.text.trim() })),
    ],
    temperature: 0.7,
  };

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(OPENAI_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });

      clearTimeout(timeoutId);
      lastStatus = response.status;

      if (response.ok) {
        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content?.trim();
        if (content) {
          return { ok: true, status: 200, reply: content };
        }
        lastError = "OpenAI бош жооп кайтарды";
      } else {
        const errData = await response.json().catch(() => ({}));
        lastError =
          errData?.error?.message || `OpenAI HTTP ${response.status}`;

        if (
          (response.status === 429 || response.status >= 500) &&
          attempt < maxRetries
        ) {
          const waitMs =
            500 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
          await sleep(waitMs);
          continue;
        }
        return { ok: false, status: response.status, errorMessage: lastError };
      }
    } catch (err) {
      clearTimeout(timeoutId);
      lastError =
        err instanceof Error ? err.message : "OpenAI тармактык ката";
      if (attempt < maxRetries) {
        const waitMs =
          500 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
        await sleep(waitMs);
        continue;
      }
    }
  }

  return { ok: false, status: lastStatus, errorMessage: lastError };
}

export async function POST(req: Request) {
  let query = "Салам";
  let gradeLabel = "8-класс";
  let subjectLabel = "Жалпы предмет";
  let topicName = "";

  try {
    const body: RequestPayload = await req.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    gradeLabel = (body.grade || "8-класс").trim();
    subjectLabel = (body.subject || "Жалпы предмет").trim();
    topicName = (body.topic || "").trim();

    const cleanMessages = messages
      .filter(
        (m) =>
          m &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.text === "string" &&
          m.text.trim().length > 0
      )
      .slice(-10);

    const lastUser = [...cleanMessages]
      .reverse()
      .find((m) => m.role === "user");
    query = (lastUser?.text || "Салам").trim();

    const cacheKey = `gemini-interactions-v1::${gradeLabel}::${subjectLabel}::${topicName}::${query.toLowerCase()}`;
    const cached = getCachedReply(cacheKey);
    if (cached) {
      return NextResponse.json({ reply: cached, cached: true });
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    if (!geminiKey && !openAiKey) {
      return NextResponse.json({
        reply: fallbackReply(
          query,
          gradeLabel,
          subjectLabel,
          topicName,
          "GEMINI_API_KEY .env.local файлында көрсөтүлө элек"
        ),
      });
    }

    const systemPrompt = buildSystemPrompt(gradeLabel, subjectLabel, topicName);

    const providers: Array<{
      name: "gemini" | "openai";
      run: () => Promise<ProviderResult>;
    }> = [];

    if (geminiKey) {
      providers.push({
        name: "gemini",
        run: () => callGeminiWithRetry(geminiKey, systemPrompt, cleanMessages),
      });
    }

    if (openAiKey) {
      providers.push({
        name: "openai",
        run: () => callOpenAIWithRetry(openAiKey, systemPrompt, cleanMessages),
      });
    }

    let lastFailure: ProviderResult = {
      ok: false,
      status: 500,
      errorMessage: "Провайдер жооп берген жок",
    };

    for (const provider of providers) {
      const result = await provider.run();
      if (result.ok && result.reply) {
        setCachedReply(cacheKey, result.reply);
        return NextResponse.json({
          reply: result.reply,
          provider: provider.name,
          cached: false,
        });
      }
      console.error(
        `[AI ERROR] ${provider.name}:`,
        result.status,
        result.errorMessage
      );
      lastFailure = result;
    }

    const reason = `Статус ${lastFailure.status}: ${
      lastFailure.errorMessage || "жооп жок"
    }`;

    return NextResponse.json({
      reply: fallbackReply(query, gradeLabel, subjectLabel, topicName, reason),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Сервердик ката";
    return NextResponse.json({
      reply: fallbackReply(query, gradeLabel, subjectLabel, topicName, msg),
    });
  }
}