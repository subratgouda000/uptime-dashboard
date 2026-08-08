import express from "express";
import cors from "cors";
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || process.env.db_connectionString,
});

const app = express();
app.use(cors());
app.use(express.json());

// Ensure schema exists on boot (safe if it already does)
const schema = `
CREATE TABLE IF NOT EXISTS targets (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ping_results (
  id SERIAL PRIMARY KEY,
  target_id INTEGER REFERENCES targets(id) ON DELETE CASCADE,
  status_code INTEGER,
  response_time_ms INTEGER,
  is_up BOOLEAN NOT NULL,
  checked_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ping_results_target_time ON ping_results(target_id, checked_at DESC);
`;

async function init() {
  await pool.query(schema);
  console.log("Schema ready");
}

// List targets
app.get("/targets", async (req, res) => {
  const result = await pool.query("SELECT * FROM targets ORDER BY created_at DESC");
  res.json(result.rows);
});

// Add a target
app.post("/targets", async (req, res) => {
  const { name, url } = req.body;
  if (!name || !url) return res.status(400).json({ error: "name and url are required" });
  const result = await pool.query(
    "INSERT INTO targets (name, url) VALUES ($1, $2) RETURNING *",
    [name, url]
  );
  res.status(201).json(result.rows[0]);
});

// Delete a target
app.delete("/targets/:id", async (req, res) => {
  await pool.query("DELETE FROM targets WHERE id = $1", [req.params.id]);
  res.status(204).end();
});

// History for one target (for charting)
app.get("/targets/:id/history", async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM ping_results WHERE target_id = $1 ORDER BY checked_at DESC LIMIT 200",
    [req.params.id]
  );
  res.json(result.rows.reverse());
});

// Current status for every target
app.get("/status", async (req, res) => {
  const result = await pool.query(`
    SELECT DISTINCT ON (t.id)
      t.id, t.name, t.url,
      pr.is_up, pr.status_code, pr.response_time_ms, pr.checked_at
    FROM targets t
    LEFT JOIN ping_results pr ON pr.target_id = t.id
    ORDER BY t.id, pr.checked_at DESC
  `);
  res.json(result.rows);
});

app.get("/", (req, res) => res.json({ message: "Uptime dashboard API is running" }));

const port = process.env.PORT || 3000;
init().then(() => {
  app.listen(port, () => console.log(`API listening on ${port}`));
});
