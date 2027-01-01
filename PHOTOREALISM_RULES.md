# Yasar Villa — Photorealism & Engineering Rules

Canonical reusable style, texture, GLB, randomization, lighting, and optimization standard extracted from the **Master Bedroom** photoreal pass and the *Photoreal 3D House Setup Guide* (§7 Randomness, §8 Light). Apply these rules to **every room and exterior zone** in this repository.

---

## 0. Strict Entity-by-Entity Rule (Mandatory — Zero Skipping)

> **Every single surface, architectural element, fixture, trim, piece of hardware, and micro-prop in a room MUST be counted and tracked as its own separate numbered entity.**

Before writing or editing a single line of room code:
1. **Enumerate EVERY entity separately** — do **not** group "vanity props" or "shower stuff" or "walls & ceiling" into one vague line. List Floor, North Wall, South Wall, East Wall, West Wall, Ceiling, Baseboards, Doorway Frame, Door Leaf, Hinges, Inner/Outer Handles, Lock, Threshold, Switches, Outlets, Window Sill, Curtains, Primary Fixtures, Valves, Hoses, Drains, Brackets, Bottles, Towels, Plants, Bins, Lights, Sconces, Stools, etc. individually.
2. **Audit each entity on 8 criteria**:
   - **Source**: Real optimized Sketchfab GLB (preferred for organic/complex shapes) OR bespoke flush geometry with scanned CC0 PBR (preferred for built-in architectural joinery)?
   - **Material / Texture**: Scanned PBR (`color` + `normal` + `roughness`) or anisotropic brushed metal? Zero flat solid colors or stretched procedural plastic.
   - **Scale & Orientation**: Real-world metric scale, correct facing direction, `fitAxis` verified.
   - **Grounding & Flush Fit**: `< 1.5 mm` gap to floor/wall/counter; zero floating baseboards, switches, props, or trim; zero interpenetration or sinking.
   - **Randomness & Imperfection (§7)**: Subtle human imperfection where appropriate (organic tilt/shift, tone variation, `1–3 mm` plaster wave, `1–2 mm` door/drawer offset, shifted/mirrored UVs).
   - **Contact AO & Seam Handling**: Soft AO/crevice shadow where object meets floor/wall/ceiling; `>= 1.5 cm` offset or `polygonOffset` to prevent Z-fighting; continuous world-space UVs across split walls.
   - **Lighting & Roughness Calibration (§8)**: Zero fake emissive self-glow on walls/ceilings; realistic roughness bands (fabrics `>= 0.88`, plaster `0.90–0.98`, woods `0.42–0.68`, honed stone `0.24–0.72`, porcelain `0.10–0.18`).
   - **Collision & Performance**: `collide: true` on walk-blocking furniture; `castShadow: false` on micro-props; interior GLBs in `LAZY_KEYS`.
3. **Rework EVERY failing entity individually** until it passes as genuinely real — **never** skip a minor prop ("nobody will notice the toothbrush cup / geyser pipes / baseboard / doorstop"). Every minute detail sells realism.
4. **Report an explicit numbered Entity Scorecard** at the end of every room pass showing before → after and marking clearly what was visually verified vs syntax-checked only.

---

## 1. Asset Selection Strategy — Real GLB First, Everywhere Possible

> **Always try to fit a real, optimized Sketchfab GLB everywhere possible instead of building custom procedural geometry.** Custom-made approximations (boxy planters, flat leaf cards, cylinder bottles, stick lanterns, procedural sofas/chairs/tables) almost always look fake compared to real modeled or 3D-scanned assets.

