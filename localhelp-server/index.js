// index.js
const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// ✅ 헬스체크
app.get('/health', (req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

// ✅ 전체 목록 조회
// 전체 목록/검색 조회 (?q=키워드)
app.get('/items', (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) {
    const rows = db.prepare('SELECT * FROM items').all();
    return res.json(rows);
  }
  const rows = db.prepare('SELECT * FROM items WHERE text LIKE ?').all(`%${q}%`);
  res.json(rows);
});

// ✅ 새 항목 추가
app.post('/items', (req, res) => {
  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'text is required' });

  const result = db.prepare('INSERT INTO items (text) VALUES (?)').run(text);
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(item);
});

// ✅ 항목 수정 (업데이트)
app.put('/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const text = (req.body.text || '').trim();
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'invalid id' });
  if (!text) return res.status(400).json({ error: 'text is required' });

  const info = db.prepare('UPDATE items SET text = ? WHERE id = ?').run(text, id);
  if (info.changes === 0) return res.status(404).json({ error: 'not found' });

  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
  res.json(item);
});

// ✅ 항목 삭제
app.delete('/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'invalid id' });

  const info = db.prepare('DELETE FROM items WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'not found' });

  res.json({ ok: true, deletedId: id });
});

// ✅ 서버 실행
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
