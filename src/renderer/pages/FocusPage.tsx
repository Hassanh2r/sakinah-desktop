import React, { useEffect, useState } from 'react';
import { Flame, Moon, Pause, Play, RotateCcw, Sparkles, Sun } from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader, Toggle } from '../components/ui';
import {
  formatDurationCountdown,
  formatTimeInTimezone,
  getLocalDateStr,
  toArabicDigits,
} from '@shared/i18n';
import type { RamadanDayLog } from '@shared/types';

type FocusModeType = 'quran' | 'dhikr' | 'prayer_prep' | 'work_worship';

const FOCUS_PRESETS: Array<{
  id: FocusModeType;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  defaultMinutes: number;
}> = [
  {
    id: 'quran',
    ar: 'جلسة تدبر القرآن',
    en: 'Quran Reading Focus',
    descAr: 'بيئة هادئة خالية من التشتيت لتلاوة وردك اليومي',
    descEn: 'Distraction-free calm session for your daily Quran reading',
    defaultMinutes: 20,
  },
  {
    id: 'dhikr',
    ar: 'خلوة الذكر والدعاء',
    en: 'Dhikr & Reflection',
    descAr: 'دقائق من السكينة للذكر والاستغفار والصلاة على النبي ﷺ',
    descEn: 'Peaceful minutes dedicated to remembrance and dua',
    defaultMinutes: 10,
  },
  {
    id: 'prayer_prep',
    ar: 'الاستعداد للصلاة',
    en: 'Prayer Preparation',
    descAr: 'إنهاء العمل بهدوء والتهيؤ للوضوء قبل الأذان',
    descEn: 'Wind down tasks and prepare calmly for Wudu and Salah',
    defaultMinutes: 10,
  },
  {
    id: 'work_worship',
    ar: 'توازن العمل والعبادة',
    en: 'Work & Worship Block',
    descAr: 'جلسة تركيز إنتاجية تنتهي بذكر قصير أو صلاة',
    descEn: 'Focused work sprint paired with a mindful remembrance break',
    defaultMinutes: 45,
  },
];

