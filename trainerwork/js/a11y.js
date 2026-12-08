/* TRAINER WORK - Acessibilidade geral (FAB + painel + atalhos + voz) */
(function(){
"use strict";
const LS = "tw_a11y_v1";
const DEF = { fs:1, hc:false, underline:false, spacing:false, dys:false, motion:false, simple:false };

function load(){ try{ const r = localStorage.getItem(LS); if(r) return Object.assign({}, DEF, JSON.parse(r)); }catch(e){} return Object.assign({}, DEF); }
function save(s){ try{ localStorage.setItem(LS, JSON.stringify(s)); }catch(e){} }
let st = load();

function apply(){
 document.documentElement.style.setProperty("--fs-scale", st.fs);
 document.body.classList.toggle("hc", !!st.hc);
 document.body.classList.toggle("underline-links", !!st.underline);
 document.body.classList.toggle("spacing", !!st.spacing);
 document.body.classList.toggle("dys", !!st.dys);
 document.body.classList.toggle("reduce-motion", !!st.motion);
 document.body.classList.toggle("simple-mode", !!st.simple);
 if(window.TWUI&&window.TWUI.syncLottieMotion) window.TWUI.syncLottieMotion();
 document.querySelectorAll("#a11y-panel [data-a11y]").forEach(b=>{
  const k = b.dataset.a11y;
  const on = (k==="hc"&&st.hc)||(k==="underline"&&st.underline)||(k==="spacing"&&st.spacing)||(k==="dys"&&st.dys)||(k==="motion"&&st.motion)||(k==="simple"&&st.simple);
  b.classList.toggle("active", !!on);
  b.setAttribute("aria-pressed", on?"true":"false");
 });
 const fsLbl = document.getElementById("a11y-fs-lbl");
 if(fsLbl) fsLbl.textContent = Math.round(st.fs*100)+"%";
}

function speakMain(){
 try{
  speechSynthesis.cancel();
  const main = document.getElementById("app-main");
  const txt = main ? main.innerText.slice(0, 1200) : document.title;
  const u = new SpeechSynthesisUtterance(txt);
  u.lang = "pt-BR"; u.rate = 1;
  speechSynthesis.speak(u);
  if(window.TWUI) window.TWUI.toast("Lendo o conteúdo em voz alta. Toque de novo para parar.", "ok");
 }catch(e){ if(window.TWUI) window.TWUI.toast("Leitura por voz não suportada neste navegador.", "warn"); }
}
function stopSpeak(){ try{ speechSynthesis.cancel(); }catch(e){} }

function build(){
 if(document.getElementById("a11y-fab")) return;
 const fab = document.createElement("button");
 fab.id = "a11y-fab";
 fab.setAttribute("aria-haspopup","dialog");
 fab.setAttribute("aria-expanded","false");
 fab.setAttribute("aria-label","Abrir opções de acessibilidade");
  fab.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2.2"/><path d="M4 9.5h16M12 9.5v5m0 0-3.5 7m3.5-7 3.5 7"/></svg> Acessibilidade';
 const panel = document.createElement("div");
 panel.id = "a11y-panel";
 panel.setAttribute("role","dialog");
 panel.setAttribute("aria-label","Opções de acessibilidade");
 panel.hidden = true;
  panel.innerHTML =
   '<h3>Acessibilidade - deixe do seu jeito</h3>'+
   '<small>Tudo fica salvo neste computador. Use sem medo.</small>'+
   '<div class="row" role="group" aria-label="Tamanho da letra">'+
    '<button class="a11y-btn" id="a11y-dec">A- menor</button>'+
    '<button class="a11y-btn" id="a11y-inc">A+ maior</button>'+
    '<button class="a11y-btn" id="a11y-reset">A restaurar <span id="a11y-fs-lbl">100%</span></button>'+
   '</div>'+
   '<div class="row" role="group" aria-label="Modos visuais">'+
    '<button class="a11y-btn" data-a11y="hc">Alto contraste</button>'+
    '<button class="a11y-btn" data-a11y="underline">Sublinhar links</button>'+
   '</div>'+
   '<div class="row" role="group" aria-label="Leitura">'+
    '<button class="a11y-btn" data-a11y="spacing">Mais espaço</button>'+
    '<button class="a11y-btn" data-a11y="dys">Fonte legível</button>'+
   '</div>'+
   '<div class="row" role="group" aria-label="Movimento e simplicidade">'+
    '<button class="a11y-btn" data-a11y="motion">Sem animação</button>'+
    '<button class="a11y-btn" data-a11y="simple">Modo simples</button>'+
   '</div>'+
   '<div class="row">'+
    '<button class="a11y-btn" id="a11y-speak">Ouvir tela</button>'+
    '<button class="a11y-btn" id="a11y-stop">Parar voz</button>'+
   '</div>'+
   '<div class="row">'+
    '<button class="a11y-btn" id="a11y-theme">Tema claro/escuro</button>'+
   '</div>'+
  '<small>Teclado: <b>Alt+A</b> abre aqui · <b>Tab</b> navega · <b>Esc</b> fecha. Dúvida? Toque em “Ouvir tela”.</small>';
 document.body.appendChild(fab);
 document.body.appendChild(panel);

 fab.onclick = ()=>{
  const open = panel.hidden;
  panel.hidden = !open;
  fab.setAttribute("aria-expanded", open?"true":"false");
  if(open){ const f = panel.querySelector("button"); if(f) f.focus(); }
 };
 document.addEventListener("keydown", (e)=>{
  if(e.altKey && (e.key==="a"||e.key==="A")){ e.preventDefault(); fab.click(); }
  if(e.key==="Escape" && !panel.hidden){ panel.hidden = true; fab.setAttribute("aria-expanded","false"); fab.focus(); stopSpeak(); }
 });
 panel.querySelector("#a11y-inc").onclick = ()=>{ st.fs = Math.min(1.5, +(st.fs+0.1).toFixed(2)); save(st); apply(); };
 panel.querySelector("#a11y-dec").onclick = ()=>{ st.fs = Math.max(0.85, +(st.fs-0.1).toFixed(2)); save(st); apply(); };
 panel.querySelector("#a11y-reset").onclick = ()=>{ st.fs = 1; save(st); apply(); };
 panel.querySelectorAll("[data-a11y]").forEach(b=>{
  b.onclick = ()=>{ const k=b.dataset.a11y; st[k]=!st[k]; save(st); apply(); };
 });
  panel.querySelector("#a11y-speak").onclick = speakMain;
  panel.querySelector("#a11y-stop").onclick = stopSpeak;
  panel.querySelector("#a11y-theme").onclick = ()=>{ if(window.TWTheme) window.TWTheme.toggle(); };
 apply();
}

document.addEventListener("DOMContentLoaded", build);
window.TWA11y = { get:()=>st, apply };
})();
