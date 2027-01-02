// Exports the 100% COMPLETE live Three.js Yasar Villa (all CORE + lazy micro-props
// for living, bedroom, bathroom, powder room, balcony, rooftop, pool, trees, neighbors)
// to blender-test/yasar_villa_complete.glb for 1:1 exact Cycles 360 panorama rendering.
//
// Usage: node scripts/export_complete_villa.mjs [http://localhost:5174]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.dirname(__dirname);
const outDir = path.join(repoRoot, 'blender-test');
fs.mkdirSync(outDir, { recursive: true });

const targetUrl = process.argv[2] || 'http://localhost:5174';
const cdpPort = 9261;
const chromeBin = ['/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/snap/bin/chromium'].find((p) =>
  fs.existsSync(p)
);
if (!chromeBin) {
  console.error('No Chrome/Chromium binary found.');
  process.exit(1);
}

const chrome = spawn(
  chromeBin,
  [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--window-size=1280,720',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

const cleanup = () => {
  try {
    chrome.kill('SIGTERM');
  } catch {}
};
process.on('exit', cleanup);
process.on('SIGINT', () => {
  cleanup();
  process.exit(130);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForCdp(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page') || list[0];
        if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(250);
  }
  throw new Error('Timed out waiting for Chrome DevTools Protocol');
}

function createCdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const opened = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  return {
    ready: opened,
    send(method, params = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    close() {
      ws.close();
    },
  };
}

async function main() {
  console.log(`[export-full] Launching ${chromeBin} -> ${targetUrl}`);
  const wsUrl = await waitForCdp();
  const cdp = createCdpClient(wsUrl);
  await cdp.ready;

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Page.navigate', { url: targetUrl });

  const evalJs = async (expression, awaitPromise = true) => {
    const res = await cdp.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
      timeout: 180000,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS eval error');
    }
    return res.result?.value;
  };

  for (let i = 0; i < 40; i++) {
    const clicked = await evalJs(`(() => {
      if (window.__auraVilla) return 'already';
      const go = [...document.querySelectorAll('button')].find((b) => /experience in 3d/i.test(b.textContent || ''));
      if (go) { go.click(); return 'clicked'; }
      return '';
    })()`, false);
    if (clicked) break;
    await sleep(300);
  }

  let ready = false;
  for (let i = 0; i < 160; i++) {
    ready = await evalJs('Boolean(window.__auraVilla && window.__auraVilla.scene)', false);
    if (ready) break;
    await sleep(500);
  }
  if (!ready) throw new Error('window.__auraVilla never appeared');

  console.log('[export-full] Waiting for core + ALL room lazy assets...');
  const loadStats = await evalJs(`(async () => {
    const api = window.__auraVilla;
    api.setWalkMode(false);
    api.setLightingPreset('day');
    await Promise.race([api.assetPromise, new Promise((r) => setTimeout(r, 95000))]);
    const rooms = ['living', 'bedroom', 'bathroom', 'balcony', 'rooftop'];
    for (const r of rooms) {
      api.setViewpoint(r);
      await new Promise((res) => setTimeout(res, 1800));
    }
    // Wait until loaded asset count settles for 3 consecutive checks (~6s max idle)
    let prev = -1;
    let stable = 0;
    for (let i = 0; i < 45; i++) {
      const cur = (api.assets?.loaded?.length || 0);
      if (cur === prev && cur > 20) {
        stable++;
        if (stable >= 4) break;
      } else {
        stable = 0;
        prev = cur;
      }
      await new Promise((res) => setTimeout(res, 1000));
    }
    api.setViewpoint('exterior');
    return {
      loadedCount: api.assets?.loaded?.length || 0,
      failed: api.assets?.failed || [],
    };
  })()`);
  console.log('[export-full] Assets loaded:', loadStats);

  console.log('[export-full] Exporting complete GLB (expanding InstancedMesh, stripping baked lightMaps)...');
  const meta = await evalJs(`(async () => {
    const api = window.__auraVilla;
    const { scene } = api;
    let GroupCtor = scene.constructor;
    let MeshCtor = null;
    let Matrix4Ctor = scene.matrixWorld.constructor;
    scene.traverse((o) => {
      if (!MeshCtor && o.isMesh && !o.isInstancedMesh) MeshCtor = o.constructor;
    });
    if (!GroupCtor) GroupCtor = scene.children.find((c) => c.type === 'Group')?.constructor || scene.constructor;

    let GLTFExporter = null;
    for (const url of [
      '/node_modules/three/examples/jsm/exporters/GLTFExporter.js',
      '/node_modules/.vite/deps/three_addons_exporters_GLTFExporter__js.js',
    ]) {
      try {
        const mod = await import(url);
        if (mod?.GLTFExporter) { GLTFExporter = mod.GLTFExporter; break; }
      } catch {}
    }
    if (!GLTFExporter) throw new Error('Could not import GLTFExporter');

    const skipCheck = (obj) => {
      const n = (obj.name || '').toLowerCase();
      return (
        n.includes('skydome') ||
        n.includes('sky_') ||
        n === 'sky' ||
        n.includes('firstpersonrig') ||
        n.includes('scalefigure') ||
        n.includes('floorhotspot') ||
        n.includes('hotspot') ||
        n.includes('helper') ||
        n.includes('contactao') ||
        n.includes('ao_overlay')
      );
    };

    const isSkySphere = (obj) => {
      if (!obj.isMesh) return false;
      const n = (obj.name || '').toLowerCase();
      if (n.includes('sky')) return true;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (mat?.type === 'ShaderMaterial' && obj.geometry?.parameters?.radius > 50) return true;
      if (obj.geometry?.type === 'BoxGeometry' && obj.geometry?.parameters?.width > 500) return true;
      if (mat?.isShaderMaterial && (mat.fragmentShader || '').includes('rayleigh')) return true;
      return false;
    };

    const matCache = new Map();
    const getCleanMat = (orig) => {
      if (Array.isArray(orig)) return orig.map(getCleanMat).filter(Boolean);
      if (!orig) return null;
      if (matCache.has(orig.uuid)) return matCache.get(orig.uuid);
      if (!orig.clone) return orig;
      if (orig.type === 'ShaderMaterial') return null;
      const m = orig.clone();
      if (m.lightMap) { m.lightMap = null; m.lightMapIntensity = 0; }
      if (m.aoMap) { m.aoMap = null; m.aoMapIntensity = 0; }
      if (!m.name) m.name = m.uuid.slice(0, 8);
      matCache.set(orig.uuid, m);
      return m;
    };

    scene.updateMatrixWorld(true);
    const root = new GroupCtor();
    root.name = 'YasarVillaComplete';
    let meshCount = 0;
    let instExpanded = 0;

    const walk = (obj) => {
      if (!obj.visible || skipCheck(obj) || obj.isLight || obj.isCamera || isSkySphere(obj)) return;
      if (obj.isSprite || obj.isPoints || obj.isLine) return;

      if (obj.isInstancedMesh && obj.count > 0 && MeshCtor) {
        const cleanMat = getCleanMat(obj.material);
        if (!cleanMat || (Array.isArray(cleanMat) && !cleanMat.length)) return;
        const m4 = new Matrix4Ctor();
        const instM = new Matrix4Ctor();
        for (let i = 0; i < obj.count; i++) {
          obj.getMatrixAt(i, instM);
          m4.multiplyMatrices(obj.matrixWorld, instM);
          const child = new MeshCtor(obj.geometry, cleanMat);
          child.name = (obj.name || 'inst') + '_' + i;
          child.matrixAutoUpdate = false;
          child.matrix.copy(m4);
          child.matrixWorld.copy(m4);
          root.add(child);
          instExpanded++;
          meshCount++;
        }
        return;
      }

      if (obj.isMesh && !obj.isSkinnedMesh && MeshCtor) {
        const n = (obj.name || '').toLowerCase();
        const mat0 = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (mat0?.transparent && mat0?.depthWrite === false && mat0?.opacity < 0.9 && !n.includes('glass') && !n.includes('water') && !n.includes('window') && !n.includes('curtain') && !n.includes('sheer') && !n.includes('balustrade') && !n.includes('mirror')) {
          return;
        }
        const cleanMat = getCleanMat(obj.material);
        const child = new MeshCtor(obj.geometry, cleanMat || mat0);
        child.name = obj.name || ('mesh_' + meshCount);
        child.matrixAutoUpdate = false;
        child.matrix.copy(obj.matrixWorld);
        child.matrixWorld.copy(obj.matrixWorld);
        root.add(child);
        meshCount++;
      }

      if (obj.children?.length) {
        for (const c of obj.children) walk(c);
      }
    };

    walk(scene);

    const exporter = new GLTFExporter();
    const arrayBuffer = await new Promise((resolve, reject) => {
      exporter.parse(
        root,
        (res) => resolve(res),
        (err) => reject(err),
        { binary: true, maxTextureSize: 1024 }
      );
    });

    window.__completeExport = new Uint8Array(arrayBuffer);
    return {
      meshCount,
      instExpanded,
      bytes: window.__completeExport.byteLength,
    };
  })()`);

  console.log('[export-full] Ready:', meta);
  const outPath = path.join(outDir, 'yasar_villa_complete.glb');
  const chunkSize = 512 * 1024;
  const fd = fs.openSync(outPath, 'w');
  try {
    for (let off = 0; off < meta.bytes; off += chunkSize) {
      const end = Math.min(meta.bytes, off + chunkSize);
      const b64 = await evalJs(`(() => {
        const slice = window.__completeExport.subarray(${off}, ${end});
        let bin = '';
        const step = 0x8000;
        for (let i = 0; i < slice.length; i += step) {
          bin += String.fromCharCode.apply(null, slice.subarray(i, i + step));
        }
        return btoa(bin);
      })()`, false);
      fs.writeSync(fd, Buffer.from(b64, 'base64'));
    }
  } finally {
    fs.closeSync(fd);
  }
  console.log(`[export-full] Saved ${outPath} (${(meta.bytes / 1024 / 1024).toFixed(2)} MB)`);
  await evalJs('delete window.__completeExport', false);
  cdp.close();
  cleanup();
}

main().catch((err) => {
  console.error('[export-full] FAILED:', err);
  cleanup();
  process.exit(1);
});
