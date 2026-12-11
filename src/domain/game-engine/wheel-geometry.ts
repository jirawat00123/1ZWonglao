export const WHEEL_SECTOR_COUNT = 8;
export const WHEEL_SECTOR_ANGLE_DEGREES = 360 / WHEEL_SECTOR_COUNT;
export const WHEEL_POINTER_ANGLE_DEGREES = 0;

export function normalizeWheelAngle(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/**
 * Returns the clockwise CSS rotation delta that places the selected sector
 * center under the pointer at 12 o'clock (0 degrees).
 */
export function getWheelStopRotationDegrees(
  sectorIndex: number,
  currentRotationDegrees: number,
): number {
  if (!Number.isInteger(sectorIndex) || sectorIndex < 0 || sectorIndex >= WHEEL_SECTOR_COUNT) {
    throw new RangeError('ดัชนีหมวดหมู่วงล้อต้องอยู่ระหว่าง 0 ถึง 7');
  }
  if (!Number.isFinite(currentRotationDegrees)) {
    throw new RangeError('มุมหมุนปัจจุบันต้องเป็นตัวเลขที่ถูกต้อง');
  }

  const sectorCenterDegrees = sectorIndex * WHEEL_SECTOR_ANGLE_DEGREES;
  const currentAngle = normalizeWheelAngle(currentRotationDegrees);
  return normalizeWheelAngle(WHEEL_POINTER_ANGLE_DEGREES - sectorCenterDegrees - currentAngle);
}
