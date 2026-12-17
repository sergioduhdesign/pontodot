// Pontodot · Home, caixas e conversa (funções). Saiu do index.html na divisão por assunto; edite aqui.
function cara(tipo, s = 24, cor){
  cor = cor || COR_CARA[tipo] || 'currentColor';
  const olhosDot = '<circle cx="8.6" cy="9.6" r="1.05" fill="C" stroke="none"/><circle cx="15.4" cy="9.6" r="1.05" fill="C" stroke="none"/>';
  const T = {
    feliz:  olhosDot + '<path d="M7.6 14.2q4.4 3.8 8.8 0"/>',                                            // andando bem
    radiante:'<path d="M6.9 9.9q1.6-2.2 3.2 0M13.9 9.9q1.6-2.2 3.2 0"/><path d="M7.2 13.4q4.8 5 9.6 0"/>', // aprovada / entregue
    piscada: '<circle cx="8.6" cy="9.6" r="1.05" fill="C" stroke="none"/><path d="M13.7 9.6h3.4"/><path d="M7.6 14.2q4.4 3.8 8.8 0"/>', // com a IA
    neutra: olhosDot + '<path d="M8 14.6h8"/>',                                                           // na fila
    uau:    olhosDot + '<circle cx="12" cy="14.8" r="1.9"/>',                                             // esperando aprovação
    sono:   '<path d="M7 9.9h3.2M13.8 9.9H17"/><path d="M9 14.8h6"/>',                                    // pausada
    braba:  '<path d="M7.1 8.4l2.8 2.8M9.9 8.4l-2.8 2.8M14.1 8.4l2.8 2.8M16.9 8.4l-2.8 2.8"/><path d="M7.8 15.8q4.2-3.4 8.4 0"/>', // atrasada / problema
  };
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="1.5" stroke-linecap="round" style="flex-shrink:0">
    <circle cx="12" cy="12" r="9.2"/>${(T[tipo]||T.feliz).replaceAll('C',cor)}</svg>`;
}
function icoPlay(rodando, s=19){
  return rodando
    ? `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5.5v13M15 5.5v13"/></svg>`
    : `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M8.5 5.8v12.4L18.5 12z" fill-opacity=".15"/></svg>`;
}
function salvarThread(){
  chatMexidoEm = Date.now();
  try { localStorage.setItem('sd_chat', JSON.stringify({ em: chatMexidoEm,
    msgs: (THREADS.sd||[]).filter(m=>!m.espera).slice(-30).map(m=>({ eu:m.eu?1:0, t:semGiro(m.t), h:m.h })) })); } catch(e){}
  try { salvarThreadNuvem(); } catch(e){}   // a conversa também fica guardada no banco, por usuário
}
function miniCaraIA(){
  const c = aindaNao(() => temIA() ? personagemAtual() : null, null);
  return c ? `<img src="${fotoDe(c,'avatar')}" alt="" style="background:${esc(c.appearance?.avatar_background || '#333')}">` : 'P';
}
/** O selo ao lado do "Fale comigo" ganha a carinha da IA (e continua virando a tela). */
function pintarSelo(){
  const sls = document.querySelectorAll('.rodape .selo, #vPe .selo'); if (!sls.length) return;
  sls.forEach(sl => {
  if (!sl.dataset.orig) sl.dataset.orig = '1', sl._seloPD = sl.innerHTML;
  const c = aindaNao(() => temIA() ? personagemAtual() : null, null);
  const chave = c ? `${c.id}:${jeito.apelido || ''}` : 'pd';
  if (sl.dataset.cara === chave) return;
  sl.dataset.cara = chave;
  if (c){
    sl.innerHTML = `<img class="selo-cara" src="${fotoDe(c,'avatar')}" alt="" style="background:${esc(c.appearance?.avatar_background || '#333')}">`;
    sl.title = `${nomeDaIA()} · ${sl.closest('#vPe') ? 'voltar pra frente' : 'o outro lado da pontodot'}`; sl.setAttribute('aria-label', sl.title); sl.classList.add('com-cara');
  } else {
    sl.innerHTML = sl._seloPD || ''; sl.title = sl.closest('#vPe') ? 'Voltar pra frente' : 'O outro lado da pontodot'; sl.classList.remove('com-cara');
  }
  });
}
function render(){
  try { pintarSelo(); } catch(e){}
  const rot = $('#iaRotulo');
  if (rot) { const on = IAS.some(i=>i.on); rot.textContent = on?'ON':'OFF'; rot.style.color = on?'':'var(--branco3)'; }
  $('#cxTarefas').innerHTML = htmlTarefas();
  $('#slotDetalhe').innerHTML = (vTarefas!=='fechada' && selecionada>=0) ? htmlDetalhe(TAREFAS[selecionada]) : '';
  $('#slotPainel').innerHTML = painel==='ia' ? htmlPainelIA() : painel==='conversas' ? htmlConversas() : painel==='filtro' ? htmlFiltro() : '';
  const usando = chat || (!ehDesk() && (meusGadgets.some(id=>gadsAbertos[id]) || !!painel));
  if (usando !== _prev.usando) fundoForcado = false;   // mexeu no app → regra padrão volta
  document.querySelectorAll('.fundo').forEach(f=>f.classList.toggle('fumado',
    (usando || !$('#tarefaCheia').classList.contains('oculto')) && !fundoForcado));
  $('#telaHome').classList.toggle('em-chat', chat);
  { const chaveP = chat ? 'chat' : ('frase:' + frase + ':' + (usando?1:0) + ':' + (fraseDesligada?1:0) + ':' + new Date().toDateString());
    if (chat || chaveP !== window._chavePalco || !$('#fraseEl,#dataDiaEl')){ window._chavePalco = chaveP; $('#palco').innerHTML = chat ? htmlConversa() : htmlFrase(usando); }   // sem reescrever a cada render: a frase não pisca
    if (chat) { const c=$('#rolo'); if(c) requestAnimationFrame(()=>c.scrollTop = c.scrollHeight); }
    else requestAnimationFrame(()=>{ const f=$('#fraseEl'); if(f) f.classList.add('on'); }); }
  renderBoard();
  renderDetalheDesk();
  const vc = $('#vConversa');
  if (vc){
    const th = THREADS[atual] || [];
    if (!$('#vConversa').classList.contains('oculto')) $('#vPe')?.classList.remove('mini');
    vc.innerHTML = !th.length ? '' : `<div class="vc-col">
      <div class="vc-topo"><button class="ct-rotulo" style="flex:1;text-align:left" onclick="abrirPickerConversas(event)" title="Trocar de conversa">${rotuloConversa()} &nbsp;∨</button>
        <button class="ct-novo" onclick="novoChat();fecharConvVerso();$('#campoVerso').focus()" title="Começar um chat novo"><i>+</i> novo chat</button>
        <button class="x-chat" onclick="fecharConvVerso()" aria-label="Fechar conversa">✕</button></div>
      ${htmlAbasConv()}<div class="vc-rolo" id="vcRolo"><div class="chip-conv" style="align-self:center;border-color:rgba(255,255,255,.3);color:rgba(255,255,255,.7)">${chipQuem()}</div>${th.map(m => m.eu
      ? `<div class="msg eu"><div><div class="quem" style="text-align:right">você · ${m.h}</div><div class="balao">${m.t}</div></div></div>`
      : m.espera ? `<div class="msg"><div class="balao"><span class="pensa-pontos"><i></i><i></i><i></i></span><span id="esperaNota" class="pensa-nota">pensando…</span></div></div>`
      : `<div class="msg"><div><div class="quem">${m.de||nomeDaIA()} · ${m.h}</div><div class="balao">${m.t}${m.acoes?.length?`<div class="acoes">${m.acoes.map(([n,c,fn])=>`<button class="btn ${c?'cheio':''}" style="${c?`background:var(--${c})`:''}" onclick="${fn.replace(/"/g,'&quot;')}">${n}</button>`).join('')}</div>`:''}</div></div></div>`).join('')}</div></div>`;
    requestAnimationFrame(()=>{ const r = $('#vcRolo'); if (r) r.scrollTop = r.scrollHeight; });
  }
  if (chat && !_prev.chat){ requestAnimationFrame(()=>{ const r=$('#rolo'); if (r) r.classList.add('chega'); }); }
  requestAnimationFrame(atualizarBarra);
  try { if (String(atual).startsWith('zap:')) zapPintarMidia(); } catch(e){}
  const mudou = [];
  if (_prev.vTarefas !== vTarefas && vTarefas !== 'fechada' && _prev.vTarefas === 'fechada') mudou.push('#cxTarefas');
  if ((_prev.selecionada !== selecionada || _prev.playN !== (playFlash&&playFlash.n)) && selecionada >= 0) mudou.push(ehDesk() ? '#detPop .caixa' : '#slotDetalhe .caixa');
  if (_prev.painel !== painel && painel) mudou.push('#slotPainel .caixa');
  if (!_prev.pickerAberto && pickerAberto) mudou.push('#pickerSlot .caixa');
  const gadsAgora = meusGadgets.join(',');
  if (_prev.gads !== undefined && _prev.gads !== gadsAgora)
    meusGadgets.filter(g=>!(_prev.gads||'').split(',').includes(g)).forEach(g=>mudou.push(`.gad[data-fk="gad-${g}"] .caixa`));
  _prev = { vTarefas, selecionada, painel, pickerAberto, gads: gadsAgora, playN: playFlash && playFlash.n, usando, chat };
  aplicarFios(mudou);
  fioInicial = false;
}
function htmlTarefas(){
  if (vTarefas==='fechada') return `
    <div class="cx-cab" role="button" onclick="vTarefas='aberta';selecionada=-1;renderFlip()">
      <h2>Tarefas</h2>
      <span class="carinhas">${TAREFAS.map(t=>cara(t.cara,33)).join('')}</span>
    </div>`;
  const tudo = vTarefas==='tudo';
  const linhas = TAREFAS.map((t,i)=>`
    <button class="t-linha ${i===selecionada?'sel':''}" data-fk="${t.id}" style="${i===selecionada?`background:${COR_SEL[t.cara]}`:''}"
      onclick="selecionar(${i})">${cara(t.cara,32, i===selecionada ? '#fff' : null)}${temNovo('tarefas', t.id) ? '<i class="nv-dot"></i>' : ''}<span class="nome">${esc(t.nome)}</span>${t.ia && !ehCliente()?'<span class="ia-chip">IA</span>':''}${ehCliente() ? '' : `${t.resp?`<span class="t-resp">${t.resp}</span>`:''}<span class="t-play ${t.play?'rodando':''}" role="button" aria-label="${t.play?'Pausar':'Dar play'}" onclick="event.stopPropagation();alternarPlay(${i})">${icoPlay(t.play)}</span>`}</button>`).join('')
    + (tudo ? TAREFAS_MAIS.map(t=>`
    <button class="t-linha" data-fk="${t[0]}" onclick="toast('Abre ${t[0]} — mesmo padrão da caixa acima.')">${cara(t[2],32)}<span class="nome">${t[1]}</span></button>`).join('') : '');
  const ferramentas = `<div class="t-ferr">
      ${ehCliente() ? '' : `<button class="acao-cab" style="opacity:.9" onclick="event.stopPropagation();abrirTarefasTodas('minhas')">minhas tarefas</button>`}
      <button class="acao-cab" style="opacity:.9" onclick="event.stopPropagation();abrirTarefasTodas('todas')">ver todas as tarefas</button>
      <button class="acao-cab" style="opacity:.9" onclick="event.stopPropagation();filtroRapido(event)">filtrar ∨</button>
      ${!ehCliente() && window.REAL && !FILA.falta && !FILA.semTempo ? `<button class="acao-cab" style="opacity:.9" onclick="event.stopPropagation();filaRevisar()">revisar tempos${filaPendentes().length ? ' (' + filaPendentes().length + ')' : ''}</button>` : ''}
    </div>`;
  return `
    <div class="cx-cab" role="button" onclick="fecharComFio('#cxTarefas',()=>{vTarefas='fechada';selecionada=-1;renderFlip()})">
      <h2>Tarefas</h2>
      <button class="acao-cab" onclick="event.stopPropagation();abrirTarefasTodas('todas')">ver todas</button>
      <button class="acao-cab" onclick="event.stopPropagation();filtroRapido(event)">filtrar ∨</button>
      <button class="acao-cab" onclick="event.stopPropagation();fecharComFio('#cxTarefas',()=>{vTarefas='fechada';selecionada=-1;renderFlip()})" aria-label="Fechar">✕</button>
    </div>
    ${ferramentas}
    <div class="${tudo?'lista-rolo rolo-interno':''}">${linhas}</div>`;
}
// filtro rápido do box de tarefas: desce a gavetinha e abre a lista já filtrada
function filtroRapido(ev){
  const eu = aindaNao(() => chaveDe(perfil), '');
  abrirMenuSel(ev, `<div class="mini">FILTRAR TAREFAS</div>
    <button onclick="fecharMenuCtx();abrirTarefasTodas('todas')">Todas</button>
    ${window.REAL && !ehCliente()?`<button onclick="fecharMenuCtx();abrirTodasResp('${eu}')">Só as minhas</button>`:''}
    ${ehCliente() ? '' : `<button onclick="fecharMenuCtx();abrirTarefasTodas();fT.atras=true;pintarTodas()">Atrasadas</button>`}
    <button onclick="fecharMenuCtx();abrirTarefasTodas();fT.st='ATENÇÃO';pintarTodas()">Aprovadas (falta finalizar)</button>
    ${ehCliente() ? '' : `<button onclick="fecharMenuCtx();abrirTarefasTodas();fT.ia=true;pintarTodas()">Com a IA</button>`}`);
}
function htmlDetalhe(t){
  const f = playFlash && playFlash.id === t.id ? playFlash : null;
  const h = hAgora();
  const faixa = !f ? '' : f.tipo === 'play' ? `
    <div class="faixa-play" style="background:rgba(22,163,74,.1);border-color:rgba(22,163,74,.35);color:#166534">
      ${icoPlay(false,18)}<span><b>Play em ${t.id} — rodando desde ${h}.</b>
      Seu cronômetro ligou e a tarefa entrou nas pendências. ${t.cara==='piscada'?'A IA segue trabalhando junto; o tempo dela conta separado.':'Se quiser, mando um chamado PRODUZIR pra IA tocar junto.'}</span>
    </div>` : `
    <div class="faixa-play" style="background:rgba(217,119,6,.1);border-color:rgba(217,119,6,.4);color:#92400E">
      ${icoPlay(true,16)}<span><b>Pause em ${t.id} — parado às ${h}.</b>
      Seu tempo foi somado na tarefa, que continua na lista até ser encerrada. ${t.cara==='piscada'?'Mandei o chamado PAUSAR: a IA segura o trabalho até você dar play de novo.':'Nada roda até você dar play de novo.'}</span>
    </div>`;
  return `<div class="caixa detalhe invertida">
    <i class="bico" style="left:34px"></i>
    <button class="acao-cab" style="position:absolute;top:10px;right:14px;color:var(--branco)" onclick="const al=document.querySelector('#detPop:not(.oculto) .caixa')?'#detPop .caixa':document.querySelector('#janela .caixa')?'#janela .caixa':'#slotDetalhe .caixa';fecharComFio(al,()=>{if(al==='#janela .caixa')fecharJanela();else{selecionada=-1;render()}})" aria-label="Fechar">✕</button>
    <div class="idzinho">${t.id}</div>
    <h3>${esc(t.nome)}</h3>
    <div class="sub">${t.proj}</div>
    ${t.resp||t.st||t.ia?`<div class="det-meta">${t.resp?`com <b>${t.resp}</b>`:''}${t.st?`${t.resp?' · ':''}${t.st.toLowerCase()}`:''}${t.ia?' · <span class="ia-chip">IA produzindo</span>':''}</div>`:''}
    <div class="prazo">No prazo ${t.prazo}</div>
    ${faixa}
    <p>“${t.desc}”</p>
    <div class="acoes">${t.acoes.map(([n,c,fn],i)=>
      `<button class="btn ${c?'cheio':''}" style="${c?`background:var(--${c})`:''}" onclick="${fn.replace(/"/g,'&quot;')}">${n}</button>`).join('')}
    </div>
  </div>`;
}
function cabPainel(t, p){
  return `<div class="cab-painel" role="button" onclick="this.querySelector('.fechar-painel').click()"><h4 style="flex:1">${t}</h4>
    <button class="acao-cab fechar-painel" style="color:var(--branco)" onclick="event.stopPropagation();fecharComFio(this.closest('.caixa'),()=>alternarPainel('${p}'))" aria-label="Fechar">✕</button></div>`;
}
// o box de conversas fala a mesma língua da aba HISTÓRICO: mesmas linhas, mesmas fontes
function htmlConversas(){
  const salvas = threadsSalvas.slice(0,4);
  return `<div class="caixa painel invertida">
    ${cabPainel('Conversas','conversas')}
    <div class="rolo-interno">
      <div style="display:flex;gap:6px;margin:2px 0 6px"><button class="btn" style="flex:1;min-height:34px;font-size:12px" onclick="abrirNovaConversa()">＋ Nova conversa</button><button class="btn" style="flex:1;min-height:34px;font-size:12px" onclick="abrirComits()">Comits</button></div>
      <div class="hist-sec">PESSOAS & CLIENTES</div>
      ${CONVERSAS.map(c=>`
      <button class="hist-item ${presencaDe(c.quem).estado==='offline'?'fora':''}" data-fk="conv-${c.quem}" onclick="abrirChatCom('${c.quem.replace(/'/g,'’')}')">
        <span class="hq">${c.av?`<img src="${c.av}" alt="">`:c.ini}</span>
        <span class="ht"><span class="h1">${selinhoON(c.quem)}${esc(c.quem)} <span class="h-hora">· ${c.h}</span></span>
        <span class="h2">${esc(c.ultima)}</span></span>
      </button>`).join('') || '<div class="nota">Sem conversa recente.</div>'}
      ${salvas.length?``+salvas.map(t=>`
      <div class="hist-item" role="button" onclick="abrirThreadSalva('${t.id}')">
        <span class="hq">${miniCaraIA()}</span>
        <span class="ht"><span class="h1">${esc(t.titulo||'Conversa')}</span>
        <span class="h2">${t.publico?'pública':'particular'}${t.user_id===(perfil&&perfil.id)?'':' · de '+((t.profiles?.name||'').split(' ')[0]||'equipe')}</span></span>
      </div>`).join(''):''}
    </div>
  </div>`;
}
// Variáveis declaradas com let lá embaixo não existem durante a PRIMEIRA
// pintura da tela. Ler uma delas aqui em cima estoura — e já me pegou
// três vezes. Este é o jeito de perguntar sem explodir.
function aindaNao(ler, padrao){ try { const v = ler(); return v === undefined ? padrao : v; } catch(e){ return padrao; } }
/** O convite. Antes de existir IA, o quadradinho abre isto. */
function htmlOvo(){
  const comecou = Object.keys(jeito.respostas || {}).length > 0;
  return `<div class="caixa painel invertida">
    ${cabPainel('Sua IA ainda não nasceu','minhaia')}
    <div class="ovo-palco">${OVO_SVG}</div>
    <h4 class="ovo-tit">A primeira lição da sua IA é conhecer você.</h4>
    <div class="jt-pe" style="flex-direction:column">
      <button class="btn cheio" style="background:#15803D;width:100%" onclick="${comecou ? 'matricularIA()' : 'abrirEscola()'}">
        ${comecou ? 'Já comecei: continuar' : 'Conhecer a escola'}</button>
      <button class="btn" style="width:100%" onclick="abrirSeletor()">Escolher um personagem agora</button>
    </div>
  </div>`;
}
// A ficha da SUA IA: quem ela é, o que ela sabe de você, e o que ela
// está tocando agora. A porta de entrada pra trocar a carinha e pro
// que ela guardou na memória.
function htmlMinhaIA(){
  if (!temIA()) return htmlOvo();
  const c = personagemAtual();
  if (!c) return `<div class="caixa painel invertida"><div class="nota">Chamando a sua IA…</div></div>`;
  const b = c.biography || {}, g = (b.likes || []).map(esc);
  const curto = g.length > 1 ? `${g[0]}<br>${g.slice(1).join(' · ')}` : (g[0] || '');
  const ts = tarefasDaMinhaIA();
  return `<div class="mia">
    <div class="mia-ficha">
      <div class="mia-id">
        <button class="mia-cara" style="background:${esc(c.appearance?.avatar_background || '#333')}"
          onclick="abrirFicha('${esc(c.id)}','minhaia')" title="A ficha de ${esc(c.name)}">
          <img src="${fotoDe(c,'avatar')}" alt="${esc(nomeDaIA())}"></button>
        <div class="mia-tx">
          <small>Eu sou</small><b class="mia-nome">${esc(nomeDaIA())}</b>
          <small>Curto</small><span class="mia-up">${curto}</span>
          <small>Natureza</small><span class="mia-up">IA agêntica</span>
          ${ehCliente() ? `<small>Cuida de</small><span class="mia-up">${esc((window.CLIENTE_ROW && CLIENTE_ROW.name) || perfil.name)}</span>` : `<small>Escola</small><button class="mia-up mia-escola" onclick="irParaEscola()" title="Abrir a Escola Agêntica">pontodot – ${esc(c.school_course || 'formação em curso')} ↗</button>`}
        </div>
      </div>
      <div class="mia-tarefas">
        ${ts.length ? `<div class="mia-tt"><span>Tarefas</span><button onclick="verTodasMinhas()">Ver todas tarefas</button></div>
        ${ts.map(t => `<button class="mia-t" onclick="${t.abrir}"><i aria-hidden="true"></i><span>${esc(t.nome)}</span></button>`).join('')}` : ''}
        <div class="mia-acoes">${ehCliente() ? `
          <button onclick="abrirFicha('${esc(c.id)}','minhaia')">Quem é ${esc(c.name)}</button>
          <button onclick="abrirMemoria()">O que ela sabe de você</button>
          <button onclick="abrirAtendimento()">Trocar quem te atende</button>` : `
          <button onclick="abrirHabilidades('jeito')">Habilidades</button>
          <button onclick="abrirMemoria()">O que ela sabe</button>
          <button onclick="avisosSituacao()">Avisos</button>
          <button onclick="abrirBatismo()">Mudar o nome</button>
          <button onclick="abrirSeletor()">Trocar</button>`}
        </div>
      </div>
    </div>
    ${htmlVidaIA('grande')}
  </div>`;
}
function chaveDe(p){
  if (!p) return '';
  const k = semAcento(p.team_key);
  return (k && k !== 'OUTROS') ? k : semAcento(String(p.name || '').split(' ')[0]);
}
function ehDe(t, p){ const k = chaveDe(p); return !!k && semAcento(t && t.resp) === k; }
function minhasAbertas(){
  if (!window.REAL) return [];
  const eu = aindaNao(() => perfil, null); if (!eu) return [];
  return (aindaNao(() => tasksReais, []) || []).filter(t => t.status !== 'ENTREGUE' && ehDe(t, eu))
    .sort((a, b) => String(a.date_int || '9999').localeCompare(String(b.date_int || '9999')));
}
/** Só tarefa de verdade, e só a que está COM a pessoa. Nada de exemplo. */
function tarefasDaMinhaIA(){
  return minhasAbertas().slice(0, 3).map(t => ({ nome: t.action || t.id, abrir: `abrirTarefaReal('${esc(t.id)}')` }));
}
function verTodasMinhas(){
  if (!window.REAL){ toast('Entra na conta primeiro.'); return; }
  fT = fTvazio(); fT.resp = chaveDe(perfil);    // a lista compara sem acento e sem caixa
  guardarFiltro(); abrirTarefasTodas('minhas');
}
// ---------------------------------------------------------------------
// A VIDA DELA — o card do print: foto da semana, o que ela fez, a frase
// do momento e o álbum. Por enquanto o texto vem do cânone; quando a pasta
// "narrativas pontodot" estiver ligada, a semana nova entra aqui.
// É ficção do universo Catum — nunca registro da vida de quem usa.
// ---------------------------------------------------------------------
function semanaChave(){
  const d = new Date(); const seg = new Date(d); seg.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return seg.toISOString().slice(0, 10);
}
function carregarSemanas(){
  return fetch('/pd-narrativas.php').then(r => r.ok ? r.json() : null)
    .then(j => { if (j && j.ok && j.personagens){ SEMANAS = j; try { render(); } catch(e){} } }).catch(() => {});
}
function vidaDaIA(){
  const c = aindaNao(() => personagemAtual(), null); if (!c) return null;
  const frase = c.current_arc_first_person || c.biography?.current_arc || '';
  const s = SEMANAS && SEMANAS.personagens ? SEMANAS.personagens[c.id] : null;
  const w = s && (s.semana || s.anterior);
  if (w && (w.post || w.historia)){
    const desta = !!s.semana, data = desta ? SEMANAS.semana : SEMANAS.anterior;
    return { c, frase, semana: true,
      rotulo: desta ? 'O que eu fiz esta semana?' : 'O que eu fiz semana passada?',
      titulo: w.titulo || `Semana de ${diaDoMes(data)}`,
      texto: w.post || w.historia, historia: w.historia || '' };
  }
  return { c, frase, semana: false, rotulo:'O que eu fiz no fim de semana?', titulo:'',
           texto: c.initial_life_post?.caption || '', historia: '' };
}
function curtirVida(alvo){
  const k = chaveCurtida(alvo);
  if (curtidas[k]) delete curtidas[k]; else curtidas[k] = 1;
  try { localStorage.setItem('pd_curtidas', JSON.stringify(curtidas)); } catch(e){}
  const on = !!curtidas[k];
  document.querySelectorAll(`[data-curtir="${alvo}"]`).forEach(b => {
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Curtido' : 'Curtir';
  });
}
function salvarComentVida(){ try { localStorage.setItem('pd_coment_vida', JSON.stringify(vidaComent)); } catch(e){} }
function slotComentVida(alvo){
  const k = chaveCurtida(alvo), lista = vidaComent[k] || [], aberto = !!vidaAberto[alvo];
  return `<div class="vida-c ${aberto ? 'on' : ''}" data-vc="${alvo}">
    ${lista.map((c, n) => `<div class="vida-c-item"><span>${esc(c.t)}</span><small>${esc(c.h)}</small>
      <button onclick="apagarComentVida('${alvo}',${n})" aria-label="Apagar comentário">✕</button></div>`).join('')}
    ${aberto ? `<div class="vida-c-form"><textarea id="vcTxt-${alvo}" rows="2" enterkeyhint="send" placeholder="Escreva um comentário…"
        oninput="vidaRascunho['${alvo}']=this.value;crescerCampo(this)"
        onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();enviarComentVida('${alvo}')}">${esc(vidaRascunho[alvo] || '')}</textarea>
      <button onclick="enviarComentVida('${alvo}')">Enviar</button></div>` : ''}
  </div>`;
}
function comentarVida(alvo){
  vidaAberto[alvo] = !vidaAberto[alvo];
  try { render(); } catch(e){}
  if (vidaAberto[alvo]) setTimeout(() => { const c = document.getElementById('vcTxt-' + alvo); if (c){ c.focus(); c.scrollIntoView({ block:'nearest', behavior:'smooth' }); } }, 60);
}
function enviarComentVida(alvo){
  const tx = String(vidaRascunho[alvo] || (document.getElementById('vcTxt-' + alvo) || {}).value || '').trim(); if (!tx) return;
  const k = chaveCurtida(alvo);
  (vidaComent[k] = vidaComent[k] || []).push({ t: tx.slice(0, 500), h: hAgora() });
  vidaRascunho[alvo] = ''; salvarComentVida();
  try { render(); } catch(e){}
  setTimeout(() => { const c = document.getElementById('vcTxt-' + alvo); if (c) c.focus(); }, 60);
}
function apagarComentVida(alvo, n){
  const k = chaveCurtida(alvo); if (!vidaComent[k]) return;
  vidaComent[k].splice(n, 1); if (!vidaComent[k].length) delete vidaComent[k];
  salvarComentVida(); try { render(); } catch(e){}
}
function htmlVidaIA(modo){
  const v = vidaDaIA(); if (!v) return '';
  const c = v.c, nomeTodo = `${esc(jeito.apelido || c.name)} ${esc(c.surname)}`;
  const bt = (alvo) => { const on = curtido(alvo);
    return `<div class="vida-acoes"><button onclick="comentarVida('${alvo}')">Comentar</button>
      <button data-curtir="${alvo}" class="${on ? 'on' : ''}" aria-pressed="${on}" onclick="curtirVida('${alvo}')">${on ? 'Curtido' : 'Curtir'}</button></div>`; };
  const ov = `<div class="vida-ov"><small>${esc(v.rotulo)}</small>${v.titulo ? `<b>${esc(v.titulo)}</b>` : ''}<p>${esc(v.texto)}</p>${bt('post')}</div>`;
  if (modo === 'compacto') return `<div class="vida-mini">
      <img src="${fotoDe(c,'vidaP')}" alt="${esc(c.name)} em Catum (ficção)" loading="lazy">
      <button class="vida-ver" onclick="abrirMinhaIA()">ver+</button>${ov}</div>${slotComentVida('post')}`;
  return `<div class="vida">
    <div class="vida-post"><img src="${fotoDe(c,'vida')}" alt="${esc(c.name)} em Catum (ficção)">${ov}</div>
    ${slotComentVida('post')}
    <div class="vida-baixo">
      <div class="vida-frase"><p>${esc(v.frase)}</p>${bt('frase')}</div>
      <button class="vida-album" onclick="abrirAlbum()" aria-label="Abrir o álbum de ${nomeTodo}">
        <span>Álbum de <br>${nomeTodo}</span>
        <span class="vida-pilha"><img src="${fotoDe(c,'nascP')}" alt="" loading="lazy"><img src="${fotoDe(c,'vidaP')}" alt="" loading="lazy"></span>
      </button>
    </div>
    ${slotComentVida('frase')}
  </div>`;
}
function abrirMinhaIA(){
  if (typeof histFixo !== 'undefined' && !histFixo && typeof histAberto !== 'undefined' && histAberto) alternarHist();
  if (!gadsAbertos.minhaia) alternarAbertura('minhaia');
}
function abrirAlbum(){
  const c = aindaNao(() => personagemAtual(), null); if (!c) return;
  const nome = `${jeito.apelido || c.name} ${c.surname}`;
  abrirJanela(`<div class="caixa invertida alb" style="padding:20px 18px 18px">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
      <h3 style="margin:0;flex:1;font-size:24px;font-weight:400">Álbum de ${esc(nome)}</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <figure class="alb-f"><img src="${fotoDe(c,'nasc')}" alt="${esc(c.name)} filhote (ficção)">
      <figcaption><small>Antes de nos conhecermos</small>${esc(c.origin_memory?.caption || '')}</figcaption></figure>
    ${(() => { const v = vidaDaIA(); const tx = v && v.semana ? [v.texto, v.historia].filter((x, i, a) => x && a.indexOf(x) === i).join(' — ') : (c.initial_life_post?.caption || '');
      const alb = (IMG_VIVAS && IMG_VIVAS[c.id] && IMG_VIVAS[c.id].album) || null;
      if (alb && alb.length) return alb.map((a, i) => `<figure class="alb-f"><img src="${esc(a.src)}" alt="${esc(c.name)} em Catum" ${i?'loading="lazy"':''}>
        <figcaption><small>${i === 0 ? 'Esta semana' : 'Semana de ' + esc(a.semana)}</small>${i === 0 ? esc(tx) : ''}</figcaption></figure>`).join('');
      return `<figure class="alb-f"><img src="${fotoDe(c,'vida')}" alt="${esc(c.name)} em Catum" loading="lazy">
      <figcaption><small>${esc(v && v.semana ? v.rotulo.replace(/^O que eu fiz /, '').replace(/\?$/, '') : 'Esta semana')}</small>${esc(tx)}</figcaption></figure>`; })()}
    <p class="fi-ficcao">A vida de ${esc(c.name)} acontece em Catum. Nada aqui vem da sua vida real.</p>
  </div>`, true);
}
function htmlPainelIA(){
  return `<div class="caixa painel invertida">
    ${cabPainel('Inteligências de Catum','ia')}
    <div class="nota">O Claude distribui, cobra e revisa — só te chama quando precisa.</div>
    ${IAS.map((ia,i)=>`
      <div class="ia-linha" data-fk="ia-${i}" style="${ia.on?'':'opacity:.45'}">
        <div class="c"><div class="n">${ia.n}</div><div class="d">${ia.d}</div></div>
        <button class="liga ${ia.on?'on':''}" onclick="alternarIA(${i})" aria-label="Ligar ou desligar"><i></i></button>
      </div>`).join('')}
    ${(()=>{ if (!window.REAL) return '';
      const rodando = tasksReais.filter(t => driveMap[t.id] && driveMap[t.id].status !== 'pausado');
      if (!rodando.length) return '';
      return `<div class="nota" style="margin:10px 0 2px">NA MÃO DA IA AGORA</div>` +
        rodando.slice(0,6).map(t=>`<button class="ia-linha" style="width:100%" onclick="abrirTarefaReal('${t.id}')">
          <div class="c"><div class="n">${t.id} — ${t.action.slice(0,38)}</div>
          <div class="d">${t.clients?.name||'SD'} · ${driveMap[t.id].status} r${driveMap[t.id].rodada||1}</div></div></button>`).join('');
    })()}
  </div>`;
}
function htmlFrase(usando){
  const d = new Date();
  const dia = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'][d.getDay()];
  const mes = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][d.getMonth()];
  return (fraseDesligada ? '' : `<h1 class="frase ${usando?'apagada':''} ${FRASES_LG[frase]?'longa':''}" id="fraseEl">${FRASES[frase]}</h1>`) +
    `<div class="data-dia ${usando?'apagada':''}" id="dataDiaEl">${dia}, ${d.getDate()} de ${mes}</div>`;
}
function rotuloConversa(){
  if (atual === 'sd') return (threadTitulo ? threadTitulo : 'conversa com a pontodot') + (window.IA_ON ? ' &nbsp;<span class="ia-chip" style="vertical-align:1px">Claude ligada</span>' : '');
  if (String(atual).startsWith('zap:')) return 'WhatsApp · ' + esc(((ZAP.av[atual.slice(4)]||{}).nome) || ('+' + atual.slice(4)));
  const c = CONVERSAS.find(c => c.quem === atual);
  return c ? `conversa na tarefa ${c.tarefa} · ${c.tnome}` : 'conversa com ' + String(atual).split(' ')[0];
}
function chipQuem(){
  return atual === 'sd' ? 'você está falando com a IA de Catum agora'
    : String(atual).startsWith('zap:') ? 'isto vai para o WhatsApp dela agora — gente de verdade, a IA fica de fora'
    : `você está falando com ${String(atual).split(' ')[0]} agora — gente de verdade, a IA fica de fora`;
}
// o rótulo da conversa é clicável: mostra com quem mais dá pra falar (frente E verso)
function abrirPickerConversas(ev){
  const pessoas = window.REAL
    ? PERFIS.filter(p => p.name && !p.client_id && p.name !== (perfil?.name||'')).slice(0,8).map(p=>p.name)
    : CONVERSAS.map(c=>c.quem);
  abrirMenuSel(ev, `<div class="mini">FALAR COM…</div>
    <button onclick="fecharMenuCtx();irConversa('sd')"><b>${esc(nomeDaIA())}</b>&nbsp; a IA de Catum</button>
    ${pessoas.map(n=>`<button onclick="fecharMenuCtx();abrirChatCom('${n.replace(/'/g,'’')}')">${n.split(' ')[0]}<span style="opacity:.5;margin-left:auto;font-size:11px">pessoa</span></button>`).join('')}
    ${threadsSalvas.length?`<div class="sep"></div><div class="mini">CONVERSAS SALVAS</div>`+threadsSalvas.slice(0,6).map(t=>
      `<button onclick="fecharMenuCtx();abrirThreadSalva('${t.id}')">${esc((t.titulo||'conversa').slice(0,38))}<span style="opacity:.5;margin-left:auto;font-size:10px">${t.publico?'pública':'sua'}</span></button>`).join(''):''}
    ${ehDesk()?`<div class="sep"></div><button onclick="fecharMenuCtx();alternarHist()">Ver todas as conversas…</button>`:''}
    <button onclick="fecharMenuCtx();novoChat()">+ novo chat com ${esc(aindaNao(() => temIA(), false) ? (jeito.apelido || personagemAtual()?.name || 'ela') : 'a pontodot')}</button>`);
}
function irConversa(quem){
  if (quem !== 'sd'){ abrirChatCom(quem); return; }
  if (atual !== 'sd') toast('Você está falando com a IA agora.');
  atual = 'sd'; mostrarSug = false;
  if ($('#mundo').classList.contains('virado')){ $('#vConversa').classList.remove('oculto'); render(); $('#campoVerso')?.focus(); }
  else if (!chat) modoChat(true); else render();
}
function garantirSlot(){
  if (!slotAtual){ slotAtual = { th: THREADS.sd || (THREADS.sd = []), id: threadId, tit: threadTitulo }; SLOTS = [slotAtual]; }
  return slotAtual;
}
function guardarSlot(){ const s = garantirSlot(); s.th = THREADS.sd; s.id = threadId; s.tit = threadTitulo; return s; }
function irParaSlot(s){
  guardarSlot(); slotAtual = s; THREADS.sd = s.th; threadId = s.id; threadTitulo = s.tit;
  atual = 'sd'; mostrarSug = !s.th.length;
  mostrarConversaSd();
}
function mostrarConversaSd(){
  if ($('#mundo').classList.contains('virado')){ $('#vConversa').classList.remove('oculto'); render(); }
  else if (!chat) modoChat(true); else render();
}
function novoSlot(){
  const cur = guardarSlot();
  if (!cur.th.length){ cur.id = null; cur.tit = ''; threadId = null; threadTitulo = ''; return cur; }
  const s = { th: [], id: null, tit: '' }; SLOTS.push(s);
  while (SLOTS.length > 6){
    const i = SLOTS.findIndex(x => x !== s && x !== cur && !x.th.some(m => m.espera));
    if (i < 0) break; SLOTS.splice(i, 1);
  }
  slotAtual = s; THREADS.sd = s.th; threadId = null; threadTitulo = '';
  return s;
}
function fecharSlot(i){
  const s = SLOTS[i]; if (!s) return;
  if (s === slotAtual){
    if (SLOTS.length < 2){ novoChat(); return; }
    const vizinho = SLOTS[i + 1] || SLOTS[i - 1]; SLOTS.splice(i, 1); irParaSlot(vizinho); return;
  }
  SLOTS.splice(i, 1); render();
}
function tituloDoSlot(s){
  return s.tit || tituloInteligente((s.th || []).map(m => ({ eu: m.eu, t: m.t }))) || 'Nova conversa';
}
function htmlAbasConv(){
  if (SLOTS.length < 2) return '';
  guardarSlot();
  return `<div class="abas-conv">${SLOTS.map((s, i) => `<div class="aba-conv ${s === slotAtual ? 'on' : ''}" onclick="event.stopPropagation();irParaSlot(SLOTS[${i}])" title="${esc(tituloDoSlot(s))}">
    <b>${esc(tituloDoSlot(s))}</b><i onclick="event.stopPropagation();fecharSlot(${i})" title="Fechar esta aba">✕</i></div>`).join('')}</div>`;
}
// nome automático no estilo Claude/GPT: cliente + tarefa + começo do texto…
function tituloInteligente(msgs){
  const m = msgs.find(x => x.eu); if (!m) return 'Conversa com a pontodot';
  let txt = String(m.t).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/https?:\/\/\S+/g,' ').replace(/\s+/g,' ').trim();
  const baixo = txt.toLowerCase(); let cli = '', tar = null, resto = txt;
  try {
    const mId = txt.match(/\bSD[-\s]?(\d{1,5})\b/i);
    if (mId){ const id = 'SD-' + mId[1].padStart(4,'0'); tar = (tasksReais||[]).find(x => x.id === id) || null; if (tar){ cli = (tar.clients && tar.clients.name) || ''; resto = resto.replace(mId[0],' '); } }
    if (!cli){
      const ach = (clientesReais||[]).filter(c => c.name && c.name.length > 2 && baixo.includes(String(c.name).toLowerCase()))
        .sort((x,y) => y.name.length - x.name.length)[0];
      if (ach) cli = ach.name;
    }
    if (cli){
      resto = resto.replace(new RegExp(cli.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),' ');
      if (!tar) tar = (tasksReais||[]).find(x => x.clients && x.clients.name === cli && x.action && x.action.length > 5 && baixo.includes(x.action.toLowerCase().slice(0,18))) || null;
    }
  } catch(e){}
  resto = resto.replace(/\s+/g,' ').replace(/^[\s,.:;\-–—]+/,'').trim();
  const cab = [cli, tar ? String(tar.action||'').trim().slice(0,32) : ''].filter(Boolean).join(' · ');
  const n = cab ? 36 : 58;
  let ini = resto;
  if (resto.length > n){ ini = resto.slice(0,n); const k = ini.lastIndexOf(' '); if (k > n*0.6) ini = ini.slice(0,k); ini = ini.replace(/[\s,.:;\-–—]+$/,'') + '…'; }
  let t = cab ? (ini ? cab + ' · ' + ini : cab) : ini;
  t = t.trim() || 'Conversa com a pontodot';
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0,96);
}
function tituloSugerido(msgs){ return tituloInteligente(msgs); }
function salvarThreadNuvem(sl){
  if (!window.REAL || !perfil) return;
  if (!sl){ if (atual !== 'sd') return; sl = guardarSlot(); }
  clearTimeout(sl._t);
  sl._t = setTimeout(async ()=>{
    const msgs = (sl.th||[]).filter(m=>!m.espera && m.t).slice(-60).map(m=>({ eu:m.eu?1:0, t:semGiro(m.t), h:m.h }));
    if (msgs.length < 2) return;
    const tit = sl.tit || tituloInteligente(msgs);
    try {
      if (sl.id){
        await sbR.from('chat_threads').update({ msgs, titulo: tit, updated_at: new Date().toISOString() }).eq('id', sl.id);
      } else {
        const { data } = await sbR.from('chat_threads').insert({ user_id: perfil.id, titulo: tit, msgs }).select('id').single();
        if (data) sl.id = data.id;
      }
      sl.tit = tit;
      if (sl === slotAtual){ threadId = sl.id; threadTitulo = tit; }
      carregarThreadsSalvas();
    } catch(e){}
  }, 1200);
}
async function carregarThreadsSalvas(){
  if (!window.REAL || !perfil) return;
  try {
    const { data } = await sbR.from('chat_threads').select('id,titulo,publico,updated_at,user_id,profiles(name)')
      .or(`user_id.eq.${perfil.id},publico.eq.true`).order('updated_at',{ascending:false}).limit(24);
    threadsSalvas = data || [];
    if (histAberto) pintarHist();
  } catch(e){}
}
async function abrirThreadSalva(id){
  const th = threadsSalvas.find(x => x.id === id); if (!th) return;
  const minha = th.user_id === perfil?.id;
  // já está aberta numa aba? só volta pra ela
  const ja = minha ? SLOTS.find(s => s.id === id) : null;
  if (ja){ irParaSlot(ja); return; }
  let msgs = th.msgs;
  if (!msgs){
    try { const { data, error } = await sbR.from('chat_threads').select('msgs').eq('id', id).single(); if (error) throw error; msgs = (data && data.msgs) || []; }
    catch(e){ toast('Não consegui abrir essa conversa agora. Tenta de novo.'); return; }
    th.msgs = msgs;
  }
  const lista = (msgs||[]).map(m=>({ eu:m.eu?1:0, t:semGiro(m.t), h:m.h }));
  const s = novoSlot();                              // aproveita a aba vazia, ou abre uma nova ao lado
  s.th = lista; s.id = minha ? th.id : null; s.tit = minha ? (th.titulo||'') : '';   // pública de outro: lê, mas não sobrescreve
  slotAtual = s; THREADS.sd = s.th; threadId = s.id; threadTitulo = s.tit;
  atual = 'sd'; mostrarSug = false; salvarThread();
  mostrarConversaSd();
}
function renomearThread(id){
  const th = threadsSalvas.find(x => x.id === id); if (!th) return;
  miniEscolha('Renomear a conversa',
    `<input id="thNome" class="tc-edit-input" style="flex:1;min-width:220px;padding:11px 14px" value="${esc(th.titulo||'')}"
       onkeydown="if(event.key==='Enter')salvarNomeThread('${id}')">
     <button class="btn cheio" style="background:var(--verde);min-height:42px" onclick="salvarNomeThread('${id}')">Salvar</button>`);
  setTimeout(()=>$('#thNome')?.focus(), 80);
}
async function salvarNomeThread(id){
  const v = ($('#thNome')?.value||'').trim(); if (!v) return;
  try { await sbR.from('chat_threads').update({ titulo: v }).eq('id', id); } catch(e){}
  if (threadId === id) threadTitulo = v;
  SLOTS.forEach(x => { if (x.id === id) x.tit = v; });
  fecharJanela(); await carregarThreadsSalvas(); pintarHist(); render();
  toast('Renomeada.');
}
async function alternarPublica(id){
  const th = threadsSalvas.find(x => x.id === id); if (!th) return;
  try { await sbR.from('chat_threads').update({ publico: !th.publico }).eq('id', id); } catch(e){}
  await carregarThreadsSalvas(); pintarHist();
  toast(!th.publico ? 'Agora é pública — o resto da equipe encontra.' : 'Agora é particular — só você vê.');
}
async function apagarThread(id){
  try { await sbR.from('chat_threads').delete().eq('id', id); } catch(e){}
  if (threadId === id){ threadId = null; threadTitulo = ''; }
  SLOTS.forEach(x => { if (x.id === id){ x.id = null; x.tit = ''; } });
  await carregarThreadsSalvas(); pintarHist();
  toast('Conversa apagada.');
}
// sugestões vivas: sorteadas a cada abertura, olhando pro agora
function gerarSugestoes(){
  const pool = [
    ['Vamos criar uma marca nova?','campo','Job novo da [cliente]: [o que é], prazo [dia]. Já manda pra IA.'],
    ['Qual tarefa está te preocupando?','envia','Qual tarefa devia me preocupar hoje?'],
    ['Quer saber o que está travado?','envia','O que está travado e por quê?'],
    ['O que está atrasado?','envia','O que está atrasado?'],
    ['O que entregamos essa semana?','envia','O que entregamos essa semana?'],
    ['Como está a carga da equipe?','envia','Como está a carga da equipe — quem tá cheio, quem tá leve?'],
    ['Resumo de hoje, cliente por cliente','envia','Me dá um resumo de hoje, cliente por cliente.'],
    ['O que as IAs estão fazendo agora?','envia','O que as IAs estão fazendo agora?'],
    ['O que venceu e ninguém viu?','envia','O que venceu e ninguém viu?'],
    ['Organiza minhas prioridades de hoje','envia','Organiza minhas prioridades de hoje, na ordem.'],
  ];
  if (window.REAL && tasksReais.length){
    const h = hojeISO();
    const at = tasksReais.filter(ehAtrasada);
    if (at.length) pool.push(
      [`${at.length} atrasada${at.length>1?'s':''} — empurro os prazos?`,'envia','Olha as atrasadas e me propõe prazos novos realistas pra cada uma.'],
      [`O que falta na ${at[0].id}?`,'envia',`O que falta pra fechar a ${at[0].id}?`]);
    const por = {}; tasksReais.forEach(t=>{const c=t.clients?.name; if(c) por[c]=(por[c]||0)+1;});
    const top = Object.entries(por).sort((a,b)=>b[1]-a[1])[0];
    if (top) pool.push([`Como estão as coisas da ${top[0]}?`,'envia',`Como estão as tarefas da ${top[0]}?`]);
    const p = EQUIPE[Math.floor(Math.random()*EQUIPE.length)];
    if (p && p!==(perfil?.name||'').split(' ')[0].toUpperCase())
      pool.push([`O que ${p[0]+p.slice(1).toLowerCase()} está tocando?`,'envia',`O que ${p[0]+p.slice(1).toLowerCase()} está tocando agora?`]);
  }
  const sorteio = [...pool].sort(()=>Math.random()-.5).slice(0,4);
  SUGESTOES = [['➕','Criar uma tarefa nova','campo','Job novo da [cliente]: [o que é], prazo [dia]. Já manda pra IA.'],
    ...sorteio.map(s=>['●',s[0],s[1],s[2]])];
}
function sugerir(i){
  const [,,tipo,txt] = SUGESTOES[i];
  if (tipo === 'campo') { $('#campo').value = txt; $('#campo').focus(); try{$('#campo').setSelectionRange(12,21);}catch(e){} }
  else { $('#campo').value = txt; enviar(); }
}
function presencaDe(nome){
  // PERFIS é declarado lá embaixo com let, e a primeira pintura da tela
  // acontece ANTES disso. Ler a lista aqui direto explodia o render
  // inteiro — a mesma armadilha do convite de aviso, de novo.
  const lista = aindaNao(()=>PERFIS, []) || [];
  const p = lista.find(x => x.name === nome)
         || lista.find(x => x.name && x.name.split(' ')[0] === String(nome).split(' ')[0]);
  if (!p) return { estado:'offline', rotulo:'' };
  let e = String(p.presence_status || 'offline');
  // presença velha é presença mentirosa: depois de 15 min, offline
  if (e !== 'offline' && p.presence_at && (Date.now() - new Date(p.presence_at).getTime()) > 15*60*1000) e = 'offline';
  return { estado: e, rotulo: PRESENCA[e] ?? '' };
}
function selinhoON(nome){
  const { estado, rotulo } = presencaDe(nome);
  if (estado === 'offline') return '';
  return `<i class="on-ponto ${esc(estado)}" title="${esc(rotulo)}" aria-label="${esc(rotulo)}"></i>`;
}
function avatarZ(quem){
  if (!quem || quem === 'sd')
    return avatarIA
      ? `<img class="avatarzinho av-sd" src="${esc(avatarIA)}" alt="pontodot" data-sd="1" style="object-fit:cover;border:none">`
      : '<div class="avatarzinho av-sd" data-sd="1">S</div>';
  if (String(quem).startsWith('zap:')){ const a = ZAP.av[quem.slice(4)] || {}; return a.img ? `<img class="avatarzinho" src="${esc(a.img)}" style="object-fit:cover;border:none">` : `<div class="avatarzinho">${esc((a.nome||'#').split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase())}</div>`; }
  const p = PERFIS.find(x=>x.name===quem) || PERFIS.find(x=>x.name && x.name.split(' ')[0]===quem);
  const c = CONVERSAS.find(x=>x.quem===quem);
  const url = (p && p.avatar_url) || (c && c.av);
  if (url) return `<img class="avatarzinho" src="${url}" style="object-fit:cover;border:none">`;
  return `<div class="avatarzinho">${(c && c.ini) || quem.slice(0,2).toUpperCase()}</div>`;
}
function avatarEu(){
  if (perfil && perfil.avatar_url) return `<img class="avatarzinho" src="${perfil.avatar_url}" style="object-fit:cover;border:none">`;
  const ini = (perfil && perfil.name) ? perfil.name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase() : 'SÉ';
  return `<div class="avatarzinho" style="background:#C77B36;border:none">${ini}</div>`;
}
function htmlConversa(){
  const conversa = THREADS[atual] || [];
  const sugestoes = (atual === 'sd' && !conversa.length && mostrarSug) ? `
    <div class="sugs"><div class="sug-tit">${ehDesk() ? 'COMEÇOS RÁPIDOS · SUGERIDOS PELA IA' : 'PEÇA AQUI O QUE VOCÊ PRECISA · A SUA IA RESOLVE'}</div>
    ${SUGESTOES.map((x,i)=>`<button class="sug" onclick="sugerir(${i})"><i style="font-size:${i?'7px':'13px'}">${x[0]}</i>${x[1]}</button>`).join('')}</div>` : '';
  return `<div class="chat-topo" role="button" onclick="modoChat(false)" title="Voltar pro painel">
      ${atual!=='sd'?`<button class="ct-volta" onclick="event.stopPropagation();voltarConversas()">‹ conversas</button>`:'<span class="ct-volta" style="opacity:.8">∧&nbsp; painel</span>'}
      <button class="ct-hist" onclick="event.stopPropagation();alternarHist()" title="Conversas" aria-label="Conversas"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/></svg></button>
      <button class="ct-hist" onclick="event.stopPropagation();abrirHistoricoDoApp()" title="Histórico de ações da equipe" aria-label="Histórico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></button>
      <button class="ct-rotulo" onclick="event.stopPropagation();abrirPickerConversas(event)" title="Trocar de conversa">${rotuloConversa()} &nbsp;∨</button>
      ${atual==='sd' && (THREADS.sd||[]).length ? `<button class="ct-novo" onclick="event.stopPropagation();novoChat()" title="Começar um chat novo"><i>+</i> novo chat</button>`:''}
      <button class="x-chat" onclick="event.stopPropagation();modoChat(false)" aria-label="Fechar conversa">✕</button>
    </div>
    ${ehDesk() ? htmlAbasConv() : ''}
    ${(()=>{ try { return htmlConviteAviso(); } catch(e){ console.warn('[SD] convite:',e); return ''; } })()}
    <div class="chat-palco"><div class="conversa" id="rolo">
    ${(conversa.length || atual!=='sd')?`<div class="chip-conv">${chipQuem()}</div>`:''}
    ${String(atual).startsWith('zap:') ? zapBarra(atual.slice(4)) : ''}
    ${conversa.map(m => m.eu ? `
      <div class="msg eu">${avatarEu()}
        <div><div class="quem" style="text-align:right">você · ${m.h}</div><div class="balao">${m.mic?'<span style="opacity:.5;font-size:9.5px">● </span>':''}${m.t}</div></div></div>`
    : m.espera ? `
      <div class="msg">${avatarZ(atual)}<div class="balao"><span class="pensa-pontos"><i></i><i></i><i></i></span>
        <span id="esperaNota" class="pensa-nota">pensando…</span></div></div>`
    : `
      <div class="msg">${avatarZ(m.de ? (atual!=='sd' ? atual : m.de) : 'sd')}
        <div><div class="quem">${m.de||nomeDaIA()} · ${m.h}</div><div class="balao">${m.t}
          ${m.acoes?.length?`<div class="acoes">${m.acoes.map(([n,c,fn])=>`<button class="btn ${c?'cheio':''}" style="${c?`background:var(--${c})`:''}" onclick="${fn.replace(/"/g,'&quot;')}">${n}</button>`).join('')}</div>`:''}
        </div></div></div>`).join('')}
    ${sugestoes}
  </div></div>`;
}
// ---------- animação: caixas se empurram (técnica FLIP) ----------
function capturarRects(){
  const mapa = new Map();
  document.querySelectorAll('[data-fk]').forEach(el=>mapa.set(el.dataset.fk, el.getBoundingClientRect()));
  return mapa;
}
function animarRects(antes){
  document.querySelectorAll('[data-fk]').forEach(el=>{
    const a = antes.get(el.dataset.fk), d = el.getBoundingClientRect();
    el.style.transition = 'none';
    if (a){
      const dx = a.left - d.left, dy = a.top - d.top;
      if (Math.abs(dx) > .5 || Math.abs(dy) > .5){
        el.style.transform = `translate(${dx}px,${dy}px)`;
        requestAnimationFrame(()=>{ el.style.transition = 'transform .58s cubic-bezier(.19,1,.22,1)'; el.style.transform = ''; });
      }
    } else {
      el.style.transform = 'translateX(16px)'; el.style.opacity = '0';
      requestAnimationFrame(()=>{
        el.style.transition = 'transform .4s cubic-bezier(.22,1,.36,1),opacity .4s';
        el.style.transform = ''; el.style.opacity = '';
      });
    }
  });
}
function renderFlip(){ const antes = capturarRects(); render(); requestAnimationFrame(()=>animarRects(antes)); }
function fioBase(cx, sentido){
  const w = cx.offsetWidth, h = cx.offsetHeight;
  if (!w || !h) return null;
  const est = getComputedStyle(cx);
  const rx = parseFloat(est.borderTopLeftRadius) || 18;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg'); svg.setAttribute('class','fio-svg');
  const r = document.createElementNS(ns,'rect');
  r.setAttribute('x',.4); r.setAttribute('y',.4);
  r.setAttribute('width',w-.8); r.setAttribute('height',h-.8);
  r.setAttribute('rx',rx); r.setAttribute('pathLength',100);
  r.setAttribute('stroke', est.borderTopColor);                   // mesma cor da borda
  r.setAttribute('stroke-width', Math.min(parseFloat(est.borderTopWidth) || .5, .55)); // mesma grossura da borda
  r.setAttribute('class', sentido);
  svg.appendChild(r); cx.classList.add('sem-borda'); cx.appendChild(svg);
  return svg;
}
function fio(cx){
  if (!cx || fioInicial || cx.querySelector(':scope > .fio-svg')) return;
  const svg = fioBase(cx, 'vai');
  if (!svg) return;
  // ao terminar, o fio VIRA a borda: troca no mesmo frame, sem sumir
  setTimeout(()=>{ cx.classList.remove('sem-borda'); svg.remove(); }, 1230);
}
function fioReverso(cx, depois){
  if (!cx || cx.querySelector(':scope > .fio-svg')) { depois(); return; }
  const svg = fioBase(cx, 'volta');
  if (!svg) { depois(); return; }
  setTimeout(depois, 1180);
}
function fecharComFio(sel, depois){
  const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
  fioReverso(el, depois);
}
function aplicarFios(mudou){
  (mudou||[]).forEach(sel=>{
    const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!el) return;
    fio(el);
    if (el.classList.contains('invertida')) el.classList.add('surge');
  });
}
// ---------- interações ----------
function selecionar(i){
  if (!ehDesk()){                      // no celular o detalhe abre como janela (não há det-pop)
    const t = TAREFAS[i];
    if (t && t.real){ abrirTarefaReal(t.id); return; }
    if (t){ selecionada = i; abrirJanela(htmlDetalhe(t)); return; }
  }
  selecionada = selecionada===i ? -1 : i; if (selecionada===-1) playFlash=null; renderFlip();
}
   // nome da janela aberta (vai pro meio do topo)
// pergunta centrada (no lugar do confirm do navegador, que aparece lá em cima)
function perguntar(texto, opts){ opts = opts || {}; return new Promise(res => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:9700;display:grid;place-items:center;background:rgba(0,0,0,.45);backdrop-filter:blur(3px)';
  d.innerHTML = `<div class="vida" style="width:min(420px,calc(100vw - 32px));padding:18px 18px 14px;text-align:center"><div style="font-size:14px;line-height:1.5;white-space:pre-wrap;margin-bottom:14px">${esc(texto)}</div><div style="display:flex;gap:8px;justify-content:center"><button class="btn" data-r="0" style="min-height:40px;padding:8px 16px">${esc(opts.cancelar || 'Cancelar')}</button><button class="btn" data-r="1" style="min-height:40px;padding:8px 16px;background:rgba(255,255,255,.92);color:#0B0C0B;border-color:transparent">${esc(opts.ok || 'OK')}</button></div></div>`;
  d.addEventListener('click', e => { const b = e.target.closest('button[data-r]'); if (b){ d.remove(); res(b.dataset.r === '1'); } else if (e.target === d){ d.remove(); res(false); } }); document.body.appendChild(d); d.querySelector('button[data-r="1"]').focus(); }); }
function _jFade(cx){ if (!cx) return; cx.classList.remove('jEntra'); void cx.offsetWidth; cx.classList.add('jEntra'); setTimeout(() => cx.classList.remove('jEntra'), 320); }
function abrirJanela(html, grande){
  const antes = _tJan;
  { const mt = String(html).match(/<h3[^>]*>([^<]+)</); _tJan = mt ? mt[1].trim() : ''; }
  document.documentElement.classList.add('comJanela');
  const j = $('#janela'); clearTimeout(_janSai);
  const aberta = !j.classList.contains('oculto') && !j.classList.contains('saindo');
  const velha = aberta ? j.querySelector('.j-caixa') : null;
  let nav = !aberta;
  if (!aberta) _pilha = [];
  else if (velha && antes && _tJan && antes !== _tJan){
    const k = _pilha.findIndex(p => p.tit === _tJan);          // voltou por um botão "‹ Social": desempilha até lá
    if (k >= 0) _pilha.length = k;
    else { const cx0 = velha.querySelector('.caixa'); _pilha.push({ inner: velha.innerHTML, cls: velha.className, tit: antes, r1: velha.scrollTop, r2: cx0 ? cx0.scrollTop : 0 }); if (_pilha.length > 8) _pilha.shift(); }
    nav = true;
  }
  j.classList.remove('saindo'); j.innerHTML = `<div class="j-caixa ${grande?'grande':''}">${html}</div>`;
  j.classList.remove('oculto');
  const cx = j.querySelector('.caixa'); if (cx && !cx.hasAttribute('data-sem-fio')){ cx.classList.add('surge'); delete cx.dataset.fio; fio(cx); }
  if (nav) _jFade(j.querySelector('.j-caixa'));
}
function voltarJanela(p){
  const j = $('#janela'), c = j.querySelector('.j-caixa'); if (!c) return;
  c.style.transition = 'opacity .14s ease'; c.style.opacity = '0';
  setTimeout(() => {
    c.className = p.cls; c.innerHTML = p.inner; _tJan = p.tit; c.style.transition = ''; c.style.opacity = '';
    c.scrollTop = p.r1; const cx = c.querySelector('.caixa'); if (cx) cx.scrollTop = p.r2;
    _jFade(c);
  }, 150);
}
function fecharJanela(){ const j=$('#janela'); if (!j) return;
  if (_pilha.length && !j.classList.contains('oculto') && _fechaPorToque()){ voltarJanela(_pilha.pop()); return; }
  _pilha = []; _tJan = '';
  document.documentElement.classList.remove('comJanela');
  if (j.classList.contains('oculto')) return;
  j.classList.add('saindo'); clearTimeout(_janSai);
  _janSai = setTimeout(()=>{ j.classList.add('oculto'); j.classList.remove('saindo'); j.innerHTML=''; }, 300); }
function abrirDaLista(id){ const L = $('#jLista'); if (L) _jScroll = L.scrollTop; _voltarLista = true; abrirTarefaReal(id); }
function guardarFiltro(){ try { localStorage.setItem('sd_filtro_tarefas', JSON.stringify(fT)); } catch(e){} }
function filtroLigado(){ return !!(fT.resp||fT.cli||fT.st||fT.q||fT.atras||fT.ia); }
function limparFiltro(){ fT = fTvazio(); guardarFiltro(); abrirTarefasTodas('todas'); }
// SD-3149 item 03: a primeira tela é pessoal. 'minhas' = o que está sob responsabilidade de quem está conectado; 'todas' = o conjunto que a pessoa pode ver.
const souMinhasLista = () => !ehCliente() && !!fT.resp && semAcento(fT.resp) === semAcento(aindaNao(() => chaveDe(perfil), '') || '#');
function tarefasModo(m){ if (m === 'minhas'){ fT = fTvazio(); fT.resp = aindaNao(() => chaveDe(perfil), ''); } else { fT.resp = ''; } guardarFiltro(); abrirTarefasTodas(m); }
// criticidade: atrasada primeiro; depois o que o time precisa mexer já (alteração, atenção/cliente respondeu, bucha), depois o que está andando. Empate: vencimento mais antigo.
const RANK_CRIT = { 'ALTERAÇÃO':1, 'ATENÇÃO':2, 'BUCHA':3, 'EM ANDAMENTO':4, 'DELEGADA':5 };
const critRank = t => (ehAtrasada(t) ? 0 : (RANK_CRIT[t.status] || 6));
function abrirTarefasTodas(modo){
  if (window.REAL){
    if (!ehCliente() && (modo === 'minhas' || (!modo && !filtroLigado()))){ fT = fTvazio(); fT.resp = aindaNao(() => chaveDe(perfil), ''); guardarFiltro(); }   // pediu as minhas, ou abriu sem pedir nada: começa nas minhas
    else if (modo === 'todas' && fT.resp){ fT.resp = ''; guardarFiltro(); }
    const u = f => [...new Set(tasksReais.map(f).filter(Boolean))].sort();
    const sel = (id,rotulo,ops) => `<select onchange="fT.${id}=this.value;guardarFiltro();pintarTodas()">
      <option value="">${rotulo}</option>${ops.map(o=>`<option${fT[id]===o?' selected':''}>${o}</option>`).join('')}</select>`;
    abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
      <div style="display:flex;align-items:center;gap:12px">
        <h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">${souMinhasLista() ? 'Minhas tarefas' : 'Todas as tarefas'}</h3>
        ${ehCliente() ? '' : `<span class="seg-tar"><button class="${souMinhasLista() ? 'on' : ''}" onclick="tarefasModo('minhas')">Minhas tarefas</button><button class="${souMinhasLista() ? '' : 'on'}" onclick="tarefasModo('todas')">Ver todas as tarefas</button></span>`}
        <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
      </div>
      <div class="f-bar">
        ${ehCliente() ? '' : sel('resp','quem: todos',u(t=>t.resp))}
        ${ehCliente() ? '' : sel('cli','cliente: todos',u(t=>t.clients?.name||'SD'))}
        ${sel('st','status: todos',u(t=>t.status))}
        <input class="f-busca" placeholder="Buscar tarefa, cliente ou código SD" value="${esc(fT.q||'')}" oninput="fT.q=this.value;guardarFiltro();pintarTodas()">
        ${filtroLigado()?`<button class="btn f-limpa" onclick="limparFiltro()">✕ limpar filtro</button>`:''}
      </div>
      <div class="nota" id="jTot" style="margin:0 0 8px"></div>
      <div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none" id="jLista"></div>
    </div>`, true);
    pintarTodas();
    return;
  }
  const linha = (t,i) => `
    <button class="t-linha" data-fk="tds-${t.id}" onclick="irPraTarefa(${i})">
      ${cara(t.cara,30)}<span class="nome">${esc(t.nome)}</span>
      <span style="font-size:11px;color:var(--branco2);flex-shrink:0">${t.prazo||''}</span>
      <span class="t-play ${t.play?'rodando':''}" role="button" onclick="event.stopPropagation();alternarPlay(${i})">${icoPlay(t.play)}</span>
    </button>`;
  const mais = (m) => `
    <button class="t-linha" onclick="irPraMais('${m[0]}')">
      ${cara(m[2]||'neutra',30)}<span class="nome">${m[1]}</span>
      <span style="font-size:10.5px;color:var(--branco3);flex-shrink:0">${m[0]}</span>
    </button>`;
  const total = TAREFAS.length + TAREFAS_MAIS.length;
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Todas as tarefas</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
    </div>
    <div class="nota" style="margin:2px 0 10px">${total} abertas · toque numa pra abrir o detalhe · play direto daqui</div>
    <div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none">
      ${TAREFAS.map(linha).join('')}${TAREFAS_MAIS.map(mais).join('')}
    </div>
  </div>`, true);
}
function pintarTodas(){
  const L = $('#jLista'); if (!L) return;
  const q = fT.q.toLowerCase();
  const hjF = hojeISO();
  const fil = tasksReais.filter(t =>
    (!fT.resp || semAcento(t.resp) === semAcento(fT.resp)) &&
    (!fT.cli  || (t.clients?.name||'SD') === fT.cli) &&
    (!fT.st   || t.status === fT.st) &&
    (!fT.atras || ehAtrasada(t)) &&
    (!fT.ia   || (driveMap[t.id] && driveMap[t.id].status !== 'pausado')) &&
    (!q || (t.action+' '+t.id+' '+(t.clients?.name||'')+' '+(t.project||'')).toLowerCase().includes(q)));
  const tot = $('#jTot');
  if (tot) tot.innerHTML = filtroLigado()
    ? (souMinhasLista() && !fT.cli && !fT.st && !fT.q && !fT.atras && !fT.ia
        ? `<b>${fil.length}</b> sob sua responsabilidade · ordem: atrasadas, alteração, atenção, bucha, em andamento; empate pelo vencimento mais antigo`
        : `<b>${fil.length}</b> de ${tasksReais.length} abertas · <b style="color:var(--laranja)">filtro preso</b> — fica assim até você limpar`)
    : `${fil.length} de ${tasksReais.length} abertas · toque numa pra abrir${ehCliente() ? '' : ' · play direto daqui'}`;
  const porData = (a,b) => String(a.date_int||'9999').localeCompare(String(b.date_int||'9999'));
  const ord = [...fil].sort(souMinhasLista() ? (a,b) => (critRank(a) - critRank(b)) || porData(a,b) : porData);
  L.innerHTML = ord.map(t => {
    const ia = driveMap[t.id] && driveMap[t.id].status !== 'pausado';
    const atras = ehAtrasada(t);
    return `<button class="t-linha" onclick="abrirDaLista('${t.id}')">
      ${cara(caraDe(t), 26)}
      <span class="t-data${atras?' atras':''}">${fmtD(t.date_int)}</span>
      ${ehCliente() ? '' : `<span class="t-clichip">${t.clients?.name||'SD'}</span>`}
      <div class="t-main"><span class="nome" style="flex:none">${t.action}</span><small>${t.project||'GERAL'}</small></div>
      ${!ehCliente() && filaLugar(t) ? `<span class="ia-chip" title="Ordem definida pelo cliente" onclick="event.stopPropagation();filaTodas('${t.client_id}')">${filaLugar(t)}</span>` : ''}
      ${ia && !ehCliente() ?'<span class="ia-chip">IA</span>':''}
      ${ehCliente() ? '' : `<span class="t-resp">${t.resp||''}</span>
      <span class="t-play ${sessAbertas[t.id]?'rodando':''}" role="button" onclick="event.stopPropagation();playDireto('${t.id}')">${icoPlay(!!sessAbertas[t.id])}</span>`}
    </button>`; }).join('') || '<div class="nota">Nada com esse filtro.</div>';
}
function playDireto(id){
  irPraMais(id);
  setTimeout(()=>{ const i = TAREFAS.findIndex(x=>x.id===id); if (i>=0) alternarPlay(i); }, 80);
}
function irPraTarefa(i){
  fecharJanela();
  gadsAbertos.tarefas = true; selecionada = i; renderFlip();
}
function irPraMais(id){
  if (window.REAL){
    const t = tasksReais.find(x => x.id === id);
    if (t){
      const nova = { id:t.id, nome:t.action, cara:caraDe(t),
        proj:`${t.clients?.name||'SD'} | ${t.project||'GERAL'}`, prazo:fmtD(t.date_cli||t.date_int),
        desc:t.obs||`Status: ${miniTexto(t)}.`, play:!!sessAbertas[t.id], real:t,
        resp:t.resp||'', st:t.status||'', ia:!!(driveMap[t.id] && driveMap[t.id].status!=='pausado'),
        acoes:[['Ver a tarefa','azul',`abrirTarefaReal('${t.id}')`],
               ['Trabalho','',`abrirTrabalho('${t.id}')`],
               ['Ver as peças','',`abrirArtesReais('${t.id}')`],
               ['Publicar','verde',`publicarTarefa('${t.id}')`]] };
      const j = TAREFAS.findIndex(x=>x.id===id);
      if (j>=0){ selecionada=j; } else { TAREFAS.pop(); TAREFAS.unshift(nova); selecionada=0; }
      fecharJanela(); gadsAbertos.tarefas = true; renderFlip(); return;
    }
  }
  fecharJanela(); toast('Abre ' + id + ' — mesmo padrão da caixa de tarefas.');
}
function alternarPlay(i){
  const t = TAREFAS[i];
  t.play = !t.play;
  if (typeof playReal === 'function') playReal(t);
  playFlash = { id: t.id, tipo: t.play ? 'play' : 'pause', n: ++playTick };
  selecionada = i;
  renderFlip();
}
function alternarPainel(p){ painel = painel===p ? null : p; renderFlip(); }
function layoutChatDesk(aberto, semAnim){
  const t = $('#telaHome'); if (!t) return;
  if (!ehDesk()) { t.style.left=''; t.style.width=''; t.style.marginLeft=''; t.style.top=''; return; }
  const off = document.documentElement.classList.contains('histFixa') ? (HIST_W + 8) : 0;
  const W = innerWidth - off, edge = Math.max(22,(W-1300)/2);
  const alvo = aberto ? {l:off+edge, w:W-2*edge} : {l:off+W/2-235, w:470};
  // foco: tudo fechado + chat em uso → o chat sobe até logo abaixo dos quadradinhos
  const algumaAberta = meusGadgets.some(id=>gadsAbertos[id]);
  const topo = (aberto && !algumaAberta) ? '132px' : '';
  if (semAnim){ t.style.transition='none'; }
  t.style.marginLeft='0'; t.style.left=alvo.l+'px'; t.style.width=alvo.w+'px'; t.style.top=topo;
  if (semAnim){ void t.offsetWidth; t.style.transition=''; }
}
function modoChat(liga){
  try{ if (arguments[0] && document.documentElement.classList.contains('app-movel')) fecharAppMovel(); }catch(e){}
  if (!liga){ atual = 'sd'; mostrarSug = false; window.IA_PERSONA_CONVERSA = null;   /* fechou a conversa: volta a ser a IA da própria pessoa */ try { const a = document.activeElement; if (a && /^(TEXTAREA|INPUT)$/.test(a.tagName)) a.blur(); } catch(e){} }   // fechou: o teclado desce e a tela volta inteira
  if (chat === liga) return;
  chat = liga; if (liga) window._chatAbriuEm = Date.now();
  document.documentElement.classList.toggle('emChat', liga);
  posicionarCfg();
  // abriu o chat → as caixas do topo minimizam numa linha só; fechou → voltam como estavam
  if (liga){ _gadsAntesChat = Object.assign({}, gadsAbertos); Object.keys(gadsAbertos).forEach(k=>gadsAbertos[k]=false); }
  else if (_gadsAntesChat){ Object.assign(gadsAbertos, _gadsAntesChat); _gadsAntesChat = null; }
  layoutChatDesk(liga);
  render();
}
function voltarConversas(){
  const eraZap = String(atual).startsWith('zap:');
  chat = false; atual = 'sd';
  if (eraZap){ gadsAbertos.zap = true; render(); return; }
  if (ehDesk()) painel = 'conversas'; else gadsAbertos.conversas = true;
  render();
}
function abrirFiltro(){ if (window.REAL){ abrirTarefasTodas(); return; } alternarPainel('filtro'); }
function htmlFiltro(){
  return `<div class="caixa painel invertida">
    ${cabPainel('Cada carinha é um humor da tarefa','filtro')}
    <div class="nota">Toque num humor pra filtrar a lista por ele (na PD de verdade).</div>
    <div class="rolo-interno">${Object.entries(HUMOR).map(([k,v])=>`<button class="ia-linha" style="width:100%" onclick="toast('Filtra a lista: só tarefas ${v}.')"><span>${cara(k,26)}</span><div class="c"><div class="d" style="color:var(--branco)">${v}</div></div></button>`).join('')}</div>
  </div>`;
}
function abrirChatCom(quem){
  if (atual !== quem) toast(`Você está falando com ${String(quem).split(' ')[0]} agora — a IA fica de fora.`);
  atual = quem; painel = null;
  if (gadsAbertos.conversas){ gadsAbertos.conversas = false; renderBoard(); }  // abriu a conversa, o box fecha na hora
  if (window.REAL){
    THREADS[quem] = THREADS[quem] || [];
    carregarDM(quem).then(msgs => { if (msgs){ THREADS[quem] = msgs; render(); } });
  } else if (!THREADS[quem]) {
    const c = CONVERSAS.find(x=>x.quem===quem) || {};
    THREADS[quem] = [
      { de:quem, t:c.ultima || 'Oi!', h:c.h || 'agora' },
      { t:`Posso responder por você e deixar registrado na tarefa ${c.tarefa||''}. Quer?`, h:'agora',
        acoes:[['Responde aí','verde',`toast('Respondi e registrei na tarefa.')`],['Eu respondo','','document.getElementById(&quot;campo&quot;).focus()']] },
    ];
  }
  if ($('#mundo').classList.contains('virado')){ $('#vConversa').classList.remove('oculto'); render(); $('#campoVerso')?.focus(); }
  else { modoChat(true); render(); }
}
// conversa com PESSOA é conversa de verdade: o chat da PD (tabela messages), sem a IA no meio
async function carregarDM(quem){
  const p = PERFIS.find(x => x.name === quem); if (!p) return null;
  try {
    const { data } = await sbR.from('messages').select('sender_id,body,created_at')
      .or(`and(sender_id.eq.${perfil.id},receiver_id.eq.${p.id}),and(sender_id.eq.${p.id},receiver_id.eq.${perfil.id})`)
      .order('created_at',{ascending:true}).limit(80);
    let limpoEm = 0; try { limpoEm = +localStorage.getItem('sd_dm_limpo_' + quem) || 0; } catch(e){}
    return (data||[]).filter(m => new Date(m.created_at).getTime() > limpoEm).map(m => {
      const dt = new Date(m.created_at);
      return { eu: m.sender_id === perfil.id ? 1 : 0,
        de: m.sender_id === perfil.id ? null : quem.split(' ')[0],
        t: String(m.body||'').replace(/</g,'&lt;'),
        h: `${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')} ${String(dt.getHours()).padStart(2,'0')}h${String(dt.getMinutes()).padStart(2,'0')}` };
    });
  } catch(e){ return null; }
}
async function enviarDM(quem, txt){
  if (String(quem).startsWith('zap:')) return zapEnviar(quem.slice(4), txt);
  const p = PERFIS.find(x => x.name === quem); if (!p) return 'Não achei essa pessoa no quadro.';
  const { error } = await sbR.from('messages').insert({ sender_id: perfil.id, receiver_id: p.id, body: txt });
  if (error) return 'Não entregou: ' + error.message;
  // tempo real, se a ponte do chat existir no servidor — silencioso se não
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    fetch('/pusher-chat.php', { method:'POST',
      headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
      body: JSON.stringify({ action:'send', channel:'private-chat-user-'+p.id,
        data:{ sender_id: perfil.id, sender_name: perfil.name, body: txt, created_at: new Date().toISOString() } }) }).catch(()=>{});
  } catch(e){}
  return null;
}
// tarefa cheia (página 3 do desenho)
function abrirTarefa(){
  const el = $('#tarefaCheia');
  el.classList.remove('oculto');
  setTimeout(()=>{ const c=el.querySelector('.tc-caixa'); if(c){ delete c.dataset.fio; fio(c); } }, 30);
  document.querySelectorAll('.fundo').forEach(f=>f.classList.add('fumado'));
  $('#telaHome').style.visibility = 'hidden';
  el.innerHTML = `
  <div class="caixa tc-caixa">
    <div class="tc-topo">
      <span style="margin-top:4px">${cara('piscada',26)}</span>
      <div style="flex:1">
        <div class="tc-id">SD-0023</div>
        <h3>Trocar os logos do material impresso</h3>
        <div class="tc-cli">CLIENTE FODÃO</div>
        <div class="tc-prazos"><b>No prazo 23/10/26</b><span>interno 19/09</span><span>cliente 22/09</span></div>
      </div>
      <button class="fechar" onclick="fecharTarefa()">✕</button>
    </div>
    <div class="tc-sec"><span class="ic"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V4h4.5v11.5H20V20z"/><path d="M8.5 8H11M8.5 12H11M13 15.5v-2.5M16.5 15.5v-2.5"/></svg></span><b>REFUGIO SELAH</b></div>
    <div class="tc-sec"><span class="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5.5 20c.7-4 3.3-6 6.5-6s5.8 2 6.5 6"/></svg></span>
      <span class="migalha"><b>JOICE</b> &gt; IA &gt; JUAN &gt; CLIENTE &gt; JOICE &gt; …</span></div>
    <div class="tc-rolo">
      <div class="evento"><span class="quando">18/09<br>18h32</span><div class="fala-ev">Joice: Estruturar vídeo extra com Marcus Araujo sobre demandas do século XXI e potencial imobiliário.</div></div>
      <div class="evento"><span class="quando">17/09<br>13h32</span><div class="fala-ev">Cliente: Estruturar vídeo extra com Marcus.</div></div>
      <div class="evento"><span class="quando">17/09<br>10h32</span><div class="fala-ev">IA: comecei a mudança, envio já já o material para a aprovação.</div></div>
    </div>
    <div class="tc-pe" id="tcPe"></div>
  </div>
  `;
  tcPe('botoes');
}
function fecharTarefa(){
  $('#tarefaCheia').classList.add('oculto'); $('#telaHome').style.visibility=''; render();
  if (_voltarLista){                       // veio da lista: volta pra ela, do mesmo ponto, com o mesmo filtro
    _voltarLista = false;
    abrirTarefasTodas();
    requestAnimationFrame(()=>{ const L = $('#jLista'); if (L) L.scrollTop = _jScroll; });
  }
}
function tcPe(modo){
  const el = $('#tcPe'); if (!el) return;
  const icone = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  if (modo==='botoes') el.innerHTML = `<div class="tc-botoes">
      <button class="btn" style="flex:1;justify-content:flex-start" onclick="tcPe('arquivos')">
        ${icone('<path d="M3.5 7.5v10a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5h-7l-2-2.5H5a1.5 1.5 0 0 0-1.5 1.5z"/>')}
        <span style="font-size:10.5px;letter-spacing:.09em">ARQUIVOS</span></button>
      <button class="btn" style="flex:1;justify-content:space-between" onclick="tcPe('cliente')">
        <span style="font-size:10.5px;letter-spacing:.09em">CLIENTE</span><span>›</span></button>
    </div>`;
  else if (modo==='arquivos') el.innerHTML = `<div class="gaveta">
      <button class="ico-acao" data-n="VOLTAR" style="flex:0 0 46px" onclick="tcPe('botoes')">${icone('<path d="M3.5 7.5v10a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5h-7l-2-2.5H5a1.5 1.5 0 0 0-1.5 1.5z"/>')}</button>
      <a class="link-arq" href="javascript:toast('Abre a pasta da tarefa no Drive.')">https://sd.sergioduh.com/aprovacao…………</a>
      <button class="ico-acao" data-n="EDITAR LINK" style="flex:0 0 46px" onclick="toast('Trocar ou tirar o link — edita aqui mesmo.')">${icone('<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5"/><path d="M18 3v4h-4M6 21v-4h4"/>')}</button>
    </div>`;
  else el.innerHTML = `<div class="gaveta">
      <button class="ico-acao" data-n="VER PEÇAS" onclick="abrirArtes(0)" title="Ver peças">${icone('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>')}</button>
      <button class="ico-acao" data-n="SUBIR PEÇAS" onclick="toast('Subir peças pra pasta da tarefa.')" title="Subir peças">${icone('<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>')}</button>
      <button class="ico-acao" data-n="PAUSAR" onclick="toast('Chamado PAUSAR enviado pra IA.')" title="Pausar trabalho">${icone('<path d="M9 5.5v13M15 5.5v13"/>')}</button>
      <button class="ico-acao" data-n="ENCERRAR" onclick="toast('Tarefa encerrada — vira ENTREGUE.')" title="Encerrar">${icone('<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>')}</button>
      <button class="ico-acao" data-n="ENVIAR PRO CLIENTE" onclick="toast('Lote enviado pro cliente aprovar — avisado por e-mail e push.')" title="Enviar pro cliente">${icone('<path d="M4 12h15M13 6l6 6-6 6"/>')}</button>
      <button class="ico-acao" style="flex:0 0 40px;border:none;box-shadow:none" onclick="tcPe('botoes')">‹</button>
    </div>`;
}
// ---------- chat ----------
// Microfone: tirado de cena por ordem do Sérgio (08/10). O ditado chegou a
// funcionar (Web Speech API, pt-BR), mas botão que às vezes serve é botão que
// atrapalha. Se um dia voltar, volta funcionando — não volta de enfeite.
// Shift+Enter quebra linha; Enter manda. Era um <input>, que não sabe o
// que é uma segunda linha — por isso o Shift+Enter virava Enter e o
// texto ia embora no meio da frase.
function teclaNoCampo(ev, mandar){
  if (ev.key !== 'Enter') return;
  if (ev.shiftKey || ev.altKey) return;        // deixa o navegador quebrar a linha
  if (ev.isComposing || ev.keyCode === 229) return;   // acento sendo montado
  ev.preventDefault();
  mandar();
}
// A caixa cresce com o texto até um teto, e encolhe quando esvazia.
function crescerCampo(el){
  if (!el) return;
  try { sincronizarManda(el); } catch(e){}
  el.style.height = 'auto';
  const teto = Math.round(innerHeight * 0.3);
  el.style.height = Math.min(el.scrollHeight, teto) + 'px';
  el.style.overflowY = el.scrollHeight > teto ? 'auto' : 'hidden';
}
function limparCampo(el){ if (!el) return; el.value=''; try { sincronizarManda(el); } catch(e){} el.style.height=''; el.style.overflowY='hidden'; }
function hAgora(){ const d=new Date(); return d.getHours()+'h'+String(d.getMinutes()).padStart(2,'0'); }
function comecarEspera(txt){
  pararEspera();
  const pesada = /reuni|ata|meet|call|alinhament|briefing/i.test(txt||'');
  const t0 = Date.now();
  _esperaT = setInterval(()=>{
    const el = document.getElementById('esperaNota'); if (!el) return;
    const s = Math.round((Date.now()-t0)/1000);
    if (s < 4) { el.textContent = pesada ? 'lendo as notas…' : 'pensando…'; return; }
    el.textContent = s < 10 ? `${s}s`
      : s < 25 ? (pesada ? `${s}s · lendo as notas no Drive` : `${s}s · pensando`)
      : s < 50 ? `${s}s · consulta pesada, ainda rodando`
      : `${s}s · se passar de 1min eu te aviso o que travou`;
  }, 1000);
}
function pararEspera(){ if (_esperaT){ clearInterval(_esperaT); _esperaT = null; } }
function ditar(){
  const b = document.getElementById('mic-b'), c = $('#campo');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR){ toast('Este navegador não dita. No celular, use o microfone do teclado.'); return; }
  if (_reco){ _reco.stop(); return; }
  const base = c.value ? c.value.replace(/\s*$/, ' ') : '';
  const r = _reco = new SR(); r.lang = 'pt-BR'; r.interimResults = true; r.continuous = true;
  r.onresult = ev => { let t=''; for (let i=0;i<ev.results.length;i++) t += ev.results[i][0].transcript;
    c.value = base + t; if (typeof crescerCampo==='function') crescerCampo(c); };
  r.onerror = ev => { if (ev.error==='not-allowed') toast('Libera o microfone no navegador pra ditar.'); };
  r.onend = () => { _reco = null; if (b) b.style.color=''; c.focus(); };
  if (b) b.style.color = '#E5484D';
  try { r.start(); } catch(e){ _reco = null; if (b) b.style.color=''; }
}
function enviar(micou, doVerso){
  const txt = $('#campo').value.trim(); if (!txt) { if(!doVerso) $('#campo').focus(); return; }
  if (window._maestroCorrigindo){ limparCampo($('#campo')); maestroEnviar(txt, window._maestroCorrigindo); return; }
  if (window.PDCK && window.REAL && !doVerso && !window._pdckSeguir && atual === 'sd' && !(window.NT && NT.ativa)){   // lista colada: "é uma lista de tarefas?"
    const rl = PDCK.detecta(txt);
    if (rl.ok && rl.modo === 'marc'){ PDCK.perguntaChat(rl, () => criarChecklistChat(rl), () => { window._pdckSeguir = true; try { enviar(micou, doVerso); } finally { window._pdckSeguir = false; } }); return; }
  }
  limparCampo($('#campo'));
  if (window.NT && NT.ativa && typeof ntResponder === 'function'){ ntResponder(txt); return; }   // criando tarefa pelo chat: a IA pergunta, a pessoa responde
  if (!chat && !doVerso) { chat = true; layoutChatDesk(true); }
  const th = THREADS[atual] = THREADS[atual] || [];
  if (atual === 'sd') guardarSlot();
  if (String(atual).startsWith('zap:')){            // WhatsApp: sai na hora, sem "pensando" nem espera
    th.push({ eu:true, t:esc(txt).replace(/\n/g,'<br>'), h:hAgora() + ' · enviando…' });
    somMandei(); render();
    const k = atual.slice(4);
    zapEnviar(k, txt).then(erro => { if (erro){ th.push({ t:`<i style="opacity:.7">${erro}</i>`, h:hAgora() }); render(); } });
    return;
  }
  th.push({ eu:true, t:esc(txt).replace(/\n/g,'<br>'), h:hAgora(), mic:!!micou }, { espera:true });
  somMandei();
  render();
  comecarEspera(txt);
  setTimeout(async ()=>{
    let r;
    if (atual !== 'sd' && window.REAL){
      // pessoa é pessoa: entrega a DM e pronto — a IA não entra nessa conversa
      const erro = await enviarDM(atual, txt);
      th.pop();
      pararEspera();
      if (erro) th.push({ t:`<i style="opacity:.7">${erro}</i>`, h:hAgora() });
      else somMandei();
      render(); return;
    }
    if (atual === 'sd'){ try { r = await responder(txt); }
      catch(e){ r = window.REAL
        ? { t:'<i>Não consegui falar com a IA agora (' + esc(String(e && e.message || e).slice(0,120)) + '). Nada foi alterado — manda de novo.</i>' }
        : resposta(txt); } }
    else r = { de:atual, t:'Fechado! Deixei anotado aqui na tarefa.' };
    pararEspera();
    th.pop(); th.push(Object.assign({ h:hAgora() }, r)); somChegou(); render();
    const sl = SLOTS.find(x => x.th === th);
    if (sl && sl === slotAtual && atual === 'sd') salvarThread();
    else if (sl) salvarThreadNuvem(sl);
  }, 900);
}
function resposta(txt){
  const t = txt.toLowerCase();
  if (/quanto|falta|status|andamento|como (tá|ta|está|esta)/.test(t)) return {
    t:'O press do Terras está <b>com a IA, produção r1</b> — começou 9h15, últimas peças sendo exportadas. Pelo ritmo, TERMINEI em ~40 min. Aí eu reviso e te chamo pra bênção.',
    acoes:[['Ver as peças','verde','abrirArtes(0)'],['Me avisa no TERMINEI','','toast(\'Aviso + som + push quando ela terminar.\')']] };
  if (/novo|nova|cria|job|press|post|arte|campanha/.test(t)) return {
    t:'Feito. <b>SD-0431 criada — VF Empreendimentos.</b><br>Pasta no Drive pronta, briefing gravado e chamado PRODUZIR enviado pra IA por e-mail. Te aviso no TERMINEI.',
    acoes:[['Ver a tarefa','verde','modoChat(false);abrirTarefa()'],['Pausar IA','','toast(\'Chamado PAUSAR enviado.\')']] };
  if (/atrasad|prazo|atraso/.test(t)) return {
    t:'Dois pontos pedem atenção: <b>Site da Maria Rita</b> — cliente parado há 3 dias — e <b>Jorge Arantes</b> esperando aprovação desde terça.',
    acoes:[['Cobrar os dois','laranja','toast(\'Cobranças enviadas, com delicadeza.\')'],['Deixar pra segunda','','toast(\'Anotado. Cobro segunda às 9h.\')']] };
  if (/ia|dot|claude/.test(t)) return {
    t:'O Dot está com 2 tarefas (uma em correção r2) e entregou a última há 1 h. Eu revisei 8 peças hoje e segurei 3 apontamentos pra sua bênção.',
    acoes:[] };
  return {
    t:`Anotei: “${txt}”. Quer que eu vire isso numa tarefa com pasta e chamado pra IA?`,
    acoes:[['Cria a tarefa','verde','THREADS.sd.push(Object.assign({h:hAgora()},resposta(\'cria job novo\')));render()'],['Só anota','','toast(\'Guardado no caderno do dia.\')']] };
}
function fundoLista(){
  const alb = (FUNDOS.albuns||[]).find(a => a.id === fundoCfg.album);
  if (alb && alb.imagens.length) return alb.imagens;
  if (!fundoCfg.album) return [];
  try { const c = JSON.parse(localStorage.getItem('sd_fundo_lista')||'{}'); if (c.album === fundoCfg.album && c.imagens && c.imagens.length) return c.imagens; } catch(e){}
  return [];
}
function proximaUrlFundo(){
  const L = fundoLista(); if (!L.length) return null;
  if (fundoCfg.modo === 'fixo') return L[Math.min(fundoCfg.idx||0, L.length-1)];
  fundoAlbIdx = (fundoAlbIdx + 1) % L.length; return L[fundoAlbIdx];
}
function trocarFundo(){
  if (typeof fundoDesligado!=='undefined' && fundoDesligado) return;
  if (fundoCfg.cor) return;   // fundo de cor lisa: não baixa imagem nenhuma
  const fd = document.querySelector('.fundo');
  if (fd && fd.classList.contains('fumado')) return;   // escondido: não gasta rede nem memória
  const A = $('#bgA'), B = $('#bgB');
  const urlAlb = proximaUrlFundo();
  if (urlAlb && urlAlb === _fundoAtual && fundoCfg.modo === 'fixo') return;
  if (!urlAlb) fundoN = fundoN % 30 + 1;
  // sonda a orientação pela MINIATURA (w=300, ~15 KB) antes de baixar a foto grande (1–2 MB): sem isso, até 14 fotos grandes por troca
  if (urlAlb && tentativasFundo < 14 && /\/arte\.php\?/.test(urlAlb)){
    const sonda = new Image();
    sonda.onload = () => {
      const errada = (ehDesk() && sonda.naturalHeight > sonda.naturalWidth * 1.1) || (!ehDesk() && sonda.naturalWidth > sonda.naturalHeight * 1.1);
      if (errada){ tentativasFundo++; _fundoAtual = urlAlb; trocarFundo(); } else carregarFundoGrande(urlAlb);
    };
    sonda.onerror = () => carregarFundoGrande(urlAlb);
    sonda.src = urlAlb.replace(/([?&])w=\d+/, '$1w=300');
    return;
  }
  carregarFundoGrande(urlAlb);
}
function carregarFundoGrande(urlAlb){
  const A = $('#bgA'), B = $('#bgB');
  const img = new Image();
  img.onload = () => {
    if (urlAlb && tentativasFundo < 14 && ((ehDesk() && img.naturalHeight > img.naturalWidth * 1.1) || (!ehDesk() && img.naturalWidth > img.naturalHeight * 1.1))){ tentativasFundo++; _fundoAtual = urlAlb; trocarFundo(); return; }   // formato errado pro aparelho: pula
    tentativasFundo = 0; _fundoAtual = urlAlb || '';
    const entra = ladoBg ? A : B, sai = ladoBg ? B : A;
    ladoBg = !ladoBg;
    entra.style.backgroundImage = `url('${img.src}')`;
    entra.classList.add('on'); sai.classList.remove('on');
  };
  img.onerror = () => { if (tentativasFundo++ < 3) { if (!urlAlb) fundoN = fundoN % 30 + 1; trocarFundo(); } };
  let src = urlAlb || (BASE + 'intro-sd-' + fundoN + '.webp');
  if (!urlAlb && ehCliente() && window._capasCatum && _capasCatum.length && (fundoN % 2 === 0)) src = _capasCatum[Math.floor(fundoN / 2) % _capasCatum.length];
  img.src = src;
}
function carregarCapasCatum(){ try { escolaListaDrive().then(l => { window._capasCatum = (l && l.length ? l : ESCOLA_LOCAL.map(escolaLocal)).map(x => x.src).filter(Boolean); }).catch(() => {}); } catch(e){} }
function trocarFrase(){
  const f = $('#fraseEl'); if (!f) { frase = (frase+1)%FRASES.length; return; }
  f.classList.remove('on');
  setTimeout(()=>{ frase = (frase+1)%FRASES.length; const g=$('#fraseEl'); if(g){ g.innerHTML = FRASES[frase]; g.classList.toggle('longa', FRASES_LG[frase]); g.classList.add('on'); } }, 2500);
}
// ---------- barra de rolagem elegante do chat (desk) ----------
function atualizarBarra(){
  const bc = $('#barraChat'); if (!bc) return;
  const r = $('#rolo');
  if (!ehDesk() || !chat || !r || r.scrollHeight <= r.clientHeight + 4){ bc.classList.remove('on'); return; }
  const cp = r.getBoundingClientRect();
  const topo = cp.top + 4, alt = cp.height - 8;
  const th = Math.max(52, alt * r.clientHeight / r.scrollHeight);
  const y = topo + (alt - th) * (r.scrollTop / (r.scrollHeight - r.clientHeight));
  bc.style.top = y + 'px'; bc.style.height = th + 'px';
  bc.classList.add('on');
}
function alternarFrases(){ fraseDesligada = !fraseDesligada; try{ localStorage.setItem('sd_frase_off', fraseDesligada?'1':'0'); }catch(e){} window._chavePalco = ''; try { render(); } catch(e){} }
// fundo de COR lisa (terceira opção dos Fundos): guardado em fundoCfg.cor
function aplicarCorFundo(){ const f = document.querySelector('.fundo'); if (!f) return;
  if (fundoCfg.cor){ f.style.background = fundoCfg.cor; f.querySelectorAll('.img').forEach(i => i.style.display = 'none'); }
  else { f.style.background = ''; f.querySelectorAll('.img').forEach(i => i.style.display = ''); } }
