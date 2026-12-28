// The menu, in order. To add a section: copy _template.js, then add a line here. See README.md.
//   map   the ArcGIS item ID of the web map to show beside the panel. It must be public.
//   load  the section's own file, fetched only when someone opens it
//   short a shorter name for the phone menu, if the title is long
//   href  use this instead of map and load to link somewhere else
import { portalPage, LINKS } from '../js/config.js';

export default [
  { id: 'home', title: 'Home', icon: 'home', map: 'a2e1015980fb4d80a1190412ee27863d', load: () => import('./home.js') },
  { id: 'dispatch', title: 'Dispatch', icon: 'dispatch', map: '7103f8ee341e49f481f63206996e67a8', load: () => import('./dispatch.js') },
  // Not moved over yet. These open the page in the current Portal.
  { id: 'meters', title: 'Meters', icon: 'meters', href: portalPage(98) },
  { id: 'network', title: 'Network', icon: 'network', href: portalPage(115) },
  { id: 'canal', title: 'Canal', icon: 'canal', href: portalPage(119) },
  { id: 'leaks', title: 'Leaks', icon: 'leaks', href: portalPage(123) },
  { id: 'trace', title: 'Outage Trace', short: 'Trace', icon: 'trace', href: LINKS.outageTrace },
];
