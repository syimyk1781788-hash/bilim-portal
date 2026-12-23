"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Group, Mesh } from "three";

type StageProps = {
  scoreA: number;
  scoreB: number;
  finishScore?: number;
  colorA?: string;
  colorB?: string;
  isMobileMode?: boolean;
};

function createEarthTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const ocean = ctx.createLinearGradient(0, 0, 0, canvas.height);
    ocean.addColorStop(0, "#1d4ed8");
    ocean.addColorStop(0.5, "#0284c7");
    ocean.addColorStop(1, "#0f172a");
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawLand = (points: Array<[number, number]>, color: string) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => {
        const px = x * canvas.width;
        const py = y * canvas.height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    drawLand(
      [
        [0.08, 0.22], [0.24, 0.18], [0.31, 0.28], [0.27, 0.42],
        [0.21, 0.52], [0.16, 0.46], [0.11, 0.34],
      ],
      "#22c55e"
    );
    drawLand(
      [
        [0.31, 0.10], [0.42, 0.09], [0.39, 0.21], [0.33, 0.19],
      ],
      "#e2e8f0"
    );
    drawLand(
      [
        [0.25, 0.55], [0.34, 0.58], [0.37, 0.70], [0.31, 0.88],
        [0.27, 0.84], [0.25, 0.67],
      ],
      "#16a34a"
    );
    drawLand(
      [
        [0.47, 0.22], [0.58, 0.20], [0.61, 0.31], [0.53, 0.36],
        [0.46, 0.33],
      ],
      "#4ade80"
    );
    drawLand(
      [
        [0.46, 0.40], [0.59, 0.39], [0.65, 0.52], [0.60, 0.74],
        [0.54, 0.78], [0.49, 0.59],
      ],
      "#65a30d"
    );
    drawLand(
      [
        [0.58, 0.18], [0.84, 0.17], [0.91, 0.30], [0.85, 0.46],
        [0.76, 0.52], [0.67, 0.44], [0.60, 0.34],
      ],
      "#15803d"
    );
    drawLand(
      [
        [0.77, 0.65], [0.88, 0.65], [0.90, 0.78], [0.79, 0.80],
      ],
      "#84cc16"
    );
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, canvas.height * 0.91, canvas.width, canvas.height * 0.09);

    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    for (let i = 0; i < 18; i++) {
      const x = (i * 137) % canvas.width;
      const y = 45 + ((i * 71) % (canvas.height - 90));
      ctx.beginPath();
      ctx.ellipse(x, y, 48 + (i % 4) * 18, 9 + (i % 3) * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(186, 230, 253, 0.25)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= canvas.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = 1000;
  texture.wrapT = 1001;
  texture.needsUpdate = true;
  return texture;
}

function StarField() {
  const pointsRef = useRef<Group>(null);

  const stars = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < 48; i++) {
      const x = (((i * 73) % 100) / 100) * 14 - 7;
      const y = (((i * 41) % 100) / 100) * 5.6 - 2.8;
      const z = -2.4 - ((i * 19) % 10) * 0.25;
      const s = 0.03 + ((i * 13) % 5) * 0.01;
      items.push({ x, y, z, s });
    }
    return items;
  }, []);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    if (pointsRef.current) {
      pointsRef.current.position.x -= step * 0.4;
      if (pointsRef.current.position.x < -1.4) {
        pointsRef.current.position.x = 0;
      }
    }
  });

  return (
    <group ref={pointsRef}>
      {stars.map((st, idx) => (
        <mesh key={idx} position={[st.x, st.y, st.z]}>
          <sphereGeometry args={[st.s, 6, 6]} />
          <meshBasicMaterial color="#cbd5e1" />
        </mesh>
      ))}
    </group>
  );
}

