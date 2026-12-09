const API = 'https://vectorsigma.org/briefer/api/v1';
const CUSTOMER = 4;
const ITEMS_URL = `${API}/items?customer=${CUSTOMER}&lang=fi&limit=4`;
const CUSTOMER_URL = `${API}/customer?customer=${CUSTOMER}&lang=fi`;
const search = document.getElementById('search');

async function fetchJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const response = await fetch(url);
    if (response.status === 429) {
      const wait = Number(response.headers.get('Retry-After')) || 2;
      await new Promise(resolve => setTimeout(resolve, wait * 1000));
      continue;
    }
    if (!response.ok) throw new Error(`Virhe ${response.status}`);
    return response.json();
  }
  throw new Error('Palvelin on liian kiireinen. Yritä myöhemmin uudelleen.');
}
let closedDates = [];

function formatDate(iso) {
  const [year, month, day] = iso.split('-');
  return `${Number(day)}.${Number(month)}.${year}`;
}

const customerInfo = document.getElementById('customer-info');
const closedInfo = document.getElementById('closed-dates');

if (customerInfo) {
  fetchJson(CUSTOMER_URL)
    .then(data => {
      const parts = [];
      if (data.company) parts.push(data.company);
      if (Array.isArray(data.hours) && data.hours.length) {
        parts.push(`Aukioloajat: ${formatHours(data.hours)}`);
      }
      if (data.address) parts.push(data.address);
      customerInfo.textContent = parts.join(' · ');

      closedDates = Array.isArray(data.closed_dates) ? data.closed_dates : [];
      if (closedInfo && closedDates.length) {
        closedInfo.textContent = `Suljettu päivinä: ${closedDates.map(formatDate).join(', ')}`;
      }
    })
    .catch(() => {
      customerInfo.textContent = 'Yhteystietojen lataus epäonnistui.';
    });
}
const NEWS_URL = `${API}/news?customer=${CUSTOMER}&lang=fi`;
const READ_KEY = 'luetut-uutiset';

function getReadIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(READ_KEY) || '[]');
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

function saveReadId(id) {
  const ids = getReadIds();
  if (!ids.includes(id)) ids.push(id);
  try { localStorage.setItem(READ_KEY, JSON.stringify(ids)); } catch {}
}

function markRead(article, button) {
  article.setAttribute('data-read', 'true');
  button.textContent = 'Luettu';
}

const newsBox = document.getElementById('news');

if (newsBox) {
  const newsStatus = document.getElementById('news-status');

  (async () => {
    newsStatus.textContent = 'Ladataan uutisia...';
    try {
      const data = await fetchJson(NEWS_URL);
      const newsItems = Array.isArray(data.items) ? data.items : [];
      const readIds = getReadIds();

      newsItems.forEach(item => {
        if (!item.id) return;

        const article = document.createElement('article');
        article.setAttribute('data-id', item.id);

        const title = document.createElement('h3');
        title.textContent = item.title ?? '';

        const dateLine = document.createElement('p');
        if (item.date) {
          const time = document.createElement('time');
          time.setAttribute('datetime', item.date);
          time.textContent = formatDate(item.date);
          dateLine.append(time);
        }

        const text = document.createElement('p');
        text.textContent = item.text ?? '';

        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Merkitse luetuksi';
        button.addEventListener('click', () => {
          saveReadId(item.id);
          markRead(article, button);
        });

        article.append(title, dateLine, text, button);
        if (readIds.includes(item.id)) markRead(article, button);
        newsBox.append(article);
      });

      newsStatus.textContent = newsItems.length ? '' : 'Ei uutisia.';
    } catch {
      newsStatus.textContent = 'Uutisten lataus epäonnistui.';
    }
  })();
}
function formatHours(hours) {
  return hours
    .map(h => {
      const time = h.open && h.close ? `${h.open}–${h.close}` : (h.note ?? 'suljettu');
      return `${h.days} ${time}`;
    })
    .join(', ');
}

if (customerInfo) {
  fetchJson(CUSTOMER_URL)
    .then(data => {
      const parts = [];
      if (data.company) parts.push(data.company);
      if (Array.isArray(data.hours) && data.hours.length) {
        parts.push(`Aukioloajat: ${formatHours(data.hours)}`);
      }
      if (data.address) parts.push(data.address);
      customerInfo.textContent = parts.join(' · ');
    })
    .catch(() => {
      customerInfo.textContent = 'Yhteystietojen lataus epäonnistui.';
    });
}

