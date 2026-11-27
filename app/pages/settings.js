// Settings: whose household this is, which currency it counts in, what the workbook treats as today, and the ways
// of getting the data out and back in again. Nothing here leaves the browser.

import { el } from '../core/dom.js';
import { replaceWorkbook, resetToDemo, storageIsWritable, workbook } from '../core/store.js';
import { setHousehold, workbookAsJson } from '../core/actions.js';
import { money } from '../core/format.js';
import { monthOf } from '../core/months.js';
import { card, pageHead } from '../ui/widgets.js';

const CURRENCIES = [
  ['USD', 'US dollar'], ['EUR', 'Euro'], ['GBP', 'Pound sterling'], ['CAD', 'Canadian dollar'],
  ['AUD', 'Australian dollar'], ['NZD', 'New Zealand dollar'], ['CHF', 'Swiss franc'], ['SEK', 'Swedish krona'],
  ['JPY', 'Japanese yen'], ['INR', 'Indian rupee'], ['ZAR', 'South African rand'], ['BRL', 'Brazilian real'],
  ['MXN', 'Mexican peso'], ['SGD', 'Singapore dollar'],
];

export function render() {
  const book = workbook();
  return el('div', { class: 'page' }, [
    pageHead(
      'Settings',
      'Everything is kept in this browser under one key. Export it to keep a copy, import it to move it to another browser.',
      el('span', { class: `pill ${storageIsWritable() ? 'good' : 'warn'}`, text: storageIsWritable() ? 'Saving to this browser' : 'This browser blocks storage' }),
    ),
    el('div', { class: 'settings-grid' }, [
      card('The household', 'shown in the header and on every page', [householdForm(book)]),
      card('The workbook', 'what it holds right now', [workbookFacts(book)]),
    ]),
    el('div', { class: 'settings-grid' }, [
      card('Export', 'a plain JSON file you own', [exportPanel()]),
      card('Import', 'paste a workbook, or pick the file you exported', [importPanel()]),
    ]),
    card('Demo data', 'the household this site ships with', [demoPanel()]),
  ]);
}

function householdForm(book) {
  const name = el('input', { type: 'text', value: book.household.name });
  const people = el('input', { type: 'text', value: book.household.people ?? '' });
  const currency = el('select', {}, CURRENCIES.map(([code, label]) => el('option', { value: code, selected: code === book.household.currency, text: `${code} — ${label}` })));
  const asOf = el('input', { type: 'date', value: book.household.asOf });
  const status = el('p', { class: 'status' });

  return el('form', { class: 'form-rows', onsubmit: (event) => {
    event.preventDefault();
    const day = /^\d{4}-\d{2}-\d{2}$/.test(asOf.value) ? asOf.value : book.household.asOf;
    setHousehold({
      name: name.value.trim() || 'Our household',
      people: people.value.trim(),
      currency: currency.value,
      asOf: day,
    });
    if (monthOf(day) !== monthOf(book.household.asOf)) book.view.month = monthOf(day);
  } }, [
    el('div', { class: 'form-row' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Household name' }), name]),
      el('label', { class: 'field' }, [el('span', { text: 'Who is in it' }), people]),
    ]),
    el('div', { class: 'form-row' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Currency' }), currency]),
      el('label', { class: 'field' }, [el('span', { text: 'Workbook date (what the site treats as today)' }), asOf]),
    ]),
    el('div', { class: 'button-row' }, [el('button', { type: 'submit', class: 'btn primary', text: 'Save settings' })]),
    status,
    el('p', { class: 'note', text: 'Changing the currency re-formats every figure on the site; the amounts themselves are untouched.' }),
  ]);
}

