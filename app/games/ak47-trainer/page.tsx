'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

type Lang = 'ky' | 'ru';

type WeaponConfig = {
  id: string;
  path: string;
  name: { ky: string; ru: string };
  badge: { ky: string; ru: string };
  desc: { ky: string; ru: string };
  author: string;
  modelUrl?: string;
  licenseName: string;
  licenseUrl?: string;
  modified?: boolean;
  spreadFactor: number;
};

const WEAPONS: WeaponConfig[] = [
  {
    id: 'ak47-main',
    path: '/models/ak-47.glb',
    name: { ky: 'АК-47 (Негизги)', ru: 'АК-47 (Основной)' },
    badge: { ky: '10 бөлүк', ru: '10 деталей' },
    desc: { ky: 'Классикалык автомат, 1 катар тизме', ru: 'Классический автомат, 1 столбец' },
    author: 'Ika3D (@liagogava) — Sketchfab',
    modelUrl: 'https://sketchfab.com/3d-models/ak-47-114e29f502e0484890c4614aa0dbbaaa',
    licenseName: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    modified: true,
    spreadFactor: 0.45,
  },
  {
    id: 'ak47-assault',
    path: '/models/ak_47_assault_rifle.glb',
    name: { ky: 'АК-47 (Штурмдук)', ru: 'АК-47 (Штурмовой)' },
    badge: { ky: 'Окуу модели', ru: 'Учебная модель' },
    desc: { ky: 'Окуу машыгуусу үчүн вариант', ru: 'Вариант для учебной сборки' },
    author: 'Sketchfab',
    licenseName: 'CC BY / Sketchfab (source to be verified)',
    modified: true,
    spreadFactor: 0.45,
  },
  {
    id: 'ak47-alt',
    path: '/models/ak-47 (1).glb',
    name: { ky: 'АК-47 (Вариант 2)', ru: 'АК-47 (Вариант 2)' },
    badge: { ky: 'Деталдуу', ru: 'Детализированный' },
    desc: { ky: 'Кошумча деталдуу АК модели', ru: 'Детализированный вариант АК' },
    author: 'Sketchfab',
    licenseName: 'CC BY / Sketchfab (source to be verified)',
    modified: true,
    spreadFactor: 0.45,
  },
  {
    id: 'pp19-vityaz',
    path: '/models/pp-19-01_vityaz.glb',
    name: { ky: 'ПП-19-01 «Витязь»', ru: 'ПП-19-01 «Витязь»' },
    badge: { ky: 'ПП • 2 катар', ru: 'ПП • 2 столбца' },
    desc: { ky: 'Көп деталдуу модель, 2 катар тизме', ru: 'Много деталей, список в 2 столбца' },
    author: 'Sketchfab',
    licenseName: 'CC BY / Sketchfab (source to be verified)',
    modified: true,
    spreadFactor: 0.45,
  },
  {
    id: 'pp19-bizon',
    path: '/models/pp-19_bizon.glb',
    name: { ky: 'ПП-19 «Бизон»', ru: 'ПП-19 «Бизон»' },
    badge: { ky: 'ПП', ru: 'ПП' },
    desc: { ky: 'Цилиндр магазиндүү пистолет-пулемёт', ru: 'Пистолет-пулемёт со шнековым магазином' },
    author: 'Sketchfab',
    licenseName: 'CC BY / Sketchfab (source to be verified)',
    modified: true,
    spreadFactor: 0.45,
  },
  {
    id: 'odqbz-97',
    path: '/models/odqbz-97-ar-a1_97.glb',
    name: { ky: 'QBZ-97 (AR-A1)', ru: 'QBZ-97 (AR-A1)' },
    badge: { ky: 'Штурмдук', ru: 'Штурмовая' },
    desc: { ky: 'Булл-пап схемасындагы автомат', ru: 'Автомат компоновки булл-пап' },
    author: 'EXcaliburK117 — Sketchfab',
    modelUrl: 'https://sketchfab.com/3d-models/odqbz-97-ar-a1-97-8c5d6ee618f943808f801ccf2b5c8a67',
    licenseName: 'Sketchfab Standard (NoAI)',
    licenseUrl: 'https://sketchfab.com/licenses',
    modified: true,
    spreadFactor: 0.45,
  },
];

