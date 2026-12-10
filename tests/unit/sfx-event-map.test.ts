import { describe, expect, it } from 'vitest';
import { SFX_EVENT_SOUND_MAP } from '../../src/services/audio/sfx-engine';

describe('SFX Event Mapping', () => {
  it('แมปเหตุการณ์ทั้ง 7 กลุ่มตาม Product Specification', () => {
    expect(SFX_EVENT_SOUND_MAP).toEqual({
      selection: 'tap',
      cardOpened: 'reveal',
      voteCountdown: 'tick',
      voteResult: 'impact',
      challengeTimerStarted: 'start',
      challengeTimeout: 'timeout',
      gameEnded: 'celebrate',
    });
    expect(Object.keys(SFX_EVENT_SOUND_MAP)).toHaveLength(7);
  });
});
