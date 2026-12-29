import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Employee } from '../../types';
import {
  buildPathToBoardroom,
  buildReturnPath,
  EmployeeNavState,
  getBoardroomSeat,
  getEmployeeHomePosition,
  MeetingPhase,
  Waypoint
} from './EmployeeNavigation';
import { applyHumanPose, HumanPoseMode } from './EmployeeAnimation';
import { HQ_CENTER } from './campusLayout';

interface EmployeeAvatar3DProps {
  employee: Employee;
  room?: import('../../types').Room;
  slotIndex: number;
  seatIndex: number;
  isSelected: boolean;
  onSelect: (employee: Employee) => void;
  showBadges: boolean;
  meetingPhase: MeetingPhase;
  isSpeaking?: boolean;
  chairmanSpeaking?: boolean;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
}

const SKIN_TONES = ['#F3C9A3', '#EBC098', '#F6D3B5', '#E2B28A', '#ECC4A0'];
// Pre-allocated scratch vectors for ZERO per-frame GC allocation
const _targetVec = new THREE.Vector3();
const _diffVec = new THREE.Vector3();
const _avatarWorldPos = new THREE.Vector3();

// Shared module-level humanoid geometries (cuts ~1,400 redundant GPU BufferGeometry allocations across 41 staff!)
const _hipsMaleGeo = new THREE.BoxGeometry(0.32, 0.14, 0.2);
const _hipsFemaleGeo = new THREE.BoxGeometry(0.34, 0.14, 0.2);
const _thighGeo = new THREE.CapsuleGeometry(0.072, 0.28, 5, 8);
const _shinGeo = new THREE.CapsuleGeometry(0.058, 0.26, 5, 8);
const _torsoMaleGeo = new THREE.CylinderGeometry(0.22, 0.17, 0.46, 12);
const _torsoFemaleGeo = new THREE.CylinderGeometry(0.19, 0.15, 0.46, 12);
const _shirtGeo = new THREE.BoxGeometry(0.125, 0.25, 0.06);
const _tieMaleGeo = new THREE.BoxGeometry(0.042, 0.24, 0.02);
const _tieFemaleGeo = new THREE.BoxGeometry(0.055, 0.24, 0.02);
const _upperArmGeo = new THREE.CapsuleGeometry(0.052, 0.22, 4, 8);
const _forearmGeo = new THREE.CapsuleGeometry(0.044, 0.17, 4, 8);
const _headGeo = new THREE.SphereGeometry(0.155, 14, 14);
const _hairCrownGeo = new THREE.SphereGeometry(0.162, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
const _ringStdGeo = new THREE.RingGeometry(0.36, 0.44, 24);
const _ringSpeakGeo = new THREE.RingGeometry(0.36, 0.56, 24);

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export const EmployeeAvatar3D: React.FC<EmployeeAvatar3DProps> = React.memo(({
  employee,
  room,
  slotIndex,
  seatIndex,
  isSelected,
  onSelect,
  showBadges,
  meetingPhase,
  isSpeaking = false,
  chairmanSpeaking = false,
  onNavStateChange
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  // Close-up micro-detail LOD groups (eyes, brows, nose, mouth, glasses, cuffs, pins, belt, shoes — toggled < 44m!)
  const torsoDetailRef = useRef<THREE.Group>(null);
  const headDetailRef = useRef<THREE.Group>(null);
  const leftArmDetailRef = useRef<THREE.Group>(null);
  const rightArmDetailRef = useRef<THREE.Group>(null);
  const leftShoeRef = useRef<THREE.Mesh>(null);
  const rightShoeRef = useRef<THREE.Mesh>(null);
  const detailInitRef = useRef(false);
  const detailVisibleRef = useRef(false);

  const [hovered, setHovered] = useState(false);

  const home = getEmployeeHomePosition(employee, room, slotIndex);
  const floor = home.floor ?? room?.floor ?? employee.floor ?? 2;
  const seat = getBoardroomSeat(employee, seatIndex);
  const homeRotY = home.rotY ?? Math.PI;
  const homePose: HumanPoseMode =
    home.pose ?? (employee.status === 'Working' ? 'seated_typing' : 'idle');

  const curPos = useRef(new THREE.Vector3(home.x, home.y, home.z));
  const curRotY = useRef(homeRotY);
  const pathRef = useRef<Waypoint[]>([]);
  const pathIdx = useRef(0);
  const delayRef = useRef(0);
  const lastReported = useRef<EmployeeNavState>('at_desk');
  const forwardCache = useRef<Waypoint[]>([]);
  const frameTick = useRef(seatIndex % 8);
  const poseInitialized = useRef(false);

  const report = (next: EmployeeNavState) => {
    if (lastReported.current !== next) {
      lastReported.current = next;
      onNavStateChange?.(employee.id, next);
    }
  };

  // Trigger waypoint navigation whenever meetingPhase changes
  useEffect(() => {
    if (meetingPhase === 'summoning') {
      const forward = buildPathToBoardroom(home, floor, seat);
      forwardCache.current = forward;
      pathRef.current = forward;
      pathIdx.current = 1;
      delayRef.current = Math.min(seatIndex * 0.42, 6.2);
      report('walking');
    } else if (meetingPhase === 'returning') {
      const fwd =
        forwardCache.current.length > 1
          ? forwardCache.current
          : buildPathToBoardroom(home, floor, seat);
      pathRef.current = buildReturnPath(fwd);
      pathIdx.current = 1;
      delayRef.current = Math.min(seatIndex * 0.35, 5.0);
      report('walking');
    } else if (meetingPhase === 'idle') {
      curPos.current.set(home.x, home.y, home.z);
      curRotY.current = homeRotY;
      pathRef.current = [];
      report('at_desk');
    }
  }, [meetingPhase]);

  useFrame(({ clock, camera }, delta) => {
    if (!rootRef.current || document.hidden) return;
    _avatarWorldPos.set(
      HQ_CENTER[0] + curPos.current.x,
      curPos.current.y + 1.0,
      HQ_CENTER[2] + curPos.current.z
    );
    const distSq = camera.position.distanceToSquared(_avatarWorldPos);

    // Frame-1 & periodic Close-Up Micro-Detail LOD (keeps ALL 41 staff 100% visible through glass at 15 draw calls vs 52!)
    const wantDetail = isSelected || isSpeaking || meetingPhase !== 'idle' || distSq <= 44 * 44;
    if (!detailInitRef.current || detailVisibleRef.current !== wantDetail) {
      detailInitRef.current = true;
      detailVisibleRef.current = wantDetail;
      if (torsoDetailRef.current) torsoDetailRef.current.visible = wantDetail;
      if (headDetailRef.current) headDetailRef.current.visible = wantDetail;
      if (leftArmDetailRef.current) leftArmDetailRef.current.visible = wantDetail;
      if (rightArmDetailRef.current) rightArmDetailRef.current.visible = wantDetail;
      if (leftShoeRef.current) leftShoeRef.current.visible = wantDetail;
      if (rightShoeRef.current) rightShoeRef.current.visible = wantDetail;
    }

    // Distance-based animation throttling for idle desk/showroom avatars (NEVER throttled during meetings or speaking!)
    if (meetingPhase === 'idle' && !isSpeaking && !isSelected && poseInitialized.current) {
      frameTick.current += 1;
      if (distSq > 110 * 110) {
        if (frameTick.current % 8 !== 0) return;
      } else if (distSq > 46 * 46) {
        if (frameTick.current % 3 !== 0) return;
      }
    }
    poseInitialized.current = true;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime() + seatIndex * 0.63;

    if (ringRef.current) {
      ringRef.current.rotation.z = t * (isSpeaking ? 2.5 : 0.8);
    }

    let pose: HumanPoseMode = 'idle';

    // Handle active navigation along waypoints (zero per-frame allocations)
    if (
      (meetingPhase === 'summoning' || meetingPhase === 'returning') &&
      pathRef.current.length > 0 &&
      pathIdx.current < pathRef.current.length
    ) {
      if (delayRef.current > 0) {
        delayRef.current -= dt;
        pose = 'idle';
      } else {
        const target = pathRef.current[pathIdx.current];
        _targetVec.set(target.x, target.y, target.z);
        _diffVec.subVectors(_targetVec, curPos.current);
        const dist = _diffVec.length();

        const speed = target.mode === 'elevator' ? 5.2 : 4.2;
        if (dist <= speed * dt + 0.08) {
          curPos.current.copy(_targetVec);
          pathIdx.current += 1;
          if (pathIdx.current >= pathRef.current.length) {
            if (meetingPhase === 'summoning') {
              curRotY.current = seat.rotationY;
              report('seated');
            } else {
              curRotY.current = homeRotY;
              report('at_desk');
            }
          }
        } else {
          _diffVec.multiplyScalar(1 / dist);
          curPos.current.addScaledVector(_diffVec, speed * dt);
          if (target.mode === 'elevator') {
            pose = 'elevator';
            report('elevator');
          } else {
            pose = 'walking';
            report('walking');
            const lookYaw = Math.atan2(_diffVec.x, _diffVec.z);
            curRotY.current = lerpAngle(curRotY.current, lookYaw, Math.min(1, dt * 10));
          }
        }
      }
    } else if (meetingPhase === 'summoning' || meetingPhase === 'ongoing' || meetingPhase === 'paused') {
      // Arrived at Boardroom seat — smoothly face conference table / speaker
      curPos.current.set(seat.x, seat.y, seat.z);
      curRotY.current = lerpAngle(curRotY.current, seat.rotationY, Math.min(1, dt * 10));
      if (isSpeaking) {
        pose = 'presenting';
        report('presenting');
      } else if (chairmanSpeaking && !seat.isChairman) {
        pose = 'listening';
        report('seated');
      } else {
        pose = 'sitting';
        report('seated');
      }
    } else {
      // Exact assigned desk / showroom work pose & mathematically aligned orientation
      curPos.current.set(home.x, home.y, home.z);
      curRotY.current = lerpAngle(curRotY.current, homeRotY, Math.min(1, dt * 8));
      pose =
        homePose === 'seated_typing' || homePose === 'typing'
          ? 'seated_typing'
          : homePose === 'meeting'
          ? 'meeting'
          : homePose === 'presenting'
          ? 'presenting'
          : 'idle';
      report('at_desk');
    }

    rootRef.current.position.copy(curPos.current);
    rootRef.current.rotation.y = curRotY.current;

    applyHumanPose(
      {
        leftArm: leftArmRef.current,
        rightArm: rightArmRef.current,
        leftForearm: leftForearmRef.current,
        rightForearm: rightForearmRef.current,
        leftLeg: leftLegRef.current,
        rightLeg: rightLegRef.current,
        leftShin: leftShinRef.current,
        rightShin: rightShinRef.current,
        head: headRef.current,
        torso: torsoRef.current
      },
      pose,
      t
    );
  });

  const skinColor = SKIN_TONES[seatIndex % SKIN_TONES.length];
  const isFemale = employee.gender === 'female';
  // STRICTLY ONLY Nguyễn Anh Tuấn = Chairman & Đỗ Chí Hiếu = Vice Chairman (NEVER Trần Đức Anh!)
  const isChairman = employee.id === 'emp-chairman' || employee.accessRole === 'chairman';
  const isViceChairman = employee.id === 'emp-vice-chairman' || employee.accessRole === 'vice_chairman';
  const isExecutive =
    isChairman ||
    isViceChairman ||
    employee.departmentId === 'dept-exec' ||
    /giám đốc|trưởng phòng/i.test(employee.role || '');
  const isShowroom = floor === 1 || ['emp-32', 'emp-33', 'emp-34', 'emp-35'].includes(employee.id);
  const isTechRole = ['dept-rd', 'dept-eng', 'dept-it', 'dept-qc', 'dept-design', 'dept-prod'].includes(
    employee.departmentId || ''
  );
  const hasGlasses =
    !isChairman &&
    (seatIndex % 3 === 1 || employee.departmentId === 'dept-it' || employee.departmentId === 'dept-rd');
  const hairStyle = seatIndex % 3;

  // Refined corporate attire palette matching exact rank
  const jacketColor = isChairman
    ? '#0B0F19'
    : isViceChairman
    ? '#111A2E'
    : isShowroom
    ? '#1B2230'
    : employee.suitColor || '#1E293B';
  const pantsColor = isChairman || isViceChairman ? '#0B0F19' : isFemale ? '#1B2434' : '#121824';
  const tieColor = isChairman
    ? '#D4AF37'
    : isViceChairman
    ? '#00C8FF'
    : isShowroom
    ? '#00C8FF'
    : isExecutive
    ? '#C8A84E'
    : employee.avatarColor || '#38BDF8';
  const shirtColor = isTechRole && !isExecutive ? '#E2E8F0' : '#F8FAFC';

  return (
    <group
      ref={rootRef}
      position={[home.x, home.y, home.z]}
      rotation={[0, homeRotY, 0]}
      scale={isFemale ? 0.96 : 1.02}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(employee);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Subtle Selection / Speaker Ground Ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={isSpeaking ? _ringSpeakGeo : _ringStdGeo}
      >
        <meshBasicMaterial
          color={
            isSpeaking
              ? '#22D3EE'
              : isChairman
              ? '#D4AF37'
              : isViceChairman
              ? '#00C8FF'
              : isSelected
              ? '#D4AF37'
              : hovered
              ? '#38BDF8'
              : employee.avatarColor
          }
          transparent
          opacity={isSpeaking ? 0.98 : isSelected || hovered || isChairman || isViceChairman ? 0.88 : 0.34}
        />
      </mesh>

      {/* Anatomically Balanced Articulated Humanoid Rig (Local Forward = +Z!) */}
      <group ref={torsoRef} position={[0, 1.0, 0]}>
        {/* Hips / Pelvis (always visible) */}
        <mesh position={[0, -0.2, 0]} geometry={isFemale ? _hipsFemaleGeo : _hipsMaleGeo}>
          <meshStandardMaterial color={pantsColor} roughness={0.55} />
        </mesh>

        {/* Left Leg (full articulated leg always visible; dress shoe in close-up LOD!) */}
        <group ref={leftLegRef} position={[-0.1, -0.24, 0]}>
          <mesh position={[0, -0.2, 0]} geometry={_thighGeo}>
            <meshStandardMaterial color={pantsColor} roughness={0.5} />
          </mesh>
          <group ref={leftShinRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.18, 0]} geometry={_shinGeo}>
              <meshStandardMaterial color={pantsColor} roughness={0.5} />
            </mesh>
            <mesh ref={leftShoeRef} visible={false} position={[0, -0.34, 0.06]}>
              <boxGeometry args={[0.11, 0.075, 0.23]} />
              <meshStandardMaterial color="#090D16" roughness={0.24} metalness={0.38} />
            </mesh>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.1, -0.24, 0]}>
          <mesh position={[0, -0.2, 0]} geometry={_thighGeo}>
            <meshStandardMaterial color={pantsColor} roughness={0.5} />
          </mesh>
          <group ref={rightShinRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.18, 0]} geometry={_shinGeo}>
              <meshStandardMaterial color={pantsColor} roughness={0.5} />
            </mesh>
            <mesh ref={rightShoeRef} visible={false} position={[0, -0.34, 0.06]}>
              <boxGeometry args={[0.11, 0.075, 0.23]} />
              <meshStandardMaterial color="#090D16" roughness={0.24} metalness={0.38} />
            </mesh>
          </group>
        </group>

        {/* Tailored Suit Torso + Crisp Shirt + Role Tie (ALWAYS visible through glass!) */}
        <mesh position={[0, 0.08, 0]} geometry={isFemale ? _torsoFemaleGeo : _torsoMaleGeo} castShadow={isShowroom}>
          <meshStandardMaterial color={jacketColor} roughness={0.42} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.18, 0.155]} geometry={_shirtGeo}>
          <meshStandardMaterial color={shirtColor} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.13, 0.19]} geometry={isFemale ? _tieFemaleGeo : _tieMaleGeo}>
          <meshStandardMaterial
            color={tieColor}
            emissive={isChairman ? '#D4AF37' : isShowroom ? '#00C8FF' : '#000000'}
            emissiveIntensity={isChairman ? 0.42 : isShowroom ? 0.24 : 0}
            roughness={0.32}
          />
        </mesh>

        {/* Close-Up Torso Accessories (belt, buckle, lapels, executive pin, pocket square, tech lanyard, neck) */}
        <group ref={torsoDetailRef} visible={false}>
          <mesh position={[0, -0.14, 0.005]}>
            <boxGeometry args={[isFemale ? 0.35 : 0.33, 0.036, 0.21]} />
            <meshStandardMaterial color="#0A0D12" roughness={0.35} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.14, 0.112]}>
            <boxGeometry args={[0.055, 0.034, 0.015]} />
            <meshStandardMaterial color={isExecutive ? '#D4AF37' : '#94A3B8'} metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[-0.072, 0.18, 0.168]} rotation={[0, 0, -0.18]}>
            <boxGeometry args={[0.048, 0.25, 0.032]} />
            <meshStandardMaterial color={jacketColor} roughness={0.36} metalness={0.24} />
          </mesh>
          <mesh position={[0.072, 0.18, 0.168]} rotation={[0, 0, 0.18]}>
            <boxGeometry args={[0.048, 0.25, 0.032]} />
            <meshStandardMaterial color={jacketColor} roughness={0.36} metalness={0.24} />
          </mesh>
          {isExecutive ? (
            <>
              <mesh position={[0.11, 0.21, 0.185]}>
                <sphereGeometry args={[0.019, 8, 8]} />
                <meshStandardMaterial color="#D4AF37" metalness={0.95} roughness={0.15} />
              </mesh>
              <mesh position={[-0.11, 0.17, 0.182]} rotation={[0, 0, 0.1]}>
                <boxGeometry args={[0.055, 0.022, 0.014]} />
                <meshStandardMaterial color={isChairman ? '#FDE68A' : '#E2E8F0'} roughness={0.3} />
              </mesh>
            </>
          ) : isShowroom ? (
            <mesh position={[0.105, 0.20, 0.185]}>
              <boxGeometry args={[0.06, 0.026, 0.014]} />
              <meshStandardMaterial color="#E2E8F0" emissive="#00C8FF" emissiveIntensity={0.35} metalness={0.85} roughness={0.2} />
            </mesh>
          ) : isTechRole ? (
            <group position={[0.05, 0.06, 0.196]}>
              <mesh position={[0, 0.11, -0.004]}>
                <boxGeometry args={[0.014, 0.18, 0.008]} />
                <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={0.28} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.068, 0.095, 0.012]} />
                <meshStandardMaterial color="#F1F5F9" roughness={0.3} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0.032, 0.007]}>
                <boxGeometry args={[0.06, 0.016, 0.004]} />
                <meshStandardMaterial color="#0284C7" />
              </mesh>
            </group>
          ) : (
            <mesh position={[0.11, 0.21, 0.185]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
            </mesh>
          )}
          <mesh position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.055, 0.064, 0.11, 10]} />
            <meshStandardMaterial color={skinColor} roughness={0.48} />
          </mesh>
        </group>

        {/* Left Articulated Arm (Core always visible; cuff/watch/hand in close-up LOD) */}
        <group ref={leftArmRef} position={[isFemale ? -0.22 : -0.25, 0.26, 0]}>
          <mesh position={[0, -0.14, 0]} geometry={_upperArmGeo}>
            <meshStandardMaterial color={jacketColor} roughness={0.42} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.11, 0]} geometry={_forearmGeo}>
              <meshStandardMaterial color={jacketColor} roughness={0.42} />
            </mesh>
            <group ref={leftArmDetailRef} visible={false}>
              <mesh position={[0, -0.205, 0]}>
                <cylinderGeometry args={[0.043, 0.042, 0.032, 8]} />
                <meshStandardMaterial color={shirtColor} roughness={0.35} />
              </mesh>
              {isExecutive && (
                <mesh position={[0, -0.22, 0]}>
                  <cylinderGeometry args={[0.045, 0.045, 0.018, 8]} />
                  <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.18} />
                </mesh>
              )}
              <mesh position={[0, -0.245, 0]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshStandardMaterial color={skinColor} roughness={0.5} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Right Articulated Arm */}
        <group ref={rightArmRef} position={[isFemale ? 0.22 : 0.25, 0.26, 0]}>
          <mesh position={[0, -0.14, 0]} geometry={_upperArmGeo}>
            <meshStandardMaterial color={jacketColor} roughness={0.42} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.11, 0]} geometry={_forearmGeo}>
              <meshStandardMaterial color={jacketColor} roughness={0.42} />
            </mesh>
            <group ref={rightArmDetailRef} visible={false}>
              <mesh position={[0, -0.205, 0]}>
                <cylinderGeometry args={[0.043, 0.042, 0.032, 8]} />
                <meshStandardMaterial color={shirtColor} roughness={0.35} />
              </mesh>
              <mesh position={[0, -0.245, 0]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshStandardMaterial color={skinColor} roughness={0.5} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Sculpted Natural Head + Styled Hair Crown (ALWAYS visible; fine face features in close-up LOD!) */}
        <group ref={headRef} position={[0, 0.52, 0]}>
          <mesh geometry={_headGeo}>
            <meshStandardMaterial color={skinColor} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.05, -0.015]} geometry={_hairCrownGeo}>
            <meshStandardMaterial color={employee.hairColor} roughness={0.62} />
          </mesh>

          <group ref={headDetailRef} visible={false}>
            <mesh position={[0, -0.06, 0.04]}>
              <sphereGeometry args={[0.115, 12, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.45} />
            </mesh>
            {[-0.055, 0.055].map((ex) => (
              <group key={ex} position={[ex, 0.015, 0.138]}>
                <mesh>
                  <sphereGeometry args={[0.017, 8, 8]} />
                  <meshStandardMaterial color="#0F172A" />
                </mesh>
                <mesh position={[0, 0.046, 0]}>
                  <boxGeometry args={[0.05, 0.01, 0.01]} />
                  <meshStandardMaterial color={employee.hairColor} />
                </mesh>
              </group>
            ))}
            {hasGlasses && (
              <group position={[0, 0.016, 0.155]}>
                <mesh position={[-0.056, 0, 0]}>
                  <boxGeometry args={[0.068, 0.042, 0.01]} />
                  <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.2} transparent opacity={0.45} />
                </mesh>
                <mesh position={[0.056, 0, 0]}>
                  <boxGeometry args={[0.068, 0.042, 0.01]} />
                  <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.2} transparent opacity={0.45} />
                </mesh>
                <mesh position={[0, 0.008, 0.002]}>
                  <boxGeometry args={[0.045, 0.008, 0.008]} />
                  <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
                </mesh>
              </group>
            )}
            <mesh position={[0, -0.015, 0.155]}>
              <coneGeometry args={[0.017, 0.044, 6]} />
              <meshStandardMaterial color={skinColor} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.075, 0.14]}>
              <boxGeometry args={[0.055, 0.012, 0.012]} />
              <meshStandardMaterial color={isFemale ? '#B85D63' : '#9F5F4A'} roughness={0.5} />
            </mesh>
            {[-0.152, 0.152].map((ex) => (
              <mesh key={ex} position={[ex, -0.005, 0]}>
                <sphereGeometry args={[0.032, 8, 8]} />
                <meshStandardMaterial color={skinColor} roughness={0.5} />
              </mesh>
            ))}
            {isFemale ? (
              hairStyle === 0 ? (
                <>
                  <mesh position={[0, 0.13, -0.14]}>
                    <sphereGeometry args={[0.088, 10, 10]} />
                    <meshStandardMaterial color={employee.hairColor} roughness={0.6} />
                  </mesh>
                  <mesh position={[-0.125, -0.01, 0.015]}>
                    <capsuleGeometry args={[0.038, 0.12, 5, 8]} />
                    <meshStandardMaterial color={employee.hairColor} roughness={0.62} />
                  </mesh>
                  <mesh position={[0.125, -0.01, 0.015]}>
                    <capsuleGeometry args={[0.038, 0.12, 5, 8]} />
                    <meshStandardMaterial color={employee.hairColor} roughness={0.62} />
                  </mesh>
                </>
              ) : (
                <>
                  <mesh position={[0, -0.05, -0.1]}>
                    <capsuleGeometry args={[0.11, hairStyle === 1 ? 0.14 : 0.22, 5, 8]} />
                    <meshStandardMaterial color={employee.hairColor} roughness={0.62} />
                  </mesh>
                  <mesh position={[-0.13, -0.02, 0.01]}>
                    <capsuleGeometry args={[0.042, 0.15, 5, 8]} />
                    <meshStandardMaterial color={employee.hairColor} roughness={0.62} />
                  </mesh>
                  <mesh position={[0.13, -0.02, 0.01]}>
                    <capsuleGeometry args={[0.042, 0.15, 5, 8]} />
                    <meshStandardMaterial color={employee.hairColor} roughness={0.62} />
                  </mesh>
                </>
              )
            ) : hairStyle === 0 ? (
              <mesh position={[0, 0.14, 0.055]} rotation={[0.26, 0, 0]}>
                <boxGeometry args={[0.205, 0.06, 0.145]} />
                <meshStandardMaterial color={employee.hairColor} roughness={0.6} />
              </mesh>
            ) : hairStyle === 1 ? (
              <mesh position={[0.02, 0.132, 0.04]} rotation={[0.16, 0.1, -0.08]}>
                <boxGeometry args={[0.21, 0.05, 0.15]} />
                <meshStandardMaterial color={employee.hairColor} roughness={0.62} />
              </mesh>
            ) : (
              <mesh position={[0, 0.125, 0.025]}>
                <sphereGeometry args={[0.158, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
                <meshStandardMaterial color={employee.hairColor} roughness={0.65} />
              </mesh>
            )}
          </group>
        </group>
      </group>

      {/* Clean Floating Badge when selected, speaking, or hovered */}
      {(showBadges || isSpeaking || hovered) && (
        <Html position={[0, 1.98, 0]} center distanceFactor={20} zIndexRange={[20, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(employee);
            }}
            className={`whitespace-nowrap rounded-lg border px-2 py-0.5 text-[10px] font-bold shadow-lg transition ${
              isSpeaking
                ? 'border-cyan-400 bg-cyan-950 text-cyan-200 scale-105'
                : isChairman
                ? 'border-[#D4AF37] bg-[#0B1730] text-[#FDE68A]'
                : isViceChairman
                ? 'border-cyan-400 bg-[#0B1730] text-cyan-200'
                : 'border-slate-600/80 bg-[#0E1726]/95 text-slate-100'
            }`}
          >
            {isSpeaking ? '🎙 ' : isChairman ? '👑 Chủ tịch · ' : isViceChairman ? '⭐ Phó Chủ tịch · ' : ''}
            {employee.name}
          </button>
        </Html>
      )}
    </group>
  );
});
