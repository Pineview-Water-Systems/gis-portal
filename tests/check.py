"""Open every section on desktop and phone, signed out, and fail on anything a user would notice.

    python tests/check.py http://127.0.0.1:8080/ [folder for screenshots]
"""
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = sys.argv[1]
SHOTS = Path(sys.argv[2]) if len(sys.argv) > 2 else None
SECTIONS = re.findall(r"id: '(\w+)'[^\n]*load:", (Path(__file__).parent.parent / "sections/index.js").read_text())
PHONE = dict(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
DESK = dict(viewport=dict(width=1440, height=900))
MAP_READY = "() => { const m = document.querySelector('arcgis-map'); return m?.view?.ready && !m.view.updating }"


def look(kind):
    bad = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(**(PHONE if kind == "phone" else DESK))

        def visit(name, address, steps=lambda page: None):
            page, seen = context.new_page(), []
            page.on("pageerror", lambda e: seen.append(f"page error: {str(e)[:200]}"))
            page.on("console", lambda m: seen.append(f"console: {m.text[:200]}") if m.type == "error" else None)
            page.on("response", lambda r: seen.append(f"HTTP {r.status} {r.url[:120]}") if r.status >= 400 else None)
            try:
                page.goto(BASE + address)
                page.wait_for_function("() => !document.querySelector('.wait') && !/Loading\\.\\.\\./.test(document.getElementById('panel').innerText)", timeout=40000)
                page.wait_for_function(MAP_READY, timeout=60000)
                steps(page)
                text = page.inner_text("#panel")
                if "could not load" in text.lower():
                    seen.append("panel says something could not load")
                if len(text) < 20 and not page.query_selector("#panel iframe"):
                    seen.append("panel is empty")
                if page.query_selector("arcgis-authentication, .esri-identity-modal"):
                    seen.append("asks for a sign-in")
                if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                    seen.append("page scrolls sideways")
            except Exception as e:
                seen.append(f"{type(e).__name__}: {str(e)[:200]}")
            if SHOTS:
                SHOTS.mkdir(parents=True, exist_ok=True)
                page.wait_for_timeout(1500)
                page.screenshot(path=SHOTS / f"{kind}_{name}.png")
            page.close()
            bad.extend(f"{kind} {name}: {s}" for s in seen)
            print("FAIL" if seen else "ok  ", kind, name, flush=True)

        for s in SECTIONS:
            visit(s, f"#/{s}")

        def pick_request(page):
            page.click(".list button >> nth=0")
            page.wait_for_selector("#panel iframe")
            page.frame_locator("#panel iframe").locator("#out section, #pick button, #msg:not(:empty)").first.wait_for(timeout=30000)
            page.wait_for_function(MAP_READY, timeout=60000)
            scale = page.evaluate("document.querySelector('arcgis-map').view.scale")
            if scale > 2500:
                raise AssertionError(f"map did not zoom to the request (scale {scale:.0f})")
            page.click("[data-back]")
            page.wait_for_selector(".chips")

        visit("pick_request", "#/dispatch", pick_request)
        def pick_parcel(page):  # an address with several units: choose one, then its lookup opens
            page.click(".list button >> nth=0")
            page.frame_locator("#panel iframe").locator("#out section").first.wait_for(timeout=30000)

        visit("search", "#/dispatch?find=2719%20N%2050%20E", pick_parcel)
        browser.close()
    return bad


if __name__ == "__main__":
    with ThreadPoolExecutor(2) as pool:
        problems = [b for r in pool.map(look, ["desk", "phone"]) for b in r]
    print("\n".join(problems) or "All good.")
    sys.exit(bool(problems))
