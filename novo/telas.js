/* Telas que eram lista comprida ou tela antiga: calendário, equipe, termômetro e campanhas. Tudo abre no main. */
const PDTelas=(()=>{
 const criar=X=>{
  const h=X.html,ic=X.ic,btn=X.btn,sb=PDReal.sb();
  const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const data=s=>new Date(s+'T12:00:00'),hm=d=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  const plural=(n,a,b)=>n+' '+(n===1?a:b);
  const cliente=n=>PDReal.clientes().find(c=>c.name===n),cliNome=id=>PDReal.clientes().find(c=>c.id===id)?.name||'Pontodot';
  const cor=n=>/^#[0-9a-f]{3,8}$/i.test(cliente(n)?.color||'')?cliente(n).color:'#8a8a90';
  const abertas=()=>X.s().work.filter(t=>t.lane!=='ENTREGUE');
  const nums=l=>'<div class="numC">'+l.map(([n,t,c])=>'<div'+(c?' class="'+c+'"':'')+'><b>'+n+'</b><small>'+t+'</small></div>').join('')+'</div>';
  const chips=(cmd,opc,on)=>'<div class="chipsT">'+opc.map(([k,n])=>btn(cmd+':'+k,n,on===k?'chipF on':'chipF')).join('')+'</div>';
  const barras=(linhas,mx)=>linhas.map(([cmd,img,nome,n,a])=>btn(cmd||'nada',(img||'')+'<span>'+h(nome)+'</span><i><b style="width:'+Math.round(n/(mx||1)*100)+'%"></b></i><em>'+n+(a?' <small>'+plural(a,'atrasada','atrasadas')+'</small>':'')+'</em>','barC'+(img?'':' semImg'))).join('')||'<p class="notaC">Nada no período.</p>';

  /* ---------- calendário ---------- */
  let mes=iso(new Date()).slice(0,7),dia=iso(new Date()),extras={},ligada=false;
  const CAM=[['int','Entregas'],['cli','Ao cliente'],['pub','Publicações'],['ag','Reuniões']];
  const camadas=()=>({int:1,cli:1,pub:1,ag:1,...X.s().calCam});
  function intervalo(){const p=data(mes+'-01'),a=new Date(p);a.setDate(1-((p.getDay()+6)%7));const b=data(iso(new Date(p.getFullYear(),p.getMonth()+1,0)));b.setDate(b.getDate()+(6-((b.getDay()+6)%7)));return [a,b]}
  function busca(){
   const [a,b]=intervalo(),k=mes;if(extras[k]&&Date.now()-extras[k].em<180000)return;
   const x=extras[k]={pub:[],ag:[],...extras[k],em:Date.now()};
   Promise.allSettled([
    sb.from('scheduled_posts').select('id,scheduled_at,caption,client_id').gte('scheduled_at',iso(a)+'T00:00:00-03:00').lte('scheduled_at',iso(b)+'T23:59:59-03:00'),
    PDReal.php('pd-agenda.php',{acao:'eventos',de:iso(a),ate:iso(b)})]).then(([p,g])=>{
     if(p.status==='fulfilled'&&!p.value.error)x.pub=p.value.data||[];
     if(g.status==='fulfilled'){x.ag=g.value.eventos||[];ligada=!!g.value.ligada;x.erro=g.value.erro||''}else x.erro='Não consegui ler o Google Agenda agora.';
     if(document.querySelector('.calT'))X.repinta();
    });
  }
  function itens(tarefas,op){
   const d={},add=(k,o)=>(d[k]??=[]).push(o),c=camadas(),x=op.restrito?{}:extras[mes]||{};
   for(const t of tarefas){const fim=t.lane==='ENTREGUE',[nivel,urg]=op.urgencia(t),base={cmd:op.cmd(t),t:t.title,cor:cor(t.client),fim,nivel,urg};
    if(op.revisao){if(t.dueCli||t.due)add(t.dueCli||t.due,{...base,s:t.client+' · '+t.owner});continue}
    if(c.int&&t.due)add(t.due,{...base,s:t.client+' · '+t.owner,atr:X.atrasada(t)});
    if(c.cli&&t.dueCli&&t.dueCli!==t.due)add(t.dueCli,{...base,s:'Entrega ao cliente · '+t.client,tipo:'cli'});
   }
   if(c.pub)for(const p of x.pub||[]){const q=new Date(p.scheduled_at);add(iso(q),{cmd:'pick:publicar',t:(p.caption||'Publicação').slice(0,90),s:'Publicação · '+cliNome(p.client_id),hora:hm(q),cor:cor(cliNome(p.client_id)),tipo:'pub'})}
   if(c.ag)for(const e of x.ag||[])add(e.dia,{link:/^https:\/\//.test(e.meet||'')?e.meet:'',t:e.titulo||'Reunião',s:(e.meet?'Entrar na reunião':e.local||'Agenda'),hora:e.hora||'',cor:'#1a73e8',tipo:'ag'});
   for(const k in d)d[k].sort((a,b)=>(a.hora||'99').localeCompare(b.hora||'99'));
   return d;
  }
  const corpoItem=(i,largo)=>'<i style="background:'+i.cor+'"></i><span>'+(i.hora?'<time>'+i.hora+'</time> ':'')+h(i.t)+(largo?'<small>'+h([i.s,i.urg].filter(Boolean).join(' · '))+'</small>':'')+'</span>';
  const item=(i,largo)=>{const cls='calI'+(i.nivel?' jobCor '+i.nivel:'')+(i.tipo?' '+i.tipo:'')+(i.fim?' fim':'')+(i.atr?' atr':'')+(largo?' largo':'');
   return i.tipo==='ag'?(i.link?'<a class="'+cls+'" href="'+h(i.link)+'" target="_blank" rel="noopener">'+corpoItem(i,largo)+'</a>':'<div class="'+cls+'">'+corpoItem(i,largo)+'</div>'):btn(i.cmd,corpoItem(i,largo),cls,[i.t,i.s,i.urg].filter(Boolean).join(' · '))};
  function calendario(tarefas,op){
   if(!op.restrito)busca();
   const d=itens(tarefas,op),[a,b]=intervalo(),hoje=iso(new Date()),cel=X.sm.matches,c=camadas();
   let cells='';
   for(const x=new Date(a);x<=b;x.setDate(x.getDate()+1)){
    const k=iso(x),l=d[k]||[],cls='calC'+(k.slice(0,7)!==mes?' fora':'')+(k===hoje?' hoje':'')+(k===dia?' sel':'')+(x.getDay()%6?'':' fds');
    cells+=cel?btn('calDia:'+k,'<b>'+x.getDate()+'</b><span>'+l.slice(0,3).map(i=>'<i style="background:'+i.cor+'"></i>').join('')+'</span>'+(l.length>3?'<em>'+l.length+'</em>':''),cls,x.toLocaleDateString('pt-BR')+' · '+plural(l.length,'item','itens'))
     :'<div class="'+cls+'">'+btn('calDia:'+k,String(x.getDate()),'calN','Ver o dia '+x.getDate())+l.slice(0,4).map(i=>item(i)).join('')+(l.length>4?btn('calDia:'+k,'mais '+(l.length-4),'calMais'):'')+'</div>';
   }
   const nome=data(mes+'-01').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}),ld=d[dia]||[];
   const semData=tarefas.filter(t=>!t.due&&!t.dueCli);
   const semPrazo=semData.length?'<details class="calSemData"><summary>'+plural(semData.length,'item sem prazo','itens sem prazo')+'</summary>'+semData.map(t=>item({cmd:op.cmd(t),t:t.title,s:t.client+' · '+t.owner,nivel:op.urgencia(t)[0],urg:op.urgencia(t)[1],cor:cor(t.client)},true)).join('')+'</details>':'';
   return '<div class="calT"><div class="calTopo"><h2>'+nome[0].toUpperCase()+nome.slice(1)+'</h2>'+btn('calMes:-1',ic('ChevronRight'),'calSeta ant','Mês anterior')+btn('calHoje','Hoje','chipF')+btn('calMes:1',ic('ChevronRight'),'calSeta','Próximo mês')+
    (op.revisao?'':'<div class="calCam">'+CAM.filter(([k])=>!op.restrito||k==='int'||k==='cli').map(([k,n])=>btn('calCam:'+k,n,c[k]?'chipF on':'chipF')).join('')+(op.restrito?'':btn('agenda',ic('CalendarDays')+(ligada?'Google Agenda':'Conectar Google Agenda'),'chipF'))+'</div>')+'</div>'+
    (!op.restrito&&extras[mes]?.erro?'<p class="notaC">'+h(extras[mes].erro)+'</p>':'')+
    '<div class="calG'+(cel?' cel':'')+'">'+['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(n=>'<div class="calS">'+n+'</div>').join('')+cells+'</div>'+
    '<section class="calDiaL" id="calDiaL"><div class="between"><h3>'+data(dia).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+'</h3>'+(op.revisao?'':btn('calNova:'+dia,ic('Plus')+'Tarefa neste dia','chipF'))+'</div>'+
    (ld.map(i=>item(i,true)).join('')||'<p class="notaC">Nada marcado neste dia.</p>')+'</section>'+semPrazo+'</div>';
  }
  const muda=n=>{const p=data(mes+'-01');p.setMonth(p.getMonth()+n);mes=iso(p).slice(0,7);dia=mes===iso(new Date()).slice(0,7)?iso(new Date()):mes+'-01';X.repinta()};
  function agenda(){
   X.modal('Google Agenda','<div class="page"><p class="copy">No Google Agenda (pelo computador): engrenagem, Configurações, clique na sua agenda, "Integrar agenda". Copie o <b>Endereço secreto no formato iCal</b> e cole aqui. Ele fica guardado só no servidor, para você.</p>'+
    '<form class="fields" data-agenda><label>Endereço iCal<input name="url" type="url" autocomplete="off" required placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"></label><button class="primary">'+(ligada?'Trocar':'Conectar')+'</button></form>'+(ligada?'<p>'+btn('agendaTira','Desconectar','quiet')+'</p>':'')+'</div>');
  }
  async function agendaGrava(url){
   try{await PDReal.php('pd-agenda.php',url?{acao:'salvar',url}:{acao:'remover'});extras={};ligada=!!url;X.toast(url?'Agenda conectada.':'Agenda desconectada.');X.fecha()}catch(e){X.toast(e.message)}
  }
  document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('[data-agenda]'))return;e.preventDefault();e.stopPropagation();agendaGrava(f.url.value.trim())},true);
  let tx=null,ty=0;
  document.addEventListener('touchstart',e=>{tx=e.target.closest('.calG')?e.touches[0].clientX:null;ty=e.touches[0].clientY},{passive:true});
  document.addEventListener('touchend',e=>{if(tx===null)return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;tx=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)muda(dx<0?1:-1)},{passive:true});
  document.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key)||!document.querySelector('.calT')||e.target.closest('input,textarea,select,dialog'))return;muda(e.key==='ArrowLeft'?-1:1)});

  /* ---------- equipe ---------- */
  const perfil=n=>PDReal.perfis().find(p=>p.name===n)||{};
  const funcao=n=>{const p=perfil(n);if(PDReal.ehIA(n))return 'Inteligência artificial';const f=Array.isArray(p.funcoes)?p.funcoes.map(x=>String(x).replace(/_/g,' ')).join(', '):'';return f?f[0].toUpperCase()+f.slice(1):p.role==='admin'?'Gestão':'Equipe'};
  const conta=n=>{const l=abertas().filter(t=>t.owner===n);return {l,atr:l.filter(X.atrasada).length,and:l.filter(t=>t.lane==='EM ANDAMENTO').length}};
  function equipe(){
   const time=X.M.team.map((n,i)=>({n,i,...conta(n)})),max=Math.max(1,...time.map(p=>p.l.length));
   const card=p=>btn('pessoa:'+p.i,X.avatar(p.n,'big')+'<b>'+h(p.n)+'</b><small>'+h(funcao(p.n))+'</small>'+nums([[p.l.length,'abertas'],[p.and,'fazendo'],[p.atr,'atrasadas',p.atr?'alerta':'']])+'<i class="cargaT"><b style="width:'+Math.round(p.l.length/max*100)+'%"></b></i>','pesC');
   const grupo=(t,l)=>l.length?'<h3>'+t+'</h3><div class="pesG">'+l.map(card).join('')+'</div>':'';
   X.modal('Equipe','<div class="page telaT">'+grupo('Pessoas',time.filter(p=>!PDReal.ehIA(p.n)).sort((a,b)=>b.l.length-a.l.length))+grupo('IAs da equipe',time.filter(p=>PDReal.ehIA(p.n)).sort((a,b)=>b.l.length-a.l.length))+'</div>');
  }
  const cartao=t=>btn('open:'+t.id,'<span class="ct">'+X.badge(t.client)+'<small>'+h(t.client)+'</small></span><b>'+h(t.title)+'</b><span class="cp">'+h(t.product)+'<em'+(X.atrasada(t)?' class="alerta"':'')+'>'+h(t.due?X.day(t.due).slice(0,5):'sem prazo')+'</em></span>','carT');
  function pessoa(i){
   const n=X.M.team[i];if(!n)return;const {l,atr,and}=conta(n),ord=a=>[...a].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
   const feitas=X.s().work.filter(t=>t.owner===n&&t.lane==='ENTREGUE').length;
   const grupos=[['Atrasadas',l.filter(X.atrasada)],...X.lanes.filter(x=>x[0]!=='ENTREGUE').map(x=>[x[1],l.filter(t=>!X.atrasada(t)&&X.stage(t)[0]===x[0])])];
   X.modal(n,'<div class="page telaT"><div class="pesTopo">'+X.avatar(n,'big')+'<div><h2>'+h(n)+'</h2><p>'+h(funcao(n))+'</p></div><div class="pesAc">'+btn('daEquipe:'+i,ic('Columns3')+'Ver no Funil','chipF')+btn('novaPara:'+i,ic('Plus')+'Nova tarefa','chipF on')+'</div></div>'+
    nums([[l.length,'abertas'],[and,'em andamento'],[atr,'atrasadas',atr?'alerta':''],[feitas,'entregues em 30 dias']])+
    (grupos.filter(g=>g[1].length).map(([t,g])=>'<h3>'+t+' <small>'+g.length+'</small></h3><div class="carG">'+ord(g).map(cartao).join('')+'</div>').join('')||'<p class="notaC">Nada aberto agora.</p>')+'</div>');
  }

  /* ---------- termômetro ---------- */
  let per='30',entregas={};
  const PER=[['7','7 dias'],['30','30 dias'],['90','90 dias']];
  async function buscaEntregas(){
   const k=per;if(entregas[k]&&Date.now()-entregas[k].em<180000)return;entregas[k]={...entregas[k],em:Date.now()};
   const desde=new Date(Date.now()-k*864e5).toISOString(),o=[];let cols='id,resp,date_int,created_at,updated_at,client_id,entregue_em';
   for(let i=0;i<8;i++){let r=await sb.from('tasks').select(cols).eq('status','ENTREGUE').gte('updated_at',desde).order('updated_at').order('id').range(i*500,i*500+499);if(r.error&&/entregue_em/.test(r.error.message)){cols=cols.replace(',entregue_em','');i--;continue}if(r.error){entregas[k].erro=r.error.message;break}o.push(...r.data);if(r.data.length<500)break}
   entregas[k].l=o;if(document.querySelector('dialog[open] .termT'))termometro();
  }
  function termometro(){
   buscaEntregas();
   const w=abertas(),e=entregas[per]?.l,atr=w.filter(X.atrasada);
   /* o dia certo da entrega só existe com entregue_em; sem ele, vale a última alteração e não se calcula prazo */
   const quando=t=>t.entregue_em||t.updated_at,certas=(e||[]).filter(t=>t.entregue_em),prazo=certas.filter(t=>t.date_int),noPrazo=prazo.filter(t=>iso(new Date(t.entregue_em))<=String(t.date_int).slice(0,10)).length;
   const dias=certas.length?Math.round(certas.reduce((a,t)=>a+Math.max(0,Date.parse(t.entregue_em)-Date.parse(t.created_at))/864e5,0)/certas.length):null;
   const agrupa=(l,de)=>{const o={};l.forEach(t=>{const n=de(t)||'Sem nome';(o[n]??=[0,0])[0]++;if(t.lane&&X.atrasada(t))o[n][1]++});return Object.entries(o).sort((a,b)=>b[1][0]-a[1][0])};
   const bloco=(t,l,img,cmd)=>{const mx=Math.max(1,...l.map(x=>x[1][0]));return '<section class="cxH"><header><div><h2>'+t+'</h2></div></header><div class="corpoH">'+barras(l.slice(0,10).map(([n,[q,a]])=>[cmd?cmd+n:'',img?img(n):'',n,q,a]),mx)+'</div></section>'};
   const semanas=Math.min(13,Math.ceil(per/7)),porSem=Array.from({length:semanas},(_,i)=>{const fim=Date.now()-i*7*864e5;return (e||[]).filter(t=>{const u=Date.parse(quando(t));return u<=fim&&u>fim-7*864e5}).length}).reverse(),mxS=Math.max(1,...porSem);
   X.modal('Termômetro','<div class="page telaT termT">'+chips('tmPer',PER,per)+
    nums([[w.length,'abertas agora'],[atr.length,'atrasadas agora',atr.length?'alerta':''],[e?e.length:'…','entregues no período'],...(prazo.length?[[Math.round(noPrazo/prazo.length*100)+'%','entregues no prazo']]:[]),...(dias!=null?[[dias,'dias da abertura à entrega']]:[])])+
    (e&&certas.length<e.length?'<p class="notaC">Entrega contada pela última alteração da tarefa: o dia exato ainda não é gravado.</p>':'')+
    '<section class="cxH"><header><div><h2>Entregas por semana</h2></div></header><div class="corpoH"><div class="barsC" style="grid-template-columns:repeat('+semanas+',minmax(0,1fr))">'+porSem.map((n,i)=>'<div class="'+(i===semanas-1?'hoje':'')+'"><b>'+(n||'')+'</b><i style="height:'+Math.round(6+n/mxS*90)+'px"></i></div>').join('')+'</div></div></section>'+
    '<div class="termG">'+
    bloco('Abertas por etapa',X.lanes.filter(l=>l[0]!=='ENTREGUE').map(l=>[l[1],[w.filter(t=>X.stage(t)[0]===l[0]).length,0]]))+
    bloco('Abertas por cliente',agrupa(w,t=>t.client),n=>X.badge(n),'doCliente:')+
    bloco('Abertas por pessoa',agrupa(w,t=>t.owner),n=>X.avatar(n))+
    bloco('Entregas por pessoa',agrupa((e||[]).map(t=>({n:PDReal.nomeDe(t.resp)})),t=>t.n),n=>X.avatar(n))+
    '</div><p class="notaC">Entrega contada pela data da última mudança da tarefa.</p></div>');
  }

  /* ---------- campanhas ---------- */
  let cp={periodo:'last_7d',resumo:{},contas:{},aberta:''};
  const CPP=[['today','Hoje'],['last_7d','7 dias'],['last_30d','30 dias'],['this_month','Este mês'],['last_month','Mês passado']];
  const reais=(n,m)=>n==null?'sem dado':Number(n).toLocaleString('pt-BR',{style:'currency',currency:m||'BRL',maximumFractionDigits:n>=1000?0:2});
  const milhar=n=>Number(n||0).toLocaleString('pt-BR');
  async function le(onde,k,corpo){
   const d=onde[k];if(d?.indo||d&&Date.now()-d.em<300000)return;onde[k]={...d,indo:1};
   try{onde[k]={v:await PDReal.php('meta-ads.php',corpo),em:Date.now()}}catch(e){onde[k]={v:d?.v,erro:e.message,em:Date.now()}}
   if(document.querySelector('dialog[open] .campT'))campanhas();
  }
  function campanhas(){
   const p=cp.periodo,topo=chips('cpPer',CPP,p),conta=cp.aberta;
   if(!conta){
    le(cp.resumo,p,{acao:'resumo',periodo:p});
    const d=cp.resumo[p],l=d?.v?.contas||[],ok=l.filter(c=>!c.erro),g=ok.reduce((a,c)=>a+(c.gasto||0),0),ld=ok.reduce((a,c)=>a+(c.leads||0),0);
    X.modal('Campanhas','<div class="page telaT campT">'+topo+(d?.v?nums([[reais(g),'investido'],[ld,'leads'],[ld?reais(g/ld):'sem leads','por lead'],[ok.filter(c=>c.gasto>0).length,'contas']])+
     '<div class="campG">'+l.map(c=>btn('cpConta:'+c.conta,'<span class="ct">'+X.badge(c.cliente||c.nome||'Conta')+'<span><b>'+h(c.cliente||c.nome||c.conta)+'</b><small>'+h(c.nome||'')+'</small></span></span>'+(c.erro?'<p class="notaC">'+h(c.erro)+'</p>':nums([[reais(c.gasto,c.moeda),'investido'],[c.leads||0,'leads'],[c.cpl!=null?reais(c.cpl,c.moeda):'–','por lead']])),'campC')).join('')+'</div>'
     :'<p class="notaC">'+h(d?.erro||'Buscando os números na Meta…')+'</p>')+'<p>'+btn('cpAntigo','Criar ou editar campanha','chipF')+'</p></div>');
    return;
   }
   const k=conta+'|'+p;le(cp.contas,k,{acao:'campanhas',conta,periodo:p});
   const d=cp.contas[k],info=(Object.values(cp.resumo).flatMap(x=>x.v?.contas||[])).find(c=>c.conta===conta)||{},l=d?.v?.campanhas||[];
   X.modal('Campanhas','<div class="page telaT campT"><div class="between">'+btn('cpConta:',ic('ChevronRight')+'Todas as contas','chipF volta')+btn('cpRel:'+conta,ic('Reports')+'Gerar relatório','chipF on')+'</div><h2>'+h(info.cliente||info.nome||conta)+'</h2>'+topo+
    (d?.v?(l.map(c=>'<div class="campL"><div><b>'+h(c.nome)+'</b><small>'+h(c.status==='ACTIVE'?'Ativa':c.status?'Pausada':'')+(c.orcamento_dia?' · '+reais(c.orcamento_dia,c.moeda)+' por dia':'')+'</small></div>'+nums([[reais(c.gasto,c.moeda),'investido'],[c.leads||0,'leads'],[c.cpl!=null?reais(c.cpl,c.moeda):'–','por lead'],[milhar(c.cliques),'cliques']])+'</div>').join('')||'<p class="notaC">Sem gasto no período.</p>')
     :'<p class="notaC">'+h(d?.erro||'Buscando as campanhas…')+'</p>')+'</div>');
  }

  function comando(cmd,id){
   switch(cmd){
    case 'calMes':muda(Number(id));return true;
    case 'calHoje':mes=iso(new Date()).slice(0,7);dia=iso(new Date());X.repinta();return true;
    case 'calDia':dia=id;if(dia.slice(0,7)!==mes)mes=dia.slice(0,7);X.repinta();requestAnimationFrame(()=>document.getElementById('calDiaL')?.scrollIntoView({block:'nearest',behavior:'smooth'}));return true;
    case 'calCam':{const s=X.s(),c=camadas();s.calCam={...c,[id]:c[id]?0:1};X.save();X.repinta();return true}
    case 'calNova':X.novaTarefa({due:id});return true;
    case 'agenda':agenda();return true;
    case 'agendaTira':agendaGrava('');return true;
    case 'equipe':case 'members':equipe();return true;
    case 'pessoa':pessoa(Number(id));return true;
    case 'novaPara':X.novaTarefa({owner:X.M.team[id]});return true;
    case 'termometro':termometro();return true;
    case 'tmPer':per=id;termometro();return true;
    case 'campanhas':cp.aberta='';campanhas();return true;
    case 'cpPer':cp.periodo=id;campanhas();return true;
    case 'cpConta':cp.aberta=id;campanhas();return true;
    case 'cpRel':X.tela('Relatório de campanhas','campanha-bi.html?conta='+encodeURIComponent(id)+'&periodo='+cp.periodo);return true;
    case 'cpAntigo':window.open('/index.html?classico=1&abrir=campanhas','_blank','noopener');X.toast('Criação e edição abrem em outra aba.');return true;
    case 'pick':if(id==='equipe'){equipe();return true}if(id==='reports'){if(!X.ADMIN){X.toast('Disponível para administradores.');return true}termometro();return true}if(id==='campaign'){campanhas();return true}if(id==='calendar'){X.verData();return true}return false;
   }
   return false;
  }
  return {comando,calendario};
 };
 return {criar};
})();