function workbookFacts(book) {
  const bytes = new Blob([workbookAsJson()]).size;
  const spent = book.transactions.filter((entry) => entry.kind === 'expense').reduce((total, entry) => total + entry.cents, 0);
  const rows = [
    ['Transactions', String(book.transactions.length)],
    ['Recurring bills', String(book.bills.length)],
    ['Savings goals', String(book.goals.length)],
    ['Budget lines with a limit', String(Object.values(book.budgets).filter((limit) => limit > 0).length)],
    ['Spending recorded in all', money(spent)],
    ['Size in this browser', `${(bytes / 1024).toFixed(1)} KiB`],
    ['Storage key', 'hearthwise.workbook.v1'],
  ];
  return el('ul', { class: 'stat-rows' }, rows.map(([label, value]) => el('li', {}, [el('span', { text: label }), el('strong', { text: value })])));
}

function exportPanel() {
  const area = el('textarea', { readonly: true, value: workbookAsJson(), 'aria-label': 'Workbook as JSON' });
  const status = el('p', { class: 'status' });
  return el('div', {}, [
    el('div', { class: 'button-row', style: 'margin-top:0' }, [
      el('button', { type: 'button', class: 'btn primary', text: 'Download JSON', onclick: () => downloadWorkbook(status) }),
      el('button', { type: 'button', class: 'btn', text: 'Select all', onclick: () => { area.focus(); area.select(); } }),
    ]),
    status,
    area,
  ]);
}

function downloadWorkbook(status) {
  const url = URL.createObjectURL(new Blob([workbookAsJson()], { type: 'application/json' }));
  const link = el('a', { href: url, download: `hearthwise-${workbook().household.asOf}.json` });
  link.click();
  URL.revokeObjectURL(url);
  status.className = 'status ok';
  status.textContent = 'Saved to your downloads as a plain JSON file.';
}

function importPanel() {
  const area = el('textarea', { placeholder: '{ "version": 1, "household": … }', 'aria-label': 'Workbook JSON to import' });
  const file = el('input', { type: 'file', accept: '.json,application/json' });
  const status = el('p', { class: 'status' });
  file.addEventListener('change', () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    chosen.text().then((text) => {
      area.value = text;
      status.className = 'status ok';
      status.textContent = `Read ${chosen.name}. Check it, then import it.`;
    });
  });
  return el('div', {}, [
    area,
    el('div', { class: 'button-row' }, [
      el('button', { type: 'button', class: 'btn primary', text: 'Import this workbook', onclick: () => tryImport(area.value, status) }),
      file,
    ]),
    status,
  ]);
}

function tryImport(text, status) {
  try {
    const parsed = JSON.parse(text);
    if (parsed.version !== 1 || !Array.isArray(parsed.transactions) || !parsed.household) throw new Error('not a Hearthwise workbook');
    replaceWorkbook(parsed);
  } catch (problem) {
    status.className = 'status err';
    status.textContent = `That did not import: ${problem.message}.`;
  }
}

function demoPanel() {
  const status = el('p', { class: 'status' });
  return el('div', {}, [
    el('p', { class: 'note' }, [
      'The figures on this site are a seeded demo household — ',
      el('strong', { text: 'The Marsh household' }),
      ': six months of pay, bills, shopping and savings built from one fixed seed, so every visitor sees the same ledger. Reset it whenever you like, or clear it and keep your own.',
    ]),
    el('div', { class: 'button-row' }, [
      el('button', { type: 'button', class: 'btn primary', text: 'Reset the demo household', onclick: () => resetToDemo() }),
      el('button', { type: 'button', class: 'btn', text: 'Clear it and start empty', onclick: () => startEmpty(status) }),
    ]),
    status,
  ]);
}

function startEmpty(status) {
  const book = workbook();
  replaceWorkbook({
    version: 1,
    household: { name: 'Our household', currency: book.household.currency, asOf: book.household.asOf, people: '', demo: false },
    view: { month: monthOf(book.household.asOf) },
    budgets: {},
    bills: [],
    goals: [],
    transactions: [],
    seq: 0,
  });
  status.className = 'status ok';
  status.textContent = 'Cleared. Add your first transaction and set your limits.';
}
