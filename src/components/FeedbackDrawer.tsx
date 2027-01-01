import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquare,
  Send,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { VoiceAccent } from '../types/vocab';
import {
  AssistantActionContext,
  AssistantMessage,
  runLocalAssistant,
} from '../utils/assistant';
import { speakText } from '../utils/speech';

interface FeedbackDrawerProps {
  open: boolean;
  contextLabel: string;
  assistantContext: AssistantActionContext;
  accent: VoiceAccent;
  onClose: () => void;
}

const WELCOME_MSG: AssistantMessage = {
  id: 'welcome-0',
  role: 'assistant',
  text: 'Chào bạn! Mình là **Trợ lý ngay trên web** (chạy miễn phí, không cần API key). Bạn có thể hỏi nghĩa/phân biệt từ, hỏi lỗi nhập ảnh, hoặc ra lệnh chỉnh nhanh như:\n• **"chữ to lên"** / **"đổi giọng Anh"**\n• **"thêm từ: negotiate | đàm phán"**\n• **"sửa từ pragmatic: thực tế, linh hoạt"**\n• **"tại sao chỉ nhận 8 từ từ ảnh?"**',
  timestamp: new Date().toISOString(),
  actionTag: 'Sẵn sàng hỗ trợ',
};

const QUICK_CHIPS = [
  'Tại sao chỉ nhận 8 từ từ ảnh?',
  'Chữ to lên',
  'Đổi giọng Anh',
  'Giải thích câu này',
  'Mở nhập ảnh',
  'Cách dán nhiều ảnh',
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\n)/g);
  return parts.map((part, idx) => {
    if (part === '\n') return <br key={idx} />;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#0F2A2E]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-[#E6F5F3] px-1 py-0.5 font-mono text-[12px] text-[#0B5D56]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function FeedbackDrawer({
  open,
  contextLabel,
  assistantContext,
  accent,
  onClose,
}: FeedbackDrawerProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  if (!open) return null;

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const reply = runLocalAssistant(trimmed, assistantContext);
    const botMsg: AssistantMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      timestamp: new Date().toISOString(),
      ...reply,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleCopyPrompt = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(`[Vị trí: ${contextLabel}] ${text}`);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#142022]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-drawer-title"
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
              id="assistant-drawer-title"
              className="flex items-center gap-2 text-base font-bold text-[#142022]"
            >
              <MessageSquare className="h-4.5 w-4.5 text-[#0F766E]" />
              <span>Trợ lý & Tự chỉnh ngay</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#0F766E]">
              {contextLabel}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {messages.length > 1 && (
              <button
                type="button"
                onClick={() => setMessages([WELCOME_MSG])}
                title="Làm mới hội thoại"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#7A8F94] hover:bg-[#F1F5F6] hover:text-[#142022]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64787C] hover:bg-[#F1F5F6] hover:text-[#142022]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 space-y-3.5 overflow-y-auto bg-[#F6F8F8] px-4 py-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#0F766E] text-white'
                      : 'border border-[#E2E8E9] bg-white text-[#1E2F33]'
                  }`}
                >
                  {!isUser && msg.actionTag && (
                    <p className="mb-1.5 text-[11px] font-bold text-[#0F766E]">
                      {msg.actionTag}
                    </p>
                  )}
                  <div className="break-words">
                    {isUser ? msg.text : renderFormattedText(msg.text)}
                  </div>

                  {!isUser && (msg.speakWord || msg.copyPrompt) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EDF1F2] pt-2.5">
                      {msg.speakWord && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.speakWord!, accent, 0.92)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DFE1] bg-[#F8FAFB] px-2.5 text-xs font-semibold text-[#1E2F33] hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Nghe &ldquo;{msg.speakWord}&rdquo;</span>
                        </button>
                      )}
                      {msg.copyPrompt && (
                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(msg.id, msg.copyPrompt!)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#C2592B] px-3 text-xs font-semibold text-white hover:bg-[#A94B22]"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Đã chép gửi AI Studio</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Chép gửi AI Studio</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Quick Chips + Input */}
        <div className="border-t border-[#EDF1F2] bg-white px-4 py-3">
          <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendMessage(chip)}
                className="shrink-0 rounded-lg border border-[#DCE4E6] bg-[#F8FAFB] px-2.5 py-1 text-[11px] font-medium text-[#33464A] whitespace-nowrap transition-colors hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E]"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder="Hỏi từ vựng, thắc mắc hoặc gõ lệnh (vd: chữ to lên, thêm từ: ...)"
              className="flex-1 resize-none rounded-xl border border-[#D4DFE1] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#142022] placeholder:text-[#8A9EA2] focus:border-[#0F766E] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Gửi"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-white transition-colors hover:bg-[#0D655E] disabled:opacity-45"
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
