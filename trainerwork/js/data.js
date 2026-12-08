/* TRAINER WORK - conteúdo inicial de demonstração. O estado operacional fica no SQLite. */
(function(){
"use strict";

const SECTORS = [
 { id:"set-caixa", nome:"Caixa", responsavel:"Mariana Lima", membros:14, cor:"#1D4ED8" },
 { id:"set-estoque", nome:"Estoque", responsavel:"Carlos Silva", membros:11, cor:"#B45309" },
 { id:"set-reposicao", nome:"Reposição", responsavel:"Carlos Silva", membros:18, cor:"#12937E" },
 { id:"set-adm", nome:"Administrativo", responsavel:"Ana Paula", membros:7, cor:"#6D28D9" },
 { id:"set-atend", nome:"Atendimento", responsavel:"Rafael Souza", membros:9, cor:"#0E4C61" }
];

const USERS = [
 { id:"u-joao", nome:"João Santos", email:"joao@novavida.com", perfil:"funcionario", cargo:"Auxiliar de Reposição", setorId:"set-reposicao", unidade:"Unidade 02 - Centro", avatarInitials:"JS", dataAdmissao:"02/10/2026" },
 { id:"u-maria", nome:"Maria Oliveira", email:"maria@novavida.com", perfil:"funcionario", cargo:"Operadora de Caixa", setorId:"set-caixa", unidade:"Unidade 01 - Norte", avatarInitials:"MO", dataAdmissao:"03/10/2026" },
 { id:"u-pedro", nome:"Pedro Almeida", email:"pedro@novavida.com", perfil:"funcionario", cargo:"Auxiliar de Estoque", setorId:"set-estoque", unidade:"Unidade 02 - Centro", avatarInitials:"PA", dataAdmissao:"01/10/2026" },
 { id:"u-ana", nome:"Ana Costa", email:"ana@novavida.com", perfil:"funcionario", cargo:"Atendente", setorId:"set-atend", unidade:"Unidade 01 - Norte", avatarInitials:"AC", dataAdmissao:"04/10/2026" },
 { id:"u-lucas", nome:"Lucas Ferreira", email:"lucas@novavida.com", perfil:"funcionario", cargo:"Auxiliar Administrativo", setorId:"set-adm", unidade:"Matriz", avatarInitials:"LF", dataAdmissao:"05/10/2026" },
 { id:"u-carlos", nome:"Carlos Silva", email:"carlos@novavida.com", perfil:"supervisor", cargo:"Supervisor de Operações", setorId:"set-reposicao", unidade:"Unidade 02 - Centro", avatarInitials:"CS", dataAdmissao:"10/01/2023" },
 { id:"u-rh", nome:"Paula Mendes", email:"rh@novavida.com", perfil:"admin", cargo:"Gerente de RH", setorId:"set-adm", unidade:"Matriz", avatarInitials:"PM", dataAdmissao:"15/03/2021" }
];

const TRAININGS = [
 {
  id:"t-integracao", titulo:"Integração - Novo Funcionário", descricao:"Cultura, regras, segurança e procedimentos essenciais para o início na empresa.",
  setor:"Todos os setores", duracao:"7 dias", status:"ativo", inicio:"07/10/2026", previsao:"15/10/2026", cor:"#0E4C61",
  etapas:[
   { dia:"DIA 1", titulo:"Boas-vindas e cultura da empresa", descricao:"Conheça a história do Grupo NovaVida, missão, valores e estrutura das unidades.", video:{titulo:"Boas-vindas ao Grupo NovaVida", duracao:"08:24"}, docs:[{nome:"Manual de boas-vindas.pdf",tipo:"PDF",tamanho:"2,4 MB"},{nome:"Código de conduta.pdf",tipo:"PDF",tamanho:"1,1 MB"}], instrucoes:"Assista ao vídeo institucional e leia o manual. Anote dúvidas para o supervisor.", checklist:["Assistir ao vídeo de boas-vindas","Ler o manual do colaborador","Conhecer o organograma"], avaliacaoId:null },
   { dia:"DIA 2", titulo:"Regras, segurança euniformes", descricao:"Normas internas, segurança do trabalho, EPIs e procedimentos de emergência.", video:{titulo:"Segurança e normas internas", duracao:"12:10"}, docs:[{nome:"Normas de segurança.pdf",tipo:"PDF",tamanho:"3,2 MB"}], instrucoes:"Atenção aos procedimentos de emergência e rotas de fuga da sua unidade.", checklist:["Assistir ao vídeo de segurança","Identificar saídas de emergência","Responder avaliação do dia"], avaliacaoId:"av-seguranca" },
   { dia:"DIA 3", titulo:"Conhecendo o setor", descricao:"Rotina do setor, equipamentos, organização e responsabilidades da função.", video:{titulo:"Tour pelo setor de atuação", duracao:"10:05"}, docs:[{nome:"Rotina do setor.pdf",tipo:"PDF",tamanho:"1,8 MB"}], instrucoes:"Observe a rotina e registre os horários de cada atividade.", checklist:["Assistir ao tour do setor","Mapear rotina diária"], avaliacaoId:null },
   { dia:"DIA 4", titulo:"Procedimentos operacionais", descricao:"Passo a passo das tarefas, padrões de qualidade e checklists de execução.", video:{titulo:"Procedimentos na prática", duracao:"14:42"}, docs:[{nome:"POP - Procedimentos.pdf",tipo:"PDF",tamanho:"4,0 MB"},{nome:"Checklist de qualidade.xlsx",tipo:"XLSX",tamanho:"0,4 MB"}], instrucoes:"Execute mentalmente cada procedimento antes da avaliação.", checklist:["Assistir aos procedimentos","Revisar POP"], avaliacaoId:"av-proc" },
   { dia:"DIA 5", titulo:"Atendimento ao cliente", descricao:"Padrão de atendimento, comunicação, postura e resolução de conflitos.", video:{titulo:"Atendimento que fideliza", duracao:"09:37"}, docs:[{nome:"Guia de atendimento.pdf",tipo:"PDF",tamanho:"1,5 MB"}], instrucoes:"Pratique a abordagem padrão com um colega.", checklist:["Assistir ao vídeo de atendimento","Simular abordagem"], avaliacaoId:null },
   { dia:"DIA 6", titulo:"Sistema interno e prática supervisionada", descricao:"Operação do sistema, registros, baixas e prática acompanhada.", video:{titulo:"Sistema interno - do básico ao avançado", duracao:"16:20"}, docs:[{nome:"Manual do sistema.pdf",tipo:"PDF",tamanho:"5,1 MB"}], instrucoes:"Acesse o ambiente de treino do sistema e execute as 5 operações básicas.", checklist:["Assistir ao tutorial do sistema","Executar operações no ambiente de treino"], avaliacaoId:"av-sistema" },
   { dia:"DIA 7", titulo:"Avaliação final e encaminhamento", descricao:"Revisão geral, avaliação final e encaminhamento ao setor de atuação.", video:{titulo:"Revisão final", duracao:"07:15"}, docs:[{nome:"Resumo geral.pdf",tipo:"PDF",tamanho:"0,9 MB"}], instrucoes:"Revise os resumos e realize a avaliação final com atenção.", checklist:["Revisar resumos","Realizar avaliação final"], avaliacaoId:"av-final" }
  ]
 },
 { id:"t-seguranca", titulo:"Segurança no Trabalho", descricao:"NRs aplicáveis, prevenção de acidentes e uso correto de EPIs.", setor:"Operacional", duracao:"2 dias", status:"ativo", inicio:"07/10/2026", previsao:"09/10/2026", cor:"#B45309",
  etapas:[
   { dia:"DIA 1", titulo:"Riscos e prevenção", descricao:"Mapeamento de riscos por área.", video:{titulo:"Riscos no varejo", duracao:"09:00"}, docs:[{nome:"Mapa de riscos.pdf",tipo:"PDF",tamanho:"1,2 MB"}], instrucoes:"Identifique 3 riscos do seu setor.", checklist:["Assistir aula","Mapear riscos"], avaliacaoId:"av-seguranca" },
   { dia:"DIA 2", titulo:"EPIs e emergências", descricao:"Uso de EPIs e plano de emergência.", video:{titulo:"EPIs na prática", duracao:"07:44"}, docs:[{nome:"Guia de EPIs.pdf",tipo:"PDF",tamanho:"1,0 MB"}], instrucoes:"Teste os EPIs do seu setor.", checklist:["Testar EPIs","Responder quiz"], avaliacaoId:null }
  ]},
 { id:"t-atendimento", titulo:"Atendimento ao Cliente", descricao:"Jornada do cliente, comunicação e pós-venda.", setor:"Atendimento / Caixa", duracao:"3 dias", status:"ativo", inicio:"08/10/2026", previsao:"11/10/2026", cor:"#12937E",
  etapas:[
   { dia:"DIA 1", titulo:"Padrão de abordagem", descricao:"Scripts e postura.", video:{titulo:"Abordagem padrão", duracao:"06:30"}, docs:[{nome:"Script de abordagem.pdf",tipo:"PDF",tamanho:"0,6 MB"}], instrucoes:"Treine o script em voz alta.", checklist:["Assistir","Treinar script"], avaliacaoId:null },
   { dia:"DIA 2", titulo:"Objeções e conflitos", descricao:"Técnicas de desescalada.", video:{titulo:"Lidando com conflitos", duracao:"11:12"}, docs:[{nome:"Guia de conflitos.pdf",tipo:"PDF",tamanho:"1,3 MB"}], instrucoes:"Estude os 4 passos de desescalada.", checklist:["Assistir","Estudar guia"], avaliacaoId:"av-proc" },
   { dia:"DIA 3", titulo:"Fidelização", descricao:"Pós-venda e encantamento.", video:{titulo:"Cliente fiel", duracao:"08:05"}, docs:[{nome:"Playbook fidelização.pdf",tipo:"PDF",tamanho:"0,8 MB"}], instrucoes:"Proponha 1 ação de fidelização.", checklist:["Assistir","Propor ação"], avaliacaoId:null }
  ]},
 { id:"t-pop", titulo:"Procedimentos Operacionais", descricao:"POPs de reposição, precificação, validade e inventário.", setor:"Estoque / Reposição", duracao:"3 dias", status:"ativo", inicio:"07/10/2026", previsao:"10/10/2026", cor:"#1D4ED8",
  etapas:[
   { dia:"DIA 1", titulo:"Reposição e frente de loja", descricao:"Padrão de gôndola e PEPS.", video:{titulo:"Reposição eficiente", duracao:"10:50"}, docs:[{nome:"POP reposição.pdf",tipo:"PDF",tamanho:"2,0 MB"}], instrucoes:"Aplique o PEPS em 1 gôndola.", checklist:["Assistir","Aplicar PEPS"], avaliacaoId:null },
   { dia:"DIA 2", titulo:"Validades e precificação", descricao:"Controle de validade e etiquetas.", video:{titulo:"Validades sem erro", duracao:"09:20"}, docs:[{nome:"Guia de validades.pdf",tipo:"PDF",tamanho:"1,1 MB"}], instrucoes:"Conferir 20 itens.", checklist:["Assistir","Conferir itens"], avaliacaoId:"av-proc" }
  ]},
 { id:"t-sistema", titulo:"Sistema Interno (PDV & Estoque)", descricao:"Operação de PDV, sangria, troca e consulta de estoque.", setor:"Caixa / Administrativo", duracao:"2 dias", status:"rascunho", inicio:"13/10/2026", previsao:"15/10/2026", cor:"#6D28D9",
  etapas:[
   { dia:"DIA 1", titulo:"PDV básico", descricao:"Abertura, venda e fechamento.", video:{titulo:"PDV do zero", duracao:"13:00"}, docs:[{nome:"Manual PDV.pdf",tipo:"PDF",tamanho:"2,8 MB"}], instrucoes:"Simular 3 vendas.", checklist:["Assistir","Simular vendas"], avaliacaoId:"av-sistema" }
  ]}
];

const EXAMS = {
 "av-seguranca":{ id:"av-seguranca", titulo:"Avaliação - Segurança e Normas", etapaRef:"Integração · Dia 2", tentativasMax:3, notaMin:70, perguntas:[
  { q:"Qual é o procedimento correto ao identificar um risco de acidente?", opts:["Ignorar, pois outro colaborador resolverá","Sinalizar o local e comunicar o supervisor imediatamente","Esperar o fim do turno para avisar","Registrar apenas se houver acidente"] },
  { q:"Sobre EPIs, é correto afirmar:", opts:["São opcionais para funcionários experientes","Devem ser usados apenas em auditorias","São obrigatórios e o uso deve seguir a orientação do setor","Podem ser substituídos por uniformes comuns"] },
  { q:"Em caso de princípio de incêndio, a primeira ação é:", opts:["Tentar apagar sozinho sem avisar ninguém","Acionar o alarme e seguir a rota de fuga orientada","Pegar pertences pessoais antes de sair","Voltar para buscar colegas em outra área"] },
  { q:"A rota de fuga da unidade deve ser:", opts:["Conhecida por todos os colaboradores","Conhecida apenas pela gerência","Consultada somente em emergências reais","Memorizada apenas pelo supervisor"] }
 ]},
 "av-proc":{ id:"av-proc", titulo:"Avaliação - Procedimentos Básicos", etapaRef:"Integração · Dia 4", tentativasMax:3, notaMin:70, perguntas:[
  { q:"O método PEPS (primeiro que entra, primeiro que sai) serve para:", opts:["Organizar a escala de folgas","Garantir giro correto e evitar vencimentos","Acelerar apenas o caixa","Reduzir o número de etiquetas"] },
  { q:"Ao encontrar um produto com etiqueta divergente, você deve:", opts:["Vender pelo preço da etiqueta sem checar","Corrigir no sistema e sinalizar ao supervisor","Deixar para o próximo turno","Remover a etiqueta"] },
  { q:"O checklist de qualidade deve ser preenchido:", opts:["Apenas quando houver auditoria","Ao final de cada rotina, com evidências","Uma vez por mês","Somente pelo supervisor"] },
  { q:"Frente de loja desorganizada impacta:", opts:["Apenas a estética","Vendas, ruptura e experiência do cliente","Somente o estoque","Apenas o administrativo"] },
  { q:"Inventário rotativo tem como objetivo:", opts:["Contar tudo uma vez ao ano","Detectar divergências cedo e manter acuracidade","Substituir o sistema","Aumentar o estoque"] }
 ]},
 "av-sistema":{ id:"av-sistema", titulo:"Avaliação - Sistema Interno", etapaRef:"Integração · Dia 6", tentativasMax:2, notaMin:70, perguntas:[
  { q:"Para estornar uma venda no PDV é necessário:", opts:["Apenas cancelar na tela","Autorização conforme perfil e registro do motivo","Refazer a venda por cima","Desligar o terminal"] },
  { q:"A consulta de estoque deve ser feita:", opts:["Sempre pelo sistema antes de informar o cliente","Apenas de cabeça","Somente no fim do dia","Nunca, para não gerar expectativa"] },
  { q:"Sangria de caixa serve para:", opts:["Retirar valores por segurança seguindo o procedimento","Retirar troco livremente","Fechar o caixa mais cedo","Antecipar o salário"] }
 ]},
 "av-final":{ id:"av-final", titulo:"Avaliação Final - Integração", etapaRef:"Integração · Dia 7", tentativasMax:2, notaMin:70, perguntas:[
  { q:"Qual é a missão central do Grupo NovaVida?", opts:["Vender a qualquer custo","Atender com excelência, com operação segura e padronizada","Reduzir custos ignorando processos","Priorizar apenas o lucro trimestral"] },
  { q:"Diante de um cliente insatisfeito, a conduta padrão é:", opts:["Ouvir, acolher, resolver dentro da alçada e escalar se preciso","Discutir para provar o ponto","Ignorar e chamar outro colega","Pedir que volte outro dia"] },
  { q:"Sobre segurança, marque a correta:", opts:["Atalhos são aceitáveis se economizarem tempo","Seguir o POP mesmo sob pressão","EPIs só em visitas","Rota de fuga é opcional"] },
  { q:"No sistema, toda movimentação deve:", opts:["Ser registrada para rastreabilidade","Ser feita de memória","Ser pulada em dias de pico","Depender só do supervisor"] },
  { q:"Após concluir o treinamento, o colaborador deve:", opts:["Aguardar contato sem verificar o sistema","Apresentar-se no setor/horário indicados no encaminhamento","Escolher sozinho outro setor","Faltar no primeiro dia"] }
 ]}
};

const SCHEDULE = [
 { dia:"DIA 01 - 07/10", itens:[["08:00","Integração e boas-vindas"],["10:00","Vídeo institucional"],["14:00","Leitura do manual"]] },
 { dia:"DIA 02 - 08/10", itens:[["08:00","Segurança do trabalho"],["10:00","Procedimentos de emergência"],["14:00","Avaliação de segurança"]] },
 { dia:"DIA 03 - 09/10", itens:[["08:00","Tour pelo setor"],["10:00","Rotina e equipamentos"],["14:00","Prática assistida"]] },
 { dia:"DIA 04 - 10/10", itens:[["08:00","POPs"],["10:00","Checklist de qualidade"],["14:00","Avaliação de procedimentos"]] },
 { dia:"DIA 05 - 11/10", itens:[["08:00","Atendimento ao cliente"],["10:00","Simulações"],["14:00","Feedback"]] },
 { dia:"DIA 06 - 13/10", itens:[["08:00","Sistema interno"],["10:00","Ambiente de treino"],["14:00","Avaliação do sistema"]] },
 { dia:"DIA 07 - 14/10", itens:[["08:00","Revisão geral"],["10:00","Avaliação final"],["14:00","Resultado e encaminhamento"]] }
];

const FILES_LIB = [
 { nome:"Manual de boas-vindas.pdf", tipo:"PDF", tamanho:"2,4 MB", etapa:"Dia 1", data:"07/10/2026" },
 { nome:"Código de conduta.pdf", tipo:"PDF", tamanho:"1,1 MB", etapa:"Dia 1", data:"07/10/2026" },
 { nome:"Normas de segurança.pdf", tipo:"PDF", tamanho:"3,2 MB", etapa:"Dia 2", data:"07/10/2026" },
 { nome:"POP - Procedimentos.pdf", tipo:"PDF", tamanho:"4,0 MB", etapa:"Dia 4", data:"07/10/2026" },
 { nome:"Guia de atendimento.pdf", tipo:"PDF", tamanho:"1,5 MB", etapa:"Dia 5", data:"07/10/2026" },
 { nome:"Manual do sistema.pdf", tipo:"PDF", tamanho:"5,1 MB", etapa:"Dia 6", data:"07/10/2026" },
 { nome:"Apresentação institucional.pptx", tipo:"PPTX", tamanho:"8,7 MB", etapa:"Dia 1", data:"06/10/2026" },
 { nome:"Tour da loja - vídeo.mp4", tipo:"MP4", tamanho:"124 MB", etapa:"Dia 3", data:"06/10/2026" }
];

const SEED_NOTIFICATIONS = [
 { id:"n1", titulo:"Treinamento atualizado", texto:"O Dia 4 ganhou um novo checklist de qualidade.", tempo:"há 2h", lida:false },
 { id:"n2", titulo:"Nova avaliação disponível", texto:"Avaliação de Procedimentos Básicos liberada.", tempo:"há 5h", lida:false },
 { id:"n3", titulo:"Aviso do supervisor", texto:"Carlos: tragam o crachá provisório amanhã.", tempo:"ontem", lida:true }
];

const SEED_ASSIGNMENTS = {
 "u-joao":{ trainingId:"t-integracao", concluidoAte:3, encaminhamento:{ setor:"Reposição", local:"Unidade 02 - Centro", horario:"08:00", data:"15/10/2026", responsavel:"Carlos Silva" } },
 "u-maria":{ trainingId:"t-integracao", concluidoAte:2, encaminhamento:{ setor:"Caixa", local:"Unidade 01 - Norte", horario:"09:00", data:"15/10/2026", responsavel:"Mariana Lima" } },
 "u-pedro":{ trainingId:"t-pop", concluidoAte:1, encaminhamento:{ setor:"Estoque", local:"Unidade 02 - Centro", horario:"08:00", data:"16/10/2026", responsavel:"Carlos Silva" } },
 "u-ana":{ trainingId:"t-atendimento", concluidoAte:0, encaminhamento:{ setor:"Atendimento", local:"Unidade 01 - Norte", horario:"10:00", data:"16/10/2026", responsavel:"Rafael Souza" } },
 "u-lucas":{ trainingId:"t-sistema", concluidoAte:0, encaminhamento:{ setor:"Administrativo", local:"Matriz", horario:"08:30", data:"17/10/2026", responsavel:"Ana Paula" } }
};

window.TW_SEED = { SECTORS, USERS, TRAININGS, EXAMS, SCHEDULE, FILES_LIB, SEED_NOTIFICATIONS, SEED_ASSIGNMENTS };
})();
