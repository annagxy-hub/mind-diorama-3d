import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { playCinemaBurstSound } from '../utils/soundEffects';

/**
 * Exact 1-to-1 optical port of AnnaRealm's home-orbit.js Naked-Eye 3D Breakout:
 * - Pure white studio outer stage (#f7f8f7) surrounding a recessed obsidian cosmic window (#020609)
 * - Photorealistic NASA Sun at center + 14 varying-size photorealistic NASA planets orbiting inside the black window
 * - Click ANY planet or the Sun -> 2-Wave 3D Camera-Lens Breakout!
 *   Planets smash OUT past the black window onto the white border, casting real soft drop shadows onto the white stage!
 * - Smoothly hands off to the interactive MindDiorama 3D Solar System right after the breakout finishes.
 */

const cleanCanvasCache = new Map();

function loadCleanPlanetCanvas(url, onReady) {
  if (cleanCanvasCache.has(url)) {
    onReady(cleanCanvasCache.get(url));
    return;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, size, size);
    const imgData = ctx.getImageData(0, 0, size, size);
    const d = imgData.data;

    // Edge flood-fill from borders so only outer pure-black space becomes transparent
    const visited = new Uint8Array(size * size);
    const queue = new Int32Array(size * size);
    let head = 0;
    let tail = 0;
    const trySeed = (x, y) => {
      const idx = y * size + x;
      if (visited[idx]) return;
      const p = idx * 4;
      if (Math.max(d[p], d[p + 1], d[p + 2]) < 28) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };
    for (let x = 0; x < size; x++) {
      trySeed(x, 0);
      trySeed(x, size - 1);
    }
    for (let y = 0; y < size; y++) {
      trySeed(0, y);
      trySeed(size - 1, y);
    }
    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % size;
      const cy = (cur - cx) / size;
      const p = cur * 4;
      const lum = Math.max(d[p], d[p + 1], d[p + 2]);
      d[p + 3] = lum < 14 ? 0 : Math.floor(((lum - 14) / 18) * 170);
      if (cx > 0) trySeed(cx - 1, cy);
      if (cx < size - 1) trySeed(cx + 1, cy);
      if (cy > 0) trySeed(cx, cy - 1);
      if (cy < size - 1) trySeed(cx, cy + 1);
    }
    ctx.putImageData(imgData, 0, 0);

    cleanCanvasCache.set(url, c);
    onReady(c);
  };
  img.src = url;
}

