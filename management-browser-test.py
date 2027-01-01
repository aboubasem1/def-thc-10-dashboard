from playwright.sync_api import sync_playwright
import json
from pathlib import Path
import tempfile

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 390, "height": 844}, accept_downloads=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:8765/management.html")
    page.wait_for_selector("#type option", state="attached")
    page.locator("#name").fill("Synthetic QM record")
    page.get_by_role("button", name="Speichern").click()
    assert page.locator("#open").inner_text() == "1"
    page.get_by_role("button", name="Bearbeiten").click()
    page.locator("#status").select_option("review")
    page.get_by_role("button", name="Speichern").click()
    assert page.locator("#review").inner_text() == "1"
    page.get_by_role("button", name="Produkt & Markt").click()
    assert page.locator("#review").inner_text() == "0"
    page.locator("#name").fill("Synthetic design")
    page.get_by_role("button", name="Speichern").click()
    page.locator("#search").fill("no matching record")
    assert page.locator("#list .empty").is_visible()
    page.reload()
    assert page.locator("#review").inner_text() == "1"
    page.get_by_role("button", name="Produkt & Markt").click()
    assert page.locator("#open").inner_text() == "1"
    with page.expect_download() as downloaded:
        page.get_by_role("button", name="Arbeitsdaten exportieren").click()
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "export.json"
        downloaded.value.save_as(path)
        payload = json.loads(path.read_text())
        assert len(payload["records"]) == 2
        page.locator("#file").set_input_files(path)
        page.get_by_text("Import übernommen", exact=False).wait_for()
    for width in (320, 390, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, page.evaluate("Array.from(document.querySelectorAll(\'body *\')).filter(el => el.getBoundingClientRect().right > innerWidth + 1).map(el => [el.tagName, el.className, el.id, el.getBoundingClientRect().right]).slice(0,12)"))
    assert not errors, errors
    browser.close()
