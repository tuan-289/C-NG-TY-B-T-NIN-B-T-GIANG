import React, { useEffect, useState } from 'react';
import {
  Factory,
  Truck,
  X,
  Play,
  Pause,
  FastForward,
  CheckCircle2,
  AlertTriangle,
  Plus,
  ShoppingBag,
  Navigation,
  RefreshCw,
  Clock
} from 'lucide-react';

export interface FactoryOverviewData {
  steps: Array<{ step: number; name: string; workshop: string }>;
  stats: Record<string, number>;
  units: Array<{
    id: string;
    unitCode: string;
    modelName: string;
    colorName: string;
    colorHex: string;
    currentStep: number;
    stepName: string;
    status: string;
    qcNote: string;
    shipmentId: string | null;
    soldToCustomer: string | null;
    createdAt: string;
    completedAt: string | null;
    receivedAt: string | null;
    soldAt: string | null;
  }>;
  trucks: Array<{
    id: string;
    code: string;
    name: string;
    capacity: number;
    status: string;
    currentShipmentId: string | null;
  }>;
  shipments: Array<{
    id: string;
    shipmentCode: string;
    truckId: string;
    unitIds: string[];
    status: string;
    createdAt: string;
    departedAt: string | null;
    deliveredAt: string | null;
  }>;
  events: Array<{ id: number; eventType: string; title: string; detail: string; createdAt: string }>;
}

interface FactoryControlModalProps {
  open: boolean;
  onClose: () => void;
  onDataChange: (data: FactoryOverviewData) => void;
  onFollowTruck: () => void;
  onStartProductionTour?: () => void;
}

const MODELS = ['AT S1', 'AT X1', 'AT R1', 'AT M1', 'AT T1'];
const COLORS = [
  { name: 'Đen Titanium', hex: '#111827' },
  { name: 'Xám Titan', hex: '#64748B' },
  { name: 'Xanh Điện AT', hex: '#0284C7' },
  { name: 'Bạc Kim Loại', hex: '#CBD5E1' },
  { name: 'Đỏ Thể Thao', hex: '#DC2626' },
  { name: 'Trắng Ngọc Trai', hex: '#F8FAFC' }
];

function badgeStyle(status: string) {
  if (['warehouse', 'showroom', 'sold', 'delivered'].includes(status)) {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50';
  }
  if (['producing', 'loading', 'in_transit', 'unloading', 'qc_pending'].includes(status)) {
    return 'bg-amber-500/20 text-amber-300 border-amber-400/50';
  }
  if (['qc_failed', 'interrupted', 'paused'].includes(status)) {
    return 'bg-rose-500/20 text-rose-300 border-rose-400/50';
  }
  return 'bg-slate-600/30 text-slate-300 border-slate-500/50';
}

function statusVi(status: string) {
  const m: Record<string, string> = {
    pending: 'Chờ bắt đầu',
    producing: 'Đang sản xuất',
    paused: 'Tạm dừng',
    qc_pending: 'Chờ kiểm định QC',
    qc_failed: 'Lỗi QC – cần kiểm tra',
    warehouse: 'Kho thành phẩm',
    loading: 'Đang xếp lên xe tải',
    in_transit: 'Đang vận chuyển',
    unloading: 'Đang dỡ xe tại HQ',
    interrupted: 'Gián đoạn vận chuyển',
    showroom: 'Đang trưng bày Showroom',
    sold: 'Đã bán',
    delivered: 'Đã tiếp nhận',
    available: 'Sẵn sàng'
  };
  return m[status] || status;
}

