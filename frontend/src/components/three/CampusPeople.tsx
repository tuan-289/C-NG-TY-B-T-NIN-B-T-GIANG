import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Employee, Room } from '../../types';
import { EmployeeAvatar3D } from './EmployeeAvatar3D';
import { EmployeeNavState, MeetingPhase } from './EmployeeNavigation';
import { HQ_CENTER, QualityLevel } from './campusLayout';
import { EXACT_41_SEAT_MAP, T2_FLOOR_Y } from './hqFloor2Layout';

interface CampusPeopleProps {
  employees: Employee[];
  rooms: Room[];
  activeFloor: number | null;
  facadeVisible?: boolean;
  quality?: QualityLevel;
  showLabels: boolean;
  meetingPhase: MeetingPhase;
  speakingEmployeeId?: string | null;
  chairmanSpeaking?: boolean;
  vipHiddenEmployeeIds?: string[]; // Temporarily hides static desk clone for staff actively participating in VIP Journey!
  onSelectEmployee: (employee: Employee) => void;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
  selectedEmployeeId?: string;
}

const T2CorridorWalker: React.FC<{ startX: number; z: number; minX: number; maxX: number; speed: number; suitColor: string; dir: 1 | -1 }> = ({
  startX,
  z,
  minX,
  maxX,
  speed,
  suitColor,
  dir
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Mesh>(null);
  const rightLeg = useRef<THREE.Mesh>(null);
  const xRef = useRef(startX);

  useFrame(({ clock }, delta) => {
    if (!rootRef.current || document.hidden) return;
    xRef.current += dir * speed * Math.min(delta, 0.05);
    if (dir === 1 && xRef.current > maxX) xRef.current = minX;
    if (dir === -1 && xRef.current < minX) xRef.current = maxX;
    rootRef.current.position.x = xRef.current;
    const swing = Math.sin(clock.elapsedTime * 5.0 + startX) * 0.34;
    if (leftLeg.current) leftLeg.current.rotation.x = swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing;
  });

  return (
    <group ref={rootRef} position={[startX, T2_FLOOR_Y, z]} rotation={[0, dir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]} scale={0.88}>
      <mesh ref={leftLeg} position={[-0.08, 0.36, 0]}>
        <capsuleGeometry args={[0.065, 0.44, 6, 8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} />
      </mesh>
      <mesh ref={rightLeg} position={[0.08, 0.36, 0]}>
        <capsuleGeometry args={[0.065, 0.44, 6, 8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[0.18, 0.14, 0.46, 10]} />
        <meshStandardMaterial color={suitColor} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.44, 0]}>
        <sphereGeometry args={[0.145, 12, 12]} />
        <meshStandardMaterial color="#F1C27D" roughness={0.5} />
      </mesh>
    </group>
  );
};

/**
 * Renders ALL 41 unique employees (emp-01..emp-41) inside the 2-floor HQ:
 * - 4 stationed in Tầng 1 EV Showroom
 * - 37 stationed at exact desks/chairs across ALL Floor 2 offices
 * During Company Meetings, ALL 41 navigate cleanly to the Tầng 2 Boardroom!
 */
export const CampusPeople: React.FC<CampusPeopleProps> = React.memo(({
  employees,
  rooms,
  activeFloor,
  facadeVisible = true,
  quality = 'balanced',
  showLabels,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  vipHiddenEmployeeIds = [],
  onSelectEmployee,
  onNavStateChange,
  selectedEmployeeId
}) => {
  const roomMap = useMemo(() => {
    const map = new Map<string, Room>();
    rooms.forEach((r) => map.set(r.id, r));
    return map;
  }, [rooms]);

  const ordered = useMemo(() => {
    const rankOf = (id: string) => (id === 'emp-chairman' ? 0 : id === 'emp-vice-chairman' ? 1 : 2);
    const sorted = [...employees].sort((a, b) => {
      const ra = rankOf(a.id);
      const rb = rankOf(b.id);
      if (ra !== rb) return ra - rb;
      return a.code.localeCompare(b.code);
    });
    const slotCounts = new Map<string, number>();
    return sorted.map((emp, seatIndex) => {
      const assigned = EXACT_41_SEAT_MAP[emp.id];
      const rid = assigned?.roomId ?? emp.roomId;
      const room = roomMap.get(rid);
      const slotIndex = slotCounts.get(rid) ?? 0;
      slotCounts.set(rid, slotIndex + 1);
      return {
        employee: emp,
        room,
        floor: assigned?.floor ?? room?.floor ?? 2,
        slotIndex,
        seatIndex
      };
    });
  }, [employees, roomMap]);

  // ALWAYS keep ALL 37 Floor 2 staff + 4 Showroom staff rendered whenever their floor is visible,
  // so every office on Floor 2 shows live working employees clearly through the transparent glass facade!
  // Performance is preserved via lightweight Distance-LOD inside EmployeeAvatar3D (-79% draw calls from afar!).
  const showFloor2Staff = activeFloor === null || activeFloor === 2 || !facadeVisible || meetingPhase !== 'idle';

  return (
    <group position={HQ_CENTER} name="campus-people-41-exact">
      {ordered.map(({ employee, room, floor, slotIndex, seatIndex }) => {
        // Avoid duplicating staff currently acting live inside the VIP Customer Journey!
        if (vipHiddenEmployeeIds.includes(employee.id)) return null;
        // In Floor 2 Cutaway mode show ALL 37 Floor 2 staff clearly; in Floor 1 show all 4 Showroom staff
        const hiddenByFloorFilter =
          meetingPhase === 'idle' && activeFloor !== null && floor !== activeFloor;
        if (hiddenByFloorFilter) return null;

        return (
          <EmployeeAvatar3D
            key={employee.id}
            employee={employee}
            room={room}
            slotIndex={slotIndex}
            seatIndex={seatIndex}
            isSelected={selectedEmployeeId === employee.id}
            onSelect={onSelectEmployee}
            showBadges={
              showLabels &&
              (selectedEmployeeId === employee.id ||
                meetingPhase !== 'idle' ||
                (activeFloor === 2 && employee.role.includes('Trưởng')) ||
                employee.id === 'emp-chairman' ||
                employee.id === 'emp-vice-chairman')
            }
            meetingPhase={meetingPhase}
            isSpeaking={
              speakingEmployeeId === employee.id ||
              (chairmanSpeaking && employee.id === 'emp-chairman')
            }
            chairmanSpeaking={chairmanSpeaking}
            onNavStateChange={onNavStateChange}
          />
        );
      })}

      {/* Lively subtle corridor walkers on Tầng 2 central boulevard (visible whenever Floor 2 is visible!) */}
      {showFloor2Staff && (activeFloor === 2 || activeFloor === null) && meetingPhase === 'idle' && (
        <>
          <T2CorridorWalker startX={-24} z={0.6} minX={-38} maxX={-8} speed={1.4} suitColor="#1E3A5F" dir={1} />
          <T2CorridorWalker startX={20} z={-0.6} minX={8} maxX={38} speed={1.2} suitColor="#0F766E" dir={-1} />
        </>
      )}
    </group>
  );
});
