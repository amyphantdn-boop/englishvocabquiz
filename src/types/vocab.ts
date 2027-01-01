export type AppView = 'home' | 'syllabus' | 'quiz' | 'result';

export type QuizMode = 'practice' | 'exam';

export type VoiceAccent = 'en-US' | 'en-GB';

export type QuestionType = 'en_to_vi' | 'def_to_en' | 'fill_blank' | 'audio_to_en';

export interface VocabItem {
  id: string;
  unitId: string;
  unitTitle: string;
  unitScope: string;
  word: string;
  partOfSpeech: string;
  ipa: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  definitionEn: string;
  nuance?: string;
  collocations?: string[];
  tipVi?: string;
  imageUrl?: string;
}

export interface UnitSummary {
  unitId: string;
  unitTitle: string;
  unitScope: string;
  wordCount: number;
}

export interface QuizOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  meaningVi: string;
  sourceWord: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  uid: string;
  vocabId: string;
  unitId: string;
  unitTitle: string;
  type: QuestionType;
  typeLabel: string;
  prompt: string;
  promptSubtext?: string;
  wordForAudio?: string;
  imageUrl?: string;
  options: QuizOption[];
  correctOptionId: string;
  explanationCorrect: string;
  distinctionTip: string;
  isRequeued?: boolean;
}

export interface PracticeQuestionState {
  selectedWrongIds: string[];
  solved: boolean;
  retryCount: number;
  requeuedScheduled: boolean;
}

export interface MissedWordRecord {
  word: string;
  meaningVi: string;
  typeLabel: string;
  wrongAttempts: number;
}

export interface AttemptRecord {
  id: string;
  mode: QuizMode;
  timestamp: string;
  unitTitles: string[];
  totalQuestions: number;
  correctCount: number;
  score10: number;
  durationSec: number;
  totalRetries: number;
  missedWords: MissedWordRecord[];
}

export type FeedbackCategory = 'change' | 'question' | 'bug';

export interface FeedbackEntry {
  id: string;
  category: FeedbackCategory;
  contextLabel: string;
  content: string;
  timestamp: string;
  resolved: boolean;
}