export default function NakedEyeSolarOpening({ lang, soundEnabled, onEnterApp }) {
  const stageCanvasRef = useRef(null);
  const shadowCanvasRef = useRef(null);
  const glCanvasRef = useRef(null);
  const soundRef = useRef(soundEnabled);
  const onEnterRef = useRef(onEnterApp);

  useEffect(() => {
    soundRef.current = soundEnabled;
    onEnterRef.current = onEnterApp;
  }, [soundEnabled, onEnterApp]);

  useEffect(() => {
    const bgCanvas = stageCanvasRef.current;
    const shadowCanvas = shadowCanvasRef.current;
    const glCanvas = glCanvasRef.current;
    if (!bgCanvas || !shadowCanvas || !glCanvas) return;

    const ctx = bgCanvas.getContext('2d');
    const sctx = shadowCanvas.getContext('2d');

    const renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const CAM_Z = 11.5;
    const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 60);
    camera.position.set(0, 0, CAM_Z);

    // Invisible depth-mask sphere matching the center Sun so orbiting back planets pass cleanly BEHIND the Sun!
    const sphereMask = new THREE.Mesh(
      new THREE.SphereGeometry(1, 36, 36),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true })
    );
    sphereMask.renderOrder = -10000;
    scene.add(sphereMask);

    // Load photorealistic Sun for the 2D backdrop
    let sunCanvas = null;
    loadCleanPlanetCanvas('/planets/sun.jpg', (canvas) => {
      sunCanvas = canvas;
    });

    const planeGeo = new THREE.PlaneGeometry(1.0, 1.0);
    const meshBindings = new Map();
    const loadedTextures = new Map();
    const createdTextures = [];

    function makeTextureFromCanvas(canvas) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      createdTextures.push(tex);
      return tex;
    }

    // Build photorealistic sprites for the remaining 4 planets (Mercury, Venus, Uranus with ring, Neptune)
    // directly from high-res procedural NASA-style shaded renders on transparent canvas!
    function createStyledPlanetTexture(kind) {
      const key = `styled_${kind}`;
      if (loadedTextures.has(key)) return loadedTextures.get(key);
      if (cleanCanvasCache.has(key)) {
        const tex = makeTextureFromCanvas(cleanCanvasCache.get(key));
        loadedTextures.set(key, tex);
        return tex;
      }
      const size = 512;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const cx = size / 2;
      const cy = size / 2;
      const r = kind === 'uranus' ? 130 : 175;

      // Delicate translucent ice ring behind Uranus
      if (kind === 'uranus') {
        g.save();
        g.translate(cx, cy);
        g.rotate(1.15);
        g.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        g.lineWidth = 10;
        g.beginPath();
        g.ellipse(0, 0, 215, 58, 0, Math.PI, Math.PI * 2);
        g.stroke();
        g.restore();
      }

      // Main spherical planet body with realistic 3D sun-side lighting + dark limb shading
      g.save();
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.clip();

      const grad = g.createRadialGradient(cx - r * 0.36, cy - r * 0.32, r * 0.08, cx, cy, r * 1.15);
      if (kind === 'mercury') {
        grad.addColorStop(0, '#e2e8f0');
        grad.addColorStop(0.55, '#94a3b8');
        grad.addColorStop(1, '#1e293b');
      } else if (kind === 'venus') {
        grad.addColorStop(0, '#fef3c7');
        grad.addColorStop(0.5, '#f59e0b');
        grad.addColorStop(0.85, '#92400e');
        grad.addColorStop(1, '#291205');
      } else if (kind === 'uranus') {
        grad.addColorStop(0, '#cffafe');
        grad.addColorStop(0.55, '#38bdf8');
        grad.addColorStop(0.88, '#0369a1');
        grad.addColorStop(1, '#082f49');
      } else {
        // Neptune deep cobalt sapphire with bright methane storm streaks
        grad.addColorStop(0, '#93c5fd');
        grad.addColorStop(0.45, '#2563eb');
        grad.addColorStop(0.82, '#1e3a8a');
        grad.addColorStop(1, '#0b1538');
      }
      g.fillStyle = grad;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Subtle atmospheric bands or craters for photographic realism
      if (kind === 'mercury') {
        for (let i = 0; i < 42; i++) {
          const sx = cx + Math.sin(i * 19.3) * r * 0.78;
          const sy = cy + Math.cos(i * 27.1) * r * 0.78;
          const cr = 5 + (i % 5) * 4.5;
          g.fillStyle = 'rgba(15, 23, 42, 0.28)';
          g.beginPath();
          g.arc(sx, sy, cr, 0, Math.PI * 2);
          g.fill();
        }
      } else {
        for (let i = 0; i < 14; i++) {
          const y = cy - r + (i / 14) * r * 2;
          g.fillStyle = kind === 'venus' ? 'rgba(255, 247, 214, 0.14)' : 'rgba(224, 242, 254, 0.16)';
          g.fillRect(cx - r, y, r * 2, 10 + (i % 3) * 6);
        }
      }
      g.restore();

      // Front half of Uranus's translucent ice ring
      if (kind === 'uranus') {
        g.save();
        g.translate(cx, cy);
        g.rotate(1.15);
        g.strokeStyle = 'rgba(224, 242, 254, 0.75)';
        g.lineWidth = 10;
        g.beginPath();
        g.ellipse(0, 0, 215, 58, 0, 0, Math.PI);
        g.stroke();
        g.restore();
      }

      cleanCanvasCache.set(key, c);
      const tex = makeTextureFromCanvas(c);
      loadedTextures.set(key, tex);
      return tex;
    }

    function createPlanetPlane(spec) {
      if (spec.styled) {
        const tex = createStyledPlanetTexture(spec.styled);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 1,
          alphaTest: 0.015,
          depthTest: true,
          depthWrite: false,
          toneMapped: false,
          side: THREE.DoubleSide,
        });
        return new THREE.Mesh(planeGeo, mat);
      }
      const url = spec.url;
      if (!loadedTextures.has(url) && cleanCanvasCache.has(url)) {
        loadedTextures.set(url, makeTextureFromCanvas(cleanCanvasCache.get(url)));
      }
      const existingTex = loadedTextures.get(url) || null;
      const mat = new THREE.MeshBasicMaterial({
        map: existingTex,
        transparent: true,
        opacity: existingTex ? 1 : 0,
        alphaTest: 0.015,
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      });
      if (!existingTex) {
        if (!meshBindings.has(url)) {
          meshBindings.set(url, [mat]);
          loadCleanPlanetCanvas(url, (canvas) => {
            const tex = loadedTextures.get(url) || makeTextureFromCanvas(canvas);
            loadedTextures.set(url, tex);
            (meshBindings.get(url) || []).forEach((m) => {
              m.map = tex;
              m.opacity = 1;
              m.needsUpdate = true;
            });
          });
        } else {
          meshBindings.get(url).push(mat);
        }
      }
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.visible = Boolean(existingTex);
      return mesh;
    }

    // ALL 8 SOLAR SYSTEM PLANETS + MOON + ROCKY PLANETOIDS ON DIFFERENT 3D ORBITS, TILTS, SPEEDS & SIZES!
    const RING_PLANETS = [
      { styled: 'mercury', scale: 0.46, rMult: 0.62, tiltX: 0.48, tiltZ: -0.22, speed: 0.34, phase: 0.2 },
      { styled: 'venus',   scale: 0.72, rMult: 0.74, tiltX: 0.26, tiltZ: -0.40, speed: 0.26, phase: 1.5 },
      { url: '/planets/earth.jpg',   scale: 0.94, rMult: 0.88, tiltX: 0.38, tiltZ: -0.28, speed: 0.21, phase: 2.7 },
      { url: '/planets/moon.jpg',    scale: 0.40, rMult: 0.95, tiltX: 0.52, tiltZ: -0.15, speed: 0.29, phase: 3.1 },
      { url: '/planets/mars.jpg',    scale: 0.68, rMult: 1.02, tiltX: 0.22, tiltZ: -0.46, speed: 0.18, phase: 4.1 },
      { url: '/planets/jupiter.jpg', scale: 1.44, rMult: 1.12, tiltX: 0.42, tiltZ: -0.26, speed: 0.13, phase: 5.2 },
      { url: '/planets/saturn.jpg',  scale: 1.56, rMult: 1.20, tiltX: 0.30, tiltZ: -0.36, speed: 0.11, phase: 0.9 },
      { styled: 'uranus',  scale: 1.05, rMult: 1.06, tiltX: -0.34, tiltZ: 0.28, speed: 0.14, phase: 3.6 },
      { styled: 'neptune', scale: 0.96, rMult: 1.16, tiltX: 0.50, tiltZ: -0.18, speed: 0.10, phase: 2.0 },
      { url: '/planets/moon.jpg',    scale: 0.36, rMult: 0.68, tiltX: -0.42, tiltZ: 0.32, speed: 0.31, phase: 4.9 },
      { url: '/planets/mars.jpg',    scale: 0.54, rMult: 0.82, tiltX: -0.25, tiltZ: 0.20, speed: 0.23, phase: 5.9 },
      { styled: 'mercury', scale: 0.38, rMult: 1.10, tiltX: 0.18, tiltZ: 0.35, speed: 0.19, phase: 1.1 },
    ];
    const RING_ORDER = [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11];
    const RING_RANK = new Array(RING_PLANETS.length).fill(0);
    RING_ORDER.forEach((idx, r) => { RING_RANK[idx] = r; });

    const ringItems = RING_PLANETS.map((spec, i) => {
      const mesh = createPlanetPlane(spec);
      scene.add(mesh);
      return {
        ...spec,
        mesh,
        spinZ: (i % 2 ? 1 : -1) * (0.75 + (i % 3) * 0.22),
        bankX: (i % 2 ? 1 : -1) * 0.18,
        bankY: (i % 3 ? -1 : 1) * 0.22,
        launchPos: null,
        launchRotZ: 0,
        targetXY: null,
      };
    });

    // WAVE 2: 6 Giant Showstopper Planets (Saturn, Earth, Jupiter, Uranus, Mars, Neptune) smashing past the white border!
    const WAVE2_SPECS = [
      { url: '/planets/saturn.jpg',  delay: 0.28, dur: 0.74, sx: -0.82, sy: -0.26, tx: -0.54, ty: -0.36, scale: 2.35 },
      { url: '/planets/earth.jpg',   delay: 0.34, dur: 0.74, sx:  0.86, sy: -0.24, tx:  0.56, ty: -0.32, scale: 2.05 },
      { url: '/planets/jupiter.jpg', delay: 0.42, dur: 0.72, sx: -0.58, sy: -0.48, tx: -0.40, ty: -0.44, scale: 2.25 },
      { styled: 'uranus',            delay: 0.48, dur: 0.72, sx:  0.60, sy: -0.46, tx:  0.42, ty: -0.42, scale: 1.98 },
      { url: '/planets/mars.jpg',    delay: 0.55, dur: 0.72, sx: -0.94, sy:  0.22, tx: -0.60, ty:  0.12, scale: 1.80 },
      { styled: 'neptune',           delay: 0.61, dur: 0.72, sx:  0.90, sy:  0.34, tx:  0.58, ty:  0.22, scale: 1.92 },
    ];
    const wave2Items = WAVE2_SPECS.map((spec, idx) => {
      const mesh = createPlanetPlane(spec);
      mesh.visible = false;
      scene.add(mesh);
      return {
        ...spec,
        mesh,
        spinZ: (idx % 2 ? 1 : -1) * 0.75,
        bankX: (idx % 2 ? -1 : 1) * 0.18,
        bankY: (idx % 2 ? 1 : -1) * 0.22,
      };
    });

    // Twinkling stars inside the black cosmic window
    const stars = Array.from({ length: 85 }, (_, idx) => {
      const s1 = Math.sin(idx * 127.1 + 311.7) * 43758.5453;
      const s2 = Math.sin(idx * 269.5 + 183.3) * 43758.5453;
      const s3 = Math.sin(idx * 419.2 + 71.9) * 43758.5453;
      return {
        nx: s1 - Math.floor(s1),
        ny: s2 - Math.floor(s2),
        r: 0.65 + (s3 - Math.floor(s3)) * 1.35,
        phase: idx * 0.73,
        speed: 0.8 + (idx % 5) * 0.3,
        gold: idx % 4 === 0,
      };
    });

    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let t = 0;
    let last = performance.now();
    let phase = 'orbit'; // 'orbit' -> 'burst' -> 'done'
    let burstElapsed = 0;
    let revealProgress = 0;

    const WAVE1_STAGGER = 0.028;
    const WAVE1_DUR = 0.68;
    const TOTAL_BURST = 1.52;

    function resize() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      bgCanvas.width = Math.round(vw * d);
      bgCanvas.height = Math.round(vh * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);

      shadowCanvas.width = Math.round(vw * d);
      shadowCanvas.height = Math.round(vh * d);
      sctx.setTransform(d, 0, 0, d, 0, 0);

      renderer.setPixelRatio(d);
      renderer.setSize(vw, vh, false);
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    function getStageGeometry() {
      const mobile = vw < 640;
      const frameW = Math.round(mobile ? vw * 0.90 : Math.min(vw * 0.84, 1100));
      const frameH = Math.round(vh * (mobile ? 0.70 : 0.74));
      const frameX = Math.round((vw - frameW) / 2);
      const frameY = Math.round((vh - frameH) / 2) - 8;
      const frame = { x: frameX, y: frameY, width: frameW, height: frameH };
      const cx = frame.x + frame.width * 0.5;
      const cy = frame.y + frame.height * 0.5;
      const rx = Math.min(frame.width * 0.34, frame.height * 0.45);
      const R = rx * 0.56;
      return { frame, cx, cy, rx, R, mobile };
    }

    const triggerBreakout = () => {
      if (phase !== 'orbit') return;
      phase = 'burst';
      burstElapsed = 0;
      revealProgress = 0;
      ringItems.forEach((it) => { it.launchPos = null; });
      wave2Items.forEach((it) => { it.mesh.visible = false; });
      if (soundRef.current) playCinemaBurstSound();
    };

    bgCanvas.addEventListener('click', triggerBreakout);

    const tmpVec = new THREE.Vector3();
    function drawProjectedShadow(mesh, worldRadius, frame) {
      tmpVec.copy(mesh.position).project(camera);
      const sx = (tmpVec.x * 0.5 + 0.5) * vw;
      const sy = (-tmpVec.y * 0.5 + 0.5) * vh;
      const dist = Math.max(0.6, CAM_Z - mesh.position.z);
      const approxPx = (worldRadius * vh) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * dist);

      const outside =
        sy + approxPx * 0.35 > frame.y + frame.height ||
        sy - approxPx * 0.35 < frame.y ||
        sx - approxPx * 0.3 < frame.x ||
        sx + approxPx * 0.3 > frame.x + frame.width;
      if (!outside || approxPx < 20 || mesh.position.z < 0.2) return;

      const lift = clamp(mesh.position.z * 5.2, 10, 58);
      const alpha = clamp(0.10 + (mesh.position.z / CAM_Z) * 0.18, 0.10, 0.25);
      const cxSh = sx + lift * 0.35;
      const cySh = sy + approxPx * 0.35 > frame.y + frame.height
        ? Math.max(frame.y + frame.height + 12, sy + approxPx * 0.44)
        : sy + lift * 0.6;
      const radX = approxPx * 0.68;
      const radY = approxPx * 0.20;

      sctx.save();
      sctx.translate(cxSh, cySh);
      sctx.scale(1, radY / Math.max(1, radX));
      const grad = sctx.createRadialGradient(0, 0, 0, 0, 0, radX);
      grad.addColorStop(0, `rgba(15, 28, 46, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(15, 28, 46, ${(alpha * 0.42).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(15, 28, 46, 0)');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(0, 0, radX, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();
    }

    let rafId = null;
    function draw(ms) {
      rafId = requestAnimationFrame(draw);
      const dt = Math.min((ms - last) / 1000, 0.05) || 0;
      last = ms;
      t += dt;

      let impactFlash = 0;
      let wave2Flash = 0;
      let sphereZoom = 0;
      let shakeX = 0;
      let shakeY = 0;

      if (phase === 'burst') {
        burstElapsed += dt;
        if (burstElapsed < 0.36) impactFlash = Math.sin((burstElapsed / 0.36) * Math.PI);
        if (burstElapsed >= 0.34 && burstElapsed < 0.78) {
          wave2Flash = Math.sin(((burstElapsed - 0.34) / 0.44) * Math.PI);
        }
        const j1 = burstElapsed >= 0.02 && burstElapsed < 0.24 ? 1 - (burstElapsed - 0.02) / 0.22 : 0;
        const j2 = burstElapsed >= 0.36 && burstElapsed < 0.58 ? (1 - (burstElapsed - 0.36) / 0.22) * 0.75 : 0;
        const jolt = Math.max(j1, j2);
        if (jolt > 0) {
          shakeX = Math.sin(burstElapsed * 92) * 4.5 * jolt;
          shakeY = Math.cos(burstElapsed * 78) * 3.4 * jolt;
        }
        const pushU = clamp((burstElapsed - 0.06) / 1.15, 0, 1);
        sphereZoom = Math.sin(pushU * Math.PI) * 0.1 + easeOutCubic(pushU) * 0.28;
        revealProgress = clamp((burstElapsed - 0.32) / 1.05, 0, 1);

        if (burstElapsed >= TOTAL_BURST) {
          phase = 'done';
          onEnterRef.current?.();
          return;
        }
      }

      const totalGlow = Math.min(1, impactFlash * 0.85 + wave2Flash * 0.9);
      const { frame, cx, cy, rx, R, mobile } = getStageGeometry();
      const revEased = easeInOutSine(revealProgress);

      // 1. PURE WHITE STUDIO OUTER STAGE (#f7f8f7) + RECESSED DEEP BLACK COSMIC WINDOW (#020609)
      ctx.fillStyle = '#f7f8f7';
      ctx.fillRect(0, 0, vw, vh);

      // Soft bottom shadow under the black window
      const frameGrad = ctx.createLinearGradient(0, frame.y + frame.height, 0, frame.y + frame.height + 26);
      frameGrad.addColorStop(0, 'rgba(15, 28, 46, 0.20)');
      frameGrad.addColorStop(1, 'rgba(15, 28, 46, 0)');
      ctx.fillStyle = frameGrad;
      ctx.fillRect(frame.x + 10, frame.y + frame.height, frame.width - 20, 26);

      ctx.fillStyle = '#020609';
      ctx.fillRect(frame.x, frame.y, frame.width, frame.height);

      ctx.save();
      ctx.beginPath();
      ctx.rect(frame.x, frame.y, frame.width, frame.height);
      ctx.clip();

      const scx = cx + shakeX;
      const scy = cy + shakeY;

      const bg = ctx.createRadialGradient(scx, scy, 0, scx, scy, Math.max(frame.width * 0.65, frame.height * 0.95));
      bg.addColorStop(
        0,
        totalGlow > 0.05
          ? `rgba(${Math.round(28 + totalGlow * 65)}, ${Math.round(42 + totalGlow * 65)}, ${Math.round(68 + totalGlow * 90)}, 1)`
          : '#101d32'
      );
      bg.addColorStop(0.45, '#050a14');
      bg.addColorStop(1, '#000205');
      ctx.fillStyle = bg;
      ctx.fillRect(frame.x, frame.y, frame.width, frame.height);

      // Twinkling stars inside the black window
      const starScale = 1 + sphereZoom * 0.45;
      for (let si = 0; si < stars.length; si++) {
        const s = stars[si];
        const sx = scx + (s.nx - 0.5) * frame.width * starScale;
        const sy = scy + (s.ny - 0.5) * frame.height * starScale;
        const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = s.gold
          ? `rgba(253, 230, 138, ${alpha.toFixed(3)})`
          : `rgba(206, 240, 255, ${alpha.toFixed(3)})`;
        const dStar = s.r * 1.8;
        ctx.fillRect(sx - dStar * 0.5, sy - dStar * 0.5, dStar, dStar);
      }

      // Warm glowing solar halo
      const halo = ctx.createRadialGradient(scx, scy, R * 0.3, scx, scy, R * (2.2 + totalGlow * 0.7));
      halo.addColorStop(0, `rgba(251, 146, 60, ${(0.34 + totalGlow * 0.38).toFixed(3)})`);
      halo.addColorStop(0.55, `rgba(217, 119, 6, ${(0.12 + totalGlow * 0.14).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(frame.x, frame.y, frame.width, frame.height);

      // Photorealistic blazing Sun at center!
      const sphereScale = 1 + sphereZoom;
      if (sunCanvas) {
        const spSize = R * 2.35 * sphereScale;
        ctx.save();
        ctx.translate(scx, scy);
        ctx.rotate(t * 0.04);
        ctx.drawImage(sunCanvas, -spSize / 2, -spSize / 2, spSize, spSize);
        ctx.restore();
      }

      // Crisp metallic MINDDIORAMA wordmark over the Sun
      const zoomTogether = 1 + revEased * 0.38;
      ctx.save();
      ctx.translate(scx, scy);
      ctx.scale(zoomTogether, zoomTogether);
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.round(rx * 0.34)}px 'Space Grotesk', sans-serif`;
      ctx.shadowColor = totalGlow > 0.1 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 16 + totalGlow * 20;
      ctx.fillStyle = '#ffffff';
      ctx.fillText('MINDDIORAMA', 0, rx * 0.08);
      ctx.font = `500 ${mobile ? 12 : 15}px 'Inter', sans-serif`;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
      ctx.fillText(
        lang === 'zh' ? '點擊任意星球 · 破框綻放 3D 太陽系' : 'Click any planet · Break out into 3D Space',
        0,
        rx * 0.27
      );
      ctx.restore();

      ctx.restore(); // end black frame clip

      // 2. THREE.JS UNCLIPPED FULL-VIEWPORT 3D BREAKOUT LAYER (z-index 90, ABOVE THE WHITE STAGE!)
      if (phase === 'burst') {
        shadowCanvas.style.display = 'block';
        sctx.clearRect(0, 0, vw, vh);
      } else {
        shadowCanvas.style.display = 'none';
      }

      camera.setViewOffset(vw, vh, vw * 0.5 - scx, vh * 0.5 - scy, vw, vh);
      const visibleH0 = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * CAM_Z;
      const pxPerUnit = vh / visibleH0;
      const worldRx = rx / pxPerUnit;
      const worldSphereR = (R * 1.0 * sphereScale) / pxPerUnit;

      sphereMask.scale.set(worldSphereR, worldSphereR, worldSphereR * 0.22);
      sphereMask.visible = true;

      const planetUnitScale = worldRx * 0.32;

      if (phase === 'orbit') {
        for (const it of ringItems) {
          if (!it.mesh.material.map) {
            it.mesh.visible = false;
            continue;
          }
          it.mesh.visible = true;
          const a = it.phase + t * it.speed;
          const r = worldRx * it.rMult;
          const x0 = Math.cos(a) * r;
          const z0 = Math.sin(a) * r;
          const y1 = -z0 * Math.sin(it.tiltX);
          const z1 = z0 * Math.cos(it.tiltX);
          const fx = x0 * Math.cos(it.tiltZ) - y1 * Math.sin(it.tiltZ);
          const fy = x0 * Math.sin(it.tiltZ) + y1 * Math.cos(it.tiltZ);

          it.mesh.position.set(fx, fy, z1);
          it.mesh.rotation.set(0, 0, a * 0.12);
          it.mesh.scale.setScalar(it.scale * planetUnitScale);
          it.mesh.renderOrder = Math.round((z1 + 20) * 100);
        }
      } else if (phase === 'burst') {
        // WAVE 1: All 12 multi-orbit planets detach & ROCKET STRAIGHT PAST THE CAMERA LENS!
        for (let i = 0; i < ringItems.length; i++) {
          const it = ringItems[i];
          if (!it.mesh.material.map) {
            it.mesh.visible = false;
            continue;
          }
          const launchTime = 0.02 + RING_RANK[i] * WAVE1_STAGGER;
          if (burstElapsed < launchTime) {
            it.mesh.visible = true;
            const a = it.phase + t * it.speed;
            const r = worldRx * it.rMult;
            const x0 = Math.cos(a) * r;
            const z0 = Math.sin(a) * r;
            const y1 = -z0 * Math.sin(it.tiltX);
            const z1 = z0 * Math.cos(it.tiltX);
            it.mesh.position.set(
              x0 * Math.cos(it.tiltZ) - y1 * Math.sin(it.tiltZ),
              x0 * Math.sin(it.tiltZ) + y1 * Math.cos(it.tiltZ),
              z1
            );
            it.mesh.scale.setScalar(it.scale * planetUnitScale);
          } else {
            if (!it.launchPos) {
              it.launchPos = it.mesh.position.clone();
              it.launchRotZ = it.mesh.rotation.z;
              it.targetXY = {
                x: it.launchPos.x * 0.44,
                y: it.launchPos.y * 0.44 - worldRx * 0.14,
              };
            }
            const u = (burstElapsed - launchTime) / WAVE1_DUR;
            if (u >= 1) {
              it.mesh.visible = false;
            } else {
              it.mesh.visible = true;
              const zEase = Math.pow(u, 1.65);
              const xyEase = Math.pow(u, 1.15);
              const px = it.launchPos.x + (it.targetXY.x - it.launchPos.x) * xyEase;
              const py = it.launchPos.y + (it.targetXY.y - it.launchPos.y) * xyEase;
              const pz = it.launchPos.z + (CAM_Z + 1.2 - it.launchPos.z) * zEase;
              it.mesh.position.set(px, py, pz);
              it.mesh.rotation.set(
                Math.sin(u * Math.PI) * it.bankX,
                Math.sin(u * Math.PI) * it.bankY,
                it.launchRotZ + u * it.spinZ
              );
              const sc = it.scale * planetUnitScale * (1 + u * 1.15);
              it.mesh.scale.setScalar(sc);
              it.mesh.renderOrder = Math.round((pz + 20) * 100);
              it.mesh.material.opacity = u > 0.90 ? (1 - u) / 0.10 : 1;
              drawProjectedShadow(it.mesh, sc * 0.5, frame);
            }
          }
        }

        // WAVE 2: 6 Giant Showstopper Planets slamming OUT over the white border with cast shadows!
        for (const w2 of wave2Items) {
          if (!w2.mesh.material.map) {
            w2.mesh.visible = false;
            continue;
          }
          const u = (burstElapsed - w2.delay) / w2.dur;
          if (u <= 0 || u >= 1) {
            w2.mesh.visible = false;
          } else {
            w2.mesh.visible = true;
            const zEase = Math.pow(u, 1.58);
            const xyEase = Math.pow(u, 1.1);
            const startX = w2.sx * worldRx;
            const startY = w2.sy * worldRx;
            const endX = w2.tx * worldRx;
            const endY = w2.ty * worldRx;
            const px = startX + (endX - startX) * xyEase;
            const py = startY + (endY - startY) * xyEase;
            const pz = -1.0 + (CAM_Z + 1.3 - -1.0) * zEase;
            w2.mesh.position.set(px, py, pz);
            w2.mesh.rotation.set(
              Math.sin(u * Math.PI) * w2.bankX,
              Math.sin(u * Math.PI) * w2.bankY,
              u * w2.spinZ
            );
            const sc = w2.scale * planetUnitScale * (1 + u * 1.1);
            w2.mesh.scale.setScalar(sc);
            w2.mesh.renderOrder = Math.round((pz + 20) * 100);
            w2.mesh.material.opacity = u > 0.90 ? (1 - u) / 0.10 : 1;
            drawProjectedShadow(w2.mesh, sc * 0.52, frame);
          }
        }
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      bgCanvas.removeEventListener('click', triggerBreakout);
      createdTextures.forEach((tex) => tex.dispose());
      planeGeo.dispose();
      renderer.dispose();
    };
  }, [lang]);

  return (
    <div className="opening-white-stage">
      <canvas ref={stageCanvasRef} className="opening-bg-canvas" />
      <canvas ref={shadowCanvasRef} className="opening-shadow-canvas" />
      <canvas ref={glCanvasRef} className="opening-gl-canvas" />
      <div className="opening-bottom-caption">
        {lang === 'zh'
          ? '點擊畫面中任意一顆星球，體驗裸眼 3D 破框衝出效果 ✦'
          : 'Tap any planet to launch the Naked-Eye 3D breakout ✦'}
      </div>
    </div>
  );
}
