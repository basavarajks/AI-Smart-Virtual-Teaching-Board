const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const authMiddleware = require('../middleware/auth');
require('dotenv').config();

// ── Image Storage ──────────────────────────────────────────────────────────
const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../assets/images');
    fs.ensureDirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `img_${unique}${path.extname(file.originalname)}`);
  },
});

const imageUpload = multer({
  storage: imageStorage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|svg|bmp/;
    if (allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files allowed!'));
    }
  },
});

// ── Recording Storage ──────────────────────────────────────────────────────
const recordingStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../recordings');
    fs.ensureDirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    cb(null, `lecture_${ts}.webm`);
  },
});

const recordingUpload = multer({
  storage: recordingStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
});

// POST /api/upload/image
router.post('/image', authMiddleware, imageUpload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  res.json({ success: true, url: `/uploads/${req.file.filename}`, filename: req.file.filename });
});

// POST /api/upload/images (multiple)
router.post('/images', authMiddleware, imageUpload.array('images', 10), (req, res) => {
  if (!req.files || req.files.length === 0)
    return res.status(400).json({ success: false, message: 'No files uploaded' });
  const files = req.files.map(f => ({ url: `/uploads/${f.filename}`, filename: f.filename }));
  res.json({ success: true, files });
});

// POST /api/upload/recording
router.post('/recording', authMiddleware, recordingUpload.single('recording'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No recording uploaded' });
  res.json({ success: true, filename: req.file.filename, path: `/recordings/${req.file.filename}` });
});

// DELETE /api/upload/image/:filename
router.delete('/image/:filename', authMiddleware, (req, res) => {
  const filePath = path.join(__dirname, '../../assets/images', req.params.filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    res.json({ success: true, message: 'File deleted' });
  } else {
    res.status(404).json({ success: false, message: 'File not found' });
  }
});

module.exports = router;
