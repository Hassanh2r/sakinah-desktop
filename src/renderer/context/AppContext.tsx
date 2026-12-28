import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS } from '@shared/defaults';
import { DEFAULT_EGYPT_LOCATION } from '@shared/data/egyptLocations';
import type {
  AppSettings,
  DailyPrayerTimes,
  LocationRecord,
  PrayerLogEntry,
} from '@shared/types';
import { getLocalDateStr } from '@shared/i18n';

export type NavSection =
  | 'home'
  | 'prayer'
  | 'azkar'
  | 'quran'
  | 'tasbeeh'
  | 'calendar'
  | 'stats'
  | 'focus'
  | 'settings';

interface AppContextValue {
  settings: AppSettings;
  location: LocationRecord;
  dailyPrayers: DailyPrayerTimes | null;
  todayLogs: PrayerLogEntry[];
  activeSection: NavSection;
  azkarInitialCategory: string | null;
  now: Date;
  resolvedTheme: 'dark' | 'light';
  setActiveSection: (s: NavSection) => void;
  navigateToAzkarCategory: (cat: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [location, setLocation] = useState<LocationRecord>(DEFAULT_EGYPT_LOCATION);
  const [dailyPrayers, setDailyPrayers] = useState<DailyPrayerTimes | null>(null);
  const [todayLogs, setTodayLogs] = useState<PrayerLogEntry[]>([]);
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [azkarInitialCategory, setAzkarInitialCategory] = useState<string | null>(null);
  const [systemTheme, setSystemTheme] = useState<'dark' | 'light'>('dark');
  const [now, setNow] = useState<Date>(() => new Date());

  const resolvedTheme: 'dark' | 'light' =
    settings.theme === 'system' ? systemTheme : settings.theme;

  const refreshAll = useCallback(async () => {
    if (!window.sakinah) return;
    const [s, loc, daily, sysTheme] = await Promise.all([
      window.sakinah.getSettings(),
      window.sakinah.getActiveLocation(),
      window.sakinah.getDailyPrayers(),
      window.sakinah.getSystemTheme(),
    ]);
    setSettings(s);
    setLocation(loc);
    setDailyPrayers(daily);
    setSystemTheme(sysTheme);

    const todayStr = daily?.dateStr ?? getLocalDateStr(new Date(), loc.timezone);
    const logs = await window.sakinah.getPrayerLogs(todayStr, todayStr);
    setTodayLogs(logs);
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // Live 1-second clock for smooth countdowns
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Subscribe to main-process push events (theme, tray navigation, schedule updates)
  useEffect(() => {
    if (!window.sakinah) return;
    const unsubTheme = window.sakinah.onThemeChanged((t) => setSystemTheme(t));
    const unsubPrayer = window.sakinah.onPrayerUpdate(() => {
      void refreshAll();
    });
    const unsubNav = window.sakinah.onNavigate((target) => {
      if (target.startsWith('azkar:')) {
        setAzkarInitialCategory(target.split(':')[1]);
        setActiveSection('azkar');
      } else {
        setActiveSection(target as NavSection);
      }
    });
    return () => {
      unsubTheme();
      unsubPrayer();
      unsubNav();
    };
  }, [refreshAll]);

  // Apply RTL/LTR, Dark/Light class, and Accent Color to root HTML element
  useEffect(() => {
    const root = document.documentElement;
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    root.lang = settings.language;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.setAttribute('data-accent', settings.accentColor);
  }, [settings.language, resolvedTheme, settings.accentColor]);

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>) => {
      if (!window.sakinah) return;
      const updated = await window.sakinah.updateSettings(partial);
      setSettings(updated);
      const daily = await window.sakinah.getDailyPrayers();
      setDailyPrayers(daily);
    },
    []
  );

  const navigateToAzkarCategory = useCallback((cat: string) => {
    setAzkarInitialCategory(cat);
    setActiveSection('azkar');
  }, []);

  return (
    <AppContext.Provider
      value={{
        settings,
        location,
        dailyPrayers,
        todayLogs,
        activeSection,
        azkarInitialCategory,
        now,
        resolvedTheme,
        setActiveSection,
        navigateToAzkarCategory,
        updateSettings,
        refreshAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

