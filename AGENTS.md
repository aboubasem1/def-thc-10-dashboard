# AGENTS.md

## Cursor Cloud specific instructions

This repository is a small set of self-contained static HTML pages (no package manager, no build step, no automated lint/test/build tooling):

- `def-thc-10-dashboard.html` — DEF-THC-10 pharmacy-compounding tracker
- `zutatenrechner.html` — batch-size ingredient calculator: full BOM scaled from confirmed 3.3 g × 440 base
- `gelierregler.html` — batch-size regulator: live ingredient scale + Ph. Eur. 2.9.5 mass tolerance
- `techstack.html` — CannDirekt Ops Platform tech-stack overview with Einfach/Technisch view switch
- `index.html` — redirects to `techstack.html`

### Running the app (development)

Serve the repo root with any static file server and open the HTML page, e.g.:

```bash
python3 -m http.server 8000
# open http://localhost:8000/techstack.html
# open http://localhost:8000/def-thc-10-dashboard.html
# open http://localhost:8000/zutatenrechner.html
# open http://localhost:8000/gelierregler.html
```

Opening files directly via `file://` also works. Editing is done by modifying the inline `<style>`/`<script>` in each HTML file.

### Source-of-truth defaults (consistency)

- Destillat concentration defaults to **CoA 88,72 %** (Cannamedical). The **85 %** toggle exists only to surface concentration drift — not as an approved calc basis.
- Configuration defaults to **3,0 g · 440** (dossier-leading view). The **3,3 g** and **3,5 g** toggles exist because the binding config is still undecided; do not hard-code one as final in new documents without an explicit decision.
- Kennzeichnung / Kap. 10: **MedCanG · § 8 ApBetrO** only. BtMVV / „Enthält Betäubungsmittel“ is taboo.
- 3,0 g recipe rows (except Destillat, TNC, Säure) are **scaled from the confirmed 3,3 g recipe**. Replace with HP-DEF-THC-10-01 figures when available. TNC 3,0 g and Säure 26,0 g stay fixed batch absolutes.

### Non-obvious caveats

- Persistence uses an injected host bridge `window.storage` (namespaced keys `defthc10:`). In a plain browser this bridge is absent, so `STORAGE_AVAILABLE` is false: To-Dos, dossier chapter state, prefs (config/conc), and card layout work in-memory only and are NOT saved across reloads, and the "Gespeichert" toast will not fire for those actions. This is expected — the app degrades gracefully.
- Google Fonts are loaded from a CDN (`fonts.googleapis.com`). Without internet the layout still works using fallback system fonts.
- There are no databases, backend APIs, or auxiliary services.
- Bestandsmengen and MHD for Destillat/Glukosesirup are not captured yet — Rohstoff-Board marks them as missing.
- Dashboard view switch (`Einfach` / `Technisch`) persists via `localStorage` and optional `window.storage` (`defthc10:view`). Paperless signature slot toggles use `defthc10:sigSlots`.
- Ops mapping is documentary only (no live Keycloak/Paperless/API calls in this static tool).
