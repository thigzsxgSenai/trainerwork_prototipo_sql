/* Trainer Work - interface HTTP para o backend SQLite. */
(function(){
"use strict";

async function request(path, options){
 const settings=Object.assign({credentials:"same-origin"},options||{});
 settings.headers=Object.assign({},settings.headers||{});
 if(settings.body!==undefined){
  settings.headers["Content-Type"]="application/json";
  settings.body=JSON.stringify(settings.body);
 }
 let response;
 try{
  response=await fetch(path,settings);
 }catch(error){
  throw new Error("Não foi possível acessar o servidor. Inicie o Trainer Work com `npm start` e tente novamente.");
 }
 let result=null;
 if(response.status!==204){
  try{ result=await response.json(); }
  catch(error){ throw new Error("O servidor retornou uma resposta inválida."); }
 }
 if(!response.ok) throw new Error(result&&result.error?result.error:"Falha ao comunicar com o servidor ("+response.status+").");
 return result;
}

function id(value){ return encodeURIComponent(String(value)); }
function get(path){ return request(path); }
function post(path,body){ return request(path,{method:"POST",body}); }
function put(path,body){ return request(path,{method:"PUT",body}); }

const RestAdapter={
 async getStatus(){ return get("/api/health"); },
 async login(email,senha){ return post("/api/login",{email,senha}); },
 async logout(){ return post("/api/logout",{}); },
 async currentUser(){ return get("/api/me"); },
 async changePassword(currentPassword,newPassword){ return put("/api/me/password",{currentPassword,newPassword}); },
 async listTrainings(){ return get("/api/trainings"); },
 async getTraining(trainingId){ return get("/api/trainings/"+id(trainingId)); },
 async listSectors(){ return get("/api/sectors"); },
 async listUsers(){ return get("/api/users"); },
 async listRanking(){ return get("/api/ranking"); },
 async getUser(userId){ return get("/api/users/"+id(userId)); },
 async listExams(){ return get("/api/exams"); },
 async getExam(examId){ return get("/api/exams/"+id(examId)); },
 async listSchedule(){ return get("/api/schedule"); },
 async listFiles(){ return get("/api/files"); },
 async listNotifications(){ return get("/api/notifications"); },
 async markAllRead(){ return post("/api/notifications/read",{}); },
 async getAssignment(userId){ return get("/api/users/"+id(userId)+"/assignment"); },
 async getProgress(userId){ return get("/api/users/"+id(userId)+"/progress"); },
 async completeStep(userId,trainingId,idx){ return post("/api/users/"+id(userId)+"/progress/steps",{trainingId,idx,completed:true}); },
 async uncompleteStep(userId,trainingId,idx){ return post("/api/users/"+id(userId)+"/progress/steps",{trainingId,idx,completed:false}); },
 async submitExam(userId,examId,answers){ return post("/api/exams/"+id(examId)+"/submit",{userId,answers}); },
 async addVideoSecs(userId,examKey,seconds){ return post("/api/users/"+id(userId)+"/progress/video",{examKey,seconds}); },
 async setConsent(userId,value){ return put("/api/users/"+id(userId)+"/progress/consent",{value:!!value}); },
 async updateForwarding(userId,forwarding){ return put("/api/users/"+id(userId)+"/forwarding",forwarding); },
 async sendNotice(texto,autor){ return post("/api/notices",{texto,autor}); },
 async listNotices(){ return get("/api/notices"); },
 async addFile(file){ return post("/api/files",file); },
 async updateSchedule(schedule){ return put("/api/schedule",{schedule}); },
 async adminCreateSector(sector){ return post("/api/admin/sectors",sector); },
 async adminCreateTraining(training){ return post("/api/admin/trainings",training); },
 async adminCreateUser(user){ return post("/api/admin/users",user); },
 async recordSecurityEvent(event){ return post("/api/security-events",event); },
 async getAdminConfig(){ return get("/api/admin/config"); },
 async resetDemo(){ return post("/api/admin/demo/reset",{}); }
};

const methods=Object.keys(RestAdapter);
const TWApi={
 _adapter:RestAdapter,
 use(adapter){
  if(!adapter||methods.some(method=>typeof adapter[method]!=="function")) throw new Error("Adaptador TWApi inválido.");
  this._adapter=adapter;
 }
};
methods.forEach(method=>{
 TWApi[method]=function(){
  const adapter=TWApi._adapter;
  return adapter[method].apply(adapter,arguments);
 };
});

window.TWApi=TWApi;
})();
