// Every figure the pages show is worked out here, from the workbook alone: month totals, category spending, budget
// lines, trends, bills falling due and goal progress. Add, edit or delete one transaction and all of them move.

import { SPEND_CATEGORIES } from '../data/categories.js';
import { dayIn, daysInMonth, monthOf, shiftMonth } from './months.js';

export function inMonth(transactions, month) {
  return transactions.filter((entry) => entry.day.startsWith(month));
}

export function sumOf(transactions, kind) {
  return transactions.reduce((total, entry) => (entry.kind === kind ? total + entry.cents : total), 0);
}

/** Headline figures for one month: what came in, what went out, what is left and how much was put by. */
export function monthTotals(book, month) {
  const entries = inMonth(book.transactions, month);
  const income = sumOf(entries, 'income');
  const spend = sumOf(entries, 'expense');
  const saved = entries.reduce((total, entry) => (entry.category === 'savings' ? total + entry.cents : total), 0);
  return { month, entries, income, spend, net: income - spend, saved, count: entries.length };
}

export function spendByCategory(transactions) {
  const totals = new Map();
  for (const entry of transactions) {
    if (entry.kind !== 'expense') continue;
    totals.set(entry.category, (totals.get(entry.category) ?? 0) + entry.cents);
  }
  return totals;
}

/** One line per budgeted category: its limit, what is spent, what is left and whether it is over. */
export function budgetLines(book, month) {
  const spent = spendByCategory(inMonth(book.transactions, month));
  return SPEND_CATEGORIES.map((category) => {
    const limit = book.budgets[category.id] ?? 0;
    const used = spent.get(category.id) ?? 0;
    return {
      id: category.id,
      name: category.name,
      color: category.color,
      fixed: Boolean(category.fixed),
      limit,
      used,
      left: limit - used,
      fraction: limit > 0 ? used / limit : 0,
      over: limit > 0 && used > limit,
    };
  }).sort((left, right) => right.used - left.used);
}

/** Lines spending faster than the month is passing — the fixed ones, paid up front by design, are left out. */
export function linesAheadOfPace(lines, pace, slack = 0.15) {
  return lines.filter((line) => !line.fixed && !line.over && line.limit > 0 && line.used > 0 && line.fraction > pace + slack);
}

export function budgetRollup(lines) {
  const limit = lines.reduce((total, line) => total + line.limit, 0);
  const used = lines.reduce((total, line) => total + line.used, 0);
  return { limit, used, left: limit - used, over: lines.filter((line) => line.over).length };
}

export function monthlySeries(book, months) {
  return months.map((month) => {
    const totals = monthTotals(book, month);
    return { month, income: totals.income, spend: totals.spend, net: totals.net, saved: totals.saved };
  });
}

export function categorySeries(book, months, categoryId) {
  return months.map((month) => {
    const entries = inMonth(book.transactions, month).filter((entry) => entry.category === categoryId);
    return { month, value: entries.reduce((total, entry) => total + entry.cents, 0) };
  });
}

export function topPayees(transactions, howMany) {
  const totals = new Map();
  for (const entry of transactions) {
    if (entry.kind !== 'expense') continue;
    const row = totals.get(entry.payee) ?? { payee: entry.payee, cents: 0, count: 0, category: entry.category };
    row.cents += entry.cents;
    row.count += 1;
    totals.set(entry.payee, row);
  }
  return [...totals.values()].sort((left, right) => right.cents - left.cents).slice(0, howMany);
}

/** How far through the month the workbook's date is — what "on pace" is measured against. */
export function monthProgress(month, asOf) {
  if (month < monthOf(asOf)) return 1;
  if (month > monthOf(asOf)) return 0;
  return Number(asOf.slice(8)) / daysInMonth(month);
}

/** Bills still to be paid, nearest first: overdue ones, then the rest of this month, then next month's. */
export function billsDueFrom(book, asOf) {
  const thisMonth = monthOf(asOf);
  const rows = [];
  for (const month of [thisMonth, shiftMonth(thisMonth, 1)]) {
    for (const bill of book.bills) {
      if (bill.paid.includes(month)) continue;
      const due = dayIn(month, bill.day);
      rows.push({ bill, month, due, days: daysBetween(asOf, due), overdue: due < asOf });
    }
  }
  return rows.sort((left, right) => (left.due < right.due ? -1 : 1));
}

export function billsInMonth(book, month) {
  return book.bills
    .map((bill) => ({ bill, due: dayIn(month, bill.day), paid: bill.paid.includes(month) }))
    .sort((left, right) => left.bill.day - right.bill.day);
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

export function goalProgress(goal, asOf) {
  const monthsLeft = Math.max(0, monthsApart(monthOf(asOf), goal.deadline));
  const short = Math.max(0, goal.targetCents - goal.savedCents);
  return {
    fraction: goal.targetCents > 0 ? Math.min(1, goal.savedCents / goal.targetCents) : 0,
    short,
    monthsLeft,
    perMonth: monthsLeft > 0 ? Math.ceil(short / monthsLeft) : short,
    done: goal.savedCents >= goal.targetCents,
  };
}

export function monthsApart(from, to) {
  const [fromYear, fromMonth] = from.split('-').map(Number);
  const [toYear, toMonth] = to.split('-').map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
}

export function savingsRate(income, spend) {
  if (income <= 0) return 0;
  return (income - spend) / income;
}
