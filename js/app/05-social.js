// Pontodot · Social (funções). Saiu do index.html na divisão por assunto; edite aqui.
function socBarra(){
  const b = (id, ico, tit, fn) => { const on = SOC.aba === id;
    return `<button class="btn" title="${tit}" aria-label="${tit}" onclick="${fn}" style="min-height:52px;padding:6px 4px;display:grid;place-items:center;${on ? 'border-color:var(--verde,#1f8a55);box-shadow:0 0 0 1px var(--verde,#1f8a55) inset' : 'opacity:.7'}">${adsSvg(ico, 24)}</button>`; };
  return `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:0 0 10px">${b('fila', ICO_FILA, 'Fila', "socAba('fila')")}${b('desemp', ICO_BARRAS, 'Desempenho', "socAba('desemp')")}<button class="btn" data-ajuda="ia_muru" aria-label="Estratégia IA" onclick="abrirComparar()" style="min-height:52px;padding:6px 4px;display:grid;place-items:center;opacity:.9">${iaAv('muru', 30)}</button></div>`;
}
function socAba(a){ SOC.aba = a; if (a === 'desemp') carregarSoc(); try { render(); } catch(e){} }
function socRenderLeve(){ if (_socT) return; _socT = setTimeout(() => { _socT = 0; try { if (document.getElementById('todasCorpo')) socRepinta(); else { render(); socRepinta(); } } catch(e){} }, 450); }
   // uma pintura a cada 0,45 s, não uma por conta
