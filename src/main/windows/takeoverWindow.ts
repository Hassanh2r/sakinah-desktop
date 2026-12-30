import { BrowserWindow, screen } from 'electron';
import type { TakeoverPayload } from '@shared/types';

export class TakeoverWindowManager {
  private windows: BrowserWindow[] = [];
  private currentPayload: TakeoverPayload | null = null;
  private allowClose = false;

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
    this.allowClose = false;

    const isStrict = Boolean(payload.strictMode);
    // In Strict Mode, always cover all connected displays so user cannot switch to another screen
    const displays =
      coverAllDisplays || isStrict ? screen.getAllDisplays() : [screen.getPrimaryDisplay()];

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
        kiosk: isStrict,
        alwaysOnTop: true,
        resizable: false,
        movable: false,
        minimizable: !isStrict,
        closable: !isStrict,
        skipTaskbar: isStrict,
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

      win.setAlwaysOnTop(true, 'screen-saver');
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

      if (isStrict) {
        // Prevent Alt+F4 / Ctrl+W / Ctrl+Q / Esc / F11 from closing or leaving strict prayer screen
        win.on('close', (event) => {
          if (!this.allowClose) {
            event.preventDefault();
          }
        });

        win.on('blur', () => {
          if (!this.allowClose && !win.isDestroyed()) {
            win.setAlwaysOnTop(true, 'screen-saver');
            if (isPrimary) {
              win.focus();
            }
          }
        });

        win.webContents.on('before-input-event', (event, input) => {
          const key = input.key.toLowerCase();
          const isCloseShortcut =
            (input.alt && key === 'f4') ||
            (input.control && (key === 'w' || key === 'q')) ||
            key === 'f11' ||
            key === 'escape';
          if (isCloseShortcut && !this.allowClose) {
            event.preventDefault();
          }
        });
      }

      const effectivePayload: TakeoverPayload = isPrimary
        ? payload
        : { ...payload, adhanEnabled: false, adhanAudioUrl: null }; // Only primary display plays audio

      win.once('ready-to-show', () => {
        win.show();
        if (isPrimary) {
          win.focus();
        }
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
    this.allowClose = true;
    const toClose = [...this.windows];
    this.windows = [];
    this.currentPayload = null;
    for (const w of toClose) {
      if (!w.isDestroyed()) {
        w.setKiosk(false);
        w.setClosable(true);
        w.destroy();
      }
    }
  }
}
