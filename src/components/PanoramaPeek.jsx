import { useCallback, useEffect, useRef, useState } from 'react';

// Connected spatial graph measured directly from the 7 exact 4K WebP panoramas.
// (u, v) match equirectangular coordinates (0..1 left-to-right, 0..1 top-to-bottom).
// Each room's tourBeats choreograph slow, human-paced looking, leaning in (zoom in),
// pulling back (zoom out), pausing to absorb, and covering every corner of the 360° view.
const PANO_SPOTS = [
  {
    id: 'courtyard',
    label: 'Exterior',
    src: '/panos/exterior_hero_360.webp',
    startYaw: 0,
    startFov: 78,
    hotspots: [
      { to: 'living', label: 'Living Room', u: 0.49, v: 0.53, arriveYaw: 0 },
      { to: 'balcony', label: 'Balcony', u: 0.49, v: 0.41, arriveYaw: 0 },
      { to: 'rooftop', label: 'Rooftop', u: 0.49, v: 0.34, arriveYaw: 0 },
    ],
    tourBeats: [
      { u: 0.49, v: 0.49, fov: 84, moveMs: 0, holdMs: 2200 },
      { u: 0.40, v: 0.54, fov: 68, moveMs: 2100, holdMs: 1400 },
      { u: 0.49, v: 0.57, fov: 60, moveMs: 1800, holdMs: 1500 },
      { u: 0.50, v: 0.37, fov: 62, moveMs: 1900, holdMs: 1500 },
      { u: 0.60, v: 0.53, fov: 66, moveMs: 2000, holdMs: 1300 },
      { u: 0.78, v: 0.46, fov: 76, moveMs: 2200, holdMs: 1200 },
      { u: 0.49, v: 0.51, fov: 80, moveMs: 2400, holdMs: 1100 },
    ],
  },
  {
    id: 'living',
    label: 'Living',
    src: '/panos/living_360.webp',
    startYaw: 0,
    startFov: 78,
    hotspots: [
      { to: 'courtyard', label: 'Pool & Yard', u: 0.11, v: 0.56, arriveYaw: 0 },
      { to: 'powder', label: 'Powder Room', u: 0.51, v: 0.51, arriveYaw: -0.3 },
      { to: 'suite', label: 'Master Suite', u: 0.84, v: 0.52, arriveYaw: 0 },
    ],
    tourBeats: [
      { u: 0.52, v: 0.52, fov: 84, moveMs: 0, holdMs: 2100 },
      { u: 0.14, v: 0.50, fov: 74, moveMs: 2600, holdMs: 1500 },
      { u: 0.36, v: 0.50, fov: 60, moveMs: 2300, holdMs: 1500 },
      { u: 0.45, v: 0.53, fov: 58, moveMs: 1600, holdMs: 1400 },
      { u: 0.60, v: 0.31, fov: 70, moveMs: 2200, holdMs: 1300 },
      { u: 0.61, v: 0.62, fov: 64, moveMs: 1900, holdMs: 1500 },
      { u: 0.82, v: 0.49, fov: 68, moveMs: 2200, holdMs: 1400 },
      { u: 0.96, v: 0.50, fov: 76, moveMs: 1900, holdMs: 1100 },
      { u: 0.52, v: 0.51, fov: 80, moveMs: 2800, holdMs: 900 },
    ],
  },
  {
    id: 'powder',
    label: 'Powder',
    src: '/panos/powder_360.webp',
    startYaw: -0.1,
    startFov: 80,
    hotspots: [
      { to: 'living', label: 'Living Room', u: 0.86, v: 0.56, arriveYaw: -0.45 },
    ],
    tourBeats: [
      { u: 0.50, v: 0.54, fov: 84, moveMs: 0, holdMs: 1800 },
      { u: 0.11, v: 0.55, fov: 74, moveMs: 2300, holdMs: 1200 },
      { u: 0.28, v: 0.63, fov: 62, moveMs: 1900, holdMs: 1500 },
      { u: 0.52, v: 0.56, fov: 56, moveMs: 2100, holdMs: 1600 },
      { u: 0.63, v: 0.56, fov: 64, moveMs: 1300, holdMs: 1000 },
      { u: 0.85, v: 0.54, fov: 80, moveMs: 2200, holdMs: 1000 },
    ],
  },
  {
    id: 'suite',
    label: 'Suite',
    src: '/panos/master_bedroom_360.webp',
    startYaw: 0,
    startFov: 78,
    hotspots: [
      { to: 'bathroom', label: 'Bath', u: 0.21, v: 0.51, arriveYaw: 0 },
      { to: 'balcony', label: 'Balcony', u: 0.05, v: 0.55, arriveYaw: 0 },
      { to: 'rooftop', label: 'Rooftop', u: 0.76, v: 0.44, arriveYaw: 0 },
      { to: 'living', label: 'Downstairs', u: 0.65, v: 0.51, arriveYaw: 0 },
    ],
    tourBeats: [
      { u: 0.49, v: 0.52, fov: 84, moveMs: 0, holdMs: 2100 },
      { u: 0.06, v: 0.52, fov: 72, moveMs: 2500, holdMs: 1400 },
      { u: 0.29, v: 0.50, fov: 62, moveMs: 2200, holdMs: 1500 },
      { u: 0.49, v: 0.36, fov: 70, moveMs: 2000, holdMs: 1200 },
      { u: 0.49, v: 0.59, fov: 58, moveMs: 1500, holdMs: 1600 },
      { u: 0.66, v: 0.50, fov: 66, moveMs: 1900, holdMs: 1200 },
      { u: 0.81, v: 0.44, fov: 72, moveMs: 2100, holdMs: 1600 },
      { u: 0.95, v: 0.52, fov: 76, moveMs: 1700, holdMs: 1100 },
      { u: 0.21, v: 0.51, fov: 80, moveMs: 2800, holdMs: 900 },
    ],
  },
  {
    id: 'bathroom',
    label: 'Bath',
    src: '/panos/bathroom_360.webp',
    startYaw: -0.15,
    startFov: 80,
    hotspots: [
      { to: 'suite', label: 'Master Suite', u: 0.22, v: 0.52, arriveYaw: 0 },
      { to: 'balcony', label: 'Balcony', u: 0.48, v: 0.49, arriveYaw: 0 },
    ],
    tourBeats: [
      { u: 0.49, v: 0.54, fov: 84, moveMs: 0, holdMs: 2000 },
      { u: 0.05, v: 0.52, fov: 64, moveMs: 2500, holdMs: 1600 },
      { u: 0.22, v: 0.51, fov: 72, moveMs: 1700, holdMs: 1000 },
      { u: 0.48, v: 0.59, fov: 56, moveMs: 2200, holdMs: 1700 },
      { u: 0.49, v: 0.46, fov: 64, moveMs: 1300, holdMs: 1200 },
      { u: 0.72, v: 0.54, fov: 68, moveMs: 2100, holdMs: 1200 },
      { u: 0.85, v: 0.52, fov: 64, moveMs: 1700, holdMs: 1300 },
      { u: 0.96, v: 0.52, fov: 58, moveMs: 1700, holdMs: 1600 },
      { u: 0.48, v: 0.50, fov: 80, moveMs: 2700, holdMs: 900 },
    ],
  },
  {
    id: 'balcony',
    label: 'Balcony',
    src: '/panos/balcony_360.webp',
    startYaw: 0,
    startFov: 80,
    hotspots: [
      { to: 'suite', label: 'Master Suite', u: 0.09, v: 0.54, arriveYaw: 0.15 },
      { to: 'courtyard', label: 'Pool & Yard', u: 0.52, v: 0.58, arriveYaw: 0 },
      { to: 'rooftop', label: 'Rooftop', u: 0.32, v: 0.41, arriveYaw: 0 },
    ],
    tourBeats: [
      { u: 0.50, v: 0.50, fov: 86, moveMs: 0, holdMs: 2100 },
      { u: 0.11, v: 0.52, fov: 72, moveMs: 2500, holdMs: 1400 },
      { u: 0.30, v: 0.47, fov: 64, moveMs: 2000, holdMs: 1500 },
      { u: 0.50, v: 0.58, fov: 62, moveMs: 2000, holdMs: 1500 },
      { u: 0.74, v: 0.52, fov: 68, moveMs: 2200, holdMs: 1300 },
      { u: 0.87, v: 0.57, fov: 60, moveMs: 1800, holdMs: 1500 },
      { u: 0.32, v: 0.43, fov: 82, moveMs: 2700, holdMs: 900 },
    ],
  },
  {
    id: 'rooftop',
    label: 'Rooftop',
    src: '/panos/rooftop_360.webp',
    startYaw: 0.2,
    startFov: 80,
    hotspots: [
      { to: 'suite', label: 'Downstairs', u: 0.30, v: 0.62, arriveYaw: 0 },
      { to: 'courtyard', label: 'Exterior', u: 0.54, v: 0.55, arriveYaw: 0 },
    ],
    tourBeats: [
      { u: 0.55, v: 0.49, fov: 86, moveMs: 0, holdMs: 2200 },
      { u: 0.11, v: 0.59, fov: 64, moveMs: 2600, holdMs: 1400 },
      { u: 0.22, v: 0.51, fov: 62, moveMs: 1600, holdMs: 1400 },
      { u: 0.30, v: 0.62, fov: 66, moveMs: 1400, holdMs: 1300 },
      { u: 0.53, v: 0.54, fov: 72, moveMs: 2200, holdMs: 1400 },
      { u: 0.82, v: 0.52, fov: 58, moveMs: 2400, holdMs: 1800 },
      { u: 0.93, v: 0.54, fov: 64, moveMs: 1600, holdMs: 1300 },
      { u: 0.54, v: 0.52, fov: 84, moveMs: 2600, holdMs: 1200 },
    ],
  },
];

