// The dashboard: one month of the household's money on a single screen — what came in and went out, where it went,
// which budgets are tight, what is due next and the last few entries in the ledger.

import { el } from '../core/dom.js';
import { workbook } from '../core/store.js';
import { money, percent, roundMoney, share, signedMoney, tightMoney } from '../core/format.js';
import { dayLabel, monthLabel, monthRange, shiftMonth } from '../core/months.js';
import { billsDueFrom, budgetLines, budgetRollup, linesAheadOfPace, monthProgress, monthTotals, monthlySeries, savingsRate } from '../core/analytics.js';
import { categoryColor, categoryName } from '../data/categories.js';
import { incomeSpendChart } from '../charts/bar-chart.js';
import { donutLegend, spendDonut } from '../charts/donut-chart.js';
import { card, kpi, pageHead, pill, progressBar } from '../ui/widgets.js';
import { monthPicker } from '../ui/month-picker.js';

export function render() {
  const book = workbook();
  const month = book.view.month;
  const asOf = book.household.asOf;
  const totals = monthTotals(book, month);
  const lines = budgetLines(book, month);
  const rollup = budgetRollup(lines);
  const pace = monthProgress(month, asOf);
  const series = monthlySeries(book, monthRange(month, 6));
  const due = billsDueFrom(book, asOf);
  const slices = donutSlices(lines);

  return el('div', { class: 'page dashboard' }, [
    pageHead(
      `${monthLabel(month)} at a glance`,
      `${book.household.name} · ${book.household.people} · workbook date ${dayLabel(asOf)}`,
      monthPicker(book),
    ),
    signalStrip(lines, due, totals, pace),
    el('div', { class: 'kpi-strip' }, [
      kpi('Money in', roundMoney(totals.income), `${totals.entries.filter((entry) => entry.kind === 'income').length} deposits`, 'good'),
      kpi('Money out', roundMoney(totals.spend), `${percent(rollup.used, rollup.limit)} of the month's budget`, 'spend'),
      kpi('Left over', signedMoney(totals.net), totals.net >= 0 ? 'Income still ahead of spending' : 'Spending ahead of income', totals.net >= 0 ? 'good' : 'bad'),
      kpi('Put by', roundMoney(totals.saved), `${percent(Math.max(0, savingsRate(totals.income, totals.spend)) * 100, 100)} of income kept back`, 'save'),
    ]),
    el('div', { class: 'dash-top' }, [
      card('Money in and money out', el('span', {}, ['six months to ', monthLabel(month)]), [incomeSpendChart(series), chartKey()]),
      card('Where it went', `${monthLabel(month)} spending`, slices.length === 0 ? [emptyMonthNote(month)] : [
        el('div', { class: 'donut-wrap' }, [spendDonut(slices, totals.spend, 'spent this month'), donutLegend(slices, totals.spend)]),
        fixedAgainstVariable(lines, totals.spend),
        comparedWithLastMonth(book, month),
      ]),
    ]),
    el('div', { class: 'dash-mid' }, [
      card('Budget lines under pressure', `${rollup.over} over · ${money(rollup.left)} left in all`, [budgetMiniList(lines, pace)]),
      card('Last entries in the ledger', el('a', { href: '#/transactions', text: 'See all · ' + totals.count }), [recentTable(totals.entries)]),
      card('Due next', el('a', { href: '#/bills', text: 'Bill calendar' }), [dueList(due.slice(0, 4), asOf)]),
    ]),
    el('div', { class: 'dash-bottom' }, [
      card('Savings goals', el('a', { href: '#/goals', text: 'Open goals' }), [goalStrip(book, asOf)]),
      card('What to do next', 'from this month\'s figures', [adviceList(lines, totals, due, pace)]),
    ]),
  ]);
}

function donutSlices(lines) {
  const spending = lines.filter((line) => line.used > 0).sort((left, right) => right.used - left.used);
  const head = spending.slice(0, 6).map((line) => ({ label: line.name, cents: line.used, color: line.color }));
  const rest = spending.slice(6).reduce((total, line) => total + line.used, 0);
  if (rest > 0) head.push({ label: 'Everything else', cents: rest, color: '#9aa7b4' });
  return head;
}

