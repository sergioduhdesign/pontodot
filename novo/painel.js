/* Painel da home em infográficos. Só conta o que está carregado: tarefas, etapa, prazo e quem cuida. */
const PDPainel=(X=>{
 const h=x=>X.html(x),btn=(...a)=>X.btn(...a);
 /* quatro grupos, na ordem da rosca; as cores passam no teste de daltonismo e a legenda traz nome e número */
 const GRUPOS=[['fazer','A fazer','#eda100',['BRIEFING']],['producao','Em produção','#2a78d6',['EM ANDAMENTO','ALTERAÇÃO']],['cliente','Com o cliente','#4a3aa7',['DELEGADA','ATENÇÃO']],['bucha','Bucha','#e34948',['BUCHA']]];
 const SEM=['dom','seg','ter','qua','qui','sex','sáb'];
 const escopo=()=>{const s=X.s();return s.home?.escopo||'eu'};
 const abertas=()=>X.s().work.filter(t=>t.lane!=='ENTREGUE'&&(escopo()==='equipe'||t.owner===X.ME));
 const na=(t,g)=>g[3].includes(X.stage(t)[0]);
 const pct=(n,t)=>t?Math.round(n/t*100):0;
 const plural=(n,a,b)=>n+' '+(n===1?a:b);
 const curto=d=>d.slice(8)+'/'+d.slice(5,7);
 const semana=d=>SEM[new Date(d+'T12:00').getDay()];
 const dias=n=>Array.from({length:n},(_,i)=>{const d=X.M.date(i);return {d,i}});
 const oculto=k=>X.s().home?.ocultos?.includes(k);
 const fechar=(k,t)=>btn('escondeH:'+k,'<span aria-hidden="true">×</span>','saiH','Fechar '+t);
 const cartao=(cls,titulo,sub,corpo)=>oculto(cls)?'':'<section class="pnC '+cls+'"><div class="pnH"><h2>'+titulo+'</h2><small>'+sub+'</small></div>'+fechar(cls,titulo)+corpo+'</section>';

 function numeros(w){
  const tot=w.length,atr=w.filter(X.atrasada),sem=w.filter(t=>t.due&&t.due>=X.M.date(0)&&t.due<=X.M.date(7));
  const em=k=>w.filter(t=>X.etapaRev(t)===k);
  const int=em('interna'),cli=em('cliente'),cor=em('alteracao'),ok=em('aprovadas');
  const k=(cmd,n,nome,desenho,nota,cls='')=>{
   const id=({'painelLista:':'pnAbertas','painelLista:atrasada':'pnAtrasadas','painelLista:semana':'pnSemana',revisoesDaHome:'pnAprov'})[cmd];
   return oculto(id)?'':'<div class="pnItem">'+fechar(id,nome)+btn(cmd,'<span class="pnN">'+n+'</span><span class="pnR">'+nome+'</span>'+desenho+'<small>'+nota+'</small>','pnK '+cls)+'</div>';
  };
  const d8=dias(8).map(x=>sem.filter(t=>t.due===x.d).length),mx=Math.max(1,...d8);
  const fatias=GRUPOS.map(g=>[g,w.filter(t=>na(t,g)).length]);
  const apr=[[int.length,'revisão'],[cli.length,'cliente'],[cor.length,'correção'],[ok.length,'aprovadas']],ma=Math.max(1,...apr.map(a=>a[0]));
  return '<div class="resumoH"><div class="pnKs">'+
   k('painelLista:',tot,escopo()==='eu'?'abertas com você':'abertas na equipe','<i class="pnPilha">'+fatias.filter(f=>f[1]).map(([g,n])=>'<b style="flex:'+n+';background:'+g[2]+'"></b>').join('')+'</i>',fatias[1][1]+' em produção')+
   k('painelLista:atrasada',atr.length,atr.length===1?'atrasada':'atrasadas','<i class="pnMed"><b style="width:'+pct(atr.length,tot)+'%"></b></i>',atr.length?pct(atr.length,tot)+'% das abertas':'nada passou do prazo',atr.length?'alerta':'')+
   k('painelLista:semana',sem.length,'vencem em 7 dias','<i class="pnMini">'+d8.map((n,i)=>'<b class="'+(i?'':'hoje')+'" style="height:'+(n?Math.max(18,n/mx*100):8)+'%"></b>').join('')+'</i>',d8[0]?d8[0]+' hoje':'nada vence hoje')+
   k('revisoesDaHome',int.length+cli.length+cor.length+ok.length,'em aprovações','<i class="pnTres">'+apr.map(([n,t])=>'<span><b style="width:'+pct(n,ma)+'%"></b><em>'+n+'</em><u>'+t+'</u></span>').join('')+'</i>','')+'</div></div>';
 }
 function rosca(w){
  const tot=w.length,R=52,C=2*Math.PI*R,vao=tot?3:0;let ang=0;
  const partes=GRUPOS.map(g=>[g,w.filter(t=>na(t,g)).length]),com=partes.filter(p=>p[1]);
  const arcos=com.map(([g,n])=>{const len=n/tot*C,d=Math.max(1,len-(com.length>1?vao:0)),a='<circle r="'+R+'" cx="70" cy="70" fill="none" stroke="'+g[2]+'" stroke-width="18" stroke-dasharray="'+d.toFixed(2)+' '+(C-d).toFixed(2)+'" stroke-dashoffset="'+(-ang).toFixed(2)+'"><title>'+g[1]+': '+n+'</title></circle>';ang+=len;return a}).join('');
  return cartao('pnRosca','Onde está o trabalho','Abertas por etapa',
   '<div class="pnDon"><svg viewBox="0 0 140 140" role="img" aria-label="'+h(partes.map(([g,n])=>g[1]+' '+n).join(', '))+'"><g transform="rotate(-90 70 70)"><circle r="'+R+'" cx="70" cy="70" fill="none" stroke="#eeeef3" stroke-width="18"/>'+arcos+'</g><text x="70" y="72" class="pnTot">'+tot+'</text><text x="70" y="90" class="pnTotS">abertas</text></svg>'+
   '<div class="pnLeg">'+partes.map(([g,n])=>btn('painelGrupo:'+g[0],'<i style="background:'+g[2]+'"></i><span>'+g[1]+'</span><em>'+n+'</em>','')).join('')+'</div></div>');
 }
 function entregas(w){
  const l=dias(14).map(x=>({...x,n:w.filter(t=>t.due===x.d).length})),mx=Math.max(1,...l.map(x=>x.n)),tot=l.reduce((a,x)=>a+x.n,0);
  const pico=l.reduce((a,x)=>x.n>a.n?x:a,l[0]);
  if(!tot){ /* sem prazo nos 14 dias: em vez do gráfico vazio, o que vem depois ou o que venceu por último */
   const H=X.M.date(0),frente=w.filter(t=>t.due>=H).sort((a,b)=>a.due.localeCompare(b.due)),atr=w.filter(X.atrasada).sort((a,b)=>b.due.localeCompare(a.due)),fila=(frente.length?frente:atr).slice(0,5);
   return cartao('pnDias','Próximas entregas',frente.length?'Nada em 14 dias. O que vem depois':fila.length?'Nenhum prazo à frente. Venceram por último':'Nenhuma tarefa com prazo marcado',
    '<div class="pnFila">'+(fila.map(t=>btn('open:'+t.id,X.badge(t.client)+'<span><b>'+h(t.title)+'</b><small>'+h(t.client)+'</small></span><em>'+curto(t.due)+'</em>','')).join('')||'<p class="pnNada">Marque a data numa tarefa para ela aparecer aqui.</p>')+'</div>');
  }
  return cartao('pnDias','Próximas entregas',tot?plural(tot,'tarefa','tarefas')+' em 14 dias · pico em '+curto(pico.d):'Nenhum prazo nos próximos 14 dias',
   '<div class="pnCols">'+l.map(x=>{const fds=['dom','sáb'].includes(semana(x.d));return btn('diaAbre:'+x.d,'<em>'+(x.n||'')+'</em><i><b style="height:'+(x.n?Math.max(6,x.n/mx*100):0)+'%"></b></i><span>'+semana(x.d)[0].toUpperCase()+'</span><u>'+Number(x.d.slice(8))+'</u>',(x.i?'':'hoje ')+(fds?'fds':''),curto(x.d)+': '+plural(x.n,'entrega','entregas'))}).join('')+'</div>');
 }
 function carga(w){
  const eu=escopo()==='eu',l={};w.forEach(t=>{const n=eu?t.client:t.owner;(l[n]??=[0,0])[0]++;if(X.atrasada(t))l[n][1]++});
  const o=Object.entries(l).sort((a,b)=>b[1][0]-a[1][0]).slice(0,6),mx=o[0]?.[1][0]||1;
  return cartao('pnCarga',eu?'Seus clientes':'Quem está com o quê',eu?'Suas tarefas abertas por cliente':'Abertas por pessoa e por IA',
   '<div class="pnBarras">'+(o.map(([n,[q,a]])=>btn('verSo:'+(eu?'cli':'quem')+','+n,(eu?X.badge(n):X.avatar(n))+'<span>'+h(eu?n:n.split(' ')[0])+'</span><i><b style="width:'+(q-a)/mx*100+'%"></b>'+(a?'<b class="atr" style="width:'+a/mx*100+'%"></b>':'')+'</i><em>'+q+'</em>','',n+': '+plural(q,'aberta','abertas')+(a?', '+plural(a,'atrasada','atrasadas'):''))).join('')||'<p class="pnNada">Nada em aberto.</p>')+'</div>'+
   (o.some(x=>x[1][1])?'<p class="pnChave"><i></i>no prazo<i class="atr"></i>atrasada</p>':''));
 }
 function pagina(){
  const w=abertas(),e=escopo();
  const sel='<div class="pnEsc" role="group" aria-label="De quem são os números">'+btn('painelEscopo:equipe','Equipe',e==='equipe'?'on':'')+btn('painelEscopo:eu','Só eu',e==='eu'?'on':'')+'</div>';
  return '<div class="pn"><div class="pnTopo"><h2>Panorama</h2>'+sel+fechar('painel','Panorama')+'</div>'+numeros(w)+'<div class="pnG">'+rosca(w)+entregas(w)+carga(w)+'</div></div>';
 }
 function comando(cmd,id,VAZIO){
  const eu=escopo()==='eu'?['@eu']:[];
  if(cmd==='painelLista'){const f={...VAZIO(),quem:eu};if(id)f.prazo=[id];X.verLista(f,'list');return true}
  if(cmd==='painelGrupo'){const g=GRUPOS.find(x=>x[0]===id);X.verLista({...VAZIO(),quem:eu,eta:[...g[3]]},'list');return true}
  if(cmd==='diaAbre'){const l=abertas().filter(t=>t.due===id);X.modal('Entregas de '+curto(id),'<div class="page"><p class="copy">'+(l.length?plural(l.length,'tarefa','tarefas')+' com prazo nesse dia.':'Nenhuma tarefa com prazo nesse dia.')+'</p><div class="stack">'+l.map(t=>X.row(t)).join('')+'</div></div>');return true}
  if(cmd==='painelEscopo'){X.s().home.escopo=id;X.save();X.repinta();return true}
  return false;
 }
 return {pagina,comando};
});
