import { devLog } from '../debug/dev-logger';

export interface WakeLockSentinelLike extends EventTarget {
  readonly released: boolean;
  release(): Promise<void>;
}

export interface ScreenWakeLockProvider {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}

type WakeLockNavigator = Navigator & {
  wakeLock?: ScreenWakeLockProvider;
};

function getBrowserProvider(): ScreenWakeLockProvider | undefined {
  if (typeof navigator === 'undefined' || typeof document === 'undefined') return undefined;
  if (!window.isSecureContext) return undefined;
  return (navigator as WakeLockNavigator).wakeLock;
}

export class ScreenWakeLockController {
  private sentinel: WakeLockSentinelLike | null = null;
  private pendingRequest: Promise<boolean> | null = null;

  constructor(
    private readonly getProvider: () => ScreenWakeLockProvider | undefined = getBrowserProvider,
  ) {}

  get isActive(): boolean {
    return Boolean(this.sentinel && !this.sentinel.released);
  }

  async request(): Promise<boolean> {
    if (this.isActive) return true;
    if (this.pendingRequest) return this.pendingRequest;

    this.pendingRequest = this.requestInternal();
    try {
      return await this.pendingRequest;
    } finally {
      this.pendingRequest = null;
    }
  }

  private async requestInternal(): Promise<boolean> {
    const provider = this.getProvider();
    if (!provider) return false;

    try {
      const sentinel = await provider.request('screen');
      if (sentinel.released) return false;
      this.sentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (this.sentinel === sentinel) this.sentinel = null;
      }, { once: true });
      return true;
    } catch (error) {
      devLog.warn('ขอป้องกันหน้าจอดับไม่สำเร็จ: เกมยังเล่นต่อได้ตามปกติ', { error });
      return false;
    }
  }

  async release(): Promise<void> {
    const current = this.sentinel;
    this.sentinel = null;
    if (!current || current.released) return;

    try {
      await current.release();
    } catch (error) {
      devLog.warn('ปล่อย Wake Lock ไม่สำเร็จ', { error });
    }
  }
}

export const screenWakeLock = new ScreenWakeLockController();
