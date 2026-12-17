// Pontodot · Cliente coringa e a IA de cada pessoa (funções). Saiu do index.html na divisão por assunto; edite aqui.
// ---- CLIENTE CORINGA: a conta de cliente da PD entra como qualquer cliente, para testar antes de liberar ----
function coringaBarra(){
  let b = document.getElementById('coringaBar'); if (!(perfil && perfil.coringa && ehCliente())){ if (b) b.remove(); return; }
  if (!b){ b = document.createElement('button'); b.id = 'coringaBar'; b.type = 'button'; b.onclick = coringaTroca; b.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:420;padding:9px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(20,21,26,.88);color:#fff;font:600 12px system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);max-width:92vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'; document.body.appendChild(b); }
  const casa = perfil.coringa_casa && perfil.client_id === perfil.coringa_casa; b.textContent = (casa ? 'Conta coringa' : 'Vendo como ' + ((window.CLIENTE_ROW && CLIENTE_ROW.name) || 'cliente')) + ' · trocar cliente';
}
async function coringaTroca(){
  try { const { data, error } = await sbR.rpc('pd_coringa_clientes'); if (error) throw error;
    abrirJanela(`<h3>Ver como cliente</h3><div class="nota" style="text-transform:none;letter-spacing:0;margin:0 0 6px">Escolha um cliente para ver a plataforma exatamente como ele vê, com a IA de atendimento dele. O WhatsApp fica fora no modo coringa.</div>` +
      (data || []).map(c => `<button class="ia-linha" style="width:100%" onclick="coringaEntra('${c.id}')">${logoCliente(c.name, 30)}<div class="c"><div class="n">${esc(c.name)}</div><div class="d">${c.atual ? 'você está aqui' : c.casa ? 'a sua conta' : 'entrar como este cliente'}</div></div></button>`).join(''), true);
  } catch(e){ toast('Não consegui listar os clientes (o SQL v193 já rodou?).'); }
}
async function coringaEntra(id){ try { const { error } = await sbR.rpc('pd_coringa_entrar', { p_client: id }); if (error) throw error; toast('Trocando de cliente…'); setTimeout(() => location.reload(), 500); } catch(e){ toast(e.message || 'Não consegui trocar agora.'); } }
function filaPdf(cid){
  cid = cid || perfil.client_id; const f = filaDe(cid), nome = (clientesReais.find(c => c.id === cid) || window.CLIENTE_ROW || {}).name || '';
  const tab = (arr, fn) => `<table>${arr.map((t, i) => `<tr><td>${fn(t, i)} ${esc(t.action)}</td><td>${t.date_cli ? fmtD(t.date_cli) : ''}</td></tr>`).join('')}</table>`;
  const sec = (tit, arr, fn) => arr.length ? `<h2>${tit}</h2>${tab(arr, fn)}` : '';
  pdfDoc('Pedidos', 'Fila e prioridades', nome,
    sec('Em produção agora', f.agora, () => '') + sec('Fila de prioridades', f.prio, (t, i) => `<b>${i + 1}º</b>`) + sec('Fila', f.fila, (t, i) => `<b>${f.prio.length + i + 1}º</b>`) + sec('Com o cliente', f.comvc, t => t.status === 'DELEGADA' ? '<span class="cp p">esperando</span>' : '<span class="cp">aprovado</span>')
    || '<p>Nenhum pedido aberto.</p>', { rotulo:'Pedidos', nota:'Informações confidenciais, de uso restrito à agência e ao cliente indicados.' });
}
// o admin de clientes do SD, na roupa nova
async function abrirClientesAdmin(){
  let cls = [];
  try { const { data } = await sbR.from('clients').select('id,name,color,logo_url,active').order('name'); cls = data || []; } catch(e){}
  const ativos = cls.filter(c=>c.active!==false);
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Clientes</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
    </div>
    <div class="nota" style="margin:2px 0 10px">${ativos.length} ativos · toque num pra ver as tarefas dele</div>
    <div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none">
      ${ativos.map(c=>{
        const abertas = tasksReais.filter(t=>t.client_id===c.id);
        const atr = abertas.filter(ehAtrasada).length;
        const nome = (c.name||'').replace(/'/g,'’');
        const rep = PERFIS.find(p => p.client_id === c.id);
        return `<div class="t-linha" style="cursor:default">
          ${c.logo_url?`<img src="${c.logo_url}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">`
            :`<span class="av" style="width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-size:10px;font-weight:700;flex-shrink:0;background:${c.color||'rgba(127,127,127,.25)'};color:#fff">${(c.name||'?').slice(0,2).toUpperCase()}</span>`}
          <div class="t-main"><span class="nome" style="flex:none">${c.name}</span>
            <small>${abertas.length} aberta${abertas.length===1?'':'s'}${atr?` · ${atr} atrasada${atr===1?'':'s'}`:''}${rep?` · ${rep.name.split(' ')[0]} responde`:''}</small></div>
          <button class="btn" style="min-height:34px" title="Cadastro completo do cliente" onclick="abrirCadastroCliente('${esc(c.id)}')">${icoMini('externo',13)} cadastro</button>
          <button class="btn" style="min-height:34px" onclick="fecharJanela();abrirTodasCliente('${nome}')">tarefas</button>
          ${rep?`<button class="btn" style="min-height:34px" title="Conversar com ${rep.name.split(' ')[0]}" onclick="fecharJanela();abrirChatCom('${rep.name.replace(/'/g,'’')}')">${icoMini('balao',14)} conversar</button>`:''}
        </div>`;
      }).join('') || '<div class="nota">Nenhum cliente ativo encontrado.</div>'}
    </div>
  </div>`, true);
}
// a equipe do SD — ver e falar
// a IA de cada pessoa da equipe (vem da lista "Inteligências de Catum")
function iaDe(p){ try { return ((IACASA.d && IACASA.d.ias) || []).find(i => i.id === p.id) || null; } catch(e){ return null; } }
function escolherFuncao(k){ jeito.diretas = jeito.diretas || {}; jeito.diretas.funcao_principal = k; guardarJeito(); pintarJeito(); }
function funcaoPrincipal(p){ const eu = !p || (perfil && p.id === perfil.id); const f = eu && jeito && jeito.diretas && jeito.diretas.funcao_principal; return f || (((p||{}).funcoes||[])[0]) || null; }
function arquetipoDaPessoa(p){ const fp = (!p || (perfil && p.id === perfil.id)) && jeito && jeito.diretas && jeito.diretas.funcao_principal; if (fp && FUNCAO_ARQUETIPO[fp]) return FUNCAO_ARQUETIPO[fp];
  const fs = (p && p.funcoes) || []; const c = {}; fs.forEach(f => { const a = FUNCAO_ARQUETIPO[f]; if (a) c[a] = (c[a] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || null; }
function iasDoTime(){ try { return ((IACASA.d && IACASA.d.ias) || []).filter(i => i.id !== (perfil && perfil.id)); } catch(e){ return []; } }
   // papéis da PD
function iaRodada(){
  const pool = ((UNIVERSO && UNIVERSO.characters) || []).filter(c => !IA_RESERVADAS.includes(c.id));
  const cont = {}; pool.forEach(c => cont[c.id] = 0);
  iasDoTime().forEach(i => { if (i.personagem in cont) cont[i.personagem]++; });
  const min = pool.length ? Math.min(...Object.values(cont)) : 0;
  return { cont, min };
}
function iaOcupada(id){ if (ehCliente()) return false; if (IA_RESERVADAS.includes(id)) return true; const r = iaRodada(); return (r.cont[id] || 0) > r.min; }
function donoDaIA(id){ return iasDoTime().find(i => i.personagem === id) || null; }
function recomendarIA(p){
  const arq = arquetipoDaPessoa(p || perfil); if (!arq || !UNIVERSO) return null;
  const cs = (UNIVERSO.characters || []).filter(c => c.narrative_archetype === arq);
  const livre = c => !iaOcupada(c.id);
  return cs.find(livre) || (UNIVERSO.characters || []).find(livre) || null;   // nunca sugere IA que já é de colega
}
function avisoIARepetida(id){   // texto curto pra tela de escolha; null se está tudo bem
  const d = donoDaIA(id); if (!d || !iaOcupada(id)) return null;
  const c = (UNIVERSO?.characters || []).find(x => x.id === id), r = recomendarIA(perfil);
  return `${c ? c.name : id} já trabalha com ${esc(d.dona || 'alguém do time')}. ` + (r && r.id !== id ? `Pelo seu ofício, <b>${esc(r.name)}</b> (${esc(r.especialidade || r.profile_title || '')}) combina mais — cada pessoa do time tem uma IA só sua.` : 'Escolha outra.');
}
async function recomendacaoSemanal(){
  try {
    if (!window.REAL || ehCliente() || !temIA() || !perfil) return;
    const nasceu = Date.parse(jeito.nasceu_em || 0) || 0; if (!nasceu || Date.now() - nasceu < 7 * 864e5) return;
    let ja = null; try { ja = localStorage.getItem('sd_recom_ia'); } catch(e){} if (ja) return;   // uma vez só, decidido é decidido
    await (IACASA.d ? Promise.resolve() : iasCarrega()); if (!UNIVERSO) return;
    const atual = personagemAtual(); if (!atual) return;
    const arq = arquetipoDaPessoa(perfil); if (!arq || arq === atual.narrative_archetype) return;   // combina: nada a dizer
    const dono = donoDaIA(atual.id); if (!dono) return;                                          // IA única no time: respeita
    const r = recomendarIA(perfil); if (!r || r.id === atual.id) return;
    const primeiro = (perfil.name || '').split(' ')[0];
    abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:22px 20px 18px;max-width:560px;margin:0 auto">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><img src="/pd/personagens/gigi/avatar.jpg" style="width:38px;height:38px;border-radius:50%;object-fit:cover"><div><b style="display:block;font-size:13px">Gigi, da Escola Pontodot</b><small style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.55">um verde, uma semana depois</small></div></div>
      <p style="font-size:14.5px;line-height:1.55;margin:0 0 10px">${esc(primeiro)}, já faz uma semana que ${esc(atual.name)} trabalha com você. Pelo que a gente viu, o seu trabalho é mais <b>${esc(arq === 'Estrategista' ? 'estratégia e campanha' : arq === 'Criador' ? 'criação' : arq === 'Realizador' ? 'operação e gestão' : 'atendimento e relação')}</b> — e esse é o ofício de <b>${esc(r.name)}</b> (${esc(r.especialidade || r.profile_title || '')}).</p>
      <p style="font-size:14.5px;line-height:1.55;margin:0 0 14px">${esc(atual.name)}, que manda bem em ${esc(atual.especialidade || atual.profile_title || '')}, já trabalha com ${esc(dono.dona || 'outra pessoa do time')}. Trocar ajuda todas as IAs de Catum a aprender com quem faz cada coisa. Quer?</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn cheio" style="background:var(--verde)" onclick="try{localStorage.setItem('sd_recom_ia','trocou')}catch(e){};fecharJanela();abrirFicha('${esc(r.id)}','minhaia')">Conhecer ${esc(r.name)} e trocar</button>
        <button class="btn" onclick="try{localStorage.setItem('sd_recom_ia','ficou')}catch(e){};fecharJanela();toast('Combinado: ${esc(atual.name)} fica com você.')">Fico com ${esc(atual.name)}</button>
      </div></div>`);
  } catch(e){}
}
function iaChip(p, t){ const ia = iaDe(p); if (!ia) return ''; return `<span style="display:inline-flex;align-items:center;gap:5px;vertical-align:middle"><img src="/icone-ia.php?p=${encodeURIComponent(ia.personagem)}&s=48" alt="" style="width:${t||16}px;height:${t||16}px;border-radius:50%;object-fit:cover"><span>IA ${esc(ia.nome)}</span></span>`; }
function iaGarante(){ if (window.REAL && !IACASA.d && !IACASA.msg && !IACASA.indo){ IACASA.indo = true; iasCarrega(); } }
// Conversar com QUALQUER IA de Catum (a sua, a de um colega ou uma das fixas): a mesma conversa da PD, respondida por ela.
function abrirChatIAcasa(persona, nome, minha){
  window.IA_PERSONA_CONVERSA = minha ? null : String(persona || '').toLowerCase();
  try { fecharJanela(); } catch(e){}
  abrirChatComSaudacao();
  window.IA_PERSONA_CONVERSA = minha ? null : String(persona || '').toLowerCase();   // abrir a conversa pode ter zerado
  if (!minha) toast('Você está falando com ' + nome + '. Ao fechar a conversa, volta a ser a sua IA.');
}
// EQUIPE = todo mundo que trabalha na PD, numa lista só. Embaixo do nome, o que cada um é:
//   humano | IA conectada · equipe · Fulano | IA conectada · cliente · Fulano | IA de Catum · equipe · Fulano
// O que não é IA de trabalho (conexão técnica, maestro) fica na lista pequena do fim.
function equipeLinhaIA(ia, minha){
  return `<div class="t-linha" style="cursor:default">
    <img src="/icone-ia.php?p=${encodeURIComponent(ia.personagem)}&s=64" alt="" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex:0 0 32px">
    <div class="t-main"><span class="nome" style="flex:none">${esc(ia.nome)}</span>
      <small style="opacity:.7">${esc(ia.rotulo || ('IA de Catum · equipe · ' + String(ia.dona || '').split(' ')[0]))}${ia.titulo ? ' · ' + esc(ia.titulo) : ''}</small></div>
    <button class="btn" style="min-height:34px" title="Conversar com ${esc(ia.nome)}" onclick="abrirChatIAcasa('${esc(ia.personagem)}','${esc(String(ia.nome).replace(/'/g, '’'))}',${minha ? 'true' : 'false'})">${icoMini('balao',14)} conversar</button>
  </div>`;
}
function abrirEquipe(){
  iaGarante();
  const meu = (perfil?.name||'');
  const Q = (!ehCliente() && window.IAS_QUEM) || { pessoas:[], tecnicas:[] };
  const catum = Q.pessoas.filter(i => i.tipo === 'catum'), conect = {}; Q.pessoas.filter(i => i.tipo === 'conectada' && i.perfil_id).forEach(i => conect[i.perfil_id] = i);
  const deCliente = Q.pessoas.filter(i => i.tipo === 'conectada' && i.lado === 'cliente');
  const catumPerfis = new Set(catum.map(i => i.perfil_id).filter(Boolean));
  const semPessoa = Q.pessoas.filter(i => i.tipo === 'conectada' && i.lado === 'equipe' && !i.perfil_id);   // conectadas que o admin ainda não colocou na equipe
  const linhaSimples = (nome, rot) => `<div class="t-linha" style="cursor:default">${avatarImg(nome, null, 32)}<div class="t-main"><span class="nome" style="flex:none">${esc(nome)}</span><small style="opacity:.7">${esc(rot)}</small></div></div>`;
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Equipe</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
    </div>
    <div class="nota" style="margin:2px 0 10px">humanos e IAs, todo mundo que trabalha na PD: passe tarefa ou converse com qualquer um</div>
    <div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none">
      ${equipeParaMim().filter(p => !catumPerfis.has(p.id)).map(p=>{   // a IA de Catum que já tem perfil aparece logo abaixo da dona, não solta na lista
        const pn = p.name.split(' ')[0];
        const minhas = tasksReais.filter(t=>ehDe(t,p));
        const atr = minhas.filter(ehAtrasada).length;
        const nome = p.name.replace(/'/g,'’');
        const ci = conect[p.id], tipo = ci ? ci.rotulo : (p.eh_ia ? 'IA conectada · equipe' : 'humano');
        return `<div class="t-linha" style="cursor:default">
          ${avatarImg(p.name, p.avatar_url, 32)}
          <div class="t-main"><span class="nome" style="flex:none">${p.name}${p.name===meu?' <small style="opacity:.5">(você)</small>':''}</span>
            <small style="opacity:.7">${esc(tipo)}</small>
            ${ehCliente() ? '' : `<small>${minhas.length} tarefa${minhas.length===1?'':'s'} aberta${minhas.length===1?'':'s'}${atr?` · ${atr} atrasada${atr===1?'':'s'}`:''}</small>`}</div>
          ${ehCliente() ? '' : `<button class="btn" style="min-height:34px" onclick="fecharJanela();abrirTodasResp('${esc(chaveDe(p))}')">tarefas</button>`}
          ${p.name===meu?'':`<button class="btn" style="min-height:34px" title="Conversar com ${pn}" onclick="fecharJanela();abrirChatCom('${nome}')">${icoMini('balao',14)} conversar</button>`}
        </div>` + (catum.filter(i => i.dona_id === p.id).map(i => equipeLinhaIA(i, perfil && p.id === perfil.id)).join(''));
      }).join('') + semPessoa.map(i => linhaSimples(i.nome, i.rotulo + ' · ainda não recebe tarefa')).join('') + deCliente.map(i => linhaSimples(i.nome, i.rotulo + (i.cliente ? ' · ' + i.cliente : ''))).join('') || '<div class="nota">Equipe ainda carregando…</div>'}
    </div>
  </div>`, true);
}
// o cadastro completo (admin do cliente) mora no SD do verso
function abrirCadastroCliente(cid){
  fecharJanela();
  const m = $('#mundo');
  // o app do verso pode ainda estar carregando: tenta até ele ter os clientes na mão
  const vai = (n=0)=>{ let ok = false;
    try { const w = $('#appFrame')?.contentWindow;
      if (w && typeof w.openClientDetail === 'function' && w.eval('Array.isArray(clients) && clients.length > 0')){ w.openClientDetail(cid); ok = true; } } catch(e){}
    if (!ok && n < 40) setTimeout(()=>vai(n+1), 300);
    else if (!ok) toast('O cadastro não abriu — gira o S e abre o cliente por lá.');
  };
  if (!m.classList.contains('virado')){ virarJa(); setTimeout(()=>vai(), 250); } else vai();
}
function abrirTodasResp(r){ fT.resp = r; guardarFiltro(); abrirTarefasTodas(); }
function abrirTodasCliente(c){ fT.cli = c; guardarFiltro(); abrirTarefasTodas(); }
function salvarGadgets(){ try { localStorage.setItem('sd_gadgets', JSON.stringify(meusGadgets)); } catch(e){} }
function abrirPicker(){ if (!ehDesk() || ehCliente()) return;
  if (pickerAberto){ const el = document.querySelectorAll('.picker-veu,.picker-pop'); if (el.length){ el.forEach(x => x.classList.add('saindo')); $('#cluster')?.classList.remove('esc'); clearTimeout(window._pkSai); window._pkSai = setTimeout(() => { pickerAberto = false; render(); }, 280); return; } }
  pickerAberto = !pickerAberto; $('#cluster')?.classList.toggle('esc', pickerAberto); render(); }
function alternarGadget(id){
  if (GADGETS[id].fixo) return;
  meusGadgets = meusGadgets.includes(id) ? meusGadgets.filter(x=>x!==id) : [...meusGadgets, id];
  salvarGadgets(); renderFlip();
}
function tirarGadget(id){ meusGadgets = meusGadgets.filter(x=>x!==id); salvarGadgets(); renderFlip(); }
   // no desk as caixas nascem fechadas; abre quem você quiser
function renderDetalheDesk(){
  const dp = $('#detPop'); if (!dp) return;
  const mostra = ehDesk() && selecionada>=0 && gadsAbertos.tarefas;
  if (!mostra){ dp.classList.add('oculto'); dp.innerHTML=''; return; }
  dp.innerHTML = htmlDetalhe(TAREFAS[selecionada]);
  dp.classList.remove('oculto');
  requestAnimationFrame(()=>{
    const gad = document.querySelector('.gad[data-fk="gad-tarefas"]');
    const sel = gad && gad.querySelector('.t-linha.sel');
    if (!gad) return;
    const g = gad.getBoundingClientRect();
    const a = (sel||gad).getBoundingClientRect();
    const h = dp.offsetHeight;
    dp.style.left = Math.min(g.right + 14, innerWidth - 396) + 'px';
    dp.style.top  = Math.max(74, Math.min(a.top - 14, innerHeight*0.46 - h - 8, innerHeight - h - 20)) + 'px';
  });
}
function histWMax(){ return Math.max(344, Math.min(1000, innerWidth - 320)); }
function aplicarHistW(){
  HIST_W = Math.max(280, Math.min(histWMax(), HIST_W));
  const h = document.documentElement;
  h.style.setProperty('--histW', HIST_W + 'px');
  h.classList.toggle('histLarga', HIST_W > 460);
  if (h.classList.contains('histFixa')) layoutChatDesk(chat, true);
}
function alternarHist(){ if (!ehDesk()){ abrirConversasMovel(); return; } histAberto = !histAberto; if (!histAberto && histFixo){ histFixo = false; try{localStorage.setItem('sd_hist_fixo','0');}catch(e){} } pintarHist(); }
// CONVERSAS NO CELULAR: um lugar só, tela cheia, central — pessoas, equipe e IA juntas
function abrirConversasMovel(){
  const nome = aindaNao(() => temIA(), false) ? (jeito.apelido || personagemAtual()?.name || 'ela') : 'a pontodot';
  const ico = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const dmini = iso => { if (!iso) return ''; const d=new Date(iso); return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`; };
  const salvas = window.REAL ? threadsSalvas : [];
  const nBadge = ($('#clBadge')?.classList.contains('on') ? ($('#clBadge').textContent || '') : '');
  _tJan = 'Conversas';
  abrirJanela(`<div class="caixa invertida conv-uni" data-sem-fio style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:23px;font-weight:400">Conversas</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div style="flex:1;min-height:0;overflow-y:auto;margin-top:10px">
      <button class="hist-item" onclick="fecharJanela();novoChat()"><span class="hq">${miniCaraIA()}</span><span class="ht"><span class="h1">Nova conversa com ${esc(nome)}</span><span class="h2">começar do zero</span></span></button>
      <button class="hist-item" onclick="fecharJanela();abrirNovaConversa()"><span class="hq">＋</span><span class="ht"><span class="h1">Nova conversa</span><span class="h2">com qualquer pessoa ou IA</span></span></button>
      <button class="hist-item" onclick="fecharJanela();abrirComits()"><span class="hq">${ico('<circle cx="9" cy="9" r="3"/><circle cx="17" cy="10" r="2.4"/><path d="M3.5 19c.6-3 3-4.5 5.5-4.5s4.9 1.5 5.5 4.5M15 15c2.5-.3 4.7 1 5.3 4"/>')}</span><span class="ht"><span class="h1">Comits</span><span class="h2">grupos com pessoas, IAs e clientes</span></span></button>
      <button class="hist-item" onclick="fecharJanela();abrirChatEquipe()"><span class="hq">${ico('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>')}</span><span class="ht"><span class="h1">Chat da equipe ${nBadge?`<b style="background:#dc2626;color:#fff;border-radius:10px;padding:1px 7px;font-size:11px">${nBadge}</b>`:''}</span><span class="h2">todo mundo da PD</span></span></button>
      ${window.CMsideHtml ? CMsideHtml('fecharJanela();') : ''}
      ${CONVERSAS.map(c=>`<button class="hist-item" onclick="fecharJanela();abrirChatCom('${c.quem.replace(/'/g,'’')}')">
        <span class="hq">${c.av?`<img src="${c.av}" alt="">`:c.ini}</span><span class="ht"><span class="h1">${esc(c.quem)} <span style="opacity:.5;font-weight:400">· ${c.h}</span></span><span class="h2">${esc(c.ultima)}</span></span></button>`).join('')}
      ${salvas.length ? `` + salvas.map(t=>`<button class="hist-item" onclick="fecharJanela();abrirThreadSalva('${t.id}')">
        <span class="hq">${miniCaraIA()}</span><span class="ht"><span class="h1">${esc(t.titulo||'Conversa')}</span><span class="h2">${t.publico?'pública':'particular'}${t.user_id===(perfil&&perfil.id)?'':' · de '+((t.profiles?.name||'').split(' ')[0]||'equipe')} · ${dmini(t.updated_at)}</span></span></button>`).join('') : ''}
    </div></div>`, true);
}
function fixarHist(){
  histFixo = !histFixo;
  histAberto = histFixo;              // fixou = fica; soltou = já fecha
  try { localStorage.setItem('sd_hist_fixo', histFixo ? '1' : '0'); } catch(e){}
  pintarHist();
}
function pintarHist(){
  const p = $('#histPainel'), v = $('#histVeu'); if (!p) return;
  v.classList.toggle('oculto', !histAberto || histFixo);
  p.classList.toggle('aberto', histAberto);
  document.documentElement.classList.toggle('histAb', histAberto && ehDesk());
  // fixada, a barra se encaixa: o resto do mundo desliza pro lado, nada coberto
  document.documentElement.classList.toggle('histFixa', histFixo && histAberto && ehDesk());
  layoutChatDesk(chat);
  if (!histAberto) return;
  try { window.CMsideRefresh && CMsideRefresh(); } catch(e){}
  const fechaSe = histFixo ? '' : 'alternarHist();';
  const dmini = iso => { if (!iso) return ''; const d=new Date(iso); return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`; };
  const salvasHtml = window.REAL
    ? (threadsSalvas.length ? threadsSalvas.map(t=>{ const minha = t.user_id === (perfil&&perfil.id); return `
      <div class="hist-item" role="button" onclick="${fechaSe}abrirThreadSalva('${t.id}')">
        <span class="hq">${miniCaraIA()}</span><span class="ht"><span class="h1">${esc(t.titulo||'Conversa')}</span>
        <span class="h2">${t.publico?'pública':'particular'}${minha?'':' · de '+((t.profiles?.name||'').split(' ')[0]||'equipe')} · ${dmini(t.updated_at)}</span></span>
        ${minha?`<span class="hist-mini" role="button" title="Renomear" onclick="event.stopPropagation();renomearThread('${t.id}')">✎</span>
        <span class="hist-mini" role="button" title="${t.publico?'Tornar particular':'Tornar pública (a equipe encontra)'}" onclick="event.stopPropagation();alternarPublica('${t.id}')">${t.publico?'⊙':'⊘'}</span>
        <span class="hist-mini" role="button" title="Apagar" onclick="event.stopPropagation();apagarThread('${t.id}')">✕</span>`:''}
      </div>`; }).join('') : `<div class="hist-sec" style="opacity:.6;letter-spacing:.02em;text-transform:none">suas conversas com ${esc(aindaNao(() => temIA(), false) ? (jeito.apelido || personagemAtual()?.name || 'ela') : 'a pontodot')} vão aparecer aqui sozinhas</div>`)
    : HIST_SD.map((h,i)=>`<button class="hist-item" onclick="${fechaSe}abrirHistSd(${i})">
      <span class="hq">${miniCaraIA()}</span><span class="ht"><span class="h1">${h[1]}</span><span class="h2">${h[0]}</span></span></button>`).join('');
  p.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0">Conversas</h3>
      <button class="hist-pin" onclick="fixarHist()" title="${histFixo?'Soltar a aba':'Manter a aba aberta'}">${histFixo?'✕ soltar':'manter aberta'}</button></div>
    ${aindaNao(() => temIA(), false) ? htmlVidaIA('compacto') : ''}
    <button class="btn hist-novo" onclick="${fechaSe}novoChat()">+ novo chat com ${esc(aindaNao(() => temIA(), false) ? (jeito.apelido || personagemAtual()?.name || 'ela') : 'a pontodot')}</button>
    <div style="display:flex;gap:6px;margin:6px 0 4px"><button class="btn" style="flex:1;min-height:34px;font-size:12px" onclick="${fechaSe}abrirNovaConversa()">＋ Nova conversa</button><button class="btn" style="flex:1;min-height:34px;font-size:12px" onclick="${fechaSe}abrirComits()">Comits</button></div>
    ${salvasHtml}
    ${window.CMsideHtml ? CMsideHtml(fechaSe) : ''}
    <div class="hist-sec">PESSOAS & CLIENTES</div>
    ${CONVERSAS.map(c=>`<div class="hist-item" role="button" onclick="${fechaSe}abrirChatCom('${c.quem.replace(/'/g,'’')}')">
      <span class="hq">${c.av?`<img src="${c.av}" alt="">`:c.ini}</span><span class="ht"><span class="h1">${c.quem}</span><span class="h2">${esc(c.ultima)}</span></span><span class="hist-mini" role="button" title="Limpar a conversa (só para mim)" onclick="event.stopPropagation();limparDM('${c.quem.replace(/'/g,'’')}')">✕</span></div>`).join('')}`;
}
function abrirHistSd(i){
  const h = HIST_SD[i];
  THREADS.sd = [ {eu:1, t:h[1], h:h[0]}, {t:'Tá tudo registrado aqui. Quer que eu retome desse ponto?', h:h[0]} ];
  atual = 'sd'; mostrarSug = false;
  if ($('#mundo').classList.contains('virado')){ $('#vConversa').classList.remove('oculto'); render(); }
  else if (!chat) modoChat(true); else render();
}
// A carinha sai SÓ do personagem. A pasta antiga /avatares (as "carinhas
// da SD", salvas por aparelho) não manda mais: era ela que fazia aparecer
// "S" no lugar do personagem escolhido.
function temIA(){ return !!(jeito && jeito.personagem); }
// o ícone do app (tela inicial, atalho, aba) vira o avatar da IA da pessoa
function atualizarIconeApp(id){
  if (!id) return;
  const troca = (sel, attrs) => { let el = document.querySelector(sel); if (!el){ el = document.createElement('link'); document.head.appendChild(el); } Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k])); };
  troca('link[rel="manifest"]', { rel:'manifest', href:'/manifest.php?p=' + encodeURIComponent(id) });
  troca('link[rel="apple-touch-icon"]', { rel:'apple-touch-icon', href:'/icone-ia.php?p=' + encodeURIComponent(id) + '&s=180' });
  troca('link[rel="icon"]', { rel:'icon', type:'image/png', href:'/icone-ia.php?p=' + encodeURIComponent(id) + '&s=64' });
}
async function carregarFundos(){
  try {
    const id = (aindaNao(()=>personagemAtual(),null)||{}).id || '';
    const j = await (await fetch('/pd-fundos.php?d=' + (ehDesk() ? 'd' : 'm') + '&ia=' + encodeURIComponent(id))).json();
    FUNDOS.albuns = (j && j.albuns) || []; FUNDOS.aviso = (j && j.aviso) || '';
    const ia = FUNDOS.albuns.find(a => a.id === 'ia');
    try { localStorage.setItem('pd_ia_mobile', JSON.stringify(ia ? ia.imagens.slice(0, 12) : [])); } catch(e){}
    atualizarIconeApp(id);
    const ids = FUNDOS.albuns.map(a => a.id);
    if (!fundoCfg.escolhido) fundoCfg.album = ids.indexOf('ia') >= 0 ? 'ia' : '';   // padrão: as imagens da IA (se houver no formato do aparelho); senão, as da PD
    else if (fundoCfg.album && ids.indexOf(fundoCfg.album) < 0) fundoCfg.album = '';
  } catch(e){ FUNDOS.albuns = []; }
  aplicarFundo();
}
function aplicarFundo(){
  // o álbum usa as MESMAS duas camadas do fundo padrão: troca bem devagar, em fade
  const raiz = document.documentElement;
  raiz.classList.remove('com-fundo'); raiz.style.removeProperty('--fundo-app');
  const L = fundoLista();
  try { if (L.length) localStorage.setItem('sd_fundo_lista', JSON.stringify({ album: fundoCfg.album, imagens: L.slice(0, 40) })); else if (!fundoCfg.album) localStorage.removeItem('sd_fundo_lista'); } catch(e){}
  if (fundoDesligado && fundoCfg.album){ fundoDesligado = false; try{localStorage.setItem('sd_fundo_off','0');}catch(e){} aplicarFundoFlag(); }
  if (fundoCfg.modo === 'roda' && _fundoAtual && L.indexOf(_fundoAtual) >= 0) return;   // já rodando esse álbum: não pisca
  _fundoAtual = ''; trocarFundo();
}
function proximaImagemFundo(){
  const L = fundoLista(); if (!L.length) return;
  const atual = fundoCfg.modo === 'fixo' ? (fundoCfg.idx||0) : (L.indexOf(_fundoAtual) >= 0 ? L.indexOf(_fundoAtual) : fundoAlbIdx % L.length);
  fundoCfg.modo = 'fixo'; fundoCfg.idx = (atual + 1) % L.length; salvarFundo(); abrirFundos();
}
function salvarFundo(){ try { localStorage.setItem('sd_fundo', JSON.stringify(fundoCfg)); } catch(e){} aplicarCorFundo(); if (!fundoCfg.cor) aplicarFundo(); }
function abrirFundos(){
  const albs = FUNDOS.albuns || [];
  if (!albs.length && !_fundosRecarregou){ _fundosRecarregou = true; carregarFundos().then(() => { _fundosRecarregou = false; if ((FUNDOS.albuns||[]).length) abrirFundos(); }); }
  const CORES = ['#0B0C0B','#15120F','#1C2230','#23301F','#2E1F2B','#3A2A17','#E9E8E2','#D9D4C7'];
  const escolhe = (cod) => `fundoCfg.album='';fundoCfg.cor='';fundoCfg.escolhido=1;fundoDesligado=false;try{localStorage.setItem('sd_fundo_off','0')}catch(e){};${cod}salvarFundo();aplicarFundoFlag();abrirFundos()`;
  const alb = a => `<button class="fundo-alb ${fundoCfg.album===a.id&&!fundoCfg.cor?'on':''}" onclick="${escolhe(`fundoCfg.album='${esc(a.id)}';`)}">
      <span class="fundo-pil">${(a.miniaturas||a.imagens).slice(0,3).map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</span><b>${esc(a.nome)}</b><small>${a.imagens.length} imagens</small></button>`;
  const psico = `<button class="fundo-alb ${!fundoCfg.album&&!fundoCfg.cor&&!fundoDesligado?'on':''}" onclick="${escolhe('')}"><span class="fundo-pil">${[3,11,19].map(n=>`<img src="${BASE}intro-sd-${n}.webp" alt="" loading="lazy">`).join('')}</span><b>Psico</b><small>as imagens da PD · 30</small></button>`;
  const cor = `<div class="fundo-alb ${fundoCfg.cor?'on':''}" style="cursor:default"><span class="fundo-pil" style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:none">${CORES.map(c=>`<button aria-label="${c}" style="border:1.5px solid ${fundoCfg.cor===c?'currentColor':'transparent'};background:${c};border-radius:7px;cursor:pointer;min-height:28px" onclick="${escolhe(`fundoCfg.cor='${c}';`)}"></button>`).join('')}</span><b style="display:flex;align-items:center;gap:8px">Uma cor <input type="color" value="${esc(fundoCfg.cor||'#0B0C0B')}" style="width:34px;height:24px;padding:0;border:0;background:none;cursor:pointer" onchange="${escolhe('fundoCfg.cor=this.value;')}"></b><small>fundo liso, leve e rápido</small></div>`;
  const tg = (on, cod, txt) => `<label style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid rgba(127,127,127,.18);font-size:13px"><span>${txt}</span><button class="sw ${on?'on':''}" role="switch" aria-checked="${on}" style="position:relative;width:42px;height:24px;border-radius:999px;border:1px solid rgba(127,127,127,.4);background:${on?'#2f8f5b':'rgba(127,127,127,.18)'};cursor:pointer;padding:0;flex:0 0 auto" onclick="${cod};abrirFundos()"><i style="position:absolute;top:2px;left:${on?'20px':'2px'};width:18px;height:18px;border-radius:50%;background:#fff;transition:left .2s"></i></button></label>`;
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:22px 18px 18px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:21px;font-weight:400">Fundos</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div class="nota" style="margin:4px 0 12px">Escolha o fundo da PD. Imagens giram sozinhas, bem devagar.</div>
    <div class="fundo-grade">${psico}${albs.map(alb).join('')}${cor}</div>
    ${albs.length ? '' : `<div class="nota" style="margin-top:10px">${FUNDOS.aviso ? 'Não consegui ler o Drive agora: ' + esc(FUNDOS.aviso) + '. ' : ''}Sem álbuns da sua IA no formato deste aparelho (${ehDesk()?'horizontal':'vertical'}).</div>`}
    <div style="margin-top:14px">
      ${tg(fundoCfg.modo!=='fixo', "fundoCfg.modo=fundoCfg.modo==='fixo'?'roda':'fixo';salvarFundo()", 'Girar as imagens')}
      ${tg(!fundoDesligado, 'alternarFotos()', 'Imagens de fundo')}
      ${tg(!fraseDesligada, 'alternarFrases()', 'Frases inspiracionais')}
    </div>
    ${fundoCfg.album && !fundoCfg.cor ? `<button class="mia-t" style="margin-top:10px;width:100%;justify-content:center" onclick="proximaImagemFundo()">Próxima imagem do álbum</button>` : ''}</div>`);
}
     // longe do app por 5 h = voltou de turno
function precisaFalar(){
  try {
    const ult = Number(localStorage.getItem('sd_fala_em') || 0), agora = Date.now();
    if (!ult) return true;
    const outroDia = new Date(ult).toDateString() !== new Date(agora).toDateString();
    const voltouTurno = agora - Number(localStorage.getItem('sd_ativo_em') || ult) > TURNO_MS;
    return outroDia || voltouTurno;
  } catch(e){ return false; }
}
function marcarAtivo(){ try { localStorage.setItem('sd_ativo_em', String(Date.now())); } catch(e){} }
function falarNome(forcar){
  const c = aindaNao(()=>personagemAtual(), null); if (!c || !temIA()) return;
  if (!forcar && !precisaFalar()) { marcarAtivo(); return; }
  const alvos = [...document.querySelectorAll('.gad[data-fk="gad-minhaia"] .gad-ico, .mia-cara')].filter(el => el.offsetParent !== null);
  if (!alvos.length) return;
  const v = document.createElement('video');
  v.className = 'fala-ia'; v.src = `/pd/personagens/${encodeURIComponent(c.id)}/fala.mp4`; v.poster = fotoDe(c,'avatar');
  v.playsInline = true; v.setAttribute('playsinline',''); v.preload = 'auto';
  const alvo = alvos[0]; if (getComputedStyle(alvo).position === 'static') alvo.style.position = 'relative';
  const fim = () => { try { v.remove(); } catch(e){} };
  v.addEventListener('error', fim); v.addEventListener('ended', fim);
  v.addEventListener('playing', () => { try { localStorage.setItem('sd_fala_em', String(Date.now())); } catch(e){} marcarAtivo(); });
  alvo.appendChild(v);
  v.muted = false;
  v.play().catch(() => { v.muted = true; v.play().catch(fim); });   // sem gesto do usuário o navegador exige mudo
}
function caraDaIA(){
  const c = (typeof personagemAtual === 'function') ? personagemAtual() : null;
  if (c) return `<img class="gad-cara" src="${fotoDe(c,"avatar")}" alt="${esc(c.name)}"
      onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'gad-cara gad-cara-s',textContent:'${esc(c.name[0])}'}))">`;
  return `<span class="gad-cara gad-ovo" title="Sua IA ainda não nasceu">${OVO_SVG}</span>`;
}
function medirMinis(){
  document.querySelectorAll('.gad.fechado').forEach(g => {
    const id = (g.dataset.fk || '').slice(4);
    const w = Math.round(g.getBoundingClientRect().width);
    if (id && w > 40) larguraMini[id] = w;     // 40px: abaixo disso é medida de elemento ainda não pintado
  });
}
function gadPhTira(){ document.querySelectorAll('.gad-ph-m').forEach(e => e.remove()); }
function gadPhPoe(gad){   // celular: a caixa aberta sai do fluxo (tela cheia); este espaço invisível segura o lugar dela na grade, e nada pula quando ela fecha
  gadPhTira(); if (ehDesk() || !gad.parentNode) return;
  const r = gad.getBoundingClientRect(); const ph = document.createElement('div'); ph.className = 'gad-ph-m';
  ph.style.height = Math.round(r.height) + 'px'; if (gad.classList.contains('mini-largo')) ph.style.gridColumn = 'span 2';
  gad.parentNode.insertBefore(ph, gad);
}
// seta de voltar (universal no celular): fecha a janela do topo; sem janela, fecha a caixa aberta
function voltarTela(){
  if (document.getElementById('seoVeu')){ fecharSeo(); return; }
  if (document.getElementById('qrVeu')){ fecharQr(); return; }
  if (document.getElementById('iasVeu')){ fecharIAs(); return; }
  if (document.getElementById('cpnVeu')){ fecharPainelCliente(); return; }
  if (document.getElementById('sbiVeu')){ fecharSocialBI(); return; }
  if (document.getElementById('cbiVeu')){ fecharCampBI(); return; }
  if (document.getElementById('finVeu')){ fecharFinanceiro(); return; }
  const j = document.getElementById('janela');
  if (j && !j.classList.contains('oculto') && !j.classList.contains('saindo')){ window._toqueNada = true; try { fecharJanela(); } finally { window._toqueNada = false; } return; }
  const g = document.querySelector('.gad:not(.fechado):not(.fechando)'); if (g){ const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }   // a tela está aberta de fato: fecha, mesmo que o estado tenha ficado para trás
}
function alternarAbertura(id){ window._gadTs = Date.now();
  // antes de a IA existir, o ovo não abre caixa: abre o convite da escola
  if (id === 'minhaia' && !gadsAbertos[id] && !aindaNao(() => temIA(), false)){ abrirEscola(); return; }
  if (!ehDesk() && !gadsAbertos[id] && Date.now() - (window._gadFecTs || 0) < 520) return;   // celular: nada nasce enquanto outra caixa ainda está sumindo
  const gad = document.querySelector(`.gad[data-fk="gad-${id}"]`);
  const corpo = gad && gad.querySelector('.gad-corpo');
  const abrindo = !gadsAbertos[id];
  if (abrindo && !ehDesk()) document.querySelectorAll('.gad:not(.fechado)').forEach(o => { if (o === gad) return; const oid = (o.dataset.fk || '').replace('gad-', ''); gadsAbertos[oid] = false; gadPhTira(); o.classList.add('fechado'); o.classList.remove('abrindo', 'fechando'); const oc = o.querySelector('.gad-corpo'); if (oc) oc.style.cssText = ''; });   // celular: uma caixa por vez, nunca duas empilhadas
  gadsAbertos[id] = abrindo;
  layoutChatDesk(chat);                          // o chat cede ou toma o espaço, com fluidez
  if (!gad || !corpo){ renderFlip(); return; }
  corpo.style.overflow = 'hidden';
  const desk = ehDesk();
  if (desk){ alternarDesk(id, gad, corpo, abrindo); return; }
  if (abrindo){
    gad.classList.add('sem-toque'); setTimeout(() => gad.classList.remove('sem-toque'), 600);   // o dedo que abriu não pode clicar no que acabou de nascer embaixo dele
    corpo.innerHTML = gadSeguro(id);             // conteúdo fresco já na abertura: sem recarregar a grade depois
    gadPhPoe(gad);
    gad.classList.add('abrindo');
    const medido = Math.round(gad.getBoundingClientRect().width);
    if (medido > 40) larguraMini[id] = medido;   // nasce do tamanho real do quadradinho
    const w0 = larguraMini[id] || medido;
    gad.classList.remove('fechado','mini-largo');
    if (!desk){ corpo.style.overflow = 'hidden'; setTimeout(()=>{ corpo.style.cssText=''; gad.classList.remove('abrindo'); posicionarCfg(); }, 760); return; }   // celular: tela cheia só com fade; a barra de rolagem é a última a entrar
    let h;
    if (desk){                                  // mede a altura já na largura final
      // a Minha IA abre larga (ficha + vida lado a lado) e não corta a altura
      const ehIA = id === 'minhaia' && gad.classList.contains('gad-ia');
      const largAlvo = ehIA && innerWidth >= 1180 ? 876 : 432;
      const teto = ehIA ? Math.min(680, innerHeight - 190) : innerHeight*0.46 - 150;
      gad.style.transition = 'none'; gad.style.width = largAlvo + 'px';
      h = Math.min(corpo.scrollHeight, teto);
      gad.style.width = w0 + 'px'; void gad.offsetWidth;
      gad.style.transition = ''; gad.style.width = '';   // cresce do mini → 432 animado
    } else h = Math.min(corpo.scrollHeight, innerHeight*0.62);
    corpo.style.height = '0px';
    requestAnimationFrame(()=>{
      corpo.style.transition = 'height .6s cubic-bezier(.19,1,.22,1)';
      corpo.style.height = h + 'px';
    });
    setTimeout(()=>{ corpo.style.cssText=''; gad.classList.remove('abrindo'); posicionarCfg(); }, 640);
  } else {
    gad.classList.add('fechando'); window._gadFecTs = Date.now();
    if (!desk){ corpo.style.overflow = 'hidden';   // a barra de rolagem é a primeira a sair
      setTimeout(()=>{ gadPhTira(); gad.classList.add('fechado','recem-fechado'); gad.classList.remove('fechando'); if (id==='tarefas') gad.classList.add('mini-largo'); corpo.style.cssText=''; posicionarCfg(); pintarBolinhas(); setTimeout(()=>gad.classList.remove('recem-fechado'), 500); }, 440); return; }
    corpo.style.height = corpo.scrollHeight + 'px';
    // sem medida confiável, não force largura nenhuma: melhor fechar sem
    // animar a largura do que encolher pro tamanho errado e dar o estouro
    if (desk && larguraMini[id] > 40) gad.style.width = larguraMini[id] + 'px';
    requestAnimationFrame(()=>{
      corpo.style.transition = 'height .45s cubic-bezier(.4,.6,.3,1)';
      corpo.style.height = '0px';
    });
    setTimeout(()=>{ gad.classList.add('fechado','recem-fechado'); gad.classList.remove('fechando'); if (id==='tarefas') gad.classList.add('mini-largo');
      corpo.style.cssText=''; gad.style.width=''; posicionarCfg(); pintarBolinhas();
      setTimeout(()=>gad.classList.remove('recem-fechado'), 400); }, 480);
  }
}
// grade densa: cada caixinha ocupa N colunas x N linhas (1px) conforme o tamanho que tem
function empacotar(){
  if (!ehDesk()) return;
  const g = document.getElementById('boardGrid'); if (!g) return;
  const extras = [];
  g.querySelectorAll(':scope>.gad, :scope>.gad-ph, :scope>.gad-grupo, :scope>.gad-sep').forEach(el => {
    if (el.classList.contains('arrastando')) return;
    const w = el.offsetWidth, h = el.offsetHeight; if (!w) return;
    el.style.gridColumn = 'span ' + Math.max(1, Math.ceil((w + 14) / 74.33 - 0.03));
    el.style.gridRow = 'span ' + Math.ceil(h + 14);
    if (el.classList.contains('gad-extra')) extras.push([el, h]);
  });
  if (extras.length){   // as caixinhas extras começam numa linha abaixo de tudo que é fixo (nada de preencher buraco ao lado dos blocos)
    const topo = g.getBoundingClientRect().top; let fim = 0;
    g.querySelectorAll(':scope>.gad:not(.gad-extra), :scope>.gad-grupo, :scope>.gad-sep').forEach(el => { if (!el.classList.contains('arrastando')) fim = Math.max(fim, el.getBoundingClientRect().bottom - topo); });
    extras.forEach(([el, h]) => { el.style.gridRow = (Math.ceil(fim) + 15) + ' / span ' + Math.ceil(h + 14); });
  }
}
function empacotarLogo(){ if (_empRaf) return; _empRaf = requestAnimationFrame(() => { _empRaf = 0; empacotar(); }); }
function observarEmpacote(){
  if (!ehDesk() || typeof ResizeObserver === 'undefined') { empacotar(); return; }
  if (!_empRO) _empRO = new ResizeObserver(() => empacotarLogo());
  _empRO.disconnect();
  document.querySelectorAll('#boardGrid>.gad').forEach(el => _empRO.observe(el));
  empacotar();
}
// abrir/fechar no desktop: o layout muda de uma vez e o movimento é só visual (FLIP):
// as outras caixas deslizam suave pro novo lugar; a que abre se revela do tamanho do quadradinho; a que fecha se recolhe nele.
function alternarDesk(id, gad, corpo, abrindo){
  const grid = document.getElementById('boardGrid') || gad.parentNode;
  const sibs = [...grid.querySelectorAll(':scope>.gad, :scope>.gad-grupo, :scope>.gad-sep')];
  if (!sibs.includes(gad)) sibs.push(gad);                    // ícone que mora num bloco 2x2 também anima
  const antes = new Map(sibs.map(x => [x, x.getBoundingClientRect()]));
  const gR = grid.getBoundingClientRect(), a = antes.get(gad);
  if (abrindo && gad.parentNode !== grid){ const bloco = gad.parentNode; gad.style.gridColumn = gad.style.gridRow = ''; bloco.after(gad); if (_empRO) _empRO.observe(gad); }   // abre como caixa solta, ao lado do bloco
  let fantasma = null;
  if (!abrindo){
    fantasma = gad.cloneNode(true);
    fantasma.classList.add('gad-fantasma'); fantasma.removeAttribute('data-fk');
    Object.assign(fantasma.style, { position:'absolute', left:(a.left - gR.left) + 'px', top:(a.top - gR.top) + 'px', width:a.width + 'px', height:a.height + 'px',
      margin:'0', pointerEvents:'none', zIndex:5, boxShadow:'none', gridColumn:'auto', gridRow:'auto', transition:'none' });
    grid.appendChild(fantasma);
  }
  sibs.forEach(x => x.style.transition = 'none');
  if (abrindo){
    gad.classList.add('sem-toque'); setTimeout(() => gad.classList.remove('sem-toque'), 700);
    corpo.innerHTML = gadSeguro(id);
    gad.classList.add('abrindo');
    gad.classList.remove('fechado', 'mini-largo');
  } else {
    gad.classList.add('fechado'); if (id === 'tarefas') gad.classList.add('mini-largo');
    const bloco = gad.dataset.grp && grid.querySelector(`.gad-grupo[data-grp="${gad.dataset.grp}"]`);    // fechada, volta ao encaixe dela no bloco
    if (bloco){ const g = GRUPOS_HOME.find(x => x.id === gad.dataset.grp), k = g ? g.ids.indexOf(id) : -1; if (k >= 0){ gad.style.gridColumn = String(k % 2 + 1); gad.style.gridRow = String(Math.floor(k / 2) + 1); bloco.appendChild(gad); } }
  }
  empacotar(); void grid.offsetWidth;
  const b = gad.getBoundingClientRect();
  const dur = 700, ease = 'cubic-bezier(.19,1,.22,1)';
  sibs.forEach(x => {
    x.style.transition = '';
    if (x === gad) return;
    const p = antes.get(x), q = x.getBoundingClientRect(), dx = p.left - q.left, dy = p.top - q.top;
    if (Math.abs(dx) > .5 || Math.abs(dy) > .5) x.animate([{ transform:`translate(${dx}px,${dy}px)` }, { transform:'none' }], { duration:dur, easing:ease });
  });
  const dx = a.left - b.left, dy = a.top - b.top;
  if (abrindo){
    gad.animate([
      { transform:`translate(${dx}px,${dy}px)`, clipPath:`inset(0 ${Math.max(0, b.width - a.width)}px ${Math.max(0, b.height - a.height)}px 0 round 15px)` },
      { transform:'none', clipPath:'inset(-60px -60px -90px -60px round 15px)' }
    ], { duration:dur, easing:ease });
    setTimeout(() => { gad.classList.remove('abrindo'); corpo.style.cssText = ''; posicionarCfg(); empacotarLogo(); }, dur);
  } else {
    gad.animate([{ transform:`translate(${dx}px,${dy}px)`, opacity:0 }, { transform:`translate(${dx}px,${dy}px)`, opacity:0, offset:.4 }, { transform:'none', opacity:1 }], { duration:dur, easing:ease });
    fantasma.animate([
      { transform:'none', opacity:1, clipPath:'inset(-60px -60px -90px -60px round 15px)' },
      { opacity:1, offset:.55 },
      { transform:`translate(${-dx}px,${-dy}px)`, opacity:0, clipPath:`inset(0 ${Math.max(0, a.width - b.width)}px ${Math.max(0, a.height - b.height)}px 0 round 15px)` }
    ], { duration:dur - 100, easing:ease }).onfinish = () => fantasma.remove();
    setTimeout(() => { fantasma.remove(); pintarBolinhas(); posicionarCfg(); empacotarLogo(); }, dur);
  }
}
function novoChat(){
  novoSlot();                                   // a conversa atual fica numa aba; a nova = registro novo no banco
  atual = 'sd'; mostrarSug = true; gerarSugestoes();
  salvarThread();
  if ($('#mundo').classList.contains('virado')){ render(); setTimeout(()=>$('#campoVerso')?.focus(),60); return; }
  if (!chat) modoChat(true); else render();
  setTimeout(()=>{ const c=$('#campo'); if (c) c.focus(); }, 60);
}
function novaTarefa(){ novoChat(); }
// o que cada pessoa pode ver: admin tudo; 'admin' só admin; 'libera' = ferramenta liberada no perfil (studio_areas)
function gadLiberado(g){ if (!g) return false; if (g.admin) return aindaNao(()=>ehAdmin() || (g.desktopTodos && ehDesk()), false); if (g.libera) return aindaNao(()=>ehAdmin() || ((perfil && perfil.studio_areas) || []).includes(g.libera), false); return true; }
function zapLiberado(){ return gadLiberado(GADGETS.zap); }
function gadgetsDaTela(){ if (ehCliente()) return GADGETS_CLIENTE.filter(id => id !== 'equipe' || equipeParaMim().length); return ehDesk() ? [...new Set([...meusGadgets, ...ATALHOS_HOME()])] : GADGETS_APP.filter(id => GADGETS[id]); }
// setinha à direita: avisa que há mais caixinhas para rolar
function atualizarSetaBoard(){
  const r = document.querySelector('.board-rolo'), a = $('#boardSeta'); if (!r || !a) return;
  a.classList.toggle('on', !ehDesk() && r.scrollWidth - r.clientWidth - r.scrollLeft > 8);
}
function renderBoard(){
  const grid = $('#boardGrid'); if (!grid) return;
  // PRIMEIRO ACESSO: todas as caixas que a pessoa pode usar já nascem na área de trabalho (nada escondido). Depois, a escolha é dela.
  try { if (window.REAL && perfil && !ehCliente() && !localStorage.getItem('sd_gad_primeiro')){
    localStorage.setItem('sd_gad_primeiro', '1');
    if (!localStorage.getItem('sd_gadgets')){ meusGadgets = Object.keys(GADGETS).filter(id => !GADGETS[id].oculto && id !== 'banco' && gadLiberado(GADGETS[id])); salvarGadgets(); }
  } } catch(e){}
  $('#pickerSlot').innerHTML = !pickerAberto ? '' : `
    <div class="picker-veu" onclick="abrirPicker()"></div>
    <div class="picker-pop"><div class="caixa painel invertida" style="margin:0">
    ${cabPainel('Monte sua área de trabalho','')}
    <div class="nota">O que está no verso pode morar aqui. A escolha fica salva neste aparelho.</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
      ${Object.entries(GADGETS).filter(([id,g])=>!g.oculto && gadLiberado(g)).map(([id,g])=>`<button class="btn" style="min-height:38px;padding:7px 13px;font-size:11.5px;${meusGadgets.includes(id)?'background:rgba(255,255,255,.92);color:#0B0C0B;border-color:transparent;font-weight:700':''}" ${g.fixo?'disabled style="opacity:.55;min-height:38px;padding:7px 13px;font-size:11.5px"':''} onclick="alternarGadget('${id}')">${esc(nomeGad(id))}${meusGadgets.includes(id)?' ✓':''}</button>`).join('')}
    </div></div></div>`;
  const pk = $('#pickerSlot .fechar-painel'); if (pk) { pk.style.display='inline-grid'; pk.onclick = (e)=>{e.stopPropagation();abrirPicker()}; }
  requestAnimationFrame(medirMinis);     // o grid se refez: remede os quadradinhos
  const _ids = [...gadgetsDaTela().filter(id=>GADGETS[id] && !GADGETS[id].oculto && gadLiberado(GADGETS[id])), ...(gadsAbertos.conversas ? ['conversas'] : [])];
  const _grpDe = id => (GRUPOS_HOME.find(g => g.ids.includes(id)) || {}).id || '';
  const _gadHtml = id => `
    <div class="gad ${gadsAbertos[id]?'':'fechado'} ${id==='tarefas'&&!gadsAbertos[id]?'mini-largo':''} ${id==='minhaia'&&aindaNao(()=>temIA(),false)?'gad-ia':''} ${id==='minhaia'&&nasceuAgora?'nascendo':''}" data-fk="gad-${id}"${ehDesk() && !ehCliente() && _grpDe(id) ? ` data-grp="${_grpDe(id)}"` : ''}>
      <button class="gad-ico ${id==='tarefas'?'mini-largo':''}" onpointerdown="abaDown(event,'${id}',false,${id==='tarefas'?'true':'false'})" data-dica="${esc(nomeGad(id))}${id==='tarefas'?' — ver todas':''}" aria-label="${esc(nomeGad(id))}">
        ${id==='tarefas' ? TAREFAS.slice(0,5).map(t=>cara(t.cara,28)).join('')
          : id==='minhaia' ? caraDaIA() : icoGad(id)}
      </button>
      <div class="gad-aba" onpointerdown="abaDown(event,'${id}',false)" title="${nomeGad(id)}">
        <span class="gad-mini-ico ${id==='tarefas'?'larga':''}">${id==='tarefas' ? TAREFAS.slice(0,3).map(t=>cara(t.cara,24)).join('') : id==='minhaia' ? caraDaIA() : icoGad(id)}</span>
        <h3 class="gad-tit">${nomeGad(id)}</h3>
        <span class="aba-acoes">
          <button class="gad-fechar" title="Fechar" aria-label="Fechar" onclick="event.stopPropagation();alternarAbertura('${id}')">✕</button>
          <button title="Arrastar" aria-label="Arrastar" onpointerdown="event.stopPropagation();abaDown(event,'${id}',true)">⠿</button>
          ${GADGETS[id].fixo?'':`<button class="gad-x" title="Tirar da área" aria-label="Tirar da área" onclick="event.stopPropagation();tirarGadget('${id}')">✕</button>`}
        </span>
      </div>
      <div class="gad-corpo">${gadSeguro(id)}</div>
      <i class="gad-bol" data-g="${id}"></i>
    </div>`;
  let _html;
  if (ehDesk() && !ehCliente()){
    // tela grande: Tarefas | bloco digital | personagem | bloco de produção | linha fina | bloco administrativo | o resto que a pessoa escolheu
    const _fixos = new Set(['tarefas', 'minhaia']);
    const _em = id => _ids.includes(id) ? _gadHtml(id) : '';
    const _grupo = g => {
      const mem = g.ids.filter(id => _ids.includes(id)); if (!mem.length) return '';
      const dentro = mem.filter(id => !gadsAbertos[id]).map(id => { const k = g.ids.indexOf(id); return _gadHtml(id).replace(`data-grp="${g.id}"`, `data-grp="${g.id}" style="grid-column:${k % 2 + 1};grid-row:${Math.floor(k / 2) + 1}"`); }).join('');
      return `<div class="gad-grupo" data-grp="${g.id}">${dentro}</div>` + mem.filter(id => gadsAbertos[id]).map(_gadHtml).join('');   // aberto sai do bloco e vira caixa na grade
    };
    const _g = id => GRUPOS_HOME.find(x => x.id === id);
    const _adm = _grupo(_g('admin'));
    _html = _em('tarefas') + _grupo(_g('digital')) + _em('minhaia') + _grupo(_g('producao')) + (_adm ? '<div class="gad-sep" aria-hidden="true"></div>' + _adm : '')
      + _ids.filter(id => !_fixos.has(id) && !_grpDe(id)).map(id => _gadHtml(id).replace('class="gad ', 'class="gad gad-extra ')).join('');   // o resto vai para uma linha de baixo, nunca no meio dos blocos
  } else _html = _ids.map(_gadHtml).join('');
  if (grid.dataset.ult === _html && grid.children.length){ pintarBolinhas(); return; }   // nada mudou: não refaz (era isso que fazia tudo pulinhar a cada atualização)
  grid.dataset.ult = _html; grid.innerHTML = _html;
  pintarBolinhas();
  setTimeout(atualizarSetaBoard, 80);
  try { const c = $('#campo'); if (c && !ehDesk()) c.placeholder = 'Peça o que precisa…'; } catch(e){}
  nasceuAgora = false;                   // a passagem toca uma vez só
  observarEmpacote();
  document.documentElement.classList.toggle('com-ia', !!aindaNao(()=>temIA(), false));
  posicionarCfg();
}
function posicionarCfg(){
  const c = $('#cfgArea'); if (!c) return;
  // no celular, com o chat aberto, o rótulo sai de cena (a barra do chat manda ali)
  c.style.display = (!ehDesk() && chat) ? 'none' : 'block';
}
function abaDown(ev, id, direto, tapTodas){
  if (ev.button !== undefined && ev.button !== 0) return;
  ev.preventDefault();
  let gad = ev.target.closest('.gad'); if (!gad) return;
  const fkGad = gad.dataset.fk;
  const sx = ev.clientX, sy = ev.clientY;
  let comecou = false;
  const movel = !ehDesk();                 // no celular não existe arrastar-pra-reordenar: o dedo que demora ou treme não pode virar "pegar a caixa"
  let moveu = false; const t0 = Date.now();
  const timer = (direto || movel) ? null : setTimeout(iniciar, 240);
  function iniciar(){
    if (comecou) return; comecou = true;
    if (!gad.isConnected) gad = document.querySelector(`.gad[data-fk="${fkGad}"]`);
    if (!gad || !gad.parentNode || gad.parentNode.id !== 'boardGrid') { comecou = false; return; }   // dentro de um bloco 2x2 o ícone não arrasta: o toque abre
    const r = gad.getBoundingClientRect(), pai = gad.parentNode;
    const ph = document.createElement('div');          // fantasma segura o lugar
    ph.className = 'gad-ph'; ph.dataset.fk = gad.dataset.fk;
    ph.style.height = r.height + 'px'; ph.style.width = r.width + 'px';
    pai.insertBefore(ph, gad);
    document.body.appendChild(gad); empacotar();                    // a caixa viaja POR CIMA de tudo
    gad.classList.add('arrastando');
    Object.assign(gad.style, { position:'fixed', left:r.left+'px', top:r.top+'px',
      width:r.width+'px', zIndex:999, margin:0, pointerEvents:'none', transition:'none' });
    _drag = { gad, ph, pai, offX: sx - r.left, offY: sy - r.top };
  }
  if (direto) iniciar();
  const move = (e)=>{
    if (movel){ if (Math.abs(e.clientX-sx)>16 || Math.abs(e.clientY-sy)>16) moveu = true; return; }
    if (!comecou && (Math.abs(e.clientX-sx)>9 || Math.abs(e.clientY-sy)>9)) { clearTimeout(timer); iniciar(); }
    if (!comecou || !_drag) return;
    const d = _drag;
    d.gad.style.left = (e.clientX - d.offX) + 'px';
    d.gad.style.top  = (e.clientY - d.offY) + 'px';
    // sobre quem o ponteiro está? o fantasma troca de lugar e as outras dançam
    const alvo = [...d.pai.children].find(el=>{ if (el===d.ph) return false;
      const q=el.getBoundingClientRect(); return e.clientX>=q.left&&e.clientX<=q.right&&e.clientY>=q.top&&e.clientY<=q.bottom; });
    if (alvo){
      const q = alvo.getBoundingClientRect();
      const sibs = [...d.pai.children].filter(x=>x!==d.ph);
      const antes = new Map(sibs.map(s=>[s.dataset.fk, s.getBoundingClientRect()]));
      if (e.clientY < q.top + q.height/2) d.pai.insertBefore(d.ph, alvo); else d.pai.insertBefore(d.ph, alvo.nextSibling);
      empacotar();
      sibs.forEach(s=>{ const a=antes.get(s.dataset.fk), b=s.getBoundingClientRect();
        const dx=a.left-b.left, dy=a.top-b.top;
        if (Math.abs(dx)>.5||Math.abs(dy)>.5){ s.style.transition='none'; s.style.transform=`translate(${dx}px,${dy}px)`;
          requestAnimationFrame(()=>{ s.style.transition='transform .35s cubic-bezier(.22,1,.36,1)'; s.style.transform=''; }); } });
    }
  };
  const cancel = ()=>{            // o navegador tomou o gesto: no celular, toque curto e parado ainda é toque (abre)
    if (comecou){ up(); return; }
    if (movel && !moveu && !direto && Date.now()-t0 < 600){ up(); return; }
    clearTimeout(timer);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
  };
  const up = ()=>{
    clearTimeout(timer);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    if (!comecou) { if (!direto && !moveu) alternarAbertura(id); return; }   // tap curto = abre/fecha a caixa (a janelona só pelo “ver todas”)
    const d = _drag; _drag = null;
    if (!d) return;
    const destino = d.ph.getBoundingClientRect();                  // o ímã: desliza até o lugar
    d.gad.style.transition = 'left .32s cubic-bezier(.3,1.35,.45,1), top .32s cubic-bezier(.3,1.35,.45,1)';
    d.gad.style.left = destino.left + 'px'; d.gad.style.top = destino.top + 'px';
    setTimeout(()=>{
      d.pai.insertBefore(d.gad, d.ph); d.ph.remove();
      d.gad.classList.remove('arrastando');
      ['position','left','top','width','zIndex','margin','pointerEvents','transition'].forEach(p=>d.gad.style[p]='');
      meusGadgets = [...$('#boardGrid').querySelectorAll('.gad[data-fk]')].map(g=>g.dataset.fk.slice(4));
      salvarGadgets(); posicionarCfg(); empacotar();
    }, 330);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
}
