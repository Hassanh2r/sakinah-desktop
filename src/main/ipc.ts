import { app, ipcMain, nativeTheme } from 'electron';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import type { SakinahRepository } from './db/repository';
import type { PrayerScheduler } from './services/prayerScheduler';
import type { QuranDataService } from './services/quranService';
import type { TakeoverWindowManager } from './windows/takeoverWindow';
import type { SakinahTrayManager } from './tray';
import { calculateDailyPrayers, calculateMonthPrayers } from './services/prayerCalculator';
import { detectLocationOnline, searchWorldwideCities } from './services/locationService';
import type { AdhanProfile, ObligatoryPrayer } from '@shared/types';

export interface IpcDependencies {
  repo: SakinahRepository;
  scheduler: PrayerScheduler;
  quran: QuranDataService;
  takeover: TakeoverWindowManager;
  tray: SakinahTrayManager;
  resourcesRoot: string;
  openMainWindow: (section?: string) => void;
  notifyPrayerUpdated: () => void;
  buildTakeoverPayload: (prayerName: ObligatoryPrayer, isTest?: boolean) => Promise<void>;
  applyAutoStart: (enabled: boolean) => void;
}

const obligatoryPrayerSchema = z.enum(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);

const locationSchema = z.object({
  id: z.string().min(1),
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  countryCode: z.string().min(1),
  countryNameAr: z.string(),
  countryNameEn: z.string(),
  governorateAr: z.string().optional(),
  governorateEn: z.string().optional(),
  cityAr: z.string().min(1),
  cityEn: z.string().min(1),
  districtAr: z.string().optional(),
  districtEn: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().min(1),
  source: z.enum(['egypt_db', 'world_db', 'gps_ip', 'manual_coords']),
});

export function loadAdhanManifest(resourcesRoot: string): AdhanProfile[] {
  const manifestPath = path.join(resourcesRoot, 'audio', 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      return JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AdhanProfile[];
    } catch {
      // Fallback below
    }
  }
  return [
    {
      id: 'short_chime',
      file: 'adhan-short.wav',
      nameAr: 'تنبيه هادئ مختصر',
      nameEn: 'Gentle Short Notification',
      isFajr: false,
      sourceName: 'Built-in Sakinah Chime',
    },
  ];
}

