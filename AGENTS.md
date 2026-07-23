# AGENTS.md

## Cursor Cloud specific instructions

This repository is a single, self-contained static HTML dashboard: `def-thc-10-dashboard.html` (a German-language "DEF-THC-10" pharmacy-compounding tracker). There is no package manager, no build step, and no automated lint/test/build tooling.

### Running the app (development)

Serve the repo root with any static file server and open the HTML page, e.g.:

```bash
python3 -m http.server 8000
# open http://localhost:8000/def-thc-10-dashboard.html
```

Opening the file directly via `file://` also works. Editing is done by modifying the inline `<style>`/`<script>` in the single HTML file.

### Non-obvious caveats

- Persistence uses an injected host bridge `window.storage` (namespaced keys `defthc10:`). In a plain browser this bridge is absent, so `STORAGE_AVAILABLE` is false: To-Dos, dossier chapter state, and card layout work in-memory only and are NOT saved across reloads, and the "Gespeichert" toast will not fire for those actions. This is expected — the app degrades gracefully.
- Google Fonts are loaded from a CDN (`fonts.googleapis.com`). Without internet the layout still works using fallback system fonts.
- There are no databases, backend APIs, or auxiliary services.
