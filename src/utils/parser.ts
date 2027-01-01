import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { createWorker } from 'tesseract.js';
import { VocabItem } from '../types/vocab';

export type ParseProgressCallback = (percent: number, label: string) => void;

export interface ParseResult {
  items: VocabItem[];
  errors: string[];
}

export interface ParseFileResult extends ParseResult {
  sourceLabel: string;
  previewText?: string;
  isImage?: boolean;
}

function slugifyUnit(title: string): string {
  const normalized = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return normalized || 'unit-custom';
}

function makeId(unitId: string, word: string, idx: number): string {
  const cleanWord = word
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${unitId}-${cleanWord || 'term'}-${Date.now().toString(36).slice(-4)}-${idx}`;
}

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

type FieldKey =
  | 'unitTitle'
  | 'unitScope'
  | 'word'
  | 'partOfSpeech'
  | 'ipa'
  | 'meaningVi'
  | 'exampleEn'
  | 'exampleVi'
  | 'definitionEn'
  | 'nuance'
  | 'collocations'
  | 'tipVi'
  | 'imageUrl';

function mapHeaderToField(header: string): FieldKey | null {
  const h = normalizeHeader(header);
  if (!h) return null;

  if (h.includes('scope') || h.includes('pham vi')) return 'unitScope';
  if (h === 'unit' || h.includes('unit') || h.includes('chu de') || h.includes('bai') || h.includes('topic') || h.includes('category')) {
    return 'unitTitle';
  }
  if (h === 'word' || h.includes('tu vung') || h.includes('tu anh') || h.includes('english word') || h === 'term' || h === 'tu' || h === 'vocab' || h === 'vocabulary') {
    return 'word';
  }
  if (h.includes('pos') || h.includes('part of speech') || h.includes('loai tu') || h === 'type') {
    return 'partOfSpeech';
  }
  if (h.includes('ipa') || h.includes('phien am') || h.includes('pronunciation')) {
    return 'ipa';
  }
  if (h.includes('dich vi du') || h.includes('example vi') || h.includes('nghia cau') || h.includes('translation')) {
    return 'exampleVi';
  }
  if (h.includes('meaning') || h.includes('nghia') || h.includes('vietnamese') || h === 'vi') {
    return 'meaningVi';
  }
  if (h.includes('example') || h.includes('vi du') || h.includes('cau mau') || h.includes('sentence')) {
    return 'exampleEn';
  }
  if (h.includes('definition') || h.includes('dinh nghia') || h.includes('english def')) {
    return 'definitionEn';
  }
  if (h.includes('nuance') || h.includes('sac thai') || h.includes('usage') || h.includes('ghi chu')) {
    return 'nuance';
  }
  if (h.includes('collocation') || h.includes('cum tu')) {
    return 'collocations';
  }
  if (h.includes('tip') || h.includes('meo') || h.includes('phan biet') || h.includes('note')) {
    return 'tipVi';
  }
  if (h.includes('image') || h.includes('anh') || h.includes('img') || h.includes('url')) {
    return 'imageUrl';
  }
  return null;
}

function buildVocabItem(
  fields: Partial<Record<FieldKey, string>>,
  defaultUnitTitle: string,
  index: number
): VocabItem | null {
  const word = (fields.word || '').trim();
  const meaningVi = (fields.meaningVi || '').trim();
  if (!word || !meaningVi) return null;

  const unitTitle = (fields.unitTitle || '').trim() || defaultUnitTitle;
  const unitId = slugifyUnit(unitTitle);
  const partOfSpeech = (fields.partOfSpeech || '').trim() || 'từ';
  const ipa = (fields.ipa || '').trim() || '—';
  const exampleEn =
    (fields.exampleEn || '').trim() ||
    `We frequently use "${word}" accurately in real contexts.`;
  const exampleVi =
    (fields.exampleVi || '').trim() ||
    `Ta thường dùng từ "${word}" (${meaningVi}) chính xác trong ngữ cảnh thực tế.`;
  const definitionEn =
    (fields.definitionEn || '').trim() ||
    `English term corresponding to "${meaningVi}".`;
  const nuance = (fields.nuance || '').trim();
  const collocations = (fields.collocations || '')
    .split(/[,;/]/)
    .map((c) => c.trim())
    .filter(Boolean);
  const tipVi = (fields.tipVi || '').trim() || `Ghi nhớ nghĩa cốt lõi của "${word}": ${meaningVi}.`;
  const imageUrl = (fields.imageUrl || '').trim();

  return {
    id: makeId(unitId, word, index),
    unitId,
    unitTitle,
    unitScope: (fields.unitScope || '').trim() || 'Danh sách từ vựng được nhập',
    word,
    partOfSpeech,
    ipa,
    meaningVi,
    exampleEn,
    exampleVi,
    definitionEn,
    nuance: nuance || undefined,
    collocations,
    tipVi,
    imageUrl: imageUrl || undefined,
  };
}

function parseRowsToVocab(rows: string[][], defaultUnitTitle = 'Bộ từ tự nhập'): ParseResult {
  const cleanRows = rows
    .map((r) => r.map((cell) => String(cell ?? '').trim()))
    .filter((r) => r.some((cell) => cell.length > 0));

  if (cleanRows.length === 0) {
    return { items: [], errors: ['Không tìm thấy dữ liệu từ vựng trong tệp.'] };
  }

  const items: VocabItem[] = [];
  const errors: string[] = [];

  // Detect whether first row is a header row
  const headerCandidates = cleanRows[0].map(mapHeaderToField);
  const matchedHeadersCount = headerCandidates.filter(Boolean).length;
  const hasHeader =
    matchedHeadersCount >= 2 &&
    headerCandidates.includes('word') &&
    headerCandidates.includes('meaningVi');

  if (hasHeader) {
    cleanRows.slice(1).forEach((row, idx) => {
      const fields: Partial<Record<FieldKey, string>> = {};
      headerCandidates.forEach((field, colIdx) => {
        if (field && row[colIdx]) {
          fields[field] = row[colIdx];
        }
      });
      const built = buildVocabItem(fields, defaultUnitTitle, idx);
      if (built) {
        items.push(built);
      } else if (row.some(Boolean)) {
        errors.push(`Dòng ${idx + 2}: Thiếu từ tiếng Anh hoặc nghĩa tiếng Việt.`);
      }
    });
    return { items, errors };
  }

  // Fallback to positional schema
  cleanRows.forEach((parts, index) => {
    const nonEmpty = parts.filter((p) => p.length > 0);
    if (nonEmpty.length < 2) {
      errors.push(`Dòng ${index + 1}: Chỉ có 1 cột, bỏ qua "${parts[0]?.slice(0, 35) || ''}".`);
      return;
    }

    if (parts.length === 2) {
      const built = buildVocabItem({ word: parts[0], meaningVi: parts[1] }, defaultUnitTitle, index);
      if (built) items.push(built);
      else errors.push(`Dòng ${index + 1}: Thiếu từ tiếng Anh hoặc nghĩa tiếng Việt.`);
      return;
    }

    if (parts.length === 3 || parts.length === 4) {
      const built = buildVocabItem(
        {
          word: parts[0],
          partOfSpeech: parts[1],
          meaningVi: parts[2],
          exampleEn: parts[3],
        },
        defaultUnitTitle,
        index
      );
      if (built) items.push(built);
      else errors.push(`Dòng ${index + 1}: Dữ liệu 3-4 cột cần theo mẫu: Từ | Loại từ | Nghĩa Việt | Ví dụ.`);
      return;
    }

    // 5+ columns: Unit | word | pos | ipa | meaningVi | exampleEn | exampleVi | definitionEn | nuance | collocations | tipVi | imageUrl
    const built = buildVocabItem(
      {
        unitTitle: parts[0],
        word: parts[1],
        partOfSpeech: parts[2],
        ipa: parts[3],
        meaningVi: parts[4],
        exampleEn: parts[5],
        exampleVi: parts[6],
        definitionEn: parts[7],
        nuance: parts[8],
        collocations: parts[9],
        tipVi: parts[10],
        imageUrl: parts[11],
      },
      defaultUnitTitle,
      index
    );
    if (built) items.push(built);
    else errors.push(`Dòng ${index + 1}: Thiếu từ tiếng Anh (cột 2) hoặc nghĩa tiếng Việt (cột 5).`);
  });

  return { items, errors };
}

function parseDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function detectStrictTableDelimiter(lines: string[]): string | null {
  // Only treat text as a structured table if MOST lines (>= 60%) share a delimiter
  // This prevents a single Vietnamese comma inside a meaning from wrecking an entire OCR import.
  const candidates = ['|', '\t', ';'];
  const sample = lines.slice(0, Math.min(20, lines.length));
  if (sample.length === 0) return null;

  for (const delim of candidates) {
    const matched = sample.filter((l) => parseDelimitedLine(l, delim).length >= 2).length;
    if (matched / sample.length >= 0.6) {
      return delim;
    }
  }

  // Only treat comma as CSV delimiter if the first row looks like a CSV header OR >= 80% of lines have consistent commas
  const commaCounts = sample.map((l) => parseDelimitedLine(l, ',').length);
  const commaMatched = commaCounts.filter((c) => c >= 2).length;
  const firstRowHeaders = parseDelimitedLine(sample[0], ',').map(mapHeaderToField);
  const isCsvHeader =
    firstRowHeaders.includes('word') && firstRowHeaders.includes('meaningVi');
  if (isCsvHeader || (sample.length >= 3 && commaMatched / sample.length >= 0.85)) {
    const uniqueCounts = new Set(commaCounts.filter((c) => c >= 2));
    if (uniqueCounts.size <= 2) {
      return ',';
    }
  }

  return null;
}

function stripLeadingBullet(line: string): string {
  return line.replace(/^\s*(?:\d+[.)\s]\s*|[-*•▪◦‣]\s+)/, '').trim();
}

function hasVietnameseDiacritics(str: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/.test(
    str
  );
}

const POS_REGEX =
  /^(n\.?|v\.?|adj\.?|adv\.?|prep\.?|conj\.?|pron\.?|phr\.?\s*v\.?|phrase|idiom|n\/v|v\/n|n,\s*v|v,\s*n)$/i;

function tryParseOcrVocabLine(line: string): Partial<Record<FieldKey, string>> | null {
  const cleaned = stripLeadingBullet(line);
  if (!cleaned) return null;

  // 0. Per-line pipe / tab / semicolon / arrow / equals
  for (const sep of ['|', '\t', '→', '->', '=>', ' = ']) {
    if (cleaned.includes(sep)) {
      const parts = cleaned
        .split(sep)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length >= 2) {
        if (parts.length === 2) {
          return { word: parts[0], meaningVi: parts[1] };
        }
        if (parts.length === 3 || parts.length === 4) {
          return {
            word: parts[0],
            partOfSpeech: parts[1],
            meaningVi: parts[2],
            exampleEn: parts[3],
          };
        }
        return {
          unitTitle: parts[0],
          word: parts[1],
          partOfSpeech: parts[2],
          ipa: parts[3],
          meaningVi: parts[4],
          exampleEn: parts[5],
          exampleVi: parts[6],
          definitionEn: parts[7],
          nuance: parts[8],
          collocations: parts[9],
          tipVi: parts[10],
          imageUrl: parts[11],
        };
      }
    }
  }

  // 1. "word: meaning" or "word - meaning" / "word – meaning" / "word — meaning"
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 0 && colonIdx < cleaned.length - 1) {
    const left = cleaned.slice(0, colonIdx).trim();
    const right = cleaned.slice(colonIdx + 1).trim();
    // Skip URLs or "Unit 1: ..." headers
    if (!/^https?$/i.test(left) && !/^(unit|lesson|chủ đề|bài)\s*\d+/i.test(left) && left.length <= 50) {
      // Check if left contains "(pos)" or "/ipa/"
      const leftParen = left.match(/^([A-Za-z][A-Za-z\s'-]{0,35}?)\s*\(([^)]{1,18})\)\s*(\/[^/]+\/)?$/);
      if (leftParen) {
        return {
          word: leftParen[1].trim(),
          partOfSpeech: leftParen[2].trim(),
          ipa: leftParen[3]?.trim() || '—',
          meaningVi: right,
        };
      }
      return { word: left, meaningVi: right };
    }
  }

  const dashMatch = cleaned.match(/\s+[-–—]\s+/);
  if (dashMatch && dashMatch.index !== undefined) {
    const left = cleaned.slice(0, dashMatch.index).trim();
    const right = cleaned.slice(dashMatch.index + dashMatch[0].length).trim();
    if (left && right && left.length <= 55) {
      const leftParen = left.match(/^([A-Za-z][A-Za-z\s'-]{0,35}?)\s*\(([^)]{1,18})\)\s*(\/[^/]+\/)?$/);
      if (leftParen) {
        return {
          word: leftParen[1].trim(),
          partOfSpeech: leftParen[2].trim(),
          ipa: leftParen[3]?.trim() || '—',
          meaningVi: right,
        };
      }
      return { word: left, meaningVi: right };
    }
  }

  // 2. "word (v.) /ipa/ meaning" or "word (n) meaning"
  const parenMatch = cleaned.match(
    /^([A-Za-z][A-Za-z\s'-]{0,38}?)\s*\(([^)]{1,18})\)\s*(\/[^/]+\/)?\s*(?:[-–—:=]\s*)?(.+)$/
  );
  if (parenMatch) {
    return {
      word: parenMatch[1].trim(),
      partOfSpeech: parenMatch[2].trim(),
      ipa: parenMatch[3]?.trim() || '—',
      meaningVi: parenMatch[4].trim(),
    };
  }

  // 3. "word /ipa/ meaning"
  const ipaMatch = cleaned.match(
    /^([A-Za-z][A-Za-z\s'-]{0,38}?)\s+(\/[^/]+\/)\s*(?:[-–—:=]\s*)?(.+)$/
  );
  if (ipaMatch) {
    return {
      word: ipaMatch[1].trim(),
      ipa: ipaMatch[2].trim(),
      meaningVi: ipaMatch[3].trim(),
    };
  }

  // 4. Multi-space columns (common OCR output from tables)
  const spaceCols = cleaned.split(/\s{2,}/).map((c) => c.trim()).filter(Boolean);
  if (spaceCols.length >= 2) {
    if (spaceCols.length === 2) {
      return { word: spaceCols[0], meaningVi: spaceCols[1] };
    }
    if (POS_REGEX.test(spaceCols[1])) {
      return {
        word: spaceCols[0],
        partOfSpeech: spaceCols[1],
        meaningVi: spaceCols.slice(2).join(' '),
      };
    }
    return {
      word: spaceCols[0],
      meaningVi: spaceCols.slice(1).join(' '),
    };
  }

  // 5. "word v. nghĩa tiếng Việt" (single spaces, no parens)
  const tokens = cleaned.split(/\s+/);
  if (tokens.length >= 3) {
    for (let i = 1; i <= Math.min(3, tokens.length - 2); i++) {
      if (POS_REGEX.test(tokens[i])) {
        const w = tokens.slice(0, i).join(' ').trim();
        const m = tokens.slice(i + 1).join(' ').trim();
        if (/^[A-Za-z]/.test(w) && m) {
          return { word: w, partOfSpeech: tokens[i], meaningVi: m };
        }
      }
    }
  }

  // 6. Smart English-to-Vietnamese boundary: "analyze phân tích chi tiết"
  if (tokens.length >= 2 && /^[A-Za-z][A-Za-z'-]*$/.test(tokens[0])) {
    const firstViIdx = tokens.findIndex((t, idx) => idx > 0 && hasVietnameseDiacritics(t));
    if (firstViIdx >= 1 && firstViIdx <= 4) {
      const englishPart = tokens.slice(0, firstViIdx).join(' ');
      const vietPart = tokens.slice(firstViIdx).join(' ');
      if (/^[A-Za-z\s'-]+$/.test(englishPart) && vietPart.length >= 2) {
        return { word: englishPart.trim(), meaningVi: vietPart.trim() };
      }
    }
  }

  // 7. Compact "word-meaning" without spaces around dash (only when word is letters and dash is after word)
  const tightDash = cleaned.match(/^([A-Za-z][A-Za-z\s'-]{1,30})[-–—](.+)$/);
  if (tightDash && hasVietnameseDiacritics(tightDash[2])) {
    return { word: tightDash[1].trim(), meaningVi: tightDash[2].trim() };
  }

  return null;
}

export function parseTextVocab(rawText: string, defaultUnitTitle = 'Bộ từ tự nhập'): ParseResult {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (rawLines.length === 0) {
    return { items: [], errors: [] };
  }

  // If the text is clearly a consistent structured table (|, tab, ;, or clean CSV), use row/header parser
  const tableDelimiter = detectStrictTableDelimiter(rawLines);
  if (tableDelimiter) {
    const rows = rawLines.map((line) => parseDelimitedLine(line, tableDelimiter));
    return parseRowsToVocab(rows, defaultUnitTitle);
  }

  // Otherwise parse each line smartly (handles mixed OCR screenshots, textbook lines, bullet lists)
  const items: VocabItem[] = [];
  const errors: string[] = [];
  let currentUnit = defaultUnitTitle;

  rawLines.forEach((rawLine, index) => {
    const line = stripLeadingBullet(rawLine);
    if (!line) return;

    // Detect Unit heading lines inside OCR text (e.g., "Unit 2: Travel" or "Chủ đề: Công việc")
    if (/^(unit|lesson|chủ đề|chu de|bài)\s*\d*\s*[:\-–—]/i.test(line) && line.length <= 60) {
      currentUnit = line;
      return;
    }

    const ocrFields = tryParseOcrVocabLine(line);
    if (ocrFields) {
      const built = buildVocabItem(ocrFields, currentUnit, index);
      if (built) {
        items.push(built);
        return;
      }
    }

    errors.push(
      `Dòng ${index + 1}: Chưa tách được từ & nghĩa — thử thêm dấu | hoặc - ở giữa. ("${line.slice(0, 44)}")`
    );
  });

  return { items, errors };
}

export function parseJsonVocab(rawJson: string): ParseResult {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      items: [],
      errors: ['Định dạng JSON không hợp lệ. Hãy kiểm tra lại dấu ngoặc và dấu phẩy.'],
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      items: [],
      errors: ['JSON phải là một mảng danh sách các đối tượng từ vựng ([{...}]).'],
    };
  }

  const items: VocabItem[] = [];
  parsed.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(`Phần tử #${index + 1}: Không phải đối tượng hợp lệ.`);
      return;
    }
    const obj = entry as Record<string, unknown>;
    const word = typeof obj.word === 'string' ? obj.word.trim() : '';
    const meaningVi = typeof obj.meaningVi === 'string' ? obj.meaningVi.trim() : '';
    if (!word || !meaningVi) {
      errors.push(`Phần tử #${index + 1}: Thiếu trường bắt buộc "word" hoặc "meaningVi".`);
      return;
    }
    const unitTitle =
      typeof obj.unitTitle === 'string' && obj.unitTitle.trim()
        ? obj.unitTitle.trim()
        : 'Bộ từ JSON';
    const unitId =
      typeof obj.unitId === 'string' && obj.unitId.trim()
        ? obj.unitId.trim()
        : slugifyUnit(unitTitle);

    const collocations = Array.isArray(obj.collocations)
      ? obj.collocations.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      : [];

    items.push({
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : makeId(unitId, word, index),
      unitId,
      unitTitle,
      unitScope:
        typeof obj.unitScope === 'string' && obj.unitScope.trim()
          ? obj.unitScope.trim()
          : 'Chủ đề từ tệp JSON',
      word,
      partOfSpeech:
        typeof obj.partOfSpeech === 'string' && obj.partOfSpeech.trim()
          ? obj.partOfSpeech.trim()
          : 'từ',
      ipa: typeof obj.ipa === 'string' && obj.ipa.trim() ? obj.ipa.trim() : '—',
      meaningVi,
      exampleEn:
        typeof obj.exampleEn === 'string' && obj.exampleEn.trim()
          ? obj.exampleEn.trim()
          : `Practice using "${word}" naturally in a sentence.`,
      exampleVi:
        typeof obj.exampleVi === 'string' && obj.exampleVi.trim()
          ? obj.exampleVi.trim()
          : `Luyện tập dùng từ "${word}" (${meaningVi}) tự nhiên trong câu.`,
      definitionEn:
        typeof obj.definitionEn === 'string' && obj.definitionEn.trim()
          ? obj.definitionEn.trim()
          : `English term corresponding to "${meaningVi}".`,
      nuance: typeof obj.nuance === 'string' ? obj.nuance.trim() : undefined,
      collocations,
      tipVi: typeof obj.tipVi === 'string' ? obj.tipVi.trim() : undefined,
      imageUrl: typeof obj.imageUrl === 'string' && obj.imageUrl.trim() ? obj.imageUrl.trim() : undefined,
    });
  });

  return { items, errors };
}

