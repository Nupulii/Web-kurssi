// Turning data into text. Pure functions: same input, same output, no page,
// no network. These are the easiest code in the world to test (STEP 4).

const euros = new Intl.NumberFormat('en-FI', { style: 'currency', currency: 'EUR' });

/** 3.5 -> "€3.50". A missing price -> "Ask at the counter". */
export function formatPrice(price) {
  if (!price) return 'Ask at the counter';
  return euros.format(price);
}

/** ["vegan", "gluten-free"] -> "vegan, gluten-free". Missing -> "". */
export function formatDiets(diets) {
  return (diets ?? []).join(', ');
}

/** The status line under the search box. */
export function statusText({ shown, total, query }) {
  if (total === 0) {
    return query ? `Nothing on the menu matches “${query}”.` : 'The menu is empty right now.';
  }
  return `Showing ${shown} of ${total}.`;
}
