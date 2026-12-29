/**
 * MeetingAudioEngine — Real Vietnamese Multi-Speaker Boardroom Audio, TTS & Ambient Soundscape Engine.
 *
 * Guarantees REAL audible Vietnamese speech through computer speakers (NEVER silent English fallback):
 *  - Primary engine: Server `/api/tts/vi` (genuine vi-VN MP3, cached & prefetched; auto-uses Azure Neural
 *    `vi-VN-NamMinhNeural`/`vi-VN-HoaiMyNeural` if configured on server, else built-in server vi-VN MP3)
 *    shaped with 6 distinct Web Audio male/female vocal profiles + subtle boardroom PA microphone acoustics.
 *  - Optional secondary engine: Native browser `vi-VN` voices (e.g. Edge NamMinh / HoaiMy Online Natural)
 *    when available in the user's browser.
 *  - True millisecond-exact Pause / Resume via Web Audio clock (`AudioContext.suspend()` / `resume()`),
 *    real-time progress bar (0..100%), Replay, Skip, Volume, Mute, Autoplay Unlock detection, and
 *    realistic procedural boardroom ambient SFX (footsteps, chair slide, quiet pre-meeting chatter,
 *    microphone activation cue, start/end chimes) that automatically duck/stop whenever someone speaks!
 */

export type MeetingVoiceRole =
  | 'chairman_male'
  | 'vice_male'
  | 'sales_bright'
  | 'prod_male'
  | 'tech_male'
  | 'staff_response';

export interface MeetingScriptItem {
  id: string;
  stepNumber: number; // 1..6 (Step 7 is meeting adjournment)
  stepTitle: string;
  employeeId: string;
  speakerName: string;
  speakerRole: string;
  voiceRole: MeetingVoiceRole;
  serverVoiceKey: 'male_leader' | 'male_exec' | 'male_eng' | 'female_clear' | 'staff_neutral';
  text: string;
  isChairman?: boolean;
  micCueBefore?: boolean;
}

export type MeetingVoiceMode = 'server_mp3' | 'browser_vi';

export interface MeetingAudioSnapshot {
  supported: boolean;
  autoplayBlocked: boolean;
  active: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  isBuffering: boolean;
  muted: boolean;
  ambientEnabled: boolean;
  volume: number; // 0..1
  speed: number; // 0.85..1.25
  voiceMode: MeetingVoiceMode;
  engineLabel: string;
  browserViCount: number;
  currentIndex: number; // -1 if none
  totalItems: number;
  currentItem: MeetingScriptItem | null;
  itemProgress: number; // 0..1 within current speech segment
  overallProgress: number; // 0..1 across full agenda
  adHocActive: boolean;
  lastError: string;
}

