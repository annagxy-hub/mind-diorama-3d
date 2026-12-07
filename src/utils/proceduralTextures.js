import * as THREE from 'three';

function seededNoise(x, y, seed = 1) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function fbm(x, y, seed = 1, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    const ix = Math.floor(x * freq);
    const iy = Math.floor(y * freq);
    const fx = x * freq - ix;
    const fy = y * freq - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = seededNoise(ix, iy, seed + i * 13);
    const b = seededNoise(ix + 1, iy, seed + i * 13);
    const c = seededNoise(ix, iy + 1, seed + i * 13);
    const d = seededNoise(ix + 1, iy + 1, seed + i * 13);
    const lerpX1 = a + (b - a) * ux;
    const lerpX2 = c + (d - c) * ux;
    value += (lerpX1 + (lerpX2 - lerpX1) * uy) * amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return value;
}

/**
 * Shared deterministic height sampler so 3D vertex mountain displacement
 * aligns 100% with the painted continents, snowy peaks, and lunar craters.
 */
export function sampleTerrainElevation(u, v, type) {
  if (type === 'earth-surface') {
    const lat = Math.abs(v - 0.5) * 2;
    const n = fbm(u * 7.5, v * 4.2, 11, 5);
    if (lat > 0.86 || n < 0.505) return 0; // Oceans & smooth polar shelves
    const ridge = fbm(u * 18.0, v * 10.0, 42, 4);
    const sharpRidge = 1.0 - Math.abs(ridge * 2.0 - 1.0);
    const landHeight = (n - 0.505) / 0.495;
    // Smooth coastal plains rising into sculpted 3D mountain ranges
    return Math.min(1.0, landHeight * 0.45 + Math.pow(Math.max(0, landHeight - 0.14), 1.35) * 1.45 + sharpRidge * landHeight * 0.55);
  }
  if (type === 'moon-surface') {
    const maria = fbm(u * 4.5, v * 3.2, 7, 4);
    const detail = fbm(u * 20.0, v * 12.0, 33, 3);
    const base = maria < 0.44 ? 0.12 : 0.42 + detail * 0.55;
    return base;
  }
  return 0;
}

const textureCache = new Map();
const bumpCache = new Map();
const roughCache = new Map();

/**
 * Generates a physical roughness map for Earth:
 * - Oceans = very low roughness (glossy, reflective liquid water!)
 * - Continents & mountains = high roughness (matte sculpted rock & snow!)
 */
export function getRoughnessTexture(type) {
  if (type !== 'earth-surface') return null;
  if (roughCache.has(type)) return roughCache.get(type);

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = fbm(u * 7.5, v * 4.2, 11, 5);
      const isOcean = n < 0.505;
      // Subtle animated-feeling ocean wave shimmer vs matte rock
      const wave = isOcean ? Math.floor(24 + fbm(u * 26, v * 16, 88, 3) * 28) : 225;
      const idx = (y * w + x) * 4;
      img.data[idx] = wave;
      img.data[idx + 1] = wave;
      img.data[idx + 2] = wave;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  roughCache.set(type, tex);
  return tex;
}

/**
 * Generates a sculpted radial geological cross-section texture for cutaway slice faces
 * so sliced interiors look like real 3D layered rock/magma/metal instead of flat paint.
 */
