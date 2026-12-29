export const HQ_BLDG_W = 92;
export const HQ_BLDG_D = 46;
export const T1_FLOOR_TOP = 0.28;
export const T1_CEILING_Y = 7.4;
export const T2_FLOOR_Y = 7.68; // Top surface of Floor 2 slab
export const T2_WALL_H_CUTAWAY = 2.65;
export const T2_WALL_H_FULL = 4.6;
export const T2_ROOF_Y = 12.6;

export type T2RoomKind =
  | 'chairman'
  | 'vice_chairman'
  | 'boardroom'
  | 'rd'
  | 'design'
  | 'hr'
  | 'finance'
  | 'it'
  | 'pantry'
  | 'wc'
  | 'qc'
  | 'ev_eng'
  | 'sales'
  | 'marketing'
  | 'open_office'
  | 'cs'
  | 'production'
  | 'core';

export interface T2RoomDef {
  id: string;
  label: string; // 100% Vietnamese Unicode uppercase nameplate!
  labelVi: string;
  kind: T2RoomKind;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  floorColor: string;
  accent: string;
  doorSide: 'south' | 'north' | 'east' | 'west';
  doorX?: number;
  roomNumber: number;
  departmentId?: string;
}

/**
 * Single source of truth for ALL Floor 2 rooms inside the 92×46m Graphite Titanium HQ.
 * 100% Vietnamese Unicode room labels — ZERO English left on office signs!
 */
