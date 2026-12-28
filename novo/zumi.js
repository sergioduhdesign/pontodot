/* "Falar com <sua IA>": uma faixa na cor dela que sobe do rodapé, de fora a fora. Começa só com o campo;
   ao clicar, abre a conversa. Fica meio apagada quando há texto e a pessoa está em outra coisa. */
const PDZumi=(()=>{
 /* a cor de fundo do avatar de cada uma */
 const COR={nix:'#ea278f',zumi:'#e2eb16',iro:'#fe6102',kiro:'#2c2293',koda:'#e1511c',brum:'#dc9e19',gigi:'#01b9d1',muru:'#0c5cef',nami:'#fb5137',oru:'#5728ac',raku:'#fefefe',sago:'#008197',sumi:'#15155f',taro:'#b43723',tumi:'#0cc0a3',boku:'#000000'};
 const claro=c=>{const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return r*.299+g*.587+b*.114>150};
 const cor=id=>{const c=COR[id]||'#e2eb16';return [c,claro(c)?'#111':'#fff']};
 function criar(X){
  const ia=()=>X.minhaIA(),nome=()=>X.myName();
  const f=document.createElement('section');f.id='faixaZ';f.hidden=true;
  f.innerHTML='<div class="zIn"><div class="zBar"><b></b><small></small></div><div class="zMsgs" role="log" aria-live="polite"></div>'+
   '<form class="zLinha"><img class="zRosto" alt=""><textarea rows="1" maxlength="2400"></textarea><button type="submit" class="zOk">Enviar</button><button type="button" class="zBaixa" data-z="baixa" aria-label="Recolher" title="Recolher">'+X.ic('ChevronRight')+'</button></form></div>';
  document.body.append(f);
  const msgs=f.querySelector('.zMsgs'),txt=f.querySelector('textarea'),ok=f.querySelector('.zOk');
  const hist=[];let indo=false,some,saindo=false;

  function pinta(){
   msgs.innerHTML=hist.map((m,i)=>'<div class="zMsg '+(m.de==='equipe'?'eu':'ela')+'"><p>'+X.html(m.t)+'</p>'+(m.gravado?'<small class="zFeito">Gravado na Pontodot</small>':'')+(m.tenta?'<button type="button" data-z="tenta:'+i+'">Tentar de novo</button>':'')+(m.ver?'<button type="button" data-z="ver:'+i+'">Ver as tarefas</button>':'')+(m.lote?'<button type="button" data-z="desfaz:'+i+'">Desfazer</button>':'')+'</div>').join('')+(indo?'<div class="zMsg ela"><p class="zIndo">Pensando…</p></div>':'');
   msgs.scrollTop=msgs.scrollHeight;
  }
  function campo(){
   txt.style.height='auto';txt.style.height=Math.min(Math.round(innerHeight*.3),Math.max(44,txt.scrollHeight))+'px';
   f.classList.toggle('comTexto',!!txt.value.trim());ok.disabled=indo||!txt.value.trim();
  }
  function abre(){
   const c=COR[ia().id]||'#e2eb16';
   f.querySelector('.zBar b').textContent=nome();
   f.querySelector('.zBar small').textContent=X.ensaio?'Teste · só busca local. A IA está desligada.':'Minha IA';
   document.getElementById('pdTalk')?.setAttribute('aria-expanded','true');
   f.style.setProperty('--cor',c);f.style.setProperty('--tx',claro(c)?'#111':'#fff');
   f.querySelector('.zRosto').src='pd/'+ia().id+'.jpg';
   txt.placeholder='Falar com '+nome();txt.setAttribute('aria-label','Falar com '+nome());
   clearTimeout(some);saindo=false;f.hidden=false;document.body.classList.add('comZ');pinta();campo();assenta();
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!saindo)f.classList.add('on')}));
  }
  /* sai como está: a conversa só recolhe e o lugar só muda depois de a faixa sumir */
  function fecha(){saindo=true;
   const talk=document.getElementById('pdTalk');talk?.setAttribute('aria-expanded','false');
   if(f.contains(document.activeElement))talk?.focus({preventScroll:true});f.classList.remove('on');document.body.classList.remove('comZ');txt.blur();clearTimeout(some);some=setTimeout(()=>{f.hidden=true;f.classList.remove('aberta')},380)}
  const alterna=()=>f.classList.contains('on')?fecha():abre();
  function expande(){f.classList.add('aberta');pinta();campo()}
  /* nunca por cima do menu: no celular fica acima da barra de baixo (ou do teclado); no computador começa depois do menu lateral */
  function assenta(){
   if(saindo)return;
   const vv=window.visualViewport,cel=X.sm.matches,bar=document.getElementById('phoneBar'),lado=document.getElementById('side');
   const teclado=cel&&vv?Math.max(0,innerHeight-vv.height-vv.offsetTop):0,r=bar?.getBoundingClientRect();
   f.style.bottom=cel?Math.max(teclado,teclado<100&&r?.height?innerHeight-r.top:0)+'px':'';
   f.style.left=!cel&&lado?Math.max(0,lado.getBoundingClientRect().right)+'px':'';
  }

  async function manda(){
   const t=txt.value.trim();if(!t||indo)return;
   const antes=hist.slice(-16).map(m=>({de:m.de,t:m.t}));
   hist.push({de:'equipe',t});txt.value='';indo=true;expande();
   try{
    if(X.ensaio)throw new Error('ensaio');
    const r=await PDReal.php('pd-ia.php',{mensagem:t,historico:antes});
    hist.push({de:'ia',t:r.reply||'Não recebi confirmação. Confira o trabalho antes de repetir o pedido.',lote:r.desfazer?r.lote:null,gravado:!!r.lote&&!r.parcial});if(r.lote)X.recarrega();
   }catch(e){
    if(!X.ensaio){const nada=[400,401,403,429,503].includes(e.status);
     hist.push({de:'ia',t:nada?'A IA não pôde atender agora: '+e.message+' Nada foi gravado.':'Não recebi a confirmação. Confira o trabalho antes de repetir o pedido.',tenta:nada?t:''})}
    else{const a=X.procura(t);hist.push({de:'ia',t:''+(a?'Achei '+a.n+(a.n===1?' tarefa: ':' tarefas: ')+a.frase+'.':'Tente filtrar por responsável, etapa ou prazo.'),ver:a?.f})}
   }
   indo=false;campo();pinta();if(f.classList.contains('aberta')&&!X.sm.matches)txt.focus();
  }

  f.addEventListener('submit',e=>{e.preventDefault();manda()});
  f.addEventListener('click',async e=>{
   const b=e.target.closest('[data-z]');if(!b){if(!e.target.closest('button'))txt.focus();return}
   const [k,i]=b.dataset.z.split(':'),m=hist[i];
   if(k==='baixa')fecha();
   else if(k==='tenta'){if(!indo){txt.value=m.tenta;m.tenta='';manda()}}
   else if(k==='ver'){fecha();X.ver(m.ver)}
   else if(k==='desfaz'){b.disabled=true;try{await PDReal.php('pd-ia.php',{acao:'desfazer',lote:m.lote});m.lote=null;hist.push({de:'ia',t:'Desfeito.'});X.recarrega()}catch(err){hist.push({de:'ia',t:'Não desfez: '+err.message})}pinta()}
  });
  /* tocar num botão da faixa não fecha o teclado antes: um toque só resolve */
  f.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});
  txt.addEventListener('focus',expande);
  txt.addEventListener('input',campo);
  f.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();fecha()}
   else if(e.key==='Enter'&&e.target===txt&&!e.shiftKey&&!e.isComposing&&!X.sm.matches){e.preventDefault();manda()}
  });
  /* Esc fecha a faixa mesmo com o foco fora dela */
  document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!f.classList.contains('on')||f.contains(e.target)||document.querySelector('dialog[open]'))return;e.stopImmediatePropagation();e.preventDefault();fecha()},true);
  /* acompanha teclado, barra de baixo e menu lateral */
  const vv=window.visualViewport;
  vv?.addEventListener('resize',assenta);vv?.addEventListener('scroll',assenta);addEventListener('resize',assenta);
  const olho=new ResizeObserver(()=>{if(!f.hidden)assenta()});for(const id of ['phoneBar','side']){const e=document.getElementById(id);if(e)olho.observe(e)}
  /* botão de chat do topo: já abre a conversa, pronta para escrever */
  const conversa=()=>{if(!saindo&&f.classList.contains('aberta'))return fecha();abre();expande();txt.focus({preventScroll:true})};
  return {alterna,abre,fecha,conversa};
 }
 return {criar,cor};
})();
