# Saurav Villa 3D

An interactive architectural villa showcase built with **React**, **Vite**, **raw WebGL 360° panoramas**, and **Three.js**.

Visitors land on a lightweight homepage showing real Blender Cycles renders, explore all 7 spaces in a connected 360° tour with smooth doorway transitions, or step inside the live 3D villa with full walk-through controls.

<p align="center">
  <img src="public/poster_cycles.jpg" alt="Saurav Villa exterior view with pool, deck, pergola, and landscaped courtyard" width="100%" />
</p>

## Gallery

All homepage photos and 360° panoramas are rendered directly from the same 3D villa geometry in Blender 4.2 Cycles.

| Living Room & Open Kitchen | Master Bedroom Suite |
| :---: | :---: |
| <img src="public/panos/living_hero.webp" alt="Living room and open kitchen" width="100%" /> | <img src="public/panos/master_bedroom_hero.webp" alt="Master bedroom suite with floating staircase" width="100%" /> |

| Rooftop Pergola & Fire Pit Lounge | Full 360° Connected Coverage |
| :---: | :--- |
| <img src="public/panos/rooftop_hero.webp" alt="Rooftop terrace with pergola, string lights, fire pit, and loungers" width="100%" /> | **7 linked `4096×2048` WebP panoramas**<br/>Exterior Courtyard · Living Room & Kitchen · Powder Room · Master Suite · Upper Bathroom · Balcony · Rooftop Terrace |

---

## How the Experience Works

```mermaid
flowchart LR
    Home["Homepage Hero\n(Street, Living, Suite, Top)"]
    Pano["360° Tour\n(Raw WebGL, Zero Three.js)"]
    Walk["3D Walk Mode\n(Three.js, FPS Controls)"]
    Orbit["3D Spectate Mode\n(Orbit & Presets)"]

    Home -->|"360°"| Pano
    Home -->|"Experience in 3D"| Orbit
    Pano -->|"3D Walk (same room)"| Walk
    Pano -->|"Home"| Home
    Walk -->|"360° (same room)"| Pano
    Orbit -->|"360° (same room)"| Pano
    Walk -->|"Home"| Home
    Orbit -->|"Home"| Home
```

1. **Fast Homepage Gate**: Loads only static Cycles hero images and a `1.9 KB` UI click sound. Three.js stays completely unmounted until the visitor enters 3D mode.
2. **Connected 360° Tour**: Dual-texture WebGL shader blends smoothly between rooms with a dolly-zoom push effect, wrapped-gradient mipmaps (no vertical seam), clickable doorway hotspots, and a human-paced auto-tour that zooms out wide, inspects details, and pauses/resumes where you stop.
3. **Live 3D & Walk Mode**: Real-time Three.js scene with baked UV1 AO/GI lightmaps, sliding glass doors, room-level lazy GLB loading, Day / Golden Hour / Evening lighting presets, in-hand phone navigator, and a human-paced camera tour with dwell pauses and pause/resume.

---

## Quick Start

Requirements: **Node.js 18+** and **npm**.

```bash
git clone https://github.com/xauravww/real-estate-gallery.git
cd real-estate-gallery
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite (for example `http://localhost:5173/`).

### Production Build

```bash
npm run build
npm run preview
```

---

## Environment Variables

