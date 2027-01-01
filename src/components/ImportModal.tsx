import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileJson,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { QUICK_IMPORT_TEMPLATE } from '../data/sampleVocab';
import { VocabItem } from '../types/vocab';
import {
  parseJsonVocab,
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

const ACCEPTED_FILES = '.xlsx,.xls,.csv,.tsv,.txt,.docx,.json,.md';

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

  // File import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileParsed, setFileParsed] = useState<{ items: VocabItem[]; errors: string[] }>({
    items: [],
    errors: [],
  });

  const textParsed = useMemo(() => {
    if (!rawText.trim()) return { items: [], errors: [] };
    return tab === 'json' ? parseJsonVocab(rawText) : parseTextVocab(rawText);
  }, [rawText, tab]);

  const activeParsed = tab === 'file' ? fileParsed : textParsed;

  if (!open) return null;

  const processFile = async (file: File) => {
    setIsReadingFile(true);
    setFileName(file.name);
    const result = await parseUploadedFile(file);
    setFileParsed({ items: result.items, errors: result.errors });
    setTab('file');
    setIsReadingFile(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    // Reset input so re-selecting the same file works
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handlePasteAny = (e: React.ClipboardEvent) => {
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      void processFile(files[0]);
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

  const clearFileState = () => {
    setFileName(null);
    setFileParsed({ items: [], errors: [] });
  };

  const handleSubmit = () => {
    if (activeParsed.items.length === 0) return;
    onImport(activeParsed.items, importMode);
    setRawText('');
    clearFileState();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142022]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onPaste={handlePasteAny}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#DCE4E6] bg-white shadow-xl animate-fade-slide">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDF1F2] px-5 py-4 sm:px-6">
          <div>
            <h2 id="import-modal-title" className="text-lg font-bold text-[#142022]">
              Nhập từ vựng từ file hoặc dán trực tiếp
            </h2>
            <p className="mt-0.5 text-xs text-[#64787C]">
              Dán file (Ctrl+V), kéo thả hoặc chọn file — web tự động đọc và sinh đề cương + trắc nghiệm.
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
                <span>Tải / Dán file</span>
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
              {/* Drop / Paste / Click Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                  isDragging
                    ? 'border-[#0F766E] bg-[#E6F5F3]'
                    : 'border-[#C6D5D8] bg-[#F7FAFA] hover:border-[#0F766E] hover:bg-[#F0FAF8]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILES}
                  onChange={handleFileChange}
                  className="hidden"
                />

                {isReadingFile ? (
                  <>
                    <Loader2 className="h-9 w-9 animate-spin text-[#0F766E]" />
                    <p className="mt-3 text-sm font-semibold text-[#142022]">
                      Đang đọc và xử lý file {fileName}...
                    </p>
                  </>
                ) : (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F5F3] text-[#0F766E]">
                      <Upload className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-base font-bold text-[#142022]">
                      Nhấn chọn file, kéo thả hoặc bấm Ctrl+V để dán file
                    </p>
                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#5B7074]">
                      Hỗ trợ <strong className="text-[#1E2F33]">Excel (.xlsx, .xls)</strong>,{' '}
                      <strong className="text-[#1E2F33]">CSV / TSV</strong>,{' '}
                      <strong className="text-[#1E2F33]">Word (.docx)</strong>,{' '}
                      <strong className="text-[#1E2F33]">TXT</strong> và{' '}
                      <strong className="text-[#1E2F33]">JSON</strong>. Tự nhận diện dòng tiêu đề tiếng Việt hoặc tiếng Anh.
                    </p>
                    {fileName && (
                      <div
                        className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#99D5CE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B5D56]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="max-w-[260px] truncate">{fileName}</span>
                        <button
                          type="button"
                          onClick={clearFileState}
                          className="text-[#64787C] hover:text-[#BE123C]"
                          aria-label="Xóa file đã chọn"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="rounded-xl bg-[#F4F8F8] p-3.5 text-xs leading-relaxed text-[#33464A]">
                <p className="font-semibold text-[#142022]">Mẹo để web tự tách cột chuẩn nhất:</p>
                <p className="mt-1">
                  Với file Excel/CSV, có thể đặt dòng tiêu đề như{' '}
                  <code className="font-mono text-[#0F766E]">Unit | Word | POS | IPA | Meaning | Example | Translation | Definition</code>{' '}
                  hoặc chỉ cần 2 cột <code className="font-mono text-[#0F766E]">Từ | Nghĩa</code> — web sẽ tự động ghép đúng trường.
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
                      Mỗi dòng 1 từ vựng (phân tách bằng <code className="font-mono text-[#0F766E]">|</code>, <code className="font-mono text-[#0F766E]">Tab</code>, <code className="font-mono text-[#0F766E]">;</code>, dấu phẩy hoặc <code className="font-mono text-[#0F766E]">:</code>). Bạn cũng có thể bấm <code className="font-mono text-[#0F766E]">Ctrl+V</code> dán thẳng file vào đây!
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