function GlobeMesh() {
  const globeRef = useRef<Mesh>(null);
  const ringRef = useRef<Mesh>(null);

  const earthTexture = useMemo(() => {
    if (typeof document === "undefined") return null;
    return createEarthTexture();
  }, []);

  useEffect(() => {
    return () => {
      earthTexture?.dispose();
    };
  }, [earthTexture]);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    if (globeRef.current) globeRef.current.rotation.y += step * 0.35;
    if (ringRef.current) ringRef.current.rotation.z -= step * 0.2;
  });

  return (
    <group position={[3.85, 0, -0.8]} scale={1.15}>
      <mesh ref={globeRef}>
        <sphereGeometry args={[1.25, 36, 36]} />
        <meshStandardMaterial
          map={earthTexture ?? undefined}
          color={earthTexture ? "#ffffff" : "#2563eb"}
          roughness={0.65}
          metalness={0.08}
        />
      </mesh>
      <mesh scale={1.045}>
        <sphereGeometry args={[1.25, 24, 24]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ringRef} rotation={[Math.PI / 3.2, 0.2, 0]}>
        <torusGeometry args={[1.74, 0.035, 12, 48]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#d97706"
          emissiveIntensity={0.45}
        />
      </mesh>
    </group>
  );
}

const UFO_LIGHTS: Array<[number, number, number]> = [
  [0.54, -0.02, 0],
  [0.27, -0.02, 0.47],
  [-0.27, -0.02, 0.47],
  [-0.54, -0.02, 0],
  [-0.27, -0.02, -0.47],
  [0.27, -0.02, -0.47],
];

function RocketMesh({
  progress,
  yPos,
  color,
  isUfo = false,
}: {
  progress: number;
  yPos: number;
  color: string;
  isUfo?: boolean;
}) {
  const groupRef = useRef<Group>(null);
  const flameOuterRef = useRef<Mesh>(null);
  const flameCoreRef = useRef<Mesh>(null);
  const ufoSpinRef = useRef<Group>(null);

  const clamped = Math.min(1, Math.max(0, progress));
  const targetX = -3.45 + clamped * 5.45;

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (groupRef.current) {
      groupRef.current.position.x +=
        (targetX - groupRef.current.position.x) * Math.min(1, step * 7.5);
      groupRef.current.position.y = yPos + Math.sin(t * 3.2 + yPos * 4) * 0.05;
      groupRef.current.rotation.z = -Math.PI / 2;
    }

    if (ufoSpinRef.current) {
      ufoSpinRef.current.rotation.y += step * 2.2;
    }

    const pulse = 0.85 + Math.sin(t * 20) * 0.25;
    const size = pulse * (0.78 + clamped * 0.62);
    if (flameOuterRef.current) {
      flameOuterRef.current.scale.set(1, size, 1);
    }
    if (flameCoreRef.current) {
      flameCoreRef.current.scale.set(0.85, size * 0.72, 0.85);
    }
  });

  if (isUfo) {
    return (
      <group
        ref={groupRef}
        position={[-3.45, yPos, 0]}
        rotation={[0, 0, -Math.PI / 2]}
        scale={1.32}
      >
        <group ref={ufoSpinRef}>
          {/* Айнек купол */}
          <mesh position={[0, 0.18, 0]}>
            <sphereGeometry args={[0.29, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
            <meshStandardMaterial
              color="#bae6fd"
              emissive="#0284c7"
              emissiveIntensity={0.25}
              roughness={0.12}
              metalness={0.2}
            />
          </mesh>
          {/* Негизги тарелка */}
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.62, 0.36, 0.19, 24]} />
            <meshStandardMaterial color={color} metalness={0.45} roughness={0.28} />
          </mesh>
          {/* Алтын белдем */}
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.56, 0.035, 10, 28]} />
            <meshStandardMaterial color="#fde047" metalness={0.6} roughness={0.25} />
          </mesh>
          {/* Айланадагы чырактар */}
          {UFO_LIGHTS.map(([x, y, z], idx) => (
            <mesh key={idx} position={[x, y, z]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshBasicMaterial color={idx % 2 === 0 ? "#fef08a" : "#67e8f9"} />
            </mesh>
          ))}
        </group>

        {/* Астыңкы жарык нуру */}
        <mesh position={[0, -0.25, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.26, 0.42, 16, 1, true]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.35}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={flameOuterRef} position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.14, 0.24, 12]} />
          <meshBasicMaterial color="#7dd3fc" />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={groupRef} position={[-3.45, yPos, 0]} scale={1.32}>
      {/* Ак тилке (ортоңку бөлүк) */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.19, 0.21, 0.56, 18]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.12} />
      </mesh>
      {/* Түстүү фюзеляж */}
      <mesh position={[0, -0.28, 0]}>
        <cylinderGeometry args={[0.21, 0.24, 0.36, 18]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.25} />
      </mesh>
      {/* Тумшук */}
      <mesh position={[0, 0.62, 0]}>
        <coneGeometry args={[0.19, 0.52, 18]} />
        <meshStandardMaterial
          color="#ef4444"
          roughness={0.28}
          metalness={0.2}
        />
      </mesh>
      {/* Иллюминатор */}
      <mesh position={[0, 0.16, 0.195]}>
        <cylinderGeometry args={[0.095, 0.095, 0.05, 16]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.5}
          roughness={0.1}
        />
      </mesh>
      {/* Канаттар (3 тарап) */}
      <mesh position={[0.27, -0.34, 0]} rotation={[0, 0, -0.52]}>
        <boxGeometry args={[0.28, 0.065, 0.14]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.35} />
      </mesh>
      <mesh position={[-0.27, -0.34, 0]} rotation={[0, 0, 0.52]}>
        <boxGeometry args={[0.28, 0.065, 0.14]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.34, 0.24]} rotation={[0.45, 0, 0]}>
        <boxGeometry args={[0.12, 0.065, 0.22]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.35} />
      </mesh>
      {/* Сопло */}
      <mesh position={[0, -0.52, 0]}>
        <cylinderGeometry args={[0.14, 0.19, 0.16, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Жалын (сырткы + ички) */}
      <mesh ref={flameOuterRef} position={[0, -0.82, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.18, 0.56, 14]} />
        <meshBasicMaterial color="#fb923c" />
      </mesh>
      <mesh ref={flameCoreRef} position={[0, -0.74, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.11, 0.36, 12]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
    </group>
  );
}