export function readAudioAsDataUrl(resourcesRoot: string, fileName: string): string | null {
  // Sanitize strictly to prevent path traversal
  const safeName = path.basename(fileName);
  const fullPath = path.join(resourcesRoot, 'audio', safeName);
  if (!fs.existsSync(fullPath)) return null;
  const buf = fs.readFileSync(fullPath);
  const ext = path.extname(safeName).toLowerCase();
  const mime = ext === '.wav' ? 'audio/wav' : 'audio/mpeg';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

export function registerIpcHandlers(deps: IpcDependencies): void {
  const { repo, scheduler, quran, takeover, tray, resourcesRoot } = deps;

  ipcMain.handle('settings:get', () => repo.getSettings());

  ipcMain.handle('settings:update', (_e, partial: unknown) => {
    if (!partial || typeof partial !== 'object') {
      throw new Error('Invalid settings payload');
    }
    const prev = repo.getSettings();
    const next = repo.updateSettings(partial as Record<string, unknown>);

    if (prev.launchAtStartup !== next.launchAtStartup) {
      deps.applyAutoStart(next.launchAtStartup);
    }

    // Recalculate schedule if any prayer-timing or notification setting changed
    scheduler.rebuildSchedule(new Date(), true);
    tray.updateMenu();
    deps.notifyPrayerUpdated();
    return next;
  });

  ipcMain.handle('system:theme', () => (nativeTheme.shouldUseDarkColors ? 'dark' : 'light'));
  ipcMain.handle('system:version', () => app.getVersion());

  // ==================== LOCATIONS ====================
  ipcMain.handle('location:get-active', () => repo.getActiveLocation());
  ipcMain.handle('location:get-saved', () => repo.getSavedLocations());

  ipcMain.handle('location:set-active', (_e, rawLoc: unknown) => {
    const parsed = locationSchema.parse(rawLoc);
    const saved = repo.setActiveLocation(parsed);
    scheduler.rebuildSchedule(new Date(), true);
    tray.updateMenu();
    deps.notifyPrayerUpdated();
    return saved;
  });

  ipcMain.handle('location:delete', (_e, id: unknown) => {
    const safeId = z.string().min(1).parse(id);
    repo.deleteSavedLocation(safeId);
    scheduler.rebuildSchedule(new Date(), true);
    tray.updateMenu();
    deps.notifyPrayerUpdated();
  });

  ipcMain.handle('location:detect', () => detectLocationOnline());

  ipcMain.handle('location:search', (_e, query: unknown) => {
    const q = z.string().parse(query);
    return searchWorldwideCities(q);
  });

  // ==================== PRAYER TIMES & AUDIO ====================
  ipcMain.handle('prayer:get-daily', (_e, dateStr?: unknown) => {
    const loc = repo.getActiveLocation();
    const settings = repo.getSettings();
    const safeDate = dateStr ? z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(dateStr) : new Date();
    return calculateDailyPrayers(loc, settings, safeDate, new Date());
  });

  ipcMain.handle('prayer:get-month', (_e, year: unknown, month: unknown) => {
    const y = z.number().int().min(1970).max(2100).parse(year);
    const m = z.number().int().min(1).max(12).parse(month);
    const loc = repo.getActiveLocation();
    const settings = repo.getSettings();
    return calculateMonthPrayers(loc, settings, y, m);
  });

  ipcMain.handle('audio:get-profiles', () => loadAdhanManifest(resourcesRoot));

  ipcMain.handle('audio:get-data-url', (_e, fileName: unknown) => {
    const name = z.string().min(1).parse(fileName);
    return readAudioAsDataUrl(resourcesRoot, name);
  });

  // ==================== TAKEOVER ====================
  ipcMain.handle('takeover:trigger-test', async (_e, prayerName: unknown) => {
    const p = obligatoryPrayerSchema.parse(prayerName);
    await deps.buildTakeoverPayload(p, true);
  });

  ipcMain.handle('takeover:get-payload', () => takeover.getPayload());

  ipcMain.handle('takeover:respond', (_e, raw: unknown) => {
    const schema = z.object({
      dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      prayerName: obligatoryPrayerSchema,
      action: z.enum(['prayed', 'praying_now', 'snooze', 'emergency_exit']),
      openAfterPrayerAzkar: z.boolean().optional(),
    });
    const data = schema.parse(raw);
    const settings = repo.getSettings();
    const activePayload = takeover.getPayload();

    // Enforce Strict Mode server-side as well: disallow emergency exit or snooze while strict mode is active
    if (
      activePayload?.strictMode &&
      (data.action === 'emergency_exit' || data.action === 'snooze' || data.action === 'praying_now')
    ) {
      return;
    }

    if (data.action === 'prayed') {
      repo.logPrayer({
        dateStr: data.dateStr,
        prayerName: data.prayerName,
        status: 'prayed',
        onTime: true,
        prayedAt: new Date().toISOString(),
      });
    } else if (data.action === 'praying_now') {
      repo.logPrayer({
        dateStr: data.dateStr,
        prayerName: data.prayerName,
        status: 'praying_now',
        onTime: true,
        prayedAt: new Date().toISOString(),
      });
    } else if (data.action === 'snooze') {
      repo.logPrayer({
        dateStr: data.dateStr,
        prayerName: data.prayerName,
        status: 'delayed',
        onTime: false,
        prayedAt: null,
      });
      scheduler.scheduleSnooze(data.dateStr, data.prayerName, settings.snoozeMinutes);
    }

    takeover.close();
    deps.notifyPrayerUpdated();

    if (data.openAfterPrayerAzkar) {
      deps.openMainWindow('azkar:after_prayer');
    }
  });

  // ==================== TRACKER & QADA ====================
  ipcMain.handle('tracker:get-logs', (_e, start: unknown, end: unknown) => {
    const s = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(start);
    const en = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(end);
    return repo.getPrayerLogs(s, en);
  });

  ipcMain.handle('tracker:log-prayer', (_e, raw: unknown) => {
    const schema = z.object({
      dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      prayerName: obligatoryPrayerSchema,
      status: z.enum(['prayed', 'praying_now', 'delayed', 'missed', 'qada_done']),
      onTime: z.boolean(),
      prayedAt: z.string().nullable(),
      notes: z.string().nullable().optional(),
    });
    repo.logPrayer(schema.parse(raw));
    deps.notifyPrayerUpdated();
  });

  ipcMain.handle('qada:get', () => repo.getQadaRecords());
  ipcMain.handle('qada:update', (_e, p: unknown, dr: unknown, dc: unknown) => {
    return repo.updateQada(
      obligatoryPrayerSchema.parse(p),
      z.number().int().parse(dr),
      z.number().int().parse(dc)
    );
  });

  // ==================== AZKAR ====================
  ipcMain.handle('azkar:get-progress', (_e, dateStr: unknown) =>
    repo.getAzkarProgress(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(dateStr))
  );

  ipcMain.handle('azkar:update-progress', (_e, raw: unknown) => {
    const schema = z.object({
      dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      category: z.enum(['morning', 'evening', 'after_prayer', 'sleep', 'wakeup', 'general']),
      dhikrId: z.string().min(1),
      currentCount: z.number().int().min(0),
      targetCount: z.number().int().min(1),
      completed: z.boolean(),
    });
    repo.updateAzkarProgress(schema.parse(raw));
  });

  ipcMain.handle('azkar:reset-category', (_e, dateStr: unknown, category: unknown) => {
    repo.resetAzkarCategory(
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(dateStr),
      z.enum(['morning', 'evening', 'after_prayer', 'sleep', 'wakeup', 'general']).parse(category)
    );
  });

  // ==================== TASBEEH ====================
  ipcMain.handle('tasbeeh:get-items', () => repo.getTasbeehItems());
  ipcMain.handle('tasbeeh:increment', (_e, id: unknown, delta: unknown) =>
    repo.incrementTasbeeh(z.string().min(1).parse(id), z.number().int().parse(delta))
  );
  ipcMain.handle('tasbeeh:reset-today', (_e, id: unknown) =>
    repo.resetTasbeehToday(z.string().min(1).parse(id))
  );
  ipcMain.handle('tasbeeh:add-custom', (_e, raw: unknown) => {
    const data = z
      .object({
        textAr: z.string().min(1).max(200),
        textEn: z.string().max(200),
        targetCount: z.number().int().min(1).max(100000),
      })
      .parse(raw);
    return repo.addCustomTasbeeh(data);
  });
  ipcMain.handle('tasbeeh:delete-custom', (_e, id: unknown) =>
    repo.deleteCustomTasbeeh(z.string().min(1).parse(id))
  );

  // ==================== QURAN ====================
  ipcMain.handle('quran:get-meta', () => quran.getMeta());
  ipcMain.handle('quran:get-surah', (_e, num: unknown) =>
    quran.getSurah(z.number().int().min(1).max(114).parse(num))
  );
  ipcMain.handle('quran:search', (_e, q: unknown) => quran.search(z.string().parse(q)));
  ipcMain.handle('quran:get-progress', () => repo.getQuranProgress());
  ipcMain.handle('quran:save-progress', (_e, raw: unknown) => {
    const data = z
      .object({
        surahNumber: z.number().int().min(1).max(114),
        ayahNumber: z.number().int().min(1),
        pageNumber: z.number().int().min(1).max(604),
        pagesDelta: z.number().int().min(0).max(604).optional(),
        completedSurah: z.number().int().min(1).max(114).optional(),
      })
      .parse(raw);
    return repo.saveQuranProgress(data);
  });
  ipcMain.handle('quran:get-bookmarks', () => repo.getQuranBookmarks());
  ipcMain.handle('quran:add-bookmark', (_e, raw: unknown) => {
    const data = z
      .object({
        surahNumber: z.number().int().min(1).max(114),
        ayahNumber: z.number().int().min(1),
        pageNumber: z.number().int().min(1).max(604),
        note: z.string().max(500),
      })
      .parse(raw);
    return repo.addQuranBookmark(data);
  });
  ipcMain.handle('quran:delete-bookmark', (_e, id: unknown) =>
    repo.deleteQuranBookmark(z.number().int().parse(id))
  );

  // ==================== GOALS, RAMADAN, CALENDAR, STATS ====================
  ipcMain.handle('goals:get', () => repo.getPersonalGoals());
  ipcMain.handle('goals:upsert', (_e, raw: unknown) => {
    const data = z
      .object({
        id: z.string().optional(),
        titleAr: z.string().min(1),
        titleEn: z.string().min(1),
        goalType: z
          .enum(['prayers', 'quran', 'morning_azkar', 'evening_azkar', 'istighfar', 'salawat', 'custom'])
          .optional(),
        targetValue: z.number().int().min(1),
        unitAr: z.string().optional(),
        unitEn: z.string().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(raw);
    return repo.upsertPersonalGoal(data);
  });
  ipcMain.handle('goals:update-progress', (_e, id: unknown, val: unknown) =>
    repo.updateGoalProgress(z.string().min(1).parse(id), z.number().int().min(0).parse(val))
  );
  ipcMain.handle('goals:delete', (_e, id: unknown) =>
    repo.deletePersonalGoal(z.string().min(1).parse(id))
  );

  ipcMain.handle('ramadan:get-logs', () => repo.getRamadanLogs());
  ipcMain.handle('ramadan:save-log', (_e, raw: unknown) => {
    const data = z
      .object({
        dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        fasted: z.boolean(),
        taraweehRakahs: z.number().int().min(0).max(40),
        quranPages: z.number().int().min(0).max(604),
        suhoorDone: z.boolean(),
        notes: z.string().max(500),
      })
      .parse(raw);
    return repo.saveRamadanLog(data);
  });

  ipcMain.handle('stats:weekly-report', () => repo.getWeeklyReport());
  ipcMain.handle('inspirations:get-favorites', () => repo.getFavoriteInspirations());
  ipcMain.handle('inspirations:toggle-favorite', (_e, id: unknown) =>
    repo.toggleFavoriteInspiration(z.string().min(1).parse(id))
  );

  ipcMain.handle('calendar:get-reminders', () => repo.getCalendarReminders());
  ipcMain.handle('calendar:add-reminder', (_e, raw: unknown) => {
    const data = z
      .object({
        title: z.string().min(1).max(200),
        gregorianDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        notes: z.string().max(500),
      })
      .parse(raw);
    return repo.addCalendarReminder(data);
  });
  ipcMain.handle('calendar:delete-reminder', (_e, id: unknown) =>
    repo.deleteCalendarReminder(z.number().int().parse(id))
  );

  ipcMain.handle('focus:log-session', (_e, raw: unknown) => {
    const data = z
      .object({
        modeType: z.string().min(1),
        durationMinutes: z.number().int().min(1).max(600),
        completed: z.boolean(),
      })
      .parse(raw);
    repo.logFocusSession(data);
  });

  ipcMain.handle('scheduler:status', () => scheduler.getStatus());
}

