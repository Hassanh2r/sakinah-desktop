import fs from 'fs';
import path from 'path';
import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import { drizzle, type SQLJsDatabase } from 'drizzle-orm/sql-js';
import * as schema from './schema';
import { DEFAULT_EGYPT_LOCATION } from '@shared/data/egyptLocations';
import {
  DEFAULT_PERSONAL_GOALS,
  DEFAULT_SETTINGS,
  DEFAULT_TASBEEH_ITEMS,
  OBLIGATORY_PRAYERS,
} from '@shared/defaults';

export interface SakinahDB {
  sql: SqlJsDatabase;
  orm: SQLJsDatabase<typeof schema>;
  dbPath: string | null;
  isClosed: () => boolean;
  save: () => void;
  close: () => void;
}

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_locations (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  country_code TEXT NOT NULL,
  country_name_ar TEXT NOT NULL,
  country_name_en TEXT NOT NULL,
  governorate_ar TEXT,
  governorate_en TEXT,
  city_ar TEXT NOT NULL,
  city_en TEXT NOT NULL,
  district_ar TEXT,
  district_en TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  timezone TEXT NOT NULL,
  source TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scheduled_events (
  event_key TEXT PRIMARY KEY,
  date_str TEXT NOT NULL,
  prayer_name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  status TEXT NOT NULL,
  fired_at TEXT
);

CREATE TABLE IF NOT EXISTS prayer_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_str TEXT NOT NULL,
  prayer_name TEXT NOT NULL,
  status TEXT NOT NULL,
  on_time INTEGER NOT NULL DEFAULT 1,
  prayed_at TEXT,
  notes TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS prayer_logs_date_prayer_idx ON prayer_logs (date_str, prayer_name);

CREATE TABLE IF NOT EXISTS qada_tracker (
  prayer_name TEXT PRIMARY KEY,
  remaining_count INTEGER NOT NULL DEFAULT 0,
  completed_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS azkar_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_str TEXT NOT NULL,
  category TEXT NOT NULL,
  dhikr_id TEXT NOT NULL,
  current_count INTEGER NOT NULL DEFAULT 0,
  target_count INTEGER NOT NULL DEFAULT 1,
  completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS azkar_progress_unique_idx ON azkar_progress (date_str, category, dhikr_id);

CREATE TABLE IF NOT EXISTS tasbeeh_items (
  id TEXT PRIMARY KEY,
  text_ar TEXT NOT NULL,
  text_en TEXT NOT NULL,
  transliteration TEXT NOT NULL DEFAULT '',
  target_count INTEGER NOT NULL DEFAULT 33,
  is_custom INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tasbeeh_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_str TEXT NOT NULL,
  item_id TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS tasbeeh_logs_unique_idx ON tasbeeh_logs (date_str, item_id);

CREATE TABLE IF NOT EXISTS quran_progress (
  id INTEGER PRIMARY KEY,
  surah_number INTEGER NOT NULL DEFAULT 1,
  ayah_number INTEGER NOT NULL DEFAULT 1,
  page_number INTEGER NOT NULL DEFAULT 1,
  completed_surahs_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quran_bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  surah_number INTEGER NOT NULL,
  ayah_number INTEGER NOT NULL,
  page_number INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quran_daily_logs (
  date_str TEXT PRIMARY KEY,
  pages_read INTEGER NOT NULL DEFAULT 0,
  goal_pages INTEGER NOT NULL DEFAULT 2,
  completed INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS personal_goals (
  id TEXT PRIMARY KEY,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  goal_type TEXT NOT NULL,
  target_value INTEGER NOT NULL,
  unit_ar TEXT NOT NULL,
  unit_en TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS goal_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id TEXT NOT NULL,
  date_str TEXT NOT NULL,
  current_value INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS goal_logs_unique_idx ON goal_logs (goal_id, date_str);

CREATE TABLE IF NOT EXISTS ramadan_logs (
  date_str TEXT PRIMARY KEY,
  fasted INTEGER NOT NULL DEFAULT 0,
  taraweeh_rakahs INTEGER NOT NULL DEFAULT 0,
  quran_pages INTEGER NOT NULL DEFAULT 0,
  suhoor_done INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS favorite_inspirations (
  item_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS calendar_reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  gregorian_date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS focus_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mode_type TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  ended_at TEXT NOT NULL
);
`;

function resolveSqlWasmPath(): string {
  const candidates = [
    path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    path.join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
  ];
  if (typeof process !== 'undefined' && (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath) {
    const rp = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath!;
    candidates.unshift(
      path.join(rp, 'sql-wasm.wasm'),
      path.join(rp, 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
    );
  }
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[0];
}

export async function createSakinahDatabase(dbPath: string | null): Promise<SakinahDB> {
  const wasmPath = resolveSqlWasmPath();
  const SQL = await initSqlJs({
    locateFile: () => wasmPath,
  });

  let sqlDb: SqlJsDatabase;
  if (dbPath && fs.existsSync(dbPath)) {
    const fileBuf = fs.readFileSync(dbPath);
    sqlDb = new SQL.Database(new Uint8Array(fileBuf));
  } else {
    sqlDb = new SQL.Database();
  }

  sqlDb.run(MIGRATION_SQL);
  const orm = drizzle(sqlDb, { schema });
  let closed = false;

  const save = () => {
    if (!dbPath || closed) return;
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const data = sqlDb.export();
    const tmpPath = `${dbPath}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, dbPath);
  };

  // Seed initial defaults if empty
  const nowIso = new Date().toISOString();

  const existingSettings = orm.select().from(schema.settingsTable).all();
  if (existingSettings.length === 0) {
    orm
      .insert(schema.settingsTable)
      .values({
        key: 'app_settings',
        value: JSON.stringify(DEFAULT_SETTINGS),
        updatedAt: nowIso,
      })
      .run();
  }

  const existingLocations = orm.select().from(schema.savedLocationsTable).all();
  if (existingLocations.length === 0) {
    orm
      .insert(schema.savedLocationsTable)
      .values({
        id: DEFAULT_EGYPT_LOCATION.id,
        nameAr: DEFAULT_EGYPT_LOCATION.nameAr,
        nameEn: DEFAULT_EGYPT_LOCATION.nameEn,
        countryCode: DEFAULT_EGYPT_LOCATION.countryCode,
        countryNameAr: DEFAULT_EGYPT_LOCATION.countryNameAr,
        countryNameEn: DEFAULT_EGYPT_LOCATION.countryNameEn,
        governorateAr: DEFAULT_EGYPT_LOCATION.governorateAr,
        governorateEn: DEFAULT_EGYPT_LOCATION.governorateEn,
        cityAr: DEFAULT_EGYPT_LOCATION.cityAr,
        cityEn: DEFAULT_EGYPT_LOCATION.cityEn,
        districtAr: null,
        districtEn: null,
        latitude: DEFAULT_EGYPT_LOCATION.latitude,
        longitude: DEFAULT_EGYPT_LOCATION.longitude,
        timezone: DEFAULT_EGYPT_LOCATION.timezone,
        source: DEFAULT_EGYPT_LOCATION.source,
        isActive: 1,
        createdAt: nowIso,
      })
      .run();
  }

  const existingQada = orm.select().from(schema.qadaTrackerTable).all();
  if (existingQada.length === 0) {
    for (const p of OBLIGATORY_PRAYERS) {
      orm
        .insert(schema.qadaTrackerTable)
        .values({
          prayerName: p,
          remainingCount: 0,
          completedCount: 0,
          updatedAt: nowIso,
        })
        .run();
    }
  }

  const existingTasbeeh = orm.select().from(schema.tasbeehItemsTable).all();
  if (existingTasbeeh.length === 0) {
    for (const item of DEFAULT_TASBEEH_ITEMS) {
      orm
        .insert(schema.tasbeehItemsTable)
        .values({
          id: item.id,
          textAr: item.textAr,
          textEn: item.textEn,
          transliteration: item.transliteration,
          targetCount: item.targetCount,
          isCustom: 0,
          sortOrder: item.sortOrder,
        })
        .run();
    }
  }

  const existingQuranProg = orm.select().from(schema.quranProgressTable).all();
  if (existingQuranProg.length === 0) {
    orm
      .insert(schema.quranProgressTable)
      .values({
        id: 1,
        surahNumber: 1,
        ayahNumber: 1,
        pageNumber: 1,
        completedSurahsJson: '[]',
        updatedAt: nowIso,
      })
      .run();
  }

  const existingGoals = orm.select().from(schema.personalGoalsTable).all();
  if (existingGoals.length === 0) {
    for (const g of DEFAULT_PERSONAL_GOALS) {
      orm
        .insert(schema.personalGoalsTable)
        .values({
          id: g.id,
          titleAr: g.titleAr,
          titleEn: g.titleEn,
          goalType: g.goalType,
          targetValue: g.targetValue,
          unitAr: g.unitAr,
          unitEn: g.unitEn,
          isActive: 1,
          createdAt: nowIso,
        })
        .run();
    }
  }

  save();

  return {
    sql: sqlDb,
    orm,
    dbPath,
    isClosed: () => closed,
    save,
    close: () => {
      if (closed) return;
      save();
      closed = true;
      sqlDb.close();
    },
  };
}

