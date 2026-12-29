import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Car,
  Employee,
  GarageServiceOrder,
  Room,
  VipBirthdayEffectLevel,
  VipBirthdayPhase,
  VipCameraMode,
  VipJourneyRecord,
  VipJourneyStage
} from '../../types';
import { CampusScene } from './CampusScene';
import { CampusCarInfo } from './CampusCars';
import {
  EV_STATUS_META,
  EvStationLiveSnapshot,
  EvStationStatus
} from './UrbanEvChargingNetwork3D';
import { LiveFactoryUnit } from './GigafactoryCampus3D';
import {
  ActiveShipment3D,
  createInitialFactoryTourTrackState,
  FactoryTourTrackState
} from './EvCarrierTruck3D';
import { CAMERA_PRESETS, CameraPreset, QUALITY_CONFIG, QualityLevel, TimeMode } from './campusLayout';
import { EmployeeNavState, MeetingPhase } from './EmployeeNavigation';
import { createInitialVipTrackState, VipComedyPhase, VipLiveTrackState } from './VipCustomerJourney3D';
import { VipSpeakerId } from '../../utils/VipAudioEngine';

export interface SceneMetrics {
  fps: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

declare global {
  interface Window {
    __AT_PERF__?: SceneMetrics & {
      quality: QualityLevel;
      autoQuality: boolean;
      dpr: number;
      timestamp: number;
    };
  }
}

const ExposureSync: React.FC<{ timeMode: TimeMode; shadows: boolean }> = ({ timeMode, shadows }) => {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = timeMode === 'night' ? 1.28 : timeMode === 'sunset' ? 1.12 : 1.06;
  }, [gl, timeMode]);
  useEffect(() => {
    gl.shadowMap.enabled = shadows;
    gl.shadowMap.needsUpdate = true;
  }, [gl, shadows]);
  return null;
};

/**
 * Guarantees instant crisp WebGL renderer + PerspectiveCamera aspect ratio recalculation
 * ONLY when container pixel dimensions genuinely change (prevents redundant WebGL resizes!).
 */
const ViewportResizeSync: React.FC<{ containerRef: React.RefObject<HTMLDivElement | null> }> = ({ containerRef }) => {
  const { gl, camera, setSize } = useThree();
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let rafId: number | null = null;

    const applySize = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (w === lastSizeRef.current.w && h === lastSizeRef.current.h) return;
      lastSizeRef.current.w = w;
      lastSizeRef.current.h = h;
      setSize(w, h);
      gl.setSize(w, h, false);
      if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
        const pc = camera as THREE.PerspectiveCamera;
        pc.aspect = w / h;
        pc.updateProjectionMatrix();
      }
    };

    const scheduleApply = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(applySize);
    };

    const ro = new ResizeObserver(scheduleApply);
    ro.observe(el);
    applySize();
    window.addEventListener('resize', scheduleApply);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', scheduleApply);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [containerRef, gl, camera, setSize]);

  return null;
};

/**
 * Zero-re-render Telemetry & Hysteretic Auto-FPS Adaptive Quality Engine:
 * - Publishes metrics directly to isolated PerfHudOverlay + window.__AT_PERF__ (0 parent re-renders!)
 * - Smoothly steps quality down if FPS stays < 24 for ~3.2s, or steps up if FPS stays >= 52 for ~8s
 * - Enforces 4s initial warmup & 10s cooldown to prevent flickering!
 */
const PerfProbe: React.FC<{
  quality: QualityLevel;
  autoQuality: boolean;
  recommendedQuality: QualityLevel;
  onSample: (m: SceneMetrics) => void;
  onAutoQualityChange?: (next: QualityLevel, notice: string) => void;
}> = ({ quality, autoQuality, recommendedQuality, onSample, onAutoQualityChange }) => {
  const { gl } = useThree();
  const frames = useRef(0);
  const lastTime = useRef(performance.now());
  const mountTime = useRef(performance.now());
  const lastSwitchTime = useRef(0);
  const lowStreak = useRef(0);
  const highStreak = useRef(0);

  const qualityRef = useRef(quality);
  const autoRef = useRef(autoQuality);
  const recRef = useRef(recommendedQuality);
  const onSampleRef = useRef(onSample);
  const onAutoRef = useRef(onAutoQualityChange);

  useEffect(() => {
    qualityRef.current = quality;
    lowStreak.current = 0;
    highStreak.current = 0;
    lastSwitchTime.current = performance.now();
  }, [quality]);

  useEffect(() => {
    autoRef.current = autoQuality;
    lowStreak.current = 0;
    highStreak.current = 0;
  }, [autoQuality]);

  useEffect(() => {
    recRef.current = recommendedQuality;
    onSampleRef.current = onSample;
    onAutoRef.current = onAutoQualityChange;
  }, [recommendedQuality, onSample, onAutoQualityChange]);

  useFrame(() => {
    if (document.hidden) return;
    frames.current += 1;
    const now = performance.now();
    const elapsed = now - lastTime.current;
    if (elapsed >= 800) {
      const fps = Math.round((frames.current * 1000) / elapsed);
      frames.current = 0;
      lastTime.current = now;

      const snapshot: SceneMetrics = {
        fps,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures
      };

      window.__AT_PERF__ = {
        ...snapshot,
        quality: qualityRef.current,
        autoQuality: autoRef.current,
        dpr: Number(gl.getPixelRatio().toFixed(2)),
        timestamp: now
      };

      onSampleRef.current(snapshot);

      // Hysteretic Auto-FPS Quality Adjustment
      if (
        autoRef.current &&
        onAutoRef.current &&
        now - mountTime.current > 4000 &&
        now - lastSwitchTime.current > 10000
      ) {
        const cur = qualityRef.current;
        if (fps < 24) {
          lowStreak.current += 1;
          highStreak.current = 0;
          if (lowStreak.current >= 4) {
            if (cur === 'ultra') {
              lastSwitchTime.current = now;
              lowStreak.current = 0;
              onAutoRef.current('balanced', 'FPS thấp — tự động tối ưu sang mức BALANCED để mượt hơn');
            } else if (cur === 'balanced') {
              lastSwitchTime.current = now;
              lowStreak.current = 0;
              onAutoRef.current('performance', 'FPS thấp — tự động tối ưu sang mức PERFORMANCE để giữ mượt');
            }
          }
        } else if (fps >= 52) {
          highStreak.current += 1;
          lowStreak.current = 0;
          if (highStreak.current >= 10) {
            if (cur === 'performance') {
              lastSwitchTime.current = now;
              highStreak.current = 0;
              onAutoRef.current('balanced', 'FPS ổn định cao — tự động nâng đồ họa lên BALANCED');
            } else if (cur === 'balanced' && recRef.current === 'ultra') {
              lastSwitchTime.current = now;
              highStreak.current = 0;
              onAutoRef.current('ultra', 'FPS ổn định cao — tự động nâng đồ họa lên ULTRA');
            }
          }
        } else {
          lowStreak.current = 0;
          highStreak.current = 0;
        }
      }
    }
  });

  return null;
};

