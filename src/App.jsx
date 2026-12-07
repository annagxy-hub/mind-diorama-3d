import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Layers,
  WifiOff,
  Cpu,
  Cloud,
  Send,
  Settings,
  ArrowLeft,
  Compass,
  CheckCircle2,
  XCircle,
  Plus,
  X,
  Play,
  Pause,
  Globe,
  RefreshCw,
  ChevronRight,
  Volume2,
  VolumeX,
  Trophy,
  Target,
  BookOpen,
  Gamepad2,
  Rocket,
} from 'lucide-react';
import PlanetCanvas3D from './components/PlanetCanvas3D';
import SpaceGames3D from './components/SpaceGames3D';
import NakedEyeSolarOpening from './components/NakedEyeSolarOpening';
import AstroCaiChatWidget from './components/AstroCaiChatWidget';
import { GravityJumpToy, SpacePassportBar } from './components/SpaceToys';
import { CELESTIAL_BODIES } from './data/celestialBodies';
import { getShuffledQuizDeck } from './data/quizBank';
import {
  playCorrectSound,
  playWrongSound,
  playVictoryFanfare,
  playCinemaBurstSound,
} from './utils/soundEffects';
import {
  askLayerTutor,
  detectOnDeviceCapability,
  generateCustomBodyBlueprint,
  getSavedFirebaseConfig,
  saveFirebaseConfig,
} from './services/hybridAI';

const PLANET_THUMBS = {
  earth: '/planets/earth.jpg',
  saturn: '/planets/saturn.jpg',
  moon: '/planets/moon.jpg',
};

