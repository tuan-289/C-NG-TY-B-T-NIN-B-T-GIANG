export type CameraPreset =
  | 'overview'
  | 'citywide'
  | 'hq_front'
  | 'hq_angle'
  | 'hq_aerial'
  | 'hq_plaza'
  | 'showroom'
  | 'factory_front'
  | 'factory_gate'
  | 'factory_aerial'
  | 'park'
  | 'building'
  | 'boardroom'
  | 'factory'
  | 'garage'
  | 'cinematic'
  | 'street'
  | 'avenue_night'
  | 'downtown'
  | 'free';

export type TimeMode = 'day' | 'sunset' | 'night';
export type QualityLevel = 'performance' | 'balanced' | 'ultra';

export const QUALITY_CONFIG: Record<
  QualityLevel,
  {
    label: string;
    shortDesc: string;
    dprRange: [number, number];
    shadows: boolean;
    shadowSize: number;
    contactShadows: boolean;
    maxPointLights: number;
    useHeavyGlb: boolean;
    useHeroFerrariGlb: boolean;
  }
> = {
  performance: {
    label: 'PERFORMANCE',
    shortDesc: 'Ưu tiên 60 FPS mượt, giảm bóng & chi tiết xa',
    dprRange: [0.65, 1.0],
    shadows: false,
    shadowSize: 512,
    contactShadows: false,
    maxPointLights: 0,
    useHeavyGlb: false,
    useHeroFerrariGlb: false
  },
  balanced: {
    label: 'BALANCED',
    shortDesc: 'Cân bằng đồ họa & tốc độ (Khuyên dùng)',
    dprRange: [0.85, 1.35],
    shadows: true,
    shadowSize: 1024,
    contactShadows: false,
    maxPointLights: 4,
    useHeavyGlb: false,
    useHeroFerrariGlb: true
  },
  ultra: {
    label: 'ULTRA',
    shortDesc: 'Đồ họa tối đa cho GPU rời mạnh',
    dprRange: [1.0, 1.75],
    shadows: true,
    shadowSize: 2048,
    contactShadows: true,
    maxPointLights: 6,
    useHeavyGlb: true,
    useHeroFerrariGlb: true
  }
};

export function detectRecommendedQuality(): QualityLevel {
  if (typeof window === 'undefined') return 'balanced';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl?.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isDiscrete = /nvidia|rtx|gtx|radeon rx|apple m[2-9]|arc a/i.test(renderer);
    const isLow = /swiftshader|llvmpipe|intel\(r\) hd|intel\(r\) uhd 6/i.test(renderer);
    if (isLow || cores <= 4 || mem <= 4) return 'performance';
    if (isDiscrete && cores >= 8 && mem >= 8) return 'ultra';
  } catch {
    // ignore WebGL probe errors
  }
  return 'balanced';
}

// === PARALLEL CORPORATE MASTERPLAN — SHARED HORIZONTAL AXIS Z = 0.0 ===
// BOTH Headquarters (West) and EV Factory (East) face STRAIGHT SOUTH (+Z) with ZERO rotation offset!
// Connected by a 100% STRAIGHT HORIZONTAL Boulevard (Z = +50, rotation = 0 — ZERO diagonal road!).
export const HQ_CENTER: [number, number, number] = [-86, 0, 0];
export const HQ_WIDTH = 92.0;
export const HQ_DEPTH = 46.0;
export const FLOOR_HEIGHT = 7.4;
export const TOTAL_FLOORS = 2; // Strictly 2 floors ONLY! No Floor 3! No rooftop cars!
export const HQ_HEIGHT = 13.8;

// Showroom occupies Floor 1 of the unified 2-story building
export const SHOWROOM_CENTER: [number, number, number] = [-86, 0, 0];
export const SHOWROOM_WIDTH = 90.0;
export const SHOWROOM_DEPTH = 44.0;
export const SHOWROOM_LEVEL_HEIGHT = 7.4;
export const SHOWROOM_HEIGHT = 7.4;

// ZONE B — STRICTLY PARALLEL TO HQ ON THE EXACT SAME AXIS Z = 0.0!
export const FACTORY_CENTER: [number, number, number] = [136, 0, 0];
export const FACTORY_WIDTH = 196.0;
export const FACTORY_DEPTH = 130.0;
export const FACTORY_HEIGHT = 15.8;

// Straight Horizontal Connector Boulevard between HQ & Factory (rotation = 0, ZERO angle!)
export const CONNECTOR_ROAD_Z = 50;
export const CONNECTOR_ROAD_X1 = -42;
export const CONNECTOR_ROAD_X2 = 42;

export const GARAGE_CENTER: [number, number, number] = FACTORY_CENTER;
export const GARAGE_WIDTH = FACTORY_WIDTH;
export const GARAGE_DEPTH = FACTORY_DEPTH;
export const GARAGE_HEIGHT = FACTORY_HEIGHT;

