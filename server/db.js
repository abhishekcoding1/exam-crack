"use strict";

// Thin MySQL/MariaDB wrapper. Queries may use PostgreSQL-style $1, $2 placeholders
// (a number can repeat) or plain ? placeholders. Results look like { rows, rowCount }.

const JSON_COLUMNS = new Set(["permissions", "details", "topic_breakdown", "value"]);

function toMysqlPlaceholders(sql, params = []) {
  if (!/\$\d/.test(sql)) return [sql, params];
  const values = [];
  const text = sql.replace(/\$(\d+)/g, (_, index) => {
    values.push(params[Number(index) - 1]);
    return "?";
  });
  return [text, values];
}

// MariaDB stores JSON as text, so parse it here to give both servers the same result shape.
function normalizeRow(row) {
  for (const key of Object.keys(row)) {
    if (JSON_COLUMNS.has(key) && typeof row[key] === "string") {
      try {
        row[key] = JSON.parse(row[key]);
      } catch {
        // Leave non-JSON text untouched.
      }
    }
  }
  return row;
}

function wrapResult([result]) {
  if (Array.isArray(result)) return { rows: result.map(normalizeRow), rowCount: result.length };
  return { rows: [], rowCount: result.affectedRows, insertId: result.insertId };
}

function wrapQueryable(target) {
  return async (sql, params) => wrapResult(await target.query(...toMysqlPlaceholders(sql, params)));
}

function createDb(databaseUrl, mysql) {
  if (!databaseUrl) return null;
  const url = new URL(databaseUrl);
  if (!["mysql:", "mariadb:"].includes(url.protocol)) {
    throw new Error("DATABASE_URL must start with mysql:// (for example mysql://root:@127.0.0.1:3306/exam_crack).");
  }
  const pool = mysql.createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    timezone: "Z",
    charset: "utf8mb4",
    decimalNumbers: true,
    connectionLimit: 10,
    connectTimeout: 10_000,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined
  });
  // Every timestamp is stored and compared in UTC.
  pool.pool.on("connection", connection => connection.query("SET time_zone = '+00:00'"));

  return {
    query: wrapQueryable(pool),
    async connect() {
      const connection = await pool.getConnection();
      return { query: wrapQueryable(connection), release: () => connection.release() };
    },
    // Runs semicolon-separated statements one by one (multi-statement mode stays off for safety).
    async runScript(sql) {
      const statements = sql.split(/;\s*(?:\r?\n|$)/).map(statement => statement.trim()).filter(Boolean);
      for (const statement of statements) await pool.query(statement);
    },
    end: () => pool.end()
  };
}

module.exports = { createDb, toMysqlPlaceholders };
