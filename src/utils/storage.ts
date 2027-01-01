import { AttemptRecord, FeedbackEntry, VocabItem } from '../types/vocab';
import { SAMPLE_VOCAB } from '../data/sampleVocab';

const VOCAB_KEY = 'vocab_lab_deck_v1';
const HISTORY_KEY = 'vocab_lab_history_v1';
const FEEDBACK_KEY = 'vocab_lab_feedback_v1';

export function loadVocabDeck(): VocabItem[] {
  try {
    const raw = localStorage.getItem(VOCAB_KEY);
    if (!raw) return SAMPLE_VOCAB;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as VocabItem[];
    }
    return SAMPLE_VOCAB;
  } catch {
    return SAMPLE_VOCAB;
  }
}

export function saveVocabDeck(items: VocabItem[]): void {
  try {
    localStorage.setItem(VOCAB_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadHistory(): AttemptRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as AttemptRecord[];
    }
    return [];
  } catch {
    return [];
  }
}

export function saveHistory(records: AttemptRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadFeedback(): FeedbackEntry[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as FeedbackEntry[];
    }
    return [];
  } catch {
    return [];
  }
}

export function saveFeedback(entries: FeedbackEntry[]): void {
  try {
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
