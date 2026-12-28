// Reads layers. Keeps answers for a few minutes, never sends more than four at once, and retries,
// because the layers answer "Too many requests" when a page asks for everything together.
import { SERVICES, LAYERS } from './config.js';

const LIMIT = 4;
let busy = 0;
const line = [];
const enter = () => busy < LIMIT ? (busy++, Promise.resolve()) : new Promise(r => line.push(r));
const leave = () => line.length ? line.shift()() : busy--;
const pause = ms => new Promise(r => setTimeout(r, ms));

const address = name => {
  const path = LAYERS[name];
  if (!path) throw Error('No layer called ' + name + ' in config.js');
  return (path.startsWith('https://') ? path : SERVICES + path) + '/query';
};

async function ask(url, body) {
  for (let attempt = 0; ; attempt++) {
    await enter();
    let problem;
    try {
      const reply = await fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(20000) });
      const json = await reply.json();
      if (!json.error) return json;
      problem = Error(json.error.message || 'The layer refused the request');
    } catch (e) { problem = e } finally { leave() }
    if (attempt == 3) throw problem;
    await pause(900 * (attempt + 1));
  }
}

const same = { returnGeometry: 'false', outSR: '102100', f: 'json' };

// Rows of a layer. Each row is its fields plus `shape`, ready for map.zoomTo().
export async function rows(layer, options = {}) {
  const out = [];
  for (;;) {
    const json = await ask(address(layer), new URLSearchParams({
      where: '1=1', outFields: '*', ...same, ...options, ...(out.length ? { resultOffset: out.length } : {}),
    }));
    for (const f of json.features) {
      out.push({ ...f.attributes, shape: f.geometry && { ...f.geometry, spatialReference: { wkid: 102100 } } });
    }
    if (!json.exceededTransferLimit || !json.features.length || options.resultRecordCount) return out;
  }
}

// How many features there are for each value of a field: [{Status: 'Installed', n: 25531}, ...]
export async function countBy(layer, field, where = '1=1') {
  const json = await ask(address(layer), new URLSearchParams({
    where, ...same, groupByFieldsForStatistics: field,
    outStatistics: JSON.stringify([{ statisticType: 'count', onStatisticField: 'OBJECTID', outStatisticFieldName: 'n' }]),
  }));
  return json.features.map(f => f.attributes);
}

// Remember an answer so sections can share it. A failed load is forgotten, so the next try asks again.
const kept = new Map();
export function keep(key, load, minutes = 4) {
  const had = kept.get(key);
  if (had && Date.now() - had.at < minutes * 60000) return had.answer;
  const answer = load();
  kept.set(key, { at: Date.now(), answer });
  answer.catch(() => { if (kept.get(key)?.answer == answer) kept.delete(key) });
  return answer;
}

// Shared reads. Add one here when two sections need the same data.
export const openRequests = () => keep('requests', () => rows('requests', {
  outFields: 'RequestId,Description,Priority,ProbAddress,DateTimeInit', returnGeometry: 'true' }));
export const openOutages = () => keep('outages', () => rows('outages', { outFields: 'WorkOrderId,Text2', returnGeometry: 'true' }));
export const outageParcels = () => keep('outageParcels', () => countBy('outageParcels', 'WorkOrderId'));

// Urgent means a leak, no water, or priority 1 in Cityworks.
const MONTH = 30 * 864e5;
export const isUrgent = r => r.Priority == '1' || /^(No Water|Leak)/i.test(r.Description || '');
export const isOld = r => Date.now() - r.DateTimeInit > MONTH;
export const isMeter = r => /Meter/i.test(r.Description || '');
