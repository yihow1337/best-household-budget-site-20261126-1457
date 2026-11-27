// The household's categories: the budget lines on one side, the money coming in on the other. The colours here are
// the only place chart colours are chosen, so every chart on the site agrees with every other.

export const SPEND_CATEGORIES = [
  { id: 'housing', name: 'Rent & mortgage', color: '#1d5f8a', fixed: true, tip: 'The fixed roof over everything else.' },
  { id: 'groceries', name: 'Groceries', color: '#0f766e', tip: 'Food shops and the weekly market run.' },
  { id: 'utilities', name: 'Utilities', color: '#2d8f86', fixed: true, tip: 'Power, water, internet and phones.' },
  { id: 'transport', name: 'Transport', color: '#4a57a8', tip: 'Fuel, fares, parking and repairs.' },
  { id: 'kids', name: 'Kids & school', color: '#7c4dab', tip: 'Clubs, lessons, trips and kit.' },
  { id: 'health', name: 'Health', color: '#ab3a6b', tip: 'Prescriptions, dentist, physio.' },
  { id: 'dining', name: 'Eating out', color: '#d1495b', tip: 'Takeaways, cafés, the odd dinner out.' },
  { id: 'leisure', name: 'Leisure', color: '#e08a2e', tip: 'Cinema, hobbies, subscriptions.' },
  { id: 'home', name: 'Home & garden', color: '#7d8c3c', tip: 'Repairs, bits for the house, plants.' },
  { id: 'insurance', name: 'Insurance', color: '#5c6b7a', fixed: true, tip: 'Car, home and life cover.' },
  { id: 'savings', name: 'Savings transfer', color: '#2f8f68', fixed: true, tip: 'Money moved out to the goals.' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary', color: '#0f766e' },
  { id: 'freelance', name: 'Freelance', color: '#2f8f68' },
  { id: 'benefits', name: 'Benefits & credits', color: '#7d8c3c' },
  { id: 'other-income', name: 'Other income', color: '#5c6b7a' },
];

const INDEX = new Map([...SPEND_CATEGORIES, ...INCOME_CATEGORIES].map((category) => [category.id, category]));

export function categoriesFor(kind) {
  return kind === 'income' ? INCOME_CATEGORIES : SPEND_CATEGORIES;
}

export function categoryName(id) {
  return INDEX.get(id)?.name ?? id;
}

export function categoryColor(id) {
  return INDEX.get(id)?.color ?? '#8d99a6';
}

export function categoryTip(id) {
  return INDEX.get(id)?.tip ?? '';
}