if (search) {
  const sort = document.getElementById('sort');
  const list = document.getElementById('list');
  const status = document.getElementById('status');
  const moreButton = document.getElementById('more');

  let items = [];
  let nextUrl = null;
  

function render() {
  const query = search.value.trim().toLowerCase();

  const shown = items
    .filter(item => (item.name ?? '').toLowerCase().includes(query))
    .sort((a, b) => {
      if (sort.value === 'price') {
        const pa = a.price_from ?? Infinity;
        const pb = b.price_from ?? Infinity;
        if (pa === pb) return (a.name ?? '').localeCompare(b.name ?? '', 'fi');
        return pa - pb;
      }
      return (a.name ?? '').localeCompare(b.name ?? '', 'fi');
    });

  list.textContent = '';
  shown.forEach(item => {
    const li = document.createElement('li');
    const name = item.name ?? 'Nimetön palvelu';
    const price = item.price_from != null ? `alk. ${item.price_from} €` : 'hinta sovitaan';
    const duration = item.duration_h != null ? `, kesto noin ${item.duration_h} h` : '';
    li.textContent = `${name} – ${price}${duration}`;
    list.appendChild(li);
  });

  if (items.length === 0) {
    status.textContent = 'Ei palveluita.';
  } else if (shown.length === 0) {
    status.textContent = 'Haulla ei löytynyt palveluita.';
  } else {
    status.textContent = `Näytetään ${shown.length} / ${items.length} palvelua`;
  }
  moreButton.hidden = !nextUrl;
}
function buildNextUrl(next) {
  if (!next) return null;
  if (String(next).startsWith('http')) return next;
  return `${ITEMS_URL}&cursor=${encodeURIComponent(next)}`;
}
  async function loadPage(url) {
    status.textContent = 'Ladataan...';
    moreButton.disabled = true;
    try {
      const data = await fetchJson(url);
      const newItems = Array.isArray(data) ? data : (data.items ?? []);   
      items = items.concat(newItems);
      nextUrl = buildNextUrl(data.next);                                    
      render();
    } catch (error) {
      status.textContent = `Palveluiden lataus epäonnistui. ${error.message}`;
    } finally {
      moreButton.disabled = false;
    }
  }
  search.addEventListener('input', render);
  sort.addEventListener('change', render);
  moreButton.addEventListener('click', () => loadPage(nextUrl));

  loadPage(ITEMS_URL);

}
const form = document.getElementById('contact-form');
console.log('form found:', form);

if (form) {
  const formStatus = document.getElementById('form-status');

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  document.getElementById('date').min = todayStr;

  const fields = [
    { id: 'reg', check: v => /^[A-ZÅÄÖ]{2,3}-\d{1,3}$/i.test(v.trim()) ? '' : 'Kirjoita rekisterinumero muodossa ABC-123. Puhelinnumero kuuluu alempaan kenttään.' },
    { id: 'issue', check: v => v.trim().length >= 10 ? '' : 'Kuvaile vika vähintään 10 merkillä.' },
    { id: 'name', check: v => v.trim() ? '' : 'Kirjoita nimesi.' },
    { id: 'phone', check: v => /^\+?[\d\s-]{7,15}$/.test(v.trim()) ? '' : 'Kirjoita puhelinnumero, esimerkiksi 040 123 4567.' },
    { id: 'date', check: v => {
        if (!v) return 'Valitse toivottu päivä.';
        if (v < todayStr) return 'Päivä on jo mennyt. Valitse tämä päivä tai myöhempi.';
        if (closedDates.includes(v)) return 'Korjaamo on suljettu tänä päivänä. Valitse toinen päivä.';
        if (new Date(v + 'T12:00').getDay() === 0) return 'Olemme suljettuina sunnuntaisin. Valitse arkipäivä tai lauantai.';
        return '';
      } },
  ];

  function validate(field) {
    const input = document.getElementById(field.id);
    const error = field.check(input.value);
    document.getElementById(field.id + '-error').textContent = error;
    input.setAttribute('aria-invalid', error ? 'true' : 'false');
    return error ? input : null;
  }

  fields.forEach(field => {
    const input = document.getElementById(field.id);
    input.addEventListener('blur', () => validate(field));
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validate(field);
    });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    console.log('submit fired');
    formStatus.textContent = '';

    let firstInvalid = null;
    fields.forEach(field => {
      const invalid = validate(field);
      if (invalid && !firstInvalid) firstInvalid = invalid;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const data = {};
    fields.forEach(({ id }) => { data[id] = document.getElementById(id).value; });
    try {
      localStorage.setItem('huoltopyynto', JSON.stringify(data));
      formStatus.textContent = 'Huoltopyyntö on valmis ja tallennettu tähän selaimeen. Sitä ei ole vielä lähetetty korjaamolle.';
    } catch {
      formStatus.textContent = 'Tallennus selaimeen ei onnistunut.';
    }
  });
}
