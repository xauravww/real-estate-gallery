# Repository Agent Guidelines — Yasar Villa

Before creating, editing, or reviewing any room, prop, texture, material, or GLB in this project, **read and strictly follow [`PHOTOREALISM_RULES.md`](./PHOTOREALISM_RULES.md)**.

Key non-negotiable rules:
1. **Strict Entity-by-Entity Rule**: Count EVERY surface, wall, floor, ceiling, trim, door, hinge, handle, lock, fixture, valve, hose, drain, bottle, towel, plant, light, switch, and prop as its own **separate numbered entity**. Audit and rework each one individually until genuinely real — never skip or gloss over minor details.
2. **Real GLBs + Scanned CC0 PBR**: Reuse `public/textures/*.jpg` and `src/scene/materials.js` brushed metals (`bronzeFrame`, `brass`, `chrome`). Visually inspect Sketchfab thumbnails before downloading any GLB, optimize with `meshopt` + `webp` 1K, and keep interior micro-props in `LAZY_KEYS`.
3. **Randomness, AO & Natural Light**: `1–3 mm` plaster waves, shifted/mirrored UVs + continuous world-space UVs across split walls, subtle prop tilt/offset, soft floor/ceiling-cove contact AO, `< 1.5 mm` flush fit (zero floating trims/switches), zero fake emissive self-glow on walls/ceilings.
4. **Fast Validation**: **DO NOT run `npm run build` without asking the user first.** Validate edited files with `node --check <file>`.
5. **Security & Git**: Never write API keys into any repo file. Never push to `origin` without user confirmation.
