import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_BASE || '/api';

export default function App() {
  const [health, setHealth] = useState(null);
  const [items, setItems] = useState([]);
  const [text, setText] = useState('');

  // 검색어 상태
  const [query, setQuery] = useState('');

  // 편집 상태
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  // 헬스체크는 최초 1회만
  useEffect(() => {
    fetch(`${API}/health`).then(r => r.json()).then(setHealth);
  }, []);

  // 목록 로딩 함수 (검색어 반영)
  const loadItems = async (q = '') => {
    const url = q.trim()
      ? `${API}/items?q=${encodeURIComponent(q.trim())}`
      : `${API}/items`;
    const r = await fetch(url);
    const data = await r.json();
    setItems(data);
  };

  // 처음 로드 & 검색어 변경 시 목록 갱신
  useEffect(() => {
    loadItems(query);
  }, [query]);

  // 새 아이템 추가
  const addItem = async () => {
    if (!text.trim()) return;
    const r = await fetch(`${API}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!r.ok) return;
    setText('');
    // 현재 검색어 기준으로 다시 조회
    await loadItems(query);
  };

  // 아이템 삭제
  const deleteItem = async (id) => {
    if (!window.confirm('정말 삭제할까요?')) return;
    const r = await fetch(`${API}/items/${id}`, { method: 'DELETE' });
    if (!r.ok) return;
    // 현재 검색어 기준으로 다시 조회
    await loadItems(query);
  };

  // 편집 시작/취소/저장
  const startEdit = (it) => {
    setEditingId(it.id);
    setEditText(it.text);
  };
  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };
  const saveEdit = async (id) => {
    const newText = editText.trim();
    if (!newText) return;
    const r = await fetch(`${API}/items/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: newText }),
    });
    if (!r.ok) return;
    setEditingId(null);
    setEditText('');
    // 현재 검색어 기준으로 다시 조회
    await loadItems(query);
  };

  return (
    <div style={{maxWidth: 720, margin: '40px auto', fontFamily: 'system-ui'}}>
      <h1>LocalHelp API 연결 상태</h1>
      <pre>{JSON.stringify(health, null, 2)}</pre>

      <hr style={{margin: '24px 0'}} />

      <h2 style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
  <span>Items</span>
  <div style={{fontSize:14, color:'#666'}}>
    결과: {items.length}건 {query.trim() ? ` (검색어: "${query.trim()}")` : ''}
  </div>
  <button onClick={() => loadItems(query)} style={{padding:'6px 10px'}}>새로고침</button>
</h2>

      {/* 검색 입력창 */}
      <div style={{display:'flex', gap:8, marginBottom:12}}>
        <input
          value={query}
          onChange={e => {
  const v = e.target.value;
  setQuery(v);
  if (v.trim() === '') loadItems('');
}}

          placeholder="검색 (키워드 입력)"
          style={{flex:1, padding:8}}
        />
        <button onClick={() => setQuery('')} style={{padding:'8px 12px'}}>지우기</button>
      </div>

      {/* 추가 입력 */}
      <div style={{display:'flex', gap:8, marginBottom:12}}>
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="새 아이템"
          style={{flex:1, padding:8}}
        />
        <button onClick={addItem} style={{padding:'8px 12px'}}>추가</button>
      </div>

      <ul style={{listStyle:'none', padding:0}}>
        {items.map(it => (
          <li key={it.id}
              style={{display:'flex', alignItems:'center', gap:8, justifyContent:'space-between', marginBottom:6}}>
            {editingId === it.id ? (
              <>
                <input
                  value={editText}
                  onChange={e => setEditText(e.target.value)}
                  style={{flex:1, padding:6}}
                />
                <div style={{display:'flex', gap:6}}>
                  <button onClick={() => saveEdit(it.id)} style={{padding:'6px 10px'}}>저장</button>
                  <button onClick={cancelEdit} style={{padding:'6px 10px'}}>취소</button>
                </div>
              </>
            ) : (
              <>
                <span style={{flex:1}}>{it.id}. {it.text}</span>
                <div style={{display:'flex', gap:6}}>
                  <button onClick={() => startEdit(it)} style={{padding:'6px 10px'}}>수정</button>
                  <button
                    onClick={() => deleteItem(it.id)}
                    style={{padding:'6px 10px', background:'#e74c3c', color:'#fff', border:'none', borderRadius:4}}
                  >
                    삭제
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
