# NR-011B — Stage 1 integration / 2026-12-10
Base ae41ec4ed6d86260d4ee8a5e32aa77dd26d8446b, engine 0.3.9. Development branch only.
## Done
Canonical NPC catalog: 001–003 unchanged; 004–021 named according to author-approved roster; legacy named Wróbel and Kurek retained at 022/023. Original catalog archived. Runtime already used canonical technical provider IDs 004–007, fleet 017, police 015; do NOT globally remap old runtime facts to new IDs. Narrative memory and relationships still limited to original three; extending them requires a separate save migration. 300 days exact-state comparison, old saves load unchanged. No engine version bump for this data-only edit.
## Night / morning execution queue
1. Verify branch head and build before edits; use existing modules, never edit generated HTML by hand. Preserve main.
2. Asset manifest: import available approved WebP from stage1 ZIP, deduplicate hashes, keep original portraits. Five pending corrections AST_026 neutral forecourt, AST_033 neutral basic shop, AST_085 recovery scene, NPC_021 differentiated face, AST_084 correct night scene. Do not silently substitute wrong character art. Check actual file bytes and paths; defer missing files. Keep fallback assets. Canon rival NAFTOMAX (Waldemar Fortuna), no separate FORTUNA brand.
3. UI: clickable locations from AST_079, normalized coordinates, keyboard/touch fallback, actions routed through existing engine. Office/phone/shop/forecourt, state-aware art, dynamic pylon prices, no fixed Mercedes after sale. Avoid new modal chains.
4. Station Life: distinct drink/snack/coffee/hotdog stock, purchase and sale ledger, equipment gating, expiry and waste, supplier offers, margins, simple presets/delegation. No duplicate revenue with generic shop product. Start with one tested vertical slice. ARC_004,007,006 link to real results. 
5. NTV: public facts only, contextual headlines, deduplication, optional recap; no disclosure of private risk choice before public consequence.
6. Regression: bundle equality, old save loading, 30/60-day simulation, balance invariants, keyboard/mobile layout if browser available. No production merge until actual playtest. Record commit hashes and blockers.
## Pending
Asset import and five corrections; interactive world; extended NPC relationships/memory; Station Life; NTV. Never claim these completed merely because documented.

## NR-011B world slice
Implemented 8 town destinations routed to existing panels; NTV page uses a strict allowlist of public technical and branch-opening facts plus terminal closure. Stable derived news IDs, deduplicated; no forced cutscene. Navigation is read-only. Schematic fallback until AST_079 is registered; no unverified image paths. NAFTOMAX canonical name and owner, lease independent from rival. Sold W124 uses car-free imported forecourt or existing office fallback (not a fake forecourt). Prepared manifest/hash-checked local asset importer; 3 pending corrected files excluded and two absent files deferred. Binary assets not yet uploaded; no claim of actual scene integration. Engine version and state unchanged. 402 comparison days; world tests {"routes":9,"privateFactsExcluded":true,"dedup":true,"assetFallback":true,"terminalNews":true}; briefing {"campaigns":40,"days":1200,"medianTransitions":{"minimal":67.5,"managed":66}}. No real browser test. Next: Station Life vertical slice; actual import, then scene/state overlays.

## Station Life slice
See docs/NR-011B-Station-Life.md. Optional separate coffee/hotdog sales, equipment and stock, expiry and shared throughput. Supplier negotiation, distinct drinks/snacks, ARC_004/007/006 story integration pending. Binary asset upload still pending.

## ARC_006
Implemented branching cash discrepancy and optional training using existing ledger and story director. See docs/NR-011B-Cash-Case.md. Next: ARC_007 linked to actual gastro demand and weekend outcomes, supplier negotiations, ARC_014 follow-up. Assets remain local.

## ARC_007
Calendar festival with genuine demand and throughput changes, cost and results tied to existing shop/fuel/gastro systems. See docs/NR-011B-Weekend.md. Next ARC_004 supplier/gastro story, subsequent staff development; assets pending.

## ARC_004
Implemented investment/rental offer, optional competing wholesale terms, variable FIFO cost and review before festyn. See docs/NR-011B-Coffee.md. Next ARC_014 staff development linked to cash-case history. Assets pending.

## ARC_014
Employee training linked to prior cash-case decisions, actual shop trial, promotion and bounded optional shop order delegation. See docs/NR-011B-Staff.md. Next autonomous NAFTOMAX and ARC_013; assets pending.

## NAFTOMAX economy
Autonomous price policy and independent daily cash simulation; public NTV facts. See docs/NR-011B-Rival.md. ARC_013 response scenario and balance tuning pending.

## ARC_013
Independent rival profiles and interactive price-war response with actual three-day retail review. Next ARC_008 damage/insurance, followed by logistics. Assets and browser QA pending.

## ARC_008
Real equipment fault, existing repair contractor system and separate multi-day insurance claim. See docs/NR-011B-Damage.md. Next ARC_010 / ARC_016 logistics. Assets and browser QA pending.
