// db.js
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('✅ Created data directory:', dataDir);
}

const dbPath = path.join(dataDir, 'localhelp.db');
console.log('📘 Using SQLite file:', dbPath);

const db = new Database(dbPath);

// 기본 설정 & 테이블 생성
db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS items (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL
    -- 'done' 컬럼은 아래 마이그레이션에서 동적으로 추가
  );
`);

// ------ 마이그레이션: 'done' 컬럼 없으면 추가 ------
const hasDone = db
  .prepare(`PRAGMA table_info(items)`)
  .all()
  .some(col => col.name === 'done');

if (!hasDone) {
  db.exec(`ALTER TABLE items ADD COLUMN done INTEGER NOT NULL DEFAULT 0;`);
  console.log(`🛠️  Migration applied: added 'done' column (default 0)`);
}

// 초기 데이터(비어 있으면 한 줄 삽입)
const row = db.prepare('SELECT COUNT(*) AS cnt FROM items').get();
if (row.cnt === 0) {
  db.prepare('INSERT INTO items (text, done) VALUES (?, ?)').run('hello', 0);
}

module.exports = db;
