import React, { useEffect, useRef, useState } from 'react';
import { Send, X, Sparkles, Cpu, Cloud } from 'lucide-react';
import { askLayerTutor } from '../services/hybridAI';
import { playCorrectSound } from '../utils/soundEffects';

const QUICK_TOPICS = [
  { icon: '🦴', label: 'Space dog snacks?', q: 'As Astro-Cai the space Shiba puppy, tell a kid in 2 short fun sentences what astronauts and space dogs eat in zero gravity!' },
  { icon: '🚀', label: 'How fast is a rocket?', q: 'As Astro-Cai the space Shiba puppy, explain in 2 fun short sentences how fast a rocket must go to leave Earth!' },
  { icon: '🪐', label: 'Stand on Saturn?', q: 'As Astro-Cai the space Shiba puppy, explain in 2 playful short sentences what would happen if we tried to walk on Saturn!' },
  { icon: '♻️', label: 'Space junk danger?', q: 'As Astro-Cai the space Shiba puppy, explain in 2 short kid-friendly sentences why cleaning up orbital space debris is super important!' },
];

/**
 * Always-available cute interactive Chat Companion with Astro-Cai!
 * Powered by Firebase AI Logic Hybrid Inference (PREFER_ON_DEVICE Gemini Nano -> Cloud Gemini).
 */
export default function AstroCaiChatWidget({
  avatarUrl,
  activeBody,
  selectedLayer,
  inferenceMode,
  simulateOffline,
  soundEnabled,
  onAiUsed,
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'Woof! Hi friend! I’m Astro-Cai 🐾 Ask me anything about planets, rockets, or space junk — even offline!',
      providerLabel: 'Astro-Cai · Ready',
    },
  ]);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (promptText, displayLabel) => {
    const q = (promptText ?? input).trim();
    if (!q || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: displayLabel || q }]);
    setLoading(true);
    try {
      const res = await askLayerTutor({
        body: activeBody,
        layer: selectedLayer || activeBody.layers[0],
        question: `Reply as Astro-Cai, an adorable friendly space Shiba Inu puppy ("Woof! 🐾") in 2 short playful sentences for a kid: ${q}`,
        audience: 'kid',
        inferenceMode,
        simulateOffline,
      });
      onAiUsed?.(res.source === 'cloud' ? 'cloud' : 'on-device');
      if (soundEnabled) playCorrectSound();
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: res.text,
          source: res.source,
          providerLabel: res.providerLabel,
          latencyMs: res.latencyMs,
          costUsd: res.costUsd,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'ai', text: `Ruff! Something went wrong: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cai-chat-dock">
      {open ? (
        <div className="cai-chat-window">
          <div className="cai-chat-head">
            <img src={avatarUrl} alt="Astro-Cai" className="cai-chat-avatar" />
            <div className="cai-chat-title">
              <strong>Chat with Astro-Cai 🐾</strong>
              <span>
                {simulateOffline ? '⚡ Offline · On-Device Nano' : '✨ Hybrid AI Space Buddy'}
              </span>
            </div>
            <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close chat">
              <X size={15} />
            </button>
          </div>

          <div className="cai-chat-messages" ref={scrollRef}>
            {messages.map((m, i) => (
              <div key={i} className={`cai-msg ${m.role}`}>
                <p>{m.text}</p>
                {m.providerLabel && m.latencyMs != null && (
                  <div className="cai-msg-meta">
                    {m.source === 'cloud' ? <Cloud size={10} /> : <Cpu size={10} />}
                    <span>{m.providerLabel} · {m.latencyMs}ms · {m.costUsd}</span>
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="cai-msg ai typing">🐾 Astro-Cai is sniffing out an answer...</div>}
          </div>

          <div className="cai-quick-chips">
            {QUICK_TOPICS.map((item, idx) => (
              <button key={idx} onClick={() => sendMessage(item.q, `${item.icon} ${item.label}`)} disabled={loading}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <form
            className="cai-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              placeholder="Say hi or ask Astro-Cai anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()}>
              <Send size={14} />
            </button>
          </form>
        </div>
      ) : (
        <button className="cai-fab" onClick={() => setOpen(true)}>
          <span className="cai-fab-bubble">
            <Sparkles size={12} /> Chat with Astro-Cai!
          </span>
          <img src={avatarUrl} alt="Chat with Astro-Cai" className="cai-fab-img" />
        </button>
      )}
    </div>
  );
}
