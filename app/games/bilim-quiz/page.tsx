"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CUSTOM_FOLDER_KEY = "bilim_arena_custom_questions_folder_v1";
const USED_Q_IDS_KEY = "bilim_arena_used_question_ids_v1";
const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
const VALLEY_BG_PATH = "/imagesbilim-valley-bg.png";

type QuestionRow = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  time_limit: number;
  is_user_created?: boolean;
  expires_at?: string | null;
};

type RoomRow = {
  id: string;
  pin_code: string;
  status: "waiting" | "active" | "finished";
  current_question_index: number;
  question_started_at: string | null;
};

type PlayerRow = {
  id: string;
  room_id: string;
  nickname: string;
  score: number;
  streak: number;
  last_answered_q: number;
  updated_at?: string | null;
};

type TourNumber = 1 | 2 | 3;
type QuestionSourceMode = "database" | "custom_folder";
type PlayerPhoneMode = "phone_with_question" | "board_only_buttons";

type HistorySnapshot = {
  tab: "host" | "builder";
  sourceMode: QuestionSourceMode;
  selectedTour: TourNumber;
  roomStatus: "waiting" | "active" | "finished" | null;
  questionIndex: number;
};

const OPTION_LABELS = ["A", "B", "C", "D"] as const;
const OPTION_ICONS = ["🌿", "💎", "☀️", "🔮"] as const;
const CARTOON_AVATARS = [
  "🦊",
  "🐼",
  "🦁",
  "🐸",
  "🐯",
  "🐰",
  "🐻",
  "🦉",
  "🦄",
  "🐲",
  "🐵",
  "🐧",
] as const;

const OPTION_CARD_STYLES = [
  "bg-gradient-to-br from-emerald-50/98 via-teal-50/95 to-white border-emerald-500 text-emerald-950",
  "bg-gradient-to-br from-sky-50/98 via-blue-50/95 to-white border-sky-500 text-sky-950",
  "bg-gradient-to-br from-amber-50/98 via-yellow-50/95 to-white border-amber-500 text-amber-950",
  "bg-gradient-to-br from-violet-50/98 via-purple-50/95 to-white border-violet-500 text-violet-950",
] as const;

const OPTION_BADGE_STYLES = [
  "bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-700/25",
  "bg-gradient-to-br from-sky-600 to-blue-700 text-white shadow-md shadow-sky-700/25",
  "bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-700/25",
  "bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-md shadow-violet-700/25",
] as const;

const TOUR_AWARDS = [
  {
    place: "1-орун",
    trophy: "🏆",
    medal: "🥇",
    title: "Чоң Кубок & Билим Чемпиону",
    badge: "Сыйлык: Чемпиондук Кубок + Ардак Грамота + VIP Белек",
    cardCls:
      "bg-gradient-to-b from-amber-200 via-yellow-100 to-white border-4 border-amber-400 shadow-2xl shadow-amber-300/80 md:-translate-y-4 ring-4 ring-yellow-300/60",
  },
  {
    place: "2-орун",
    trophy: "🥈",
    medal: "🥈",
    title: "Күмүш Медаль & Чебер Оюнчу",
    badge: "Сыйлык: Мактоо баракчасы + Китеп топтому",
    cardCls:
      "bg-gradient-to-b from-sky-200/80 via-indigo-50 to-white border-2 border-sky-400 shadow-xl shadow-sky-200/70",
  },
  {
    place: "3-орун",
    trophy: "🥉",
    medal: "🥉",
    title: "Коло Медаль & Зирек Катышуучу",
    badge: "Сыйлык: Сертификат + Эстелик белек",
    cardCls:
      "bg-gradient-to-b from-rose-200/80 via-amber-50 to-white border-2 border-rose-400 shadow-xl shadow-rose-200/70",
  },
] as const;

const UNIFIED_FONT_STYLE = {
  fontFamily: "'Noto Sans', 'Inter', 'Segoe UI', 'Roboto', 'Arial', sans-serif",
  fontVariantCaps: "normal",
} as const;

