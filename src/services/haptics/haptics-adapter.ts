export type HapticsEvent =
  | 'select-mode'
  | 'select-game'
  | 'start-game'
  | 'reveal'
  | 'countdown'
  | 'vote-result'
  | 'start-timer'
  | 'timeout'
  | 'game-end';

export type HapticsResult = 'played' | 'unsupported' | 'disabled';

export type VibrationPattern = number | number[];

export type VibrationFunction = (pattern: VibrationPattern) => boolean;

export const HAPTICS_PATTERNS: Record<HapticsEvent, VibrationPattern> = {
  'select-mode': 18,
  'select-game': 18,
  'start-game': 42,
  reveal: 16,
  countdown: 16,
  'vote-result': [70, 45, 70],
  'start-timer': 42,
  timeout: [70, 45, 70],
  'game-end': [42, 55, 42],
};

export class HapticsAdapter {
  constructor(
    private readonly getVibrate: () => VibrationFunction | undefined = () => {
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return undefined;
      return navigator.vibrate.bind(navigator) as VibrationFunction;
    },
  ) {}

  play(event: HapticsEvent, enabled = true): HapticsResult {
    if (!enabled) return 'disabled';
    const vibrate = this.getVibrate();
    if (!vibrate) return 'unsupported';

    try {
      return vibrate(HAPTICS_PATTERNS[event]) ? 'played' : 'unsupported';
    } catch {
      return 'unsupported';
    }
  }
}

export const hapticsAdapter = new HapticsAdapter();
