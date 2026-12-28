import { and, desc, eq, gte, lte } from 'drizzle-orm';
import type { SakinahDB } from './database';
import * as s from './schema';
import { DEFAULT_SETTINGS, OBLIGATORY_PRAYERS } from '@shared/defaults';
import { DEFAULT_EGYPT_LOCATION } from '@shared/data/egyptLocations';
import { getLocalDateStr } from '@shared/i18n';
import type {
  AppSettings,
  AzkarCategory,
  AzkarProgressRecord,
  CustomCalendarReminder,
  LocationRecord,
  ObligatoryPrayer,
  PersonalGoal,
  PrayerLogEntry,
  QadaRecord,
  QuranBookmark,
  QuranProgress,
  RamadanDayLog,
  TasbeehItem,
  WeeklyReportSummary,
} from '@shared/types';

export class SakinahRepository {
  constructor(private readonly db: SakinahDB) {}

  // ==================== SETTINGS ====================
  getSettings(): AppSettings {
    if (this.db.isClosed()) return { ...DEFAULT_SETTINGS };
    const row = this.db.orm
      .select()
      .from(s.settingsTable)
      .where(eq(s.settingsTable.key, 'app_settings'))
      .get();

    if (!row) return { ...DEFAULT_SETTINGS };
    try {
      const parsed = JSON.parse(row.value) as Partial<AppSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        adjustments: {
          ...DEFAULT_SETTINGS.adjustments,
          ...(parsed.adjustments ?? {}),
        },
        muteSchedule: {
          ...DEFAULT_SETTINGS.muteSchedule,
          ...(parsed.muteSchedule ?? {}),
        },
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  updateSettings(partial: Partial<AppSettings>): AppSettings {
    const current = this.getSettings();
    const next: AppSettings = {
      ...current,
      ...partial,
      adjustments: {
        ...current.adjustments,
        ...(partial.adjustments ?? {}),
      },
      muteSchedule: {
        ...current.muteSchedule,
        ...(partial.muteSchedule ?? {}),
      },
    };
    const nowIso = new Date().toISOString();
    this.db.orm
      .insert(s.settingsTable)
      .values({ key: 'app_settings', value: JSON.stringify(next), updatedAt: nowIso })
      .onConflictDoUpdate({
        target: s.settingsTable.key,
        set: { value: JSON.stringify(next), updatedAt: nowIso },
      })
      .run();
    this.db.save();
    return next;
  }

  getMetaValue(key: string): string | null {
    const row = this.db.orm
      .select()
      .from(s.settingsTable)
      .where(eq(s.settingsTable.key, key))
      .get();
    return row ? row.value : null;
  }

  setMetaValue(key: string, value: string): void {
    const nowIso = new Date().toISOString();
    this.db.orm
      .insert(s.settingsTable)
      .values({ key, value, updatedAt: nowIso })
      .onConflictDoUpdate({
        target: s.settingsTable.key,
        set: { value, updatedAt: nowIso },
      })
      .run();
    this.db.save();
  }

  // ==================== LOCATIONS ====================
  private mapLocationRow(r: typeof s.savedLocationsTable.$inferSelect): LocationRecord {
    return {
      id: r.id,
      nameAr: r.nameAr,
      nameEn: r.nameEn,
      countryCode: r.countryCode,
      countryNameAr: r.countryNameAr,
      countryNameEn: r.countryNameEn,
      governorateAr: r.governorateAr ?? undefined,
      governorateEn: r.governorateEn ?? undefined,
      cityAr: r.cityAr,
      cityEn: r.cityEn,
      districtAr: r.districtAr ?? undefined,
      districtEn: r.districtEn ?? undefined,
      latitude: r.latitude,
      longitude: r.longitude,
      timezone: r.timezone,
      source: r.source as LocationRecord['source'],
      isActive: r.isActive === 1,
    };
  }

  getActiveLocation(): LocationRecord {
    const active = this.db.orm
      .select()
      .from(s.savedLocationsTable)
      .where(eq(s.savedLocationsTable.isActive, 1))
      .get();
    if (active) return this.mapLocationRow(active);

    const anyLoc = this.db.orm.select().from(s.savedLocationsTable).get();
    if (anyLoc) return this.mapLocationRow(anyLoc);

    return { ...DEFAULT_EGYPT_LOCATION };
  }

  getSavedLocations(): LocationRecord[] {
    return this.db.orm
      .select()
      .from(s.savedLocationsTable)
      .orderBy(desc(s.savedLocationsTable.isActive), desc(s.savedLocationsTable.createdAt))
      .all()
      .map((r) => this.mapLocationRow(r));
  }

  setActiveLocation(loc: Omit<LocationRecord, 'isActive'>): LocationRecord {
    const nowIso = new Date().toISOString();
    this.db.orm.update(s.savedLocationsTable).set({ isActive: 0 }).run();
    this.db.orm
      .insert(s.savedLocationsTable)
      .values({
        id: loc.id,
        nameAr: loc.nameAr,
        nameEn: loc.nameEn,
        countryCode: loc.countryCode,
        countryNameAr: loc.countryNameAr,
        countryNameEn: loc.countryNameEn,
        governorateAr: loc.governorateAr ?? null,
        governorateEn: loc.governorateEn ?? null,
        cityAr: loc.cityAr,
        cityEn: loc.cityEn,
        districtAr: loc.districtAr ?? null,
        districtEn: loc.districtEn ?? null,
        latitude: loc.latitude,
        longitude: loc.longitude,
        timezone: loc.timezone,
        source: loc.source,
        isActive: 1,
        createdAt: nowIso,
      })
      .onConflictDoUpdate({
        target: s.savedLocationsTable.id,
        set: {
          nameAr: loc.nameAr,
          nameEn: loc.nameEn,
          latitude: loc.latitude,
          longitude: loc.longitude,
          timezone: loc.timezone,
          isActive: 1,
        },
      })
      .run();
    this.db.save();
    return { ...loc, isActive: true };
  }

  deleteSavedLocation(id: string): void {
    const all = this.getSavedLocations();
    if (all.length <= 1) return;
    const target = all.find((l) => l.id === id);
    this.db.orm.delete(s.savedLocationsTable).where(eq(s.savedLocationsTable.id, id)).run();
    if (target?.isActive) {
      const remaining = this.getSavedLocations();
      if (remaining[0]) {
        this.db.orm
          .update(s.savedLocationsTable)
          .set({ isActive: 1 })
          .where(eq(s.savedLocationsTable.id, remaining[0].id))
          .run();
      }
    }
    this.db.save();
  }

  // ==================== SCHEDULED EVENTS ====================
  upsertScheduledEvent(evt: {
    eventKey: string;
    dateStr: string;
    prayerName: string;
    eventType: 'prep' | 'adhan' | 'snooze';
    scheduledAt: string;
  }): void {
    const existing = this.db.orm
      .select()
      .from(s.scheduledEventsTable)
      .where(eq(s.scheduledEventsTable.eventKey, evt.eventKey))
      .get();

    if (existing) {
      // Never reset an already fired event to pending — prevents duplicates!
      if (existing.status === 'fired') return;
      this.db.orm
        .update(s.scheduledEventsTable)
        .set({ scheduledAt: evt.scheduledAt, status: 'pending' })
        .where(eq(s.scheduledEventsTable.eventKey, evt.eventKey))
        .run();
    } else {
      this.db.orm
        .insert(s.scheduledEventsTable)
        .values({
          eventKey: evt.eventKey,
          dateStr: evt.dateStr,
          prayerName: evt.prayerName,
          eventType: evt.eventType,
          scheduledAt: evt.scheduledAt,
          status: 'pending',
          firedAt: null,
        })
        .run();
    }
    this.db.save();
  }

  clearPendingScheduledEvents(fromDateStr?: string): void {
    if (fromDateStr) {
      this.db.orm
        .delete(s.scheduledEventsTable)
        .where(
          and(
            eq(s.scheduledEventsTable.status, 'pending'),
            gte(s.scheduledEventsTable.dateStr, fromDateStr)
          )
        )
        .run();
    } else {
      this.db.orm
        .delete(s.scheduledEventsTable)
        .where(eq(s.scheduledEventsTable.status, 'pending'))
        .run();
    }
    this.db.save();
  }

  getPendingScheduledEvents() {
    return this.db.orm
      .select()
      .from(s.scheduledEventsTable)
      .where(eq(s.scheduledEventsTable.status, 'pending'))
      .all();
  }

  getScheduledEvent(eventKey: string) {
    return this.db.orm
      .select()
      .from(s.scheduledEventsTable)
      .where(eq(s.scheduledEventsTable.eventKey, eventKey))
      .get();
  }

  markScheduledEventStatus(
    eventKey: string,
    status: 'fired' | 'missed_during_sleep' | 'cancelled',
    firedAt?: string
  ): boolean {
    const existing = this.getScheduledEvent(eventKey);
    if (!existing || existing.status !== 'pending') return false;
    this.db.orm
      .update(s.scheduledEventsTable)
      .set({ status, firedAt: firedAt ?? new Date().toISOString() })
      .where(eq(s.scheduledEventsTable.eventKey, eventKey))
      .run();
    this.db.save();
    return true;
  }

  // ==================== PRAYER LOGS & QADA ====================
  getPrayerLogs(startDate: string, endDate: string): PrayerLogEntry[] {
    return this.db.orm
      .select()
      .from(s.prayerLogsTable)
      .where(and(gte(s.prayerLogsTable.dateStr, startDate), lte(s.prayerLogsTable.dateStr, endDate)))
      .all()
      .map((r) => ({
        dateStr: r.dateStr,
        prayerName: r.prayerName as ObligatoryPrayer,
        status: r.status as PrayerLogEntry['status'],
        onTime: r.onTime === 1,
        prayedAt: r.prayedAt,
        notes: r.notes,
      }));
  }

  logPrayer(entry: PrayerLogEntry): void {
    this.db.orm
      .insert(s.prayerLogsTable)
      .values({
        dateStr: entry.dateStr,
        prayerName: entry.prayerName,
        status: entry.status,
        onTime: entry.onTime ? 1 : 0,
        prayedAt: entry.prayedAt ?? new Date().toISOString(),
        notes: entry.notes ?? null,
      })
      .onConflictDoUpdate({
        target: [s.prayerLogsTable.dateStr, s.prayerLogsTable.prayerName],
        set: {
          status: entry.status,
          onTime: entry.onTime ? 1 : 0,
          prayedAt: entry.prayedAt ?? new Date().toISOString(),
          notes: entry.notes ?? null,
        },
      })
      .run();
    this.db.save();
  }

  getQadaRecords(): QadaRecord[] {
    const rows = this.db.orm.select().from(s.qadaTrackerTable).all();
    return OBLIGATORY_PRAYERS.map((p) => {
      const found = rows.find((r) => r.prayerName === p);
      return {
        prayerName: p,
        remainingCount: found?.remainingCount ?? 0,
        completedCount: found?.completedCount ?? 0,
        updatedAt: found?.updatedAt ?? new Date().toISOString(),
      };
    });
  }

  updateQada(
    prayerName: ObligatoryPrayer,
    deltaRemaining: number,
    deltaCompleted: number
  ): QadaRecord[] {
    const current = this.db.orm
      .select()
      .from(s.qadaTrackerTable)
      .where(eq(s.qadaTrackerTable.prayerName, prayerName))
      .get();

    const nextRem = Math.max(0, (current?.remainingCount ?? 0) + deltaRemaining);
    const nextComp = Math.max(0, (current?.completedCount ?? 0) + deltaCompleted);
    const nowIso = new Date().toISOString();

    this.db.orm
      .insert(s.qadaTrackerTable)
      .values({
        prayerName,
        remainingCount: nextRem,
        completedCount: nextComp,
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: s.qadaTrackerTable.prayerName,
        set: { remainingCount: nextRem, completedCount: nextComp, updatedAt: nowIso },
      })
      .run();
    this.db.save();
    return this.getQadaRecords();
  }

  // ==================== AZKAR ====================
  getAzkarProgress(dateStr: string): AzkarProgressRecord[] {
    return this.db.orm
      .select()
      .from(s.azkarProgressTable)
      .where(eq(s.azkarProgressTable.dateStr, dateStr))
      .all()
      .map((r) => ({
        dateStr: r.dateStr,
        category: r.category as AzkarCategory,
        dhikrId: r.dhikrId,
        currentCount: r.currentCount,
        targetCount: r.targetCount,
        completed: r.completed === 1,
      }));
  }

  updateAzkarProgress(rec: AzkarProgressRecord): void {
    const nowIso = new Date().toISOString();
    this.db.orm
      .insert(s.azkarProgressTable)
      .values({
        dateStr: rec.dateStr,
        category: rec.category,
        dhikrId: rec.dhikrId,
        currentCount: rec.currentCount,
        targetCount: rec.targetCount,
        completed: rec.completed ? 1 : 0,
        completedAt: rec.completed ? nowIso : null,
      })
      .onConflictDoUpdate({
        target: [
          s.azkarProgressTable.dateStr,
          s.azkarProgressTable.category,
          s.azkarProgressTable.dhikrId,
        ],
        set: {
          currentCount: rec.currentCount,
          targetCount: rec.targetCount,
          completed: rec.completed ? 1 : 0,
          completedAt: rec.completed ? nowIso : null,
        },
      })
      .run();
    this.db.save();
  }

  resetAzkarCategory(dateStr: string, category: AzkarCategory): void {
    this.db.orm
      .delete(s.azkarProgressTable)
      .where(
        and(
          eq(s.azkarProgressTable.dateStr, dateStr),
          eq(s.azkarProgressTable.category, category)
        )
      )
      .run();
    this.db.save();
  }

  // ==================== TASBEEH ====================
  getTasbeehItems(todayStr = getLocalDateStr()): TasbeehItem[] {
    const items = this.db.orm.select().from(s.tasbeehItemsTable).all();
    const allLogs = this.db.orm.select().from(s.tasbeehLogsTable).all();

    return items
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => {
        const itemLogs = allLogs.filter((l) => l.itemId === item.id);
        const todayLog = itemLogs.find((l) => l.dateStr === todayStr);
        const total = itemLogs.reduce((acc, l) => acc + l.count, 0);
        return {
          id: item.id,
          textAr: item.textAr,
          textEn: item.textEn,
          transliteration: item.transliteration,
          targetCount: item.targetCount,
          isCustom: item.isCustom === 1,
          todayCount: todayLog?.count ?? 0,
          totalCount: total,
        };
      });
  }

  incrementTasbeeh(itemId: string, delta: number, todayStr = getLocalDateStr()): TasbeehItem[] {
    const existing = this.db.orm
      .select()
      .from(s.tasbeehLogsTable)
      .where(and(eq(s.tasbeehLogsTable.dateStr, todayStr), eq(s.tasbeehLogsTable.itemId, itemId)))
      .get();

    const nextCount = Math.max(0, (existing?.count ?? 0) + delta);
    const nowIso = new Date().toISOString();

    this.db.orm
      .insert(s.tasbeehLogsTable)
      .values({ dateStr: todayStr, itemId, count: nextCount, updatedAt: nowIso })
      .onConflictDoUpdate({
        target: [s.tasbeehLogsTable.dateStr, s.tasbeehLogsTable.itemId],
        set: { count: nextCount, updatedAt: nowIso },
      })
      .run();
    this.db.save();
    return this.getTasbeehItems(todayStr);
  }

  resetTasbeehToday(itemId: string, todayStr = getLocalDateStr()): TasbeehItem[] {
    const nowIso = new Date().toISOString();
    this.db.orm
      .insert(s.tasbeehLogsTable)
      .values({ dateStr: todayStr, itemId, count: 0, updatedAt: nowIso })
      .onConflictDoUpdate({
        target: [s.tasbeehLogsTable.dateStr, s.tasbeehLogsTable.itemId],
        set: { count: 0, updatedAt: nowIso },
      })
      .run();
    this.db.save();
    return this.getTasbeehItems(todayStr);
  }

  addCustomTasbeeh(item: { textAr: string; textEn: string; targetCount: number }): TasbeehItem[] {
    const id = `custom-${Date.now()}`;
    this.db.orm
      .insert(s.tasbeehItemsTable)
      .values({
        id,
        textAr: item.textAr,
        textEn: item.textEn || item.textAr,
        transliteration: '',
        targetCount: Math.max(1, item.targetCount),
        isCustom: 1,
        sortOrder: 99,
      })
      .run();
    this.db.save();
    return this.getTasbeehItems();
  }

  deleteCustomTasbeeh(itemId: string): TasbeehItem[] {
    this.db.orm
      .delete(s.tasbeehItemsTable)
      .where(and(eq(s.tasbeehItemsTable.id, itemId), eq(s.tasbeehItemsTable.isCustom, 1)))
      .run();
    this.db.save();
    return this.getTasbeehItems();
  }

  // ==================== QURAN ====================
  getQuranProgress(todayStr = getLocalDateStr()): QuranProgress {
    const settings = this.getSettings();
    const prog = this.db.orm
      .select()
      .from(s.quranProgressTable)
      .where(eq(s.quranProgressTable.id, 1))
      .get();
    const dailyLogs = this.db.orm.select().from(s.quranDailyLogsTable).all();
    const todayLog = dailyLogs.find((d) => d.dateStr === todayStr);

    // Compute consecutive days reading streak
    let streakDays = 0;
    const completedSet = new Set(dailyLogs.filter((d) => d.pagesRead > 0).map((d) => d.dateStr));
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const ds = getLocalDateStr(cursor);
      if (completedSet.has(ds)) {
        streakDays++;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    let completedSurahs: number[] = [];
    try {
      completedSurahs = JSON.parse(prog?.completedSurahsJson ?? '[]');
    } catch {
      completedSurahs = [];
    }

    return {
      surahNumber: prog?.surahNumber ?? 1,
      ayahNumber: prog?.ayahNumber ?? 1,
      pageNumber: prog?.pageNumber ?? 1,
      updatedAt: prog?.updatedAt ?? new Date().toISOString(),
      todayPagesRead: todayLog?.pagesRead ?? 0,
      dailyGoalPages: settings.dailyQuranGoalPages,
      streakDays,
      completedSurahs,
    };
  }

  saveQuranProgress(
    data: {
      surahNumber: number;
      ayahNumber: number;
      pageNumber: number;
      pagesDelta?: number;
      completedSurah?: number;
    },
    todayStr = getLocalDateStr()
  ): QuranProgress {
    const nowIso = new Date().toISOString();
    const existing = this.getQuranProgress(todayStr);
    const completedSet = new Set(existing.completedSurahs);
    if (data.completedSurah) completedSet.add(data.completedSurah);

    this.db.orm
      .insert(s.quranProgressTable)
      .values({
        id: 1,
        surahNumber: data.surahNumber,
        ayahNumber: data.ayahNumber,
        pageNumber: data.pageNumber,
        completedSurahsJson: JSON.stringify(Array.from(completedSet).sort((a, b) => a - b)),
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: s.quranProgressTable.id,
        set: {
          surahNumber: data.surahNumber,
          ayahNumber: data.ayahNumber,
          pageNumber: data.pageNumber,
          completedSurahsJson: JSON.stringify(Array.from(completedSet).sort((a, b) => a - b)),
          updatedAt: nowIso,
        },
      })
      .run();

    if (data.pagesDelta && data.pagesDelta > 0) {
      const settings = this.getSettings();
      const nextPages = existing.todayPagesRead + data.pagesDelta;
      const done = nextPages >= settings.dailyQuranGoalPages ? 1 : 0;
      this.db.orm
        .insert(s.quranDailyLogsTable)
        .values({
          dateStr: todayStr,
          pagesRead: nextPages,
          goalPages: settings.dailyQuranGoalPages,
          completed: done,
        })
        .onConflictDoUpdate({
          target: s.quranDailyLogsTable.dateStr,
          set: {
            pagesRead: nextPages,
            goalPages: settings.dailyQuranGoalPages,
            completed: done,
          },
        })
        .run();
    }

    this.db.save();
    return this.getQuranProgress(todayStr);
  }

  getQuranBookmarks(): QuranBookmark[] {
    return this.db.orm
      .select()
      .from(s.quranBookmarksTable)
      .orderBy(desc(s.quranBookmarksTable.createdAt))
      .all();
  }

  addQuranBookmark(bm: {
    surahNumber: number;
    ayahNumber: number;
    pageNumber: number;
    note: string;
  }): QuranBookmark[] {
    this.db.orm
      .insert(s.quranBookmarksTable)
      .values({
        surahNumber: bm.surahNumber,
        ayahNumber: bm.ayahNumber,
        pageNumber: bm.pageNumber,
        note: bm.note,
        createdAt: new Date().toISOString(),
      })
      .run();
    this.db.save();
    return this.getQuranBookmarks();
  }

  deleteQuranBookmark(id: number): QuranBookmark[] {
    this.db.orm.delete(s.quranBookmarksTable).where(eq(s.quranBookmarksTable.id, id)).run();
    this.db.save();
    return this.getQuranBookmarks();
  }

  // ==================== GOALS, RAMADAN, CALENDAR, FAVORITES ====================
  getPersonalGoals(todayStr = getLocalDateStr()): PersonalGoal[] {
    const goals = this.db.orm.select().from(s.personalGoalsTable).all();
    const todayLogs = this.db.orm
      .select()
      .from(s.goalLogsTable)
      .where(eq(s.goalLogsTable.dateStr, todayStr))
      .all();

    // Also compute live automatic values for linked goals
    const todayPrayers = this.getPrayerLogs(todayStr, todayStr).filter(
      (p) => p.status === 'prayed' || p.status === 'qada_done'
    ).length;
    const todayAzkar = this.getAzkarProgress(todayStr);
    const morningDone = todayAzkar.filter((a) => a.category === 'morning' && a.completed).length >= 3 ? 1 : 0;
    const eveningDone = todayAzkar.filter((a) => a.category === 'evening' && a.completed).length >= 3 ? 1 : 0;
    const quranPages = this.getQuranProgress(todayStr).todayPagesRead;
    const tasbeeh = this.getTasbeehItems(todayStr);
    const istighfarCount = tasbeeh.find((t) => t.id === 'tasbeeh-astaghfirullah')?.todayCount ?? 0;
    const salawatCount = tasbeeh.find((t) => t.id === 'tasbeeh-salawat')?.todayCount ?? 0;

    return goals.map((g) => {
      const log = todayLogs.find((l) => l.goalId === g.id);
      let val = log?.currentValue ?? 0;
      if (g.goalType === 'prayers') val = Math.max(val, todayPrayers);
      if (g.goalType === 'quran') val = Math.max(val, quranPages);
      if (g.goalType === 'morning_azkar') val = Math.max(val, morningDone);
      if (g.goalType === 'evening_azkar') val = Math.max(val, eveningDone);
      if (g.goalType === 'istighfar') val = Math.max(val, istighfarCount);
      if (g.goalType === 'salawat') val = Math.max(val, salawatCount);

      return {
        id: g.id,
        titleAr: g.titleAr,
        titleEn: g.titleEn,
        goalType: g.goalType as PersonalGoal['goalType'],
        targetValue: g.targetValue,
        unitAr: g.unitAr,
        unitEn: g.unitEn,
        isActive: g.isActive === 1,
        todayValue: val,
        completedToday: val >= g.targetValue,
      };
    });
  }

  upsertPersonalGoal(
    goal: Partial<PersonalGoal> & { titleAr: string; titleEn: string; targetValue: number }
  ): PersonalGoal[] {
    const id = goal.id ?? `goal-custom-${Date.now()}`;
    const nowIso = new Date().toISOString();
    this.db.orm
      .insert(s.personalGoalsTable)
      .values({
        id,
        titleAr: goal.titleAr,
        titleEn: goal.titleEn,
        goalType: goal.goalType ?? 'custom',
        targetValue: Math.max(1, goal.targetValue),
        unitAr: goal.unitAr ?? 'مرة',
        unitEn: goal.unitEn ?? 'times',
        isActive: goal.isActive === false ? 0 : 1,
        createdAt: nowIso,
      })
      .onConflictDoUpdate({
        target: s.personalGoalsTable.id,
        set: {
          titleAr: goal.titleAr,
          titleEn: goal.titleEn,
          targetValue: Math.max(1, goal.targetValue),
          isActive: goal.isActive === false ? 0 : 1,
        },
      })
      .run();
    this.db.save();
    return this.getPersonalGoals();
  }

  updateGoalProgress(goalId: string, value: number, todayStr = getLocalDateStr()): PersonalGoal[] {
    const goal = this.db.orm
      .select()
      .from(s.personalGoalsTable)
      .where(eq(s.personalGoalsTable.id, goalId))
      .get();
    const target = goal?.targetValue ?? 1;
    const safeVal = Math.max(0, value);
    this.db.orm
      .insert(s.goalLogsTable)
      .values({
        goalId,
        dateStr: todayStr,
        currentValue: safeVal,
        completed: safeVal >= target ? 1 : 0,
      })
      .onConflictDoUpdate({
        target: [s.goalLogsTable.goalId, s.goalLogsTable.dateStr],
        set: { currentValue: safeVal, completed: safeVal >= target ? 1 : 0 },
      })
      .run();
    this.db.save();
    return this.getPersonalGoals(todayStr);
  }

  deletePersonalGoal(goalId: string): PersonalGoal[] {
    this.db.orm.delete(s.personalGoalsTable).where(eq(s.personalGoalsTable.id, goalId)).run();
    this.db.save();
    return this.getPersonalGoals();
  }

  getRamadanLogs(): RamadanDayLog[] {
    return this.db.orm
      .select()
      .from(s.ramadanLogsTable)
      .orderBy(desc(s.ramadanLogsTable.dateStr))
      .all()
      .map((r) => ({
        dateStr: r.dateStr,
        fasted: r.fasted === 1,
        taraweehRakahs: r.taraweehRakahs,
        quranPages: r.quranPages,
        suhoorDone: r.suhoorDone === 1,
        notes: r.notes,
      }));
  }

  saveRamadanLog(log: RamadanDayLog): RamadanDayLog[] {
    this.db.orm
      .insert(s.ramadanLogsTable)
      .values({
        dateStr: log.dateStr,
        fasted: log.fasted ? 1 : 0,
        taraweehRakahs: log.taraweehRakahs,
        quranPages: log.quranPages,
        suhoorDone: log.suhoorDone ? 1 : 0,
        notes: log.notes,
      })
      .onConflictDoUpdate({
        target: s.ramadanLogsTable.dateStr,
        set: {
          fasted: log.fasted ? 1 : 0,
          taraweehRakahs: log.taraweehRakahs,
          quranPages: log.quranPages,
          suhoorDone: log.suhoorDone ? 1 : 0,
          notes: log.notes,
        },
      })
      .run();
    this.db.save();
    return this.getRamadanLogs();
  }

  getFavoriteInspirations(): string[] {
    return this.db.orm
      .select()
      .from(s.favoriteInspirationsTable)
      .all()
      .map((r) => r.itemId);
  }

  toggleFavoriteInspiration(itemId: string): string[] {
    const existing = this.db.orm
      .select()
      .from(s.favoriteInspirationsTable)
      .where(eq(s.favoriteInspirationsTable.itemId, itemId))
      .get();
    if (existing) {
      this.db.orm
        .delete(s.favoriteInspirationsTable)
        .where(eq(s.favoriteInspirationsTable.itemId, itemId))
        .run();
    } else {
      this.db.orm
        .insert(s.favoriteInspirationsTable)
        .values({ itemId, createdAt: new Date().toISOString() })
        .run();
    }
    this.db.save();
    return this.getFavoriteInspirations();
  }

  getCalendarReminders(): CustomCalendarReminder[] {
    return this.db.orm
      .select()
      .from(s.calendarRemindersTable)
      .orderBy(s.calendarRemindersTable.gregorianDate)
      .all();
  }

  addCalendarReminder(rem: {
    title: string;
    gregorianDate: string;
    notes: string;
  }): CustomCalendarReminder[] {
    this.db.orm
      .insert(s.calendarRemindersTable)
      .values({
        title: rem.title,
        gregorianDate: rem.gregorianDate,
        notes: rem.notes,
        createdAt: new Date().toISOString(),
      })
      .run();
    this.db.save();
    return this.getCalendarReminders();
  }

  deleteCalendarReminder(id: number): CustomCalendarReminder[] {
    this.db.orm
      .delete(s.calendarRemindersTable)
      .where(eq(s.calendarRemindersTable.id, id))
      .run();
    this.db.save();
    return this.getCalendarReminders();
  }

  logFocusSession(session: { modeType: string; durationMinutes: number; completed: boolean }): void {
    const now = new Date();
    const start = new Date(now.getTime() - session.durationMinutes * 60000);
    this.db.orm
      .insert(s.focusSessionsTable)
      .values({
        modeType: session.modeType,
        durationMinutes: session.durationMinutes,
        completed: session.completed ? 1 : 0,
        startedAt: start.toISOString(),
        endedAt: now.toISOString(),
      })
      .run();
    this.db.save();
  }

  // ==================== WEEKLY REPORT & STATISTICS ====================
  getWeeklyReport(now = new Date()): WeeklyReportSummary {
    const dates7: string[] = [];
    const prevDates7: string[] = [];
    const dates30: string[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      dates7.push(getLocalDateStr(d));
    }
    for (let i = 13; i >= 7; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      prevDates7.push(getLocalDateStr(d));
    }
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      dates30.push(getLocalDateStr(d));
    }

    const allLogs = this.getPrayerLogs(dates30[0], dates30[dates30.length - 1]);
    const prayedSet = (dateStr: string) =>
      allLogs.filter(
        (l) => l.dateStr === dateStr && (l.status === 'prayed' || l.status === 'qada_done')
      );

    const dayNamesAr = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
    const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const dailyBreakdown = dates7.map((ds) => {
      const [y, m, day] = ds.split('-').map(Number);
      const dow = new Date(y, m - 1, day).getDay();
      const logs = prayedSet(ds);
      return {
        dateStr: ds,
        labelAr: dayNamesAr[dow],
        labelEn: dayNamesEn[dow],
        prayedCount: logs.length,
        onTimeCount: logs.filter((l) => l.onTime).length,
      };
    });

    const prayersCompleted = dailyBreakdown.reduce((acc, d) => acc + d.prayedCount, 0);
    const prayersTotal = 35;
    const prayerConsistencyPct = Math.round((prayersCompleted / prayersTotal) * 100);

    const prevCompleted = prevDates7.reduce((acc, ds) => acc + prayedSet(ds).length, 0);
    const previousWeekPct = Math.round((prevCompleted / 35) * 100);

    const monthlyHeatmap = dates30.map((ds) => ({
      dateStr: ds,
      count: prayedSet(ds).length,
    }));

    // Streaks (consecutive days with all 5 prayers)
    let currentStreak = 0;
    let bestStreak = 0;
    let running = 0;
    for (const day of monthlyHeatmap) {
      if (day.count >= 5) {
        running++;
        if (running > bestStreak) bestStreak = running;
      } else {
        running = 0;
      }
    }
    for (let i = monthlyHeatmap.length - 1; i >= 0; i--) {
      if (monthlyHeatmap[i].count >= 5) {
        currentStreak++;
      } else if (i === monthlyHeatmap.length - 1) {
        continue; // Today may still be in progress
      } else {
        break;
      }
    }

    const azkarRows = this.db.orm
      .select()
      .from(s.azkarProgressTable)
      .where(
        and(
          gte(s.azkarProgressTable.dateStr, dates7[0]),
          lte(s.azkarProgressTable.dateStr, dates7[6]),
          eq(s.azkarProgressTable.completed, 1)
        )
      )
      .all();
    const azkarSessions = new Set(azkarRows.map((r) => `${r.dateStr}:${r.category}`)).size;

    const quranRows = this.db.orm
      .select()
      .from(s.quranDailyLogsTable)
      .where(
        and(
          gte(s.quranDailyLogsTable.dateStr, dates7[0]),
          lte(s.quranDailyLogsTable.dateStr, dates7[6])
        )
      )
      .all();
    const quranPagesRead = quranRows.reduce((acc, r) => acc + r.pagesRead, 0);

    const tasbeehRows = this.db.orm
      .select()
      .from(s.tasbeehLogsTable)
      .where(
        and(
          gte(s.tasbeehLogsTable.dateStr, dates7[0]),
          lte(s.tasbeehLogsTable.dateStr, dates7[6])
        )
      )
      .all();
    const tasbeehTotal = tasbeehRows.reduce((acc, r) => acc + r.count, 0);

    const goalsCompletedCount = this.getPersonalGoals(dates7[6]).filter(
      (g) => g.completedToday
    ).length;

    return {
      weekStart: dates7[0],
      weekEnd: dates7[6],
      prayersCompleted,
      prayersTotal,
      prayerConsistencyPct,
      previousWeekPct,
      improvementDelta: prayerConsistencyPct - previousWeekPct,
      azkarCompletedSessions: azkarSessions,
      quranPagesRead,
      tasbeehTotal,
      goalsCompletedCount,
      dailyBreakdown,
      monthlyHeatmap,
      currentStreak,
      bestStreak,
    };
  }
}

