import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { FeedbackDrawer } from './components/FeedbackDrawer';
import { Header } from './components/Header';
import { HistoryModal } from './components/HistoryModal';
import { HomeView } from './components/HomeView';
import { ImportModal } from './components/ImportModal';
import { QuizView } from './components/QuizView';
import { ResultView } from './components/ResultView';
import { SyllabusView } from './components/SyllabusView';
import { SAMPLE_VOCAB } from './data/sampleVocab';
import {
  AppView,
  AttemptRecord,
  MissedWordRecord,
  PracticeQuestionState,
  QuizMode,
  QuizOption,
  QuizQuestion,
  UnitSummary,
  VocabItem,
  VoiceAccent,
} from './types/vocab';
import { FontScale } from './utils/assistant';
import { generateQuizQuestions } from './utils/quizGenerator';
import { stopSpeech } from './utils/speech';
import {
  loadHistory,
  loadVocabDeck,
  saveHistory,
  saveVocabDeck,
} from './utils/storage';

function buildUnits(vocab: VocabItem[]): UnitSummary[] {
  const map = new Map<string, UnitSummary>();
  vocab.forEach((item) => {
    const existing = map.get(item.unitId);
    if (existing) {
      existing.wordCount += 1;
    } else {
      map.set(item.unitId, {
        unitId: item.unitId,
        unitTitle: item.unitTitle,
        unitScope: item.unitScope || 'Chủ đề từ vựng',
        wordCount: 1,
      });
    }
  });
  return Array.from(map.values());
}

function isSameAsSample(vocab: VocabItem[]): boolean {
  if (vocab.length !== SAMPLE_VOCAB.length) return false;
  return vocab.every((item, i) => item.id === SAMPLE_VOCAB[i]?.id);
}

