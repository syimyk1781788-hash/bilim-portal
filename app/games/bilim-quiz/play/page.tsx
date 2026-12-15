"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Clock, Trophy, Sparkles, CheckCircle2, XCircle, KeyRound } from "lucide-react";

type Question = {
  id: string;
  tour: 1 | 2 | 3;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
};

type PlayerMode = "phone-question" | "board-only";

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
  {
    id: "play-2",
    tour: 1,
    question: "«Манас» эпосу канча бөлүктөн турат?",
    options: ["2 бөлүк", "3 бөлүк", "4 бөлүк", "5 бөлүк"],
    correctIndex: 1,
  },
  {
    id: "play-3",
    tour: 1,
    question: "Ысык-Көлдүн эң терең жери канча метр?",
    options: ["368 м", "512 м", "668 м", "820 м"],
    correctIndex: 2,
  },
  {
    id: "play-4",
    tour: 1,
    question: "Кыргыз Республикасынын мамлекеттик тили кайсы?",
    options: ["Орус тили", "Кыргыз тили", "Англис тили", "Казак тили"],
    correctIndex: 1,
  },
  {
    id: "play-5",
    tour: 1,
    question: "Кыргыз желегинде канча нур бар?",
    options: ["20 нур", "30 нур", "40 нур", "50 нур"],
    correctIndex: 2,
  },
];

