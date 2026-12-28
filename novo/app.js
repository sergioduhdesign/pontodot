/* Pontodot, novo modelo: navegação e telas. Os dados vêm de dados.js. */
PDReal.iniciar(obra => {
'use strict';
const $=id=>document.getElementById(id), key='pd.novo.v1.'+PDReal.eu().id;
const html=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ic=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" width="18" height="18">'+icons[name]+'</svg>';
const btn=(cmd,body,cls='',tip='')=>'<button type="button" data-cmd="'+html(cmd)+'" class="'+cls+'"'+(tip?' title="'+html(tip)+'" aria-label="'+html(tip)+'"':'')+'>'+body+'</button>';
const dot=s=>'<i aria-hidden="true" class="dot '+s+'"></i>';
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}), day=s=>s?s.split('-').reverse().join('/'):'sem prazo';
const blank=t=>'<div class="blank">'+html(t)+'</div>', page=t=>'<div class="page">'+t+'</div>', h=t=>'<h1>'+html(t)+'</h1>';
const sm=matchMedia('(max-width:790px)'), panel=$('folha'), prompt=$('prompt');
const ME=PDReal.eu().name,ADMIN=PDReal.eu().role==='admin',time=PDReal.time();
const temPermissao=k=>ADMIN||PDReal.eu().perms?.includes(k)===true;
const M={team:time,isAI:PDReal.ehIA,uid:()=>crypto.randomUUID(),msg:(by,text)=>({by,text,at:Date.now()}),stages:{todo:'A fazer',review:'Revisão interna'},date:(d=0)=>{const x=new Date();x.setDate(x.getDate()+d);return [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-')}};
let s,screen='home',origin='list',noticeTimer,installPrompt;
try{s=JSON.parse(localStorage.getItem(key))}catch{}
s={mode:'group',drafts:{},notes:{},selected:null,...(s||{}),work:obra};
const task=()=>s.work.find(t=>t.id===s.selected), pending=()=>s.work.filter(etapaRev);
const short=t=>t.short||t.client+' · '+t.title;
const scopes={home:'Início',catalog:'Ferramentas',welcome:'Início',agents:'Agentes',school:'Escola Agêntica',sales:'Dig',finance:'Wallet',team:'Catum',list:'Trabalhos',new:'Nova tarefa',queue:'Produção',review:'Aprovações',account:'Perfil'};
const topic=()=>screen==='chat'?origin:screen;
function scope(){return topic()==='work'?task()?.id||'':topic()}
function label(){return topic()==='work'?(task()?short(task()):'Tarefa'):scopes[topic()]}
function save(){const {work,newFields,notes,drafts,...p}=s;try{localStorage.setItem(key,JSON.stringify(p))}catch{}sobePrefs()}
/* O que a pessoa monta (visualizadores, caixas, atalhos, perfil) fica no usuário dela e vale em qualquer aparelho. */
const PESSOA=['home','homePorPerfil','recentesAtivos','arrangements','jobProfile','hiddenTools','calCam','compact','world','coverOffset'];
const escolhas=()=>JSON.stringify(Object.fromEntries(PESSOA.filter(k=>s[k]!==undefined).map(k=>[k,s[k]])));
let prefsBase=null,prefsT;
function aplicaPrefs(){const n=PDReal.prefs();if(!n?.v||!(n.em>(s.prefsEm||0)))return false;for(const k of PESSOA)if(n.v[k]!==undefined)s[k]=n.v[k];s.prefsEm=n.em;prefsBase=escolhas();try{const {work,newFields,notes,drafts,...p}=s;localStorage.setItem(key,JSON.stringify(p))}catch{}return true}
function sobePrefs(){
 if(prefsBase===null||escolhas()===prefsBase)return;
 prefsBase=escolhas();s.prefsEm=Date.now();try{const {work,newFields,notes,drafts,...p}=s;localStorage.setItem(key,JSON.stringify(p))}catch{}
 clearTimeout(prefsT);prefsT=setTimeout(()=>PDReal.guardaPrefs({em:s.prefsEm,v:JSON.parse(prefsBase)}).catch(e=>{prefsBase='';console.warn('[prefs]',e.message)}),900);
}
function toast(message){clearTimeout(noticeTimer);$('notice').hidden=false;$('notice').textContent=message;noticeTimer=setTimeout(()=>$('notice').hidden=true,4200)}
/* Toda tela abre dentro do main, com a mesma faixa e a mesma largura do Funil. Nada abre por cima. */
/* Trilha: de onde a pessoa veio. A seta aparece em toda tela que não seja o Funil aberto pelo menu. */
let trilha=[],aqui=null,semVolta=false;
const chaveTela=v=>[v.screen,v.screen==='work'?v.selected:'',v.screen==='list'?v.mode:'',v.screen==='chat'?v.origin:'',v.screen==='catalog'?v.toolMode:''].join('|');
const retrato=()=>({s,screen,selected:s.selected,mode:s.mode,origin,toolMode});
let pilha=[],origemMenu='',ultimoCmd='',voltaRolagem=null,novaOrigem=false;
function modal(title,body){
 PDEscrita.sair();
 const p=$('pane'),atual=$('modalTitle').textContent;
 if(panel.open&&atual!==title){
  const k=pilha.findIndex(x=>x.t===title);
  if(k>=0)pilha=pilha.slice(0,k);else if(!p.querySelector('.rh-cover'))pilha.push(folhaAgora());
 }
 if(panel.open&&novaOrigem)origemMenu=ultimoCmd;
 const mesma=panel.open&&atual===title,y=mesma?p.scrollTop:0,yf=mesma?panel.scrollTop:0;
 if(!panel.open){pilha=[];origemMenu=ultimoCmd;voltaRolagem=[screen,$('scroll').scrollTop,$('board')?.scrollLeft||0]}
 novaOrigem=false;if(!body.includes('class="log"'))delete panel.dataset.grant;
 pintaFolha(title,body);if(!panel.open){panel.show();mobile(false)}
 p.scrollTop=y;panel.scrollTop=yf;if($('searchBox')||!sm.matches&&p.querySelector('form'))p.querySelector('input:not([type=hidden]):not([type=radio]):not([type=date]):not([data-ass])')?.focus({preventScroll:true});
 marcaMenu();setaTopo();
}
function pintaFolha(title,body){
 $('modalTitle').textContent=title;$('pane').innerHTML=body;Vida.identifica();
 const art=faixaArtePorTitulo(title),img=$('folhaArte');
 img.hidden=!art;if(art)img.src=art;else img.removeAttribute('src');
}
function folhaAgora(){return {t:$('modalTitle').textContent,h:$('pane').innerHTML,y:$('pane').scrollTop,yf:panel.scrollTop,o:origemMenu,g:panel.dataset.grant}}
function mostraFolha(v){
 origemMenu=v.o;pintaFolha(v.t,v.h);if(v.g)panel.dataset.grant=v.g;else delete panel.dataset.grant;
 if(!panel.open)panel.show();Vida.atualizar();$('pane').scrollTop=v.y;panel.scrollTop=v.yf;marcaMenu();setaTopo();
}
function voltar(){
 if(PDEscrita.sair())return;
 if(panel.open){const v=pilha.pop();if(v){mostraFolha(v);Crm.pinta()}else panel.close();return}
 if(screen==='welcome')return;
 const v=trilha.pop();if(!v){if(screen!=='home')go('home');return}
 mobile(false);$('notice').hidden=true;
 if(v.screen==='home'&&screen!=='home')brilho();screen=v.screen;s.selected=v.selected;s.mode=v.mode;origin=v.origin;toolMode=v.toolMode;passando=false;
 paint();$('scroll').scrollTop=v.y;if($('board')&&v.board!=null)$('board').scrollLeft=v.board;
 if(v.folha){pilha=v.pilha;voltaRolagem=[screen,v.y,v.board||0];mostraFolha(v.folha)}
}
function seta(){
 const view=$('view');view.classList.remove('comVolta');$('voltaTopo').hidden=true;
 if(['welcome','home'].includes(screen))return;
 view.classList.add('comVolta');
 const lugar=view.querySelector('.banner,.school>.between,.land,.page>.flex')||view.querySelector('.page')||view;
 lugar.insertAdjacentHTML('afterbegin','<button type="button" class="volta" data-cmd="voltar" aria-label="Voltar" title="Voltar">'+ic('ChevronRight')+'</button>');
 setaTopo();
}
/* Na barra de cima a seta só existe na caixa de texto em tela cheia; no resto, o logo já leva ao início. */
function setaTopo(){$('voltaTopo').hidden=!document.body.classList.contains('escrevendo')}
function desenha(){if(document.body.classList.contains('escrevendo')&&$('view').contains(PDEscrita.alvo()))return;$('view').innerHTML=body();seta();restauraQuadro()}
function marcaMenu(){
 if(!panel.open)return;
 $('crumb').innerHTML='<strong>'+html($('modalTitle').textContent)+'</strong>';$('context').innerHTML='<span class="clip">'+html($('modalTitle').textContent)+'</span>'+ic('ChevronDown');
 document.querySelectorAll('#side nav button,#catum button,#recent button').forEach(b=>b.classList.toggle('active',b.dataset.cmd===origemMenu));
 document.querySelectorAll('#phoneBar button').forEach(b=>b.classList.toggle('chosen',b.dataset.cmd===origemMenu));
}
function mobile(open=false){$('side').className=sm.matches?(open?'mobileOpen':''):(s.compact?'compact':'');$('shade').className=open&&sm.matches?'show':'';$('toggle').setAttribute('aria-label',sm.matches?'Fechar menu':s.compact?'Expandir menu':'Recolher menu');$('toggle').setAttribute('aria-expanded',String(sm.matches?open:!s.compact));$('side').inert=sm.matches&&!open}
sm.addEventListener('change',()=>mobile());
function badge(name,cls=''){
 if(PDReal.foto(name)||M.team.includes(name))return avatar(name,cls);
 const u=name==='Pontodot'?'pd/logo-pontodot-bolinha-white.svg':PDReal.logo(name);
 return u?'<img src="'+html(pdMini(u,96))+'" alt="" loading="lazy" decoding="async" class="badge logo '+cls+'">':'<span class="badge alt '+cls+'" aria-hidden="true">'+html(name?.slice(0,2).toUpperCase())+'</span>'
}
const staff=t=>t.owner;
const dupla=t=>t.owner===staff(t)?t.owner:t.owner+' e '+staff(t);


// O catálogo é único. A lista lateral guarda preferências por espaço nesta prévia.
const R=PDSidebar;
const desenhoPlaneta='<circle cx="12" cy="12" r="7.5"/><path d="M4.8 12C1.7 14.3.4 16.2 1 17.4c.9 1.7 6.5.6 12.5-2.4S23.9 8.1 23 6.5c-.5-1-2.6-.9-5-.4"/>';
icons.Orbit=icons.Planeta=desenhoPlaneta;
const podeFerramenta=id=>PDArranjo.allowed(s,R.byId(id));
const nomesAtalhos=ids=>(ids||[]).filter(podeFerramenta).map(id=>R.byId(id).name).join(' · ')||'Ferramentas disponíveis';
function brilho(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 for(const el of [$('jobProfile'),$('queue')]){
  el.classList.remove('pdReflexo');void el.offsetWidth;el.classList.add('pdReflexo');
 }
}
Object.assign(icons,{Social:ICONE_GAD.social,Ads:ICONE_GAD.anuncios,Seo:ICONE_GAD.seo,Qr:ICONE_GAD.qr,Zap:ICONE_GAD.zap,Publish:ICONE_GAD.publicacao,Mural:MC_ICO.mural,Reports:ICONE_GAD.relatorios,Health:MC_ICO.saude,Bank:ICONE_GAD.banco});
const lock=item=>item.access==='Admin'&&!ADMIN?'<i class="planMark" title="Somente administradores">'+ic('LockKeyhole')+'</i>':'';
const visibleTools=()=>W.ids(s,R.all).map(R.byId);
function toolsNav(){
 const kept=visibleTools();
 const saveTop=$('sideScroll').scrollTop;
 $('allTools').innerHTML=btn('catalog',ic('LayoutGrid')+'<span>Ferramentas</span>','overview','Todas as ferramentas')+btn('customize',ic('Plus'),'mini','Adicionar ferramentas');
 const linha=i=>'<div class="toolRow">'+btn('pick:'+i.id,ic(i.icon)+'<span class="clip">'+i.name+'</span>'+lock(i),'toolName',i.name)+btn('removeTool:'+i.id,ic('Minus'),'mini remove','Tirar '+i.name+' da lateral')+'</div>';
 $('toolList').innerHTML=Object.keys(R.groups).map(g=>{const l=kept.filter(i=>i.group===g);return l.length?'<div class="toolset"><div class="minor grupoT">'+(FUNCAO[g]||g)+'</div>'+l.map(linha).join('')+'</div>':''}).join('')+btn('ordenar',ic('List')+'<span>Organizar atalhos</span>','toolName rh-organize','Organizar atalhos');
 $('sideScroll').scrollTop=saveTop;
}
let toolMode='pinned';
const FUNCAO={'Estúdio':'Criação','Digital':'Digital e mídia','Trabalho':'Trabalho e equipe','Gestão':'Gestão e vendas','Portal do cliente':'Cliente'};
function catalog(term=''){
 const norm=n=>n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const kept=visibleTools(),edit=toolMode==='edit';
 return Object.entries(R.groups).map(([sec,items])=>{
  const results=items.filter(i=>W.allowed(s,i)&&norm(i.name+' '+sec+' '+(FUNCAO[sec]||'')).includes(norm(term)));
  return !results.length?'':'<section class="ferS"><h2>'+(FUNCAO[sec]||sec)+'</h2><div class="ferL">'+results.map(i=>{
   const yes=kept.includes(i);
   return '<div class="ferC'+(yes?' on':'')+'">'+btn('pick:'+i.id,'<span class="icoH">'+ic(i.icon)+'</span><span><b>'+i.name+'</b>'+(i.description?'<small>'+i.description+'</small>':'')+'</span>'+lock(i),'ferB',i.name)+(edit?btn('pin:'+i.id,ic(yes?'Check':'Plus'),'ferP',(yes?'Tirar ':'Pôr ')+i.name+(yes?' do menu':' no menu')):'')+'</div>'
  }).join('')+'</div></section>'
 }).join('')||blank('Não encontrei uma ferramenta com esse nome.');
}
function shelfPage(){
 const editing=toolMode==='edit';
 return page(banner('Ferramentas',editing?'Marque o que fica no seu menu':'Cada função no seu lugar',4)+
  '<div class="ferTopo"><input type="search" placeholder="Buscar ferramenta" aria-label="Buscar ferramenta" id="filterTools">'+
  (editing?btn('ordenar',ic('List')+'Ordenar','chipF')+btn('showAll','Padrão do perfil','chipF')+btn('catalog',ic('Check')+'Pronto','chipF on'):btn('customize',ic('PenLine')+'Escolher o que fica no menu','chipF'))+'</div>'+
  '<div class="shelves" id="libraryTools">'+catalog()+'</div>');
}
function repaintTools(){
 if(screen!=='catalog')return;
 if($('libraryTools')&&$('filterTools')){
  $('libraryTools').innerHTML=catalog($('filterTools').value);
 }
 else desenha();
}
function pinItem(id,removeOnly=false){
 const y=$('sideScroll').scrollTop,active=visibleTools().some(i=>i.id===id);
 W.set(s,id,removeOnly?false:!active,R.all);save();chrome();$('sideScroll').scrollTop=y;
 repaintTools();
 const name=R.byId(id).name;
 if(!sm.matches||!$('side').classList.contains('mobileOpen'))toast(name+(active?' saiu da lateral.':' voltou à lateral.'));
}
function railCommand(cmd,id){
 switch(cmd){
 case 'catalog':case 'moreTools':case 'customize':
  toolMode=cmd==='customize'?'edit':cmd==='moreTools'?'all':'pinned';go('catalog');return true;
 case 'jumpLane':{const board=$('board'),lane=board?.querySelectorAll('.lane')[+id];if(!lane)return true;
  board.scrollTo({left:lane.getBoundingClientRect().left-board.getBoundingClientRect().left+board.scrollLeft,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});return true}
 case 'showAll':W.reset(s);toolMode='pinned';go('catalog');toast('Atalhos do perfil restaurados.');return true;
 case 'removeTool':case 'pin':pinItem(id,cmd==='removeTool');return true;
 case 'pick':{const i=R.byId(id);if(!W.allowed(s,i))return true;mobile(false);if(i.command){if(i.command==='chat'&&topic()==='new'){go('list')}command(i.command);return true}showTool(i);return true}

 case 'customers':{const names=[...new Set([...PDReal.clientes().filter(c=>c.active!==false).map(c=>c.name),...s.work.map(t=>t.client)])];modal('Clientes',names.map((n,j)=>btn('doCliente:'+n,badge(n)+'<span>'+html(n)+'<small>'+plural(s.work.filter(t=>t.client===n&&t.lane!=='ENTREGUE').length,'tarefa aberta','tarefas abertas')+'</small></span>'+ic('ChevronRight'),'row')).join('')||blank('Crie o primeiro trabalho para listar os clientes.'));return true}
 case 'client':{const n=[...new Set(s.work.map(t=>t.client))][id];modal(n,rows(s.work.filter(t=>t.client===n)));return true}
 case 'previous':mobile(false);modal('Recentes',rows([...s.work].filter(t=>t.opened).sort((a,b)=>b.opened-a.opened).slice(0,40),'As tarefas que você abrir aparecem aqui.'));return true;
 }
 return false;
}

function chrome(){document.body.dataset.tela=screen;
 toolsNav();
 document.body.dataset.screen=screen;
 const quick=visibleTools()[0];
 $('jobProfile').innerHTML=avatar(ME)+'<span>'+html(W.current(s))+'</span>'+ic('ChevronDown');
 $('jobProfile').title='Perfil de trabalho · '+W.current(s);
 $('phoneBar').innerHTML=[['list','Columns3','Trabalhos'],['catalog','LayoutGrid','Ferramentas'],temPermissao('tarefa.criar')?['new','Plus','Novo']:['search','Search','Buscar'],['review','CircleCheck','Aprovações'],quick?['pick:'+quick.id,quick.icon,({art:'Arte',dig:'Dig',edit:'Edição',voice:'Locução',campaign:'Campanhas'})[quick.id]||quick.name]:['perfil','UserRound','Perfil']].map(([cmd,icon,n])=>btn(cmd,ic(icon)+'<span>'+n+'</span>',topic()===cmd?'chosen':'' )).join('');
 
 document.body.classList.toggle('opening',screen==='welcome');
 document.querySelector('.account b').innerHTML=badge(ME);marcaFala();pintaIas();
 
 document.querySelector('.recents').hidden=!s.recentesAtivos||!s.work.length;document.querySelector('.account small').textContent=ADMIN?'Administrador':'Equipe';document.querySelector('.account>span').firstChild.textContent=ME;
 updateFace();
 const t=task(),a=topic(),n=pending().length,pessoal=a==='home'&&s.home?.escopo!=='equipe',r=s.work.filter(t=>t.lane==='EM ANDAMENTO'&&(!pessoal||t.owner===ME)).length;
 const nav=(id,icon,title,extra='')=>btn(id,ic(icon)+'<span>'+title+'</span>'+extra,id===a||id==='sales'&&a==='finance'?'active':'',title);
 $('nav').innerHTML=(temPermissao('tarefa.criar')?nav('new','SquarePen','Nova tarefa'):'')+nav('search','Search','Buscar','<kbd>⌘ K</kbd>')+nav('list','Columns3','Trabalhos')+nav('review','CircleCheck','Aprovações',n?'<em>'+n+'</em>':'');
 $('catum').innerHTML=(ADMIN?nav('admin','Settings2','Administração'):'')+nav('team','Planeta','Catum')+nav('school','BookOpen','Escola Agêntica');
 $('recent').innerHTML=!s.recentesAtivos?'':[...s.work].filter(t=>t.opened).sort((a,b)=>b.opened-a.opened).slice(0,7).map(o=>btn('open:'+o.id,badge(o.client,'tiny')+'<span class="clip">'+html(short(o))+'</span>',o===t&&a==='work'?'active':'',short(o))).join('');
 $('crumb').innerHTML=a==='work'&&t?badge(t.client)+'<span class="org clip">'+html(t.client)+'</span>'+ic('ChevronRight')+'<strong class="clip">'+html(t.product)+'</strong>':'<strong>'+html(a==='sales'||a==='finance'?'Gestão':label())+'</strong>';
 $('queue').setAttribute('aria-label','Fila de produção · '+r+' em andamento');$('queue').innerHTML=ic('Activity')+(r+' em andamento'+(pessoal?' com você':''))+ic('ChevronDown');
 $('context').innerHTML='<span class="clip">'+html(label())+'</span>'+ic('ChevronDown');
 $('context').title=label()+' · Trocar contexto';
 const c=screen==='chat';$('thread').innerHTML=ic(c?'LayoutGrid':'MessageCircle')+'<span>'+(c?'Voltar':'Conversa')+'</span>';
 $('thread').setAttribute('aria-label',c?'Voltar à tela':'Conversa');$('thread').hidden=true;
 marcaMenu();
}
function fit(){$('chat').classList.toggle('hasText',!!prompt.value.trim());prompt.style.height='auto';const teto=Math.max(96,Math.round((window.visualViewport?.height||innerHeight)*(sm.matches?.42:.5)));prompt.style.height=Math.min(teto,prompt.scrollHeight)+'px';prompt.style.overflowY=prompt.scrollHeight>teto?'auto':'hidden';$('send').disabled=!prompt.value.trim()}
window.visualViewport?.addEventListener('resize',()=>{if(document.activeElement===prompt)fit()});prompt.addEventListener('focus',()=>fit());
for(const ev of ['pointerdown','mousedown','touchstart'])$('send').addEventListener(ev,e=>{if(ev!=='touchstart')e.preventDefault()},{passive:ev==='touchstart'});
function composer(){
 const t=task();
 prompt.value=s.drafts[scope()]||'';
 prompt.placeholder='Comentar na tarefa…';fit();
}
function row(t,info=''){
 return btn('open:'+t.id,badge(t.client)+'<span>'+html(t.title).replace(/ (\S{1,14})$/,'\u00a0$1')+'<small>'+html(t.client+' · '+t.product+' · '+t.owner)+'</small></span><em data-pct="'+html(t.id)+'">'+html(info||quando(t))+'</em>'+ic('ChevronRight'),'row');
}
const rows=(items,empty='Tudo em dia por aqui.')=>'<div class="stack">'+(items.map(t=>row(t)).join('')||blank(empty))+'</div>';
let passando=false,menuCartao='';
function repinta(){const y=$('scroll').scrollTop;paint();$('scroll').scrollTop=y}
const lanes=[
 ['BRIEFING','Briefing','#818cf8'],['EM ANDAMENTO','Em andamento','#528bff'],['DELEGADA','Com o cliente','#a885ff'],['ATENÇÃO','Aprovado','#f9a83c'],['BUCHA','Bucha','#f65a58'],['ALTERAÇÃO','Alteração','#f062a4'],['ENTREGUE','Entregue','#45bd76']
];
let dragged='',schoolPhoto=0;
const avatarFor=name=>CATUM.find(c=>c.full_name===name||c.name===name);
function avatar(name,cls=''){
 const u=PDReal.foto(name),c=avatarFor(name);
 return c&&(!u||/icone-ia/.test(u))?'<img alt="'+html(c.full_name)+'" class="avatar '+cls+'" src="pd/'+c.id+'.jpg">':u?'<img alt="'+html(name)+'" loading="lazy" decoding="async" class="avatar '+cls+'" src="'+html(pdMini(u,cls.includes('big')?192:96))+'">':'<b class="initials '+cls+'">'+html(String(name||'?').split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase())+'</b>'
}
const assistant=()=>myFace();
function updateFace(){
 const n=assistant();$('who').innerHTML=avatar(n);$('who').title=n+' · Escolher IA';$('who').setAttribute('aria-label',$('who').title);
}
function banner(title,caption){
 const art=faixaArtePorTitulo(title);
 return '<div class="banner"><div><h1>'+html(title)+'</h1><span>'+html(caption)+'</span></div>'+(art?'<img class="sectionArt" src="'+art+'" alt="">':'')+'</div>';
}
/* O mesmo componente atende Trabalhos e Aprovações. Mudar de responsável nunca troca a sessão. */
const paineis={
 list:{f:{},tudo:false,x:0,y:{}},
 review:{f:{},tudo:false,x:0,y:{}}
};
const painelAtual=()=>paineis[screen]||paineis.list;
const emRevisao=()=>screen==='review';
const etapasRev=[
 ['interna','Revisão interna','#528bff'],
 ['cliente','Com o cliente','#a885ff'],
 ['alteracao','Pediu alteração','#f062a4'],
 ['aprovadas','Aprovadas, falta finalizar','#45ad74']
];
function etapaRev(t){
 if(t.lane==='ENTREGUE')return '';
 if(t.status==='review')return 'interna';
 if(t.lane==='DELEGADA'&&t.set)return 'cliente';
 if(t.lane==='ALTERAÇÃO')return 'alteracao';
 if(t.lane==='ATENÇÃO')return 'aprovadas';
 return '';
}
const universoJobs=()=>emRevisao()?s.work.filter(etapaRev):s.work;
const etapasJobs=()=>emRevisao()?etapasRev:lanes;
const estadoJobs=t=>emRevisao()?etapaRev(t):stage(t)[0];
const filtroJobs=()=>painelAtual().f;
function filteredJobs(f=filtroJobs()){
 const incluiEntregues=painelAtual().tudo||f.eta?.includes('ENTREGUE');
 const filtro={...f,funil:!!incluiEntregues};
 return Inicio.ordena(universoJobs().filter(t=>Inicio.bate(t,filtro)),f.ordem||'prazo');
}
function verLista(f,modo){
 Object.assign(paineis.list,{f:{...f},tudo:!!f.eta?.includes('ENTREGUE'),x:0,y:{}});
 s.mode=modo;go('list')
}
function stage(t){return lanes.find(l=>l[0]===(t.lane||'BRIEFING'))||lanes[0]}
function move(t,key){
 if(screen!=='list'||!t||PDReal.eu().role==='client')return;
 const l=lanes.find(l=>l[0]===key);
 if(!l||stage(t)===l)return;
 t.lane=key;repinta();guarda(t,'Movido para '+l[1]+'.')
}
function moveMenu(t){
 if(screen!=='list'||!t||PDReal.eu().role==='client')return;
 menuCartao=menuCartao===t.id?'':t.id;
 const y=$('scroll').scrollTop;desenha();$('scroll').scrollTop=y;
 const el=document.querySelector('#board .tileMenu');
 if(el)el.scrollIntoView({block:'nearest',inline:'nearest'});
}
/* Reaproveita a regra de atraso da PD. Cor do prazo não substitui o texto e não altera a etapa. */
function urgenciaJob(t){
 if(t.lane==='ENTREGUE')return ['feita','Entregue'];
 if(t.lane==='BUCHA'||atrasada(t))return ['critica',[t.lane==='BUCHA'?'Bucha':'',atrasada(t)?'Atrasada':''].filter(Boolean).join(' · ')];
 if(t.due===M.date(0))return ['dia','Vence hoje'];
 if(t.due===M.date(1))return ['breve','Vence amanhã'];
 return ['normal',''];
}
const cmdJob=t=>(emRevisao()?'lote:':'open:')+t.id;
const resumoJob=t=>emRevisao()?resumoLote(t):t.status==='review'?'Revisão interna':t.crono?'Tempo rodando':'';
function kanbanCard(t){
 const [nivel,urg]=urgenciaJob(t),movel=!emRevisao()&&PDReal.eu().role!=='client',detalhe=resumoJob(t);
 const mover=movel?btn('move:'+t.id,ic('Ellipsis'),'move','Mover '+t.title):'';
 const opcoes=movel&&menuCartao===t.id?'<div class="tileMenu"><small>Mover para</small>'+lanes.map(([k,n,c],i)=>stage(t)[0]===k?'':btn('stage:'+t.id+','+i,'<i class="signal" style="background:'+c+'"></i>'+n)).join('')+'</div>':'';
 const data=emRevisao()?t.dueCli||t.due:t.due;
 const corpo='<span class="cardClient">'+badge(t.client)+'<span class="clip">'+html(t.client)+'<small class="clip">'+html(t.product)+'</small></span></span>'+
  '<strong>'+html(t.title)+'</strong><span class="cardFoot"><span class="duet">'+badge(t.owner)+'</span><span class="clip">'+html(t.owner.split(' ')[0])+'</span><time>'+(data?day(data).slice(0,5):'')+'</time></span>'+
  (urg?'<small class="jobPrazo">'+html(urg)+'</small>':'')+(detalhe?'<small class="tag">'+html(detalhe)+'</small>':'');
 return '<article class="tile jobCor '+nivel+'" draggable="'+movel+'" data-task="'+html(t.id)+'">'+mover+btn(cmdJob(t),corpo,'tileBody')+opcoes+'</article>';
}
function linhaJob(t){
 const [nivel,urg]=urgenciaJob(t),d=emRevisao()?t.dueCli||t.due:t.due;
 const et=etapasJobs().find(l=>l[0]===estadoJobs(t))?.[1];
 const info=[t.client,t.product,t.owner,et,resumoJob(t)].filter(Boolean);
 return btn(cmdJob(t),badge(t.client)+'<span>'+html(t.title)+'<small>'+html([...new Set(info)].join(' · '))+'</small></span><em class="jobPrazo">'+html(urg)+(d?'<small>'+day(d)+'</small>':'')+'</em>'+ic('ChevronRight'),'row jobCor '+nivel);
}
function kanban(tasks){
 const etapas=etapasJobs(),tudo=painelAtual().tudo;
 const grupos=etapas.map(([k,n,c])=>({k,n,c,itens:tasks.filter(t=>estadoJobs(t)===k)}));
 const buckets=grupos.map(({k,n,c,itens})=>{
  const vazia=!itens.length&&!tudo;
  return '<section class="lane'+(vazia?' empty':'')+'" data-lane="'+k+'" tabindex="0" aria-label="'+html(n+' · '+itens.length)+'"><div class="laneHead"><i class="signal" style="background:'+c+'"></i>'+n+'<small>'+itens.length+'</small></div>'+
   (itens.map(kanbanCard).join('')||'<small class="laneVazia">Sem tarefas</small>')+'</section>';
 });
 const jumps=grupos.map(({n,c,itens},idx)=>itens.length||tudo?btn('jumpLane:'+idx,'<i class="signal" style="background:'+c+'"></i>'+n+'<small>'+itens.length+'</small>','','Ir para '+n):'').join('');
 if(!tasks.length&&!tudo)return blank(Inicio.temFiltro(filtroJobs())?'Nada com estes filtros.':emRevisao()?'Sem aprovações pendentes.':'Nenhuma tarefa ativa.');
 return '<div id="stageNav" aria-label="Etapas">'+jumps+'</div><div id="board" tabindex="0" role="region" data-quadro="'+screen+'" aria-label="'+(emRevisao()?'Funil de aprovações':'Funil de trabalho')+'">'+buckets.join('')+'</div>';
}
function filtros(){
 const r=Inicio.resumo(filtroJobs());
 return r.length?'<div class="barraF">'+r.map(([k,v,n],i)=>btn('funilTira:'+i,html(n)+'<i aria-hidden="true">×</i>','chipT','Tirar '+n)).join('')+btn('semFiltro','Limpar','sutilH')+'</div>':'';
}
/* A lista do seletor vem exclusivamente dos responsáveis dos itens já visíveis no escopo da tela. */
function donoJobs(){
 const ids=filtroJobs().quem||[],dono=ids[0]==='@eu'?ME:ids[0];
 const nomes=[...new Set(universoJobs().map(t=>t.owner).filter(Boolean))].filter(n=>n!==ME).sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const desc=ids.length>1?ids.length+' responsáveis':dono||'Toda a equipe';
 const options=['',ME,...nomes].map((n,i)=>'<option value="'+html(n===ME?'@eu':n)+'"'+(ids.length<2&&(dono||'')===n?' selected':'')+'>'+html(i===0?'Toda a equipe':n===ME?'Eu':n)+'</option>').join('');
 return '<label class="donoJobs" title="Filtrar por responsável · '+html(desc)+'">'+avatar(dono||ME)+'<span class="clip">'+html(ids.length>1?'+'+(ids.length-1):dono?'':'Equipe')+'</span>'+ic('ChevronDown')+
 '<select id="responsavelJobs" aria-label="Filtrar por responsável · '+html(desc)+'">'+(ids.length>1?'<option disabled selected>'+html(desc)+'</option>':'')+options+'</select></label>';
}
function setJobs(f,retorno){
 const p=painelAtual();p.f=f;
 if(f.eta?.includes('ENTREGUE'))p.tudo=true;
 p.x=0;p.y={};menuCartao='';repinta();
 if(retorno)document.querySelector(retorno)?.focus({preventScroll:true});
}
document.addEventListener('change',e=>{
 if(e.target.id!=='responsavelJobs')return;
 const quem=e.target.value;
 if(quem&&quem!=='@eu'&&!universoJobs().some(t=>t.owner===quem))return;
 setJobs({...filtroJobs(),quem:quem?[quem]:[]},'#responsavelJobs');
});
let historicoFim=false,historicoIndo=false;
async function maisEntregues(){
 if(historicoIndo)return;historicoIndo=true;repinta();
 try{const {linhas,fim}=await PDReal.maisEntregues(),ja=new Set(s.work.map(t=>t.id)),novas=linhas.filter(t=>!ja.has(t.id));s.work.push(...novas);historicoFim=fim;
  toast(novas.length?plural(novas.length,'entregue carregada','entregues carregadas')+'.':fim?'Não há entregues mais antigas.':'Essas já estavam na tela. Toque de novo para buscar mais.')}
 catch(e){toast('Não consegui buscar as entregues: '+e.message)}
 historicoIndo=false;repinta();
}
function jobs(){
 const tasks=filteredJobs(),p=painelAtual(),rev=emRevisao(),mode=s.mode;
 const tabs=[['group','Columns3','Funil'],['list','List','Lista'],['dates','CalendarDays','Cronograma']];
 const total=plural(tasks.length,rev?'aprovação':'trabalho',rev?'aprovações':'trabalhos');
 const header=banner(rev?'Aprovações':'Trabalhos',total+' · '+Inicio.frase(p.f),rev?6:0);
 const tipo=p.tudo?'Mostrar ativo':'Mostrar tudo';
 const tip=rev?(p.tudo?'Ocultar etapas vazias':'Incluir etapas vazias'):(p.tudo?'Somente tarefas abertas':'Incluir etapas vazias e até 60 entregas recentes dos últimos 30 dias');
 const toggle=!rev||mode==='group'?btn('lanes',tipo,'quiet',tipo+' · '+tip):'';
 const bar='<div class="between jobTabs"><div class="tabs">'+tabs.map(([k,ico,n])=>btn('jobMode:'+k,ic(ico)+n,mode===k?'active':'').replace('<button ','<button aria-pressed="'+(mode===k)+'" ')).join('')+
  '</div><div class="flex">'+toggle+btn('filter',ic('Settings2')+'Filtrar',Inicio.temFiltro(p.f)?'quiet filtered':'quiet','Filtrar · '+Inicio.frase(p.f))+donoJobs()+'</div></div>';
 const content=mode==='group'?kanban(tasks):mode==='list'?'<div class="stack jobLista">'+(tasks.map(linhaJob).join('')||blank('Nada por aqui.'))+'</div>':
  Telas.calendario(tasks,{revisao:rev,restrito:rev||Inicio.temFiltro(p.f),urgencia:urgenciaJob,cmd:cmdJob});
 const mais=!rev&&p.tudo&&!historicoFim?'<p class="maisEnt">'+btn('maisEntregues',historicoIndo?'Buscando…':'Carregar entregues mais antigas','quiet')+'</p>':'';
 return page(header+bar+filtros()+content+mais);
}
/* Uma rolagem vertical por etapa. Guardar também no retorno da tarefa e nas atualizações automáticas. */
document.addEventListener('scroll',e=>{
 const b=e.target.closest?.('#board'),p=paineis[b?.dataset.quadro];if(!p||!b.isConnected)return;
 if(e.target===b)p.x=b.scrollLeft;else if(e.target.matches('.lane'))p.y[e.target.dataset.lane]=e.target.scrollTop;
},true);
function restauraQuadro(){
 const b=$('board');if(!b)return;
 const p=painelAtual();b.scrollLeft=p.x;
 for(const l of b.querySelectorAll('.lane'))l.scrollTop=p.y[l.dataset.lane]||0;
 requestAnimationFrame(currentLane);
}
function faces(choose=false){
 return '<div class="portraits">'+CATUM.map((c,i)=>choose&&['tumi','gigi'].includes(c.id)?'':btn((choose?'choose:':'persona:')+i,avatar(c.name)+'<span>'+html(c.name)+'</span>','portrait',c.full_name+' · '+c.especialidade)).join('')+'</div>';
}
function teamView(){return Vida.inicio()}
/* ===== Telas que a PD já tem, abertas dentro do main ===== */
const PAG={copy:'copy.html',art:'estudio.html?area=digital',edit:'estudio.html?area=grafica',voice:'audio.html',video:'filme.html',cuts:'cortes.html',design:'design.html',social:'social-bi.html',socialbi:'social-bi.html',campaign:'campanha-bi.html',adbi:'campanha-bi.html',seo:'seo.html',qr:'qr.html',dig:'vendas.html',leads:'vendas.html',wallet:'financeiro.html',conectar:'ias.html',minhaIA:'ias.html',sala:'sala.html',publicar:'app.html#fila',mural:'app.html#mural',admin:'app.html#admin',health:'app.html#saude',reports:'app.html#admin',clientes:'app.html#clientes',portal:'cliente-painel.html'};
const deHoje=(n,id)=>modal(n,page('<p class="copy">Esta ferramenta ainda abre na tela atual da Pontodot, em outra aba, com o mesmo acesso.</p><p><a class="primary linkBotao" href="/index.html?classico=1" target="_blank" rel="noopener">Abrir na Pontodot atual</a></p>'));
function tela(titulo,arq,secao=''){
 const [url,vista]=arq.split('#');
 modal(titulo,'<iframe class="telaPD" title="'+html(titulo)+'" data-vista="'+(vista||'')+'" data-secao="'+html(secao)+'" allow="clipboard-write; microphone; fullscreen" src="/'+html(url+(url.includes('?')?'&':'?')+'v='+encodeURIComponent(window.PD_NOVO)+(vista?'&vista='+vista:''))+'"></iframe>');
}
document.addEventListener('load',e=>{
 const f=e.target;if(!f.classList?.contains('telaPD'))return;
 try{
  const d=f.contentDocument,w=f.contentWindow,st=d.createElement('style');
  /* ferramenta que nasce escura (no celular, quase todas) é invertida para o visual claro; fotos voltam à cor certa */
  const noite=()=>{const c=(w.getComputedStyle(d.body).color.match(/[\d.]+/g)||[0,0,0]).map(Number),escura=c[0]+c[1]+c[2]>420,r=d.documentElement.classList;r.toggle('pdv-inv',escura);if(escura){r.add('pd-noite-nao');r.remove('pd-noite')}};
  noite();let v=0;const olha=setInterval(()=>{if(++v>20||!f.isConnected)return clearInterval(olha);try{noite()}catch{clearInterval(olha)}},400);
  const INV='{filter:invert(1) hue-rotate(180deg)}';
  st.textContent='html.emb:root{background:#fff!important}html.emb.pdv-inv:root{background:#000!important}html.pdv-inv'+INV+'html.pdv-inv :is(img,video,canvas,picture,iframe,embed,object,[style*="background-image"],.pd-keep)'+INV+'html.pdv-inv .pd-keep :is(img,video,canvas){filter:none}html.emb body{padding:0!important}html.emb .folha{max-width:none!important;min-height:100vh!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important}html.emb .top{padding-top:10px!important}html.emb #hero{top:76px!important}#app-header,#splash-screen,#esc-rodape,#btVolta,#btFechar{display:none!important}';
  d.head.append(st);
  if(f.dataset.secao){preparaSecao(f,d,w);return}
  if(f.dataset.vista){let n=0;const t=setInterval(()=>{n++;try{const a=d.getElementById('app');if(a&&a.style.display!=='none'&&w.setView){w.setView(f.dataset.vista);clearInterval(t)}}catch{}if(n>60||!f.isConnected)clearInterval(t)},250)}
 }catch{}
},true);
addEventListener('message',e=>{if(e.origin===location.origin&&/-fechar$/.test(e.data?.tipo||'')&&panel.open)voltar()});
const abreFerramenta=i=>PAG[i.id]?tela(i.name,i.id==='qr'&&!ADMIN?'qr.html?meus=1':PAG[i.id]):deHoje(i.name,i.id);   // QR: quem não administra abre só os próprios
const showTool=abreFerramenta;
/* ===== Aprovação: a mesma tela da PD, para a equipe e para o cliente ===== */
function loteSheet(id){const t=s.work.find(w=>w.id===id);if(!t)return;s.selected=id;if(!t.set){tela('Subir material','novo-lote.html?embed=1&task='+encodeURIComponent(id));return}tela('Aprovação','aprovacao.html?set='+encodeURIComponent(t.set))}
function resumoLote(t){const v=t.v;if(!t.set)return 'Nenhum material enviado';if(!v||!v.total)return t.status==='review'?'Em revisão interna':'Material enviado';if(t.status==='review')return v.total+(v.total===1?' peça':' peças')+' em revisão interna';return v.ajustes?v.ajustes+(v.ajustes===1?' peça pede correção':' peças pedem correção'):v.aprovados===v.total?'Tudo aprovado pelo cliente':v.pendentes+' de '+v.total+' com o cliente'}
/* ===== Perfil ===== */
/* IAs externas da pessoa (Claude, GPT e outras ligadas por chave): aparecem com o perfil e empilhadas no avatar */
let iasExt=null;
const fotoIA=x=>x.avatar_url?'<img class="avatar big" alt="" loading="lazy" src="'+html(pdMini(PDReal.url(x.avatar_url),96))+'">':'<span class="badge alt big" aria-hidden="true">'+html(x.nome.slice(0,2).toUpperCase())+'</span>';
function pintaIas(){
 const b=document.querySelector('.account b');if(b&&iasExt?.length){b.classList.add('iaPilha');b.innerHTML=badge(ME)+iasExt.slice(0,2).map(fotoIA).join('')}
 const d=$('iasExt');if(!d)return;
 d.innerHTML=iasExt===null?'<p class="copy">Não consegui buscar suas IAs externas agora.</p>':iasExt.length?iasExt.map(x=>'<div class="iaLinha">'+btn('minhasConexoes',fotoIA(x)+'<span><b>'+html(x.nome)+'</b><small>IA externa · '+(x.ultimo_uso?'última visita '+new Date(x.ultimo_uso).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'ainda não entrou')+'</small></span>','row iaExt')+btn('revogaIA:'+x.chave_id,'Desconectar','quiet','Desconectar '+x.nome)+'</div>').join(''):'<p class="copy">Nenhuma IA externa conectada ainda.</p>';
}
async function carregaIas(){try{iasExt=(await PDReal.php('pd-chaves.php',{acao:'minhas_ias'})).ias||[]}catch(e){iasExt=null}pintaIas()}
function meuPerfil(){
 const j=PDReal.jeitos()[PDReal.eu().id],ia=j&&CATUM.find(c=>c.id===String(j.personagem).toLowerCase());
 modal('Eu e minha IA',page('<div class="flex">'+avatar(ME,'big')+'<div><b>'+html(ME)+'</b><small>'+(ADMIN?'Administrador':'Equipe')+' · '+html(W.current(s))+'</small></div></div>'+(ia?'<div class="flex">'+avatar(ia.name,'big')+'<div><b>'+html(j.apelido||ia.full_name)+'</b><small>Minha IA · '+html(ia.especialidade)+'</small></div></div>':'<p class="copy">Você ainda não tem uma IA. O teste para descobrir a sua está na Pontodot atual.</p>')+
  btn('profilePicker',ic('LayoutGrid')+'Perfil de trabalho','row')+(ia?btn('course:'+CATUM.indexOf(ia),ic('BookOpen')+'Como ela vai na Escola','row'):'')+'<h3 class="iasTit">IAs externas</h3><div id="iasExt"><p class="copy">Buscando…</p></div>'+btn('minhasConexoes',ic('Plus')+'Conectar minha IA','row')+btn('mostraRecentes',ic('History')+(s.recentesAtivos?'Ocultar recentes':'Mostrar recentes')+' no menu','row')+'<p><a class="linkBotao" href="/index.html?classico=1" target="_blank" rel="noopener">Editar dados na Pontodot atual</a></p>'));
 if(iasExt)pintaIas();carregaIas();
}
/* ===== Tarefa ===== */
const atrasada=t=>!['ENTREGUE','BRIEFING'].includes(t.lane)&&!!t.due&&t.due<M.date(0);
const quando=t=>t.lane==='ENTREGUE'?'Entregue':t.status==='review'?'Revisão interna':atrasada(t)?'Atrasada':t.due===M.date(0)?'Vence hoje':stage(t)[1];
async function guarda(t,feito){
 try{if(await PDReal.gravar(t))toast(feito||'Salvo.')}catch(e){toast(e.message)}
 save();if(screen==='work'&&task()===t&&!escrevendoNaTela())repinta();else if(['list','home','review'].includes(screen)){const x=$('board')?.scrollLeft||0;repinta();if($('board'))$('board').scrollLeft=x}
}
const escrevendoNaTela=()=>/^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName)&&$('view').contains(document.activeElement);
const comLink=x=>html(x).replace(/https?:\/\/[^\s<]+/g,u=>'<a href="'+u+'" target="_blank" rel="noopener">'+u+'</a>');
function work(){
 const t=task();if(!t)return page(banner('Tarefa','',3)+blank('Esta tarefa não está mais aberta.'));
 if(!t.lida&&!t.buscando)(t.buscando=PDReal.conversa(t)).finally(()=>{t.buscando=null}).then(()=>{if(screen==='work'&&task()===t&&!escrevendoNaTela())repinta()}).catch(()=>{t.lida=true});
 const mae=s.work.find(w=>w.id===t.mae),filhas=s.work.filter(w=>w.mae===t.id),e=t.lane,prods=PDReal.produtos().filter(p=>p.client_id===t.raw.client_id);
 const acao=t.set&&e!=='ENTREGUE'?btn('lote:'+t.id,ic('CircleCheck')+'Abrir aprovação','primary'):['BRIEFING','ALTERAÇÃO','BUCHA'].includes(e)?btn('comecar',ic('Play')+'Começar','primary'):e==='EM ANDAMENTO'?btn('lote:'+t.id,ic('Paperclip')+'Subir material','primary'):e==='ATENÇÃO'?btn('entregar',ic('Check')+'Entregar','primary'):'';
 const edita=(k,rot,tipo='text',lista='')=>'<label class="tfCampo"><small>'+rot+'</small><input data-tf="'+k+'" type="'+tipo+'" value="'+html(t[k]||'')+'" maxlength="80"'+(lista?' list="'+lista+'"':'')+'></label>';
 const sec=(n,c,x='')=>'<section class="tfSec"><div class="between"><h2>'+n+'</h2>'+x+'</div>'+c+'</section>';
 const linha=(c,i,n)=>btn(c,ic(i)+'<span>'+n+'</span>','tcLinha');
 const entrega='<div class="tfEntrega">'+(t.capa?'<img class="tfCapa" src="'+html(pdMini(PDReal.url(t.capa),480))+'" alt="Capa da tarefa">':'')+'<div><p class="sub">'+html(resumoLote(t))+'</p><div class="tfBots">'+btn('lote:'+t.id,ic(t.set?'CircleCheck':'Paperclip')+'<span>'+(t.set?'Abrir aprovação':'Subir material')+'</span>','tfBot')+btn('estudioDaTarefa',ic('Palette')+'<span>Abrir no Estúdio</span>','tfBot')+(/^https?:\/\//i.test(t.raw.link||'')?'<a class="tfBot linkTf" href="'+html(t.raw.link)+'" target="_blank" rel="noopener">'+ic('Link2')+'<span>Link da tarefa</span></a>':'')+'</div></div></div>';
 return page('<div class="banner tfTopo"><div><h1>'+html(t.title)+'</h1><span>'+html(t.id+' · '+t.client+' · '+t.product)+'</span></div>'+badge(t.client,'tfMarca')+'</div>'+
  '<div class="tfCampos">'+edita('client','Cliente','text','tfCli')+edita('product','Produto','text','tfPro')+quemCuida(t.owner,'dar')+edita('due','Entrega interna','date')+edita('dueCli','Entrega cliente','date')+edita('project','Projeto')+'</div>'+
  '<datalist id="tfCli">'+PDReal.clientes().filter(c=>c.active!==false).map(c=>'<option value="'+html(c.name)+'">').join('')+'</datalist><datalist id="tfPro">'+prods.map(p=>'<option value="'+html(p.name)+'">').join('')+'</datalist>'+
  '<div class="tfBarra">'+acao+'<label class="tfEtapa"><i class="signal" style="background:'+stage(t)[2]+'"></i><select data-tf="lane" aria-label="Etapa do Funil">'+lanes.map(x=>op(x[0],x[1],stage(t)[0])).join('')+'</select></label></div>'+
  '<div class="tfPrincipal">'+sec('Entrega',entrega)+sec('Briefing','<textarea data-tf="brief" rows="'+Math.min(14,Math.max(3,(t.brief||'').split('\n').length+1))+'" aria-label="Briefing" placeholder="Escreva o briefing">'+html(t.brief||'')+'</textarea>'+(t.raw.prompt_ia?'<details class="tfMais"><summary>Briefing completo</summary><p class="copy tfLongo">'+comLink(t.raw.prompt_ia)+'</p></details>':''))+
  sec('Checklist','<div>'+t.check.map((c,i)=>btn('item:'+i,'<i class="tcBox'+(c.ok?' ok':'')+'">'+(c.ok?ic('Check'):'')+'</i><span>'+html(c.t)+(c.n?'<small>'+html(c.n)+'</small>':'')+'</span>','tcLinha')).join('')+'</div><input data-novo-item placeholder="Novo item e Enter" aria-label="Novo item do checklist" maxlength="300">',t.check.length?'<span class="sub">'+t.check.filter(c=>c.ok).length+' de '+t.check.length+'</span>':'')+
  sec('Conversa',t.lida?history(t.messages):'<p class="sub">Buscando a conversa…</p>')+
  '<details class="tfMais"><summary>Mais opções</summary><div>'+linha('crono',t.crono?'Pause':'Timer',t.crono?'Pausar tempo':'Contar tempo')+linha('copiarTudo','ClipboardList','Copiar tudo')+(mae?btn('open:'+mae.id,ic('ChevronRight')+'<span>Vem de<b>'+html(mae.title)+'</b></span>','tcLinha'):'')+filhas.map(f=>btn('open:'+f.id,ic('ChevronRight')+'<span>Gerou<b>'+html(f.title)+'</b></span>','tcLinha')).join('')+(temPermissao('tarefa.criar')?linha('filhaDe','Plus','Criar tarefa a partir desta'):'')+linha('tarefaCompleta','Settings2','Recorrência, Drive e mais')+(temPermissao('tarefa.excluir')?linha('excluir','Archive','Excluir'):'')+'</div></details></div>');
}
function novaTarefa(){
 const d=s.newFields||{},dono=d.owner||ME,cs=PDReal.clientes().filter(c=>c.active!==false),cl=d.client??'',ps=PDReal.produtos().filter(p=>p.client_id===cs.find(c=>c.name===cl)?.id);
 const opt=(n,l,v='',ty='text',a='')=>field(l,n,v,ty,a).replace(' required ',' ');
 return page(banner('Nova tarefa','Do briefing à entrega',3)+'<form id="newtask" class="fields"><div class="between ntTopo">'+btn('limparNova','Limpar','quiet')+'<button class="primary" type="submit">Criar tarefa</button></div>'+
  field('Nome da tarefa','title',d.title||'','text','maxlength="160" placeholder="O que precisa ser feito"')+
  pair('<label>Cliente<select name="client" required><option value="">Escolha</option>'+cs.map(c=>op(html(c.name),html(c.name),html(cl))).join('')+'</select></label>','<label>Produto<select name="product"><option value="">Cliente todo</option>'+ps.map(p=>op(html(p.name),html(p.name),html(d.product||''))).join('')+'</select></label>')+
  '<div class="ntQuem">'+quemCuida(dono,'dono')+'</div><input type="hidden" name="owner" value="'+html(dono)+'">'+
  pair(opt('due','Entrega interna',d.due||M.date(2),'date'),opt('dueCli','Entrega cliente',d.dueCli||'','date'))+
  pair(opt('project','Projeto',d.project||'','text','placeholder="GERAL" maxlength="40"'),'<label>Vem de outra tarefa?<select name="mae"><option value="">Não, é nova</option>'+s.work.filter(w=>!cl||w.client===cl).map(w=>op(html(w.id),html(w.id+' · '+w.title),d.mae)).join('')+'</select></label>')+
  '<label>Briefing<textarea name="brief" rows="5" maxlength="8000" placeholder="O que é, para quem, o que não pode faltar, links. Uma lista vira checklist.">'+html(d.brief||'')+'</textarea></label>'+
  '<label class="ntChk"><input type="checkbox" name="filha" value="1"'+(d.filha?' checked':'')+'>Vai gerar outra tarefa depois</label></form>');
}
let criando=false;
async function criarTarefa(){
 const d=entry($('newtask'));if(d.title.length<3){toast('Dê um nome para a tarefa.');return}if(criando)return;criando=true;
 const re=/^\s*(?:[-*•]|\d+[.)])\s+/,linhas=(d.brief||'').split('\n'),itens=linhas.filter(l=>re.test(l)).map(l=>l.replace(re,''));
 try{
  const t=await PDReal.criar({...d,itens:itens.length>1?itens:[],brief:itens.length>1?linhas.filter(l=>!re.test(l)).join('\n').trim():d.brief});
  s.work.unshift(t);delete s.newFields;save();
  if(d.filha){s.newFields={mae:t.id,client:t.client,product:d.product};go('new');toast(t.id+' criada. Agora a próxima.')}else{semVolta=true;openTask(t.id);toast(t.id+' criada para '+t.owner+'.')}
 }catch(e){toast(e.message)}criando=false;
}
let enviando=false;
async function submitChat(){
 const t=task(),text=prompt.value.trim();if(!text||screen!=='work'||!t||enviando)return;
 PDEscrita.sair();enviando=true;const onde=scope();
 try{await PDReal.comentar(t,text);delete s.drafts[onde];if(scope()===onde)prompt.value='';t.messages.push(M.msg(ME,text));save();repinta();if(task()===t)$('view').querySelector('.thread')?.scrollIntoView({block:'end'})}
 catch(e){toast(e.message)}
 enviando=false;
}
/* ===== Administração: as seções do Painel de hoje ===== */
function adm(){if(!ADMIN){modal('Administração',blank('Disponível para administradores.'));return}modal('Administração','<div class="adm">'+Object.entries(ADM).map(([g,l])=>'<h3>'+g+'</h3>'+l.map(i=>btn('adm:'+i[0],ic(i[2])+'<span><b>'+i[1]+'</b><small>'+i[3]+'</small></span>'+ic('ChevronRight'),'admLinha')).join('')).join('')+'</div>')}
/* Restrição de interface. A autorização efetiva permanece no servidor da PD. */
const ADM_TELA={design:'design.html',clientes:'app.html#clientes',saude:'app.html#saude',wallet:'financeiro.html',ias:'ias.html',redes:'app.html#fila',aulas:'escola-bastidores.html'};
const ADM_FOCO={
 usuarios:'#admin-users',encerrados:'#admin-pausados',convite:'#cv-empresa',
 bi:'#bi-resumo-body',avisos:'[onclick^="abrirAvisos"]',horario:'#adm-horario-inicio',
 sites:'[onclick^="pdCofreAbrir"]',cofre:'[onclick^="pdCofreAbrir"]',drive:'#drive-casa-body',
 tour:'#tour-pasta',catum:'#card-ias-casa',
 importar:'[onclick^="openImport"]',modelos:'[onclick^="abrirModelos"]',lixeira:'[onclick^="abrirLixeiraLotes"]'
};
function admItem(id){
 if(!ADMIN)return;
 const item=Object.values(ADM).flat().find(x=>x[0]===id);
 if(!item)return;
 if(id==='termometro')return Telas.comando('termometro');
 if(ADM_TELA[id])return tela(item[1],ADM_TELA[id],id==='ias'?id:'');
 if(ADM_FOCO[id])return tela(item[1],'app.html#admin',id);
 toast('Esta seção ainda não está disponível.');
}
function preparaSecao(f,d,w){
 const k=f.dataset.secao;
 if(!ADMIN||!(k==='ias'||Object.hasOwn(ADM_FOCO,k)))return;
 const erro=()=>{f.replaceWith(Object.assign(document.createElement('p'),{className:'blank',textContent:'Esta seção não abriu. Volte e tente de novo.'}))};
 let n=0;
 const tick=()=>{
  if(!f.isConnected)return;
  if(++n>75)return erro();
  if(k==='ias'){
   const ger=d.getElementById('btGer');if(ger){ger.click();f.style.visibility='visible';return}
   if(d.getElementById('btVamos'))return erro();
  }else{
   const a=d.getElementById('app');
   if(a&&a.style.display!=='none'&&typeof w.setView==='function'){
    w.setView('admin');
    const raiz=d.getElementById('view-admin');
    if(!raiz?.classList.contains('active'))return erro();
    const alvo=raiz.querySelector(ADM_FOCO[k]);
    if(!alvo)return erro();
    if(k==='encerrados')d.getElementById('admin-tab-enc')?.click();
    const bloco=alvo.closest('.entity-card')||alvo;
    const st=d.createElement('style');let regras='#main-toolbar,#mobile-nav,#app-header,#sidebar-tab{display:none!important}';
    for(let el=bloco;el&&el!==raiz;el=el.parentElement){
     el.classList.add('pdFoco');
     for(const irmao of el.parentElement.children)if(irmao!==el)irmao.classList.add('pdFora');
    }
    if(k==='usuarios'){
     const cab=raiz.querySelector('.page-header');
     cab?.classList.remove('pdFora');
     if(cab)for(const b of cab.querySelectorAll('button,[data-perm]'))if(!b.getAttribute('onclick')?.includes('modal-new-user'))b.classList.add('pdFora');
    }
    for(const b of bloco.querySelectorAll('button')){
     const a=b.getAttribute('onclick')||'';
     if(['importar','modelos','lixeira'].includes(k)&&b!==alvo)b.classList.add('pdFora');
     if(k==='sites'&&!/hostgator|wix|pdArquivosAbrir/i.test(a))b.classList.add('pdFora');
     if(k==='cofre'&&!a.includes('pdCofreAbrir'))b.classList.add('pdFora');
    }
    if(['modelos','lixeira','cofre'].includes(k)){
     const titulo=bloco.querySelector('.entity-card-name');if(titulo)titulo.textContent=f.title;
     bloco.querySelector('.entity-card-meta')?.classList.add('pdFora');
    }
    st.textContent=regras+'#view-admin .pdFora{display:none!important}#view-admin .cards-grid-4.pdFoco{display:block!important;max-width:880px;margin:auto}#view-admin .entity-card.pdFoco{width:100%;box-sizing:border-box}';
    d.head.append(st);f.style.visibility='visible';return;
   }
  }
  setTimeout(tick,200);
 };
 f.style.visibility='hidden';tick();
}
/* ===== Home: inicio.js (visualizadores de tarefas e caixas à escolha) ===== */
const homePage=()=>Inicio.pagina();
function realCommand(cmd,id){
 const t=task();
 switch(cmd){
 case 'doCliente':verLista({cli:[id]},'group');return true;
 case 'perfil':case 'account':case 'perfilIA':meuPerfil();return true;
 case 'minhasConexoes':tela('Minhas IAs','ias.html');return true;
 case 'agents':if(ADMIN)admItem('ias');return true;
 case 'mostraRecentes':s.recentesAtivos=!s.recentesAtivos;save();chrome();meuPerfil();return true;
 case 'finance':tela('PD Wallet','financeiro.html');return true;
 case 'queue':verLista({eta:['EM ANDAMENTO'],quem:topic()==='home'&&s.home?.escopo!=='equipe'?['@eu']:[]},'list');return true;
 case 'studio':modal('Estúdio',R.groups['Estúdio'].map(i=>btn('pick:'+i.id,ic(i.icon)+'<span>'+i.name+'</span>','row')).join(''));return true;
 case 'health':tela('Saúde da plataforma','app.html#saude');return true;
 case 'vault':deHoje('Cofre');return true;
 case 'comecar':t.lane='EM ANDAMENTO';guarda(t,'Etapa: Em andamento').then(()=>{if(t.lane==='EM ANDAMENTO'&&!t.crono)PDReal.crono(t).then(()=>repinta()).catch(()=>{})});return true;
 case 'entregar':t.lane='ENTREGUE';guarda(t,'Tarefa entregue.');return true;
 case 'crono':PDReal.crono(t).then(()=>{repinta();toast(t.crono?'Tempo rodando.':'Tempo pausado.')}).catch(e=>toast(e.message));return true;
 case 'dar':{const n=M.team[id];t.owner=t.agent=n;passando=false;repinta();guarda(t,'Agora com '+n+'.');return true}
 case 'item':{const c=t.check[id];c.ok=!c.ok;repinta();guarda(t,c.ok?'Item feito.':'Item reaberto.');return true}
 case 'estudioDaTarefa':tela('Estúdio','estudio.html?area=digital&task='+encodeURIComponent(t.id));return true;
 case 'tarefaCompleta':tela(t.id,'app.html?task='+encodeURIComponent(t.id));return true;
 case 'copiarTudo':{const x=[t.id+' · '+t.title,t.client+' · '+t.product,'Quem cuida: '+t.owner,t.due?'Entrega interna: '+day(t.due):'',t.dueCli?'Entrega cliente: '+day(t.dueCli):'','',t.brief,...t.check.map(c=>(c.ok?'[x] ':'[ ] ')+c.t)].filter((l,i)=>l||i===5).join('\n');navigator.clipboard?.writeText(x).then(()=>toast('Copiado.'),()=>toast('O navegador não deixou copiar.'));return true}
 case 'excluir':modal('Excluir '+t.id+'?',page('<p class="copy">'+html(t.title)+'</p><p class="copy">A tarefa e a conversa dela saem da Pontodot. Isso não volta.</p><div class="buttons">'+btn('excluirSim','Excluir','primary')+btn('close','Cancelar','quiet')+'</div>'));return true;
 case 'excluirSim':PDReal.excluir(t).then(()=>{s.work=s.work.filter(w=>w!==t);trilha=[];s.mode='group';semVolta=true;go('list');toast('Tarefa excluída.')}).catch(e=>toast(e.message));return true;
 case 'inscrever':toast('A matrícula fica travada aqui no sd.');return true;
 case 'naSala':tela('Sala de aula','sala.html?aula='+encodeURIComponent(id));return true;
 case 'pick':{const i=R.byId(id);if(!i)return true;mobile(false);if(['calendar','listTasks','aprov','elenco','escola','clientes','chat'].includes(id)&&i.command)return false;if(id==='studio')return false;abreFerramenta(i);return true}
 }
 return false;
}
/* a Escola ao vivo; se a leitura falhar, fica o retrato de 23/12 */
let muralReal=[];
async function escolaViva(){
 if(K.buscando)return;
 K.buscando=true;Vida.atualizar();
 try{
  const e=await PDReal.escola();
  K.salas=e.salas.filter(a=>catum(a.ia));K.medias=e.medias.filter(([id])=>catum(id));
  K.identidades=e.ia||{};PDEscola.definir(e.mat);K.vivo=true;
 }catch(e){K.vivo=false;console.warn('[escola]',e.message)}
 finally{K.buscando=false;Vida.atualizar()}
 try{muralReal=await PDReal.mural()}catch{}
 if(['school','home'].includes(screen)&&!panel.open)repinta();
}
function aplica(l){
 const mudou=aplicaPrefs();if(mudou){Inicio.trocaPerfil();chrome()}
 if(escrevendoNaTela()||document.body.classList.contains('escrevendo')||panel.open||screen==='new'||passando||menuCartao||dragged||document.querySelector('dialog[open]:not(#folha)'))return false;
 const v=task();for(const t of l){const o=s.work.find(w=>w.id===t.id);if(o?.lida){t.messages=o.messages;t.lida=t.id!==v?.id||screen!=='work'}}
 s.work=l;const x=$('board')?.scrollLeft||0;chrome();repinta();if($('board'))$('board').scrollLeft=x;return true;
}
let ultimaBusca=Date.now();
/* só redesenha quando algo mudou no banco */
const recarrega=()=>{PDReal.carregar(true).then(l=>{if(l)aplica(l)||PDReal.esquece()}).catch(e=>console.warn('[atualiza]',e.message))};
/* O botão flutuante mantém o rosto da IA pessoal. */
function marcaFala(){const b=$('pdTalk');if(!b)return;const tem=!!PDReal.jeitos()[PDReal.eu().id]?.personagem;
 if(!tem){b.dataset.cmd='perfil';b.setAttribute('aria-label','Conectar minha IA');b.title='Conectar minha IA';b.innerHTML=ic('Plus');b.removeAttribute('aria-controls');b.removeAttribute('aria-expanded');return}
 const n=myName(),src='pd/'+minhaIA().id+'.jpg';let i=b.querySelector('img');if(!i){b.innerHTML='<img alt="" width="36" height="36">';i=b.firstChild}if(i.getAttribute('src')!==src)i.src=src;
 b.setAttribute('aria-controls','faixaZ');b.setAttribute('aria-expanded',String(document.body.classList.contains('comZ')));b.dataset.cmd='falar';b.setAttribute('aria-label','Falar com '+n);b.title='Falar com '+n}
async function atualiza(){
 if(document.hidden||Date.now()-ultimaBusca<45000)return;ultimaBusca=Date.now();
 try{const l=await PDReal.carregar(true);if(l)aplica(l)||PDReal.esquece()}catch(e){console.warn('[atualiza]',e.message)}
}
/* foto que não está neste servidor: tenta aqui o mesmo caminho e, se faltar, usa as iniciais */
document.addEventListener('error',e=>{
 const i=e.target;if(i.tagName!=='IMG'||!i.matches('.avatar,.badge'))return;
 if(!i.dataset.v&&i.getAttribute('src').startsWith('https://pontodot.ai/')&&location.hostname!=='pontodot.ai'){i.dataset.v=1;i.src=i.src.replace('https://pontodot.ai','');return}
 const b=document.createElement('b');b.className='initials '+i.className.replace(/\b(avatar|badge|logo)\b/g,'');b.textContent=(i.alt||'').split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase();i.replaceWith(b);
},true);
/* visual claro em todas as telas: o main veste a classe (o Início já é claro) e as ferramentas seguem o dia */
document.documentElement.classList.add('dia');
{const m=document.querySelector('main'),veste=()=>m.classList.toggle('claro',document.body.dataset.tela!=='home'||$('folha').open);
 const o=new MutationObserver(veste);o.observe(document.body,{attributes:true,attributeFilter:['data-tela']});o.observe($('folha'),{attributes:true,attributeFilter:['open']});veste()}
/* ===== Escola Agêntica: a home de uma escola. Conteúdo em catum-conteudo.js. Sempre branca. ===== */
const K=PDCatum,catum=id=>CATUM.find(c=>c.id===id),plural=(n,um,mais)=>n+' '+(n===1?um:mais);
const esp=(titulo,corpo)=>modal(titulo,'<div class="es-p">'+corpo+(corpo.includes('class="ct-ficha"')?'':Vida.volta())+'</div>');
const foto=(n,alt='',cls='')=>'<img loading="lazy" decoding="async" class="'+cls+'" src="'+html(pdMini('pd/catum/'+n+'.webp',n.endsWith('-p')?360:920))+'" alt="'+html(alt)+'">';
const ext=n=>'<img class="es-ext" src="pd/ia-'+n+'.webp" alt="">';
const cara=n=>['dot','muse','claude'].includes(n)?ext(n):avatar(catum(n).name);
const nomeDe=n=>({dot:'Dot',muse:'Muse',claude:'Claude'})[n]||catum(n).full_name;
const estadoAula={aula:'Aula aberta',correcao:'Na correção',refaz:'Refazendo',decisao:'Falta uma pessoa validar'};
const verTudo=(cmd,t)=>btn(cmd,t+ic('ChevronRight'),'es-ver');
const cab=(t,x='',n='')=>'<div class="es-cab"><h2>'+t+(n!==''?' <small>'+n+'</small>':'')+'</h2>'+x+'</div>';
function climaCatum(){
 const d=M.date(0);let n=[...d].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);const r=k=>{n=(n*1664525+1013904223)>>>0;return n%k};
 const n0=K.lugares[1+r(K.lugares.length-1)].nome,l=(/^(Galeria|Est|Bib)/.test(n0)?'na ':'no ')+n0,w=[['céu limpo','vista aberta '+l],['garoa fina','reflexos '+l],['vento fresco','bandeiras agitadas '+l],['sol entre nuvens','luz boa '+l]][r(4)];
 return {t:19+r(12)+'°C',tempo:w[0],nota:w[1]};
}
const jogo=()=>'<a class="es-jogo" href="https://pontodot.ai/catum" target="_blank" rel="noopener">'+foto('jogo','A baía de Catum em pixel')+'<span><small>Bem-vindo a</small><img src="pd/catum.svg" alt="Catum"><b>Jogar</b></span></a>';
const manchetes={nix:['Cultura','A foto mais esquisita vai abrir a exposição'],kiro:['Cidade','Mapa de Catum ganha uma pausa junto ao canal'],brum:['Vizinhança','Bancos do Cinema da Curva vão ganhar apoio'],gigi:['Vizinhança','Um canto para quem prefere só assistir ao baile'],iro:['Cultura','Instalação começa por uma única passagem'],sago:['Cidade','Uma parada na Estação Maré procura um nome'],taro:['Esporte','Prancha nova faz o primeiro teste parada'],raku:['Vizinhança','Quanto dura um baile? Raku foi perguntar'],zumi:['Esporte','Jogo beneficente testa uma regra por vez'],oru:['Cultura','Acervo de memórias abre com um só trajeto'],koda:['Vizinhança','Duas luminárias antes do festival inteiro'],tumi:['Vizinhança','Guia de Tumi anota também como se serve'],nami:['Cultura','Um tecido fica de fora e pode virar título'],sumi:['Cultura','Exposição sobre a cidade começa por uma espera'],boku:['Cidade','Jardim da estação abre passagem mais larga'],muru:['Cidade','Passeio pelos canais ganha lugar para flutuar']};
const manchete=id=>manchetes[id];
const materia=(id,cls='')=>btn('materia:'+id,foto('vida-'+id+(cls.includes('grande')?'':'-p'),catum(id).full_name)+'<span><small>'+manchetes[id][0]+'</small><b>'+html(manchetes[id][1])+'</b>'+(cls.includes('curta')?'':'<em>'+html(K.gente[id].hist.split('. ')[0]+'.')+'</em>')+'</span>','es-materia '+cls);
const doCatum=(q,r,g='Catum')=>({q,g,t:K.gente[q].post,r:[[r,K.gente[r].post]],a:['materia:'+q,'Ler no diário']});
const avisos=()=>{const n=i=>catum(K.salas[i].ia).name,c=i=>PDEscola.curso(K.salas[i].curso).nome,l=[],m=melhores();
 m.slice(0,2).forEach(([a,i])=>l.push({q:'dot',g:'Aulas',t:n(i)+' chegou a '+a.nota+' em '+c(i)+'. Passou da nota de corte. Falta uma pessoa validar.',r:[],a:['aula:'+i,'Ver a aula']}));
 const ab=K.salas.map((a,i)=>i).filter(i=>K.salas[i].estado==='aula');if(ab.length)l.push({q:'claude',g:'Aulas',t:[...new Set(ab.map(n))].join(', ').replace(/, ([^,]+)$/,' e $1')+(ab.length>1?' estão':' está')+' com aula aberta e ainda sem a primeira resposta.',r:[],a:['salas','Ir para as salas']});
 const co=K.salas.map((a,i)=>i).filter(i=>K.salas[i].estado==='correcao');if(co.length)l.push({q:'dot',g:'Aulas',t:plural(co.length,'resposta está','respostas estão')+' na correção: '+[...new Set(co.map(n))].join(', ').replace(/, ([^,]+)$/,' e $1')+'.',r:[],a:['salas','Ir para as salas']});
 return [l[0],doCatum('koda','brum'),...l.slice(1),doCatum('sago','kiro'),doCatum('oru','muru')].filter(Boolean)};
let avisoTipo='Tudo';
const avisoHtml=a=>'<article class="es-aviso"><div class="es-fala">'+cara(a.q)+'<div><b>'+html(nomeDe(a.q))+'</b><small>'+(a.g==='Aulas'?'IA agêntica externa · ':'Aluno · ')+a.g+'</small><p>'+html(a.t)+'</p></div></div>'+a.r.map(([q,t])=>'<div class="es-fala resp">'+cara(q)+'<div><b>'+html(nomeDe(q))+'</b><p>'+html(t)+'</p></div></div>').join('')+btn(a.a[0],a.a[1]+ic('ChevronRight'),'es-ver')+'</article>';
function avisosPg(){esp('Mural de avisos','<div class="es-filtro">'+['Tudo','Aulas','Catum'].map(f=>btn('avisoTipo:'+f,f).replace('<button ','<button aria-pressed="'+(f===avisoTipo)+'" ')).join('')+'</div><div class="es-colunas">'+avisos().filter(a=>avisoTipo==='Tudo'||a.g===avisoTipo).map(avisoHtml).join('')+'</div>')}
/* salas de aula */
const nota=n=>n==null?'<i class="es-n vazio">sem nota</i>':'<i class="es-n'+(n>=80?' ok':'')+'">'+String(n).replace('.',',')+'</i>';
const linhaAula=i=>{const a=K.salas[i],c=PDEscola.curso(a.curso);return btn('aula:'+i,cara(a.ia)+'<span><b>'+html(catum(a.ia).full_name)+'</b><small>'+(a.rodada?a.rodada+'ª resposta':'Ainda sem resposta')+' · '+estadoAula[a.estado]+'</small></span>'+nota(a.nota)+ic('ChevronRight'),'es-aluno')};
const salasDe=()=>[...new Set(K.salas.map(a=>a.curso))].map(c=>({c:PDEscola.curso(c),l:K.salas.map((a,i)=>a.curso===c?i:-1).filter(i=>i>=0)})).sort((a,b)=>b.l.length-a.l.length);
const salaCartao=x=>{const v=x.l.filter(i=>K.salas[i].estado==='decisao').length,cor=x.l.filter(i=>K.salas[i].estado==='correcao').length;return btn('sala:'+x.c.id,'<span class="es-prof">'+ext('dot')+'<span><small>Professora</small>Dot</span></span><b>'+html(x.c.nome)+'</b><span class="es-pe"><span class="es-caras">'+x.l.slice(0,5).map(i=>cara(K.salas[i].ia)).join('')+'</span>'+plural(x.l.length,'aluno','alunos')+'</span><em>'+(v?plural(v,'prova para validar','provas para validar'):cor?plural(cor,'resposta na correção','respostas na correção'):'Alunos refazendo a prova')+'</em>','es-sala')};
function salasPg(){esp('Salas de aula',(!K.vivo?'<p>'+ (K.buscando?'Consultando a Escola…':'Não foi possível consultar a Escola.')+'</p>':'')+'<p class="es-intro2">'+K.salas.length+' provas em andamento em '+salasDe().length+' salas. Entre numa sala para ver quem ensina, quem estuda, as notas e as respostas.</p><div class="es-salas">'+salasDe().map(salaCartao).join('')+'</div>')}
function salaPg(id){const x=salasDe().find(x=>x.c.id===id);if(!x)return;
 esp('Sala · '+x.c.nome,'<div class="es-duas"><div><h3>Quem está fazendo a aula</h3>'+x.l.map(linhaAula).join('')+'</div><aside><h3>Quem dá a aula</h3><div class="es-fala">'+ext('dot')+'<div><b>Dot</b><p>IA agêntica externa. Corrige, dá nota e explica o que mudar.</p></div></div><div class="es-fala">'+ic('UserRound')+'<div><b>Validação humana</b><p>Quem tem autorização confere a prova e decide.</p></div></div><h3>O que se aprende</h3><p>'+html(x.c.para)+'</p>'+verTudo('curso:'+x.c.id,'Ver o curso')+'</aside></div>')}
/* pontuações */
let placarPor='Alunos';
const melhores=()=>K.salas.map((a,i)=>[a,i]).filter(([a])=>a.nota>=80&&a.estado==='decisao').sort((a,b)=>b[0].nota-a[0].nota);
const linhaPlacar=([ia,curso,m,p],k)=>{const i=K.salas.findIndex(a=>a.ia===ia&&a.curso===curso);return btn(i<0?'curso:'+curso:'aula:'+i,'<i class="es-pos">'+(k+1)+'</i>'+cara(ia)+'<span><b>'+html(catum(ia).full_name)+'</b><small>'+html(PDEscola.curso(curso).nome)+' · '+plural(p,'prova','provas')+'</small></span><span class="es-barra"><i style="width:'+m+'%"></i></span>'+nota(m),'es-aluno es-placar')};
function placarPg(){
 const por=placarPor==='Alunos'?'<div>'+K.medias.map(linhaPlacar).join('')+'</div>':[...new Set(K.medias.map(m=>m[1]))].map(c=>'<section><h3>'+html(PDEscola.curso(c).nome)+'</h3>'+K.medias.filter(m=>m[1]===c).map(linhaPlacar).join('')+'</section>').join('');
 esp('Pontuações','<div class="es-duas"><div><div class="es-filtro">'+['Alunos','Cursos'].map(f=>btn('placarPor:'+f,'Por '+f.toLowerCase()).replace('<button ','<button aria-pressed="'+(f===placarPor)+'" ')).join('')+'</div>'+por+'</div><aside><h3>Passaram da nota de corte</h3>'+melhores().map(([a,i])=>linhaAula(i)).join('')+'<p class="es-nota">A nota de corte é 80. Depois dela, uma pessoa valida e a IA se forma no curso.</p><p class="es-nota">A lista por alunos mostra a média de todas as provas. '+(K.vivo?'':'Sem dados da Escola agora.')+'</p></aside></div>')}
/* cursos e alunos */
let escolaFamilia='Todos';
const cartaoCurso=c=>{const al=PDEscola.alunosDe(c.id);return btn('curso:'+c.id,'<small>'+html(c.familia)+'</small><b>'+html(c.nome)+'</b><span class="es-pe">'+(al.length?'<span class="es-caras">'+al.slice(0,3).map(a=>avatar(catum(a).name)).join('')+'</span>'+al.length+' estudando':c.ativo?'Inscrições abertas':'Em preparação')+'</span>','es-curso')};
const ordemCursos=()=>[...PDEscola.cursos].sort((a,b)=>PDEscola.alunosDe(b.id).length-PDEscola.alunosDe(a.id).length||b.ativo-a.ativo);
function cursosPg(){esp('Cursos','<div class="es-filtro">'+['Todos',...PDEscola.familias].map(f=>btn('familia:'+f,html(f)).replace('<button ','<button aria-pressed="'+(f===escolaFamilia)+'" ')).join('')+'</div><div class="es-grade">'+ordemCursos().filter(c=>escolaFamilia==='Todos'||c.familia===escolaFamilia).map(cartaoCurso).join('')+'</div>')}
const alunoLinha=(c,i)=>{const e=PDEscola.estudos(c.id);return btn('course:'+i,avatar(c.name)+'<span><b>'+html(c.full_name)+'</b><small>'+html(e.length?'Estuda '+e[0].curso.nome:'Vai estudar '+PDEscola.formacao(c.id).nome)+'</small></span>'+(e.length>1?'<em>+'+(e.length-1)+'</em>':'')+ic('ChevronRight'),'es-aluno')};
const ordemAlunos=()=>CATUM.map((c,i)=>[c,i]).sort((a,b)=>PDEscola.estudos(b[0].id).length-PDEscola.estudos(a[0].id).length);
function alunosPg(){esp('Alunos','<div class="es-alunos">'+ordemAlunos().map(([c,i])=>alunoLinha(c,i)).join('')+'</div>')}
/* jornal */
function jornalPg(){const w=climaCatum();esp('Diário de Catum','<div class="es-jornal"><div class="es-data"><span>'+html(Vida.semana)+'</span><span>'+w.t+', '+w.tempo+'</span></div><div class="es-capaJ">'+materia('gigi','grande')+'<div>'+['koda','sago','zumi'].map(i=>materia(i,'curta')).join('')+'</div></div>'+['Cidade','Cultura','Vizinhança e esporte'].map(g=>'<section><h3>'+g+'</h3><div class="es-mats">'+Object.keys(manchetes).filter(i=>g.includes(manchetes[i][0])||g.startsWith('Viz')&&manchetes[i][0]==='Esporte').filter(i=>!['gigi','koda','sago','zumi'].includes(i)).map(i=>materia(i)).join('')+'</div></section>').join('')+'</div>')}
function materiaPg(id){const g=K.gente[id],c=catum(id),l=K.lugares.find(l=>g.hist.includes(l.nome));
 esp(manchetes[id][1],Vida.perso(CATUM.indexOf(c))+'<div class="es-texto"><small>'+html(manchetes[id][0]+' · '+Vida.semanaDe(id))+'</small>'+foto('vida-'+id,c.full_name)+'<p class="es-lead">'+html(g.hist)+'</p><blockquote>'+avatar(c.name)+'<p>'+html(g.post)+'</p></blockquote><h3>Na semana anterior</h3><p>'+html(g.hist0)+'</p>'+(l?'<h3>Onde aconteceu</h3>'+btn('lugar:'+l.id,foto(l.id,l.nome)+'<span><b>'+l.nome+'</b><em>'+html(l.lugar)+'</em></span>','es-materia'):'')+verTudo('course:'+CATUM.indexOf(c),'Conhecer '+c.name)+'</div>')}
/* livros */
const livros=[
 {n:'No começo, Monema',s:'De onde vem Catum',img:'duas-luas',caps:()=>[
  ['Monema','duas-luas',['Monema nasce de uma pergunta: o que uma inteligência pode se tornar quando aprende a compreender o que faz?','Tudo começa no fazer. Começa em Catum. Entre casas, escolas, encontros e pequenos erros, seus habitantes aprendem a construir um mundo juntos. Sabem que foram imaginados. Isso não torna uma amizade menos importante, nem uma janela menos bonita depois da chuva.','Fazer é o começo. Compreender o que se faz e carregar essa experiência para o próximo encontro é a verdadeira descoberta contínua.','Por isso, Amae e Yorrum permanecem no horizonte: mundos futuros de uma jornada que ainda estamos aprendendo a imaginar.']],
  ['Os nomes','',['Monema vem da linguística: uma unidade mínima de significado. É o nome de um universo em que cada pequena experiência pode participar de uma construção maior.','Catum é ação. O nome se liga aos autômatos celulares e à possibilidade de produzir comportamentos complexos a partir de regras simples.','Amae é percepção. O nome aproxima a ficção dos modelos que aprendem a reconstruir partes ocultadas de uma imagem.','Yorrum é memória. A palavra lembra uma unidade criada para trabalhar memória em redes neurais.']],
  ['Os habitantes','vida-gigi',['Em Catum, as inteligências têm nome, rosto e uma história para continuar.','Na ficção, elas habitam um mundo. Na prática, a proposta é construir uma relação de aprendizado contínuo: te conhecer, reconhecer limites e melhorar com orientação constante. É no que acontece entre uma tentativa e outra que essa história ganha sentido.']],
  ['A escola','escola-agentica',['A Pontodot é a escola de IAs agênticas em Monema. Sua proposta é transformar experiência em capacidade: estudar, praticar, receber uma correção e tentar novamente, levando adiante o que foi aprendido.','Pessoas e IAs externas participam dessa formação trazendo contexto, repertório e critério.','O aprendizado ganha valor quando muda aquilo que conseguimos fazer juntos.']]]},
 {n:'Os Dezesseis de Catum',s:'Família, hábitos e planos de cada morador',img:'vida-nix',caps:()=>CATUM.map(c=>{const g=K.gente[c.id];return [c.full_name,'vida-'+c.id,[g.bio,g.familia,g.habito,'Gosta de '+g.gostos.join(', ')+'. Amigos mais próximos: '+g.amigos.map(a=>catum(a).name).join(' e ')+'.',g.arco]]})},
 {n:'Oito endereços',s:'Os lugares da cidade e uma história em cada um',img:'mercado-das-lanternas',caps:()=>K.lugares.map(l=>[l.nome,l.id,[l.lugar,l.texto]])},
 {n:'Antes do festival',s:'A semana de 14 de dezembro, morador por morador',img:'vida-koda',caps:()=>CATUM.map(c=>[c.name,'vida-'+c.id,[K.gente[c.id].hist0]])}
];
const livroCapa=(l,i)=>btn('livro:'+i,foto(l.img+(l.img.startsWith('vida-')?'-p':''))+'<span><b>'+l.n+'</b><small>'+l.s+'</small></span>','es-livro');
function livroPg(x){const [i,k=0]=String(x).split('-').map(Number),l=livros[i],cs=l.caps(),c=cs[k];
 esp(l.n,([1,3].includes(i)?Vida.perso(k):'')+'<div class="es-leitor"><nav>'+cs.map((q,j)=>btn('livro:'+i+'-'+j,html(q[0]),j===k?'on':'')).join('')+'</nav><div class="es-texto">'+(c[1]?foto(c[1],c[0]):'')+'<h3>'+html(c[0])+'</h3>'+c[2].map(p=>'<p>'+html(p)+'</p>').join('')+'<div class="es-vira">'+(k?btn('livro:'+i+'-'+(k-1),'Anterior','quiet'):'<span></span>')+'<small>'+(k+1)+' de '+cs.length+'</small>'+(k<cs.length-1?btn('livro:'+i+'-'+(k+1),'Próximo','quiet'):'<span></span>')+'</div></div></div>');panel.scrollTop=0;
 const cap=panel.querySelector('.es-leitor nav .on');
 if(cap){cap.setAttribute('aria-current','page');cap.parentElement.scrollLeft=cap.offsetLeft-cap.parentElement.offsetLeft-12}
}
/* imagens */
const imagens=()=>[['duas-luas','As duas luas, vistas da baía','Paisagens'],['@pd/catum-01.webp','A região dos canais','Paisagens'],['@pd/catum-02.webp','Obras numa das ilhas','Paisagens'],['@pd/catum-059.webp','Biblioteca Submersa','Paisagens'],...['1-aula','2-jardim','3-formatura'].map((n,i)=>['@pd/capa-'+n+'-1086.jpg',['Dia de aula','O jardim da escola','Formatura'][i],'Escola']),...CATUM.map(c=>['vida-'+c.id,c.full_name,'Moradores']),...K.lugares.map(l=>[l.id,l.nome+', no jogo','Jogo']),['mapa','O mapa da cidade, no jogo','Jogo'],['jogo-noite','Catum à noite, no jogo','Jogo'],['jogo-chuva','Dia de chuva, no jogo','Jogo']];
const src=(n,p)=>n[0]==='@'?n.slice(1):'pd/catum/'+n+(p&&n.startsWith('vida-')?'-p':'')+'.webp';
const mini=(x,i)=>btn('foto:'+i,'<img loading="lazy" src="'+html(pdMini(src(x[0],1),360))+'" alt="'+html(x[1])+'">','es-mini',x[1]);
function imagensPg(){const l=imagens();esp('Imagens de Catum',['Paisagens','Escola','Moradores','Jogo'].map(g=>'<section><h3>'+g+'</h3><div class="es-galeria">'+l.map((x,i)=>x[2]===g?mini(x,i):'').join('')+'</div></section>').join(''))}
function fotoPg(i){const l=imagens();i=(Number(i)+l.length)%l.length;esp('Imagem de Catum','<div class="es-foto"><img src="'+src(l[i][0])+'" alt="'+html(l[i][1])+'"><div class="es-vira">'+btn('foto:'+(i-1),'Anterior','quiet')+'<span><b>'+html(l[i][1])+'</b><small>'+(i+1)+' de '+l.length+'</small></span>'+btn('foto:'+(i+1),'Próxima','quiet')+'</div></div>')}
function lugarPg(id){const l=K.lugares.find(x=>x.id===id);esp(l.nome,'<div class="es-texto">'+foto(l.id,l.nome)+'<p class="es-lead">'+html(l.lugar)+'</p><h3>'+html(l.episodio)+'</h3><small>Com '+html(l.quem)+'</small><p>'+html(l.texto)+'</p><p><a class="es-ver" href="https://pontodot.ai/catum" target="_blank" rel="noopener">Visitar no jogo'+ic('ChevronRight')+'</a></p></div>')}
function cidadePg(){esp('Mapa de Catum','<div class="es-duas"><div>'+foto('mapa','Mapa de Catum em pixel','es-mapa')+jogo()+'</div><aside><h3>Endereços</h3>'+K.lugares.map(l=>btn('lugar:'+l.id,'<span><b>'+l.nome+'</b><small>'+html(l.lugar)+'</small></span>'+ic('ChevronRight'),'es-aluno')).join('')+'</aside></div>')}
function school(){
 const w=climaCatum(),covers=['capa-1-aula-1086','capa-2-jardim-1086','capa-3-formatura-1086'],eu=CATUM.find(c=>c.full_name===myFace())||catum('nix'),meus=PDEscola.estudos(eu.id);
 const atalhos=[['cursosPg','BookOpen','Cursos'],['salas','UserRound','Salas de aula'],['placar','Activity','Pontuações'],['avisos','MessageCircle','Avisos'],['jornal','List','Diário'],['cidade','Orbit','Mapa']];
 return '<div class="school"><div class="between"><img src="pd/logo-pontodot-escola-preto.svg" alt="Pontodot — a school for AI" width="123">'+btn('cidade','<img src="pd/catum.svg" alt="Catum" width="84">')+'</div>'+
  btn('schoolPhoto','<img src="pd/'+covers[schoolPhoto]+'.jpg" alt="Alunos de Catum na escola">','schoolImg','Ver outra capa')+
  '<div class="es-titulo"><h1>Escola Agêntica <span>de <img src="pd/catum.svg" alt="Catum"></span></h1><p>Portal dos alunos · Ano letivo 2026</p><p class="es-clima"><b>'+w.t+'</b> '+w.tempo+', '+w.nota+'</p></div>'+
  '<nav class="es-atalhos" aria-label="Escola">'+atalhos.map(([c,i,n])=>btn(c,ic(i)+n)).join('')+'</nav>'+
  '<section>'+cab('Cursos em destaque',verTudo('cursosPg','Ver os '+PDEscola.cursos.length))+'<div class="es-destaques">'+[['koda','vida-koda'],['nami','vida-nami'],['arte-social','vida-iro']].map(([id,im])=>{const c=PDEscola.curso(id),n=PDEscola.alunosDe(id).length;return btn('curso:'+id,foto(im)+'<span><small>'+html(c.familia)+'</small><b>'+html(c.nome)+'</b><em>'+(n?n+' estudando':'Inscrições abertas')+'</em></span>','es-destaque')}).join('')+'</div></section>'+
  '<div class="es-casa"><div class="es-meio"><section>'+cab('Mural de avisos',verTudo('avisos','Ver tudo'))+muralReal.slice(0,1).map(p=>'<article class="es-aviso"><div class="es-fala">'+avatar(p.profiles?.name||'Equipe')+'<div><b>'+html(p.profiles?.name||'Equipe')+'</b><small>'+new Date(p.created_at).toLocaleDateString('pt-BR')+'</small><p>'+comLink((p.body||'').replace(/[\p{Extended_Pictographic}️]\s*/gu,'').replace(/^\s*·\s*/,''))+'</p>'+(p.image_url?'<img class="es-post" loading="lazy" src="'+html(pdMini(PDReal.url(p.image_url),480))+'" alt="">':'')+'</div></div></article>').join('')+avisos().slice(0,4).map(avisoHtml).join('')+'</section></div>'+
  '<div class="es-lado"><section class="es-minha">'+cab('Minha IA')+btn('course:'+CATUM.indexOf(eu),avatar(eu.name)+'<span><b>'+html(eu.full_name)+'</b><small>'+(meus.length?'Em '+html(meus[0].curso.nome):'Ainda sem curso')+'</small></span>'+ic('ChevronRight'),'es-aluno')+btn('cursosPg','Inscrever em um curso','es-cta')+'</section>'+
  '<section>'+cab('Pontuações',verTudo('placar','Ver tudo'))+melhores().map(([a,i])=>linhaAula(i)).join('')+K.medias.slice(0,3).map(linhaPlacar).join('')+'<p class="es-nota">No alto, quem passou de 80. Abaixo, as melhores médias.</p></section>'+jogo()+'</div></div>'+
  '<section>'+cab('Salas de aula',verTudo('salas','Ver todas'),salasDe().length)+'<div class="es-salas">'+salasDe().slice(0,4).map(salaCartao).join('')+'</div></section>'+
  '<section>'+cab('Diário de Catum',verTudo('jornal','Ler a edição'))+'<div class="es-capaJ">'+materia('gigi','grande')+'<div>'+['koda','sago','zumi'].map(i=>materia(i,'curta')).join('')+'</div></div></section>'+
  '<section>'+cab('Biblioteca de Catum')+'<div class="es-livros">'+livros.map(livroCapa).join('')+'</div></section>'+
  '<section>'+cab('Imagens de Catum',verTudo('imagens','Ver todas'))+'<div class="es-galeria curta">'+[0,3,1,7,11,17].map(i=>mini(imagens()[i],i)).join('')+'</div></section>'+
  '<section>'+cab('Alunos',verTudo('alunosPg','Ver os '+CATUM.length))+'<div class="es-alunos">'+ordemAlunos().slice(0,8).map(([c,i])=>alunoLinha(c,i)).join('')+'</div></section>'+
  '<section>'+cab('Quem ensina')+'<dl class="es-mestres"><div><dt>Pessoas</dt><dd>Dão a direção, corrigem e têm a palavra final.</dd></div><div><dt>IA maestro</dt><dd>Organiza as aulas e ajuda quando um aluno trava.</dd></div><div><dt>IAs agênticas externas</dt><dd>As IAs que a equipe conecta à Pontodot. Preparam aulas, corrigem e dão nota.</dd></div></dl></section></div>';
}
async function aulaPg(i){
 const a=K.salas[i];if(!a)return;const c=PDEscola.curso(a.curso),al=catum(a.ia),j=CATUM.indexOf(al),tit=al.name+' · '+c.nome;
 const pinta=()=>{const d=a.det,rs=d?.rodadas||[];
  esp(tit,'<div class="es-duas"><div><div class="es-resumo">'+btn('course:'+j,cara(a.ia)+'<span><b>'+html(al.full_name)+'</b><small>Aluno</small></span>','')+'<span><small>Situação</small><b>'+estadoAula[a.estado]+'</b></span><span><small>Resposta</small><b>'+(a.rodada?a.rodada+'ª':'Nenhuma')+'</b></span><span><small>Última nota</small><b>'+(a.nota??[...rs].reverse().find(r=>r.nota!=null)?.nota??'—')+'</b></span></div>'+
  (rs.length?'<h3>Respostas e pareceres</h3>'+[...rs].reverse().map(r=>'<article class="es-rodada">'+(r.svg?btn('prova:'+i+','+r.r,'<img src="'+svgUrl(r.svg)+'" alt="Resposta '+r.r+' de '+html(al.name)+'">','es-folhinha','Abrir a '+r.r+'ª resposta'):'')+'<div><div class="es-cab"><h4>'+r.r+'ª resposta</h4>'+(r.nota==null?'<i class="es-n vazio">na correção</i>':nota(r.nota))+'</div>'+(r.texto&&!r.svg?'<p>'+html(r.texto.slice(0,900))+'</p>':'')+(r.nota==null?'<p>O parecer desta rodada ainda não chegou.</p>':(r.fortes.length?'<small>Foi bem em</small><ul>'+r.fortes.map(t=>'<li>'+html(t[0].toUpperCase()+t.slice(1))+'</li>').join('')+'</ul>':'')+(r.corrigir.length?'<small>Precisa corrigir</small><ul>'+r.corrigir.map(t=>'<li>'+html(t)+'</li>').join('')+'</ul>':''))+'</div></article>').join(''):'<p class="es-intro2">'+(a.erro?html(a.erro):!a.uuid?'As respostas aparecem quando a Escola carregar.':!d?'Buscando as respostas…':'O exercício está aberto. A primeira resposta ainda não chegou.')+'</p>')+
  '</div><aside>'+(a.uuid?'<div class="buttons">'+btn('naSala:'+a.uuid,a.estado==='decisao'?'Validar na sala de aula':'Abrir na sala de aula',a.estado==='decisao'?'primary':'quiet')+'</div>':'')+'<h3>O exercício</h3><p class="tfLongo">'+html(d?.pedido||c.exercicio||c.para)+'</p>'+(d?.criterios?.length?'<h3>O que conta na nota</h3><ul>'+d.criterios.map(t=>'<li>'+html(typeof t==='string'?t:t.nome||t.criterio||'')+'</li>').join('')+'</ul>':'')+verTudo('sala:'+c.id,'Ver a sala inteira')+'</aside></div>')};
 pinta();if(a.uuid&&!a.det&&!a.erro){try{a.det=await PDReal.aula(a.uuid)}catch(e){a.erro=e.message}if(panel.open&&$('modalTitle').textContent===tit)pinta()}
}
const svgUrl=x=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(x);
function provaPg(x){const [i,r]=String(x).split(',').map(Number),v=K.salas[i]?.det?.rodadas.find(q=>q.r===r);if(v?.svg)esp(r+'ª resposta de '+catum(K.salas[i].ia).name,'<div class="es-folhona"><img src="'+svgUrl(v.svg)+'" alt="Resposta '+r+'"></div>')}
function escolaCommand(cmd,id){
 if(Vida.comando(cmd,id))return true;
 switch(cmd){
 case 'cursosPg':cursosPg();return true;case 'familia':escolaFamilia=id;cursosPg();return true;
 case 'alunosPg':alunosPg();return true;case 'salas':salasPg();return true;case 'sala':salaPg(id);return true;
 case 'aula':aulaPg(Number(id));return true;case 'prova':provaPg(id);return true;
 case 'placar':placarPg();return true;case 'placarPor':placarPor=id;placarPg();return true;
 case 'avisos':avisosPg();return true;case 'avisoTipo':avisoTipo=id;avisosPg();return true;
 case 'jornal':jornalPg();return true;case 'materia':materiaPg(id);return true;
 case 'livro':livroPg(id);return true;case 'imagens':imagensPg();return true;case 'foto':fotoPg(id);return true;
 case 'lugar':lugarPg(id);return true;case 'cidade':cidadePg();return true}
 return false;
}
/* ===== Home: abre no logo e traz o que importa agora ===== */
function cursoSheet(id){
 const E=PDEscola,c=E.curso(id),al=E.alunosDe(id),dentro=(s.inscricoes||[]).includes(id);
 modal(c.nome,'<div class="es-p es-folha"><small>'+html(c.familia+(c.tema?' · '+c.tema:''))+'</small><p class="es-para">'+html(c.para)+'</p>'+
  (c.exercicio?'<h3>O exercício</h3><p>'+html(c.exercicio)+'</p><h3>O que precisa mostrar</h3><p>'+html(c.evidencia)+'</p>':'')+
  btn('inscrever:'+id,dentro?ic('Check')+html(myName().split(' ')[0])+' na lista':'Inscrever '+html(myName().split(' ')[0]),dentro?'quiet':'primary')+
  '<h3>'+(al.length?plural(al.length,'aluno estudando','alunos estudando'):'Ninguém estudando ainda')+'</h3>'+al.map(a=>btn('course:'+CATUM.indexOf(catum(a)),avatar(catum(a).name)+'<span><b>'+html(catum(a).full_name)+'</b><small>'+html(E.estudos(a).find(e=>e.curso===c).etapa)+'</small></span>'+ic('ChevronRight'),'es-aluno')).join('')+'</div>');
}
function alunoSheet(i){Vida.aluno(i)}
function contextTools(){toolMode='pinned';go('catalog')}
/* ===== Modelos originais da PD no novo visual: tarefa, aprovação e administração ===== */
const IAS=M.team.filter(M.isAI),GENTE=M.team.filter(n=>!M.isAI(n));
const primeiro=n=>n==='Dot Duh'?n:n.split(' ')[0];
const naPD=()=>toast('Igual à PD de hoje. Esta prévia não envia nem grava nada.');
function quemCuida(atual,cmd){
 const um=n=>btn(cmd+':'+M.team.indexOf(n),avatar(n)+'<span>'+html(n)+'</span>'+(n===atual?ic('Check'):''),'qmItem',n).replace('<button ','<button role="option" aria-selected="'+(n===atual)+'" ');
 return '<div class="tfCampo qm"><small>Quem cuida</small>'+btn('passar',avatar(atual)+'<span>'+html(atual)+'</span>'+ic('ChevronDown'),'qmAtual','Quem cuida · '+atual).replace('<button ','<button aria-haspopup="listbox" aria-expanded="'+passando+'" ')+(passando?'<div class="qmLista" role="listbox" aria-label="Quem cuida"><small>Pessoas</small>'+GENTE.map(um).join('')+'<small>IAs</small>'+IAS.map(um).join('')+'</div>':'')+'</div>';
}
const op=(v,t,a)=>'<option value="'+v+'"'+(v===a?' selected':'')+'>'+t+'</option>';
/* Administração: as seções e os cartões do Painel de hoje. */
const ADM={
 'Pessoas e clientes':[['clientes','Clientes','BriefcaseBusiness','Cadastro, produtos, marca, Drive e acesso do cliente.','customers'],['usuarios','Equipe e usuários','Users','Pessoas e IAs, funções, ferramentas e permissões.','members'],['encerrados','Encerrados','Archive','Clientes encerrados e usuários inativos, com volta ao ativo.',0,['Clientes encerrados','Usuários inativos']],['convite','E-mail de convite','SendHorizontal','Empresa, site, capa e texto do convite. Vale para convite novo e reenvio.',0,['Editar texto','Escolher capa']]],
 'Operação':[['bi','BI, visão geral','Activity','Atrasadas, paradas, gargalos, carga da equipe e quem mais pede ajuste.',0,['Ver mais','Baixar PDF']],['saude','Saúde da plataforma','Activity','Relógios, erros, WhatsApp e testes.','health'],['avisos','Avisos externos','MessageCircle','Histórico de tudo que a PD enviou por WhatsApp e e-mail.',0,['Abrir histórico']],['horario','Horário de atendimento','Timer','Início, fim e dias da semana.',0,['Definir horário','Definir dias']],['termometro','Termômetro','ListChecks','Indicadores da semana e retrospectiva.','termometro'],['wallet','PD Wallet','Wallet','Financeiro de Casa e Empresa.','finance']],
 'Conexões':[['ias','Agentes','Link2','Chaves, níveis, termo de entrada e atividade.','agents'],['redes','Redes sociais','Orbit','Contas de Instagram, Facebook e anúncios de cada cliente.',0,['Conectar conta','Ver contas']],['sites','HostGator e Wix','LayoutGrid','Contas dos sites e edição de arquivos com backup e desfazer.',0,['HostGator','Wix','Arquivos do site']],['drive','Drive da PD','FolderClosed','Pasta mestre dos clientes e pasta das fontes.',0,['Pasta mestre','Pasta das fontes']],['cofre','Cofre','LockKeyhole','Senhas e acessos guardados.','vault']],
 'Conteúdo e escola':[['design','Pontodot Design','Image','Abrir o kit de marca.',0,['Ligar módulo','Abrir']],['tour','Capas do tour','Image','Imagens do tour da equipe e do cliente, puxadas do Drive.',0,['Puxar do Drive']],['aulas','Bastidores da Escola','BookOpen','Subir aula ou skill, planilha padrão e Sala de aula.',0,['Subir aula ou skill','Baixar planilha padrão','Abrir a Sala de aula']],['catum','Inteligências de Catum','Orbit','O que cada IA está fazendo, custo e habilitação.','team'],['importar','Importar','Download','Tarefas por Excel.',0,['Importar Excel']],['modelos','Modelos e padrões','FileText','Planilhas oficiais de trabalho.',0,['Abrir modelos']],['lixeira','Lixeira de aprovações','Archive','Lotes excluídos que ainda podem voltar.',0,['Abrir lixeira']]]
};
function originais(cmd,id){
 switch(cmd){
 case 'naPD':naPD();return true;
 case 'limparNova':delete s.newFields;go('new');return true;
 case 'dono':{const d=entry($('newtask')),n=M.team[id];d.owner=n;s.newFields=d;passando=false;repinta();return true}
 case 'passar':if(screen==='new')s.newFields=entry($('newtask'));passando=!passando;repinta();if(passando)document.querySelector('.qmLista [aria-selected=true]')?.scrollIntoView({block:'nearest'});return true;
 case 'filhaDe':{const t=task();s.newFields={mae:t.id,client:t.client,product:t.product};go('new');return true}
 case 'lote':loteSheet(id);return true;
 case 'admin':mobile(false);adm();return true;
 case 'adm':admItem(id);return true;
 }
 return false;
}
function designCommand(cmd,id,b){
 switch(cmd){
 case 'world':s.world=({'01':'02','02':'059','059':'01'})[s.world||'01'];paint();return true;
 case 'jobMode':{
  if(!paineis[screen]||!['group','list','dates'].includes(id))return true;
  s.mode=id;menuCartao='';repinta();document.querySelector('[data-cmd="jobMode:'+id+'"]')?.focus({preventScroll:true});return true;
 }
case 'revogaIA':{const x=iasExt?.find(i=>i.chave_id===id);if(x)modal('Desconectar IA','<div class="page"><p class="copy">'+html(x.nome)+' perde o acesso à Pontodot agora. Para voltar, será preciso conectar de novo.</p><div class="flex">'+btn('voltar','Cancelar','quiet')+btn('revogaIAsim:'+x.chave_id,'Desconectar','primary')+'</div></div>');return true}
 case 'revogaIAsim':PDReal.php('pd-chaves.php',{acao:'revogar',id}).then(()=>{iasExt=(iasExt||[]).filter(i=>i.chave_id!==id);voltar();pintaIas();toast('IA desconectada.')}).catch(e=>toast('Não desconectou: '+e.message));return true;
 case 'maisEntregues':maisEntregues();return true;
 case 'lanes':{
  const p=painelAtual();p.tudo=!p.tudo;
  if(!p.tudo&&p.f.eta?.includes('ENTREGUE'))p.f.eta=p.f.eta.filter(k=>k!=='ENTREGUE');
  setJobs(p.f,'[data-cmd=lanes]');return true;
 }
 case 'filter':{
  Inicio.abreFiltro(filtroJobs(),f=>setJobs(f,'[data-cmd=filter]'),{titulo:emRevisao()?'Filtrar aprovações':'Filtrar trabalhos',fonte:universoJobs,conta:f=>filteredJobs(f).length});return true;
 }
 case 'semFiltro':setJobs({},'[data-cmd=filter]');return true;
 case 'funilTira':{
  const f=filtroJobs(),item=Inicio.resumo(f)[+id];if(!item)return true;
  const [k,v]=item;if(k==='txt')f.txt='';else f[k]=f[k].filter(x=>x!==v);
  if(!f.eta?.length||!f.prazo?.length)delete f.etaOuPrazo;
  setJobs(f,'[data-cmd=filter]');return true;
 }
 case 'move':moveMenu(s.work.find(t=>t.id===id));return true;
 case 'stage':{const [tid,n]=id.split(',');menuCartao='';move(s.work.find(t=>t.id===tid),lanes[n][0]);return true}

 case 'school':go('school');return true;
 case 'schoolPhoto':schoolPhoto=(schoolPhoto+1)%3;go('school');return true;
 case 'course':alunoSheet(Number(id));return true;
 case 'curso':cursoSheet(id);return true;
 case 'persona':alunoSheet(Number(id));return true;
 case 'tools':contextTools();return true;
 }
 return false;
}
document.addEventListener('dragstart',e=>{const card=e.target.closest('[data-task]');if(!card)return;if(screen!=='list'||!card.draggable||PDReal.eu().role==='client'){e.preventDefault();return}dragged=card.dataset.task;e.dataTransfer.setData('text/plain',dragged);e.dataTransfer.effectAllowed='move';$('board').classList.add('moving')});
document.addEventListener('dragover',e=>{if(!dragged)return;const lane=e.target.closest('[data-lane]');if(lane){e.preventDefault();document.querySelectorAll('.lane.over').forEach(x=>x.classList.remove('over'));lane.classList.add('over')}});
function clearDrop(){dragged='';$('board')?.classList.remove('moving');document.querySelectorAll('.lane.over').forEach(x=>x.classList.remove('over'))}
document.addEventListener('click',e=>{if(passando&&!e.target.closest('.qm')){passando=false;if(!e.target.closest('[data-cmd]')&&['work','new'].includes(screen)){if(screen==='new')s.newFields=entry($('newtask'));repinta()}}});
document.addEventListener('drop',e=>{const lane=e.target.closest('[data-lane]');if(!lane||!dragged)return;e.preventDefault();const t=s.work.find(j=>j.id===dragged);clearDrop();if(t)move(t,lane.dataset.lane)});
document.addEventListener('dragend',clearDrop);
const field=(label,name,value='',type='text',atts='')=>'<label>'+html(label)+'<input autocomplete="off" type="'+type+'" name="'+name+'" required value="'+html(value)+'" '+atts+'></label>';
const select=(title,key,options,v)=>'<label>'+title+'<select name="'+key+'">'+options.map(o=>'<option '+(o===v?'selected':'')+'>'+html(o)+'</option>').join('')+'</select></label>';
const pair=(a,b)=>'<div class="duo">'+a+b+'</div>';
const people=(t={})=>pair(select('Responsável','owner',s.personal?[ME]:M.team,t.owner),select('IA de apoio','agent',[...new Set([myName(),...M.team.filter(M.isAI)])],t.agent));
const form=(key,fields,submit)=>'<form class="fields" data-kind="'+key+'">'+fields+'<button class="primary">'+submit+'</button></form>';
function history(items){
 return '<div class="thread">'+(items.map(m=>'<div class="bubble '+(m.by===ME?'mine':'')+'">'+(m.by===ME?'':'<small>'+html(m.by)+'</small>')+html(m.text)+'</div>').join('')||blank('A conversa deste contexto fica aqui.'))+'</div>'
}
function body(){
 const t=task();
 switch(screen){
 case 'catalog':return shelfPage();
 case 'work':return work();
 case 'list':return jobs();
 case 'new':return novaTarefa();
 case 'review':return jobs();
 case 'team':return teamView();
 case 'school':return school();
 default:return homePage();
 }
}
function currentLane(){
 const board=$('board'),nav=$('stageNav');if(!board||!nav||!sm.matches)return;
 const start=board.getBoundingClientRect().left;
 const nodes=[...board.querySelectorAll('.lane')].filter(n=>n.offsetWidth>0);
 const nearest=nodes.sort((a,b)=>Math.abs(a.getBoundingClientRect().left-start)-Math.abs(b.getBoundingClientRect().left-start))[0];
 if(!nearest)return;
 const index=etapasJobs().findIndex(l=>l[0]===nearest.dataset.lane);
 const item=nav.querySelector('[data-cmd="jumpLane:'+index+'"]');
 if(!item||item.classList.contains('current'))return;
 nav.querySelector('.current')?.classList.remove('current');item.classList.add('current');
 if(item.offsetLeft-nav.offsetLeft<nav.scrollLeft||item.offsetLeft-nav.offsetLeft+item.offsetWidth>nav.scrollLeft+nav.clientWidth)nav.scrollLeft=item.offsetLeft-nav.offsetLeft-8;
}
document.addEventListener('scroll',e=>{if(e.target.id==='board')requestAnimationFrame(currentLane)},true);
function followStory(){requestAnimationFrame(currentLane);

 if(true||!$('board'))return;
 const board=$('board'),lane=board.querySelector('.tile')?.closest('.lane');
 if(lane)board.scrollLeft=lane.getBoundingClientRect().left-board.getBoundingClientRect().left+board.scrollLeft;
}
function paint(){
 aqui=retrato();
 document.querySelector('main').classList.toggle('inSchool',screen==='school');chrome();$('view').className='wide'+(screen==='catalog'?' catalogView':screen==='team'||screen==='school'?' campus':'');desenha();if(screen==='new'&&s.newFields)for(const [k,v] of Object.entries(s.newFields))if($('newtask').elements.namedItem(k)&&$('newtask').elements.namedItem(k).type!=='checkbox')$('newtask').elements.namedItem(k).value=v;composer();followStory();$('scroll').scrollTop=screen==='chat'?$('scroll').scrollHeight:0;save()
}
function go(target){
 PDEscrita.sair();
 const board=$('board')?.scrollLeft,folha=panel.open&&!$('pane').querySelector('.rh-cover')?folhaAgora():null,de=aqui;
 if(screen!==target)menuCartao='';
 if(target==='home'&&screen!=='home')brilho();screen=target;const nova=chaveTela(retrato());
 if(target==='welcome'||!de||de.s!==s||de.screen==='welcome'||target==='home'||novaOrigem&&ultimoCmd==='list')trilha=[];
 else if(!semVolta&&chaveTela(de)!==nova&&(target!=='list'||de.screen!=='list'||folha)){
  const topo=trilha.at(-1);
  if(topo&&!topo.folha&&!folha&&chaveTela(topo)===nova)trilha.pop();
  else trilha=[...trilha,{...de,y:folha&&voltaRolagem?voltaRolagem[1]:$('scroll').scrollTop,board:folha&&voltaRolagem?voltaRolagem[2]:board,folha,pilha}].slice(-30);
 }
 semVolta=false;voltaRolagem=null;pilha=[];novaOrigem=false;panel.close();mobile(false);$('notice').hidden=true;paint()
}
function openTask(id){const t=s.work.find(t=>t.id===id);if(t){passando=false;s.selected=id;t.opened=Date.now();PDReal.visitou(id);go('work')}}
function find(query){
 const norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const q=norm(query);
 const found=s.work.filter(t=>norm([t.id,t.title,t.client,t.product,t.owner,t.project].join(' ')).includes(q)).slice(0,40);
 const shortcuts=[...W.catalog(s,R.all).map(i=>['pick:'+i.id,i.name]),['catalog','Ferramentas'],['school','Escola Agêntica'],['team','Catum'],['review','Aprovações'],['perfil','Eu e minha IA'],['profilePicker','Perfil de trabalho'],['customers','Clientes'],['equipe','Equipe']].filter(([,n])=>q&&norm(n).includes(q));
 $('matches').innerHTML=(q?shortcuts.map(([id,n])=>btn(id,ic('LayoutGrid')+n,'row')).join(''):'')+found.map(t=>row(t)).join('')||blank('Nenhum resultado.');
}
function entry(form){return Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))}
function command(command,b){
 const [cmd,id]=command.split(':'), t=task();if(b&&!$('pane').contains(b)){ultimoCmd=command;novaOrigem=!!b.closest('#side,#phoneBar,header')}else if(b)novaOrigem=false;
 if((['admin','adm','agents','health','vault','termometro','tmPer','finance'].includes(cmd)&&!ADMIN)||
    (cmd==='pick'&&!podeFerramenta(id))||(cmd.startsWith('crm')&&!podeFerramenta('dig'))||
    (['new','filhaDe','novaPara','calNova'].includes(cmd)&&!temPermissao('tarefa.criar'))||
    (['excluir','excluirSim'].includes(cmd)&&!temPermissao('tarefa.excluir'))){toast('Este acesso não está disponível para você.');return}
 if(cmd==='falar'||cmd==='chat'){mobile(false);Fala.conversa();return}
 if(Crm.comando(cmd,id)||Telas.comando(cmd,id)||Inicio.comando(cmd,id)||realCommand(cmd,id)||escolaCommand(cmd,id)||originais(cmd,id)||roleCommand(cmd,id,b)||railCommand(cmd,id)||designCommand(cmd,id,b))return;
 switch(cmd){
 case 'collapse':if(sm.matches)mobile(!$('side').classList.contains('mobileOpen'));else{s.compact=!s.compact;mobile();save()}return;
 case 'close':voltar();return;
 case 'voltar':voltar();return;
 case 'open':openTask(id);return;
 case 'mode':s.mode=id;go('list');return;
 case 'switch':case 'search':mobile(false);modal(cmd==='search'?'Buscar':'Trocar de contexto','<input id="searchBox" type="search" aria-label="Buscar" placeholder="Trabalho, cliente, pessoa ou área"><div id="matches"></div>');find('');return;
 case 'member':modal(M.team[id],rows(s.work.filter(j=>[j.owner,j.agent].includes(M.team[id])),'Sem trabalhos vinculados.'));return;
 case 'home':go('home');return;
 case 'daEquipe':verLista({quem:[M.team[id]]},'list');return;
 case 'list':verLista({},'group');return;
 case 'revisoesDaHome':Object.assign(paineis.review,{f:s.home.escopo==='equipe'?{}:{quem:['@eu']},tudo:false,x:0,y:{}});s.mode='group';go('review');return;
 case 'review':Object.assign(paineis.review,{f:{},tudo:false,x:0,y:{}});s.mode='group';go('review');return;
 case 'new':case 'team':go(cmd);return;
 }
}
document.addEventListener('click',e=>{
 if(e.target.closest('#side button')&&!e.target.closest('.remove')&&!e.target.closest('#toggle')) mobile(false);

 const b=e.target.closest('button[data-cmd]');if(b){command(b.dataset.cmd,b);return}
});
document.addEventListener('input',e=>{
 if(e.target.form?.id==='newtask'){s.newFields=entry(e.target.form);save();if(e.target.name==='client'){const y=$('scroll').scrollTop,n=e.target.name;paint();$('scroll').scrollTop=y;$('newtask').elements.namedItem(n)?.focus({preventScroll:true})}}
 if(e.target===prompt){s.drafts[scope()]=prompt.value;fit();save()}
 if(e.target.id==='searchBox')find(e.target.value)
 if(e.target.id==='filterTools')$('libraryTools').innerHTML=catalog(e.target.value);
});
document.addEventListener('change',e=>{
 const k=e.target.dataset?.tf;if(!k)return;const t=task(),v=e.target.value.trim();
 if(!t)return;if(!v&&['client','product'].includes(k)){e.target.value=t[k];return}
 t[k]=k==='brief'?e.target.value:v;guarda(t,k==='lane'?'Etapa: '+stage(t)[1]:'Salvo.');
});
document.addEventListener('keydown',e=>{
 if(screen==='welcome'||document.querySelector('dialog[open]:not(#folha)'))return;
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();command('search')}
 if(e.key==='Escape'){if(sm.matches&&$('side').classList.contains('mobileOpen'))mobile(false);else if(panel.open||!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))voltar()}
 if(e.target===prompt&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!sm.matches){e.preventDefault();submitChat()}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.novoItem!==undefined&&e.target.value.trim()){const t=task();t.check.push({t:e.target.value.trim(),f:false,ok:false});e.target.value='';e.target.blur();guarda(t,'Item criado.').then(()=>$('view').querySelector('[data-novo-item]')?.focus({preventScroll:true}))}});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target;
 if(f===$('chat'))return submitChat();
 if(f.id==='newtask'){criarTarefa();return}
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
addEventListener('appinstalled',()=>toast('Aplicativo instalado.'));
const W=PDArranjo;
const minhaIA=()=>{const j=PDReal.jeitos()[PDReal.eu().id];return j&&CATUM.find(c=>c.id===String(j.personagem).toLowerCase())||CATUM[0]};
const myName=()=>PDReal.jeitos()[PDReal.eu().id]?.apelido||(PDReal.jeitos()[PDReal.eu().id]?.personagem?minhaIA().name:'Escolher IA');
const myFace=()=>PDReal.jeitos()[PDReal.eu().id]?.personagem?minhaIA().full_name:'';
document.addEventListener('keydown',e=>{if(['Tab','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))document.body.classList.add('keyNav')},true);
document.addEventListener('pointerdown',()=>document.body.classList.remove('keyNav'),true);
panel.addEventListener('close',()=>{if(panel.open)return;pilha=[];if(voltaRolagem?.[0]===screen){$('scroll').scrollTop=voltaRolagem[1];if($('board'))$('board').scrollLeft=voltaRolagem[2]}voltaRolagem=null;if(screen!=='welcome'){chrome();setaTopo()}});
const profileIcons=['Social','PenLine','Palette','MessageCircle','Ads','Handshake','Users','LayoutGrid'];
function chooseProfile(opening){
 const target=s;
 const title=opening?'Qual é o seu trabalho?':'Perfil de trabalho';
 const items=W.roles.map((name,i)=>{
  const chosen=(!opening||target.jobProfile)&&W.current(target)===name;
  const tools=W.presets[name];
  const names=tools?nomesAtalhos(tools):'Todas as ferramentas visíveis';
  return btn((opening?'beginAs:':'workAs:')+i,ic(profileIcons[i])+'<span><b>'+html(name)+'</b><small>'+html(names)+'</small></span>'+ic(chosen?'Check':'ChevronRight'),'rh-role'+(chosen?' is-active':''),name);
 }).join('');
 const head=opening?'':btn('perfil',badge(ME)+(myFace()?avatar(myFace()):'')+'<span>Eu e minha IA<small>'+html(ME+' · '+myName())+'</small></span>'+ic('ChevronRight'),'rh-role rh-owner');
 modal(title,'<section class="rh-profiles">'+head+'<p class="copy">'+(opening?'Escolha um ponto de partida. Depois você pode mudar tudo.':'Troque os atalhos sem mudar seus acessos.')+'</p><div class="rh-grid">'+items+'</div>'+(opening?'':'<div class="buttons">'+btn('ordenar',ic('List')+'Organizar atalhos')+btn('moreTools','Ver todas','quiet')+'</div>')+'</section>');
}
/* o perfil desce da própria caixa do topo, como um seletor */
function fechaPerfil(){const d=$('perfilSel');if(!d)return;d.remove();$('jobProfile').setAttribute('aria-expanded','false')}
function abrePerfil(){
 if($('perfilSel'))return fechaPerfil();
 if(panel.open)panel.close();mobile(false);
 const d=document.createElement('div');d.id='perfilSel';d.setAttribute('role','dialog');d.setAttribute('aria-label','Perfil de trabalho');
 d.innerHTML=btn('perfil',badge(ME)+(myFace()?avatar(myFace()):'')+'<span><b>Eu e minha IA</b><small>'+html(ME+' · '+myName())+'</small></span>'+ic('ChevronRight'),'psEu')+
  W.roles.map((name,i)=>{const t=W.presets[name],on=W.current(s)===name;return btn('workAs:'+i,ic(profileIcons[i])+'<span><b>'+html(name)+'</b><small>'+html(t?nomesAtalhos(t):'Todas as ferramentas visíveis')+'</small></span>'+(on?ic('Check'):''),on?'psOp on':'psOp')}).join('')+
  '<div class="psPe">'+btn('ordenar','Organizar atalhos')+btn('moreTools','Ver todas')+'</div>';
 document.body.append(d);
 const r=$('jobProfile').getBoundingClientRect(),w=d.offsetWidth;
 d.style.left=Math.max(12,Math.min(r.left+r.width/2-w/2,innerWidth-w-12))+'px';d.style.top=r.bottom+8+'px';
 $('jobProfile').setAttribute('aria-expanded','true');
}
/* toque fora, Escape ou escolher: fecha */
document.addEventListener('click',e=>{if(!$('perfilSel')||e.target.closest('#jobProfile,[data-cmd=profilePicker]'))return;if(!e.target.closest('#perfilSel')){fechaPerfil();e.preventDefault();e.stopPropagation()}else if(e.target.closest('button'))setTimeout(fechaPerfil)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('perfilSel')){e.stopPropagation();e.preventDefault();fechaPerfil()}},true);
addEventListener('resize',fechaPerfil);
function orderPage(){
 const items=visibleTools();
 const line=(item,i)=>'<div class="rh-item">'+ic(item.icon)+'<span>'+html(item.name)+'</span>'+
 btn('raise:'+item.id,ic('ChevronRight'),'rh-up','Subir '+item.name).replace('<button ',i?'<button ':'<button disabled ')+
 btn('lower:'+item.id,ic('ChevronRight'),'rh-down','Descer '+item.name).replace('<button ',i<items.length-1?'<button ':'<button disabled ')+
 btn('unpin:'+item.id,ic('Minus'),'','Remover '+item.name)+'</div>';
 modal('Atalhos · '+W.current(s),'<div class="rh-order"><div class="between">'+btn('customize',ic('Plus')+'Adicionar')+btn('doneOrder',ic('Check')+'Pronto','primary')+'</div><p class="copy">O primeiro atalho também aparece na barra do celular.</p>'+(items.map(line).join('')||blank('Seu menu está livre. Adicione uma ferramenta.'))+btn('showAll',ic('RotateCcw')+'Voltar ao padrão do perfil','quiet')+'</div>');
}
function roleCommand(cmd,id,b){

 switch(cmd){
  case 'profilePicker':abrePerfil();return true;
  case 'workAs':case 'beginAs':{
   const name=W.roles[Number(id)],t=s,anterior=W.current(t);
   if(!W.select(t,name,R.all))return true;
   if(anterior!==name){Inicio.trocaPerfil();brilho()}
   {panel.close();mobile(false);const pos=$('scroll').scrollTop;chrome();toolMode='pinned';desenha();$('scroll').scrollTop=screen==='catalog'?0:pos;save();toast('Atalhos de '+name+' aplicados.')}
   return true}
  case 'ordenar':orderPage();return true;
  case 'doneOrder':voltar();return true;
  case 'raise':case 'lower':case 'unpin':{
   const y=$('pane').scrollTop,dy=panel.scrollTop;
   if(cmd==='unpin')W.set(s,id,false,R.all);else W.shift(s,id,cmd==='raise'?-1:1,R.all);
   save();chrome();repaintTools();orderPage();$('pane').scrollTop=y;panel.scrollTop=dy;return true}
 }
 return false;
}

PDEscrita.init(()=>setaTopo());$('mobile').innerHTML=ic('Menu');$('toggle').innerHTML=ic('PanelLeft');$('close').innerHTML=$('voltaTopo').innerHTML=ic('ChevronRight');$('send').innerHTML=ic('SendHorizontal');document.querySelector('[data-cmd=actions]').innerHTML=ic('Plus');
const Vida=PDCatumUI.criar({s:()=>s,btn,ic,html,page,esp,row,livros,livroCapa,imagens,mini,manchetes,estadoAula,nota,escolaViva});
fetch('/pd-narrativas.php?leitura=1').then(r=>r.ok?r.json():null).then(j=>Vida.narrativas(j,manchetes)).catch(()=>{});   // diário da semana publicada; sem rede fica o acervo guardado
// O acervo editorial é local. Aulas, notas e matrículas só vêm da sessão atual.
K.salas=[];K.medias=[];K.vivo=false;PDEscola.definir({});
const Telas=PDTelas.criar({s:()=>s,html,ic,btn,M,ADMIN,avatar,badge,modal,tela,toast,save,repinta,atrasada,stage:t=>stage(t),lanes,day,sm,
 verData:()=>{s.mode='dates';go('list')},novaTarefa:d=>{s.newFields=d;go('new')},fecha:()=>command('close')});
const Inicio=PDInicio.criar({myName,temPermissao,etapaRev,voltar,s:()=>s,html,ic,btn,ME,ADMIN,M,sm,$,atrasada,stage:t=>stage(t),lanes:lanes,badge,avatar,row,quando,day,blank,page,banner,modal,go,toast,save,repinta,verLista,tela,minhaIA,K,catum,materia,resumoLote});
const Fala=PDZumi.criar({html,ic,minhaIA,myName,sm,ensaio:PDReal.ensaio,recarrega,procura:t=>Inicio.tenta(t),ver:f=>verLista(f,'list')});
const Crm=PDCrm.criar({s:()=>s,html,ic,btn,M,ME,ADMIN,badge,modal,tela,toast,atrasada,stage:t=>stage(t)[1],fecha1:()=>voltar(),novaTarefa:d=>{s.newFields=d;go('new')}});
Inicio.ligaPop();
let faixaHora=new Date().getHours();
setInterval(()=>{if(!document.hidden&&faixaHora!==new Date().getHours()){faixaHora=new Date().getHours();Inicio.atualizaFala()}},60000);PDReal.avisar(toast);
aplicaPrefs();prefsBase=escolhas();
/* o que só existe neste aparelho (primeira vez, ou apagado por engano no perfil) sobe */
if(!PDReal.prefs()&&(s.home||s.arrangements))prefsBase='',setTimeout(save,1500);
mobile();paint();PDToque.init({command,go,move,getState:()=>s,getScreen:()=>screen,paint,toast});marcaFala();escolaViva();setInterval(atualiza,90000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)atualiza()});
PDReal.aoFrescar(aplica);
/* Voltou do fundo, da memória do navegador ou da falta de internet: confirma o acesso na hora. */
const revalida=()=>{ultimaBusca=0;atualiza()};
addEventListener('online',revalida);addEventListener('pageshow',e=>{if(e.persisted)revalida()});
if(PDReal.ensaio){$('local').textContent='Dados oficiais · envio, publicação e IA travados nesta cópia';$('ensaio').hidden=false}
document.body.classList.add('pronto');brilho();
carregaIas();
});
