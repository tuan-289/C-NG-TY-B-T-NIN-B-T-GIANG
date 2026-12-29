import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

export type VipComedyPhase = 'none' | 'cruise' | 'warning' | 'explosion' | 'reveal' | 'outro';

interface CartoonComedyIncident3DProps {
  phase: VipComedyPhase;
  incidentElapsed: number; // Seconds since explosion/warning began (0 at warning start; explosion fires at 1.4s)
  position: [number, number, number];
  rotationY: number;
  paused: boolean;
}

const SPARK_COUNT = 96;
const SMOKE_COUNT = 56;

const COMIC_SPARK_COLORS = ['#FACC15', '#FB923C', '#00E5FF', '#F43F5E', '#FFFFFF', '#A855F7'];

const _charredMat = new THREE.MeshStandardMaterial({ color: '#1E232B', roughness: 0.92, metalness: 0.18 });
const _sootAccentMat = new THREE.MeshStandardMaterial({ color: '#333B48', roughness: 0.88, metalness: 0.25 });
const _tireMat = new THREE.MeshStandardMaterial({ color: '#0B0F17', roughness: 0.88 });
const _rimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.85, roughness: 0.22 });
const _comicStarMat = new THREE.MeshBasicMaterial({ color: '#FDE047', toneMapped: false });

interface SparkSeed {
  vx: number;
  vy: number;
  vz: number;
  life: number;
  size: number;
  color: THREE.Color;
}

interface SmokeSeed {
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  delay: number;
  life: number;
  size: number;
  isContinuous: boolean;
}

/**
 * 100% Cartoon / Slapstick 3D Comedy Gag Component (ZERO gore, ZERO blood, ZERO horror!)
 * Renders:
 * - Playful warning steam + hazard pulse
 * - Bright stylized cartoon flash, shockwave ring, faceted orange fireball, colorful comic sparks & giant cartoon smoke puffs
 * - Hilariously charred/crooked wrecked car with popping open hood, orbiting cartoon stars & detached rolling wheel
 * - Cartoon surprised hop -> board-stiff comic tip-over -> cute "POOF!" puff disappearance for Lê Trung Hiếu!
 */
