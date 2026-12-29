import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  RotateCcw,
  SkipForward,
  Save,
  Users,
  X,
  AlertTriangle,
  Sparkles,
  FileText,
  Radio,
  CheckCircle2,
  AudioLines
} from 'lucide-react';
import { api } from '../api';
import { Employee, Meeting } from '../types';
import { EmployeeNavState, MeetingPhase } from './three/EmployeeNavigation';
import { createVietnameseRecognition, isVoiceRecognitionSupported } from '../utils/VoiceRecognition';
import {
  MeetingAudioSnapshot,
  meetingAudioEngine,
  MeetingVoiceRole
} from '../utils/MeetingAudioEngine';

interface CompanyMeetingPanelProps {
  open: boolean;
  meeting: Meeting | null;
  employees: Employee[];
  phase: MeetingPhase;
  navStates: Record<string, EmployeeNavState>;
  speakingEmployeeId: string | null;
  onSetPhase: (phase: MeetingPhase) => void;
  onSetSpeakingEmployee: (empId: string | null) => void;
  onSetChairmanSpeaking: (speaking: boolean) => void;
  onEndMeeting: (notes: string, minutes: string) => Promise<void>;
  onClose: () => void;
  onRefresh: () => void;
}

const CALL_TARGETS: Array<{
  label: string;
  empId: string;
  deptKey: string;
  voiceRole: MeetingVoiceRole;
}> = [
  { label: 'Phó Chủ tịch Đỗ Chí Hiếu', empId: 'emp-vice-chairman', deptKey: 'EXEC', voiceRole: 'vice_male' },
  { label: 'Nhà máy EV', empId: 'emp-03', deptKey: 'PROD', voiceRole: 'prod_male' },
  { label: 'Kỹ thuật & R&D', empId: 'emp-06', deptKey: 'R&D', voiceRole: 'tech_male' },
  { label: 'Kinh doanh', empId: 'emp-10', deptKey: 'SALES', voiceRole: 'sales_bright' },
  { label: 'Marketing', empId: 'emp-11', deptKey: 'MKT', voiceRole: 'staff_response' },
  { label: 'Tài chính', empId: 'emp-12', deptKey: 'FIN', voiceRole: 'vice_male' },
  { label: 'Nhân sự', empId: 'emp-13', deptKey: 'HR', voiceRole: 'staff_response' },
  { label: 'CNTT', empId: 'emp-14', deptKey: 'IT', voiceRole: 'tech_male' },
  { label: 'CSKH', empId: 'emp-15', deptKey: 'CS', voiceRole: 'sales_bright' }
];

const AGENDA_STEPS = [
  { num: 1, label: '1. Chủ tịch khai mạc' },
  { num: 2, label: '2. Phó Chủ tịch' },
  { num: 3, label: '3. Kinh doanh' },
  { num: 4, label: '4. Sản xuất' },
  { num: 5, label: '5. Kỹ thuật' },
  { num: 6, label: '6. Chủ tịch kết luận' },
  { num: 7, label: '7. Kết thúc họp' }
];