async function carregarSoc(forcar, fresco){
  if (!window.REAL || SOC.carregando) return;
  if (!forcar && SOC.contas && Date.now() - SOC.em < 120e3 && socLista().length >= SOC.contas.length) return;
  SOC.carregando = true;
  try {
    let q = await sbR.from('social_accounts').select('id,platform,account_name,account_avatar_url,client_id,product_id,status').order('account_name');
    if (q.error) q = await sbR.from('social_accounts').select('id,platform,account_name,account_avatar_url,client_id,status').order('account_name');
    if (q.error) throw q.error;
    SOC.contas = (q.data || []).filter(c => c.status !== 'desconectada' && c.status !== 'inativa'); SOC.erro = '';
    if (!SOC.prods) { try { const p = await sbR.from('products').select('id,name,client_id'); SOC.prods = p.data || []; } catch(e){ SOC.prods = []; } }
    SOC.em = Date.now(); try { render(); } catch(e){}
    const fila = SOC.contas.slice(0, 30).filter(c => !(SOC.dados || {})[c.id]); let i = 0;
    const worker = async () => { while (i < fila.length){ const c = fila[i++];
      try { const j = await socFala({ acao:'conta', id:c.id, periodo:SOC.periodo, fresco: fresco ? 1 : 0 }); (SOC.dados = SOC.dados || {})[c.id] = j.conta; }
      catch(e){ (SOC.dados = SOC.dados || {})[c.id] = { id:c.id, nome:c.account_name, plataforma:c.platform, avatar:c.account_avatar_url, client_id:c.client_id, erro:e.message, avisos:[], top:[] }; }
      socRenderLeve(); } };
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  } catch(e){ SOC.erro = e.message || String(e); }
  SOC.carregando = false; try { if (!document.getElementById('todasCorpo')) render(); socRepinta(); } catch(e){}
}
async function socAtualizar(){
  if (SOC.carregando) { try { toast('Já estou consultando a Meta.'); } catch(e){} return; }
  const ids = (SOC.contas || []).filter(c => !SOC.cli || c.client_id === SOC.cli).map(c => c.id);
  SOC.dados = SOC.dados || {}; (ids.length ? ids : Object.keys(SOC.dados)).forEach(id => { delete SOC.dados[id]; });
  SOC.atualizando = true; SOC.atualizadoMsg = ''; try { render(); socRepinta(); } catch(e){}
  const t0 = Date.now(); await carregarSoc(true, true);
  const ls = (ids.length ? ids : Object.keys(SOC.dados)).map(id => SOC.dados[id]).filter(Boolean), erros = ls.filter(c => c.erro).length;
  const hh = new Date().toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' });
  SOC.atualizando = false;
  SOC.atualizadoMsg = SOC.erro ? 'Não consegui atualizar: ' + SOC.erro : (erros === ls.length && ls.length ? 'Não consegui consultar a Meta agora.' : 'Consultado de novo na Meta às ' + hh + ' · ' + (ls.length - erros) + ' conta' + (ls.length - erros === 1 ? '' : 's') + (erros ? ' · ' + erros + ' com erro' : '') + '. Se os números são iguais, é que não mudaram.');
  try { render(); socRepinta(); } catch(e){}
}
function socBotaoAtualizar(){
  return `<button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" ${SOC.atualizando ? 'disabled' : ''} onclick="socAtualizar()">${SOC.atualizando ? 'Atualizando…' : 'Atualizar'}</button>`;
}
function socNotaAtualizado(){ return SOC.atualizadoMsg ? `<div class="nota" id="socAtuMsg" style="margin:4px 0 0">${esc(SOC.atualizadoMsg)}</div>` : ''; }
function socSeletorCliente(fn){
  const ids = [...new Set((SOC.contas || []).map(c => c.client_id).filter(Boolean))];
  const ops = ids.map(id => ({ id, nome: (clientesReais.find(x => x.id === id) || {}).name || 'Cliente' })).sort((a, b) => a.nome.localeCompare(b.nome));
  return `<select class="cp-sel1" style="margin:10px 0 0" aria-label="Cliente" onchange="${fn}(this.value)"><option value="">Todos os clientes (geral)</option>${ops.map(o => `<option value="${esc(o.id)}"${SOC.cli === o.id ? ' selected' : ''}>${esc(o.nome)}</option>`).join('')}</select>`;
}
function socMudaCli(v){ SOC.cli = v; try { render(); } catch(e){} }
function socPeriodo(p){ SOC.periodo = p; SOC.dados = {}; carregarSoc(true); try { render(); } catch(e){} }
function cpPeriodoSoc(p){ SOC.periodo = p; SOC.dados = {}; abrirSocialTodas(); }
function socMudaCliJ(v){ SOC.cli = v; abrirSocialTodas(true); }
function socAvatar(c, t = 34){
  return `<span style="position:relative;display:block;width:${t}px;height:${t}px;flex:0 0 ${t}px">${logoCliente(socCli(c) || c.cliente || c.nome, t)}</span>`;
}
function htmlSocialDesemp(){
  const per = `<div class="ads-per">${ADS_PERIODOS.map(([k,n]) => `<button class="${SOC.periodo===k?'on':''}" onclick="socPeriodo('${k}')">${n}</button>`).join('')}</div>`;
  const bar = socBarra();
  if (!SOC.contas) { if (!SOC.carregando) setTimeout(() => carregarSoc(), 0); return gadCaixa('Social', bar + `<div class="nota">${esc(SOC.erro) || 'Buscando as redes…'}</div>`); }
  if (!SOC.contas.length) return gadCaixa('Social', bar + `<div class="nota">Nenhuma rede conectada ainda. Conecte em Redes sociais.</div>`);
  const ls = socFiltro(), tot = somaSoc(ls), todas = (SOC.contas || []).filter(c => !SOC.cli || c.client_id === SOC.cli);
  const porCli = {}; ls.forEach(c => { (porCli[c.client_id || '-'] = porCli[c.client_id || '-'] || []).push(c); });
  const linhas = Object.keys(porCli).slice(0, 6).map(k => { const cs = porCli[k], nome = socCli(cs[0]) || 'Sem cliente';
    return `<button class="ads-linha" style="gap:9px;align-items:flex-start" onclick="socAbreCliente('${esc(k === '-' ? '' : k)}')">${logoCliente(nome, 34)}
      <div class="c"><div class="n">${esc(nome)}</div><div class="rds">${cs.map(mini).join('')}</div></div></button>`; }).join('');
  return gadCaixa('Social', bar + socSeletorCliente('socMudaCli') + `<div style="height:8px"></div>` + per + `
    <div class="ads-tot"><div><small>Alcance</small><b>${nf(tot.alcance)}</b></div><div><small>Interações</small><b>${nf(tot.interacoes)}</b></div><div><small>Posts</small><b>${nf(tot.posts)}</b></div></div>
    <div style="display:flex;align-items:center;gap:8px;margin:8px 0 4px"><span class="nota" style="margin:0;flex:1">${SOC.cli ? '' : 'Geral · '}${todas.length} conta${todas.length===1?'':'s'}${ls.length < todas.length ? ' · lendo ' + (todas.length - ls.length) + '…' : ''}</span>
      ${socBotaoAtualizar()}
      <button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="abrirSocialBI(SOC.cli || '')">Relatório BI</button>
      <button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="abrirSocialTodas()">Ver todas</button></div>${socNotaAtualizado()}${linhas}`);
}
function socAbreCliente(id){ SOC.cli = id || ''; abrirSocialTodas(); }
function socCard(c){
  if (c.carregando) return `<div class="cp-card" style="opacity:.5;pointer-events:none"><div class="t">${socAvatar(c, 38)}<div class="n">${esc(c.nome || '')}</div>${netIco(c.plataforma, 16)}</div><div class="m"><div><small>Seguidores</small><b>—</b></div><div><small>Alcance</small><b>—</b></div><div><small>Interações</small><b>—</b></div></div><div class="s">lendo na Meta…</div></div>`;
  return `<button class="cp-card" onclick="abrirSocialConta('${esc(c.id)}')"><div class="t">${socAvatar(c, 38)}<div class="n">${esc(c.nome || '')}${socProd(c) ? `<span class="cp-chip" style="margin-left:6px">${esc(socProd(c))}</span>` : ''}</div>${netIco(c.plataforma, 20)}</div>
    ${c.erro ? `<div class="s" style="opacity:.8">${esc(c.erro)}</div>` : `<div class="m"><div><small>Seguidores</small><b>${c.seguidores != null ? nf(c.seguidores) : '—'}</b></div><div><small>Alcance</small><b>${c.alcance != null ? nf(c.alcance) : '—'}</b></div><div><small>Interações</small><b>${c.interacoes != null ? nf(c.interacoes) : '—'}</b></div></div>
    <div class="s">${nf(c.posts)} post${c.posts===1?'':'s'} no período · ${nf(c.curtidas)} curtidas · ${nf(c.comentarios)} comentários</div>`}</button>`;
}
function socRepinta(){ const T = document.getElementById('todasCorpo'); if (T && T.dataset.soc) socPinta(); }
function socPinta(){
  const T = document.getElementById('todasCorpo'); if (!T) return; const ls = socFiltro(), tot = CP.todas = somaSoc(ls), todas = (SOC.contas || []).filter(c => !SOC.cli || c.client_id === SOC.cli);
  const sel = document.getElementById('cpSel'), aberto = sel && sel.style.display === 'flex';
  // a lista nasce completa (contas ainda não lidas entram como "lendo…"): nada entra por cima nem muda de lugar enquanto a Meta responde
  const comp = (SOC.contas || []).filter(c => !SOC.cli || c.client_id === SOC.cli).map(c => (SOC.dados || {})[c.id] ? Object.assign({}, SOC.dados[c.id], { product_id: c.product_id || null }) : { id:c.id, nome:c.account_name, plataforma:c.platform, avatar:c.account_avatar_url, client_id:c.client_id, product_id:c.product_id || null, carregando:true });
  const por = {}; comp.forEach(c => { const k = socCli(c) || 'Sem cliente'; (por[k] = por[k] || []).push(c); });
  const rolo = T.closest('.j-caixa'), topo = rolo ? rolo.scrollTop : 0;
  T.className = ''; T.dataset.soc = '1';
  T.innerHTML = `<div class="cp-kpis" id="cpKpisTodas">${metCards(tot)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn cp-b" onclick="cpAbreSel()">Escolher informações</button><button class="btn cp-b" ${SOC.atualizando ? 'disabled' : ''} onclick="socAtualizar()">${SOC.atualizando ? 'Atualizando…' : 'Atualizar'}</button></div>${socNotaAtualizado()}<div id="cpSel" class="cp-sel" ${aberto ? 'style="display:flex"' : ''}>${aberto ? metChips() : ''}</div>
    ${Object.keys(por).sort().map(k => { const cs = por[k], prods = [...new Set(cs.map(socProd))].sort();
      return `<div class="ads-sec">${esc(k)}</div>` + prods.map(pn => `${pn || prods.length > 1 ? `<div class="nota" style="margin:6px 0 4px">${esc(pn || 'Empresa toda')}</div>` : ''}${cs.filter(c => socProd(c) === pn).map(socCard).join('')}`).join(''); }).join('') || '<div class="nota">Nenhuma conta.</div>'}
    ${ls.length < todas.length ? `<div class="nota" style="margin-top:8px">Lendo ${todas.length - ls.length} conta${todas.length - ls.length===1?'':'s'} na Meta… (períodos longos demoram mais)</div>` : ''}`;
  if (rolo) rolo.scrollTop = topo;
}
async function abrirSocialTodas(keep){
  setKit('soc'); SOC.aba = 'desemp';
  abrirJanela(`<div class="caixa invertida cp" style="padding:20px 18px 18px">
    <div class="cp-top"><h3 style="margin:0;flex:1;font-size:22px;font-weight:400">Social</h3><button class="btn cheio cp-b" onclick="abrirSocialBI(SOC.cli || '')">Relatório BI</button><button class="btn cp-b" onclick="abrirComparar()">Estratégia IA</button><button class="btn cp-b" onclick="pdfSocialTodas()">Gerar PDF</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    ${socAbas('desemp')}${socSeletorCliente('socMudaCliJ')}<div style="margin:10px 0 0">${cpPeriodoPills('cpPeriodoSoc', SOC.periodo)}</div><div id="todasCorpo" class="nota">Buscando as redes…</div></div>`, true);
  if (SOC.contas) socPinta();
  await carregarSoc(); socPinta();
}
function abrirSocialConta(id){
  setKit('soc'); const c = (SOC.dados || {})[id]; if (!c) return;
  Object.assign(CP, { camp:c, id, conta:id, ads:c.top || [] });
  abrirJanela(`<div class="caixa invertida cp" style="padding:16px 18px 18px">
    <div class="cp-top">${voltaBtn('Social', 'abrirSocialTodas()')}<span style="flex:1"></span><button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div class="cp-top" style="margin-top:10px">${socAvatar(c, 42)}<div style="flex:1;min-width:0"><h3 style="margin:0;font-size:20px;font-weight:400;line-height:1.2">${esc(c.nome || '')}</h3>
      <div class="nota" style="margin:2px 0 0;display:flex;gap:6px;align-items:center">${netIco(c.plataforma, 14)}${socCli(c) ? esc(socCli(c)) : ''}${socProd(c) ? ' › ' + esc(socProd(c)) : ''}</div></div></div>
    <div style="margin:12px 0 0">${cpPeriodoPills('socDetPeriodo', SOC.periodo).replace(/socDetPeriodo\('/g, `socDetPeriodo('${esc(id)}','`)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:-1px;z-index:3;padding:2px 0 8px">
      <button class="btn cheio cp-b" onclick="pdfSocialConta('${esc(id)}')">Gerar PDF</button>
      <button class="btn cp-b" onclick="iaSocAbrir('${esc(id)}')">${iaAv('muru', 20)}<span style="margin-left:6px">Perguntar à Muru</span></button>
      <button class="btn cp-b" onclick="cpAbreSel()">Escolher informações</button></div>
    <div id="cpSel" class="cp-sel"></div>
    ${c.erro ? `<div class="nota">${esc(c.erro)}</div>` : ''}
    <div class="cp-kpis" id="cpKpis">${metCards(c)}</div>
    ${(c.avisos || []).length ? `<div class="nota" style="margin:0 0 6px">A Meta não entregou: ${esc(c.avisos.join(' · '))}</div>` : ''}
    <div id="anunVer"></div>
    <div class="ads-sec">Melhores posts do período</div>
    ${(c.top || []).map((a, i) => `<button class="cp-anun" id="an${i}" onclick="socPostAbrir(${i})"><div class="th">${a.imagem ? `<img src="${esc(a.imagem)}" referrerpolicy="no-referrer" alt="" loading="lazy">` : ''}${/video|reel/.test(a.tipo||'') ? '<span class="vd">▶</span>' : ''}</div>
      <div class="tx"><div class="n">${esc(new Date(a.quando).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }))} · ${esc(a.tipo || 'post')}</div>${a.texto ? `<div class="d">${esc(String(a.texto).slice(0, 110))}</div>` : ''}
        <div class="mm"><span><b>${nf(a.curtidas)}</b> curtidas</span><span><b>${nf(a.comentarios)}</b> comentários</span>${a.compart ? `<span><b>${nf(a.compart)}</b> compart.</span>` : ''}</div></div></button>`).join('')
      || '<div class="nota">Nenhum post nesse período.</div>'}
  </div>`, true);
}
async function socDetPeriodo(id, p){
  SOC.periodo = p; const antigo = SOC.dados || {}; SOC.dados = {};
  abrirJanela(`<div class="caixa invertida cp" style="padding:20px 18px"><div class="nota">Lendo ${esc(((antigo[id] || {}).nome) || 'a conta')} na Meta…</div></div>`, true);
  try { const j = await socFala({ acao:'conta', id, periodo:p }); SOC.dados[id] = j.conta; } catch(e){ SOC.dados[id] = { ...(antigo[id] || {}), erro:e.message }; }
  abrirSocialConta(id);
}
function socPostAbrir(i){
  const a = (CP.ads || [])[i], V = document.getElementById('anunVer'); if (!a || !V) return;
  document.querySelectorAll('.cp-anun').forEach(x => x.classList.remove('on')); document.getElementById('an' + i)?.classList.add('on');
  V.innerHTML = `<div class="cp-ver"><button class="acao-cab cp-x" style="color:var(--branco)" onclick="anunFecha()" aria-label="Fechar post">✕</button>
    <div class="vimg">${a.imagem ? `<img src="${esc(a.imagem)}" referrerpolicy="no-referrer" alt="">` : '<div class="nota">Sem imagem disponível.</div>'}</div>
    <div class="n" style="font-size:15px;margin:10px 0 4px">${esc(new Date(a.quando).toLocaleDateString('pt-BR'))} · ${esc(a.tipo || 'post')}</div>
    ${a.texto ? `<div class="d" style="white-space:pre-wrap;line-height:1.5;margin:0 0 8px">${esc(a.texto)}</div>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn cheio cp-b" onclick="pdfPost(${i})">PDF deste post</button><button class="btn cp-b" data-ajuda="ia_tumi" onclick="alvoPost(${i})">${iaAv('tumi', 18)}<span style="margin-left:6px">Comparar com o mercado</span></button>${a.link ? `<a class="btn cp-b" style="text-decoration:none;display:inline-block" href="${esc(a.link)}" target="_blank" rel="noopener">Abrir o post</a>` : ''}</div>
    <div class="cp-kpis" style="margin:8px 0 6px"><div><small>Curtidas</small><b>${nf(a.curtidas)}</b></div><div><small>Comentários</small><b>${nf(a.comentarios)}</b></div>${a.compart ? `<div><small>Compart.</small><b>${nf(a.compart)}</b></div>` : ''}</div></div>`;
  V.scrollIntoView({ behavior:'smooth', block:'nearest' });
}
function pdfPost(i){
  const a = (CP.ads || [])[i], c = (SOC.dados || {})[CP.id] || {}; if (!a) return;
  pdfDoc('Post · ' + (c.nome || ''), `${esc(socNomeRede(c.plataforma))} · ${esc(new Date(a.quando).toLocaleDateString('pt-BR'))} · ${esc(a.tipo || 'post')}`, socCli(c),
    `<div class="row" style="border-top:0">${a.imagem ? `<img class="th" style="border-radius:14px;width:220px;height:220px;flex:0 0 220px" src="${esc(a.imagem)}" alt="">` : ''}<div class="c"><p style="white-space:pre-wrap;color:#15161A">${esc(a.texto || '')}</p>
    <div class="kk"><div class="k"><small>Curtidas</small><b>${nf(a.curtidas)}</b></div><div class="k"><small>Comentários</small><b>${nf(a.comentarios)}</b></div>${a.compart ? `<div class="k"><small>Compartilhamentos</small><b>${nf(a.compart)}</b></div>` : ''}</div></div></div>`);
}
function pdfAnuncio(i){
  const a = (CP.ads || [])[i], c0 = (ADS.dados?.contas || []).find(x => x.conta === CP.conta) || {}; if (!a) return;
  pdfDoc(a.nome || 'Anúncio', `${esc(c0.cliente || c0.nome || '')} · ${pdfPer()}`, c0.cliente || '',
    `<div class="row" style="border-top:0">${a.imagem || a.miniatura ? `<img class="th" style="border-radius:14px;width:220px;height:220px;flex:0 0 220px" src="${esc(a.imagem || a.miniatura)}" alt="">` : ''}<div class="c"><b class="n">${esc(a.titulo || '')}</b><p style="white-space:pre-wrap;color:#15161A">${esc(a.texto || '')}</p>${pdfKpis(a)}</div></div>`);
}
function pdfSocialConta(id){
  setKit('soc'); const c = (SOC.dados || {})[id] || {}, per = (ADS_PERIODOS.find(p => p[0] === SOC.periodo) || [,''])[1];
  pdfDoc(c.nome || 'Conta', `${esc(socNomeRede(c.plataforma))} · ${esc(socCli(c))} · ${esc(per)}`, socCli(c),
    `<h2>Resultado</h2>${pdfKpis(c)}<h2>Melhores posts</h2>` + ((c.top || []).map(a => `<div class="row">${a.imagem ? `<img class="th" src="${esc(a.imagem)}" alt="">` : '<div style="width:84px;flex:0 0 84px"></div>'}<div class="c"><b class="n">${esc(new Date(a.quando).toLocaleDateString('pt-BR'))} · ${esc(a.tipo || 'post')}</b><p>${esc(String(a.texto || '').slice(0, 220))}</p>
      <div class="kk"><div class="k"><small>Curtidas</small><b>${nf(a.curtidas)}</b></div><div class="k"><small>Comentários</small><b>${nf(a.comentarios)}</b></div></div></div></div>`).join('') || '<p>Sem posts no período.</p>'));
}
function pdfSocialTodas(){
  setKit('soc'); const ls = socFiltro(), per = (ADS_PERIODOS.find(p => p[0] === SOC.periodo) || [,''])[1], por = {};
  ls.forEach(c => { const k = socCli(c) || 'Sem cliente'; (por[k] = por[k] || []).push(c); });
  const um = SOC.cli ? (clientesReais.find(x => x.id === SOC.cli) || {}).name : '';
  pdfDoc('Social · desempenho', `${ls.length} contas · ${esc(per)}`, um || '', `<h2>Resultado ${um ? 'do cliente' : 'geral'}</h2>${pdfKpis(somaSoc(ls))}` +
    Object.keys(por).sort().map(k => `<h2>${esc(k)}</h2>` + por[k].map(c => `<div class="row"><div class="c"><b class="n">${esc(c.nome)}</b><span class="cp p">${esc(socNomeRede(c.plataforma))}</span>${socProd(c) ? `<span class="cp p">${esc(socProd(c))}</span>` : ''}${c.erro ? `<p>${esc(c.erro)}</p>` : pdfKpis(c)}</div></div>`).join('')).join(''));
}
function filaItens(tipo){
  const d = PUB.dados || {}, fim = new Date(); fim.setHours(23,59,59,999);
  const alvo = a => ({ k:'alvo', id:a.id, post:a.post_id, bn:a.scheduled_posts?.batch_name || '', cliente:a.cliente, plat:a.platform, lugar:a.placement, quando:a.quando, status:a.status, texto:a.scheduled_posts?.caption || '', arte:(a.scheduled_posts?.media_urls || [])[0] || null, erro:a.error_message, link:a.permalink || null, pid:a.platform_post_id || null });
  const peca = (x, velho) => ({ k:'peca', aid:x.id, set:x.set_id || '', cliente:x.cliente || '', produto:x.produto || '', lote:x.lote || '', plat:null, lugar:x.kind, quando:x.em, status:velho ? 'perdida' : 'sem data', texto:x.title || 'Sem título', arte:null });
  let L = [];
  if (tipo === 'fila') L = (d.todos || []).filter(a => a.status !== 'erro').sort((x, y) => x.quando - y.quando).map(alvo);
  else if (tipo === 'hoje') L = (d.todos || []).filter(a => a.status !== 'erro' && a.quando <= fim.getTime()).sort((x, y) => x.quando - y.quando).map(alvo);
  else if (tipo === 'publicados') L = (d.publicados || []).map(alvo);
  else if (tipo === 'erro') L = (d.todos || []).filter(a => a.status === 'erro').map(alvo);
  else if (tipo === 'fora') L = (d.foraLista || []).map(x => peca(x, false));
  else if (tipo === 'antigos') L = (d.antigosLista || []).map(x => peca(x, true)).concat((d.velhos || []).map(alvo));
  return L;
}
function filaCard(x){
  const st = { agendado:'agendado', publicando:'publicando', publicado:'publicado', erro:'erro', perdida:'não realizada' }[x.status] || x.status;
  const cor = x.status === 'erro' ? 'var(--rosa)' : x.status === 'publicado' ? 'var(--verde,#1f8a55)' : 'inherit';
  return `<div class="fc" onclick="this.classList.toggle('aberto')">
    <div class="th">${x.arte ? `<img src="${esc(x.arte)}" referrerpolicy="no-referrer" alt="" loading="lazy" onerror="this.remove()">` : `<span>${x.k === 'peca' ? esc(String(x.lugar || '').slice(0, 4)) : netIco(x.plat, 22)}</span>`}</div>
    <div class="tx"><div class="t">${x.aid && SOC.selOn ? `<input type="checkbox" class="fc-sel" aria-label="Selecionar" ${SOC.sel && SOC.sel.has(x.aid) ? 'checked' : ''} onclick="event.stopPropagation()" onchange="filaSel('${esc(x.aid)}',this.checked)" style="margin:0 8px 0 0;flex:none">` : ''}${x.cliente ? logoCliente(x.cliente, 20) : ''}<b>${esc(x.cliente || 'Peça aprovada')}</b>${x.plat ? netIco(x.plat, 15) : ''}${x.produto ? `<span class="cp-chip">${esc(x.produto)}</span>` : ''}${x.lugar ? `<span class="cp-chip">${esc(x.lugar)}</span>` : ''}</div>
      <div class="d clamp">${esc(x.texto || '(sem legenda)')}</div>
      <div class="f"><span>${x.k === 'peca' && !x.quando ? 'sem data de publicação' : (x.status === 'publicado' ? 'saiu ' : x.status === 'perdida' ? 'era para ' : '') + dtc(x.quando)}</span><span class="cp-chip" style="color:${cor}">${esc(st)}</span></div>
      ${x.status === 'perdida' ? '<div class="nota" style="margin:4px 0 0">Motivo: a data e a hora passaram sem que a peça entrasse na fila.</div>' : ''}
      <div class="full">${x.texto ? `<div style="white-space:pre-wrap;margin:6px 0 0">${esc(x.texto)}</div>` : ''}${x.erro ? `<div style="color:var(--rosa);margin-top:6px">✗ ${esc(x.erro)}</div>` : ''}${x.status === 'publicado' ? (x.link ? `<div style="margin-top:8px"><a class="btn" style="min-height:30px" href="${esc(x.link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Abrir o post na rede</a></div>` : `<div class="nota" style="margin-top:8px">A Meta confirmou a publicação${x.pid ? ' (código ' + esc(String(x.pid).slice(0, 24)) + ')' : ''}, mas não devolveu o endereço do post.${x.lugar === 'stories' ? ' Stories somem em 24 horas.' : ''}</div>`) : ''}</div></div></div>`;
}
// Reagendar em grade: uma linha por peça, com ritmo (dia sim/dia não, peças por dia, pular fim de semana)
async function gradeAgenda(tipo){
  let L = filaItens(tipo || 'fila').filter(x => x.k === 'alvo' && x.status === 'agendado' && x.id); if (SOC.cliF) L = L.filter(x => x.cliente === SOC.cliF);
  const por = {}; L.forEach(x => { const sto = /stor/i.test(x.lugar || ''), k = (x.post || x.id) + (sto ? '|s' : '|p'); (por[k] = por[k] || { sto, bn:x.bn, lote:'', ids:[], cliente:x.cliente, texto:x.texto, arte:x.arte, quando:x.quando, redes:[] }).ids.push(x.id); if (!por[k].redes.includes(x.plat)) por[k].redes.push(x.plat); });
  let it = Object.values(por);
  // o lote de verdade: peça (ap:<id>) -> item de aprovação -> conjunto de aprovação
  try { const ids = [...new Set(it.map(x => String(x.bn || '').replace('ap:', '')).filter(Boolean))];
    const { data: itens } = ids.length ? await sbR.from('approval_items').select('id,set_id,title').in('id', ids) : { data: [] };
    const sids = [...new Set((itens || []).map(i => i.set_id).filter(Boolean))];
    const { data: sets } = sids.length ? await sbR.from('approval_sets').select('id,title').in('id', sids) : { data: [] };
    const mi = Object.fromEntries((itens || []).map(i => [i.id, i])), ms = Object.fromEntries((sets || []).map(t => [t.id, t.title]));
    it.forEach(x => { const i = mi[String(x.bn || '').replace('ap:', '')] || {}; x.lote = i.set_id || ''; x.loteNome = ms[i.set_id] || ''; x.titulo = i.title || ''; }); } catch(e){}
  const nat = (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric:true });
  it.sort((a, b) => nat(a.lote, b.lote) || nat(a.titulo, b.titulo) || a.quando - b.quando); GRD.it = it;
  const loc = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
  const amanha = loc(new Date(Date.now() + 864e5)).slice(0, 10);
  abrirJanela(`<div class="caixa invertida cp" style="padding:16px 18px 18px">
    <div class="cp-top">${voltaBtn('Fila', "abrirListaPub('" + (tipo || 'fila') + "')")}<span style="flex:1"></span><button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <h3 style="margin:10px 0 0;font-size:22px;font-weight:400">Reagendar em grade</h3>
    <div class="nota" style="margin:4px 0 10px">${it.length} peça${it.length === 1 ? '' : 's'}${SOC.cliF ? ' de ' + esc(SOC.cliF) : ''}. Defina o ritmo, aplique, ajuste o que precisar e salve.</div>
    ${socRepHtml('repGrade')}
    <div style="display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:-1px;z-index:3;padding:2px 0 8px"><button class="btn cheio cp-b" onclick="gradeSalva()">Salvar datas</button><button class="btn cp-b" onclick="gradeRitmo()">Aplicar ritmo</button></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px">
      <label class="nota" style="margin:0">Tipo<br><select id="gd-tipo" class="cp-sel1" style="margin:0" onchange="gradeTipo()"><option value="">Tudo</option><option value="p">Postagens (feed, reels, carrossel)</option><option value="s">Stories</option></select></label>
      <label class="nota" style="margin:0">Começar em<br><input type="date" id="gd-ini" class="cp-sel1" value="${amanha}" style="margin:0"></label>
      <label class="nota" style="margin:0">Horário<br><input type="time" id="gd-hr" class="cp-sel1" value="10:00" style="margin:0"></label>
      <label class="nota" style="margin:0">A cada<br><select id="gd-int" class="cp-sel1" style="margin:0"><option value="1">todo dia</option><option value="2">dia sim, dia não</option><option value="3">a cada 3 dias</option><option value="7">a cada 7 dias</option></select></label>
      <label class="nota" style="margin:0">Peças por dia<br><input type="number" id="gd-pd" class="cp-sel1" value="1" min="1" max="10" style="margin:0;width:70px"></label>
      <label class="nota" style="margin:0 0 10px;display:flex;gap:5px;align-items:center"><input type="checkbox" id="gd-fds"> pular sáb e dom</label>
      <label class="nota" style="margin:0 0 10px;display:flex;gap:5px;align-items:center"><input type="checkbox" id="gd-conj" checked> stories no dia do post (1º story com 1º post de cada lote)</label></div>
    <div id="gd-l">${it.map((x, i) => { const v = loc(new Date(x.quando || Date.now()));
      return `<div class="ads-linha" style="cursor:default;gap:9px;flex-wrap:wrap" data-i="${i}" data-t="${x.sto ? 's' : 'p'}"><span class="nota" style="margin:0;width:22px">${i + 1}</span>${x.cliente ? logoCliente(x.cliente, 26) : ''}
        <div class="c" style="min-width:120px"><div class="n">${esc(x.titulo || String(x.texto || '(sem legenda)').slice(0, 60))}</div><div class="d">${x.redes.map(r => netIco(r, 13)).join(' ')} <span class="cp-chip">${x.sto ? 'story' : 'post'}</span> ${esc(x.cliente || '')}${x.loteNome ? ' · ' + esc(x.loteNome) : ''}</div></div>
        <input type="date" class="cp-sel1 gd-d" value="${v.slice(0, 10)}" style="margin:0"><input type="time" class="cp-sel1 gd-h" value="${v.slice(11, 16)}" style="margin:0"></div>`; }).join('') || '<div class="nota">Nenhuma peça agendada aqui.</div>'}</div>
  </div>`, true);
  socRepCarrega();
}
function gradeTipo(){ const t = document.getElementById('gd-tipo').value; document.querySelectorAll('#gd-l [data-i]').forEach(l => { l.style.display = !t || l.dataset.t === t ? '' : 'none'; }); }
function gradeRitmo(){
  const g = id => document.getElementById(id), ini = g('gd-ini').value, hr = g('gd-hr').value, passo = +g('gd-int').value, pd = Math.max(1, +g('gd-pd').value || 1), fds = g('gd-fds').checked;
  if (!ini || !hr) return toast('Escolha a data inicial e o horário.');
  const d = new Date(ini + 'T12:00:00'), pula = () => { if (fds) while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); }; pula();
  const iso = x => new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const vis = [...document.querySelectorAll('#gd-l [data-i]')].filter(l => l.style.display !== 'none');
  let un;   // unidades: cada uma ocupa um dia/vaga e leva as linhas juntas
  if (g('gd-conj').checked && vis.some(l => l.dataset.t === 's') && vis.some(l => l.dataset.t === 'p')){
    un = []; const lotes = {};
    vis.forEach(l => { const x = GRD.it[+l.dataset.i], k = x.lote || ''; (lotes[k] = lotes[k] || { p:[], s:[] })[l.dataset.t].push(l); });
    Object.keys(lotes).sort().forEach(k => { const { p, s } = lotes[k];
      if (!p.length){ s.forEach(l => un.push([l])); return; }
      p.forEach((l, i) => un.push([l].concat(i === p.length - 1 ? s.slice(i) : s.slice(i, i + 1)))); });
    const box = document.getElementById('gd-l'); un.forEach(u => u.forEach(l => box.appendChild(l)));
  } else un = vis.map(l => [l]);
  un.forEach((u, n) => { if (n && n % pd === 0){ d.setDate(d.getDate() + passo); pula(); }
    u.forEach(l => { l.querySelector('.gd-d').value = iso(d); l.querySelector('.gd-h').value = hr; }); });
}
async function gradeSalva(){
  let n = 0;
  for (const l of document.querySelectorAll('#gd-l [data-i]')){
    const x = GRD.it[+l.dataset.i], d = l.querySelector('.gd-d').value, h = l.querySelector('.gd-h').value; if (!x || !d || !h) continue;
    const { error } = await sbR.from('scheduled_post_targets').update({ scheduled_at_override: new Date(d + 'T' + h).toISOString() }).in('id', x.ids);
    if (error) return toast('Erro ao salvar: ' + error.message); n++;
  }
  toast(n + ' peça(s) reagendada(s).'); await carregarPub(true); abrirListaPub('fila');
}
// recorte visível da lista (cliente e projeto escolhidos): base da seleção em lote
function filaVisiveis(tipo){
  let L = filaItens(tipo); if (SOC.cliF) L = L.filter(x => !x.cliente || x.cliente === SOC.cliF);
  if (SOC.prodF) L = L.filter(x => x.k !== 'peca' || x.produto === SOC.prodF);
  return L;
}
function filaSel(id, on){ SOC.sel = SOC.sel || new Set(); if (on) SOC.sel.add(id); else SOC.sel.delete(id); const n = document.getElementById('selN'); if (n) n.textContent = SOC.sel.size; }
function filaSelTodos(tipo, on){
  SOC.sel = SOC.sel || new Set();
  if (on) filaVisiveis(tipo).filter(x => x.aid).forEach(x => SOC.sel.add(x.aid)); else SOC.sel.clear();
  document.querySelectorAll('.fc-sel').forEach(i => { i.checked = !!on; });
  const n = document.getElementById('selN'); if (n) n.textContent = SOC.sel.size;
}
// Republicar: as peças marcadas ganham data e horário novos, em ritmo (nada de lote inteiro de uma vez). A peça volta a ter data futura
// e entra na fila pelo "agendar sozinho" do cliente; sem ele, a pessoa agenda no aprovador.
function republicarSel(tipo){
  const vistos = new Set(), L = FILA_SUBS.flatMap(([k]) => filaItens(k)).filter(x => x.aid && SOC.sel && SOC.sel.has(x.aid) && !vistos.has(x.aid) && vistos.add(x.aid));   // marcadas em qualquer aba
  if (!L.length) return toast('Marque ao menos uma peça.');
  const nat = (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric:true });
  const it = L.map(x => ({ aid:x.aid, lote:x.set, loteNome:x.lote, titulo:x.texto, sto:/stor/i.test(x.lugar || ''), cliente:x.cliente, quando:x.quando || Date.now() }));
  it.sort((a, b) => nat(a.lote, b.lote) || nat(a.titulo, b.titulo) || a.quando - b.quando); GRD.it = it;
  const loc = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
  const amanha = loc(new Date(Date.now() + 864e5)).slice(0, 10);
  abrirJanela(`<div class="caixa invertida cp" style="padding:16px 18px 18px">
    <div class="cp-top">${voltaBtn('Voltar', "abrirListaPub('" + tipo + "')")}<span style="flex:1"></span><button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <h3 style="margin:10px 0 0;font-size:22px;font-weight:400">Republicar</h3>
    <div class="nota" style="margin:4px 0 10px">${it.length} peça${it.length === 1 ? '' : 's'} selecionada${it.length === 1 ? '' : 's'}. Defina o ritmo, confira os novos horários e salve. A plataforma não solta tudo de uma vez: cada dia recebe só a quantidade que você escolher.</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:-1px;z-index:3;padding:2px 0 8px"><button class="btn cheio cp-b" onclick="republicaSalva('${tipo}')">Salvar novas datas</button><button class="btn cp-b" onclick="gradeRitmo()">Aplicar ritmo</button></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px">
      <label class="nota" style="margin:0">Começar em<br><input type="date" id="gd-ini" class="cp-sel1" value="${amanha}" style="margin:0"></label>
      <label class="nota" style="margin:0">Horário<br><input type="time" id="gd-hr" class="cp-sel1" value="10:00" style="margin:0"></label>
      <label class="nota" style="margin:0">A cada<br><select id="gd-int" class="cp-sel1" style="margin:0"><option value="1">todo dia</option><option value="2">dia sim, dia não</option><option value="3">a cada 3 dias</option><option value="7">a cada 7 dias</option></select></label>
      <label class="nota" style="margin:0">Peças por dia<br><input type="number" id="gd-pd" class="cp-sel1" value="1" min="1" max="10" style="margin:0;width:70px"></label>
      <label class="nota" style="margin:0 0 10px;display:flex;gap:5px;align-items:center"><input type="checkbox" id="gd-fds"> pular sáb e dom</label>
      <label class="nota" style="margin:0 0 10px;display:flex;gap:5px;align-items:center"><input type="checkbox" id="gd-conj" checked> stories no dia do post (1º story com 1º post de cada lote)</label></div>
    <div id="gd-l">${it.map((x, i) => { const v = loc(new Date(Date.now() + 864e5));
      return `<div class="ads-linha" style="cursor:default;gap:9px;flex-wrap:wrap" data-i="${i}" data-t="${x.sto ? 's' : 'p'}"><span class="nota" style="margin:0;width:22px">${i + 1}</span>${x.cliente ? logoCliente(x.cliente, 26) : ''}
        <div class="c" style="min-width:120px"><div class="n">${esc(String(x.titulo || '(sem título)').slice(0, 60))}</div><div class="d"><span class="cp-chip">${x.sto ? 'story' : 'post'}</span> ${esc(x.cliente || '')}${x.loteNome ? ' · ' + esc(x.loteNome) : ''}</div></div>
        <input type="date" class="cp-sel1 gd-d" value="${v.slice(0, 10)}" style="margin:0"><input type="time" class="cp-sel1 gd-h" value="10:00" style="margin:0"></div>`; }).join('')}</div>
  </div>`, true);
  try { gradeRitmo(); } catch(e){}   // já mostra uma proposta de horários; a pessoa ajusta o que quiser
}
async function republicaSalva(tipo){
  const plano = [];
  for (const l of document.querySelectorAll('#gd-l [data-i]')){
    const x = GRD.it[+l.dataset.i], d = l.querySelector('.gd-d').value, h = l.querySelector('.gd-h').value;
    if (!x || !d || !h) return toast('Falta data ou horário em "' + String((x && x.titulo) || '').slice(0, 40) + '".');
    const quando = new Date(d + 'T' + h);
    if (quando.getTime() < Date.now() + 10 * 60e3) return toast('Há horário no passado ou a menos de 10 minutos. Escolha um horário adiante.');
    plano.push({ x, quando });
  }
  let n = 0;
  for (const p of plano){
    const { error } = await sbR.from('approval_items').update({ publish_at: p.quando.toISOString() }).eq('id', p.x.aid);
    if (error) return toast('Parei em ' + n + ' de ' + plano.length + ': ' + error.message);
    n++;
  }
  SOC.sel = new Set();
  let aviso = '';
  try {
    const { data } = await sbR.from('pd_publicacao').select('client_id,agendar_sozinho');
    const auto = new Set((data || []).filter(r => r.agendar_sozinho).map(r => r.client_id));
    const sem = [...new Set(plano.filter(p => { const c = clientesReais.find(c => c.name === p.x.cliente); return !(c && auto.has(c.id)); }).map(p => p.x.cliente || 'sem cliente'))];
    aviso = sem.length ? ' Em ' + sem.join(', ') + ' o "agendar sozinho" está desligado: ligue em Social ou agende no aprovador.' : ' Entram na fila sozinhas em até 5 minutos.';
  } catch(e){}
  toast(n + ' peça(s) com nova data.' + aviso);
  await carregarPub(true); abrirListaPub(tipo);
}
// Republicação automática (SD-3149 item 06): "Ativar republicação se perder o horário", por cliente. Mesma opção do aprovador, no controle de reorganização e na própria fila.
function socCliIdPorNome(n){ const c = (typeof clientesReais !== 'undefined' ? clientesReais : []).find(c => c.name === n); return c ? c.id : ''; }
function socRepHtml(idc){
  SOC.repCfg = SOC.repCfg || {};
  const cid = SOC.cliF ? socCliIdPorNome(SOC.cliF) : '';
  const lig = cid && SOC.repCfg[cid] === true;
  return `<label class="msg" style="display:flex;gap:7px;align-items:center;margin:0 0 8px;font-size:11.5px;${cid ? '' : 'opacity:.6'}" title="${cid ? '' : 'Escolha um cliente para ligar'}"><input type="checkbox" id="${idc}" class="rep-toggle" ${lig ? 'checked' : ''} ${cid ? '' : 'disabled'} onchange="socRepToggle(this.checked)"> Ativar republicação se perder o horário${cid ? '' : ' (escolha um cliente)'}</label>`;
}
async function socRepCarrega(){
  SOC.repCfg = SOC.repCfg || {};
  const cid = SOC.cliF ? socCliIdPorNome(SOC.cliF) : ''; if (!cid || SOC.repCfg[cid] !== undefined) return;
  try { const { data } = await sbR.from('pd_publicacao').select('republicar_perdido').eq('client_id', cid).maybeSingle(); SOC.repCfg[cid] = !!(data && data.republicar_perdido); } catch(e){ return; }
  document.querySelectorAll('.rep-toggle').forEach(i => { i.checked = SOC.repCfg[cid]; });
}
async function socRepToggle(on){
  SOC.repCfg = SOC.repCfg || {};
  const cid = SOC.cliF ? socCliIdPorNome(SOC.cliF) : ''; if (!cid) return toast('Escolha um cliente.');
  const { error } = await sbR.from('pd_publicacao').upsert({ client_id: cid, republicar_perdido: !!on }, { onConflict: 'client_id' });
  if (error){ document.querySelectorAll('.rep-toggle').forEach(i => { i.checked = !on; }); return toast('Não consegui salvar: ' + error.message); }
  SOC.repCfg[cid] = !!on; document.querySelectorAll('.rep-toggle').forEach(i => { i.checked = !!on; });
  toast(on ? 'Republicação ligada para ' + SOC.cliF + ': a peça aprovada que perder o horário entra no próximo horário compatível (até 3 dias de atraso).' : 'Republicação desligada para ' + SOC.cliF + ': peças que perderem o horário ficam para decisão manual.');
}
function abrirListaPub(tipo){
  const d = PUB.dados; if (!d) return; tipo = tipo || 'fila'; SOC.aba = 'fila';
  if (tipo === 'erro' || tipo === 'fila'){ ['social','publicacao'].forEach(g => NOVIDADES[g]().forEach(x => (VISTOS[g] = VISTOS[g] || {})[x.k] = Date.now())); _salvarVistos(); pintarBolinhas(); }
  SOC.selOn = tipo === 'antigos' || tipo === 'fora';
  if (SOC.selTipo !== tipo){ SOC.sel = SOC.sel || new Set(); SOC.selTipo = tipo; SOC.prodF = ''; }   // a seleção atravessa as abas da fila
  const L = filaVisiveis(tipo);
  const clis = [...new Set(filaItens(tipo).map(x => x.cliente).filter(Boolean))].sort();
  const prods = [...new Set(filaItens(tipo).filter(x => x.k === 'peca' && x.produto && (!SOC.cliF || x.cliente === SOC.cliF)).map(x => x.produto))].sort();
  const barraSel = SOC.selOn && L.some(x => x.aid) ? `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px">
      <button class="btn cheio cp-b" onclick="republicarSel('${tipo}')">Republicar selecionadas</button>
      <button class="btn cp-b" onclick="filaSelTodos('${tipo}',true)">Marcar todas deste recorte</button>
      <button class="btn cp-b" onclick="filaSelTodos('${tipo}',false)">Limpar</button>
      <span class="nota" style="margin:0"><b id="selN">${SOC.sel.size}</b> selecionada${SOC.sel.size === 1 ? '' : 's'} (em todas as abas) · ${L.filter(x => x.aid).length} neste recorte</span></div>` : '';
  abrirJanela(`<div class="caixa invertida cp" style="padding:20px 18px 18px">
    <div class="cp-top"><h3 style="margin:0;flex:1;font-size:22px;font-weight:400">Social</h3><button class="btn cp-b" onclick="gradeAgenda('${tipo}')">Reagendar em grade</button><button class="btn cp-b" onclick="conferirFila()">Conferir fila</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>${socAbas('fila')}
    <div class="ads-per" style="margin:12px 0 6px">${FILA_SUBS.map(([k, n]) => `<button class="${tipo === k ? 'on' : ''}" onclick="abrirListaPub('${k}')">${n} · ${filaQt(k)}</button>`).join('')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${clis.length >= 1 ? `<select class="cp-sel1" style="margin:0 0 8px" aria-label="Cliente" onchange="SOC.cliF=this.value;SOC.prodF='';abrirListaPub('${tipo}')"><option value="">Todos os clientes</option>${clis.map(c => `<option${SOC.cliF === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>` : ''}
    ${prods.length >= 1 ? `<select class="cp-sel1" style="margin:0 0 8px" aria-label="Projeto" onchange="SOC.prodF=this.value;abrirListaPub('${tipo}')"><option value="">Todos os projetos</option>${prods.map(c => `<option${SOC.prodF === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>` : ''}</div>
    ${socRepHtml('repFila')}
    ${FILA_NOTA[tipo] ? `<div class="nota" data-pdq="1" style="margin:0 0 10px;line-height:1.5">${FILA_NOTA[tipo]}</div>` : ''}
    ${barraSel}
    ${L.map(filaCard).join('') || `<div class="nota">${tipo === 'erro' ? 'Nenhum erro. Tudo saiu como devia.' : 'Nada aqui.'}</div>`}</div>`, true);
  socRepCarrega();
}
async function conferirFila(filtro){
  abrirJanela(`<div class="caixa invertida cp" style="padding:16px 18px 18px"><div class="cp-top">${voltaBtn('Fila', "abrirListaPub('fila')")}<span style="flex:1"></span>
    <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <h3 style="margin:10px 0 0;font-size:22px;font-weight:400">Conferir fila</h3><div id="confCorpo" class="nota" style="margin-top:10px">Conferindo contas, chaves e peças dos próximos 7 dias…</div></div>`, true);
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/social-conferir.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body:'{}' });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
    const C = document.getElementById('confCorpo'); if (!C) return; C.className = '';
    const cliNome = id => (clientesReais.find(c => c.id === id) || {}).name || '';
    const todos = (j.todos || []).map(i => ({ ...i, cliente: cliNome(i.client_id) }));
    const ct = (j.contas || []).map(c => `<div class="ads-linha" style="cursor:default;gap:9px">${netIco(c.plataforma, 20)}<div class="c"><div class="n">${esc(c.nome)}</div>
      <div class="d" style="${c.problema ? 'color:var(--rosa)' : ''}">${c.problema ? '✗ ' + esc(c.problema) : '✓ conectada, com permissão de publicar'}</div></div></div>`).join('');
    const card = i => `<div class="fc ${i.ok ? '' : 'ruim'}" onclick="this.classList.toggle('aberto')"><div class="th">${i.arte ? `<img src="${esc(i.arte)}" referrerpolicy="no-referrer" alt="" loading="lazy" onerror="this.remove()">` : `<span>${netIco(i.plataforma, 22)}</span>`}</div>
      <div class="tx"><div class="t">${i.cliente ? logoCliente(i.cliente, 20) : ''}<b>${esc(i.cliente || i.conta)}</b>${netIco(i.plataforma, 15)}<span class="cp-chip">${esc(i.lugar || 'feed')}</span></div>
      <div class="d clamp">${esc(i.legenda || '(sem legenda)')}</div>
      <div class="f"><span>${dtc(new Date(i.quando).getTime())}</span><span class="cp-chip" style="color:${i.ok ? 'var(--verde,#1f8a55)' : 'var(--rosa)'}">${i.ok ? '✓ pronto' : '✗ ' + i.problemas.length + ' problema' + (i.problemas.length > 1 ? 's' : '')}</span></div>
      ${i.ok ? '' : `<div style="color:var(--rosa);margin-top:6px;font-size:12px">${i.problemas.map(x => '✗ ' + esc(x)).join('<br>')}</div>`}</div></div>`;
    const L = filtro === 'ruim' ? todos.filter(i => !i.ok) : todos;
    C.innerHTML = `<div style="padding:12px 14px;border-radius:14px;border:.5px solid ${j.problemas?'var(--rosa)':'var(--verde,#1f8a55)'};margin-bottom:10px;font-size:13px;line-height:1.5">
        ${j.total ? `<b>${j.ok} de ${j.total}</b> posts dos próximos 7 dias estão prontos para sair.${j.problemas ? ` <b style="color:var(--rosa)">${j.problemas} com problema.</b>` : ' Tudo certo.'}` : 'Nada agendado nos próximos 7 dias.'}</div>
      <div class="ads-per" style="margin:0 0 8px"><button class="${filtro === 'ruim' ? '' : 'on'}" onclick="conferirFila()">Todos · ${todos.length}</button><button class="${filtro === 'ruim' ? 'on' : ''}" onclick="conferirFila('ruim')">Com problema · ${j.problemas || 0}</button></div>
      ${L.map(card).join('') || '<div class="nota">Nada aqui.</div>'}
      ${ct ? `<div class="ads-sec">Contas que vão publicar</div>${ct}` : ''}`;
  } catch(e){ const C = document.getElementById('confCorpo'); if (C) C.textContent = 'Não consegui conferir: ' + e.message; }
}
async function cmpContas(){
  if (CMP.contas) return CMP.contas;
  try { const { data } = await sbR.from('social_accounts').select('id,account_name,account_avatar_url,client_id,platform').eq('platform', 'instagram').order('account_name'); CMP.contas = data || []; } catch(e){ CMP.contas = []; }
  return CMP.contas;
}
async function abrirComparar(){
  await cmpContas(); setKit('soc');
  abrirJanela(`<div class="caixa invertida cp" id="cxCmp" style="padding:16px 18px 20px"></div>`, true); cmpPinta();
}
function cmpAdd(handle, nome, tipo, avatar){
  const h = cmpH(handle); if (!h){ CMP.msg = 'Informe um @usuario ou o link do perfil no Instagram.'; return cmpPinta(); }
  if (CMP.slots.some(s => s.handle === h)){ CMP.msg = '@' + h + ' já está na comparação.'; return cmpPinta(); }
  if (CMP.slots.length >= 6){ CMP.msg = 'No máximo a origem e 5 referências.'; return cmpPinta(); }
  CMP.slots.push({ handle:h, nome:nome || h, tipo:tipo || 'player', avatar:avatar || null }); CMP.msg = ''; CMP.resp = null; cmpLer();
}
function cmpTira(h){ CMP.slots = CMP.slots.filter(s => s.handle !== h); CMP.resp = null; cmpPinta(); }
async function cmpLer(){
  const falta = CMP.slots.map(s => s.handle).filter(h => !CMP.dados[h]); cmpPinta(); if (!falta.length) return;
  CMP.lendo = true; cmpPinta();
  try { const j = await socFala({ acao:'comparar', handles:falta, foco_texto: ALVO ? ALVO.texto : '' }); (j.perfis || []).forEach(p => { CMP.dados[p.handle] = p; }); }
  catch(e){ CMP.msg = e.message; }
  CMP.lendo = false; cmpPinta();
}
function pdMantemRolagem(X, fn){ const pos = []; for (let e = X; e; e = e.parentElement) if (e.scrollTop > 0) pos.push([e, e.scrollTop]); fn(); pos.forEach(([e, t]) => { e.scrollTop = t; }); }
function cmpAteResp(){ const e = document.querySelector('#cxCmp .cmp-exp'); try { e && e.scrollIntoView({ behavior:'smooth', block:'start' }); } catch(_){} }
function cmpTopo(){ const X = document.getElementById('cxCmp') || document.getElementById('cxCcmp'); const c = X && (X.closest('.j-caixa') || X.parentElement); [X, c, X && X.parentElement].forEach(e => { try { e && e.scrollTo({ top:0, behavior:'smooth' }); } catch(_){} }); }
function progIni(cor){ progFim(true); const t0 = Date.now(); PROG_T = setInterval(() => { const el = document.getElementById('cmpProgF'); if (!el) return; const x = (Date.now() - t0) / 1000; el.style.width = (92 * (1 - Math.exp(-x / 14))).toFixed(1) + '%'; }, 250); }
function progFim(quieto){ if (PROG_T){ clearInterval(PROG_T); PROG_T = null; } const el = document.getElementById('cmpProgF'); if (el && !quieto) el.style.width = '100%'; }
function progHtml(txt, cor){ return `<div class="cmp-prog"><div class="cmp-prog-t">${txt}</div><div class="cmp-prog-b"><i id="cmpProgF" style="background:${cor}"></i></div></div>`; }
async function cmpTumi(){
  if (!CMP.slots.length){ CMP.msg = 'Escolha primeiro o perfil do cliente.'; return cmpPinta(); }
  CMP.msg = ''; CMP.tumi = true; cmpPinta(); progIni();
  try { const j = await socFala({ acao:'players', alvo: alvoOut(), cliente: CMP.slots[0].nome, notas: CMP.notas, perfil_base: CMP.slots.slice(0, 1).map(s => CMP.dados[s.handle] || { handle:s.handle }) });
    CMP.players = j.players || []; CMP.custo += j.custo_usd || 0; CMP.seg += j.segundos || 0; CMP.msg = j.players && j.players.length ? '' : 'O Tumi não achou perfis confiáveis. ' + (j.obs || ''); }
  catch(e){ CMP.msg = e.message; }
  progFim(); await new Promise(r => setTimeout(r, 350)); CMP.tumi = false; cmpPinta();
}
async function cmpDirecao(){
  const ok = CMP.slots.map(s => CMP.dados[s.handle]).filter(p => p && !p.erro);
  if (ok.length < 2){ CMP.msg = 'Preciso de pelo menos 2 perfis lidos com sucesso para comparar.'; return cmpPinta(); }
  CMP.notas = (document.getElementById('cmpNotas') || {}).value ?? CMP.notas; CMP.foco = (document.getElementById('cmpFoco') || {}).value ?? CMP.foco;
  CMP.msg = ''; CMP.pensa = true; cmpPinta(); progIni(); cmpAteResp();
  try { const j = await socFala(CMP.ctxDoc = { acao:'direcao', alvo: alvoOut(), cliente: CMP.slots[0].nome, notas: CMP.notas, foco: CMP.foco, perfis: ok.map(p => ({ ...p, top: (p.top || []).map(t => ({ tipo:t.tipo, texto:t.texto, curtidas:t.curtidas, comentarios:t.comentarios })) })) });
    CMP.resp = j.resposta; CMP.respIa = j.resposta; CMP.docId = null; CMP.docEstado = ''; docSalva('soc', true); CMP.custo += j.custo_usd || 0; CMP.seg += j.segundos || 0; CMP.msg = ''; }
  catch(e){ CMP.msg = e.message; }
  progFim(); await new Promise(r => setTimeout(r, 350)); CMP.pensa = false; cmpPinta(); cmpAteResp();
}
function cmpBarras(titulo, fn, fmt){
  const ps = CMP.slots.map((s, i) => ({ s, i, p: CMP.dados[s.handle] })).filter(x => x.p && !x.p.erro), vs = ps.map(x => fn(x.p)), mx = Math.max(...vs.map(v => v || 0), 0.0001);
  if (!ps.length) return '';
  return `<div class="cmp-bl"><div class="ads-sec" style="margin:14px 0 6px">${titulo}</div>${ps.map((x, k) => `<div class="cmp-b"><span class="who" style="color:${CMP_COR[x.i]}">@${esc(x.p.usuario)}</span><div class="bar"><i style="width:${Math.max(2, (vs[k] || 0) / mx * 100)}%;background:${CMP_COR[x.i]}"></i></div><b>${vs[k] == null ? '—' : fmt(vs[k])}</b></div>`).join('')}</div>`;
}
function cmpPinta(){
  const X = document.getElementById('cxCmp'); if (!X) return;
  const ps = CMP.slots.map((s, i) => ({ s, i, p: CMP.dados[s.handle] })), ok = ps.filter(x => x.p && !x.p.erro);
  const contas = (CMP.contas || []).filter(c => !CMP.slots.some(s => s.handle === cmpH(c.account_name)));
  const clienteDe = c => (clientesReais.find(x => x.id === c.client_id) || {}).name || '';
  const colunas = ok.length ? `<div class="cmp-cols" style="grid-template-columns:repeat(${ok.length},minmax(168px,1fr))">${ok.map(x => { const p = x.p; return `<div class="cmp-col" style="border-top:3px solid ${CMP_COR[x.i]}">
      <div class="h">${p.avatar ? `<img src="${esc(p.avatar)}" referrerpolicy="no-referrer" alt="" onerror="this.remove()">` : `<span class="ini">${esc((p.usuario || '?').slice(0, 2).toUpperCase())}</span>`}<div><b>@${esc(p.usuario)}</b><small>${x.i === 0 ? 'origem' : 'referência ' + x.i}</small></div></div>
      <div class="kv"><small>Seguidores</small><b>${nf(p.seguidores)}</b></div><div class="kv"><small>Posts/semana</small><b>${String(p.por_semana).replace('.', ',')}</b></div>
      <div class="kv"><small>Média de curtidas</small><b>${p.media_curtidas != null ? nf(Math.round(p.media_curtidas)) : 'oculto'}</b></div><div class="kv"><small>Engajamento</small><b>${p.engajamento != null ? String(p.engajamento).replace('.', ',') + '%' : '—'}</b></div>
      ${(p.hashtags || []).length ? `<div class="tg">${p.hashtags.slice(0, 5).map(h => `<span class="cp-chip">#${esc(h)}</span>`).join('')}</div>` : ''}
      ${(p.top || [])[0] ? `<a class="top" href="${esc(p.top[0].link || '#')}" target="_blank" rel="noopener">${p.top[0].imagem ? `<img src="${esc(p.top[0].imagem)}" referrerpolicy="no-referrer" alt="" onerror="this.remove()">` : ''}<span>melhor post · ${p.top[0].curtidas != null ? nf(p.top[0].curtidas) + ' curtidas' : ''} ${nf(p.top[0].comentarios)} coment.</span></a>` : ''}</div>`; }).join('')}</div>` : '';
  const erros = ps.filter(x => x.p && x.p.erro).map(x => `<div class="nota" style="color:var(--rosa);margin:6px 0">✗ ${esc(x.p.erro)} <button class="cp-chip" onclick="cmpTira('${esc(x.s.handle)}')">tirar</button></div>`).join('');
  const mixB = ok.length ? `<div class="cmp-bl"><div class="ads-sec" style="margin:14px 0 6px">Formatos nos últimos 30 dias</div>${ok.map(x => { const m = x.p.mix_30d || {}, t = (m.reels || 0) + (m.carrossel || 0) + (m.imagem || 0) || 1;
      return `<div class="cmp-b"><span class="who" style="color:${CMP_COR[x.i]}">@${esc(x.p.usuario)}</span><div class="bar stack"><i style="width:${(m.reels || 0) / t * 100}%;background:#e0526b"></i><i style="width:${(m.carrossel || 0) / t * 100}%;background:#4c7dff"></i><i style="width:${(m.imagem || 0) / t * 100}%;background:#8a8c94"></i></div><b>${m.reels || 0}/${m.carrossel || 0}/${m.imagem || 0}</b></div>`; }).join('')}
      <div class="nota" style="margin:4px 0 0"><span style="color:#e0526b">■</span> reels/vídeo · <span style="color:#4c7dff">■</span> carrossel · <span style="color:#8a8c94">■</span> imagem</div></div>` : '';
  const heat = (titulo, key, n, rot) => ok.length ? `<div class="cmp-bl"><div class="ads-sec" style="margin:14px 0 6px">${titulo}</div>${ok.map(x => { const a = x.p[key] || [], mx = Math.max(...a, 1);
      return `<div class="cmp-b"><span class="who" style="color:${CMP_COR[x.i]}">@${esc(x.p.usuario)}</span><div class="heat" style="grid-template-columns:repeat(${n},1fr)">${a.map((v, h) => `<i title="${rot(h)} · ${v} post${v === 1 ? '' : 's'}" style="background:${CMP_COR[x.i]};opacity:${v ? .15 + .85 * v / mx : .06}"></i>`).join('')}</div></div>`; }).join('')}</div>` : '';
  pdMantemRolagem(X, () => { X.innerHTML = `<div class="cp-top">${voltaBtn('Social', 'abrirSocialTodas()')}<span style="flex:1"></span><button class="btn cp-b" onclick="pdfComparar()" ${ok.length < 1 ? 'disabled' : ''}>Gerar PDF</button><button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <h3 style="margin:10px 0 2px;font-size:22px;font-weight:400">Estratégia IA</h3>
    ${alvoCard('alvoSet(null);cmpPinta();cmpLer()')}
    ${ok.length < 2 ? '<div class="nota" style="margin:0 0 8px">A Muru libera a direção e a copy quando houver 2 perfis lidos.</div>' : ''}
    <div class="nota" data-pdq="1" style="margin:0 0 10px;line-height:1.5">Escolha o perfil de origem (o do cliente) e adicione até 5 referências, uma por vez. Os números vêm do Instagram aberto, pela API oficial da Meta (só perfis profissionais e públicos). Alcance, idade e gênero só existem para as contas que são nossas.</div>
    <div class="nota" style="margin:0 0 6px"><b>Origem:</b> ${CMP.slots[0] ? '@' + esc(CMP.slots[0].handle) : 'ainda não escolhida'} · <b>Referências:</b> ${Math.max(0, CMP.slots.length - 1)} de 5</div>
    <div class="cmp-slots">${CMP.slots.map((s, i) => `<span class="cmp-slot" style="border-color:${CMP_COR[i]}"><i style="background:${CMP_COR[i]}"></i>@${esc(s.handle)}<small>${i === 0 ? 'origem' : 'referência ' + i}</small><button onclick="cmpTira('${esc(s.handle)}')" aria-label="Tirar">✕</button></span>`).join('') || '<span class="nota">Nenhum perfil escolhido ainda. Comece pela origem: o perfil do cliente.</span>'}</div>
    ${CMP.slots.length < 6 ? `<div class="cmp-add"><select class="cp-sel1" onchange="if(this.value){const c=(CMP.contas||[]).find(x=>x.id===this.value);cmpAdd(c.account_name,c.account_name,'cliente',c.account_avatar_url)}"><option value="">+ perfil de um cliente nosso…</option>${contas.map(c => `<option value="${esc(c.id)}">@${esc(c.account_name)}${clienteDe(c) ? ' · ' + esc(clienteDe(c)) : ''}</option>`).join('')}</select>
      <form onsubmit="event.preventDefault();cmpAdd(this.u.value);this.u.value=''"><input name="u" class="cp-sel1" placeholder="Cole o link de um perfil que você quer comparar com este." autocomplete="off"><button class="btn cp-b" type="submit">Adicionar</button></form></div>` : ''}
    ${(() => { const c0 = (CMP.contas || []).find(c => CMP.slots[0] && cmpH(c.account_name) === CMP.slots[0].handle); return c0 && c0.client_id ? alvoChips(c0.client_id, 'cmpProduto', SOC.prods) : ''; })()}
    <div class="cmp-exp" style="margin:14px 0 6px;padding:14px;border-radius:14px;background:rgba(127,127,127,.14)">
      <div class="ads-sec" style="margin:0 0 10px">Experiências IA de Catum</div>
      <div style="display:flex;gap:12px;align-items:flex-start;margin:0 0 14px">${iaAv('tumi', 44)}<div style="flex:1;min-width:0"><b>Tumi procura concorrentes reais</b><div class="nota" style="margin:2px 0 8px">Pesquisa na web perfis parecidos com o de origem. Você confere a lista e adiciona só os que fazem sentido.</div>
        <button class="btn cp-b" data-ajuda="ia_tumi" onclick="cmpTumi()" ${CMP.tumi || !CMP.slots.length ? 'disabled' : ''}>Pedir ao Tumi players parecidos</button>
        ${CMP.tumi ? progHtml('O Tumi está pesquisando players parecidos na web…', '#11BA98') : ''}${CMP.players ? `<div class="cmp-pl">${CMP.players.map(p => `<div class="cmp-p"><div style="flex:1;min-width:0"><b>@${esc(p.handle)}</b> <span class="cp-chip">${esc(p.tipo || 'player')}</span><div class="nota" style="margin:2px 0 0">${esc(p.por_que || '')}</div></div><button class="btn cp-b" ${CMP.slots.some(s => s.handle === p.handle) || CMP.slots.length >= 6 ? 'disabled' : ''} onclick="cmpAdd('${esc(p.handle)}','${esc(p.nome)}','player')">+ adicionar</button></div>`).join('')}</div>` : ''}
    </div></div>
      <div style="display:flex;gap:12px;align-items:flex-start">${iaAv('muru', 44)}<div style="flex:1;min-width:0"><b>Muru analisa e recomenda ações de Social</b><div class="nota" style="margin:2px 0 8px">Cruza os perfis lidos (precisa de 2 ou mais) e entrega a direção e a copy. O resultado aparece logo abaixo.</div>
        <button class="btn cheio cp-b" onclick="cmpDirecao()" ${CMP.pensa || ok.length < 2 ? 'disabled' : ''} title="${ok.length < 2 ? 'Escolha pelo menos 2 perfis' : ''}">Gerar direção e copy</button>
        ${CMP.pensa ? progHtml('A Muru está cruzando os dados e escrevendo a direção…', '#145DEC') : ''}
    ${CMP.resp ? `<div class="cmp-resp"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span class="ia-rel" style="display:flex;align-items:center;gap:8px;flex:1">${iaAv('muru', 26)} Muru Mara · ⏱ ${Math.round(CMP.seg)}s · US$ ${CMP.custo.toFixed(2).replace('.', ',')}</span><button class="btn cheio cp-b" onclick="docTarefas('soc')">Criar tarefas</button></div>${docEd('soc')}</div>` : ''}
</div></div>
    </div>
    ${CMP.msg ? `<div class="nota" style="margin:8px 0;${/não|Não|erro|Preciso|Informe|No máximo/.test(CMP.msg) ? 'color:var(--rosa)' : ''}">${esc(CMP.msg)}</div>` : ''}
    ${CMP.lendo ? '<div class="nota" style="margin:8px 0">Lendo os perfis no Instagram…</div>' : ''}${erros}
    ${ok.length >= 2 ? `<div class="ads-sec">Dados do negócio</div><div class="nota" style="margin:0 0 6px">O que o cliente já sabe e quer que entre na análise: ticket, público, diferenciais, praça, metas, o que já tentou.</div>
      <textarea id="cmpNotas" class="cp-sel1" rows="4" placeholder="Ex.: lançamento de lotes em Joanópolis, ticket médio R$ 180 mil, público 35–55 de Campinas e SP, diferencial: natureza + água…">${esc(CMP.notas)}</textarea>
      <input id="cmpFoco" class="cp-sel1" style="margin-top:8px" placeholder="Foco da análise (opcional): ex. gerar lead qualificado, ganhar autoridade…" value="${esc(CMP.foco)}">` : ''}
    ${colunas}
    ${cmpBarras('Seguidores', p => p.seguidores, v => nf(v))}${cmpBarras('Engajamento por post (% dos seguidores)', p => p.engajamento, v => String(v).replace('.', ',') + '%')}
    ${cmpBarras('Posts por semana', p => p.por_semana, v => String(v).replace('.', ','))}${cmpBarras('Média de curtidas', p => p.media_curtidas, v => nf(Math.round(v)))}${cmpBarras('Média de comentários', p => p.media_comentarios, v => String(v).replace('.', ','))}
    ${mixB}${heat('Horário em que posta (Brasília, 30 dias)', 'por_hora_sp', 24, h => h + 'h')}${heat('Dia da semana (dom a sáb)', 'por_dia_semana_dom_a_sab', 7, d => ['dom','seg','ter','qua','qui','sex','sáb'][d])}`; });
}
function pdfComparar(){
  const ok = CMP.slots.map((s, i) => ({ s, i, p: CMP.dados[s.handle] })).filter(x => x.p && !x.p.erro); if (!ok.length) return;
  const linha = (rot, fn) => `<tr><td>${rot}</td>${ok.map(x => `<td>${fn(x.p)}</td>`).join('')}</tr>`;
  pdfDoc('Comparativo de perfis', `${ok.length} perfis · Instagram aberto · ${new Date().toLocaleDateString('pt-BR')}`, '',
    `<h2>Números reais</h2><table><tr><td></td>${ok.map(x => `<td><b>@${esc(x.p.usuario)}</b></td>`).join('')}</tr>
    ${linha('Seguidores', p => nf(p.seguidores))}${linha('Posts por semana', p => String(p.por_semana).replace('.', ','))}${linha('Média de curtidas', p => p.media_curtidas != null ? nf(Math.round(p.media_curtidas)) : 'oculto')}
    ${linha('Média de comentários', p => String(p.media_comentarios).replace('.', ','))}${linha('Engajamento', p => p.engajamento != null ? String(p.engajamento).replace('.', ',') + '%' : '—')}
    ${linha('Reels / carrossel / imagem (30d)', p => `${(p.mix_30d || {}).reels || 0} / ${(p.mix_30d || {}).carrossel || 0} / ${(p.mix_30d || {}).imagem || 0}`)}</table>
    ${CMP.resp ? `<h2>Direção e copy derivada · Muru Mara</h2><div style="line-height:1.55">${mdHtml(CMP.resp)}</div>` : ''}`);
}
function lpTagCamp(n){
  const t = (String(n || '').match(/\[([^\]]+)\]/g) || []).map(x => x.slice(1, -1).trim())
    .filter(x => x && !/\d{4}/.test(x) && !/^(LEADS?|TR[ÁA]FEGO|VENDAS?|CONVERS[ÃA]O|ENGAJAMENTO|ALCANCE|RECONHECIMENTO|CADASTRO|WHATS(APP)?|FORM(UL[ÁA]RIO)?|SET|OUT|NOV|DEZ|JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO)$/i.test(x));
  return t[0] || '';
}
function lpProduto(l){
  if (l.products?.name) return { nome: l.products.name, cli: l.client_id };
  const tag = lpTagCamp(l.campanha_nome); if (!tag) return null;
  const k = semAcento(tag), m = (LP.prods || []).find(p => { const n = semAcento(p.name); return n === k || n.includes(k) || k.includes(n); });
  return m ? { nome: m.name, cli: m.client_id, inf: 1 } : { nome: lpTitulo(tag), cli: null, inf: 1 };
}
function lpCliente(l){
  if (l.clients?.name) return l.clients.name;
  const p = lpProduto(l); if (p && p.cli){ const c = clientesReais.find(x => x.id === p.cli); if (c) return c.name; }
  return 'Sem cliente';
}
async function leadsCarregar(){
  if (LP.carregando) return; LP.carregando = true; const todos = [];
  try {
    for (let ini = 0; ini < 10000; ini += 1000){
      let { data, error } = await sbR.from('meta_leads')
        .select('id,nome,email,telefone,campanha_nome,ad_nome,status,recebido_em,campos,client_id,page_id,product_id,clients(name),products(name)')
        .order('recebido_em', { ascending:false }).range(ini, ini + 999);
      if (error) ({ data, error } = await sbR.from('meta_leads')      // banco ainda sem produto (migration v155)
        .select('id,nome,email,telefone,campanha_nome,ad_nome,status,recebido_em,campos,client_id,page_id,clients(name)')
        .order('recebido_em', { ascending:false }).range(ini, ini + 999));
      if (error || !data) break; todos.push(...data); if (data.length < 1000) break;
    }
  } catch(e){}
  try { const { data } = await sbR.from('products').select('id,name,client_id'); LP.prods = data || []; } catch(e){}
  await adsAvatares(); LP.rows = todos; LP.carregando = false; leadsPintar();
}
function leadsFiltrados(){
  const q = semAcento(LP.q || '');
  return (LP.rows || []).filter(l => { const pr = lpProduto(l);
    return (!LP.cli || lpCliente(l) === LP.cli) && (!LP.prod || (pr ? pr.nome : 'Sem produto') === LP.prod) && (!LP.st || l.status === LP.st) && (!LP.pf || (LP.pf === 'radar' ? !!lpRadar(l) : (lpRadar(l) || {}).perfil === LP.pf)) &&
    (!LP.de  || String(l.recebido_em || '').slice(0, 10) >= LP.de) && (!LP.ate || String(l.recebido_em || '').slice(0, 10) <= LP.ate) &&
    (!q || semAcento([l.nome, l.email, l.telefone, l.campanha_nome, l.ad_nome, pr && pr.nome].join(' ')).includes(q)); });
}
function lpMudaCli(v){ LP.cli = v; LP.prod = ''; leadsPintar(); }
function lpVista(v){ LP.vista = v; leadsPintar(); }
function leadsPintar(){
  const C = document.getElementById('lpCorpo'); if (!C) return;
  const todos = LP.rows || [], fil = leadsFiltrados();
  // clientes: os que têm lead + os que têm conta de anúncio / campanha (mesmo com zero leads)
  const por = {}; todos.forEach(l => { const k = lpCliente(l); por[k] = (por[k] || 0) + 1; });
  ((ADS.dados && ADS.dados.contas) || []).forEach(c => { if (c.cliente && !(c.cliente in por)) por[c.cliente] = 0; });
  const semC = por['Sem cliente'] || 0, nomesC = Object.keys(por).filter(k => k !== 'Sem cliente').sort();
  const selC = document.getElementById('lpCli');
  if (selC){ const sig = nomesC.map(k => k + por[k]).join('|') + '|' + semC;
    if (selC.dataset.ok !== sig){ selC.innerHTML = '<option value="">todos os clientes</option>' + nomesC.map(k => `<option value="${esc(k)}">${esc(k)} (${por[k]})</option>`).join('') + (semC ? `<option value="Sem cliente">Sem cliente (${semC})</option>` : ''); selC.dataset.ok = sig; }
    selC.value = LP.cli; }
  // produtos do cliente escolhido (ou todos): os que têm lead + os cadastrados do cliente
  const pp = {}; todos.filter(l => !LP.cli || lpCliente(l) === LP.cli).forEach(l => { const pr = lpProduto(l); if (pr) pp[pr.nome] = (pp[pr.nome] || 0) + 1; });
  if (LP.cli){ const c = clientesReais.find(x => x.name === LP.cli); if (c) (LP.prods || []).filter(p => p.client_id === c.id).forEach(p => { if (!(p.name in pp)) pp[p.name] = 0; }); }
  const selP = document.getElementById('lpProd');
  if (selP){ const ks = Object.keys(pp).sort(); selP.style.display = ks.length ? '' : 'none';
    const sig = ks.map(k => k + pp[k]).join('|');
    if (selP.dataset.ok !== sig){ selP.innerHTML = '<option value="">todos os produtos</option>' + ks.map(k => `<option value="${esc(k)}">${esc(k)} (${pp[k]})</option>`).join(''); selP.dataset.ok = sig; }
    selP.value = LP.prod; }
  const tot = document.getElementById('lpTot');
  if (tot) tot.innerHTML = `<b>${fil.length}</b> de ${todos.length} leads${semC ? ` · <span style="opacity:.85">${semC} sem cliente: ligue a Página do Facebook ao cliente em Redes sociais</span>` : ''}`;
  const vb = document.getElementById('lpVista'); if (vb) vb.innerHTML = ['grupo', 'lista'].map(v => `<button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px;${LP.vista === v ? 'border-color:var(--verde,#1f8a55);box-shadow:0 0 0 1px var(--verde,#1f8a55) inset' : 'opacity:.7'}" onclick="lpVista('${v}')">${v === 'grupo' ? 'Por cliente › produto' : 'Lista'}</button>`).join('');
  if (LP.pf) fil.sort((a, b) => (Number((lpRadar(b) || {}).nota) || 0) - (Number((lpRadar(a) || {}).nota) || 0));   // com filtro de perfil, a maior nota vem primeiro
  const lim = fil.slice(0, 300);
  let html = '';
  if (LP.vista === 'lista') html = lim.map(adsLinhaLead).join('');
  else {   // cliente › produto, com o total de cada um
    const g = {}; lim.forEach(l => { const c = lpCliente(l), pr = lpProduto(l), pn = pr ? pr.nome : 'Sem produto'; ((g[c] = g[c] || {})[pn] = g[c][pn] || []).push(l); });
    const tc = c => Object.values(g[c]).reduce((a, x) => a + x.length, 0);
    html = Object.keys(g).sort((a, b) => (a === 'Sem cliente') - (b === 'Sem cliente') || tc(b) - tc(a)).map(c => `
      <div style="display:flex;align-items:center;gap:9px;margin:14px 0 2px">${logoCliente(c === 'Sem cliente' ? '' : c, 26)}<b style="font-size:14px;flex:1">${esc(c)}</b><span class="nota" style="margin:0">${tc(c)} lead${tc(c) === 1 ? '' : 's'}</span></div>
      ${Object.keys(g[c]).sort((a, b) => (a === 'Sem produto') - (b === 'Sem produto') || g[c][b].length - g[c][a].length).map(pn => `
        <div class="ads-sec" style="margin:8px 0 0;padding-left:35px">${esc(pn)} · ${g[c][pn].length}</div>${g[c][pn].map(adsLinhaLead).join('')}`).join('')}`).join('');
  }
  C.innerHTML = (html + (fil.length > 300 ? `<div class="nota">Mostrando 300 de ${fil.length}. A planilha leva todos.</div>` : '')) || '<div class="nota">Nenhum lead com esse filtro.</div>';
}
function leadsBaixar(){
  const fil = leadsFiltrados(); if (!fil.length){ toast('Nenhum lead para baixar.'); return; }
  const cel = v => '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
  const extras = [...new Set(fil.flatMap(l => Object.keys(l.campos || {}).filter(k => !/^(full_name|email|phone_number|nome|telefone|e-mail|radar|notas)$/i.test(k))))];
  const cab = ['Data', 'Hora', 'Cliente', 'Produto', 'Campanha', 'Anúncio', 'Nome', 'Telefone', 'E-mail', 'Status', 'Perfil (radar)', 'Nota (radar)', ...extras.map(k => k.replace(/_/g, ' '))];
  const linhas = fil.map(l => { const d = new Date(l.recebido_em);
    return [d.toLocaleDateString('pt-BR'), d.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }), (lpCliente(l) === 'Sem cliente' ? '' : lpCliente(l)), (lpProduto(l) || {}).nome || '', l.campanha_nome || '', l.ad_nome || '', l.nome || '', l.telefone || '', l.email || '', l.status || '', (lpRadar(l) || {}).perfil || '', lpRadar(l) ? (lpRadar(l).nota || 0) : '',
      ...extras.map(k => (l.campos || {})[k] ?? '')].map(cel).join(';'); });
  const csv = '﻿' + cab.map(cel).join(';') + '\r\n' + linhas.join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type:'text/csv;charset=utf-8' }));
  a.download = 'leads-' + (LP.cli ? LP.cli.replace(/[^\w]+/g, '-').toLowerCase() + '-' : '') + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast(fil.length + ' leads baixados.');
}
function abrirLeads(){
  (ADS.leads || []).forEach(l => { (VISTOS.anuncios = VISTOS.anuncios || {})[String(l.id)] = Date.now(); }); _salvarVistos(); pintarBolinhas();
  const campo = 'padding:8px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font-size:12px;min-width:0';
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:23px;font-weight:400">Leads</h3>
      <button class="btn" style="min-height:34px" onclick="leadsBaixar()">⬇ baixar planilha</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>${abasAds('leads')}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 6px">
      <select id="lpCli" style="${campo}" onchange="lpMudaCli(this.value)"><option value="">todos os clientes</option></select>
      <select id="lpProd" style="${campo};display:none" onchange="LP.prod=this.value;leadsPintar()"><option value="">todos os produtos</option></select>
      <select style="${campo}" onchange="LP.st=this.value;leadsPintar()"><option value="">todos os status</option>${['novo','em contato','convertido','descartado'].map(st => `<option${LP.st===st?' selected':''}>${st}</option>`).join('')}</select>
      <select style="${campo}" onchange="LP.pf=this.value;leadsPintar()" aria-label="Perfil do radar"><option value="">todos os perfis</option>${[['radar','só os do radar'],['investidor','investidor'],['morador','morador'],['canal','canal (corretor)'],['indefinido','perfil indefinido']].map(([v, r]) => `<option value="${v}"${LP.pf===v?' selected':''}>${r}</option>`).join('')}</select>
      <input type="date" style="${campo}" value="${LP.de}" onchange="LP.de=this.value;leadsPintar()" aria-label="De">
      <input type="date" style="${campo}" value="${LP.ate}" onchange="LP.ate=this.value;leadsPintar()" aria-label="Até">
      <input placeholder="buscar nome, telefone, campanha…" style="${campo};flex:1;min-width:140px" value="${esc(LP.q)}" oninput="LP.q=this.value;leadsPintar()">
    </div>
    <div style="display:flex;align-items:center;gap:8px;margin:0 0 6px;flex-wrap:wrap"><div id="lpVista" style="display:flex;gap:6px"></div><div class="nota" id="lpTot" style="margin:0;flex:1;min-width:140px">Buscando…</div></div>
    <div id="lpCorpo" style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain"><div class="nota">Buscando leads…</div></div>
  </div>`, true);
  if (LP.rows) leadsPintar(); leadsCarregar();
}
function abrirLead(id){
  const l = (ADS.leads || []).find(x => x.id === id) || (LP.rows || []).find(x => x.id === id); if (!l) return;
  marcarVisto('anuncios', String(l.id));
  const fone = String(l.telefone || '').replace(/\D/g, '');
  const extras = Object.entries(l.campos || {}).filter(([k, v]) => !/^(full_name|email|phone_number|nome|telefone|e-mail|radar|notas)$/i.test(k) && (v == null || typeof v !== 'object'));
  const rd = lpRadar(l), notas = Array.isArray((l.campos || {}).notas) ? l.campos.notas : [];
  const radarHtml = !rd ? '' : `<div style="margin:0 0 12px;padding:12px 14px;border:1px solid rgba(127,127,127,.3);border-radius:12px">
      <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:30px;font-weight:400;line-height:1">${Number(rd.nota) || 0}</b><span>${esc(RADAR_PERFIL[rd.perfil] || 'Radar')} · ${esc(rd.faixa || '')}</span>
        <span class="nota" style="margin:0;flex:1;text-align:right">intenção ${(rd.eixos || {}).intencao || 0}/45 · capacidade ${(rd.eixos || {}).capacidade || 0}/35 · momento ${(rd.eixos || {}).momento || 0}/20</span></div>
      ${[['empresa','Empresa'],['documento','CNPJ'],['cidade','Cidade'],['ticket','Faixa de valor']].map(([k, r]) => rd[k] ? `<div class="lead-campo"><span>${r}</span><b>${esc(rd[k])}</b></div>` : '').join('')}
      ${rd.perfil_url && /^https?:\/\//i.test(rd.perfil_url) ? `<div class="lead-campo"><span>Perfil</span><b><a href="${esc(rd.perfil_url)}" target="_blank" rel="noopener noreferrer" style="color:inherit">abrir</a></b></div>` : ''}
      <div class="nota" style="margin:10px 0 4px">Sinais (de onde veio cada dado)</div>
      ${(rd.sinais || []).map(s => `<div class="lead-campo"><span>${esc(String(s.tipo || '').replace(/_/g, ' '))}${s.por ? ' · ' + esc(s.por) : ''}</span><b>${esc(s.dado || '')}${s.url && /^https?:\/\//i.test(s.url) ? ` <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="color:inherit">fonte</a>` : ''}</b></div>`).join('')}
    </div>`;
  abrirJanela(`<div class="caixa invertida" style="padding:20px 18px 16px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:23px;font-weight:400">${esc(l.nome || 'Sem nome')}</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div class="nota" style="margin:4px 0 10px">${esc(l.clients?.name || '')}${l.campanha_nome ? ' · ' + esc(l.campanha_nome) : ''} · ${quando(l.recebido_em)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px">
      ${fone ? `<a class="btn cheio" style="background:var(--verde);text-decoration:none" href="https://wa.me/${fone}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
      ${l.email ? `<a class="btn" style="text-decoration:none" href="mailto:${esc(l.email)}">E-mail</a>` : ''}
      <select class="btn" onchange="mudarStatusLead('${esc(l.id)}', this.value)" aria-label="Status do lead">
        ${['novo','em contato','convertido','descartado'].map(st => `<option ${l.status===st?'selected':''}>${st}</option>`).join('')}</select>
    </div>
    ${radarHtml}
    ${l.telefone ? `<div class="lead-campo"><span>Telefone</span><b>${esc(l.telefone)}</b></div>` : ''}
    ${l.email ? `<div class="lead-campo"><span>E-mail</span><b>${esc(l.email)}</b></div>` : ''}
    ${extras.map(([k, v]) => `<div class="lead-campo"><span>${esc(k.replace(/_/g, ' '))}</span><b>${esc(v)}</b></div>`).join('')}
    ${notas.map(n => `<div class="lead-campo"><span>${esc(n.por || 'nota')}${n.quando ? ' · ' + quando(n.quando) : ''}</span><b>${esc(n.texto || '')}</b></div>`).join('')}
</div>`, false);
}
async function mudarStatusLead(id, status){
  const { error } = await sbR.from('meta_leads').update({ status }).eq('id', id);
  if (error){ toast('Não salvou: ' + error.message); return; }
  const l = (ADS.leads || []).find(x => x.id === id); if (l) l.status = status;
  const l2 = (LP.rows || []).find(x => x.id === id); if (l2) l2.status = status;
  toast('Lead: ' + status + '.'); render();
}
function abrirVinculoAds(){
  const contas = (ADS.dados?.contas || []);
  const ops = (clientesReais || []).filter(c => c.active !== false).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  abrirJanela(`<div class="caixa invertida" style="padding:20px 18px 16px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:23px;font-weight:400">De quem é cada conta</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div class="nota" style="margin:4px 0 8px">Ligue cada conta de anúncio ao cliente. Os números passam a aparecer com o nome dele.</div>
    ${contas.map(c => `<div class="ads-linha" id="adsc-${esc(c.conta)}" style="cursor:default"><div class="c"><div class="n">${esc(c.nome || c.conta)}</div><div class="d">${esc(c.empresa || c.conta)}</div></div>
      <select class="btn" onchange="vincularAds('${esc(c.conta)}', this.value)" aria-label="Cliente da conta">
        <option value="">— sem cliente —</option>${ops.map(o => `<option value="${esc(o.id)}" ${c.client_id===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select>
      <button class="acao-cab" style="color:var(--branco);opacity:.7" title="Esquecer esta conta" aria-label="Esquecer esta conta" onclick="adsEsquecerPerg('${esc(c.conta)}')">✕</button></div>`).join('')}
  </div>`, true);
}
function adsEsquecerPerg(conta){
  const el = document.getElementById('adsc-' + conta); if (!el) return;
  el.innerHTML = `<div class="c"><div class="d" data-pdq="1">Deseja realmente esquecer essa conta agora? Ela some daqui, mas continua possível de conectar de novo pelo login da Meta.</div></div>
    <button class="btn" onclick="abrirVinculoAds()">Cancelar</button>
    <button class="btn" style="font-weight:700" onclick="adsEsquecer('${conta}')">Esquecer</button>`;
}
async function adsEsquecer(conta){
  try { await adsFala({ acao:'esquecer', conta }); toast('Conta esquecida.'); ADS.em = 0; await carregarAds(true); abrirVinculoAds(); }
  catch(e){ toast('Não consegui: ' + e.message); }
}
async function vincularAds(conta, clientId){
  try { await adsFala({ acao:'vincular', conta, client_id: clientId || null }); toast('Vinculado.'); ADS.em = 0; carregarAds(true); }
  catch(e){ toast('Não salvou: ' + e.message); }
}
