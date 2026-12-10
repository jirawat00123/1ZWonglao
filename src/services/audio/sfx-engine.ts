import { devLog } from '../debug/dev-logger';

export type SfxName = 'tap' | 'tick' | 'reveal' | 'impact' | 'start' | 'timeout' | 'celebrate';

export const SFX_EVENT_SOUND_MAP = {
  selection: 'tap',
  cardOpened: 'reveal',
  voteCountdown: 'tick',
  voteResult: 'impact',
  challengeTimerStarted: 'start',
  challengeTimeout: 'timeout',
  gameEnded: 'celebrate',
} as const satisfies Record<string, SfxName>;

type Tone = { frequency: number; duration: number; delay?: number; type?: OscillatorType; level?: number };

const SOUND_MAP: Record<SfxName, Tone[]> = {
  tap: [{ frequency: 820, duration: 0.035, level: 0.75 }],
  tick: [{ frequency: 1040, duration: 0.035, level: 0.7 }],
  reveal: [
    { frequency: 480, duration: 0.065, level: 0.8 },
    { frequency: 760, duration: 0.085, delay: 0.045, level: 0.9 },
  ],
  impact: [{ frequency: 145, duration: 0.18, type: 'triangle', level: 0.95 }],
  start: [
    { frequency: 392, duration: 0.08, level: 0.8 },
    { frequency: 587, duration: 0.11, delay: 0.07, level: 0.95 },
  ],
  timeout: [
    { frequency: 246, duration: 0.12, type: 'square', level: 0.8 },
    { frequency: 164, duration: 0.16, delay: 0.11, type: 'square', level: 0.9 },
  ],
  celebrate: [
    { frequency: 523, duration: 0.085, level: 0.75 },
    { frequency: 659, duration: 0.09, delay: 0.075, level: 0.85 },
    { frequency: 784, duration: 0.13, delay: 0.15, level: 0.95 },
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
    const context = this.context;
    if (context?.state !== 'running') return;

    const safeVolume = Math.max(0, Math.min(1, volume));
    if (safeVolume === 0) return;

    const now = context.currentTime;
    try {
      for (const tone of SOUND_MAP[name]) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const startAt = now + (tone.delay ?? 0);
        const endAt = startAt + tone.duration;
        const peakGain = Math.max(0.0001, safeVolume * 0.1 * (tone.level ?? 1));
        const attackEnd = startAt + Math.min(0.008, tone.duration / 3);

        oscillator.type = tone.type ?? 'sine';
        oscillator.frequency.setValueAtTime(tone.frequency, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(peakGain, attackEnd);
        gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startAt);
        oscillator.stop(endAt + 0.015);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
      }
    } catch (error) {
      devLog.warn('เล่นเสียงเอฟเฟกต์ไม่สำเร็จ: เกมยังเล่นต่อได้ตามปกติ', { name, error });
    }
  }

  async close(): Promise<void> {
    await this.context?.close();
    this.context = null;
  }
}

export const sfxEngine = new SfxEngine();
