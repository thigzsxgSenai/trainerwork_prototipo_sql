/* Componentes reutilizáveis - ícones SVG e animações Lottie */
(function(){
"use strict";
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function initials(nome){ return String(nome||"?").split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase(); }

/* Ícones SVG próprios (azul SENAI / roxo ação) - nada de emoji */
const ICONS = {
 home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M9.5 20v-6h5v6"/>',
 book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5V5.5"/><path d="M8 7.5h8M8 11h8"/>',
 quiz:'<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 chart:'<path d="M4 20h16"/><rect x="6" y="12" width="3.5" height="8" rx="1"/><rect x="10.8" y="8" width="3.5" height="12" rx="1"/><rect x="15.6" y="4.5" width="3.5" height="15.5" rx="1"/>',
 trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 5H4.5A2.5 2.5 0 0 0 7 10M17 5h2.5A2.5 2.5 0 0 1 17 10"/><path d="M12 14v3M8.5 20h7M9.5 17h5"/>',
 cap:'<path d="m12 4 10 4.5L12 13 2 8.5Z"/><path d="M6.5 10.8V15c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.2"/><path d="M20 8.5V15"/>',
 cal:'<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 folder:'<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h5l2 2.5h6A2.5 2.5 0 0 1 21 9v9.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5Z"/>',
 compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
 bell:'<path d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z"/><path d="M10 19a2.2 2.2 0 0 0 4 0"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6A5.2 5.2 0 0 1 21.5 20"/>',
 building:'<rect x="4" y="3.5" width="16" height="17" rx="1.5"/><path d="M8 7.5h2M14 7.5h2M8 11h2M14 11h2M8 14.5h2M14 14.5h2M10 20.5v-3h4v3"/>',
 report:'<path d="M6 3h9l4 4v14H6Z"/><path d="M14.5 3v5h5M9 13h6M9 17h6"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
 key:'<circle cx="8" cy="12" r="4.5"/><path d="M12.5 12H21M18 12v3.5M15 12v2.5"/>',
 check:'<path d="m4.5 12.5 5 5 10-11"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
 bulb:'<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6.5 6.5 0 0 0-3.7 11.8c.8.6 1.2 1.2 1.4 2.2h4.6c.2-1 .6-1.6 1.4-2.2A6.5 6.5 0 0 0 12 3Z"/>',
 arrow:'<path d="M4 12h15M13 6l6 6-6 6"/>',
  print:'<path d="M7 8V3.5h10V8"/><rect x="4" y="8" width="16" height="9" rx="2"/><path d="M7 14.5h10v6H7Z"/>',
  caixa:'<rect x="4" y="9.5" width="16" height="9" rx="2"/><path d="M8 9.5V6h8v3.5"/><path d="M7.5 13.5h.01M11 13.5h.01M14.5 13.5h.01M7.5 16.5h9"/>',
  estoque:'<path d="M3.5 8 12 4l8.5 4v8L12 20l-8.5-4Z"/><path d="M3.5 8 12 12l8.5-4M12 12v8"/>',
  reposicao:'<path d="M3 5h2l2.4 11h11.2L21 8H7"/><circle cx="9.5" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
  adm:'<rect x="3.5" y="8" width="17" height="12" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3.5 13h17"/>',
  atendimento:'<path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="2.8" y="13.5" width="4" height="6.5" rx="2"/><rect x="17.2" y="13.5" width="4" height="6.5" rx="2"/><path d="M19.5 20v1.5H16"/>',
  video:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="m10.5 9.8 5 2.7-5 2.7Z"/>',
  send:'<path d="M20 4 10.5 13.5"/><path d="M20 4 14 20l-3.5-6.5L4 10Z"/>'
};
function sectorIconName(setor){
  const s = String(setor || "").toLowerCase();
  if(s.includes("caixa")) return "caixa";
  if(s.includes("estoque")) return "estoque";
  if(s.includes("reposi")) return "reposicao";
  if(s.includes("admin")) return "adm";
  if(s.includes("atend")) return "atendimento";
  return "building";
}
function icon(name, size){
 size = size || 20;
 const p = ICONS[name] || ICONS.book;
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+p+'</svg>';
}

const LOTTIE_FILES = {
  check:"assets/lottie/check-senai.json",
  trophy:"assets/lottie/trophy-senai.json",
  book:"assets/lottie/book-senai.json",
  learning:"assets/lottie/online-learning-flowrame.json",
  chart:"assets/lottie/chart-senai.json",
  bell:"assets/lottie/bell-senai.json",
  cap:"assets/lottie/cap-senai.json",
  empty:"assets/lottie/empty-senai.json",
  video:"assets/lottie/video-senai.json",
  forward:"assets/lottie/forward-senai.json"
};
function lottie(name, label, size, cls){
  size = size || 120;
  const src = LOTTIE_FILES[name] || LOTTIE_FILES.book;
  return '<div class="lottie-wrap'+(cls?" "+cls:"")+'" data-lottie="'+src+'" data-label="'+esc(label||name)+'" style="width:'+size+'px;height:'+size+'px" role="img" aria-label="'+esc(label||("Animação "+name))+'">'
    +'<div class="lottie-fallback" aria-hidden="true">'+icon(name==="check"?"check":name==="trophy"?"trophy":name==="chart"?"chart":name==="bell"?"bell":name==="cap"?"cap":name==="video"?"video":name==="forward"?"send":"book", Math.round(size*0.42))+'</div></div>';
}
function reducedMotion(){
 return document.body.classList.contains("reduce-motion")||(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
function mountLotties(root){
 root = root || document;
 if(reducedMotion()) return;
 const boxes = root.querySelectorAll ? root.querySelectorAll(".lottie-wrap[data-lottie]") : [];
 if(!boxes.length) return;
 function render(box){
  if(box.dataset.done) return; box.dataset.done = "1";
  const url = box.dataset.lottie;
  // lottie-web (bodymovin)
  if(window.lottie && window.lottie.loadAnimation){
   try{
    box.innerHTML = "";
    box.__twAnimation = window.lottie.loadAnimation({ container: box, renderer: "svg", loop: true, autoplay: true, path: url });
   }catch(e){ /* mantém fallback */ }
  } else {
   // tenta carregar player sob demanda uma vez
   if(!window.__lottieLoading){
    window.__lottieLoading = true;
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js";
    s.onload = ()=>{ delete window.__lottieLoading; document.querySelectorAll('.lottie-wrap[data-done]').forEach(b=>delete b.dataset.done); mountLotties(document); };
    s.onerror = ()=>{ delete window.__lottieLoading; };
    document.head.appendChild(s);
   }
  }
 }
 if("IntersectionObserver" in window){
  const io = new IntersectionObserver((es)=>{ es.forEach(e=>{ if(e.isIntersecting){ render(e.target); io.unobserve(e.target); } }); }, { rootMargin:"120px" });
  boxes.forEach(b=>io.observe(b));
 } else boxes.forEach(render);
}
function syncLottieMotion(){
 const boxes=document.querySelectorAll(".lottie-wrap[data-lottie]");
 if(reducedMotion()){
  boxes.forEach(box=>{ if(box.__twAnimation) box.__twAnimation.pause(); });
  return;
 }
 boxes.forEach(box=>{ if(box.__twAnimation) box.__twAnimation.play(); });
 mountLotties(document);
}
if(window.matchMedia){
 const motionQuery=window.matchMedia("(prefers-reduced-motion: reduce)");
 if(motionQuery.addEventListener) motionQuery.addEventListener("change",syncLottieMotion);
 else if(motionQuery.addListener) motionQuery.addListener(syncLottieMotion);
}

function progressBar(pct, cls){ return '<div class="progress '+(cls||"")+'" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso '+pct+' por cento"><i style="width:'+pct+'%"></i></div>'; }
function statusBadge(status){
 status=String(status||"").toLowerCase();
 if(status.includes("conclu")) return '<span class="badge ok">'+icon("check",13)+' Concluído</span>';
  if(status.includes("andamento")||status.includes("ativo")) return '<span class="badge info">'+lottie("forward","Em andamento",20)+' Em andamento</span>';
 if(status.includes("pendente")) return '<span class="badge warn">Pendente</span>';
 if(status.includes("reprov")) return '<span class="badge bad">Não aprovado</span>';
 if(status.includes("aprov")) return '<span class="badge ok">'+icon("check",13)+' Aprovado</span>';
 if(status.includes("bloq")) return '<span class="badge lock">'+icon("lock",13)+' Bloqueado</span>';
 if(status.includes("rascunho")) return '<span class="badge">Rascunho</span>';
 return '<span class="badge">'+esc(status||"-")+'</span>';
}
function toast(msg, type){
 const root = document.getElementById("toast-root");
 const el = document.createElement("div");
 el.className="toast"; el.setAttribute("role","status");
 const ic = type==="ok"?"check":type==="err"?"report":type==="warn"?"bell":"bulb";
 el.innerHTML='<span aria-hidden="true" style="color:#C4B5FD">'+icon(ic,18)+'</span><span>'+msg+'</span>';
 root.appendChild(el);
 setTimeout(()=>{ el.style.opacity="0"; el.style.transition=".3s"; setTimeout(()=>el.remove(),320); }, 3600);
}
function openModal(html){
 const root=document.getElementById("modal-root");
 root.innerHTML='<div class="modal-scrim" data-close="1"><div class="modal" role="dialog" aria-modal="true" aria-label="Janela">'+html+'</div></div>';
 const scrim=root.firstElementChild;
 scrim.addEventListener("click",e=>{ if(e.target.dataset.close) closeModal(); });
 document.addEventListener("keydown", escClose);
 const f=scrim.querySelector("input,select,textarea,button"); if(f) f.focus();
}
function escClose(e){ if(e.key==="Escape") closeModal(); }
function closeModal(){ document.getElementById("modal-root").innerHTML=""; document.removeEventListener("keydown", escClose); }

function emptyState(titulo, texto, acao, lottieName){
 return '<div class="empty"><div aria-hidden="true" style="display:flex;justify-content:center">'+lottie(lottieName||"empty", titulo, 110)+'</div><h3 style="margin:8px 0 4px;color:var(--text)">'+esc(titulo)+'</h3><p style="margin:0 0 12px">'+esc(texto)+'</p>'+(acao||"")+'</div>';
}
function skeletonList(n){
 let h='<div aria-hidden="true">'; for(let i=0;i<(n||3);i++) h+='<div class="skel" style="height:64px;margin:10px 0"></div>'; return h+'</div>';
}
function docIcon(tipo){
 const t=String(tipo||"").toUpperCase();
 if(t.includes("PDF")) return ['PDF','background:#FDECEC;color:#B91C1C'];
 if(t.includes("PPT")||t.includes("XLS")) return [t.slice(0,3),'background:#E7F0F9;color:#004B8D'];
 if(t.includes("MP4")||t.includes("VID")) return ['MP4','background:#F1EAFE;color:#5B21B6'];
 if(t.includes("DOC")) return ['DOC','background:#E7F0F9;color:#004B8D'];
 return [t.slice(0,3)||"ARQ",'background:#EEF1F4;color:#5B6B7C'];
}
function confirmDialog(titulo, texto, onOk, okLabel){
  notice({ title: titulo, text: texto, okLabel: okLabel || "Confirmar", cancelLabel: "Cancelar" }).then(v=>{ if(v && onOk) onOk(); });
}
/* Popup de avisos próprio - nunca usa diálogos nativos do navegador */
function notice(opts){
  opts = opts || {};
  let holder = document.querySelector(".notice-pop");
  if(!holder){ holder = document.createElement("div"); holder.className = "notice-pop"; holder.setAttribute("aria-live","polite"); document.body.appendChild(holder); }
  return new Promise((resolve)=>{
    const el = document.createElement("div");
    el.className = "notice-card"; el.setAttribute("role","alertdialog"); el.setAttribute("aria-label", opts.title || "Aviso");
    el.innerHTML = '<b>'+esc(opts.title || "Aviso")+'</b><div style="color:var(--muted);font-size:13.5px">'+esc(opts.text || "")+'</div>'
      +'<div class="row"><button class="btn btn-outline btn-sm" data-x="0">'+esc(opts.cancelLabel || "Fechar")+'</button>'
      +(opts.okLabel ? '<button class="btn btn-primary btn-sm" data-x="1">'+esc(opts.okLabel)+'</button>' : "")+'</div>';
    holder.appendChild(el);
    const done = (v)=>{ el.remove(); resolve(v); };
    el.querySelector('[data-x="0"]').onclick = ()=>done(false);
    const ok = el.querySelector('[data-x="1"]');
    if(ok) ok.onclick = ()=>done(true);
    if(!opts.okLabel) setTimeout(()=>{ if(el.isConnected) done(false); }, opts.timeout || 5200);
  });
}
function xpFor(doneCount, examList){
 const ex = (examList||[]).reduce((a,v)=>a+(v.aprovado?120:30)+(v.nota||0),0);
 return doneCount*100 + ex;
}
function levelFor(xp){ return Math.floor(xp/300)+1; }
function barChart(rows, max){
 max = max || Math.max.apply(null, rows.map(r=>r.v).concat([1]));
 return '<div role="img" aria-label="Gráfico de barras">'+rows.map(r=>'<div style="display:flex;align-items:center;gap:10px;margin:7px 0"><span style="min-width:150px;font-size:13px"><b>'+esc(r.k)+'</b></span><div class="bar" style="flex:1;margin:0"><i style="width:'+Math.round(r.v/max*100)+'%"></i></div><b style="min-width:56px;text-align:right">'+esc(r.label||r.v)+'</b></div>').join("")+'</div>';
}
function downloadCSV(name, rows){
 const q = v => '"'+String(v==null?"":v).replace(/"/g,'""')+'"';
 const csv = rows.map(r=>r.map(q).join(";")).join("\r\n");
 const blob = new Blob(["\uFEFF"+csv], {type:"text/csv;charset=utf-8"});
 const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
}
/* Caixas explicativas - linguagem simples, separada por blocos */
function explainBox(titulo, passos, extra, purple){
 return '<section class="explain-box'+(purple?" purple":"")+'" aria-label="Explicação da tela"><h2><span aria-hidden="true" style="color:var(--accent)">'+icon("bulb",20)+'</span> '+esc(titulo)+'</h2>'+
  '<ol>'+passos.map(p=>'<li>'+p+'</li>').join("")+'</ol>'+
  (extra?'<p class="mini">'+extra+'</p>':"")+'</section>';
}
function crumbs(items){
 return '<nav class="breadcrumb" aria-label="Você está aqui">'+items.map((it,i)=>{
  if(i===items.length-1) return '<span aria-current="page"><b>'+esc(it[0])+'</b></span>';
  return '<a href="'+it[1]+'">'+esc(it[0])+'</a><span aria-hidden="true">›</span>';
 }).join("")+'</nav>';
}

window.TWUI = { esc, initials, icon, sectorIconName, lottie, mountLotties, syncLottieMotion, progressBar, statusBadge, toast, notice, openModal, closeModal, emptyState, skeletonList, docIcon, confirmDialog, xpFor, levelFor, barChart, downloadCSV, explainBox, crumbs };
})();
