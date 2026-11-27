// Recurring bills: the month laid out as a calendar with every bill on its day, a list to mark them paid or add a
// new one, and what the whole lot commits the household to each month.

import { el } from '../core/dom.js';
import { workbook } from '../core/store.js';
import { addBill, deleteBill, payBill, unpayBill } from '../core/actions.js';
import { money, percent, roundMoney } from '../core/format.js';
import { dayIn, daysInMonth, firstWeekdayOfMonth, monthLabel, monthOf } from '../core/months.js';
import { billsDueFrom, billsInMonth, monthTotals } from '../core/analytics.js';
import { SPEND_CATEGORIES, categoryColor, categoryName } from '../data/categories.js';
import { card, kpi, pageHead, pill } from '../ui/widgets.js';
import { monthPicker } from '../ui/month-picker.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function render() {
  const book = workbook();
  const month = book.view.month;
  const asOf = book.household.asOf;
  const rows = billsInMonth(book, month);
  const committed = rows.reduce((total, row) => total + row.bill.cents, 0);
  const paid = rows.filter((row) => row.paid).reduce((total, row) => total + row.bill.cents, 0);
  const totals = monthTotals(book, month);
  const due = billsDueFrom(book, asOf);

  return el('div', { class: 'page' }, [
    pageHead(
      `Recurring bills · ${monthLabel(month)}`,
      'The fixed half of the month. Marking a bill paid writes the payment into the ledger, so its category and the month’s totals move with it.',
      monthPicker(book),
    ),
    el('div', { class: 'kpi-strip' }, [
      kpi('Committed each month', roundMoney(committed), `${rows.length} standing bills`),
      kpi('Paid this month', roundMoney(paid), `${rows.filter((row) => row.paid).length} of ${rows.length} settled`, 'good'),
      kpi('Still to pay', money(committed - paid), `${rows.filter((row) => !row.paid).length} waiting`, committed - paid > 0 ? 'spend' : 'good'),
      kpi('Share of income', percent(committed, totals.income || 1), 'of what came in this month', 'save'),
    ]),
    el('div', { class: 'signals' }, due.slice(0, 4).map((row) => pill(
      `${row.bill.name} · ${money(row.bill.cents)} · ${row.overdue ? 'overdue' : row.days === 0 ? 'due today' : `in ${row.days} days`}`,
      row.overdue ? 'bad' : row.days <= 7 ? 'warn' : '',
    ))),
    card(`${monthLabel(month)} calendar`, 'solid chip = paid · dashed chip = still to pay', [
      calendarGrid(month, rows, asOf),
    ]),
    el('div', { class: 'settings-grid' }, [
      card('Every standing bill', `${money(committed)} a month`, [billList(rows, month)]),
      card('Add a recurring bill', 'it will appear on its day every month', [billForm()]),
    ]),
  ]);
}

function calendarGrid(month, rows, asOf) {
  const cells = [];
  for (let blank = 0; blank < firstWeekdayOfMonth(month); blank += 1) cells.push(el('div', { class: 'cal-day blank' }));
  for (let date = 1; date <= daysInMonth(month); date += 1) {
    const day = dayIn(month, date);
    const onThisDay = rows.filter((row) => row.bill.day === date);
    cells.push(el('div', { class: `cal-day ${day === asOf ? 'today' : ''}`.trim() }, [
      el('span', { class: 'cal-date', text: String(date) }),
      onThisDay.map((row) => el('span', {
        class: `cal-chip ${row.paid ? '' : 'unpaid'}`.trim(),
        style: row.paid ? `background:${categoryColor(row.bill.category)}` : null,
        title: `${row.bill.name} · ${money(row.bill.cents)} · ${row.paid ? 'paid' : 'to pay'}`,
        text: `${row.bill.name.split(' ')[0]} ${money(row.bill.cents)}`,
      })),
    ]));
  }
  return el('div', {}, [
    el('div', { class: 'calendar' }, WEEKDAYS.map((name) => el('div', { class: 'cal-head', text: name }))),
    el('div', { class: 'calendar' }, cells),
  ]);
}

function billList(rows, month) {
  return el('div', {}, rows.map((row) => el('div', { class: 'bill-row' }, [
    el('span', {}, [
      el('span', { class: 'dot', style: `background:${categoryColor(row.bill.category)}` }),
      el('strong', { text: row.bill.name }),
    ]),
    el('span', { class: 'dim', text: `${categoryName(row.bill.category)}${row.bill.autopay ? ' · autopay' : ''}` }),
    el('span', { class: 'al-right', text: money(row.bill.cents) }),
    el('span', { class: 'dim', text: `due the ${ordinal(row.bill.day)}` }),
    el('span', { class: 'row-actions' }, [
      row.paid
        ? el('button', { type: 'button', class: 'btn small', title: 'Undo this payment', text: 'Paid ✓', onclick: () => unpayBill(row.bill.id, month) })
        : el('button', { type: 'button', class: 'btn small primary', text: 'Mark paid', onclick: () => payBill(row.bill.id, month) }),
      el('button', { type: 'button', class: 'btn quiet small', title: `Delete ${row.bill.name}`, text: '✕', onclick: () => deleteBill(row.bill.id) }),
    ]),
  ])));
}

function billForm() {
  const name = el('input', { type: 'text', placeholder: 'e.g. Window cleaner', required: true });
  const amount = el('input', { type: 'number', step: '0.01', min: '0.01', placeholder: '0.00', required: true });
  const day = el('input', { type: 'number', min: '1', max: '28', value: '1' });
  const category = el('select', {}, SPEND_CATEGORIES.map((item) => el('option', { value: item.id, text: item.name })));
  const status = el('p', { class: 'status' });

  return el('form', { class: 'form-rows', onsubmit: (event) => {
    event.preventDefault();
    const cents = Math.round(Number(amount.value) * 100);
    if (!name.value.trim() || !Number.isFinite(cents) || cents <= 0) {
      status.className = 'status err';
      status.textContent = 'A bill needs a name and an amount above zero.';
      return;
    }
    addBill({ name: name.value.trim(), category: category.value, cents, day: Math.min(28, Math.max(1, Number(day.value) || 1)), autopay: false });
  } }, [
    el('div', { class: 'form-row' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Bill' }), name]),
      el('label', { class: 'field' }, [el('span', { text: 'Amount' }), amount]),
    ]),
    el('div', { class: 'form-row' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Category' }), category]),
      el('label', { class: 'field' }, [el('span', { text: 'Day of the month' }), day]),
    ]),
    el('div', { class: 'button-row' }, [el('button', { type: 'submit', class: 'btn primary', text: 'Add the bill' })]),
    status,
    el('p', { class: 'note', text: 'Bills are not payments: nothing reaches the ledger until you mark a month paid.' }),
  ]);
}

function ordinal(day) {
  const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
  return `${day}${suffix}`;
}
