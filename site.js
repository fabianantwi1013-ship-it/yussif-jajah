document.documentElement.classList.add('js');
const frenchPage = document.documentElement.lang === 'fr';

for (const gallery of document.querySelectorAll('[data-slideshow]')) {
  const controls = gallery.querySelector('[data-slideshow-controls]');
  if (!controls) continue;
  const slides = [...gallery.querySelectorAll('[data-slide]')];
  const count = controls.querySelector('[data-slide-count]');
  let current = 0;
  controls.hidden = false;
  for (const button of controls.querySelectorAll('[data-slide-step]')) {
    button.addEventListener('click', () => {
      slides[current].hidden = true;
      current = (current + Number(button.dataset.slideStep) + slides.length) % slides.length;
      slides[current].hidden = false;
      count.textContent = `${current + 1} / ${slides.length}`;
    });
  }
}

const menu = document.querySelector('.menu-button');
menu?.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.querySelector('.navigation')?.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});

function normalise(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
}

function includesTerms(value, query) {
  const text = normalise(value);
  return normalise(query).trim().split(/\s+/).every(term => text.includes(term));
}

for (const group of document.querySelectorAll('[data-filter-group]')) {
  const result = group.querySelector('[data-results]');
  const empty = group.querySelector('[data-empty]');
  const count = group.querySelector('[data-results-count]');
  const filters = [...group.querySelectorAll('[data-filter]')];
  const cards = [...result.querySelectorAll('article')];
  const tabs = [...group.querySelectorAll('[data-tab]')];
  const keyword = group.querySelector('[data-keyword]');
  const from = group.querySelector('[data-from]');
  const to = group.querySelector('[data-to]');
  let status = tabs.find(tab => tab.getAttribute('aria-pressed') === 'true')?.dataset.tab;

  function update() {
    let matches = 0;
    for (const card of cards) {
      const published = card.querySelector('time')?.dateTime;
      const visible = (!status || card.dataset.status === status)
        && filters.every(filter => !filter.value || filter.value === card.dataset[filter.dataset.filter])
        && (!keyword?.value || includesTerms(card.textContent, keyword.value))
        && (!from?.value || published >= from.value)
        && (!to?.value || published <= to.value);
      card.hidden = !visible;
      matches += Number(visible);
    }
    empty.hidden = matches > 0;
    if (count) {
      const noun = frenchPage ? 'projet' : 'project';
      count.textContent = `${matches} ${noun}${matches === 1 ? '' : 's'}`;
    }
    if (status) empty.textContent = tabs.find(tab => tab.dataset.tab === status).dataset.emptyMessage;
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      status = tab.dataset.tab;
      for (const other of tabs) other.setAttribute('aria-pressed', String(other === tab));
      update();
    });
  }
  group.addEventListener('input', update);
  update();
}

const searchForm = document.querySelector('.search-form');
if (searchForm) {
  const input = searchForm.elements.q;
  const list = document.querySelector('#search-results');
  const status = document.querySelector('#search-count');
  const index = JSON.parse(document.querySelector('#search-index').textContent);

  function search(query) {
    list.replaceChildren();
    if (!query.trim()) {
      status.textContent = frenchPage ? 'Saisissez un mot ou une expression.' : 'Enter a word or phrase to search.';
      return;
    }
    const results = index.filter(entry => includesTerms(`${entry.title} ${entry.summary}`, query));
    const plural = results.length === 1 ? '' : 's';
    status.textContent = frenchPage
      ? (results.length ? `${results.length} résultat${plural}.` : 'Aucun résultat. Essayez une autre recherche.')
      : (results.length ? `${results.length} result${plural} found.` : 'No matches. Try a different search.');
    for (const entry of results) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const detail = document.createElement('p');
      link.href = entry.url;
      link.className = 'text-link';
      link.textContent = entry.title;
      detail.textContent = entry.summary;
      item.append(link, detail);
      list.append(item);
    }
  }

  function fromAddress() {
    input.value = new URL(location.href).searchParams.get('q') ?? '';
    if (input.value) search(input.value);
    else {
      list.replaceChildren();
      status.textContent = '';
    }
  }

  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    const url = new URL(location.href);
    const query = input.value.trim();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (location.protocol !== 'file:' && url.href !== location.href) history.pushState(null, '', url);
    search(query);
  });
  addEventListener('popstate', fromAddress);
  fromAddress();
}
