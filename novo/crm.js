/* CRM com os nomes que quem vem do Salesforce já conhece: Início, Leads, Oportunidades, Contas, Contatos,
   Atividades, Relatórios. Mesma base do Dig (pd_prospects, contatos, conversas, leads da Meta) e as tarefas
   da Pontodot. A IA aparece dentro do registro e numa fila própria; nada é enviado sem um clique de gente. */
const PDCrm=(()=>{
 const criar=X=>{
  const h=X.html,ic=X.ic,btn=X.btn,sb=PDReal.sb();
  const LEAD=['novo','abordado','engajado'],OPP=['qualificando','proposta','negociando','ganho','perdido'];
  const NOME={novo:'Novo',abordado:'Em contato',engajado:'Engajado',qualificando:'Qualificação',proposta:'Proposta',negociando:'Negociação',ganho:'Fechado ganho',perdido:'Perdido'};
  const ABERTAS=['qualificando','proposta','negociando'];
  const ABAS=[['inicio','Início'],['leads','Leads'],['opps','Oportunidades'],['contas','Contas'],['contatos','Contatos'],['atividades','Atividades'],['relatorios','Relatórios']];
  const VISTAS={leads:[['abertos','Abertos'],['meus','Meus'],['quentes','Nota 70 ou mais'],['parados','Parados há 7 dias'],['perdido','Desqualificados']],opps:[['abertos','Em aberto'],['meus','Minhas'],['ganho','Ganhas'],['perdido','Perdidas'],['todas','Todas']]};
  const CANAL={email:'E-mail',zap:'WhatsApp',dm:'Direct',ligacao:'Ligação',reuniao:'Reunião',nota:'Nota'};
  const est={aba:'inicio',vista:{leads:'abertos',opps:'abertos'},modo:{leads:'lista',opps:'kanban'},cart:'',busca:'',reg:null,sub:'atividade',conta:null};
  let D=null,em=0,indo=null,erro='';
  const hoje=()=>X.M.date(0);
  const dias=q=>q?Math.floor((Date.now()-Date.parse(q))/864e5):null;
  const quando=q=>{const n=dias(q);return n===null?'':n<=0?'hoje':n===1?'ontem':n<30?'há '+n+' dias':new Date(q).toLocaleDateString('pt-BR')};
  const reais=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
  const temValor=()=>!!D?.p.length&&'valor' in D.p[0];
  const donos=()=>Object.fromEntries(PDReal.time().filter(n=>!PDReal.ehIA(n)).map(n=>[PDReal.respDe(n),n]));
  const dono=p=>donos()[p.resp]||p.resp||'';
  const meu=p=>p.resp&&p.resp===PDReal.respDe(X.ME);
  const cli=id=>PDReal.clientes().find(c=>c.id===id);
  const cliNome=id=>cli(id)?.name||'SD / Stratesign';
  const casa=()=>PDReal.clientes().find(c=>/strat/i.test(c.name))||PDReal.clientes().find(c=>/^sd\b/i.test(c.name));
  const doCart=l=>est.cart?l.filter(x=>x.carteira_id===est.cart||x.client_id===est.cart):l;

  async function paginas(tabela,cols,ordem,max=3){
   const o=[];for(let i=0;i<max;i++){const r=await sb.from(tabela).select(cols).order(ordem,{ascending:false}).range(i*1000,i*1000+999);if(r.error)throw new Error(r.error.message);o.push(...(r.data||[]));if((r.data||[]).length<1000)break}return o;
  }
  function carrega(forca){
   if(indo)return forca?indo.then(()=>carrega(true)):indo;
   if(!forca&&D&&Date.now()-em<60000)return Promise.resolve();
   return indo=leTudo();
  }
  async function leTudo(){
   try{
    const [p,c,m,ml,t]=await Promise.all([
     paginas('pd_prospects','*','updated_at'),
     paginas('pd_prospect_contatos','*','created_at'),
     paginas('pd_prospect_conversas','*','created_at',2),
     sb.from('meta_leads').select('id,nome,email,telefone,campanha_nome,recebido_em,status,client_id').order('recebido_em',{ascending:false}).limit(200).then(r=>r.data||[]),
     sb.from('tasks').select('id,action,status,date_int,obs,resp').ilike('obs','%CRM:%').order('date_int').limit(300).then(r=>r.data||[])]);
    D={p,c,m,ml,t};erro='';em=Date.now();
   }catch(e){erro=e.message;em=Date.now()}
   indo=null;if(document.querySelector('dialog[open] .crmT'))pinta();
  }

  /* ---------- o que cada empresa precisa agora ---------- */
  const conversasDe=id=>D.m.filter(x=>x.prospect_id===id);
  const contatosDe=id=>D.c.filter(x=>x.prospect_id===id).sort((a,b)=>b.principal-a.principal);
  const tarefasDe=id=>D.t.filter(t=>String(t.obs).includes('CRM:'+id));
  const rascunhos=()=>D.m.filter(x=>x.direcao==='saida'&&(x.status==='aguardando'||x.status==='aprovada'));
  const respostas=()=>{const visto=new Set();return D.m.filter(x=>{if(visto.has(x.prospect_id)||x.canal==='nota')return false;visto.add(x.prospect_id);return x.direcao==='entrada'&&['interessado','pergunta','objecao',null].includes(x.intencao)})};
  function proximo(p){
   const c=conversasDe(p.id),ct=contatosDe(p.id),ult=c.find(x=>x.canal!=='nota');
   if(c.some(x=>x.direcao==='saida'&&(x.status==='aguardando'||x.status==='aprovada')))return 'Revisar o rascunho que está esperando';
   if(ult?.direcao==='entrada'&&!['nao','opt_out','juridico'].includes(ult.intencao))return 'Responder: a última mensagem foi dele';
   if(p.estagio==='ganho')return 'Abrir o primeiro trabalho desta conta';
   if(p.estagio==='perdido')return 'Nada a fazer: desqualificado';
   if(p.estagio==='novo')return ct.some(x=>x.email||x.zap)||p.zap?'Fazer a primeira abordagem':'Achar uma pessoa de contato';
   if(p.estagio==='abordado')return dias(p.ultimo_contato||p.updated_at)>5?'Retomar o contato':'Aguardar o retorno';
   return {engajado:'Marcar uma conversa e converter',qualificando:'Montar a proposta',proposta:'Cobrar o retorno da proposta',negociando:'Fechar condição e data'}[p.estagio];
  }

  /* ---------- peças de tela ---------- */
  const avat=n=>X.badge(n);
  const nota=p=>p.nota!=null?'<em class="notaL'+(p.nota>=70?' alta':'')+'" title="Nota de encaixe">'+p.nota+'</em>':'';
  const etiqueta=e=>'<em class="etq e-'+e+'">'+NOME[e]+'</em>';
  const vazio=t=>'<p class="notaC">'+t+'</p>';
  const bloco=(titulo,corpo,extra='')=>'<section class="cxH"><header><div><h2>'+titulo+'</h2></div>'+extra+'</header><div class="corpoH">'+corpo+'</div></section>';
  const linhaP=(p,info)=>btn('crmReg:'+p.id,avat(p.nome)+'<span><b>'+h(p.nome)+'</b><small>'+h(info??[p.segmento,p.cidade].filter(Boolean).join(' · '))+'</small></span>'+nota(p)+etiqueta(p.estagio),'linC');
  const carteiras=()=>{const ids=[...new Set(D.p.map(p=>p.carteira_id).filter(Boolean))];return ids.length<2?'':'<select class="cartS" data-crm-cart aria-label="Carteira"><option value="">Todas as carteiras</option>'+ids.map(i=>'<option value="'+h(i)+'"'+(est.cart===i?' selected':'')+'>'+h(cliNome(i))+'</option>').join('')+'</select>'};
  const barraTopo=()=>'<nav class="crmAbas" aria-label="CRM">'+ABAS.map(([k,n])=>btn('crm:'+k,n,est.aba===k?'on':'')).join('')+btn('crmDig','Prospecção','')+'</nav>';
  const busca=rot=>'<input type="search" data-crm-busca placeholder="'+rot+'" aria-label="'+rot+'" value="'+h(est.busca)+'">';

  function filtrados(tipo){
   const v=est.vista[tipo],estagios=tipo==='leads'?LEAD:OPP;
   let l=doCart(D.p).filter(p=>estagios.includes(p.estagio));
   if(tipo==='leads'){
    if(v==='perdido')l=doCart(D.p).filter(p=>p.estagio==='perdido');
    else if(v==='meus')l=l.filter(meu);else if(v==='quentes')l=l.filter(p=>p.nota>=70);else if(v==='parados')l=l.filter(p=>p.estagio!=='novo'&&dias(p.ultimo_contato||p.updated_at)>=7);
    l.sort((a,b)=>(b.nota??0)-(a.nota??0));
   }else{
    if(v==='abertos')l=l.filter(p=>ABERTAS.includes(p.estagio));else if(v==='meus')l=l.filter(meu);else if(v!=='todas')l=l.filter(p=>p.estagio===v);
   }
   return l;
  }
  const soma=l=>l.reduce((a,p)=>a+Number(p.valor||0),0);
  function listaObjeto(tipo){
   const l=filtrados(tipo),modo=est.modo[tipo],v=est.vista[tipo];
   const cab='<div class="crmF">'+'<select data-crm-vista="'+tipo+'" aria-label="Modo de exibição">'+VISTAS[tipo].map(([k,n])=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+n+'</option>').join('')+'</select>'+carteiras()+busca('Buscar nesta lista')+
    '<div class="crmAcoes"><div class="segC" role="group" aria-label="Forma de ver">'+btn('crmModo:lista',ic('List')+'Lista',modo==='lista'?'on':'')+btn('crmModo:kanban',ic('Columns3')+'Kanban',modo==='kanban'?'on':'')+'</div>'+btn('crmNovo:'+tipo,ic('Plus')+(tipo==='leads'?'Novo lead':'Nova oportunidade'),'novoC')+'</div></div>'+
    '<p class="notaC">'+l.length+(l.length===1?' registro':' registros')+(tipo==='opps'&&temValor()?' · '+reais(soma(l)):'')+'</p>';
   if(!l.length)return cab+vazio(tipo==='opps'?'Nenhuma oportunidade aqui. Abra um lead engajado e use "Converter".':'Nenhum lead neste modo de exibição.');
   if(modo==='kanban'){
    const cols=tipo==='leads'?(v==='perdido'?['perdido']:LEAD):v==='ganho'||v==='perdido'?[v]:v==='abertos'?[...ABERTAS,'ganho']:OPP;
    const todos=tipo==='opps'&&v==='abertos'?l.concat(doCart(D.p).filter(p=>p.estagio==='ganho')):l;
    return cab+'<div class="kanC">'+cols.map(e=>{const c=todos.filter(p=>p.estagio===e);return '<section data-solta="'+e+'"><header><b>'+NOME[e]+'</b><span>'+c.length+(temValor()&&tipo==='opps'&&c.length?' · '+reais(soma(c)):'')+'</span></header>'+
     c.slice(0,60).map(p=>'<button type="button" draggable="true" class="carC" data-cmd="crmReg:'+p.id+'" data-id="'+p.id+'" data-acha="'+h((p.nome+' '+(p.segmento||'')+' '+(p.cidade||'')).toLowerCase())+'"><b>'+h(p.nome)+'</b><small>'+h([p.segmento,p.cidade].filter(Boolean).join(' · '))+'</small><span>'+nota(p)+(temValor()&&p.valor?'<i>'+reais(p.valor)+'</i>':'')+'<i>'+h(dono(p).split(' ')[0]||p.ia||'')+'</i></span></button>').join('')+(c.length>60?vazio('Mostrando 60 de '+c.length+'.'):'')+'</section>'}).join('')+'</div>';
   }
   return cab+'<div class="tabC" role="table"><div class="tabH" role="row"><span>Empresa</span><span>'+(tipo==='opps'&&temValor()?'Valor':'Segmento')+'</span><span>Estágio</span><span>Dono</span><span>Última atividade</span></div>'+
    l.slice(0,200).map(p=>'<button type="button" class="tabL" role="row" data-cmd="crmReg:'+p.id+'" data-acha="'+h((p.nome+' '+(p.segmento||'')+' '+(p.cidade||'')+' '+dono(p)).toLowerCase())+'"><span class="nm">'+avat(p.nome)+'<span><b>'+h(p.nome)+'</b><small>'+h([p.cidade,p.uf].filter(Boolean).join(' / '))+'</small></span>'+nota(p)+'</span><span>'+h(tipo==='opps'&&temValor()?(p.valor?reais(p.valor):'–'):p.segmento||'–')+'</span><span>'+etiqueta(p.estagio)+'</span><span>'+h(dono(p)||(p.ia?p.ia+' (IA)':'–'))+'</span><span>'+h(quando(p.ultimo_contato||p.updated_at))+'</span></button>').join('')+'</div>'+(l.length>200?vazio('Mostrando 200 de '+l.length+'. Use a busca ou outro modo de exibição.'):'');
  }

  /* ---------- Início ---------- */
  function inicio(){
   const p=doCart(D.p),ids=new Set(p.map(x=>x.id)),de=id=>D.p.find(x=>x.id===id);
   const ab=p.filter(x=>ABERTAS.includes(x.estagio)),leads=p.filter(x=>LEAD.includes(x.estagio)),ganhos=p.filter(x=>x.estagio==='ganho');
   const meta=D.ml.filter(x=>x.status==='novo'&&(!est.cart||x.client_id===est.cart));
   const resp=respostas().filter(x=>ids.has(x.prospect_id)).slice(0,6),ras=rascunhos().filter(x=>ids.has(x.prospect_id)).slice(0,6);
   const fazer=leads.filter(x=>x.estagio==='novo'&&x.nota>=70&&!conversasDe(x.id).length).sort((a,b)=>b.nota-a.nota).slice(0,6);
   const parados=ab.concat(leads.filter(x=>x.estagio!=='novo')).filter(x=>dias(x.ultimo_contato||x.updated_at)>=7).slice(0,6);
   const funil=['novo','abordado','engajado',...ABERTAS,'ganho'],mx=Math.max(1,...funil.map(e=>p.filter(x=>x.estagio===e).length));
   return '<div class="crmF">'+carteiras()+'<span></span>'+btn('crmNovo:leads',ic('Plus')+'Novo lead','novoC')+'</div>'+
    '<div class="numC">'+[[leads.length,'leads abertos'],[ab.length,'oportunidades em aberto'],...(temValor()?[[reais(soma(ab)),'em negociação']]:[]),[ganhos.length,'ganhos'],[meta.length,'leads da Meta esperando']].map(([n,t])=>'<div><b>'+n+'</b><small>'+t+'</small></div>').join('')+'</div>'+
    '<div class="termG">'+
    bloco('Fila da IA',(resp.length?'<h4>Respostas para ler</h4>'+resp.map(x=>de(x.prospect_id)?linhaP(de(x.prospect_id),x.corpo.slice(0,90)):'').join(''):'')+
     (ras.length?'<h4>Rascunhos esperando sua aprovação</h4>'+ras.map(x=>de(x.prospect_id)?linhaP(de(x.prospect_id),(x.assunto||CANAL[x.canal])+' · escrito por '+(x.escrito_por==='humano'?'gente':x.ia||x.escrito_por?.replace(/^./,l=>l.toUpperCase())||'IA')):'').join(''):'')+
     (fazer.length?'<h4>Boa nota e ninguém abordou</h4>'+fazer.map(x=>linhaP(x,x.angulo?String(x.angulo).slice(0,90):undefined)).join(''):'')||vazio('Nada na fila agora.'))+
    bloco('Funil','<div>'+funil.map(e=>{const n=p.filter(x=>x.estagio===e).length;return btn('crmVer:'+e,'<span>'+NOME[e]+'</span><i><b style="width:'+Math.round(n/mx*100)+'%"></b></i><em>'+n+'</em>','barC semImg')}).join('')+'</div>')+
    bloco('Leads da Meta',meta.slice(0,6).map(m=>'<div class="metaL"><span><b>'+h(m.nome||m.email||'Sem nome')+'</b><small>'+h([m.campanha_nome,quando(m.recebido_em)].filter(Boolean).join(' · '))+'</small></span>'+btn('crmMeta:'+m.id,'Virar lead','chipF')+'</div>').join('')||vazio('Nenhum formulário novo.'))+
    bloco('Parados há 7 dias ou mais',parados.map(x=>linhaP(x,proximo(x))).join('')||vazio('Nenhum negócio parado.'))+
    '</div>';
  }

  /* ---------- Contas, contatos, atividades, relatórios ---------- */
  function contas(){
   const trabalhos=X.s().work.filter(t=>t.lane!=='ENTREGUE');
   const l=PDReal.clientes().filter(c=>c.active!==false).map(c=>({c,t:trabalhos.filter(t=>t.client===c.name).length,a:trabalhos.filter(t=>t.client===c.name&&X.atrasada(t)).length,o:D.p.filter(p=>p.client_id===c.id||p.carteira_id===c.id)})).sort((a,b)=>b.t-a.t||a.c.name.localeCompare(b.c.name));
   return '<div class="crmF">'+busca('Buscar conta')+'</div><p class="notaC">'+l.length+' contas ativas</p><div class="carG">'+l.map(x=>'<button type="button" class="carT" data-cmd="crmConta:'+x.c.id+'" data-acha="'+h(x.c.name.toLowerCase())+'"><span class="ct">'+X.badge(x.c.name)+'<b>'+h(x.c.name)+'</b></span><span class="cp"><em>'+x.t+' trabalhos'+(x.a?' · <b class="alerta">'+x.a+' atrasados</b>':'')+'</em><em>'+(x.o.length?x.o.length+' no funil':'')+'</em></span></button>').join('')+'</div>';
  }
  function conta(id){
   const c=cli(id);if(!c)return vazio('Conta não encontrada.');
   const t=X.s().work.filter(t=>t.client===c.name&&t.lane!=='ENTREGUE'),opp=D.p.filter(p=>p.client_id===id),cart=D.p.filter(p=>p.carteira_id===id&&p.client_id!==id),ids=new Set(opp.map(p=>p.id)),ct=D.c.filter(x=>ids.has(x.prospect_id));
   return '<div class="pesTopo">'+X.badge(c.name)+'<div><p class="sobre">Conta · cliente ativo</p></div><div class="pesAc">'+btn('doCliente:'+c.name,ic('Columns3')+'Ver no Funil','chipF')+btn('crmTarefaConta:'+id,ic('Plus')+'Nova tarefa','chipF on')+'</div></div>'+
    '<div class="numC">'+[[t.length,'trabalhos abertos'],[t.filter(X.atrasada).length,'atrasados'],[opp.length,'oportunidades'],[cart.length,'leads da carteira']].map(([n,r])=>'<div><b>'+n+'</b><small>'+r+'</small></div>').join('')+'</div><div class="termG">'+
    bloco('Trabalhos',t.slice(0,8).map(x=>btn('open:'+x.id,'<span><b>'+h(x.title)+'</b><small>'+h(x.owner+' · '+X.stage(x))+'</small></span>','linC')).join('')||vazio('Nenhum trabalho aberto.'))+
    bloco('Oportunidades',opp.map(p=>linhaP(p)).join('')||vazio('Nenhuma ainda.'))+
    bloco('Contatos',ct.map(x=>'<div class="metaL"><span><b>'+h(x.nome)+'</b><small>'+h([x.cargo,x.email,x.zap].filter(Boolean).join(' · '))+'</small></span></div>').join('')||vazio('Nenhum contato ligado a esta conta.'))+
    bloco('Operação e financeiro','<div class="chipsT">'+btn('pick:publicar',ic('Publish')+'Publicações','chipF')+btn('pick:campaign',ic('Ads')+'Campanhas','chipF')+btn('review',ic('CircleCheck')+'Aprovações','chipF')+(X.ADMIN?btn('pick:wallet',ic('Wallet')+'Wallet','chipF'):'')+'</div>')+'</div>';
  }
  function contatos(){
   const l=D.c.map(c=>({c,p:D.p.find(p=>p.id===c.prospect_id)})).filter(x=>x.p&&(!est.cart||x.p.carteira_id===est.cart));
   return '<div class="crmF">'+carteiras()+busca('Buscar por nome, empresa ou e-mail')+'</div><p class="notaC">'+l.length+' contatos</p><div class="tabC ct" role="table"><div class="tabH" role="row"><span>Nome</span><span>Empresa</span><span>E-mail</span><span>WhatsApp</span></div>'+
    l.slice(0,300).map(({c,p})=>'<button type="button" class="tabL" role="row" data-cmd="crmReg:'+p.id+'" data-acha="'+h((c.nome+' '+p.nome+' '+(c.email||'')).toLowerCase())+'"><span class="nm">'+avat(c.nome)+'<span><b>'+h(c.nome)+'</b><small>'+h(c.cargo||'')+(c.opt_out?' · pediu para não receber':'')+'</small></span></span><span>'+h(p.nome)+'</span><span>'+h(c.email||'–')+'</span><span>'+h(c.zap||'–')+'</span></button>').join('')+'</div>';
  }
  function atividades(){
   const ids=new Set(doCart(D.p).map(p=>p.id)),nome=id=>D.p.find(p=>p.id===id)?.nome||'';
   const abertas=D.t.filter(t=>t.status!=='ENTREGUE'),reg=D.m.filter(x=>ids.has(x.prospect_id)).slice(0,60);
   return '<div class="crmF">'+carteiras()+'</div><div class="termG">'+
    bloco('Próximas (tarefas da Pontodot)',abertas.map(t=>btn('open:'+t.id,'<span><b>'+h(t.action)+'</b><small>'+h((t.date_int?String(t.date_int).slice(0,10).split('-').reverse().join('/'):'sem data')+' · '+(donos()[t.resp]||t.resp||''))+'</small></span>','linC')).join('')||vazio('Crie pela página do lead, em "Nova tarefa".'))+
    bloco('Histórico',reg.map(x=>btn('crmReg:'+x.prospect_id,'<span><b>'+h(nome(x.prospect_id))+'</b><small>'+h(CANAL[x.canal]+' · '+(x.direcao==='entrada'?'recebida':x.status)+' · '+quando(x.created_at))+'</small><small>'+h((x.assunto||x.corpo).slice(0,110))+'</small></span>','linC')).join('')||vazio('Sem histórico ainda.'))+'</div>';
  }
  function relatorios(){
   const p=doCart(D.p),total=p.length||1;
   const tab=(titulo,chave,rotulo)=>{const o={};p.forEach(x=>{const k=chave(x)||'Sem informação';o[k]??=[0,0,0];o[k][0]++;if(!['novo','perdido'].includes(x.estagio))o[k][1]++;if(x.estagio==='ganho')o[k][2]++});
    return bloco(titulo,'<div class="relC"><div><span>'+rotulo+'</span><span>Total</span><span>Em andamento</span><span>Ganhos</span></div>'+Object.entries(o).sort((a,b)=>b[1][0]-a[1][0]).slice(0,10).map(([k,v])=>'<div><span>'+h(k)+'</span><span>'+v[0]+'</span><span>'+v[1]+'</span><span>'+v[2]+'</span></div>').join('')+'</div>')};
   const passou=e=>{const i=['abordado','engajado','qualificando','proposta','negociando','ganho'];return p.filter(x=>i.indexOf(x.estagio)>=i.indexOf(e)).length};
   return '<div class="crmF">'+carteiras()+'<span></span>'+btn('crmCsv','Baixar planilha','chipF')+'</div>'+
    bloco('Conversão do funil','<div>'+[['Base',p.length],['Abordados',passou('abordado')],['Engajados',passou('engajado')],['Oportunidades',passou('qualificando')],['Propostas',passou('proposta')],['Ganhos',passou('ganho')]].map(([n,q])=>'<div class="barC semImg"><span>'+n+'</span><i><b style="width:'+Math.round(q/total*100)+'%"></b></i><em>'+q+' <small>'+Math.round(q/total*100)+'%</small></em></div>').join('')+'</div>')+
    '<div class="termG">'+tab('Por carteira',x=>x.carteira_id?cliNome(x.carteira_id):'','Carteira')+tab('Por origem',x=>x.origem,'Origem')+tab('Por segmento',x=>x.segmento,'Segmento')+tab('Por dono',x=>dono(x)||(x.ia?x.ia+' (IA)':''),'Dono')+'</div>';
  }

  /* ---------- página do registro ---------- */
  function registro(id){
   const p=D.p.find(x=>x.id===id);if(!p)return vazio('Registro não encontrado.');
   const lead=LEAD.includes(p.estagio),passos=lead?[...LEAD,'qualificando']:[...ABERTAS,'ganho'],i=passos.indexOf(p.estagio),ct=contatosDe(id),c=conversasDe(id),tf=tarefasDe(id);
   const campo=(r,v)=>'<div><small>'+r+'</small><b>'+(v||'–')+'</b></div>';
   const link=(u,t)=>u&&/^https?:\/\//i.test(u)?'<a href="'+h(u)+'" target="_blank" rel="noopener">'+h(t||u)+'</a>':u?'<a href="https://'+h(u.replace(/^\/+/,''))+'" target="_blank" rel="noopener">'+h(t||u)+'</a>':'';
   const caminho='<div class="pathC">'+passos.map((e,n)=>btn('crmMove:'+id+','+e,e==='qualificando'&&lead?'Converter':NOME[e],p.estagio==='perdido'?'':n<i?'feito':n===i?'atual':'')).join('')+'</div>';
   const rasc=c.filter(x=>x.direcao==='saida'&&['aguardando','aprovada'].includes(x.status));
   const sinais=Object.entries(p.sinais||{}).filter(([,v])=>v).map(([k])=>k.replaceAll('_',' ').toLowerCase());
   const assist='<aside class="iaC"><header><img src="pd/tumi.jpg" alt=""><div><b>Tumi</b><small>SDR da PD</small></div></header>'+
    '<div><small>Próximo passo sugerido</small><p>'+h(proximo(p))+'</p></div>'+
    (p.angulo?'<div><small>Como abrir a conversa</small><p>'+h(p.angulo)+'</p></div>':'')+
    (sinais.length?'<div><small>Sinais que achou</small><p class="sinais">'+sinais.map(s=>'<em>'+h(s)+'</em>').join('')+'</p></div>':'')+
    rasc.map(x=>'<div class="rascC"><small>Rascunho · '+CANAL[x.canal]+'</small>'+(x.canal==='email'?'<input data-ass="'+x.id+'" value="'+h(x.assunto||'')+'" aria-label="Assunto">':'')+'<textarea data-corpo="'+x.id+'" rows="6" aria-label="Mensagem">'+h(x.corpo)+'</textarea><div class="chipsT">'+btn('crmEnviar:'+x.id,'Aprovar e enviar','chipF on')+btn('crmSalvaR:'+x.id,'Salvar','chipF')+btn('crmRejeita:'+x.id,'Descartar','chipF')+'</div></div>').join('')+
    '<div class="chipsT">'+btn('crmEscreve:'+id+',email','Escrever e-mail','chipF')+btn('crmEscreve:'+id+',zap','Escrever WhatsApp','chipF')+'</div></aside>';
   const tempo=c.map(x=>'<li class="'+(x.direcao==='entrada'?'ent':'')+'"><small>'+h(CANAL[x.canal]+' · '+(x.direcao==='entrada'?'recebida':x.canal==='nota'||x.status==='rascunho'&&x.escrito_por==='humano'?'registrada':({aguardando:'esperando aprovação',retida:'retida',rejeitada:'descartada'}[x.status]||x.status))+' · '+quando(x.created_at))+'</small>'+(x.assunto?'<b>'+h(x.assunto)+'</b>':'')+'<p>'+h(x.corpo)+'</p></li>').join('');
   const atividade='<form class="regA" data-crm="atividade"><div class="chipsT">'+[['nota','Nota'],['ligacao','Ligação'],['reuniao','Reunião'],['resposta','Resposta recebida']].map(([k,n],j)=>'<label class="chipF"><input type="radio" name="canal" value="'+k+'"'+(j?'':' checked')+'>'+n+'</label>').join('')+'</div><textarea name="corpo" rows="3" required placeholder="O que aconteceu?" aria-label="O que aconteceu"></textarea><button type="submit" class="chipF on">Registrar</button></form>'+
    (tf.length?'<h4>Tarefas</h4>'+tf.map(t=>btn('open:'+t.id,'<span><b>'+h(t.action)+'</b><small>'+h(t.id+' · '+(t.date_int?String(t.date_int).slice(0,10).split('-').reverse().join('/'):'sem data'))+'</small></span>','linC')).join(''):'')+
    '<h4>Linha do tempo</h4>'+(tempo?'<ol class="tempoC">'+tempo+'</ol>':vazio('Nada registrado ainda.'));
   const opc=(l,v)=>l.map(([k,n])=>'<option value="'+h(k)+'"'+(k===v?' selected':'')+'>'+h(n)+'</option>').join('');
   const inp=(n,r,v,t='text')=>'<label>'+r+'<input name="'+n+'" type="'+t+'" value="'+h(v??'')+'"></label>';
   const detalhes='<form class="formC" data-crm="detalhes">'+inp('nome','Empresa',p.nome)+inp('segmento','Segmento',p.segmento)+inp('cidade','Cidade',p.cidade)+inp('uf','UF',p.uf)+inp('site','Site',p.site)+inp('instagram','Instagram',p.instagram)+inp('telefone','Telefone',p.telefone)+inp('zap','WhatsApp',p.zap)+inp('porte','Porte',p.porte)+inp('agencia_atual','Agência atual',p.agencia_atual)+
    '<label>Dono<select name="resp">'+opc([['','Sem dono'],...Object.entries(donos())],p.resp||'')+'</select></label>'+
    (temValor()?inp('valor','Valor (R$)',p.valor,'number')+inp('fecha_prevista','Fechamento previsto',p.fecha_prevista,'date'):'')+
    '<label class="largo">Observações<textarea name="obs" rows="3">'+h(p.obs||'')+'</textarea></label><button type="submit" class="chipF on">Salvar</button></form>';
   const relacionados='<h4>Contatos</h4>'+(ct.map(x=>'<div class="metaL"><span><b>'+h(x.nome)+(x.principal?' · principal':'')+'</b><small>'+h([x.cargo,x.email,x.zap].filter(Boolean).join(' · ')||'sem e-mail e sem WhatsApp')+(x.opt_out?' · pediu para não receber':'')+'</small></span>'+(x.linkedin?link(x.linkedin,'LinkedIn'):'')+'</div>').join('')||vazio('Nenhum contato.'))+
    '<form class="formC" data-crm="contato">'+inp('nome','Nome','')+inp('cargo','Cargo','')+inp('email','E-mail','','email')+inp('zap','WhatsApp','','tel')+'<button type="submit" class="chipF on">Adicionar contato</button></form>';
   const SUB=[['atividade','Atividade'],['detalhes','Detalhes'],['relacionados','Relacionados ('+ct.length+')']];
   return '<div class="pesTopo">'+avat(p.nome)+'<div><p class="sobre">'+(lead?'Lead':'Oportunidade')+' · carteira '+h(cliNome(p.carteira_id))+'</p><p>'+h([p.segmento,[p.cidade,p.uf].filter(Boolean).join(' / ')].filter(Boolean).join(' · ')||'Sem segmento e cidade ainda')+'</p></div><div class="pesAc">'+btn('crmTarefa:'+id,ic('Plus')+'Nova tarefa','chipF on')+(p.estagio==='ganho'&&!p.client_id?btn('crmCliente:'+id,'Criar cliente','chipF'):'')+(p.estagio==='perdido'?btn('crmMove:'+id+',novo','Reabrir','chipF'):btn('crmPerde:'+id,lead?'Desqualificar':'Perdemos','chipF'))+'</div></div>'+
    '<div class="campoC">'+campo('Estágio',etiqueta(p.estagio))+campo('Nota',p.nota!=null?p.nota+' de 100':'')+(temValor()?campo('Valor',p.valor?reais(p.valor):''):campo('Segmento',h(p.segmento||'')))+campo('Dono',h(dono(p)||(p.ia?p.ia+' (IA)':'')))+campo('Site',link(p.site,p.dominio||p.site))+campo('Última atividade',h(quando(p.ultimo_contato||p.updated_at)))+'</div>'+
    (p.estagio==='perdido'?'<p class="notaC">Perdido'+(p.motivo_perda?': '+h(p.motivo_perda):'')+'</p>':caminho)+
    '<div class="regG"><div><div class="chipsT">'+SUB.map(([k,n])=>btn('crmSub:'+k,n,est.sub===k?'chipF on':'chipF')).join('')+'</div>'+(est.sub==='detalhes'?detalhes:est.sub==='relacionados'?relacionados:atividade)+'</div>'+assist+'</div>';
  }

  function novo(tipo){
   const inp=(n,r,t='text',req='')=>'<label>'+r+'<input name="'+n+'" type="'+t+'" '+req+'></label>';
   const c=casa();
   X.modal(tipo==='opps'?'Nova oportunidade':'Novo lead','<div class="page telaT crmT" data-novo="'+tipo+'"><form class="formC" data-crm="novo">'+inp('nome','Empresa','text','required maxlength="160"')+inp('segmento','Segmento')+inp('cidade','Cidade')+inp('uf','UF','text','maxlength="2"')+inp('site','Site')+inp('instagram','Instagram')+
    '<label>Carteira<select name="carteira">'+PDReal.clientes().filter(x=>x.active!==false).map(x=>'<option value="'+x.id+'"'+(x.id===(est.cart||c?.id)?' selected':'')+'>'+h(x.name)+'</option>').join('')+'</select></label>'+inp('contato','Pessoa de contato')+inp('email','E-mail','email')+inp('zap','WhatsApp','tel')+'<input type="hidden" name="tipo" value="'+tipo+'"><button type="submit" class="chipF on">Salvar</button></form></div>');
  }

  /* ---------- desenhar ---------- */
  const corpo=()=>!D?vazio(erro?'Não consegui carregar o CRM: '+h(erro):'Carregando o CRM…'):est.aba==='leads'?listaObjeto('leads'):est.aba==='opps'?listaObjeto('opps'):est.aba==='contas'?contas():est.aba==='contatos'?contatos():est.aba==='atividades'?atividades():est.aba==='relatorios'?relatorios():inicio();
  const tituloDe=()=>est.reg?D?.p.find(p=>p.id===est.reg)?.nome||'Registro':est.conta?cli(est.conta)?.name||'Conta':'CRM';
  function lista(){est.reg=est.conta=null;X.modal('CRM','<div class="page telaT crmT">'+barraTopo()+corpo()+'</div>');filtraTexto()}
  function pinta(){
   const t=document.querySelector('dialog[open] #pane .crmT');if(!t||t.dataset.novo)return;
   if(t.dataset.reg){est.reg=t.dataset.reg;X.modal(tituloDe(),'<div class="page telaT crmT" data-reg="'+est.reg+'">'+(D?registro(est.reg):corpo())+'</div>')}
   else if(t.dataset.conta){est.conta=t.dataset.conta;X.modal(tituloDe(),'<div class="page telaT crmT" data-conta="'+est.conta+'">'+(D?conta(est.conta):corpo())+'</div>')}
   else lista();
  }
  function abre(aba){if(aba)est.aba=aba;est.busca='';lista();carrega()}
  function abreReg(id){est.reg=id;est.conta=null;est.sub='atividade';if(!D){lista();carrega().then(()=>{if(!document.querySelector('dialog[open] #pane .crmT'))return;if(D)abreReg(id);else X.toast('Não consegui abrir: '+erro)});return}X.modal(tituloDe(),'<div class="page telaT crmT" data-reg="'+id+'">'+registro(id)+'</div>')}
  function filtraTexto(){const q=est.busca.trim().toLowerCase();document.querySelectorAll('#pane [data-acha]').forEach(n=>n.hidden=!!q&&!n.dataset.acha.includes(q))}

  /* ---------- gravar ---------- */
  const falha=e=>X.toast(e.message||String(e));
  async function muda(id,campos,aviso){
   const r=await sb.from('pd_prospects').update(campos).eq('id',id).select('*');if(r.error)throw new Error(r.error.message);if(!r.data?.length)throw new Error('Não gravou: confira o seu acesso ao CRM.');
   Object.assign(D.p.find(p=>p.id===id),r.data[0]);if(aviso)X.toast(aviso);pinta();
  }
  async function mover(id,e){
   const p=D.p.find(x=>x.id===id);if(!p||p.estagio===e)return;
   await muda(id,{estagio:e,...(e==='perdido'?{}:{motivo_perda:null})},p.nome+': '+NOME[e]+'.');
  }
  async function registra(prospect_id,canal,texto){
   const entrada=canal==='resposta';
   /* na versão oficial a resposta passa pela IA, que classifica, respeita o descadastro e já rascunha a volta */
   if(entrada&&!PDReal.ensaio){await servidor({acao:'entrada',id:prospect_id,texto,canal:'email',carteira:'todas'},'O Tumi está lendo a resposta…');return}
   const r=await sb.from('pd_prospect_conversas').insert({prospect_id,canal:entrada?'email':canal,direcao:entrada?'entrada':'saida',status:entrada?'recebida':'rascunho',corpo:texto.slice(0,4000),escrito_por:'humano'}).select('*').single();
   if(r.error)throw new Error(r.error.message);D.m.unshift(r.data);
   if(canal!=='nota')await muda(prospect_id,{ultimo_contato:new Date().toISOString()});else pinta();
   X.toast('Registrado.');
  }
  async function novoContato(prospect_id,v){
   if(!v.nome?.trim()&&!v.email&&!v.zap)throw new Error('Escreva ao menos o nome.');
   const r=await sb.from('pd_prospect_contatos').insert({prospect_id,nome:v.nome?.trim()||'Contato',cargo:v.cargo||null,email:v.email?.trim().toLowerCase()||null,zap:v.zap?.replace(/\D/g,'')||null,principal:!contatosDe(prospect_id).length}).select('*').single();
   if(r.error)throw new Error(r.error.message);D.c.unshift(r.data);
  }
  async function salvaNovo(v){
   const nome=v.nome.trim();if(!nome)return;
   const rep=D.p.find(p=>p.nome.trim().toLowerCase()===nome.toLowerCase()&&p.carteira_id===v.carteira);if(rep){X.toast('Já existe nesta carteira: abrindo.');X.fecha1();abreReg(rep.id);return}
   const r=await sb.from('pd_prospects').insert({nome,segmento:v.segmento||null,cidade:v.cidade||null,uf:v.uf?.toUpperCase()||null,site:v.site||null,instagram:v.instagram||null,carteira_id:v.carteira||null,resp:PDReal.respDe(X.ME),origem:'manual',estagio:v.tipo==='opps'?'qualificando':'novo',criado_por:PDReal.eu().id}).select('*').single();
   if(r.error)throw new Error(/duplicate|unique/i.test(r.error.message)?'Essa empresa já está nesta carteira.':r.error.message);
   D.p.unshift(r.data);if(v.contato||v.email||v.zap)await novoContato(r.data.id,{nome:v.contato,email:v.email,zap:v.zap});
   X.toast('Salvo.');X.fecha1();abreReg(r.data.id);
  }
  async function deMeta(id){
   const m=D.ml.find(x=>String(x.id)===id);if(!m)return;
   const r=await sb.from('pd_prospects').insert({nome:m.nome||m.email||'Lead da Meta',zap:m.telefone?.replace(/\D/g,'')||null,origem:'meta ads',obs:m.campanha_nome?'Campanha: '+m.campanha_nome:null,carteira_id:m.client_id||casa()?.id||null,resp:PDReal.respDe(X.ME),estagio:'novo',criado_por:PDReal.eu().id}).select('*').single();
   if(r.error)throw new Error(r.error.message);D.p.unshift(r.data);
   await novoContato(r.data.id,{nome:m.nome,email:m.email,zap:m.telefone});
   const u=await sb.from('meta_leads').update({status:'convertido'}).eq('id',m.id);if(!u.error)m.status='convertido';
   abreReg(r.data.id);
  }
  /* o que usa IA ou manda mensagem passa pelo servidor; na cópia de teste fica travado lá */
  async function servidor(corpoReq,aviso){
   if(PDReal.ensaio){X.toast('Aqui no sd isso fica travado: a IA e o envio só funcionam na versão oficial.');return false}
   X.toast(aviso);await PDReal.php('pd-vendas.php',corpoReq);await carrega(true);return true;
  }
  function csv(){
   const q=v=>'"'+String(v??'').replace(/^([=+\-@])/,"'$1").replaceAll('"','""')+'"';
   const l=[['Empresa','Segmento','Cidade','UF','Estágio','Nota','Dono','Carteira','Origem','Contato','E-mail','WhatsApp']].concat(doCart(D.p).map(p=>{const c=contatosDe(p.id)[0]||{};return [p.nome,p.segmento,p.cidade,p.uf,NOME[p.estagio],p.nota,dono(p),cliNome(p.carteira_id),p.origem,c.nome,c.email,c.zap||p.zap]}));
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+l.map(x=>x.map(q).join(';')).join('\r\n')],{type:'text/csv'}));a.download='CRM '+hoje()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }

  function comando(cmd,id){
   switch(cmd){
    case 'crm':abre(ABAS.some(a=>a[0]===id)?id:'inicio');return true;
    case 'sales':abre('inicio');return true;
    case 'leads':abre('leads');return true;
    case 'crmLead':abre('leads');return true;
    case 'crmVer':est.vista.leads=id==='perdido'?'perdido':'abertos';est.vista.opps=id==='ganho'?'ganho':'abertos';abre(LEAD.includes(id)?'leads':'opps');return true;
    case 'crmReg':abreReg(id);return true;
    case 'crmConta':est.conta=id;X.modal(tituloDe(),'<div class="page telaT crmT" data-conta="'+id+'">'+conta(id)+'</div>');return true;
    case 'crmModo':est.modo[est.aba]=id;lista();return true;
    case 'crmSub':est.sub=id;pinta();return true;
    case 'crmNovo':if(D)novo(id);return true;
    case 'crmDig':X.tela('Prospecção · Dig','vendas.html');return true;
    case 'crmMove':{const [p,e]=id.split(',');mover(p,e).catch(falha);return true}
    case 'crmPerde':{const p=D.p.find(x=>x.id===id);X.modal('Desqualificar','<div class="page telaT crmT" data-novo="perda"><form class="formC" data-crm="perda"><p class="copy largo">'+h(p.nome)+' sai do funil aberto. Dá para reabrir depois.</p><label class="largo">Motivo<input name="motivo" maxlength="200" placeholder="sem verba, sem interesse, fora do perfil…"></label><input type="hidden" name="id" value="'+id+'"><button type="submit" class="chipF on">Confirmar</button></form></div>');return true}
    case 'crmTarefa':{const p=D.p.find(x=>x.id===id);X.novaTarefa({client:cli(p.carteira_id)?.name||casa()?.name,title:'Falar com '+p.nome,brief:proximo(p)+'\nCRM:'+p.id});em=0;return true}
    case 'crmTarefaConta':X.novaTarefa({client:cli(id)?.name});return true;
    case 'crmMeta':deMeta(id).catch(falha);return true;
    case 'crmSalvaR':{const b=document.querySelector('#pane [data-corpo="'+id+'"]').value.trim(),a=document.querySelector('#pane [data-ass="'+id+'"]')?.value;if(!b){X.toast('A mensagem está vazia.');return true}
     sb.from('pd_prospect_conversas').update({corpo:b.slice(0,4000),...(a!==undefined?{assunto:a.slice(0,120)}:{})}).eq('id',id).select('*').then(r=>{if(r.error||!r.data?.length)return X.toast('Não salvou.');Object.assign(D.m.find(x=>x.id===id),r.data[0]);X.toast('Rascunho salvo.')});return true}
    case 'crmRejeita':sb.from('pd_prospect_conversas').update({status:'rejeitada'}).eq('id',id).select('*').then(r=>{if(r.error||!r.data?.length)return X.toast('Não descartou.');Object.assign(D.m.find(x=>x.id===id),r.data[0]);pinta()});return true;
    case 'crmEnviar':{const b=document.querySelector('#pane [data-corpo="'+id+'"]')?.value.trim(),a=document.querySelector('#pane [data-ass="'+id+'"]')?.value;if(!b){X.toast('A mensagem está vazia.');return true}
     /* grava o texto que está na tela antes de enviar: vai o que a pessoa leu */
     (PDReal.ensaio?Promise.resolve():sb.from('pd_prospect_conversas').update({corpo:b.slice(0,4000),...(a!==undefined?{assunto:a.slice(0,120)}:{})}).eq('id',id).then(r=>{if(r.error)throw new Error(r.error.message)})).then(()=>servidor({acao:'enviar',conversa:id,carteira:'todas'},'Enviando…')).catch(falha);return true}
    case 'crmEscreve':{const [p,canal]=id.split(',');servidor({acao:'escrever',id:p,canal,carteira:'todas'},'O Tumi está escrevendo…').catch(falha);return true}
    case 'crmCliente':servidor({acao:'ganhou',id,carteira:'todas'},'Criando o cliente…').catch(falha);return true;
    case 'crmCsv':csv();return true;
    case 'pick':if(id==='dig'||id==='leads'){abre(id==='leads'?'leads':'inicio');return true}return false;
   }
   return false;
  }

  document.addEventListener('submit',e=>{
   const f=e.target;if(!f.dataset?.crm)return;e.preventDefault();e.stopImmediatePropagation();
   const v=Object.fromEntries(new FormData(f)),id=f.closest('.crmT').dataset.reg,b=f.querySelector('[type=submit]');if(b.disabled)return;b.disabled=true;
   const faz=f.dataset.crm==='atividade'?()=>v.corpo.trim()?registra(id,v.canal,v.corpo.trim()):Promise.resolve()
    :f.dataset.crm==='contato'?()=>novoContato(id,v).then(()=>{X.toast('Contato salvo.');pinta()})
    :f.dataset.crm==='detalhes'?()=>muda(id,Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x.trim()===''?null:x.trim()]).filter(([k,x])=>k!=='nome'||x)),'Salvo.')
    :f.dataset.crm==='novo'?()=>salvaNovo(v)
    :()=>muda(v.id,{estagio:'perdido',motivo_perda:v.motivo.trim()||null},'Desqualificado.').then(()=>X.fecha1());
   faz().catch(falha).finally(()=>b.disabled=false);
  },true);
  document.addEventListener('input',e=>{if(e.target.dataset?.crmBusca!==undefined){est.busca=e.target.value;filtraTexto()}});
  document.addEventListener('change',e=>{
   const t=e.target;if(t.dataset?.crmVista){est.vista[t.dataset.crmVista]=t.value;lista()}else if(t.dataset?.crmCart!==undefined){est.cart=t.value;lista()}
  });
  /* arrastar no kanban, no computador */
  let preso='';
  document.addEventListener('dragstart',e=>{const c=e.target.closest?.('.carC');preso=c?.dataset.id||'';if(c)e.dataTransfer.setData('text/plain',preso)});
  document.addEventListener('dragover',e=>{if(preso&&e.target.closest?.('[data-solta]'))e.preventDefault()});
  document.addEventListener('drop',e=>{const s=e.target.closest?.('[data-solta]');if(!preso||!s)return;e.preventDefault();const id=preso;preso='';mover(id,s.dataset.solta).catch(falha)});

  return {comando,abre,pinta};
 };
 return {criar};
})();
