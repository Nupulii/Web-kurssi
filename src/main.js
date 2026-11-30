// The page: wires the modules together. The only file the HTML loads;
// the browser follows the imports and loads the rest.

import { PAGE_SIZE } from './config.js';
import { apiUrl, getJSON, getWithRetry } from './api.js';
import { statusText } from './format.js';
import { makeCard, makeHours } from './render.js';

console.log('main.js is loaded as a module');

const els = {
  special: document.querySelector('#special'),
  hours: document.querySelector('#hours-list'),
  address: document.querySelector('#address'),
  status: document.querySelector('#menu-status'),
  list: document.querySelector('#menu-list'),
  more: document.querySelector('#more'),
  search: document.querySelector('#search'),
};

let next = null;
let query = '';

function showStatus(text, { error = false } = {}) {
  els.status.textContent = text;
  els.status.classList.toggle('is-error', error);
}

async function showCafe() {
  try {
    const cafe = await getJSON(apiUrl('/customer'));
    els.special.textContent = cafe.special;
    els.hours.append(...makeHours(cafe.hours));
    els.address.textContent = cafe.address;
  } catch (error) {
    console.error(error);
    els.address.textContent = 'Opening hours could not be loaded. Call us: 06 123 4567.';
  }
}

async function loadMenu({ more = false } = {}) {
  if (!more) els.list.replaceChildren();
  showStatus('Loading the menu…');
  els.list.setAttribute('aria-busy', 'true');
  els.more.hidden = true;
  try {
    const url = apiUrl('/items', { limit: PAGE_SIZE, cursor: more ? next : null, q: query });
    const page = await getWithRetry(url, {
      onWait: (s) => showStatus(`The kitchen is busy. Trying again in ${s} s…`),
    });
    els.list.append(...page.items.map(makeCard));
    next = page.next;
    els.more.hidden = next == null;
    showStatus(statusText({ shown: els.list.children.length, total: page.total, query }));
  } catch (error) {
    console.error(error);
    showStatus('The menu could not be loaded. Try again in a moment.', { error: true });
  } finally {
    els.list.removeAttribute('aria-busy');
  }
}

els.more.addEventListener('click', () => loadMenu({ more: true }));
els.search.addEventListener('submit', (event) => {
  event.preventDefault();
  query = new FormData(els.search).get('q').trim();
  loadMenu();
});

showCafe();
loadMenu();
