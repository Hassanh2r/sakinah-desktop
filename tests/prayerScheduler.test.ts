import { describe, expect, it, vi } from 'vitest';
import { createSakinahDatabase } from '../src/main/db/database';
import { SakinahRepository } from '../src/main/db/repository';
import { PrayerScheduler } from '../src/main/services/prayerScheduler';
import { calculateDailyPrayers } from '../src/main/services/prayerCalculator';
import { DEFAULT_EGYPT_LOCATION } from '../src/shared/data/egyptLocations';

describe('Independent Prayer Scheduling Engine & Sleep/Hibernate Recovery', () => {
  it('fires Adhan exactly once at prayer time and prevents duplicates across repeated ticks', async () => {
    const db = await createSakinahDatabase(null);
    const repo = new SakinahRepository(db);

    const daily = calculateDailyPrayers(DEFAULT_EGYPT_LOCATION, repo.getSettings(), '2026-06-15');
    const asrTime = new Date(daily.prayers.asr);
    let virtualNow = new Date(asrTime.getTime() - 2 * 60_000);

    const onAdhan = vi.fn();
    const onPrep = vi.fn();
    const onMissed = vi.fn();

    const scheduler = new PrayerScheduler(
      repo,
      {
        onAdhanArrive: onAdhan,
        onPrepReminder: onPrep,
        onMissedDuringSleep: onMissed,
      },
      { nowProvider: () => virtualNow, tickIntervalMs: 60_000 }
    );

    scheduler.rebuildSchedule(virtualNow, true);

    // Advance to exact Asr time and tick multiple times inside grace window
    virtualNow = new Date(asrTime.getTime() + 1_000);
    scheduler.tick(virtualNow);
    virtualNow = new Date(asrTime.getTime() + 15_000);
    scheduler.tick(virtualNow);
    virtualNow = new Date(asrTime.getTime() + 30_000);
    scheduler.tick(virtualNow);

    expect(onAdhan).toHaveBeenCalledTimes(1);
    expect(onAdhan.mock.calls[0][0].prayerName).toBe('asr');
    scheduler.stop();
    db.close();
  });

  it('recovers gracefully from Windows Sleep/Hibernate without stacking multiple Adhans or falsely logging missed prayer', async () => {
    const db = await createSakinahDatabase(null);
    const repo = new SakinahRepository(db);

    const daily = calculateDailyPrayers(DEFAULT_EGYPT_LOCATION, repo.getSettings(), '2026-06-15');
    const dhuhrTime = new Date(daily.prayers.dhuhr);
    const asrTime = new Date(daily.prayers.asr);

    // PC goes to sleep 20 min before Dhuhr
    let virtualNow = new Date(dhuhrTime.getTime() - 20 * 60_000);

    const onAdhan = vi.fn();
    const onPrep = vi.fn();
    const onMissed = vi.fn();

    const scheduler = new PrayerScheduler(
      repo,
      {
        onAdhanArrive: onAdhan,
        onPrepReminder: onPrep,
        onMissedDuringSleep: onMissed,
      },
      { nowProvider: () => virtualNow }
    );

    scheduler.rebuildSchedule(virtualNow, true);
    scheduler.handleSystemSuspend();

    // PC wakes up 30 minutes AFTER Asr (both Dhuhr and Asr passed while asleep)
    virtualNow = new Date(asrTime.getTime() + 30 * 60_000);
    scheduler.handleSystemResume(virtualNow);

    // Must NEVER play live Adhan audio for outdated events
    expect(onAdhan).toHaveBeenCalledTimes(0);
    // Must notify ONLY ONCE for the single most recent passed prayer (Asr), never stacked!
    expect(onMissed).toHaveBeenCalledTimes(1);
    expect(onMissed.mock.calls[0][0].prayerName).toBe('asr');

    // Must NEVER automatically record the user as having missed or completed the prayer
    const logs = repo.getPrayerLogs('2026-06-15', '2026-06-15');
    expect(logs.length).toBe(0);

    scheduler.stop();
    db.close();
  });

  it('recalculates all pending events when city, calculation method, or timezone changes', async () => {
    const db = await createSakinahDatabase(null);
    const repo = new SakinahRepository(db);

    let tz = 'Africa/Cairo';
    const fixedNow = new Date('2026-06-15T06:00:00.000Z');

    const scheduler = new PrayerScheduler(
      repo,
      {
        onAdhanArrive: vi.fn(),
        onPrepReminder: vi.fn(),
        onMissedDuringSleep: vi.fn(),
      },
      { nowProvider: () => fixedNow, timezoneProvider: () => tz }
    );

    scheduler.rebuildSchedule(fixedNow, true);
    const cairoDhuhr = repo.getScheduledEvent('2026-06-15:dhuhr:adhan')?.scheduledAt;
    expect(cairoDhuhr).toBeTruthy();

    // Change city to London
    repo.setActiveLocation({
      id: 'world-gb-london',
      nameAr: 'لندن',
      nameEn: 'London, UK',
      countryCode: 'GB',
      countryNameAr: 'المملكة المتحدة',
      countryNameEn: 'United Kingdom',
      cityAr: 'لندن',
      cityEn: 'London',
      latitude: 51.5072,
      longitude: -0.1276,
      timezone: 'Europe/London',
      source: 'world_db',
    });

    // Simulate OS timezone change during tick
    tz = 'Europe/London';
    scheduler.tick(fixedNow);

    const londonDhuhr = repo.getScheduledEvent('2026-06-15:dhuhr:adhan')?.scheduledAt;
    expect(londonDhuhr).toBeTruthy();
    expect(londonDhuhr).not.toBe(cairoDhuhr);

    scheduler.stop();
    db.close();
  });

  it('respects silent mode and schedules persistent snooze events', async () => {
    const db = await createSakinahDatabase(null);
    const repo = new SakinahRepository(db);
    repo.updateSettings({ silentMode: true });

    const daily = calculateDailyPrayers(DEFAULT_EGYPT_LOCATION, repo.getSettings(), '2026-06-15');
    const maghribTime = new Date(daily.prayers.maghrib);
    let virtualNow = new Date(maghribTime.getTime());

    const onAdhan = vi.fn();
    const scheduler = new PrayerScheduler(
      repo,
      {
        onAdhanArrive: onAdhan,
        onPrepReminder: vi.fn(),
        onMissedDuringSleep: vi.fn(),
      },
      { nowProvider: () => virtualNow }
    );

    scheduler.rebuildSchedule(virtualNow, true);
    scheduler.tick(virtualNow);

    expect(onAdhan).toHaveBeenCalledTimes(1);
    expect(onAdhan.mock.calls[0][0].isMuted).toBe(true);

    // Schedule a 5-minute snooze and verify it fires 5 minutes later
    scheduler.scheduleSnooze('2026-06-15', 'maghrib', 5);
    virtualNow = new Date(maghribTime.getTime() + 5 * 60_000 + 1_000);
    scheduler.tick(virtualNow);
    expect(onAdhan).toHaveBeenCalledTimes(2);

    scheduler.stop();
    db.close();
  });
});

