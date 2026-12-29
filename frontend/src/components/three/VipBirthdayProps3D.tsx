import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { vipAudioEngine } from '../../utils/VipAudioEngine';

// === SHARED LIGHTWEIGHT LUXURY MATERIALS (Zero allocations inside useFrame!) ===
const _marbleMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.22, metalness: 0.1 });
const _goldMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.9, roughness: 0.16 });
const _darkGraniteMat = new THREE.MeshStandardMaterial({ color: '#141B26', metalness: 0.56, roughness: 0.3 });
const _drapeCrimsonMat = new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.72, metalness: 0.08 });
const _creamIvoryMat = new THREE.MeshStandardMaterial({ color: '#FFFBEB', roughness: 0.52, metalness: 0.04 });
const _creamBlushMat = new THREE.MeshStandardMaterial({ color: '#FFE4E6', roughness: 0.5, metalness: 0.04 });
const _ganacheGoldMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.52, roughness: 0.28 });
const _berryMat = new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.36, metalness: 0.05 });
const _candleWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.42 });
const _candleBlueMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.38 });
const _candleGoldMat = new THREE.MeshStandardMaterial({ color: '#FBBF24', roughness: 0.32, metalness: 0.4 });
const _wickMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.9 });
const _flameOuterMat = new THREE.MeshBasicMaterial({ color: '#FF9800', toneMapped: false });
const _flameCoreMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB', toneMapped: false });

const _muRedLedMat = new THREE.MeshStandardMaterial({
  color: '#EF4444',
  emissive: '#DC2626',
  emissiveIntensity: 2.5,
  toneMapped: false
});
const _muGoldLedMat = new THREE.MeshStandardMaterial({
  color: '#FDE047',
  emissive: '#EAB308',
  emissiveIntensity: 2.0,
  toneMapped: false
});
const _muBeamMat = new THREE.MeshBasicMaterial({
  color: '#FF3B30',
  transparent: true,
  opacity: 0.13,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});
const _ballWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35, metalness: 0.08 });
const _ballDarkMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.42, metalness: 0.12 });

interface CandleSpec {
  x: number;
  y: number;
  z: number;
  style: number;
}

// 9 glowing candles arranged gracefully on Tier 2 (6 candles) + Tier 3 (3 crowning candles)
const CANDLE_SPECS: CandleSpec[] = [
  { x: 0.0, y: 1.07, z: 0.0, style: 2 },
  { x: -0.17, y: 1.07, z: 0.11, style: 0 },
  { x: 0.17, y: 1.07, z: 0.11, style: 1 },
  { x: -0.44, y: 0.77, z: 0.18, style: 0 },
  { x: -0.22, y: 0.77, z: 0.42, style: 1 },
  { x: 0.22, y: 0.77, z: 0.42, style: 2 },
  { x: 0.44, y: 0.77, z: 0.18, style: 0 },
  { x: -0.32, y: 0.77, z: -0.34, style: 1 },
  { x: 0.32, y: 0.77, z: -0.34, style: 2 }
];

interface CandleSmokeWisp {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
}

const SMOKE_WISP_CAP = 36;

/**
 * GRAND 3-TIER 3D LUXURY BIRTHDAY CAKE ("HAPPY BIRTHDAY THẦY HIẾU")
 * Supports live flickering candles, sequential candle blow-out (0..9),
 * and rising natural smoke wisps (1 InstancedMesh draw call!).
 */
