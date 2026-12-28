import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { AZKAR_DATA } from '@shared/data/azkarData';
import { getLocalDateStr, toArabicDigits } from '@shared/i18n';
import type { AzkarCategory, AzkarProgressRecord } from '@shared/types';

const CATEGORIES: Array<{ id: AzkarCategory; ar: string; en: string }> = [
  { id: 'morning', ar: 'أذكار الصباح', en: 'Morning Azkar' },
  { id: 'evening', ar: 'أذكار المساء', en: 'Evening Azkar' },
  { id: 'after_prayer', ar: 'أذكار بعد الصلاة', en: 'After Prayer' },
  { id: 'sleep', ar: 'أذكار النوم', en: 'Sleep Azkar' },
  { id: 'wakeup', ar: 'أذكار الاستيقاظ', en: 'Wake-up Azkar' },
  { id: 'general', ar: 'الأذكار العامة', en: 'General Dhikr' },
];

export const AzkarPage: React.FC = () => {
  const { settings, location, azkarInitialCategory } = useApp();
  const isAr = settings.language === 'ar';
  const todayStr = getLocalDateStr(new Date(), location.timezone);

  const [category, setCategory] = useState<AzkarCategory>(
    (azkarInitialCategory as AzkarCategory) || 'morning'
  );
  const [progressList, setProgressList] = useState<AzkarProgressRecord[]>([]);

  useEffect(() => {
    if (azkarInitialCategory) {
      setCategory(azkarInitialCategory as AzkarCategory);
    }
  }, [azkarInitialCategory]);

  useEffect(() => {
    if (!window.sakinah) return;
    window.sakinah.getAzkarProgress(todayStr).then(setProgressList);
  }, [todayStr]);

  const items = useMemo(
    () => AZKAR_DATA.filter((item) => item.category === category),
    [category]
  );

  const progressMap = useMemo(() => {
    const m = new Map<string, AzkarProgressRecord>();
    for (const p of progressList) {
      if (p.category === category) m.set(p.dhikrId, p);
    }
    return m;
  }, [progressList, category]);

  const completedInCat = items.filter((i) => progressMap.get(i.id)?.completed).length;
  const pct = Math.round((completedInCat / Math.max(1, items.length)) * 100);

  const handleTapDhikr = async (dhikrId: string, repeatCount: number) => {
    const existing = progressMap.get(dhikrId);
    const nextCount = Math.min(repeatCount, (existing?.currentCount ?? 0) + 1);
    const completed = nextCount >= repeatCount;
    const rec: AzkarProgressRecord = {
      dateStr: todayStr,
      category,
      dhikrId,
      currentCount: nextCount,
      targetCount: repeatCount,
      completed,
    };

    setProgressList((prev) => [
      ...prev.filter((p) => !(p.category === category && p.dhikrId === dhikrId)),
      rec,
    ]);
    await window.sakinah?.updateAzkarProgress(rec);
  };

  const handleMarkDone = async (dhikrId: string, repeatCount: number) => {
    const rec: AzkarProgressRecord = {
      dateStr: todayStr,
      category,
      dhikrId,
      currentCount: repeatCount,
      targetCount: repeatCount,
      completed: true,
    };
    setProgressList((prev) => [
      ...prev.filter((p) => !(p.category === category && p.dhikrId === dhikrId)),
      rec,
    ]);
    await window.sakinah?.updateAzkarProgress(rec);
  };

  const handleResetCategory = async () => {
    await window.sakinah?.resetAzkarCategory(todayStr, category);
    setProgressList((prev) => prev.filter((p) => p.category !== category));
  };

  return (
    <div className="space-y-6 pb-8">
      <SectionHeader
        title={isAr ? 'الأذكار والأدعية المأثورة' : 'Authentic Islamic Azkar'}
        subtitle={
          isAr
            ? 'أذكار صحيحة موثقة من القرآن الكريم وحصن المسلم مع بيان المصدر والدرجة'
            : 'Verified remembrances from the Noble Quran & Sahih Hadith with sources'
        }
        action={
          <Button variant="secondary" size="sm" onClick={() => void handleResetCategory()}>
            <RotateCcw className="w-3.5 h-3.5" />
            {isAr ? 'إعادة ضبط القسم' : 'Reset Session'}
          </Button>
        }
      />

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={clsx(
              'px-4 py-2 rounded-xl text-sm font-medium border transition',
              category === c.id
                ? 'bg-accent text-accent-fg border-accent shadow-sm'
                : 'bg-surface text-secondary border-border hover:text-primary'
            )}
          >
            {isAr ? c.ar : c.en}
          </button>
        ))}
      </div>

      {/* Session Progress Bar */}
      <Card className="p-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium text-primary flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-gold" />
            {isAr
              ? `أنجزت ${toArabicDigits(completedInCat, 'ar')} من ${toArabicDigits(items.length, 'ar')} ذكر`
              : `Completed ${completedInCat} of ${items.length} remembrances`}
          </span>
          <span className="font-bold text-gold tabular-nums">
            {toArabicDigits(pct, settings.language)}%
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-subtle overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </Card>

      {/* Azkar Interactive Cards */}
      <div className="space-y-4">
        {items.map((item) => {
          const prog = progressMap.get(item.id);
          const count = prog?.currentCount ?? 0;
          const done = prog?.completed ?? false;
          const remaining = Math.max(0, item.repeatCount - count);

          return (
            <Card
              key={item.id}
              className={clsx(
                'transition-all duration-200',
                done && 'border-accent/50 bg-accent-soft/40'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-primary">
                    {isAr ? item.titleAr : item.titleEn}
                  </span>
                  <Badge tone={item.contentType === 'quran' ? 'gold' : 'emerald'}>
                    {isAr ? item.gradeAr : item.gradeEn}
                  </Badge>
                </div>
                <span className="text-xs text-muted">
                  {isAr ? item.sourceAr : item.sourceEn}
                </span>
              </div>

              <div
                onClick={() => !done && void handleTapDhikr(item.id, item.repeatCount)}
                className={clsx(
                  'p-4 rounded-xl bg-elevated/80 border border-border mb-3 transition select-text-allowed',
                  !done && 'cursor-pointer hover:border-gold/40 active:scale-[0.995]'
                )}
              >
                <p className="font-quran text-2xl leading-[2.1] text-primary">{item.textAr}</p>
                {!isAr && (
                  <p className="text-sm text-secondary mt-3 leading-relaxed">
                    {item.translationEn}
                  </p>
                )}
              </div>

              {(item.virtueAr || item.virtueEn) && (
                <p className="text-xs text-gold mb-3">
                  ✦ {isAr ? item.virtueAr : item.virtueEn}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={done ? 'secondary' : 'primary'}
                    disabled={done}
                    onClick={() => void handleTapDhikr(item.id, item.repeatCount)}
                  >
                    {done ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-accent" />
                        {isAr ? 'مكتمل' : 'Completed'}
                      </>
                    ) : (
                      <>
                        <span>{isAr ? 'تسبيح / عدّ' : 'Count'}</span>
                        <span className="px-2 py-0.5 rounded-md bg-black/20 tabular-nums">
                          {toArabicDigits(count, settings.language)} /{' '}
                          {toArabicDigits(item.repeatCount, settings.language)}
                        </span>
                      </>
                    )}
                  </Button>

                  {!done && item.repeatCount > 3 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleMarkDone(item.id, item.repeatCount)}
                    >
                      {isAr ? 'تحديد كمكتمل' : 'Mark Complete'}
                    </Button>
                  )}
                </div>

                <span className="text-xs text-secondary tabular-nums">
                  {done
                    ? isAr
                      ? 'تقبل الله ذكرك'
                      : 'Accepted, Alhamdulillah'
                    : isAr
                      ? `المتبقي: ${toArabicDigits(remaining, 'ar')}`
                      : `${remaining} left`}
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

