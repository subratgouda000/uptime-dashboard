import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function App() {
  const [targets, setTargets] = useState([]);
  const [status, setStatus] = useState([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);

  async function loadStatus() {
    const res = await fetch(`${API_URL}/status`);
    setStatus(await res.json());
  }

  async function loadTargets() {
    const res = await fetch(`${API_URL}/targets`);
    setTargets(await res.json());
  }

  async function loadHistory(id) {
    const res = await fetch(`${API_URL}/targets/${id}/history`);
    const data = await res.json();
    setHistory(
      data.map((d) => ({
        time: new Date(d.checked_at).toLocaleTimeString(),
        responseTime: d.response_time_ms,
      }))
    );
  }

  useEffect(() => {
    loadTargets();
    loadStatus();
    const interval = setInterval(loadStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selected) loadHistory(selected);
  }, [selected]);

  async function addTarget(e) {
    e.preventDefault();
    if (!name || !url) return;
    await fetch(`${API_URL}/targets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, url }),
    });
    setName("");
    setUrl("");
    loadTargets();
    loadStatus();
  }

  async function removeTarget(id) {
    await fetch(`${API_URL}/targets/${id}`, { method: "DELETE" });
    loadTargets();
    loadStatus();
    if (selected === id) setSelected(null);
  }

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 800, margin: "40px auto", padding: "0 16px" }}>
      <h1>Uptime Dashboard</h1>

      <form onSubmit={addTarget} style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} style={{ flex: 1 }} />
        <button type="submit">Add</button>
      </form>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {status.map((t) => (
          <div
            key={t.id}
            onClick={() => setSelected(t.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: 12,
              border: "1px solid #ddd",
              borderRadius: 8,
              cursor: "pointer",
              background: selected === t.id ? "#f5f5f5" : "white",
            }}
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: t.is_up ? "#22c55e" : t.is_up === false ? "#ef4444" : "#a3a3a3",
              }}
            />
            <strong>{t.name}</strong>
            <span style={{ color: "#666", flex: 1 }}>{t.url}</span>
            <span style={{ color: "#999", fontSize: 14 }}>
              {t.response_time_ms != null ? `${t.response_time_ms}ms` : "no data yet"}
            </span>
            <button onClick={(e) => { e.stopPropagation(); removeTarget(t.id); }}>Remove</button>
          </div>
        ))}
        {status.length === 0 && <p style={{ color: "#888" }}>No targets yet — add one above.</p>}
      </div>

      {selected && (
        <div style={{ marginTop: 32 }}>
          <h3>Response time history</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={history}>
              <XAxis dataKey="time" hide />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="responseTime" stroke="#2563eb" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
