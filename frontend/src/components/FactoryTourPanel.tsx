import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Factory,
  FastForward,
  Pause,
  Play,
  RefreshCw,
  Square,
  Subtitles,
  Truck,
  Video,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { FactoryOverviewData } from './modals/FactoryControlModal';
import { vipAudioEngine, VipAudioState } from '../utils/VipAudioEngine';

export interface FactoryTourStageDef {
  stage: number;
  title: string;
  shortTitle: string;
  narration: string;
  minHoldMs: number;
}

export const FACTORY_TOUR_STAGES: FactoryTourStageDef[] = [
  {
    stage: 1,
    title: 'CÔNG ĐOẠN 1 – GIỚI THIỆU NHÀ MÁY',
    shortTitle: 'Giới thiệu nhà máy',
    narration:
      'Xin kính chào quý thầy cô và các bạn. Chào mừng mọi người đến với nhà máy sản xuất ô tô điện NGUYỄN ANH TUẤN MOTORS. Đây là khu vực sản xuất và lắp ráp các dòng xe điện hiện đại của thương hiệu. Nhà máy được tổ chức theo dây chuyền công nghệ, kết hợp giữa máy móc tự động, robot công nghiệp và đội ngũ kỹ sư, công nhân có chuyên môn.',
    minHoldMs: 900
  },
  {
    stage: 2,
    title: 'CÔNG ĐOẠN 2 – DẬP THÂN XE',
    shortTitle: 'Dập thân xe',
    narration:
      'Đầu tiên là công đoạn dập thân xe. Tại đây, các tấm kim loại được đưa vào máy ép công nghiệp để tạo thành những chi tiết như cửa xe, nắp capo, mui xe và các bộ phận thân vỏ. Những thiết bị tự động giúp đảm bảo độ chính xác và tính đồng đều của sản phẩm.',
    minHoldMs: 800
  },
  {
    stage: 3,
    title: 'CÔNG ĐOẠN 3 – HÀN THÂN XE',
    shortTitle: 'Hàn thân xe',
    narration:
      'Sau khi được tạo hình, các chi tiết kim loại được chuyển đến xưởng hàn. Tại đây, hệ thống robot tự động phối hợp để liên kết các bộ phận, tạo thành bộ khung thân xe chắc chắn. Công đoạn này đóng vai trò quan trọng đối với độ bền và kết cấu của chiếc xe.',
    minHoldMs: 800
  },
  {
    stage: 4,
    title: 'CÔNG ĐOẠN 4 – SƠN VÀ HOÀN THIỆN',
    shortTitle: 'Sơn và hoàn thiện',
    narration:
      'Tiếp theo là công đoạn sơn và hoàn thiện. Thân xe được xử lý bề mặt, phun sơn bằng hệ thống tự động và đưa qua khu vực sấy. Khách hàng có thể lựa chọn nhiều màu sắc khác nhau để tạo nên chiếc xe mang phong cách riêng.',
    minHoldMs: 800
  },
  {
    stage: 5,
    title: 'CÔNG ĐOẠN 5 – LẮP RÁP ĐỘNG CƠ ĐIỆN VÀ PIN',
    shortTitle: 'Động cơ điện & Pin',
    narration:
      'Khác với những chiếc xe sử dụng động cơ đốt trong, các dòng xe của NGUYỄN ANH TUẤN MOTORS sử dụng hệ thống truyền động hoàn toàn bằng điện. Tại đây, mô-tơ điện và bộ pin được lắp ráp, kiểm tra và chuẩn bị để đưa vào chiếc xe. Đây là những bộ phận quan trọng tạo nên khả năng vận hành của xe điện.',
    minHoldMs: 900
  },
  {
    stage: 6,
    title: 'CÔNG ĐOẠN 6 – LẮP RÁP TỔNG THỂ',
    shortTitle: 'Lắp ráp tổng thể',
    narration:
      'Khi các bộ phận đã hoàn thiện, chúng được chuyển đến dây chuyền lắp ráp tổng thể. Tại đây, thân xe, hệ thống pin, mô-tơ điện, nội thất, bánh xe và các bộ phận khác được kết nối với nhau. Qua từng công đoạn, chiếc ô tô điện dần được hoàn thiện.',
    minHoldMs: 900
  },
  {
    stage: 7,
    title: 'CÔNG ĐOẠN 7 – KIỂM TRA CHẤT LƯỢNG (QC)',
    shortTitle: 'Kiểm tra chất lượng',
    narration:
      'Trước khi xuất xưởng, mỗi chiếc xe phải trải qua quy trình kiểm tra chất lượng. Các kỹ sư tiến hành kiểm tra hệ thống điện, pin, động cơ, khung gầm, ngoại thất và các chức năng vận hành. Chỉ những chiếc xe đạt yêu cầu mới được chuyển đến kho thành phẩm.',
    minHoldMs: 900
  },
  {
    stage: 8,
    title: 'CÔNG ĐOẠN 8 – KHO THÀNH PHẨM',
    shortTitle: 'Kho thành phẩm',
    narration:
      'Sau khi vượt qua kiểm tra chất lượng, những chiếc xe hoàn thiện được đưa vào kho thành phẩm. Tại đây, xe được phân loại theo dòng sản phẩm, màu sắc và đơn hàng trước khi vận chuyển đến hệ thống showroom.',
    minHoldMs: 800
  },
  {
    stage: 9,
    title: 'CÔNG ĐOẠN 9 – ĐƯA XE LÊN XE TẢI CHUYÊN DỤNG',
    shortTitle: 'Đưa xe lên xe tải',
    narration:
      'Sau khi hoàn thành toàn bộ quy trình sản xuất và kiểm tra, những chiếc xe điện sẽ được vận chuyển đến showroom. Xe được đưa lên phương tiện chuyên dụng, kiểm tra và cố định trước khi xuất phát. Đây là bước cuối cùng trong hành trình từ nhà máy đến tay khách hàng.',
    minHoldMs: 2600
  },
  {
    stage: 10,
    title: 'CÔNG ĐOẠN 10 – VẬN CHUYỂN ĐẾN TRỤ SỞ SHOWROOM',
    shortTitle: 'Vận chuyển Showroom',
    narration:
      'Và đây là điểm đến cuối cùng của những chiếc ô tô điện NGUYỄN ANH TUẤN MOTORS. Sau khi được vận chuyển từ nhà máy, xe sẽ được tiếp nhận tại showroom, sẵn sàng để khách hàng tham quan, trải nghiệm và lựa chọn. Cảm ơn quý thầy cô và các bạn đã theo dõi quy trình sản xuất ô tô điện của chúng tôi.',
    minHoldMs: 1200
  }
];

