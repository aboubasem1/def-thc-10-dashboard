# DEF-THC-10 · Product & Architecture Audit

**Scope:** Repository `aboubasem1/def-thc-10-dashboard` (main @ `18697b4` + analysis branch)  
**Mode:** Analysis only — no domain values changed, no large refactor started  
**Date:** 2026-08-10  

Evidence base: `def-thc-10-dashboard.html` (~886 LOC), `techstack.html`, `index.html`, `AGENTS.md`, commit history.

---

# 1 Executive Summary

1. The product is an **operational Defektur tracker**, not a marketing page — but the UI currently behaves like a **status collage** of 11 peer cards.
2. There is **almost no derived state**: bottlenecks, ampel, ops-docs, todos, and dossier progress are independently hardcoded or manually toggled.
3. The only real computation is `batchRecipe()`; everything else is presentation of static facts.
4. **CoA / config / label** are the true critical facts — yet blockers/todos/ampel do not update when toggles change.
5. Persistence is **split and inconsistent**: `window.storage` for most keys; `localStorage` only for `view` + `sigSlots`; plain browser silently loses most state.
6. Dossier `done` checkboxes are **cosmetic progress** — they do not reflect document readiness, signatures, or ampel lights.
7. Signature slots can be marked “signiert” with **no gate** against missing analytics, stale HP, or open blockers.
8. Todos largely **duplicate** bottlenecks #1–#3/#9 — two boards, one mental model.
9. Einfach/Technisch currently swaps **copy**, not **information architecture** or action priority.
10. Drag-and-drop card layout optimizes personal arrangement over **process priority**.
11. Cost figures are **ASSUMPTION** (€/g hardcoded) but displayed with the same visual weight as CoA-derived masses.
12. Batch mass KPIs show `Batch-Soll` vs `Summe Zeilen` without explaining the structural mass gap (fixed TNC/Säure + calculated Destillat).
13. Ops Platform mapping (`abc-defektur`, Paperless, `/logs`) is **documentary only** — good intent, zero runtime coupling.
14. Recommended path: **modular Vanilla domain core** (not React rewrite), then optionally embed into Ops later.
15. Highest leverage: **single product state → blockers → next action → release gate**, then collapse UI around that.

---

# 2 Current Architecture

## Files

| File | Role |
|------|------|
| `def-thc-10-dashboard.html` | Entire product: CSS + markup + domain constants + rendering + persistence |
| `techstack.html` | Separate Ops Platform explainer (Einfach/Technisch); no shared domain module |
| `index.html` | Meta-refresh redirect → `techstack.html` (not the Defektur tool) |
| `AGENTS.md` | Agent/dev notes: CoA defaults, persistence caveats, no live Ops APIs |

No package.json, no tests, no CI, no TypeScript, no backend in this repo.

## Technologies

- Vanilla HTML/CSS/JS (IIFE)
- Google Fonts CDN
- Optional host bridge `window.storage`
- Browser `localStorage` (partial)

## State

Mutable runtime state:

- `state = { configId, concPct, view }`
- `chapters[].done`
- `todos[]`
- `sigSlots[].done`
- DOM card order (`layout`)

Immutable / hardcoded:

- `COA_PCT`, `DRIFT_PCT`, `THC_MG_PER_PIECE`
- `CONFIGS`, `BASE` (fixed/scalable/prices)
- `bottlenecks[]`, `mats[]`, `tests[]`, `ampelChapters[]`, `opsDocs[]`, `lifecycle[]`

## Storage

| Key | Bridge `window.storage` | `localStorage` | Plain browser |
|-----|-------------------------|----------------|---------------|
| `prefs` (config/conc) | yes | no | lost on reload |
| `chapters` | yes | no | lost |
| `todos` | yes | no | lost |
| `layout` | yes | no | lost |
| `view` | yes | yes | kept via localStorage |
| `sigSlots` | yes | yes | kept via localStorage |

`sGet`/`sSet` no-op when bridge absent — no unified adapter, no schema version, no migrate.

## Rendering

- Imperative DOM: `innerHTML`, `insertAdjacentHTML`, full list rebuilds
- Per-feature render functions; no central store/subscribe
- `esc()` used for most user/static strings in lists; some static HTML in label card is hardcoded

## Domain data (as coded)

