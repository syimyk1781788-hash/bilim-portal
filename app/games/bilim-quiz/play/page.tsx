"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Clock, Trophy, Sparkles, CheckCircle2, XCircle, KeyRound } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Question = {
  id: string;
  tour: 1 | 2 | 3;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
};

type PlayerMode = "phone-question" | "board-only";

type RoomSnapshot = {
  id: string;
  status?: string | null;
  current_question_index?: number | null;
  question_started_at?: string | null;
  sec_per_question?: number | null;
  tour?: number | null;
  questions_json?: Question[] | null;
};

const KYRGYZ_CLEAN_FONT =
  "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans', Arial, sans-serif";

const AVATAR_CHOICES = [
  "😎", "🦊", "🦁", "🐼", "🐯", "🐺", "🚀", "👑",
  "🦄", "🐉", "🦅", "🦉", "⚡", "🔥", "🎯", "🏆",
  "🌟", "🎨", "🎮", "🧠", "🐻", "🐸", "🐧", "🤖",
];

const OPTION_STYLES = [
  { label: "А", bg: "bg-gradient-to-br from-rose-500 to-red-600" },
  { label: "Б", bg: "bg-gradient-to-br from-sky-500 to-blue-600" },
  { label: "В", bg: "bg-gradient-to-br from-amber-400 to-orange-500" },
  { label: "Г", bg: "bg-gradient-to-br from-emerald-500 to-teal-600" },
];

const DEFAULT_QUESTIONS: Question[] = [
  {
    id: "play-1",
    tour: 1,
    question: "Кыргызстандын эң бийик чокусу кайсы?",
    options: ["Хан-Теңири", "Жеңиш чокусу", "Ленин чокусу", "Сулайман-Тоо"],
    correctIndex: 1,
  },
];

