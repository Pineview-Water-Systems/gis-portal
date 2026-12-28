// Every address the site depends on lives here. Change it once and every section follows.

export const SERVICES = 'https://services5.arcgis.com/eGcz6v4vGAUxtmgH/arcgis/rest/services/';

// Layers the sections read. All of them are public today, so the browser asks ArcGIS directly.
// If a layer ever moves behind a sign-in, point its entry at a full https address (our own server) and nothing else changes.
export const LAYERS = {
  requests: 'Dispatch_Cache_Open_Service_Requests_14/FeatureServer/0',
  outages: 'Dispatch_Cache_Outages_13/FeatureServer/0',
  outageParcels: 'Outage_Affected_Parcels/FeatureServer/0',
  meters: 'Meters_Portal_View/FeatureServer/0',
  telemetry: 'Telemetry_Live_View/FeatureServer/0',
  gateValves: 'Irrigation/FeatureServer/7',
  leakPipes: 'Leak_History_Portal_View/FeatureServer/1',
  weberParcels: 'Weber_County_Parcels_2022/FeatureServer/0',
  boxElderParcels: 'Box_Elder_Parcels_2022/FeatureServer/0',
};

const CITYWORKS = 'https://cityworks.pineviewwater.com/Cityworks_PineviewWater/apps/respond/';
export const LINKS = {
  newRequest: CITYWORKS + 'service-request/create',
  request: id => CITYWORKS + 'service-request/edit/' + encodeURIComponent(id),
  lookup: 'https://pineview-water-systems.github.io/dispatch-lookup/',
  outageTrace: 'https://outage.pineviewwater.com',
  currentPortal: 'https://experience.arcgis.com/experience/47aef3b8ab754c9284ec29a7ed793cd3/',
};
export const portalPage = n => LINKS.currentPortal + 'page/page_' + n + '/';

// Where a map opens: the whole service area.
export const START = { center: [-111.985, 41.29], scale: 130000, phoneScale: 280000 };
