export type Language = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light' | 'system';
export type AccentColor = 'emerald' | 'gold' | 'teal' | 'sapphire';

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type ObligatoryPrayer = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type CalculationMethodId =
  | 'Egyptian'
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'NorthAmerica'
  | 'Karachi'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Turkey'
  | 'Tehran'
  | 'MoonsightingCommittee'
  | 'Custom';

export type AsrMadhab = 'Shafi' | 'Hanafi';
export type HighLatitudeRuleId = 'MiddleOfTheNight' | 'SeventhOfTheNight' | 'TwilightAngle';

export type MissedEventPolicy =
  | 'gentle_notification'
  | 'skip_audio_remind'
  | 'offer_takeover'
  | 'silent';

export type AdhanPlaybackMode = 'full' | 'short' | 'silent';

export interface PrayerAdjustments {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface MuteSchedule {
  enabled: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}

export interface LocationRecord {
  id: string;
  nameAr: string;
  nameEn: string;
  countryCode: string;
  countryNameAr: string;
  countryNameEn: string;
  governorateAr?: string;
  governorateEn?: string;
  cityAr: string;
  cityEn: string;
  districtAr?: string;
  districtEn?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source: 'egypt_db' | 'world_db' | 'gps_ip' | 'manual_coords';
  isActive: boolean;
}

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
  accentColor: AccentColor;
  // Prayer calculation
  calculationMethod: CalculationMethodId;
  asrMadhab: AsrMadhab;
  highLatitudeRule: HighLatitudeRuleId;
  customFajrAngle: number;
  customIshaAngle: number;
  adjustments: PrayerAdjustments;
  hijriOffset: number;
  // Prayer Protection & Takeover
  prayerProtectionEnabled: boolean;
  strictPrayerMode: boolean;
  protectionDurationMinutes: number; // 5, 10, 15, 20, 30 or custom
  snoozeMinutes: number;
  coverAllDisplays: boolean;
  prepReminderEnabled: boolean;
  prepReminderMinutes: number; // 5-10 min before Adhan
  missedEventPolicy: MissedEventPolicy;
  // Smart Adhan
  adhanEnabled: boolean;
  adhanMode: AdhanPlaybackMode;
  defaultAdhanId: string;
  fajrAdhanId: string;
  adhanVolume: number; // 0 to 100
  gradualVolumeIncrease: boolean;
  silentMode: boolean; // Meetings / presentations toggle
  muteSchedule: MuteSchedule;
  // Azkar & Reminders
  morningAzkarReminder: boolean;
  eveningAzkarReminder: boolean;
  eveningAzkarHour: number;
  sleepAzkarReminder: boolean;
  sleepAzkarTime: string; // HH:mm
  wakeupAzkarReminder: boolean;
  wakeupAzkarTime: string; // HH:mm
  // Quran
  dailyQuranGoalPages: number;
  quranReminderEnabled: boolean;
  quranFontSize: number;
  quranTheme: 'obsidian' | 'parchment' | 'sepia' | 'emerald';
  showTafsir: boolean;
  showTranslation: boolean;
  // Privacy & Windows
  privateMode: boolean;
  launchAtStartup: boolean;
  minimizeToTray: boolean;
  ramadanModeEnabled: boolean;
  suhoorReminderMinutesBeforeFajr: number;
  iftarReminderMinutesBeforeMaghrib: number;
  notificationsPausedUntil: string | null;
}

export interface DailyPrayerTimes {
  dateStr: string; // YYYY-MM-DD in location/local calendar
  hijriDateAr: string;
  hijriDateEn: string;
  hijriDay: number;
  hijriMonth: number;
  hijriYear: number;
  locationNameAr: string;
  locationNameEn: string;
  calculationMethod: CalculationMethodId;
  timezone: string;
  prayers: Record<PrayerName, string>; // ISO timestamps
  nextPrayer: ObligatoryPrayer | null;
  currentPrayer: PrayerName | null;
}

export type PrayerCompletionStatus =
  | 'prayed'
  | 'praying_now'
  | 'delayed'
  | 'missed'
  | 'qada_done';

export interface PrayerLogEntry {
  dateStr: string;
  prayerName: ObligatoryPrayer;
  status: PrayerCompletionStatus;
  onTime: boolean;
  prayedAt: string | null;
  notes?: string | null;
}

export interface QadaRecord {
  prayerName: ObligatoryPrayer;
  remainingCount: number;
  completedCount: number;
  updatedAt: string;
}

export type AzkarCategory =
  | 'morning'
  | 'evening'
  | 'after_prayer'
  | 'sleep'
  | 'wakeup'
  | 'general';