export default function BilimQuizPlayPage() {
  const [roomPin, setRoomPin] = useState("748291");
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
  const [playerRank, setPlayerRank] = useState<number>(1);
  const [totalPlayersCount, setTotalPlayersCount] = useState<number>(1);

  const totalPointsRef = useRef<number>(0);
  const nicknameRef = useRef<string>("");
  const avatarRef = useRef<string>("😎");
  const timeLeftRef = useRef<number>(15);
  const secPerQuestionRef = useRef<number>(15);

  useEffect(() => {
    totalPointsRef.current = totalPoints;
  }, [totalPoints]);

  useEffect(() => {
    nicknameRef.current = nickname;
  }, [nickname]);

  useEffect(() => {
    avatarRef.current = selectedAvatar;
  }, [selectedAvatar]);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    secPerQuestionRef.current = secPerQuestion;
  }, [secPerQuestion]);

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

  const sendMessageToHost = useCallback(
    (payload: Record<string, unknown>) => {
      const cleanPin = roomPin.trim();
      if (typeof window === "undefined" || !("BroadcastChannel" in window) || !cleanPin) {
        return;
      }
      const bc = new BroadcastChannel(`bilim-quiz-room-${cleanPin}`);
      bc.postMessage(payload);
      setTimeout(() => bc.close(), 150);
    },
    [roomPin]
  );

  useEffect(() => {
    const cleanPin = roomPin.trim();
    if (!cleanPin) return;
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;

    const bc = new BroadcastChannel(`bilim-quiz-room-${cleanPin}`);
    bc.onmessage = (event) => {
      const data = event.data;
      if (!data) return;

      if (data.type === "START_GAME") {
        const nextSec = typeof data.sec === "number" && data.sec > 0 ? data.sec : secPerQuestionRef.current;
        const nextEnd =
          typeof data.endTime === "number" && data.endTime > 0
            ? data.endTime
            : Date.now() + nextSec * 1000;
        const nextIdx = typeof data.questionIndex === "number" ? data.questionIndex : 0;

        if (typeof data.tour === "number" && (data.tour === 1 || data.tour === 2 || data.tour === 3)) {
          setTour(data.tour);
        }
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setQuestions(data.questions);
        }

        setSecPerQuestion(nextSec);
        setTotalPoints(0);
        totalPointsRef.current = 0;
        setLastEarnedPoints(0);
        setWasLastCorrect(null);
        setSelectedOption(null);
        setCurrentIdx(nextIdx);
        setQuestionEndTime(nextEnd);
        setTimeLeft(nextSec);
        setPhase("playing");
      }

      if (data.type === "NEXT_QUESTION") {
        const nextSec = typeof data.sec === "number" && data.sec > 0 ? data.sec : secPerQuestionRef.current;
        const nextEnd =
          typeof data.endTime === "number" && data.endTime > 0
            ? data.endTime
            : Date.now() + nextSec * 1000;
        const nextIdx = typeof data.questionIndex === "number" ? data.questionIndex : 0;

        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setQuestions(data.questions);
        }

        setSecPerQuestion(nextSec);
        setSelectedOption(null);
        setLastEarnedPoints(0);
        setWasLastCorrect(null);
        setCurrentIdx(nextIdx);
        setQuestionEndTime(nextEnd);
        setTimeLeft(nextSec);
        setPhase("playing");
      }

      if (data.type === "FINISH_GAME") {
        const myName = nicknameRef.current.trim();
        const myPts = totalPointsRef.current;

        if (Array.isArray(data.leaderboard) && data.leaderboard.length > 0) {
          setTotalPlayersCount(data.leaderboard.length);
          const foundIdx = data.leaderboard.findIndex(
            (item: { nickname?: string; points?: number }) => item.nickname === myName
          );
          if (foundIdx >= 0) {
            setPlayerRank(foundIdx + 1);
          } else {
            const betterCount = data.leaderboard.filter(
              (item: { points?: number }) => (item.points ?? 0) > myPts
            ).length;
            setPlayerRank(betterCount + 1);
          }
        } else {
          setPlayerRank(myPts > 0 ? 1 : 2);
          setTotalPlayersCount(1);
        }

        setPhase("finished");
      }
    };

    return () => {
      bc.close();
    };
  }, [roomPin]);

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

  const handleJoinGame = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nickname.trim();
    const cleanPin = roomPin.trim();
    if (!cleanName || !cleanPin) return;

    setJoined(true);
    setPhase("lobby");

    sendMessageToHost({
      type: "PLAYER_JOINED",
      nickname: cleanName,
      avatar: selectedAvatar,
      room: cleanPin,
    });
  };

  const handleSelectOption = (idx: number) => {
    if (selectedOption !== null || phase !== "playing") return;

    const q = questions[currentIdx];
    const isCorrect = q ? idx === q.correctIndex : false;
    const speedRatio = Math.max(0.2, Math.min(1, timeLeftRef.current / Math.max(1, secPerQuestionRef.current)));
    const earned = isCorrect ? Math.round(100 + speedRatio * 100) : 0;
    const nextTotal = totalPointsRef.current + earned;

    setSelectedOption(idx);
    setWasLastCorrect(isCorrect);
    setLastEarnedPoints(earned);
    setTotalPoints(nextTotal);
    totalPointsRef.current = nextTotal;

    sendMessageToHost({
      type: "PLAYER_ANSWERED",
      nickname: nicknameRef.current.trim() || "Оюнчу",
      avatar: avatarRef.current,
      optionIndex: idx,
      isCorrect,
      points: nextTotal,
      earnedPoints: earned,
      questionIndex: currentIdx,
    });
  };

  const currentQuestion = questions[currentIdx];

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
      badge: `🏅 ${playerRank}-ОРУН`,
      title: `${playerRank}-орунду ээледиңиз! Куттуктайбыз!`,
      subtitle: "Оюнга активдүү катышканыңыз үчүн рахмат! Кийинки турда дагы да жогору көтөрүлүңүз!",
      cardStyle: "from-blue-600 via-indigo-600 to-violet-700 text-white border-blue-300",
      iconBg: "bg-white/20 text-amber-300",
    };
  };

  const celebration = renderPlacementCelebration();

  return (
    <div
      style={{ fontFamily: KYRGYZ_CLEAN_FONT }}
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat bg-fixed relative text-slate-800 px-3 sm:px-5 py-4"
    >
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat -z-10"
        style={{ backgroundImage: `url('/imagesbilim-valley-bg.png')` }}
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

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-5">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  PIN код
                </label>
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
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-sm sm:text-base shadow-lg transition transform active:scale-98 cursor-pointer"
            >
              Оюнга кирүү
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

            {selectedOption !== null ? (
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
                        onClick={() => handleSelectOption(idx)}
                        className={`p-4 sm:p-5 rounded-2xl text-left font-bold text-base sm:text-lg shadow-md flex items-center gap-3.5 text-white transition transform active:scale-97 cursor-pointer ${style.bg}`}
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

              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg ${celebration.iconBg}`}>
                <Trophy className="w-9 h-9" />
              </div>

              <div className="text-4xl">{selectedAvatar}</div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black leading-tight">
              {celebration.title}
            </h2>

            <p className="text-sm sm:text-base font-semibold max-w-xl mx-auto opacity-95">
              {celebration.subtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <div className="px-5 py-2.5 rounded-2xl bg-black/20 font-extrabold text-base sm:text-lg">
                ★ Жыйынтык: {totalPoints} упай
              </div>
              <div className="px-5 py-2.5 rounded-2xl bg-black/20 font-bold text-sm sm:text-base">
                Орун: {playerRank} / {Math.max(1, totalPlayersCount)}
              </div>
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