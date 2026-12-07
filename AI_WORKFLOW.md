# Best AI-Powered Workflow Story — Building MindDiorama: Sky's The Limit 3D Booth Arcade with JetBrains WebStorm & AI

> Companion case study for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026** (Category 3: Event Mini Game + Bonus Prize: Best AI-Powered Workflow Story).

## 1. The Challenge
Designing a browser-based **3D booth mini-game** for a live esports event comes with strict constraints:
- **3-second pickup**: Walk-up attendees need zero tutorials — glance at the screen, grab the mouse/keyboard, and blast off.
- **60 FPS visual spectacle**: Must look eye-catching from 10 feet away on a booth display (our Naked-Eye 3D Solar System breakout + retro 3D upward-blasting rocket with tumbling satellites, derelict boosters, and asteroids).
- **Replayable booth competition**: Live callsign entry + persistent Booth Leaderboard + instant AI post-game Astronaut Debrief that runs even on crowded, unreliable convention-hall Wi-Fi.

## 2. How JetBrains WebStorm + AI Accelerated Our Build
We combined **JetBrains WebStorm** (code intelligence, refactoring, live Vite dev server inspection, and commit management) with AI-assisted iteration across four key engineering milestones:

1. **Rapid Three.js Scene & Shader Prototyping**:
   - Using WebStorm's instant TypeScript/JS symbol navigation and AI pair-programming, we iterated on custom GLSL magma shaders, flat-shaded retro 3D orbital debris geometry (`SpaceGames3D.jsx`), and a two-canvas naked-eye 3D breakout pipeline (`NakedEyeSolarOpening.jsx`) in hours instead of days.
2. **Eliminating Subtle WebGL Texture Cache Bugs**:
   - During rapid booth-replay testing ("Replay 3D Breakout"), cached `THREE.CanvasTexture` instances bound to a disposed `WebGLRenderer` occasionally flashed white planes on second mount. WebStorm's call-hierarchy search pinpointed the exact module-scoped cache lifecycle so we refactored to cache pure 2D canvases and mint fresh per-context textures on mount.
3. **Offline-Resilient Hybrid AI Debrief (`Firebase AI Logic`)**:
   - Convention-hall Wi-Fi is notoriously flaky. We wired `InferenceMode.PREFER_ON_DEVICE` (Chrome Gemini Nano) with automatic Cloud Gemini 3.5 Flash-Lite fallback and a local telemetry engine so every booth player gets an instant, personalized flight debrief and orbital-cleanup choice in `<200ms` — online or completely offline.
4. **Automated 1080p End-to-End Verification**:
   - We paired JetBrains project structure with automated headless Chromium verification to stress-test multi-stage rocket collisions, leaderboard ranking, and repeated breakout replays at 1920×1080.

## 3. Key Takeaways
- **AI excels at generating 3D procedural geometry and rapid UI variations**, while **JetBrains WebStorm** keeps the React + Three.js codebase clean, modular, and debuggable under tight hackathon deadlines.
- Separating booth attract-mode UX (one-click launch, live callsign leaderboard, crisp Cloud9 sky-blue HUD) from the underlying WebGL loop let us turn a 3D space explorer into a true convention-ready arcade hit.
