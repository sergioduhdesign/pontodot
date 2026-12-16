// padrão: todo briefing abre com quem abriu a tarefa e quando (vale para tarefa criada por pessoa ou pela IA dela)
function abertaPor(t){
  try {
    const p = (typeof PERFIS !== 'undefined' ? PERFIS : []).find(x => x.id === t.created_by);
    const quando = t.created_at ? new Date(t.created_at).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }) + ' ' + new Date(t.created_at).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }) : '';
    if (!p && !quando) return '';
    return `<div style="font-size:12px;opacity:.65;margin:0 0 6px">Aberta por <b>${esc(p ? p.name : 'alguém da equipe')}</b>${quando ? ' · ' + quando : ''}</div>`;
  } catch (e) { return ''; }
}
// Pontodot · Robô do lote, navegação e blocos da tarefa (funções). Saiu do index.html na divisão por assunto; edite aqui.
async function roboLote(){
  if (ROBO.rodando || !window.REAL || document.hidden && /Mobi/i.test(navigator.userAgent)) return;
  ROBO.rodando = true;
  try {
    const { fila = [] } = await sdPonte('robo_fila', {});
    for (const f of fila) {
      const pg = await sdPonte('robo_pegar', { task_id: f.task_id });
      if (!pg.pegou) continue;
      const r = await roboTela(f);
      await sdPonte('robo_fim', Object.assign({ task_id: f.task_id }, r));
      Promise.resolve().then(carregarReal).catch(()=>{});
    }
  } catch(e) { console.warn('[robô do lote]', e.message); }
  ROBO.rodando = false;
}
function roboTela(f){
  return new Promise(resolve => {
    const url = f.set_id
      ? '/aprovacao.html?set=' + encodeURIComponent(f.set_id) + '&corrigir=1&drive=1&auto=1'
      : '/novo-lote.html?embed=1&modo=lote_drive&auto=1&task=' + encodeURIComponent(f.task_id);
    const fr = document.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
    fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:1280px;height:900px;opacity:0;pointer-events:none;border:0';
    let feito = false;
    const acabar = d => {
      if (feito) return; feito = true;
      clearTimeout(relogio); window.removeEventListener('message', ouvir); fr.remove();
      resolve({ ok: !!d.ok, tipo: d.tipo || (f.set_id ? 'correcao' : 'lote'), n: d.n || 0,
                set_id: d.set_id || f.set_id || null, motivo: d.motivo || '' });
    };
    const ouvir = ev => {
      if (ev.origin !== location.origin || ev.source !== fr.contentWindow || !ev.data || !ev.data.pdRobo) return;
      acabar(ev.data);
    };
    const relogio = setTimeout(() => acabar({ ok:false, motivo:'demorou mais de 10 minutos' }), 600000);
    window.addEventListener('message', ouvir);
    fr.src = url;
    document.body.appendChild(fr);
  });
}
   // a data da PD, não a de Greenwich
