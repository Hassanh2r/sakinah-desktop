import { sqliteTable, text, integer, real, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const settingsTable = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const savedLocationsTable = sqliteTable('saved_locations', {
  id: text('id').primaryKey(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  countryCode: text('country_code').notNull(),
  countryNameAr: text('country_name_ar').notNull(),
  countryNameEn: text('country_name_en').notNull(),
  governorateAr: text('governorate_ar'),
  governorateEn: text('governorate_en'),
  cityAr: text('city_ar').notNull(),
  cityEn: text('city_en').notNull(),
  districtAr: text('district_ar'),
  districtEn: text('district_en'),
  latitude: real('latitude').notNull(),
  longitude: real('longitude').notNull(),
  timezone: text('timezone').notNull(),
  source: text('source').notNull(),
  isActive: integer('is_active').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const scheduledEventsTable = sqliteTable('scheduled_events', {
  eventKey: text('event_key').primaryKey(),
  dateStr: text('date_str').notNull(),
  prayerName: text('prayer_name').notNull(),
  eventType: text('event_type').notNull(), // prep | adhan | snooze
  scheduledAt: text('scheduled_at').notNull(),
  status: text('status').notNull(), // pending | fired | missed_during_sleep | cancelled
  firedAt: text('fired_at'),
});

export const prayerLogsTable = sqliteTable(
  'prayer_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateStr: text('date_str').notNull(),
    prayerName: text('prayer_name').notNull(),
    status: text('status').notNull(),
    onTime: integer('on_time').notNull().default(1),
    prayedAt: text('prayed_at'),
    notes: text('notes'),
  },
  (table) => ({
    datePrayerIdx: uniqueIndex('prayer_logs_date_prayer_idx').on(table.dateStr, table.prayerName),
  })
);

export const qadaTrackerTable = sqliteTable('qada_tracker', {
  prayerName: text('prayer_name').primaryKey(),
  remainingCount: integer('remaining_count').notNull().default(0),
  completedCount: integer('completed_count').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

export const azkarProgressTable = sqliteTable(
  'azkar_progress',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateStr: text('date_str').notNull(),
    category: text('category').notNull(),
    dhikrId: text('dhikr_id').notNull(),
    currentCount: integer('current_count').notNull().default(0),
    targetCount: integer('target_count').notNull().default(1),
    completed: integer('completed').notNull().default(0),
    completedAt: text('completed_at'),
  },
  (table) => ({
    azkarUniqueIdx: uniqueIndex('azkar_progress_unique_idx').on(
      table.dateStr,
      table.category,
      table.dhikrId
    ),
  })
);

export const tasbeehItemsTable = sqliteTable('tasbeeh_items', {
  id: text('id').primaryKey(),
  textAr: text('text_ar').notNull(),
  textEn: text('text_en').notNull(),
  transliteration: text('transliteration').notNull().default(''),
  targetCount: integer('target_count').notNull().default(33),
  isCustom: integer('is_custom').notNull().default(0),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const tasbeehLogsTable = sqliteTable(
  'tasbeeh_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateStr: text('date_str').notNull(),
    itemId: text('item_id').notNull(),
    count: integer('count').notNull().default(0),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    tasbeehUniqueIdx: uniqueIndex('tasbeeh_logs_unique_idx').on(table.dateStr, table.itemId),
  })
);

export const quranProgressTable = sqliteTable('quran_progress', {
  id: integer('id').primaryKey(),
  surahNumber: integer('surah_number').notNull().default(1),
  ayahNumber: integer('ayah_number').notNull().default(1),
  pageNumber: integer('page_number').notNull().default(1),
  completedSurahsJson: text('completed_surahs_json').notNull().default('[]'),
  updatedAt: text('updated_at').notNull(),
});

export const quranBookmarksTable = sqliteTable('quran_bookmarks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  surahNumber: integer('surah_number').notNull(),
  ayahNumber: integer('ayah_number').notNull(),
  pageNumber: integer('page_number').notNull(),
  note: text('note').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const quranDailyLogsTable = sqliteTable('quran_daily_logs', {
  dateStr: text('date_str').primaryKey(),
  pagesRead: integer('pages_read').notNull().default(0),
  goalPages: integer('goal_pages').notNull().default(2),
  completed: integer('completed').notNull().default(0),
});

export const personalGoalsTable = sqliteTable('personal_goals', {
  id: text('id').primaryKey(),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull(),
  goalType: text('goal_type').notNull(),
  targetValue: integer('target_value').notNull(),
  unitAr: text('unit_ar').notNull(),
  unitEn: text('unit_en').notNull(),
  isActive: integer('is_active').notNull().default(1),
  createdAt: text('created_at').notNull(),
});

export const goalLogsTable = sqliteTable(
  'goal_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    goalId: text('goal_id').notNull(),
    dateStr: text('date_str').notNull(),
    currentValue: integer('current_value').notNull().default(0),
    completed: integer('completed').notNull().default(0),
  },
  (table) => ({
    goalLogIdx: uniqueIndex('goal_logs_unique_idx').on(table.goalId, table.dateStr),
  })
);

export const ramadanLogsTable = sqliteTable('ramadan_logs', {
  dateStr: text('date_str').primaryKey(),
  fasted: integer('fasted').notNull().default(0),
  taraweehRakahs: integer('taraweeh_rakahs').notNull().default(0),
  quranPages: integer('quran_pages').notNull().default(0),
  suhoorDone: integer('suhoor_done').notNull().default(0),
  notes: text('notes').notNull().default(''),
});

export const favoriteInspirationsTable = sqliteTable('favorite_inspirations', {
  itemId: text('item_id').primaryKey(),
  createdAt: text('created_at').notNull(),
});

export const calendarRemindersTable = sqliteTable('calendar_reminders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  gregorianDate: text('gregorian_date').notNull(),
  notes: text('notes').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const focusSessionsTable = sqliteTable('focus_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  modeType: text('mode_type').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  completed: integer('completed').notNull().default(0),
  startedAt: text('started_at').notNull(),
  endedAt: text('ended_at').notNull(),
});

