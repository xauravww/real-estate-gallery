// Real CC0 foley & UI audio engine (Kenney Impact Sounds + UI Audio, 24 MP3 samples in public/audio/).
// Decodes once into Web Audio buffers on first interaction; zero lag, randomized per-surface playback.

const SURFACE_FILES = {
  grass: [
    '/audio/step_grass_0.mp3',
    '/audio/step_grass_1.mp3',
    '/audio/step_grass_2.mp3',
    '/audio/step_grass_3.mp3',
    '/audio/step_grass_4.mp3',
  ],
  wood: [
    '/audio/step_wood_0.mp3',
    '/audio/step_wood_1.mp3',
    '/audio/step_wood_2.mp3',
    '/audio/step_wood_3.mp3',
    '/audio/step_wood_4.mp3',
  ],
  stone: [
    '/audio/step_stone_0.mp3',
    '/audio/step_stone_1.mp3',
    '/audio/step_stone_2.mp3',
    '/audio/step_stone_3.mp3',
    '/audio/step_stone_4.mp3',
  ],
  carpet: [
    '/audio/step_carpet_0.mp3',
    '/audio/step_carpet_1.mp3',
    '/audio/step_carpet_2.mp3',
    '/audio/step_carpet_3.mp3',
    '/audio/step_carpet_4.mp3',
  ],
};

const UI_FILES = {
  phoneOpen: '/audio/ui_phone_open.mp3',
  phoneClose: '/audio/ui_phone_close.mp3',
  tap: '/audio/ui_tap.mp3',
  travel: '/audio/ui_travel.mp3',
};

export function createFootstepAudio() {
  let ctx = null;
  let muted = false;
  let preloadStarted = false;
  let footSide = 1;
  const buffers = new Map();
  const lastIndexBySurface = new Map();

  function getContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  async function loadBuffer(url) {
    if (buffers.has(url)) return buffers.get(url);
    const audio = getContext();
    if (!audio) return null;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await audio.decodeAudioData(arr);
      buffers.set(url, decoded);
      return decoded;
    } catch {
      return null;
    }
  }

  function preloadAll() {
    if (preloadStarted) return;
    preloadStarted = true;
    const allUrls = [
      ...Object.values(UI_FILES),
      ...Object.values(SURFACE_FILES).flat(),
    ];
    Promise.all(allUrls.map((u) => loadBuffer(u))).catch(() => {});
  }

  function unlock() {
    const audio = getContext();
    if (audio) preloadAll();
  }

  function playBuffer(url, { gain = 0.45, rate = 1.0, filterFreq = null, pan = 0 } = {}) {
    if (muted) return;
    const audio = getContext();
    if (!audio || audio.state !== 'running') return;
    const buf = buffers.get(url);
    if (!buf) {
      loadBuffer(url);
      return;
    }

    const src = audio.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;

    const g = audio.createGain();
    g.gain.value = gain;

    let tail = src;
    if (filterFreq) {
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      tail.connect(filter);
      tail = filter;
    }
    tail.connect(g);

    if (pan !== 0 && typeof audio.createStereoPanner === 'function') {
      const panner = audio.createStereoPanner();
      panner.pan.value = pan;
      g.connect(panner);
      panner.connect(audio.destination);
    } else {
      g.connect(audio.destination);
    }
    src.start();
  }

  function pickNonRepeating(surface) {
    const list = SURFACE_FILES[surface] || SURFACE_FILES.stone;
    const prev = lastIndexBySurface.get(surface) ?? -1;
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === prev) {
      idx = (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    }
    lastIndexBySurface.set(surface, idx);
    return list[idx];
  }

  function playStep(surface = 'stone', sprinting = false) {
    const url = pickNonRepeating(surface);
    footSide = -footSide;
    const baseGain =
      surface === 'grass' ? 0.28 : surface === 'wood' ? 0.14 : surface === 'carpet' ? 0.12 : 0.13;
    const gain = baseGain * (sprinting ? 1.15 : 0.88 + Math.random() * 0.12);
    const rate =
      surface === 'grass'
        ? (sprinting ? 1.05 : 0.96) + (Math.random() - 0.5) * 0.08
        : (sprinting ? 0.92 : 0.84) + (Math.random() - 0.5) * 0.06;
    const pan = footSide * 0.12;
    const filterFreq = surface === 'grass' ? null : surface === 'carpet' ? 650 : 1200;
    playBuffer(url, { gain, rate, filterFreq, pan });
  }

  function playLand(surface = 'stone') {
    const url = pickNonRepeating(surface);
    const gain = surface === 'grass' ? 0.38 : 0.22;
    const filterFreq = surface === 'grass' ? 900 : surface === 'carpet' ? 520 : 780;
    playBuffer(url, { gain, rate: 0.78, filterFreq });
  }

  function playPhoneCue(opening = true) {
    playBuffer(opening ? UI_FILES.phoneOpen : UI_FILES.phoneClose, {
      gain: 0.32,
      rate: opening ? 1.08 : 0.94,
    });
  }

  function playTap() {
    playBuffer(UI_FILES.tap, { gain: 0.28, rate: 1.02 + (Math.random() - 0.5) * 0.06 });
  }

  function playTravelCue() {
    playBuffer(UI_FILES.travel, { gain: 0.3, rate: 1.0 });
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
  }

  return {
    unlock,
    playStep,
    playLand,
    playPhoneCue,
    playTap,
    playTravelCue,
    setMuted,
    isMuted: () => muted,
    dispose() {
      buffers.clear();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