### Use Real Optimized GLBs (`public/models/*.glb`) For:
- **Everything standalone, organic, or manufactured**: plants & **real potted planters/trough boxes**, beds, sofas, armchairs, sun loungers, tables, rugs, curtains/throws, rolled/draped towels, garments, handbags, ceramic vases, storage baskets/crates, split ACs, vanities, bathtubs, toilets, rain showerheads, hand showers, faucets/dispensers, lamps, clocks, books, candles, trash bins, toilet brushes, TP rolls, shampoo/skincare bottles, soap dishes, toothbrush holders, stools, lanterns, grills, fire pits, umbrellas.
- **Only use custom geometry** when **no clean real GLB fits flush** — strictly limited to architectural shells (walls, floors, ceilings, slabs, railings), continuous plumbing hoses (`CatmullRomCurve3`), or bespoke floor-to-ceiling built-in joinery (e.g. custom wall-to-wall wardrobes, recessed tiled niches, backlit slat walls) — and even those MUST use scanned CC0 PBR maps and hold real GLBs inside them.

## 1B. Logical Real-World Placement Rule (Mandatory)

Every single object and GLB MUST be placed **logically** the way a real architect, interior designer, or homeowner would place it:
- **Plants & greenery**: Every plant MUST sit inside a **real pot, urn, or planter box** resting solidly on the floor/deck/counter — never floating, never sprouting out of bare planks/pavers, never flat paper `leafCard` cutouts sticking out of fake boxes.
- **Seating & sightlines**: Sofas face TVs or fire pits with realistic legroom (`>= 0.55 m`); loungers face the view/sun with clear side-table margins (`>= 0.10 m`); bar stools sit tucked facing the counter overhang; dining/lounge chairs never block doorways, stairs, or walkways (`>= 0.90–1.0 m` clear).
- **Fixtures & ergonomics**: Switches sit on the door latch side; TP holders & hand sprays sit beside the toilet within arm's reach; soap/toothbrush holders sit on dry counter space beside basins; faucets align over sink/tub bowls; ACs mount high on solid walls facing INTO the room (flat back flush on wall).
- **Zero clipping or impossible geometry**: Verify bounding boxes, facing directions (back vs front), and support surfaces before saving. Never leave a table/beam sticking through a sofa or a prop hovering above a shelf.

### Mandatory Sketchfab Sourcing Rules:
1. **License filter**: Only CC0 / Public Domain or CC Attribution (CC-BY). **Never** write the Sketchfab API key into any repository file.
2. **Visual thumbnail check**: **Always inspect thumbnails before keeping/downloading.** Reject models with baked brand logos/text (`"CHEESE"`, `"3D.TRYOP.COM"`), cartoon proportions, or flat vertex colors.
3. **Optimize every GLB** before saving to `public/models/`:
   ```bash
   npx -y @gltf-transform/cli optimize in.glb public/models/<name>.glb \
     --compress meshopt --texture-compress webp --texture-size 1024 \
     --flatten false --join-named false --instance false
   ```
   (Use `2048` only for hero centerpieces like `master_bed.glb`. Download signed S3 URLs with `curl -L --max-time 90`.)
4. **Register in `src/config/modelManifest.js`** using existing `assetLoader.js` flags:
   - `enabled`, `url`, `anchor`, `instanceAll`, `targetSize`, `fitAxis`, `rotationY`, `offsetY`, `alignTop`
   - `hideMaterialNames`, `hideMeshNames`, `envIntensity`, `emissiveIntensity`
   - `mirrorGlass`, `tuneVanityMaterials`, `stripBaseColor`, `forceRoughness`
   - `collide`, `collidePadding`, `castShadow`
5. **Logo/texture cleanup**: If an otherwise great cloth/garment GLB has a tacky logo printed on its baseColor texture, set `stripBaseColor: true`, `forceRoughness: 0.94`, and supply subtle muted per-instance `userData.tint` values.

---

## 2. Scanned CC0 PBR Texture Library (`public/textures/`)

Reuse existing scanned CC0 Poly Haven 1K progressive JPEGs (q=78–82) before fetching new ones:

| Set | Files | Source / Use |
| --- | --- | --- |
| Oak Floor | `oak_floor_{color,normal,roughness}.jpg` | `laminate_floor_02` — Bedroom / Living floors |
| Balcony Deck | `balcony_deck_{color,normal,roughness}.jpg` | `plank_flooring_04` — Exterior timber decking |
| Bath / Plaster Wall | `bath_wall_{color,normal,roughness}.jpg` | `plaster_grey_04` — Raw stone-plaster bathroom walls |
| Bath / Roof Tile | `bath_floor_{color,normal,roughness}.jpg` | `concrete_tiles_02` — Bathroom floor & terrace pavers |
| Cotton / Terry Cloth | `towel_{normal,roughness}.jpg` | `cotton_jersey` — Towels, bath mat, linen boxes |
| Roof Gravel | `roof_gravel_{color,normal,roughness}.jpg` | `clean_pebbles` — Rooftop ballast gravel |
| Raw Limewash Plaster | `bedroom_plaster_{color,normal,roughness}.jpg` | `white_plaster_02` — Bedroom hand-troweled walls |
| Rolled Ceiling Plaster | `ceiling_plaster_{color,normal,roughness}.jpg` | `painted_plaster_wall` — Ceilings & smooth plaster |
| Walnut Veneer | `walnut_wood_{color,normal,roughness}.jpg` | `walnut_veneer` — Cabinets, doors, slats, stools, trims |

### Texture Rules:
- Always set `colorSpace = THREE.SRGBColorSpace` on albedo/color maps and `THREE.NoColorSpace` on normal/roughness maps.
- Set `wrapS = wrapT = THREE.RepeatWrapping` and cap `anisotropy` (`<= 8` local, `<= 4` shared loader).
- **Zero repeating marks on adjacent walls**: clone texture handles with shifted `repeat` / `offset` on orthogonal walls (e.g. `(1.55, 1.25)` offset `(0.57, 0.41)`).
- **Continuous world-space UVs** whenever a wall is split around a door or window opening so zero hairline texture seams appear above jambs or sills.
- **Keep total `public/textures/` lean** — compress new Poly Haven 1K maps to progressive JPEG q=78–82.

---

## 3. Randomness & Human Imperfection (§7)

Real rooms are never mathematically identical CAD boxes. Apply subtle, restrained variation:
- **Plaster walls**: Subdivide primary feature walls (`24 × 12`) and apply `1–3 mm` multi-frequency sine wave displacement along surface normal (`computeVertexNormals()`), catching raking sun & wall-washer light.
- **Wood slats / treads / panels**: Vary depth (`±2 mm`), width (`±1.4 mm`), tilt (`±0.15–0.2°`), and subtle wood tone (`3–5` muted walnut variants).
- **Cabinetry / drawers / doors**: Subtle `1–2.2 mm` reveal/alignment variance between adjacent fronts and recessed shadow-gap bulkheads at the ceiling.
- **Props (bottles, jars, brushes, bins, towels, books, candles)**: Non-zero organic `rotation.y` offsets (`±0.08–0.45 rad`), slight horizontal placement asymmetry (never laser-centered grids), natural cloth wave folds on draped towels.
- **Wet vs Dry contrast** (bathrooms, pools, balconies): Lower roughness slightly inside wet zones (e.g. shower floor pan `0.28–0.42` vs dry concrete tile `0.72–0.82`) and keep subtle water/sheen cues around drains & faucets.

---

## 4. Materials, Metals & Roughness Calibration

Use shared brushed metals from `src/scene/materials.js` — do **not** create flat plastic metal substitutes:
- `mats.bronzeFrame` — dark anodized brushed architectural bronze (`metalness: 0.86`, `roughness: 0.42`, anisotropic normal+roughness grain).
- `mats.brass` — brushed champagne brass (`metalness: 0.92`, `roughness: 0.34`, anisotropic micro-grain).
- `mats.chrome` — brushed stainless/chrome (`metalness: 0.96`, `roughness: 0.18`).

