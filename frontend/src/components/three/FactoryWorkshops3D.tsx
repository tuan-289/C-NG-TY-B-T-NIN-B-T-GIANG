import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';

export interface LiveFactoryUnit {
  id: string;
  unitCode: string;
  modelName: string;
  colorHex: string;
  currentStep: number;
  status: string;
}

// === SHARED PERFORMANCE-OPTIMIZED INDUSTRIAL PBR MATERIALS (minimizes GPU draw overhead!) ===
const _graphite = new THREE.MeshStandardMaterial({ color: '#18202C', metalness: 0.62, roughness: 0.34 });
const _titanium = new THREE.MeshStandardMaterial({ color: '#8A9BB0', metalness: 0.78, roughness: 0.24 });
const _gunmetal = new THREE.MeshStandardMaterial({ color: '#2D3748', metalness: 0.58, roughness: 0.36 });
const _cobaltBlue = new THREE.MeshStandardMaterial({ color: '#1D4ED8', metalness: 0.55, roughness: 0.28 });
const _electricCyan = new THREE.MeshStandardMaterial({ color: '#0284C7', metalness: 0.62, roughness: 0.24 });
const _robotRed = new THREE.MeshStandardMaterial({ color: '#DC2626', metalness: 0.55, roughness: 0.26 });
const _robotOrange = new THREE.MeshStandardMaterial({ color: '#EA580C', metalness: 0.52, roughness: 0.28 });
const _robotWhite = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.44, roughness: 0.30 });
const _safetyYellow = new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.2, roughness: 0.48 });
const _emeraldMat = new THREE.MeshStandardMaterial({ color: '#059669', metalness: 0.54, roughness: 0.30 });
const _copperMat = new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.88, roughness: 0.22 });
const _rawSteelMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.86, roughness: 0.20 });
const _batteryTrayMat = new THREE.MeshStandardMaterial({ color: '#0F766E', metalness: 0.64, roughness: 0.28 });
const _conveyorMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.78, metalness: 0.25 });
const _ledCyanMat = new THREE.MeshBasicMaterial({ color: '#38E8FF', toneMapped: false });
const _ledGreenMat = new THREE.MeshBasicMaterial({ color: '#22C55E', toneMapped: false });
const _ledAmberMat = new THREE.MeshBasicMaterial({ color: '#FBBF24', toneMapped: false });
const _ledWhiteMat = new THREE.MeshBasicMaterial({ color: '#F0F9FF', toneMapped: false });
const _sparkMat = new THREE.MeshBasicMaterial({ color: '#FEF08A', toneMapped: false });
const _ovenGlowMat = new THREE.MeshBasicMaterial({ color: '#FB923C', toneMapped: false });
const _uniformNavy = new THREE.MeshStandardMaterial({ color: '#0F2544', roughness: 0.55 });
const _uniformCyan = new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.5 });
const _uniformWhite = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.5 });
const _pantsDark = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.65 });
const _bootDark = new THREE.MeshStandardMaterial({ color: '#0B0F17', roughness: 0.45 });
const _skinMat = new THREE.MeshStandardMaterial({ color: '#F1C59F', roughness: 0.48 });

export function mapModelToVariant(model: string): ProceduralCarVariant {
  const s = (model || '').toUpperCase();
  if (s.includes('X1')) return 'suv';
  if (s.includes('R1')) return 'coupe';
  if (s.includes('M1')) return 'mpv';
  if (s.includes('T1')) return 'pickup';
  return 'sedan';
}

function makeScreenTexture(title: string, lines: string[], accent: string, badge?: { text: string; bg: string }): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#06101E';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = accent;
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText(title, 26, 48);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 26, 98 + idx * 38);
  });
  if (badge) {
    ctx.fillStyle = badge.bg;
    ctx.beginPath();
    ctx.roundRect(26, 196, 260, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#06101E';
    ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText(badge.text, 42, 224);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Animated HMI / Telemetry Control Console Screen */
const IndustrialConsole: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  title: string;
  lines: string[];
  accent: string;
  badge?: { text: string; bg: string };
}> = ({ pos, rotY = 0, title, lines, accent, badge }) => {
  const tex = useMemo(() => makeScreenTexture(title, lines, accent, badge), [title, lines.join('|'), accent, badge?.text]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.55, 0]} material={_graphite}>
        <boxGeometry args={[1.6, 1.1, 0.72]} />
      </mesh>
      <mesh position={[0, 1.55, -0.05]} rotation={[-0.14, 0, 0]} material={_gunmetal}>
        <boxGeometry args={[2.1, 1.12, 0.14]} />
      </mesh>
      <mesh position={[0, 1.55, 0.03]} rotation={[-0.14, 0, 0]}>
        <planeGeometry args={[1.95, 0.98]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Detailed Uniformed Factory Worker / Engineer with Hard Hat, Safety Boots & Oriented Action! */
const DetailedFactoryWorker: React.FC<{
  pos: [number, number, number];
  rotY: number;
  mode?: 'operate' | 'inspect' | 'patrol' | 'tablet';
  patrolSpan?: number;
  helmetColor?: string;
  uniform?: 'navy' | 'cyan' | 'white';
  phase?: number;
}> = ({ pos, rotY, mode = 'operate', patrolSpan = 4.0, helmetColor = '#FACC15', uniform = 'navy', phase = 0 }) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Mesh>(null);
  const rightLeg = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);

  const uniMat = uniform === 'white' ? _uniformWhite : uniform === 'cyan' ? _uniformCyan : _uniformNavy;

  useFrame(({ clock }) => {
    if (!rootRef.current || document.hidden) return;
    const t = clock.elapsedTime + phase;
    if (mode === 'patrol') {
      const s = Math.sin(t * 0.55);
      const dir = Math.cos(t * 0.55) >= 0 ? 1 : -1;
      rootRef.current.position.x = pos[0] + s * patrolSpan;
      rootRef.current.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const sw = Math.sin(t * 6.5) * 0.42;
      if (leftLeg.current) leftLeg.current.rotation.x = sw;
      if (rightLeg.current) rightLeg.current.rotation.x = -sw;
      if (leftArm.current) leftArm.current.rotation.x = -sw * 0.7;
      if (rightArm.current) rightArm.current.rotation.x = sw * 0.7;
    } else if (mode === 'operate') {
      if (leftArm.current) leftArm.current.rotation.x = -0.78 + Math.sin(t * 3.4) * 0.14;
      if (rightArm.current) rightArm.current.rotation.x = -0.84 + Math.cos(t * 3.9) * 0.16;
      if (headRef.current) headRef.current.rotation.y = Math.sin(t * 1.4) * 0.18;
    } else if (mode === 'tablet') {
      if (leftArm.current) leftArm.current.rotation.x = -0.92;
      if (rightArm.current) rightArm.current.rotation.x = -0.72 + Math.sin(t * 4.2) * 0.12;
      if (headRef.current) headRef.current.rotation.x = 0.22;
    } else {
      // inspect
      if (leftArm.current) leftArm.current.rotation.x = -0.25;
      if (rightArm.current) rightArm.current.rotation.x = -0.95 + Math.sin(t * 2.2) * 0.15;
      if (headRef.current) headRef.current.rotation.y = Math.sin(t * 1.6) * 0.25;
    }
  });

  return (
    <group ref={rootRef} position={pos} rotation={[0, rotY, 0]} scale={0.96}>
      {/* Safety Boots & Trousers */}
      <mesh ref={leftLeg} position={[-0.095, 0.42, 0]} material={_pantsDark}>
        <capsuleGeometry args={[0.068, 0.52, 5, 8]} />
      </mesh>
      <mesh ref={rightLeg} position={[0.095, 0.42, 0]} material={_pantsDark}>
        <capsuleGeometry args={[0.068, 0.52, 5, 8]} />
      </mesh>
      <mesh position={[-0.095, 0.05, 0.04]} material={_bootDark}>
        <boxGeometry args={[0.11, 0.09, 0.23]} />
      </mesh>
      <mesh position={[0.095, 0.05, 0.04]} material={_bootDark}>
        <boxGeometry args={[0.11, 0.09, 0.23]} />
      </mesh>
      {/* Branded AT MOTORS Factory Jacket + High-Vis Reflective Stripes */}
      <mesh position={[0, 1.04, 0]} material={uniMat} castShadow>
        <cylinderGeometry args={[0.21, 0.17, 0.54, 10]} />
      </mesh>
      <mesh position={[0, 0.96, 0]} material={_safetyYellow}>
        <cylinderGeometry args={[0.198, 0.19, 0.06, 10]} />
      </mesh>
      <mesh position={[0, 1.18, 0.16]} material={_ledCyanMat}>
        <boxGeometry args={[0.16, 0.04, 0.03]} />
      </mesh>
      {/* Arms */}
      <group ref={leftArm} position={[-0.24, 1.24, 0]}>
        <mesh position={[0, -0.22, 0]} material={uniMat}>
          <capsuleGeometry args={[0.055, 0.36, 4, 8]} />
        </mesh>
        {mode === 'tablet' && (
          <mesh position={[0.12, -0.36, 0.22]} rotation={[0.45, 0, 0]} material={_ledCyanMat}>
            <boxGeometry args={[0.24, 0.18, 0.025]} />
          </mesh>
        )}
      </group>
      <group ref={rightArm} position={[0.24, 1.24, 0]}>
        <mesh position={[0, -0.22, 0]} material={uniMat}>
          <capsuleGeometry args={[0.055, 0.36, 4, 8]} />
        </mesh>
      </group>
      {/* Head + Hard Hat Helmet */}
      <group ref={headRef} position={[0, 1.48, 0]}>
        <mesh material={_skinMat}>
          <sphereGeometry args={[0.145, 10, 10]} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
          <meshStandardMaterial color={helmetColor} roughness={0.34} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.05, 0.12]}>
          <boxGeometry args={[0.2, 0.025, 0.14]} />
          <meshStandardMaterial color={helmetColor} roughness={0.34} />
        </mesh>
      </group>
    </group>
  );
};

