import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import io from 'socket.io-client';

let socket = null;

export default function StudentPage() {
  const [roomId, setRoomId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [joined, setJoined] = useState(false);
  const [messages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [handRaised, setHandRaised] = useState(false);
  const [boardImg, setBoardImg] = useState(null);
  const [classEnded, setClassEnded] = useState(false);
  const chatBottomRef = useRef(null);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => {
    return () => { if (socket) socket.disconnect(); };
  }, []);

  const joinClass = () => {
    if (!roomId.trim() || !studentName.trim()) {
      toast.error('Enter your name and room ID');
      return;
    }

    socket = io('http://localhost:5000');

    socket.emit('student:join', { roomId: roomId.toUpperCase(), studentName });

    socket.on('class:joined', ({ boardState }) => {
      setJoined(true);
      if (boardState) setBoardImg(boardState);
      toast.success('Joined class successfully!');
    });

    socket.on('error', ({ message }) => {
      toast.error(message);
    });

    socket.on('board:sync', ({ imageData }) => {
      setBoardImg(imageData);
    });

    socket.on('board:clear', () => {
      setBoardImg(null);
    });

    socket.on('chat:message', (msg) => {
      setChatMessages(prev => [...prev, msg]);
    });

    socket.on('class:ended', ({ message }) => {
      setClassEnded(true);
      toast.info(message);
    });
  };

  const raiseHand = () => {
    if (!socket) return;
    socket.emit('student:raise-hand', { roomId: roomId.toUpperCase(), studentName });
    setHandRaised(true);
    toast.success('Hand raised! Teacher notified.');
    setTimeout(() => setHandRaised(false), 5000);
  };

  const sendChat = () => {
    if (!chatInput.trim() || !socket) return;
    socket.emit('chat:message', {
      roomId: roomId.toUpperCase(),
      sender: studentName,
      message: chatInput,
      isTeacher: false,
    });
    setChatInput('');
  };

  const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '10px',
    background: '#141c2e',
    border: '1px solid #1e2d4a',
    color: '#e2e8f0',
    fontSize: '15px',
    marginBottom: '16px',
    outline: 'none',
    fontFamily: 'inherit',
  };

  const btnGreen = {
    width: '100%',
    padding: '14px',
    borderRadius: '10px',
    border: 'none',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    fontFamily: 'inherit',
    background: 'linear-gradient(135deg,#10b981,#00d4ff)',
    color: '#fff',
  };

  const pageStyle = {
    minHeight: '100vh',
    background: '#080c14',
    display: 'flex',
    flexDirection: 'column',
    alignItems: joined ? 'stretch' : 'center',
    justifyContent: joined ? 'flex-start' : 'center',
    padding: joined ? '0' : '24px',
    backgroundImage: 'linear-gradient(rgba(0,212,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,0.03) 1px,transparent 1px)',
    backgroundSize: '40px 40px',
  };

  if (!joined) {
    return (
      <div style={pageStyle}>
        <div style={{ background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '20px', padding: '48px', width: '100%', maxWidth: '440px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎓</div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px', color: '#e2e8f0' }}>Join Class</h1>
          <p style={{ color: '#64748b', marginBottom: '32px', fontSize: '14px' }}>
            Enter your name and the Room ID from your teacher
          </p>
          <input
            style={inputStyle}
            placeholder="Your full name"
            value={studentName}
            onChange={e => setStudentName(e.target.value)}
            onFocus={e => e.target.style.borderColor = '#10b981'}
            onBlur={e => e.target.style.borderColor = '#1e2d4a'}
          />
          <input
            style={{ ...inputStyle, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.2em', fontSize: '20px', textAlign: 'center' }}
            placeholder="ROOM ID"
            maxLength={6}
            value={roomId}
            onChange={e => setRoomId(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && joinClass()}
            onFocus={e => e.target.style.borderColor = '#10b981'}
            onBlur={e => e.target.style.borderColor = '#1e2d4a'}
          />
          <button style={btnGreen} onClick={joinClass}>
            ▶️ Join Class
          </button>
          <p style={{ marginTop: '16px', fontSize: '12px', color: '#64748b', fontFamily: 'monospace' }}>
            No account needed • Just name + room ID
          </p>
        </div>
      </div>
    );
  }

  if (classEnded) {
    return (
      <div style={{ ...pageStyle, alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '20px', padding: '48px', maxWidth: '440px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏁</div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px', color: '#e2e8f0' }}>Class Ended</h1>
          <p style={{ color: '#64748b' }}>Thank you for attending! See you next time.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#080c14' }}>

      {/* Navbar */}
      <div style={{ background: '#0e1420', borderBottom: '1px solid #1e2d4a', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
        <span style={{ fontWeight: '800', background: 'linear-gradient(135deg,#10b981,#00d4ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          🎓 Student View
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#00d4ff', background: 'rgba(0,212,255,0.1)', padding: '3px 10px', borderRadius: '100px', border: '1px solid rgba(0,212,255,0.3)' }}>
          Room: {roomId}
        </span>
        <span style={{ fontSize: '12px', color: '#94a3b8' }}>👤 {studentName}</span>
        <div style={{ flex: 1 }} />
        <button
          onClick={raiseHand}
          style={{
            padding: '8px 16px', borderRadius: '10px', fontWeight: '700', fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit',
            background: handRaised ? 'rgba(245,158,11,0.3)' : 'rgba(245,158,11,0.1)',
            border: handRaised ? '1px solid #f59e0b' : '1px solid rgba(245,158,11,0.3)',
            color: '#f59e0b',
          }}>
          {handRaised ? '✋ Hand Raised!' : '✋ Raise Hand'}
        </button>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* Board viewer */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0f1a', position: 'relative' }}>
          {boardImg ? (
            <img src={boardImg} alt="Live Board" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
          ) : (
            <div style={{ textAlign: 'center', color: '#1e2d4a' }}>
              <div style={{ fontSize: '56px', marginBottom: '12px', opacity: 0.4 }}>📺</div>
              <div style={{ fontSize: '18px', fontWeight: '700' }}>Waiting for teacher...</div>
              <div style={{ fontSize: '13px', marginTop: '8px', fontFamily: 'monospace' }}>Board syncs automatically when teacher draws</div>
            </div>
          )}
        </div>

        {/* Chat panel */}
        <div style={{ width: '260px', background: '#0e1420', borderLeft: '1px solid #1e2d4a', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid #1e2d4a', fontWeight: '700', fontSize: '14px' }}>
            💬 Class Chat
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {messages.length === 0 && (
              <div style={{ color: '#64748b', fontSize: '13px', textAlign: 'center', marginTop: '20px' }}>
                No messages yet
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} style={{
                background: msg.isTeacher ? 'rgba(0,212,255,0.08)' : 'rgba(255,255,255,0.04)',
                borderRadius: '10px', padding: '8px 12px',
                border: msg.isTeacher ? '1px solid rgba(0,212,255,0.2)' : '1px solid #1e2d4a',
              }}>
                <div style={{ fontSize: '11px', color: msg.isTeacher ? '#00d4ff' : '#a78bfa', fontWeight: '700', marginBottom: '2px' }}>
                  {msg.isTeacher ? '👩‍🏫' : '🎓'} {msg.sender}
                </div>
                <div style={{ fontSize: '13px', color: '#e2e8f0' }}>{msg.message}</div>
                <div style={{ fontSize: '10px', color: '#64748b', marginTop: '2px' }}>{msg.time}</div>
              </div>
            ))}
            <div ref={chatBottomRef} />
          </div>

          <div style={{ padding: '12px', borderTop: '1px solid #1e2d4a', display: 'flex', gap: '8px' }}>
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendChat()}
              placeholder="Type message..."
              style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: '#141c2e', border: '1px solid #1e2d4a', color: '#e2e8f0', fontSize: '13px', outline: 'none', fontFamily: 'inherit' }}
            />
            <button
              onClick={sendChat}
              style={{ padding: '8px 12px', borderRadius: '8px', background: 'linear-gradient(135deg,#10b981,#00d4ff)', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: '700' }}>
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