interface FactoryTourPanelProps {
  open: boolean;
  onClose: () => void;
  stage: number; // 0 = idle, 1..10
  paused: boolean;
  cameraMode: 'auto' | 'overview' | 'manual';
  finishedOutro: boolean;
  factoryData: FactoryOverviewData | null;
  audioState: VipAudioState;
  onSetStage: (stage: number) => void;
  onSetPaused: (paused: boolean) => void;
  onSetCameraMode: (mode: 'auto' | 'overview' | 'manual') => void;
  onSetFinishedOutro: (done: boolean) => void;
  onRefreshFactoryData: () => Promise<FactoryOverviewData | null>;
  onRefreshCompanyData: () => void;
}

export const FactoryTourPanel: React.FC<FactoryTourPanelProps> = ({
  open,
  onClose,
  stage,
  paused,
  cameraMode,
  finishedOutro,
  factoryData,
  audioState,
  onSetStage,
  onSetPaused,
  onSetCameraMode,
  onSetFinishedOutro,
  onRefreshFactoryData,
  onRefreshCompanyData
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  // Part 8: Safe Demo Presentation Mode (default) vs Live Real SQLite Dispatch Mode!
  const [syncRealInventory, setSyncRealInventory] = useState(false);
  const [liveShipmentId, setLiveShipmentId] = useState<string | null>(null);
  const [syncStatusNote, setSyncStatusNote] = useState<string>('');

  const autoTimerRef = useRef<number | null>(null);
  const stageTriggeredRef = useRef<string>('');
  const liveShipmentRef = useRef<string | null>(null);

  useEffect(() => {
    liveShipmentRef.current = liveShipmentId;
  }, [liveShipmentId]);

  const clearPendingTimer = () => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  };

  // Real SQLite synchronization helper for Stages 9 & 10 ONLY when user enables Real Dispatch mode!
  const handleRealDispatchHook = async (targetStage: number) => {
    if (!syncRealInventory) return;
    try {
      if (targetStage === 9 && !liveShipmentRef.current) {
        const latest = (await onRefreshFactoryData()) || factoryData;
        const readyUnits = (latest?.units || []).filter((u) => u.status === 'warehouse').slice(0, 4);
        const freeTruck = (latest?.trucks || []).find((t) => t.status === 'available');
        if (readyUnits.length > 0 && freeTruck) {
          const r = await fetch('/api/factory/shipments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              unitIds: readyUnits.map((u) => u.id),
              truckId: freeTruck.id,
              note: 'Vận chuyển đồng bộ trực tiếp từ chương trình Giới thiệu Quy trình 3D'
            })
          });
          if (r.ok) {
            const j = await r.json();
            setLiveShipmentId(j.id);
            setSyncStatusNote(`Đã tạo lệnh vận chuyển thật ${j.shipmentCode} (${readyUnits.length} xe đạt QC).`);
            await onRefreshFactoryData();
          }
        } else {
          setSyncStatusNote('Kho thành phẩm hiện không đủ xe đạt QC / xe tải trống — đang chạy trình diễn an toàn.');
        }
      } else if (targetStage === 10 && liveShipmentRef.current) {
        const r = await fetch(`/api/factory/shipments/${liveShipmentRef.current}/depart`, { method: 'POST' });
        if (r.ok) {
          setSyncStatusNote('Xe tải thực tế đã xuất phát rời nhà máy sang Trụ sở Showroom!');
          await onRefreshFactoryData();
        }
      }
    } catch {
      // Never interrupt presentation if network hiccups
    }
  };

  // Complete real SQLite reception ONLY AFTER Stage 10 3D truck unloading finishes!
  useEffect(() => {
    if (finishedOutro && syncRealInventory && liveShipmentRef.current) {
      const sid = liveShipmentRef.current;
      (async () => {
        try {
          await fetch(`/api/factory/shipments/${sid}/unload`, { method: 'POST' });
          const r = await fetch(`/api/factory/shipments/${sid}/receive`, { method: 'POST' });
          if (r.ok) {
            setSyncStatusNote('Đã hoàn tất nhập xe điện vào kho Showroom Tầng 1 trên SQLite!');
            setLiveShipmentId(null);
            await onRefreshFactoryData();
            onRefreshCompanyData();
          }
        } catch {
          // ignore
        }
      })();
    }
  }, [finishedOutro, syncRealInventory]);

  // === ORCHESTRATE VIETNAMESE NARRATION & AUTO-ADVANCE FOR STAGES 1..10 ===
  useEffect(() => {
    clearPendingTimer();
    if (!open || stage < 1 || stage > 10 || paused) return;

    const key = `${stage}:${replayNonce}`;
    if (stageTriggeredRef.current === key) return;
    stageTriggeredRef.current = key;

    const def = FACTORY_TOUR_STAGES[stage - 1];
    if (!def) return;

    handleRealDispatchHook(stage);

    vipAudioEngine.enqueueDialogue(
      [
        {
          id: `factory-tour-s${stage}-r${replayNonce}`,
          speaker: 'narrator',
          speakerName: 'Thuyết minh Quy trình Nhà máy EV',
          speakerRole: def.title,
          text: def.narration
        }
      ],
      {
        forceReplay: true,
        onDone: () => {
          // Stage 10 finishes cleanly when the 3D truck finishes arriving & unloading at Showroom (EvCarrierTruck3D calls onTourStageComplete(10))!
          if (stage < 10) {
            autoTimerRef.current = window.setTimeout(() => {
              onSetStage(stage + 1);
            }, def.minHoldMs);
          }
        }
      }
    );

    return () => clearPendingTimer();
  }, [open, stage, paused, replayNonce]);

  const handleStart = () => {
    vipAudioEngine.unlock();
    vipAudioEngine.stopAll(false);
    clearPendingTimer();
    stageTriggeredRef.current = '';
    setSyncStatusNote('');
    setLiveShipmentId(null);
    onSetFinishedOutro(false);
    onSetPaused(false);
    onSetCameraMode('auto');
    onSetStage(1);
    setReplayNonce((n) => n + 1);
  };

  const handlePause = () => {
    clearPendingTimer();
    vipAudioEngine.pause();
    onSetPaused(true);
  };

  const handleResume = () => {
    vipAudioEngine.resume();
    onSetPaused(false);
  };

  const handleSkipStage = () => {
    clearPendingTimer();
    vipAudioEngine.stopAll(false);
    onSetPaused(false);
    if (stage <= 0) {
      handleStart();
    } else if (stage < 10) {
      onSetStage(stage + 1);
    } else {
      onSetFinishedOutro(true);
    }
  };

  const handleReplayStage = () => {
    if (stage <= 0) {
      handleStart();
      return;
    }
    clearPendingTimer();
    vipAudioEngine.stopAll(false);
    onSetFinishedOutro(false);
    onSetPaused(false);
    onSetCameraMode('auto');
    setReplayNonce((n) => n + 1);
  };

  const handleEndTour = () => {
    clearPendingTimer();
    vipAudioEngine.stopAll(false);
    stageTriggeredRef.current = '';
    onSetPaused(false);
    onSetFinishedOutro(false);
    onSetStage(0);
    onClose();
  };

  const currentDef = stage >= 1 && stage <= 10 ? FACTORY_TOUR_STAGES[stage - 1] : null;
  const warehouseReadyCount = factoryData?.stats?.warehouse ?? 0;
  const producingCount = (factoryData?.stats?.producing ?? 0) + (factoryData?.stats?.pending ?? 0);

  return (
    <>
      {/* ================================================================= */}
      {/* 1. SYNCHRONIZED BOTTOM-CENTER VIETNAMESE NARRATION SUBTITLES      */}
      {/* ================================================================= */}
      {open && stage > 0 && audioState.subtitlesEnabled && (audioState.currentLine || currentDef) && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 w-[min(840px,92vw)] -translate-x-1/2">
          <div className="rounded-2xl border border-cyan-400/75 bg-[#061121]/93 px-6 py-3.5 text-center shadow-[0_14px_45px_rgba(0,0,0,0.82)] backdrop-blur-md">
            <div className="mb-1 flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-cyan-200">
                {audioState.isSpeaking ? '🔊' : '🏭'} {currentDef?.title || audioState.currentLine?.speakerRole}
              </span>
              {paused && (
                <span className="rounded-full bg-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  ĐANG TẠM DỪNG
                </span>
              )}
            </div>
            <p className="text-sm font-semibold leading-relaxed text-white sm:text-[15px]">
              “{audioState.currentLine?.text || currentDef?.narration}”
            </p>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. CLOSING BRAND SHOWROOM OUTRO CARD (LOGO AT + DRIVE THE FUTURE) */}
      {/* ================================================================= */}
      {open && finishedOutro && (
        <div className="fixed inset-x-0 top-20 z-40 flex flex-col items-center px-4 text-center">
          <div className="max-w-lg rounded-3xl border-2 border-[#00D4FF]/80 bg-[#061121]/94 px-8 py-6 shadow-[0_20px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl">
            <div className="flex justify-center">
              <BrandLogo />
            </div>
            <div className="mt-3 text-xl font-black tracking-wide text-[#FDE68A]">
              NGUYỄN ANH TUẤN MOTORS
            </div>
            <div className="mt-0.5 text-xs font-extrabold uppercase tracking-[0.28em] text-[#38E8FF]">
              DRIVE THE FUTURE
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              Hoàn tất 10 công đoạn sản xuất ô tô điện thuần túy (BEV) từ Xưởng Dập Thân Xe, Hàn Robot, Sơn 6 lớp, Lắp ráp Động cơ Điện & Pin 800V, Kiểm định QC đến Vận chuyển bằng xe tải chuyên dụng về Showroom Trụ sở chính.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5">
              <button
                onClick={handleStart}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-black text-[#061121] shadow hover:brightness-110"
              >
                <RefreshCw className="h-3.5 w-3.5" /> PHÁT LẠI TỪ CÔNG ĐOẠN 1
              </button>
              <button
                onClick={handleEndTour}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                <Square className="h-3.5 w-3.5" /> KẾT THÚC GIỚI THIỆU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. FLOATING FACTORY PRODUCTION TOUR CONTROL DASHBOARD             */}
      {/* ================================================================= */}
      {open && (
        <div className="absolute left-3 top-3 z-30 flex max-h-[calc(100%-24px)] w-[370px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-cyan-400/65 bg-[#061121]/94 text-slate-100 shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-cyan-500/25 bg-gradient-to-r from-[#0A2240] to-[#081629] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/60 bg-cyan-500/20 text-cyan-300">
                <Factory className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-black tracking-wide text-cyan-200">
                  GIỚI THIỆU QUY TRÌNH SẢN XUẤT Ô TÔ ĐIỆN
                </div>
                <div className="text-[10px] font-semibold text-[#FDE68A]">
                  {currentDef ? currentDef.title : 'Sẵn sàng tham quan 10 công đoạn 3D'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCollapsed((v) => !v)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </button>
              <button
                onClick={handleEndTour}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                title="Kết thúc & đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!collapsed && (
            <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
              {/* All 8 Required Primary Control Buttons */}
              <div className="grid grid-cols-2 gap-1.5">
                {stage === 0 ? (
                  <button
                    onClick={handleStart}
                    className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-3 py-2.5 text-xs font-black text-[#061121] shadow-[0_0_20px_rgba(0,212,255,0.4)] hover:brightness-110"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    BẮT ĐẦU GIỚI THIỆU
                  </button>
                ) : (
                  <>
                    {!paused ? (
                      <button
                        onClick={handlePause}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 py-2 text-[11px] font-extrabold text-amber-200 hover:bg-amber-500/30"
                      >
                        <Pause className="h-3.5 w-3.5" /> TẠM DỪNG
                      </button>
                    ) : (
                      <button
                        onClick={handleResume}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-500/25 py-2 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/35"
                      >
                        <Play className="h-3.5 w-3.5" /> TIẾP TỤC
                      </button>
                    )}
                    <button
                      onClick={handleEndTour}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-500/20 py-2 text-[11px] font-extrabold text-rose-200 hover:bg-rose-500/30"
                    >
                      <Square className="h-3.5 w-3.5" /> KẾT THÚC GIỚI THIỆU
                    </button>
                    <button
                      onClick={handleSkipStage}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-1.5 text-[11px] font-extrabold text-cyan-200 hover:bg-cyan-500/25"
                    >
                      <FastForward className="h-3.5 w-3.5" /> BỎ QUA CÔNG ĐOẠN
                    </button>
                    <button
                      onClick={handleReplayStage}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 py-1.5 text-[11px] font-extrabold text-slate-200 hover:border-cyan-400"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> PHÁT LẠI CÔNG ĐOẠN
                    </button>
                  </>
                )}
              </div>

              {/* Camera Mode Buttons (CAMERA TỰ ĐỘNG / CAMERA TOÀN CẢNH) */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => onSetCameraMode('auto')}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[10px] font-black transition ${
                    cameraMode === 'auto'
                      ? 'border-[#00D4FF] bg-[#00D4FF] text-[#061121]'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" /> CAMERA TỰ ĐỘNG
                </button>
                <button
                  onClick={() => onSetCameraMode('overview')}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[10px] font-black transition ${
                    cameraMode === 'overview'
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#061121]'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:border-[#D4AF37]'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" /> CAMERA TOÀN CẢNH
                </button>
              </div>

              {/* Part 8: Real Factory & Warehouse SQLite Connection */}
              <div className="space-y-1.5 rounded-xl border border-emerald-500/30 bg-[#0A1D2B] p-2.5 text-[10px]">
                <div className="flex items-center justify-between font-extrabold text-emerald-300">
                  <span className="flex items-center gap-1">
                    <Database className="h-3.5 w-3.5" /> KẾT NỐI KHO & SẢN XUẤT SQLITE
                  </span>
                  <span className="text-[#FDE68A]">
                    SX: {producingCount} · Kho QC: {warehouseReadyCount}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    onClick={() => setSyncRealInventory(false)}
                    className={`rounded-lg border px-2 py-1 font-bold ${
                      !syncRealInventory
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    Chế độ Trình diễn
                  </button>
                  <button
                    onClick={() => setSyncRealInventory(true)}
                    className={`rounded-lg border px-2 py-1 font-bold ${
                      syncRealInventory
                        ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    Vận chuyển Thực tế
                  </button>
                </div>
                <div className="text-[10px] text-slate-300">
                  {syncStatusNote ||
                    (syncRealInventory
                      ? 'Công đoạn 9–10 sẽ tạo lệnh xe tải thật từ kho QC và chỉ cộng kho Showroom sau khi dỡ xe xong.'
                      : 'An toàn thuyết trình: trình chiếu đủ 10 công đoạn mà không làm thay đổi tồn kho/đơn hàng thật.')}
                </div>
              </div>

              {/* Audio & Subtitle Strip */}
              <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#081628] px-2.5 py-2">
                <button
                  onClick={() => vipAudioEngine.setMuted(!audioState.muted)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                    audioState.muted
                      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                      : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  }`}
                >
                  {audioState.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {audioState.muted ? 'Tắt tiếng' : 'Tiếng Việt'}
                </button>
                <button
                  onClick={() => vipAudioEngine.setSubtitlesEnabled(!audioState.subtitlesEnabled)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                    audioState.subtitlesEnabled
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/15 bg-white/5 text-slate-400'
                  }`}
                >
                  <Subtitles className="h-3.5 w-3.5" /> Phụ đề
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audioState.volume * 100)}
                  onChange={(e) => vipAudioEngine.setVolume(Number(e.target.value) / 100)}
                  className="ml-auto h-1.5 w-24 accent-[#00D4FF]"
                />
              </div>

              {/* 10-Stage Interactive Progress Timeline */}
              <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#081628] p-2.5">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                  <span className="flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-cyan-400" /> Tiến trình 10 Công đoạn
                  </span>
                  <span className="text-cyan-300">{stage}/10</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.round((stage / 10) * 100)}%` }}
                  />
                </div>
                <div className="mt-1 max-h-48 space-y-1 overflow-y-auto pr-1">
                  {FACTORY_TOUR_STAGES.map((st) => {
                    const active = st.stage === stage;
                    const done = stage > st.stage || finishedOutro;
                    return (
                      <button
                        key={st.stage}
                        onClick={() => {
                          vipAudioEngine.unlock();
                          clearPendingTimer();
                          vipAudioEngine.stopAll(false);
                          onSetFinishedOutro(false);
                          onSetPaused(false);
                          onSetCameraMode('auto');
                          onSetStage(st.stage);
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[10px] transition ${
                          active
                            ? 'border border-cyan-400/70 bg-cyan-500/20 font-extrabold text-cyan-200'
                            : done
                            ? 'text-emerald-300 hover:bg-white/5'
                            : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                        }`}
                      >
                        <span className="w-4 text-center font-black">
                          {done ? <CheckCircle2 className="inline h-3 w-3 text-emerald-400" /> : active ? '▶' : st.stage}
                        </span>
                        <span className="truncate">
                          {st.stage}. {st.shortTitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
