# Edibles management workspace

This is an isolated planning prototype in the existing static repository. No production data was copied. The current repository is public; do not commit real batch data, patient data, commercial information or credentials.

## Reuse inventory
- Existing DEF-THC-10 tracker: dossier and tasks, documented configuration uncertainty, raw-material gaps. Keep the existing page intact.
- Draft PR #6: task/document workflow, local text checks and optional server-side JEV endpoint. Review independently before adopting. No calculation or compliance approval is inferred.
- DailyDash: authenticated /edible/overview and /edible/todos endpoints, existing widget and Hublify mock provider. Reuse these contracts if approved for integration; no live inventory is inferred.
- Tech-stack page: documentary mapping only, not a live service.

## New workspace
Open management.html using a static server. Both areas share a versioned record schema, but records are scoped and category validation prevents mixing. Local non-sensitive planning entries can be edited, filtered, exported and merged without overwriting conflicting IDs. No automatic release, dispensing, production action, commercial publication, or external call.
   
For operational use, establish an authenticated private service, scoped roles, immutable audit history, controlled document revisions and authorized traceability/quality integrations. Validate data and software with qualified responsible personnel before live use. Recreational records remain planning-only until the applicable legal and commercial scope is independently confirmed.

Test: node --test management.test.mjs
