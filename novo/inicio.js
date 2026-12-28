/* A home do novo modelo: visualizadores de tarefas (cada um com o próprio filtro) e as caixas que a pessoa escolhe. */
const PDInicio=(()=>{
 let X,sb,P,ctx={},caixaDados={},popEstado=null;
 const criar=c=>{X=c;P=PDPainel(c);sb=PDReal.sb();document.body.insertAdjacentHTML('beforeend','<dialog id="popFiltro" aria-label="Filtrar tarefas"></dialog>');return api};
 const h=x=>X.html(x),ic=n=>X.ic(n),btn=(...a)=>X.btn(...a);
 const nm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const plural=(n,a,b)=>n+' '+(n===1?a:b);
 /* ---------- filtro: tudo o que dá para acionar numa tarefa ---------- */
 const VAZIO=()=>({quem:[],cli:[],prod:[],proj:[],eta:[],prazo:[],criou:[],apr:[],com:[],txt:'',ordem:'prazo'});
 const LISTAS=['quem','cli','prod','proj','eta','prazo','criou','apr','com'];
 const PRAZOS={atrasada:'Atrasadas',hoje:'Vence hoje',amanha:'Vence amanhã',semana:'Próximos 7 dias',mes:'Este mês',sem:'Sem prazo'};
 const APR={interna:'Em revisão interna',cliente:'Com o cliente',ajuste:'Pediu correção',tudo:'Tudo aprovado',nada:'Sem material'};
 const COM={tempo:'Tempo rodando',lista:'Checklist aberto',semlista:'Sem checklist',filha:'Vem de outra tarefa',repete:'Se repete',capa:'Com capa',novas:'Criadas nos últimos 7 dias',mudou:'Mexidas hoje',ia:'Com uma IA',parada:'Paradas há 15 dias'};
 const ORDEM={prazo:'Prazo',importa:'Urgência',nova:'Mais novas',mexida:'Mexidas por último',cliente:'Cliente',nome:'Nome'};
 const nomeId=id=>PDReal.perfis().find(p=>p.id===id)?.name||'';
 const dias=d=>d?(Date.now()-Date.parse(d))/864e5:999;
 const checa={
  prazo:(t,k)=>{const d=t.due,H=X.M.date(0);return k==='atrasada'?X.atrasada(t):k==='hoje'?d===H:k==='amanha'?d===X.M.date(1):k==='semana'?!!d&&d>=H&&d<=X.M.date(7):k==='mes'?!!d&&d.slice(0,7)===H.slice(0,7):!d},
  apr:(t,k)=>k==='interna'?t.status==='review':k==='cliente'?t.lane==='DELEGADA'&&!!t.set&&t.status!=='review':k==='ajuste'?t.lane==='ALTERAÇÃO'||!!t.v?.ajustes:k==='tudo'?!!t.v?.total&&t.v.aprovados===t.v.total:!t.set,
  com:(t,k)=>k==='tempo'?t.crono:k==='lista'?t.check.some(c=>!c.ok):k==='semlista'?!t.check.length:k==='filha'?!!t.mae:k==='repete'?!!t.raw.recurrence&&t.raw.recurrence!=='nenhuma':k==='capa'?!!t.capa:k==='novas'?dias(t.raw.created_at)<=7:k==='mudou'?String(t.raw.updated_at||'').slice(0,10)===new Date().toISOString().slice(0,10):k==='ia'?PDReal.ehIA(t.owner):dias(t.raw.updated_at)>=15,
 };
 const eu=n=>n==='@eu'?X.ME:n;
 const bate=(t,f)=>{
  f={...VAZIO(),...f};
  if(t.lane==='ENTREGUE'&&!f.eta.includes('ENTREGUE')&&!f.funil)return false;
  if(f.quem.length&&!f.quem.map(eu).includes(t.owner))return false;
  if(f.cli.length&&!f.cli.includes(t.client))return false;
  if(f.prod.length&&!f.prod.includes(t.product))return false;
  if(f.proj.length&&!f.proj.includes(t.project))return false;
  const etapa=!f.eta.length||f.eta.includes(X.stage(t)[0]);
  const prazo=!f.prazo.length||f.prazo.some(v=>checa.prazo(t,v));
  if(uniao(f)?!(etapa||prazo):!(etapa&&prazo))return false;
  if(f.criou.length&&!f.criou.map(eu).includes(nomeId(t.raw.created_by)))return false;
  if(f.apr.length&&!f.apr.some(v=>checa.apr(t,v)))return false;
  if(!f.com.every(v=>checa.com(t,v)))return false;
  if(f.txt&&!nm([t.id,t.title,t.brief,t.client,t.product].join(' ')).includes(nm(f.txt)))return false;
  return true;
 };
 const PESO={'BUCHA':0,'ALTERAÇÃO':1,'EM ANDAMENTO':2,'ATENÇÃO':3,'BRIEFING':4,'DELEGADA':5};
 const ordena=(l,o)=>{const pz=t=>t.due||'9999',c={prazo:(a,b)=>pz(a)<pz(b)?-1:pz(a)>pz(b)?1:0,importa:(a,b)=>(X.atrasada(b)-X.atrasada(a))||(PESO[a.lane]??6)-(PESO[b.lane]??6)||(pz(a)<pz(b)?-1:1),nova:(a,b)=>String(b.raw.created_at).localeCompare(a.raw.created_at),mexida:(a,b)=>String(b.raw.updated_at).localeCompare(a.raw.updated_at),cliente:(a,b)=>a.client.localeCompare(b.client),nome:(a,b)=>a.title.localeCompare(b.title)}[o]||(()=>0);return [...l].sort(c)};
 const aplica=(f)=>ordena(X.s().work.filter(t=>bate(t,f)),f.ordem);
 const rotulo=(k,v)=>k==='prazo'?PRAZOS[v]:k==='apr'?APR[v]:k==='com'?COM[v]:k==='eta'?X.lanes.find(l=>l[0]===v)?.[1]:v==='@eu'?'Minhas':k==='criou'?'Criada por '+v.split(' ')[0]:k==='quem'?v.split(' ')[0]:v;
 const uniao=f=>!!(f.etaOuPrazo&&f.eta?.length&&f.prazo?.length);
 const resumo=f=>LISTAS.flatMap(k=>(f[k]||[]).map((v,i)=>[k,v,(k==='prazo'&&!i&&uniao(f)?'ou ':'')+rotulo(k,v)])).concat(f.txt?[['txt','','"'+f.txt+'"']]:[]);
 const temFiltro=f=>resumo(f||{}).length>0;
 const frase=f=>resumo(f).map(x=>x[2]).join(' · ').replace(' · ou ',' ou ')||'Toda a equipe';

 /* ---------- pedido escrito vira filtro ---------- */
 const SIN={eta:{'BRIEFING':['briefing','a fazer','nao comec'],'EM ANDAMENTO':['andamento','fazendo','produzindo'],'DELEGADA':['com o cliente','com cliente','esperando cliente'],'ATENÇÃO':['aprovad'],'BUCHA':['bucha','urgente'],'ALTERAÇÃO':['alteracao','alteracoes','correcao','correcoes'],'ENTREGUE':['entregue','finalizad','conclui']},
  prazo:{atrasada:['atrasad','atrazad','vencid'],hoje:['hoje'],amanha:['amanha'],semana:['semana','7 dias','proximos dias'],mes:['este mes','do mes','no mes'],sem:['sem prazo','sem data']},
  apr:{interna:['revisao interna','para revisar','aprovacao interna'],nada:['sem material','sem arte']},
  com:{tempo:['tempo rodando','em play'],lista:['checklist'],novas:['novas','criadas recent'],parada:['parad','esquecid'],ia:['com ia','das ias'],repete:['recorrente','se repete'],mudou:['mexidas hoje','mudaram hoje']},
  ordem:{nova:['mais novas','recentes primeiro'],importa:['por urgencia','mais urgentes','prioridade'],mexida:['mexidas por ultimo'],prazo:['por prazo'],cliente:['por cliente']}};
 function leLocal(txt){
  const q=' '+nm(txt).replace(/[.,;:!?]/g,' ').replace(/\s+/g,' ')+' ',f=VAZIO();let achou=0;
  for(const k in SIN)for(const v in SIN[k])if(SIN[k][v].some(p=>q.includes(p))){if(k==='ordem')f.ordem=v;else f[k].push(v);achou++}
  if(/ (minha|minhas|meu|meus|comigo|eu) /.test(q)){f.quem.push('@eu');achou++}
  const comuns=['grupo','empreendimentos','urbanismo','residence','residencial','agencia','cliente','site','social','mundo','geral','novo','nova','institucional'];
  const casa=(nomes,k,min=3)=>{for(const n of nomes){const w=nm(n),p=w.split(/[\s/]+/).filter(x=>x.length>=min&&!comuns.includes(x));if(q.includes(' '+w+' ')||p.length&&(q.includes(' '+p[0]+' ')||w.split(' ')[0].length===2&&q.includes(' '+w.split(' ')[0]+' '))){f[k].push(n);achou++}}};
  casa(PDReal.time(),'quem');casa(clientesDe(),'cli',2);
  if(!f.cli.length||/ produto /.test(q))casa(opc('prod').filter(n=>n!=='GERAL'),'prod',4);
  if(f.quem.length>1&&f.quem.includes('@eu'))f.quem=f.quem.filter(x=>x!==X.ME);
  /* "da Joy": se houver pessoa e IA com o mesmo primeiro nome, fica a pessoa */
  const hum=f.quem.filter(n=>n==='@eu'||!PDReal.ehIA(n));if(hum.length)f.quem=hum;
  /* Somente uma disjunção explícita entre etapa e prazo. Quem, cliente e demais campos continuam obrigatórios. */
  if(f.eta.length&&f.prazo.length){
   const lados=q.split(/\bou\b/);
   const tem=(lado,k)=>f[k].some(v=>SIN[k][v]?.some(p=>lado.includes(p)));
   f.etaOuPrazo=lados.some((p,i)=>i>0&&(tem(lados[i-1],'eta')&&tem(p,'prazo')||tem(lados[i-1],'prazo')&&tem(p,'eta')));
  }
  return {f,achou};
 }
 async function leIA(txt){
  const op={quem:PDReal.time().filter(p=>p===X.ME||universo().some(t=>t.owner===p)),cli:clientesDe(),prod:opc('prod'),proj:opc('proj'),eta:Object.fromEntries(X.lanes.map(l=>[l[0],l[1]])),prazo:PRAZOS,apr:APR,com:COM,ordem:ORDEM};
  const r=await Promise.race([PDReal.php('pd-novo.php',{acao:'filtrar',texto:txt.slice(0,600),eu:X.ME,hoje:X.M.date(0),opcoes:op}),new Promise((_,n)=>setTimeout(()=>n(new Error('demorou')),20000))]);
  const f=VAZIO(),j=r.filtro||{};
  for(const k of LISTAS){const ok=k==='quem'||k==='criou'?['@eu',...op.quem]:Array.isArray(op[k])?op[k]:Object.keys(op[k]||{});f[k]=(Array.isArray(j[k])?j[k]:[]).filter(v=>ok.includes(v))}
  if(ORDEM[j.ordem])f.ordem=j.ordem;f.txt=String(j.txt||'').slice(0,60);
  return {f,nome:String(j.nome||'').slice(0,40)};
 }
 /* ---------- a janela do filtro ---------- */
 const opAtual=()=>popEstado?.op;
 const universo=()=>opAtual()?.fonte?.()||X.s().work;
 const clientesDe=()=>[...new Set(universo().map(t=>t.client))].sort((a,b)=>a.localeCompare(b));
 const opc=k=>{const l={},c=popEstado?.f.cli||[];for(const t of universo()){if((k==='prod')&&c.length&&!c.includes(t.client))continue;const v=k==='prod'?t.product:t.project;if(v)l[v]=(l[v]||0)+1}return Object.entries(l).sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
 const conta=f=>popEstado?.op.conta?popEstado.op.conta(f):aplica(f).length;
 function abreFiltro(f,cb,op={}){
  popEstado={f:{...VAZIO(),...JSON.parse(JSON.stringify(f||{}))},cb,op,ped:'',msg:'',nome:op.nome||'',aberto:'',busca:'',rol:0};pintaPop();
  const d=X.$('popFiltro');if(!d.open)d.showModal();d.scrollTop=0;
 }
 /* cada grupo é um botão de seleção: fechado mostra o que está escolhido; aberto, a lista para marcar (um grupo por vez) */
 const semAcento=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function selecao(tit,k,l){
  const P=popEstado,f=P.f,um=k==='ordem',sel=um?[f.ordem]:f[k]||[];
  if(!l.length||(l.length===1&&l[0][0]==='GERAL'&&!sel.length))return '';
  const nomes=l.filter(x=>sel.includes(x[0])).map(x=>x[1]),ab=P.aberto===k;
  const val=!nomes.length?'Todos':nomes.length>2?nomes.length+' marcados':nomes.join(', ');
  return '<section class="selF'+(ab?' ab':'')+'"><button type="button" class="selB'+(nomes.length&&!um?' tem':'')+'" data-pf="abre" data-v="'+k+'" aria-expanded="'+ab+'"><span>'+tit+'</span><b>'+h(val)+'</b>'+X.ic('ChevronDown')+'</button>'+
   (ab?'<div class="selD">'+(l.length>9?'<input type="search" class="selQ" placeholder="Procurar" aria-label="Procurar em '+tit+'" value="'+h(P.busca)+'">':'')+
    '<div class="selL'+(um?' um':'')+'">'+l.map(([a,b])=>'<button type="button" data-pf="'+k+'" data-v="'+h(a)+'" data-q="'+h(semAcento(b))+'" aria-pressed="'+sel.includes(a)+'"'+(P.busca&&!semAcento(b).includes(semAcento(P.busca))?' hidden':'')+'><i aria-hidden="true"></i><span>'+h(b)+'</span></button>').join('')+'</div></div>':'')+'</section>';
 }
 function pintaPop(){
  const P=popEstado,f=P.f,d=X.$('popFiltro'),n=conta(f),ia=X.minhaIA();
  const g=selecao,[cor,tx]=PDZumi.cor(ia.id);
  const pes=PDReal.time().filter(p=>universo().some(t=>t.owner===p)||p===X.ME);
  d.innerHTML='<div class="popTopo"><button type="button" class="voltaF" data-pf="sai" aria-label="Voltar" title="Voltar">'+X.ic('ChevronRight')+'</button><h2>'+h(P.op.titulo||'Filtrar tarefas')+'</h2><span>'+plural(n,'tarefa','tarefas')+'</span><button type="button" class="chipF" data-pf="limpa">Limpar</button><button type="button" class="okF" data-pf="ok">'+h(P.op.ok||'Filtrar')+'</button></div>'+
   (P.op.nomear?'<label class="nomeF">Nome deste visualizador<input id="nomeF" maxlength="40" value="'+h(P.nome)+'" placeholder="Minhas tarefas"></label>':'')+
   '<div class="gruposF">'+g('Quem cuida','quem',[['@eu','Eu'],...pes.filter(p=>p!==X.ME).map(p=>[p,p])])+g('Cliente','cli',clientesDe().map(c=>[c,c]))+g('Produto','prod',opc('prod').map(c=>[c,c]))+g('Projeto','proj',opc('proj').map(c=>[c,c]))+g('Etapa','eta',X.lanes.map(l=>[l[0],l[1]]))+g(uniao(f)?'Ou prazo':'Prazo','prazo',Object.entries(PRAZOS))+g('Aprovação','apr',Object.entries(APR))+g('Situação','com',Object.entries(COM))+g('Quem criou','criou',[...new Set(universo().map(t=>nomeId(t.raw.created_by)).filter(Boolean))].map(c=>[c===X.ME?'@eu':c,c===X.ME?'Eu':c]))+
   g('Ordenar por','ordem',Object.entries(ORDEM))+'<section class="palF"><input id="txtF" type="search" maxlength="60" placeholder="Palavra" aria-label="Palavra no nome, código ou briefing" value="'+h(f.txt)+'"></section></div>'+(P.op.remover?'<button type="button" class="tiraF" data-pf="remove">Remover este visualizador</button>':'')+
   /* a caixa de pedido é a mesma faixa da IA da pessoa, fixa na base */
   '<form class="pedeIA" data-pede style="--cor:'+cor+';--tx:'+tx+'">'+(P.msg?'<p class="msgF" role="status">'+h(P.msg)+'</p>':'')+'<div><img src="pd/'+ia.id+'.jpg" alt=""><input id="pedeTxt" autocomplete="off" maxlength="600" placeholder="Ou peça do seu jeito" aria-label="Pedido para '+h(ia.name)+'" value="'+h(P.ped)+'"><button type="submit" class="okF"'+(P.indo?' disabled':'')+'>'+(P.indo?'Lendo…':'Pedir')+'</button></div></form>';
 }
 async function pede(){
  const P=popEstado,txt=X.$('pedeTxt').value.trim();if(!txt||P.indo)return;P.ped=txt;P.indo=true;P.msg='';pintaPop();
  const loc=leLocal(txt);let r=null;
  try{if(!PDReal.ensaio)r=await leIA(txt)}catch(e){console.warn('[filtro]',e.message)}
  if(popEstado!==P)return;P.indo=false;
  const usa=r&&(temFiltro(r.f)||!loc.achou)?r.f:loc.f;
  if(uniao(loc.f)){
   usa.prazo=loc.f.prazo;usa.eta=loc.f.eta;usa.etaOuPrazo=true;
   if(loc.f.quem.includes('@eu'))usa.quem=['@eu'];
  }
  if(temFiltro(usa)||usa.ordem!=='prazo'){P.f={...usa,funil:P.f.funil};if(P.op.nomear&&!P.nome)P.nome=(r?.nome)||'';P.msg=frase(usa)+(r?'.':PDReal.ensaio?'. Filtro local. A IA está desativada nesta prévia.':'. Filtro local. A IA não respondeu agora.')}
  else P.msg='Não achei filtro nesse pedido. Diga um cliente, uma pessoa, uma etapa ou um prazo.';
  pintaPop();
 }
 function ligaPop(){
  const d=X.$('popFiltro');
  d.addEventListener('close',()=>{if(!d.open)popEstado=null});
  d.addEventListener('click',e=>{
   if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){d.close();return}}
   /* toque fora da caixa aberta recolhe o seletor */
   const ab=d.querySelector('.selF.ab');if(ab&&!ab.contains(e.target)){ab.classList.remove('ab');ab.querySelector('.selD')?.remove();ab.querySelector('.selB').setAttribute('aria-expanded','false');popEstado.aberto=''}
   const b=e.target.closest('[data-pf]');if(!b)return;const P=popEstado,k=b.dataset.pf,v=b.dataset.v,y=d.scrollTop;
   P.rol=d.querySelector('.selL')?.scrollTop||0;
   if(X.$('nomeF'))P.nome=X.$('nomeF').value;if(X.$('pedeTxt'))P.ped=X.$('pedeTxt').value;
   if(k==='sai'){d.close();return}
   if(k==='ok'){d.close();P.cb(P.f,P.nome.trim());return}
   if(k==='remove'){d.close();P.op.remover();return}
   if(k==='limpa'){P.f={...VAZIO(),funil:P.f.funil};P.msg=''}else if(k==='abre'){P.aberto=P.aberto===v?'':v;P.busca='';P.rol=0}else if(k==='ordem'){P.f.ordem=v;P.aberto=''}
   else P.f[k]=P.f[k].includes(v)?P.f[k].filter(x=>x!==v):[...P.f[k],v];
   if(!uniao(P.f))delete P.f.etaOuPrazo;
   pintaPop();d.scrollTop=y;const l=d.querySelector('.selL');if(l)l.scrollTop=P.rol;
   /* a lista desce (ou sobe, se couber mais) sem cobrir os botões de cima nem a faixa da IA */
   const lista=d.querySelector('.selD');if(lista){const c=lista.parentNode.getBoundingClientRect(),cima=c.top-d.querySelector('.popTopo').getBoundingClientRect().bottom-10,baixo=d.querySelector('.pedeIA').getBoundingClientRect().top-c.bottom-10;
    const sobe=lista.offsetHeight>baixo&&cima>baixo;if(sobe)lista.classList.add('sobe');const l=lista.querySelector('.selL');l.style.maxHeight=Math.max(96,Math.min(l.offsetHeight,(sobe?cima:baixo)-(lista.offsetHeight-l.offsetHeight)))+'px'}
  });
  d.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();pede()});
  d.addEventListener('input',e=>{if(e.target.id==='txtF'){popEstado.f.txt=e.target.value;d.querySelector('.popTopo span').textContent=plural(conta(popEstado.f),'tarefa','tarefas')}if(e.target.id==='nomeF')popEstado.nome=e.target.value;
   if(e.target.classList.contains('selQ')){const q=semAcento(popEstado.busca=e.target.value);d.querySelectorAll('.selL button').forEach(b=>b.hidden=!b.dataset.q.includes(q))}});
 }

 /* ---------- caixas: o resumo que cada boxe da home antiga mostrava ---------- */
 const dt=(d,o={day:'2-digit',month:'2-digit'})=>new Date(d).toLocaleDateString('pt-BR',o),hr=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 const reais=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
 const cliNome=id=>PDReal.clientes().find(c=>c.id===id)?.name||'';
 const lin=(cmd,img,a,b,fim='')=>btn(cmd,img+'<span class="clip2">'+h(a)+'<small>'+h(b)+'</small></span>'+(fim?'<em>'+h(fim)+'</em>':''),'linC');
 const num=(n,t)=>'<div><b>'+n+'</b><small>'+t+'</small></div>',nums=l=>'<div class="numC">'+l.map(x=>num(...x)).join('')+'</div>';
 const pega=async q=>{const {data,error}=await q;if(error)throw new Error(error.message);return data||[]};
 const aprovN=()=>X.s().work.filter(t=>X.etapaRev(t)&&(cfg().escopo==='equipe'||t.owner===X.ME));
 const CAIXAS={
  aprov:{n:'Aprovações',i:'CircleCheck',d:'Revisões, respostas e ajustes',abre:'revisoesDaHome',ver:()=>{const a=aprovN(),q=k=>a.filter(t=>X.etapaRev(t)===k).length;
    return nums([[q('interna'),'em revisão'],[q('cliente'),'com o cliente'],[q('alteracao'),'em ajuste'],[q('aprovadas'),'aprovadas']])+
     (a.slice(0,4).map(t=>lin('lote:'+t.id,X.badge(t.client),t.title,t.client+' · '+X.resumoLote(t))).join('')||nada('Nenhuma aprovação pendente.'))}},
  semana:{n:'Cronograma da semana',i:'CalendarDays',d:'Entregas por dia, de segunda a domingo',abre:'mode:dates',ver:()=>{const H=new Date(),seg=-((H.getDay()+6)%7),l=['S','T','Q','Q','S','S','D'].map((n,i)=>{const d=X.M.date(seg+i);return [n,X.s().work.filter(t=>t.lane!=='ENTREGUE'&&t.due===d).length,d===X.M.date(0)]}),mx=Math.max(1,...l.map(x=>x[1])),tot=l.reduce((a,x)=>a+x[1],0);
   return '<div class="barsC">'+l.map(x=>'<div class="'+(x[2]?'hoje':'')+'"><b>'+(x[1]||'')+'</b><i style="height:'+Math.round(6+x[1]/mx*52)+'px"></i><small>'+x[0]+'</small></div>').join('')+'</div><p class="notaC">'+(tot?plural(tot,'entrega','entregas')+' nesta semana':'Semana sem prazo marcado')+'</p>'}},
  social:{n:'Social · próximas publicações',i:'Publish',d:'O que está agendado para sair',abre:'pick:publicar',le:()=>pega(sb.from('scheduled_posts').select('id,scheduled_at,caption,client_id,media_urls').gte('scheduled_at',new Date().toISOString()).order('scheduled_at').limit(40)),ver:l=>nums([[l.filter(p=>p.scheduled_at.slice(0,10)<=X.M.date(1)).length,'até amanhã'],[l.length>39?'40+':l.length,'agendadas']])+(l.slice(0,4).map(p=>lin('pick:publicar',X.badge(cliNome(p.client_id)),(p.caption||'Sem legenda').slice(0,70),cliNome(p.client_id),dt(p.scheduled_at)+' '+hr(p.scheduled_at))).join('')||nada('Nada agendado daqui para a frente.'))},
  campanhas:{n:'Campanhas na Meta',i:'Ads',d:'Investimento e leads dos últimos 7 dias',abre:'pick:campaign',le:()=>PDReal.php('meta-ads.php',{acao:'resumo',periodo:'last_7d'}).then(j=>j.contas||j.linhas||[]),ver:l=>{const ok=l.filter(c=>!c.erro),g=ok.reduce((a,c)=>a+(c.gasto||0),0),n=ok.reduce((a,c)=>a+(c.leads||0),0);return nums([[reais(g),'investidos'],[n,n===1?'lead':'leads'],[n?reais(g/n):'—','por lead']])+ok.filter(c=>c.gasto).sort((a,b)=>b.gasto-a.gasto).slice(0,4).map(c=>lin('pick:campaign',X.badge(c.cliente||c.nome),c.cliente||c.nome,plural(c.leads||0,'lead','leads'),reais(c.gasto))).join('')}},
  leads:{n:'Leads que chegaram',i:'Users',d:'Formulários da Meta, do mais novo ao mais antigo',abre:'crm:inicio',le:()=>pega(sb.from('meta_leads').select('id,nome,campanha_nome,recebido_em,status,client_id').order('recebido_em',{ascending:false}).limit(60)),ver:l=>nums([[l.filter(x=>Date.now()-Date.parse(x.recebido_em)<7*864e5).length,'em 7 dias'],[l.filter(x=>x.status==='novo').length+(l.length>59?'+':''),'sem atendimento']])+(l.slice(0,4).map(x=>lin('crmLead:'+x.id,X.badge(cliNome(x.client_id)||x.nome),x.nome||'Sem nome',cliNome(x.client_id)||x.campanha_nome||'',dt(x.recebido_em))).join('')||nada('Nenhum lead ainda.'))},
  crm:{n:'CRM · negócios',i:'Handshake',d:'Funil de vendas e o que o SDR deixou pronto',abre:'crm',le:async()=>{const c=async f=>{const r=await f(sb.from('pd_prospects').select('id',{count:'exact',head:true}));if(r.error)throw new Error(r.error.message);return r.count||0};const [t,a,g,r]=await Promise.all([c(q=>q),c(q=>q.in('estagio',['engajado','qualificando','proposta','negociando'])),c(q=>q.eq('estagio','ganho')),sb.from('pd_prospect_conversas').select('id',{count:'exact',head:true}).in('status',['aguardando','aprovada']).eq('direcao','saida')]);const top=await pega(sb.from('pd_prospects').select('id,nome,nota,segmento,estagio').not('estagio','in','(ganho,perdido)').order('nota',{ascending:false,nullsFirst:false}).limit(3));return {t,a,g,r:r.count||0,top}},ver:d=>nums([[d.t,'contatos'],[d.a,'em conversa'],[d.r,'mensagens para aprovar'],[d.g,'ganhos']])+d.top.map(x=>lin('crmReg:'+x.id,X.badge(x.nome),x.nome,x.segmento||'',x.nota?'nota '+x.nota:'')).join('')},
  wallet:{n:'Wallet · empresa no mês',i:'Wallet',d:'Entrou, saiu e o que falta',adm:1,abre:'pick:wallet',le:()=>pega(sb.from('fin_lancamentos').select('sentido,valor,pago,dia,descricao').eq('ambiente','empresa').eq('mes',X.M.date(0).slice(0,7)+'-01')),ver:l=>{const s=(k,p)=>l.filter(x=>x.sentido===k&&(p==null||!!x.pago===p)).reduce((a,x)=>a+Number(x.valor||0),0),f=l.filter(x=>x.sentido==='entrada'&&!x.pago).sort((a,b)=>(a.dia||99)-(b.dia||99));return nums([[reais(s('entrada',true)),'já entrou'],[reais(s('entrada',false)),'falta entrar'],[reais(s('saida',false)),'falta pagar']])+f.slice(0,3).map(x=>lin('pick:wallet',X.badge(x.descricao),x.descricao,x.dia?'dia '+x.dia:'sem dia',reais(x.valor))).join('')}},
  seo:{n:'SEO dos sites',i:'Seo',d:'Última nota de cada site',abre:'pick:seo',le:()=>pega(sb.from('pd_seo_auditorias').select('client_id,nota,criado_em').order('criado_em',{ascending:false}).limit(200)),ver:l=>{const v={};l.forEach(x=>v[x.client_id]??=x);const o=Object.values(v).sort((a,b)=>a.nota-b.nota);return o.length?o.slice(0,5).map(x=>lin('pick:seo',X.badge(cliNome(x.client_id)),cliNome(x.client_id)||'Site','auditado em '+dt(x.criado_em),x.nota+' de 100')).join(''):nada('Nenhum site auditado ainda.')}},
  escola:{n:'Escola Agêntica',i:'BookOpen',d:'Aulas, provas e médias das IAs',abre:'school',ver:()=>{const K=X.K,d=K.salas.map((a,i)=>[a,i]).filter(x=>x[0].estado==='decisao');return nums([[d.length,'para validar'],[K.salas.filter(a=>a.estado==='correcao').length,'na correção'],[K.salas.filter(a=>a.estado==='aula').length,'em aula']])+d.slice(0,3).map(([a,i])=>{const c=X.catum(a.ia);return lin('aula:'+i,X.avatar(c.name),c.full_name,PDEscola.curso(a.curso).nome,String(a.nota??''))}).join('')}},
  mural:{n:'Mural da equipe',i:'Mural',d:'Os últimos recados',abre:'pick:mural',le:()=>PDReal.mural(),ver:l=>l.map(p=>lin('pick:mural',X.avatar(p.profiles?.name||'Equipe'),(p.body||'Imagem').replace(/[\p{Extended_Pictographic}\uFE0F]\s*/gu,'').slice(0,80),p.profiles?.name||'Equipe',dt(p.created_at))).join('')||nada('Nenhum recado.')},
  materiais:{n:'Saída de materiais',i:'Paperclip',d:'Últimos lotes enviados para aprovação',abre:'review',le:()=>pega(sb.from('approval_sets').select('id,title,task_id,client_id,created_at,interno,status').neq('status','cancelado').order('created_at',{ascending:false}).limit(5)),ver:l=>l.map(x=>lin(x.task_id&&X.s().work.some(t=>t.id===x.task_id)?'lote:'+x.task_id:'loteId:'+x.id,X.badge(cliNome(x.client_id)),x.title||'Lote',cliNome(x.client_id)+(x.interno?' · revisão interna':''),dt(x.created_at))).join('')||nada('Nenhum lote ainda.')},
  qr:{n:'QR Codes mais lidos',i:'Qr',d:'Leituras dos códigos dinâmicos',abre:'pick:qr',le:()=>pega(sb.from('qr_codigos').select('id,nome,client_id,cliente,leituras').eq('status','ativo').order('leituras',{ascending:false}).limit(4)),ver:l=>l.map(x=>lin('pick:qr',X.badge(cliNome(x.client_id)||x.cliente||x.nome),x.nome,cliNome(x.client_id)||x.cliente||'',plural(x.leituras||0,'leitura','leituras'))).join('')||nada('Nenhum QR ativo.')},
  carga:{n:'Carga da equipe',i:'Users',d:'Quanto cada pessoa tem na mão',abre:'equipe',ver:()=>barras(X.s().work.filter(t=>t.lane!=='ENTREGUE'),t=>t.owner,'quem')},
  porcliente:{n:'Trabalho por cliente',i:'BriefcaseBusiness',d:'Onde estão as tarefas abertas',abre:'customers',ver:()=>barras(X.s().work.filter(t=>t.lane!=='ENTREGUE'),t=>t.client,'cli')},
  termometro:{n:'Termômetro',i:'Reports',d:'Tarefas abertas por etapa',abre:'pick:reports',ver:()=>{const w=X.s().work.filter(t=>t.lane!=='ENTREGUE'),mx=Math.max(1,...X.lanes.map(l=>w.filter(t=>X.stage(t)[0]===l[0]).length));return X.lanes.slice(0,6).map(l=>{const n=w.filter(t=>X.stage(t)[0]===l[0]).length;return btn('verEtapa:'+l[0],'<span>'+l[1]+'</span><i><b style="width:'+n/mx*100+'%;background:'+l[2]+'"></b></i><em>'+n+'</em>','barC')}).join('')}},
  saude:{n:'Saúde da plataforma',i:'Health',d:'Publicação, zap e relógios',adm:1,abre:'health',le:async()=>{const {data,error}=await sb.rpc('pd_saude');if(error)throw new Error(error.message);return data},ver:d=>{const p=d.publicacao||{},st=p.por_status||{},b=(d.batimentos||[]).filter(x=>Date.now()-Date.parse(x.ultima_em)>864e5).length;return nums([[p.vencidos_sem_publicar||0,'publicações atrasadas'],[st.falhou||st.erro||0,'falhas de publicação'],[b,'relógios parados há 1 dia']])+(p.ultimo_erro?.erro?'<p class="notaC">Último erro, '+dt(p.ultimo_erro.quando)+': '+h(p.ultimo_erro.erro.slice(0,110))+'</p>':'')}},
  catum:{n:'Notícias de Catum',i:'Orbit',d:'A manchete do dia no diário',abre:'jornal',ver:()=>X.materia('gigi','grande curta')},
  zap:{n:'Zap da Pontodot',i:'Zap',d:'Últimas mensagens que chegaram',adm:1,abre:'pick:zap',le:()=>pega(sb.from('pd_avisos_log').select('id,quem,para,corpo,criado_em').eq('direcao','entrada').is('apagado_em',null).order('criado_em',{ascending:false}).limit(4)),ver:l=>l.map(x=>lin('pick:zap',X.badge(x.quem||'Zap'),(x.corpo||'Mídia').slice(0,70),x.quem||'',dt(x.criado_em)+' '+hr(x.criado_em))).join('')||nada('Nenhuma mensagem nova.')},
 };
 const nada=t=>'<p class="notaC">'+t+'</p>';
 function barras(w,de,k){const l={};w.forEach(t=>{const n=de(t);(l[n]??=[0,0])[0]++;if(X.atrasada(t))l[n][1]++});const o=Object.entries(l).sort((a,b)=>b[1][0]-a[1][0]).slice(0,6),mx=o[0]?.[1][0]||1;return o.map(([n,[q,a]])=>btn('verSo:'+k+','+n,(k==='quem'?X.avatar(n):X.badge(n))+'<span>'+h(k==='quem'?n.split(' ')[0]:n)+'</span><i><b style="width:'+q/mx*100+'%"></b></i><em>'+q+(a?'<small>'+a+' atrasada'+(a>1?'s':'')+'</small>':'')+'</em>','barC')).join('')}
 // Cada perfil guarda seu arranjo. Mudar de perfil não eleva permissões.
 const secao=()=>PDArranjo.current(X.s());
 const comum=['aprov','catum','escola','mural'];
 const porPerfil={
  Designer:[],Redator:[], 'Social media':['social','semana','materiais'],
  Atendimento:['semana','materiais','porcliente','zap'],
  'Tráfego':['campanhas','leads','seo'], Vendas:['crm','leads','zap'],
  Gestor:['semana','carga','porcliente','materiais','termometro','campanhas','wallet','saude'],
  Geral:['semana','porcliente']
 };
 const padrao=()=>['aprov',...({'Social media':['social'],Atendimento:['semana'],'Tráfego':['campanhas'],Vendas:['crm','leads'],Gestor:['semana','carga']})[secao()]||[]].filter(pode);
 const acesso={crm:'dig',leads:'leads',social:'publicar',campanhas:'campaign',seo:'seo',wallet:'wallet',qr:'qr',zap:'zap',termometro:'reports'};
 const pode=id=>!!CAIXAS[id]&&(comum.includes(id)||porPerfil[secao()]?.includes(id))&&(!CAIXAS[id].adm||X.ADMIN)&&(!acesso[id]||PDArranjo.allowed(X.s(),PDSidebar.byId(acesso[id])));
 const graficos={pnAbertas:'Tarefas abertas',pnAtrasadas:'Tarefas atrasadas',pnSemana:'Vencem em 7 dias',pnAprov:'Em aprovações',pnRosca:'Onde está o trabalho',pnDias:'Próximas entregas',pnCarga:'Distribuição do trabalho'};
 const inicial=()=>({vis:[{id:'v1',nome:'Minhas tarefas',f:{...VAZIO(),quem:['@eu'],ordem:'importa'}}],caixas:padrao(),escopo:'eu',ocultos:[]});
 function cfg(){
  const s=X.s(),p=secao();
  if(!s.home?.perfil){
   const leg=s.home;s.home={...inicial(),...leg,perfil:p,escopo:'eu'};
   if(!Array.isArray(s.home.vis)||!s.home.vis.length)s.home.vis=inicial().vis;
   if(!Array.isArray(s.home.caixas))s.home.caixas=padrao();
  }
  if(s.home.perfil!==p){
   const mapa=s.homePorPerfil??={};mapa[s.home.perfil]=s.home;s.home=mapa[p]||{...inicial(),perfil:p};delete mapa[p];
  }
  return s.home;
 }
 function trocaPerfil(){caixaDados={};cfg()}
 const tirar=(k,n)=>btn('escondeH:'+k,'<span aria-hidden="true">×</span>','saiH','Fechar '+n);
 const nomeBloco=k=>graficos[k]||CAIXAS[k]?.n||cfg().vis.find(x=>x.id===k)?.nome||(k==='painel'?'Panorama':'');
 function confirma(k){
  const n=nomeBloco(k);if(!n)return;
  X.modal('Ocultar esta caixa?',X.page('<p class="copy">“'+h(n)+'” sai apenas da sua Home de '+h(secao())+'. Para trazer de volta, abra Início → Caixas.</p><div class="buttons">'+btn('escondeOk:'+k,'Ocultar','primary')+btn('voltar','Cancelar','quiet')+'</div>'));
 }
 function mostrar(k,ocultar){
  const c=cfg();
  if(k==='painel')c.semPainel=ocultar;
  else if(graficos[k]){const a=new Set(c.ocultos||[]);ocultar?a.add(k):a.delete(k);c.ocultos=[...a];if(!ocultar)c.semPainel=false}
  else if(pode(k))c.caixas=ocultar?c.caixas.filter(v=>v!==k):[...new Set([...c.caixas,k])];
  else{const v=c.vis.find(v=>v.id===k);if(v)v.oculto=ocultar}
  grava();X.repinta();
 }
 async function busca(id,forca){
  const c=CAIXAS[id],banco=caixaDados;if(!pode(id)||!c?.le)return;const d=caixaDados[id];if(d?.indo||!forca&&d&&Date.now()-d.em<180000)return;
  caixaDados[id]={...d,indo:1};
  try{banco[id]={v:await c.le(),em:Date.now()}}catch(e){banco[id]={erro:/dormente|travada/i.test(e.message)?'Travado nesta cópia.':'Não consegui ler agora.',em:Date.now()}}
  if(banco!==caixaDados||!pode(id))return;
  document.querySelectorAll('[data-caixa="'+id+'"]').forEach(n=>n.innerHTML=corpo(id));
 }
 function corpo(id){const c=CAIXAS[id],d=caixaDados[id];try{if(!c.le)return c.ver();if(d?.v!==undefined)return c.ver(d.v);return nada(d?.erro||'Buscando…')}catch(e){console.warn('[caixa '+id+']',e);return nada('Não consegui montar este resumo.')}}
 const caixa=(id)=>{const c=CAIXAS[id];return '<section class="cxH" data-id="'+id+'"><header><span class="icoH">'+ic(c.i)+'</span><div><h2>'+c.n+'</h2><small>'+c.d+'</small></div>'+btn(c.abre,'Abrir'+ic('ChevronRight'),'abreH')+tirar(id,c.n)+'</header><div class="corpoH" data-caixa="'+id+'">'+corpo(id)+'</div></section>'};
 function visual(v,i,l){
  const t=aplica(v.f),q=v.max||(i||X.sm.matches?5:8),r=resumo(v.f);
  return '<section class="cxH visH" data-vis="'+v.id+'"><header><span class="icoH">'+ic('ListChecks')+'</span><div><h2>Tarefas</h2><small>'+h(v.nome)+' · '+plural(t.length,'tarefa','tarefas')+'</small></div>'+btn('visAbre:'+v.id,'Abrir em Trabalhos'+ic('ChevronRight'),'abreH')+tirar(v.id,v.nome)+'</header>'+
   '<div class="barraF">'+btn('visFiltro:'+v.id,ic('Settings2')+'Filtrar ou pedir à IA','filtraH')+r.map(([k,val,n])=>btn('visTira:'+v.id+','+k+','+val,h(n)+'<i aria-hidden="true">×</i>','chipT','Tirar '+n)).join('')+'</div>'+
   '<div class="stack">'+(t.slice(0,q).map(x=>X.row(x,X.quando(x)+(x.due&&!['Vence hoje'].includes(X.quando(x))?' · '+X.day(x.due).slice(0,5):''))).join('')||X.blank('Nenhuma tarefa com esse filtro.'))+'</div>'+(t.length>q?btn('visMais:'+v.id,'Mostrar mais '+Math.min(12,t.length-q),'maisH'):'')+'</section>';
 }
 const turno=()=>{const hora=new Date().getHours();return hora<5?'Ainda por aqui':hora<9?'Bom dia':hora<12?'Vamos começar':hora<14?'Boa tarde':hora<18?'Vamos por partes':hora<22?'Boa noite':'Fechamos o dia'};
 function fala(){
  const comIA=!!PDReal.jeitos()[PDReal.eu().id]?.personagem,n=X.ME.split(' ')[0],t=turno();
  const frase=h(t)+', <em>'+h(n)+'</em>'+(['Ainda por aqui','Vamos começar','Fechamos o dia'].includes(t)?'?':'.');
  return '<h1 id="falaInicial">“'+frase+'”</h1>'+
   (comIA?btn('falar',X.avatar(X.minhaIA().name)+'<span>Pede pro '+h(X.myName())+'</span>','falaH'):'<p>Como quer começar?</p>');
 }
 function atualizaFala(){const d=X.$('falaDaIA');if(d&&!document.hidden)d.innerHTML=fala()}
 function pagina(){
  const c=cfg(),data=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}),l=c.caixas.filter(pode),v=c.vis.filter(v=>!v.oculto);
  l.forEach(id=>busca(id));
  const imagem=faixaArtePorTitulo(secao())||PDArranjo.cover(X.s());
  // quem ainda não tem trabalho nenhum vê o que pode começar, em vez de gráficos zerados
  const novato=!X.ADMIN&&c.escopo!=='equipe'&&!X.s().work.some(t=>t.owner===X.ME);
  const comeco=novato?'<section class="comecoH"><h2>O que você quer fazer agora?</h2><div class="acoesH">'+[['qr','Qr','Criar QR Code'],['arquivos','FolderClosed','Visualizar arquivo']].filter(([id])=>PDArranjo.allowed(X.s(),PDSidebar.byId(id))).map(([id,i,t])=>btn('pick:'+id,ic(i)+t,'claro')).join('')+(X.temPermissao('tarefa.criar')?btn('new',ic('Plus')+'Criar tarefa','preto'):'')+'</div></section>':'';
  const itens=v.map((v,i)=>visual(v,i,c.vis.length)).join(''),principal=v.length&&!novato?itens:'';
  return X.page('<div class="heroH"><div class="heroT"><p>'+data[0].toUpperCase()+data.slice(1)+'</p><div id="falaDaIA">'+fala()+'</div>'+
    (novato?'':'<div class="acoesH">'+(X.temPermissao('tarefa.criar')?btn('new',ic('Plus')+'Nova tarefa','preto'):'')+btn('visNovo',ic('ListChecks')+'Novo visualizador','claro')+btn('caixasEscolhe',ic('LayoutGrid')+'Caixas','claro','Escolher caixas')+'</div>')+'</div>'+
    '<div class="heroA"><img src="'+h(imagem)+'" alt=""></div></div>'+
   comeco+(c.semPainel||novato?'':P.pagina())+
   (novato?'':principal||l.length?'<div class="gradeH'+(!principal||!l.length?' cheiaH':'')+'">'+(principal?'<div class="colV">'+principal+l.filter((x,i)=>i%3===2).map(caixa).join('')+'</div>':'')+(l.length?'<div class="colC">'+l.filter((x,i)=>!principal||i%3!==2).map(caixa).join('')+'</div>':'')+'</div>':btn('caixasEscolhe','Escolher caixas para a Home','quiet')));
 }
 function escolhe(){
  const c=cfg(),on=c.caixas.filter(pode),off=Object.keys(CAIXAS).filter(id=>pode(id)&&!on.includes(id));
  const li=(id,i)=>'<div class="escH">'+btn('caixaLiga:'+id,'<i class="tcBox'+(i>=0?' ok':'')+'">'+(i>=0?ic('Check'):'')+'</i><span class="icoH">'+ic(CAIXAS[id].i)+'</span><span><b>'+CAIXAS[id].n+'</b><small>'+CAIXAS[id].d+'</small></span>','','')+(i>=0?btn('caixaSobe:'+id,ic('ChevronDown'),'mini sobeH','Subir '+CAIXAS[id].n):'')+'</div>';
  const controles=Object.keys(graficos).concat(c.vis.map(v=>v.id)).map(k=>{
   const ativo=graficos[k]?!c.semPainel&&!c.ocultos?.includes(k):!c.vis.find(v=>v.id===k)?.oculto;
   return '<div class="escH">'+btn('mostraH:'+k,'<i class="tcBox'+(ativo?' ok':'')+'">'+(ativo?ic('Check'):'')+'</i><span>'+h(nomeBloco(k))+'</span>')+'</div>';
  }).join('');
  X.modal('Caixas da home','<div class="page"><p class="copy">Marque o que aparece na sua home. A ordem daqui é a ordem de lá.</p><div class="escH">'+btn('painelLiga','<i class="tcBox'+(c.semPainel?'':' ok')+'">'+(c.semPainel?'':ic('Check'))+'</i><span class="icoH">'+ic('Reports')+'</span><span><b>Panorama</b><small>Gráficos das tarefas no alto da home</small></span>','','')+'</div>'+controles+'<h3>Na sua home</h3>'+(on.map(li).join('')||nada('Nenhuma caixa.'))+(off.length?'<h3>Disponíveis</h3>'+off.map(id=>li(id,-1)).join(''):'')+btn('caixasPadrao','Voltar ao padrão','quiet')+'</div>');
 }
 const grava=()=>X.save();
 function comando(cmd,id){
  const c=cfg(),v=c.vis.find(x=>x.id===String(id||'').split(',')[0]);
  switch(cmd){
   case 'escondeH':confirma(id);return true;
   case 'escondeOk':X.voltar();mostrar(id,true);if(X.$('folha').open&&X.$('modalTitle').textContent==='Caixas da home')escolhe();X.toast('Caixa oculta. Para reativar, abra Início → Caixas.');return true;
   case 'mostraH':{const ok=graficos[id]?!c.semPainel&&!c.ocultos?.includes(id):!v?.oculto;if(ok)confirma(id);else{mostrar(id,false);escolhe()}return true}
   case 'visFiltro':if(v)abreFiltro(v.f,(f,n)=>{v.f=f;if(n)v.nome=n;grava();X.repinta()},{nomear:1,nome:v.nome,titulo:'Filtrar · '+v.nome,remover:c.vis.length>1?()=>comando('visFora',v.id):null});return true;
   case 'visNovo':abreFiltro({},(f,n)=>{c.vis.push({id:'v'+Date.now().toString(36),nome:n||frase(f).slice(0,40),f});grava();X.go('home');X.toast('Visualizador criado na sua home.')},{nomear:1,titulo:'Novo visualizador',ok:'Criar'});return true;
   case 'visTira':{const [,k,...r]=id.split(','),val=r.join(',');if(k==='txt')v.f.txt='';else v.f[k]=v.f[k].filter(x=>x!==val);grava();X.repinta();return true}
   case 'visFora':if(v)confirma(v.id);return true;
   case 'visMais':v.max=(v.max||(c.vis.indexOf(v)||X.sm.matches?5:8))+12;X.repinta();return true;
   case 'painelLiga':if(!c.semPainel)confirma('painel');else{mostrar('painel',false);escolhe()}return true;
   case 'painelLista':case 'painelGrupo':case 'painelEscopo':case 'diaAbre':return P.comando(cmd,id,VAZIO);
   case 'visAbre':X.verLista({...v.f},'group');return true;
   case 'verSo':{const [k,...r]=id.split(',');X.verLista({...VAZIO(),[k]:[r.join(',')]},'list');return true}
   case 'verEtapa':X.verLista({...VAZIO(),eta:[id]},'list');return true;
   case 'caixasEscolhe':escolhe();return true;
   case 'caixaLiga':if(c.caixas.includes(id))confirma(id);else{mostrar(id,false);escolhe()}return true;
   case 'caixaSobe':{const i=c.caixas.indexOf(id);if(i>0)[c.caixas[i-1],c.caixas[i]]=[c.caixas[i],c.caixas[i-1]];grava();X.repinta();escolhe();return true}
   case 'caixasPadrao':c.caixas=padrao();c.semPainel=false;c.ocultos=[];c.vis.forEach(v=>v.oculto=false);grava();X.repinta();escolhe();return true;
   case 'caixaAbre':if(!pode(id))return true;busca(id);X.modal(CAIXAS[id].n,'<div class="page cxFolha"><div class="between"><p class="copy">'+CAIXAS[id].d+'</p>'+btn(CAIXAS[id].abre,'Abrir'+ic('ChevronRight'),'primary')+'</div><div class="corpoH" data-caixa="'+id+'">'+corpo(id)+'</div></div>');return true;
   case 'loteId':X.tela('Aprovação','aprovacao.html?set='+encodeURIComponent(id));return true;
  }
  return false;
 }
 /* pedido escrito → tarefas, sem IA (a faixa de conversa usa quando ela não pode executar) */
 function tenta(t){const {f,achou}=leLocal(t);if(!achou)return null;return {f,n:aplica(f).length,frase:frase(f)}}
 const api={pagina,atualizaFala,trocaPerfil,comando,abreFiltro,bate,ordena,frase,temFiltro,resumo,VAZIO,ligaPop,tenta};
 return {criar};
})();
