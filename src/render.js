// Building the page's pieces from data.

import { formatPrice, formatDiets } from './format.js';

const template = document.querySelector('#item-template');

/** One menu card from one item, via the <template>. textContent only. */
export function makeCard(item) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.querySelector('.card__name').textContent = item.name;

  const price = card.querySelector('.card__price');
  price.textContent = formatPrice(item.price);
  price.classList.toggle('is-ask', item.price == null);

  card.querySelector('.card__diets').textContent = formatDiets(item.diets);

  const img = card.querySelector('.card__img');
  if (item.image) img.src = item.image;
  else img.remove();
  return card;
}

/** "Mon–Fri 07:30–17:00" as <li>s. */
export function makeHours(hours) {
  return hours.map((h) => {
    const li = document.createElement('li');
    li.textContent = h.open ? `${h.days} ${h.open}–${h.close}` : `${h.days}: ${h.note}`;
    return li;
  });
}
