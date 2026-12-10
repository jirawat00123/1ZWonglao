import { describe, expect, it } from 'vitest';
import {
  findDirectionalFocusIndex,
  type FocusRect,
} from '../../src/services/device/tv-navigation';

const grid: FocusRect[] = [
  { left: 0, top: 0, width: 100, height: 50 },
  { left: 120, top: 0, width: 100, height: 50 },
  { left: 0, top: 70, width: 100, height: 50 },
  { left: 120, top: 70, width: 100, height: 50 },
];

describe('TV directional focus navigation', () => {
  it('เลือกองค์ประกอบด้านขวาและซ้าย', () => {
    expect(findDirectionalFocusIndex(0, grid, 'right')).toBe(1);
    expect(findDirectionalFocusIndex(1, grid, 'left')).toBe(0);
  });

  it('เลือกองค์ประกอบด้านล่างและด้านบน', () => {
    expect(findDirectionalFocusIndex(0, grid, 'down')).toBe(2);
    expect(findDirectionalFocusIndex(2, grid, 'up')).toBe(0);
  });

  it('เลือกองค์ประกอบที่อยู่แนวใกล้ที่สุดเมื่อมีหลายแถว', () => {
    const items: FocusRect[] = [
      { left: 0, top: 0, width: 80, height: 40 },
      { left: 200, top: 0, width: 80, height: 40 },
      { left: 0, top: 60, width: 80, height: 40 },
      { left: 105, top: 60, width: 80, height: 40 },
    ];
    expect(findDirectionalFocusIndex(0, items, 'right')).toBe(1);
    expect(findDirectionalFocusIndex(0, items, 'down')).toBe(2);
  });

  it('คืนค่า null เมื่อไม่มีองค์ประกอบในทิศทางนั้น', () => {
    expect(findDirectionalFocusIndex(0, grid, 'left')).toBeNull();
    expect(findDirectionalFocusIndex(3, grid, 'right')).toBeNull();
  });

  it('ข้ามองค์ประกอบที่มีขนาดเป็นศูนย์', () => {
    const items: FocusRect[] = [
      { left: 0, top: 0, width: 100, height: 50 },
      { left: 120, top: 0, width: 0, height: 50 },
    ];
    expect(findDirectionalFocusIndex(0, items, 'right')).toBeNull();
  });

  it('คืนค่า null เมื่อไม่มี current index ที่ถูกต้อง', () => {
    expect(findDirectionalFocusIndex(-1, grid, 'right')).toBeNull();
  });
});
