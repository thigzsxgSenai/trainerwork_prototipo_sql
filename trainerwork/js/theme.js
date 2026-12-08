/* Trainer Work - Tema claro/escuro (escuro = chumbo, sem preto absoluto) */
(function(){
"use strict";
const LS = "tw_theme";
function current(){ try{ return localStorage.getItem(LS) === "dark" ? "dark" : "light"; }catch(e){ return "light"; } }
function apply(t){
  document.body.classList.toggle("dark", t === "dark");
  try{ localStorage.setItem(LS, t); }catch(e){}
  document.querySelectorAll("[data-theme-toggle]").forEach(b=>{
    const dark = t === "dark";
    b.setAttribute("aria-pressed", dark ? "true" : "false");
    b.innerHTML = dark
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/></svg> Tema claro'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13.5A8 8 0 0 1 10.5 4 8 8 0 1 0 20 13.5Z"/></svg> Tema escuro';
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute("content", t === "dark" ? "#141A28" : "#004B8D");
}
function toggle(){
  const next = current() === "dark" ? "light" : "dark";
  apply(next);
  if(window.TWUI) window.TWUI.toast(next === "dark" ? "Tema escuro ativado (chumbo, sem preto absoluto)." : "Tema claro ativado.", "ok");
  return next;
}
document.addEventListener("DOMContentLoaded", ()=>{ apply(current()); });
window.TWTheme = { current, apply, toggle };
})();