export const FocusPage: React.FC = () => {
  const { settings, location, dailyPrayers, now, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const todayStr = getLocalDateStr(now, location.timezone);

  const [mode, setMode] = useState<FocusModeType>('quran');
  const [minutes, setMinutes] = useState(20);
  const [remainingSec, setRemainingSec] = useState(20 * 60);
  const [running, setRunning] = useState(false);
  const [dimScreen, setDimScreen] = useState(false);

  // Ramadan tracker state
  const [ramadanLogs, setRamadanLogs] = useState<RamadanDayLog[]>([]);
  const [todayRamadan, setTodayRamadan] = useState<RamadanDayLog>({
    dateStr: todayStr,
    fasted: false,
    taraweehRakahs: 0,
    quranPages: 0,
    suhoorDone: false,
    notes: '',
  });

  useEffect(() => {
    if (!window.sakinah) return;
    window.sakinah.getRamadanLogs().then((logs) => {
      setRamadanLogs(logs);
      const found = logs.find((l) => l.dateStr === todayStr);
      if (found) setTodayRamadan(found);
    });
  }, [todayStr]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setDimScreen(false);
          void window.sakinah?.logFocusSession({
            modeType: mode,
            durationMinutes: minutes,
            completed: true,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode, minutes]);

  const selectPreset = (presetId: FocusModeType, mins: number) => {
    setRunning(false);
    setMode(presetId);
    setMinutes(mins);
    setRemainingSec(mins * 60);
  };

  const saveRamadanUpdate = async (next: RamadanDayLog) => {
    setTodayRamadan(next);
    if (!window.sakinah) return;
    const updated = await window.sakinah.saveRamadanLog(next);
    setRamadanLogs(updated);
  };

  // Location-aware Suhoor (Fajr) & Iftar (Maghrib) countdowns
  const fajrIso = dailyPrayers?.prayers.fajr;
  const maghribIso = dailyPrayers?.prayers.maghrib;
  const iftarMs = maghribIso ? Math.max(0, new Date(maghribIso).getTime() - now.getTime()) : 0;
  const suhoorMs = fajrIso ? Math.max(0, new Date(fajrIso).getTime() - now.getTime()) : 0;

  const totalFastedDays = ramadanLogs.filter((l) => l.fasted).length;
  const totalRamadanPages = ramadanLogs.reduce((acc, l) => acc + l.quranPages, 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Optional Dimmed Zen Overlay */}
      {dimScreen && running && (
        <div className="fixed inset-0 z-50 bg-[#050908]/95 islamic-pattern flex flex-col items-center justify-center p-8 text-[#FAF7F0]">
          <Badge tone="gold" className="mb-4">
            {isAr ? 'وضع العبادة الهادئ' : 'Ibadah Focus Mode'}
          </Badge>
          <div className="font-quran text-4xl font-bold mb-6">
            {isAr
              ? FOCUS_PRESETS.find((p) => p.id === mode)?.ar
              : FOCUS_PRESETS.find((p) => p.id === mode)?.en}
          </div>
          <div className="text-7xl font-bold tabular-nums text-[#DFBE6F] mb-8">
            {formatDurationCountdown(remainingSec * 1000, settings.language)}
          </div>
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setRunning(false)}>
              <Pause className="w-4 h-4" />
              {isAr ? 'إيقاف مؤقت' : 'Pause'}
            </Button>
            <Button variant="gold" onClick={() => setDimScreen(false)}>
              {isAr ? 'العودة للواجهة' : 'Exit Dim Screen'}
            </Button>
          </div>
        </div>
      )}

      <SectionHeader
        title={isAr ? 'وضع العبادة والتركيز ورمضان' : 'Ibadah Focus Mode & Ramadan Mode'}
        subtitle={
          isAr
            ? 'احمِ وقتك من التشتت وخصص جلسات هادئة للقرآن والذكر والعمل المبارك'
            : 'Protect your time from distractions with dedicated worship & Ramadan tools'
        }
      />

      {/* IBADAH FOCUS MODE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Flame className="w-5 h-5 text-gold" />
            <h2 className="font-semibold text-primary">
              {isAr ? 'اختر نوع الجلسة' : 'Select Focus Session'}
            </h2>
          </div>

          {FOCUS_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => selectPreset(p.id, p.defaultMinutes)}
              className={clsx(
                'w-full text-start p-3.5 rounded-xl border transition',
                mode === p.id
                  ? 'bg-accent-soft border-accent/50'
                  : 'bg-elevated border-border hover:border-border-strong'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-primary">
                  {isAr ? p.ar : p.en}
                </span>
                <Badge tone="gold">
                  {toArabicDigits(p.defaultMinutes, settings.language)} {isAr ? 'د' : 'm'}
                </Badge>
              </div>
              <p className="text-xs text-secondary mt-1">{isAr ? p.descAr : p.descEn}</p>
            </button>
          ))}
        </Card>

        <Card className="lg:col-span-7 islamic-pattern flex flex-col items-center justify-center text-center p-8 space-y-5">
          <Badge tone="emerald">
            <Sparkles className="w-3.5 h-3.5" />
            {isAr ? 'جلسة تركيز وعبادة' : 'IBADAH FOCUS SESSION'}
          </Badge>

          <div className="text-6xl font-bold tabular-nums text-gold">
            {formatDurationCountdown(remainingSec * 1000, settings.language)}
          </div>

          <div className="flex items-center gap-2">
            {[10, 15, 20, 30, 45].map((m) => (
              <button
                key={m}
                disabled={running}
                onClick={() => {
                  setMinutes(m);
                  setRemainingSec(m * 60);
                }}
                className={clsx(
                  'px-3 py-1 rounded-lg text-xs border transition',
                  minutes === m
                    ? 'bg-accent text-accent-fg border-accent'
                    : 'bg-elevated text-secondary border-border'
                )}
              >
                {toArabicDigits(m, settings.language)} {isAr ? 'د' : 'm'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button size="lg" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              {running
                ? isAr
                  ? 'إيقاف مؤقت'
                  : 'Pause'
                : isAr
                  ? 'بدء الجلسة'
                  : 'Start Session'}
            </Button>

            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                setRunning(false);
                setRemainingSec(minutes * 60);
              }}
            >
              <RotateCcw className="w-4 h-4" />
              {isAr ? 'إعادة' : 'Reset'}
            </Button>

            <Button
              variant="gold"
              size="lg"
              onClick={() => {
                setRunning(true);
                setDimScreen(true);
              }}
            >
              <Moon className="w-4 h-4" />
              {isAr ? 'تعتيم الشاشة للتركيز' : 'Dim Screen Focus'}
            </Button>
          </div>
        </Card>
      </div>

      {/* SPECIAL RAMADAN MODE */}
      <Card className="space-y-5 border-gold/30 bg-gradient-to-br from-surface to-elevated">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gold-soft border border-gold/30 flex items-center justify-center">
              <Moon className="w-6 h-6 text-gold" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary">
                {isAr ? 'وضع شهر رمضان المبارك' : 'Ramadan Companion Mode'}
              </h2>
              <p className="text-xs text-secondary">
                {isAr
                  ? `أوقات السحور والإفطار الدقيقة حسب موقعك: ${location.nameAr}`
                  : `Location-aware Suhoor & Iftar times for ${location.nameEn}`}
              </p>
            </div>
          </div>

          <Toggle
            checked={settings.ramadanModeEnabled}
            onChange={(v) => void updateSettings({ ramadanModeEnabled: v })}
            label={isAr ? 'تفعيل وضع رمضان' : 'Enable Ramadan Mode'}
          />
        </div>

        {/* Location-Aware Suhoor & Iftar Times */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-surface border border-border flex items-center justify-between">
            <div>
              <div className="text-xs text-secondary flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-gold" />
                {isAr ? 'الإمساك / أذان الفجر (نهاية السحور)' : 'Suhoor Ends (Fajr)'}
              </div>
              <div className="text-2xl font-bold tabular-nums text-primary mt-1">
                {fajrIso ? formatTimeInTimezone(fajrIso, location.timezone, settings.language) : '--:--'}
              </div>
            </div>
            {suhoorMs > 0 && (
              <Badge tone="gold">{formatDurationCountdown(suhoorMs, settings.language)}</Badge>
            )}
          </div>

          <div className="p-4 rounded-xl bg-surface border border-border flex items-center justify-between">
            <div>
              <div className="text-xs text-secondary flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-gold" />
                {isAr ? 'موعد الإفطار (أذان المغرب)' : 'Iftar Time (Maghrib)'}
              </div>
              <div className="text-2xl font-bold tabular-nums text-primary mt-1">
                {maghribIso ? formatTimeInTimezone(maghribIso, location.timezone, settings.language) : '--:--'}
              </div>
            </div>
            {iftarMs > 0 && (
              <Badge tone="emerald">{formatDurationCountdown(iftarMs, settings.language)}</Badge>
            )}
          </div>
        </div>

        {/* Today's Ramadan Worship Log */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between">
            <span className="text-sm font-medium text-primary">{isAr ? 'صيام اليوم' : 'Fasted Today'}</span>
            <Toggle
              checked={todayRamadan.fasted}
              onChange={(v) => void saveRamadanUpdate({ ...todayRamadan, fasted: v })}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between">
            <span className="text-sm font-medium text-primary">{isAr ? 'السحور' : 'Suhoor Done'}</span>
            <Toggle
              checked={todayRamadan.suhoorDone}
              onChange={(v) => void saveRamadanUpdate({ ...todayRamadan, suhoorDone: v })}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-primary">{isAr ? 'ركعات التراويح' : 'Taraweeh'}</span>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  void saveRamadanUpdate({
                    ...todayRamadan,
                    taraweehRakahs: Math.max(0, todayRamadan.taraweehRakahs - 2),
                  })
                }
              >
                -2
              </Button>
              <span className="font-bold text-gold w-6 text-center tabular-nums">
                {todayRamadan.taraweehRakahs}
              </span>
              <Button
                size="sm"
                variant="primary"
                onClick={() =>
                  void saveRamadanUpdate({
                    ...todayRamadan,
                    taraweehRakahs: todayRamadan.taraweehRakahs + 2,
                  })
                }
              >
                +2
              </Button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-primary">{isAr ? 'صفحات القرآن' : 'Quran Pages'}</span>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  void saveRamadanUpdate({
                    ...todayRamadan,
                    quranPages: Math.max(0, todayRamadan.quranPages - 1),
                  })
                }
              >
                -1
              </Button>
              <span className="font-bold text-gold w-6 text-center tabular-nums">
                {todayRamadan.quranPages}
              </span>
              <Button
                size="sm"
                variant="primary"
                onClick={() =>
                  void saveRamadanUpdate({
                    ...todayRamadan,
                    quranPages: todayRamadan.quranPages + 1,
                  })
                }
              >
                +1
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-secondary pt-2 border-t border-border">
          <span>
            {isAr
              ? `إجمالي أيام الصيام المسجلة: ${toArabicDigits(totalFastedDays, 'ar')} يوم · صفحات القرآن في رمضان: ${toArabicDigits(totalRamadanPages, 'ar')} صفحة`
              : `Logged fasted days: ${totalFastedDays} · Ramadan Quran pages: ${totalRamadanPages}`}
          </span>
          <span>
            {isAr
              ? `تذكير السحور قبل الفجر بـ ${settings.suhoorReminderMinutesBeforeFajr} د`
              : `Suhoor reminder: ${settings.suhoorReminderMinutesBeforeFajr}m before Fajr`}
          </span>
        </div>
      </Card>
    </div>
  );
};

