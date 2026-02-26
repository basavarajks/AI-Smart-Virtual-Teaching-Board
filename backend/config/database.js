const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs-extra');
require('dotenv').config();

const DB_PATH = path.resolve(__dirname, '../../database/smart_board.db');

let db = null;

// Save DB to disk
const saveDB = () => {
  if (!db) return;
  const data = db.export();
  fs.ensureDirSync(path.dirname(DB_PATH));
  fs.writeFileSync(DB_PATH, Buffer.from(data));
};

// Auto-save every 30 seconds
setInterval(saveDB, 30000);

// Load or create DB
const getDB = async () => {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Enable WAL-equivalent: just keep it in memory + save to disk
  return db;
};

// Helper: run a statement (INSERT/UPDATE/DELETE/CREATE)
const run = (db, sql, params = []) => {
  db.run(sql, params);
};

// Helper: get one row
const get = (db, sql, params = []) => {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
};

// Helper: get all rows
const all = (db, sql, params = []) => {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
};

// Helper: get last insert id
const lastInsertId = (db) => {
  const result = get(db, 'SELECT last_insert_rowid() as id');
  return result ? result.id : null;
};

const initDB = async () => {
  const db = await getDB();

  // Users table
  run(db, `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'teacher',
    created_at TEXT DEFAULT (datetime('now')),
    last_login TEXT
  )`);

  // Lectures table
  run(db, `CREATE TABLE IF NOT EXISTS lectures (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    room_id TEXT UNIQUE NOT NULL,
    start_time TEXT DEFAULT (datetime('now')),
    end_time TEXT,
    duration_seconds INTEGER,
    student_count INTEGER DEFAULT 0,
    recording_path TEXT,
    board_snapshot TEXT,
    status TEXT DEFAULT 'active'
  )`);

  // Chat messages
  run(db, `CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lecture_id INTEGER,
    sender_name TEXT NOT NULL,
    message TEXT NOT NULL,
    is_teacher INTEGER DEFAULT 0,
    sent_at TEXT DEFAULT (datetime('now'))
  )`);

  // Attendance
  run(db, `CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lecture_id INTEGER,
    student_name TEXT NOT NULL,
    join_time TEXT DEFAULT (datetime('now')),
    leave_time TEXT
  )`);

  // Saved boards
  run(db, `CREATE TABLE IF NOT EXISTS saved_boards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lecture_id INTEGER,
    teacher_id INTEGER NOT NULL,
    title TEXT,
    image_data TEXT NOT NULL,
    saved_at TEXT DEFAULT (datetime('now'))
  )`);

  saveDB();
  console.log('✅ Database initialized successfully!');
  return db;
};

module.exports = { getDB, initDB, saveDB, run, get, all, lastInsertId };