- Product: DEF-THC-10, 10 mg THC/Stück, § 8 ApBetrO, MedCanG
- Configurations: 3.0g/440, 3.3g/440, 3.5g/880
- Recipe base: confirmed 3.3g batch absolute amounts; TNC/Säure fixed; others scale
- Materials: Destillat (Cannamedical CoA 88.72%), Pektin, Glukose, Formen
- Docs: 14 dossier chapters + Ops retention docs + Paperless slots
- Analytics: ZL, Miraculix, Jürgen Meins (static waiting)

## Features (UI cards)

1. Lifecycle strip  
2. Bottlenecks  
3. Chargen / Rezeptur & Kosten  
4. Kennzeichnung  
5. Ops Pflichtakte  
6. Signatures  
7. Rohstoffe  
8. Dokumenten-Ampel  
9. Dossier checklist  
10. Analytik  
11. Todos  

## Dependencies / integrations

- **None live.** Paperless, Keycloak, Ops API, Hublify mentioned only as text.
- Fonts CDN is the only network dependency at runtime.

## Static vs dynamic

| Dynamic (user can change in UI) | Static (code constants) |
|--------------------------------|-------------------------|
| config / conc toggles | bottlenecks, mats, tests, ampel, opsDocs |
| chapter checkmarks | lifecycle steps |
| todos CRUD | BASE recipe & prices |
| signature toggles | label taboo copy |
| card order | CoA authoritative % |

---

# 3 Feature Map

| Feature | Purpose | Input | State | Output | Dependencies | Problem |
|---------|---------|-------|-------|--------|--------------|---------|
| Config toggle | Compare piece mass / count variants | click | `state.configId` | recipe KPIs/table | CONFIGS, BASE | Not a binding decision; UI default ≠ decided |
| CoA/Drift toggle | Show concentration drift effect | click | `state.concPct` | destillat mass, cost, warn | COA_PCT, DRIFT_PCT | Does not update blockers/todos/ampel |
| batchRecipe | Compute masses & cost | configId, concPct | derived | rows, KPIs | BASE, CONFIGS, prices | Mass gap unexplained; prices ASSUMPTION |
| Truth bar | Snapshot of CoA/config/label | state | derived chips | visual status | state | Label chip always “ok” while BN#3 open |
| Bottlenecks | List known blockers | static array | none | list | human knowledge | Not derived from state |
| Todos | Action list | static seed + user | todos[] | list | overlaps BN | Duplicate SoT |
| Dossier chapters | Manual progress | click | chapters[].done | % bar | none semantic | Cosmetic completion |
| Ampel | Chapter RAG lights | static | none | dots | duplicates chapters | Not linked to chapters/signatures |
| Ops docs | Retention map | static | none | list | Ops compliance copy | Status not connected to HP/sig |
| Signatures | Track Paperless slots | click | sigSlots[].done | pills | none | No prerequisites / no release effect |
| Materials | Supplier/doc status | static | none | list | BN#4–8 | Missing MHD/stock not actionable fields |
| Analytics | External HPLC status | static | none | list | release narrative | No result values / pass-fail |
| Lifecycle | Process education | static | none | strip | Ops story | No live stage highlighting |
| Einfach/Technisch | Audience mode | click | view | CSS hide/show | copy dualism | Text swap ≠ progressive disclosure |
| Card DnD | Personal layout | drag | layout ids | order | storage | Competes with process IA |
| Techstack page | Ops education | none | view only | docs UI | separate app | Splits entry (`index` → techstack) |

---

# 4 Critical Logic Problems

## P0

### P0-1 Multiple Sources of Truth for the same operational facts
- **Problem:** CoA drift, config drift, label taboo, HP staleness appear in bottlenecks, todos, ampel, opsDocs, truth bar — independently.
- **Evidence:** `bottlenecks` static; `todos` seeded with same themes; `ampelChapters` hardcoded red/yellow; truth bar derives only from toggles.
- **Impact:** User can “fix” a todo or mark chapter done while BN/ampel still scream red; trust in the tool collapses.
- **Root Cause:** No product state model; UI boards are content silos.
- **Recommended Fix:** One `ProductState` + selectors that derive blockers, tasks, document freshness, release gate.
- **Effort:** 4/5 (design + modularization)

