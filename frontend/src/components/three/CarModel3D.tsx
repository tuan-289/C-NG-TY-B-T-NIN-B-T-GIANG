import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

export type ProceduralCarVariant = 'sedan' | 'coupe' | 'suv' | 'offroad' | 'mpv' | 'pickup' | 'taxi';

interface CarModel3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  scale?: number;
  variant?: ProceduralCarVariant;
  detail?: 'high' | 'low'; // 'low' = lightweight traffic/lot LOD (9 draw calls, 0 RoundedBox, 0 PhysicalMat!)
  rotateSlowly?: boolean;
  headlightsOn?: boolean;
  showInterior?: boolean;
  driverDoorOpen?: number; // 0 = closed, 1 = open (~58 deg) for VIP boarding animation
  showDriverInside?: boolean; // Renders seated VIP driver behind steering wheel
  onClick?: () => void;
}

// === MODULE-LEVEL SHARED GEOMETRIES & CACHED MATERIALS (massive draw-call & VRAM savings!) ===
const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
const sharedTireGeo = new THREE.CylinderGeometry(1, 1, 0.26, 14);
const sharedTireLowGeo = new THREE.CylinderGeometry(1, 1, 0.28, 8);
const sharedRimGeo = new THREE.CylinderGeometry(0.66, 0.66, 0.04, 12);
const sharedBadgeGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.03, 6);

const sharedDarkMat = new THREE.MeshStandardMaterial({ color: '#090D14', roughness: 0.72, metalness: 0.32 });
const sharedTireMat = new THREE.MeshStandardMaterial({ color: '#0B0F17', roughness: 0.85 });
const sharedRimMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.94, roughness: 0.14 });
const sharedGlassMat = new THREE.MeshPhysicalMaterial({ color: '#0A1628', metalness: 0.45, roughness: 0.06, clearcoat: 0.9, transparent: true, opacity: 0.62 });
const sharedGlassLowMat = new THREE.MeshStandardMaterial({ color: '#102138', metalness: 0.55, roughness: 0.14 });
const sharedChromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.94, roughness: 0.14 });
const sharedGoldBadgeMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', emissive: '#D4AF37', emissiveIntensity: 0.45, metalness: 0.95, roughness: 0.12 });
const sharedEvCyanBarMat = new THREE.MeshStandardMaterial({ color: '#00E5FF', emissive: '#00D4FF', emissiveIntensity: 2.0 });
const sharedSeatMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65 });
const sharedScreenMat = new THREE.MeshBasicMaterial({ color: '#38E8FF' });
const sharedHeadOnMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFBEB', emissiveIntensity: 3.0 });
const sharedHeadOffMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#BAE6FD', emissiveIntensity: 0.9 });
const sharedTailOnMat = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 2.6 });
const sharedTailOffMat = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 1.0 });
const sharedTaxiSignMat = new THREE.MeshStandardMaterial({ color: '#FEF9C3', emissive: '#FACC15', emissiveIntensity: 1.6 });

const _physPaintCache = new Map<string, THREE.MeshPhysicalMaterial>();
const _stdPaintCache = new Map<string, THREE.MeshStandardMaterial>();

function getHighPaintMat(color: string, isTaxi: boolean): THREE.MeshPhysicalMaterial {
  const key = `${color}_${isTaxi ? 1 : 0}`;
  let m = _physPaintCache.get(key);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color,
      metalness: isTaxi ? 0.35 : 0.8,
      roughness: isTaxi ? 0.32 : 0.15,
      clearcoat: 1,
      clearcoatRoughness: 0.05
    });
    _physPaintCache.set(key, m);
  }
  return m;
}

function getStdPaintMat(color: string, isTaxi: boolean): THREE.MeshStandardMaterial {
  const key = `${color}_${isTaxi ? 1 : 0}`;
  let m = _stdPaintCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      metalness: isTaxi ? 0.35 : 0.72,
      roughness: isTaxi ? 0.34 : 0.22
    });
    _stdPaintCache.set(key, m);
  }
  return m;
}

/** Mounted ONLY when rotateSlowly=true so 75+ static/traffic cars register ZERO useFrame callbacks! */
const SlowSpinGroup: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current && !document.hidden) {
      ref.current.rotation.y += Math.min(delta, 0.05) * 0.35;
    }
  });
  return <group ref={ref}>{children}</group>;
};

