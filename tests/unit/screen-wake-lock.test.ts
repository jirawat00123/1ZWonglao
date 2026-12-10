import { describe, expect, it } from 'vitest';
import {
  ScreenWakeLockController,
  type ScreenWakeLockProvider,
  type WakeLockSentinelLike,
} from '../../src/services/wake-lock/screen-wake-lock';

class FakeSentinel extends EventTarget implements WakeLockSentinelLike {
  private hasReleased = false;

  get released(): boolean {
    return this.hasReleased;
  }

  async release(): Promise<void> {
    this.hasReleased = true;
    this.dispatchEvent(new Event('release'));
  }
}

describe('Screen Wake Lock Controller', () => {
  it('รายงาน false เมื่อ Browser ไม่รองรับ Wake Lock', async () => {
    const controller = new ScreenWakeLockController(() => undefined);
    expect(await controller.request()).toBe(false);
    expect(controller.isActive).toBe(false);
  });

  it('ขอ Screen Wake Lock และปล่อยเมื่อจบการใช้งาน', async () => {
    const sentinel = new FakeSentinel();
    let requestedType: 'screen' | null = null;
    const provider: ScreenWakeLockProvider = {
      async request(type) {
        requestedType = type;
        return sentinel;
      },
    };
    const controller = new ScreenWakeLockController(() => provider);

    expect(await controller.request()).toBe(true);
    expect(requestedType).toBe('screen');
    expect(controller.isActive).toBe(true);

    await controller.release();
    expect(sentinel.released).toBe(true);
    expect(controller.isActive).toBe(false);
  });

  it('ไม่ขอ Wake Lock ซ้ำเมื่อมี Lock ทำงานอยู่', async () => {
    const sentinel = new FakeSentinel();
    let requestCount = 0;
    const provider: ScreenWakeLockProvider = {
      async request() {
        requestCount += 1;
        return sentinel;
      },
    };
    const controller = new ScreenWakeLockController(() => provider);

    expect(await controller.request()).toBe(true);
    expect(await controller.request()).toBe(true);
    expect(requestCount).toBe(1);
  });

  it('ขอ Wake Lock ใหม่ได้หลังปล่อย Lock เดิม', async () => {
    const sentinels = [new FakeSentinel(), new FakeSentinel()];
    let requestCount = 0;
    const provider: ScreenWakeLockProvider = {
      async request() {
        const sentinel = sentinels[requestCount];
        requestCount += 1;
        if (!sentinel) throw new Error('No fake sentinel');
        return sentinel;
      },
    };
    const controller = new ScreenWakeLockController(() => provider);

    expect(await controller.request()).toBe(true);
    await controller.release();
    expect(await controller.request()).toBe(true);
    expect(requestCount).toBe(2);
  });

  it('จัดการกรณี Browser ปฏิเสธคำขอโดยไม่โยน Error ให้ Gameplay', async () => {
    const provider: ScreenWakeLockProvider = {
      async request() {
        throw new Error('NotAllowedError');
      },
    };
    const controller = new ScreenWakeLockController(() => provider);

    await expect(controller.request()).resolves.toBe(false);
    expect(controller.isActive).toBe(false);
  });

  it('รวมคำขอที่กำลังรอเพื่อป้องกันการขอซ้ำ', async () => {
    const sentinel = new FakeSentinel();
    let requestCount = 0;
    let finishRequest: ((value: WakeLockSentinelLike) => void) | undefined;
    const provider: ScreenWakeLockProvider = {
      request() {
        requestCount += 1;
        return new Promise((resolve) => { finishRequest = resolve; });
      },
    };
    const controller = new ScreenWakeLockController(() => provider);

    const first = controller.request();
    const second = controller.request();
    finishRequest?.(sentinel);

    await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
    expect(requestCount).toBe(1);
  });

  it('ยกเลิกคำขอที่ค้างอยู่เมื่อ Session จบก่อน Wake Lock ตอบกลับ', async () => {
    const sentinel = new FakeSentinel();
    let finishRequest: ((value: WakeLockSentinelLike) => void) | undefined;
    const provider: ScreenWakeLockProvider = {
      request() {
        return new Promise((resolve) => { finishRequest = resolve; });
      },
    };
    const controller = new ScreenWakeLockController(() => provider);

    const pending = controller.request();
    await controller.release();
    finishRequest?.(sentinel);

    await expect(pending).resolves.toBe(false);
    expect(sentinel.released).toBe(true);
    expect(controller.isActive).toBe(false);
  });
});
