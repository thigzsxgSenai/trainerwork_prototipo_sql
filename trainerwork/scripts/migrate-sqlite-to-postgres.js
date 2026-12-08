"use strict";

// Migra o conteúdo existente do SQLite para PostgreSQL sem alterar o arquivo original.
// Uso: npm run db:migrate
// Configure PGHOST, PGPORT, PGDATABASE, PGUSER e PGPASSWORD no ambiente ou .env.

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { Pool } = require("pg");

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && !Object.prototype.hasOwnProperty.call(process.env, match[1])) {
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  }
}

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL,
  perfil TEXT NOT NULL CHECK (perfil IN ('funcionario','supervisor','admin')),
  password_hash TEXT NOT NULL, data_json TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (LOWER(email));
CREATE TABLE IF NOT EXISTS sectors (id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS trainings (id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS exams (id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS assignments (user_id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS progress (user_id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS app_data (key TEXT PRIMARY KEY, value_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS security_events (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data_json TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS users_profile_idx ON users(perfil);
`;

async function main() {
  loadEnv();
  const sqlitePath = process.env.TW_SQLITE_PATH || path.join(__dirname, "..", ".trainerwork", "trainerwork.sqlite");
  if (!fs.existsSync(sqlitePath)) throw new Error(`Banco SQLite não encontrado: ${sqlitePath}`);

  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const pool = new Pool({
    connectionString: process.env.TW_DATABASE_URL || undefined,
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || "trainerwork",
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD,
    connectionTimeoutMillis: 5000,
  });

  const tables = [
    { name: "users", columns: ["id", "email", "perfil", "password_hash", "data_json"], keys: ["id"] },
    { name: "sectors", columns: ["id", "data_json"], keys: ["id"] },
    { name: "trainings", columns: ["id", "data_json"], keys: ["id"] },
    { name: "exams", columns: ["id", "data_json"], keys: ["id"] },
    { name: "assignments", columns: ["user_id", "data_json"], keys: ["user_id"] },
    { name: "progress", columns: ["user_id", "data_json"], keys: ["user_id"] },
    { name: "app_data", columns: ["key", "value_json"], keys: ["key"] },
    { name: "sessions", columns: ["token_hash", "user_id", "expires_at"], keys: ["token_hash"] },
    { name: "security_events", columns: ["id", "user_id", "data_json", "created_at"], keys: ["id"] },
  ];

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    await client.query(schema);

    const report = {};
    for (const table of tables) {
      const rows = sqlite.prepare(`SELECT ${table.columns.join(",")} FROM ${table.name}`).all();
      report[table.name] = rows.length;
      if (!rows.length) continue;
      const placeholders = table.columns.map((_, index) => `$${index + 1}`).join(",");
      const updates = table.columns.filter((column) => !table.keys.includes(column));
      const conflict = updates.length
        ? `DO UPDATE SET ${updates.map((column) => `${column}=EXCLUDED.${column}`).join(",")}`
        : "DO NOTHING";
      const sql = `INSERT INTO ${table.name} (${table.columns.join(",")}) VALUES (${placeholders}) ON CONFLICT (${table.keys.join(",")}) ${conflict}`;
      for (const row of rows) await client.query(sql, table.columns.map((column) => row[column]));
    }

    await client.query("COMMIT");
    client.release();
    client = null;
    console.log("Migração concluída. Registros importados/atualizados:");
    for (const [table, count] of Object.entries(report)) console.log(`- ${table}: ${count}`);
    console.log("O arquivo SQLite original foi mantido intacto.");
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
      client.release();
    }
    throw error;
  } finally {
    sqlite.close();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Falha na migração:", error.message);
  process.exitCode = 1;
});
