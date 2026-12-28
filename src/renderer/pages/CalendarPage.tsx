import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { ISLAMIC_OCCASIONS } from '@shared/data/inspirationsData';
import { formatTimeInTimezone, getLocalDateStr, PRAYER_LABELS, toArabicDigits } from '@shared/i18n';
import type { CustomCalendarReminder, DailyPrayerTimes } from '@shared/types';

export const CalendarPage: React.FC = () => {
  const { settings, location, dailyPrayers } = useApp();
  const isAr = settings.language === 'ar';

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [monthPrayers, setMonthPrayers] = useState<DailyPrayerTimes[]>([]);
  const [reminders, setReminders] = useState<CustomCalendarReminder[]>([]);
  const [title, setTitle] = useState('');
  const [dateStr, setDateStr] = useState(getLocalDateStr(now));
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!window.sakinah) return;
    window.sakinah.getMonthPrayers(year, month).then(setMonthPrayers);
  }, [year, month, location.id, settings.calculationMethod]);

  useEffect(() => {
    if (!window.sakinah) return;
    window.sakinah.getCalendarReminders().then(setReminders);
  }, []);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !window.sakinah) return;
    const next = await window.sakinah.addCalendarReminder({
      title: title.trim(),
      gregorianDate: dateStr,
      notes: notes.trim(),
    });
    setReminders(next);
    setTitle('');
    setNotes('');
  };

  const handleDeleteReminder = async (id: number) => {
    if (!window.sakinah) return;
    const next = await window.sakinah.deleteCalendarReminder(id);
    setReminders(next);
  };

  const monthTitle = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 15));

  const todayStr = getLocalDateStr(now, location.timezone);

  return (
    <div className="space-y-6 pb-8">
      <SectionHeader
        title={isAr ? 'التقويم الإسلامي ومواقيت الشهر' : 'Islamic Calendar & Monthly Timetable'}
        subtitle={
          dailyPrayers
            ? isAr
              ? `${dailyPrayers.hijriDateAr} · ${location.nameAr}`
              : `${dailyPrayers.hijriDateEn} · ${location.nameEn}`
            : ''
        }
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => shiftMonth(-1)}>
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </Button>
            <span className="text-sm font-semibold text-primary min-w-[130px] text-center">
              {monthTitle}
            </span>
            <Button variant="secondary" size="sm" onClick={() => shiftMonth(1)}>
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </Button>
          </div>
        }
      />

      {/* Monthly Prayer Timetable */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-xs text-start">
            <thead className="sticky top-0 bg-elevated border-b border-border text-secondary">
              <tr>
                <th className="py-3 px-4 text-start">{isAr ? 'التاريخ الميلادي' : 'Date'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'التاريخ الهجري' : 'Hijri'}</th>
                {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((p) => (
                  <th key={p} className="py-3 px-3 text-center">
                    {PRAYER_LABELS[p][settings.language]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {monthPrayers.map((day) => {
                const isToday = day.dateStr === todayStr;
                return (
                  <tr
                    key={day.dateStr}
                    className={isToday ? 'bg-accent-soft font-semibold text-primary' : 'hover:bg-subtle/60'}
                  >
                    <td className="py-2.5 px-4 tabular-nums">{day.dateStr}</td>
                    <td className="py-2.5 px-4 text-secondary">
                      {isAr ? day.hijriDateAr : day.hijriDateEn}
                    </td>
                    {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((p) => (
                      <td key={p} className="py-2.5 px-3 text-center tabular-nums">
                        {formatTimeInTimezone(day.prayers[p], day.timezone, settings.language)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Islamic Occasions */}
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-gold" />
            <h2 className="font-semibold text-primary">
              {isAr ? 'المناسبات والأيام الإسلامية المباركة' : 'Important Islamic Occasions'}
            </h2>
          </div>

          <div className="space-y-2.5">
            {ISLAMIC_OCCASIONS.map((occ) => (
              <div
                key={occ.id}
                className="p-3.5 rounded-xl bg-elevated border border-border flex items-start justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-sm text-primary">
                    {isAr ? occ.nameAr : occ.nameEn}
                  </div>
                  <p className="text-xs text-secondary mt-0.5">
                    {isAr ? occ.descriptionAr : occ.descriptionEn}
                  </p>
                </div>
                <Badge tone="gold" className="shrink-0">
                  {toArabicDigits(occ.hijriDay, settings.language)} /{' '}
                  {toArabicDigits(occ.hijriMonth, settings.language)} {isAr ? 'هـ' : 'H'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Custom Personal Islamic Reminders */}
        <Card className="space-y-4">
          <h2 className="font-semibold text-primary">
            {isAr ? 'تذكيراتك الخاصة (صيام الإثنين والخميس / الأيام البيض)' : 'Custom Islamic Reminders'}
          </h2>

          <form onSubmit={(e) => void handleAddReminder(e)} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder={isAr ? 'عنوان التذكير...' : 'Reminder title...'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              />
              <input
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder={isAr ? 'ملاحظة اختيارية...' : 'Optional notes...'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              />
              <Button type="submit" size="sm">
                <Plus className="w-4 h-4" />
                {isAr ? 'إضافة' : 'Add'}
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            {reminders.length === 0 && (
              <p className="text-xs text-muted text-center py-6">
                {isAr ? 'لم تضف تذكيرات مخصصة بعد.' : 'No custom reminders yet.'}
              </p>
            )}
            {reminders.map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-xl bg-elevated border border-border flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-semibold text-primary">{r.title}</div>
                  <div className="text-xs text-secondary">
                    {r.gregorianDate} {r.notes ? `· ${r.notes}` : ''}
                  </div>
                </div>
                <button
                  onClick={() => void handleDeleteReminder(r.id)}
                  className="p-1.5 text-muted hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

