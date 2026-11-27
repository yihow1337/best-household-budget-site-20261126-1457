// Everything a household does to its workbook. Each action saves and repaints through store.edit(), so a bill marked
// paid here shows up in the month's totals, in its budget line and in every chart at once.

import { edit, nextId, workbook } from './store.js';
import { dayIn } from './months.js';

function byNewestFirst(left, right) {
  return left.day < right.day ? 1 : left.day > right.day ? -1 : left.id < right.id ? 1 : -1;
}

export function addTransaction(draft) {
  return edit((book) => {
    const entry = { id: nextId('tx'), ...draft };
    book.transactions.push(entry);
    book.transactions.sort(byNewestFirst);
    return entry;
  });
}

export function updateTransaction(id, patch) {
  edit((book) => {
    const entry = book.transactions.find((row) => row.id === id);
    if (!entry) return;
    Object.assign(entry, patch);
    book.transactions.sort(byNewestFirst);
  });
}

export function deleteTransaction(id) {
  edit((book) => {
    book.transactions = book.transactions.filter((row) => row.id !== id);
  });
}

export function setBudget(categoryId, cents) {
  edit((book) => {
    book.budgets[categoryId] = Math.max(0, Math.round(cents));
  });
}

export function setViewMonth(month) {
  edit((book) => {
    book.view.month = month;
  });
}

export function setHousehold(patch) {
  edit((book) => {
    Object.assign(book.household, patch);
  });
}

/** Marking a bill paid writes the payment into the ledger, which is what makes the budgets move. */
export function payBill(billId, month) {
  edit((book) => {
    const bill = book.bills.find((row) => row.id === billId);
    if (!bill || bill.paid.includes(month)) return;
    bill.paid.push(month);
    book.transactions.push({
      id: nextId('tx'),
      day: dayIn(month, bill.day),
      kind: 'expense',
      category: bill.category,
      payee: bill.name,
      cents: bill.cents,
      billId: bill.id,
    });
    book.transactions.sort(byNewestFirst);
  });
}

export function unpayBill(billId, month) {
  edit((book) => {
    const bill = book.bills.find((row) => row.id === billId);
    if (!bill) return;
    bill.paid = bill.paid.filter((entry) => entry !== month);
    book.transactions = book.transactions.filter((row) => !(row.billId === billId && row.day.startsWith(month)));
  });
}

export function addBill(draft) {
  edit((book) => {
    book.bills.push({ id: nextId('bill'), paid: [], ...draft });
    book.bills.sort((left, right) => left.day - right.day);
  });
}

export function deleteBill(billId) {
  edit((book) => {
    book.bills = book.bills.filter((row) => row.id !== billId);
  });
}

/** A contribution both moves the goal on and records the transfer out of the current account. */
export function contributeToGoal(goalId, cents, day) {
  edit((book) => {
    const goal = book.goals.find((row) => row.id === goalId);
    if (!goal) return;
    goal.savedCents += cents;
    book.transactions.push({
      id: nextId('tx'),
      day,
      kind: 'expense',
      category: 'savings',
      payee: `Into "${goal.name}"`,
      cents,
      goalId,
    });
    book.transactions.sort(byNewestFirst);
  });
}

export function addGoal(draft) {
  edit((book) => {
    book.goals.push({ id: nextId('goal'), savedCents: 0, ...draft });
  });
}

export function deleteGoal(goalId) {
  edit((book) => {
    book.goals = book.goals.filter((row) => row.id !== goalId);
  });
}

export function workbookAsJson() {
  return JSON.stringify(workbook(), null, 2);
}
