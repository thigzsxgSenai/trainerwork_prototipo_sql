/* TRAINER WORK - Avaliações: lista + execução segura + resultado detalhado */
(function(){
"use strict";
const { esc, toast, openModal, closeModal, icon, lottie, explainBox, crumbs } = window.TWUI;
const Sec = window.TWSecurity;

function fmtMs(ms){ ms=Math.max(0,Math.round(ms/1000)); return String(Math.floor(ms/60)).padStart(2,"0")+":"+String(ms%60).padStart(2,"0"); }

async function list(){
  const S=window.TWStore;
  const exams=await window.TWApi.listExams();
  const prog=S.progress.exams||{};
  return crumbs([["Início","#/dashboard"],["Avaliações","#/avaliacoes"]]) +
  explainBox("Avaliações - como passar", [
    "<b>Passo 1:</b> toque em <b>Iniciar avaliação</b>.",
    "<b>Passo 2:</b> responda todas dentro do tempo. Precisa de <b>70%</b>.",
    "<b>Passo 3:</b> revise e confirme o envio.",
    "<b>Segurança:</b> sair da tela da prova gera aviso e, se não voltar, a prova é zerada."
  ], "Tudo separado por cartão. Cada tentativa fica registrada.") +
  '<div class="page-head"><div><h1>Avaliações</h1><p>Testes por etapa. Nota mínima conforme cada prova.</p></div><div class="sp"></div>'+lottie("book","Avaliações",64)+'</div>'+
  '<div class="grid c2">'+exams.map(e=>{ const r=prog[e.id];
    return '<div class="card"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><b>'+esc(e.titulo)+'</b><p class="muted" style="margin:4px 0">'+esc(e.etapaRef)+' · '+e.perguntas.length+' questões · '+e.tentativasMax+' tentativa(s) · '+(e.duracaoMin?e.duracaoMin+" min":"sem limite")+'</p>'+(r?'<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><span class="badge '+(r.aprovado?"ok":"bad")+'">'+(r.aprovado?"✓ Aprovado "+r.nota+"%":"Reprovado "+r.nota+"%")+'</span><small class="muted">tentativa '+r.tentativas+'/'+e.tentativasMax+' · '+esc(r.data||"-")+'</small></div>':'<div style="margin:8px 0"><span class="badge warn">● Não realizada</span></div>')+'</div></div><div style="margin-top:12px;display:flex;gap:8px"><a class="btn '+(r&&r.aprovado?"btn-outline":"btn-primary")+' btn-sm" href="#/avaliacoes/'+e.id+'">'+(r&&r.aprovado?"Revisar / refazer":"Iniciar avaliação")+' →</a></div></div>';
  }).join("")+'</div>';
}

async function run(id, query){
  let ex;
  try{ ex=await window.TWApi.getExam(id); }
  catch(error){ return '<div class="page-head"><div><h1>Avaliação não encontrada</h1></div></div><div class="alert bad">'+esc(error.message)+'</div>'; }
  if(!ex) return '<div class="page-head"><div><h1>Avaliação não encontrada</h1></div></div>';
  const S=window.TWStore;
  const prev=S.progress.exams[id];
  const used=prev?prev.tentativas:0;
  if(used>=ex.tentativasMax && !(prev&&prev.aprovado))
    return '<a class="btn btn-ghost btn-sm" href="#/avaliacoes">← Voltar</a><div class="page-head"><div><h1>'+esc(ex.titulo)+'</h1><p>'+esc(ex.etapaRef)+'</p></div></div><div class="alert bad">Limite de '+ex.tentativasMax+' tentativas atingido. Fale com seu supervisor.</div>';
  const durationTxt = ex.duracaoMin? ex.duracaoMin+" min":"—";
  return '<a class="btn btn-ghost btn-sm" href="#/avaliacoes">← Voltar</a><div class="page-head"><div><h1>'+esc(ex.titulo)+'</h1><p>'+esc(ex.etapaRef)+' · '+ex.perguntas.length+' questões · nota mínima '+ex.notaMin+'% · '+durationTxt+' · tentativa '+(used+1)+'/'+ex.tentativasMax+'</p></div></div>'+
  (prev?'<div class="alert info">Última nota: <b>'+prev.nota+'%</b> '+(prev.aprovado?"✓ aprovado":"· ainda não aprovado")+' · tentativa '+prev.tentativas+'/'+ex.tentativasMax+'</div>':"")+
  '<div class="exam-wrap" id="exam-wrap">'+
  '<div id="exam-security" class="exam-security"><span class="pulse-dot" aria-hidden="true"></span><span>Modo de prova ativo — não mude de aba nem de janela</span></div>'+
  '<div class="exam-bar" id="exam-bar">'+
   '<div class="exam-bar-left"><span class="badge info" id="q-bar-badge">0/'+ex.perguntas.length+' respondidas</span><span class="badge" id="exam-flag-count">0 sinalizadas</span></div>'+
   '<div class="exam-bar-center"><div class="exam-timer" id="exam-timer">'+fmtMs((ex.duracaoMin||0)*60000)+'</div></div>'+
   '<div class="exam-bar-right"><b id="q-pos">Questão 1 de '+ex.perguntas.length+'</b></div>'+
  '</div>'+
  '<div class="progress" style="margin:8px 0"><i id="q-fill" style="width:0%"></i></div>'+
  '<div class="card" id="quiz-card">'+
   '<div id="exam-zero-banner" class="alert bad" style="display:none;margin-bottom:12px"><b>Prova zerada por segurança.</b> Você saiu da tela da prova e não retornou no prazo. <a href="#/avaliacoes">Voltar às avaliações</a></div>'+
   '<h3 id="q-text"></h3><div id="q-opts"></div>'+
   '<div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">'+
    '<button class="btn btn-outline btn-sm" id="q-flag" title="Sinalizar questão">'+icon("bulb",16)+' <span id="q-flag-label">Sinalizar questão</span></button>'+
    '<button class="btn btn-outline btn-sm" id="q-prev">← Anterior</button>'+
    '<button class="btn btn-primary btn-sm" id="q-next">Próxima →</button>'+
   '</div>'+
   '<div id="exam-autosave" class="exam-autosave">Salvo automaticamente</div>'+
  '</div>'+
  '<div id="quiz-review" class="exam-review" style="display:none"></div>'+
  '<div id="quiz-result"></div>'+
  '</div>';
}

async function mountRun(id){
  let ex;
  try{ ex=await window.TWApi.getExam(id); }
  catch(error){ toast(error.message,"err"); return; }
  if(!ex) return;
  const S=window.TWStore;
  const user=S.user;
  const n = ex.perguntas.length;
  const durationMs = (ex.duracaoMin||0)*60*1000;
  let i=0;
  const answers=new Array(n).fill(null);
  const flags=new Array(n).fill(false);
  let submitted=false;
  let securityStopped=false;
  let securityTimerInterval=null;
  const lsKey="tw_exam_ans_"+(user?user.id:"anon")+"_"+id;
  function loadPersisted(){ try{ const raw=sessionStorage.getItem(lsKey); if(raw){ const p=JSON.parse(raw); if(Array.isArray(p.answers)) answers.splice(0,n,...p.answers); if(Array.isArray(p.flags)) flags.splice(0,n,...p.flags); } }catch(e){} }
  function autoSave(){ try{ sessionStorage.setItem(lsKey, JSON.stringify({answers,flags})); }catch(e){} const el=document.getElementById("exam-autosave"); if(el){ el.textContent="Salvando…"; setTimeout(()=>{ el.textContent="Salvo automaticamente"; },1400); } }
  const qT=document.getElementById("q-text"), qO=document.getElementById("q-opts"), qP=document.getElementById("q-pos"), qF=document.getElementById("q-fill"), qN=document.getElementById("q-next"), qPr=document.getElementById("q-prev"), badge=document.getElementById("q-bar-badge"), flagBtn=document.getElementById("q-flag"), flagLbl=document.getElementById("q-flag-label"), flagCnt=document.getElementById("exam-flag-count"), timerEl=document.getElementById("exam-timer"), zeroBanner=document.getElementById("exam-zero-banner"), reviewEl=document.getElementById("quiz-review"), resultEl=document.getElementById("quiz-result"), securityEl=document.getElementById("exam-security"), wrap=document.getElementById("exam-wrap");
  document.body.classList.add("tw-exam-focus");
  function answeredCount(){ return answers.filter(a=>a!==null).length; }
  function flaggedCount(){ return flags.filter(f=>f).length; }
  function render(){ if(submitted||securityStopped) return; const p=ex.perguntas[i]; qT.textContent=(i+1)+". "+p.q; qP.textContent="Questão "+(i+1)+" de "+n; qF.style.width=Math.round(i/n*100)+"%"; badge.textContent=answeredCount()+"/"+n+" respondidas"; flagCnt.textContent=flaggedCount()+" sinalizada"+(flaggedCount()!==1?"s":""); qO.innerHTML=""; const letras=["A","B","C","D","E","F"]; p.opts.forEach((op,k)=>{ const b=document.createElement("button"); b.className="quiz-opt"+(answers[i]===k?" sel":"")+(flags[i]?" flag":""); b.innerHTML="<b>"+letras[k]+")</b> "+esc(op)+(flags[i]?' <span class="opt-flag" aria-hidden="true">⚑</span>':""); b.onclick=()=>{ if(submitted||securityStopped) return; answers[i]=k; autoSave(); render(); }; qO.appendChild(b); }); qN.disabled=answers[i]===null||securityStopped; qPr.disabled=i===0||securityStopped; flagBtn.disabled=securityStopped; flagBtn.setAttribute("aria-pressed",flags[i]?"true":"false"); flagLbl.textContent=flags[i]?"Remover sinalização":"Sinalizar questão"; qN.textContent=i===n-1?"Finalizar e revisar ✓":"Próxima →"; const st=Sec.state(); if(st.zeroed){ applyZeroedUI(); return; } if(securityEl) securityEl.style.display="flex"; }
  function applyZeroedUI(){ securityStopped=true; submitted=true; document.body.classList.add("tw-exam-zeroed"); if(zeroBanner) zeroBanner.style.display="block"; if(qN) qN.disabled=true; if(qPr) qPr.disabled=true; if(flagBtn) flagBtn.disabled=true; document.querySelectorAll("#quiz-card .quiz-opt").forEach(b=>b.disabled=true); if(timerEl){ timerEl.textContent="00:00"; timerEl.classList.add("timer-zeroed"); } toast("Prova zerada por saída da tela da prova (segurança).","err"); }
  function startTimer(){ if(!durationMs) return; let started=Date.now(); if(timerEl) timerEl.textContent=fmtMs(durationMs); securityTimerInterval=setInterval(()=>{ const remaining=Math.max(0,durationMs-(Date.now()-started)); if(timerEl){ timerEl.textContent=fmtMs(remaining); timerEl.style.color=remaining<=60000?"var(--danger)":""; if(remaining<=0) timerEl.classList.add("timer-zeroed"); } if(remaining<=0){ clearInterval(securityTimerInterval); securityTimerInterval=null; } },1000); }
  function openReview(){ let html='<div class="review-head"><h3 style="margin:0 0 6px">Revisar antes de finalizar</h3><p class="muted" style="margin:0">Responda as pendentes ou confirme o envio.</p></div>'; html+='<div class="review-grid">'+ex.perguntas.map((p,k)=>{ const ans=answers[k]; const status=ans===null?"não respondida":(flags[k]?"respondida · sinalizada":"respondida"); const cls=ans===null?"review-empty":(flags[k]?"review-flag":"review-ok"); return '<div class="review-item '+cls+'"><div class="review-num">'+(k+1)+'</div><div class="review-txt">'+esc(p.q).slice(0,60)+(esc(p.q).length>60?"…":"")+'</div><span class="review-status">'+status+'</span><button class="btn btn-outline btn-sm review-jump" data-q="'+k+'">Ir para questão</button></div>'; }).join("")+'</div>'; html+='<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap"><a class="btn btn-outline btn-sm" id="review-continue">Continuar respondendo</a>'+(answeredCount()===n?'<button class="btn btn-primary btn-sm" id="review-submit">Confirmar e finalizar avaliação</button>':'<button class="btn btn-primary btn-sm" id="review-submit" disabled>Responda todas antes de finalizar</button>')+'</div>'; reviewEl.innerHTML=html; reviewEl.style.display="block"; reviewEl.scrollIntoView({behavior:"smooth",block:"start"}); document.querySelectorAll(".review-jump").forEach(b=>{ b.onclick=()=>{ const k=parseInt(b.dataset.q,10); i=k; reviewEl.style.display="none"; render(); document.getElementById("quiz-card").scrollIntoView({behavior:"smooth",block:"start"}); }; }); document.getElementById("review-continue").onclick=()=>{ reviewEl.style.display="none"; }; const rs=document.getElementById("review-submit"); if(rs){ rs.disabled=answeredCount()!==n; rs.onclick=async()=>{ if(answers.some(a=>a===null)){ toast("Responda todas as questões antes de finalizar.","warn"); return; } reviewEl.style.display="none"; await finalSubmit(); }; } }
  async function finalSubmit(){ if(submitted||Sec.isZeroed()) return; submitted=true; qN.disabled=true; clearInterval(securityTimerInterval); securityTimerInterval=null; Sec.pause(); qN.textContent="Corrigindo…"; const res=await window.TWApi.submitExam(window.TWStore.user.id,id,answers); await window.TWStore.refreshSession(); try{ const stt=Sec.state(); await window.TWApi.recordSecurityEvent({tipo:"finalizacao_prova",examId:id,userId:user.id,nota:res.nota,aprovado:res.aprovado,acertos:res.acertos,total:res.total,tentativasUsadas:(window.TWStore.progress.exams[id]||{tentativas:0}).tentativas,violacoes:stt.violations,tempoForaMs:stt.awayAccumMs,zerada:stt.zeroed}); }catch(e){ console.warn("[TWSecurity] registro de auditoria falhou",e); } const ok=res.aprovado; const htmlWrongRight=ex.perguntas.map((q,k)=>{ const userAns=answers[k]; const isRight=userAns===res.gabarito[k]; const cls=userAns===null?"unanswered":(isRight?"right":"wrong"); const letras=["A","B","C","D","E","F"]; return '<div class="result-item '+cls+'"><div class="result-head"><span class="result-num">Q'+(k+1)+'</span><span class="result-badge '+(userAns===null?"unanswered":(isRight?"ok":"bad"))+'">'+(userAns===null?"não respondida":(isRight?"correta":"errada"))+'</span>'+(flags[k]?'<span class="badge warn" style="font-size:10px;margin-left:6px">sinalizada</span>':"")+'</div><div class="result-q">'+esc(q.q)+'</div><div class="result-opts">'+q.opts.map((op,m)=>{ const mark=m===res.gabarito[k]?' result-correct':(userAns===m&&!isRight?' result-wrong':''); return '<div class="result-opt'+mark+'"><span class="opt-letra">'+letras[m]+')</span> '+esc(op)+(m===res.gabarito[k]?' <span class="ok-tag">resposta correta</span>':"")+'</div>'; }).join("")+'</div>'+(userAns===null?'<div class="result-note">Você não respondeu esta questão.</div>':"")+'</div>'; }).join(""); resultEl.innerHTML='<div class="card result-card" style="border-width:2px;'+(ok?"border-color:#16A34A":"border-color:#DC2626")+'"><div style="text-align:center;padding:10px"><div style="font-size:44px;line-height:1">'+(ok?"✓":"✗")+'</div><h2 style="margin:8px 0">'+(ok?"APROVADO":"NÃO APROVADO")+'</h2><p class="muted">Nota: <b style="font-size:24px;color:'+(ok?"var(--success)":"var(--danger)")+'">'+res.nota+'%</b> · '+res.acertos+'/'+res.total+' acertos · mínima '+ex.notaMin+'%</p></div><h3 style="margin-top:14px">Detalhe por questão</h3><div class="result-list">'+htmlWrongRight+'</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px"><a class="btn btn-outline" href="#/avaliacoes">Ver avaliações</a><a class="btn btn-primary" href="#/dashboard">Voltar ao dashboard</a>'+(!ok?'<button class="btn btn-accent" id="q-retry">Tentar novamente</button>':"")+'</div>'+(!ok?'<p class="muted" style="margin-top:8px;text-align:center">Você tem mais tentativas dentro do limite ('+ex.tentativasMax+'). Revise os materiais da etapa.</p>':"")+'</div>'; resultEl.scrollIntoView({behavior:"smooth"}); toast(ok?"Avaliação aprovada com "+res.nota+"%!":"Nota "+res.nota+"% - revise e tente de novo.",ok?"ok":"warn"); const rt=document.getElementById("q-retry"); if(rt) rt.onclick=()=>{ sessionStorage.removeItem(lsKey); location.reload(); }; Sec.endExam(); document.body.classList.remove("tw-exam-focus"); }
  qN.onclick=async()=>{ if(submitted||securityStopped||Sec.isZeroed()) return; if(answers[i]===null){ toast("Selecione uma resposta antes de continuar.","warn"); return; } if(i<n-1){ i++; render(); document.getElementById("quiz-card").scrollIntoView({behavior:"smooth",block:"start"}); return; } openReview(); };
  qPr.onclick=()=>{ if(submitted||securityStopped||Sec.isZeroed()) return; if(i>0){ i--; render(); } };
  flagBtn.onclick=()=>{ if(submitted||securityStopped||Sec.isZeroed()) return; flags[i]=!flags[i]; autoSave(); render(); };
  Sec.on("warn",(d)=>{ console.log("[TWSecurity] aviso de saída",d); });
  Sec.on("zero",(d)=>{ applyZeroedUI(); });
  Sec.on("returned",()=>{ render(); });
  Sec.startExam({examId:id,userId:user.id,durationMs});
  startTimer(); loadPersisted(); render();
  window.addEventListener("beforeunload",(e)=>{ if(!submitted&&!Sec.isZeroed()){ const msg="Saindo agora pode zerar sua prova. Finalize ou volte para a tela da prova."; e.preventDefault(); e.returnValue=msg; return msg; } },{passive:false});
}

window.TWViewsAv = { list, run, mountRun, onExamZeroed:function(){ location.hash="#/avaliacoes"; toast("Prova zerada por segurança. Fale com seu supervisor para nova tentativa.","err"); } };

})();
