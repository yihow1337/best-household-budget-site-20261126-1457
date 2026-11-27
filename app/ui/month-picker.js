// One month at a time: the control the dashboard, the ledger, the budgets and the bill calendar share. The chosen
// month lives in the workbook, so stepping back a month on one page keeps you there on the next.

import { el } from '../core/dom.js';
import { setViewMonth } from '../core/actions.js';
import { monthLabel, shiftMonth } from '../core/months.js';
import { monthOf } from '../core/months.js';

export function monthPicker(book, label = 'Month') {
  const month = book.view.month;
  const atLatest = month >= monthOf(book.household.asOf);
  return el('div', { class: 'month-picker' }, [
    el('span', { class: 'month-picker-label', text: label }),
    el('button', { type: 'button', class: 'step', title: 'Previous month', onclick: () => setViewMonth(shiftMonth(month, -1)), text: '‹' }),
    el('strong', { class: 'month-picker-value', text: monthLabel(month) }),
    el('button', { type: 'button', class: 'step', title: 'Next month', onclick: () => setViewMonth(shiftMonth(month, 1)), text: '›' }),
    !atLatest && el('button', { type: 'button', class: 'link-button', onclick: () => setViewMonth(monthOf(book.household.asOf)), text: 'Back to this month' }),
  ]);
}
