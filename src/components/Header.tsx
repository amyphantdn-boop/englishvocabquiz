import { BookOpen, History, Play } from 'lucide-react';
import { AppView } from '../types/vocab';

interface HeaderProps {
  view: AppView;
  historyCount: number;
  onNavigate: (view: AppView) => void;
  onOpenHistory: () => void;
  onQuickStartPractice: () => void;
}

export function Header({
  view,
  historyCount,
  onNavigate,
  onOpenHistory,
  onQuickStartPractice,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8E9] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <BookOpen className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="text-base font-bold tracking-tight text-[#142022] sm:text-lg">
            Ôn Từ Vựng Tiếng Anh
          </span>
        </button>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#526569] md:flex">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
              view === 'home'
                ? 'border-[#0F766E] text-[#142022]'
                : 'border-transparent hover:text-[#142022]'
            }`}
          >
            Trang chủ
          </button>
          <button
            type="button"
            onClick={() => onNavigate('syllabus')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
              view === 'syllabus'
                ? 'border-[#0F766E] text-[#142022]'
                : 'border-transparent hover:text-[#142022]'
            }`}
          >
            Đề cương từ vựng
          </button>
          <button
            type="button"
            onClick={onQuickStartPractice}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
              view === 'quiz' || view === 'result'
                ? 'border-[#0F766E] text-[#142022]'
                : 'border-transparent hover:text-[#142022]'
            }`}
          >
            Trắc nghiệm
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#D8E1E3] bg-[#F8FAFB] px-3.5 text-xs font-semibold text-[#2E4044] whitespace-nowrap transition-colors hover:border-[#B9C8CB] hover:bg-[#EFF4F5] sm:px-4 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <History className="h-4 w-4 text-[#526569]" />
            <span className="hidden sm:inline">Lịch sử làm bài</span>
            <span className="sm:hidden">Lịch sử</span>
            {historyCount > 0 && (
              <span className="tabular-nums text-[#0F766E]">({historyCount})</span>
            )}
          </button>

          <button
            type="button"
            onClick={onQuickStartPractice}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#C2592B] px-3.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#A94B22] sm:px-4 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2592B]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Vào Phần ôn tập</span>
          </button>
        </div>
      </div>
    </header>
  );
}
