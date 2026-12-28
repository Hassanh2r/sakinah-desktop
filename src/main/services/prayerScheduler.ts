import type { SakinahRepository } from '../db/repository';
import { calculateDailyPrayers } from './prayerCalculator';
import { OBLIGATORY_PRAYERS } from '@shared/defaults';
import { getLocalDateStr } from '@shared/i18n';
import type { AppSettings, DailyPrayerTimes, ObligatoryPrayer } from '@shared/types';

export interface SchedulerCallbacks {
  onPrepReminder: (evt: {
    dateStr: string;
    prayerName: ObligatoryPrayer;
    prayerTimeIso: string;
    minutesBefore: number;
  }) => void;
  onAdhanArrive: (evt: {
    dateStr: string;
    prayerName: ObligatoryPrayer;
    prayerTimeIso: string;
    daily: DailyPrayerTimes;
    isMuted: boolean;
  }) => void;
  onMissedDuringSleep: (evt: {
    dateStr: string;
    prayerName: ObligatoryPrayer;
    prayerTimeIso: string;
    policy: AppSettings['missedEventPolicy'];
    daily: DailyPrayerTimes;
  }) => void;
  onScheduleUpdated?: (daily: DailyPrayerTimes) => void;
}

export interface SchedulerOptions {
  tickIntervalMs?: number;
  nowProvider?: () => Date;
  timezoneProvider?: () => string;
  activeWindowMs?: number; // Default 90_000 ms (90 seconds grace for firing)
}

export function isWithinMuteWindow(settings: AppSettings, now: Date): boolean {
  if (settings.silentMode) return true;
  if (settings.notificationsPausedUntil) {
    if (now.getTime() < new Date(settings.notificationsPausedUntil).getTime()) {
      return true;
    }
  }
  if (!settings.muteSchedule.enabled) return false;
  const [sh, sm] = settings.muteSchedule.startTime.split(':').map(Number);
  const [eh, em] = settings.muteSchedule.endTime.split(':').map(Number);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  if (startMin <= endMin) {
    return nowMin >= startMin && nowMin <= endMin;
  }
  return nowMin >= startMin || nowMin <= endMin;
}

/**
 * Independent, persistent Prayer Scheduling Engine.
 * Runs inside the Electron Main Process independently of any renderer window.
 * Supports multi-day persistence, duplicate prevention, timezone/clock-jump detection,
 * and Windows Sleep / Hibernate recovery.
 */
export class PrayerScheduler {
  private timer: ReturnType<typeof setInterval> | null = null;
  private isRunning = false;
  private lastTickWallMs: number | null = null;
  private lastTickMonoNs: bigint | null = null;
  private lastTimezone: string;
  private lastScheduledDateStr: string | null = null;
  private lastTickAtIso: string | null = null;
  private lastWakeReconcileAtIso: string | null = null;

  private readonly tickIntervalMs: number;
  private readonly nowProvider: () => Date;
  private readonly timezoneProvider: () => string;
  private readonly activeWindowMs: number;

  constructor(
    private readonly repo: SakinahRepository,
    private readonly callbacks: SchedulerCallbacks,
    options: SchedulerOptions = {}
  ) {
    this.tickIntervalMs = options.tickIntervalMs ?? 15_000;
    this.nowProvider = options.nowProvider ?? (() => new Date());
    this.timezoneProvider =
      options.timezoneProvider ?? (() => Intl.DateTimeFormat().resolvedOptions().timeZone);
    this.activeWindowMs = options.activeWindowMs ?? 90_000;
    this.lastTimezone = this.timezoneProvider();
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    const now = this.nowProvider();
    this.lastTickWallMs = now.getTime();
    this.lastTickMonoNs = process.hrtime.bigint();
    this.lastTimezone = this.timezoneProvider();

    // Check whether app was closed or asleep before startup
    const savedLastActive = this.repo.getMetaValue('scheduler_last_active');
    const wasOfflineLong =
      savedLastActive && now.getTime() - new Date(savedLastActive).getTime() > this.activeWindowMs;

    this.rebuildSchedule(now, false);
    this.reconcile(now, Boolean(wasOfflineLong));

    this.timer = setInterval(() => {
      this.tick();
    }, this.tickIntervalMs);
  }

  stop(): void {
    const wasRunning = this.isRunning;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    if (wasRunning) {
      try {
        this.repo.setMetaValue('scheduler_last_active', this.nowProvider().toISOString());
      } catch {
        // Ignore if database is already shutting down
      }
    }
  }