export interface AzkarItem {
  id: string;
  category: AzkarCategory;
  titleAr?: string;
  titleEn?: string;
  textAr: string;
  translationEn: string;
  transliteration?: string;
  repeatCount: number;
  sourceAr: string;
  sourceEn: string;
  gradeAr: string;
  gradeEn: string;
  contentType: 'quran' | 'hadith' | 'dua';
  virtueAr?: string;
  virtueEn?: string;
}

export interface AzkarProgressRecord {
  dateStr: string;
  category: AzkarCategory;
  dhikrId: string;
  currentCount: number;
  targetCount: number;
  completed: boolean;
}

export interface TasbeehItem {
  id: string;
  textAr: string;
  textEn: string;
  transliteration: string;
  targetCount: number;
  isCustom: boolean;
  todayCount: number;
  totalCount: number;
}

export interface QuranSurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: 'Meccan' | 'Medinan';
  numberOfAyahs: number;
  startPage: number;
  endPage: number;
  juzStart: number;
}

export interface QuranAyah {
  number: number;
  numberInSurah: number;
  text: string;
  tafsir: string;
  translation: string;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean;
}

export interface QuranSurahData {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  ayahs: QuranAyah[];
}

export interface QuranBookmark {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  pageNumber: number;
  note: string;
  createdAt: string;
}

export interface QuranProgress {
  surahNumber: number;
  ayahNumber: number;
  pageNumber: number;
  updatedAt: string;
  todayPagesRead: number;
  dailyGoalPages: number;
  streakDays: number;
  completedSurahs: number[];
}

export interface PersonalGoal {
  id: string;
  titleAr: string;
  titleEn: string;
  goalType: 'prayers' | 'quran' | 'morning_azkar' | 'evening_azkar' | 'istighfar' | 'salawat' | 'custom';
  targetValue: number;
  unitAr: string;
  unitEn: string;
  isActive: boolean;
  todayValue: number;
  completedToday: boolean;
}

export interface RamadanDayLog {
  dateStr: string;
  fasted: boolean;
  taraweehRakahs: number;
  quranPages: number;
  suhoorDone: boolean;
  notes: string;
}

export interface DailyInspiration {
  id: string;
  type: 'quran' | 'hadith' | 'reflection';
  arabic: string;
  english: string;
  sourceAr: string;
  sourceEn: string;
  gradeAr?: string;
  gradeEn?: string;
  reflectionAr: string;
  reflectionEn: string;
}

export interface CustomCalendarReminder {
  id: number;
  title: string;
  gregorianDate: string;
  notes: string;
  createdAt: string;
}

export interface TakeoverPayload {
  prayerName: ObligatoryPrayer;
  prayerTimeIso: string;
  dateStr: string;
  hijriDateAr: string;
  hijriDateEn: string;
  durationMinutes: number;
  durationSeconds?: number;
  snoozeMinutes: number;
  strictMode: boolean;
  adhanEnabled: boolean;
  adhanMode: AdhanPlaybackMode;
  adhanAudioUrl: string | null;
  adhanVolume: number;
  gradualVolumeIncrease: boolean;
  language: Language;
  isTest?: boolean;
}

export interface AdhanProfile {
  id: string;
  file: string;
  nameAr: string;
  nameEn: string;
  isFajr: boolean;
  sourceName: string;
}

export interface WeeklyReportSummary {
  weekStart: string;
  weekEnd: string;
  prayersCompleted: number;
  prayersTotal: number;
  prayerConsistencyPct: number;
  previousWeekPct: number;
  improvementDelta: number;
  azkarCompletedSessions: number;
  quranPagesRead: number;
  tasbeehTotal: number;
  goalsCompletedCount: number;
  dailyBreakdown: Array<{
    dateStr: string;
    labelAr: string;
    labelEn: string;
    prayedCount: number;
    onTimeCount: number;
  }>;
  monthlyHeatmap: Array<{
    dateStr: string;
    count: number; // 0..5
  }>;
  currentStreak: number;
  bestStreak: number;
}

