import { Menu, Tray, nativeImage } from 'electron';
import path from 'path';
import type { SakinahRepository } from './db/repository';
import { calculateDailyPrayers } from './services/prayerCalculator';
import { formatDurationCountdown, formatTimeInTimezone, PRAYER_LABELS } from '@shared/i18n';

export interface TrayCallbacks {
  onOpenMain: (section?: string) => void;
  onTogglePrayerProtection: () => void;
  onToggleAdhan: () => void;
  onTogglePauseNotifications: () => void;
  onExit: () => void;
}

export class SakinahTrayManager {
  private tray: Tray | null = null;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly repo: SakinahRepository,
    private readonly resourcesRoot: string,
    private readonly callbacks: TrayCallbacks
  ) {}

  init(): void {
    const iconPath = path.join(this.resourcesRoot, 'icons', 'tray.png');
    const icon = nativeImage.createFromPath(iconPath);
    this.tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
    this.tray.setToolTip('SAKINAH — سكينة');

    this.tray.on('double-click', () => {
      this.callbacks.onOpenMain();
    });

    this.updateMenu();
    this.refreshTimer = setInterval(() => this.updateMenu(), 30_000);
  }

  updateMenu(): void {
    if (!this.tray) return;

    const settings = this.repo.getSettings();
    const location = this.repo.getActiveLocation();
    const now = new Date();
    const daily = calculateDailyPrayers(location, settings, now, now);
    const lang = settings.language;

    let nextLabel = lang === 'ar' ? 'الصلاة القادمة: الفجر غداً' : 'Next Prayer: Tomorrow Fajr';
    let remLabel = lang === 'ar' ? 'الوقت المتبقي: —' : 'Time Remaining: —';

    if (daily.nextPrayer) {
      const pName = PRAYER_LABELS[daily.nextPrayer][lang];
      const pIso = daily.prayers[daily.nextPrayer];
      const pTimeStr = formatTimeInTimezone(pIso, location.timezone, lang);
      const diffMs = Math.max(0, new Date(pIso).getTime() - now.getTime());
      const countdown = formatDurationCountdown(diffMs, lang);
      nextLabel =
        lang === 'ar'
          ? `الصلاة القادمة: ${pName} (${pTimeStr})`
          : `Next Prayer: ${pName} (${pTimeStr})`;
      remLabel =
        lang === 'ar' ? `الوقت المتبقي: ${countdown}` : `Time Remaining: ${countdown}`;
      this.tray.setToolTip(`SAKINAH — ${pName} ${pTimeStr} (${countdown})`);
    }

    const isPaused =
      settings.notificationsPausedUntil !== null &&
      new Date(settings.notificationsPausedUntil).getTime() > now.getTime();

    const menu = Menu.buildFromTemplate([
      {
        label: lang === 'ar' ? 'فتح سكينة (SAKINAH)' : 'Open SAKINAH',
        click: () => this.callbacks.onOpenMain('home'),
      },
      { type: 'separator' },
      { label: nextLabel, enabled: false },
      { label: remLabel, enabled: false },
      { type: 'separator' },
      {
        label: lang === 'ar' ? 'حماية وقت الصلاة (ملء الشاشة)' : 'Prayer Protection Overlay',
        type: 'checkbox',
        checked: settings.prayerProtectionEnabled,
        click: () => this.callbacks.onTogglePrayerProtection(),
      },
      {
        label: lang === 'ar' ? 'تفعيل صوت الأذان' : 'Enable Adhan Audio',
        type: 'checkbox',
        checked: settings.adhanEnabled,
        click: () => this.callbacks.onToggleAdhan(),
      },
      {
        label: isPaused
          ? lang === 'ar'
            ? 'استئناف التنبيهات'
            : 'Resume Notifications'
          : lang === 'ar'
            ? 'إيقاف التنبيهات مؤقتاً (ساعة)'
            : 'Pause Notifications (1 hour)',
        click: () => this.callbacks.onTogglePauseNotifications(),
      },
      { type: 'separator' },
      {
        label: lang === 'ar' ? 'الإعدادات' : 'Settings',
        click: () => this.callbacks.onOpenMain('settings'),
      },
      {
        label: lang === 'ar' ? 'إنهاء سكينة' : 'Exit SAKINAH',
        click: () => this.callbacks.onExit(),
      },
    ]);

    this.tray.setContextMenu(menu);
  }

  destroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.tray?.destroy();
    this.tray = null;
  }
}