/** Isolated bottom-right FPS / Draw-Calls / Triangles HUD badge — updates independently with ZERO scene re-renders! */
const PerfHudOverlay: React.FC<{
  quality: QualityLevel;
  autoQuality: boolean;
  subscribe: (fn: (m: SceneMetrics) => void) => () => void;
}> = React.memo(({ quality, autoQuality, subscribe }) => {
  const [m, setM] = useState<SceneMetrics | null>(null);
  useEffect(() => subscribe(setM), [subscribe]);
  if (!m) return null;
  return (
    <div
      data-perf={JSON.stringify({ ...m, quality, autoQuality })}
      className="pointer-events-none absolute top-3 right-3 z-10 rounded-xl border border-cyan-500/40 bg-[#07111F]/88 px-2.5 py-1 text-[10px] font-bold text-cyan-200 shadow-lg backdrop-blur"
    >
      <span className={m.fps >= 45 ? 'text-emerald-400' : m.fps >= 25 ? 'text-amber-300' : 'text-rose-400'}>
        {m.fps} FPS
      </span>
      <span className="mx-1.5 text-slate-500">·</span>
      <span>{m.calls} calls</span>
      <span className="mx-1.5 text-slate-500">·</span>
      <span className="text-slate-300">{Math.round(m.triangles / 1000)}k tris</span>
      <span className="mx-1.5 text-slate-500">·</span>
      <span className="text-[#FDE68A]">{QUALITY_CONFIG[quality].label}</span>
      {autoQuality && <span className="ml-1 text-emerald-400">AUTO</span>}
    </div>
  );
});

export type { CameraPreset };

