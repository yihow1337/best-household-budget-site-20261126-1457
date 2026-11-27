// The ledger: every entry, searchable and filterable, with the category editable in place and a running tally of
// whatever the filters leave showing. Changing a filter repaints the results alone, so the search box keeps focus.

import { el, replaceChildren } from '../core/dom.js';
import { workbook } from '../core/store.js';
import { deleteTransaction, updateTransaction } from '../core/actions.js';
import { money, plural } from '../core/format.js';
import { dayLabel, monthLabel, monthRange, monthOf, weekdayLabel } from '../core/months.js';
import { sumOf } from '../core/analytics.js';
import { INCOME_CATEGORIES, SPEND_CATEGORIES, categoriesFor, categoryColor, categoryName } from '../data/categories.js';
import { card, pageHead, pill } from '../ui/widgets.js';

const filters = { text: '', category: 'all', kind: 'all', month: null, sort: 'date', limit: 40 };

export function render(route) {
  const book = workbook();
  if (filters.month === null) filters.month = book.view.month;
  applyLinkedFilters(route);
  const tally = el('div', { class: 'tally', style: 'margin-top:9px' });
  const results = el('div', {});
  const paint = () => {
    const rows = matchingRows(book);
    replaceChildren(tally, tallyLine(rows));
    replaceChildren(results, resultsCard(rows, paint));
  };

  const page = el('div', { class: 'page' }, [
    pageHead(
      'Transaction ledger',
      'Search it, filter it, change a category in place or delete a line — every budget, chart and goal follows at once.',
      el('a', { class: 'btn primary', href: '#/add', text: '+ Add a transaction' }),
    ),
    card('Filters', `${plural(book.transactions.length, 'entry', 'entries')} in the workbook`, [filterBar(book, paint), tally]),
    results,
  ]);
  paint();
  return page;
}

/** A link may carry the filters: #/transactions?q=market&category=groceries&month=2026-11&kind=expense */
function applyLinkedFilters(route) {
  if (!route || [...route.query.keys()].length === 0) return;
  for (const key of ['text', 'category', 'kind', 'month', 'sort']) {
    const value = route.query.get(key === 'text' ? 'q' : key);
    if (value !== null) filters[key] = value;
  }
  filters.limit = 40;
}

