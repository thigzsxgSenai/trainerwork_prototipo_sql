/* Painel ADMIN / RH */
(function(){
"use strict";
const { esc, toast, openModal, closeModal, statusBadge, progressBar , icon, lottie, explainBox, crumbs } = window.TWUI;

async function panel(){
  const api=window.TWApi;
  const users=await api.listUsers();
  const sectors=await api.listSectors();
  const trainings=await api.listTrainings();
  const config=await api.getAdminConfig();
  const employees=users.filter(u=>u.perfil==="funcionario");
  const activeTrainings=trainings.filter(t=>t.status==="ativo").length;
  return crumbs([["Supervisor","#/supervisor"],["Administração","#/admin"]]) +
  explainBox("RH / Admin - mexa sem medo", [
    "<b>Aba 1 Pessoas:</b> veja todos e crie novos.",
    "<b>Aba 2 Treinamentos:</b> crie rascunhos.",
    "<b>Aba 3 Setores + 4 Permissões:</b> organize e entenda quem pode o quê.",
    "<b>Restaurar demo:</b> volta tudo ao original."
  ], "Tudo em abas separadas.") +
  '<div class="page-head"><div><h1>Administração · RH</h1><p>Cadastros, trilhas, permissões e visão global. Dados persistidos no servidor.</p></div><div class="sp"></div>'+(config.demoMode?'<button class="btn btn-outline btn-sm" id="btn-reset">Restaurar demo</button>':'<span class="badge info">Banco da empresa</span>')+'</div>'+
  '<div class="grid kpi"><div class="kpi-card"><div class="kpi-ico">'+icon("users",22)+'</div><div><b>'+employees.length+'</b><span>Contas de funcionários</span></div></div><div class="kpi-card"><div class="kpi-ico">'+icon("book",22)+'</div><div><b>'+trainings.length+'</b><span>Trilhas cadastradas · '+activeTrainings+' ativas</span></div></div><div class="kpi-card"><div class="kpi-ico">'+icon("building",22)+'</div><div><b>'+sectors.length+'</b><span>Setores cadastrados</span></div></div><div class="kpi-card"><div class="kpi-ico purple">'+icon("gear",22)+'</div><div><b>'+users.filter(u=>u.perfil==="supervisor"||u.perfil==="admin").length+'</b><span>Contas de gestão</span></div></div></div>'+
  '<div class="tabs" role="tablist"><button class="tab active" data-tab="t-users">Funcionários ('+users.length+')</button><button class="tab" data-tab="t-train">Treinamentos ('+trainings.length+')</button><button class="tab" data-tab="t-sec">Setores ('+sectors.length+')</button><button class="tab" data-tab="t-perm">Permissões</button><button class="tab" data-tab="t-studio">Animações</button></div>'+
 '<div id="tab-users"><div class="card"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><h3 style="margin:0">Pessoas</h3><div style="flex:1"></div><label class="sr-only" for="admin-user-search">Buscar por nome, e-mail, cargo ou setor</label><input class="input" id="admin-user-search" aria-label="Buscar por nome, e-mail, cargo ou setor" placeholder="Buscar pessoa…" style="max-width:280px"><button class="btn btn-primary btn-sm" id="btn-new-user">+ Nova conta</button></div>'+
 '<div class="table-wrap tbl-mobile"><table class="tbl"><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Setor</th></tr></thead><tbody id="admin-user-rows">'+
 (users.length?users.map(u=>{const sector=(sectors.find(s=>s.id===u.setorId)||{}).nome||"-";return '<tr data-search="'+esc((u.nome+" "+u.email+" "+(u.cargo||"")+" "+sector).toLowerCase())+'"><td><b>'+esc(u.nome)+'</b><br><small class="muted">'+esc(u.cargo||"")+'</small></td><td>'+esc(u.email)+'</td><td>'+esc(u.perfil)+'</td><td>'+esc(sector)+'</td></tr>';}).join(""):'<tr><td colspan="4"><div class="empty">Nenhuma conta cadastrada.</div></td></tr>')+'</tbody></table></div></div></div>'+
 '<p id="admin-search-empty" class="empty" hidden>Nenhuma pessoa encontrada com esse termo.</p>'+
 '<div id="tab-train" hidden><div class="card"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><h3 style="margin:0">Trilhas</h3><div style="flex:1"></div><button class="btn btn-primary btn-sm" id="btn-new-train">+ Novo treinamento</button></div>'+
 trainings.map(t=>'<div class="doc-row"><div style="flex:1"><b>'+esc(t.titulo)+'</b> '+statusBadge(t.status==="rascunho"?"Rascunho":"Em andamento")+'<br><small class="muted">'+t.etapas.length+' etapas · '+esc(t.duracao)+' · '+esc(t.setor)+'</small></div><a class="btn btn-outline btn-sm" href="#/treinamentos/'+t.id+'">Abrir</a></div>').join("")+'</div></div>'+
 '<div id="tab-sec" hidden><div class="card"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><h3 style="margin:0">Setores</h3><div style="flex:1"></div><button class="btn btn-primary btn-sm" id="btn-new-sec">+ Novo setor</button></div>'+
 sectors.map(s=>'<div class="doc-row"><div style="flex:1"><b>'+esc(s.nome)+'</b><br><small class="muted">'+esc(s.responsavel)+' · '+s.membros+' membros</small></div></div>').join("")+'</div></div>'+
  '<div id="tab-perm" hidden><div class="card"><h3>Matriz de permissões</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Recurso</th><th>Funcionário</th><th>Supervisor</th><th>RH/Admin</th></tr></thead><tbody>'+
  [["Ver trilha e estudar","✓","✓","✓"],["Avaliações","✓","ver","gerenciar"],["Progresso próprio","✓","-","-"],["Progresso da equipe","-","✓","✓"],["Alterar encaminhamento","-","✓","✓"],["Cadastrar setores/treinamentos","-","-","✓"],["Relatórios globais","-","equipe","✓"]].map(r=>'<tr><td><b>'+r[0]+'</b></td><td>'+r[1]+'</td><td>'+r[2]+'</td><td>'+r[3]+'</td></tr>').join("")+'</tbody></table></div><div class="alert info" style="margin-top:10px">As permissões são verificadas no servidor e no roteador da interface.</div></div></div>'+
  '<div id="tab-studio" hidden><div id="studio-root"></div></div>';
}

function mount(){
  const search=document.getElementById("admin-user-search");
  if(search) search.oninput=()=>{ const query=search.value.trim().toLowerCase(); const rows=Array.from(document.querySelectorAll("#admin-user-rows tr[data-search]")); rows.forEach(row=>{ row.hidden=!row.dataset.search.includes(query); }); const empty=document.getElementById("admin-search-empty"); if(empty) empty.hidden=!query||rows.some(row=>!row.hidden); };
  document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{
   document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active")); t.classList.add("active");
   ["users","train","sec","perm","studio"].forEach(k=>{ document.getElementById("tab-"+k).hidden = (t.dataset.tab!=="t-"+k); });
   if(t.dataset.tab==="t-studio" && window.TWStudio) window.TWStudio.mount("studio-root");
  });
 const rs=document.getElementById("btn-reset");
 if(rs) rs.onclick=()=>window.TWUI.confirmDialog("Restaurar demonstração","Isso apaga os dados deste banco e volta aos dados fictícios da demonstração.",async()=>{ await window.TWApi.resetDemo(); await window.TWStore.refreshSession(); toast("Demo restaurada.","ok"); location.hash="#/dashboard"; location.reload(); },"Restaurar");
 const nu=document.getElementById("btn-new-user");
 if(nu) nu.onclick=()=>{
  openModal('<div class="modal-h"><h3 style="margin:0">Nova conta</h3></div><div class="modal-b"><label class="lbl" for="nu-nome">Nome</label><input class="input" id="nu-nome" autocomplete="name" required><label class="lbl" for="nu-email" style="margin-top:10px">E-mail</label><input class="input" id="nu-email" type="email" autocomplete="email" required><div class="form-row" style="grid-template-columns:1fr 1fr;margin-top:10px"><div><label class="lbl" for="nu-perfil">Perfil</label><select class="input" id="nu-perfil"><option value="funcionario">Funcionário</option><option value="supervisor">Supervisor</option><option value="admin">RH / Admin</option></select></div><div><label class="lbl" for="nu-cargo">Cargo</label><input class="input" id="nu-cargo" value="Colaborador"></div></div></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Cancelar</button><button class="btn btn-primary" id="nu-ok">Criar conta</button></div>');
  document.getElementById("nu-ok").onclick=async()=>{
   const nome=document.getElementById("nu-nome").value.trim(), email=document.getElementById("nu-email").value.trim();
   if(!nome||!email){ toast("Preencha nome e e-mail.","warn"); return; }
   const sectors=await window.TWApi.listSectors();
   const result=await window.TWApi.adminCreateUser({nome,email,perfil:document.getElementById("nu-perfil").value,cargo:document.getElementById("nu-cargo").value,setorId:sectors[0]?sectors[0].id:"",unidade:""});
   closeModal();
   openModal('<div class="modal-h"><h3 style="margin:0">Conta criada</h3></div><div class="modal-b"><p>A senha temporária é exibida somente agora. Compartilhe-a diretamente com a pessoa e peça que a troque após o primeiro acesso.</p><label class="lbl" for="nu-temp-password">Senha temporária</label><input class="input" id="nu-temp-password" readonly value="'+esc(result.temporaryPassword)+'" aria-label="Senha temporária gerada"></div><div class="modal-f"><button class="btn btn-outline" id="nu-copy-password">Copiar senha</button><button class="btn btn-primary" id="nu-close-password">Concluir</button></div>');
   document.getElementById("nu-copy-password").onclick=async()=>{ try{ await navigator.clipboard.writeText(result.temporaryPassword); toast("Senha copiada.","ok"); }catch(error){ toast("Não foi possível copiar. Selecione a senha e copie manualmente.","warn"); } };
   document.getElementById("nu-close-password").onclick=()=>{ closeModal(); location.reload(); };
  };
 };
 const nt=document.getElementById("btn-new-train");
 if(nt) nt.onclick=()=>{
  openModal('<div class="modal-h"><h3 style="margin:0">Novo treinamento</h3></div><div class="modal-b"><label class="lbl">Título</label><input class="input" id="nt-t"><label class="lbl" style="margin-top:10px">Descrição</label><textarea class="input" id="nt-d" rows="3"></textarea></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Cancelar</button><button class="btn btn-primary" id="nt-ok">Criar rascunho</button></div>');
  document.getElementById("nt-ok").onclick=async()=>{
   const t=document.getElementById("nt-t").value.trim(); if(!t){toast("Dê um título.","warn");return;}
   await window.TWApi.adminCreateTraining({titulo:t,descricao:document.getElementById("nt-d").value||"Novo treinamento",setor:"Geral",duracao:"1 dia",status:"rascunho",inicio:new Date().toLocaleDateString("pt-BR"),previsao:"-",cor:"#0E4C61",etapas:[{dia:"DIA 1",titulo:"Etapa inicial",descricao:"Descreva aqui.",video:{titulo:"Vídeo introdutório",duracao:"05:00"},docs:[],instrucoes:"Adicione instruções.",checklist:["Assistir ao vídeo"],avaliacaoId:null}]});
   closeModal(); toast("Treinamento criado como rascunho.","ok"); location.reload();
  };
 };
 const ns=document.getElementById("btn-new-sec");
 if(ns) ns.onclick=()=>{
  openModal('<div class="modal-h"><h3 style="margin:0">Novo setor</h3></div><div class="modal-b"><label class="lbl">Nome</label><input class="input" id="ns-n"><label class="lbl" style="margin-top:10px">Responsável</label><input class="input" id="ns-r"></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Cancelar</button><button class="btn btn-primary" id="ns-ok">Criar</button></div>');
  document.getElementById("ns-ok").onclick=async()=>{ const n=document.getElementById("ns-n").value.trim(); if(!n){toast("Dê um nome.","warn");return;} await window.TWApi.adminCreateSector({nome:n,responsavel:document.getElementById("ns-r").value||"-",membros:0,cor:"#0E4C61"}); closeModal(); toast("Setor criado.","ok"); location.reload(); };
 };
}

window.TWViewsAdmin = { panel, mount };
})();