export const BirthdayCake3D: React.FC<{
  position?: [number, number, number];
  scale?: number;
  extinguishedCount: number; // 0 = all 9 lit, 9 = all extinguished
  paused: boolean;
}> = ({ position = [0, 0, 0], scale = 1, extinguishedCount, paused }) => {
  const flameGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const candleLightRef = useRef<THREE.PointLight>(null);
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeRef = useRef<CandleSmokeWisp[]>([]);
  const prevExtinguishedRef = useRef(extinguishedCount);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Spawn natural wispy smoke plumes whenever additional candles extinguish!
  useEffect(() => {
    const prev = prevExtinguishedRef.current;
    if (extinguishedCount > prev) {
      for (let idx = prev; idx < Math.min(CANDLE_SPECS.length, extinguishedCount); idx++) {
        const c = CANDLE_SPECS[idx];
        for (let w = 0; w < 4; w++) {
          const wisp: CandleSmokeWisp = {
            x: c.x + (Math.random() - 0.5) * 0.04,
            y: c.y + 0.24 + w * 0.03,
            z: c.z + (Math.random() - 0.5) * 0.04,
            vx: (Math.random() - 0.5) * 0.08,
            vy: 0.34 + Math.random() * 0.16,
            vz: (Math.random() - 0.5) * 0.08 + 0.05,
            age: -w * 0.11,
            life: 1.55 + Math.random() * 0.55,
            size: 0.038 + Math.random() * 0.025
          };
          if (smokeRef.current.length >= SMOKE_WISP_CAP) smokeRef.current.shift();
          smokeRef.current.push(wisp);
        }
      }
    } else if (extinguishedCount === 0 && prev > 0) {
      smokeRef.current = [];
    }
    prevExtinguishedRef.current = extinguishedCount;
  }, [extinguishedCount]);

  useFrame(({ clock }, rawDelta) => {
    if (document.hidden) return;
    const t = clock.elapsedTime;
    const dt = paused ? 0 : Math.min(rawDelta, 0.05);

    const litCount = Math.max(0, CANDLE_SPECS.length - extinguishedCount);
    // Natural candle flame flicker
    for (let i = 0; i < CANDLE_SPECS.length; i++) {
      const fg = flameGroupRefs.current[i];
      if (!fg) continue;
      const isLit = i >= extinguishedCount;
      fg.visible = isLit;
      if (isLit) {
        const flick = 1 + Math.sin(t * 16 + i * 2.1) * 0.14 + Math.cos(t * 23 + i) * 0.08;
        fg.scale.set(0.92 + Math.sin(t * 12 + i) * 0.08, flick, 0.92 + Math.cos(t * 14 + i) * 0.08);
        fg.rotation.z = Math.sin(t * 9 + i * 1.7) * 0.1;
      }
    }

    if (candleLightRef.current) {
      const base = (litCount / CANDLE_SPECS.length) * 5.2;
      candleLightRef.current.intensity = litCount > 0 ? base * (0.9 + Math.sin(t * 18) * 0.1) : 0;
    }

    // Animate rising natural candle smoke wisps
    const list = smokeRef.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.life) {
        list.splice(i, 1);
        continue;
      }
      if (p.age > 0) {
        p.x += (p.vx + Math.sin(t * 4.5 + i) * 0.05) * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
    }

    if (smokeMeshRef.current) {
      for (let i = 0; i < SMOKE_WISP_CAP; i++) {
        if (i < list.length && list[i].age > 0) {
          const p = list[i];
          const u = p.age / p.life;
          const sc = p.size * (0.65 + u * 2.4) * Math.max(0, 1 - u);
          dummy.position.set(p.x, p.y, p.z);
          dummy.scale.set(sc, sc * 1.15, sc);
          dummy.updateMatrix();
          smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.position.set(0, -40, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Pearl beading coordinates around Tier 1 & Tier 2
  const tier1Pearls = useMemo(() => {
    const arr: Array<[number, number]> = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      arr.push([Math.cos(a) * 0.78, Math.sin(a) * 0.78]);
    }
    return arr;
  }, []);

  const tier2Berries = useMemo(() => {
    const arr: Array<[number, number]> = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      arr.push([Math.cos(a) * 0.49, Math.sin(a) * 0.49]);
    }
    return arr;
  }, []);

  return (
    <group position={position} scale={scale} name="vip-3-tier-birthday-cake">
      {/* Ornate Brushed Gold Cake Platter */}
      <mesh position={[0, 0.04, 0]} material={_goldMat} castShadow>
        <cylinderGeometry args={[0.92, 0.96, 0.08, 28]} />
      </mesh>
      <mesh position={[0, 0.085, 0]} material={_marbleMat}>
        <cylinderGeometry args={[0.85, 0.87, 0.03, 28]} />
      </mesh>

      {/* TIER 1 (Grand Base Layer) */}
      <mesh position={[0, 0.28, 0]} material={_creamIvoryMat} castShadow>
        <cylinderGeometry args={[0.78, 0.80, 0.36, 28]} />
      </mesh>
      <mesh position={[0, 0.13, 0]} material={_goldMat}>
        <cylinderGeometry args={[0.805, 0.81, 0.055, 28]} />
      </mesh>
      <mesh position={[0, 0.45, 0]} material={_ganacheGoldMat}>
        <cylinderGeometry args={[0.79, 0.785, 0.04, 28]} />
      </mesh>
      {tier1Pearls.map(([px, pz], i) => (
        <mesh key={`p1-${i}`} position={[px, 0.46, pz]} material={i % 2 === 0 ? _creamBlushMat : _goldMat}>
          <sphereGeometry args={[0.042, 8, 8]} />
        </mesh>
      ))}

      {/* TIER 2 (Middle Celebration Layer) */}
      <mesh position={[0, 0.61, 0]} material={_creamBlushMat} castShadow>
        <cylinderGeometry args={[0.56, 0.58, 0.32, 24]} />
      </mesh>
      <mesh position={[0, 0.48, 0]} material={_drapeCrimsonMat}>
        <cylinderGeometry args={[0.585, 0.588, 0.05, 24]} />
      </mesh>
      <mesh position={[0, 0.76, 0]} material={_ganacheGoldMat}>
        <cylinderGeometry args={[0.57, 0.565, 0.036, 24]} />
      </mesh>
      {tier2Berries.map(([bx, bz], i) => (
        <mesh key={`b2-${i}`} position={[bx, 0.79, bz]} material={i % 2 === 0 ? _berryMat : _goldMat}>
          <sphereGeometry args={[0.045, 8, 8]} />
        </mesh>
      ))}

      {/* TIER 3 (Top Crown Layer) */}
      <mesh position={[0, 0.91, 0]} material={_creamIvoryMat} castShadow>
        <cylinderGeometry args={[0.36, 0.38, 0.28, 22]} />
      </mesh>
      <mesh position={[0, 0.80, 0]} material={_goldMat}>
        <cylinderGeometry args={[0.385, 0.388, 0.045, 22]} />
      </mesh>
      <mesh position={[0, 1.05, 0]} material={_ganacheGoldMat}>
        <cylinderGeometry args={[0.37, 0.365, 0.032, 22]} />
      </mesh>

      {/* Glowing Gold Cake Plaque: "HAPPY BIRTHDAY THẦY HIẾU" */}
      <group position={[0, 0.31, 0.82]} rotation={[-0.12, 0, 0]}>
        <mesh material={_darkGraniteMat}>
          <boxGeometry args={[1.18, 0.28, 0.04]} />
        </mesh>
        <mesh position={[0, 0, -0.005]} material={_goldMat}>
          <boxGeometry args={[1.23, 0.32, 0.025]} />
        </mesh>
        <Text
          position={[0, 0.048, 0.026]}
          fontSize={0.072}
          color="#FDE68A"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          HAPPY BIRTHDAY
        </Text>
        <Text
          position={[0, -0.058, 0.026]}
          fontSize={0.095}
          color="#FFFFFF"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          THẦY HIẾU
        </Text>
      </group>

      {/* 9 Animated Birthday Candles + Flickering Flames */}
      {CANDLE_SPECS.map((c, idx) => (
        <group key={`candle-${idx}`} position={[c.x, c.y, c.z]}>
          <mesh
            position={[0, 0.11, 0]}
            material={c.style === 0 ? _candleWhiteMat : c.style === 1 ? _candleBlueMat : _candleGoldMat}
          >
            <cylinderGeometry args={[0.02, 0.022, 0.22, 8]} />
          </mesh>
          <mesh position={[0, 0.23, 0]} material={_wickMat}>
            <cylinderGeometry args={[0.004, 0.004, 0.03, 5]} />
          </mesh>
          <group
            ref={(el) => {
              flameGroupRefs.current[idx] = el;
            }}
            position={[0, 0.275, 0]}
          >
            <mesh material={_flameOuterMat} scale={[0.72, 1.45, 0.72]}>
              <sphereGeometry args={[0.032, 8, 8]} />
            </mesh>
            <mesh position={[0, -0.01, 0]} material={_flameCoreMat} scale={[0.45, 1.0, 0.45]}>
              <sphereGeometry args={[0.024, 6, 6]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Warm Animated Candlelight Point Glow */}
      <pointLight ref={candleLightRef} position={[0, 1.55, 0.2]} color="#FFBB55" distance={7.5} decay={1.6} intensity={4.8} />

      {/* Natural Rising Smoke Wisps after Candles Are Blown Out (1 draw call!) */}
      <instancedMesh ref={smokeMeshRef} args={[undefined, undefined, SMOKE_WISP_CAP]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshStandardMaterial color="#E2E8F0" transparent opacity={0.34} depthWrite={false} roughness={1} />
      </instancedMesh>
    </group>
  );
};

/** Luxury Marble & Satin-Draped Birthday Cake Pedestal Table */
export const VipCakePedestalTable3D: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos} name="vip-birthday-cake-table">
    {/* Draped velvet table skirt */}
    <mesh position={[0, 0.48, 0]} material={_drapeCrimsonMat} castShadow receiveShadow>
      <cylinderGeometry args={[1.05, 1.18, 0.96, 24]} />
    </mesh>
    {/* Gold decorative bands */}
    <mesh position={[0, 0.05, 0]} material={_goldMat}>
      <cylinderGeometry args={[1.2, 1.22, 0.08, 24]} />
    </mesh>
    <mesh position={[0, 0.94, 0]} material={_goldMat}>
      <cylinderGeometry args={[1.12, 1.1, 0.06, 24]} />
    </mesh>
    {/* Polished marble top */}
    <mesh position={[0, 0.98, 0]} material={_marbleMat} receiveShadow>
      <cylinderGeometry args={[1.08, 1.08, 0.04, 24]} />
    </mesh>
  </group>
);

/** Luxury VIP Gift & Champagne Presentation Table */
export const VipGiftTable3D: React.FC<{ pos: [number, number, number]; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation={[0, rotY, 0]} name="vip-birthday-gift-table">
    {/* Table body & tabletop */}
    <mesh position={[0, 0.46, 0]} material={_darkGraniteMat} castShadow receiveShadow>
      <boxGeometry args={[3.4, 0.92, 1.25]} />
    </mesh>
    <mesh position={[0, 0.94, 0]} material={_goldMat}>
      <boxGeometry args={[3.52, 0.06, 1.34]} />
    </mesh>
    <mesh position={[0, 0.98, 0]} material={_marbleMat}>
      <boxGeometry args={[3.42, 0.04, 1.24]} />
    </mesh>
    <mesh position={[0, 0.5, 0.64]} material={_goldMat}>
      <boxGeometry args={[2.8, 0.05, 0.04]} />
    </mesh>

    {/* Wrapped Luxury Gift Boxes */}
    {[
      { p: [-1.15, 1.24, -0.08] as [number, number, number], s: [0.58, 0.48, 0.54] as [number, number, number], box: '#0F2A4A', ribbon: '#D4AF37' },
      { p: [-0.52, 1.18, 0.14] as [number, number, number], s: [0.44, 0.36, 0.42] as [number, number, number], box: '#991B1B', ribbon: '#FDE68A' },
      { p: [-0.92, 1.62, -0.05] as [number, number, number], s: [0.36, 0.30, 0.36] as [number, number, number], box: '#1E293B', ribbon: '#00D4FF' },
      { p: [1.08, 1.28, -0.06] as [number, number, number], s: [0.62, 0.56, 0.52] as [number, number, number], box: '#D4AF37', ribbon: '#7F1D1D' },
      { p: [0.46, 1.17, 0.12] as [number, number, number], s: [0.42, 0.34, 0.42] as [number, number, number], box: '#0284C7', ribbon: '#F8FAFC' }
    ].map((g, idx) => (
      <group key={`gift-${idx}`} position={g.p}>
        <mesh castShadow>
          <boxGeometry args={g.s} />
          <meshStandardMaterial color={g.box} roughness={0.34} metalness={0.22} />
        </mesh>
        <mesh>
          <boxGeometry args={[g.s[0] + 0.02, g.s[1] + 0.02, 0.07]} />
          <meshStandardMaterial color={g.ribbon} metalness={0.7} roughness={0.22} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.07, g.s[1] + 0.02, g.s[2] + 0.02]} />
          <meshStandardMaterial color={g.ribbon} metalness={0.7} roughness={0.22} />
        </mesh>
        <mesh position={[0, g.s[1] / 2 + 0.05, 0]} rotation={[0, Math.PI / 4, 0]}>
          <torusGeometry args={[0.08, 0.022, 6, 12]} />
          <meshStandardMaterial color={g.ribbon} metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    ))}

    {/* Center Velvet Key Display Cushion */}
    <group position={[0, 1.06, -0.1]}>
      <mesh material={_drapeCrimsonMat}>
        <boxGeometry args={[0.42, 0.1, 0.32]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={_goldMat}>
        <boxGeometry args={[0.14, 0.03, 0.08]} />
      </mesh>
    </group>

    <Text position={[0, 0.68, 0.65]} fontSize={0.16} color="#FDE68A" anchorX="center" fontWeight="bold">
      QUÀ TẶNG SINH NHẬT VIP
    </Text>
  </group>
);

/** Classic Procedural 3D Geometric Football (100% copyright-free original procedural mesh!) */
const SpinningSoccerBall3D: React.FC<{ pos: [number, number, number]; phase: number; scale?: number }> = ({
  pos,
  phase,
  scale = 1
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || document.hidden) return;
    const t = clock.elapsedTime + phase;
    ref.current.rotation.y = t * 1.9;
    ref.current.rotation.x = Math.sin(t * 1.3) * 0.45;
    ref.current.position.y = pos[1] + Math.sin(t * 2.6) * 0.24;
  });

  const patchDirs: Array<[number, number, number]> = [
    [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1],
    [0.65, 0.65, 0.4], [-0.65, 0.65, 0.4], [0.65, -0.65, -0.4], [-0.65, -0.65, -0.4]
  ];

  return (
    <group ref={ref} position={pos} scale={scale}>
      <mesh material={_ballWhiteMat} castShadow>
        <icosahedronGeometry args={[0.42, 1]} />
      </mesh>
      {patchDirs.map(([dx, dy, dz], i) => {
        const v = new THREE.Vector3(dx, dy, dz).normalize().multiplyScalar(0.39);
        return (
          <mesh key={i} position={[v.x, v.y, v.z]} material={_ballDarkMat}>
            <dodecahedronGeometry args={[0.13, 0]} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * MANCHESTER UNITED FAN TRIBUTE STADIUM EFFECTS LAYER
 * Active during `mu_tribute`: Crimson Red & Gold floodlight sweeps, 4 spinning 3D soccer balls,
 * and glowing red stadium banner beams (ZERO copyrighted logos or trademarked images!).
 */
export const MuStadiumEffects3D: React.FC<{ active: boolean }> = ({ active }) => {
  const beamsRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!active || document.hidden) return;
    const t = clock.elapsedTime;
    if (beamsRef.current) {
      beamsRef.current.rotation.y = Math.sin(t * 1.9) * 0.24;
    }
    if (ringRef.current) {
      const s = 1 + Math.sin(t * 5.2) * 0.04;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  if (!active) return null;

  return (
    <group name="vip-mu-stadium-effects">
      {/* Crimson Stadium Atmosphere Point Glow */}
      <pointLight position={[0, 7.2, 2.0]} color="#FF2A2A" intensity={34} distance={34} decay={1.4} />

      {/* Sweeping Red Stadium Floodlight Cones from Top Truss */}
      <group ref={beamsRef} position={[0, 7.2, -5.2]}>
        {[-7.2, -2.4, 2.4, 7.2].map((bx, i) => (
          <mesh
            key={`mubeam-${i}`}
            position={[bx, -3.4, 3.6]}
            rotation={[-0.58, 0, bx * -0.04]}
            material={_muBeamMat}
          >
            <coneGeometry args={[2.5, 8.2, 14, 1, true]} />
          </mesh>
        ))}
      </group>

      {/* Glowing Crimson-Gold Stage Perimeter Stadium Halo */}
      <mesh ref={ringRef} position={[1.2, 0.275, 2.2]} rotation={[-Math.PI / 2, 0, 0]} material={_muRedLedMat}>
        <ringGeometry args={[3.8, 4.05, 48]} />
      </mesh>
      <mesh position={[1.2, 0.278, 2.2]} rotation={[-Math.PI / 2, 0, 0]} material={_muGoldLedMat}>
        <ringGeometry args={[3.5, 3.62, 48]} />
      </mesh>

      {/* Side Red-Gold Stadium Truss Banners (100% original text & geometric stripes) */}
      {[-10.2, 10.2].map((sx, idx) => (
        <group key={`muban-${idx}`} position={[sx, 4.2, -5.0]}>
          <mesh material={_muRedLedMat}>
            <boxGeometry args={[1.1, 4.6, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.08]} material={_muGoldLedMat}>
            <boxGeometry args={[0.14, 4.4, 0.04]} />
          </mesh>
          <Text
            position={[0, 1.3, 0.12]}
            fontSize={0.22}
            color="#FFFFFF"
            anchorX="center"
            fontWeight="bold"
          >
            ONCE A RED
          </Text>
          <Text
            position={[0, -1.3, 0.12]}
            fontSize={0.2}
            color="#FEF08A"
            anchorX="center"
            fontWeight="bold"
          >
            ALWAYS A RED
          </Text>
        </group>
      ))}

      {/* 4 Spinning Floating 3D Geometric Soccer Balls celebrating on stage flanks! */}
      <SpinningSoccerBall3D pos={[-9.2, 2.8, 1.8]} phase={0.2} scale={1.15} />
      <SpinningSoccerBall3D pos={[9.2, 2.8, 1.8]} phase={1.8} scale={1.15} />
      <SpinningSoccerBall3D pos={[-7.8, 3.5, -3.2]} phase={3.1} scale={0.95} />
      <SpinningSoccerBall3D pos={[7.8, 3.5, -3.2]} phase={4.4} scale={0.95} />
    </group>
  );
};

/** Event Photographer Tripod + Synchronized DSLR Camera Flash during Souvenir Group Photo Finale! */
export const GroupPhotoCamera3D: React.FC<{ active: boolean; paused: boolean }> = ({ active, paused }) => {
  const flashLightRef = useRef<THREE.PointLight>(null);
  const flashBulbRef = useRef<THREE.Mesh>(null);
  const timerRef = useRef(0);
  const flashCountRef = useRef(0);
  const flashPowerRef = useRef(0);

  useEffect(() => {
    if (active) {
      timerRef.current = 0;
      flashCountRef.current = 0;
      flashPowerRef.current = 0;
    }
  }, [active]);

  useFrame((_, rawDelta) => {
    if (!active || document.hidden) return;
    const dt = paused ? 0 : Math.min(rawDelta, 0.05);
    timerRef.current += dt;

    // Trigger 3 crisp souvenir group photo flashes at 1.4s, 3.2s, and 5.0s!
    const nextFlashAt = 1.4 + flashCountRef.current * 1.8;
    if (flashCountRef.current < 3 && timerRef.current >= nextFlashAt) {
      flashCountRef.current += 1;
      flashPowerRef.current = 42;
      vipAudioEngine.playCameraShutterFlashSfx();
    }

    flashPowerRef.current = Math.max(0, flashPowerRef.current - dt * 130);
    if (flashLightRef.current) {
      flashLightRef.current.intensity = flashPowerRef.current;
    }
    if (flashBulbRef.current) {
      const s = flashPowerRef.current > 2 ? 1.8 + flashPowerRef.current * 0.04 : 0.4;
      flashBulbRef.current.scale.set(s, s, s);
    }
  });

  if (!active) return null;

  return (
    <group position={[0.4, 0.24, 6.2]} name="vip-group-photo-camera-tripod">
      {/* Tripod legs */}
      {[-0.28, 0.28, 0].map((lx, i) => (
        <mesh
          key={i}
          position={[lx * 0.6, 0.65, i === 2 ? 0.24 : -0.18]}
          rotation={[i === 2 ? -0.22 : 0.16, 0, lx * -0.7]}
          material={_darkGraniteMat}
        >
          <cylinderGeometry args={[0.022, 0.018, 1.38, 6]} />
        </mesh>
      ))}
      {/* Professional DSLR Camera Body facing North (-Z) toward VIP & Staff */}
      <mesh position={[0, 1.36, 0]} material={_darkGraniteMat} castShadow>
        <boxGeometry args={[0.32, 0.22, 0.24]} />
      </mesh>
      <mesh position={[0, 1.36, -0.18]} rotation={[Math.PI / 2, 0, 0]} material={_goldMat}>
        <cylinderGeometry args={[0.08, 0.09, 0.16, 12]} />
      </mesh>
      {/* Top Flash Unit */}
      <mesh ref={flashBulbRef} position={[0, 1.54, -0.05]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
      <pointLight ref={flashLightRef} position={[0, 1.65, -0.4]} color="#FFFFFF" distance={26} decay={1.5} intensity={0} />
    </group>
  );
};
