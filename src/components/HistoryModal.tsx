import { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Trash2, X } from 'lucide-react';
import { AttemptRecord } from '../types/vocab';
import { formatDuration, formatScore10 } from '../utils/quizGenerator';

interface HistoryModalProps {
  open: boolean;
  history: AttemptRecord[];
  onClose: () => void;
  onClearHistory: () => void;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function HistoryModal({
  open,
  history,
  onClose,
  onClearHistory,
}: HistoryModalProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142022]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DCE4E6] bg-white shadow-xl animate-fade-slide">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDF1F2] px-5 py-4 sm:px-6">
          <div>
            <h2 id="history-modal-title" className="text-lg font-bold text-[#142022]">
              Lịch sử làm bài
            </h2>
            <p className="mt-0.5 text-xs text-[#64787C] tabular-nums">
              Đã lưu {history.length} lượt trên trình duyệt (localStorage).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64787C] hover:bg-[#F1F5F6] hover:text-[#142022]"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4DFE1] bg-[#FAFBFB] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#1E2F33]">
                Chưa có lịch sử làm bài nào.
              </p>
              <p className="mt-1 text-xs text-[#64787C]">
                Hãy hoàn thành một lượt Luyện tập hoặc Kiểm tra để theo dõi điểm số tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((rec) => {
                const isExpanded = expandedId === rec.id;
                const isExam = rec.mode === 'exam';
                return (
                  <div
                    key={rec.id}
                    className="overflow-hidden rounded-xl border border-[#E2E8E9] bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                      className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-[#FAFBFB]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`rounded-md px-2 py-0.5 font-semibold ${
                              isExam
                                ? 'bg-[#FFF4EE] text-[#A94B22]'
                                : 'bg-[#E6F5F3] text-[#0B5D56]'
                            }`}
                          >
                            {isExam ? 'Kiểm tra' : 'Luyện tập'}
                          </span>
                          <span className="text-[#64787C] tabular-nums">
                            {formatDateTime(rec.timestamp)}
                          </span>
                          <span aria-hidden="true" className="text-[#C2D0D3]">·</span>
                          <span className="inline-flex items-center gap-1 font-mono text-[#526569] tabular-nums">
                            <Clock className="h-3 w-3" />
                            {formatDuration(rec.durationSec)}
                          </span>
                        </div>
                        <p className="mt-1.5 truncate text-sm font-semibold text-[#142022]">
                          {rec.unitTitles.join(' · ')}
                        </p>
                        <p className="mt-0.5 text-xs text-[#64787C] tabular-nums">
                          Đúng {rec.correctCount}/{rec.totalQuestions} câu
                          {rec.totalRetries > 0 ? ` · Làm lại ${rec.totalRetries} lần` : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span
                          className={`text-xl font-bold tabular-nums ${
                            rec.score10 >= 5 ? 'text-[#0F766E]' : 'text-[#BE123C]'
                          }`}
                        >
                          {formatScore10(rec.score10)}
                          <span className="text-xs font-medium text-[#64787C]">/10</span>
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-[#7A8F94]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#7A8F94]" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[#EDF1F2] bg-[#F8FAFB] px-4 py-3 text-xs text-[#33464A]">
                        {rec.missedWords.length === 0 ? (
                          <p className="font-medium text-[#0B5D56]">
                            Xuất sắc! Bạn không mắc lỗi sai nào trong lượt này.
                          </p>
                        ) : (
                          <div>
                            <p className="font-semibold text-[#1E2F33]">
                              Các từ cần ôn lại ({rec.missedWords.length}):
                            </p>
                            <ul className="mt-1.5 space-y-1">
                              {rec.missedWords.map((mw, i) => (
                                <li key={`${rec.id}-mw-${i}`} className="flex flex-wrap gap-x-2">
                                  <strong className="text-[#BE123C]">{mw.word}</strong>
                                  <span>— {mw.meaningVi}</span>
                                  <span className="text-[#64787C]">({mw.typeLabel})</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#EDF1F2] bg-[#FAFBFB] px-5 py-3.5 sm:px-6">
          {history.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#BE123C]">Xóa toàn bộ lịch sử?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="h-8 rounded-lg bg-[#BE123C] px-3 text-xs font-semibold text-white hover:bg-[#9F1239]"
                >
                  Xóa hết
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-8 rounded-lg border border-[#D4DFE1] bg-white px-2.5 text-xs font-medium text-[#526569]"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#BE123C] hover:bg-[#FFF1F2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa lịch sử</span>
              </button>
            )
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-[#D4DFE1] bg-white px-4 text-sm font-semibold text-[#1E2F33] hover:bg-[#F1F5F6]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
