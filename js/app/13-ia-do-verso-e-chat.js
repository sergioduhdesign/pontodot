// Pontodot · IA do verso, cadeia, maestro, memória e chat (funções). Saiu do index.html na divisão por assunto; edite aqui.
// ------- a IA do verso: bolinha no canto esquerdo que corre pro centro -------
function expandirFaleVerso(){
  const pe = $('#vPe'); if (!pe) return;
  pe.classList.remove('mini');
  setTimeout(()=>$('#campoVerso')?.focus(), 640);
}
function encolherFaleVerso(){ /* a IA do verso não encolhe mais: fica no centro, igual à da frente */ }
async function carregarEventos(id){
  try {
    const { data } = await sbR.from('comments').select('body,created_at,meta,profiles(name,avatar_url)')
      .eq('task_id', id).order('created_at',{ascending:true}).limit(80);
    // correções pedidas pelo cliente ganham o bloco delas, como na caixa antiga
    const fx = $('#tcFixes');
    if (fx){
      const ajustes = (data||[]).filter(c => c.meta && c.meta.decision === 'ajustar');
      fx.innerHTML = !ajustes.length ? '' : `<div class="tc-fixes">
        <div class="tcf-tit">↺ ${ajustes.length} correç${ajustes.length>1?'ões':'ão'} pedida${ajustes.length>1?'s':''} pelo cliente</div>
        ${ajustes.slice(-5).map(c=>`<div class="tcf-item"><b>${(c.meta.item_titulo||c.meta.item||c.meta.kind||'peça')}</b> — ${String(c.body||'').replace(/</g,'&lt;').slice(0,220)}
          <span class="tcf-quem">${c.meta.author||c.profiles?.name||''}</span></div>`).join('')}
      </div>`;
    }
    const corpo = (data||[]).filter(c => !(c.meta && c.meta.decision === 'ajustar'));
    const ev = $('#tcEventos'); if (!ev) return;
    // a LINHA DO TEMPO: o que de fato aconteceu (task_events) + a conversa, em ordem
    if (window.PDCARD){
      try {
        await PDCARD.carregarTimeline(sbR, id, ev, corpo);
        return;
      } catch(e){ /* sem a v62 no banco, cai no formato antigo */ }
    }
    ev.innerHTML = (corpo && corpo.length) ? corpo.map(c=>{
      const dt = new Date(c.created_at);
      const dd = `${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')}`;
      const hh = `${String(dt.getHours()).padStart(2,'0')}h${String(dt.getMinutes()).padStart(2,'0')}`;
      const quem = (c.profiles?.name||'Equipe').split(' ')[0];
      const eu = quem === (perfil?.name||'').split(' ')[0];
      return `<div class="tc-msg${eu?' eu':''}">
        <span class="tc-avw">${avatarImg(quem, c.profiles?.avatar_url, 28)}</span>
        <div class="tc-blc"><div class="tc-quem">${quem} · ${dd} ${hh}</div><div class="tc-balao">${String(c.body||'').replace(/</g,'&lt;')}</div></div>
      </div>`;
    }).join('') : '<div class="nota" style="padding:14px 4px">Sem conversa ainda — começa aqui embaixo.</div>';
    ev.scrollTop = ev.scrollHeight;
  } catch(e){ const ev=$('#tcEventos'); if (ev) ev.innerHTML = '<div class="nota">Não consegui puxar a conversa: '+e.message+'</div>'; }
}
// copia a tarefa INTEIRA como texto: dados, prompt, detalhes e a conversa — pronto pra colar no GPT, num e-mail, onde for
function copiarTexto(txt){
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt);
  return new Promise((ok, no) => { try {
    const a = document.createElement('textarea'); a.value = txt; a.setAttribute('readonly','');
    a.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(a); a.select();
    const r = document.execCommand('copy'); a.remove(); r ? ok() : no(new Error('sem permissão'));
  } catch(e){ no(e); } });
}
async function copiarTarefa(id, btn){
  const t = tasksReais.find(x => x.id === id); if (!t){ toast('Não achei a tarefa.'); return; }
  const fd = d => d ? new Date(String(d).length <= 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR') : '—';
  const lin = [`${t.id} — ${t.action || ''}`.trim(), ''];
  [['Cliente', t.clients?.name || 'SD'], ['Produto', t.products?.name], ['Projeto', t.project || 'GERAL'], ['Responsável', t.resp],
   ['Status', (t.status||'').toLowerCase()], ['Semana', (t.week||'').toLowerCase()],
   ['Data interna', fd(t.date_int)], ['Data cliente', fd(t.date_cli)]]
    .forEach(([k, v]) => { if (v && v !== '—') lin.push(`${k}: ${v}`); });
  if (t.obs){ lin.push('', 'DETALHES', String(t.obs)); }
  if (t.prompt_ia){ lin.push('', 'PROMPT DA TAREFA', String(t.prompt_ia)); }
  try {
    const { data } = await sbR.from('comments').select('body,created_at,profiles(name)').eq('task_id', id).order('created_at', { ascending:true }).limit(200);
    if (data && data.length){
      lin.push('', 'CONVERSA');
      data.forEach(c => { const dt = new Date(c.created_at);
        lin.push(`[${dt.toLocaleDateString('pt-BR')} ${dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}] ${(c.profiles?.name||'Equipe').split(' ')[0]}: ${c.body||''}`); });
    }
  } catch(e){}
  lin.push('', `Copiado da pontodot em ${new Date().toLocaleString('pt-BR')}`);
  try { await copiarTexto(lin.join('\n')); toast('Tarefa copiada — informações, prompt e conversa.');
    if (btn){ btn.style.color = 'var(--verde)'; setTimeout(() => btn.style.color = '', 1400); }
  } catch(e){ toast('Não consegui copiar. Segure no texto da conversa e copie por lá.'); }
}
async function comentarReal(id){
  const c = $('#tcCampo'); const v = (c && c.value || '').trim(); if (!v) return;
  c.value = '';
  const { error } = await sbR.from('comments').insert({ task_id: id, user_id: perfil.id, body: v });
  if (error){ toast('Não gravou: ' + error.message); return; }
  carregarEventos(id); carregarReal().catch(()=>{});
}
// a IA da pessoa cuida do play: tarefa esquecida em play há mais de um dia vira pergunta (uma vez por dia por tarefa)
function pvAviso(){
  const velhas = (window.sessoesMinhas || []).filter(x => Date.now() - new Date(x.started_at).getTime() > 24 * 3600e3);
  if (!velhas.length || document.getElementById('pvAviso')) return;
  const v = velhas.find(x => { try { return localStorage.getItem('pv_' + x.task_id) !== new Date().toISOString().slice(0, 10); } catch(e){ return true; } }); if (!v) return;
  const t = (tasksReais || []).find(x => x.id === v.task_id); if (!t) return;
  const dias = Math.floor((Date.now() - new Date(v.started_at).getTime()) / 86400e3);
  const nome = (perfil && perfil.name ? perfil.name.split(' ')[0] : '');
  const pers = (typeof jeito !== 'undefined' && jeito && jeito.personagem) || 'maestro';
  const box = document.createElement('div'); box.id = 'pvAviso'; box.className = 'sem-ajuda';
  box.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:9600;display:flex;align-items:flex-end;gap:8px;max-width:360px';
  box.innerHTML = `<div class="vida" style="border-radius:14px 14px 4px 14px;padding:12px 14px;font-size:13px;line-height:1.45"><b>${esc(nome)}</b>, a <b>${esc(t.id)}</b> (${esc(String(t.action).slice(0, 60))}) está no play há ${dias} dia${dias > 1 ? 's' : ''}. Você pausou? Quer parar o play, cancelar ou já entregou?
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px"><button class="btn" onclick="pvResp('${t.id}','parar')">Parar o play</button><button class="btn" onclick="pvResp('${t.id}','abrir')">Abrir a tarefa</button><button class="btn" onclick="pvResp('${t.id}','depois')">Depois</button></div></div>
    <img src="/icone-ia.php?p=${encodeURIComponent(pers)}&s=128" alt="" style="width:52px;height:52px;border-radius:50%;object-fit:cover;flex-shrink:0">`;
  document.body.appendChild(box);
}
async function pvResp(id, o){
  try { localStorage.setItem('pv_' + id, new Date().toISOString().slice(0, 10)); } catch(e){}
  const b = document.getElementById('pvAviso'); if (b) b.remove();
  if (o === 'parar'){ await playReal({ id, play: false, real: (tasksReais || []).find(x => x.id === id) }); toast('Play parado.'); window.sessoesMinhas = (window.sessoesMinhas || []).filter(x => x.task_id !== id); }
  else if (o === 'abrir') abrirTarefaReal(id);
}
async function playTarefa(id){
  const aberta = !!sessAbertas[id];
  await playReal({ id, play: !aberta, real: tasksReais.find(x=>x.id===id) });
  try { if (!aberta && !ehCliente() && !FILA.falta && !FILA.semTempo && !(FILA.m[id] && FILA.m[id].est_fonte === 'pessoa')) setTimeout(() => { toast('Antes de seguir: confira a frente e o tempo desta tarefa.'); filaRevisar([id]); }, 900); } catch(e){}
  await carregarReal().catch(()=>{});
  if (!$('#tarefaCheia').classList.contains('oculto')) abrirTarefaReal(id);
}
// editar virou editar AQUI: a caixa nova edita campo a campo, no lugar.
// (a função fica só pra não quebrar atalho antigo que ainda aponte pra ela)
function editarNoSD(id){ abrirTarefaReal(id); toast('Toca no campo que você quer mudar.'); }
function excluirTarefa(ev, id){
  abrirMenuSel(ev, `<div class="mini">EXCLUIR ${id}?</div>
    <button style="color:var(--rosa);font-weight:600" onclick="fecharMenuCtx();confirmarExcluir('${id}')">Sim, excluir de vez</button>
    <button onclick="fecharMenuCtx()">Deixa quieto</button>`);
}
async function confirmarExcluir(id){
  const { error } = await sbR.from('tasks').delete().eq('id', id);
  if (error){ toast('Não excluiu: ' + error.message); return; }
  fecharTarefa(); toast(id + ' excluída.');
  await carregarReal(); atualizarVersoApp(); render();
}
// a IA cria tarefas de verdade: id oficial, cliente casado pelo nome, e prova no chat
// o botão avisa que está trabalhando: muda de cor e mostra o giro
function botaoCarregando(btn, jaFoi){
  if (!btn || !btn.classList) return false;
  if (btn.dataset.rodando) return true;           // segundo clique não dispara de novo
  btn.dataset.rodando = '1';
  if (jaFoi){ btn.style.opacity='.55'; btn.style.pointerEvents='none'; btn.textContent='já aplicado ✓'; return true; }
  btn.classList.add('carregando');
  btn.innerHTML = '<span class="spin"></span> aguarde, realizando tarefa…';
  return false;
}
function limparBotoesIA(){
  (THREADS.sd||[]).forEach(m=>{ if (m.acoes && m.acoes.some(a=>/aplicarLoteIA|criarLoteIA|produzirIA|criarSoTarefa|subirAnexos|desfazerLoteIA/.test(a[2]||''))) m.acoes = null; });
}
async function criarLoteIA(btn){
  const l = window._loteCriar || []; window._loteCriar = null;
  if (botaoCarregando(btn, !l.length) && !l.length) return;
  if (!l.length){ toast('Esse lote já foi criado.'); return; }
  const feitas = [], falhas = [], idsLote = {};   // posição (1..n) → id criado, pra amarrar mãe → filha → neta
  for (const [pos, n] of l.entries()){
    if (!n || !n.action){ falhas.push('item sem action'); continue; }
    try {
      const { data: nid, error: eid } = await sbR.rpc('next_task_id');
      if (eid || !nid) throw new Error(eid?.message || 'sem id novo');
      const cli = n.cliente ? clientesReais.find(c => (c.name||'').toLowerCase() === String(n.cliente).toLowerCase())
        || clientesReais.find(c => (c.name||'').toLowerCase().includes(String(n.cliente).toLowerCase())) : null;
      const nova = { id: nid, action: String(n.action).slice(0,160),
        status: STATUS_SD.includes(n.status) ? n.status : 'BRIEFING',
        resp: (n.resp || chaveDe(perfil) || 'SD').toUpperCase(),
        project: n.project || 'GERAL', week: 'ESTA SEMANA', created_by: perfil.id };
      if (cli) nova.client_id = cli.id;
      if (n.date_int && /^\d{4}-\d{2}-\d{2}/.test(n.date_int)) nova.date_int = n.date_int.slice(0,10);
      if (n.date_cli && /^\d{4}-\d{2}-\d{2}/.test(n.date_cli)) nova.date_cli = n.date_cli.slice(0,10);
      if (n.obs) nova.obs = String(n.obs).slice(0,800);
      const { data, error } = await sbR.from('tasks').insert(nova).select('id,action').single();
      if (error) throw error;
      feitas.push(data); idsLote[pos + 1] = data.id;
      if (nova.client_id && /copy|legenda|texto|roteiro|calend[áa]rio|slogan|manifesto|e-?mail|post/i.test(nova.action)){ (async () => { try { const { data:{ session } } = await sbR.auth.getSession(); const r = await fetch('/pd-copy.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'executar_tarefa', task_id: data.id }) }); const j = await r.json(); if (r.ok) { balaoIA({ texto: 'Escrevi a copy da ' + data.id + ' (' + j.n + ' itens). Está no Studio Design › Copys, pra você revisar e mandar pro cliente.', peca: data.action }); carregarReal().catch(() => {}); } } catch(e){} })(); }
    } catch(e){ falhas.push((n.action||'?').slice(0,30) + ': ' + e.message); }
  }
  let ligadas = 0;
  for (const [pos, n] of l.entries()){
    const filha = idsLote[pos + 1], mae = n && n.depois_de ? idsLote[Number(n.depois_de)] : null;
    if (!filha || !mae || filha === mae) continue;
    const { error } = await sbR.from('tasks').update({ tarefa_mae_id: mae }).eq('id', filha);
    if (error) falhas.push('ligar ' + filha + ' depois da ' + mae + ': ' + error.message); else ligadas++;
  }
  await carregarReal(); atualizarVersoApp();
  const resumo = (feitas.length
    ? `<b>Criada${feitas.length>1?'s':''} no banco:</b> ` + feitas.map(f=>`<b>${f.id}</b> — ${f.action.slice(0,40)}`).join('<br>')
    : '<b>Nenhuma tarefa foi criada.</b>')
    + (falhas.length ? `<br><span style="opacity:.75">Problemas: ${falhas.join(' · ')}</span>` : '')
    + (ligadas ? `<br>${ligadas} ligaç${ligadas>1?'ões':'ão'} de ordem feita${ligadas>1?'s':''} (o que vem antes → o que vem depois).` : '')
    + (feitas.length ? `<br>Já está no board.` : '');
  limparBotoesIA();
  (THREADS.sd = THREADS.sd || []).push({ t: resumo, h: hAgora(),
    acoes: feitas.length ? [['Ver a tarefa','azul',`abrirTarefaReal('${feitas[0].id}')`]] : undefined });
  salvarThread(); render();
}
// desfaz um lote inteiro que a IA executou (pd_ia_acoes, SQL v135)
async function desfazerLoteIA(lote, btn){
  if (botaoCarregando(btn, false)) return;
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/pd-ia.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token }, body: JSON.stringify({ acao:'desfazer', lote }) });
    const j = await r.json().catch(()=>({}));
    if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
    limparBotoesIA();
    (THREADS.sd = THREADS.sd || []).push({ t: `<b>Desfeito.</b><br>${esc(j.texto||'').replace(/\n/g,'<br>')}`, h: hAgora(), memo: '[desfeito o lote ' + lote + ']' });
    await carregarReal(); try { atualizarVersoApp(); } catch(e){}
    salvarThread(); render(); toast('Desfeito');
  } catch(e){ toast('Não consegui desfazer: ' + e.message); }
}
async function aplicarLoteIA(btn){
  const l = window._loteIA || []; window._loteIA = null;
  if (botaoCarregando(btn, !l.length) && !l.length) return;
  if (!l.length){ toast('Esse lote já foi aplicado.'); return; }
  const feitos = [], falhas = [];
  let semCampo = 0;
  const extras = [];   // o que não é coluna de tasks: comentário e link da pasta
  for (const m of l){
    const up = {};
    if (m.status && STATUS_SD.includes(m.status)) up.status = m.status;
    if (m.resp) up.resp = String(m.resp).toUpperCase();
    if (m.date_int && /^\d{4}-\d{2}-\d{2}/.test(m.date_int)) up.date_int = m.date_int.slice(0,10);
    if (m.date_cli && /^\d{4}-\d{2}-\d{2}/.test(m.date_cli)) up.date_cli = m.date_cli.slice(0,10);
    if (typeof m.obs === 'string' && m.obs.trim()) up.obs = m.obs.trim();
    // amarrar/desamarrar a tarefa que vem antes
    if (typeof m.tarefa_mae === 'string'){
      const mae = m.tarefa_mae.trim();
      up.tarefa_mae_id = (!mae || /^(nenhuma|-)$/i.test(mae)) ? null : mae;
    }
    // comentário e link não moram na tabela de tarefas: vão por fora
    if (typeof m.comentario === 'string' && m.comentario.trim())
      extras.push({ id:m.id, tipo:'comentario', valor:m.comentario.trim() });
    if (typeof m.referencia_url === 'string' && m.referencia_url.trim())
      extras.push({ id:m.id, tipo:'referencia', valor:m.referencia_url.trim() });

    if (!m.id){ semCampo++; continue; }
    if (!Object.keys(up).length){ if (!extras.some(e=>e.id===m.id)) semCampo++; continue; }
    // grava e RELÊ a linha: só conta o que o banco devolveu gravado de verdade
    const { data, error } = await sbR.from('tasks').update(up).eq('id', m.id).select('id,status,resp,date_int,date_cli');
    if (error){ falhas.push(`${m.id}: ${error.message}`); continue; }
    if (!data || !data.length){ falhas.push(`${m.id}: nenhuma linha gravada (id não bate ou sem permissão)`); continue; }
    const r = data[0], dif = [];
    if (up.status && r.status !== up.status) dif.push('status voltou pra '+r.status);
    if (up.resp && r.resp !== up.resp) dif.push('resp voltou');
    if (up.date_int && String(r.date_int||'').slice(0,10) !== up.date_int) dif.push('prazo interno ficou '+fmtD(r.date_int));
    if (up.date_cli && String(r.date_cli||'').slice(0,10) !== up.date_cli) dif.push('prazo cliente ficou '+fmtD(r.date_cli));
    if (dif.length) falhas.push(`${m.id}: ${dif.join(', ')}`); else feitos.push(r);
  }
  // comentário vai na tabela de comentários, assinado. link da pasta vai
  // pela ponte do Drive, porque é lá que o GPT vai buscar o material.
  const extrasFeitos = [];
  for (const e of extras){
    try {
      if (e.tipo === 'comentario'){
        const { error } = await sbR.from('comments').insert({ task_id:e.id, user_id:perfil.id, body:e.valor });
        if (error) throw error;
        extrasFeitos.push(`comentário em ${e.id}`);
      } else {
        const r = await sdPonte('salvar', { task_id:e.id, referencia_url:e.valor });
        if (r && r.erro) throw new Error(r.erro);
        extrasFeitos.push(`link de arquivos em ${e.id}`);
      }
    } catch(err){ falhas.push(`${e.id}: ${err.message}`); }
  }

  await carregarReal(); atualizarVersoApp();
  const h = hojeISO();
  const atrAgora = tasksReais.filter(ehAtrasada).length;
  const ex = feitos[0];
  const extraTxt = extrasFeitos.length ? `<br>Também gravei: ${extrasFeitos.join(', ')}.` : '';
  const resumo = (feitos.length || extrasFeitos.length
    ? `<b>Conferi no banco depois de gravar:</b> ${feitos.length} tarefa${feitos.length>1?'s':''} com os valores novos de verdade`
      + (ex && ex.date_int ? ` (ex.: ${ex.id} → interno ${fmtD(ex.date_int)})` : (ex ? ` (ex.: ${ex.id} → ${(ex.status||'').toLowerCase()})` : ''))
      + `.<br>Atrasadas recontadas agora: <b>${atrAgora}</b>.` + extraTxt
    : `<b>Nada persistiu no banco.</b>`)
    + (falhas.length ? `<br><span style="opacity:.75">Problemas: ${falhas.slice(0,6).join(' · ')}${falhas.length>6?` · +${falhas.length-6}`:''}</span>` : '')
    + (semCampo ? `<br><span style="opacity:.6">${semCampo} item${semCampo>1?'s':''} veio sem campo válido da IA.</span>` : '');
  limparBotoesIA();
  (THREADS.sd = THREADS.sd || []).push({ t: resumo, h: hAgora() });
  salvarThread(); render();
  toast(feitos.length ? `${feitos.length} gravadas e conferidas` : 'Nada gravou — a prova tá no chat');
}
// =====================================================================
// A CADEIA — o pedido vira trabalho na rua sem ninguém clicar em nada.
// criar a tarefa → conectar a pasta → gravar o prompt → dar play no GPT.
// Cada etapa reporta ao vivo; se uma falha, para ali e diz onde parou.
// =====================================================================
async function sdPonte(acao, dados){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/ponte-drive.php', { method:'POST',
    headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
    body: JSON.stringify(Object.assign({ acao }, dados||{})) });
  const j = await r.json().catch(()=>({}));
  if (!r.ok || j.erro || j.error) throw new Error(j.erro || j.error || ('ponte respondeu ' + r.status));
  return j;
}
async function registrarEtapa(taskId, etapa, ok, detalhe){
  try { await sbR.from('ia_execucoes').insert({ task_id: taskId, user_id: perfil.id, etapa, ok,
    detalhe: detalhe ? String(detalhe).slice(0,400) : null }); } catch(e){}
}
// o passo-a-passo aparece numa bolha que se reescreve sozinha
function bolhaCadeia(){
  const b = { t:'', h:hAgora(), passos:[] };
  (THREADS.sd = THREADS.sd || []).push(b);
  const PINT = { indo:'<span class="spin"></span>', ok:'✓', erro:'✕' };
  b.pintar = () => {
    b.t = '<b>Pondo o trabalho na rua</b><br>' + b.passos.map(p =>
      `<span style="opacity:${p.e==='indo'?1:.8}">${PINT[p.e]||''} ${p.n}${p.d?` <i style="opacity:.6">${esc(p.d)}</i>`:''}</span>`).join('<br>');
    render();
  };
  b.passo = (n) => { b.passos.push({ n, e:'indo' }); b.pintar(); return b.passos[b.passos.length-1]; };
  b.fim = (p, e, d) => { p.e = e; p.d = d || ''; b.pintar(); };
  return b;
}
async function produzirIA(btn){
  const job = window._jobIA; window._jobIA = null;
  if (botaoCarregando(btn, !job) && !job) return;
  if (!job){ toast('Esse job já foi pra rua.'); return; }
  limparBotoesIA();
  const b = bolhaCadeia();
  let taskId = null;

  // 1) a tarefa, com id oficial da casa
  const p1 = b.passo('criando a tarefa');
  try {
    const cli = (clientesReais||[]).find(c => (c.name||'').toLowerCase() === String(job.cliente||'').toLowerCase());
    if (!cli) throw new Error('não achei o cliente ' + (job.cliente||'') + ' no cadastro');
    const { data: nid, error: eid } = await sbR.rpc('next_task_id');
    if (eid || !nid) throw new Error(eid?.message || 'sem id novo');
    const nova = { id: nid, action: String(job.action).slice(0,160), client_id: cli.id,
      status: STATUS_SD.includes(job.status) ? job.status : 'EM ANDAMENTO',
      resp: (job.resp || chaveDe(perfil) || 'SD').toUpperCase(),
      project: job.project || 'GERAL', week: 'ESTA SEMANA', created_by: perfil.id,
      obs: job.obs ? String(job.obs).slice(0,800) : null,
      prompt_ia: String(job.prompt||''), prompt_ia_em: new Date().toISOString(), prompt_ia_por: perfil.id };
    if (job.date_int) nova.date_int = String(job.date_int).slice(0,10);
    if (job.date_cli) nova.date_cli = String(job.date_cli).slice(0,10);
    let { data, error } = await sbR.from('tasks').insert(nova).select('id').single();
    if (error && /prompt_ia/.test(error.message||'')){     // migração ainda não rodou: grava sem o campo
      delete nova.prompt_ia; delete nova.prompt_ia_em; delete nova.prompt_ia_por;
      ({ data, error } = await sbR.from('tasks').insert(nova).select('id').single());
      if (!error) b.passo('⚠ o campo do prompt ainda não existe no banco — roda a migração v46').e='erro';
    }
    if (error) throw error;
    taskId = data.id;
    b.fim(p1, 'ok', taskId + ' · ' + cli.name);
    registrarEtapa(taskId, 'criar', true, cli.name);
  } catch(e){ b.fim(p1,'erro',e.message); salvarThread(); return; }

  // 2) a pasta: a que veio no link, ou uma nova dentro da pasta do cliente
  const p2 = b.passo('conectando a pasta do Drive');
  let temPasta = false;
  try {
    const r = await sdPonte('conectar', { task_id: taskId, folder_url: job.drive_url || null, revisao_interna: true });
    temPasta = true;
    b.fim(p2, 'ok', job.drive_url ? 'usei a pasta que você mandou' : 'pasta nova na pasta do cliente');
    registrarEtapa(taskId, 'conectar', true, r?.drive?.folder_url || '');
    if (job.tipo_entrega) await sdPonte('salvar', { task_id: taskId, tipo_entrega: job.tipo_entrega }).catch(()=>{});
  } catch(e){
    b.fim(p2,'erro',e.message);
    b.passo('a tarefa ficou criada — conecta a pasta na caixa dela e dá play').e='erro';
    registrarEtapa(taskId, 'conectar', false, e.message);
    salvarThread(); await carregarReal(); atualizarVersoApp(); return;
  }

  // 3) o prompt do trabalho, gravado na pasta (é o que o GPT lê primeiro)
  const p3 = b.passo('gravando o prompt na pasta');
  try {
    await sdPonte('briefing', { task_id: taskId, b64: b64Texto(String(job.prompt||'')) });
    b.fim(p3, 'ok', '00_BRIEFING_IA.txt');
    registrarEtapa(taskId, 'prompt', true);
  } catch(e){ b.fim(p3,'erro',e.message); registrarEtapa(taskId,'prompt',false,e.message); }

  // 4) PLAY — o chamado sai por e-mail pro GPT agora
  const p4 = b.passo('dando play no GPT');
  try {
    const r = await sdPonte('play', { task_id: taskId });
    const porEmail = r?.chamado?.email !== false;
    b.fim(p4, 'ok', porEmail ? ('chamado ' + (r?.chamado?.chamado||'enviado')) : 'chamado gravado na pasta (o e-mail falhou)');
    registrarEtapa(taskId, 'play', true, r?.chamado?.chamado || '');
  } catch(e){ b.fim(p4,'erro',e.message); registrarEtapa(taskId,'play',false,e.message); }

  await carregarReal(); atualizarVersoApp();
  b.passos.push({ n:'pronto — está com o Dot agora', e:'ok' }); b.pintar();
  b.acoes = [['Ver a tarefa','azul',`abrirTarefaReal('${taskId}')`],['Ver o prompt','',`verPromptTarefa('${taskId}')`]];
  salvarThread(); render();
  toast('Na rua: ' + taskId);
}
async function maestroChamar(texto, debriefingId){
  const { data:{ session } } = await sbR.auth.getSession();
  if (!session) throw new Error('entra na conta primeiro');
  const r = await fetch(EDGE_MAESTRO, { method:'POST',
    headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token, 'apikey': SB_KEY },
    body: JSON.stringify({ acao:'debriefing', texto, debriefing_id: debriefingId || undefined, origem:'chat' }) });
  const j = await r.json().catch(()=>({}));
  if (!r.ok || j.error) throw new Error(j.error || ('o maestro respondeu ' + r.status));
  return j;
}
function maestroCardHTML(plano){
  const linhas = (plano.pecas||[]).map((x,i) =>
    `<div style="display:flex;gap:8px;align-items:baseline;margin:3px 0">
      <span style="opacity:.5;font-variant-numeric:tabular-nums">${String(i+1).padStart(2,'0')}</span>
      <span style="flex:1;min-width:0"><b>${esc(x.titulo)}</b>
        <span style="opacity:.65"> · ${esc(x.tipo)} · ${MAESTRO_ICO[x.produtor]||esc(x.produtor)} · ${esc(x.resp)}</span>
        ${x.depende_de != null ? `<span style="opacity:.5"> · depois da ${String(x.depende_de+1).padStart(2,'0')}</span>` : ''}</span>
      <span style="opacity:.65;flex-shrink:0">${x.prazo ? fmtD(x.prazo) : 'sem data'}</span>
    </div>`).join('');
  return `<b>Plano</b> — ${esc(plano.resumo||'')}${plano.cliente ? ` · <b>${esc(plano.cliente)}</b>` : ''}
    <div style="margin:8px 0 2px">${linhas}</div>
    ${plano.site ? `<div style="margin:6px 0;padding:8px 11px;border-left:2px solid var(--verde,#5BC48E);opacity:.9">🌐 <b>Site:</b> ${esc(JSON.stringify(plano.site.precisa||plano.site).slice(0,300))}</div>` : ''}
    ${(plano.perguntas||[]).length ? `<div style="margin-top:6px;opacity:.85">❓ ${plano.perguntas.map(esc).join('<br>❓ ')}</div>` : ''}
    <div style="margin-top:6px;font-size:11px;opacity:.55">Validar cria as tarefas encadeadas e aciona a produção. Corrigir: escreve a mudança no campo e manda.</div>`;
}
async function maestroEnviar(txtCorrecao, debriefingId, jaNoChat){
  const texto = typeof txtCorrecao === 'string' ? txtCorrecao : $('#campo').value.trim();
  window._maestroCorrigindo = null;
  if (!texto){ toast('Escreve (ou cola) o briefing no campo e toca no maestro.'); $('#campo').focus(); return; }
  if (!window.REAL){ toast('Entra na conta primeiro.'); return; }
  if (typeof txtCorrecao !== 'string') limparCampo($('#campo'));
  if (!chat) { chat = true; layoutChatDesk(true); }
  const th = THREADS.sd = THREADS.sd || [];
  if (!jaNoChat) th.push({ eu:true, t:esc(texto).replace(/\n/g,'<br>'), h:hAgora() });
  th.push({ espera:true });
  render();
  try {
    const j = await maestroChamar(texto, debriefingId);
    th.pop();
    window._maestro = j;
    th.push({ t: (j.fala ? esc(j.fala) + '<br><br>' : '') + maestroCardHTML(j.plano), h: hAgora(),
      acoes: [['✓ Validar e executar','verde','maestroExecutar(this)'],['Corrigir o plano','',`maestroCorrigir('${j.debriefing_id}')`]] });
  } catch(e){
    th.pop();
    th.push({ t:`<i style="opacity:.75">Não consegui montar o plano: ${esc(e.message)}</i>`, h:hAgora() });
  }
  salvarThread(); render();
}
function maestroCorrigir(id){
  window._maestroCorrigindo = id;
  toast('Escreve a correção no campo e manda — o plano volta refeito.');
  $('#campo').focus();
}
async function maestroExecutar(btn){
  const m = window._maestro;
  if (botaoCarregando(btn, !m) && !m) return;
  if (!m){ toast('Esse plano já foi executado.'); return; }
  window._maestro = null;
  (THREADS.sd||[]).forEach(x => { if (x.acoes && x.acoes.some(a => /maestroExecutar|maestroCorrigir/.test(a[2]||''))) x.acoes = null; });
  const b = bolhaCadeia();
  const plano = m.plano, ids = [], falhas = [];
  const cli = plano.cliente ? (clientesReais||[]).find(c => (c.name||'').toLowerCase() === plano.cliente.toLowerCase()) : null;
  const projeto = String(plano.resumo||'MAESTRO').toUpperCase().slice(0,48);

  for (let i = 0; i < (plano.pecas||[]).length; i++){
    const pc = plano.pecas[i];
    const p = b.passo(`criando ${i+1}/${plano.pecas.length} — ${pc.titulo.slice(0,36)}`);
    try {
      const { data: nid, error: eid } = await sbR.rpc('next_task_id');
      if (eid || !nid) throw new Error(eid?.message || 'sem id novo');
      const raiz = pc.depende_de == null;
      const nova = { id: nid, action: pc.titulo.slice(0,160), status: 'BRIEFING',
        resp: pc.resp, project: projeto, week: 'ESTA SEMANA', created_by: perfil.id,
        obs: pc.detalhe ? pc.detalhe.slice(0,800) : null,
        batata: pc.produtor === 'gpt' && raiz ? 'gpt' : (pc.produtor === 'claude' ? 'maestro' : 'humano'),
        batata_em: new Date().toISOString() };
      if (cli) nova.client_id = cli.id;
      if (pc.prazo) nova.date_int = pc.prazo;
      if (pc.prazo_cliente) nova.date_cli = pc.prazo_cliente;
      if (pc.depende_de != null && ids[pc.depende_de]) nova.tarefa_mae_id = ids[pc.depende_de];
      if (pc.produtor === 'gpt') { nova.prompt_ia = pc.detalhe || pc.titulo; nova.prompt_ia_em = new Date().toISOString(); }
      let { data, error } = await sbR.from('tasks').insert(nova).select('id').single();
      if (error && /batata|prompt_ia|column/i.test(error.message||'')){
        delete nova.batata; delete nova.batata_em; delete nova.prompt_ia; delete nova.prompt_ia_em;
        ({ data, error } = await sbR.from('tasks').insert(nova).select('id').single());
      }
      if (error) throw error;
      ids[i] = data.id;
      b.fim(p, 'ok', data.id);
      if (window.PDCARD) PDCARD.evento(sbR, data.id, 'debriefing', 'Nasceu do plano do maestro',
        { corpo: (pc.detalhe||'').slice(0,280), quem: 'Maestro', quem_tipo: 'maestro' });
    } catch(e){ b.fim(p, 'erro', e.message); falhas.push(pc.titulo.slice(0,30)); }
  }

  // produção: GPT entra agora nas peças-raiz dele; as derivadas esperam a mãe
  for (let i = 0; i < (plano.pecas||[]).length; i++){
    const pc = plano.pecas[i];
    if (!ids[i] || pc.produtor !== 'gpt' || pc.depende_de != null) continue;
    const p = b.passo(`acionando o GPT — ${pc.titulo.slice(0,36)}`);
    try {
      await sdPonte('conectar', { task_id: ids[i], revisao_interna: true });
      await sdPonte('briefing', { task_id: ids[i], b64: b64Texto(
        `BRIEFING — ${pc.titulo}\nCliente: ${plano.cliente||'SD'}\nTipo: ${pc.tipo}\nPrazo: ${pc.prazo||'combinar'}\n\n${pc.detalhe||''}\n\nContexto do job: ${plano.resumo||''}`) });
      const r = await sdPonte('play', { task_id: ids[i] });
      b.fim(p, 'ok', r?.chamado?.chamado || 'chamado enviado');
      if (window.PDCARD) PDCARD.evento(sbR, ids[i], 'chamado_ia', 'Chamado enviado pro GPT', { quem: 'Maestro', quem_tipo: 'maestro' });
    } catch(e){ b.fim(p, 'erro', e.message); }
  }

  // o plano pede site/conector? registra e diz, em português, o que falta
  if (plano.site && cli){
    try {
      const tipoSite = ['wp','html','bloco'].includes(plano.site.tipo) ? plano.site.tipo : 'wp';
      await sbR.from('pd_sites').upsert({ client_id: cli.id, tipo: tipoSite,
        url: typeof plano.site.url === 'string' ? plano.site.url : null, ativo: false, atualizado_por: perfil.id });
      const falta = Array.isArray(plano.site.precisa) ? plano.site.precisa.map(esc).join('<br>• ') : 'o endereço do site e a senha de aplicativo';
      (THREADS.sd||[]).push({ t: `🌐 <b>Site do ${esc(cli.name)} registrado</b> (${tipoSite}). Pra ligar, falta:<br>• ${falta}<br>` +
        `<span style="opacity:.7">No verso → Clientes → ${esc(cli.name)}: cole o endereço, guarde a senha no cofre e toque em "Testar conexão". Quando ligar, blog aprovado vai pro ar sozinho.</span>`, h: hAgora() });
    } catch(e){ console.warn('[maestro site]', e.message); }
  }
  try {
    await sbR.from('pd_debriefings').update({ status: 'executado', validado_por: perfil.id,
      validado_em: new Date().toISOString(), tarefas: ids.filter(Boolean) }).eq('id', m.debriefing_id);
  } catch(e){}
  await carregarReal(); atualizarVersoApp();
  b.passos.push({ n: falhas.length ? `pronto, com ${falhas.length} falha(s): ${falhas.join(' · ')}` : 'plano no ar — tudo encadeado', e: falhas.length ? 'erro' : 'ok' });
  b.pintar();
  if (ids.filter(Boolean).length) b.acoes = [['Ver a primeira tarefa','azul',`abrirTarefaReal('${ids.find(Boolean)}')`]];
  salvarThread(); render();
}
// =====================================================================
// A MEMÓRIA DA CASA — o que a SD guarda pra saber mais amanhã do que sabe
// hoje. Sempre com dono (quem disse) e sempre revogável.
// =====================================================================
async function gravarMemorias(btn){
  const ms = window._memoriasIA || []; window._memoriasIA = null;
  if (botaoCarregando(btn, !ms.length) && !ms.length) return;
  if (!ms.length){ toast('Isso já está guardado.'); return; }
  limparBotoesIA();
  const feitas = [], falhas = [];
  for (const m of ms){
    try {
      let escopoId = null;
      if (m.escopo === 'cliente'){
        const c = (clientesReais||[]).find(x => (x.name||'').toLowerCase() === String(m.alvo||'').toLowerCase());
        if (!c) throw new Error('não achei o cliente ' + (m.alvo||''));
        escopoId = c.id;
      } else if (m.escopo === 'tarefa') escopoId = String(m.alvo||'');
      else if (m.escopo === 'pessoa') escopoId = perfil.id;
      const { error } = await sbR.from('sd_memoria').insert({
        escopo: m.escopo, escopo_id: escopoId, assunto: String(m.assunto).slice(0,120),
        conteudo: String(m.conteudo).slice(0,2000), natureza: m.natureza || 'orientacao',
        autor_id: perfil.id, origem: 'chat', ia: m.escopo === 'pessoa' ? ((jeito && jeito.personagem) || null) : null });
      if (error && /\bia\b/.test(error.message||'')) { const r2 = await sbR.from('sd_memoria').insert({ escopo: m.escopo, escopo_id: escopoId, assunto: String(m.assunto).slice(0,120), conteudo: String(m.conteudo).slice(0,2000), natureza: m.natureza || 'orientacao', autor_id: perfil.id, origem: 'chat' }); if (r2.error) throw r2.error; }
      else if (error) throw error;
      feitas.push(m.assunto);
    } catch(e){ falhas.push(`${m.assunto}: ${e.message}`); }
  }
  (THREADS.sd = THREADS.sd || []).push({ h:hAgora(),
    t: feitas.length
      ? `<b>Guardado.</b> ${feitas.map(esc).join(' · ')}<br><span style="opacity:.7">Vale das próximas conversas em diante — e dá pra esquecer quando quiser.</span>`
      : `<b>Não consegui guardar.</b>`
      , acoes: feitas.length ? [['Ver o que eu sei','','abrirMemoria()']] : undefined });
  if (falhas.length) THREADS.sd.push({ t:`<span style="opacity:.75">Problemas: ${esc(falhas.join(' · '))}</span>`, h:hAgora() });
  salvarThread(); render();
}
function descartarMemorias(btn){
  window._memoriasIA = null; botaoCarregando(btn, true); limparBotoesIA();
  (THREADS.sd = THREADS.sd || []).push({ t:'Beleza, não guardo.', h:hAgora() });
  salvarThread(); render();
}
// o que a casa sabe — e o botão de esquecer
async function abrirMemoria(filtro){
  let linhas = [];
  try {
    let q = sbR.from('sd_memoria')
      .select('id,escopo,escopo_id,assunto,conteudo,natureza,origem,created_at,profiles:autor_id(name)')
      .eq('ativo', true).neq('escopo', 'geral').order('created_at', { ascending:false }).limit(80);
    const { data } = await q; linhas = data || [];
  } catch(e){}
  let aprendidos = [];
  try { const { data } = await sbR.from('sd_aprendizado').select('id,titulo,escopo,client_id,tipo,fonte,resumo,created_at').eq('ativo', true).order('created_at', { ascending:false }).limit(60); aprendidos = data || []; } catch(e){}
  const nomeDoAlvo = l => {
    if (l.escopo === 'cliente') return (clientesReais||[]).find(c=>String(c.id)===String(l.escopo_id))?.name || 'cliente';
    if (l.escopo === 'pessoa')  return (PERFIS||[]).find(p=>String(p.id)===String(l.escopo_id))?.name || 'alguém';
    if (l.escopo === 'tarefa')  return l.escopo_id;
    return 'a casa toda';
  };
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <div style="flex:1;min-width:0"><h3 style="margin:0;font-size:23px;font-weight:400">Sua IA</h3>
        <div class="nota" style="margin:2px 0 0">O que ela sabe · ${linhas.length} coisa${linhas.length===1?'':'s'} que a casa ensinou</div></div>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button>
    </div>
    <div style="flex:1;min-height:0;overflow-y:auto;margin-top:12px">
      ${linhas.map(l=>`<div class="ia-linha" style="align-items:flex-start">
        <div class="c"><div class="n">${esc(l.assunto)}
          <span style="opacity:.55;font-weight:400;font-size:11px">· ${esc(nomeDoAlvo(l))}</span></div>
          <div class="d">${esc(l.conteudo)}</div>
          <div class="d" style="font-size:10px;opacity:.5;margin-top:3px">${l.natureza} · ${esc(l.profiles?.name||'')} · ${fmtD(l.created_at)}</div></div>
        <button class="btn" style="min-height:32px;padding:4px 11px;font-size:11px" onclick="esquecer('${l.id}')">esquecer</button>
      </div>`).join('') || '<div class="nota">Ainda não me ensinaram nada. Me conte uma regra de cliente e eu guardo.</div>'}
      ${aprendidos.length ? `<div class="nota" style="margin:16px 0 4px">Material que a casa estudou · ${aprendidos.length}</div>` + aprendidos.map(x=>`<div class="ia-linha" style="align-items:flex-start">
        <div class="c"><div class="n">📚 ${esc(x.titulo)} <span style="opacity:.55;font-weight:400;font-size:11px">· ${x.escopo==='cliente' ? esc((clientesReais||[]).find(c=>String(c.id)===String(x.client_id))?.name||'cliente') : 'a casa toda'}</span></div>
          <div class="d">${esc(String(x.resumo||'').slice(0,260))}${(x.resumo||'').length>260?'…':''}</div>
          <div class="d" style="font-size:10px;opacity:.5;margin-top:3px">${esc(x.tipo||'')} ${x.fonte?'· '+esc(String(x.fonte).slice(0,60)):''} · ${fmtD(x.created_at)}</div></div>
        <button class="btn" style="min-height:32px;padding:4px 11px;font-size:11px" onclick="esquecerAprendizado('${x.id}')">esquecer</button>
      </div>`).join('') : ''}
    </div>
    <button class="mc-esc" onclick="fecharJanela();irAdmin('feed')"><img src="assets/logo-pontodot-escola-white.svg" class="m-escuro" alt="pontodot"><img src="assets/logo-pontodot-escola-preto.svg" class="m-claro" alt="pontodot"><span>Matricule sua IA nas aulas.</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
  </div>`, true);
}
async function esquecerAprendizado(id){
  try { await sbR.from('sd_aprendizado').update({ ativo:false }).eq('id', id); toast('Esqueci.'); } catch(e){ toast('Não consegui esquecer: ' + e.message); }
  abrirMemoria();
}
async function esquecer(id){
  try { await sbR.from('sd_memoria').update({ ativo:false, revogado_em:new Date().toISOString() }).eq('id', id); }
  catch(e){ toast('Não deu: ' + e.message); return; }
  toast('Esquecido — não uso mais isso.');
  abrirMemoria();
}
// espiar o prompt ANTES de autorizar — nada vai pra rua às cegas
function verPromptProposto(){
  const j = window._jobIA;
  if (!j){ toast('Esse job já foi mandado.'); return; }
  window._promptAtual = { id: 'proposta', texto: j.prompt||'' };
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:10px">
      <div style="flex:1;min-width:0"><h3 style="margin:0;font-size:21px;font-weight:400">${esc(j.action)}</h3>
        <div class="nota" style="margin:2px 0 0">o prompt que o GPT vai receber — ainda dá pra não mandar</div></div>
      <button class="btn" style="min-height:36px" onclick="copiarPrompt()">copiar</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button>
    </div>
    <div style="flex:1;min-height:0;overflow-y:auto;margin-top:12px;white-space:pre-wrap;font-size:13px;line-height:1.6;
      background:rgba(127,127,127,.09);border-radius:14px;padding:14px 16px">${esc(j.prompt||'')}</div>
  </div>`, true);
}
// criar a tarefa e parar aí: sem pasta, sem chamado, sem IA
async function criarSoTarefa(btn){
  const j = window._jobIA;
  if (!j){ if (btn) botaoCarregando(btn, true); toast('Esse job já foi.'); return; }
  window._loteCriar = [{ action:j.action, cliente:j.cliente, resp:j.resp, project:j.project,
    status:j.status, date_int:j.date_int, date_cli:j.date_cli, obs:j.obs }];
  window._jobIA = null;
  await criarLoteIA(btn);
}
// =====================================================================
// SUBIR COISAS PELO CHAT DA SD — tudo que sobe, sobe PRA ALGUÉM.
// Sem cliente, o chat barra: "preciso saber onde salvar isso".
// =====================================================================
function escolherAnexo(){ if (String(atual).startsWith('zap:') && chat){ zapEscolherArquivo(); return; } $('#anexoInput')?.click(); }
function anexosEscolhidos(input){
  const fs = [...(input.files||[])]; input.value = '';
  if (fs.length) receberAnexos(fs);
}
function receberAnexos(files){
  const grandes = files.filter(f => f.size > 20*1024*1024);
  if (grandes.length){ toast('Arquivo grande demais pra subir por aqui: ' + grandes[0].name); }
  const ok = files.filter(f => f.size <= 20*1024*1024);
  if (!ok.length) return;
  window._anexos = ok;
  if (!chat && !$('#mundo').classList.contains('virado')) modoChat(true);
  const nomes = ok.map(f=>f.name).join(', ');
  (THREADS.sd = THREADS.sd || []).push({ eu:true, t:`📎 ${esc(nomes)}`, h:hAgora() });
  perguntarClienteAnexo();
}
// a trava: onde isso vai? tarefa de preferência, cliente se não houver tarefa
function perguntarClienteAnexo(){
  const fs = window._anexos || [];
  const ehCorrecao = fs.some(f => /correc|corrig|ajuste/i.test(f.name)) && fs.some(f => /\.xlsx?$/i.test(f.name));
  const tarefa = tarefaDaConversa();
  const dica = clienteDaConversa();
  const ativos = (clientesReais||[]).filter(c=>c.active!==false);
  const sugeridas = tarefa ? [tarefa]
    : tasksReais.filter(t => !dica || t.client_id === dica.id).slice(0, 5);

  // peça final (imagem/vídeo/PDF) que o usuário diz ser pra aprovar: vira lote de aprovação, não material de origem
  const soMidia = fs.length && fs.every(f => /\.(jpe?g|png|webp|gif|mp4|mov|webm|m4v|pdf|zip)$/i.test(f.name));   // zip: pacote de criativos (imagens e vídeos) — o leitor da SAÍDA abre e cada arquivo vira peça
  const recente = (THREADS.sd||[]).slice(-8).map(m=>String(m.t||'')).join(' ');
  const querAprovar = soMidia && !ehCorrecao && /aprov|pront|finai|finalizad|entrega/i.test(recente);
  const acoes = [];
  sugeridas.forEach((t,i) => {
    const rot = `${t.id} — ${String(t.action).slice(0,26)}`;
    if (soMidia && !ehCorrecao){
      acoes.push(['↑ peças prontas → aprovação · ' + rot, (i===0 && querAprovar)?'verde':'', `subirPecasAprovacao('${t.id}',this)`]);
      acoes.push(['material de origem (ENTRADA) · ' + rot, (i===0 && !querAprovar)?'verde':'', `subirNaTarefa('${t.id}',this)`]);
    } else acoes.push([rot, i===0?'verde':'', `subirNaTarefa('${t.id}',this)`]);
  });
  acoes.push(['aprender com isso (memória da casa)','', 'aprenderDosAnexos(this)']);
  if (ativos.length) acoes.push(['↓ guardar na pasta de um cliente','', 'perguntarClientePuro()']);

  const abertura = ehCorrecao
    ? `<b>Correções chegando.</b> Em qual tarefa eu subo? Elas entram na ENTRADA, abrem rodada nova e o chamado sai na hora pra IA.`
    : (soMidia ? `<b>Recebi ${fs.length} arquivo(s).</b> São <b>peças prontas pra aprovação</b> ou <b>material de origem</b> pra IA produzir? E em qual tarefa?`
               : `<b>Hey, preciso saber onde eu vou salvar isso.</b><br>Em qual tarefa?`);
  const comoAjudar = `<br><span style="opacity:.7">Se me der o <b>ID</b> (tipo SD-0123) é na mosca — mas pode ir falando que eu acho.</span>`;
  const chute = tarefa ? `<br><span style="opacity:.7">Pelo papo, chutaria a <b>${tarefa.id}</b>.</span>` : '';
  (THREADS.sd = THREADS.sd || []).push({ h:hAgora(),
    t: abertura + comoAjudar + chute,
    acoes: acoes.length ? acoes : [['escolher o cliente','','perguntarClientePuro()']] });
  salvarThread(); render();
}
// APRENDER: o material vai pro armazenamento e a IA lê, resume e guarda no aprendizado da casa (vale pra equipe toda)
async function aprenderDosAnexos(btn){
  const fs = window._anexos || []; window._anexos = null;
  if (botaoCarregando(btn, !fs.length) && !fs.length) return;
  if (!fs.length){ toast('Esses arquivos já foram.'); return; }
  limparBotoesIA();
  const subidos = [];
  for (const f of fs){
    const seguro = (f.name || 'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.\-]+/g,'_').slice(-60);
    const path = 'chat/' + perfil.id + '/' + Date.now() + '-' + seguro;
    const up = await sbR.storage.from('zap-midia').upload(path, f, { contentType: f.type || 'application/octet-stream' });
    if (up.error){ toast('Não subiu ' + f.name + ': ' + up.error.message); continue; }
    subidos.push({ path, nome: f.name, mime: f.type || 'application/octet-stream' });
  }
  if (!subidos.length) return;
  window._anexosParaIA = subidos;
  atual = 'sd';
  const campo = $('#campo'); if (campo){ campo.value = 'Aprenda com este material e guarde no aprendizado da casa: ' + subidos.map(x => x.nome).join(', '); enviar(); }
}
// o ID dito na conversa, ou a tarefa que a gente estava falando
function tarefaDaConversa(){
  const txt = (THREADS.sd||[]).slice(-8).map(m=>String(m.t||'')).join(' ');
  const m = txt.match(/\bSD[-\s]?(\d{1,5})\b/i);
  if (m){
    const alvo = 'SD-' + m[1].padStart(4,'0');
    const t = tasksReais.find(x => x.id === alvo || x.id.replace(/\D/g,'') === m[1]);
    if (t) return t;
  }
  const cli = clienteDaConversa();
  if (cli){
    const dela = tasksReais.filter(t => t.client_id === cli.id);
    if (dela.length === 1) return dela[0];
  }
  return null;
}
function perguntarClientePuro(){
  const ativos = (clientesReais||[]).filter(c=>c.active!==false);
  const dica = clienteDaConversa();
  const botoes = (dica ? [dica] : []).concat(ativos.filter(c=>!dica||c.id!==dica.id));
  (THREADS.sd = THREADS.sd || []).push({ h:hAgora(),
    t: `Então vai pra pasta do cliente. De qual?${dica?` Chutaria <b>${esc(dica.name)}</b>.`:''}`,
    acoes: botoes.slice(0,8).map((c,i)=>[c.name, i===0&&dica?'verde':'', `subirAnexos('${c.id}',this)`]) });
  salvarThread(); render();
}
// sobe na pasta da TAREFA: material vai pra ENTRADA; correção abre rodada
async function subirNaTarefa(taskId, btn){
  const fs = window._anexos || []; window._anexos = null;
  if (botaoCarregando(btn, !fs.length) && !fs.length) return;
  if (!fs.length){ toast('Esses arquivos já subiram.'); return; }
  limparBotoesIA();
  const b = bolhaCadeia();
  const t = tasksReais.find(x=>x.id===taskId);
  let virouCorrecao = false, chamado = null;
  for (const f of fs){
    const p = b.passo('subindo ' + f.name + ' na ' + taskId);
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      let bin=''; for (let i=0;i<buf.length;i+=8192) bin += String.fromCharCode(...buf.subarray(i,i+8192));
      const r = await sdPonte('tarefa_subir', { task_id: taskId, nome: f.name,
        mime: f.type || 'application/octet-stream', b64: btoa(bin), avisar_ia: true });
      if (r.virou === 'correcao'){ virouCorrecao = true; chamado = r.chamado; }
      b.fim(p, 'ok', r.virou === 'correcao' ? `rodada ${r.rodada} — chamado enviado` : 'na ENTRADA da tarefa');
      registrarEtapa(taskId, 'subir', true, f.name);
    } catch(e){ b.fim(p, 'erro', e.message); registrarEtapa(taskId, 'subir', false, e.message); }
  }
  await carregarReal(); atualizarVersoApp();
  b.passos.push({ n: virouCorrecao ? 'a IA já foi chamada pra corrigir' : 'material guardado na tarefa', e:'ok' });
  b.pintar();
  b.acoes = [['Ver a tarefa','azul',`abrirTarefaReal('${taskId}')`]];
  if (!virouCorrecao) b.acoes.push(['▶ Começar agora','verde',`forcarStart('${taskId}')`]);
  salvarThread(); render();
}
// peças FINAIS anexadas no chat: sobem pra SAIDA da tarefa e seguem o MESMO caminho da entrega da IA,
// então o visualizador mostra os posts separados (tipo, título, legenda), igual a qualquer lote.
async function subirPecasAprovacao(taskId, btn){
  const fs = window._anexos || []; window._anexos = null;
  if (botaoCarregando(btn, !fs.length) && !fs.length) return;
  if (!fs.length){ toast('Esses arquivos já subiram.'); return; }
  limparBotoesIA();
  const b = bolhaCadeia();
  try {
    if (!driveMap[taskId]){
      const pc = b.passo('criando a pasta da ' + taskId);
      await sdPonte('conectar', { task_id: taskId });
      driveMap[taskId] = driveMap[taskId] || { task_id: taskId };
      b.fim(pc, 'ok', 'pasta criada');
    }
    for (let i=0; i<fs.length; i++){
      const f = fs[i];
      const p = b.passo(`subindo ${f.name} (${i+1} de ${fs.length})`);
      const buf = new Uint8Array(await f.arrayBuffer());
      let bin=''; for (let k=0;k<buf.length;k+=8192) bin += String.fromCharCode(...buf.subarray(k,k+8192));
      await sdPonte('tarefa_subir', { task_id: taskId, nome: f.name, mime: f.type || 'application/octet-stream',
        b64: btoa(bin), destino: 'saida' });
      b.fim(p, 'ok', 'na pasta da tarefa');
    }
  } catch(e){
    b.passos.push({ n:'não consegui subir: ' + (e.message||e), e:'erro' }); b.pintar();
    registrarEtapa(taskId, 'aprovacao', false, String(e.message||e)); salvarThread(); render(); return;
  }
  await reenviarAprovacao(taskId, null);
}
// reenviar a entrega: a pasta da tarefa vira lote de aprovação de novo (ou atualiza o que existe)
async function reenviarAprovacao(taskId, btn){
  if (botaoCarregando(btn, false)) return;
  limparBotoesIA();
  const b = bolhaCadeia();
  const url = window._driveAprov || null; window._driveAprov = null;
  try {
    const ehArquivo = !!url && /\/file\/d\/|\/document\/d\/|\/presentation\/d\/|\/spreadsheets\/d\/|[?&]id=/.test(url) && !/\/folders\//.test(url);
    window._arquivoAprov = ehArquivo ? url : null;
    if ((url && !ehArquivo) || !driveMap[taskId]){
      if (!url) throw new Error('essa tarefa ainda não tem pasta — me manda o link da pasta (ou do arquivo) do Drive onde estão as peças');
      const pc = b.passo(ehArquivo ? 'criando a pasta da ' + taskId : 'ligando a pasta do Drive à ' + taskId);
      await sdPonte('conectar', ehArquivo ? { task_id: taskId } : { task_id: taskId, folder_url: url });
      b.fim(pc, 'ok', ehArquivo ? 'pasta criada' : 'pasta ligada');
    }
  } catch(e){ b.passos.push({ n:'não consegui ligar a pasta: ' + e.message + ' — confira se ela está compartilhada com a conta da ponte', e:'erro' }); b.pintar();
    salvarThread(); render(); return; }
  const p1 = b.passo('lendo os arquivos da ' + taskId);
  try {
    if (window._arquivoAprov){ b.passo('trazendo o arquivo do Drive'); b.passos[b.passos.length-1].e = 'indo'; b.pintar(); }
    const arq = window._arquivoAprov || null; window._arquivoAprov = null;
    const r = await sdPonte('reenfileirar', arq ? { task_id: taskId, file_url: arq } : { task_id: taskId });
    if (arq){ const q = b.passos[b.passos.length-1]; q.e = 'ok'; b.pintar(); }
    b.fim(p1, 'ok', r.arquivos + ' arquivo(s) na SAIDA');
    const p2 = b.passo('montando o lote no visualizador');
    ROBO.rodando = false;
    await roboLote();
    const { data:td } = await sbR.from('task_drive').select('robo,set_id').eq('task_id', taskId).maybeSingle();
    const robo = String(td?.robo||'');
    if (robo.startsWith('parado')){ b.fim(p2, 'erro', robo.replace(/^parado:?\s*/,'') || 'o robô parou e precisa de gente'); }
    else b.fim(p2, 'ok', 'pronto');
    registrarEtapa(taskId, 'aprovacao', !robo.startsWith('parado'), robo);
  } catch(e){ b.passos.forEach(q => { if (q.e === 'indo') q.e = 'erro'; }); b.fim(p1, 'erro', e.message); registrarEtapa(taskId, 'aprovacao', false, e.message); }
  await carregarReal(); atualizarVersoApp();
  b.acoes = [['Ver a tarefa','azul',`abrirTarefaReal('${taskId}')`]];
  salvarThread(); render();
}
// o empurrão: a tarefa está pronta e alguém precisa apertar o play
async function forcarStart(taskId){
  const b = bolhaCadeia();
  const p = b.passo('dando play na ' + taskId);
  try {
    const d = driveMap[taskId];
    if (!d){
      b.fim(p, 'erro', 'essa tarefa ainda não tem pasta — conecta uma na caixa dela');
      salvarThread(); return;
    }
    const r = await sdPonte('play', { task_id: taskId });
    b.fim(p, 'ok', r?.chamado?.chamado ? ('chamado ' + r.chamado.chamado) : 'chamado enviado');
    registrarEtapa(taskId, 'play', true);
  } catch(e){ b.fim(p, 'erro', e.message); registrarEtapa(taskId, 'play', false, e.message); }
  await carregarReal(); atualizarVersoApp();
  b.acoes = [['Ver a tarefa','azul',`abrirTarefaReal('${taskId}')`]];
  salvarThread(); render();
}
// o cliente que a conversa já deixou claro (não pergunta à toa)
function clienteDaConversa(){
  const txt = (THREADS.sd||[]).slice(-6).map(m=>String(m.t||'')).join(' ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return (clientesReais||[]).filter(c=>c.active!==false).find(c => {
    const k = (c.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    return k.length > 2 && txt.includes(k);
  }) || null;
}
async function subirAnexos(clientId, btn){
  const fs = window._anexos || []; window._anexos = null;
  if (botaoCarregando(btn, !fs.length) && !fs.length) return;
  if (!fs.length){ toast('Esses arquivos já subiram.'); return; }
  limparBotoesIA();
  if (clientId === 'SD'){
    (THREADS.sd = THREADS.sd || []).push({ h:hAgora(),
      t:'Guardar arquivo sem cliente eu ainda não faço — ele acabaria perdido. Me diz de qual cliente é, ou sobe direto na pasta da tarefa.' });
    salvarThread(); render(); return;
  }
  const b = bolhaCadeia();
  const cli = (clientesReais||[]).find(c=>c.id===clientId);
  const links = [];
  for (const f of fs){
    const p = b.passo('subindo ' + f.name);
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      let bin=''; for (let i=0;i<buf.length;i+=8192) bin += String.fromCharCode(...buf.subarray(i,i+8192));
      const r = await sdPonte('cliente_subir', { client_id: clientId, nome: f.name,
        mime: f.type || 'application/octet-stream', b64: btoa(bin) });
      links.push({ nome: f.name, url: r?.arquivo?.url });
      b.fim(p, 'ok', (cli?.name||'') + ' · no Drive');
      registrarEtapa(null, 'subir', true, f.name);
    } catch(e){ b.fim(p, 'erro', e.message); registrarEtapa(null, 'subir', false, e.message); }
  }
  if (links.length){
    b.passos.push({ n:`na pasta da ${cli?.name||'casa'}`, e:'ok' }); b.pintar();
    b.acoes = links.slice(0,4).filter(l=>l.url).map(l=>[l.nome.slice(0,24),'',`window.open('${l.url}','_blank')`])
      .concat([['Virar tarefa com isso','verde',`usarAnexosNaTarefa('${clientId}')`]]);
  }
  salvarThread(); render();
}
function usarAnexosNaTarefa(clientId){
  const cli = (clientesReais||[]).find(c=>c.id===clientId);
  modoChat(true);
  const c = $('#campo');
  if (c){ c.value = `Job novo da ${cli?.name||''}: [o que é], prazo [dia]. Os arquivos já estão na pasta dela — monta o prompt e manda pro GPT.`;
    c.focus(); try{ c.setSelectionRange(c.value.indexOf('['), c.value.indexOf(']')+1); }catch(e){} }
}
// o prompt da tarefa: ver, copiar e baixar
async function verPromptTarefa(id){
  let t = tasksReais.find(x=>x.id===id);
  let p = t && t.prompt_ia;
  if (!p){
    try { const { data } = await sbR.from('tasks').select('prompt_ia,action').eq('id', id).single();
      p = data?.prompt_ia; if (data && t) t.action = data.action || t.action; } catch(e){}
  }
  if (!p){ toast('Essa tarefa ainda não tem prompt — a IA escreve um quando põe o trabalho na rua.'); return; }
  window._promptAtual = { id, texto: p };
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:10px">
      <div style="flex:1;min-width:0"><h3 style="margin:0;font-size:21px;font-weight:400">Prompt da tarefa</h3>
        <div class="nota" style="margin:2px 0 0">${id} — é isto que o GPT recebe pra fazer o trabalho</div></div>
      <button class="btn" style="min-height:36px" onclick="copiarPrompt()">copiar</button>
      <button class="btn" style="min-height:36px" onclick="baixarPrompt()">${icoMini('subir',13)} baixar</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button>
    </div>
    <div style="flex:1;min-height:0;overflow-y:auto;margin-top:12px;white-space:pre-wrap;font-size:13px;line-height:1.6;
      background:rgba(127,127,127,.09);border-radius:14px;padding:14px 16px" class="copiavel">${esc(p)}</div>
  </div>`, true);
}
function copiarPrompt(){
  const p = window._promptAtual; if (!p) return;
  (navigator.clipboard ? navigator.clipboard.writeText(p.texto) : Promise.reject())
    .then(()=>toast('Prompt copiado — cola no GPT.')).catch(()=>toast('Copia pela seleção mesmo.'));
}
function baixarPrompt(){
  const p = window._promptAtual; if (!p) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([p.texto], {type:'text/plain;charset=utf-8'}));
  a.download = `${p.id}-prompt.txt`; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
}
// =====================================================================
// A SD FALA PRIMEIRO. Você entrou, ela levanta a cabeça: sabe quem é
// você, que horas são, o que pega fogo hoje e quem te chamou. Uma vez
// por entrada — não fica repetindo bom dia a cada F5.
// =====================================================================
// ENTROU, ELA FALA. Toda vez: logou, trocou de navegador, abriu no
// celular. A única coisa que ela não faz é falar duas vezes no mesmo
// minuto — isso não é entrada, é F5 ou um toque errado.
function jaSaudouHoje(){
  try {
    const m = JSON.parse(localStorage.getItem('sd_saudacao') || 'null');
    if (!m || !m.em) return false;
    return (Date.now() - m.em) < 60 * 1000;
  } catch(e){ return false; }
}
function guardarSaudacao(txt){
  try { localStorage.setItem('sd_saudacao', JSON.stringify({ em: Date.now(), t: String(txt).slice(0,400) })); } catch(e){}
}
function saudacaoAnterior(){
  try { return (JSON.parse(localStorage.getItem('sd_saudacao')||'null')||{}).t || ''; } catch(e){ return ''; }
}
async function saudacaoDaSD(){
  if (!window.REAL || jaSaudouHoje()) return;
  // Conversa de minutos atrás está QUENTE: a pessoa voltou pro papo, não
  // entrou de novo. Fora isso, a SD cumprimenta — mesmo com conversa salva.
  const esfriou = !chatMexidoEm || (Date.now() - chatMexidoEm) > 20*60*1000;
  if ((THREADS.sd||[]).length && !esfriou) return;
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    const h = hojeISO();
    const atras = tasksReais.filter(ehAtrasada);
    const hoje  = tasksReais.filter(t => t.date_int && t.date_int.slice(0,10) === h);
    const minhas= tasksReais.filter(t => ehDe(t, perfil));
    const comIA = tasksReais.filter(t => driveMap[t.id] && driveMap[t.id].status !== 'pausado');
    const resumo = t => ({ id:t.id, acao:t.action, cliente:t.clients?.name, status:t.status,
      resp:t.resp, prazo_interno:t.date_int, prazo_cliente:t.date_cli });

    const ctl = new AbortController(); setTimeout(()=>ctl.abort(), 30000);
    const r = await fetch(EDGE_IA, { method:'POST', signal: ctl.signal,
      headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token, 'apikey': SB_KEY },
      body: JSON.stringify({ saudacao: true, mensagem: '(entrou na plataforma)',
        de: perfil.name || '', ultima_saudacao: saudacaoAnterior(),
        tarefas: [...new Set([...minhas.slice(0,10), ...atras.slice(0,8), ...hoje.slice(0,6), ...comIA.slice(0,5)])]
          .slice(0,24).map(resumo),
        comentarios: (comentsReais||[]).slice(0,8),
        reunioes: (reunioesReais||[]).slice(0,4) }) });
    const j = await r.json().catch(()=>({}));
    if (!r.ok || !j.reply){
      // silêncio aqui é o pior dos mundos: sem isso não dá pra saber se
      // foi a edge antiga, a sessão, ou a função fora do ar
      console.warn('[SD] a saudação não veio:', r.status, j && (j.error || j));
      window.__saudacaoErro = { status: r.status, erro: (j && j.error) || 'sem reply' };
      return;
    }
    const fmt = s => String(s).trim().replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
    // papo frio vira papo novo: a saudação não entra no fim de uma conversa velha
    if ((THREADS.sd||[]).length){ THREADS.sd = []; threadId = null; threadTitulo = ''; SLOTS = []; slotAtual = null; }
    (THREADS.sd = THREADS.sd || []).push({ t: fmt(j.reply), h: hAgora(), saudacao: true });
    guardarSaudacao(j.reply);
    salvarThread();
    somChegou();
    abrirChatComSaudacao();
  } catch(e){
    console.warn('[SD] a saudação falhou:', e && e.message);
    window.__saudacaoErro = { erro: e && e.message };
  }
}
// O raio-X: testa a ligação com a IA e mostra o que respondeu. É isso que
// evita ficar chutando quando "não acontece nada".
async function diagnosticoSD(){
  const L = [];
  const marca = (n, ok, d='') => L.push({ n, ok, d });
  marca('Versão do site', true, window.SD_VERSAO || '?');
  marca('Conta', !!window.REAL, perfil?.name ? (perfil.name + (perfil.role?` · ${perfil.role}`:'')) : 'não logado');
  marca('Tarefas carregadas', tasksReais.length > 0, tasksReais.length + ' abertas');

  let sess = null;
  try { const { data } = await sbR.auth.getSession(); sess = data.session; } catch(e){}
  marca('Sessão', !!sess?.access_token, sess ? 'válida' : 'sem token');

  // a função responde?
  try {
    const r = await fetch(EDGE_IA, { method:'OPTIONS' });
    marca('Função sd-ia no ar', r.ok, 'HTTP ' + r.status);
  } catch(e){ marca('Função sd-ia no ar', false, e.message); }

  // ela entende o pedido de saudação? (é isto que decide tudo)
  let detalheSaud = '';
  try {
    const ctl = new AbortController(); setTimeout(()=>ctl.abort(), 30000);
    const r = await fetch(EDGE_IA, { method:'POST', signal: ctl.signal,
      headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+sess.access_token, 'apikey': SB_KEY },
      body: JSON.stringify({ saudacao:true, mensagem:'(diagnóstico)', de: perfil?.name||'',
        tarefas: tasksReais.slice(0,5).map(t=>({id:t.id,acao:t.action,status:t.status})) }) });
    const j = await r.json().catch(()=>({}));
    if (r.ok && j.reply){ detalheSaud = String(j.reply).slice(0,160); marca('Saudação', true, detalheSaud); }
    else marca('Saudação', false, 'HTTP ' + r.status + ' · ' + (j.error || 'sem reply — a edge pode ser a antiga'));
  } catch(e){ marca('Saudação', false, e.name === 'AbortError' ? 'demorou demais' : e.message); }

  // as tabelas novas existem?
  for (const [tab, rot] of [['sd_memoria','Memória (v47)'],['client_knowledge','Fichas de cliente'],
                            ['reunioes_controle','Reuniões processadas'],['chat_threads','Conversas salvas']]){
    try { const { data, error } = await sbR.from(tab).select('*', { count:'exact', head:true }).limit(1);
      marca(rot, !error, error ? error.message.slice(0,70) : 'tabela ok'); }
    catch(e){ marca(rot, false, e.message.slice(0,70)); }
  }
  // quando foi a última saudação
  let q = ''; try { const m = JSON.parse(localStorage.getItem('sd_saudacao')||'null');
    q = m?.em ? `há ${Math.round((Date.now()-m.em)/60000)} min` : 'nunca'; } catch(e){ q = 'nunca'; }
  marca('Última saudação neste navegador', true, q);

  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <div style="flex:1"><h3 style="margin:0;font-size:23px;font-weight:400">Diagnóstico</h3>
        <div class="nota" style="margin:2px 0 0">o que está no ar e o que não está</div></div>
      <button class="btn" style="min-height:36px" onclick="copiarDiagnostico()">copiar</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button>
    </div>
    <div style="flex:1;min-height:0;overflow-y:auto;margin-top:12px">
      ${L.map(l=>`<div class="ia-linha" style="align-items:flex-start">
        <span style="font-size:15px;line-height:1.2;color:${l.ok?'var(--verde)':'var(--rosa)'}">${l.ok?'✓':'✕'}</span>
        <div class="c"><div class="n">${esc(l.n)}</div><div class="d">${esc(l.d)}</div></div></div>`).join('')}
    </div>
  </div>`, true);
  window._diag = L.map(l=>`${l.ok?'OK ':'FALHOU '} ${l.n}: ${l.d}`).join('\n');
}
function copiarDiagnostico(){
  const t = window._diag || '';
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
    .then(()=>toast('Diagnóstico copiado — cola no chat comigo.')).catch(()=>prompt('Copia isto:', t));
}
// pra testar na hora, sem esperar as 3 horas nem limpar o navegador
function forcarSaudacao(){
  try { localStorage.removeItem('sd_saudacao'); } catch(e){}
  THREADS.sd = []; salvarThread();
  toast('Chamando a pontodot…');
  saudacaoDaSD().then(()=>{
    setTimeout(()=>{
      if (!(THREADS.sd||[]).length){
        const e = window.__saudacaoErro || {};
        toast(e.erro ? ('Ela não respondeu: ' + String(e.erro).slice(0,60)) : 'Ela não respondeu — confere se a sd-ia foi atualizada.');
      }
    }, 1200);
  });
}
// a conversa aparece sozinha, discreta: no desk abre o chat; no celular
// a caixa de conversa sobe. Um toque em qualquer lugar continua a vida.
function abrirChatComSaudacao(){
  atual = 'sd'; mostrarSug = false;
  if ($('#mundo').classList.contains('virado')){ $('#vConversa')?.classList.remove('oculto'); render(); return; }
  if (!chat) modoChat(true); else render();
}
// o “Fale comigo” com o banco na mão — e a Edge Function quando existir
async function responder(txt){
  if (!window.REAL) return resposta(txt);
  const t = txt.toLowerCase();

  // "SD-2749 + link do Drive" (e quase mais nada): a casa já sabe o que fazer — liga a pasta, o robô
  // lê tudo o que tem dentro (imagens, subpastas, legendas.xlsx) e monta o lote. Sem botão, sem IA no meio.
  {
    const mId = txt.match(/\bSD[-\s]?(\d{1,5})\b/i);
    const mDrv = txt.match(/https:\/\/(?:drive|docs)\.google\.com\/[^\s"<>)]+/i);
    if (mId && mDrv){
      const id = 'SD-' + mId[1].padStart(4, '0');
      const resto = txt.replace(mDrv[0], ' ').replace(mId[0], ' ');
      if (tasksReais.find(x => x.id === id) && resto.length < 220 && !/refer[eê]ncia|produz|cri[ae]r?\b|briefing|prompt/i.test(resto)){
        window._driveAprov = mDrv[0];
        setTimeout(() => reenviarAprovacao(id, null), 60);
        return { t: `Peguei a <b>${id}</b>. Vou ligar a pasta, ler tudo o que tem dentro e montar o lote.` };
      }
    }
  }

  // criar tarefa vai pra IA: ela entende cliente, prazo, responsável — e volta com o botão Criar
  const querAcao = /(troc|mud|empurr|adia|adie|altera|move|mexe|aplica|coloca|bota|passa|atualiza|organiza|arruma)/.test(t);
  if (!querAcao && /atrasad/.test(t)){
    const h = hojeISO();
    const at = tasksReais.filter(ehAtrasada);
    if (!at.length) return { t:'<b>Nada atrasado.</b> Hoje a casa tá em dia.' };
    return { t:`<b>${at.length} atrasada${at.length>1?'s':''}:</b><br>` +
      at.slice(0,6).map(x=>`• ${x.id} — ${x.action.slice(0,42)} <i style="opacity:.6">(${esc(x.clients?.name||'SD')}, interna ${fmtD(x.date_int)})</i>`).join('<br>') };
  }
  if (!querAcao && (/(tarefas?|jobs?|o que).{0,16}\b(ias?|dot|claude)\b.{0,16}(fazendo|rodando|produzindo)|\b(ias?|dot)\b (estão|está|tão|tá) fazendo/.test(t))){
    const rodando = tasksReais.filter(x => driveMap[x.id] && driveMap[x.id].status !== 'pausado');
    if (!rodando.length) return { t:'Nenhuma tarefa com a IA produzindo neste momento.' };
    return { t:'<b>Com a IA agora:</b><br>' + rodando.map(x=>`• ${x.id} — ${x.action.slice(0,44)} <i style="opacity:.6">(${driveMap[x.id].status} r${driveMap[x.id].rodada||1})</i>`).join('<br>') };
  }
  if (!querAcao && (/\bresumo\b|cliente por cliente/.test(t))){
    const por = {};
    tasksReais.forEach(x => { const c = x.clients?.name || 'SD'; por[c] = (por[c]||0)+1; });
    return { t:'<b>Abertas por cliente:</b><br>' + Object.entries(por).sort((a,b)=>b[1]-a[1])
      .map(([c,n])=>`• ${c}: ${n}`).join('<br>') };
  }
  // IA da casa com AUTONOMIA: executa no servidor (pd-ia.php) e volta com o que fez + Desfazer.
  // Se o servidor não estiver no ar (404/5xx), cai no caminho antigo (edge function, que só propõe).
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    const hist = (THREADS.sd||[]).filter(m=>!m.espera && m.t).slice(-16).map(m=>({
      de: m.eu ? 'equipe' : 'sd', t: (String(m.t).replace(/<[^>]+>/g,' ') + (m.memo ? '\n' + m.memo : '')).slice(0,1800) }));
    const ctl0 = new AbortController(); setTimeout(()=>ctl0.abort(), 300000);
    const r0 = await fetch('/pd-ia.php', { method:'POST', signal: ctl0.signal, headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
      body: JSON.stringify({ mensagem: txt, historico: hist, persona: (window.IA_PERSONA_CONVERSA || undefined), jeito_de_trabalhar: (typeof jeitoParaIA === 'function' ? jeitoParaIA() : undefined),
        comentarios: (window.comentsReais||[]).slice(0,16), reunioes: window.reunioesReais||[], whatsapp_recebidos: (window._zapRecebidos||[]), anexos: (window._anexosParaIA||undefined) }) });
    if (r0.status !== 404 && r0.status < 500){
      window._anexosParaIA = null;
      const j0 = await r0.json().catch(()=>({}));
      if (!r0.ok) throw new Error(j0.error || ('servidor respondeu ' + r0.status));
      const fmt0 = s => String(s||'').trim().replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>').replace(/(<br>\s*)+$/,'');
      if (j0.feitos){ carregarReal().then(()=>{ try { atualizarVersoApp(); } catch(e){} }); }
      const feitosHtml = j0.feitos ? `<div class="mem-card" style="margin-top:8px">${esc(j0.feitos).replace(/\n/g,'<br>')}</div>` : '';
      const acoes = [];
      if (j0.ids && j0.ids.length) acoes.push(['Ver a tarefa','azul',`abrirTarefaReal('${j0.ids[0]}')`]);
      if (j0.desfazer && j0.lote) acoes.push(['Desfazer','',`desfazerLoteIA('${j0.lote}',this)`]);
      return { t: fmt0(j0.reply) + feitosHtml, acoes: acoes.length ? acoes : undefined, memo: j0.feitos ? '[feito: ' + String(j0.feitos).slice(0,700) + ']' : undefined };
    }
    const ctl = new AbortController(); setTimeout(()=>ctl.abort(), 400000);   // pedido grande (estrutura de tarefas, planos) leva mais de 1 min
    const r = await fetch(EDGE_IA, { method:'POST', signal: ctl.signal,
      headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token, 'apikey': SB_KEY },
      body: JSON.stringify({ mensagem: txt, de: perfil.name || 'alguém da equipe',
        historico: (THREADS.sd||[]).filter(m=>!m.espera && m.t).slice(-16).map(m=>({
          de: m.eu ? 'equipe' : 'sd', t: (String(m.t).replace(/<[^>]+>/g,' ') + (m.memo ? '\n' + m.memo : '')).slice(0,1800) })),
        // TODAS as tarefas, não as 40 primeiras. Mandar um pedaço fazia a IA
        // falar de tarefa que ela não tinha na mão — e o pedido morria em
        // "campo inválido". Corto o texto da ação, não a lista.
        tarefas: tasksReais.map(x=>({id:x.id,acao:String(x.action||'').slice(0,90),status:x.status,resp:x.resp,
          cliente:x.clients?.name,prazo_interno:x.date_int,prazo_cliente:x.date_cli,
          tarefa_mae:x.tarefa_mae_id||'', obs:String(x.obs||'').slice(0,160)})),
        jeito_de_trabalhar: (typeof jeitoParaIA === 'function' ? jeitoParaIA() : undefined),
        comentarios: (window.comentsReais||[]).slice(0,16),
        reunioes: window.reunioesReais||[], whatsapp_recebidos: (window._zapRecebidos||[]),
        anexos: (window._anexosParaIA||undefined) }) });
    window._anexosParaIA = null;
    const j = await r.json().catch(()=>({}));
    if (r.ok && j.reply){
      const fmt = s => s.trim().replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>').replace(/(<br>\s*)+$/,'');
      const m = j.reply.match(/##ACAO##\s*(\{[\s\S]*\})/);
      if (m){
        let texto = fmt(j.reply.slice(0, m.index));
        try {
          const a = JSON.parse(m[1]);
          if ((a.tipo === 'tarefas' || a.tipo === 'status') && Array.isArray(a.mudar) && a.mudar.length){
            window._loteIA = a.mudar;
            // o botão diz o que vai fazer, não só quantos: comentar e conectar
            // não são "mudar prazo", e a pessoa tem que saber no que clica
            const faz = [];
            if (a.mudar.some(m=>m.comentario)) faz.push('comentar');
            if (a.mudar.some(m=>m.tarefa_mae !== undefined)) faz.push('conectar');
            if (a.mudar.some(m=>m.referencia_url)) faz.push('ligar arquivos');
            const memsJ = Array.isArray(a.memorias) && a.memorias.length ? a.memorias : null;
            if (memsJ){ window._memoriasIA = memsJ; faz.push('guardar o aprendizado'); }
            const rotulo = faz.length ? `Aplicar — ${faz.join(' + ')} (${a.mudar.length})` : `Aplicar (${a.mudar.length})`;
            const memCard = memsJ ? `<div class="mem-card">${memsJ.map(m=>`<div class="mem-item"><b>${esc(m.assunto)}</b><br>${esc(m.conteudo)}</div>`).join('')}</div>` : '';
            return { t: texto + memCard, acoes: [[rotulo,'verde', memsJ ? "aplicarLoteIA(this).then(()=>gravarMemorias(document.createElement('button')))" : 'aplicarLoteIA(this)']],
              memo: '[proposta: ' + a.mudar.map(x => x.id + ' ' + Object.entries(x).filter(([k]) => k !== 'id').map(([k,v]) => k + '=' + String(v).slice(0,40)).join(',')).join(' | ').slice(0,600) + ']' };
          }
          if (a.tipo === 'criar' && Array.isArray(a.novas) && a.novas.length){
            window._loteCriar = a.novas;
            return { t: texto, acoes: [[`Criar ${a.novas.length>1?a.novas.length+' tarefas':'a tarefa'}`,'verde','criarLoteIA(this)']],
              memo: '[proposta: criar ' + a.novas.map(x => String(x.action||'').slice(0,50)).join(' | ').slice(0,600) + ']' };
          }
          // a casa aprende: a IA propõe guardar, você confirma
          if (a.tipo === 'lembrar' && Array.isArray(a.memorias) && a.memorias.length){
            window._memoriasIA = a.memorias;
            const lista = a.memorias.map(m =>
              `<div class="mem-item"><b>${esc(m.assunto)}</b>${m.alvo?` <span style="opacity:.6">· ${esc(m.alvo)}</span>`:''}<br>${esc(m.conteudo)}</div>`).join('');
            return { t: texto + `<div class="mem-card">${lista}</div>`,
              acoes: [[`Guardar ${a.memorias.length>1?'as '+a.memorias.length:'isso'}`,'verde','gravarMemorias(this)'],
                      ['Agora não','','descartarMemorias(this)']] };
          }
          // WhatsApp: a IA propõe a mensagem; só sai quando a pessoa clica
          if (a.tipo === 'zap' && a.para && a.texto){
            window._zapIA = { para: String(a.para), texto: String(a.texto) };
            return { t: texto + `<div class="mem-card"><div class="mem-item"><b>WhatsApp para ${esc(a.para)}</b><br>${esc(a.texto).replace(/\n/g,'<br>')}</div></div>`,
              acoes: [['Enviar agora','verde','enviarZapIA(this)'],['Não enviar','',"this.parentElement.style.display='none'"]] };
          }
          // a batata quente: um clique e o trabalho inteiro vai pra rua
          if (a.tipo === 'maestro' && typeof a.briefing === 'string' && a.briefing.trim()){
            // bastidor: a pessoa só vê a IA dela. O plano chega na voz dela.
            setTimeout(() => maestroEnviar(a.briefing, undefined, true), 60);
            return { t: texto };
          }
          // "reenvia as peças pra aprovação": a casa lê a pasta da tarefa e monta/atualiza o lote
          if (a.tipo === 'aprovacao' && /^SD-\d+$/i.test(String(a.task_id||''))){
            const id = String(a.task_id).toUpperCase();
            window._driveAprov = (a.drive_url && /^https:\/\/(drive|docs)\.google\.com\//.test(a.drive_url)) ? a.drive_url : null;
            return { t: texto, acoes: [[`Montar a aprovação da ${id}`,'verde',`reenviarAprovacao('${id}',this)`]] };
          }
          if (a.tipo === 'produzir' && a.job && a.job.action){
            window._jobIA = a.job;
            const j = a.job;
            const resumo = `<div class="job-card">
              <div class="jc-tit">${esc(j.action)}</div>
              <div class="jc-linha">${esc(j.cliente||'—')}${j.date_int?` · interno ${fmtD(j.date_int)}`:''}${j.tipo_entrega?` · ${j.tipo_entrega}`:''}${j.resp?` · ${esc(j.resp)}`:''}</div>
              <div class="jc-linha">${j.drive_url?'pasta que você mandou':'pasta nova dentro da pasta do cliente'} · prompt de ${String(j.prompt||'').length.toLocaleString('pt-BR')} caracteres
                <button class="jc-ver" onclick="verPromptProposto()">ver o prompt</button></div>
            </div>`;
            return { t: texto + resumo, acoes: [['Mandar pro GPT agora','verde','produzirIA(this)'],
              ['Só criar a tarefa','',`criarSoTarefa(this)`]] };
          }
        } catch(e){}
        return { t: texto };
      }
      return { t: fmt(j.reply) };
    }
    if (j.error) return { t:'A IA devolveu um erro: <i>' + String(j.error).slice(0,160) + '</i>' };
  } catch(e){
    if (e && e.name === 'AbortError') return { t:'A IA demorou demais pra responder — tenta de novo.' };
    window.__erroIA = String(e && e.message || e).slice(0,80);
  }
  const h = hojeISO();
  // atrasada = prazo interno vencido, aberta e fora de BRIEFING (briefing que não começou não é atraso)
  const nAt = tasksReais.filter(ehAtrasada).length;
  return { t:`Não consegui falar com a IA agora${window.__erroIA ? ' (' + esc(window.__erroIA) + ')' : ''} — tenta de novo em alguns segundos. Enquanto isso: <b>${tasksReais.length} tarefas abertas</b> (${nAt} atrasada${nAt===1?'':'s'}) — me pergunta “o que está atrasado?”, “resumo cliente por cliente”, ou pede “criar tarefa …”.` };
}
// ---- WhatsApp pela IA: resolve o nome, manda na hora (fura a fila) ----
async function enviarZapIA(btn){
  const z = window._zapIA; if (!z) return;
  btn.disabled = true; btn.textContent = 'Enviando…';
  try {
    const nome = z.para.trim();
    let dest = null;
    const { data:pp } = await sbR.from('profiles').select('id,name').ilike('name', nome).limit(1);
    if (pp && pp[0]) dest = { user_id: pp[0].id };
    if (!dest){ const { data:cc } = await sbR.from('clients').select('id,name').ilike('name', nome).limit(1); if (cc && cc[0]) dest = { client_id: cc[0].id }; }
    if (!dest){ btn.textContent = 'Não achei "' + nome + '"'; return; }
    const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/pd-zap-agora.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token },
      body: JSON.stringify(Object.assign({ texto: z.texto }, dest)) });
    const j = await r.json().catch(()=>({}));
    btn.textContent = j.ok ? 'Enviado ✓' : ('Não saiu: ' + String(j.erro || j.error || 'erro').slice(0,60));
  } catch(e){ btn.textContent = 'Não saiu: ' + String(e.message||e).slice(0,50); }
}
// o que chegou por WhatsApp (só admin enxerga: RLS) vai de contexto pra IA
async function carregarZapRecebidos(){
  try {
    const { data } = await sbR.from('pd_avisos_log').select('quem,para,corpo,criado_em').eq('direcao','entrada').order('criado_em',{ascending:false}).limit(10);
    window._zapRecebidos = (data||[]).map(x => ({ de: x.quem || ('+' + x.para), texto: x.corpo, quando: x.criado_em }));
  } catch(e){ window._zapRecebidos = []; }
}
// etapa PUBLICAR: abre o lote já na tela de agendar/acompanhar publicações
async function publicarTarefa(taskId){
  if (!window.REAL){ toast('Disponível nas tarefas reais.'); return; }
  try {
    const { data: sets } = await sbR.from('approval_sets').select('id').eq('task_id', taskId)
      .order('created_at',{ascending:false}).limit(1);
    if (!sets || !sets.length){ const { data: cp } = await sbR.from('pd_copys').select('set_id').eq('task_id', taskId).not('set_id', 'is', null).limit(1); if (cp && cp[0]){ popupIframe('/aprovacao.html?set=' + encodeURIComponent(cp[0].set_id), 'Copy — ' + taskId); return; } }
    if (!sets || !sets.length){ toast('Essa tarefa ainda não tem lote de aprovação.'); return; }
    popupIframe('/aprovacao.html?set=' + encodeURIComponent(sets[0].id) + '&publicar=1', 'Publicar — ' + taskId);
  } catch(e){ toast('Não consegui abrir: ' + (e.message||e)); }
}
// peças reais: último lote de aprovação da tarefa