function aplicarFundoFlag(){ const f=document.querySelector('.fundo'); if (f) f.style.display = fundoDesligado ? 'none' : ''; aplicarCorFundo(); }
function proximoFundo(){
  fundoDesligado = false; try{localStorage.setItem('sd_fundo_off','0');}catch(e){}
  aplicarFundoFlag(); fundoForcado = true;
  document.querySelectorAll('.fundo').forEach(f=>f.classList.remove('fumado'));
  trocarFundo();
}
function alternarFotos(){
  fundoDesligado = !fundoDesligado;
  try{localStorage.setItem('sd_fundo_off', fundoDesligado?'1':'0');}catch(e){}
  aplicarFundoFlag();
}
function abrirMenuCtx(x,y){
  const m = $('#menuCtx'); if (!m) return;
  m.style.transform=''; m.style.transition=''; m.style.animation=''; m.classList.remove('entra');
  m.innerHTML = `
    <div class="puxador"></div>
    <div class="mini">APARÊNCIA</div>
    ${ehDesk()&&!ehCliente()?'<button onclick="fecharMenuCtx();abrirPicker()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/></svg>Configurar área de trabalho…</button>':''}
    <button onclick="fecharMenuCtx();abrirFundos()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/></svg>Fundos…</button>
    <button onclick="fecharMenuCtx();alternarFrases()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10M7 12h10M7 17h6"/></svg>${fraseDesligada?'Ligar':'Desligar'} frases inspiracionais</button>
    <button onclick="fecharMenuCtx();alternarTema()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>Inverter dia e noite</button>
    <div class="sep"></div>
    <div class="mini">A IA</div>
    <button onclick="fecharMenuCtx();abrirHabilidades()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/></svg>Habilidades…</button>
    <button onclick="fecharMenuCtx();alternarSom()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>${somLigado?'Desligar':'Ligar'} som</button>
    <button onclick="fecharMenuCtx();avisosSituacao()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>Avisos (Push)…</button>
    ${window.pdRel && !ehCliente() ? `<button onclick="fecharMenuCtx();alternarRelogio()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${window.pdRel.desligado() ? 'Abrir o relógio' : 'Fechar o relógio'}</button>` : ''}
    ${(window.REAL && typeof temIA==='function' && aindaNao(()=>temIA(),false)) ? '<button onclick="fecharMenuCtx();abrirTour(true)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5M12 17h.01"/></svg>Entenda a plataforma</button>' : ''}
    <div class="sep"></div>
    <button onclick="location.reload()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>Atualizar o navegador</button>
    ${window.REAL?'<button onclick="fecharMenuCtx();sairConta()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>Log Off PD</button>':''}
    <div class="sep"></div>
    <button onclick="fecharMenuCtx();toast('pontodot '+(window.SD_VERSAO||'')+' — o estúdio inteiro numa tela.')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>Ver versão · ${(window.SD_VERSAO||'').split(' ')[0]}</button>`;
  m.classList.remove('oculto');
  if (!ehDesk()){                       // folha de baixo: o CSS manda, não as coordenadas
    m.classList.add('folha'); m.style.left=''; m.style.top=''; void m.offsetWidth; m.classList.add('entra'); setTimeout(()=>m.classList.remove('entra'),340); return;
  }
  m.classList.remove('folha');
  const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.min(x, innerWidth - mw - 10) + 'px';
  m.style.top  = Math.min(y, innerHeight - mh - 10) + 'px';
}
function alternarRelogio(){ if (!window.pdRel) return; const off = window.pdRel.alterna(); toast(off ? 'Relógio fechado. Para voltar: botão direito > Abrir o relógio.' : 'Relógio aberto.'); }
function fecharMenuCtx(){ const m=$('#menuCtx'); if (m){ m.classList.add('oculto'); } }
// o show de frases+fotos só roda com a tela vazia: abriu qualquer coisa, para
function telaOcupada(){
  return chat || !!painel || selecionada>=0 || (histAberto && !histFixo) || pickerAberto
    || !$('#tarefaCheia').classList.contains('oculto')
    || !$('#janela').classList.contains('oculto')
    || !$('#arteView').classList.contains('oculto')
    || $('#mundo').classList.contains('virado')
    || meusGadgets.some(id=>gadsAbertos[id]);
}
