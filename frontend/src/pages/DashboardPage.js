import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { lectureAPI } from '../utils/api';

const s = {
  page: { minHeight: '100vh', background: '#080c14', padding: '0' },
  nav: {
    background: '#0e1420', borderBottom: '1px solid #1e2d4a',
    padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  navLogo: { fontSize: '18px', fontWeight: '800', background: 'linear-gradient(135deg,#00d4ff,#7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  navUser: { display: 'flex', alignItems: 'center', gap: '12px' },
  avatar: { width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg,#00d4ff,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: '700', color: '#fff' },
  logoutBtn: { padding: '8px 16px', borderRadius: '8px', background: 'transparent', border: '1px solid #1e2d4a', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontFamily: "'Syne',sans-serif" },
  main: { maxWidth: '1100px', margin: '0 auto', padding: '40px 24px' },
  greeting: { fontSize: '32px', fontWeight: '800', color: '#e2e8f0', marginBottom: '8px' },
  greetingSub: { fontSize: '16px', color: '#64748b', marginBottom: '40px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '40px' },
  card: {
    background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '16px',
    padding: '28px', cursor: 'pointer', transition: 'all 0.2s', position: 'relative', overflow: 'hidden',
  },
  cardIcon: { fontSize: '36px', marginBottom: '16px', display: 'block' },
  cardTitle: { fontSize: '18px', fontWeight: '700', marginBottom: '6px' },
  cardDesc: { fontSize: '13px', color: '#64748b', lineHeight: '1.5', marginBottom: '20px' },
  cardBtn: {
    padding: '10px 20px', borderRadius: '8px', border: 'none',
    fontSize: '13px', fontWeight: '700', cursor: 'pointer', fontFamily: "'Syne',sans-serif",
  },
  historySection: { marginTop: '40px' },
  sectionTitle: { fontSize: '22px', fontWeight: '800', marginBottom: '16px', color: '#e2e8f0' },
  historyTable: { background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '12px', overflow: 'hidden', width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px 20px', textAlign: 'left', fontSize: '11px', fontFamily: "'JetBrains Mono',monospace", color: '#64748b', letterSpacing: '0.08em', textTransform: 'uppercase', borderBottom: '1px solid #1e2d4a' },
  td: { padding: '14px 20px', fontSize: '14px', borderBottom: '1px solid rgba(30,45,74,0.5)', color: '#94a3b8' },
  statusBadge: { padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: '600' },
  emptyState: { textAlign: 'center', padding: '40px', color: '#64748b' },
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [user] = useState(() => JSON.parse(localStorage.getItem('smartboard_user') || '{}'));
  const [lectures, setLectures] = useState([]);
  const [starting, setStarting] = useState(false);
  const [lectureTitle, setLectureTitle] = useState('');

  useEffect(() => {
    lectureAPI.getHistory().then(({ data }) => setLectures(data.lectures || [])).catch(() => {});
  }, []);

  const handleStartClass = async () => {
    setStarting(true);
    try {
      const title = lectureTitle || `Lecture - ${new Date().toLocaleDateString()}`;
      const { data } = await lectureAPI.start(title);
      localStorage.setItem('current_lecture', JSON.stringify(data.lecture));
      toast.success(`Class started! Room: ${data.lecture.roomId}`);
      navigate('/classroom');
    } catch (err) {
      toast.error('Could not start class. Is the server running?');
    } finally { setStarting(false); }
  };

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const formatDuration = (secs) => {
    if (!secs) return '—';
    const m = Math.floor(secs / 60), s = secs % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div style={s.page}>
      {/* Navbar */}
      <nav style={s.nav}>
        <div style={s.navLogo}>🎯 AI Smart Board</div>
        <div style={s.navUser}>
          <div style={s.avatar}>{user.name?.[0]?.toUpperCase() || 'T'}</div>
          <span style={{ fontSize: '14px', color: '#94a3b8' }}>{user.name}</span>
          <button style={s.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </nav>

      <div style={s.main}>
        <div style={s.greeting}>Good day, {user.name?.split(' ')[0]} 👋</div>
        <div style={s.greetingSub}>What would you like to do today?</div>

        {/* Quick actions */}
        <div style={s.grid}>
          {/* Start Class */}
          <div style={{ ...s.card, borderColor: 'rgba(0,212,255,0.3)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='#00d4ff'; e.currentTarget.style.transform='translateY(-4px)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(0,212,255,0.3)'; e.currentTarget.style.transform='none'; }}>
            <span style={s.cardIcon}>🚀</span>
            <div style={s.cardTitle}>Start New Class</div>
            <div style={s.cardDesc}>Launch the AI gesture board. Your students can join using the room ID.</div>
            <input
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: '#141c2e', border: '1px solid #1e2d4a', color: '#e2e8f0', fontSize: '14px', marginBottom: '12px', outline: 'none' }}
              placeholder="Class title (optional)"
              value={lectureTitle}
              onChange={e => setLectureTitle(e.target.value)}
            />
            <button style={{ ...s.cardBtn, background: 'linear-gradient(135deg,#00d4ff,#7c3aed)', color: '#fff', width: '100%', padding: '14px', fontSize: '15px' }}
              onClick={handleStartClass} disabled={starting}>
              {starting ? '⏳ Starting...' : '▶️ Start Class Now'}
            </button>
          </div>

          {/* View History */}
          <div style={{ ...s.card, borderColor: 'rgba(124,58,237,0.3)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='#7c3aed'; e.currentTarget.style.transform='translateY(-4px)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(124,58,237,0.3)'; e.currentTarget.style.transform='none'; }}>
            <span style={s.cardIcon}>📚</span>
            <div style={s.cardTitle}>Lecture History</div>
            <div style={s.cardDesc}>View past classes, recordings, board snapshots and student attendance.</div>
            <button style={{ ...s.cardBtn, background: 'rgba(124,58,237,0.2)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }}
              onClick={() => navigate('/history')}>
              📖 View All Lectures
            </button>
          </div>

          {/* Student Join */}
          <div style={{ ...s.card, borderColor: 'rgba(16,185,129,0.3)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='#10b981'; e.currentTarget.style.transform='translateY(-4px)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(16,185,129,0.3)'; e.currentTarget.style.transform='none'; }}>
            <span style={s.cardIcon}>🎓</span>
            <div style={s.cardTitle}>Student View</div>
            <div style={s.cardDesc}>Share this link with students. They join without an account using a room code.</div>
            <button style={{ ...s.cardBtn, background: 'rgba(16,185,129,0.2)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}
              onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/student`); toast.success('Student link copied!'); }}>
              📋 Copy Student Link
            </button>
          </div>
        </div>

        {/* Quick stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px', marginBottom: '40px' }}>
          {[
            { num: lectures.length, label: 'Total Lectures', color: '#00d4ff' },
            { num: lectures.filter(l => l.status === 'ended').length, label: 'Completed', color: '#10b981' },
            { num: lectures.reduce((a, l) => a + (l.student_count || 0), 0), label: 'Total Students', color: '#7c3aed' },
            { num: lectures.filter(l => l.recording_path).length, label: 'Recordings', color: '#f59e0b' },
          ].map((stat, i) => (
            <div key={i} style={{ background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: '800', color: stat.color, fontFamily: "'JetBrains Mono',monospace" }}>{stat.num}</div>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Recent lectures */}
        <div style={s.historySection}>
          <div style={s.sectionTitle}>Recent Lectures</div>
          {lectures.length === 0 ? (
            <div style={{ ...s.card, ...s.emptyState }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>📭</div>
              <div>No lectures yet. Start your first class!</div>
            </div>
          ) : (
            <table style={s.historyTable}>
              <thead>
                <tr>
                  <th style={s.th}>Title</th>
                  <th style={s.th}>Room</th>
                  <th style={s.th}>Date</th>
                  <th style={s.th}>Duration</th>
                  <th style={s.th}>Students</th>
                  <th style={s.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {lectures.slice(0, 10).map(l => (
                  <tr key={l.id}>
                    <td style={s.td}>{l.title}</td>
                    <td style={{ ...s.td, fontFamily: "'JetBrains Mono',monospace", color: '#00d4ff' }}>{l.room_id}</td>
                    <td style={s.td}>{new Date(l.start_time).toLocaleDateString()}</td>
                    <td style={s.td}>{formatDuration(l.duration_seconds)}</td>
                    <td style={s.td}>{l.student_count || 0}</td>
                    <td style={s.td}>
                      <span style={{ ...s.statusBadge, background: l.status === 'active' ? 'rgba(16,185,129,0.2)' : 'rgba(100,116,139,0.2)', color: l.status === 'active' ? '#10b981' : '#64748b' }}>
                        {l.status === 'active' ? '🟢 Active' : '⚫ Ended'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
