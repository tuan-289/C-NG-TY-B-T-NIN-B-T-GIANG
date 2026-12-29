import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Employee, VipBirthdayPhase, VipJourneyRecord, VipJourneyStage } from '../../types';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { VIP_CAR_INITIAL_ROTY, VIP_CAR_PODIUM_WORLD, VIP_STAGE_CENTER } from './VipDeliveryStage3D';
import { CartoonComedyIncident3D, VipComedyPhase } from './CartoonComedyIncident3D';
import { vipAudioEngine, VipSpeakerId } from '../../utils/VipAudioEngine';

export type { VipComedyPhase };

export interface VipLiveTrackState {
  active: boolean;
  stage: VipJourneyStage;
  vipPos: THREE.Vector3;
  vipRotY: number;
  salesPos: THREE.Vector3;
  salesRotY: number;
  carPos: THREE.Vector3;
  carRotY: number;
  carSpeed: number;
  tourCarPos: THREE.Vector3;
  stageCenter: THREE.Vector3;
  vipInsideCar: boolean;
  driveProgress: number; // 0..1
  subPhase: string;
  comedyPhase: VipComedyPhase;
  comedyElapsed: number; // seconds since warning started (explosion = 1.4s)
  incidentPos: THREE.Vector3;
}

export function createInitialVipTrackState(): VipLiveTrackState {
  return {
    active: false,
    stage: 'idle',
    vipPos: new THREE.Vector3(-92, 0.06, 87.5),
    vipRotY: Math.PI,
    salesPos: new THREE.Vector3(-86, 0.28, 16.5),
    salesRotY: 0,
    carPos: new THREE.Vector3(...VIP_CAR_PODIUM_WORLD),
    carRotY: VIP_CAR_INITIAL_ROTY,
    carSpeed: 0,
    tourCarPos: new THREE.Vector3(-86.0, 0.28, 12.2),
    stageCenter: new THREE.Vector3(...VIP_STAGE_CENTER),
    vipInsideCar: false,
    driveProgress: 0,
    subPhase: 'idle',
    comedyPhase: 'none',
    comedyElapsed: 0,
    incidentPos: new THREE.Vector3(36, 0.05, 101.2)
  };
}

export function mapCarModelToVariant(carModel?: string | null): ProceduralCarVariant {
  const s = (carModel || '').toUpperCase();
  if (s.includes('R1') || s.includes('COUPE') || s.includes('COUPÉ')) return 'coupe';
  if (s.includes('S1') || s.includes('SEDAN')) return 'sedan';
  if (s.includes('M1') || s.includes('MPV')) return 'mpv';
  if (s.includes('T1') || s.includes('PICKUP')) return 'pickup';
  return 'suv';
}

interface VipCustomerJourney3DProps {
  journey: VipJourneyRecord | null;
  salesEmployee: Employee | null;
  night: boolean;
  speakingSpeaker: VipSpeakerId | null;
  birthdayPhase: VipBirthdayPhase;
  birthdayPhaseElapsed: number;
  comedyMode: boolean;
  comedyReplayActive: boolean;
  comedyReplayNonce: number;
  comedySkipped: boolean;
  trackRef: React.MutableRefObject<VipLiveTrackState>;
  onAutoAdvanceStage: (nextStage: VipJourneyStage) => void;
  onDriveAwayCompleted: () => void;
  onTourCarFocus: (modelCode: string) => void;
  onVipDoorOpenChange: (open: boolean) => void;
  onVipCupHeldChange: (held: boolean) => void;
  onComedyPhaseChange: (phase: VipComedyPhase) => void;
}

// === VERIFIED COLLISION-FREE WORLD WAYPOINTS ===
const ARRIVE_PATH: Array<[number, number, number]> = [
  [-92.0, 0.06, 87.5],
  [-92.0, 0.06, 77.5],
  [-86.0, 0.06, 67.5],
  [-86.0, 0.06, 44.0],
  [-86.0, 0.06, 26.8],
  [-86.0, 0.28, 22.4],
  [-86.0, 0.28, 19.2]
];

const SHOWROOM_TOUR_STOPS: Array<{
  modelCode: string;
  carPos: [number, number, number];
  vipPos: [number, number, number];
  salesPos: [number, number, number];
}> = [
  { modelCode: 'AT R1', carPos: [-86.0, 0.28, 12.2], vipPos: [-86.9, 0.28, 16.5], salesPos: [-84.9, 0.28, 16.2] },
  { modelCode: 'AT S1', carPos: [-100.8, 0.28, 12.0], vipPos: [-101.6, 0.28, 16.3], salesPos: [-99.6, 0.28, 16.0] },
  { modelCode: 'AT X1', carPos: [-114.4, 0.28, 11.0], vipPos: [-114.8, 0.28, 15.5], salesPos: [-112.9, 0.28, 15.3] },
  { modelCode: 'AT M1', carPos: [-71.2, 0.28, 12.0], vipPos: [-72.0, 0.28, 16.3], salesPos: [-70.0, 0.28, 16.0] },
  { modelCode: 'AT T1', carPos: [-57.6, 0.28, 11.0], vipPos: [-58.8, 0.28, 15.5], salesPos: [-56.8, 0.28, 15.3] }
];

const DESK_WALK_VIP: Array<[number, number, number]> = [
  [-64.2, 0.28, 15.2],
  [-64.2, 0.28, 3.5],
  [-64.2, 0.28, -6.0],
  [-69.6, 0.28, -6.0]
];

const DESK_WALK_SALES: Array<[number, number, number]> = [
  [-63.0, 0.28, 14.8],
  [-63.0, 0.28, 3.5],
  [-63.0, 0.28, -4.4],
  [-69.6, 0.28, -4.4]
];

// Normal safe drive-away path smoothly off the Expanded Stage West Ramp & out HQ East Exit Gate!
const DRIVE_AWAY_PATH: Array<[number, number, number]> = [
  [-52.7, 0.30, 68.2],
  [-57.8, 0.24, 71.4],
  [-63.2, 0.08, 73.4],
  [-72.0, 0.05, 74.5],
  [-75.5, 0.05, 77.5],
  [-75.5, 0.05, 81.5], // HQ East Exit Gate
  [-75.5, 0.05, 92.8],
  [-68.0, 0.05, 100.8], // Merging onto Main City Boulevard Eastbound Right Lane
  [-24.0, 0.05, 101.2],
  [40.0, 0.05, 101.2],
  [135.0, 0.05, 101.2],
  [255.0, 0.05, 101.2]
];

// Comedy Incident path: smoothly exits Expanded Stage West Ramp & HQ Gate onto City Boulevard [36, 0.05, 101.2]!
const COMEDY_CRUISE_PATH: Array<[number, number, number]> = [
  [-52.7, 0.30, 68.2],
  [-57.8, 0.24, 71.4],
  [-63.2, 0.08, 73.4],
  [-72.0, 0.05, 74.5],
  [-75.5, 0.05, 77.5],
  [-75.5, 0.05, 81.5], // Exits HQ Gate cleanly
  [-75.5, 0.05, 93.2],
  [-68.0, 0.05, 101.2], // Turns onto Main City Boulevard
  [-20.0, 0.05, 101.2], // Cruising well away from Headquarters
  [36.0, 0.05, 101.2]   // Open City Boulevard comedy incident spot (111m outside HQ exit!)
];

