import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Box,
  Users,
  Building2,
  Bot,
  ClipboardList,
  Car as CarIcon,
  Warehouse,
  UserCheck,
  Megaphone,
  FileBarChart,
  ScrollText,
  Settings,
  Bell,
  Menu,
  X,
  Wrench,
  Monitor,
  Mic,
  Cpu,
  Factory,
  ShieldCheck,
  Boxes,
  ShieldAlert,
  Crown,
  Star,
  User as UserIcon
} from 'lucide-react';
import { api, hasUserPermission } from './api';
import {
  ActivityLog,
  AuthUser,
  Car,
  Customer,
  DashboardData,
  Department,
  Employee,
  GarageServiceOrder,
  MaintenanceSchedule,
  MarketingCampaign,
  Meeting,
  NavTab,
  Order,
  Report,
  Room,
  Task,
  VipBirthdayEffectLevel,
  VipBirthdayPhase,
  VipCameraMode,
  VipJourneyStage,
  VipJourneyStateResponse,
  VoiceCommandResponse
} from './types';
import { vipAudioEngine, VipAudioState } from './utils/VipAudioEngine';
import { meetingAudioEngine } from './utils/MeetingAudioEngine';
import { VipComedyPhase } from './components/three/VipCustomerJourney3D';
import { BrandLogo } from './components/BrandLogo';
import { EmployeeDrawer } from './components/EmployeeDrawer';
import { VoiceAssistantWidget } from './components/VoiceAssistantWidget';
import { CompanyMeetingPanel } from './components/CompanyMeetingPanel';
import { DepartmentWorkspaceModal } from './components/modals/DepartmentWorkspaceModal';
import { MeetingRoomModal } from './components/modals/MeetingRoomModal';
import { GarageModal } from './components/modals/GarageModal';
import { ShowroomCarModal } from './components/modals/ShowroomCarModal';
import { AuthModal } from './components/modals/AuthModal';
import { CampusCarInfo } from './components/three/CampusCars';
import { CameraPreset } from './components/three/campusLayout';
import { EmployeeNavState, MeetingPhase } from './components/three/EmployeeNavigation';
import { OverviewView } from './components/views/OverviewView';
import { Office3DView } from './components/views/Office3DView';
import { EmployeesView } from './components/views/EmployeesView';
import { DepartmentsView } from './components/views/DepartmentsView';
import { AiDispatchView } from './components/views/AiDispatchView';
import { TasksView } from './components/views/TasksView';
import { CarsView } from './components/views/CarsView';
import { InventoryView } from './components/views/InventoryView';
import { CustomersView } from './components/views/CustomersView';
import { MarketingView } from './components/views/MarketingView';
import { ReportsView } from './components/views/ReportsView';
import { LogsView } from './components/views/LogsView';
import { SettingsView } from './components/views/SettingsView';
import { CorporateModulesView } from './components/views/CorporateModulesView';

