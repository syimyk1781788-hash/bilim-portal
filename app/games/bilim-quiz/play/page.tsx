"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CUSTOM_FOLDER_KEY = "bilim_arena_custom_questions_folder_v1";
const VALLEY_BG_PATH = "/imagesbilim-valley-bg.png";

type QuestionRow = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  time_limit: number;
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
};

type TourNumber = 1 | 2 | 3;
type QuestionSourceMode = "database" | "custom_folder";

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
  "bg-gradient-to-br from-emerald-50 via-teal-50 to-white border-emerald-500 text-emerald-950 hover:-translate-y-0.5",
  "bg-gradient-to-br from-sky-50 via-blue-50 to-white border-sky-500 text-sky-950 hover:-translate-y-0.5",
  "bg-gradient-to-br from-amber-50 via-yellow-50 to-white border-amber-500 text-amber-950 hover:-translate-y-0.5",
  "bg-gradient-to-br from-violet-50 via-purple-50 to-white border-violet-500 text-violet-950 hover:-translate-y-0.5",
] as const;

const SELECTED_BLUE_CARD_STYLE =
  "bg-gradient-to-br from-blue-100 via-sky-100 to-blue-200 border-blue-600 text-blue-950 ring-4 ring-blue-500 scale-[1.01]";

const OPTION_BADGE_STYLES = [
  "bg-gradient-to-br from-emerald-600 to-teal-700 text-white",
  "bg-gradient-to-br from-sky-600 to-blue-700 text-white",
  "bg-gradient-to-br from-amber-500 to-orange-600 text-white",
  "bg-gradient-to-br from-violet-600 to-purple-700 text-white",
] as const;

const SELECTED_BLUE_BADGE_STYLE =
  "bg-gradient-to-br from-blue-600 to-indigo-700 text-white ring-2 ring-blue-300";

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

function readCustomFolderQuestions(): QuestionRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_FOLDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter((item: { expires_at?: string | null }) => {
        if (!item?.expires_at) return true;
        return new Date(item.expires_at).getTime() > now;
      })
      .map((row: QuestionRow) => ({
        id: String(row.id),
        question: cleanQuestionText(String(row.question ?? "")),
        options: Array.isArray(row.options) ? row.options.map(String) : ["", "", "", ""],
        correct_index: Number(row.correct_index) || 0,
        time_limit: Number(row.time_limit) || 15,
      }));
  } catch {
    return [];
  }
}