// Brief pass-through when returning to Living from Powder Room toward the staircase
const RETURN_LIVING_BEATS = [
  { u: 0.60, v: 0.56, fov: 78, moveMs: 0, holdMs: 1300 },
  { u: 0.84, v: 0.49, fov: 74, moveMs: 2200, holdMs: 900 },
];

const SPOT_BY_ID = Object.fromEntries(PANO_SPOTS.map((s) => [s.id, s]));

// Connected seamless guided journey through the entire villa
const TOUR_ROUTE = [
  { id: 'courtyard' },
  { id: 'living' },
  { id: 'powder' },
  { id: 'living', beats: RETURN_LIVING_BEATS },
  { id: 'suite' },
  { id: 'bathroom' },
  { id: 'balcony' },
  { id: 'rooftop' },
];

const TWO_PI = Math.PI * 2;
const normalizeAngle = (a) => {
  let r = (a + Math.PI) % TWO_PI;
  if (r < 0) r += TWO_PI;
  return r - Math.PI;
};
const shortestDelta = (from, to) => normalizeAngle(to - from);
// Asymmetric cushioned easing mimicking natural human head-turn & eye settle
const easeHumanTurn = (t) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const clampFov = (f) => Math.max(32, Math.min(88, f));
const yawFromU = (u) => (u - 0.5) * TWO_PI;
const pitFromV = (v) => (0.5 - v) * Math.PI;
const pitchLimitForFov = (fovDeg) => Math.max(0, ((56 - fovDeg / 2) * Math.PI) / 180);
const clampPitch = (pit, fovDeg) => {
  const lim = pitchLimitForFov(fovDeg);
  return Math.max(-lim, Math.min(lim, pit));
};
const beatTotalMs = (beat, reduce) => {
  const scale = reduce ? 0.55 : 1;
  return (beat.moveMs + beat.holdMs) * scale;
};
const totalBeatsDuration = (beats, reduce) =>
  beats.reduce((sum, b) => sum + beatTotalMs(b, reduce), 0);

