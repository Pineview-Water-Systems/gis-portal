// One map on the page. Each section names a web map by its ArcGIS item ID, so the maps are still edited in Map Viewer.
import { START } from './config.js';

const phone = matchMedia('(max-width:760px)');
const maps = new Map();
let el, tools, current;

const ready = (async () => {
  await customElements.whenDefined('arcgis-map');
  const [WebMap, json, Graphic] = await $arcgis.import(['@arcgis/core/WebMap.js', '@arcgis/core/geometry/support/jsonUtils.js', '@arcgis/core/Graphic.js']);
  tools = { WebMap, json, Graphic };
  el = document.createElement('arcgis-map');
  el.innerHTML = `<arcgis-zoom slot="top-right"></arcgis-zoom><arcgis-home slot="top-right"></arcgis-home><arcgis-locate slot="top-right"></arcgis-locate>
    <arcgis-expand slot="top-right" expand-tooltip="Layers"><arcgis-layer-list></arcgis-layer-list></arcgis-expand>
    <arcgis-expand slot="top-right" expand-tooltip="Basemap"><arcgis-basemap-gallery></arcgis-basemap-gallery></arcgis-expand>`;
  document.getElementById('map').prepend(el);
})();
ready.catch(e => console.warn('Map toolkit did not load', e));

// Show a web map. Resolves to true when it is on screen, false when the reader has already moved on.
export async function open(id) {
  current = id;
  await ready;
  if (!maps.has(id)) {
    const load = (async () => {
      const m = new tools.WebMap({ portalItem: { id } });
      await m.load();
      m.tables?.removeAll(); // the web maps carry unused tables, and each one costs requests
      return m;
    })();
    maps.set(id, load);
    load.catch(() => maps.delete(id));
  }
  const m = await maps.get(id);
  if (current != id) return false;
  if (el.map != m) {
    el.map = m;
    await el.viewOnReady();
    el.view.popup && Object.assign(el.view.popup, { dockEnabled: true, dockOptions: { position: 'bottom-right', breakpoint: false } });
    if (current != id) return false;
    await el.view.goTo({ center: START.center, scale: phone.matches ? START.phoneScale : START.scale }, { animate: false }).catch(() => {});
  }
  return current == id;
}

// shape: the `shape` of a row from data.js
export async function zoomTo(shape, scale = 2500) {
  if (!shape) return;
  await ready;
  await el.viewOnReady();
  const target = tools.json.fromJSON(shape);
  await el.view.goTo({ target, scale }, { duration: 600 }).catch(e => { if (e.name != 'AbortError') console.warn(e) });
}

// Ring a place so the reader can see what they picked.
export async function mark(shape) {
  await ready;
  await el.viewOnReady();
  const geometry = tools.json.fromJSON(shape), blue = [0, 120, 255, .9];
  const symbol = { point: { type: 'simple-marker', size: 30, color: [0, 0, 0, 0], outline: { color: blue, width: 3 } },
    polyline: { type: 'simple-line', color: [0, 120, 255, .55], width: 12 },
    polygon: { type: 'simple-fill', color: [0, 120, 255, .12], outline: { color: blue, width: 3 } } }[geometry.type];
  el.view.graphics.removeAll();
  el.view.graphics.add(new tools.Graphic({ geometry, symbol }));
}
export const clear = () => el?.view?.graphics?.removeAll();

// A layer in the map on screen, by its title in Map Viewer. Missing is normal if someone renamed it, so check before using it.
export const layer = title => el?.map?.allLayers.find(l => l.title == title);
