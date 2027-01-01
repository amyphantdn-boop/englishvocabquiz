import { QuestionType, QuizOption, QuizQuestion, VocabItem } from '../types/vocab';

const LABELS: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function maskWordInSentence(sentence: string, word: string): string {
  const regex = new RegExp(`\\b${escapeRegExp(word)}\\w*\\b`, 'gi');
  if (regex.test(sentence)) {
    return sentence.replace(regex, '_______');
  }
  return `${sentence} (Từ cần điền: _______)`;
}

function pickDistractors(target: VocabItem, pool: VocabItem[], count = 3): VocabItem[] {
  const others = pool.filter((v) => v.id !== target.id);
  const samePos = shuffle(others.filter((v) => v.partOfSpeech === target.partOfSpeech));
  const sameUnit = shuffle(
    others.filter((v) => v.unitId === target.unitId && v.partOfSpeech !== target.partOfSpeech)
  );
  const remaining = shuffle(
    others.filter((v) => v.unitId !== target.unitId && v.partOfSpeech !== target.partOfSpeech)
  );

  const selected: VocabItem[] = [];
  for (const candidate of [...samePos, ...sameUnit, ...remaining]) {
    if (selected.length >= count) break;
    if (!selected.some((s) => s.id === candidate.id)) {
      selected.push(candidate);
    }
  }
  return selected;
}

function buildOptions(
  target: VocabItem,
  distractors: VocabItem[],
  mode: 'meaning' | 'word'
): QuizOption[] {
  const raw = shuffle([target, ...distractors]).slice(0, 4);
  return raw.map((item, idx) => ({
    id: `${target.id}-opt-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    label: LABELS[idx] ?? 'A',
    text: mode === 'meaning' ? item.meaningVi : item.word,
    meaningVi: item.meaningVi,
    sourceWord: item.word,
    isCorrect: item.id === target.id,
  }));
}

export function generateQuizQuestions(
  selectedWords: VocabItem[],
  allWords: VocabItem[],
  desiredPerWord = 1
): QuizQuestion[] {
  const pool = allWords.length >= 4 ? allWords : selectedWords;
  const questionTypes: QuestionType[] = ['en_to_vi', 'def_to_en', 'fill_blank', 'audio_to_en'];
  const questions: QuizQuestion[] = [];

  const shuffledWords = shuffle(selectedWords);

  shuffledWords.forEach((item, index) => {
    for (let round = 0; round < desiredPerWord; round++) {
      const type = questionTypes[(index + round) % questionTypes.length];
      const distractors = pickDistractors(item, pool, 3);
      const isMeaningOption = type === 'en_to_vi';
      const options = buildOptions(item, distractors, isMeaningOption ? 'meaning' : 'word');
      const correctOption = options.find((o) => o.isCorrect) ?? options[0];

      let typeLabel = 'Chọn nghĩa tiếng Việt';
      let prompt = '';
      let promptSubtext: string | undefined;
      let wordForAudio: string | undefined;

      switch (type) {
        case 'en_to_vi':
          typeLabel = 'Chọn nghĩa tiếng Việt';
          prompt = `Từ "${item.word}" (${item.partOfSpeech}) có nghĩa phù hợp nhất là gì?`;
          promptSubtext = item.ipa !== '—' ? `Phát âm: ${item.ipa}` : undefined;
          wordForAudio = item.word;
          break;
        case 'def_to_en':
          typeLabel = 'Chọn từ từ định nghĩa Anh';
          prompt = item.definitionEn;
          promptSubtext = 'Chọn từ vựng tiếng Anh khớp nhất với định nghĩa trên.';
          break;
        case 'fill_blank':
          typeLabel = 'Điền từ vào câu ví dụ';
          prompt = maskWordInSentence(item.exampleEn, item.word);
          promptSubtext = `Gợi ý nghĩa câu: ${item.exampleVi}`;
          break;
        case 'audio_to_en':
          typeLabel = 'Nghe phát âm & chọn từ';
          prompt = 'Nhấn nút nghe để phát âm thanh, sau đó chọn đúng từ tiếng Anh bạn nghe được.';
          promptSubtext = item.ipa !== '—' ? `Loại từ: ${item.partOfSpeech}` : undefined;
          wordForAudio = item.word;
          break;
      }

      const collocationNote =
        item.collocations && item.collocations.length > 0
          ? ` Cụm từ hay đi kèm: ${item.collocations.join(', ')}.`
          : '';

      questions.push({
        uid: `q-${item.id}-${type}-${round}-${Math.random().toString(36).slice(2, 7)}`,
        vocabId: item.id,
        unitId: item.unitId,
        unitTitle: item.unitTitle,
        type,
        typeLabel,
        prompt,
        promptSubtext,
        wordForAudio,
        imageUrl: item.imageUrl,
        options,
        correctOptionId: correctOption.id,
        explanationCorrect: `"${item.word}" (${item.partOfSpeech}, ${item.ipa}) mang nghĩa "${item.meaningVi}". Nghĩa tiếng Anh: ${item.definitionEn}${collocationNote}`,
        distinctionTip:
          item.tipVi ||
          item.nuance ||
          `Hãy đọc lại câu mẫu: "${item.exampleEn}" (${item.exampleVi}).`,
      });
    }
  });

  return shuffle(questions);
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatScore10(score: number): string {
  return Number.isInteger(score) ? `${score}` : score.toFixed(1).replace(/\.0$/, '');
}
