// The small pieces every section is built from: a page heading, a card, a headline figure, a progress bar, a pill
// and a table. Keeping them here is what makes eight sections look like one site.

import { el } from '../core/dom.js';

export function pageHead(title, lede, aside = null) {
  return el('div', { class: 'page-head' }, [
    el('div', {}, [el('h1', { text: title }), el('p', { class: 'lede', text: lede })]),
    aside,
  ]);
}

export function card(title, note, children, extraClass = '') {
  return el('section', { class: `card ${extraClass}`.trim() }, [
    title && el('header', { class: 'card-head' }, [
      el('h2', { text: title }),
      note && el('p', { class: 'card-note' }, [note]),
    ]),
    el('div', { class: 'card-body' }, children),
  ]);
}

export function kpi(label, value, note, tone = '') {
  return el('div', { class: `kpi ${tone}`.trim() }, [
    el('p', { class: 'kpi-label', text: label }),
    el('p', { class: 'kpi-value', text: value }),
    note && el('p', { class: 'kpi-note' }, [note]),
  ]);
}

/** A bar with the month's pace marked on it; one that has gone over its limit is hatched as well as red. */
export function progressBar(fraction, color, marker = null, over = false) {
  const width = Math.min(1, Math.max(0, fraction)) * 100;
  return el('div', { class: 'bar', role: 'presentation' }, [
    el('span', { class: `bar-fill ${over ? 'over' : ''}`.trim(), style: `width:${width.toFixed(1)}%;background:${color}` }),
    marker !== null && el('span', { class: 'bar-pace', style: `left:${(Math.min(1, marker) * 100).toFixed(1)}%` }),
  ]);
}

export function pill(text, tone = '') {
  return el('span', { class: `pill ${tone}`.trim(), text });
}

export function swatch(color, label) {
  return el('span', { class: 'swatch' }, [el('i', { style: `background:${color}` }), label]);
}