  /**
   * Call whenever location, calculation method, adjustments, or timezone changes.
   * Clears pending future events and regenerates today + next 7 days cleanly.
   */
  rebuildSchedule(now = this.nowProvider(), clearPending = true): DailyPrayerTimes {
    const location = this.repo.getActiveLocation();
    const settings = this.repo.getSettings();
    const todayStr = getLocalDateStr(now, location.timezone);

    if (clearPending) {
      this.repo.clearPendingScheduledEvents(todayStr);
    }

    let todayDaily: DailyPrayerTimes | null = null;

    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const targetDate = new Date(now.getTime() + dayOffset * 86400000);
      const dateStr = getLocalDateStr(targetDate, location.timezone);
      const daily = calculateDailyPrayers(location, settings, dateStr, now);
      if (dayOffset === 0) todayDaily = daily;

      for (const prayer of OBLIGATORY_PRAYERS) {
        const prayerTime = new Date(daily.prayers[prayer]);
        const adhanKey = `${dateStr}:${prayer}:adhan`;

        // Only schedule future or currently active events if not already recorded
        if (prayerTime.getTime() >= now.getTime() - this.activeWindowMs || dayOffset === 0) {
          this.repo.upsertScheduledEvent({
            eventKey: adhanKey,
            dateStr,
            prayerName: prayer,
            eventType: 'adhan',
            scheduledAt: prayerTime.toISOString(),
          });
        }

        if (settings.prepReminderEnabled && settings.prepReminderMinutes > 0) {
          const prepTime = new Date(
            prayerTime.getTime() - settings.prepReminderMinutes * 60_000
          );
          const prepKey = `${dateStr}:${prayer}:prep`;
          if (prepTime.getTime() >= now.getTime() - this.activeWindowMs) {
            this.repo.upsertScheduledEvent({
              eventKey: prepKey,
              dateStr,
              prayerName: prayer,
              eventType: 'prep',
              scheduledAt: prepTime.toISOString(),
            });
          }
        }
      }
    }

