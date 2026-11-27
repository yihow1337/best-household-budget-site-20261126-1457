// Reports: six months at once. Income against spending, one category's trend, a month-by-month table and the
// categories and payees the money actually goes to.

import { el, replaceChildren } from '../core/dom.js';
import { workbook } from '../core/store.js';
import { money, percent, roundMoney, tightMoney } from '../core/format.js';
import { monthLabel, monthRange, monthOf, shortMonthLabel } from '../core/months.js';
import { categorySeries, inMonth, monthlySeries, savingsRate, spendByCategory, topPayees } from '../core/analytics.js';
import { SPEND_CATEGORIES, categoryColor, categoryName } from '../data/categories.js';
import { incomeSpendChart, rowBars } from '../charts/bar-chart.js';
import { sparkline, trendChart } from '../charts/line-chart.js';
import { card, kpi, pageHead } from '../ui/widgets.js';

let trendCategory = 'groceries';

export function render() {
  const book = workbook();
  const months = monthRange(monthOf(book.household.asOf), 6);
  const series = monthlySeries(book, months);
  const settled = series.slice(0, -1);
  const averageSpend = Math.round(settled.reduce((total, row) => total + row.spend, 0) / Math.max(1, settled.length));
  const averageIncome = Math.round(settled.reduce((total, row) => total + row.income, 0) / Math.max(1, settled.length));
  const totalSpend = series.reduce((total, row) => total + row.spend, 0);
  const totalIncome = series.reduce((total, row) => total + row.income, 0);
  const categoryTotals = spendByCategory(book.transactions.filter((entry) => months.includes(entry.day.slice(0, 7))));
  const trendBox = el('div', {});
  const paintTrend = () => replaceChildren(trendBox, trendChart(categorySeries(book, months, trendCategory), categoryColor(trendCategory)));
  paintTrend();

  return el('div', { class: 'page' }, [
    pageHead(
      'Reports',
      `${monthLabel(months[0])} to ${monthLabel(months.at(-1))} — six months of this household's money, from the ledger alone.`,
      el('a', { class: 'btn', href: '#/settings', text: 'Export the figures' }),
    ),
    el('div', { class: 'kpi-strip' }, [
      kpi('Average month in', roundMoney(averageIncome), 'five settled months'),
      kpi('Average month out', roundMoney(averageSpend), 'five settled months', 'spend'),
      kpi('Savings rate', percent(savingsRate(totalIncome, totalSpend) * 100, 100), `${money(totalIncome - totalSpend)} kept of ${roundMoney(totalIncome)}`, 'good'),
      kpi('Biggest line', categoryName(biggestCategory(categoryTotals)), `${money(categoryTotals.get(biggestCategory(categoryTotals)) ?? 0)} over six months`, 'save'),
    ]),
    el('div', { class: 'report-top' }, [
      card('Money in against money out', 'the figure under each pair is what the month kept', [incomeSpendChart(series)]),
      card('Where six months went', `${roundMoney(totalSpend)} of spending`, [
        rowBars(categoryRows(categoryTotals), Math.max(...categoryTotals.values())),
      ]),
    ]),
    el('div', { class: 'report-mid' }, [
      card('One category over time', categoryChooser(paintTrend), [trendBox]),
      card('Month by month', 'income, spending, what was kept and the savings rate', [monthTable(series)]),
    ]),
    el('div', { class: 'report-mid' }, [
      card('Category by month', 'every budget line, six months across', [categoryMatrix(book, months)]),
      card('Who the money goes to', 'top payees over six months', [payeeTable(book, months)]),
    ]),
  ]);
}

function biggestCategory(totals) {
  return [...totals.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ?? 'groceries';
}

function categoryRows(totals) {
  const grand = [...totals.values()].reduce((sum, value) => sum + value, 0) || 1;
  return [...totals.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([id, cents]) => ({ label: categoryName(id), cents, color: categoryColor(id), right: percent(cents, grand) }));
}

function categoryChooser(paintTrend) {
  return el('select', {
    class: 'cat-select', 'aria-label': 'Category to chart',
    onchange: (event) => { trendCategory = event.target.value; paintTrend(); },
  }, SPEND_CATEGORIES.map((category) => el('option', { value: category.id, selected: category.id === trendCategory, text: category.name })));
}

function monthTable(series) {
  return el('table', { class: 'grid' }, [
    el('thead', {}, [el('tr', {}, ['Month', 'In', 'Out', 'Kept', 'Saved', 'Rate'].map((head, index) => el('th', { class: index ? 'al-right' : null, text: head })))]),
    el('tbody', {}, series.map((row) => el('tr', {}, [
      el('td', { text: monthLabel(row.month) }),
      el('td', { class: 'al-right', text: money(row.income) }),
      el('td', { class: 'al-right', text: money(row.spend) }),
      el('td', { class: `al-right ${row.net >= 0 ? 'good' : 'bad'}`, text: money(row.net) }),
      el('td', { class: 'al-right', text: money(row.saved) }),
      el('td', { class: 'al-right', text: percent(savingsRate(row.income, row.spend) * 100, 100) }),
    ]))),
  ]);
}

function categoryMatrix(book, months) {
  const perMonth = months.map((month) => spendByCategory(inMonth(book.transactions, month)));
  const rows = SPEND_CATEGORIES.map((category) => {
    const values = perMonth.map((totals) => totals.get(category.id) ?? 0);
    return { category, values, total: values.reduce((sum, value) => sum + value, 0) };
  }).sort((left, right) => right.total - left.total);

  return el('table', { class: 'grid tight' }, [
    el('thead', {}, [el('tr', {}, [
      el('th', { text: 'Category' }),
      ...months.map((month) => el('th', { class: 'al-right', text: shortMonthLabel(month) })),
      el('th', { class: 'al-right', text: 'Average' }),
      el('th', { text: 'Trend' }),
    ])]),
    el('tbody', {}, rows.map((row) => el('tr', {}, [
      el('td', {}, [el('span', { class: 'dot', style: `background:${row.category.color}` }), row.category.name]),
      ...row.values.map((value) => el('td', { class: 'al-right', text: value ? tightMoney(value) : '—' })),
      el('td', { class: 'al-right', text: tightMoney(Math.round(row.total / months.length)) }),
      el('td', {}, [sparkline(row.values, row.category.color)]),
    ]))),
  ]);
}

function payeeTable(book, months) {
  const entries = book.transactions.filter((entry) => months.includes(entry.day.slice(0, 7)));
  return el('table', { class: 'grid tight' }, [
    el('thead', {}, [el('tr', {}, [
      el('th', { text: 'Payee' }), el('th', { text: 'Category' }),
      el('th', { class: 'al-right', text: 'Times' }), el('th', { class: 'al-right', text: 'Total' }),
    ])]),
    el('tbody', {}, topPayees(entries, 9).map((row) => el('tr', {}, [
      el('td', {}, [el('span', { class: 'dot', style: `background:${categoryColor(row.category)}` }), row.payee]),
      el('td', { class: 'dim', text: categoryName(row.category) }),
      el('td', { class: 'al-right', text: String(row.count) }),
      el('td', { class: 'al-right', text: money(row.cents) }),
    ]))),
  ]);
}
