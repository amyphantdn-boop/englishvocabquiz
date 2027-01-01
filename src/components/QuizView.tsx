import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Send,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  PracticeQuestionState,
  QuizMode,
  QuizOption,
  QuizQuestion,
  VoiceAccent,
} from '../types/vocab';
import { formatDuration } from '../utils/quizGenerator';
import { speakText, stopSpeech } from '../utils/speech';

interface QuizViewProps {
  mode: QuizMode;
  questions: QuizQuestion[];
  currentIndex: number;
  elapsedSec: number;
  accent: VoiceAccent;
  practiceStates: Record<string, PracticeQuestionState>;
  examAnswers: Record<string, string>;
  onChangeAccent: (accent: VoiceAccent) => void;
  onSelectPracticeOption: (question: QuizQuestion, option: QuizOption) => void;
  onSelectExamOption: (question: QuizQuestion, option: QuizOption) => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpTo: (index: number) => void;
  onSubmitExam: () => void;
  onFinishPractice: () => void;
  onExit: () => void;
}

export function QuizView({
  mode,
  questions,
  currentIndex,
  elapsedSec,
  accent,
  practiceStates,
  examAnswers,
  onChangeAccent,
  onSelectPracticeOption,
  onSelectExamOption,
  onPrev,
  onNext,
  onJumpTo,
  onSubmitExam,
  onFinishPractice,
  onExit,
}: QuizViewProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const autoPlayedRef = useRef<string | null>(null);

  const question = questions[currentIndex];
  const total = questions.length;
  const isLast = currentIndex === total - 1;

  const pState: PracticeQuestionState =
    (question && practiceStates[question.uid]) || {
      selectedWrongIds: [],
      solved: false,
      retryCount: 0,
      requeuedScheduled: false,
    };

  const selectedExamOptionId = question ? examAnswers[question.uid] : undefined;

  // Completion calculation
  const completedCount =
    mode === 'practice'
      ? questions.filter((q) => practiceStates[q.uid]?.solved).length
      : Object.keys(examAnswers).filter((uid) => questions.some((q) => q.uid === uid)).length;

  const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
  const unansweredExamCount = mode === 'exam' ? total - completedCount : 0;

  const playAudio = (rate = 0.92) => {
    if (!question?.wordForAudio) return;
    setIsSpeaking(true);
    speakText(question.wordForAudio, accent, rate, () => setIsSpeaking(false));
  };

  // Auto-play listening questions once per question slide
  useEffect(() => {
    setConfirmSubmit(false);
    if (question?.type === 'audio_to_en' && question.wordForAudio && autoPlayedRef.current !== question.uid) {
      autoPlayedRef.current = question.uid;
      const timer = window.setTimeout(() => {
        playAudio(0.9);
      }, 180);
      return () => {
        window.clearTimeout(timer);
        stopSpeech();
      };
    }
    return () => {
      stopSpeech();
    };
  }, [question?.uid]);

  // Keyboard shortcuts (1-4 / A-D to answer, Enter to go next)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (!question) return;

      const key = e.key.toUpperCase();
      const map: Record<string, number> = {
        A: 0,
        '1': 0,
        B: 1,
        '2': 1,
        C: 2,
        '3': 2,
        D: 3,
        '4': 3,
      };
      if (key in map) {
        const opt = question.options[map[key]];
        if (!opt) return;
        e.preventDefault();
        if (mode === 'practice') {
          if (!pState.solved && !pState.selectedWrongIds.includes(opt.id)) {
            onSelectPracticeOption(question, opt);
          }
        } else {
          onSelectExamOption(question, opt);
        }
      } else if (e.key === 'Enter') {
        if (mode === 'practice' && pState.solved) {
          e.preventDefault();
          if (isLast) onFinishPractice();
          else onNext();
        } else if (mode === 'exam' && selectedExamOptionId && !isLast) {
          e.preventDefault();
          onNext();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [question, mode, pState, selectedExamOptionId, isLast, onNext, onFinishPractice, onSelectPracticeOption, onSelectExamOption]);

  if (!question) {
    return null;
  }

  const wrongDistractorSummary = question.options.filter((o) => !o.isCorrect);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-slide">
      {/* Top Status & Progress Bar Card */}
      <section className="mb-5 rounded-2xl border border-[#E2E8E9] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-base font-bold text-[#142022] tabular-nums sm:text-lg">
              Câu {currentIndex + 1} / {total}
            </span>
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                mode === 'practice'
                  ? 'bg-[#E6F5F3] text-[#0B5D56]'
                  : 'bg-[#FFF4EE] text-[#A94B22]'
              }`}
            >
              {mode === 'practice' ? 'Luyện tập (Tức thì & Làm lại)' : 'Kiểm tra (Hệ 10)'}
            </span>
            {question.isRequeued && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#92400E]">
                <RotateCcw className="h-3 w-3" />
                <span>Câu lặp lại</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-[#33464A] tabular-nums">
              <Clock className="h-4 w-4 text-[#64787C]" />
              {formatDuration(elapsedSec)}
            </span>
            <span className="text-sm font-bold text-[#0F766E] tabular-nums">
              {progressPct}%
            </span>
            <button
              type="button"
              onClick={onExit}
              className="text-xs font-semibold text-[#64787C] hover:text-[#142022] whitespace-nowrap"
            >
              Thoát
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#E9EFF0]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              mode === 'practice' ? 'bg-[#0F766E]' : 'bg-[#C2592B]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Main Question Card */}
      <section className="rounded-2xl border border-[#E2E8E9] bg-white p-5 shadow-[0_1px_3px_rgba(20,32,34,0.04)] sm:p-7">
        {/* Category / Unit / Question Type line */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#5B7074]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0F766E]">{question.unitTitle}</span>
            <span aria-hidden="true" className="text-[#C2D0D3]">·</span>
            <span>{question.typeLabel}</span>
          </div>

          {question.wordForAudio && (
            <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F6] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => onChangeAccent('en-US')}
                className={`rounded-md px-2 py-1 transition-colors ${
                  accent === 'en-US' ? 'bg-white text-[#142022] shadow-sm' : 'text-[#5A6E72]'
                }`}
              >
                US
              </button>
              <button
                type="button"
                onClick={() => onChangeAccent('en-GB')}
                className={`rounded-md px-2 py-1 transition-colors ${
                  accent === 'en-GB' ? 'bg-white text-[#142022] shadow-sm' : 'text-[#5A6E72]'
                }`}
              >
                UK
              </button>
            </div>
          )}
        </div>

        {/* Prompt */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold leading-snug text-[#142022] sm:text-2xl">
            {question.prompt}
          </h2>

          {question.promptSubtext && (
            <p className="text-sm text-[#5B7074] sm:text-[15px]">{question.promptSubtext}</p>
          )}

          {/* Optional Image Support */}
          {question.imageUrl && (
            <div className="overflow-hidden rounded-xl border border-[#E2E8E9] bg-[#F8FAFB]">
              <img
                src={question.imageUrl}
                alt="Hình ảnh minh họa câu hỏi"
                referrerPolicy="no-referrer"
                className="max-h-56 w-full object-cover"
              />
            </div>
          )}

          {/* Audio Player Block */}
          {question.wordForAudio && (
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl bg-[#F4F8F8] p-3.5">
              <button
                type="button"
                onClick={() => playAudio(0.95)}
                className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
                  isSpeaking
                    ? 'bg-[#0B5D56] text-white'
                    : 'bg-[#0F766E] text-white hover:bg-[#0D655E]'
                }`}
              >
                <Volume2 className="h-4 w-4" />
                <span>{isSpeaking ? 'Đang phát...' : `Nghe phát âm (${accent === 'en-US' ? 'US' : 'UK'})`}</span>
              </button>

              <button
                type="button"
                onClick={() => playAudio(0.68)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4DFE1] bg-white px-3.5 text-sm font-medium text-[#2E4044] transition-colors hover:border-[#99D5CE] hover:text-[#0F766E]"
              >
                <span>Nghe chậm (0.7x)</span>
              </button>
            </div>
          )}
        </div>

        {/* Options Grid (Horizontal row A / B / C / D on desktop) */}
        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {question.options.map((opt) => {
            const isSelectedWrong =
              mode === 'practice' && pState.selectedWrongIds.includes(opt.id);
            const isRevealedCorrect = mode === 'practice' && pState.solved && opt.isCorrect;
            const isExamSelected = mode === 'exam' && selectedExamOptionId === opt.id;

            let optionClasses =
              'border-[#D9E2E4] bg-white text-[#142022] hover:border-[#84BCB6] hover:bg-[#F6FCFB]';
            let badgeClasses = 'bg-[#F0F4F5] text-[#33464A]';

            if (isRevealedCorrect) {
              optionClasses = 'border-[#0F766E] bg-[#ECFDF8] text-[#0B5D56]';
              badgeClasses = 'bg-[#0F766E] text-white';
            } else if (isSelectedWrong) {
              optionClasses = 'border-[#FDA4AF] bg-[#FFF1F2] text-[#BE123C]';
              badgeClasses = 'bg-[#E11D48] text-white';
            } else if (isExamSelected) {
              optionClasses = 'border-[#C2592B] bg-[#FFF4EE] text-[#8E3D1B]';
              badgeClasses = 'bg-[#C2592B] text-white';
            }

            const disabled =
              mode === 'practice' && (pState.solved || isSelectedWrong);

            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() =>
                  mode === 'practice'
                    ? onSelectPracticeOption(question, opt)
                    : onSelectExamOption(question, opt)
                }
                className={`flex min-h-[82px] flex-col items-start justify-between rounded-xl border p-4 text-left transition-all duration-150 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${optionClasses}`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${badgeClasses}`}
                  >
                    {opt.label}
                  </span>
                  {isRevealedCorrect && (
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#0F766E]" />
                  )}
                  {isSelectedWrong && (
                    <XCircle className="h-4.5 w-4.5 shrink-0 text-[#E11D48]" />
                  )}
                </div>

                <span className="mt-3 text-[15px] font-semibold leading-snug">
                  {opt.text}
                </span>
              </button>
            );
          })}
        </div>

        {/* Practice Mode Immediate Feedback Boxes */}
        {mode === 'practice' && !pState.solved && pState.selectedWrongIds.length > 0 && (
          <div className="mt-5 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] p-4 text-sm text-[#9F1239] animate-fade-slide">
            <div className="flex items-start gap-2.5">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D48]" />
              <div>
                <p className="font-bold">
                  Chưa chính xác! Bạn hãy thử chọn lại đáp án khác (Đã thử sai{' '}
                  <span className="tabular-nums">{pState.retryCount}</span> lần).
                </p>
                <p className="mt-1 text-[13px] text-[#BE123C]">
                  Câu này sẽ được tự động lặp lại ngẫu nhiên thêm 1 lần ở phía sau để bạn nhớ chắc hơn.
                </p>
              </div>
            </div>
          </div>
        )}

        {mode === 'practice' && pState.solved && (
          <div className="mt-5 rounded-xl border border-[#99D5CE] bg-[#EFFAF8] p-5 text-sm leading-relaxed text-[#142022] animate-fade-slide">
            <div className="flex items-center gap-2 text-[#0B5D56]">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0F766E]" />
              <p className="text-base font-bold">
                {pState.retryCount > 0
                  ? `Chính xác! (Bạn đã làm lại ${pState.retryCount} lần)`
                  : 'Chính xác!'}
              </p>
            </div>

            <div className="mt-3 space-y-2 text-[#1E3335]">
              <p>
                <strong className="font-bold text-[#0B5D56]">Giải thích: </strong>
                {question.explanationCorrect}
              </p>

              {wrongDistractorSummary.length > 0 && (
                <p className="text-[13px] text-[#3B5255]">
                  <strong className="font-semibold text-[#1E3335]">Các lựa chọn khác: </strong>
                  {wrongDistractorSummary
                    .map((d) => `${d.label}. ${d.sourceWord} (${d.meaningVi})`)
                    .join(' · ')}
                </p>
              )}

              <p className="text-[13px] text-[#3B5255]">
                <strong className="font-semibold text-[#1E3335]">Mẹo phân biệt & ghi nhớ: </strong>
                {question.distinctionTip}
              </p>

              {pState.requeuedScheduled && (
                <p className="pt-1 text-xs font-semibold text-[#92400E]">
                  Lưu ý: Vì có lần chọn sai, câu hỏi này đã được đưa lại vào hàng chờ phía sau để ôn củng cố.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Exam Mode Subtle Hint */}
        {mode === 'exam' && (
          <p className="mt-5 text-xs text-[#64787C]">
            Mẹo: Dùng phím <span className="font-mono font-semibold">A–D</span> hoặc{' '}
            <span className="font-mono font-semibold">1–4</span> để chọn nhanh. Bạn có thể quay lại sửa đáp án trước khi nhấn &ldquo;Nộp bài&rdquo;.
          </p>
        )}

        {/* Footer Controls */}
        <div className="mt-7 flex flex-col gap-3 border-t border-[#EDF1F2] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={onPrev}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D4DFE1] bg-white px-5 text-sm font-semibold text-[#2E4044] transition-colors hover:border-[#A9BFC3] hover:bg-[#F8FAFB] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Câu trước</span>
          </button>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            {mode === 'exam' && (
              confirmSubmit ? (
                <div className="flex items-center gap-2 rounded-xl border border-[#F0C6B1] bg-[#FFF4EE] px-3 py-1.5">
                  <span className="text-xs font-medium text-[#8E3D1B]">
                    {unansweredExamCount > 0
                      ? `Còn ${unansweredExamCount} câu chưa chọn. Vẫn nộp?`
                      : 'Xác nhận nộp bài?'}
                  </span>
                  <button
                    type="button"
                    onClick={onSubmitExam}
                    className="h-8 rounded-lg bg-[#C2592B] px-3 text-xs font-semibold text-white hover:bg-[#A94B22]"
                  >
                    Nộp ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(false)}
                    className="h-8 rounded-lg border border-[#E2C2B1] bg-white px-2.5 text-xs font-medium text-[#526569]"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    unansweredExamCount > 0 ? setConfirmSubmit(true) : onSubmitExam()
                  }
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#C2592B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#A94B22]"
                >
                  <Send className="h-4 w-4" />
                  <span>Nộp bài ({completedCount}/{total})</span>
                </button>
              )
            )}

            {!(mode === 'exam' && isLast) && (
              <button
                type="button"
                disabled={mode === 'practice' && !pState.solved}
                onClick={isLast ? onFinishPractice : onNext}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-45"
              >
                <span>{isLast ? 'Xem kết quả' : 'Câu tiếp theo'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compact Question Navigator Pills in Exam Mode */}
      {mode === 'exam' && (
        <section className="mt-4 rounded-2xl border border-[#E2E8E9] bg-white p-4">
          <div className="mb-2.5 flex items-center justify-between text-xs text-[#5B7074]">
            <span className="font-semibold text-[#1E2F33]">Danh sách câu hỏi</span>
            <span className="tabular-nums">Đã chọn {completedCount}/{total} câu</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => {
              const answered = Boolean(examAnswers[q.uid]);
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.uid}
                  type="button"
                  onClick={() => onJumpTo(idx)}
                  aria-label={`Chuyển đến câu ${idx + 1}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                    isCurrent
                      ? 'border-[#C2592B] bg-[#C2592B] text-white'
                      : answered
                      ? 'border-[#99D5CE] bg-[#EFFAF8] text-[#0B5D56] hover:border-[#0F766E]'
                      : 'border-[#DCE4E6] bg-[#F8FAFB] text-[#64787C] hover:border-[#A9BFC3] hover:text-[#142022]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
