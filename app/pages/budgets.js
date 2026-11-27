// Budgets: a monthly limit for each category, what is spent against it, and whether that is ahead of or behind the
// pace of the month. The limits are editable here and nowhere else.

import { el } from '../core/dom.js';
import { workbook } from '../core/store.js';
import { setBudget } from '../core/actions.js';
import { money, percent, roundMoney } from '../core/format.js';
import { monthLabel, shiftMonth } from '../core/months.js';
import { budgetLines, budgetRollup, inMonth, linesAheadOfPace, monthProgress, monthTotals, spendByCategory } from '../core/analytics.js';
import { categoryTip } from '../data/categories.js';
import { card, kpi, pageHead, pill, progressBar } from '../ui/widgets.js';
import { monthPicker } from '../ui/month-picker.js';

export function render() {
  const book = workbook();
  const month = book.view.month;
  const lines = budgetLines(book, month);
  const rollup = budgetRollup(lines);
  const pace = monthProgress(month, book.household.asOf);
  const totals = monthTotals(book, month);
  const lastMonthSpend = spendByCategory(inMonth(book.transactions, shiftMonth(month, -1)));

  return el('div', { class: 'page' }, [
    pageHead(
      `Budgets for ${monthLabel(month)}`,
      'A limit a month for each line. Type a new figure and it saves itself.',
      monthPicker(book),
    ),
    el('div', { class: 'kpi-strip' }, [
      kpi('Budgeted', roundMoney(rollup.limit), `${lines.filter((line) => line.limit > 0).length} lines with a limit`),
      kpi('Spent', roundMoney(rollup.used), `${percent(rollup.used, rollup.limit)} of the plan · ${Math.round(pace * 100)}% of the month gone`, 'spend'),
      kpi('Still to spend', money(rollup.left), rollup.left >= 0 ? 'inside the plan so far' : 'the plan is already spent', rollup.left >= 0 ? 'good' : 'bad'),
      kpi('Plan against income', percent(rollup.limit, totals.income || 1), `income this month ${roundMoney(totals.income)}`, 'save'),
    ]),
    el('div', { class: 'signals' }, [
      rollup.over ? pill(`${rollup.over} line${rollup.over === 1 ? '' : 's'} over limit`, 'bad') : pill('No line over its limit', 'good'),
      ...linesAheadOfPace(lines, pace).map((line) => pill(`${line.name} ahead of pace`, 'warn')),
    ]),
    card('Category limits', 'the box holds this month’s limit', [
      el('div', {}, lines.map((line) => budgetRow(line, pace, lastMonthSpend.get(line.id) ?? 0, month))),
    ]),
    card('How the plan was set', 'the sums behind the limits', [
      el('ul', { class: 'stat-rows' }, [
        statRow('Limits added up', money(rollup.limit)),
        statRow('Income booked this month', money(totals.income)),
        statRow('Spare if every line is spent to its limit', money(totals.income - rollup.limit)),
        statRow('Spent so far', money(rollup.used)),
        statRow('Spending pace against the month', `${percent(rollup.used, rollup.limit)} of the plan at ${Math.round(pace * 100)}% of the month`),
      ]),
      el('p', { class: 'note', style: 'margin-top:8px' }, [
        'The dark marker on each bar is how far through the month you are: a fill past the marker is spending faster than the month is passing. The “last month” button copies what that category actually cost last month into its limit — the quickest honest way to set a budget you will keep.',
      ]),
    ]),
  ]);
}

function budgetRow(line, pace, lastMonth, month) {
  const input = el('input', {
    type: 'number', min: '0', step: '10', value: (line.limit / 100).toFixed(0),
    'aria-label': `Monthly limit for ${line.name}`,
    onchange: (event) => setBudget(line.id, Math.round(Number(event.target.value) * 100)),
  });
  return el('div', { class: 'budget-row' }, [
    el('div', { class: 'budget-name', style: `border-left:3px solid ${line.color};padding-left:8px` }, [
      el('strong', { text: line.name }),
      el('small', { text: categoryTip(line.id) }),
    ]),
    el('div', { class: 'budget-input' }, [
      input,
      lastMonth > 0
        ? el('button', {
            type: 'button', class: 'btn quiet small', title: `Copy ${monthLabel(shiftMonth(month, -1))}: ${money(lastMonth)}`,
            text: 'last month', onclick: () => setBudget(line.id, lastMonth),
          })
        : null,
    ]),
    el('div', {}, [
      progressBar(line.fraction, line.over ? '#c0392b' : line.color, line.limit > 0 ? pace : null, line.over),
      el('div', { class: 'budget-figures' }, [
        el('span', { text: line.limit > 0 ? `${money(line.used)} of ${money(line.limit)} · ${percent(line.used, line.limit)}` : `${money(line.used)} spent · no limit set` }),
        el('span', { text: lastMonth > 0 ? `last month ${money(lastMonth)}` : 'nothing last month' }),
      ]),
    ]),
    el('div', { class: `budget-left ${line.over ? 'bad' : ''}`.trim(), text: line.limit === 0 ? '—' : line.over ? `${money(-line.left)} over` : `${money(line.left)} left` }),
  ]);
}

function statRow(label, value) {
  return el('li', {}, [el('span', { text: label }), el('strong', { text: value })]);
}
