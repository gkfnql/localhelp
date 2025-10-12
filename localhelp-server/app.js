// app.js — localhelp-server (ESM, Node 22)

// ---- Imports (한 번만) ----
import express from "express";
import cors from "cors";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cron from "node-cron";

// ---- __dirname 설정 (ESM) ----
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---- App & Middlewares ----
const app = express();
app.use(cors());
app.use(express.json());

// CSV 텍스트 업로드용 미들웨어 (CSV Import에서 사용)
const csvTextParser = express.text({
  type: ["text/*", "application/octet-stream"],
  limit: "2mb",
});

// ---- SQLite 연결 & 테이블 ----
const db = new Database("data.db"); // 없으면 자동 생성
db.prepare(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT,
    done INTEGER DEFAULT 0,
    priority INTEGER DEFAULT 0
  )
`).run();

// -------------------- 기본 CRUD --------------------

// 모든 항목 조회 (최신순)
app.get("/items", (req, res) => {
  const rows = db.prepare("SELECT id, text, done, priority FROM items ORDER BY id DESC").all();
  res.json(rows);
});

// 새 항목 추가
app.post("/items", (req, res) => {
  const { text, priority = 0 } = req.body;
  if (!text) return res.status(400).json({ error: "text required" });
  const info = db.prepare("INSERT INTO items (text, priority) VALUES (?, ?)").run(text, priority);
  res.json({ id: info.lastInsertRowid, text, done: 0, priority });
});

// 항목 수정
app.patch("/items/:id", (req, res) => {
  const id = req.params.id;
  const { text, done, priority } = req.body;
  const current = db.prepare("SELECT * FROM items WHERE id = ?").get(id);
  if (!current) return res.status(404).json({ error: "not found" });

  const newText = text ?? current.text;
  const newDone = done ?? current.done;
  const newPriority = priority ?? current.priority;

  db.prepare("UPDATE items SET text = ?, done = ?, priority = ? WHERE id = ?")
    .run(newText, newDone, newPriority, id);

  const updated = db.prepare("SELECT * FROM items WHERE id = ?").get(id);
  res.json(updated);
});

// 항목 삭제
app.delete("/items/:id", (req, res) => {
  const id = req.params.id;
  db.prepare("DELETE FROM items WHERE id = ?").run(id);
  res.json({ success: true });
});

// -------------------- 백업/복원 (JSON) --------------------

// JSON 내보내기
app.get("/export/json", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM items").all();
    // 다운로드 힌트(선택): Content-Disposition 헤더 추가 가능
    // res.setHeader("Content-Disposition", "attachment; filename=items.json");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Export failed" });
  }
});

// JSON 가져와서 복원
app.post("/import/json", express.json({ limit: "2mb" }), (req, res) => {
  try {
    const arr = Array.isArray(req.body) ? req.body : req.body.items;
    if (!Array.isArray(arr)) {
      return res.status(400).json({ error: "JSON 형식 오류: 배열 또는 {items:[...]} 필요" });
    }

    db.prepare("DELETE FROM items").run();

    const insert = db.prepare("INSERT INTO items (id, text, done) VALUES (?, ?, ?)");
    for (const r of arr) {
      const id = Number.isInteger(r?.id) ? r.id : null;
      const text = (r?.text ?? "").toString();
      const done = r?.done ? 1 : 0;
      insert.run(id, text, done);
    }

    return res.json({ ok: true, count: arr.length });
  } catch (e) {
    console.error("import/json error:", e);
    return res.status(500).json({ error: "Import failed" });
  }
});

// -------------------- 백업/복원 (CSV) --------------------

// CSV 내보내기
app.get("/export/csv", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM items ORDER BY id DESC").all();
    const headers = ["id", "text", "done"];
    const esc = (v) => (v === null || v === undefined ? "" : String(v).replace(/"/g, '""'));
    const csv =
      headers.join(",") + "\n" +
      rows.map(r => headers.map(h => `"${esc(r[h])}"`).join(",")).join("\n");

    res.setHeader("Content-Disposition", "attachment; filename=items.csv");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.status(200).send(csv);
  } catch (e) {
    console.error("export/csv error:", e);
    res.status(500).json({ error: "Export CSV failed" });
  }
});

// CSV 가져와서 복원 (본문 CSV 우선, 없으면 server/items.csv 사용)
app.post("/import/csv", csvTextParser, (req, res) => {
  try {
    let csvText =
      (req.body && typeof req.body === "string" && req.body.trim().length > 0)
        ? req.body
        : null;

    if (!csvText) {
      const filePath = path.join(__dirname, "items.csv"); // server 폴더 안의 items.csv
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: "items.csv 파일을 찾을 수 없습니다." });
      }
      csvText = fs.readFileSync(filePath, "utf8");
    }

    const lines = csvText.trim().split("\n");
    const headers = lines.shift().split(",");

    db.prepare("DELETE FROM items").run();

    const insert = db.prepare("INSERT INTO items (id, text, done) VALUES (?, ?, ?)");
    for (const line of lines) {
      // 기본적인 CSV 언쿼트
      const cols = line.split(",").map(v => v.replace(/^"|"$/g, "").replace(/""/g, '"'));
      const record = Object.fromEntries(headers.map((h, i) => [h.trim(), cols[i]?.trim()]));

      insert.run(
        record.id ? Number(record.id) : null,
        record.text || "",
        (record.done && Number(record.done)) ? 1 : 0
      );
    }

    return res.json({ ok: true, count: lines.length });
  } catch (e) {
    console.error("import/csv error:", e);
    return res.status(500).json({ error: "Import CSV failed" });
  }
});

// -------------------- 자동/수동 백업 --------------------

// 매일 새벽 3시(컨테이너 시간 기준) CSV 자동 백업
cron.schedule("0 3 * * *", () => {
  try {
    const rows = db.prepare("SELECT * FROM items ORDER BY id DESC").all();
    const headers = ["id", "text", "done"];
    const csv =
      headers.join(",") + "\n" +
      rows.map(r =>
        headers.map(h => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")
      ).join("\n");

    const backupDir = path.join(__dirname, "backups");
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);

    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const filePath = path.join(backupDir, `items-backup-${timestamp}.csv`);

    fs.writeFileSync(filePath, csv, "utf8");
    console.log(`💾 자동 백업 완료 → ${filePath}`);
  } catch (e) {
    console.error("자동 백업 중 오류:", e);
  }
});

// 수동 백업 트리거 API
app.post("/backup/now", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM items ORDER BY id DESC").all();
    const headers = ["id", "text", "done"];
    const csv =
      headers.join(",") + "\n" +
      rows.map(r =>
        headers.map(h => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")
      ).join("\n");

    const backupDir = path.join(__dirname, "backups");
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);

    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const filePath = path.join(backupDir, `items-backup-${timestamp}.csv`);

    fs.writeFileSync(filePath, csv, "utf8");
    console.log(`💾 [수동] 백업 완료 → ${filePath}`);
    return res.json({ ok: true, file: filePath });
  } catch (e) {
    console.error("수동 백업 중 오류:", e);
    return res.status(500).json({ error: "Manual backup failed" });
  }
});

// ---- 서버 시작 ----
app.listen(3000, () => {
  console.log("✅ localhelp-server running on http://localhost:3000");
});



