import { describe, expect, it } from 'vitest';
import {
  getWheelStopRotationDegrees,
  normalizeWheelAngle,
  WHEEL_POINTER_ANGLE_DEGREES,
  WHEEL_SECTOR_ANGLE_DEGREES,
  WHEEL_SECTOR_COUNT,
} from '../../src/domain/game-engine/wheel-geometry';

describe('Random Wheel geometry', () => {
  it('aligns the center of every selected sector with the top pointer', () => {
    for (let sectorIndex = 0; sectorIndex < WHEEL_SECTOR_COUNT; sectorIndex += 1) {
      const stopRotation = getWheelStopRotationDegrees(sectorIndex, 0);
      const selectedSectorOnScreen = normalizeWheelAngle(
        sectorIndex * WHEEL_SECTOR_ANGLE_DEGREES + stopRotation,
      );

      expect(selectedSectorOnScreen).toBe(WHEEL_POINTER_ANGLE_DEGREES);
    }
  });

  it('keeps the selected sector under the pointer from any existing wheel angle', () => {
    const startingAngles = [73, 180, 359, 1_125];

    for (const startingAngle of startingAngles) {
      for (let sectorIndex = 0; sectorIndex < WHEEL_SECTOR_COUNT; sectorIndex += 1) {
        const stopRotation = getWheelStopRotationDegrees(sectorIndex, startingAngle);
        const selectedSectorOnScreen = normalizeWheelAngle(
          sectorIndex * WHEEL_SECTOR_ANGLE_DEGREES + startingAngle + stopRotation,
        );

        expect(selectedSectorOnScreen).toBe(WHEEL_POINTER_ANGLE_DEGREES);
      }
    }
  });

  it('normalizes positive and negative angles into one full turn', () => {
    expect(normalizeWheelAngle(-45)).toBe(315);
    expect(normalizeWheelAngle(765)).toBe(45);
  });

  it('rejects a sector index outside the eight visible wheel sectors', () => {
    expect(() => getWheelStopRotationDegrees(8, 0)).toThrow(RangeError);
    expect(() => getWheelStopRotationDegrees(-1, 0)).toThrow(RangeError);
  });
});