/** Multi-Axis Articulated Industrial Robot Arm with Elbow, Wrist & Optional Welding Sparks / Spray Mist! */
const MultiAxisRobot: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  phase: number;
  palette: 'red' | 'orange' | 'blue' | 'white' | 'emerald';
  spark?: boolean;
  sprayColor?: string;
  scale?: number;
}> = ({ pos, rotY = 0, phase, palette, spark = false, sprayColor, scale = 1 }) => {
  const turretRef = useRef<THREE.Group>(null);
  const lowerArmRef = useRef<THREE.Group>(null);
  const upperArmRef = useRef<THREE.Group>(null);
  const sparkRef = useRef<THREE.Group>(null);
  const sprayRef = useRef<THREE.Mesh>(null);

  const armMat =
    palette === 'red'
      ? _robotRed
      : palette === 'orange'
      ? _robotOrange
      : palette === 'blue'
      ? _cobaltBlue
      : palette === 'emerald'
      ? _emeraldMat
      : _robotWhite;

  useFrame(({ clock }) => {
    if (!turretRef.current || document.hidden) return;
    const t = clock.elapsedTime * 1.9 + phase;
    turretRef.current.rotation.y = Math.sin(t * 0.72) * 0.65;
    if (lowerArmRef.current) lowerArmRef.current.rotation.z = -0.26 + Math.sin(t) * 0.22;
    if (upperArmRef.current) upperArmRef.current.rotation.z = 1.08 + Math.cos(t * 1.25) * 0.34;
    if (sparkRef.current) {
      const burst = spark && Math.sin(t * 7.8) > 0.66;
      sparkRef.current.visible = burst;
      if (burst) {
        const s = 0.7 + Math.abs(Math.sin(t * 28)) * 0.9;
        sparkRef.current.scale.set(s, s, s);
        sparkRef.current.rotation.z = t * 12;
      }
    }
    if (sprayRef.current) {
      sprayRef.current.visible = Boolean(sprayColor) && Math.sin(t * 2.1) > -0.3;
    }
  });

  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
      {/* Heavy Bolted Pedestal Base + Safety Ring */}
      <mesh position={[0, 0.1, 0]} material={_safetyYellow}>
        <cylinderGeometry args={[0.88, 0.94, 0.2, 12]} />
      </mesh>
      <mesh position={[0, 0.56, 0]} material={_graphite}>
        <cylinderGeometry args={[0.56, 0.74, 0.76, 12]} />
      </mesh>
      {/* Rotating Turret */}
      <group ref={turretRef} position={[0, 0.94, 0]}>
        <mesh position={[0, 0.22, 0]} material={armMat}>
          <boxGeometry args={[0.78, 0.44, 0.72]} />
        </mesh>
        {/* Lower Boom */}
        <group ref={lowerArmRef} position={[0, 0.36, 0]}>
          <mesh position={[0, 1.15, 0]} material={armMat} castShadow>
            <boxGeometry args={[0.38, 2.35, 0.38]} />
          </mesh>
          <mesh position={[0, 2.32, 0]} rotation={[Math.PI / 2, 0, 0]} material={_titanium}>
            <cylinderGeometry args={[0.32, 0.32, 0.52, 10]} />
          </mesh>
          {/* Upper Forearm + End Effector */}
          <group ref={upperArmRef} position={[0, 2.32, 0]}>
            <mesh position={[0, 0.96, 0]} material={armMat} castShadow>
              <boxGeometry args={[0.26, 1.92, 0.26]} />
            </mesh>
            <mesh position={[0, 1.98, 0]} material={_graphite}>
              <cylinderGeometry args={[0.16, 0.2, 0.34, 8]} />
            </mesh>
            {/* Welding Spark Cluster */}
            <group ref={sparkRef} position={[0, 2.24, 0]} visible={false}>
              <mesh material={_sparkMat}>
                <octahedronGeometry args={[0.26, 0]} />
              </mesh>
              <mesh position={[0.28, 0.14, 0.18]} material={_ovenGlowMat}>
                <octahedronGeometry args={[0.14, 0]} />
              </mesh>
              <mesh position={[-0.24, -0.1, 0.22]} material={_sparkMat}>
                <octahedronGeometry args={[0.12, 0]} />
              </mesh>
            </group>
            {/* Paint Spray Mist Cone */}
            {sprayColor && (
              <mesh ref={sprayRef} position={[0, 2.7, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.62, 1.25, 10, 1, true]} />
                <meshBasicMaterial color={sprayColor} transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            )}
          </group>
        </group>
      </group>
    </group>
  );
};