const PART_NAME_POOL: { ky: string; ru: string }[] = [
  { ky: 'Кабылдагыч', ru: 'Коробка' },
  { ky: 'Ствол', ru: 'Ствол' },
  { ky: 'Затвор рамасы', ru: 'Затвор' },
  { ky: 'Капкагы', ru: 'Крышка' },
  { ky: 'Цевьё', ru: 'Цевьё' },
  { ky: 'Приклад', ru: 'Приклад' },
  { ky: 'Кармагыч', ru: 'Рукоятка' },
  { ky: 'Мээлөөчү', ru: 'Прицел' },
  { ky: 'Магазин', ru: 'Магазин' },
  { ky: 'Ок', ru: 'Патрон' },
  { ky: 'Тээги', ru: 'Спуск' },
  { ky: 'Шомпол', ru: 'Шомпол' },
  { ky: 'Кайтаруучу', ru: 'Возврат' },
  { ky: 'Газ түтүгү', ru: 'Газ. трубка' },
  { ky: 'Пламегаситель', ru: 'Пламегаситель' },
  { ky: 'Сактагыч', ru: 'Предохранитель' },
];

const PART_LABELS_BY_WEAPON: Record<string, Record<number, { ky: string; ru: string }>> = {
  'ak47-main': {
    0: { ky: 'Кабылдагыч', ru: 'Ствольная коробка' },
    1: { ky: 'Цевьё', ru: 'Цевьё' },
    2: { ky: 'Ствол жана мээлөөчү', ru: 'Ствол и прицел' },
    3: { ky: 'Капкагы', ru: 'Крышка' },
    4: { ky: 'Затвор рамасы', ru: 'Затворная рама' },
    5: { ky: 'Магазин', ru: 'Магазин' },
    6: { ky: 'Приклад', ru: 'Приклад' },
    7: { ky: 'Кармагыч', ru: 'Рукоятка' },
    8: { ky: 'Ок (патрон)', ru: 'Патрон' },
    9: { ky: 'Тээги механизми', ru: 'УСМ' },
  },
  'ak47-alt': {
    0: { ky: 'Ствол жана мээлөөчү', ru: 'Ствол и прицел' },
    1: { ky: 'Кабылдагыч', ru: 'Ствольная коробка' },
    2: { ky: 'Магазин', ru: 'Магазин' },
    3: { ky: 'Затвор рамасы', ru: 'Затворная рама' },
    4: { ky: 'Приклад', ru: 'Приклад' },
    5: { ky: 'Кармагыч', ru: 'Рукоятка' },
  },
};

