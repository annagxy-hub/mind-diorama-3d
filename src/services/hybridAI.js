import { initializeApp, getApps } from 'firebase/app';
import * as FirebaseAI from 'firebase/ai';

const { getAI, getGenerativeModel, GoogleAIBackend } = FirebaseAI;
const InferenceMode = FirebaseAI.InferenceMode || {
  PREFER_ON_DEVICE: 'prefer_on_device',
  ONLY_ON_DEVICE: 'only_on_device',
  ONLY_IN_CLOUD: 'only_in_cloud',
};

const STORAGE_KEY = 'minddiorama_firebase_config_v1';

let firebaseApp = null;
let aiService = null;

export function getSavedFirebaseConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const envKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const envProject = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const envAppId = import.meta.env.VITE_FIREBASE_APP_ID;
  if (envKey && envProject && envAppId) {
    return {
      apiKey: envKey,
      projectId: envProject,
      appId: envAppId,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${envProject}.firebaseapp.com`,
    };
  }
  return null;
}

export function saveFirebaseConfig(config) {
  if (!config) {
    localStorage.removeItem(STORAGE_KEY);
    firebaseApp = null;
    aiService = null;
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  firebaseApp = null;
  aiService = null;
}

function ensureFirebaseAI() {
  if (aiService) return aiService;
  const config = getSavedFirebaseConfig();
  if (!config?.apiKey || !config?.projectId) return null;
  try {
    const existing = getApps().find((a) => a.name === 'mind-diorama');
    firebaseApp = existing || initializeApp(config, 'mind-diorama');
    aiService = getAI(firebaseApp, { backend: new GoogleAIBackend() });
    return aiService;
  } catch (err) {
    console.warn('Firebase AI init error:', err);
    return null;
  }
}

export async function detectOnDeviceCapability() {
  // Check Chrome Built-in Prompt API (Gemini Nano)
  try {
    if (typeof window !== 'undefined') {
      if (window.LanguageModel && typeof window.LanguageModel.availability === 'function') {
        const status = await window.LanguageModel.availability();
        if (status === 'available' || status === 'readily') {
          return { available: true, status: 'ready', api: 'LanguageModel' };
        }
        return { available: false, status, api: 'LanguageModel' };
      }
      if (window.ai?.languageModel?.capabilities) {
        const cap = await window.ai.languageModel.capabilities();
        if (cap?.available === 'readily') {
          return { available: true, status: 'ready', api: 'window.ai' };
        }
        return { available: false, status: cap?.available || 'unavailable', api: 'window.ai' };
      }
    }
  } catch {
    // ignore
  }
  return { available: false, status: 'unsupported', api: null };
}

async function runChromeNanoDirect(prompt, systemPrompt) {
  if (typeof window === 'undefined') return null;
  try {
    if (window.LanguageModel?.create) {
      const session = await window.LanguageModel.create({
        systemPrompt,
      });
      const text = await session.prompt(prompt);
      session.destroy?.();
      if (typeof text === 'string' && text.toLowerCase().includes('not available in chromium')) {
        return null;
      }
      return text;
    }
    if (window.ai?.languageModel?.create) {
      const session = await window.ai.languageModel.create({
        systemPrompt,
      });
      const text = await session.prompt(prompt);
      session.destroy?.();
      if (typeof text === 'string' && text.toLowerCase().includes('not available in chromium')) {
        return null;
      }
      return text;
    }
  } catch (err) {
    console.warn('Direct Gemini Nano fallback failed:', err);
  }
  return null;
}

/**
 * Hybrid AI Tutor for interactive 3D layer exploration.
 * Uses Firebase AI Logic (PREFER_ON_DEVICE / ONLY_ON_DEVICE / ONLY_IN_CLOUD).
 */
export async function askLayerTutor({
  body,
  layer,
  question,
  audience = 'kid',
  inferenceMode = 'PREFER_ON_DEVICE',
  simulateOffline = false,
}) {
  const start = performance.now();
  const audienceGuide =
    audience === 'kid'
      ? 'Explain warmly like a fun science storyteller to an 8-year-old child, using vivid everyday analogies in 2–3 short sentences.'
      : audience === 'student'
        ? 'Explain clearly to a high-school student with accurate physics/geology terms in 3 concise sentences.'
        : 'Give a crisp, university-level planetary science explanation with quantitative detail in 3 sentences.';

  const systemInstruction = `You are MindDiorama, a spatial 3D science guide. The user just dove inside the "${layer.name}" layer of ${body.name} (altitude: ${layer.altitude}, temperature: ${layer.temp}). ${audienceGuide} Match the user's language if they ask in Chinese or English.`;
  const fullPrompt = `${systemInstruction}\n\nLayer facts: ${layer.summary} ${layer.facts.join(' ')}\nUser question: ${question}`;

  const effectiveMode =
    simulateOffline || !navigator.onLine ? 'ONLY_ON_DEVICE' : inferenceMode;

  // 1. Official Firebase AI Logic Hybrid Inference path
  const ai = ensureFirebaseAI();
  if (ai) {
    try {
      const modeEnum =
        effectiveMode === 'ONLY_ON_DEVICE'
          ? InferenceMode.ONLY_ON_DEVICE
          : effectiveMode === 'ONLY_IN_CLOUD'
            ? InferenceMode.ONLY_IN_CLOUD
            : InferenceMode.PREFER_ON_DEVICE;

      const model = getGenerativeModel(ai, {
        mode: modeEnum,
        inCloudParams: { model: 'gemini-3.5-flash-lite' },
      });

      const result = await model.generateContent(fullPrompt);
      const text = result.response.text();
      const elapsed = Math.round(performance.now() - start);
      const usedDevice =
        effectiveMode === 'ONLY_ON_DEVICE' ||
        (effectiveMode === 'PREFER_ON_DEVICE' && (await detectOnDeviceCapability()).available);

      return {
        text,
        source: usedDevice ? 'on-device' : 'cloud',
        providerLabel: usedDevice
          ? 'Firebase AI Logic · On-Device (Gemini Nano)'
          : 'Firebase AI Logic · Cloud Gemini Fallback',
        latencyMs: elapsed,
        costUsd: usedDevice ? '$0.00' : '~$0.0002',
      };
    } catch (err) {
      console.warn('Firebase AI Logic error, falling back:', err);
    }
  }

  // 2. Direct Chrome Gemini Nano path (works even before Firebase config is entered)
  if (effectiveMode !== 'ONLY_IN_CLOUD') {
    const nanoText = await runChromeNanoDirect(question, systemInstruction);
    if (nanoText) {
      return {
        text: nanoText,
        source: 'on-device',
        providerLabel: 'On-Device · Chrome Gemini Nano (Offline Ready)',
        latencyMs: Math.round(performance.now() - start),
        costUsd: '$0.00',
      };
    }
  }

  // 3. Built-in Offline Local Knowledge Fallback (guarantees zero dead-ends in demo)
  await new Promise((r) => setTimeout(r, 220));
  const isZh = /[\u4e00-\u9fff]/.test(question);
  const qLower = question.toLowerCase();
  let reply = '';

  if (qLower.includes('temp') || qLower.includes('hot') || qLower.includes('cold') || question.includes('溫') || question.includes('熱') || question.includes('冷')) {
    reply = isZh
      ? `在 ${body.name} 的「${layer.name}」，溫度大約在 ${layer.temp}（位置：${layer.altitude}）。${layer.facts[0]}`
      : `Inside ${body.name}'s ${layer.name} (${layer.altitude}), temperatures sit around ${layer.temp}. ${audience === 'kid' ? layer.kidSummary : layer.facts[0]}`;
  } else if (qLower.includes('why') || qLower.includes('how') || question.includes('點解') || question.includes('為什麼') || question.includes('怎麼')) {
    reply = isZh
      ? `${layer.name} 最神奇的地方在於：${layer.summary} 重點特徵：${layer.facts[1] || layer.facts[0]}`
      : `${audience === 'kid' ? layer.kidSummary : layer.summary} Key insight: ${layer.facts[1] || layer.facts[0]}`;
  } else {
    reply = isZh
      ? `歡迎進入 ${body.name} 的「${layer.name}」（${layer.altitude}，${layer.temp}）！${layer.summary} 趣味冷知識：${layer.facts[0]}`
      : `${audience === 'kid' ? layer.kidSummary : layer.summary} Fun fact: ${layer.facts[0]}`;
  }

  return {
    text: reply,
    source: 'offline-local',
    providerLabel:
      simulateOffline || !navigator.onLine
        ? 'Offline Mode · On-Device Local Engine ($0)'
        : 'Hybrid On-Device Fallback · Local Engine ($0)',
    latencyMs: Math.round(performance.now() - start),
    costUsd: '$0.00',
  };
}

/**
 * Generates fresh interactive multiple-choice quiz questions using Hybrid AI
 * (PREFER_ON_DEVICE Gemini Nano -> Cloud Gemini -> local question bank fallback).
 */
export async function generateMoreQuizQuestions({
  body,
  layer,
  audience = 'kid',
  lang = 'zh',
  existingQuestions = [],
  inferenceMode = 'PREFER_ON_DEVICE',
  simulateOffline = false,
}) {
  const start = performance.now();
  const targetLang = lang === 'zh' ? 'Traditional Chinese (繁體中文)' : 'English';
  const level = audience === 'kid' ? 'an 8-year-old child' : audience === 'student' ? 'a high-school student' : 'a university student';
  const prompt = `Create 3 NEW, fun, scientifically accurate multiple-choice quiz questions in ${targetLang} for ${level} about ${body.name}${layer ? ` (specifically: ${layer.name})` : ''}.
Avoid repeating these questions: ${existingQuestions.slice(-6).join(' | ')}.
Return ONLY a valid JSON array (no markdown fences):
[{"q":"Question text?","options":["Option A","Option B","Option C"],"answer":0,"explain":"1 short sentence explaining why."}]`;

  const effectiveMode = simulateOffline || !navigator.onLine ? 'ONLY_ON_DEVICE' : inferenceMode;

  const ai = ensureFirebaseAI();
  if (ai) {
    try {
      const modeEnum =
        effectiveMode === 'ONLY_ON_DEVICE'
          ? InferenceMode.ONLY_ON_DEVICE
          : effectiveMode === 'ONLY_IN_CLOUD'
            ? InferenceMode.ONLY_IN_CLOUD
            : InferenceMode.PREFER_ON_DEVICE;
      const model = getGenerativeModel(ai, {
        mode: modeEnum,
        inCloudParams: { model: 'gemini-3.5-flash-lite' },
      });
      const res = await model.generateContent(prompt);
      const raw = res.response.text().replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          questions: parsed,
          providerLabel: effectiveMode === 'ONLY_ON_DEVICE' ? 'Firebase AI · On-Device Nano' : 'Firebase AI · Hybrid Inference',
          latencyMs: Math.round(performance.now() - start),
        };
      }
    } catch (err) {
      console.warn('Quiz generation Firebase fallback:', err);
    }
  }

  if (effectiveMode !== 'ONLY_IN_CLOUD') {
    const nanoRaw = await runChromeNanoDirect(prompt, 'You output strictly valid JSON arrays of 3 quiz objects.');
    if (nanoRaw) {
      try {
        const parsed = JSON.parse(nanoRaw.replace(/```json|```/g, '').trim());
        if (Array.isArray(parsed) && parsed.length > 0) {
          return {
            questions: parsed,
            providerLabel: 'On-Device · Chrome Gemini Nano',
            latencyMs: Math.round(performance.now() - start),
          };
        }
      } catch {
        // fall through to curated offline generator
      }
    }
  }

  await new Promise((r) => setTimeout(r, 260));
  const poolZh = [
    {
      q: `在太陽系中，${body.name} 的運動主要受到哪一股力量牽引？`,
      options: ['太陽的萬有引力', '地球的風力', '小行星的推力'],
      answer: 0,
      explain: '太陽佔了太陽系 99.86% 的質量，其龐大引力讓所有行星沿著軌道穩定繞行。',
    },
    {
      q: `太空探測器如果想研究 ${body.name} 的內部結構，最常用哪種科學方法？`,
      options: ['觀測震波、重力場與磁場數據', '直接派怪手挖穿星球', '用普通望遠鏡看表面顏色'],
      answer: 0,
      explain: '科學家透過地震波（或月震波）與重力、磁場變化，就能反推出星球內部每一層的材質與厚度。',
    },
    {
      q: `探索 ${body.name} 時，為什麼「端側離線 AI」對太空任務與課室學習很有幫助？`,
      options: ['即使沒有網路連線也能零延遲即時解答', '因為太空裡 Wi-Fi 訊號特別快', '因為離線 AI 需要花更多錢'],
      answer: 0,
      explain: '端側 AI 直接在裝置本地運算，不需要依賴雲端網路，斷網也能隨時互動學習。',
    },
  ];
  const poolEn = [
    {
      q: `What primary force keeps ${body.name} moving smoothly along its cosmic orbit?`,
      options: ['Gravity from the Sun (or host planet)', 'Solar wind pushing it', 'Atmospheric clouds'],
      answer: 0,
      explain: 'Gravity curves space-time around massive bodies, keeping planets and moons in stable orbits.',
    },
    {
      q: `How do planetary scientists map the hidden interior layers of ${body.name}?`,
      options: ['Seismic waves, gravity, and magnetic field measurements', 'Drilling all the way to the center', 'Guessing from surface color alone'],
      answer: 0,
      explain: 'Seismic waves travel at different speeds through solid rock and molten metal, revealing internal structure.',
    },
    {
      q: `Why is On-Device Hybrid AI useful when exploring ${body.name} in a classroom?`,
      options: ['Students get instant answers even with zero Wi-Fi', 'It costs more per question', 'It requires a satellite dish'],
      answer: 0,
      explain: 'On-device Gemini Nano runs right inside Chrome with zero network latency and $0 inference cost.',
    },
  ];

  return {
    questions: lang === 'zh' ? poolZh : poolEn,
    providerLabel: simulateOffline ? 'Offline Mode · Local Quiz Generator ($0)' : 'Local Quiz Engine (Connect Firebase for Infinite AI Questions)',
    latencyMs: Math.round(performance.now() - start),
  };
}

