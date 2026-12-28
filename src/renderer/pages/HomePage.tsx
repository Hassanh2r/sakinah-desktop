import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  MapPin,
  RefreshCw,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card } from '../components/ui';
import {
  formatDurationCountdown,
  formatTimeInTimezone,
  getLocalDateStr,
  PRAYER_LABELS,
  toArabicDigits,
} from '@shared/i18n';
import { OBLIGATORY_PRAYERS } from '@shared/defaults';
import { DAILY_INSPIRATIONS } from '@shared/data/inspirationsData';
import { AZKAR_DATA } from '@shared/data/azkarData';
import type { ObligatoryPrayer, QuranProgress, WeeklyReportSummary } from '@shared/types';

export const HomePage: React.FC = () => {
  const {
    settings,
    location,
    dailyPrayers,
    todayLogs,
    now,
    setActiveSection,
    navigateToAzkarCategory,
    refreshAll,
  } = useApp();
  const isAr = settings.language === 'ar';

  const [quickDhikrCount, setQuickDhikrCount] = useState(0);
  const [azkarCompletedCount, setAzkarCompletedCount] = useState(0);
  const [quranProgress, setQuranProgress] = useState<QuranProgress | null>(null);
  const [report, setReport] = useState<WeeklyReportSummary | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [inspIdx, setInspIdx] = useState(() => new Date().getDate() % DAILY_INSPIRATIONS.length);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const todayStr = dailyPrayers?.dateStr ?? getLocalDateStr(now, location.timezone);

  useEffect(() => {
    if (!window.sakinah) return;
    Promise.all([
      window.sakinah.getAzkarProgress(todayStr),
      window.sakinah.getQuranProgress(),
      window.sakinah.getWeeklyReport(),
      window.sakinah.getFavoriteInspirations(),
      window.sakinah.getTasbeehItems(),
    ]).then(([az, qp, rep, favs, tas]) => {
      setAzkarCompletedCount(az.filter((a) => a.completed).length);
      setQuranProgress(qp);
      setReport(rep);
      setFavorites(favs);
      setQuickDhikrCount(tas.reduce((acc, t) => acc + t.todayCount, 0));
    });
  }, [todayStr]);

  const prayedTodaySet = useMemo(() => {
    return new Set(
      todayLogs
        .filter((l) => l.status === 'prayed' || l.status === 'qada_done')
        .map((l) => l.prayerName)
    );
  }, [todayLogs]);

  const togglePrayerLogged = async (prayer: ObligatoryPrayer) => {
    if (!window.sakinah) return;
    const already = prayedTodaySet.has(prayer);
    await window.sakinah.logPrayer({
      dateStr: todayStr,
      prayerName: prayer,
      status: already ? 'delayed' : 'prayed',
      onTime: !already,
      prayedAt: already ? null : new Date().toISOString(),
    });
    await refreshAll();
    const rep = await window.sakinah.getWeeklyReport();
    setReport(rep);
  };

  const handleQuickTasbeeh = async () => {
    if (!window.sakinah) return;
    const updated = await window.sakinah.incrementTasbeeh('tasbeeh-subhanallah', 1);
    setQuickDhikrCount(updated.reduce((acc, t) => acc + t.todayCount, 0));
  };

  const insp = DAILY_INSPIRATIONS[inspIdx];
  const isFav = favorites.includes(insp.id);

  const handleToggleFav = async () => {
    if (!window.sakinah) return;
    const next = await window.sakinah.toggleFavoriteInspiration(insp.id);
    setFavorites(next);
  };

  const handleCopyInsp = async () => {
    const text = `${insp.arabic}\n${insp.english}\n— ${isAr ? insp.sourceAr : insp.sourceEn}`;
    await navigator.clipboard.writeText(text);
    setCopiedId(insp.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const nextPrayer = dailyPrayers?.nextPrayer ?? 'fajr';
  const nextTimeIso = dailyPrayers?.prayers[nextPrayer];
  const countdownMs = nextTimeIso ? Math.max(0, new Date(nextTimeIso).getTime() - now.getTime()) : 0;

  const totalMorningEvening = AZKAR_DATA.filter(
    (a) => a.category === 'morning' || a.category === 'evening'
  ).length;
  const azkarPct = Math.min(100, Math.round((azkarCompletedCount / Math.max(1, totalMorningEvening)) * 100));

  const gregorianStr = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner: Hijri Date + Next Prayer Countdown */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B3D2E] via-[#0F4D3A] to-[#0B1F19] border border-gold/25 p-6 md:p-8 text-[#FAF7F0] shadow-elevated">
        <div className="absolute inset-0 islamic-pattern opacity-60 pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#DFBE6F]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/10">
                <MapPin className="w-3.5 h-3.5" />
                {isAr ? location.nameAr : location.nameEn}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10">
                {dailyPrayers ? (isAr ? dailyPrayers.hijriDateAr : dailyPrayers.hijriDateEn) : '—'}
              </span>
            </div>

            <h1 className="font-quran text-3xl md:text-4xl font-bold pt-1">
              {isAr
                ? `الصلاة القادمة: ${PRAYER_LABELS[nextPrayer].ar}`
                : `Next Prayer: ${PRAYER_LABELS[nextPrayer].en}`}
            </h1>
            <p className="text-sm text-white/75">{gregorianStr}</p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="rounded-2xl bg-black/25 border border-white/15 backdrop-blur-md px-6 py-4 text-center min-w-[200px]">
              <div className="text-xs text-white/70 mb-1">
                {isAr ? 'الوقت المتبقي للأذان' : 'Time Remaining'}
              </div>
              <div className="text-4xl font-bold tabular-nums text-[#F0D594]">
                {formatDurationCountdown(countdownMs, settings.language)}
              </div>
              {nextTimeIso && (
                <div className="text-xs text-white/75 mt-1">
                  {formatTimeInTimezone(nextTimeIso, location.timezone, settings.language)}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Button
                variant="gold"
                size="sm"
                onClick={() => void window.sakinah?.triggerTestTakeover(nextPrayer)}
              >
                <Shield className="w-4 h-4" />
                {isAr ? 'معاينة شاشة الصلاة' : 'Preview Prayer Takeover'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="bg-white/10 text-white border-white/15 hover:bg-white/20"
                onClick={() => setActiveSection('settings')}
              >
                <MapPin className="w-4 h-4" />
                {isAr ? 'تغيير المدينة' : 'Change Location'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Five Daily Prayer Cards + Sunrise */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-primary">
            {isAr ? 'مواقيت الصلاة اليوم' : "Today's Prayer Times"}
          </h2>
          <span className="text-xs text-secondary">
            {isAr
              ? `أنجزت ${toArabicDigits(prayedTodaySet.size, 'ar')} من ٥ صلوات اليوم`
              : `${prayedTodaySet.size} of 5 prayers completed today`}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((p) => {
            const isObligatory = p !== 'sunrise';
            const isNext = dailyPrayers?.nextPrayer === p;
            const isPrayed = isObligatory && prayedTodaySet.has(p as ObligatoryPrayer);
            const iso = dailyPrayers?.prayers[p];
            return (
              <div
                key={p}
                className={clsx(
                  'sakinah-card p-4 flex flex-col justify-between gap-3 relative overflow-hidden',
                  isNext && 'border-gold/60 ring-1 ring-gold/30 bg-elevated'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-primary">
                    {PRAYER_LABELS[p][settings.language]}
                  </span>
                  {isNext && (
                    <Badge tone="gold">{isAr ? 'القادمة' : 'Next'}</Badge>
                  )}
                  {p === 'sunrise' && <Sun className="w-4 h-4 text-gold" />}
                </div>

                <div className="text-xl font-bold tabular-nums text-primary">
                  {iso ? formatTimeInTimezone(iso, location.timezone, settings.language) : '--:--'}
                </div>

                {isObligatory ? (
                  <button
                    onClick={() => void togglePrayerLogged(p as ObligatoryPrayer)}
                    className={clsx(
                      'w-full py-1.5 px-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition',
                      isPrayed
                        ? 'bg-accent text-accent-fg'
                        : 'bg-subtle text-secondary hover:text-primary hover:bg-accent-soft'
                    )}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isPrayed
                        ? isAr
                          ? 'صليت الحمد لله'
                          : 'Prayed'
                        : isAr
                          ? 'تسجيل الصلاة'
                          : 'Mark Prayed'}
                    </span>
                  </button>
                ) : (
                  <div className="text-[11px] text-muted text-center py-1.5">
                    {isAr ? 'وقت الضحى بعدها' : 'Duha follows'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Dashboard Widgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Daily Azkar Progress */}
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-primary">
                {isAr ? 'أذكار اليوم' : 'Daily Azkar'}
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                {isAr ? 'حصن المسلم — الصباح والمساء' : 'Morning & Evening Remembrance'}
              </p>
            </div>
            <Sparkles className="w-5 h-5 text-gold" />
          </div>

          <div>
            <div className="flex justify-between text-xs text-secondary mb-1.5">
              <span>{isAr ? 'نسبة الإنجاز اليومي' : 'Daily Progress'}</span>
              <span className="font-semibold text-primary tabular-nums">
                {toArabicDigits(azkarPct, settings.language)}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-subtle overflow-hidden">
              <div
                className="h-full bg-accent rounded-full transition-all duration-300"
                style={{ width: `${azkarPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigateToAzkarCategory('morning')}
            >
              {isAr ? 'أذكار الصباح' : 'Morning'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigateToAzkarCategory('evening')}
            >
              {isAr ? 'أذكار المساء' : 'Evening'}
            </Button>
          </div>
        </Card>

        {/* Quran Reading Goal */}
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-primary">
                {isAr ? 'ورد القرآن الكريم' : 'Daily Quran Goal'}
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                {quranProgress
                  ? isAr
                    ? `آخر موضع: سورة رقم ${toArabicDigits(quranProgress.surahNumber, 'ar')} — صفحة ${toArabicDigits(quranProgress.pageNumber, 'ar')}`
                    : `Last read: Surah ${quranProgress.surahNumber}, Page ${quranProgress.pageNumber}`
                  : '—'}
              </p>
            </div>
            <BookOpen className="w-5 h-5 text-gold" />
          </div>

          <div>
            <div className="flex justify-between text-xs text-secondary mb-1.5">
              <span>
                {isAr
                  ? `${toArabicDigits(quranProgress?.todayPagesRead ?? 0, 'ar')} / ${toArabicDigits(settings.dailyQuranGoalPages, 'ar')} صفحات`
                  : `${quranProgress?.todayPagesRead ?? 0} / ${settings.dailyQuranGoalPages} pages`}
              </span>
              {!settings.privateMode && (
                <span className="text-gold font-medium">
                  {isAr
                    ? `سلسلة ${toArabicDigits(quranProgress?.streakDays ?? 0, 'ar')} يوم`
                    : `${quranProgress?.streakDays ?? 0}d streak`}
                </span>
              )}
            </div>
            <div className="w-full h-2 rounded-full bg-subtle overflow-hidden">
              <div
                className="h-full bg-gold rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((quranProgress?.todayPagesRead ?? 0) /
                        Math.max(1, settings.dailyQuranGoalPages)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>

          <Button size="sm" onClick={() => setActiveSection('quran')}>
            {isAr ? 'متابعة التلاوة' : 'Resume Reading'}
          </Button>
        </Card>

        {/* Quick Dhikr Counter */}
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-primary">
                {isAr ? 'مسبحة سريعة' : 'Quick Dhikr'}
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                {isAr ? 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ' : 'SubhanAllah wa bihamdihi'}
              </p>
            </div>
            <Badge tone="gold">
              {toArabicDigits(quickDhikrCount, settings.language)}
            </Badge>
          </div>

          <button
            onClick={() => void handleQuickTasbeeh()}
            className="w-full py-4 rounded-xl bg-accent-soft hover:bg-accent/25 border border-accent/30 text-primary font-quran text-2xl font-bold active:scale-[0.98] transition"
          >
            سُبْحَانَ اللَّهِ
          </button>

          <Button variant="ghost" size="sm" onClick={() => setActiveSection('tasbeeh')}>
            {isAr ? 'فتح المسبحة الرقمية الكاملة' : 'Open Full Digital Tasbeeh'}
          </Button>
        </Card>
      </div>

      {/* Bottom Row: Daily Authentic Inspiration + Personal Consistency */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge tone="gold">
                {insp.type === 'quran'
                  ? isAr
                    ? 'آية اليوم'
                    : 'Daily Verse'
                  : isAr
                    ? 'حديث صحيح'
                    : 'Authentic Hadith'}
              </Badge>
              <span className="text-xs text-muted">
                {isAr ? insp.sourceAr : insp.sourceEn}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => void handleToggleFav()}>
                <Heart
                  className={clsx('w-4 h-4', isFav ? 'fill-gold text-gold' : 'text-secondary')}
                />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void handleCopyInsp()}>
                {copiedId === insp.id ? (
                  <Check className="w-4 h-4 text-accent" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setInspIdx((i) => (i + 1) % DAILY_INSPIRATIONS.length)}
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <p className="font-quran text-2xl md:text-3xl leading-relaxed text-primary select-text-allowed">
            {insp.arabic}
          </p>
          <p className="text-sm text-secondary select-text-allowed">
            {isAr ? insp.reflectionAr : insp.english}
          </p>
          {!isAr && <p className="text-xs text-muted">{insp.reflectionEn}</p>}
        </Card>

        {/* Personal Consistency Overview (Respects Private Mode) */}
        <Card className="flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-semibold text-primary">
              {isAr ? 'الالتزام الأسبوعي' : 'Weekly Consistency'}
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              {isAr ? 'تشجيع مستمر دون ضغط' : 'Gentle encouragement, stored locally'}
            </p>
          </div>

          {settings.privateMode ? (
            <div className="py-6 text-center space-y-2">
              <Badge tone="neutral">{isAr ? 'الوضع الخاص مفعل' : 'Private Mode Active'}</Badge>
              <p className="text-xs text-muted">
                {isAr
                  ? 'تم إخفاء السلاسل والنسب الإحصائية بناءً على تفضيلك.'
                  : 'Streaks and percentages are hidden per your preference.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-gold tabular-nums">
                  {toArabicDigits(report?.prayerConsistencyPct ?? 0, settings.language)}%
                </span>
                <span className="text-xs text-secondary">
                  {isAr ? 'متوسط الأسبوع' : 'this week'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-subtle">
                  <div className="text-muted">{isAr ? 'أفضل سلسلة' : 'Best Streak'}</div>
                  <div className="font-bold text-primary mt-0.5 tabular-nums">
                    {toArabicDigits(report?.bestStreak ?? 0, settings.language)}{' '}
                    {isAr ? 'يوم' : 'days'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-subtle">
                  <div className="text-muted">{isAr ? 'السلسلة الحالية' : 'Current'}</div>
                  <div className="font-bold text-accent mt-0.5 tabular-nums">
                    {toArabicDigits(report?.currentStreak ?? 0, settings.language)}{' '}
                    {isAr ? 'يوم' : 'days'}
                  </div>
                </div>
              </div>
            </div>
          )}

          <Button variant="secondary" size="sm" onClick={() => setActiveSection('stats')}>
            {isAr ? 'عرض التقرير الأسبوعي' : 'View Weekly Report'}
          </Button>
        </Card>
      </div>
    </div>
  );
};