/** Overhead High-Bay Industrial LED Ceiling Fixture Strip */
const CeilingLightRow: React.FC<{ width: number; height: number; depth: number; accent: string }> = ({
  width,
  height,
  depth,
  accent
}) => (
  <group position={[0, height - 0.35, 0]}>
    {[-depth * 0.26, depth * 0.26].map((lz) => (
      <group key={lz} position={[0, 0, lz]}>
        <mesh material={_graphite}>
          <boxGeometry args={[width - 4, 0.18, 0.85]} />
        </mesh>
        <mesh position={[0, -0.11, 0]} material={_ledWhiteMat}>
          <boxGeometry args={[width - 5, 0.05, 0.52]} />
        </mesh>
      </group>
    ))}
    {/* Subtle colored architectural ceiling accent rail */}
    <mesh position={[0, -0.08, 0]}>
      <boxGeometry args={[width - 4, 0.08, 0.24]} />
      <meshBasicMaterial color={accent} toneMapped={false} />
    </mesh>
  </group>
);

/** Animated Conveyor Strip Carrying Repeated Workpieces Smoothly Left -> Right */
const MovingConveyorItems: React.FC<{
  length: number;
  y: number;
  z?: number;
  count: number;
  speed?: number;
  renderItem: (index: number, progress: number) => React.ReactNode;
}> = ({ length, y, z = 0, count, speed = 0.09, renderItem }) => {
  const refs = useRef<Array<THREE.Group | null>>([]);
  useFrame(({ clock }) => {
    if (document.hidden) return;
    const t = clock.elapsedTime * speed;
    for (let i = 0; i < count; i++) {
      const g = refs.current[i];
      if (!g) continue;
      const p = (t + i / count) % 1;
      g.position.x = -length / 2 + p * length;
    }
  });
  return (
    <group position={[0, y, z]}>
      {/* Conveyor Track Bed + Safety Yellow Side Rails */}
      <mesh position={[0, -0.18, 0]} material={_conveyorMat}>
        <boxGeometry args={[length + 1.4, 0.32, 3.0]} />
      </mesh>
      {[-1.56, 1.56].map((rz) => (
        <mesh key={rz} position={[0, -0.08, rz]} material={_safetyYellow}>
          <boxGeometry args={[length + 1.4, 0.16, 0.12]} />
        </mesh>
      ))}
      {Array.from({ length: count }).map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[-length / 2 + (i / count) * length, 0, 0]}
        >
          {renderItem(i, i / count)}
        </group>
      ))}
    </group>
  );
};

/**
 * =========================================================================
 * WORKSHOP 1: XƯỞNG DẬP THÂN XE
 * Giant Hydraulic Stamping Presses, Steel Sheet Conveyor, Handling Robots,
 * Stamped Doors/Hoods Rack & Operators!
 * =========================================================================
 */
const GiantHydraulicPress: React.FC<{ pos: [number, number, number]; phase: number }> = ({ pos, phase }) => {
  const ramRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (document.hidden) return;
    const t = clock.elapsedTime * 1.8 + phase;
    if (ramRef.current) {
      ramRef.current.position.y = 2.0 + Math.pow(Math.abs(Math.sin(t)), 0.7) * 2.1;
    }
    if (beaconRef.current) {
      beaconRef.current.visible = Math.sin(t * 4) > 0;
    }
  });
  return (
    <group position={pos}>
      {/* Heavy Press Frame Columns (Cobalt Blue & Graphite) */}
      <mesh position={[-2.1, 3.8, 0]} material={_cobaltBlue} castShadow>
        <boxGeometry args={[0.95, 7.6, 3.2]} />
      </mesh>
      <mesh position={[2.1, 3.8, 0]} material={_cobaltBlue} castShadow>
        <boxGeometry args={[0.95, 7.6, 3.2]} />
      </mesh>
      {/* Massive Hydraulic Crown Header + Twin Pistons */}
      <mesh position={[0, 7.1, 0]} material={_graphite} castShadow>
        <boxGeometry args={[5.5, 1.35, 3.6]} />
      </mesh>
      {[-1.1, 1.1].map((px) => (
        <mesh key={px} position={[px, 5.6, 0]} material={_titanium}>
          <cylinderGeometry args={[0.38, 0.38, 2.2, 12]} />
        </mesh>
      ))}
      {/* Lower Press Die Bed */}
      <mesh position={[0, 0.75, 0]} material={_gunmetal}>
        <boxGeometry args={[4.4, 1.5, 3.1]} />
      </mesh>
      <mesh position={[0, 1.56, 0]} material={_safetyYellow}>
        <boxGeometry args={[3.4, 0.14, 2.4]} />
      </mesh>
      {/* Moving Upper Hydraulic Die Ram */}
      <group ref={ramRef} position={[0, 3.0, 0]}>
        <mesh material={_robotOrange}>
          <boxGeometry args={[3.1, 0.95, 2.3]} />
        </mesh>
        <mesh position={[0, -0.58, 0]} material={_titanium}>
          <boxGeometry args={[2.7, 0.25, 1.9]} />
        </mesh>
      </group>
      {/* Flashing Status Beacon on Top */}
      <mesh ref={beaconRef} position={[2.2, 7.95, 1.3]} material={_ledAmberMat}>
        <sphereGeometry args={[0.24, 8, 8]} />
      </mesh>
    </group>
  );
};

