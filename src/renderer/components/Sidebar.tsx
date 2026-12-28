import React from 'react';
import { clsx } from 'clsx';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Compass,
  Flame,
  Home,
  Moon,
  Settings,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp, type NavSection } from '../context/AppContext';
import { formatDurationCountdown, PRAYER_LABELS } from '@shared/i18n';

const NAV_ITEMS: Array<{
  id: NavSection;
  labelAr: string;
  labelEn: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home', icon: Home },
  { id: 'prayer', labelAr: 'الصلاة', labelEn: 'Prayer', icon: Clock },
  { id: 'azkar', labelAr: 'الأذكار', labelEn: 'Azkar', icon: Sparkles },
  { id: 'quran', labelAr: 'القرآن الكريم', labelEn: 'Quran', icon: BookOpen },
  { id: 'tasbeeh', labelAr: 'التسبيح', labelEn: 'Tasbeeh', icon: Compass },
  { id: 'calendar', labelAr: 'التقويم', labelEn: 'Calendar', icon: Calendar },
  { id: 'stats', labelAr: 'الإحصائيات', labelEn: 'Statistics', icon: BarChart3 },
  { id: 'focus', labelAr: 'وضع العبادة', labelEn: 'Focus Mode', icon: Flame },
  { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { settings, dailyPrayers, now, activeSection, setActiveSection, updateSettings } = useApp();
  const isAr = settings.language === 'ar';

  let nextPrayerText = '';
  let nextCountdown = '';
  if (dailyPrayers?.nextPrayer) {
    nextPrayerText = PRAYER_LABELS[dailyPrayers.nextPrayer][settings.language];
    const diff = new Date(dailyPrayers.prayers[dailyPrayers.nextPrayer]).getTime() - now.getTime();
    nextCountdown = formatDurationCountdown(diff, settings.language);
  }

  return (
    <aside className="w-64 shrink-0 h-full bg-surface border-e border-border flex flex-col justify-between p-4">
      <div className="space-y-5 overflow-y-auto">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0F513D] to-[#082B20] border border-gold/30 flex items-center justify-center shadow-glow shrink-0">
            <Moon className="w-5 h-5 text-[#DFBE6F]" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base tracking-wide text-primary flex items-center gap-1.5">
              <span>{isAr ? 'سكينة' : 'SAKINAH'}</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gold-soft text-gold">
                {isAr ? 'SAKINAH' : 'سكينة'}
              </span>
            </div>
            <div className="text-[11px] text-secondary truncate">
              {isAr ? 'رفيقك اليومي للصلاة والذكر' : 'Salah, Dhikr & Quran'}
            </div>
          </div>
        </div>

        {/* Compact Next Prayer Pill */}
        {dailyPrayers?.nextPrayer && (
          <div
            onClick={() => setActiveSection('prayer')}
            className="cursor-pointer rounded-xl p-3 bg-gradient-to-br from-accent/15 to-gold-soft/40 border border-border-strong hover:border-gold/50 transition"
          >
            <div className="flex items-center justify-between text-[11px] text-secondary mb-1">
              <span>{isAr ? 'الصلاة القادمة' : 'Next Prayer'}</span>
              <span className="font-semibold text-gold">{nextPrayerText}</span>
            </div>
            <div className="text-xl font-bold tabular-nums text-primary">{nextCountdown}</div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={clsx(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'text-secondary hover:text-primary hover:bg-subtle'
                )}
              >
                <Icon className={clsx('w-4 h-4 shrink-0', active ? 'text-accent-fg' : 'text-gold')} />
                <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Quick Status Controls */}
      <div className="pt-3 mt-3 border-t border-border space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() =>
              void updateSettings({ prayerProtectionEnabled: !settings.prayerProtectionEnabled })
            }
            className={clsx(
              'flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium border transition',
              settings.prayerProtectionEnabled
                ? 'bg-accent-soft text-accent border-accent/30'
                : 'bg-subtle text-muted border-border'
            )}
            title={isAr ? 'حماية وقت الصلاة' : 'Prayer Protection'}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{isAr ? 'الحماية' : 'Protect'}</span>
          </button>

          <button
            onClick={() => void updateSettings({ silentMode: !settings.silentMode })}
            className={clsx(
              'flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium border transition',
              settings.silentMode
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'bg-subtle text-secondary border-border hover:text-primary'
            )}
            title={isAr ? 'الوضع الصامت للاجتماعات' : 'Meeting Silent Mode'}
          >
            {settings.silentMode ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span>{isAr ? (settings.silentMode ? 'صامت' : 'الأذان') : settings.silentMode ? 'Muted' : 'Adhan'}</span>
          </button>
        </div>

        <button
          onClick={() => void updateSettings({ language: isAr ? 'en' : 'ar' })}
          className="w-full py-1.5 rounded-lg text-[11px] text-muted hover:text-primary hover:bg-subtle transition"
        >
          {isAr ? 'Switch to English' : 'التبديل إلى العربية'}
        </button>
      </div>
    </aside>
  );
};