Copy [`.env.example`](.env.example) to `.env`. Both variables are optional.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_VILLA_NAME` | `Saurav Villa` | Display name shown on the homepage, 3D header, loader, and browser tab title. |
| `SKETCHFAB_API_KEY` | empty | Local-only key for fetching or updating GLB models. Never prefix with `VITE_` and never commit `.env`. |

> Note: The visit inquiry drawer currently shows a notice that submissions are temporarily switched off and not sent.

---

## Controls

### Homepage
| Action | What it does |
| --- | --- |
| `Street` / `Living` / `Suite` / `Top` | Switches the static Cycles hero preview with a subtle click sound |
| `360°` | Opens the 360° panorama viewer at the selected room |
| `Experience in 3D` | Loads the interactive Three.js villa |
| Calendar icon (top right) | Opens the visit inquiry drawer |

### 360° Viewer
| Control | Action |
| --- | --- |
| Drag / Arrow keys | Look around the room |
| Scroll / Pinch / `+` / `-` | Zoom in and out |
| Doorway ring buttons | Move smoothly into the connected room |
| `Tour` / `Pause` / `Space` | Start, pause, or resume the guided tour from the exact spot |
| `Home` / `3D Walk` | Return home or jump into live 3D Walk mode in the current room |
| `Esc` / `Close` | Close the 360° overlay |

### Live 3D Mode
| Control | Action |
| --- | --- |
| `Home` | Return to homepage |
| `360°` | Open the matching 360° panorama for your current room |
| Phone icon / `M` | Open the in-hand phone navigator |
| Eye / Walk icon | Toggle between Walk mode and Spectate orbit |
| `WASD` / Arrows / Joystick | Move around in Walk mode (`Shift` to sprint) |
| `E` at doorways | Walk through doors and stairs |
| `Tour` (in Spectate dock) | Start, pause, or resume the human-paced 3D camera tour |
| `Day` / `Golden Hour` / `Evening` | Switch sky, lights, and baked GI preset |

---

## Project Structure

```text
.
├── index.html                  App entry HTML
├── vite.config.js              Vite configuration
├── .env.example                Optional environment variable template
├── AGENTS.md                   Repository guidelines for 3D edits
├── PHOTOREALISM_RULES.md       3D quality, placement, and GLB rules
├── public/
│   ├── poster_cycles.jpg       Exterior hero Cycles render
│   ├── panos/                  7x 4K 360° WebP panoramas + static hero renders
│   ├── models/                 Optimized meshopt + WebP GLB assets
│   ├── lightmaps/              Baked AO and HDR GI lightmaps
│   ├── hdri/                   Environment lighting maps
│   └── audio/                  UI tap and footstep sound effects
├── src/
│   ├── App.jsx                 View state, navigation, tour timers, drawer
│   ├── index.css               Layout, HUD, 360° viewer, mobile framing
│   ├── config/
│   │   ├── propertyData.js     Villa name (env), viewpoints, lighting presets, room maps
│   │   └── modelManifest.js    Core and lazy-loaded GLB manifest
│   ├── components/
│   │   ├── LandingPage.jsx     Minimal homepage gate with hero switcher
│   │   ├── PanoramaPeek.jsx    Raw WebGL 360° viewer & connected tour
│   │   ├── PropertyHeader.jsx  Top HUD controls (Home, 360°, Phone, Walk, Mute, Visit)
│   │   ├── VillaCanvas.jsx     React wrapper for the Three.js scene
│   │   ├── ControlsDock.jsx    Spectate lighting & tour dock
│   │   ├── VisitDrawer.jsx     Visit inquiry drawer (currently disabled notice)
│   │   ├── VirtualJoystick.jsx Touch movement control
│   │   └── SceneLoader.jsx     Progressive 3D startup loader
│   └── scene/                  Three.js builders, collision, doors, walk & tour rigs
├── blender-test/               Blender Cycles render & lightmap bake scripts
└── scripts/                    Scene export scripts
```

---

## 3D & Rendering Notes

- If modifying rooms, fixtures, materials, or GLB assets, read [`AGENTS.md`](AGENTS.md) and [`PHOTOREALISM_RULES.md`](PHOTOREALISM_RULES.md) first.
- All `.env` files, `dist/`, `node_modules/`, `*.log`, `*.blend`, `blender-test/*.glb`, and `blender-test/renders/` are excluded via [`.gitignore`](.gitignore).
- If you edit geometry that participates in the static lightmap shell (`133` baked meshes), re-export and re-bake UV1 lightmaps before updating `public/lightmaps/`.