export const StampingWorkshopInterior: React.FC = () => (
  <group name="workshop-1-stamping-interior">
    <CeilingLightRow width={36} height={11.0} depth={22} accent="#38BDF8" />
    {/* Steel Coil Feed Unroller at West Entry */}
    <group position={[-14.5, 0.2, 0]}>
      <mesh position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={_rawSteelMat}>
        <cylinderGeometry args={[1.35, 1.35, 2.2, 16]} />
      </mesh>
      <mesh position={[0, 0.65, 0]} material={_graphite}>
        <boxGeometry args={[2.6, 1.3, 2.8]} />
      </mesh>
    </group>

    {/* 3 Synchronized Giant Hydraulic Stamping Presses */}
    <GiantHydraulicPress pos={[-8.2, 0.2, -1.8]} phase={0} />
    <GiantHydraulicPress pos={[0.8, 0.2, -1.8]} phase={1.3} />
    <GiantHydraulicPress pos={[9.8, 0.2, -1.8]} phase={2.6} />

    {/* Animated Sheet Metal & Stamped Body Panels Conveyor */}
    <MovingConveyorItems
      length={28}
      y={1.68}
      z={-1.8}
      count={6}
      speed={0.11}
      renderItem={(idx) => (
        <group>
          {/* Transitions from flat raw sheet to sculpted hood/door panels! */}
          <mesh material={_rawSteelMat}>
            <boxGeometry args={[2.4, idx >= 3 ? 0.26 : 0.08, 1.85]} />
          </mesh>
          {idx >= 3 && (
            <mesh position={[0, 0.2, 0]} material={_titanium}>
              <boxGeometry args={[1.6, 0.16, 1.4]} />
            </mesh>
          )}
        </group>
      )}
    />

    {/* Handling Robots Transferring Stamped Doors & Hoods */}
    <MultiAxisRobot pos={[-3.8, 0.2, 4.4]} rotY={Math.PI} phase={0.3} palette="orange" scale={0.92} />
    <MultiAxisRobot pos={[5.4, 0.2, 4.4]} rotY={Math.PI} phase={1.9} palette="blue" scale={0.92} />

    {/* Stamped Panel Storage Rack (Doors, Hoods, Roofs) */}
    <group position={[14.2, 0.2, 4.8]}>
      <mesh position={[0, 1.2, 0]} material={_safetyYellow}>
        <boxGeometry args={[3.4, 2.4, 2.2]} />
      </mesh>
      {[-1.0, -0.3, 0.4, 1.1].map((rx) => (
        <mesh key={rx} position={[rx, 1.4, 0]} rotation={[0, 0, 0.12]} material={_rawSteelMat}>
          <boxGeometry args={[0.12, 1.9, 1.85]} />
        </mesh>
      ))}
    </group>

    {/* Control Consoles & Operators Oriented Strictly Toward Equipment */}
    <IndustrialConsole
      pos={[-11.5, 0.2, 6.2]}
      rotY={0.4}
      title="MÁY DẬP THỦY LỰC 3600T"
      lines={['Áp lực ép: 3.600 Tấn', 'Tốc độ: 18 tấm / phút', 'Sai số: ±0.04 mm']}
      accent="#38BDF8"
      badge={{ text: 'HOẠT ĐỘNG TỰ ĐỘNG', bg: '#38BDF8' }}
    />
    <DetailedFactoryWorker pos={[-11.0, 0.2, 7.6]} rotY={Math.PI - 0.3} mode="operate" helmetColor="#FACC15" uniform="navy" phase={0.2} />
    <DetailedFactoryWorker pos={[10.5, 0.2, 7.2]} rotY={Math.PI + 0.35} mode="tablet" helmetColor="#38BDF8" uniform="cyan" phase={1.4} />
  </group>
);

/**
 * =========================================================================
 * WORKSHOP 2: XƯỞNG HÀN THÂN XE (BODY-IN-WHITE ROBOTIC WELDING)
 * 8 Synchronized 6-Axis Red & Blue Welding Robots, Spark Bursts, BIW Frame Jigs!
 * =========================================================================
 */
const BiwChassisFrame: React.FC = () => (
  <group>
    {/* Sculpted Metallic Body-in-White EV Unibody Skeleton */}
    <mesh position={[0, 0.45, 0]} material={_rawSteelMat}>
      <boxGeometry args={[4.4, 0.42, 1.92]} />
    </mesh>
    {/* Cabin Cage Pillars & Roof Rails */}
    <mesh position={[-0.2, 1.05, 0]} material={_titanium}>
      <boxGeometry args={[2.35, 0.85, 1.66]} />
    </mesh>
    <mesh position={[-0.2, 1.05, 0]} material={_graphite}>
      <boxGeometry args={[2.0, 0.62, 1.72]} />
    </mesh>
    {/* Front & Rear Crash Crumple Rails */}
    <mesh position={[1.85, 0.68, 0]} material={_electricCyan}>
      <boxGeometry args={[0.8, 0.3, 1.5]} />
    </mesh>
  </group>
);

export const WeldingWorkshopInterior: React.FC = () => (
  <group name="workshop-2-welding-interior">
    <CeilingLightRow width={52} height={13.0} depth={24} accent="#00D4FF" />
    {/* Central BIW Welding Conveyor carrying Metallic EV Frames */}
    <MovingConveyorItems
      length={42}
      y={0.62}
      z={0}
      count={4}
      speed={0.075}
      renderItem={() => <BiwChassisFrame />}
    />
    {/* 8 Synchronized Welding Robots (4 North, 4 South) throwing Live Welding Sparks! */}
    {[-15, -5, 5, 15].map((wx, i) => (
      <React.Fragment key={wx}>
        <MultiAxisRobot pos={[wx, 0.2, -5.2]} rotY={Math.PI / 2} phase={i * 0.9} palette="red" spark scale={1.04} />
        <MultiAxisRobot pos={[wx, 0.2, 5.2]} rotY={-Math.PI / 2} phase={i * 0.9 + 1.6} palette={i % 2 === 0 ? 'orange' : 'blue'} spark scale={1.04} />
      </React.Fragment>
    ))}
    {/* Safety Perimeter Rails & Laser Alignment Gantry */}
    <group position={[0, 0.2, 0]}>
      <mesh position={[-10, 2.8, -3.1]} material={_safetyYellow}>
        <boxGeometry args={[0.28, 5.6, 0.28]} />
      </mesh>
      <mesh position={[-10, 2.8, 3.1]} material={_safetyYellow}>
        <boxGeometry args={[0.28, 5.6, 0.28]} />
      </mesh>
      <mesh position={[-10, 5.5, 0]} material={_cobaltBlue}>
        <boxGeometry args={[0.5, 0.45, 6.6]} />
      </mesh>
    </group>
    <IndustrialConsole
      pos={[-20, 0.2, 8.6]}
      rotY={0.25}
      title="ROBOT HÀN LASER BIW"
      lines={['8 Cánh tay 6-trục đồng bộ', 'Điểm hàn: 4.820 điểm/xe', 'Độ cứng xoắn: 46.000 Nm']}
      accent="#00D4FF"
      badge={{ text: 'HÀN TỰ ĐỘNG 100%', bg: '#22C55E' }}
    />
    <DetailedFactoryWorker pos={[-19.5, 0.2, 10.1]} rotY={Math.PI - 0.2} mode="operate" helmetColor="#F97316" uniform="navy" phase={0.5} />
    <DetailedFactoryWorker pos={[18.5, 0.2, 9.6]} rotY={Math.PI} mode="tablet" helmetColor="#FACC15" uniform="cyan" phase={1.7} />
  </group>
);

