"""Render the Cloud Valley logo files from public/brand/cloud-valley-logo.svg.

  python3 scripts/brand/logo.py && python3 scripts/brand/render.py

One logo everywhere (owner decision 2026-12-22): the mark alone, no box.
- public/brand/cloud-valley-logo.png  512, transparent (Google company logo)
- src/app/icon.png                    512, transparent (browser icon)
- src/app/favicon.ico                 16/32/48/64, transparent (browser tab), thicker lines
- src/app/apple-icon.png              180, mark on the site's paper colour
                                      (iPhone fills transparent icons with black)
- public/og-default.png               1200x630, mark centred on the paper colour (share picture)
Needs Playwright with Chrome and Pillow.
"""
import importlib.util
import io
from PIL import Image
from playwright.sync_api import sync_playwright

PAPER = "#f2ede3"
SVG = open("public/brand/cloud-valley-logo.svg").read()
_spec = importlib.util.spec_from_file_location("logo", "scripts/brand/logo.py")
_logo = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_logo)
TAB_SVG = _logo.svg(ring_scale=3.6, thick=True, pad=14)

def render(browser, w, h, mark, bg=None, svg=SVG):
    # A fresh page per size: shrinking one page's viewport can return a stale, tiled screenshot.
    page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
    s = svg.replace("<svg ", f'<svg width="{mark}" height="{mark}" ', 1)
    page.set_content(f'<html><body style="margin:0;width:{w}px;height:{h}px;display:flex;'
                     f'align-items:center;justify-content:center;background:{bg or "transparent"}">{s}</body></html>')
    im = Image.open(io.BytesIO(page.screenshot(omit_background=bg is None))).convert("RGBA")
    page.close()
    return im

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    big = render(b, 512, 512, 512)
    big.save("public/brand/cloud-valley-logo.png")
    big.save("src/app/icon.png")
    # Tab icon: the same logo with slightly thicker lines so it still reads at 16 and 32 px.
    # Each size is drawn at twice its size and scaled down, like a browser would.
    sizes = [16, 32, 48, 64]
    frames = [render(b, s * 2, s * 2, s * 2, svg=TAB_SVG).resize((s, s), Image.LANCZOS) for s in sizes]
    frames[-1].save("src/app/favicon.ico", sizes=[(s, s) for s in sizes], append_images=frames[:-1])
    render(b, 180, 180, 156, PAPER).convert("RGB").save("src/app/apple-icon.png")
    render(b, 1200, 630, 500, PAPER).convert("RGB").save("public/og-default.png")
    b.close()
