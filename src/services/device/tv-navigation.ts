export type FocusDirection = 'up' | 'down' | 'left' | 'right';

export interface FocusRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function center(rect: FocusRect): { x: number; y: number } {
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

/**
 * Select the closest visible element in the requested geometric direction.
 * Returns null when there is no valid candidate.
 */
export function findDirectionalFocusIndex(
  currentIndex: number,
  rectangles: FocusRect[],
  direction: FocusDirection,
): number | null {
  const currentRect = rectangles[currentIndex];
  if (!currentRect) return null;

  const origin = center(currentRect);
  let bestIndex: number | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  rectangles.forEach((rect, index) => {
    if (index === currentIndex || rect.width <= 0 || rect.height <= 0) return;
    const point = center(rect);
    const deltaX = point.x - origin.x;
    const deltaY = point.y - origin.y;

    const primary = direction === 'right' ? deltaX
      : direction === 'left' ? -deltaX
        : direction === 'down' ? deltaY
          : -deltaY;
    if (primary <= 0) return;

    const secondary = direction === 'left' || direction === 'right'
      ? Math.abs(deltaY)
      : Math.abs(deltaX);
    const score = primary + secondary * 1.6 + (secondary * secondary) / Math.max(primary, 1);

    if (score < bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  return bestIndex;
}
