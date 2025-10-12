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

// JSON 내보내기
app.get('/export/json', async (req, res) => {
  try {
    const items = await db.all('SELECT * FROM items');
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Export failed' });
  }
});

// JSON 가져와서 DB로 복원
app.post('/import/json', express.json({ limit: '2mb' }), async (req, res) => {
  try {
    const arr = Array.isArray(req.body) ? req.body : req.body.items;
    if (!Array.isArray(arr)) {
      return res.status(400).json({ error: 'JSON 형식 오류: 배열 또는 {items:[...]} 필요' });
    }

    await db.run('BEGIN');
    await db.run('DELETE FROM items');

    const stmt = await db.prepare('INSERT INTO items (id, text, done) VALUES (?, ?, ?)');
    for (const r of arr) {
      const id = Number.isInteger(r?.id) ? r.id : null;
      const text = (r?.text ?? '').toString();
      const done = r?.done ? 1 : 0;
      await stmt.run(id, text, done);
    }
    await stmt.finalize();
    await db.run('COMMIT');

    return res.json({ ok: true, count: arr.length });
  } catch (e) {
    try { await db.run('ROLLBACK'); } catch (_) {}
    console.error('import/json error:', e);
    return res.status(500).json({ error: 'Import failed' });
  }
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
// ✅ 항목 완료 여부 변경 (done: 0/1)
app.patch('/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'invalid id' });

  let done = req.body?.done;
  if (done !== 0 && done !== 1 && done !== true && done !== false) {
    return res.status(400).json({ error: 'done must be boolean or 0/1' });
  }
  // 정규화: true/false -> 1/0
  done = done === true ? 1 : done === false ? 0 : done;

  const info = db.prepare('UPDATE items SET done = ? WHERE id = ?').run(done, id);
  if (info.changes === 0) return res.status(404).json({ error: 'not found' });

  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
  res.json(item);
});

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