export const HQ_T2_ROOMS: T2RoomDef[] = [
  // === HÀNG BẮC (z: -21.5 .. -2.5, sâu 19m) ===
  {
    id: 'room-12',
    roomNumber: 1,
    label: 'PHÒNG CHỦ TỊCH',
    labelVi: 'Phòng Chủ Tịch',
    kind: 'chairman',
    departmentId: 'dept-exec',
    x1: -44, x2: -28, z1: -21.5, z2: -2.5,
    floorColor: '#3D342C',
    accent: '#D4AF37',
    doorSide: 'south',
    doorX: -36
  },
  {
    id: 'room-11',
    roomNumber: 2,
    label: 'PHÒNG PHÓ CHỦ TỊCH',
    labelVi: 'Phòng Phó Chủ Tịch',
    kind: 'vice_chairman',
    departmentId: 'dept-exec',
    x1: -28, x2: -14, z1: -21.5, z2: -2.5,
    floorColor: '#353944',
    accent: '#00C8FF',
    doorSide: 'south',
    doorX: -21
  },
  {
    id: 'room-10',
    roomNumber: 3,
    label: 'PHÒNG HỌP',
    labelVi: 'Phòng Họp',
    kind: 'boardroom',
    departmentId: 'dept-exec',
    x1: -14, x2: 14, z1: -21.5, z2: -2.5,
    floorColor: '#333842',
    accent: '#00C8FF',
    doorSide: 'south',
    doorX: 0
  },
  {
    id: 'room-07',
    roomNumber: 4,
    label: 'PHÒNG NGHIÊN CỨU VÀ PHÁT TRIỂN',
    labelVi: 'Phòng Nghiên Cứu và Phát Triển',
    kind: 'rd',
    departmentId: 'dept-rd',
    x1: 14, x2: 29, z1: -21.5, z2: -2.5,
    floorColor: '#2E3642',
    accent: '#10B981',
    doorSide: 'south',
    doorX: 21.5
  },
  {
    id: 'room-04',
    roomNumber: 5,
    label: 'PHÒNG THIẾT KẾ Ô TÔ',
    labelVi: 'Phòng Thiết Kế Ô Tô',
    kind: 'design',
    departmentId: 'dept-design',
    x1: 29, x2: 44, z1: -21.5, z2: -2.5,
    floorColor: '#373E4B',
    accent: '#38BDF8',
    doorSide: 'south',
    doorX: 36.5
  },

  // === HÀNG NAM TRONG (z: +2.5 .. +10.8, sâu 8.3m) ===
  {
    id: 'room-06',
    roomNumber: 6,
    label: 'PHÒNG NHÂN SỰ',
    labelVi: 'Phòng Nhân Sự',
    kind: 'hr',
    departmentId: 'dept-hr',
    x1: -44, x2: -30, z1: 2.5, z2: 10.8,
    floorColor: '#3C3936',
    accent: '#A855F7',
    doorSide: 'north',
    doorX: -37
  },
  {
    id: 'room-05',
    roomNumber: 7,
    label: 'PHÒNG KẾ TOÁN – TÀI CHÍNH',
    labelVi: 'Phòng Kế Toán – Tài Chính',
    kind: 'finance',
    departmentId: 'dept-fin',
    x1: -30, x2: -16, z1: 2.5, z2: 10.8,
    floorColor: '#343B46',
    accent: '#60A5FA',
    doorSide: 'north',
    doorX: -23
  },
  {
    id: 'room-it',
    roomNumber: 8,
    label: 'PHÒNG CÔNG NGHỆ THÔNG TIN',
    labelVi: 'Phòng Công Nghệ Thông Tin',
    kind: 'it',
    departmentId: 'dept-it',
    x1: -16, x2: -2, z1: 2.5, z2: 10.8,
    floorColor: '#28303D',
    accent: '#6366F1',
    doorSide: 'north',
    doorX: -9
  },
  {
    id: 'room-08',
    roomNumber: 9,
    label: 'KHU NGHỈ NGƠI NHÂN VIÊN',
    labelVi: 'Khu Nghỉ Ngơi Nhân Viên',
    kind: 'pantry',
    departmentId: 'dept-hr',
    x1: -2, x2: 10, z1: 2.5, z2: 10.8,
    floorColor: '#453D34',
    accent: '#F59E0B',
    doorSide: 'north',
    doorX: 4
  },
  {
    id: 'room-wc',
    roomNumber: 10,
    label: 'NHÀ VỆ SINH',
    labelVi: 'Nhà Vệ Sinh',
    kind: 'wc',
    x1: 10, x2: 18, z1: 2.5, z2: 10.8,
    floorColor: '#434A56',
    accent: '#22C55E',
    doorSide: 'north',
    doorX: 14
  },
  {
    id: 'room-qc',
    roomNumber: 11,
    label: 'PHÒNG KIỂM SOÁT CHẤT LƯỢNG',
    labelVi: 'Phòng Kiểm Soát Chất Lượng',
    kind: 'qc',
    departmentId: 'dept-qc',
    x1: 18, x2: 31, z1: 2.5, z2: 10.8,
    floorColor: '#323A46',
    accent: '#22C55E',
    doorSide: 'north',
    doorX: 24.5
  },
  {
    id: 'room-ev',
    roomNumber: 12,
    label: 'PHÒNG KỸ THUẬT XE ĐIỆN',
    labelVi: 'Phòng Kỹ Thuật Xe Điện',
    kind: 'ev_eng',
    departmentId: 'dept-eng',
    x1: 31, x2: 44, z1: 2.5, z2: 10.8,
    floorColor: '#2B3543',
    accent: '#06B6D4',
    doorSide: 'north',
    doorX: 37.5
  },

  // === HÀNG NAM NGOÀI TOÀN CẢNH KÍNH (z: +13.0 .. +21.5, sâu 8.5m) ===
  {
    id: 'room-02',
    roomNumber: 13,
    label: 'PHÒNG KINH DOANH',
    labelVi: 'Phòng Kinh Doanh',
    kind: 'sales',
    departmentId: 'dept-sales',
    x1: -44, x2: -26, z1: 13.0, z2: 21.5,
    floorColor: '#3B404B',
    accent: '#D4AF37',
    doorSide: 'north',
    doorX: -35
  },
  {
    id: 'room-mkt',
    roomNumber: 14,
    label: 'PHÒNG MARKETING',
    labelVi: 'Phòng Marketing',
    kind: 'marketing',
    departmentId: 'dept-mkt',
    x1: -26, x2: -12, z1: 13.0, z2: 21.5,
    floorColor: '#363C49',
    accent: '#00D4FF',
    doorSide: 'north',
    doorX: -19
  },
  {
    id: 'room-09',
    roomNumber: 15,
    label: 'KHU VỰC LÀM VIỆC CHUNG',
    labelVi: 'Khu Vực Làm Việc Chung',
    kind: 'open_office',
    departmentId: 'dept-supply',
    x1: -12, x2: 14, z1: 13.0, z2: 21.5,
    floorColor: '#404552',
    accent: '#38BDF8',
    doorSide: 'north',
    doorX: 1
  },
  {
    id: 'room-03',
    roomNumber: 16,
    label: 'PHÒNG CHĂM SÓC KHÁCH HÀNG',
    labelVi: 'Phòng Chăm Sóc Khách Hàng',
    kind: 'cs',
    departmentId: 'dept-cs',
    x1: 14, x2: 28, z1: 13.0, z2: 21.5,
    floorColor: '#343C48',
    accent: '#14B8A6',
    doorSide: 'north',
    doorX: 21
  },
  {
    id: 'room-prod',
    roomNumber: 17,
    label: 'PHÒNG QUẢN LÝ SẢN XUẤT',
    labelVi: 'Phòng Quản Lý Sản Xuất',
    kind: 'production',
    departmentId: 'dept-prod',
    x1: 28, x2: 44, z1: 13.0, z2: 21.5,
    floorColor: '#303744',
    accent: '#0EA5E9',
    doorSide: 'north',
    doorX: 36
  }
];

