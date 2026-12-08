/* Views públicas: landing + login - SENAI, sem emojis, com Lotties próprias */
(function(){
"use strict";
const { esc, icon, lottie, crumbs } = window.TWUI;

function landing(){
 const demoMode=Boolean(window.TWStore.backend&&window.TWStore.backend.demoMode);
 return `
 <div class="landing-page">
  <section class="landing-hero">
   <div class="hero-copy">
    <span class="pill">FORMAÇÃO · OPERAÇÃO · DESENVOLVIMENTO</span>
    <h1>Aprendizagem organizada.<br><span class="hl">Evolução que você acompanha.</span></h1>
    <p class="lead">Organize trilhas, acompanhe o progresso e avalie a aprendizagem em um só fluxo — com uma visão clara para cada pessoa da equipe.</p>
    <div class="hero-cta">
     <a class="btn btn-primary" href="#/login">${icon("key",18)} Acessar a plataforma</a>
     ${demoMode?'<a class="btn hero-demo" href="#/login-demo">'+icon("eye",18)+' Explorar demonstração</a>':""}
     <a class="btn btn-ghost hero-link" href="#recursos">Conhecer recursos <span aria-hidden="true">↓</span></a>
    </div>
    <div class="hero-facts" aria-label="Recursos da plataforma">
     <span><b>3</b> perfis de acesso</span>
     <span><b>1</b> fluxo de acompanhamento</span>
     <span><b>100%</b> dos indicadores vêm dos registros</span>
    </div>
   </div>
   <div class="hero-visual">
    <span class="hero-visual-label">${icon("chart",16)} APRENDER · ACOMPANHAR · EVOLUIR</span>
    ${lottie("learning","Animação de aprendizagem online criada por Flowrame",300,"lottie-learning")}
    <a class="lottie-credit" href="https://lottiefiles.com/free-animation/online-learning-DAoqvAAnJE" target="_blank" rel="noopener noreferrer">Animação “Online Learning” · Flowrame / LottieFiles</a>
   </div>
  </section>

  <section class="landing-section" id="recursos">
   <div class="section-heading">
    <span class="eyebrow">UMA VISÃO COMPLETA</span>
    <h2>Do primeiro passo ao próximo desafio.</h2>
    <p>Recursos para estruturar o treinamento e dar visibilidade ao que acontece em cada etapa.</p>
   </div>
   <div class="feature-grid">
    <article class="feature"><div class="f-ico" style="background:var(--primary-50);color:var(--primary)">${icon("book",22)}</div><h3>Trilhas estruturadas</h3><p>Organize etapas, instruções e checklists por setor e função.</p></article>
    <article class="feature"><div class="f-ico" style="background:var(--accent-50);color:var(--accent)">${icon("chart",22)}</div><h3>Progresso registrado</h3><p>Veja conclusões, pendências e evolução com dados salvos no servidor.</p></article>
    <article class="feature"><div class="f-ico" style="background:var(--primary-50);color:var(--primary)">${icon("quiz",22)}</div><h3>Avaliação consistente</h3><p>Acompanhe notas e tentativas. A correção acontece no servidor.</p></article>
    <article class="feature"><div class="f-ico" style="background:var(--accent-50);color:var(--accent)">${icon("users",22)}</div><h3>Visão para cada perfil</h3><p>Funcionários, supervisores e RH veem as informações relevantes ao seu trabalho.</p></article>
    <article class="feature"><div class="f-ico" style="background:var(--primary-50);color:var(--primary)">${icon("report",22)}</div><h3>Relatórios claros</h3><p>Consulte indicadores da equipe e exporte os registros para CSV.</p></article>
    <article class="feature"><div class="f-ico" style="background:var(--accent-50);color:var(--accent)">${icon("compass",22)}</div><h3>Próximo passo definido</h3><p>Oriente o encaminhamento com setor, local, horário e responsável.</p></article>
   </div>
  </section>

  <section class="workflow-section">
   <div class="section-heading">
    <span class="eyebrow">UM FLUXO SIMPLES</span>
    <h2>Da organização ao acompanhamento.</h2>
   </div>
   <div class="workflow-grid">
    <article class="workflow-step"><span>01</span><div><h3>Estruture</h3><p>Organize setores e trilhas por função.</p></div></article>
    <article class="workflow-step"><span>02</span><div><h3>Atribua</h3><p>Defina a jornada de cada pessoa.</p></div></article>
    <article class="workflow-step"><span>03</span><div><h3>Acompanhe</h3><p>Registre etapas e avaliações.</p></div></article>
    <article class="workflow-step"><span>04</span><div><h3>Oriente</h3><p>Use os resultados para planejar o próximo passo.</p></div></article>
   </div>
  </section>

  <section class="data-trust">
   <div class="data-trust-icon">${icon("report",24)}</div>
   <div><span class="eyebrow">DADOS COM CONTEXTO</span><h2>Indicadores baseados em registros — não em estimativas.</h2>
    <p>Os painéis usam cadastros, progresso e avaliações gravados no sistema. O ambiente de demonstração contém dados fictícios; métricas reais da operação aparecem quando a empresa cadastra seus próprios dados. Não exibimos benchmarks sem fontes verificáveis.</p>
   </div>
  </section>

  <footer class="site-footer">
   <div><b class="footer-brand">TRAINER WORK</b><br><small>Plataforma de treinamento e desenvolvimento.</small></div>
   <div><b>Acesso</b><br><small><a href="#/login">Entrar com credenciais da empresa</a></small></div>
   <div><b>Ajuda</b><br><small>Acessibilidade: <b>Alt+A</b> · <a href="#/login">Fale com o RH</a></small></div>
  </footer>
 </div>`;
}

function login(){
  const demoMode=Boolean(window.TWStore.backend&&window.TWStore.backend.demoMode);
  return `
  ${crumbs([["Início","#/"],["Entrar","#/login"]])}
  <div class="login-wrap">
   <div class="login-side">
    <span class="pill">TRAINER WORK · SENAI · ACESSO CORPORATIVO</span>
    <h2 style="font-family:var(--display);font-size:30px;margin:14px 0 8px">Acesso corporativo.</h2>
    <p style="color:#C4D6DF;font-size:14px">Plataforma de treinamento da empresa. Use as credenciais fornecidas no seu setor.</p>
    <ul class="login-highlights"><li>${icon("book",18)} Trilhas organizadas por etapa</li><li>${icon("chart",18)} Progresso registrado</li><li>${icon("quiz",18)} Avaliações acompanhadas</li></ul>
    <div class="alert info" style="background:rgba(255,255,255,.09);border-color:#fff;color:#fff">Sem auto-cadastro: contas criadas pela empresa (RH). Seus dados ficam protegidos.</div>
   </div>
   <div class="login-form">
    <h2 style="margin:0;font-family:var(--display)">Entrar no sistema</h2>
    <p class="muted">Digite seu e-mail corporativo e senha.</p>
    <form id="login-form" novalidate>
     <label class="lbl" for="f-email">E-mail corporativo</label>
     <input class="input" id="f-email" type="email" autocomplete="username" placeholder="voce@empresa.com" required>
     <div style="height:10px"></div>
     <label class="lbl" for="f-pass">Senha</label>
     <input class="input" id="f-pass" type="password" autocomplete="current-password" placeholder="Sua senha" required>
     <div id="login-err" role="alert" style="margin-top:10px"></div>
     <button class="btn btn-primary btn-block" style="margin-top:12px" type="submit">Entrar no sistema</button>
    </form>
    <p style="font-size:12.5px;color:var(--faint);margin-top:14px">Esqueceu a senha ou não tem acesso? Fale com o RH da sua unidade.</p>
    ${demoMode?'<h4 style="margin:16px 0 6px;font-size:13px;letter-spacing:.5px;color:var(--muted)">CONTAS FICTÍCIAS PARA TESTE</h4><button class="demo-acct" data-email="joao@novavida.com"><span class="avatar">JS</span><span><b>Funcionário</b> - João Santos<br><small class="muted">joao@novavida.com</small></span></button><button class="demo-acct" data-email="carlos@novavida.com"><span class="avatar">CS</span><span><b>Supervisor</b> - Carlos Silva<br><small class="muted">carlos@novavida.com</small></span></button><button class="demo-acct" data-email="rh@novavida.com"><span class="avatar">PM</span><span><b>Admin / RH</b> - Paula Mendes<br><small class="muted">rh@novavida.com</small></span></button>':""}
   </div>
  </div>`;
}

function mountLogin(){
  const form = document.getElementById("login-form");
  document.querySelectorAll(".demo-acct").forEach(b=>{
   b.onclick = async ()=>{
    document.getElementById("f-email").value = b.dataset.email;
    document.getElementById("f-pass").value = "123";
    await doLogin(b.dataset.email, "123");
   };
  });
  if(form) form.onsubmit = async (e)=>{ e.preventDefault(); await doLogin(document.getElementById("f-email").value.trim(), document.getElementById("f-pass").value); };
}
async function doLogin(email, senha){
 const box = document.getElementById("login-err");
 try{
  if(box) box.innerHTML = '<div class="alert info">Verificando… aguarde.</div>';
  const u = await window.TWApi.login(email, senha);
  await window.TWStore.refreshSession();
  window.TWUI.toast("Bem-vindo(a), "+u.nome.split(" ")[0]+"!", "ok");
  location.hash = u.perfil==="funcionario" ? "#/dashboard" : u.perfil==="supervisor" ? "#/supervisor" : "#/admin";
 }catch(err){ if(box) box.innerHTML = '<div class="alert bad" role="alert">'+esc(err.message)+'</div>'; }
}

window.TWViewsPublic = { landing, login, mountLogin };
})();