### P0-2 Cosmetic completion / approval
- **Problem:** Dossier `done` and signature `signiert` do not gate anything.
- **Evidence:** `chapters` click toggles only progress bar; `sigSlots` toggle only local pill; no check against analytics/HP/BN.
- **Impact:** False sense of release readiness — critical for a Defektur tool.
- **Root Cause:** Status treated as UI chrome.
- **Recommended Fix:** Release gate derived from explicit conditions; signatures cannot complete gate alone.
- **Effort:** 3/5  
- **Note:** Exact regulatory gate rules = **DOMAIN VALIDATION REQUIRED**.

### P0-3 Persistence silently fails for core prefs in plain browser
- **Problem:** AGENTS.md documents that without `window.storage`, todos/chapters/prefs/layout do not persist — but view/sig do via localStorage.
- **Evidence:** `sGet`/`sSet` early-return; only view/sig write localStorage.
- **Impact:** Users lose config/conc and checklist; false confidence after toast absence.
- **Root Cause:** Dual incomplete adapters.
- **Recommended Fix:** Single storage adapter with localStorage fallback + schema version.
- **Effort:** 2/5

## P1

### P1-1 Blockers do not react to UI state
- **Problem:** Switching to 85% shows warn box but BN#1 remains static “ungelöst”; switching config does not change BN#2 resolution semantics.
- **Evidence:** `renderChargen` vs static `bottlenecks` render once.
- **Impact:** Dashboard lies about current severity.
- **Recommended Fix:** Blocker engine from selectors.
- **Effort:** 3/5

### P1-2 Document model triplicated
- **Problem:** 14 chapters checklist + 14 ampel rows + 4 ops docs + signature board describe overlapping artefacts.
- **Evidence:** HP appears in chapters, ampel K03, opsDocs[0], todos#4/#5, lifecycle step 02/04.
- **Impact:** Cognitive overload; inconsistent statuses.
- **Recommended Fix:** Unified Document entities; one UI projection.
- **Effort:** 4/5

### P1-3 Todos duplicate blockers
- **Problem:** Seed todos #1–#3 mirror BN #1–#3.
- **Evidence:** identical wording themes.
- **Impact:** Double maintenance; conflicting done states.
- **Recommended Fix:** System actions derived from blockers; manual tasks separate.
- **Effort:** 2/5

### P1-4 Batch mass semantics unclear
- **Problem:** `targetMass = pieceG * pieces` vs `massG = sum(rows)` diverge because Destillat is calculated and TNC/Säure are fixed absolutes while others scale by mass ratio.
- **Evidence:** KPI shows both; e.g. 3.3/440 target 1452 vs sum ~1456.5.
- **Impact:** Users may distrust recipe engine or “correct” the wrong number.
- **Recommended Fix:** Explicit labels: target piece-mass total vs bill-of-materials sum; surface delta; **DOMAIN VALIDATION** on whether fixed TNC/Säure absolute policy is intended when scaling configs.
- **Effort:** 2/5 (+ domain)

### P1-5 Truth bar label chip always OK
- **Problem:** Chip “Kennzeichnung: MedCanG · kein BtMVV” is always green while BN#3 says label still contains taboo terms in real documents.
- **Evidence:** hardcoded `truth-chip ok` for label.
- **Impact:** Confuses “policy intent” with “document compliance status”.
- **Recommended Fix:** Separate policy target vs document status.
- **Effort:** 1/5

## P2

### P2-1 Einfach/Technisch is mostly bilingual copy
- **Evidence:** `only-simple` / `only-tech` CSS classes on paragraphs.
- **Impact:** Misses progressive disclosure opportunity.
- **Fix:** Einfach = status+action; Technisch = provenance+IDs+deps.
- **Effort:** 3/5

### P2-2 Costs presented as facts
- **Evidence:** `BASE.prices` hardcoded; UI shows “Materialkosten” without “Annahme”.
- **Impact:** Business decisions on fake precision.
- **Fix:** Mark ESTIMATE; optional hide in Einfach until sourced.
- **Effort:** 1/5

### P2-3 index.html lands on techstack, not Defektur tool
- **Evidence:** meta refresh to techstack.
- **Impact:** Wrong default entry for the product named DEF-THC-10.
- **Fix:** index → dashboard (or chooser).
- **Effort:** 1/5

