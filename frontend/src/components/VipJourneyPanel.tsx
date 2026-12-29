import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cake,
  Camera,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Crown,
  FileSignature,
  FileText,
  Music,
  PartyPopper,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Sparkles,
  Square,
  Subtitles,
  Video,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import {
  VipAvailableCar,
  VipBirthdayEffectLevel,
  VipBirthdayPhase,
  VipCameraMode,
  VipJourneyStage,
  VipJourneyStateResponse
} from '../types';
import { api } from '../api';
import { BrandLogo } from './BrandLogo';
import { VipComedyPhase } from './three/VipCustomerJourney3D';
import { vipAudioEngine, VipAudioState, VipDialogueLine } from '../utils/VipAudioEngine';

interface VipJourneyPanelProps {
  open: boolean;
  onClose: () => void;
  vipState: VipJourneyStateResponse | null;
  onVipStateChange: (next: VipJourneyStateResponse) => void;
  cameraMode: VipCameraMode;
  onCameraModeChange: (mode: VipCameraMode) => void;
  onResetInitialCamera: () => void;
  fireworksActive: boolean;
  onSetFireworksActive: (active: boolean) => void;
  birthdayPhase: VipBirthdayPhase;
  onSetBirthdayPhase: (phase: VipBirthdayPhase) => void;
  birthdayPhaseElapsed: number;
  onSetBirthdayPhaseElapsed: (sec: number) => void;
  birthdayEffectLevel: VipBirthdayEffectLevel;
  onSetBirthdayEffectLevel: (lvl: VipBirthdayEffectLevel) => void;
  tourFocusModel: string;
  audioState: VipAudioState;
  comedyMode: boolean;
  onSetComedyMode: (enabled: boolean) => void;
  comedyPhase: VipComedyPhase;
  comedyReplayActive: boolean;
  onReplayComedy: () => void;
  onSkipComedy: () => void;
  onRefreshCompanyData: () => void;
}

// === EXACT VERBATIM SPEECHES (MUST NOT ALTER ANY WORD OR NUMBER!) ===
export const CHAIRMAN_BIRTHDAY_PARAGRAPHS: string[] = [
  'Trước tiên, thay mặt toàn thể ban lãnh đạo và nhân viên NGUYỄN ANH TUẤN MOTORS, em xin gửi đến thầy Lê Trung Hiếu lời chúc mừng sinh nhật thật nhiều sức khỏe và niềm vui!',
  'Chúc thầy tuổi mới 83, 86 có vất vả chừ tất cả, tiền vào như nước, số dư nhiều hơn số nợ và số tài khoản dài như số điện thoại thầy nhó!',
  'Hôm nay là ngày đặc biệt của thầy, bên em cũng không có gì quá to tát, chỉ có một món quà nho nhỏ dành tặng thầy. Đó chính là chiếc xe phiên bản mới nhất của NGUYỄN ANH TUẤN MOTORS!',
  'Hy vọng món quà này sẽ giúp thầy có thêm thật nhiều niềm vui, những chuyến đi thật tuyệt vời và luôn an toàn trên mọi hành trình.',
  'Một lần nữa, chúc mừng sinh nhật thầy Lê Trung Hiếu! Chúc thầy luôn mạnh khỏe, thành công và gặp thật nhiều may mắn trong cuộc sống. Happy Birthday, thầy!'
];

export const MU_FAN_TRIBUTE_PARTS: string[] = [
  'À, em xin chúc thầy một điều đặc biệt nữa ạ! Chúc thầy mãi giữ vững tình yêu với Manchester United, luôn cháy hết mình cùng Quỷ đỏ.',
  'Mong đội bóng của thầy sớm tìm lại ánh hào quang, thắng thật nhiều trận và mang về thêm những chiếc cúp danh giá. Chúc thầy lúc nào cũng vui vẻ, dù MU thắng hay thua thì tình yêu dành cho đội bóng vẫn không đổi ạ!'
];

export const CHAIRMAN_BIRTHDAY_FULL_TEXT = CHAIRMAN_BIRTHDAY_PARAGRAPHS.join('\n\n');
export const MU_FAN_TRIBUTE_FULL_TEXT = MU_FAN_TRIBUTE_PARTS.join(' ');

const BIRTHDAY_PHASE_ORDER: VipBirthdayPhase[] = [
  'entrance',
  'cake_bring',
  'cake_blow',
  'chairman_speech',
  'special_gift',
  'mu_tribute',
  'party_finale'
];

const BIRTHDAY_PHASE_META: Record<
  Exclude<VipBirthdayPhase, 'inactive'>,
  { step: number; label: string; badge: string; ledCaption: string }
> = {
  entrance: {
    step: 1,
    label: 'Chào đón VIP bước vào sân khấu sinh nhật',
    badge: '🎉 KHAI MẠC TIỆC SINH NHẬT VIP',
    ledCaption: 'HAPPY BIRTHDAY THẦY LÊ TRUNG HIẾU'
  },
  cake_bring: {
    step: 2,
    label: 'Nhân viên mang bánh sinh nhật 3 tầng lên sân khấu',
    badge: '🎂 NGHI THỨC BÁNH SINH NHẬT 3 TẦNG',
    ledCaption: 'HAPPY BIRTHDAY THẦY HIẾU'
  },
  cake_blow: {
    step: 3,
    label: 'Thầy Lê Trung Hiếu thổi 9 ngọn nến & pháo hoa chúc mừng',
    badge: '🕯️ THỔI NẾN ƯỚC NGUYỆN SINH NHẬT',
    ledCaption: 'HAPPY BIRTHDAY THẦY LÊ TRUNG HIẾU'
  },
  chairman_speech: {
    step: 4,
    label: 'Chủ tịch Nguyễn Anh Tuấn phát biểu chúc mừng sinh nhật',
    badge: '👑 CHỦ TỊCH NGUYỄN ANH TUẤN PHÁT BIỂU',
    ledCaption: 'HAPPY BIRTHDAY THẦY LÊ TRUNG HIẾU'
  },
  special_gift: {
    step: 5,
    label: 'Món quà đặc biệt – Trao chìa khóa xe điện mới nhất',
    badge: '⚡ MÓN QUÀ ĐẶC BIỆT DÀNH TẶNG THẦY LÊ TRUNG HIẾU',
    ledCaption: 'MÓN QUÀ ĐẶC BIỆT DÀNH TẶNG THẦY LÊ TRUNG HIẾU'
  },
  mu_tribute: {
    step: 6,
    label: 'Lời chúc đặc biệt dành riêng cho Fan Manchester United',
    badge: '🔴 ONCE A RED, ALWAYS A RED!',
    ledCaption: 'ONCE A RED, ALWAYS A RED!'
  },
  party_finale: {
    step: 7,
    label: 'Pháo hoa rực rỡ, confetti & chụp ảnh lưu niệm toàn thể',
    badge: '📸 CHỤP ẢNH LƯU NIỆM & ĐẠI TIỆC PHÁO HOA',
    ledCaption: 'HAPPY BIRTHDAY THẦY HIẾU – NGUYỄN ANH TUẤN MOTORS'
  }
};

const MUSIC_MOOD_LABELS: Record<string, string> = {
  off: 'Đã tắt',
  party: 'Happy Birthday · Vui tươi rộn ràng',
  gentle: 'Happy Birthday · Nhẹ nhàng thổi nến',
  upbeat_celebration: 'Happy Birthday · Sôi động chúc mừng',
  stadium_anthem: 'Sân vận động Quỷ đỏ · Cổ vũ hào hứng'
};

const fmtVnd = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n || 0);

const fmtShortBillion = (n: number) => {
  const b = (n || 0) / 1_000_000_000;
  return `${b.toFixed(2).replace(/\.00$/, '')} tỷ đồng`;
};

const PAINT_CHOICES: Array<{ name: string; hex: string }> = [
  { name: 'Xanh Điện Quantum', hex: '#00C8FF' },
  { name: 'Đen Titanium Obsidian', hex: '#141923' },
  { name: 'Bạc Ánh Kim Sterling', hex: '#CBD5E1' },
  { name: 'Trắng Ngọc Trai Polar', hex: '#F8FAFC' },
  { name: 'Vàng Champagne Luxury', hex: '#D4AF37' },
  { name: 'Đỏ Thể Thao Crimson', hex: '#DC2626' }
];

const STAGE_STEPS: Array<{ key: VipJourneyStage; step: number; label: string }> = [
  { key: 'arriving', step: 1, label: 'Khách hàng đến công ty & vào showroom' },
  { key: 'greeting', step: 2, label: 'Nhân viên chào đón khách hàng VIP' },
  { key: 'consulting', step: 3, label: 'Tham quan showroom & tư vấn xe điện' },
  { key: 'selecting_car', step: 4, label: 'Khách hàng chọn mẫu xe ưng ý' },
  { key: 'walking_to_desk', step: 5, label: 'Di chuyển đến bàn giao dịch VIP' },
  { key: 'drinking_and_drafting', step: 6, label: 'Uống nước & lập hợp đồng mua bán' },
  { key: 'signing_contract', step: 7, label: 'Xem hợp đồng & xác nhận ký tên' },
  { key: 'payment', step: 8, label: 'Thanh toán & xuất hóa đơn hệ thống' },
  { key: 'preparing_delivery', step: 9, label: 'Chuẩn bị xe & sân khấu sinh nhật VIP' },
  { key: 'ceremony_fireworks', step: 10, label: 'Đại tiệc Sinh nhật VIP, Bánh kem, Quà & MU' },
  { key: 'receiving_car', step: 11, label: 'Nhận chìa khóa, mở cửa & lên ghế lái' },
  { key: 'driving_away', step: 12, label: 'Lê Trung Hiếu tự lái xe rời công ty' },
  { key: 'completed', step: 13, label: 'Hoàn tất giao dịch (ĐÃ BÀN GIAO)' }
];

