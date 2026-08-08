import pg from "pg";

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || process.env.db_connectionString,
});

async function pingUrl(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, { signal: controller.signal });
    const responseTime = Date.now() - start;
    clearTimeout(timeout);
    return { statusCode: res.status, responseTime, isUp: res.status < 500 };
  } catch (err) {
    clearTimeout(timeout);
    return { statusCode: null, responseTime: Date.now() - start, isUp: false };
  }
}

async function run() {
  const { rows: targets } = await pool.query("SELECT id, url FROM targets");
  console.log(`Pinging ${targets.length} target(s)...`);

  for (const target of targets) {
    const { statusCode, responseTime, isUp } = await pingUrl(target.url);
    await pool.query(
      `INSERT INTO ping_results (target_id, status_code, response_time_ms, is_up)
       VALUES ($1, $2, $3, $4)`,
      [target.id, statusCode, responseTime, isUp]
    );
    console.log(`  ${target.url} -> ${isUp ? "UP" : "DOWN"} (${statusCode ?? "no response"}, ${responseTime}ms)`);
  }

  await pool.end();
  console.log("Done.");
}

run().catch((err) => {
  console.error("Worker failed:", err);
  process.exit(1);
});