export default function BilimQuizPlayPage() {
  const [roomPin, setRoomPin] = useState("");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const [tour, setTour] = useState<1 | 2 | 3>(1);
  const [secPerQuestion, setSecPerQuestion] = useState<number>(15);
  const [playerMode, setPlayerMode] = useState<PlayerMode>("phone-question");

  const [nickname, setNickname] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState<string>("😎");
  const [joined, setJoined] = useState(false);

  const [phase, setPhase] = useState<"lobby" | "playing" | "finished">("lobby");
  const [questions, setQuestions] = useState<Question[]>(DEFAULT_QUESTIONS);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [questionEndTime, setQuestionEndTime] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(15);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [lastEarnedPoints, setLastEarnedPoints] = useState<number>(0);
  const [wasLastCorrect, setWasLastCorrect] = useState<boolean | null>(null);
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [playerRank, setPlayerRank] = useState<number>(0);
  const [totalPlayersCount, setTotalPlayersCount] = useState<number>(0);

  const totalPointsRef = useRef<number>(0);
  const nicknameRef = useRef<string>("");
  const playerIdRef = useRef<string | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const joinedRef = useRef<boolean>(false);
  const phaseRef = useRef<"lobby" | "playing" | "finished">("lobby");
  const timeLeftRef = useRef<number>(15);
  const secPerQuestionRef = useRef<number>(15);
  const questionsRef = useRef<Question[]>(DEFAULT_QUESTIONS);
  const lastAppliedQuestionKeyRef = useRef<string>("");
  const clockOffsetMsRef = useRef<number>(0);
  const answerChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const answerChannelReadyRef = useRef<boolean>(false);
  const supportsLastSeenRef = useRef<boolean>(true);

  useEffect(() => {
    totalPointsRef.current = totalPoints;
  }, [totalPoints]);

  useEffect(() => {
    nicknameRef.current = nickname;
  }, [nickname]);

  useEffect(() => {
    playerIdRef.current = playerId;
  }, [playerId]);

  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);

  useEffect(() => {
    joinedRef.current = joined;
  }, [joined]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    secPerQuestionRef.current = secPerQuestion;
  }, [secPerQuestion]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    if (!roomId) return;
    answerChannelReadyRef.current = false;
    const ch = supabase.channel(`room-answers-${roomId}`);
    ch.subscribe((status) => {
      answerChannelReadyRef.current = status === "SUBSCRIBED";
    });
    answerChannelRef.current = ch;

    return () => {
      answerChannelReadyRef.current = false;
      answerChannelRef.current = null;
      supabase.removeChannel(ch);
    };
  }, [roomId]);

  useEffect(() => {
    if (!joined || !roomId || !playerId || phase !== "lobby") return;

    const ping = async () => {
      if (!supportsLastSeenRef.current) return;
      const { error } = await supabase
        .from("quiz_players")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", playerId)
        .eq("room_id", roomId);

      if (error && (error.code === "42703" || error.message?.includes("last_seen_at"))) {
        supportsLastSeenRef.current = false;
      }
    };

    void ping();
    const timer = setInterval(() => {
      void ping();
    }, 8000);

    return () => clearInterval(timer);
  }, [joined, roomId, playerId, phase]);

  useEffect(() => {
    const removePlayerOnExit = () => {
      if (!joinedRef.current || phaseRef.current === "finished") return;
      const activePlayerId = playerIdRef.current;
      const activeRoomId = roomIdRef.current;
      if (!activePlayerId || !activeRoomId) return;

      const ch = answerChannelRef.current;
      if (ch && answerChannelReadyRef.current) {
        void ch.send({
          type: "broadcast",
          event: "player_left",
          payload: {
            playerId: activePlayerId,
            nickname: nicknameRef.current.trim(),
          },
        });
      }

      void supabase.from("quiz_players").delete().eq("id", activePlayerId);
    };

    window.addEventListener("pagehide", removePlayerOnExit);
    window.addEventListener("beforeunload", removePlayerOnExit);

    return () => {
      window.removeEventListener("pagehide", removePlayerOnExit);
      window.removeEventListener("beforeunload", removePlayerOnExit);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room");
    const tourParam = Number(params.get("tour"));
    const secParam = Number(params.get("sec"));
    const modeParam = params.get("mode");

    if (roomParam && roomParam.trim()) {
      setRoomPin(roomParam.trim());
    }
    if (tourParam === 1 || tourParam === 2 || tourParam === 3) {
      setTour(tourParam);
    }
    if (secParam >= 5 && secParam <= 120) {
      setSecPerQuestion(secParam);
      setTimeLeft(secParam);
    }
    if (modeParam === "phone-question" || modeParam === "board-only") {
      setPlayerMode(modeParam);
    }
  }, []);

  const fetchFinalPlacement = useCallback(async (targetRoomId: string) => {
    const { data: players } = await supabase
      .from("quiz_players")
      .select("id, nickname, score")
      .eq("room_id", targetRoomId)
      .order("score", { ascending: false });

    if (!players || players.length === 0) {
      return;
    }

    const playersById = new Map<string, { id: string; nickname: string; score: number }>();
    players.forEach((p) => {
      if (p.id) {
        playersById.set(p.id, {
          id: p.id,
          nickname: p.nickname,
          score: p.score ?? 0,
        });
      }
    });

    const orderedPlayers = Array.from(playersById.values());
    setTotalPlayersCount(orderedPlayers.length);

    const activeId = playerIdRef.current;
    const idx = activeId
      ? orderedPlayers.findIndex((p) => p.id === activeId)
      : orderedPlayers.findIndex((p) => p.nickname === nicknameRef.current.trim());

    let computedRank = 0;
    if (idx >= 0) {
      computedRank = idx + 1;
      setTotalPoints(orderedPlayers[idx].score);
      totalPointsRef.current = orderedPlayers[idx].score;
    } else {
      const better = orderedPlayers.filter((p) => p.score > totalPointsRef.current).length;
      computedRank = better + 1;
    }
    setPlayerRank(computedRank);
  }, []);

  const applyRoomSnapshot = useCallback(
    async (room: RoomSnapshot) => {
      if (room.tour === 1 || room.tour === 2 || room.tour === 3) {
        setTour(room.tour);
      }

      const nextQuestions =
        Array.isArray(room.questions_json) && room.questions_json.length > 0
          ? room.questions_json
          : questionsRef.current;

      if (Array.isArray(room.questions_json) && room.questions_json.length > 0) {
        setQuestions(room.questions_json);
        questionsRef.current = room.questions_json;
      }

      const sec =
        typeof room.sec_per_question === "number" && room.sec_per_question > 0
          ? room.sec_per_question
          : secPerQuestionRef.current;

      if (room.status === "active") {
        const rawIdx =
          typeof room.current_question_index === "number" ? room.current_question_index : 0;
        const qIdx = Math.max(0, Math.min(rawIdx, Math.max(0, nextQuestions.length - 1)));

        const nowClientMs = Date.now();
        const parsedStartMs = room.question_started_at
          ? new Date(room.question_started_at).getTime()
          : nowClientMs;
        const safeStartMs = Number.isFinite(parsedStartMs) ? parsedStartMs : nowClientMs;

        const questionKey = `${room.tour ?? tour}-${qIdx}-${room.question_started_at || "no-start"}`;

        if (lastAppliedQuestionKeyRef.current !== questionKey) {
          lastAppliedQuestionKeyRef.current = questionKey;

          // Хосттун сааты менен телефондун саатынын айырмасын жумшартуу
          const rawDiff = nowClientMs - safeStartMs;
          if (Math.abs(rawDiff) > sec * 1000 + 2000) {
            clockOffsetMsRef.current = rawDiff;
          } else {
            clockOffsetMsRef.current = 0;
          }

          const adjustedStartMs = safeStartMs + clockOffsetMsRef.current;
          const rawEndMs = adjustedStartMs + sec * 1000;
          const endMs =
            rawEndMs <= nowClientMs ? nowClientMs + Math.min(sec, 10) * 1000 : rawEndMs;

          if (qIdx === 0 && totalPointsRef.current > 0 && !room.question_started_at) {
            setTotalPoints(0);
            totalPointsRef.current = 0;
          }

          setSecPerQuestion(sec);
          secPerQuestionRef.current = sec;
          setSelectedOption(null);
          setLastEarnedPoints(0);
          setWasLastCorrect(null);
          setCurrentIdx(qIdx);
          setQuestionEndTime(endMs);

          const initialRem = Math.max(1, Math.ceil((endMs - nowClientMs) / 1000));
          setTimeLeft(initialRem);
          timeLeftRef.current = initialRem;
        }
        setPhase("playing");
      } else if (room.status === "finished") {
        await fetchFinalPlacement(room.id);
        setPhase("finished");
      } else if (room.status === "waiting") {
        if (phaseRef.current === "finished") return;
        lastAppliedQuestionKeyRef.current = "";
        setPhase("lobby");
      }
    },
    [fetchFinalPlacement, tour]
  );

  useEffect(() => {
    if (!joined || !roomId) return;

    const pullRoomState = async () => {
      const { data } = await supabase
        .from("quiz_rooms")
        .select(
          "id, status, current_question_index, question_started_at, sec_per_question, tour, questions_json"
        )
        .eq("id", roomId)
        .maybeSingle();

      if (!data) {
        if (phaseRef.current === "finished") return;
        setJoined(false);
        setRoomId(null);
        setPlayerId(null);
        setPhase("lobby");
        setJoinError("Оюн аяктады же бөлмө жабылды.");
        return;
      }

      await applyRoomSnapshot(data as RoomSnapshot);
    };

    void pullRoomState();

    const channel = supabase
      .channel(`player-room-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "quiz_rooms",
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new) {
            void applyRoomSnapshot(payload.new as RoomSnapshot);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "quiz_rooms",
          filter: `id=eq.${roomId}`,
        },
        () => {
          if (phaseRef.current === "finished") return;
          setJoined(false);
          setRoomId(null);
          setPlayerId(null);
          setPhase("lobby");
          setJoinError("Оюн аяктады же бөлмө жабылды.");
        }
      )
      .subscribe();

    const fallbackPoll = setInterval(() => {
      void pullRoomState();
    }, 1500);

    return () => {
      clearInterval(fallbackPoll);
      supabase.removeChannel(channel);
    };
  }, [joined, roomId, applyRoomSnapshot]);

  useEffect(() => {
    if (phase !== "playing" || !questionEndTime) return;

    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((questionEndTime - Date.now()) / 1000));
      setTimeLeft(rem);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 180);
    return () => clearInterval(timer);
  }, [phase, questionEndTime]);

  const handleJoinGame = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nickname.trim();
    const cleanPin = roomPin.trim();
    if (!cleanName || !cleanPin || isJoining) return;

    setJoinError(null);
    setIsJoining(true);

    try {
      const { data: room } = await supabase
        .from("quiz_rooms")
        .select(
          "id, status, current_question_index, question_started_at, sec_per_question, tour, questions_json"
        )
        .eq("pin_code", cleanPin)
        .in("status", ["waiting", "active"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!room) {
        setJoinError("Бөлмө табылган жок же оюн аяктаган. PIN кодду текшерип кайра кириңиз.");
        setIsJoining(false);
        return;
      }

      const { data: existingPlayers } = await supabase
        .from("quiz_players")
        .select("nickname")
        .eq("room_id", room.id);

      const usedNames = new Set(
        (existingPlayers || []).map((p) => (p.nickname || "").trim().toLowerCase())
      );
      let finalNickname = cleanName;
      if (usedNames.has(cleanName.toLowerCase())) {
        let suffix = 2;
        while (usedNames.has(`${cleanName} (${suffix})`.toLowerCase())) {
          suffix++;
        }
        finalNickname = `${cleanName} (${suffix})`;
        setNickname(finalNickname);
      }

      const { data: createdPlayer, error: playerErr } = await supabase
        .from("quiz_players")
        .insert({
          room_id: room.id,
          nickname: finalNickname,
          avatar: selectedAvatar,
          score: 0,
          streak: 0,
        })
        .select("id")
        .single();

      if (playerErr) {
        setJoinError("Оюнчуну каттоодо ката кетти. Кайра аракет кылыңыз.");
        setIsJoining(false);
        return;
      }

      setRoomId(room.id);
      if (createdPlayer?.id) {
        setPlayerId(createdPlayer.id);
      }
      setTotalPoints(0);
      totalPointsRef.current = 0;
      setPlayerRank(0);
      setTotalPlayersCount(0);
      setJoined(true);
      await applyRoomSnapshot(room as RoomSnapshot);
    } finally {
      setIsJoining(false);
    }
  };

  const handleSelectOption = async (idx: number) => {
    if (selectedOption !== null || phase !== "playing" || timeLeftRef.current <= 0) return;

    const q = questions[currentIdx];
    const isCorrect = q ? idx === q.correctIndex : false;
    const speedRatio = Math.max(
      0.2,
      Math.min(1, timeLeftRef.current / Math.max(1, secPerQuestionRef.current))
    );
    const earned = isCorrect ? Math.round(100 + speedRatio * 100) : 0;
    const nextTotal = totalPointsRef.current + earned;
    const answeredAtIso = new Date().toISOString();

    setSelectedOption(idx);
    setWasLastCorrect(isCorrect);
    setLastEarnedPoints(earned);
    setTotalPoints(nextTotal);
    totalPointsRef.current = nextTotal;

    if (answerChannelRef.current && answerChannelReadyRef.current) {
      await answerChannelRef.current.send({
        type: "broadcast",
        event: "player_answer",
        payload: {
          playerId,
          nickname: nicknameRef.current.trim(),
          avatar: selectedAvatar,
          questionIndex: currentIdx,
          selectedOption: idx,
          score: nextTotal,
          answeredAt: answeredAtIso,
        },
      });
    }

    const updatePayload: Record<string, unknown> = {
      score: nextTotal,
      last_answered_at: answeredAtIso,
      last_answered_option: idx,
    };

    if (playerId) {
      const { error } = await supabase
        .from("quiz_players")
        .update(updatePayload)
        .eq("id", playerId);

      if (error) {
        await supabase
          .from("quiz_players")
          .update({
            score: nextTotal,
            last_answered_at: answeredAtIso,
          })
          .eq("id", playerId);
      }
    } else if (roomId) {
      const { error } = await supabase
        .from("quiz_players")
        .update(updatePayload)
        .eq("room_id", roomId)
        .eq("nickname", nicknameRef.current.trim());

      if (error) {
        await supabase
          .from("quiz_players")
          .update({
            score: nextTotal,
            last_answered_at: answeredAtIso,
          })
          .eq("room_id", roomId)
          .eq("nickname", nicknameRef.current.trim());
      }
    }
  };

  const currentQuestion = questions[currentIdx];
  const isTimeOver = phase === "playing" && timeLeft <= 0 && selectedOption !== null;
  const isTimedOutWithoutAnswer = phase === "playing" && timeLeft <= 0 && selectedOption === null;

  const renderPlacementCelebration = () => {
    if (playerRank === 1) {
      return {
        badge: "🥇 1-ОРУН • ЧЕМПИОН",
        title: "1-орунду алдыңыз! Куттуктайбыз!",
        subtitle: "Сиз эң мыкты жыйынтык көрсөттүңүз! Алтын медаль жана башкы сыйлык сиздики!",
        cardStyle: "from-amber-300 via-yellow-400 to-orange-500 text-slate-950 border-yellow-200",
        iconBg: "bg-white/90 text-amber-600",
      };
    }
    if (playerRank === 2) {
      return {
        badge: "🥈 2-ОРУН • КҮМҮШ МЕДАЛЬ",
        title: "2-орунду алдыңыз! Куттуктайбыз!",
        subtitle: "Эң сонун көрсөткүч! Биринчиликке бир кадам гана калды — азаматсыз!",
        cardStyle: "from-slate-200 via-slate-300 to-slate-400 text-slate-950 border-white",
        iconBg: "bg-white/90 text-slate-700",
      };
    }
    if (playerRank === 3) {
      return {
        badge: "🥉 3-ОРУН • КОЛО МЕДАЛЬ",
        title: "3-орунду алдыңыз! Куттуктайбыз!",
        subtitle: "Мыкты берилүү жана билим! Алдыңкы үчтүккө киргениңиз менен куттуктайбыз!",
        cardStyle: "from-amber-500 via-amber-600 to-orange-700 text-white border-amber-300",
        iconBg: "bg-white/20 text-amber-200",
      };
    }
    return {
      badge: "🏁 ОЮН АЯКТАДЫ",
      title: "Оюн аяктады!",
      subtitle: `Сиздин жалпы упайыңыз: ${totalPoints} упай. Азаматсыз!`,
      cardStyle: "from-blue-600 via-indigo-600 to-violet-700 text-white border-blue-300",
      iconBg: "bg-white/20 text-amber-300",
    };
  };

  const celebration = renderPlacementCelebration();
  const isTopThree = playerRank === 1 || playerRank === 2 || playerRank === 3;

  return (
    <div
      style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat bg-fixed relative text-slate-800 px-3 sm:px-5 py-4"
    >
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat -z-10"
        style={{ backgroundImage: `url('/images/bilim-valley-bg.png')` }}
      />

      <div className="max-w-3xl mx-auto space-y-4">
        <div className="bg-white/92 backdrop-blur-md rounded-2xl shadow-lg border border-white px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-xl shrink-0">
              {selectedAvatar}
            </span>
            <div>
              <p className="font-bold text-sm sm:text-base text-slate-900 leading-tight">
                {nickname.trim() || "Оюнчу"}
              </p>
              <p className="text-xs text-slate-500 font-medium">
                PIN: <span className="font-bold text-blue-700">{roomPin || "—"}</span> • {tour}-тур
              </p>
            </div>
          </div>

          <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-xs sm:text-sm shrink-0">
            ★ {totalPoints} упай
          </div>
        </div>

        {!joined && phase === "lobby" && (
          <form
            onSubmit={handleJoinGame}
            className="bg-white/94 backdrop-blur-md rounded-3xl shadow-2xl border border-white p-5 sm:p-7 space-y-5"
          >
            <div className="text-center space-y-1">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Билим Аренага кошулуу
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                PIN кодду, атыңызды жана смайликти тандап оюнга кириңиз
              </p>
            </div>

            {joinError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold text-center">
                {joinError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-5">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">PIN код</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    required
                    value={roomPin}
                    onChange={(e) => setRoomPin(e.target.value)}
                    placeholder="748291"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-bold tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="sm:col-span-7">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Атыңыз же лакап атыңыз
                </label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Атыңызды жазыңыз..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  Смайлик тандаңыз ({AVATAR_CHOICES.length} смайлик)
                </label>
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  Тандалганы: {selectedAvatar}
                </span>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 bg-slate-50/90 p-3 rounded-2xl border border-slate-200">
                {AVATAR_CHOICES.map((emoji) => {
                  const isSelected = selectedAvatar === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setSelectedAvatar(emoji)}
                      className={`h-11 rounded-xl flex items-center justify-center text-2xl transition cursor-pointer ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-md ring-2 ring-blue-300 scale-105"
                          : "bg-white hover:bg-blue-50 border border-slate-200"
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
              disabled={isJoining}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-60 text-white font-extrabold text-sm sm:text-base shadow-lg transition transform active:scale-[0.98] cursor-pointer"
            >
              {isJoining ? "Кошулууда..." : "Оюнга кирүү"}
            </button>
          </form>
        )}

        {joined && phase === "lobby" && (
          <div className="bg-white/92 backdrop-blur-md rounded-3xl shadow-xl border border-white p-7 text-center space-y-3">
            <div className="text-5xl">{selectedAvatar}</div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Сиз оюнга кошулдуңуз, {nickname}!
            </h2>
            <p className="text-sm text-slate-600">
              Алып баруучу оюнду баштаганга чейин күтүп туруңуз...
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
              PIN: {roomPin} • {tour}-тур
            </div>
          </div>
        )}

        {phase === "playing" && currentQuestion && (
          <div className="bg-white/94 backdrop-blur-md rounded-3xl shadow-2xl border border-white p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs sm:text-sm font-bold">
                Суроо #{currentIdx + 1} / {questions.length}
              </span>

              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-sm font-extrabold">
                <Clock className="w-4 h-4" />
                {timeLeft} сек
              </span>
            </div>

            {isTimeOver ? (
              <div className="rounded-3xl p-8 sm:p-11 text-center shadow-xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 text-white space-y-4">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-300">
                  ⏰ Убакыт бүттү • Жалпы упайыңыз
                </p>

                <div className="text-5xl sm:text-7xl font-black tracking-tight text-amber-300 drop-shadow">
                  {totalPoints} упай
                </div>

                <p className="text-sm sm:text-base font-bold opacity-95">
                  {wasLastCorrect
                    ? `Туура жооп (+${lastEarnedPoints} упай)`
                    : "Бул суроодо туура эмес"}
                </p>

                <p className="text-xs sm:text-sm font-semibold text-blue-100 pt-1">
                  Алып баруучу кийинки суроого өткүчө күтүп туруңуз...
                </p>
              </div>
            ) : isTimedOutWithoutAnswer ? (
              <div className="rounded-3xl p-8 sm:p-10 text-center shadow-xl border-2 border-amber-200 bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900 text-white space-y-3">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-300">
                  ⏰ Убакыт бүттү • Жооп берилген жок
                </p>
                <div className="text-4xl sm:text-6xl font-black text-amber-300">
                  {totalPoints} упай
                </div>
                <p className="text-xs sm:text-sm text-blue-100">
                  Алып баруучу кийинки суроого өткүчө күтүп туруңуз...
                </p>
              </div>
            ) : selectedOption !== null ? (
              <div
                className={`rounded-3xl p-7 sm:p-9 text-center shadow-xl border-2 space-y-3 transition-all ${
                  wasLastCorrect
                    ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-200"
                    : "bg-gradient-to-br from-rose-500 to-red-600 text-white border-rose-200"
                }`}
              >
                <div className="flex justify-center">
                  {wasLastCorrect ? (
                    <CheckCircle2 className="w-14 h-14 text-amber-200" />
                  ) : (
                    <XCircle className="w-14 h-14 text-white/90" />
                  )}
                </div>

                <p className="text-xs sm:text-sm font-bold uppercase tracking-wider opacity-95">
                  {wasLastCorrect ? "Туура жооп! Азаматсыз!" : "Бул жолу туура эмес"}
                </p>

                <div className="text-4xl sm:text-6xl font-black tracking-tight drop-shadow">
                  +{lastEarnedPoints} упай
                </div>

                <p className="text-sm sm:text-base font-bold bg-black/15 inline-block px-4 py-1.5 rounded-full">
                  Жалпы упайыңыз: {totalPoints} упай
                </p>

                <p className="text-xs sm:text-sm font-semibold opacity-95 pt-1">
                  ⏳ Секунд бүткүчө күтө туруңуз ({timeLeft} сек калды)...
                </p>
              </div>
            ) : (
              <>
                {playerMode === "phone-question" ? (
                  <div className="bg-gradient-to-r from-blue-800 via-indigo-800 to-sky-900 text-white rounded-2xl p-5 text-center shadow-md">
                    <h2 className="text-lg sm:text-2xl font-bold leading-snug">
                      {currentQuestion.question}
                    </h2>
                  </div>
                ) : (
                  <div className="bg-slate-100 text-slate-800 rounded-2xl p-4 text-center border border-slate-200">
                    <p className="text-sm font-bold">
                      📺 Суроону доскадан окуп, төмөнкү варианттан белгилеңиз
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt, idx) => {
                    const style = OPTION_STYLES[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => void handleSelectOption(idx)}
                        className={`p-4 sm:p-5 rounded-2xl text-left font-bold text-base sm:text-lg shadow-md flex items-center gap-3.5 text-white transition transform active:scale-[0.97] cursor-pointer ${style.bg}`}
                      >
                        <span className="w-10 h-10 rounded-xl bg-black/20 flex items-center justify-center font-extrabold shrink-0">
                          {style.label}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {phase === "finished" && (
          <div
            className={`rounded-3xl shadow-2xl border-2 p-6 sm:p-8 text-center space-y-4 bg-gradient-to-br ${celebration.cardStyle}`}
          >
            <div className="flex flex-col items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-black/15 text-xs sm:text-sm font-extrabold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                {celebration.badge}
              </span>

              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg ${celebration.iconBg}`}
              >
                <Trophy className="w-9 h-9" />
              </div>

              <div className="text-4xl">{selectedAvatar}</div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black leading-tight">{celebration.title}</h2>

            <p className="text-sm sm:text-base font-semibold max-w-xl mx-auto opacity-95">
              {celebration.subtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <div className="px-5 py-2.5 rounded-2xl bg-black/20 font-extrabold text-base sm:text-lg">
                ★ Жыйынтык: {totalPoints} упай
              </div>
              {isTopThree && totalPlayersCount > 0 && (
                <div className="px-5 py-2.5 rounded-2xl bg-black/20 font-bold text-sm sm:text-base">
                  Орун: {playerRank} / {totalPlayersCount}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white/80 text-slate-700 text-xs font-semibold shadow-xs">
            Билим Арена • Оюнчу экраны
          </span>
        </div>
      </div>
    </div>
  );
}