### Roughness Bands:
- Matte fabrics / terry towels / linen / rugs / paper: **`0.88–1.0`** (never shiny!)
- Raw plaster / limewash / ceilings: **`0.90–0.98`**
- Engineered oak / walnut / teak furniture: **`0.42–0.68`** (satin lacquer / oil)
- Honed marble / stone slabs: **`0.24–0.38`** (soft reflection); matte stone tiles: **`0.68–0.82`**
- Wet shower stone / wet porcelain rim: **`0.26–0.42`**
- Glazed porcelain / sanitaryware: **`0.10–0.18`**, `metalness: 0.04`
- Mirrors: `MeshPhysicalMaterial` (`metalness: 0.96`, `roughness: 0.03`, `clearcoat: 1.0`, `envMapIntensity: 1.85`)
- Glass (shower/partition/windows): `balustradeGlass` or tinted `MeshPhysicalMaterial`, subtle edge/clamp hardware.

`assetLoader.js` enforces automatic PBR sanity clamping on imported GLBs (matte fabrics `>= 0.88`, woods `0.42–0.68`).

---

## 5. Grounding, Seams, Z-Fighting & Contact AO

- **Flush fit (`< 1.5 mm` gap)**: Baseboards, switches, outlets, wall plates, frames, mirror halos, towel bars, hooks, pipe escutcheons, and door casings MUST sit strictly flush against their finished wall surface (account for wall lining thickness — e.g. tile or plaster offset!).
- **Zero Z-fighting**:
  - Maintain **`>= 1.5 cm`** physical clearance between coplanar layers, OR apply `polygonOffset: true` (`factor: -1/-2, units: -1/-2`).
  - Butt-joint corners (side jambs stop cleanly beneath header jambs; orthogonal wall linings never overlap at corners).
- **Soft Contact AO (zero GPU shader cost)**:
  - Floor AO canvas overlay (`transparent: true, depthWrite: false, polygonOffset: -2`) darkening wall-to-floor perimeters and footprints directly under beds, vanities, bathtubs, toilets, bins, stools, wardrobes, and doorways.
  - Ceiling-to-wall cove crevice AO strip (`0.25–0.35 m` soft vertical gradient) along wall tops.
  - Targeted micro-AO / subtle darkening around silicone caulk seams, shower curbs, behind mirror frames, and under wall-mounted fixtures.

---

## 6. Lighting Discipline (§8)

- **Window-first natural light**: Sunlight + live Preetham sky PMREM + subtle warm practical fixtures.
- **Zero fake emissive self-glow on walls or ceilings.** (`interiorWall` stays restrained at `0.16 * interiorEmissive`; room plaster/tile materials have NO emissive map/color.)
- **Budget `PointLight` count**: Never add per-sconce or per-downlight `PointLight`s. Use emissive diffuser lenses/halos/cove strips for local glow (zero per-pixel shader overhead).
- **Restrained post look**: CSS radial lens vignette (`rgba(12,10,8,0.20)`) handles edge framing at zero GPU cost; keep ACES Filmic exposure balanced so mirrors, sconces, and backlit niches do not clip to pure white.

---

## 7. Performance, Loading & Collision

- **2-Tier Lazy Loading (`src/scene/createSceneApp.js`)**:
  - `EAGER_KEYS`: Only hero exterior, balcony, terrace, and primary sightline models (`masterBed`, `livingSofa`).
  - `LAZY_KEYS`: All interior/bathroom micro-props automatically stream via `requestIdleCallback` (or immediately when entering the room).
- **Shadows**:
  - `renderer.shadowMap.autoUpdate = false` (static shadow caching; `markShadowDirty()` fires on GLB batch attach or preset change).
  - Set `castShadow: false` on ALL micro-props (bottles, cups, soap, brushes, TP, rolled towels, switches, latches, drains, lampshades).