### P2-4 Accessibility gaps
- **Evidence:** signature rows are clickable `div`s; dossier rows are `li` with click; DnD not keyboard operable; status often color-only dots.
- **Impact:** QA/apotheke keyboard/AT users impaired.
- **Fix:** buttons, roles, non-color labels.
- **Effort:** 2/5

### P2-5 No tests for recipe math
- **Evidence:** no test files.
- **Impact:** scaling/CoA regressions silent.
- **Fix:** minimal node tests for `batchRecipe` pure function after extraction.
- **Effort:** 2/5

## P3

### P3-1 Inline styles / magic status strings
- Many status class names (`bad/wait/struct/dev/valid/offen`) mixed with German labels.
### P3-2 Card hover lift on dense board
- Visual noise; low value.
### P3-3 Animation stagger for 11 cards
- Decorative.

---

# 5 Duplicate Sources of Truth

| Fact | Defined in | Used by | Risk | Recommended authoritative source |
|------|------------|---------|------|----------------------------------|
| CoA % 88.72 | `COA_PCT` const | truth bar, toggles, mats meta, BN text, todos seed | Low if const stays single — **high** if docs diverge outside tool | `coa.thcPercent` (IngredientLot/CoA entity) |
| Drift 85% | `DRIFT_PCT` + BN/todos text | toggle, warnings, BN, todos | Medium — texts may drift from const | derived: `calcConc != coa` |
| Binding config undecided | CONFIGS flags + BN#2 + todos#2 + notes | many UIs | High | `formulaDecision.status = UNDECIDED\|LOCKED` + `lockedConfigId` |
| Label BtMVV taboo | BN#3, label card, truth chip, todos#3 | conflicting “ok” vs “ungelöst” | High | `labelCompliance.status` |
| HP needs update | BN#9, ampel K03, opsDocs HP, todos#4/5 | quadruple | High | `documents[HP].status` derived from `basedOnFormulaVersion` |
| Chapter progress | `chapters[].done` | dossier bar | High false completion | derived from document statuses |
| Ampel lights | `ampelChapters[].light` | ampel card | High stale | derived from documents |
| Analytics waiting | `tests[]` static | analytics card, ampel K12 text | Medium | `analyses[].status` |
| Signature done | `sigSlots[].done` | signature card only | High if treated as release | `approvals[]` gated |
| Material MHD/stock missing | mats tags + AGENTS + todos#6 | rohstoff, todos | Medium | `ingredientLot` fields |
| Prices | `BASE.prices` | cost KPIs | Medium misread as fact | `costAssumptions` marked ESTIMATE |
| Lifecycle stage | static strip | education only | Low | derived `workflow.stage` |

---

# 6 Dependency Graph

```mermaid
flowchart TD
  CoA[CoA / IngredientLot Destillat]
  Dec[FormulaDecision / Config]
  Formula[FormulaVersion + batchRecipe]
  Mats[Other Ingredients + SupplierDocs]
  Label[Label / Kennzeichnung]
  Docs[Documents: HP PA SB RB VEV ...]
  Anal[Analyses ZL/MX]
  Sig[Approvals / Paperless]
  Rel[ReleaseGate]
  Arch[Archive / Audit]

  CoA --> Formula
  Dec --> Formula
  Mats --> Formula
  Formula --> Docs
  Label --> Docs
  Mats --> Docs
  Formula --> Anal
  Docs --> Sig
  Anal --> Sig
  Sig --> Rel
  Rel --> Arch

  CoA -.->|mismatch| Blk[Blockers]
  Dec -.->|undecided| Blk
  Mats -.->|missing CoA/MHD| Blk
  Docs -.->|stale/missing| Blk
  Anal -.->|pending/fail| Blk
  Sig -.->|incomplete| Blk
  Blk --> Rel
  Blk --> NBA[NextBestAction]
```

ASCII (same story):

```
Rohstoff/CoA + Config-Entscheidung
        ↓
   FormulaVersion (batchRecipe)
        ↓
  Dokumente (HP/PA/SB/RB/Label)
        ↓
     Analytik
        ↓
   Signaturen (Paperless)
        ↓
   Release Gate
        ↓
   Akte / Audit
```

Per step (condensed):

