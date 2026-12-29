import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, Crown, Star, User, KeyRound, Check, Lock } from 'lucide-react';
import { api, setAuthToken } from '../../api';
import { AuthUser } from '../../types';

interface AuthModalProps {
  open: boolean;
  currentUser: AuthUser | null;
  onClose: () => void;
  onAuthChanged: (user: AuthUser) => void;
}

const DELEGABLE_PERMS: Array<{ code: string; label: string }> = [
  { code: 'office3d:full', label: 'Điều khiển toàn bộ Không gian 3D' },
  { code: 'factory:control', label: 'Điều hành Nhà máy EV & vận chuyển' },
  { code: 'tasks:assign', label: 'Giao nhiệm vụ cho phòng ban' },
  { code: 'tasks:execute', label: 'Thực thi & duyệt tiến độ nhiệm vụ' },
  { code: 'ai:dispatch', label: 'Sử dụng Trung tâm Giao việc AI' },
  { code: 'meeting:department', label: 'Chủ trì họp phòng ban' },
  { code: 'meeting:company_start', label: 'Triệu tập họp toàn tập đoàn (ủy quyền)' },
  { code: 'approvals:operational', label: 'Phê duyệt đề xuất vận hành' },
  { code: 'orders:manage', label: 'Quản lý đơn hàng & Showroom' },
  { code: 'finance:approve', label: 'Duyệt chi phí / tài chính theo hạn mức' },
  { code: 'employees:status', label: 'Cập nhật trạng thái nhân sự' },
  { code: 'reports:view', label: 'Xem báo cáo tổng hợp tập đoàn' }
];

