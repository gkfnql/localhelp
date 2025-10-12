import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "http://localhost:3000";

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 2200);
    return () => clearTimeout(t);
  }, []);
     
  // 데이터
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all|todo|done
  const [sort, setSort] = useState("latest");  // latest|oldest|prioHigh|prioLow

  // 초기 로드
  const load = async () => {
    const r = await fetch(`${API}/items`);
    const d = await r.json();
    setItems(d);
  };
  useEffect(() => { load(); }, []);

  // 추가/수정/삭제
  const addItem = async () => {
    const t = text.trim();
    if (!t) return;
    await fetch(`${API}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: t, priority: 0 }),
    });
    setText("");
    load();
  };

  const toggleDone = async (it) => {
    await fetch(`${API}/items/${it.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: it.done ? 0 : 1 }),
    });
    load();
  };

  const changePriority = async (id, p) => {
    await fetch(`${API}/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priority: p }),
    });
    load();
  };

  const delItem = async (id) => {
    await fetch(`${API}/items/${id}`, { method: "DELETE" });
    load();
  };

  const delAll = async () => {
    // 간단히 done/전체 삭제가 아니라 전체 삭제 버튼
    if (!window.confirm("정말 전체 삭제할까요?")) return;
    for (const it of items) await fetch(`${API}/items/${it.id}`, { method: "DELETE" });
    load();
  };

  // 필터·검색·정렬
  const filtered = useMemo(() => {
    let arr = items.slice();

    // 검색
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      arr = arr.filter((x) => (x.text ?? "").toLowerCase().includes(q));
    }
    // 필터
    if (filter === "todo") arr = arr.filter((x) => x.done === 0);
    if (filter === "done") arr = arr.filter((x) => x.done === 1);

    // 정렬
    if (sort === "latest") arr.sort((a, b) => b.id - a.id);
    if (sort === "oldest") arr.sort((a, b) => a.id - b.id);
    if (sort === "prioHigh") arr.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    if (sort === "prioLow") arr.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));

    return arr;
  }, [items, query, filter, sort]);

  const counts = useMemo(() => {
    const total = items.length;
    const doing = items.filter((x) => x.done === 0).length;
    const done = items.filter((x) => x.done === 1).length;
    return { total, doing, done };
  }, [items]);

  // 내보내기/가져오기/백업
  const exportCSV = () => (window.location.href = `${API}/export/csv`);

  const importCSV = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      await fetch(`${API}/import/csv`, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: txt,
      });
      alert("CSV 가져오기가 완료되었습니다.");
      load();
    } catch {
      alert("CSV 업로드 중 오류 발생");
    } finally {
      e.target.value = "";
    }
  };

  const backupNow = async () => {
    await fetch(`${API}/backup/now`, { method: "POST" });
    alert("수동 백업 완료!");
  };

return (
  <div className="wrap">
    {/* 🌿 Splash Overlay */}
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(249,250,249,0.98)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        opacity: showSplash ? 1 : 0,
        transition: "opacity 1.2s ease-out",
        pointerEvents: showSplash ? "auto" : "none",
      }}
    >
      {/* 이미지+캡션 오버레이 래퍼 */}
      <div
        style={{
          position: "relative",
          width: "min(85vw, 520px)",
        }}
      >
        <img
          src="/splash_blooming.png"
          alt="Blooming Soul Edition"
          style={{
            width: "100%",
            height: "auto",
            borderRadius: "20px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.18)",
            opacity: showSplash ? 1 : 0.92,
            transform: showSplash ? "scale(1)" : "scale(1.05)",
            transition: "all 1.2s ease-out",
          }}
        />

        {/* 🌸 Signature Caption (이미지 위에 겹침) */}
        <div
          style={{
            position: "absolute",
            bottom: "10%", 
            left: "50%",
            transform: "translateX(-50%)",
            padding: "8px 14px",
            borderRadius: "999px",
            background: "rgba(255,255,255,0.75)",
            backdropFilter: "blur(4px)",
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: "0.3px",
            color: "#2f5f49",
            boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
            opacity: showSplash ? 1 : 0,
            transition: "opacity 0.8s ease 0.3s",
            pointerEvents: "none",
            whiteSpace: "nowrap",
          }}
        >
          Blooming Soul Edition · 언제나처럼 × 하루비
        </div>
      </div>
    </div>

    {/* ⬇️ 아래부터 기존 내용 계속 */}

      <h1 className="title">🌿 LocalHelp Todo List</h1>

      {/* 입력/검색 */}
      <div className="grid2">
        <input
          className="input"
          placeholder="새 항목 입력..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addItem()}
        />
        <button className="btn add" onClick={addItem}>추가</button>

        <input
          className="input span2"
          placeholder="검색어 입력..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* 필터/정렬/전체삭제 */}
      <div className="toolbar">
        <div className="badges">
          <button
            className={`pill ${filter === "all" ? "on" : ""}`}
            onClick={() => setFilter("all")}
          >전체 ({counts.total})</button>

          <button
            className={`pill ${filter === "todo" ? "on" : ""}`}
            onClick={() => setFilter("todo")}
          >진행중 ({counts.doing})</button>

          <button
            className={`pill ${filter === "done" ? "on" : ""}`}
            onClick={() => setFilter("done")}
          >완료 ({counts.done})</button>
        </div>

        <div className="right">
          <select
            className="select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="정렬"
          >
            <option value="latest">최신순</option>
            <option value="oldest">오래된순</option>
            <option value="prioHigh">우선순위 높음</option>
            <option value="prioLow">우선순위 낮음</option>
          </select>

          <button className="btn danger" onClick={delAll}>전체 삭제</button>
        </div>
      </div>

      {/* 리스트 */}
      <div className="list">
        {filtered.map((it) => (
          <div key={it.id} className="card">
            <div className="left">
              <input
                type="checkbox"
                checked={!!it.done}
                onChange={() => toggleDone(it)}
                title="완료 토글"
              />
              <span className={`text ${it.done ? "done" : ""}`}>{it.text}</span>

              {/* priority 배지 */}
              <span className={`prio prio-${it.priority ?? 0}`}>
                {["낮음", "보통", "높음"][it.priority ?? 0]}
              </span>
            </div>

            <div className="right">
              {/* priority 수정 */}
              <select
                className="select"
                value={it.priority ?? 0}
                onChange={(e) => changePriority(it.id, Number(e.target.value))}
                aria-label="우선순위"
              >
                <option value={0}>낮음</option>
                <option value={1}>보통</option>
                <option value={2}>높음</option>
              </select>

              <button className="btn danger" onClick={() => delItem(it.id)}>삭제</button>
            </div>
          </div>
        ))}
      </div>

      {/* 하단 도구 */}
      <div className="io">
        <button className="btn" onClick={exportCSV}>Export CSV</button>

        <label className="fileLabel">
          Import CSV
          <input type="file" accept=".csv" onChange={importCSV} hidden />
        </label>

        <button className="btn" onClick={backupNow}>Manual Backup</button>
      </div>
    </div>
  );
}

