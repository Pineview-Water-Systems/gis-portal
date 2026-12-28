// Dispatch: open outages and requests as a list. Picking one moves the map there and opens its lookup.
import { openRequests, openOutages, outageParcels, isUrgent, isOld, isMeter } from '../js/data.js';
import { head, body, card, chips, list, link, plural, age, esc } from '../js/ui.js';
import { lookupFrame } from '../js/lookup.js';
import { LINKS } from '../js/config.js';

const SHOW = {
  all: ['All', () => true],
  urgent: ['Urgent', isUrgent],
  old: ['Over 30 days', isOld],
  locates: ['Locates', r => /Locate/i.test(r.Description || '')],
  meters: ['Meters', isMeter],
};
const fresh = r => isUrgent(r) && !isOld(r);
const street = r => String(r.ProbAddress || '').split(',')[0].trim();
let showing = 'all';

export const refreshMinutes = 5;

export async function render(ctx) {
  const [requests, outages, parcels] = await Promise.all([openRequests(), openOutages(), outageParcels()]);
  const rows = [...requests].sort((a, b) => fresh(b) - fresh(a) || b.DateTimeInit - a.DateTimeInit);

  // #/dispatch?request=123 opens that request, so it can be sent to someone as a link
  const picked = ctx.params.get('request');
  if (picked) {
    const r = rows.find(r => String(r.RequestId) == picked);
    if (r) {
      const open = `<a class="back" href="${esc(LINKS.request(r.RequestId))}" target="_blank" rel="noopener">Open in Cityworks</a>`;
      ctx.show(street(r) ? lookupFrame(street(r), 'Open requests', open)
        : `<div class="hd slim"><button type="button" class="back" data-back>&larr; Open requests</button>${open}</div>` + body(card({ icon: 'dispatch', title: r.Description, text: 'No address on this request' })),
        { back: () => ctx.go('dispatch') });
      if (r.shape && await ctx.mapReady) { ctx.map.mark(r.shape); ctx.map.zoomTo(r.shape, 1500) }
      return everyRequest(ctx);
    }
    ctx.show(head('Request ' + picked, 'It is not on the open list any more.') + body(link('Open it in Cityworks', LINKS.request(picked)), `<button type="button" class="go" data-back>Open requests</button>`), { back: () => ctx.go('dispatch') });
    return;
  }

  const draw = () => ctx.show(head('Open requests', `${requests.length} open, newest urgent ones first`) + body(
    outages.map(o => card({ tone: 'red', icon: 'dispatch', data: { outage: o.WorkOrderId },
      title: 'Outage, ' + plural(parcels.find(p => String(p.WorkOrderId) == String(o.WorkOrderId))?.n || 0, 'parcel'), text: o.Text2 || 'Work order ' + o.WorkOrderId })),
    link('Create Service Request', LINKS.newRequest, 'narrow'),
    chips(Object.entries(SHOW).map(([k, [name, test]]) => [k, name + ' ' + rows.filter(test).length]), showing),
    list(rows.filter(SHOW[showing][1]).map(r => ({
      dot: isUrgent(r) ? '#c8302f' : isMeter(r) ? '#c98a12' : '#2f6f9f',
      title: r.Description || 'Request', right: age(r.DateTimeInit), data: { request: r.RequestId },
      text: street(r) || 'No address',
    })), 'No open requests of this kind.')), {
    click(data) {
      if (data.chip) { showing = data.chip; draw() }
      else if (data.request) ctx.go('dispatch', { request: data.request });
      else if (data.outage) { const o = outages.find(o => String(o.WorkOrderId) == data.outage); ctx.map.zoomTo(o?.shape, 6000) }
    },
  });
  draw();
  everyRequest(ctx).catch(console.warn); // not awaited, so a slow map never holds up the next refresh
}

// The web map hides requests until you zoom in. Here they always show, because the list is about all of them.
async function everyRequest(ctx) {
  if (!await ctx.mapReady) return;
  const l = ctx.map.layer('Open Service Requests');
  if (!l) return console.warn('No "Open Service Requests" layer in the Dispatch map');
  l.minScale = 0;
  if (ctx.refreshing) l.refresh();
}
