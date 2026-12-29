# Outfit Lab 3D · partial recovery

This directory holds **13 reference JPEGs**, a transcription of the visible start of the original JavaScript and an inventory of the files required to restore the experiment. The runnable site has not yet been recovered. The existing storefront lives in the repository's top-level `site/` directory. Keep these separate.

## Reference art

| Source | Front and back guides | Painted garment sheets |
| --- | --- | --- |
| [Parka](references/model-inputs/parka.jpg) | [Guide](references/guides/parka.jpg) | [Olive shell and lining](references/paint/parka.jpg) |
| [Coach coat](references/model-inputs/coat.jpg) | [Guide](references/guides/coat.jpg) | [Burgundy coat](references/paint/coat.jpg) |
| [Cargo](references/model-inputs/cargo.jpg) and [denim](references/model-inputs/denim.jpg) | [Guide](references/guides/trousers.jpg) | [Both trousers](references/paint/trousers.jpg) |

![Combined garment model input](references/model-inputs/garment-sheet.jpg)

The other inputs are the [mannequin](references/model-inputs/body.jpg) and [boots](references/model-inputs/boots.jpg). The reference copies come from Magnific and have a maximum long side of 1024 px. Use the originals for texture work. [Inventory](inventory.json) records both sets of dimensions.

## Source and runtime

The three original meshes are a body, a parka and a combined garment sheet. The runtime instead loads six optimized meshes, including separate coat, trousers and boot files. The roll-neck is painted. Renaming the raw models would lose the fitting, material and mesh processing.

[Source fragment](app-header.js.txt) preserves the observed imports and garment settings up to the boot description. It ends mid-object. It cannot run on its own. The original uses Three.js WebGPU, a WebGL 2 fallback, TSL and GLTFLoader.

1. Restore the original `3d-lab/site/` folder with `index.html`, `style.css`, `app.js` and the entire `a/` directory. Preserve filenames. Check the matching `fit.mjs`, `tools/`, `art/` and `shots/` separately.
2. Run `node 3d-lab/recovery/check.mjs` from the repository root, or add the path to a candidate site directory. The check fails while any required file is missing. It only checks file structure and basic source markers.
3. Serve the restored folder locally and compare Idir and Nour, the shared wardrobe, inspection camera, both rotation modes and the dusk-to-burgundy transition. Measure phone performance before considering integration.

Keep temporary archive links, credentials and unrelated project files out of Git. No build or publishing configuration is required for recovery.
