"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

interface Message {
  role: "user" | "assistant";
  text: string;
}

const SUBJECT_NAMES: Record<string, string> = {
  "orus-zhana-duyno-adabiyaty": "Орус жана дүйнө адабияты",
  "kyrgyz-tili": "Кыргыз тили",
  "kyrgyz-adabiyaty": "Кыргыз адабияты",
  matematika: "Математика",
  math: "Математика",
  algebra: "Алгебра",
  geometriya: "Геометрия",
  fizika: "Физика",
  himiya: "Химия",
  biologiya: "Биология",
  biology: "Биология",
  geografiya: "География",
  geography: "География",
  taryh: "Тарых",
  history: "Тарых",
  informatika: "Информатика",
  informatics: "Информатика",
  "anglisk-tili": "Англис тили",
  english: "Англис тили",
  "orus-tili": "Орус тили",
};

function formatSubjectName(slug: string): string {
  const clean = decodeURIComponent(slug || "").toLowerCase();
  if (SUBJECT_NAMES[clean]) return SUBJECT_NAMES[clean];
  return clean
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getGradeNumber(gradeParam: string): number {
  const match = String(gradeParam || "").match(/\d+/);
  const num = match ? parseInt(match[0], 10) : 8;
  if (num < 1) return 1;
  if (num > 11) return 11;
  return num;
}

function AiAssistantContent() {
  const params = useParams<{ grade: string; subject: string }>();
  const gradeSlug = params?.grade || "8";
  const subjectSlug = params?.subject || "predmet";

  const gradeNum = getGradeNumber(gradeSlug);
  const subjectLabel = formatSubjectName(subjectSlug);
  const gradeLabel = `${gradeNum}-класс`;

  const quickPrompts = [
    {
      label: "📝 10 суроо түзүп бер",
      prompt: `Бул тема боюнча 5 суроо эмес, 10 суроо түзүп бер (${gradeLabel}, ${subjectLabel}).`,
    },
    {
      label: "📖 Кыскача түшүндүрмө",
      prompt: `${gradeLabel} окуучусуна түшүнүктүү тилде теманы кенен түшүндүрүп бер.`,
    },
    {
      label: "📊 3 деңгээлдүү тапшырма",
      prompt: `Үлгүрүмү ар башка окуучуларга (${gradeLabel}) 3 деңгээлдүү тапшырма түзүп бер.`,
    },
    {
      label: "🎮 Оюн жана презентация идеясы",
      prompt: `Бул темага интерактивдүү оюн жана презентациянын слайд планы боюнча идея бер.`,
    },
    {
      label: "🧠 Мени суракка ал (10 суроо)",
      prompt: "Мени суракка ал: 5 суроо эмес, 10 суроо түзүп бер.",
    },
    {
      label: "💬 Жөн эле сүйлөшөлү",
      prompt: "Салам! Кел жөн эле сүйлөшөлү, бүгүнкү сабак жана маанай тууралуу ой бөлүшөлү.",
    },
  ];

  const [topic, setTopic] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: `Саламатсызбы! Мен ${gradeLabel} • ${subjectLabel} боюнча AI жардамчымын. Каалаган сурооңузга жооп берем, жөн эле сүйлөшө да алам, 3 деңгээлдүү тапшырма даярдайм жана 5 суроо эмес, 10 суроо түзүп берем!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        text: `Саламатсызбы! Мен ${gradeLabel} • ${subjectLabel} боюнча AI жардамчымын. Каалаган сурооңузга жооп берем, жөн эле сүйлөшө да алам жана 5 суроо эмес, 10 суроо түзүп берем!`,
      },
    ]);
  }, [gradeLabel, subjectLabel]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", text: query },
    ];
    setMessages(updatedMessages);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages,
          grade: gradeLabel,
          gradeNumber: gradeNum,
          subject: subjectLabel,
          topic: topic.trim(),
        }),
      });

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Жооп даярдалды, сурооңузду уланта берсеңиз болот.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Сурооңузду уланта бериңиз — мен бул жердемин жана ар кандай суроого жооп берүүгө даярмын.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <header className="border-b border-slate-100 bg-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-2">
          <Link
            href={`/class/${gradeSlug}/${subjectSlug}`}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            ← Артка ({subjectLabel})
          </Link>
          <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
            {gradeLabel} • {subjectLabel}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              🤖 AI жардамчы ({gradeLabel})
            </h1>
            <p className="text-sm text-slate-500">
              {subjectLabel} — эркин сүйлөшүү, түшүндүрмө, тапшырма жана 10 суроо түзүп берүү
            </p>
          </div>

          <div className="w-full md:w-80">
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Учурдагы тема же сабактын тартиби
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Теманы жазыңыз..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((item, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(item.prompt)}
              disabled={loading}
              className="text-xs font-medium bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 bg-slate-50/70 border border-slate-100 rounded-2xl p-4 overflow-y-auto min-h-[380px] max-h-[520px] flex flex-col gap-3">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-indigo-600 text-white self-end rounded-br-sm"
                  : "bg-white text-slate-800 border border-slate-200/80 self-start rounded-bl-sm shadow-2xs"
              }`}
            >
              {msg.text}
            </div>
          ))}

          {loading && (
            <div className="bg-white text-slate-500 border border-slate-200/80 self-start rounded-2xl px-4 py-3 text-sm animate-pulse">
              Жооп даярдалып жатат...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Жөн эле сүйлөшүңүз же каалаган суроо жазыңыз..."
            className="flex-1 px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl transition cursor-pointer disabled:opacity-50"
          >
            Жөнөтүү
          </button>
        </form>
      </main>
    </div>
  );
}

export default function DynamicAiAssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-slate-600 flex items-center justify-center text-sm">
          AI жардамчы жүктөлүүдө...
        </div>
      }
    >
      <AiAssistantContent />
    </Suspense>
  );
}