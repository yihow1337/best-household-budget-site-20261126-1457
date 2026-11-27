// Money in against money out, one pair of bars a month, drawn as plain SVG by the code below: no chart library.

import { svg } from '../core/dom.js';
import { tightMoney } from '../core/format.js';
import { shortMonthLabel } from '../core/months.js';
import { niceCeiling, onNarrowScreen, scaler, ticksUpTo } from './scale.js';

const HEIGHT = 232;
const PAD = { top: 14, right: 14, bottom: 44, left: 62 };

export function incomeSpendChart(series) {
  const WIDTH = onNarrowScreen() ? 420 : 740;
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const top = niceCeiling(Math.max(...series.flatMap((row) => [row.income, row.spend]), 1));
  const y = scaler(top, PAD.top, plotHeight);
  const slot = plotWidth / series.length;
  const barWidth = Math.min(34, slot * 0.3);

  const gridlines = ticksUpTo(top).flatMap((value) => [
    svg('line', { x1: PAD.left, x2: WIDTH - PAD.right, y1: y(value).toFixed(1), y2: y(value).toFixed(1), class: 'grid-line' }),
    svg('text', { x: PAD.left - 10, y: (y(value) + 4).toFixed(1), class: 'axis-text', 'text-anchor': 'end', text: tightMoney(value) }),
  ]);

  const columns = series.map((row, index) => {
    const centre = PAD.left + slot * (index + 0.5);
    const incomeX = centre - barWidth - 3;
    const spendX = centre + 3;
    return svg('g', {}, [
      svg('rect', { x: incomeX.toFixed(1), y: y(row.income).toFixed(1), width: barWidth, height: Math.max(1, PAD.top + plotHeight - y(row.income)).toFixed(1), rx: 4, class: 'bar-income' }),
      svg('rect', { x: spendX.toFixed(1), y: y(row.spend).toFixed(1), width: barWidth, height: Math.max(1, PAD.top + plotHeight - y(row.spend)).toFixed(1), rx: 4, class: 'bar-spend' }),
      svg('text', { x: centre.toFixed(1), y: HEIGHT - PAD.bottom + 20, class: 'axis-text', 'text-anchor': 'middle', text: shortMonthLabel(row.month) }),
      svg('text', {
        x: centre.toFixed(1),
        y: HEIGHT - PAD.bottom + 36,
        class: `axis-note ${row.net >= 0 ? 'good' : 'bad'}`,
        'text-anchor': 'middle',
        text: `${row.net >= 0 ? '+' : '−'}${tightMoney(Math.abs(row.net))}`,
      }),
    ]);
  });

  return svg('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: 'chart', role: 'img', 'aria-label': 'Money in and money out, month by month' }, [
    gridlines,
    columns,
    svg('line', { x1: PAD.left, x2: WIDTH - PAD.right, y1: PAD.top + plotHeight, y2: PAD.top + plotHeight, class: 'axis-line' }),
  ]);
}

/** A horizontal bar per row, used where the labels matter more than the shape. */
export function rowBars(rows, maxCents) {
  const top = maxCents || Math.max(...rows.map((row) => row.cents), 1);
  const height = rows.length * 30 + 6;
  return svg('svg', { viewBox: `0 0 420 ${height}`, class: 'chart row-bars', role: 'img', 'aria-label': 'Spending by category' }, rows.map((row, index) => {
    const y = index * 30 + 4;
    return svg('g', {}, [
      svg('text', { x: 0, y: y + 13, class: 'axis-text', text: row.label }),
      svg('rect', { x: 148, y, width: Math.max(2, (row.cents / top) * 172).toFixed(1), height: 18, rx: 4, fill: row.color }),
      svg('text', { x: 372, y: y + 13, class: 'axis-text strong', 'text-anchor': 'end', text: tightMoney(row.cents) }),
      svg('text', { x: 420, y: y + 13, class: 'axis-note', 'text-anchor': 'end', text: row.right ?? '' }),
    ]);
  }));
}