export const VipJourneyPanel: React.FC<VipJourneyPanelProps> = ({
  open,
  onClose,
  vipState,
  onVipStateChange,
  cameraMode,
  onCameraModeChange,
  onResetInitialCamera,
  onSetFireworksActive,
  birthdayPhase,
  onSetBirthdayPhase,
  birthdayPhaseElapsed,
  onSetBirthdayPhaseElapsed,
  birthdayEffectLevel,
  onSetBirthdayEffectLevel,
  tourFocusModel,
  audioState,
  comedyMode,
  onSetComedyMode,
  comedyPhase,
  comedyReplayActive,
  onReplayComedy,
  onSkipComedy,
  onRefreshCompanyData
}) => {
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [collapsed, setCollapsed] = useState(false);

  // Interactive Business Modals
  const [carModalOpen, setCarModalOpen] = useState(false);
  const [selectedCarId, setSelectedCarId] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string }>(PAINT_CHOICES[0]);

  const [contractModalOpen, setContractModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Chuyển khoản ngân hàng VIP');
  const [historyOpen, setHistoryOpen] = useState(false);

  // Local pause state for standalone Birthday Event replay (when journey is already completed)
  const [localBirthdayPaused, setLocalBirthdayPaused] = useState(false);
  const [birthdayBannerVisible, setBirthdayBannerVisible] = useState(true);

  // Strict single-run & de-duplication refs (NEVER runs two birthday events or repeats lines!)
  const triggeredDialogueStageRef = useRef<string>('');
  const birthdayRunIdRef = useRef(0);
  const activePhaseRunKeyRef = useRef<string>('');
  const phaseElapsedRef = useRef(0);
  const candleBlowSfxFiredRef = useRef(false);
  const candleApplauseFiredRef = useRef(false);
  const birthdayAutoStartedContractRef = useRef<string>('');
  const replayModeRef = useRef<'full' | 'wishes_only'>('full');

  const journey = vipState?.journey || null;
  const salesEmployee = vipState?.salesEmployee || null;
  const contract = vipState?.contract || null;
  const availableCars = vipState?.availableCars || [];
  const contractHistory = vipState?.contractHistory || [];
  const stage: VipJourneyStage = journey?.stage || 'idle';
  const serverPaused = Boolean(journey?.paused);
  const effectivePaused = serverPaused || localBirthdayPaused;

  // Strict business gate: Birthday Event can ONLY activate after signed & paid/delivered transaction!
  const isConfirmedTransaction = Boolean(
    contract && (contract.status === 'paid' || contract.status === 'delivered')
  );
  const isBirthdayActive = birthdayPhase !== 'inactive';

  const currentStepIndex = useMemo(() => {
    const found = STAGE_STEPS.find((s) => s.key === stage);
    return found ? found.step : 0;
  }, [stage]);

  // Currently toured Showroom EV info card (matched against real SQLite data!)
  const focusedTourCar = useMemo<VipAvailableCar | null>(() => {
    if (!availableCars.length) return null;
    const key = (tourFocusModel || 'AT R1').toUpperCase();
    return (
      availableCars.find((c) => `${c.brand} ${c.model}`.toUpperCase().includes(key)) ||
      availableCars[0]
    );
  }, [availableCars, tourFocusModel]);

  // Pre-select first available in-stock car when opening car selector
  useEffect(() => {
    if (carModalOpen && availableCars.length > 0 && !selectedCarId) {
      const first = availableCars.find((c) => c.availableQty > 0) || availableCars[0];
      setSelectedCarId(first.id);
      const matchedColor =
        PAINT_CHOICES.find((p) => p.hex.toLowerCase() === (first.hexColor || '').toLowerCase()) ||
        { name: first.color || 'Xanh Điện Quantum', hex: first.hexColor || '#00C8FF' };
      setSelectedColor(matchedColor);
    }
  }, [carModalOpen, availableCars, selectedCarId]);

  const safeAdvance = useCallback(
    async (nextStage: VipJourneyStage) => {
      try {
        const updated = await api.advanceVipJourney(nextStage);
        onVipStateChange(updated);
      } catch {
        // ignore race if user already advanced or reset
      }
    },
    [onVipStateChange]
  );

  // Cleanly end the Birthday Event (stops music/fireworks/speech and advances to receiving_car if live!)
  const finishBirthdayEvent = useCallback(
    (advanceToCarIfLive = true) => {
      birthdayRunIdRef.current += 1;
      activePhaseRunKeyRef.current = '';
      phaseElapsedRef.current = 0;
      setLocalBirthdayPaused(false);
      onSetBirthdayPhaseElapsed(0);
      onSetBirthdayPhase('inactive');
      onSetFireworksActive(false);
      vipAudioEngine.stopAll(false, true);

      if (advanceToCarIfLive && stage === 'ceremony_fireworks') {
        safeAdvance('receiving_car');
      }
    },
    [onSetBirthdayPhase, onSetBirthdayPhaseElapsed, onSetFireworksActive, safeAdvance, stage]
  );

  // Transition cleanly to a specific Birthday Phase
  const enterBirthdayPhase = useCallback(
    (nextPhase: VipBirthdayPhase) => {
      phaseElapsedRef.current = 0;
      candleBlowSfxFiredRef.current = false;
      candleApplauseFiredRef.current = false;
      onSetBirthdayPhaseElapsed(0);
      setBirthdayBannerVisible(true);
      onSetBirthdayPhase(nextPhase);
    },
    [onSetBirthdayPhase, onSetBirthdayPhaseElapsed]
  );

  // Start a fresh, single-instance Birthday Celebration from phase 1 (or Wishes-only replay!)
  const launchBirthdayGala = useCallback(
    (startPhase: VipBirthdayPhase = 'entrance', mode: 'full' | 'wishes_only' = 'full') => {
      if (!isConfirmedTransaction) return;
      vipAudioEngine.unlock();
      vipAudioEngine.stopAll(false, true);
      birthdayRunIdRef.current += 1;
      activePhaseRunKeyRef.current = '';
      replayModeRef.current = mode;
      setLocalBirthdayPaused(false);
      if (serverPaused) {
        api.resumeVipJourney().then(onVipStateChange).catch(() => undefined);
      }
      onSetFireworksActive(true);
      onCameraModeChange('auto');
      // Pre-warm first two Chairman speech paragraphs so there's zero wait when Chairman steps up!
      vipAudioEngine.prefetchText(CHAIRMAN_BIRTHDAY_PARAGRAPHS[0]);
      vipAudioEngine.prefetchText(CHAIRMAN_BIRTHDAY_PARAGRAPHS[1]);
      enterBirthdayPhase(startPhase);
    },
    [enterBirthdayPhase, isConfirmedTransaction, onCameraModeChange, onSetFireworksActive]
  );

  // Cleanup birthday audio cleanly if component unmounts
  useEffect(() => {
    return () => {
      vipAudioEngine.stopBirthdayMusic();
    };
  }, []);

  // === 1. SYNCHRONIZED 100ms PAUSEABLE CLOCK FOR TIMED BIRTHDAY PHASES ===
  // Handles: entrance -> cake_bring -> cake_blow (candles 1..9!) -> special_gift -> party_finale -> finish!
  useEffect(() => {
    if (!isBirthdayActive || effectivePaused) return;
    const runId = birthdayRunIdRef.current;

    const timer = window.setInterval(() => {
      if (runId !== birthdayRunIdRef.current) return;
      phaseElapsedRef.current = Number((phaseElapsedRef.current + 0.1).toFixed(2));
      const sec = phaseElapsedRef.current;
      onSetBirthdayPhaseElapsed(sec);

      if (birthdayPhase === 'entrance' && sec >= 3.8) {
        enterBirthdayPhase('cake_bring');
      } else if (birthdayPhase === 'cake_bring' && sec >= 3.4) {
        enterBirthdayPhase('cake_blow');
      } else if (birthdayPhase === 'cake_blow') {
        if (sec >= 1.6 && !candleBlowSfxFiredRef.current) {
          candleBlowSfxFiredRef.current = true;
          vipAudioEngine.playCandleBlowSfx();
        }
        if (sec >= 3.45 && !candleApplauseFiredRef.current) {
          candleApplauseFiredRef.current = true;
          vipAudioEngine.playCelebrationApplauseAndSparkle();
          vipAudioEngine.setBirthdayMusicMood('upbeat_celebration');
          onSetFireworksActive(true);
        }
        if (sec >= 5.2) {
          enterBirthdayPhase('chairman_speech');
        }
      } else if (birthdayPhase === 'party_finale' && sec >= 7.6) {
        finishBirthdayEvent(true);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [
    birthdayPhase,
    effectivePaused,
    enterBirthdayPhase,
    finishBirthdayEvent,
    isBirthdayActive,
    onSetBirthdayPhaseElapsed,
    onSetFireworksActive
  ]);

  // === 2. PHASE-ENTRY AUDIO, MUSIC & VIETNAMESE SPEECH ORCHESTRATOR ===
  useEffect(() => {
    if (!isBirthdayActive || !isConfirmedTransaction || !contract) {
      activePhaseRunKeyRef.current = '';
      return;
    }
    const runId = birthdayRunIdRef.current;
    const phaseKey = `${runId}:${birthdayPhase}`;
    if (activePhaseRunKeyRef.current === phaseKey) return;
    activePhaseRunKeyRef.current = phaseKey;

    const vipName = journey?.customerName || 'Lê Trung Hiếu';
    const carLabel = journey?.carModel || contract.carModel || 'xe điện Nguyễn Anh Tuấn Motors';

    if (birthdayPhase === 'entrance') {
      // Auto-start cheerful "Happy Birthday to You" party music as VIP walks the Red Carpet!
      vipAudioEngine.setBirthdayMusicMood('party');
      vipAudioEngine.playCelebrationApplauseAndSparkle();
      onSetFireworksActive(true);
    } else if (birthdayPhase === 'cake_bring') {
      // Shift gently into soft warm Happy Birthday piano/music-box as staff brings the 3-tier cake!
      vipAudioEngine.setBirthdayMusicMood('gentle');
      onSetFireworksActive(false);
    } else if (birthdayPhase === 'cake_blow') {
      // Stay gentle while Thầy Hiếu blows candles (swells to upbeat_celebration at 3.45s when candles extinguish!)
      vipAudioEngine.setBirthdayMusicMood('gentle');
    } else if (birthdayPhase === 'chairman_speech') {
      // Chủ tịch NGUYỄN ANH TUẤN delivers the EXACT 5-paragraph birthday speech!
      // Music remains on 'party' and automatically ducks to 16% while Chairman speaks!
      vipAudioEngine.setBirthdayMusicMood('party');
      onSetFireworksActive(false);
      // Pre-fetch remaining paragraphs smoothly in background
      CHAIRMAN_BIRTHDAY_PARAGRAPHS.slice(1).forEach((p) => vipAudioEngine.prefetchText(p));

      const chairmanLines: VipDialogueLine[] = CHAIRMAN_BIRTHDAY_PARAGRAPHS.map((para, idx) => ({
        id: `bday-chairman-${runId}-p${idx + 1}`,
        speaker: 'chairman',
        speakerName: 'Chủ tịch Nguyễn Anh Tuấn',
        speakerRole: 'Chủ tịch Tập đoàn NGUYỄN ANH TUẤN MOTORS',
        text: para
      }));

      vipAudioEngine.enqueueDialogue(chairmanLines, {
        forceReplay: true,
        onDone: () => {
          if (runId !== birthdayRunIdRef.current) return;
          window.setTimeout(() => {
            if (runId !== birthdayRunIdRef.current) return;
            if (replayModeRef.current === 'wishes_only') {
              enterBirthdayPhase('mu_tribute');
            } else {
              enterBirthdayPhase('special_gift');
            }
          }, 520);
        }
      });
    } else if (birthdayPhase === 'special_gift') {
      // Spotlight on REAL purchased EV + LED "MÓN QUÀ ĐẶC BIỆT DÀNH TẶNG THẦY LÊ TRUNG HIẾU" + Key Handover!
      vipAudioEngine.setBirthdayMusicMood('upbeat_celebration');
      vipAudioEngine.playCeremonyFanfare();
      vipAudioEngine.playCelebrationApplauseAndSparkle();
      onSetFireworksActive(true);

      // Pre-fetch MU tribute speech right now so transition to MU phase is instant!
      MU_FAN_TRIBUTE_PARTS.forEach((p) => vipAudioEngine.prefetchText(p));

      const giftLines: VipDialogueLine[] = [
        {
          id: `bday-gift-vip-${runId}`,
          speaker: 'vip',
          speakerName: vipName,
          speakerRole: 'Khách hàng VIP',
          text: `Cảm ơn Chủ tịch Nguyễn Anh Tuấn và toàn thể anh chị em rất nhiều! Chiếc ${carLabel} và bữa tiệc sinh nhật này thật quá hoành tráng và xúc động!`
        }
      ];

      window.setTimeout(() => {
        if (runId !== birthdayRunIdRef.current) return;
        vipAudioEngine.enqueueDialogue(giftLines, {
          forceReplay: true,
          onDone: () => {
            if (runId !== birthdayRunIdRef.current) return;
            window.setTimeout(() => {
              if (runId !== birthdayRunIdRef.current) return;
              enterBirthdayPhase('mu_tribute');
            }, 950);
          }
        });
      }, 1500);
    } else if (birthdayPhase === 'mu_tribute') {
      // Special Manchester United Fan Tribute — LED "ONCE A RED, ALWAYS A RED!" + Crimson Stadium Lights + Spinning Soccer Balls!
      vipAudioEngine.setBirthdayMusicMood('stadium_anthem');
      vipAudioEngine.playStadiumCheerSfx();
      onSetFireworksActive(true);

      const muLines: VipDialogueLine[] = MU_FAN_TRIBUTE_PARTS.map((part, idx) => ({
        id: `bday-mu-${runId}-p${idx + 1}`,
        speaker: 'mu_staff',
        speakerName: 'Mai Danh Đức',
        speakerRole: 'Trưởng Phòng Marketing · Lời chúc Fan Quỷ Đỏ MU',
        text: part
      }));

      window.setTimeout(() => {
        if (runId !== birthdayRunIdRef.current) return;
        vipAudioEngine.enqueueDialogue(muLines, {
          forceReplay: true,
          onDone: () => {
            if (runId !== birthdayRunIdRef.current) return;
            window.setTimeout(() => {
              if (runId !== birthdayRunIdRef.current) return;
              if (replayModeRef.current === 'wishes_only') {
                finishBirthdayEvent(stage === 'ceremony_fireworks');
              } else {
                enterBirthdayPhase('party_finale');
              }
            }, 900);
          }
        });
      }, 750);
    } else if (birthdayPhase === 'party_finale') {
      // Grand Party Finale: "Happy Birthday to You" full volume, multi-wave sky fireworks, 3D confetti & Group Photo flashes!
      vipAudioEngine.setBirthdayMusicMood('upbeat_celebration');
      vipAudioEngine.playCelebrationApplauseAndSparkle();
      onSetFireworksActive(true);
    }
  }, [
    birthdayPhase,
    contract,
    enterBirthdayPhase,
    finishBirthdayEvent,
    isBirthdayActive,
    isConfirmedTransaction,
    journey?.carModel,
    journey?.customerName,
    onSetFireworksActive,
    stage
  ]);

  // === 3. SYNCHRONIZED COMEDY INCIDENT AUDIO & VIETNAMESE VOICE (PRESERVED!) ===
  const lastAudioComedyPhaseRef = useRef<string>('');
  useEffect(() => {
    if (comedyPhase === 'none') {
      lastAudioComedyPhaseRef.current = '';
      return;
    }
    if (serverPaused) return;
    const key = `${comedyPhase}:${comedyReplayActive ? 'rep' : 'live'}`;
    if (lastAudioComedyPhaseRef.current === key) return;
    lastAudioComedyPhaseRef.current = key;

    const vipName = journey?.customerName || 'Lê Trung Hiếu';
    if (comedyPhase === 'cruise') {
      vipAudioEngine.enqueueDialogue(
        [
          {
            id: `comedy-vip-dream-${Date.now()}`,
            speaker: 'vip',
            speakerName: vipName,
            speakerRole: 'Khách hàng VIP',
            text: 'Tuyệt vời! Cuối cùng tôi cũng có chiếc xe mơ ước rồi!'
          }
        ],
        { forceReplay: true }
      );
    } else if (comedyPhase === 'warning') {
      vipAudioEngine.stopAll(false);
      vipAudioEngine.playComedyWarningBeep();
    } else if (comedyPhase === 'explosion') {
      vipAudioEngine.playCartoonExplosionSfx();
    } else if (comedyPhase === 'reveal') {
      vipAudioEngine.playComedyPunchlineSfx();
      setTimeout(() => {
        vipAudioEngine.enqueueDialogue(
          [
            {
              id: `comedy-narrator-punchline-${Date.now()}`,
              speaker: 'narrator',
              speakerName: 'Người dẫn chuyện',
              speakerRole: 'Tình huống hài hước 3D',
              text: 'Có lẽ hôm nay là một ngày không thể nào quên!'
            }
          ],
          { forceReplay: true }
        );
      }, 900);
    }
  }, [comedyPhase, serverPaused, comedyReplayActive, journey?.customerName]);

  // === 4. MAIN VIP JOURNEY DIALOGUE ORCHESTRATOR (STAGES 1..12 — ALL PRESERVED!) ===
  useEffect(() => {
    if (!journey || stage === 'idle' || comedyReplayActive) {
      triggeredDialogueStageRef.current = '';
      return;
    }
    if (serverPaused) return;

    const stageKey = `${stage}:${journey.carId || ''}:${contract?.status || ''}`;
    if (triggeredDialogueStageRef.current === stageKey) return;
    triggeredDialogueStageRef.current = stageKey;

    const salesName = salesEmployee?.name || 'Lưu Xuân Đại';
    const vipName = journey.customerName || 'Lê Trung Hiếu';
    const carLabel = journey.carModel || 'xe điện Nguyễn Anh Tuấn Motors';
    const carColor = journey.carColor || 'tiêu chuẩn';
    const priceSpoken = fmtShortBillion(journey.carPriceVnd || contract?.priceVnd || 0);

    // Phase 1: Greeting
    if (stage === 'greeting') {
      const lines: VipDialogueLine[] = [
        {
          id: 'p1-sales-welcome',
          speaker: 'sales',
          speakerName: salesName,
          speakerRole: 'Chuyên viên Tư vấn Showroom',
          text: `Xin chào anh ${vipName}, chào mừng anh đến showroom Nguyễn Anh Tuấn Motors. Em có thể tư vấn dòng xe điện nào cho anh ạ?`
        },
        {
          id: 'p1-vip-reply',
          speaker: 'vip',
          speakerName: vipName,
          speakerRole: 'Khách hàng VIP',
          text: 'Chào em, anh đang tìm một mẫu xe điện cao cấp. Em giới thiệu giúp anh các mẫu đang có sẵn nhé.'
        }
      ];
      vipAudioEngine.enqueueDialogue(lines, {
        onDone: () => safeAdvance('consulting')
      });
    }

    // Phase 2: Showroom Tour & EV Consultation
    else if (stage === 'consulting') {
      const topCars = availableCars.filter((c) => c.availableQty > 0).slice(0, 2);
      const carIntro =
        topCars.length > 0
          ? topCars.map((c) => `${c.model} giá ${fmtShortBillion(c.priceVnd)}`).join(' và ')
          : 'AT R1, AT S1 và AT X1';

      const lines: VipDialogueLine[] = [
        {
          id: 'p2-sales-tour-1',
          speaker: 'sales',
          speakerName: salesName,
          speakerRole: 'Chuyên viên Tư vấn Showroom',
          text: `Hiện showroom đang sẵn xe giao ngay như ${carIntro}, chạy thuần điện 100 phần trăm, tầm hoạt động trên 600 ki-lô-mét và bảo hành pin 10 năm ạ.`
        },
        {
          id: 'p2-vip-ask',
          speaker: 'vip',
          speakerName: vipName,
          speakerRole: 'Khách hàng VIP',
          text: 'Thiết kế quá sang trọng và hiện đại! Để anh chọn ngay mẫu xe phù hợp nhất nhé.'
        }
      ];
      vipAudioEngine.enqueueDialogue(lines, {
        onDone: () => {
          safeAdvance('selecting_car');
          setCarModalOpen(true);
        }
      });
    }

    // Phase 3: Walking to Desk
    else if (stage === 'walking_to_desk') {
      const lines: VipDialogueLine[] = [
        {
          id: `p3-vip-choose-${journey.carId}`,
          speaker: 'vip',
          speakerName: vipName,
          speakerRole: 'Khách hàng VIP',
          text: `Anh chốt mẫu ${carLabel} màu ${carColor} này nhé.`
        },
        {
          id: `p3-sales-invite-${journey.carId}`,
          speaker: 'sales',
          speakerName: salesName,
          speakerRole: 'Chuyên viên Tư vấn Showroom',
          text: `Dạ tuyệt vời ạ! Mời anh sang bàn VIP dùng nước để em lập hợp đồng ngay.`
        }
      ];
      vipAudioEngine.enqueueDialogue(lines);
    }

    // Phase 4: Drinking Water & Drafting Contract
    else if (stage === 'drinking_and_drafting') {
      const lines: VipDialogueLine[] = [
        {
          id: 'p4-sales-water',
          speaker: 'sales',
          speakerName: salesName,
          speakerRole: 'Chuyên viên Tư vấn Showroom',
          text: `Em mời anh dùng nước. Hợp đồng mẫu ${carLabel} giá ${priceSpoken} đang được xuất trên hệ thống ạ.`
        },
        {
          id: 'p4-vip-drink',
          speaker: 'vip',
          speakerName: vipName,
          speakerRole: 'Khách hàng VIP',
          text: 'Cảm ơn em, dịch vụ rất chuyên nghiệp. Em gửi hợp đồng để anh ký luôn nhé.'
        }
      ];
      vipAudioEngine.enqueueDialogue(lines, {
        onDone: () => safeAdvance('signing_contract')
      });
    }

    // Phase 5: Reviewing & Signing Contract (NEVER auto-signs!)
    else if (stage === 'signing_contract') {
      const lines: VipDialogueLine[] = [
        {
          id: 'p5-sales-contract',
          speaker: 'sales',
          speakerName: salesName,
          speakerRole: 'Chuyên viên Tư vấn Showroom',
          text: `Hợp đồng mã ${contract?.contractCode || 'VIP'} đã sẵn sàng, mời anh kiểm tra và xác nhận ký ạ.`
        }
      ];
      vipAudioEngine.enqueueDialogue(lines);
    }

    // Phase 6: Payment Confirmation
    else if (stage === 'payment') {
      const lines: VipDialogueLine[] = [
        {
          id: 'p6-vip-signed',
          speaker: 'vip',
          speakerName: vipName,
          speakerRole: 'Khách hàng VIP',
          text: `Anh đã ký xong. Giờ anh thanh toán đủ ${priceSpoken} luôn nhé em.`
        }
      ];
      vipAudioEngine.enqueueDialogue(lines);
    }

    // Phase 6B: Preparing Delivery & Outdoor VIP Birthday Arena
    else if (stage === 'preparing_delivery') {
      const lines: VipDialogueLine[] = [
        {
          id: 'p6b-sales-paid',
          speaker: 'sales',
          speakerName: salesName,
          speakerRole: 'Chuyên viên Tư vấn Showroom',
          text: `Hệ thống đã xác nhận thanh toán thành công! Ban lãnh đạo đã chuẩn bị một đại tiệc sinh nhật và lễ bàn giao đặc biệt ngoài trời dành cho thầy Lê Trung Hiếu ạ.`
        }
      ];
      vipAudioEngine.enqueueDialogue(lines);
    }

    // Phase 7: GRAND VIP BIRTHDAY CELEBRATION & DELIVERY GALA (Strict Paid/Delivered Gate!)
    else if (stage === 'ceremony_fireworks') {
      if (!isConfirmedTransaction || !contract) return;
      // Guard against double-auto-starting the same transaction while still allowing manual restart!
      if (birthdayAutoStartedContractRef.current !== contract.id) {
        birthdayAutoStartedContractRef.current = contract.id;
        launchBirthdayGala('entrance', 'full');
      }
    }

    // Phase 8: Driving Away (normal safe goodbye when Comedy Mode is OFF!)
    else if (stage === 'driving_away' && !comedyMode) {
      vipAudioEngine.stopBirthdayMusic();
      const lines: VipDialogueLine[] = [
        {
          id: 'p8-sales-farewell',
          speaker: 'sales',
          speakerName: salesName,
          speakerRole: 'Chuyên viên Tư vấn Showroom',
          text: `Chúc mừng sinh nhật thầy ${vipName} và chúc thầy thượng lộ bình an cùng Nguyễn Anh Tuấn Motors ạ!`
        },
        {
          id: 'p8-vip-bye',
          speaker: 'vip',
          speakerName: vipName,
          speakerRole: 'Khách hàng VIP',
          text: 'Cảm ơn mọi người rất nhiều, hẹn gặp lại nhé!'
        }
      ];
      vipAudioEngine.enqueueDialogue(lines);
    }
  }, [
    stage,
    serverPaused,
    comedyMode,
    comedyReplayActive,
    journey?.carId,
    contract?.id,
    contract?.status,
    isConfirmedTransaction,
    launchBirthdayGala,
    safeAdvance
  ]);

  // === BUSINESS ACTION HANDLERS ===
  const runAction = async (fn: () => Promise<VipJourneyStateResponse>, after?: (res: VipJourneyStateResponse) => void) => {
    setBusy(true);
    setErrorMsg('');
    try {
      vipAudioEngine.unlock();
      const res = await fn();
      onVipStateChange(res);
      after?.(res);
      onRefreshCompanyData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi xử lý nghiệp vụ Khách hàng VIP');
    } finally {
      setBusy(false);
    }
  };

  const handleStartJourney = () => {
    birthdayRunIdRef.current += 1;
    birthdayAutoStartedContractRef.current = '';
    activePhaseRunKeyRef.current = '';
    setLocalBirthdayPaused(false);
    vipAudioEngine.stopAll(true, true);
    onSetBirthdayPhase('inactive');
    onSetBirthdayPhaseElapsed(0);
    onSetFireworksActive(false);
    onCameraModeChange('auto');
    runAction(() => api.startVipJourney());
  };

  const handlePause = () => {
    vipAudioEngine.pause();
    setLocalBirthdayPaused(true);
    runAction(() => api.pauseVipJourney());
  };

  const handleResume = () => {
    setLocalBirthdayPaused(false);
    vipAudioEngine.resume();
    runAction(() => api.resumeVipJourney());
  };

  const handleReset = () => {
    birthdayRunIdRef.current += 1;
    birthdayAutoStartedContractRef.current = '';
    activePhaseRunKeyRef.current = '';
    setLocalBirthdayPaused(false);
    vipAudioEngine.stopAll(true, true);
    onSetBirthdayPhase('inactive');
    onSetBirthdayPhaseElapsed(0);
    onSetFireworksActive(false);
    triggeredDialogueStageRef.current = '';
    setCarModalOpen(false);
    setContractModalOpen(false);
    setPaymentModalOpen(false);
    runAction(() => api.resetVipJourney(), () => {
      onResetInitialCamera();
    });
  };

  const handleConfirmSelectCar = () => {
    if (!selectedCarId) return;
    runAction(
      () =>
        api.selectVipCar({
          carId: selectedCarId,
          customColorName: selectedColor.name,
          customHexColor: selectedColor.hex
        }),
      () => {
        setCarModalOpen(false);
        onCameraModeChange('auto');
      }
    );
  };

  const handleConfirmSignContract = () => {
    runAction(
      () => api.signVipContract(),
      () => {
        setContractModalOpen(false);
        setPaymentModalOpen(true);
      }
    );
  };

  const handleConfirmPayment = () => {
    runAction(
      () => api.payVipContract(paymentMethod),
      () => {
        setPaymentModalOpen(false);
        onCameraModeChange('auto');
      }
    );
  };

  // === DEDICATED VIP BIRTHDAY EVENT CONTROLS (BẮT ĐẦU, TẠM DỪNG, TIẾP TỤC, PHÁT LẠI LỜI CHÚC, BỎ QUA, KẾT THÚC SỰ KIỆN) ===
  const handleStartBirthdayEvent = () => {
    if (!isConfirmedTransaction) {
      setErrorMsg('Chỉ có thể bắt đầu tiệc sinh nhật VIP sau khi đã ký hợp đồng và xác nhận thanh toán thành công.');
      return;
    }
    vipAudioEngine.unlock();
    if (stage === 'preparing_delivery') {
      onSetFireworksActive(true);
      onCameraModeChange('auto');
      runAction(() => api.startVipCeremony());
    } else {
      // Safe live restart/replay of the full 7-phase Birthday Gala without altering contract/stock/revenue!
      launchBirthdayGala('entrance', 'full');
    }
  };

  const handleReplayBirthdayWishes = () => {
    if (!isConfirmedTransaction) return;
    // Replays Chairman's full 5-paragraph birthday speech followed cleanly by Mai Danh Đức's MU tribute!
    launchBirthdayGala('chairman_speech', 'wishes_only');
  };

  const handleSkipBirthdayPhase = () => {
    if (!isBirthdayActive) return;
    vipAudioEngine.stopAll(false, false);
    const idx = BIRTHDAY_PHASE_ORDER.indexOf(birthdayPhase);
    if (idx < 0 || idx >= BIRTHDAY_PHASE_ORDER.length - 1) {
      finishBirthdayEvent(true);
    } else {
      birthdayRunIdRef.current += 1;
      activePhaseRunKeyRef.current = '';
      enterBirthdayPhase(BIRTHDAY_PHASE_ORDER[idx + 1]);
    }
  };

  const handleEndBirthdayEvent = () => {
    finishBirthdayEvent(true);
  };

  const activePhaseMeta =
    birthdayPhase !== 'inactive' ? BIRTHDAY_PHASE_META[birthdayPhase] : null;
  const isMuBanner = birthdayPhase === 'mu_tribute';

  return (
    <>
      {/* ================================================================= */}
      {/* 0A. GIANT COMEDIC BANNER OVERLAY (DURING COMEDY REVEAL BEAT!)     */}
      {/* ================================================================= */}
      {comedyPhase === 'reveal' && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-40 flex flex-col items-center px-4 text-center">
          <div className="animate-bounce rounded-3xl border-2 border-[#FDE047] bg-gradient-to-r from-[#07111F]/92 via-[#1E1B4B]/92 to-[#07111F]/92 px-8 py-5 shadow-[0_0_60px_rgba(250,204,21,0.55)] backdrop-blur-md">
            <div className="text-xs font-extrabold uppercase tracking-[0.28em] text-cyan-300">
              ★ TÌNH HUỐNG HÀI HƯỚC – SỰ CỐ BẤT NGỜ (3D) ★
            </div>
            <h2 className="mt-1.5 text-2xl font-black tracking-wide text-[#FDE047] drop-shadow-[0_2px_16px_rgba(250,204,21,0.65)] sm:text-4xl">
              CHUYỆN GÌ VỪA XẢY RA VẬY?
            </h2>
            <p className="mt-2 text-sm font-extrabold text-white sm:text-xl">
              CHÚC MỪNG ANH ĐÃ CÓ MỘT TRẢI NGHIỆM KHÓ QUÊN!
            </p>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 0B. GRAND ZOOM-OUT CLOSING BRAND LOGO OUTRO CARD                  */}
      {/* ================================================================= */}
      {comedyPhase === 'outro' && (
        <div className="fixed inset-x-0 top-20 z-40 flex flex-col items-center px-4 text-center">
          <div className="max-w-lg rounded-3xl border-2 border-[#D4AF37]/85 bg-[#07111F]/94 px-8 py-6 shadow-[0_20px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl">
            <div className="flex justify-center">
              <BrandLogo />
            </div>
            <div className="mt-3 text-lg font-black tracking-wide text-[#FDE68A]">
              NGUYỄN ANH TUẤN MOTORS
            </div>
            <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-cyan-300">
              DRIVE THE FUTURE · TẬP ĐOÀN Ô TÔ ĐIỆN 3D
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Tình huống hài hước dàn dựng phục vụ thuyết trình lớp học · Toàn bộ dữ liệu hợp đồng, thanh toán & lịch sử bán xe vẫn nguyên vẹn trong hệ thống.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5">
              <button
                onClick={onReplayComedy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-4 py-2 text-xs font-black text-[#07111F] shadow hover:brightness-110"
              >
                <RefreshCw className="h-3.5 w-3.5" /> PHÁT LẠI TÌNH HUỐNG
              </button>
              <button
                onClick={onSkipComedy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" /> Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 0C. LUXURY VIP BIRTHDAY CELEBRATION TOP STAGE BANNER              */}
      {/*     Dynamically adapts to Gold/Cyan Gala & Crimson/Gold MU Tribute */}
      {/* ================================================================= */}
      {isBirthdayActive && isConfirmedTransaction && birthdayBannerVisible && activePhaseMeta && (
        <div
          data-vip-birthday-banner={birthdayPhase}
          className="pointer-events-none fixed inset-x-0 top-14 z-40 flex flex-col items-center px-4 text-center"
        >
          <div
            className={`vip-wish-card pointer-events-auto relative w-full max-w-2xl overflow-hidden rounded-3xl border-2 px-6 py-4 backdrop-blur-xl ${
              isMuBanner
                ? 'border-red-500 bg-gradient-to-br from-[#2B060D]/95 via-[#580B18]/95 to-[#160409]/95 shadow-[0_0_70px_rgba(220,38,38,0.58),0_0_32px_rgba(250,204,21,0.35)]'
                : 'border-[#D4AF37] bg-gradient-to-br from-[#07111F]/94 via-[#0E2240]/94 to-[#07111F]/94 shadow-[0_0_65px_rgba(212,175,55,0.45),0_0_32px_rgba(0,212,255,0.32)]'
            }`}
          >
            <div className="vip-wish-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#FDE68A]/20 to-transparent" />
            <span className="vip-wish-sparkle pointer-events-none absolute left-4 top-2.5 text-base text-[#FDE68A]">✦</span>
            <span
              className="vip-wish-sparkle pointer-events-none absolute right-11 top-2.5 text-sm text-[#38E8FF]"
              style={{ animationDelay: '0.6s' }}
            >
              ★
            </span>

            <button
              type="button"
              onClick={() => setBirthdayBannerVisible(false)}
              className="absolute right-3 top-2.5 rounded-lg border border-white/15 bg-white/5 p-1 text-slate-300 transition hover:border-[#D4AF37] hover:text-white"
              title="Thu gọn bảng tiêu đề (sự kiện vẫn tiếp tục)"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] ${
                isMuBanner
                  ? 'border-amber-300/70 bg-red-600/35 text-[#FEF08A]'
                  : 'border-[#38E8FF]/60 bg-[#00D4FF]/15 text-[#7DD3FC]'
              }`}
            >
              <span>{activePhaseMeta.badge}</span>
              <span className="opacity-80">· {activePhaseMeta.step}/7</span>
            </div>

            <h2
              className={`mt-1.5 text-lg font-black tracking-wide sm:text-2xl ${
                isMuBanner
                  ? 'text-[#FEF08A] drop-shadow-[0_2px_16px_rgba(250,204,21,0.65)]'
                  : 'text-transparent bg-clip-text bg-gradient-to-r from-[#FEF08A] via-[#FFFFFF] to-[#7DD3FC]'
              }`}
            >
              {activePhaseMeta.ledCaption}
            </h2>

            <p className="mt-1 text-xs font-semibold text-slate-200">
              {birthdayPhase === 'special_gift' && contract
                ? `Món quà xe điện: ${contract.carModel} ${contract.carVariant} (${contract.carColor}) · Chủ tịch Nguyễn Anh Tuấn trao chìa khóa`
                : birthdayPhase === 'cake_blow'
                ? `Thầy Lê Trung Hiếu đang thổi 9 ngọn nến ước nguyện (${Math.min(
                    9,
                    birthdayPhaseElapsed < 1.65 ? 0 : Math.floor(((birthdayPhaseElapsed - 1.65) / 1.7) * 9) + 1
                  )}/9 nến đã tắt)`
                : activePhaseMeta.label}
            </p>

            {/* Quick Live Banner Status Pills */}
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                  audioState.musicPlaying
                    ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-500/50 bg-slate-800/70 text-slate-300'
                }`}
              >
                <Music className="h-3 w-3" />
                {audioState.musicPlaying
                  ? `${MUSIC_MOOD_LABELS[audioState.musicMood] || 'Nhạc sinh nhật'}${
                      audioState.musicDucked ? ' (Đã giảm nhỏ khi phát biểu)' : ''
                    }`
                  : 'Nhạc nền đang tắt / tạm dừng'}
              </span>
              {effectivePaused && (
                <span className="rounded-full border border-amber-400 bg-amber-500/25 px-2.5 py-0.5 text-amber-200">
                  ⏸ ĐANG TẠM DỪNG
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 1. SYNCHRONIZED BOTTOM-CENTER CINEMATIC VIETNAMESE SUBTITLE BAR   */}
      {/* ================================================================= */}
      {audioState.subtitlesEnabled &&
        audioState.currentLine &&
        !audioState.currentLine.id.startsWith('factory-tour-') && (
        <div
          data-vip-subtitle-bar="active"
          className="pointer-events-none fixed bottom-6 left-1/2 z-40 w-[min(820px,92vw)] -translate-x-1/2"
        >
          <div
            className={`rounded-2xl border px-5 py-3.5 text-center shadow-[0_12px_40px_rgba(0,0,0,0.78)] backdrop-blur-md ${
              audioState.currentLine.speaker === 'mu_staff'
                ? 'border-red-500 bg-gradient-to-r from-[#26060D]/95 via-[#580B18]/95 to-[#26060D]/95 shadow-[0_0_32px_rgba(220,38,38,0.48)]'
                : audioState.currentLine.speaker === 'chairman'
                ? 'border-[#D4AF37] bg-gradient-to-r from-[#07111F]/95 via-[#132544]/95 to-[#07111F]/95 shadow-[0_0_32px_rgba(212,175,55,0.42)]'
                : audioState.currentLine.speaker === 'celebration'
                ? 'border-[#38E8FF] bg-gradient-to-r from-[#07111F]/95 via-[#0E2444]/95 to-[#07111F]/95 shadow-[0_0_32px_rgba(212,175,55,0.4)]'
                : 'border-[#D4AF37]/70 bg-[#07111F]/92'
            }`}
          >
            <div className="mb-1 flex items-center justify-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  audioState.currentLine.speaker === 'mu_staff'
                    ? 'bg-gradient-to-r from-red-600 to-amber-400 text-white'
                    : audioState.currentLine.speaker === 'chairman'
                    ? 'bg-[#D4AF37] text-[#07111F]'
                    : audioState.currentLine.speaker === 'celebration'
                    ? 'bg-gradient-to-r from-[#D4AF37] to-[#38E8FF] text-[#07111F]'
                    : audioState.currentLine.speaker === 'vip'
                    ? 'bg-amber-400/20 text-[#FDE68A] border border-[#D4AF37]/60'
                    : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/60'
                }`}
              >
                {audioState.currentLine.speaker === 'mu_staff'
                  ? '🔴'
                  : audioState.currentLine.speaker === 'chairman'
                  ? '👑'
                  : audioState.isSpeaking
                  ? '🔊'
                  : '💬'}{' '}
                {audioState.currentLine.speakerName}
              </span>
              <span className="text-[10px] font-semibold text-slate-300">
                {audioState.currentLine.speakerRole}
              </span>
            </div>
            <p
              className={`text-sm font-semibold leading-relaxed sm:text-[15px] ${
                audioState.currentLine.speaker === 'mu_staff' || audioState.currentLine.speaker === 'chairman'
                  ? 'font-bold text-[#FEF08A]'
                  : 'text-white'
              }`}
            >
              “{audioState.currentLine.text}”
            </p>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. LIVE SHOWROOM TOUR CAR SPEC FLOATING CARD (Consulting stage)   */}
      {/* ================================================================= */}
      {open && (stage === 'consulting' || stage === 'selecting_car') && focusedTourCar && (
        <div className="absolute left-4 top-16 z-30 w-72 rounded-2xl border border-cyan-400/60 bg-[#07111F]/92 p-3.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
            <span className="flex items-center gap-1">
              <CarFront className="h-3.5 w-3.5" /> Đang giới thiệu Showroom
            </span>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
              Còn {focusedTourCar.availableQty} xe
            </span>
          </div>
          <div className="mt-1.5 text-base font-black text-[#FDE68A]">
            {focusedTourCar.brand} {focusedTourCar.model}
          </div>
          <div className="text-[11px] text-cyan-200">{focusedTourCar.variant} · {focusedTourCar.year}</div>
          <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
            <span className="text-slate-400">Giá niêm yết:</span>
            <span className="font-extrabold text-white">{fmtVnd(focusedTourCar.priceVnd)}</span>
          </div>
          <div className="mt-1 text-[10px] text-slate-300">
            {focusedTourCar.fuelType} · {focusedTourCar.powerHp} HP · {focusedTourCar.specs}
          </div>
          <button
            onClick={() => setCarModalOpen(true)}
            className="mt-2.5 w-full rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] py-1.5 text-xs font-extrabold text-[#07111F] shadow hover:brightness-110"
          >
            CHỌN XE NÀY CHO LÊ TRUNG HIẾU
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. FLOATING DARK LUXURY KHÁCH HÀNG VIP CONTROL DASHBOARD          */}
      {/* ================================================================= */}
      {open && (
        <div className="absolute right-3 top-3 z-30 flex max-h-[calc(100%-24px)] w-[372px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/65 bg-[#07111F]/94 text-slate-100 shadow-[0_18px_50px_rgba(0,0,0,0.72)] backdrop-blur-xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-cyan-500/25 bg-gradient-to-r from-[#0E203C] to-[#0A1628] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/60 text-[#FDE68A]">
                <Crown className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-black tracking-wide text-[#FDE68A]">
                  KHÁCH HÀNG VIP · LÊ TRUNG HIẾU
                </div>
                <div className="text-[10px] font-semibold text-cyan-300">
                  {isBirthdayActive && activePhaseMeta
                    ? `${activePhaseMeta.badge} (${activePhaseMeta.step}/7)`
                    : journey?.statusLabel || 'Sẵn sàng khởi động hành trình'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCollapsed((v) => !v)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                title={collapsed ? 'Mở rộng' : 'Thu gọn'}
              >
                {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </button>
              <button
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                title="Ẩn bảng VIP"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!collapsed && (
            <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
              {errorMsg && (
                <div className="rounded-xl border border-rose-400/60 bg-rose-950/75 px-3 py-2 text-[11px] font-bold text-rose-200">
                  ⚠ {errorMsg}
                </div>
              )}

              {/* Primary Lifecycle Playback Buttons */}
              <div className="grid grid-cols-2 gap-1.5">
                {stage === 'idle' || (stage === 'completed' && !isBirthdayActive) ? (
                  <button
                    disabled={busy}
                    onClick={handleStartJourney}
                    className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F59E0B] to-[#EAB308] px-3 py-2.5 text-xs font-black text-[#07111F] shadow-[0_0_20px_rgba(212,175,55,0.4)] hover:brightness-110 disabled:opacity-50"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    BẮT ĐẦU HÀNH TRÌNH
                  </button>
                ) : (
                  <>
                    {!effectivePaused ? (
                      <button
                        disabled={busy}
                        onClick={handlePause}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-2.5 py-2 text-[11px] font-extrabold text-amber-200 hover:bg-amber-500/30"
                      >
                        <Pause className="h-3.5 w-3.5" /> TẠM DỪNG
                      </button>
                    ) : (
                      <button
                        disabled={busy}
                        onClick={handleResume}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-2.5 py-2 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/35"
                      >
                        <Play className="h-3.5 w-3.5" /> TIẾP TỤC
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={handleReset}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-500/60 bg-slate-800/80 px-2.5 py-2 text-[11px] font-extrabold text-slate-200 hover:border-rose-400 hover:text-rose-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> ĐẶT LẠI HÀNH TRÌNH
                    </button>
                  </>
                )}
              </div>

              {/* Mandatory Admin Business Workflow Action Gate Buttons */}
              {stage !== 'idle' && (
                <div className="space-y-1.5 rounded-xl border border-cyan-500/30 bg-[#0D1B30] p-2.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
                    Thao tác nghiệp vụ bước {currentStepIndex}/13
                  </div>

                  {(stage === 'consulting' || stage === 'selecting_car') && (
                    <button
                      disabled={busy}
                      onClick={() => setCarModalOpen(true)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-400 py-2 text-xs font-black text-[#07111F] shadow hover:brightness-110"
                    >
                      <CarFront className="h-4 w-4" /> CHỌN XE SHOWROOM (TỒN KHO THẬT)
                    </button>
                  )}

                  {contract && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => setContractModalOpen(true)}
                        className="flex items-center justify-center gap-1 rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25"
                      >
                        <FileText className="h-3.5 w-3.5" /> XEM HỢP ĐỒNG
                      </button>
                      {(stage === 'drinking_and_drafting' || stage === 'signing_contract') &&
                        contract.status === 'draft' && (
                          <button
                            disabled={busy}
                            onClick={() => setContractModalOpen(true)}
                            className="flex items-center justify-center gap-1 rounded-xl bg-[#D4AF37] py-1.5 text-[11px] font-black text-[#07111F] hover:brightness-110"
                          >
                            <FileSignature className="h-3.5 w-3.5" /> KÝ HỢP ĐỒNG
                          </button>
                        )}
                      {stage === 'payment' && contract.status === 'signed' && (
                        <button
                          disabled={busy}
                          onClick={() => setPaymentModalOpen(true)}
                          className="flex items-center justify-center gap-1 rounded-xl bg-emerald-400 py-1.5 text-[11px] font-black text-[#07111F] hover:brightness-110"
                        >
                          <CreditCard className="h-3.5 w-3.5" /> THANH TOÁN
                        </button>
                      )}
                    </div>
                  )}

                  {stage === 'preparing_delivery' && (
                    <button
                      disabled={busy}
                      onClick={handleStartBirthdayEvent}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-[#D4AF37] to-rose-400 py-2.5 text-xs font-black text-[#07111F] shadow-[0_0_18px_rgba(251,191,36,0.48)] hover:brightness-110"
                    >
                      <PartyPopper className="h-4 w-4" /> BẮT ĐẦU TIỆC SINH NHẬT VIP & BÀN GIAO XE
                    </button>
                  )}

                  {stage === 'completed' && !isBirthdayActive && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-950/60 px-2.5 py-2 text-[11px] font-bold text-emerald-200">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      Giao dịch hoàn tất! Xe đã xuất kho, doanh thu & lịch sử đã lưu SQLite.
                    </div>
                  )}
                </div>
              )}

              {/* ================================================================= */}
              {/* DEDICATED VIP BIRTHDAY EVENT CONTROL SUITE (STRICT PAYMENT GATE!) */}
              {/* ================================================================= */}
              <div
                data-vip-birthday-controls={isConfirmedTransaction ? 'unlocked' : 'locked'}
                className={`space-y-2 rounded-xl border p-2.5 ${
                  isMuBanner
                    ? 'border-red-500/80 bg-gradient-to-br from-[#2B0912] to-[#12162A]'
                    : 'border-[#D4AF37]/65 bg-gradient-to-br from-[#12203A] via-[#0E1A30] to-[#14172D]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#FDE68A]">
                    <Cake className="h-3.5 w-3.5 text-rose-400" />
                    TỔ CHỨC SINH NHẬT VIP · LÊ TRUNG HIẾU
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                      isBirthdayActive
                        ? 'bg-emerald-400 text-[#07111F]'
                        : isConfirmedTransaction
                        ? 'bg-[#D4AF37]/25 text-[#FDE68A] border border-[#D4AF37]/60'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isBirthdayActive ? 'ĐANG DIỄN RA' : isConfirmedTransaction ? 'SẴN SÀNG' : 'CHỜ THANH TOÁN'}
                  </span>
                </div>

                {!isConfirmedTransaction ? (
                  <p className="rounded-lg border border-white/10 bg-black/25 px-2.5 py-2 text-[10px] leading-relaxed text-slate-300">
                    🔒 Sự kiện sinh nhật VIP chỉ kích hoạt sau khi khách hàng đã <b>ký hợp đồng</b> và <b>xác nhận thanh toán thành công</b>.
                  </p>
                ) : (
                  <>
                    {/* All 6 Required Event Control Buttons: BẮT ĐẦU, TẠM DỪNG, TIẾP TỤC, PHÁT LẠI LỜI CHÚC, BỎ QUA, KẾT THÚC SỰ KIỆN */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleStartBirthdayEvent}
                        className="flex items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-2 py-1.5 text-[10px] font-black text-[#07111F] shadow hover:brightness-110 disabled:opacity-50"
                      >
                        <Play className="h-3 w-3 fill-current" /> BẮT ĐẦU
                      </button>

                      {!effectivePaused ? (
                        <button
                          type="button"
                          disabled={!isBirthdayActive}
                          onClick={handlePause}
                          className="flex items-center justify-center gap-1 rounded-lg border border-amber-400/60 bg-amber-500/20 px-2 py-1.5 text-[10px] font-extrabold text-amber-200 hover:bg-amber-500/30 disabled:opacity-40"
                        >
                          <Pause className="h-3 w-3" /> TẠM DỪNG
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResume}
                          className="flex items-center justify-center gap-1 rounded-lg border border-emerald-400/70 bg-emerald-500/25 px-2 py-1.5 text-[10px] font-extrabold text-emerald-200 hover:bg-emerald-500/35"
                        >
                          <Play className="h-3 w-3" /> TIẾP TỤC
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleReplayBirthdayWishes}
                        className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-[#38E8FF]/70 bg-gradient-to-r from-[#D4AF37]/20 via-[#00D4FF]/20 to-rose-500/20 px-2 py-1.5 text-[10px] font-black text-[#FDE68A] hover:brightness-110"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#38E8FF]" /> PHÁT LẠI LỜI CHÚC (CHỦ TỊCH & MU)
                      </button>

                      <button
                        type="button"
                        disabled={!isBirthdayActive}
                        onClick={handleSkipBirthdayPhase}
                        className="flex items-center justify-center gap-1 rounded-lg border border-cyan-400/55 bg-cyan-500/15 px-2 py-1.5 text-[10px] font-extrabold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40"
                      >
                        <SkipForward className="h-3 w-3" /> BỎ QUA
                      </button>

                      <button
                        type="button"
                        disabled={!isBirthdayActive}
                        onClick={handleEndBirthdayEvent}
                        className="flex items-center justify-center gap-1 rounded-lg border border-rose-400/60 bg-rose-500/20 px-2 py-1.5 text-[10px] font-extrabold text-rose-200 hover:bg-rose-500/30 disabled:opacity-40"
                      >
                        <Square className="h-3 w-3 fill-current" /> KẾT THÚC SỰ KIỆN
                      </button>
                    </div>

                    {/* Birthday Music Controls (On/Off, Pause/Play, Independent Volume, Auto-Duck Indicator) */}
                    <div className="space-y-1.5 rounded-lg border border-white/10 bg-black/25 p-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="flex items-center gap-1 font-extrabold text-cyan-300">
                          <Music className="h-3 w-3" /> Nhạc Sinh Nhật
                        </span>
                        <span className="truncate max-w-[175px] text-[9px] font-semibold text-emerald-300">
                          {MUSIC_MOOD_LABELS[audioState.musicMood] || 'Happy Birthday'}
                          {audioState.musicDucked ? ' · Giảm khi nói' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => vipAudioEngine.setMusicEnabled(!audioState.musicEnabled)}
                          className={`rounded-md border px-2 py-1 text-[10px] font-bold ${
                            audioState.musicEnabled
                              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                              : 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                          }`}
                        >
                          {audioState.musicEnabled ? '🎵 Nhạc: BẬT' : '🔇 Nhạc: TẮT'}
                        </button>
                        <button
                          type="button"
                          disabled={!audioState.musicEnabled}
                          onClick={() => vipAudioEngine.setMusicPaused(!audioState.musicPaused)}
                          className="rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-[#D4AF37] disabled:opacity-40"
                        >
                          {audioState.musicPaused ? '▶ Phát nhạc' : '⏸ Dừng nhạc'}
                        </button>
                        <div className="ml-auto flex items-center gap-1 text-[9px] font-bold text-slate-300">
                          <span>Hiệu ứng:</span>
                          {(['high', 'balanced', 'light'] as VipBirthdayEffectLevel[]).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => onSetBirthdayEffectLevel(lvl)}
                              className={`rounded px-1.5 py-0.5 text-[9px] font-black transition ${
                                birthdayEffectLevel === lvl
                                  ? 'bg-[#D4AF37] text-[#07111F]'
                                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
                              }`}
                            >
                              {lvl === 'high' ? 'Cao' : lvl === 'balanced' ? 'Vừa' : 'Nhẹ'}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400">Âm lượng nhạc</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(audioState.musicVolume * 100)}
                          onChange={(e) => vipAudioEngine.setMusicVolume(Number(e.target.value) / 100)}
                          className="h-1.5 flex-1 accent-cyan-400"
                        />
                        <span className="w-8 text-right text-[10px] font-bold text-cyan-200">
                          {Math.round(audioState.musicVolume * 100)}%
                        </span>
                      </div>
                    </div>

                    {/* 7-Phase Live Birthday Gala Checklist */}
                    <div className="space-y-0.5 rounded-lg border border-white/10 bg-[#081224] p-2">
                      <div className="mb-1 flex items-center justify-between text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                        <span>Kịch bản đại tiệc 7 phần</span>
                        <span className="text-[#FDE68A]">
                          {activePhaseMeta ? `${activePhaseMeta.step}/7` : '0/7'}
                        </span>
                      </div>
                      {BIRTHDAY_PHASE_ORDER.map((ph) => {
                        const m = BIRTHDAY_PHASE_META[ph as Exclude<VipBirthdayPhase, 'inactive'>];
                        const curIdx = BIRTHDAY_PHASE_ORDER.indexOf(birthdayPhase);
                        const myIdx = BIRTHDAY_PHASE_ORDER.indexOf(ph);
                        const active = ph === birthdayPhase;
                        const done = curIdx > myIdx;
                        return (
                          <div
                            key={ph}
                            className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[10px] ${
                              active
                                ? ph === 'mu_tribute'
                                  ? 'border border-red-500/70 bg-red-600/25 font-extrabold text-[#FEF08A]'
                                  : 'border border-[#D4AF37]/60 bg-[#D4AF37]/20 font-extrabold text-[#FDE68A]'
                                : done
                                ? 'text-emerald-300'
                                : 'text-slate-500'
                            }`}
                          >
                            <span className="w-3.5 text-center font-black">
                              {done ? '✓' : active ? '▶' : m.step}
                            </span>
                            <span className="truncate">{m.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Live Customer / Sales / Vehicle / Contract Summary */}
              <div className="space-y-1 rounded-xl border border-white/10 bg-[#0A1628] p-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Khách hàng VIP:</span>
                  <span className="font-bold text-[#FDE68A]">{journey?.customerName || 'Lê Trung Hiếu'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Nhân viên tư vấn:</span>
                  <span className="font-bold text-cyan-200">{salesEmployee?.name || 'Lưu Xuân Đại'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Mẫu xe đã chọn:</span>
                  <span className="font-bold text-white">
                    {journey?.carModel ? `${journey.carModel} (${journey.carColor})` : 'Chưa chọn xe'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Hợp đồng / Thanh toán:</span>
                  <span className="font-bold text-emerald-300">
                    {contract
                      ? `${contract.contractCode} · ${
                          contract.status === 'delivered'
                            ? 'ĐÃ BÀN GIAO'
                            : contract.status === 'paid'
                            ? 'ĐÃ THANH TOÁN'
                            : contract.status === 'signed'
                            ? 'ĐÃ KÝ'
                            : 'BẢN NHÁP'
                        }`
                      : 'Chưa lập'}
                  </span>
                </div>
              </div>

              {/* SPECIAL CLASSROOM COMEDY MODE CONTROLS (PRESERVED!) */}
              <div className="space-y-1.5 rounded-xl border border-amber-400/50 bg-gradient-to-br from-[#19152E] to-[#0D1A2E] p-2.5">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  <span>🎭 TÌNH HUỐNG HÀI HƯỚC – SỰ CỐ BẤT NGỜ</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-black ${
                      comedyMode ? 'bg-amber-400 text-[#07111F]' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {comedyMode ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                  </span>
                </div>
                <p className="text-[10px] leading-snug text-slate-300">
                  Khi bật, sau khi rời trụ sở ra đường thành phố sẽ kích hoạt hiệu ứng hoạt hình bất ngờ phục vụ thuyết trình (không ảnh hưởng dữ liệu hợp đồng/thanh toán).
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => onSetComedyMode(true)}
                    className={`rounded-lg border px-2 py-1.5 text-[10px] font-black transition ${
                      comedyMode
                        ? 'border-amber-400 bg-amber-400 text-[#07111F] shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                        : 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                    }`}
                  >
                    BẬT CHẾ ĐỘ HÀI HƯỚC
                  </button>
                  <button
                    onClick={() => onSetComedyMode(false)}
                    className={`rounded-lg border px-2 py-1.5 text-[10px] font-black transition ${
                      !comedyMode
                        ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    TẮT CHẾ ĐỘ HÀI HƯỚC
                  </button>
                  <button
                    onClick={onReplayComedy}
                    className="rounded-lg border border-fuchsia-400/55 bg-fuchsia-500/20 px-2 py-1.5 text-[10px] font-extrabold text-fuchsia-200 hover:bg-fuchsia-500/30"
                  >
                    PHÁT LẠI TÌNH HUỐNG
                  </button>
                  <button
                    onClick={onSkipComedy}
                    className="rounded-lg border border-rose-400/55 bg-rose-500/20 px-2 py-1.5 text-[10px] font-extrabold text-rose-200 hover:bg-rose-500/30"
                  >
                    BỎ QUA TÌNH HUỐNG
                  </button>
                </div>
              </div>

              {/* Cinematic Camera Control Buttons */}
              <div className="space-y-1.5 rounded-xl border border-cyan-500/25 bg-[#0B172B] p-2.5">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
                  <span className="flex items-center gap-1">
                    <Video className="h-3.5 w-3.5" /> Điều khiển Camera Điện Ảnh
                  </span>
                  <span className="text-[9px] text-slate-400">Kéo chuột = Tự do</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {([
                    ['auto', 'CAMERA TỰ ĐỘNG'],
                    ['overview', 'CAMERA TOÀN CẢNH'],
                    ['follow_vip', 'THEO DÕI KHÁCH HÀNG'],
                    ['follow_car', 'THEO DÕI XE'],
                    ['cinematic', 'GÓC ĐIỆN ẢNH'],
                    ['paused', 'TẠM DỪNG CAMERA']
                  ] as Array<[VipCameraMode, string]>).map(([mode, label]) => (
                    <button
                      key={mode}
                      onClick={() => onCameraModeChange(mode)}
                      className={`rounded-lg border px-2 py-1.5 text-[10px] font-extrabold transition ${
                        cameraMode === mode
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#07111F]'
                          : 'border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400/60'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      onCameraModeChange('paused');
                      onResetInitialCamera();
                    }}
                    className="col-span-2 flex items-center justify-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/10 py-1.5 text-[10px] font-extrabold text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Camera className="h-3 w-3" /> QUAY VỀ GÓC BAN ĐẦU
                  </button>
                </div>
              </div>

              {/* Vietnamese Voice & Subtitle Controls */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-[#0A1628] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    Âm thanh & Giọng nói Tiếng Việt
                  </span>
                  <span className="text-[9px] text-slate-400 truncate max-w-[140px]" title={audioState.engineLabel}>
                    {audioState.engineLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => vipAudioEngine.setMuted(!audioState.muted)}
                    className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                      audioState.muted
                        ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                        : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                    }`}
                  >
                    {audioState.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    {audioState.muted ? 'Đang tắt tiếng' : 'Đang bật tiếng'}
                  </button>
                  <button
                    onClick={() => vipAudioEngine.setSubtitlesEnabled(!audioState.subtitlesEnabled)}
                    className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                      audioState.subtitlesEnabled
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/15 bg-white/5 text-slate-400'
                    }`}
                  >
                    <Subtitles className="h-3.5 w-3.5" /> Phụ đề
                  </button>
                  <button
                    onClick={() => vipAudioEngine.replayLastDialogue()}
                    className="ml-auto flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-[#D4AF37]"
                    title="Phát lại câu hội thoại hiện tại"
                  >
                    <RefreshCw className="h-3 w-3" /> Phát lại
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400">Âm lượng tổng</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioState.volume * 100)}
                    onChange={(e) => vipAudioEngine.setVolume(Number(e.target.value) / 100)}
                    className="h-1.5 flex-1 accent-[#D4AF37]"
                  />
                  <span className="w-8 text-right text-[10px] font-bold text-[#FDE68A]">
                    {Math.round(audioState.volume * 100)}%
                  </span>
                </div>
              </div>

              {/* 13-Step Live Progress Timeline */}
              <div className="space-y-1 rounded-xl border border-white/10 bg-[#0A1628] p-2.5">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                  <span>Tiến trình 13 bước mua xe VIP</span>
                  <span className="text-[#FDE68A]">{currentStepIndex}/13</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-[#D4AF37] to-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.round((currentStepIndex / 13) * 100)}%` }}
                  />
                </div>
                <div className="mt-1.5 max-h-36 space-y-1 overflow-y-auto pr-1">
                  {STAGE_STEPS.map((st) => {
                    const done = currentStepIndex > st.step || stage === 'completed';
                    const active = st.key === stage;
                    return (
                      <div
                        key={st.key}
                        className={`flex items-center gap-2 rounded-lg px-2 py-1 text-[10px] ${
                          active
                            ? 'bg-[#D4AF37]/20 font-extrabold text-[#FDE68A] border border-[#D4AF37]/50'
                            : done
                            ? 'text-emerald-300'
                            : 'text-slate-500'
                        }`}
                      >
                        <span className="w-4 text-center font-black">
                          {done ? '✓' : active ? '▶' : st.step}
                        </span>
                        <span className="truncate">{st.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Saved SQLite Contract History Toggle */}
              {contractHistory.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-[#0A1628] p-2">
                  <button
                    onClick={() => setHistoryOpen((v) => !v)}
                    className="flex w-full items-center justify-between text-[10px] font-extrabold text-cyan-300"
                  >
                    <span>Lịch sử Hợp đồng VIP đã lưu ({contractHistory.length})</span>
                    {historyOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {historyOpen && (
                    <div className="mt-2 max-h-28 space-y-1.5 overflow-y-auto">
                      {contractHistory.map((h) => (
                        <div key={h.id} className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[10px]">
                          <div className="flex justify-between font-bold text-white">
                            <span>{h.contractCode} · {h.carModel}</span>
                            <span className="text-emerald-300">{h.status.toUpperCase()}</span>
                          </div>
                          <div className="text-slate-400">
                            {h.customerName} · {fmtVnd(h.priceVnd)} · VIN {h.vinCode}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. MODAL CHỌN XE SHOWROOM (REAL IN-STOCK BEV CATALOG ONLY!)       */}
      {/* ================================================================= */}
      {carModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#D4AF37]/60 bg-[#0A1628] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-cyan-500/25 bg-[#0F2240] px-5 py-3.5">
              <div>
                <h3 className="text-sm font-black text-[#FDE68A]">
                  CHỌN MẪU XE ĐIỆN CHO KHÁCH HÀNG VIP LÊ TRUNG HIẾU
                </h3>
                <p className="text-[11px] text-cyan-200">
                  Dữ liệu tồn kho trực tiếp từ SQLite · Chỉ cho phép chọn xe còn tồn kho thực tế
                </p>
              </div>
              <button onClick={() => setCarModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[62vh] space-y-3 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {availableCars.map((car) => {
                  const soldOut = car.availableQty <= 0;
                  const active = selectedCarId === car.id;
                  return (
                    <button
                      key={car.id}
                      disabled={soldOut}
                      onClick={() => {
                        setSelectedCarId(car.id);
                        setSelectedColor({ name: car.color || 'Xanh Điện Quantum', hex: car.hexColor || '#00C8FF' });
                      }}
                      className={`rounded-xl border p-3 text-left transition ${
                        soldOut
                          ? 'cursor-not-allowed border-slate-700 bg-slate-900/50 opacity-45'
                          : active
                          ? 'border-[#D4AF37] bg-[#142847] shadow-[0_0_18px_rgba(212,175,55,0.3)]'
                          : 'border-white/15 bg-[#0E1D33] hover:border-cyan-400/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-white">
                          {car.brand} {car.model}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            soldOut ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {soldOut ? 'Hết hàng' : `Còn ${car.availableQty} xe`}
                        </span>
                      </div>
                      <div className="text-[11px] text-cyan-300">{car.variant} · {car.year}</div>
                      <div className="mt-1.5 text-sm font-black text-[#FDE68A]">{fmtVnd(car.priceVnd)}</div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {car.fuelType} · {car.powerHp} HP · {car.specs}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0E1D33] p-3">
                <div className="mb-2 text-[11px] font-bold text-slate-300">
                  Màu sơn ngoại thất bàn giao (Áp dụng trực tiếp lên xe 3D giao cho Lê Trung Hiếu):
                </div>
                <div className="flex flex-wrap gap-2">
                  {PAINT_CHOICES.map((p) => (
                    <button
                      key={p.hex}
                      onClick={() => setSelectedColor(p)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        selectedColor.hex === p.hex
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FDE68A]'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full border border-white/40" style={{ backgroundColor: p.hex }} />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-[#081222] px-5 py-3">
              <button
                onClick={() => setCarModalOpen(false)}
                className="rounded-xl border border-white/20 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/5"
              >
                Đóng
              </button>
              <button
                disabled={busy || !selectedCarId}
                onClick={handleConfirmSelectCar}
                className="rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-5 py-2 text-xs font-black text-[#07111F] hover:brightness-110 disabled:opacity-50"
              >
                XÁC NHẬN CHỌN XE & SANG BÀN HỢP ĐỒNG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 5. MODAL HỢP ĐỒNG MUA BÁN XE ĐIỆN NGUYỄN ANH TUẤN MOTORS         */}
      {/* ================================================================= */}
      {contractModalOpen && contract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#D4AF37]/75 bg-[#0A1628] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#D4AF37]/30 bg-gradient-to-r from-[#0F2342] to-[#0A1628] px-5 py-4">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-300">
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM · HỢP ĐỒNG CHÍNH HÃNG
                </div>
                <h3 className="mt-0.5 text-base font-black text-[#FDE68A]">
                  HỢP ĐỒNG MUA BÁN XE Ô TÔ ĐIỆN · {contract.contractCode}
                </h3>
              </div>
              <button onClick={() => setContractModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[65vh] space-y-3 overflow-y-auto p-5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#0E1D33] p-3 space-y-1">
                  <div className="text-[10px] font-extrabold uppercase text-cyan-300">BÊN BÁN (TẬP ĐOÀN)</div>
                  <div className="font-black text-white">NGUYỄN ANH TUẤN MOTORS</div>
                  <div className="text-slate-300">Đại diện: Chủ tịch Nguyễn Anh Tuấn</div>
                  <div className="text-slate-300">Chuyên viên lập HĐ: <b className="text-cyan-200">{contract.salesEmployeeName}</b></div>
                </div>
                <div className="rounded-xl border border-[#D4AF37]/40 bg-[#14243D] p-3 space-y-1">
                  <div className="text-[10px] font-extrabold uppercase text-[#FDE68A]">BÊN MUA (KHÁCH HÀNG VIP)</div>
                  <div className="font-black text-[#FDE68A]">{contract.customerName}</div>
                  <div className="text-slate-300">Điện thoại: {journey?.customerPhone || '0988 686 888'}</div>
                  <div className="text-slate-300">Ngày lập: {new Date(contract.createdAt).toLocaleString('vi-VN')}</div>
                </div>
              </div>

              <div className="rounded-xl border border-cyan-500/35 bg-[#0D1E36] p-3.5">
                <div className="text-[10px] font-extrabold uppercase text-cyan-300 mb-2">THÔNG TIN PHƯƠNG TIỆN BÀN GIAO</div>
                <div className="grid grid-cols-2 gap-2">
                  <div><span className="text-slate-400">Mẫu xe:</span> <b className="text-white">{contract.carModel}</b></div>
                  <div><span className="text-slate-400">Phiên bản:</span> <b className="text-cyan-200">{contract.carVariant}</b></div>
                  <div><span className="text-slate-400">Màu sắc:</span> <b className="text-white">{contract.carColor}</b></div>
                  <div><span className="text-slate-400">Số khung VIN:</span> <b className="text-[#FDE68A]">{contract.vinCode}</b></div>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5">
                  <span className="font-bold text-slate-300">TỔNG GIÁ TRỊ HỢP ĐỒNG:</span>
                  <span className="text-lg font-black text-[#FDE68A]">{fmtVnd(contract.priceVnd)}</span>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#091425] p-3 text-[11px] leading-relaxed text-slate-300">
                <div className="font-bold text-white mb-1">Điều khoản cam kết & Bảo hành:</div>
                {contract.termsText}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 text-center">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">ĐẠI DIỆN BÊN BÁN</div>
                  <div className="mt-2 font-serif text-sm italic text-cyan-300">{contract.salesEmployeeName}</div>
                  <div className="mt-1 text-[10px] text-emerald-400">✓ Đã xác thực hệ thống</div>
                </div>
                <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3">
                  <div className="text-[10px] font-bold uppercase text-[#FDE68A]">KHÁCH HÀNG VIP KÝ TÊN</div>
                  <div className="mt-2 font-serif text-base font-bold italic text-[#FDE68A]">
                    {contract.status === 'draft' ? '(Chờ xác nhận ký...)' : contract.customerName}
                  </div>
                  <div className="mt-1 text-[10px] text-emerald-300">
                    {contract.signedAt ? `✓ Đã ký lúc ${new Date(contract.signedAt).toLocaleTimeString('vi-VN')}` : 'Chưa ký'}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-[#081222] px-5 py-3">
              <button
                onClick={() => setContractModalOpen(false)}
                className="rounded-xl border border-white/20 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/5"
              >
                Đóng
              </button>
              {contract.status === 'draft' && (
                <button
                  disabled={busy}
                  onClick={handleConfirmSignContract}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-5 py-2 text-xs font-black text-[#07111F] hover:brightness-110 disabled:opacity-50"
                >
                  <FileSignature className="h-4 w-4" /> XÁC NHẬN KÝ HỢP ĐỒNG
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 6. MODAL XÁC NHẬN THANH TOÁN (ATOMIC SQLITE TRANSACTION!)         */}
      {/* ================================================================= */}
      {paymentModalOpen && contract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-emerald-400/60 bg-[#0A1628] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-emerald-500/25 bg-[#0C2538] px-5 py-3.5">
              <div>
                <h3 className="text-sm font-black text-emerald-300">
                  THANH TOÁN HỢP ĐỒNG · {contract.contractCode}
                </h3>
                <p className="text-[11px] text-slate-300">
                  Trừ tồn kho thật, tạo Đơn hàng & ghi nhận Doanh thu vào SQLite
                </p>
              </div>
              <button onClick={() => setPaymentModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs">
              <div className="rounded-xl border border-white/10 bg-[#0E1D33] p-3.5 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Khách hàng:</span>
                  <span className="font-bold text-[#FDE68A]">{contract.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Xe điện bàn giao:</span>
                  <span className="font-bold text-white">{contract.carModel} ({contract.carColor})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tổng giá trị:</span>
                  <span className="text-base font-black text-[#FDE68A]">{fmtVnd(contract.priceVnd)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Đã thanh toán:</span>
                  <span className="font-bold text-emerald-300">{fmtVnd(contract.amountPaidVnd)}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2">
                  <span className="font-bold text-slate-200">Số tiền cần thanh toán ngay:</span>
                  <span className="text-base font-black text-emerald-400">{fmtVnd(contract.remainingVnd || contract.priceVnd)}</span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-slate-300">
                  Phương thức thanh toán:
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    'Chuyển khoản ngân hàng VIP',
                    'Thẻ thanh toán Quốc tế Platinum',
                    'Thanh toán trực tiếp tại Showroom'
                  ].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                        paymentMethod === m
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      {paymentMethod === m ? '● ' : '○ '}
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-[#081222] px-5 py-3">
              <button
                onClick={() => setPaymentModalOpen(false)}
                className="rounded-xl border border-white/20 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/5"
              >
                Đóng
              </button>
              <button
                disabled={busy}
                onClick={handleConfirmPayment}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-2 text-xs font-black text-[#07111F] hover:brightness-110 disabled:opacity-50"
              >
                <CreditCard className="h-4 w-4" /> XÁC NHẬN THANH TOÁN
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