| Step | Inputs | Output | Prerequisites | Owner (assumed) | Statuses | Blockers | Downstream | Completion |
|------|--------|--------|---------------|-----------------|----------|----------|------------|------------|
| Config decision | dossier vs last batch | locked config | none | Apotheke/Herstellung | UNDECIDED/LOCKED | undecided | formula, docs | explicit lock |
| CoA binding | supplier CoA | conc used | CoA present | Einkauf/QA | VERIFIED/MISSING | missing/mismatch | formula | CoA linked |
| Formula | config+coa+BASE | BOM+cost | decision+coa | Herstellung | DRAFT/ACTIVE | invalid inputs | docs/anal | version frozen |
| Documents | formula version | doc set | formula active | QA/Apotheke | DRAFT/STALE/REVIEW/APPROVED | missing/stale/taboo | signatures | all required CURRENT |
| Analytics | sample/batch | results | manufactured batch | External lab | WAITING/PASS/FAIL | waiting/fail | release | required PASS |
| Signatures | docs ready | signed set | docs+anal rules TBD | Apotheker/QA | OPEN/SIGNED | missing | release | required roles signed |
| Release | all gates | RELEASED | no critical blockers | QA | BLOCKED/READY/RELEASED | any critical | archive | gate green |

**DOMAIN VALIDATION REQUIRED** for: whether analytics must precede signatures; which docs are mandatory for release; whether 3.0g derived BASE may ever be locked.

---

# 7 Proposed Domain Model

## Entities (lean, evidence-based)

**Keep / introduce**

- `Product` — DEF-THC-10 metadata (strength target, legal frame tags)
- `FormulaBase` — BASE fixed/scalable amounts (from confirmed 3.3g)
- `FormulaConfig` — pieceG, pieces, netPieces, flags (derived/drift/dossierLead)
- `FormulaDecision` — undecided | lockedConfigId + lockedAt
- `CoA` / `IngredientLot` — destillat lot id, thcPercent, supplier, mhd?, qty?
- `Ingredient` — catalog (pektin, glukose, …) + quality flags
- `SupplierDocument` — PP-AS, RB, VEV, Maé conformity
- `RecipeSnapshot` — output of `batchRecipe` (derived, not edited)
- `Document` — type, chapter?, version, basedOnFormulaVersion, requiresSignature, status
- `Analysis` — lab, method, status, result?
- `Approval` — role slot, status, linked document ids
- `Blocker` — derived
- `Task` — system|manual|external
- `ReleaseGate` — derived summary
- `AuditEvent` — optional local log of mutations (prep for Ops)

**Defer / do not invent yet**

- Full User/Role auth system (no auth in repo)
- Live Paperless objects
- Multi-batch history DB (currently single implicit campaign)

## Relationships

```
Product 1—1 FormulaDecision
Product 1—n FormulaConfig (catalog)
Product 1—1 FormulaBase
IngredientLot (Destillat) 1—1 CoA
FormulaDecision + CoA + FormulaBase → RecipeSnapshot
RecipeSnapshot → Documents (basedOn)
Documents → Approvals
Analyses → ReleaseGate
Blockers derive from all of the above
Tasks derive from Blockers (+ manual)
```

## Derived state examples

- `concentrationDrift = abs(usedConc - coa.thcPercent) > eps`
- `configUndecided = decision.status === UNDECIDED`
- `document.stale = document.basedOnFormulaVersion !== decision.lockedVersion`
- `release.status = f(blockers, docs, analyses, approvals)`

---

# 8 Proposed State Machine

## FormulaDecision

`UNDECIDED` → `LOCKED` (explicit user action)  
`LOCKED` → `UNDECIDED` only with confirmation (invalidates docs) — **DOMAIN VALIDATION**

## Document

`MISSING` → `DRAFT` → `REVIEW_REQUIRED` → `APPROVED`  
Any formula lock change → affected docs → `REVIEW_REQUIRED` or `STALE`

## Analysis

`NOT_REQUESTED` → `WAITING` → `PASSED` | `FAILED` | `INCONCLUSIVE`

## Approval

`NOT_READY` → `READY` → `SIGNED` (or `REJECTED`)

## ReleaseGate (charge-level)

```
BLOCKED
  → READY_FOR_REVIEW      (no critical blockers; docs present)
  → READY_FOR_SIGNATURE   (docs approved; analytics rule TBD)
  → READY_FOR_RELEASE     (required signatures complete)
  → RELEASED
```

