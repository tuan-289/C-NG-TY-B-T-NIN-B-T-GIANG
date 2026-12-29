import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  Eye,
  EyeOff,
  Layers,
  DoorOpen,
  Users,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  CarFront,
  Building2,
  ScanEye,
  Wrench,
  Monitor,
  ExternalLink,
  Maximize2,
  Minimize2,
  Mic,
  Factory,
  Crown,
  Clapperboard
} from 'lucide-react';
import {
  Car,
  Employee,
  GarageServiceOrder,
  Room,
  VipBirthdayEffectLevel,
  VipBirthdayPhase,
  VipCameraMode,
  VipJourneyStage,
  VipJourneyStateResponse
} from '../../types';
import { BuildingScene3D, CameraPreset } from '../three/BuildingScene3D';
import { CampusCarInfo } from '../three/CampusCars';
import { EmployeeNavState, MeetingPhase } from '../three/EmployeeNavigation';
import { FactoryControlModal, FactoryOverviewData } from '../modals/FactoryControlModal';
import { FactoryTourPanel } from '../FactoryTourPanel';
import { VipJourneyPanel } from '../VipJourneyPanel';
import { VipComedyPhase } from '../three/VipCustomerJourney3D';
import { VipAudioState } from '../../utils/VipAudioEngine';
import { ActiveShipment3D } from '../three/EvCarrierTruck3D';
import { LiveFactoryUnit } from '../three/GigafactoryCampus3D';
import {
  CAMERA_PRESETS,
  detectRecommendedQuality,
  getFloorCameraGoal,
  getRoomCameraGoal,
  getShowroomCarGoal,
  QUALITY_CONFIG,
  QualityLevel
} from '../three/campusLayout';

interface Office3DViewProps {
  rooms: Room[];
  employees: Employee[];
  cars: Car[];
  garageOrders: GarageServiceOrder[];
  initialRoomId?: string | null;
  initialEmployeeId?: string | null;
  externalPreset?: CameraPreset | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  meetingPhase: MeetingPhase;
  speakingEmployeeId: string | null;
  chairmanSpeaking: boolean;
  onStartCompanyMeeting: () => void;
  onNavStateChange: (empId: string, state: EmployeeNavState) => void;
  onClearExternalPreset?: () => void;
  onSelectEmployee: (emp: Employee) => void;
  onOpenRoomWorkspace: (room: Room) => void;
  onOpenMeeting: () => void;
  onOpenGarage: (orderId?: string) => void;
  onInspectCar: (car: CampusCarInfo) => void;
  selectedEmployee: Employee | null;
  vipPanelOpen: boolean;
  onSetVipPanelOpen: (open: boolean) => void;
  vipState: VipJourneyStateResponse | null;
  onVipStateChange: (next: VipJourneyStateResponse) => void;
  vipCameraMode: VipCameraMode;
  onVipCameraModeChange: (mode: VipCameraMode) => void;
  vipFireworksActive: boolean;
  onSetVipFireworksActive: (active: boolean) => void;
  vipBirthdayPhase: VipBirthdayPhase;
  onSetVipBirthdayPhase: (phase: VipBirthdayPhase) => void;
  vipBirthdayPhaseElapsed: number;
  onSetVipBirthdayPhaseElapsed: (sec: number) => void;
  vipBirthdayEffectLevel: VipBirthdayEffectLevel;
  onSetVipBirthdayEffectLevel: (lvl: VipBirthdayEffectLevel) => void;
  vipTourFocusModel: string;
  onVipTourCarFocus: (modelCode: string) => void;
  vipAudioState: VipAudioState;
  vipComedyMode: boolean;
  onSetVipComedyMode: (enabled: boolean) => void;
  vipComedyPhase: VipComedyPhase;
  onVipComedyPhaseChange: (phase: VipComedyPhase) => void;
  vipComedyReplayActive: boolean;
  vipComedyReplayNonce: number;
  vipComedySkipped: boolean;
  onReplayVipComedy: () => void;
  onSkipVipComedy: () => void;
  onVipAutoAdvance: (nextStage: VipJourneyStage) => void;
  onVipDriveAwayCompleted: () => void;
  onRefreshCompanyData: () => void;
  factoryTourTriggerNonce?: number;
}