export default function RocketDuel3DStage({
  scoreA,
  scoreB,
  finishScore = 100,
  colorA = "#38bdf8",
  colorB = "#fb7185",
  isMobileMode = false,
}: StageProps) {
  const [contextLost, setContextLost] = useState(false);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasElRef.current;
    if (!canvas) return;

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };

    canvas.addEventListener("webglcontextlost", onLost, false);
    canvas.addEventListener("webglcontextrestored", onRestored, false);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost, false);
      canvas.removeEventListener("webglcontextrestored", onRestored, false);
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-52 sm:h-64 md:h-72 rounded-2xl border border-blue-900/60 bg-[#080e24] flex items-center justify-center text-xs font-bold text-amber-300">
        WebGL калыбына келтирилүүдө...
      </div>
    );
  }

  return (
    <div className="w-full h-52 sm:h-64 md:h-72 rounded-2xl overflow-hidden border border-blue-800/70 bg-[#080e24]">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.1], fov: 40 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          canvasElRef.current = gl.domElement;
        }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[4, 5, 6]} intensity={1.7} />
        <StarField />
        <GlobeMesh />
        <RocketMesh
          progress={scoreA / finishScore}
          yPos={isMobileMode ? 0 : 0.72}
          color={colorA}
        />
        {!isMobileMode && (
          <RocketMesh
            progress={scoreB / finishScore}
            yPos={-0.72}
            color={colorB}
            isUfo
          />
        )}
      </Canvas>
    </div>
  );
}
