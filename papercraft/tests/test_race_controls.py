"""Run against local Vite with PAPER_BASE_URL=http://127.0.0.1:5173 python3 -m unittest discover -s papercraft/tests."""
import os
import shutil
import unittest

from playwright.sync_api import sync_playwright


class RaceControlsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        playwright = sync_playwright().start()
        cls.addClassCleanup(playwright.stop)
        cls.browser = playwright.chromium.launch(
            executable_path=shutil.which("google-chrome") or shutil.which("chromium"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.page = self.browser.new_page(viewport={"width": 1280, "height": 720})
        self.addCleanup(self.page.close)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("console", lambda msg: self.errors.append(msg.text) if msg.type == "error" else None)

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def load_track(self, track):
        base = os.environ.get("PAPER_BASE_URL", "http://127.0.0.1:5173").rstrip("/")
        self.page.goto(f"{base}/papercraft/?track={track}&mobile=0", wait_until="commit")
        self.page.wait_for_function("window.__papercraft?.ready", timeout=120_000)

    def test_stationary_grid_scenery(self):
        page = self.page
        for track in ("picnic", "mountain", "beach", "bbq"):
            with self.subTest(track=track):
                self.load_track(track)
                for _ in range(2):
                    page.evaluate("() => { __papercraft.restart(); __papercraft.step(__game.T_GO - 0.05) }")
                    self.assertEqual(page.evaluate("__game.popups().filter(p => p.fired).length"), 0)
                    page.evaluate("() => __papercraft.step(0.15)")
                    self.assertEqual(page.evaluate("__game.state.phase"), "race")
                    self.assertEqual(page.evaluate("__game.popups().filter(p => p.fired).length"),
                                     9 if track == "picnic" else 0)
                    page.keyboard.down("w")
                    page.evaluate("() => __papercraft.step(0.9)")
                    page.keyboard.up("w")
                    self.assertTrue(page.evaluate("__game.popups().some(p => p.fired)"))

    def test_dismissing_picker_restores_race_controls(self):
        self.load_track("mountain")
        page = self.page
        button = page.get_by_role("button", name="Track Downhill Mountain")
        links = page.get_by_role("navigation", name="Choose track")
        for dismissal in ("Escape", "outside click", "current track", "toggle button"):
            with self.subTest(dismissal=dismissal):
                page.evaluate("() => { __papercraft.restart(); __papercraft.step(6) }")
                if dismissal == "Escape":
                    button.focus()
                    page.keyboard.press("Space")
                else:
                    button.click()
                links.wait_for()
                if dismissal == "Escape":
                    page.keyboard.press("Escape")
                elif dismissal == "outside click":
                    page.mouse.click(640, 360)
                elif dismissal == "current track":
                    links.get_by_role("link", name="Downhill Mountain").click()
                else:
                    button.click()
                links.wait_for(state="hidden")
                page.wait_for_function("document.activeElement === document.querySelector('canvas')")
                page.keyboard.down("w")
                page.evaluate("() => __papercraft.step(0.4)")
                self.assertGreater(page.evaluate("__game.state.speed"), 5)
                page.keyboard.up("w")
                page.evaluate("() => __game.giveItem('shield')")
                page.keyboard.press("e")
                self.assertGreater(page.evaluate("__game.loadout.shield"), 0)
                for key in ("r", "h"):
                    self.assertEqual(page.evaluate("__game.state.phase"), "race")
                    page.keyboard.press(key)
                    self.assertEqual(page.evaluate("__game.state.phase"), "intro")
                    self.assertEqual(page.evaluate("__game.track.id"), "mountain")
                    page.evaluate("() => __papercraft.step(6)")