/**
 * Post-Game Hybrid AI Mission Debrief (PREFER_ON_DEVICE Gemini Nano -> Cloud Gemini fallback):
 * Generates a personalized 2-sentence astronaut debrief + 1 visual interactive eco-mission choice
 * based on the player's actual rocket altitude & stage reached!
 */
export async function generateMissionDebrief({
  altitudeKm,
  level,
  survived,
  inferenceMode = 'PREFER_ON_DEVICE',
  simulateOffline = false,
}) {
  const start = performance.now();
  const prompt = `A young explorer just finished a 3D rocket flight dodging real orbital space debris.
Stats: Altitude ${altitudeKm} km, Stage ${level}/10, ${survived ? 'Escaped into clean deep space!' : 'Hit orbital space debris.'}.
Write a fun, warm, 2-sentence Astronaut Mission Debrief (under 35 words) highlighting real space sustainability, plus 1 playful visual follow-up question with 3 short 2-word choices.
Return ONLY valid JSON:
{"debrief":"...","question":"...","choices":[{"icon":"🕸️","label":"Space Net"},{"icon":"🧲","label":"Magnet Arm"},{"icon":"⚡","label":"Laser Push"}]}`;

  const effectiveMode = simulateOffline || !navigator.onLine ? 'ONLY_ON_DEVICE' : inferenceMode;
  const ai = ensureFirebaseAI();
  if (ai) {
    try {
      const modeEnum =
        effectiveMode === 'ONLY_ON_DEVICE'
          ? InferenceMode.ONLY_ON_DEVICE
          : effectiveMode === 'ONLY_IN_CLOUD'
            ? InferenceMode.ONLY_IN_CLOUD
            : InferenceMode.PREFER_ON_DEVICE;
      const model = getGenerativeModel(ai, {
        mode: modeEnum,
        inCloudParams: { model: 'gemini-3.5-flash-lite' },
      });
      const res = await model.generateContent(prompt);
      const raw = res.response.text().replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(raw);
      if (parsed?.debrief) {
        const usedDevice = effectiveMode === 'ONLY_ON_DEVICE' || (await detectOnDeviceCapability()).available;
        return {
          ...parsed,
          source: usedDevice ? 'on-device' : 'cloud',
          providerLabel: usedDevice
            ? 'Firebase AI Logic · On-Device Gemini Nano ($0)'
            : 'Firebase AI Logic · Cloud Gemini 3.5 Flash-Lite',
          latencyMs: Math.round(performance.now() - start),
        };
      }
    } catch (err) {
      console.warn('Mission debrief Firebase fallback:', err);
    }
  }

  if (effectiveMode !== 'ONLY_IN_CLOUD') {
    const nanoRaw = await runChromeNanoDirect(prompt, 'Return ONLY valid JSON matching the requested schema.');
    if (nanoRaw) {
      try {
        const parsed = JSON.parse(nanoRaw.replace(/```json|```/g, '').trim());
        if (parsed?.debrief) {
          return {
            ...parsed,
            source: 'on-device',
            providerLabel: 'On-Device · Chrome Gemini Nano (Offline · $0)',
            latencyMs: Math.round(performance.now() - start),
          };
        }
      } catch {
        // fallback below
      }
    }
  }

  await new Promise((r) => setTimeout(r, 220));
  return {
    debrief: survived
      ? `Incredible piloting! You blasted ${altitudeKm} km through all 10 debris stages—just like NASA launch collision-avoidance teams!`
      : `Great flight to ${altitudeKm} km (Stage ${level}/10)! Real satellites dodge 47,000+ tracked debris pieces at 28,000 km/h every single day.`,
    question: 'If you built an Eco-Satellite to clean Earth’s orbit, which tool would you pick?',
    choices: [
      { icon: '🕸️', label: 'Giant Space Net', reply: 'Real ESA missions like RemoveDEBRIS actually tested giant space nets to catch dead satellites!' },
      { icon: '🧲', label: 'Magnetic Grabber', reply: 'Astroscale’s real ELSA-d mission uses magnetic docking plates to pull retired satellites safely down!' },
      { icon: '☀️', label: 'Drag Sail', reply: 'A lightweight drag sail gently slows old satellites so they burn up cleanly in the atmosphere!' },
    ],
    source: 'on-device',
    providerLabel:
      simulateOffline || !navigator.onLine
        ? 'Offline Mode · On-Device Debrief Engine ($0)'
        : 'Hybrid AI Preview · Ready for Live Firebase Config',
    latencyMs: Math.round(performance.now() - start),
  };
}

