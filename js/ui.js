// Pieces every section builds its panel from. They return HTML, and they escape what they are given.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const num = n => (+n || 0).toLocaleString('en-US');
export const plural = (n, word) => num(n) + ' ' + word + (n == 1 ? '' : 's');
export const sum = (list, field = 'n') => list.reduce((t, x) => t + x[field], 0);
export function age(time) {
  const hours = Math.max(0, (Date.now() - time) / 36e5);
  return hours < 1 ? 'Just now' : hours < 48 ? plural(Math.round(hours), 'hour') : plural(Math.round(hours / 24), 'day');
}

const SHAPES = {
  home: '<path d="M3 10.5 12 3l9 7.500V21h-6v-7H9v7H3z"/>',
  dispatch: '<path d="M7 18v-6a5 5 0 0 1 10 0v6M5 21h14v-3H5zM12 2v2M4.200 5.200l1.400 1.400M19.800 5.200l-1.400 1.400"/>',
  meters: '<circle cx="12" cy="12" r="9"/><path d="m12 12 4-4M7 12a5 5 0 0 1 5-5"/>',
  network: '<path d="M4 7h9a4 4 0 0 1 4 4v9M4 4v6M14 20h6"/>',
  canal: '<path d="M2 7c2.500-2 4.500-2 7 0s4.500 2 7 0 4-1.500 6 0M2 13c2.500-2 4.500-2 7 0s4.500 2 7 0 4-1.500 6 0M2 19c2.500-2 4.500-2 7 0s4.500 2 7 0 4-1.500 6 0"/>',
  leaks: '<path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z"/>',
  trace: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 6h5a4 4 0 0 1 4 4v5"/>',
  out: '<path d="M8 6h10v10M18 6 6 18"/>',
};
export const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SHAPES[name] || ''}</svg>`;

// attrs({request: 12}) gives data-request="12", which the section reads back when it is clicked
const attrs = o => Object.entries(o || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

export const head = (title, sub = '') => `<div class="hd"><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>`;
export const body = (...parts) => `<div class="body">${parts.flat().join('')}</div>`;

// A status card. tone: 'red', 'amber' or nothing. href makes it a link, data makes it a button.
export function card({ tone = '', icon: i, title, text = '', href, data }) {
  const inside = `<i>${icon(i)}</i><b>${esc(title)}</b><span>${esc(text)}</span>`;
  const out = /^https/.test(href || '') ? ' target="_blank" rel="noopener"' : '';
  return href ? `<a class="card ${tone}" href="${esc(href)}"${out}>${inside}</a>`
    : data ? `<button type="button" class="card ${tone}"${attrs(data)}>${inside}</button>`
    : `<div class="card ${tone}">${inside}</div>`;
}

export const chips = (names, on) => `<div class="chips">${names.map(([key, label]) =>
  `<button type="button" aria-pressed="${key == on}" data-chip="${esc(key)}">${esc(label)}</button>`).join('')}</div>`;

// items: {dot: color, title, right, text, data}
export const list = (items, empty = 'Nothing here.') => items.length ? `<ul class="list">${items.map(x =>
  `<li><button type="button"${attrs(x.data)}><i style="background:${esc(x.dot)}"></i><b>${esc(x.title)}</b><em>${esc(x.right)}</em><span>${esc(x.text)}</span></button></li>`).join('')}</ul>`
  : `<p class="wait">${esc(empty)}</p>`;

export const link = (text, href, cls = '') => `<a class="go ${cls}" href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;