function samplePolyline(
  pts: Array<[number, number, number]>,
  tNorm: number,
  outPos: THREE.Vector3
): { rotY: number; segmentIndex: number } {
  if (pts.length < 2) {
    outPos.set(pts[0][0], pts[0][1], pts[0][2]);
    return { rotY: 0, segmentIndex: 0 };
  }
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const dz = pts[i + 1][2] - pts[i][2];
    const d = Math.hypot(dx, dy, dz);
    segLens.push(d);
    total += d;
  }
  const clamped = Math.max(0, Math.min(1, tNorm));
  let dist = clamped * total;
  for (let i = 0; i < segLens.length; i++) {
    const len = segLens[i] || 0.0001;
    if (dist <= len || i === segLens.length - 1) {
      const u = Math.max(0, Math.min(1, dist / len));
      const a = pts[i];
      const b = pts[i + 1];
      outPos.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
      const rotY = Math.atan2(b[0] - a[0], b[2] - a[2]);
      return { rotY, segmentIndex: i };
    }
    dist -= len;
  }
  const last = pts[pts.length - 1];
  outPos.set(last[0], last[1], last[2]);
  return { rotY: 0, segmentIndex: pts.length - 2 };
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

type CharacterAction =
  | 'idle'
  | 'walk'
  | 'talk'
  | 'inspect'
  | 'point'
  | 'sit_idle'
  | 'sit_drink'
  | 'sit_sign'
  | 'sit_type'
  | 'give_key'
  | 'receive_key'
  | 'open_door'
  | 'wave'
  | 'blow_candles'
  | 'cheer'
  | 'photo_pose';

interface ArticulatedPersonProps {
  groupRef: React.RefObject<THREE.Group>;
  nameLabel: string;
  badgeStyle: 'vip' | 'sales';
  suitColor: string;
  shirtColor: string;
  tieColor: string;
  pantsColor: string;
  hairColor: string;
  actionRef: React.MutableRefObject<CharacterAction>;
  speaking: boolean;
  showCup: boolean;
  showPen: boolean;
  showKey: boolean;
  visible: boolean;
  scale?: number;
}