const UI = {
  ky: {
    title: 'АЧД — 3D Курал Тренажери',
    selectTitle: 'Машыгуу үчүн куралды тандаңыз',
    selectSubtitle: 'Каалаган автоматты же куралды басып, 3D чогултуу тренажерине кириңиз',
    openTrainer: 'Баштоо',
    back: 'Артка',
    subtitle: 'Стандарттык ирет боюнча чогултуңуз (туура эмес бассаңыз кызыл күйөт)',
    disassemble: 'Чачуу',
    reset: 'Кайра чачуу',
    assembleAll: 'Чогултуу',
    assembled: 'Жыйналды',
    errors: 'Ката',
    step: 'Кадам',
    partsList: 'Бөлүктөр (аралаш)',
    clickHint: 'Стандарттык иретте биринин артынан бирин басыңыз',
    doneTitle: 'Азаматсыз! Стандарт боюнча толук жыйналды!',
    doneTime: 'Жыйноо убактысы:',
    sec: 'сек',
    minMark: 'мүнөт өттү',
    playAgain: 'Кайра ойноо',
    wrongOrder: 'Туура эмес ирет! Адегенде башка бөлүктү коюңуз.',
    alreadyDone: 'Бул бөлүк мурунтан жыйналган!',
    fullscreenEnter: 'Толук экран',
    fullscreenExit: 'Чыгуу',
  },
  ru: {
    title: 'НВП — 3D Тренажер Оружия',
    selectTitle: 'Выберите оружие для тренировки',
    selectSubtitle: 'Нажмите на нужный автомат или модель, чтобы открыть 3D-тренажер',
    openTrainer: 'Открыть',
    back: 'Назад',
    subtitle: 'Собирайте в стандартном порядке (при ошибке загорается красным)',
    disassemble: 'Разобрать',
    reset: 'Заново',
    assembleAll: 'Собрать',
    assembled: 'Собрано',
    errors: 'Ошибки',
    step: 'Шаг',
    partsList: 'Детали (вперемешку)',
    clickHint: 'Нажимайте детали строго по стандартному порядку сборки',
    doneTitle: 'Отлично! Собрано по стандарту!',
    doneTime: 'Время сборки:',
    sec: 'сек',
    minMark: 'мин. прошло',
    playAgain: 'Играть снова',
    wrongOrder: 'Неверный порядок! Сначала установите другую деталь.',
    alreadyDone: 'Эта деталь уже собрана!',
    fullscreenEnter: 'Полный экран',
    fullscreenExit: 'Выйти',
  },
};