/** A month with nothing in it yet says so, and says what to do about it. */
function emptyMonthNote(month) {
  return el('div', {}, [
    el('p', { class: 'note', text: `Nothing is recorded against ${monthLabel(month)} yet.` }),
    el('p', { class: 'button-row' }, [
      el('a', { class: 'btn primary', href: '#/add', text: 'Add a transaction' }),
      el('a', { class: 'btn', href: '#/bills', text: 'Mark a bill paid' }),
    ]),
  ]);
}

/** The split that decides how much room a household really has: committed bills against what it chooses to spend. */
function fixedAgainstVariable(lines, spend) {
  const fixed = lines.filter((line) => line.fixed).reduce((total, line) => total + line.used, 0);
  const variable = Math.max(0, spend - fixed);
  return el('div', { class: 'split' }, [
    el('div', { class: 'split-bar' }, [
      el('span', { style: `width:${(share(fixed, spend) * 100).toFixed(1)}%;background:#1d5f8a` }),
      el('span', { style: `width:${(share(variable, spend) * 100).toFixed(1)}%;background:#e08a2e` }),
    ]),
    el('p', { class: 'split-note' }, [
      el('span', {}, [el('i', { style: 'background:#1d5f8a' }), `Committed ${money(fixed)} · ${percent(fixed, spend)}`]),
      el('span', {}, [el('i', { style: 'background:#e08a2e' }), `Chosen ${money(variable)} · ${percent(variable, spend)}`]),
    ]),
  ]);
}

/** One honest sentence under the donut: this month's spending against the month before it. */
function comparedWithLastMonth(book, month) {
  const previous = monthTotals(book, shiftMonth(month, -1));
  const current = monthTotals(book, month);
  const change = current.spend - previous.spend;
  if (previous.spend === 0) return el('p', { class: 'note', style: 'margin-top:7px', text: 'No earlier month to compare with yet.' });
  return el('p', { class: 'note', style: 'margin-top:7px' }, [
    `${change >= 0 ? 'Up' : 'Down'} ${money(Math.abs(change))} on ${monthLabel(shiftMonth(month, -1))} (${money(previous.spend)}). `,
    el('a', { href: `#/transactions?month=${month}`, text: 'Open this month in the ledger' }),
  ]);
}

function chartKey() {
  return el('p', { class: 'chart-key' }, [
    el('span', { class: 'key income' }, ['Money in']),
    el('span', { class: 'key spend' }, ['Money out']),
    el('span', { class: 'key note' }, ['figure under each pair is what the month kept']),
  ]);
}

function signalStrip(lines, due, totals, pace) {
  const over = lines.filter((line) => line.over);
  const tight = linesAheadOfPace(lines, pace);
  const soon = due.filter((row) => row.days <= 7);
  return el('div', { class: 'signals' }, [
    over.length
      ? pill(`${over.length} budget${over.length === 1 ? '' : 's'} over: ${over.map((line) => line.name).join(', ')}`, 'bad')
      : pill('Every budget still inside its limit', 'good'),
    tight.length ? pill(`Running hot: ${tight.map((line) => line.name).join(', ')}`, 'warn') : null,
    soon.length ? pill(`${soon.length} bill${soon.length === 1 ? '' : 's'} due within a week · ${money(soon.reduce((sum, row) => sum + row.bill.cents, 0))}`, 'warn') : null,
    pill(`${Math.round(pace * 100)}% of the month gone`, ''),
    totals.saved > 0 ? pill(`${money(totals.saved)} moved to savings`, 'good') : null,
  ]);
}

/** The lines worth looking at: the ones a household can still do something about, tightest first. */
function budgetMiniList(lines, pace) {
  const shown = lines
    .filter((line) => line.limit > 0 && !line.fixed)
    .sort((left, right) => right.fraction - left.fraction)
    .slice(0, 4);
  return el('ul', { class: 'mini-budgets' }, shown.map((line) => el('li', {}, [
    el('p', { class: 'mini-top' }, [
      el('span', { class: 'mini-name', text: line.name }),
      el('span', { class: 'mini-note', text: `${money(line.used)} of ${money(line.limit)} · ${percent(line.used, line.limit)}` }),
      el('span', { class: `mini-left ${line.over ? 'bad' : ''}`.trim(), text: line.over ? `${money(-line.left)} over` : `${money(line.left)} left` }),
    ]),
    progressBar(line.fraction, line.over ? '#c0392b' : line.color, pace, line.over),
  ])));
}

