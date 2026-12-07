import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  playBingoSound,
  playHitSound,
  playVictoryFanfare,
  playCorrectSound,
} from '../utils/soundEffects';
import { generateMissionDebrief } from '../services/hybridAI';

/**
 * Builds a sleek, unmistakable 3D Rocket pointing straight UP (+Y)
 * with nose cone, porthole window, 3 fins, and flickering exhaust flame!
 */
function create3DRocket() {
  const rocket = new THREE.Group();

  // Main white fuselage
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    metalness: 0.35,
    roughness: 0.22,
  });
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.05, 24), bodyMat);
  rocket.add(fuselage);

  // Cloud9 Sky-Blue aerodynamic nose cone & fins (100% original geometry)
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#00aeef',
    emissive: '#0284c7',
    emissiveIntensity: 0.25,
    metalness: 0.35,
    roughness: 0.22,
  });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 24), accentMat);
  nose.position.y = 0.78;
  rocket.add(nose);

  // Glowing sky-blue round porthole window + metallic rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.03, 12, 24),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.2 })
  );
  rim.position.set(0, 0.16, 0.29);
  rocket.add(rim);

  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.115, 20),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  glass.position.set(0, 0.16, 0.295);
  rocket.add(glass);

  // 3 sleek aerodynamic tail fins
  const finGeo = new THREE.BoxGeometry(0.06, 0.42, 0.34);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const fin = new THREE.Mesh(finGeo, accentMat);
    fin.position.set(Math.sin(a) * 0.36, -0.38, Math.cos(a) * 0.36);
    fin.rotation.y = a;
    rocket.add(fin);
  }

  // Dark metallic engine nozzle
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.8, roughness: 0.35 })
  );
  nozzle.position.y = -0.6;
  rocket.add(nozzle);

  // Animated multi-layer rocket flame
  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.78, 16),
    new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.88 })
  );
  flameOuter.rotation.x = Math.PI;
  flameOuter.position.y = -1.06;
  flameOuter.name = 'flameOuter';
  rocket.add(flameOuter);

  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.5, 16),
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.95 })
  );
  flameInner.rotation.x = Math.PI;
  flameInner.position.y = -0.94;
  flameInner.name = 'flameInner';
  rocket.add(flameInner);

  return rocket;
}

/**
 * Builds 3 distinct, realistic 3D Space Debris models:
 * 0: Broken Satellite (metallic foil body + cracked blue solar wings + antenna)
 * 1: Derelict Rocket Booster Stage (charred cylinder + dark nozzle + hazard band)
 * 2: Jagged Scorched Asteroid / Hull Debris
 */
function createRealisticDebris(variant) {
  const g = new THREE.Group();

  if (variant === 0) {
    // Broken Satellite with solar panels!
    const foilMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      metalness: 0.78,
      roughness: 0.34,
      flatShading: true,
    });
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), foilMat);
    g.add(core);

    const panelMat = new THREE.MeshStandardMaterial({
      color: '#1d4ed8',
      emissive: '#1e3a8a',
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.25,
    });
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.04), panelMat);
    leftWing.position.set(-0.78, 0, 0);
    leftWing.rotation.z = 0.14; // slightly bent/damaged
    g.add(leftWing);

    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.36, 0.04), panelMat);
    rightWing.position.set(0.66, 0.06, 0);
    rightWing.rotation.z = -0.25; // snapped wing!
    g.add(rightWing);

    const dish = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.14, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide })
    );
    dish.position.set(0, 0.38, 0);
    dish.rotation.x = 0.5;
    g.add(dish);
  } else if (variant === 1) {
    // Derelict Rocket Booster Stage!
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.72,
      roughness: 0.38,
      flatShading: true,
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.05, 18), metalMat);
    g.add(tank);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.335, 0.335, 0.18, 18),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 })
    );
    band.position.y = 0.22;
    g.add(band);

    const bell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.85, roughness: 0.4 })
    );
    bell.position.y = -0.62;
    g.add(bell);
  } else {
    // Jagged Tumbling Space Rock / Debris Chunk!
    const geo = new THREE.DodecahedronGeometry(0.5, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const bump = 0.78 + Math.abs(Math.sin(x * 7 + y * 5 + z * 9)) * 0.38;
      pos.setXYZ(i, x * bump, y * bump, z * bump);
    }
    geo.computeVertexNormals();
    const rock = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.88,
        metalness: 0.2,
        flatShading: true,
      })
    );
    g.add(rock);
  }

  return g;
}

