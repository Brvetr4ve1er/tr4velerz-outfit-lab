# TR4VELERZ — Outfit Lab

Development build · Drop 01 · 3D wardrobe. The existing public 2D storefront is separate. Do not deploy this branch without an explicit release decision.

## Run locally

```sh
cd 3d-lab
npm ci
npm test
npm run build
npm start
```

Open http://localhost:8765. The build uses pinned Three.js and esbuild versions, local assets only, WebGL 2, and no backend/analytics. This is a wardrobe, not a checkout. The stash is local storage and contains no payment or customer details.

## Current vertical slice

- Idir (Field Olive) and Nour (Burgundy Night) share a static fitting mannequin and have independently selectable layers. Four other identities are concept previews.
- Seven optimized GLBs: common body, parka, coach coat, cargo, denim and left/right boots. The roll-neck is painted on the body; shoes are styling-only. Colourways are previews, not commercially confirmed.
- Smooth drag/60° stepped rotation, full turn, close inspection, remove/mix items and save/restore looks. EN/FR/AR interface; Arabic panels read RTL. Character names/world titles are brand names.
- World palette, procedural scenery and lighting update with the active identity. This is a first working stage, not the final art direction. No skeleton, face rig, fabric simulation or physics; garment fit and colour projection need artist review.
- Runtime assets are committed; raw originals are archived separately. `assets/models/manifest.json` has model bounds, triangle counts and texture references.
- Original storefront and deployment files are untouched. Preserve production until the owner approves a release. Commit prefixes [skip ci] [CF-Pages-Skip] suppress automatic build triggers in this migration branch.

## Asset pipeline

Extract the original asset archive into this directory (it contains `source/`), then install the optional preparation dependencies and run:

```sh
python3 -m pip install -r requirements-assets.txt
npm run prepare:assets
npm run build
```

The extraction script reads the original Hunyuan GLBs and front/back garment art. It transforms to Y-up, separates the shared coat/trouser/boots sheet, fits meshes to the mannequin, extracts base UV textures and prepares projected garment art. Meshoptimizer retains mesh attributes and simplifies geometry. Originals are never edited. Images in source/ have .img extensions because they were stored in their original encoding. Thumbnails are checked in separately.

## Drop 01 roadmap

13 concept pieces: parka, roll-neck, cargo, canvas crossbody, coach coat, denim, blazer, pleated trousers, puffer, scarf, quilted vest, hoodie, sweatpants. Boots are not a product. No sample, supplier, stock, size or price is verified yet. Do not show real pricing or create orders until sourcing is complete and a server-owned DZD catalogue exists.

Next: fit QA side/back and swap combinations, real distinct face/pose rigs, six coherent worlds, material and texture cleanup, real mobile profiling, then transactional DZD/COD flow and WhatsApp confirmation. Keep the existing 2D fallback. Do not ship an unaudited reservation path.

## Test

`npm test` validates catalogue and loadout rules. For browser smoke tests install Python Playwright and run `CHROMIUM=/path/to/chromium python3 tests/browser.py` with the built server listening on 8765. The tests exercise real GLB loading, mixing, rotation, stash persistence, roster, locale switching and narrow viewport overflow. Software GPU tests do not replace real-device performance or visual fit QA.

## Asset source index

See [ASSETS.md](ASSETS.md). The originals are the owner's existing generated artwork and models, not freshly generated substitutes. No generation spend was incurred during preparation. 
