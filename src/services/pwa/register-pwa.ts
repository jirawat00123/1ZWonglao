import { registerSW } from 'virtual:pwa-register';
import { devLog } from '../debug/dev-logger';

let updateServiceWorker: ((reloadPage?: boolean) => Promise<void>) | undefined;

export function registerPwa(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  updateServiceWorker = registerSW({
    immediate: true,
    onOfflineReady() {
      devLog.info('แอปแคชทรัพยากรพื้นฐานพร้อมใช้งาน Offline แล้ว');
      window.dispatchEvent(new Event('zwonglao:offline-ready'));
    },
    onNeedRefresh() {
      devLog.info('มีเวอร์ชันใหม่พร้อมอัปเดต รอให้ผู้เล่นยืนยัน');
      window.dispatchEvent(new Event('zwonglao:update-ready'));
    },
    onRegisterError(error) {
      devLog.error('ลงทะเบียน Service Worker ไม่สำเร็จ', { error });
    },
  });
}

export async function applyPwaUpdate(): Promise<void> {
  if (!updateServiceWorker) return;
  await updateServiceWorker(true);
}