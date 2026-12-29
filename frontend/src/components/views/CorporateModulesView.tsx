import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Factory,
  ShieldCheck,
  Boxes,
  ShieldAlert,
  Plus,
  Trash2,
  Search
} from 'lucide-react';
import {
  ComponentItem,
  EvWarranty,
  ProductionOrder,
  QualityCheck,
  RdProject
} from '../../types';

interface CorporateModulesViewProps {
  mode: 'rd' | 'production' | 'qc' | 'components' | 'warranty';
}

const fmtVnd = (n: number) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + ' ₫';

export const CorporateModulesView: React.FC<CorporateModulesViewProps> = ({ mode }) => {
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [rdList, setRdList] = useState<RdProject[]>([]);
  const [prodList, setProdList] = useState<ProductionOrder[]>([]);
  const [qcList, setQcList] = useState<QualityCheck[]>([]);
  const [compList, setCompList] = useState<ComponentItem[]>([]);
  const [wrList, setWrList] = useState<EvWarranty[]>([]);

  const [newName, setNewName] = useState('');
  const [newModel, setNewModel] = useState('AT S1 Long Range AWD');
  const [newQty, setNewQty] = useState(5);
  const [newExtra, setNewExtra] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const load = async () => {
    try {
      if (mode === 'rd') setRdList(await (await fetch('/api/rd-projects')).json());
      if (mode === 'production') setProdList(await (await fetch('/api/production-orders')).json());
      if (mode === 'qc') setQcList(await (await fetch('/api/quality-checks')).json());
      if (mode === 'components') setCompList(await (await fetch('/api/components')).json());
      if (mode === 'warranty') setWrList(await (await fetch('/api/warranties')).json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
    setSearch('');
  }, [mode]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'rd') {
        const res = await fetch('/api/rd-projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: newName || 'Nghiên cứu Pin AT Gen 3', targetModel: newModel, summary: newExtra || 'Dữ liệu giả lập của dự án.' })
        });
        if (!res.ok) throw new Error();
        notify('Đã thêm dự án R&D mới');
      } else if (mode === 'production') {
        const res = await fetch('/api/production-orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ modelName: newModel, quantity: newQty, lineName: newExtra || 'Dây chuyền A1 – Sedan' })
        });
        if (!res.ok) throw new Error();
        notify('Đã phát lệnh sản xuất EV mới tại Nhà máy');
      } else if (mode === 'qc') {
        const res = await fetch('/api/quality-checks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ modelName: newModel, vin: newName || `AT${Date.now().toString().slice(-6)}`, note: newExtra || 'Kiểm tra an toàn pin & điện cao áp.' })
        });
        if (!res.ok) throw new Error();
        notify('Đã ghi nhận phiếu kiểm định QC');
      } else if (mode === 'components') {
        const res = await fetch('/api/components', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sku: `EV-${Date.now().toString().slice(-4)}`, name: newName || 'Cell Pin 21700 NCM', quantity: newQty, supplier: newExtra || 'AT Battery Gigaline' })
        });
        if (!res.ok) throw new Error();
        notify('Đã nhập linh kiện vào kho nhà máy');
      } else if (mode === 'warranty') {
        const res = await fetch('/api/warranties', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ customerName: newName || 'Khách hàng AT VIP', modelName: newModel, issue: newExtra || 'Kiểm tra độ chai pin SoH định kỳ.' })
        });
        if (!res.ok) throw new Error();
        notify('Đã tạo hồ sơ bảo hành xe điện');
      }
      setNewName('');
      setNewExtra('');
      load();
    } catch {
      notify('Không thể lưu dữ liệu – vui lòng kiểm tra lại!');
    }
  };

  const handleDelete = async (endpoint: string, id: string) => {
    await fetch(`${endpoint}/${id}`, { method: 'DELETE' });
    notify('Đã xóa bản ghi');
    load();
  };

  const q = search.toLowerCase();
  const meta = {
    rd: { title: 'Nghiên cứu & Phát triển (R&D)', sub: 'Công nghệ Pin thể rắn, Truyền động 800V & AT Pilot AI (dữ liệu giả lập)', icon: Cpu },
    production: { title: 'Quản lý Sản xuất Nhà máy EV', sub: 'Điều phối dây chuyền lắp ráp 5 dòng thuần điện BEV tại ANH TUẤN MOTORS FACTORY', icon: Factory },
    qc: { title: 'Quản lý Chất lượng (QC)', sub: 'Kiểm định pin cao áp, motor điện & an toàn xuất xưởng', icon: ShieldCheck },
    components: { title: 'Linh kiện & Tồn kho Nhà máy', sub: 'Pack pin, động cơ e-Axle 800V, chip ADAS và màn hình OLED', icon: Boxes },
    warranty: { title: 'Bảo hành Xe Điện (10 Năm Pin EV)', sub: 'Theo dõi SoH pin, OTA phần mềm và cổng sạc nhanh CCS2', icon: ShieldAlert }
  }[mode];
  const Icon = meta.icon;

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed right-6 top-20 z-50 rounded-xl border border-cyan-400/60 bg-[#0B1730] px-4 py-2 text-xs font-bold text-cyan-200 shadow-2xl">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/25 bg-[#101E32] p-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">{meta.title}</h2>
            <p className="text-xs text-slate-400">{meta.sub}</p>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm..."
            className="rounded-xl border border-cyan-500/25 bg-[#07111F] pl-8 pr-3 py-1.5 text-xs text-white focus:border-cyan-400 outline-none"
          />
        </div>
      </div>

      {/* Quick Create Bar */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 rounded-2xl border border-cyan-500/20 bg-[#0C1829] p-3.5">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={
            mode === 'rd' ? 'Tên dự án R&D...' :
            mode === 'qc' ? 'Số VIN kiểm định...' :
            mode === 'components' ? 'Tên linh kiện mới...' :
            mode === 'warranty' ? 'Tên khách hàng...' : 'Ghi chú lệnh sản xuất...'
          }
          className="rounded-lg border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
        />
        <select
          value={newModel}
          onChange={(e) => setNewModel(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
        >
          <option>AT S1 Long Range AWD</option>
          <option>AT X1 Dual-Motor AWD</option>
          <option>AT R1 Track GT 800V</option>
          <option>AT M1 Family Lounge</option>
          <option>AT T1 Utility 4x4</option>
        </select>
        {mode === 'production' || mode === 'components' ? (
          <input
            type="number"
            min={1}
            value={newQty}
            onChange={(e) => setNewQty(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            placeholder="Số lượng"
          />
        ) : (
          <input
            value={newExtra}
            onChange={(e) => setNewExtra(e.target.value)}
            placeholder="Mô tả / ghi chú..."
            className="rounded-lg border border-slate-700 bg-[#07111F] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
          />
        )}
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-2 text-xs font-extrabold text-white hover:brightness-110 transition">
          <Plus className="h-3.5 w-3.5" />
          Thêm mới
        </button>
      </form>

      {/* Data Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {mode === 'rd' &&
          rdList.filter((r) => (r.name + r.targetModel).toLowerCase().includes(q)).map((r) => (
            <div key={r.id} className="rounded-2xl border border-cyan-500/20 bg-[#101E32] p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-emerald-300">{r.code} · {r.phase}</span>
                  <h3 className="text-sm font-bold text-white">{r.name}</h3>
                </div>
                <button onClick={() => handleDelete('/api/rd-projects', r.id)} className="text-slate-500 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
              </div>
              <p className="text-xs text-slate-300">{r.summary}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Dòng xe: <b className="text-cyan-200">{r.targetModel}</b></span>
                <span>Ngân sách: <b className="text-[#FDE68A]">{fmtVnd(r.budgetVnd)}</b></span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400" style={{ width: `${r.progress}%` }} />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Phụ trách: {r.leadName || 'R&D'}</span>
                <span className="font-bold text-emerald-300">{r.progress}% · {r.status}</span>
              </div>
            </div>
          ))}

        {mode === 'production' &&
          prodList.filter((p) => (p.modelName + p.orderCode + p.lineName).toLowerCase().includes(q)).map((p) => (
            <div key={p.id} className="rounded-2xl border border-cyan-500/20 bg-[#101E32] p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-cyan-300">{p.orderCode} · {p.lineName}</span>
                  <h3 className="text-sm font-bold text-white">{p.modelName}</h3>
                </div>
                <button onClick={() => handleDelete('/api/production-orders', p.id)} className="text-slate-500 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Số lượng: <b className="text-white">{p.quantity} xe BEV</b></span>
                <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200">{p.stage}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${p.progress}%` }} />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Giám sát: {p.supervisorName || 'Sản xuất'}</span>
                <span className="font-bold text-[#FDE68A]">{p.progress}% · {p.status}</span>
              </div>
            </div>
          ))}

        {mode === 'qc' &&
          qcList.filter((c) => (c.modelName + c.vin + c.checkCode).toLowerCase().includes(q)).map((c) => (
            <div key={c.id} className="rounded-2xl border border-cyan-500/20 bg-[#101E32] p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-emerald-300">{c.checkCode} · {c.vin}</span>
                  <h3 className="text-sm font-bold text-white">{c.modelName}</h3>
                </div>
                <button onClick={() => handleDelete('/api/quality-checks', c.id)} className="text-slate-500 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
              </div>
              <p className="text-xs text-slate-300">{c.note}</p>
              <div className="flex gap-2 text-[10px] font-bold">
                <span className={`px-2 py-0.5 rounded ${c.batteryOk ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>Pin {c.batteryOk ? 'OK' : 'Lỗi'}</span>
                <span className={`px-2 py-0.5 rounded ${c.powertrainOk ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>Motor {c.powertrainOk ? 'OK' : 'Lỗi'}</span>
                <span className={`px-2 py-0.5 rounded ${c.safetyOk ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>An toàn {c.safetyOk ? 'OK' : 'Cần chỉnh'}</span>
              </div>
              <div className="text-[11px] text-slate-400">Điểm QC: <b className="text-white">{c.score}/100</b> · {c.status}</div>
            </div>
          ))}

        {mode === 'components' &&
          compList.filter((c) => (c.name + c.sku + c.category).toLowerCase().includes(q)).map((c) => (
            <div key={c.id} className="rounded-2xl border border-cyan-500/20 bg-[#101E32] p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-amber-300">{c.sku} · {c.category}</span>
                  <h3 className="text-sm font-bold text-white">{c.name}</h3>
                </div>
                <button onClick={() => handleDelete('/api/components', c.id)} className="text-slate-500 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className={c.quantity <= c.minStock ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>
                  Tồn kho: {c.quantity} {c.quantity <= c.minStock ? '(Sắp hết!)' : ''}
                </span>
                <span className="text-[#FDE68A]">{fmtVnd(c.unitPriceVnd)}</span>
              </div>
              <div className="text-[10px] text-slate-400">{c.warehouseZone} · NCC: {c.supplier}</div>
            </div>
          ))}

        {mode === 'warranty' &&
          wrList.filter((w) => (w.customerName + w.modelName + w.claimCode).toLowerCase().includes(q)).map((w) => (
            <div key={w.id} className="rounded-2xl border border-cyan-500/20 bg-[#101E32] p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-cyan-300">{w.claimCode} · {w.warrantyType}</span>
                  <h3 className="text-sm font-bold text-white">{w.customerName}</h3>
                </div>
                <button onClick={() => handleDelete('/api/warranties', w.id)} className="text-slate-500 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="text-xs text-slate-300">{w.modelName} · VIN: {w.vin}</div>
              <p className="text-xs text-slate-400">{w.issue}</p>
              <div className="flex justify-between text-[10px]">
                <span className="text-emerald-300 font-bold">{w.status}</span>
                <span className="text-slate-400">Hết hạn: {w.expiryDate}</span>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