export interface SeatAssignment {
  roomId: string;
  floor: 1 | 2;
  x: number;
  y: number;
  z: number;
  targetX: number; // Exact desk / monitor / car point the NPC MUST face!
  targetZ: number;
  rotY: number; // Auto-computed via Math.atan2(targetX - x, targetZ - z) — GUARANTEED NEVER BACKWARDS!
  pose: 'seated_typing' | 'meeting' | 'presenting' | 'idle' | 'walking';
}

/**
 * Helper computing EXACT yaw rotation for EmployeeAvatar3D (whose local forward is +Z)
 * so EVERY NPC ALWAYS faces their exact desk, monitor, counter, or display car — ZERO backwards NPCs!
 */
function makeSeat(
  roomId: string,
  floor: 1 | 2,
  x: number,
  z: number,
  targetX: number,
  targetZ: number,
  pose: SeatAssignment['pose']
): SeatAssignment {
  return {
    roomId,
    floor,
    x,
    y: floor === 1 ? T1_FLOOR_TOP : T2_FLOOR_Y,
    z,
    targetX,
    targetZ,
    rotY: Math.atan2(targetX - x, targetZ - z),
    pose
  };
}

/**
 * Exact, non-overlapping workstation assignments for ALL 41 unique employees (emp-01..emp-41).
 * Every chair coordinate matches HQFloor2Offices3D desk coordinates to the millimeter!
 *
 * Desk orientation convention (verified):
 * - Desk at (dx, dz) with rotY = 0: monitors at dz - 0.18, chair sits at dz + 0.72 -> NPC sits at (dx, dz + 0.72) facing (dx, dz) => rotY = Math.PI (North, -Z)!
 * - Desk at (dx, dz) with rotY = Math.PI: monitors at dz + 0.18, chair sits at dz - 0.72 -> NPC sits at (dx, dz - 0.72) facing (dx, dz) => rotY = 0 (South, +Z)!
 */
