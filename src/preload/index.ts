import { contextBridge, ipcRenderer } from 'electron';
import type { SakinahBridgeAPI, TakeoverPayload } from '@shared/types';

const api: SakinahBridgeAPI = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  getSystemTheme: () => ipcRenderer.invoke('system:theme'),
  onThemeChanged: (cb) => {
    const handler = (_evt: unknown, theme: 'dark' | 'light') => cb(theme);
    ipcRenderer.on('sakinah:theme-changed', handler);
    return () => ipcRenderer.removeListener('sakinah:theme-changed', handler);
  },
  onNavigate: (cb) => {
    const handler = (_evt: unknown, section: string) => cb(section);
    ipcRenderer.on('sakinah:navigate', handler);
    return () => ipcRenderer.removeListener('sakinah:navigate', handler);
  },
  onPrayerUpdate: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('sakinah:prayer-updated', handler);
    return () => ipcRenderer.removeListener('sakinah:prayer-updated', handler);
  },
  getAppVersion: () => ipcRenderer.invoke('system:version'),

  getActiveLocation: () => ipcRenderer.invoke('location:get-active'),
  getSavedLocations: () => ipcRenderer.invoke('location:get-saved'),
  setActiveLocation: (loc) => ipcRenderer.invoke('location:set-active', loc),
  deleteSavedLocation: (id) => ipcRenderer.invoke('location:delete', id),
  detectLocation: () => ipcRenderer.invoke('location:detect'),
  searchWorldwideCities: (q) => ipcRenderer.invoke('location:search', q),

  getDailyPrayers: (dateStr) => ipcRenderer.invoke('prayer:get-daily', dateStr),
  getMonthPrayers: (year, month) => ipcRenderer.invoke('prayer:get-month', year, month),
  getAdhanProfiles: () => ipcRenderer.invoke('audio:get-profiles'),
  getAudioDataUrl: (fileName) => ipcRenderer.invoke('audio:get-data-url', fileName),
  triggerTestTakeover: (prayerName) => ipcRenderer.invoke('takeover:trigger-test', prayerName),

  getTakeoverPayload: () => ipcRenderer.invoke('takeover:get-payload'),
  onTakeoverPayload: (cb) => {
    const handler = (_evt: unknown, payload: TakeoverPayload) => cb(payload);
    ipcRenderer.on('sakinah:takeover-payload', handler);
    return () => ipcRenderer.removeListener('sakinah:takeover-payload', handler);
  },
  respondToTakeover: (response) => ipcRenderer.invoke('takeover:respond', response),

  getPrayerLogs: (startDate, endDate) => ipcRenderer.invoke('tracker:get-logs', startDate, endDate),
  logPrayer: (entry) => ipcRenderer.invoke('tracker:log-prayer', entry),
  getQadaRecords: () => ipcRenderer.invoke('qada:get'),
  updateQada: (prayerName, deltaRemaining, deltaCompleted) =>
    ipcRenderer.invoke('qada:update', prayerName, deltaRemaining, deltaCompleted),

  getAzkarProgress: (dateStr) => ipcRenderer.invoke('azkar:get-progress', dateStr),
  updateAzkarProgress: (rec) => ipcRenderer.invoke('azkar:update-progress', rec),
  resetAzkarCategory: (dateStr, category) => ipcRenderer.invoke('azkar:reset-category', dateStr, category),

  getTasbeehItems: () => ipcRenderer.invoke('tasbeeh:get-items'),
  incrementTasbeeh: (itemId, delta) => ipcRenderer.invoke('tasbeeh:increment', itemId, delta),
  resetTasbeehToday: (itemId) => ipcRenderer.invoke('tasbeeh:reset-today', itemId),
  addCustomTasbeeh: (item) => ipcRenderer.invoke('tasbeeh:add-custom', item),
  deleteCustomTasbeeh: (itemId) => ipcRenderer.invoke('tasbeeh:delete-custom', itemId),

  getQuranMeta: () => ipcRenderer.invoke('quran:get-meta'),
  getQuranSurah: (surahNumber) => ipcRenderer.invoke('quran:get-surah', surahNumber),
  searchQuran: (query) => ipcRenderer.invoke('quran:search', query),
  getQuranProgress: () => ipcRenderer.invoke('quran:get-progress'),
  saveQuranProgress: (data) => ipcRenderer.invoke('quran:save-progress', data),
  getQuranBookmarks: () => ipcRenderer.invoke('quran:get-bookmarks'),
  addQuranBookmark: (bm) => ipcRenderer.invoke('quran:add-bookmark', bm),
  deleteQuranBookmark: (id) => ipcRenderer.invoke('quran:delete-bookmark', id),

  getPersonalGoals: () => ipcRenderer.invoke('goals:get'),
  upsertPersonalGoal: (goal) => ipcRenderer.invoke('goals:upsert', goal),
  updateGoalProgress: (goalId, value) => ipcRenderer.invoke('goals:update-progress', goalId, value),
  deletePersonalGoal: (goalId) => ipcRenderer.invoke('goals:delete', goalId),

  getRamadanLogs: () => ipcRenderer.invoke('ramadan:get-logs'),
  saveRamadanLog: (log) => ipcRenderer.invoke('ramadan:save-log', log),

  getWeeklyReport: () => ipcRenderer.invoke('stats:weekly-report'),
  getFavoriteInspirations: () => ipcRenderer.invoke('inspirations:get-favorites'),
  toggleFavoriteInspiration: (itemId) => ipcRenderer.invoke('inspirations:toggle-favorite', itemId),

  getCalendarReminders: () => ipcRenderer.invoke('calendar:get-reminders'),
  addCalendarReminder: (rem) => ipcRenderer.invoke('calendar:add-reminder', rem),
  deleteCalendarReminder: (id) => ipcRenderer.invoke('calendar:delete-reminder', id),

  logFocusSession: (session) => ipcRenderer.invoke('focus:log-session', session),
  getSchedulerStatus: () => ipcRenderer.invoke('scheduler:status'),
};

contextBridge.exposeInMainWorld('sakinah', api);

