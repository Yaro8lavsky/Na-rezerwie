# NR-017 — Engine first
Owner direction: freeze animation, new graphics and extras until engine is stable and playable. Keep existing functional UI. No main publication until release gates pass.
## Evidence — NR-017A
Engine 0.3.38. Build check passed in GitHub Actions run 49232451487. Full npm test status was still in progress at last inspection.
New independent test: npm run test:stress. Executed against bundled engine; 8 campaigns, 1836 days, 7767 successful transitions, 67 exact save/reload deterministic next-day comparisons, 248 invalid action rejections with no mutation, 1508 legacy events and 135 story choices. All invariant checks passed; terminal state rejects further actions.
| Seed | Strategy | Outcome | Days | Cash (gr) |
|---|---|---|---:|---:|
| 0 | MANAGED | FINISHED | 365 | 1718662 |
| 1 | MANAGED | FINISHED | 365 | 3264275 |
| 2 | BALANCED | INSOLVENT | 80 | 0 |
| 42 | MANAGED | FINISHED | 365 | 1897803 |
| 99 | BALANCED | INSOLVENT | 80 | 0 |
| 2026 | MANAGED | INSOLVENT | 185 | 0 |
| 4294967295 | MANAGED | INSOLVENT | 354 | 0 |
| 42 | NEGLECT | INSOLVENT | 42 | 0 |
MANAGED is a simple scripted high-margin policy with stock replenishment and automated maintenance, not optimal play. BALANCED is middle margin. Insolvency is a valid outcome, not a software exception. However, the failure rate of otherwise managed runs warrants root-cause analysis and broader matched-seed comparisons before changing economic parameters. Keep stress separate from the normal CI suite for now to avoid adding runtime to the existing long job.
## Next
NR-017B: matched seeds, compare margins and procurement/maintenance strategies; attribute insolvency to actual ledger/report components, not guesswork. Do not tune against individual seeds. Verify full CI result and fix any failures. No changes to engine or visual features in this step.