function playSound(type: 'correct' | 'wrong' | 'minute' | 'finish', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const now = ctx.currentTime;

  const tone = (
    freq: number,
    start: number,
    duration: number,
    wave: OscillatorType = 'sine',
    gainVal = 0.14
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (type === 'correct') {
    tone(660, now, 0.11, 'triangle', 0.16);
    tone(880, now + 0.08, 0.16, 'triangle', 0.16);
  } else if (type === 'wrong') {
    tone(210, now, 0.16, 'sawtooth', 0.15);
    tone(150, now + 0.12, 0.22, 'sawtooth', 0.15);
  } else if (type === 'minute') {
    tone(523.25, now, 0.14, 'sine', 0.16);
    tone(523.25, now + 0.2, 0.14, 'sine', 0.16);
    tone(783.99, now + 0.4, 0.24, 'triangle', 0.18);
  } else if (type === 'finish') {
    tone(523.25, now, 0.12, 'triangle', 0.16);
    tone(659.25, now + 0.12, 0.12, 'triangle', 0.16);
    tone(783.99, now + 0.24, 0.16, 'triangle', 0.16);
    tone(1046.5, now + 0.4, 0.35, 'triangle', 0.18);
  }

  window.setTimeout(() => {
    ctx.close().catch(() => {});
  }, 1200);
}

function formatPartName(weaponId: string, raw: string, index: number, lang: Lang): string {
  const n = raw.toLowerCase();
  if (n.includes('bullet') || n.includes('ammo') || n.includes('round')) {
    return lang === 'ky' ? 'Ок' : 'Патрон';
  }
  if (n.includes('mag') || n.includes('clip')) {
    return lang === 'ky' ? 'Магазин' : 'Магазин';
  }
  if (n.includes('stock') || n.includes('butt')) {
    return lang === 'ky' ? 'Приклад' : 'Приклад';
  }
  if (n.includes('barrel')) {
    return lang === 'ky' ? 'Ствол' : 'Ствол';
  }
  if (n.includes('cover') || n.includes('dust')) {
    return lang === 'ky' ? 'Капкагы' : 'Крышка';
  }
  if (n.includes('grip')) {
    return lang === 'ky' ? 'Кармагыч' : 'Рукоятка';
  }
  if (n.includes('bolt') || n.includes('carrier')) {
    return lang === 'ky' ? 'Затвор рамасы' : 'Затвор';
  }
  if (n.includes('trigger')) {
    return lang === 'ky' ? 'Тээги' : 'Спуск';
  }
  if (n.includes('sight')) {
    return lang === 'ky' ? 'Мээлөөчү' : 'Прицел';
  }
  if (n.includes('handguard') || n.includes('wood')) {
    return lang === 'ky' ? 'Цевьё' : 'Цевьё';
  }
  if (n.includes('receiver') || n.includes('body')) {
    return lang === 'ky' ? 'Кабылдагыч' : 'Коробка';
  }

  const mapped = PART_LABELS_BY_WEAPON[weaponId]?.[index];
  if (mapped) return mapped[lang];

  const poolItem = PART_NAME_POOL[index % PART_NAME_POOL.length];
  const cycle = Math.floor(index / PART_NAME_POOL.length);
  return cycle > 0 ? `${poolItem[lang]} ${cycle + 1}` : poolItem[lang];
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type PartMeta = {
  id: string;
  rawName: string;
  index: number;
  object: THREE.Mesh;
  basePos: THREE.Vector3;
  dir: THREE.Vector3;
};

function WeaponScene({
  weapon,
  isDisassembled,
  assembledIds,
  hoveredId,
  wrongId,
  onTryAssemble,
  onPartsLoaded,
}: {
  weapon: WeaponConfig;
  isDisassembled: boolean;
  assembledIds: string[];
  hoveredId: string | null;
  wrongId: string | null;
  onTryAssemble: (id: string) => void;
  onPartsLoaded: (list: { id: string; rawName: string; index: number }[]) => void;
}) {
  const { scene } = useGLTF(encodeURI(weapon.path));
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const { clonedScene, fitScale, fitOffset, rotateY } = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());

    const yaw = size.z > size.x * 1.25 ? Math.PI / 2 : 0;
    clone.rotation.y = yaw;
    clone.updateMatrixWorld(true);

    const rotBox = new THREE.Box3().setFromObject(clone);
    const rotSize = rotBox.getSize(new THREE.Vector3());
    const rotCenter = rotBox.getCenter(new THREE.Vector3());

    const maxDim = Math.max(rotSize.x, rotSize.y, rotSize.z) || 1;
    const scale = 2.4 / maxDim;

    return {
      clonedScene: clone,
      fitScale: scale,
      fitOffset: rotCenter.clone().multiplyScalar(-scale),
      rotateY: yaw,
    };
  }, [scene]);

  useEffect(() => {
    camera.position.set(0, 0.12, 2.35);
    camera.lookAt(0, 0, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [weapon.id, rotateY, camera]);

  const parts = useMemo<PartMeta[]>(() => {
    clonedScene.updateMatrixWorld(true);
    const fullBox = new THREE.Box3().setFromObject(clonedScene);
    const center = fullBox.getCenter(new THREE.Vector3());

    const list: PartMeta[] = [];
    let idx = 0;

    clonedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const box = new THREE.Box3().setFromObject(mesh);
        const objCenter = box.getCenter(new THREE.Vector3());
        const dir = objCenter.clone().sub(center);
        if (dir.lengthSq() < 0.0001) dir.set(0, 1, 0);
        dir.normalize();

        if (mesh.material && !Array.isArray(mesh.material)) {
          mesh.material = mesh.material.clone();
        }

        const rawName = mesh.name || `part_${idx + 1}`;
        list.push({
          id: `${rawName}_${idx}`,
          rawName,
          index: idx,
          object: mesh,
          basePos: mesh.position.clone(),
          dir,
        });
        idx++;
      }
    });

    return list;
  }, [clonedScene]);

  useEffect(() => {
    onPartsLoaded(parts.map((p) => ({ id: p.id, rawName: p.rawName, index: p.index })));
  }, [parts, onPartsLoaded]);

  useFrame((_, delta) => {
    const step = Math.min(1, delta * 9);
    for (const part of parts) {
      const isPartAssembled = assembledIds.includes(part.id);
      const spread = isDisassembled && !isPartAssembled ? weapon.spreadFactor : 0;
      const target = part.basePos.clone().addScaledVector(part.dir, spread);
      part.object.position.lerp(target, step);

      const mat = part.object.material as THREE.MeshStandardMaterial | undefined;
      if (mat && 'emissive' in mat) {
        if (wrongId === part.id) {
          mat.emissive.set('#ef4444');
          mat.emissiveIntensity = 0.85;
        } else if (hoveredId === part.id) {
          mat.emissive.set('#38bdf8');
          mat.emissiveIntensity = 0.55;
        } else if (isDisassembled && !isPartAssembled) {
          mat.emissive.set('#f59e0b');
          mat.emissiveIntensity = 0.22;
        } else if (isDisassembled && isPartAssembled) {
          mat.emissive.set('#10b981');
          mat.emissiveIntensity = 0.16;
        } else {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
        }
      }
    }
  });

  const handleClick = (e: { stopPropagation: () => void; object: THREE.Object3D }) => {
    e.stopPropagation();
    if (!isDisassembled) return;
    const found = parts.find((p) => p.object.uuid === e.object.uuid);
    if (!found) return;
    onTryAssemble(found.id);
  };

  return (
    <>
      <group scale={fitScale} position={fitOffset}>
        <primitive object={clonedScene} onClick={handleClick} />
      </group>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      />
    </>
  );
}

