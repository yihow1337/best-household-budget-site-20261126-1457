// A trend over the months: the filled line the reports page uses for one category, and the sparkline the cards use.

import { svg } from '../core/dom.js';
import { tightMoney } from '../core/format.js';
import { shortMonthLabel } from '../core/months.js';
import { niceCeiling, onNarrowScreen, scaler, ticksUpTo } from './scale.js';

const HEIGHT = 240;
const PAD = { top: 16, right: 18, bottom: 34, left: 62 };

export function trendChart(points, color) {
  const WIDTH = onNarrowScreen() ? 420 : 700;
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const top = niceCeiling(Math.max(...points.map((point) => point.value), 1));
  const y = scaler(top, PAD.top, plotHeight);
  const x = (index) => PAD.left + (points.length === 1 ? plotWidth / 2 : (plotWidth / (points.length - 1)) * index);
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join(' ');
  const area = `${line} L ${x(points.length - 1).toFixed(1)} ${(PAD.top + plotHeight).toFixed(1)} L ${x(0).toFixed(1)} ${(PAD.top + plotHeight).toFixed(1)} Z`;

  return svg('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: 'chart', role: 'img', 'aria-label': 'Monthly trend' }, [
    ticksUpTo(top).flatMap((value) => [
      svg('line', { x1: PAD.left, x2: WIDTH - PAD.right, y1: y(value).toFixed(1), y2: y(value).toFixed(1), class: 'grid-line' }),
      svg('text', { x: PAD.left - 10, y: (y(value) + 4).toFixed(1), class: 'axis-text', 'text-anchor': 'end', text: tightMoney(value) }),
    ]),
    svg('path', { d: area, fill: color, opacity: '0.14' }),
    svg('path', { d: line, fill: 'none', stroke: color, 'stroke-width': '3', 'stroke-linejoin': 'round' }),
    points.map((point, index) => svg('g', {}, [
      svg('circle', { cx: x(index).toFixed(1), cy: y(point.value).toFixed(1), r: 4.5, fill: '#fff', stroke: color, 'stroke-width': '2.5' }),
      svg('text', { x: x(index).toFixed(1), y: (y(point.value) - 12).toFixed(1), class: 'axis-note strong', 'text-anchor': 'middle', text: tightMoney(point.value) }),
      svg('text', { x: x(index).toFixed(1), y: HEIGHT - PAD.bottom + 20, class: 'axis-text', 'text-anchor': 'middle', text: shortMonthLabel(point.month) }),
    ])),
    svg('line', { x1: PAD.left, x2: WIDTH - PAD.right, y1: PAD.top + plotHeight, y2: PAD.top + plotHeight, class: 'axis-line' }),
  ]);
}

export function sparkline(values, color) {
  const top = Math.max(...values, 1);
  const step = values.length > 1 ? 120 / (values.length - 1) : 0;
  const path = values.map((value, index) => `${index === 0 ? 'M' : 'L'} ${(index * step).toFixed(1)} ${(30 - (value / top) * 26).toFixed(1)}`).join(' ');
  return svg('svg', { viewBox: '0 0 120 32', class: 'spark', 'aria-hidden': 'true' }, [
    svg('path', { d: `${path} L 120 32 L 0 32 Z`, fill: color, opacity: '0.16' }),
    svg('path', { d: path, fill: 'none', stroke: color, 'stroke-width': '2' }),
  ]);
}
