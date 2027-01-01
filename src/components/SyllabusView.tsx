import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Play,
  Plus,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { UnitSummary, VocabItem, VoiceAccent } from '../types/vocab';
import { speakText } from '../utils/speech';

interface SyllabusViewProps {
  words: VocabItem[];
  units: UnitSummary[];
  initialUnitFilter: string;
  accent: VoiceAccent;
  onChangeAccent: (accent: VoiceAccent) => void;
  onDeleteWord: (wordId: string) => void;
  onOpenImport: () => void;
  onBackHome: () => void;
  onStartQuiz: () => void;
}

function renderBoldWord(sentence: string, word: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(\\b${escaped}\\w*\\b)`, 'gi');
  const parts = sentence.split(regex);
  return parts.map((part, i) => {
    if (regex.test(part)) {
      regex.lastIndex = 0;
      return (
        <strong
          key={i}
          className="rounded bg-[#E6F5F3] px-1 py-0.5 font-semibold text-[#0B5D56]"
        >
          {part}
        </strong>
      );
    }
    regex.lastIndex = 0;
    return <span key={i}>{part}</span>;
  });
}

export function SyllabusView({
  words,
  units,
  initialUnitFilter,
  accent,
  onChangeAccent,
  onDeleteWord,
  onOpenImport,
  onBackHome,
  onStartQuiz,
}: SyllabusViewProps) {
  const [unitFilter, setUnitFilter] = useState<string>(initialUnitFilter || 'all');
  const [query, setQuery] = useState('');
  const [hideMeanings, setHideMeanings] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((item) => {
      if (unitFilter !== 'all' && item.unitId !== unitFilter) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaningVi.toLowerCase().includes(q) ||
        item.definitionEn.toLowerCase().includes(q) ||
        item.exampleEn.toLowerCase().includes(q) ||
        item.unitTitle.toLowerCase().includes(q) ||
        (item.collocations ?? []).some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [words, unitFilter, query]);

  const handleSpeak = (text: string, key: string, rate = 0.95) => {
    setSpeakingKey(key);
    speakText(text, accent, rate, () => setSpeakingKey((cur) => (cur === key ? null : cur)));
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleGlobalHide = () => {
    setHideMeanings((prev) => !prev);
    setRevealedIds({});
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-9 animate-fade-slide">
      {/* Header Row */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#526569] transition-colors hover:text-[#0F766E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại chọn phạm vi</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-[#142022] sm:text-3xl">
            Đề cương từ vựng & Giải nghĩa đầy đủ
          </h1>
          <p className="mt-1 text-sm text-[#5B7074] tabular-nums">
            Hiển thị {filteredWords.length} / {words.length} mục từ
            <span className="mx-2 text-[#B8C6C9]" aria-hidden="true">·</span>
            Phát âm trực tiếp bằng Web Speech API ({accent})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D8E1E3] bg-white px-3.5 text-sm font-semibold text-[#1E2F33] whitespace-nowrap transition-colors hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E]"
          >
            <Plus className="h-4 w-4" />
            <span>Nhập thêm từ</span>
          </button>
          <button
            type="button"
            onClick={onStartQuiz}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#0D655E]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Làm bài trắc nghiệm</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <section className="mb-6 rounded-2xl border border-[#E2E8E9] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A8F94]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm từ tiếng Anh, nghĩa Việt, collocation..."
              className="h-10 w-full rounded-xl border border-[#D8E1E3] bg-[#F8FAFB] pr-4 pl-10 text-sm text-[#142022] placeholder:text-[#7A8F94] focus:border-[#0F766E] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Accent switcher */}
            <div className="flex items-center gap-1 rounded-xl bg-[#F1F5F6] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onChangeAccent('en-US')}
                className={`rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap ${
                  accent === 'en-US'
                    ? 'bg-white text-[#142022] shadow-sm'
                    : 'text-[#5A6E72] hover:text-[#142022]'
                }`}
              >
                en-US
              </button>
              <button
                type="button"
                onClick={() => onChangeAccent('en-GB')}
                className={`rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap ${
                  accent === 'en-GB'
                    ? 'bg-white text-[#142022] shadow-sm'
                    : 'text-[#5A6E72] hover:text-[#142022]'
                }`}
              >
                en-GB
              </button>
            </div>

            {/* Hide/Show meaning self-test */}
            <button
              type="button"
              onClick={handleToggleGlobalHide}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
                hideMeanings
                  ? 'border-[#C2592B] bg-[#FFF4EE] text-[#A94B22]'
                  : 'border-[#D8E1E3] bg-white text-[#2E4044] hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E]'
              }`}
            >
              {hideMeanings ? (
                <>
                  <Eye className="h-4 w-4" />
                  <span>Hiện tất cả nghĩa</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4" />
                  <span>Ẩn nghĩa để tự nhẩm</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Unit Filter Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EDF1F2] pt-4">
          <button
            type="button"
            onClick={() => setUnitFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              unitFilter === 'all'
                ? 'bg-[#0F766E] text-white'
                : 'bg-[#F1F5F6] text-[#4C6064] hover:bg-[#E4ECEE] hover:text-[#142022]'
            }`}
          >
            Tất cả ({words.length})
          </button>
          {units.map((u) => (
            <button
              key={u.unitId}
              type="button"
              onClick={() => setUnitFilter(u.unitId)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                unitFilter === u.unitId
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-[#F1F5F6] text-[#4C6064] hover:bg-[#E4ECEE] hover:text-[#142022]'
              }`}
            >
              {u.unitTitle} ({u.wordCount})
            </button>
          ))}
        </div>
      </section>

      {/* Empty Search State */}
      {filteredWords.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8E9] bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-[#1E2F33]">
            Không tìm thấy từ vựng phù hợp.
          </p>
          <p className="mt-1 text-sm text-[#64787C]">
            Hãy thử từ khóa khác hoặc chọn lọc "Tất cả".
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setUnitFilter('all');
            }}
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E]"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredWords.map((item) => {
            const isMasked = hideMeanings && !revealedIds[item.id];
            const wordKey = `word-${item.id}`;
            const sentKey = `sent-${item.id}`;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[#E2E8E9] bg-white p-5 transition-colors hover:border-[#CDD8DA] sm:p-6"
              >
                {/* Item 1 & 2: Word, POS, Unit metadata, IPA & Listen */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#5B7074]">
                      <span className="text-[#0F766E]">{item.unitTitle}</span>
                      <span aria-hidden="true" className="text-[#C2D0D3]">·</span>
                      <span>{item.partOfSpeech}</span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-2">
                      <h2 className="text-2xl font-bold tracking-tight text-[#142022]">
                        {item.word}
                      </h2>
                      <span className="font-mono text-sm text-[#526569]">
                        {item.ipa}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSpeak(item.word, wordKey, 0.92)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                          speakingKey === wordKey
                            ? 'border-[#0F766E] bg-[#E6F5F3] text-[#0F766E]'
                            : 'border-[#D8E1E3] bg-[#F8FAFB] text-[#2E4044] hover:border-[#99D5CE] hover:bg-[#F0FAF8] hover:text-[#0F766E]'
                        }`}
                        aria-label={`Nghe phát âm ${item.word}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Nghe ({accent === 'en-US' ? 'US' : 'UK'})</span>
                      </button>
                    </div>
                  </div>

                  {/* Optional Illustration Thumbnail & Delete */}
                  <div className="flex shrink-0 items-start gap-3">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={`Minh họa cho từ ${item.word}`}
                        referrerPolicy="no-referrer"
                        className="h-16 w-24 rounded-xl border border-[#E2E8E9] object-cover"
                      />
                    )}
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteWord(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="h-8 rounded-lg bg-[#BE123C] px-2.5 text-xs font-semibold text-white hover:bg-[#9F1239]"
                        >
                          Xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 rounded-lg border border-[#D8E1E3] px-2.5 text-xs font-medium text-[#526569] hover:bg-[#F4F6F7]"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A6AA] transition-colors hover:bg-[#FFF1F2] hover:text-[#BE123C]"
                        title="Xóa từ khỏi bộ"
                        aria-label={`Xóa từ ${item.word}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Item 3: Vietnamese Meaning (maskable) */}
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#EDF1F2] pt-4">
                  <span className="text-xs font-semibold text-[#64787C] uppercase tracking-[0.04em]">
                    Nghĩa tiếng Việt
                  </span>
                  {isMasked ? (
                    <button
                      type="button"
                      onClick={() => toggleReveal(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#C2592B]/50 bg-[#FFF4EE] px-3 py-1.5 text-sm font-medium text-[#A94B22] transition-colors hover:bg-[#FFE9DC]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Nhấn để hiện nghĩa</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-[#0F766E]">
                        {item.meaningVi}
                      </span>
                      {hideMeanings && (
                        <button
                          type="button"
                          onClick={() => toggleReveal(item.id)}
                          className="text-xs font-medium text-[#7A8F94] underline hover:text-[#142022]"
                        >
                          Ẩn lại
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Item 4 & 5: Example Sentence + Vietnamese translation */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[15px] leading-relaxed text-[#142022]">
                      {renderBoldWord(item.exampleEn, item.word)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSpeak(item.exampleEn, sentKey, 0.96)}
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        speakingKey === sentKey
                          ? 'border-[#0F766E] bg-[#E6F5F3] text-[#0F766E]'
                          : 'border-[#E2E8E9] bg-[#F8FAFB] text-[#526569] hover:border-[#99D5CE] hover:text-[#0F766E]'
                      }`}
                      title="Nghe câu mẫu"
                      aria-label="Nghe câu mẫu"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-[#526569]">
                    {isMasked ? '•••••••• (Đang ẩn nghĩa để tự nhẩm)' : item.exampleVi}
                  </p>
                </div>

                {/* Item 5b: English definition / nuance block */}
                <div className="mt-4 rounded-xl bg-[#F5F8F8] p-4 text-sm leading-relaxed">
                  <p className="font-semibold text-[#1E2F33]">
                    English definition / nuance
                  </p>
                  <p className="mt-1 text-[#2E4044]">{item.definitionEn}</p>
                  {item.nuance && (
                    <p className="mt-1.5 text-[13px] text-[#526569]">
                      <strong className="font-semibold text-[#33464A]">Sắc thái: </strong>
                      {item.nuance}
                    </p>
                  )}
                  {item.collocations && item.collocations.length > 0 && (
                    <p className="mt-1.5 text-[13px] text-[#526569]">
                      <strong className="font-semibold text-[#33464A]">Collocations: </strong>
                      {item.collocations.join(' · ')}
                    </p>
                  )}
                  {item.tipVi && !isMasked && (
                    <p className="mt-1.5 text-[13px] text-[#0B5D56]">
                      <strong className="font-semibold">Mẹo phân biệt: </strong>
                      {item.tipVi}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
