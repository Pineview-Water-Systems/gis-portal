// Find a parcel by address or number, and show the lookup panel for it.
// The matching follows the same rules as the lookup panel (dispatch-lookup), so the map and the panel land on the same parcel.
import { rows } from './data.js';
import { LINKS } from './config.js';
import { esc } from './ui.js';

const SHORT = { NORTH: 'N', SOUTH: 'S', EAST: 'E', WEST: 'W', STREET: 'ST', AVENUE: 'AVE', AV: 'AVE', DRIVE: 'DR', LANE: 'LN', ROAD: 'RD', CIRCLE: 'CIR', COURT: 'CT', PLACE: 'PL', BOULEVARD: 'BLVD', PARKWAY: 'PKWY', TERRACE: 'TER', HIGHWAY: 'HWY' };
const plain = s => String(s ?? '').trim().toUpperCase().replace(/[.']/g, '').split(',')[0].replace(/\s*(#|\b(APT|UNIT|STE)\b).*$/, '').split(/\s+/).map(w => SHORT[w] || w).join(' ').trim();
// "1323 E 22ND ST" and "1323 22ND ST" are the same place. Grid addresses like "2719 N 50 E" keep every part.
const loose = s => { const w = plain(s).split(' '); if (w.length > 2 && /^[NSEW]$/.test(w[1]) && !/^\d+$/.test(w[2])) w.splice(1, 1); return w.join(' ') };
const hyphens = id => id.length == 9 ? id.slice(0, 2) + '-' + id.slice(2, 5) + '-' + id.slice(5) : id;

const COUNTIES = [
  { layer: 'weberParcels', id: 'PARCEL_ID', address: 'PROP_STREE', prefix: '' },
  { layer: 'boxElderParcels', id: 'Parcel_Num', address: 'Situs_Addr', prefix: 'BE-' },
];
const ask = async (c, where) => (await rows(c.layer, { where, outFields: `${c.id},${c.address}`, returnGeometry: 'true' }))
  .map(r => { const id = String(r[c.id] ?? '').replace(/-/g, '').trim(); return { id, q: c.prefix + id, address: String(r[c.address] ?? '').trim(), label: hyphens(id) + (c.prefix ? ', Box Elder' : ''), shape: r.shape } })
  .filter(p => p.id);

// Parcels that match what was typed: [{q, address, label, shape}]
export async function findParcels(text) {
  const typed = text.trim().toUpperCase(), digits = typed.replace(/^BE-/, '').replace(/-/g, '');
  let found;
  if (/^\d{9}$/.test(digits)) {
    const spelled = `'${digits}','${hyphens(digits)}'`;
    found = (await Promise.all(COUNTIES.filter(c => c.prefix || !typed.startsWith('BE-')).map(c => ask(c, `${c.id} IN (${spelled})`)))).flat();
  } else {
    const want = plain(typed), house = want.split(' ')[0];
    if (!/^\d+\w?$/.test(house) || want == house) return [];
    const all = (await Promise.all(COUNTIES.map(c => ask(c, `${c.address} LIKE '${house} %'`)))).flat(), near = loose(typed);
    found = all.filter(p => plain(p.address) == want);
    if (!found.length) found = all.filter(p => loose(p.address) == near);
    if (!found.length) found = all.filter(p => plain(p.address).startsWith(want) || loose(p.address).startsWith(near));
  }
  return [...new Map(found.map(p => [p.q, p])).values()];
}

// The lookup panel, with its own search box tucked out of sight because the site has one at the top.
export const lookupFrame = (q, back, extra = '') => `<div class="hd slim"><button type="button" class="back" data-back>&larr; ${esc(back)}</button>${extra}</div>
  <div class="frame"><iframe title="Lookup for ${esc(q)}" src="${esc(LINKS.lookup + '?q=' + encodeURIComponent(q))}"></iframe></div>`;