export const CartoonComedyIncident3D: React.FC<CartoonComedyIncident3DProps> = ({
  phase,
  incidentElapsed,
  position,
  rotationY,
  paused
}) => {
  const sparkMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);
  const flashSphereRef = useRef<THREE.Mesh>(null);
  const fireballRef = useRef<THREE.Group>(null);
  const shockRingRef = useRef<THREE.Mesh>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);
  const starsOrbitRef = useRef<THREE.Group>(null);
  const rollingWheelRef = useRef<THREE.Group>(null);
  const comicVipRef = useRef<THREE.Group>(null);
  const poofGroupRef = useRef<THREE.Group>(null);
  const warnBeaconRef = useRef<THREE.Mesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  // Deterministic pseudo-random particle seeds so replays are consistently crisp & zero-alloc!
  const sparkSeeds = useMemo<SparkSeed[]>(() => {
    const arr: SparkSeed[] = [];
    for (let i = 0; i < SPARK_COUNT; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / SPARK_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const spd = 6.5 + ((i * 37) % 100) / 100 * 7.8;
      arr.push({
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.abs(Math.cos(phi)) * spd + 3.2,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        life: 1.05 + ((i * 53) % 100) / 100 * 0.9,
        size: 0.16 + ((i * 29) % 100) / 100 * 0.18,
        color: new THREE.Color(COMIC_SPARK_COLORS[i % COMIC_SPARK_COLORS.length])
      });
    }
    return arr;
  }, []);

  const smokeSeeds = useMemo<SmokeSeed[]>(() => {
    const arr: SmokeSeed[] = [];
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const isContinuous = i >= 36; // Last 20 puffs loop gently as cartoon hood smoke!
      const ang = (i / SMOKE_COUNT) * Math.PI * 2 * 3.1;
      const r = isContinuous ? 0.45 : 0.6 + ((i * 19) % 10) * 0.22;
      arr.push({
        ox: Math.cos(ang) * r,
        oy: isContinuous ? 0.95 : 0.7 + ((i * 13) % 10) * 0.15,
        oz: (isContinuous ? 1.35 : 0) + Math.sin(ang) * r,
        vx: Math.cos(ang) * (isContinuous ? 0.25 : 1.8),
        vy: isContinuous ? 1.65 + (i % 5) * 0.22 : 2.8 + (i % 7) * 0.65,
        vz: Math.sin(ang) * (isContinuous ? 0.25 : 1.8),
        delay: isContinuous ? (i - 36) * 0.14 : (i % 8) * 0.04,
        life: isContinuous ? 2.4 : 2.6 + (i % 5) * 0.45,
        size: isContinuous ? 0.36 + (i % 3) * 0.14 : 0.75 + (i % 5) * 0.34,
        isContinuous
      });
    }
    return arr;
  }, []);

  // Explosion begins right at incidentElapsed = 1.4s (after 1.4s warning phase)
  const expT = Math.max(0, incidentElapsed - 1.4);
  const exploded = phase === 'explosion' || phase === 'reveal' || phase === 'outro';

  useEffect(() => {
    if (phase === 'none' || phase === 'cruise') {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      if (sparkMeshRef.current) {
        for (let i = 0; i < SPARK_COUNT; i++) sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
        sparkMeshRef.current.instanceMatrix.needsUpdate = true;
      }
      if (smokeMeshRef.current) {
        for (let i = 0; i < SMOKE_COUNT; i++) smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
        smokeMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  }, [phase, dummy]);

  useFrame(({ clock }) => {
    if (document.hidden || paused || phase === 'none' || phase === 'cruise') return;
    const tClock = clock.elapsedTime;

    // 1. Warning phase pulsing hazard beacon
    if (warnBeaconRef.current) {
      warnBeaconRef.current.visible = phase === 'warning';
      const pulse = 0.85 + Math.abs(Math.sin(tClock * 16)) * 0.65;
      warnBeaconRef.current.scale.set(pulse, pulse, pulse);
    }

    // 2. Stylized Flash, Shockwave Ring & Cartoon Fireball (expT 0..1.35s)
    if (flashSphereRef.current) {
      if (exploded && expT < 0.55) {
        const u = expT / 0.55;
        const s = 0.8 + Math.sin(u * Math.PI) * 5.2;
        flashSphereRef.current.visible = true;
        flashSphereRef.current.scale.set(s, s, s);
        (flashSphereRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - u);
      } else {
        flashSphereRef.current.visible = false;
      }
    }

    if (shockRingRef.current) {
      if (exploded && expT < 0.95) {
        const u = expT / 0.95;
        const s = 1 + u * 11.5;
        shockRingRef.current.visible = true;
        shockRingRef.current.scale.set(s, s, 1);
        (shockRingRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - u) * 0.88);
      } else {
        shockRingRef.current.visible = false;
      }
    }

    if (fireballRef.current) {
      if (exploded && expT < 1.25) {
        const u = expT / 1.25;
        const s = 0.6 + Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.82) * 3.4;
        fireballRef.current.visible = true;
        fireballRef.current.scale.set(s, s * 1.15, s);
        fireballRef.current.position.y = 1.2 + u * 2.4;
        fireballRef.current.rotation.y = expT * 2.6;
      } else {
        fireballRef.current.visible = false;
      }
    }

    if (flashLightRef.current) {
      flashLightRef.current.intensity = exploded && expT < 0.85 ? Math.max(0, (1 - expT / 0.85) * 38) : 0;
    }

    // 3. Comic Orbiting Dizzy Stars above wrecked roof
    if (starsOrbitRef.current) {
      starsOrbitRef.current.visible = exploded;
      starsOrbitRef.current.rotation.y = tClock * 3.4;
    }

    // 4. Detached Comic Wheel rolling & wobbling out in front of the wrecked EV!
    if (rollingWheelRef.current) {
      rollingWheelRef.current.visible = exploded;
      const rollU = Math.min(1, expT / 2.6);
      const easeOut = 1 - Math.pow(1 - rollU, 2.2);
      rollingWheelRef.current.position.set(1.4 + easeOut * 1.8, 0.34, 2.2 + easeOut * 7.2);
      if (rollU < 0.82) {
        rollingWheelRef.current.rotation.set(easeOut * 14.5, 0.22, Math.sin(easeOut * 18) * 0.25);
      } else {
        // Flops playfully flat onto the road!
        const flop = (rollU - 0.82) / 0.18;
        rollingWheelRef.current.position.y = THREE.MathUtils.lerp(0.34, 0.14, flop);
        rollingWheelRef.current.rotation.z = THREE.MathUtils.lerp(0.25, Math.PI / 2, flop);
      }
    }

    // 5. Hilarious Looney-Tunes Cartoon Reaction for Lê Trung Hiếu (Hop -> Stiff Tip-Over -> "POOF!" Vanish!)
    if (comicVipRef.current && poofGroupRef.current) {
      if (exploded && expT >= 0.08 && expT < 2.55) {
        const lt = expT - 0.08; // 0..2.47s
        if (lt < 1.15) {
          // Exaggerated cartoon shock hop beside the car!
          const hop = Math.abs(Math.sin(lt * 9.5)) * 0.55;
          comicVipRef.current.visible = true;
          comicVipRef.current.position.set(-2.65, hop, -0.6);
          comicVipRef.current.rotation.set(0, Math.PI * 0.45, Math.sin(lt * 16) * 0.12);
          comicVipRef.current.scale.set(1, 1, 1);
          poofGroupRef.current.visible = false;
        } else if (lt < 1.85) {
          // Stiff-as-a-board cartoon tip-over backward with playful bounce!
          const fu = (lt - 1.15) / 0.70;
          const angle = -Math.min(1, fu * 1.15) * (Math.PI / 2);
          const bounce = fu > 0.78 ? Math.sin(((fu - 0.78) / 0.22) * Math.PI) * 0.18 : 0;
          comicVipRef.current.visible = true;
          comicVipRef.current.position.set(-2.65, 0.16 + bounce, -0.6);
          comicVipRef.current.rotation.set(angle, Math.PI * 0.45, 0);
          comicVipRef.current.scale.set(1, 1, 1);
          poofGroupRef.current.visible = false;
        } else {
          // Cute cartoon "POOF!" cloud vanishing cleanly!
          const pu = Math.min(1, (lt - 1.85) / 0.62);
          comicVipRef.current.visible = pu < 0.35;
          const sc = Math.max(0.001, 1 - pu * 2.8);
          comicVipRef.current.scale.set(sc, sc, sc);
          poofGroupRef.current.visible = true;
          const pScale = 0.4 + Math.sin(pu * Math.PI) * 1.65;
          poofGroupRef.current.scale.set(pScale, pScale, pScale);
          poofGroupRef.current.rotation.y = pu * 2.2;
        }
      } else {
        comicVipRef.current.visible = false;
        poofGroupRef.current.visible = false;
      }
    }

    // 6. GPU-Instanced Cartoon Sparks & Colorful Stars
    if (sparkMeshRef.current) {
      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = sparkSeeds[i];
        if (exploded && expT > 0 && expT < sp.life) {
          const u = expT / sp.life;
          const drag = 1 - u * 0.45;
          const x = sp.vx * expT * drag;
          const y = Math.max(0.08, 1.1 + sp.vy * expT - 6.8 * expT * expT);
          const z = sp.vz * expT * drag;
          const sc = sp.size * Math.max(0.01, 1 - u * u);
          dummy.position.set(x, y, z);
          dummy.rotation.set(expT * 5, expT * 4, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
          tmpColor.copy(sp.color).multiplyScalar(1.3 - u * 0.5);
          sparkMeshRef.current.setColorAt(i, tmpColor);
        } else {
          dummy.position.set(0, -80, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      sparkMeshRef.current.instanceMatrix.needsUpdate = true;
      if (sparkMeshRef.current.instanceColor) sparkMeshRef.current.instanceColor.needsUpdate = true;
    }

    // 7. GPU-Instanced Billowing Cartoon Smoke Cloud + Ongoing Comedic Hood Steam!
    if (smokeMeshRef.current) {
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const sm = smokeSeeds[i];
        let age = -1;
        if (phase === 'warning' && sm.isContinuous) {
          // Small teasing puffs from hood during warning phase
          age = ((incidentElapsed + sm.delay) % 1.4) * 0.85;
        } else if (exploded) {
          if (sm.isContinuous) {
            age = (expT + sm.delay) % sm.life;
          } else if (expT >= sm.delay && expT - sm.delay < sm.life) {
            age = expT - sm.delay;
          }
        }

        if (age >= 0 && age < sm.life) {
          const u = age / sm.life;
          const x = sm.ox + sm.vx * age * (1 - u * 0.3);
          const y = sm.oy + sm.vy * age;
          const z = sm.oz + sm.vz * age * (1 - u * 0.3);
          const grow = sm.isContinuous && phase === 'warning' ? 0.52 : 1.0;
          const sc = sm.size * grow * (0.45 + u * 1.85) * Math.max(0.01, Math.sin(u * Math.PI));
          dummy.position.set(x, y, z);
          dummy.rotation.set(age * 0.6, age * 0.8, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.position.set(0, -80, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  if (phase === 'none' || phase === 'cruise') return null;

  return (
    <group position={position} rotation={[0, rotationY, 0]} name="cartoon-comedy-incident-3d">
      <pointLight ref={flashLightRef} position={[0, 2.5, 0]} distance={48} decay={1.5} intensity={0} color="#FDBA74" />

      {/* Warning Phase Hazard Halo & Comic Alert Pill */}
      <mesh ref={warnBeaconRef} position={[0, 2.25, 0]} visible={false}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshBasicMaterial color="#FACC15" toneMapped={false} />
      </mesh>
      {phase === 'warning' && (
        <Html position={[0, 2.95, 0]} center distanceFactor={24}>
          <div className="animate-bounce whitespace-nowrap rounded-full border-2 border-amber-400 bg-[#07111F]/95 px-3 py-1 text-xs font-black text-amber-300 shadow-xl">
            ⚠️ BÍP BÍP! Ơ KHOAN... NÚT GÌ VỪA BẬT THẾ NÀY?!
          </div>
        </Html>
      )}

      {/* Bright Cartoon Flash Sphere */}
      <mesh ref={flashSphereRef} position={[0, 1.35, 0]} visible={false}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshBasicMaterial color="#FFFBEB" transparent opacity={0.95} toneMapped={false} depthWrite={false} />
      </mesh>

      {/* Expanding Ground Shockwave Ring */}
      <mesh ref={shockRingRef} position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.78, 1.0, 32]} />
        <meshBasicMaterial color="#FDE047" transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
      </mesh>

      {/* Stylized Multi-Lobe Cartoon Fireball */}
      <group ref={fireballRef} position={[0, 1.2, 0]} visible={false}>
        <mesh>
          <dodecahedronGeometry args={[0.95, 0]} />
          <meshBasicMaterial color="#FB923C" toneMapped={false} />
        </mesh>
        <mesh position={[0.55, 0.35, 0.3]}>
          <dodecahedronGeometry args={[0.68, 0]} />
          <meshBasicMaterial color="#FACC15" toneMapped={false} />
        </mesh>
        <mesh position={[-0.52, 0.42, -0.28]}>
          <dodecahedronGeometry args={[0.64, 0]} />
          <meshBasicMaterial color="#F97316" toneMapped={false} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* STYLIZED COMIC WRECKED EV (ZERO gore — pure Looney-Tunes slapstick!) */}
      {/* ================================================================= */}
      {exploded && (
        <group name="cartoon-wrecked-ev">
          {/* Scorched flat charcoal chassis tilted slightly */}
          <group position={[0, 0.42, 0]} rotation={[0.04, 0.08, 0.09]}>
            <mesh material={_charredMat} castShadow>
              <boxGeometry args={[1.92, 0.56, 4.35]} />
            </mesh>
            {/* Dented cabin top */}
            <mesh position={[0, 0.48, -0.35]} rotation={[0.05, 0, -0.06]} material={_sootAccentMat}>
              <boxGeometry args={[1.55, 0.46, 2.0]} />
            </mesh>
            {/* Popped-open crooked front hood releasing cartoon smoke! */}
            <mesh position={[0, 0.58, 1.38]} rotation={[-0.72, 0.08, 0.06]} material={_charredMat}>
              <boxGeometry args={[1.78, 0.09, 1.32]} />
            </mesh>
            {/* Crooked hanging front bumper */}
            <mesh position={[0.12, -0.18, 2.26]} rotation={[0.14, 0.12, -0.16]} material={_sootAccentMat}>
              <boxGeometry args={[1.88, 0.2, 0.22]} />
            </mesh>
            {/* Three remaining wheels (front-right detached & rolling away!) */}
            {[
              [-0.95, -0.1, 1.32],
              [-0.95, -0.1, -1.32],
              [0.95, -0.1, -1.32]
            ].map(([wx, wy, wz], idx) => (
              <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} material={_tireMat}>
                <cylinderGeometry args={[0.33, 0.33, 0.24, 12]} />
              </mesh>
            ))}
          </group>

          {/* Spinning Cartoon Golden Stars Orbiting Above the Charred Roof */}
          <group ref={starsOrbitRef} position={[0, 2.15, 0]}>
            {[0, 1, 2, 3, 4].map((i) => {
              const a = (i / 5) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(a) * 1.15, Math.sin(i * 1.7) * 0.16, Math.sin(a) * 1.15]} material={_comicStarMat}>
                  <octahedronGeometry args={[0.16, 0]} />
                </mesh>
              );
            })}
          </group>

          {/* Detached Wheel Rolling & Flopping Comically Down the Boulevard! */}
          <group ref={rollingWheelRef} position={[1.4, 0.34, 2.2]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={_tireMat}>
              <cylinderGeometry args={[0.34, 0.34, 0.26, 14]} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} material={_rimMat}>
              <cylinderGeometry args={[0.20, 0.20, 0.28, 10]} />
            </mesh>
          </group>
        </group>
      )}

      {/* ================================================================= */}
      {/* CARTOON SURPRISED HOP -> TIP-OVER -> "POOF!" VANISH FOR VIP NPC   */}
      {/* ================================================================= */}
      <group ref={comicVipRef} position={[-2.65, 0, -0.6]} visible={false}>
        {/* Legs */}
        <mesh position={[-0.1, 0.38, 0]}>
          <capsuleGeometry args={[0.07, 0.52, 5, 8]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh position={[0.1, 0.38, 0]}>
          <capsuleGeometry args={[0.07, 0.52, 5, 8]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        {/* Tailored Suit Torso */}
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[0.21, 0.17, 0.52, 12]} />
          <meshStandardMaterial color="#172032" />
        </mesh>
        {/* Both Arms Thrown Straight Up in Classic Cartoon Shock! */}
        <mesh position={[-0.28, 1.46, 0]} rotation={[0, 0, 0.35]}>
          <capsuleGeometry args={[0.055, 0.42, 5, 8]} />
          <meshStandardMaterial color="#172032" />
        </mesh>
        <mesh position={[0.28, 1.46, 0]} rotation={[0, 0, -0.35]}>
          <capsuleGeometry args={[0.055, 0.42, 5, 8]} />
          <meshStandardMaterial color="#172032" />
        </mesh>
        {/* Cartoon Surprised Head + Hair */}
        <mesh position={[0, 1.44, 0]}>
          <sphereGeometry args={[0.148, 12, 12]} />
          <meshStandardMaterial color="#F2C7A0" />
        </mesh>
        <mesh position={[0, 1.50, 0]}>
          <sphereGeometry args={[0.155, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#18181B" />
        </mesh>
        <Html position={[0, 2.02, 0]} center distanceFactor={20}>
          <div className="whitespace-nowrap rounded-full border-2 border-[#FDE047] bg-[#07111F]/95 px-2.5 py-0.5 text-[11px] font-black text-[#FDE047] shadow-lg">
            😵 LÊ TRUNG HIẾU: Ơ KÌA?!
          </div>
        </Html>
      </group>

      {/* Cute Cartoon "POOF!" Puff Cloud When NPC Disappears */}
      <group ref={poofGroupRef} position={[-2.65, 0.65, -0.6]} visible={false}>
        {[
          [0, 0, 0, 0.55],
          [0.45, 0.2, 0.18, 0.38],
          [-0.42, 0.18, -0.16, 0.4],
          [0.12, 0.46, -0.22, 0.36],
          [-0.18, -0.15, 0.38, 0.34]
        ].map(([px, py, pz, r], idx) => (
          <mesh key={idx} position={[px, py, pz]}>
            <dodecahedronGeometry args={[r, 0]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#F8FAFC' : '#BAE6FD'} transparent opacity={0.85} />
          </mesh>
        ))}
      </group>

      {/* GPU-Instanced Comic Sparks & Billowing Smoke */}
      <instancedMesh ref={sparkMeshRef} args={[undefined, undefined, SPARK_COUNT]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={smokeMeshRef} args={[undefined, undefined, SMOKE_COUNT]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#E2E8F0" transparent opacity={0.62} roughness={0.95} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};
