// The frame around every section: which tab is lit, and the household the header names.

import { workbook, storageIsWritable } from '../core/store.js';

export function highlightTab(name) {
  const wanted = name === '' ? '#/' : `#/${name}`;
  for (const link of document.querySelectorAll('#tabs a')) {
    const active = link.getAttribute('href') === wanted;
    link.classList.toggle('on', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

export function refreshHeader() {
  const chip = document.getElementById('household-name');
  if (chip) chip.textContent = workbook().household.name;
  const banner = document.getElementById('demo-chip');
  if (banner && !storageIsWritable()) banner.textContent = 'Demo data · this browser blocks storage, so edits last for this visit';
  document.title = `Hearthwise · ${workbook().household.name}`;
}
