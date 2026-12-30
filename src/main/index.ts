import { app, BrowserWindow, Notification, nativeTheme, powerMonitor } from 'electron';
import path from 'path';
import { createSakinahDatabase, type SakinahDB } from './db/database';
import { SakinahRepository } from './db/repository';
import { PrayerScheduler } from './services/prayerScheduler';
import { QuranDataService } from './services/quranService';
import { calculateDailyPrayers } from './services/prayerCalculator';
import { TakeoverWindowManager } from './windows/takeoverWindow';
import { SakinahTrayManager } from './tray';
import { loadAdhanManifest, readAudioAsDataUrl, registerIpcHandlers } from './ipc';
import { formatTimeInTimezone, PRAYER_LABELS } from '@shared/i18n';
import type { ObligatoryPrayer, TakeoverPayload } from '@shared/types';

// Ensure Windows notifications display SAKINAH's identity properly
app.setAppUserModelId('com.sakinah.desktop');

const isDev = !app.isPackaged;
const devServerUrl = isDev && process.env.VITE_DEV_SERVER_URL ? process.env.VITE_DEV_SERVER_URL : null;

let mainWindow: BrowserWindow | null = null;
let isQuitting = false;
let hasCleanedUp = false;
let db: SakinahDB | null = null;
let repo: SakinahRepository | null = null;
let scheduler: PrayerScheduler | null = null;
let trayManager: SakinahTrayManager | null = null;
let takeoverManager: TakeoverWindowManager | null = null;

function getResourcesRoot(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'resources');
  }
  return path.join(process.cwd(), 'resources');
}

function getPreloadPath(): string {
  return path.join(__dirname, '..', 'preload', 'index.js');
}

function getDistPath(file: string): string {
  return path.join(__dirname, '..', '..', 'dist', file);
}

function applyAutoStart(enabled: boolean): void {
  try {
    if (process.platform === 'win32' && app.isPackaged) {
      app.setLoginItemSettings({
        openAtLogin: enabled,
        path: process.execPath,
        args: ['--hidden'],
      });
    }
  } catch (err) {
    console.warn('[SAKINAH] Failed updating Windows startup setting:', err);
  }
}

function showNativeNotification(title: string, body: string, onClick?: () => void): void {
  if (!Notification.isSupported()) return;
  const iconPath = path.join(getResourcesRoot(), 'icons', 'icon.png');
  const n = new Notification({
    title,
    body,
    icon: iconPath,
    silent: false,
  });
  if (onClick) {
    n.on('click', onClick);
  }
  n.show();
}

function createMainWindow(): BrowserWindow {
  const iconPath = path.join(getResourcesRoot(), 'icons', 'icon.png');
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    title: 'SAKINAH — سكينة',
    icon: iconPath,
    backgroundColor: '#0B100E',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => {
    const startHidden = process.argv.includes('--hidden');
    if (!startHidden) {
      win.show();
    }
  });

  // Closing the main window minimizes to Windows System Tray unless user clicks Exit
  win.on('close', (event) => {
    if (isQuitting || hasCleanedUp || db?.isClosed()) return;
    const minimizeToTray = repo?.getSettings().minimizeToTray ?? true;
    if (minimizeToTray) {
      event.preventDefault();
      win.hide();
    }
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  if (devServerUrl) {
    void win.loadURL(devServerUrl);
  } else {
    void win.loadFile(getDistPath('index.html'));
  }

  return win;
}

function openMainWindow(section?: string): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    mainWindow = createMainWindow();
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();

  if (section) {
    mainWindow.webContents.send('sakinah:navigate', section);
  }
}

function notifyPrayerUpdated(): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('sakinah:prayer-updated');
  }
}

