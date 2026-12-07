import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { playCorrectSound } from '../utils/soundEffects';

const GRAVITY_DATA = {
  earth: {
    g: 1.0,
    jumpMeters: 0.5,
    barPct: 24,
    emoji: '🌍',
    funTag: 'Normal Earth Bounce!',
    color: '#38bdf8',
  },
  moon: {
    g: 0.165,
    jumpMeters: 3.0,
    barPct: 96,
    emoji: '🌕',
    funTag: 'SUPER 6× HIGH JUMP!!',
    color: '#cbd5e1',
  },
  saturn: {
    g: 1.065,
    jumpMeters: 0.47,
    barPct: 22,
    emoji: '🪐',
    funTag: 'Gas Giant — No Floor to Stand On!',
    color: '#fbbf24',
  },
};

/**
 * Tactile Visual-First Kid Toy: Gravity Jump & Space Weight Lab!
 * Zero walls of text — slide weight, tap JUMP, watch Astro-Cai bounce, then tap AI to learn why!
 */
export function GravityJumpToy({ body, avatarUrl, soundEnabled, onAskAi }) {
  const [earthKg, setEarthKg] = useState(30);
  const [jumping, setJumping] = useState(false);

  const info = GRAVITY_DATA[body.id] || {
    g: 0.38,
    jumpMeters: 1.3,
    barPct: 52,
    emoji: '✨',
    funTag: 'Cosmic Gravity Bounce!',
    color: body.accent || '#a855f7',
  };

  const spaceKg = Math.max(1, Math.round(earthKg * info.g * 10) / 10);

  const handleJump = () => {
    setJumping(false);
    requestAnimationFrame(() => {
      setJumping(true);
      if (soundEnabled) playCorrectSound();
    });
  };

  return (
    <div className="toy-card">
      <div className="toy-stage">
        <div className="toy-height-scale">
          <span>3.0m</span>
          <span>1.5m</span>
          <span>0m</span>
        </div>
        <div className="toy-arena">
          <div
            className={`toy-jumper ${jumping ? 'do-jump' : ''}`}
            style={{ '--jump-px': `-${Math.round(info.barPct * 1.15)}px` }}
            onAnimationEnd={() => setJumping(false)}
          >
            <img src={avatarUrl} alt="Astro-Cai" className="toy-cai-img" />
          </div>
          <div className="toy-ground" style={{ borderColor: info.color }} />
        </div>
        <div className="toy-readout">
          <div className="toy-big-stat" style={{ color: info.color }}>
            {info.jumpMeters}m
          </div>
          <div className="toy-small-label">Jump Height</div>
          <div className="toy-big-stat weight">{spaceKg} kg</div>
          <div className="toy-small-label">Weight on {body.name}</div>
        </div>
      </div>

      <div className="toy-fun-pill" style={{ borderColor: `${info.color}66`, color: info.color }}>
        {info.emoji} {info.funTag}
      </div>

      <div className="toy-slider-row">
        <span>⚖️ Earth Weight: <strong>{earthKg} kg</strong></span>
        <input
          type="range"
          min="15"
          max="80"
          value={earthKg}
          onChange={(e) => setEarthKg(Number(e.target.value))}
        />
      </div>

      <div className="toy-btn-row">
        <button className="toy-jump-btn" onClick={handleJump}>
          🦘 Tap to Jump!
        </button>
        <button
          className="toy-ai-btn"
          onClick={() =>
            onAskAi?.(`Why would a ${earthKg}kg kid weigh ${spaceKg}kg and jump ${info.jumpMeters}m on ${body.name}? Explain in 2 playful sentences!`)
          }
        >
          <Sparkles size={14} />
          <span>Ask AI Why!</span>
        </button>
      </div>
    </div>
  );
}

export function SpacePassportBar({ badges }) {
  const items = [
    { id: 'earth', icon: '🌍', label: 'Earth' },
    { id: 'saturn', icon: '🪐', label: 'Saturn' },
    { id: 'moon', icon: '🌕', label: 'Moon' },
    { id: 'rocket', icon: '🚀', label: 'Eco Pilot' },
  ];
  const count = items.filter((it) => badges[it.id]).length;

  return (
    <div className={`passport-bar ${count === 4 ? 'complete' : ''}`} title="Space Explorer Passport — Collect all 4 badges!">
      <span className="passport-label">🐾 {count}/4</span>
      <div className="passport-stamps">
        {items.map((it) => (
          <span
            key={it.id}
            className={`stamp-dot ${badges[it.id] ? 'earned' : ''}`}
            title={`${it.label} Badge ${badges[it.id] ? '(Unlocked!)' : '(Explore to unlock)'}`}
          >
            {it.icon}
          </span>
        ))}
      </div>
    </div>
  );
}