export default function WeaponTrainerGamePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [lang, setLang] = useState<Lang>('ky');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [weaponOrder, setWeaponOrder] = useState<WeaponConfig[]>(WEAPONS);
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponConfig | null>(null);

  const [parts, setParts] = useState<{ id: string; rawName: string; index: number }[]>([]);
  const [shuffledPartIds, setShuffledPartIds] = useState<string[]>([]);
  const [isDisassembled, setIsDisassembled] = useState(false);
  const [assembledIds, setAssembledIds] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const [toast, setToast] = useState<{ text: string; type: 'info' | 'error' } | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const timerRef = useRef<number | null>(null);
  const finishTimeoutRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastMinuteRef = useRef<number>(0);

  const t = UI[lang];

  const clearFinishTimeout = () => {
    if (finishTimeoutRef.current !== null) {
      window.clearTimeout(finishTimeoutRef.current);
      finishTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearFinishTimeout();
  }, []);

  useEffect(() => {
    setWeaponOrder(shuffleArray(WEAPONS));
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Браузер уруксат бербесе үнсүз өтөт
    }
  }, []);

  const showToast = (text: string, type: 'info' | 'error' = 'info') => {
    setToast({ text, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 1600);
  };

  useEffect(() => {
    if (isRunning) {
      startTimeRef.current = performance.now() - elapsedMs;
      timerRef.current = window.setInterval(() => {
        const nowMs = performance.now() - startTimeRef.current;
        setElapsedMs(nowMs);

        const mins = Math.floor(nowMs / 60000);
        if (mins > 0 && mins > lastMinuteRef.current) {
          lastMinuteRef.current = mins;
          playSound('minute', soundEnabled);
          showToast(`⏱ ${mins} ${t.minMark}`, 'info');
        }
      }, 50);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, soundEnabled, t.minMark]);

  const resetSessionState = () => {
    clearFinishTimeout();
    setParts([]);
    setShuffledPartIds([]);
    setIsDisassembled(false);
    setAssembledIds([]);
    setHoveredId(null);
    setWrongId(null);
    setErrorCount(0);
    setElapsedMs(0);
    setIsRunning(false);
    setIsFinished(false);
    setToast(null);
    lastMinuteRef.current = 0;
  };

  const handleOpenWeapon = (w: WeaponConfig) => {
    resetSessionState();
    setSelectedWeapon(w);
  };

  const handleBackToLobby = () => {
    resetSessionState();
    setSelectedWeapon(null);
  };

  const handleDisassemble = () => {
    clearFinishTimeout();
    setShuffledPartIds(shuffleArray(parts.map((p) => p.id)));
    setIsDisassembled(true);
    setAssembledIds([]);
    setHoveredId(null);
    setWrongId(null);
    setErrorCount(0);
    setElapsedMs(0);
    setIsFinished(false);
    lastMinuteRef.current = 0;
    setIsRunning(true);
  };

  const handleAssembleAll = () => {
    clearFinishTimeout();
    setIsRunning(false);
    setIsFinished(false);
    setIsDisassembled(false);
    setAssembledIds([]);
    setWrongId(null);
    setErrorCount(0);
    setElapsedMs(0);
    lastMinuteRef.current = 0;
  };

  const handleTryAssemble = (id: string) => {
    if (!isDisassembled || isFinished) return;

    if (assembledIds.includes(id)) {
      playSound('wrong', soundEnabled);
      showToast(t.alreadyDone, 'error');
      return;
    }

    const expectedPart = parts[assembledIds.length];
    if (!expectedPart) return;

    if (id !== expectedPart.id) {
      setWrongId(id);
      setErrorCount((c) => c + 1);
      playSound('wrong', soundEnabled);
      showToast(t.wrongOrder, 'error');
      window.setTimeout(() => {
        setWrongId((prev) => (prev === id ? null : prev));
      }, 750);
      return;
    }

    const next = [...assembledIds, id];
    setAssembledIds(next);
    setWrongId(null);

    if (parts.length > 0 && next.length === parts.length) {
      setIsRunning(false);
      playSound('finish', soundEnabled);
      clearFinishTimeout();
      finishTimeoutRef.current = window.setTimeout(() => {
        setIsFinished(true);
        finishTimeoutRef.current = null;
      }, 3000);
    } else {
      playSound('correct', soundEnabled);
    }
  };

  const orderedParts = useMemo(() => {
    if (!isDisassembled || shuffledPartIds.length === 0) return parts;
    const map = new Map(parts.map((p) => [p.id, p]));
    const list = shuffledPartIds.map((id) => map.get(id)).filter(Boolean) as typeof parts;
    const remaining = parts.filter((p) => !shuffledPartIds.includes(p.id));
    return [...list, ...remaining];
  }, [parts, isDisassembled, shuffledPartIds]);

  const formattedSeconds = (elapsedMs / 1000).toFixed(1);
  const isTwoColumnParts =
    selectedWeapon?.id === 'pp19-vityaz' || orderedParts.length > 20;

  return (
    <div
      ref={containerRef}
      className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col select-none"
    >
      <header className="border-b border-slate-800 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-900/90">
        <div className="flex items-center gap-2.5 min-w-0">
          {selectedWeapon && (
            <button
              type="button"
              onClick={handleBackToLobby}
              className="shrink-0 min-h-[40px] px-3.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-xs sm:text-sm font-bold text-white transition touch-manipulation"
            >
              ← {t.back}
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-bold text-white truncate">
              {selectedWeapon ? `${t.title} — ${selectedWeapon.name[lang]}` : t.title}
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400 hidden sm:block">
              {selectedWeapon ? t.subtitle : t.selectSubtitle}
            </p>
          </div>
        </div>

        {selectedWeapon && (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs sm:text-sm font-mono font-bold text-amber-400">
              ⏱ {formattedSeconds} {t.sec}
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-emerald-400">
              {t.assembled}: {isDisassembled ? assembledIds.length : parts.length}/{parts.length}
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-red-500/40 text-xs font-semibold text-red-400">
              {t.errors}: {errorCount}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="min-h-[42px] px-3 rounded-xl border border-sky-500/50 bg-sky-600/20 text-sky-200 text-xs sm:text-sm font-semibold hover:bg-sky-600/35 active:scale-[0.98] touch-manipulation"
          >
            {isFullscreen ? `⤢ ${t.fullscreenExit}` : `⛶ ${t.fullscreenEnter}`}
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="min-h-[42px] px-3 rounded-xl border border-slate-700 bg-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-700 active:scale-[0.98] touch-manipulation"
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === 'ky' ? 'ru' : 'ky')}
            className="min-h-[42px] px-3.5 rounded-xl border border-slate-700 bg-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-700 active:scale-[0.98] touch-manipulation"
          >
            {lang === 'ky' ? 'RU' : 'KY'}
          </button>
        </div>
      </header>

      {!selectedWeapon ? (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-white">{t.selectTitle}</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">{t.selectSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {weaponOrder.map((w) => (
              <div
                key={w.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenWeapon(w)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenWeapon(w);
                  }
                }}
                className="group cursor-pointer text-left rounded-2xl border border-slate-800 bg-slate-900/80 hover:bg-slate-900 hover:border-sky-500/70 p-5 transition flex flex-col justify-between gap-4 shadow-lg active:scale-[0.99] touch-manipulation"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base sm:text-lg font-bold text-white group-hover:text-sky-300 transition">
                      {w.name[lang]}
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300">
                      {w.badge[lang]}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-400">{w.desc[lang]}</p>
                </div>

                <div className="flex items-center justify-end">
                  <span className="font-bold text-xs text-amber-400 group-hover:translate-x-0.5 transition">
                    {t.openTrainer} →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </main>
      ) : (
        <>
          <nav className="border-b border-slate-800/80 bg-slate-900/50 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {weaponOrder.map((w) => {
                const active = selectedWeapon.id === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleOpenWeapon(w)}
                    className={`shrink-0 min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition flex items-center gap-2 touch-manipulation ${
                      active
                        ? 'bg-sky-600 border-sky-400 text-white shadow'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-500'
                    }`}
                  >
                    <span>{w.name[lang]}</span>
                    <span className="text-[10px] sm:text-xs px-1.5 py-0.5 rounded bg-black/25">
                      {w.badge[lang]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDisassemble}
                className="min-h-[40px] px-5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-[0.98] text-xs sm:text-sm font-bold text-white shadow transition touch-manipulation"
              >
                {isDisassembled ? t.reset : t.disassemble}
              </button>
              {isDisassembled && (
                <button
                  type="button"
                  onClick={handleAssembleAll}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-[0.98] border border-slate-600 text-xs sm:text-sm font-semibold text-slate-100 transition touch-manipulation"
                >
                  {t.assembleAll}
                </button>
              )}
            </div>
          </nav>

          <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
            <section
              className={`${
                isTwoColumnParts ? 'lg:col-span-7 xl:col-span-8' : 'lg:col-span-9 xl:col-span-9'
              } relative flex flex-col bg-gradient-to-b from-slate-900 to-slate-950`}
            >
              <div className="relative h-[48dvh] sm:h-[56dvh] lg:h-auto lg:flex-1 min-h-[280px] touch-none">
                <Canvas dpr={[1, 2]} camera={{ position: [0, 0.12, 2.35], fov: 45 }}>
                  <ambientLight intensity={0.75} />
                  <directionalLight position={[4, 6, 4]} intensity={1.2} />
                  <directionalLight position={[-4, 2, -4]} intensity={0.6} />

                  <Suspense fallback={null}>
                    <WeaponScene
                      weapon={selectedWeapon}
                      isDisassembled={isDisassembled}
                      assembledIds={assembledIds}
                      hoveredId={hoveredId}
                      wrongId={wrongId}
                      onTryAssemble={handleTryAssemble}
                      onPartsLoaded={setParts}
                    />
                    <Environment preset="studio" />
                    <ContactShadows position={[0, -0.65, 0]} opacity={0.4} scale={5} blur={2} />
                  </Suspense>
                </Canvas>

                {toast && (
                  <div
                    className={`absolute top-3 left-1/2 -translate-x-1/2 max-w-[92%] text-center text-xs sm:text-sm font-bold px-4 py-2 rounded-xl shadow-lg border pointer-events-none ${
                      toast.type === 'error'
                        ? 'bg-red-950/95 border-red-500 text-red-200'
                        : 'bg-slate-900/95 border-sky-500/50 text-sky-200'
                    }`}
                  >
                    {toast.text}
                  </div>
                )}

                {isFinished && (
                  <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
                      <div className="text-4xl mb-2">🏆</div>
                      <h2 className="text-lg sm:text-xl font-bold text-white">{t.doneTitle}</h2>
                      <p className="text-slate-300 mt-2 text-sm">{t.doneTime}</p>
                      <div className="text-4xl font-mono font-bold text-emerald-400 my-2">
                        {formattedSeconds} {t.sec}
                      </div>
                      <p className="text-xs sm:text-sm text-red-400 mb-4">
                        {t.errors}: {errorCount}
                      </p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        <button
                          type="button"
                          onClick={handleDisassemble}
                          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold text-white touch-manipulation"
                        >
                          {t.playAgain}
                        </button>
                        <button
                          type="button"
                          onClick={handleAssembleAll}
                          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-slate-200 touch-manipulation"
                        >
                          {t.assembleAll}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <aside
              className={`${
                isTwoColumnParts ? 'lg:col-span-5 xl:col-span-4' : 'lg:col-span-3 xl:col-span-3'
              } border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/70 p-2.5 sm:p-3 flex flex-col gap-2 max-h-[46dvh] lg:max-h-[calc(100dvh-120px)] overflow-y-auto`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-bold text-white truncate">
                    {t.partsList} ({orderedParts.length})
                  </h2>
                  <p className="text-[10px] sm:text-[11px] text-slate-400 leading-tight">{t.clickHint}</p>
                </div>
                {isDisassembled && !isFinished && (
                  <div className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-[10px] sm:text-[11px] font-semibold text-sky-300">
                    {t.step}: {assembledIds.length + 1}/{parts.length}
                  </div>
                )}
              </div>

              <div className={isTwoColumnParts ? 'grid grid-cols-2 gap-1.5' : 'flex flex-col gap-1.5'}>
                {orderedParts.map((p) => {
                  const isDone = !isDisassembled || assembledIds.includes(p.id);
                  const isWrong = wrongId === p.id;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onPointerEnter={() => setHoveredId(p.id)}
                      onPointerLeave={() => setHoveredId(null)}
                      onClick={() => handleTryAssemble(p.id)}
                      disabled={!isDisassembled || isDone}
                      className={`${
                        isTwoColumnParts
                          ? 'min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs gap-1.5'
                          : 'min-h-[42px] px-2.5 py-2 rounded-lg text-[11px] sm:text-xs gap-1.5'
                      } text-left font-medium border transition flex items-center justify-between touch-manipulation ${
                        isWrong
                          ? 'bg-red-600/35 border-red-500 text-red-100 animate-pulse'
                          : isDone
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 cursor-default'
                            : 'bg-amber-500/15 border-amber-500/50 text-amber-200 hover:bg-amber-500/25 active:scale-[0.98] cursor-pointer'
                      }`}
                    >
                      <span className="truncate">
                        {formatPartName(selectedWeapon.id, p.rawName, p.index, lang)}
                      </span>
                      <span className="text-xs shrink-0">{isWrong ? '❌' : isDone ? '✅' : '➕'}</span>
                    </button>
                  );
                })}
              </div>
            </aside>
          </main>
        </>
      )}

      {!selectedWeapon && !isFullscreen && (
        <footer className="mt-auto border-t border-slate-800/80 bg-slate-900/40 px-4 sm:px-6 py-4">
          <div className="max-w-6xl mx-auto text-[11px] sm:text-xs text-slate-400 space-y-1.5">
            <p className="font-semibold text-slate-200">
              3D models sourced from Sketchfab:
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {WEAPONS.map((w) => (
                <span key={w.id}>
                  <span className="text-slate-300 font-medium">{w.name.ru}:</span>{' '}
                  <span>{w.author}</span> ({w.licenseName}
                  {w.modified ? ' • Modified' : ''})
                </span>
              ))}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