export const EXACT_41_SEAT_MAP: Record<string, SeatAssignment> = {
  // === BAN LÃNH ĐẠO CẤP CAO (TẦNG 2) ===
  // CHỦ TỊCH: NGUYỄN ANH TUẤN — PHÒNG CHỦ TỊCH (room-12), bàn lãnh đạo tại [-36.0, -16.8], ghế tại [-36.0, -16.08]
  'emp-chairman': makeSeat('room-12', 2, -36.0, -16.08, -36.0, -16.8, 'seated_typing'),
  // PHÓ CHỦ TỊCH: ĐỖ CHÍ HIẾU — PHÒNG PHÓ CHỦ TỊCH (room-11), bàn riêng tại [-21.0, -16.8], ghế tại [-21.0, -16.08]
  'emp-vice-chairman': makeSeat('room-11', 2, -21.0, -16.08, -21.0, -16.8, 'seated_typing'),

  // === TẦNG 1 · SHOWROOM Ô TÔ ĐIỆN (4 nhân viên lễ tân & tư vấn bán hàng) ===
  'emp-35': makeSeat('room-01', 1, 28.0, -3.55, 28.0, -2.2, 'seated_typing'), // Lễ tân sau quầy hướng về khách & màn hình (+Z)
  'emp-32': makeSeat('room-01', 1, -4.4, 12.6, 0.0, 12.2, 'presenting'), // Tư vấn cạnh xe hero AT R1
  'emp-33': makeSeat('room-01', 1, -21.2, -4.4, -21.2, -5.2, 'seated_typing'), // Ngồi bàn tư vấn bán hàng trái, nhìn vào màn hình
  'emp-34': makeSeat('room-01', 1, 16.4, -4.4, 16.4, -5.2, 'seated_typing'), // Ngồi bàn tư vấn bán hàng phải, nhìn vào màn hình

  // === TẦNG 2 · KHU VỰC LÀM VIỆC CHUNG (hàng bàn Bắc cho emp-01 Trần Đức Anh & emp-02 Vũ Tuấn Minh — rotY=0) ===
  'emp-01': makeSeat('room-09', 2, -7.5, 15.52, -7.5, 14.8, 'seated_typing'), // Nhân viên Trần Đức Anh
  'emp-02': makeSeat('room-09', 2, 8.5, 15.52, 8.5, 14.8, 'seated_typing'), // Vũ Tuấn Minh

  // === TẦNG 2 · PHÒNG NGHIÊN CỨU VÀ PHÁT TRIỂN (3) — bàn tại z=-16.4 (rotY=0) & z=-6.8 (rotY=PI) ===
  'emp-04': makeSeat('room-07', 2, 18.0, -15.68, 18.0, -16.4, 'seated_typing'),
  'emp-16': makeSeat('room-07', 2, 24.5, -15.68, 24.5, -16.4, 'seated_typing'),
  'emp-17': makeSeat('room-07', 2, 21.5, -7.52, 21.5, -6.8, 'seated_typing'),

  // === TẦNG 2 · PHÒNG THIẾT KẾ Ô TÔ (3) — bàn tại z=-16.5 (rotY=0) + đứng thuyết trình trước mô hình xe ===
  'emp-05': makeSeat('room-04', 2, 33.0, -15.78, 33.0, -16.5, 'seated_typing'),
  'emp-18': makeSeat('room-04', 2, 39.8, -15.78, 39.8, -16.5, 'seated_typing'),
  'emp-19': makeSeat('room-04', 2, 36.4, -6.8, 36.4, -9.8, 'presenting'),

  // === TẦNG 2 · PHÒNG NHÂN SỰ (2) — bàn tại z=5.8 (rotY=0) & z=7.9 (rotY=PI) ===
  'emp-13': makeSeat('room-06', 2, -40.0, 6.52, -40.0, 5.8, 'seated_typing'),
  'emp-39': makeSeat('room-06', 2, -34.0, 7.18, -34.0, 7.9, 'seated_typing'),

  // === TẦNG 2 · PHÒNG KẾ TOÁN – TÀI CHÍNH (3) — 3 bàn tại z=5.8 (rotY=0) ===
  'emp-12': makeSeat('room-05', 2, -26.8, 6.52, -26.8, 5.8, 'seated_typing'),
  'emp-37': makeSeat('room-05', 2, -23.0, 6.52, -23.0, 5.8, 'seated_typing'),
  'emp-38': makeSeat('room-05', 2, -19.2, 6.52, -19.2, 5.8, 'seated_typing'),

  // === TẦNG 2 · PHÒNG CÔNG NGHỆ THÔNG TIN (3) — 3 bàn tại z=5.9 (rotY=0) ===
  'emp-14': makeSeat('room-it', 2, -12.6, 6.62, -12.6, 5.9, 'seated_typing'),
  'emp-22': makeSeat('room-it', 2, -9.0, 6.62, -9.0, 5.9, 'seated_typing'),
  'emp-40': makeSeat('room-it', 2, -5.4, 6.62, -5.4, 5.9, 'seated_typing'),

  // === TẦNG 2 · PHÒNG KIỂM SOÁT CHẤT LƯỢNG (3) — 3 bàn tại z=5.9 (rotY=0) ===
  'emp-08': makeSeat('room-qc', 2, 21.0, 6.62, 21.0, 5.9, 'seated_typing'),
  'emp-28': makeSeat('room-qc', 2, 24.5, 6.62, 24.5, 5.9, 'seated_typing'),
  'emp-29': makeSeat('room-qc', 2, 28.0, 6.62, 28.0, 5.9, 'seated_typing'),

  // === TẦNG 2 · PHÒNG KỸ THUẬT XE ĐIỆN (3) — bàn tại z=5.8 (rotY=0) & z=7.8 (rotY=PI) ===
  'emp-06': makeSeat('room-ev', 2, 34.0, 6.52, 34.0, 5.8, 'seated_typing'),
  'emp-20': makeSeat('room-ev', 2, 37.8, 6.52, 37.8, 5.8, 'seated_typing'),
  'emp-21': makeSeat('room-ev', 2, 41.2, 7.08, 41.2, 7.8, 'seated_typing'),

  // === TẦNG 2 · PHÒNG KINH DOANH (1 trưởng phòng — bàn tại z=18.6, rotY=PI) ===
  'emp-10': makeSeat('room-02', 2, -35.0, 17.88, -35.0, 18.6, 'seated_typing'),

  // === TẦNG 2 · PHÒNG MARKETING (2 — bàn tại z=18.6, rotY=PI) ===
  'emp-11': makeSeat('room-mkt', 2, -21.8, 17.88, -21.8, 18.6, 'seated_typing'),
  'emp-36': makeSeat('room-mkt', 2, -16.2, 17.88, -16.2, 18.6, 'seated_typing'),

  // === TẦNG 2 · KHU VỰC LÀM VIỆC CHUNG (5 — dãy bàn tại z=18.6, rotY=PI) ===
  'emp-09': makeSeat('room-09', 2, -8.0, 17.88, -8.0, 18.6, 'seated_typing'),
  'emp-26': makeSeat('room-09', 2, -3.5, 17.88, -3.5, 18.6, 'seated_typing'),
  'emp-27': makeSeat('room-09', 2, 1.0, 17.88, 1.0, 18.6, 'seated_typing'),
  'emp-30': makeSeat('room-09', 2, 5.5, 17.88, 5.5, 18.6, 'seated_typing'),
  'emp-31': makeSeat('room-09', 2, 10.0, 17.88, 10.0, 18.6, 'seated_typing'),

  // === TẦNG 2 · PHÒNG CHĂM SÓC KHÁCH HÀNG (2 — bàn tại z=18.6, rotY=PI) ===
  'emp-15': makeSeat('room-03', 2, 18.2, 17.88, 18.2, 18.6, 'seated_typing'),
  'emp-41': makeSeat('room-03', 2, 23.8, 17.88, 23.8, 18.6, 'seated_typing'),

  // === TẦNG 2 · PHÒNG QUẢN LÝ SẢN XUẤT (5 — 4 bàn tại z=18.6, rotY=PI + 1 quản lý xem bảng màn hình lớn tại z=13.3!) ===
  'emp-03': makeSeat('room-prod', 2, 31.2, 17.88, 31.2, 18.6, 'seated_typing'),
  'emp-07': makeSeat('room-prod', 2, 34.4, 17.88, 34.4, 18.6, 'seated_typing'),
  'emp-23': makeSeat('room-prod', 2, 37.6, 17.88, 37.6, 18.6, 'seated_typing'),
  'emp-24': makeSeat('room-prod', 2, 40.8, 17.88, 40.8, 18.6, 'seated_typing'),
  'emp-25': makeSeat('room-prod', 2, 36.0, 15.2, 36.0, 13.3, 'presenting')
};

export function getT2RoomById(id: string): T2RoomDef | undefined {
  return HQ_T2_ROOMS.find((r) => r.id === id);
}

export function getT2RoomCenter(room: T2RoomDef): [number, number, number] {
  return [(room.x1 + room.x2) / 2, T2_FLOOR_Y, (room.z1 + room.z2) / 2];
}
