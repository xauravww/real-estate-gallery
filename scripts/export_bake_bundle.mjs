// Dev-time helper: connects to the running Vite dev server via headless Chrome CDP
// (Node 24 built-in WebSocket, zero extra npm packages) and exports:
//   - blender-test/villa_shell_raw.glb
//   - blender-test/villa_occluders.glb
//
// Usage: node scripts/export_bake_bundle.mjs [http://localhost:5173]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.dirname(__dirname);
const outDir = path.join(repoRoot, 'blender-test');
fs.mkdirSync(outDir, { recursive: true });

const targetUrl = process.argv[2] || 'http://localhost:5173';
const cdpPort = 9234;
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
    '--window-size=960,540',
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
  console.log(`[export] Launching ${chromeBin} -> ${targetUrl}`);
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
      timeout: 120000,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS eval error');
    }
    return res.result?.value;
  };

  // Click "Experience in 3D" on the landing page if present
  console.log('[export] Clicking Experience in 3D if landing page is active...');
  for (let i = 0; i < 40; i++) {
    const clicked = await evalJs(`(() => {
      if (window.__auraVilla) return 'already';
      const btn = [...document.querySelectorAll('button')].find((b) => /experience in 3d/i.test(b.textContent || ''));
      if (btn) { btn.click(); return 'clicked'; }
      return '';
    })()`, false);
    if (clicked) {
      console.log('[export] Landing state:', clicked);
      break;
    }
    await sleep(300);
  }

  // Wait for scene initialization + core assets
  console.log('[export] Waiting for window.__auraVilla...');
  let ready = false;
  for (let i = 0; i < 120; i++) {
    ready = await evalJs('Boolean(window.__auraVilla && window.__auraVilla.exportBakeBundle)', false);
    if (ready) break;
    await sleep(500);
  }
  if (!ready) throw new Error('window.__auraVilla.exportBakeBundle never appeared');

  console.log('[export] Waiting for core assets to finish loading...');
  const meta = await evalJs(`(async () => {
    // Give React/Three a moment to enter Explore in 3D if landing page is active
    if (!window.__auraVilla?.assets?.loaded?.length) {
      await Promise.race([
        window.__auraVilla.assetPromise,
        new Promise((r) => setTimeout(r, 90000)),
      ]);
    } else {
      await window.__auraVilla.assetPromise;
    }
    const bundle = await window.__auraVilla.exportBakeBundle();
    window.__bakeExport = {
      shell: new Uint8Array(bundle.shellBuf),
      occluders: new Uint8Array(bundle.occluderBuf),
    };
    return {
      shellCount: bundle.shellCount,
      occluderCount: bundle.occluderCount,
      shellBytes: window.__bakeExport.shell.byteLength,
      occluderBytes: window.__bakeExport.occluders.byteLength,
    };
  })()`);

  console.log('[export] Export ready:', meta);

  const readChunked = async (key, totalBytes, outPath) => {
    const chunkSize = 512 * 1024;
    const fd = fs.openSync(outPath, 'w');
    try {
      for (let off = 0; off < totalBytes; off += chunkSize) {
        const end = Math.min(totalBytes, off + chunkSize);
        const b64 = await evalJs(`(() => {
          const slice = window.__bakeExport.${key}.subarray(${off}, ${end});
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
    console.log(`[export] Saved ${outPath} (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
  };

  await readChunked('shell', meta.shellBytes, path.join(outDir, 'villa_shell_raw.glb'));
  await readChunked('occluders', meta.occluderBytes, path.join(outDir, 'villa_occluders.glb'));

  await evalJs('delete window.__bakeExport', false);
  cdp.close();
  cleanup();
}

main().catch((err) => {
  console.error('[export] FAILED:', err);
  cleanup();
  process.exit(1);
});