function recentTable(entries) {
  const rows = entries.slice(0, 6);
  if (rows.length === 0) {
    return el('p', { class: 'note', text: 'No entries against this month yet — whatever you add appears here first.' });
  }
  return el('table', { class: 'grid tight' }, [
    el('tbody', {}, rows.map((entry) => el('tr', {}, [
      el('td', { class: 'dim', text: dayLabel(entry.day) }),
      el('td', {}, [
        el('span', { class: 'dot', style: `background:${categoryColor(entry.category)}` }),
        el('span', { class: 'payee', text: entry.payee }),
      ]),
      el('td', { class: `al-right ${entry.kind === 'income' ? 'good' : ''}`.trim(), text: entry.kind === 'income' ? `+${money(entry.cents)}` : money(entry.cents) }),
    ]))),
  ]);
}

function dueList(due, asOf) {
  return el('ul', { class: 'due-list' }, due.map((row) => el('li', { class: row.overdue ? 'overdue' : '' }, [
    el('span', { class: 'due-day' }, [
      el('strong', { text: String(row.bill.day) }),
      el('small', { text: dayLabel(row.due).split(' ')[1] }),
    ]),
    el('span', { class: 'due-name' }, [
      el('strong', { text: row.bill.name }),
      el('small', { text: `${categoryName(row.bill.category)} · ${row.overdue ? 'overdue' : row.days === 0 ? 'today' : `in ${row.days} days`}` }),
    ]),
    el('span', { class: 'due-amount', text: money(row.bill.cents) }),
  ])));
}

function goalStrip(book, asOf) {
  return el('ul', { class: 'goal-strip' }, book.goals.map((goal) => el('li', {}, [
    el('p', { class: 'goal-name', text: goal.name }),
    progressBar(share(goal.savedCents, goal.targetCents), '#2f8f68'),
    el('p', { class: 'goal-note', text: `${tightMoney(goal.savedCents)} of ${tightMoney(goal.targetCents)} · ${percent(goal.savedCents, goal.targetCents)} · by ${monthLabel(goal.deadline)}` }),
  ])));
}

function adviceList(lines, totals, due, pace) {
  const worst = lines.find((line) => line.over);
  const soon = due[0];
  const items = [];
  if (totals.count === 0) {
    items.push('This month has no entries yet. Add one on the Add page, or mark this month’s bills paid on the Bills page and they will land in the ledger.');
    if (soon) items.push(`${soon.bill.name} (${money(soon.bill.cents)}) is the next bill due, on the ${soon.bill.day}.`);
    return el('ol', { class: 'advice' }, items.map((text) => el('li', { text })));
  }
  if (worst) items.push(`${worst.name} is ${money(-worst.left)} over its ${money(worst.limit)} limit. Move the overspend from a line with room, or raise the limit on the Budgets page.`);
  const headroom = lines.filter((line) => line.limit > 0 && line.fraction < pace - 0.2 && line.used > 0);
  if (headroom.length) items.push(`${headroom[0].name} is under pace with ${money(headroom[0].left)} unspent — the easiest place to take the overspend from.`);
  if (soon) items.push(`${soon.bill.name} (${money(soon.bill.cents)}) is next, on the ${soon.bill.day}${soon.overdue ? ' — already past due' : ''}. Mark it paid on the Bills page and it lands in the ledger.`);
  if (totals.net > 0) items.push(`This month kept ${money(totals.net)}. Sending ${money(Math.round(totals.net / 2))} to a goal still leaves half as slack.`);
  else items.push('Spending is ahead of income this month: trim one variable line before the next pay date.');
  return el('ol', { class: 'advice' }, items.map((text) => el('li', { text })));
}