/**
 * =========================================================================
 * WORKSHOP 3: XƯỞNG SƠN VÀ HOÀN THIỆN
 * Glass Paint Spray Booth, 4 Spray Robots with Mist Cones, Color-Changing EVs,
 * Infrared Drying Oven Tunnel & Gloss Inspectors!
 * =========================================================================
 */
export const PaintWorkshopInterior: React.FC = () => (
  <group name="workshop-3-paint-interior">
    <CeilingLightRow width={50} height={12.0} depth={24} accent="#F97316" />
    {/* Enclosed Transparent Paint Booth Chamber (Left Half) */}
    <group position={[-8, 0.2, 0]}>
      <mesh position={[0, 3.2, -4.6]} material={_robotWhite}>
        <boxGeometry args={[24, 6.4, 0.35]} />
      </mesh>
      <mesh position={[0, 6.2, 0]} material={_robotWhite}>
        <boxGeometry args={[24, 0.4, 9.2]} />
      </mesh>
      <mesh position={[0, 3.2, 4.6]}>
        <planeGeometry args={[23.2, 5.6]} />
        <meshPhysicalMaterial color="#E0F2FE" transparent opacity={0.14} depthWrite={false} />
      </mesh>
      {/* Overhead Exhaust Ducts */}
      {[-7, 0, 7].map((dx) => (
        <mesh key={dx} position={[dx, 7.4, 0]} material={_titanium}>
          <cylinderGeometry args={[0.68, 0.68, 2.2, 10]} />
        </mesh>
      ))}
    </group>

    {/* Infrared Curing / Drying Oven Tunnel (Right Half) */}
    <group position={[14, 0.2, 0]}>
      <mesh position={[0, 2.9, -3.4]} material={_robotOrange}>
        <boxGeometry args={[14, 5.8, 0.5]} />
      </mesh>
      <mesh position={[0, 2.9, 3.4]} material={_robotOrange}>
        <boxGeometry args={[14, 5.8, 0.5]} />
      </mesh>
      <mesh position={[0, 5.7, 0]} material={_graphite}>
        <boxGeometry args={[14.4, 0.6, 7.4]} />
      </mesh>
      {/* Glowing Warm Infrared Drying Bars */}
      {[-4, 0, 4].map((ox) => (
        <mesh key={ox} position={[ox, 4.8, 0]} material={_ovenGlowMat}>
          <boxGeometry args={[2.2, 0.16, 5.6]} />
        </mesh>
      ))}
    </group>

    {/* Conveyor Showing Clear Color Progression: Primer -> Quantum Blue -> Sport Red -> Titanium Silver -> Obsidian! */}
    <MovingConveyorItems
      length={42}
      y={0.44}
      z={0}
      count={5}
      speed={0.07}
      renderItem={(idx) => {
        const colors = ['#94A3B8', '#00C8FF', '#DC2626', '#CBD5E1', '#141923'];
        const variants: ProceduralCarVariant[] = ['sedan', 'coupe', 'suv', 'mpv', 'pickup'];
        return (
          <CarModel3D
            position={[0, 0.05, 0]}
            rotation={[0, Math.PI / 2, 0]}
            color={colors[idx % colors.length]}
            variant={variants[idx % variants.length]}
            scale={0.82}
            showInterior={false}
          />
        );
      }}
    />

    {/* 4 Automated Spray-Paint Robots Sweeping With Color Mist Cones */}
    <MultiAxisRobot pos={[-14, 0.2, -3.2]} rotY={Math.PI / 2} phase={0.2} palette="white" sprayColor="#38E8FF" scale={0.86} />
    <MultiAxisRobot pos={[-5, 0.2, -3.2]} rotY={Math.PI / 2} phase={1.4} palette="white" sprayColor="#F43F5E" scale={0.86} />
    <MultiAxisRobot pos={[-14, 0.2, 3.2]} rotY={-Math.PI / 2} phase={0.8} palette="white" sprayColor="#38E8FF" scale={0.86} />
    <MultiAxisRobot pos={[-5, 0.2, 3.2]} rotY={-Math.PI / 2} phase={2.1} palette="white" sprayColor="#FACC15" scale={0.86} />

    <IndustrialConsole
      pos={[18, 0.2, 7.8]}
      rotY={-0.3}
      title="BUỒNG SƠN TĨNH ĐIỆN 6 LỚP"
      lines={['Nhiệt độ sấy: 145°C', 'Độ bóng: 98.4 GU', 'Màu: Xanh, Đỏ, Titan, Đen']}
      accent="#F97316"
      badge={{ text: 'SƠN PHỦ NANO', bg: '#FB923C' }}
    />
    <DetailedFactoryWorker pos={[17.2, 0.2, 9.2]} rotY={Math.PI + 0.2} mode="inspect" helmetColor="#FFFFFF" uniform="white" phase={0.6} />
    <DetailedFactoryWorker pos={[-16.5, 0.2, 8.6]} rotY={Math.PI} mode="tablet" helmetColor="#FFFFFF" uniform="white" phase={1.9} />
  </group>
);

/**
 * =========================================================================
 * WORKSHOP 4: XƯỞNG LẮP RÁP ĐỘNG CƠ ĐIỆN (100% BEV — ZERO ICE PARTS!)
 * Rotating Copper Stators, Dual-Motor Aluminum e-Axles, Inverter Test Benches!
 * =========================================================================
 */
const SpinningEvMotorUnit: React.FC<{ phase: number }> = ({ phase }) => {
  const rotorRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!rotorRef.current || document.hidden) return;
    rotorRef.current.rotation.x = clock.elapsedTime * 3.8 + phase;
  });
  return (
    <group position={[0, 0.52, 0]}>
      {/* Aluminum e-Axle Housing */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={_titanium}>
        <cylinderGeometry args={[0.58, 0.58, 1.9, 14]} />
      </mesh>
      {/* Glowing Copper Hairpin Stator Winding Rings */}
      <mesh ref={rotorRef} rotation={[0, 0, Math.PI / 2]} material={_copperMat}>
        <cylinderGeometry args={[0.64, 0.64, 0.72, 12]} />
      </mesh>
      {/* Top SiC Power Inverter Box + Cyan HV Busbar */}
      <mesh position={[0, 0.62, 0]} material={_graphite}>
        <boxGeometry args={[1.1, 0.38, 0.85]} />
      </mesh>
      <mesh position={[0, 0.83, 0]} material={_ledCyanMat}>
        <boxGeometry args={[0.85, 0.06, 0.22]} />
      </mesh>
    </group>
  );
};

