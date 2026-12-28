// Home: one line per part of the system, each opening its section.
// To add a line, add an entry to LINES. Each one loads by itself, so a slow or broken layer only affects its own line.
import { openRequests, openOutages, outageParcels, isUrgent, isOld, countBy, rows, keep } from '../js/data.js';
import { head, body, card, num, plural, sum } from '../js/ui.js';
import menu from './index.js';

const to = id => menu.find(s => s.id == id)?.href || '#/' + id;

const LINES = [
  { icon: 'dispatch', opens: 'dispatch', what: 'Outages', async read() {
    const [outages, parcels] = await Promise.all([openOutages(), outageParcels()]);
    if (!outages.length) return { title: 'No open outages', text: 'From Cityworks' };
    const ids = new Set(outages.map(o => String(o.WorkOrderId)));
    return { tone: 'red', title: plural(outages.length, 'open outage'), text: plural(sum(parcels.filter(p => ids.has(String(p.WorkOrderId)))), 'parcel') + ' likely or possibly without water' };
  } },
  { icon: 'dispatch', opens: 'dispatch', what: 'Requests', async read() {
    const all = await openRequests(), urgent = all.filter(isUrgent), fresh = urgent.filter(r => !isOld(r)).length, old = urgent.length - fresh;
    return { tone: fresh ? 'amber' : '', title: plural(fresh, 'urgent request') + ' in the last 30 days', text: `${num(all.length)} open in all` + (old ? `. ${plural(old, 'older urgent one')} still open` : '') };
  } },
  { icon: 'meters', opens: 'meters', what: 'Meters', async read() {
    const by = await keep('meterStatus', () => countBy('meters', 'Status'), 30), on = by.find(x => x.Status == 'Installed')?.n || 0;
    return { title: num(on) + ' meters installed', text: num(sum(by) - on) + ' not installed, new development or not recorded' };
  } },
  { icon: 'canal', opens: 'canal', what: 'Canal', async read() {
    const sites = await keep('telemetry', () => rows('telemetry', { outFields: 'SITE_NAME,PERCENT_FULL,DATA_STATUS' }), 10);
    const levels = sites.filter(s => s.PERCENT_FULL != null), empty = levels.filter(s => s.PERCENT_FULL < 10).length, quiet = sites.filter(s => s.DATA_STATUS == 'Stale').length;
    const month = new Date().getMonth(), winter = month > 9 || month < 4;
    return { title: winter && empty > levels.length * .6 ? 'Canal is down for the season' : `${empty} of ${levels.length} reservoirs under 10% full`,
      tone: !winter && empty ? 'amber' : '',
      text: (winter ? `${empty} of ${levels.length} reservoirs are under 10% full` : 'Levels and flow, read hourly') + (quiet ? `. ${plural(quiet, 'sensor')} not reporting` : '') };
  } },
  { icon: 'network', opens: 'network', what: 'Gate valves', async read() {
    const by = await keep('gateValves', () => countBy('gateValves', 'Exercised'), 30);
    return { title: `${num(by.find(x => x.Exercised == 'Yes')?.n || 0)} of ${num(sum(by))} gate valves exercised`, text: 'From the gate valve layer' };
  } },
  { icon: 'leaks', opens: 'leaks', what: 'Leaks', async read() {
    const pipes = await keep('leakPipes', () => rows('leakPipes', { where: 'RepairsLast3Yr>=3', outFields: 'OBJECTID' }), 30);
    return { title: plural(pipes.length, 'pipe') + ' with 3 or more repairs', text: 'In the last three years' };
  } },
];

export const refreshMinutes = 5;

export async function render(ctx) {
  const cards = LINES.map(l => card({ icon: l.icon, title: l.what, text: 'Loading...', href: to(l.opens) }));
  const draw = () => ctx.show(head('Today', new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })) + body(cards));
  if (!ctx.refreshing) draw();
  await Promise.all(LINES.map(async (l, i) => {
    try { cards[i] = card({ icon: l.icon, href: to(l.opens), ...await l.read() }) }
    catch (e) { console.warn(l.what, e); cards[i] = card({ icon: l.icon, title: l.what, text: 'Could not load. It will try again in a few minutes.', href: to(l.opens) }) }
    if (!ctx.refreshing) draw();
  }));
  draw();
}
