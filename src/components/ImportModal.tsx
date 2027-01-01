import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileJson,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { QUICK_IMPORT_TEMPLATE } from '../data/sampleVocab';
import { VocabItem } from '../types/vocab';
import {
  isImageUpload,
  parseJsonVocab,
  parseMultipleImages,
  parseTextVocab,
  parseUploadedFile,
} from '../utils/parser';

interface ImportModalProps {
  open: boolean;
  currentCount: number;
  onClose: () => void;
  onImport: (items: VocabItem[], mode: 'append' | 'replace') => void;
  onResetSample: () => void;
}

interface ImageEntry {
  id: string;
  name: string;
  previewUrl: string;
  rawText: string;
  error?: string;
}

const JSON_EXAMPLE = JSON.stringify(
  [
    {
      unitTitle: 'Unit 4: Công nghệ',
      unitScope: 'Từ vựng về sản phẩm và trải nghiệm số',
      word: 'streamline',
      partOfSpeech: 'v.',
      ipa: '/ˈstriːm.laɪn/',
      meaningVi: 'tinh gọn, tối ưu hóa quy trình',
      exampleEn: 'The new app helps streamline daily vocabulary review.',
      exampleVi: 'Ứng dụng mới giúp tinh gọn việc ôn từ vựng hằng ngày.',
      definitionEn: 'To make a system or process simpler and more efficient.',
      nuance: 'Thường dùng cho quy trình, tổ chức hoặc luồng làm việc.',
      collocations: ['streamline workflow', 'streamline operations'],
      tipVi: 'Nhấn mạnh việc loại bỏ bước thừa để tăng tốc độ.',
    },
  ],
  null,
  2
);

const ACCEPTED_FILES =
  'image/*,.png,.jpg,.jpeg,.webp,.bmp,.gif,.xlsx,.xls,.csv,.tsv,.txt,.docx,.json,.md';

function extractFilesFromClipboard(data: DataTransfer | null): File[] {
  if (!data) return [];
  const collected: File[] = [];
  if (data.items && data.items.length > 0) {
    for (let i = 0; i < data.items.length; i++) {
      const item = data.items[i];
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) collected.push(file);
      }
    }
  }
  if (collected.length === 0 && data.files && data.files.length > 0) {
    for (let i = 0; i < data.files.length; i++) {
      collected.push(data.files[i]);
    }
  }
  return collected;
}

function buildCombinedOcrText(entries: ImageEntry[]): string {
  return entries
    .map((entry, idx) => {
      const header = `# Ảnh ${idx + 1}: ${entry.name}`;
      return entry.rawText.trim() ? `${header}\n${entry.rawText.trim()}` : header;
    })
    .join('\n\n');
}

