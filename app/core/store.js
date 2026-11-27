// The workbook: one JSON object (household, transactions, budgets, bills, goals) kept in localStorage under one key.
// Every page reads it through workbook() and changes it through edit(), which saves and tells the listeners, so a
// change on one page is on every other page the moment you get there.

const STORAGE_KEY = 'hearthwise.workbook.v1';
const listeners = new Set();

let state = null;
let storageWorks = true;

export function workbook() {
  return state;
}

/** Load the saved workbook, or seed the demo household on a first visit. */
export async function openWorkbook() {
  const saved = readStorage();
  if (saved && saved.version === 1 && Array.isArray(saved.transactions)) {
    state = saved;
    return state;
  }
  const { buildDemoWorkbook } = await import('../data/demo-household.js');
  state = buildDemoWorkbook();
  writeStorage();
  return state;
}

/** Re-seed the demo household, throwing away whatever is saved. */
export async function resetToDemo() {
  const { buildDemoWorkbook } = await import('../data/demo-household.js');
  state = buildDemoWorkbook();
  writeStorage();
  announce();
}

/** Run a change against the workbook, then save it and repaint the page. */
export function edit(change) {
  const result = change(state);
  writeStorage();
  announce();
  return result;
}

export function replaceWorkbook(next) {
  state = next;
  writeStorage();
  announce();
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function nextId(prefix) {
  state.seq += 1;
  return `${prefix}-${state.seq}`;
}

export function storageIsWritable() {
  return storageWorks;
}

function announce() {
  for (const listener of listeners) listener(state);
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    storageWorks = false;
    return null;
  }
}

function writeStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    storageWorks = false;
  }
}
