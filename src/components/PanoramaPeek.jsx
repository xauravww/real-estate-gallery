import { useEffect, useRef, useState } from 'react';

const PANO_SPOTS = [
  { id: 'courtyard', label: 'Exterior', src: '/panos/exterior_hero_360.webp', startYaw: 0 },
  { id: 'living', label: 'Living', src: '/panos/living_360.webp', startYaw: 0 },
  { id: 'powder', label: 'Powder', src: '/panos/powder_360.webp', startYaw: 0 },
  { id: 'suite', label: 'Suite', src: '/panos/master_bedroom_360.webp', startYaw: 0 },
  { id: 'bathroom', label: 'Bath', src: '/panos/bathroom_360.webp', startYaw: 0 },
  { id: 'balcony', label: 'Balcony', src: '/panos/balcony_360.webp', startYaw: 0 },
  { id: 'rooftop', label: 'Rooftop', src: '/panos/rooftop_360.webp', startYaw: 0 },
];

export function PanoramaPeek({ open, onClose }) {
  const [spotId, setSpotId] = useState('courtyard');
  const [status, setStatus] = useState('loading');
  const canvasRef = useRef(null);
  const viewRef = useRef(null);
  const stateRef = useRef({
    yaw: 0,
    pit: 0,
    fov: 70,
    vy: 0,
    touched: false,
    down: null,
    pts: new Map(),
    gap: 0,
    t0: 0,
    readySrc: '',
  });
  const glRef = useRef(null);

  const activeSpot = PANO_SPOTS.find((s) => s.id === spotId) || PANO_SPOTS[0];

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      const s = stateRef.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
        return;
      }
      if (e.key === 'ArrowLeft') { e.preventDefault(); s.touched = true; s.yaw -= 0.12; }
      else if (e.key === 'ArrowRight') { e.preventDefault(); s.touched = true; s.yaw += 0.12; }
      else if (e.key === 'ArrowUp') { e.preventDefault(); s.touched = true; s.pit += 0.08; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); s.touched = true; s.pit -= 0.08; }
      else if (e.key === '+' || e.key === '=') { s.touched = true; s.fov = Math.max(32, s.fov - 6); }
      else if (e.key === '-') { s.touched = true; s.fov = Math.min(86, s.fov + 6); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
    const fsSource = useGradMipmaps
      ? `#extension GL_OES_standard_derivatives : enable
      #extension GL_EXT_shader_texture_lod : enable
      precision highp float;
      varying vec2 v;
      uniform sampler2D t;
      uniform vec2 k;
      uniform float y,p;
      void main(){
        vec3 d=normalize(vec3(v*k,1.));
        float c=cos(p),s=sin(p);
        d=vec3(d.x,d.y*c+d.z*s,d.z*c-d.y*s);
        float u=0.5+(atan(d.x,d.z)+y)/6.2831853;
        float vv=0.5-asin(clamp(d.y,-1.,1.))/3.1415927;
        // Wrap horizontal derivatives into [-0.5, 0.5] so the atan() seam never picks a coarse mipmap
        vec2 dx=vec2(dFdx(u),dFdx(vv));
        vec2 dy=vec2(dFdy(u),dFdy(vv));
        dx.x-=floor(dx.x+0.5);
        dy.x-=floor(dy.x+0.5);
        gl_FragColor=texture2DGradEXT(t,vec2(u,vv),dx,dy);
      }`
      : `precision highp float;
      varying vec2 v;
      uniform sampler2D t;
      uniform vec2 k;
      uniform float y,p;
      void main(){
        vec3 d=normalize(vec3(v*k,1.));
        float c=cos(p),s=sin(p);
        d=vec3(d.x,d.y*c+d.z*s,d.z*c-d.y*s);
        float u=0.5+(atan(d.x,d.z)+y)/6.2831853;
        float vv=0.5-asin(clamp(d.y,-1.,1.))/3.1415927;
        gl_FragColor=texture2D(t,vec2(u,vv));
      }`;
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);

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

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    // REPEAT horizontally so linear filtering blends seamlessly across u=0 <-> u=1
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const uK = gl.getUniformLocation(prog, 'k');
    const uY = gl.getUniformLocation(prog, 'y');
    const uP = gl.getUniformLocation(prog, 'p');
    glRef.current = { gl, tex, useGradMipmaps };

    let raf = 0;
    const render = () => {
      raf = window.requestAnimationFrame(render);
      const s = stateRef.current;
      if (!s.down) {
        s.yaw += s.vy;
        s.vy *= 0.94;
        if (!s.touched && !reduceMotion && s.readySrc) {
          s.yaw = s.baseYaw + 0.08 * Math.sin((performance.now() - s.t0) / 5600);
        }
      }
      const W = view.clientWidth;
      const H = view.clientHeight;
      if (!W || !H || !s.readySrc) return;
      const lim = Math.max(0, ((56 - s.fov / 2) * Math.PI) / 180);
      s.pit = Math.max(-lim, Math.min(lim, s.pit));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(W * dpr);
      const ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      const k = Math.tan((s.fov * Math.PI) / 360);
      gl.uniform2f(uK, (k * W) / H, k);
      gl.uniform1f(uY, s.yaw);
      gl.uniform1f(uP, s.pit);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    render();

    return () => {
      window.cancelAnimationFrame(raf);
      glRef.current = null;
      stateRef.current.readySrc = '';
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    const s = stateRef.current;
    s.baseYaw = activeSpot.startYaw;
    s.yaw = activeSpot.startYaw;
    s.pit = 0;
    s.vy = 0;
    s.fov = window.innerWidth < 640 ? 78 : 70;
    s.touched = false;
    s.t0 = performance.now();
    setStatus('loading');

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const ctx = glRef.current;
      if (!ctx) {
        setStatus('fallback');
        return;
      }
      const { gl, tex, useGradMipmaps } = ctx;
      const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      let source = img;
      if (img.width > maxSize) {
        const tmp = document.createElement('canvas');
        tmp.width = maxSize;
        tmp.height = maxSize / 2;
        tmp.getContext('2d').drawImage(img, 0, 0, tmp.width, tmp.height);
        source = tmp;
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      // Enable trilinear mipmaps ONLY when wrapped-gradient sampling is active (prevents seam spikes!)
      const isPot = (w) => (w & (w - 1)) === 0;
      if (useGradMipmaps && isPot(source.width) && isPot(source.height)) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      s.readySrc = activeSpot.src;
      s.t0 = performance.now();
      setStatus('ready');
    };
    img.onerror = () => {
      if (!cancelled) setStatus('error');
    };
    img.src = activeSpot.src;

    return () => {
      cancelled = true;
    };
  }, [open, activeSpot]);

  if (!open) return null;

  const span = (pts) => {
    const [a, b] = [...pts.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const handlePointerDown = (e) => {
    const s = stateRef.current;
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
      if (s.gap && g) s.fov = Math.max(32, Math.min(86, s.fov + (s.gap / g - 1) * s.fov));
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
    const s = stateRef.current;
    s.touched = true;
    s.fov = Math.max(32, Math.min(86, s.fov + Math.sign(e.deltaY) * 3));
  };

  return (
    <div className="pano-overlay" role="dialog" aria-modal="true" aria-label="360 degree villa view">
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
        {status === 'loading' ? <span className="pano-status">Loading view</span> : null}
        {status === 'error' ? <span className="pano-status">Unable to load view</span> : null}
        {status === 'fallback' ? (
          <img src={activeSpot.src} alt={`${activeSpot.label} 360 degree panorama`} className="pano-fallback" />
        ) : null}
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
              onClick={() => setSpotId(spot.id)}
            >
              {spot.label}
            </button>
          ))}
        </div>

        <button type="button" className="pano-close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
