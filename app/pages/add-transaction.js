// Adding or editing one entry. Saving tells you straight away what it did to the category's budget, which is the
// whole point of writing it down.

import { el, replaceChildren } from '../core/dom.js';
import { workbook } from '../core/store.js';
import { addTransaction, updateTransaction } from '../core/actions.js';
import { money, percent } from '../core/format.js';
import { budgetLines } from '../core/analytics.js';
import { dayLabel } from '../core/months.js';
import { categoriesFor, categoryColor, categoryName, categoryTip } from '../data/categories.js';
import { card, pageHead } from '../ui/widgets.js';

const QUICK_PICKS = [
  { payee: 'Fernhill Market', category: 'groceries', cents: 6400 },
  { payee: 'Westgate Fuel', category: 'transport', cents: 5200 },
  { payee: 'Pepperpot Kitchen', category: 'dining', cents: 2800 },
  { payee: 'Ashvale Pharmacy', category: 'health', cents: 1900 },
  { payee: 'Rowan — design invoice', category: 'freelance', cents: 85000, kind: 'income' },
];

// What the last save did, kept here so it survives the repaint the save itself sets off.
let feedback = null;

export function render(route) {
  const book = workbook();
  const editing = book.transactions.find((entry) => entry.id === route.query.get('edit')) ?? null;
  const draft = editing
    ? { ...editing, amount: (editing.cents / 100).toFixed(2) }
    : { day: feedback?.day ?? book.household.asOf, kind: 'expense', category: feedback?.category ?? 'groceries', payee: '', amount: '', note: '' };

  const status = el('p', { class: `status ${feedback ? feedback.tone : ''}`.trim(), text: feedback ? feedback.text : '' });
  const form = entryForm(draft, editing, status);
  if (feedback) requestAnimationFrame(() => form.querySelector('input[name=payee]')?.focus());

  return el('div', { class: 'page' }, [
    pageHead(
      editing ? 'Edit an entry' : 'Add a transaction',
      editing
        ? `Changing ${editing.payee} of ${dayLabel(editing.day)} — saving re-works the month's totals and budgets.`
        : 'One line at a time: the date, who it went to, how much, and which budget line it belongs on.',
      el('a', { class: 'btn', href: '#/transactions', text: 'Back to the ledger' }),
    ),
    el('div', { class: 'settings-grid' }, [
      card(editing ? 'Entry details' : 'New entry', 'all fields but the note are needed', [form, status]),
      card('Budget room this month', 'before this entry', [budgetRoom(book)]),
    ]),
    editing ? null : card('Quick entries', 'the ones this household writes down most', [quickPicks(form)]),
  ]);
}

