# Pineview GIS Portal

The new Portal, built a section at a time beside the current one. It is plain HTML and JavaScript with no build step: edit a file, commit, push, and it is live in a minute or two.

- Reads public ArcGIS layers only. No sign-in, no geocoder, no credits, and it never writes to a layer.
- Maps are the same web maps the current Portal uses, loaded by item ID. Edit them in Map Viewer and the change shows here.
- Everything on this site is public. Do not add private data or keys.

## Where things are

| Path | What it is |
|---|---|
| `js/config.js` | Every layer address and link |
| `sections/index.js` | The menu |
| `sections/*.js` | One file for each section |
| `js/data.js` | Reads layers: caching, retries, limits |
| `js/ui.js` | Cards, lists, filters, icons |
| `js/map.js` | The map: open, zoom, mark, find a layer |
| `js/lookup.js` | Address and parcel search, and the lookup panel |
| `js/app.js` | Menu, search box, page addresses, refreshing |
| `portal.css` | The look |

## Add a section

1. Copy `sections/_template.js` and rename it.
2. Add its layers to `js/config.js`.
3. Add a line to `sections/index.js` with the web map's item ID. The map and every layer on it must be public, or the whole map asks for a sign-in.
4. Run it locally, then run the check.

A section loads only when it is opened, so a mistake in one does not break the others. To add a line to Home, add an entry to `LINES` in `sections/home.js`.

## Page addresses

- `#/dispatch` opens a section
- `#/dispatch?request=12345` opens a request
- `#/dispatch?find=2719 N 50 E` looks up an address or parcel number

## Run and check it

    python -m http.server 8080
    python tests/check.py http://127.0.0.1:8080/

The check opens each section on desktop and phone, signed out, and fails on page errors, sign-in prompts, empty panels or refused layers. It needs Playwright for Python.