const SIDEBAR_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Tổng quan tập đoàn', icon: LayoutDashboard },
  { id: 'office3d', label: 'Không gian 3D (2 khu)', icon: Box },
  { id: 'vip-journey', label: 'KHÁCH HÀNG VIP', icon: Crown },
  { id: 'employees', label: 'Nhân viên (41)', icon: Users },
  { id: 'departments', label: 'Cơ cấu tổ chức', icon: Building2 },
  { id: 'cars', label: 'Dòng xe điện BEV', icon: CarIcon },
  { id: 'rd', label: 'Nghiên cứu R&D', icon: Cpu },
  { id: 'production', label: 'Sản xuất Nhà máy', icon: Factory },
  { id: 'qc', label: 'Chất lượng (QC)', icon: ShieldCheck },
  { id: 'components', label: 'Linh kiện & Tồn kho', icon: Boxes },
  { id: 'inventory', label: 'Kho xe thành phẩm', icon: Warehouse },
  { id: 'customers', label: 'Khách hàng & Đơn hàng', icon: UserCheck },
  { id: 'warranty', label: 'Bảo hành xe điện', icon: ShieldAlert },
  { id: 'ai-dispatch', label: 'Giao việc AI', icon: Bot },
  { id: 'tasks', label: 'Quản lý nhiệm vụ', icon: ClipboardList },
  { id: 'marketing', label: 'Marketing', icon: Megaphone },
  { id: 'reports', label: 'Báo cáo & Thống kê', icon: FileBarChart },
  { id: 'logs', label: 'Lịch sử hoạt động', icon: ScrollText },
  { id: 'settings', label: 'Cài đặt', icon: Settings }
];

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [cars, setCars] = useState<Car[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceSchedule[]>([]);
  const [garageOrders, setGarageOrders] = useState<GarageServiceOrder[]>([]);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [focusRoomId, setFocusRoomId] = useState<string | null>(null);
  const [focusEmployeeId, setFocusEmployeeId] = useState<string | null>(null);
  const [externalPreset, setExternalPreset] = useState<CameraPreset | null>(null);
  const [showNotif, setShowNotif] = useState(false);

  // Smart Enterprise interactive modals
  const [workspaceRoom, setWorkspaceRoom] = useState<Room | null>(null);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [garageFocusOrderId, setGarageFocusOrderId] = useState<string | null>(null);
  const [inspectCar, setInspectCar] = useState<CampusCarInfo | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);

  // Real RBAC Auth state (Chủ tịch Nguyễn Anh Tuấn / Phó Chủ tịch Đỗ Chí Hiếu / Nhân viên)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // All-Hands Company Meeting live 3D simulation state
  const [companyMeeting, setCompanyMeeting] = useState<Meeting | null>(null);
  const [meetingPanelOpen, setMeetingPanelOpen] = useState(false);
  const [meetingPhase, setMeetingPhase] = useState<MeetingPhase>('idle');
  const [navStates, setNavStates] = useState<Record<string, EmployeeNavState>>({});
  const [speakingEmployeeId, setSpeakingEmployeeId] = useState<string | null>(null);
  const [chairmanSpeaking, setChairmanSpeaking] = useState(false);

  // Fullscreen Panorama state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // VIP Customer Purchase Simulation (Lê Trung Hiếu) state persisted in SQLite!
  const [vipPanelOpen, setVipPanelOpen] = useState(false);
  const [vipState, setVipState] = useState<VipJourneyStateResponse | null>(null);
  const [vipCameraMode, setVipCameraMode] = useState<VipCameraMode>('auto');
  const [vipFireworksActive, setVipFireworksActive] = useState(false);
  const [vipBirthdayPhase, setVipBirthdayPhase] = useState<VipBirthdayPhase>('inactive');
  const [vipBirthdayPhaseElapsed, setVipBirthdayPhaseElapsed] = useState(0);
  const [vipBirthdayEffectLevel, setVipBirthdayEffectLevel] = useState<VipBirthdayEffectLevel>('high');
  const [vipTourFocusModel, setVipTourFocusModel] = useState('AT R1');
  const [vipAudioState, setVipAudioState] = useState<VipAudioState>(() => ({ ...vipAudioEngine.state }));
  const [vipComedyMode, setVipComedyMode] = useState(false);
  const [vipComedyPhase, setVipComedyPhase] = useState<VipComedyPhase>('none');
  const [vipComedyReplayActive, setVipComedyReplayActive] = useState(false);
  const [vipComedyReplayNonce, setVipComedyReplayNonce] = useState(0);
  const [vipComedySkipped, setVipComedySkipped] = useState(false);
  const [factoryTourTriggerNonce, setFactoryTourTriggerNonce] = useState(0);

  const handleVipStateChange = useCallback((next: VipJourneyStateResponse) => {
    setVipState(next);
    if (next.journey?.stage === 'arriving' || next.journey?.stage === 'idle') {
      setVipComedySkipped(false);
      setVipComedyReplayActive(false);
      setVipComedyPhase('none');
      setVipBirthdayPhase('inactive');
      setVipBirthdayPhaseElapsed(0);
    }
  }, []);

  const handleSetVipComedyMode = useCallback((enabled: boolean) => {
    setVipComedyMode(enabled);
    if (!enabled) {
      setVipComedyReplayActive(false);
      setVipComedyPhase('none');
      setVipComedySkipped(false);
    } else {
      setVipComedySkipped(false);
    }
  }, []);

  const handleReplayVipComedy = useCallback(() => {
    vipAudioEngine.unlock();
    vipAudioEngine.stopAll(false);
    setVipComedyMode(true);
    setVipComedySkipped(false);
    setVipCameraMode('auto');
    setVipComedyPhase('cruise');
    setVipComedyReplayActive(true);
    setVipComedyReplayNonce((n) => n + 1);
  }, []);

  const handleSkipVipComedy = useCallback(() => {
    vipAudioEngine.stopAll(false);
    setVipComedyReplayActive(false);
    setVipComedyPhase('none');
    setVipComedySkipped(true);
    if (vipState?.journey?.stage === 'driving_away') {
      api
        .completeVipDelivery()
        .then((updated) => {
          setVipState(updated);
          setVipFireworksActive(false);
        })
        .catch(() => undefined);
    }
  }, [vipState?.journey?.stage]);

  useEffect(() => {
    const unsub = vipAudioEngine.subscribe(setVipAudioState);
    api
      .getVipJourneyState()
      .then((res) => {
        setVipState(res);
        if (res.journey?.stage === 'ceremony_fireworks') {
          setVipFireworksActive(true);
        }
      })
      .catch(() => undefined);
    return () => {
      unsub();
    };
  }, []);

  const handleVipAutoAdvance = useCallback(async (nextStage: VipJourneyStage) => {
    try {
      const updated = await api.advanceVipJourney(nextStage);
      setVipState(updated);
    } catch {
      // ignore concurrent transitions
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  // Dedicated UI Fullscreen Panorama state (hides Left Sidebar + Right Panel, keeps Top Bars & 3D Camera intact!)
  const handleToggleFullscreen = () => {
    if (!isFullscreen) {
      setMobileMenuOpen(false);
      setActiveTab('office3d');
      setIsFullscreen(true);
    } else {
      setIsFullscreen(false);
    }
  };

  const handleNavStateChange = useCallback((empId: string, state: EmployeeNavState) => {
    setNavStates((prev) => (prev[empId] === state ? prev : { ...prev, [empId]: state }));
  }, []);

  const handleStartCompanyMeeting = async () => {
    // Unlock browser AudioContext synchronously inside user click gesture so Vietnamese speech plays immediately!
    meetingAudioEngine.unlock();
    vipAudioEngine.stopAll(false);
    if (!hasUserPermission(currentUser, 'meeting:company_start')) {
      setAuthNotice(
        `Tài khoản "${currentUser?.displayName}" (${currentUser?.roleLabel}) không có quyền triệu tập Họp toàn công ty. Chỉ Chủ tịch Nguyễn Anh Tuấn hoặc Phó Chủ tịch khi được ủy quyền mới có thể thực hiện.`
      );
      setTimeout(() => setAuthNotice(null), 4500);
      return;
    }
    try {
      const res = await api.startCompanyMeeting();
      setCompanyMeeting(res.meeting);
      setMeetingPanelOpen(true);
      setSpeakingEmployeeId(null);
      setChairmanSpeaking(false);
      setActiveTab('office3d');
      setExternalPreset('boardroom');
      setMeetingPhase('summoning');
      refreshAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi triệu tập họp toàn công ty';
      setAuthNotice(msg);
      setTimeout(() => setAuthNotice(null), 4500);
    }
  };

  const handleEndCompanyMeeting = async (notes: string, minutes: string) => {
    meetingAudioEngine.stopAll(true);
    if (companyMeeting?.id) {
      await api.endCompanyMeeting(companyMeeting.id, notes, minutes);
    }
    setSpeakingEmployeeId(null);
    setChairmanSpeaking(false);
    setMeetingPhase('returning');
    setTimeout(() => {
      setMeetingPhase('idle');
      setCompanyMeeting(null);
      refreshAll();
    }, 11000);
    refreshAll();
  };

  const lastPollSigRef = React.useRef<Record<string, string>>({});

  const refreshAll = useCallback(async () => {
    try {
      const [d, r, dp, e, t, c, cu, o, m, go, mk, rep, lg] = await Promise.all([
        api.getDashboard(),
        api.getRooms(),
        api.getDepartments(),
        api.getEmployees(),
        api.getTasks(),
        api.getCars(),
        api.getCustomers(),
        api.getOrders(),
        api.getMaintenance(),
        api.getGarageOrders(),
        api.getMarketing(),
        api.getReports(),
        api.getLogs()
      ]);
      // Only update React state when payload actually changed — eliminates 5s full-tree 3D re-render spikes!
      const updateIfChanged = <T,>(key: string, next: T, setter: (val: T) => void) => {
        const sig = JSON.stringify(next);
        if (lastPollSigRef.current[key] !== sig) {
          lastPollSigRef.current[key] = sig;
          setter(next);
        }
      };
      updateIfChanged('dashboard', d, setDashboard);
      updateIfChanged('rooms', r, setRooms);
      updateIfChanged('departments', dp, setDepartments);
      updateIfChanged('employees', e, setEmployees);
      updateIfChanged('tasks', t, setTasks);
      updateIfChanged('cars', c, setCars);
      updateIfChanged('customers', cu, setCustomers);
      updateIfChanged('orders', o, setOrders);
      updateIfChanged('maintenance', m, setMaintenance);
      updateIfChanged('garageOrders', go, setGarageOrders);
      updateIfChanged('campaigns', mk, setCampaigns);
      updateIfChanged('reports', rep, setReports);
      updateIfChanged('logs', lg, setLogs);
      setSelectedEmployee((prev) => {
        if (!prev) return null;
        const found = e.find((x) => x.id === prev.id);
        return found && JSON.stringify(found) !== JSON.stringify(prev) ? found : prev;
      });
    } catch (err) {
      console.error('Lỗi tải dữ liệu:', err);
    }
  }, []);

  const handleVipDriveAwayCompleted = useCallback(async () => {
    try {
      const updated = await api.completeVipDelivery();
      setVipState(updated);
      setVipFireworksActive(false);
      refreshAll();
    } catch {
      // ignore duplicate completion call
    }
  }, [refreshAll]);

  useEffect(() => {
    refreshAll();
    api
      .getAuthMe()
      .then((res) => setCurrentUser(res.user))
      .catch(() => undefined);
  }, [refreshAll]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) refreshAll();
    }, 12000);
    return () => clearInterval(id);
  }, [refreshAll]);

  const unreadCount = (dashboard?.alerts || []).filter((a) => !a.isRead).length;

  const handleGoToRoom3D = (roomId: string) => {
    setFocusRoomId(roomId);
    setFocusEmployeeId(null);
    setActiveTab('office3d');
  };

  const handleLocateEmployee3D = (emp: Employee) => {
    setFocusEmployeeId(emp.id);
    setFocusRoomId(emp.roomId);
    setSelectedEmployee(emp);
    setActiveTab('office3d');
  };

  const handleOpenRoomWorkspace = (room: Room) => {
    if (room.roomType === 'boardroom') {
      setMeetingOpen(true);
    } else if (room.roomType === 'service') {
      setGarageFocusOrderId(null);
      setGarageOpen(true);
    } else {
      setWorkspaceRoom(room);
    }
  };

  const handleVoiceAction = (res: VoiceCommandResponse) => {
    if (res.openModal === 'meeting') setMeetingOpen(true);
    if (res.openModal === 'garage') { setGarageFocusOrderId(null); setGarageOpen(true); }
    if (res.openRoomId) {
      const rm = rooms.find((r) => r.id === res.openRoomId);
      if (rm) handleOpenRoomWorkspace(rm);
    }
    if (res.navigateTo) setActiveTab(res.navigateTo);
    if (res.cameraPreset) {
      setActiveTab('office3d');
      setExternalPreset(res.cameraPreset);
    }
    refreshAll();
  };

  return (
    <div className="dark-enterprise flex h-screen w-screen overflow-hidden bg-[#07111F] text-slate-100">
      {/* Dark Luxury Navy Sidebar with Cyan Glow — COMPLETELY HIDDEN in Expanded 3D Panorama Fullscreen Mode! */}
      {!isFullscreen && (
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#07111F] border-r border-cyan-500/25 shadow-2xl flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-cyan-500/20 flex items-center justify-between">
            <BrandLogo />
            <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden text-slate-400 hover:text-cyan-300">
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'vip-journey') {
                      setActiveTab('vip-journey');
                      setVipPanelOpen(true);
                    } else {
                      setActiveTab(item.id);
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    active
                      ? 'bg-gradient-to-r from-[#102542] to-[#0E354A] text-white font-bold border border-cyan-400/70 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                      : 'text-slate-300 border border-transparent hover:bg-cyan-500/10 hover:text-cyan-200'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#22D3EE]' : 'text-[#D4AF37]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3.5 border-t border-cyan-500/20 bg-[#0A182B] text-[11px] text-slate-400 space-y-0.5">
            <div className="font-bold text-[#FDE68A]">👑 Chủ tịch: Nguyễn Anh Tuấn</div>
            <div className="font-semibold text-cyan-300">⭐ Phó Chủ tịch: Đỗ Chí Hiếu</div>
            <div className="text-[10px] text-slate-400 pt-0.5">Trụ sở 2T · Nhà máy EV · 41 NV</div>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#07111F]">
        {/* Top Frosted Dark Luxury Header — ALWAYS PRESERVED & COMPACT IN BOTH NORMAL & FULLSCREEN MODES! */}
        <header className="h-14 shrink-0 border-b border-cyan-500/25 bg-[#0A1628]/95 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-2 shadow-lg z-30">
          <div className="flex items-center gap-2.5 shrink-0">
            {!isFullscreen && (
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 rounded-lg bg-[#101E32] border border-cyan-500/30 text-cyan-300"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#FDE68A] font-extrabold tracking-wide">NGUYỄN ANH TUẤN MOTORS</span>
              <span className="hidden sm:inline text-cyan-500/50">·</span>
              <span className="hidden sm:inline text-cyan-200 font-medium">
                {isFullscreen ? 'Toàn cảnh 3D Mở rộng' : SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1 relative">
            <button
              onClick={() => setAuthModalOpen(true)}
              title="Đăng nhập / Chuyển tài khoản & Quản trị phân quyền"
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                currentUser?.roleCode === 'chairman'
                  ? 'border-[#D4AF37]/70 bg-[#14233C] text-[#FDE68A] hover:border-[#D4AF37]'
                  : currentUser?.roleCode === 'vice_chairman'
                  ? 'border-cyan-400/70 bg-[#102740] text-cyan-200 hover:border-cyan-300'
                  : 'border-slate-600 bg-[#121D2F] text-slate-200 hover:border-slate-400'
              }`}
            >
              {currentUser?.roleCode === 'chairman' ? (
                <Crown className="h-3.5 w-3.5 text-[#D4AF37]" />
              ) : currentUser?.roleCode === 'vice_chairman' ? (
                <Star className="h-3.5 w-3.5 text-cyan-400" />
              ) : (
                <UserIcon className="h-3.5 w-3.5 text-slate-300" />
              )}
              <span className="hidden xl:inline">{currentUser?.displayName || 'Nguyễn Anh Tuấn'}</span>
              <span className="text-[10px] opacity-80">
                ({currentUser?.roleCode === 'vice_chairman' ? 'Phó Chủ tịch' : currentUser?.roleCode === 'employee' ? 'Nhân viên' : 'Chủ tịch'})
              </span>
            </button>
            <button
              onClick={() => {
                setActiveTab('office3d');
                setVipPanelOpen(false);
                setFactoryTourTriggerNonce((n) => n + 1);
              }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#00D4FF] to-[#2563EB] hover:brightness-110 px-2.5 py-1.5 text-[11px] font-black text-white shadow-md transition whitespace-nowrap"
            >
              <Factory className="h-3.5 w-3.5" />
              GIỚI THIỆU QUY TRÌNH SẢN XUẤT Ô TÔ ĐIỆN
            </button>
            <button
              onClick={() => {
                setActiveTab('vip-journey');
                setVipPanelOpen(true);
              }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] hover:brightness-110 px-2.5 py-1.5 text-[11px] font-black text-[#07111F] shadow-md transition whitespace-nowrap"
            >
              <Crown className="h-3.5 w-3.5" />
              KHÁCH HÀNG VIP
            </button>
            <button
              onClick={handleStartCompanyMeeting}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-md transition whitespace-nowrap ${
                hasUserPermission(currentUser, 'meeting:company_start')
                  ? 'bg-gradient-to-r from-rose-600 to-amber-500 hover:brightness-110'
                  : 'bg-slate-700/80 text-slate-300 cursor-not-allowed'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              HỌP TẤT CẢ NHÂN VIÊN
            </button>
            <button
              onClick={() => setMeetingOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-indigo-300/60 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 text-[11px] font-bold text-indigo-800 transition whitespace-nowrap"
            >
              <Monitor className="h-3.5 w-3.5" />
              Phòng họp
            </button>
            <button
              onClick={() => { setGarageFocusOrderId(null); setGarageOpen(true); }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-orange-300/60 bg-orange-50 hover:bg-orange-100 px-2.5 py-1.5 text-[11px] font-bold text-orange-800 transition whitespace-nowrap"
            >
              <Wrench className="h-3.5 w-3.5" />
              Gara ({garageOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('office3d')}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#0B1730] hover:bg-[#132548] border border-[#D4AF37]/60 px-3 py-1.5 text-[11px] font-bold text-[#F3D46B] shadow-sm transition whitespace-nowrap"
            >
              <Box className="h-3.5 w-3.5" />
              Không gian 3D
            </button>
            <button
              onClick={async () => {
                setShowNotif((v) => !v);
                if (unreadCount > 0) {
                  await api.markNotificationsRead();
                  refreshAll();
                }
              }}
              className="shrink-0 relative p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:border-[#D4AF37]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#D4AF37] text-[#070B14] text-[10px] font-extrabold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
          {showNotif && (
            <div className="fixed right-4 top-14 z-50 w-80 rounded-2xl bg-white border border-slate-200 shadow-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#0B1730]">
                <span>Thông báo Hệ thống</span>
                <button onClick={() => setShowNotif(false)} className="text-slate-400 hover:text-[#0B1730]">
                  Đóng
                </button>
              </div>
              {(dashboard?.alerts || []).map((a) => (
                <div key={a.id} className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-[11px]">
                  <div className="font-bold text-[#0B1730]">{a.title}</div>
                  <div className="text-slate-600 mt-0.5">{a.message}</div>
                </div>
              ))}
            </div>
          )}
        </header>

        {/* Active View Area — Zero padding & full viewport stretch in Expanded 3D Fullscreen Mode! */}
        <main className={isFullscreen ? 'flex-1 flex flex-col min-h-0 overflow-hidden p-0' : 'flex-1 overflow-y-auto p-4 sm:p-6'}>
          {authNotice && (
            <div className="mb-4 rounded-xl border border-amber-400/60 bg-amber-950/75 px-4 py-2.5 text-xs font-bold text-amber-200 shadow-lg">
              ⚠ {authNotice}
            </div>
          )}
          {activeTab === 'overview' && (
            <OverviewView
              data={dashboard}
              onNavigate={setActiveTab}
              onGoToRoom3D={handleGoToRoom3D}
            />
          )}
          {(activeTab === 'office3d' || activeTab === 'vip-journey') && (
            <Office3DView
              rooms={rooms}
              employees={employees}
              cars={cars}
              garageOrders={garageOrders}
              initialRoomId={focusRoomId}
              initialEmployeeId={focusEmployeeId}
              externalPreset={externalPreset}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
              meetingPhase={meetingPhase}
              speakingEmployeeId={speakingEmployeeId}
              chairmanSpeaking={chairmanSpeaking}
              onStartCompanyMeeting={handleStartCompanyMeeting}
              onNavStateChange={handleNavStateChange}
              onClearExternalPreset={() => setExternalPreset(null)}
              selectedEmployee={selectedEmployee}
              onSelectEmployee={setSelectedEmployee}
              onOpenRoomWorkspace={handleOpenRoomWorkspace}
              onOpenMeeting={() => setMeetingOpen(true)}
              onOpenGarage={(orderId) => {
                setGarageFocusOrderId(orderId || null);
                setGarageOpen(true);
              }}
              onInspectCar={(car) => setInspectCar(car)}
              vipPanelOpen={vipPanelOpen}
              onSetVipPanelOpen={setVipPanelOpen}
              vipState={vipState}
              onVipStateChange={handleVipStateChange}
              vipCameraMode={vipCameraMode}
              onVipCameraModeChange={setVipCameraMode}
              vipFireworksActive={vipFireworksActive}
              onSetVipFireworksActive={setVipFireworksActive}
              vipBirthdayPhase={vipBirthdayPhase}
              onSetVipBirthdayPhase={setVipBirthdayPhase}
              vipBirthdayPhaseElapsed={vipBirthdayPhaseElapsed}
              onSetVipBirthdayPhaseElapsed={setVipBirthdayPhaseElapsed}
              vipBirthdayEffectLevel={vipBirthdayEffectLevel}
              onSetVipBirthdayEffectLevel={setVipBirthdayEffectLevel}
              vipTourFocusModel={vipTourFocusModel}
              onVipTourCarFocus={setVipTourFocusModel}
              vipAudioState={vipAudioState}
              vipComedyMode={vipComedyMode}
              onSetVipComedyMode={handleSetVipComedyMode}
              vipComedyPhase={vipComedyPhase}
              onVipComedyPhaseChange={setVipComedyPhase}
              vipComedyReplayActive={vipComedyReplayActive}
              vipComedyReplayNonce={vipComedyReplayNonce}
              vipComedySkipped={vipComedySkipped}
              onReplayVipComedy={handleReplayVipComedy}
              onSkipVipComedy={handleSkipVipComedy}
              onVipAutoAdvance={handleVipAutoAdvance}
              onVipDriveAwayCompleted={handleVipDriveAwayCompleted}
              onRefreshCompanyData={refreshAll}
              factoryTourTriggerNonce={factoryTourTriggerNonce}
            />
          )}
          {activeTab === 'employees' && (
            <EmployeesView
              employees={employees}
              rooms={rooms}
              departments={departments}
              currentUser={currentUser}
              onSelectEmployee={setSelectedEmployee}
              onLocateIn3D={handleLocateEmployee3D}
              onRefresh={refreshAll}
            />
          )}
          {activeTab === 'departments' && (
            <DepartmentsView
              departments={departments}
              rooms={rooms}
              employees={employees}
              onGoToRoom3D={handleGoToRoom3D}
              onOpenRoomWorkspace={handleOpenRoomWorkspace}
            />
          )}
          {activeTab === 'ai-dispatch' && <AiDispatchView tasks={tasks} onRefresh={refreshAll} />}
          {activeTab === 'tasks' && <TasksView tasks={tasks} employees={employees} onRefresh={refreshAll} />}
          {activeTab === 'cars' && <CarsView cars={cars} onRefresh={refreshAll} />}
          {(activeTab === 'rd' || activeTab === 'production' || activeTab === 'qc' || activeTab === 'components' || activeTab === 'warranty') && (
            <CorporateModulesView mode={activeTab} />
          )}
          {activeTab === 'inventory' && <InventoryView cars={cars} onRefresh={refreshAll} />}
          {activeTab === 'customers' && (
            <CustomersView
              customers={customers}
              orders={orders}
              maintenance={maintenance}
              cars={cars}
              employees={employees}
              onRefresh={refreshAll}
            />
          )}
          {activeTab === 'marketing' && <MarketingView campaigns={campaigns} onRefresh={refreshAll} />}
          {activeTab === 'reports' && <ReportsView reports={reports} />}
          {activeTab === 'logs' && <LogsView logs={logs} />}
          {activeTab === 'settings' && (
            <SettingsView
              slogan={dashboard?.company?.slogan || ''}
              currentUser={currentUser}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onRefresh={refreshAll}
            />
          )}
        </main>
      </div>

      <AuthModal
        open={authModalOpen}
        currentUser={currentUser}
        onClose={() => setAuthModalOpen(false)}
        onAuthChanged={(u) => {
          setCurrentUser(u);
          refreshAll();
        }}
      />

      <EmployeeDrawer
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
        onUpdated={refreshAll}
      />

      <DepartmentWorkspaceModal
        room={workspaceRoom}
        employees={employees}
        cars={cars}
        customers={customers}
        orders={orders}
        campaigns={campaigns}
        onClose={() => setWorkspaceRoom(null)}
        onRefresh={refreshAll}
        onOpenMeeting={() => setMeetingOpen(true)}
        onOpenGarage={() => { setGarageFocusOrderId(null); setGarageOpen(true); }}
        onOpenVoice={() => setVoiceOpen(true)}
        onSelectEmployee={setSelectedEmployee}
      />

      <MeetingRoomModal
        open={meetingOpen}
        employees={employees}
        departments={departments}
        onClose={() => setMeetingOpen(false)}
        onRefresh={refreshAll}
      />

      <GarageModal
        open={garageOpen}
        initialOrderId={garageFocusOrderId}
        customers={customers}
        employees={employees}
        onClose={() => setGarageOpen(false)}
        onRefresh={refreshAll}
      />

      <ShowroomCarModal
        car={inspectCar}
        dbCar={inspectCar ? cars.find((c) => c.id === inspectCar.id) || null : null}
        onClose={() => setInspectCar(null)}
        onRefresh={refreshAll}
      />

      <VoiceAssistantWidget
        open={voiceOpen}
        onToggle={setVoiceOpen}
        onAction={handleVoiceAction}
      />

      <CompanyMeetingPanel
        open={meetingPanelOpen}
        meeting={companyMeeting}
        employees={employees}
        phase={meetingPhase}
        navStates={navStates}
        speakingEmployeeId={speakingEmployeeId}
        onSetPhase={setMeetingPhase}
        onSetSpeakingEmployee={setSpeakingEmployeeId}
        onSetChairmanSpeaking={setChairmanSpeaking}
        onEndMeeting={handleEndCompanyMeeting}
        onClose={() => setMeetingPanelOpen(false)}
        onRefresh={refreshAll}
      />
    </div>
  );
}

export default App;
