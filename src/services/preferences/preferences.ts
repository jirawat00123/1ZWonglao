import { devLog } from '../debug/dev-logger';

export const PREFERENCES_KEY = '1zwonglao:preferences:v2';
export const LEGACY_PREFERENCES_KEY = '1zwonglao:preferences:v1';

export type AppPreferences = {
  soundEnabled: boolean;
  sfxVolume: number;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
};

type PreferenceStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  soundEnabled: true,
  sfxVolume: 0.65,
  hapticsEnabled: true,
  reducedMotion: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function sanitisePreferences(value: unknown): AppPreferences | null {
  if (!isRecord(value)) return null;

  const soundEnabled = value.soundEnabled ?? value.sfxEnabled;
  const { sfxVolume, hapticsEnabled } = value;
  const reducedMotion = value.reducedMotion === undefined ? false : value.reducedMotion;
  if (typeof soundEnabled !== 'boolean' || typeof hapticsEnabled !== 'boolean') return null;
  if (typeof sfxVolume !== 'number' || !Number.isFinite(sfxVolume)) return null;
  if (sfxVolume < 0 || sfxVolume > 1 || typeof reducedMotion !== 'boolean') return null;

  return { soundEnabled, sfxVolume, hapticsEnabled, reducedMotion };
}

function getBrowserStorage(): PreferenceStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch (error) {
    devLog.warn('เบราว์เซอร์ไม่อนุญาตให้เข้าถึงพื้นที่จัดเก็บค่าตั้งค่า', { error });
    return undefined;
  }
}

function parsePreferences(raw: string, sourceKey: string): AppPreferences | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    const preferences = sanitisePreferences(parsed);
    if (!preferences) devLog.warn(`ค่าตั้งค่าใน ${sourceKey} ไม่ถูกต้อง`);
    return preferences;
  } catch (error) {
    devLog.error(`อ่านค่าตั้งค่าใน ${sourceKey} ไม่สำเร็จ`, { error });
    return null;
  }
}

export function loadPreferences(storage = getBrowserStorage()): AppPreferences {
  if (!storage) return { ...DEFAULT_PREFERENCES };

  try {
    const current = storage.getItem(PREFERENCES_KEY);
    if (current !== null) {
      return parsePreferences(current, PREFERENCES_KEY) ?? { ...DEFAULT_PREFERENCES };
    }

    const legacy = storage.getItem(LEGACY_PREFERENCES_KEY);
    if (legacy === null) return { ...DEFAULT_PREFERENCES };

    const migrated = parsePreferences(legacy, LEGACY_PREFERENCES_KEY);
    if (!migrated) return { ...DEFAULT_PREFERENCES };

    if (savePreferences(migrated, storage)) {
      try {
        storage.removeItem?.(LEGACY_PREFERENCES_KEY);
      } catch (error) {
        devLog.warn('ย้ายค่าตั้งค่าเป็นเวอร์ชันใหม่แล้ว แต่ลบข้อมูลเวอร์ชันเดิมไม่สำเร็จ', { error });
      }
    }
    return migrated;
  } catch (error) {
    devLog.error('อ่านค่าตั้งค่าเสียง/Haptics/Reduced Motion ไม่สำเร็จ: กลับไปใช้ค่าเริ่มต้น', { error });
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(
  preferences: AppPreferences,
  storage = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  const valid = sanitisePreferences(preferences);
  if (!valid) {
    devLog.error('บันทึกค่าตั้งค่าไม่ได้: พบชนิดข้อมูลหรือช่วงค่าที่ไม่ถูกต้อง');
    return false;
  }

  try {
    storage.setItem(PREFERENCES_KEY, JSON.stringify(valid));
    return true;
  } catch (error) {
    devLog.error('บันทึกค่าตั้งค่าเสียง/Haptics/Reduced Motion ไม่สำเร็จ', { error });
    return false;
  }
}