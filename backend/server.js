const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const lectureRoutes = require('./routes/lectures');
const uploadRoutes = require('./routes/upload');
const { initDB } = require('./config/database');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  maxHttpBufferSize: 1e8,
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use('/uploads', express.static(path.join(__dirname, '../assets/images')));
app.use('/recordings', express.static(path.join(__dirname, '../recordings')));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500 });
app.use('/api/', limiter);

app.use('/api/auth', authRoutes);
app.use('/api/lectures', lectureRoutes);
app.use('/api/upload', uploadRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'OK', time: new Date() }));

// ── Socket.io ─────────────────────────────────────────────────────────────────
const classRooms = new Map();

io.on('connection', (socket) => {
  console.log(`✅ Connected: ${socket.id}`);

  socket.on('teacher:start-class', ({ roomId, teacherName }) => {
    socket.join(roomId);
    classRooms.set(roomId, { teacher: { id: socket.id, name: teacherName }, students: [], boardState: null });
    socket.emit('class:started', { roomId });
    console.log(`📚 Class: ${roomId} by ${teacherName}`);
  });

  socket.on('student:join', ({ roomId, studentName }) => {
    const room = classRooms.get(roomId);
    if (!room) { socket.emit('error', { message: 'Room not found. Ask teacher for correct Room ID.' }); return; }
    socket.join(roomId);
    room.students.push({ id: socket.id, name: studentName });
    socket.emit('class:joined', { roomId, boardState: room.boardState });
    if (room.teacher) io.to(room.teacher.id).emit('student:joined', { name: studentName, count: room.students.length });
    console.log(`🎓 ${studentName} joined ${roomId}`);
  });

  socket.on('board:draw', ({ roomId, drawData }) => { socket.to(roomId).emit('board:draw', drawData); });
  socket.on('board:sync', ({ roomId, imageData }) => {
    const room = classRooms.get(roomId);
    if (room) room.boardState = imageData;
    socket.to(roomId).emit('board:sync', { imageData });
  });
  socket.on('board:clear', ({ roomId }) => { socket.to(roomId).emit('board:clear'); });
  socket.on('student:raise-hand', ({ roomId, studentName }) => {
    const room = classRooms.get(roomId);
    if (room && room.teacher) io.to(room.teacher.id).emit('student:raised-hand', { name: studentName });
  });
  socket.on('chat:message', ({ roomId, sender, message, isTeacher }) => {
    io.to(roomId).emit('chat:message', { sender, message, isTeacher, time: new Date().toLocaleTimeString() });
  });
  socket.on('poll:create', ({ roomId, question, options }) => { io.to(roomId).emit('poll:new', { question, options }); });
  socket.on('poll:vote', ({ roomId, optionIndex, studentName }) => { io.to(roomId).emit('poll:voted', { optionIndex, studentName }); });
  socket.on('teacher:end-class', ({ roomId }) => {
    io.to(roomId).emit('class:ended', { message: 'Class has ended. Thank you!' });
    classRooms.delete(roomId);
  });
  socket.on('disconnect', () => {
    classRooms.forEach((room, roomId) => {
      room.students = room.students.filter(s => s.id !== socket.id);
      socket.to(roomId).emit('student:left', { count: room.students.length });
    });
    console.log(`❌ Disconnected: ${socket.id}`);
  });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

initDB().then(() => {
  server.listen(PORT, () => {
    console.log(`\n🚀 Server: http://localhost:${PORT}`);
    console.log(`📡 Socket.io ready`);
    console.log(`🗄️  Database ready`);
    console.log(`\nPress Ctrl+C to stop\n`);
  });
}).catch(err => {
  console.error('Failed to init DB:', err);
  process.exit(1);
});
