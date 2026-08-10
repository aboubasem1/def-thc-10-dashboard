# DEF-THC-10 · Architecture V2

Companion to `AUDIT.md`. Implementation **not** started — this is the target blueprint.

---

## 1 Purpose

Turn the static status collage into an operational Defektur cockpit:

- one authoritative product state
- derived blockers / next action / release gate
- progressive disclosure (Einfach = act; Technisch = provenance)
- modular Vanilla so logic is testable before any Ops React integration

---

## 2 Domain Model

### 2.1 Core entities

```text
Product
  id: def-thc-10
  strengthMgPerPiece: 10          # AUTHORITATIVE product target
  legalFrame: [ApBetrO_§8, MedCanG]
  labelPolicy: NO_BTMVV           # policy intent, not document status

FormulaBase                         # from confirmed 3.3 g batch
  source: "3.3g-confirmed"
  fixed: { tnc_g, saeure_g }
  scalable: { pektin_g, glukose_g, zucker_g, wasser_g, aroma_g }
  costAssumptionsEurPerG: { ... }   # ESTIMATE / ASSUMPTION

FormulaConfig                       # catalog of known variants
  id, pieceG, pieces, netPieces
  flags: { dossierLead, derived, driftCompareOnly }

FormulaDecision
  status: UNDECIDED | LOCKED
  lockedConfigId?: string
  lockedAt?: iso
  notes?: string

CoA / IngredientLot (Destillat)
  lotId: CKSI26E8503GE
  thcPercent: 88.72                 # AUTHORITATIVE
  supplier: Cannamedical
  mhd?: date                        # MISSING today
  qtyOnHand?: number                # MISSING today

Ingredient + SupplierDocument
  status, missingFields[], externalRefs (PP-AS, RB, VEV, Maé…)

RecipeSnapshot                        # DERIVED via batchRecipe()
  configId, concUsed
  rows[], targetMass, bomMass, deltaMass
  thcMgTotal, destillatG
  costEstimate                      # ESTIMATE

Document
  id, type (HP|PA|SB|RB|VEV|LABEL|OTHER)
  chapter?: 1..14
  version?: string
  basedOnFormulaDecision?: ref
  requiresSignature: boolean
  status: MISSING|DRAFT|REVIEW_REQUIRED|STALE|APPROVED
  staleReason?: string

Analysis
  id, lab (ZL|MX|OTHER), status: WAITING|PASSED|FAILED|NOT_REQUESTED

Approval
  id, role (APOTHEKER|QA), status: NOT_READY|READY|SIGNED
  documentIds[]

Task
  kind: SYSTEM|MANUAL|EXTERNAL_WAIT|DECISION|REVIEW|SIGNATURE
  linkedBlockerId?: string
  done: boolean

Blocker                               # DERIVED, not stored
ReleaseGate                           # DERIVED summary
AuditEvent                            # optional local mutation log
```

### 2.2 Value classes (must appear in UI provenance)

| Class | Meaning | Examples |
|-------|---------|----------|
| AUTHORITATIVE | Verified source of truth | CoA 88.72%, product 10 mg target |
| DERIVED | Computed | destillat g, BOM rows, blockers |
| ASSUMPTION | Explicit unverified input | BASE scalable placeholders pending HP |
| ESTIMATE | Planning only | €/g costs |
| DRIFT | Known inconsistent alternate | 85% calc view, 3.5g compare |
| HISTORICAL | Past batch fact | last run 3.3g/440 |
| USER_INPUT | Explicit operator decision | FormulaDecision lock, manual tasks |

---

## 3 Dependency Graph

```mermaid
flowchart LR
  subgraph inputs [Inputs]
    CoA
    Dec[FormulaDecision]
    Base[FormulaBase]
    Lots[Other Lots/Docs]
  end

  subgraph core [Core]
    Snap[RecipeSnapshot]
    Docs[Documents]
    Anal[Analyses]
    Apr[Approvals]
  end

  subgraph derived [Derived]
    Blk[Blockers]
    NBA[NextBestAction]
    Gate[ReleaseGate]
  end

  CoA --> Snap
  Dec --> Snap
  Base --> Snap
  Snap --> Docs
  Lots --> Docs
  Docs --> Apr
  Anal --> Gate
  Apr --> Gate
  Snap --> Blk
  Dec --> Blk
  Docs --> Blk
  Anal --> Blk
  Apr --> Blk
  Blk --> NBA
  Blk --> Gate
```

Stage order used by blockers / NBA:

1. FORMULA (decision + CoA + recipe integrity)  
2. DOCS (including label)  
3. ANALYSIS  
4. SIGNATURE  
5. RELEASE  

---

## 4 State Model

### 4.1 Persisted document (`schemaVersion: 1`)

```json
{
  "schemaVersion": 1,
  "productId": "def-thc-10",
  "decision": { "status": "UNDECIDED", "lockedConfigId": null },
  "calcConcPercent": 88.72,
  "documents": [],
  "analyses": [
    { "id": "zl", "status": "WAITING" },
    { "id": "mx", "status": "WAITING" }
  ],
  "approvals": [
    { "id": "apotheker", "status": "NOT_READY" },
    { "id": "qa", "status": "NOT_READY" }
  ],
  "lots": {
    "destillat": { "lotId": "CKSI26E8503GE", "thcPercent": 88.72, "mhd": null, "qtyOnHand": null }
  },
  "supplierDocs": [],
  "labelCompliance": { "status": "OPEN_TABOO_RISK" },
  "tasksManual": [],
  "ui": { "view": "simple", "activeWorkflow": "formula" }
}
```

### 4.2 Not persisted

- `RecipeSnapshot`
- `Blocker[]`
- `NextBestAction`
- `ReleaseGate`

Recompute on every state change.

