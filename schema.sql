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
