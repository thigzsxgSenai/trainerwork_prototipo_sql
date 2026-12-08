/* Store de sessão + helpers de progresso */
(function(){
"use strict";
const Store = {
 user:null, assignment:null, progress:null, backend:null,
 async refreshSession(){
  this.user = await window.TWApi.currentUser();
  if(this.user && this.user.perfil==="funcionario"){
   this.assignment = await window.TWApi.getAssignment(this.user.id);
   this.progress = await window.TWApi.getProgress(this.user.id);
  } else { this.assignment=null; this.progress=null; }
  return this.user;
 },
 pct(training, doneIdx){
  if(!training||!training.etapas.length) return 0;
  const d = (doneIdx||[]).length;
  return Math.round(d/training.etapas.length*100);
 },
 sectorName(sectors, id){ const s=(sectors||[]).find(x=>x.id===id); return s?s.nome:"-"; }
};
window.TWStore = Store;
})();
