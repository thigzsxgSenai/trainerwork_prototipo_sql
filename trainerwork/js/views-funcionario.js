/* Views do FUNCIONÁRIO: dashboard, treinamentos, etapa, progresso, encaminhamento, arquivos, notificações, cronograma */
(function(){
"use strict";
const { esc, progressBar, statusBadge, toast, notice, confirmDialog, openModal, closeModal, emptyState, docIcon, xpFor, levelFor, barChart, downloadCSV, explainBox, crumbs, icon, sectorIconName, lottie } = window.TWUI;

function head(title, sub, extra){
 return '<div class="page-head"><div><h1>'+esc(title)+'</h1><p>'+esc(sub||"")+'</p></div><div class="sp"></div><div style="display:flex;gap:8px;flex-wrap:wrap">'+(extra||"")+'</div></div>';
}

async function dashboard(){
 const S = window.TWStore, api = window.TWApi;
 const trainings = await api.listTrainings();
 const sectors = await api.listSectors();
 const notices = await api.listNotices();
 const asg = S.assignment;
 const t = trainings.find(x=>x.id===(asg&&asg.trainingId)) || trainings[0];
 const done = (S.progress.done[t.id]||[]).slice().sort((a,b)=>a-b);
 const pct = S.pct(t, done);
 const curIdx = nextIdx(t, done);
 const cur = t.etapas[curIdx];
 const nxt = t.etapas[curIdx+1];
 const pendingExam = firstPendingExam(t, done, S.progress);
 const fwd = asg?asg.encaminhamento:{};
 const examVals = Object.values(S.progress.exams||{});
 const xp = xpFor(done.length, examVals);
 const lvl = levelFor(xp);
 const xpNext = lvl*300;
 const xpPct = Math.min(100, Math.round(xp/xpNext*100));
 const finished = done.length>=t.etapas.length;
 const aprob = examVals.filter(v=>v.aprovado).length;

 return crumbs([["Início","#/dashboard"],["Painel","#/dashboard"]]) +
 explainBox("Seu painel - o que fazer aqui (3 passos)", [
  "<b>Passo 1:</b> veja sua trilha e o % concluído no cartão azul abaixo.",
    "<b>Passo 2:</b> toque em <b>Continuar etapa</b> para estudar.",
  "<b>Passo 3:</b> conclua o checklist e faça o quiz (nota 70%)."
  ], "Siga a ordem das etapas para liberar a próxima.", true) +
 head("Olá, "+esc(S.user.nome.split(" ")[0])+"! ","Continue seu treinamento. Cada etapa concluída libera a próxima.",
  '<span class="xp-badge">Nível '+lvl+' · '+xp+' XP</span> <a class="btn btn-outline btn-sm" href="#/treinamentos/'+t.id+'">Ver trilha completa</a> <a class="btn btn-primary btn-sm" href="#/certificado">Certificado</a>') + `
 <div class="card pad-lg hover">
  <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
   <div aria-hidden="false">${lottie(finished?"trophy":"book", finished?"Troféu de conclusão":"Livro de estudos", 96)}</div>
   <div style="flex:1;min-width:220px">
    <b style="font-size:17px">${esc(t.titulo)}</b> <span class="badge gold">Nível ${lvl}</span><br>
    <span class="muted" style="font-size:13.5px">${esc(t.descricao)}</span>
    <div style="margin-top:10px">${progressBar(pct,"lg")}</div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap"><b>${pct}% concluído</b><span class="muted">· ${done.length} de ${t.etapas.length} etapas · ${aprob} avaliações aprovadas</span></div>
    <div style="margin-top:8px"><small class="muted">XP: <b>${xp}</b> / ${xpNext} para o nível ${lvl+1}</small>${progressBar(xpPct,"thin")}</div>
   </div>
   <div style="text-align:right;min-width:150px">${statusBadge(finished?"Concluído":"Em andamento")}<br><small class="muted">Previsão: ${esc(t.previsao)}</small><br>
   ${finished?'<a class="btn btn-accent btn-sm" style="margin-top:8px" href="#/certificado">Imprimir certificado</a>':""}</div>
  </div>
 </div>
 <div class="grid c3" style="margin-top:14px">
  <div class="kpi-card"><div class="kpi-ico">${icon("book",22)}</div><div><b style="font-size:16px">${esc(cur?cur.dia+" · "+cur.titulo:"Trilha concluída")}</b><span>Etapa atual</span><br>${cur?'<a class="btn btn-primary btn-sm" style="margin-top:8px" href="#/treinamentos/'+t.id+'/etapa/'+curIdx+'">Continuar etapa →</a>':'<a class="btn btn-accent btn-sm" style="margin-top:8px" href="#/encaminhamento">Ver encaminhamento</a>'}</div></div>
  <div class="kpi-card"><div class="kpi-ico purple">${icon("arrow",22)}</div><div><b style="font-size:16px">${esc(nxt?nxt.dia+" · "+nxt.titulo:"-")}</b><span>Próxima etapa ${nxt?"(bloqueada até concluir a atual)":""}</span></div></div>
  <div class="kpi-card"><div class="kpi-ico purple">${icon("quiz",22)}</div><div><b style="font-size:16px">${pendingExam?esc(pendingExam.titulo):"Nenhuma pendente"}</b><span>Avaliação pendente</span><br>${pendingExam?'<a class="btn btn-outline btn-sm" style="margin-top:8px" href="#/avaliacoes/'+pendingExam.id+'">Realizar avaliação</a>':""}</div></div>
 </div>
 <div class="grid c2" style="margin-top:14px">
  <div class="card">
   <h3>Sua jornada - ${esc(t.titulo)}</h3>
   <p class="muted" style="margin-top:0">Toque em uma etapa liberada para estudar.</p>
   ${timeline(t, done, S.progress)}
  </div>
  <div>
   <div class="card">
    <h3>Destino após aprovação</h3>
    <dl class="kv"><dt>Setor</dt><dd>${esc(fwd.setor||"-")}</dd><dt>Local</dt><dd>${esc(fwd.local||"-")}</dd><dt>Horário</dt><dd>${esc(fwd.horario||"-")}</dd><dt>Data</dt><dd>${esc(fwd.data||"-")}</dd><dt>Responsável</dt><dd>${esc(fwd.responsavel||"-")}</dd></dl>
    <a class="btn btn-outline btn-sm" style="margin-top:10px" href="#/encaminhamento">Ver encaminhamento</a>
   </div>
   <div class="card" style="margin-top:14px">
    <h3>Avisos do supervisor</h3>
    ${notices.slice(0,3).map(n=>'<div class="alert info" style="margin:8px 0"><b>'+esc(n.autor)+'</b> · '+esc(n.data)+'<br>'+esc(n.texto)+'</div>').join("")||'<p class="muted">Nenhum aviso.</p>'}
    <a class="btn btn-ghost btn-sm" href="#/notificacoes">Ver todas as notificações →</a>
   </div>
  </div>
 </div>`;
}

function nextIdx(t, done){
 for(let i=0;i<t.etapas.length;i++) if(!done.includes(i)) return i;
 return t.etapas.length;
}
function firstPendingExam(t, done, progress){
 const exams = window.TW_SEED.EXAMS;
 for(let i=0;i<t.etapas.length;i++){
  const e = t.etapas[i];
  if(e.avaliacaoId && done.includes(i) && !(progress.exams[e.avaliacaoId]&&progress.exams[e.avaliacaoId].aprovado)){
   return { id:e.avaliacaoId, titulo:exams[e.avaliacaoId].titulo };
  }
 }
 const cur = t.etapas[nextIdx(t,done)-1];
 return null;
}
function timeline(t, done, progress){
 const cur = nextIdx(t, done);
 return '<ol class="timeline">' + t.etapas.map((e,i)=>{
  const st = done.includes(i)?"done":(i===cur?"now":"locked");
  const ico = st==="done"?"✓":st==="now"?"→":"";
  const lbl = st==="done"?"CONCLUÍDO":st==="now"?"EM ANDAMENTO":"BLOQUEADO";
  const canOpen = st!=="locked";
  return '<li class="tl-item '+st+'"><div class="tl-rail"><div class="tl-dot" aria-hidden="true">'+ico+'</div>'+(i<t.etapas.length-1?'<div class="tl-line"></div>':"")+'</div>'+
  '<div class="tl-body"><b>'+esc(e.dia)+' - '+esc(e.titulo)+'</b><p>'+esc(e.descricao)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="badge '+(st==="done"?"ok":st==="now"?"info":"lock")+'">'+lbl+'</span>'+
  (e.avaliacaoId?'<span class="badge">'+(progress.exams[e.avaliacaoId]&&progress.exams[e.avaliacaoId].aprovado?"avaliação "+progress.exams[e.avaliacaoId].nota+"% ✓":"com avaliação")+'</span>':"")+
  (canOpen?'<a class="btn btn-outline btn-sm" href="#/treinamentos/'+t.id+'/etapa/'+i+'">'+(st==="done"?"Revisar":"Estudar")+' →</a>':"")+'</div></div></li>';
 }).join("") + '</ol>';
}

async function trainingsList(){
  const api=window.TWApi, S=window.TWStore;
  const list = await api.listTrainings();
  return crumbs([["Início","#/dashboard"],["Treinamentos","#/treinamentos"]]) +
  explainBox("Escolha sua trilha - sem confusão", [
    "<b>Comece pela sua trilha atual.</b>",
    "<b>Abrir trilha</b> mostra as etapas do Dia 1 ao Dia 7.",
    "A barra mostra seu % concluído."
  ], "Tudo separado em cartões. Um treino por vez.") +
  head("Treinamentos","Trilhas disponíveis para o seu perfil.") + '<div class="grid c2">' +
  list.map(t=>{
   const my = S.assignment && S.assignment.trainingId===t.id;
   const d = (S.progress.done[t.id]||[]);
   const pct = S.pct(t,d);
       return '<div class="card"><div style="display:flex;gap:10px;align-items:flex-start"><div class="sector-ico" style="background:'+esc(t.cor||"#004B8D")+'" aria-hidden="true">'+icon(sectorIconName(t.setor),24)+'</div><div style="flex:1"><b>'+esc(t.titulo)+'</b> '+(my?'<span class="badge info">Seu treinamento atual</span>':"")+'<p class="muted" style="margin:4px 0">'+esc(t.descricao)+'</p><div class="chips"><span class="badge">'+esc(t.duracao)+'</span><span class="badge">'+esc(t.setor)+'</span>'+statusBadge(t.status==="rascunho"?"Rascunho":"Em andamento")+'</div><div style="margin-top:10px">'+progressBar(pct)+'<small class="muted">'+pct+'% · '+d.length+'/'+t.etapas.length+' etapas</small></div><div style="margin-top:10px;display:flex;gap:8px"><a class="btn btn-primary btn-sm" href="#/treinamentos/'+t.id+'">Abrir trilha</a></div></div></div></div>';
  }).join("") + '</div>';
}

async function trainingDetail(id){
 const api=window.TWApi, S=window.TWStore;
 try{
  const t = await api.getTraining(id);
  const done = (S.progress.done[t.id]||[]).slice().sort((a,b)=>a-b);
  const pct = S.pct(t,done);
  return '<a class="btn btn-ghost btn-sm" href="#/treinamentos">← Voltar</a>' +
  crumbs([["Início","#/dashboard"],["Treinamentos","#/treinamentos"],[t.titulo,"#/treinamentos/"+t.id]]) +
  explainBox("Como estudar esta trilha", [
    "<b>Leia de cima para baixo:</b> Dia 1, Dia 2... na ordem.",
    "<b>Verde = concluído.</b> Azul = atual. Cinza = bloqueado.",
    "Toque em <b>Estudar</b> só na etapa liberada."
  ], "Cada etapa tem vídeo + texto + checklist. Não pule.") +
  head(t.titulo, t.descricao, statusBadge(done.length>=t.etapas.length?"Concluído":"Em andamento")) +
  `<div class="card"><div class="grid c3">
   <div><small class="muted">PROGRESSO</small><br><b>${pct}%</b>${progressBar(pct)}</div>
   <div><small class="muted">DURAÇÃO / PERÍODO</small><br><b>${esc(t.duracao)}</b><br><small class="muted">${esc(t.inicio)} → ${esc(t.previsao)}</small></div>
   <div><small class="muted">SETOR / STATUS</small><br><b>${esc(t.setor)}</b><br><small class="muted">${t.etapas.length} etapas</small></div>
  </div></div>
  <div class="card" style="margin-top:14px"><h3>Jornada</h3>${timeline(t,done,S.progress)}</div>`;
 }catch(e){ return head("Não encontrado","")+ '<div class="alert bad">'+esc(e.message)+'</div>'; }
}

async function stepDetail(tid, sidx){
 const api=window.TWApi, S=window.TWStore;
 const t = await api.getTraining(tid);
 sidx = parseInt(sidx,10);
 const e = t.etapas[sidx];
 if(!e) return head("Etapa inválida","")+'<div class="alert bad">Etapa não encontrada.</div><a class="btn btn-outline" href="#/treinamentos/'+esc(tid)+'">Voltar</a>';
 const done = S.progress.done[t.id]||[];
 const cur = nextIdx(t,done);
 if(sidx>cur) return head(e.dia+" · "+e.titulo,"Etapa bloqueada.")+'<div class="alert warn">Conclua a etapa anterior para liberar esta. <a href="#/treinamentos/'+t.id+'/etapa/'+cur+'">Ir para etapa atual →</a></div>';
 const isDone = done.includes(sidx);
 const exam = e.avaliacaoId?window.TW_SEED.EXAMS[e.avaliacaoId]:null;
 const exRes = e.avaliacaoId?S.progress.exams[e.avaliacaoId]:null;
 const vKey = t.id+":"+sidx;
 const vSecs = (S.progress.videoSecs||{})[vKey]||0;

 return '<a class="btn btn-ghost btn-sm" href="#/treinamentos/'+t.id+'">← '+esc(t.titulo)+'</a>' +
  head(e.dia+" · "+e.titulo, e.descricao, statusBadge(isDone?"Concluído":"Em andamento")) + `
  <div class="grid c2">
   <div>
    <div class="video-shell">
     <div class="video-stage" id="v-stage">
      <div>
       <div style="display:flex;justify-content:center">${lottie("video","Demonstração em vídeo",120,"lottie-flat")}</div>
       <button class="play-btn" id="v-play" aria-label="Assistir vídeo ${esc(e.video?e.video.titulo:"")}"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5Z"/></svg></button>
      <div style="margin-top:10px"><b>${esc(e.video?e.video.titulo:e.titulo)}</b><br><small style="color:#BFD3DD">${esc(e.video?e.video.duracao:"--")} · simulação (sem streaming real)</small></div>
      <div class="video-bar" aria-hidden="true"><i id="v-fill"></i></div>
      <small id="v-time" style="color:#BFD3DD">00:00 / ${esc(e.video?e.video.duracao:"--")}</small>
     </div>
    </div>
   </div>
   <div class="attn card" style="margin-top:12px">
    <b>Monitor de atenção (experimental · simulado)</b>
    <p class="muted" style="margin:4px 0;font-size:13px">Estimativa fictícia para demonstração. <b>Não decide aprovação, contratação ou punição.</b> Exige seu consentimento e pode conter erros. Arquitetura pronta para futura visão computacional real.</p>
    <label class="consent"><input type="checkbox" id="attn-consent" ${S.progress.consentAten?"checked":""}> <span>Consinto com a <b>simulação visual</b> do indicador de atenção neste protótipo (nenhuma imagem é gravada ou enviada).</span></label>
    <div id="attn-panel" ${S.progress.consentAten?"":"hidden"}>
     <div style="margin-top:10px"><small class="muted">Atenção estimada (simulada)</small>${progressBar(0)}<div style="display:flex;justify-content:space-between"><b id="attn-val">-</b><small class="muted" id="attn-ev">pressione Assistir para simular</small></div></div>
     <div class="attn-grid">
      <div class="attn-card"><small class="muted">Tempo reproduzido</small><br><b id="attn-time">00:00</b></div>
      <div class="attn-card"><small class="muted">Eventos (fictícios)</small><br><b id="attn-events">0</b></div>
      <div class="attn-card"><small class="muted">Status</small><br><b id="attn-status">Aguardando</b></div>
     </div>
    </div>
   </div>
   <div class="card" style="margin-top:12px"><h3>Materiais da etapa</h3>
    ${(e.docs||[]).map(d=>{const[ab,st]=docIcon(d.tipo);return '<div class="doc-row"><div class="doc-ico" style="'+st+'">'+ab+'</div><div style="flex:1"><b>'+esc(d.nome)+'</b><br><small class="muted">'+esc(d.tipo)+' · '+esc(d.tamanho)+'</small></div><button class="btn btn-outline btn-sm" data-doc="'+esc(d.nome)+'">Visualizar</button></div>';}).join("")}
    <div class="alert info">Protótipo: os botões de documento mostram uma prévia simulada.</div>
   </div>
  </div>
  <div>
   <div class="card"><h3>Instruções</h3><p>${esc(e.instrucoes)}</p>
    <h4 style="margin:12px 0 4px">Checklist</h4>
    <div id="checklist">${(e.checklist||[]).map((c,i)=>'<label class="check-row"><input type="checkbox" data-chk="'+i+'" '+(isDone?"checked disabled":"")+'> <span>'+esc(c)+'</span></label>').join("")}</div>
    ${exam?'<h4 style="margin:14px 0 4px">Avaliação vinculada</h4><div class="alert '+(exRes&&exRes.aprovado?"ok":"warn")+'"><b>'+esc(exam.titulo)+'</b><br>'+(exRes?('Última nota: <b>'+exRes.nota+'%</b> '+(exRes.aprovado?" aprovado":"· não aprovado")+' · tentativa '+exRes.tentativas+'/'+exam.tentativasMax):'Ainda não realizada · nota mínima '+exam.notaMin+'% · '+exam.tentativasMax+' tentativas')+'</div><a class="btn btn-outline btn-block" href="#/avaliacoes/'+exam.id+'?from='+t.id+'_'+sidx+'">'+(exRes&&exRes.aprovado?"Revisar avaliação":"Realizar avaliação")+'</a>':""}
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
     ${isDone?'<button class="btn btn-outline" id="btn-unmark">Reabrir etapa</button><a class="btn btn-primary" href="#/treinamentos/'+t.id+'">Continuar trilha →</a>'
      :'<button class="btn btn-accent btn-block" id="btn-done"> Marcar como concluída</button>'}
    </div>
    ${!isDone&&exam?'<small class="muted">Dica: você pode concluir a etapa e fazer a avaliação em seguida. A avaliação aprovada conta no seu desempenho.</small>':""}
   </div>
  </div>
 </div>`;
}

function mountStep(tid, sidx){
 const api=window.TWApi, S=window.TWStore;
 // docs simulados
 document.querySelectorAll("[data-doc]").forEach(b=>b.onclick=()=>{ openModal('<div class="modal-h"><h3 style="margin:0">'+esc(b.dataset.doc)+'</h3></div><div class="modal-b"><div class="alert info">Prévia simulada - o arquivo real ficaria hospedado no storage (S3/storage) após integração do backend.</div><div class="skel" style="height:180px"></div></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Fechar</button><button class="btn btn-primary" id="m-dl"> Baixar (simulado)</button></div>'); const dl=document.getElementById("m-dl"); if(dl) dl.onclick=()=>{closeModal();toast("Download simulado iniciado.","ok");}; });
 // atenção consent
 const consent=document.getElementById("attn-consent");
 if(consent) consent.onchange=async()=>{ await api.setConsent(S.user.id, consent.checked); S.progress.consentAten=consent.checked; document.getElementById("attn-panel").hidden=!consent.checked; toast(consent.checked?"Indicador experimental ativado (simulação).":"Indicador desativado."); };
 // player simulado
 const play=document.getElementById("v-play"), fill=document.getElementById("v-fill"), tm=document.getElementById("v-time");
 let secs=0, timer=null, playing=false;
 const TOTAL=120;
 function fmt(s){ s=Math.floor(s); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); }
 function attnSim(){
  if(!S.progress.consentAten) return;
  const p = 62+Math.round(Math.random()*30);
  const ev = Math.floor(Math.random()*4);
  const v=document.getElementById("attn-val"), evEl=document.getElementById("attn-events"), st=document.getElementById("attn-status");
  if(v){ v.textContent=p+"%"; document.querySelector("#attn-panel .progress i").style.width=p+"%"; }
  if(evEl) evEl.textContent=ev+" (rosto fora do enquadramento · possível distração)";
  if(st) st.textContent = p>=80?"Atenção alta (estimativa)":p>=65?"Atenção moderada (estimativa)":"Atenção baixa (estimativa - verifique o ambiente)";
  const ae=document.getElementById("attn-ev"); if(ae) ae.textContent="amostra simulada · "+new Date().toLocaleTimeString("pt-BR");
  const at=document.getElementById("attn-time"); if(at) at.textContent=fmt(secs);
 }
  if(play) play.onclick=()=>{
   const ICO_PLAY='<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5Z"/></svg>';
   const ICO_PAUSE='<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5.5" width="3.6" height="13" rx="1"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1"/></svg>';
   const ICO_DONE='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg>';
   if(playing){ clearInterval(timer); playing=false; play.innerHTML=ICO_PLAY; api.addVideoSecs(S.user.id, tid+":"+sidx, secs); S.progress.videoSecs[tid+":"+sidx]=(S.progress.videoSecs[tid+":"+sidx]||0)+secs; toast("Progresso do vídeo salvo ("+fmt(secs)+").","ok"); secs=0; return; }
   playing=true; play.innerHTML=ICO_PAUSE;
   timer=setInterval(()=>{ secs+=1; const p=Math.min(100,secs/TOTAL*100); if(fill) fill.style.width=p+"%"; if(tm) tm.textContent=fmt(secs)+" / 02:00 (simulado)"; if(secs%4===0) attnSim(); if(secs>=TOTAL){clearInterval(timer); playing=false; play.innerHTML=ICO_DONE; toast("Vídeo simulado concluído!","ok");} },120);
  toast("Reprodução simulada iniciada. Toque novamente para pausar e salvar.");
 };
 const doneBtn=document.getElementById("btn-done");
  if(doneBtn) doneBtn.onclick=async()=>{
    const boxes=[...document.querySelectorAll("[data-chk]")];
    const marked=boxes.filter(b=>b.checked).length;
    if(boxes.length&&marked<boxes.length){
      const go=await notice({ title:"Concluir etapa?", text:"Você marcou "+marked+" de "+boxes.length+" itens do checklist. Concluir mesmo assim?", okLabel:"Concluir mesmo assim", cancelLabel:"Voltar e revisar" });
      if(!go) return;
    }
  doneBtn.disabled=true; doneBtn.textContent="Registrando…";
  await api.completeStep(S.user.id, tid, parseInt(sidx,10));
  await S.refreshSession();
  toast("Etapa concluída! Próxima liberada.","ok");
  location.hash="#/treinamentos/"+tid;
 };
 const un=document.getElementById("btn-unmark");
 if(un) un.onclick=async()=>{ await api.uncompleteStep(S.user.id, tid, parseInt(sidx,10)); await S.refreshSession(); location.reload(); };
}

async function progressPage(){
 const S=window.TWStore, api=window.TWApi;
 const trainings=await api.listTrainings();
 const asg=S.assignment;
 const t=trainings.find(x=>x.id===(asg&&asg.trainingId));
 const done=S.progress.done[t.id]||[];
 const pct=S.pct(t,done);
 const exams=Object.entries(S.progress.exams||{});
 const media=exams.length?Math.round(exams.reduce((a,[,v])=>a+v.nota,0)/exams.length):0;
 const xp=xpFor(done.length, Object.values(S.progress.exams||{}));
  const lvl=levelFor(xp);
  const approved=exams.filter(([,v])=>v.aprovado).length;
  return crumbs([["Início","#/dashboard"],["Progresso","#/progresso"]]) +
  explainBox("Seu progresso explicado", [
    "<b>Bloco 1 (4 cartões):</b> % geral, etapas, pendências e média.",
    "<b>Bloco 2 esquerda:</b> sua trilha com bolinhas numeradas.",
    "<b>Bloco 2 direita:</b> suas notas. Meta = 70%."
  ], "Tudo separado. Dúvida? Toque em Ouvir tela (Alt+A).") +
  head("Meu progresso","Visão detalhada das etapas e avaliações registradas.",'<a class="btn btn-outline btn-sm" href="#/ranking">Ranking</a> <a class="btn btn-primary btn-sm" href="#/certificado">Certificado</a>')+`
 <div class="grid kpi">
  <div class="kpi-card"><div class="kpi-ico">${icon("chart",22)}</div><div><b>${pct}%</b><span>Progresso geral · Nv ${lvl} (${xp} XP)</span></div></div>
  <div class="kpi-card"><div class="kpi-ico">${icon("check",22)}</div><div><b>${done.length}/${t.etapas.length}</b><span>Etapas concluídas</span></div></div>
  <div class="kpi-card"><div class="kpi-ico">${icon("check",22)}</div><div><b>${t.etapas.length-done.length}</b><span>Etapas pendentes</span></div></div>
  <div class="kpi-card"><div class="kpi-ico purple">${icon("trophy",22)}</div><div><b>${exams.length?media+"%":"-"}</b><span>Média (mín. 70%)</span></div></div>
 </div>
 <div class="grid c2" style="margin-top:14px">
  <div class="card"><h3>${esc(t.titulo)} - ${pct}%</h3>${progressBar(pct,"lg")}
   <div style="display:flex;gap:6px;margin:12px 0;flex-wrap:wrap">${t.etapas.map((e,i)=>'<span class="badge '+(done.includes(i)?"ok":i===nextIdx(t,done)?"info":"lock")+'" title="'+esc(e.titulo)+'">'+(done.includes(i)?" "+(i+1):i===nextIdx(t,done)?"→ "+(i+1):"○ "+(i+1))+'</span>').join("")}</div>
   <dl class="kv"><dt>Avaliações realizadas</dt><dd>${exams.length}</dd><dt>Avaliações aprovadas</dt><dd>${approved}</dd><dt>Etapas pendentes</dt><dd>${t.etapas.length-done.length}</dd><dt>Previsão da trilha</dt><dd>${esc(t.previsao)}</dd></dl>
   <div class="alert info">${pct>=100?"Trilha concluída! Você pode emitir seu certificado.":pct>=50?"Mais da metade das etapas está concluída. Continue para avançar.":"Conclua a próxima etapa para avançar na trilha."}</div>
  </div>
  <div class="card"><h3>Avaliações</h3>${exams.length?exams.map(([id,v])=>'<div class="doc-row"><div style="flex:1"><b>'+esc(window.TW_SEED.EXAMS[id]?window.TW_SEED.EXAMS[id].titulo:id)+'</b><br><small class="muted">Nota '+v.nota+'% · tentativa '+v.tentativas+' · '+esc(v.data||"")+'</small></div>'+(v.aprovado?'<span class="badge ok">Aprovado</span>':'<span class="badge bad">Reprovado</span>')+'</div>').join(""):'<p class="muted">Nenhuma avaliação realizada ainda.</p>'}<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-outline btn-sm" href="#/avaliacoes">Ver avaliações</a><a class="btn btn-outline btn-sm" href="#/ranking">Ver ranking</a></div></div>
 </div>`;
}

async function forwardingPage(){
 const S=window.TWStore;
 const asg=S.assignment;
 const f=asg.encaminhamento||{};
 const t=(await window.TWApi.listTrainings()).find(x=>x.id===asg.trainingId);
 const done=(S.progress.done[t.id]||[]).length;
 const finished = done>=t.etapas.length;
 const approvedExams = Object.values(S.progress.exams||{}).filter(v=>v.aprovado).length;
  return crumbs([["Início","#/dashboard"],["Encaminhamento","#/encaminhamento"]]) +
  explainBox("Encaminhamento - para onde ir", [
    "<b>Conclua 100%</b> para liberar o destino final.",
    "Abaixo aparecem <b>setor, local, horário, data e responsável</b>.",
    "Mudanças feitas pelo supervisor aparecem aqui na hora."
  ], "Apresente-se no local e horário indicados.") +
  head("Encaminhamento","Para onde ir após a aprovação.")+`
  ${finished?'<div class="alert ok"><b>Treinamento concluído!</b> Conteúdos · Avaliações realizadas · Requisitos cumpridos. Resultado: <b>APROVADO</b>.</div>':'<div class="alert warn">Você ainda está em treinamento ('+done+'/'+t.etapas.length+'). O encaminhamento abaixo é a <b>previsão</b> e pode ser ajustado pelo supervisor.</div>'}
  <div class="card" style="margin-top:14px">
   <div style="display:flex;gap:12px;align-items:center;margin-bottom:6px">${lottie("forward","Encaminhamento para o setor",76)}<h3 style="margin:0">PRÓXIMO PASSO - apresente-se em</h3></div>
  <dl class="kv"><dt>Funcionário</dt><dd>${esc(S.user.nome)}</dd><dt>Status</dt><dd>${finished?"Treinamento concluído ✓":"Em treinamento ("+done+"/"+t.etapas.length+")"}</dd><dt>Avaliações aprovadas</dt><dd>${approvedExams}</dd><dt>Setor</dt><dd>${esc(f.setor||"-")}</dd><dt>Local</dt><dd>${esc(f.local||"-")}</dd><dt>Horário</dt><dd>${esc(f.horario||"-")}</dd><dt>Data</dt><dd>${esc(f.data||"-")}</dd><dt>Responsável</dt><dd>${esc(f.responsavel||"-")}</dd></dl>
  <div class="alert info">Em caso de dúvidas, consulte seu supervisor. Alterações feitas por ele aparecem aqui imediatamente.</div>
 </div>`;
}

async function filesPage(){
  const files=await window.TWApi.listFiles();
  const attached=(window.TWStorage?await window.TWStorage.listAttachments():[]);
  const badge=(window.TWStorage?window.TWStorage.storageBadge():'');
  return crumbs([["Início","#/dashboard"],["Arquivos","#/arquivos"]]) +
  explainBox("Arquivos - biblioteca separada por blocos", [
    "<b>Bloco 1:</b> tabela oficial do treinamento (visualizar/baixar).",
    "<b>Bloco 2:</b> seus anexos (PDF/MP4/PNG/JPG até 120 MB).",
    "Sem R2 configurado, anexos ficam <b>neste navegador (demo)</b>."
  ], "Para produção, conecte o Worker R2. Segredos nunca ficam no navegador.") +
  head("Arquivos","Biblioteca de materiais do treinamento. "+badge,'<button class="btn btn-outline btn-sm" onclick="window.print()">Imprimir lista</button>')+
  '<div class="section-block"><h3><span class="step-num">1</span> Oficiais do treinamento</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Nome</th><th>Tipo</th><th>Tamanho</th><th>Etapa</th><th>Data</th><th>Ações</th></tr></thead><tbody>'+
  files.map(f=>{const[ab,st]=docIcon(f.tipo);return '<tr><td><div style="display:flex;gap:10px;align-items:center"><div class="doc-ico" style="'+st+'">'+ab+'</div><b>'+esc(f.nome)+'</b></div></td><td>'+esc(f.tipo)+'</td><td>'+esc(f.tamanho)+'</td><td>'+esc(f.etapa)+'</td><td>'+esc(f.data)+'</td><td><button class="btn btn-outline btn-sm" data-doc="'+esc(f.nome)+'">Visualizar</button> <button class="btn btn-ghost btn-sm" data-dl="'+esc(f.nome)+'">Baixar</button></td></tr>';}).join("")+
  '</tbody></table></div></div>'+
  '<div class="section-block"><h3><span class="step-num purple">2</span> Meus anexos (PDF / vídeo)</h3><p class="section-sub">Formatos: PDF, MP4, WebM, PNG, JPG. Máx 120 MB por arquivo.</p>'+
  '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><label class="btn btn-primary btn-sm" for="tw-attach">Anexar arquivo</label><input id="tw-attach" type="file" accept=".pdf,.mp4,.webm,.png,.jpg,.jpeg" hidden><span class="muted" id="tw-attach-msg" style="font-size:13px"></span></div>'+
  '<div id="tw-attach-list" style="margin-top:10px">'+(attached.length?attached.map(a=>'<div class="doc-row"><div style="flex:1"><b>'+esc(a.name)+'</b><br><small class="muted">'+esc(a.type||"")+' · '+Math.round((a.size||0)/1024)+' KB · '+(a.remote?"nuvem R2":"local demo")+'</small></div>'+(a.url?'<a class="btn btn-outline btn-sm" href="'+esc(a.url)+'" target="_blank" rel="noopener">Abrir</a>':"")+'</div>').join(""):'<p class="muted">Nenhum anexo ainda. Toque em <b>Anexar arquivo</b>.</p>')+'</div></div>';
}
function mountFiles(){
  document.querySelectorAll("[data-doc]").forEach(b=>b.onclick=()=>openModal('<div class="modal-h"><h3 style="margin:0">'+esc(b.dataset.doc)+'</h3></div><div class="modal-b"><div class="alert info">Prévia simulada.</div><div class="skel" style="height:160px"></div></div><div class="modal-f"><button class="btn btn-outline" onclick="window.TWUI.closeModal()">Fechar</button></div>'));
  document.querySelectorAll("[data-dl]").forEach(b=>b.onclick=()=>toast("Download simulado: "+b.dataset.dl,"ok"));
  const inp=document.getElementById("tw-attach");
  if(inp) inp.onchange=async()=>{
    const msg=document.getElementById("tw-attach-msg");
    const f=inp.files && inp.files[0];
    if(!f) return;
    try{
      if(msg) msg.textContent="Enviando "+f.name+"…";
      const rec=await window.TWStorage.uploadAttachment(f);
      toast("Anexo salvo: "+rec.name+(rec.remote?" (nuvem R2).":" (neste navegador, demo)."),"ok");
      if(window.TWUI && window.TWUI.notice) window.TWUI.notice({ title:"Anexo pronto", text:rec.name+" foi anexado com sucesso." });
      location.reload();
    }catch(e){ if(msg) msg.textContent=""; toast(e.message,"err"); }
  };
}

async function notifPage(){
 const list=await window.TWApi.listNotifications();
 const notices=await window.TWApi.listNotices();
 return head("Notificações","Avisos, atualizações e encaminhamentos.",'<button class="btn btn-outline btn-sm" id="btn-read">Marcar todas como lidas</button>')+
 '<div class="grid c2"><div class="card"><h3>Sistema</h3>'+(list.map(n=>'<div class="doc-row"><div style="flex:1"><b>'+esc(n.titulo)+'</b> '+(n.lida?'<span class="badge">lida</span>':'<span class="badge info">nova</span>')+'<br><small class="muted">'+esc(n.texto)+' · '+esc(n.tempo)+'</small></div></div>').join(""))+'</div>'+
 '<div class="card"><h3>Avisos do supervisor</h3>'+(notices.map(n=>'<div class="alert info" style="margin:8px 0"><b>'+esc(n.autor)+'</b> · '+esc(n.data)+'<br>'+esc(n.texto)+'</div>').join("")||'<p class="muted">Nenhum aviso.</p>')+'</div></div>';
}
function mountNotif(){ const b=document.getElementById("btn-read"); if(b) b.onclick=async()=>{ await window.TWApi.markAllRead(); toast("Todas marcadas como lidas.","ok"); location.reload(); }; }

async function schedulePage(){
 const s=await window.TWApi.listSchedule();
 return head("Cronograma","Treinamento de 7 dias - datas e horários.",'<button class="btn btn-outline btn-sm" onclick="window.print()"> Imprimir</button><button class="btn btn-outline btn-sm" id="btn-ical"> Exportar</button>')+'<div class="grid c2">'+s.map(d=>'<div class="sched-day"><h4>'+esc(d.dia)+'</h4><ul>'+d.itens.map(([h,ev])=>'<li><b style="min-width:52px">'+esc(h)+'</b> '+esc(ev)+'</li>').join("")+'</ul></div>').join("")+'</div>';
}

async function rankingPage(){
 const api=window.TWApi;
 const rows=await api.listRanking();
  return crumbs([["Início","#/dashboard"],["Ranking","#/ranking"]]) +
  explainBox("Ranking - quem está na frente", [
    "Quem tem mais XP fica no topo.",
    "XP = 100 por etapa; cada avaliação soma a nota e um bônus de participação ou aprovação.",
    "Etiqueta <b>você</b> mostra sua posição."
  ], "Sem competição ruim: é para motivar. Nível sobe a cada 300 XP.") +
  head("Ranking da equipe","XP por etapa + avaliações.",'<a class="btn btn-outline btn-sm" href="#/progresso">Meu progresso</a>')+
  '<div class="card"><div style="display:flex;gap:12px;align-items:center;margin-bottom:8px">'+lottie("trophy","Troféu do ranking",72)+'<h3 style="margin:0">Classificação</h3></div>'+(rows.length?rows.map((r,i)=>'<div class="rank-row"><b style="min-width:28px">'+(i+1)+'º</b><span class="avatar" style="width:30px;height:30px;font-size:12px">'+esc(r.avatarInitials)+'</span><span style="flex:1"><b>'+esc(r.nome)+'</b><br><small class="muted">'+esc(r.cargo)+'</small></span>'+(r.pct===null?"":'<span class="badge info">'+r.pct+'% da trilha</span>')+'<span class="xp-badge">'+r.xp+' XP · Nv '+r.lvl+'</span>'+(r.isCurrentUser?'<span class="badge info">você</span>':"")+'</div>').join(""):'<p class="muted">Nenhum funcionário cadastrado para o ranking.</p>')+'<div class="alert info" style="margin-top:10px">Regra: 100 XP por etapa; avaliações somam a nota e um bônus de participação ou aprovação. Nível a cada 300 XP.</div></div>';
}

async function certificatePage(){
 const S=window.TWStore, api=window.TWApi;
 const asg=S.assignment;
 const t=(await api.listTrainings()).find(x=>x.id===(asg&&asg.trainingId));
 const done=(S.progress.done[t.id]||[]).length;
 const pct=S.pct(t,done);
 const exams=Object.values(S.progress.exams||{});
 const media=exams.length?Math.round(exams.reduce((a,v)=>a+v.nota,0)/exams.length):0;
  const ok = done>=t.etapas.length;
  return crumbs([["Início","#/dashboard"],["Certificado","#/certificado"]]) +
  explainBox("Certificado - quando libero?", [
    "<b>Complete 100% das etapas</b> para liberar.",
    "Abaixo você vê o modelo. Aos 100% aparece seu nome + código.",
    "Botão branco <b>Imprimir / PDF:</b> salva ou imprime."
  ], "Código TW comprova conclusão. Leve ao supervisor.") +
  head("Certificado","Conclua 100% para liberar a impressão.",'<button class="btn btn-outline btn-sm" onclick="window.print()"> Imprimir / PDF</button>')+
  '<div style="display:flex;justify-content:center;margin-bottom:12px">'+lottie("cap","Chapéu de formatura",110)+'</div>' +
  (ok?'<div class="cert"><small style="letter-spacing:2px;font-weight:800;color:#854D0E">GRUPO NOVAVIDA · TRAINER WORK · SENAI</small><h1 style="font-family:var(--display);margin:8px 0">CERTIFICADO DE CONCLUSÃO</h1><p>Certificamos que</p><h2 style="font-family:var(--display);font-size:32px;margin:6px 0">'+esc(S.user.nome)+'</h2><p>concluiu com aproveitamento o treinamento</p><h3 style="font-family:var(--display)">'+esc(t.titulo)+' - '+t.etapas.length+' etapas · média '+media+'%</h3><p class="muted">Data: '+new Date().toLocaleDateString("pt-BR")+' · Código TW-'+esc(S.user.id.toUpperCase())+'-'+done+'/'+t.etapas.length+'</p><div style="display:flex;gap:30px;justify-content:center;margin-top:18px"><div><br>___________________<br><small>Supervisor</small></div><div><br>___________________<br><small>RH / SENAI</small></div></div></div>'
  :'<div class="alert warn">Faltam '+(t.etapas.length-done)+' etapa(s) ('+pct+'%). <a href="#/treinamentos/'+t.id+'">Continuar trilha →</a></div><div class="cert" style="opacity:.55"><h2>Modelo de certificado</h2><p>Será liberado aos 100% - com nome, trilha, média e código.</p></div>');
}

window.TWViewsFunc = { dashboard, trainingsList, trainingDetail, stepDetail, mountStep, progressPage, forwardingPage, filesPage, mountFiles, notifPage, mountNotif, schedulePage, rankingPage, certificatePage };
})();