- **Memory & Cleanup**: Track every dynamically created `Texture`, `CanvasTexture`, and `Material` in local arrays and dispose them in `dispose()`.
- **Walk & Orbit Collision**:
  - Large solid GLBs (`vanity`, `tub`, `toilet`, `plant`, `wardrobe`, `bed`, `sofa`) set `collide: true` with tight `collidePadding: 0.03–0.06`.
  - Keep doorways and walkways `>= 0.90–1.0 m` clear for Walk Mode (`radius = 0.42`).
  - Keep `ZONE_BOUNDS` and `SOLID_BOXES` synced whenever adding/moving built-in joinery or fixtures.

---

## 8. Fast Verification & Repository Safety

- **DO NOT run `npm run build` without asking the user first** (use fast `node --check <file>` on every edited JS file, or `npx tsc --noEmit` / lint if present).
- **NEVER commit, echo, or hardcode API keys** (e.g. Sketchfab key) in any tracked file.
- **NEVER push to `origin`** without explicit user confirmation.
- Be honest in final summaries about what was **visually rendered** vs **syntax-checked only** (`node --check`).

---

## 9. Mistakes Never to Repeat (Lessons from Real User Reviews)

Every item below was caught during live user inspection — **check this entire list BEFORE marking any room or zone done:**

1. **Building custom procedural props when a real GLB exists** (ACs, cupboard storage boxes, bathroom bottles/soap dish/toothbrush cup/bath mat/hand shower, rooftop gas cooktop, double-bowl sink, wine tray, potted plants). *Always search Sketchfab first.*
2. **Keeping mediocre / low-poly GLBs with bad geometry or impossible layouts** (e.g., stiff 49 KB stick-wood loungers, slatted bench with a table blocking the fire pit). *Inspect thumbnails AND actual in-scene look; swap ruthlessly.*
3. **Leaving flat paper `leafCard` cross-planes inside boxes** instead of real potted plants in real pots/planters. *Every plant must live inside a real pot/planter GLB.*
4. **Illogical real-world human scale & ergonomics** (e.g., `0.76 m` rooftop lift overrun a human couldn't enter). *Doors `>= 2.10 m`, landings/penthouse cabs `>= 2.55 m`, walkways `>= 0.90–1.0 m`, bar stools clear of hot cooktops/doors.*
5. **Forgetting rear/hidden exterior faces & strips** (e.g., bare white balcony concrete left behind Bedroom & Bathroom, flat stucco exterior walls, uniform single-tone wood slats). *Wrap ALL 360° sides with scanned PBR, baseboards, sconces & decking.*
6. **Flat glowing translucent sheet curtains** instead of woven linen-slub sheers + scanned outer drapes on double tracks with real glider clips connecting every pleat physically.
7. **Floating / blocky hardware & clips** — Glass balustrade clips/spigots MUST have a bolted base flange, split clamping jaws hugging **both** glass faces, black EPDM rubber gaskets, and side tension screws. Door handles MUST sit flush with beveled rosettes, collars, L-return lever tips, aligned latch bolts, and hinge leaf plates bridging jamb to door edge.
8. **Countertop / carcass clipping inside drop-in bowls** — Always cut real openings through **both** the marble slab and the wood carcass below drop-in sinks so bowls read genuinely hollow from above.
9. **Silent JS bugs `node --check` misses**:
   - Check variable declaration order (**TDZ `ReferenceError`**) when splitting slabs/carcasses.
   - Check **`buildVilla.js` anchor merges** — when two modules share an `instanceAll` key (e.g. `planterBlack`, `planterWhite`, `pottedPalm`), merge arrays (`[...balcony, ...rooftop]`) instead of letting object spread overwrite one room's anchors!
   - Always check raw GLB node matrices/translations/front-vs-back axes so ACs, sofas, loungers, sinks, and toilets face the exact right real-world direction.
