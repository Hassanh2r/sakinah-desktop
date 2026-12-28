import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, EyeOff, Plus, Target, Trash2, TrendingUp } from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { toArabicDigits } from '@shared/i18n';
import type { PersonalGoal, WeeklyReportSummary } from '@shared/types';

export const StatsPage: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';

  const [report, setReport] = useState<WeeklyReportSummary | null>(null);
  const [goals, setGoals] = useState<PersonalGoal[]>([]);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('1');

  useEffect(() => {
    if (!window.sakinah) return;
    Promise.all([
      window.sakinah.getWeeklyReport(),
      window.sakinah.getPersonalGoals(),
    ]).then(([rep, g]) => {
      setReport(rep);
      setGoals(g);
    });
  }, []);

  const handleGoalStep = async (g: PersonalGoal, delta: number) => {
    if (!window.sakinah) return;
    const updated = await window.sakinah.updateGoalProgress(g.id, Math.max(0, g.todayValue + delta));
    setGoals(updated);
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim() || !window.sakinah) return;
    const updated = await window.sakinah.upsertPersonalGoal({
      titleAr: newGoalTitle.trim(),
      titleEn: newGoalTitle.trim(),
      targetValue: Math.max(1, Number(newGoalTarget) || 1),
      goalType: 'custom',
      unitAr: 'مرة',
      unitEn: 'times',
    });
    setGoals(updated);
    setNewGoalTitle('');
    setNewGoalTarget('1');
  };

  const handleDeleteGoal = async (id: string) => {
    if (!window.sakinah) return;
    const updated = await window.sakinah.deletePersonalGoal(id);
    setGoals(updated);
  };

  if (settings.privateMode) {
    return (
      <div className="space-y-6 pb-8">
        <SectionHeader
          title={isAr ? 'الإحصائيات والتقرير الأسبوعي' : 'Statistics & Weekly Report'}
          subtitle={isAr ? 'بياناتك محفوظة محلياً على جهازك فقط' : 'Stored privately on your local device'}
        />
        <Card className="py-16 text-center max-w-xl mx-auto space-y-4">
          <EyeOff className="w-12 h-12 mx-auto text-gold" />
          <h2 className="text-xl font-bold text-primary">
            {isAr ? 'الوضع الخاص مفعل حالياً' : 'Private Mode is Enabled'}
          </h2>
          <p className="text-sm text-secondary max-w-md mx-auto">
            {isAr
              ? 'إحصائيات الأداء والسلاسل مخفية لتبقى عبادتك هادئة وبعيدة عن الأرقام. يمكنك تعطيل الوضع الخاص مؤقتاً متى شئت.'
              : 'Streaks and performance scores are hidden to keep your worship serene and private.'}
          </p>
          <Button variant="secondary" onClick={() => void updateSettings({ privateMode: false })}>
            {isAr ? 'إظهار الإحصائيات' : 'Show Statistics'}
          </Button>
        </Card>
      </div>
    );
  }

  const chartData =
    report?.dailyBreakdown.map((d) => ({
      name: isAr ? d.labelAr : d.labelEn,
      prayed: d.prayedCount,
      onTime: d.onTimeCount,
    })) ?? [];

  return (
    <div className="space-y-6 pb-8">
      <SectionHeader
        title={isAr ? 'التقرير الإسلامي الأسبوعي والإحصائيات' : 'Weekly Islamic Report & Statistics'}
        subtitle={
          report
            ? isAr
              ? `فترة التقرير: ${report.weekStart} إلى ${report.weekEnd} · كل خطوة صغيرة تقربك إلى الله`
              : `Report period: ${report.weekStart} to ${report.weekEnd} · Every sincere step counts`
            : ''
        }
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void updateSettings({ privateMode: true })}
          >
            <EyeOff className="w-3.5 h-3.5" />
            {isAr ? 'تفعيل الوضع الخاص' : 'Enable Private Mode'}
          </Button>
        }
      />

      {/* Weekly KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="space-y-1">
          <div className="text-xs text-secondary">{isAr ? 'الالتزام بالصلوات' : 'Prayer Consistency'}</div>
          <div className="text-3xl font-bold text-gold tabular-nums">
            {toArabicDigits(report?.prayerConsistencyPct ?? 0, settings.language)}%
          </div>
          <div className="text-xs text-accent flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            {report && report.improvementDelta >= 0
              ? isAr
                ? `+${toArabicDigits(report.improvementDelta, 'ar')}% مقارنة بالأسبوع الماضي`
                : `+${report.improvementDelta}% vs last week`
              : isAr
                ? 'استمر بالتقدم الهادئ كل يوم'
                : 'Keep building gently each day'}
          </div>
        </Card>

        <Card className="space-y-1">
          <div className="text-xs text-secondary">{isAr ? 'أفضل سلسلة أيام' : 'Best Streak'}</div>
          <div className="text-3xl font-bold text-primary tabular-nums">
            {toArabicDigits(report?.bestStreak ?? 0, settings.language)}{' '}
            <span className="text-sm font-normal text-secondary">{isAr ? 'يوم' : 'days'}</span>
          </div>
          <div className="text-xs text-muted">
            {isAr
              ? `الحالية: ${toArabicDigits(report?.currentStreak ?? 0, 'ar')} يوم`
              : `Current: ${report?.currentStreak ?? 0} days`}
          </div>
        </Card>

        <Card className="space-y-1">
          <div className="text-xs text-secondary">{isAr ? 'تلاوة القرآن (الأسبوع)' : 'Quran Pages (Week)'}</div>
          <div className="text-3xl font-bold text-primary tabular-nums">
            {toArabicDigits(report?.quranPagesRead ?? 0, settings.language)}
          </div>
          <div className="text-xs text-muted">
            {isAr
              ? `جلسات الأذكار: ${toArabicDigits(report?.azkarCompletedSessions ?? 0, 'ar')}`
              : `Azkar sessions: ${report?.azkarCompletedSessions ?? 0}`}
          </div>
        </Card>

        <Card className="space-y-1">
          <div className="text-xs text-secondary">{isAr ? 'التسبيحات هذا الأسبوع' : 'Weekly Tasbeeh'}</div>
          <div className="text-3xl font-bold text-gold tabular-nums">
            {toArabicDigits(report?.tasbeehTotal ?? 0, settings.language)}
          </div>
          <div className="text-xs text-muted flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-gold" />
            {isAr ? 'أحب الأعمال أدومها وإن قل' : 'Consistency is most beloved'}
          </div>
        </Card>
      </div>

      {/* Weekly Chart + 30-Day Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-4">
          <h3 className="font-semibold text-primary">
            {isAr ? 'رسم الالتزام الأسبوعي بالصلوات (من ٥)' : 'Weekly Prayer Completion Chart (out of 5)'}
          </h3>
          <div className="h-60 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#8FA39B" fontSize={12} />
                <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} stroke="#8FA39B" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121A17',
                    border: '1px solid rgba(200,162,74,0.3)',
                    borderRadius: '10px',
                    color: '#F4EFE4',
                  }}
                />
                <Bar dataKey="prayed" name={isAr ? 'المكتملة' : 'Completed'} fill="#1A8364" radius={[6, 6, 0, 0]} />
                <Bar dataKey="onTime" name={isAr ? 'في وقتها' : 'On Time'} fill="#D4AF59" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-primary">
              {isAr ? 'خريطة الالتزام (آخر ٣٠ يوماً)' : '30-Day Salah Heatmap'}
            </h3>
            <Badge tone="emerald">{isAr ? 'تقدم إيجابي' : 'Positive View'}</Badge>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {report?.monthlyHeatmap.map((day) => {
              const level =
                day.count >= 5
                  ? 'bg-[#1A8364] border-[#2BB088] text-white'
                  : day.count >= 3
                    ? 'bg-[#1A8364]/55 border-[#1A8364]/60 text-white'
                    : day.count >= 1
                      ? 'bg-[#1A8364]/25 border-[#1A8364]/35 text-primary'
                      : 'bg-subtle border-border text-muted';
              return (
                <div
                  key={day.dateStr}
                  title={`${day.dateStr}: ${day.count}/5`}
                  className={clsx(
                    'aspect-square rounded-lg border flex flex-col items-center justify-center text-[11px] tabular-nums transition',
                    level
                  )}
                >
                  <span className="font-bold">{day.dateStr.slice(8)}</span>
                  <span className="text-[9px] opacity-80">{day.count}/5</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Personal Islamic Goals */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-gold" />
            <h2 className="font-semibold text-primary">
              {isAr ? 'أهدافي الإيمانية اليومية' : 'Personal Islamic Goals'}
            </h2>
          </div>

          <form onSubmit={(e) => void handleAddGoal(e)} className="flex items-center gap-2">
            <input
              type="text"
              placeholder={isAr ? 'هدف جديد (مثل: قيام الليل)...' : 'New goal...'}
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-elevated border border-border text-xs text-primary"
            />
            <input
              type="number"
              min={1}
              max={1000}
              value={newGoalTarget}
              onChange={(e) => setNewGoalTarget(e.target.value)}
              className="w-16 px-2.5 py-1.5 rounded-xl bg-elevated border border-border text-xs text-primary"
            />
            <Button type="submit" size="sm">
              <Plus className="w-3.5 h-3.5" />
              {isAr ? 'إضافة' : 'Add'}
            </Button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.todayValue / Math.max(1, g.targetValue)) * 100));
            return (
              <div
                key={g.id}
                className={clsx(
                  'p-4 rounded-xl border space-y-3',
                  g.completedToday
                    ? 'bg-accent-soft border-accent/40'
                    : 'bg-elevated border-border'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-primary flex items-center gap-1.5">
                      {g.completedToday && <CheckCircle2 className="w-4 h-4 text-accent" />}
                      {isAr ? g.titleAr : g.titleEn}
                    </div>
                    <div className="text-xs text-secondary mt-0.5 tabular-nums">
                      {toArabicDigits(g.todayValue, settings.language)} /{' '}
                      {toArabicDigits(g.targetValue, settings.language)}{' '}
                      {isAr ? g.unitAr : g.unitEn}
                    </div>
                  </div>
                  {g.goalType === 'custom' && (
                    <button
                      onClick={() => void handleDeleteGoal(g.id)}
                      className="text-muted hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="w-full h-1.5 rounded-full bg-subtle overflow-hidden">
                  <div className="h-full bg-gold rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>

                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => void handleGoalStep(g, 1)}>
                    +1
                  </Button>
                  {g.targetValue >= 10 && (
                    <Button size="sm" variant="secondary" onClick={() => void handleGoalStep(g, 10)}>
                      +10
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