export const FactoryControlModal: React.FC<FactoryControlModalProps> = ({
  open,
  onClose,
  onDataChange,
  onFollowTruck,
  onStartProductionTour
}) => {
  const [tab, setTab] = useState<'production' | 'shipping' | 'history'>('production');
  const [data, setData] = useState<FactoryOverviewData | null>(null);
  const [modelName, setModelName] = useState('AT S1');
  const [color, setColor] = useState(COLORS[1]);
  const [quantity, setQuantity] = useState(1);
  const [truckId, setTruckId] = useState('TRUCK-01');
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const notify = (text: string, ok = true) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 3500);
  };

  const load = async () => {
    try {
      const res = await fetch('/api/factory/overview');
      if (!res.ok) throw new Error();
      const json: FactoryOverviewData = await res.json();
      setData(json);
      onDataChange(json);
    } catch {
      notify('Không thể kết nối API nhà máy!', false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const callApi = async (url: string, body?: object, okText = 'Đã cập nhật!') => {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Thao tác thất bại!', false);
      } else {
        notify(okText, true);
        await load();
      }
      return res.ok;
    } catch {
      notify('Lỗi kết nối máy chủ!', false);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  const warehouseUnits = data?.units.filter((u) => u.status === 'warehouse') ?? [];
  const togglePick = (id: string) => {
    setSelectedUnitIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-cyan-500/40 bg-[#0A1322] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0E1A2E] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Factory className="h-6 w-6 text-cyan-400" />
            <div>
              <h2 className="text-base font-extrabold tracking-wide text-white">
                TRUNG TÂM ĐIỀU HÀNH NHÀ MÁY EV & VẬN CHUYỂN SHOWROOM
              </h2>
              <p className="text-[11px] text-cyan-200/80">
                Quy trình 12 bước khép kín · 100% SQLite thời gian thực · Đồng bộ 3D & kho Showroom
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onStartProductionTour && (
              <button
                onClick={() => {
                  onClose();
                  onStartProductionTour();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-500 px-3 py-1.5 text-xs font-black text-[#061121] shadow hover:brightness-110"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> GIỚI THIỆU QUY TRÌNH SẢN XUẤT Ô TÔ ĐIỆN
              </button>
            )}
            <button onClick={load} className="rounded-lg border border-white/15 bg-white/5 p-2 hover:bg-white/10" title="Làm mới">
              <RefreshCw className="h-4 w-4 text-cyan-300" />
            </button>
            <button onClick={onClose} className="rounded-lg border border-rose-500/40 bg-rose-500/20 p-2 hover:bg-rose-500/35">
              <X className="h-4 w-4 text-rose-200" />
            </button>
          </div>
        </div>

        {/* Toast */}
        {msg && (
          <div className={`mx-5 mt-3 rounded-xl border px-3.5 py-2 text-xs font-bold ${msg.ok ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200' : 'border-rose-400/50 bg-rose-500/20 text-rose-200'}`}>
            {msg.text}
          </div>
        )}

        {/* Live KPI Strip */}
        {data && (
          <div className="grid grid-cols-3 gap-2.5 px-5 pt-3.5 sm:grid-cols-6">
            {[
              ['Đang sản xuất', data.stats.producing + data.stats.pending + data.stats.paused, 'text-amber-300'],
              ['Chờ / Lỗi QC', data.stats.qc_pending + data.stats.qc_failed, 'text-rose-300'],
              ['Kho thành phẩm', data.stats.warehouse, 'text-emerald-300'],
              ['Đang vận chuyển', data.stats.loading + data.stats.in_transit + data.stats.unloading, 'text-cyan-300'],
              ['Showroom T1', data.stats.showroom, 'text-[#FDE68A]'],
              ['Đã bán', data.stats.sold, 'text-emerald-400']
            ].map(([label, val, cls]) => (
              <div key={String(label)} className="rounded-xl border border-white/10 bg-[#101D33] px-3 py-2">
                <div className="text-[10px] font-semibold text-slate-400">{label}</div>
                <div className={`text-xl font-black ${cls}`}>{val}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 px-5 pt-3">
          {([
            ['production', Factory, 'Sản xuất & Kiểm định (12 bước)'],
            ['shipping', Truck, 'Điều phối Xe tải & Showroom'],
            ['history', Clock, 'Lịch sử hoạt động']
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                tab === id
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'production' && data && (
            <div className="space-y-4">
              {/* Create Order Form */}
              <div className="rounded-2xl border border-cyan-500/30 bg-[#0F1C31] p-4">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-cyan-300">
                  <Plus className="h-4 w-4" /> TẠO LỆNH SẢN XUẤT XE ĐIỆN MỚI
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold text-slate-400">MẪU XE</label>
                    <select
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      className="rounded-lg border border-white/15 bg-[#08101D] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {MODELS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold text-slate-400">MÀU SƠN</label>
                    <select
                      value={color.name}
                      onChange={(e) => setColor(COLORS.find((c) => c.name === e.target.value) || COLORS[0])}
                      className="rounded-lg border border-white/15 bg-[#08101D] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {COLORS.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold text-slate-400">SỐ LƯỢNG (1–8)</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="w-20 rounded-lg border border-white/15 bg-[#08101D] px-3 py-1.5 text-xs font-bold text-white"
                    />
                  </div>
                  <button
                    disabled={busy}
                    onClick={() =>
                      callApi('/api/factory/orders', { modelName, colorName: color.name, colorHex: color.hex, quantity }, `Đã tạo lệnh sản xuất ${quantity} xe ${modelName}!`)
                    }
                    className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:brightness-110"
                  >
                    + TẠO LỆNH SẢN XUẤT
                  </button>
                </div>
              </div>

              {/* Unit Pipeline Table */}
              <div className="space-y-2">
                {data.units.map((u) => {
                  const pct = Math.round((u.currentStep / 12) * 100);
                  return (
                    <div key={u.id} className="rounded-xl border border-white/10 bg-[#0F1B2E] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="h-4 w-4 rounded-full border border-white/40" style={{ backgroundColor: u.colorHex }} />
                          <span className="font-mono text-xs font-extrabold text-white">{u.unitCode}</span>
                          <span className="text-xs font-bold text-cyan-200">{u.modelName}</span>
                          <span className="text-[11px] text-slate-400">({u.colorName})</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeStyle(u.status)}`}>
                            {statusVi(u.status)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(u.status === 'pending') && (
                            <button disabled={busy} onClick={() => callApi(`/api/factory/units/${u.id}/start`, {}, `Đã bắt đầu ${u.unitCode}`)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-500">
                              <Play className="h-3 w-3" /> Bắt đầu
                            </button>
                          )}
                          {u.status === 'producing' && (
                            <>
                              <button disabled={busy} onClick={() => callApi(`/api/factory/units/${u.id}/pause`, {}, `Đã tạm dừng ${u.unitCode}`)} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold hover:bg-amber-500">
                                <Pause className="h-3 w-3" /> Tạm dừng
                              </button>
                              <button disabled={busy} onClick={() => callApi(`/api/factory/units/${u.id}/advance`, {}, `Đã chuyển ${u.unitCode} sang bước tiếp theo`)} className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-bold hover:bg-cyan-500">
                                <FastForward className="h-3 w-3" /> Bước tiếp theo
                              </button>
                            </>
                          )}
                          {(u.status === 'paused' || u.status === 'qc_failed') && (
                            <button disabled={busy} onClick={() => callApi(`/api/factory/units/${u.id}/resume`, {}, `Đã tiếp tục ${u.unitCode}`)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-500">
                              <Play className="h-3 w-3" /> Tiếp tục
                            </button>
                          )}
                          {(u.status === 'qc_pending' || u.status === 'qc_failed') && (
                            <>
                              <button disabled={busy} onClick={() => callApi(`/api/factory/units/${u.id}/qc`, { passed: true }, `${u.unitCode} đạt QC → nhập Kho thành phẩm!`)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-500">
                                <CheckCircle2 className="h-3 w-3" /> Đạt QC & Nhập kho
                              </button>
                              <button disabled={busy} onClick={() => callApi(`/api/factory/units/${u.id}/qc`, { passed: false, note: 'Cần kiểm tra pin & sơn lại' }, `Đã giữ ${u.unitCode} lại kiểm tra!`)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500">
                                <AlertTriangle className="h-3 w-3" /> Báo lỗi QC
                              </button>
                            </>
                          )}
                          {u.status === 'showroom' && (
                            <button disabled={busy} onClick={() => callApi(`/api/factory/units/${u.id}/sell`, { customerName: 'Khách hàng Showroom AT' }, `Đã bán xe ${u.unitCode}!`)} className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37] px-2.5 py-1 text-[11px] font-extrabold text-[#0B1730] hover:brightness-110">
                              <ShoppingBag className="h-3 w-3" /> Bán xe Showroom
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                          <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[11px] font-bold text-slate-300">
                          Bước {u.currentStep}/12 · {u.stepName}
                        </span>
                      </div>
                      {u.qcNote && <div className="mt-1 text-[10px] text-slate-400">Ghi chú: {u.qcNote}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'shipping' && data && (
            <div className="space-y-4">
              {/* Create Shipment Order */}
              <div className="rounded-2xl border border-emerald-500/30 bg-[#0F1C31] p-4">
                <div className="mb-2 text-xs font-extrabold text-emerald-300">
                  TẠO LỆNH VẬN CHUYỂN TỪ KHO THÀNH PHẨM → SHOWROOM TRỤ SỞ CHÍNH
                </div>
                <div className="mb-3 flex flex-wrap gap-2">
                  {warehouseUnits.length === 0 ? (
                    <span className="text-xs text-slate-400">Chưa có xe đạt QC trong kho thành phẩm. Hãy hoàn tất kiểm định ở tab Sản xuất!</span>
                  ) : (
                    warehouseUnits.map((u) => {
                      const picked = selectedUnitIds.includes(u.id);
                      return (
                        <button
                          key={u.id}
                          onClick={() => togglePick(u.id)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                            picked ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200' : 'border-white/15 bg-white/5 text-slate-300'
                          }`}
                        >
                          {picked ? '✓ ' : ''}{u.unitCode} · {u.modelName}
                        </button>
                      );
                    })
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={truckId}
                    onChange={(e) => setTruckId(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#08101D] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    {data.trucks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({statusVi(t.status)})
                      </option>
                    ))}
                  </select>
                  <button
                    disabled={busy || selectedUnitIds.length === 0}
                    onClick={async () => {
                      const ok = await callApi('/api/factory/shipments', { unitIds: selectedUnitIds, truckId }, 'Đã tạo lệnh vận chuyển & đang xếp xe lên rơ-moóc!');
                      if (ok) setSelectedUnitIds([]);
                    }}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-40"
                  >
                    TẠO LỆNH VẬN CHUYỂN ({selectedUnitIds.length} xe)
                  </button>
                </div>
              </div>

              {/* Active Shipments */}
              <div className="space-y-2">
                {data.shipments.length === 0 ? (
                  <p className="text-xs text-slate-400">Chưa có chuyến vận chuyển nào.</p>
                ) : (
                  data.shipments.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0F1B2E] p-3">
                      <div>
                        <span className="font-mono text-xs font-extrabold text-white">{s.shipmentCode}</span>
                        <span className="mx-2 text-xs text-cyan-300">{s.truckId}</span>
                        <span className="text-xs text-slate-300">({s.unitIds.length} xe điện)</span>
                        <span className={`ml-2 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeStyle(s.status)}`}>
                          {statusVi(s.status)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(s.status === 'loading' || s.status === 'interrupted') && (
                          <button
                            disabled={busy}
                            onClick={async () => {
                              const ok = await callApi(`/api/factory/shipments/${s.id}/depart`, {}, `Chuyến ${s.shipmentCode} đã xuất phát!`);
                              if (ok) { onFollowTruck(); onClose(); }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-bold hover:bg-cyan-500"
                          >
                            <Navigation className="h-3 w-3" /> XUẤT PHÁT & THEO DÕI 3D
                          </button>
                        )}
                        {s.status === 'in_transit' && (
                          <>
                            <button onClick={() => { onFollowTruck(); onClose(); }} className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold hover:bg-blue-500">
                              Xem xe tải 3D
                            </button>
                            <button disabled={busy} onClick={() => callApi(`/api/factory/shipments/${s.id}/interrupt`, {}, 'Đã mô phỏng tạm gián đoạn vận chuyển')} className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500">
                              Tạm dừng tuyến
                            </button>
                            <button disabled={busy} onClick={() => callApi(`/api/factory/shipments/${s.id}/unload`, {}, 'Xe tải đã tới trụ sở & đang hạ dốc dỡ xe!')} className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold hover:bg-amber-500">
                              Đến HQ & Dỡ xe
                            </button>
                          </>
                        )}
                        {(s.status === 'unloading' || s.status === 'in_transit') && (
                          <button disabled={busy} onClick={() => callApi(`/api/factory/shipments/${s.id}/receive`, {}, `Đã tiếp nhận ${s.shipmentCode} vào Showroom Tầng 1!`)} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-500">
                            TIẾP NHẬN VÀO SHOWROOM
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'history' && data && (
            <div className="space-y-2">
              {data.events.map((ev) => (
                <div key={ev.id} className="rounded-xl border border-white/10 bg-[#0F1B2E] px-3.5 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyan-200">{ev.title}</span>
                    <span className="text-[10px] text-slate-400">{new Date(ev.createdAt).toLocaleString('vi-VN')}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-300">{ev.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
