import * as THREE from 'three';

// Deterministic PRNG + seamless tileable FBM noise + Sobel height-to-normal generator.
// Colour textures use SRGBColorSpace; normal & roughness maps stay strictly linear (NoColorSpace).
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, seed) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tileValueNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;

  const n00 = hash2D(ix0, iy0, seed);
  const n10 = hash2D(ix1, iy0, seed);
  const n01 = hash2D(ix0, iy1, seed);
  const n11 = hash2D(ix1, iy1, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function tileFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileValueNoise(u, v, period, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function finalizeTex(canvas, { repeat = [1, 1], color = true, anisotropy = 8, clamp = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clamp) tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildNormalCanvas(heightField, size, strength) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const at = (x, y) => heightField[((y + size) % size) * size + ((x + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const i = (y * size + x) * 4;
      d[i] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function buildHeightCanvas(heightField, size, minByte = 0, maxByte = 255) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = Math.round(minByte + Math.max(0, Math.min(1, heightField[i])) * (maxByte - minByte));
    const idx = i * 4;
    d[idx] = d[idx + 1] = d[idx + 2] = v;
    d[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function buildPaintedPBR(size, evalFn, { normalStrength = 2.5, roughMin = 150, roughMax = 240, repeat = [1, 1], anisotropy = 8 } = {}) {
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const out = evalFn(u, v, x, y);
      const idx = y * size + x;
      const p = idx * 4;
      d[p] = Math.max(0, Math.min(255, Math.round(out[0])));
      d[p + 1] = Math.max(0, Math.min(255, Math.round(out[1])));
      d[p + 2] = Math.max(0, Math.min(255, Math.round(out[2])));
      d[p + 3] = 255;
      hField[idx] = out[3];
      rField[idx] = out[4] !== undefined ? out[4] : 1 - out[3] * 0.4;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    color: finalizeTex(colCanvas, { repeat, color: true, anisotropy }),
    normal: finalizeTex(buildNormalCanvas(hField, size, normalStrength), { repeat, color: false, anisotropy }),
    roughness: finalizeTex(buildHeightCanvas(rField, size, roughMin, roughMax), { repeat, color: false, anisotropy }),
  };
}

export function createSceneTextures(maxAnisotropy = 8) {
  const aniso = Math.min(8, maxAnisotropy);
  const rng = createRng(90261231);
  const all = [];
  const track = (t) => { all.push(t); return t; };
  const trackSet = (set) => {
    track(set.color);
    track(set.normal);
    track(set.roughness);
    return set;
  };

  // 1. Lime-Stucco Architectural Plaster (subtle mineral mottling, real trowel normal)
  const stucco = trackSet(buildPaintedPBR(256, (u, v) => {
    const broad = tileFbm(u, v, 4, 4, 11);
    const fine = tileFbm(u, v, 16, 3, 29);
    const h = broad * 0.45 + fine * 0.55;
    const tone = 0.88 + broad * 0.14 + (fine - 0.5) * 0.08;
    return [240 * tone, 232 * tone, 218 * tone, h, 0.72 + (1 - h) * 0.25];
  }, { normalStrength: 2.2, roughMin: 195, roughMax: 245, repeat: [2.2, 1.4], anisotropy: aniso }));

  // 2. Honed Travertine Stone Cladding (for accent piers & feature wall)
  const travertine = trackSet(buildPaintedPBR(256, (u, v) => {
    const rows = 6;
    const ry = v * rows;
    const rIdx = Math.floor(ry);
    const fY = ry - rIdx;
    const offset = (rIdx % 2) * 0.5;
    const rx = (u + offset) * 2;
    const cIdx = Math.floor(rx);
    const fX = rx - cIdx;
    const seam = fY < 0.032 || fY > 0.968 || fX < 0.018 || fX > 0.982;
    const blockSeed = hash2D(cIdx, rIdx, 501);
    // Horizontal mineral strata veins characteristic of Roman travertine
    const vein = tileFbm(u * 0.8 + blockSeed, v * 3.8 + blockSeed * 0.7, 6, 4, 71);
    const pore = tileFbm(u * 2, v * 8, 8, 2, 131);
    const h = seam ? 0.08 : 0.48 + vein * 0.34 - (pore > 0.74 ? 0.18 : 0);
    const base = seam ? 0.48 : 0.76 + (blockSeed - 0.5) * 0.14 + vein * 0.15;
    return [186 * base, 173 * base, 154 * base, h, seam ? 0.95 : 0.62 + (1 - vein) * 0.26];
  }, { normalStrength: 3.4, roughMin: 160, roughMax: 238, repeat: [1.5, 1.5], anisotropy: aniso }));

  // 3. Board-Formed Architectural Concrete (subtle formwork seams + tie-rod holes)
  const concrete = trackSet(buildPaintedPBR(256, (u, v) => {
    const mottle = tileFbm(u, v, 4, 5, 19);
    const grain = tileFbm(u, v, 16, 3, 43);
    const panelX = (u * 2) % 1;
    const panelY = (v * 2) % 1;
    const seam = panelX < 0.012 || panelY < 0.016;
    const dTie = Math.min(
      Math.hypot(panelX - 0.14, panelY - 0.5),
      Math.hypot(panelX - 0.86, panelY - 0.5)
    );
    const tieHole = dTie < 0.022;
    const h = seam ? 0.15 : tieHole ? 0.05 : 0.5 + mottle * 0.25 + (grain - 0.5) * 0.2;
    const shade = seam ? 0.65 : tieHole ? 0.52 : 0.78 + mottle * 0.22 + (grain - 0.5) * 0.08;
    return [212 * shade, 206 * shade, 196 * shade, h, seam ? 0.95 : 0.68 + (1 - mottle) * 0.24];
  }, { normalStrength: 2.8, roughMin: 165, roughMax: 235, repeat: [2.8, 1.0], anisotropy: aniso }));

  // 4. Oiled Teak Decking Planks (organic stretched FBM wood grain + bevel seams)
  const wood = trackSet(buildPaintedPBR(512, (u, v) => {
    const planks = 8;
    const py = v * planks;
    const row = Math.floor(py);
    const fy = py - row;
    const rowRand = hash2D(row, 17, 211);
    const buttPos = 0.2 + rowRand * 0.6;
    const gapH = fy < 0.036 || fy > 0.964;
    const gapV = Math.abs(u - buttPos) < 0.005;
    const gap = gapH || gapV;
    const warp = tileFbm(u * 0.6 + rowRand, fy * 0.35 + row * 0.13, 4, 3, 293);
    const ring = Math.sin((fy * 7.5 + warp * 9.0 + rowRand * 5) * Math.PI) * 0.5 + 0.5;
    const fiber = tileFbm(u * 1.2 + rowRand, v * 12, 8, 2, 317);
    const plankTone = 0.85 + (rowRand - 0.5) * 0.24;
    const bevel = Math.min(1, Math.min(fy, 1 - fy) / 0.08);
    const h = gap ? 0.05 : 0.4 + bevel * 0.32 + ring * 0.14 + fiber * 0.1;
    const gShade = gap ? 0.22 : plankTone * (0.72 + ring * 0.26 + fiber * 0.12);
    return [162 * gShade, 102 * gShade, 58 * gShade, h, gap ? 0.95 : 0.56 + (1 - ring) * 0.2];
  }, { normalStrength: 3.6, roughMin: 120, roughMax: 225, repeat: [2.2, 2.2], anisotropy: aniso }));

  // 5. Flamed Granite Driveway Pavers (natural speckle + recessed mortar)
  const paver = trackSet(buildPaintedPBR(256, (u, v) => {
    const rows = 4;
    const cols = 4;
    const ry = v * rows;
    const r = Math.floor(ry);
    const fy = ry - r;
    const rx = (u + (r % 2) * 0.5) * cols;
    const c = Math.floor(rx);
    const fx = rx - c;
    const grout = fy < 0.045 || fy > 0.955 || fx < 0.045 || fx > 0.955;
    const bRand = hash2D(c, r, 419);
    const grain = tileFbm(u * 2, v * 2, 16, 3, 443);
    const fleck = hash2D(Math.floor(u * 256), Math.floor(v * 256), 479);
    const bevel = Math.min(1, Math.min(fx, 1 - fx, fy, 1 - fy) / 0.12);
    const h = grout ? 0.08 : 0.42 + bevel * 0.32 + grain * 0.22;
    const shade = grout ? 0.45 : 0.72 + (bRand - 0.5) * 0.16 + grain * 0.2 + (fleck > 0.92 ? 0.08 : fleck < 0.06 ? -0.1 : 0);
    return [148 * shade, 143 * shade, 134 * shade, h, grout ? 0.96 : 0.72 + (1 - grain) * 0.22];
  }, { normalStrength: 4.0, roughMin: 170, roughMax: 245, repeat: [2.0, 4.2], anisotropy: aniso }));

  // 6. Natural Landscaped Lawn Grass (multi-scale FBM patches + blade normal + subtle mow stripes)
  const grass = trackSet(buildPaintedPBR(512, (u, v) => {
    const patch = tileFbm(u, v, 4, 4, 601);
    const clump = tileFbm(u, v, 16, 3, 619);
    const blade = tileFbm(u, v, 64, 2, 653);
    const stripe = Math.sin(u * Math.PI * 4) * 0.045;
    const h = patch * 0.25 + clump * 0.35 + blade * 0.4;
    const r = 68 + patch * 36 + clump * 22 + blade * 16 + stripe * 120;
    const g = 96 + patch * 44 + clump * 26 + blade * 18 + stripe * 140;
    const b = 46 + patch * 20 + clump * 12 + blade * 8 + stripe * 60;
    return [r, g, b, h, 0.85 + (1 - blade) * 0.14];
  }, { normalStrength: 3.2, roughMin: 215, roughMax: 252, repeat: [5, 5], anisotropy: aniso }));

  // 7. Pool Mosaic Glass Tiles (color + grout normal + glossy roughness)
  const poolTile = trackSet(buildPaintedPBR(256, (u, v) => {
    const cells = 12;
    const gx = u * cells;
    const gy = v * cells;
    const cx = Math.floor(gx);
    const cy = Math.floor(gy);
    const fx = gx - cx;
    const fy = gy - cy;
    const grout = fx < 0.08 || fx > 0.92 || fy < 0.08 || fy > 0.92;
    const rnd = hash2D(cx, cy, 709);
    const h = grout ? 0.1 : 0.85;
    if (grout) return [192, 214, 222, h, 0.9];
    const tint = 0.84 + rnd * 0.32;
    return [26 * tint, 134 * tint, 160 * tint, h, 0.14 + rnd * 0.1];
  }, { normalStrength: 3.0, roughMin: 35, roughMax: 220, repeat: [4.5, 2.5], anisotropy: aniso }));

  // 8. Tileable Multi-Octave Water Normal Map (specifically for Three.js Water.js!)
  const waterSize = 256;
  const waterH = new Float32Array(waterSize * waterSize);
  for (let y = 0; y < waterSize; y++) {
    const v = y / waterSize;
    for (let x = 0; x < waterSize; x++) {
      const u = x / waterSize;
      const w1 = tileFbm(u, v, 4, 4, 811);
      const w2 = tileFbm(u + 0.37, v + 0.19, 8, 3, 853);
      const swell = Math.sin((u * 3 + v * 2) * Math.PI * 2) * 0.08;
      waterH[y * waterSize + x] = w1 * 0.55 + w2 * 0.37 + swell;
    }
  }
  const waterNormals = track(finalizeTex(buildNormalCanvas(waterH, waterSize, 4.6), {
    repeat: [1, 1],
    color: false,
    anisotropy: aniso,
  }));

  // 9. Street Asphalt Texture (color + subtle aggregate normal)
  const asphalt = trackSet(buildPaintedPBR(256, (u, v) => {
    const macro = tileFbm(u, v, 4, 3, 911);
    const agg = tileFbm(u, v, 32, 2, 947);
    const h = macro * 0.3 + agg * 0.7;
    const base = 52 + macro * 18 + (agg - 0.5) * 26;
    return [base, base + 1, base + 3, h, 0.78 + (1 - agg) * 0.18];
  }, { normalStrength: 2.8, roughMin: 185, roughMax: 245, repeat: [14, 2], anisotropy: aniso }));

  // 10. Alpha-Cutout Botanical Leaf Cluster Card (realistic serrated tree & hedge foliage!)
  const leafCanvas = document.createElement('canvas');
  leafCanvas.width = 512;
  leafCanvas.height = 512;
  const lctx = leafCanvas.getContext('2d');
  lctx.clearRect(0, 0, 512, 512);
  // Subtle branching twig
  lctx.strokeStyle = '#3f3224';
  lctx.lineWidth = 10;
  lctx.lineCap = 'round';
  lctx.beginPath();
  lctx.moveTo(256, 470);
  lctx.quadraticCurveTo(252, 290, 260, 120);
  lctx.stroke();

  // Paint ~34 layered pointed olive/ficus leaves with warm sunlit variance & midrib vein
  const drawLeaf = (cx, cy, len, wid, ang, colBase, colTip) => {
    lctx.save();
    lctx.translate(cx, cy);
    lctx.rotate(ang);
    const grad = lctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, colBase);
    grad.addColorStop(1, colTip);
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.moveTo(0, 0);
    lctx.quadraticCurveTo(len * 0.42, -wid, len, 0);
    lctx.quadraticCurveTo(len * 0.42, wid, 0, 0);
    lctx.closePath();
    lctx.fill();
    lctx.strokeStyle = 'rgba(220,235,165,0.22)';
    lctx.lineWidth = 1.6;
    lctx.beginPath();
    lctx.moveTo(4, 0);
    lctx.lineTo(len * 0.85, 0);
    lctx.stroke();
    lctx.restore();
  };

  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const dist = 35 + Math.pow(rng(), 0.72) * 165;
    const lx = 256 + Math.cos(a) * dist * 0.9;
    const ly = 256 + Math.sin(a) * dist * 0.9;
    const len = 58 + rng() * 52;
    const wid = 20 + rng() * 18;
    const gBase = 62 + Math.floor(rng() * 44);
    const rBase = Math.floor(gBase * (0.64 + rng() * 0.14));
    const bBase = Math.floor(gBase * (0.38 + rng() * 0.1));
    const gTip = Math.min(255, gBase + 34);
    const rTip = Math.min(255, rBase + 28);
    const bTip = Math.min(255, bBase + 14);
    drawLeaf(
      lx,
      ly,
      len,
      wid,
      a + (rng() - 0.5) * 0.9,
      `rgb(${rBase},${gBase},${bBase})`,
      `rgb(${rTip},${gTip},${bTip})`
    );
  }
  const leafCluster = track(finalizeTex(leafCanvas, { color: true, clamp: true, anisotropy: aniso }));

  // 11. Living Room Interior Backdrop Texture (recessed cove glow, timber slats, framed art)
  const livingCanvas = document.createElement('canvas');
  livingCanvas.width = 512;
  livingCanvas.height = 256;
  const iv = livingCanvas.getContext('2d');
  const wallG = iv.createLinearGradient(0, 0, 0, 256);
  wallG.addColorStop(0, '#ffe8bf');
  wallG.addColorStop(0.28, '#ead7b9');
  wallG.addColorStop(1, '#9d866b');
  iv.fillStyle = wallG;
  iv.fillRect(0, 0, 512, 256);
  // Warm downlight pools on plaster wall
  [120, 256, 392].forEach((lx) => {
    const pool = iv.createRadialGradient(lx, 12, 6, lx, 75, 130);
    pool.addColorStop(0, 'rgba(255,235,190,0.68)');
    pool.addColorStop(1, 'rgba(255,220,165,0)');
    iv.fillStyle = pool;
    iv.fillRect(lx - 130, 0, 260, 220);
  });
  // Recessed walnut shelving alcove left
  iv.fillStyle = '#4c3828';
  iv.fillRect(36, 48, 120, 170);
  for (let sy = 80; sy < 210; sy += 38) {
    iv.fillStyle = '#c8a472';
    iv.fillRect(42, sy, 108, 4);
    iv.fillStyle = 'rgba(255,214,150,0.32)';
    iv.fillRect(42, sy + 4, 108, 14);
  }
  // Vertical wood slat accent right
  for (let sx = 356; sx < 480; sx += 11) {
    iv.fillStyle = sx % 22 === 0 ? '#6e492e' : '#523420';
    iv.fillRect(sx, 20, 7, 236);
  }
  // Framed gallery canvas center
  iv.fillStyle = '#24201c';
  iv.fillRect(198, 62, 118, 92);
  iv.fillStyle = '#f1eadf';
  iv.fillRect(204, 68, 106, 80);
  iv.fillStyle = '#bd6c45';
  iv.beginPath(); iv.arc(242, 108, 28, 0, Math.PI * 2); iv.fill();
  iv.fillStyle = '#2d4b5a';
  iv.fillRect(256, 82, 42, 54);
  const livingBackdrop = track(finalizeTex(livingCanvas, { color: true, clamp: true, anisotropy: aniso }));

  // 12. Bedroom Interior Backdrop Texture
  const bedCanvas = document.createElement('canvas');
  bedCanvas.width = 512;
  bedCanvas.height = 256;
  const bv = bedCanvas.getContext('2d');
  const bGrad = bv.createLinearGradient(0, 0, 0, 256);
  bGrad.addColorStop(0, '#ffe3b5');
  bGrad.addColorStop(0.38, '#dac5aa');
  bGrad.addColorStop(1, '#7c6a58');
  bv.fillStyle = bGrad;
  bv.fillRect(0, 0, 512, 256);
  [165, 345].forEach((sx) => {
    const sconce = bv.createRadialGradient(sx, 115, 4, sx, 115, 78);
    sconce.addColorStop(0, 'rgba(255,228,175,0.85)');
    sconce.addColorStop(1, 'rgba(255,210,145,0)');
    bv.fillStyle = sconce;
    bv.fillRect(sx - 80, 35, 160, 160);
  });
  bv.fillStyle = '#4e3929';
  bv.fillRect(190, 58, 132, 198);
  for (let x = 196; x < 318; x += 12) {
    bv.fillStyle = '#6c4d35';
    bv.fillRect(x, 62, 6, 190);
  }
  const bedroomBackdrop = track(finalizeTex(bedCanvas, { color: true, clamp: true, anisotropy: aniso }));

  // 13. Brushed Brass Villa Address Plaque
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 192;
  const pq = plaqueCanvas.getContext('2d');
  pq.fillStyle = '#1e2022';
  pq.fillRect(0, 0, 512, 192);
  pq.strokeStyle = '#c8a46f';
  pq.lineWidth = 6;
  pq.strokeRect(10, 10, 492, 172);
  pq.fillStyle = '#e7cfa0';
  pq.font = '600 72px Georgia, serif';
  pq.textAlign = 'center';
  pq.textBaseline = 'middle';
  pq.fillText('A–14', 256, 76);
  pq.fillStyle = '#c8a46f';
  pq.font = '600 28px system-ui, sans-serif';
  pq.fillText('YASAR VILLA', 256, 138);
  const plaqueTex = track(finalizeTex(plaqueCanvas, { color: true, clamp: true, anisotropy: aniso }));

  // 14. Soft Radial Contact Shadow Disc
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sg = shadowCanvas.getContext('2d');
  const sGrad = sg.createRadialGradient(64, 64, 4, 64, 64, 64);
  sGrad.addColorStop(0, 'rgba(14,16,12,0.48)');
  sGrad.addColorStop(0.55, 'rgba(14,16,12,0.2)');
  sGrad.addColorStop(1, 'rgba(14,16,12,0)');
  sg.fillStyle = sGrad;
  sg.fillRect(0, 0, 128, 128);
  const shadowDisc = track(finalizeTex(shadowCanvas, { color: true, clamp: true, anisotropy: 2 }));

  return {
    stucco,
    travertine,
    concrete,
    wood,
    paver,
    grass,
    poolTile,
    waterNormals,
    asphalt,
    leafCluster,
    livingBackdrop,
    bedroomBackdrop,
    plaqueTex,
    shadowDisc,
    dispose() {
      all.forEach((t) => t.dispose());
    },
  };
}