export function isImageUpload(file: File): boolean {
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  if (file.type && file.type.startsWith('image/')) return true;
  return ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'].includes(ext);
}

function isImageFile(file: File, ext: string): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'].includes(ext);
}

export interface BatchImageProgress {
  current: number;
  total: number;
  percent: number;
  label: string;
}

export async function parseMultipleImages(
  files: File[],
  onProgress?: (progress: BatchImageProgress) => void
): Promise<Array<{ file: File; rawText: string; error?: string }>> {
  if (files.length === 0) return [];
  const results: Array<{ file: File; rawText: string; error?: string }> = [];
  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  let activeIndex = 0;

  try {
    onProgress?.({
      current: 1,
      total: files.length,
      percent: 5,
      label: 'Đang khởi tạo bộ nhận diện chữ Anh–Việt...',
    });

    worker = await createWorker(['eng', 'vie'], 1, {
      logger: (m) => {
        if (typeof m.progress === 'number') {
          const perFilePct = Math.min(1, Math.max(0, m.progress));
          const overall =
            files.length > 1 && m.status === 'recognizing text'
              ? Math.round(((activeIndex + perFilePct) / files.length) * 100)
              : Math.min(99, Math.max(5, Math.round(perFilePct * 100)));
          const prefix = files.length > 1 ? `Ảnh ${activeIndex + 1}/${files.length}: ` : '';
          const label =
            m.status === 'recognizing text'
              ? `${prefix}Đang quét chữ... (${overall}%)`
              : m.status === 'loading language traineddata'
              ? `Đang tải từ điển Anh–Việt... (${Math.round(perFilePct * 100)}%)`
              : `${prefix}Đang xử lý ảnh...`;
          onProgress?.({
            current: activeIndex + 1,
            total: files.length,
            percent: Math.min(99, Math.max(5, overall)),
            label,
          });
        }
      },
    });

    for (let i = 0; i < files.length; i++) {
      activeIndex = i;
      const file = files[i];
      try {
        const { data } = await worker.recognize(file);
        const rawText = (data.text || '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length > 1)
          .join('\n');
        results.push({
          file,
          rawText,
          error: rawText
            ? undefined
            : `Ảnh "${file.name || `#${i + 1}`}": Không đọc được chữ rõ ràng.`,
        });
      } catch {
        results.push({
          file,
          rawText: '',
          error: `Ảnh "${file.name || `#${i + 1}`}": Lỗi khi quét OCR.`,
        });
      }
    }

    onProgress?.({
      current: files.length,
      total: files.length,
      percent: 100,
      label: `Đã quét xong ${files.length} ảnh`,
    });
  } catch {
    files.slice(results.length).forEach((file, idx) => {
      results.push({
        file,
        rawText: '',
        error: `Không thể quét chữ từ ảnh "${file.name || `#${idx + 1}`}". Vui lòng kiểm tra kết nối mạng (lần đầu cần tải bộ ngôn ngữ OCR).`,
      });
    });
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Ignore terminate errors
      }
    }
  }

  return results;
}