export const ElectricMotorWorkshopInterior: React.FC = () => (
  <group name="workshop-4-ev-motor-interior">
    <CeilingLightRow width={40} height={11.4} depth={24} accent="#38BDF8" />
    <MovingConveyorItems
      length={30}
      y={0.78}
      z={-1.5}
      count={5}
      speed={0.09}
      renderItem={(idx) => <SpinningEvMotorUnit phase={idx * 1.1} />}
    />
    {/* 3 Precision Cobalt-Blue Assembly Robots */}
    <MultiAxisRobot pos={[-9.5, 0.2, -6.2]} rotY={Math.PI / 2} phase={0.3} palette="blue" scale={0.88} />
    <MultiAxisRobot pos={[0.0, 0.2, -6.2]} rotY={Math.PI / 2} phase={1.4} palette="blue" scale={0.88} />
    <MultiAxisRobot pos={[9.5, 0.2, -6.2]} rotY={Math.PI / 2} phase={2.5} palette="blue" scale={0.88} />

    {/* High-Speed EV Motor Dyno Test Bench */}
    <group position={[12.5, 0.2, 5.2]}>
      <mesh position={[0, 0.7, 0]} material={_cobaltBlue}>
        <boxGeometry args={[4.4, 1.4, 2.6]} />
      </mesh>
      <SpinningEvMotorUnit phase={0.4} />
    </group>

    <IndustrialConsole
      pos={[-11.0, 0.2, 5.8]}
      rotY={0.2}
      title="MÔ-TƠ ĐIỆN DUAL-MOTOR AT"
      lines={['Công suất: 450 kW (612 HP)', 'Mô-men xoắn: 880 Nm', 'Hiệu suất SiC: 97.6%']}
      accent="#38BDF8"
      badge={{ text: '100% THUẦN ĐIỆN BEV', bg: '#38E8FF' }}
    />
    <DetailedFactoryWorker pos={[-10.6, 0.2, 7.2]} rotY={Math.PI} mode="operate" helmetColor="#38BDF8" uniform="cyan" phase={0.4} />
    <DetailedFactoryWorker pos={[2.5, 0.2, 4.4]} rotY={Math.PI} mode="inspect" helmetColor="#38BDF8" uniform="navy" phase={1.3} />
    <DetailedFactoryWorker pos={[12.5, 0.2, 7.6]} rotY={Math.PI} mode="tablet" helmetColor="#FFFFFF" uniform="white" phase={2.2} />
  </group>
);

/**
 * =========================================================================
 * WORKSHOP 5: XƯỞNG SẢN XUẤT VÀ LẮP RÁP PIN (GIGAPACK CLEANROOM)
 * Skateboard EV Battery Packs, Cell Modules, Thermal/Voltage BMS Test Rigs!
 * =========================================================================
 */
const EvBatteryPackUnit: React.FC = () => (
  <group position={[0, 0.25, 0]}>
    {/* Structural Aluminum Skateboard Battery Pack Enclosure */}
    <mesh material={_batteryTrayMat}>
      <boxGeometry args={[4.6, 0.42, 2.25]} />
    </mesh>
    {/* 8 High-Density Cell Modules with Cyan Thermal Coolant Channels */}
    {[-1.5, -0.5, 0.5, 1.5].map((mx) =>
      [-0.52, 0.52].map((mz) => (
        <mesh key={`${mx}-${mz}`} position={[mx, 0.25, mz]} material={_emeraldMat}>
          <boxGeometry args={[0.82, 0.16, 0.86]} />
        </mesh>
      ))
    )}
    <mesh position={[0, 0.34, 0]} material={_ledCyanMat}>
      <boxGeometry args={[4.2, 0.04, 0.12]} />
    </mesh>
  </group>
);

export const BatteryWorkshopInterior: React.FC = () => (
  <group name="workshop-5-battery-interior">
    <CeilingLightRow width={46} height={11.8} depth={26} accent="#10B981" />
    {/* Dual Cleanroom Battery Pack Assembly Conveyors */}
    <MovingConveyorItems
      length={34}
      y={0.78}
      z={-2.8}
      count={4}
      speed={0.075}
      renderItem={() => <EvBatteryPackUnit />}
    />
    {/* 4 Cleanroom White & Emerald Battery Module Handling Robots */}
    {[-12, -4, 4, 12].map((rx, i) => (
      <MultiAxisRobot
        key={rx}
        pos={[rx, 0.2, -8.2]}
        rotY={Math.PI / 2}
        phase={i * 0.8}
        palette={i % 2 === 0 ? 'emerald' : 'white'}
        scale={0.9}
      />
    ))}

    {/* High-Voltage BMS Thermal & Voltage Testing Rigs (South Bay) */}
    {[-8, 6].map((tx) => (
      <group key={tx} position={[tx, 0.2, 5.2]}>
        <mesh position={[0, 0.55, 0]} material={_graphite}>
          <boxGeometry args={[5.4, 1.1, 2.9]} />
        </mesh>
        <group position={[0, 1.12, 0]}>
          <EvBatteryPackUnit />
        </group>
        <mesh position={[0, 2.2, -1.2]} material={_ledGreenMat}>
          <boxGeometry args={[4.6, 0.12, 0.12]} />
        </mesh>
      </group>
    ))}

    <IndustrialConsole
      pos={[-16.5, 0.2, 7.8]}
      rotY={0.35}
      title="PIN GIGAPACK 800V · BMS"
      lines={['Dung lượng: 118 kWh LFP+', 'Điện áp cell: 802.4 V OK', 'Nhiệt độ pack: 24.8°C']}
      accent="#10B981"
      badge={{ text: 'AN TOÀN CAO ÁP OK', bg: '#34D399' }}
    />
    <DetailedFactoryWorker pos={[-15.8, 0.2, 9.2]} rotY={Math.PI - 0.3} mode="operate" helmetColor="#10B981" uniform="white" phase={0.3} />
    <DetailedFactoryWorker pos={[-8.0, 0.2, 8.2]} rotY={Math.PI} mode="tablet" helmetColor="#10B981" uniform="white" phase={1.2} />
    <DetailedFactoryWorker pos={[6.0, 0.2, 8.2]} rotY={Math.PI} mode="inspect" helmetColor="#10B981" uniform="white" phase={2.1} />
  </group>
);

/**
 * =========================================================================
 * WORKSHOP 6: XƯỞNG LẮP RÁP TỔNG THỂ (PROGRESSIVE 4-STATION MARRIAGE LINE!)
 * Watch an EV progressively come together from Left -> Right:
 * Station 1: Body + Battery Marriage -> Station 2: E-Motor -> Station 3: Overhead Scissor Interior -> Station 4: Finished EV Wheels & Lights!
 * =========================================================================
 */
