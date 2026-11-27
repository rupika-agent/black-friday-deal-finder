// Deal finder behaviour: hash routing, search and filters, sorting.
// The deals live in data.js, so the page needs no network to work.
// Routes: #/ is the list, #/deal/<id> is one deal.
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from './data.js';
import { pctOff, saved, listHtml, detailHtml, missingHtml } from './views.js';

const app = document.getElementById('app');

const VERDICT_RANK = { 'new-low': 0, strong: 1, fair: 2, routine: 3 };

const state = {
  q: '',
  category: 'all',
  store: 'all',
  minOff: '0',
  verdict: 'all',
  sort: 'best',
  shown: deals.length,
  total: deals.length,
  categories: [...new Set(deals.map((d) => d.category))].sort(),
  stores: [...new Set(deals.map((d) => d.store))].sort(),
};

function applyFilters() {
  const needle = state.q.trim().toLowerCase();
  const min = Number(state.minOff);
  const found = deals.filter((deal) => {
    if (needle !== '' && `${deal.title} ${deal.store} ${deal.category}`.toLowerCase().indexOf(needle) === -1) return false;
    if (state.category !== 'all' && deal.category !== state.category) return false;
    if (state.store !== 'all' && deal.store !== state.store) return false;
    if (state.verdict !== 'all' && deal.verdict !== state.verdict) return false;
    if (pctOff(deal) < min) return false;
    return true;
  });
  const sorted = found.slice().sort((a, b) => {
    if (state.sort === 'pct') return pctOff(b) - pctOff(a);
    if (state.sort === 'saved') return saved(b) - saved(a);
    if (state.sort === 'low') return a.price - b.price;
    if (state.sort === 'high') return b.price - a.price;
    const rank = VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict];
    return rank !== 0 ? rank : pctOff(b) - pctOff(a);
  });
  state.shown = sorted.length;
  return sorted;
}

function renderList() {
  window.__shotReady = false;
  const shown = applyFilters();
  document.title = 'DealCheck — Black Friday deals, checked today';
  app.innerHTML = listHtml(state, shown, deals);
  const search = document.getElementById('q');
  search.addEventListener('input', () => {
    state.q = search.value;
    renderListKeepFocus();
  });
  const bind = (id, key) => {
    document.getElementById(id).addEventListener('change', (event) => {
      state[key] = event.target.value;
      renderList();
    });
  };
  bind('category', 'category');
  bind('store', 'store');
  bind('minOff', 'minOff');
  bind('verdict', 'verdict');
  bind('sort', 'sort');
  document.getElementById('clear').addEventListener('click', () => {
    state.q = '';
    state.category = 'all';
    state.store = 'all';
    state.minOff = '0';
    state.verdict = 'all';
    state.sort = 'best';
    renderList();
  });
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function renderListKeepFocus() {
  const caret = document.getElementById('q');
  const start = caret.selectionStart;
  const end = caret.selectionEnd;
  renderList();
  const again = document.getElementById('q');
  again.focus();
  again.setSelectionRange(start, end);
}

function renderDetail(id) {
  window.__shotReady = false;
  const deal = deals.find((d) => d.id === id);
  document.title = deal ? `${deal.title} | DealCheck` : 'Deal not found | DealCheck';
  app.innerHTML = deal ? detailHtml(deal, deals) : missingHtml();
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function render() {
  const match = location.hash.match(/^#\/deal\/([^/?#]+)/);
  if (match) {
    renderDetail(decodeURIComponent(match[1]));
  } else {
    renderList();
  }
}

window.addEventListener('hashchange', render);
render();
