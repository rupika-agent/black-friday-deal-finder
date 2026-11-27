// HTML builders for the deal finder. Every value from the data is escaped
// before it goes into the page, and every price shown is computed from the
// deal's own sale and usual prices so the numbers always add up.

import { VERDICTS } from './data.js';

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

export function money(amount) {
  const text = Number.isInteger(amount)
    ? amount.toLocaleString('en-US')
    : amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${text}`;
}

export function pctOff(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saved(deal) {
  return deal.was - deal.price;
}

export function checkLabel(deal) {
  const when = new Date(deal.checked);
  return when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function verdictChip(deal) {
  const info = VERDICTS[deal.verdict];
  return `<span class="verdict ${escapeHtml(deal.verdict)}">${escapeHtml(info.label)}</span>`;
}

function priceRow(deal) {
  const perMonth = deal.monthly ? '<span class="per-month">per month</span>' : '';
  return `<p class="price-row"><span class="now">${money(deal.price)}</span>${perMonth} <span class="was"><s>${money(deal.was)}</s> usual</span> <span class="off-badge">−${pctOff(deal)}%</span> <span class="save">Save ${money(saved(deal))}</span></p>`;
}

function siblings(deal, all) {
  if (!deal.group) return [];
  return all.filter((other) => other.group === deal.group && other.id !== deal.id);
}

function compareLine(deal, all) {
  const others = siblings(deal, all);
  if (others.length === 0) return '';
  const parts = others.map(
    (other) => `${escapeHtml(other.store)} has it for <a href="#/deal/${encodeURIComponent(other.id)}">${money(other.price)}</a>`,
  );
  return `<p class="compare">Same product elsewhere: ${parts.join('; ')}.</p>`;
}

export function cardHtml(deal, all) {
  return `<li class="deal-card">
  ${verdictChip(deal)}
  <h3><a href="#/deal/${encodeURIComponent(deal.id)}">${escapeHtml(deal.title)}</a></h3>
  <p class="meta">${escapeHtml(deal.store)} &middot; ${escapeHtml(deal.category)}</p>
  ${priceRow(deal)}
  <p class="evidence"><b>Is it really a deal?</b> ${escapeHtml(deal.evidence)}</p>
  ${compareLine(deal, all)}
  <p class="checked">Checked ${escapeHtml(checkLabel(deal))} &middot; Source: ${escapeHtml(deal.source)}</p>
  <a class="store-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} &nearr;</a>
</li>`;
}

export function statsHtml(shown, all) {
  const newLows = all.filter((d) => d.verdict === 'new-low').length;
  const totalSaved = all.reduce((sum, d) => sum + saved(d), 0);
  const stores = new Set(all.map((d) => d.store)).size;
  return `<section class="stats" aria-label="Sale at a glance">
  <div class="stat"><b>${all.length}</b><span>deals checked</span></div>
  <div class="stat"><b>${newLows}</b><span>at a new low price</span></div>
  <div class="stat"><b>${money(Math.round(totalSaved))}</b><span>total savings on offer</span></div>
  <div class="stat"><b>${stores}</b><span>stores covered</span></div>
</section>`;
}

export function controlsHtml(state, categories, stores) {
  const option = (value, current, label) =>
    `<option value="${escapeHtml(value)}"${value === current ? ' selected' : ''}>${escapeHtml(label)}</option>`;
  return `<section class="controls" aria-label="Find a deal">
  <div class="controls-row">
    <input type="search" id="q" placeholder="Search deals, stores, products…" value="${escapeHtml(state.q)}" aria-label="Search deals">
    <label>Category
      <select id="category">
        ${option('all', state.category, 'All categories')}
        ${categories.map((c) => option(c, state.category, `${c}`)).join('')}
      </select>
    </label>
    <label>Store
      <select id="store">
        ${option('all', state.store, 'All stores')}
        ${stores.map((s) => option(s, state.store, s)).join('')}
      </select>
    </label>
    <label>Discount
      <select id="minOff">
        ${option('0', state.minOff, 'Any discount')}
        ${option('20', state.minOff, '20% off or more')}
        ${option('30', state.minOff, '30% off or more')}
        ${option('40', state.minOff, '40% off or more')}
        ${option('50', state.minOff, '50% off or more')}
      </select>
    </label>
    <label>Verdict
      <select id="verdict">
        ${option('all', state.verdict, 'Any verdict')}
        ${Object.entries(VERDICTS).map(([key, info]) => option(key, state.verdict, info.label)).join('')}
      </select>
    </label>
    <label>Sort
      <select id="sort">
        ${option('best', state.sort, 'Best deals first')}
        ${option('pct', state.sort, 'Biggest % off')}
        ${option('saved', state.sort, 'Biggest $ saved')}
        ${option('low', state.sort, 'Lowest price')}
        ${option('high', state.sort, 'Highest price')}
      </select>
    </label>
    <button class="clear-btn" id="clear" type="button">Clear filters</button>
  </div>
  <p class="count"><b>${state.shown} of ${state.total} deals</b> &middot; Prices checked 27 Nov 2026 &middot; Sale runs through Cyber Monday, 30 Nov</p>
</section>`;
}

export function listHtml(state, shown, all) {
  const cards = shown.map((deal) => cardHtml(deal, all)).join('');
  const body = shown.length === 0
    ? '<p class="empty">No deal matches those filters. Try clearing the search or lowering the discount.</p>'
    : `<ul class="deals">${cards}</ul>`;
  return `${statsHtml(shown, all)}
${controlsHtml(state, state.categories, state.stores)}
${body}
<section class="how">
  <h2>How we check a deal</h2>
  <p>Every deal on this page was found in a Black Friday roundup or a store’s own sale page on 27 Nov 2026. We list it only when the source names the product, the store, the sale price and the usual price — and we show when it was checked and where the price was read, so you can judge it yourself.</p>
  <ul>
    <li><b>New low</b> — the lowest price the source has ever tracked for that product.</li>
    <li><b>Strong deal</b> — a deep cut, usually 30% or more, or a large dollar saving.</li>
    <li><b>Fair deal</b> — a real discount, but not a blowout.</li>
    <li><b>Routine sale</b> — a small cut. Buy it if you need it, not for the discount.</li>
  </ul>
  <p>Where the same product is on sale at two stores, we show both prices so you can pick the cheaper one. Prices change during the sale — the store’s page is always the final word.</p>
</section>`;
}

export function detailHtml(deal, all) {
  const info = VERDICTS[deal.verdict];
  const others = siblings(deal, all);
  const comparison = others.length === 0 ? '' : `<h2>Same product at other stores</h2>
<table class="compare-table">
  <thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>Off</th></tr></thead>
  <tbody>
    ${[deal, ...others]
      .slice()
      .sort((a, b) => a.price - b.price)
      .map(
        (row) => `<tr${row.id === deal.id ? ' aria-current="true"' : ''}><td>${escapeHtml(row.store)}</td><td>${money(row.price)}</td><td>${money(row.was)}</td><td>−${pctOff(row)}%</td></tr>`,
      )
      .join('')}
  </tbody>
</table>`;
  return `<p><a class="back-link" href="#/">&larr; All deals</a></p>
<article class="detail">
  ${verdictChip(deal)}
  <h1>${escapeHtml(deal.title)}</h1>
  <p class="meta">${escapeHtml(deal.store)} &middot; ${escapeHtml(deal.category)}</p>
  ${priceRow(deal)}
  <p class="evidence"><b>Is it really a deal?</b> ${escapeHtml(deal.evidence)}</p>
  <p class="evidence">${escapeHtml(info.blurb)}</p>
  <dl>
    <dt>Store</dt><dd>${escapeHtml(deal.store)}</dd>
    <dt>Category</dt><dd>${escapeHtml(deal.category)}</dd>
    <dt>Sale price</dt><dd>${money(deal.price)}${deal.monthly ? ' per month' : ''}</dd>
    <dt>Usual price</dt><dd>${money(deal.was)}${deal.monthly ? ' per month' : ''}</dd>
    <dt>Discount</dt><dd>−${pctOff(deal)}% (save ${money(saved(deal))})</dd>
    <dt>Price checked</dt><dd>${escapeHtml(checkLabel(deal))}</dd>
    <dt>Price read in</dt><dd>${escapeHtml(deal.source)}</dd>
  </dl>
  <a class="store-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} &nearr;</a>
  ${comparison}
</article>`;
}

export function missingHtml() {
  return `<p><a class="back-link" href="#/">&larr; All deals</a></p>
<article class="detail"><h1>Deal not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p></article>`;
}