const OverheadScissorCarrier: React.FC<{ pos: [number, number, number]; color: string; variant: ProceduralCarVariant; phase: number }> = ({
  pos,
  color,
  variant,
  phase
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || document.hidden) return;
    ref.current.position.y = pos[1] + Math.sin(clock.elapsedTime * 1.2 + phase) * 0.25;
  });
  return (
    <group ref={ref} position={pos}>
      <mesh position={[-2.2, 2.3, 0]} material={_robotRed}>
        <boxGeometry args={[0.18, 4.6, 0.18]} />
      </mesh>
      <mesh position={[2.2, 2.3, 0]} material={_robotRed}>
        <boxGeometry args={[0.18, 4.6, 0.18]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={_robotRed}>
        <boxGeometry args={[5.0, 0.2, 2.3]} />
      </mesh>
      <CarModel3D position={[0, 0.18, 0]} rotation={[0, Math.PI / 2, 0]} color={color} variant={variant} scale={0.86} />
    </group>
  );
};

export const GeneralAssemblyWorkshopInterior: React.FC = () => (
  <group name="workshop-6-assembly-interior">
    <CeilingLightRow width={54} height={13.0} depth={26} accent="#00D4FF" />
    {/* Main Assembly Track Deck */}
    <mesh position={[0, 0.34, 0]} material={_conveyorMat}>
      <boxGeometry args={[48, 0.28, 4.4]} />
    </mesh>
    {[-2.3, 2.3].map((z) => (
      <mesh key={z} position={[0, 0.42, z]} material={_safetyYellow}>
        <boxGeometry args={[48, 0.14, 0.16]} />
      </mesh>
    ))}

    {/* Station 1 (X = -18): Battery Skateboard + Painted Shell Marriage */}
    <group position={[-18, 0.55, 0]}>
      <EvBatteryPackUnit />
      <group position={[0, 1.35, 0]}>
        <BiwChassisFrame />
      </group>
    </group>
    {/* Station 2 (X = -6): E-Motor + Overhead Scissor Carrier AT S1 */}
    <OverheadScissorCarrier pos={[-6, 1.9, 0]} color="#F8FAFC" variant="sedan" phase={0.2} />
    {/* Station 3 (X = +6): Interior Seats & Doors + Overhead Scissor Carrier AT X1 */}
    <OverheadScissorCarrier pos={[6, 1.9, 0]} color="#00C8FF" variant="suv" phase={1.4} />
    {/* Station 4 (X = +18): Completed AT R1 with Fitted Wheels & Powered-On LED Lights! */}
    <CarModel3D position={[18, 0.52, 0]} rotation={[0, Math.PI / 2, 0]} color="#DC2626" variant="coupe" scale={0.9} headlightsOn />

    {/* 4 Assembly Robots Mounting Wheels, Seats & Windshields */}
    <MultiAxisRobot pos={[-12, 0.2, -5.6]} rotY={Math.PI / 2} phase={0.4} palette="red" scale={0.92} />
    <MultiAxisRobot pos={[0, 0.2, -5.6]} rotY={Math.PI / 2} phase={1.6} palette="blue" scale={0.92} />
    <MultiAxisRobot pos={[12, 0.2, -5.6]} rotY={Math.PI / 2} phase={2.7} palette="orange" scale={0.92} />
    <MultiAxisRobot pos={[18, 0.2, 5.4]} rotY={-Math.PI / 2} phase={3.3} palette="blue" scale={0.92} />

    {/* 5 Animated Assembly Technicians Facing Each Station! */}
    <DetailedFactoryWorker pos={[-18, 0.2, 4.4]} rotY={Math.PI} mode="operate" helmetColor="#FACC15" uniform="navy" phase={0.1} />
    <DetailedFactoryWorker pos={[-6, 0.2, 4.4]} rotY={Math.PI} mode="operate" helmetColor="#FACC15" uniform="cyan" phase={0.9} />
    <DetailedFactoryWorker pos={[6, 0.2, 4.4]} rotY={Math.PI} mode="inspect" helmetColor="#38BDF8" uniform="navy" phase={1.7} />
    <DetailedFactoryWorker pos={[14, 0.2, 4.4]} rotY={Math.PI} mode="tablet" helmetColor="#FACC15" uniform="cyan" phase={2.5} />
    <DetailedFactoryWorker pos={[-2, 0.2, 8.6]} rotY={Math.PI / 2} mode="patrol" patrolSpan={10} helmetColor="#FFFFFF" uniform="navy" phase={0.4} />

    <IndustrialConsole
      pos={[-22, 0.2, 8.4]}
      rotY={0.25}
      title="LẮP RÁP TỔNG THỂ EV"
      lines={['4 Trạm đồng bộ Pin-Động cơ', 'Nhịp chuyền: 52 giây / xe', 'Tự động hóa: 92% Robot']}
      accent="#00D4FF"
      badge={{ text: 'DÂY CHUYỀN ĐANG CHẠY', bg: '#38E8FF' }}
    />
  </group>
);

/**
 * =========================================================================
 * WORKSHOP 7: XƯỞNG KIỂM TRA CHẤT LƯỢNG (QC)
 * Sweeping Green Laser Geometry Arch, Rolling Dyno Test Bed,
 * Live PASS/FAIL Status Display Board & QC Engineers!
 * =========================================================================
 */
