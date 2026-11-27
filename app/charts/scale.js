// Axis arithmetic shared by the charts: a round top to the scale and the tick values under it.

/** A chart drawn for a phone needs a narrower box, or its labels shrink with the viewBox until they cannot be read. */
export function onNarrowScreen() {
  return typeof window !== 'undefined' && window.innerWidth < 860;
}

export function niceCeiling(maxCents) {
  if (maxCents <= 0) return 10000;
  const magnitude = 10 ** Math.floor(Math.log10(maxCents));
  for (const step of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10]) {
    const candidate = step * magnitude;
    if (candidate >= maxCents) return candidate;
  }
  return magnitude * 10;
}

export function ticksUpTo(top, count = 4) {
  return Array.from({ length: count + 1 }, (unused, index) => (top / count) * index);
}

/** Maps a value to a y pixel inside a plot box. */
export function scaler(top, plotTop, plotHeight) {
  return (value) => plotTop + plotHeight - (value / top) * plotHeight;
}

export function arcPath(cx, cy, outer, inner, from, to) {
  const large = to - from > Math.PI ? 1 : 0;
  const point = (radius, angle) => `${(cx + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  return [
    `M ${point(outer, from)}`,
    `A ${outer} ${outer} 0 ${large} 1 ${point(outer, to)}`,
    `L ${point(inner, to)}`,
    `A ${inner} ${inner} 0 ${large} 0 ${point(inner, from)}`,
    'Z',
  ].join(' ');
}