async function openPrayerTakeover(prayerName: ObligatoryPrayer, isTest = false): Promise<void> {
  if (!repo || !takeoverManager) return;
  const settings = repo.getSettings();
  const location = repo.getActiveLocation();
  const now = new Date();
  const daily = calculateDailyPrayers(location, settings, now, now);

  const manifest = loadAdhanManifest(getResourcesRoot());
  let audioDataUrl: string | null = null;

  if (settings.adhanEnabled && settings.adhanMode !== 'silent') {
    let targetFile = 'adhan-short.wav';
    if (settings.adhanMode === 'full') {
      const profileId = prayerName === 'fajr' ? settings.fajrAdhanId : settings.defaultAdhanId;
      const found = manifest.find((m) => m.id === profileId) ?? manifest[0];
      if (found) targetFile = found.file;
    }
    audioDataUrl = readAudioAsDataUrl(getResourcesRoot(), targetFile);
  }

  const payload: TakeoverPayload = {
    prayerName,
    prayerTimeIso: daily.prayers[prayerName],
    dateStr: daily.dateStr,
    hijriDateAr: daily.hijriDateAr,
    hijriDateEn: daily.hijriDateEn,
    durationMinutes: settings.protectionDurationMinutes,
    // In Strict Mode test preview, use 15 seconds so user can verify Strict Mode safely without waiting 10 min
    durationSeconds:
      isTest && settings.strictPrayerMode ? 15 : settings.protectionDurationMinutes * 60,
    snoozeMinutes: settings.snoozeMinutes,
    strictMode: settings.strictPrayerMode,
    adhanEnabled: settings.adhanEnabled && settings.adhanMode !== 'silent',
    adhanMode: settings.adhanMode,
    adhanAudioUrl: audioDataUrl,
    adhanVolume: settings.adhanVolume,
    gradualVolumeIncrease: settings.gradualVolumeIncrease,
    language: settings.language,
    isTest,
  };

  takeoverManager.open(payload, settings.coverAllDisplays);
}