const ArticulatedLuxuryPerson: React.FC<ArticulatedPersonProps> = ({
  groupRef,
  nameLabel,
  badgeStyle,
  suitColor,
  shirtColor,
  tieColor,
  pantsColor,
  hairColor,
  actionRef,
  speaking,
  showCup,
  showPen,
  showKey,
  visible,
  scale = 1.0
}) => {
  const pelvisRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const walkPhaseRef = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    if (!visible || document.hidden) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const act = actionRef.current;

    const isWalking = act === 'walk';
    const isSitting = act === 'sit_idle' || act === 'sit_drink' || act === 'sit_sign' || act === 'sit_type';

    // Crisp brisk natural human stride synced to faster walk speed!
    if (isWalking) walkPhaseRef.current += dt * 10.2;
    const wp = walkPhaseRef.current;

    if (pelvisRef.current) {
      const targetY = isSitting ? 0.50 : isWalking ? 0.82 + Math.abs(Math.sin(wp)) * 0.036 : 0.82;
      pelvisRef.current.position.y = THREE.MathUtils.lerp(pelvisRef.current.position.y, targetY, 0.22);
    }

    if (leftLegRef.current && rightLegRef.current && leftShinRef.current && rightShinRef.current) {
      if (isSitting) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -1.45, 0.22);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -1.45, 0.22);
        leftShinRef.current.rotation.x = THREE.MathUtils.lerp(leftShinRef.current.rotation.x, 1.42, 0.22);
        rightShinRef.current.rotation.x = THREE.MathUtils.lerp(rightShinRef.current.rotation.x, 1.42, 0.22);
      } else if (isWalking) {
        const sw = Math.sin(wp) * 0.56;
        leftLegRef.current.rotation.x = sw;
        rightLegRef.current.rotation.x = -sw;
        leftShinRef.current.rotation.x = Math.max(0, -sw * 0.65);
        rightShinRef.current.rotation.x = Math.max(0, sw * 0.65);
      } else {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.2);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.2);
        leftShinRef.current.rotation.x = THREE.MathUtils.lerp(leftShinRef.current.rotation.x, 0, 0.2);
        rightShinRef.current.rotation.x = THREE.MathUtils.lerp(rightShinRef.current.rotation.x, 0, 0.2);
      }
    }

    if (torsoRef.current) {
      const targetLean =
        act === 'blow_candles'
          ? 0.34
          : act === 'sit_sign'
          ? 0.24
          : act === 'sit_type'
          ? 0.14
          : act === 'inspect'
          ? 0.08
          : isWalking
          ? 0.05
          : 0.0;
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, targetLean, 0.18);
    }

    if (leftArmRef.current && rightArmRef.current && rightForearmRef.current) {
      let lRx = 0.05;
      let lRz = -0.06;
      let rRx = 0.05;
      let rRy = 0;
      let rRz = 0.06;
      let rfRx = -0.1;

      if (isWalking) {
        lRx = -Math.sin(wp) * 0.46;
        rRx = Math.sin(wp) * 0.46;
        rfRx = -0.22;
      } else if (act === 'sit_drink') {
        const cycle = (Math.sin(t * 2.2 - 0.4) + 1) * 0.5;
        const lift = THREE.MathUtils.smoothstep(cycle, 0.22, 0.78);
        lRx = -0.45;
        rRx = -0.55 - lift * 0.85;
        rRy = -0.15 - lift * 0.22;
        rfRx = -0.35 - lift * 0.82;
      } else if (act === 'sit_sign') {
        lRx = -0.68;
        rRx = -0.78 + Math.sin(t * 8.5) * 0.05;
        rRy = -0.22 + Math.cos(t * 6.5) * 0.14;
        rfRx = -0.52;
      } else if (act === 'sit_type') {
        lRx = -0.66 + Math.sin(t * 9.0) * 0.04;
        rRx = -0.66 + Math.cos(t * 9.4) * 0.04;
        rfRx = -0.58;
      } else if (act === 'sit_idle') {
        lRx = -0.52;
        rRx = -0.52 + (speaking ? Math.sin(t * 4.2) * 0.12 : 0);
        rfRx = -0.45;
      } else if (act === 'point') {
        lRx = -0.12;
        rRx = -1.18 + Math.sin(t * 2.8) * 0.08;
        rRy = 0.12;
        rfRx = -0.15;
      } else if (act === 'inspect') {
        lRx = -0.18;
        rRx = -0.45 + Math.sin(t * 2.1) * 0.08;
        rfRx = -0.85;
      } else if (act === 'give_key') {
        lRx = -0.15;
        rRx = -1.12;
        rRy = -0.12;
        rfRx = -0.25;
      } else if (act === 'receive_key') {
        lRx = -0.25;
        rRx = -1.18 + Math.sin(t * 3.0) * 0.08;
        rRy = -0.15;
        rfRx = -0.42;
      } else if (act === 'open_door') {
        rRx = -1.05;
        rfRx = -0.25;
      } else if (act === 'blow_candles') {
        lRx = -0.35;
        lRz = -0.14;
        rRx = -0.35;
        rRz = 0.14;
        rfRx = -0.38;
      } else if (act === 'cheer') {
        lRx = -2.32 + Math.sin(t * 7.2) * 0.2;
        lRz = -0.25;
        rRx = -2.32 + Math.cos(t * 7.2) * 0.2;
        rRz = 0.25;
        rfRx = -0.16;
      } else if (act === 'photo_pose') {
        lRx = -0.15;
        lRz = -0.1;
        rRx = -2.18 + Math.sin(t * 3.6) * 0.14;
        rRz = 0.32;
        rfRx = -0.18;
      } else if (act === 'wave') {
        lRx = 0.05;
        rRx = -2.35;
        rRz = 0.32 + Math.sin(t * 9.0) * 0.28;
        rfRx = -0.18;
      } else if (act === 'talk' || speaking) {
        lRx = -0.24 + Math.sin(t * 3.4) * 0.12;
        rRx = -0.42 + Math.cos(t * 4.0) * 0.16;
        rfRx = -0.52;
      }

      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, lRx, 0.2);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, lRz, 0.2);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rRx, 0.2);
      rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, rRy, 0.2);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, rRz, 0.2);
      rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, rfRx, 0.2);
    }

    if (headRef.current) {
      let hRx = speaking ? Math.sin(t * 4.8) * 0.06 : Math.sin(t * 1.6) * 0.025;
      let hRy = act === 'inspect' ? Math.sin(t * 1.4) * 0.24 : speaking ? Math.sin(t * 2.2) * 0.06 : 0;
      if (act === 'blow_candles') {
        hRx = 0.22 + Math.sin(t * 6.5) * 0.05;
        hRy = Math.sin(t * 3.8) * 0.28; // Sweeps breath smoothly across the candles!
      } else if (act === 'sit_drink') {
        const cycle = (Math.sin(t * 2.2 - 0.4) + 1) * 0.5;
        hRx = -THREE.MathUtils.smoothstep(cycle, 0.32, 0.8) * 0.18;
      } else if (act === 'sit_sign') {
        hRx = 0.26;
      }
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, hRx, 0.18);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, hRy, 0.18);
    }

    if (mouthRef.current) {
      mouthRef.current.scale.y =
        speaking
          ? 0.55 + Math.abs(Math.sin(t * 16)) * 1.5
          : act === 'blow_candles'
          ? 0.85
          : act === 'photo_pose'
          ? 0.45
          : 0.25;
    }
  });

  if (!visible) return null;

  return (
    <group ref={groupRef} scale={scale}>
      <group ref={pelvisRef} position={[0, 0.82, 0]}>
        <group ref={leftLegRef} position={[-0.105, 0, 0]}>
          <mesh position={[0, -0.20, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.28, 6, 10]} />
            <meshStandardMaterial color={pantsColor} roughness={0.62} />
          </mesh>
          <group ref={leftShinRef} position={[0, -0.40, 0]}>
            <mesh position={[0, -0.19, 0]} castShadow>
              <capsuleGeometry args={[0.060, 0.28, 6, 10]} />
              <meshStandardMaterial color={pantsColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.38, 0.05]}>
              <boxGeometry args={[0.105, 0.085, 0.24]} />
              <meshStandardMaterial color="#111318" roughness={0.28} metalness={0.18} />
            </mesh>
          </group>
        </group>

        <group ref={rightLegRef} position={[0.105, 0, 0]}>
          <mesh position={[0, -0.20, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.28, 6, 10]} />
            <meshStandardMaterial color={pantsColor} roughness={0.62} />
          </mesh>
          <group ref={rightShinRef} position={[0, -0.40, 0]}>
            <mesh position={[0, -0.19, 0]} castShadow>
              <capsuleGeometry args={[0.060, 0.28, 6, 10]} />
              <meshStandardMaterial color={pantsColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.38, 0.05]}>
              <boxGeometry args={[0.105, 0.085, 0.24]} />
              <meshStandardMaterial color="#111318" roughness={0.28} metalness={0.18} />
            </mesh>
          </group>
        </group>

        <group ref={torsoRef} position={[0, 0.04, 0]}>
          <mesh position={[0, 0.27, 0]} castShadow>
            <cylinderGeometry args={[0.215, 0.175, 0.54, 14]} />
            <meshStandardMaterial color={suitColor} roughness={0.42} metalness={0.14} />
          </mesh>
          <mesh position={[0, 0.36, 0.148]}>
            <boxGeometry args={[0.14, 0.30, 0.06]} />
            <meshStandardMaterial color={shirtColor} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.32, 0.18]}>
            <boxGeometry args={[0.044, 0.27, 0.022]} />
            <meshStandardMaterial color={tieColor} roughness={0.32} metalness={0.38} />
          </mesh>
          {badgeStyle === 'vip' && (
            <mesh position={[0.11, 0.38, 0.172]}>
              <boxGeometry args={[0.055, 0.022, 0.02]} />
              <meshStandardMaterial color="#FDE68A" emissive="#D4AF37" emissiveIntensity={0.35} />
            </mesh>
          )}

          <group ref={leftArmRef} position={[-0.245, 0.49, 0]}>
            <mesh position={[0, -0.23, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.38, 6, 10]} />
              <meshStandardMaterial color={suitColor} roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.46, 0]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial color="#F2C7A0" roughness={0.48} />
            </mesh>
          </group>

          <group ref={rightArmRef} position={[0.245, 0.49, 0]}>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.20, 6, 10]} />
              <meshStandardMaterial color={suitColor} roughness={0.45} />
            </mesh>
            <group ref={rightForearmRef} position={[0, -0.26, 0]}>
              <mesh position={[0, -0.11, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.16, 6, 10]} />
                <meshStandardMaterial color={suitColor} roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.22, 0]}>
                <sphereGeometry args={[0.050, 8, 8]} />
                <meshStandardMaterial color="#F2C7A0" roughness={0.48} />
              </mesh>

              {showCup && (
                <group position={[0, -0.24, 0.075]} rotation={[0.18, 0, 0]}>
                  <mesh>
                    <cylinderGeometry args={[0.045, 0.036, 0.11, 12]} />
                    <meshPhysicalMaterial color="#E0F2FE" transparent opacity={0.62} roughness={0.08} clearcoat={1} />
                  </mesh>
                  <mesh position={[0, -0.012, 0]}>
                    <cylinderGeometry args={[0.039, 0.033, 0.072, 10]} />
                    <meshStandardMaterial color="#7DD3FC" transparent opacity={0.78} />
                  </mesh>
                </group>
              )}

              {showPen && (
                <group position={[0, -0.23, 0.07]} rotation={[0.85, 0, -0.2]}>
                  <mesh>
                    <cylinderGeometry args={[0.008, 0.006, 0.19, 8]} />
                    <meshStandardMaterial color="#111827" metalness={0.78} roughness={0.22} />
                  </mesh>
                  <mesh position={[0, 0.05, 0]}>
                    <cylinderGeometry args={[0.010, 0.010, 0.025, 8]} />
                    <meshStandardMaterial color="#D4AF37" metalness={0.95} roughness={0.14} />
                  </mesh>
                </group>
              )}

              {showKey && (
                <group position={[0, -0.23, 0.09]}>
                  <mesh>
                    <boxGeometry args={[0.075, 0.03, 0.135]} />
                    <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.18} />
                  </mesh>
                  <mesh position={[0, 0.018, 0]}>
                    <boxGeometry args={[0.048, 0.008, 0.068]} />
                    <meshStandardMaterial color="#00E5FF" emissive="#00D4FF" emissiveIntensity={2.8} toneMapped={false} />
                  </mesh>
                  <mesh position={[0, 0, -0.085]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.025, 0.006, 6, 12]} />
                    <meshStandardMaterial color="#D4AF37" metalness={0.95} roughness={0.15} />
                  </mesh>
                </group>
              )}
            </group>
          </group>

          <group ref={headRef} position={[0, 0.70, 0]}>
            <mesh position={[0, -0.11, 0]}>
              <cylinderGeometry args={[0.058, 0.066, 0.10, 10]} />
              <meshStandardMaterial color="#F2C7A0" roughness={0.48} />
            </mesh>
            <mesh castShadow>
              <sphereGeometry args={[0.146, 16, 16]} />
              <meshStandardMaterial color="#F2C7A0" roughness={0.46} />
            </mesh>
            <mesh position={[0, 0.048, -0.018]}>
              <sphereGeometry args={[0.153, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial color={hairColor} roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.015, -0.05]}>
              <boxGeometry args={[0.26, 0.12, 0.18]} />
              <meshStandardMaterial color={hairColor} roughness={0.68} />
            </mesh>
            {[-0.048, 0.048].map((ex) => (
              <React.Fragment key={ex}>
                <mesh position={[ex, 0.016, 0.134]}>
                  <sphereGeometry args={[0.015, 6, 6]} />
                  <meshStandardMaterial color="#0F172A" />
                </mesh>
                <mesh position={[ex, 0.044, 0.132]}>
                  <boxGeometry args={[0.036, 0.009, 0.01]} />
                  <meshStandardMaterial color={hairColor} />
                </mesh>
              </React.Fragment>
            ))}
            <mesh ref={mouthRef} position={[0, -0.056, 0.135]}>
              <boxGeometry args={[0.048, 0.018, 0.015]} />
              <meshStandardMaterial color="#9F1239" />
            </mesh>
          </group>
        </group>

        <Html position={[0, 1.24, 0]} center distanceFactor={22} zIndexRange={[15, 0]}>
          <div
            className={`whitespace-nowrap rounded-full border px-3 py-0.5 text-[10px] font-extrabold tracking-wide shadow-xl backdrop-blur-md ${
              badgeStyle === 'vip'
                ? 'border-[#D4AF37] bg-gradient-to-r from-[#07111F]/95 via-[#132544]/95 to-[#07111F]/95 text-[#FDE68A] shadow-[0_0_16px_rgba(212,175,55,0.45)]'
                : 'border-cyan-400/75 bg-[#07111F]/92 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
            }`}
          >
            {speaking ? '🔊 ' : ''}
            {nameLabel}
          </div>
        </Html>
      </group>
    </group>
  );
};

