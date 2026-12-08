/* TRAINER WORK - Router + Shell (hash SPA) - SENAI, sem emojis */
(function(){
"use strict";
const { esc, toast, icon, mountLotties, openModal, closeModal } = window.TWUI;

const PUB = ["#/", "#/login", "#/login-demo"];

function parseHash(){
 const h = location.hash || "#/";
 const [pathQ] = h.split("?");
 const parts = pathQ.replace(/^#\//,"").split("/").filter(Boolean);
 const q = {};
 if(h.includes("?")) h.split("?")[1].split("&").forEach(kv=>{ const [k,v]=kv.split("="); q[decodeURIComponent(k)]=decodeURIComponent(v||""); });
 return { parts, q, raw:h };
}

function navFor(user){
 if(!user){
  const items=[{ href:"que", label:"", hide:true },{ href:"#/login", icon:"key", label:"Entrar" }];
  if(window.TWStore.backend&&window.TWStore.backend.demoMode) items.push({ href:"#/login-demo", icon:"eye", label:"Demo" });
  return items;
 }
 if(user.perfil==="funcionario") return [
  { href:"#/dashboard", icon:"home", label:"Início" },
  { href:"#/treinamentos", icon:"book", label:"Treinamentos" },
  { href:"#/avaliacoes", icon:"quiz", label:"Avaliações" },
  { href:"#/progresso", icon:"chart", label:"Progresso" },
  { href:"#/ranking", icon:"trophy", label:"Ranking" },
  { href:"#/certificado", icon:"cap", label:"Certificado" },
  { href:"#/cronograma", icon:"cal", label:"Cronograma" },
  { href:"#/arquivos", icon:"folder", label:"Arquivos" },
  { href:"#/encaminhamento", icon:"compass", label:"Encaminhamento" },
  { href:"#/notificacoes", icon:"bell", label:"Avisos" }
 ];
 if(user.perfil==="supervisor") return [
  { href:"#/supervisor", icon:"chart", label:"Dashboard" },
  { href:"#/supervisor/funcionarios", icon:"users", label:"Funcionários" },
  { href:"#/supervisor/treinamentos", icon:"book", label:"Treinamentos" },
  { href:"#/supervisor/setores", icon:"building", label:"Setores" },
  { href:"#/supervisor/cronograma", icon:"cal", label:"Cronograma" },
  { href:"#/supervisor/arquivos", icon:"folder", label:"Arquivos" },
  { href:"#/supervisor/relatorios", icon:"report", label:"Relatórios" },
  { href:"#/dashboard", icon:"eye", label:"Ver como funcionário" }
 ];
 return [
  { href:"#/admin", icon:"gear", label:"Administração" },
  { href:"#/supervisor", icon:"chart", label:"Supervisor" },
  { href:"#/supervisor/relatorios", icon:"report", label:"Relatórios" },
  { href:"#/dashboard", icon:"eye", label:"Ver como funcionário" }
 ];
}

function renderShell(user, notifCount, current){
 const side=document.getElementById("app-sidebar");
 const header=document.getElementById("app-header");
 const mobile=document.getElementById("app-mobilebar");
 const source=window.TWStore.backend||{};
 const dataBadge='<span class="badge data-mode-badge '+(source.demoMode?"warn":"ok")+'">'+(source.demoMode?"SQLite · dados fictícios":"SQLite · conectado")+'</span>';
 const isPublic = !user;
 if(isPublic){
  side.style.display="none"; mobile.style.display="none";
  document.querySelector(".app-body").style.marginLeft="0";
    header.innerHTML='<a href="#/" style="display:flex;align-items:center;gap:10px;text-decoration:none"><img src="assets/img/marca-icone.png" alt="Trainer Work" width="40" height="40" style="border-radius:12px;background:#fff;border:1px solid var(--border)"><span><b style="color:var(--text)">TRAINER WORK</b><br><small class="muted">Plataforma de treinamento corporativo</small></span></a><div class="header-spacer"></div>'+dataBadge+'<a class="btn btn-outline btn-sm" href="#/">Início</a> <a class="btn btn-primary btn-sm" href="#/login">Entrar</a>';
  return;
 }
 side.style.display=""; mobile.style.display="";
 document.querySelector(".app-body").style.marginLeft="";
 const nav=navFor(user);
 const roleLbl = user.perfil==="funcionario"?"Funcionário":user.perfil==="supervisor"?"Supervisor":"RH · Admin";
  side.innerHTML='<div class="brand"><img src="assets/img/marca-icone.png" alt="Trainer Work" width="40" height="40" style="border-radius:12px;background:#fff;flex:none"><div><strong>TRAINER WORK</strong><small>SENAI · NOVAVIDA</small></div></div>'+
  '<div class="side-section">Menu · '+esc(roleLbl)+'</div><nav class="side-nav" aria-label="Principal">'+
  nav.map(n=>'<a class="side-link '+(current===n.href||(n.href!=="#/"&&current.startsWith(n.href))?"active":"")+'" href="'+n.href+'"><span class="ico" aria-hidden="true">'+icon(n.icon,19)+'</span>'+esc(n.label)+'</a>').join("")+'</nav>'+
  '<div class="side-footer"><div class="user-chip"><span class="avatar" aria-hidden="true">'+esc(user.avatarInitials)+'</span><span style="flex:1"><b style="color:#fff">'+esc(user.nome)+'</b><br>'+esc(user.email)+'</span></div><div style="display:flex;gap:8px"><a class="btn btn-sm" style="flex:1;background:#fff;color:var(--primary)" href="#/notificacoes"><span aria-hidden="true" style="display:inline-flex;vertical-align:-3px">'+icon("bell",15)+'</span> Avisos</a><button class="btn btn-sm" id="btn-logout" style="background:transparent;border:1px solid rgba(255,255,255,.3);color:#fff">Sair</button></div><div style="margin-top:8px">Perfil: <b style="color:#fff">'+esc(roleLbl)+'</b></div></div>';
 const lo=document.getElementById("btn-logout");
 if(lo) lo.onclick=async()=>{ await window.TWApi.logout(); await window.TWStore.refreshSession(); location.hash="#/"; };

  header.innerHTML='<button class="hamb" id="btn-hamb" aria-label="Abrir menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div><div class="header-title" id="hdr-title">Trainer Work</div><div class="header-sub">Organizar · Padronizar · Treinar · Avaliar · Acompanhar · Encaminhar</div></div><div class="header-spacer"></div><div class="header-actions">'+dataBadge+'<span class="role-badge">'+esc(roleLbl)+'</span><button class="theme-btn" data-theme-toggle aria-label="Alternar tema claro e escuro">Tema escuro</button><button class="notif-btn" id="hdr-notif" aria-label="Notificações">'+icon("bell",19)+(notifCount?'<span class="dot">'+notifCount+'</span>':"")+'</button><button class="profile-btn" id="hdr-prof"><span class="avatar">'+esc(user.avatarInitials)+'</span><span style="font-size:13px"><b>'+esc(user.nome.split(" ")[0])+'</b></span></button></div>';
  document.getElementById("btn-hamb").onclick=()=>{ document.body.classList.add("drawer-open"); document.getElementById("drawer-scrim").hidden=false; document.getElementById("app-sidebar").setAttribute("aria-hidden","false"); };
  document.getElementById("hdr-notif").onclick=()=>{ location.hash="#/notificacoes"; };
  document.getElementById("hdr-prof").onclick=()=>{
   openModal('<div class="modal-h"><h3 style="margin:0">Minha conta</h3></div><div class="modal-b"><p class="muted">Logado como <b>'+esc(user.nome)+'</b> · '+esc(roleLbl)+'</p><h4>Alterar senha</h4><label class="lbl" for="pw-current">Senha atual</label><input class="input" id="pw-current" type="password" autocomplete="current-password"><label class="lbl" for="pw-next" style="margin-top:10px">Nova senha (mínimo 12 caracteres)</label><input class="input" id="pw-next" type="password" minlength="12" autocomplete="new-password"><label class="lbl" for="pw-confirm" style="margin-top:10px">Confirmar nova senha</label><input class="input" id="pw-confirm" type="password" minlength="12" autocomplete="new-password"></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Fechar</button><button class="btn btn-primary" id="pw-save">Atualizar senha</button></div>');
   document.getElementById("pw-save").onclick=async()=>{
    const currentPassword=document.getElementById("pw-current").value;
    const newPassword=document.getElementById("pw-next").value;
    const confirmation=document.getElementById("pw-confirm").value;
    if(newPassword!==confirmation){ toast("A confirmação da senha não confere.","warn"); return; }
    try{
     await window.TWApi.changePassword(currentPassword,newPassword);
     closeModal();
     toast("Senha atualizada. As outras sessões foram encerradas.","ok");
    }catch(error){ toast(error.message,"err"); }
   };
  };
  document.querySelectorAll("[data-theme-toggle]").forEach(b=>{ b.onclick=()=>{ if(window.TWTheme) window.TWTheme.toggle(); }; });
  if(window.TWTheme) window.TWTheme.apply(window.TWTheme.current());

 const mItems = nav.slice(0,5);
 mobile.innerHTML=mItems.map(n=>'<a href="'+n.href+'" class="'+(current===n.href||current.startsWith(n.href)?"active":"")+'"><span class="m-ico" aria-hidden="true">'+icon(n.icon,20)+'</span>'+esc(n.label)+'</a>').join("");
 if(window.TWUI && window.TWUI.mountLotties) window.TWUI.mountLotties(document);
}

async function guard(perfil){
 const u=window.TWStore.user;
 if(!u){ location.hash="#/login"; return null; }
 if(perfil==="func" && u.perfil!=="funcionario" && u.perfil!=="supervisor" && u.perfil!=="admin"){ toast("Acesso restrito.","warn"); location.hash="#/dashboard"; return null; }
 if(perfil==="sup" && !(u.perfil==="supervisor"||u.perfil==="admin")){ toast("Área do supervisor.","warn"); location.hash="#/dashboard"; return null; }
 if(perfil==="admin" && u.perfil!=="admin"){ toast("Área do RH/Admin.","warn"); location.hash="#/supervisor"; return null; }
 return u;
}

async function route(){
 document.body.classList.remove("drawer-open");
 const sc=document.getElementById("drawer-scrim"); if(sc) sc.hidden=true;
 const main=document.getElementById("app-main");
 try{
  await window.TWStore.refreshSession();
  window.TWStore.backend=await window.TWApi.getStatus();
 }
 catch(err){
  console.error("[App] não foi possível iniciar a sessão",err);
  renderShell(null,0,"#/");
  main.innerHTML='<div class="alert bad" role="alert"><b>Não foi possível conectar ao Trainer Work.</b><p>'+esc(err.message)+'</p><p>Inicie o servidor local com <code>npm start</code> e recarregue esta página.</p><button class="btn btn-outline" onclick="location.reload()">Tentar novamente</button></div>';
  return;
 }
 const user=window.TWStore.user;
 const { parts, q, raw } = parseHash();
 const path = "#/"+parts.join("/");
 let notifs=[];
 try{ if(user) notifs=(await window.TWApi.listNotifications()).filter(n=>!n.lida); }
 catch(e){ console.error("[App] notificações indisponíveis",e); toast("Não foi possível atualizar o contador de avisos.","warn"); }
 renderShell(user, notifs.length, path==="#/"?"#/dashboard":path);

 const hdrT=document.getElementById("hdr-title");
 window.scrollTo(0,0);
 try{
  // públicas
  if(parts.length===0){ main.innerHTML=window.TWViewsPublic.landing(); if(hdrT)hdrT.textContent="Trainer Work"; if(user){} return; }
  if(parts[0]==="login-demo"){
   if(!window.TWStore.backend.demoMode){ toast("A demonstração está desativada neste ambiente.","warn"); location.hash="#/login"; return; }
   await window.TWApi.login("joao@novavida.com","123"); await window.TWStore.refreshSession();
   location.hash="#/dashboard"; return;
  }
  if(parts[0]==="login"){ if(user){ location.hash = user.perfil==="funcionario"?"#/dashboard":user.perfil==="supervisor"?"#/supervisor":"#/admin"; return; } main.innerHTML=window.TWViewsPublic.login(); window.TWViewsPublic.mountLogin(); return; }

  // funcionário+
  if(parts[0]==="dashboard"){ const u=await guard("func"); if(!u)return; if(u.perfil!=="funcionario"){ main.innerHTML='<div class="alert info">Você está como <b>'+esc(u.perfil)+'</b>. <a href="#/supervisor">Ir ao painel</a>'+(window.TWStore.backend.demoMode?' ou <a href="#/login-demo">ver demo de funcionário</a>':"")+'</div>'+await window.TWViewsFunc.dashboard(); } else main.innerHTML=await window.TWViewsFunc.dashboard(); if(hdrT)hdrT.textContent="Dashboard do funcionário"; return; }
  if(parts[0]==="treinamentos"&&parts.length===1){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.trainingsList(); return; }
  if(parts[0]==="treinamentos"&&parts.length===2){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.trainingDetail(parts[1]); return; }
  if(parts[0]==="treinamentos"&&parts.length===4&&parts[2]==="etapa"){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.stepDetail(parts[1],parts[3]); window.TWViewsFunc.mountStep(parts[1],parts[3]); return; }
  if(parts[0]==="avaliacoes"&&parts.length===1){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsAv.list(); return; }
  if(parts[0]==="avaliacoes"&&parts.length===2){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsAv.run(parts[1],q); await window.TWViewsAv.mountRun(parts[1]); return; }
  if(parts[0]==="progresso"){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.progressPage(); return; }
  if(parts[0]==="ranking"){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.rankingPage(); return; }
  if(parts[0]==="certificado"){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.certificatePage(); return; }
  if(parts[0]==="encaminhamento"){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.forwardingPage(); return; }
  if(parts[0]==="arquivos"){ if(!await guard("func"))return; if(window.TWStore.user.perfil!=="funcionario"){ main.innerHTML=await window.TWViewsSup.supFiles(); window.TWViewsFunc.mountFiles(); } else { main.innerHTML=await window.TWViewsFunc.filesPage(); window.TWViewsFunc.mountFiles(); } return; }
  if(parts[0]==="notificacoes"){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.notifPage(); window.TWViewsFunc.mountNotif(); return; }
  if(parts[0]==="cronograma"){ if(!await guard("func"))return; main.innerHTML=await window.TWViewsFunc.schedulePage(); return; }

  // supervisor
  if(parts[0]==="supervisor"&&parts.length===1){ const u=await guard("sup"); if(!u)return; main.innerHTML=await window.TWViewsSup.overview(); window.TWViewsSup.mountOverview(); if(hdrT)hdrT.textContent="Painel do supervisor"; return; }
  if(parts[0]==="supervisor"&&parts[1]==="funcionarios"&&parts.length===2){ if(!await guard("sup"))return; main.innerHTML=await window.TWViewsSup.funcList(); window.TWViewsSup.mountOverview(); return; }
  if(parts[0]==="supervisor"&&parts[1]==="funcionarios"&&parts.length===3){ if(!await guard("sup"))return; main.innerHTML=await window.TWViewsSup.funcDetail(parts[2]); window.TWViewsSup.mountFuncDetail(parts[2]); return; }
  if(parts[0]==="supervisor"&&parts[1]==="treinamentos"){ if(!await guard("sup"))return; main.innerHTML=await window.TWViewsSup.supTrainings(); return; }
  if(parts[0]==="supervisor"&&parts[1]==="setores"){ if(!await guard("sup"))return; main.innerHTML=await window.TWViewsSup.supSectors(); return; }
  if(parts[0]==="supervisor"&&parts[1]==="arquivos"){ if(!await guard("sup"))return; main.innerHTML=await window.TWViewsSup.supFiles(); window.TWViewsFunc.mountFiles(); return; }
  if(parts[0]==="supervisor"&&parts[1]==="cronograma"){ if(!await guard("sup"))return; main.innerHTML=await window.TWViewsSup.supSchedule(); window.TWViewsSup.mountSchedule(); return; }
  if(parts[0]==="supervisor"&&parts[1]==="relatorios"){ if(!await guard("sup"))return; main.innerHTML=await window.TWViewsSup.supReports(); if(window.TWViewsSup.mountReports) window.TWViewsSup.mountReports(); return; }

  if(parts[0]==="admin"){ if(!await guard("admin"))return; main.innerHTML=await window.TWViewsAdmin.panel(); window.TWViewsAdmin.mount(); return; }

  main.innerHTML='<div class="empty">'+window.TWUI.lottie("empty","Página não encontrada",110)+'<h3>Página não encontrada</h3><p>O endereço '+esc(path)+' não existe neste protótipo.</p><a class="btn btn-primary" href="#/">Voltar ao início</a></div>';
 }catch(err){
  console.error(err);
  main.innerHTML='<div class="alert bad"><b>Erro ao carregar.</b> '+esc(err.message)+'</div><button class="btn btn-outline" onclick="location.reload()">Recarregar</button>';
 }
 const mt=document.querySelector("#app-main h1"); if(mt&&hdrT) hdrT.textContent=mt.textContent.slice(0,60);
 if(window.TWUI && window.TWUI.mountLotties) window.TWUI.mountLotties(main);
}

window.addEventListener("hashchange", route);
document.addEventListener("DOMContentLoaded", ()=>{
  document.getElementById("drawer-scrim").addEventListener("click",()=>{ document.body.classList.remove("drawer-open"); document.getElementById("drawer-scrim").hidden=true; });
  if(!location.hash) location.hash="#/";
  route();
  // Auto-monta Lotties a cada troca de tela (cobre early-returns)
  const main = document.getElementById("app-main");
  if("MutationObserver" in window && main){
    const io = new MutationObserver(()=>{ if(window.TWUI && window.TWUI.mountLotties) window.TWUI.mountLotties(main); });
    io.observe(main, { childList:true, subtree:true });
  }
});
})();