    this.lastScheduledDateStr = todayStr;
    const finalDaily = todayDaily ?? calculateDailyPrayers(location, settings, todayStr, now);
    this.callbacks.onScheduleUpdated?.(finalDaily);
    return finalDaily;
  }

  scheduleSnooze(dateStr: string, prayerName: ObligatoryPrayer, minutes: number): void {
    const now = this.nowProvider();
    const fireAt = new Date(now.getTime() + Math.max(1, minutes) * 60_000);
    const eventKey = `${dateStr}:${prayerName}:snooze:${fireAt.getTime()}`;
    this.repo.upsertScheduledEvent({
      eventKey,
      dateStr,
      prayerName,
      eventType: 'snooze',
      scheduledAt: fireAt.toISOString(),
    });
  }

  /**
   * Explicitly invoked on Electron powerMonitor 'suspend' / 'lock-screen'.
   */
  handleSystemSuspend(): void {
    this.repo.setMetaValue('scheduler_last_active', this.nowProvider().toISOString());
  }

  /**
   * Explicitly invoked on Electron powerMonitor 'resume' / 'unlock-screen'.
   */
  handleSystemResume(now = this.nowProvider()): void {
    this.lastWakeReconcileAtIso = now.toISOString();
    this.lastTickWallMs = now.getTime();
    this.lastTickMonoNs = process.hrtime.bigint();

    const currentTz = this.timezoneProvider();
    if (currentTz !== this.lastTimezone) {
      this.lastTimezone = currentTz;
      this.rebuildSchedule(now, true);
    } else {
      const location = this.repo.getActiveLocation();
      const todayStr = getLocalDateStr(now, location.timezone);
      if (todayStr !== this.lastScheduledDateStr) {
        this.rebuildSchedule(now, false);
      }
    }

    this.reconcile(now, true);
  }

  /**
   * Periodic heartbeat tick. Also detects timezone shifts, day rollover, and clock jumps.
   */
  tick(overrideNow?: Date): void {
    const now = overrideNow ?? this.nowProvider();
    this.lastTickAtIso = now.toISOString();

    const currentTz = this.timezoneProvider();
    let clockOrWakeAnomaly = false;

    if (currentTz !== this.lastTimezone) {
      this.lastTimezone = currentTz;
      this.rebuildSchedule(now, true);
      clockOrWakeAnomaly = true;
    }

    if (this.lastTickWallMs !== null && this.lastTickMonoNs !== null) {
      const wallDeltaMs = now.getTime() - this.lastTickWallMs;
      const monoDeltaMs = Number(process.hrtime.bigint() - this.lastTickMonoNs) / 1_000_000;
      if (Math.abs(wallDeltaMs - monoDeltaMs) > 90_000 || wallDeltaMs > this.activeWindowMs) {
        clockOrWakeAnomaly = true;
      }
    }

    const location = this.repo.getActiveLocation();
    const todayStr = getLocalDateStr(now, location.timezone);
    if (todayStr !== this.lastScheduledDateStr) {
      this.rebuildSchedule(now, false);
    }

    this.lastTickWallMs = now.getTime();
    this.lastTickMonoNs = process.hrtime.bigint();
    this.repo.setMetaValue('scheduler_last_active', now.toISOString());

    this.reconcile(now, clockOrWakeAnomaly);
  }

  /**
   * Core reconciliation logic:
   * - Fires due events within the active grace window (idempotent via SQLite status transition).
   * - Safely handles past events missed during sleep/hibernate without playing multiple Adhans.
   */
  reconcile(now = this.nowProvider(), isWakeEvent = false): void {
    const settings = this.repo.getSettings();
    const location = this.repo.getActiveLocation();
    const todayStr = getLocalDateStr(now, location.timezone);
    const nowMs = now.getTime();
    const pending = this.repo.getPendingScheduledEvents();
    const isMuted = isWithinMuteWindow(settings, now);

    const missedTodayAdhans: Array<{
      eventKey: string;
      dateStr: string;
      prayerName: ObligatoryPrayer;
      scheduledAt: string;
      scheduledMs: number;
    }> = [];

    for (const evt of pending) {
      const schedMs = new Date(evt.scheduledAt).getTime();

      // Still in the future
      if (schedMs > nowMs + 5_000) {
        continue;
      }

      // Within active firing window
      if (nowMs - schedMs <= this.activeWindowMs) {
        const transitioned = this.repo.markScheduledEventStatus(
          evt.eventKey,
          'fired',
          now.toISOString()
        );
        if (!transitioned) continue;

        const prayerName = evt.prayerName as ObligatoryPrayer;
        if (evt.eventType === 'prep') {
          if (!isMuted && settings.prepReminderEnabled) {
            const daily = calculateDailyPrayers(location, settings, evt.dateStr, now);
            this.callbacks.onPrepReminder({
              dateStr: evt.dateStr,
              prayerName,
              prayerTimeIso: daily.prayers[prayerName],
              minutesBefore: settings.prepReminderMinutes,
            });
          }
        } else if (evt.eventType === 'adhan' || evt.eventType === 'snooze') {
          const daily = calculateDailyPrayers(location, settings, evt.dateStr, now);
          this.callbacks.onAdhanArrive({
            dateStr: evt.dateStr,
            prayerName,
            prayerTimeIso: daily.prayers[prayerName],
            daily,
            isMuted,
          });
        }
        continue;
      }

      // Past event beyond grace window -> missed during sleep/shutdown/hibernate
      const transitioned = this.repo.markScheduledEventStatus(
        evt.eventKey,
        'missed_during_sleep',
        now.toISOString()
      );
      if (!transitioned) continue;

      if (evt.eventType === 'adhan' && evt.dateStr === todayStr) {
        missedTodayAdhans.push({
          eventKey: evt.eventKey,
          dateStr: evt.dateStr,
          prayerName: evt.prayerName as ObligatoryPrayer,
          scheduledAt: evt.scheduledAt,
          scheduledMs: schedMs,
        });
      }
    }

    // Never fire multiple missed Adhans simultaneously!
    // Only notify about the SINGLE most recent missed prayer of today (if policy permits).
    if (missedTodayAdhans.length > 0 && isWakeEvent && settings.missedEventPolicy !== 'silent') {
      missedTodayAdhans.sort((a, b) => b.scheduledMs - a.scheduledMs);
      const latest = missedTodayAdhans[0];
      const daily = calculateDailyPrayers(location, settings, latest.dateStr, now);
      this.callbacks.onMissedDuringSleep({
        dateStr: latest.dateStr,
        prayerName: latest.prayerName,
        prayerTimeIso: latest.scheduledAt,
        policy: settings.missedEventPolicy,
        daily,
      });
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      lastTickAt: this.lastTickAtIso,
      lastWakeReconcileAt: this.lastWakeReconcileAtIso,
      pendingEventsCount: this.repo.getPendingScheduledEvents().length,
      timezone: this.lastTimezone,
    };
  }
}