export function PanoramaPeek({ open, initialSpotId = 'courtyard', onClose, onEnter3D, onGoHome }) {
  const startId = SPOT_BY_ID[initialSpotId] ? initialSpotId : 'courtyard';
  const [spotId, setSpotId] = useState(startId);
  const [status, setStatus] = useState('loading');
  const [tourOn, setTourOn] = useState(false);

  const canvasRef = useRef(null);
  const viewRef = useRef(null);
  const hotspotElsRef = useRef(new Map());
  const progressBarRef = useRef(null);
  const glCtxRef = useRef(null);
  const texCacheRef = useRef(new Map()); // id -> { tex, ready }
  const imgLoadingRef = useRef(new Set());
  const spotIdRef = useRef('courtyard');
  const tourOnRef = useRef(false);
  const tourStepRef = useRef(0);
  const savedTourRef = useRef(null); // { stepIdx, spotId, beatIdx, beatElapsed, phaseElapsed }
  const reduceMotionRef = useRef(false);

  const stateRef = useRef({
    yaw: 0,
    pit: 0,
    fov: 70,
    baseFov: 70,
    vy: 0,
    touched: false,
    down: null,
    pts: new Map(),
    gap: 0,
    t0: 0,
    baseYaw: 0,
    // Dual-texture dolly-zoom transition state
    curId: 'courtyard',
    nextId: null,
    trans: null, // { fromId, toId, startMs, durMs, fromYaw, fromPit, fromFov, toYaw, toPit, toFov, fromTour }
    // Pan-to-doorway state (with optional brief eye-lock settle pause) before dolly transition starts
    panTo: null, // { fromYaw, fromPit, fromFov, toYaw, toPit, toFov, startMs, durMs, pauseMs, onDone }
    // Choreographed human look-and-zoom tour state
    tourPhase: 'idle', // 'idle' | 'beats' | 'pan' | 'warp'
    tourPhaseStart: 0,
    tourBeats: null,
    tourBeatIdx: 0,
    tourBeatStart: 0,
    tourFromYaw: 0,
    tourFromPit: 0,
    tourFromFov: 78,
  });

  const activeSpot = SPOT_BY_ID[spotId] || PANO_SPOTS[0];

  const beginRoomBeats = useCallback((stepIdx, now) => {
    const s = stateRef.current;
    const stop = TOUR_ROUTE[stepIdx] || TOUR_ROUTE[0];
    const spot = SPOT_BY_ID[stop.id] || PANO_SPOTS[0];
    const beats = stop.beats || spot.tourBeats || [];
    s.tourBeats = beats;
    s.tourBeatIdx = 0;
    s.tourBeatStart = now;
    s.tourPhaseStart = now;
    s.tourFromYaw = s.yaw;
    s.tourFromPit = s.pit;
    s.tourFromFov = s.fov;
    s.tourPhase = 'beats';
  }, []);

  const stopTour = useCallback(({ preserve = true } = {}) => {
    const s = stateRef.current;
    const now = performance.now();
    if (preserve && tourOnRef.current && s.tourPhase === 'beats' && s.tourBeats?.length) {
      savedTourRef.current = {
        stepIdx: tourStepRef.current,
        spotId: s.curId,
        beatIdx: s.tourBeatIdx,
        beatElapsed: Math.max(0, now - s.tourBeatStart),
        phaseElapsed: Math.max(0, now - s.tourPhaseStart),
      };
    } else if (!preserve) {
      savedTourRef.current = null;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'scaleX(0)';
      }
    }
    tourOnRef.current = false;
    setTourOn(false);
    s.tourPhase = 'idle';
    s.tourBeats = null;
    s.panTo = null;
  }, []);

  // Load any panorama into a dedicated cached GPU texture (idempotent, instant reuse)
  const ensureTextureLoaded = useCallback((id) => {
    const ctx = glCtxRef.current;
    const spot = SPOT_BY_ID[id];
    if (!ctx || !spot) return Promise.resolve(false);
    const existing = texCacheRef.current.get(id);
    if (existing?.ready) return Promise.resolve(true);
    if (imgLoadingRef.current.has(id)) {
      return new Promise((resolve) => {
        const check = () => {
          const cur = texCacheRef.current.get(id);
          if (cur?.ready) return resolve(true);
          if (!imgLoadingRef.current.has(id)) return resolve(false);
          window.setTimeout(check, 60);
        };
        check();
      });
    }

    imgLoadingRef.current.add(id);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        imgLoadingRef.current.delete(id);
        const live = glCtxRef.current;
        if (!live) return resolve(false);
        const { gl, useGradMipmaps } = live;
        const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        let source = img;
        if (img.width > maxSize) {
          const tmp = document.createElement('canvas');
          tmp.width = maxSize;
          tmp.height = maxSize / 2;
          tmp.getContext('2d').drawImage(img, 0, 0, tmp.width, tmp.height);
          source = tmp;
        }
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
        const isPot = (w) => (w & (w - 1)) === 0;
        if (useGradMipmaps && isPot(source.width) && isPot(source.height)) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
        texCacheRef.current.set(id, { tex, ready: true });
        resolve(true);
      };
      img.onerror = () => {
        imgLoadingRef.current.delete(id);
        resolve(false);
      };
      img.src = spot.src;
    });
  }, []);

  // Seamless Matterport-style transition: optionally pan toward doorway (with a brief human settle pause), then dolly-zoom warp!
  const goToSpot = useCallback(
    async (targetId, { viaHotspot = null, fromTour = false, arriveYaw = null, arriveFov = null } = {}) => {
      if (!SPOT_BY_ID[targetId]) return;
      if (!fromTour) stopTour({ preserve: false });

      const s = stateRef.current;
      if (targetId === s.curId && !s.trans) return;

      const hasTex = texCacheRef.current.get(targetId)?.ready;
      if (!hasTex) {
        if (!fromTour) setStatus('loading');
        const ok = await ensureTextureLoaded(targetId);
        if (!glCtxRef.current) return;
        if (fromTour && !tourOnRef.current) return;
        if (!ok) {
          if (!fromTour) setStatus('error');
          else s.tourPhase = 'beats';
          return;
        }
        if (!fromTour) setStatus('ready');
      }

      const startWarp = () => {
        const destSpot = SPOT_BY_ID[targetId];
        const nextArriveYaw = arriveYaw !== null ? arriveYaw : viaHotspot?.arriveYaw ?? destSpot.startYaw;
        const nextArriveFov = clampFov(
          arriveFov !== null
            ? arriveFov
            : fromTour
              ? destSpot.tourBeats?.[0]?.fov ?? destSpot.startFov ?? 82
              : destSpot.startFov ?? 78
        );
        const reduce = reduceMotionRef.current;
        s.vy = 0;
        s.panTo = null;
        s.nextId = targetId;
        s.trans = {
          fromId: s.curId,
          toId: targetId,
          startMs: performance.now(),
          durMs: reduce ? 280 : fromTour ? 1750 : 1080,
          fromYaw: s.yaw,
          fromPit: s.pit,
          fromFov: s.fov,
          toYaw: nextArriveYaw,
          toPit: 0,
          toFov: nextArriveFov,
          fromTour,
        };
        if (fromTour) s.tourPhase = 'warp';
      };

      if (viaHotspot && !reduceMotionRef.current) {
        const targetYaw = yawFromU(viaHotspot.u);
        const targetFov = fromTour ? Math.max(s.fov, 76) : s.fov;
        const targetPit = clampPitch(pitFromV(viaHotspot.v) * 0.45, targetFov);
        const dist = Math.abs(shortestDelta(s.yaw, targetYaw));
        const fovDiff = Math.abs(targetFov - s.fov);
        if (dist > 0.14 || (fromTour && fovDiff > 3)) {
          s.vy = 0;
          s.touched = true;
          if (fromTour) s.tourPhase = 'pan';
          s.panTo = {
            fromYaw: s.yaw,
            fromPit: s.pit,
            fromFov: s.fov,
            toYaw: s.yaw + shortestDelta(s.yaw, targetYaw),
            toPit: targetPit,
            toFov: targetFov,
            startMs: performance.now(),
            durMs: fromTour
              ? Math.min(1800, Math.max(750, dist * 920))
              : Math.min(920, Math.max(420, dist * 520)),
            pauseMs: fromTour ? 420 : 120,
            onDone: startWarp,
          };
          return;
        }
      }

      startWarp();
    },
    [ensureTextureLoaded, stopTour]
  );

  const toggleTour = useCallback(() => {
    if (tourOnRef.current) {
      stopTour({ preserve: true });
      return;
    }
    const now = performance.now();
    const s = stateRef.current;
    const saved = savedTourRef.current;
    if (saved && saved.spotId === spotIdRef.current && TOUR_ROUTE[saved.stepIdx]) {
      const stop = TOUR_ROUTE[saved.stepIdx];
      const spot = SPOT_BY_ID[stop.id] || PANO_SPOTS[0];
      const beats = stop.beats || spot.tourBeats || [];
      if (beats.length) {
        savedTourRef.current = null;
        tourStepRef.current = saved.stepIdx;
        tourOnRef.current = true;
        setTourOn(true);
        s.vy = 0;
        s.touched = true;
        s.tourBeats = beats;
        s.tourBeatIdx = Math.min(saved.beatIdx, beats.length - 1);
        s.tourBeatStart = now - saved.beatElapsed;
        s.tourPhaseStart = now - saved.phaseElapsed;
        s.tourFromYaw = s.yaw;
        s.tourFromPit = s.pit;
        s.tourFromFov = s.fov;
        s.tourPhase = 'beats';
        return;
      }
    }
    savedTourRef.current = null;
    const idx = TOUR_ROUTE.findIndex((step) => step.id === spotIdRef.current);
    tourStepRef.current = idx >= 0 ? idx : 0;
    tourOnRef.current = true;
    setTourOn(true);
    s.vy = 0;
    s.touched = true;
    beginRoomBeats(tourStepRef.current, now);
  }, [stopTour, beginRoomBeats]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      const s = stateRef.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        stopTour();
        onClose?.();
        return;
      }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stopTour(); s.touched = true; s.yaw -= 0.12; }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stopTour(); s.touched = true; s.yaw += 0.12; }
      else if (e.key === 'ArrowUp') { e.preventDefault(); stopTour(); s.touched = true; s.pit += 0.08; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); stopTour(); s.touched = true; s.pit -= 0.08; }
      else if (e.key === '+' || e.key === '=') { stopTour(); s.touched = true; s.fov = clampFov(s.fov - 6); }
      else if (e.key === '-') { stopTour(); s.touched = true; s.fov = clampFov(s.fov + 6); }
      else if (e.key === ' ' && e.target?.tagName !== 'BUTTON') { e.preventDefault(); toggleTour(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, stopTour, toggleTour]);

  // Main WebGL setup + dual-texture dolly-zoom render loop + hotspot projection
  useEffect(() => {
    if (!open) return undefined;
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return undefined;

    reduceMotionRef.current = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) {
      setStatus('fallback');
      return undefined;
    }

    const extDeriv = gl.getExtension('OES_standard_derivatives');
    const extLod = gl.getExtension('EXT_shader_texture_lod');
    const useGradMipmaps = Boolean(extDeriv && extLod);

    const compile = (type, src) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };

    const vs = compile(
      gl.VERTEX_SHADER,
      'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}'
    );

    const sampleHelper = useGradMipmaps
      ? `vec4 samplePano(sampler2D tex, vec3 d, float yawOff) {
          float u = 0.5 + (atan(d.x, d.z) + yawOff) / 6.2831853;
          float vv = 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.1415927;
          vec2 dx = vec2(dFdx(u), dFdx(vv));
          vec2 dy = vec2(dFdy(u), dFdy(vv));
          dx.x -= floor(dx.x + 0.5);
          dy.x -= floor(dy.x + 0.5);
          return texture2DGradEXT(tex, vec2(u, vv), dx, dy);
        }`
      : `vec4 samplePano(sampler2D tex, vec3 d, float yawOff) {
          float u = 0.5 + (atan(d.x, d.z) + yawOff) / 6.2831853;
          float vv = 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.1415927;
          return texture2D(tex, vec2(u, vv));
        }`;

    const extHeader = useGradMipmaps
      ? `#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n`
      : '';

    const fs = compile(
      gl.FRAGMENT_SHADER,
      `${extHeader}precision highp float;
      varying vec2 v;
      uniform sampler2D tA;
      uniform sampler2D tB;
      uniform vec2 k;
      uniform float yA, pA, yB, pB;
      uniform float uMix, uScaleA, uScaleB;
      ${sampleHelper}
      vec3 rotPitch(vec3 d, float p) {
        float c = cos(p), s = sin(p);
        return vec3(d.x, d.y * c + d.z * s, d.z * c - d.y * s);
      }
      void main() {
        vec3 dA = rotPitch(normalize(vec3(v * k * uScaleA, 1.0)), pA);
        vec4 cA = samplePano(tA, dA, yA);
        if (uMix <= 0.001) {
          gl_FragColor = cA;
          return;
        }
        vec3 dB = rotPitch(normalize(vec3(v * k * uScaleB, 1.0)), pB);
        vec4 cB = samplePano(tB, dB, yB);
        gl_FragColor = mix(cA, cB, uMix);
      }`
    );

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'a');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
      setStatus('fallback');
      return undefined;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const u = {
      tA: gl.getUniformLocation(prog, 'tA'),
      tB: gl.getUniformLocation(prog, 'tB'),
      k: gl.getUniformLocation(prog, 'k'),
      yA: gl.getUniformLocation(prog, 'yA'),
      pA: gl.getUniformLocation(prog, 'pA'),
      yB: gl.getUniformLocation(prog, 'yB'),
      pB: gl.getUniformLocation(prog, 'pB'),
      uMix: gl.getUniformLocation(prog, 'uMix'),
      uScaleA: gl.getUniformLocation(prog, 'uScaleA'),
      uScaleB: gl.getUniformLocation(prog, 'uScaleB'),
    };
    gl.uniform1i(u.tA, 0);
    gl.uniform1i(u.tB, 1);

    glCtxRef.current = { gl, useGradMipmaps };
    const s = stateRef.current;
    const initId = SPOT_BY_ID[initialSpotId] ? initialSpotId : 'courtyard';
    s.curId = initId;
    s.nextId = null;
    s.trans = null;
    s.panTo = null;
    s.fov = window.innerWidth < 640 ? 82 : 76;
    s.baseFov = s.fov;
    s.yaw = SPOT_BY_ID[initId].startYaw;
    s.baseYaw = s.yaw;
    s.pit = 0;
    s.vy = 0;
    s.touched = false;
    s.t0 = performance.now();
    spotIdRef.current = initId;
    setSpotId(initId);
    setStatus('loading');

    let disposed = false;
    ensureTextureLoaded(initId).then((ok) => {
      if (disposed) return;
      setStatus(ok ? 'ready' : 'error');
      // Quietly preload remaining rooms in sequence so every transition is instant
      const rest = PANO_SPOTS.map((p) => p.id).filter((id) => id !== initId);
      const loadNext = () => {
        if (disposed || !rest.length) return;
        ensureTextureLoaded(rest.shift()).then(() => {
          window.setTimeout(loadNext, 120);
        });
      };
      window.setTimeout(loadNext, 250);
    });

    const projectHotspots = (W, H, kX, kY) => {
      const spot = SPOT_BY_ID[s.curId];
      const hiding = Boolean(s.trans);
      hotspotElsRef.current.forEach((el, key) => {
        if (!el) return;
        if (hiding || !spot) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const hs = spot.hotspots.find((h) => `${spot.id}:${h.to}` === key);
        if (!hs) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const phi = yawFromU(hs.u);
        const theta = pitFromV(hs.v);
        const az = phi - s.yaw;
        const ct = Math.cos(theta);
        const rx = Math.sin(az) * ct;
        const ry = Math.sin(theta);
        const rz = Math.cos(az) * ct;
        // Inverse of shader's rotPitch(d, p): rotate by -pit
        const cp = Math.cos(-s.pit);
        const sp = Math.sin(-s.pit);
        const dy = ry * cp + rz * sp;
        const dz = rz * cp - ry * sp;
        if (dz <= 0.14) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const ndcX = rx / dz / kX;
        const ndcY = dy / dz / kY;
        if (Math.abs(ndcX) > 1.08 || Math.abs(ndcY) > 1.08) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const sx = (ndcX * 0.5 + 0.5) * W;
        const sy = (0.5 - ndcY * 0.5) * H;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-17px, -50%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      });
    };

    let raf = 0;
    const render = () => {
      raf = window.requestAnimationFrame(render);
      const now = performance.now();
      const reduce = reduceMotionRef.current;

      // 1. Update smooth pan-toward-doorway (with brief eye-lock settle pause) before dolly warp
      if (s.panTo) {
        const elapsed = now - s.panTo.startMs;
        const t = Math.min(1, elapsed / s.panTo.durMs);
        const e = easeHumanTurn(t);
        s.yaw = s.panTo.fromYaw + (s.panTo.toYaw - s.panTo.fromYaw) * e;
        s.pit = s.panTo.fromPit + (s.panTo.toPit - s.panTo.fromPit) * e;
        s.fov = s.panTo.fromFov + (s.panTo.toFov - s.panTo.fromFov) * e;
        if (elapsed >= s.panTo.durMs + (s.panTo.pauseMs || 0)) {
          const cb = s.panTo.onDone;
          s.panTo = null;
          cb?.();
        }
      } else if (tourOnRef.current && s.tourPhase === 'beats' && !s.trans && !s.down) {
        // Choreographed human camera: slow turn → linger & inspect (zoom in) → look up/down → pull back wide
        const beats = s.tourBeats || [];
        const curBeat = beats[s.tourBeatIdx];
        if (!curBeat) {
          const curSpot = SPOT_BY_ID[s.curId];
          const nextStep = (tourStepRef.current + 1) % TOUR_ROUTE.length;
          const nextEntry = TOUR_ROUTE[nextStep];
          const nextId = nextEntry.id;
          const nextSpot = SPOT_BY_ID[nextId];
          const nextBeats = nextEntry.beats || nextSpot?.tourBeats || [];
          const link = curSpot?.hotspots?.find((h) => h.to === nextId) || null;
          const arriveYaw = nextBeats[0] ? yawFromU(nextBeats[0].u) : link?.arriveYaw ?? nextSpot?.startYaw ?? 0;
          const arriveFov = nextBeats[0]?.fov ?? nextSpot?.startFov ?? 80;
          tourStepRef.current = nextStep;
          s.tourPhase = 'warp';
          goToSpot(nextId, { viaHotspot: link, fromTour: true, arriveYaw, arriveFov });
        } else {
          const scale = reduce ? 0.55 : 1;
          const moveDur = curBeat.moveMs * scale;
          const holdDur = curBeat.holdMs * scale;
          const elapsed = now - s.tourBeatStart;
          const targetYawRaw = yawFromU(curBeat.u);
          const targetFov = clampFov(curBeat.fov);
          const targetPit = clampPitch(pitFromV(curBeat.v), targetFov);

          // Update smooth hairline progress across the whole multi-room villa journey
          if (progressBarRef.current && beats.length) {
            const roomDur = Math.max(1, totalBeatsDuration(beats, reduce));
            const roomElapsed = Math.min(roomDur, now - s.tourPhaseStart);
            const roomFrac = roomElapsed / roomDur;
            const totalFrac = (tourStepRef.current + roomFrac) / TOUR_ROUTE.length;
            progressBarRef.current.style.transform = `scaleX(${totalFrac.toFixed(4)})`;
          }

          if (elapsed < moveDur && moveDur > 0 && !reduce) {
            const t = Math.min(1, elapsed / moveDur);
            const e = easeHumanTurn(t);
            const dYaw = shortestDelta(s.tourFromYaw, targetYawRaw);
            s.yaw = s.tourFromYaw + dYaw * e;
            s.pit = s.tourFromPit + (targetPit - s.tourFromPit) * e;
            s.fov = s.tourFromFov + (targetFov - s.tourFromFov) * e;
          } else {
            // Arrived on the focal point: breathe gently like a real person absorbing the view
            if (reduce) {
              s.yaw = targetYawRaw;
              s.pit = targetPit;
              s.fov = targetFov;
            } else {
              const holdElapsed = elapsed - moveDur;
              const drift = Math.min(1, holdElapsed / Math.max(1, holdDur));
              // Ease breathing drift in smoothly so move→hold has zero snap
              const fade = Math.min(1, holdElapsed / 600);
              // Non-harmonic gentle breathing drift (no robotic ping-pong)
              const breathYaw = (Math.sin(now / 7300) * 0.012 + Math.sin(now / 11700) * 0.006) * fade;
              const breathPit = Math.sin(now / 8900 + 1.1) * 0.008 * fade;
              const breathFov = (Math.sin(now / 9700 + 0.4) * 0.8 + (drift - 0.5) * -0.9) * fade;
              s.yaw = targetYawRaw + breathYaw;
              s.pit = clampPitch(targetPit + breathPit, targetFov + breathFov);
              s.fov = clampFov(targetFov + breathFov);
            }
          }

          if (elapsed >= moveDur + holdDur) {
            s.tourFromYaw = s.yaw;
            s.tourFromPit = s.pit;
            s.tourFromFov = s.fov;
            s.tourBeatIdx += 1;
            s.tourBeatStart = now;
          }
        }
      } else if (!s.down && !s.trans) {
        s.yaw += s.vy;
        s.vy *= 0.94;
        if (!s.touched && !reduce && texCacheRef.current.get(s.curId)?.ready) {
          s.yaw = s.baseYaw + 0.045 * Math.sin((now - s.t0) / 7800);
        }
      }

      const W = view.clientWidth;
      const H = view.clientHeight;
      if (!W || !H) return;

      const curEntry = texCacheRef.current.get(s.curId);
      if (!curEntry?.ready) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(W * dpr);
      const ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }

      let renderFov = s.fov;
      let mix = 0;
      let scaleA = 1;
      let scaleB = 1;
      let yA = s.yaw;
      let pA = s.pit;
      let yB = s.yaw;
      let pB = s.pit;
      let texB = curEntry.tex;

      if (s.trans) {
        const rawT = Math.min(1, (now - s.trans.startMs) / s.trans.durMs);
        const e = easeHumanTurn(rawT);
        const nextEntry = texCacheRef.current.get(s.trans.toId);
        if (nextEntry?.ready) {
          texB = nextEntry.tex;
          // Smooth architectural dolly-zoom: push gently forward while incoming room opens wide
          const warpAmt = reduce ? 0 : 0.28;
          scaleA = 1.0 - e * warpAmt;
          scaleB = 1.0 + (1.0 - e) * warpAmt * 1.15;
          const fovLerp = s.trans.fromFov + (s.trans.toFov - s.trans.fromFov) * e;
          renderFov = clampFov(fovLerp * (1.0 - (reduce ? 0 : Math.sin(rawT * Math.PI) * 0.08)));
          // Unhurried crossfade across the middle of the step
          mix = Math.max(0, Math.min(1, (e - 0.16) / 0.68));
          yA = s.trans.fromYaw;
          pA = s.trans.fromPit;
          yB = s.trans.toYaw;
          pB = s.trans.toPit;
        }
        if (rawT >= 1) {
          const finished = s.trans;
          s.curId = finished.toId;
          s.nextId = null;
          s.yaw = finished.toYaw;
          s.baseYaw = finished.toYaw;
          s.pit = finished.toPit;
          s.fov = finished.toFov;
          s.t0 = now;
          s.trans = null;
          spotIdRef.current = finished.toId;
          setSpotId(finished.toId);
          setStatus('ready');
          if (finished.fromTour && tourOnRef.current) {
            beginRoomBeats(tourStepRef.current, now);
          }
          mix = 0;
          scaleA = 1;
          yA = s.yaw;
          pA = s.pit;
        }
      }

      if (!s.trans) s.pit = clampPitch(s.pit, renderFov);
      const k = Math.tan((renderFov * Math.PI) / 360);
      const kX = (k * W) / H;
      const kY = k;

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texCacheRef.current.get(s.curId)?.tex || curEntry.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texB);
      gl.uniform2f(u.k, kX, kY);
      gl.uniform1f(u.yA, yA);
      gl.uniform1f(u.pA, pA);
      gl.uniform1f(u.yB, yB);
      gl.uniform1f(u.pB, pB);
      gl.uniform1f(u.uMix, mix);
      gl.uniform1f(u.uScaleA, scaleA);
      gl.uniform1f(u.uScaleB, scaleB);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      projectHotspots(W, H, kX, kY);
    };
    render();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(raf);
      stopTour();
      texCacheRef.current.forEach((entry) => {
        if (entry?.tex) gl.deleteTexture(entry.tex);
      });
      texCacheRef.current.clear();
      imgLoadingRef.current.clear();
      glCtxRef.current = null;
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [open, initialSpotId, ensureTextureLoaded, goToSpot, stopTour, beginRoomBeats]);

  if (!open) return null;

  const span = (pts) => {
    const [a, b] = [...pts.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const handlePointerDown = (e) => {
    const s = stateRef.current;
    stopTour();
    e.currentTarget.setPointerCapture(e.pointerId);
    s.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    s.down = { x: e.clientX, y: e.clientY };
    if (s.pts.size === 2) s.gap = span(s.pts);
    s.vy = 0;
    s.touched = true;
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.pts.has(e.pointerId) || !s.down) return;
    s.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (s.pts.size === 2) {
      const g = span(s.pts);
      if (s.gap && g) s.fov = clampFov(s.fov + (s.gap / g - 1) * s.fov);
      s.gap = g;
      s.vy = 0;
      return;
    }
    const h = viewRef.current?.clientHeight || 1;
    const radPerPx = (s.fov * Math.PI) / 180 / h;
    const dx = e.clientX - s.down.x;
    const dy = e.clientY - s.down.y;
    s.yaw -= dx * radPerPx;
    s.pit += dy * radPerPx;
    s.vy = -dx * radPerPx * 0.65;
    s.down = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e) => {
    const s = stateRef.current;
    s.pts.delete(e.pointerId);
    if (s.pts.size) {
      const [p] = s.pts.values();
      s.down = { ...p };
      s.vy = 0;
    } else {
      s.down = null;
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    stopTour();
    const s = stateRef.current;
    s.touched = true;
    s.fov = clampFov(s.fov + Math.sign(e.deltaY) * 3);
  };

  return (
    <div className="pano-overlay" role="dialog" aria-modal="true" aria-label="360 degree connected villa tour">
      <div
        ref={viewRef}
        className="pano-stage"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
      >
        <canvas ref={canvasRef} className="pano-canvas" aria-label={`Drag to look around ${activeSpot.label.toLowerCase()}`} />

        {/* Projected 3D doorway/stairway hotspots */}
        <div className="pano-hotspots" aria-label="Room doorways">
          {activeSpot.hotspots.map((hs) => {
            const key = `${activeSpot.id}:${hs.to}`;
            return (
              <button
                key={key}
                ref={(el) => {
                  if (el) hotspotElsRef.current.set(key, el);
                  else hotspotElsRef.current.delete(key);
                }}
                type="button"
                className="pano-hotspot"
                style={{ opacity: 0, pointerEvents: 'none' }}
                onClick={(e) => {
                  e.stopPropagation();
                  goToSpot(hs.to, { viaHotspot: hs });
                }}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={`Walk to ${hs.label}`}
              >
                <span className="pano-hotspot-ring" aria-hidden="true" />
                <span className="pano-hotspot-label">{hs.label}</span>
              </button>
            );
          })}
        </div>

        {status === 'loading' ? <span className="pano-status">Loading view</span> : null}
        {status === 'error' ? <span className="pano-status">Unable to load view</span> : null}
        {status === 'fallback' ? (
          <img src={activeSpot.src} alt={`${activeSpot.label} 360 degree panorama`} className="pano-fallback" />
        ) : null}
      </div>

      {/* Minimal top controls: Home & jump straight into live 3D Walk mode */}
      <div className="pano-top-bar">
        {onGoHome ? (
          <button
            type="button"
            className="pano-top-btn"
            onClick={() => {
              stopTour();
              onGoHome();
            }}
            aria-label="Back to home"
            title="Home"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
            </svg>
            <span>Home</span>
          </button>
        ) : (
          <span />
        )}

        {onEnter3D ? (
          <button
            type="button"
            className="pano-top-btn is-accent"
            onClick={() => {
              stopTour();
              onEnter3D(spotIdRef.current);
            }}
            aria-label={`Walk in 3D inside ${activeSpot.label}`}
            title="Switch to 3D Walk Mode"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="13" cy="5" r="2" />
              <path d="m10 21 1.6-6.2L9.5 12l2.5-3 3.2 2.4L18 12" />
              <path d="m15 21-1.5-5" />
            </svg>
            <span>3D Walk</span>
          </button>
        ) : null}
      </div>

      {/* Subtle hairline tour progress bar */}
      <div className={`pano-tour-progress${tourOn ? ' is-active' : ''}`} aria-hidden="true">
        <div ref={progressBarRef} className="pano-tour-progress-fill" />
      </div>

      <div className="pano-bar">
        <div className="pano-spots" role="tablist" aria-label="360 degree viewpoints">
          {PANO_SPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              role="tab"
              aria-selected={spot.id === spotId}
              className={`pano-spot-btn${spot.id === spotId ? ' active' : ''}`}
              onClick={() => {
                const via = activeSpot.hotspots.find((h) => h.to === spot.id) || null;
                goToSpot(spot.id, { viaHotspot: via });
              }}
            >
              {spot.label}
            </button>
          ))}
        </div>

        <div className="pano-bar-actions">
          <button
            type="button"
            className={`pano-tour-btn${tourOn ? ' is-playing' : ''}`}
            onClick={toggleTour}
            aria-pressed={tourOn}
          >
            {tourOn ? 'Pause' : 'Tour'}
          </button>
          <button
            type="button"
            className="pano-close"
            onClick={() => {
              stopTour();
              onClose?.();
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
