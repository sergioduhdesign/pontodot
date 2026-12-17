// Pontodot · Publicação, anúncios e campanhas (funções). Saiu do index.html na divisão por assunto; edite aqui.
// ---- QUEM ESTÁ TRABALHANDO AGORA ----------------------------------
// O que está em play de verdade: meu cronômetro, o da equipe e a IA
// produzindo. Cada linha fica pensando enquanto o trabalho não volta.
function htmlRolando(){
  const comIA = (window.REAL ? tasksReais : []).filter(t => driveMap[t.id] && driveMap[t.id].status !== 'pausado');
  const minhas = (window.REAL ? tasksReais : []).filter(t => sessAbertas[t.id] && !driveMap[t.id]);
  const pausadas = (window.REAL ? tasksReais : []).filter(t => driveMap[t.id] && driveMap[t.id].status === 'pausado');
  const equipe = (window.sessoesEquipe || []).filter(s => !sessAbertas[s.task_id] && !driveMap[s.task_id]);
  const ROT = { produzir:'produzindo', corrigir:'corrigindo', entregue:'entregou — importa',
    revisao:'na revisão interna', liberado:'com o cliente', aguardando:'pasta pronta' };
  const linha = (t, quem, estado, pensando, cor) => `
    <button class="rl-linha" onclick="abrirTarefaReal('${t.id}')">
      <span class="rl-sinal ${pensando?'pensa':''}" style="--c:${cor}"></span>
      <span class="rl-txt"><span class="rl-n">${esc(t.action||t.id)}</span>
        <span class="rl-d">${esc(t.clients?.name||'SD')} · ${quem} ${estado}</span></span>
      <span class="rl-id">${t.id}</span>
    </button>`;
  const corpo =
    comIA.map(t => { const d = driveMap[t.id];
      return linha(t, 'Dot', (ROT[d.status]||d.status) + (d.rodada?` · r${d.rodada}`:''),
        d.status==='produzir'||d.status==='corrigir', 'var(--azul)'); }).join('')
    + minhas.map(t => linha(t, 'você', 'com o cronômetro rodando', true, 'var(--verde)')).join('')
    + equipe.slice(0,5).map(s => { const t = tasksReais.find(x=>x.id===s.task_id) || { id:s.task_id, action:s.task_id };
        return linha(t, (s.nome||'alguém').split(' ')[0], 'trabalhando agora', true, 'var(--verde)'); }).join('')
    + pausadas.map(t => linha(t, 'Dot', 'pausado por você', false, 'var(--laranja)')).join('');
  const n = comIA.length + minhas.length + equipe.length;
  return `<div class="caixa painel">
    <h4>Rolando agora</h4>
    <div class="nota">${n ? `${n} coisa${n>1?'s':''} em movimento nesta hora` : 'ninguém com o cronômetro rodando — a casa está parada'}</div>
    ${corpo || '<div class="nota" style="padding:8px 2px">Quando alguém der play ou a IA começar, aparece aqui.</div>'}
  </div>`;
}
function gadSeguro(id){
  try {
    const g = GADGETS[id]; if (!g) return '';
    return g.html();
  } catch(e){
    console.warn('[SD] quadradinho "'+id+'" quebrou:', e);
    return `<div class="caixa painel invertida"><div class="nota">
      Este quadradinho tropeçou: <i>${esc(String(e && e.message || e)).slice(0,120)}</i><br>
      O resto da tela continua funcionando.</div></div>`;
  }
}
async function carregarPub(forcar){
  if (!window.REAL) return;
  if (!forcar && PUB.em && Date.now() - PUB.em < 3 * 60e3) return;
  PUB.em = Date.now();
  try {
    const [alvos, rel] = await Promise.all([
      sbR.from('scheduled_post_targets').select('id,status,platform,placement,error_message,scheduled_at_override,post_id,scheduled_posts(scheduled_at,caption,client_id,batch_name,media_urls)')
        .in('status',['agendado','publicando','erro']).limit(200),
      sbR.from('pd_relatorios').select('client_id,dia,analise,clients(name)').order('dia',{ascending:false}).limit(6).then(r=>r,()=>({data:null})),
    ]);
    const agora = Date.now(), fimHoje = new Date(); fimHoje.setHours(23,59,59,999);
    const todosAlvos = (alvos.data||[]).map(a => ({ ...a, quando: new Date(a.scheduled_at_override || a.scheduled_posts?.scheduled_at || 0).getTime() }));
    const q = todosAlvos, velhosAlvos = [];   // "passou da hora" aparece como ERRO, com aviso: nada acontece em silêncio
    const nomeDe = a => (clientesReais.find(c => c.id === a.scheduled_posts?.client_id) || {}).name || 'SD';
    q.forEach(a => { a.cliente = nomeDe(a); });
    const ok = q.filter(a => a.status!=='erro').sort((x,y)=>x.quando-y.quando);
    PUB.dados = {
      hoje: q.filter(a => a.status!=='erro' && a.quando <= fimHoje.getTime()).length,
      fila: ok.length,
      erros: q.filter(a => a.status==='erro').slice(0,4),
      nErros: q.filter(a => a.status==='erro').length,
      relatorios: (rel && rel.data) || [],
      todos: q, velhos: velhosAlvos,
      prox: ok.slice(0,5),
      // passou da hora e continua "agendado": o publicador não pegou
      atrasados: ok.filter(a => a.status==='agendado' && a.quando < agora - 15*60e3),
    };
    try {
      const pb = await sbR.from('scheduled_post_targets').select('id,status,platform,placement,permalink,published_at,platform_post_id,scheduled_at_override,scheduled_posts(scheduled_at,caption,client_id,media_urls)').eq('status','publicado').limit(150);
      PUB.dados.publicados = (pb.data||[]).map(a => ({ ...a, quando: new Date(a.published_at || a.scheduled_at_override || a.scheduled_posts?.scheduled_at || 0).getTime(), cliente: nomeDe(a) })).sort((x,y)=>y.quando-x.quando).slice(0,80);
    } catch(e){ PUB.dados.publicados = []; }
    // aprovadas que ainda não entraram na fila — sem teto de 60: as velhas ficam separadas das que falta agendar
    try {
      const { data: aps } = await sbR.from('approval_items').select('id,title,kind,set_id,publish_at').eq('status','aprovado')
        .in('kind',['feed','carrossel','stories','reels','anuncio']).order('publish_at',{ascending:true,nullsFirst:false}).limit(800);
      const tem = new Set();
      const ids = (aps||[]).map(x=>'ap:'+x.id);
      for (let i = 0; i < ids.length; i += 60){
        const { data: ja } = await sbR.from('scheduled_posts').select('batch_name').in('batch_name', ids.slice(i, i+60));
        (ja||[]).forEach(x => tem.add(x.batch_name));
      }
      const corte = Date.now() - 30*60e3;
      const fora = (aps||[]).filter(x=>!tem.has('ap:'+x.id)).map(x => ({ ...x, em: x.publish_at ? new Date(x.publish_at).getTime() : null }));
      // cliente, projeto e lote de cada peça (via conjunto de aprovação): base do filtro e do "Republicar" na Social
      const msets = {}, sidsFora = [...new Set(fora.map(x => x.set_id).filter(Boolean))];
      try { for (let i = 0; i < sidsFora.length; i += 60){
        const { data: ss } = await sbR.from('approval_sets').select('id,title,client_id,product_id').in('id', sidsFora.slice(i, i + 60)); (ss || []).forEach(s => { msets[s.id] = s; }); } } catch(e){}
      const decora = x => { const s = msets[x.set_id] || {};
        return { ...x, cliente:(clientesReais.find(c => c.id === s.client_id) || {}).name || '', produto:((window.PD_PRODS || []).find(p => p.id === s.product_id) || {}).name || '', lote:s.title || '' }; };
      PUB.dados.antigosLista = fora.filter(x => x.em != null && x.em < corte).map(decora);          // data já passou: NÃO entram
      PUB.dados.foraLista = fora.filter(x => x.em == null || x.em >= corte).map(decora);            // ainda dá tempo (ou sem data): falta agendar
      PUB.dados.foraDaFila = PUB.dados.foraLista.length;
      PUB.dados.antigos = PUB.dados.antigosLista.length + velhosAlvos.length;
    } catch(e){ PUB.dados.foraDaFila = null; }
    PUB.erro = '';
  } catch(e){ PUB.erro = e.message; }
  render();
}
function htmlPublicacao(){
  if (SOC.aba === 'desemp') return htmlSocialDesemp();
  if (!window.REAL) return gadCaixa('Social', `<div class="nota" style="padding:6px 2px 2px">Entre na sua conta para ver a fila de publicação.</div>`);
  if (!PUB.dados) { carregarPub(); return gadCaixa('Social', `<div class="nota" style="padding:6px 2px 2px">olhando a fila…</div>`); }
  if (PUB.erro) return gadCaixa('Social', `<div class="nota" style="padding:6px 2px 2px">${esc(PUB.erro)}</div>`);
  const d = PUB.dados;
  const num = (v,r,tipo) => `<button onclick="abrirListaPub('${tipo}')" style="flex:1;min-width:72px;text-align:center;padding:9px 4px;border:.5px solid var(--linha);border-radius:12px;background:none;color:inherit;font:inherit;cursor:pointer">
    <div style="font-size:21px;font-weight:600;line-height:1">${v}</div><div class="nota" style="margin-top:4px">${r}</div></button>`;
  const erros = d.erros.map(a => `<div style="margin:5px 0;padding:7px 10px;border-left:2px solid var(--rosa);font-size:11.5px;line-height:1.45;opacity:.9">
    ✗ ${a.platform==='instagram'?'Instagram':'Facebook'} · ${esc(String(a.error_message||'erro').slice(0,110))}</div>`).join('');
  const rel = (d.relatorios||[]).slice(0,2).map(r => `<div style="margin:5px 0;padding:8px 11px;background:rgba(127,127,127,.09);border-radius:10px;font-size:11.5px;line-height:1.5">
    📊 <b>${esc(r.clients?.name||'Cliente')}</b> · ${fmtD(r.dia)}${r.analise?`<br><span style="opacity:.8">${esc(String(r.analise).slice(0,180))}${String(r.analise).length>180?'…':''}</span>`:''}</div>`).join('');
  return gadCaixa('Social', socBarra() + `
    <div style="display:flex;align-items:center;gap:8px;margin:0 0 8px"><span class="nota" style="margin:0;flex:1"></span>
      <button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="conferirFila()">Conferir fila</button>
      <button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="abrirListaPub('fila')">Ver todos</button></div>
    <div style="display:flex;gap:8px;margin:4px 0 8px;flex-wrap:wrap">${num(d.hoje,'sai hoje','hoje')}${num(d.fila,'na fila','fila')}${num((d.publicados||[]).length,'publicados','publicados')}${num(d.nErros,'com erro','erro')}${d.foraDaFila!=null?num(d.foraDaFila,'sem data','fora'):''}${d.antigos ? num(d.antigos,'não realizadas','antigos') : ''}</div>
    ${erros}${rel}
    ${!d.fila && !d.nErros && !rel ? '<div class="nota" style="padding:2px">Fila vazia — aprove um lote e agende, ou ligue o "agendar sozinho".</div>' : ''}`);
}
// ---- Social: os próximos 5, com o rosto do cliente, e o aviso se algo caiu ----
function htmlSocial(){
  if (!window.REAL) return gadCaixa('Social', `<div class="nota" style="padding:6px 2px 2px">Entre na sua conta para ver o que sai nas redes.</div>`);
  if (!PUB.dados){ carregarPub(); return gadCaixa('Social', `<div class="nota" style="padding:6px 2px 2px">olhando a agenda…</div>`); }
  const d = PUB.dados, caiu = d.nErros + d.atrasados.length;
  const aviso = caiu ? `<button onclick="abrirListaPub('${d.nErros?'erro':'fila'}')" style="width:100%;text-align:left;margin:2px 0 8px;padding:9px 11px;border-radius:11px;border:.5px solid var(--rosa);background:rgba(220,38,38,.10);color:inherit;font:inherit;font-size:11.5px;line-height:1.45;cursor:pointer">
      <b style="color:var(--rosa)">⚠ ${d.nErros ? d.nErros+' post'+(d.nErros>1?'s':'')+' com erro' : ''}${d.nErros && d.atrasados.length ? ' · ' : ''}${d.atrasados.length ? d.atrasados.length+' passou da hora e não saiu' : ''}</b><br>
      <span style="opacity:.85">Toque para ver qual caiu e por quê.</span></button>` : '';
  const prox = d.prox.map(a => `<button class="ia-linha" style="width:100%;gap:10px" onclick="abrirListaPub('fila')">
      ${logoCliente(a.cliente,30)}<div class="c"><div class="n">${quandoPost(a.quando)} · ${esc(a.cliente)}</div>
      <div class="d">${PLAT(a)}${a.scheduled_posts?.caption ? ' · '+esc(String(a.scheduled_posts.caption).slice(0,42)) : ''}</div></div></button>`).join('');
  const bi = seoEquipe() ? `<div style="display:flex;align-items:center;gap:8px;margin:0 0 8px"><span class="nota" style="margin:0;flex:1">Relatório com gráficos e público</span><button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="abrirSocialBI()">Relatório BI</button></div>` : '';
  return gadCaixa('Social', bi + aviso + (prox || `<div class="nota" style="padding:2px">Nada agendado. Aprove um lote e agende, ou ligue o "agendar sozinho".</div>`),
    ['Abrir o Social', `abrirNoVerso('fila')`]);
}
async function adsFala(dados, url){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch(url || '/meta-ads.php', { method:'POST',
    headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token },
    body: JSON.stringify(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
  return j;
}
async function carregarAds(forcar){
  if (!window.REAL || ADS.carregando) return;
  if (!forcar && ADS.em && Date.now() - ADS.em < 5 * 60e3) return;
  ADS.carregando = true;
  try {
    let { data, error } = await sbR.from('meta_leads')
      .select('id,nome,email,telefone,campanha_nome,ad_nome,status,recebido_em,campos,client_id,page_id,product_id,clients(name),products(name)')
      .order('recebido_em', { ascending:false }).limit(30);
    if (error) ({ data, error } = await sbR.from('meta_leads')      // banco sem produto (v155)
      .select('id,nome,email,telefone,campanha_nome,ad_nome,status,recebido_em,campos,client_id,page_id,clients(name)')
      .order('recebido_em', { ascending:false }).limit(30));
    ADS.leads = error ? [] : (data || []);
  } catch(e){ ADS.leads = []; }
  await adsAvatares();
  try { render(); } catch(e){}          // os leads são rápidos: aparecem antes dos números da Meta
  try { ADS.dados = await adsFala({ acao:'resumo', periodo: ADS.periodo }); ADS.erro = ''; }
  catch(e){ ADS.erro = e.message; }
  ADS.em = Date.now(); ADS.carregando = false;
  try { render(); } catch(e){}
}
// de onde vem o lead: o avatar da Página do Facebook que o recebeu (cai no logo do cliente se a foto quebrar)
async function adsAvatares(){
  if (ADS.avs) return;
  try { const { data } = await sbR.from('social_accounts').select('external_account_id,account_avatar_url').eq('platform', 'facebook');
    ADS.avs = {}; (data || []).forEach(a => { if (a.external_account_id && a.account_avatar_url) ADS.avs[a.external_account_id] = a.account_avatar_url; });
  } catch(e){ ADS.avs = {}; }
}
// RADAR DE DEMANDA: lead caçado fora e qualificado pela PD (campos.radar: nota, faixa, perfil, sinais)
function lpRadar(l){ const r = l && l.campos && l.campos.radar; return r && typeof r === 'object' ? r : null; }
const RADAR_PERFIL = { investidor:'Investidor', morador:'Morador', canal:'Canal', indefinido:'Perfil indefinido' };
function radarSelo(l){ const r = lpRadar(l); if (!r) return '';
  const cor = r.faixa === 'quente' ? 'var(--verde,#1f8a55)' : (r.faixa === 'morno' ? 'rgba(127,127,127,.75)' : 'rgba(127,127,127,.4)');
  return `<span title="Nota do radar: ${esc(r.faixa || '')}" style="flex:0 0 auto;font-size:11px;line-height:1;padding:5px 8px;border-radius:999px;border:1px solid ${cor};white-space:nowrap">${esc(RADAR_PERFIL[r.perfil] || 'Radar')} · ${Number(r.nota) || 0}</span>`; }
function adsLinhaLead(l){
  const av = (ADS.avs || {})[l.page_id], cli = (lpCliente(l) === 'Sem cliente' ? '' : lpCliente(l)), prN = (lpProduto(l) || {}).nome || '';
  const fonte = `<span style="position:relative;display:block;width:34px;height:34px;flex:0 0 34px">${logoCliente(cli, 34)}${av ? `<img src="${esc(av)}" referrerpolicy="no-referrer" alt="" onerror="this.remove()" style="position:absolute;inset:0;width:34px;height:34px;border-radius:50%;object-fit:cover">` : ''}</span>`;
  return `<button class="ads-linha" style="gap:9px" onclick="abrirLead('${esc(l.id)}')">
    <span title="Lead de anúncio" style="flex:0 0 18px;display:grid;place-items:center;opacity:.65">${adsSvg(ICO_MEGA, 16)}</span>${fonte}
    <div class="c"><div class="n">${esc(l.nome || 'Sem nome')}</div>
      <div class="d">${esc(cli || 'Sem cliente')}${prN ? ' › ' + esc(prN) : ''}${l.campanha_nome ? ' · ' + esc(l.campanha_nome) : ''} · ${quando(l.recebido_em)}</div></div>
    ${radarSelo(l)}<div class="v">${esc(l.status)}</div></button>`;
}
function abasHtml(lista, ativa){
  return `<div class="cp-abas" role="tablist">${lista.map(([id, ico, rot, fn]) => `<button role="tab" aria-selected="${id===ativa}" class="${id===ativa?'on':''}" onclick="${fn}">${adsSvg(ico, 18)}<span>${rot}</span></button>`).join('')}</div>`;
}
function adsAba(a){ ADS.aba = a; try { render(); } catch(e){} }
function adsBarra(){
  const b = (id, ico, tit) => { const on = ADS.aba === id;
    return `<button class="btn" title="${tit}" aria-label="${tit}" onclick="adsAba('${id}')" style="min-height:52px;padding:6px 4px;display:grid;place-items:center;${on ? 'border-color:var(--verde,#1f8a55);box-shadow:0 0 0 1px var(--verde,#1f8a55) inset' : 'opacity:.7'}">${adsSvg(ico, 24)}</button>`; };
  return `<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin:0 0 10px">${b('campanhas', ICO_CIFRA, 'Campanhas')}${b('leads', ICO_FUNIL, 'Leads')}<button class="btn" title="Subir campanha" aria-label="Subir campanha" onclick="abrirSubirCampanha()" style="min-height:52px;padding:6px 4px;display:grid;place-items:center;opacity:.9">${adsSvg(ICO_UPLOAD, 24)}</button><button class="btn" data-ajuda="ia_sumi" aria-label="Estratégia IA, com a Sumi" onclick="abrirCompararCampanhas()" style="min-height:52px;padding:6px 4px;display:grid;place-items:center;opacity:.9">${iaAv('sumi', 30)}</button></div>`;
}
function adsPeriodo(p){ ADS.periodo = p; ADS.dados = null; ADS.em = 0; render(); carregarAds(true); }
async function conectarMeta(){
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/meta-connect-start.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body:'{}' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) throw new Error(j.error || ('servidor respondeu ' + r.status));
    try { (window.top || window).location.href = j.url; } catch(_) { window.open(j.url, '_top'); }   // a Meta bloqueia iframe: navega a janela de cima
  } catch(e){ toast('Não deu para abrir a Meta: ' + e.message); }
}
function htmlAnuncios(){
  if (!window.REAL) return gadCaixa('Campanhas', `<div class="nota" style="padding:6px 2px 2px">Entre na sua conta para ver campanhas e leads da Meta.</div>`);
  if (!ADS.em && !ADS.carregando) setTimeout(() => carregarAds(), 0);
  const bar = adsBarra();
  // ---- LEADS: o botão "ver todos" fica NO TOPO da lista, nunca no fundo ----
  if (ADS.aba === 'leads'){
    if (ADS.leads == null) return gadCaixa('Campanhas', bar + `<div class="nota">Buscando os leads…</div>`);
    const ls = ADS.leads, novos = ls.filter(l => l.status === 'novo').length;
    return gadCaixa('Campanhas', bar + `<div style="display:flex;align-items:center;gap:8px;margin:0 0 4px">
        <span class="nota" style="margin:0;flex:1">${ls.length ? `${ls.length} recentes${novos ? ' · <b>' + novos + ' novo' + (novos > 1 ? 's' : '') + '</b>' : ''}` : ''}</span>
        <button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="abrirLeads()">Ver todos</button></div>
      ${ls.slice(0, 6).map(adsLinhaLead).join('') || '<div class="nota" style="margin:6px 0 0">Nenhum lead ainda. Eles chegam aqui na hora em que alguém preenche o formulário.</div>'}`);
  }
  // ---- CAMPANHAS ----
  const per = `<div class="ads-per">${ADS_PERIODOS.map(([k,n]) => `<button class="${ADS.periodo===k?'on':''}" onclick="adsPeriodo('${k}')">${n}</button>`).join('')}</div>`;
  if (!ADS.dados && !ADS.erro) return gadCaixa('Campanhas', bar + per + `<div class="nota">Buscando na Meta…</div>`);
  if (ADS.erro && !ADS.dados) return gadCaixa('Campanhas', bar + per + `<div class="nota" style="line-height:1.5">${esc(ADS.erro)}</div><div style="margin-top:8px"><button class="btn" style="min-height:34px;padding:6px 12px;font-size:11.5px" onclick="conectarMeta()">Conectar a Meta</button></div>`);
  const contas = ADS.dados.contas || [];
  if (!contas.length) return gadCaixa('Campanhas', bar + per + `<div class="nota" style="line-height:1.5">Nenhuma conta de anúncio conectada ainda. Conecte a Meta e aceite os anúncios.</div><div style="margin-top:8px"><button class="btn" style="min-height:34px;padding:6px 12px;font-size:11.5px" onclick="conectarMeta()">Conectar a Meta</button></div>`);
  const ok = contas.filter(c => !c.erro);
  const gasto = ok.reduce((a, c) => a + (c.gasto || 0), 0), leads = ok.reduce((a, c) => a + (c.leads || 0), 0);
  const moeda = (ok[0] && ok[0].moeda) || 'BRL';
  const linhas = contas.slice(0, 8).map(c => `<button class="ads-linha" style="gap:9px" onclick="abrirCampanhas('${esc(c.conta)}')">
      <span style="flex:0 0 18px;display:grid;place-items:center;opacity:.65">${adsSvg(ICO_MEGA, 16)}</span>${logoCliente(c.cliente || '', 34)}
      <div class="c"><div class="n">${esc(c.cliente || c.nome || c.conta)}</div>
        <div class="d">${c.erro ? esc(c.erro) : `${(c.leads||0)} lead${c.leads===1?'':'s'}${c.cpl!=null ? ' · CPL ' + brl(c.cpl, c.moeda) : ''}`}</div></div>
      ${c.erro ? '' : `<div class="v">${brl(c.gasto, c.moeda)}<small>investido</small></div>`}
    </button>`).join('');
  const semCliente = contas.filter(c => !c.client_id).length;
  return gadCaixa('Campanhas', bar + per + `
    <div style="display:flex;align-items:center;gap:8px;margin:0 0 6px"><span class="nota" style="margin:0;flex:1">${contas.length} conta${contas.length===1?'':'s'} conectada${contas.length===1?'':'s'}</span>
      <button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="abrirTodasCampanhas()">Ver todas</button></div>
    <div class="ads-tot"><div><small>Investido</small><b>${brl(gasto, moeda)}</b></div>
      <div><small>Leads</small><b>${leads}</b></div>
      <div><small>CPL médio</small><b>${leads ? brl(gasto / leads, moeda) : '—'}</b></div></div>
    ${perfil?.role === 'admin' ? `<button class="ads-linha" onclick="abrirVinculoAds()"><div class="c"><div class="d">${semCliente ? semCliente + ' conta' + (semCliente>1?'s':'') + ' sem cliente · ' : ''}Gerenciar contas de anúncio</div></div></button>` : ''}
    ${linhas}`);
}
// PRODUTO da campanha: cada campanha pode ser de um produto do cliente (ex.: Nova Oliveira). Os leads dela herdam o produto.
async function adsCarregaProdutos(){
  try {
    const [m, p] = await Promise.all([ sbR.from('meta_campaign_products').select('campaign_id,product_id'), sbR.from('products').select('id,name,client_id').order('name') ]);
    ADS.prodMap = {}; (m.data || []).forEach(x => { ADS.prodMap[x.campaign_id] = x.product_id; });
    ADS.prods = p.data || []; ADS.prodOk = !m.error;
  } catch(e){ ADS.prodMap = {}; ADS.prods = []; ADS.prodOk = false; }
}
async function adsSetProduto(conta, campId, productId){
  const camp = ((ADS.camps || {})[conta] || []).find(x => x.id === campId) || {};
  const c0 = (ADS.dados?.contas || []).find(x => x.conta === conta) || {};
  const { error } = await sbR.from('meta_campaign_products').upsert({ campaign_id: campId, conta, campaign_name: camp.nome || null,
    client_id: c0.client_id || null, product_id: productId || null, atualizado_em: new Date().toISOString() }, { onConflict: 'campaign_id' });
  if (error){ toast(/meta_campaign_products|relation|schema/i.test(error.message) ? 'Falta rodar a migration v156 (produto na campanha) no Supabase.' : 'Não salvou: ' + error.message); return; }
  (ADS.prodMap = ADS.prodMap || {})[campId] = productId || null;
  toast(productId ? 'Campanha ligada ao produto. Os leads dela seguem esse produto.' : 'Campanha sem produto.');
  ADS.leads = null; ADS.em = 0;
}
// DESTINO DO ANÚNCIO (fila única): peça aprovada do tipo Anúncio entra no conjunto escolhido, ATIVA, na data da peça
async function adsDestinoAbrir(conta, campId){
  const box = document.getElementById('destBox'); if (!box) return;
  const c0 = (ADS.dados?.contas || []).find(x => x.conta === conta) || {}, cli = c0.client_id, prodId = (ADS.prodMap || {})[campId] || null;
  if (!cli){ box.innerHTML = '<div class="nota">Vincule esta conta de anúncio a um cliente primeiro.</div>'; return; }
  box.innerHTML = '<div class="nota">Buscando conjuntos, formulários e o destino atual…</div>';
  try {
    const [cj, fm, dl] = await Promise.all([ adsFala({ acao:'conjuntos', conta, campanha:campId }), adsFala({ acao:'formularios', client_id:cli }).catch(e => ({ formularios:[], erro:e.message })), adsFala({ acao:'destino_ler', client_id:cli }) ]);
    const at = (dl.destinos || []).find(d => (d.product_id || null) === prodId) || {};
    const campo = 'width:100%;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font-size:13px;margin:4px 0 8px';
    const opt = (v, t, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(t)}</option>`;
    box.innerHTML = `<div class="nota" style="margin:0 0 4px">As peças aprovadas do tipo <b>Anúncio</b> de ${esc(c0.cliente || 'este cliente')}${prodId ? ' › ' + esc(adsNomeProd(prodId)) : ''} entram neste conjunto, <b>ativas</b>, na data da peça.</div>
      <select id="dsConj" style="${campo}">${(cj.conjuntos || []).map(x => opt(x.id, x.nome + (x.status ? ' · ' + String(x.status).toLowerCase() : ''), x.id === at.adset_id)).join('') || opt('', 'Nenhum conjunto nesta campanha')}</select>
      <select id="dsForm" style="${campo}">${opt('', 'Sem formulário (o clique leva ao link)', !at.lead_form_id)}${(fm.formularios || []).map(x => opt(x.id, 'Formulário: ' + x.nome, x.id === at.lead_form_id)).join('')}</select>
      ${fm.erro ? `<div class="nota" style="margin:-4px 0 6px">Formulários: ${esc(fm.erro)}</div>` : ''}
      <input id="dsLink" placeholder="Link de destino (site, landing page)" value="${esc(at.link || '')}" style="${campo}">
      <select id="dsCta" style="${campo}">${[['LEARN_MORE','Saiba mais'],['SIGN_UP','Cadastre-se'],['CONTACT_US','Fale conosco'],['GET_QUOTE','Solicitar orçamento']].map(([v,t]) => opt(v, 'Botão: ' + t, (at.cta || 'LEARN_MORE') === v)).join('')}</select>
      <button class="btn cheio" onclick="adsDestinoSalvar('${esc(conta)}','${esc(campId)}')">Salvar destino</button>
      ${at.adset_id ? '<div class="nota" style="margin:6px 0 0">✓ Destino já configurado.</div>' : ''}`;
  } catch(e){ box.innerHTML = `<div class="nota">${esc(e.message)}</div>`; }
}
async function adsDestinoSalvar(conta, campId){
  const c0 = (ADS.dados?.contas || []).find(x => x.conta === conta) || {}, v = id => (document.getElementById(id) || {}).value || '';
  if (!v('dsConj')){ toast('Escolha o conjunto de anúncios.'); return; }
  if (!v('dsForm') && !v('dsLink').trim()){ toast('Sem formulário, o anúncio precisa de um link de destino.'); return; }
  try {
    await adsFala({ acao:'destino_gravar', client_id:c0.client_id, product_id:(ADS.prodMap || {})[campId] || null, conta, campaign_id:campId,
      adset_id:v('dsConj'), lead_form_id:v('dsForm') || null, link:v('dsLink').trim(), cta:v('dsCta') });
    toast('Destino salvo. Anúncio aprovado entra sozinho, ativo, na data dele.');
    adsDestinoAbrir(conta, campId);
  } catch(e){ toast('Não salvou: ' + e.message); }
}
function metSel(){ try { const v = JSON.parse(localStorage.getItem('pd_met_sel' + (KIT === 'camp' ? '' : '_' + KIT)) || 'null'); if (Array.isArray(v) && v.length) { const ok = v.filter(x => MET.some(m => m[0] === x)); if (ok.length) return ok; } } catch(e){} return PAD_KIT[KIT].slice(); }
function metSalva(v){ try { localStorage.setItem('pd_met_sel' + (KIT === 'camp' ? '' : '_' + KIT), JSON.stringify(v)); } catch(e){} }
function metChips(){ const s = metSel();
  return MET.map(m => `<button class="cp-chip ${s.includes(m[0])?'on':''}" data-c="${m[0]}" onclick="metToggle('${m[0]}')">${m[1]}</button>`).join(''); }
// sincroniza os quadradinhos: o que foi marcado entra com animação, o que foi desmarcado sai
function metSync(el, o){
  if (!el || !o) return; const sel = metSel(), ordem = MET.map(m => m[0]);
  [...el.children].forEach(c => { if (!sel.includes(c.dataset.m) && !c.classList.contains('sai')){ c.classList.add('sai'); setTimeout(() => c.remove(), 260); } });
  sel.forEach(id => { if (el.querySelector(`[data-m="${id}"]:not(.sai)`)) return;
    const m = MET.find(x => x[0] === id), t = document.createElement('div'); t.innerHTML = metCard(m, o); const n = t.firstChild; n.classList.add('entra');
    const dep = ordem.slice(ordem.indexOf(id) + 1).map(x => el.querySelector(`[data-m="${x}"]:not(.sai)`)).find(Boolean);
    el.insertBefore(n, dep || null); });
}
function metPinta(){ metSync(document.getElementById('cpKpis'), CP.camp); metSync(document.getElementById('cpKpisConta'), CP.tot); metSync(document.getElementById('cpKpisTodas'), CP.todas); }
function metToggle(id){ let s = metSel().slice(); s = s.includes(id) ? s.filter(x => x !== id) : [...s, id]; if (!s.length) s = ['gasto'];
  metSalva(MET.map(m => m[0]).filter(x => s.includes(x)));
  document.querySelectorAll('#cpSel .cp-chip').forEach(c => c.classList.toggle('on', metSel().includes(c.dataset.c))); metPinta(); }
function cpAbreSel(){ const c = document.getElementById('cpSel'); if (!c) return; c.style.display = c.style.display === 'flex' ? 'none' : 'flex'; c.innerHTML = metChips(); }
function cpCard(x, conta){
  const [st, on] = STAN(x.status), pn = (ADS.prodMap||{})[x.id] ? adsNomeProd(ADS.prodMap[x.id]) : '';
  return `<button class="cp-card" onclick="abrirCampanhaDetalhe('${esc(conta)}','${esc(x.id)}')">
    <div class="t"><span class="cp-dot ${on}"></span><div class="n">${esc(x.nome)}</div><span class="cp-chip">${esc(st)}</span></div>
    ${pn ? `<div style="margin-top:7px"><span class="cp-chip on">${esc(pn)}</span></div>` : ''}
    <div class="m"><div><small>Investido</small><b>${brl(x.gasto,x.moeda)}</b></div><div><small>Leads</small><b>${nf(x.leads)}</b></div><div><small>CPL</small><b>${x.cpl!=null?brl(x.cpl,x.moeda):'—'}</b></div></div>
    <div class="s">${nf(x.alcance)} alcance · ${nf(x.cliques)} cliques${x.orcamento_dia?' · '+brl(x.orcamento_dia,x.moeda)+'/dia':''}</div></button>`;
}
function cpPeriodoPills(fn, atual){ atual = atual || ADS.periodo; return `<div class="ads-per" style="margin:0 0 6px">${ADS_PERIODOS.map(([k,n]) => `<button class="${atual===k?'on':''}" onclick="${fn}('${k}')">${n}</button>`).join('')}</div>`; }
// ao trocar o período o resumo some; as telas esperam ele voltar antes de montar (senão a lista de contas fica vazia)
async function adsGarante(){ if (ADS.dados) return; while (ADS.carregando) await new Promise(r => setTimeout(r, 150)); if (!ADS.dados) await carregarAds(true); }
async function cpPeriodoConta(p){ ADS.periodo = p; ADS.dados = null; ADS.em = 0; await adsGarante(); abrirCampanhas(CP.conta); }
async function cpPeriodoTodas(p){ ADS.periodo = p; ADS.dados = null; ADS.em = 0; await adsGarante(); abrirTodasCampanhas(); }
async function abrirCampanhas(conta){
  setKit('camp'); CP.conta = conta;
  const c = (ADS.dados?.contas || []).find(x => x.conta === conta) || {};
  abrirJanela(`<div class="caixa invertida cp" style="padding:16px 18px 18px" id="cxCamp">
    <div class="cp-top">${voltaBtn('Campanhas', 'abrirTodasCampanhas()')}<span style="flex:1"></span><button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div class="cp-top" style="margin-top:10px">${logoCliente(c.cliente || '', 36)}<h3 style="margin:0;flex:1;font-size:22px;font-weight:400;line-height:1.15">${esc(c.cliente || c.nome || conta)}</h3>
      <button class="btn cheio cp-b" onclick="abrirCampBI({conta:'${esc(conta)}'})">Gerar relatório comentado</button><button class="btn cp-b" onclick="iaCampAbrir('${esc(conta)}','')">${iaAv('sumi', 20)}<span style="margin-left:6px">Perguntar ao Sumi</span></button></div>
    ${abasAds('campanhas')}<div style="margin:12px 0 0">${cpPeriodoPills('cpPeriodoConta')}</div>
    <div id="campCorpo" class="nota">Buscando na Meta…</div></div>`, true);
  try {
    const [j] = await Promise.all([ adsFala({ acao:'campanhas', conta, periodo: ADS.periodo }), adsCarregaProdutos() ]);
    const C = document.getElementById('campCorpo'); if (!C) return;
    C.className = '';
    ADS.camps = ADS.camps || {}; ADS.camps[conta] = j.campanhas || [];
    CP.tot = somaO(j.campanhas || []);
    const pm = ADS.prodMap || {}, grupos = {};
    (j.campanhas || []).forEach(x => { const k = pm[x.id] ? adsNomeProd(pm[x.id]) : ''; const g = grupos[k] = grupos[k] || { gasto:0, leads:0, n:0, moeda:x.moeda }; g.gasto += x.gasto || 0; g.leads += x.leads || 0; g.n++; });
    const nomesG = Object.keys(grupos).filter(k => k);
    const resumoProd = nomesG.length ? `<div class="ads-sec">Por produto</div>` + nomesG.concat(grupos[''] ? [''] : []).map(k => { const g = grupos[k];
      return `<div class="cp-prod"><div class="c"><b>${esc(k || 'Sem produto')}</b><span>${g.n} campanha${g.n===1?'':'s'} · ${g.leads} lead${g.leads===1?'':'s'}${g.leads ? ' · CPL ' + brl(g.gasto / g.leads, g.moeda) : ''}</span></div><div class="v">${brl(g.gasto, g.moeda)}</div></div>`; }).join('') : '';
    C.innerHTML = `<div class="cp-kpis" id="cpKpisConta">${metCards(CP.tot)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 4px"><button class="btn cp-b" style="margin-left:auto" onclick="cpAbreSel()">Escolher informações</button><button class="btn cp-b" onclick="cpPublico('${esc(conta)}','')">Ver o público</button></div>
      <div id="cpSel" class="cp-sel"></div><div id="cpPub"></div>${resumoProd}
      <div class="ads-sec">${(j.campanhas||[]).length} campanha${(j.campanhas||[]).length===1?'':'s'}</div>`
      + ((j.campanhas || []).map(x => cpCard(x, conta)).join('') || '<div class="nota">Nenhuma campanha com entrega nesse período.</div>');
  } catch(e){ const C = document.getElementById('campCorpo'); if (C) C.textContent = e.message; }
}
// Todas as campanhas: filtro por cliente e produto (igual aos Leads) — vale para a tela e para o PDF
function cpTodasFiltradas(){
  return (CP.lista || []).filter(t => (!CP.fcli || t.c.client_id === CP.fcli || (!t.c.client_id && (t.c.cliente || t.c.nome) === CP.fcli))
    && (!CP.fprod || (CP.fprod === '_sem' ? !(ADS.prodMap || {})[t.x.id] : (ADS.prodMap || {})[t.x.id] === CP.fprod)));
}
function cpTodasCliente(v){ CP.fcli = v; CP.fprod = ''; cpTodasPinta(); }
function cpTodasProduto(v){ CP.fprod = v; cpTodasPinta(); }
function cpTodasPinta(){
  const F = document.getElementById('cpFiltrosTodas'), C = document.getElementById('cpTodasCorpo'); if (!C) return;
  const campo = 'padding:9px 10px;border-radius:10px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font-size:13px;min-width:0;flex:1 1 150px';
  const cli = {}; (CP.lista || []).forEach(t => { const k = t.c.client_id || (t.c.cliente || t.c.nome || t.c.conta); cli[k] = t.c.cliente || t.c.nome || t.c.conta; });
  const prods = CP.fcli ? (ADS.prods || []).filter(p => p.client_id === CP.fcli) : [];
  F.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 4px">
    <select style="${campo}" aria-label="Cliente" onchange="cpTodasCliente(this.value)"><option value="">todos os clientes</option>${Object.keys(cli).sort((a,b) => cli[a].localeCompare(cli[b])).map(k => `<option value="${esc(k)}" ${k === CP.fcli ? 'selected' : ''}>${esc(cli[k])}</option>`).join('')}</select>
    ${prods.length ? `<select style="${campo}" aria-label="Produto" onchange="cpTodasProduto(this.value)"><option value="">todos os produtos</option>${prods.map(p => `<option value="${esc(p.id)}" ${p.id === CP.fprod ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="_sem" ${CP.fprod === '_sem' ? 'selected' : ''}>sem produto</option></select>` : ''}</div>`;
  const todas = cpTodasFiltradas(), tot = CP.todas = somaO(todas.map(t => t.x));
  const porCli = {}; todas.forEach(t => { const k = t.c.cliente || t.c.nome || t.c.conta; (porCli[k] = porCli[k] || []).push(t); });
  C.innerHTML = `<div class="cp-kpis" id="cpKpisTodas">${metCards(tot)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn cp-b" style="margin-left:auto" onclick="cpAbreSel();">Escolher informações</button></div><div id="cpSel" class="cp-sel"></div>
    ${Object.keys(porCli).sort((a,b) => somaO(porCli[b].map(t=>t.x)).gasto - somaO(porCli[a].map(t=>t.x)).gasto).map(k => `<div class="ads-sec">${esc(k)} · ${brl(somaO(porCli[k].map(t=>t.x)).gasto, tot.moeda)}</div>${porCli[k].map(t => cpCard(t.x, t.c.conta)).join('')}`).join('') || '<div class="nota">Nenhuma campanha com esse filtro nesse período.</div>'}`;
}
async function abrirTodasCampanhas(){
  setKit('camp');
  const contas0 = (ADS.dados?.contas || []).filter(c => !c.erro);
  abrirJanela(`<div class="caixa invertida cp" style="padding:20px 18px 18px">
    <div class="cp-top"><h3 style="margin:0;flex:1;font-size:22px;font-weight:400">Todas as campanhas</h3><button class="btn cp-b" onclick="abrirCompararCampanhas()">Estratégia IA</button><button class="btn cheio cp-b" onclick="abrirCampBI({cid:CP.fcli||'',pid:CP.fprod||''})">Gerar relatório comentado</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    ${abasAds('campanhas')}<div style="margin:12px 0 0">${cpPeriodoPills('cpPeriodoTodas')}</div><div id="todasCorpo" class="nota">Buscando as campanhas${contas0.length ? ' de ' + contas0.length + ' conta' + (contas0.length===1?'':'s') : ''}…</div></div>`, true);
  try {
    await adsGarante();
    const contas = (ADS.dados?.contas || []).filter(c => !c.erro);
    await adsCarregaProdutos();
    const res = await Promise.all(contas.map(c => adsFala({ acao:'campanhas', conta:c.conta, periodo:ADS.periodo }).then(j => ({ c, j })).catch(e => ({ c, erro:e.message }))));
    const T = document.getElementById('todasCorpo'); if (!T) return; T.className = '';
    ADS.camps = ADS.camps || {}; const todas = [];
    res.forEach(r => { if (r.j){ ADS.camps[r.c.conta] = r.j.campanhas || []; (r.j.campanhas||[]).forEach(x => todas.push({ x, c:r.c })); } });
    CP.lista = todas; CP.fcli = CP.fcli || ''; CP.fprod = CP.fprod || '';
    const falhas = res.filter(r => r.erro);
    T.innerHTML = `<div id="cpFiltrosTodas"></div><div id="cpTodasCorpo"></div>
      ${falhas.length ? `<div class="nota" style="margin-top:10px">${falhas.length} conta${falhas.length>1?'s':''} não respond${falhas.length>1?'eram':'eu'}: ${esc(falhas.map(f => (f.c.nome||f.c.conta) + ' (' + f.erro + ')').join(' · '))}</div>` : ''}`;
    cpTodasPinta();
  } catch(e){ const T = document.getElementById('todasCorpo'); if (T) T.textContent = e.message; }
}
// ---- a campanha por dentro ----
async function abrirCampanhaDetalhe(conta, id){
  setKit('camp');
  const conta0 = (ADS.dados?.contas||[]).find(x=>x.conta===conta) || {};
  const camp = ((ADS.camps||{})[conta]||[]).find(x=>x.id===id) || {};
  Object.assign(CP, { conta, id, camp, ads:[], perfil:null });
  const per = (ADS_PERIODOS.find(p=>p[0]===ADS.periodo)||[,''])[1], eq = perfil?.role === 'admin' || perfil?.role === 'team';
  abrirJanela(`<div class="caixa invertida cp" style="padding:16px 18px 18px" id="cxCampDet">
    <div class="cp-top">${voltaBtn(conta0.cliente || conta0.nome || 'Campanhas', `abrirCampanhas('${esc(conta)}')`)}<span style="flex:1"></span><button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <h3 style="margin:10px 0 0;font-size:20px;font-weight:400;line-height:1.2">${esc(camp.nome||'Campanha')}</h3>
    <div class="nota" style="margin:4px 0 8px">${esc(conta0.cliente||conta0.nome||'')}${(ADS.prodMap||{})[id] ? ' · ' + esc(adsNomeProd(ADS.prodMap[id])) : ''}</div>
    ${cpPeriodoPills('cpDetPeriodo').replace(/cpDetPeriodo\('/g, `cpDetPeriodo('${esc(conta)}','${esc(id)}','`)}
    <div style="display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:-1px;z-index:3;padding:2px 0 8px">
      <button class="btn cheio cp-b" id="btPdfCamp" onclick="abrirCampBI({conta:'${esc(conta)}',camp:'${esc(id)}'})">Gerar relatório comentado</button>
      <button class="btn cp-b" onclick="iaCampAbrir('${esc(conta)}','${esc(id)}')">${iaAv('sumi', 20)}<span style="margin-left:6px">Perguntar ao Sumi</span></button>
      <button class="btn cp-b" style="margin-left:auto" onclick="cpAbreSel()">Escolher informações</button>
      ${eq && conta0.client_id ? `<button class="btn cp-b" onclick="const c=document.getElementById('cpCfg');c.style.display=c.style.display==='flex'?'none':'flex'">Configuração</button>` : ''}</div>
    <div id="cpSel" class="cp-sel"></div>
    ${eq && conta0.client_id ? `<div id="cpCfg" class="cp-sel" style="display:none;flex-direction:column;align-items:stretch;padding:12px;border:.5px solid var(--linha);border-radius:14px">
      ${ADS.prodOk ? (() => { const pr = (ADS.prods || []).filter(x => x.client_id === conta0.client_id);
        return `<div class="nota" style="margin:0 0 4px">Produto desta campanha</div><select class="cp-sel1" onchange="adsSetProduto('${esc(conta)}','${esc(id)}',this.value)">
          <option value="">Sem produto (cliente todo)</option>${pr.map(x => `<option value="${esc(x.id)}"${(ADS.prodMap||{})[id]===x.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`; })() : ''}
      <div id="destBox" style="margin-top:10px"><button class="btn cp-b" onclick="adsDestinoAbrir('${esc(conta)}','${esc(id)}')">Onde os anúncios aprovados entram</button></div></div>` : ''}
    <div class="cp-kpis" id="cpKpis">${metCards(camp)}</div>
    <div id="anunVer"></div>
    <div class="ads-sec">Criativos</div>
    <div id="anunCorpo" class="nota">Buscando os anúncios na Meta…</div>
    <div class="ads-sec">Público</div>
    <div id="cpPub"><button class="btn cp-b" onclick="cpPublico('${esc(conta)}','${esc(id)}')">Ver o público desta campanha</button></div>
  </div>`, true);
  try {
    const j = await adsFala({ acao:'anuncios', conta, campanha:id, periodo:ADS.periodo });
    CP.ads = j.anuncios || []; ADS.anuncios = ADS.anuncios || {}; ADS.anuncios[id] = CP.ads;
    const C = document.getElementById('anunCorpo'); if (!C) return;
    C.className = '';
    C.innerHTML = CP.ads.map((a,i) => {
      const [st,on] = STAN(a.status), m = a.miniatura || a.imagem;
      return `<button class="cp-anun" id="an${i}" onclick="anunAbrir(${i})">
        <div class="th">${m ? `<img src="${esc(m)}" referrerpolicy="no-referrer" alt="" loading="lazy">` : ''}${a.tipo==='video' ? '<span class="vd">▶</span>' : ''}</div>
        <div class="tx"><div class="n">${esc(a.nome)}<span class="cp-chip" style="margin-left:6px">${esc(st)}</span></div>
          ${a.titulo||a.texto ? `<div class="d">${esc(String(a.titulo||a.texto).slice(0,100))}</div>` : ''}
          <div class="mm"><span><b>${brl(a.gasto,a.moeda)}</b> invest.</span><span><b>${nf(a.leads)}</b> leads</span><span><b>${a.cpl!=null?brl(a.cpl,a.moeda):'—'}</b> CPL</span><span><b>${nf(a.cliques)}</b> cliques</span></div></div></button>`; }).join('')
      || '<div class="nota">Nenhum anúncio com entrega nesse período.</div>';
    const bt = document.getElementById('btPdfCamp'); if (bt) bt.disabled = false;
  } catch(e){ const C = document.getElementById('anunCorpo'); if (C) C.textContent = e.message;
    const bt = document.getElementById('btPdfCamp'); if (bt) bt.disabled = false; }
}
async function cpDetPeriodo(conta, id, p){
  ADS.periodo = p; ADS.dados = null; ADS.em = 0; carregarAds(true);
  abrirJanela(`<div class="caixa invertida cp" style="padding:20px 18px"><div class="nota">Lendo a campanha na Meta…</div></div>`, true);
  try { const j = await adsFala({ acao:'campanhas', conta, periodo:p }); (ADS.camps = ADS.camps || {})[conta] = j.campanhas || []; } catch(e){}
  if (!ADS.dados) try { ADS.dados = await adsFala({ acao:'resumo', periodo:p }); } catch(e){}
  abrirCampanhaDetalhe(conta, id);
}
function anunAbrir(i){
  const a = CP.ads[i], V = document.getElementById('anunVer'); if (!a || !V) return;
  document.querySelectorAll('.cp-anun').forEach(x => x.classList.remove('on')); document.getElementById('an' + i)?.classList.add('on');
  const m = a.imagem || a.miniatura, [st] = STAN(a.status);
  V.innerHTML = `<div class="cp-ver"><button class="acao-cab cp-x" style="color:var(--branco)" onclick="anunFecha()" aria-label="Fechar criativo">✕</button>
    <div class="vimg">${m ? `<img src="${esc(m)}" referrerpolicy="no-referrer" alt="">` : '<div class="nota">Sem imagem disponível.</div>'}${a.tipo==='video' ? '<span class="vd">▶ vídeo</span>' : ''}</div>
    <div class="n" style="font-size:15px;margin:10px 0 2px">${esc(a.nome)} <span class="cp-chip">${esc(st)}</span></div>
    ${a.titulo ? `<div style="font-weight:500;margin:4px 0">${esc(a.titulo)}</div>` : ''}${a.texto ? `<div class="d" style="white-space:pre-wrap;line-height:1.5;margin:0 0 8px">${esc(a.texto)}</div>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn cheio cp-b" onclick="pdfAnuncio(${i})">PDF deste anúncio</button><button class="btn cp-b" data-ajuda="ia_tumi" onclick="alvoAnuncio(${i})">${iaAv('tumi', 18)}<span style="margin-left:6px">Comparar com o mercado</span></button>${a.link ? `<a class="btn cp-b" style="text-decoration:none;display:inline-block" href="${esc(a.link)}" target="_blank" rel="noopener">Abrir a prévia na Meta</a>` : ''}</div>
    <div class="cp-kpis" style="margin:8px 0 6px">${metCards(a)}</div>
  </div>`;
  V.scrollIntoView({ behavior:'smooth', block:'nearest' });
}
function anunFecha(){ const V = document.getElementById('anunVer'); if (V) V.innerHTML = ''; document.querySelectorAll('.cp-anun').forEach(x => x.classList.remove('on')); }
// ---- público: idade, gênero, região, horário, posicionamento, aparelho + chegada dos leads ----
function cpBarras(titulo, linhas){
  if (!linhas || linhas.erro) return `<div class="ads-sec">${titulo}</div><div class="nota">${esc((linhas||{}).erro || 'Sem dados.')}</div>`;
  if (!linhas.length) return '';
  const usaLeads = linhas.some(l => l.leads > 0), mx = Math.max(...linhas.map(l => usaLeads ? l.leads : l.gasto), 1);
  return `<div class="ads-sec">${titulo}</div>` + linhas.slice(0, 10).map(l => `<div class="cp-bar"><div class="r">${esc(l.rotulo.replace(/^male/i,'Homens').replace(/^female/i,'Mulheres').replace(/^unknown/i,'Não informado'))}</div>
    <div class="b"><i style="width:${Math.max(3, (usaLeads ? l.leads : l.gasto) / mx * 100)}%"></i></div>
    <div class="q">${usaLeads ? nf(l.leads) + ' lead' + (l.leads===1?'':'s') + ' · ' : ''}${brl(l.gasto,l.moeda)}${l.cpl!=null ? ' · CPL ' + brl(l.cpl,l.moeda) : ''}</div></div>`).join('');
}
async function cpPublico(conta, campId){
  const box = document.getElementById('cpPub'); if (!box) return;
  box.innerHTML = '<div class="nota">Lendo o público na Meta…</div>';
  try {
    const j = await adsFala({ acao:'perfil', conta, campanha:campId || undefined, periodo:ADS.periodo }); CP.perfil = j.perfil; const p = j.perfil, lh = p.leads_horario;
    const horas = lh ? lh.por_hora_sp : null, mxh = horas ? Math.max(...horas, 1) : 1;
    box.innerHTML = (lh && lh.total ? `<div class="ads-sec">Quando os leads chegam</div>
      <div class="nota" style="margin:0 0 6px"><b>${lh.total}</b> lead${lh.total===1?'':'s'} no período · <b>${lh.entre_meia_noite_e_6h}</b> entre meia-noite e 6h (Brasília)</div>
      <div class="cp-hrs">${horas.map((n,h) => `<div title="${h}h · ${n}"><i style="height:${Math.max(2, n/mxh*100)}%"></i><span>${h%6===0?h:''}</span></div>`).join('')}</div>` : '')
      + cpBarras('Idade e gênero', p.publico.idade_genero) + cpBarras('Regiões', p.publico.regiao) + cpBarras('Posicionamento', p.publico.posicionamento) + cpBarras('Aparelho', p.publico.aparelho)
      + `<div style="margin-top:10px"><button class="btn cp-b" onclick="iaCampAbrir('${esc(conta)}','${esc(campId||'')}')">Perguntar ao Sumi sobre este público</button></div>`;
  } catch(e){ box.innerHTML = `<div class="nota">${esc(e.message)}</div>`; }
}