export default function PlayerBilimQuizPage() {
  const [pinInput, setPinInput] = useState("");
  const [nicknameInput, setNicknameInput] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState<string>(CARTOON_AVATARS[0]);
  const [boardOnlyMode, setBoardOnlyMode] = useState(false);

  const [sessionSeed, setSessionSeed] = useState("bilim-arena-init-seed");
  const [sourceMode, setSourceMode] = useState<QuestionSourceMode>("database");
  const [selectedTour, setSelectedTour] = useState<TourNumber>(1);
  const [tourCounts, setTourCounts] = useState<Record<TourNumber, number>>({
    1: 5,
    2: 7,
    3: 5,
  });
  const [activeSeconds, setActiveSeconds] = useState(15);

  const [syncedQuestions, setSyncedQuestions] = useState<QuestionRow[] | null>(null);
  const [dbQuestions, setDbQuestions] = useState<QuestionRow[]>([]);
  const [customQuestions, setCustomQuestions] = useState<QuestionRow[]>([]);

  const [room, setRoom] = useState<RoomRow | null>(null);
  const [player, setPlayer] = useState<PlayerRow | null>(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [selectedOptionByQ, setSelectedOptionByQ] = useState<Record<number, number>>({});

  const [joining, setJoining] = useState(false);
  const [submittingAns, setSubmittingAns] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [timeLeft, setTimeLeft] = useState(15);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastBeepSecRef = useRef<number | null>(null);
  const syncChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const applyRoomSyncPayload = useCallback(
    (payload: {
      room?: RoomRow;
      questions?: QuestionRow[];
      seconds?: number;
      seed?: string;
      sourceMode?: QuestionSourceMode;
      selectedTour?: TourNumber;
    }) => {
      if (Array.isArray(payload.questions) && payload.questions.length > 0) {
        setSyncedQuestions(payload.questions);
      }
      if (typeof payload.seconds === "number" && payload.seconds >= 5) {
        setActiveSeconds(payload.seconds);
      }
      if (payload.seed) {
        setSessionSeed(payload.seed);
      }
      if (payload.sourceMode === "custom_folder" || payload.sourceMode === "database") {
        setSourceMode(payload.sourceMode);
      }
      if (
        payload.selectedTour === 1 ||
        payload.selectedTour === 2 ||
        payload.selectedTour === 3
      ) {
        setSelectedTour(payload.selectedTour);
      }
      if (payload.room) {
        setRoom(payload.room);
      }
    },
    []
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    setCustomQuestions(readCustomFolderQuestions());

    const params = new URLSearchParams(window.location.search);
    const qPin = (params.get("pin") || "").replace(/\D/g, "").slice(0, 6);
    const qMode = params.get("mode");
    const qSeed = params.get("seed");
    const qSource = params.get("source");
    const qTour = Number(params.get("tour"));
    const c1 = Math.max(1, Number(params.get("c1")) || 5);
    const c2 = Math.max(1, Number(params.get("c2")) || 7);
    const c3 = Math.max(1, Number(params.get("c3")) || 5);
    const sec = Math.max(5, Number(params.get("sec")) || 15);

    if (qPin) {
      setPinInput(qPin);
      try {
        const cachedRaw = window.localStorage.getItem(`bilim_arena_room_questions_${qPin}`);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (Array.isArray(cached.questions) && cached.questions.length > 0) {
            setSyncedQuestions(cached.questions);
          }
          if (typeof cached.seconds === "number" && cached.seconds >= 5) {
            setActiveSeconds(cached.seconds);
            setTimeLeft(cached.seconds);
          }
          if (cached.seed) setSessionSeed(cached.seed);
        }
      } catch {
        // ignore cache errors
      }
    }
    if (qMode === "board") setBoardOnlyMode(true);
    if (qSeed) setSessionSeed(qSeed);
    if (qSource === "custom_folder" || qSource === "database") setSourceMode(qSource);
    if (qTour === 1 || qTour === 2 || qTour === 3) setSelectedTour(qTour);
    setTourCounts({ 1: c1, 2: c2, 3: c3 });
    setActiveSeconds(sec);
    setTimeLeft(sec);

    const savedName = window.localStorage.getItem("bilim_arena_last_nickname");
    if (savedName) setNicknameInput(savedName);
    const savedAvatar = window.localStorage.getItem("bilim_arena_last_avatar");
    if (savedAvatar && CARTOON_AVATARS.includes(savedAvatar as (typeof CARTOON_AVATARS)[number])) {
      setSelectedAvatar(savedAvatar);
    }
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    if (audioCtxRef.current.state === "suspended") void audioCtxRef.current.resume();
    return audioCtxRef.current;
  }, []);

  const playSound = useCallback(
    (kind: "correct" | "wrong" | "tick") => {
      if (!soundEnabled) return;
      try {
        const ctx = ensureAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === "wrong" ? "sawtooth" : "sine";

        if (kind === "correct") {
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
          gain.gain.setValueAtTime(0.12, now);
        } else if (kind === "wrong") {
          osc.frequency.setValueAtTime(260, now);
          osc.frequency.exponentialRampToValueAtTime(160, now + 0.2);
          gain.gain.setValueAtTime(0.1, now);
        } else {
          osc.frequency.setValueAtTime(600, now);
          gain.gain.setValueAtTime(0.06, now);
        }

        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      } catch {
        // ignore audio errors
      }
    },
    [soundEnabled, ensureAudioContext]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("quiz_questions")
        .select("id, question, options, correct_index, time_limit")
        .order("id", { ascending: true })
        .limit(1000);

      if (active && !error && data) {
        const sorted = [...data].sort((a, b) => String(a.id).localeCompare(String(b.id)));
        setDbQuestions(
          sorted.map((row) => ({
            id: String(row.id),
            question: cleanQuestionText(String(row.question ?? "")),
            options: Array.isArray(row.options) ? row.options.map(String) : ["", "", "", ""],
            correct_index: Number(row.correct_index) || 0,
            time_limit: Number(row.time_limit) || 15,
          }))
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadPlayers = useCallback(
    async (roomId: string, currentPlayerId?: string) => {
      const { data, error } = await supabase
        .from("quiz_players")
        .select("id, room_id, nickname, score, streak, last_answered_q")
        .eq("room_id", roomId)
        .order("score", { ascending: false })
        .limit(200);

      if (!error && data) {
        const list = data as PlayerRow[];
        setPlayers(list);
        const targetId = currentPlayerId ?? player?.id;
        if (targetId) {
          const me = list.find((item) => item.id === targetId);
          if (me) setPlayer(me);
        }
      }
    },
    [player?.id]
  );

  useEffect(() => {
    if (!room?.id) return;
    void loadPlayers(room.id, player?.id);

    const channel = supabase
      .channel(`room-host-${room.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "quiz_rooms",
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          const updatedRoom = payload.new as RoomRow;
          setRoom(updatedRoom);
          setFeedbackMsg("");
          lastBeepSecRef.current = null;
          void channel.send({
            type: "broadcast",
            event: "request_sync",
            payload: { roomId: updatedRoom.id },
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "quiz_players",
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          void loadPlayers(room.id, player?.id);
        }
      )
      .on("broadcast", { event: "room_sync" }, (msg) => {
        if (msg?.payload) {
          applyRoomSyncPayload(
            msg.payload as {
              room?: RoomRow;
              questions?: QuestionRow[];
              seconds?: number;
              seed?: string;
              sourceMode?: QuestionSourceMode;
              selectedTour?: TourNumber;
            }
          );
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          void channel.send({
            type: "broadcast",
            event: "request_sync",
            payload: { roomId: room.id },
          });
        }
      });

    syncChannelRef.current = channel;

    return () => {
      syncChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [room?.id, player?.id, loadPlayers, applyRoomSyncPayload]);

  const tourQuestions = useMemo(() => {
    if (syncedQuestions && syncedQuestions.length > 0) {
      return syncedQuestions;
    }

    const rawPool =
      sourceMode === "custom_folder" ? customQuestions : dbQuestions;
    if (rawPool.length === 0) return [];

    const sortedPool = [...rawPool].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const mixed = shuffleArray(sortedPool, `pool-${sessionSeed}-${sourceMode}`).map((q, idx) =>
      shuffleQuestionOptions(q, `opt-${sessionSeed}-${idx}-${q.id}`)
    );

    if (sourceMode === "custom_folder") return mixed;

    const c1 = Math.max(1, tourCounts[1]);
    const c2 = Math.max(1, tourCounts[2]);
    const c3 = Math.max(1, tourCounts[3]);

    if (selectedTour === 1) return mixed.slice(0, c1);
    if (selectedTour === 2) return mixed.slice(c1, c1 + c2);
    return mixed.slice(c1 + c2, c1 + c2 + c3);
  }, [
    syncedQuestions,
    sourceMode,
    customQuestions,
    dbQuestions,
    sessionSeed,
    selectedTour,
    tourCounts,
  ]);

  const currentQuestion = useMemo(() => {
    if (!room || tourQuestions.length === 0) return null;
    return tourQuestions[room.current_question_index] ?? null;
  }, [room, tourQuestions]);

  // Алып баруучу менен бирдей саат (таймер)
  useEffect(() => {
    if (!room || room.status !== "active") {
      setTimeLeft(activeSeconds);
      return;
    }

    const startMs = room.question_started_at
      ? new Date(room.question_started_at).getTime()
      : Date.now();

    const tick = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      const rem = Math.max(0, activeSeconds - elapsed);
      setTimeLeft(rem);
      if (rem > 0 && rem <= 3 && lastBeepSecRef.current !== rem) {
        lastBeepSecRef.current = rem;
        playSound("tick");
      }
    };

    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [room, activeSeconds, playSound]);

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    ensureAudioContext();
    setErrorMsg("");

    const cleanPin = pinInput.replace(/\D/g, "").trim();
    const cleanName = nicknameInput.trim();

    if (cleanPin.length !== 6) {
      setErrorMsg("6 орундуу PIN кодду жазыңыз.");
      return;
    }
    if (!cleanName) {
      setErrorMsg("Катышуучунун атын жазыңыз.");
      return;
    }

    setJoining(true);

    const { data: foundRoom, error: roomErr } = await supabase
      .from("quiz_rooms")
      .select("id, pin_code, status, current_question_index, question_started_at")
      .eq("pin_code", cleanPin)
      .maybeSingle();

    if (roomErr || !foundRoom) {
      setJoining(false);
      setErrorMsg("Мындай PIN код менен бөлмө табылган жок.");
      return;
    }

    const targetRoom = foundRoom as RoomRow;

    if (typeof window !== "undefined") {
      try {
        const cachedRaw = window.localStorage.getItem(
          `bilim_arena_room_questions_${targetRoom.pin_code}`
        );
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (Array.isArray(cached.questions) && cached.questions.length > 0) {
            setSyncedQuestions(cached.questions);
          }
          if (typeof cached.seconds === "number" && cached.seconds >= 5) {
            setActiveSeconds(cached.seconds);
          }
          if (cached.seed) setSessionSeed(cached.seed);
        }
      } catch {
        // ignore cache errors
      }
    }

    const formattedNickname = `${selectedAvatar} ${
      cleanName.replace(/^[^\p{L}\p{N}_-]+/u, "").trim() || cleanName
    }`;

    if (typeof window !== "undefined") {
      window.localStorage.setItem("bilim_arena_last_nickname", cleanName);
      window.localStorage.setItem("bilim_arena_last_avatar", selectedAvatar);
    }

    const deviceStorageKey = `bilim_arena_joined_player_${targetRoom.id}`;
    const savedPlayerId =
      typeof window !== "undefined" ? window.localStorage.getItem(deviceStorageKey) : null;

    if (savedPlayerId) {
      const { data: existingById } = await supabase
        .from("quiz_players")
        .select("id, room_id, nickname, score, streak, last_answered_q")
        .eq("id", savedPlayerId)
        .eq("room_id", targetRoom.id)
        .maybeSingle();

      if (existingById) {
        const { data: updatedMe } = await supabase
          .from("quiz_players")
          .update({ nickname: formattedNickname })
          .eq("id", existingById.id)
          .select("id, room_id, nickname, score, streak, last_answered_q")
          .single();

        setJoining(false);
        setRoom(targetRoom);
        setPlayer((updatedMe as PlayerRow) || (existingById as PlayerRow));
        void loadPlayers(targetRoom.id, existingById.id);
        return;
      }
    }

    const { data: existingPlayers } = await supabase
      .from("quiz_players")
      .select("id, room_id, nickname, score, streak, last_answered_q")
      .eq("room_id", targetRoom.id);

    const normalizedTarget = cleanName.toLowerCase();
    const duplicateByName = (existingPlayers as PlayerRow[] | null)?.find((p) => {
      const stripEmoji = p.nickname
        .replace(/^[\p{Extended_Pictographic}\s]+/u, "")
        .trim()
        .toLowerCase();
      return (
        stripEmoji === normalizedTarget ||
        p.nickname.trim().toLowerCase() === formattedNickname.toLowerCase()
      );
    });

    if (duplicateByName) {
      setJoining(false);
      setErrorMsg("Бул ат менен катышуучу бөлмөдө бар. Башка ат же башка смайлик тандаңыз.");
      return;
    }

    const { data: insertedPlayer, error: insErr } = await supabase
      .from("quiz_players")
      .insert({
        room_id: targetRoom.id,
        nickname: formattedNickname,
        score: 0,
        streak: 0,
        last_answered_q: -1,
      })
      .select("id, room_id, nickname, score, streak, last_answered_q")
      .single();

    setJoining(false);

    if (insErr || !insertedPlayer) {
      setErrorMsg("Оюнга кошулууда ката чыкты: " + (insErr?.message ?? ""));
      return;
    }

    const created = insertedPlayer as PlayerRow;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(deviceStorageKey, created.id);
    }

    setRoom(targetRoom);
    setPlayer(created);
    void loadPlayers(targetRoom.id, created.id);
  };

  const alreadyAnsweredThisQ = Boolean(
    room && player && player.last_answered_q === room.current_question_index
  );

  const selectedOptionForCurrentQ = room
    ? selectedOptionByQ[room.current_question_index]
    : undefined;

  const handleChooseAnswer = async (optionIdx: number) => {
    if (!room || !player || !currentQuestion) return;
    if (room.status !== "active" || alreadyAnsweredThisQ || submittingAns) {
      return;
    }

    ensureAudioContext();
    setSelectedOptionByQ((prev) => ({
      ...prev,
      [room.current_question_index]: optionIdx,
    }));
    setSubmittingAns(true);

    const isCorrect = optionIdx === currentQuestion.correct_index;
    const speedBonus = Math.max(0, timeLeft * 10);
    const nextStreak = isCorrect ? player.streak + 1 : 0;
    const gainedScore = isCorrect ? 100 + speedBonus + nextStreak * 15 : 0;
    const nextScore = player.score + gainedScore;

    const { data: updated, error } = await supabase
      .from("quiz_players")
      .update({
        score: nextScore,
        streak: nextStreak,
        last_answered_q: room.current_question_index,
        updated_at: new Date().toISOString(),
      })
      .eq("id", player.id)
      .select("id, room_id, nickname, score, streak, last_answered_q")
      .single();

    setSubmittingAns(false);

    if (!error && updated) {
      const nextP = updated as PlayerRow;
      setPlayer(nextP);
      playSound(isCorrect ? "correct" : "wrong");
      setFeedbackMsg(
        isCorrect
          ? `✅ Туура! +${gainedScore} упай (${OPTION_LABELS[optionIdx]})`
          : `❌ Туура эмес (${OPTION_LABELS[optionIdx]}). Туура жооп: ${OPTION_LABELS[currentQuestion.correct_index]}`
      );
      void loadPlayers(room.id, nextP.id);
    }
  };

  const valleyBackgroundStyle = {
    backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0.22) 0%, rgba(224, 242, 254, 0.24) 48%, rgba(15, 23, 42, 0.28) 100%), url("${VALLEY_BG_PATH}")`,
    backgroundSize: "cover",
    backgroundPosition: "center bottom",
    backgroundRepeat: "no-repeat",
    backgroundAttachment: "fixed",
  } as const;

  if (!room || !player) {
    return (
      <div
        style={{ ...UNIFIED_FONT_STYLE, ...valleyBackgroundStyle }}
        className="min-h-screen bg-gradient-to-br from-sky-200 via-blue-100 to-amber-100 p-4 flex flex-col items-center justify-center"
      >
        <div className="w-full max-w-lg bg-white/95 backdrop-blur-md border-2 border-indigo-300 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/games/bilim-quiz"
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-900"
            >
              ← Алып баруучу
            </Link>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-900 cursor-pointer"
            >
              {soundEnabled ? "🔊 Үн күйүк" : "🔇 Үн өчүк"}
            </button>
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-indigo-950">
              🏆 Билим Арена
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-700">
              PIN кодду жана атыңызды жазып, оюнга кошулуңуз
            </p>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border-2 border-rose-400 text-rose-900 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleJoinRoom} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-800 mb-1">
                🔑 PIN код
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Мисалы: 492416"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-indigo-200 text-xl font-extrabold tracking-widest text-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800 mb-1">
                ✍️ Катышуучунун аты
              </label>
              <input
                type="text"
                maxLength={24}
                value={nicknameInput}
                onChange={(e) => setNicknameInput(e.target.value)}
                placeholder="Атыңызды жазыңыз..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-indigo-200 text-base font-bold text-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                🎭 Мультфильм смайлигин тандаңыз
              </label>
              <div className="grid grid-cols-6 gap-2">
                {CARTOON_AVATARS.map((emoji) => {
                  const active = selectedAvatar === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setSelectedAvatar(emoji)}
                      className={`h-11 rounded-2xl text-xl flex items-center justify-center border-2 transition cursor-pointer ${
                        active
                          ? "bg-amber-200 border-amber-500 scale-105 shadow-sm"
                          : "bg-slate-50 border-slate-200 hover:bg-indigo-50"
                      }`}
                    >
                      {emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={joining}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 hover:brightness-105 text-white text-base font-extrabold shadow-lg transition active:scale-98 cursor-pointer"
            >
              {joining ? "Кирүүдө..." : "🚀 Оюнга кирүү"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const myRank = Math.max(1, players.findIndex((p) => p.id === player.id) + 1);

  return (
    <div
      style={{ ...UNIFIED_FONT_STYLE, ...valleyBackgroundStyle }}
      className="min-h-screen bg-gradient-to-br from-sky-200 via-blue-100 to-amber-100 p-4 sm:p-6 flex flex-col items-center justify-center"
    >
      <div className="w-full max-w-2xl bg-white/95 backdrop-blur-md border-2 border-indigo-300 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="font-extrabold text-base sm:text-lg text-slate-950">
            {player.nickname}
          </div>
          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
            <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-950">
              #{myRank}
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-950">
              {player.score} упай
            </span>
            {room.status === "active" && (
              <span className="px-3 py-1 rounded-full bg-amber-300 text-amber-950">
                ⏳ {timeLeft} сек
              </span>
            )}
          </div>
        </div>

        {feedbackMsg && (
          <div className="bg-emerald-50 border border-emerald-400 text-emerald-950 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold text-center">
            {feedbackMsg}
          </div>
        )}

        {room.status === "waiting" && (
          <div className="py-8 text-center space-y-2">
            <div className="text-3xl">⏳</div>
            <h2 className="text-xl font-extrabold text-indigo-950">
              Алып баруучу оюнду башташын күтүңүз...
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-700">
              PIN код: <span className="font-extrabold text-blue-700">{room.pin_code}</span> • Катышуучулар: {players.length}
            </p>
          </div>
        )}

        {room.status === "active" && currentQuestion && (
          <div className="space-y-4">
            <div className="text-xs font-bold text-indigo-900 text-center">
              {sourceMode === "custom_folder" ? "Өзүнчө тест" : `${selectedTour}-тур`} • Суроо{" "}
              {room.current_question_index + 1}/{tourQuestions.length}
            </div>

            {!boardOnlyMode && (
              <h1 className="text-lg sm:text-2xl font-extrabold text-center text-slate-950 leading-snug">
                {cleanQuestionText(currentQuestion.question)}
              </h1>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isSelectedBlue = selectedOptionForCurrentQ === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={alreadyAnsweredThisQ || submittingAns}
                    onClick={() => void handleChooseAnswer(idx)}
                    className={`${
                      isSelectedBlue
                        ? SELECTED_BLUE_CARD_STYLE
                        : OPTION_CARD_STYLES[idx % 4]
                    } border-2 rounded-3xl p-4 min-h-[78px] flex items-center justify-between gap-3 text-left shadow-md disabled:opacity-95 transition cursor-pointer`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-2xl ${
                          isSelectedBlue
                            ? SELECTED_BLUE_BADGE_STYLE
                            : OPTION_BADGE_STYLES[idx % 4]
                        } flex items-center justify-center font-extrabold text-base shrink-0`}
                      >
                        {OPTION_LABELS[idx]}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold break-words">
                        {boardOnlyMode ? `${OPTION_LABELS[idx]} вариантын белгилөө` : opt}
                      </span>
                    </div>
                    <span className="text-lg shrink-0">
                      {isSelectedBlue ? "🔵" : OPTION_ICONS[idx % 4]}
                    </span>
                  </button>
                );
              })}
            </div>

            {alreadyAnsweredThisQ && (
              <p className="text-center text-xs sm:text-sm font-bold text-blue-950 bg-blue-50 border border-blue-300 rounded-2xl py-2.5">
                🔵 Жообуңуз белгиленди ({selectedOptionForCurrentQ !== undefined ? OPTION_LABELS[selectedOptionForCurrentQ] : ""}). Кийинки суроону күтүңүз...
              </p>
            )}
          </div>
        )}

        {room.status === "finished" && (
          <div className="py-6 text-center space-y-4">
            <div className="text-4xl">🏆</div>
            <h2 className="text-2xl font-extrabold text-indigo-950">Оюн аяктады!</h2>
            <p className="text-base font-bold text-slate-800">
              Сиздин жыйынтыгыңыз: <span className="text-emerald-700">{player.score} упай</span> (#{myRank}-орун)
            </p>
            <button
              type="button"
              onClick={() => {
                setRoom(null);
                setPlayer(null);
                setFeedbackMsg("");
              }}
              className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
            >
              Башка бөлмөгө кирүү
            </button>
          </div>
        )}
      </div>
    </div>
  );
}