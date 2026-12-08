/* Painel do SUPERVISOR */
(function(){
"use strict";
const { esc, progressBar, statusBadge, toast, openModal, closeModal, emptyState, docIcon, barChart, downloadCSV , icon, sectorIconName, lottie, explainBox, crumbs } = window.TWUI;

async function overview(){
 const api=window.TWApi;
 const users=await api.listUsers();
 const funcs=users.filter(u=>u.perfil==="funcionario");
 const trainings=await api.listTrainings();
 const sectors=await api.listSectors();
 const rows=[];
 for(const f of funcs){
  const asg=await api.getAssignment(f.id);
  const t=trainings.find(x=>x.id===(asg&&asg.trainingId));
  const p=await api.getProgress(f.id);
  const d=p.done[t?t.id:""]||[];
  const pct=t?Math.round(d.length/t.etapas.length*100):0;
  const exs=Object.values(p.exams||{});
  const notaValor=exs.length?Math.round(exs.reduce((a,v)=>a+v.nota,0)/exs.length):null;
  const nota=notaValor===null?"-":notaValor+"%";
  const st=pct>=100?"Concluído":"Em andamento";
  const pendingExam=!!(t&&t.etapas.some((step,index)=>step.avaliacaoId&&d.includes(index)&&!(p.exams[step.avaliacaoId]&&p.exams[step.avaliacaoId].aprovado)));
  rows.push({f,t,pct,st,nota,notaValor,pendingExam,asg});
 }
 const ativos=rows.filter(r=>r.st!=="Concluído").length;
 const concl=rows.filter(r=>r.st==="Concluído").length;
 const pendAv=rows.filter(r=>r.pendingExam).length;
 const avgProgress=rows.length?Math.round(rows.reduce((sum,row)=>sum+row.pct,0)/rows.length):0;
 const graded=rows.filter(row=>row.notaValor!==null);
 const avgGrade=graded.length?Math.round(graded.reduce((sum,row)=>sum+row.notaValor,0)/graded.length):null;
  return crumbs([["Supervisor","#/supervisor"],["Visão geral","#/supervisor"]]) +
  explainBox("Supervisor - o que olhar aqui", [
    "<b>Bloco 1 (4 números):</b> quantos ativos, em treino, concluídos e provas pendentes.",
    "<b>Bloco 2 (tabela):</b> busque pelo nome e toque <b>Visualizar</b> para ver 1 pessoa.",
    "<b>Enviar aviso:</b> manda recado para todos."
  ], "Tudo separado: números em cima, pessoas embaixo.") +
  '<div class="page-head"><div style="display:flex;gap:12px;align-items:center">'+lottie("chart","Gráfico da equipe",64)+'<div><h1>Visão geral</h1><p>Acompanhe funcionários, progresso, avaliações e encaminhamentos.</p><small class="data-freshness">Indicadores calculados dos registros da equipe ao abrir esta página.</small></div></div><div class="sp"></div><a class="btn btn-outline btn-sm" href="#/supervisor/relatorios">Relatórios</a> <button class="btn btn-primary btn-sm" id="btn-aviso">Enviar aviso</button></div>'+
  '<div class="grid kpi kpi-6"><div class="kpi-card"><div class="kpi-ico">'+icon("users",22)+'</div><div><b>'+funcs.length+'</b><span>Pessoas no time</span></div></div>'+
  '<div class="kpi-card"><div class="kpi-ico">'+icon("book",22)+'</div><div><b>'+ativos+'</b><span>Em andamento</span></div></div>'+
  '<div class="kpi-card"><div class="kpi-ico">'+icon("check",22)+'</div><div><b>'+concl+'</b><span>Trilhas concluídas</span></div></div>'+
  '<div class="kpi-card"><div class="kpi-ico">'+icon("chart",22)+'</div><div><b>'+avgProgress+'%</b><span>Progresso médio</span></div></div>'+
  '<div class="kpi-card"><div class="kpi-ico purple">'+icon("quiz",22)+'</div><div><b>'+pendAv+'</b><span>Provas aguardando</span></div></div>'+
  '<div class="kpi-card"><div class="kpi-ico purple">'+icon("report",22)+'</div><div><b>'+(avgGrade===null?"—":avgGrade+"%")+'</b><span>Média das avaliações'+(graded.length?" · "+graded.length+" pessoas":"")+'</span></div></div></div>'+
 '<div class="card" style="margin-top:14px"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><h3 style="margin:0">Funcionários</h3><div class="sp" style="flex:1"></div><label class="sr-only" for="f-search">Buscar por nome, e-mail ou setor</label><input class="input" id="f-search" aria-label="Buscar por nome, e-mail ou setor" placeholder="Buscar por nome, e-mail ou setor…" style="max-width:280px"><label class="sr-only" for="f-status">Filtrar por status</label><select class="input" id="f-status" aria-label="Filtrar por status" style="max-width:190px"><option value="">Todos os status</option><option value="Em andamento">Em andamento</option><option value="Concluído">Concluído</option></select></div>'+
 '<div class="table-wrap tbl-mobile"><table class="tbl"><thead><tr><th>Funcionário</th><th>Setor</th><th>Progresso</th><th>Status</th><th>Avaliação</th><th>Ações</th></tr></thead><tbody id="sup-rows">'+
 (rows.length?rows.map(r=>'<tr data-name="'+esc((r.f.nome+" "+r.f.email+" "+sectorName(sectors,r.f.setorId)).toLowerCase())+'" data-status="'+esc(r.st)+'"><td><div style="display:flex;gap:10px;align-items:center"><span class="avatar" style="width:32px;height:32px;font-size:12px">'+esc(r.f.avatarInitials)+'</span><span><b>'+esc(r.f.nome)+'</b><br><small class="muted">'+esc(r.f.cargo)+'</small></span></div></td><td>'+esc(sectorName(sectors,r.f.setorId))+'</td><td><div class="mini-progress">'+progressBar(r.pct,"thin")+'<b>'+r.pct+'%</b></div><small class="muted">'+esc(r.t?r.t.titulo:"-")+'</small></td><td>'+statusBadge(r.st)+'</td><td>'+esc(r.nota)+'</td><td><a class="btn btn-outline btn-sm" href="#/supervisor/funcionarios/'+r.f.id+'">Visualizar</a></td></tr>').join(""):'<tr><td colspan="6"><div class="empty">Nenhuma pessoa cadastrada para este painel.</div></td></tr>')+
 '</tbody></table></div></div>';
}
function sectorName(sectors,id){ const s=sectors.find(x=>x.id===id); return s?s.nome:"-"; }
function mountOverview(){
 const s=document.getElementById("f-search");
 const status=document.getElementById("f-status");
 const filterRows=()=>{ const q=s?s.value.trim().toLowerCase():"", selected=status?status.value:""; document.querySelectorAll("#sup-rows tr").forEach(tr=>{ tr.style.display=tr.dataset.name.includes(q)&&(!selected||tr.dataset.status===selected)?"":"none"; }); };
 if(s) s.oninput=filterRows;
 if(status) status.onchange=filterRows;
 const b=document.getElementById("btn-aviso");
 if(b) b.onclick=()=>{
  openModal('<div class="modal-h"><h3 style="margin:0">Enviar aviso aos funcionários</h3></div><div class="modal-b"><label class="lbl">Mensagem</label><textarea class="input" id="av-text" rows="4" placeholder="Ex.: tragam o crachá provisório amanhã."></textarea></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Cancelar</button><button class="btn btn-primary" id="av-send">Enviar aviso</button></div>');
  document.getElementById("av-send").onclick=async()=>{ const t=document.getElementById("av-text").value.trim(); if(!t){toast("Digite a mensagem.","warn");return;} await window.TWApi.sendNotice(t, window.TWStore.user.nome); closeModal(); toast("Aviso enviado e visível para os funcionários.","ok"); };
 };
}

async function funcList(){
 const o=await overview(); return o.replace("Visão geral","Funcionários").replace("Acompanhe funcionários, progresso, avaliações e encaminhamentos.","Lista completa com busca, filtros e acesso ao perfil detalhado.");
}

async function funcDetail(id){
 const api=window.TWApi;
 const u=await api.getUser(id);
 if(!u) return '<div class="alert bad">Funcionário não encontrado.</div>';
 const sectors=await api.listSectors();
 const trainings=await api.listTrainings();
 const asg=await api.getAssignment(id);
 const p=await api.getProgress(id);
 const t=trainings.find(x=>x.id===(asg&&asg.trainingId));
 const done=t?(p.done[t.id]||[]):[];
 const pct=t?Math.round(done.length/t.etapas.length*100):0;
 const f=asg?asg.encaminhamento:{};
 return '<a class="btn btn-ghost btn-sm" href="#/supervisor/funcionarios">← Voltar</a><div class="page-head"><div style="display:flex;gap:12px;align-items:center"><span class="avatar lg">'+esc(u.avatarInitials)+'</span><div><h1>'+esc(u.nome)+'</h1><p>'+esc(u.cargo)+' · '+esc(sectorName(sectors,u.setorId))+' · '+esc(u.unidade)+'</p></div></div><div class="sp"></div>'+statusBadge(pct>=100?"Concluído":"Em andamento")+'</div>'+
 '<div class="grid c2"><div class="card"><h3>Progresso - '+esc(t?t.titulo:"-")+'</h3>'+progressBar(pct,"lg")+'<p><b>'+pct+'%</b> · '+done.length+'/'+(t?t.etapas.length:0)+' etapas</p>'+
 (t?t.etapas.map((e,i)=>'<div class="doc-row"><div style="flex:1"><b>'+esc(e.dia+" · "+e.titulo)+'</b><br><small class="muted">'+esc(e.descricao)+'</small></div>'+(done.includes(i)?'<span class="badge ok">✓</span>':"<span class='badge lock'>pendente</span>")+'</div>').join(""):"")+
 '</div><div><div class="card"><h3>Avaliações</h3>'+(Object.entries(p.exams||{}).length?Object.entries(p.exams).map(([eid,v])=>'<div class="doc-row"><div style="flex:1"><b>'+esc(window.TW_SEED.EXAMS[eid]?window.TW_SEED.EXAMS[eid].titulo:eid)+'</b><br><small class="muted">Nota '+v.nota+'% · tentativa '+v.tentativas+'</small></div>'+(v.aprovado?'<span class="badge ok">Aprovado</span>':'<span class="badge bad">Reprovado</span>')+'</div>').join(""):'<p class="muted">Nenhuma avaliação realizada.</p>')+'</div>'+
 '<div class="card" style="margin-top:14px"><h3>Encaminhamento</h3><dl class="kv"><dt>Setor</dt><dd>'+esc(f.setor||"-")+'</dd><dt>Local</dt><dd>'+esc(f.local||"-")+'</dd><dt>Horário</dt><dd>'+esc(f.horario||"-")+'</dd><dt>Data</dt><dd>'+esc(f.data||"-")+'</dd><dt>Responsável</dt><dd>'+esc(f.responsavel||"-")+'</dd></dl><button class="btn btn-primary btn-sm" id="btn-fwd" style="margin-top:10px"> Alterar encaminhamento</button></div></div></div>';
}
function mountFuncDetail(id){
 const b=document.getElementById("btn-fwd");
 if(!b) return;
 b.onclick=async()=>{
  const sectors=await window.TWApi.listSectors();
  const asg=await window.TWApi.getAssignment(id);
  const f=asg.encaminhamento||{};
  openModal('<div class="modal-h"><h3 style="margin:0">Alterar encaminhamento</h3></div><div class="modal-b"><label class="lbl">Setor</label><select class="input" id="fw-setor">'+sectors.map(s=>'<option '+(s.nome===f.setor?"selected":"")+'>'+esc(s.nome)+'</option>').join("")+'</select><div class="form-row" style="grid-template-columns:1fr 1fr;margin-top:10px"><div><label class="lbl">Horário</label><input class="input" id="fw-hora" value="'+esc(f.horario||"08:00")+'"></div><div><label class="lbl">Data</label><input class="input" id="fw-data" value="'+esc(f.data||"")+'"></div></div><label class="lbl" style="margin-top:10px">Local</label><input class="input" id="fw-local" value="'+esc(f.local||"")+'"><label class="lbl" style="margin-top:10px">Responsável</label><input class="input" id="fw-resp" value="'+esc(f.responsavel||"")+'"></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Cancelar</button><button class="btn btn-primary" id="fw-ok">Confirmar alteração</button></div>');
  document.getElementById("fw-ok").onclick=async()=>{
   await window.TWApi.updateForwarding(id,{setor:document.getElementById("fw-setor").value, horario:document.getElementById("fw-hora").value, data:document.getElementById("fw-data").value, local:document.getElementById("fw-local").value, responsavel:document.getElementById("fw-resp").value});
   closeModal(); toast("Encaminhamento atualizado - visível para o funcionário.","ok"); location.reload();
  };
 };
}

async function supTrainings(){
 const list=await window.TWApi.listTrainings();
 return '<div class="page-head"><div><h1>Treinamentos</h1><p>Trilhas, etapas, status e progresso médio (demo).</p></div></div><div class="grid c2">'+list.map(t=>'<div class="card"><b>'+esc(t.titulo)+'</b> '+statusBadge(t.status==="rascunho"?"Rascunho":"Em andamento")+'<p class="muted">'+esc(t.descricao)+'</p><div class="chips"><span class="badge">'+t.etapas.length+' etapas</span><span class="badge"> '+esc(t.duracao)+'</span><span class="badge">'+esc(t.setor)+'</span></div><div style="margin-top:10px"><a class="btn btn-outline btn-sm" href="#/treinamentos/'+t.id+'">Ver como funcionário</a></div></div>').join("")+'</div>';
}
async function supSectors(){
  const ss=await window.TWApi.listSectors();
  return crumbs([["Supervisor","#/supervisor"],["Setores","#/supervisor/setores"]]) +
  explainBox("Setores - organização da empresa", [
    "Cada cartão é um setor com responsável e tamanho da equipe.",
    "Use na hora de encaminhar cada pessoa ao local certo."
  ]) +
  '<div class="page-head"><div><h1>Setores</h1><p>Estrutura da empresa demo.</p></div></div><div class="grid c3">'+ss.map(s=>'<div class="card"><div style="display:flex;gap:10px;align-items:center"><div class="sector-ico" style="background:'+esc(s.cor||"#004B8D")+'" aria-hidden="true">'+icon(sectorIconName(s.nome),24)+'</div><div><b>'+esc(s.nome)+'</b><br><small class="muted">'+esc(s.responsavel)+' · '+s.membros+' membros</small></div></div></div>').join("")+'</div>';
}
async function supFiles(){
 const v=await window.TWViewsFunc.filesPage(); return v.replace("Biblioteca de materiais do treinamento.","Biblioteca geral - upload simulado pelo supervisor.");
}
async function supSchedule(){
 const s=await window.TWApi.listSchedule();
 return '<div class="page-head"><div><h1>Cronograma</h1><p>Agenda de 7 dias. Edição simulada (salva localmente).</p></div><div class="sp"></div><button class="btn btn-outline btn-sm" id="btn-print"> Imprimir</button></div>'+
 '<div class="grid c2">'+s.map((d,di)=>'<div class="sched-day"><h4>'+esc(d.dia)+'</h4><ul>'+d.itens.map((it,ii)=>'<li><b style="min-width:52px">'+esc(it[0])+'</b><span style="flex:1">'+esc(it[1])+'</span><button class="btn btn-ghost btn-sm" data-ed="'+di+':'+ii+'">Editar</button></li>').join("")+'</ul></div>').join("")+'</div>';
}
function mountSchedule(){
 const p=document.getElementById("btn-print"); if(p) p.onclick=()=>window.print();
 document.querySelectorAll("[data-ed]").forEach(b=>b.onclick=async()=>{
  const [di,ii]=b.dataset.ed.split(":").map(Number);
  const s=await window.TWApi.listSchedule();
  const cur=s[di].itens[ii];
  openModal('<div class="modal-h"><h3 style="margin:0">Editar item - '+esc(s[di].dia)+'</h3></div><div class="modal-b"><label class="lbl">Horário</label><input class="input" id="sc-h" value="'+esc(cur[0])+'"><label class="lbl" style="margin-top:10px">Atividade</label><input class="input" id="sc-e" value="'+esc(cur[1])+'"></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Cancelar</button><button class="btn btn-primary" id="sc-ok">Salvar</button></div>');
  document.getElementById("sc-ok").onclick=async()=>{ s[di].itens[ii]=[document.getElementById("sc-h").value, document.getElementById("sc-e").value]; await window.TWApi.updateSchedule(s); closeModal(); toast("Cronograma atualizado.","ok"); location.reload(); };
 });
}
async function supReports(){
 const api=window.TWApi;
 const users=(await api.listUsers()).filter(u=>u.perfil==="funcionario");
 const trainings=await api.listTrainings();
 let rows=[];
 for(const f of users){
  const asg=await api.getAssignment(f.id);
  const t=trainings.find(x=>x.id===(asg&&asg.trainingId));
  const p=await api.getProgress(f.id);
  const d=t?(p.done[t.id]||[]):[];
  const pct=t?Math.round(d.length/t.etapas.length*100):0;
  const exs=Object.values(p.exams||{});
  const media=exs.length?Math.round(exs.reduce((a,v)=>a+v.nota,0)/exs.length):null;
  rows.push({f,t,pct,media,aprov:media!==null&&media>=70, pend:t?t.etapas.length-d.length:0});
 }
 const mediaGeral = rows.filter(r=>r.media!==null).length?Math.round(rows.filter(r=>r.media!==null).reduce((a,r)=>a+r.media,0)/rows.filter(r=>r.media!==null).length):0;
 const chartRows = rows.map(r=>({k:r.f.nome.split(" ")[0], v:r.pct, label:r.pct+"%"}));
 return '<div class="page-head"><div><h1>Relatórios</h1><p>Indicadores calculados dos registros atuais da equipe.</p><small class="data-freshness">Fonte: banco de dados SQLite · sem benchmark externo não verificado.</small></div><div class="sp"></div><button class="btn btn-outline btn-sm" id="btn-csv"> Exportar CSV</button> <button class="btn btn-outline btn-sm" onclick="window.print()"> Imprimir</button></div>'+
 '<div class="grid kpi"><div class="kpi-card"><div class="kpi-ico" style="background:var(--primary-50)"></div><div><b>'+rows.length+'</b><span>Colaboradores</span></div></div><div class="kpi-card"><div class="kpi-ico" style="background:#EAF7EF"></div><div><b>'+mediaGeral+'%</b><span>Média geral (meta ≥70%)</span></div></div><div class="kpi-card"><div class="kpi-ico" style="background:#EAF7EF"></div><div><b>'+rows.filter(r=>r.pct>=100).length+'</b><span>Concluídos</span></div></div><div class="kpi-card"><div class="kpi-ico" style="background:#FEF3E2"></div><div><b>'+rows.reduce((a,r)=>a+r.pend,0)+'</b><span>Etapas pendentes</span></div></div></div>'+
 '<div class="grid c2" style="margin-top:14px"><div class="card"><h3>Progresso por funcionário</h3>'+barChart(chartRows,100)+'</div>'+
 '<div class="card"><h3>Resumo do time</h3><div class="report-summary"><div><small>Progresso médio</small><b>'+ (rows.length?Math.round(rows.reduce((sum,row)=>sum+row.pct,0)/rows.length):0) +'%</b></div><div><small>Avaliações registradas</small><b>'+rows.filter(r=>r.media!==null).length+' de '+rows.length+'</b></div><div><small>Etapas restantes</small><b>'+rows.reduce((sum,row)=>sum+row.pend,0)+'</b></div></div><p class="muted">Os números refletem apenas dados cadastrados nesta empresa. Adicione conteúdo e registros reais para gerar comparações históricas.</p><div class="alert info" style="margin-top:10px">Exportar CSV baixa o recorte exibido neste relatório.</div></div></div>'+
 '<div class="table-wrap tbl-mobile" style="margin-top:14px"><table class="tbl"><thead><tr><th>Funcionário</th><th>Treinamento</th><th>Progresso</th><th>Média</th><th>Situação</th></tr></thead><tbody>'+
 rows.map(r=>'<tr><td><b>'+esc(r.f.nome)+'</b></td><td>'+esc(r.t?r.t.titulo:"-")+'</td><td><div class="mini-progress">'+progressBar(r.pct,"thin")+'<b>'+r.pct+'%</b></div></td><td>'+(r.media!==null?r.media+"%":"-")+'</td><td>'+(r.pct>=100?'<span class="badge ok">Concluído</span>':r.aprov?'<span class="badge ok">Aprovado parcial</span>':r.media!==null?'<span class="badge warn">Em recuperação</span>':'<span class="badge info">Em andamento</span>')+'</td></tr>').join("")+'</tbody></table></div>'+
 '<div class="alert info" style="margin-top:12px">A aprovação segue a nota mínima definida em cada avaliação. O indicador de atenção é uma simulação e não participa dos resultados. Use os filtros do relatório para validar os dados antes de exportar.</div>';
}
function mountReports(){
 const b=document.getElementById("btn-csv");
 if(b) b.onclick=async()=>{
  const api=window.TWApi;
  const users=(await api.listUsers()).filter(u=>u.perfil==="funcionario");
  const trainings=await api.listTrainings();
  const out=[["Nome","Email","Cargo","Treinamento","Progresso%","Media%","Situacao"]];
  for(const f of users){
   const asg=await api.getAssignment(f.id);
   const t=trainings.find(x=>x.id===(asg&&asg.trainingId));
   const p=await api.getProgress(f.id);
   const d=t?(p.done[t.id]||[]):[];
   const pct=t?Math.round(d.length/t.etapas.length*100):0;
   const exs=Object.values(p.exams||{});
   const media=exs.length?Math.round(exs.reduce((a,v)=>a+v.nota,0)/exs.length):"";
   out.push([f.nome,f.email,f.cargo,t?t.titulo:"",pct,media,pct>=100?"Concluido":media!==""&&media>=70?"Aprovado parcial":"Em andamento"]);
  }
  downloadCSV("trainer-work-relatorio.csv", out);
  toast("CSV exportado.","ok");
 };
}

window.TWViewsSup = { overview, mountOverview, funcList, funcDetail, mountFuncDetail, supTrainings, supSectors, supFiles, supSchedule, mountSchedule, supReports, mountReports };
})();