function cleanQuestionText(raw: string): string {
  return raw
    .replace(/^\s*\[[^\]]*\]\s*/g, "")
    .replace(/^\s*#\d+\s*/g, "")
    .trim();
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function formatPlayerWithCartoon(player: PlayerRow): string {
  const raw = (player.nickname || "").trim();
  const hasEmoji = /\p{Extended_Pictographic}/u.test(raw);
  if (hasEmoji) return raw || "Оюнчу";
  const avatar =
    CARTOON_AVATARS[hashSeed(`${player.id}:${raw}`) % CARTOON_AVATARS.length];
  return `${avatar} ${raw || "Оюнчу"}`;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray<T>(list: T[], seedStr: string): T[] {
  const rng = mulberry32(hashSeed(seedStr));
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(q: QuestionRow, seedStr: string): QuestionRow {
  const indexed = q.options.map((text, origIdx) => ({
    text,
    isCorrect: origIdx === q.correct_index,
  }));
  const shuffled = shuffleArray(indexed, `${seedStr}:${q.id}`);
  const nextCorrect = Math.max(
    0,
    shuffled.findIndex((item) => item.isCorrect)
  );
  return {
    ...q,
    question: cleanQuestionText(q.question),
    options: shuffled.map((item) => item.text),
    correct_index: nextCorrect,
  };
}

function readUsedQuestionIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(USED_Q_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function markQuestionsAsUsed(ids: string[]) {
  if (typeof window === "undefined" || ids.length === 0) return;
  try {
    const existing = new Set(readUsedQuestionIds());
    ids.forEach((id) => existing.add(String(id)));
    window.localStorage.setItem(USED_Q_IDS_KEY, JSON.stringify([...existing]));
  } catch {
    // ignore storage errors
  }
}

function clearUsedQuestionIds() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(USED_Q_IDS_KEY);
}

function generatePin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateQrDataUrl(text: string): string {
  if (!text) return "";
  return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=8&data=${encodeURIComponent(
    text
  )}`;
}

function readCustomFolderQuestions(): QuestionRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_FOLDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const valid = parsed.filter((item: QuestionRow) => {
      if (!item?.expires_at) return true;
      return new Date(item.expires_at).getTime() > now;
    });
    if (valid.length !== parsed.length) {
      window.localStorage.setItem(CUSTOM_FOLDER_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
}

function writeCustomFolderQuestions(list: QuestionRow[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CUSTOM_FOLDER_KEY, JSON.stringify(list));
}

export default function TeacherBilimQuizPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"host" | "builder">("host");
  const [sourceMode, setSourceMode] = useState<QuestionSourceMode>("database");
  const [playerPhoneMode, setPlayerPhoneMode] =
    useState<PlayerPhoneMode>("phone_with_question");
  const [dbQuestions, setDbQuestions] = useState<QuestionRow[]>([]);
  const [customQuestions, setCustomQuestions] = useState<QuestionRow[]>([]);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);
  const [sessionShownIds, setSessionShownIds] = useState<string[]>([]);
  const [sessionSeed, setSessionSeed] = useState<string>("bilim-arena-init-seed");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [mounted, setMounted] = useState(false);
  const [room, setRoom] = useState<RoomRow | null>(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [revealAnswerAfterTime, setRevealAnswerAfterTime] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [publicBaseUrl, setPublicBaseUrl] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [historyStack, setHistoryStack] = useState<HistorySnapshot[]>([]);
  const skippingHistoryRef = useRef(false);
  const advancingRef = useRef<string | null>(null);
  const revealTimeoutRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastBeepSecRef = useRef<number | null>(null);
  const syncChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const [selectedTour, setSelectedTour] = useState<TourNumber>(1);
  const [tourConfig, setTourConfig] = useState<
    Record<TourNumber, { count: number; seconds: number }>
  >({
    1: { count: 5, seconds: 15 },
    2: { count: 7, seconds: 12 },
    3: { count: 5, seconds: 10 },
  });

  const [draftQ, setDraftQ] = useState("");
  const [draftOpts, setDraftOpts] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
  const [draftCorrect, setDraftCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [draftTime, setDraftTime] = useState(15);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const origin = window.location.origin;
      setPublicBaseUrl(
        origin.includes("localhost") ? "https://bilim-bulagy.kg" : origin
      );
      setCustomQuestions(readCustomFolderQuestions());
      setUsedQuestionIds(readUsedQuestionIds());
      const saved = window.localStorage.getItem("bilim_arena_player_phone_mode");
      if (saved === "phone_with_question" || saved === "board_only_buttons") {
        setPlayerPhoneMode(saved);
      }
      setSessionSeed(`${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (revealTimeoutRef.current !== null) {
        window.clearTimeout(revealTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        const el = stageRef.current || document.documentElement;
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore fullscreen errors
    }
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextClass();
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const playPleasantSound = useCallback(
    (kind: "tick" | "urgent" | "end" | "select" | "next") => {
      if (!soundEnabled) return;
      try {
        const ctx = ensureAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const playTone = (
          freqStart: number,
          freqEnd: number,
          duration: number,
          peakGain: number,
          delay = 0,
          type: OscillatorType = "sine"
        ) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startAt = now + delay;

          osc.type = type;
          osc.frequency.setValueAtTime(freqStart, startAt);
          if (freqEnd !== freqStart) {
            osc.frequency.exponentialRampToValueAtTime(freqEnd, startAt + duration);
          }

          gain.gain.setValueAtTime(0.0001, startAt);
          gain.gain.linearRampToValueAtTime(peakGain, startAt + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(startAt);
          osc.stop(startAt + duration + 0.02);
        };

        if (kind === "tick") {
          playTone(587.33, 587.33, 0.11, 0.09, 0, "sine");
        } else if (kind === "urgent") {
          playTone(783.99, 880.0, 0.14, 0.14, 0, "triangle");
        } else if (kind === "end") {
          playTone(659.25, 659.25, 0.18, 0.12, 0, "sine");
          playTone(523.25, 523.25, 0.28, 0.12, 0.15, "sine");
        } else if (kind === "select") {
          playTone(523.25, 659.25, 0.12, 0.1, 0, "sine");
        } else if (kind === "next") {
          playTone(440.0, 587.33, 0.14, 0.08, 0, "sine");
        }
      } catch {
        // ignore audio errors
      }
    },
    [soundEnabled, ensureAudioContext]
  );

  const loadDbQuestions = useCallback(async () => {
    const nowIso = new Date().toISOString();
    await supabase.from("quiz_questions").delete().lt("expires_at", nowIso);

    const { data, error } = await supabase
      .from("quiz_questions")
      .select("id, question, options, correct_index, time_limit, is_user_created, expires_at")
      .order("id", { ascending: true })
      .limit(1000);

    if (!error && data) {
      const sorted = [...data].sort((a, b) => String(a.id).localeCompare(String(b.id)));
      setDbQuestions(
        sorted.map((row) => ({
          id: String(row.id),
          question: cleanQuestionText(row.question),
          options: Array.isArray(row.options) ? row.options.map(String) : ["", "", "", ""],
          correct_index: Number(row.correct_index) || 0,
          time_limit: Number(row.time_limit) || 15,
          is_user_created: Boolean(row.is_user_created),
          expires_at: row.expires_at ?? null,
        }))
      );
    }
  }, []);

  const loadRoomPlayers = useCallback(async (roomId: string) => {
    const { data, error } = await supabase
      .from("quiz_players")
      .select("id, room_id, nickname, score, streak, last_answered_q, updated_at")
      .eq("room_id", roomId)
      .order("score", { ascending: false })
      .limit(200);

    if (!error && data) {
      setPlayers((data as PlayerRow[]).filter((p) => p.room_id === roomId));
    }
  }, []);

  useEffect(() => {
    void loadDbQuestions();
  }, [loadDbQuestions]);

  const effectiveSeed = useMemo(() => {
    if (room) {
      return `${sessionSeed}-${room.pin_code}`;
    }
    return sessionSeed;
  }, [sessionSeed, room]);

  const shuffledPoolQuestions = useMemo(() => {
    const rawPool =
      sourceMode === "custom_folder" ? readCustomFolderQuestions() : dbQuestions;
    if (rawPool.length === 0) return [];

    const combinedUsed = new Set<string>([
      ...usedQuestionIds.map(String),
      ...sessionShownIds.map(String),
    ]);
    const unusedPool = rawPool.filter((q) => !combinedUsed.has(String(q.id)));
    const candidatePool = unusedPool.length > 0 ? unusedPool : rawPool;

    const sortedPool = [...candidatePool].sort((a, b) =>
      String(a.id).localeCompare(String(b.id))
    );
    const mixedQuestions = shuffleArray(sortedPool, `pool-${effectiveSeed}-${sourceMode}`);
    return mixedQuestions.map((q, idx) =>
      shuffleQuestionOptions(q, `opt-${effectiveSeed}-${idx}-${q.id}`)
    );
  }, [
    sourceMode,
    customQuestions,
    dbQuestions,
    usedQuestionIds,
    sessionShownIds,
    effectiveSeed,
  ]);

  const remainingUnusedCount = useMemo(() => {
    const rawPool =
      sourceMode === "custom_folder" ? customQuestions : dbQuestions;
    if (rawPool.length === 0) return 0;
    const combinedUsed = new Set<string>([
      ...usedQuestionIds.map(String),
      ...sessionShownIds.map(String),
    ]);
    const unused = rawPool.filter((q) => !combinedUsed.has(String(q.id))).length;
    return unused === 0 ? rawPool.length : unused;
  }, [sourceMode, customQuestions, dbQuestions, usedQuestionIds, sessionShownIds]);

  const tourQuestions = useMemo(() => {
    if (shuffledPoolQuestions.length === 0) return [];
    if (sourceMode === "custom_folder") {
      return shuffledPoolQuestions;
    }
    const desiredCount = Math.max(1, tourConfig[selectedTour].count);
    return shuffledPoolQuestions.slice(0, desiredCount);
  }, [shuffledPoolQuestions, sourceMode, selectedTour, tourConfig]);

  const currentQuestion = useMemo(() => {
    if (!room || tourQuestions.length === 0) return null;
    return tourQuestions[room.current_question_index] ?? null;
  }, [room, tourQuestions]);

  const activeSeconds = tourConfig[selectedTour].seconds;

  const broadcastRoomSync = useCallback(
    (
      targetRoom: RoomRow,
      questionsList: QuestionRow[],
      secondsVal: number,
      seedVal: string
    ) => {
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            `bilim_arena_room_questions_${targetRoom.pin_code}`,
            JSON.stringify({
              questions: questionsList,
              seconds: secondsVal,
              seed: seedVal,
              sourceMode,
              selectedTour,
              updatedAt: Date.now(),
            })
          );
        } catch {
          // ignore storage errors
        }
      }

      if (syncChannelRef.current) {
        void syncChannelRef.current.send({
          type: "broadcast",
          event: "room_sync",
          payload: {
            room: targetRoom,
            questions: questionsList,
            seconds: secondsVal,
            seed: seedVal,
            sourceMode,
            selectedTour,
          },
        });
      }
    },
    [sourceMode, selectedTour]
  );

  useEffect(() => {
    if (!room?.id) {
      setPlayers([]);
      syncChannelRef.current = null;
      return;
    }
    void loadRoomPlayers(room.id);

    const channel = supabase
      .channel(`room-host-${room.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "quiz_players",
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          void loadRoomPlayers(room.id);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "quiz_rooms",
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          if (skippingHistoryRef.current) return;
          const nextRoom = payload.new as RoomRow;
          setRoom(nextRoom);
          setRevealAnswerAfterTime(false);
          broadcastRoomSync(nextRoom, tourQuestions, activeSeconds, effectiveSeed);
        }
      )
      .on("broadcast", { event: "request_sync" }, () => {
        broadcastRoomSync(room, tourQuestions, activeSeconds, effectiveSeed);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          broadcastRoomSync(room, tourQuestions, activeSeconds, effectiveSeed);
        }
      });

    syncChannelRef.current = channel;

    return () => {
      syncChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [room?.id, loadRoomPlayers, broadcastRoomSync, tourQuestions, activeSeconds, effectiveSeed]);

  useEffect(() => {
    if (!room || room.status !== "active" || !currentQuestion) return;
    markQuestionsAsUsed([currentQuestion.id]);
    setSessionShownIds((prev) =>
      prev.includes(String(currentQuestion.id))
        ? prev
        : [...prev, String(currentQuestion.id)]
    );
  }, [room?.id, room?.status, room?.current_question_index, currentQuestion?.id]);

  const recordStep = useCallback(() => {
    if (skippingHistoryRef.current) return;
    setHistoryStack((prev) => [
      ...prev.slice(-29),
      {
        tab,
        sourceMode,
        selectedTour,
        roomStatus: room ? room.status : null,
        questionIndex: room ? room.current_question_index : 0,
      },
    ]);
  }, [tab, sourceMode, selectedTour, room]);

  const advanceToIndex = useCallback(
    async (targetRoom: RoomRow, nextIdx: number, pushHistory = true) => {
      if (revealTimeoutRef.current !== null) {
        window.clearTimeout(revealTimeoutRef.current);
        revealTimeoutRef.current = null;
      }

      if (pushHistory) recordStep();

      const lockKey = `${targetRoom.id}:${targetRoom.current_question_index}->${nextIdx}`;
      if (advancingRef.current === lockKey) return;
      advancingRef.current = lockKey;

      setRevealAnswerAfterTime(false);
      lastBeepSecRef.current = null;

      if (nextIdx >= tourQuestions.length) {
        const allIds = tourQuestions.map((q) => String(q.id));
        markQuestionsAsUsed(allIds);
        const nextUsed = readUsedQuestionIds();
        setUsedQuestionIds(nextUsed);
        const totalPool =
          sourceMode === "custom_folder" ? customQuestions : dbQuestions;
        if (totalPool.length > 0 && nextUsed.length >= totalPool.length) {
          clearUsedQuestionIds();
          setUsedQuestionIds([]);
          setSessionShownIds([]);
        }
        const { data } = await supabase
          .from("quiz_rooms")
          .update({ status: "finished" })
          .eq("id", targetRoom.id)
          .select()
          .single();
        if (data) {
          const finishedRoom = data as RoomRow;
          setRoom(finishedRoom);
          broadcastRoomSync(finishedRoom, tourQuestions, activeSeconds, effectiveSeed);
        }
        return;
      }

      const startedAtIso = new Date().toISOString();
      const { data } = await supabase
        .from("quiz_rooms")
        .update({
          status: "active",
          current_question_index: nextIdx,
          question_started_at: startedAtIso,
        })
        .eq("id", targetRoom.id)
        .select()
        .single();

      if (data) {
        const activeRoom = data as RoomRow;
        setRoom(activeRoom);
        broadcastRoomSync(activeRoom, tourQuestions, activeSeconds, effectiveSeed);
      }
    },
    [
      tourQuestions,
      recordStep,
      sourceMode,
      customQuestions,
      dbQuestions,
      broadcastRoomSync,
      activeSeconds,
      effectiveSeed,
    ]
  );

  const triggerTimeExpiredRevealAndAdvance = useCallback(
    (targetRoom: RoomRow) => {
      if (revealAnswerAfterTime) return;
      setRevealAnswerAfterTime(true);
      playPleasantSound("end");
      if (revealTimeoutRef.current !== null) {
        window.clearTimeout(revealTimeoutRef.current);
      }
      revealTimeoutRef.current = window.setTimeout(() => {
        void advanceToIndex(targetRoom, targetRoom.current_question_index + 1, false);
      }, 2200);
    },
    [revealAnswerAfterTime, playPleasantSound, advanceToIndex]
  );

  useEffect(() => {
    if (!room || room.status !== "active" || !currentQuestion) {
      setTimeLeft(0);
      setRevealAnswerAfterTime(false);
      return;
    }

    const startMs = room.question_started_at
      ? new Date(room.question_started_at).getTime()
      : Date.now();

    const tick = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      const rem = Math.max(0, activeSeconds - elapsed);
      setTimeLeft(rem);

      if (rem > 0 && lastBeepSecRef.current !== rem) {
        lastBeepSecRef.current = rem;
        playPleasantSound(rem <= 3 ? "urgent" : "tick");
      }

      if (rem === 0 && lastBeepSecRef.current !== 0) {
        lastBeepSecRef.current = 0;
        triggerTimeExpiredRevealAndAdvance(room);
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [room, currentQuestion, activeSeconds, triggerTimeExpiredRevealAndAdvance, playPleasantSound]);

  const answeredPlayersThisRound = useMemo(() => {
    if (!room) return [];
    return players
      .filter((p) => p.last_answered_q === room.current_question_index)
      .sort((a, b) => {
        const ta = a.updated_at ? new Date(a.updated_at).getTime() : 0;
        const tb = b.updated_at ? new Date(b.updated_at).getTime() : 0;
        return ta - tb;
      });
  }, [players, room]);

  const answeredThisRoundCount = answeredPlayersThisRound.length;

  useEffect(() => {
    if (!room || room.status !== "active" || revealAnswerAfterTime) return;
    if (players.length > 0 && answeredThisRoundCount >= players.length) {
      triggerTimeExpiredRevealAndAdvance(room);
    }
  }, [
    room,
    players.length,
    answeredThisRoundCount,
    revealAnswerAfterTime,
    triggerTimeExpiredRevealAndAdvance,
  ]);

  const createNewRoom = async () => {
    ensureAudioContext();
    recordStep();
    const freshCustom = readCustomFolderQuestions();
    setCustomQuestions(freshCustom);
    await loadDbQuestions();

    const pool = sourceMode === "custom_folder" ? freshCustom : dbQuestions;
    if (pool.length === 0) {
      setStatusMsg(
        sourceMode === "custom_folder"
          ? "Өзүнчө папкада азырынча суроо жок. Алгач «Суроо кошуу» бөлүмүнөн суроо түзүңүз."
          : "Базада суроолор табылган жок."
      );
      return;
    }

    let currentUsed = readUsedQuestionIds();
    const combined = new Set<string>([
      ...currentUsed.map(String),
      ...sessionShownIds.map(String),
    ]);
    const unusedCount = pool.filter((q) => !combined.has(String(q.id))).length;
    if (unusedCount === 0) {
      clearUsedQuestionIds();
      currentUsed = [];
      setSessionShownIds([]);
    }
    setUsedQuestionIds(currentUsed);

    const nextSeed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setSessionSeed(nextSeed);

    advancingRef.current = null;
    setRevealAnswerAfterTime(false);
    setPlayers([]);
    setLoadingRoom(true);
    setStatusMsg("");

    if (room?.id) {
      await supabase.from("quiz_players").delete().eq("room_id", room.id);
    }

    const pin = generatePin();
    const { data, error } = await supabase
      .from("quiz_rooms")
      .insert({
        pin_code: pin,
        status: "waiting",
        current_question_index: 0,
        question_started_at: null,
      })
      .select()
      .single();

    setLoadingRoom(false);

    if (error || !data) {
      setStatusMsg("Бөлмө түзүүдө ката чыкты: " + (error?.message ?? ""));
      return;
    }

    const createdRoom = data as RoomRow;
    await supabase.from("quiz_players").delete().eq("room_id", createdRoom.id);
    setRoom(createdRoom);
    setPlayers([]);
    setStatusMsg(
      `Жаңы оюн ачылды! PIN: ${pin}. Калган жаңы суроолор: ${
        unusedCount === 0 ? pool.length : unusedCount
      }/${pool.length}.`
    );
  };

  const handleSelectTour = async (t: TourNumber) => {
    recordStep();
    advancingRef.current = null;
    setRevealAnswerAfterTime(false);
    setSelectedTour(t);
    setSessionSeed(`${Date.now()}-${t}-${Math.random().toString(36).slice(2, 6)}`);
    if (room) {
      await supabase.from("quiz_players").delete().eq("room_id", room.id);
      setPlayers([]);
      const { data } = await supabase
        .from("quiz_rooms")
        .update({
          status: "waiting",
          current_question_index: 0,
          question_started_at: null,
        })
        .eq("id", room.id)
        .select()
        .single();
      if (data) setRoom(data as RoomRow);
    }
  };

  const handleSourceChange = (mode: QuestionSourceMode) => {
    recordStep();
    advancingRef.current = null;
    setSourceMode(mode);
    setSessionSeed(`${Date.now()}-${mode}-${Math.random().toString(36).slice(2, 6)}`);
    setCustomQuestions(readCustomFolderQuestions());
    setUsedQuestionIds(readUsedQuestionIds());
    setStatusMsg(
      mode === "custom_folder"
        ? "Өзүнчө тест папкасы (12 саат сакталат) тандалды."
        : "Негизги база тандалды."
    );
  };

  const handlePhoneModeChange = (mode: PlayerPhoneMode) => {
    setPlayerPhoneMode(mode);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("bilim_arena_player_phone_mode", mode);
    }
    setStatusMsg(
      mode === "phone_with_question"
        ? "Настройка: Окуучунун телефонуна суроо жана варианттар чыгып, ошол жактан белгилейт."
        : "Настройка: Суроо толук интерактивдүү доскадан окулуп, окуучу телефонунан белгилейт."
    );
  };

  const handleAddCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftQ.trim() || draftOpts.some((o) => !o.trim())) return;

    const now = Date.now();
    const newItem: QuestionRow = {
      id: `custom-${now}-${Math.random().toString(36).slice(2, 7)}`,
      question: cleanQuestionText(draftQ.trim()),
      options: [
        draftOpts[0].trim(),
        draftOpts[1].trim(),
        draftOpts[2].trim(),
        draftOpts[3].trim(),
      ],
      correct_index: draftCorrect,
      time_limit: Math.max(5, Math.min(120, draftTime)),
      is_user_created: true,
      expires_at: new Date(now + TWELVE_HOURS_MS).toISOString(),
    };

    const currentList = readCustomFolderQuestions();
    const updatedList = [...currentList, newItem];
    writeCustomFolderQuestions(updatedList);
    setCustomQuestions(updatedList);

    setDraftQ("");
    setDraftOpts(["", "", "", ""]);
    setDraftCorrect(0);
    setDraftTime(15);
    setStatusMsg("Суроо өзүнчө папкага сакталды — 12 саат бою сакталат.");
  };

  const handleDeleteCustomQuestion = (id: string) => {
    const updated = readCustomFolderQuestions().filter((q) => q.id !== id);
    writeCustomFolderQuestions(updated);
    setCustomQuestions(updated);
  };

  const handleStepBack = useCallback(async () => {
    if (revealTimeoutRef.current !== null) {
      window.clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
    skippingHistoryRef.current = true;
    advancingRef.current = null;
    setRevealAnswerAfterTime(false);
    lastBeepSecRef.current = null;
    setStatusMsg("");

    if (tab === "builder") {
      setTab("host");
      window.setTimeout(() => {
        skippingHistoryRef.current = false;
      }, 200);
      return;
    }

    if (room && room.status === "finished") {
      const targetIdx = Math.max(0, tourQuestions.length - 1);
      const nextStartedAt = new Date().toISOString();
      const { data } = await supabase
        .from("quiz_rooms")
        .update({
          status: "active",
          current_question_index: targetIdx,
          question_started_at: nextStartedAt,
        })
        .eq("id", room.id)
        .select()
        .single();
      if (data) {
        const nextR = data as RoomRow;
        setRoom(nextR);
        broadcastRoomSync(nextR, tourQuestions, activeSeconds, effectiveSeed);
      }
      window.setTimeout(() => {
        skippingHistoryRef.current = false;
      }, 250);
      return;
    }

    if (room && room.status === "active" && room.current_question_index > 0) {
      const prevIdx = room.current_question_index - 1;
      const nextStartedAt = new Date().toISOString();
      const { data } = await supabase
        .from("quiz_rooms")
        .update({
          status: "active",
          current_question_index: prevIdx,
          question_started_at: nextStartedAt,
        })
        .eq("id", room.id)
        .select()
        .single();
      if (data) {
        const nextR = data as RoomRow;
        setRoom(nextR);
        broadcastRoomSync(nextR, tourQuestions, activeSeconds, effectiveSeed);
      }
      window.setTimeout(() => {
        skippingHistoryRef.current = false;
      }, 250);
      return;
    }

    if (room && room.status === "active" && room.current_question_index === 0) {
      const { data } = await supabase
        .from("quiz_rooms")
        .update({
          status: "waiting",
          current_question_index: 0,
          question_started_at: null,
        })
        .eq("id", room.id)
        .select()
        .single();
      if (data) {
        const nextR = data as RoomRow;
        setRoom(nextR);
        broadcastRoomSync(nextR, tourQuestions, activeSeconds, effectiveSeed);
      }
      window.setTimeout(() => {
        skippingHistoryRef.current = false;
      }, 250);
      return;
    }

    router.push("/");
  }, [
    tab,
    room,
    tourQuestions,
    activeSeconds,
    effectiveSeed,
    broadcastRoomSync,
    router,
  ]);

  const joinUrl = useMemo(() => {
    const base =
      publicBaseUrl ||
      (mounted && typeof window !== "undefined"
        ? window.location.origin.includes("localhost")
          ? "https://bilim-bulagy.kg"
          : window.location.origin
        : "https://bilim-bulagy.kg");
    const cleanBase = base.replace(/\/+$/, "");
    const params = new URLSearchParams();
    if (room) {
      params.set("pin", room.pin_code);
      params.set("roomId", room.id);
      params.set("status", room.status);
      params.set("q", String(room.current_question_index));
      if (room.question_started_at) {
        params.set("startedAt", room.question_started_at);
      }
    }
    if (playerPhoneMode === "board_only_buttons") params.set("mode", "board");
    params.set("seed", effectiveSeed);
    params.set("source", sourceMode);
    params.set("tour", String(selectedTour));
    params.set("c1", String(Math.max(1, tourConfig[1].count)));
    params.set("c2", String(Math.max(1, tourConfig[2].count)));
    params.set("c3", String(Math.max(1, tourConfig[3].count)));
    params.set("sec", String(Math.max(5, tourConfig[selectedTour].seconds)));
    return `${cleanBase}/games/bilim-quiz/play?${params.toString()}`;
  }, [
    mounted,
    publicBaseUrl,
    room,
    playerPhoneMode,
    effectiveSeed,
    sourceMode,
    selectedTour,
    tourConfig,
  ]);

  useEffect(() => {
    if (!mounted) return;
    setQrDataUrl(generateQrDataUrl(joinUrl));
  }, [mounted, joinUrl]);

  const shareText = useMemo(() => {
    const modeLabel =
      sourceMode === "custom_folder" ? "Өзүнчө тест" : `${selectedTour}-тур`;
    return room
      ? `Билим Арена (${modeLabel}) оюнуна кошулуңуз! PIN код: ${room.pin_code}. Шилтеме: ${joinUrl}`
      : `Билим Арена оюнуна кошулуңуз: ${joinUrl}`;
  }, [room, sourceMode, selectedTour, joinUrl]);

  const whatsappUrl = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(shareText)}`,
    [shareText]
  );

  const telegramUrl = useMemo(
    () =>
      `https://t.me/share/url?url=${encodeURIComponent(joinUrl)}&text=${encodeURIComponent(
        room
          ? `PIN код: ${room.pin_code} (${sourceMode === "custom_folder" ? "Өзүнчө тест" : `${selectedTour}-тур`})`
          : "Билим Арена оюну"
      )}`,
    [joinUrl, room, sourceMode, selectedTour]
  );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg("Шилтеме: " + joinUrl);
    }
  };

  const renderSinglePageActiveQuestion = () => {
    if (!room || room.status !== "active" || !currentQuestion) return null;

    const progressPct = Math.max(
      0,
      Math.min(100, (timeLeft / Math.max(1, activeSeconds)) * 100)
    );
    const showCorrectNow = revealAnswerAfterTime || timeLeft === 0;

    return (
      <div
        style={UNIFIED_FONT_STYLE}
        className="w-full max-w-[1440px] mx-auto bg-white/95 backdrop-blur-md border-2 border-indigo-300 rounded-3xl p-4 sm:p-7 shadow-xl shadow-indigo-950/15 space-y-4"
      >
        <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              timeLeft <= 3
                ? "bg-gradient-to-r from-rose-500 to-red-600"
                : "bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-100 text-indigo-950 border border-indigo-300">
            <span>🎯</span>
            <span>
              {sourceMode === "custom_folder" ? "Өзүнчө тест" : `${selectedTour}-тур`} •
              Суроо {room.current_question_index + 1}/{tourQuestions.length}
            </span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                ensureAudioContext();
                setSoundEnabled((s) => !s);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-950 border border-slate-300 text-xs font-bold cursor-pointer transition active:scale-95"
            >
              <span>{soundEnabled ? "🔊" : "🔇"}</span>
              <span>{soundEnabled ? "Үн" : "Өчүк"}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-105 text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95"
            >
              <span>{isFullscreen ? "🗗" : "⛶"}</span>
              <span>{isFullscreen ? "Кичирейтүү" : "Толук экран"}</span>
            </button>

            <span
              className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-sm sm:text-base font-extrabold transition-transform ${
                timeLeft <= 3
                  ? "bg-rose-600 text-white animate-bounce shadow-md shadow-rose-500/30"
                  : "bg-amber-300 text-amber-950 border border-amber-500"
              }`}
            >
              <span>⏳</span>
              <span>{timeLeft} сек</span>
            </span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-center text-slate-950 leading-tight py-2">
          {cleanQuestionText(currentQuestion.question)}
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-4 items-stretch">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQuestion.options.map((opt, idx) => {
              const isRightOption = idx === currentQuestion.correct_index;
              const stateRing = showCorrectNow
                ? isRightOption
                  ? "ring-4 ring-emerald-500 border-emerald-700 scale-[1.01]"
                  : "opacity-75"
                : "";

              return (
                <div
                  key={idx}
                  className={`${OPTION_CARD_STYLES[idx % 4]} ${stateRing} border-2 rounded-3xl p-4 sm:p-5 min-h-[96px] sm:min-h-[112px] flex items-center justify-between gap-3 text-left shadow-md transition-all duration-200 cursor-default select-none`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ${
                        OPTION_BADGE_STYLES[idx % 4]
                      } flex items-center justify-center font-extrabold text-lg sm:text-xl shrink-0`}
                    >
                      {OPTION_LABELS[idx]}
                    </span>
                    <span className="text-lg sm:text-2xl font-extrabold leading-snug break-words">
                      {opt}
                    </span>
                  </div>
                  <span className="text-2xl sm:text-3xl shrink-0 opacity-90">
                    {showCorrectNow && isRightOption ? "✅" : OPTION_ICONS[idx % 4]}
                  </span>
                </div>
              );
            })}
          </div>

          <aside className="bg-gradient-to-b from-indigo-50 via-white to-sky-50 border-2 border-indigo-200 rounded-3xl p-4 flex flex-col justify-between items-center text-center shadow-md">
            <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">
              📊 Жооп бергендер
            </div>

            <div className="my-2 flex flex-col items-center justify-center">
              <span className="text-4xl sm:text-5xl font-extrabold text-indigo-700 leading-none">
                {answeredThisRoundCount}
              </span>
              <span className="text-xs font-bold text-slate-600 mt-1">
                / {players.length} окуучу
              </span>
            </div>

            <div className="w-full h-24 bg-slate-200/90 rounded-2xl p-1.5 flex items-end justify-center overflow-hidden border border-indigo-100">
              <div
                className="w-full rounded-xl bg-gradient-to-t from-emerald-600 via-teal-500 to-sky-400 transition-all duration-300"
                style={{
                  height: `${
                    players.length > 0
                      ? Math.max(8, Math.min(100, (answeredThisRoundCount / players.length) * 100))
                      : 8
                  }%`,
                }}
              />
            </div>

            <div className="text-[11px] font-bold text-slate-700 mt-2">
              {showCorrectNow
                ? `✅ Туура жооп: ${OPTION_LABELS[currentQuestion.correct_index]}`
                : "Убакыт бүткөндө туура жооп чыгат"}
            </div>
          </aside>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-indigo-200 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-900">
          <span className="text-indigo-950 font-extrabold">
            ✍️ Белгилегендер ({answeredThisRoundCount}/{players.length}):
          </span>
          {answeredPlayersThisRound.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {answeredPlayersThisRound.map((p, idx) => (
                <span
                  key={p.id}
                  className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-950 border border-indigo-200 font-bold"
                >
                  {idx + 1}. {formatPlayerWithCartoon(p)}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-slate-600 font-semibold">
              Азырынча эч ким белгилей элек
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-blue-100">
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-2xl px-4 py-2 shadow-md flex items-center gap-2.5">
              <span className="text-lg">🔑</span>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-100 leading-none">
                  PIN КОД
                </span>
                <span className="text-xl sm:text-2xl font-extrabold tracking-widest text-white leading-tight">
                  {room.pin_code}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              title="QR кодду чоңойтуу"
              className="bg-white p-1.5 rounded-2xl border-2 border-blue-300 shadow-sm hover:scale-105 transition cursor-pointer flex items-center gap-2 pr-3"
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR код"
                  width={50}
                  height={50}
                  className="w-[50px] h-[50px] object-contain rounded-lg"
                />
              ) : (
                <div className="w-[50px] h-[50px] rounded-lg bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">
                  QR
                </div>
              )}
              <span className="text-xs font-extrabold text-blue-700">
                🔍 QR Чоңойтуу
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playPleasantSound("next");
              void advanceToIndex(room, room.current_question_index + 1, true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-105 text-white text-sm font-bold shadow-md cursor-pointer transition active:scale-95"
          >
            <span>Кийинки суроо</span>
            <span>→</span>
          </button>
        </div>
      </div>
    );
  };

  const valleyBackgroundStyle = {
    backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0.22) 0%, rgba(224, 242, 254, 0.24) 48%, rgba(15, 23, 42, 0.28) 100%), url("${VALLEY_BG_PATH}")`,
    backgroundSize: "cover",
    backgroundPosition: "center bottom",
    backgroundRepeat: "no-repeat",
    backgroundAttachment: "fixed",
  } as const;

  return (
    <div
      ref={stageRef}
      style={{ ...UNIFIED_FONT_STYLE, ...valleyBackgroundStyle }}
      className="relative min-h-screen overflow-x-clip bg-gradient-to-br from-sky-200 via-blue-100 to-amber-100 text-slate-950 flex flex-col"
    >
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleStepBack()}
            className="px-4 py-2 rounded-2xl bg-white/94 backdrop-blur-md hover:bg-amber-50 border-2 border-indigo-300 text-sm font-bold text-indigo-950 shadow-md transition active:scale-95 cursor-pointer"
          >
            ← Артка
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-2xl bg-white/92 backdrop-blur-md hover:bg-white border border-indigo-200 text-sm font-semibold text-slate-900 shadow-sm transition"
          >
            🏠 Башкы бет
          </Link>
          <Link
            href={joinUrl}
            target="_blank"
            className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:brightness-105 text-sm font-bold text-white shadow-md shadow-emerald-950/15 transition active:scale-95"
          >
            📱 Оюнчу бети
          </Link>
        </div>

        <div className="flex items-center gap-1.5 bg-white/92 backdrop-blur-md p-1.5 rounded-2xl border-2 border-indigo-300 shadow-md">
          <button
            type="button"
            onClick={() => {
              recordStep();
              setTab("host");
            }}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === "host"
                ? "bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 text-white shadow-sm"
                : "text-slate-900 hover:bg-indigo-50"
            }`}
          >
            🎤 Алып баруучу
          </button>
          <button
            type="button"
            onClick={() => {
              recordStep();
              setTab("builder");
            }}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === "builder"
                ? "bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white shadow-sm"
                : "text-slate-900 hover:bg-violet-50"
            }`}
          >
            ➕ Суроо кошуу ({customQuestions.length})
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 space-y-4">
        {statusMsg && (
          <div className="bg-emerald-50/96 backdrop-blur-md border-2 border-emerald-500 text-emerald-950 rounded-2xl px-4 py-2.5 text-sm font-bold shadow-md transition-all duration-300">
            {statusMsg}
          </div>
        )}

        {tab === "host" && room?.status === "active" && currentQuestion ? (
          renderSinglePageActiveQuestion()
        ) : (
          <>
            {tab === "host" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                <div className="bg-white/92 backdrop-blur-md border-2 border-indigo-200 rounded-3xl p-6 shadow-xl shadow-indigo-950/15 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <span className="text-base font-extrabold text-indigo-950 flex items-center gap-1.5">
                      <span>📚</span>
                      <span>Тест булагын жана турду тандоо</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSourceChange("database")}
                        className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                          sourceMode === "database"
                            ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm"
                            : "bg-indigo-50 text-indigo-950 border border-indigo-200 hover:bg-indigo-100"
                        }`}
                      >
                        🗄️ База ({remainingUnusedCount}/{dbQuestions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSourceChange("custom_folder")}
                        className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                          sourceMode === "custom_folder"
                            ? "bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-slate-950 shadow-sm"
                            : "bg-amber-50 text-amber-950 border border-amber-300 hover:bg-amber-100"
                        }`}
                      >
                        📁 Өзүнчө папка ({customQuestions.length})
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50/95 border border-indigo-200 rounded-2xl p-4 space-y-2.5">
                    <div className="text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                      <span>⚙️</span>
                      <span>Настройка — Окуучунун телефонунда кандай көрүнсүн?</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handlePhoneModeChange("phone_with_question")}
                        className={`px-4 py-3 rounded-xl text-left text-xs sm:text-sm font-bold border transition cursor-pointer ${
                          playerPhoneMode === "phone_with_question"
                            ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-indigo-700 shadow-sm"
                            : "bg-white text-slate-900 border-slate-300 hover:bg-sky-50"
                        }`}
                      >
                        📱 1. Суроо өз телефонуна чыгып, ошол жактан белгилейт
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePhoneModeChange("board_only_buttons")}
                        className={`px-4 py-3 rounded-xl text-left text-xs sm:text-sm font-bold border transition cursor-pointer ${
                          playerPhoneMode === "board_only_buttons"
                            ? "bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 text-slate-950 border-amber-600 shadow-sm"
                            : "bg-white text-slate-900 border-slate-300 hover:bg-amber-50"
                        }`}
                      >
                        🖥️ 2. Доскадан окуп, өз телефонунан гана белгилейт
                      </button>
                    </div>
                  </div>

                  {sourceMode === "database" ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="text-sm font-bold text-slate-800">Турду тандаңыз:</span>
                        <div className="flex items-center gap-2">
                          {([1, 2, 3] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => void handleSelectTour(t)}
                              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition active:scale-95 cursor-pointer ${
                                selectedTour === t
                                  ? "bg-amber-400 text-slate-950 border border-amber-600 shadow-sm"
                                  : "bg-white text-slate-800 hover:bg-slate-100 border border-slate-300"
                              }`}
                            >
                              {t}-тур
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            {selectedTour}-турдагы суроо саны
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={tourConfig[selectedTour].count}
                            onChange={(e) => {
                              const val = Math.max(1, Math.min(100, Number(e.target.value) || 5));
                              setTourConfig((prev) => ({
                                ...prev,
                                [selectedTour]: { ...prev[selectedTour], count: val },
                              }));
                            }}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-950"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            Ар бир суроого убакыт (сек)
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={120}
                            value={tourConfig[selectedTour].seconds}
                            onChange={(e) => {
                              const val = Math.max(5, Math.min(120, Number(e.target.value) || 15));
                              setTourConfig((prev) => ({
                                ...prev,
                                [selectedTour]: { ...prev[selectedTour], seconds: val },
                              }));
                            }}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-950"
                          />
                        </div>

                        <div className="flex flex-col justify-end">
                          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-100 border border-emerald-400 text-xs sm:text-sm font-extrabold text-emerald-950 text-center">
                            ⏱️ {tourQuestions.length} суроо • {activeSeconds} сек
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="bg-amber-100/95 border border-amber-400 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-bold text-amber-950">
                        📁 Өзүнчө папкадагы суроолор (12 саат сакталат): {tourQuestions.length} суроо
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          recordStep();
                          setTab("builder");
                        }}
                        className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold cursor-pointer shadow-xs"
                      >
                        + Суроо кошуу
                      </button>
                    </div>
                  )}
                </div>

                <div className="bg-white/92 backdrop-blur-md border-2 border-indigo-200 rounded-3xl p-6 shadow-xl shadow-indigo-950/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                  <div className="space-y-3 flex-1 min-w-0">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        🌐 Катышуучулар кире турган дарек (домен же IP)
                      </label>
                      <input
                        type="text"
                        value={publicBaseUrl}
                        onChange={(e) => setPublicBaseUrl(e.target.value)}
                        placeholder="https://bilim-bulagy.kg же http://192.168.1.50:3000"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-indigo-200 text-xs sm:text-sm font-bold text-indigo-950"
                      />
                    </div>

                    <div className="text-xs sm:text-sm text-slate-800 font-semibold">
                      🔗 Шилтеме:{" "}
                      <a
                        href={joinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 underline font-bold break-all"
                      >
                        {joinUrl}
                      </a>
                    </div>

                    {room ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl px-4 py-2">
                          <span className="text-xs font-bold text-amber-800 block">🔑 PIN код</span>
                          <span className="text-3xl font-extrabold tracking-widest text-blue-700">
                            {room.pin_code}
                          </span>
                        </div>
                        <div className="px-4 py-2.5 rounded-2xl bg-amber-200/90 border border-amber-400 text-xs sm:text-sm font-extrabold text-amber-950">
                          👥 Катышуучулар: {players.length}
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm font-bold text-indigo-950">
                        {sourceMode === "custom_folder"
                          ? "Өзүнчө тестти баштоо үчүн бөлмө ачыңыз."
                          : `${selectedTour}-турду баштоо үчүн бөлмө ачыңыз.`}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={copyLink}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs sm:text-sm font-bold text-slate-900 transition active:scale-95 cursor-pointer"
                      >
                        {copied ? "📋 Көчүрүлдү ✓" : "📋 Шилтемени көчүрүү"}
                      </button>

                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95"
                      >
                        💬 WhatsApp группага
                      </a>

                      <a
                        href={telegramUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95"
                      >
                        ✈️ Telegram группага
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-2.5 shrink-0 mx-auto sm:mx-0">
                    <button
                      type="button"
                      onClick={() => setQrModalOpen(true)}
                      title="Чоңойтуп көрүү"
                      className="bg-white p-3 rounded-3xl border-2 border-indigo-300 shadow-md hover:shadow-lg hover:scale-[1.03] transition-all duration-300 cursor-pointer"
                    >
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Оюнга кошулуу QR коду"
                          width={150}
                          height={150}
                          className="w-[150px] h-[150px] object-contain rounded-xl"
                        />
                      ) : (
                        <div className="w-[150px] h-[150px] rounded-xl bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">
                          QR жүктөлүүдө...
                        </div>
                      )}
                    </button>
                    <span className="text-xs text-slate-900 font-bold bg-white/90 border border-slate-200 px-2.5 py-0.5 rounded-full">
                      🔍 Басып чоңойтуңуз
                    </span>

                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        disabled={loadingRoom}
                        onClick={() => void createNewRoom()}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer"
                      >
                        {loadingRoom ? "Ачылууда..." : room ? "🔄 Жаңы бөлмө" : "🚪 Бөлмө ачуу"}
                      </button>

                      {room && room.status === "waiting" && (
                        <button
                          type="button"
                          onClick={() => {
                            ensureAudioContext();
                            playPleasantSound("next");
                            void advanceToIndex(room, 0, true);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer"
                        >
                          🚀 Баштоо
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "host" && (
              <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5 items-start">
                <div>
                  {!room && (
                    <div className="bg-white/92 backdrop-blur-md border-2 border-indigo-200 rounded-3xl p-8 text-center shadow-xl shadow-indigo-950/15 space-y-2">
                      <h1 className="text-2xl font-extrabold text-indigo-950">
                        🏆{" "}
                        {sourceMode === "custom_folder"
                          ? "Билим Арена — Өзүнчө тест папкасы"
                          : `Билим Арена — ${selectedTour}-тур`}
                      </h1>
                      <p className="text-sm text-slate-800 font-semibold">
                        «Бөлмө ачуу» баскычын басыңыз. Оюн башталганда суроо чоң экранда автоматтык ачылат.
                      </p>
                    </div>
                  )}

                  {room && room.status === "waiting" && (
                    <div className="bg-white/92 backdrop-blur-md border-2 border-indigo-200 rounded-3xl p-8 text-center shadow-xl shadow-indigo-950/15 space-y-2">
                      <div className="inline-block px-4 py-1 rounded-full bg-indigo-100 border border-indigo-300 text-xs sm:text-sm font-bold text-indigo-950">
                        ⏳ {sourceMode === "custom_folder" ? "Өзүнчө тест" : `${selectedTour}-тур`} • Күтүү режими
                      </div>
                      <h1 className="text-2xl font-extrabold text-slate-950">
                        Оюнга кошулуңуздар! ✨
                      </h1>
                      <p className="text-sm text-slate-800 font-semibold">
                        PIN код: <span className="font-extrabold text-blue-700">{room.pin_code}</span> • Суроо:{" "}
                        <span className="font-extrabold text-slate-950">{tourQuestions.length}</span> • Убакыт:{" "}
                        <span className="font-extrabold text-slate-950">{activeSeconds} сек</span>
                      </p>
                    </div>
                  )}
                </div>

                <aside className="bg-white/92 backdrop-blur-md border-2 border-indigo-200 rounded-3xl p-6 shadow-xl shadow-indigo-950/15 space-y-3">
                  <h2 className="text-base font-extrabold text-indigo-950 flex items-center gap-1.5">
                    <span>🏅</span>
                    <span>Рейтинг ({players.length})</span>
                  </h2>
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {players.slice(0, 20).map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between bg-slate-50 border border-indigo-100 rounded-2xl px-4 py-2.5 text-sm transition-all duration-200"
                      >
                        <div className="flex items-center gap-2.5 font-bold truncate">
                          <span className="text-blue-700 font-extrabold">
                            {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}
                          </span>
                          <span className="truncate text-slate-950">{formatPlayerWithCartoon(p)}</span>
                        </div>
                        <span className="font-extrabold text-emerald-700 shrink-0">{p.score}</span>
                      </div>
                    ))}
                    {players.length === 0 && (
                      <p className="text-sm text-slate-700 font-semibold bg-sky-100/90 border border-sky-200 rounded-xl px-3 py-2 inline-block">
                        Азырынча жаңы катышуучулар жок.
                      </p>
                    )}
                  </div>
                </aside>
              </div>
            )}

            {tab === "builder" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <form
                  onSubmit={handleAddCustomQuestion}
                  className="bg-white/94 backdrop-blur-md border-2 border-indigo-200 rounded-3xl p-6 shadow-xl space-y-4 transition-all duration-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-lg font-extrabold text-slate-950">
                      ✍️ Өзүнчө папкага суроо кошуу
                    </h1>
                    <span className="px-3 py-1 rounded-full bg-amber-200 text-amber-950 text-xs font-bold">
                      🕒 12 саат сакталат
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Суроо</label>
                    <textarea
                      rows={2}
                      value={draftQ}
                      onChange={(e) => setDraftQ(e.target.value)}
                      placeholder="Жаңы тест суроосун жазыңыз..."
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm font-semibold text-slate-950"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {([0, 1, 2, 3] as const).map((i) => (
                      <div key={i}>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {OPTION_ICONS[i]} Вариант {OPTION_LABELS[i]}
                        </label>
                        <input
                          type="text"
                          value={draftOpts[i]}
                          onChange={(e) => {
                            const next = [...draftOpts] as [string, string, string, string];
                            next[i] = e.target.value;
                            setDraftOpts(next);
                          }}
                          placeholder={`${OPTION_LABELS[i]} жообу`}
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm font-semibold text-slate-950"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ✅ Туура жооп
                      </label>
                      <select
                        value={draftCorrect}
                        onChange={(e) => setDraftCorrect(Number(e.target.value) as 0 | 1 | 2 | 3)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm font-bold text-slate-950"
                      >
                        <option value={0}>Вариант A</option>
                        <option value={1}>Вариант B</option>
                        <option value={2}>Вариант C</option>
                        <option value={3}>Вариант D</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ⏳ Убакыт (сек)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={draftTime}
                        onChange={(e) => setDraftTime(Number(e.target.value) || 15)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm font-bold text-slate-950"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md transition active:scale-95 cursor-pointer"
                  >
                    💾 Өзүнчө папкага сактоо (12 саат)
                  </button>
                </form>

                <div className="bg-white/94 backdrop-blur-md border-2 border-indigo-200 rounded-3xl p-6 shadow-xl space-y-3 h-fit">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-indigo-950">
                      📁 Өзүнчө тест папкасы ({customQuestions.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        recordStep();
                        setSourceMode("custom_folder");
                        setTab("host");
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer shadow-xs"
                    >
                      Өзүнчө тестти ачуу →
                    </button>
                  </div>
                  <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
                    {customQuestions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-indigo-800 flex flex-wrap items-center gap-2">
                            <span>#{idx + 1}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-[11px] font-bold">
                              12 саат сакталат
                            </span>
                          </div>
                          <div className="text-sm font-bold text-slate-950">
                            {cleanQuestionText(q.question)}
                          </div>
                          <div className="text-xs text-emerald-800 font-bold">
                            ✅ Туурасы: {q.options[q.correct_index]}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomQuestion(q.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer shrink-0"
                        >
                          🗑️ Өчүрүү
                        </button>
                      </div>
                    ))}
                    {customQuestions.length === 0 && (
                      <p className="text-xs text-slate-700 font-medium">
                        Азырынча өзүнчө папкада суроо жок. Сол жактагы форма менен кошуңуз.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {room && room.status === "finished" && (
        <div
          style={{ ...UNIFIED_FONT_STYLE, ...valleyBackgroundStyle }}
          className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-br from-sky-200 via-blue-100 to-amber-200 p-4 sm:p-8 flex flex-col justify-center"
        >
          <div className="max-w-5xl w-full mx-auto bg-white/95 backdrop-blur-lg border-4 border-amber-300 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8">
            <div className="text-center space-y-2">
              <div className="inline-block px-4 py-1 rounded-full bg-amber-300 text-amber-950 text-xs font-extrabold shadow-2xs">
                🏆 {sourceMode === "custom_folder" ? "Өзүнчө тест" : `${selectedTour}-тур`} жыйынтыгы
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-indigo-950">
                1-, 2-, 3-орундун Жеңүүчүлөрү жана Сыйлыктар
              </h1>
              <p className="text-xs sm:text-sm text-slate-700 font-bold">
                👥 Катышуучулар: {players.length} • 🔑 PIN код: {room.pin_code}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-2">
              {TOUR_AWARDS.map((award, i) => {
                const p = players[i];
                const isChampion = i === 0;
                return (
                  <div
                    key={award.place}
                    className={`rounded-3xl p-6 flex flex-col justify-between gap-4 transition-all duration-300 ${award.cardCls}`}
                  >
                    <div className="space-y-2 text-center">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/80">{award.place}</span>
                        <span>{award.medal}</span>
                      </div>

                      <div
                        className={`mx-auto flex items-center justify-center rounded-full ${
                          isChampion
                            ? "w-20 h-20 text-5xl bg-gradient-to-br from-yellow-300 to-amber-400 shadow-lg animate-bounce"
                            : "w-16 h-16 text-4xl bg-white/80 shadow-sm"
                        }`}
                      >
                        {award.trophy}
                      </div>

                      <div className="text-xl font-extrabold text-slate-950 truncate pt-1">
                        {p ? formatPlayerWithCartoon(p) : "Катышуучу күтүлүүдө"}
                      </div>
                      <div className="text-base font-extrabold text-indigo-700">
                        {p ? `${p.score} упай` : "0 упай"}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/10 space-y-2 text-center">
                      <div className="text-sm font-bold text-slate-900">{award.title}</div>
                      <div className="text-xs font-bold text-emerald-950 bg-white/95 rounded-xl px-3 py-2 shadow-2xs">
                        {award.badge}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {sourceMode === "database" && selectedTour < 3 && (
                <button
                  type="button"
                  onClick={() => void handleSelectTour((selectedTour + 1) as TourNumber)}
                  className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-lg transition active:scale-95 cursor-pointer"
                >
                  {selectedTour + 1}-турга өтүү →
                </button>
              )}

              <button
                type="button"
                onClick={() => void createNewRoom()}
                className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg transition active:scale-95 cursor-pointer"
              >
                🔄 Жаңы бөлмө ачуу
              </button>

              <button
                type="button"
                onClick={() => void handleStepBack()}
                className="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 text-xs sm:text-sm font-bold transition active:scale-95 cursor-pointer"
              >
                ← Артка
              </button>
            </div>
          </div>
        </div>
      )}

      {qrModalOpen && (
        <div
          onClick={() => setQrModalOpen(false)}
          style={UNIFIED_FONT_STYLE}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 transition-opacity"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border-2 border-indigo-300 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-slate-950">📱 Оюнга сканерлеп кириңиз</h3>
            <div className="bg-white p-4 rounded-2xl border-2 border-indigo-300 inline-block mx-auto">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Чоңойтулган QR код"
                  width={230}
                  height={230}
                  className="w-[230px] h-[230px] object-contain mx-auto"
                />
              ) : (
                <div className="w-[230px] h-[230px] flex items-center justify-center text-xs font-bold text-slate-600">
                  QR жүктөлүүдө...
                </div>
              )}
            </div>
            {room && (
              <div className="text-2xl font-extrabold tracking-widest text-blue-700">
                🔑 PIN: {room.pin_code}
              </div>
            )}
            <a
              href={joinUrl}
              target="_blank"
              rel="noreferrer"
              className="block w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              🔗 Шилтемени ачуу
            </a>
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              className="w-full py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer"
            >
              Жабуу
            </button>
          </div>
        </div>
      )}
    </div>
  );
}