export interface SakinahBridgeAPI {
  // Settings & System
  getSettings: () => Promise<AppSettings>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  getSystemTheme: () => Promise<'dark' | 'light'>;
  onThemeChanged: (cb: (theme: 'dark' | 'light') => void) => () => void;
  onNavigate: (cb: (section: string) => void) => () => void;
  onPrayerUpdate: (cb: () => void) => () => void;
  getAppVersion: () => Promise<string>;
  // Location & Prayer Engine
  getActiveLocation: () => Promise<LocationRecord>;
  getSavedLocations: () => Promise<LocationRecord[]>;
  setActiveLocation: (loc: Omit<LocationRecord, 'isActive'>) => Promise<LocationRecord>;
  deleteSavedLocation: (id: string) => Promise<void>;
  detectLocation: () => Promise<LocationRecord | null>;
  searchWorldwideCities: (query: string) => Promise<LocationRecord[]>;
  getDailyPrayers: (dateStr?: string) => Promise<DailyPrayerTimes>;
  getMonthPrayers: (year: number, month: number) => Promise<DailyPrayerTimes[]>;
  getAdhanProfiles: () => Promise<AdhanProfile[]>;
  getAudioDataUrl: (fileName: string) => Promise<string | null>;
  triggerTestTakeover: (prayerName: ObligatoryPrayer) => Promise<void>;
  // Takeover Controls
  getTakeoverPayload: () => Promise<TakeoverPayload | null>;
  onTakeoverPayload: (cb: (payload: TakeoverPayload) => void) => () => void;
  respondToTakeover: (response: {
    dateStr: string;
    prayerName: ObligatoryPrayer;
    action: 'prayed' | 'praying_now' | 'snooze' | 'emergency_exit';
    openAfterPrayerAzkar?: boolean;
  }) => Promise<void>;
  // Prayer Tracker & Qada
  getPrayerLogs: (startDate: string, endDate: string) => Promise<PrayerLogEntry[]>;
  logPrayer: (entry: PrayerLogEntry) => Promise<void>;
  getQadaRecords: () => Promise<QadaRecord[]>;
  updateQada: (prayerName: ObligatoryPrayer, deltaRemaining: number, deltaCompleted: number) => Promise<QadaRecord[]>;
  // Azkar
  getAzkarProgress: (dateStr: string) => Promise<AzkarProgressRecord[]>;
  updateAzkarProgress: (rec: AzkarProgressRecord) => Promise<void>;
  resetAzkarCategory: (dateStr: string, category: AzkarCategory) => Promise<void>;
  // Tasbeeh
  getTasbeehItems: () => Promise<TasbeehItem[]>;
  incrementTasbeeh: (itemId: string, delta: number) => Promise<TasbeehItem[]>;
  resetTasbeehToday: (itemId: string) => Promise<TasbeehItem[]>;
  addCustomTasbeeh: (item: { textAr: string; textEn: string; targetCount: number }) => Promise<TasbeehItem[]>;
  deleteCustomTasbeeh: (itemId: string) => Promise<TasbeehItem[]>;
  // Quran
  getQuranMeta: () => Promise<QuranSurahMeta[]>;
  getQuranSurah: (surahNumber: number) => Promise<QuranSurahData>;
  searchQuran: (query: string) => Promise<Array<{ surah: number; ayah: number; page: number; text: string; surahName: string }>>;
  getQuranProgress: () => Promise<QuranProgress>;
  saveQuranProgress: (data: { surahNumber: number; ayahNumber: number; pageNumber: number; pagesDelta?: number; completedSurah?: number }) => Promise<QuranProgress>;
  getQuranBookmarks: () => Promise<QuranBookmark[]>;
  addQuranBookmark: (bm: { surahNumber: number; ayahNumber: number; pageNumber: number; note: string }) => Promise<QuranBookmark[]>;
  deleteQuranBookmark: (id: number) => Promise<QuranBookmark[]>;
  // Goals, Ramadan, Calendar, Stats, Inspirations
  getPersonalGoals: () => Promise<PersonalGoal[]>;
  upsertPersonalGoal: (goal: Partial<PersonalGoal> & { titleAr: string; titleEn: string; targetValue: number }) => Promise<PersonalGoal[]>;
  updateGoalProgress: (goalId: string, value: number) => Promise<PersonalGoal[]>;
  deletePersonalGoal: (goalId: string) => Promise<PersonalGoal[]>;
  getRamadanLogs: () => Promise<RamadanDayLog[]>;
  saveRamadanLog: (log: RamadanDayLog) => Promise<RamadanDayLog[]>;
  getWeeklyReport: () => Promise<WeeklyReportSummary>;
  getFavoriteInspirations: () => Promise<string[]>;
  toggleFavoriteInspiration: (itemId: string) => Promise<string[]>;
  getCalendarReminders: () => Promise<CustomCalendarReminder[]>;
  addCalendarReminder: (rem: { title: string; gregorianDate: string; notes: string }) => Promise<CustomCalendarReminder[]>;
  deleteCalendarReminder: (id: number) => Promise<CustomCalendarReminder[]>;
  logFocusSession: (session: { modeType: string; durationMinutes: number; completed: boolean }) => Promise<void>;
  getSchedulerStatus: () => Promise<{
    isRunning: boolean;
    lastTickAt: string | null;
    lastWakeReconcileAt: string | null;
    pendingEventsCount: number;
    timezone: string;
  }>;
}

