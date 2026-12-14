# NR-016A — Asset inventory (0.3.38)
Baseline 1aa887726a68e02643e8727831b7176f81b97eed.

Repository tree: 24 WebP files, 4945338 bytes; registry 24, no dangling registry paths. This is a metadata audit, not a visual or binary decode audit. Local script adds RIFF container validation. It has been exercised against repository paths and a missing-file fixture, not actual bytes.

## Optional UI assets not registered / present
- assets/1998/scenes/ast_089_orbita_bankruptcy_1998.webp
- assets/1998/scenes/ast_026_orbita_forecourt_1998.webp
- assets/1998/scenes/ast_034_shop_upgraded_1998.webp
- assets/1998/scenes/ast_033_shop_basic_1998.webp
- assets/1998/scenes/ast_077_manager_office_1998.webp
- assets/1998/scenes/ast_064_naftomax_1998.webp
- assets/1998/scenes/ast_079_niedorzecze_map_1998.webp
- assets/1998/scenes/ast_083_ntv_studio_1998.webp
- assets/1998/icons/prd_01_coffee_1998.webp
- assets/1998/icons/prd_02_hotdog_1998.webp
- assets/1998/scenes/ast_051_dispenser_collision_1998.webp
- assets/1998/scenes/ast_055_cash_discrepancy_1998.webp

## Import gate
Prior stage-1 package reportedly contains 78 graphics, but actual package and manifest are not present in the branch; no import performed. Existing importer scripts/import-stage1-assets.cjs expects assets/1998/stage1-manifest.json. Preserve existing portraits; pending AST_026, AST_033, AST_084, AST_085, NPC_021. Do not invent filenames or register unavailable binary assets. Existing fallbacks remain active. Visually verify composition, continuity, mobile crop and hotspot alignment after import. 

## Next
NR-016B: improve main station screen using existing registered exterior, state-aware prices and stock, accessible navigation; no economic engine edits. Keep neutral fallback after car sale. Asset import is a separate blocking input for expanded art, not for layout work.
