import "./App.css";
import React, { useEffect, useState } from "react";

function App() {
  const [items, setItems] = useState([]);
  const [newText, setNewText] = useState("");

  // 서버에서 항목 가져오기
  const fetchItems = () => {
    fetch("http://localhost:3000/items")
      .then((res) => res.json())
      .then((data) => setItems(data))
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    fetchItems();
  }, []);

  // 새 항목 추가
  const addItem = () => {
    if (!newText.trim()) return;
    fetch("http://localhost:3000/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: newText }),
    })
      .then(() => {
        setNewText("");
        fetchItems();
      })
      .catch((err) => console.error(err));
  };

  // 완료 상태 토글
  const toggleDone = (id, done) => {
    fetch(`http://localhost:3000/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: done ? 0 : 1 }),
    })
      .then(fetchItems)
      .catch((err) => console.error(err));
  };

  // 항목 삭제
  const deleteItem = (id) => {
    fetch(`http://localhost:3000/items/${id}`, { method: "DELETE" })
      .then(fetchItems)
      .catch((err) => console.error(err));
  };

  return (
    <div style={{ padding: "30px", fontFamily: "Arial", maxWidth: "500px", margin: "auto" }}>
      <h2>🌿 LocalHelp Todo List</h2>

      <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="새 항목 입력..."
          style={{ flex: 1, padding: "8px" }}
        />
        <button onClick={addItem} style={{ padding: "8px 16px" }}>
          추가
        </button>
      </div>

      <ul style={{ listStyle: "none", padding: 0 }}>
        {items.map((item) => (
          <li
            key={item.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "10px",
              background: "#f8f8f8",
              padding: "10px",
              borderRadius: "8px",
            }}
          >
            <span
              onClick={() => toggleDone(item.id, item.done)}
              style={{
                textDecoration: item.done ? "line-through" : "none",
                cursor: "pointer",
              }}
            >
              {item.text}
            </span>
            <button onClick={() => deleteItem(item.id)} style={{ color: "red" }}>
              삭제
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
