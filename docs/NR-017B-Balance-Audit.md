# NR-017B — matched seed balance audit
Engine 0.3.38 unchanged. No animation, asset or economic parameter edits.
Run: npm run audit:balance -- 2026 (or another unsigned 32-bit seed).
BASE: first enabled event option; high margins; three base demand days of stock; 300000 gr reserve plus current obligations. LEAN: two base days, 500000 gr reserve; no purchases with arrears or on final day. SELECTIVE: same inventory as BASE, prefers B for EVT_024/042/051/067/068/071 (hiring, credit, coffee, contest, press and price promotion). RESCUE: SELECTIVE plus existing CAR/BANK recovery when available. Policies are heuristic, not optimal.
| Seed | Mode | Days | Outcome | Cash gr | Profit gr | Arrears gr |
|---:|---|---:|---|---:|---:|---:|
| 2026 | BASE | 185 | INSOLVENT | 0 | -78302 | 271838 |
| 2026 | LEAN | 161 | INSOLVENT | 0 | -675309 | 146101 |
| 2026 | SELECTIVE | 365 | FINISHED | 2908319 | 5179726 | 0 |
| 4294967295 | BASE | 354 | INSOLVENT | 0 | 1126943 | 169404 |
| 4294967295 | LEAN | 125 | INSOLVENT | 0 | -1569462 | 375581 |
| 4294967295 | SELECTIVE | 261 | INSOLVENT | 0 | 1243504 | 115817 |
| 4294967295 | RESCUE | 297 | INSOLVENT | 0 | 548432 | 133177 |
All seven runs reconciled initial cash plus ledger cash deltas to closing cash. BASE seed 4294967295 paid 4600000 gr principal (including renewed borrowing), despite positive accrual profit. All failed runs had zero terminal stock value and pending inventory. SELECTIVE seed 2026 reduced payroll and avoided further borrowing; no causal isolation of single events. LEAN is a joint intervention, not an isolated reserve sensitivity. RESCUE added 780000 gr owner capital, recovered twice, ultimately failed. No claim that every seed is winnable or balanced. First attempted twelve-run batch timed out; completed smaller batches. No blanket cost reduction or free credit justified by these data.
Next: evaluate the arrears/working capital feedback loop, practical preventive liquidity warnings, and actual pending-order/ledger conservation. Inspect CI failures independently. Full npm test run 49233540893 remained in progress at last inspection.