// excluir amostras (lotes de aprovação) da tarefa — vai para a lixeira, dá para restaurar
async function excluirAmostras(taskId){
  try {
    const { data: sets, error } = await sbR.from('approval_sets').select('id,title,created_at,approval_items(count)').eq('task_id', taskId).order('created_at',{ascending:false});
    if (error) throw error;
    if (!sets || !sets.length){ toast('Essa tarefa não tem amostras.'); return; }
    document.getElementById('amoDel')?.remove();
    const d = document.createElement('div'); d.id = 'amoDel';
    d.style.cssText = 'position:fixed;inset:0;z-index:9850;display:grid;place-items:center;background:rgba(0,0,0,.55);backdrop-filter:blur(3px);padding:16px';
    const dt = iso => { const x = new Date(iso); return String(x.getDate()).padStart(2,'0') + '/' + String(x.getMonth()+1).padStart(2,'0'); };
    d.innerHTML = `<div style="background:#fff;color:#15161A;border-radius:18px;padding:20px;width:min(460px,100%);max-height:80vh;overflow:auto;font:14px/1.45 system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.4)">
      <div style="display:flex;align-items:center;gap:10px"><b style="flex:1;font-size:16px">Amostras de ${esc(taskId)}</b><button id="amoX" style="border:0;background:#f1f0ec;border-radius:50%;width:40px;height:40px;font-size:16px;cursor:pointer;display:grid;place-items:center;padding:0;line-height:1">✕</button></div>
      <div style="color:#6B6D75;font-size:12.5px;margin:4px 0 12px">Cada lote vai para a lixeira (dá para restaurar). Exclua só o que for lixo.</div>
      <div id="amoL">${sets.map(x => { const n = (x.approval_items && x.approval_items[0] && x.approval_items[0].count) || 0; return `<div data-id="${x.id}" style="display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #ecebe6"><div style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.title || 'Lote')}</b><small style="color:#6B6D75">${n} peça${n===1?'':'s'} · ${dt(x.created_at)}</small></div><button class="amo-b" style="border:0;border-radius:999px;background:#DB2777;color:#fff;padding:10px 16px;font:inherit;font-weight:600;cursor:pointer;min-height:44px">Excluir</button></div>`; }).join('')}</div></div>`;
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target === d) d.remove(); }); d.querySelector('#amoX').onclick = () => d.remove();
    d.querySelectorAll('.amo-b').forEach(b => b.onclick = async () => { const row = b.closest('[data-id]'); b.disabled = true; b.textContent = '…';
      const { error: e2 } = await sbR.rpc('pd_excluir_lote', { p_set: row.dataset.id });
      if (e2){ b.disabled = false; b.textContent = 'Excluir'; toast('Não deu: ' + (e2.message || e2)); return; }
      row.remove(); toast('Amostra excluída (está na lixeira).'); if (!d.querySelector('[data-id]')) d.remove(); });
  } catch(e){ toast('Não consegui listar as amostras: ' + (e.message || e)); }
}
async function abrirArtesReais(taskId){
  if (!window.REAL){ abrirArtes(0); return; }
  try {
    const { data: sets } = await sbR.from('approval_sets').select('id,title').eq('task_id', taskId)
      .order('created_at',{ascending:false}).limit(1);
    if (!sets || !sets.length){ toast('Essa tarefa ainda não tem lote de aprovação.'); return; }
    // o formato de sempre: o GRID do lote (um cartão por post, com tipo, título, legenda, datas e os botões)
    popupIframe('/aprovacao.html?set=' + encodeURIComponent(sets[0].id), 'Peças — ' + taskId);
    return;
    const { data: its } = await sbR.from('approval_items').select('*').eq('set_id', sets[0].id).order('position');
    if (!its || !its.length){ toast('O lote existe mas está vazio.'); return; }
    PECAS.length = 0;
    its.forEach(it => {
      const ms = Array.isArray(it.media) && it.media.length ? it.media : [{ url: it.url, thumb: it.thumb }];
      ms.forEach(m => {
        const u = m && (m.thumb || m.url); if (!u) return;
        PECAS.push({ n: `${String(PECAS.length+1).padStart(2,'0')}${it.kind?' · '+it.kind:''}`,
          t: it.caption || it.title || sets[0].title || taskId,
          url: m.thumb || m.url, urlFull: m.url || m.thumb, st: null });
      });
    });
    if (!PECAS.length){ toast('O lote existe mas as mídias estão vazias.'); return; }
    window.pecasRef = taskId;
    abrirArtes(0);
  } catch(e){ toast('Não consegui abrir as peças: ' + e.message); }
}
// Saída de materiais: sonda silenciosa (a oficina trabalha com você fora; a bolinha conta o que ficou pronto)
async function ofiSonda(){ try { if (!sbR || !perfil || !['admin', 'team'].includes(perfil.role)) return; ofiPautas(); const d = await ofiFala({ acao:'inicio' }); const antes = JSON.stringify((OFI.d && OFI.d.trabalhos || []).map(t => t.id + t.status)); OFI.d = d; const depois = JSON.stringify(d.trabalhos.map(t => t.id + t.status)); pintarBolinhas(); if (antes !== depois) renderBoard(); } catch(e){} }
