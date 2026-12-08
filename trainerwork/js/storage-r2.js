/* Trainer Work - Armazenamento de anexos (PDF/vídeo) com Cloudflare R2.
 * SEGURANÇA: nenhum segredo vai no frontend. O Secret Access Key e o API Token
 * ficam SOMENTE no Cloudflare Worker/backend. O navegador usa apenas URLs
 * pré-assinadas ou o endpoint público do Worker.
 *
 * Como ativar (produção):
 *  1. Copie r2-config.example.json para r2-config.json (NÃO commite o real).
 *  2. Suba um Worker que guarda os segredos e expõe:
 *     POST {workerUrl}/upload-url  -> { uploadUrl, publicUrl, key }
 *     GET  {workerUrl}/list        -> [{ key, name, size, type, url }]
 *  3. Defina window.TW_R2 = { workerUrl, bucket, publicBase } antes dos scripts,
 *     ou via r2-config.json carregado pelo backend (nunca hardcode segredos).
 * Sem configuração, tudo funciona em modo LOCAL (demo) com fallback seguro.
 */
(function(){
"use strict";
const LS_IDX = "tw_attachments_v1";

function loadIdx(){ try{ const r = localStorage.getItem(LS_IDX); if(r) return JSON.parse(r); }catch(e){} return []; }
function saveIdx(a){ try{ localStorage.setItem(LS_IDX, JSON.stringify(a.slice(0, 60))); }catch(e){} }
function cfg(){ return (window.TW_R2 && typeof window.TW_R2 === "object") ? window.TW_R2 : null; }
function isConfigured(){ const c = cfg(); return !!(c && c.workerUrl && c.bucket); }

async function uploadViaWorker(file){
  const c = cfg();
  const meta = await fetch(c.workerUrl.replace(/\/$/, "") + "/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, type: file.type || "application/octet-stream", size: file.size })
  }).then(r=>{ if(!r.ok) throw new Error("Worker recusou upload ("+r.status+")."); return r.json(); });
  if(!meta || !meta.uploadUrl) throw new Error("Resposta inválida do Worker.");
  const put = await fetch(meta.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
  if(!put.ok) throw new Error("Falha ao enviar ao R2 ("+put.status+").");
  return { key: meta.key, name: file.name, size: file.size, type: file.type, url: meta.publicUrl || null, remote: true, at: new Date().toISOString() };
}

async function uploadAttachment(file){
  if(!file) throw new Error("Nenhum arquivo.");
  const okTypes = ["application/pdf", "video/mp4", "video/webm", "image/png", "image/jpeg"];
  const isOk = okTypes.includes(file.type) || /\.(pdf|mp4|webm|png|jpe?g)$/i.test(file.name);
  if(!isOk) throw new Error("Tipo não permitido. Use PDF, MP4, WebM, PNG ou JPG.");
  if(file.size > 120 * 1024 * 1024) throw new Error("Arquivo acima de 120 MB.");
  if(isConfigured()){
    try{ const rec = await uploadViaWorker(file); const idx = loadIdx(); idx.unshift(rec); saveIdx(idx); return rec; }
    catch(e){ throw new Error("R2 indisponível: " + e.message + " (tentando modo local na próxima vez)."); }
  }
  // Modo LOCAL (demo): não sai do navegador
  const url = URL.createObjectURL(file);
  const rec = { key: "local-" + Date.now(), name: file.name, size: file.size, type: file.type, url, remote: false, at: new Date().toISOString() };
  const idx = loadIdx(); idx.unshift(rec); saveIdx(idx);
  return rec;
}

function listLocal(){ return loadIdx(); }

async function listAttachments(){
  if(isConfigured()){
    try{
      const c = cfg();
      const r = await fetch(c.workerUrl.replace(/\/$/, "") + "/list");
      if(r.ok){ const j = await r.json(); if(Array.isArray(j)) return j; }
    }catch(e){ /* cai para local */ }
  }
  return listLocal();
}

function storageBadge(){
  return isConfigured()
    ? '<span class="badge ok">Nuvem R2 conectada</span>'
    : '<span class="badge warn">Armazenamento local (demo)</span>';
}

window.TWStorage = { isConfigured, uploadAttachment, listAttachments, listLocal, storageBadge };
})();