/**
 * 3D Vertical Rocket Ascent — Dodge Realistic Space Debris!
 * - Rocket blasts straight upward through space while realistic broken satellites,
 *   derelict rocket boosters, and jagged asteroids tumble downward!
 * - Progressive Levels (LV.1 -> LV.2 -> LV.3): faster speed & more debris!
 * - Teaches kids about Earth's orbital debris zones along the ascent!
 */
export default function SpaceGames3D({
  soundEnabled,
  onEcoGameOver,
  leaderboard = [],
  inferenceMode = 'PREFER_ON_DEVICE',
  simulateOffline = false,
  onAiUsed,
}) {
  const hostRef = useRef(null);

  const getStageDuration = (lv) => 6 + lv * 2; // Lv1: 8s -> Lv2: 10s ... Lv10: 26s!

  const [boothStarted, setBoothStarted] = useState(false);
  const [callsign, setCallsign] = useState(() => {
    try {
      return localStorage.getItem('minddiorama_callsign') || 'SkyPilot';
    } catch {
      return 'SkyPilot';
    }
  });
  const [running, setRunning] = useState(false);
  const [altitudeKm, setAltitudeKm] = useState(0);
  const [level, setLevel] = useState(1);
  const [shields, setShields] = useState(1);
  const [timeLeft, setTimeLeft] = useState(getStageDuration(1));
  const [stageCleared, setStageCleared] = useState(false);
  const [finished, setFinished] = useState(false);
  const bestScore = leaderboard.reduce((mx, r) => Math.max(mx, r.score || 0), 0);

  const handleLaunchBooth = (e) => {
    if (e) e.preventDefault();
    const cleanName = callsign.trim() || 'SkyPilot';
    setCallsign(cleanName);
    try {
      localStorage.setItem('minddiorama_callsign', cleanName);
    } catch {
      // ignore
    }
    setBoothStarted(true);
    setRunning(true);
    if (soundEnabled) playCorrectSound();
  };

  // Hybrid AI Personalized Mission Debrief + Interactive Visual Eco-Choice!
  const [aiDebrief, setAiDebrief] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [pickedEcoChoice, setPickedEcoChoice] = useState(null);

  const getZoneTip = (lv) => {
    if (lv <= 3) return `🚀 Stage ${lv}/10 · LEO · Dodge broken satellites & rocket boosters`;
    if (lv <= 6) return `⚡ Stage ${lv}/10 · MEO · Speeding up! Denser orbital debris ahead`;
    if (lv <= 9) return `🔥 Stage ${lv}/10 · Kessler Danger Zone · High-speed debris storm!`;
    return `🌌 FINAL STAGE 10/10 · Break through into clean deep space!`;
  };

  const stateRef = useRef({ running, level, soundEnabled });
  useEffect(() => {
    stateRef.current = { running, level, soundEnabled };
  }, [running, level, soundEnabled]);

  // Per-stage countdown: when a stage timer hits 0, celebrate STAGE CLEAR!
  useEffect(() => {
    if (!running || stageCleared || finished) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        const next = t - 1;
        if (next <= 0) {
          clearInterval(timer);
          setRunning(false);
          if (stateRef.current.level >= 10) {
            setFinished(true);
            if (stateRef.current.soundEnabled) playVictoryFanfare();
          } else {
            setStageCleared(true);
            if (stateRef.current.soundEnabled) playBingoSound();
          }
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, stageCleared, finished]);

  useEffect(() => {
    if (!finished) return;
    if (altitudeKm > 0) {
      onEcoGameOver?.({ score: altitudeKm, debris: level, callsign: callsign.trim() || 'SkyPilot' });
    }
    setAiLoading(true);
    setPickedEcoChoice(null);
    generateMissionDebrief({
      altitudeKm,
      level,
      survived: shields > 0,
      inferenceMode,
      simulateOffline,
    })
      .then((res) => {
        setAiDebrief(res);
        onAiUsed?.(res.source === 'cloud' ? 'cloud' : 'on-device');
      })
      .finally(() => setAiLoading(false));
  }, [finished]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    camera.position.set(0, 0.4, 12.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Crisp 3-point space lighting so metallic satellites & rocket gleam!
    scene.add(new THREE.AmbientLight('#cbd5e1', 0.75));
    const sunLight = new THREE.DirectionalLight('#fff7ed', 2.4);
    sunLight.position.set(8, 10, 12);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.3);
    rimLight.position.set(-8, -4, 6);
    scene.add(rimLight);

    // High-speed downward rushing starfield (creates exhilarating upward rocket blast feeling!)
    const starCount = 900;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 32;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      starPos[i * 3 + 2] = -2 - Math.random() * 24;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.12, transparent: true, opacity: 0.85 })
    );
    scene.add(starField);

    // Our Hero 3D Upward-Blasting Rocket!
    const rocket = create3DRocket();
    rocket.position.set(0, -3.2, 0);
    scene.add(rocket);

    // Pool of 16 Realistic 2.5D Retro-Styled Space Debris Obstacles (scales from 4 in Lv1 -> 16 in Lv10!)
    const debrisPool = [];
    for (let i = 0; i < 16; i++) {
      const mesh = createRealisticDebris(i % 3);
      mesh.position.set((Math.random() - 0.5) * 11.6, 6.8 + i * 1.95, 0);
      scene.add(mesh);
      debrisPool.push({
        mesh,
        speed: 2.6 + Math.random() * 1.4,
        driftX: (Math.random() - 0.5) * 0.65,
        rotX: (Math.random() - 0.5) * 1.8,
        rotY: (Math.random() - 0.5) * 1.8,
        hitRadius: i % 3 === 0 ? 0.78 : 0.64,
      });
    }

    // Weighted Retro Arcade Steering: mostly Left/Right, small controlled vertical range!
    const rocketTarget = { x: 0, y: -3.2 };
    const keys = {};

    const onKeyDown = (e) => {
      keys[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e) => {
      keys[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      // Smooth horizontal control (-5.8..5.8) + tight subtle vertical nudge (-3.85..-2.25)
      rocketTarget.x = Math.max(-5.8, Math.min(5.8, nx * 5.9));
      rocketTarget.y = Math.max(-3.85, Math.min(-2.25, -3.1 + ny * 0.85));
    };
    const dom = renderer.domElement;
    dom.style.cursor = 'crosshair';
    dom.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let lastT = performance.now();
    let elapsed = 0;
    let invuln = 0;
    let scoreAccum = 0;
    let rafId = null;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      elapsed += dt;
      if (invuln > 0) invuln -= dt;

      const curLevel = stateRef.current.level;
      // Progressive 10-stage speed ramp: 1.0x at Lv1 -> 2.62x at Lv10
      const speedMult = 1.0 + (curLevel - 1) * 0.18;

      // Star streaks rush downward fast to sell upward rocket speed!
      const sAttr = starGeo.attributes.position;
      const starSpeed = stateRef.current.running ? 9.5 * speedMult : 1.5;
      for (let i = 0; i < starCount; i++) {
        let sy = sAttr.getY(i) - starSpeed * dt;
        if (sy < -13) sy = 13;
        sAttr.setY(i, sy);
      }
      sAttr.needsUpdate = true;

      // Flickering rocket exhaust flame
      const fOut = rocket.getObjectByName('flameOuter');
      const fIn = rocket.getObjectByName('flameInner');
      if (fOut) fOut.scale.set(1, 0.85 + Math.sin(elapsed * 32) * 0.28, 1);
      if (fIn) fIn.scale.set(1, 0.85 + Math.cos(elapsed * 40) * 0.25, 1);

      if (stateRef.current.running) {
        // Weighted keyboard steering (left/right primary, subtle up/down)
        if (keys['arrowleft'] || keys['a']) rocketTarget.x -= 6.2 * dt;
        if (keys['arrowright'] || keys['d']) rocketTarget.x += 6.2 * dt;
        if (keys['arrowup'] || keys['w']) rocketTarget.y += 2.6 * dt;
        if (keys['arrowdown'] || keys['s']) rocketTarget.y -= 2.6 * dt;
        rocketTarget.x = Math.max(-5.8, Math.min(5.8, rocketTarget.x));
        rocketTarget.y = Math.max(-3.85, Math.min(-2.25, rocketTarget.y));

        // Grounded inertial damping (higher resistance so it never feels floaty!)
        const prevX = rocket.position.x;
        const dx = Math.max(-0.22, Math.min(0.22, (rocketTarget.x - rocket.position.x) * 0.085));
        const dy = Math.max(-0.1, Math.min(0.1, (rocketTarget.y - rocket.position.y) * 0.075));
        rocket.position.x += dx;
        rocket.position.y += dy;
        rocket.rotation.z = -(rocket.position.x - prevX) * 1.15;
        rocket.rotation.y = (rocket.position.x - prevX) * 0.7;

        // Blink briefly while invulnerable after hit
        rocket.visible = invuln <= 0 || Math.floor(elapsed * 18) % 2 === 0;

        // Climb altitude score continuously!
        scoreAccum += dt * 35 * (1 + curLevel * 0.25);
        if (scoreAccum >= 10) {
          const add = Math.floor(scoreAccum);
          scoreAccum -= add;
          setAltitudeKm((k) => k + add);
        }

        // Active debris scales smoothly from 4 (Lv1) up to 16 (Lv10)!
        const activeCount = Math.min(debrisPool.length, 3 + Math.round(curLevel * 1.3));
        debrisPool.forEach((d, idx) => {
          const active = idx < activeCount;
          d.mesh.visible = active;
          if (!active) return;

          d.mesh.position.y -= d.speed * speedMult * dt;
          d.mesh.position.x += d.driftX * speedMult * dt;
          d.mesh.rotation.x += d.rotX * dt;
          d.mesh.rotation.y += d.rotY * dt;

          if (d.mesh.position.y < -6.2) {
            d.mesh.position.set((Math.random() - 0.5) * 12.2, 6.8 + Math.random() * 2.8, 0);
          }

          // Collision check
          if (invuln <= 0) {
            const dist = d.mesh.position.distanceTo(rocket.position);
            if (dist < d.hitRadius) {
              invuln = 1.3;
              d.mesh.position.set((Math.random() - 0.5) * 12.2, 7.2, 0);
              if (stateRef.current.soundEnabled) playHitSound();
              setShields((sh) => {
                const next = sh - 1;
                if (next <= 0) {
                  setRunning(false);
                  setFinished(true);
                }
                return Math.max(0, next);
              });
            }
          }
        });
      } else {
        rocket.visible = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      if (dom.parentNode === host) host.removeChild(dom);
      renderer.dispose();
    };
  }, []);

  const handleNextStage = () => {
    const nextLv = Math.min(10, level + 1);
    setLevel(nextLv);
    setTimeLeft(getStageDuration(nextLv));
    setStageCleared(false);
    setRunning(true);
  };

  const handleRestart = () => {
    setAltitudeKm(0);
    setLevel(1);
    setShields(1);
    setTimeLeft(getStageDuration(1));
    setStageCleared(false);
    setFinished(false);
    setAiDebrief(null);
    setPickedEcoChoice(null);
    setBoothStarted(true);
    setRunning(true);
  };

  return (
    <div className="canvas-stage">
      <div className="canvas-host" ref={hostRef} />

      <div className="eco-hud booth-hud">
        <div className="eco-stat">
          <span>PILOT</span>
          <strong>{callsign || 'SkyPilot'}</strong>
        </div>
        <div className="eco-stat">
          <span>STAGE</span>
          <strong>{level}/10</strong>
        </div>
        <div className="eco-stat">
          <span>ALTITUDE</span>
          <strong>{altitudeKm} km</strong>
        </div>
        <div className="eco-stat">
          <span>BEST</span>
          <strong>{Math.max(bestScore, altitudeKm)} km</strong>
        </div>
        <div className="eco-stat">
          <span>TIME</span>
          <strong>{timeLeft}s</strong>
        </div>
      </div>

      {/* 3-Second Booth Arcade Attract & Callsign Launch Screen */}
      {!boothStarted && !finished && !stageCleared && (
        <div className="bingo-overlay-card booth-launch-card">
          <div className="booth-arcade-badge">☁️ SKY&apos;S THE LIMIT · BOOTH ARCADE</div>
          <h2>3D Eco-Rocket Blitz</h2>
          <p className="booth-sub">
            Steer with <strong>Mouse</strong> or <strong>A / D / Arrows</strong> · Dodge tumbling satellites &amp; boosters across 10 accelerating stages!
          </p>
          <form className="booth-callsign-form" onSubmit={handleLaunchBooth}>
            <input
              type="text"
              maxLength={14}
              placeholder="Enter Pilot Callsign..."
              value={callsign}
              onChange={(e) => setCallsign(e.target.value)}
            />
            <button type="submit" className="btn-primary booth-launch-btn">
              🚀 LAUNCH FLIGHT
            </button>
          </form>
          <div className="booth-record-pill">🏆 Current Booth Record: <strong>{bestScore} km</strong> · 1 Hit = Mission Over</div>
        </div>
      )}

      {boothStarted && !finished && !stageCleared && (
        <div className="eco-tip-bar">{getZoneTip(level)}</div>
      )}

      {boothStarted && !finished && !stageCleared && (
        <div className="stage-hint">
          Move mouse (or A / D / Arrows) to dodge satellites, boosters &amp; asteroids · 1 Hit = Mission Over
        </div>
      )}

      {/* Stage Clear Celebration */}
      {stageCleared && !finished && (
        <div className="bingo-overlay-card">
          <div className="bingo-badge">🎉 STAGE {level} CLEAR!</div>
          <h2>{altitudeKm} km</h2>
          <p>
            Next up: <strong>Stage {level + 1}/10</strong> ({getStageDuration(level + 1)}s · Faster &amp; Denser Debris)
          </p>
          <button className="btn-primary" onClick={handleNextStage}>
            Launch Stage {level + 1} 🚀
          </button>
        </div>
      )}

      {/* Ending: Hybrid AI Personalized Mission Debrief + Visual Eco-Choice + Leaderboard */}
      {finished && (
        <div className="bingo-overlay-card ending-eco-card">
          <div className="bingo-badge">
            {shields > 0 ? '🏆 YOU WIN! Escaped the Debris Belt!' : '💥 Hit Orbital Debris! 1 Hit = Game Over'}
          </div>
          <h2>{altitudeKm} km · Stage {level}/10</h2>

          {/* Hybrid AI Mission Debrief */}
          <div className="eco-ending-fact">
            <div className="eco-ending-title">
              ✨ AI Astronaut Debrief
              {aiDebrief?.providerLabel && <span className="ai-mini-badge">{aiDebrief.providerLabel}</span>}
            </div>
            {aiLoading ? (
              <p>Analyzing your flight telemetry...</p>
            ) : aiDebrief ? (
              <>
                <p>{aiDebrief.debrief}</p>
                {aiDebrief.choices && (
                  <div className="eco-visual-choices">
                    <div className="eco-q-label">{aiDebrief.question}</div>
                    <div className="eco-choice-grid">
                      {aiDebrief.choices.map((ch, idx) => (
                        <button
                          key={idx}
                          className={`eco-choice-tile ${pickedEcoChoice === idx ? 'picked' : ''}`}
                          onClick={() => {
                            setPickedEcoChoice(idx);
                            if (soundEnabled) playCorrectSound();
                          }}
                        >
                          <span className="eco-tile-icon">{ch.icon}</span>
                          <span className="eco-tile-label">{ch.label}</span>
                        </button>
                      ))}
                    </div>
                    {pickedEcoChoice !== null && aiDebrief.choices[pickedEcoChoice]?.reply && (
                      <div className="eco-choice-reply">
                        🌍 {aiDebrief.choices[pickedEcoChoice].reply}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Compact Top-3 Altitude Leaderboard */}
          {leaderboard.length > 0 && (
            <div className="ending-lb">
              <div className="ending-lb-title">🏆 Altitude Leaderboard</div>
              {leaderboard.slice(0, 3).map((row, i) => (
                <div key={i} className="lb-row">
                  <span className="lb-rank">#{i + 1}</span>
                  <span className="lb-name">{row.name}</span>
                  <span className="lb-score">{row.score} km</span>
                </div>
              ))}
            </div>
          )}

          <button className="btn-primary" onClick={handleRestart}>
            Launch Again 🚀
          </button>
        </div>
      )}
    </div>
  );
}
