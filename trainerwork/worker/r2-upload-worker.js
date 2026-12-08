/* Trainer Work - Cloudflare Worker para anexos (PDF/vídeo) no R2.
 *
 * ARQUITETURA SEGURA (sem segredos no código nem no frontend):
 *  - O navegador NUNCA vê API Token / Access Key / Secret.
 *  - Este Worker usa o BINDING R2 (env.ARQUIVOS). Segredos S3 são desnecessários
 *    neste fluxo - guarde-os só para ferramentas admin, se precisar.
 *  - Opcional: exija token de upload via `wrangler secret put UPLOAD_TOKEN`
 *    + vars REQUIRE_AUTH="1". O frontend envia em `x-upload-token` ou
 *    `Authorization: Bearer`.
 *
 * Rotas:
 *  GET  /health                    -> { ok, time }
 *  POST /upload-url {name,type,size} -> { uploadUrl, publicUrl, key }
 *  PUT  /put?key=..&name=..&type=.. (corpo = arquivo) -> { ok, key }
 *  GET  /list                      -> [{ key,name,size,type,url,at }]
 *  GET  /public/<key>              -> bytes com Content-Type correto
 *
 * Env (vars): ALLOWED_ORIGINS, PUBLIC_BASE, MAX_MB, REQUIRE_AUTH
 * Secrets:    UPLOAD_TOKEN (opcional, recomendado em produção)
 * Binding:    [[r2_buckets]] binding = "ARQUIVOS", bucket_name = "<seu bucket>"
 */

const ALLOW_TYPES = {
  "application/pdf": "pdf",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "image/png": "png",
  "image/jpeg": "jpg",
};

function origins(env) {
  const raw = (env.ALLOWED_ORIGINS || "").trim();
  if (!raw) return ["http://localhost:8090"];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function corsHeaders(req, env) {
  const origin = req.headers.get("Origin") || "";
  const list = origins(env);
  const star = list.includes("*");
  const allowed = star || list.includes(origin);
  const h = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,x-upload-token,Authorization",
    "Access-Control-Max-Age": "86400",
  };
  if (allowed) {
    h["Access-Control-Allow-Origin"] = star ? "*" : origin;
  }
  return h;
}

function json(data, status, req, env, extra) {
  const h = Object.assign(
    { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" },
    corsHeaders(req, env),
    extra || {}
  );
  return new Response(JSON.stringify(data), { status: status || 200, headers: h });
}

function authed(req, env) {
  if ((env.REQUIRE_AUTH || "0") !== "1") return true;
  const expected = (env.UPLOAD_TOKEN || "").trim();
  if (!expected) return false; // mal configurado: nega por segurança
  const a = req.headers.get("Authorization") || "";
  const b = req.headers.get("x-upload-token") || "";
  return a === "Bearer " + expected || b === expected;
}

function safeName(name, mime) {
  const ext = ALLOW_TYPES[mime] || "bin";
  let base = String(name || "arquivo").split(/[\\/]/).pop() || "arquivo";
  base = base.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  base = base.replace(/\.[a-z0-9]+$/i, "").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(0, 80) || "arquivo";
  return base + "." + ext;
}

function dayKey() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate());
}

function uuid() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
}