export const FLOOR_THEMES: Record<
  number,
  { name: string; primary: string; accent: string; led: string; label: string }
> = {
  1: { name: 'Tầng 1 · Flagship EV Showroom & Sảnh đón tiếp', primary: '#121822', accent: '#CBD5E1', led: '#38BDF8', label: 'T1' },
  2: { name: 'Tầng 2 · Toàn bộ Văn phòng & Phòng ban (17 khu)', primary: '#141B26', accent: '#D4AF37', led: '#00C8FF', label: 'T2' }
};

// === PROFESSIONAL ARCHITECTURAL CAMERA ANGLES (showcasing STRICTLY PARALLEL 2-Zone Complex!) ===
export const CAMERA_PRESETS: Record<
  CameraPreset,
  { position: [number, number, number]; target: [number, number, number] }
> = {
  overview: { position: [24, 178, 305], target: [24, 8, -32] },
  citywide: { position: [42, 310, 495], target: [24, 14, -78] },
  // 1. Chính diện Trụ sở 2 tầng (framing expanded multi-layered smoked-glass Floor 2, multi-tier roof & clear T1 Showroom!)
  hq_front: { position: [-86, 13.5, 104], target: [-86, 8.2, 2] },
  // 2. Góc chéo 45° Trụ sở (signature 3/4 flagship perspective showcasing layered cantilevers & sculptural roof!)
  hq_angle: { position: [-14, 18.5, 84], target: [-86, 8.4, 2] },
  // 3. Từ trên cao nhìn toàn bộ Trụ sở + mái phân tầng KHÔNG CÓ XE + quảng trường!
  hq_aerial: { position: [-86, 92, 106], target: [-86, 4, 14] },
  hq_plaza: { position: [-56, 12.0, 70], target: [-86, 4.5, 18] },
  // Close-up straight into transparent glass showroom T1
  showroom: { position: [-86, 4.2, 38], target: [-86, 3.0, 4] },
  // Factory angles — STRICTLY PARALLEL on Z = 0!
  factory_front: { position: [136, 26, 124], target: [136, 6, 0] },
  factory_gate: { position: [136, 14, 108], target: [136, 5, 62] },
  factory_aerial: { position: [136, 134, 136], target: [136, 4, 0] },
  park: { position: [-4, 46, 102], target: [-4, 2, 12] },
  building: { position: [-86, 14.0, 88], target: [-86, 5.8, 0] },
  boardroom: { position: [-86, 24, 14], target: [-86, 8.2, -12] },
  factory: { position: [136, 26, 124], target: [136, 6, 0] },
  garage: { position: [136, 26, 124], target: [136, 6, 0] },
  cinematic: { position: [0, 16, 74], target: [-66, 6.5, 6] },
  street: { position: [-42, 7.5, 102], target: [86, 4.5, 97] },
  avenue_night: { position: [-152, 8.5, 103], target: [42, 6.0, 96] },
  downtown: { position: [-48, 92, -165], target: [60, 72, -450] },
  free: { position: [24, 152, 260], target: [24, 4, 4] }
};

export function getFloorCameraGoal(floor: number): {
  position: [number, number, number];
  target: [number, number, number];
} {
  if (floor === 1) {
    return {
      position: [-86, 14.5, 54],
      target: [-86, 2.8, 2]
    };
  }
  // Floor 2 Architectural Cutaway View: ~44° oblique top-down framing ALL 17 rooms + expanded 104×55.5m Sky Galleries!
  return {
    position: [HQ_CENTER[0], 72, HQ_CENTER[2] + 74],
    target: [HQ_CENTER[0], 8.2, HQ_CENTER[2] + 1]
  };
}

export function getRoomCameraGoal(room: {
  posX: number;
  posY: number;
  posZ: number;
  floor?: number;
}): { position: [number, number, number]; target: [number, number, number] } {
  const wx = HQ_CENTER[0] + room.posX;
  const wy = room.floor === 1 ? 2.5 : 8.5;
  const wz = HQ_CENTER[2] + room.posZ;
  if (room.floor === 1) {
    return {
      position: [wx, 6.5, wz + 26],
      target: [wx, 2.5, wz]
    };
  }
  return {
    position: [wx, wy + 24, wz + 22],
    target: [wx, wy, wz]
  };
}

export function getShowroomCarGoal(localPos: [number, number, number]): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const wx = SHOWROOM_CENTER[0] + localPos[0];
  const wy = SHOWROOM_CENTER[1] + localPos[1];
  const wz = SHOWROOM_CENTER[2] + localPos[2];
  return {
    position: [wx + 6, wy + 3.2, wz + 9],
    target: [wx, wy + 0.9, wz]
  };
}
