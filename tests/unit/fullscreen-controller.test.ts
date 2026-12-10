import { describe, expect, it } from 'vitest';
import {
  FullscreenController,
  type FullscreenDocumentLike,
} from '../../src/services/fullscreen/fullscreen-controller';

function createDocument(overrides: Partial<FullscreenDocumentLike> = {}) {
  let active = false;
  const doc: FullscreenDocumentLike = {
    fullscreenEnabled: true,
    get fullscreenElement() { return active ? {} : null; },
    documentElement: {
      async requestFullscreen() { active = true; },
    },
    async exitFullscreen() { active = false; },
    ...overrides,
  };
  return doc;
}

describe('Fullscreen Controller', () => {
  it('เข้า Fullscreen ได้เมื่อ Browser รองรับ', async () => {
    const controller = new FullscreenController(() => createDocument());
    expect(await controller.enter()).toBe('entered');
  });

  it('ไม่ร้องขอซ้ำเมื่อ Fullscreen ทำงานอยู่แล้ว', async () => {
    let calls = 0;
    const doc = createDocument({
      get fullscreenElement() { return {}; },
      documentElement: { async requestFullscreen() { calls += 1; } },
    });
    const controller = new FullscreenController(() => doc);

    expect(await controller.enter()).toBe('already-active');
    expect(calls).toBe(0);
  });

  it('คืน Unsupported เมื่อ Browser ไม่รองรับ Fullscreen', async () => {
    const doc = createDocument({
      fullscreenEnabled: false,
      documentElement: {},
    });
    const controller = new FullscreenController(() => doc);
    expect(await controller.enter()).toBe('unsupported');
  });

  it('คืน Rejected เมื่อ Browser ปฏิเสธ Fullscreen', async () => {
    const doc = createDocument({
      documentElement: {
        async requestFullscreen() { throw new Error('NotAllowedError'); },
      },
    });
    const controller = new FullscreenController(() => doc);
    expect(await controller.enter()).toBe('rejected');
  });

  it('ออกจาก Fullscreen ได้เมื่อกำลังทำงาน', async () => {
    let active = true;
    const doc: FullscreenDocumentLike = {
      fullscreenEnabled: true,
      get fullscreenElement() { return active ? {} : null; },
      documentElement: {},
      async exitFullscreen() { active = false; },
    };
    const controller = new FullscreenController(() => doc);
    expect(await controller.exit()).toBe('exited');
    expect(await controller.exit()).toBe('already-inactive');
  });

  it('จัดการกรณี Browser ปฏิเสธการออก Fullscreen', async () => {
    const doc: FullscreenDocumentLike = {
      fullscreenEnabled: true,
      fullscreenElement: {},
      documentElement: {},
      async exitFullscreen() { throw new Error('Denied'); },
    };
    const controller = new FullscreenController(() => doc);
    expect(await controller.exit()).toBe('rejected');
  });
});
