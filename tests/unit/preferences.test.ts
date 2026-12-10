import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_KEY,
  loadPreferences,
  savePreferences,
  sanitisePreferences,
} from '../../src/services/preferences/preferences';

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

describe('การจำค่าตั้งค่า SFX และ Haptics', () => {
  it('ใช้ค่าเริ่มต้นเมื่อยังไม่มีข้อมูล', () => {
    expect(loadPreferences(new MemoryStorage())).toEqual(DEFAULT_PREFERENCES);
  });

  it('บันทึกและอ่านค่าตั้งค่าได้', () => {
    const storage = new MemoryStorage();
    const preferences = { sfxEnabled: false, sfxVolume: 0.3, hapticsEnabled: false };
    expect(savePreferences(preferences, storage)).toBe(true);
    expect(storage.getItem(PREFERENCES_KEY)).not.toBeNull();
    expect(loadPreferences(storage)).toEqual(preferences);
  });

  it('ปฏิเสธระดับเสียงที่อยู่นอกช่วง 0 ถึง 1', () => {
    expect(sanitisePreferences({ sfxEnabled: true, sfxVolume: 2, hapticsEnabled: true })).toBeNull();
  });

  it('กลับไปใช้ค่าเริ่มต้นเมื่อ JSON ที่บันทึกไว้เสีย', () => {
    const storage = new MemoryStorage();
    storage.setItem(PREFERENCES_KEY, '{invalid');
    expect(loadPreferences(storage)).toEqual(DEFAULT_PREFERENCES);
  });
});