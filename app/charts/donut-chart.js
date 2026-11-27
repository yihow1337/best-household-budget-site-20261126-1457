// Where the month's spending went: one ring, one slice a category, with the month's total in the middle.

import { el, svg } from '../core/dom.js';
import { money, percent, tightMoney } from '../core/format.js';
import { arcPath } from './scale.js';

const SIZE = 230;
const CENTRE = SIZE / 2;

export function spendDonut(slices, totalCents, centreLabel) {
  const total = slices.reduce((sum, slice) => sum + slice.cents, 0) || 1;
  let angle = -Math.PI / 2;
  const wedges = slices.map((slice) => {
    const sweep = (slice.cents / total) * Math.PI * 2;
    const path = svg('path', {
      d: arcPath(CENTRE, CENTRE, 104, 66, angle, angle + Math.max(sweep, 0.004)),
      fill: slice.color,
      class: 'wedge',
    }, [svg('title', { text: `${slice.label}: ${money(slice.cents)} (${percent(slice.cents, total)})` })]);
    angle += sweep;
    return path;
  });

  return svg('svg', { viewBox: `0 0 ${SIZE} ${SIZE}`, class: 'chart donut', role: 'img', 'aria-label': 'Share of spending by category' }, [
    wedges,
    svg('text', { x: CENTRE, y: CENTRE - 4, class: 'donut-total', 'text-anchor': 'middle', text: tightMoney(totalCents) }),
    svg('text', { x: CENTRE, y: CENTRE + 16, class: 'donut-label', 'text-anchor': 'middle', text: centreLabel }),
  ]);
}

/** The donut's key, as HTML so the figures stay crisp beside it. */
export function donutLegend(slices, totalCents) {
  return el('ul', { class: 'legend' }, slices.map((slice) => el('li', {}, [
    el('i', { class: 'legend-dot', style: `background:${slice.color}` }),
    el('span', { class: 'legend-name', text: slice.label }),
    el('span', { class: 'legend-value', text: money(slice.cents) }),
    el('span', { class: 'legend-share', text: percent(slice.cents, totalCents) }),
  ])));
}