export const CompanyMeetingPanel: React.FC<CompanyMeetingPanelProps> = ({
  open,
  meeting,
  employees,
  phase,
  navStates,
  speakingEmployeeId,
  onSetPhase,
  onSetSpeakingEmployee,
  onSetChairmanSpeaking,
  onEndMeeting,
  onClose,
  onRefresh
}) => {
  const [audio, setAudio] = useState<MeetingAudioSnapshot>(meetingAudioEngine.state);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [notes, setNotes] = useState('');
  const [minutes, setMinutes] = useState('');
  const [speechNotice, setSpeechNotice] = useState('');
  const [showLog, setShowLog] = useState(false);
  const [showParticipants, setShowParticipants] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [agendaCompleted, setAgendaCompleted] = useState(false);

  const recRef = useRef<{ start: () => boolean; stop: () => void } | null>(null);
  const prevArrivedRef = useRef(0);
  const autoStartedMeetingIdRef = useRef<string | null>(null);
  const notesRef = useRef(notes);
  const minutesRef = useRef(minutes);
  notesRef.current = notes;
  minutesRef.current = minutes;

  // Subscribe to MeetingAudioEngine real-time state & progress
  useEffect(() => {
    return meetingAudioEngine.subscribe((snap) => setAudio(snap));
  }, []);

  // Load meeting notes when meeting record opens
  useEffect(() => {
    if (meeting) {
      setNotes(meeting.notes || '');
      setMinutes(meeting.minutes || '');
      setAgendaCompleted(false);
    }
  }, [meeting?.id]);

  // Synchronize 3D speaking character & Chairman standing/gesturing animation with live voice playback!
  useEffect(() => {
    if (!open || phase === 'idle' || phase === 'returning') {
      onSetSpeakingEmployee(null);
      onSetChairmanSpeaking(false);
      return;
    }
    if (audio.currentItem && (audio.isSpeaking || audio.isBuffering) && !audio.isPaused) {
      onSetSpeakingEmployee(audio.currentItem.employeeId);
      onSetChairmanSpeaking(Boolean(audio.currentItem.isChairman));
    } else if (!listening) {
      onSetSpeakingEmployee(null);
      onSetChairmanSpeaking(false);
    }
  }, [
    open,
    phase,
    audio.currentItem?.id,
    audio.isSpeaking,
    audio.isBuffering,
    audio.isPaused,
    listening
  ]);

  // Cleanly stop all meeting voices & ambient sounds when closing panel or leaving meeting!
  useEffect(() => {
    if (!open || phase === 'idle') {
      meetingAudioEngine.stopAll(false);
      prevArrivedRef.current = 0;
      autoStartedMeetingIdRef.current = null;
    }
  }, [open, phase]);

  useEffect(() => {
    return () => {
      meetingAudioEngine.stopAll(false);
    };
  }, []);

  const arrivedCount = employees.filter((e) => {
    const st = navStates[e.id];
    return st === 'seated' || st === 'presenting';
  }).length;

  const walkingCount = employees.filter((e) => {
    const st = navStates[e.id];
    return st === 'walking' || st === 'elevator';
  }).length;

  const chairmanSeated =
    navStates['emp-chairman'] === 'seated' || navStates['emp-chairman'] === 'presenting';

  // Ambient footsteps & soft pre-meeting chatter ONLY while employees are walking & settling!
  useEffect(() => {
    if (!open) return;

    if (phase === 'summoning') {
      meetingAudioEngine.setPreMeetingMurmur(true);
      const stepTimer = window.setInterval(() => {
        if (walkingCount > 0) {
          meetingAudioEngine.playFootstep(0.55 + Math.random() * 0.25);
        }
      }, 420);
      return () => {
        window.clearInterval(stepTimer);
      };
    }

    if (phase === 'returning') {
      meetingAudioEngine.setPreMeetingMurmur(false);
      const stepTimer = window.setInterval(() => {
        if (walkingCount > 0) {
          meetingAudioEngine.playFootstep(0.45);
        }
      }, 480);
      return () => window.clearInterval(stepTimer);
    }

    // Quiet room during ongoing speech!
    meetingAudioEngine.setPreMeetingMurmur(false);
    return undefined;
  }, [open, phase, walkingCount > 0]);

  // Subtle chair-slide sound as employees sit down during summoning
  useEffect(() => {
    if (!open || phase !== 'summoning') {
      prevArrivedRef.current = arrivedCount;
      return;
    }
    if (arrivedCount > prevArrivedRef.current) {
      if (arrivedCount % 3 === 1 || arrivedCount === employees.length) {
        meetingAudioEngine.playChairSlide(0.6);
      }
    }
    prevArrivedRef.current = arrivedCount;
  }, [open, phase, arrivedCount, employees.length]);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3400);
  };

  const beginOfficialMeetingSpeech = async (startIdx = 0) => {
    await meetingAudioEngine.unlock();
    setAgendaCompleted(false);
    onSetPhase('ongoing');
    meetingAudioEngine.startAgenda(startIdx, () => {
      setAgendaCompleted(true);
      flash('Đã hoàn tất toàn bộ 7 bước cuộc họp! Đang ghi biên bản & kết thúc họp...');
      setTimeout(() => {
        handleEndMeetingFlow();
      }, 1800);
    });
    if (startIdx === 0) {
      flash('Chủ tịch Nguyễn Anh Tuấn đang khai mạc cuộc họp bằng giọng nam tiếng Việt!');
    }
  };

  // AUTO-START official meeting as soon as all employees & Chairman are seated in the Boardroom!
  useEffect(() => {
    if (!open || phase !== 'summoning' || employees.length === 0) return;
    const meetKey = meeting?.id || 'live-meeting';
    if (autoStartedMeetingIdRef.current === meetKey) return;

    const settledEnough =
      chairmanSeated && arrivedCount >= Math.max(1, employees.length - 1);
    if (settledEnough) {
      autoStartedMeetingIdRef.current = meetKey;
      const timer = window.setTimeout(() => {
        beginOfficialMeetingSpeech(0);
      }, 900);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open, phase, arrivedCount, employees.length, chairmanSeated, meeting?.id]);

  // Record spoken lines cleanly into meeting notes log
  useEffect(() => {
    if (!audio.currentItem || !audio.isSpeaking) return;
    const entry = `[${audio.currentItem.speakerName} - ${audio.currentItem.speakerRole}]: ${audio.currentItem.text}`;
    setNotes((prev) => (prev.includes(audio.currentItem!.text.slice(0, 40)) ? prev : `${prev ? prev + '\n' : ''}${entry}`));
  }, [audio.currentItem?.id, audio.isSpeaking]);

  if (!open) return null;

  const handleEndMeetingFlow = async () => {
    recRef.current?.stop();
    setListening(false);
    meetingAudioEngine.stopAll(true);
    const finalNotes =
      notesRef.current ||
      'Cuộc họp toàn thể NGUYỄN ANH TUẤN MOTORS đã hoàn tất với đầy đủ phát biểu của Chủ tịch Nguyễn Anh Tuấn, Phó Chủ tịch Đỗ Chí Hiếu và đại diện các phòng ban.';
    const finalMinutes =
      minutesRef.current ||
      'Thống nhất nâng cao chất lượng xuất xưởng nhà máy EV, chuẩn hóa chăm sóc khách hàng VIP showroom và tối ưu phần mềm pin BMS / hạ tầng trạm sạc DC.';
    await onEndMeeting(finalNotes, finalMinutes);
  };

  const handlePauseOrResume = async () => {
    await meetingAudioEngine.unlock();
    if (audio.isPaused || audio.autoplayBlocked) {
      await meetingAudioEngine.resume();
      onSetPhase('ongoing');
      flash('Đã tiếp tục phát biểu đúng vị trí đang tạm dừng.');
    } else if (audio.active || audio.adHocActive) {
      meetingAudioEngine.pause();
      onSetPhase('paused');
      flash('Đã tạm dừng phát biểu.');
    } else {
      await beginOfficialMeetingSpeech(0);
    }
  };

  const handleReplay = async () => {
    await meetingAudioEngine.unlock();
    onSetPhase('ongoing');
    meetingAudioEngine.replayCurrent();
    flash('Đang phát lại đoạn phát biểu hiện tại.');
  };

  const handleSkip = async () => {
    await meetingAudioEngine.unlock();
    if (!audio.active) {
      await beginOfficialMeetingSpeech(0);
      return;
    }
    onSetPhase('ongoing');
    meetingAudioEngine.skipCurrent();
    flash('Đã chuyển sang đoạn thoại tiếp theo.');
  };

  const callDepartmentReport = async (target: (typeof CALL_TARGETS)[number]) => {
    await meetingAudioEngine.unlock();
    onSetPhase('ongoing');
    try {
      const res = await api.requestDepartmentReport(meeting?.id || 'live', {
        employeeId: target.empId,
        deptKey: target.deptKey
      });
      const speakerName = res.employee?.name || target.label;
      const speakerRole = res.employee?.role || target.label;
      flash(`${speakerName} đang đứng lên báo cáo!`);
      await meetingAudioEngine.speakAdHoc({
        employeeId: target.empId,
        speakerName,
        speakerRole,
        text: res.report,
        voiceRole: target.voiceRole,
        serverVoiceKey: target.voiceRole === 'sales_bright' ? 'female_clear' : 'male_exec'
      });
    } catch {
      flash('Không tải được báo cáo phòng ban.');
    }
  };

  const handleConfirmChairmanSpeech = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    await meetingAudioEngine.unlock();
    setPendingTranscript('');
    setInterimText('');
    onSetPhase('ongoing');

    const lower = clean.toLowerCase();
    const matched = CALL_TARGETS.find(
      (t) =>
        lower.includes(t.label.toLowerCase()) ||
        (t.deptKey === 'EXEC' && (lower.includes('phó chủ tịch') || lower.includes('chí hiếu'))) ||
        (t.deptKey === 'PROD' && lower.includes('sản xuất')) ||
        (t.deptKey === 'R&D' && lower.includes('kỹ thuật'))
    );
    if (matched) {
      await callDepartmentReport(matched);
      return;
    }

    if (lower.includes('kết thúc họp') || lower.includes('tan họp')) {
      await handleEndMeetingFlow();
      return;
    }

    if (meeting?.id) {
      await api.updateMeeting(meeting.id, { notes: `${notes ? notes + '\n' : ''}[Chủ tịch]: ${clean}` });
      onRefresh();
    }

    await meetingAudioEngine.speakAdHoc({
      employeeId: 'emp-chairman',
      speakerName: 'Nguyễn Anh Tuấn',
      speakerRole: 'Chủ tịch Tập đoàn',
      text: clean,
      voiceRole: 'chairman_male',
      serverVoiceKey: 'male_leader',
      isChairman: true
    });
    flash('Chủ tịch đã hoàn tất phát biểu.');
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      onSetChairmanSpeaking(false);
      return;
    }
    if (!isVoiceRecognitionSupported()) {
      setSpeechNotice('Trình duyệt chưa hỗ trợ thu micro Web Speech API (hãy dùng Chrome / Edge hoặc nhập lời phát biểu bên dưới).');
      return;
    }
    meetingAudioEngine.pause();
    setSpeechNotice('');
    const controller = createVietnameseRecognition({
      continuous: false,
      onInterim: (t) => setInterimText(t),
      onFinal: (t) => {
        setInterimText('');
        setPendingTranscript(t);
        setListening(false);
      },
      onStateChange: (on) => {
        setListening(on);
        onSetChairmanSpeaking(on);
      },
      onError: (err) => setSpeechNotice(err)
    });
    recRef.current = controller;
    controller.start();
  };

  const handleSaveNotes = async () => {
    if (!meeting?.id) return;
    await api.updateMeeting(meeting.id, { notes, minutes });
    flash('Đã lưu biên bản cuộc họp vào cơ sở dữ liệu SQLite.');
    onRefresh();
  };

  const phaseBadge: Record<MeetingPhase, { text: string; cls: string }> = {
    idle: { text: 'Chưa bắt đầu', cls: 'bg-slate-600' },
    summoning: { text: 'Nhân viên đang vào phòng họp...', cls: 'bg-amber-600 animate-pulse' },
    ongoing: { text: 'Đang họp chính thức', cls: 'bg-emerald-600' },
    paused: { text: 'Đang tạm dừng phát biểu', cls: 'bg-orange-600' },
    returning: { text: 'Nhân viên đang về vị trí...', cls: 'bg-sky-600 animate-pulse' }
  };

  const currentStepNum = agendaCompleted
    ? 7
    : audio.currentItem?.stepNumber || (phase === 'ongoing' ? 1 : 0);

  return (
    <>
      {/* ================================================================= */}
      {/* FLOATING SYNCHRONIZED VIETNAMESE SUBTITLE BAR (Bottom-Center 3D!) */}
      {/* ================================================================= */}
      {(audio.currentItem || audio.autoplayBlocked || phase === 'summoning') && (
        <div className="pointer-events-auto fixed bottom-5 left-1/2 z-40 w-[680px] max-w-[calc(100vw-420px)] -translate-x-1/2 rounded-2xl border border-cyan-400/50 bg-[#071226]/92 px-5 py-3.5 text-white shadow-2xl backdrop-blur-xl">
          {audio.autoplayBlocked ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-amber-200">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
                <span>
                  Trình duyệt đang chặn tự động phát loa. Hãy nhấn nút bên cạnh để kích hoạt giọng nói tiếng Việt!
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await meetingAudioEngine.unlock();
                  await meetingAudioEngine.resume();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-3.5 py-2 text-xs font-extrabold text-[#071226] shadow-lg transition hover:brightness-110"
              >
                <Volume2 className="h-4 w-4" /> BẬT ÂM THANH / CHO PHÉP PHÁT GIỌNG NÓI
              </button>
            </div>
          ) : audio.currentItem ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      audio.currentItem.isChairman
                        ? 'bg-[#D4AF37] text-[#071226]'
                        : 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    }`}
                  >
                    <AudioLines className={`h-3.5 w-3.5 ${audio.isSpeaking && !audio.isPaused ? 'animate-pulse' : ''}`} />
                    {audio.currentItem.isChairman ? '👑 ' : ''}
                    {audio.currentItem.speakerName}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-300">
                    {audio.currentItem.speakerRole}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold">
                  {audio.isBuffering && <span className="text-amber-300 animate-pulse">Đang tải giọng tiếng Việt...</span>}
                  {audio.isPaused && <span className="text-orange-300">⏸ ĐÃ TẠM DỪNG</span>}
                  {!audio.isPaused && !audio.isBuffering && audio.isSpeaking && (
                    <span className="text-emerald-300">
                      {audio.muted ? '🔇 Đang tắt loa (Phụ đề)' : '🔊 Đang phát qua loa'}
                    </span>
                  )}
                  {audio.currentIndex >= 0 && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-200">
                      {audio.currentIndex + 1}/{audio.totalItems}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-[13px] leading-relaxed font-medium text-slate-50">
                “{audio.currentItem.text}”
              </p>

              {/* Smooth Real-Time Speech Segment Progress Bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-[#D4AF37] transition-all duration-100"
                  style={{ width: `${Math.round(audio.itemProgress * 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-amber-200">
                <Users className="h-4 w-4 text-amber-400 animate-pulse" />
                <span>
                  Chủ tịch Nguyễn Anh Tuấn, Phó Chủ tịch Đỗ Chí Hiếu và {employees.length} nhân sự đang di chuyển vào phòng họp ({arrivedCount}/{employees.length} đã ngồi ổn định). Cuộc họp sẽ tự động khai mạc khi mọi người ổn định chỗ ngồi!
                </span>
              </div>
              <button
                type="button"
                onClick={() => beginOfficialMeetingSpeech(0)}
                className="shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                Bắt đầu ngay
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* RIGHT DARK-LUXURY MEETING AUDIO & AGENDA CONTROL PANEL            */}
      {/* ================================================================= */}
      <div className="fixed right-4 top-16 bottom-4 z-40 flex w-[388px] max-w-[94vw] flex-col overflow-hidden rounded-3xl border border-[#D4AF37]/80 bg-[#071022]/96 text-white shadow-2xl backdrop-blur-md">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#0B1F3A] to-[#0F3D3E] px-4 py-3">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#22D3EE]">
              <Users className="h-3.5 w-3.5" /> Họp tất cả nhân viên · Giọng nói Tiếng Việt
            </div>
            <h3 className="text-sm font-extrabold text-[#FDE68A]">
              {meeting?.title || 'Họp toàn thể NGUYỄN ANH TUẤN MOTORS'}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
              <span className={`rounded-full px-2 py-0.5 font-bold ${phaseBadge[phase].cls}`}>
                {phaseBadge[phase].text}
              </span>
              <span className="font-bold text-slate-200">
                {arrivedCount}/{employees.length} đã ngồi
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              meetingAudioEngine.stopAll(false);
              onClose();
            }}
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
            title="Đóng bảng và dừng âm thanh phòng họp"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
          {/* Autoplay Blocked High-Priority Unlock Callout */}
          {audio.autoplayBlocked && (
            <button
              type="button"
              onClick={async () => {
                await meetingAudioEngine.unlock();
                await meetingAudioEngine.resume();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-500 to-yellow-400 py-2.5 text-xs font-extrabold text-[#071022] shadow-lg animate-pulse"
            >
              <Volume2 className="h-4 w-4" /> CHO PHÉP PHÁT GIỌNG NÓI (BẬT ÂM THANH)
            </button>
          )}

          {/* MAIN MEETING AUDIO CONTROL SUITE (ALL 6 REQUIRED CONTROLS!) */}
          <div className="rounded-2xl border border-cyan-500/45 bg-gradient-to-b from-cyan-950/35 to-white/5 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#22D3EE]">
                <Radio className="h-3.5 w-3.5" /> Bảng điều khiển cuộc họp & giọng nói
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                {Math.round(audio.overallProgress * 100)}%
              </span>
            </div>

            {/* Overall Meeting Progress Bar */}
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-[#D4AF37] transition-all duration-150"
                  style={{ width: `${Math.round(audio.overallProgress * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-300">
                <span>{audio.currentItem ? audio.currentItem.stepTitle : 'Sẵn sàng khai mạc'}</span>
                <span>{audio.engineLabel}</span>
              </div>
            </div>

            {/* Row 1: BẮT ĐẦU CUỘC HỌP | TẠM DỪNG / TIẾP TỤC | KẾT THÚC CUỘC HỌP */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => beginOfficialMeetingSpeech(0)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 px-1.5 text-[10px] font-extrabold text-white shadow hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5 shrink-0" /> Bắt đầu họp
              </button>
              <button
                type="button"
                onClick={handlePauseOrResume}
                disabled={!audio.active && !audio.adHocActive}
                className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 px-1.5 text-[10px] font-extrabold shadow transition ${
                  audio.isPaused
                    ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    : 'bg-amber-600 text-white hover:bg-amber-500'
                } disabled:opacity-45`}
              >
                {audio.isPaused ? <Play className="h-3.5 w-3.5 shrink-0" /> : <Pause className="h-3.5 w-3.5 shrink-0" />}
                {audio.isPaused ? 'Tiếp tục' : 'Tạm dừng'}
              </button>
              <button
                type="button"
                onClick={handleEndMeetingFlow}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 py-2 px-1.5 text-[10px] font-extrabold text-white shadow hover:bg-rose-500"
              >
                <Square className="h-3.5 w-3.5 shrink-0" /> Kết thúc
              </button>
            </div>

            {/* Row 2: PHÁT LẠI | BỎ QUA ĐOẠN THOẠI | BẬT/TẮT ÂM THANH */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/10 py-1.5 px-1.5 text-[10px] font-bold hover:border-cyan-400 hover:bg-white/15"
              >
                <RotateCcw className="h-3 w-3 shrink-0 text-cyan-300" /> Phát lại
              </button>
              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/10 py-1.5 px-1.5 text-[10px] font-bold hover:border-cyan-400 hover:bg-white/15"
              >
                <SkipForward className="h-3 w-3 shrink-0 text-amber-300" /> Bỏ qua đoạn
              </button>
              <button
                type="button"
                onClick={() => {
                  meetingAudioEngine.unlock();
                  meetingAudioEngine.setMuted(!audio.muted);
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border py-1.5 px-1.5 text-[10px] font-bold ${
                  audio.muted
                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                    : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                }`}
              >
                {audio.muted ? <VolumeX className="h-3 w-3 shrink-0" /> : <Volume2 className="h-3 w-3 shrink-0" />}
                {audio.muted ? 'Đã tắt loa' : 'Âm thanh: Bật'}
              </button>
            </div>

            {/* Volume, Speed, Ambient Sound & Voice Mode Controls */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 text-[10px] text-slate-300">
              <label className="space-y-0.5">
                <div className="flex justify-between">
                  <span>🔊 Âm lượng loa</span>
                  <span className="font-bold text-amber-300">{Math.round(audio.volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audio.volume}
                  onChange={(e) => {
                    meetingAudioEngine.unlock();
                    meetingAudioEngine.setVolume(Number(e.target.value));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>
              <label className="space-y-0.5">
                <div className="flex justify-between">
                  <span>⚡ Tốc độ nói</span>
                  <span className="font-bold text-cyan-300">{audio.speed.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.85"
                  max="1.25"
                  step="0.05"
                  value={audio.speed}
                  onChange={(e) => meetingAudioEngine.setSpeed(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px]">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-200">
                <input
                  type="checkbox"
                  checked={audio.ambientEnabled}
                  onChange={(e) => meetingAudioEngine.setAmbientEnabled(e.target.checked)}
                  className="accent-cyan-400"
                />
                Âm thanh phòng họp (bước chân, ghế, micro)
              </label>
              {audio.browserViCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    meetingAudioEngine.setVoiceMode(
                      audio.voiceMode === 'server_mp3' ? 'browser_vi' : 'server_mp3'
                    )
                  }
                  className="rounded-lg border border-white/20 bg-white/10 px-2 py-0.5 text-[9px] font-bold text-cyan-200 hover:border-cyan-400"
                  title="Chuyển giữa giọng MP3 máy chủ và giọng vi-VN trình duyệt"
                >
                  {audio.voiceMode === 'server_mp3' ? 'Dùng MP3 Máy chủ' : `Trình duyệt (${audio.browserViCount})`}
                </button>
              )}
            </div>

            {(audio.lastError || speechNotice) && (
              <div className="flex items-start gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 p-2 text-[10px] text-amber-200">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{audio.lastError || speechNotice}</span>
              </div>
            )}
          </div>

          {statusMsg && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-bold text-emerald-200">
              {statusMsg}
            </div>
          )}

          {/* 7-STEP INTERACTIVE MEETING AGENDA */}
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-white/5 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#FDE68A]">
              <span>📋 Trình tự cuộc họp 7 bước</span>
              <span className="text-[10px] font-normal text-slate-300">Nhấn để chuyển nhanh</span>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {AGENDA_STEPS.map((st) => {
                const isCurrent = currentStepNum === st.num;
                const isDone = currentStepNum > st.num;
                return (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => {
                      if (st.num === 7) {
                        handleEndMeetingFlow();
                      } else {
                        meetingAudioEngine.unlock();
                        onSetPhase('ongoing');
                        meetingAudioEngine.jumpToStep(st.num);
                      }
                    }}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
                      isCurrent
                        ? 'border-cyan-400 bg-cyan-500/25 text-white shadow'
                        : isDone
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-[#D4AF37]/60 hover:text-white'
                    }`}
                  >
                    <span>{st.label}</span>
                    {isCurrent ? (
                      <span className="rounded-full bg-cyan-400 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                        ĐANG DIỄN RA
                      </span>
                    ) : isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CALL DEPARTMENT HEADS LIVE + CHAIRMAN MICROPHONE / TEXT INPUT */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#FDE68A]">
                <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" /> Gọi báo cáo trực tiếp & Chủ tịch phát biểu
              </span>
              <button
                type="button"
                onClick={toggleMic}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                  listening ? 'bg-rose-600 text-white animate-pulse' : 'bg-[#22D3EE] text-[#071022]'
                }`}
              >
                {listening ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                {listening ? 'Dừng mic' : 'Mic Chủ tịch'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CALL_TARGETS.map((t) => {
                const active = speakingEmployeeId === t.empId;
                return (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => callDepartmentReport(t)}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-600 text-white'
                        : 'border-white/15 bg-white/10 text-slate-100 hover:border-[#D4AF37]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {(interimText || pendingTranscript) && (
              <div className="space-y-1.5 rounded-xl border border-white/15 bg-[#0B1730] p-2">
                <div className="text-[10px] font-bold text-cyan-300">Nội dung nhận diện giọng Chủ tịch:</div>
                <textarea
                  value={pendingTranscript || interimText}
                  onChange={(e) => setPendingTranscript(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg bg-white/10 p-1.5 text-[11px] text-white outline-none"
                />
                {pendingTranscript && (
                  <button
                    type="button"
                    onClick={() => handleConfirmChairmanSpeech(pendingTranscript)}
                    className="w-full rounded-lg bg-[#D4AF37] py-1 text-[11px] font-bold text-[#0B1730]"
                  >
                    Phát biểu bằng giọng Chủ tịch
                  </button>
                )}
              </div>
            )}

            <input
              placeholder="Nhập lời Chủ tịch muốn phát biểu (nhấn Enter để đọc ngay)..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                  handleConfirmChairmanSpeech(e.currentTarget.value);
                  e.currentTarget.value = '';
                }
              }}
              className="w-full rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] text-white placeholder-slate-400 outline-none focus:border-cyan-400"
            />
          </div>

          {/* Meeting Minutes & SQLite Save */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 space-y-1.5">
            <button
              type="button"
              onClick={() => setShowLog((v) => !v)}
              className="flex w-full items-center justify-between text-[11px] font-bold text-slate-200"
            >
              <span className="inline-flex items-center gap-1">
                <FileText className="h-3.5 w-3.5 text-cyan-300" /> Biên bản & Nội dung phát biểu
              </span>
              <span className="text-[10px] text-cyan-300">{showLog ? 'Thu gọn' : 'Mở rộng'}</span>
            </button>
            {showLog && (
              <>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Biên bản phát biểu tự động ghi nhận..."
                  className="w-full rounded-xl border border-white/15 bg-white/10 p-2 text-[11px] text-white outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] py-1.5 text-[11px] font-extrabold text-[#0B1730]"
                >
                  <Save className="h-3.5 w-3.5" /> Lưu biên bản vào SQLite
                </button>
              </>
            )}
          </div>

          {/* Live Participant Arrival Table */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 space-y-1.5">
            <button
              type="button"
              onClick={() => setShowParticipants((v) => !v)}
              className="flex w-full items-center justify-between text-[11px] font-bold text-slate-200"
            >
              <span>Danh sách tham dự ({arrivedCount}/{employees.length} đã ngồi)</span>
              <span className="text-[10px] text-cyan-300">{showParticipants ? 'Thu gọn' : 'Xem'}</span>
            </button>
            {showParticipants && (
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {employees.map((e) => {
                  const st = navStates[e.id] || 'at_desk';
                  const isSpk = speakingEmployeeId === e.id;
                  const label =
                    isSpk || st === 'presenting'
                      ? '🎙 Đang phát biểu'
                      : st === 'seated'
                      ? phase === 'ongoing'
                        ? 'Đang lắng nghe'
                        : 'Đã vào ghế'
                      : st === 'elevator'
                      ? 'Thang máy → T2'
                      : st === 'walking'
                      ? 'Đang di chuyển'
                      : 'Tại vị trí';
                  const cls =
                    isSpk || st === 'presenting'
                      ? 'bg-cyan-500/35 text-cyan-100'
                      : st === 'seated'
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : st === 'walking' || st === 'elevator'
                      ? 'bg-amber-500/25 text-amber-200'
                      : 'bg-white/10 text-slate-300';
                  return (
                    <div
                      key={e.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1 text-[10px]"
                    >
                      <span className="truncate font-bold">
                        {e.id === 'emp-chairman' ? '👑 ' : e.id === 'emp-vice-chairman' ? '⭐ ' : ''}
                        {e.name}
                      </span>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 font-semibold ${cls}`}>{label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