export function ImportModal({
  open,
  currentCount,
  onClose,
  onImport,
  onResetSample,
}: ImportModalProps) {
  const [tab, setTab] = useState<'file' | 'text' | 'json'>('file');
  const [rawText, setRawText] = useState('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [copied, setCopied] = useState(false);

  // Batch File / Image OCR import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<{ pct: number; label: string } | null>(null);

  const [imageEntries, setImageEntries] = useState<ImageEntry[]>([]);
  const [ocrText, setOcrText] = useState('');
  const [docFileNames, setDocFileNames] = useState<string[]>([]);
  const [docParsed, setDocParsed] = useState<{ items: VocabItem[]; errors: string[] }>({
    items: [],
    errors: [],
  });

  // Track active preview URLs for safe cleanup on unmount
  const previewUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // Listen for Ctrl+V file/image paste anywhere while modal is open
  const processFilesRef = useRef<(files: File[]) => Promise<void>>(async () => {});
  useEffect(() => {
    if (!open) return;
    const onWindowPaste = (e: ClipboardEvent) => {
      const files = extractFilesFromClipboard(e.clipboardData);
      if (files.length > 0) {
        e.preventDefault();
        void processFilesRef.current(files);
      }
    };
    window.addEventListener('paste', onWindowPaste);
    return () => window.removeEventListener('paste', onWindowPaste);
  }, [open]);

  const textParsed = useMemo(() => {
    if (!rawText.trim()) return { items: [], errors: [] };
    return tab === 'json' ? parseJsonVocab(rawText) : parseTextVocab(rawText);
  }, [rawText, tab]);

  const combinedFileParsed = useMemo(() => {
    const ocrResult = ocrText.trim()
      ? parseTextVocab(ocrText, 'Từ vựng từ ảnh')
      : { items: [], errors: [] };
    const imageReadErrors = imageEntries
      .map((e) => e.error)
      .filter((e): e is string => Boolean(e));

    return {
      items: [...docParsed.items, ...ocrResult.items],
      errors: [...docParsed.errors, ...imageReadErrors, ...ocrResult.errors],
    };
  }, [docParsed, ocrText, imageEntries]);

  const activeParsed = tab === 'file' ? combinedFileParsed : textParsed;

  const clearAllFiles = () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current.clear();
    setImageEntries([]);
    setOcrText('');
    setDocFileNames([]);
    setDocParsed({ items: [], errors: [] });
    setOcrProgress(null);
  };

  const handleRemoveImage = (id: string) => {
    setImageEntries((prev) => {
      const removed = prev.find((e) => e.id === id);
      if (removed) {
        URL.revokeObjectURL(removed.previewUrl);
        previewUrlsRef.current.delete(removed.previewUrl);
      }
      const next = prev.filter((e) => e.id !== id);
      setOcrText(next.length > 0 ? buildCombinedOcrText(next) : '');
      return next;
    });
  };

  const processFiles = async (incomingFiles: File[]) => {
    if (incomingFiles.length === 0) return;

    const imageFiles: File[] = [];
    const docFiles: File[] = [];
    incomingFiles.forEach((f) => {
      if (isImageUpload(f)) imageFiles.push(f);
      else docFiles.push(f);
    });

    setTab('file');
    setIsReadingFile(true);

    // 1. Handle non-image files (Excel, Word, CSV, TSV, TXT, JSON)
    if (docFiles.length > 0) {
      setOcrProgress({
        pct: 20,
        label: `Đang đọc ${docFiles.length} file tài liệu...`,
      });
      const newItems: VocabItem[] = [];
      const newErrors: string[] = [];
      const newNames: string[] = [];

      for (const file of docFiles) {
        const res = await parseUploadedFile(file);
        newNames.push(file.name);
        newItems.push(...res.items);
        newErrors.push(...res.errors);
      }

      setDocFileNames((prev) => [...prev, ...newNames]);
      setDocParsed((prev) => ({
        items: [...prev.items, ...newItems],
        errors: [...prev.errors, ...newErrors],
      }));
    }

    // 2. Handle batch images with ONE shared Tesseract OCR worker
    if (imageFiles.length > 0) {
      const tempEntries: ImageEntry[] = imageFiles.map((file, idx) => {
        const previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.add(previewUrl);
        const displayName =
          file.name && file.name !== 'image.png'
            ? file.name
            : `anh-${imageEntries.length + idx + 1}-${new Date()
                .toLocaleTimeString('vi-VN')
                .replace(/:/g, '-')}.png`;
        return {
          id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name: displayName,
          previewUrl,
          rawText: '',
        };
      });

      setImageEntries((prev) => [...prev, ...tempEntries]);
      setOcrProgress({
        pct: 5,
        label: `Đang chuẩn bị quét ${imageFiles.length} ảnh...`,
      });

      const ocrResults = await parseMultipleImages(imageFiles, (p) => {
        setOcrProgress({ pct: p.percent, label: p.label });
      });

      const completedEntries: ImageEntry[] = tempEntries.map((entry, idx) => ({
        ...entry,
        rawText: ocrResults[idx]?.rawText || '',
        error: ocrResults[idx]?.error,
      }));

      setImageEntries((prev) => {
        const updated = prev.map((existing) => {
          const found = completedEntries.find((c) => c.id === existing.id);
          return found ?? existing;
        });
        setOcrText(buildCombinedOcrText(updated));
        return updated;
      });
    }

    setIsReadingFile(false);
    setOcrProgress(null);
  };

  processFilesRef.current = processFiles;

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      void processFiles(files);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      void processFiles(files);
    }
  };

  const handleCopyTemplate = async () => {
    const content = tab === 'json' ? JSON_EXAMPLE : QUICK_IMPORT_TEMPLATE;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleLoadSample = () => {
    if (tab === 'file') setTab('text');
    setRawText(tab === 'json' ? JSON_EXAMPLE : QUICK_IMPORT_TEMPLATE);
  };

  const handleSubmit = () => {
    if (activeParsed.items.length === 0) return;
    onImport(activeParsed.items, importMode);
    setRawText('');
    clearAllFiles();
    onClose();
  };

  const hasAnyUpload = imageEntries.length > 0 || docFileNames.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142022]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#DCE4E6] bg-white shadow-xl animate-fade-slide">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDF1F2] px-5 py-4 sm:px-6">
          <div>
            <h2 id="import-modal-title" className="text-lg font-bold text-[#142022]">
              Nhập từ vựng từ nhiều ảnh, file hoặc dán text
            </h2>
            <p className="mt-0.5 text-xs text-[#64787C]">
              Chọn nhiều ảnh PNG/JPG, kéo thả cả thư mục file hoặc dán liên tiếp bằng Ctrl+V — web tự gộp và xử lý cùng lúc.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64787C] hover:bg-[#F1F5F6] hover:text-[#142022]"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Tabs */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-[#F1F5F6] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTab('file')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors whitespace-nowrap ${
                  tab === 'file' ? 'bg-white text-[#142022] shadow-sm' : 'text-[#5A6E72]'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Ảnh & File</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('text')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors whitespace-nowrap ${
                  tab === 'text' ? 'bg-white text-[#142022] shadow-sm' : 'text-[#5A6E72]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Dán text</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('json')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors whitespace-nowrap ${
                  tab === 'json' ? 'bg-white text-[#142022] shadow-sm' : 'text-[#5A6E72]'
                }`}
              >
                <FileJson className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {tab === 'file' && hasAnyUpload && !isReadingFile && (
                <button
                  type="button"
                  onClick={clearAllFiles}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#FDA4AF] bg-[#FFF1F2] px-3 text-xs font-semibold text-[#BE123C] hover:bg-[#FFE4E6]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa hết</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLoadSample}
                className="h-8 rounded-lg border border-[#D4DFE1] bg-white px-3 text-xs font-semibold text-[#0F766E] hover:bg-[#F0FAF8]"
              >
                Điền mẫu thử
              </button>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D4DFE1] bg-white px-3 text-xs font-semibold text-[#33464A] hover:bg-[#F4F6F7]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#0F766E]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Đã chép' : 'Chép mẫu'}</span>
              </button>
            </div>
          </div>

          {tab === 'file' ? (
            <div className="space-y-4">
              {/* Multi-file Drop / Paste / Click Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !isReadingFile && fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (!isReadingFile && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition-colors ${
                  hasAnyUpload ? 'min-h-[126px] py-5' : 'min-h-[175px] py-7'
                } ${
                  isDragging
                    ? 'border-[#0F766E] bg-[#E6F5F3]'
                    : 'border-[#C6D5D8] bg-[#F7FAFA] hover:border-[#0F766E] hover:bg-[#F0FAF8]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPTED_FILES}
                  onChange={handleFileChange}
                  className="hidden"
                />

                {isReadingFile ? (
                  <div className="w-full max-w-md">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0F766E]" />
                    <p className="mt-3 text-sm font-semibold text-[#142022]">
                      {ocrProgress?.label || 'Đang xử lý các file đã chọn...'}
                    </p>
                    {ocrProgress && (
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DCE6E7]">
                        <div
                          className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
                          style={{ width: `${ocrProgress.pct}%` }}
                        />
                      </div>
                    )}
                    <p className="mt-2 text-xs text-[#64787C]">
                      Các ảnh được quét lần lượt miễn phí ngay trên trình duyệt bằng chung 1 bộ OCR.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F5F3] text-[#0F766E]">
                        <Upload className="h-5 w-5" />
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4EE] text-[#C2592B]">
                        <ImageIcon className="h-5 w-5" />
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-[#142022] sm:text-base">
                      {hasAnyUpload
                        ? 'Nhấn để thêm ảnh / file khác, kéo thả hoặc bấm Ctrl+V dán tiếp'
                        : 'Chọn nhiều ảnh / file, kéo thả hoặc bấm Ctrl+V để dán'}
                    </p>
                    <p className="mt-1 max-w-lg text-xs leading-relaxed text-[#5B7074]">
                      Hỗ trợ chọn nhiều <strong className="text-[#C2592B]">ảnh PNG, JPG, JPEG, WebP</strong> cùng lúc và file{' '}
                      <strong className="text-[#1E2F33]">Excel (.xlsx/.xls), CSV/TSV, Word (.docx), TXT, JSON</strong>.
                    </p>
                  </>
                )}
              </div>

              {/* Uploaded Document Badges */}
              {docFileNames.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#526569]">File tài liệu:</span>
                  {docFileNames.map((name, i) => (
                    <span
                      key={`${name}-${i}`}
                      className="rounded-lg border border-[#D4DFE1] bg-[#F4F8F8] px-2.5 py-1 font-medium text-[#1E2F33]"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}

              {/* Multiple Images Thumbnail Strip + Combined Editable OCR Box */}
              {imageEntries.length > 0 && (
                <div className="space-y-3 rounded-2xl border border-[#E2E8E9] bg-[#FAFBFB] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#142022] tabular-nums">
                      Đã thêm {imageEntries.length} ảnh
                    </span>
                    <span className="text-[11px] text-[#64787C]">
                      Bấm dấu × trên ảnh nếu muốn bỏ ảnh đó
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                    {imageEntries.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="group relative overflow-hidden rounded-xl border border-[#DCE4E6] bg-white"
                      >
                        <img
                          src={entry.previewUrl}
                          alt={`Ảnh ${idx + 1}: ${entry.name}`}
                          className="h-20 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(entry.id)}
                          aria-label={`Bỏ ${entry.name}`}
                          className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#142022]/75 text-white transition-colors hover:bg-[#BE123C]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <p className="truncate px-2 py-1 text-[10px] font-medium text-[#46595D]">
                          #{idx + 1} · {entry.name}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label htmlFor="ocr-edit-box" className="text-xs font-semibold text-[#142022]">
                      Văn bản gộp từ tất cả ảnh (sửa tay nhanh nếu OCR đọc nhầm)
                    </label>
                    <textarea
                      id="ocr-edit-box"
                      value={ocrText}
                      onChange={(e) => setOcrText(e.target.value)}
                      rows={6}
                      placeholder={
                        isReadingFile
                          ? 'Đang quét chữ từ các ảnh...'
                          : 'Nội dung quét từ tất cả ảnh sẽ gộp chung tại đây — bạn có thể chỉnh lại dạng: từ | nghĩa tiếng Việt'
                      }
                      className="w-full rounded-xl border border-[#D4DFE1] bg-white p-3 font-mono text-xs leading-relaxed text-[#142022] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-[#F4F8F8] p-3.5 text-xs leading-relaxed text-[#33464A]">
                <p className="font-semibold text-[#142022]">Mẹo dùng nhanh nhiều ảnh:</p>
                <p className="mt-1">
                  Bạn có thể quét chọn <strong>nhiều ảnh cùng lúc</strong> từ máy tính, hoặc chụp từng màn hình rồi bấm <code className="font-mono text-[#0F766E]">Ctrl+V</code> dán nối tiếp từng tấm — web sẽ cộng dồn toàn bộ từ vựng thay vì ghi đè!
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Format explanation */}
              <div className="mb-4 rounded-xl bg-[#F4F8F8] p-3.5 text-xs leading-relaxed text-[#33464A]">
                {tab === 'text' ? (
                  <>
                    <p className="font-semibold text-[#142022]">
                      Mỗi dòng 1 từ vựng (phân tách bằng <code className="font-mono text-[#0F766E]">|</code>, <code className="font-mono text-[#0F766E]">Tab</code>, <code className="font-mono text-[#0F766E]">;</code>, <code className="font-mono text-[#0F766E]">-</code> hoặc <code className="font-mono text-[#0F766E]">:</code>). Bạn cũng có thể bấm <code className="font-mono text-[#0F766E]">Ctrl+V</code> dán ảnh PNG/JPG hoặc file vào đây!
                    </p>
                    <p className="mt-1">
                      <strong>Cách nhanh (2 cột):</strong>{' '}
                      <code className="font-mono text-[#0F766E]">Từ | Nghĩa tiếng Việt</code>
                    </p>
                    <p className="mt-1">
                      <strong>Cách đầy đủ (tối đa 12 cột):</strong>{' '}
                      <code className="font-mono text-[#0F766E]">
                        Unit | Từ | Loại từ | IPA | Nghĩa Việt | Ví dụ Anh | Dịch ví dụ | English definition | Sắc thái | Collocations | Mẹo phân biệt | URL ảnh
                      </code>
                    </p>
                  </>
                ) : (
                  <p>
                    Dán mảng JSON chứa các đối tượng với tối thiểu 2 trường bắt buộc{' '}
                    <code className="font-mono text-[#0F766E]">word</code> và{' '}
                    <code className="font-mono text-[#0F766E]">meaningVi</code>.
                  </p>
                )}
              </div>

              {/* Textarea */}
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={7}
                placeholder={
                  tab === 'text'
                    ? 'Ví dụ:\nnegotiate | đàm phán, thương lượng\nUnit 4: Công nghệ | streamline | v. | /ˈstriːm.laɪn/ | tinh gọn quy trình | ...'
                    : JSON_EXAMPLE
                }
                className="w-full rounded-xl border border-[#D4DFE1] bg-[#FAFBFB] p-3.5 font-mono text-xs leading-relaxed text-[#142022] placeholder:text-[#8A9EA2] focus:border-[#0F766E] focus:bg-white focus:outline-none sm:text-[13px]"
              />
            </>
          )}

          {/* Parse Preview & Errors */}
          {activeParsed.errors.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] p-3 text-xs text-[#9F1239]">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Có {activeParsed.errors.length} lưu ý khi đọc dữ liệu:</span>
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {activeParsed.errors.slice(0, 5).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {activeParsed.items.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#99D5CE] bg-[#EFFAF8] p-3.5 text-xs text-[#0B5D56]">
              <p className="font-bold">
                Đã nhận diện thành công {activeParsed.items.length} từ vựng:
              </p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[#1E3335]">
                {activeParsed.items.slice(0, 10).map((item) => (
                  <span key={item.id}>
                    <strong>{item.word}</strong> ({item.meaningVi})
                  </span>
                ))}
                {activeParsed.items.length > 10 && (
                  <span>...và {activeParsed.items.length - 10} từ khác</span>
                )}
              </div>
            </div>
          )}

          {/* Mode Selection */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#1E2F33]">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'append'}
                onChange={() => setImportMode('append')}
                className="accent-[#0F766E]"
              />
              <span>Thêm vào bộ hiện tại ({currentCount} từ)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#1E2F33]">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-[#C2592B]"
              />
              <span>Thay thế toàn bộ bộ từ</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F2] bg-[#FAFBFB] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => {
              onResetSample();
              onClose();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4DFE1] bg-white px-3.5 text-xs font-semibold text-[#526569] hover:text-[#142022]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Khôi phục 8 từ mẫu</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#D4DFE1] bg-white px-4 text-sm font-semibold text-[#46595D] hover:bg-[#F1F5F6]"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={activeParsed.items.length === 0 || isReadingFile}
              onClick={handleSubmit}
              className="h-10 rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-45"
            >
              Lưu {activeParsed.items.length > 0 ? `${activeParsed.items.length} từ` : 'từ vựng'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