// ATRASADA — regra única da PD, a mesma do servidor: prazo interno ANTERIOR a hoje, não entregue e FORA de BRIEFING.
// Vence hoje não é atrasada; briefing que não começou não é atraso.
function ehAtrasada(t){ return !!t && t.status !== 'ENTREGUE' && t.status !== 'BRIEFING' && !!t.date_int && String(t.date_int).slice(0,10) < hojeISO(); }
function caraDe(t){
  const d = driveMap[t.id];
  if (d && (d.status === 'produzir' || d.status === 'corrigir')) return 'piscada';
  if (t.status === 'ENTREGUE') return 'radiante';
  if (t.status === 'ALTERAÇÃO') return 'braba';
  if (ehAtrasada(t)) return 'braba';
  if (t.status === 'ATENÇÃO') return 'uau';
  if (t.status === 'BRIEFING' || t.status === 'BUCHA') return 'neutra';
  if (d && d.status === 'pausado') return 'sono';
  return 'feliz';
}
function miniTexto(t){
  const d = driveMap[t.id];
  if (d && (d.status==='produzir'||d.status==='corrigir')) return `com a IA — ${d.status} r${d.rodada||1}`;
  return rotStatus(t.status);
}
// carrega TODAS as abertas, em páginas — nenhum corte silencioso
async function buscarTodasAbertas(){
  const tudo = [], PAG = 400;
  for (let i = 0; i < 10; i++){
    const { data, error } = await sbR.from('tasks').select(CAMPOS_TAREFA)
      .neq('status','ENTREGUE').order('date_int',{ascending:true,nullsFirst:false})
      .range(i*PAG, i*PAG + PAG - 1);
    if (error && /batata/i.test(error.message||'') && CAMPOS_TAREFA !== CAMPOS_V46){
      CAMPOS_TAREFA = CAMPOS_V46; i--; continue;          // migração v62 ainda não rodou
    }
    if (error && /prompt_ia|tarefa_mae_id|column/i.test(error.message||'') && CAMPOS_TAREFA !== CAMPOS_BASICOS){
      CAMPOS_TAREFA = CAMPOS_BASICOS; i--; continue;      // sem os campos novos, segue a vida
    }
    if (error){ console.warn('[tasks]', error.message); break; }
    tudo.push(...(data||[]));
    if (!data || data.length < PAG) break;
  }
  return tudo;
}
async function carregarReal(){
  const [ts, drv, ss, cms] = await Promise.all([
    buscarTodasAbertas().then(d => ({ data: d })),
    sbR.from('task_drive').select('task_id,status,rodada,folder_url,controle_url,referencia_url').in('status',['produzir','corrigir','pausado']),
    sbR.from('task_sessions').select('id,task_id').eq('user_id', perfil.id).is('ended_at', null),
    sbR.from('comments').select('body,created_at,task_id,profiles(name,avatar_url)').order('created_at',{ascending:false}).limit(24),
  ]);
  sbR.from('products').select('id,name,client_id').then(({data}) => { window.PD_PRODS = data || []; }).catch(()=>{});
  sbR.from('clients').select('id,name,color,logo_url,active,drive_id,drive_url')
    .then(({data}) => { clientesReais = data || []; })
    .catch(()=>{ sbR.from('clients').select('id,name,color,logo_url,active')
      .then(({data}) => { clientesReais = data || []; }).catch(()=>{}); });
  // quem mais está com o cronômetro rodando agora (o mostrador da PD)
  sbR.from('task_sessions').select('task_id,user_id,started_at,profiles(name)').is('ended_at', null).limit(40)
    .then(({data}) => { window.sessoesMinhas = (data||[]).filter(s => s.user_id === perfil.id).map(s => ({ task_id: s.task_id, started_at: s.started_at })); setTimeout(() => { try { pvAviso(); } catch(e){} }, 4000);
      window.sessoesEquipe = (data||[])
      .filter(s => s.user_id !== perfil.id)
      .map(s => ({ task_id: s.task_id, nome: s.profiles?.name || 'alguém' })); })
    .catch(()=>{ window.sessoesEquipe = []; });
  sbR.from('approval_sets').select('id,title,task_id,created_at').order('created_at',{ascending:false}).limit(6)
    .then(({data}) => { setsReais = data || []; }).catch(()=>{});
  tasksReais = ts.data || [];
  filaCarrega();
  driveMap = {}; (drv.data||[]).forEach(d => driveMap[d.task_id] = d);
  sessAbertas = {}; (ss.data||[]).forEach(x => sessAbertas[x.task_id] = x.id);

  const linha = t => ({
    id: t.id, nome: t.action, cara: caraDe(t),
    proj: `${t.clients?.name || 'SD'} | ${t.project || 'GERAL'}`,
    prazo: fmtD(t.date_cli || t.date_int),
    desc: t.obs || `Status: ${miniTexto(t)}.`,
    play: !!sessAbertas[t.id], real: t,
    resp: t.resp || '', st: t.status || '',
    ia: !!(driveMap[t.id] && driveMap[t.id].status !== 'pausado'),
    acoes: [ ['Ver a tarefa','azul',`abrirTarefaReal('${t.id}')`],
             ['Ver as peças','',`abrirArtesReais('${t.id}')`],
             ['Publicar','verde',`publicarTarefa('${t.id}')`] ],
  });
  const ord = [...tasksReais].sort((a,b)=>{
    const pa = driveMap[a.id]?2:0, pb = driveMap[b.id]?2:0;
    return (pb-pa) || String(a.date_int||'9').localeCompare(String(b.date_int||'9'));
  });
  TAREFAS.length = 0; ord.slice(0,5).forEach(t => TAREFAS.push(linha(t)));
  TAREFAS_MAIS.length = 0; ord.slice(5,30).forEach(t => TAREFAS_MAIS.push([t.id, t.action, caraDe(t)]));

  comentsReais = (cms.data||[]).map(c => ({ quem: c.profiles?.name || 'Equipe', tarefa: c.task_id,
    quando: (c.created_at||'').slice(0,16), texto: (c.body||'').slice(0,200) }));
  sbR.from('reunioes_controle').select('cliente,reuniao_em,resumo').order('reuniao_em',{ascending:false}).limit(8)
    .then(({data}) => { reunioesReais = data || []; }).catch(()=>{});

  const vistos = new Set(); CONVERSAS.length = 0;
  (cms.data||[]).forEach(c => {
    const quem = c.profiles?.name || 'Equipe';
    if (quem === perfil.name || vistos.has(quem) || CONVERSAS.length >= 6) return;
    vistos.add(quem);
    const t = tasksReais.find(x => x.id === c.task_id);
    const dt = new Date(c.created_at);
    CONVERSAS.push({ quem, av: c.profiles?.avatar_url || null, ini: quem.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase(),
      h: `${String(dt.getHours()).padStart(2,'0')}h${String(dt.getMinutes()).padStart(2,'0')}`,
      ultima: (c.body||'').slice(0,90), tarefa: c.task_id || '', tnome: t ? t.action.slice(0,34) : '' });
  });
  try { pintarBolinhas(); } catch(e){}
  const aviso = $('#aviso-pess');
  if (aviso && CONVERSAS[0]) aviso.textContent = `${CONVERSAS[0].quem} falou na ${CONVERSAS[0].tarefa}…`;

  const nIA = Object.values(driveMap).filter(d => d.status !== 'pausado').length;
  if (IAS[0]) IAS[0].d = `${nIA} tarefa${nIA===1?'':'s'} com a IA agora · chamados por e-mail`;
  if (IAS[1]) IAS[1].d = `revisor da PD · responde no “Fale comigo”`;

  // o verso conta a verdade
  const nCli = new Set(tasksReais.map(t=>t.clients?.name||'SD')).size;
  const hj = hojeISO(); const nAtr = tasksReais.filter(ehAtrasada).length;
  MODULOS1[0][1] = `${tasksReais.length} abertas · ${nAtr} atrasadas · ${nIA} com a IA`;
  MODULOS1[1][1] = setsReais.length ? `${setsReais.length} lote${setsReais.length>1?'s':''} recentes` : 'nenhum lote recente';
  MODULOS2[0][1] = `${nCli} com tarefa aberta`;
  MODULOS2[1][1] = EQUIPE.slice(0,5).map(n=>n[0]+n.slice(1).toLowerCase()).join(' · ');
  const g1=$('#vGrade1'), g2=$('#vGrade2');
  if (g1) g1.innerHTML = MODULOS1.map(vMod).join('');
  if (g2) g2.innerHTML = MODULOS2.map(vMod).join('');
  render();
}
// play/pause de verdade: grava a sessão no banco (o cronômetro do SD)
async function playReal(t){
  if (!window.REAL || !t.real) return;
  try {
    if (t.play){
      const { data } = await sbR.from('task_sessions').insert({ task_id: t.id, user_id: perfil.id }).select().single();
      if (data) sessAbertas[t.id] = data.id;
    } else if (sessAbertas[t.id]){
      await sbR.from('task_sessions').update({ ended_at: new Date().toISOString() }).eq('id', sessAbertas[t.id]);
      delete sessAbertas[t.id];
    }
  } catch(e){ console.warn('[play]', e.message); }
}
// desligar/ligar uma IA é coisa de admin: pede a senha de novo, sempre
function alternarIA(i){
  if (!window.REAL){ IAS[i].on = !IAS[i].on; renderFlip(); return; }
  miniEscolha(`${IAS[i].on?'Desligar':'Ligar'} ${IAS[i].n}`,
    `<div class="nota" style="width:100%;margin:-4px 0 6px">Só admin. Confirma com a tua senha:</div>
     <input type="password" id="senhaAdm" placeholder="senha" autocomplete="current-password"
       style="flex:1;min-width:200px;border:.5px solid var(--linha);border-radius:12px;background:none;color:inherit;padding:11px 14px;outline:none"
       onkeydown="if(event.key==='Enter')confirmarIA(${i})">
     <button class="btn cheio" style="background:var(--rosa);min-height:42px" onclick="confirmarIA(${i})">Confirmar</button>`);
  setTimeout(()=>$('#senhaAdm')?.focus(), 80);
}
async function confirmarIA(i){
  const s = $('#senhaAdm')?.value || '';
  if (!s) return;
  const ehAdm = perfil && (perfil.is_admin || perfil.role === 'admin' || /sergio|sérgio/i.test(perfil.name||''));
  if (!ehAdm){ fecharJanela(); toast('Só admin pode mexer nas IAs.'); return; }
  const { error } = await sbR.auth.signInWithPassword({ email: perfil.email, password: s });
  if (error){ toast('Senha não confere.'); return; }
  IAS[i].on = !IAS[i].on;
  fecharJanela(); renderFlip();
  toast(`${IAS[i].n} ${IAS[i].on?'ligada':'desligada'}.`);
}
// configurar o box de relatórios: a escolha fica gravada
function configurarBI(ev){
  abrirMenuSel(ev, '<div class="mini">O QUE ESTE BOX MOSTRA</div>' +
    [['status','Abertas por status'],['cliente','Abertas por cliente'],['resp','Carga por responsável'],['semana','Por semana']]
    .map(([k,r])=>`<button onclick="fecharMenuCtx();try{localStorage.setItem('sd_bi','${k}')}catch(e){};renderFlip()">${r}</button>`).join(''));
}
// o app do verso recarrega depois de qualquer mudança nossa — nada de dado velho
function atualizarVersoApp(){
  try {
    const w = $('#appFrame')?.contentWindow; if (!w) return;
    if (typeof w.loadTasks === 'function') Promise.resolve(w.loadTasks()).then(()=>{ try{ w.render && w.render(); }catch(e){} });
    else if (typeof w.render === 'function') w.render();
  } catch(e){}
}
// abrir uma tela específica do SD completo (verso)
// a Escola Agêntica é do computador: no celular/app mostramos um aviso gentil
function irParaEscola(){
  if (typeof ehDesk === 'function' && !ehDesk()){
    abrirJanela(`<div class="caixa invertida" style="padding:24px 22px">
      <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:22px;font-weight:400">Escola Agêntica</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
      <p style="margin:14px 0 6px;line-height:1.5">Desculpe, a Escola Agêntica de Catum ainda não funciona no celular ainda.</p>
      <p style="margin:0;opacity:.7;font-size:13.5px">Acesse pelo computador para ver o mural, os cursos e os alunos.</p></div>`);
    return;
  }
  fecharJanela(); abrirNoVerso('feed');
}
function abrirNoVerso(view){
  if (!ehDesk()){ abrirAppMovel(view); return; }
  const m = $('#mundo');
  const vai = ()=>{ try { const w = $('#appFrame')?.contentWindow; if (w && typeof w.setView==='function') w.setView(view); } catch(e){} };
  if (!m.classList.contains('virado')){ virarJa(); setTimeout(vai, 250); } else vai();
}
function miniEscolha(titulo, botoes){
  abrirJanela(`<div class="caixa invertida" style="padding:22px 20px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:21px;font-weight:400;letter-spacing:-.01em">${titulo}</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">${botoes}</div>
  </div>`);
}
// gavetinha seletora: desce colada no botão, como um select da PD
function abrirMenuSel(ev, itensHtml){
  const m = $('#menuCtx'); if (!m) return;
  m.innerHTML = itensHtml;
  m.classList.remove('oculto');
  const r = ev && ev.target ? ev.target.closest('button,.btn')?.getBoundingClientRect() : null;
  const mw = m.offsetWidth, mh = m.offsetHeight;
  const x = r ? r.left : (innerWidth-mw)/2, y = r ? r.bottom + 6 : (innerHeight-mh)/2;
  m.style.left = Math.min(x, innerWidth - mw - 10) + 'px';
  m.style.top  = Math.min(y, innerHeight - mh - 10) + 'px';
}
function escolherStatus(ev, id){
  if (typeof ev === 'string'){ id = ev; ev = null; }
  abrirMenuSel(ev, `<div class="mini">STATUS DE ${id}</div>` + STATUS_SD.map(s =>
    `<button onclick="fecharMenuCtx();aplicarCampo('${id}','status','${s}')">${rotStatus(s)}</button>`).join(''));
}
// IAs que recebem tarefa pelo mesmo campo dos humanos (externas conectadas + as da PD). Vem do servidor, que também prepara a chave de cada uma.
window.IAS_RESP = window.IAS_RESP || [];
async function iasRespCarrega(){
  try { if (!window.REAL || ehCliente()) return; const { data:{ session } } = await sbR.auth.getSession(); if (!session) return;
    const r = await fetch('/pd-chaves.php', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'ias_equipe' }) });
    const j = await r.json().catch(() => ({})); if (r.ok && Array.isArray(j.ias)) window.IAS_RESP = j.ias.filter(i => i.pronta);
    if (r.ok && j.quem) window.IAS_QUEM = j.quem;   // quem é quem: IAs de trabalho (junto das pessoas) e conexões técnicas (lista pequena)
  } catch(e){}
}
function iaRespRotulo(i){ return i.nome + (i.tipo === 'externa' ? ' · IA conectada' : ' · IA de Catum'); }
function nomeDoResp(k){ const i = (window.IAS_RESP || []).find(x => x.chave === String(k || '').toUpperCase()); return i ? i.nome : k; }
function escolherResp(ev, id){
  if (typeof ev === 'string'){ id = ev; ev = null; }
  const ias = window.IAS_RESP || [];
  abrirMenuSel(ev, `<div class="mini">PASSAR ${id} PRA…</div>` + EQUIPE.map(r =>
    `<button onclick="fecharMenuCtx();aplicarCampo('${id}','resp','${r}')">${r}</button>`).join('')
    + ias.map(i => `<button title="${esc(i.papel || i.dona || '')}" onclick="fecharMenuCtx();aplicarCampo('${id}','resp','${esc(i.chave)}')">${esc(iaRespRotulo(i))}</button>`).join(''));
}
function escolherCliente(ev, id){
  ev && ev.stopPropagation && ev.stopPropagation();
  const ativos = (clientesReais||[]).filter(c=>c.active!==false);
  if (!ativos.length){ toast('Clientes ainda carregando…'); return; }
  abrirMenuSel(ev, `<div class="mini">CLIENTE DE ${id}</div>
    <button onclick="fecharMenuCtx();aplicarCampo('${id}','client_id',null)">PD (interna, sem cliente)</button>` +
    ativos.map(c=>`<button onclick="fecharMenuCtx();aplicarCampo('${id}','client_id',${JSON.stringify(c.id)})">${esc(c.name)}</button>`).join(''));
}
function escolherSemana(ev, id){
  ev && ev.stopPropagation && ev.stopPropagation();
  const ops = [...new Set(['ESTA SEMANA','PRÓXIMA SEMANA','SEM DATA', ...tasksReais.map(t=>t.week).filter(Boolean)])];
  abrirMenuSel(ev, `<div class="mini">SEMANA DE ${id}</div>` + ops.map(s =>
    `<button onclick="fecharMenuCtx();aplicarCampo('${id}','week','${s.replace(/'/g,'’')}')">${s}</button>`).join(''));
}
// edição inline: clica no campo, edita e salva — sem formulário antigo, sem virar pro verso
function editarInline(ev, id, campo, tipo){
  ev && ev.stopPropagation && ev.stopPropagation();
  if (ev && ev.target && ev.target.closest('a')) return;      // link dentro da obs continua link
  const alvo = ev.currentTarget;
  if (!alvo || alvo.querySelector('input,textarea')) return;
  const t = tasksReais.find(x=>x.id===id) || {};
  const atual = campo==='action' ? (t.action||'') : campo==='obs' ? (t.obs||'')
    : campo==='project' ? (t.project||'') : String(t[campo]||'').slice(0,10);
  let el;
  if (tipo==='area'){ el = document.createElement('textarea'); el.rows = 5; }
  else { el = document.createElement('input'); el.type = tipo==='data' ? 'date' : 'text'; }
  el.className = 'tc-edit-input'; el.value = atual;
  alvo.dataset.antes = alvo.innerHTML; alvo.innerHTML = ''; alvo.appendChild(el);
  el.focus();
  if (tipo!=='data'){ try { el.setSelectionRange(el.value.length, el.value.length); } catch(e){} }
  let feito = false;
  const volta = ()=>{ alvo.innerHTML = alvo.dataset.antes; };
  const salvar = async ()=>{
    if (feito) return; feito = true;
    const v = el.value.trim();
    if (v === String(atual).trim()){ volta(); return; }
    const up = {}; up[campo] = v || null;
    try {
      const { error } = await sbR.from('tasks').update(up).eq('id', id);
      if (error) throw error;
      toast('Salvo na ' + id + '.');
      await carregarReal(); atualizarVersoApp();
      if (!$('#tarefaCheia').classList.contains('oculto')) abrirTarefaReal(id); else render();
    } catch(e){ toast('Não salvou: ' + e.message); volta(); }
  };
  el.onblur = salvar;
  el.onkeydown = e => {
    if (e.key==='Enter' && tipo!=='area'){ e.preventDefault(); salvar(); }
    if (e.key==='Escape'){ feito = true; volta(); }
  };
}
async function escolherProduto(ev, id){
  ev && ev.stopPropagation && ev.stopPropagation();
  const t = tasksReais.find(x=>x.id===id) || {};
  try {
    let q = sbR.from('products').select('id,name').order('name');
    if (t.client_id) q = q.eq('client_id', t.client_id);
    const { data } = await q;
    abrirMenuSel(ev, `<div class="mini">PRODUTO DE ${id}</div><button onclick="fecharMenuCtx();aplicarCampo('${id}','product_id',null)">Sem produto</button>` +
      (data||[]).map(p=>`<button onclick="fecharMenuCtx();aplicarCampo('${id}','product_id',${JSON.stringify(p.id)})">${esc(p.name)}</button>`).join(''));
  } catch(e){ toast('Não deu: ' + e.message); }
}
// botão Editar: tudo da tarefa num formulário só
async function editarTarefaTudo(id){
  const t = tasksReais.find(x=>x.id===id); if (!t) return;
  const ativos = (clientesReais||[]).filter(c=>c.active!==false);
  let prods = [];
  try { let q = sbR.from('products').select('id,name,client_id').order('name'); const r = await q; prods = r.data||[]; } catch(e){}
  const inp = 'width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid rgba(128,128,128,.35);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:13.5px';
  const lab = x=>`<label style="display:block;font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.6;margin:12px 0 4px">${x}</label>`;
  window._edProds = prods;
  abrirJanela(`<div class="caixa" style="padding:20px;max-height:86vh;overflow-y:auto"><h3 style="margin:0 0 4px">Editar ${esc(id)}</h3>
    ${lab('Título')}<input id="edAction" style="${inp}" value="${esc(t.action||'')}">
    ${lab('Cliente')}<select id="edCli" style="${inp}" onchange="edFiltraProd()"><option value="">PD (interna, sem cliente)</option>${ativos.map(c=>`<option value="${esc(c.id)}"${c.id===t.client_id?' selected':''}>${esc(c.name)}</option>`).join('')}</select>
    ${lab('Produto')}<select id="edProd" style="${inp}"></select>
    ${lab('Projeto')}<input id="edProj" style="${inp}" value="${esc(t.project||'')}">
    ${lab('Status')}<select id="edSt" style="${inp}">${STATUS_SD.map(x=>`<option value="${x}"${x===t.status?' selected':''}>${esc(rotStatus(x))}</option>`).join('')}</select>
    ${lab('Responsável')}<select id="edResp" style="${inp}">${(()=>{ const nr=x=>semAcento(String(x||'')).toUpperCase().trim(); const atual=String(t.resp||''); let ops=(PERFIS||[]).filter(x=>x.role!=='client'&&!x.client_id).map(x=>chaveDe(x)).filter(Boolean); ops=[...new Set(ops.length?ops:EQUIPE.map(nr))]; let achou=ops.find(o=>nr(o)===nr(atual)); if(!achou&&atual){ ops.unshift(atual); achou=atual; } const ias=(window.IAS_RESP||[]).filter(i=>!ops.includes(i.chave)); return ops.map(o=>`<option value="${esc(o)}"${o===achou?' selected':''}>${esc(nomeDoResp(o))}</option>`).join('') + ias.map(i=>`<option value="${esc(i.chave)}">${esc(iaRespRotulo(i))}</option>`).join(''); })()}</select>
    ${lab('Entrega interna')}<input id="edDi" type="date" style="${inp}" value="${String(t.date_int||'').slice(0,10)}">
    ${lab('Entrega cliente')}<input id="edDc" type="date" style="${inp}" value="${String(t.date_cli||'').slice(0,10)}">
    ${lab('Briefing')}<textarea id="edObs" rows="7" style="${inp};resize:vertical">${esc(t.obs||'')}</textarea>
    <div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end"><button class="btn" onclick="fecharJanela()">Cancelar</button><button class="btn cheio" onclick="salvarTarefaTudo('${id}')">Salvar</button></div></div>`, true);
  window._edProdAtual = t.product_id || '';
  edFiltraProd();
}
function edFiltraProd(){
  const c = $('#edCli').value, sel = $('#edProd'); if (!sel) return;
  const l = (window._edProds||[]).filter(p=>!c || p.client_id===c);
  sel.innerHTML = '<option value="">Sem produto</option>' + l.map(p=>`<option value="${esc(p.id)}"${p.id===window._edProdAtual?' selected':''}>${esc(p.name)}</option>`).join('');
}
async function salvarTarefaTudo(id){
  const v = x=>($('#'+x)||{}).value;
  const up = { action:v('edAction').trim()||null, client_id:v('edCli')||null, product_id:v('edProd')||null, project:v('edProj').trim()||null,
    status:v('edSt'), resp:v('edResp'), date_int:v('edDi')||null, date_cli:v('edDc')||null, obs:v('edObs')||null };
  try {
    const { error } = await sbR.from('tasks').update(up).eq('id', id);
    if (error) throw error;
    await carregarReal(); atualizarVersoApp(); fecharJanela(); toast(id + ' atualizada.');
    if (tasksReais.some(x=>x.id===id)) abrirTarefaReal(id); else { fecharTarefa(); render(); }
  } catch(e){ toast('Não deu: ' + e.message); }
}
async function aplicarCampo(id, campo, valor){
  try {
    const { error } = await sbR.from('tasks').update({ [campo]: valor }).eq('id', id);
    if (error) throw error;
    await carregarReal(); atualizarVersoApp();
    fecharJanela();
    const aindaAberta = tasksReais.some(x=>x.id===id);
    if (campo === 'status' && valor === 'ENTREGUE'){
      fecharTarefa(); toast(`${id} entregue — saiu das abertas. 🎉`); render(); return;
    }
    toast(campo==='product_id' ? `${id} — produto atualizado` : campo==='client_id' ? `${id} — cliente atualizado` : campo==='week' ? `${id} — semana atualizada` : `${id} → ${valor}`);
    if (!$('#tarefaCheia').classList.contains('oculto')){
      if (aindaAberta) { abrirTarefaReal(id); return; }
      fecharTarefa();
    }
    selecionada = TAREFAS.findIndex(x=>x.id===id);
    render();
  } catch(e){ toast('Não deu: ' + e.message); }
}
// a página da tarefa (desenho 3) com dados reais: conversa, status, play
// avatares da tarefa: a pessoa responsável + a IA dela no processo (toca no rosto para passar a tarefa)
function tcAvatares(t){
  const r = String(t.resp || '').toUpperCase();
  const p = (PERFIS || []).find(x => (typeof chaveDe === 'function' ? chaveDe(x) : (x.name || '').split(' ')[0].toUpperCase()) === r) || (PERFIS || []).find(x => (x.name || '').split(' ')[0].toUpperCase() === r);
  const ini = (p ? p.name : t.resp || '?').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
  const humano = p && p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="${esc(p.name)}" style="width:40px;height:40px;border-radius:50%;object-fit:cover">` : `<span style="width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,.08);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:500">${esc(ini)}</span>`;
  const ias = (typeof IACASA !== 'undefined' && IACASA.d && IACASA.d.ias) || null;
  if (!ias && typeof IACASA !== 'undefined' && !IACASA.d && !IACASA.pedindo && typeof iasCarrega === 'function'){ IACASA.pedindo = true; Promise.resolve(iasCarrega()).then(() => { IACASA.pedindo = false; if (IACASA.d && !$('#tarefaCheia').classList.contains('oculto') && $('#tarefaCheia .ntc-id') && $('#tarefaCheia .ntc-id').textContent.indexOf(t.id) === 0) abrirTarefaReal(t.id); }).catch(() => { IACASA.pedindo = false; }); }
  const sem = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase(), rn = sem(r);
  const ia = (ias || []).find(i => sem(String(i.dona || '').split(' ')[0]) === rn || sem(i.dona_chave) === rn || (p && sem(i.dona) === sem(p.name)));
  const iaH = ia ? `<img src="/icone-ia.php?p=${encodeURIComponent(ia.personagem)}&s=80" alt="${esc(ia.nome)}" title="${esc(ia.nome)} · IA de ${esc(ia.dona)}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;margin-left:-10px;border:2px solid #F4F3EF">` : '';
  return `<span style="display:flex;align-items:center;flex-shrink:0;cursor:pointer" title="${esc(p ? p.name : t.resp || '')}${ia ? ' + ' + esc(ia.nome) + ' (IA)' : ''} — toca pra passar a tarefa" onclick="escolherResp(event,'${t.id}')">${humano}${iaH}</span>`;
}
async function abrirTarefaReal(id){
  try { visitarTarefa(id); } catch(e){}
  let t = tasksReais.find(x=>x.id===id);
  if (!t && window.REAL){
    // não tá na lista? busca direto no banco — entregue, programada, o que for
    try {
      const { data } = await sbR.from('tasks').select(CAMPOS_TAREFA).eq('id', id).single();
      if (data){ t = data; if (!tasksReais.some(x=>x.id===data.id)) tasksReais.push(data); }
    } catch(e){}
  }
  if (!t){ if (!window.REAL) { abrirTarefa(); return true; } toast('A ' + id + ' não existe no banco.'); return false; }
  fecharJanela(); modoChat(false); selecionada = -1;
  const dpop = $('#detPop'); if (dpop){ dpop.classList.add('oculto'); dpop.innerHTML=''; }
  const el = $('#tarefaCheia');
  el.classList.remove('oculto');
  document.querySelectorAll('.fundo').forEach(f=>f.classList.add('fumado'));
  $('#telaHome').style.visibility = 'hidden';
  const tempo = t.total_seconds ? ` · <span style="font-variant-numeric:tabular-nums">${Math.floor(t.total_seconds/3600)}h${String(Math.floor(t.total_seconds%3600/60)).padStart(2,'0')} trabalhadas</span>` : '';
  // tudo que a caixa antiga tinha, aqui e editável: clica no campo e muda
  const campo9 = (r,v,click,tip)=>`<div class="tc-camp${click?' edit':''}"${click?` onclick="${click.replace(/"/g,'&quot;')}" title="${tip||'Toca pra editar'}"`:''}><span>${r}</span><b>${v||'—'}</b></div>`;
  const ehAdm = !!(perfil && (perfil.is_admin || perfil.role === 'admin' || /sergio|sérgio/i.test(perfil.name || '')));
  const corStatusTarefa = COR_SEL[caraDe(t)] || 'currentColor';
  const rodando = !!sessAbertas[t.id];
  el.classList.add('sem-ajuda');
  el.innerHTML = `
  <div class="caixa tc-caixa invertida cp tcn" style="--stc:${corStatusTarefa}">
    <div class="cp-top">
      <button class="btn cp-b cp-ic" style="${rodando?'color:var(--verde);border-color:var(--verde)':''}" title="${rodando?'Pausar o cronômetro de produção':'Iniciar o cronômetro de produção (conta o tempo trabalhado nesta tarefa)'}" aria-label="cronômetro" onclick="playTarefa('${t.id}')">${icoPlay(rodando,15)}${t.total_seconds ? `<small style="margin-left:5px;font-variant-numeric:tabular-nums">${Math.floor(t.total_seconds/3600)}h${String(Math.floor(t.total_seconds%3600/60)).padStart(2,'0')}</small>` : ''}</button>
      ${(driveMap[t.id] && !['produzir','corrigir'].includes(driveMap[t.id].status)) ? `<button class="btn cp-b cp-ic" title="Mandar a IA começar agora" aria-label="IA começa" onclick="fecharTarefa();forcarStart('${t.id}')">▶</button>` : ''}
      <button id="tcLike" class="btn cp-b cp-ic" onclick="curtirTarefa('${t.id}')" title="Curtir">${coracaoSvg(false)}</button>
      <button class="btn cp-b cp-ic" onclick="compartilharTarefa(event,'${t.id}')" title="Compartilhar o link da tarefa">${icoMini('compart',15)}</button>
      <span style="flex:1"></span>
      <button class="btn cp-b" style="padding:0 12px;font-size:12px" onclick="editarTarefaTudo('${t.id}')" title="Editar todos os campos da tarefa">✎ Editar</button>
      <button class="btn cp-b cp-ic" onclick="copiarTarefa('${t.id}',this)" title="Copiar toda a informação da tarefa" aria-label="copiar"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg></button>
      ${ehAdm ? `<button class="btn cp-b cp-ic" style="color:var(--rosa)" onclick="excluirTarefa(event,'${t.id}')" title="Excluir a tarefa" aria-label="excluir"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg></button>` : ''}
      <button class="acao-cab tc-x" onclick="fecharTarefa()" aria-label="Fechar">✕</button>
    </div>
    <div class="tc-topo" style="margin-top:10px">
      ${tcAvatares(t)}
      <div style="flex:1;min-width:0">
        <div class="ntc-id">${t.id}${tempo} ${(window.PDCARD && PDCARD.batataHTML(t)) || ''}</div>
        <div style="display:flex;align-items:center;gap:10px;margin:2px 0 1px"><span style="display:flex;flex-shrink:0;line-height:0" title="${esc(rotStatus(t.status))}">${cara(caraDe(t),26,corStatusTarefa)}</span>
        <h3 class="edit ntc-t" style="margin:0;font-size:22px;line-height:1.15" title="Toca pra editar o título" onclick="editarInline(event,'${t.id}','action','texto')">${esc(t.action)}</h3></div>
        <div class="ntc-c">${esc(t.clients?.name||'SD')}${t.products?.name ? ' · ' + esc(t.products.name) : ''}</div>
      </div>
      ${t.cover_url?`<img src="${t.cover_url}" style="width:64px;height:64px;object-fit:cover;border-radius:12px;flex-shrink:0">`:''}
    </div>
    <div class="tc-grade ntc-g">
      ${campo9('Cliente', t.clients?.name||'SD', `escolherCliente(event,'${t.id}')`, 'Trocar o cliente')}
      ${campo9('Produto', t.products?.name, `escolherProduto(event,'${t.id}')`, 'Trocar o produto')}
      ${campo9('Projeto', t.project||'GERAL', `editarInline(event,'${t.id}','project','texto')`)}
      ${campo9('Status', rotStatus(t.status), `escolherStatus(event,'${t.id}')`, 'Mudar o status')}
      ${campo9('Entrega · interna', fmtD(t.date_int), `editarInline(event,'${t.id}','date_int','data')`)}
      ${campo9('Entrega · cliente', fmtD(t.date_cli), `editarInline(event,'${t.id}','date_cli','data')`)}
    </div>
    <div class="tc-orelhas" id="tcOrelhas"></div>
    ${t.prompt_ia ? `<div class="tc-obs" style="max-height:200px;overflow-y:auto;white-space:pre-wrap;cursor:pointer" title="Abrir o briefing completo" onclick="verPromptTarefa('${t.id}')"><small style="display:block;opacity:.5;letter-spacing:.1em;text-transform:uppercase;font-size:10px;margin-bottom:4px">Briefing</small>${abertaPor(t)}${String(t.prompt_ia).replace(/</g,'&lt;')}</div>`
      : `<div class="tc-obs edit" style="${t.obs?'':'opacity:.5'}" title="Toca pra editar" onclick="editarInline(event,'${t.id}','obs','area')"><small style="display:block;opacity:.5;letter-spacing:.1em;text-transform:uppercase;font-size:10px;margin-bottom:4px">Briefing</small>${abertaPor(t)}${t.obs ? String(t.obs).replace(/</g,'&lt;').replace(/(https?:\/\/\S+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g,'<br>') : '+ escreva o briefing…'}</div>`}
    <div id="tcCheck"></div>
    <div id="tcDrive"></div>
    <div id="tcFixes"></div>
    <div id="tcApr"></div>
    <div class="tc-rolo" id="tcEventos"><div class="nota">puxando a conversa…</div></div>
    <div class="tc-pe" style="display:flex;gap:6px;align-items:center">
      <div class="tc-emojis">${['👍','❤️','🔥','😂','🙏','✅'].map(e=>`<button title="${e}" onclick="const c=$('#tcCampo');if(c){c.value+='${e}';c.focus()}">${e}</button>`).join('')}</div>
      <div class="fala" style="flex:1;min-width:140px"><input id="tcCampo" placeholder="Comentar na tarefa…" autocomplete="off"
        onkeydown="if(event.key==='Enter')comentarReal('${t.id}')"></div>
      <button class="manda" onclick="comentarReal('${t.id}')" aria-label="Enviar">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7.5 7L9 19"/></svg></button>
    </div>
  </div>`;

  el.onclick = e => { if (e.target === el) fecharTarefa(); };
  setTimeout(()=>{ const c=el.querySelector('.tc-caixa'); if(c){ delete c.dataset.fio; fio(c); } }, 30);
  carregarEventos(id);
  desenharOrelhasNovo(id);
  carregarLike(id);
  carregarDriveBox(id);
  carregarAprovacao(id);
  try { if (window.PDCK && window.REAL) PDCK.montar(sbR, id, '#tcCheck'); } catch(e){}
  return true;
}
// Lista colada no chat: pergunta se é checklist e, se for, cria UMA tarefa com os itens
async function criarChecklistChat(r){
  try {
    limparCampo($('#campo'));
    const linhas = String(r.resto || '').split('\n').filter(Boolean);
    const titulo = (linhas[0] || ('Lista do dia ' + new Date().toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }))).slice(0, 160);
    const { data: nid, error: eid } = await sbR.rpc('next_task_id'); if (eid || !nid) throw new Error(eid?.message || 'sem id novo');
    const nova = { id: nid, action: titulo, status: 'BRIEFING', resp: (chaveDe(perfil) || 'SD').toUpperCase(), project: 'GERAL', week: 'ESTA SEMANA', created_by: perfil.id, obs: linhas.slice(1).join('\n') || null };
    const { data, error } = await sbR.from('tasks').insert(nova).select('id').single(); if (error) throw error;
    await PDCK.salvar(sbR, data.id, r.itens.map(PDCK.novo));
    toast('Tarefa ' + data.id + ' criada com ' + r.itens.length + ' itens.');
    try { await carregarReal(); atualizarVersoApp(); } catch(e){}
    abrirTarefaReal(data.id);
  } catch(e){ toast('Não consegui criar a lista: ' + (e.message || e)); }
}
async function carregarLike(id){
  const el = $('#tcLike'); if (!el || !window.REAL) return;
  try {
    const { count } = await sbR.from('task_likes').select('id',{count:'exact',head:true}).eq('task_id', id);
    const { data: meu } = await sbR.from('task_likes').select('id').eq('task_id', id).eq('user_id', perfil.id).maybeSingle();
    el.innerHTML = `${coracaoSvg(!!meu)} <b>${count||0}</b>`;
    el.dataset.meu = meu ? meu.id : '';
    el.classList.toggle('tc-like-on', !!meu);
  } catch(e){}
}
async function curtirTarefa(id){
  const el = $('#tcLike');
  try {
    if (el && el.dataset.meu) await sbR.from('task_likes').delete().eq('id', el.dataset.meu);
    else await sbR.from('task_likes').insert({ task_id: id, user_id: perfil.id });
  } catch(e){ toast('Não deu: ' + e.message); }
  carregarLike(id);
}
function compartilharTarefa(ev, id){
  ev && ev.stopPropagation && ev.stopPropagation();
  abrirMenuSel(ev, `<div class="mini">COMPARTILHAR ${id}</div>
    <button onclick="fecharMenuCtx();linkTarefa('${id}','copy')">Copiar o link</button>
    <button onclick="fecharMenuCtx();linkTarefa('${id}','whatsapp')">Mandar no WhatsApp</button>
    <button onclick="fecharMenuCtx();linkTarefa('${id}','open')">Abrir o link</button>`);
}
async function linkTarefa(id, modo){
  try {
    const { data: token, error } = await sbR.rpc('create_task_share_token', { p_task_id: id });
    if (error || !token) throw error || new Error('sem token');
    const url = `${location.origin}/share-task.php?t=${encodeURIComponent(token)}`;
    if (modo === 'copy'){ try { await navigator.clipboard.writeText(url); toast('Link copiado.'); } catch(e){ prompt('Copia o link:', url); } }
    else if (modo === 'whatsapp'){ const t = tasksReais.find(x=>x.id===id);
      window.open('https://wa.me/?text=' + encodeURIComponent((t ? t.action + ' — ' : '') + 'confere: ' + url), '_blank'); }
    else window.open(url, '_blank');
  } catch(e){ toast('Não consegui gerar o link.'); }
}
// ------- as orelhas (tarefa mãe / filha), na cara nova -------
async function desenharOrelhasNovo(id){
  const box = $('#tcOrelhas'); if (!box || !window.REAL) return;
  const t = tasksReais.find(x=>x.id===id); if (!t){ box.innerHTML=''; return; }
  let mae = t.tarefa_mae_id ? tasksReais.find(x=>x.id===t.tarefa_mae_id) : null;
  if (t.tarefa_mae_id && !mae){ try { const { data } = await sbR.from('tasks').select('id,action,status').eq('id', t.tarefa_mae_id).single(); mae = data; } catch(e){} }
  let filha = null;
  try { const { data } = await sbR.from('tasks').select('id,action,status').eq('tarefa_mae_id', id).limit(1); filha = data && data[0]; } catch(e){}
  const lado = (rot, tk, qd) => tk
    ? `<div class="tc-orelha" role="button" title="Abrir ${tk.id}" onclick="abrirTarefaReal('${tk.id}')">
        <span class="ol">${rot}<button title="Desvincular" onclick="event.stopPropagation();desvincularNovo(event,'${qd==='mae'?id:tk.id}','${id}')">✕</button></span>
        <span class="ot">${esc(tk.action)}</span><span class="os">${rotStatus(tk.status)}</span></div>`
    : `<div class="tc-orelha vazia" role="button" style="opacity:.6" onclick="pickerOrelha('${qd}','${id}')">
        <span class="ol">${rot}</span><span class="ot">+ ligar uma tarefa</span>
        <span class="os">${qd === 'mae' ? 'o que veio antes' : 'o que vem depois'}</span></div>`;
  box.innerHTML = lado('‹ ANTERIOR', mae, 'mae') + lado('SEGUINTE ›', filha, 'filha');
}
function desvincularNovo(ev, idQueSolta, voltar){
  abrirMenuSel(ev, `<div class="mini">DESFAZER A CADEIA?</div>
    <button style="color:var(--rosa);font-weight:600" onclick="fecharMenuCtx();desvincularNovo2('${idQueSolta}','${voltar}')">Sim, desvincular</button>
    <button onclick="fecharMenuCtx()">Deixa como está</button>`);
}
async function desvincularNovo2(idQueSolta, voltar){
  try { await sbR.from('tasks').update({ tarefa_mae_id: null }).eq('id', idQueSolta); toast('Cadeia desfeita — as duas continuam existindo.'); }
  catch(e){ toast('Não deu: ' + e.message); }
  await carregarReal(); atualizarVersoApp(); abrirTarefaReal(voltar);
}
function pickerOrelha(qd, id){
  window._orelha = { qd, id };
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:21px;font-weight:400">${qd==='mae'?'Qual tarefa veio ANTES desta?':'Qual tarefa vem DEPOIS desta?'}</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela();abrirTarefaReal('${id}')" aria-label="Fechar">✕</button></div>
    <input class="tc-edit-input" placeholder="buscar pela tarefa…" style="margin:10px 0;padding:10px 13px" oninput="filtrarOrelha(this.value)">
    <div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain" id="orLista"></div></div>`, true);
  filtrarOrelha('');
}
function filtrarOrelha(q){
  const L = $('#orLista'); if (!L || !window._orelha) return;
  const { id } = window._orelha; q = (q||'').toLowerCase();
  const fil = tasksReais.filter(x => x.id !== id &&
    (!q || (x.action+' '+x.id+' '+(x.clients?.name||'')).toLowerCase().includes(q))).slice(0,30);
  L.innerHTML = fil.map(x=>`<button class="t-linha" onclick="ligarOrelha('${x.id}')">
    <span class="t-clichip">${esc(x.clients?.name||'SD')}</span>
    <div class="t-main"><span class="nome" style="flex:none">${esc(x.action)}</span><small>${x.id}</small></div>
  </button>`).join('') || '<div class="nota">Nada com esse nome nas abertas.</div>';
}
async function ligarOrelha(outro){
  const { qd, id } = window._orelha || {}; if (!id) return;
  try {
    if (qd === 'mae') await sbR.from('tasks').update({ tarefa_mae_id: outro }).eq('id', id);
    else await sbR.from('tasks').update({ tarefa_mae_id: id }).eq('id', outro);
    toast('Cadeia ligada.');
  } catch(e){ toast('Não deu: ' + e.message); }
  fecharJanela(); await carregarReal(); atualizarVersoApp(); abrirTarefaReal(id);
}
// ------- popup com página do SD dentro (subir material, lote completo) -------
function popupIframe(url, titulo){
  // página do SD dentro de uma caixa clara só: logo da PD, NOME da tarefa, código · cliente, e a página embaixo (sem caixa dentro de caixa)
  const m = /[?&]task=([^&]+)/.exec(url), tid = m ? decodeURIComponent(m[1]) : '';
  const t = tid ? (tasksReais || []).find(x => x.id === tid) : null;
  const verbo = String(titulo || '').split(' — ')[0];
  const nome = t ? t.action : String(titulo || '');
  const sub = t ? [tid, t.clients && t.clients.name, t.products && t.products.name].filter(Boolean).join(' · ') : (tid || '');
  abrirJanela(`<div data-sem-fio class="sem-ajuda" style="background:#F4F3EF;color:#15161A;height:100%;display:flex;flex-direction:column;border-radius:18px;overflow:hidden">
    <div style="display:flex;align-items:center;gap:14px;padding:16px 20px 12px;border-bottom:.5px solid rgba(0,0,0,.1)">
      <img src="/assets/logo-pontodot.svg" alt="PD" style="height:26px;flex-shrink:0">
      <div style="flex:1;min-width:0"><div style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.5">${esc(verbo)}</div>
        <div style="font-size:18px;font-weight:400;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(nome)}</div>
        <div style="font-size:12px;opacity:.6">${esc(sub)}</div></div>
      <a class="btn btn-ico" href="${url}" target="_blank" rel="noopener" title="Abrir em outra aba" style="color:#15161A">${icoMini('externo',14)}</a>
      <button class="acao-cab" style="color:#15161A" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <iframe src="${url}" style="flex:1;border:0;width:100%;background:#F4F3EF"></iframe>
  </div>`, true);
}
// ------- a ponte com o SD completo (o verso) pras ações do Drive -------
function chamarApp(fn, ...args){
  try {
    const w = $('#appFrame')?.contentWindow;
    if (w && typeof w[fn] === 'function'){ w[fn](...args); return true; }
  } catch(e){}
  prepararVersoApp();
  toast('Ligando a ponte com a pontodot completa… tenta de novo em uns segundos.');
  return false;
}
function driveAcaoNovo(fn, id){
  if (!chamarApp(fn, id)) return;
  toast('Chamado enviado.');
  setTimeout(()=>{ carregarDriveBox(id); carregarReal().catch(()=>{}); }, 1800);
}
function driveCampoNovo(id, campo, valor){
  const o = {}; o[campo] = valor;
  if (chamarApp('driveSalvar', id, o)) toast('Guardado.');
}
async function carregarDriveBox(id){
  const box = $('#tcDrive'); if (!box || !window.REAL) return;
  let d = null;
  try { const { data } = await sbR.from('task_drive').select('*').eq('task_id', id).maybeSingle(); d = data; } catch(e){}
  if (!d){ box.innerHTML = ''; return; }
  const [cor, rot] = DRIVE_ST_NOVO[d.status] || DRIVE_ST_NOVO.aguardando;
  const b = (txt, fn, prim) => `<button class="btn" style="${prim?`background:${cor};border-color:${cor};color:#fff;font-weight:600`:''}" onclick="${fn.replace(/"/g,'&quot;')}">${txt}</button>`;
  let frase = '', acao = '';
  const msg = b('mensagem pra IA', `chamarApp('driveMensagem','${id}')`);
  if (d.status === 'aguardando'){
    frase = 'Põe os arquivos de origem na ENTRADA e dá play — o briefing vai pra pasta e o chamado por e-mail pra IA.';
    acao = b('▶ dar play', `driveAcaoNovo('drivePlay','${id}')`, true) + b('copiar pedido', `chamarApp('driveCopiarPedido','${id}')`) + msg;
  } else if (d.status === 'produzir' || d.status === 'corrigir'){
    frase = `Com a IA, esperando o TERMINEI na planilha${d.rodada?` · rodada ${d.rodada}`:''}. Verificação automática a cada 15 min.`;
    acao = b('verificar agora', `driveAcaoNovo('driveVerificar','${id}')`, true) + b('pausar IA', `driveAcaoNovo('driveIAPausar','${id}')`) + b('copiar pedido', `chamarApp('driveCopiarPedido','${id}')`) + msg;
  } else if (d.status === 'pausado'){
    frase = 'IA pausada — ela recebeu o chamado PAUSAR e não mexe até você retomar.';
    acao = b('▶ retomar IA', `driveAcaoNovo('driveIARetomar','${id}')`, true) + msg;
  } else if (d.status === 'entregue'){
    frase = `A IA entregou${d.arquivos_saida?` ${d.arquivos_saida} arquivo(s)`:''} — importa pra revisar.`;
    acao = b('⇣ importar entrega', `driveAcaoNovo('driveImportar','${id}')`, true) + msg;
  } else if (d.status === 'revisao'){
    frase = 'Lote em revisão interna: aponta as correções (vão pra IA) ou libera pro cliente.';
    acao = b('abrir a revisão', `chamarApp('driveAbrirLote','${id}')`, true) + msg;
  } else if (d.status === 'liberado'){
    frase = 'Com o cliente. Se ele pedir ajuste, o chamado vai sozinho pra IA e a nova versão volta pra tua revisão.';
    acao = b('ver peças', `abrirArtesReais('${id}')`) + msg;
  }
  let tiposSel = '';
  try {
    const w = $('#appFrame')?.contentWindow;
    const TIPOS = w && w.BriefingIA && w.BriefingIA.TIPOS;
    if (TIPOS) tiposSel = `<select title="Tipo de entrega — define as regras do briefing pra IA" onchange="driveCampoNovo('${id}','tipo_entrega',this.value)">
      ${Object.entries(TIPOS).map(([k,v])=>`<option value="${k}" ${d.tipo_entrega===k?'selected':''}>${v.nome||k}</option>`).join('')}</select>`;
  } catch(e){}
  box.innerHTML = `<div class="tc-ia" style="border-left-color:${cor}">
    <div class="ti"><span class="st-chip" style="background:${cor}1f;color:${cor}">PRODUÇÃO IA · ${rot}</span>
      ${d.rodada?`<span style="opacity:.6">rodada ${d.rodada}</span>`:''}
      <span style="margin-left:auto;display:flex;gap:11px;font-weight:500">
        ${d.folder_url?`<a href="${d.folder_url}" target="_blank" rel="noopener" style="color:inherit">Pasta ↗</a>`:''}
        ${d.controle_url?`<a href="${d.controle_url}" target="_blank" rel="noopener" style="color:inherit">SD_CONTROLE ↗</a>`:''}
        ${d.referencia_url?`<a href="${d.referencia_url}" target="_blank" rel="noopener" style="color:inherit">Referências ↗</a>`:''}</span></div>
    <div class="fr">${frase}</div>
    <div class="campos">${tiposSel}
      <input placeholder="Instruções extras pra IA (formato, nº de peças, tom…)" value="${esc(d.instrucoes_ia||'')}"
        onchange="driveCampoNovo('${id}','instrucoes_ia',this.value)">
    </div>
    <div class="acs">${acao}</div>
  </div>`;
}
function subirCopyTarefa(id){ try { const t = (typeof tasksReais !== 'undefined' ? tasksReais : []).find(x => String(x.id) === String(id)); popupIframe('/subir-copy.html?embed=1&task=' + encodeURIComponent(id) + (t && t.client_id ? '&cliente=' + t.client_id : '') + '&v=' + encodeURIComponent(window.SD_VERSAO || ''), 'Subir copy — ' + id); } catch(e){ popupIframe('/subir-copy.html?embed=1&task=' + encodeURIComponent(id), 'Subir copy — ' + id); } }
// ------- bloco APROVAÇÃO / material pronto — como no SD de sempre -------
async function carregarAprovacao(id){
  const box = $('#tcApr'); if (!box || !window.REAL) return;
  let ap = null;
  try { const { data } = await sbR.from('v_task_approval').select('*').eq('task_id', id); ap = (data||[])[0]; } catch(e){}
  // Tarefa da COPY: o lote nasceu dela, mas o material passou a ser da tarefa das artes (task_id do lote). Mostra o mesmo lote aqui.
  if (!ap){
    try {
      const { data: cp } = await sbR.from('pd_copys').select('id,nome,set_id,criativo_task_id').eq('task_id', id).not('set_id', 'is', null).limit(1);
      if (cp && cp[0]){
        const c = cp[0];
        const { data: its } = await sbR.from('approval_items').select('status,interno_ok').eq('set_id', c.set_id);
        const { data: st } = await sbR.from('approval_sets').select('interno,share_token').eq('id', c.set_id).limit(1);
        const tot = (its || []).length, okN = (its || []).filter(x => st && st[0] && st[0].interno ? x.interno_ok : x.status === 'aprovado').length;
        const pct0 = tot ? Math.round(okN / tot * 100) : 0, art = c.criativo_task_id ? (tasksReais || []).find(x => x.id === c.criativo_task_id) : null;
        box.innerHTML = `<div class="tc-apr" style="border-left:3px solid var(--roxo)">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <div style="flex:1;min-width:150px"><b>Copy · ${esc(c.nome || 'calendário de conteúdo')}</b>
              <div style="color:var(--roxo);font-weight:500;margin-top:2px">${okN} de ${tot} ${st && st[0] && st[0].interno ? 'aprovadas na revisão interna' : 'aprovadas'}</div></div>
            <button class="btn cp-ic" title="Ver as copys" aria-label="ver copys" onclick="popupIframe('/aprovacao.html?set=${c.set_id}','Copy — ${id}')">${icoMini('olho',14)}</button>
          </div>
          <div class="barra"><i style="width:${pct0}%;background:var(--roxo)"></i></div>
          <div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap"><button class="btn cheio" style="min-height:32px" title="Subir as artes (lote com todos os criativos) para aprovação" onclick="popupIframe('/novo-lote.html?embed=1&task=${c.criativo_task_id || id}','Subir material — ${c.criativo_task_id || id}')">${icoMini('subir',13)} subir entregas</button></div>
          ${c.criativo_task_id ? `<div style="margin-top:8px"><button class="btn" style="min-height:30px" onclick="abrirTarefaReal('${c.criativo_task_id}')">Tarefa das artes: ${esc(c.criativo_task_id)}${art ? ' · ' + esc(String(art.action).slice(0, 40)) : ''}</button></div>` : ''}
        </div>`;
        return;
      }
    } catch(e){}
  }
  if (!ap){
    const subir = `<div class="tc-apr" style="display:flex;gap:8px;align-items:center"><span style="flex:1;opacity:.7">Nenhum material enviado ainda.</span><button class="btn cheio" title="Subir entregas: artes, copy, tudo" onclick="popupIframe('/novo-lote.html?embed=1&task=${id}','Subir material — ${id}')">${icoMini('subir',14)} subir entregas</button></div>`;
    box.innerHTML = subir;   // o envio manual do lote fica SEMPRE disponível (com Drive, o "importar entrega" é só outro caminho)
    return;
  }
  if (!ap.total){
    box.innerHTML = `<div class="tc-apr" style="border-color:var(--rosa)">
      <b style="color:var(--rosa)">O envio anterior não completou</b>
      <div style="opacity:.75;margin-top:2px">"${esc(ap.title||'lote')}" nasceu sem nenhuma peça — sobe de novo.</div>
      <div class="acs" style="margin-top:8px"><button class="btn" onclick="popupIframe('/novo-lote.html?embed=1&task=${id}','Subir material — ${id}')">${icoMini('subir',13)} subir de novo</button> </div>
    </div>`;
    return;
  }
  const pct = Math.round((ap.aprovados||0) / ap.total * 100);
  const cor = ap.ajustes > 0 ? 'var(--rosa)' : ap.pendentes > 0 ? 'var(--roxo)' : 'var(--verde)';
  const resumo = ap.ajustes > 0 ? `${ap.ajustes} peça(s) pedindo correção`
    : ap.pendentes > 0 ? `${ap.pendentes} de ${ap.total} com o cliente` : 'tudo aprovado pelo cliente';
  const link = ap.share_token ? `${location.origin}/aprovacao-preview.php?t=${ap.share_token}` : null;
  box.innerHTML = `<div class="tc-apr" style="border-left:3px solid ${cor}">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:150px"><b>${esc(ap.title||'Lote de aprovação')}</b>
        <div style="color:${cor};font-weight:500;margin-top:2px">${resumo}</div></div>
      <button class="btn cheio" style="min-height:32px" title="Subir entregas: artes, copy, tudo (novo lote nesta tarefa)" onclick="popupIframe('/novo-lote.html?embed=1&task=${id}','Subir material — ${id}')">${icoMini('subir',13)} subir entregas</button>
      <button class="btn cp-ic" title="Ver as peças" aria-label="ver peças" onclick="abrirArtesReais('${id}')">${icoMini('olho',14)}</button>
      <button class="btn cp-ic" title="Subir correções / atualizar material" aria-label="subir correções" onclick="popupIframe('${ap.set_id ? '/aprovacao.html?set=' + ap.set_id + '&corrigir=1' : '/novo-lote.html?embed=1&task=' + id}','Subir correções — ${id}')">↻</button>
      <button class="btn cp-ic" style="color:var(--rosa)" title="Excluir amostras (lotes enviados) desta tarefa — a tarefa fica" aria-label="excluir amostras" onclick="excluirAmostras('${id}')"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg></button>
      ${ap.set_id?`<a class="btn btn-ico" href="/aprovacao.html?set=${ap.set_id}" target="_blank" rel="noopener" title="O lote completo">${icoMini('externo',14)}</a>`:''}
    </div>
    <div class="barra"><i style="width:${pct}%;background:${cor}"></i></div>
    ${link?`<div style="display:flex;gap:6px;margin-top:9px;align-items:center;flex-wrap:wrap">
      <input class="tc-edit-input" value="${link}" readonly style="flex:1;min-width:0;font-size:10.5px" onclick="this.select()">
      <button class="btn" style="min-height:32px" onclick="navigator.clipboard&&navigator.clipboard.writeText('${link}').then(()=>toast('Link de aprovação copiado.'))">copiar</button>
      <a class="btn" style="min-height:32px" href="https://wa.me/?text=${encodeURIComponent('confere e aprova por aqui: '+link)}" target="_blank" rel="noopener">whatsapp</a>
    </div>`:''}
  </div>`;
  // tarefa das artes: aponta pra tarefa da copy que originou o lote
  try { const { data: cp } = await sbR.from('pd_copys').select('task_id,nome').eq('criativo_task_id', id).limit(1);
    if (cp && cp[0] && cp[0].task_id){ const m = (tasksReais || []).find(x => x.id === cp[0].task_id), w = box.querySelector('.tc-apr');
      if (w) w.insertAdjacentHTML('beforeend', `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn cheio" style="min-height:30px" title="Excel só com os textos de cada criativo, cards e cenas, e a direção de arte" onclick="popupIframe('/aprovacao.html?set=${ap.set_id}&baixar=1','Textos dos criativos — ${id}')">baixar textos dos criativos</button><button class="btn" style="min-height:30px" onclick="abrirTarefaReal('${cp[0].task_id}')">Tarefa da copy: ${esc(cp[0].task_id)}${m ? ' · ' + esc(String(m.action).slice(0, 40)) : ''}</button></div>`); } } catch(e){}
}