/**
 * Pure BEV Sculpted AT MOTORS Vehicle Renderer with Dual-Tier LOD ('high' Showroom/VIP vs 'low' Street/Parking).
 */
export const CarModel3D: React.FC<CarModel3DProps> = React.memo(({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  color = '#090D14',
  scale = 1,
  variant = 'suv',
  detail = 'high',
  rotateSlowly = false,
  headlightsOn = false,
  showInterior = true,
  driverDoorOpen = 0,
  showDriverInside = false,
  onClick
}) => {
  const isTaxi = variant === 'taxi';
  const isPickup = variant === 'pickup' || variant === 'offroad';
  const isMpv = variant === 'mpv';
  const isCoupe = variant === 'coupe';
  const isSuv = variant === 'suv';

  const wheelRadius = isPickup ? 0.39 : isSuv ? 0.35 : isMpv ? 0.33 : isCoupe ? 0.30 : 0.31;
  const bodyW = isPickup ? 1.98 : isMpv ? 1.96 : isSuv ? 1.90 : isCoupe ? 1.94 : 1.84;
  const bodyH = isPickup ? 0.72 : isMpv ? 0.76 : isSuv ? 0.68 : isCoupe ? 0.44 : 0.54;
  const bodyL = isPickup ? 4.86 : isMpv ? 4.72 : isSuv ? 4.46 : isCoupe ? 4.40 : 4.46;
  const bodyY = wheelRadius + bodyH / 2 + (isPickup ? 0.09 : isCoupe ? -0.02 : 0.02);

  const cabinH = isPickup ? 0.68 : isMpv ? 0.76 : isSuv ? 0.62 : isCoupe ? 0.42 : 0.50;
  const cabinL = isPickup ? 1.95 : isMpv ? 3.45 : isSuv ? 2.55 : isCoupe ? 1.82 : 2.15;
  const cabinZ = isPickup ? 0.32 : isMpv ? -0.18 : isSuv ? -0.26 : isCoupe ? -0.22 : -0.20;
  const cabinY = bodyY + bodyH / 2 + cabinH / 2 - 0.06;

  const paintColor = isTaxi ? '#FACC15' : color;
  const stdPaintMat = useMemo(() => getStdPaintMat(paintColor, isTaxi), [paintColor, isTaxi]);
  const highPaintMat = useMemo(
    () => (detail === 'high' ? getHighPaintMat(paintColor, isTaxi) : null),
    [detail, paintColor, isTaxi]
  );

  const wheelPositions = useMemo<[number, number, number][]>(
    () => [
      [-bodyW / 2 + 0.08, wheelRadius, bodyL * 0.31],
      [bodyW / 2 - 0.08, wheelRadius, bodyL * 0.31],
      [-bodyW / 2 + 0.08, wheelRadius, -bodyL * 0.31],
      [bodyW / 2 - 0.08, wheelRadius, -bodyL * 0.31]
    ],
    [bodyW, wheelRadius, bodyL]
  );

  // === ULTRA-FAST TRAFFIC / PARKING LOT LOD (9 draw calls, shared geometries & cached materials!) ===
  if (detail === 'low') {
    const lowBody = (
      <>
        {/* Main sculpted EV body shell */}
        <mesh position={[0, bodyY, 0]} scale={[bodyW, bodyH, bodyL]} geometry={sharedBoxGeo} material={stdPaintMat} />
        {/* Dark smoked glass greenhouse cabin */}
        <mesh
          position={[0, cabinY, cabinZ]}
          scale={[bodyW - 0.24, cabinH, cabinL]}
          geometry={sharedBoxGeo}
          material={sharedGlassLowMat}
        />
        {/* Front LED headlight + cyan signature bar */}
        <mesh
          position={[0, bodyY + 0.08, bodyL / 2 + 0.02]}
          scale={[bodyW * 0.86, 0.11, 0.05]}
          geometry={sharedBoxGeo}
          material={headlightsOn ? sharedHeadOnMat : sharedEvCyanBarMat}
        />
        {/* Full-width red LED taillight bar */}
        <mesh
          position={[0, bodyY + 0.1, -bodyL / 2 - 0.02]}
          scale={[bodyW * 0.88, 0.09, 0.05]}
          geometry={sharedBoxGeo}
          material={headlightsOn ? sharedTailOnMat : sharedTailOffMat}
        />
        {/* Taxi roof beacon when taxi */}
        {isTaxi && (
          <mesh
            position={[0, cabinY + cabinH / 2 + 0.11, cabinZ]}
            scale={[0.56, 0.15, 0.28]}
            geometry={sharedBoxGeo}
            material={sharedTaxiSignMat}
          />
        )}
        {/* 4 shared low-poly tires */}
        {wheelPositions.map((wp, idx) => (
          <mesh
            key={idx}
            position={wp}
            rotation={[0, 0, Math.PI / 2]}
            scale={[wheelRadius, 1, wheelRadius]}
            geometry={sharedTireLowGeo}
            material={sharedTireMat}
          />
        ))}
      </>
    );

    return (
      <group
        position={position}
        rotation={rotation}
        scale={scale}
        onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      >
        {rotateSlowly ? <SlowSpinGroup>{lowBody}</SlowSpinGroup> : lowBody}
      </group>
    );
  }

  // === HIGH-DETAIL SHOWROOM & VIP HERO CAR MODEL (100% full fidelity, cached materials!) ===
  const highBody = (
    <>
      <mesh position={[0, wheelRadius + 0.03, 0]} scale={[bodyW - 0.14, 0.13, bodyL - 0.34]} geometry={sharedBoxGeo} material={sharedDarkMat} />

      <RoundedBox
        args={[bodyW, bodyH, bodyL]}
        radius={isPickup ? 0.10 : isMpv ? 0.15 : 0.18}
        smoothness={2}
        position={[0, bodyY, 0]}
        material={highPaintMat!}
        castShadow
        receiveShadow
      />

      <mesh position={[0, bodyY + bodyH / 2 + 0.01, bodyL * 0.30]} scale={[bodyW - 0.34, 0.06, bodyL * 0.30]} geometry={sharedBoxGeo} material={stdPaintMat} />

      {isCoupe && (
        <group position={[0, bodyY + bodyH / 2 + 0.16, -bodyL / 2 + 0.28]}>
          <mesh scale={[bodyW - 0.14, 0.06, 0.32]} geometry={sharedBoxGeo} material={sharedDarkMat} />
          <mesh position={[0, 0.035, 0]} scale={[bodyW - 0.4, 0.02, 0.06]} geometry={sharedBoxGeo} material={sharedEvCyanBarMat} />
        </group>
      )}

      {isPickup && (
        <group position={[0, bodyY + bodyH / 2 + 0.06, -bodyL * 0.27]}>
          <mesh scale={[bodyW - 0.26, 0.12, bodyL * 0.36]} geometry={sharedBoxGeo} material={sharedDarkMat} />
          <mesh position={[0, 0.18, -bodyL * 0.17]} scale={[bodyW - 0.36, 0.04, 0.06]} geometry={sharedBoxGeo} material={sharedEvCyanBarMat} />
        </group>
      )}

      <RoundedBox
        args={[bodyW - 0.22, cabinH, cabinL]}
        radius={isPickup ? 0.08 : isMpv ? 0.13 : 0.15}
        smoothness={2}
        position={[0, cabinY, cabinZ]}
        material={sharedGlassMat}
      />

      {showInterior && (
        <group position={[0, cabinY - 0.08, cabinZ]}>
          {[-0.36, 0.36].map((sx) => (
            <mesh key={sx} position={[sx, 0, -0.08]} scale={[0.42, 0.28, 0.38]} geometry={sharedBoxGeo} material={sharedSeatMat} />
          ))}
          <mesh position={[-0.34, 0.08, 0.45]} rotation={[0.4, 0, 0]} material={sharedChromeMat}>
            <torusGeometry args={[0.12, 0.02, 6, 10]} />
          </mesh>
          <mesh position={[0, 0.1, 0.48]} scale={[0.38, 0.16, 0.03]} geometry={sharedBoxGeo} material={sharedScreenMat} />
          {showDriverInside && (
            <group position={[-0.34, -0.02, -0.04]}>
              <mesh position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.16, 0.14, 0.34, 8]} />
                <meshStandardMaterial color="#18202C" roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.34, 0.02]}>
                <sphereGeometry args={[0.125, 10, 10]} />
                <meshStandardMaterial color="#F2C7A0" roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.39, 0.0]}>
                <sphereGeometry args={[0.13, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                <meshStandardMaterial color="#1B1918" roughness={0.65} />
              </mesh>
              <mesh position={[-0.14, 0.12, 0.24]} rotation={[1.25, 0, 0]}>
                <capsuleGeometry args={[0.036, 0.26, 4, 6]} />
                <meshStandardMaterial color="#18202C" roughness={0.45} />
              </mesh>
              <mesh position={[0.14, 0.12, 0.24]} rotation={[1.25, 0, 0]}>
                <capsuleGeometry args={[0.036, 0.26, 4, 6]} />
                <meshStandardMaterial color="#18202C" roughness={0.45} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {driverDoorOpen > 0.01 && (
        <group position={[-bodyW / 2 - 0.01, bodyY, cabinZ + cabinL * 0.36]} rotation={[0, -driverDoorOpen * 1.02, 0]}>
          <mesh position={[0, 0, -0.58]} scale={[0.09, bodyH * 0.88, 1.16]} geometry={sharedBoxGeo} material={highPaintMat!} />
          <mesh position={[0.02, bodyH * 0.45 + cabinH * 0.36, -0.56]} scale={[0.04, cabinH * 0.72, 1.02]} geometry={sharedBoxGeo} material={sharedGlassMat} />
          <mesh position={[-0.05, 0.12, -0.92]} scale={[0.03, 0.045, 0.16]} geometry={sharedBoxGeo} material={sharedChromeMat} />
        </group>
      )}

      <mesh position={[0, cabinY + cabinH / 2 + 0.01, cabinZ - (isCoupe ? 0.06 : 0)]} scale={[bodyW - 0.42, 0.055, cabinL - 0.42]} geometry={sharedBoxGeo} material={stdPaintMat} />

      {[-bodyW / 2 - 0.05, bodyW / 2 + 0.05].map((mx) => (
        <mesh key={mx} position={[mx, bodyY + bodyH / 2 + 0.12, cabinZ + cabinL * 0.26]} scale={[0.16, 0.09, 0.12]} geometry={sharedBoxGeo} material={sharedDarkMat} />
      ))}

      <mesh position={[0, bodyY - 0.06, bodyL / 2 + 0.01]} scale={[bodyW * 0.72, 0.2, 0.05]} geometry={sharedBoxGeo} material={sharedDarkMat} />
      <mesh position={[0, bodyY + 0.11, bodyL / 2 + 0.018]} scale={[bodyW * 0.86, 0.055, 0.04]} geometry={sharedBoxGeo} material={sharedEvCyanBarMat} />
      <mesh position={[0, bodyY + 0.04, bodyL / 2 + 0.025]} rotation={[Math.PI / 2, 0, 0]} geometry={sharedBadgeGeo} material={sharedGoldBadgeMat} />
      <mesh position={[0, bodyY + 0.08, -bodyL / 2 - 0.025]} rotation={[Math.PI / 2, 0, 0]} geometry={sharedBadgeGeo} material={sharedGoldBadgeMat} />

      {[-bodyW * 0.34, bodyW * 0.34].map((hx) => (
        <mesh key={`h-${hx}`} position={[hx, bodyY + 0.06, bodyL / 2 + 0.018]} scale={[0.38, 0.09, 0.05]} geometry={sharedBoxGeo} material={headlightsOn ? sharedHeadOnMat : sharedHeadOffMat} />
      ))}

      <mesh position={[0, bodyY + 0.1, -bodyL / 2 - 0.016]} scale={[bodyW * 0.88, 0.075, 0.045]} geometry={sharedBoxGeo} material={headlightsOn ? sharedTailOnMat : sharedTailOffMat} />

      {isTaxi && (
        <mesh position={[0, cabinY + cabinH / 2 + 0.11, cabinZ]} scale={[0.56, 0.15, 0.28]} geometry={sharedBoxGeo} material={sharedTaxiSignMat} />
      )}

      {wheelPositions.map((wp, idx) => (
        <group key={idx} position={wp} rotation={[0, 0, Math.PI / 2]}>
          <mesh geometry={sharedTireGeo} material={sharedTireMat} scale={[wheelRadius, 1, wheelRadius]} />
          <mesh geometry={sharedRimGeo} material={sharedRimMat} position={[0, wp[0] > 0 ? 0.125 : -0.125, 0]} scale={[wheelRadius, 1, wheelRadius]} />
        </group>
      ))}
    </>
  );

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
    >
      {rotateSlowly ? <SlowSpinGroup>{highBody}</SlowSpinGroup> : highBody}
    </group>
  );
});