// Single instance lock so clicking the desktop icon focuses the running tray app
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    openMainWindow();
  });

  app.whenReady().then(async () => {
    const dbPath = path.join(app.getPath('userData'), 'sakinah.db');
    db = await createSakinahDatabase(dbPath);
    repo = new SakinahRepository(db);

    const resourcesRoot = getResourcesRoot();
    const quranService = new QuranDataService(resourcesRoot);

    takeoverManager = new TakeoverWindowManager(
      getPreloadPath(),
      devServerUrl,
      getDistPath('takeover.html')
    );

    trayManager = new SakinahTrayManager(repo, resourcesRoot, {
      onOpenMain: (section) => openMainWindow(section),
      onTogglePrayerProtection: () => {
        if (!repo) return;
        const curr = repo.getSettings();
        repo.updateSettings({ prayerProtectionEnabled: !curr.prayerProtectionEnabled });
        trayManager?.updateMenu();
        notifyPrayerUpdated();
      },
      onToggleAdhan: () => {
        if (!repo) return;
        const curr = repo.getSettings();
        repo.updateSettings({ adhanEnabled: !curr.adhanEnabled });
        trayManager?.updateMenu();
        notifyPrayerUpdated();
      },
      onTogglePauseNotifications: () => {
        if (!repo) return;
        const curr = repo.getSettings();
        const now = Date.now();
        const isPaused =
          curr.notificationsPausedUntil && new Date(curr.notificationsPausedUntil).getTime() > now;
        const nextVal = isPaused ? null : new Date(now + 60 * 60 * 1000).toISOString();
        repo.updateSettings({ notificationsPausedUntil: nextVal });
        trayManager?.updateMenu();
        notifyPrayerUpdated();
      },
      onExit: () => {
        isQuitting = true;
        app.quit();
      },
    });
    trayManager.init();

    scheduler = new PrayerScheduler(repo, {
      onPrepReminder: (evt) => {
        if (!repo) return;
        const settings = repo.getSettings();
        const lang = settings.language;
        const pLabel = PRAYER_LABELS[evt.prayerName][lang];
        const title =
          lang === 'ar'
            ? `اقترب وقت صلاة ${pLabel}`
            : `${pLabel} prayer is approaching`;
        const body =
          lang === 'ar'
            ? `تبقى ${evt.minutesBefore} دقائق على أذان ${pLabel} — استعد للوضوء والصلاة.`
            : `${evt.minutesBefore} minutes remaining until ${pLabel}. Prepare for Wudu and Salah.`;
        showNativeNotification(title, body, () => openMainWindow('prayer'));
      },
      onAdhanArrive: (evt) => {
        if (!repo) return;
        const settings = repo.getSettings();
        const lang = settings.language;
        const pLabel = PRAYER_LABELS[evt.prayerName][lang];
        trayManager?.updateMenu();
        notifyPrayerUpdated();

        if (evt.isMuted) {
          // Silent mode / meeting mode: gentle silent banner only
          showNativeNotification(
            lang === 'ar' ? `حان الآن وقت صلاة ${pLabel}` : `Time for ${pLabel} Prayer`,
            lang === 'ar' ? 'الوضع الصامت مفعل حالياً.' : 'Silent mode is currently active.',
            () => openMainWindow('prayer')
          );
          return;
        }

        if (settings.prayerProtectionEnabled) {
          void openPrayerTakeover(evt.prayerName, false);
        } else {
          showNativeNotification(
            lang === 'ar' ? `حان الآن وقت صلاة ${pLabel}` : `Time for ${pLabel} Prayer`,
            lang === 'ar'
              ? 'حي على الصلاة، حي على الفلاح — اترك ما في يدك وقم إلى صلاتك.'
              : 'Come to prayer, come to success.',
            () => openMainWindow('prayer')
          );
        }
      },
      onMissedDuringSleep: (evt) => {
        if (!repo) return;
        const settings = repo.getSettings();
        const lang = settings.language;
        const loc = repo.getActiveLocation();
        const pLabel = PRAYER_LABELS[evt.prayerName][lang];
        const pTime = formatTimeInTimezone(evt.prayerTimeIso, loc.timezone, lang);

        if (evt.policy === 'offer_takeover' && settings.prayerProtectionEnabled) {
          void openPrayerTakeover(evt.prayerName, false);
          return;
        }

        const title =
          lang === 'ar'
            ? `تذكير لطيف بوقت صلاة ${pLabel}`
            : `Gentle Reminder: ${pLabel} Prayer Time`;
        const body =
          lang === 'ar'
            ? `دخل وقت صلاة ${pLabel} (${pTime}) أثناء سكون الجهاز. إن لم تصلِّ بعد فبادر إليها بارك الله فيك.`
            : `${pLabel} time (${pTime}) passed while your PC was asleep. Please pray if you haven’t yet.`;
        showNativeNotification(title, body, () => openMainWindow('prayer'));
      },
      onScheduleUpdated: () => {
        trayManager?.updateMenu();
        notifyPrayerUpdated();
      },
    });

    registerIpcHandlers({
      repo,
      scheduler,
      quran: quranService,
      takeover: takeoverManager,
      tray: trayManager,
      resourcesRoot,
      openMainWindow,
      notifyPrayerUpdated,
      buildTakeoverPayload: openPrayerTakeover,
      applyAutoStart,
    });

    // Apply startup setting
    applyAutoStart(repo.getSettings().launchAtStartup);

    // Start independent background prayer scheduler
    scheduler.start();

    // Listen to Windows Sleep / Hibernate / Resume / Lock / Unlock events
    powerMonitor.on('suspend', () => {
      scheduler?.handleSystemSuspend();
    });
    powerMonitor.on('lock-screen', () => {
      scheduler?.handleSystemSuspend();
    });
    powerMonitor.on('resume', () => {
      scheduler?.handleSystemResume();
      trayManager?.updateMenu();
    });
    powerMonitor.on('unlock-screen', () => {
      scheduler?.handleSystemResume();
      trayManager?.updateMenu();
    });

    // Sync Windows Dark/Light Theme live
    nativeTheme.on('updated', () => {
      const mode = nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('sakinah:theme-changed', mode);
      }
    });

    mainWindow = createMainWindow();

    if (process.argv.includes('--capture-screenshots')) {
      mainWindow.show();
      mainWindow.webContents.once('did-finish-load', async () => {
        const fsMod = await import('fs');
        const outDir = path.join(process.cwd(), 'docs', 'screenshots');
        fsMod.mkdirSync(outDir, { recursive: true });
        const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
        try {
          await sleep(1800);
          const homeImg = await mainWindow!.webContents.capturePage();
          fsMod.writeFileSync(path.join(outDir, 'home-dashboard.png'), homeImg.toPNG());

          mainWindow!.webContents.send('sakinah:navigate', 'quran');
          await sleep(1200);
          const quranImg = await mainWindow!.webContents.capturePage();
          fsMod.writeFileSync(path.join(outDir, 'quran-reader.png'), quranImg.toPNG());

          mainWindow!.webContents.send('sakinah:navigate', 'tasbeeh');
          await sleep(900);
          const tasbeehImg = await mainWindow!.webContents.capturePage();
          fsMod.writeFileSync(path.join(outDir, 'digital-tasbeeh.png'), tasbeehImg.toPNG());

          mainWindow!.webContents.send('sakinah:navigate', 'prayer');
          await sleep(900);
          const prayerImg = await mainWindow!.webContents.capturePage();
          fsMod.writeFileSync(path.join(outDir, 'prayer-protection.png'), prayerImg.toPNG());

          // Also capture Fullscreen Takeover preview in a clean 1280x800 offscreen/normal window
          const takeoverSnapWin = new BrowserWindow({
            width: 1280,
            height: 800,
            frame: false,
            show: true,
            backgroundColor: '#090D0C',
            webPreferences: {
              preload: getPreloadPath(),
              contextIsolation: true,
              nodeIntegration: false,
              sandbox: true,
            },
          });
          await openPrayerTakeover('isha', true);
          const payload = takeoverManager!.getPayload();
          takeoverManager!.close();
          await takeoverSnapWin.loadFile(getDistPath('takeover.html'));
          if (payload) {
            takeoverSnapWin.webContents.send('sakinah:takeover-payload', {
              ...payload,
              adhanEnabled: false,
              adhanAudioUrl: null,
            });
          }
          await sleep(1200);
          const takeoverImg = await takeoverSnapWin.webContents.capturePage();
          fsMod.writeFileSync(path.join(outDir, 'prayer-takeover.png'), takeoverImg.toPNG());
          takeoverSnapWin.destroy();

          console.log('[SCREENSHOTS_CAPTURED] 5 screenshots saved to docs/screenshots/');
        } catch (err) {
          console.error('[SCREENSHOTS_FAIL]', err);
          process.exitCode = 1;
        } finally {
          isQuitting = true;
          setTimeout(() => {
            app.quit();
            setTimeout(() => app.exit(Number(process.exitCode ?? 0)), 400);
          }, 200);
        }
      });
    }

    if (process.argv.includes('--smoke-test')) {
      mainWindow.webContents.once('did-finish-load', async () => {
        try {
          const check = await mainWindow!.webContents.executeJavaScript(`
            (async () => {
              const hasBridge = typeof window.sakinah === 'object';
              const daily = await window.sakinah.getDailyPrayers();
              const meta = await window.sakinah.getQuranMeta();
              const status = await window.sakinah.getSchedulerStatus();
              const rootLen = document.getElementById('root')?.innerHTML?.length ?? 0;
              return {
                hasBridge,
                location: daily.locationNameEn,
                fajr: daily.prayers.fajr,
                surahs: meta.length,
                schedulerRunning: status.isRunning,
                pendingEvents: status.pendingEventsCount,
                rootLen,
              };
            })()
          `);
          console.log('[SMOKE_TEST_PASS]', JSON.stringify(check));
        } catch (err) {
          console.error('[SMOKE_TEST_FAIL]', err);
          process.exitCode = 1;
        } finally {
          isQuitting = true;
          setTimeout(() => {
            app.quit();
            setTimeout(() => app.exit(Number(process.exitCode ?? 0)), 500);
          }, 250);
        }
      });
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
    if (hasCleanedUp) return;
    hasCleanedUp = true;

    // 1. Stop scheduler & tray FIRST while DB is still open
    scheduler?.stop();
    takeoverManager?.close();
    trayManager?.destroy();

    // 2. Destroy main window before closing DB so window 'close' handlers never query closed SQLite
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.destroy();
      mainWindow = null;
    }

    // 3. Flush and close SQLite database last
    db?.close();
  });

  app.on('window-all-closed', () => {
    // Stay alive in Windows system tray unless quitting explicitly
    if (isQuitting) {
      app.quit();
    }
  });
}