// === OFFICIAL 7-STAGE COMPANY MEETING SCRIPT (EXACT WORD-FOR-WORD CHAIRMAN OPENING!) ===
export const COMPANY_MEETING_SCRIPT: MeetingScriptItem[] = [
  // BƯỚC 1 — CHỦ TỊCH NGUYỄN ANH TUẤN KHAI MẠC CUỘC HỌP (Đúng nguyên văn 5 đoạn!)
  {
    id: 'm-1-1',
    stepNumber: 1,
    stepTitle: '1. Chủ tịch khai mạc',
    employeeId: 'emp-chairman',
    speakerName: 'Nguyễn Anh Tuấn',
    speakerRole: 'Chủ tịch Tập đoàn',
    voiceRole: 'chairman_male',
    serverVoiceKey: 'male_leader',
    isChairman: true,
    micCueBefore: true,
    text: 'Xin chào toàn thể anh chị em trong công ty NGUYỄN ANH TUẤN MOTORS. Hôm nay, chúng ta tổ chức cuộc họp để cùng nhìn lại tình hình hoạt động, tiến độ sản xuất, kinh doanh và những mục tiêu quan trọng trong thời gian tới.'
  },
  {
    id: 'm-1-2',
    stepNumber: 1,
    stepTitle: '1. Chủ tịch khai mạc',
    employeeId: 'emp-chairman',
    speakerName: 'Nguyễn Anh Tuấn',
    speakerRole: 'Chủ tịch Tập đoàn',
    voiceRole: 'chairman_male',
    serverVoiceKey: 'male_leader',
    isChairman: true,
    text: 'Trước hết, tôi muốn cảm ơn tất cả mọi người đã nỗ lực và đóng góp cho sự phát triển của công ty. Chúng ta đang xây dựng một thương hiệu ô tô điện hiện đại, vì vậy mỗi bộ phận đều có vai trò rất quan trọng.'
  },
  {
    id: 'm-1-3',
    stepNumber: 1,
    stepTitle: '1. Chủ tịch khai mạc',
    employeeId: 'emp-chairman',
    speakerName: 'Nguyễn Anh Tuấn',
    speakerRole: 'Chủ tịch Tập đoàn',
    voiceRole: 'chairman_male',
    serverVoiceKey: 'male_leader',
    isChairman: true,
    text: 'Tôi đề nghị các phòng ban tập trung nâng cao chất lượng công việc, phối hợp tốt hơn và chủ động giải quyết những vấn đề phát sinh. Đặc biệt, bộ phận sản xuất cần đảm bảo chất lượng từng chiếc xe trước khi xuất xưởng, bộ phận kinh doanh cần chăm sóc khách hàng chuyên nghiệp và bộ phận kỹ thuật cần tiếp tục nghiên cứu, cải tiến sản phẩm.'
  },
  {
    id: 'm-1-4',
    stepNumber: 1,
    stepTitle: '1. Chủ tịch khai mạc',
    employeeId: 'emp-chairman',
    speakerName: 'Nguyễn Anh Tuấn',
    speakerRole: 'Chủ tịch Tập đoàn',
    voiceRole: 'chairman_male',
    serverVoiceKey: 'male_leader',
    isChairman: true,
    text: 'Hy vọng tất cả chúng ta sẽ tiếp tục đoàn kết, làm việc hiệu quả và cùng đưa NGUYỄN ANH TUẤN MOTORS phát triển mạnh mẽ hơn nữa.'
  },
  {
    id: 'm-1-5',
    stepNumber: 1,
    stepTitle: '1. Chủ tịch khai mạc',
    employeeId: 'emp-chairman',
    speakerName: 'Nguyễn Anh Tuấn',
    speakerRole: 'Chủ tịch Tập đoàn',
    voiceRole: 'chairman_male',
    serverVoiceKey: 'male_leader',
    isChairman: true,
    text: 'Cảm ơn mọi người. Bây giờ chúng ta bắt đầu cuộc họp!'
  },

  // BƯỚC 2 — PHÓ CHỦ TỊCH ĐỖ CHÍ HIẾU PHÁT BIỂU
  {
    id: 'm-2-1',
    stepNumber: 2,
    stepTitle: '2. Phó Chủ tịch phát biểu',
    employeeId: 'emp-vice-chairman',
    speakerName: 'Đỗ Chí Hiếu',
    speakerRole: 'Phó Chủ tịch Tập đoàn',
    voiceRole: 'vice_male',
    serverVoiceKey: 'male_exec',
    micCueBefore: true,
    text: 'Cảm ơn Chủ tịch Nguyễn Anh Tuấn. Về kế hoạch điều hành quý này, Ban điều hành đã thống nhất nâng cao tốc độ phối hợp giữa khối nhà máy sản xuất và hệ thống showroom, đảm bảo mọi chỉ tiêu giao xe và chăm sóc khách hàng đều đạt mức cao nhất. Sau đây, mời đại diện các phòng ban lần lượt báo cáo.'
  },

  // BƯỚC 3 — ĐẠI DIỆN PHÒNG KINH DOANH BÁO CÁO + PHẢN HỒI NHÂN VIÊN SHOWROOM
  {
    id: 'm-3-1',
    stepNumber: 3,
    stepTitle: '3. Phòng Kinh doanh báo cáo',
    employeeId: 'emp-10',
    speakerName: 'Dư Quốc Việt',
    speakerRole: 'Trưởng Phòng Kinh Doanh EV',
    voiceRole: 'sales_bright',
    serverVoiceKey: 'female_clear',
    text: 'Kính thưa Chủ tịch và toàn thể anh chị em. Trong tháng này, lượng khách tham quan showroom và đặt cọc các dòng xe điện AT S1, AT X1 và AT R1 tăng trưởng rất tích cực. Đội ngũ kinh doanh đang chuẩn hóa quy trình đón tiếp khách hàng VIP và rút ngắn thời gian hoàn tất hợp đồng bàn giao xe.'
  },
  {
    id: 'm-3-2',
    stepNumber: 3,
    stepTitle: '3. Phòng Kinh doanh báo cáo',
    employeeId: 'emp-35',
    speakerName: 'Hoàng Việt Anh',
    speakerRole: 'Chuyên Viên Lễ Tân & Bàn Giao Xe',
    voiceRole: 'staff_response',
    serverVoiceKey: 'staff_neutral',
    text: 'Dạ em xin bổ sung thêm, khu vực lễ bàn giao xe điện tại sảnh showroom đang nhận được phản hồi rất hài lòng từ khách hàng VIP ạ.'
  },

  // BƯỚC 4 — ĐẠI DIỆN PHÒNG SẢN XUẤT BÁO CÁO + PHẢN HỒI SẢN XUẤT
  {
    id: 'm-4-1',
    stepNumber: 4,
    stepTitle: '4. Phòng Sản xuất báo cáo',
    employeeId: 'emp-03',
    speakerName: 'Phùn Quang Huy',
    speakerRole: 'Giám Đốc Nhà Máy EV',
    voiceRole: 'prod_male',
    serverVoiceKey: 'male_exec',
    text: 'Báo cáo Chủ tịch, toàn bộ tám phân xưởng tại nhà máy sản xuất ô tô điện đang vận hành ổn định. Dây chuyền lắp ráp pin 800 vôn và khu kiểm định chất lượng ba chiều đạt tỷ lệ xuất xưởng cao, sẵn sàng vận chuyển xe đều đặn về showroom bằng đội xe tải chuyên dụng AT Carrier.'
  },
  {
    id: 'm-4-2',
    stepNumber: 4,
    stepTitle: '4. Phòng Sản xuất báo cáo',
    employeeId: 'emp-07',
    speakerName: 'Phạm Minh Duy',
    speakerRole: 'Trưởng Phòng Sản Xuất',
    voiceRole: 'staff_response',
    serverVoiceKey: 'male_eng',
    text: 'Nhóm dây chuyền cũng đã hoàn tất kiểm tra robot hàn và buồng sơn tự động nên tiến độ xuất xưởng tuần này bảo đảm đúng kế hoạch thưa Chủ tịch.'
  },

  // BƯỚC 5 — ĐẠI DIỆN PHÒNG KỸ THUẬT & R&D BÁO CÁO
  {
    id: 'm-5-1',
    stepNumber: 5,
    stepTitle: '5. Phòng Kỹ thuật báo cáo',
    employeeId: 'emp-06',
    speakerName: 'Nguyễn Đức Anh',
    speakerRole: 'Trưởng Phòng Kỹ Thuật & Công Nghệ',
    voiceRole: 'tech_male',
    serverVoiceKey: 'male_eng',
    text: 'Kính báo cáo Ban lãnh đạo, khối kỹ thuật và R&D đang tối ưu phần mềm quản lý pin BMS giúp tăng quãng đường di chuyển và nâng hiệu suất sạc nhanh DC trên toàn bộ hệ thống trạm sạc đô thị. Phiên bản cập nhật mới sẽ hoàn tất thử nghiệm vào cuối tháng này.'
  },

  // BƯỚC 6 — CHỦ TỊCH NGUYỄN ANH TUẤN KẾT LUẬN CUỘC HỌP
  {
    id: 'm-6-1',
    stepNumber: 6,
    stepTitle: '6. Chủ tịch kết luận',
    employeeId: 'emp-chairman',
    speakerName: 'Nguyễn Anh Tuấn',
    speakerRole: 'Chủ tịch Tập đoàn',
    voiceRole: 'chairman_male',
    serverVoiceKey: 'male_leader',
    isChairman: true,
    micCueBefore: true,
    text: 'Tôi đánh giá cao tinh thần trách nhiệm và các báo cáo rất sát thực tế của từng phòng ban. Đề nghị Phó Chủ tịch Đỗ Chí Hiếu cùng các trưởng phòng bám sát kế hoạch đã đề ra, giữ vững chất lượng sản phẩm và dịch vụ khách hàng chuẩn quốc tế.'
  },
  {
    id: 'm-6-2',
    stepNumber: 6,
    stepTitle: '6. Chủ tịch kết luận',
    employeeId: 'emp-chairman',
    speakerName: 'Nguyễn Anh Tuấn',
    speakerRole: 'Chủ tịch Tập đoàn',
    voiceRole: 'chairman_male',
    serverVoiceKey: 'male_leader',
    isChairman: true,
    text: 'Cảm ơn toàn thể anh chị em đã tham dự cuộc họp hôm nay. Chúc tất cả mọi người làm việc thật hiệu quả. Tôi tuyên bố kết thúc cuộc họp!'
  }
];

