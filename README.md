# MindDiorama 🐾🌌 — Naked-Eye 3D Space Explorer & Eco-Rocket (Firebase Hybrid AI)

> Built for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026** (Category 3: Event Mini Game + Bonus Prize: Best AI-Powered Workflow Story).  
> **Live Booth Demo:** https://mind-diorama-3d.web.app  
> **AI + JetBrains Case Study:** [AI_WORKFLOW.md](./AI_WORKFLOW.md) · **License:** [MIT](./LICENSE)  
> A 3-second-pickup naked-eye 3D space arcade & booth mini-game featuring a 10-stage 3D Eco-Rocket Blitz with live callsign leaderboard, PBR 3D cutaway planets, and **Astro-Cai** powered by offline-ready **Firebase AI Logic Hybrid Inference**.

## ✨ Highlights
1. **Naked-Eye 3D Solar System Breakout Opening**: 8 photorealistic Solar System planets orbiting on multi-layered 3D paths inside a recessed obsidian window on a bright studio stage—click any planet to trigger a 2-wave 3D camera-lens breakout with real cast drop shadows and hyperspace audio.
2. **PBR 3D Cutaway Worlds & Live Shaders**: Explore Earth, Saturn, and The Moon up close—featuring live GLSL animated flowing magma, reflective metallic liquid cores, glossy oceans vs. sculpted 3D mountains, and interactive 3D Layer Hunt missions.
3. **Astro-Cai Space Shiba Companion (`PREFER_ON_DEVICE`)**:
   - **Floating Hybrid AI Chat Buddy**: Always-on playful science Q&A for kids, automatically preferring Chrome's on-device **Gemini Nano** (`$0`, offline-ready) with seamless **Cloud Gemini 3.5 Flash-Lite** fallback.
   - **Gravity Jump & Space Weight Toy**: Tactile gravity sandbox where Astro-Cai jumps 6× higher on the Moon + one-tap On-Device AI explanations.
   - **Visual-First Quiz & 4-Badge Space Passport**: Icon-first non-repeating quizzes with studio voice cheering.
4. **10-Stage Retro 3D Eco-Rocket Debris Dodger**: Dodge realistic tumbling broken satellites, derelict rocket boosters, and asteroids (one hit = mission over!) across 10 accelerating stages, ending with an **On-Device AI Astronaut Debrief**, interactive real-world ESA/NASA cleanup tool choices, and a Hybrid Leaderboard.
5. **Cloud Gemini Custom 3D World Generator (`ONLY_IN_CLOUD`)**: Type any cosmic object (e.g., *Black Hole*, *The Sun*, *Mars*) to synthesize a brand-new 3D cutaway world on demand—then switch to **Offline Mode** and keep exploring with on-device Gemini Nano!

## 🧠 Firebase AI Logic Hybrid Architecture

| Feature | Mode | Why Hybrid? |
|---|---|---|
| **Astro-Cai Chat & Layer Stories** | `InferenceMode.PREFER_ON_DEVICE` | Zero latency, `$0` cost, works in offline classrooms/flights; auto-falls back to Cloud Gemini when Gemini Nano isn't present. |
| **Offline Classroom Mode** | `InferenceMode.ONLY_ON_DEVICE` | Guarantees strict offline & privacy-preserving inference on-device. |
| **Post-Game AI Eco Debrief** | `InferenceMode.PREFER_ON_DEVICE` | Instant personalized mission feedback & space-debris cleanup challenge right after Rocket Dodge ends. |
| **Custom 3D World Synthesis** | `InferenceMode.ONLY_IN_CLOUD` | Uses Cloud Gemini 3.5 Flash-Lite structured JSON generation to create brand-new multi-layer 3D worlds dynamically. |

## 🚀 Run Locally

```bash
npm install
cp .env.example .env
# Fill in your Firebase Web App config in .env (with Firebase AI Logic -> Gemini Developer API enabled)
npm run dev
```

## 📦 Build & Deploy to Firebase Hosting

```bash
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

## License
MIT
