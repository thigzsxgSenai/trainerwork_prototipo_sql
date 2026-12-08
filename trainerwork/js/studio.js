/* Trainer Work - Estúdio de animações (criador de Lotties da empresa).
 * Gera variações próprias nas cores escolhidas, ajusta velocidade e exporta
 * o JSON pronto para assets/lottie/. Sem nada genérico: tudo parametrizado. */
(function(){
"use strict";

const BASES = [
  ["check", "Selo de conclusão"],
  ["trophy", "Troféu"],
  ["book", "Livro"],
  ["chart", "Gráfico"],
  ["bell", "Sino de aviso"],
  ["cap", "Formatura"],
  ["empty", "Caixa"],
  ["video", "Player de vídeo"],
  ["forward", "Encaminhamento"]
];
const FILES = {
  check: "assets/lottie/check-senai.json", trophy: "assets/lottie/trophy-senai.json",
  book: "assets/lottie/book-senai.json", chart: "assets/lottie/chart-senai.json",
  bell: "assets/lottie/bell-senai.json", cap: "assets/lottie/cap-senai.json",
  empty: "assets/lottie/empty-senai.json", video: "assets/lottie/video-senai.json",
  forward: "assets/lottie/forward-senai.json"
};
const PAL = { blue: [[0, .294, .553], [0, .361, .663]], purple: [[.427, .157, .851]], light: [[.905, .941, .976]] };

function hexRgb(h){
  h = String(h || "").replace("#", "");
  if(h.length === 3) h = h.split("").map((c)=>c + c).join("");
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function close(a, b){ return Math.abs(a[0]-b[0]) < .03 && Math.abs(a[1]-b[1]) < .03 && Math.abs(a[2]-b[2]) < .03; }

function recolor(json, c1, c2, c3){
  const A = hexRgb(c1), B = hexRgb(c2), C = hexRgb(c3);
  (function walk(o){
    if(Array.isArray(o)){
      if(o.length === 4 && o.every((x)=>typeof x === "number") && o.every((x)=>x >= 0 && x <= 1)){
        const rgb = [o[0], o[1], o[2]];
        if(PAL.blue.some((p)=>close(rgb, p))) { o[0]=A[0]; o[1]=A[1]; o[2]=A[2]; }
        else if(PAL.purple.some((p)=>close(rgb, p))) { o[0]=B[0]; o[1]=B[1]; o[2]=B[2]; }
        else if(PAL.light.some((p)=>close(rgb, p))) { o[0]=C[0]; o[1]=C[1]; o[2]=C[2]; }
        return;
      }
      o.forEach(walk); return;
    }
    if(o && typeof o === "object") Object.keys(o).forEach((k)=>walk(o[k]));
  })(json);
  return json;
}

function retime(json, speed){
  speed = Math.min(2, Math.max(.5, Number(speed) || 1));
  if(speed === 1) return json;
  (function walk(o){
    if(Array.isArray(o)){
      if(o.length && o.every((it)=>it && typeof it === "object" && typeof it.t === "number" && "s" in it)){
        o.forEach((kf)=>{ kf.t = Math.max(0, Math.round(kf.t / speed)); });
        return;
      }
      o.forEach(walk); return;
    }
    if(o && typeof o === "object") Object.keys(o).forEach((k)=>walk(o[k]));
  })(json);
  if(typeof json.op === "number") json.op = Math.max(1, Math.round(json.op / speed));
  return json;
}

let cache = {};
async function loadBase(name){
  if(cache[name]) return JSON.parse(JSON.stringify(cache[name]));
  const r = await fetch(FILES[name]);
  if(!r.ok) throw new Error("Base não encontrada (" + r.status + ").");
  const j = await r.json();
  cache[name] = j;
  return JSON.parse(JSON.stringify(j));
}

function ensureLib(cb){
  if(window.lottie && window.lottie.loadAnimation) return cb();
  const s = document.createElement("script");
  s.src = "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js";
  s.onload = cb; s.onerror = ()=>cb(new Error("offline"));
  document.head.appendChild(s);
}

function mount(rootId){
  const root = document.getElementById(rootId);
  if(!root) return;
  root.innerHTML =
   '<div class="card"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div><h3 style="margin:0">Estúdio de animações</h3><p class="muted" style="margin:4px 0 0">Crie variações nas cores da empresa, ajuste a velocidade e baixe o JSON pronto.</p></div></div>'+
   '<div class="grid c2" style="margin-top:12px"><div>'+
   '<label class="lbl" for="st-base">1) Animação base</label><select class="input" id="st-base">' + BASES.map((b)=>'<option value="'+b[0]+'">'+b[1]+'</option>').join("") + '</select>'+
   '<div class="form-row" style="grid-template-columns:1fr 1fr 1fr;margin-top:10px">'+
   '<div><label class="lbl" for="st-c1">2) Cor principal</label><input type="color" id="st-c1" value="#004B8D" style="width:100%;height:44px;border:1px solid var(--border);border-radius:10px;background:#fff"></div>'+
   '<div><label class="lbl" for="st-c2">3) Cor de ação</label><input type="color" id="st-c2" value="#6D28D9" style="width:100%;height:44px;border:1px solid var(--border);border-radius:10px;background:#fff"></div>'+
   '<div><label class="lbl" for="st-c3">4) Tom claro</label><input type="color" id="st-c3" value="#E7F0F9" style="width:100%;height:44px;border:1px solid var(--border);border-radius:10px;background:#fff"></div></div>'+
   '<div class="form-row" style="grid-template-columns:1fr 1fr;margin-top:10px"><div><label class="lbl" for="st-speed">5) Velocidade (<span id="st-speed-lbl">1x</span>)</label><input type="range" id="st-speed" min="0.5" max="2" step="0.25" value="1" style="width:100%"></div>'+
   '<div><label class="lbl" for="st-name">6) Nome do arquivo</label><input class="input" id="st-name" value="minha-animacao"></div></div>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn btn-outline btn-sm" id="st-prev">Gerar prévia</button><button class="btn btn-primary btn-sm" id="st-dl">Baixar JSON</button><button class="btn btn-outline btn-sm" id="st-copy">Copiar código de uso</button></div>'+
   '<div style="margin-top:10px"><label class="lbl" for="st-up">Ou suba um JSON base (.json)</label><input type="file" id="st-up" accept=".json,application/json"></div>'+
   '<div id="st-msg" style="margin-top:10px"></div></div>'+
   '<div><div class="card" style="background:var(--surface-2)"><h3 style="margin-top:0">Prévia</h3><div id="st-preview" style="display:grid;place-items:center;min-height:220px"></div><small class="muted">Salve em <b>assets/lottie/</b> e use com o nome do arquivo.</small></div></div></div></div>';

  let current = null, currentName = "minha-animacao";
  const msg = (t, ok)=>{ document.getElementById("st-msg").innerHTML = t ? '<div class="alert '+(ok?"ok":"warn")+'">'+t+'</div>' : ""; };
  document.getElementById("st-speed").oninput = (e)=>{ document.getElementById("st-speed-lbl").textContent = e.target.value + "x"; };
  document.getElementById("st-up").onchange = (e)=>{
    const f = e.target.files && e.target.files[0]; if(!f) return;
    const rd = new FileReader();
    rd.onload = ()=>{ try{ const j = JSON.parse(rd.result); if(!j.layers) throw new Error("formato"); cache["__up__"] = j; const sel = document.getElementById("st-base"); const o = document.createElement("option"); o.value = "__up__"; o.textContent = "Arquivo enviado: " + f.name; sel.appendChild(o); sel.value = "__up__"; msg("Base carregada: " + f.name, true); }catch(err){ msg("JSON inválido."); } };
    rd.readAsText(f);
  };
  async function build(preview){
    const name = document.getElementById("st-base").value;
    const c1 = document.getElementById("st-c1").value, c2 = document.getElementById("st-c2").value, c3 = document.getElementById("st-c3").value;
    const sp = document.getElementById("st-speed").value;
    currentName = (document.getElementById("st-name").value.trim() || "minha-animacao").replace(/[^a-z0-9-_]/gi, "-").toLowerCase();
    try{
      msg("Gerando...");
      let j = await loadBase(name);
      recolor(j, c1, c2, c3); retime(j, Number(sp));
      j.nm = currentName;
      current = j;
      if(preview){
        const box = document.getElementById("st-preview");
        box.innerHTML = "";
        ensureLib(()=>{
          try{ window.lottie.loadAnimation({ container: box, renderer: "svg", loop: true, autoplay: true, animationData: JSON.parse(JSON.stringify(current)) }); }
          catch(e){ box.innerHTML = '<p class="muted">Prévia indisponível offline.</p>'; }
        });
      }
      msg("Pronto: <b>" + currentName + ".json</b> (" + j.layers.length + " camadas, " + Math.round(JSON.stringify(j).length/1024) + " KB).", true);
    }catch(e){ msg("Falha: " + String(e.message || e)); }
  }
  document.getElementById("st-prev").onclick = ()=>build(true);
  document.getElementById("st-dl").onclick = async ()=>{
    await build(false);
    if(!current) return;
    const blob = new Blob([JSON.stringify(current)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = currentName + ".json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  };
  document.getElementById("st-copy").onclick = async ()=>{
    const code = '<div class="lottie-wrap" data-lottie="assets/lottie/' + (currentName || "minha-animacao") + '.json" style="width:120px;height:120px" role="img" aria-label="Animação"></div>';
    try{ await navigator.clipboard.writeText(code); msg("Código copiado.", true); }
    catch(e){ msg("Copie manualmente: " + code); }
  };
  build(true);
}

window.TWStudio = { mount };
})();