interface VocalProfile {
  detuneCents: number;
  baseRate: number;
  lowFreq: number;
  lowGain: number;
  midFreq: number;
  midGain: number;
  highFreq: number;
  highGain: number;
  paEchoGain: number;
  browserPitch: number;
  browserRate: number;
  preferGender: 'male' | 'female';
}

// 6 Distinct Vietnamese Speaker Acoustic Profiles (calibrated so effective speed is natural ~1.0x!)
const VOCAL_PROFILES: Record<MeetingVoiceRole, VocalProfile> = {
  // Chủ tịch Nguyễn Anh Tuấn — Giọng nam trầm lãnh đạo, ấm, rõ chữ, có độ vang nhẹ của micro hội trường
  chairman_male: {
    detuneCents: -230, // 2^(-230/1200) = 0.8755 -> baseRate 1.15 gives ~1.007x natural leadership pace!
    baseRate: 1.15,
    lowFreq: 165,
    lowGain: 5.8,
    midFreq: 1380,
    midGain: 2.5,
    highFreq: 6200,
    highGain: -1.8,
    paEchoGain: 0.14,
    browserPitch: 0.86,
    browserRate: 0.99,
    preferGender: 'male'
  },
  // Phó Chủ tịch Đỗ Chí Hiếu — Giọng nam trung trầm điều hành, đĩnh đạc, khác biệt rõ với Chủ tịch
  vice_male: {
    detuneCents: -145,
    baseRate: 1.11,
    lowFreq: 205,
    lowGain: 3.8,
    midFreq: 1650,
    midGain: 2.0,
    highFreq: 6800,
    highGain: -0.8,
    paEchoGain: 0.1,
    browserPitch: 0.94,
    browserRate: 1.02,
    preferGender: 'male'
  },
  // Đại diện Kinh doanh — Giọng sáng rõ, tự tin, tốc độ mạch lạc
  sales_bright: {
    detuneCents: 60,
    baseRate: 1.0,
    lowFreq: 260,
    lowGain: -1.2,
    midFreq: 2450,
    midGain: 2.8,
    highFreq: 7200,
    highGain: 1.0,
    paEchoGain: 0.08,
    browserPitch: 1.08,
    browserRate: 1.05,
    preferGender: 'female'
  },
  // Đại diện Sản xuất — Giọng nam trầm chắc, dứt khoát
  prod_male: {
    detuneCents: -185,
    baseRate: 1.13,
    lowFreq: 185,
    lowGain: 4.6,
    midFreq: 1520,
    midGain: 2.2,
    highFreq: 6400,
    highGain: -1.2,
    paEchoGain: 0.09,
    browserPitch: 0.9,
    browserRate: 1.02,
    preferGender: 'male'
  },
  // Đại diện Kỹ thuật & R&D — Giọng nam rõ nét, mạch lạc
  tech_male: {
    detuneCents: -95,
    baseRate: 1.08,
    lowFreq: 215,
    lowGain: 2.6,
    midFreq: 1900,
    midGain: 2.6,
    highFreq: 7000,
    highGain: 0.4,
    paEchoGain: 0.08,
    browserPitch: 0.98,
    browserRate: 1.04,
    preferGender: 'male'
  },
  // Nhân viên phản hồi ngắn — Giọng trẻ trung, tự nhiên, lịch sự
  staff_response: {
    detuneCents: 20,
    baseRate: 1.03,
    lowFreq: 240,
    lowGain: 0.6,
    midFreq: 2150,
    midGain: 2.0,
    highFreq: 7200,
    highGain: 0.5,
    paEchoGain: 0.06,
    browserPitch: 1.04,
    browserRate: 1.05,
    preferGender: 'female'
  }
};