export const AuthModal: React.FC<AuthModalProps> = ({ open, currentUser, onClose, onAuthChanged }) => {
  const [accounts, setAccounts] = useState<AuthUser[]>([]);
  const [username, setUsername] = useState('tuan.nguyen');
  const [password, setPassword] = useState('AT@2026');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  // Vice Chairman delegated permission editor (Chairman-only!)
  const [vcPerms, setVcPerms] = useState<string[]>([]);
  const [vcScope, setVcScope] = useState('');
  const [savingPerms, setSavingPerms] = useState(false);

  const loadAccounts = async () => {
    try {
      const list = await api.getAuthAccounts();
      setAccounts(list);
      const vc = list.find((u) => u.roleCode === 'vice_chairman');
      if (vc) {
        setVcPerms(vc.permissions);
        setVcScope(vc.scopeDescription);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (open) {
      setError('');
      setFeedback('');
      loadAccounts();
    }
  }, [open]);

  if (!open) return null;

  const isChairman = currentUser?.roleCode === 'chairman';
  const vcAccount = accounts.find((a) => a.roleCode === 'vice_chairman');

  const handleLogin = async (e?: React.FormEvent, overrideUser?: string) => {
    e?.preventDefault();
    setError('');
    setFeedback('');
    setLoading(true);
    try {
      const targetUser = overrideUser || username;
      const res = await api.login(targetUser, password || 'AT@2026');
      setAuthToken(res.token);
      onAuthChanged(res.user);
      setFeedback(`Đã đăng nhập: ${res.user.displayName} (${res.user.title})`);
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const toggleVcPerm = (code: string) => {
    setVcPerms((prev) => (prev.includes(code) ? prev.filter((p) => p !== code) : [...prev, code]));
  };

  const handleSaveVcPerms = async () => {
    if (!vcAccount || !isChairman) return;
    setSavingPerms(true);
    setError('');
    setFeedback('');
    try {
      const updated = await api.updateUserPermissions(vcAccount.id, vcPerms, vcScope);
      setVcPerms(updated.permissions);
      setFeedback('Đã lưu phạm vi phân quyền của Phó Chủ tịch Đỗ Chí Hiếu vào SQLite.');
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật phân quyền');
    } finally {
      setSavingPerms(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040914]/80 backdrop-blur-sm p-3 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-cyan-400/40 bg-[#0A1628] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/25 bg-gradient-to-r from-[#07111F] via-[#0F213B] to-[#091D2D] px-5 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
              NGUYỄN ANH TUẤN MOTORS · HỆ THỐNG ĐĂNG NHẬP & PHÂN QUYỀN
            </div>
            <h2 className="mt-0.5 text-base font-extrabold text-[#FDE68A]">
              Vai trò Lãnh đạo & Quản trị Quyền hạn (SQLite RBAC)
            </h2>
          </div>
          <button onClick={onClose} className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/60 px-3.5 py-2.5 text-xs font-bold text-rose-200">
              {error}
            </div>
          )}
          {feedback && (
            <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/60 px-3.5 py-2.5 text-xs font-bold text-emerald-200">
              {feedback}
            </div>
          )}

          {/* Active Session Summary */}
          {currentUser && (
            <div className="rounded-2xl border border-[#D4AF37]/45 bg-[#101E32] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                    currentUser.roleCode === 'chairman'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FDE68A]'
                      : currentUser.roleCode === 'vice_chairman'
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-500 bg-slate-700/40 text-slate-200'
                  }`}
                >
                  {currentUser.roleCode === 'chairman' ? (
                    <Crown className="h-5 w-5" />
                  ) : currentUser.roleCode === 'vice_chairman' ? (
                    <Star className="h-5 w-5" />
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-white">{currentUser.displayName}</span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-mono text-cyan-300">
                      @{currentUser.username}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#FDE68A]">{currentUser.title}</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{currentUser.scopeDescription}</div>
                </div>
              </div>
              <span className="rounded-xl border border-cyan-400/40 bg-cyan-950/60 px-3 py-1.5 text-xs font-bold text-cyan-200">
                {currentUser.roleLabel}
              </span>
            </div>
          )}

          {/* 3 Official Accounts Quick-Switch & Login Form */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-cyan-500/25 bg-[#0D1A2D] p-4 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                Cơ cấu tài khoản & Vai trò chính thức
              </div>
              <div className="space-y-2.5">
                {accounts.map((acc) => {
                  const active = currentUser?.id === acc.id;
                  return (
                    <div
                      key={acc.id}
                      className={`rounded-xl border p-3 transition ${
                        active
                          ? 'border-[#D4AF37] bg-[#162742]'
                          : 'border-slate-700/80 bg-[#0A1424] hover:border-cyan-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                            {acc.roleCode === 'chairman' ? '👑' : acc.roleCode === 'vice_chairman' ? '⭐' : '👤'}{' '}
                            {acc.displayName}
                          </div>
                          <div className="text-[11px] font-bold text-[#FDE68A]">{acc.title}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Tài khoản: <code className="text-cyan-300">{acc.username}</code> · {acc.roleLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={loading || active}
                          onClick={() => {
                            setUsername(acc.username);
                            setPassword('AT@2026');
                            handleLogin(undefined, acc.username);
                          }}
                          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                            active
                              ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40'
                              : 'bg-cyan-500 hover:bg-cyan-400 text-[#07111F]'
                          }`}
                        >
                          {active ? 'Đang dùng' : 'Đăng nhập'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={(e) => handleLogin(e)}
              className="rounded-2xl border border-cyan-500/25 bg-[#0D1A2D] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Đăng nhập bằng tài khoản
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Tên đăng nhập</label>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="tuan.nguyen / hieu.do / anh.tran"
                    className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Mật khẩu (mặc định: AT@2026)</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                    required
                  />
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-2.5 text-[11px] text-amber-200/90 leading-relaxed">
                  <strong>Quy tắc phân quyền:</strong> Chỉ <strong>Chủ tịch Nguyễn Anh Tuấn</strong> có quyền quản trị tối cao.{' '}
                  <strong>Phó Chủ tịch Đỗ Chí Hiếu</strong> hoạt động theo phạm vi được phân công.{' '}
                  <strong>Trần Đức Anh</strong> là nhân viên, không có quyền lãnh đạo hay Chủ tịch.
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] py-2.5 text-xs font-extrabold text-[#07111F] hover:brightness-110 disabled:opacity-50 transition"
              >
                {loading ? 'Đang xác thực...' : 'Xác nhận Đăng nhập'}
              </button>
            </form>
          </div>

          {/* Delegated Permissions Matrix for Phó Chủ tịch Đỗ Chí Hiếu (Editable ONLY by Chủ tịch Nguyễn Anh Tuấn!) */}
          {vcAccount && (
            <div className="rounded-2xl border border-cyan-500/30 bg-[#0D1A2D] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 text-cyan-400" />
                    Phạm vi phân quyền cho Phó Chủ tịch: Đỗ Chí Hiếu
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {isChairman
                      ? 'Chủ tịch Nguyễn Anh Tuấn có thể bật/tắt quyền phân công cho Phó Chủ tịch và lưu trực tiếp vào SQLite.'
                      : 'Chỉ Chủ tịch Nguyễn Anh Tuấn mới có quyền thay đổi phạm vi phân quyền này.'}
                  </p>
                </div>
                {isChairman ? (
                  <button
                    type="button"
                    disabled={savingPerms}
                    onClick={handleSaveVcPerms}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-3.5 py-1.5 text-xs font-extrabold text-[#07111F] disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {savingPerms ? 'Đang lưu...' : 'Lưu phân quyền'}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800/80 px-2.5 py-1 text-[11px] text-slate-300">
                    <Lock className="h-3 w-3" /> Chỉ đọc
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {DELEGABLE_PERMS.map((p) => {
                  const checked = vcPerms.includes(p.code);
                  return (
                    <label
                      key={p.code}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                        checked
                          ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-100'
                          : 'border-slate-700/80 bg-[#07111F] text-slate-400'
                      } ${isChairman ? 'cursor-pointer hover:border-cyan-400' : 'opacity-80 cursor-not-allowed'}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!isChairman}
                        onChange={() => toggleVcPerm(p.code)}
                        className="accent-cyan-400"
                      />
                      <span>{p.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
