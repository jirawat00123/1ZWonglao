import { devLog } from '../debug/dev-logger';

export type SfxName = 'tap' | 'tick' | 'reveal' | 'impact' | 'start' | 'timeout' | 'celebrate';

type Tone = { frequency: number; duration: number; delay?: number; type?: OscillatorType };

const SOUND_MAP: Record<SfxName, Tone[]> = {
  tap: [{ frequency: 720, duration: 0.045 }],
  tick: [{ frequency: 980, duration: 0.04 }],
  reveal: [
    { frequency: 520, duration: 0.07 },
    { frequency: 780, duration: 0.09, delay: 0.055 },
  ],
  impact: [{ frequency: 165, duration: 0.16, type: 'triangle' }],
  start: [
    { frequency: 440, duration: 0.09 },
    { frequency: 660, duration: 0.12, delay: 0.085 },
  ],
  timeout: [
    { frequency: 260, duration: 0.13, type: 'square' },
    { frequency: 190, duration: 0.18, delay: 0.12, type: 'square' },
  ],
  celebrate: [
    { frequency: 523, duration: 0.1 },
    { frequency: 659, duration: 0.1, delay: 0.09 },
    { frequency: 784, duration: 0.16, delay: 0.18 },
  ],
};

export class SfxEngine {
  private context: AudioContext | null = null;

  async unlock(): Promise<boolean> {
    if (typeof window === 'undefined' || !('AudioContext' in window)) {
      devLog.warn('อุปกรณ์นี้ไม่รองรับ Web Audio API');
      return false;
    }

    try {
      this.context ??= new AudioContext();
      if (this.context.state !== 'running') await this.context.resume();
      return this.context.state === 'running';
    } catch (error) {
      devLog.warn('เริ่มระบบเสียงเอฟเฟกต์ไม่ได้', { error });
      return false;
    }
  }

  play(name: SfxName, volume = 0.65): void {
    if (!this.context || this.context.state !== 'running') return;
    const safeVolume = Math.max(0, Math.min(1, volume));
    if (safeVolume === 0) return;

    const now = this.context.currentTime;
    for (const tone of SOUND_MAP[name]) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const startAt = now + (tone.delay ?? 0);
      const endAt = startAt + tone.duration;

      oscillator.type = tone.type ?? 'sine';
      oscillator.frequency.setValueAtTime(tone.frequency, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, safeVolume * 0.12), startAt + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(startAt);
      oscillator.stop(endAt + 0.015);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    }
  }

  async close(): Promise<void> {
    if (!this.context) return;
    await this.context.close();
    this.context = null;
  }
}

export const sfxEngine = new SfxEngine();