function matchingRows(book) {
  const needle = filters.text.trim().toLowerCase();
  const rows = book.transactions.filter((entry) => {
    if (filters.month !== 'all' && !entry.day.startsWith(filters.month)) return false;
    if (filters.kind !== 'all' && entry.kind !== filters.kind) return false;
    if (filters.category !== 'all' && entry.category !== filters.category) return false;
    if (needle && !`${entry.payee} ${entry.note ?? ''} ${categoryName(entry.category)}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  if (filters.sort === 'largest') return [...rows].sort((left, right) => right.cents - left.cents);
  if (filters.sort === 'payee') return [...rows].sort((left, right) => left.payee.localeCompare(right.payee));
  return rows;
}

function resultsCard(rows, paint) {
  const shown = rows.slice(0, filters.limit);
  return card(
    filters.month === 'all' ? 'All six months' : monthLabel(filters.month),
    `showing ${shown.length} of ${rows.length} matching`,
    [
      ledgerTable(shown),
      rows.length > shown.length
        ? el('button', {
            type: 'button', class: 'btn small', style: 'margin-top:8px',
            text: `Show ${Math.min(60, rows.length - shown.length)} more`,
            onclick: () => { filters.limit += 60; paint(); },
          })
        : null,
    ],
  );
}

function filterBar(book, paint) {
  const months = monthRange(monthOf(book.household.asOf), 6).reverse();
  return el('div', { class: 'filters' }, [
    el('label', { class: 'field grow' }, [
      el('span', { text: 'Search payee, note or category' }),
      el('input', {
        type: 'search', value: filters.text, placeholder: 'e.g. market, piano, fuel',
        oninput: (event) => { filters.text = event.target.value; filters.limit = 40; paint(); },
      }),
    ]),
    selectField('Category', filters.category, [
      { value: 'all', label: 'Every category' },
      ...SPEND_CATEGORIES.map((category) => ({ value: category.id, label: category.name })),
      ...INCOME_CATEGORIES.map((category) => ({ value: category.id, label: `${category.name} (in)` })),
    ], (value) => { filters.category = value; paint(); }),
    selectField('Direction', filters.kind, [
      { value: 'all', label: 'In and out' },
      { value: 'expense', label: 'Money out' },
      { value: 'income', label: 'Money in' },
    ], (value) => { filters.kind = value; paint(); }),
    selectField('Month', filters.month, [
      { value: 'all', label: 'All six months' },
      ...months.map((month) => ({ value: month, label: monthLabel(month) })),
    ], (value) => { filters.month = value; paint(); }),
    selectField('Order', filters.sort, [
      { value: 'date', label: 'Newest first' },
      { value: 'largest', label: 'Largest first' },
      { value: 'payee', label: 'Payee A–Z' },
    ], (value) => { filters.sort = value; paint(); }),
    el('button', {
      type: 'button', class: 'btn small', text: 'Clear filters',
      onclick: () => { Object.assign(filters, { text: '', category: 'all', kind: 'all', month: 'all', sort: 'date', limit: 40 }); paint(); },
    }),
  ]);
}

function tallyLine(rows) {
  const out = sumOf(rows, 'expense');
  const income = sumOf(rows, 'income');
  return [
    el('span', {}, [plural(rows.length, 'line', 'lines'), ' matching']),
    el('span', {}, ['out ', el('strong', { text: money(out) })]),
    el('span', {}, ['in ', el('strong', { text: money(income) })]),
    el('span', {}, ['net ', el('strong', { class: income - out >= 0 ? 'good' : 'bad', text: money(income - out) })]),
    filters.text ? pill(`search: “${filters.text}”`, 'warn') : null,
    filters.category !== 'all' ? pill(categoryName(filters.category), '') : null,
    filters.kind !== 'all' ? pill(filters.kind === 'income' ? 'money in only' : 'money out only', '') : null,
  ];
}

function selectField(label, value, options, onChange) {
  return el('label', { class: 'field' }, [
    el('span', { text: label }),
    el('select', { onchange: (event) => onChange(event.target.value) },
      options.map((option) => el('option', { value: option.value, selected: option.value === value, text: option.label }))),
  ]);
}

function ledgerTable(rows) {
  if (rows.length === 0) {
    return el('p', { class: 'note', text: 'Nothing matches those filters. Clear them, or add the entry you were looking for.' });
  }
  return el('table', { class: 'grid' }, [
    el('thead', {}, [el('tr', {}, [
      el('th', { text: 'Date' }), el('th', { text: 'Payee' }), el('th', { text: 'Category' }),
      el('th', { class: 'al-right', text: 'Out' }), el('th', { class: 'al-right', text: 'In' }), el('th', { text: '' }),
    ])]),
    el('tbody', {}, rows.map(ledgerRow)),
  ]);
}

function ledgerRow(entry) {
  return el('tr', {}, [
    el('td', { class: 'dim', text: `${weekdayLabel(entry.day)} ${dayLabel(entry.day)}` }),
    el('td', {}, [
      el('span', { class: 'dot', style: `background:${categoryColor(entry.category)}` }),
      el('span', { class: 'payee', text: entry.payee }),
      entry.note ? el('small', { class: 'row-sub', text: entry.note }) : null,
      entry.billId ? el('small', { class: 'row-sub', text: 'recurring bill' }) : null,
    ]),
    el('td', {}, [
      el('select', {
        class: 'cat-select', 'aria-label': `Category for ${entry.payee}`,
        onchange: (event) => updateTransaction(entry.id, { category: event.target.value }),
      }, categoriesFor(entry.kind).map((category) => el('option', { value: category.id, selected: category.id === entry.category, text: category.name }))),
    ]),
    el('td', { class: 'al-right' }, [entry.kind === 'expense' ? el('span', { class: 'amount-out', text: money(entry.cents) }) : null]),
    el('td', { class: 'al-right' }, [entry.kind === 'income' ? el('span', { class: 'amount-in', text: money(entry.cents) }) : null]),
    el('td', {}, [el('div', { class: 'row-actions' }, [
      el('a', { class: 'btn small', href: `#/add?edit=${entry.id}`, text: 'Edit' }),
      el('button', { type: 'button', class: 'btn quiet small', title: `Delete ${entry.payee}`, text: '✕', onclick: () => deleteTransaction(entry.id) }),
    ])]),
  ]);
}