export const VipCustomerJourney3D: React.FC<VipCustomerJourney3DProps> = ({
  journey,
  salesEmployee,
  night,
  speakingSpeaker,
  birthdayPhase,
  birthdayPhaseElapsed,
  comedyMode,
  comedyReplayActive,
  comedyReplayNonce,
  comedySkipped,
  trackRef,
  onAutoAdvanceStage,
  onDriveAwayCompleted,
  onTourCarFocus,
  onVipDoorOpenChange,
  onVipCupHeldChange,
  onComedyPhaseChange
}) => {
  const vipGroupRef = useRef<THREE.Group>(null);
  const salesGroupRef = useRef<THREE.Group>(null);
  const carGroupRef = useRef<THREE.Group>(null);

  const vipActionRef = useRef<CharacterAction>('idle');
  const salesActionRef = useRef<CharacterAction>('idle');

  const stageElapsedRef = useRef(0);
  const autoAdvancedForStageRef = useRef<string>('');
  const lastTourModelRef = useRef<string>('');
  const doorOpenLastRef = useRef(false);
  const cupHeldLastRef = useRef(false);
  const evStartedRef = useRef(false);
  const lastComedyPhaseRef = useRef<VipComedyPhase>('none');

  const [driverDoorOpen, setDriverDoorOpen] = useState(0);
  const [vipInsideCar, setVipInsideCar] = useState(false);
  const [vipProps, setVipProps] = useState({ cup: false, pen: false, key: false });
  const [salesHasKey, setSalesHasKey] = useState(false);
  const [comedyPhase, setComedyPhase] = useState<VipComedyPhase>('none');
  const [incidentElapsed, setIncidentElapsed] = useState(0);

  const rawStage: VipJourneyStage = journey?.stage || 'idle';
  const birthdayReplayActive = !comedyReplayActive && rawStage === 'completed' && birthdayPhase !== 'inactive';
  const stage: VipJourneyStage = birthdayReplayActive ? 'ceremony_fireworks' : rawStage;
  const paused = Boolean(journey?.paused);

  // Comedy sequence runs during real `driving_away` (if comedyMode ON & not skipped) OR during isolated Replay!
  const isComedyRun = (stage === 'driving_away' && comedyMode && !comedySkipped) || comedyReplayActive;
  const isActive = Boolean((journey && stage !== 'idle' && stage !== 'completed') || comedyReplayActive || birthdayReplayActive);

  const vipPosRef = useRef(new THREE.Vector3(-92, 0.06, 87.5));
  const vipRotRef = useRef(Math.PI);
  const salesPosRef = useRef(new THREE.Vector3(-86, 0.28, 13.4));
  const salesRotRef = useRef(0);
  const carPosRef = useRef(new THREE.Vector3(...VIP_CAR_PODIUM_WORLD));
  const carRotRef = useRef(VIP_CAR_INITIAL_ROTY);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  const publishComedyPhase = (next: VipComedyPhase) => {
    if (lastComedyPhaseRef.current !== next) {
      lastComedyPhaseRef.current = next;
      setComedyPhase(next);
      onComedyPhaseChange(next);
    }
  };

  // Reset comedy timer cleanly whenever replay is triggered
  useEffect(() => {
    if (comedyReplayActive) {
      stageElapsedRef.current = 0;
      autoAdvancedForStageRef.current = '';
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;
      salesPosRef.current.set(-52.4, 0.24, 70.6);
      setVipInsideCar(true);
      setDriverDoorOpen(0);
      setIncidentElapsed(0);
      publishComedyPhase('cruise');
    }
  }, [comedyReplayActive, comedyReplayNonce]);

  // Reset stage clock & props cleanly whenever stage changes
  useEffect(() => {
    if (comedyReplayActive) return;
    stageElapsedRef.current = 0;
    autoAdvancedForStageRef.current = '';
    evStartedRef.current = false;

    if (stage !== 'driving_away') {
      setIncidentElapsed(0);
      publishComedyPhase('none');
    }

    if (stage === 'idle' || stage === 'arriving') {
      vipPosRef.current.set(-92.0, 0.06, 87.5);
      vipRotRef.current = Math.PI;
      salesPosRef.current.set(-86.0, 0.28, 13.4);
      salesRotRef.current = 0;
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;
      setDriverDoorOpen(0);
      setVipInsideCar(false);
      setVipProps({ cup: false, pen: false, key: false });
      setSalesHasKey(false);
    } else if (stage === 'greeting') {
      vipPosRef.current.set(-86.0, 0.28, 19.2);
      vipRotRef.current = Math.PI;
      salesPosRef.current.set(-86.0, 0.28, 17.0);
      salesRotRef.current = 0;
      setVipProps({ cup: false, pen: false, key: false });
    } else if (stage === 'consulting' || stage === 'selecting_car') {
      setVipProps({ cup: false, pen: false, key: false });
    } else if (stage === 'drinking_and_drafting') {
      vipPosRef.current.set(-69.6, 0.28, -6.0);
      vipRotRef.current = 0;
      salesPosRef.current.set(-69.6, 0.28, -4.4);
      salesRotRef.current = Math.PI;
      setVipProps({ cup: true, pen: false, key: false });
    } else if (stage === 'signing_contract') {
      vipPosRef.current.set(-69.6, 0.28, -6.0);
      vipRotRef.current = 0;
      salesPosRef.current.set(-69.6, 0.28, -4.4);
      salesRotRef.current = Math.PI;
      setVipProps({ cup: false, pen: true, key: false });
    } else if (stage === 'payment') {
      vipPosRef.current.set(-69.6, 0.28, -6.0);
      vipRotRef.current = 0;
      salesPosRef.current.set(-69.6, 0.28, -4.4);
      salesRotRef.current = Math.PI;
      setVipProps({ cup: false, pen: false, key: false });
    } else if (stage === 'preparing_delivery') {
      vipPosRef.current.set(-48.7, 0.28, 76.6);
      vipRotRef.current = Math.PI;
      salesPosRef.current.set(-51.6, 0.28, 74.8);
      salesRotRef.current = 0.85;
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;
      setDriverDoorOpen(0);
      setVipInsideCar(false);
      setVipProps({ cup: false, pen: false, key: false });
      setSalesHasKey(false);
    } else if (stage === 'ceremony_fireworks') {
      vipPosRef.current.set(-48.7, 0.28, 76.8);
      vipRotRef.current = Math.PI;
      salesPosRef.current.set(-51.8, 0.28, 74.4);
      salesRotRef.current = 0.9;
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;
      setDriverDoorOpen(0);
      setVipInsideCar(false);
      setVipProps({ cup: false, pen: false, key: false });
      setSalesHasKey(false);
    } else if (stage === 'receiving_car') {
      vipPosRef.current.set(-51.6, 0.28, 71.2);
      salesPosRef.current.set(-50.2, 0.28, 72.0);
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;
      setDriverDoorOpen(0);
      setVipInsideCar(false);
      setSalesHasKey(false);
      setVipProps({ cup: false, pen: false, key: true });
    } else if (stage === 'driving_away') {
      setVipInsideCar(true);
      setDriverDoorOpen(0);
      setVipProps({ cup: false, pen: false, key: false });
      setSalesHasKey(false);
      salesPosRef.current.set(-50.6, 0.28, 73.2);
      salesRotRef.current = -1.4;
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;
      setIncidentElapsed(0);
      publishComedyPhase(comedyMode && !comedySkipped ? 'cruise' : 'none');
    } else if (stage === 'completed') {
      setVipInsideCar(true);
      setDriverDoorOpen(0);
      setVipProps({ cup: false, pen: false, key: false });
      setSalesHasKey(false);
    }

    const cupNow = stage === 'drinking_and_drafting';
    if (cupHeldLastRef.current !== cupNow) {
      cupHeldLastRef.current = cupNow;
      onVipCupHeldChange(cupNow);
    }
    if (stage !== 'arriving' && doorOpenLastRef.current) {
      doorOpenLastRef.current = false;
      onVipDoorOpenChange(false);
    }
  }, [stage, comedyReplayActive, onVipCupHeldChange, onVipDoorOpenChange]);

  useFrame(({ clock }, rawDelta) => {
    if (document.hidden) return;
    const dt = paused ? 0 : Math.min(rawDelta, 0.05);

    if (!isActive) {
      trackRef.current.active = false;
      trackRef.current.stage = stage;
      trackRef.current.comedyPhase = 'none';
      return;
    }

    stageElapsedRef.current += dt;
    const t = stageElapsedRef.current;

    let carSpeed = 0;
    let subPhase = stage as string;
    let driveProg = 0;
    let curComedyElapsed = 0;

    // =========================================================================
    // SPECIAL COMEDY MODE DRIVE-OUT & STAGED CARTOON INCIDENT (OUTSIDE COMPANY!)
    // Runs on `driving_away` when Comedy Mode ON, OR during standalone Replay!
    // =========================================================================
    if (isComedyRun) {
      // 0.0..5.2s: Smooth drive out HQ Exit Gate onto City Boulevard -> [36, 0.05, 101.2]
      // 5.2..6.6s: Warning glitch & comical car wobble (incidentElapsed 0..1.4s)
      // 6.6..9.1s: Cartoon Explosion + Destroyed EV + Surprised Hop/Tip-over/Poof! (incidentElapsed 1.4..3.9s)
      // 9.1..13.5s: Wide Panorama + Giant Comedic Banner + Punchline Voice! (incidentElapsed 3.9..8.3s)
      // 13.5..17.5s: Grand Zoom-Out + NGUYỄN ANH TUẤN MOTORS Logo Outro! (incidentElapsed 8.3..12.3s)
      const cruiseDur = 5.2;

      if (t < cruiseDur) {
        publishComedyPhase('cruise');
        const rawU = t / cruiseDur;
        const easedU = rawU < 0.14 ? (rawU * rawU) / 0.14 : rawU;
        driveProg = easedU * 0.55;
        const prevX = carPosRef.current.x;
        const prevZ = carPosRef.current.z;
        const { rotY } = samplePolyline(COMEDY_CRUISE_PATH, easedU, tmpVec);
        carPosRef.current.copy(tmpVec);
        carRotRef.current = lerpAngle(carRotRef.current, rotY, 0.16);
        carSpeed = dt > 0 ? Math.hypot(carPosRef.current.x - prevX, carPosRef.current.z - prevZ) / dt : 0;
        subPhase = easedU < 0.45 ? 'exiting_gate' : 'city_boulevard';
      } else {
        // Car is stopped cleanly out on City Boulevard at [36, 0.05, 101.2] facing East (PI / 2)
        curComedyElapsed = t - cruiseDur;
        setIncidentElapsed(curComedyElapsed);
        carPosRef.current.set(36.0, 0.05, 101.2);
        carRotRef.current = Math.PI / 2;
        driveProg = 0.6;

        if (curComedyElapsed < 1.4) {
          publishComedyPhase('warning');
          // Playful cartoon hiccup/wobble on the boulevard right before pop!
          carPosRef.current.x = 36.0 + Math.sin(clock.elapsedTime * 34) * 0.12;
          carPosRef.current.y = 0.05 + Math.abs(Math.sin(clock.elapsedTime * 22)) * 0.14;
          subPhase = 'comedy_warning';
        } else if (curComedyElapsed < 3.9) {
          publishComedyPhase('explosion');
          subPhase = 'comedy_explosion';
        } else if (curComedyElapsed < 8.4) {
          publishComedyPhase('reveal');
          subPhase = 'comedy_reveal';
        } else {
          publishComedyPhase('outro');
          subPhase = 'comedy_outro';
          if (
            curComedyElapsed >= 10.6 &&
            !comedyReplayActive &&
            stage === 'driving_away' &&
            autoAdvancedForStageRef.current !== 'comedy_done'
          ) {
            autoAdvancedForStageRef.current = 'comedy_done';
            onDriveAwayCompleted();
          }
        }
      }

      vipPosRef.current.copy(carPosRef.current);
      vipRotRef.current = carRotRef.current;
      salesRotRef.current = lerpAngle(
        salesRotRef.current,
        Math.atan2(carPosRef.current.x - salesPosRef.current.x, carPosRef.current.z - salesPosRef.current.z),
        0.14
      );
      salesActionRef.current = 'wave';
    }

    // =========================================================================
    // STAGE 1: ARRIVING (Snappy 6.8s walk through open HQ Gate & sliding doors!)
    // =========================================================================
    else if (stage === 'arriving') {
      const duration = 6.8;
      const u = Math.min(1, t / duration);
      const { rotY } = samplePolyline(ARRIVE_PATH, u, tmpVec);
      vipPosRef.current.copy(tmpVec);
      vipRotRef.current = lerpAngle(vipRotRef.current, rotY, 0.18);
      vipActionRef.current = u < 0.99 ? 'walk' : 'idle';

      const nearDoor = vipPosRef.current.z < 30.5 && vipPosRef.current.z > 19.6;
      if (doorOpenLastRef.current !== nearDoor) {
        doorOpenLastRef.current = nearDoor;
        onVipDoorOpenChange(nearDoor);
      }

      const su = Math.min(1, Math.max(0, (t - 2.0) / 2.4));
      salesPosRef.current.set(-86.0, 0.28, 13.4 + su * 3.6);
      salesRotRef.current = lerpAngle(
        salesRotRef.current,
        Math.atan2(vipPosRef.current.x - salesPosRef.current.x, vipPosRef.current.z - salesPosRef.current.z),
        0.18
      );
      salesActionRef.current = su > 0.02 && su < 0.98 ? 'walk' : 'idle';
      subPhase = vipPosRef.current.z > 32 ? 'gate_walk' : 'entering_showroom';

      if (u >= 1 && autoAdvancedForStageRef.current !== 'arriving') {
        autoAdvancedForStageRef.current = 'arriving';
        onAutoAdvanceStage('greeting');
      }
    }

    // =========================================================================
    // STAGE 2: GREETING
    // =========================================================================
    else if (stage === 'greeting') {
      vipPosRef.current.lerp(tmpVec.set(-86.0, 0.28, 19.2), 0.2);
      salesPosRef.current.lerp(tmpVec.set(-86.0, 0.28, 17.0), 0.2);
      vipRotRef.current = lerpAngle(
        vipRotRef.current,
        Math.atan2(salesPosRef.current.x - vipPosRef.current.x, salesPosRef.current.z - vipPosRef.current.z),
        0.2
      );
      salesRotRef.current = lerpAngle(
        salesRotRef.current,
        Math.atan2(vipPosRef.current.x - salesPosRef.current.x, vipPosRef.current.z - salesPosRef.current.z),
        0.2
      );
      vipActionRef.current = speakingSpeaker === 'vip' ? 'talk' : 'idle';
      salesActionRef.current = speakingSpeaker === 'sales' ? 'talk' : 'idle';
      subPhase = 'greeting_face_to_face';
    }

    // =========================================================================
    // STAGE 3 & 4: CONSULTING & SELECTING CAR (Brisk 3.4s per EV showcase stop!)
    // =========================================================================
    else if (stage === 'consulting' || stage === 'selecting_car') {
      const stopDuration = 3.4;
      const idx = Math.floor(t / stopDuration) % SHOWROOM_TOUR_STOPS.length;
      const stop = SHOWROOM_TOUR_STOPS[idx];
      trackRef.current.tourCarPos.set(...stop.carPos);

      if (lastTourModelRef.current !== stop.modelCode) {
        lastTourModelRef.current = stop.modelCode;
        onTourCarFocus(stop.modelCode);
      }

      const targetVip = tmpVec.set(...stop.vipPos);
      const distVip = vipPosRef.current.distanceTo(targetVip);
      if (distVip > 0.18) {
        const moveStep = Math.min(distVip, dt * 5.4);
        const dirX = (targetVip.x - vipPosRef.current.x) / distVip;
        const dirZ = (targetVip.z - vipPosRef.current.z) / distVip;
        vipPosRef.current.x += dirX * moveStep;
        vipPosRef.current.z += dirZ * moveStep;
        vipRotRef.current = lerpAngle(vipRotRef.current, Math.atan2(dirX, dirZ), 0.2);
        vipActionRef.current = 'walk';
      } else {
        const lookX = speakingSpeaker === 'sales' ? salesPosRef.current.x : stop.carPos[0];
        const lookZ = speakingSpeaker === 'sales' ? salesPosRef.current.z : stop.carPos[2];
        vipRotRef.current = lerpAngle(
          vipRotRef.current,
          Math.atan2(lookX - vipPosRef.current.x, lookZ - vipPosRef.current.z),
          0.16
        );
        vipActionRef.current = speakingSpeaker === 'vip' ? 'talk' : 'inspect';
      }

      const sx = stop.salesPos[0];
      const sz = stop.salesPos[2];
      const distSales = Math.hypot(sx - salesPosRef.current.x, sz - salesPosRef.current.z);
      if (distSales > 0.18) {
        const moveStep = Math.min(distSales, dt * 5.6);
        const dirX = (sx - salesPosRef.current.x) / distSales;
        const dirZ = (sz - salesPosRef.current.z) / distSales;
        salesPosRef.current.x += dirX * moveStep;
        salesPosRef.current.z += dirZ * moveStep;
        salesRotRef.current = lerpAngle(salesRotRef.current, Math.atan2(dirX, dirZ), 0.2);
        salesActionRef.current = 'walk';
      } else {
        const lookX = speakingSpeaker === 'sales' ? vipPosRef.current.x * 0.65 + stop.carPos[0] * 0.35 : vipPosRef.current.x;
        const lookZ = speakingSpeaker === 'sales' ? vipPosRef.current.z * 0.65 + stop.carPos[2] * 0.35 : vipPosRef.current.z;
        salesRotRef.current = lerpAngle(
          salesRotRef.current,
          Math.atan2(lookX - salesPosRef.current.x, lookZ - salesPosRef.current.z),
          0.18
        );
        salesActionRef.current = speakingSpeaker === 'sales' ? 'point' : 'idle';
      }
      subPhase = stage === 'selecting_car' ? 'selecting_car' : `tour_${stop.modelCode}`;
    }

    // =========================================================================
    // STAGE 5: WALKING TO DESK (Snappy 3.4s brisk walk!)
    // =========================================================================
    else if (stage === 'walking_to_desk') {
      const duration = 3.4;
      const u = Math.min(1, t / duration);
      const vp = samplePolyline(DESK_WALK_VIP, u, tmpVec);
      vipPosRef.current.copy(tmpVec);
      vipRotRef.current = lerpAngle(vipRotRef.current, u < 0.96 ? vp.rotY : 0, 0.2);
      vipActionRef.current = u < 0.96 ? 'walk' : 'sit_idle';

      const sTmp = new THREE.Vector3();
      const sp = samplePolyline(DESK_WALK_SALES, Math.min(1, u * 1.05), sTmp);
      salesPosRef.current.copy(sTmp);
      salesRotRef.current = lerpAngle(salesRotRef.current, u < 0.93 ? sp.rotY : Math.PI, 0.2);
      salesActionRef.current = u < 0.93 ? 'walk' : 'sit_idle';
      subPhase = 'walking_to_desk';

      if (u >= 1 && autoAdvancedForStageRef.current !== 'walking_to_desk') {
        autoAdvancedForStageRef.current = 'walking_to_desk';
        onAutoAdvanceStage('drinking_and_drafting');
      }
    }

    // =========================================================================
    // STAGE 6, 7, 8: DRINKING, SIGNING, PAYMENT AT VIP DESK
    // =========================================================================
    else if (stage === 'drinking_and_drafting') {
      vipPosRef.current.set(-69.6, 0.28, -6.0);
      vipRotRef.current = lerpAngle(vipRotRef.current, 0, 0.22);
      salesPosRef.current.set(-69.6, 0.28, -4.4);
      salesRotRef.current = lerpAngle(salesRotRef.current, Math.PI, 0.22);
      vipActionRef.current = 'sit_drink';
      salesActionRef.current = speakingSpeaker === 'sales' ? 'sit_idle' : 'sit_type';
      subPhase = 'drinking_and_drafting';
    } else if (stage === 'signing_contract') {
      vipPosRef.current.set(-69.6, 0.28, -6.0);
      vipRotRef.current = lerpAngle(vipRotRef.current, 0, 0.22);
      salesPosRef.current.set(-69.6, 0.28, -4.4);
      salesRotRef.current = lerpAngle(salesRotRef.current, Math.PI, 0.22);
      vipActionRef.current = 'sit_sign';
      salesActionRef.current = 'sit_idle';
      subPhase = 'signing_contract';
    } else if (stage === 'payment') {
      vipPosRef.current.set(-69.6, 0.28, -6.0);
      vipRotRef.current = lerpAngle(vipRotRef.current, 0, 0.22);
      salesPosRef.current.set(-69.6, 0.28, -4.4);
      salesRotRef.current = lerpAngle(salesRotRef.current, Math.PI, 0.22);
      vipActionRef.current = 'sit_idle';
      salesActionRef.current = 'sit_type';
      subPhase = 'payment';
    }

    // =========================================================================
    // STAGE 9 & 10: PREPARING DELIVERY & GRAND VIP BIRTHDAY CELEBRATION GALA!
    // =========================================================================
    else if (stage === 'preparing_delivery') {
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;
      vipPosRef.current.lerp(tmpVec.set(-48.7, 0.28, 76.4), 0.16);
      vipRotRef.current = lerpAngle(vipRotRef.current, Math.PI, 0.16);
      salesPosRef.current.lerp(tmpVec.set(-51.6, 0.28, 74.6), 0.16);
      salesRotRef.current = lerpAngle(salesRotRef.current, 0.85, 0.16);
      vipActionRef.current = 'idle';
      salesActionRef.current = speakingSpeaker === 'sales' ? 'talk' : 'point';
      subPhase = 'preparing_delivery';
    } else if (stage === 'ceremony_fireworks') {
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;

      // Exact target positions & orientations for Thầy Lê Trung Hiếu across all 7 Birthday Gala phases!
      // Stage center = [-48.5, 0.04, 69.8]
      let targetVipX = -48.7;
      let targetVipZ = 72.8;
      let targetVipYaw = Math.PI;
      let nextVipAct: CharacterAction = 'idle';

      let targetSalesX = -52.2;
      let targetSalesZ = 73.2;
      let targetSalesYaw = 1.05;
      let nextSalesAct: CharacterAction = 'cheer';

      if (birthdayPhase === 'entrance') {
        // Walks grandly down the illuminated Red Carpet onto center stage!
        targetVipX = -48.7;
        targetVipZ = 72.8;
        targetVipYaw = Math.PI;
        nextVipAct = 'wave';
      } else if (birthdayPhase === 'cake_bring') {
        // Watches happily as Hoàng Việt Anh brings the 3-tier lit birthday cake to the table [-46.3, 0.28, 72.2]!
        targetVipX = -48.5;
        targetVipZ = 72.9;
        targetVipYaw = Math.atan2(-46.3 - targetVipX, 72.2 - targetVipZ);
        nextVipAct = 'idle';
      } else if (birthdayPhase === 'cake_blow') {
        // Steps directly in front of cake table [-46.3, 0.28, 72.2] -> leans forward to blow out all 9 candles!
        targetVipX = -46.3;
        targetVipZ = 73.65;
        targetVipYaw = Math.PI;
        nextVipAct = birthdayPhaseElapsed >= 1.25 && birthdayPhaseElapsed < 3.65 ? 'blow_candles' : 'cheer';
      } else if (birthdayPhase === 'chairman_speech') {
        // Stands center stage facing Chủ tịch Nguyễn Anh Tuấn at [-46.7, 0.28, 70.7]!
        targetVipX = -48.7;
        targetVipZ = 72.8;
        targetVipYaw = Math.atan2(-46.7 - targetVipX, 70.7 - targetVipZ);
        nextVipAct = speakingSpeaker === 'vip' ? 'talk' : 'idle';
      } else if (birthdayPhase === 'special_gift') {
        // Steps toward EV turntable podium [-52.7, 68.2] & receives glowing smart key from Chủ tịch [-49.4, 71.1]!
        targetVipX = -50.6;
        targetVipZ = 71.9;
        targetVipYaw = Math.atan2(-49.4 - targetVipX, 71.1 - targetVipZ);
        nextVipAct = 'receive_key';
        if (birthdayPhaseElapsed > 2.0 && !vipProps.key) {
          setVipProps({ cup: false, pen: false, key: true });
        }
      } else if (birthdayPhase === 'mu_tribute') {
        // Turns joyfully toward Mai Danh Đức [-46.7, 70.9] cheering with the MU stadium lights!
        targetVipX = -48.7;
        targetVipZ = 72.8;
        targetVipYaw = Math.atan2(-46.7 - targetVipX, 70.9 - targetVipZ);
        nextVipAct = 'cheer';
      } else if (birthdayPhase === 'party_finale') {
        // Poses center stage right beside Chủ tịch Nguyễn Anh Tuấn facing South toward the tripod photographer!
        targetVipX = -48.6;
        targetVipZ = 72.0;
        targetVipYaw = 0;
        nextVipAct = 'photo_pose';
        targetSalesX = -50.7;
        targetSalesZ = 71.8;
        targetSalesYaw = 0;
        nextSalesAct = 'photo_pose';
      }

      // Smooth human walking transition between birthday beats (never teleports or freezes!)
      const dVip = Math.hypot(targetVipX - vipPosRef.current.x, targetVipZ - vipPosRef.current.z);
      if (dVip > 0.14 && dt > 0) {
        const step = Math.min(dVip, dt * 3.8);
        const dirX = (targetVipX - vipPosRef.current.x) / dVip;
        const dirZ = (targetVipZ - vipPosRef.current.z) / dVip;
        vipPosRef.current.x += dirX * step;
        vipPosRef.current.y = 0.28;
        vipPosRef.current.z += dirZ * step;
        vipRotRef.current = lerpAngle(vipRotRef.current, Math.atan2(dirX, dirZ), 0.2);
        vipActionRef.current = 'walk';
      } else {
        vipPosRef.current.set(targetVipX, 0.28, targetVipZ);
        vipRotRef.current = lerpAngle(vipRotRef.current, targetVipYaw, 0.18);
        vipActionRef.current = nextVipAct;
      }

      const dSales = Math.hypot(targetSalesX - salesPosRef.current.x, targetSalesZ - salesPosRef.current.z);
      if (dSales > 0.14 && dt > 0) {
        const step = Math.min(dSales, dt * 3.8);
        const dirX = (targetSalesX - salesPosRef.current.x) / dSales;
        const dirZ = (targetSalesZ - salesPosRef.current.z) / dSales;
        salesPosRef.current.x += dirX * step;
        salesPosRef.current.y = 0.28;
        salesPosRef.current.z += dirZ * step;
        salesRotRef.current = lerpAngle(salesRotRef.current, Math.atan2(dirX, dirZ), 0.2);
        salesActionRef.current = 'walk';
      } else {
        salesPosRef.current.set(targetSalesX, 0.28, targetSalesZ);
        salesRotRef.current = lerpAngle(salesRotRef.current, targetSalesYaw, 0.18);
        salesActionRef.current = nextSalesAct;
      }
      subPhase = `birthday_${birthdayPhase}`;
    }

    // =========================================================================
    // STAGE 11: RECEIVING CAR (Walk to driver door on EV turntable -> Open -> Board!)
    // =========================================================================
    else if (stage === 'receiving_car') {
      carPosRef.current.set(...VIP_CAR_PODIUM_WORLD);
      carRotRef.current = VIP_CAR_INITIAL_ROTY;

      if (t < 1.2) {
        vipPosRef.current.lerp(tmpVec.set(-51.6, 0.28, 70.8), 0.2);
        salesPosRef.current.lerp(tmpVec.set(-50.2, 0.28, 72.0), 0.2);
        vipRotRef.current = lerpAngle(vipRotRef.current, Math.atan2(-52.7 - vipPosRef.current.x, 68.2 - vipPosRef.current.z), 0.2);
        salesRotRef.current = lerpAngle(salesRotRef.current, Math.atan2(vipPosRef.current.x - salesPosRef.current.x, vipPosRef.current.z - salesPosRef.current.z), 0.2);
        vipActionRef.current = 'receive_key';
        salesActionRef.current = 'wave';
        subPhase = 'key_handover';
      } else if (t < 2.5) {
        const u = Math.min(1, (t - 1.2) / 1.3);
        vipPosRef.current.set(
          THREE.MathUtils.lerp(-51.6, -54.1, u),
          THREE.MathUtils.lerp(0.28, 0.30, u),
          THREE.MathUtils.lerp(70.8, 69.0, u)
        );
        vipRotRef.current = lerpAngle(vipRotRef.current, Math.atan2(-52.7 - vipPosRef.current.x, 68.2 - vipPosRef.current.z), 0.22);
        vipActionRef.current = u < 0.94 ? 'walk' : 'open_door';
        salesActionRef.current = 'wave';
        subPhase = 'walk_to_door';
      } else if (t < 3.4) {
        const u = Math.min(1, (t - 2.5) / 0.85);
        setDriverDoorOpen(u);
        vipActionRef.current = 'open_door';
        salesActionRef.current = 'wave';
        subPhase = 'opening_door';
      } else if (t < 4.6) {
        const u = Math.min(1, (t - 3.4) / 1.15);
        if (!vipInsideCar && u > 0.2) {
          setVipInsideCar(true);
          setVipProps({ cup: false, pen: false, key: false });
          if (!evStartedRef.current) {
            evStartedRef.current = true;
            vipAudioEngine.playEvStartSound();
          }
        }
        setDriverDoorOpen(Math.max(0, 1 - Math.max(0, (u - 0.25) / 0.75)));
        salesActionRef.current = 'wave';
        subPhase = 'boarding_car';
      } else {
        setDriverDoorOpen(0);
        setVipInsideCar(true);
        subPhase = 'engine_ready';
        if (autoAdvancedForStageRef.current !== 'receiving_car') {
          autoAdvancedForStageRef.current = 'receiving_car';
          onAutoAdvanceStage('driving_away');
        }
      }
    }

    // =========================================================================
    // STAGE 12 (NORMAL SAFE MODE): Crisp 11.5s drive out HQ Gate onto Boulevard!
    // =========================================================================
    else if (stage === 'driving_away') {
      const duration = 11.5;
      const rawU = Math.min(1, t / duration);
      const easedU = rawU < 0.14 ? (rawU * rawU) / 0.14 : rawU;
      driveProg = easedU;

      const prevX = carPosRef.current.x;
      const prevZ = carPosRef.current.z;
      const { rotY } = samplePolyline(DRIVE_AWAY_PATH, easedU, tmpVec);
      carPosRef.current.copy(tmpVec);
      carRotRef.current = lerpAngle(carRotRef.current, rotY, 0.15);
      carSpeed = dt > 0 ? Math.hypot(carPosRef.current.x - prevX, carPosRef.current.z - prevZ) / dt : 0;

      vipPosRef.current.copy(carPosRef.current);
      vipRotRef.current = carRotRef.current;

      salesRotRef.current = lerpAngle(
        salesRotRef.current,
        Math.atan2(carPosRef.current.x - salesPosRef.current.x, carPosRef.current.z - salesPosRef.current.z),
        0.15
      );
      salesActionRef.current = 'wave';
      subPhase = easedU < 0.35 ? 'exiting_gate' : easedU < 0.85 ? 'city_boulevard' : 'closing_pullback';

      if (rawU >= 1 && autoAdvancedForStageRef.current !== 'driving_away') {
        autoAdvancedForStageRef.current = 'driving_away';
        onDriveAwayCompleted();
      }
    }

    if (vipGroupRef.current) {
      vipGroupRef.current.position.copy(vipPosRef.current);
      vipGroupRef.current.rotation.y = vipRotRef.current;
    }
    if (salesGroupRef.current) {
      salesGroupRef.current.position.copy(salesPosRef.current);
      salesGroupRef.current.rotation.y = salesRotRef.current;
    }
    if (carGroupRef.current) {
      carGroupRef.current.position.copy(carPosRef.current);
      carGroupRef.current.rotation.y = carRotRef.current;
    }

    const tr = trackRef.current;
    tr.active = true;
    tr.stage = comedyReplayActive ? 'driving_away' : stage;
    tr.vipPos.copy(vipPosRef.current);
    tr.vipRotY = vipRotRef.current;
    tr.salesPos.copy(salesPosRef.current);
    tr.salesRotY = salesRotRef.current;
    tr.carPos.copy(carPosRef.current);
    tr.carRotY = carRotRef.current;
    tr.carSpeed = carSpeed;
    tr.vipInsideCar = vipInsideCar;
    tr.driveProgress = driveProg;
    tr.subPhase = subPhase;
    tr.comedyPhase = isComedyRun ? lastComedyPhaseRef.current : 'none';
    tr.comedyElapsed = curComedyElapsed;
    tr.incidentPos.set(36.0, 0.05, 101.2);
  });

  if (!isActive) return null;

  const showPurchasedCar =
    stage === 'preparing_delivery' ||
    stage === 'ceremony_fireworks' ||
    stage === 'receiving_car' ||
    stage === 'driving_away' ||
    comedyReplayActive;

  // Hide intact EV the instant cartoon explosion swaps in the wrecked cartoon EV!
  const isCarDestroyed =
    isComedyRun && (comedyPhase === 'explosion' || comedyPhase === 'reveal' || comedyPhase === 'outro');

  const carVariant = mapCarModelToVariant(journey?.carModel);
  const carColor = journey?.carHexColor || '#00C8FF';
  const salesName = salesEmployee?.name || 'Lưu Xuân Đại';

  return (
    <group name="vip-customer-journey-3d">
      {/* 1. VIP CUSTOMER NPC: LÊ TRUNG HIẾU */}
      <ArticulatedLuxuryPerson
        groupRef={vipGroupRef}
        nameLabel="★ LÊ TRUNG HIẾU – KHÁCH HÀNG VIP"
        badgeStyle="vip"
        suitColor="#172032"
        shirtColor="#FFFFFF"
        tieColor="#D4AF37"
        pantsColor="#0F172A"
        hairColor="#18181B"
        actionRef={vipActionRef}
        speaking={speakingSpeaker === 'vip'}
        showCup={vipProps.cup}
        showPen={vipProps.pen}
        showKey={vipProps.key}
        visible={!vipInsideCar && !comedyReplayActive}
        scale={1.03}
      />

      {/* 2. ACTIVE REAL SHOWROOM SALES CONSULTANT */}
      <ArticulatedLuxuryPerson
        groupRef={salesGroupRef}
        nameLabel={`${salesName} · TƯ VẤN SHOWROOM`}
        badgeStyle="sales"
        suitColor={salesEmployee?.suitColor || '#0E2439'}
        shirtColor="#F8FAFC"
        tieColor="#00C8FF"
        pantsColor="#1E293B"
        hairColor="#1E1B18"
        actionRef={salesActionRef}
        speaking={speakingSpeaker === 'sales'}
        showCup={false}
        showPen={false}
        showKey={salesHasKey}
        visible={true}
        scale={0.98}
      />

      {/* 3. EXACT PURCHASED ELECTRIC VEHICLE (Swaps seamlessly to Cartoon Wreck on Comedy Explosion!) */}
      {showPurchasedCar && !isCarDestroyed && (
        <group ref={carGroupRef} position={VIP_CAR_PODIUM_WORLD} rotation={[0, VIP_CAR_INITIAL_ROTY, 0]}>
          <CarModel3D
            color={carColor}
            variant={carVariant}
            scale={1.04}
            headlightsOn={night || stage === 'ceremony_fireworks' || stage === 'receiving_car' || stage === 'driving_away' || comedyReplayActive}
            showInterior={true}
            driverDoorOpen={driverDoorOpen}
            showDriverInside={vipInsideCar || comedyReplayActive}
          />
          {(vipInsideCar || comedyReplayActive) && comedyPhase !== 'warning' && (
            <Html position={[0, 2.35, 0]} center distanceFactor={26} zIndexRange={[15, 0]}>
              <div className="whitespace-nowrap rounded-full border border-[#D4AF37] bg-[#07111F]/95 px-3 py-1 text-[10px] font-extrabold text-[#FDE68A] shadow-[0_0_18px_rgba(212,175,55,0.5)] backdrop-blur">
                🚗 LÊ TRUNG HIẾU · {journey?.carModel || 'AT R1 EV'} · ĐANG LÁI XE RỜI CÔNG TY
              </div>
            </Html>
          )}
        </group>
      )}

      {/* 4. OPTIONAL CARTOON COMEDY INCIDENT VFX ON CITY BOULEVARD [36, 0.05, 101.2] */}
      {isComedyRun && (
        <CartoonComedyIncident3D
          phase={comedyPhase}
          incidentElapsed={incidentElapsed}
          position={[36.0, 0.05, 101.2]}
          rotationY={Math.PI / 2}
          paused={paused}
        />
      )}
    </group>
  );
};
