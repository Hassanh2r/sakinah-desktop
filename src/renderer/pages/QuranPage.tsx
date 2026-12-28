import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Minus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { toArabicDigits } from '@shared/i18n';
import type {
  QuranBookmark,
  QuranProgress,
  QuranSurahData,
  QuranSurahMeta,
} from '@shared/types';

const QURAN_THEMES = {
  obsidian: 'bg-[#0F1714] text-[#F4EFE4] border-[#25352E]',
  parchment: 'bg-[#FBF6E9] text-[#1D1A15] border-[#DFD2B5]',
  sepia: 'bg-[#F4ECD8] text-[#2C2418] border-[#D8C6A3]',
  emerald: 'bg-[#0B2A20] text-[#F3EFE4] border-[#1D5442]',
};

export const QuranPage: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';

  const [meta, setMeta] = useState<QuranSurahMeta[]>([]);
  const [surahNum, setSurahNum] = useState<number>(1);
  const [surahData, setSurahData] = useState<QuranSurahData | null>(null);
  const [progress, setProgress] = useState<QuranProgress | null>(null);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ surah: number; ayah: number; page: number; text: string; surahName: string }>
  >([]);
  const [selectedAyah, setSelectedAyah] = useState<number | null>(null);
  const [showBookmarks, setShowBookmarks] = useState(false);

  useEffect(() => {
    if (!window.sakinah) return;
    Promise.all([
      window.sakinah.getQuranMeta(),
      window.sakinah.getQuranProgress(),
      window.sakinah.getQuranBookmarks(),
    ]).then(([m, p, b]) => {
      setMeta(m);
      setProgress(p);
      setBookmarks(b);
      setSurahNum(p.surahNumber || 1);
    });
  }, []);

  useEffect(() => {
    if (!window.sakinah) return;
    window.sakinah.getQuranSurah(surahNum).then((data) => {
      setSurahData(data);
    });
  }, [surahNum]);

  useEffect(() => {
    if (!window.sakinah || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      window.sakinah.searchQuran(searchQuery).then(setSearchResults);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredMeta = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return meta;
    return meta.filter(
      (s) =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [meta, searchQuery]);

  const handleSavePosition = async (ayahNumber: number, pageNumber: number, pagesDelta = 0) => {
    if (!window.sakinah) return;
    const updated = await window.sakinah.saveQuranProgress({
      surahNumber: surahNum,
      ayahNumber,
      pageNumber,
      pagesDelta,
    });
    setProgress(updated);
  };

  const handleMarkSurahCompleted = async () => {
    if (!window.sakinah || !surahData) return;
    const last = surahData.ayahs[surahData.ayahs.length - 1];
    const pagesCount = Math.max(1, last.page - surahData.ayahs[0].page + 1);
    const updated = await window.sakinah.saveQuranProgress({
      surahNumber: surahNum,
      ayahNumber: last.numberInSurah,
      pageNumber: last.page,
      pagesDelta: pagesCount,
      completedSurah: surahNum,
    });
    setProgress(updated);
  };

  const handleAddBookmark = async (ayahNum: number, pageNum: number) => {
    if (!window.sakinah || !surahData) return;
    const next = await window.sakinah.addQuranBookmark({
      surahNumber: surahData.number,
      ayahNumber: ayahNum,
      pageNumber: pageNum,
      note: `${surahData.name} — آية ${ayahNum}`,
    });
    setBookmarks(next);
  };

  const handleDeleteBookmark = async (id: number) => {
    if (!window.sakinah) return;
    const next = await window.sakinah.deleteQuranBookmark(id);
    setBookmarks(next);
  };

  const isSurahCompleted = progress?.completedSurahs.includes(surahNum) ?? false;
  const readingGoalPct = Math.min(
    100,
    Math.round(((progress?.todayPagesRead ?? 0) / Math.max(1, settings.dailyQuranGoalPages)) * 100)
  );

  return (
    <div className="space-y-4 pb-8 h-full flex flex-col">
      <SectionHeader
        title={isAr ? 'القرآن الكريم (الرسم العثماني الموثق)' : 'Noble Quran (Verified Uthmani)'}
        subtitle={
          isAr
            ? `الهدف اليومي: ${toArabicDigits(progress?.todayPagesRead ?? 0, 'ar')} / ${toArabicDigits(settings.dailyQuranGoalPages, 'ar')} صفحة · السور المكتملة: ${toArabicDigits(progress?.completedSurahs.length ?? 0, 'ar')} / ١١٤`
            : `Daily Goal: ${progress?.todayPagesRead ?? 0} / ${settings.dailyQuranGoalPages} pages · Completed Surahs: ${progress?.completedSurahs.length ?? 0} / 114`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={settings.dailyQuranGoalPages}
              onChange={(e) =>
                void updateSettings({ dailyQuranGoalPages: Number(e.target.value) })
              }
              className="px-3 py-1.5 rounded-xl bg-elevated border border-border text-xs text-primary"
              title={isAr ? 'الهدف اليومي' : 'Daily Quran Goal'}
            >
              <option value={1}>{isAr ? 'هدف: صفحة يومياً' : 'Goal: 1 page/day'}</option>
              <option value={2}>{isAr ? 'هدف: صفحتان يومياً' : 'Goal: 2 pages/day'}</option>
              <option value={5}>{isAr ? 'هدف: ٥ صفحات يومياً' : 'Goal: 5 pages/day'}</option>
              <option value={10}>{isAr ? 'هدف: حزب يومياً (١٠ صفحات)' : 'Goal: 1 Hizb (10p)'}</option>
              <option value={20}>{isAr ? 'هدف: جزء يومياً (٢٠ صفحة)' : 'Goal: 1 Juz (20p)'}</option>
            </select>

            <Button
              size="sm"
              variant={showBookmarks ? 'gold' : 'secondary'}
              onClick={() => setShowBookmarks((b) => !b)}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isAr ? `العلامات (${bookmarks.length})` : `Bookmarks (${bookmarks.length})`}
            </Button>

            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                const firstAyah = surahData?.ayahs[0];
                void handleSavePosition(
                  firstAyah?.numberInSurah ?? 1,
                  firstAyah?.page ?? 1,
                  1
                );
              }}
            >
              +1 {isAr ? 'صفحة مقروءة' : 'Page Read'}
            </Button>
          </div>
        }
      />

      {/* Daily Goal Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-subtle overflow-hidden">
        <div
          className="h-full bg-gold transition-all duration-300"
          style={{ width: `${readingGoalPct}%` }}
        />
      </div>

      {/* Main Split Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Surah Index & Search Panel */}
        <Card className="lg:col-span-4 flex flex-col gap-3 p-3.5 max-h-[680px]">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث باسم السورة أو كلمة من آية...' : 'Search Surah or Ayah...'}
              className="w-full ps-9 pe-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary focus:outline-none focus:border-gold/50"
            />
          </div>

          {showBookmarks ? (
            <div className="space-y-2 overflow-y-auto flex-1">
              <div className="text-xs font-semibold text-gold px-1">
                {isAr ? 'العلامات المرجعية المحفوظة' : 'Saved Bookmarks'}
              </div>
              {bookmarks.length === 0 && (
                <p className="text-xs text-muted p-3 text-center">
                  {isAr ? 'لا توجد علامات مرجعية بعد — اضغط أيقونة الحفظ بجانب أي آية.' : 'No bookmarks yet.'}
                </p>
              )}
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  onClick={() => {
                    setSurahNum(bm.surahNumber);
                    setSelectedAyah(bm.ayahNumber);
                    setShowBookmarks(false);
                  }}
                  className="p-2.5 rounded-xl bg-elevated border border-border hover:border-gold/50 cursor-pointer flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-medium text-primary">{bm.note}</div>
                    <div className="text-[11px] text-muted">
                      {isAr ? `صفحة ${bm.pageNumber}` : `Page ${bm.pageNumber}`}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteBookmark(bm.id);
                    }}
                    className="p-1 text-muted hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : searchResults.length > 0 && searchQuery.trim().length >= 2 ? (
            <div className="space-y-2 overflow-y-auto flex-1">
              <div className="text-xs text-gold px-1">
                {isAr ? `نتائج البحث (${searchResults.length})` : `Search Results (${searchResults.length})`}
              </div>
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.surah}-${res.ayah}-${idx}`}
                  onClick={() => {
                    setSurahNum(res.surah);
                    setSelectedAyah(res.ayah);
                    setSearchQuery('');
                  }}
                  className="w-full text-start p-2.5 rounded-xl bg-elevated hover:bg-subtle border border-border transition"
                >
                  <div className="text-xs font-semibold text-gold">
                    {res.surahName} — {isAr ? `آية ${res.ayah}` : `Ayah ${res.ayah}`}
                  </div>
                  <div className="font-quran text-base text-primary line-clamp-2 mt-0.5">
                    {res.text}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-1.5 overflow-y-auto flex-1 pe-1">
              {filteredMeta.map((s) => {
                const active = s.number === surahNum;
                const done = progress?.completedSurahs.includes(s.number);
                return (
                  <button
                    key={s.number}
                    onClick={() => {
                      setSurahNum(s.number);
                      setSelectedAyah(null);
                    }}
                    className={clsx(
                      'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-start transition',
                      active
                        ? 'bg-accent text-accent-fg border-accent'
                        : 'bg-elevated text-primary border-border hover:border-border-strong'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={clsx(
                          'w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 tabular-nums',
                          active ? 'bg-white/20' : 'bg-subtle text-gold'
                        )}
                      >
                        {toArabicDigits(s.number, settings.language)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-quran text-base font-bold truncate">{s.name}</div>
                        <div className={clsx('text-[11px] truncate', active ? 'text-white/80' : 'text-muted')}>
                          {s.englishName} · {s.numberOfAyahs} {isAr ? 'آية' : 'Ayahs'}
                        </div>
                      </div>
                    </div>
                    {done && <CheckCircle2 className="w-4 h-4 shrink-0 text-gold" />}
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Quran Reading Canvas */}
        <div
          className={clsx(
            'lg:col-span-8 rounded-2xl border p-5 flex flex-col max-h-[680px] transition-colors',
            QURAN_THEMES[settings.quranTheme]
          )}
        >
          {/* Reader Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-current/15">
            <div>
              <h2 className="font-quran text-2xl font-bold">
                {surahData?.name ?? '—'}
              </h2>
              <div className="text-xs opacity-70">
                {surahData
                  ? `${surahData.englishName} · ${surahData.ayahs.length} ${isAr ? 'آية' : 'Ayahs'} · ${
                      surahData.revelationType === 'Meccan'
                        ? isAr
                          ? 'مكية'
                          : 'Meccan'
                        : isAr
                          ? 'مدنية'
                          : 'Medinan'
                    }`
                  : ''}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Reading Theme Switcher */}
              <div className="flex items-center gap-1 bg-black/15 rounded-lg p-1">
                {(['obsidian', 'emerald', 'parchment', 'sepia'] as const).map((th) => (
                  <button
                    key={th}
                    onClick={() => void updateSettings({ quranTheme: th })}
                    className={clsx(
                      'w-5 h-5 rounded-md border',
                      th === 'obsidian' && 'bg-[#0F1714] border-white/30',
                      th === 'emerald' && 'bg-[#0B2A20] border-emerald-400/50',
                      th === 'parchment' && 'bg-[#FBF6E9] border-amber-700/40',
                      th === 'sepia' && 'bg-[#E9DAB8] border-amber-800/40',
                      settings.quranTheme === th && 'ring-2 ring-[#DFBE6F]'
                    )}
                    title={th}
                  />
                ))}
              </div>

              {/* Font Size Controls */}
              <div className="flex items-center gap-1 bg-black/15 rounded-lg px-1.5 py-0.5">
                <button
                  onClick={() =>
                    void updateSettings({
                      quranFontSize: Math.max(20, settings.quranFontSize - 2),
                    })
                  }
                  className="p-1 hover:opacity-80"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs px-1 tabular-nums">{settings.quranFontSize}</span>
                <button
                  onClick={() =>
                    void updateSettings({
                      quranFontSize: Math.min(44, settings.quranFontSize + 2),
                    })
                  }
                  className="p-1 hover:opacity-80"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={() => void updateSettings({ showTafsir: !settings.showTafsir })}
                className={clsx(
                  'px-2.5 py-1 rounded-lg text-xs border transition',
                  settings.showTafsir
                    ? 'bg-[#C8A24A]/25 border-[#C8A24A] font-semibold'
                    : 'border-current/20 opacity-70'
                )}
              >
                {isAr ? 'التفسير الميسر' : 'Tafsir'}
              </button>

              <button
                onClick={() => void updateSettings({ showTranslation: !settings.showTranslation })}
                className={clsx(
                  'px-2.5 py-1 rounded-lg text-xs border transition',
                  settings.showTranslation
                    ? 'bg-[#C8A24A]/25 border-[#C8A24A] font-semibold'
                    : 'border-current/20 opacity-70'
                )}
              >
                {isAr ? 'الترجمة' : 'English'}
              </button>

              <button
                onClick={() => void handleMarkSurahCompleted()}
                className={clsx(
                  'px-2.5 py-1 rounded-lg text-xs border flex items-center gap-1 transition',
                  isSurahCompleted
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'border-current/20 hover:bg-black/10'
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isAr ? (isSurahCompleted ? 'سورة مكتملة' : 'إتمام السورة') : 'Complete Surah'}
              </button>
            </div>
          </div>

          {/* Ayahs List */}
          <div className="flex-1 overflow-y-auto space-y-4 pe-2" dir="rtl">
            {surahData && surahData.number !== 1 && surahData.number !== 9 && (
              <div className="text-center font-quran text-2xl py-2 opacity-90 text-[#C8A24A]">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </div>
            )}

            {surahData?.ayahs.map((ayah) => {
              const highlighted = selectedAyah === ayah.numberInSurah;
              return (
                <div
                  key={ayah.number}
                  className={clsx(
                    'p-4 rounded-xl border transition select-text-allowed',
                    highlighted
                      ? 'border-[#C8A24A] bg-[#C8A24A]/10'
                      : 'border-current/10 hover:border-current/25'
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p
                      className="font-quran leading-[2.3] flex-1"
                      style={{ fontSize: `${settings.quranFontSize}px` }}
                    >
                      {ayah.text}{' '}
                      <span className="inline-flex items-center justify-center px-2 py-0.5 text-sm rounded-full border border-[#C8A24A]/40 text-[#C8A24A] mx-1">
                        ﴿{toArabicDigits(ayah.numberInSurah, 'ar')}﴾
                      </span>
                    </p>

                    <div className="flex flex-col items-center gap-1 shrink-0 pt-2">
                      <button
                        onClick={() => void handleAddBookmark(ayah.numberInSurah, ayah.page)}
                        className="p-1.5 rounded-lg hover:bg-black/15 opacity-70 hover:opacity-100"
                        title={isAr ? 'حفظ علامة مرجعية' : 'Bookmark Ayah'}
                      >
                        <Bookmark className="w-4 h-4 text-[#C8A24A]" />
                      </button>
                      <button
                        onClick={() => void handleSavePosition(ayah.numberInSurah, ayah.page, 0)}
                        className="p-1.5 rounded-lg hover:bg-black/15 opacity-70 hover:opacity-100"
                        title={isAr ? 'حفظ آخر موضع قراءة' : 'Save Reading Position'}
                      >
                        <BookOpen className="w-4 h-4" />
                      </button>
                      <span className="text-[10px] opacity-55">ص {ayah.page}</span>
                    </div>
                  </div>

                  {settings.showTafsir && ayah.tafsir && (
                    <div className="mt-3 pt-2.5 border-t border-current/10 text-sm opacity-80 leading-relaxed">
                      <span className="font-semibold text-[#C8A24A] me-1.5">التفسير الميسر:</span>
                      {ayah.tafsir}
                    </div>
                  )}

                  {settings.showTranslation && ayah.translation && (
                    <div
                      dir="ltr"
                      className="mt-2 pt-2 border-t border-current/10 text-xs opacity-75 leading-relaxed text-left"
                    >
                      {ayah.translation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

