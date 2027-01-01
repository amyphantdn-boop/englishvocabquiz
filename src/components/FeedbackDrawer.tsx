import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  HelpCircle,
  MessageSquarePlus,
  Send,
  Trash2,
  Wrench,
  X,
  AlertTriangle,
} from 'lucide-react';
import { FeedbackCategory, FeedbackEntry } from '../types/vocab';

interface FeedbackDrawerProps {
  open: boolean;
  contextLabel: string;
  entries: FeedbackEntry[];
  onClose: () => void;
  onAdd: (category: FeedbackCategory, content: string, contextLabel: string) => void;
  onToggleResolved: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

const CATEGORY_META: Record<
  FeedbackCategory,
  { label: string; badgeClass: string; placeholder: string }
> = {
  change: {
    label: 'Yêu cầu sửa web',
    badgeClass: 'bg-[#E6F5F3] text-[#0B5D56]',
    placeholder: 'Ví dụ: Tăng cỡ chữ câu ví dụ, đổi màu nút Nộp bài, thêm bộ lọc theo loại từ...',
  },
  question: {
    label: 'Thắc mắc từ vựng',
    badgeClass: 'bg-[#FFF4EE] text-[#A94B22]',
    placeholder: 'Ví dụ: Từ "pragmatic" khác "practical" thế nào? Vì sao câu này chọn B?',
  },
  bug: {
    label: 'Báo lỗi',
    badgeClass: 'bg-[#FFF1F2] text-[#BE123C]',
    placeholder: 'Ví dụ: Nút nghe không phát tiếng ở câu 3, dán ảnh bị lệch dòng...',
  },
};

const QUICK_PROMPTS: Record<FeedbackCategory, string[]> = {
  change: ['Chỉnh lại bố cục / cỡ chữ', 'Thêm tính năng mới', 'Sửa câu mẫu / giải thích'],
  question: ['Cần giải thích kỹ hơn nghĩa từ', 'Phân biệt với từ đồng nghĩa', 'Hỏi về cách phát âm'],
  bug: ['Lỗi nút không bấm được', 'Lỗi đọc file / ảnh', 'Lỗi giao diện trên điện thoại'],
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatEntriesAsText(entries: FeedbackEntry[]): string {
  const lines = ['DANH SÁCH YÊU CẦU & THẮC MẮC (Ôn Từ Vựng Tiếng Anh)', ''];
  entries.forEach((e, i) => {
    const status = e.resolved ? '[Đã xong]' : '[Chờ xử lý]';
    const cat = CATEGORY_META[e.category].label;
    lines.push(`${i + 1}. ${status} ${cat} — ${e.contextLabel} (${formatDate(e.timestamp)})`);
    lines.push(`   ${e.content}`);
    lines.push('');
  });
  return lines.join('\n').trim();
}

export function FeedbackDrawer({
  open,
  contextLabel,
  entries,
  onClose,
  onAdd,
  onToggleResolved,
  onDelete,
  onClearAll,
}: FeedbackDrawerProps) {
  const [tab, setTab] = useState<'new' | 'list'>('new');
  const [category, setCategory] = useState<FeedbackCategory>('change');
  const [content, setContent] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedOneId, setCopiedOneId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const pendingCount = entries.filter((e) => !e.resolved).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    onAdd(category, trimmed, contextLabel);
    setContent('');
    setTab('list');
  };

  const handleCopyAll = async () => {
    if (entries.length === 0) return;
    try {
      await navigator.clipboard.writeText(formatEntriesAsText(entries));
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyOne = async (entry: FeedbackEntry) => {
    try {
      await navigator.clipboard.writeText(
        `[${CATEGORY_META[entry.category].label} — ${entry.contextLabel}]\n${entry.content}`
      );
      setCopiedOneId(entry.id);
      window.setTimeout(() => setCopiedOneId((cur) => (cur === entry.id ? null : cur)), 1600);
    } catch {
      // Ignore
    }
  };

  const handleDownloadTxt = () => {
    if (entries.length === 0) return;
    const blob = new Blob([formatEntriesAsText(entries)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gop-y-on-tu-vung-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#142022]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#DCE4E6] bg-white shadow-2xl animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EDF1F2] px-5 py-4">
          <div>
            <h2
              id="feedback-drawer-title"
              className="flex items-center gap-2 text-base font-bold text-[#142022]"
            >
              <MessageSquarePlus className="h-4.5 w-4.5 text-[#0F766E]" />
              <span>Góp ý & Thắc mắc</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#64787C]">
              Ghi nhanh yêu cầu sửa web hoặc câu hỏi ngay khi đang học (lưu trên máy, chép gửi 1 chạm).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#64787C] hover:bg-[#F1F5F6] hover:text-[#142022]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-[#EDF1F2] px-5 py-2.5">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F6] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('new')}
              className={`rounded-lg py-2 transition-colors ${
                tab === 'new' ? 'bg-white text-[#142022] shadow-sm' : 'text-[#5A6E72]'
              }`}
            >
              Ghi mới
            </button>
            <button
              type="button"
              onClick={() => setTab('list')}
              className={`rounded-lg py-2 transition-colors tabular-nums ${
                tab === 'list' ? 'bg-white text-[#142022] shadow-sm' : 'text-[#5A6E72]'
              }`}
            >
              Đã lưu ({entries.length})
              {pendingCount > 0 ? ` · ${pendingCount} chờ` : ''}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {tab === 'new' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Auto-captured Context */}
              <div className="rounded-xl bg-[#F4F8F8] px-3.5 py-2.5 text-xs text-[#33464A]">
                <span className="font-semibold text-[#142022]">Vị trí hiện tại: </span>
                <span className="text-[#0F766E]">{contextLabel}</span>
              </div>

              {/* Category selector */}
              <div>
                <p className="mb-2 text-xs font-semibold text-[#33464A]">Chọn loại ghi chú</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory('change')}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition-colors ${
                      category === 'change'
                        ? 'border-[#0F766E] bg-[#EFFAF8] text-[#0B5D56]'
                        : 'border-[#DCE4E6] bg-white text-[#526569] hover:border-[#B9C8CB]'
                    }`}
                  >
                    <Wrench className="h-4 w-4" />
                    <span>Sửa web</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategory('question')}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition-colors ${
                      category === 'question'
                        ? 'border-[#C2592B] bg-[#FFF4EE] text-[#A94B22]'
                        : 'border-[#DCE4E6] bg-white text-[#526569] hover:border-[#B9C8CB]'
                    }`}
                  >
                    <HelpCircle className="h-4 w-4" />
                    <span>Thắc mắc</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategory('bug')}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition-colors ${
                      category === 'bug'
                        ? 'border-[#FDA4AF] bg-[#FFF1F2] text-[#BE123C]'
                        : 'border-[#DCE4E6] bg-white text-[#526569] hover:border-[#B9C8CB]'
                    }`}
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <span>Báo lỗi</span>
                  </button>
                </div>
              </div>

              {/* Quick suggestion buttons */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-[#64787C]">Gợi ý điền nhanh</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS[category].map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() =>
                        setContent((prev) =>
                          prev.trim() ? `${prev.trim()}\n- ${promptText}: ` : `${promptText}: `
                        )
                      }
                      className="rounded-lg border border-[#DCE4E6] bg-[#F8FAFB] px-2.5 py-1 text-[11px] font-medium text-[#33464A] transition-colors hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E]"
                    >
                      + {promptText}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message input */}
              <div>
                <label
                  htmlFor="feedback-content"
                  className="mb-1.5 block text-xs font-semibold text-[#33464A]"
                >
                  Nội dung chi tiết
                </label>
                <textarea
                  id="feedback-content"
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={CATEGORY_META[category].placeholder}
                  className="w-full rounded-xl border border-[#D4DFE1] bg-[#FAFBFB] p-3 text-sm leading-relaxed text-[#142022] placeholder:text-[#8A9EA2] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={!content.trim()}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                <span>Lưu ghi chú</span>
              </button>

              <p className="text-center text-[11px] leading-relaxed text-[#64787C]">
                Sau khi ghi xong, qua tab <strong>Đã lưu</strong> bấm <strong>Chép tất cả</strong> rồi dán vào khung chat để mình sửa web hoặc giải đáp ngay cho bạn.
              </p>
            </form>
          ) : entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4DFE1] bg-[#FAFBFB] px-5 py-12 text-center">
              <p className="text-sm font-semibold text-[#1E2F33]">Chưa có ghi chú nào.</p>
              <p className="mt-1 text-xs text-[#64787C]">
                Đang học thấy chỗ nào cần sửa hoặc thắc mắc, bấm nút &ldquo;Ghi mới&rdquo; để lưu lại nhé.
              </p>
              <button
                type="button"
                onClick={() => setTab('new')}
                className="mt-4 h-9 rounded-xl bg-[#0F766E] px-4 text-xs font-semibold text-white hover:bg-[#0D655E]"
              >
                Tạo ghi chú đầu tiên
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => {
                const meta = CATEGORY_META[entry.category];
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      entry.resolved
                        ? 'border-[#E2E8E9] bg-[#F8FAFB] opacity-80'
                        : 'border-[#DCE4E6] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className={`rounded-md px-2 py-0.5 font-semibold ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="text-[#64787C] tabular-nums">
                          {formatDate(entry.timestamp)}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopyOne(entry)}
                          title="Chép ghi chú này"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64787C] hover:bg-[#F1F5F6] hover:text-[#0F766E]"
                        >
                          {copiedOneId === entry.id ? (
                            <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(entry.id)}
                          title="Xóa ghi chú"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-[#94A6AA] hover:bg-[#FFF1F2] hover:text-[#BE123C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-1.5 text-[11px] font-medium text-[#0F766E]">
                      {entry.contextLabel}
                    </p>
                    <p
                      className={`mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#142022] ${
                        entry.resolved ? 'line-through text-[#64787C]' : ''
                      }`}
                    >
                      {entry.content}
                    </p>

                    <button
                      type="button"
                      onClick={() => onToggleResolved(entry.id)}
                      className={`mt-2.5 inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
                        entry.resolved
                          ? 'text-[#0F766E] hover:text-[#0B5D56]'
                          : 'text-[#64787C] hover:text-[#0F766E]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{entry.resolved ? 'Đã xong (nhấn để mở lại)' : 'Đánh dấu đã xong'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions when viewing list */}
        {tab === 'list' && entries.length > 0 && (
          <div className="space-y-2.5 border-t border-[#EDF1F2] bg-[#FAFBFB] px-5 py-3.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-3 text-xs font-semibold text-white hover:bg-[#0D655E]"
              >
                {copiedAll ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedAll ? 'Đã chép tất cả' : 'Chép tất cả gửi'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#D4DFE1] bg-white px-3 text-xs font-semibold text-[#1E2F33] hover:bg-[#F1F5F6]"
              >
                <Download className="h-4 w-4" />
                <span>Tải file .txt</span>
              </button>
            </div>

            {confirmClear ? (
              <div className="flex items-center justify-between rounded-lg bg-[#FFF1F2] px-3 py-1.5 text-xs">
                <span className="font-medium text-[#BE123C]">Xóa hết ghi chú?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="rounded-md bg-[#BE123C] px-2.5 py-1 font-semibold text-white"
                  >
                    Xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-md border border-[#F3C5CE] bg-white px-2.5 py-1 font-medium text-[#526569]"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full text-center text-xs font-medium text-[#BE123C] hover:underline"
              >
                Xóa toàn bộ danh sách
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
