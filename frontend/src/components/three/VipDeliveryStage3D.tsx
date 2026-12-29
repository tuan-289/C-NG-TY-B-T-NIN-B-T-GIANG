import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { ATLogo3D } from './ATLogo3D';
import { vipAudioEngine, VipSpeakerId } from '../../utils/VipAudioEngine';
import { VipBirthdayEffectLevel, VipBirthdayPhase, VipJourneyStage } from '../../types';
import {
  BirthdayCake3D,
  GroupPhotoCamera3D,
  MuStadiumEffects3D,
  VipCakePedestalTable3D,
  VipGiftTable3D
} from './VipBirthdayProps3D';

// === EXPANDED LUXURY OUTDOOR VIP BIRTHDAY GALA & DELIVERY ARENA (24.0m × 14.2m) ===
// Verified 100% clear of East HQ Fence (X=-30), South HQ Fence (Z=80), Connector Road (Z=42..62.4), East Pool (X=-64.25)!
export const VIP_STAGE_CENTER: [number, number, number] = [-48.5, 0.04, 69.8];
export const VIP_CAR_PODIUM_LOCAL: [number, number, number] = [-4.2, 0.26, -1.6];
export const VIP_CAR_PODIUM_WORLD: [number, number, number] = [
  VIP_STAGE_CENTER[0] + VIP_CAR_PODIUM_LOCAL[0],
  VIP_STAGE_CENTER[1] + VIP_CAR_PODIUM_LOCAL[1],
  VIP_STAGE_CENTER[2] + VIP_CAR_PODIUM_LOCAL[2]
]; // [-52.7, 0.30, 68.2]
export const VIP_CAR_INITIAL_ROTY = 0.50;

export const VIP_CAKE_TABLE_LOCAL: [number, number, number] = [2.2, 0.24, 2.4];

interface VipDeliveryStage3DProps {
  visible: boolean;
  stage: VipJourneyStage;
  birthdayPhase: VipBirthdayPhase;
  birthdayPhaseElapsed: number;
  effectLevel: VipBirthdayEffectLevel;
  paused: boolean;
  fireworksActive: boolean;
  night: boolean;
  carModelLabel?: string;
  carColorName?: string;
  speakingSpeaker: VipSpeakerId | null;
}

type LedSceneMode = 'birthday_welcome' | 'special_gift' | 'mu_tribute' | 'party_finale';

// === SHARED ARCHITECTURAL MATERIALS (ZERO ALLOCATIONS IN RENDER LOOP) ===
const _stageDarkMat = new THREE.MeshStandardMaterial({ color: '#111824', metalness: 0.56, roughness: 0.30 });
const _stageStepMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.62, roughness: 0.28 });
const _stageTitaniumMat = new THREE.MeshStandardMaterial({ color: '#4B586E', metalness: 0.80, roughness: 0.22 });
const _goldMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.90, roughness: 0.16 });
const _redCarpetMat = new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.82, metalness: 0.05 });
const _cyanLedMat = new THREE.MeshStandardMaterial({
  color: '#38E8FF',
  emissive: '#00D4FF',
  emissiveIntensity: 2.3,
  toneMapped: false
});
const _goldLedMat = new THREE.MeshStandardMaterial({
  color: '#FDE68A',
  emissive: '#F59E0B',
  emissiveIntensity: 2.0,
  toneMapped: false
});
const _redLedMat = new THREE.MeshStandardMaterial({
  color: '#EF4444',
  emissive: '#DC2626',
  emissiveIntensity: 2.5,
  toneMapped: false
});
const _spotBeamCyanMat = new THREE.MeshBasicMaterial({
  color: '#E0F7FF',
  transparent: true,
  opacity: 0.09,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});
const _spotBeamGoldMat = new THREE.MeshBasicMaterial({
  color: '#FFE58F',
  transparent: true,
  opacity: 0.14,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});

