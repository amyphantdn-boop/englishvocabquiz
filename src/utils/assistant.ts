import { AppView, QuizMode, QuizQuestion, VocabItem, VoiceAccent } from '../types/vocab';

export type FontScale = 'normal' | 'large' | 'xlarge';

export interface AssistantActionContext {
  vocab: VocabItem[];
  view: AppView;
  quizMode: QuizMode;
  currentQuestion?: QuizQuestion;
  accent: VoiceAccent;
  fontScale: FontScale;
  onSetFontScale: (scale: FontScale) => void;
  onSetAccent: (accent: VoiceAccent) => void;
  onAddWord: (word: string, meaningVi: string, pos?: string) => void;
  onUpdateWordMeaning: (word: string, newMeaning: string) => boolean;
  onDeleteWordByName: (word: string) => boolean;
  onOpenImport: () => void;
  onNavigate: (view: AppView) => void;
  onStartQuiz: (mode: QuizMode) => void;
  onResetSample: () => void;
  onClearHistory: () => void;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  actionTag?: string;
  speakWord?: string;
  copyPrompt?: string;
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function runLocalAssistant(
  rawInput: string,
  ctx: AssistantActionContext
): Omit<AssistantMessage, 'id' | 'role' | 'timestamp'> {
  const input = rawInput.trim();
  const norm = normalizeText(input);

  // 1. LIVE COMMAND: Add word ("thêm từ: word | nghĩa" or "thêm từ word - nghĩa")
  const addMatch = input.match(
    /^(?:thêm|them|bổ sung|bo sung)\s*(?:từ|tu)?\s*[:\-]?\s*([A-Za-z][A-Za-z\s'-]{0,38})\s*(?:\||-|–|—|:|=)\s*(.+)$/i
  );
  if (addMatch) {
    const word = addMatch[1].trim();
    const meaning = addMatch[2].trim();
    if (word && meaning) {
      ctx.onAddWord(word, meaning);
      return {
        text: `Mình đã tự động thêm từ **"${word}"** với nghĩa **"${meaning}"** vào bộ từ vựng của bạn rồi nhé! Bạn có thể mở Đề cương hoặc làm trắc nghiệm ngay.`,
        actionTag: 'Đã tự thêm từ',
        speakWord: word,
      };
    }
  }

  // 2. LIVE COMMAND: Edit word meaning ("sửa từ analyze: nghĩa mới" or "đổi nghĩa pragmatic = ...")
  const editMatch = input.match(
    /^(?:sửa|sua|đổi nghĩa|doi nghia|cập nhật|cap nhat)\s*(?:từ|tu)?\s*([A-Za-z][A-Za-z\s'-]{0,38})\s*(?:\||-|–|—|:|=|thành|thanh)\s*(.+)$/i
  );
  if (editMatch) {
    const word = editMatch[1].trim();
    const newMeaning = editMatch[2].trim();
    const ok = ctx.onUpdateWordMeaning(word, newMeaning);
    if (ok) {
      return {
        text: `Đã sửa ngay nghĩa của từ **"${word}"** thành **"${newMeaning}"** và lưu vào bộ nhớ trình duyệt.`,
        actionTag: 'Đã tự sửa nghĩa từ',
        speakWord: word,
      };
    }
    return {
      text: `Mình chưa tìm thấy từ **"${word}"** trong bộ hiện tại (${ctx.vocab.length} từ). Bạn kiểm tra lại chính tả hoặc gõ: **thêm từ: ${word} | ${newMeaning}** để thêm mới.`,
    };
  }

  // 3. LIVE COMMAND: Delete word ("xóa từ analyze")
  const delMatch = input.match(/^(?:xóa|xoa|bỏ|bo)\s*(?:từ|tu)\s*([A-Za-z][A-Za-z\s'-]{0,38})$/i);
  if (delMatch) {
    const word = delMatch[1].trim();
    const ok = ctx.onDeleteWordByName(word);
    if (ok) {
      return {
        text: `Đã xóa từ **"${word}"** khỏi bộ từ vựng và cập nhật ngay danh sách.`,
        actionTag: 'Đã xóa từ',
      };
    }
    return {
      text: `Mình chưa tìm thấy từ **"${word}"** trong bộ hiện tại (hoặc đây là từ cuối cùng không thể xóa).`,
    };
  }

  // 4. LIVE COMMAND: Font size
  if (
    /(chu|co chu|font|size).*(to|lon|tang|bự|bu)|(to|tang|lon)\s*(chu|co chu|font)/i.test(norm)
  ) {
    const next: FontScale = ctx.fontScale === 'normal' ? 'large' : 'xlarge';
    ctx.onSetFontScale(next);
    return {
      text: `Đã tự động **tăng cỡ chữ** lên mức **${next === 'large' ? 'Lớn' : 'Rất lớn'}** và lưu lại rồi nhé! Gõ "chữ mặc định" nếu muốn quay về như cũ.`,
      actionTag: 'Đã chỉnh cỡ chữ',
    };
  }
  if (/(chu|co chu|font|size).*(nho|giam|bé|be)|(nho|giam)\s*(chu|co chu|font)/i.test(norm)) {
    const next: FontScale = ctx.fontScale === 'xlarge' ? 'large' : 'normal';
    ctx.onSetFontScale(next);
    return {
      text: `Đã tự động **giảm cỡ chữ** về mức **${next === 'large' ? 'Lớn' : 'Mặc định'}**.`,
      actionTag: 'Đã chỉnh cỡ chữ',
    };
  }
  if (/(chu|co chu|font).*(mac dinh|binh thuong|cu|reset)/i.test(norm)) {
    ctx.onSetFontScale('normal');
    return {
      text: 'Đã đưa cỡ chữ về mức **Mặc định** rồi nhé.',
      actionTag: 'Đã đặt lại cỡ chữ',
    };
  }

  // 5. LIVE COMMAND: Switch pronunciation accent
  if (/(giong|phat am|doc).*(anh|uk|gb|british)|en-gb/i.test(norm)) {
    ctx.onSetAccent('en-GB');
    return {
      text: 'Đã chuyển giọng đọc phát âm mặc định sang **Anh–Anh (en-GB)**.',
      actionTag: 'Đã đổi giọng UK',
    };
  }
  if (/(giong|phat am|doc).*(my|us|american)|en-us/i.test(norm)) {
    ctx.onSetAccent('en-US');
    return {
      text: 'Đã chuyển giọng đọc phát âm mặc định sang **Anh–Mỹ (en-US)**.',
      actionTag: 'Đã đổi giọng US',
    };
  }

  // 6. LIVE COMMAND: Navigation / quick actions
  if (/(mo|vao|chuyen|den).*(nhap|tai anh|dan anh|dan file|import)/i.test(norm)) {
    ctx.onOpenImport();
    return {
      text: 'Mình đã mở khung **Nhập từ vựng từ nhiều ảnh & file** cho bạn rồi đó!',
      actionTag: 'Đã mở khung nhập',
    };
  }
  if (/(mo|xem|vao).*(de cuong|tu dien|giai nghia)/i.test(norm)) {
    ctx.onNavigate('syllabus');
    return {
      text: 'Đã chuyển sang trang **Đề cương từ vựng & Giải nghĩa đầy đủ**.',
      actionTag: 'Đã mở Đề cương',
    };
  }
  if (/(lam|vao|bat dau).*(kiem tra|thi|test)/i.test(norm)) {
    ctx.onStartQuiz('exam');
    return {
      text: 'Đã khởi động **Chế độ Kiểm tra (hệ 10)**. Chúc bạn làm bài tốt!',
      actionTag: 'Đang vào Kiểm tra',
    };
  }
  if (/(lam|vao|bat dau).*(luyen tap|trac nghiem|on tap)/i.test(norm)) {
    ctx.onStartQuiz('practice');
    return {
      text: 'Đã khởi động **Chế độ Luyện tập (chấm tức thì & làm lại)**!',
      actionTag: 'Đang vào Luyện tập',
    };
  }
  if (/(khoi phuc|reset).*(mau|mac dinh|8 tu)/i.test(norm)) {
    ctx.onResetSample();
    return {
      text: 'Đã khôi phục bộ **8 từ vựng mẫu (3 Unit)** mặc định.',
      actionTag: 'Đã khôi phục mẫu',
    };
  }
  if (/(xoa).*(lich su)/i.test(norm)) {
    ctx.onClearHistory();
    return {
      text: 'Đã xóa toàn bộ **lịch sử làm bài** đã lưu trên trình duyệt.',
      actionTag: 'Đã xóa lịch sử',
    };
  }

  // 7. FAQ: Why only 8 words from image?
  if (
    (norm.includes('8 tu') || norm.includes('chi nhan') || norm.includes('it tu') || norm.includes('thieu tu') || norm.includes('mat tu')) &&
    (norm.includes('anh') || norm.includes('import') || norm.includes('nhap') || norm.includes('file') || norm.includes('tu vung'))
  ) {
    return {
      text: `Đây là nguyên nhân & cách khắc phục nhanh:\n\n1. **8 từ** chính là số từ **mẫu mặc định** có sẵn trên web — nếu sau khi quét ảnh bạn chưa bấm nút xanh **"Lưu X từ"** ở góc dưới phải khung Nhập, hoặc ảnh bị quét lỗi 0 từ, web vẫn giữ nguyên 8 từ mẫu đó.\n2. Ở bản cũ, chỉ cần 1 dòng tiếng Việt có dấu phẩy \`,\` là bộ tách cột bị nhầm dấu phẩy cho cả ảnh, làm rơi mất nhiều từ. **Mình đã sửa triệt để lỗi này rồi**: giờ web tách thông minh từng dòng (\`|\`, \`:\`, \`-\`, \`=\`, \`→\`, \`word (pos) /ipa/ nghĩa\`, \`word nghĩa Việt\`).\n3. Hiện bộ của bạn đang có **${ctx.vocab.length} từ**. Nếu dán ảnh mờ, bạn có thể sửa nhanh ngay trong ô văn bản gộp trước khi bấm **Lưu**.`,
      actionTag: 'Giải đáp lỗi OCR',
    };
  }

  // 8. FAQ: Current quiz question explanation
  if (
    ctx.view === 'quiz' &&
    ctx.currentQuestion &&
    /(cau nay|giai thich|tai sao chon|dap an|vi sao)/i.test(norm)
  ) {
    const q = ctx.currentQuestion;
    const correctOpt = q.options.find((o) => o.isCorrect);
    return {
      text: `**Giải thích nhanh câu hiện tại (${q.typeLabel}):**\n\n• **Đáp án đúng:** ${correctOpt ? `${correctOpt.label}. ${correctOpt.text}` : '—'}\n• ${q.explanationCorrect}\n• **Mẹo phân biệt:** ${q.distinctionTip}`,
      actionTag: 'Giải thích câu hỏi',
      speakWord: correctOpt?.sourceWord,
    };
  }

  // 9. FAQ: Compare two words inside deck
  const matchedWords = ctx.vocab.filter((item) => {
    const wNorm = normalizeText(item.word);
    return wNorm.length >= 2 && new RegExp(`\\b${wNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(norm);
  });

  if (matchedWords.length >= 2) {
    const [a, b] = matchedWords;
    return {
      text: `**So sánh nhanh 2 từ trong bộ của bạn:**\n\n1. **${a.word}** (${a.partOfSpeech}, ${a.ipa})\n   • Nghĩa: ${a.meaningVi}\n   • Định nghĩa Anh: ${a.definitionEn}\n   • Mẹo: ${a.tipVi || a.nuance || a.exampleVi}\n\n2. **${b.word}** (${b.partOfSpeech}, ${b.ipa})\n   • Nghĩa: ${b.meaningVi}\n   • Định nghĩa Anh: ${b.definitionEn}\n   • Mẹo: ${b.tipVi || b.nuance || b.exampleVi}`,
      actionTag: 'So sánh từ vựng',
      speakWord: a.word,
    };
  }

  // 10. Lookup a single word in deck
  if (matchedWords.length === 1) {
    const item = matchedWords[0];
    const collocLine =
      item.collocations && item.collocations.length > 0
        ? `\n• **Collocations:** ${item.collocations.join(' · ')}`
        : '';
    return {
      text: `**${item.word}** (${item.partOfSpeech}) — \`${item.ipa}\`\n• **Nghĩa tiếng Việt:** ${item.meaningVi}\n• **English definition:** ${item.definitionEn}${item.nuance ? `\n• **Sắc thái:** ${item.nuance}` : ''}${collocLine}\n• **Ví dụ:** "${item.exampleEn}"\n  _${item.exampleVi}_${item.tipVi ? `\n• **Mẹo nhớ / phân biệt:** ${item.tipVi}` : ''}`,
      actionTag: `Tra từ: ${item.word}`,
      speakWord: item.word,
    };
  }

  // 11. FAQ: Billing / cost
  if (/(mat tien|ton tien|tinh phi|dong tien|free|mien phi|the ngan hang)/i.test(norm)) {
    return {
      text: 'Web này chạy **miễn phí 100%** trên trình duyệt (localStorage, Web Speech API, OCR `tesseract.js`, Excel/Word parser). Không gọi API trả phí và không trừ tiền trên Vercel hay Google Cloud nếu bạn không gắn thẻ thanh toán.',
      actionTag: 'Giải đáp chi phí',
    };
  }

  // 12. FAQ: How to import multiple images / files
  if (/(nhieu anh|dan anh|png|ocr|excel|word|cach nhap)/i.test(norm)) {
    return {
      text: 'Để nhập nhiều ảnh hoặc file: gõ **"mở nhập ảnh"** (hoặc bấm nút **Nhập từ vựng**), sau đó chọn nhiều file **PNG/JPG/WebP/Excel/Word/CSV/TXT/JSON** cùng lúc, kéo thả cả cụm, hoặc bấm `Ctrl+V` dán nối tiếp từng tấm rồi kiểm tra ô văn bản và bấm **Lưu**.',
      actionTag: 'Hướng dẫn nhập liệu',
    };
  }

  // 13. General greeting / help
  if (/^(chao|hi|hello|alo|giup|help|huong dan|lam duoc gi|co the)/i.test(norm)) {
    return {
      text: `Mình có thể **tự thực hiện & giải đáp ngay trên web (miễn phí, không cần API key)**:\n\n• **Tự chỉnh giao diện:** "chữ to lên", "chữ mặc định", "đổi giọng Anh", "đổi giọng Mỹ"\n• **Tự sửa bộ từ ngay:** "thêm từ: resilient | kiên cường", "sửa từ pragmatic: thực dụng hiệu quả", "xóa từ analyze"\n• **Giải đáp thắc mắc:** "coherent nghĩa là gì", "phân biệt pragmatic và coherent", "giải thích câu này", "tại sao chỉ nhận 8 từ"\n• **Mở nhanh:** "mở nhập ảnh", "mở đề cương", "làm kiểm tra"`,
      actionTag: 'Hướng dẫn nhanh',
    };
  }

  // 14. Honest fallback for source-code / layout changes that require AI Studio + GitHub sync
  return {
    text: `Mình không thể tự viết lại mã nguồn (code React/Vercel) trực tiếp từ trong trình duyệt đang chạy. Tuy nhiên, nếu bạn cần chỉnh ngay dữ liệu hoặc cỡ chữ/giọng đọc, bạn có thể gõ:\n• **"chữ to lên"** / **"đổi giọng Anh"**\n• **"thêm từ: từ | nghĩa"** / **"sửa từ X: nghĩa mới"**\n• **"từ X nghĩa là gì"** / **"giải thích câu này"**\n\nCòn với yêu cầu sửa code giao diện/tính năng như bên dưới, bạn bấm **Chép gửi AI Studio** để mình cập nhật code thật giúp bạn nhé!`,
    actionTag: 'Cần sửa code gốc',
    copyPrompt: input,
  };
}
