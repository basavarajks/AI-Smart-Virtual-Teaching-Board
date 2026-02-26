const express = require('express');
const router = express.Router();
const { getDB, run, get, all, lastInsertId, saveDB } = require('../config/database');
const authMiddleware = require('../middleware/auth');

const generateRoomId = () => Math.random().toString(36).substring(2, 8).toUpperCase();

// POST /api/lectures/start
router.post('/start', authMiddleware, async (req, res) => {
  try {
    const { title } = req.body;
    const roomId = generateRoomId();
    const db = await getDB();
    const lectureTitle = title || `Lecture - ${new Date().toLocaleDateString()}`;
    run(db, 'INSERT INTO lectures (teacher_id, title, room_id) VALUES (?, ?, ?)', [req.user.id, lectureTitle, roomId]);
    const id = lastInsertId(db);
    saveDB();
    res.json({ success: true, lecture: { id, roomId, title: lectureTitle }, message: `Class started! Room: ${roomId}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Could not start class' });
  }
});

// PUT /api/lectures/:id/end
router.put('/:id/end', authMiddleware, async (req, res) => {
  try {
    const { studentCount, boardSnapshot } = req.body;
    const db = await getDB();
    const lecture = get(db, 'SELECT * FROM lectures WHERE id = ? AND teacher_id = ?', [req.params.id, req.user.id]);
    if (!lecture) return res.status(404).json({ success: false, message: 'Lecture not found' });
    const duration = Math.floor((Date.now() - new Date(lecture.start_time).getTime()) / 1000);
    run(db, "UPDATE lectures SET end_time = datetime('now'), duration_seconds = ?, student_count = ?, board_snapshot = ?, status = 'ended' WHERE id = ?",
      [duration, studentCount || 0, boardSnapshot || null, req.params.id]);
    saveDB();
    res.json({ success: true, message: 'Class ended!', duration });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/lectures/history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const db = await getDB();
    const lectures = all(db,
      'SELECT id, title, room_id, start_time, end_time, duration_seconds, student_count, status, recording_path FROM lectures WHERE teacher_id = ? ORDER BY start_time DESC LIMIT 50',
      [req.user.id]);
    res.json({ success: true, lectures });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/lectures/my/saved-boards
router.get('/my/saved-boards', authMiddleware, async (req, res) => {
  try {
    const db = await getDB();
    const boards = all(db, 'SELECT id, lecture_id, title, saved_at FROM saved_boards WHERE teacher_id = ? ORDER BY saved_at DESC', [req.user.id]);
    res.json({ success: true, boards });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/lectures/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDB();
    const lecture = get(db, 'SELECT * FROM lectures WHERE id = ? AND teacher_id = ?', [req.params.id, req.user.id]);
    if (!lecture) return res.status(404).json({ success: false, message: 'Lecture not found' });
    res.json({ success: true, lecture });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/lectures/:id/save-board
router.post('/:id/save-board', authMiddleware, async (req, res) => {
  try {
    const { imageData, title } = req.body;
    const db = await getDB();
    run(db, 'INSERT INTO saved_boards (lecture_id, teacher_id, title, image_data) VALUES (?, ?, ?, ?)',
      [req.params.id, req.user.id, title || 'Board Snapshot', imageData]);
    saveDB();
    res.json({ success: true, message: 'Board saved!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PUT /api/lectures/:id/recording
router.put('/:id/recording', authMiddleware, async (req, res) => {
  try {
    const { recordingPath } = req.body;
    const db = await getDB();
    run(db, 'UPDATE lectures SET recording_path = ? WHERE id = ? AND teacher_id = ?', [recordingPath, req.params.id, req.user.id]);
    saveDB();
    res.json({ success: true, message: 'Recording path saved' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
