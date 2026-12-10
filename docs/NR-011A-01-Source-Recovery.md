# NR-011A-01 — Source recovery
2026-12-10. Baseline 0.3.5, index.html blob 7ce8f9e0049afb82f33d7cd95f40d6d9e32d4f87.

Recovered 5 JS modules, 8 JSON config files, browser UI, asset map and HTML template without changing production HTML. These are recovered JavaScript sources, not original TypeScript files. Dependency-free CommonJS build: npm run build; npm run build:check; npm test. Node >=18. Do not edit index.html directly; regenerate and commit it together with source changes.

Verification in connected JS runtime: assembled HTML exactly identical to baseline; source modules vs original embedded runtime: 10 seeds, 300 days, identical serialized states every day, migration marker and save/load checks. Node CLI and full browser still require CI/local execution. No new gameplay in this commit. Next: central story/obligations, chapter progression and simpler daily briefing per NR-MASTER-001.