export function getCutawayStrataTexture(type, baseColor = '#ea580c') {
  const key = `strata_${type}_${baseColor}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(256, 256);

  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const dx = (x - 128) / 128;
      const dy = (y - 128) / 128;
      const r = Math.sqrt(dx * dx + dy * dy);
      const ang = Math.atan2(dy, dx);
      const bands = Math.sin(r * 28 + fbm(dx * 5 + 3, dy * 5 + 3, 19, 3) * 4) * 0.5 + 0.5;
      const grain = fbm(dx * 12 + 5, dy * 12 + 5, 73, 3);
      const idx = (y * 256 + x) * 4;

      if (type === 'magma') {
        img.data[idx] = Math.min(255, Math.floor(165 + bands * 90));
        img.data[idx + 1] = Math.min(230, Math.floor(35 + Math.pow(bands, 1.4) * 175));
        img.data[idx + 2] = Math.floor(10 + grain * 35);
      } else if (type === 'liquid-metal') {
        const sheen = 0.5 + 0.5 * Math.sin(ang * 6 + r * 18);
        img.data[idx] = Math.min(255, Math.floor(195 + sheen * 60));
        img.data[idx + 1] = Math.min(235, Math.floor(145 + sheen * 85));
        img.data[idx + 2] = Math.floor(45 + sheen * 80);
      } else if (type === 'metallic-plasma') {
        img.data[idx] = Math.floor(40 + bands * 110);
        img.data[idx + 1] = Math.floor(160 + bands * 85);
        img.data[idx + 2] = Math.min(255, Math.floor(210 + grain * 45));
      } else {
        const c = new THREE.Color(baseColor);
        const shade = 0.58 + bands * 0.3 + grain * 0.22;
        img.data[idx] = Math.min(255, Math.floor(c.r * 255 * shade));
        img.data[idx + 1] = Math.min(255, Math.floor(c.g * 255 * shade));
        img.data[idx + 2] = Math.min(255, Math.floor(c.b * 255 * shade));
      }
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getBumpTexture(type) {
  if (type !== 'earth-surface' && type !== 'moon-surface') return null;
  if (bumpCache.has(type)) return bumpCache.get(type);

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const elev = sampleTerrainElevation(u, v, type);
      const val = Math.max(0, Math.min(255, Math.floor(elev * 255)));
      const idx = (y * w + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  bumpCache.set(type, tex);
  return tex;
}

export function getProceduralTexture(type, fallbackColor = '#38bdf8') {
  const key = `${type}_${fallbackColor}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (type === 'earth-surface') {
    const img = ctx.createImageData(512, 256);
    for (let y = 0; y < 256; y++) {
      const v = y / 256;
      const lat = Math.abs(v - 0.5) * 2;
      for (let x = 0; x < 512; x++) {
        const u = x / 512;
        const n = fbm(u * 7.5, v * 4.2, 11, 5);
        const elev = sampleTerrainElevation(u, v, 'earth-surface');
        const idx = (y * 512 + x) * 4;
        if (lat > 0.84 + (n - 0.5) * 0.14) {
          // Polar ice caps
          img.data[idx] = 236;
          img.data[idx + 1] = 246;
          img.data[idx + 2] = 255;
        } else if (n < 0.505) {
          // Deep to shallow sapphire oceans
          const depth = n / 0.505;
          img.data[idx] = Math.floor(10 + depth * 30);
          img.data[idx + 1] = Math.floor(58 + depth * 102);
          img.data[idx + 2] = Math.floor(142 + depth * 96);
        } else if (elev < 0.24) {
          // Lush green lowlands & forests
          const h = elev / 0.24;
          img.data[idx] = Math.floor(34 + h * 72);
          img.data[idx + 1] = Math.floor(132 + h * 46);
          img.data[idx + 2] = Math.floor(66 + h * 24);
        } else if (elev < 0.52) {
          // Sculpted rocky mountain slopes
          const m = (elev - 0.24) / 0.28;
          img.data[idx] = Math.min(215, Math.floor(125 + m * 70));
          img.data[idx + 1] = Math.min(205, Math.floor(110 + m * 65));
          img.data[idx + 2] = Math.min(198, Math.floor(94 + m * 64));
        } else {
          // Crisp snow-capped mountain ridges
          img.data[idx] = 244;
          img.data[idx + 1] = 248;
          img.data[idx + 2] = 254;
        }
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (type === 'clouds') {
    ctx.clearRect(0, 0, 512, 256);
    const img = ctx.createImageData(512, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 512; x++) {
        const swirl = fbm((x / 512) * 8 + Math.sin(y / 28) * 0.5, (y / 256) * 5, 99, 4);
        const idx = (y * 512 + x) * 4;
        const alpha = swirl > 0.46 ? Math.min(255, Math.floor((swirl - 0.46) * 520)) : 0;
        img.data[idx] = 235;
        img.data[idx + 1] = 248;
        img.data[idx + 2] = 255;
        img.data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (type === 'saturn-surface') {
    const img = ctx.createImageData(512, 256);
    for (let y = 0; y < 256; y++) {
      const band = Math.sin((y / 256) * Math.PI * 14) * 0.5 + 0.5;
      const band2 = Math.cos((y / 256) * Math.PI * 6) * 0.5 + 0.5;
      for (let x = 0; x < 512; x++) {
        const turb = fbm((x / 512) * 10, (y / 256) * 16, 21, 3);
        const mix = band * 0.55 + band2 * 0.25 + turb * 0.2;
        const idx = (y * 512 + x) * 4;
        img.data[idx] = Math.floor(190 + mix * 58);
        img.data[idx + 1] = Math.floor(152 + mix * 64);
        img.data[idx + 2] = Math.floor(96 + mix * 55);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (type === 'saturn-rings') {
    canvas.width = 512;
    canvas.height = 32;
    const img = ctx.createImageData(512, 32);
    for (let x = 0; x < 512; x++) {
      const t = x / 512;
      let alpha = 0;
      let r = 235, g = 212, b = 165;
      if (t > 0.05 && t < 0.22) {
        alpha = 70 + Math.sin(t * 240) * 25;
        r = 185; g = 168; b = 142;
      } else if (t >= 0.22 && t < 0.62) {
        const ripple = Math.sin(t * 420) * 0.15 + Math.cos(t * 170) * 0.12;
        alpha = Math.min(245, Math.floor(205 + ripple * 130));
        r = 248; g = 232; b = 192;
      } else if (t >= 0.62 && t < 0.68) {
        alpha = 18;
      } else if (t >= 0.68 && t < 0.94) {
        alpha = t > 0.86 && t < 0.88 ? 22 : 175 + Math.sin(t * 320) * 35;
        r = 228; g = 214; b = 188;
      }
      for (let y = 0; y < 32; y++) {
        const idx = (y * 512 + x) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = Math.max(0, Math.min(255, alpha));
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (type === 'moon-surface') {
    const img = ctx.createImageData(512, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 512; x++) {
        const maria = fbm((x / 512) * 4.5, (y / 256) * 3.2, 7, 4);
        const detail = fbm((x / 512) * 22, (y / 256) * 14, 33, 3);
        const base = maria < 0.44 ? 85 + detail * 40 : 155 + detail * 65;
        const idx = (y * 512 + x) * 4;
        img.data[idx] = Math.min(240, Math.floor(base));
        img.data[idx + 1] = Math.min(240, Math.floor(base * 0.99));
        img.data[idx + 2] = Math.min(245, Math.floor(base * 1.02));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    for (let i = 0; i < 65; i++) {
      const cx = seededNoise(i, 1, 5) * 512;
      const cy = seededNoise(i, 2, 5) * 256;
      const cr = 4 + seededNoise(i, 3, 5) * 20;
      const grad = ctx.createRadialGradient(cx, cy, cr * 0.1, cx, cy, cr);
      grad.addColorStop(0, 'rgba(60,65,75,0.55)');
      grad.addColorStop(0.75, 'rgba(110,115,125,0.25)');
      grad.addColorStop(0.92, 'rgba(235,240,250,0.45)');
      grad.addColorStop(1, 'rgba(200,200,200,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'magma') {
    const img = ctx.createImageData(512, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 512; x++) {
        const n = fbm((x / 512) * 9, (y / 256) * 6, 55, 4);
        const idx = (y * 512 + x) * 4;
        img.data[idx] = Math.min(255, Math.floor(155 + n * 100));
        img.data[idx + 1] = Math.min(220, Math.floor(32 + Math.pow(n, 1.5) * 165));
        img.data[idx + 2] = Math.floor(8 + Math.pow(n, 3) * 40);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (type === 'metallic-plasma') {
    const img = ctx.createImageData(512, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 512; x++) {
        const n = fbm((x / 512) * 11, (y / 256) * 7, 77, 4);
        const idx = (y * 512 + x) * 4;
        img.data[idx] = Math.floor(40 + n * 110);
        img.data[idx + 1] = Math.floor(155 + n * 90);
        img.data[idx + 2] = Math.min(255, Math.floor(215 + n * 40));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (type === 'liquid-metal' || type === 'gas-ocean') {
    const img = ctx.createImageData(512, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 512; x++) {
        const n = fbm((x / 512) * 8, (y / 256) * 5, 61, 4);
        const idx = (y * 512 + x) * 4;
        img.data[idx] = Math.min(255, Math.floor(195 + n * 60));
        img.data[idx + 1] = Math.min(230, Math.floor(110 + n * 105));
        img.data[idx + 2] = Math.floor(20 + n * 45);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (type === 'core' || type === 'core-violet') {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    if (type === 'core-violet') {
      grad.addColorStop(0, '#f3e8ff');
      grad.addColorStop(0.5, '#c084fc');
      grad.addColorStop(1, '#7e22ce');
    } else {
      grad.addColorStop(0, '#fefce8');
      grad.addColorStop(0.5, '#fde047');
      grad.addColorStop(1, '#f59e0b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, 512, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, tex);
  return tex;
}