### 4.3 Status taxonomies

**Process:** `NOT_STARTED | IN_PROGRESS | WAITING | DONE`  
**Severity:** `INFO | WARNING | CRITICAL`  
**Approval:** `NOT_READY | READY | SIGNED | REJECTED`  
**Data quality:** `VERIFIED | ASSUMED | STALE | MISSING`  
**ReleaseGate:** `BLOCKED | READY_FOR_REVIEW | READY_FOR_SIGNATURE | READY_FOR_RELEASE | RELEASED`

Do not overload one enum for all four axes.

---

## 5 Blocker Engine

Pure function:

```js
deriveBlockers(state, catalog) -> Blocker[]
```

Initial rule set (only from known product evidence):

| id | predicate | severity | stage |
|----|-----------|----------|-------|
| coa-mismatch | calcConc ≠ lot.thcPercent | CRITICAL | FORMULA |
| config-undecided | decision UNDECIDED | CRITICAL | FORMULA |
| label-taboo | labelCompliance not OK | CRITICAL | DOCS |
| analysis-waiting | required analysis WAITING | HIGH | ANALYSIS |
| supplier-destillat-docs | PP-AS/RB missing | HIGH | DOCS |
| hp-needs-update | HP missing/stale vs decision | HIGH | DOCS |
| mhd-missing | destillat.mhd == null | MEDIUM | FORMULA/INVENTORY |
| sig-incomplete | gate expects sig && approval not SIGNED | HIGH | SIGNATURE |

External structural items (glucose pack size, pektin SAG, Maé) remain blockers with `ownerHint=EXTERNAL`.

---

## 6 Release Gate

```js
deriveReleaseGate(state, blockers) -> {
  status,
  reasons[],
  missing[]
}
```

Conservative defaults (safe without inventing law):

- Any CRITICAL blocker → `BLOCKED`
- If domain-required doc list not yet validated → keep `BLOCKED` with reason `DOMAIN_VALIDATION_REQUIRED`
- Never auto-`RELEASED`
- Signature UI cannot force gate to READY_FOR_RELEASE alone

Exact promotion into READY_FOR_SIGNATURE / READY_FOR_RELEASE awaits domain answers (AUDIT §21).

---

## 7 Next-Best-Action Engine

```js
deriveNextActions(blockers, state) -> Action[] // sorted
```

Sort key:

1. CRITICAL + resolvableInternally  
2. Higher dependentsCount (config lock before single-doc edit)  
3. Earlier workflow stage  
4. EXTERNAL waits surfaced as “warten / nachfassen”, not fake complete  

Primary UI shows only action[0] + optional action[1].

---

## 8 Information Architecture

### Shell

```
┌─────────────────────────────────────────────┐
│ Header: Product · Gate chip · View switch   │
├─────────────────────────────────────────────┤
│ COMMAND CENTER                              │
│  Gate | Next Action | Critical blockers     │
│  External waits                             │
├──────────────┬──────────────────────────────┤
│ WORKFLOW     │ DETAIL                       │
│ Rezeptur     │ (panel for active step)      │
│ Nachweise    │                              │
│ Dokumente    │                              │
│ Analytik     │                              │
│ Signaturen   │                              │
│ Freigabe     │                              │
└──────────────┴──────────────────────────────┘
```

### Einfach vs Technisch

| | Einfach | Technisch |
|--|---------|-----------|
| Goal | What is wrong / what to do | Why / source / deps |
| Shows | Gate, NBA, blockers, waits | + entity ids, versions, recipe provenance, assumption tags |
| Hides | cost estimates by default | shows estimates labeled ESTIMATE |

---

## 9 Recommended File Structure

```text
/
  index.html                 # → def-thc-10-dashboard.html
  def-thc-10-dashboard.html  # shell only
  techstack.html             # Ops education (keep)
  AGENTS.md
  AUDIT.md
  ARCHITECTURE-V2.md
  css/
    dashboard.css
  js/
    storage/
      adapter.js             # bridge → localStorage → memory
      migrate.js
    domain/
      catalog.js             # CONFIGS, FormulaBase, product constants
      recipe.js              # batchRecipe pure
      blockers.js
      releaseGate.js
      nextAction.js
      documents.js           # freshness helpers
    state/
      store.js               # get/set/subscribe
      selectors.js
    ui/
      commandCenter.js
      workflowNav.js
      recipePanel.js
      documentsPanel.js
      materialsPanel.js
      approvalsPanel.js
      analysesPanel.js
      viewMode.js
    main.js
  tests/
    recipe.test.js
    blockers.test.js
    releaseGate.test.js
```

No bundler required initially: ES modules via static server, or IIFE build later if `file://` constraint returns.

---

## 10 Storage Adapter

```js
export const storage = {
  async get(key) { /* API? → window.storage → localStorage → mem */ },
  async set(key, value) { /* write-through */ },
  async remove(key) {},
  migrate(state) { /* schemaVersion bumps */ }
};
```

Banner when running memory-only: “Änderungen gehen beim Reload verloren”.

---

## 11 Integration Path to Ops (later)

- Map Document/Approval to Ops `abc-defektur` + Paperless slots  
- Map Analyses to lab webhook/results when available  
- Auth via Keycloak only when embedded in Ops  
- Until then: local authoritative state with export JSON for lawyers/QA  

Do **not** block V2 cockpit on live Ops APIs.

---

## 12 Implementation Sequence (after approval)

1. Phase 0 quick wins (storage + entry + labeling honesty)  
2. Extract `recipe.js` + tests  
3. Introduce versioned `store` + selectors  
4. Derive blockers/NBA/gate; remove duplicate static boards  
5. Command Center IA  
6. Document model unification  
7. Optional Ops sync  

Stop after docs in this PR/branch until product owner approves Phase 0/1.