class MeetingAudioEngineImpl {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;

  private activeSource: AudioBufferSourceNode | null = null;
  private activeNodes: AudioNode[] = [];
  private murmurSource: AudioBufferSourceNode | null = null;
  private murmurGain: GainNode | null = null;

  private bufferCache = new Map<string, AudioBuffer>();
  private inflightFetch = new Map<string, Promise<AudioBuffer | null>>();

  private playToken = 0;
  private progressTimer: number | null = null;
  private segStartCtxTime = 0;
  private segExpectedDuration = 1;
  private pauseResolvers: Array<() => void> = [];
  private listeners = new Set<(snap: MeetingAudioSnapshot) => void>();
  private onAgendaCompleteCb: (() => void) | null = null;

  public state: MeetingAudioSnapshot = {
    supported: typeof window !== 'undefined' && Boolean(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext),
    autoplayBlocked: false,
    active: false,
    isSpeaking: false,
    isPaused: false,
    isBuffering: false,
    muted: false,
    ambientEnabled: true,
    volume: 0.92,
    speed: 1.0,
    voiceMode: 'server_mp3',
    engineLabel: 'Giọng Tiếng Việt Máy Chủ MP3 + PA Phòng Họp (6 giọng riêng)',
    browserViCount: 0,
    currentIndex: -1,
    totalItems: COMPANY_MEETING_SCRIPT.length,
    currentItem: null,
    itemProgress: 0,
    overallProgress: 0,
    adHocActive: false,
    lastError: ''
  };

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const refreshVoices = () => {
        const vi = this.getBrowserVietnameseVoices();
        if (vi.length !== this.state.browserViCount) {
          this.state.browserViCount = vi.length;
          this.emit();
        }
      };
      refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    }
  }

  public subscribe(fn: (snap: MeetingAudioSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn({ ...this.state });
    return () => this.listeners.delete(fn);
  }

  private emit() {
    const snap = { ...this.state };
    this.listeners.forEach((fn) => fn(snap));
  }

  public getBrowserVietnameseVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    return all.filter((v) => {
      const lang = (v.lang || '').toLowerCase();
      const name = (v.name || '').toLowerCase();
      return lang === 'vi-vn' || lang.startsWith('vi-') || lang === 'vi' || name.includes('vietnam');
    });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) {
        this.state.supported = false;
        this.state.lastError = 'Trình duyệt không hỗ trợ Web Audio API.';
        this.emit();
        return null;
      }
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.state.muted ? 0 : this.state.volume;
      this.masterGain.connect(this.ctx.destination);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 1.0;
      this.voiceGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.state.ambientEnabled ? 0.55 : 0;
      this.ambientGain.connect(this.masterGain);
    }
    return this.ctx;
  }

  /** Must be called inside any user click to unlock browser audio playback immediately! */
  public async unlock(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended' && !this.state.isPaused) {
        await ctx.resume();
      }
      const ok = ctx.state === 'running';
      if (ok && this.state.autoplayBlocked) {
        this.state.autoplayBlocked = false;
        this.state.lastError = '';
        this.emit();
      }
      return ok;
    } catch {
      this.state.autoplayBlocked = true;
      this.emit();
      return false;
    }
  }

  public setMuted(muted: boolean) {
    this.state.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.state.volume, this.ctx.currentTime, 0.03);
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.emit();
  }

  public setVolume(vol: number) {
    this.state.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.state.muted) {
      this.masterGain.gain.setTargetAtTime(this.state.volume, this.ctx.currentTime, 0.03);
    }
    this.emit();
  }

  public setSpeed(speed: number) {
    this.state.speed = Math.max(0.85, Math.min(1.25, speed));
    this.emit();
  }

  public setAmbientEnabled(enabled: boolean) {
    this.state.ambientEnabled = enabled;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(enabled ? 0.55 : 0, this.ctx.currentTime, 0.08);
    }
    if (!enabled) this.setPreMeetingMurmur(false);
    this.emit();
  }

  public setVoiceMode(mode: MeetingVoiceMode) {
    this.state.voiceMode = mode;
    this.state.engineLabel =
      mode === 'browser_vi'
        ? 'Giọng Neural Trình duyệt (vi-VN)'
        : 'Giọng Tiếng Việt Máy Chủ MP3 + PA Phòng Họp (6 giọng riêng)';
    this.emit();
  }

  // =========================================================================
  // REAL MILLISECOND-EXACT PAUSE / RESUME / SKIP / REPLAY / STOP CONTROLS
  // =========================================================================

  public pause() {
    if (!this.state.active && !this.state.adHocActive) return;
    if (this.state.isPaused) return;
    this.state.isPaused = true;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => undefined);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
    this.emit();
  }

  public async resume() {
    if (!this.state.isPaused && !this.state.autoplayBlocked) return;
    this.state.isPaused = false;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => undefined);
      this.state.autoplayBlocked = (ctx.state as string) !== 'running';
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    const resolvers = this.pauseResolvers.splice(0);
    resolvers.forEach((r) => r());
    this.emit();
  }

  public startAgenda(startIndex = 0, onComplete?: () => void) {
    this.onAgendaCompleteCb = onComplete || null;
    this.setPreMeetingMurmur(false);
    const idx = Math.max(0, Math.min(COMPANY_MEETING_SCRIPT.length - 1, startIndex));
    this.teardownActiveAudio();
    this.playToken += 1;
    const token = this.playToken;

    this.state.active = true;
    this.state.adHocActive = false;
    this.state.isPaused = false;
    this.state.lastError = '';
    this.emit();

    if (idx === 0) {
      this.playMeetingChime('start');
    }
    this.runAgendaLoop(idx, token);
  }

  public jumpToStep(stepNumber: number) {
    const idx = COMPANY_MEETING_SCRIPT.findIndex((item) => item.stepNumber === stepNumber);
    if (idx >= 0) {
      this.startAgenda(idx, this.onAgendaCompleteCb || undefined);
    }
  }

  public replayCurrent() {
    if (this.state.currentIndex >= 0 && this.state.currentIndex < COMPANY_MEETING_SCRIPT.length) {
      // If Chairman is in Step 1 or Step 6, replay the exact current segment cleanly!
      this.startAgenda(this.state.currentIndex, this.onAgendaCompleteCb || undefined);
    } else {
      this.startAgenda(0, this.onAgendaCompleteCb || undefined);
    }
  }

  public skipCurrent() {
    if (!this.state.active) return;
    const nextIdx = this.state.currentIndex + 1;
    if (nextIdx >= COMPANY_MEETING_SCRIPT.length) {
      this.finishAgendaNaturally(this.playToken);
    } else {
      this.startAgenda(nextIdx, this.onAgendaCompleteCb || undefined);
    }
  }

  /** Speak an ad-hoc department report or Chairman live statement without overlapping! */
  public async speakAdHoc(opts: {
    employeeId: string;
    speakerName: string;
    speakerRole: string;
    text: string;
    voiceRole: MeetingVoiceRole;
    serverVoiceKey?: MeetingScriptItem['serverVoiceKey'];
    isChairman?: boolean;
    onDone?: () => void;
  }) {
    this.setPreMeetingMurmur(false);
    this.teardownActiveAudio();
    this.playToken += 1;
    const token = this.playToken;

    const adHocItem: MeetingScriptItem = {
      id: `adhoc-${token}`,
      stepNumber: 0,
      stepTitle: 'Phát biểu trực tiếp',
      employeeId: opts.employeeId,
      speakerName: opts.speakerName,
      speakerRole: opts.speakerRole,
      voiceRole: opts.voiceRole,
      serverVoiceKey: opts.serverVoiceKey || (opts.isChairman ? 'male_leader' : 'male_exec'),
      text: opts.text,
      isChairman: opts.isChairman,
      micCueBefore: opts.isChairman
    };

    this.state.active = false;
    this.state.adHocActive = true;
    this.state.isPaused = false;
    this.state.currentIndex = -1;
    this.state.currentItem = adHocItem;
    this.state.itemProgress = 0;
    this.state.lastError = '';
    this.emit();

    if (opts.isChairman) this.playMicCue();
    await this.playSingleItem(adHocItem, token);

    if (token === this.playToken) {
      this.state.adHocActive = false;
      this.state.isSpeaking = false;
      this.state.currentItem = null;
      this.state.itemProgress = 0;
      this.emit();
      opts.onDone?.();
    }
  }

  public stopAll(playClosingChime = false) {
    this.playToken += 1;
    this.teardownActiveAudio();
    this.setPreMeetingMurmur(false);
    this.state.active = false;
    this.state.adHocActive = false;
    this.state.isSpeaking = false;
    this.state.isPaused = false;
    this.state.isBuffering = false;
    this.state.currentIndex = -1;
    this.state.currentItem = null;
    this.state.itemProgress = 0;
    this.state.overallProgress = 0;
    const resolvers = this.pauseResolvers.splice(0);
    resolvers.forEach((r) => r());
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    if (playClosingChime) {
      this.playMeetingChime('end');
      this.playChairSlide(0.5);
    }
    this.emit();
  }

  private teardownActiveAudio() {
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
      } catch {
        // ignore already stopped
      }
      this.activeSource = null;
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private async waitIfPaused(token: number): Promise<boolean> {
    if (token !== this.playToken) return false;
    if (!this.state.isPaused) return true;
    await new Promise<void>((resolve) => {
      this.pauseResolvers.push(resolve);
    });
    return token === this.playToken;
  }

  private async sleepPausable(ms: number, token: number): Promise<boolean> {
    let remaining = ms;
    while (remaining > 0) {
      if (!(await this.waitIfPaused(token))) return false;
      const step = Math.min(80, remaining);
      await new Promise((r) => setTimeout(r, step));
      if (token !== this.playToken) return false;
      if (!this.state.isPaused) remaining -= step;
    }
    return token === this.playToken;
  }

  private async runAgendaLoop(startIdx: number, token: number) {
    // Prefetch opening lines immediately for seamless zero-gap transitions!
    this.prefetchBuffer(COMPANY_MEETING_SCRIPT[startIdx]);
    if (startIdx + 1 < COMPANY_MEETING_SCRIPT.length) {
      this.prefetchBuffer(COMPANY_MEETING_SCRIPT[startIdx + 1]);
    }

    for (let i = startIdx; i < COMPANY_MEETING_SCRIPT.length; i++) {
      if (token !== this.playToken) return;
      if (!(await this.waitIfPaused(token))) return;

      const item = COMPANY_MEETING_SCRIPT[i];
      if (i + 1 < COMPANY_MEETING_SCRIPT.length) this.prefetchBuffer(COMPANY_MEETING_SCRIPT[i + 1]);
      if (i + 2 < COMPANY_MEETING_SCRIPT.length) this.prefetchBuffer(COMPANY_MEETING_SCRIPT[i + 2]);

      this.state.currentIndex = i;
      this.state.currentItem = item;
      this.state.itemProgress = 0;
      this.state.overallProgress = i / COMPANY_MEETING_SCRIPT.length;
      this.emit();

      if (item.micCueBefore) {
        this.playMicCue();
        if (!(await this.sleepPausable(240, token))) return;
      }

      await this.playSingleItem(item, token);
      if (token !== this.playToken) return;

      this.state.itemProgress = 1;
      this.state.overallProgress = (i + 1) / COMPANY_MEETING_SCRIPT.length;
      this.state.isSpeaking = false;
      this.emit();

      // Natural executive beat between paragraphs / speakers
      const pauseMs =
        i + 1 < COMPANY_MEETING_SCRIPT.length &&
        COMPANY_MEETING_SCRIPT[i + 1].employeeId === item.employeeId
          ? 260
          : 520;
      if (!(await this.sleepPausable(pauseMs, token))) return;
    }

    if (token === this.playToken) {
      this.finishAgendaNaturally(token);
    }
  }

  private finishAgendaNaturally(token: number) {
    if (token !== this.playToken) return;
    this.teardownActiveAudio();
    this.state.active = false;
    this.state.isSpeaking = false;
    this.state.isPaused = false;
    this.state.itemProgress = 1;
    this.state.overallProgress = 1;
    this.playMeetingChime('end');
    this.playChairSlide(0.55);
    this.emit();
    this.onAgendaCompleteCb?.();
  }

  private async prefetchBuffer(item: MeetingScriptItem): Promise<AudioBuffer | null> {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    const key = `${item.serverVoiceKey}::${item.text}`;
    if (this.bufferCache.has(key)) return this.bufferCache.get(key)!;
    if (this.inflightFetch.has(key)) return this.inflightFetch.get(key)!;

    const job = (async (): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch('/api/tts/vi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: item.text, voice: item.serverVoiceKey })
        });
        if (!res.ok) return null;
        const provider = res.headers.get('X-TTS-Provider');
        if (provider === 'azure-neural') {
          this.state.engineLabel = 'Azure Neural Tiếng Việt (NamMinh / HoaiMy)';
        }
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        this.bufferCache.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.inflightFetch.delete(key);
      }
    })();

    this.inflightFetch.set(key, job);
    return job;
  }

  private async playSingleItem(item: MeetingScriptItem, token: number): Promise<void> {
    const profile = VOCAL_PROFILES[item.voiceRole];
    const estMs = Math.max(2800, Math.min(18000, item.text.length * 68));

    // If explicitly muted, still advance subtitles & progress smoothly at natural reading pace!
    if (this.state.muted) {
      this.state.isSpeaking = true;
      this.emit();
      const steps = Math.max(12, Math.round(estMs / 120));
      for (let s = 1; s <= steps; s++) {
        if (!(await this.sleepPausable(estMs / steps, token))) return;
        this.state.itemProgress = s / steps;
        if (this.state.currentIndex >= 0) {
          this.state.overallProgress = (this.state.currentIndex + s / steps) / COMPANY_MEETING_SCRIPT.length;
        }
        this.emit();
      }
      return;
    }

    // Optional native browser Vietnamese Neural voice mode (only if user switched to browser_vi AND browser has vi-VN!)
    if (this.state.voiceMode === 'browser_vi') {
      const viVoices = this.getBrowserVietnameseVoices();
      if (viVoices.length > 0) {
        const chosen =
          (profile.preferGender === 'male'
            ? viVoices.find((v) => /namminh|nam\b|an\b|male/i.test(v.name))
            : viVoices.find((v) => /hoaimy|linh|my\b|female/i.test(v.name))) || viVoices[0];
        const ok = await this.playViaBrowserVi(item.text, chosen, profile, token);
        if (ok) return;
      }
    }

    // Primary Guaranteed Engine: Server `/api/tts/vi` MP3 + Web Audio Male/Female Boardroom PA Engine!
    const okMp3 = await this.playViaServerMp3(item, profile, token);
    if (okMp3) return;

    // Fallback: any native vi-VN voice (NEVER English!)
    const fallbackVi = this.getBrowserVietnameseVoices()[0];
    if (fallbackVi) {
      const ok = await this.playViaBrowserVi(item.text, fallbackVi, profile, token);
      if (ok) return;
    }

    // Honest error notice + subtitle pace if completely offline
    this.state.lastError = 'Không kết nối được dịch vụ giọng nói tiếng Việt (/api/tts/vi). Kiểm tra mạng hoặc bật lại backend.';
    this.state.isSpeaking = true;
    this.emit();
    await this.sleepPausable(estMs, token);
  }

  private async playViaServerMp3(
    item: MeetingScriptItem,
    profile: VocalProfile,
    token: number
  ): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceGain) return false;

    this.state.isBuffering = true;
    this.emit();

    const buffer = await this.prefetchBuffer(item);
    if (token !== this.playToken) return false;

    this.state.isBuffering = false;
    if (!buffer) {
      this.emit();
      return false;
    }

    if (!(await this.waitIfPaused(token))) return false;

    // Handle browser autoplay policy honestly!
    if (ctx.state === 'suspended' && !this.state.isPaused) {
      await ctx.resume().catch(() => undefined);
    }
    if (ctx.state !== 'running' && !this.state.isPaused) {
      this.state.autoplayBlocked = true;
      this.state.isPaused = true;
      this.state.lastError = 'Trình duyệt đang chặn tự động phát âm thanh. Hãy nhấn nút "BẬT ÂM THANH / CHO PHÉP PHÁT GIỌNG NÓI".';
      this.emit();
      if (!(await this.waitIfPaused(token))) return false;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => undefined);
      }
      this.state.autoplayBlocked = (ctx.state as string) !== 'running';
      this.state.lastError = '';
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // If Azure Neural already supplied true native male voice, keep pitch neutral (0 detune)!
    const isNativeNeural = this.state.engineLabel.includes('Azure Neural');
    const playbackRate = (isNativeNeural ? 1.0 : profile.baseRate) * this.state.speed;
    const detuneCents = isNativeNeural ? 0 : profile.detuneCents;
    source.playbackRate.value = playbackRate;
    source.detune.value = detuneCents;

    // 3-band Vocal Formant & Boardroom PA EQ chain
    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowshelf';
    lowFilter.frequency.value = profile.lowFreq;
    lowFilter.gain.value = isNativeNeural ? 1.5 : profile.lowGain;

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.value = profile.midFreq;
    midFilter.Q.value = 1.15;
    midFilter.gain.value = profile.midGain;

    const highFilter = ctx.createBiquadFilter();
    highFilter.type = 'highshelf';
    highFilter.frequency.value = profile.highFreq;
    highFilter.gain.value = profile.highGain;

    // Subtle conference-room PA early reflection (zero muddy reverb!)
    const dryGain = ctx.createGain();
    dryGain.gain.value = 1.0;

    const delayNode = ctx.createDelay(0.12);
    delayNode.delayTime.value = 0.042;
    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'lowpass';
    wetFilter.frequency.value = 2800;
    const wetGain = ctx.createGain();
    wetGain.gain.value = profile.paEchoGain;

    source.connect(lowFilter);
    lowFilter.connect(midFilter);
    midFilter.connect(highFilter);
    highFilter.connect(dryGain);
    dryGain.connect(this.voiceGain);

    highFilter.connect(delayNode);
    delayNode.connect(wetFilter);
    wetFilter.connect(wetGain);
    wetGain.connect(this.voiceGain);

    this.activeSource = source;
    this.activeNodes = [source, lowFilter, midFilter, highFilter, dryGain, delayNode, wetFilter, wetGain];

    const effectiveSpeed = playbackRate * Math.pow(2, detuneCents / 1200);
    this.segStartCtxTime = ctx.currentTime;
    this.segExpectedDuration = Math.max(0.5, buffer.duration / Math.max(0.4, effectiveSpeed));

    this.state.isSpeaking = true;
    this.state.lastError = '';
    this.emit();

    // Real-time progress ticker synchronized strictly to AudioContext clock (pauses automatically on ctx.suspend()!)
    if (this.progressTimer !== null) window.clearInterval(this.progressTimer);
    this.progressTimer = window.setInterval(() => {
      if (token !== this.playToken || !this.ctx) return;
      const elapsed = Math.max(0, this.ctx.currentTime - this.segStartCtxTime);
      const frac = Math.min(0.99, elapsed / this.segExpectedDuration);
      this.state.itemProgress = frac;
      if (this.state.currentIndex >= 0) {
        this.state.overallProgress = (this.state.currentIndex + frac) / COMPANY_MEETING_SCRIPT.length;
      }
      this.emit();
    }, 100);

    await new Promise<void>((resolve) => {
      source.onended = () => {
        if (this.progressTimer !== null) {
          window.clearInterval(this.progressTimer);
          this.progressTimer = null;
        }
        if (this.activeSource === source) this.activeSource = null;
        for (const n of this.activeNodes) {
          try {
            n.disconnect();
          } catch {
            // ignore
          }
        }
        this.activeNodes = [];
        resolve();
      };
      source.start(0);
    });

    return token === this.playToken;
  }

  private playViaBrowserVi(
    text: string,
    voice: SpeechSynthesisVoice,
    profile: VocalProfile,
    token: number
  ): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = 'vi-VN';
        u.pitch = profile.browserPitch;
        u.rate = profile.browserRate * this.state.speed;
        u.volume = this.state.muted ? 0 : this.state.volume;
        this.state.isSpeaking = true;
        this.state.engineLabel = `Giọng Trình duyệt (${voice.name})`;
        this.emit();
        u.onend = () => resolve(token === this.playToken);
        u.onerror = () => resolve(false);
        window.speechSynthesis.speak(u);
      } catch {
        resolve(false);
      }
    });
  }

  // =========================================================================
  // SUBTLE REALISTIC BOARDROOM AMBIENT SFX (Web Audio API — zero lag!)
  // =========================================================================

  /** Dignified boardroom chime when meeting starts or concludes */
  public playMeetingChime(kind: 'start' | 'end') {
    if (this.state.muted || !this.state.ambientEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const freqs = kind === 'start' ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.14);
      g.gain.setValueAtTime(0.0001, now + idx * 0.14);
      g.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.65);
      osc.connect(g);
      g.connect(this.ambientGain!);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.7);
    });
  }

  /** Soft authentic conference-room microphone activation cue before Chairman speaks */
  public playMicCue() {
    if (this.state.muted || !this.state.ambientEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    // Soft low gooseneck mic tap
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(55, now + 0.06);
    tg.gain.setValueAtTime(0.14, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    thump.connect(tg);
    tg.connect(this.ambientGain);
    thump.start(now);
    thump.stop(now + 0.08);

    // Subtle crisp PA ready ping
    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1046.5, now + 0.08);
    pg.gain.setValueAtTime(0.055, now + 0.08);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    ping.connect(pg);
    pg.connect(this.ambientGain);
    ping.start(now + 0.08);
    ping.stop(now + 0.25);
  }

  /** Soft carpet/wood footstep sound while staff walk into the boardroom */
  public playFootstep(intensity = 0.7) {
    if (this.state.muted || !this.state.ambientEnabled || this.state.isSpeaking) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.22));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340 + Math.random() * 140;

    const g = ctx.createGain();
    g.gain.value = 0.14 * intensity;

    src.connect(lp);
    lp.connect(g);
    g.connect(this.ambientGain);
    src.start(now);
  }

  /** Soft chair pull & seat settle sound as staff take their seats */
  public playChairSlide(intensity = 0.7) {
    if (this.state.muted || !this.state.ambientEnabled || this.state.isSpeaking) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.22), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.7;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520 + Math.random() * 180, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.2);
    bp.Q.value = 3.2;

    const g = ctx.createGain();
    g.gain.value = 0.12 * intensity;

    src.connect(bp);
    bp.connect(g);
    g.connect(this.ambientGain);
    src.start(now);
  }

  /** Very gentle low-volume pre-meeting room murmur (auto-fades to 0 once meeting/speech starts!) */
  public setPreMeetingMurmur(enabled: boolean) {
    if (!enabled || this.state.muted || !this.state.ambientEnabled) {
      if (this.murmurGain && this.ctx) {
        this.murmurGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
      }
      if (this.murmurSource) {
        const src = this.murmurSource;
        this.murmurSource = null;
        setTimeout(() => {
          try {
            src.stop();
            src.disconnect();
          } catch {
            // ignore
          }
        }, 420);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;
    if (this.murmurSource) return; // already running softly

    // 3-second seamless soft speech-band filtered room tone
    const len = Math.floor(ctx.sampleRate * 3.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const mod = 0.55 + 0.45 * Math.sin(t * 2.1) * Math.cos(t * 3.7);
      const white = Math.random() * 2 - 1;
      smooth = smooth * 0.86 + white * 0.14;
      data[i] = smooth * mod;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 460;
    bp.Q.value = 1.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.065, ctx.currentTime + 0.7);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.ambientGain);
    src.start();

    this.murmurSource = src;
    this.murmurGain = g;
  }
}

export const meetingAudioEngine = new MeetingAudioEngineImpl();
