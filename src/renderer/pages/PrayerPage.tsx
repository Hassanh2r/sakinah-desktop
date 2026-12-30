import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Play,
  Shield,
  Square,
  Volume2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader, Toggle } from '../components/ui';
import {
  CALCULATION_METHOD_LABELS,
  formatTimeInTimezone,
  getLocalDateStr,
  PRAYER_LABELS,
  toArabicDigits,
} from '@shared/i18n';
import { OBLIGATORY_PRAYERS } from '@shared/defaults';
import type {
  AdhanProfile,
  ObligatoryPrayer,
  PrayerCompletionStatus,
  QadaRecord,
} from '@shared/types';

export const PrayerPage: React.FC = () => {
  const { settings, location, dailyPrayers, todayLogs, updateSettings, refreshAll } = useApp();
  const isAr = settings.language === 'ar';

  const [profiles, setProfiles] = useState<AdhanProfile[]>([]);
  const [qada, setQada] = useState<QadaRecord[]>([]);
  const [playingFile, setPlayingFile] = useState<string | null>(null);
  const [customMinutes, setCustomMinutes] = useState(String(settings.protectionDurationMinutes));
  const [schedStatus, setSchedStatus] = useState<{
    isRunning: boolean;
    lastTickAt: string | null;
    lastWakeReconcileAt: string | null;
    pendingEventsCount: number;
    timezone: string;
  } | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const todayStr = dailyPrayers?.dateStr ?? getLocalDateStr(new Date(), location.timezone);

  useEffect(() => {
    if (!window.sakinah) return;
    Promise.all([
      window.sakinah.getAdhanProfiles(),
      window.sakinah.getQadaRecords(),
      window.sakinah.getSchedulerStatus(),
    ]).then(([profs, q, st]) => {
      setProfiles(profs);
      setQada(q);
      setSchedStatus(st);
    });
    return () => {
      previewAudioRef.current?.pause();
    };
  }, []);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPlayingFile(null);
  };

  const playPreview = async (fileName: string) => {
    if (playingFile === fileName) {
      stopPreview();
      return;
    }
    stopPreview();
    if (!window.sakinah) return;
    const url = await window.sakinah.getAudioDataUrl(fileName);
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = Math.max(0.05, Math.min(1, settings.adhanVolume / 100));
    previewAudioRef.current = audio;
    setPlayingFile(fileName);
    audio.onended = () => setPlayingFile(null);
    await audio.play().catch(() => setPlayingFile(null));
  };

  const handleStatusChange = async (prayer: ObligatoryPrayer, status: PrayerCompletionStatus) => {
    if (!window.sakinah) return;
    await window.sakinah.logPrayer({
      dateStr: todayStr,
      prayerName: prayer,
      status,
      onTime: status === 'prayed',
      prayedAt: status === 'prayed' || status === 'qada_done' ? new Date().toISOString() : null,
    });
    await refreshAll();
  };

  const handleQadaDelta = async (
    prayer: ObligatoryPrayer,
    deltaRem: number,
    deltaComp: number
  ) => {
    if (!window.sakinah) return;
    const updated = await window.sakinah.updateQada(prayer, deltaRem, deltaComp);
    setQada(updated);
  };

  const logMap = new Map(todayLogs.map((l) => [l.prayerName, l]));
  const methodLabel = CALCULATION_METHOD_LABELS[settings.calculationMethod];

  return (
    <div className="space-y-6 pb-8">
      <SectionHeader
        title={isAr ? 'الصلاة وحماية وقت الصلاة' : 'Prayer Times & Protection System'}
        subtitle={
          isAr
            ? `${location.nameAr} · طريقة الحساب: ${methodLabel.ar}`
            : `${location.nameEn} · Method: ${methodLabel.en}`
        }
        action={
          <Badge tone={schedStatus?.isRunning ? 'emerald' : 'amber'}>
            <Activity className="w-3.5 h-3.5" />
            {isAr
              ? `المحرك المستقل نشط (${toArabicDigits(schedStatus?.pendingEventsCount ?? 0, 'ar')} حدث مجدول)`
              : `Independent Scheduler Active (${schedStatus?.pendingEventsCount ?? 0} scheduled)`}
          </Badge>
        }
      />

      {/* Today's 5 Obligatory Prayers Tracker */}
      <Card>
        <h2 className="font-semibold text-primary mb-4">
          {isAr ? 'متابعة صلوات اليوم' : "Today's Prayer Tracker"}
        </h2>
        <div className="space-y-2.5">
          {OBLIGATORY_PRAYERS.map((p) => {
            const log = logMap.get(p);
            const iso = dailyPrayers?.prayers[p];
            const isNext = dailyPrayers?.nextPrayer === p;
            return (
              <div
                key={p}
                className={clsx(
                  'flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border transition',
                  isNext
                    ? 'bg-accent-soft border-accent/40'
                    : 'bg-elevated border-border'
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={clsx(
                      'w-9 h-9 rounded-xl flex items-center justify-center',
                      log?.status === 'prayed'
                        ? 'bg-accent text-accent-fg'
                        : 'bg-subtle text-gold'
                    )}
                  >
                    {log?.status === 'prayed' ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Clock className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-primary flex items-center gap-2">
                      <span>{PRAYER_LABELS[p][settings.language]}</span>
                      {isNext && <Badge tone="gold">{isAr ? 'القادمة' : 'Next'}</Badge>}
                    </div>
                    <div className="text-xs text-secondary tabular-nums">
                      {iso ? formatTimeInTimezone(iso, location.timezone, settings.language) : '—'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { k: 'prayed', ar: 'صليت الحمد لله', en: 'Prayed' },
                      { k: 'praying_now', ar: 'سأصلي الآن', en: 'Praying Now' },
                      { k: 'delayed', ar: 'تأجيل', en: 'Delayed' },
                      { k: 'missed', ar: 'فاتتني', en: 'Missed' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.k}
                      onClick={() => void handleStatusChange(p, opt.k)}
                      className={clsx(
                        'px-3 py-1.5 rounded-lg text-xs font-medium transition border',
                        log?.status === opt.k
                          ? 'bg-accent text-accent-fg border-accent'
                          : 'bg-surface text-secondary border-border hover:text-primary'
                      )}
                    >
                      {isAr ? opt.ar : opt.en}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Prayer Protection & Fullscreen Takeover Controls */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-gold" />
            <h2 className="font-semibold text-primary">
              {isAr ? 'نظام حماية وقت الصلاة (ملء الشاشة)' : 'Prayer Takeover & Protection'}
            </h2>
          </div>

          <Toggle
            checked={settings.prayerProtectionEnabled}
            onChange={(v) => void updateSettings({ prayerProtectionEnabled: v })}
            label={isAr ? 'تفعيل شاشة الصلاة بملء الشاشة عند الأذان' : 'Enable Fullscreen Prayer Takeover'}
            description={
              isAr
                ? 'تغطي الشاشة بواجهة هادئة مؤقتة عند دخول وقت الصلاة'
                : 'Displays a calm fullscreen prayer screen when prayer time arrives'
            }
          />

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <Toggle
              checked={settings.strictPrayerMode}
              onChange={(v) => void updateSettings({ strictPrayerMode: v })}
              label={isAr ? '🔒 الوضع الصارم (Strict Mode)' : '🔒 Strict Prayer Mode'}
              description={
                isAr
                  ? 'يخفي زر الخروج الطارئ والتأجيل ويمنع إغلاق شاشة الصلاة تماماً حتى ينتهي الوقت وتؤكد إتمامك للصلاة فعلياً (المعاينة تستمر ١٥ ثانية فقط للتجربة).'
                  : 'Removes Emergency Exit & Snooze and blocks closing the prayer screen until the session finishes and you confirm praying (preview runs 15s for testing).'
              }
            />
          </div>

          <Toggle
            checked={settings.coverAllDisplays}
            onChange={(v) => void updateSettings({ coverAllDisplays: v })}
            label={isAr ? 'تغطية جميع الشاشات المتصلة' : 'Cover all connected monitors'}
          />

          <div className="space-y-2 pt-1">
            <label className="text-xs font-medium text-secondary block">
              {isAr ? 'مدة جلسة حماية الصلاة (بالدقائق)' : 'Protection Session Duration (minutes)'}
            </label>
            <div className="flex flex-wrap gap-2">
              {[5, 10, 15, 20, 30].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setCustomMinutes(String(m));
                    void updateSettings({ protectionDurationMinutes: m });
                  }}
                  className={clsx(
                    'px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition',
                    settings.protectionDurationMinutes === m
                      ? 'bg-accent text-accent-fg border-accent'
                      : 'bg-subtle text-secondary border-border hover:text-primary'
                  )}
                >
                  {toArabicDigits(m, settings.language)} {isAr ? 'د' : 'm'}
                </button>
              ))}
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  onBlur={() => {
                    const n = Math.max(1, Math.min(60, Number(customMinutes) || 10));
                    setCustomMinutes(String(n));
                    void updateSettings({ protectionDurationMinutes: n });
                  }}
                  className="w-16 px-2.5 py-1.5 rounded-lg bg-elevated border border-border text-xs text-primary"
                />
                <span className="text-xs text-muted">{isAr ? 'مخصص' : 'Custom'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'مدة التأجيل (Snooze)' : 'Snooze Duration'}
              </label>
              <select
                value={settings.snoozeMinutes}
                onChange={(e) => void updateSettings({ snoozeMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              >
                {[3, 5, 10, 15].map((m) => (
                  <option key={m} value={m}>
                    {m} {isAr ? 'دقائق' : 'minutes'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'التنبيه قبل الأذان بـ' : 'Prep Reminder Before'}
              </label>
              <select
                value={settings.prepReminderEnabled ? settings.prepReminderMinutes : 0}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  void updateSettings({
                    prepReminderEnabled: val > 0,
                    prepReminderMinutes: val > 0 ? val : settings.prepReminderMinutes,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              >
                <option value={0}>{isAr ? 'معطل' : 'Disabled'}</option>
                <option value={5}>{isAr ? '5 دقائق' : '5 minutes'}</option>
                <option value={10}>{isAr ? '10 دقائق' : '10 minutes'}</option>
                <option value={15}>{isAr ? '15 دقيقة' : '15 minutes'}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-secondary block mb-1">
              {isAr
                ? 'سياسة الاسترداد بعد سكون/سبات ويندوز (Sleep/Hibernate)'
                : 'Missed Prayer Policy After Windows Sleep / Hibernate'}
            </label>
            <select
              value={settings.missedEventPolicy}
              onChange={(e) =>
                void updateSettings({
                  missedEventPolicy: e.target.value as typeof settings.missedEventPolicy,
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
            >
              <option value="gentle_notification">
                {isAr ? 'إشعار تذكير لطيف دون تشغيل أذان متأخر' : 'Gentle reminder notification (skip late Adhan)'}
              </option>
              <option value="offer_takeover">
                {isAr ? 'عرض شاشة الصلاة عند الاستيقاظ' : 'Offer Prayer Takeover screen on wake'}
              </option>
              <option value="silent">{isAr ? 'صامت تماماً عند الاستيقاظ' : 'Silent on wake'}</option>
            </select>
          </div>

          {/* Live Preview of Each Prayer's Visual Theme */}
          <div className="pt-2 border-t border-border">
            <div className="text-xs font-medium text-secondary mb-2">
              {isAr ? 'معاينة الهوية البصرية لشاشة الصلاة (لكل فرض):' : 'Live Preview Fullscreen Takeover Themes:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {OBLIGATORY_PRAYERS.map((p) => (
                <Button
                  key={p}
                  variant="secondary"
                  size="sm"
                  onClick={() => void window.sakinah?.triggerTestTakeover(p)}
                >
                  <Play className="w-3 h-3 text-gold" />
                  {PRAYER_LABELS[p][settings.language]}
                </Button>
              ))}
            </div>
          </div>
        </Card>

        {/* Smart Adhan Audio Studio */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-gold" />
            <h2 className="font-semibold text-primary">
              {isAr ? 'نظام الأذان الذكي' : 'Smart Adhan Audio System'}
            </h2>
          </div>

          <Toggle
            checked={settings.adhanEnabled}
            onChange={(v) => void updateSettings({ adhanEnabled: v })}
            label={isAr ? 'تفعيل صوت الأذان' : 'Enable Adhan Audio'}
          />

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'full', ar: 'أذان كامل', en: 'Full Adhan' },
                { id: 'short', ar: 'تنبيه مختصر', en: 'Short Chime' },
                { id: 'silent', ar: 'صامت', en: 'Silent' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => void updateSettings({ adhanMode: m.id })}
                className={clsx(
                  'py-2 px-3 rounded-xl text-xs font-semibold border transition',
                  settings.adhanMode === m.id
                    ? 'bg-accent text-accent-fg border-accent'
                    : 'bg-elevated text-secondary border-border hover:text-primary'
                )}
              >
                {isAr ? m.ar : m.en}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-secondary">
              <span>{isAr ? 'مستوى صوت الأذان' : 'Adhan Volume'}</span>
              <span className="font-semibold text-primary tabular-nums">{settings.adhanVolume}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={settings.adhanVolume}
              onChange={(e) => void updateSettings({ adhanVolume: Number(e.target.value) })}
              className="w-full accent-[#1A8364]"
            />
          </div>

          <Toggle
            checked={settings.gradualVolumeIncrease}
            onChange={(v) => void updateSettings({ gradualVolumeIncrease: v })}
            label={isAr ? 'رفع الصوت تدريجياً بلطف' : 'Gradual volume fade-in'}
          />

          <Toggle
            checked={settings.silentMode}
            onChange={(v) => void updateSettings({ silentMode: v })}
            label={isAr ? 'وضع الاجتماعات والعروض (صامت)' : 'Meeting / Presentation Silent Mode'}
          />

          {/* Adhan Selector & Live Audio Test */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="text-xs font-medium text-secondary">
              {isAr ? 'اختر صوت الأذان وجرّبه مباشرة:' : 'Select & Test Adhan Reciters:'}
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
              {profiles.map((prof) => {
                const isDefault = settings.defaultAdhanId === prof.id;
                const isFajr = settings.fajrAdhanId === prof.id;
                const playing = playingFile === prof.file;
                return (
                  <div
                    key={prof.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-elevated border border-border"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-primary truncate">
                        {isAr ? prof.nameAr : prof.nameEn}
                      </div>
                      <div className="text-[10px] text-muted truncate">{prof.sourceName}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => void playPreview(prof.file)}
                        className="p-1.5 rounded-lg bg-subtle hover:bg-accent-soft text-gold transition"
                        title={isAr ? 'اختبار الصوت' : 'Test Audio'}
                      >
                        {playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => void updateSettings({ defaultAdhanId: prof.id })}
                        className={clsx(
                          'px-2 py-1 rounded-lg text-[11px] font-medium border transition',
                          isDefault
                            ? 'bg-accent text-accent-fg border-accent'
                            : 'bg-surface text-secondary border-border'
                        )}
                      >
                        {isAr ? 'عام' : 'Default'}
                      </button>
                      <button
                        onClick={() => void updateSettings({ fajrAdhanId: prof.id })}
                        className={clsx(
                          'px-2 py-1 rounded-lg text-[11px] font-medium border transition',
                          isFajr
                            ? 'bg-gold text-[#111] border-gold'
                            : 'bg-surface text-secondary border-border'
                        )}
                      >
                        {isAr ? 'الفجر' : 'Fajr'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mute Schedule */}
          <div className="pt-2 border-t border-border space-y-2">
            <Toggle
              checked={settings.muteSchedule.enabled}
              onChange={(v) =>
                void updateSettings({ muteSchedule: { ...settings.muteSchedule, enabled: v } })
              }
              label={isAr ? 'جدول كتم الصوت التلقائي' : 'Scheduled Quiet Hours'}
            />
            {settings.muteSchedule.enabled && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-muted">{isAr ? 'من' : 'From'}</label>
                  <input
                    type="time"
                    value={settings.muteSchedule.startTime}
                    onChange={(e) =>
                      void updateSettings({
                        muteSchedule: { ...settings.muteSchedule, startTime: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-elevated border border-border text-sm text-primary"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted">{isAr ? 'إلى' : 'To'}</label>
                  <input
                    type="time"
                    value={settings.muteSchedule.endTime}
                    onChange={(e) =>
                      void updateSettings({
                        muteSchedule: { ...settings.muteSchedule, endTime: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-elevated border border-border text-sm text-primary"
                  />
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Private Qada Tracker */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-semibold text-primary">
              {isAr ? 'متابع القضاء الخاص (اختياري)' : 'Private Qada Prayer Tracker (Optional)'}
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              {isAr
                ? 'سجل الصلوات الفائتة يدوياً لتقضيها تدريجياً بكل هدوء وسرية تامة على جهازك.'
                : 'Manually track missed prayers privately on your device to make them up calmly.'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {qada.map((item) => (
            <div
              key={item.prayerName}
              className="p-3.5 rounded-xl bg-elevated border border-border text-center space-y-2"
            >
              <div className="text-sm font-semibold text-primary">
                {PRAYER_LABELS[item.prayerName][settings.language]}
              </div>
              <div className="text-2xl font-bold text-gold tabular-nums">
                {toArabicDigits(item.remainingCount, settings.language)}
              </div>
              <div className="text-[11px] text-muted">
                {isAr
                  ? `قُضيت: ${toArabicDigits(item.completedCount, 'ar')}`
                  : `Done: ${item.completedCount}`}
              </div>
              <div className="flex items-center justify-center gap-1.5 pt-1">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void handleQadaDelta(item.prayerName, 1, 0)}
                >
                  +1
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={item.remainingCount <= 0}
                  onClick={() => void handleQadaDelta(item.prayerName, -1, 1)}
                >
                  {isAr ? 'قضيتها' : 'Done'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

