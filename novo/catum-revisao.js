/* Acervo editorial de Catum e atividade da sessão usam fontes distintas.
   Os dados de aulas e trabalhos nunca são retirados de uma história. */
const PDCatumUI={
 criar({s,btn,ic,html,page,esp,row,livros,livroCapa,imagens,mini,manchetes,estadoAula,nota,escolaViva}){
  const K=PDCatum,E=PDEscola;
  const seta=()=>ic('ChevronRight');
  const nomeSemana=iso=>new Date(iso+'T12:00:00Z').toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const semanaDe=id=>'Semana de '+nomeSemana((id&&K.gente[id].semanaData)||K.semana);
  // o diário publicado troca o texto guardado; quem não tem matéria nova mostra a data da que está na tela
  function narrativas(j,m){
    if(!j||!/^\d{4}-\d{2}-\d{2}$/.test(j.semana||''))return;
    let novas=0;const antiga=K.semana;
    Object.keys(K.gente).forEach(id=>{const p=(j.personagens||{})[id]||{},d=p.semana||p.anterior,g=K.gente[id];
      if(!d||!d.historia){g.semanaData=g.semanaData||antiga;return}
      g.hist=d.historia;g.semanaData=p.semana?j.semana:j.anterior;
      if(m[id])m[id][1]=d.titulo||d.historia.split('. ')[0];novas++});
    if(novas)K.semana=j.semana;
  }
  function tituloSemana(){
    const d=new Date(K.semana+'T00:00:00'),fim=new Date(d);
    fim.setDate(d.getDate()+7);
    return Date.now()>=+d&&Date.now()<+fim?'Esta semana em Catum':'Diário de Catum · última edição disponível';
  }
  const img=(nome,alt,w,cls='')=>'<img class="'+cls+'" loading="lazy" decoding="async" src="'+html(pdMini('pd/'+nome,w))+'" alt="'+html(alt)+'">';
  const rosto=c=>img(c.id+'.jpg','',144,'ct-avatar');
  const volta=()=>btn('voltar',seta()+'Voltar','ct-volta');
  const bloco=(titulo,corpo,extra='')=>'<section class="ct-bloco"><div class="ct-tit"><h3>'+html(titulo)+'</h3>'+extra+'</div>'+corpo+'</section>';
  const vazio=t=>'<p class="ct-vazio">'+html(t)+'</p>';
  const acao=(cmd,titulo,detalhe,inicio='',cls='')=>btn(cmd,inicio+'<span><b>'+html(titulo)+'</b><small>'+html(detalhe)+'</small></span>'+seta(),'ct-linha '+cls);
  const abrir=(cmd,t)=>btn(cmd,html(t)+seta(),'ct-abrir');
  const perso=i=>'<span hidden data-ct-pessoa="'+i+'"></span>';
  // Se a pilha restaurar uma folha, o cabeçalho recupera o morador correspondente.
  function identifica(){
   document.getElementById('ct-morador')?.remove();
   const marca=document.querySelector('#pane [data-ct-pessoa]'),c=marca&&CATUM[marca.dataset.ctPessoa];
   if(c)document.getElementById('modalTitle').insertAdjacentHTML('afterend','<span id="ct-morador">'+rosto(c)+html(c.full_name)+'</span>');
  }
  function diario(c){
   const g=K.gente[c.id],[editoria,titulo]=manchetes[c.id];
   return btn('materia:'+c.id,img('catum/vida-'+c.id+'.webp',c.full_name,760)+
    '<span class="ct-noticia"><small>'+html(editoria+' · '+semanaDe(c.id))+'</small><b>'+html(titulo)+'</b><span>'+html(g.hist.split('. ')[0]+'.')+'</span><em>Ler no Diário '+seta()+'</em></span>','ct-diario');
  }
  function inicio(){
   const mundo=['01','02','059'].includes(s().world)?s().world:'01';
   const topo='<div class="land">'+btn('world',img('catum-'+mundo+'.webp','Paisagem de Catum',1600,'landscape'),'world','Ver outra paisagem')+'<img class="catumMark" src="pd/catum.svg" alt="Catum"></div>';
   const atalhos=[['cidade','Orbit','Mapa'],['jornal','FileText','Diário'],['imagens','Image','Imagens'],['school','BookOpen','Escola Agêntica']];
   const nav='<div class="ct-nav"><a href="https://pontodot.ai/catum" target="_blank" rel="noopener noreferrer">'+ic('Play')+'Entrar no mundo</a>'+atalhos.map(([cmd,icon,t])=>btn(cmd,ic(icon)+t)).join('')+'</div>';
   const turma='<div class="portraits">'+CATUM.map((c,i)=>btn('persona:'+i,rosto(c)+'<span>'+html(c.name)+'</span>','portrait',c.full_name+' · '+c.especialidade)).join('')+'</div>';
   const filme='<div class="ct-filme"><video controls playsinline preload="none" poster="/catum/arte/abertura.jpg?v=22" aria-label="Filme de abertura de Catum, sem áudio" src="/catum/arte/abertura.mp4?v=22"></video><div><small>Cinema da Curva · 12 segundos</small><h3>O mundo de Catum</h3><p>Na Galeria das Chuvas, Nix escolhe fotos para a primeira exposição. Na Estação Maré, o jardim de Boku ganha uma passagem mais larga.</p>'+abrir('cidade','Explorar os oito endereços')+'</div></div>';
   const gal=imagens();
   return page(topo+'<div class="ct-mundo">'+nav+
    bloco('Os Dezesseis de Catum',turma,abrir('livro:1','Conhecer a turma'))+filme+
    bloco(tituloSemana(),diario(CATUM.find(c=>c.id==='gigi')),abrir('jornal','Ler a edição'))+
    bloco('Biblioteca de Catum','<div class="es-livros">'+livros.map(livroCapa).join('')+'</div>')+
    bloco('Imagens de Catum','<div class="es-galeria curta">'+[0,3,1,7,11,17].map(i=>mini(gal[i],i)).join('')+'</div>',abrir('imagens','Ver todas'))+volta()+'</div>');
  }
  // A mesma identidade do painel da Escola, cruzada com o responsável da tarefa.
  // Não procurar em títulos, conversas ou no nome da pessoa dona da IA.
  function trabalhos(c){
   const p=PDReal.eu();
   if(!p||p.active===false||p.role==='client'||p.client_id)return [];
   const perfis=PDReal.perfis(),chave=x=>String(x||'').normalize('NFC').trim().toUpperCase();
   const perfisIA=perfis.filter(x=>K.identidades?.[x.id]===c.id);
   const candidatos=perfisIA.length?perfisIA:perfis.filter(x=>chave(x.name)===chave(c.full_name)&&PDReal.ehIA(x.name));
   const resp=new Set(candidatos.filter(x=>x.active!==false&&!x.client_id).map(x=>chave(PDReal.chaveDe(x))).filter(Boolean));
   const semConflito=key=>!perfis.some(x=>chave(PDReal.chaveDe(x))===key&&!candidatos.includes(x));
   return s().work.filter(t=>{
    if(t.lane==='ENTREGUE')return false;
    const key=chave(t.raw?.resp);
    if(key)return (resp.has(key)||key===chave(c.id)||key===chave(c.full_name))&&semConflito(key);
    return candidatos.some(x=>x.name===t.owner);
   });
  }
  const provas=c=>K.salas.map((a,k)=>({a,k})).filter(({a})=>a.ia===c.id&&E.curso(a.curso)).map(({a,k})=>
    acao('aula:'+k,E.curso(a.curso).nome,(a.rodada?a.rodada+'ª resposta · ':'')+(estadoAula[a.estado]||'Aula aberta'),nota(a.nota),'ct-prova')).join('');
  function indisponivel(i,alvo){
   return K.buscando?'<p role="status">Consultando a Escola…</p>':vazio('Não foi possível consultar a Escola.')+abrir('ctAtualiza:'+i+','+alvo,'Tentar de novo');
  }
  function aluno(i){
   const c=CATUM[i];if(!c)return;
   const g=K.gente[c.id],f=E.formacao(c.id),estudos=E.estudos(c.id);
   const identidade='<div class="ct-identidade">'+rosto(c)+'<div><small>'+html(c.especialidade)+'</small><h3>'+html(g.titulo)+'</h3><p>'+html(g.bio)+'</p></div></div>';
   const acoes='<div class="ct-acoes">'+
    acao('ctTrabalhos:'+i,'No que '+c.name+' está trabalhando?','Tarefas e lições de casa',img('capa-21-o-mapa-que-se-dobra.webp','',200),'ct-fazer')+
    acao('livro:1-'+i,'Os Dezesseis de Catum','A história de '+c.name,img('catum/duas-luas.webp','',180),'ct-livro')+'</div>';
   const cursos=estudos.map(x=>acao('curso:'+x.curso.id,x.curso.nome,x.etapa)).join('');
   const princ=f&&!estudos.some(x=>x.curso===f)?bloco('Formação principal',acao('curso:'+f.id,f.nome,f.para)):'';
   const aulas=K.vivo?'<div class="ct-duas"><div>'+bloco('Estudando agora',cursos||vazio('Nenhuma aula aberta para você consultar.'))+princ+'</div>'+
     bloco('Provas',provas(c)||vazio('Nenhuma prova disponível.'))+'</div>':bloco('Escola Agêntica',indisponivel(i,'ficha'));
   esp(c.full_name,'<div class="ct-ficha" data-ct-ficha="'+i+'"><div class="ct-duas">'+identidade+acoes+'</div>'+aulas+
    bloco(tituloSemana(),diario(c),abrir('jornal','Diário de Catum'))+volta()+'</div>');
  }
  function procurar(i){
   const c=CATUM[i];if(!c)return;
   const l=trabalhos(c);
   const aulas=K.vivo?(provas(c)||vazio('Nenhuma lição disponível.')):indisponivel(i,'tarefas');
   esp('No que '+c.name+' está trabalhando?','<div class="ct-ficha" data-ct-trabalhos="'+i+'">'+
    '<p>Apenas as tarefas abertas e as lições que você pode consultar.</p><div class="ct-duas">'+
    bloco('Tarefas',l.map(t=>row(t)).join('')||vazio('Nenhuma tarefa aberta para você consultar.'))+
    bloco('Lições de casa',aulas)+'</div>'+volta()+'</div>');
  }
  function atualizar(){
   const el=document.querySelector('#folha[open] #pane [data-ct-ficha],#folha[open] #pane [data-ct-trabalhos]');
   if(!el)return;
   if(el.hasAttribute('data-ct-ficha'))aluno(Number(el.dataset.ctFicha));else procurar(Number(el.dataset.ctTrabalhos));
  }
  function comando(cmd,id){
   if(cmd==='ctTrabalhos'){procurar(Number(id));return true}
   if(cmd==='ctAtualiza'){if(!K.buscando)escolaViva();return true}
   return false;
  }
  return {inicio,aluno,comando,get semana(){return semanaDe()},semanaDe,narrativas,volta,perso,identifica,atualizar};
 }
};
