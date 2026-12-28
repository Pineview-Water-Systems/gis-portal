// Copy this file to start a new section, then add it to index.js.
import { rows, countBy, keep } from '../js/data.js';
import { head, body, card, chips, list } from '../js/ui.js';

// Leave this out if the numbers do not change during the day.
export const refreshMinutes = 5;

// ctx.show(html, {click, back})  draw the panel. click(data) gets the data-* values of whatever was pressed.
// ctx.params                     the part of the address after "?", as in #/thing?id=5
// ctx.go(section, {id: 5})       move to a section
// ctx.mapReady                   resolves to true once this section's map is on screen
// ctx.map                        zoomTo(shape, scale), mark(shape), layer('Title in Map Viewer')
export async function render(ctx) {
  const items = await keep('thing', () => rows('thing', { outFields: 'OBJECTID,Name', returnGeometry: 'true' })); // name it in js/config.js
  ctx.show(head('Thing', items.length + ' in all') + body(
    list(items.map(x => ({ dot: '#2f6f9f', title: x.Name, right: '', text: '', data: { id: x.OBJECTID } })))), {
    click(data) { if (data.id) ctx.map.zoomTo(items.find(x => x.OBJECTID == data.id).shape, 2500) },
  });
}
