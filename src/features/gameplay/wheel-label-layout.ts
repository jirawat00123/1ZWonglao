const wheelLabelSegmenter = typeof Intl.Segmenter === 'undefined'
  ? null
  : new Intl.Segmenter('th', { granularity: 'grapheme' });

export interface WheelLabelLayout {
  text: string;
  counterRotationDegrees: -90 | 90;
  graphemeCount: number;
}

/**
 * Keeps radial wheel labels readable while the first displayed grapheme starts
 * at the hub side and the remaining text advances toward the outer rim.
 */
export function getWheelLabelLayout(label: string, index: number): WheelLabelLayout {
  const graphemes = wheelLabelSegmenter
    ? Array.from(wheelLabelSegmenter.segment(label), ({ segment }) => segment)
    : Array.from(label);
  const outwardAngle = index * 45 - 90;
  const reverseOrder = outwardAngle > 90;

  return {
    text: reverseOrder ? [...graphemes].reverse().join('') : label,
    counterRotationDegrees: reverseOrder ? 90 : -90,
    graphemeCount: Math.max(graphemes.length, 1),
  };
}