Names can be Germanized in UI; keep enum stable in code.

---

# 9 Blocker Engine

## Structure

```ts
Blocker {
  id: string
  type: 'DATA' | 'DECISION' | 'DOCUMENT' | 'ANALYSIS' | 'APPROVAL' | 'LABEL' | 'INVENTORY'
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  title: string
  description: string
  source: string[]          // entity refs
  affectedEntities: string[]
  blockingStage: 'FORMULA' | 'DOCS' | 'ANALYSIS' | 'SIGNATURE' | 'RELEASE'
  recommendedAction: string
  ownerHint: 'INTERNAL' | 'EXTERNAL'
  resolvableInternally: boolean
}
```

## Example rules (from existing product facts)

| Rule id | When | Severity | Action |
|---------|------|----------|--------|
| `coa-mismatch` | usedConc != CoA | CRITICAL | Set calc to CoA / lock CoA |
| `config-undecided` | decision UNDECIDED | CRITICAL | Lock binding config |
| `label-taboo` | labelCompliance != OK | CRITICAL | Remove BtMVV terms |
| `hp-stale` | HP basedOn != locked formula | HIGH | Update HP numbers |
| `supplier-coa-missing` | PP-AS/RB missing | HIGH | Wait Einkauf docs |
| `analysis-waiting` | ZL/MX WAITING | HIGH | Wait lab / chase |
| `pektin-sag-unknown` | pektin pharma undok. | MEDIUM | Chase JRS |
| `glucose-pack-size` | no ≤300kg path | MEDIUM | Structural sourcing |
| `mae-conformity` | forms doc missing | MEDIUM | Chase Maé |
| `mhd-missing` | lot.mhd empty | MEDIUM | Capture MHD |
| `sig-incomplete` | required approval open while gate expects sig | HIGH | Sign in Paperless |

Static narrative blockers become **rule outputs**, not content arrays.

---

# 10 Next-Best-Action Engine

Priority order:

1. CRITICAL blockers resolvable internally  
2. CRITICAL blockers that unlock the most dependents  
3. HIGH blockers blocking release path  
4. DECISION items  
5. EXTERNAL WAIT (show as waiting, not fake “do now”)  
6. DOCUMENTATION hygiene  
7. LOW / cosmetic  

Scoring heuristic (not fake precision):

- severity weight  
- `dependentsCount` (e.g. config lock affects many docs)  
- `resolvableInternally` boost  
- stage order (earlier stage first)

UI shape:

```
NÄCHSTE AKTION
Verbindliche Konfiguration festlegen
Warum: blockiert Dokumentennachzug (HP/PA/SB/…) und Freigabelogik
Danach: Kalkulationen auf CoA 88,72 % vereinheitlichen
```

---

# 11 Information Architecture V2

## Entry

`index.html` → **DEF-THC-10 Dashboard** (techstack linked secondary).

## Levels

**L1 Command Center (above the fold)**  
- Charge identity + ReleaseGate  
- Top 1 Next Action  
- Critical blockers (max 3)  
- External waiting strip  

**L2 Workflow rail**  
Rezeptur → Rohstoffe/Nachweise → Dokumente → Analytik → Signaturen → Freigabe  

**L3 Detail panels** (one active)  
- Rezeptur engine + provenance  
- Document list with freshness  
- Materials/lots  
- Costs (ESTIMATE)  
- Audit / technical  

**Remove as peers:** separate ampel + dossier checklist + ops docs + bottlenecks + todos all at once.

**Techstack:** keep as `/techstack.html` ops education, not primary IA.

---

# 12 Dashboard V2

Above the fold must answer:

1. **Status?** → ReleaseGate chip + workflow stage  
2. **Was blockiert?** → ≤3 critical blockers  
3. **Was jetzt tun?** → Next Best Action CTA  

Then:

- Secondary: external waits  
- Workflow navigation  
- Active detail  

Einfach: L1 + action + waits  
Technisch: + provenance drawer (source, version, dependents)

Kill default DnD as primary IA; optional “arrange” mode later if still wanted.

---

# 13 UX Audit

