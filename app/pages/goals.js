// Savings goals: what the household is putting money aside for, how far along each one is, and what it needs a month
// to land on time. A contribution here also records the transfer in the ledger.

import { el } from '../core/dom.js';
import { workbook } from '../core/store.js';
import { addGoal, contributeToGoal, deleteGoal } from '../core/actions.js';
import { money, percent, roundMoney, share } from '../core/format.js';
import { monthLabel, shiftMonth, monthOf } from '../core/months.js';
import { goalProgress, monthTotals } from '../core/analytics.js';
import { card, kpi, pageHead, pill, progressBar } from '../ui/widgets.js';

export function render() {
  const book = workbook();
  const asOf = book.household.asOf;
  const saved = book.goals.reduce((total, goal) => total + goal.savedCents, 0);
  const target = book.goals.reduce((total, goal) => total + goal.targetCents, 0);
  const needed = book.goals.reduce((total, goal) => total + goalProgress(goal, asOf).perMonth, 0);
  const thisMonth = monthTotals(book, monthOf(asOf));

  return el('div', { class: 'page' }, [
    pageHead(
      'Savings goals',
      'What the money put by is for. Adding a contribution moves the goal on and writes the transfer into the ledger as a savings line.',
      el('span', { class: 'pill good', text: `${percent(saved, target)} of everything saved for` }),
    ),
    el('div', { class: 'kpi-strip' }, [
      kpi('Put by so far', roundMoney(saved), `across ${book.goals.length} goals`, 'good'),
      kpi('Asked for in all', roundMoney(target), `${money(target - saved)} still to find`),
      kpi('Needed a month', roundMoney(needed), 'to meet every deadline', 'save'),
      kpi('Moved this month', roundMoney(thisMonth.saved), needed > 0 && thisMonth.saved >= needed ? 'ahead of what the goals need' : 'short of what the goals need', thisMonth.saved >= needed ? 'good' : 'spend'),
    ]),
    el('div', { class: 'goal-cards' }, book.goals.map((goal) => goalCard(goal, asOf))),
    card('Start another goal', 'a name, a figure and the month you want it by', [goalForm(asOf)]),
  ]);
}

function goalCard(goal, asOf) {
  const progress = goalProgress(goal, asOf);
  const amount = el('input', { type: 'number', min: '1', step: '10', placeholder: '100', 'aria-label': `Amount to add to ${goal.name}` });
  return el('article', { class: 'goal-card' }, [
    el('div', { class: 'goal-head' }, [
      el('strong', { text: goal.name }),
      progress.done ? pill('reached', 'good') : pill(`by ${monthLabel(goal.deadline)}`, progress.monthsLeft <= 2 ? 'warn' : ''),
    ]),
    el('p', { class: 'note', text: goal.note ?? '' }),
    el('div', { class: 'goal-figures' }, [
      el('span', { text: `${money(goal.savedCents)} of ${money(goal.targetCents)}` }),
      el('strong', { text: percent(goal.savedCents, goal.targetCents) }),
    ]),
    progressBar(share(goal.savedCents, goal.targetCents), progress.done ? '#2f8f68' : '#0f766e'),
    el('div', { class: 'goal-figures' }, [
      el('span', { text: progress.done ? 'Fully funded — spend it on what it was for.' : `${money(progress.short)} to go · ${progress.monthsLeft} months left` }),
      el('span', { text: progress.done ? '' : `${money(progress.perMonth)} a month` }),
    ]),
    el('div', { class: 'goal-form' }, [
      amount,
      el('button', {
        type: 'button', class: 'btn primary small', text: 'Add to goal',
        onclick: () => {
          const cents = Math.round(Number(amount.value) * 100);
          if (Number.isFinite(cents) && cents > 0) contributeToGoal(goal.id, cents, asOf);
        },
      }),
      el('button', { type: 'button', class: 'btn quiet small', title: `Delete ${goal.name}`, text: 'Delete', onclick: () => deleteGoal(goal.id) }),
    ]),
  ]);
}

function goalForm(asOf) {
  const name = el('input', { type: 'text', placeholder: 'e.g. Replace the washing machine', required: true });
  const target = el('input', { type: 'number', min: '1', step: '50', placeholder: '1200', required: true });
  const deadline = el('input', { type: 'month', value: shiftMonth(monthOf(asOf), 12) });
  const note = el('input', { type: 'text', placeholder: 'Why it matters' });
  const status = el('p', { class: 'status' });

  return el('form', { class: 'form-rows', onsubmit: (event) => {
    event.preventDefault();
    const cents = Math.round(Number(target.value) * 100);
    if (!name.value.trim() || !Number.isFinite(cents) || cents <= 0) {
      status.className = 'status err';
      status.textContent = 'A goal needs a name and a figure to aim at.';
      return;
    }
    addGoal({
      name: name.value.trim(), targetCents: cents,
      deadline: /^\d{4}-\d{2}$/.test(deadline.value) ? deadline.value : shiftMonth(monthOf(asOf), 12),
      note: note.value.trim() || undefined,
    });
  } }, [
    el('div', { class: 'form-row' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Goal' }), name]),
      el('label', { class: 'field' }, [el('span', { text: 'Amount needed' }), target]),
    ]),
    el('div', { class: 'form-row' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Wanted by' }), deadline]),
      el('label', { class: 'field' }, [el('span', { text: 'Note' }), note]),
    ]),
    el('div', { class: 'button-row' }, [el('button', { type: 'submit', class: 'btn primary', text: 'Create the goal' })]),
    status,
  ]);
}
