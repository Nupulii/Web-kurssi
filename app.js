console.log('app.js loaded');

const search = document.getElementById('search');

if (search) {
  const items = [
    { name: 'Öljynvaihto', price: 89 },
    { name: 'Renkaiden vaihto', price: 60 },
    { name: 'Jarrujen huolto', price: 150 },
    { name: 'Määräaikaishuolto', price: 220 },
    { name: 'Katsastusta edeltävä tarkastus', price: 75 },
  ];

  const sort = document.getElementById('sort');
  const list = document.getElementById('list');
  const status = document.getElementById('status');

  function render() {
    const query = search.value.trim().toLowerCase();

    const shown = items
      .filter(item => item.name.toLowerCase().includes(query))
      .sort((a, b) =>
        sort.value === 'price' ? a.price - b.price : a.name.localeCompare(b.name, 'fi')
      );

    list.textContent = '';
    shown.forEach(item => {
      const li = document.createElement('li');
      li.textContent = `${item.name} – ${item.price} €`;
      list.appendChild(li);
    });

    status.textContent = `Näytetään ${shown.length} / ${items.length} palvelua`;
  }

  search.addEventListener('input', render);
  sort.addEventListener('change', render);
  render();
}

const form = document.getElementById('contact-form');

if (form) {
  const today = new Date();
const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
document.getElementById('date').min = todayStr;

const fields = [
  { id: 'reg', check: v => /^[A-ZÅÄÖ]{2,3}-\d{1,3}$/i.test(v.trim()) ? '' : 'Kirjoita rekisterinumero muodossa ABC-123.' },
  { id: 'issue', check: v => v.trim().length >= 10 ? '' : 'Kuvaile vika vähintään 10 merkillä.' },
  { id: 'name', check: v => v.trim() ? '' : 'Kirjoita nimesi.' },
  { id: 'phone', check: v => /^\+?[\d\s-]{7,15}$/.test(v.trim()) ? '' : 'Kirjoita puhelinnumero, esimerkiksi 040 123 4567.' },
  { id: 'date', check: v => {
      if (!v) return 'Valitse toivottu päivä.';
      if (v < todayStr) return 'Päivä on jo mennyt. Valitse tämä päivä tai myöhempi.';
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
      localStorage.setItem('contact-draft', JSON.stringify(data));
    formStatus.textContent = 'Huoltopyyntö on valmis ja tallennettu. Korjaamo soittaa takaisin ja vahvistaa ajan.';
    } catch {
      formStatus.textContent = 'Tallennus ei onnistunut.';
    }
  });
}