# Drop-in `.glb` Models & Scanned PBR Textures

Place your downloaded CC0 `.glb` files in this folder (`public/models/`) and set `enabled: true` for the matching slot in `src/config/modelManifest.js`.

## Recommended filenames
- `public/models/suv.glb` — Modern SUV (faces `+Z`, auto-scaled to ~4.5 m length)
- `public/models/living_sofa.glb` — L-shaped living room sofa (~3.3 m wide)
- `public/models/dining_set.glb` — Dining table + chairs (~2.3 m long)
- `public/models/master_bed.glb` — Modern platform bed (~2.4 m wide)
- `public/models/tree.glb` — Architectural broadleaf/olive tree (~6.2 m tall, auto-cloned to hero tree spots)

## Optional PBR textures (`public/textures/`)
Drop `color`, `normal`, and `roughness` maps (1K–2K JPG/WebP from Poly Haven / ambientCG) and flip `enabled: true` under `PBR_TEXTURE_OVERRIDES` in `src/config/modelManifest.js`.

## Optional compression (keeps web load fast)
```bash
npx @gltf-transform/cli optimize in.glb out.glb \
  --compress meshopt --texture-compress webp --texture-size 1024 \
  --flatten false --join-named false --instance false
npx @gltf-transform/cli validate out.glb
```
Draco, KTX2/Basis, and Meshopt decoders are already wired in `src/scene/assetLoader.js` (Three.js r188).