export async function parseImageVocab(
  file: File,
  onProgress?: ParseProgressCallback
): Promise<ParseFileResult> {
  const name = file.name || 'anh-tu-vung.png';
  const baseUnitTitle =
    name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Từ vựng từ ảnh';

  const [single] = await parseMultipleImages([file], (p) => {
    onProgress?.(p.percent, p.label);
  });

  if (!single || !single.rawText) {
    return {
      items: [],
      errors: [
        single?.error ||
          'Không đọc được chữ trong ảnh. Hãy thử ảnh rõ nét hơn, chụp thẳng hoặc nền trắng chữ đen.',
      ],
      sourceLabel: name,
      previewText: '',
      isImage: true,
    };
  }

  const result = parseTextVocab(single.rawText, baseUnitTitle);
  return {
    ...result,
    sourceLabel: name,
    previewText: single.rawText,
    isImage: true,
  };
}

export async function parseUploadedFile(
  file: File,
  onProgress?: ParseProgressCallback
): Promise<ParseFileResult> {
  const name = file.name || 'file';
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const baseUnitTitle =
    name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Bộ từ từ file';

  try {
    if (isImageFile(file, ext)) {
      return await parseImageVocab(file, onProgress);
    }

    if (ext === 'json') {
      const text = await file.text();
      const result = parseJsonVocab(text);
      return { ...result, sourceLabel: name, previewText: text };
    }

    if (ext === 'xlsx' || ext === 'xls') {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const allItems: VocabItem[] = [];
      const allErrors: string[] = [];

      workbook.SheetNames.forEach((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) return;
        const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: '',
          blankrows: false,
        });
        const stringRows = rows.map((row) =>
          (Array.isArray(row) ? row : []).map((cell) => String(cell ?? '').trim())
        );
        if (stringRows.length === 0) return;

        const sheetUnit =
          workbook.SheetNames.length > 1 || !/^sheet\d*$/i.test(sheetName)
            ? sheetName
            : baseUnitTitle;
        const parsed = parseRowsToVocab(stringRows, sheetUnit);
        allItems.push(...parsed.items);
        parsed.errors.forEach((err) => {
          allErrors.push(
            workbook.SheetNames.length > 1 ? `[Sheet "${sheetName}"] ${err}` : err
          );
        });
      });

      return { items: allItems, errors: allErrors, sourceLabel: name };
    }

    if (ext === 'docx') {
      const buffer = await file.arrayBuffer();
      const extracted = await mammoth.extractRawText({ arrayBuffer: buffer });
      const text = extracted.value || '';
      const result = parseTextVocab(text, baseUnitTitle);
      return { ...result, sourceLabel: name, previewText: text };
    }

    if (ext === 'txt' || ext === 'csv' || ext === 'tsv' || ext === 'md') {
      const text = await file.text();
      const result = parseTextVocab(text, baseUnitTitle);
      return { ...result, sourceLabel: name, previewText: text };
    }

    return {
      items: [],
      errors: [
        `Định dạng ".${ext || 'không rõ'}" chưa được hỗ trợ. Hãy dùng ảnh (.png, .jpg, .webp) hoặc file .xlsx, .xls, .csv, .tsv, .txt, .docx, .json.`,
      ],
      sourceLabel: name,
    };
  } catch {
    return {
      items: [],
      errors: [
        `Không thể đọc file "${name}". Vui lòng kiểm tra file không bị hỏng hoặc có mật khẩu.`,
      ],
      sourceLabel: name,
    };
  }
}
