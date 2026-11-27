// Hash routing. Each section is its own module, fetched by import() the first time you open it, so the first load
// carries the shell alone.

import { replaceChildren } from './dom.js';
import { highlightTab } from '../ui/shell.js';

const PAGES = {
  '': () => import('../pages/dashboard.js'),
  transactions: () => import('../pages/transactions.js'),
  add: () => import('../pages/add-transaction.js'),
  budgets: () => import('../pages/budgets.js'),
  bills: () => import('../pages/bills.js'),
  goals: () => import('../pages/goals.js'),
  reports: () => import('../pages/reports.js'),
  settings: () => import('../pages/settings.js'),
};

let mount = null;
let route = { name: '', query: new URLSearchParams() };

export function routeFromHash(hash = location.hash) {
  const [path, search = ''] = hash.replace(/^#\/?/, '').split('?');
  const name = path.replace(/\/$/, '');
  return { name: name in PAGES ? name : '', query: new URLSearchParams(search) };
}

export function startRouter(node) {
  mount = node;
  window.addEventListener('hashchange', () => {
    route = routeFromHash();
    paint(true);
  });
  route = routeFromHash();
  paint(true);
}

/** Draw the current section again — what every workbook change calls. */
export function repaint() {
  paint(false);
}

export function navigateTo(path) {
  location.hash = path;
}

async function paint(moved) {
  if (!mount) return;
  const section = await PAGES[route.name]();
  highlightTab(route.name);
  replaceChildren(mount, section.render(route));
  if (moved) window.scrollTo(0, 0);
}
