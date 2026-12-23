// Catálogo visual da prévia. Visibilidade de atalho e autorização são independentes.
const PDSidebar=(()=>{
 const groups={
  'Estúdio':[
   ['copy','Copys','PenLine','Nix','Escolher o tom e preparar um texto.',['Legenda','Carrossel','Roteiro','Manifesto']],
   ['art','Arte digital','Image','Iro','Orientar a criação da imagem.',['Retrato','Paisagem','Quadrado']],
   ['edit','Edição gráfica','Crop','Raku','Preparar o ajuste da peça.',['Reenquadrar','Ajustar cores','Trocar assinatura']],
   ['voice','Locução e trilha','AudioLines','Zumi','Planejar voz, música e duração.',['Narração','Trilha','Narração e trilha'],'Serviço'],
   ['video','Vídeos','Clapperboard','Zumi','Preparar cenas, ritmo e formato final.',['Vertical','Horizontal','Quadrado'],'Serviço'],
   ['cuts','Cortes inteligentes','Scissors','Oru','Receba uma seleção de trechos do vídeo com início, fim e sugestão de título.',['Melhores trechos','Falas','Versão curta'],'Plano'],
   ['design','Pontodot Design','Palette','Nix','Reunir materiais e definir a aplicação da marca.',['Identidade','Layout','Manual de marca']],
   ['models','Modelos e padrões','LayoutGrid','Sago','Definir a estrutura do próximo trabalho.',['Briefing','Planilha','Checklist']]
  ],
  'Digital':[
   ['social','Social','Social','Muru','Planejar conteúdo para um canal.',['Feed','Stories','Reels','Calendário']],
   ['campaign','Campanhas','Ads','Sumi','Preparar público e objetivo da campanha.',['Alcance','Cadastros','Vendas']],
   ['seo','SEO','Seo','Nami','Revisar páginas e palavras-chave.',['Diagnóstico','Títulos','Descrição']],
   ['qr','QR Codes','Qr','Taro','Preparar um código para uma ação.',['Página','Contato','Evento']],
   ['zap','Zap','Zap','Gigi','Organizar um atendimento.',['Primeiro contato','Retorno','Resposta rápida']],
   ['publicar','Publicação','Publish','Muru','Organizar a fila editorial.',['Calendário','Legenda','Revisão']],
   ['arquivos','Drive e arquivos','FolderClosed','Brum','Relacionar materiais ao pedido.',['Referências','Originais','Entrega']]
  ],
  'Trabalho':[
   ['studio','Estúdio','Palette',null,'',null,null,'studio'],
   ['oficina','Oficina','Activity',null,'',null,null,'queue'],
   ['calendar','Cronograma','CalendarDays',null,'',null,null,'mode:dates'],
   ['listTasks','Lista','List',null,'',null,null,'mode:list'],
   ['clientes','Clientes','BriefcaseBusiness',null,'',null,null,'customers'],
   ['equipe','Equipe','Users',null,'',null,null,'members'],
   ['chat','Comits','MessageCircle',null,'',null,null,'chat'],
   ['mural','Mural','Mural','Gigi','Preparar uma nota para a equipe.',['Atualização','Aviso','Pedido de ajuda']],
   ['aprov','Aprovações','CircleCheck',null,'',null,null,'review'],
   ['historico','Histórico e conversas','History',null,'',null,null,'previous'],
   ['minhaIA','Minha IA','UserRound',null,'',null,null,'perfilIA'],
   ['elenco','Inteligências de Catum','Orbit',null,'',null,null,'team'],
   ['escola','Escola Agêntica','BookOpen',null,'',null,null,'school'],
   ['reminder','Lembretes','Timer','Brum','Definir o próximo retorno.',['Hoje','Amanhã','Próxima semana']]
  ],
  'Gestão':[
   ['dig','Dig · CRM','Handshake',null,'',null,null,'sales'],
   ['leads','Leads','Users',null,'',null,null,'leads'],
   ['wallet','PD Wallet','Wallet',null,'',null,null,'finance'],
   ['reports','Termômetro','Reports','Kiro','Compare o volume de trabalho, os prazos e as entregas da equipe por período.',['Semana','Mês','Trimestre'],'Admin'],
   ['health','Saúde da plataforma','Health',null,'',null,null,'health'],
   ['admin','Painel de administração','Settings2',null,'',null,null,'admin'],
   ['conectar','Conectar IAs','Link2',null,'',null,null,'agents'],
   ['sitefiles','Arquivos do site','FolderClosed',null,'',null,null,'adm:sites'],
   ['sala','Sala de aula','BookOpen',null,'',null,null,'adm:aulas'],
   ['cofre','Cofre','Bank',null,'',null,null,'vault']
  ],
  'Portal do cliente':[
   ['pedidos','Pedidos','ClipboardList','Gigi','Preparar um pedido do cliente.',['Nova peça','Alteração','Dúvida']],
   ['portal','Painel do cliente','LayoutGrid',null,'',null,null,'customers'],
   ['clientReview','Aprovação do cliente','Eye','Raku','Preparar a versão para o cliente avaliar.',['Conferência','Pedido de revisão']],
   ['adbi','Relatório de campanhas','Reports','Sumi','Compare investimento, resultados e custo por contato de cada campanha.',['Por campanha','Por canal'],'Plano'],
   ['socialbi','Social BI','Social','Muru','Veja quais formatos trazem mais respostas e compare períodos por perfil.',['Alcance','Engajamento'],'Plano'],
   ['retro','Retrospectiva semanal','History','Oru','Resumir o que andou na semana.',['Entregas','Próximos passos']]
  ]
 };
 for(const group in groups)groups[group]=groups[group].map(([id,name,icon,agent,description,choices,access,command])=>({id,name,icon,agent,description,choices,access,command,group}));
 const all=Object.values(groups).flat(), byId=id=>all.find(item=>item.id===id);
 const visible=state=>all.filter(item=>!(Array.isArray(state.hiddenTools)&&state.hiddenTools.includes(item.id)));
 function set(state,id,show){
  if(!byId(id)||typeof show!=='boolean')return;
  const hidden=new Set(Array.isArray(state.hiddenTools)?state.hiddenTools:[]);
  if(show)hidden.delete(id);else hidden.add(id);
  state.hiddenTools=[...hidden];
 }
 function restore(state){state.hiddenTools=[]}
 return {groups,all,byId,visible,set,restore};
})();
if(typeof module!=='undefined')module.exports=PDSidebar;
