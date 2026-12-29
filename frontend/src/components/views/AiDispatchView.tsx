import React, { useEffect, useState } from 'react';
import { Send, Bot, Sparkles, CheckCircle2, Loader2, Clock } from 'lucide-react';
import { api } from '../../api';
import { ChatMessage, Task } from '../../types';

interface AiDispatchViewProps {
  tasks: Task[];
  onRefresh: () => Promise<void>;
}

const SAMPLE_PROMPTS = [
  'Chủ tịch Nguyễn Anh Tuấn chỉ đạo lập kế hoạch tăng trưởng xe điện BEV quý này.',
  'Phó Chủ tịch Đỗ Chí Hiếu điều phối vận hành toàn khối nhà máy và showroom.',
  'Phòng Kinh doanh lập báo cáo doanh số 5 dòng xe điện AT.',
  'Phòng R&D cập nhật tiến độ pin thể rắn 800V.',
  'Phòng Sản xuất kiểm tra tiến độ dây chuyền lắp ráp nhà máy EV.',
  'Phòng Kiểm soát Chất lượng báo cáo kết quả kiểm định pin BMS.',
  'Phòng Vật tư & Kho vận kiểm tra tồn kho xe điện sẵn sàng giao.',
  'Phòng Marketing đề xuất chiến dịch ra mắt AT R1.',
  'Phòng Kế toán – Tài chính phân tích chi phí và lợi nhuận ròng.',
  'Phòng Nhân sự đánh giá hiệu suất KPI 41 nhân sự.',
  'Phòng CNTT kiểm tra máy chủ và bảo mật hệ thống 3D.',
  'Phòng CSKH tổng hợp yêu cầu bảo hành pin xe điện.'
];

export const AiDispatchView: React.FC<AiDispatchViewProps> = ({ tasks, onRefresh }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadChat = async () => {
    const rows = await api.getCentralChat();
    setMessages(rows);
  };

  useEffect(() => {
    loadChat();
  }, []);

  useEffect(() => {
    const hasActive = tasks.some((t) => t.status === 'pending' || t.status === 'in_progress');
    if (!hasActive) return;
    const timer = setInterval(() => {
      loadChat();
      onRefresh();
    }, 900);
    return () => clearInterval(timer);
  }, [tasks]);

  const handleDispatch = async (text?: string) => {
    const finalPrompt = (text ?? prompt).trim();
    if (!finalPrompt || submitting) return;
    setSubmitting(true);
    try {
      await api.dispatchAiCommand(finalPrompt);
      if (!text) setPrompt('');
      await loadChat();
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const recentTasks = tasks.slice(0, 6);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 h-[calc(100vh-7rem)]">
      <div className="lg:col-span-2 flex flex-col rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm min-h-0">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#0B1730] border border-[#D4AF37] flex items-center justify-center">
              <Bot className="h-5 w-5 text-[#F3D46B]" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1730]">
                Trung tâm Giao việc AI – Chủ tịch Nguyễn Anh Tuấn
              </h2>
              <p className="text-xs text-slate-600">
                Nhập chỉ đạo tiếng Việt → Phân tích & giao đúng phòng ban → Thực thi nghiệp vụ trên SQLite → Báo cáo Chủ tịch & Phó Chủ tịch
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F9FBFD]">
          {messages.map((m) => {
            const isUser = m.sender === 'Người điều hành';
            return (
              <div
                key={m.id}
                className={`rounded-2xl p-3.5 text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                  isUser
                    ? 'ml-12 bg-[#0B1730] text-white'
                    : 'mr-8 bg-white border border-slate-200 text-[#0B1730]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold ${isUser ? 'text-[#F3D46B]' : 'text-[#9A7412]'}`}>
                    {m.sender}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(m.createdAt).toLocaleTimeString('vi-VN')}
                  </span>
                </div>
                {m.message}
              </div>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleDispatch();
          }}
          className="p-3.5 border-t border-slate-200 bg-white flex gap-2"
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Nhập lệnh tiếng Việt (VD: Anna, hãy lập báo cáo doanh số và Ryan kiểm tra kho xe)..."
            className="flex-1 rounded-xl bg-slate-50 border border-slate-300 px-4 py-2.5 text-sm text-[#0B1730] focus:outline-none focus:border-[#D4AF37]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] hover:brightness-105 text-[#0B1730] px-5 py-2.5 text-sm font-extrabold flex items-center gap-2 transition disabled:opacity-50 shadow-sm"
          >
            <Send className="h-4 w-4" />
            Giao việc
          </button>
        </form>
      </div>

      <div className="flex flex-col gap-4 min-h-0 overflow-y-auto">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9A7412] flex items-center gap-1.5 mb-2.5">
            <Sparkles className="h-4 w-4" />
            Lệnh mẫu cho Nhân viên AI ANH TUẤN AUTO
          </h3>
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp}
                onClick={() => handleDispatch(sp)}
                disabled={submitting}
                className="w-full text-left rounded-lg bg-slate-50 hover:bg-[#0B1730] hover:text-white border border-slate-200 hover:border-[#D4AF37] px-3 py-2 text-xs text-[#0B1730] font-medium transition"
              >
                {sp}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex-1 shadow-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B1730] mb-3">
            Tiến độ Nhiệm vụ Trực tiếp
          </h3>
          <div className="space-y-2.5">
            {recentTasks.map((t) => (
              <div key={t.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0B1730] truncate">{t.assigneeName}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      t.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : t.status === 'in_progress'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {t.status === 'completed' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : t.status === 'in_progress' ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {t.progress}%
                  </span>
                </div>
                <p className="text-slate-700 mt-1 line-clamp-2">{t.title}</p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0B1730] to-[#D4AF37] transition-all duration-300"
                    style={{ width: `${t.progress}%` }}
                  />
                </div>
                {t.resultSummary && (
                  <p className="mt-2 text-[11px] text-emerald-700 border-t border-slate-200 pt-1.5">
                    {t.resultSummary}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
