"use strict";

const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const { Pool } = require("pg");

const enabled = Boolean(process.env.TW_TEST_DATABASE_URL);
let server;
let baseUrl;
let joaoCookie;

async function api(url, options = {}, cookie) {
  const headers = Object.assign({}, options.headers || {});
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(baseUrl + url, Object.assign({}, options, { headers }));
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : await response.text();
  return { response, body };
}

async function login(email, senha) {
  const { response, body } = await api("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha }),
  });
  assert.equal(response.status, 200);
  return { cookie: response.headers.get("set-cookie").split(";")[0], body };
}

before(async () => {
  if (!enabled) return;
  process.env.TW_DATABASE_URL = process.env.TW_TEST_DATABASE_URL;
  process.env.NODE_ENV = "test";
  const pool = new Pool({ connectionString: process.env.TW_TEST_DATABASE_URL });
  const client = await pool.connect();
  try {
    const exists = await client.query("SELECT to_regclass('public.users') AS users");
    if (exists.rows[0].users) {
      await client.query("TRUNCATE sessions, security_events, progress, assignments, users, sectors, trainings, exams, app_data CASCADE");
    }
  } finally {
    client.release();
    await pool.end();
  }
  const { createApp } = require("../server");
  server = await createApp({ demoMode: true });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = "http://127.0.0.1:" + server.address().port;
  joaoCookie = (await login("joao@novavida.com", "123")).cookie;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await server.closeDatabase();
  }
});

test("responde ao health check e não publica o arquivo de gabaritos", { skip: !enabled }, async () => {
  const health = await api("/api/health");
  assert.equal(health.response.status, 200);
  assert.equal(health.body.storage, "postgresql");
  const keys = await api("/data/private/exam-keys.json");
  assert.equal(keys.response.status, 404);
  const service = await api("/js/services.js");
  assert.equal(service.response.headers.get("cache-control"), "no-cache");
  assert.match(service.body, /listRanking/);
});

test("mantém gabarito no servidor e persiste a nota enviada", { skip: !enabled }, async () => {
  const exam = await api("/api/exams/av-proc", {}, joaoCookie);
  assert.equal(exam.response.status, 200);
  assert.equal("certa" in exam.body.perguntas[0], false);
  const submitted = await api("/api/exams/av-proc/submit", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers: [1, 1, 1, 1, 1] }),
  }, joaoCookie);
  assert.equal(submitted.response.status, 200);
  assert.equal(submitted.body.nota, 100);
  assert.deepEqual(submitted.body.gabarito, [1, 1, 1, 1, 1]);
  const progress = await api("/api/users/u-joao/progress", {}, joaoCookie);
  assert.equal(progress.body.exams["av-proc"].aprovado, true);
  assert.equal(progress.body.exams["av-proc"].tentativas, 1);
});

test("restringe dados pessoais e impede pular etapas", { skip: !enabled }, async () => {
  const otherUserProgress = await api("/api/users/u-maria/progress", {}, joaoCookie);
  assert.equal(otherUserProgress.response.status, 403);
  const skipStep = await api("/api/users/u-joao/progress/steps", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trainingId: "t-integracao", idx: 5, completed: true }),
  }, joaoCookie);
  assert.equal(skipStep.response.status, 409);
  const supervisor = await login("carlos@novavida.com", "123");
  const teamProgress = await api("/api/users/u-maria/progress", {}, supervisor.cookie);
  assert.equal(teamProgress.response.status, 200);
});

test("exige login para ler dados da equipe e bloqueia criação por funcionário", { skip: !enabled }, async () => {
  assert.equal((await api("/api/users")).response.status, 401);
  assert.equal((await api("/api/ranking")).response.status, 401);
  const forbidden = await api("/api/admin/sectors", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nome: "Não autorizado" }),
  }, joaoCookie);
  assert.equal(forbidden.response.status, 403);
});

test("expõe ranking mínimo ao funcionário", { skip: !enabled }, async () => {
  const ranking = await api("/api/ranking", {}, joaoCookie);
  assert.equal(ranking.response.status, 200);
  const joao = ranking.body.find((person) => person.isCurrentUser);
  assert.ok(joao);
  assert.equal("email" in joao, false);
  assert.equal("id" in joao, false);
  assert.equal("progress" in joao, false);
});

test("cria conta com senha temporária individual", { skip: !enabled }, async () => {
  const admin = await login("rh@novavida.com", "123");
  const created = await api("/api/admin/users", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nome: "Conta Teste", email: "conta.teste@example.com", perfil: "funcionario" }),
  }, admin.cookie);
  assert.equal(created.response.status, 201);
  assert.ok(created.body.temporaryPassword.length >= 12);
  assert.equal("password_hash" in created.body.user, false);
  const newLogin = await login("conta.teste@example.com", created.body.temporaryPassword);
  assert.equal(newLogin.body.email, "conta.teste@example.com");
});

if (!enabled) test("testes de integração PostgreSQL não configurados", { skip: true }, () => {});