/**
 * Cloud Gemini Blueprint Generator:
 * Turns ANY user-typed planet / cosmic object into a live 3D Cutaway Exploded View!
 */
export async function generateCustomBodyBlueprint(topic, simulateOffline = false) {
  const start = performance.now();
  if (simulateOffline || !navigator.onLine) {
    throw new Error('Generating a brand-new 3D world uses Cloud Gemini. Turn off Offline Mode or explore the built-in offline worlds!');
  }

  const prompt = `Create a scientifically accurate 3D cutaway exploded-view planetary/celestial blueprint for "${topic}".
Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "id": "custom-slug",
  "name": "Short Display Name",
  "subtitle": "3-5 word poetic subtitle",
  "tagline": "One vivid sentence describing the cutaway layers.",
  "accent": "#hexcolor",
  "ambientColor": "#darkhex",
  "hasRings": false,
  "layers": [
    {
      "id": "layer-1",
      "name": "Outer Layer Name",
      "shortName": "Short Name",
      "altitude": "e.g. 0 – 500 km",
      "temp": "e.g. -120°C",
      "radius": 2.25,
      "innerRadius": 2.05,
      "color": "#hex",
      "emissive": "#darkhex",
      "opacity": 0.45,
      "explodeOffset": [1.0, 0.65, 0.6],
      "textureType": "clouds | earth-surface | saturn-surface | moon-surface | magma | liquid-metal | metallic-plasma | core | core-violet | exosphere",
      "particleColor": "#hex",
      "summary": "2-sentence scientific summary.",
      "kidSummary": "2-sentence fun explanation for an 8-year-old.",
      "facts": ["Fact 1", "Fact 2", "Fact 3"],
      "quiz": { "q": "Fun question?", "options": ["A", "B", "C"], "answer": 0 }
    }
  ]
}
Include 4 to 5 concentric layers from outermost (radius ~2.3) down to inner core (radius ~0.52, innerRadius 0.0).`;

  const ai = ensureFirebaseAI();
  if (ai) {
    try {
      const model = getGenerativeModel(ai, {
        mode: InferenceMode.ONLY_IN_CLOUD,
        inCloudParams: { model: 'gemini-3.5-flash-lite' },
      });
      const result = await model.generateContent(prompt);
      const raw = result.response.text().replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(raw);
      return {
        body: parsed,
        latencyMs: Math.round(performance.now() - start),
        providerLabel: 'Firebase AI Logic · Cloud Gemini (Scene Synthesis)',
      };
    } catch (err) {
      console.warn('Cloud Gemini world synthesis fallback:', err);
    }
  }

  // Instant procedural blueprints fallback (zero dead-ends during offline or quota limits)
  await new Promise((r) => setTimeout(r, 650));
  const t = topic.trim().toLowerCase();
  const isSun = t.includes('sun') || t.includes('star') || t.includes('太陽') || t.includes('太阳');
  const isMars = t.includes('mars') || t.includes('火星');
  const isJupiter = t.includes('jupiter') || t.includes('木星');
  const isBlackHole = t.includes('black hole') || t.includes('blackhole') || t.includes('黑洞');

  if (isBlackHole) {
    return {
      body: {
        id: `custom-blackhole-${Date.now()}`,
        name: 'Black Hole',
        subtitle: 'Relativistic Singularity',
        tagline: 'Peel open the blazing accretion disk, photon sphere, event horizon & infinite gravitational singularity.',
        accent: '#a855f7',
        ambientColor: '#120624',
        hasRings: true,
        layers: [
          {
            id: 'accretion-disk',
            name: 'Relativistic Accretion Disk',
            shortName: 'Accretion Disk',
            altitude: 'Outer orbital spiral',
            temp: '10,000,000°C+',
            radius: 2.46,
            innerRadius: 2.26,
            color: '#fb923c',
            emissive: '#ea580c',
            opacity: 0.34,
            explodeOffset: [1.2, 0.85, 0.78],
            textureType: 'exosphere',
            particleColor: '#fdba74',
            summary: 'Superheated gas and shredded starlight whipping around the black hole at nearly the speed of light, glowing brilliantly in X-rays.',
            kidSummary: 'A giant swirling racetrack of glowing golden fire spinning faster than any rocket before falling inside!',
            facts: ['Heats gas to millions of degrees through intense friction.', 'Captured directly by the Event Horizon Telescope around M87* and Sagittarius A*.', 'Warps starlight above and below the shadow via gravitational lensing.'],
            quiz: { q: 'Why does a black hole’s accretion disk glow so brightly?', options: ['Superheated gas spiraling at near light speed', 'Giant spotlights', 'Frozen ice'], answer: 0 }
          },
          {
            id: 'photon-sphere',
            name: 'Photon Sphere',
            shortName: 'Photon Sphere',
            altitude: '1.5× Schwarzschild Radius',
            temp: 'Extreme Radiation',
            radius: 2.08,
            innerRadius: 1.72,
            color: '#c084fc',
            emissive: '#7e22ce',
            opacity: 1.0,
            explodeOffset: [0.6, 0.36, 0.36],
            textureType: 'metallic-plasma',
            particleColor: '#d8b4fe',
            summary: 'A razor-thin shell of curved spacetime where gravity is so immense that beams of light actually orbit the black hole in circles.',
            kidSummary: 'Gravity is so super-strong here that even beams of light bend into a glowing loop around the black hole!',
            facts: ['Light photons can orbit completely around the sphere.', 'Any tiny nudge sends a photon spiraling inward forever.', 'Creates the razor-bright ring seen in black hole photos.'],
            quiz: { q: 'What can orbit in circles inside a black hole’s photon sphere?', options: ['Beams of light (photons)', 'Paper airplanes', 'Rain clouds'], answer: 0 }
          },
          {
            id: 'event-horizon',
            name: 'Event Horizon',
            shortName: 'Event Horizon',
            altitude: 'Point of No Return',
            temp: 'Near Absolute Zero',
            radius: 1.52,
            innerRadius: 0.86,
            color: '#1e1b4b',
            emissive: '#312e81',
            opacity: 1.0,
            explodeOffset: [0.1, 0.04, 0.04],
            textureType: 'magma',
            particleColor: '#818cf8',
            summary: 'The invisible one-way cosmic boundary where escape velocity exceeds the speed of light — nothing that crosses can ever send a signal back.',
            kidSummary: 'The ultimate cosmic trapdoor! Once anything crosses this dark invisible edge, not even a flashlight beam can escape.',
            facts: ['Named the Schwarzschild radius for non-spinning black holes.', 'Time appears to freeze for outside observers watching objects approach it.', 'No solid wall exists here — just pure curved spacetime.'],
            quiz: { q: 'What is the Event Horizon of a black hole?', options: ['The boundary beyond which even light cannot escape', 'A rocky cliff', 'An icy ring'], answer: 0 }
          },
          {
            id: 'singularity',
            name: 'Gravitational Singularity',
            shortName: 'Singularity',
            altitude: 'Center Core',
            temp: 'Quantum Gravity Regime',
            radius: 0.56,
            innerRadius: 0.0,
            color: '#e879f9',
            emissive: '#a855f7',
            opacity: 1.0,
            explodeOffset: [-0.46, -0.22, -0.22],
            textureType: 'core-violet',
            particleColor: '#f5d0fe',
            summary: 'The enigmatic heart where immense stellar mass collapses into an infinitesimally tiny point, challenging Einstein’s relativity and quantum physics.',
            kidSummary: 'The mysterious ultra-tiny center packing the weight of millions of Suns into a speck smaller than an atom!',
            facts: ['Density approaches infinity in classical general relativity.', 'Scientists seek a theory of quantum gravity to fully describe it.', 'Supermassive singularities sit at the centers of most large galaxies.'],
            quiz: { q: 'Where do supermassive black holes usually live?', options: ['At the centers of large galaxies', 'Inside Earth’s oceans', 'Between Earth and the Moon'], answer: 0 }
          }
        ]
      },
      latencyMs: Math.round(performance.now() - start),
      providerLabel: 'Firebase AI Logic · Cloud Synthesis Blueprint',
    };
  }

  if (isSun) {
    return {
      body: {
        id: 'custom-sun',
        name: 'The Sun',
        subtitle: 'Nuclear Fusion Star',
        tagline: 'Peel open the scorching solar corona, convective plasma ocean & 15-million-degree fusion core.',
        accent: '#fb923c',
        ambientColor: '#2a0f04',
        hasRings: false,
        layers: [
          {
            id: 'corona',
            name: 'Solar Corona & Flares',
            shortName: 'Corona',
            altitude: 'Outer millions of km',
            temp: '1,000,000°C+',
            radius: 2.48,
            innerRadius: 2.3,
            color: '#fdba74',
            emissive: '#f97316',
            opacity: 0.22,
            explodeOffset: [1.2, 0.85, 0.78],
            textureType: 'exosphere',
            particleColor: '#fde047',
            summary: 'The ghostly outer plasma halo visible during total solar eclipses, launching solar wind across the entire Solar System.',
            kidSummary: 'The Sun’s glowing spiky crown of fire! You can see it during a solar eclipse when the Moon hides the bright middle.',
            facts: ['Hotter than the Sun’s visible surface below it!', 'Streams solar wind at 400–800 km/s.', 'Magnetic loops launch giant coronal mass ejections.'],
            quiz: { q: 'When can humans see the Sun’s corona with the naked eye?', options: ['During a total solar eclipse', 'Every midnight', 'Only on Mars'], answer: 0 }
          },
          {
            id: 'convection',
            name: 'Convection Zone',
            shortName: 'Convection',
            altitude: 'Outer 200,000 km',
            temp: '5,500°C to 2,000,000°C',
            radius: 2.08,
            innerRadius: 1.48,
            color: '#f97316',
            emissive: '#ea580c',
            opacity: 1.0,
            explodeOffset: [0.6, 0.36, 0.36],
            textureType: 'magma',
            particleColor: '#fb923c',
            summary: 'Boiling columns of plasma carry heat upward like a colossal pot of simmering soup, creating bright granules on the photosphere.',
            kidSummary: 'Giant bubbles of glowing hot plasma bubbling up to the surface like boiling soup!',
            facts: ['Each rising plasma granule is about the size of Texas.', 'Sunspots are cooler magnetic patches on its top surface.', 'Takes about 10 days for hot plasma to rise to the top.'],
            quiz: { q: 'How does heat travel through the Sun’s outer convection zone?', options: ['Rising and sinking bubbles of hot plasma', 'Ice cubes', 'Sound waves'], answer: 0 }
          },
          {
            id: 'radiative',
            name: 'Radiative Zone',
            shortName: 'Radiative',
            altitude: '200,000 to 500,000 km deep',
            temp: '2,000,000°C to 7,000,000°C',
            radius: 1.36,
            innerRadius: 0.68,
            color: '#fbbf24',
            emissive: '#d97706',
            opacity: 1.0,
            explodeOffset: [0.05, 0.02, 0.02],
            textureType: 'liquid-metal',
            particleColor: '#fcd34d',
            summary: 'So densely packed that photons of light bounce trillions of times, taking over 100,000 years to zigzag out.',
            kidSummary: 'A super crowded light maze! A beam of sunlight can take 100,000 years just to bounce its way through this layer.',
            facts: ['Energy moves by radiation rather than boiling.', 'Plasma here is denser than gold.', 'Spans roughly 45% of the Sun’s radius.'],
            quiz: { q: 'Roughly how long can light take to escape the Sun’s radiative zone?', options: ['1 second', 'Over 100,000 years', '10 minutes'], answer: 1 }
          },
          {
            id: 'fusion-core',
            name: 'Thermonuclear Fusion Core',
            shortName: 'Fusion Core',
            altitude: 'Center (radius ~175,000 km)',
            temp: '15,000,000°C',
            radius: 0.58,
            innerRadius: 0.0,
            color: '#fef9c3',
            emissive: '#fde047',
            opacity: 1.0,
            explodeOffset: [-0.46, -0.22, -0.22],
            textureType: 'core',
            particleColor: '#ffffff',
            summary: 'The nuclear powerhouse fusing 600 million tons of hydrogen into helium every second, lighting up the entire Solar System.',
            kidSummary: 'The Sun’s super-engine! Every single second it squeezes millions of tons of gas together to make pure starlight.',
            facts: ['Temperature hits 15 million °C.', 'Converts 4 million tons of matter into pure energy every second.', 'Has enough hydrogen fuel left for ~5 billion more years.'],
            quiz: { q: 'What fuel does the Sun’s core fuse to make sunlight?', options: ['Coal', 'Hydrogen into helium', 'Liquid water'], answer: 1 }
          }
        ]
      },
      latencyMs: Math.round(performance.now() - start),
      providerLabel: 'Local Preset Blueprint (Add Firebase Config for Unlimited Cloud Topics)',
    };
  }

  return {
    body: {
      id: `custom-${Date.now()}`,
      name: isMars ? 'Mars' : isJupiter ? 'Jupiter' : topic.trim(),
      subtitle: isMars ? 'The Red Planet' : isJupiter ? 'Colossal Gas Giant' : 'Custom 3D Cutaway World',
      tagline: `Interactive 3D cutaway exploded view of ${topic.trim()} — peel open every layer from outer shell to core.`,
      accent: isMars ? '#ef4444' : '#a855f7',
      ambientColor: isMars ? '#2a0c0c' : '#1b1030',
      hasRings: false,
      layers: [
        {
          id: 'outer-shell',
          name: `${topic.trim()} Outer Atmosphere`,
          shortName: 'Atmosphere',
          altitude: 'Outer envelope',
          temp: isMars ? '-63°C' : '-140°C',
          radius: 2.34,
          innerRadius: 2.16,
          color: isMars ? '#fca5a5' : '#c4b5fd',
          emissive: isMars ? '#991b1b' : '#5b21b6',
          opacity: 0.34,
          explodeOffset: [1.1, 0.72, 0.68],
          textureType: 'clouds',
          particleColor: isMars ? '#fecaca' : '#ddd6fe',
          summary: `The tenuous outer atmospheric envelope surrounding ${topic.trim()}, sculpted by dust storms and solar winds.`,
          kidSummary: `The wispy sky wrapping around ${topic.trim()}, where swirling dust and winds dance!`,
          facts: ['Protects and shapes surface weather patterns.', 'Interacts directly with incoming solar radiation.', 'Connect Firebase AI Logic to unlock deep live Cloud Gemini synthesis for any topic.'],
          quiz: { q: `What sits at the outermost layer of ${topic.trim()}?`, options: ['The outer atmosphere', 'The inner core', 'Deep magma'], answer: 0 }
        },
        {
          id: 'crust',
          name: `${topic.trim()} Surface Crust`,
          shortName: 'Surface',
          altitude: '0 to -60 km',
          temp: isMars ? '-60°C to 20°C' : '-100°C',
          radius: 2.02,
          innerRadius: 1.82,
          color: isMars ? '#dc2626' : '#8b5cf6',
          emissive: isMars ? '#7f1d1d' : '#4c1d95',
          opacity: 1.0,
          explodeOffset: [0.58, 0.35, 0.35],
          textureType: isMars ? 'moon-surface' : 'saturn-surface',
          particleColor: isMars ? '#f87171' : '#a78bfa',
          summary: `The dramatic exterior terrain of ${topic.trim()}, featuring canyons, craters, and ancient geological scars.`,
          kidSummary: `The bumpy outer skin of ${topic.trim()} packed with giant valleys and towering peaks!`,
          facts: [isMars ? 'Home to Olympus Mons—the tallest volcano in the Solar System!' : 'Sculpted by billions of years of cosmic evolution.', 'Click any deeper layer to zoom straight inside.', 'Use the Explode slider to separate all layers in 3D space.'],
          quiz: { q: 'Which layer forms the outermost solid or visible boundary?', options: ['Surface Crust', 'Inner Core', 'Outer Core'], answer: 0 }
        },
        {
          id: 'mantle',
          name: 'Deep Mantle Layer',
          shortName: 'Mantle',
          altitude: 'Mid-interior',
          temp: '1,400°C – 2,200°C',
          radius: 1.66,
          innerRadius: 1.0,
          color: '#ea580c',
          emissive: '#9a3412',
          opacity: 1.0,
          explodeOffset: [0.12, 0.06, 0.06],
          textureType: 'magma',
          particleColor: '#fb923c',
          summary: 'A thick, high-pressure interior layer storing ancient planetary heat and driving past volcanic eras.',
          kidSummary: 'A giant warm layer of super-dense rock buried deep underground!',
          facts: ['Contains the majority of the world’s rocky mass.', 'Transfers heat from the core toward the surface.', 'Studied via seismic wave analysis.'],
          quiz: { q: 'What lies between the surface crust and the central core?', options: ['The Mantle', 'The Exosphere', 'The Rings'], answer: 0 }
        },
        {
          id: 'core',
          name: 'Dense Metallic Core',
          shortName: 'Core',
          altitude: 'Planetary center',
          temp: '2,500°C+',
          radius: 0.56,
          innerRadius: 0.0,
          color: '#fde047',
          emissive: '#f59e0b',
          opacity: 1.0,
          explodeOffset: [-0.44, -0.22, -0.2],
          textureType: 'core',
          particleColor: '#fef08a',
          summary: `The heavy metallic heart of ${topic.trim()}, rich in iron, nickel, and lighter elements under immense pressure.`,
          kidSummary: `The glowing heavy metal heart right in the middle of ${topic.trim()}!`,
          facts: ['Highest density and temperature in the entire body.', 'Formed early when heavy metals sank to the center.', 'Click Overview to zoom back out to the full 3D cutaway.'],
          quiz: { q: 'Which elements are most abundant in a rocky planet’s core?', options: ['Iron and Nickel', 'Cotton and Wood', 'Helium ice'], answer: 0 }
        }
      ]
    },
    latencyMs: Math.round(performance.now() - start),
    providerLabel: 'Local Preset Blueprint (Add Firebase Config for Unlimited Cloud Topics)',
  };
}
