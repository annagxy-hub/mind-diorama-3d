import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  getProceduralTexture,
  getBumpTexture,
  getRoughnessTexture,
  getCutawayStrataTexture,
  sampleTerrainElevation,
} from '../utils/proceduralTextures';

const photoTexCache = new Map();

/**
 * Loads a photorealistic NASA-style planet image on pure black background and
 * smoothly removes only the outer pitch-black backdrop (keeping dark craters/shadows intact!)
 * just like AnnaRealm's home-orbit.js HD crystal sprites!
 */
function loadPhotorealisticPlanetTexture(url, onReady) {
  if (photoTexCache.has(url)) {
    const cached = photoTexCache.get(url);
    if (onReady) onReady(cached);
    return cached;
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

    // Edge flood-fill from all 4 corners to remove ONLY outer black space (never punches holes inside dark lunar maria!)
    const visited = new Uint8Array(size * size);
    const queue = new Int32Array(size * size);
    let head = 0;
    let tail = 0;
    const trySeed = (x, y) => {
      const idx = y * size + x;
      if (visited[idx]) return;
      const p = idx * 4;
      if (Math.max(d[p], d[p + 1], d[p + 2]) < 26) {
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
      d[p + 3] = lum < 14 ? 0 : Math.floor(((lum - 14) / 18) * 180);

      if (cx > 0) trySeed(cx - 1, cy);
      if (cx < size - 1) trySeed(cx + 1, cy);
      if (cy > 0) trySeed(cx, cy - 1);
      if (cy < size - 1) trySeed(cx, cy + 1);
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    photoTexCache.set(url, tex);
    if (onReady) onReady(tex);
  };
  img.src = url;
  return null;
}

/**
 * Builds a high-contrast procedural HDRI studio/space environment map
 * so metallic liquid cores and glossy liquid oceans gleam with real 3D reflections!
 */
function buildSpaceEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#070d1d');

  // Bright overhead & side softbox light strips for rich metallic & water specular highlights
  const strip1 = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: '#fff7ed', side: THREE.DoubleSide })
  );
  strip1.position.set(10, 9, 10);
  strip1.lookAt(0, 0, 0);
  envScene.add(strip1);

  const strip2 = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 5),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide })
  );
  strip2.position.set(-12, 4, -8);
  strip2.lookAt(0, 0, 0);
  envScene.add(strip2);

  const strip3 = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 4),
    new THREE.MeshBasicMaterial({ color: '#fde68a', side: THREE.DoubleSide })
  );
  strip3.position.set(4, -10, 8);
  strip3.lookAt(0, 0, 0);
  envScene.add(strip3);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Live Animated GLSL Flowing Molten Lava Shader for planetary mantles!
 */
function createLiveMagmaMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
    },
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vPos;
      varying vec3 vViewDir;
      uniform float uTime;
      void main() {
        vPos = position;
        // Subtle 3D boiling magma surface undulation
        float wave = sin(position.x * 5.0 + uTime * 1.4) * cos(position.y * 5.0 - uTime * 1.1) * 0.022;
        vec3 displaced = position + normal * wave;
        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vPos;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform float uOpacity;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec3(0.0, uTime * 0.12, uTime * 0.08);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 p = vPos * 2.4;
        float n = fbm(p);
        float veins = smoothstep(0.38, 0.72, n);
        // Dark volcanic crust plates + blazing molten orange-gold lava cracks
        vec3 crust = vec3(0.18, 0.04, 0.02);
        vec3 lava = vec3(0.98, 0.32, 0.04);
        vec3 hotCore = vec3(1.0, 0.88, 0.35);
        vec3 col = mix(crust, lava, veins);
        col = mix(col, hotCore, smoothstep(0.68, 0.9, n));
        // 3D Fresnel volumetric rim glow
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
        col += vec3(1.0, 0.45, 0.1) * fresnel * 0.65;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

function applyTerrainDisplacement(geometry, textureType, amplitude) {
  if (textureType !== 'earth-surface' && textureType !== 'moon-surface') return;
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const uCoord = uv.getX(i);
    const vCoord = 1.0 - uv.getY(i);
    const elev = sampleTerrainElevation(uCoord, vCoord, textureType);
    if (elev > 0.01) {
      v.fromBufferAttribute(pos, i);
      const len = v.length();
      if (len > 0.0001) {
        v.multiplyScalar((len + elev * amplitude) / len);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

/**
 * Living 3D Orbital Solar System & Planet Explorer!
 * - Mode 1 (viewMode === 'orbit'): Full cinematic 3D orbital view —
 *   Glowing Sun, Earth (with sculpted 3D mountains + orbiting Moon + satellite),
 *   Mars (with orbiting Phobos), and Saturn (with tilted shimmering ice rings + orbiting Titan).
 *   Click ANY planet to smoothly fly the camera right up to it!
 * - Mode 2 (viewMode === 'focus'): Close-up living planet with its orbiting moons,
 *   plus an optional clean museum-grade 3D Cutaway Cross-Section toggle (NO forced wireframe box!).
 */
export default function PlanetCanvas3D({
  body,
  viewMode, // 'orbit' | 'focus'
  cutawayMode,
  selectedLayerId,
  onSelectBody,
  onSelectLayer,
  orbitPaused,
  solarExpanded,
  onTriggerBurst,
}) {
  const containerRef = useRef(null);
  const canvasHostRef = useRef(null);
  const shadowCanvasRef = useRef(null);
  const [hoveredInfo, setHoveredInfo] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [isSurgingUI, setIsSurgingUI] = useState(false);

  const stateRef = useRef({
    bodyId: body?.id || 'earth',
    viewMode,
    cutawayMode,
    selectedLayerId,
    orbitPaused,
    solarExpanded,
  });

  useEffect(() => {
    stateRef.current = {
      bodyId: body?.id || 'earth',
      viewMode,
      cutawayMode,
      selectedLayerId,
      orbitPaused,
      solarExpanded,
    };
  }, [body, viewMode, cutawayMode, selectedLayerId, orbitPaused, solarExpanded]);

  useEffect(() => {
    const container = containerRef.current;
    const host = canvasHostRef.current;
    if (!container || !host) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 240);
    camera.position.set(0, 10.5, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Real PBR Environment Map so liquid metal & glossy oceans reflect crisp highlights!
    scene.environment = buildSpaceEnvMap(renderer);
    const liveShaderMats = [];

    // Realistic Space Lighting (Sun point light at origin + soft space fill)
    const ambient = new THREE.AmbientLight('#94a3b8', 0.42);
    scene.add(ambient);

    const sunPointLight = new THREE.PointLight('#fff4d6', 3.4, 120, 0.35);
    sunPointLight.position.set(0, 0, 0);
    scene.add(sunPointLight);

    const keyDirLight = new THREE.DirectionalLight('#e0f2fe', 0.85);
    keyDirLight.position.set(14, 12, 18);
    scene.add(keyDirLight);

    // Rich Deep-Space 3D Starfield
    const starGeo = new THREE.BufferGeometry();
    const starCount = 1600;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 45 + Math.random() * 95;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#e2e8f0',
      size: 0.14,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // =========================================================
    // 1. LIVING 3D SOLAR SYSTEM (SUN + ORBITING PLANETS + MOONS)
    // =========================================================
    const solarGroup = new THREE.Group();
    scene.add(solarGroup);

    const pickablePlanets = [];

    // Glowing Sun at center (0, 0, 0) — Clickable to trigger the Naked-Eye 3D Crystal Cosmos Burst-Out!
    const sunGeo = new THREE.SphereGeometry(2.35, 48, 32);
    const sunMat = new THREE.MeshBasicMaterial({
      map: getProceduralTexture('magma', '#fbbf24'),
      color: '#fde68a',
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.userData = { isSunTrigger: true, label: '✨ 太陽系中心 · 點擊綻放 3D 宇宙！' };
    solarGroup.add(sunMesh);
    pickablePlanets.push(sunMesh);

    // Translucent Crystal Energy Shell around the Sun (dissolves outward on burst!)
    const crystalShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.05, 1),
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        emissive: '#38bdf8',
        emissiveIntensity: 0.25,
        roughness: 0.08,
        metalness: 0.15,
        transmission: 0.6,
        transparent: true,
        opacity: 0.34,
        wireframe: false,
        flatShading: true,
      })
    );
    crystalShell.userData = { isSunTrigger: true, label: '✨ 點擊太陽系水晶核心 · 綻放 3D 宇宙！' };
    solarGroup.add(crystalShell);
    pickablePlanets.push(crystalShell);

    // Soft Sun Corona Halo
    const coronaGeo = new THREE.SphereGeometry(2.85, 32, 24);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
    });
    solarGroup.add(new THREE.Mesh(coronaGeo, coronaMat));

    // Container for all bursting planets, orbits & 240 crystal asteroids!
    const cosmosBurstGroup = new THREE.Group();
    solarGroup.add(cosmosBurstGroup);

    // =========================================================
    // SIGNATURE 2-WAVE NAKED-EYE 3D PHOTOREALISTIC PLANET SURGE!
    // Uses REAL NASA-grade photorealistic planet images (NO fake plastic poly balls!)
    // =========================================================
    const surgeGroup = new THREE.Group();
    scene.add(surgeGroup);

    // Photorealistic Hero Blazing Sun Sprite at center of the Opening Stage!
    const photoSunMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      toneMapped: false,
      depthWrite: false,
    });
    loadPhotorealisticPlanetTexture('/planets/sun.jpg', (tex) => {
      photoSunMat.map = tex;
      photoSunMat.opacity = 1;
      photoSunMat.needsUpdate = true;
    });
    const photoSunSprite = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), photoSunMat);
    photoSunSprite.userData = { isSunTrigger: true, label: '✨ 太陽系中心 · 點擊破框綻放 3D 宇宙！' };
    surgeGroup.add(photoSunSprite);
    pickablePlanets.push(photoSunSprite);

    const PHOTO_PLANET_RING = [
      { url: '/planets/saturn.jpg', size: 2.15 },
      { url: '/planets/earth.jpg', size: 1.55 },
      { url: '/planets/jupiter.jpg', size: 1.85 },
      { url: '/planets/mars.jpg', size: 1.32 },
      { url: '/planets/moon.jpg', size: 1.18 },
      { url: '/planets/saturn.jpg', size: 1.95 },
      { url: '/planets/earth.jpg', size: 1.48 },
      { url: '/planets/jupiter.jpg', size: 1.72 },
      { url: '/planets/mars.jpg', size: 1.28 },
      { url: '/planets/moon.jpg', size: 1.15 },
      { url: '/planets/saturn.jpg', size: 1.88 },
      { url: '/planets/earth.jpg', size: 1.52 },
    ];
    const surgeRingOrder = [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11];
    const surgeRank = new Array(12).fill(0);
    surgeRingOrder.forEach((idx, r) => { surgeRank[idx] = r; });

    const wave1Bodies = PHOTO_PLANET_RING.map((spec, i) => {
      const mat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        toneMapped: false,
        alphaTest: 0.02,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      loadPhotorealisticPlanetTexture(spec.url, (tex) => {
        mat.map = tex;
        mat.opacity = 1;
        mat.needsUpdate = true;
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(spec.size, spec.size), mat);
      surgeGroup.add(mesh);
      return {
        mesh,
        mat,
        baseSize: spec.size,
        angleOffset: (i / 12) * Math.PI * 2,
        rank: surgeRank[i],
        launchPos: null,
        spinZ: (i % 2 ? 1 : -1) * (0.45 + (i % 3) * 0.18),
      };
    });

    // WAVE 2: 6 Giant Photorealistic Showstopper Planets slamming past the 4 corners!
    const wave2Specs = [
      { delay: 0.24, dur: 0.78, sx: -3.2, sy: -1.1, tx: -2.0, ty: -1.0, size: 2.8, url: '/planets/saturn.jpg' },
      { delay: 0.30, dur: 0.80, sx:  3.4, sy: -1.0, tx:  2.1, ty: -0.9, size: 2.35, url: '/planets/earth.jpg' },
      { delay: 0.38, dur: 0.76, sx: -2.5, sy: -2.0, tx: -1.6, ty: -1.6, size: 2.5, url: '/planets/jupiter.jpg' },
      { delay: 0.44, dur: 0.76, sx:  2.6, sy: -1.9, tx:  1.7, ty: -1.5, size: 2.1, url: '/planets/mars.jpg' },
      { delay: 0.50, dur: 0.78, sx: -3.6, sy:  1.2, tx: -2.2, ty:  0.8, size: 2.0, url: '/planets/moon.jpg' },
      { delay: 0.56, dur: 0.76, sx:  3.5, sy:  1.4, tx:  2.2, ty:  0.9, size: 2.75, url: '/planets/saturn.jpg' },
    ];
    const wave2Bodies = wave2Specs.map((spec, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        toneMapped: false,
        alphaTest: 0.02,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      loadPhotorealisticPlanetTexture(spec.url, (tex) => {
        mat.map = tex;
        mat.opacity = 1;
        mat.needsUpdate = true;
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(spec.size, spec.size), mat);
      mesh.visible = false;
      surgeGroup.add(mesh);
      return { ...spec, mesh, mat, spinZ: (idx % 2 ? 1 : -1) * 0.5 };
    });

    // Bright Solar Flash Halo during the 2-wave surge!
    const flashHalo = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 32, 24),
      new THREE.MeshBasicMaterial({
        color: '#7dd3fc',
        transparent: true,
        opacity: 0,
        side: THREE.BackSide,
      })
    );
    solarGroup.add(flashHalo);

    function createOrbitRing(radius, color = '#475569', opacity = 0.24) {
      const pts = [];
      for (let i = 0; i <= 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      return new THREE.Line(geo, mat);
    }

    // --- EXTRA SOLAR SYSTEM PLANETS (Mercury, Venus, Mars, Jupiter, Uranus, Neptune) ---
    const extraPlanets = [
      { name: '水星 Mercury', r: 3.9, size: 0.38, speed: 0.14, phase: 0.3, color: '#94a3b8' },
      { name: '金星 Venus', r: 5.4, size: 0.65, speed: 0.09, phase: 2.1, color: '#fbbf24' },
      { name: '火星 Mars', r: 9.6, size: 0.58, speed: 0.042, phase: 4.1, color: '#ef4444' },
      { name: '木星 Jupiter', r: 12.1, size: 1.55, speed: 0.032, phase: 1.1, color: '#d97706' },
      { name: '天王星 Uranus', r: 17.2, size: 0.92, speed: 0.018, phase: 5.0, color: '#38bdf8' },
      { name: '海王星 Neptune', r: 19.6, size: 0.88, speed: 0.014, phase: 3.4, color: '#3b82f6' },
    ];
    const extraPlanetMeshes = extraPlanets.map((p) => {
      cosmosBurstGroup.add(createOrbitRing(p.r, p.color, 0.16));
      const mesh = new THREE.Mesh(
        new THREE.MeshPhysicalMaterial
          ? new THREE.SphereGeometry(p.size, 32, 24)
          : new THREE.SphereGeometry(p.size, 32, 24),
        new THREE.MeshPhysicalMaterial({
          color: p.color,
          roughness: 0.48,
          metalness: 0.12,
          clearcoat: 0.45,
          envMapIntensity: 1.3,
        })
      );
      cosmosBurstGroup.add(mesh);
      return { ...p, mesh };
    });

    // --- SUBTLE DUST ASTEROID BELT (tiny round rocky particles — ZERO fake diamonds!) ---
    const asteroidBeltGroup = new THREE.Group();
    cosmosBurstGroup.add(asteroidBeltGroup);
    const beltGeo = new THREE.BufferGeometry();
    const beltPos = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      const ang = (i / 320) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const rad = 10.2 + Math.random() * 1.25;
      beltPos[i * 3] = Math.cos(ang) * rad;
      beltPos[i * 3 + 1] = (Math.random() - 0.5) * 0.65;
      beltPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    beltGeo.setAttribute('position', new THREE.BufferAttribute(beltPos, 3));
    const beltPts = new THREE.Points(
      beltGeo,
      new THREE.PointsMaterial({ color: '#94a3b8', size: 0.09, transparent: true, opacity: 0.65 })
    );
    asteroidBeltGroup.add(beltPts);

    // --- EARTH SYSTEM (Earth with 3D mountains + orbiting Moon + satellite!) ---
    const earthOrbitRadius = 7.4;
    cosmosBurstGroup.add(createOrbitRing(earthOrbitRadius, '#38bdf8', 0.34));

    const earthAnchor = new THREE.Group();
    cosmosBurstGroup.add(earthAnchor);

    const earthGeo = new THREE.SphereGeometry(1.32, 84, 56);
    applyTerrainDisplacement(earthGeo, 'earth-surface', 0.095);
    const earthMat = new THREE.MeshPhysicalMaterial({
      map: getProceduralTexture('earth-surface'),
      bumpMap: getBumpTexture('earth-surface'),
      bumpScale: 0.065,
      roughnessMap: getRoughnessTexture('earth-surface'),
      roughness: 0.9,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.45,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.userData = { planetId: 'earth', label: 'Earth' };
    earthAnchor.add(earthMesh);
    pickablePlanets.push(earthMesh);

    // Earth swirling clouds
    const earthClouds = new THREE.Mesh(
      new THREE.SphereGeometry(1.39, 48, 32),
      new THREE.MeshStandardMaterial({
        map: getProceduralTexture('clouds'),
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    earthAnchor.add(earthClouds);

    // Earth atmospheric rim glow
    const earthAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(1.48, 32, 24),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.14,
        side: THREE.BackSide,
      })
    );
    earthAnchor.add(earthAtmo);

    // Orbiting MOON around Earth!
    const moonOrbitRadius = 2.45;
    earthAnchor.add(createOrbitRing(moonOrbitRadius, '#94a3b8', 0.38));

    const moonPivot = new THREE.Group();
    moonPivot.rotation.z = 0.09;
    earthAnchor.add(moonPivot);

    const moonGeo = new THREE.SphereGeometry(0.42, 48, 32);
    applyTerrainDisplacement(moonGeo, 'moon-surface', 0.025);
    const moonMat = new THREE.MeshStandardMaterial({
      map: getProceduralTexture('moon-surface'),
      bumpMap: getBumpTexture('moon-surface'),
      bumpScale: 0.035,
      roughness: 0.85,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.position.set(moonOrbitRadius, 0, 0);
    moonMesh.userData = { planetId: 'moon', label: 'The Moon' };
    moonPivot.add(moonMesh);
    pickablePlanets.push(moonMesh);

    // Tiny glowing ISS Satellite orbiting Earth
    const satPivot = new THREE.Group();
    satPivot.rotation.x = 0.55;
    earthAnchor.add(satPivot);
    const satMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.04, 0.22),
      new THREE.MeshBasicMaterial({ color: '#7dd3fc' })
    );
    satMesh.position.set(1.72, 0, 0);
    satPivot.add(satMesh);

    // --- SATURN SYSTEM (Saturn + Tilted Sparkling Ice Rings + Orbiting Titan Moon!) ---
    const saturnOrbitRadius = 14.6;
    cosmosBurstGroup.add(createOrbitRing(saturnOrbitRadius, '#f59e0b', 0.28));

    const saturnAnchor = new THREE.Group();
    cosmosBurstGroup.add(saturnAnchor);

    const saturnTilt = new THREE.Group();
    saturnTilt.rotation.z = 0.44; // Iconic 26.7-degree axial tilt!
    saturnAnchor.add(saturnTilt);

    const saturnMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.78, 64, 42),
      new THREE.MeshStandardMaterial({
        map: getProceduralTexture('saturn-surface'),
        roughness: 0.65,
        metalness: 0.08,
      })
    );
    saturnMesh.userData = { planetId: 'saturn', label: 'Saturn' };
    saturnTilt.add(saturnMesh);
    pickablePlanets.push(saturnMesh);

    // Saturn's iconic multi-band rings
    const ringGeo = new THREE.RingGeometry(2.15, 3.85, 96, 2);
    const rPos = ringGeo.attributes.position;
    const rUv = ringGeo.attributes.uv;
    for (let i = 0; i < rPos.count; i++) {
      const dist = Math.sqrt(rPos.getX(i) ** 2 + rPos.getY(i) ** 2);
      rUv.setXY(i, (dist - 2.15) / (3.85 - 2.15), 0.5);
    }
    const saturnRings = new THREE.Mesh(
      ringGeo,
      new THREE.MeshStandardMaterial({
        map: getProceduralTexture('saturn-rings'),
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        roughness: 0.45,
        depthWrite: false,
      })
    );
    saturnRings.rotation.x = Math.PI / 2;
    saturnRings.userData = { planetId: 'saturn', label: 'Saturn Rings' };
    saturnTilt.add(saturnRings);
    pickablePlanets.push(saturnRings);

    // Orbiting TITAN moon around Saturn!
    const titanPivot = new THREE.Group();
    saturnTilt.add(titanPivot);
    saturnTilt.add(createOrbitRing(4.55, '#fde68a', 0.22));
    const titanMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 32, 24),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.75 })
    );
    titanMesh.position.set(4.55, 0, 0);
    titanPivot.add(titanMesh);

    // =========================================================
    // 2. CLOSE-UP CLEAN 3D CUTAWAY STAGE (WHEN FOCUSED ON A PLANET)
    // =========================================================
    const focusGroup = new THREE.Group();
    focusGroup.visible = false;
    scene.add(focusGroup);

    let focusLayerMeshes = [];
    let focusPickables = [];
    let builtFocusBodyId = null;

    function rebuildFocusPlanet(targetBody) {
      while (focusGroup.children.length > 0) {
        focusGroup.remove(focusGroup.children[0]);
      }
      focusLayerMeshes = [];
      focusPickables = [];
      if (!targetBody) return;
      builtFocusBodyId = targetBody.id;

      const CUT_START = Math.PI * 0.22;
      const CUT_LEN = Math.PI * 1.52;

      targetBody.layers.forEach((layer, idx) => {
        const g = new THREE.Group();
        focusGroup.add(g);
        const tex = getProceduralTexture(layer.textureType, layer.color);
        const isTranslucent =
          layer.opacity < 0.95 || layer.textureType === 'clouds' || layer.textureType === 'exosphere';

        if (layer.isRingLayer) {
          const rg = new THREE.RingGeometry(layer.innerRadius, layer.radius, 96, 2);
          const p = rg.attributes.position;
          const u = rg.attributes.uv;
          for (let i = 0; i < p.count; i++) {
            const d = Math.sqrt(p.getX(i) ** 2 + p.getY(i) ** 2);
            u.setXY(i, (d - layer.innerRadius) / (layer.radius - layer.innerRadius), 0.5);
          }
          const rm = new THREE.MeshStandardMaterial({
            map: tex,
            transparent: true,
            opacity: layer.opacity,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const mesh = new THREE.Mesh(rg, rm);
          mesh.rotation.x = Math.PI / 2;
          mesh.userData = { layerId: layer.id, label: layer.name };
          g.add(mesh);
          focusPickables.push(mesh);
          focusLayerMeshes.push({ layer, idx, group: g, mat: rm, baseOpacity: layer.opacity });
          return;
        }

        const hasTerrain =
          layer.textureType === 'earth-surface' || layer.textureType === 'moon-surface';
        const segW = hasTerrain ? 96 : 56;
        const segH = hasTerrain ? 64 : 36;
        const fullGeo = new THREE.SphereGeometry(layer.radius, segW, segH);
        const cutGeo = new THREE.SphereGeometry(layer.radius, segW, segH, CUT_START, CUT_LEN, 0, Math.PI);
        if (hasTerrain) {
          const amp = layer.textureType === 'earth-surface' ? 0.13 : 0.08;
          applyTerrainDisplacement(fullGeo, layer.textureType, amp);
          applyTerrainDisplacement(cutGeo, layer.textureType, amp);
        }

        const isCore = layer.innerRadius === 0;
        let mat;
        if (layer.textureType === 'magma') {
          // LIVE Animated 3D Flowing Molten Lava Shader!
          mat = createLiveMagmaMaterial();
          liveShaderMats.push(mat);
        } else if (layer.textureType === 'liquid-metal' || layer.textureType === 'metallic-plasma') {
          // Gleaming Liquid Metal / Conductive Plasma Physical Material!
          mat = new THREE.MeshPhysicalMaterial({
            map: tex,
            bumpMap: tex,
            bumpScale: 0.035,
            metalness: 0.95,
            roughness: 0.14,
            clearcoat: 1.0,
            clearcoatRoughness: 0.08,
            envMapIntensity: 2.1,
            emissive: new THREE.Color(layer.emissive || '#000000'),
            emissiveIntensity: 0.25,
            transparent: isTranslucent,
            opacity: layer.opacity,
            side: THREE.DoubleSide,
          });
        } else if (layer.textureType === 'earth-surface') {
          // Glossy Reflective Liquid Oceans + Matte Sculpted 3D Mountains!
          mat = new THREE.MeshPhysicalMaterial({
            map: tex,
            bumpMap: getBumpTexture('earth-surface'),
            bumpScale: 0.085,
            roughnessMap: getRoughnessTexture('earth-surface'),
            roughness: 0.92,
            metalness: 0.08,
            clearcoat: 0.9,
            clearcoatRoughness: 0.1,
            envMapIntensity: 1.6,
            side: THREE.DoubleSide,
          });
        } else {
          mat = new THREE.MeshPhysicalMaterial({
            map: layer.textureType === 'exosphere' ? null : tex,
            bumpMap: getBumpTexture(layer.textureType) || null,
            bumpScale: layer.textureType === 'moon-surface' ? 0.065 : 0,
            color: layer.textureType === 'exosphere' ? layer.color : '#ffffff',
            emissive: new THREE.Color(layer.emissive || '#000000'),
            emissiveIntensity: isCore ? 1.15 : 0.12,
            roughness: isCore ? 0.18 : 0.62,
            metalness: isCore ? 0.85 : 0.12,
            clearcoat: isCore ? 1.0 : 0.15,
            envMapIntensity: 1.5,
            transparent: isTranslucent,
            opacity: layer.opacity,
            side: THREE.DoubleSide,
            depthWrite: !isTranslucent,
          });
        }

        const cutMesh = new THREE.Mesh(isCore ? fullGeo : cutGeo, mat);
        cutMesh.userData = { layerId: layer.id, label: layer.name };
        g.add(cutMesh);
        focusPickables.push(cutMesh);

        let fullMesh = null;
        if (!isCore) {
          fullMesh = new THREE.Mesh(fullGeo, mat);
          fullMesh.visible = false;
          fullMesh.userData = { layerId: layer.id, label: layer.name };
          g.add(fullMesh);
          focusPickables.push(fullMesh);
        }

        // Solid Sculpted Geological Cross-Section Cut Faces (with strata texture & metallic/magma depth!)
        let capGroup = null;
        if (!isCore && layer.innerRadius > 0 && !isTranslucent) {
          capGroup = new THREE.Group();
          const strataTex = getCutawayStrataTexture(layer.textureType, layer.color);
          const isMetallic = layer.textureType === 'liquid-metal' || layer.textureType === 'metallic-plasma';
          const capMat = new THREE.MeshPhysicalMaterial({
            map: strataTex,
            bumpMap: strataTex,
            bumpScale: 0.04,
            emissive: new THREE.Color(layer.emissive || layer.color),
            emissiveIntensity: layer.textureType === 'magma' ? 0.65 : isMetallic ? 0.22 : 0.12,
            roughness: isMetallic ? 0.16 : 0.55,
            metalness: isMetallic ? 0.92 : 0.15,
            clearcoat: isMetallic ? 0.9 : 0.2,
            envMapIntensity: 1.7,
            side: THREE.DoubleSide,
          });
          const capGeo = new THREE.RingGeometry(layer.innerRadius, layer.radius, 48, 1, -Math.PI / 2, Math.PI);
          const c1 = new THREE.Mesh(capGeo, capMat);
          c1.rotation.y = -CUT_START;
          c1.userData = { layerId: layer.id, label: layer.name };
          const c2 = new THREE.Mesh(capGeo, capMat);
          c2.rotation.y = -(CUT_START + CUT_LEN);
          c2.userData = { layerId: layer.id, label: layer.name };
          capGroup.add(c1, c2);
          focusPickables.push(c1, c2);
          g.add(capGroup);
        }

        focusLayerMeshes.push({
          layer,
          idx,
          group: g,
          cutMesh,
          fullMesh,
          capGroup,
          mat,
          isCore,
          baseOpacity: layer.opacity,
        });
      });

      // Add an orbiting companion moon in Focus Mode too so it ALWAYS feels alive in 3D!
      if (targetBody.id === 'earth') {
        focusGroup.add(createOrbitRing(3.5, '#94a3b8', 0.25));
        const mPivot = new THREE.Group();
        mPivot.name = 'companionOrbit';
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 32, 24),
          new THREE.MeshStandardMaterial({ map: getProceduralTexture('moon-surface'), roughness: 0.85 })
        );
        m.position.set(3.5, 0.3, 0);
        mPivot.add(m);
        focusGroup.add(mPivot);
      } else if (targetBody.id === 'saturn') {
        focusGroup.add(createOrbitRing(4.6, '#fde68a', 0.22));
        const tPivot = new THREE.Group();
        tPivot.name = 'companionOrbit';
        const t = new THREE.Mesh(
          new THREE.SphereGeometry(0.3, 32, 24),
          new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7 })
        );
        t.position.set(4.6, 0.2, 0);
        tPivot.add(t);
        focusGroup.add(tPivot);
      }
    }

    // Orbit Camera Controls (Smooth drag + wheel zoom)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let dragMoved = false;
    let prevX = 0;
    let prevY = 0;
    let camYaw = 0.45;
    let camPitch = 0.42;
    let orbitDist = 23.5;
    let focusDist = 7.4;

    const onPointerDown = (e) => {
      isDragging = true;
      dragMoved = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
        camYaw -= dx * 0.007;
        camPitch = Math.max(-1.1, Math.min(1.25, camPitch + dy * 0.007));
        prevX = e.clientX;
        prevY = e.clientY;
        setHoveredInfo(null);
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const targets = stateRef.current.viewMode === 'orbit' ? pickablePlanets : focusPickables;
      const hits = raycaster.intersectObjects(targets, false);
      const hit = hits.find((h) => h.object.visible);
      if (hit?.object?.userData?.label) {
        setHoveredInfo(hit.object.userData.label);
        setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredInfo(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (e) => {
      if (isDragging && !dragMoved) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(pointer, camera);
        if (stateRef.current.viewMode === 'orbit') {
          const hits = raycaster.intersectObjects(pickablePlanets, false);
          if (hits[0]?.object?.userData?.isSunTrigger) {
            onTriggerBurst?.();
          } else if (hits[0]?.object?.userData?.planetId && stateRef.current.solarExpanded) {
            onSelectBody?.(hits[0].object.userData.planetId);
          }
        } else {
          const hits = raycaster.intersectObjects(focusPickables, false);
          const valid = hits.find((h) => h.object.visible);
          if (valid?.object?.userData?.layerId) {
            onSelectLayer?.(valid.object.userData.layerId);
          }
        }
      }
      isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      if (stateRef.current.viewMode === 'orbit') {
        orbitDist = Math.max(9, Math.min(42, orbitDist + e.deltaY * 0.012));
      } else {
        focusDist = Math.max(3.8, Math.min(13, focusDist + e.deltaY * 0.006));
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (shadowCanvasRef.current) {
        shadowCanvasRef.current.width = w;
        shadowCanvasRef.current.height = h;
      }
    };
    window.addEventListener('resize', onResize);
    if (shadowCanvasRef.current) {
      shadowCanvasRef.current.width = width;
      shadowCanvasRef.current.height = height;
    }

    // Exact projected cast-shadow helper (from home-orbit.js!)
    // Draws soft 3D drop shadows onto the bright outer studio mat whenever a planet breaks PAST the dark window frame!
    const tmpProj = new THREE.Vector3();
    function drawBreakoutShadow(sctx, mesh, worldRadius, vw, vh) {
      if (!mesh.visible) return;
      tmpProj.copy(mesh.position).project(camera);
      const sx = (tmpProj.x * 0.5 + 0.5) * vw;
      const sy = (-tmpProj.y * 0.5 + 0.5) * vh;
      const fw = Math.min(vw * 0.72, 920);
      const fh = vh * 0.68;
      const fx = (vw - fw) / 2;
      const fy = (vh - fh) / 2;
      const dist = Math.max(0.8, camera.position.distanceTo(mesh.position));
      const approxPx = (worldRadius * vh) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * dist);

      // Only draw shadow when planet physically breaks OUTSIDE the recessed obsidian window!
      const outside =
        sy + approxPx * 0.35 > fy + fh ||
        sy - approxPx * 0.35 < fy ||
        sx - approxPx * 0.35 < fx ||
        sx + approxPx * 0.35 > fx + fw;
      if (!outside || approxPx < 18) return;

      const alpha = Math.min(0.28, 0.08 + (1 / Math.max(1, dist)) * 0.9);
      const radX = approxPx * 0.72;
      const radY = approxPx * 0.24;
      sctx.save();
      sctx.translate(sx + 18, sy + approxPx * 0.55);
      sctx.scale(1, radY / Math.max(1, radX));
      const grad = sctx.createRadialGradient(0, 0, 0, 0, 0, radX);
      grad.addColorStop(0, `rgba(12, 24, 42, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(12, 24, 42, ${(alpha * 0.4).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(12, 24, 42, 0)');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(0, 0, radX, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();
    }

    // Animation loop
    let simTime = 0;
    let burstScale = stateRef.current.solarExpanded ? 1.0 : 0.001;
    let prevExpanded = stateRef.current.solarExpanded;
    let surgeElapsed = -1; // >= 0 while active 1.5s 2-wave camera-lens surge is playing!
    let lastNow = performance.now();
    let rafId = null;
    const targetCamPos = new THREE.Vector3();
    const currentLookAt = new THREE.Vector3(0, 0, 0);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const { viewMode: vm, cutawayMode: cut, selectedLayerId: selId, orbitPaused: paused, solarExpanded: expanded } = stateRef.current;

      // Detect rising edge of solarExpanded -> launch ALL-AT-ONCE OVER-UI IMAX 3D Planet Eruption!
      if (expanded && !prevExpanded) {
        surgeElapsed = 0;
        setIsSurgingUI(true);
        wave1Bodies.forEach((b) => { b.launchPos = null; b.mesh.visible = true; b.mat.opacity = 1; });
        wave2Bodies.forEach((b) => { b.mesh.visible = false; b.mat.opacity = 1; });
      } else if (!expanded && prevExpanded) {
        surgeElapsed = -1;
        setIsSurgingUI(false);
        burstScale = 0.001;
      }
      prevExpanded = expanded;

      if (!paused) {
        simTime += dt;
      }

      // Compute 2-Wave Surge Timing, Screen Shake & Solar Impact Flash!
      let shakeX = 0;
      let shakeY = 0;
      let flashVal = 0;
      const isSurging = surgeElapsed >= 0 && surgeElapsed < 1.55;

      if (surgeElapsed >= 1.55 && surgeElapsed < 99) {
        surgeElapsed = -1;
        setIsSurgingUI(false);
      }

      if (isSurging) {
        surgeElapsed += dt;
        if (surgeElapsed < 0.36) flashVal = Math.sin((surgeElapsed / 0.36) * Math.PI);
        if (surgeElapsed >= 0.34 && surgeElapsed < 0.78) {
          flashVal = Math.max(flashVal, Math.sin(((surgeElapsed - 0.34) / 0.44) * Math.PI));
        }
        const j1 = surgeElapsed >= 0.02 && surgeElapsed < 0.24 ? 1 - (surgeElapsed - 0.02) / 0.22 : 0;
        const j2 = surgeElapsed >= 0.36 && surgeElapsed < 0.58 ? (1 - (surgeElapsed - 0.36) / 0.22) * 0.75 : 0;
        const jolt = Math.max(j1, j2);
        if (jolt > 0) {
          shakeX = Math.sin(surgeElapsed * 92) * 0.28 * jolt;
          shakeY = Math.cos(surgeElapsed * 78) * 0.22 * jolt;
        }
      }

      flashHalo.material.opacity = flashVal * 0.52;
      flashHalo.scale.setScalar(1.0 + flashVal * 1.15);

      // Reveal full 8-planet Solar System right as Wave 2 clears (0.55s -> 1.5s)
      const revealReady = expanded && (!isSurging || surgeElapsed > 0.55);
      const targetBurst = revealReady ? 1.0 : 0.001;
      burstScale += (targetBurst - burstScale) * 0.08;
      cosmosBurstGroup.scale.setScalar(burstScale);
      cosmosBurstGroup.visible = burstScale > 0.015;

      // Hide the procedural sun & wireframe crystal shell during photorealistic opening screen!
      sunMesh.visible = revealReady;
      crystalShell.visible = false;

      // Update Signature 2-Wave Photorealistic Planet Ring (orbiting around real NASA Sun -> ROCKET PAST CAMERA LENS!)
      const showSurgeLayer = vm === 'orbit' && (!expanded || isSurging);
      surgeGroup.visible = showSurgeLayer;

      if (showSurgeLayer) {
        const camWorldPos = camera.position.clone();
        const camForward = new THREE.Vector3();
        camera.getWorldDirection(camForward);
        const camRight = new THREE.Vector3().crossVectors(camForward, camera.up).normalize();
        const camUp = new THREE.Vector3().crossVectors(camRight, camForward).normalize();

        // Keep photorealistic Sun billboard facing the camera cleanly
        photoSunSprite.visible = !revealReady;
        photoSunSprite.quaternion.copy(camera.quaternion);
        photoSunSprite.scale.setScalar(1.0 + flashVal * 0.25);

        if (!expanded) {
          // Idle state: 12 photorealistic NASA planets orbiting the blazing Sun inside the recessed obsidian window!
          wave1Bodies.forEach((b) => {
            b.mesh.visible = true;
            if (b.mat.map) b.mat.opacity = 1;
            const a = b.angleOffset + simTime * 0.16;
            const r = 4.4;
            const x0 = Math.cos(a) * r;
            const z0 = Math.sin(a) * r;
            const y1 = -z0 * Math.sin(0.36);
            const z1 = z0 * Math.cos(0.36);
            const fx = x0 * Math.cos(-0.32) - y1 * Math.sin(-0.32);
            const fy = x0 * Math.sin(-0.32) + y1 * Math.cos(-0.32);
            b.mesh.position.set(fx, fy, z1);
            b.mesh.quaternion.copy(camera.quaternion);
            b.mesh.scale.setScalar(1.0);
            b.mesh.renderOrder = Math.round((z1 + 20) * 100);
          });
          wave2Bodies.forEach((w2) => { w2.mesh.visible = false; });
        } else if (isSurging) {
          const sCanvas = shadowCanvasRef.current;
          const sctx = sCanvas ? sCanvas.getContext('2d') : null;
          if (sctx && sCanvas) sctx.clearRect(0, 0, sCanvas.width, sCanvas.height);

          // WAVE 1: ALL 12 photorealistic planets ERUPT TOGETHER & BREAK OUT PAST THE RECESSED BLACK WINDOW!
          wave1Bodies.forEach((b, idx) => {
            const launchTime = 0.01 + b.rank * 0.014;
            if (surgeElapsed < launchTime) {
              b.mesh.visible = true;
              b.mesh.quaternion.copy(camera.quaternion);
            } else {
              if (!b.launchPos) b.launchPos = b.mesh.position.clone();
              const u = (surgeElapsed - launchTime) / 0.82;
              if (u >= 1) {
                b.mesh.visible = false;
              } else {
                b.mesh.visible = true;
                const rushEase = Math.pow(u, 1.55);
                const radialAng = (idx / 12) * Math.PI * 2 + 0.25;
                const spreadDist = 3.8 + (idx % 3) * 1.3;
                const endTarget = camWorldPos
                  .clone()
                  .addScaledVector(camForward, -2.2)
                  .addScaledVector(camRight, Math.cos(radialAng) * spreadDist)
                  .addScaledVector(camUp, Math.sin(radialAng) * (spreadDist * 0.68));
                b.mesh.position.lerpVectors(b.launchPos, endTarget, rushEase);
                b.mesh.quaternion.copy(camera.quaternion);
                b.mesh.rotateZ(u * b.spinZ);
                const sc = 1.0 + u * 2.2;
                b.mesh.scale.setScalar(sc);
                if (b.mat.map) b.mat.opacity = u > 0.90 ? (1 - u) / 0.10 : 1;
                if (sctx && sCanvas) drawBreakoutShadow(sctx, b.mesh, sc * b.baseSize * 0.45, sCanvas.width, sCanvas.height);
              }
            }
          });

          // WAVE 2: 6 Giant Photorealistic Showstopper Planets SLAMMING OVER THE BRIGHT BORDER WITH CAST SHADOWS!
          wave2Bodies.forEach((w2) => {
            const u = (surgeElapsed - w2.delay) / w2.dur;
            if (u <= 0 || u >= 1) {
              w2.mesh.visible = false;
            } else {
              w2.mesh.visible = true;
              const rushEase = Math.pow(u, 1.5);
              const startPos = new THREE.Vector3()
                .addScaledVector(camRight, w2.sx * 0.45)
                .addScaledVector(camUp, w2.sy * 0.45);
              const endPos = camWorldPos
                .clone()
                .addScaledVector(camForward, -2.4)
                .addScaledVector(camRight, w2.tx * 2.45)
                .addScaledVector(camUp, w2.ty * 1.95);
              w2.mesh.position.lerpVectors(startPos, endPos, rushEase);
              w2.mesh.quaternion.copy(camera.quaternion);
              w2.mesh.rotateZ(u * w2.spinZ);
              const sc = 1.05 + u * 2.4;
              w2.mesh.scale.setScalar(sc);
              if (w2.mat.map) w2.mat.opacity = u > 0.90 ? (1 - u) / 0.10 : 1;
              if (sctx && sCanvas) drawBreakoutShadow(sctx, w2.mesh, sc * w2.size * 0.45, sCanvas.width, sCanvas.height);
            }
          });
        }
      }

      // Drive live GLSL animated magma shaders!
      liveShaderMats.forEach((sm) => {
        if (sm.uniforms?.uTime) sm.uniforms.uTime.value = simTime;
      });

      starField.rotation.y = simTime * 0.008;

      if (vm === 'orbit') {
        solarGroup.visible = true;
        focusGroup.visible = false;

        // Sun gentle rotation
        sunMesh.rotation.y = simTime * 0.04;

        // Rotate sparkling crystal asteroid belt & extra planets!
        asteroidBeltGroup.rotation.y = simTime * 0.03;
        extraPlanetMeshes.forEach((ep) => {
          const a = simTime * ep.speed + ep.phase;
          ep.mesh.position.set(Math.cos(a) * ep.r, 0, Math.sin(a) * ep.r);
          ep.mesh.rotation.y = simTime * 0.15;
        });

        // Earth orbits the Sun serenely + slow axial spin + Moon orbits Earth!
        const earthAngle = simTime * 0.055 + 0.6;
        earthAnchor.position.set(
          Math.cos(earthAngle) * earthOrbitRadius,
          0,
          Math.sin(earthAngle) * earthOrbitRadius
        );
        earthMesh.rotation.y = simTime * 0.14;
        earthClouds.rotation.y = simTime * 0.18;
        moonPivot.rotation.y = simTime * 0.28;
        satPivot.rotation.y = simTime * 0.55;

        // Saturn orbits the Sun majestically + Titan orbits Saturn!
        const saturnAngle = simTime * 0.025 + 2.75;
        saturnAnchor.position.set(
          Math.cos(saturnAngle) * saturnOrbitRadius,
          0,
          Math.sin(saturnAngle) * saturnOrbitRadius
        );
        saturnMesh.rotation.y = simTime * 0.12;
        titanPivot.rotation.y = simTime * 0.2;

        if (!revealReady) {
          // Straight-on cinematic hero camera (exact perspective match to home-orbit.js!)
          targetCamPos.set(shakeX, shakeY, 11.5);
          camera.position.lerp(targetCamPos, 0.14);
          currentLookAt.lerp(new THREE.Vector3(shakeX * 0.3, shakeY * 0.3, 0), 0.14);
          camera.lookAt(currentLookAt);
        } else {
          targetCamPos.set(
            Math.sin(camYaw) * Math.cos(camPitch) * orbitDist + shakeX,
            Math.sin(camPitch) * orbitDist + shakeY,
            Math.cos(camYaw) * Math.cos(camPitch) * orbitDist
          );
          camera.position.lerp(targetCamPos, 0.085);
          currentLookAt.lerp(new THREE.Vector3(shakeX * 0.4, shakeY * 0.4, 0), 0.1);
          camera.lookAt(currentLookAt);
        }
      } else {
        // Focus Mode: Close-up living planet with optional clean cutaway!
        solarGroup.visible = false;
        focusGroup.visible = true;

        if (body && builtFocusBodyId !== body.id) {
          rebuildFocusPlanet(body);
        }

        if (!isDragging && !paused) {
          focusGroup.rotation.y += dt * 0.04;
        }

        const comp = focusGroup.getObjectByName('companionOrbit');
        if (comp && !paused) comp.rotation.y += dt * 0.18;

        focusLayerMeshes.forEach((entry) => {
          const { layer, cutMesh, fullMesh, capGroup, mat, isCore, baseOpacity } = entry;
          if (!isCore && fullMesh && cutMesh) {
            cutMesh.visible = cut;
            fullMesh.visible = !cut;
            if (capGroup) capGroup.visible = cut;
          }
          const isSel = selId && layer.id === selId;
          const desiredOp = selId
            ? isSel
              ? Math.max(baseOpacity, layer.textureType === 'exosphere' ? 0.45 : 1.0)
              : Math.min(baseOpacity, 0.25)
            : baseOpacity;
          if (mat.uniforms?.uOpacity) {
            mat.uniforms.uOpacity.value += (desiredOp - mat.uniforms.uOpacity.value) * 0.1;
          } else {
            mat.opacity += (desiredOp - mat.opacity) * 0.1;
          }
        });

        targetCamPos.set(
          Math.sin(camYaw) * Math.cos(camPitch) * focusDist,
          Math.sin(camPitch) * focusDist,
          Math.cos(camYaw) * Math.cos(camPitch) * focusDist
        );
        camera.position.lerp(targetCamPos, 0.08);
        currentLookAt.lerp(new THREE.Vector3(0, 0, 0), 0.08);
        camera.lookAt(currentLookAt);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      if (dom.parentNode === host) host.removeChild(dom);
      renderer.dispose();
    };
  }, [body]);

  const showPortalFrame = viewMode === 'orbit' && (!solarExpanded || isSurgingUI);

  return (
    <div className={`canvas-stage ${isSurgingUI ? 'surging-over-ui' : ''}`} ref={containerRef}>
      {/* Sleek Dark Cosmic Portal Frame — planets orbit inside, then BLAST OUT PAST the border! */}
      {showPortalFrame && (
        <div className={`cosmic-portal-frame-wrap ${isSurgingUI ? 'fading-out' : ''}`}>
          <div className="cosmic-portal-frame" />
        </div>
      )}
      <div className="canvas-host" ref={canvasHostRef} />
      {hoveredInfo && (
        <div
          className="layer-hover-tooltip"
          style={{
            left: `${tooltipPos.x + 16}px`,
            top: `${tooltipPos.y - 12}px`,
          }}
        >
          <div>
            <div className="tooltip-title">{hoveredInfo}</div>
            <div className="tooltip-sub">
              {viewMode === 'orbit' ? 'Click to fly closer' : 'Click to inspect layer'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