function createBirthdayLedTexture(
  mode: LedSceneMode,
  carModelLabel: string,
  carColorName: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  if (mode === 'mu_tribute') {
    // Dramatic Crimson Red & Gold Football Stadium Atmosphere (100% original procedural artwork!)
    const grad = ctx.createRadialGradient(768, 280, 60, 768, 320, 820);
    grad.addColorStop(0, '#991B1B');
    grad.addColorStop(0.45, '#5B0A14');
    grad.addColorStop(1, '#120408');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1536, 640);

    // Stadium floodlight rays from upper corners
    ctx.save();
    for (const sx of [140, 1396]) {
      for (let r = 0; r < 6; r++) {
        const ang = (sx < 768 ? 0.25 : Math.PI - 0.25) + (r - 2.5) * 0.14;
        const lg = ctx.createLinearGradient(sx, 30, sx + Math.cos(ang) * 900, 30 + Math.sin(ang) * 600);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
        lg.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(sx, 30);
        ctx.lineTo(sx + Math.cos(ang - 0.05) * 920, 30 + Math.sin(ang - 0.05) * 620);
        ctx.lineTo(sx + Math.cos(ang + 0.05) * 920, 30 + Math.sin(ang + 0.05) * 620);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Stadium frame border
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 1496, 600);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 1464, 568);

    // Stylized geometric football icons on left & right (original vector)
    for (const bx of [165, 1371]) {
      ctx.save();
      ctx.translate(bx, 320);
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FACC15';
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * 26;
        const py = Math.sin(a) * 26;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.fillText('★  LỜI CHÚC ĐẶC BIỆT DÀNH TẶNG FAN QUỶ ĐỎ  ★', 768, 126);

    ctx.shadowColor = 'rgba(250, 204, 21, 0.78)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 94px "Segoe UI", Arial, sans-serif';
    ctx.fillText('ONCE A RED, ALWAYS A RED!', 768, 298);

    ctx.shadowColor = 'rgba(239, 68, 68, 0.8)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#FDE047';
    ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
    ctx.fillText('CHÚC MỪNG SINH NHẬT THẦY LÊ TRUNG HIẾU', 768, 412);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FECACA';
    ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    ctx.fillText('MÃI CHÁY HẾT MÌNH CÙNG MANCHESTER UNITED · SỚM MANG VỀ THÊM NHỮNG CHIẾC CÚP DANH GIÁ!', 768, 496);

    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText('NGUYỄN ANH TUẤN MOTORS  ·  VIP BIRTHDAY CELEBRATION', 768, 562);
  } else {
    // Deep Luxury Enterprise Midnight-Navy + Royal Gold + Electric Cyan Background
    const grad = ctx.createLinearGradient(0, 0, 1536, 640);
    grad.addColorStop(0, '#040B18');
    grad.addColorStop(0.5, mode === 'special_gift' ? '#0C2447' : '#0B1D3B');
    grad.addColorStop(1, '#040B18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1536, 640);

    // Celebratory radial gold-cyan energy rays
    ctx.strokeStyle = mode === 'special_gift' ? 'rgba(253, 230, 138, 0.22)' : 'rgba(0, 212, 255, 0.2)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.moveTo(768, 320);
      const ang = (i / 18) * Math.PI * 2;
      ctx.lineTo(768 + Math.cos(ang) * 900, 320 + Math.sin(ang) * 580);
      ctx.stroke();
    }

    // Sparkling festive stars scattered in background
    for (let s = 0; s < 42; s++) {
      const sx = ((s * 211 + 83) % 1440) + 48;
      const sy = ((s * 137 + 59) % 540) + 48;
      ctx.fillStyle = s % 2 === 0 ? 'rgba(253, 230, 138, 0.65)' : 'rgba(56, 232, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, s % 3 === 0 ? 4.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual Luxury Border
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 1496, 600);
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 1464, 568);

    ctx.textAlign = 'center';

    if (mode === 'special_gift') {
      ctx.fillStyle = '#38E8FF';
      ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
      ctx.fillText('★  NGUYỄN ANH TUẤN MOTORS · NGHI THỨC TRAO QUÀ SINH NHẬT VIP  ★', 768, 106);

      ctx.shadowColor = 'rgba(253, 230, 138, 0.78)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#FDE68A';
      ctx.font = '900 58px "Segoe UI", Arial, sans-serif';
      ctx.fillText('MÓN QUÀ ĐẶC BIỆT DÀNH TẶNG', 768, 226);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 78px "Segoe UI", Arial, sans-serif';
      ctx.fillText('THẦY LÊ TRUNG HIẾU', 768, 326);

      // Selected real EV highlight pill
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0, 212, 255, 0.18)';
      ctx.strokeStyle = '#38E8FF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(248, 382, 1040, 86, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 36px "Segoe UI", Arial, sans-serif';
      const evLine = carColorName ? `${carModelLabel}  ·  ${carColorName}` : carModelLabel;
      ctx.fillText(`⚡ ${evLine} ⚡`, 768, 438);

      ctx.fillStyle = '#93C5FD';
      ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
      ctx.fillText('PHIÊN BẢN XE ĐIỆN MỚI NHẤT · NGUYỄN ANH TUẤN MOTORS · DRIVE THE FUTURE', 768, 548);
    } else if (mode === 'party_finale') {
      ctx.fillStyle = '#38E8FF';
      ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
      ctx.fillText('🎉  CHÚC MỪNG SINH NHẬT & TRI ÂN KHÁCH HÀNG VIP  🎉', 768, 112);

      ctx.shadowColor = 'rgba(253, 230, 138, 0.85)';
      ctx.shadowBlur = 26;
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 72px "Segoe UI", Arial, sans-serif';
      ctx.fillText('HAPPY BIRTHDAY THẦY HIẾU', 768, 252);

      ctx.shadowColor = 'rgba(0, 212, 255, 0.75)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 58px "Segoe UI", Arial, sans-serif';
      ctx.fillText('NGUYỄN ANH TUẤN MOTORS', 768, 354);

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#7DD3FC';
      ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
      ctx.fillText('CHÚC THẦY LUÔN MẠNH KHỎE · HẠNH PHÚC · VẠN DẶM BÌNH AN · 83 86!', 768, 466);

      ctx.fillStyle = '#D4AF37';
      ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
      ctx.fillText('★  NGUYỄN ANH TUẤN MOTORS  ·  DRIVE THE FUTURE  ★', 768, 556);
    } else {
      // 'birthday_welcome' — Entrance, Cake Bring, Cake Blow, Chairman Speech
      ctx.fillStyle = '#38E8FF';
      ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
      ctx.fillText('★  NGUYỄN ANH TUẤN MOTORS · ĐÊM TIỆC SINH NHẬT VIP ĐẶC BIỆT  ★', 768, 108);

      // Gold decorative divider
      const lineGrad = ctx.createLinearGradient(260, 0, 1276, 0);
      lineGrad.addColorStop(0, 'rgba(212,175,55,0)');
      lineGrad.addColorStop(0.5, '#FDE68A');
      lineGrad.addColorStop(1, 'rgba(212,175,55,0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(260, 132, 1016, 5);

      ctx.shadowColor = 'rgba(253, 230, 138, 0.85)';
      ctx.shadowBlur = 26;
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 76px "Segoe UI", Arial, sans-serif';
      ctx.fillText('HAPPY BIRTHDAY', 768, 256);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
      ctx.fillText('THẦY LÊ TRUNG HIẾU', 768, 368);

      ctx.shadowColor = 'rgba(0, 212, 255, 0.65)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#7DD3FC';
      ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
      ctx.fillText('CHÚC THẦY TUỔI MỚI THẬT NHIỀU SỨC KHỎE, NIỀM VUI & HẠNH PHÚC!', 768, 462);

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#D4AF37';
      ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
      ctx.fillText('NGUYỄN ANH TUẤN MOTORS  ·  DRIVE THE FUTURE', 768, 552);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Gently swaying metallic celebratory balloon bouquet */
const BalloonCluster: React.FC<{ pos: [number, number, number]; phase: number; redTheme?: boolean }> = ({
  pos,
  phase,
  redTheme = false
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || document.hidden) return;
    const t = clock.elapsedTime + phase;
    ref.current.rotation.z = Math.sin(t * 1.45) * 0.08;
    ref.current.rotation.x = Math.cos(t * 1.15) * 0.05;
  });
  const balloons: Array<[number, number, number, string]> = redTheme
    ? [
        [0, 2.55, 0, '#DC2626'],
        [-0.3, 2.28, 0.14, '#FACC15'],
        [0.3, 2.34, -0.12, '#FFFFFF'],
        [0.06, 2.02, 0.24, '#B91C1C'],
        [-0.18, 2.66, -0.18, '#FDE047']
      ]
    : [
        [0, 2.55, 0, '#D4AF37'],
        [-0.3, 2.28, 0.14, '#00D4FF'],
        [0.3, 2.34, -0.12, '#F8FAFC'],
        [0.06, 2.02, 0.24, '#F43F5E'],
        [-0.18, 2.66, -0.18, '#A855F7']
      ];
  return (
    <group position={pos}>
      <mesh position={[0, 0.08, 0]} material={_goldMat}>
        <cylinderGeometry args={[0.25, 0.29, 0.16, 12]} />
      </mesh>
      <group ref={ref}>
        {balloons.map(([bx, by, bz, col], idx) => (
          <group key={idx}>
            <mesh position={[bx * 0.5, by * 0.5, bz * 0.5]}>
              <cylinderGeometry args={[0.006, 0.006, by, 4]} />
              <meshStandardMaterial color="#CBD5E1" />
            </mesh>
            <mesh position={[bx, by, bz]} scale={[1, 1.16, 1]}>
              <sphereGeometry args={[0.24, 12, 12]} />
              <meshPhysicalMaterial color={col} metalness={0.55} roughness={0.18} clearcoat={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** Luxury Ceremony Floral Pedestal */
const FloralPedestal: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.55, 0]} material={_stageDarkMat}>
      <boxGeometry args={[0.66, 1.1, 0.66]} />
    </mesh>
    <mesh position={[0, 1.12, 0]} material={_goldMat}>
      <boxGeometry args={[0.72, 0.06, 0.72]} />
    </mesh>
    <mesh position={[0, 1.4, 0]}>
      <dodecahedronGeometry args={[0.46, 1]} />
      <meshStandardMaterial color="#166534" roughness={0.78} />
    </mesh>
    {[
      [-0.24, 1.58, 0.16, '#F43F5E'],
      [0.22, 1.65, 0.13, '#FDE68A'],
      [0.0, 1.72, -0.14, '#FFFFFF'],
      [-0.15, 1.5, -0.24, '#FB7185'],
      [0.24, 1.48, -0.18, '#F59E0B']
    ].map(([fx, fy, fz, col], i) => (
      <mesh key={i} position={[fx as number, fy as number, fz as number]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial color={col as string} roughness={0.5} />
      </mesh>
    ))}
  </group>
);

/** Gold Velvet Rope Stanchion Posts Lining the Grand Red Carpet */
const RedCarpetStanchions: React.FC = () => (
  <group name="vip-red-carpet-stanchions">
    {[-2.15, 1.75].map((sx) =>
      [1.2, 3.2, 5.2, 7.1].map((sz, i) => (
        <group key={`st-${sx}-${sz}`} position={[sx, 0.24, sz]}>
          <mesh position={[0, 0.04, 0]} material={_goldMat}>
            <cylinderGeometry args={[0.16, 0.18, 0.08, 12]} />
          </mesh>
          <mesh position={[0, 0.54, 0]} material={_goldMat}>
            <cylinderGeometry args={[0.032, 0.036, 0.96, 8]} />
          </mesh>
          <mesh position={[0, 1.05, 0]} material={_goldMat}>
            <sphereGeometry args={[0.065, 10, 10]} />
          </mesh>
          {i < 3 && (
            <mesh position={[0, 0.78, 1.0]} rotation={[Math.PI / 2, 0, 0]} material={_redCarpetMat}>
              <cylinderGeometry args={[0.025, 0.025, 1.95, 6]} />
            </mesh>
          )}
        </group>
      ))
    )}
  </group>
);

type StagePersonPose = 'idle' | 'clap' | 'cheer' | 'wave' | 'speak' | 'carry_cake' | 'give_key' | 'photo_pose';

/**
 * Animated Stage Participant (Chủ tịch Nguyễn Anh Tuấn, Phó Chủ tịch, MU Fan Staff,
 * Cake-Bearer Staff & 12 Cheering Staff lining both sides of the stage!)
 * Smoothly lerps between target positions & rotations with lifelike arms, head & mouth sync!
 */
const CeremonyPerson: React.FC<{
  targetPos: [number, number, number];
  targetRotY: number;
  suitColor: string;
  tieColor: string;
  label?: string;
  isChairman?: boolean;
  isMuAccent?: boolean;
  pose: StagePersonPose;
  speaking?: boolean;
  showKey?: boolean;
  carryCake?: boolean;
  cakeExtinguishedCount?: number;
  paused?: boolean;
  phase?: number;
}> = ({
  targetPos,
  targetRotY,
  suitColor,
  tieColor,
  label,
  isChairman,
  isMuAccent = false,
  pose,
  speaking = false,
  showKey = false,
  carryCake = false,
  cakeExtinguishedCount = 0,
  paused = false,
  phase = 0
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const initPosRef = useRef(false);
  const walkPhaseRef = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    if (document.hidden || !rootRef.current) return;
    const dt = paused ? 0 : Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime + phase;

    if (!initPosRef.current) {
      rootRef.current.position.set(...targetPos);
      rootRef.current.rotation.y = targetRotY;
      initPosRef.current = true;
    }

    const dx = targetPos[0] - rootRef.current.position.x;
    const dy = targetPos[1] - rootRef.current.position.y;
    const dz = targetPos[2] - rootRef.current.position.z;
    const dist = Math.hypot(dx, dy, dz);
    const isMoving = dist > 0.08;

    if (isMoving && dt > 0) {
      const step = Math.min(dist, dt * 3.8);
      rootRef.current.position.x += (dx / dist) * step;
      rootRef.current.position.y += (dy / dist) * step;
      rootRef.current.position.z += (dz / dist) * step;
      walkPhaseRef.current += dt * 9.5;
      const moveYaw = Math.atan2(dx, dz);
      let diff = ((moveYaw - rootRef.current.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      rootRef.current.rotation.y += diff * Math.min(1, dt * 8);
    } else if (dt > 0) {
      let diff = ((targetRotY - rootRef.current.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      rootRef.current.rotation.y += diff * Math.min(1, dt * 7);
    }

    if (leftLegRef.current && rightLegRef.current) {
      const legSwing = isMoving ? Math.sin(walkPhaseRef.current) * 0.45 : 0;
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, legSwing, 0.2);
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -legSwing, 0.2);
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (carryCake) {
        leftArmRef.current.rotation.set(-1.18, 0.24, -0.06);
        rightArmRef.current.rotation.set(-1.18, -0.24, 0.06);
      } else if (isMoving) {
        const sw = Math.sin(walkPhaseRef.current) * 0.4;
        leftArmRef.current.rotation.set(-sw, 0, -0.06);
        rightArmRef.current.rotation.set(sw, 0, 0.06);
      } else if (pose === 'give_key') {
        leftArmRef.current.rotation.set(-0.22, 0.08, -0.08);
        rightArmRef.current.rotation.set(-1.12, -0.12, 0.06);
      } else if (pose === 'speak' || speaking) {
        leftArmRef.current.rotation.set(-0.28 + Math.sin(t * 3.4) * 0.16, 0.14, -0.08);
        rightArmRef.current.rotation.set(-0.56 + Math.cos(t * 4.0) * 0.22, -0.14, 0.12);
      } else if (pose === 'cheer') {
        leftArmRef.current.rotation.set(-2.45 + Math.sin(t * 7.5) * 0.22, 0, -0.28);
        rightArmRef.current.rotation.set(-2.45 + Math.cos(t * 7.5) * 0.22, 0, 0.28);
      } else if (pose === 'clap') {
        const c = Math.abs(Math.sin(t * 7.4));
        leftArmRef.current.rotation.set(-0.98, 0.36 + c * 0.26, -0.18);
        rightArmRef.current.rotation.set(-0.98, -0.36 - c * 0.26, 0.18);
      } else if (pose === 'photo_pose') {
        leftArmRef.current.rotation.set(-0.18, 0, -0.12);
        rightArmRef.current.rotation.set(-2.15 + Math.sin(t * 3.8) * 0.14, 0, 0.32);
      } else if (pose === 'wave') {
        leftArmRef.current.rotation.set(0.08, 0, -0.06);
        rightArmRef.current.rotation.set(-2.35, 0, 0.28 + Math.sin(t * 8.5) * 0.28);
      } else {
        leftArmRef.current.rotation.set(0.06, 0, -0.06);
        rightArmRef.current.rotation.set(0.06, 0, 0.06);
      }
    }

    if (headRef.current) {
      headRef.current.rotation.x =
        speaking || pose === 'speak'
          ? Math.sin(t * 4.8) * 0.065
          : pose === 'clap' || pose === 'cheer'
          ? Math.sin(t * 3.6) * 0.05
          : 0;
    }
    if (mouthRef.current) {
      mouthRef.current.scale.y = speaking ? 0.55 + Math.abs(Math.sin(t * 15)) * 1.55 : pose === 'photo_pose' ? 0.48 : 0.26;
    }
  });

  const scale = isChairman ? 1.05 : 0.96;

  return (
    <group ref={rootRef} scale={scale}>
      {/* Articulated Legs */}
      <group ref={leftLegRef} position={[-0.095, 0.72, 0]}>
        <mesh position={[0, -0.28, 0]}>
          <capsuleGeometry args={[0.074, 0.56, 6, 8]} />
          <meshStandardMaterial color="#111827" roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.66, 0.04]}>
          <boxGeometry args={[0.11, 0.09, 0.23]} />
          <meshStandardMaterial color="#0D1117" roughness={0.35} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.095, 0.72, 0]}>
        <mesh position={[0, -0.28, 0]}>
          <capsuleGeometry args={[0.074, 0.56, 6, 8]} />
          <meshStandardMaterial color="#111827" roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.66, 0.04]}>
          <boxGeometry args={[0.11, 0.09, 0.23]} />
          <meshStandardMaterial color="#0D1117" roughness={0.35} />
        </mesh>
      </group>

      {/* Tailored Suit Torso */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.17, 0.54, 12]} />
        <meshStandardMaterial color={suitColor} roughness={0.42} metalness={0.14} />
      </mesh>
      {/* Crisp White Shirt + Tie */}
      <mesh position={[0, 1.15, 0.14]}>
        <boxGeometry args={[0.14, 0.30, 0.06]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.10, 0.172]}>
        <boxGeometry args={[0.048, 0.28, 0.02]} />
        <meshStandardMaterial color={isMuAccent ? '#DC2626' : tieColor} roughness={0.32} metalness={isChairman ? 0.6 : 0.18} />
      </mesh>
      {/* Chairman Golden Lapel Pin OR Festive Crimson Scarf Accent for MU Fan Staff */}
      {isChairman && (
        <mesh position={[0.11, 1.19, 0.17]}>
          <boxGeometry args={[0.055, 0.025, 0.02]} />
          <meshStandardMaterial color="#FDE68A" emissive="#D4AF37" emissiveIntensity={0.6} />
        </mesh>
      )}
      {isMuAccent && (
        <group position={[0, 1.29, 0.08]}>
          <mesh>
            <torusGeometry args={[0.135, 0.032, 6, 14]} />
            <meshStandardMaterial color="#DC2626" roughness={0.65} />
          </mesh>
          <mesh position={[-0.08, -0.18, 0.11]}>
            <boxGeometry args={[0.065, 0.32, 0.025]} />
            <meshStandardMaterial color="#DC2626" roughness={0.65} />
          </mesh>
          <mesh position={[-0.08, -0.32, 0.115]}>
            <boxGeometry args={[0.065, 0.04, 0.026]} />
            <meshStandardMaterial color="#FACC15" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.24, 1.26, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <capsuleGeometry args={[0.056, 0.36, 5, 8]} />
          <meshStandardMaterial color={suitColor} roughness={0.48} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.052, 8, 8]} />
          <meshStandardMaterial color="#F1C59F" roughness={0.5} />
        </mesh>
      </group>
      {/* Right Arm (+ Optional Glowing EV Smart Key handed by Chairman!) */}
      <group ref={rightArmRef} position={[0.24, 1.26, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <capsuleGeometry args={[0.056, 0.36, 5, 8]} />
          <meshStandardMaterial color={suitColor} roughness={0.48} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.052, 8, 8]} />
          <meshStandardMaterial color="#F1C59F" roughness={0.5} />
        </mesh>
        {showKey && (
          <group position={[0, -0.48, 0.09]}>
            <mesh>
              <boxGeometry args={[0.08, 0.035, 0.145]} />
              <meshStandardMaterial color="#0F172A" metalness={0.88} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.022, 0]}>
              <boxGeometry args={[0.05, 0.01, 0.075]} />
              <meshStandardMaterial color="#00E5FF" emissive="#00D4FF" emissiveIntensity={3.0} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, -0.09]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.028, 0.007, 6, 12]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.95} roughness={0.14} />
            </mesh>
          </group>
        )}
      </group>

      {/* Carried Illuminated 3-Tier Birthday Cake (during cake_bring phase!) */}
      {carryCake && (
        <BirthdayCake3D
          position={[0, 1.04, 0.56]}
          scale={0.62}
          extinguishedCount={cakeExtinguishedCount}
          paused={paused}
        />
      )}

      {/* Head + Hair + Animated Mouth */}
      <group ref={headRef} position={[0, 1.48, 0]}>
        <mesh>
          <sphereGeometry args={[0.145, 14, 14]} />
          <meshStandardMaterial color="#F1C59F" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.045, -0.015]}>
          <sphereGeometry args={[0.152, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color="#18181B" roughness={0.72} />
        </mesh>
        <mesh position={[-0.048, 0.015, 0.132]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh position={[0.048, 0.015, 0.132]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh ref={mouthRef} position={[0, -0.055, 0.134]}>
          <boxGeometry args={[0.052, 0.018, 0.015]} />
          <meshStandardMaterial color="#9F1239" />
        </mesh>
      </group>

      {label && (
        <Html position={[0, 1.98, 0]} center distanceFactor={25} zIndexRange={[10, 0]}>
          <div
            className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold shadow-lg backdrop-blur ${
              isChairman
                ? 'border-[#D4AF37] bg-[#07111F]/94 text-[#FDE68A] shadow-[0_0_16px_rgba(212,175,55,0.45)]'
                : isMuAccent
                ? 'border-red-400 bg-[#2A060C]/94 text-[#FDE047] shadow-[0_0_14px_rgba(239,68,68,0.45)]'
                : 'border-cyan-400/60 bg-[#07111F]/88 text-cyan-200'
            }`}
          >
            {speaking ? '🔊 ' : ''}
            {label}
          </div>
        </Html>
      )}
    </group>
  );
};

// === MASSIVELY UPGRADED GPU-INSTANCED FIREWORKS + 3D FALLING CONFETTI & GLITTER (ONLY 3 DRAW CALLS!) ===
interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  color: THREE.Color;
  size: number;
}
interface SmokeParticle {
  x: number;
  y: number;
  z: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}
interface ConfettiRibbon {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  color: THREE.Color;
  scale: number;
}

const GRAND_FIREWORK_PALETTE = [
  '#FFD700', // Gold
  '#00D4FF', // Electric Blue
  '#FF2A4B', // Vibrant Red
  '#A855F7', // Royal Purple
  '#F8FAFC', // Brilliant Silver
  '#34D399', // Emerald
  '#FB923C'  // Warm Amber
];
const MU_FIREWORK_PALETTE = ['#FF1E2D', '#FACC15', '#FFFFFF', '#DC2626', '#FDE047'];

const MAX_SPARK_CAP = 720;
const MAX_SMOKE_CAP = 96;
const MAX_CONFETTI_CAP = 320;

const FireworksAndConfettiShow3D: React.FC<{
  active: boolean;
  confettiActive: boolean;
  redTheme: boolean;
  intensityMode: 'normal' | 'finale';
  effectLevel: VipBirthdayEffectLevel;
  paused: boolean;
}> = ({ active, confettiActive, redTheme, intensityMode, effectLevel, paused }) => {
  const sparkMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);
  const confettiMeshRef = useRef<THREE.InstancedMesh>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);

  const sparksRef = useRef<SparkParticle[]>([]);
  const smokesRef = useRef<SmokeParticle[]>([]);
  const confettiRef = useRef<ConfettiRibbon[]>([]);
  const waveTimerRef = useRef(0);
  const waveIndexRef = useRef(0);
  const flashIntensityRef = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const sparkBudget = effectLevel === 'high' ? 720 : effectLevel === 'balanced' ? 460 : 240;
  const confettiBudget = effectLevel === 'high' ? 320 : effectLevel === 'balanced' ? 180 : 80;

  useEffect(() => {
    if (!active) {
      sparksRef.current = [];
      smokesRef.current = [];
      waveTimerRef.current = 0;
      waveIndexRef.current = 0;
      flashIntensityRef.current = 0;
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      if (sparkMeshRef.current) {
        for (let i = 0; i < MAX_SPARK_CAP; i++) sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
        sparkMeshRef.current.instanceMatrix.needsUpdate = true;
      }
      if (smokeMeshRef.current) {
        for (let i = 0; i < MAX_SMOKE_CAP; i++) smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
        smokeMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  }, [active, dummy]);

  useEffect(() => {
    if (!confettiActive) {
      confettiRef.current = [];
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      if (confettiMeshRef.current) {
        for (let i = 0; i < MAX_CONFETTI_CAP; i++) confettiMeshRef.current.setMatrixAt(i, dummy.matrix);
        confettiMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    } else if (confettiRef.current.length === 0) {
      const palette = redTheme ? MU_FIREWORK_PALETTE : GRAND_FIREWORK_PALETTE;
      const arr: ConfettiRibbon[] = [];
      for (let i = 0; i < confettiBudget; i++) {
        arr.push({
          x: (Math.random() - 0.5) * 24,
          y: 2.5 + Math.random() * 14,
          z: (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 1.1,
          vy: -(1.25 + Math.random() * 1.45),
          vz: (Math.random() - 0.5) * 1.1,
          rx: Math.random() * Math.PI * 2,
          ry: Math.random() * Math.PI * 2,
          rz: Math.random() * Math.PI * 2,
          vrx: (Math.random() - 0.5) * 6.5,
          vry: (Math.random() - 0.5) * 6.5,
          vrz: (Math.random() - 0.5) * 6.5,
          color: new THREE.Color(palette[i % palette.length]),
          scale: 0.14 + Math.random() * 0.12
        });
      }
      confettiRef.current = arr;
    }
  }, [confettiActive, confettiBudget, redTheme, dummy]);

  const spawnBurst = (cx: number, cy: number, cz: number, paletteIdx: number, playAudio: boolean) => {
    const palette = redTheme ? MU_FIREWORK_PALETTE : GRAND_FIREWORK_PALETTE;
    const primary = new THREE.Color(palette[paletteIdx % palette.length]);
    const secondary = new THREE.Color(palette[(paletteIdx + 2) % palette.length]);
    const count = effectLevel === 'high' ? 68 : effectLevel === 'balanced' ? 48 : 30;

    for (let i = 0; i < count; i++) {
      // Dual-shell Fibonacci Chrysanthemum burst (large inner + bright outer halo!)
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const isOuter = i % 3 !== 0;
      const speed = isOuter ? 7.4 + Math.random() * 6.2 : 3.8 + Math.random() * 3.0;
      const spark: SparkParticle = {
        x: cx,
        y: cy,
        z: cz,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed + 1.8,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
        age: 0,
        life: 1.75 + Math.random() * 0.95,
        color: isOuter ? primary.clone() : secondary.clone(),
        size: isOuter ? 0.30 + Math.random() * 0.2 : 0.22 + Math.random() * 0.14
      };
      if (sparksRef.current.length >= sparkBudget) sparksRef.current.shift();
      sparksRef.current.push(spark);
    }

    for (let s = 0; s < 7; s++) {
      const smoke: SmokeParticle = {
        x: cx + (Math.random() - 0.5) * 3.0,
        y: cy + (Math.random() - 0.5) * 2.2,
        z: cz + (Math.random() - 0.5) * 3.0,
        vy: 1.2 + Math.random() * 0.8,
        age: 0,
        life: 2.3 + Math.random() * 0.7,
        size: 0.9 + Math.random() * 0.8
      };
      if (smokesRef.current.length >= MAX_SMOKE_CAP) smokesRef.current.shift();
      smokesRef.current.push(smoke);
    }

    flashIntensityRef.current = 26;
    if (flashLightRef.current) {
      flashLightRef.current.position.set(cx, cy, cz);
      flashLightRef.current.color.copy(primary);
    }
    if (playAudio) {
      vipAudioEngine.playFireworkBurst(intensityMode === 'finale' ? 0.95 : 0.72);
    }
  };

  useFrame(({ clock }, rawDelta) => {
    if ((!active && !confettiActive) || paused || document.hidden) return;
    const dt = Math.min(rawDelta, 0.05);
    const tClock = clock.elapsedTime;

    if (active) {
      waveTimerRef.current -= dt;
      if (waveTimerRef.current <= 0) {
        const idx = waveIndexRef.current;
        const skyPositions: Array<[number, number, number]> = [
          [-16.0, 22.0, -11.0],
          [16.0, 23.5, -11.5],
          [0.0, 29.0, -13.5],
          [-9.5, 25.5, -12.0],
          [9.5, 26.5, -12.0],
          [-21.0, 19.5, -9.0],
          [21.0, 20.5, -9.0]
        ];
        // Simultaneous 2-shell or 3-shell grand salvos!
        const shells = intensityMode === 'finale' && effectLevel !== 'light' ? 3 : 2;
        for (let k = 0; k < shells; k++) {
          const [ox, oy, oz] = skyPositions[(idx + k * 2) % skyPositions.length];
          spawnBurst(
            ox + (Math.random() - 0.5) * 3.2,
            oy + (Math.random() - 0.5) * 3.4,
            oz + (Math.random() - 0.5) * 2.0,
            idx + k,
            k === 0
          );
        }
        waveIndexRef.current += 1;
        waveTimerRef.current = intensityMode === 'finale' ? 0.78 : 1.05;
      }

      if (flashLightRef.current) {
        flashIntensityRef.current = Math.max(0, flashIntensityRef.current - dt * 42);
        flashLightRef.current.intensity = flashIntensityRef.current;
      }

      const sparks = sparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.age += dt;
        if (p.age >= p.life) {
          sparks.splice(i, 1);
          continue;
        }
        p.vx *= 1 - dt * 1.08;
        p.vz *= 1 - dt * 1.08;
        p.vy = p.vy * (1 - dt * 0.8) - 5.4 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }

      if (sparkMeshRef.current) {
        for (let i = 0; i < MAX_SPARK_CAP; i++) {
          if (i < sparks.length) {
            const p = sparks[i];
            const u = p.age / p.life;
            const s = p.size * Math.max(0.02, 1 - u * u);
            dummy.position.set(p.x, p.y, p.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(s, s, s);
            dummy.updateMatrix();
            sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
            tmpColor.copy(p.color).multiplyScalar(1.55 - u * 0.65);
            sparkMeshRef.current.setColorAt(i, tmpColor);
          } else {
            dummy.position.set(0, -60, 0);
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
          }
        }
        sparkMeshRef.current.instanceMatrix.needsUpdate = true;
        if (sparkMeshRef.current.instanceColor) sparkMeshRef.current.instanceColor.needsUpdate = true;
      }

      const smokes = smokesRef.current;
      for (let i = smokes.length - 1; i >= 0; i--) {
        const s = smokes[i];
        s.age += dt;
        if (s.age >= s.life) {
          smokes.splice(i, 1);
          continue;
        }
        s.y += s.vy * dt;
      }
      if (smokeMeshRef.current) {
        for (let i = 0; i < MAX_SMOKE_CAP; i++) {
          if (i < smokes.length) {
            const s = smokes[i];
            const u = s.age / s.life;
            const sc = s.size * (0.75 + u * 1.6) * Math.max(0, 1 - u);
            dummy.position.set(s.x, s.y, s.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(sc, sc, sc);
            dummy.updateMatrix();
            smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
          } else {
            dummy.position.set(0, -60, 0);
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
          }
        }
        smokeMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Update fluttering 3D Metallic Confetti & Glitter Rain!
    if (confettiActive && confettiMeshRef.current) {
      const conf = confettiRef.current;
      const palette = redTheme ? MU_FIREWORK_PALETTE : GRAND_FIREWORK_PALETTE;
      for (let i = 0; i < MAX_CONFETTI_CAP; i++) {
        if (i < conf.length) {
          const c = conf[i];
          c.x += (c.vx + Math.sin(tClock * 2.2 + i) * 0.45) * dt;
          c.y += c.vy * dt;
          c.z += (c.vz + Math.cos(tClock * 1.9 + i) * 0.38) * dt;
          c.rx += c.vrx * dt;
          c.ry += c.vry * dt;
          c.rz += c.vrz * dt;
          if (c.y < 0.35) {
            c.y = 12.5 + Math.random() * 5.0;
            c.x = (Math.random() - 0.5) * 24;
            c.z = (Math.random() - 0.5) * 14;
            c.color.set(palette[(i + Math.floor(tClock)) % palette.length]);
          }
          dummy.position.set(c.x, c.y, c.z);
          dummy.rotation.set(c.rx, c.ry, c.rz);
          dummy.scale.set(c.scale, c.scale * 0.45, 0.02);
          dummy.updateMatrix();
          confettiMeshRef.current.setMatrixAt(i, dummy.matrix);
          confettiMeshRef.current.setColorAt(i, c.color);
        } else {
          dummy.position.set(0, -60, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          confettiMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      confettiMeshRef.current.instanceMatrix.needsUpdate = true;
      if (confettiMeshRef.current.instanceColor) confettiMeshRef.current.instanceColor.needsUpdate = true;
    }
  });

  if (!active && !confettiActive) return null;

  return (
    <group name="vip-grand-fireworks-and-confetti-3d">
      <pointLight ref={flashLightRef} distance={95} decay={1.5} intensity={0} color="#FFD700" />
      <instancedMesh ref={sparkMeshRef} args={[undefined, undefined, MAX_SPARK_CAP]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={smokeMeshRef} args={[undefined, undefined, MAX_SMOKE_CAP]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#CBD5E1" transparent opacity={0.22} depthWrite={false} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={confettiMeshRef} args={[undefined, undefined, MAX_CONFETTI_CAP]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
};

// 10 Real Cheering Staff flanking BOTH sides of the expanded outdoor birthday stage
// & smoothly gathering into a neat semi-circle around Thầy Hiếu & Chủ tịch for the Group Souvenir Photo!
const WING_STAFF_SPECS: Array<{
  wingPos: [number, number, number];
  wingRotY: number;
  photoPos: [number, number, number];
  suit: string;
  tie: string;
  phase: number;
}> = [
  // West Wing (5 staff welcoming along left side of stage)
  { wingPos: [-9.8, 0.24, -2.4], wingRotY: 1.15, photoPos: [-4.4, 0.24, 1.3], suit: '#1E293B', tie: '#00C8FF', phase: 0.2 },
  { wingPos: [-9.4, 0.24, -0.2], wingRotY: 1.12, photoPos: [-3.3, 0.24, 1.1], suit: '#0F2540', tie: '#D4AF37', phase: 0.9 },
  { wingPos: [-9.1, 0.24, 2.0], wingRotY: 1.05, photoPos: [-2.2, 0.24, 1.0], suit: '#1E1B4B', tie: '#38BDF8', phase: 1.5 },
  { wingPos: [-8.6, 0.24, 4.1], wingRotY: 0.92, photoPos: [-3.8, 0.24, 2.5], suit: '#172554', tie: '#F59E0B', phase: 2.1 },
  { wingPos: [-7.2, 0.24, 5.4], wingRotY: 0.72, photoPos: [-2.7, 0.24, 2.4], suit: '#0F172A', tie: '#00C8FF', phase: 2.8 },
  // East Wing (5 staff welcoming along right side of stage)
  { wingPos: [9.8, 0.24, -2.4], wingRotY: -1.15, photoPos: [4.6, 0.24, 1.3], suit: '#1E293B', tie: '#00C8FF', phase: 0.5 },
  { wingPos: [9.4, 0.24, -0.2], wingRotY: -1.12, photoPos: [3.5, 0.24, 1.1], suit: '#0F2929', tie: '#D4AF37', phase: 1.2 },
  { wingPos: [9.1, 0.24, 2.0], wingRotY: -1.05, photoPos: [2.4, 0.24, 0.9], suit: '#1E293B', tie: '#F43F5E', phase: 1.9 },
  { wingPos: [8.6, 0.24, 4.1], wingRotY: -0.92, photoPos: [4.0, 0.24, 2.5], suit: '#0E2439', tie: '#38BDF8', phase: 2.4 },
  { wingPos: [7.2, 0.24, 5.4], wingRotY: -0.72, photoPos: [3.0, 0.24, 2.3], suit: '#1E1B4B', tie: '#D4AF37', phase: 3.1 }
];

export const VipDeliveryStage3D: React.FC<VipDeliveryStage3DProps> = ({
  visible,
  stage,
  birthdayPhase,
  birthdayPhaseElapsed,
  effectLevel,
  paused,
  fireworksActive,
  night,
  carModelLabel = 'NGUYỄN ANH TUẤN EV',
  carColorName = '',
  speakingSpeaker
}) => {
  const haloRef = useRef<THREE.Mesh>(null);
  const spotGroupRef = useRef<THREE.Group>(null);

  const isMuPhase = birthdayPhase === 'mu_tribute';
  const isSpecialGift = birthdayPhase === 'special_gift';
  const isFinale = birthdayPhase === 'party_finale';
  const isCakeBring = birthdayPhase === 'cake_bring';
  const isCakeBlow = birthdayPhase === 'cake_blow';
  const isChairmanSpeech = birthdayPhase === 'chairman_speech';
  const isCeremony = stage === 'ceremony_fireworks' || birthdayPhase !== 'inactive';
  const isDrivingAway = stage === 'driving_away';

  // Determine exact dynamic LED wall screen mode synced 1:1 to every Birthday Event beat!
  const ledMode: LedSceneMode = useMemo(() => {
    if (birthdayPhase === 'mu_tribute') return 'mu_tribute';
    if (birthdayPhase === 'special_gift') return 'special_gift';
    if (
      birthdayPhase === 'party_finale' ||
      stage === 'receiving_car' ||
      stage === 'driving_away' ||
      stage === 'completed'
    ) {
      return 'party_finale';
    }
    return 'birthday_welcome';
  }, [birthdayPhase, stage]);

  const ledTex = useMemo(
    () => createBirthdayLedTexture(ledMode, carModelLabel, carColorName),
    [ledMode, carModelLabel, carColorName]
  );

  useEffect(() => {
    return () => {
      ledTex.dispose();
    };
  }, [ledTex]);

  useFrame(({ clock }) => {
    if (document.hidden) return;
    const t = clock.elapsedTime;
    if (haloRef.current) {
      const pulseSpeed = isSpecialGift || isFinale ? 5.6 : 2.8;
      const pulseAmp = isSpecialGift || isFinale ? 0.05 : 0.025;
      const pulse = 1 + Math.sin(t * pulseSpeed) * pulseAmp;
      haloRef.current.scale.set(pulse, pulse, 1);
    }
    if (spotGroupRef.current) {
      spotGroupRef.current.rotation.y =
        isCeremony ? Math.sin(t * (isFinale || isSpecialGift ? 2.4 : 1.3)) * 0.16 : 0;
    }
  });

  const candlesExtinguished = isCakeBlow
    ? birthdayPhaseElapsed < 1.65
      ? 0
      : Math.min(9, Math.floor(((birthdayPhaseElapsed - 1.65) / 1.7) * 9) + 1)
    : isChairmanSpeech ||
      isSpecialGift ||
      isMuPhase ||
      isFinale ||
      stage === 'receiving_car' ||
      stage === 'driving_away'
    ? 9
    : 0;

  if (!visible) return null;

  const showAttendees =
    stage === 'preparing_delivery' ||
    stage === 'ceremony_fireworks' ||
    stage === 'receiving_car' ||
    stage === 'driving_away' ||
    birthdayPhase !== 'inactive';

  // === BIRTHDAY CAKE STATE (Carried onto pedestal during cake_bring -> Blown out sequentially 0..9 during cake_blow!) ===
  const cakeBringDone = isCakeBring && birthdayPhaseElapsed >= 2.75;
  const cakeOnTable =
    cakeBringDone ||
    isCakeBlow ||
    isChairmanSpeech ||
    isSpecialGift ||
    isMuPhase ||
    isFinale ||
    stage === 'receiving_car' ||
    stage === 'driving_away';
  const staffCarryingCake = isCakeBring && !cakeBringDone;

  // === DYNAMIC BLOCKING FOR CHỦ TỊCH NGUYỄN ANH TUẤN (emp-chairman) ===
  const chairmanPos: [number, number, number] = isChairmanSpeech
    ? [1.8, 0.24, 0.9]
    : isSpecialGift
    ? [-0.9, 0.24, 1.3]
    : isFinale
    ? [1.15, 0.24, 2.2]
    : isMuPhase
    ? [4.6, 0.24, 0.4]
    : [4.2, 0.24, 0.6];

  const chairmanRotY = isChairmanSpeech
    ? -0.62 // Facing Thầy Lê Trung Hiếu at [-0.2, 0.24, 3.0]!
    : isSpecialGift
    ? -0.95 // Facing Thầy Hiếu at [-2.1, 0.24, 2.1] handing key!
    : isFinale
    ? 0 // Facing South photographer camera for Group Souvenir Photo!
    : -0.75;

  const chairmanPose: StagePersonPose = isDrivingAway
    ? 'wave'
    : isFinale
    ? 'photo_pose'
    : isSpecialGift
    ? 'give_key'
    : speakingSpeaker === 'chairman'
    ? 'speak'
    : isMuPhase
    ? 'cheer'
    : isCeremony
    ? 'clap'
    : 'idle';

  // === DYNAMIC BLOCKING FOR MAI DANH ĐỨC (MU FAN TRIBUTE SPEAKER, emp-11) ===
  const muStaffPos: [number, number, number] = isMuPhase
    ? [1.8, 0.24, 1.1]
    : isFinale
    ? [-1.25, 0.24, 1.9]
    : [6.4, 0.24, 1.2];
  const muStaffRotY = isMuPhase ? -0.68 : isFinale ? 0 : -1.0;
  const muStaffPose: StagePersonPose = isDrivingAway
    ? 'wave'
    : isFinale
    ? 'photo_pose'
    : isMuPhase && speakingSpeaker === 'mu_staff'
    ? 'speak'
    : isMuPhase
    ? 'cheer'
    : isCeremony
    ? 'clap'
    : 'idle';

  // === DYNAMIC BLOCKING FOR HOÀNG VIỆT ANH (CAKE BEARER STAFF, emp-35) ===
  const cakeStaffPos: [number, number, number] = staffCarryingCake
    ? [3.35, 0.24, 2.4]
    : isFinale
    ? [2.1, 0.24, 1.9]
    : [6.8, 0.24, 3.2];
  const cakeStaffRotY = staffCarryingCake ? -Math.PI / 2 : isFinale ? 0 : -1.05;
  const cakeStaffPose: StagePersonPose = staffCarryingCake
    ? 'carry_cake'
    : isDrivingAway
    ? 'wave'
    : isFinale
    ? 'photo_pose'
    : isMuPhase
    ? 'cheer'
    : isCeremony
    ? 'clap'
    : 'idle';

  // === DYNAMIC BLOCKING FOR PHÓ CHỦ TỊCH ĐỖ CHÍ HIẾU (emp-vice-chairman) ===
  const viceChairmanPos: [number, number, number] = isFinale ? [0.1, 0.24, 1.1] : [5.4, 0.24, -0.9];
  const viceChairmanRotY = isFinale ? 0 : -0.85;

  // Fireworks & Confetti live synchronization
  const fireworksLive =
    Boolean(fireworksActive) &&
    isCeremony &&
    (birthdayPhase === 'special_gift' ||
      birthdayPhase === 'mu_tribute' ||
      birthdayPhase === 'party_finale' ||
      (birthdayPhase === 'cake_blow' && candlesExtinguished >= 9) ||
      birthdayPhase === 'entrance');
  const confettiLive =
    isCeremony &&
    (birthdayPhase === 'special_gift' ||
      birthdayPhase === 'mu_tribute' ||
      birthdayPhase === 'party_finale' ||
      (birthdayPhase === 'cake_blow' && candlesExtinguished >= 9));

  const perimeterLedMat = isMuPhase ? _redLedMat : isSpecialGift || isFinale ? _goldLedMat : _cyanLedMat;

  return (
    <group position={VIP_STAGE_CENTER} name="vip-luxury-birthday-delivery-stage">
      {/* ================================================================= */}
      {/* 1. EXPANDED GRAND OUTDOOR STAGE PLATFORM (24.0m × 14.2m!)         */}
      {/* ================================================================= */}
      <mesh position={[0, 0.12, 0.3]} material={_stageDarkMat} receiveShadow castShadow>
        <boxGeometry args={[24.0, 0.24, 14.2]} />
      </mesh>
      {/* Front Architectural Entry Step */}
      <mesh position={[0, 0.06, 7.65]} material={_stageStepMat} receiveShadow>
        <boxGeometry args={[14.0, 0.12, 0.7]} />
      </mesh>

      {/* Glowing Perimeter LED Trim (dynamically shifts Cyan -> Gold -> MU Crimson!) */}
      <mesh position={[0, 0.25, 7.42]} material={perimeterLedMat}>
        <boxGeometry args={[24.0, 0.055, 0.08]} />
      </mesh>
      <mesh position={[-12.02, 0.25, 0.3]} material={perimeterLedMat}>
        <boxGeometry args={[0.08, 0.055, 14.2]} />
      </mesh>
      <mesh position={[12.02, 0.25, 0.3]} material={perimeterLedMat}>
        <boxGeometry args={[0.08, 0.055, 14.2]} />
      </mesh>
      <mesh position={[0, 0.25, -6.82]} material={_goldLedMat}>
        <boxGeometry args={[24.0, 0.055, 0.08]} />
      </mesh>

      {/* Smooth Wide Drive-Off Ramp on West-Front Flank so EV glides smoothly down toward HQ Exit Gate! */}
      <mesh position={[-12.6, 0.1, 3.1]} rotation={[0.02, 0.22, -0.09]} material={_stageDarkMat} receiveShadow>
        <boxGeometry args={[3.4, 0.16, 4.6]} />
      </mesh>

      {/* ================================================================= */}
      {/* 2. GRAND RED VELVET CARPET + GOLD STANCHION ROPES                 */}
      {/* ================================================================= */}
      <mesh position={[-0.2, 0.248, 3.8]} rotation={[-Math.PI / 2, 0, 0]} material={_redCarpetMat} receiveShadow>
        <planeGeometry args={[3.8, 7.4]} />
      </mesh>
      {[-2.12, 1.72].map((rx) => (
        <mesh key={rx} position={[rx, 0.254, 3.8]} rotation={[-Math.PI / 2, 0, 0]} material={_goldMat}>
          <planeGeometry args={[0.09, 7.4]} />
        </mesh>
      ))}
      <RedCarpetStanchions />

      {/* ================================================================= */}
      {/* 3. ILLUMINATED CIRCULAR EV SHOWCASE TURNTABLE PODIUM              */}
      {/* ================================================================= */}
      <group position={[-4.2, 0, -1.6]}>
        <mesh position={[0, 0.21, 0]} material={_stageDarkMat} receiveShadow>
          <cylinderGeometry args={[3.45, 3.68, 0.18, 44]} />
        </mesh>
        <mesh
          ref={haloRef}
          position={[0, 0.305, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={isSpecialGift ? _goldLedMat : isMuPhase ? _redLedMat : _cyanLedMat}
        >
          <ringGeometry args={[3.22, 3.42, 48]} />
        </mesh>
        <mesh position={[0, 0.302, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_goldLedMat}>
          <ringGeometry args={[2.9, 2.99, 48]} />
        </mesh>
        {/* Dramatic Focused Car Spotlight Beam during Special EV Gift Reveal! */}
        {(isSpecialGift || isFinale) && (
          <mesh position={[0, 4.0, 0]} material={_spotBeamGoldMat}>
            <coneGeometry args={[3.6, 7.6, 18, 1, true]} />
          </mesh>
        )}
      </group>

      {/* ================================================================= */}
      {/* 4. MONUMENTAL CONCERT TRUSS ARCH & GIANT 18.6m × 6.8m LED SCREEN  */}
      {/* ================================================================= */}
      <group position={[0, 0.24, -6.0]}>
        {/* Sculpted Titanium Main Towers */}
        {[-10.2, 10.2].map((px) => (
          <group key={px} position={[px, 3.75, 0]}>
            <mesh material={_stageTitaniumMat} castShadow>
              <boxGeometry args={[0.85, 7.5, 0.92]} />
            </mesh>
            <mesh position={[0, 0, 0.48]} material={isMuPhase ? _redLedMat : _goldLedMat}>
              <boxGeometry args={[0.14, 7.0, 0.05]} />
            </mesh>
          </group>
        ))}
        {/* Outer Illuminated Accent Light Columns */}
        {[-11.3, 11.3].map((px) => (
          <group key={`col-${px}`} position={[px, 3.1, 0.5]}>
            <mesh material={_stageDarkMat}>
              <boxGeometry args={[0.38, 6.2, 0.38]} />
            </mesh>
            <mesh position={[0, 0, 0.22]} material={perimeterLedMat}>
              <boxGeometry args={[0.12, 5.8, 0.06]} />
            </mesh>
          </group>
        ))}
        {/* Overhead Grand Concert Truss Bridge */}
        <mesh position={[0, 7.65, 0.2]} material={_stageTitaniumMat} castShadow>
          <boxGeometry args={[22.4, 0.72, 1.25]} />
        </mesh>
        <mesh position={[0, 7.26, 0.86]} material={perimeterLedMat}>
          <boxGeometry args={[21.4, 0.11, 0.08]} />
        </mesh>

        {/* Monumental 3D Metallic AT Emblem Crowning the Birthday Gala Arch */}
        <ATLogo3D position={[0, 8.95, 0.45]} scale={0.64} night={night || isCeremony} />

        {/* Giant High-Res Dynamic Multi-Scene LED Screen (18.6m × 6.8m!) */}
        <mesh position={[0, 3.65, 0.06]} material={_stageDarkMat}>
          <boxGeometry args={[19.2, 7.0, 0.42]} />
        </mesh>
        <mesh position={[0, 3.65, 0.29]}>
          <planeGeometry args={[18.6, 6.65]} />
          <meshStandardMaterial
            map={ledTex}
            emissive="#FFFFFF"
            emissiveMap={ledTex}
            emissiveIntensity={night ? 1.2 : 0.88}
            roughness={0.26}
          />
        </mesh>

        {/* Sweeping Overhead Stage Spotlights & Volumetric Light Cones */}
        <group ref={spotGroupRef}>
          {[-7.2, -3.6, 0, 3.6, 7.2].map((lx) => (
            <group key={lx} position={[lx, 7.25, 0.98]}>
              <mesh material={_stageDarkMat}>
                <cylinderGeometry args={[0.18, 0.26, 0.38, 8]} />
              </mesh>
              <mesh
                position={[0, -3.4, 2.3]}
                rotation={[-0.52, 0, 0]}
                material={isSpecialGift || isFinale ? _spotBeamGoldMat : _spotBeamCyanMat}
              >
                <coneGeometry args={[2.35, 7.4, 14, 1, true]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Main Stage Warm-Gold / Cyan Showcase Key Light (zero shadow cost!) */}
      <pointLight
        position={[0, 7.6, 2.4]}
        intensity={isSpecialGift || isFinale ? 38 : isCeremony || night ? 28 : 14}
        distance={38}
        decay={1.4}
        color={isMuPhase ? '#FFD6D6' : isSpecialGift || isFinale ? '#FFE7A3' : '#FFF8E7'}
      />

      {/* ================================================================= */}
      {/* 5. BIRTHDAY CAKE TABLE, 3-TIER CAKE, GIFT TABLE, FLOWERS, BALLOONS*/}
      {/* ================================================================= */}
      <VipCakePedestalTable3D pos={VIP_CAKE_TABLE_LOCAL} />
      {cakeOnTable && (
        <BirthdayCake3D
          position={[VIP_CAKE_TABLE_LOCAL[0], VIP_CAKE_TABLE_LOCAL[1] + 1.0, VIP_CAKE_TABLE_LOCAL[2]]}
          scale={1.0}
          extinguishedCount={candlesExtinguished}
          paused={paused}
        />
      )}

      {/* Luxury Wrapped Gift Boxes & Champagne Display Table */}
      <VipGiftTable3D pos={[7.6, 0.24, -2.0]} rotY={-0.32} />

      {/* 6 Tiered Luxury Floral Pedestals */}
      <FloralPedestal pos={[-10.8, 0.24, -4.6]} />
      <FloralPedestal pos={[10.8, 0.24, -4.6]} />
      <FloralPedestal pos={[-11.0, 0.24, 0.4]} />
      <FloralPedestal pos={[11.0, 0.24, 0.4]} />
      <FloralPedestal pos={[-10.6, 0.24, 6.2]} />
      <FloralPedestal pos={[10.6, 0.24, 6.2]} />

      {/* 6 Swaying Festive Metallic Balloon Bouquets */}
      <BalloonCluster pos={[-11.4, 0.24, -2.6]} phase={0.2} redTheme={isMuPhase} />
      <BalloonCluster pos={[11.4, 0.24, -2.6]} phase={1.4} redTheme={isMuPhase} />
      <BalloonCluster pos={[-11.3, 0.24, 3.0]} phase={2.7} redTheme={isMuPhase} />
      <BalloonCluster pos={[11.3, 0.24, 3.0]} phase={3.9} redTheme={isMuPhase} />
      <BalloonCluster pos={[-5.2, 0.24, 6.4]} phase={0.9} redTheme={isMuPhase} />
      <BalloonCluster pos={[5.2, 0.24, 6.4]} phase={4.8} redTheme={isMuPhase} />

      {/* Welcome Event Standee */}
      <group position={[7.4, 0.24, 6.3]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.82, 0]} material={_stageDarkMat}>
          <boxGeometry args={[2.1, 1.64, 0.16]} />
        </mesh>
        <mesh position={[0, 0.82, 0.06]} material={_goldMat}>
          <boxGeometry args={[2.16, 1.7, 0.04]} />
        </mesh>
        <Text position={[0, 1.12, 0.1]} fontSize={0.16} color="#FDE68A" anchorX="center" fontWeight="bold">
          HAPPY BIRTHDAY VIP
        </Text>
        <Text position={[0, 0.78, 0.1]} fontSize={0.18} color="#38E8FF" anchorX="center" fontWeight="bold">
          THẦY LÊ TRUNG HIẾU
        </Text>
        <Text position={[0, 0.44, 0.1]} fontSize={0.11} color="#E2E8F0" anchorX="center" fontWeight="bold">
          NGUYỄN ANH TUẤN MOTORS
        </Text>
      </group>

      {/* ================================================================= */}
      {/* 6. MANCHESTER UNITED STADIUM EFFECTS & SOUVENIR PHOTO CAMERA      */}
      {/* ================================================================= */}
      <MuStadiumEffects3D active={isMuPhase} />
      <GroupPhotoCamera3D active={isFinale} paused={paused} />

      {/* ================================================================= */}
      {/* 7. FULL CEREMONY CAST: CHỦ TỊCH + PHÓ CHỦ TỊCH + MU STAFF +       */}
      {/*    CAKE STAFF + 10 CHEERING STAFF LINING BOTH SIDES OF STAGE!     */}
      {/* ================================================================= */}
      {showAttendees && (
        <group name="vip-birthday-ceremony-cast">
          {/* 1. CHỦ TỊCH NGUYỄN ANH TUẤN (emp-chairman — exact identity, bespoke royal suit & gold tie!) */}
          <CeremonyPerson
            targetPos={chairmanPos}
            targetRotY={chairmanRotY}
            suitColor="#0B0F19"
            tieColor="#D4AF37"
            label="👑 CHỦ TỊCH NGUYỄN ANH TUẤN"
            isChairman
            pose={chairmanPose}
            speaking={speakingSpeaker === 'chairman'}
            showKey={isSpecialGift}
            paused={paused}
            phase={0.1}
          />

          {/* 2. PHÓ CHỦ TỊCH ĐỖ CHÍ HIẾU (emp-vice-chairman) */}
          <CeremonyPerson
            targetPos={viceChairmanPos}
            targetRotY={viceChairmanRotY}
            suitColor="#111827"
            tieColor="#38BDF8"
            label="PHÓ CHỦ TỊCH ĐỖ CHÍ HIẾU"
            pose={isDrivingAway ? 'wave' : isFinale ? 'photo_pose' : isMuPhase ? 'cheer' : isCeremony ? 'clap' : 'idle'}
            paused={paused}
            phase={0.55}
          />

          {/* 3. MAI DANH ĐỨC (emp-11 — Nhân viên phát biểu lời chúc Fan Manchester United!) */}
          <CeremonyPerson
            targetPos={muStaffPos}
            targetRotY={muStaffRotY}
            suitColor="#1E1B4B"
            tieColor="#DC2626"
            label={isMuPhase ? '🔴 MAI DANH ĐỨC · FAN QUỶ ĐỎ MU' : 'MAI DANH ĐỨC · MARKETING'}
            isMuAccent={isMuPhase}
            pose={muStaffPose}
            speaking={speakingSpeaker === 'mu_staff'}
            paused={paused}
            phase={1.1}
          />

          {/* 4. HOÀNG VIỆT ANH (emp-35 — Nhân viên mang bánh sinh nhật 3 tầng lên sân khấu!) */}
          <CeremonyPerson
            targetPos={cakeStaffPos}
            targetRotY={cakeStaffRotY}
            suitColor="#0E2439"
            tieColor="#F59E0B"
            label={staffCarryingCake ? '🎂 HOÀNG VIỆT ANH · MANG BÁNH' : undefined}
            pose={cakeStaffPose}
            carryCake={staffCarryingCake}
            cakeExtinguishedCount={candlesExtinguished}
            paused={paused}
            phase={1.7}
          />

          {/* 5. 10 CHEERING STAFF STANDING ON BOTH LEFT & RIGHT SIDES -> GATHERING FOR GROUP PHOTO! */}
          {WING_STAFF_SPECS.map((st, idx) => (
            <CeremonyPerson
              key={`wing-staff-${idx}`}
              targetPos={isFinale ? st.photoPos : st.wingPos}
              targetRotY={isFinale ? 0 : st.wingRotY}
              suitColor={st.suit}
              tieColor={st.tie}
              pose={
                isDrivingAway
                  ? 'wave'
                  : isFinale
                  ? 'photo_pose'
                  : isMuPhase
                  ? 'cheer'
                  : isCeremony
                  ? 'clap'
                  : 'idle'
              }
              paused={paused}
              phase={st.phase}
            />
          ))}
        </group>
      )}

      {/* ================================================================= */}
      {/* 8. GRAND PANORAMIC 3D FIREWORKS + FALLING CONFETTI & GLITTER      */}
      {/* ================================================================= */}
      <FireworksAndConfettiShow3D
        active={fireworksLive}
        confettiActive={confettiLive}
        redTheme={isMuPhase}
        intensityMode={isFinale || isSpecialGift ? 'finale' : 'normal'}
        effectLevel={effectLevel}
        paused={paused}
      />
    </group>
  );
};
