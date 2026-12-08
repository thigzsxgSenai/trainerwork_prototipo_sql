"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
  createHash,
} = require("node:crypto");
const { Pool } = require("pg");

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && !Object.prototype.hasOwnProperty.call(process.env, match[1])) {
      process.env[match[1]] = match[2].replace(/^(['\"])(.*)\1$/, "$2");
    }
  }
}
loadEnvFile();

const ROOT = __dirname;
const COOKIE_NAME = "tw_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 1024 * 1024;
const DEMO_MODE = process.env.NODE_ENV !== "production" && process.env.TW_DEMO_SEED !== "0";
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function hashPassword(password, salt = randomBytes(16)) {
  const key = scryptSync(String(password), salt, 64);
  return salt.toString("hex") + ":" + key.toString("hex");
}

function verifyPassword(password, encoded) {
  const [saltHex, keyHex] = String(encoded || "").split(":");
  if (!saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = scryptSync(String(password), Buffer.from(saltHex, "hex"), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function readSeed() {
  const sandbox = { window: {} };
  const source = fs.readFileSync(path.join(ROOT, "js", "data.js"), "utf8");
  vm.runInNewContext(source, sandbox, { timeout: 1000, filename: "js/data.js" });
  return sandbox.window.TW_SEED;
}

function defaultProgress() {
  return { done: {}, exams: {}, videoSecs: {}, consentAten: false };
}

function createDatabaseAdapter(pool, client = pool) {
  const convertSql = (sql) => {
    let index = 0;
    return sql.replace(/\?/g, () => "$" + (++index));
  };
  return {
    prepare(sql) {
      const statement = convertSql(sql);
      return {
        get: async (...params) => (await client.query(statement, params)).rows[0],
        all: async (...params) => (await client.query(statement, params)).rows,
        run: async (...params) => client.query(statement, params),
      };
    },
    exec: async (sql) => client.query(sql),
    close: async () => pool.end(),
    _pool: pool,
    _client: client,
  };
}

async function runTransaction(db, action) {
  const client = await db._pool.connect();
  const tx = createDatabaseAdapter(db._pool, client);
  await client.query("BEGIN");
  try {
    const result = await action(tx);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function publicUser(user) {
  const copy = Object.assign({}, user);
  delete copy.senha;
  delete copy.password;
  delete copy.password_hash;
  return copy;
}

function safeExam(exam) {
  const copy = JSON.parse(JSON.stringify(exam));
  copy.perguntas.forEach((question) => delete question.certa);
  return copy;
}

async function createDatabase(demoMode) {
  const pool = new Pool({
    connectionString: process.env.TW_DATABASE_URL || undefined,
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || "trainerwork",
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD,
    max: Number(process.env.TW_DB_POOL_SIZE || 10),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
  const db = createDatabaseAdapter(pool);
  await pool.query("SELECT 1");
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      perfil TEXT NOT NULL CHECK (perfil IN ('funcionario', 'supervisor', 'admin')),
      password_hash TEXT NOT NULL,
      data_json TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (LOWER(email));
    CREATE TABLE IF NOT EXISTS sectors (id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS trainings (id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS exams (id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS assignments (user_id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS progress (user_id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS app_data (key TEXT PRIMARY KEY, value_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at BIGINT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS security_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS users_profile_idx ON users(perfil);
  `);

  const usersCount = Number((await db.prepare("SELECT COUNT(*) AS count FROM users").get()).count);
  if (usersCount === 0) {
    if (process.env.NODE_ENV === "production") {
      const email = String(process.env.TW_BOOTSTRAP_ADMIN_EMAIL || "").trim().toLowerCase();
      const password = String(process.env.TW_BOOTSTRAP_ADMIN_PASSWORD || "");
      if (!email || password.length < 12) {
        await pool.end();
        throw new Error("Configure TW_BOOTSTRAP_ADMIN_EMAIL e TW_BOOTSTRAP_ADMIN_PASSWORD (mínimo 12 caracteres) para iniciar o banco de produção.");
      }
      const name = String(process.env.TW_BOOTSTRAP_ADMIN_NAME || "Administrador").trim();
      const user = {
        id: "u-" + randomUUID(), nome: name, email, perfil: "admin", cargo: "Administrador",
        setorId: "", unidade: "",
        avatarInitials: name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase(),
        dataAdmissao: new Date().toLocaleDateString("pt-BR"),
      };
      await db.prepare("INSERT INTO users (id,email,perfil,password_hash,data_json) VALUES (?,?,?,?,?)")
        .run(user.id, user.email, user.perfil, hashPassword(password), JSON.stringify(user));
      await db.prepare("INSERT INTO progress (user_id,data_json) VALUES (?,?)").run(user.id, JSON.stringify(defaultProgress()));
    } else if (demoMode) {
      await seedDatabase(db);
    }
  }
  return db;
}

async function seedDatabase(db, transactional = true) {
  const seed = readSeed();
  const defaultPassword = process.env.TW_DEMO_PASSWORD || "123";
  const insertSeed = async (target) => {
    for (const source of seed.USERS) {
      const user = Object.assign({}, source, { email: String(source.email).toLowerCase() });
      await target.prepare("INSERT INTO users (id,email,perfil,password_hash,data_json) VALUES (?,?,?,?,?)")
        .run(user.id, user.email, user.perfil, hashPassword(defaultPassword), JSON.stringify(user));
      await target.prepare("INSERT INTO progress (user_id,data_json) VALUES (?,?)").run(user.id, JSON.stringify(defaultProgress()));
    }
    for (const sector of seed.SECTORS) await target.prepare("INSERT INTO sectors (id,data_json) VALUES (?,?)").run(sector.id, JSON.stringify(sector));
    for (const training of seed.TRAININGS) await target.prepare("INSERT INTO trainings (id,data_json) VALUES (?,?)").run(training.id, JSON.stringify(training));
    for (const [id, exam] of Object.entries(seed.EXAMS)) await target.prepare("INSERT INTO exams (id,data_json) VALUES (?,?)").run(id, JSON.stringify(safeExam(exam)));
    for (const [userId, assignment] of Object.entries(seed.SEED_ASSIGNMENTS)) await target.prepare("INSERT INTO assignments (user_id,data_json) VALUES (?,?)").run(userId, JSON.stringify(assignment));
    const initialProgress = {
      "u-joao": { done: { "t-integracao": [0, 1, 2] }, exams: { "av-seguranca": { nota: 90, aprovado: true, tentativas: 1 } }, videoSecs: {}, consentAten: false },
      "u-maria": { done: { "t-integracao": [0, 1] }, exams: {}, videoSecs: {}, consentAten: false },
      "u-pedro": { done: { "t-pop": [0] }, exams: {}, videoSecs: {}, consentAten: false },
    };
    for (const [userId, progress] of Object.entries(initialProgress)) {
      await target.prepare("UPDATE progress SET data_json=? WHERE user_id=?").run(JSON.stringify(progress), userId);
    }
    await target.prepare("INSERT INTO app_data (key,value_json) VALUES (?,?)").run("schedule", JSON.stringify(seed.SCHEDULE));
    await target.prepare("INSERT INTO app_data (key,value_json) VALUES (?,?)").run("files", JSON.stringify(seed.FILES_LIB));
    await target.prepare("INSERT INTO app_data (key,value_json) VALUES (?,?)").run("notifications", JSON.stringify(seed.SEED_NOTIFICATIONS));
    await target.prepare("INSERT INTO app_data (key,value_json) VALUES (?,?)").run("notices", JSON.stringify([{ id: "a1", texto: "Tragam o crachá provisório amanhã.", autor: "Carlos Silva", data: "06/10/2026" }]));
  };
  if (transactional) await runTransaction(db, insertSeed);
  else await insertSeed(db);
}

async function createApp(options = {}) {
  const demoMode = options.demoMode === undefined ? DEMO_MODE : options.demoMode;
  const db = await createDatabase(demoMode);
  const examKeys = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "private", "exam-keys.json"), "utf8"));
  const attempts = new Map();
  const isProduction = process.env.NODE_ENV === "production";

  const getAppData = async (key, fallback) => {
    const row = await db.prepare("SELECT value_json FROM app_data WHERE key=?").get(key);
    return row ? JSON.parse(row.value_json) : fallback;
  };
  const setAppData = async (key, value) => {
    await db.prepare("INSERT INTO app_data (key,value_json) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json")
      .run(key, JSON.stringify(value));
  };
  const getRecord = async (table, id) => {
    const row = await db.prepare("SELECT data_json FROM " + table + " WHERE id=?").get(id);
    return row ? JSON.parse(row.data_json) : null;
  };
  const listRecords = async (table) => (await db.prepare("SELECT data_json FROM " + table).all()).map((row) => JSON.parse(row.data_json));
  const saveRecord = async (table, id, value) => {
    await db.prepare("INSERT INTO " + table + " (id,data_json) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data_json=excluded.data_json")
      .run(id, JSON.stringify(value));
  };
  const getUser = async (id) => {
    const row = await db.prepare("SELECT data_json FROM users WHERE id=?").get(id);
    return row ? JSON.parse(row.data_json) : null;
  };
  const getProgress = async (userId) => {
    const row = await db.prepare("SELECT data_json FROM progress WHERE user_id=?").get(userId);
    if (row) return JSON.parse(row.data_json);
    const empty = defaultProgress();
    await db.prepare("INSERT INTO progress (user_id,data_json) VALUES (?,?)").run(userId, JSON.stringify(empty));
    return empty;
  };
  const saveProgress = async (userId, value) => {
    await db.prepare("INSERT INTO progress (user_id,data_json) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET data_json=excluded.data_json")
      .run(userId, JSON.stringify(value));
  };
  const pushNotification = async (title, text) => {
    const notifications = await getAppData("notifications", []);
    notifications.unshift({ id: "n" + Date.now() + randomBytes(3).toString("hex"), titulo: title, texto: text, tempo: "agora", lida: false });
    await setAppData("notifications", notifications.slice(0, 200));
  };
  const parseCookies = (header) => Object.fromEntries(String(header || "").split(";").map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? ["", ""] : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
  }).filter(([key]) => key));
  const sessionUser = async (req) => {
    const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
    if (!token) return null;
    const row = await db.prepare("SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?").get(hashToken(token), Date.now());
    return row ? await getUser(row.user_id) : null;
  };
  const requireUser = async (req) => {
    const user = await sessionUser(req);
    if (!user) throw new HttpError(401, "Entre para continuar.");
    return user;
  };
  const requireRole = (user, roles) => {
    if (!roles.includes(user.perfil)) throw new HttpError(403, "Você não tem permissão para esta ação.");
  };
  const requireSelfOrStaff = (user, targetId) => {
    if (user.id !== targetId) requireRole(user, ["supervisor", "admin"]);
  };
  const sendJson = (res, status, value, headers = {}) => {
    const body = value === undefined ? "" : JSON.stringify(value);
    res.writeHead(status, Object.assign({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY",
    }, headers));
    res.end(body);
  };
  const readJson = async (req) => {
    if (!String(req.headers["content-type"] || "").toLowerCase().includes("application/json")) {
      throw new HttpError(415, "Envie os dados no formato JSON.");
    }
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) throw new HttpError(413, "A requisição excede o limite permitido.");
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw new HttpError(400, "JSON inválido.");
    }
  };
  const assertSameOrigin = (req) => {
    const origin = req.headers.origin;
    if (!origin) return;
    const expected = (req.socket.encrypted ? "https://" : "http://") + req.headers.host;
    if (origin !== expected) throw new HttpError(403, "Origem da requisição não permitida.");
  };
  const newPassword = () => randomBytes(12).toString("base64url");
  const generateId = (prefix) => prefix + "-" + randomUUID();
  const respondWithUser = async (req, res, user) => {
    const token = randomBytes(32).toString("base64url");
    const expires = Date.now() + SESSION_TTL_MS;
    await db.prepare("DELETE FROM sessions WHERE expires_at<=?").run(Date.now());
    await db.prepare("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)").run(hashToken(token), user.id, expires);
    const secure = isProduction ? "; Secure" : "";
    sendJson(res, 200, publicUser(user), {
      "Set-Cookie": COOKIE_NAME + "=" + token + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + Math.floor(SESSION_TTL_MS / 1000) + secure,
    });
  };
  const parseId = (value) => {
    try { return decodeURIComponent(value); } catch { throw new HttpError(400, "Identificador inválido."); }
  };
  const requireText = (value, label, max = 500) => {
    const text = String(value == null ? "" : value).trim();
    if (!text || text.length > max) throw new HttpError(400, label + " é obrigatório e deve ter até " + max + " caracteres.");
    return text;
  };

  async function handleApi(req, res, url) {
    const method = req.method;
    const pathname = url.pathname;
    if (method === "GET" && pathname === "/api/health") {
      return sendJson(res, 200, { ok: true, storage: "postgresql", demoMode, time: new Date().toISOString() });
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) assertSameOrigin(req);

    if (method === "POST" && pathname === "/api/login") {
      const ip = req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const record = attempts.get(ip) || { count: 0, resetAt: now + 60_000 };
      if (now > record.resetAt) { record.count = 0; record.resetAt = now + 60_000; }
      if (record.count >= 10) throw new HttpError(429, "Muitas tentativas de acesso. Aguarde um minuto e tente novamente.");
      const body = await readJson(req);
      const email = String(body.email || "").trim();
      const password = String(body.password || body.senha || "");
      const row = await db.prepare("SELECT id,password_hash,data_json FROM users WHERE LOWER(email)=LOWER(?)").get(email);
      if (!row || !verifyPassword(password, row.password_hash)) {
        record.count += 1;
        attempts.set(ip, record);
        throw new HttpError(401, "E-mail ou senha inválidos.");
      }
      attempts.delete(ip);
      return await respondWithUser(req, res, JSON.parse(row.data_json));
    }

    if (method === "POST" && pathname === "/api/logout") {
      const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
      if (token) await db.prepare("DELETE FROM sessions WHERE token_hash=?").run(hashToken(token));
      return sendJson(res, 200, { ok: true }, { "Set-Cookie": COOKIE_NAME + "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" });
    }

    if (method === "GET" && pathname === "/api/me") {
      const user = await sessionUser(req);
      return sendJson(res, 200, user ? publicUser(user) : null);
    }

    const user = await requireUser(req);

    if (method === "PUT" && pathname === "/api/me/password") {
      const body = await readJson(req);
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");
      const row = await db.prepare("SELECT password_hash FROM users WHERE id=?").get(user.id);
      if (!row || !verifyPassword(currentPassword, row.password_hash)) throw new HttpError(401, "A senha atual está incorreta.");
      if (newPassword.length < 12 || newPassword.length > 200) throw new HttpError(400, "A nova senha deve ter entre 12 e 200 caracteres.");
      if (currentPassword === newPassword) throw new HttpError(400, "Escolha uma senha diferente da atual.");
      await db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(hashPassword(newPassword), user.id);
      const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
      await db.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").run(user.id, hashToken(token));
      return sendJson(res, 200, { ok: true });
    }

    if (method === "GET" && pathname === "/api/trainings") return sendJson(res, 200, await listRecords("trainings"));
    let match = pathname.match(/^\/api\/trainings\/([^/]+)$/);
    if (method === "GET" && match) {
      const training = await getRecord("trainings", parseId(match[1]));
      if (!training) throw new HttpError(404, "Treinamento não encontrado.");
      return sendJson(res, 200, training);
    }
    if (method === "GET" && pathname === "/api/sectors") return sendJson(res, 200, await listRecords("sectors"));
    if (method === "GET" && pathname === "/api/users") {
      requireRole(user, ["supervisor", "admin"]);
      return sendJson(res, 200, (await db.prepare("SELECT data_json FROM users ORDER BY LOWER(email)").all()).map((row) => publicUser(JSON.parse(row.data_json))));
    }
    if (method === "GET" && pathname === "/api/ranking") {
      const rankingRows = await db.prepare("SELECT id,data_json FROM users WHERE perfil='funcionario'").all();
      const ranking = await Promise.all(rankingRows.map(async (row) => {
        const person = JSON.parse(row.data_json);
        const progress = await getProgress(row.id);
        const completedCount = Object.values(progress.done || {}).reduce((total, stages) => total + stages.length, 0);
        const examPoints = Object.values(progress.exams || {}).reduce((total, exam) => total + (exam.aprovado ? 120 : 30) + (exam.nota || 0), 0);
        const assignmentRow = await db.prepare("SELECT data_json FROM assignments WHERE user_id=?").get(row.id);
        const assignment = assignmentRow ? JSON.parse(assignmentRow.data_json) : null;
        const training = assignment && assignment.trainingId ? await getRecord("trainings", assignment.trainingId) : null;
        const completedStages = training ? (progress.done[training.id] || []).length : 0;
        const pct = training && training.etapas.length ? Math.round(completedStages / training.etapas.length * 100) : null;
        const xp = completedCount * 100 + examPoints;
        return {
          nome: person.nome,
          cargo: person.cargo || "",
          avatarInitials: person.avatarInitials || "",
          xp,
          lvl: Math.floor(xp / 300) + 1,
          pct,
          isCurrentUser: row.id === user.id,
        };
      }));
      ranking.sort((a, b) => b.xp - a.xp || a.nome.localeCompare(b.nome, "pt-BR"));
      return sendJson(res, 200, ranking);
    }
    match = pathname.match(/^\/api\/users\/([^/]+)$/);
    if (method === "GET" && match) {
      const id = parseId(match[1]);
      requireSelfOrStaff(user, id);
      const target = await getUser(id);
      if (!target) throw new HttpError(404, "Pessoa não encontrada.");
      return sendJson(res, 200, publicUser(target));
    }
    if (method === "GET" && pathname === "/api/exams") return sendJson(res, 200, (await listRecords("exams")).map(safeExam));
    match = pathname.match(/^\/api\/exams\/([^/]+)$/);
    if (method === "GET" && match) {
      const exam = await getRecord("exams", parseId(match[1]));
      if (!exam) throw new HttpError(404, "Avaliação não encontrada.");
      return sendJson(res, 200, safeExam(exam));
    }
    if (method === "GET" && pathname === "/api/schedule") return sendJson(res, 200, await getAppData("schedule", []));
    if (method === "GET" && pathname === "/api/files") return sendJson(res, 200, await getAppData("files", []));
    if (method === "GET" && pathname === "/api/notifications") return sendJson(res, 200, await getAppData("notifications", []));
    if (method === "POST" && pathname === "/api/notifications/read") {
      const notifications = await getAppData("notifications", []);
      notifications.forEach((item) => { item.lida = true; });
      await setAppData("notifications", notifications);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "GET" && pathname === "/api/notices") return sendJson(res, 200, await getAppData("notices", []));
    if (method === "GET" && pathname === "/api/admin/config") {
      requireRole(user, ["admin"]);
      return sendJson(res, 200, { demoMode });
    }

    match = pathname.match(/^\/api\/users\/([^/]+)\/(assignment|progress)$/);
    if (method === "GET" && match) {
      const id = parseId(match[1]);
      requireSelfOrStaff(user, id);
      if (!await getUser(id)) throw new HttpError(404, "Pessoa não encontrada.");
      if (match[2] === "assignment") {
        const row = await db.prepare("SELECT data_json FROM assignments WHERE user_id=?").get(id);
        return sendJson(res, 200, row ? JSON.parse(row.data_json) : null);
      }
      return sendJson(res, 200, await getProgress(id));
    }
    match = pathname.match(/^\/api\/users\/([^/]+)\/progress\/steps$/);
    if (method === "POST" && match) {
      const id = parseId(match[1]);
      requireSelfOrStaff(user, id);
      const body = await readJson(req);
      const trainingId = requireText(body.trainingId, "Treinamento", 120);
      const idx = Number(body.idx);
      const training = await getRecord("trainings", trainingId);
      if (!training || !Number.isInteger(idx) || idx < 0 || idx >= training.etapas.length) throw new HttpError(400, "Etapa inválida.");
      const progress = await getProgress(id);
      const done = progress.done[trainingId] || [];
      if (body.completed === false) {
        progress.done[trainingId] = done.filter((item) => item !== idx);
      } else {
        const nextIdx = training.etapas.findIndex((_, index) => !done.includes(index));
        if (nextIdx >= 0 && idx > nextIdx) throw new HttpError(409, "Conclua as etapas na ordem indicada.");
        if (!done.includes(idx)) done.push(idx);
        progress.done[trainingId] = done;
        const assignmentRow = await db.prepare("SELECT data_json FROM assignments WHERE user_id=?").get(id);
        if (assignmentRow) {
          const assignment = JSON.parse(assignmentRow.data_json);
          if (assignment.trainingId === trainingId) {
            assignment.concluidoAte = Math.min(training.etapas.length, Math.max(assignment.concluidoAte || 0, done.length));
            await db.prepare("UPDATE assignments SET data_json=? WHERE user_id=?").run(JSON.stringify(assignment), id);
          }
        }
        await pushNotification("Etapa concluída", "Progresso registrado no treinamento.");
      }
      await saveProgress(id, progress);
      return sendJson(res, 200, progress);
    }
    match = pathname.match(/^\/api\/users\/([^/]+)\/progress\/video$/);
    if (method === "POST" && match) {
      const id = parseId(match[1]);
      requireSelfOrStaff(user, id);
      const body = await readJson(req);
      const key = requireText(body.examKey, "Etapa", 160);
      const seconds = Number(body.seconds);
      if (!Number.isFinite(seconds) || seconds < 0 || seconds > 3600) throw new HttpError(400, "Duração inválida.");
      const progress = await getProgress(id);
      progress.videoSecs[key] = (progress.videoSecs[key] || 0) + seconds;
      await saveProgress(id, progress);
      return sendJson(res, 200, progress);
    }
    match = pathname.match(/^\/api\/users\/([^/]+)\/progress\/consent$/);
    if (method === "PUT" && match) {
      const id = parseId(match[1]);
      requireSelfOrStaff(user, id);
      const body = await readJson(req);
      if (typeof body.value !== "boolean") throw new HttpError(400, "Consentimento inválido.");
      const progress = await getProgress(id);
      progress.consentAten = body.value;
      await saveProgress(id, progress);
      return sendJson(res, 200, progress);
    }
    match = pathname.match(/^\/api\/users\/([^/]+)\/forwarding$/);
    if (method === "PUT" && match) {
      requireRole(user, ["supervisor", "admin"]);
      const id = parseId(match[1]);
      if (!await getUser(id)) throw new HttpError(404, "Pessoa não encontrada.");
      const body = await readJson(req);
      const row = await db.prepare("SELECT data_json FROM assignments WHERE user_id=?").get(id);
      const assignment = row ? JSON.parse(row.data_json) : { trainingId: "t-integracao", concluidoAte: 0, encaminhamento: {} };
      assignment.encaminhamento = Object.assign({}, assignment.encaminhamento, body);
      await db.prepare("INSERT INTO assignments (user_id,data_json) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET data_json=excluded.data_json")
        .run(id, JSON.stringify(assignment));
      await pushNotification("Encaminhamento atualizado", "Confira seu setor, local e horário.");
      return sendJson(res, 200, assignment);
    }
    match = pathname.match(/^\/api\/exams\/([^/]+)\/submit$/);
    if (method === "POST" && match) {
      const examId = parseId(match[1]);
      const body = await readJson(req);
      if (body.userId && body.userId !== user.id) throw new HttpError(403, "Você só pode enviar sua própria avaliação.");
      const exam = await getRecord("exams", examId);
      const key = examKeys[examId];
      if (!exam || !key) throw new HttpError(404, "Avaliação não encontrada.");
      const answers = body.answers;
      if (!Array.isArray(answers) || answers.length !== key.length || answers.some((answer, index) => !Number.isInteger(answer) || answer < 0 || answer >= exam.perguntas[index].opts.length)) {
        throw new HttpError(400, "Respostas inválidas ou incompletas.");
      }
      const progress = await getProgress(user.id);
      const previous = progress.exams[examId] || { tentativas: 0 };
      if (previous.tentativas >= exam.tentativasMax && !previous.aprovado) throw new HttpError(409, "Limite de tentativas atingido.");
      const correct = answers.reduce((count, answer, index) => count + (answer === key[index] ? 1 : 0), 0);
      const score = Math.round(correct / key.length * 100);
      const passed = score >= exam.notaMin;
      progress.exams[examId] = {
        nota: score,
        aprovado: passed,
        tentativas: (previous.tentativas || 0) + 1,
        data: new Date().toLocaleDateString("pt-BR"),
      };
      await saveProgress(user.id, progress);
      await pushNotification(passed ? "Avaliação aprovada" : "Avaliação concluída", exam.titulo + " - nota " + score + "%.");
      return sendJson(res, 200, { nota: score, aprovado: passed, acertos: correct, total: key.length, gabarito: key });
    }
    if (method === "POST" && pathname === "/api/notices") {
      requireRole(user, ["supervisor", "admin"]);
      const body = await readJson(req);
      const text = requireText(body.texto, "Mensagem", 2000);
      const notices = await getAppData("notices", []);
      notices.unshift({ id: "a" + randomUUID(), texto: text, autor: user.nome, data: new Date().toLocaleDateString("pt-BR") });
      await setAppData("notices", notices.slice(0, 200));
      await pushNotification("Aviso do supervisor", text);
      return sendJson(res, 201, { ok: true });
    }
    if (method === "POST" && pathname === "/api/files") {
      requireRole(user, ["supervisor", "admin"]);
      const body = await readJson(req);
      const files = await getAppData("files", []);
      files.unshift(Object.assign({ data: new Date().toLocaleDateString("pt-BR") }, body));
      await setAppData("files", files.slice(0, 500));
      return sendJson(res, 201, files[0]);
    }
    if (method === "PUT" && pathname === "/api/schedule") {
      requireRole(user, ["supervisor", "admin"]);
      const body = await readJson(req);
      if (!Array.isArray(body.schedule)) throw new HttpError(400, "Cronograma inválido.");
      await setAppData("schedule", body.schedule);
      return sendJson(res, 200, body.schedule);
    }
    if (method === "POST" && pathname === "/api/security-events") {
      const body = await readJson(req);
      if (body.userId && body.userId !== user.id) throw new HttpError(403, "Evento pertence a outra pessoa.");
      const id = generateId("evt");
      await db.prepare("INSERT INTO security_events (id,user_id,data_json,created_at) VALUES (?,?,?,?)")
        .run(id, user.id, JSON.stringify(body), new Date().toISOString());
      return sendJson(res, 201, { ok: true, id });
    }
    if (method === "POST" && pathname === "/api/admin/sectors") {
      requireRole(user, ["admin"]);
      const body = await readJson(req);
      const sector = Object.assign({}, body, { id: generateId("set") });
      sector.nome = requireText(sector.nome, "Nome do setor", 120);
      await saveRecord("sectors", sector.id, sector);
      return sendJson(res, 201, sector);
    }
    if (method === "POST" && pathname === "/api/admin/trainings") {
      requireRole(user, ["admin"]);
      const body = await readJson(req);
      const training = Object.assign({}, body, { id: generateId("t"), etapas: Array.isArray(body.etapas) ? body.etapas : [] });
      training.titulo = requireText(training.titulo, "Título", 160);
      if (!training.etapas.length) throw new HttpError(400, "Adicione ao menos uma etapa.");
      await saveRecord("trainings", training.id, training);
      return sendJson(res, 201, training);
    }
    if (method === "POST" && pathname === "/api/admin/users") {
      requireRole(user, ["admin"]);
      const body = await readJson(req);
      const profile = String(body.perfil || "");
      if (!["funcionario", "supervisor", "admin"].includes(profile)) throw new HttpError(400, "Perfil inválido.");
      const name = requireText(body.nome, "Nome", 160);
      const email = requireText(body.email, "E-mail", 254).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "E-mail inválido.");
      const temporaryPassword = newPassword();
      const newUser = {
        id: generateId("u"),
        nome: name,
        email,
        perfil: profile,
        cargo: String(body.cargo || "Colaborador").trim(),
        setorId: String(body.setorId || ""),
        unidade: String(body.unidade || ""),
        avatarInitials: name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase(),
        dataAdmissao: new Date().toLocaleDateString("pt-BR"),
      };
      try {
        await db.prepare("INSERT INTO users (id,email,perfil,password_hash,data_json) VALUES (?,?,?,?,?)")
          .run(newUser.id, newUser.email, newUser.perfil, hashPassword(temporaryPassword), JSON.stringify(newUser));
      } catch (error) {
        if (error.code === "23505" || String(error.message).includes("UNIQUE")) throw new HttpError(409, "Já existe uma conta com este e-mail.");
        throw error;
      }
      await db.prepare("INSERT INTO progress (user_id,data_json) VALUES (?,?)").run(newUser.id, JSON.stringify(defaultProgress()));
      if (profile === "funcionario") {
        const firstTraining = (await listRecords("trainings"))[0];
        const assignment = {
          trainingId: firstTraining ? firstTraining.id : "",
          concluidoAte: 0,
          encaminhamento: { setor: "A definir", local: "-", horario: "-", data: "-", responsavel: "-" },
        };
        await db.prepare("INSERT INTO assignments (user_id,data_json) VALUES (?,?)").run(newUser.id, JSON.stringify(assignment));
      }
      return sendJson(res, 201, { user: publicUser(newUser), temporaryPassword });
    }
    if (method === "POST" && pathname === "/api/admin/demo/reset") {
      requireRole(user, ["admin"]);
      if (!demoMode) throw new HttpError(403, "A restauração está disponível apenas no modo demonstração.");
      await runTransaction(db, async (tx) => {
        await tx.exec("TRUNCATE sessions, security_events, progress, assignments, users, sectors, trainings, exams, app_data CASCADE");
        await seedDatabase(tx, false);
      });
      return sendJson(res, 200, { ok: true }, { "Set-Cookie": COOKIE_NAME + "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" });
    }

    throw new HttpError(404, "Rota da API não encontrada.");
  }

  async function handle(req, res) {
    let url;
    try {
      url = new URL(req.url, "http://" + (req.headers.host || "localhost"));
      if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
        return await handleApi(req, res, url);
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        throw new HttpError(405, "Método não permitido.");
      }
      const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      const filePath = path.resolve(ROOT, "." + pathname);
      const privateDir = path.resolve(ROOT, "data", "private") + path.sep;
      const storageDir = path.resolve(ROOT, ".trainerwork") + path.sep;
      const blockedFiles = new Set(["server.js", "package.json", "package-lock.json", "README.md", ".env", ".env.example", "wrangler.example.toml", "r2-config.example.json"]);
      const relative = path.relative(ROOT, filePath);
      if (relative.startsWith("..") || path.isAbsolute(relative) || filePath.startsWith(privateDir) || filePath.startsWith(storageDir) || blockedFiles.has(relative)) {
        throw new HttpError(404, "Arquivo não encontrado.");
      }
      const stat = fs.statSync(filePath, { throwIfNoEntry: false });
      if (!stat || !stat.isFile()) throw new HttpError(404, "Arquivo não encontrado.");
      const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
      const extension = path.extname(filePath).toLowerCase();
      const cacheControl = [".html", ".js", ".css"].includes(extension) ? "no-cache" : "public, max-age=3600";
      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": cacheControl,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-Frame-Options": "DENY",
      });
      if (req.method === "HEAD") return res.end();
      return fs.createReadStream(filePath).pipe(res);
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) console.error("[Trainer Work]", error);
      if (!res.headersSent) sendJson(res, status, { error: status === 500 ? "Erro interno do servidor." : error.message });
      else res.destroy(error);
    }
  }

  const server = http.createServer((req, res) => { handle(req, res); });
  server.closeDatabase = () => db.close();
  return server;
}

if (require.main === module) {
  const port = Number(process.env.TW_PORT || 8090);
  const host = process.env.TW_HOST || "127.0.0.1";
  (async () => {
    let server;
    try {
      server = await createApp();
      server.listen(port, host, () => {
        console.log("Trainer Work disponível em http://" + host + ":" + port + "/");
        console.log("Banco PostgreSQL: " + (process.env.TW_DATABASE_URL ? "TW_DATABASE_URL" : (process.env.PGHOST || "127.0.0.1") + ":" + (process.env.PGPORT || 5432) + "/" + (process.env.PGDATABASE || "trainerwork")));
        console.log("Modo: " + (DEMO_MODE ? "demonstração (dados fictícios)" : "sem dados de demonstração"));
      });
      server.on("error", async (error) => {
        await server.closeDatabase();
        if (error.code === "EADDRINUSE") console.error("[Trainer Work] A porta " + port + " já está em uso. Execute com TW_PORT=8091.");
        else console.error("[Trainer Work] Não foi possível iniciar o servidor:", error);
        process.exitCode = 1;
      });
      for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.close(async () => { await server.closeDatabase(); process.exit(0); }));
    } catch (error) {
      console.error("[Trainer Work] Falha ao iniciar:", error);
      process.exitCode = 1;
    }
  })();
}

module.exports = { createApp };
