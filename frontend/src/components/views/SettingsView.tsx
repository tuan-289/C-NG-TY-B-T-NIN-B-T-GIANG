import React, { useState } from 'react';
import { Settings, Save, Check, ShieldCheck, Lock } from 'lucide-react';
import { api, hasUserPermission } from '../../api';
import { AuthUser } from '../../types';
import { BrandLogo } from '../BrandLogo';

interface SettingsViewProps {
  slogan: string;
  currentUser?: AuthUser | null;
  onOpenAuthModal?: () => void;
  onRefresh: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  slogan: initialSlogan,
  currentUser,
  onOpenAuthModal,
  onRefresh
}) => {
  const [slogan, setSlogan] = useState(initialSlogan || 'DRIVE THE FUTURE');
  const [saved, setSaved] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const canWriteSettings = hasUserPermission(currentUser, 'settings:write');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    try {
      await api.updateSettings({ slogan });
      await onRefresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Không có quyền lưu cài đặt');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-extrabold text-[#0B1730] flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#D4AF37]" />
          Cài đặt Thương hiệu & Phân quyền NGUYỄN ANH TUẤN MOTORS
        </h1>
        <p className="text-xs text-slate-600">
          Quản lý bộ nhận diện thương hiệu, phân quyền Chủ tịch / Phó Chủ tịch / Nhân viên và cơ sở dữ liệu SQLite.
        </p>
      </div>

      {/* Role & Permission Card */}
      <div className="rounded-2xl bg-[#0B1730] border border-cyan-500/35 p-5 text-white space-y-3 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#FDE68A]">
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
            Hệ thống Đăng nhập & Phân quyền Lãnh đạo
          </div>
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="rounded-xl bg-cyan-400 hover:brightness-110 px-3.5 py-1.5 text-xs font-extrabold text-[#0B1730]"
            >
              Mở Đăng nhập & Phân quyền
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-xl border border-[#D4AF37]/50 bg-white/5 p-3">
            <div className="text-[10px] font-bold text-[#FDE68A]">👑 CHỦ TỊCH (TỐI CAO)</div>
            <div className="font-extrabold mt-0.5">Nguyễn Anh Tuấn</div>
            <div className="text-[11px] text-slate-300 mt-0.5">Toàn quyền quản trị tập đoàn & phân quyền hệ thống</div>
          </div>
          <div className="rounded-xl border border-cyan-400/50 bg-white/5 p-3">
            <div className="text-[10px] font-bold text-cyan-300">⭐ PHÓ CHỦ TỊCH</div>
            <div className="font-extrabold mt-0.5">Đỗ Chí Hiếu</div>
            <div className="text-[11px] text-slate-300 mt-0.5">Điều hành khối vận hành, nhà máy & kinh doanh theo phân công</div>
          </div>
          <div className="rounded-xl border border-slate-600 bg-white/5 p-3">
            <div className="text-[10px] font-bold text-slate-300">👤 NHÂN VIÊN</div>
            <div className="font-extrabold mt-0.5">Trần Đức Anh & 40 NV</div>
            <div className="text-[11px] text-slate-300 mt-0.5">Thực thi nghiệp vụ chuyên môn, không có quyền lãnh đạo</div>
          </div>
        </div>
        {currentUser && (
          <div className="text-[11px] text-cyan-200 pt-1">
            Phiên hiện tại: <strong>{currentUser.displayName}</strong> ({currentUser.roleLabel})
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-sm">
        <BrandLogo />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {[
            ['Đen Titanium', '#090D14'],
            ['Xám Graphite', '#1F2530'],
            ['Xanh Điện AT', '#00C8FF'],
            ['Vàng Champagne', '#D4AF37']
          ].map(([name, hex]) => (
            <div key={hex} className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-lg border border-slate-300 shrink-0" style={{ backgroundColor: hex }} />
              <div>
                <div className="text-xs font-bold text-[#0B1730]">{name}</div>
                <div className="text-[10px] font-mono text-slate-500">{hex}</div>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-slate-200">
          {errMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {errMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-[#0B1730] mb-1.5">Khẩu hiệu tập đoàn</label>
            <input
              value={slogan}
              disabled={!canWriteSettings}
              onChange={(e) => setSlogan(e.target.value)}
              className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1730] focus:outline-none focus:border-[#D4AF37] disabled:opacity-60"
            />
          </div>
          {canWriteSettings ? (
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] px-5 py-2.5 text-xs font-extrabold shadow-sm transition"
            >
              {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {saved ? 'Đã lưu cài đặt' : 'Lưu thay đổi'}
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-600">
              <Lock className="h-3.5 w-3.5" />
              Chỉ Chủ tịch Nguyễn Anh Tuấn mới có quyền thay đổi cấu hình hệ thống
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