const SweepingQcLaserArch: React.FC<{ pos: [number, number, number] }> = ({ pos }) => {
  const beamRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!beamRef.current || document.hidden) return;
    beamRef.current.position.x = Math.sin(clock.elapsedTime * 2.1) * 3.1;
  });
  return (
    <group position={pos}>
      <mesh position={[0, 2.3, -2.8]} material={_graphite}>
        <boxGeometry args={[1.1, 4.6, 0.45]} />
      </mesh>
      <mesh position={[0, 2.3, 2.8]} material={_graphite}>
        <boxGeometry args={[1.1, 4.6, 0.45]} />
      </mesh>
      <mesh position={[0, 4.45, 0]} material={_emeraldMat}>
        <boxGeometry args={[1.2, 0.45, 6.2]} />
      </mesh>
      <mesh ref={beamRef} position={[0, 2.2, 0]}>
        <boxGeometry args={[0.12, 3.8, 5.1]} />
        <meshBasicMaterial color="#22C55E" transparent opacity={0.28} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const QualityControlWorkshopInterior: React.FC<{ night: boolean }> = ({ night }) => (
  <group name="workshop-7-qc-interior">
    <CeilingLightRow width={44} height={10.8} depth={18} accent="#22C55E" />
    {/* Station 1: 3D Optical Laser Alignment Arch */}
    <SweepingQcLaserArch pos={[-10, 0.2, 0]} />
    <CarModel3D position={[-10, 0.3, 0]} rotation={[0, Math.PI / 2, 0]} color="#00C8FF" variant="coupe" scale={0.9} headlightsOn />

    {/* Station 2: Roller Chassis Dynamometer & EV Brake Test Bay */}
    <group position={[8, 0.2, 0]}>
      <mesh position={[0, 0.14, 0]} material={_gunmetal}>
        <boxGeometry args={[6.4, 0.28, 3.4]} />
      </mesh>
      {[-1.5, 1.5].map((rx) => (
        <mesh key={rx} position={[rx, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]} material={_safetyYellow}>
          <cylinderGeometry args={[0.24, 0.24, 2.7, 12]} />
        </mesh>
      ))}
      <CarModel3D position={[0, 0.28, 0]} rotation={[0, Math.PI / 2, 0]} color="#F8FAFC" variant="suv" scale={0.9} headlightsOn={night || true} />
    </group>

    {/* Giant Live QC Result Console Showing ĐẠT / KHÔNG ĐẠT */}
    <IndustrialConsole
      pos={[-1, 0.2, -5.8]}
      rotY={0}
      title="KIỂM ĐỊNH CHẤT LƯỢNG QC"
      lines={['Pin 800V & Động cơ: ĐẠT', 'Khung gầm & Phanh: 99/100', 'Trạng thái: ĐẠT / KHÔNG ĐẠT']}
      accent="#22C55E"
      badge={{ text: '✓ KẾT QUẢ: ĐẠT CHUẨN', bg: '#22C55E' }}
    />
    <IndustrialConsole
      pos={[15.5, 0.2, 4.6]}
      rotY={-0.6}
      title="CHẠY THỬ DYNO & BMS"
      lines={['Tốc độ thử: 120 km/h OK', 'Cách điện cao áp: ĐẠT', 'Sẵn sàng nhập Kho Thành phẩm']}
      accent="#38BDF8"
      badge={{ text: 'XUẤT XƯỞNG OK', bg: '#38E8FF' }}
    />

    <DetailedFactoryWorker pos={[-10, 0.2, 4.6]} rotY={Math.PI} mode="tablet" helmetColor="#22C55E" uniform="white" phase={0.3} />
    <DetailedFactoryWorker pos={[8, 0.2, 4.6]} rotY={Math.PI} mode="inspect" helmetColor="#22C55E" uniform="white" phase={1.5} />
    <DetailedFactoryWorker pos={[-1, 0.2, -4.2]} rotY={Math.PI} mode="operate" helmetColor="#FFFFFF" uniform="cyan" phase={2.4} />
  </group>
);

/**
 * =========================================================================
 * WORKSHOP 8: KHO THÀNH PHẨM VÀ KHU XUẤT XƯỞNG
 * Organized Rows of AT S1, AT X1, AT R1, AT M1, AT T1 + Live SQLite Counter Board!
 * =========================================================================
 */
export const FinishedWarehouseInterior: React.FC<{
  warehouseUnits: LiveFactoryUnit[];
  night: boolean;
}> = ({ warehouseUnits, night }) => {
  const displayFleet = useMemo(() => {
    const base = [
      { id: 'f-s1', label: 'AT S1', color: '#64748B', variant: 'sedan' as ProceduralCarVariant },
      { id: 'f-x1', label: 'AT X1', color: '#00C8FF', variant: 'suv' as ProceduralCarVariant },
      { id: 'f-r1', label: 'AT R1', color: '#DC2626', variant: 'coupe' as ProceduralCarVariant },
      { id: 'f-m1', label: 'AT M1', color: '#CBD5E1', variant: 'mpv' as ProceduralCarVariant },
      { id: 'f-t1', label: 'AT T1', color: '#141923', variant: 'pickup' as ProceduralCarVariant }
    ];
    if (warehouseUnits.length === 0) {
      return [...base, { id: 'f-s1b', label: 'AT S1', color: '#F8FAFC', variant: 'sedan' as ProceduralCarVariant }, { id: 'f-x1b', label: 'AT X1', color: '#D4AF37', variant: 'suv' as ProceduralCarVariant }, { id: 'f-r1b', label: 'AT R1', color: '#0284C7', variant: 'coupe' as ProceduralCarVariant }];
    }
    const live = warehouseUnits.slice(0, 8).map((u) => ({
      id: u.id,
      label: u.modelName,
      color: u.colorHex,
      variant: mapModelToVariant(u.modelName)
    }));
    // Ensure all 5 flagship silhouettes are showcased neatly alongside live SQLite units
    while (live.length < 8) {
      const b = base[live.length % base.length];
      live.push({ ...b, id: `pad-${live.length}` });
    }
    return live;
  }, [warehouseUnits]);

  const liveCount = Math.max(warehouseUnits.length, 5);

  return (
    <group name="workshop-8-finished-warehouse-interior">
      <CeilingLightRow width={54} height={11.0} depth={20} accent="#F59E0B" />
      {/* Painted Parking Bays for 8 Completed EVs (2 neat rows of 4!) */}
      {displayFleet.map((car, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const x = -18 + col * 10.5;
        const z = row === 0 ? -4.2 : 3.8;
        return (
          <group key={car.id} position={[x, 0.22, z]}>
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[6.4, 3.6]} />
              <meshStandardMaterial color="#1E293B" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.02, 1.82]} rotation={[-Math.PI / 2, 0, 0]} material={_ledCyanMat}>
              <planeGeometry args={[5.8, 0.08]} />
            </mesh>
            <CarModel3D position={[0, 0.04, 0]} rotation={[0, Math.PI / 2, 0]} color={car.color} variant={car.variant} scale={0.86} headlightsOn={night} />
            <Text position={[0, 0.04, 2.25]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.55} color="#FDE68A" anchorX="center" fontWeight="bold">
              {car.label}
            </Text>
          </group>
        );
      })}

      {/* Live Inventory Counter Console synced to SQLite warehouse count */}
      <IndustrialConsole
        pos={[22.0, 0.2, 0]}
        rotY={-Math.PI / 2}
        title="KHO THÀNH PHẨM EV"
        lines={[`Xe sẵn sàng xuất kho: ${liveCount} xe`, 'Dòng xe: S1 · X1 · R1 · M1 · T1', 'Đợi xe tải AT Carrier nhận xe']}
        accent="#F59E0B"
        badge={{ text: 'SẴN SÀNG XUẤT XƯỞNG', bg: '#FBBF24' }}
      />
      <DetailedFactoryWorker pos={[19.5, 0.2, 0]} rotY={Math.PI / 2} mode="tablet" helmetColor="#F59E0B" uniform="navy" phase={0.4} />
      <DetailedFactoryWorker pos={[-22.5, 0.2, 5.4]} rotY={Math.PI / 2} mode="patrol" patrolSpan={5} helmetColor="#FACC15" uniform="cyan" phase={1.8} />
    </group>
  );
};