| Area | Finding |
|------|---------|
| Navigation | Weak; techstack vs tool entry inverted |
| Hierarchy | 11 cards ≈ equal weight |
| Density | High; scroll required before action clarity |
| Interactions | Many toggles without consequences |
| Feedback | Toast only when bridge exists; signature/chapter feel “saved” locally inconsistently |
| Mobile | Stacks cards but still long; no action-first mobile IA |
| Accessibility | Clickable non-buttons; color-only ampel; DnD keyboard gap |
| Einfach/Technisch | Copy swap, not task vs provenance modes |
| Scanning | Truth bar helps; buried under lifecycle+full BN list |

---

# 14 UI Recommendations

1. Replace peer-card grid with **Command Center + Workflow + Detail**.  
2. Promote **Next Action** to primary button component.  
3. Blocker list: severity + stage + ownerHint; collapse resolved.  
4. Recipe panel: mark fields AUTHORITATIVE / DERIVED / ASSUMPTION / ESTIMATE.  
5. Rename KPIs: e.g. `Zielmasse (Stück×Masse)` vs `Summierte Einwaagen (BOM)`.  
6. Document table columns: Status | Version | Based on | Signatures | Blocks release.  
7. Signature UI: disabled until `READY_FOR_SIGNATURE` (or show why blocked).  
8. Remove duplicate todo board or demote to “Manuelle Aufgaben”.  
9. Ampel dots → status text badges (not color-only).  
10. Keep visual language (amber/dark) — change structure, not brand cosmetics.

---

# 15 Technical Architecture Recommendation

| Option | Complexity | Maintain | Test | Ops integrate | Fit now |
|--------|------------|----------|------|---------------|---------|
| A Single-file continue | Low short-term | Poor >1k LOC | Hard | Poor | Temporary only |
| **B Modular Vanilla** | Medium | Good | Good | Medium | **YES** |
| C TS/Vite | Higher | Good | Good | Medium | Later if module count grows |
| D React Ops feature | Highest | Best long-term | Best | Best | After domain stabilizes |

## Recommendation: **B — Modular Vanilla**

Reasons:

- Repo is static HTML hosting; no existing React toolchain here.
- Domain logic (`batchRecipe`, selectors) must be extracted for tests first.
- Ops integration is not live; rewriting into React now optimizes the wrong constraint.
- Modular Vanilla can later be imported into Ops or replaced by an Ops route without losing domain tests.

Suggested files:

```
/js
  domain/recipe.js
  domain/blockers.js
  domain/releaseGate.js
  domain/nextAction.js
  state/store.js
  state/selectors.js
  storage/adapter.js
  ui/commandCenter.js
  ui/recipePanel.js
  ...
def-thc-10-dashboard.html  (shell)
css/dashboard.css
```

---

# 16 Data/Persistence Recommendation

Single adapter:

```
storage.get(key)
storage.set(key, value)
storage.remove(key)
storage.migrate(fromVersion, toVersion)
```

Resolution order:

1. Future Ops API (when auth exists)  
2. `window.storage` host bridge  
3. `localStorage`  
4. memory (explicit banner: “nicht persistent”)

Store one versioned document:

```json
{
  "schemaVersion": 1,
  "decision": {...},
  "ui": {"view":"simple"},
  "documents": [...],
  "approvals": [...],
  "analyses": [...],
  "tasksManual": [...],
  "lots": {...}
}
```

Derived blockers/release **not** persisted (recomputed).

---

# 17 Testing Plan

Minimal, high value (Node, no browser required first):

1. `batchRecipe` CoA 88.72 vs 85 masses for each config  
2. Scaling factor 3.0/440 vs 3.3/440  
3. Fixed TNC/Säure invariant across configs  
4. Blocker derivation: mismatch/undecided/label  
5. Release gate: blocked when critical blockers exist  
6. Next action prefers internal critical over external wait  
7. Storage migrate v0→v1 roundtrip  
8. Document stale when formula version changes  

Defer Playwright until IA stabilizes; one smoke later for Command Center render.

---

# 18 Migration Plan

## Phase 0 — Stabilize truth (no UX redesign)
- **Goal:** Single storage adapter; persist prefs/todos/chapters via localStorage fallback; mark costs ESTIMATE; fix index entry; split label policy vs compliance chip.
- **Files:** `def-thc-10-dashboard.html`, `index.html`, `AGENTS.md`
- **Risk:** Low  
- **Benefit:** Stop silent data loss; reduce false OK signals