function entryForm(draft, editing, status) {
  const field = (label, control) => el('label', { class: 'field' }, [el('span', { text: label }), control]);
  const kindSelect = el('select', { name: 'kind', onchange: () => refreshCategories() },
    [['expense', 'Money out'], ['income', 'Money in']].map(([value, label]) => el('option', { value, selected: draft.kind === value, text: label })));
  const categorySelect = el('select', { name: 'category' });
  const tip = el('p', { class: 'note' });

  const refreshCategories = (wanted = draft.category) => {
    const options = categoriesFor(kindSelect.value);
    const chosen = options.some((category) => category.id === wanted) ? wanted : options[0].id;
    replaceChildren(categorySelect, options.map((category) => el('option', { value: category.id, selected: category.id === chosen, text: category.name })));
    tip.textContent = categoryTip(chosen) || 'Money coming into the household.';
  };
  categorySelect.addEventListener('change', () => { tip.textContent = categoryTip(categorySelect.value) || 'Money coming into the household.'; });
  refreshCategories();

  const dayInput = el('input', { type: 'date', name: 'day', value: draft.day, required: true });
  const payeeInput = el('input', { type: 'text', name: 'payee', value: draft.payee, placeholder: 'Who was paid, or who paid you', required: true });
  const amountInput = el('input', { type: 'number', name: 'amount', value: draft.amount, step: '0.01', min: '0.01', placeholder: '0.00', required: true });
  const noteInput = el('input', { type: 'text', name: 'note', value: draft.note ?? '', placeholder: 'Optional — what it was for' });

  const form = el('form', { class: 'form-rows', novalidate: true, onsubmit: (event) => {
    event.preventDefault();
    const cents = Math.round(Number(amountInput.value) * 100);
    if (!payeeInput.value.trim()) return fail(status, 'Give the entry a payee so you can find it later.');
    if (!Number.isFinite(cents) || cents <= 0) return fail(status, 'Enter an amount larger than zero.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dayInput.value)) return fail(status, 'Pick a date for the entry.');
    const entry = {
      day: dayInput.value, kind: kindSelect.value, category: categorySelect.value,
      payee: payeeInput.value.trim(), cents, note: noteInput.value.trim() || undefined,
    };
    if (editing) {
      feedback = null;
      updateTransaction(editing.id, entry);
      location.hash = '#/transactions';
      return undefined;
    }
    addTransaction(entry);
    feedback = { tone: 'ok', text: savedMessage(entry), day: entry.day, category: entry.category };
    return undefined;
  } }, [
    el('div', { class: 'form-row' }, [field('Date', dayInput), field('Direction', kindSelect)]),
    el('div', { class: 'form-row' }, [field('Payee', payeeInput), field('Amount', amountInput)]),
    el('div', { class: 'form-row' }, [field('Category', categorySelect), field('Note', noteInput)]),
    tip,
    el('div', { class: 'button-row' }, [
      el('button', { type: 'submit', class: 'btn primary', text: editing ? 'Save changes' : 'Save entry' }),
      el('button', { type: 'reset', class: 'btn', text: 'Clear the form' }),
    ]),
  ]);

  form.fillWith = (pick) => {
    kindSelect.value = pick.kind ?? 'expense';
    refreshCategories(pick.category);
    payeeInput.value = pick.payee;
    amountInput.value = (pick.cents / 100).toFixed(2);
    amountInput.focus();
  };
  return form;
}

function fail(status, message) {
  status.className = 'status err';
  status.textContent = message;
  return undefined;
}

/** The line the form shows after a save: what the entry did to that category's budget. */
function savedMessage(entry) {
  const line = budgetLines(workbook(), entry.day.slice(0, 7)).find((row) => row.id === entry.category);
  if (entry.kind === 'income') {
    return `Saved ${money(entry.cents)} in from ${entry.payee}. The month's income and left-over figures have moved.`;
  }
  if (line && line.limit > 0) {
    return `Saved ${money(entry.cents)} to ${categoryName(entry.category)} — now ${money(line.used)} of ${money(line.limit)} (${percent(line.used, line.limit)}), ${line.over ? `${money(-line.left)} over.` : `${money(line.left)} left.`}`;
  }
  return `Saved ${money(entry.cents)} to ${categoryName(entry.category)}.`;
}

function budgetRoom(book) {
  const lines = budgetLines(book, book.view.month).filter((line) => line.limit > 0);
  return el('ul', { class: 'stat-rows' }, lines.slice(0, 8).map((line) => el('li', {}, [
    el('span', {}, [el('i', { class: 'legend-dot', style: `background:${categoryColor(line.id)};margin-right:7px` }), line.name]),
    el('strong', { class: line.over ? 'bad' : '', text: line.over ? `${money(-line.left)} over` : `${money(line.left)} left` }),
  ])));
}

function quickPicks(form) {
  return el('div', { class: 'signals' }, QUICK_PICKS.map((pick) => el('button', {
    type: 'button', class: 'btn small', text: `${pick.payee} · ${money(pick.cents)}`,
    onclick: () => form.fillWith(pick),
  })));
}
