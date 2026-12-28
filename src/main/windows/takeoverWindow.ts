import { BrowserWindow, screen } from 'electron';
import path from 'path';
import type { TakeoverPayload } from '@shared/types';

export class TakeoverWindowManager {
  private windows: BrowserWindow[] = [];
  private currentPayload: TakeoverPayload | null = null;

  constructor(
    private readonly preloadPath: string,
    private readonly devServerUrl: string | null,
    private readonly distHtmlPath: string
  ) {}

  getPayload(): TakeoverPayload | null {
    return this.currentPayload;
  }

  open(payload: TakeoverPayload, coverAllDisplays = false): void {
    this.close();
    this.currentPayload = payload;

    const displays = coverAllDisplays ? screen.getAllDisplays() : [screen.getPrimaryDisplay()];

    for (let i = 0; i < displays.length; i++) {
      const display = displays[i];
      const isPrimary = i === 0;

      const win = new BrowserWindow({
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height,
        frame: false,
        fullscreen: true,
        alwaysOnTop: true,
        resizable: false,
        movable: false,
        minimizable: true, // Never trap user; Task Manager & Windows keys remain accessible
        closable: true,
        skipTaskbar: false,
        backgroundColor: '#090D0C',
        show: false,
        webPreferences: {
          preload: this.preloadPath,
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
          autoplayPolicy: 'no-user-gesture-required',
        },
      });

      // Keep visible above regular apps without disabling Windows security/Task Manager
      win.setAlwaysOnTop(true, 'screen-saver');
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

      const effectivePayload: TakeoverPayload = isPrimary
        ? payload
        : { ...payload, adhanEnabled: false, adhanAudioUrl: null }; // Only primary display plays audio

      win.once('ready-to-show', () => {
        win.show();
        win.focus();
        win.webContents.send('sakinah:takeover-payload', effectivePayload);
      });

      win.on('closed', () => {
        this.windows = this.windows.filter((w) => w !== win);
        if (this.windows.length === 0) {
          this.currentPayload = null;
        }
      });

      if (this.devServerUrl) {
        void win.loadURL(`${this.devServerUrl}/takeover.html`);
      } else {
        void win.loadFile(this.distHtmlPath);
      }

      this.windows.push(win);
    }
  }

  close(): void {
    const toClose = [...this.windows];
    this.windows = [];
    this.currentPayload = null;
    for (const w of toClose) {
      if (!w.isDestroyed()) {
        w.destroy();
      }
    }
  }
}

