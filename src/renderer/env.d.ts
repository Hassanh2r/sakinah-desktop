/// <reference types="vite/client" />
import type { SakinahBridgeAPI } from '@shared/types';

declare global {
  interface Window {
    sakinah: SakinahBridgeAPI;
  }
}

export {};

