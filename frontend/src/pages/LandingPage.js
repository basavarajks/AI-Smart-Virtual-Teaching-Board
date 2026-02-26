import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('smartboard_token');
    if (token) navigate('/dashboard');
  }, [navigate]);

  const s = {
    page: {
      minHeight: '100vh', background: '#080c14', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: '40px 24px', position: 'relative',
      overflow: 'hidden', backgroundImage: 'linear-gradient(rgba(0,212,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,0.03) 1px,transparent 1px)',
      backgroundSize: '40px 40px',
    },
    orb1: { position: 'absolute', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(0,212,255,0.12),transparent 70%)', top: '-200px', left: '-200px', filter: 'blur(80px)', pointerEvents: 'none' },
    orb2: { position: 'absolute', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(124,58,237,0.10),transparent 70%)', bottom: '-100px', right: '-100px', filter: 'blur(80px)', pointerEvents: 'none' },
    content: { position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: '800px' },
    badge: { display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)', borderRadius: '100px', padding: '6px 18px', fontFamily: 'monospace', fontSize: '12px', color: '#00d4ff', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '32px' },
    dot: { width: '6px', height: '6px', background: '#00d4ff', borderRadius: '50%', display: 'inline-block' },
    h1: { fontSize: 'clamp(38px,7vw,80px)', fontWeight: '800', lineHeight: '1.05', marginBottom: '24px' },
    line1: { color: '#e2e8f0', display: 'block' },
    line2: { display: 'block', background: 'linear-gradient(135deg,#00d4ff 0%,#7c3aed 50%,#10b981 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' },
    sub: { fontSize: '18px', color: '#64748b', maxWidth: '560px', lineHeight: '1.7', marginBottom: '48px', fontWeight: '400', margin: '0 auto 48px' },
    tags: { display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center', marginBottom: '48px' },
    buttons: { display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '12px' },
    btnPrimary: { padding: '16px 40px', borderRadius: '12px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', background: 'linear-gradient(135deg,#00d4ff,#7c3aed)', color: '#fff', border: 'none', fontFamily: 'inherit', transition: 'all 0.2s' },
    btnSecondary: { padding: '16px 40px', borderRadius: '12px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', background: 'transparent', color: '#e2e8f0', border: '1px solid #1e2d4a', fontFamily: 'inherit', transition: 'all 0.2s' },
    featGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '16px', marginTop: '64px', maxWidth: '900px', width: '100%' },
    featCard: { background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '16px', padding: '24px', textAlign: 'center', transition: 'all 0.2s', cursor: 'default' },
  };

  const TAGS = [
    { label: 'Computer Vision', col: '#00d4ff', bg: 'rgba(0,212,255,0.1)', border: 'rgba(0,212,255,0.3)' },
    { label: 'MediaPipe Hands', col: '#a78bfa', bg: 'rgba(124,58,237,0.1)', border: 'rgba(124,58,237,0.3)' },
    { label: 'Real-time WebSocket', col: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)' },
    { label: 'Voice Commands', col: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)' },
    { label: '100% Free', col: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)' },
  ];

  const FEATURES = [
    { icon: '✋', name: 'Gesture Control', desc: '21 hand landmarks' },
    { icon: '🎥', name: 'Live Streaming', desc: 'WebSocket real-time' },
    { icon: '⏺️', name: 'Lecture Recording', desc: 'Auto-save MP4' },
    { icon: '🧠', name: 'AI Shape Snap', desc: 'Perfect shapes' },
    { icon: '🎤', name: 'Voice Commands', desc: '15+ commands' },
    { icon: '🖼️', name: 'Image Board', desc: 'Drag, resize, rotate' },
  ];

  return (
    <div style={s.page}>
      <div style={s.orb1} />
      <div style={s.orb2} />

      <div style={s.content}>
        <div style={s.badge}><span style={s.dot} /> Final Year AI Project 2025</div>

        <h1 style={s.h1}>
          <span style={s.line1}>AI Smart Virtual</span>
          <span style={s.line2}>Teaching Board</span>
        </h1>

        <p style={s.sub}>
          Touchless gesture-controlled classroom. Draw in air, stream live,
          record lectures — all free, all browser-based.
        </p>

        <div style={s.tags}>
          {TAGS.map((t, i) => (
            <span key={i} style={{ padding: '8px 16px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '12px', fontWeight: '600', border: '1px solid', background: t.bg, borderColor: t.border, color: t.col }}>
              {t.label}
            </span>
          ))}
        </div>

        <div style={s.buttons}>
          <button style={s.btnPrimary} onClick={() => navigate('/register')}
            onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.15)'}
            onMouseLeave={e => e.currentTarget.style.filter = 'none'}>
            🚀 Get Started Free
          </button>
          <button style={s.btnSecondary} onClick={() => navigate('/login')}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#00d4ff'; e.currentTarget.style.color = '#00d4ff'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e2d4a'; e.currentTarget.style.color = '#e2e8f0'; }}>
            🔐 Teacher Login
          </button>
        </div>
        <div style={{ textAlign: 'center' }}>
          <button style={{ ...s.btnSecondary, marginTop: '8px', padding: '12px 32px', fontSize: '14px' }} onClick={() => navigate('/student')}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#10b981'; e.currentTarget.style.color = '#10b981'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e2d4a'; e.currentTarget.style.color = '#e2e8f0'; }}>
            🎓 Join as Student
          </button>
        </div>
      </div>

      <div style={s.featGrid}>
        {FEATURES.map((f, i) => (
          <div key={i} style={s.featCard}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#00d4ff'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,212,255,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e2d4a'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>{f.icon}</div>
            <div style={{ fontSize: '15px', fontWeight: '700', marginBottom: '6px' }}>{f.name}</div>
            <div style={{ fontSize: '12px', color: '#64748b', fontFamily: 'monospace' }}>{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
