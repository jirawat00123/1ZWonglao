import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  LEGACY_PREFERENCES_KEY,
  PREFERENCES_KEY,
  loadPreferences,
  savePreferences,
  sanitisePreferences,
} from '../../src/services/preferences/preferences';

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

describe('การจำค่าตั้งค่าเสียง, Haptics และ Reduced Motion', () => {
  it('ใช้ค่าเริ่มต้นเมื่อยังไม่มีข้อมูล และปิด Reduced Motion', () => {
    expect(loadPreferences(new MemoryStorage())).toEqual(DEFAULT_PREFERENCES);
    expect(DEFAULT_PREFERENCES.reducedMotion).toBe(false);
  });

  it('บันทึกและอ่านค่าตั้งค่าเวอร์ชัน 2 ได้', () => {
    const storage = new MemoryStorage();
    const preferences = {
      soundEnabled: false,
      sfxVolume: 0.3,
      hapticsEnabled: false,
      reducedMotion: true,
    };
    expect(savePreferences(preferences, storage)).toBe(true);
    expect(storage.getItem(PREFERENCES_KEY)).not.toBeNull();
    expect(loadPreferences(storage)).toEqual(preferences);
  });

  it('ย้ายค่าจากเวอร์ชัน 1 ไปเวอร์ชัน 2 โดยรักษาค่าเสียง/Haptics และตั้ง Reduced Motion เป็นปิด', () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_PREFERENCES_KEY, JSON.stringify({
      soundEnabled: false,
      sfxVolume: 0.4,
      hapticsEnabled: false,
    }));

    expect(loadPreferences(storage)).toEqual({
      soundEnabled: false,
      sfxVolume: 0.4,
      hapticsEnabled: false,
      reducedMotion: false,
    });
    expect(storage.getItem(PREFERENCES_KEY)).not.toBeNull();
    expect(storage.getItem(LEGACY_PREFERENCES_KEY)).toBeNull();
  });

  it('ปฏิเสธระดับเสียงที่อยู่นอกช่วง 0 ถึง 1', () => {
    expect(sanitisePreferences({
      soundEnabled: true,
      sfxVolume: 2,
      hapticsEnabled: true,
      reducedMotion: false,
    })).toBeNull();
  });

  it('ปฏิเสธค่า Reduced Motion ที่ไม่ใช่ Boolean', () => {
    expect(sanitisePreferences({
      soundEnabled: true,
      sfxVolume: 0.65,
      hapticsEnabled: true,
      reducedMotion: 'yes',
    })).toBeNull();
  });

  it('กลับไปใช้ค่าเริ่มต้นเมื่อ JSON ที่บันทึกไว้เสีย', () => {
    const storage = new MemoryStorage();
    storage.setItem(PREFERENCES_KEY, '{invalid');
    expect(loadPreferences(storage)).toEqual(DEFAULT_PREFERENCES);
  });
});