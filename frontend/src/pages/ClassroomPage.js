import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import io from 'socket.io-client';
import { classifyGesture, getIndexTipPosition, getPinchPoint, getPinchDistance, initMediaPipe, normalizeToCanvas, GESTURES } from '../utils/gestureEngine';
import { drawStroke, erase, clearCanvas, drawCursor, snapToShape, drawSnappedShape, exportAsPDF, exportCanvasAsPNG, drawGrid } from '../utils/drawingEngine';
import { startVoiceRecognition, stopVoiceRecognition } from '../utils/voiceEngine';
import { startRecording, stopRecording, downloadRecording, getRecordingDuration } from '../utils/recordingEngine';
import { lectureAPI, uploadAPI } from '../utils/api';

// ── Color Palette ─────────────────────────────────────────────────────────────
const COLORS = [
  { name: 'White', value: '#ffffff' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Blue', value: '#00d4ff' },
  { name: 'Green', value: '#10b981' },
  { name: 'Yellow', value: '#fbbf24' },
  { name: 'Purple', value: '#a78bfa' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Pink', value: '#ec4899' },
];

let socket = null;

export default function ClassroomPage() {
  const navigate = useNavigate();

  // Canvas refs
  const videoRef = useRef(null);
  const canvasRef = useRef(null);       // drawing canvas
  const overlayRef = useRef(null);       // gesture overlay

  // History for undo/redo
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);

  // State
  const [tool, setTool] = useState('draw');         // draw | erase | select
  const [color, setColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState(4);
  const [currentGesture, setCurrentGesture] = useState('NONE');
  const [isDrawing, setIsDrawing] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [gestureMode, setGestureMode] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState('00:00');
  const [showGrid, setShowGrid] = useState(true);
  const [students, setStudents] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showVoiceHelp, setShowVoiceHelp] = useState(false);
  const [shapeSnap, setShapeSnap] = useState(false);
  const [images, setImages] = useState([]);            // board images
  const [selectedImage, setSelectedImage] = useState(null);

  // Drawing state refs (avoid re-renders in animation loop)
  const isDrawingRef = useRef(false);
  const currentPathRef = useRef([]);
  const lastPointRef = useRef(null);
  const toolRef = useRef('draw');
  const colorRef = useRef('#ffffff');
  const brushSizeRef = useRef(4);
  const gestureRef = useRef('NONE');
  const voiceRecognitionRef = useRef(null);
  const recordingStartRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const autoSaveTimerRef = useRef(null);
  const lectureRef = useRef(null);
  const userRef = useRef(JSON.parse(localStorage.getItem('smartboard_user') || '{}'));

  // Sync tool/color to refs
  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => { brushSizeRef.current = brushSize; }, [brushSize]);

  // ── Setup on mount ──────────────────────────────────────────────────────────
  useEffect(() => {
    const lecture = JSON.parse(localStorage.getItem('current_lecture') || '{}');
    lectureRef.current = lecture;

    // Connect socket
    socket = io('http://localhost:5000');
    socket.emit('teacher:start-class', { roomId: lecture.roomId, teacherName: userRef.current.name });

    socket.on('student:joined', ({ name, count }) => {
      setStudents(prev => [...prev.filter(s => s !== name), name]);
      toast.info(`🎓 ${name} joined the class`);
    });

    socket.on('student:left', ({ count }) => {
      if (count === 0) setStudents([]);
    });

    socket.on('chat:message', (msg) => {
      setChatMessages(prev => [...prev, msg]);
    });

    socket.on('student:raised-hand', ({ name }) => {
      toast.info(`✋ ${name} raised their hand!`, { autoClose: 5000 });
    });

    // Auto-save every 5 minutes
    autoSaveTimerRef.current = setInterval(() => {
      saveBoard(false);
    }, 5 * 60 * 1000);

    return () => {
      socket?.emit('teacher:end-class', { roomId: lecture.roomId });
      socket?.disconnect();
      clearInterval(autoSaveTimerRef.current);
      clearInterval(recordingTimerRef.current);
      stopVoiceRecognition(voiceRecognitionRef.current);
    };
  }, []);

  // ── Initialize Camera ───────────────────────────────────────────────────────
  const initCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: 'user' },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraOn(true);
        initGestureTracking();
        toast.success('📷 Camera ready! Show your hand to draw.');
      }
    } catch (err) {
      toast.error('Camera access denied. Click Allow when browser asks.');
    }
  }, []);

  // ── MediaPipe gesture tracking ──────────────────────────────────────────────
  const initGestureTracking = useCallback(() => {
    if (!videoRef.current || !window.Hands) return;

    initMediaPipe(videoRef.current, (results) => {
      if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
        setCurrentGesture('NONE');
        gestureRef.current = 'NONE';
        return;
      }

      const landmarks = results.multiHandLandmarks[0];
      const gesture = classifyGesture(landmarks);
      setCurrentGesture(gesture);
      gestureRef.current = gesture;

      const canvas = canvasRef.current;
      const overlay = overlayRef.current;
      if (!canvas || !overlay) return;

      const indexPos = getIndexTipPosition(landmarks);
      if (!indexPos) return;

      const canvasPos = normalizeToCanvas(indexPos, canvas.width, canvas.height);
      if (!canvasPos) return;

      const ctx = canvas.getContext('2d');
      const octx = overlay.getContext('2d');
      octx.clearRect(0, 0, overlay.width, overlay.height);

      // Draw cursor on overlay
      drawCursor(octx, canvasPos.x, canvasPos.y, gesture, colorRef.current);

      // Handle gestures
      if (gesture === GESTURES.DRAW && toolRef.current === 'draw') {
        if (!isDrawingRef.current) {
          isDrawingRef.current = true;
          saveToHistory();
        }
        currentPathRef.current.push(canvasPos);
        if (currentPathRef.current.length > 1) {
          drawStroke(ctx, currentPathRef.current, colorRef.current, brushSizeRef.current);
        }
        lastPointRef.current = canvasPos;

        // Broadcast to students
        socket?.emit('board:draw', {
          roomId: lectureRef.current?.roomId,
          drawData: { type: 'draw', point: canvasPos, color: colorRef.current, size: brushSizeRef.current },
        });

      } else if (gesture === GESTURES.ERASE || toolRef.current === 'erase') {
        if (!isDrawingRef.current) {
          isDrawingRef.current = true;
          saveToHistory();
        }
        erase(ctx, canvasPos.x, canvasPos.y, brushSizeRef.current * 3);

      } else {
        // Finger lifted
        if (isDrawingRef.current) {
          isDrawingRef.current = false;

          // Shape snap
          if (shapeSnap && currentPathRef.current.length > 5 && gesture !== GESTURES.ERASE) {
            const shape = snapToShape(currentPathRef.current);
            if (shape) {
              // Redraw with snapped shape
              const lastHistory = historyRef.current[historyIndexRef.current];
              ctx.putImageData(lastHistory, 0, 0);
              drawSnappedShape(ctx, shape, colorRef.current, brushSizeRef.current);
            }
          }

          currentPathRef.current = [];
          lastPointRef.current = null;
        }

        if (gesture === GESTURES.CLEAR) {
          handleClear();
        }
      }
    });
  }, [shapeSnap]);

  // ── Canvas Setup ────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    if (!canvas || !overlay) return;

    const resize = () => {
      const container = canvas.parentElement;
      const w = container.clientWidth;
      const h = container.clientHeight;
      canvas.width = w; canvas.height = h;
      overlay.width = w; overlay.height = h;
      redrawBoard();
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const redrawBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (showGrid) drawGrid(ctx, canvas);
  };

  // ── Mouse/Touch drawing (fallback without gesture) ──────────────────────────
  const startMouseDraw = (e) => {
    if (gestureMode) return;
    const pos = getCanvasPos(e);
    saveToHistory();
    isDrawingRef.current = true;
    currentPathRef.current = [pos];
  };

  const doMouseDraw = (e) => {
    if (!isDrawingRef.current || gestureMode) return;
    const pos = getCanvasPos(e);
    const ctx = canvasRef.current.getContext('2d');
    currentPathRef.current.push(pos);
    if (toolRef.current === 'erase') {
      erase(ctx, pos.x, pos.y, brushSizeRef.current * 3);
    } else {
      drawStroke(ctx, currentPathRef.current, colorRef.current, brushSizeRef.current);
    }
  };

  const endMouseDraw = () => {
    if (!isDrawingRef.current || gestureMode) return;
    isDrawingRef.current = false;
    currentPathRef.current = [];
  };

  const getCanvasPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  // ── History (Undo/Redo) ─────────────────────────────────────────────────────
  const saveToHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
    historyRef.current.push(imageData);
    if (historyRef.current.length > 50) historyRef.current.shift();
    historyIndexRef.current = historyRef.current.length - 1;
  };

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) { toast.info('Nothing to undo'); return; }
    historyIndexRef.current--;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
  }, []);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) { toast.info('Nothing to redo'); return; }
    historyIndexRef.current++;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
  }, []);

  // ── Board Actions ───────────────────────────────────────────────────────────
  const handleClear = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    saveToHistory();
    clearCanvas(canvas.getContext('2d'), canvas);
    if (showGrid) drawGrid(canvas.getContext('2d'), canvas);
    socket?.emit('board:clear', { roomId: lectureRef.current?.roomId });
    toast.info('Board cleared');
  }, [showGrid]);

  const saveBoard = useCallback(async (notify = true) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const imageData = exportCanvasAsPNG(canvas);
    try {
      await lectureAPI.saveBoard(lectureRef.current?.id || 1, { imageData, title: `Auto-save ${new Date().toLocaleTimeString()}` });
      if (notify) toast.success('✅ Board saved!');
    } catch { if (notify) toast.error('Save failed'); }
  }, []);

  const handleScreenshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = exportCanvasAsPNG(canvas);
    const a = document.createElement('a');
    a.href = url;
    a.download = `board_${Date.now()}.png`;
    a.click();
    toast.success('📸 Screenshot downloaded!');
  };

  const handleExportPDF = async () => {
    await exportAsPDF(canvasRef.current, 'Smart Board Lecture');
    toast.success('📄 PDF exported!');
  };

  // ── Image Upload ─────────────────────────────────────────────────────────────
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const { data } = await uploadAPI.uploadImage(file);
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        const scale = Math.min(300 / img.width, 200 / img.height, 1);
        const w = img.width * scale, h = img.height * scale;
        const newImg = {
          id: Date.now(), element: img, url: data.url,
          x: 100, y: 100, width: w, height: h, rotation: 0, opacity: 1, locked: false,
        };
        setImages(prev => [...prev, newImg]);
        renderImages([...images, newImg]);
      };
      img.src = `http://localhost:5000${data.url}`;
      toast.success('Image added to board!');
    } catch { toast.error('Image upload failed'); }
  };

  const renderImages = (imgs) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    imgs.forEach(img => {
      ctx.save();
      ctx.globalAlpha = img.opacity;
      ctx.translate(img.x + img.width / 2, img.y + img.height / 2);
      ctx.rotate((img.rotation * Math.PI) / 180);
      ctx.drawImage(img.element, -img.width / 2, -img.height / 2, img.width, img.height);
      ctx.restore();
    });
  };

  // ── Recording ────────────────────────────────────────────────────────────────
  const handleRecord = async () => {
    if (isRecording) {
      stopRecording();
      clearInterval(recordingTimerRef.current);
      setIsRecording(false);
      toast.info('Recording stopped. Preparing download...');
    } else {
      try {
        await startRecording(
          canvasRef.current,
          () => {
            setIsRecording(true);
            recordingStartRef.current = Date.now();
            recordingTimerRef.current = setInterval(() => {
              setRecordingTime(getRecordingDuration(recordingStartRef.current));
            }, 1000);
          },
          (blob) => {
            downloadRecording(blob);
            toast.success('🎥 Recording downloaded!');
          }
        );
      } catch (err) {
        toast.error(err.message);
      }
    }
  };

  // ── Voice Commands Handler ────────────────────────────────────────────────────
  const handleVoiceCommand = useCallback((action, transcript) => {
    toast.info(`🎤 "${transcript}"`, { autoClose: 2000 });
    const colorMap = { COLOR_RED: '#ef4444', COLOR_BLUE: '#00d4ff', COLOR_GREEN: '#10b981', COLOR_WHITE: '#ffffff', COLOR_YELLOW: '#fbbf24' };
    if (colorMap[action]) { setColor(colorMap[action]); return; }
    switch (action) {
      case 'CLEAR': handleClear(); break;
      case 'SAVE': saveBoard(); break;
      case 'UNDO': undo(); break;
      case 'REDO': redo(); break;
      case 'SCREENSHOT': handleScreenshot(); break;
      case 'EXPORT_PDF': handleExportPDF(); break;
      case 'RECORD_START': if (!isRecording) handleRecord(); break;
      case 'RECORD_STOP': if (isRecording) handleRecord(); break;
      case 'ERASER': setTool('erase'); break;
      case 'DRAW_MODE': setTool('draw'); break;
      case 'SIZE_UP': setBrushSize(s => Math.min(s + 2, 30)); break;
      case 'SIZE_DOWN': setBrushSize(s => Math.max(s - 2, 1)); break;
      case 'TOGGLE_GRID': setShowGrid(g => !g); break;
      case 'END_CLASS': handleEndClass(); break;
    }
  }, [isRecording, handleClear, saveBoard, undo, redo]);

  const toggleVoice = () => {
    if (voiceOn) {
      stopVoiceRecognition(voiceRecognitionRef.current);
      voiceRecognitionRef.current = null;
      setVoiceOn(false);
    } else {
      voiceRecognitionRef.current = startVoiceRecognition(
        handleVoiceCommand,
        (listening) => setVoiceOn(listening),
        (err) => toast.error(err)
      );
      setVoiceOn(true);
    }
  };

  // ── End Class ────────────────────────────────────────────────────────────────
  const handleEndClass = async () => {
    if (!window.confirm('End the class?')) return;
    stopVoiceRecognition(voiceRecognitionRef.current);
    if (isRecording) stopRecording();
    try {
      const canvas = canvasRef.current;
      const snapshot = canvas ? exportCanvasAsPNG(canvas) : null;
      await lectureAPI.end(lectureRef.current?.id, { studentCount: students.length, boardSnapshot: snapshot });
    } catch {}
    socket?.emit('teacher:end-class', { roomId: lectureRef.current?.roomId });
    navigate('/dashboard');
  };

  // ── Send Chat ────────────────────────────────────────────────────────────────
  const sendChat = () => {
    if (!chatInput.trim()) return;
    socket?.emit('chat:message', {
      roomId: lectureRef.current?.roomId,
      sender: userRef.current.name,
      message: chatInput,
      isTeacher: true,
    });
    setChatInput('');
  };

  // ── Keyboard shortcuts ────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); undo(); }
      if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
      if (e.key === 'c' && e.ctrlKey) return;
      if (e.key === 'Escape') setSelectedImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  // ── Gesture color for badge ───────────────────────────────────────────────────
  const gestureColors = { DRAW: '#10b981', CURSOR: '#00d4ff', ERASE: '#ef4444', CLEAR: '#f59e0b', PINCH: '#a78bfa', NONE: '#64748b' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#080c14', overflow: 'hidden' }}>

      {/* ── TOP BAR ─────────────────────────────────────────────────────────── */}
      <div style={{ background: '#0e1420', borderBottom: '1px solid #1e2d4a', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', flexShrink: 0 }}>

        {/* Logo */}
        <span style={{ fontWeight: '800', fontSize: '16px', background: 'linear-gradient(135deg,#00d4ff,#7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginRight: '8px' }}>🎯 SmartBoard</span>

        {/* Room ID */}
        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: '12px', background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)', color: '#00d4ff', padding: '4px 12px', borderRadius: '100px' }}>
          Room: {lectureRef.current?.roomId || 'N/A'}
        </span>

        {/* Gesture status */}
        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: '11px', color: gestureColors[currentGesture], background: `${gestureColors[currentGesture]}20`, border: `1px solid ${gestureColors[currentGesture]}40`, padding: '4px 10px', borderRadius: '100px' }}>
          ✋ {currentGesture}
        </span>

        {/* Students */}
        <span style={{ fontSize: '12px', color: '#10b981', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', padding: '4px 10px', borderRadius: '100px' }}>
          🎓 {students.length} students
        </span>

        {/* Recording indicator */}
        {isRecording && (
          <span style={{ fontSize: '12px', color: '#ef4444', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', padding: '4px 10px', borderRadius: '100px', animation: 'pulse 1s ease-in-out infinite' }}>
            ⏺ {recordingTime}
          </span>
        )}

        <div style={{ flex: 1 }} />

        {/* Action buttons */}
        {[
          { icon: '↩️', label: 'Undo', onClick: undo },
          { icon: '↪️', label: 'Redo', onClick: redo },
          { icon: '📸', label: 'Screenshot', onClick: handleScreenshot },
          { icon: '📄', label: 'PDF', onClick: handleExportPDF },
          { icon: '💾', label: 'Save', onClick: () => saveBoard() },
          { icon: showGrid ? '⬛' : '⬜', label: 'Grid', onClick: () => setShowGrid(g => !g) },
          { icon: '🔲', label: `Snap: ${shapeSnap ? 'ON' : 'OFF'}`, onClick: () => setShapeSnap(s => !s) },
          { icon: isRecording ? '⏹️' : '⏺️', label: isRecording ? 'Stop' : 'Record', onClick: handleRecord, color: isRecording ? '#ef4444' : undefined },
          { icon: voiceOn ? '🎤' : '🎙️', label: voiceOn ? 'Voice ON' : 'Voice', onClick: toggleVoice, color: voiceOn ? '#10b981' : undefined },
          { icon: '💬', label: `Chat${chatMessages.length > 0 ? ` (${chatMessages.length})` : ''}`, onClick: () => setShowChat(c => !c) },
        ].map((btn, i) => (
          <button key={i} onClick={btn.onClick} title={btn.label}
            style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid #1e2d4a', color: btn.color || '#94a3b8', cursor: 'pointer', fontSize: '13px', transition: 'all 0.2s', fontFamily: "'Syne',sans-serif" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#00d4ff'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e2d4a'; e.currentTarget.style.color = btn.color || '#94a3b8'; }}>
            {btn.icon}
          </button>
        ))}

        <button onClick={handleEndClass}
          style={{ padding: '6px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: '700', fontFamily: "'Syne',sans-serif" }}>
          ⏹ End Class
        </button>
      </div>

      {/* ── MAIN AREA ─────────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* ── LEFT TOOLBAR ───────────────────────────────────────────────────── */}
        <div style={{ width: '60px', background: '#0e1420', borderRight: '1px solid #1e2d4a', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 8px', gap: '8px', overflow: 'auto' }}>

          {/* Tools */}
          {[
            { icon: '✏️', t: 'draw', tip: 'Draw (D)' },
            { icon: '◽', t: 'erase', tip: 'Erase (E)' },
            { icon: '🔲', t: 'select', tip: 'Select' },
          ].map(({ icon, t, tip }) => (
            <button key={t} title={tip} onClick={() => setTool(t)}
              style={{ width: '44px', height: '44px', borderRadius: '10px', background: tool === t ? 'rgba(0,212,255,0.2)' : 'transparent', border: `1px solid ${tool === t ? '#00d4ff' : '#1e2d4a'}`, cursor: 'pointer', fontSize: '18px', transition: 'all 0.15s' }}>
              {icon}
            </button>
          ))}

          <div style={{ width: '100%', height: '1px', background: '#1e2d4a', margin: '4px 0' }} />

          {/* Colors */}
          {COLORS.map(c => (
            <button key={c.value} title={c.name} onClick={() => { setColor(c.value); setTool('draw'); }}
              style={{ width: '28px', height: '28px', borderRadius: '50%', background: c.value, border: `2px solid ${color === c.value ? '#fff' : 'transparent'}`, cursor: 'pointer', transition: 'all 0.15s', transform: color === c.value ? 'scale(1.2)' : 'none' }} />
          ))}

          <div style={{ width: '100%', height: '1px', background: '#1e2d4a', margin: '4px 0' }} />

          {/* Brush size */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', width: '44px' }}>
            <span style={{ fontSize: '10px', color: '#64748b', fontFamily: "'JetBrains Mono',monospace" }}>{brushSize}px</span>
            <input type="range" min="1" max="30" value={brushSize} onChange={e => setBrushSize(Number(e.target.value))}
              style={{ width: '44px', writingMode: 'bt-lr', WebkitAppearance: 'slider-vertical', height: '80px', cursor: 'pointer' }} />
          </div>

          <div style={{ width: '100%', height: '1px', background: '#1e2d4a', margin: '4px 0' }} />

          {/* Image upload */}
          <label title="Upload Image" style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'transparent', border: '1px solid #1e2d4a', cursor: 'pointer', fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            🖼️<input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
          </label>

          {/* Camera toggle */}
          <button title="Toggle Camera" onClick={cameraOn ? () => setCameraOn(false) : initCamera}
            style={{ width: '44px', height: '44px', borderRadius: '10px', background: cameraOn ? 'rgba(16,185,129,0.2)' : 'transparent', border: `1px solid ${cameraOn ? '#10b981' : '#1e2d4a'}`, cursor: 'pointer', fontSize: '18px' }}>
            {cameraOn ? '📷' : '📸'}
          </button>

          {/* Gesture mode toggle */}
          <button title="Gesture Mode" onClick={() => setGestureMode(g => !g)}
            style={{ width: '44px', height: '44px', borderRadius: '10px', background: gestureMode ? 'rgba(124,58,237,0.2)' : 'transparent', border: `1px solid ${gestureMode ? '#7c3aed' : '#1e2d4a'}`, cursor: 'pointer', fontSize: '18px' }}>
            ✋
          </button>

          {/* Clear */}
          <button title="Clear Board" onClick={handleClear}
            style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', cursor: 'pointer', fontSize: '18px' }}>
            🗑️
          </button>
        </div>

        {/* ── CANVAS AREA ────────────────────────────────────────────────────── */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#080c14' }}>

          {/* Video feed (mirrored, behind canvas) */}
          <video ref={videoRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: cameraOn ? 0.15 : 0, transform: 'scaleX(-1)', zIndex: 0 }} muted playsInline />

          {/* Drawing canvas */}
          <canvas ref={canvasRef}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1, cursor: gestureMode ? 'none' : (tool === 'erase' ? 'crosshair' : 'crosshair') }}
            onMouseDown={startMouseDraw} onMouseMove={doMouseDraw} onMouseUp={endMouseDraw} onMouseLeave={endMouseDraw}
            onTouchStart={startMouseDraw} onTouchMove={doMouseDraw} onTouchEnd={endMouseDraw}
          />

          {/* Gesture overlay (cursor only) */}
          <canvas ref={overlayRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 2, pointerEvents: 'none' }} />

          {/* Empty state hint */}
          {!cameraOn && (
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center', zIndex: 3, pointerEvents: 'none' }}>
              <div style={{ fontSize: '64px', marginBottom: '16px', opacity: 0.3 }}>✋</div>
              <div style={{ color: '#1e2d4a', fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>Click 📷 to enable camera</div>
              <div style={{ color: '#1e2d4a', fontSize: '14px' }}>Or use mouse/touch to draw directly</div>
            </div>
          )}
        </div>

        {/* ── CAMERA PREVIEW (small) ─────────────────────────────────────────── */}
        {cameraOn && (
          <div style={{ position: 'absolute', bottom: '20px', right: showChat ? '280px' : '20px', width: '180px', height: '120px', borderRadius: '12px', overflow: 'hidden', border: '2px solid #1e2d4a', background: '#000', zIndex: 10, transition: 'right 0.3s' }}>
            <video srcObject={videoRef.current?.srcObject} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} muted playsInline autoPlay />
            <div style={{ position: 'absolute', bottom: '4px', left: '6px', fontSize: '10px', color: 'rgba(255,255,255,0.6)', fontFamily: "'JetBrains Mono',monospace" }}>CAM PREVIEW</div>
          </div>
        )}

        {/* ── CHAT PANEL ────────────────────────────────────────────────────── */}
        {showChat && (
          <div style={{ width: '260px', background: '#0e1420', borderLeft: '1px solid #1e2d4a', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid #1e2d4a', fontWeight: '700', fontSize: '14px', display: 'flex', justifyContent: 'space-between' }}>
              💬 Class Chat
              <button onClick={() => setShowChat(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '16px' }}>✕</button>
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {chatMessages.length === 0 && <div style={{ color: '#64748b', fontSize: '13px', textAlign: 'center', marginTop: '20px' }}>No messages yet</div>}
              {chatMessages.map((msg, i) => (
                <div key={i} style={{ background: msg.isTeacher ? 'rgba(0,212,255,0.1)' : 'rgba(255,255,255,0.04)', borderRadius: '10px', padding: '8px 12px', border: `1px solid ${msg.isTeacher ? 'rgba(0,212,255,0.2)' : '#1e2d4a'}` }}>
                  <div style={{ fontSize: '11px', color: msg.isTeacher ? '#00d4ff' : '#a78bfa', fontWeight: '700', marginBottom: '2px' }}>{msg.isTeacher ? '👩‍🏫' : '🎓'} {msg.sender}</div>
                  <div style={{ fontSize: '13px', color: '#e2e8f0' }}>{msg.message}</div>
                  <div style={{ fontSize: '10px', color: '#64748b', marginTop: '2px' }}>{msg.time}</div>
                </div>
              ))}
            </div>
            <div style={{ padding: '12px', borderTop: '1px solid #1e2d4a', display: 'flex', gap: '8px' }}>
              <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()}
                placeholder="Type message..." style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: '#141c2e', border: '1px solid #1e2d4a', color: '#e2e8f0', fontSize: '13px', outline: 'none' }} />
              <button onClick={sendChat} style={{ padding: '8px 12px', borderRadius: '8px', background: 'linear-gradient(135deg,#00d4ff,#7c3aed)', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: '700' }}>→</button>
            </div>
          </div>
        )}
      </div>

      {/* ── GESTURE GUIDE (bottom) ──────────────────────────────────────────── */}
      <div style={{ background: '#080c14', borderTop: '1px solid #1e2d4a', padding: '6px 16px', display: 'flex', gap: '24px', overflow: 'auto', flexShrink: 0 }}>
        {[
          { gesture: '☝️', label: 'Draw' }, { gesture: '✌️', label: 'Move' }, { gesture: '✊', label: 'Erase' },
          { gesture: '🖐️', label: 'Clear' }, { gesture: '🤏', label: 'Resize Img' }, { gesture: '🤟', label: 'Lock Img' },
        ].map((g, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: '16px' }}>{g.gesture}</span>
            <span style={{ fontSize: '11px', color: '#64748b', fontFamily: "'JetBrains Mono',monospace" }}>{g.label}</span>
          </div>
        ))}
        <div style={{ marginLeft: 'auto', fontSize: '11px', color: '#64748b', fontFamily: "'JetBrains Mono',monospace" }}>
          Ctrl+Z: Undo | Ctrl+Y: Redo | Mouse mode when gesture is OFF
        </div>
      </div>
    </div>
  );
}
