// db.js
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.resolve(__dirname, 'data');

// 컨테이너 환경에서도 안전하게 디렉터리 생성
try {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('✅ Created data directory:', dataDir);
  }
} catch (err) {
  console.error('❌ Failed to create data directory:', err);
}

const dbPath = path.join(dataDir, 'localhelp.db');
console.log('📘 Using SQLite file:', dbPath);

const db = new Database(dbPath);

// 테이블 생성
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS items (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL
  );
`);

const row = db.prepare('SELECT COUNT(*) AS cnt FROM items').get();
if (row.cnt === 0) {
  db.prepare('INSERT INTO items (text) VALUES (?)').run('hello');
}

module.exports = db;