## Phase 1 — Extract domain core
- **Goal:** Move `batchRecipe`, configs, blocker/release/nextAction pure functions to `/js`; add node tests.
- **Files:** new `/js/**`, thin HTML shell
- **Risk:** Medium (wiring)  
- **Benefit:** Testable SoT

## Phase 2 — Derived UI
- **Goal:** Replace static BN/ampel/ops/todos duplication with selectors; Command Center IA; disable cosmetic release.
- **Files:** UI modules, CSS
- **Risk:** Medium-High (user habit)  
- **Benefit:** Actionable tool

## Phase 3 — Ops readiness
- **Goal:** Document API mapping `abc-defektur` / Paperless; optional sync adapters; no fake compliance.
- **Files:** integration layer  
- **Risk:** Depends on Ops team  
- **Benefit:** Path into platform

---

# 19 Quick Wins

### <30 minutes
- `index.html` → dashboard  
- Label truth-chip: “Policy MedCanG” vs compliance unknown/open  
- Cost labels: “Annahme €/g”  
- Persist `prefs`/`todos`/`chapters` to localStorage fallback  

### <2 hours
- Storage adapter unification + schemaVersion  
- Derive BN#1 live from `concPct !== COA`  
- Hide/disable signature “done” meaning release  
- KPI rename for mass sum vs target  

### <1 day
- Extract `batchRecipe` + first tests  
- Collapse todos that duplicate blockers  
- Command Center prototype above existing cards (non-breaking)

---

# 20 Do Not Change

- CoA authoritative default **88.72%** (until new CoA)  
- MedCanG / no BtMVV policy stance  
- 10 mg THC per piece target constant (unless domain says otherwise)  
- Intent of config comparison toggles while decision open  
- Visual brand direction (dark/amber) — structure first  
- TNC/Säure as fixed absolutes **until domain confirms/replaces** with HP-DEF numbers  
- Absence of invented legal/release rules  
- techstack.html as Ops education companion  

---

# 21 Domain Questions

1. Which configuration is **binding** for lawyer package / HP: 3.0g/400+440 or 3.3g/440?  
2. May 3.0g BOM remain scaled from 3.3g, or must HP-DEF-THC-10-01 replace BASE entirely?  
3. Should TNC/Säure stay **absolute fixed** when switching configs, or scale?  
4. Is `pieces` (440/880) the manufacturing batch size for Destillat calc, always (including buffer)?  
5. What documents are **mandatory** before Apotheker signature? before release?  
6. Must ZL/Miraculix PASS before signatures, or before release only?  
7. Is label taboo already fixed in real files, or still open (BN#3 vs green chip)?  
8. Are cost figures needed for release, or only internal planning?  
9. Who owns locking a FormulaDecision — Apotheker only?  
10. MHD/Bestand: required for release gate or inventory hygiene only?  

All marked where needed as **DOMAIN VALIDATION REQUIRED** before encoding as hard gates.

---

# 22 Final Recommendation

If I owned this product, first five changes:

1. **Unify persistence** (localStorage fallback + versioned state) — stop losing the work.  
2. **Introduce ProductState + derived blockers** — kill duplicate BN/todo/ampel facts.  
3. **Command Center + Next Best Action** — make the tool answer “what now?”.  
4. **Extract & test `batchRecipe`** — protect the only real engine.  
5. **Release gate (conservative)** — no cosmetic “signiert/done” without declared conditions; unresolved rules stay BLOCKED with explicit “domain validation needed”, never auto-green.

---

## Prioritization scores (major items)

| Item | Impact | Effort | Risk | Confidence |
|------|--------|--------|------|------------|
| Derived blocker engine | 5 | 3 | 2 | 5 |
| Storage adapter | 4 | 2 | 1 | 5 |
| Command Center IA | 5 | 3 | 2 | 4 |
| Recipe extract + tests | 4 | 2 | 1 | 5 |
| Document unification | 5 | 4 | 3 | 4 |
| Release gate | 5 | 3 | 4* | 3 |
| Modular Vanilla split | 4 | 3 | 2 | 4 |
| Ops live integration | 3 | 5 | 4 | 2 |
| React rewrite now | 2 | 5 | 4 | 2 |

\*Risk high if rules invented — mitigate by gating only on known product facts + explicit undecided domain flags.
