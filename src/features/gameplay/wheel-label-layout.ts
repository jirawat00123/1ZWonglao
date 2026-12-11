const wheelLabelSegmenter = typeof Intl.Segmenter === 'undefined'
  ? null
  : new Intl.Segmenter('th', { granularity: 'grapheme' });

export interface WheelLabelLayout {
  text: string;
  graphemeCount: number;
}

/**
 * Keep the category label in its original Thai reading order.
 * Radial orientation is applied once in the wheel CSS transform.
 */
export function getWheelLabelLayout(label: string): WheelLabelLayout {
  const graphemeCount = wheelLabelSegmenter
    ? Array.from(wheelLabelSegmenter.segment(label)).length
    : Array.from(label).length;

  return {
    text: label,
    graphemeCount: Math.max(graphemeCount, 1),
  };
}

/**
 * Rotate each label as one horizontal text block along the wheel rim.
 * Flip labels on the lower half so Thai text is not upside down.
 */
export function getWheelLabelRotation(angleDegrees: number): number {
  const normalizedAngle = ((angleDegrees % 360) + 360) % 360;

  if (normalizedAngle >= 270) return normalizedAngle - 360;
  if (normalizedAngle > 90) return normalizedAngle - 180;

  return normalizedAngle;
}