export default function App() {
  const [vocab, setVocab] = useState<VocabItem[]>(() => loadVocabDeck());
  const [history, setHistory] = useState<AttemptRecord[]>(() => loadHistory());
  const [view, setView] = useState<AppView>('home');
  const [accent, setAccent] = useState<VoiceAccent>('en-US');
  const [questionsPerWord, setQuestionsPerWord] = useState<1 | 2>(1);

  const units = useMemo(() => buildUnits(vocab), [vocab]);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>(() =>
    buildUnits(loadVocabDeck()).map((u) => u.unitId)
  );

  // Quiz state
  const [quizMode, setQuizMode] = useState<QuizMode>('practice');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [practiceStates, setPracticeStates] = useState<Record<string, PracticeQuestionState>>({});
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});
  const [lastRecord, setLastRecord] = useState<AttemptRecord | null>(null);

  // Modals, font scale & toast
  const [fontScale, setFontScale] = useState<FontScale>(() => {
    try {
      const saved = localStorage.getItem('vocab_lab_font_scale_v1');
      if (saved === 'large' || saved === 'xlarge') return saved;
    } catch {
      // Ignore
    }
    return 'normal';
  });
  const [showImport, setShowImport] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  // Persist vocab deck changes
  useEffect(() => {
    saveVocabDeck(vocab);
  }, [vocab]);

  // Persist history changes
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  // Apply & persist font scale
  useEffect(() => {
    const px = fontScale === 'xlarge' ? '18.5px' : fontScale === 'large' ? '17px' : '16px';
    document.documentElement.style.fontSize = px;
    try {
      localStorage.setItem('vocab_lab_font_scale_v1', fontScale);
    } catch {
      // Ignore
    }
  }, [fontScale]);

  // Keep selectedUnitIds synced if units are deleted/replaced
  useEffect(() => {
    const validIds = new Set(units.map((u) => u.unitId));
    setSelectedUnitIds((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      return filtered.length > 0 ? filtered : units.map((u) => u.unitId);
    });
  }, [units]);

  // Quiz timer
  useEffect(() => {
    if (view !== 'quiz') return;
    const interval = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [view]);

  const selectedWords = useMemo(
    () => vocab.filter((item) => selectedUnitIds.includes(item.unitId)),
    [vocab, selectedUnitIds]
  );

  const handleToggleUnit = (unitId: string) => {
    setSelectedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  };

  const handleToggleAllUnits = () => {
    if (selectedUnitIds.length === units.length) {
      setSelectedUnitIds([]);
    } else {
      setSelectedUnitIds(units.map((u) => u.unitId));
    }
  };

  const startQuiz = (mode: QuizMode) => {
    stopSpeech();
    const targetWords = selectedWords.length > 0 ? selectedWords : vocab;
    if (targetWords.length === 0) {
      notify('Chưa có từ vựng nào để tạo câu hỏi.');
      return;
    }
    const generated = generateQuizQuestions(targetWords, vocab, questionsPerWord);
    setQuizMode(mode);
    setQuestions(generated);
    setCurrentIndex(0);
    setElapsedSec(0);
    setPracticeStates({});
    setExamAnswers({});
    setLastRecord(null);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPracticeOption = (question: QuizQuestion, option: QuizOption) => {
    const current: PracticeQuestionState = practiceStates[question.uid] || {
      selectedWrongIds: [],
      solved: false,
      retryCount: 0,
      requeuedScheduled: false,
    };

    if (current.solved || current.selectedWrongIds.includes(option.id)) return;

    if (option.isCorrect) {
      setPracticeStates((prev) => ({
        ...prev,
        [question.uid]: {
          ...current,
          solved: true,
        },
      }));
      return;
    }

    // Wrong option: force retry AND requeue once randomly later if not already a requeued copy
    const shouldRequeue = !question.isRequeued && !current.requeuedScheduled;
    setPracticeStates((prev) => ({
      ...prev,
      [question.uid]: {
        ...current,
        selectedWrongIds: [...current.selectedWrongIds, option.id],
        retryCount: current.retryCount + 1,
        requeuedScheduled: current.requeuedScheduled || shouldRequeue,
      },
    }));

    if (shouldRequeue) {
      const cloned: QuizQuestion = {
        ...question,
        uid: `${question.uid}-retry-${Date.now().toString(36)}`,
        isRequeued: true,
      };
      setQuestions((prev) => {
        const nextList = [...prev];
        const minPos = Math.min(currentIndex + 2, nextList.length);
        const insertPos =
          minPos >= nextList.length
            ? nextList.length
            : minPos + Math.floor(Math.random() * (nextList.length - minPos + 1));
        nextList.splice(insertPos, 0, cloned);
        return nextList;
      });
    }
  };

  const handleSelectExamOption = (question: QuizQuestion, option: QuizOption) => {
    setExamAnswers((prev) => ({
      ...prev,
      [question.uid]: option.id,
    }));
  };

  const handleSubmitExam = () => {
    stopSpeech();
    let correctCount = 0;
    const missedWords: MissedWordRecord[] = [];

    questions.forEach((q) => {
      const chosenId = examAnswers[q.uid];
      const correctOpt = q.options.find((o) => o.isCorrect);
      if (chosenId === q.correctOptionId) {
        correctCount += 1;
      } else if (correctOpt) {
        missedWords.push({
          word: correctOpt.sourceWord,
          meaningVi: correctOpt.meaningVi,
          typeLabel: q.typeLabel,
          wrongAttempts: 1,
        });
      }
    });

    const total = questions.length;
    const score10 = total > 0 ? Math.round((correctCount / total) * 100) / 10 : 0;
    const unitTitles = Array.from(new Set(questions.map((q) => q.unitTitle)));

    const record: AttemptRecord = {
      id: `exam-${Date.now()}`,
      mode: 'exam',
      timestamp: new Date().toISOString(),
      unitTitles,
      totalQuestions: total,
      correctCount,
      score10,
      durationSec: elapsedSec,
      totalRetries: 0,
      missedWords,
    };

    setLastRecord(record);
    setHistory((prev) => [record, ...prev].slice(0, 50));
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishPractice = () => {
    stopSpeech();
    const originalQuestions = questions.filter((q) => !q.isRequeued);
    let firstTryCorrect = 0;
    let totalRetries = 0;
    const missedWords: MissedWordRecord[] = [];

    questions.forEach((q) => {
      const st = practiceStates[q.uid];
      if (st) totalRetries += st.retryCount;
    });

    originalQuestions.forEach((q) => {
      const st = practiceStates[q.uid];
      const correctOpt = q.options.find((o) => o.isCorrect);
      if (st && st.retryCount === 0 && st.solved) {
        firstTryCorrect += 1;
      } else if (correctOpt) {
        missedWords.push({
          word: correctOpt.sourceWord,
          meaningVi: correctOpt.meaningVi,
          typeLabel: q.typeLabel,
          wrongAttempts: st?.retryCount ?? 1,
        });
      }
    });

    const total = originalQuestions.length || questions.length;
    const score10 = total > 0 ? Math.round((firstTryCorrect / total) * 100) / 10 : 0;
    const unitTitles = Array.from(new Set(questions.map((q) => q.unitTitle)));

    const record: AttemptRecord = {
      id: `prac-${Date.now()}`,
      mode: 'practice',
      timestamp: new Date().toISOString(),
      unitTitles,
      totalQuestions: total,
      correctCount: firstTryCorrect,
      score10,
      durationSec: elapsedSec,
      totalRetries,
      missedWords,
    };

    setLastRecord(record);
    setHistory((prev) => [record, ...prev].slice(0, 50));
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImport = (items: VocabItem[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setVocab(items);
      const newUnitIds = Array.from(new Set(items.map((i) => i.unitId)));
      setSelectedUnitIds(newUnitIds);
      notify(`Đã thay thế bộ từ bằng ${items.length} từ mới.`);
    } else {
      setVocab((prev) => {
        const merged = [...prev, ...items];
        return merged;
      });
      setSelectedUnitIds((prev) => {
        const nextSet = new Set(prev);
        items.forEach((i) => nextSet.add(i.unitId));
        return Array.from(nextSet);
      });
      notify(`Đã thêm ${items.length} từ vựng mới vào bộ.`);
    }
  };

  const handleResetSample = () => {
    setVocab(SAMPLE_VOCAB);
    setSelectedUnitIds(buildUnits(SAMPLE_VOCAB).map((u) => u.unitId));
    notify('Đã khôi phục 8 từ vựng mẫu (3 Unit).');
  };

  const handleDeleteWord = (wordId: string) => {
    setVocab((prev) => {
      const next = prev.filter((item) => item.id !== wordId);
      if (next.length === 0) {
        notify('Không thể xóa từ cuối cùng. Hãy thêm từ mới trước.');
        return prev;
      }
      notify('Đã xóa từ khỏi đề cương.');
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    notify('Đã xóa toàn bộ lịch sử làm bài.');
  };

  const initialSyllabusFilter =
    selectedUnitIds.length === 1 ? selectedUnitIds[0] : 'all';

  return (
    <div className="min-h-screen bg-[#F4F6F7] pb-20 text-[#142022]">
      <Header
        view={view}
        historyCount={history.length}
        onNavigate={(next) => {
          stopSpeech();
          setView(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenHistory={() => setShowHistory(true)}
        onQuickStartPractice={() => startQuiz('practice')}
      />

      {view === 'home' && (
        <HomeView
          units={units}
          selectedUnitIds={selectedUnitIds}
          totalWords={vocab.length}
          selectedWordCount={selectedWords.length}
          questionsPerWord={questionsPerWord}
          accent={accent}
          onToggleUnit={handleToggleUnit}
          onToggleAllUnits={handleToggleAllUnits}
          onChangeQuestionsPerWord={setQuestionsPerWord}
          onChangeAccent={setAccent}
          onStartQuiz={startQuiz}
          onOpenSyllabus={() => {
            setView('syllabus');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenImport={() => setShowImport(true)}
          onResetSample={handleResetSample}
          isDefaultSample={isSameAsSample(vocab)}
        />
      )}

      {view === 'syllabus' && (
        <SyllabusView
          words={vocab}
          units={units}
          initialUnitFilter={initialSyllabusFilter}
          accent={accent}
          onChangeAccent={setAccent}
          onDeleteWord={handleDeleteWord}
          onOpenImport={() => setShowImport(true)}
          onBackHome={() => {
            setView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onStartQuiz={() => startQuiz('practice')}
        />
      )}

      {view === 'quiz' && (
        <QuizView
          mode={quizMode}
          questions={questions}
          currentIndex={currentIndex}
          elapsedSec={elapsedSec}
          accent={accent}
          practiceStates={practiceStates}
          examAnswers={examAnswers}
          onChangeAccent={setAccent}
          onSelectPracticeOption={handleSelectPracticeOption}
          onSelectExamOption={handleSelectExamOption}
          onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          onNext={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
          onJumpTo={(idx) => setCurrentIndex(idx)}
          onSubmitExam={handleSubmitExam}
          onFinishPractice={handleFinishPractice}
          onExit={() => {
            stopSpeech();
            setView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {view === 'result' && lastRecord && (
        <ResultView
          record={lastRecord}
          questions={lastRecord.mode === 'exam' ? questions : questions.filter((q) => !q.isRequeued)}
          examAnswers={examAnswers}
          accent={accent}
          onRetrySameMode={() => startQuiz(lastRecord.mode)}
          onOpenSyllabus={() => {
            setView('syllabus');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackHome={() => {
            setView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <ImportModal
        open={showImport}
        currentCount={vocab.length}
        onClose={() => setShowImport(false)}
        onImport={handleImport}
        onResetSample={handleResetSample}
      />

      <HistoryModal
        open={showHistory}
        history={history}
        onClose={() => setShowHistory(false)}
        onClearHistory={handleClearHistory}
      />

      <FeedbackDrawer
        open={showFeedback}
        accent={accent}
        contextLabel={
          view === 'home'
            ? 'Trang chủ — Chọn phạm vi'
            : view === 'syllabus'
            ? 'Đề cương từ vựng'
            : view === 'result'
            ? 'Màn hình kết quả'
            : questions[currentIndex]
            ? `Câu ${currentIndex + 1}/${questions.length} (${quizMode === 'practice' ? 'Luyện tập' : 'Kiểm tra'} · ${questions[currentIndex].unitTitle})`
            : 'Bài tập trắc nghiệm'
        }
        assistantContext={{
          vocab,
          view,
          quizMode,
          currentQuestion: view === 'quiz' ? questions[currentIndex] : undefined,
          accent,
          fontScale,
          onSetFontScale: (scale) => {
            setFontScale(scale);
            notify(
              scale === 'normal'
                ? 'Đã đưa cỡ chữ về mặc định.'
                : `Đã tăng cỡ chữ (${scale === 'large' ? 'Lớn' : 'Rất lớn'}).`
            );
          },
          onSetAccent: (next) => {
            setAccent(next);
            notify(`Đã đổi giọng đọc sang ${next}.`);
          },
          onAddWord: (word, meaningVi, pos = 'từ') => {
            const newItem: VocabItem = {
              id: `quick-${Date.now()}`,
              unitId: 'bo-tu-tu-nhap',
              unitTitle: 'Bộ từ tự nhập',
              unitScope: 'Thêm nhanh qua Trợ lý',
              word,
              partOfSpeech: pos,
              ipa: '—',
              meaningVi,
              exampleEn: `Please practice using "${word}" accurately in context.`,
              exampleVi: `Hãy luyện dùng từ "${word}" (${meaningVi}) chính xác trong ngữ cảnh.`,
              definitionEn: `English term corresponding to "${meaningVi}".`,
              tipVi: `Ghi nhớ nghĩa cốt lõi của "${word}": ${meaningVi}.`,
            };
            setVocab((prev) => [...prev, newItem]);
            setSelectedUnitIds((prev) =>
              prev.includes('bo-tu-tu-nhap') ? prev : [...prev, 'bo-tu-tu-nhap']
            );
            notify(`Đã thêm "${word}" vào bộ từ.`);
          },
          onUpdateWordMeaning: (word, newMeaning) => {
            const lower = word.toLowerCase();
            let found = false;
            setVocab((prev) =>
              prev.map((item) => {
                if (item.word.toLowerCase() === lower) {
                  found = true;
                  return { ...item, meaningVi: newMeaning };
                }
                return item;
              })
            );
            if (found) notify(`Đã sửa nghĩa của "${word}".`);
            return found;
          },
          onDeleteWordByName: (word) => {
            const lower = word.toLowerCase();
            let removed = false;
            setVocab((prev) => {
              const target = prev.find((i) => i.word.toLowerCase() === lower);
              if (!target || prev.length <= 1) return prev;
              removed = true;
              return prev.filter((i) => i.id !== target.id);
            });
            if (removed) notify(`Đã xóa từ "${word}".`);
            return removed;
          },
          onOpenImport: () => {
            setShowFeedback(false);
            setShowImport(true);
          },
          onNavigate: (next) => {
            stopSpeech();
            setView(next);
            setShowFeedback(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
          onStartQuiz: (mode) => {
            setShowFeedback(false);
            startQuiz(mode);
          },
          onResetSample: handleResetSample,
          onClearHistory: handleClearHistory,
        }}
        onClose={() => setShowFeedback(false)}
      />

      {/* Compact Floating Assistant Trigger */}
      <button
        type="button"
        onClick={() => setShowFeedback(true)}
        className="fixed right-4 bottom-4 z-40 inline-flex h-11 items-center gap-2 rounded-2xl border border-[#D4DFE1] bg-white px-4 text-xs font-semibold text-[#1E2F33] shadow-[0_6px_20px_rgba(20,32,34,0.12)] transition-all hover:-translate-y-0.5 hover:border-[#0F766E] hover:text-[#0F766E] sm:right-6 sm:bottom-6 sm:text-sm"
        aria-label="Mở trợ lý và tự chỉnh ngay trên web"
      >
        <MessageSquare className="h-4 w-4 text-[#0F766E]" />
        <span className="whitespace-nowrap">Trợ lý & Hỏi đáp</span>
      </button>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#142022] px-4 py-2.5 text-sm font-medium text-white shadow-lg animate-fade-slide"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
