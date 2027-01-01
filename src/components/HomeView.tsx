import {
  BookText,
  Check,
  ClipboardCheck,
  Plus,
  RotateCcw,
  Target,
} from 'lucide-react';
import { QuizMode, UnitSummary, VoiceAccent } from '../types/vocab';

interface HomeViewProps {
  units: UnitSummary[];
  selectedUnitIds: string[];
  totalWords: number;
  selectedWordCount: number;
  questionsPerWord: 1 | 2;
  accent: VoiceAccent;
  onToggleUnit: (unitId: string) => void;
  onToggleAllUnits: () => void;
  onChangeQuestionsPerWord: (val: 1 | 2) => void;
  onChangeAccent: (accent: VoiceAccent) => void;
  onStartQuiz: (mode: QuizMode) => void;
  onOpenSyllabus: () => void;
  onOpenImport: () => void;
  onResetSample: () => void;
  isDefaultSample: boolean;
}

export function HomeView({
  units,
  selectedUnitIds,
  totalWords,
  selectedWordCount,
  questionsPerWord,
  accent,
  onToggleUnit,
  onToggleAllUnits,
  onChangeQuestionsPerWord,
  onChangeAccent,
  onStartQuiz,
  onOpenSyllabus,
  onOpenImport,
  onResetSample,
  isDefaultSample,
}: HomeViewProps) {
  const allSelected = units.length > 0 && selectedUnitIds.length === units.length;
  const canStart = selectedWordCount > 0;
  const totalQuizCount = selectedWordCount * questionsPerWord;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 animate-fade-slide">
      {/* Intro Heading + Deck Actions */}
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-[#142022] sm:text-3xl [text-wrap:balance]">
            Chọn phạm vi từ vựng & chế độ ôn luyện
          </h1>
          <p className="mt-2 text-sm text-[#526569] sm:text-[15px]">
            <span>{units.length} Unit</span>
            <span className="mx-2 text-[#B8C6C9]" aria-hidden="true">·</span>
            <span className="tabular-nums">{totalWords} từ vựng hiện có</span>
            <span className="mx-2 text-[#B8C6C9]" aria-hidden="true">·</span>
            <span className="tabular-nums">Đã chọn {selectedWordCount} từ ({totalQuizCount} câu hỏi)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isDefaultSample && (
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D8E1E3] bg-white px-3.5 text-sm font-medium text-[#46595D] whitespace-nowrap transition-colors hover:border-[#B5C4C7] hover:bg-[#F8FAFB]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Khôi phục mẫu</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#99D5CE] bg-[#EFFAF8] px-4 text-sm font-semibold text-[#0F766E] whitespace-nowrap transition-colors hover:bg-[#E1F5F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>Nhập từ vựng</span>
          </button>
        </div>
      </div>

      {/* Main Selection Card */}
      <section className="rounded-2xl border border-[#E2E8E9] bg-white p-5 shadow-[0_1px_3px_rgba(20,32,34,0.04)] sm:p-7">
        {/* Scope Header */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold tracking-[0.04em] text-[#1E2F33] uppercase">
              Phạm vi từ vựng
            </h2>
            <p className="mt-0.5 text-xs text-[#64787C] sm:text-sm">
              Chọn một hoặc nhiều Unit để đưa vào đề cương và bài trắc nghiệm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F6] p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => onChangeAccent('en-US')}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  accent === 'en-US'
                    ? 'bg-white text-[#142022] shadow-sm'
                    : 'text-[#5A6E72] hover:text-[#142022]'
                }`}
              >
                Giọng US
              </button>
              <button
                type="button"
                onClick={() => onChangeAccent('en-GB')}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  accent === 'en-GB'
                    ? 'bg-white text-[#142022] shadow-sm'
                    : 'text-[#5A6E72] hover:text-[#142022]'
                }`}
              >
                Giọng UK
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAllUnits}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8E1E3] bg-white px-3.5 text-xs font-semibold text-[#0F766E] whitespace-nowrap transition-colors hover:border-[#99D5CE] hover:bg-[#F2FBF9]"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>{allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
            </button>
          </div>
        </div>

        {/* Unit Cards Grid */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {units.map((unit) => {
            const checked = selectedUnitIds.includes(unit.unitId);
            return (
              <button
                key={unit.unitId}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onToggleUnit(unit.unitId)}
                className={`group flex min-h-[104px] flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                  checked
                    ? 'border-[#0F766E] bg-[#F0FAF8]'
                    : 'border-[#E2E8E9] bg-white hover:border-[#C2D0D3] hover:bg-[#FAFBFB]'
                }`}
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <span className="text-[15px] font-semibold leading-snug text-[#142022]">
                    {unit.unitTitle}
                  </span>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      checked
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#C2D0D3] bg-white group-hover:border-[#8FA4A8]'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                </div>

                <div className="mt-3 flex flex-col gap-1">
                  <p className="line-clamp-2 text-xs leading-relaxed text-[#5B7074]">
                    {unit.unitScope}
                  </p>
                  <p className="text-xs font-medium text-[#0F766E] tabular-nums">
                    {unit.wordCount} từ vựng
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Question Depth Selector */}
        <div className="mt-6 flex flex-col gap-2 border-t border-[#EDF1F2] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#4C6064]">
            Số câu hỏi sinh tự động từ các từ đã chọn (trộn ngẫu nhiên 4 dạng câu hỏi):
          </p>
          <div className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-[#F1F5F6] p-1 text-xs font-semibold sm:self-auto">
            <button
              type="button"
              onClick={() => onChangeQuestionsPerWord(1)}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap tabular-nums ${
                questionsPerWord === 1
                  ? 'bg-white text-[#142022] shadow-sm'
                  : 'text-[#5A6E72] hover:text-[#142022]'
              }`}
            >
              1 câu / từ ({selectedWordCount} câu)
            </button>
            <button
              type="button"
              onClick={() => onChangeQuestionsPerWord(2)}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap tabular-nums ${
                questionsPerWord === 2
                  ? 'bg-white text-[#142022] shadow-sm'
                  : 'text-[#5A6E72] hover:text-[#142022]'
              }`}
            >
              2 câu / từ ({selectedWordCount * 2} câu)
            </button>
          </div>
        </div>

        {/* Two Large Mode Buttons */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <button
            type="button"
            disabled={!canStart}
            onClick={() => onStartQuiz('practice')}
            className="flex min-h-[100px] items-start gap-4 rounded-2xl bg-[#0F766E] p-5 text-left text-white transition-all duration-150 hover:bg-[#0D655E] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Target className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-base font-bold leading-snug sm:text-lg">
                Chế độ Luyện tập
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-white/85 sm:text-sm">
                Chấm ngay từng câu, sai phải làm lại và lặp lại ngẫu nhiên cho đến khi thuộc.
              </span>
            </div>
          </button>

          <button
            type="button"
            disabled={!canStart}
            onClick={() => onStartQuiz('exam')}
            className="flex min-h-[100px] items-start gap-4 rounded-2xl bg-[#C2592B] p-5 text-left text-white transition-all duration-150 hover:bg-[#A94B22] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2592B]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-base font-bold leading-snug sm:text-lg">
                Chế độ Kiểm tra
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-white/85 sm:text-sm">
                Làm 1 lần toàn bộ câu hỏi, nộp bài chấm điểm hệ 10 và tự động lưu lịch sử.
              </span>
            </div>
          </button>
        </div>

        {/* Full-Width Syllabus Button */}
        <button
          type="button"
          onClick={onOpenSyllabus}
          className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl border border-[#D4DFE1] bg-[#F8FAFB] px-5 py-3.5 text-sm font-semibold text-[#1E2F33] transition-colors hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E] sm:text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <BookText className="h-4.5 w-4.5" />
          <span>Xem đề cương từ vựng & Giải nghĩa đầy đủ</span>
        </button>

        {!canStart && (
          <p className="mt-3 text-center text-xs font-medium text-[#BE123C]">
            Vui lòng chọn ít nhất 1 Unit để bắt đầu luyện tập hoặc kiểm tra.
          </p>
        )}
      </section>

      {/* Compact Guide on Custom Format */}
      <section className="mt-6 rounded-2xl border border-[#E2E8E9] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#142022]">
              Tải lên hoặc dán file danh sách từ vựng của bạn
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5B7074] sm:text-sm">
              Hỗ trợ kéo thả, chọn file hoặc bấm <code className="font-mono text-[#0F766E]">Ctrl+V</code> dán trực tiếp <strong className="text-[#C2592B]">ảnh PNG/JPG/WebP</strong> (tự quét chữ OCR miễn phí) hoặc file <strong className="text-[#1E2F33]">Excel (.xlsx/.xls), CSV/TSV, Word (.docx), TXT, JSON</strong> để web tự sinh đề cương và trắc nghiệm. Bạn cũng có thể sửa trực tiếp mảng <code className="font-mono text-[#0F766E]">SAMPLE_VOCAB</code> trong tệp <code className="font-mono text-[#0F766E]">src/data/sampleVocab.ts</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#D8E1E3] bg-[#F8FAFB] px-4 text-xs font-semibold text-[#1E2F33] whitespace-nowrap transition-colors hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E] sm:text-sm"
          >
            Tải / dán file từ vựng
          </button>
        </div>
      </section>
    </main>
  );
}
