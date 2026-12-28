import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { HomePage } from './pages/HomePage';
import { PrayerPage } from './pages/PrayerPage';
import { AzkarPage } from './pages/AzkarPage';
import { QuranPage } from './pages/QuranPage';
import { TasbeehPage } from './pages/TasbeehPage';
import { CalendarPage } from './pages/CalendarPage';
import { StatsPage } from './pages/StatsPage';
import { FocusPage } from './pages/FocusPage';
import { SettingsPage } from './pages/SettingsPage';

const MainShell: React.FC = () => {
  const { activeSection } = useApp();

  const renderSection = () => {
    switch (activeSection) {
      case 'home':
        return <HomePage />;
      case 'prayer':
        return <PrayerPage />;
      case 'azkar':
        return <AzkarPage />;
      case 'quran':
        return <QuranPage />;
      case 'tasbeeh':
        return <TasbeehPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'stats':
        return <StatsPage />;
      case 'focus':
        return <FocusPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="h-screen w-screen flex bg-canvas text-primary overflow-hidden">
      <Sidebar />
      <main className="flex-1 h-full overflow-y-auto px-6 py-6 md:px-8">
        <div className="max-w-7xl mx-auto">{renderSection()}</div>
      </main>
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <MainShell />
  </AppProvider>
);

