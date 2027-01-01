import {
  ArrowLeft,
  BookText,
  CheckCircle2,
  Clock,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  AttemptRecord,
  QuizQuestion,
  VoiceAccent,
} from '../types/vocab';
import { formatDuration, formatScore10 } from '../utils/quizGenerator';
import { speakText } from '../utils/speech';

interface ResultViewProps {
  record: AttemptRecord;
  questions: QuizQuestion[];
  examAnswers: Record<string, string>;
  accent: VoiceAccent;
  onRetrySameMode: () => void;
  onOpenSyllabus: () => void;
  onBackHome: () => void;
}

export function ResultView({
  record,
  questions,
  examAnswers,
  accent,
  onRetrySameMode,
  onOpenSyllabus,
  onBackHome,
}: ResultViewProps) {
  const isExam = record.mode === 'exam';
  const passed = record.score10 >= 5;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 animate-fade-slide">
      {/* Summary Card */}
      <section className="rounded-2xl border border-[#E2E8E9] bg-white p-6 shadow-[0_1px_3px_rgba(20,32,34,0.04)] sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-[0.06em] ${
                isExam ? 'text-[#C2592B]' : 'text-[#0F766E]'
              }`}
            >
              {isExam ? 'Kết quả bài kiểm tra' : 'Hoàn thành phiên luyện tập'}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#142022] sm:text-3xl">
              {isExam
                ? passed
                  ? 'Kết quả đã được lưu vào lịch sử'
                  : 'Hãy xem lại giải thích và thử lại'
                : 'Bạn đã hoàn tất toàn bộ câu hỏi'}
            </h1>
            <p className="mt-2 text-sm text-[#5B7074]">
              Phạm vi: {record.unitTitles.join(' · ')}
            </p>
          </div>

          <div
            className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-7 py-5 ${
              isExam
                ? passed
                  ? 'border-[#99D5CE] bg-[#EFFAF8] text-[#0B5D56]'
                  : 'border-[#FDA4AF] bg-[#FFF1F2] text-[#BE123C]'
                : 'border-[#99D5CE] bg-[#EFFAF8] text-[#0B5D56]'
            }`}
          >
            <span className="text-4xl font-bold tabular-nums leading-none">
              {formatScore10(record.score10)}
              <span className="ml-0.5 text-lg font-medium opacity-75">/10</span>
            </span>
            <span className="mt-1.5 text-xs font-semibold">
              {isExam ? 'Điểm hệ 10' : 'Độ chính xác lần đầu'}
            </span>
          </div>
        </div>

        {/* Clean Metrics Strip */}
        <div className="mt-7 grid grid-cols-2 gap-4 border-t border-[#EDF1F2] pt-6 sm:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-[#64787C]">Số câu đúng</p>
            <p className="mt-1 text-xl font-bold text-[#142022] tabular-nums">
              {record.correctCount} / {record.totalQuestions}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#64787C]">Thời gian làm bài</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xl font-bold text-[#142022] tabular-nums">
              <Clock className="h-4 w-4 text-[#64787C]" />
              {formatDuration(record.durationSec)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#64787C]">Số lần làm lại</p>
            <p className="mt-1 text-xl font-bold text-[#142022] tabular-nums">
              {record.totalRetries}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#64787C]">Từ cần ôn thêm</p>
            <p className="mt-1 text-xl font-bold text-[#C2592B] tabular-nums">
              {record.missedWords.length}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetrySameMode}
            className={`inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition-colors ${
              isExam
                ? 'bg-[#C2592B] hover:bg-[#A94B22]'
                : 'bg-[#0F766E] hover:bg-[#0D655E]'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isExam ? 'Làm lại bài kiểm tra' : 'Luyện tập lượt mới'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSyllabus}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D4DFE1] bg-white px-5 text-sm font-semibold text-[#1E2F33] transition-colors hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E]"
          >
            <BookText className="h-4 w-4" />
            <span>Xem đề cương</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-[#526569] transition-colors hover:bg-[#ECF1F2] hover:text-[#142022]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay về trang chủ</span>
          </button>
        </div>
      </section>

      {/* Detailed Question Review */}
      <section className="mt-6">
        <h2 className="mb-4 text-lg font-bold text-[#142022]">
          Chi tiết từng câu & Giải thích
        </h2>

        <div className="space-y-3.5">
          {questions.map((q, index) => {
            const chosenId = examAnswers[q.uid];
            const chosenOpt = q.options.find((o) => o.id === chosenId);
            const correctOpt = q.options.find((o) => o.isCorrect);
            const isCorrect = isExam
              ? chosenId === q.correctOptionId
              : !record.missedWords.some(
                  (m) => m.word === correctOpt?.sourceWord && m.typeLabel === q.typeLabel
                );

            return (
              <article
                key={q.uid}
                className="rounded-2xl border border-[#E2E8E9] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5B7074]">
                      <span className="font-bold text-[#142022] tabular-nums">Câu {index + 1}</span>
                      <span aria-hidden="true" className="text-[#C2D0D3]">·</span>
                      <span className="text-[#0F766E]">{q.unitTitle}</span>
                      <span aria-hidden="true" className="text-[#C2D0D3]">·</span>
                      <span>{q.typeLabel}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-[#142022]">
                      {q.prompt}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {correctOpt && (
                      <button
                        type="button"
                        onClick={() => speakText(correctOpt.sourceWord, accent, 0.92)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D8E1E3] text-[#526569] hover:border-[#99D5CE] hover:text-[#0F766E]"
                        title="Nghe phát âm từ đúng"
                        aria-label={`Nghe phát âm ${correctOpt.sourceWord}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        isCorrect
                          ? 'bg-[#E6F5F3] text-[#0B5D56]'
                          : 'bg-[#FFF1F2] text-[#BE123C]'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Đúng</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{isExam ? 'Sai' : 'Cần ôn lại'}</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {isExam && (
                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm">
                    <p className="text-[#526569]">
                      Bạn chọn:{' '}
                      <strong className={isCorrect ? 'text-[#0F766E]' : 'text-[#BE123C]'}>
                        {chosenOpt ? `${chosenOpt.label}. ${chosenOpt.text}` : 'Chưa trả lời'}
                      </strong>
                    </p>
                    {!isCorrect && correctOpt && (
                      <p className="text-[#526569]">
                        Đáp án đúng:{' '}
                        <strong className="text-[#0F766E]">
                          {correctOpt.label}. {correctOpt.text}
                        </strong>
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-3 rounded-xl bg-[#F5F8F8] p-3.5 text-xs leading-relaxed text-[#2E4044] sm:text-[13px]">
                  <p>
                    <strong className="font-semibold text-[#0B5D56]">Giải thích: </strong>
                    {q.explanationCorrect}
                  </p>
                  <p className="mt-1">
                    <strong className="font-semibold text-[#1E3335]">Mẹo phân biệt: </strong>
                    {q.distinctionTip}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