export const Office3DView: React.FC<Office3DViewProps> = ({
  rooms,
  employees,
  cars,
  garageOrders,
  initialRoomId,
  initialEmployeeId,
  externalPreset,
  isFullscreen,
  onToggleFullscreen,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  onStartCompanyMeeting,
  onNavStateChange,
  onClearExternalPreset,
  onSelectEmployee,
  onOpenRoomWorkspace,
  onOpenMeeting,
  onOpenGarage,
  onInspectCar,
  selectedEmployee,
  vipPanelOpen,
  onSetVipPanelOpen,
  vipState,
  onVipStateChange,
  vipCameraMode,
  onVipCameraModeChange,
  vipFireworksActive,
  onSetVipFireworksActive,
  vipBirthdayPhase,
  onSetVipBirthdayPhase,
  vipBirthdayPhaseElapsed,
  onSetVipBirthdayPhaseElapsed,
  vipBirthdayEffectLevel,
  onSetVipBirthdayEffectLevel,
  vipTourFocusModel,
  onVipTourCarFocus,
  vipAudioState,
  vipComedyMode,
  onSetVipComedyMode,
  vipComedyPhase,
  onVipComedyPhaseChange,
  vipComedyReplayActive,
  vipComedyReplayNonce,
  vipComedySkipped,
  onReplayVipComedy,
  onSkipVipComedy,
  onVipAutoAdvance,
  onVipDriveAwayCompleted,
  onRefreshCompanyData,
  factoryTourTriggerNonce = 0
}) => {
  const [activeFloor, setActiveFloor] = useState<number | null>(null);
  const [prevCameraPreset, setPrevCameraPreset] = useState<CameraPreset>('overview');
  const [facadeVisible, setFacadeVisible] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [timeMode, setTimeMode] = useState<'day' | 'sunset' | 'night'>('day');
  const [quality, setQuality] = useState<QualityLevel>('balanced');
  const [autoQuality, setAutoQuality] = useState<boolean>(true);
  const [autoQualityNotice, setAutoQualityNotice] = useState<string | null>(null);
  const [recommended] = useState<QualityLevel>(() => detectRecommendedQuality());
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [selectedCar, setSelectedCar] = useState<CampusCarInfo | null>(null);
  const [factoryOpen, setFactoryOpen] = useState(false);
  const [factoryData, setFactoryData] = useState<FactoryOverviewData | null>(null);

  // Interactive 10-Stage EV Production Factory Tour state!
  const [factoryTourOpen, setFactoryTourOpen] = useState(false);
  const [factoryTourStage, setFactoryTourStage] = useState(0);
  const [factoryTourPaused, setFactoryTourPaused] = useState(false);
  const [factoryTourCameraMode, setFactoryTourCameraMode] = useState<'auto' | 'overview' | 'manual'>('auto');
  const [factoryTourFinished, setFactoryTourFinished] = useState(false);

  const loadFactoryOverview = async (): Promise<FactoryOverviewData | null> => {
    try {
      const r = await fetch('/api/factory/overview');
      if (!r.ok) return null;
      const d: FactoryOverviewData = await r.json();
      setFactoryData(d);
      return d;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    loadFactoryOverview();
  }, []);

  const launchFactoryProductionTour = () => {
    setActiveFloor(null);
    setSelectedRoom(null);
    setSelectedCar(null);
    onSetVipPanelOpen(false);
    setFactoryTourOpen(true);
    setFactoryTourFinished(false);
    setFactoryTourPaused(false);
    setFactoryTourCameraMode('auto');
    setCameraGoal(null);
    setFactoryTourStage(1);
    loadFactoryOverview();
  };

  useEffect(() => {
    if (factoryTourTriggerNonce > 0) {
      launchFactoryProductionTour();
    }
  }, [factoryTourTriggerNonce]);

  const warehouseUnits: LiveFactoryUnit[] = useMemo(
    () => (factoryData?.units || []).filter((u) => u.status === 'warehouse'),
    [factoryData]
  );
  const activeShipment: ActiveShipment3D | null = useMemo(() => {
    const activeShipmentObj = (factoryData?.shipments || []).find((s) =>
      ['loading', 'in_transit', 'unloading', 'interrupted'].includes(s.status)
    );
    return activeShipmentObj
      ? {
          id: activeShipmentObj.id,
          shipmentCode: activeShipmentObj.shipmentCode,
          status: activeShipmentObj.status as ActiveShipment3D['status'],
          units: (factoryData?.units || []).filter((u) => activeShipmentObj.unitIds.includes(u.id))
        }
      : null;
  }, [factoryData]);

  const [cameraGoal, setCameraGoal] = useState<{
    position: [number, number, number];
    target: [number, number, number];
  } | null>(null);

  const focusRoom = useCallback((room: Room) => {
    setSelectedRoom(room);
    setSelectedCar(null);
    setActiveFloor(room.floor);
    setCameraGoal(getRoomCameraGoal(room));
  }, []);

  const handleSelectCar = useCallback((car: CampusCarInfo) => {
    setSelectedCar(car);
    setSelectedRoom(null);
    setCameraGoal(getShowroomCarGoal(car.position));
  }, []);

  const handleSelectEmployee3D = useCallback(
    (emp: Employee) => {
      const rm = rooms.find((r) => r.id === emp.roomId);
      if (rm) focusRoom(rm);
      onSelectEmployee(emp);
    },
    [rooms, focusRoom, onSelectEmployee]
  );

  const handleClearCameraGoal = useCallback(() => setCameraGoal(null), []);
  const handleFactoryTourStageComplete = useCallback((st: number) => {
    if (st === 10) setFactoryTourFinished(true);
  }, []);
  const handleFactoryTourCameraUserTakeover = useCallback(() => setFactoryTourCameraMode('manual'), []);
  const handleVipCameraUserTakeover = useCallback(() => onVipCameraModeChange('paused'), [onVipCameraModeChange]);

  const handleAutoQualityChange = useCallback((next: QualityLevel, notice: string) => {
    setQuality(next);
    setAutoQualityNotice(notice);
  }, []);

  useEffect(() => {
    if (!autoQualityNotice) return;
    const t = window.setTimeout(() => setAutoQualityNotice(null), 4500);
    return () => window.clearTimeout(t);
  }, [autoQualityNotice]);

  const resetOverview = () => {
    setActiveFloor(null);
    setSelectedRoom(null);
    setSelectedCar(null);
    setFacadeVisible(true);
    setCameraPreset('overview');
    setCameraGoal(CAMERA_PRESETS.overview);
  };

  const selectFloor = (floor: number | null) => {
    if (activeFloor === null && floor !== null) {
      setPrevCameraPreset(cameraPreset);
    }
    setActiveFloor(floor);
    setSelectedRoom(null);
    setSelectedCar(null);
    if (floor === null) {
      setFacadeVisible(true);
      setCameraPreset('overview');
      setCameraGoal(CAMERA_PRESETS.overview);
    } else {
      setCameraGoal(getFloorCameraGoal(floor));
    }
  };

  const exitFloorMode = () => {
    setActiveFloor(null);
    setSelectedRoom(null);
    setSelectedCar(null);
    setFacadeVisible(true);
    const restorePreset = prevCameraPreset || 'overview';
    setCameraPreset(restorePreset);
    setCameraGoal(CAMERA_PRESETS[restorePreset] || CAMERA_PRESETS.overview);
  };

  useEffect(() => {
    if (initialRoomId) {
      const rm = rooms.find((r) => r.id === initialRoomId);
      if (rm) focusRoom(rm);
    }
  }, [initialRoomId]);

  useEffect(() => {
    if (initialEmployeeId) {
      const emp = employees.find((e) => e.id === initialEmployeeId);
      if (emp) {
        const rm = rooms.find((r) => r.id === emp.roomId);
        if (rm) focusRoom(rm);
      }
    }
  }, [initialEmployeeId]);

  useEffect(() => {
    if (externalPreset) {
      setCameraPreset(externalPreset);
      setCameraGoal(CAMERA_PRESETS[externalPreset]);
      onClearExternalPreset?.();
    }
  }, [externalPreset]);

  // Auto-open Floor 2 Boardroom cutaway whenever Company Meeting is active so Chairman & all 43 staff are 100% visible!
  useEffect(() => {
    if (meetingPhase === 'summoning' || meetingPhase === 'ongoing' || meetingPhase === 'paused') {
      setActiveFloor(2);
      setFacadeVisible(false);
    } else if (meetingPhase === 'idle') {
      setFacadeVisible(true);
    }
  }, [meetingPhase]);

  // Ensure Floor 1 Showroom & Outdoor VIP Delivery Stage / Comedy Boulevard are unobstructed!
  useEffect(() => {
    const st = vipState?.journey?.stage;
    if ((st && st !== 'idle' && st !== 'completed') || vipComedyReplayActive) {
      if (activeFloor === 2) setActiveFloor(null);
      if (!facadeVisible) setFacadeVisible(true);
    }
  }, [vipState?.journey?.stage, vipComedyReplayActive]);

  const roomEmployees = selectedRoom ? employees.filter((e) => e.roomId === selectedRoom.id) : [];

  return (
    <div
      className={
        isFullscreen
          ? 'flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-[#07111F]'
          : 'flex flex-col h-[calc(100vh-7rem)] gap-4'
      }
    >
      {/* Unified Top 3D Control Bars — ALWAYS VISIBLE ABOVE 3D VIEWPORT (Compact & Scrollable in Fullscreen, Never Covering 3D!) */}
      <div
        className={
          isFullscreen
            ? 'shrink-0 border-b border-cyan-500/25 bg-[#081326]/95 px-3 py-1.5 space-y-1.5 shadow-md'
            : 'flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3 shadow-sm'
        }
      >
        {/* Row 1: Floor Views + Feature Controls + Fullscreen Toggle / Exit */}
        <div
          className={
            isFullscreen
              ? 'flex items-center gap-1.5 overflow-x-auto pb-0.5'
              : 'flex flex-wrap items-center justify-between gap-2 w-full'
          }
        >
          <div className={`flex items-center gap-1.5 ${isFullscreen ? 'shrink-0' : 'flex-wrap'}`}>
            <span
              className={`text-xs font-bold flex items-center gap-1 mr-0.5 whitespace-nowrap ${
                isFullscreen ? 'text-[#FDE68A]' : 'text-[#9A7412]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Xem tầng:
            </span>
            <button
              onClick={() => selectFloor(null)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition border whitespace-nowrap ${
                activeFloor === null
                  ? 'bg-[#0B1730] text-[#F3D46B] border-[#D4AF37] shadow-sm'
                  : isFullscreen
                  ? 'bg-[#101E32] text-slate-200 border-cyan-500/25 hover:border-[#D4AF37]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#D4AF37]'
              }`}
            >
              TỔNG THỂ
            </button>
            <button
              onClick={() => selectFloor(1)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition border whitespace-nowrap ${
                activeFloor === 1
                  ? 'bg-cyan-400 text-[#0B1730] border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                  : 'bg-[#0B1728] text-cyan-200 border-cyan-500/35 hover:border-cyan-400'
              }`}
            >
              TẦNG 1 – SHOWROOM
            </button>
            <button
              onClick={() => selectFloor(2)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition border whitespace-nowrap ${
                activeFloor === 2
                  ? 'bg-[#D4AF37] text-[#0B1730] border-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.45)]'
                  : 'bg-[#0B1728] text-[#FDE68A] border-[#D4AF37]/45 hover:border-[#D4AF37]'
              }`}
            >
              TẦNG 2 – VĂN PHÒNG
            </button>
            {activeFloor !== null && (
              <button
                onClick={exitFloorMode}
                className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition border border-rose-400 bg-rose-600 text-white hover:bg-rose-500 shadow-sm whitespace-nowrap"
              >
                THOÁT XEM TẦNG
              </button>
            )}
          </div>

          <div className={`flex items-center gap-1.5 ${isFullscreen ? 'shrink-0 ml-auto' : 'flex-wrap'}`}>
            <button
              onClick={() => setFacadeVisible((v) => !v)}
              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition whitespace-nowrap ${
                facadeVisible
                  ? isFullscreen
                    ? 'bg-[#101E32] text-slate-100 border-cyan-500/30 hover:border-[#D4AF37]'
                    : 'bg-slate-50 text-[#0B1730] border-slate-200 hover:border-[#D4AF37]'
                  : 'bg-[#0B1730] text-[#22D3EE] border-[#22D3EE]'
              }`}
            >
              {facadeVisible ? <Building2 className="h-3.5 w-3.5 text-[#38BDF8]" /> : <ScanEye className="h-3.5 w-3.5 text-[#22D3EE]" />}
              {facadeVisible ? 'Ẩn mặt tiền (Cắt lớp)' : 'Hiện mặt kính'}
            </button>
            <button
              onClick={() => setShowLabels((v) => !v)}
              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition whitespace-nowrap ${
                isFullscreen
                  ? 'bg-[#101E32] text-slate-100 border-cyan-500/30 hover:border-[#D4AF37]'
                  : 'bg-slate-50 text-[#0B1730] border-slate-200 hover:border-[#D4AF37]'
              }`}
            >
              {showLabels ? <Eye className="h-3.5 w-3.5 text-[#D4AF37]" /> : <EyeOff className="h-3.5 w-3.5" />}
              {showLabels ? 'Ẩn nhãn' : 'Hiện nhãn'}
            </button>
            <button
              onClick={() => setFactoryOpen(true)}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-emerald-400/60 bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm hover:bg-emerald-500 transition whitespace-nowrap"
            >
              <Factory className="h-3.5 w-3.5" />
              NHÀ MÁY & VẬN CHUYỂN
            </button>
            <button
              onClick={launchFactoryProductionTour}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#00D4FF] to-[#2563EB] px-2.5 py-1 text-[11px] font-black text-white shadow-[0_0_14px_rgba(0,212,255,0.4)] hover:brightness-110 transition whitespace-nowrap"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              GIỚI THIỆU QUY TRÌNH SẢN XUẤT Ô TÔ ĐIỆN
            </button>
            <button
              onClick={() => onSetVipPanelOpen(!vipPanelOpen)}
              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border shadow-sm transition whitespace-nowrap ${
                vipPanelOpen
                  ? 'bg-[#D4AF37] text-[#07111F] border-[#D4AF37]'
                  : 'bg-gradient-to-r from-[#0B1730] to-[#1A2F54] text-[#FDE68A] border-[#D4AF37]/80 hover:brightness-110'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              KHÁCH HÀNG VIP
            </button>
            <button
              onClick={onStartCompanyMeeting}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-sm hover:brightness-110 transition whitespace-nowrap"
            >
              <Mic className="h-3.5 w-3.5" />
              HỌP TẤT CẢ NHÂN VIÊN
            </button>
            <button
              onClick={onToggleFullscreen}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-extrabold border shadow-sm transition whitespace-nowrap ${
                isFullscreen
                  ? 'bg-[#22D3EE] text-[#071022] border-cyan-300 hover:brightness-110'
                  : 'bg-[#0B1730] text-[#22D3EE] border-[#22D3EE]/60 hover:bg-[#132548]'
              }`}
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {isFullscreen ? 'Thoát toàn màn hình (ESC)' : 'TOÀN CẢNH TOÀN MÀN HÌNH'}
            </button>
            <button
              onClick={() => {
                if (isFullscreen) {
                  onToggleFullscreen();
                } else {
                  resetOverview();
                }
              }}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] border border-[#D4AF37] shadow-sm hover:brightness-105 transition whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Trở về toàn cảnh
            </button>
          </div>
        </div>

        {/* Row 2: Camera Presets + Time of Day + Graphics Quality + Quick Room/Garage */}
        <div
          className={
            isFullscreen
              ? 'flex w-full items-center gap-1.5 overflow-x-auto border-t border-cyan-500/15 pt-1.5'
              : 'flex w-full flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5'
          }
        >
          <span className={`shrink-0 text-[11px] font-bold ${isFullscreen ? 'text-cyan-300' : 'text-slate-500'}`}>
            Góc nhìn:
          </span>
          {([
            ['overview', 'Toàn cảnh 2 khu'],
            ['citywide', 'Toàn cảnh Đô thị'],
            ['hq_front', 'Chính diện HQ'],
            ['hq_angle', 'Góc 45° HQ'],
            ['hq_aerial', 'Trên cao HQ'],
            ['showroom', 'Showroom EV'],
            ['factory_front', 'Nhà máy EV'],
            ['park', 'Công viên'],
            ['street', 'Phố đi bộ'],
            ['avenue_night', 'Đại lộ Đêm'],
            ['downtown', 'Trung tâm Tài chính'],
            ['free', 'Tự do']
          ] as Array<[CameraPreset, string]>).map(([preset, label]) => (
            <button
              key={preset}
              onClick={() => {
                setCameraPreset(preset);
                setCameraGoal(preset === 'free' ? null : CAMERA_PRESETS[preset]);
                if (preset === 'overview') {
                  setActiveFloor(null);
                  setSelectedRoom(null);
                }
              }}
              className={`shrink-0 rounded-lg border px-2 py-0.5 text-[11px] font-bold transition whitespace-nowrap ${
                cameraPreset === preset
                  ? 'border-[#D4AF37] bg-[#0B1730] text-[#F3D46B]'
                  : isFullscreen
                  ? 'border-cyan-500/20 bg-[#101E32] text-slate-200 hover:border-[#D4AF37]'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-[#D4AF37]'
              }`}
            >
              {label}
            </button>
          ))}
          <span className={`shrink-0 ml-1 text-[11px] font-bold ${isFullscreen ? 'text-cyan-300' : 'text-slate-500'}`}>
            Thời gian:
          </span>
          {([
            ['day', Sun, 'Ban ngày'],
            ['sunset', Sunset, 'Hoàng hôn'],
            ['night', Moon, 'Ban đêm']
          ] as const).map(([mode, Icon, label]) => (
            <button
              key={mode}
              onClick={() => setTimeMode(mode)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                timeMode === mode
                  ? 'border-[#D4AF37] bg-[#FFF7DC] text-[#8A6811]'
                  : isFullscreen
                  ? 'border-cyan-500/20 bg-[#101E32] text-slate-200 hover:border-[#D4AF37]'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          ))}
          <span className={`shrink-0 ml-1 text-[11px] font-bold ${isFullscreen ? 'text-cyan-300' : 'text-slate-400'}`}>
            Đồ họa:
          </span>
          {(['performance', 'balanced', 'ultra'] as const).map((level) => (
            <button
              key={level}
              onClick={() => {
                setQuality(level);
                setAutoQuality(false);
                setAutoQualityNotice(null);
              }}
              title={`${QUALITY_CONFIG[level].shortDesc}${recommended === level ? ' · Khuyên dùng cho máy này' : ''}`}
              className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold tracking-wide transition whitespace-nowrap ${
                quality === level
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
                  : isFullscreen
                  ? 'border-cyan-500/20 bg-[#101E32] text-slate-300 hover:border-cyan-400'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-400'
              }`}
            >
              {QUALITY_CONFIG[level].label}
              {recommended === level ? ' ★' : ''}
            </button>
          ))}
          <button
            onClick={() => setAutoQuality((v) => !v)}
            title="Tự động hạ/nâng mức đồ họa theo FPS thực tế (có độ trễ chống nhấp nháy)"
            className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold transition whitespace-nowrap ${
              autoQuality
                ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.22)]'
                : isFullscreen
                ? 'border-slate-600 bg-[#101E32] text-slate-400 hover:border-slate-400'
                : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-400'
            }`}
          >
            Tự động FPS: {autoQuality ? 'BẬT' : 'TẮT'}
          </button>
          <button
            onClick={onOpenMeeting}
            className="shrink-0 ml-auto inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100 whitespace-nowrap"
          >
            <Monitor className="h-3.5 w-3.5" /> Phòng họp
          </button>
          <button
            onClick={() => onOpenGarage()}
            className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-800 hover:bg-orange-100 whitespace-nowrap"
          >
            <Wrench className="h-3.5 w-3.5" /> Gara Service
          </button>
        </div>
      </div>

      {/* Main 3D Viewport + Side Room Directory (Right Panel COMPLETELY HIDDEN in Expanded Fullscreen Mode!) */}
      <div
        className={
          isFullscreen
            ? 'relative flex-1 min-h-0 w-full overflow-hidden'
            : 'flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-0'
        }
      >
        {/* 3D Canvas — Expands to 100% width & remaining viewport height with ZERO wasted margins! */}
        <div
          className={
            isFullscreen
              ? 'h-full w-full relative overflow-hidden bg-[#071022]'
              : 'lg:col-span-3 relative rounded-2xl border border-[#D4AF37]/40 overflow-hidden shadow-md min-h-[460px] bg-[#0B1730]'
          }
        >
          <BuildingScene3D
            rooms={rooms}
            employees={employees}
            cars={cars}
            garageOrders={garageOrders}
            activeFloor={activeFloor}
            facadeVisible={facadeVisible}
            selectedRoom={selectedRoom}
            selectedEmployee={selectedEmployee}
            selectedCarId={selectedCar?.id}
            cameraGoal={cameraGoal}
            showLabels={showLabels}
            timeMode={timeMode}
            quality={quality}
            autoQuality={autoQuality}
            recommendedQuality={recommended}
            onAutoQualityChange={handleAutoQualityChange}
            cameraPreset={cameraPreset}
            meetingPhase={meetingPhase}
            speakingEmployeeId={speakingEmployeeId}
            chairmanSpeaking={chairmanSpeaking}
            warehouseUnits={warehouseUnits}
            activeShipment={activeShipment}
            factoryTourStage={factoryTourStage}
            factoryTourPaused={factoryTourPaused}
            factoryTourCameraMode={factoryTourCameraMode}
            onFactoryTourStageComplete={handleFactoryTourStageComplete}
            onFactoryTourCameraUserTakeover={handleFactoryTourCameraUserTakeover}
            vipJourney={vipState?.journey || null}
            vipSalesEmployee={vipState?.salesEmployee || null}
            vipCameraMode={vipCameraMode}
            vipFireworksActive={vipFireworksActive}
            vipSpeakingSpeaker={vipAudioState.isSpeaking ? vipAudioState.currentLine?.speaker || null : null}
            vipBirthdayPhase={vipBirthdayPhase}
            vipBirthdayPhaseElapsed={vipBirthdayPhaseElapsed}
            vipBirthdayEffectLevel={vipBirthdayEffectLevel}
            vipComedyMode={vipComedyMode}
            vipComedyReplayActive={vipComedyReplayActive}
            vipComedyReplayNonce={vipComedyReplayNonce}
            vipComedySkipped={vipComedySkipped}
            onVipAutoAdvance={onVipAutoAdvance}
            onVipDriveAwayCompleted={onVipDriveAwayCompleted}
            onVipTourCarFocus={onVipTourCarFocus}
            onVipComedyPhaseChange={onVipComedyPhaseChange}
            onVipCameraUserTakeover={handleVipCameraUserTakeover}
            onSelectRoom={focusRoom}
            onSelectEmployee={handleSelectEmployee3D}
            onSelectCar={handleSelectCar}
            onOpenGarage={onOpenGarage}
            onNavStateChange={onNavStateChange}
            onClearCameraGoal={handleClearCameraGoal}
          />

          <FactoryTourPanel
            open={factoryTourOpen}
            onClose={() => {
              setFactoryTourOpen(false);
              setFactoryTourStage(0);
              setFactoryTourFinished(false);
            }}
            stage={factoryTourStage}
            paused={factoryTourPaused}
            cameraMode={factoryTourCameraMode}
            finishedOutro={factoryTourFinished}
            factoryData={factoryData}
            audioState={vipAudioState}
            onSetStage={(s) => {
              setCameraGoal(null);
              setFactoryTourStage(s);
            }}
            onSetPaused={setFactoryTourPaused}
            onSetCameraMode={(m) => {
              setCameraGoal(null);
              setFactoryTourCameraMode(m);
            }}
            onSetFinishedOutro={setFactoryTourFinished}
            onRefreshFactoryData={loadFactoryOverview}
            onRefreshCompanyData={onRefreshCompanyData}
          />

          <VipJourneyPanel
            open={vipPanelOpen}
            onClose={() => onSetVipPanelOpen(false)}
            vipState={vipState}
            onVipStateChange={onVipStateChange}
            cameraMode={vipCameraMode}
            onCameraModeChange={(m) => {
              setCameraGoal(null);
              onVipCameraModeChange(m);
            }}
            onResetInitialCamera={resetOverview}
            fireworksActive={vipFireworksActive}
            onSetFireworksActive={onSetVipFireworksActive}
            birthdayPhase={vipBirthdayPhase}
            onSetBirthdayPhase={onSetVipBirthdayPhase}
            birthdayPhaseElapsed={vipBirthdayPhaseElapsed}
            onSetBirthdayPhaseElapsed={onSetVipBirthdayPhaseElapsed}
            birthdayEffectLevel={vipBirthdayEffectLevel}
            onSetBirthdayEffectLevel={onSetVipBirthdayEffectLevel}
            tourFocusModel={vipTourFocusModel}
            audioState={vipAudioState}
            comedyMode={vipComedyMode}
            onSetComedyMode={onSetVipComedyMode}
            comedyPhase={vipComedyPhase}
            comedyReplayActive={vipComedyReplayActive}
            onReplayComedy={onReplayVipComedy}
            onSkipComedy={onSkipVipComedy}
            onRefreshCompanyData={onRefreshCompanyData}
          />

          {autoQualityNotice && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 rounded-xl border border-emerald-400/50 bg-[#07111F]/92 px-3 py-1.5 text-[11px] font-bold text-emerald-200 shadow-lg backdrop-blur">
              ⚡ {autoQualityNotice}
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-white/90 backdrop-blur border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-[#0B1730] shadow-sm">
            Kéo chuột xoay 360° · Cuộn để phóng to/thu nhỏ · Click phòng, nhân viên hoặc xe showroom để tương tác
          </div>

          {selectedRoom && (
            <div className="absolute top-3 left-3 max-w-sm rounded-xl bg-white/95 backdrop-blur-md border border-[#D4AF37]/60 p-3.5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7412]">
                  Khu vực #{selectedRoom.roomNumber} · Tầng {selectedRoom.floor}
                </span>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="text-xs text-slate-400 hover:text-[#0B1730]"
                >
                  Đóng
                </button>
              </div>
              <h3 className="text-sm font-extrabold text-[#0B1730] mt-0.5">{selectedRoom.name}</h3>
              <p className="text-xs text-slate-600 mt-1">{selectedRoom.description}</p>
              <button
                onClick={() =>
                  selectedRoom.roomType === 'boardroom'
                    ? onOpenMeeting()
                    : selectedRoom.roomType === 'service'
                    ? onOpenGarage()
                    : onOpenRoomWorkspace(selectedRoom)
                }
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B1730] px-3 py-1.5 text-xs font-bold text-[#FDE68A] hover:brightness-110"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {selectedRoom.roomType === 'boardroom'
                  ? 'Mở Phòng họp thông minh'
                  : selectedRoom.roomType === 'service'
                  ? 'Mở Tòa nhà Gara Service Center'
                  : 'Mở Quản lý Phòng ban'}
              </button>
              <div className="mt-2.5 pt-2 border-t border-slate-200">
                <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                  <Users className="h-3 w-3 text-[#D4AF37]" />
                  Nhân viên trong phòng ({roomEmployees.length}):
                </div>
                {roomEmployees.length === 0 ? (
                  <p className="text-[11px] text-slate-500">Khu vực dùng chung / tiếp đón</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {roomEmployees.map((emp) => (
                      <button
                        key={emp.id}
                        onClick={() => onSelectEmployee(emp)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1730] hover:bg-[#D4AF37] hover:text-[#0B1730] px-2.5 py-1 text-xs font-bold text-[#F3D46B] transition"
                      >
                        <Sparkles className="h-3 w-3" />
                        {emp.name} ({emp.status})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {selectedCar && (
            <div className="absolute right-3 top-12 z-20 w-64 rounded-xl border border-[#D4AF37]/70 bg-[#0B1730]/95 p-3.5 text-white shadow-xl backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F3D46B]">
                  <CarFront className="h-3.5 w-3.5" />
                  Xe trưng bày Showroom
                </span>
                <button onClick={() => setSelectedCar(null)} className="text-xs text-slate-300 hover:text-white">
                  Đóng
                </button>
              </div>
              <h3 className="mt-1 text-sm font-extrabold">
                {selectedCar.brand} {selectedCar.model}
              </h3>
              {selectedCar.variant && (
                <p className="text-[11px] text-sky-300">{selectedCar.variant}</p>
              )}
              <p className="mt-1.5 text-xs font-bold text-[#FDE68A]">
                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                  selectedCar.priceVnd
                )}
              </p>
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] text-slate-200">
                <span
                  className="h-3 w-3 rounded-full border border-white/40 shrink-0"
                  style={{ backgroundColor: selectedCar.color }}
                />
                <span>{selectedCar.colorName || 'Sẵn sàng giao xe'}</span>
              </div>
              <button
                onClick={() => onInspectCar(selectedCar)}
                className="mt-2.5 w-full rounded-xl bg-[#D4AF37] py-1.5 text-xs font-extrabold text-[#0B1730] hover:brightness-105"
              >
                Xem chi tiết & Đặt lái thử
              </button>
            </div>
          )}
        </div>

        {/* 2-Floor HQ Directory (T1 Showroom + All 17 T2 Offices!) */}
        {!isFullscreen && (
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 flex flex-col min-h-0 shadow-sm">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B1730] flex items-center gap-1.5">
              <DoorOpen className="h-4 w-4 text-[#D4AF37]" />
              Sơ đồ Trụ sở 2 tầng
            </h3>
            <span className="text-[11px] text-slate-500 font-semibold">{rooms.length} phòng</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {rooms.map((rm) => {
              const staff = employees.filter((e) => e.roomId === rm.id);
              const active = selectedRoom?.id === rm.id;
              return (
                <button
                  key={rm.id}
                  onClick={() => focusRoom(rm)}
                  className={`w-full text-left rounded-xl p-2.5 border transition ${
                    active
                      ? 'bg-[#0B1730] border-[#D4AF37] text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200/80 text-[#0B1730] hover:border-[#D4AF37]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="truncate">
                      {rm.roomNumber}. {rm.name}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                        active ? 'bg-[#D4AF37] text-[#0B1730]' : 'bg-white text-[#9A7412] border border-slate-200'
                      }`}
                    >
                      T{rm.floor}
                    </span>
                  </div>
                  {staff.length > 0 && (
                    <div className={`mt-1 text-[11px] truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                      Phụ trách: {staff.map((s) => `${s.name} (${s.status})`).join(', ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        )}
      </div>

      <FactoryControlModal
        open={factoryOpen}
        onClose={() => setFactoryOpen(false)}
        onDataChange={(d) => setFactoryData(d)}
        onStartProductionTour={launchFactoryProductionTour}
        onFollowTruck={() => {
          setActiveFloor(null);
          setCameraPreset('free');
          setCameraGoal({ position: [0, 22, 86], target: [0, 2.5, 50] });
        }}
      />
    </div>
  );
};
