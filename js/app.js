// The frame around every section: menu, search box, addresses (#/section?name=value) and refreshing.
import sections from '../sections/index.js';
import * as map from './map.js';
import { icon, esc, head, body, list } from './ui.js';
import { findParcels, lookupFrame } from './lookup.js';
import { LINKS } from './config.js';

const $ = id => document.getElementById(id), panel = $('panel');
const go = (id, params) => { const q = new URLSearchParams(params || {}).toString(), next = '#/' + id + (q ? '?' + q : ''); if (location.hash == next) route(); else location.hash = next };

const name = s => s.short ? `<span class="long">${esc(s.title)}</span><span class="short">${esc(s.short)}</span>` : `<span>${esc(s.title)}</span>`;
$('nav').innerHTML = sections.map(s => s.href
  ? `<a href="${esc(s.href)}" target="_blank" rel="noopener" title="Opens in a new tab">${icon(s.icon)}${name(s)}<small>${icon('out')}</small></a>`
  : `<a href="#/${s.id}" data-id="${s.id}">${icon(s.icon)}${name(s)}</a>`).join('');
$('sr').href = LINKS.newRequest;
$('note').innerHTML = `Test site, live data. <a href="${esc(LINKS.currentPortal)}">Current Portal</a>`;

let turn = 0, press = {}, timer;

function route() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const section = sections.find(s => s.id == path && s.load) || sections[0];
  open(section, new URLSearchParams(query || ''));
}

async function open(section, params, refreshing = false) {
  const mine = ++turn, live = () => mine == turn;
  clearTimeout(timer);
  if (!refreshing) {
    for (const a of $('nav').querySelectorAll('a')) a.dataset.id == section.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    document.title = section.title + ' | Pineview GIS';
    panel.innerHTML = '<p class="wait">Loading...</p>';
    panel.scrollTop = 0;
    press = {};
    map.clear();
  }
  const mapReady = map.open(section.map).then(ok => ok && live()).catch(e => { console.warn('Map', e); if (live()) $('note').textContent = 'The map could not load. Reload the page to try again.'; return false });
  const ctx = {
    params, go, map, mapReady, refreshing, live,
    show(html, on = {}) { if (!live()) return false; const at = panel.scrollTop; panel.innerHTML = html; panel.scrollTop = at; press = on; return true },
  };
  let every;
  try {
    if (params.get('find')) await search(ctx, params.get('find'), section);
    else {
      const module = await section.load();
      every = module.refreshMinutes;
      await module.render(ctx);
    }
  } catch (e) {
    console.warn(section.title, e);
    // a failed refresh leaves the last good list on screen
    if (!refreshing) ctx.show(head(section.title, 'This could not load.') + body('<button type="button" class="go" data-again>Try again</button>'), { click: d => 'again' in d && route() });
  }
  if (every && live()) wait(every, () => open(section, params, true), live);
}

// Refresh on a timer, but only while the page is being looked at, and never under an open lookup.
function wait(minutes, again, live) {
  timer = setTimeout(() => {
    if (!live() || panel.querySelector('iframe')) return;
    if (document.hidden) document.addEventListener('visibilitychange', () => live() && again(), { once: true });
    else again();
  }, minutes * 60000);
}

// The search box works the same on every section: #/section?find=what was typed
async function search(ctx, text, section) {
  const back = { back: () => ctx.go(section.id) }, label = section.title;
  $('q').value = text;
  ctx.show('<p class="wait">Searching...</p>');
  const found = await findParcels(text);
  if (found.length > 1) {
    const some = found.slice(0, 25);
    ctx.show(`<div class="hd"><button type="button" class="back" data-back>&larr; ${esc(label)}</button><h1>Pick the parcel</h1><p>${found.length > 25 ? found.length + ' match. Showing 25, so add more of the street name.' : found.length + ' match ' + esc(text)}</p></div>`
      + body(list(some.map(p => ({ dot: '#3b6a00', title: p.address || 'No address', right: '', text: p.label, data: { find: p.q } })))), { ...back, click: d => d.find && ctx.go(section.id, { find: d.find }) });
    return;
  }
  // No parcel by that address: the lookup panel can still match it by meter or valve, so let it try.
  // One match for an address: pass the address on, because a few Weber and Box Elder parcels share a number.
  const byNumber = /^(BE-)?[\d-]+$/i.test(text);
  ctx.show(lookupFrame(found[0] && byNumber ? found[0].q : text, label), back);
  if (found[0]?.shape && await ctx.mapReady) { ctx.map.mark(found[0].shape); ctx.map.zoomTo(found[0].shape, 1500) }
}

panel.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('back' in b.dataset) press.back?.(); else press.click?.(b.dataset);
});
$('find').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('q').value.trim(), here = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (text) go(sections.some(s => s.id == here && s.load) ? here : sections[0].id, { find: text });
});
addEventListener('hashchange', route);
route();
