"""Uses the page in Chromium, on a desk and on a phone, and asks axe-core about it.

python bench/check_page.py [axe.min.js] [--pictures]
"""

from __future__ import annotations

import functools
import pathlib
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import Page, expect, sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CARD = """
  .lead, .try, footer, .first, main > section { display: none !important }
  body { height: 630px; overflow: hidden } header, main { max-width: none; padding: 0 60px }
  h1 { font-size: 88px; padding-top: 48px } form { margin-top: 34px } label { font-size: 21px } input { height: 84px; font-size: 40px } #found { margin-top: 28px } #found li:nth-child(n+4), #found code { display: none } #found b { font-size: 21px } h3 { font-size: 28px }
"""
WIDE = """w => [...document.querySelectorAll("body *")].filter(e => e.getBoundingClientRect().right > w)
  .map(e => e.outerHTML.slice(0, 120)).slice(-3)"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_: object) -> None:
        pass


def use(page: Page, address: str) -> None:
    answer, why = page.locator("#answer"), page.locator("#why")
    page.goto(address)
    expect(answer).to_have_text("3 of 12 take them for equal.")
    expect(page.locator("#found .yes li")).to_have_count(3)
    expect(page.locator("#found .error li")).to_have_count(2)
    page.get_by_role("button", name="any letter and 0").click()
    expect(why).to_contain_text("MySQL takes 408")
    page.get_by_role("button", name="two texts with 0e").click()
    expect(answer).to_have_text("2 of 12 take them for equal.")
    page.get_by_role("button", name="nothing and null").click()
    expect(answer).to_have_text("2 of 12 take them for equal.")
    page.fill("#stored", "abc")
    page.fill("#sent", '"abc"')
    expect(answer).to_have_text("The very same text.")
    page.fill("#sent", '"xyz"')
    expect(answer).to_have_text("Nobody takes them for equal.")
    page.fill("#sent", "<img src=x>")
    expect(answer).to_have_text("Write it as in JSON.")
    page.fill("#sent", "1234567890123456")
    expect(answer).to_have_text("Too many digits.")


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "site")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    address = f"http://127.0.0.1:{server.server_port}/"
    axe = [a for a in sys.argv[1:] if a.endswith(".js")]
    with sync_playwright() as play:
        browser = play.chromium.launch()
        for width, height in ((1280, 900), (390, 844), (320, 640)):
            page = browser.new_context(viewport={"width": width, "height": height}, bypass_csp=bool(axe)).new_page()
            said: list[str] = []
            page.on("console", lambda m, said=said: said.append(m.text))
            page.on("pageerror", lambda e, said=said: said.append(str(e)))
            outside: list[str] = []
            page.on("request", lambda r, o=outside: None if r.url.startswith((address, "data:")) else o.append(r.url))
            use(page, address)
            page.goto("about:blank")
            page.goto(address)
            expect(page.locator("#answer")).to_contain_text("of 12")
            for text in (None, "w" * 300, "x"):
                if text:
                    page.fill("#stored", text)
                wide = page.evaluate(WIDE, width)
                assert page.evaluate("document.documentElement.scrollWidth") <= width, f"wider than {width}: {wide}"
                if axe:
                    page.evaluate(pathlib.Path(axe[0]).read_text("utf-8"))
                    found = page.evaluate("axe.run().then(r => r.violations.map(v => [v.id, v.nodes[0].html]))")
                    assert not found, found
            assert not said, said
            assert not outside, outside
            print(f"{width} x {height}: fine")
        if "--pictures" in sys.argv:
            card = browser.new_context(viewport={"width": 1200, "height": 630}, bypass_csp=True).new_page()
            card.goto(address)
            expect(card.locator("#answer")).to_contain_text("of 12")
            card.add_style_tag(content=CARD)
            card.evaluate("document.fonts.ready")
            card.screenshot(path=str(ROOT / "site" / "card.png"))
            demo = browser.new_page(viewport={"width": 1280, "height": 1240})
            demo.goto(address)
            expect(demo.locator("#answer")).to_contain_text("of 12")
            demo.evaluate("document.fonts.ready")
            demo.screenshot(path=str(ROOT / "docs" / "demo.png"))
        browser.close()


if __name__ == "__main__":
    main()
