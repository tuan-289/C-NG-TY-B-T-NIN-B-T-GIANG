import { Employee, Room } from '../../types';
import { EXACT_41_SEAT_MAP, T1_FLOOR_TOP, T2_FLOOR_Y } from './hqFloor2Layout';

export type MeetingPhase = 'idle' | 'summoning' | 'ongoing' | 'paused' | 'returning';
export type EmployeeNavState = 'at_desk' | 'walking' | 'elevator' | 'seated' | 'presenting';

export interface Waypoint {
  x: number;
  y: number;
  z: number;
  mode: 'walk' | 'elevator';
}

export interface BoardroomSeat {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  isChairman?: boolean;
  isViceChairman?: boolean;
}

// === TẦNG 2 GRAND CORPORATE BOARDROOM (x: -14..+14, z: -21.5..-2.5, centered at (0, T2_FLOOR_Y, -12.0)) ===
export const BOARDROOM_FLOOR_Y = T2_FLOOR_Y;
export const BOARDROOM_CENTER_X = 0;
export const BOARDROOM_CENTER_Z = -12.0;

/**
 * Generates deterministic, non-overlapping seat positions around the grand 19.2m
 * Floor 2 Boardroom conference table:
 * - Head seat: CHỦ TỊCH NGUYỄN ANH TUẤN (emp-chairman)
 * - Front-right seat beside Chairman: PHÓ CHỦ TỊCH ĐỖ CHÍ HIẾU (emp-vice-chairman)
 * - All 41 employees cleanly seated along North & South table sides (total 43 seats!)
 */
export function getBoardroomSeat(employee: Employee, seatIndex: number): BoardroomSeat {
  const y = BOARDROOM_FLOOR_Y;
  if (employee.id === 'emp-chairman') {
    return {
      x: -10.4,
      y,
      z: -12.0,
      rotationY: Math.PI / 2,
      isChairman: true
    };
  }
  if (employee.id === 'emp-vice-chairman') {
    return {
      x: -9.3,
      y,
      z: -14.8,
      rotationY: 0,
      isViceChairman: true
    };
  }

  // Distribute all 41 regular staff cleanly along North & South sides (x = -8.4..+9.6)
  const idx = Math.max(0, seatIndex - 1);
  const sideNorth = idx % 2 === 1;
  const col = Math.floor(idx / 2);
  const x = -8.4 + col * 0.88;

  return {
    x: Math.min(9.5, x),
    y,
    z: sideNorth ? -14.8 : -9.2,
    rotationY: sideNorth ? 0 : Math.PI
  };
}

/**
 * Computes an employee's exact authoritative workstation inside HQ-local space
 * using EXACT_41_SEAT_MAP so NO employee ever floats, overlaps, or clips into walls/desks!
 */
export function getEmployeeHomePosition(
  employee: Employee,
  room: Room | undefined,
  slotIndex: number
): {
  x: number;
  y: number;
  z: number;
  rotY?: number;
  pose?: 'seated_typing' | 'typing' | 'meeting' | 'presenting' | 'idle' | 'walking';
  floor?: number;
} {
  const assigned = EXACT_41_SEAT_MAP[employee.id];
  if (assigned) {
    return {
      x: assigned.x,
      y: assigned.y,
      z: assigned.z,
      rotY: assigned.rotY,
      pose: assigned.pose,
      floor: assigned.floor
    };
  }
  const slotOffsetX = (slotIndex % 4) * 3.0 - 4.5;
  const slotOffsetZ = Math.floor(slotIndex / 4) * 2.2 - 1.2;
  return {
    x: (room?.posX ?? employee.posX) + slotOffsetX,
    y: room?.floor === 1 ? T1_FLOOR_TOP : T2_FLOOR_Y,
    z: (room?.posZ ?? employee.posZ) + slotOffsetZ,
    rotY: Math.PI,
    pose: 'seated_typing',
    floor: room?.floor ?? 2
  };
}

/**
 * Builds an obstacle-free corridor + elevator waypoint path from Tầng 1 Showroom
 * or ANY Tầng 2 office straight into the Tầng 2 Boardroom!
 */
export function buildPathToBoardroom(
  home: { x: number; y: number; z: number },
  floor: number,
  seat: BoardroomSeat
): Waypoint[] {
  const corridorZ = 0.0; // Wide 5m central T2 corridor!
  const pts: Waypoint[] = [{ x: home.x, y: home.y, z: home.z, mode: 'walk' }];

  if (floor === 1) {
    pts.push({ x: home.x, y: T1_FLOOR_TOP, z: 4.0, mode: 'walk' });
    pts.push({ x: 3.2, y: T1_FLOOR_TOP, z: 0.0, mode: 'walk' });
    pts.push({ x: 3.2, y: BOARDROOM_FLOOR_Y, z: 0.0, mode: 'elevator' });
  } else {
    pts.push({ x: home.x, y: BOARDROOM_FLOOR_Y, z: corridorZ, mode: 'walk' });
    pts.push({ x: 0, y: BOARDROOM_FLOOR_Y, z: corridorZ, mode: 'walk' });
  }

  // Enter Boardroom via south door (x = 0, z = -2.8) and walk STRICTLY AROUND the 19.2m table (ZERO table clipping!)
  pts.push({ x: 0, y: BOARDROOM_FLOOR_Y, z: -2.8, mode: 'walk' });
  pts.push({ x: 0, y: BOARDROOM_FLOOR_Y, z: -6.5, mode: 'walk' });

  if (seat.isChairman) {
    // Chairman walks cleanly along south aisle -> west end aisle -> head podium (-10.4, -12.0)
    pts.push({ x: -11.8, y: BOARDROOM_FLOOR_Y, z: -6.5, mode: 'walk' });
    pts.push({ x: -11.8, y: BOARDROOM_FLOOR_Y, z: seat.z, mode: 'walk' });
    pts.push({ x: seat.x, y: seat.y, z: seat.z, mode: 'walk' });
  } else if (seat.z > -12.0) {
    // South-side attendees walk straight along south perimeter aisle (z = -6.8) -> step north into chair
    pts.push({ x: seat.x, y: BOARDROOM_FLOOR_Y, z: -6.8, mode: 'walk' });
    pts.push({ x: seat.x, y: seat.y, z: seat.z, mode: 'walk' });
  } else {
    // North-side attendees & Vice Chairman walk cleanly around nearest end of table (west -11.8 or east +11.6)!
    const endAisleX = seat.x <= 0 ? -11.8 : 11.6;
    pts.push({ x: endAisleX, y: BOARDROOM_FLOOR_Y, z: -6.5, mode: 'walk' });
    pts.push({ x: endAisleX, y: BOARDROOM_FLOOR_Y, z: -17.3, mode: 'walk' });
    pts.push({ x: seat.x, y: BOARDROOM_FLOOR_Y, z: -17.3, mode: 'walk' });
    pts.push({ x: seat.x, y: seat.y, z: seat.z, mode: 'walk' });
  }

  return pts;
}

export function buildReturnPath(forwardPath: Waypoint[]): Waypoint[] {
  return [...forwardPath].reverse().map((p, idx, arr) => ({
    ...p,
    mode: idx > 0 && Math.abs(p.y - arr[idx - 1].y) > 1 ? 'elevator' : 'walk'
  }));
}
