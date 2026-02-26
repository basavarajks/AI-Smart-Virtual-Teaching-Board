import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { lectureAPI } from '../utils/api';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    lectureAPI.getHistory().then(({ data }) => { setLectures(data.lectures || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const fmt = (secs) => { if (!secs) return '—'; const m = Math.floor(secs / 60), s = secs % 60; return `${m}m ${s}s`; };
  const fmtDate = (d) => d ? new Date(d).toLocaleString() : '—';

  const s = {
    page: { minHeight: '100vh', background: '#080c14' },
    nav: { background: '#0e1420', borderBottom: '1px solid #1e2d4a', padding: '16px 32px', display: 'flex', alignItems: 'center', gap: '16px' },
    main: { maxWidth: '1100px', margin: '0 auto', padding: '40px 24px' },
    card: { background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '16px', overflow: 'hidden', marginBottom: '12px', cursor: 'pointer', transition: 'all 0.2s' },
    row: { padding: '20px 24px', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 80px', gap: '16px', alignItems: 'center' },
    detail: { padding: '24px', borderTop: '1px solid #1e2d4a', background: '#141c2e' },
  };

  return (
    <div style={s.page}>
      <nav style={s.nav}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', color: '#00d4ff', cursor: 'pointer', fontSize: '20px' }}>←</button>
        <span style={{ fontWeight: '800', fontSize: '18px', background: 'linear-gradient(135deg,#00d4ff,#7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Lecture History</span>
        <span style={{ fontSize: '14px', color: '#64748b' }}>{lectures.length} total lectures</span>
      </nav>

      <div style={s.main}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>⏳ Loading history...</div>
        ) : lectures.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
            <div>No lectures yet. Start your first class!</div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div style={{ ...s.row, color: '#64748b', fontSize: '11px', fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '8px', borderBottom: '1px solid #1e2d4a' }}>
              <span>Title</span><span>Room</span><span>Date</span><span>Duration</span><span>Students</span><span>Status</span>
            </div>

            {lectures.map(l => (
              <div key={l.id} style={{ ...s.card, borderColor: selected?.id === l.id ? '#00d4ff' : '#1e2d4a' }}
                onMouseEnter={e => { if (selected?.id !== l.id) e.currentTarget.style.borderColor = '#1e2d4a80'; }}
                onMouseLeave={e => { if (selected?.id !== l.id) e.currentTarget.style.borderColor = '#1e2d4a'; }}>
                <div style={s.row} onClick={() => setSelected(selected?.id === l.id ? null : l)}>
                  <span style={{ fontWeight: '700', color: '#e2e8f0' }}>{l.title}</span>
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", color: '#00d4ff', fontSize: '14px' }}>{l.room_id}</span>
                  <span style={{ color: '#94a3b8', fontSize: '13px' }}>{new Date(l.start_time).toLocaleDateString()}</span>
                  <span style={{ color: '#94a3b8', fontSize: '13px' }}>{fmt(l.duration_seconds)}</span>
                  <span style={{ color: '#94a3b8', fontSize: '13px' }}>👥 {l.student_count || 0}</span>
                  <span style={{ padding: '4px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: '700', background: l.status === 'active' ? 'rgba(16,185,129,0.2)' : 'rgba(100,116,139,0.2)', color: l.status === 'active' ? '#10b981' : '#64748b', textAlign: 'center' }}>
                    {l.status === 'active' ? '🟢 Live' : 'Ended'}
                  </span>
                </div>

                {/* Expanded detail */}
                {selected?.id === l.id && (
                  <div style={s.detail}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '16px' }}>
                      {[
                        { label: 'Started', value: fmtDate(l.start_time) },
                        { label: 'Ended', value: fmtDate(l.end_time) },
                        { label: 'Recording', value: l.recording_path ? '✅ Saved' : '❌ None' },
                      ].map((item, i) => (
                        <div key={i} style={{ background: '#0e1420', borderRadius: '10px', padding: '14px 16px' }}>
                          <div style={{ fontSize: '11px', color: '#64748b', fontFamily: "'JetBrains Mono',monospace", marginBottom: '4px', textTransform: 'uppercase' }}>{item.label}</div>
                          <div style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '600' }}>{item.value}</div>
                        </div>
                      ))}
                    </div>
                    {l.recording_path && (
                      <a href={`http://localhost:5000${l.recording_path}`} target="_blank" rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '8px', background: 'rgba(124,58,237,0.2)', border: '1px solid rgba(124,58,237,0.4)', color: '#a78bfa', textDecoration: 'none', fontSize: '14px', fontWeight: '700' }}>
                        🎥 Download Recording
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