function publicBase(req, env) {
  const pb = (env.PUBLIC_BASE || "").trim().replace(/\/$/, "");
  if (pb) return pb;
  const u = new URL(req.url);
  return u.origin + "/public";
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(req, env) });
    }

    if (req.method === "GET" && (path === "/health" || path === "/")) {
      return json({ ok: true, time: new Date().toISOString(), auth: (env.REQUIRE_AUTH || "0") === "1" }, 200, req, env);
    }

    if (!env.ARQUIVOS) {
      return json({ error: "R2 não vinculado. Configure [[r2_buckets]] binding = ARQUIVOS." }, 500, req, env);
    }

    const maxMB = Math.min(Math.max(parseInt(env.MAX_MB || "120", 10) || 120, 1), 500);
    const maxBytes = maxMB * 1024 * 1024;

    // ---- POST /upload-url ----
    if (req.method === "POST" && path === "/upload-url") {
      if (!authed(req, env)) return json({ error: "Não autorizado." }, 401, req, env);
      let body;
      try { body = await req.json(); } catch { return json({ error: "JSON inválido." }, 400, req, env); }
      const mime = String(body.type || "");
      const size = Number(body.size || 0);
      if (!ALLOW_TYPES[mime]) return json({ error: "Tipo não permitido. Use PDF, MP4, WebM, PNG ou JPG." }, 415, req, env);
      if (!(size > 0) || size > maxBytes) return json({ error: "Tamanho inválido ou acima de " + maxMB + " MB." }, 413, req, env);
      const key = "anexos/" + dayKey() + "/" + uuid() + "-" + safeName(body.name, mime);
      const base = publicBase(req, env);
      const putUrl = new URL(req.url);
      putUrl.pathname = "/put";
      putUrl.search = "?key=" + encodeURIComponent(key) + "&name=" + encodeURIComponent(String(body.name || "")) + "&type=" + encodeURIComponent(mime);
      return json({ uploadUrl: putUrl.toString(), publicUrl: base + "/" + key.split("/").map(encodeURIComponent).join("/"), key, maxBytes }, 200, req, env);
    }

    // ---- PUT /put ----
    if (req.method === "PUT" && path === "/put") {
      if (!authed(req, env)) return json({ error: "Não autorizado." }, 401, req, env);
      const key = url.searchParams.get("key") || "";
      if (!/^anexos\/[A-Za-z0-9_\-./]+$/.test(key) || key.includes("..") || key.length > 220) {
        return json({ error: "Chave inválida." }, 400, req, env);
      }
      const ctype = req.headers.get("Content-Type") || url.searchParams.get("type") || "";
      if (!ALLOW_TYPES[ctype]) return json({ error: "Content-Type não permitido." }, 415, req, env);
      const len = Number(req.headers.get("Content-Length") || 0);
      if (len && len > maxBytes) return json({ error: "Arquivo acima de " + maxMB + " MB." }, 413, req, env);
      let buf;
      try { buf = await req.arrayBuffer(); } catch { return json({ error: "Falha ao ler o corpo." }, 400, req, env); }
      if (!buf || buf.byteLength === 0) return json({ error: "Arquivo vazio." }, 400, req, env);
      if (buf.byteLength > maxBytes) return json({ error: "Arquivo acima de " + maxMB + " MB." }, 413, req, env);
      const name = (url.searchParams.get("name") || "arquivo").slice(0, 120);
      try {
        await env.ARQUIVOS.put(key, buf, {
          httpMetadata: { contentType: ctype, cacheControl: "public, max-age=3600" },
          customMetadata: { name, type: ctype, at: new Date().toISOString() },
        });
      } catch (e) {
        return json({ error: "Falha ao gravar no R2." }, 502, req, env);
      }
      return json({ ok: true, key, bytes: buf.byteLength }, 200, req, env);
    }

    // ---- GET /list ----
    if (req.method === "GET" && path === "/list") {
      if (!authed(req, env)) return json({ error: "Não autorizado." }, 401, req, env);
      const base = publicBase(req, env);
      let listed;
      try { listed = await env.ARQUIVOS.list({ prefix: "anexos/", limit: 100 }); }
      catch { return json({ error: "Falha ao listar." }, 502, req, env); }
      const objs = (listed.objects || []).slice(0, 100);
      const out = [];
      for (const o of objs.slice(0, 40)) {
        let meta = null;
        try { const h = await env.ARQUIVOS.head(o.key); meta = h; } catch { meta = null; }
        out.push({
          key: o.key,
          name: (meta && meta.customMetadata && meta.customMetadata.name) || o.key.split("/").pop(),
          size: o.size,
          type: (meta && meta.customMetadata && meta.customMetadata.type) || (meta && meta.httpMetadata && meta.httpMetadata.contentType) || "",
          at: (meta && meta.customMetadata && meta.customMetadata.at) || (o.uploaded ? new Date(o.uploaded).toISOString() : null),
          url: base + "/" + o.key.split("/").map(encodeURIComponent).join("/"),
        });
      }
      out.sort((a, b) => String(b.at || b.key).localeCompare(String(a.at || a.key)));
      return json(out, 200, req, env);
    }

    // ---- GET /public/<key> ----
    if (req.method === "GET" && path.startsWith("/public/")) {
      const key = decodeURIComponent(path.slice("/public/".length));
      if (!key.startsWith("anexos/") || key.includes("..")) return json({ error: "Chave inválida." }, 400, req, env);
      const obj = await env.ARQUIVOS.get(key);
      if (!obj) return json({ error: "Não encontrado." }, 404, req, env);
      const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || "application/octet-stream";
      const h = Object.assign(
        { "Content-Type": ct, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" },
        corsHeaders(req, env)
      );
      return new Response(obj.body, { status: 200, headers: h });
    }

    return json({ error: "Rota desconhecida." }, 404, req, env);
  },
};
