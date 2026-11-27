// The demo household, built the same way every time. A fixed seed drives one small random generator, so the six
// months of ledger below are plausible rather than tidy, and identical in every browser that opens the site. Reset it
// (or clear it and start your own) from Settings.

import { dayIn, daysInMonth, monthRange, monthOf } from '../core/months.js';

const AS_OF = '2026-11-26';
const MONTHS = monthRange(monthOf(AS_OF), 6);

const RECURRING = [
  { id: 'bill-rent', name: 'Rent — Fernhill Lane', category: 'housing', cents: 165000, day: 1, autopay: true },
  { id: 'bill-transit', name: 'Transit passes (2)', category: 'transport', cents: 9200, day: 2, autopay: true },
  { id: 'bill-club', name: 'After-school club', category: 'kids', cents: 32000, day: 3, autopay: false },
  { id: 'bill-broadband', name: 'Broadband & two mobiles', category: 'utilities', cents: 9600, day: 4, autopay: true },
  { id: 'bill-power', name: 'Electricity & gas', category: 'utilities', cents: 14800, day: 6, autopay: true },
  { id: 'bill-cover', name: 'Insurance — car & home', category: 'insurance', cents: 18200, day: 9, autopay: true },
  { id: 'bill-water', name: 'Water', category: 'utilities', cents: 4200, day: 11, autopay: true },
  { id: 'bill-gym', name: 'Swim & gym membership', category: 'leisure', cents: 3800, day: 12, autopay: true },
  { id: 'bill-savings', name: 'Savings standing order', category: 'savings', cents: 50000, day: 16, autopay: true },
  { id: 'bill-stream', name: 'Streaming bundle', category: 'leisure', cents: 2350, day: 18, autopay: true },
  { id: 'bill-piano', name: 'Piano lessons (Ivy)', category: 'kids', cents: 6400, day: 21, autopay: false },
];

const VARIABLE = [
  { category: 'groceries', payees: ['Fernhill Market', 'Greenway Grocer', 'Oakbridge Co-op', 'Saturday farm stall'], count: [8, 10], cents: [3600, 11200] },
  { category: 'dining', payees: ['Pepperpot Kitchen', 'The Blue Kettle', 'Noodle Yard', 'Corner Bakery'], count: [4, 7], cents: [1250, 6400] },
  { category: 'transport', payees: ['Westgate Fuel', 'City Parking', 'Bike repair shop'], count: [2, 4], cents: [1800, 7200] },
  { category: 'home', payees: ['Hardware & Paint Co', 'Garden centre', 'Linen shop'], count: [1, 3], cents: [1600, 13500] },
  { category: 'kids', payees: ['School dinners', 'Swimming kit', 'Book fair', 'Birthday present'], count: [1, 3], cents: [1100, 7800] },
  { category: 'leisure', payees: ['Harbour Cinema', 'Craft supplies', 'Bowling night'], count: [1, 3], cents: [900, 5200] },
  { category: 'health', payees: ['Ashvale Pharmacy', 'Dental check-up', 'Physio session'], count: [1, 2], cents: [1500, 9000] },
];

const BUDGETS = {
  housing: 165000, groceries: 72000, utilities: 30000, transport: 26000, kids: 40000,
  health: 12000, dining: 18000, leisure: 12000, home: 15000, insurance: 18200, savings: 50000,
};

const GOALS = [
  { id: 'goal-buffer', name: 'Three months of bills', targetCents: 960000, savedCents: 642000, deadline: '2027-08', note: 'The cushion that keeps a bad month from becoming a bad year.' },
  { id: 'goal-coast', name: 'Week at the coast', targetCents: 240000, savedCents: 131000, deadline: '2027-07', note: 'Cottage, train fares and ice cream for four.' },
  { id: 'goal-boiler', name: 'Boiler replacement', targetCents: 300000, savedCents: 74000, deadline: '2027-12', note: 'The old one is on borrowed time.' },
  { id: 'goal-car', name: 'Next car, paid outright', targetCents: 750000, savedCents: 298000, deadline: '2028-03', note: 'No finance this time.' },
];

/** Deterministic 32-bit generator: one seed, the same ledger every visit. */
function randomFrom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDemoWorkbook() {
  const random = randomFrom(20261126);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const between = (low, high) => low + Math.floor(random() * (high - low + 1));
  const transactions = [];
  const bills = RECURRING.map((bill) => ({ ...bill, paid: [] }));
  let seq = 0;
  const add = (day, kind, category, payee, cents, extra = {}) => {
    seq += 1;
    transactions.push({ id: `tx-${seq}`, day, kind, category, payee, cents, ...extra });
  };

  for (const month of MONTHS) {
    const last = month === MONTHS.at(-1) ? Number(AS_OF.slice(8)) : daysInMonth(month);
    const upTo = (day) => Math.min(day, last) === day;

    if (upTo(12)) add(dayIn(month, 12), 'income', 'salary', 'Dana — Brightwater Clinic', 231000, { note: 'Salary, first half of the month' });
    if (upTo(26)) add(dayIn(month, 26), 'income', 'salary', 'Dana — Brightwater Clinic', 231000, { note: 'Salary, second half of the month' });
    if (upTo(8)) add(dayIn(month, 8), 'income', 'benefits', 'Child benefit', 14000);
    const invoiceDay = between(16, 23);
    if (upTo(invoiceDay)) add(dayIn(month, invoiceDay), 'income', 'freelance', 'Rowan — design invoice', between(52000, 142000), { note: 'Studio work, paid on receipt' });

    // In the month in hand the bills nobody has set to pay themselves are left unsettled, which is exactly the
    // household's own position: the calendar shows them dashed and waiting to be marked paid.
    const settles = (bill) => bill.autopay || month !== MONTHS.at(-1);
    for (const bill of bills) {
      if (!upTo(bill.day) || !settles(bill)) continue;
      const drift = bill.category === 'utilities' ? between(-900, 1800) : 0;
      add(dayIn(month, bill.day), 'expense', bill.category, bill.name, bill.cents + drift, { billId: bill.id });
      bill.paid.push(month);
    }

    for (const line of VARIABLE) {
      const howMany = between(line.count[0], line.count[1]);
      for (let index = 0; index < howMany; index += 1) {
        const day = between(1, daysInMonth(month));
        if (!upTo(day)) continue;
        add(dayIn(month, day), 'expense', line.category, pick(line.payees), between(line.cents[0], line.cents[1]));
      }
    }
  }

  transactions.sort((left, right) => (left.day < right.day ? 1 : left.day > right.day ? -1 : 0));

  return {
    version: 1,
    household: { name: 'The Marsh household', currency: 'USD', asOf: AS_OF, people: 'Dana, Rowan, Ivy and Fen', demo: true },
    view: { month: MONTHS.at(-1) },
    budgets: { ...BUDGETS },
    bills,
    goals: GOALS.map((goal) => ({ ...goal })),
    transactions,
    seq: seq + 100,
  };
}