export default function App() {
  const [bodies, setBodies] = useState(CELESTIAL_BODIES);
  const [viewMode, setViewMode] = useState('orbit'); // 'orbit' | 'focus' | 'eco-ship'
  const [solarExpanded, setSolarExpanded] = useState(false);
  const [activeBodyId, setActiveBodyId] = useState('earth');
  const [cutawayMode, setCutawayMode] = useState(true);
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  const [orbitPaused, setOrbitPaused] = useState(false);

  // Hybrid AI state + Live Telemetry Counter (for #BuildHybridAI Judges!)
  const [inferenceMode, setInferenceMode] = useState('PREFER_ON_DEVICE');
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [nanoCap, setNanoCap] = useState({ available: false, status: 'checking' });
  const [firebaseConfigured, setFirebaseConfigured] = useState(Boolean(getSavedFirebaseConfig()));
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [aiStats, setAiStats] = useState({ onDevice: 0, cloud: 0 });

  // Leaderboard
  const [leaderboard, setLeaderboard] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('minddiorama_eco_lb_v2') || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return [
      { name: 'AstroKid', score: 2450, mode: 'Local' },
      { name: 'NovaEco', score: 1680, mode: 'Local' },
      { name: 'StarPilot', score: 940, mode: 'Local' },
    ];
  });

  // Right panel tabs: 'learn' | 'toy' | 'quiz' (Minimal text, maximum visual play!)
  const [rightTab, setRightTab] = useState('learn');
  const [missionActive, setMissionActive] = useState(true);
  const [missionStep, setMissionStep] = useState(0);
  const [missionMsg, setMissionMsg] = useState(null);

  // Collectible 4-Badge Space Explorer Passport!
  const [passportBadges, setPassportBadges] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('minddiorama_passport_v1') || '{}');
    } catch {
      return {};
    }
  });
  const unlockBadge = (badgeId) => {
    setPassportBadges((prev) => {
      if (prev[badgeId]) return prev;
      const next = { ...prev, [badgeId]: true };
      try {
        localStorage.setItem('minddiorama_passport_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const caiAvatarUrl = '/mascot/astro-cai.jpg';

  // Layer Tutor
  const [audience, setAudience] = useState('kid');
  const [tutorInput, setTutorInput] = useState('');
  const [tutorMessages, setTutorMessages] = useState([]);
  const [tutorLoading, setTutorLoading] = useState(false);

  // Visual-First Non-Repeating Shuffled Quiz Deck
  const [quizDeck, setQuizDeck] = useState(() => getShuffledQuizDeck('earth'));
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChoice, setQuizChoice] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [quizFeedback, setQuizFeedback] = useState(null);
  const [showVictory, setShowVictory] = useState(false);
  const [sparkBurstKey, setSparkBurstKey] = useState(0);

  // Cloud World Generator
  const [customTopic, setCustomTopic] = useState('');
  const [generatingWorld, setGeneratingWorld] = useState(false);
  const [genError, setGenError] = useState('');

  // Firebase Config Modal
  const savedCfg = getSavedFirebaseConfig();
  const [cfgApiKey, setCfgApiKey] = useState(savedCfg?.apiKey || '');
  const [cfgProjectId, setCfgProjectId] = useState(savedCfg?.projectId || '');
  const [cfgAppId, setCfgAppId] = useState(savedCfg?.appId || '');

  const activeBody = bodies[activeBodyId] || bodies.earth;
  const selectedLayer = activeBody.layers.find((l) => l.id === selectedLayerId) || activeBody.layers[0];
  const currentQuiz = quizDeck[quizIndex] || quizDeck[0] || null;

  const trackAiUsage = (kind) => {
    setAiStats((prev) => ({
      onDevice: prev.onDevice + (kind === 'on-device' ? 1 : 0),
      cloud: prev.cloud + (kind === 'cloud' ? 1 : 0),
    }));
  };

  const missionTargets = useMemo(() => {
    const layers = activeBody.layers || [];
    if (layers.length <= 3) return layers;
    return [layers[0], layers[Math.floor(layers.length / 2)], layers[layers.length - 1]];
  }, [activeBody]);

  const currentMissionTarget = missionTargets[missionStep] || null;
  const missionComplete = missionStep >= missionTargets.length && missionTargets.length > 0;

  useEffect(() => {
    detectOnDeviceCapability().then(setNanoCap);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedLayerId) setSelectedLayerId(null);
        else if (viewMode === 'focus') setViewMode('orbit');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLayerId, viewMode]);

  useEffect(() => {
    setQuizDeck(getShuffledQuizDeck(activeBodyId));
    setQuizIndex(0);
    setQuizChoice(null);
    setQuizScore(0);
    setQuizAnswered(0);
    setQuizFeedback(null);
    setShowVictory(false);
    setTutorMessages([]);
    setTutorInput('');
    setMissionStep(0);
    setMissionMsg(null);
  }, [activeBodyId]);

  const handleEcoGameOver = ({ score, callsign }) => {
    unlockBadge('rocket');
    const entry = {
      name: callsign || 'SkyPilot',
      score,
      mode: simulateOffline ? 'Offline' : firebaseConfigured ? 'Cloud Sync' : 'Local',
    };
    setLeaderboard((prev) => {
      const next = [...prev, entry].sort((a, b) => b.score - a.score).slice(0, 5);
      try {
        localStorage.setItem('minddiorama_eco_lb_v2', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handle3DLayerClick = (clickedId) => {
    setCutawayMode(true);
    setSelectedLayerId(clickedId);

    if (missionActive && !missionComplete && currentMissionTarget) {
      const clickedLayer = activeBody.layers.find((l) => l.id === clickedId);
      if (clickedId === currentMissionTarget.id) {
        const nextStep = missionStep + 1;
        setMissionStep(nextStep);
        if (nextStep >= missionTargets.length) {
          if (soundEnabled) playVictoryFanfare();
          setMissionMsg({ type: 'win', text: '🏆 YOU WIN! Found every 3D layer!' });
        } else {
          if (soundEnabled) playCorrectSound();
          setMissionMsg({ type: 'ok', text: `🎉 Found ${currentMissionTarget.shortName}! Next target!` });
        }
      } else if (clickedLayer) {
        if (soundEnabled) playWrongSound();
        const targetIdx = activeBody.layers.findIndex((l) => l.id === currentMissionTarget.id);
        const clickedIdx = activeBody.layers.findIndex((l) => l.id === clickedId);
        const dir = targetIdx > clickedIdx ? 'deeper inside' : 'further outside';
        setMissionMsg({ type: 'hint', text: `🛸 That's ${clickedLayer.shortName}—look ${dir}!` });
      }
    }
  };

  const handleSelectBody = (id) => {
    if (id === 'earth' || id === 'saturn' || id === 'moon') {
      unlockBadge(id);
    }
    setActiveBodyId(id);
    setViewMode('focus');
    setSelectedLayerId(null);
    setCutawayMode(true);
    setMissionActive(true);
    setMissionStep(0);
    setMissionMsg(null);
  };

  const handleAnswerQuiz = (idx) => {
    if (quizChoice !== null || !currentQuiz) return;
    setQuizChoice(idx);
    const nextAnswered = quizAnswered + 1;
    const isCorrect = idx === currentQuiz.answer;
    setQuizAnswered(nextAnswered);

    if (isCorrect) {
      setQuizScore((s) => s + 1);
      setQuizFeedback('correct');
      setSparkBurstKey((k) => k + 1);
      if (soundEnabled) playCorrectSound();
    } else {
      setQuizFeedback('wrong');
      if (soundEnabled) playWrongSound();
    }

    if (nextAnswered >= 5) {
      setTimeout(() => {
        setShowVictory(true);
        if (soundEnabled) playVictoryFanfare();
      }, 650);
    }
  };

  const handleNextQuiz = () => {
    setQuizChoice(null);
    setQuizFeedback(null);
    if (quizIndex + 1 >= quizDeck.length) {
      setQuizDeck(getShuffledQuizDeck(activeBodyId));
      setQuizIndex(0);
    } else {
      setQuizIndex((i) => i + 1);
    }
  };

  const handleResetQuiz = () => {
    setQuizDeck(getShuffledQuizDeck(activeBodyId));
    setQuizIndex(0);
    setQuizChoice(null);
    setQuizScore(0);
    setQuizAnswered(0);
    setQuizFeedback(null);
    setShowVictory(false);
  };

  const handleAskTutor = async (questionText) => {
    const q = (questionText ?? tutorInput).trim();
    if (!q || !selectedLayer || tutorLoading) return;
    setTutorInput('');
    setTutorMessages((prev) => [...prev, { role: 'user', text: q }]);
    setTutorLoading(true);
    try {
      const res = await askLayerTutor({
        body: activeBody,
        layer: selectedLayer,
        question: q,
        audience,
        inferenceMode,
        simulateOffline,
      });
      trackAiUsage(res.source === 'cloud' ? 'cloud' : 'on-device');
      setTutorMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: res.text,
          providerLabel: res.providerLabel,
          latencyMs: res.latencyMs,
          costUsd: res.costUsd,
        },
      ]);
    } catch (err) {
      setTutorMessages((prev) => [...prev, { role: 'ai', text: `Error: ${err.message}` }]);
    } finally {
      setTutorLoading(false);
    }
  };

  const handleGenerateWorld = async (e) => {
    e.preventDefault();
    const topic = customTopic.trim();
    if (!topic || generatingWorld) return;
    setGenError('');
    setGeneratingWorld(true);
    try {
      const { body } = await generateCustomBodyBlueprint(topic, simulateOffline);
      trackAiUsage('cloud');
      setBodies((prev) => ({ ...prev, [body.id]: body }));
      setActiveBodyId(body.id);
      setViewMode('focus');
      setSelectedLayerId(null);
      setCutawayMode(true);
      setCustomTopic('');
    } catch (err) {
      setGenError(err.message);
    } finally {
      setGeneratingWorld(false);
    }
  };

  const handleSaveConfig = (e) => {
    e.preventDefault();
    if (!cfgApiKey.trim() || !cfgProjectId.trim()) {
      saveFirebaseConfig(null);
      setFirebaseConfigured(false);
    } else {
      saveFirebaseConfig({
        apiKey: cfgApiKey.trim(),
        projectId: cfgProjectId.trim(),
        appId: cfgAppId.trim() || '1:000000000000:web:minddiorama',
        authDomain: `${cfgProjectId.trim()}.firebaseapp.com`,
      });
      setFirebaseConfigured(true);
    }
    setShowConfigModal(false);
  };

  if (!solarExpanded && viewMode === 'orbit') {
    return (
      <NakedEyeSolarOpening
        lang="en"
        soundEnabled={soundEnabled}
        onEnterApp={() => setSolarExpanded(true)}
      />
    );
  }

  return (
    <div className="app-shell">
      {viewMode === 'eco-ship' ? (
        <SpaceGames3D
          soundEnabled={soundEnabled}
          onEcoGameOver={handleEcoGameOver}
          leaderboard={leaderboard}
          inferenceMode={inferenceMode}
          simulateOffline={simulateOffline}
          onAiUsed={trackAiUsage}
        />
      ) : (
        <PlanetCanvas3D
          body={activeBody}
          viewMode={viewMode}
          cutawayMode={cutawayMode}
          selectedLayerId={selectedLayerId}
          onSelectBody={handleSelectBody}
          onSelectLayer={handle3DLayerClick}
          orbitPaused={orbitPaused}
          solarExpanded={solarExpanded}
          onTriggerBurst={() => {
            setSolarExpanded(true);
            if (soundEnabled) playCinemaBurstSound();
          }}
        />
      )}

      {/* 3D Layer Hunt Mission Banner */}
      {viewMode === 'focus' && missionActive && (
        <div className={`mission-banner ${missionComplete ? 'win' : ''}`}>
          <div className="mission-top">
            <span className="mission-pill">
              <Target size={13} />
              {missionComplete ? '3D Mission Complete' : `3D Layer Hunt ${missionStep + 1} / ${missionTargets.length}`}
            </span>
            {missionComplete ? (
              <button className="mission-reset" onClick={() => { setMissionStep(0); setMissionMsg(null); }}>
                Replay
              </button>
            ) : (
              <button className="mission-close" onClick={() => setMissionActive(false)}>
                <X size={13} />
              </button>
            )}
          </div>
          {!missionComplete && currentMissionTarget && (
            <div className="mission-prompt">
              Tap the 3D slice to find: <strong style={{ color: currentMissionTarget.color }}>{currentMissionTarget.shortName}</strong>
            </div>
          )}
          {missionMsg && <div className={`mission-feedback ${missionMsg.type}`}>{missionMsg.text}</div>}
        </div>
      )}

      {/* Top Glassmorphic Bar */}
      <header className="top-bar">
        <div className="brand">
          <img src={caiAvatarUrl} alt="Astro-Cai" className="brand-cai-avatar" />
          <div>
            <h1>MindDiorama</h1>
            <span className="brand-tag">with Astro-Cai 🐾 · Hybrid AI</span>
          </div>
        </div>

        <nav className="planet-switcher">
          <button
            className={`planet-pill ${viewMode === 'orbit' ? 'active' : ''}`}
            onClick={() => { setViewMode('orbit'); setSelectedLayerId(null); }}
            style={viewMode === 'orbit' ? { borderColor: '#fbbf24', boxShadow: '0 0 18px #fbbf2444' } : {}}
          >
            <Globe size={13} />
            Solar System
          </button>

          {Object.values(bodies).map((b) => {
            const isAct = viewMode === 'focus' && b.id === activeBodyId;
            return (
              <button
                key={b.id}
                className={`planet-pill ${isAct ? 'active' : ''}`}
                onClick={() => handleSelectBody(b.id)}
                style={isAct ? { borderColor: b.accent, boxShadow: `0 0 18px ${b.accent}44` } : {}}
              >
                {PLANET_THUMBS[b.id] ? (
                  <img src={PLANET_THUMBS[b.id]} alt={b.name} className="pill-thumb" />
                ) : (
                  <span className="pill-dot" style={{ background: b.accent }} />
                )}
                {b.name}
              </button>
            );
          })}

          <button
            className={`planet-pill ${viewMode === 'eco-ship' ? 'active' : ''}`}
            onClick={() => setViewMode('eco-ship')}
            style={viewMode === 'eco-ship' ? { borderColor: '#ef4444', boxShadow: '0 0 18px #ef444444' } : {}}
          >
            <Rocket size={13} />
            Rocket Dodge
          </button>
        </nav>

        {/* Space Passport + Live Hybrid AI Telemetry & Offline Toggle */}
        <div className="hybrid-controls">
          <SpacePassportBar badges={passportBadges} />

          <button
            className={`status-pill ${simulateOffline ? 'offline' : nanoCap.available ? 'on-device' : 'hybrid'}`}
            onClick={() => setSimulateOffline((v) => !v)}
            title="Toggle Offline Mode to test On-Device Gemini Nano"
          >
            {simulateOffline ? <WifiOff size={14} /> : nanoCap.available ? <Cpu size={14} /> : <Cloud size={14} />}
            <span>
              {simulateOffline
                ? 'Offline (On-Device)'
                : nanoCap.available
                  ? 'Gemini Nano Ready'
                  : firebaseConfigured
                    ? 'Firebase Hybrid Live'
                    : 'Hybrid AI Ready'}
              {(aiStats.onDevice > 0 || aiStats.cloud > 0) && ` · ⚡${aiStats.onDevice} ☁️${aiStats.cloud}`}
            </span>
          </button>

          <button className="icon-btn" onClick={() => setSoundEnabled((v) => !v)} title="Sound">
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button className="icon-btn" onClick={() => setShowConfigModal(true)} title="Firebase AI Logic Settings">
            <Settings size={16} />
          </button>
        </div>
      </header>

      {/* Leaderboard in Rocket Dodge Mode */}
      {viewMode === 'eco-ship' && (
        <aside className="left-panel">
          <div className="panel-card">
            <div className="panel-header">
              <Trophy size={15} />
              <span>Booth Arcade Leaderboard</span>
            </div>
            <div className="lb-list">
              {leaderboard.map((row, idx) => (
                <div key={idx} className="lb-row">
                  <span className="lb-rank">#{idx + 1}</span>
                  <span className="lb-name">{row.name}</span>
                  <span className="lb-score">{row.score} km</span>
                </div>
              ))}
            </div>
            <div className="lb-note">Hybrid Local + Firebase Cloud Sync</div>
          </div>
        </aside>
      )}

      {/* Left Panel: Visual Planet Cards (Orbit) or Layer Stack (Focus) */}
      {(viewMode === 'orbit' || viewMode === 'focus') && (
        <aside className="left-panel">
          {viewMode === 'orbit' ? (
            <div className="panel-card">
              <div className="panel-header">
                <Globe size={15} />
                <span>Pick a World to Slice Open</span>
              </div>
              <div className="visual-planet-grid">
                {Object.values(bodies).map((b) => (
                  <button key={b.id} className="visual-planet-card" onClick={() => handleSelectBody(b.id)}>
                    {PLANET_THUMBS[b.id] ? (
                      <img src={PLANET_THUMBS[b.id]} alt={b.name} className="card-planet-img" />
                    ) : (
                      <div className="card-planet-orb" style={{ background: b.accent }} />
                    )}
                    <div className="card-planet-info">
                      <strong>{b.name}</strong>
                      <span>{b.subtitle}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="panel-card">
              <div className="panel-header">
                <Layers size={15} />
                <span>{activeBody.name} · 3D Layers</span>
              </div>
              <div className="layer-list">
                {activeBody.layers.map((layer, idx) => {
                  const isSelected = selectedLayer?.id === layer.id;
                  return (
                    <button
                      key={layer.id}
                      className={`layer-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => handle3DLayerClick(layer.id)}
                    >
                      <span className="layer-index">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="layer-swatch" style={{ background: layer.color }} />
                      <div className="layer-meta">
                        <div className="layer-name">{layer.shortName}</div>
                        <div className="layer-alt">{layer.temp}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cloud Gemini Custom 3D World Generator */}
          <div className="panel-card generator-card">
            <div className="panel-header">
              <Cloud size={15} />
              <span>Cloud AI · Create Any 3D World</span>
            </div>
            <form onSubmit={handleGenerateWorld} className="gen-form">
              <input
                type="text"
                placeholder="Try: The Sun, Mars, Black Hole..."
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                disabled={generatingWorld}
              />
              <button type="submit" disabled={generatingWorld || !customTopic.trim()}>
                {generatingWorld ? <Sparkles size={15} className="spin" /> : <Plus size={15} />}
              </button>
            </form>
            {genError && <div className="gen-error">{genError}</div>}
          </div>
        </aside>
      )}

      {/* Right Panel: Visual Layer Explorer + AI Voice Guide + Visual-Tile Quiz */}
      {viewMode === 'focus' && selectedLayer && (
        <aside className="right-panel">
          <div className="panel-card inspector-card">
            <div className="inspector-top">
              <button className="back-btn" onClick={() => setViewMode('orbit')}>
                <ArrowLeft size={14} />
                <span>Solar System</span>
              </button>
              <span className="layer-badge" style={{ borderColor: selectedLayer.color, color: selectedLayer.color }}>
                {selectedLayer.shortName}
              </span>
            </div>

            <div className="panel-mode-tabs three-tabs">
              <button className={`mode-tab ${rightTab === 'learn' ? 'active' : ''}`} onClick={() => setRightTab('learn')}>
                <BookOpen size={13} />
                <span>AI Guide</span>
              </button>
              <button className={`mode-tab ${rightTab === 'toy' ? 'active' : ''}`} onClick={() => setRightTab('toy')}>
                <span>🦘</span>
                <span>Jump Toy</span>
              </button>
              <button className={`mode-tab ${rightTab === 'quiz' ? 'active' : ''}`} onClick={() => setRightTab('quiz')}>
                <Gamepad2 size={13} />
                <span>Quiz {quizAnswered}/5</span>
              </button>
            </div>

            {rightTab === 'toy' ? (
              <div className="quiz-tab-stage">
                <GravityJumpToy
                  body={activeBody}
                  avatarUrl={caiAvatarUrl}
                  soundEnabled={soundEnabled}
                  onAskAi={(q) => {
                    setRightTab('learn');
                    handleAskTutor(q);
                  }}
                />
              </div>
            ) : rightTab === 'learn' ? (
              <>
                {/* Cute Astro-Cai Speech Bubble Guide (Replaces cold walls of text!) */}
                <div className="cai-speech-card">
                  <img src={caiAvatarUrl} alt="Astro-Cai" className="cai-bubble-avatar" />
                  <div className="cai-bubble-body">
                    <div className="cai-bubble-name">Astro-Cai 🐾 · {selectedLayer.shortName}</div>
                    <p>{selectedLayer.kidSummary}</p>
                  </div>
                </div>

                <div className="stat-row">
                  <div className="stat-chip">
                    <span className="stat-label">Depth</span>
                    <span className="stat-val">{selectedLayer.altitude}</span>
                  </div>
                  <div className="stat-chip">
                    <span className="stat-label">Temp</span>
                    <span className="stat-val">{selectedLayer.temp}</span>
                  </div>
                </div>

                {/* 1-Tap On-Device AI Fun Story Card */}
                <button
                  className="voice-guide-btn"
                  onClick={() => handleAskTutor(`Tell a 2-sentence playful space adventure story as Astro-Cai the space Shiba inside ${activeBody.name}'s ${selectedLayer.name}!`)}
                  disabled={tutorLoading}
                >
                  <Sparkles size={15} />
                  <span>✨ Ask Astro-Cai AI Story (On-Device)</span>
                </button>

                <div className="audience-tabs">
                  {[
                    { id: 'kid', label: '👧 Kid' },
                    { id: 'student', label: '🎓 Student' },
                    { id: 'scientist', label: '🔬 Pro' },
                  ].map((m) => (
                    <button key={m.id} className={`aud-tab ${audience === m.id ? 'active' : ''}`} onClick={() => setAudience(m.id)}>
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Hybrid AI Layer Tutor */}
                <div className="tutor-section">
                  <div className="tutor-header">
                    <Sparkles size={14} />
                    <span>Ask Hybrid AI</span>
                    <span className="route-tag">{simulateOffline ? 'ONLY_ON_DEVICE' : inferenceMode}</span>
                  </div>

                  <div className="quick-prompts">
                    <button onClick={() => handleAskTutor('What if I floated inside this layer?')}>🚀 Visit?</button>
                    <button onClick={() => handleAskTutor('Compare this layer to an everyday object!')}>💡 Analogy</button>
                    <button onClick={() => handleAskTutor('Why is this layer important for life?')}>🌍 Why?</button>
                  </div>

                  {tutorMessages.length > 0 && (
                    <div className="tutor-chat">
                      {tutorMessages.map((m, idx) => (
                        <div key={idx} className={`chat-bubble ${m.role}`}>
                          <p>{m.text}</p>
                          {m.providerLabel && (
                            <div className="telemetry-line">
                              <span>{m.providerLabel}</span>
                              <span>{m.latencyMs}ms · {m.costUsd}</span>
                            </div>
                          )}
                        </div>
                      ))}
                      {tutorLoading && <div className="chat-bubble ai loading">Thinking...</div>}
                    </div>
                  )}

                  <form className="tutor-form" onSubmit={(e) => { e.preventDefault(); handleAskTutor(); }}>
                    <input
                      type="text"
                      placeholder={`Ask about ${selectedLayer.shortName}...`}
                      value={tutorInput}
                      onChange={(e) => setTutorInput(e.target.value)}
                      disabled={tutorLoading}
                    />
                    <button type="submit" disabled={tutorLoading || !tutorInput.trim()}>
                      <Send size={14} />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="quiz-tab-stage">
                {showVictory ? (
                  <div className="victory-card">
                    <div className="victory-confetti" aria-hidden="true">
                      <span>✨</span><span>🚀</span><span>🌟</span><span>🎉</span><span>🪐</span>
                    </div>
                    <img src={caiAvatarUrl} alt="Astro-Cai Celebrates!" className="victory-cai-img" />
                    <div className="victory-title">YOU WIN! WOOF!! 🎉</div>
                    <div className="victory-sub">Astro-Cai is SO proud! Scored {quizScore} / 5!</div>
                    <div className="victory-stars">{'⭐'.repeat(Math.max(1, Math.min(5, quizScore)))}</div>
                    <div className="quiz-actions">
                      <button className="quiz-next-btn" onClick={handleResetQuiz}>
                        <RefreshCw size={12} />
                        <span>Play Again</span>
                      </button>
                    </div>
                  </div>
                ) : currentQuiz && (
                  <div className={`quiz-box ${quizFeedback === 'wrong' ? 'quiz-shake' : ''} ${quizFeedback === 'correct' ? 'quiz-glow' : ''}`}>
                    {quizFeedback === 'correct' && (
                      <div key={sparkBurstKey} className="spark-burst" aria-hidden="true">
                        <span>✨</span><span>🌟</span><span>🎉</span><span>🚀</span>
                      </div>
                    )}

                    <div className="quiz-meta-row">
                      <span className="quiz-counter">Q{quizIndex + 1} / {quizDeck.length} · 5 to Win</span>
                      <span className="quiz-score">⭐ {quizScore}/{quizAnswered}</span>
                    </div>

                    <div className="quiz-q">{currentQuiz.q}</div>

                    {/* Visual Picture-Tile Choices! */}
                    <div className="visual-quiz-options">
                      {currentQuiz.options.map((opt, idx) => {
                        const isPicked = quizChoice === idx;
                        const isCorrect = idx === currentQuiz.answer;
                        let cls = 'visual-quiz-tile';
                        if (quizChoice !== null) {
                          if (isCorrect) cls += ' correct';
                          else if (isPicked) cls += ' wrong';
                        }
                        return (
                          <button key={idx} className={cls} onClick={() => handleAnswerQuiz(idx)}>
                            <span className="vq-icon">{opt.icon}</span>
                            <span className="vq-label">{opt.label}</span>
                            {quizChoice !== null && isCorrect && <CheckCircle2 size={15} />}
                            {quizChoice !== null && isPicked && !isCorrect && <XCircle size={15} />}
                          </button>
                        );
                      })}
                    </div>

                    {quizFeedback === 'correct' && (
                      <div className="cute-reaction happy">🎉 Ding-dong! Awesome! ✨</div>
                    )}
                    {quizFeedback === 'wrong' && (
                      <div className="cute-reaction oops">🛸 Oops! Tap Restart or Next!</div>
                    )}

                    {quizChoice !== null && currentQuiz.explain && (
                      <div className="quiz-explain">{currentQuiz.explain}</div>
                    )}

                    <div className="quiz-actions">
                      <button className="quiz-next-btn" onClick={handleNextQuiz}>
                        <span>Next</span>
                        <ChevronRight size={14} />
                      </button>
                      <button className={`quiz-ai-btn ${quizFeedback === 'wrong' ? 'highlight-retry' : ''}`} onClick={handleResetQuiz}>
                        <RefreshCw size={12} />
                        <span>Restart</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Bottom Dock */}
      {(viewMode === 'orbit' || viewMode === 'focus') && (
        <>
          <footer className="bottom-dock">
            <button className={`dock-toggle ${!orbitPaused ? 'active' : ''}`} onClick={() => setOrbitPaused((p) => !p)}>
              {orbitPaused ? <Play size={15} /> : <Pause size={15} />}
              <span>{orbitPaused ? 'Resume' : 'Pause'}</span>
            </button>

            {viewMode === 'orbit' && (
              <>
                <div className="dock-divider" />
                <button className="dock-toggle" onClick={() => setSolarExpanded(false)}>
                  <Sparkles size={15} />
                  <span>Replay 3D Breakout</span>
                </button>
              </>
            )}

            {viewMode === 'focus' && (
              <>
                <div className="dock-divider" />
                <button className={`dock-toggle ${cutawayMode ? 'active' : ''}`} onClick={() => setCutawayMode((v) => !v)}>
                  <Compass size={15} />
                  <span>{cutawayMode ? 'Full Globe' : 'Slice Interior'}</span>
                </button>
              </>
            )}
          </footer>

          <div className="stage-hint">
            {viewMode === 'orbit'
              ? '🐾 Astro-Cai says: Tap Earth, Saturn, or Moon to unlock your Space Passport badges!'
              : '🐾 Tap any 3D layer, test the 🦘 Jump Toy, or play the Visual Quiz!'}
          </div>
        </>
      )}

      {/* Always-Available Floating "Chat with Astro-Cai" Companion! */}
      <AstroCaiChatWidget
        avatarUrl={caiAvatarUrl}
        activeBody={activeBody}
        selectedLayer={selectedLayer}
        inferenceMode={inferenceMode}
        simulateOffline={simulateOffline}
        soundEnabled={soundEnabled}
        onAiUsed={trackAiUsage}
      />

      {/* Firebase AI Logic Config Modal */}
      {showConfigModal && (
        <div className="modal-backdrop" onClick={() => setShowConfigModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Firebase AI Logic Hybrid Inference</h3>
              <button className="icon-btn" onClick={() => setShowConfigModal(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="modal-desc">
              Connect your free Firebase project to run live <code>InferenceMode.PREFER_ON_DEVICE</code> (Chrome Gemini Nano + Cloud Gemini 3.5 Flash-Lite fallback).
            </p>
            <form onSubmit={handleSaveConfig} className="modal-form">
              <label>
                <span>Inference Mode</span>
                <select value={inferenceMode} onChange={(e) => setInferenceMode(e.target.value)}>
                  <option value="PREFER_ON_DEVICE">PREFER_ON_DEVICE (Nano first → Cloud fallback)</option>
                  <option value="ONLY_ON_DEVICE">ONLY_ON_DEVICE (Strict Offline / Privacy)</option>
                  <option value="ONLY_IN_CLOUD">ONLY_IN_CLOUD (Cloud Gemini 3.5 Flash-Lite)</option>
                </select>
              </label>
              <label>
                <span>Firebase API Key</span>
                <input type="text" placeholder="AIzaSy..." value={cfgApiKey} onChange={(e) => setCfgApiKey(e.target.value)} />
              </label>
              <label>
                <span>Firebase Project ID</span>
                <input type="text" placeholder="my-hybrid-ai-project" value={cfgProjectId} onChange={(e) => setCfgProjectId(e.target.value)} />
              </label>
              <label>
                <span>Firebase App ID (optional)</span>
                <input type="text" placeholder="1:123456789:web:abcdef" value={cfgAppId} onChange={(e) => setCfgAppId(e.target.value)} />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowConfigModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save & Activate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