interface SceneErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  SceneErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): SceneErrorBoundaryState {
    return { hasError: true, message: error.message || 'Lỗi hiển thị WebGL 3D' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-[#0B1730] p-6 text-center text-white">
          <p className="text-sm font-bold text-[#FDE68A]">Không thể khởi tạo khung cảnh 3D</p>
          <p className="mt-1 text-xs text-slate-300">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface BuildingScene3DProps {
  rooms: Room[];
  employees: Employee[];
  cars: Car[];
  garageOrders: GarageServiceOrder[];
  activeFloor: number | null;
  facadeVisible: boolean;
  selectedRoom: Room | null;
  selectedEmployee: Employee | null;
  selectedCarId?: string;
  cameraGoal: { position: [number, number, number]; target: [number, number, number] } | null;
  showLabels: boolean;
  timeMode: TimeMode;
  quality: QualityLevel;
  autoQuality?: boolean;
  recommendedQuality?: QualityLevel;
  onAutoQualityChange?: (next: QualityLevel, notice: string) => void;
  cameraPreset: CameraPreset;
  meetingPhase: MeetingPhase;
  speakingEmployeeId?: string | null;
  chairmanSpeaking?: boolean;
  warehouseUnits?: LiveFactoryUnit[];
  activeShipment?: ActiveShipment3D | null;
  factoryTourStage?: number;
  factoryTourPaused?: boolean;
  factoryTourCameraMode?: 'auto' | 'overview' | 'manual';
  onFactoryTourStageComplete?: (stage: number) => void;
  onFactoryTourCameraUserTakeover?: () => void;
  onShipmentAnimFinished?: (phase: 'arrived' | 'unloaded') => void;
  vipJourney?: VipJourneyRecord | null;
  vipSalesEmployee?: Employee | null;
  vipCameraMode?: VipCameraMode;
  vipFireworksActive?: boolean;
  vipSpeakingSpeaker?: VipSpeakerId | null;
  vipBirthdayPhase?: VipBirthdayPhase;
  vipBirthdayPhaseElapsed?: number;
  vipBirthdayEffectLevel?: VipBirthdayEffectLevel;
  vipComedyMode?: boolean;
  vipComedyReplayActive?: boolean;
  vipComedyReplayNonce?: number;
  vipComedySkipped?: boolean;
  onVipAutoAdvance?: (nextStage: VipJourneyStage) => void;
  onVipDriveAwayCompleted?: () => void;
  onVipTourCarFocus?: (modelCode: string) => void;
  onVipComedyPhaseChange?: (phase: VipComedyPhase) => void;
  onVipCameraUserTakeover?: () => void;
  onSelectRoom: (room: Room) => void;
  onSelectEmployee: (emp: Employee) => void;
  onSelectCar: (car: CampusCarInfo) => void;
  onOpenGarage: (orderId?: string) => void;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
  onMetrics?: (metrics: SceneMetrics) => void;
  onClearCameraGoal: () => void;
}

const CameraRig: React.FC<{
  cameraGoal: { position: [number, number, number]; target: [number, number, number] } | null;
  cameraPreset: CameraPreset;
  vipCameraMode: VipCameraMode;
  vipTrackRef: React.MutableRefObject<VipLiveTrackState>;
  vipSpeakingSpeaker: VipSpeakerId | null;
  vipBirthdayPhase: VipBirthdayPhase;
  factoryTourStage: number;
  factoryTourPaused: boolean;
  factoryTourCameraMode: 'auto' | 'overview' | 'manual';
  factoryTourTrackRef: React.MutableRefObject<FactoryTourTrackState>;
  onVipCameraUserTakeover?: () => void;
  onFactoryTourCameraUserTakeover?: () => void;
  onDone: () => void;
}> = ({
  cameraGoal,
  cameraPreset,
  vipCameraMode,
  vipTrackRef,
  vipSpeakingSpeaker,
  vipBirthdayPhase,
  factoryTourStage,
  factoryTourPaused,
  factoryTourCameraMode,
  factoryTourTrackRef,
  onVipCameraUserTakeover,
  onFactoryTourCameraUserTakeover,
  onDone
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const animating = useRef(false);
  const tourClockRef = useRef(0);
  const lastStageRef = useRef(0);

  useEffect(() => {
    const goal = cameraGoal || CAMERA_PRESETS[cameraPreset];
    if (!goal) return;
    if (cameraPreset === 'free' && !cameraGoal) return;
    goalPos.current.set(...goal.position);
    goalTarget.current.set(...goal.target);
    animating.current = true;
  }, [cameraGoal, cameraPreset]);

  useFrame(({ clock }, rawDelta) => {
    if (!controlsRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;

    // 0. 60 FPS 10-STAGE EV PRODUCTION FACTORY TOUR CINEMATIC CAMERA!
    if (factoryTourStage >= 1 && factoryTourCameraMode !== 'manual' && !cameraGoal) {
      if (lastStageRef.current !== factoryTourStage) {
        lastStageRef.current = factoryTourStage;
        tourClockRef.current = 0;
      }
      if (!factoryTourPaused) {
        tourClockRef.current += dt;
      }
      const stT = tourClockRef.current;
      const ft = factoryTourTrackRef.current;
      const tx = ft.truckPos.x;
      let lerpSpeed = 3.6;

      if (factoryTourCameraMode === 'overview') {
        desiredPos.current.set(136, 118, 152);
        desiredTarget.current.set(136, 6, 4);
        lerpSpeed = 2.8;
      } else {
        switch (factoryTourStage) {
          case 1: // Công đoạn 1: Toàn cảnh Nhà máy từ trên cao -> hạ xuống cổng & trục chính
            if (stT < 6.0) {
              const u = stT / 6.0;
              desiredPos.current.set(136 + Math.sin(u * Math.PI) * 28, THREE.MathUtils.lerp(98, 42, u), THREE.MathUtils.lerp(156, 118, u));
              desiredTarget.current.set(136, 6, 6);
              lerpSpeed = 2.6;
            } else {
              desiredPos.current.set(136 + Math.sin(stT * 0.3) * 8, 16.5, 98);
              desiredTarget.current.set(136, 8.5, 28);
              lerpSpeed = 3.0;
            }
            break;

          case 2: // Công đoạn 2: Xưởng Dập Thân Xe (World [70, 0, 26]) - toàn cảnh -> cận cảnh máy ép & băng chuyền
            if (stT < 5.0) {
              desiredPos.current.set(70, 12.8, 46.5);
              desiredTarget.current.set(70, 2.8, 25);
              lerpSpeed = 3.8;
            } else {
              desiredPos.current.set(66 + Math.sin(stT * 0.45) * 6, 5.4, 34.8);
              desiredTarget.current.set(70, 2.5, 24.5);
              lerpSpeed = 3.4;
            }
            break;

          case 3: // Công đoạn 3: Xưởng Hàn Thân Xe (World [126, 0, 22]) - 8 robot hàn & tia lửa
            if (stT < 5.0) {
              desiredPos.current.set(126, 14.5, 45.5);
              desiredTarget.current.set(126, 2.6, 22);
              lerpSpeed = 3.8;
            } else {
              desiredPos.current.set(120 + Math.sin(stT * 0.42) * 10, 5.5, 31.8);
              desiredTarget.current.set(126, 2.1, 22);
              lerpSpeed = 3.5;
            }
            break;

          case 4: // Công đoạn 4: Xưởng Sơn & Hoàn thiện (World [190, 0, 22]) - buồng phun -> hầm sấy
            {
              const panU = Math.min(1, stT / 11.0);
              desiredPos.current.set(178 + panU * 24, 8.6, 41.0);
              desiredTarget.current.set(182 + panU * 18, 2.4, 22.0);
              lerpSpeed = 3.6;
            }
            break;

          case 5: // Công đoạn 5: Xưởng Động cơ điện ([74,0,-24]) -> Xưởng Pin 800V ([128,0,-26])
            if (stT < 7.0) {
              desiredPos.current.set(74 + Math.sin(stT * 0.4) * 5, 9.5, -5.5);
              desiredTarget.current.set(74, 2.0, -25.0);
              lerpSpeed = 3.8;
            } else {
              desiredPos.current.set(128 + Math.sin(stT * 0.38) * 6, 10.5, -5.0);
              desiredTarget.current.set(128, 2.1, -26.5);
              lerpSpeed = 3.6;
            }
            break;

          case 6: // Công đoạn 6: Xưởng Lắp ráp Tổng thể (World [188, 0, -24]) - theo sát 4 trạm hoàn thiện xe!
            {
              const panU = Math.min(1, stT / 11.5);
              desiredPos.current.set(168 + panU * 38, 10.2, -3.5);
              desiredTarget.current.set(170 + panU * 34, 2.4, -24.0);
              lerpSpeed = 3.6;
            }
            break;

          case 7: // Công đoạn 7: Xưởng Kiểm tra Chất lượng QC (World [124, 0, -56]) - Laser Arch -> Dyno & màn hình ĐẠT
            if (stT < 5.5) {
              desiredPos.current.set(117, 7.6, -40.5);
              desiredTarget.current.set(120, 2.1, -56.5);
              lerpSpeed = 3.8;
            } else {
              desiredPos.current.set(134, 7.2, -41.5);
              desiredTarget.current.set(130, 2.0, -56.0);
              lerpSpeed = 3.6;
            }
            break;

          case 8: // Công đoạn 8: Kho Thành phẩm (World [192, 0, -56]) - toàn cảnh 5 dòng xe AT S1/X1/R1/M1/T1
            desiredPos.current.set(184 + Math.sin(stT * 0.35) * 14, 12.0, -35.5);
            desiredTarget.current.set(192, 1.8, -56.0);
            lerpSpeed = 3.4;
            break;

          case 9: // Công đoạn 9: Đưa xe lên Xe Tải Chuyên Dụng AT Carrier tại Khu Xuất Xưởng (World [64, 0, 46.4])
            if (ft.subPhase === 'loading_cars') {
              // Cận cảnh bánh xe điện lăn lên đường dẫn thủy lực và vào đúng tầng rơ-moóc!
              desiredPos.current.set(tx + 16.5, 3.0, 53.5);
              desiredTarget.current.set(tx + 9.5, 1.45, 46.4);
              lerpSpeed = 4.2;
            } else if (ft.subPhase === 'raising_ramp' || ft.subPhase === 'ready_to_depart') {
              desiredPos.current.set(tx - 15.0, 5.6, 58.0);
              desiredTarget.current.set(tx, 2.4, 46.4);
              lerpSpeed = 3.8;
            } else {
              // Quay nhân viên điều phối & xe tải vào vị trí hạ dốc
              desiredPos.current.set(tx + 12.5, 6.4, 59.5);
              desiredTarget.current.set(tx + 3.0, 2.2, 46.4);
              lerpSpeed = 4.0;
            }
            break;

          case 10: // Công đoạn 10: Vận chuyển đến Showroom với ĐỦ 5 GÓC QUAY ĐỘNG + Dỡ xe + Toàn cảnh Showroom!
            if (ft.subPhase === 'transit_aerial') {
              desiredPos.current.set(tx + 14.0, 34.0, 86.0);
              desiredTarget.current.set(tx - 2.0, 2.2, 46.4);
              lerpSpeed = 3.6;
            } else if (ft.subPhase === 'transit_rear') {
              desiredPos.current.set(tx + 18.5, 5.8, 48.2);
              desiredTarget.current.set(tx - 6.0, 2.4, 46.4);
              lerpSpeed = 4.8;
            } else if (ft.subPhase === 'transit_side') {
              desiredPos.current.set(tx - 1.5, 4.3, 62.0);
              desiredTarget.current.set(tx, 2.4, 46.4);
              lerpSpeed = 4.6;
            } else if (ft.subPhase === 'transit_low') {
              desiredPos.current.set(tx - 15.0, 1.9, 51.6);
              desiredTarget.current.set(tx + 2.0, 2.1, 46.4);
              lerpSpeed = 5.0;
            } else if (ft.subPhase === 'transit_front') {
              desiredPos.current.set(tx - 19.5, 5.4, 54.8);
              desiredTarget.current.set(tx, 2.4, 46.4);
              lerpSpeed = 4.4;
            } else if (ft.subPhase === 'showroom_ramp_down' || ft.subPhase === 'showroom_unloading') {
              // Quay cận cảnh hạ đường dẫn và đưa xe điện xuống khu tiếp nhận Showroom!
              desiredPos.current.set(tx + 16.5, 4.6, 58.0);
              desiredTarget.current.set(tx + 9.5, 1.5, 46.4);
              lerpSpeed = 4.2;
            } else {
              // Toàn cảnh Showroom NGUYỄN ANH TUẤN MOTORS rực rỡ cuối hành trình!
              desiredPos.current.set(-64.0 + Math.sin(stT * 0.25) * 8, 16.0, 86.0);
              desiredTarget.current.set(-80.0, 5.2, 16.0);
              lerpSpeed = 2.6;
            }
            break;

          default:
            desiredPos.current.set(136, 92, 146);
            desiredTarget.current.set(136, 6, 4);
        }
      }

      desiredPos.current.y = Math.max(1.85, desiredPos.current.y);
      const alpha = 1 - Math.exp(-lerpSpeed * dt);
      camera.position.lerp(desiredPos.current, alpha);
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      controlsRef.current.update();
      return;
    }

    const tr = vipTrackRef.current;

    // 1. Live 60 FPS Cinematic VIP Camera Tracking (never fights user drag because user drag switches mode to 'paused'!)
    if (tr.active && vipCameraMode !== 'paused' && !cameraGoal) {
      const vp = tr.vipPos;
      const cp = tr.carPos;
      const tc = tr.tourCarPos;
      let lerpSpeed = 3.2;

      if (vipCameraMode === 'overview') {
        desiredPos.current.set(-86, 46, 134);
        desiredTarget.current.set(-72, 4.0, 36);
        lerpSpeed = 2.6;
      } else if (vipCameraMode === 'follow_vip') {
        if (tr.vipInsideCar) {
          const sinY = Math.sin(tr.carRotY);
          const cosY = Math.cos(tr.carRotY);
          desiredPos.current.set(cp.x - sinY * 10.5, 4.3, cp.z - cosY * 10.5);
          desiredTarget.current.set(cp.x + sinY * 2.5, 1.35, cp.z + cosY * 2.5);
          lerpSpeed = 4.2;
        } else {
          const insideShowroom = vp.z < 22.5;
          const dist = insideShowroom ? 5.0 : 8.5;
          const height = insideShowroom ? 2.65 : 4.2;
          desiredPos.current.set(
            vp.x - Math.sin(tr.vipRotY) * dist + 1.8,
            Math.max(2.0, vp.y + height),
            vp.z - Math.cos(tr.vipRotY) * dist + 1.8
          );
          desiredTarget.current.set(vp.x, vp.y + 1.35, vp.z);
          lerpSpeed = 3.6;
        }
      } else if (vipCameraMode === 'follow_car') {
        const sinY = Math.sin(tr.carRotY);
        const cosY = Math.cos(tr.carRotY);
        desiredPos.current.set(cp.x - sinY * 11.8, 4.6, cp.z - cosY * 11.8);
        desiredTarget.current.set(cp.x + sinY * 3.0, 1.3, cp.z + cosY * 3.0);
        lerpSpeed = 4.4;
      } else if (vipCameraMode === 'cinematic') {
        const anchor = tr.stage === 'driving_away' || tr.stage === 'ceremony_fireworks' || tr.stage === 'receiving_car' || tr.stage === 'preparing_delivery' ? cp : vp;
        const radius = anchor.z < 22.5 ? 6.2 : 13.5;
        const h = anchor.z < 22.5 ? 2.9 : 6.4;
        const ang = t * 0.34;
        desiredPos.current.set(anchor.x + Math.cos(ang) * radius, h, anchor.z + Math.sin(ang) * radius);
        desiredTarget.current.set(anchor.x, anchor.y + 1.4, anchor.z);
        lerpSpeed = 2.8;
      } else {
        // === DEFAULT 'auto': Snappy Corporate-Video & Comedy Director Tracking! ===
        switch (tr.stage) {
          case 'arriving':
            if (tr.subPhase === 'gate_walk') {
              desiredPos.current.set(vp.x - 9.5, 7.2, vp.z + 16.5);
              desiredTarget.current.set(vp.x + 1.2, 2.0, vp.z - 6.0);
              lerpSpeed = 4.6;
            } else {
              desiredPos.current.set(vp.x - 4.4, 3.2, vp.z + 8.4);
              desiredTarget.current.set(vp.x, 1.6, vp.z - 5.0);
              lerpSpeed = 5.0;
            }
            break;

          case 'greeting':
            desiredPos.current.set(-81.2, 2.55, 19.8);
            desiredTarget.current.set(
              -86.0,
              1.42,
              vipSpeakingSpeaker === 'vip' ? 18.7 : vipSpeakingSpeaker === 'sales' ? 17.4 : 18.1
            );
            lerpSpeed = 4.6;
            break;

          case 'consulting':
          case 'selecting_car':
            desiredPos.current.set(tc.x + 5.6, 3.1, Math.min(20.8, tc.z + 8.2));
            desiredTarget.current.set(tc.x - 0.6, 1.32, tc.z + 2.1);
            lerpSpeed = 4.2;
            break;

          case 'walking_to_desk':
            desiredPos.current.set(vp.x - 4.6, 3.05, vp.z + 5.4);
            desiredTarget.current.set(vp.x + 0.4, 1.32, vp.z - 1.4);
            lerpSpeed = 5.0;
            break;

          case 'drinking_and_drafting':
          case 'signing_contract':
          case 'payment':
            desiredPos.current.set(-73.4, 2.28, -3.15);
            desiredTarget.current.set(
              -69.6,
              1.20,
              vipSpeakingSpeaker === 'vip' ? -5.68 : vipSpeakingSpeaker === 'sales' ? -4.65 : -5.18
            );
            lerpSpeed = 4.8;
            break;

          case 'preparing_delivery':
            desiredPos.current.set(-51.5, 6.4, 88.5);
            desiredTarget.current.set(-48.5, 2.8, 69.8);
            lerpSpeed = 4.0;
            break;

          case 'ceremony_fireworks':
            if (vipBirthdayPhase === 'entrance') {
              // Grand Red Carpet hero framing + Giant "HAPPY BIRTHDAY THẦY LÊ TRUNG HIẾU" LED wall + staff lining both sides!
              desiredPos.current.set(-48.5 + Math.sin(t * 0.28) * 3.0, 5.4, 87.2);
              desiredTarget.current.set(-48.5, 3.0, 68.0);
              lerpSpeed = 3.8;
            } else if (vipBirthdayPhase === 'cake_bring') {
              // Follow Hoàng Việt Anh carrying the illuminated 3-tier birthday cake onto the center marble pedestal!
              desiredPos.current.set(-41.8, 3.6, 80.4);
              desiredTarget.current.set(-45.8, 1.55, 72.1);
              lerpSpeed = 4.2;
            } else if (vipBirthdayPhase === 'cake_blow') {
              // Intimate warm close-up of Thầy Lê Trung Hiếu blowing out all 9 candles + rising smoke wisps!
              desiredPos.current.set(-45.3, 2.55, 77.6);
              desiredTarget.current.set(-46.3, 1.48, 72.1);
              lerpSpeed = 4.4;
            } else if (vipBirthdayPhase === 'chairman_speech') {
              // Medium two-shot framing Chủ tịch Nguyễn Anh Tuấn speaking warmly face-to-face with Thầy Lê Trung Hiếu!
              desiredPos.current.set(-49.8 + Math.sin(t * 0.25) * 0.9, 2.9, 79.4);
              desiredTarget.current.set(-47.4, 1.85, 70.6);
              lerpSpeed = 4.0;
            } else if (vipBirthdayPhase === 'special_gift') {
              // Spotlight reveal framing the real EV on turntable + Chủ tịch handing glowing key + "MÓN QUÀ ĐẶC BIỆT" LED wall!
              desiredPos.current.set(-57.8 + Math.sin(t * 0.34) * 2.5, 4.7, 80.6);
              desiredTarget.current.set(-51.4, 2.3, 68.4);
              lerpSpeed = 4.0;
            } else if (vipBirthdayPhase === 'mu_tribute') {
              // Vibrant Crimson-Red MU stadium angle framing Mai Danh Đức + "ONCE A RED, ALWAYS A RED!" + spinning soccer balls!
              desiredPos.current.set(-50.6 + Math.sin(t * 0.34) * 2.2, 3.9, 83.2);
              desiredTarget.current.set(-47.6, 2.85, 67.5);
              lerpSpeed = 4.0;
            } else {
              // Grand Party Finale & Souvenir Group Photo: wide panoramic showcase of all 15+ staff, confetti & multi-wave sky fireworks!
              desiredPos.current.set(-48.5 + Math.sin(t * 0.24) * 5.0, 6.8, 89.2);
              desiredTarget.current.set(-48.5, 4.8, 66.2);
              lerpSpeed = 3.4;
            }
            break;

          case 'receiving_car':
            if (tr.subPhase === 'key_handover') {
              desiredPos.current.set(-56.8, 2.6, 75.0);
              desiredTarget.current.set(-51.6, 1.45, 70.4);
              lerpSpeed = 4.8;
            } else {
              desiredPos.current.set(-58.4, 2.55, 73.2);
              desiredTarget.current.set(-52.7, 1.25, 68.2);
              lerpSpeed = 5.0;
            }
            break;

          case 'driving_away':
            // Special Comedy Mode Camera Choreography (Chase -> Dramatic Zoom-In -> Wide Reveal -> Grand Zoom-Out!)
            if (tr.comedyPhase === 'warning') {
              // Tight suspenseful angle zooming in on the wobbling EV out on City Boulevard!
              desiredPos.current.set(tr.incidentPos.x - 8.2, 3.4, tr.incidentPos.z + 6.4);
              desiredTarget.current.set(tr.incidentPos.x, 1.35, tr.incidentPos.z);
              lerpSpeed = 5.5;
            } else if (tr.comedyPhase === 'explosion') {
              // Rapid dramatic zoom-in capturing BOTH the cartoon explosion/wreck & Lê Trung Hiếu's comic hop/poof!
              const expAge = Math.max(0, tr.comedyElapsed - 1.4);
              const shake = expAge < 0.72 ? Math.sin(t * 58) * (1 - expAge / 0.72) * 0.48 : 0;
              desiredPos.current.set(tr.incidentPos.x - 4.4 + shake, 3.35 + shake * 0.5, tr.incidentPos.z + 8.6);
              desiredTarget.current.set(tr.incidentPos.x - 0.3, 1.4, tr.incidentPos.z + 0.9);
              lerpSpeed = 7.2;
            } else if (tr.comedyPhase === 'reveal') {
              // Sweeps cleanly out to a wide panoramic view of the smoking wreck in the middle of the boulevard!
              desiredPos.current.set(tr.incidentPos.x - 16.0, 14.5, tr.incidentPos.z + 25.0);
              desiredTarget.current.set(tr.incidentPos.x, 2.1, tr.incidentPos.z);
              lerpSpeed = 2.8;
            } else if (tr.comedyPhase === 'outro') {
              // Grand cinematic zoom-out framing the whole NGUYỄN ANH TUẤN MOTORS campus & city skyline!
              desiredPos.current.set(-14.0, 44.0, 178.0);
              desiredTarget.current.set(-34.0, 6.0, 52.0);
              lerpSpeed = 2.0;
            } else if (tr.subPhase === 'closing_pullback') {
              desiredPos.current.set(cp.x - 24.0, 15.5, cp.z + 26.0);
              desiredTarget.current.set(cp.x + 4.0, 2.2, cp.z);
              lerpSpeed = 3.2;
            } else {
              // Crisp elevated chase camera right behind the departing EV exiting HQ Gate onto City Boulevard!
              const sinY = Math.sin(tr.carRotY);
              const cosY = Math.cos(tr.carRotY);
              desiredPos.current.set(cp.x - sinY * 12.2, 4.9, cp.z - cosY * 12.2);
              desiredTarget.current.set(cp.x + sinY * 3.8, 1.35, cp.z + cosY * 3.8);
              lerpSpeed = 5.4;
            }
            break;

          default:
            desiredPos.current.set(...CAMERA_PRESETS.overview.position);
            desiredTarget.current.set(...CAMERA_PRESETS.overview.target);
        }
      }

      // Clamp height cleanly above floor/ground
      desiredPos.current.y = Math.max(1.85, desiredPos.current.y);
      const alpha = 1 - Math.exp(-lerpSpeed * dt);
      camera.position.lerp(desiredPos.current, alpha);
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      controlsRef.current.update();
      return;
    }

    // 2. Standard One-Shot Preset / Room Focus Animation
    if (!animating.current) return;
    const step = Math.min(1, dt * 4.5);
    camera.position.lerp(goalPos.current, step);
    controlsRef.current.target.lerp(goalTarget.current, step);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(goalPos.current) < 0.16 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.16
    ) {
      animating.current = false;
      onDone();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan
      screenSpacePanning
      minDistance={vipTrackRef.current.active || factoryTourStage > 0 ? 3.2 : 8}
      maxDistance={1050}
      minPolarAngle={0.06}
      maxPolarAngle={Math.PI / 2 - 0.03}
      target={CAMERA_PRESETS.overview.target}
      onStart={() => {
        animating.current = false;
        // IMMEDIATELY yield control to user drag/zoom without ever fighting!
        if (factoryTourStage > 0 && factoryTourCameraMode !== 'manual') {
          onFactoryTourCameraUserTakeover?.();
        }
        if (vipTrackRef.current.active && vipCameraMode !== 'paused') {
          onVipCameraUserTakeover?.();
        }
      }}
    />
  );
};

export const BuildingScene3D: React.FC<BuildingScene3DProps> = React.memo(({
  rooms,
  employees,
  cars,
  garageOrders,
  activeFloor,
  facadeVisible,
  selectedRoom,
  selectedEmployee,
  selectedCarId,
  cameraGoal,
  showLabels,
  timeMode,
  quality,
  autoQuality = true,
  recommendedQuality = 'balanced',
  onAutoQualityChange,
  cameraPreset,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  warehouseUnits,
  activeShipment,
  factoryTourStage = 0,
  factoryTourPaused = false,
  factoryTourCameraMode = 'auto',
  onFactoryTourStageComplete,
  onFactoryTourCameraUserTakeover,
  onShipmentAnimFinished,
  vipJourney = null,
  vipSalesEmployee = null,
  vipCameraMode = 'auto',
  vipFireworksActive = false,
  vipSpeakingSpeaker = null,
  vipBirthdayPhase = 'inactive',
  vipBirthdayPhaseElapsed = 0,
  vipBirthdayEffectLevel = 'high',
  vipComedyMode = false,
  vipComedyReplayActive = false,
  vipComedyReplayNonce = 0,
  vipComedySkipped = false,
  onVipAutoAdvance,
  onVipDriveAwayCompleted,
  onVipTourCarFocus,
  onVipComedyPhaseChange,
  onVipCameraUserTakeover,
  onSelectRoom,
  onSelectEmployee,
  onSelectCar,
  onOpenGarage,
  onNavStateChange,
  onMetrics,
  onClearCameraGoal
}) => {
  const qCfg = QUALITY_CONFIG[quality];
  const [adaptiveDpr, setAdaptiveDpr] = useState<number>(qCfg.dprRange[1]);
  const [selectedEvStation, setSelectedEvStation] = useState<EvStationLiveSnapshot | null>(null);
  const [evStationOverrides, setEvStationOverrides] = useState<Record<string, EvStationStatus>>({});
  const [evDispatchNonces, setEvDispatchNonces] = useState<Record<string, number>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const vipTrackRef = useRef<VipLiveTrackState>(createInitialVipTrackState());
  const factoryTourTrackRef = useRef<FactoryTourTrackState>(createInitialFactoryTourTrackState());
  const hudListenerRef = useRef<((m: SceneMetrics) => void) | null>(null);

  const subscribeHud = useCallback((fn: (m: SceneMetrics) => void) => {
    hudListenerRef.current = fn;
    return () => {
      if (hudListenerRef.current === fn) hudListenerRef.current = null;
    };
  }, []);

  const handlePerfSample = useCallback(
    (m: SceneMetrics) => {
      hudListenerRef.current?.(m);
      onMetrics?.(m);
    },
    [onMetrics]
  );

  const handleSelectEvStation = useCallback((snap: EvStationLiveSnapshot) => {
    setSelectedEvStation(snap);
  }, []);

  useEffect(() => {
    setAdaptiveDpr(qCfg.dprRange[1]);
  }, [quality, qCfg]);

  const setStationOverride = (stationId: string, status?: EvStationStatus) => {
    setEvStationOverrides((prev) => {
      const next = { ...prev };
      if (!status) delete next[stationId];
      else next[stationId] = status;
      return next;
    });
    if (selectedEvStation && selectedEvStation.id === stationId && status) {
      setSelectedEvStation({
        ...selectedEvStation,
        status,
        batteryPct: status === 'full' ? 100 : status === 'charging' ? 68 : 0
      });
    }
  };

  const triggerStationDemo = (stationId: string) => {
    setStationOverride(stationId, undefined);
    setEvDispatchNonces((prev) => ({ ...prev, [stationId]: (prev[stationId] || 0) + 1 }));
    if (selectedEvStation && selectedEvStation.id === stationId) {
      setSelectedEvStation({ ...selectedEvStation, status: 'charging', batteryPct: 24 });
    }
  };

  return (
    <SceneErrorBoundary>
      <div ref={containerRef} className="relative h-full w-full overflow-hidden">
        <Canvas
          shadows={qCfg.shadows}
          dpr={[qCfg.dprRange[0], adaptiveDpr]}
          resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
          gl={{
            antialias: quality !== 'performance',
            alpha: false,
            stencil: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06
          }}
          camera={{
            position: CAMERA_PRESETS.overview.position,
            fov: 42,
            near: 0.6,
            far: 3400
          }}
          className="h-full w-full"
        >
          <PerformanceMonitor
            onIncline={() => {
              if (autoQuality) setAdaptiveDpr(qCfg.dprRange[1]);
            }}
            onDecline={() => {
              if (autoQuality) setAdaptiveDpr(qCfg.dprRange[0]);
            }}
          />
          <ExposureSync timeMode={timeMode} shadows={qCfg.shadows} />
          <ViewportResizeSync containerRef={containerRef} />
          <PerfProbe
            quality={quality}
            autoQuality={autoQuality}
            recommendedQuality={recommendedQuality}
            onSample={handlePerfSample}
            onAutoQualityChange={onAutoQualityChange}
          />
          <CampusScene
            rooms={rooms}
            employees={employees}
            cars={cars}
            garageOrders={garageOrders}
            activeFloor={activeFloor}
            facadeVisible={facadeVisible}
            selectedRoom={selectedRoom}
            selectedEmployee={selectedEmployee}
            selectedCarId={selectedCarId}
            showLabels={showLabels}
            timeMode={timeMode}
            quality={quality}
            meetingPhase={meetingPhase}
            speakingEmployeeId={speakingEmployeeId}
            chairmanSpeaking={chairmanSpeaking}
            warehouseUnits={warehouseUnits}
            activeShipment={activeShipment}
            factoryTourStage={factoryTourStage}
            factoryTourPaused={factoryTourPaused}
            factoryTourTrackRef={factoryTourTrackRef}
            onFactoryTourStageComplete={onFactoryTourStageComplete}
            onShipmentAnimFinished={onShipmentAnimFinished}
            vipJourney={vipJourney}
            vipSalesEmployee={vipSalesEmployee}
            vipFireworksActive={vipFireworksActive}
            vipSpeakingSpeaker={vipSpeakingSpeaker}
            vipBirthdayPhase={vipBirthdayPhase}
            vipBirthdayPhaseElapsed={vipBirthdayPhaseElapsed}
            vipBirthdayEffectLevel={vipBirthdayEffectLevel}
            vipComedyMode={vipComedyMode}
            vipComedyReplayActive={vipComedyReplayActive}
            vipComedyReplayNonce={vipComedyReplayNonce}
            vipComedySkipped={vipComedySkipped}
            vipTrackRef={vipTrackRef}
            onVipAutoAdvance={onVipAutoAdvance}
            onVipDriveAwayCompleted={onVipDriveAwayCompleted}
            onVipTourCarFocus={onVipTourCarFocus}
            onVipComedyPhaseChange={onVipComedyPhaseChange}
            onSelectRoom={onSelectRoom}
            onSelectEmployee={onSelectEmployee}
            onSelectCar={onSelectCar}
            onOpenGarage={onOpenGarage}
            onNavStateChange={onNavStateChange}
            selectedEvStationId={selectedEvStation?.id ?? null}
            evStationOverrides={evStationOverrides}
            evDispatchNonces={evDispatchNonces}
            onSelectEvStation={handleSelectEvStation}
          />
          <CameraRig
            cameraGoal={cameraGoal}
            cameraPreset={cameraPreset}
            vipCameraMode={vipCameraMode}
            vipTrackRef={vipTrackRef}
            vipSpeakingSpeaker={vipSpeakingSpeaker}
            vipBirthdayPhase={vipBirthdayPhase}
            factoryTourStage={factoryTourStage}
            factoryTourPaused={factoryTourPaused}
            factoryTourCameraMode={factoryTourCameraMode}
            factoryTourTrackRef={factoryTourTrackRef}
            onVipCameraUserTakeover={onVipCameraUserTakeover}
            onFactoryTourCameraUserTakeover={onFactoryTourCameraUserTakeover}
            onDone={onClearCameraGoal}
          />
        </Canvas>

        {/* Zero-Re-Render Isolated Live Performance Telemetry HUD */}
        <PerfHudOverlay quality={quality} autoQuality={autoQuality} subscribe={subscribeHud} />

        {/* Interactive Urban EV Charging Station 3D Simulation Inspector Overlay */}
        {selectedEvStation && (
          <div className="pointer-events-auto absolute bottom-14 right-4 z-30 w-80 rounded-2xl border border-sky-400/35 bg-[#0A1628]/92 p-4 text-slate-100 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-sky-300">
                    {selectedEvStation.code}
                  </span>
                  <span className="rounded border border-slate-600/60 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    MÔ PHỎNG 3D
                  </span>
                </div>
                <h4 className="mt-1 text-sm font-bold text-white">{selectedEvStation.name}</h4>
                <p className="text-[11px] text-slate-400">{selectedEvStation.district}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvStation(null)}
                className="rounded-lg border border-slate-700/70 bg-slate-800/70 px-2 py-0.5 text-xs text-slate-300 transition hover:border-sky-400/50 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-700/60 bg-[#0F2038]/80 px-3 py-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Trạng thái trụ sạc</div>
                <span
                  className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                    EV_STATUS_META[evStationOverrides[selectedEvStation.id] ?? selectedEvStation.status].badgeBg
                  }`}
                >
                  {EV_STATUS_META[evStationOverrides[selectedEvStation.id] ?? selectedEvStation.status].label}
                </span>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Công suất DC</div>
                <div className="text-sm font-extrabold text-sky-300">{selectedEvStation.powerKw} kW</div>
              </div>
            </div>

            {(evStationOverrides[selectedEvStation.id] ?? selectedEvStation.status) === 'charging' ||
            (evStationOverrides[selectedEvStation.id] ?? selectedEvStation.status) === 'full' ? (
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Mức pin mô phỏng</span>
                  <span className="font-bold text-sky-300">
                    {(evStationOverrides[selectedEvStation.id] ?? selectedEvStation.status) === 'full'
                      ? '100%'
                      : `${selectedEvStation.batteryPct}%`}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
                    style={{
                      width: `${
                        (evStationOverrides[selectedEvStation.id] ?? selectedEvStation.status) === 'full'
                          ? 100
                          : Math.max(8, selectedEvStation.batteryPct)
                      }%`
                    }}
                  />
                </div>
              </div>
            ) : null}

            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {(['available', 'charging', 'full', 'offline'] as EvStationStatus[]).map((st) => {
                const active = (evStationOverrides[selectedEvStation.id] ?? selectedEvStation.status) === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStationOverride(selectedEvStation.id, st)}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                      active
                        ? 'border-sky-400 bg-sky-500/25 text-white'
                        : 'border-slate-700/70 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {EV_STATUS_META[st].label}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => triggerStationDemo(selectedEvStation.id)}
                className="flex-1 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow transition hover:brightness-110"
              >
                ⚡ Điều xe vào sạc thử 3D
              </button>
              <button
                type="button"
                onClick={() => setStationOverride(selectedEvStation.id, undefined)}
                className="rounded-xl border border-slate-600/70 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/50"
              >
                Tự động
              </button>
            </div>
          </div>
        )}
      </div>
    </SceneErrorBoundary>
  );
});
