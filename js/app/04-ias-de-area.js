// Pontodot · IAs de área (Campanhas e Social) (funções). Saiu do index.html na divisão por assunto; edite aqui.
function iaAbrir(cfg){
  if (IAC.chave !== cfg.chave) Object.assign(IAC, { chave:cfg.chave, hist:[], seg:0, custo:0 });
  IAC.cfg = cfg; const P = IA_PERS[cfg.pers];
  let d = document.getElementById('iaCamp'); if (!d){ d = document.createElement('div'); d.id = 'iaCamp'; document.body.appendChild(d); }
  d.innerHTML = `<div class="ia-h">${iaAv(cfg.pers, 44)}<div style="flex:1;min-width:0"><b>${esc(P.nome)}</b><small>${esc(P.papel)} · ${esc(cfg.sub || '')}</small></div>
      <span class="ia-rel" id="iaRel" title="Tempo e custo desta conversa">0s · US$ 0,00</span><button class="acao-cab" style="color:inherit" onclick="iaCampFecha()" aria-label="Fechar">✕</button></div>
    <div class="ia-m" id="iaMsgs"></div>
    <div class="ia-s" id="iaSug">${(cfg.sug || []).map(t => `<button onclick="iaCampEnviar(this.textContent)">${esc(t)}</button>`).join('')}</div>
    <form class="ia-f" onsubmit="event.preventDefault();iaCampEnviar()"><input id="iaIn" placeholder="${esc(P.placeholder)}" autocomplete="off"><button class="btn cheio" type="submit">Enviar</button></form>`;
  d.classList.add('aberto'); iaCampPinta(); setTimeout(() => document.getElementById('iaIn')?.focus(), 50);
}
function iaCampAbrir(conta, campId){
  const c = (ADS.dados?.contas||[]).find(x => x.conta === conta) || {}, camp = ((ADS.camps||{})[conta]||[]).find(x => x.id === campId) || {};
  iaAbrir({ chave:'c|' + conta + '|' + (campId||''), pers:'sumi', sub: camp.nome || c.cliente || c.nome || 'conta', sug: SUG_CAMP,
    fala:(q, historico) => adsFala({ acao:'perguntar', conta, campanha:campId || undefined, periodo:ADS.periodo, pergunta:q, historico }) });
}
function iaSocAbrir(id){
  const c = (SOC.dados || {})[id] || {};
  iaAbrir({ chave:'s|' + id, pers:'muru', sub: c.nome || 'conta', sug: SUG_SOC,
    fala:(q, historico) => socFala({ acao:'perguntar', id, periodo:SOC.periodo, pergunta:q, historico }) });
}
function iaCampFecha(){ document.getElementById('iaCamp')?.remove(); }
function iaCampPinta(){
  const M = document.getElementById('iaMsgs'); if (!M || !IAC.cfg) return; const P = IA_PERS[IAC.cfg.pers];
  M.innerHTML = (IAC.hist.length ? '' : `<div class="ia-b">${esc(P.boas)}</div>`)
    + IAC.hist.map(m => `<div class="ia-b ${m.r==='user'?'eu':''}">${iaFmt(m.t)}</div>`).join('') + (IAC.ocupada ? `<div class="ia-b">${esc(P.lendo)}</div>` : '');
  M.scrollTop = M.scrollHeight;
  const r = document.getElementById('iaRel'); if (r) r.textContent = `⏱ ${Math.round(IAC.seg)}s · US$ ${IAC.custo.toFixed(2).replace('.',',')}`;
  const s = document.getElementById('iaSug'); if (s) s.style.display = IAC.hist.length ? 'none' : '';
}
async function iaCampEnviar(txt){
  const inp = document.getElementById('iaIn'); const q = String(txt || (inp && inp.value) || '').trim(); if (!q || IAC.ocupada || !IAC.cfg) return;
  if (inp) inp.value = '';
  const historico = IAC.hist.map(m => ({ r:m.r, t:m.t })); IAC.hist.push({ r:'user', t:q }); IAC.ocupada = true; iaCampPinta();
  try { const j = await IAC.cfg.fala(q, historico);
    IAC.hist.push({ r:'assistant', t:j.resposta || '(sem resposta)' }); IAC.seg += j.segundos || 0; IAC.custo += j.custo_usd || 0; }
  catch(e){ IAC.hist.push({ r:'assistant', t:'Não consegui responder agora: ' + e.message }); }
  IAC.ocupada = false; iaCampPinta();
}
function alvoSet(a){ ALVO = a; CCMP.players = null; CCMP.ctx = null; CCMP.resp = null; CCMP.dados = {}; CMP.players = null; CMP.resp = null; CMP.dados = {}; }
function alvoCard(onLimpa){
  if (!ALVO) return '';
  const rot = { anuncio:'Anúncio', post:'Post', produto:'Produto' }[ALVO.tipo] || 'Foco';
  return `<div class="cmp-prog" style="border-style:solid;display:flex;gap:12px;align-items:flex-start">${ALVO.imagem ? `<img src="${esc(ALVO.imagem)}" referrerpolicy="no-referrer" alt="" style="width:64px;height:64px;border-radius:12px;object-fit:cover;flex:0 0 64px" onerror="this.remove()">` : ''}
    <div style="flex:1;min-width:0"><small class="nota" style="letter-spacing:.1em;text-transform:uppercase">Comparando só este ${rot.toLowerCase()}</small><div style="font-weight:500;margin:2px 0">${esc(ALVO.titulo || '')}</div>
    ${ALVO.texto ? `<div class="nota" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(ALVO.texto)}</div>` : ''}</div>
    <button class="acao-cab" style="color:var(--branco)" aria-label="Voltar para o cliente inteiro" title="Voltar para o cliente inteiro" onclick="${onLimpa}">✕</button></div>`;
}
function alvoChips(clientId, onPick, prods){
  const ps = (prods || []).filter(x => x.client_id === clientId); if (!ps.length) return '';
  return `<div class="nota" style="margin:10px 0 4px">Comparar o quê?</div><div class="ads-per" style="flex-wrap:wrap"><button class="${!ALVO ? 'on' : ''}" onclick="${onPick}(null)">Cliente inteiro</button>${ps.map(x => `<button class="${ALVO && ALVO.product_id === x.id ? 'on' : ''}" onclick="${onPick}('${esc(x.id)}')">${esc(x.name)}</button>`).join('')}</div>`;
}
function ccmpProduto(id){ const x = (ADS.prods || []).find(y => y.id === id); alvoSet(x ? { tipo:'produto', titulo:x.name, product_id:x.id, client_id:x.client_id } : null); ccmpPinta(); }
function cmpProduto(id){ const x = (SOC.prods || []).find(y => y.id === id); alvoSet(x ? { tipo:'produto', titulo:x.name, product_id:x.id, client_id:x.client_id } : null); cmpPinta(); if (CMP.slots.length) cmpLer(); }
function alvoAnuncio(i){
  const a = (CP.ads || [])[i]; if (!a) return; const c0 = (ADS.dados?.contas || []).find(x => x.conta === CP.conta) || {};
  alvoSet({ tipo:'anuncio', titulo:a.titulo || a.nome || 'Anúncio', texto:a.texto || '', imagem:a.imagem || a.miniatura || '', metricas:{ investido:a.gasto, leads:a.leads, cpl:a.cpl, ctr:a.ctr, alcance:a.alcance }, client_id:c0.client_id });
  if (c0.client_id) CCMP.sel = [c0.client_id]; fecharJanela(); setTimeout(abrirCompararCampanhas, 260);
}
async function alvoPost(i){
  const a = (CP.ads || [])[i], c = (SOC.dados || {})[CP.id] || {}; if (!a) return;
  alvoSet({ tipo:'post', titulo:`${c.nome || ''} · ${a.tipo || 'post'} de ${new Date(a.quando).toLocaleDateString('pt-BR')}`, texto:a.texto || '', imagem:a.imagem || '', metricas:{ curtidas:a.curtidas, comentarios:a.comentarios, formato:a.tipo }, client_id:c.client_id });
  fecharJanela(); await new Promise(r => setTimeout(r, 260)); await abrirComparar();
  const h = cmpH(c.nome); if (h && !CMP.slots.some(x => x.handle === h)){ CMP.slots.unshift({ handle:h, nome:c.nome, tipo:'cliente', avatar:c.avatar || null }); cmpLer(); }
}
function abrirCompararCampanhas(){
  if (!document.getElementById('cxCcmp')) abrirJanela('<div class="caixa invertida cp" style="padding:16px 18px 20px" id="cxCcmp"></div>', true);
  ccmpPinta();
}
function ccmpPinta(){
  const X = document.getElementById('cxCcmp'); if (!X) return;
  const contas = (ADS.dados?.contas || []).filter(c => !c.erro && c.client_id), por = {};
  contas.forEach(c => { const o = por[c.client_id] = por[c.client_id] || { id:c.client_id, nome:c.cliente || c.nome, gasto:0 }; o.gasto += c.gasto || 0; });
  const todos = Object.values(por).sort((a, b) => b.gasto - a.gasto); if (!CCMP.sel.length && todos.length) CCMP.sel = [todos[0].id];
  const tem = CCMP.sel.length > 0, vis = ccmpVisiveis(), podeIa = tem && !CCMP.pensa;
  pdMantemRolagem(X, () => { X.innerHTML = `<div class="cp-top">${voltaBtn('Campanhas', 'abrirTodasCampanhas()')}<span style="flex:1"></span>
      <button class="btn cp-b" onclick="pdfCompararCamp()" ${vis.length || CCMP.resp ? '' : 'disabled'} title="Imprimir o que está na tela">PDF</button>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    ${CCMP.pensa ? progHtml('A Sumi está avaliando o discurso comercial dos concorrentes…', '#18155F') : ''}
    ${CCMP.resp ? `<div class="cmp-resp"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span class="ia-rel" style="display:flex;align-items:center;gap:8px;flex:1">${iaAv('sumi', 26)} Sumi Sulo · ⏱ ${Math.round(CCMP.seg)}s · US$ ${CCMP.custo.toFixed(2).replace('.', ',')}</span><button class="btn cheio cp-b" onclick="ccmpVincula()">Criar nova estratégia para campanha</button></div>${docEd('camp')}</div>` : ''}
    <h3 style="margin:10px 0 2px;font-size:22px;font-weight:400">Estratégia IA</h3>
    <div class="ads-per" style="flex-wrap:wrap">${todos.map(o => `<button class="${CCMP.sel.includes(o.id) ? 'on' : ''}" onclick="ccmpToggle('${esc(o.id)}')">${esc(o.nome)}</button>`).join('')}</div>
    ${alvoCard('alvoSet(null);ccmpPinta()')}
    ${alvoChips(CCMP.sel[0], 'ccmpProduto', ADS.prods)}
    <div class="ads-sec">Empresas ou perfis de referência</div>
    <div style="display:flex;gap:8px"><input id="ccmpRef" class="cp-sel1" style="flex:1" placeholder="Busque uma conta de cliente ou cole o link do site, Instagram ou Facebook de um concorrente." onkeydown="if(event.key==='Enter')ccmpAdd()"><button class="btn cp-b" onclick="ccmpAdd()" ${CCMP.add ? 'disabled' : ''}>Adicionar</button></div>
    ${CCMP.add ? progHtml('Lendo a referência…', '#11BA98') : ''}
    <div class="ads-sec">O que você quer descobrir?</div>
    <textarea id="ccmpNotas" class="cp-sel1" rows="3" style="width:100%" placeholder="Conte o que gostaria de entender sobre a campanha do cliente ou o trabalho dos concorrentes." onchange="CCMP.notas=this.value">${esc(CCMP.notas || '')}</textarea>
    <div class="ads-sec">Foco da análise</div>
    <input id="ccmpFoco" class="cp-sel1" style="width:100%" placeholder="Exemplos de foco incluem títulos, ganchos de vídeo, criativos e discurso comercial." value="${esc(CCMP.foco || '')}" onchange="CCMP.foco=this.value">
    <div class="ia-inv"><div class="ia-inv-t">Experiências IA de Catum</div><div class="ia-inv-g">
      <div class="ia-inv-c" data-ajuda="ia_tumi">${iaAv('tumi', 52)}<b>1 · Tumi procura concorrentes reais</b><span>Olha a ficha e os produtos do cliente e pesquisa na web quem disputa o mesmo público.</span><button class="btn cheio cp-b" onclick="ccmpPrep()" ${CCMP.tumi || CCMP.prep || !tem ? 'disabled' : ''}>Pedir ao Tumi os concorrentes</button><em>${(CCMP.players || []).length ? (CCMP.players || []).length + ' referências encontradas, listadas abaixo para você conferir.' : 'Entrega: a lista de referências para conferir antes da análise.'}</em></div>
      <div class="ia-inv-c">${iaAv('sumi', 52)}<b>2 · Sumi avalia e propõe ideias</b><span>Usa o formulário acima e as referências do Tumi para analisar comunicação e criativos conforme o foco escolhido.</span><button class="btn cheio cp-b" onclick="ccmpDirecao()" ${podeIa ? '' : 'disabled'}>Avaliar e gerar ideia</button><em>${CCMP.resp ? 'Documento de estratégia pronto, no alto da tela.' : 'Entrega: recomendações no documento de estratégia.'}</em></div>
      <div class="ia-inv-c"><span style="width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#C2410C;color:#fff;font-size:20px;flex:0 0 52px">M</span><b>3 · Chamar meu Muse</b><span>Leva o contexto desta estratégia para o seu Muse, na caixa de conversa, para você continuar com ele.</span><button class="btn cheio cp-b" onclick="ccmpMuse()" ${tem ? '' : 'disabled'}>Chamar meu Muse</button><em>Entrega: mensagem pronta com cliente, foco, referências e estratégia.</em></div>
    </div></div>
    ${CCMP.ctx ? `<div class="cmp-prog" style="border-style:solid"><div style="display:flex;gap:10px;align-items:flex-start" data-ajuda="ia_tumi">${iaAv('tumi', 28)}<div style="flex:1;min-width:0"><b>Antes de buscar, o Tumi vai usar o que já temos de ${esc(CCMP.ctx.cliente)}:</b>
      <div class="nota" style="margin:6px 0 0;line-height:1.5">Produtos: ${CCMP.ctx.produtos.length ? esc(CCMP.ctx.produtos.join(', ')) : '<b>nenhum cadastrado</b>'}<br>Ficha do cliente: ${CCMP.ctx.tem_ficha ? 'encontrada' + (CCMP.ctx.trecho ? ' — “' + esc(CCMP.ctx.trecho) + '…”' : '') : '<b>não encontrada</b>'}</div>
      ${!CCMP.ctx.produtos.length && !CCMP.ctx.tem_ficha ? '<div class="nota" style="margin:6px 0 0;color:var(--rosa)">Sem ficha nem produto, a busca fica genérica. Acrescente a praça e o produto em “Mais detalhes”, ou cadastre o produto.</div>' : ''}
      <input id="ccmpExtra" class="cp-sel1" style="width:100%;margin-top:8px" placeholder="Acrescentar algo (opcional): praça, ticket, público…" value="${esc(CCMP.notas || '')}">
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn cheio cp-b" onclick="ccmpTumi()">Buscar concorrentes</button><button class="btn cp-b" onclick="CCMP.ctx=null;ccmpPinta()">Cancelar</button></div></div></div></div>` : ''}
    ${CCMP.prep ? progHtml('O Tumi está olhando a ficha e os produtos do cliente…', '#11BA98') : ''}
    ${CCMP.tumi ? progHtml('O Tumi está pesquisando concorrentes na web…', '#11BA98') : ''}
    ${CCMP.msg ? `<div class="nota" style="margin:8px 0;color:var(--rosa)">${esc(CCMP.msg)}</div>` : ''}
    ${CCMP.obs && CCMP.players ? `<div class="cmp-prog" style="border-style:solid;display:flex;gap:10px" data-ajuda="ia_tumi">${iaAv('tumi', 26)}<div class="nota" style="line-height:1.5;margin:0"><b>Leitura do Tumi:</b> ${esc(CCMP.obs)}</div></div>` : ''}
    ${tem && (CCMP.players || ALVO) ? ccmpGrade() : ''}`; });
}
function ccmpMuse(){
  const c = $('#campo'); if (!c) { toast('Abra a caixa de conversa da PD para chamar o seu Muse.'); return; }
  const refs = (CCMP.players || []).map(p => p.nome).join(', ');
  c.value = 'Muse, vamos continuar a estratégia de campanha de ' + (ccmpCliente() || 'este cliente') + '.\n' + (CCMP.notas ? 'O que quero descobrir: ' + CCMP.notas + '\n' : '') + (CCMP.foco ? 'Foco da análise: ' + CCMP.foco + '\n' : '') + (refs ? 'Referências: ' + refs + '\n' : '') + (CCMP.resp ? '\nEstratégia da Sumi:\n' + String(CCMP.resp).slice(0, 2500) : '');
  c.dispatchEvent(new Event('input', { bubbles:true })); c.focus(); toast('Contexto colocado na caixa de conversa. Revise e envie.');
}
function ccmpCliente(){ const c = (ADS.dados?.contas || []).find(x => x.client_id === CCMP.sel[0]); return c ? (c.cliente || c.nome) : ''; }
function ccmpVisiveis(){ return (CCMP.players || []).filter(p => CCMP.votos[ccmpVk(p.nome)] !== -1); }
function ccmpImg(p){ const d = CCMP.dados[p.instagram]; return (p.pagina && p.pagina.imagem) || (d && !d.erro && ((d.top || [])[0] || {}).imagem) || (d && d.avatar) || ''; }
function ccmpVotoBtns(p, i){ const v = CCMP.votos[ccmpVk(p.nome)];
  return `<span class="vt"><button class="${v === 1 ? 'on' : ''}" title="Acertou: busque mais assim" aria-label="Joinha para cima" onclick="event.stopPropagation();ccmpVoto(${i},1)">👍</button><button title="Não tem a ver: tira da lista e o Tumi aprende" aria-label="Joinha para baixo" onclick="event.stopPropagation();ccmpVoto(${i},-1)">👎</button></span>`; }
function ccmpPosts(p){ const d = CCMP.dados[p.instagram]; if (!d || d.erro) return '';
  const ps = d.parecidos && d.parecidos.length ? d.parecidos : (d.top || []);
  return `<div class="kv"><small>Instagram @${esc(d.usuario || p.instagram)}</small><b>${nf(d.seguidores)} seguidores · ${String(d.por_semana).replace('.', ',')} posts/sem${d.engajamento != null ? ' · ' + String(d.engajamento).replace('.', ',') + '% eng.' : ''}</b></div>
    <div class="nota" style="margin:8px 0 0">${d.parecidos && d.parecidos.length ? 'Posts mais parecidos com o seu:' : 'Posts que mais engajaram:'}</div>
    ${ps.map(t => `<div class="ccr open">${t.imagem ? `<img src="${esc(t.imagem)}" referrerpolicy="no-referrer" alt="" title="Clique para ampliar" onclick="event.stopPropagation();ccZoom(this.src)" onerror="this.remove()">` : ''}<div class="tx">${esc(t.texto || '(sem legenda)')}</div><div class="nm">${t.curtidas != null ? '♥ ' + nf(t.curtidas) : ''} · 💬 ${nf(t.comentarios)} · ${esc(t.tipo)}</div></div>`).join('')}`; }
function ccZoom(src){ if (!src) return; document.getElementById('ccZoom')?.remove(); const z = document.createElement('div'); z.id = 'ccZoom'; z.onclick = () => z.remove();
  z.innerHTML = `<img src="${esc(src)}" referrerpolicy="no-referrer" alt=""><button class="acao-cab" aria-label="Fechar" onclick="document.getElementById('ccZoom').remove()">✕</button>`; document.body.appendChild(z); }
function ccmpCorpo(p){   // tudo o que a pesquisa trouxe sobre UM concorrente
  const pg = p.pagina, tumi = [p.oferta && ['Oferta', p.oferta], p.preco && ['Ticket', p.preco], p.angulo && ['Ângulo', p.angulo], p.praca && ['Praça', p.praca], p.por_que && ['Por que', p.por_que]].filter(Boolean);
  const imgs = pg ? (pg.imagens && pg.imagens.length ? pg.imagens : (pg.imagem ? [pg.imagem] : [])) : [], capa = imgs[0] || ccmpImg(p);
  const chips = pg ? [].concat((pg.precos || []).map(x => '💰 ' + x), (pg.metragens || []).map(x => '📐 ' + x)) : [];
  return `${capa ? `<img class="ccimg" src="${esc(capa)}" referrerpolicy="no-referrer" alt="" title="Clique para ampliar" onclick="ccZoom(this.src)" onerror="this.remove()">` : ''}
    ${imgs.length > 1 ? `<div class="ccth">${imgs.slice(1, 7).map(u => `<img src="${esc(u)}" referrerpolicy="no-referrer" alt="" onclick="ccZoom(this.src)" onerror="this.remove()">`).join('')}</div>` : ''}
    ${pg ? `<div class="kv"><small>Página deles</small><b>${esc(pg.titulo || p.nome)}</b></div>${pg.descricao ? `<div class="nota" style="margin:2px 0 6px;line-height:1.5">${esc(pg.descricao)}</div>` : ''}
      ${(pg.chamadas || []).length ? `<div class="nota" style="margin:2px 0 6px;line-height:1.5">${pg.chamadas.map(c => '“' + esc(c) + '”').join('<br>')}</div>` : ''}
      ${chips.length ? `<div class="tg">${chips.map(c => `<span class="cp-chip">${esc(c)}</span>`).join('')}</div>` : ''}
      ${(pg.condicoes || []).length ? `<div class="kv" style="display:block"><small>Condições</small><ul class="ccul">${pg.condicoes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
      ${(pg.diferenciais || []).length ? `<div class="kv" style="display:block"><small>Diferenciais</small><ul class="ccul">${pg.diferenciais.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
      ${pg.texto ? `<div class="ccr open" style="border:0;cursor:default"><div class="tx" style="padding:0">${esc(pg.texto)}</div></div>` : ''}` : '<div class="nota">Não consegui ler a página deles.</div>'}
    ${tumi.map(([k, v]) => `<div class="kv"><small>${k}</small><b style="font-weight:400">${esc(v)}</b></div>`).join('')}
    ${ccmpPosts(p)}
    ${pg && pg.whatsapp ? `<div class="nota" style="margin:6px 0 0">WhatsApp comercial público: ${esc(pg.whatsapp)}</div>` : ''}
    ${p.site ? `<div class="nota" style="margin:6px 0 0"><a href="${esc(p.site)}" target="_blank" rel="noopener" style="color:inherit">${esc(p.site.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60))}</a></div>` : ''}`;
}
function ccmpDentro(){ const f = CCMP.fora || {}; return ccmpVisiveis().map((p, i) => ({ p, i })).filter(x => !f[ccmpVk(x.p.nome)]).slice(0, 5); }
function ccmpFora(i){ const p = ccmpVisiveis()[i]; if (!p) return; CCMP.fora = CCMP.fora || {}; const k = ccmpVk(p.nome), dentro = ccmpDentro().some(x => x.i === i);
  if (!dentro && ccmpDentro().length >= 5){ toast('A montagem comporta 5 referências. Tire uma para colocar esta.'); return; } CCMP.fora[k] = dentro; ccmpPinta(); }
function ccmpAbre(i){ const p = ccmpVisiveis()[i]; if (!p) return; const k = ccmpVk(p.nome); CCMP.aberto = CCMP.aberto || {}; CCMP.aberto[k] = !CCMP.aberto[k]; ccmpPinta(); }
function ccmpAjustaFora(){ CCMP.fora = CCMP.fora || {}; ccmpVisiveis().forEach((p, i) => { if (i >= 5) CCMP.fora[ccmpVk(p.nome)] = true; }); }
function ccmpGrade(){   // escolher quem entra (vendo o detalhe) + até 5 referências lado a lado + o seu
  const vis = ccmpVisiveis().map((p, i) => ({ p, i })), dentro = ccmpDentro(), resto = [];
  const cor = ['#2f9e6b','#11BA98','#4c7dff','#e59a2f','#e0526b'], cn = ccmpCliente(), prods = (ADS.prods || []).filter(x => x.client_id === CCMP.sel[0]).map(x => x.name);
  const seu = `<div class="cmp-col" style="border-top:3px solid #fff"><div class="h">${logoCliente(cn, 30)}<div style="min-width:0"><b>${esc(cn)}</b><small>o seu${ALVO ? ' · ' + esc(ALVO.tipo) : ''}</small></div></div>
    ${ALVO && ALVO.imagem ? `<img class="ccimg" src="${esc(ALVO.imagem)}" referrerpolicy="no-referrer" alt="" title="Clique para ampliar" onclick="ccZoom(this.src)" onerror="this.remove()">` : ''}
    ${ALVO ? `<div class="kv"><small>${esc(ALVO.tipo)}</small><b>${esc(ALVO.titulo || '')}</b></div>${ALVO.texto ? `<div class="ccr open" style="border:0;cursor:default"><div class="tx" style="padding:0">${esc(ALVO.texto)}</div></div>` : ''}${ALVO.metricas ? `<div class="nota">${Object.entries(ALVO.metricas).filter(([, v]) => v != null && v !== '').map(([k, v]) => esc(k) + ': ' + esc(String(v))).join(' · ')}</div>` : ''}` : ''}
    ${prods.length && !ALVO ? `<div class="kv"><small>Produtos</small><b style="font-weight:400">${esc(prods.join(', '))}</b></div>` : ''}</div>`;
  const cols = dentro.map((x, n) => `<div class="cmp-col" style="border-top:3px solid ${cor[n % 5]}"><div class="h"><div style="min-width:0;flex:1"><b>${esc(x.p.nome)}</b><small>${esc([x.p.tipo, x.p.tipologia].filter(Boolean).join(' · '))}</small></div>${ccmpVotoBtns(x.p, x.i)}<button class="vt-x" title="Tirar da grade" aria-label="Tirar da grade" onclick="ccmpFora(${x.i})">✕</button></div>${ccmpCorpo(x.p)}</div>`).join('');
  const nc = dentro.length + 1, rej = (CCMP.players || []).length - vis.length;
  const escolha = vis.length ? `<div class="ads-sec">Quem entra na comparação (${dentro.length}/5)</div><div class="nota" style="margin:0 0 6px">Abra o detalhe de cada um para decidir. Coloque e tire à vontade antes de fechar a montagem.</div>
    <div class="cmp-pl">${vis.map(x => { const k = ccmpVk(x.p.nome), aberto = (CCMP.aberto || {})[k], dentroX = dentro.some(d => d.i === x.i), img = ccmpImg(x.p), pg = x.p.pagina || {};
      return `<div class="cmp-p" style="flex-direction:column;align-items:stretch"><div style="display:flex;gap:10px;align-items:center">
        ${img ? `<img src="${esc(img)}" referrerpolicy="no-referrer" alt="" style="width:48px;height:48px;border-radius:10px;object-fit:cover;flex:0 0 48px;cursor:zoom-in" onclick="ccZoom(this.src)" onerror="this.remove()">` : ''}
        <div style="flex:1;min-width:0"><b>${esc(x.p.nome)}</b> <span class="cp-chip">${esc(x.p.tipologia || x.p.tipo || 'concorrente')}</span> <small class="nota">${esc(x.p.praca || '')}</small>
          <div class="nota" style="margin:2px 0 0">${esc(pg.descricao || x.p.oferta || x.p.por_que || '')}</div></div>
        ${ccmpVotoBtns(x.p, x.i)}<button class="btn cp-b" onclick="ccmpAbre(${x.i})">${aberto ? 'Fechar detalhe' : 'Ver detalhe'}</button><button class="btn ${dentroX ? 'cheio ' : ''}cp-b" onclick="ccmpFora(${x.i})">${dentroX ? '✓ Na montagem' : '+ Colocar'}</button></div>
        ${aberto ? `<div style="padding:10px 2px 2px">${ccmpCorpo(x.p)}</div>` : ''}</div>`; }).join('')}</div>` : '';
  return `${escolha}<div class="ads-sec">Lado a lado</div>
    <div class="nota" style="margin:0 0 4px">Clique numa imagem para ampliar. Toque num texto para abrir inteiro.</div>
    <div class="cmp-cols" style="grid-template-columns:repeat(${nc},minmax(${nc > 3 ? 230 : 260}px,1fr));overflow-x:auto;scrollbar-width:thin">${seu}${cols}</div>
    
    ${rej ? `<div class="nota" style="margin:6px 0">${rej} tirado${rej > 1 ? 's' : ''} por você. O Tumi não traz de novo.</div>` : ''}
    ${vis.length ? '<div class="nota" style="margin:6px 0 0">Anúncio pago de concorrente a Meta não libera pela API no Brasil. O que entra aqui é público: página do empreendimento (imagem, texto, preço, condições) e posts do Instagram.</div>' : ''}`;
}
async function ccmpAdd(){
  const el = document.getElementById('ccmpRef'), v = (el && el.value || '').trim(); if (!v || CCMP.add) return; CCMP_SALVA(); CCMP.add = true; CCMP.msg = ''; ccmpPinta(); progIni();
  try { const j = await adsFala({ acao:'referencia', valor:v }), c = j.concorrente; c.manual = true; CCMP.players = (CCMP.players || []).filter(x => x.nome !== c.nome).concat([c]); ccmpAjustaFora(); }
  catch(e){ CCMP.msg = e.message; }
  progFim(); CCMP.add = false; ccmpPinta(); ccmpLer();
}

// SUBIR CAMPANHA EM 3 PASSOS: 1 material, 2 conta e produto, 3 plano da Sumi (o que já existia fica igual, só ganhou ordem)
function lcPassos(){
  const n = LC.passo || 1, ok = { 1: !!(LC.tarefa || LC.zip || (LC.setups || []).length || LC.plano), 2: !!(LC.conta && LC.opc), 3: !!LC.plano };
  const b = (i, t) => `<button class="btn cp-b ${n === i ? 'cheio' : ''}" style="flex:1;min-width:120px" onclick="lcPasso(${i})">${i} · ${t}${ok[i] && n !== i ? ' ✓' : ''}</button>`;
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 12px">${b(1, 'Selecionar o material')}${b(2, 'Escolher conta e produto')}${b(3, 'Revisar o plano da Sumi')}</div>`;
}
function lcPasso(i){ LC.passo = i; LC.msg = ''; lcPinta(); }
function lcAvanca(i, txt){ return `<div style="margin:12px 0 0"><button class="btn cheio cp-b" onclick="lcPasso(${i})">${txt}</button></div>`; }
function lcTarefasBusca(q){
  const x = semAcento(String(q || '')).toLowerCase(); if (x.length < 2) return [];
  return (aindaNao(() => tasksReais, []) || []).filter(t => t.status !== 'ENTREGUE' && semAcento((t.id + ' ' + (t.action || '') + ' ' + ((t.clients || {}).name || '') + ' ' + ((t.products || {}).name || '')).toLowerCase()).includes(x)).slice(0, 8);
}
function lcTarefaUsar(id){
  const t = (tasksReais || []).find(x => x.id === id); if (!t) return;
  LC.tarefa = { id: t.id, titulo: t.action || '', cliente: (t.clients || {}).name || '' }; LC.busca = '';
  if (t.client_id && t.client_id !== LC.cid){ LC.cid = t.client_id; LC.conta = ''; LC.opc = null; LC.pagina = ''; LC.formulario = ''; LC.pixel = ''; LC.pecas = []; const c = (ADS.dados?.contas || []).find(z => !z.erro && z.client_id === LC.cid); if (c) LC.conta = c.conta; }
  if (t.product_id) LC.pid = t.product_id; LC.setups = null; LC.msg = '';
  lcPinta(); if (LC.conta && !LC.opc) lcOpcoes(); lcSetups();
}
function lcTarefaTira(){ LC.tarefa = null; lcPinta(); }
function lcPasso1(){
  const ss = LC.setups || [], t = LC.tarefa;
  const falta = []; if (LC.zip && !LC.zip.xls) falta.push('o Excel de setup dentro do ZIP'); if (t || ss.length || LC.plano){ if (!ss.length && !LC.plano) falta.push('o Excel de setup da campanha'); if (LC.opc && !(LC.pecas || []).length) falta.push('peças aprovadas com arte'); if (!LC.conta) falta.push('a conta de anúncio (passo 2)'); }
  const achados = t ? (ss.length ? ss.length + ' setup' + (ss.length === 1 ? '' : 's') + ' (Excel)' : 'nenhum Excel de setup') + ' · ' + ((LC.pecas || []).length ? (LC.pecas || []).length + ' peça' + (LC.pecas.length === 1 ? '' : 's') + ' aprovada' + (LC.pecas.length === 1 ? '' : 's') : 'peças ainda não lidas') : '';
  const bus = lcTarefasBusca(LC.busca);
  const z = LC.zip, zf = z ? [z.xls ? '' : 'o Excel de setup', z.img + z.vid ? '' : 'imagens ou vídeos'].filter(Boolean) : [];
  const zipBloco = `<div class="cmp-prog" style="margin:8px 0"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1;min-width:150px">Enviar arquivo ZIP</b><label class="btn cp-b" style="cursor:pointer">${LC.zipBusy ? 'Lendo o ZIP…' : 'Escolher ZIP'}<input type="file" accept=".zip" style="display:none" onchange="lcZip(this)"></label></div><div class="msg" style="margin:4px 0 0">ZIP com as imagens, os vídeos e o Excel de setup da campanha. Eu confiro o conteúdo e aponto o que falta antes de avançar.</div>${z ? `<div class="nota" style="margin-top:6px"><b>${esc(z.nome)}</b>: ${z.img} imagem${z.img === 1 ? '' : 'ns'}, ${z.vid} vídeo${z.vid === 1 ? '' : 's'}, ${z.xls} Excel${z.outros ? ', ' + z.outros + ' outro' + (z.outros === 1 ? '' : 's') + ' arquivo' + (z.outros === 1 ? '' : 's') : ''}.${zf.length ? ' <b>Falta:</b> ' + zf.join('; ') + '.' : ' Conteúdo completo.'}</div>` : ''}</div>`;
  return zipBloco + `<div class="cmp-prog" style="margin:8px 0"><b>Buscar tarefa existente</b><div class="msg" style="margin:2px 0 6px">Escolha a tarefa que já tem planejamento e criativos prontos. Não precisa enviar nada de novo.</div>
      ${t ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:0"><b>${esc(t.id)}</b> ${esc(t.titulo)}<div class="nota">${esc(t.cliente)} · ${esc(achados)}</div></div><button class="btn cp-b" onclick="lcTarefaTira()">Trocar tarefa</button></div>`
        : `<input class="cp-sel1" id="lcBusca" placeholder="Código SD, cliente ou nome da tarefa" value="${esc(LC.busca || '')}" oninput="LC.busca=this.value;lcBuscaPinta()">
           <div id="lcBuscaRes">${bus.map(x => `<div class="lc-set" style="display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid rgba(127,127,127,.2)"><div style="flex:1;min-width:0"><b>${esc(x.id)}</b> ${esc(x.action || '')}<div class="nota">${esc((x.clients || {}).name || '')}</div></div><button class="btn cp-b" onclick="lcTarefaUsar('${esc(x.id)}')">Usar</button></div>`).join('')}</div>`}
    </div>
    ${lcSetupBloco()}
    ${(t || ss.length || LC.plano) ? `<div class="cmp-prog" style="margin:8px 0"><b>Conferência</b>${falta.length ? `<div class="nota" style="margin-top:4px">Falta: ${falta.map(esc).join('; ')}.</div>` : '<div class="nota" style="margin-top:4px">Material completo para avançar.</div>'}</div>` : ''}
    ${lcAvanca(2, 'Continuar para conta e produto')}`;
}
function lcBuscaPinta(){ const el = document.getElementById('lcBuscaRes'); if (!el) return; const bus = lcTarefasBusca(LC.busca);
  el.innerHTML = bus.map(x => `<div class="lc-set" style="display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid rgba(127,127,127,.2)"><div style="flex:1;min-width:0"><b>${esc(x.id)}</b> ${esc(x.action || '')}<div class="nota">${esc((x.clients || {}).name || '')}</div></div><button class="btn cp-b" onclick="lcTarefaUsar('${esc(x.id)}')">Usar</button></div>`).join(''); }
function abrirSubirCampanha(cid, doc, docId, pid){
  if (cid) LC.cid = cid; if (doc) { LC.doc = doc; LC.docId = docId || null; LC.plano = null; } if (pid) LC.pid = pid;
  if (!LC.conta){ const c = (ADS.dados?.contas || []).find(x => !x.erro && x.client_id === LC.cid); if (c) LC.conta = c.conta; }
  if (!document.getElementById('cxLc')) abrirJanela('<div class="caixa invertida cp sem-ajuda" style="padding:16px 18px 20px" id="cxLc"></div>', true);
  LC.feito = null; LC.msg = ''; LC.passo = (doc ? 3 : 1); LC.tarefa = null; lcPinta(); if (LC.conta && !LC.opc) lcOpcoes(); lcLista(); lcSetups();
}
function lcPinta(){
  const X = document.getElementById('cxLc'); if (!X) return; const o = LC.opc, pl = LC.plano, cn = (clientesReais.find(c => c.id === LC.cid) || {}).name || '';
  const contas = (ADS.dados?.contas || []).filter(c => !c.erro), prods = (ADS.prods || []).filter(x => x.client_id === LC.cid);
  const pronto = !!(LC.conta && o && LC.pagina && pl && (pl.conjuntos || []).length && (pl.anuncios || []).length && pl.anuncios.every(a => a.peca_id) && !LC.carreg);
  const sel = (id, val, ops, on, extra) => `<select class="cp-sel1" id="${id}" onchange="${on}" ${extra || ''}>${ops.map(([v, t]) => `<option value="${esc(String(v))}" ${String(v) === String(val) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const inp = (val, on, ph, tipo) => `<input class="cp-sel1" type="${tipo || 'text'}" value="${esc(val == null ? '' : String(val))}" placeholder="${esc(ph || '')}" onchange="${on}">`;
  const sec = t => `<div class="ads-sec">${t}</div>`;
  const obj = pl ? pl.campanha.objetivo : 'OUTCOME_LEADS';
  pdMantemRolagem(X, () => { X.innerHTML = `<div class="cp-top">${voltaBtn('Campanhas', 'abrirTodasCampanhas()')}<span style="flex:1"></span>
      ${LC.feito ? `<a class="btn cp-b" href="${esc(LC.feito.link)}" target="_blank" rel="noopener">Ver no Gerenciador</a>${ehAdmin() ? `<button class="btn cheio cp-b" onclick="lcPlay('${esc(LC.feito.id || '')}')" ${LC.carreg || !LC.confirmo ? 'disabled' : ''}>▶ Dar play</button>` : ''}`
        : (pronto ? `<button class="btn cheio cp-b" onclick="lcSubir()" title="Cria campanha, conjuntos e anúncios na Meta, tudo PAUSADO">${iaAv('sumi', 20)}<span style="margin-left:6px">Criar pausado na Meta</span></button>` : '')}
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <h3 style="margin:10px 0 8px;font-size:22px;font-weight:400">Subir campanha ${cn ? `<span class="cp-chip" style="vertical-align:middle">${esc(cn)}</span>` : ''}</h3>
    ${lcPassos()}
    ${(LC.passo||1)===1 ? lcPasso1() : ''}
    ${LC.carreg ? progHtml(LC.carreg, '#18155F') : ''}${LC.msg ? `<div class="nota" style="margin:8px 0;color:var(--rosa)">${esc(LC.msg)}</div>` : ''}
    ${LC.feito ? `<div class="cmp-prog" style="border-style:solid"><b>Criado na Meta, pausado.</b> ${LC.feito.conjuntos} conjunto${LC.feito.conjuntos === 1 ? '' : 's'} · ${LC.feito.anuncios} anúncio${LC.feito.anuncios === 1 ? '' : 's'} · ${LC.feito.segundos}s${LC.feito.registro ? '' : ' · <span style="color:var(--rosa)">não ficou registrado na plataforma (rode o SQL v161)</span>'}
      ${LC.feito.estado === 'ativa' ? '<div style="margin-top:6px;color:var(--verde,#1f8a55)"><b>No ar.</b></div>' : ehAdmin() ? `<label class="nota" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" ${LC.confirmo ? 'checked' : ''} onchange="LC.confirmo=this.checked;lcPinta()"> Confirmo que o cliente aprovou o investimento e as peças, e que a conta tem pagamento ativo na Meta.</label>` : '<div class="nota" style="margin-top:6px">Peça a um admin para dar o play.</div>'}</div>` : ''}

    ${(LC.passo||1)===2 ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div><small class="nota">Conta de anúncio</small>${sel('lcConta', LC.conta, [['', 'Escolher…']].concat(contas.map(c => [c.conta, (c.cliente || c.nome) + ' · ' + c.nome])), 'lcConta(this.value)')}</div>
      <div><small class="nota">Produto</small>${sel('lcProd', LC.pid, [['', 'Cliente inteiro']].concat(prods.map(p => [p.id, p.name])), 'LC.pid=this.value')}</div>
      ${o ? `<div><small class="nota">Página do Facebook (assina o anúncio)</small>${sel('lcPag', LC.pagina, [['', 'Escolher…']].concat(o.paginas.map(p => [p.id, p.nome + (p.ig ? ' · @' + p.ig : '') + (o.paginas_cliente.some(x => x.id === p.id) ? ' ✓ do cliente' : '')])), 'lcPagina(this.value)')}</div>
      <div><small class="nota">Instagram</small><div class="cp-sel1" style="opacity:.8">${esc((o.paginas.find(p => p.id === LC.pagina) || {}).ig ? '@' + (o.paginas.find(p => p.id === LC.pagina) || {}).ig : 'vem junto da Página')}</div></div>
      <div><small class="nota">Formulário instantâneo (leads)</small>${sel('lcForm', LC.formulario, [['', 'Nenhum']].concat(o.formularios.filter(f => !LC.pagina || f.pagina === LC.pagina).map(f => [f.id, f.nome])), 'LC.formulario=this.value;lcPinta()')}</div>
      <div><small class="nota">WhatsApp do cliente (com DDI, só números)</small>${inp(LC.whatsapp, 'LC.whatsapp=this.value.replace(/\\D/g,\'\');lcPinta()', '5519999999999')}</div>
      <div><small class="nota">Link de destino (site / LP)</small>${inp(LC.link, 'LC.link=this.value.trim();lcPinta()', 'https://…')}</div>
      <div><small class="nota">Pixel</small>${sel('lcPix', LC.pixel, [['', 'Nenhum']].concat(o.pixels.map(p => [p.id, p.name])), 'LC.pixel=this.value')}</div>
      <div style="grid-column:1/-1" class="nota">Conta ${o.conta.ativa ? 'ativa' : '<b style="color:var(--rosa)">inativa</b>'} · ${o.conta.moeda} · pagamento: ${o.conta.pagamento ? esc(o.conta.pagamento) : '<b style="color:var(--rosa)">não cadastrado na Meta</b>'}${o.conta.orcamento_minimo ? ' · orçamento mínimo por dia: ' + brl(o.conta.orcamento_minimo, o.conta.moeda) : ''}${o.conta.fuso ? ' · fuso ' + esc(o.conta.fuso) : ''}</div>` : ''}
    </div>
      ${lcAvanca(3, 'Continuar para o plano da Sumi')}` : ''}
    ${(LC.passo||1)===3 ? `${sec('Plano da Sumi')}
    ${pl ? '' : `<div class="nota" style="margin:0 0 6px">A Sumi recebe o documento final de estratégia (já com a sua mão) e entrega o plano da campanha: conjuntos, públicos, horários e anúncios. Você confere e ajusta tudo aqui; só depois cria na Meta, pausado.</div>
      <textarea class="cp-sel1" rows="4" placeholder="Cole aqui o documento, ou abra pelo botão 'Subir na Meta' do próprio documento." onchange="LC.doc=this.value">${esc(LC.doc || '')}</textarea>
      <div style="margin:8px 0"><button class="btn cheio cp-b" onclick="lcPlano()" ${LC.doc && LC.conta && !LC.carreg ? '' : 'disabled'}>${iaAv('sumi', 20)}<span style="margin-left:6px">Pedir o plano à Sumi</span></button></div>`}
    ${pl ? `<div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:8px">
      <div><small class="nota">Nome</small>${inp(pl.campanha.nome, 'LC.plano.campanha.nome=this.value')}</div>
      <div><small class="nota">Objetivo</small>${sel('lcObj', obj, Object.entries(o ? o.objetivos : { OUTCOME_LEADS:'Leads' }), 'LC.plano.campanha.objetivo=this.value;lcPinta()')}</div>
      <div><small class="nota">Início</small>${inp(pl.campanha.inicio, 'LC.plano.campanha.inicio=this.value', '', 'date')}</div>
      <div><small class="nota">Fim (opcional)</small>${inp(pl.campanha.fim, 'LC.plano.campanha.fim=this.value', '', 'date')}</div></div>
      ${pl.campanha.obs ? `<div class="nota" style="margin:6px 0">${iaAv('sumi', 18)} ${esc(pl.campanha.obs)}</div>` : ''}
      <div class="nota" style="margin:6px 0">Imóvel é categoria especial na Meta (HOUSING): idade fica 18–65+, sem gênero e raio mínimo de 24 km. A plataforma já ajusta.</div>
      <div style="margin:6px 0"><button class="btn cp-b" onclick="LC.plano=null;lcPinta()">Refazer plano</button></div>

      ${sec('Conjuntos e públicos')}
      ${pl.conjuntos.map((cj, i) => { const pb = cj.publico = cj.publico || {}; const est = LC.est[i];
        const chips = (lista, rot, rm) => (lista || []).map((x, k) => `<span class="cp-chip" style="margin:2px 4px 2px 0">${esc(rot(x))} <b style="cursor:pointer" onclick="${rm}(${i},${k})">✕</b></span>`).join('');
        return `<div class="cmp-prog" style="border-style:solid"><div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px">
          <div><small class="nota">Conjunto ${i + 1}</small>${inp(cj.nome, `LC.plano.conjuntos[${i}].nome=this.value`)}</div>
          <div><small class="nota">Orçamento/dia (${o ? o.conta.moeda : 'BRL'})</small>${inp(cj.orcamento_diario, `LC.plano.conjuntos[${i}].orcamento_diario=+this.value`, '', 'number')}</div>
          <div><small class="nota">Otimizar para</small>${sel('', cj.otimizacao || 'LEAD_GENERATION', [['LEAD_GENERATION', 'Leads (formulário)'], ['CONVERSATIONS', 'Conversas (WhatsApp)'], ['LINK_CLICKS', 'Cliques'], ['LANDING_PAGE_VIEWS', 'Visitas à página'], ['REACH', 'Alcance'], ['OFFSITE_CONVERSIONS', 'Conversões (pixel)']], `LC.plano.conjuntos[${i}].otimizacao=this.value`)}</div></div>
          ${cj.por_que ? `<div class="nota" style="margin:6px 0">${iaAv('sumi', 16)} ${esc(cj.por_que)}</div>` : ''}
          <div style="margin-top:8px"><small class="nota">Cidades (raio ${pb.raio_km || 25} km)</small><div>${chips(pb.cidades, x => x.nome || x.key || x, 'lcRmCidade')}</div>
            <div style="display:flex;gap:8px"><input class="cp-sel1" placeholder="Buscar cidade ou região na Meta…" oninput="lcBuscar('lugar',${i},this.value)"><input class="cp-sel1" style="width:110px" type="number" value="${pb.raio_km || 25}" title="raio km" onchange="LC.plano.conjuntos[${i}].publico.raio_km=+this.value"></div>
            ${(LC.bus['lugar' + i] || []).length ? `<div class="ads-per" style="flex-wrap:wrap;margin-top:4px">${LC.bus['lugar' + i].map((x, k) => `<button onclick="lcAddCidade(${i},${k})">${esc(x.nome)} <small>${esc(x.tipo)}</small></button>`).join('')}</div>` : ''}</div>
          <div style="margin-top:8px"><small class="nota">Interesses e comportamentos</small><div>${chips(pb.interesses, x => x.nome || x, 'lcRmInt')}${(pb.interesses || []).some(x => !x.id) ? '<div class="nota" style="color:var(--rosa)">Os interesses em texto ainda precisam ser confirmados na busca da Meta (clique para achar o equivalente).</div>' : ''}</div>
            <input class="cp-sel1" placeholder="Buscar interesse na Meta (ex.: imóveis, financiamento, apartamento)…" oninput="lcBuscar('interesse',${i},this.value)">
            ${(LC.bus['interesse' + i] || []).length ? `<div class="ads-per" style="flex-wrap:wrap;margin-top:4px">${LC.bus['interesse' + i].map((x, k) => `<button onclick="lcAddInt(${i},${k})">${esc(x.nome)}${x.alcance ? ' <small>' + nf(x.alcance) + '</small>' : ''}</button>`).join('')}</div>` : ''}</div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:8px" class="nota">
            <label><input type="checkbox" ${pb.advantage_publico ? 'checked' : ''} onchange="LC.plano.conjuntos[${i}].publico.advantage_publico=this.checked"> Público Advantage+ (a Meta amplia)</label>
            ${['facebook', 'instagram', 'messenger', 'audience_network'].map(p => `<label><input type="checkbox" ${!(pb.posicionamentos_manuais || []).length || pb.posicionamentos_manuais.includes(p) ? 'checked' : ''} onchange="lcPos(${i},'${p}',this.checked)"> ${p}</label>`).join('')}
            ${o && o.publicos.length ? `<span>Públicos salvos: ${o.publicos.map(p => `<label><input type="checkbox" ${(pb.publicos_salvos || []).some(x => (x.id || x) === p.id) ? 'checked' : ''} onchange="lcPubSalvo(${i},'${esc(p.id)}',this.checked)"> ${esc(p.name)}</label>`).join(' ')}</span>` : ''}</div>
          <div style="margin-top:8px"><small class="nota">Horários de veiculação (vale com data de fim; sem fim a Meta roda o dia todo)</small>
            ${(cj.horarios || []).map((h, k) => `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:3px 0">${LC_DIAS.map((d, di) => `<label class="nota"><input type="checkbox" ${(h.dias || []).includes(di) ? 'checked' : ''} onchange="lcDia(${i},${k},${di},this.checked)">${d}</label>`).join('')}
              <input class="cp-sel1" style="width:90px" type="time" value="${esc(h.de || '08:00')}" onchange="LC.plano.conjuntos[${i}].horarios[${k}].de=this.value"> até <input class="cp-sel1" style="width:90px" type="time" value="${esc(h.ate || '22:00')}" onchange="LC.plano.conjuntos[${i}].horarios[${k}].ate=this.value"><button class="btn cp-b" onclick="LC.plano.conjuntos[${i}].horarios.splice(${k},1);lcPinta()">✕</button></div>`).join('')}
            <button class="btn cp-b" onclick="(LC.plano.conjuntos[${i}].horarios=LC.plano.conjuntos[${i}].horarios||[]).push({dias:[1,2,3,4,5],de:'08:00',ate:'22:00'});lcPinta()">+ faixa</button></div>
          <div style="display:flex;gap:8px;align-items:center;margin-top:10px"><button class="btn cp-b" onclick="lcEstimar(${i})">Estimar público</button><span class="nota">${est ? (est.de != null ? nf(est.de) + ' a ' + nf(est.ate) + ' pessoas/mês' : esc(est.erro || '')) : ''}</span><span style="flex:1"></span>${pl.conjuntos.length > 1 ? `<button class="btn cp-b" onclick="LC.plano.conjuntos.splice(${i},1);lcPinta()">Tirar conjunto</button>` : ''}</div></div>`; }).join('')}
      <button class="btn cp-b" onclick="LC.plano.conjuntos.push({nome:'Conjunto ' + (LC.plano.conjuntos.length+1),orcamento_diario:50,otimizacao:'LEAD_GENERATION',publico:{cidades:[],interesses:[],raio_km:25},horarios:[]});lcPinta()">+ conjunto</button>

      ${sec('Anúncios (cada um com uma peça aprovada)')}
      ${LC.pecas.length ? '' : '<div class="nota" style="color:var(--rosa)">Este cliente não tem peça aprovada com arte. Aprove os criativos primeiro (eles vêm da esteira de aprovação).</div>'}
      ${pl.anuncios.map((a, i) => `<div class="cmp-prog" style="border-style:solid"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
          <div><small class="nota">Anúncio ${i + 1}</small>${inp(a.nome, `LC.plano.anuncios[${i}].nome=this.value`)}</div>
          <div><small class="nota">Conjunto</small>${sel('', a.conjunto || 0, pl.conjuntos.map((c, k) => [k, c.nome]), `LC.plano.anuncios[${i}].conjunto=+this.value`)}</div>
          <div><small class="nota">Botão (CTA)</small>${sel('', a.cta || 'SIGN_UP', (o ? o.ctas : ['SIGN_UP']).map(c => [c, c.replace(/_/g, ' ').toLowerCase()]), `LC.plano.anuncios[${i}].cta=this.value`)}</div>
          <div><small class="nota">Título (até 40)</small>${inp(a.titulo, `LC.plano.anuncios[${i}].titulo=this.value`)}</div>
          <div style="grid-column:2/-1"><small class="nota">Descrição</small>${inp(a.descricao, `LC.plano.anuncios[${i}].descricao=this.value`)}</div>
          <div style="grid-column:1/-1"><small class="nota">Texto principal</small><textarea class="cp-sel1" rows="4" onchange="LC.plano.anuncios[${i}].texto=this.value">${esc(a.texto || '')}</textarea></div></div>
          ${a.direcao_criativo ? `<div class="nota" style="margin:6px 0">${iaAv('sumi', 16)} Direção da peça: ${esc(a.direcao_criativo)}</div>` : ''}
          <small class="nota">Peça aprovada (${LC.pecas.length}; role para o lado)</small><div style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;margin-top:4px;padding-bottom:6px">${LC.pecas.map(p => `<div onclick="LC.plano.anuncios[${i}].peca_id='${esc(p.id)}';lcPinta()" title="${esc(p.titulo)}" style="width:96px;flex:0 0 96px;cursor:pointer;border-radius:10px;padding:3px;${a.peca_id === p.id ? 'outline:2px solid var(--verde,#1f8a55)' : 'opacity:.75'}">${p.capa ? `<img src="${esc(p.capa)}" referrerpolicy="no-referrer" alt="" style="width:90px;height:90px;object-fit:cover;border-radius:8px;display:block" onclick="event.stopPropagation();ccZoom(this.src)">` : '<div style="width:90px;height:90px;border-radius:8px;background:rgba(127,127,127,.2)"></div>'}<div class="nota" style="font-size:10px;line-height:1.2;margin-top:2px;overflow:hidden;max-height:24px">${p.video ? '▶ ' : ''}${p.n > 1 ? p.n + ' telas · ' : ''}${esc(p.titulo)}</div></div>`).join('')}</div>
          <div style="margin-top:8px;text-align:right">${pl.anuncios.length > 1 ? `<button class="btn cp-b" onclick="LC.plano.anuncios.splice(${i},1);lcPinta()">Tirar anúncio</button>` : ''}</div></div>`).join('')}
      <button class="btn cp-b" onclick="LC.plano.anuncios.push({nome:'Anúncio ' + (LC.plano.anuncios.length+1),titulo:'',texto:'',descricao:'',cta:'SIGN_UP',conjunto:0});lcPinta()">+ anúncio</button>` : ''}` : ''}

    ${sec('Campanhas enviadas')}${LC.ag ? lcAgForm() : ''}
    ${LC.lista ? (LC.lista.length ? LC.lista.map(c => `<div class="cmp-p" style="align-items:center;flex-wrap:wrap"><div style="flex:0 0 92px"><b style="font-size:15px">${new Date(c.criado_em).toLocaleDateString('pt-BR')}</b><div class="nota" style="margin:0">${c.ligada_em ? 'Rodou em ' + new Date(c.ligada_em).toLocaleDateString('pt-BR') : 'Ainda não rodou'}</div></div><div style="flex:1;min-width:0"><b>${esc(c.nome || '')}</b> ${lcChips(c)}<div class="nota">${esc((c.clients || {}).name || '')}${c.product_id && adsNomeProd(c.product_id) ? ' · ' + esc(adsNomeProd(c.product_id)) : ''}</div></div>
        <div style="flex:1 0 100%;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;align-items:center">${lcBotoes(c)}<a class="btn cp-b" href="https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${esc(c.conta.replace('act_', ''))}&selected_campaign_ids=${esc(c.campanha_meta_id)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 15c0-4 2.5-8 5-8 3 0 5 10 8 10 2 0 3-2.5 3-5s-1-5-3-5c-3 0-5 10-8 10-2.5 0-5-4-5-2z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Acessar o Meta</a>
        <button class="btn cp-b" title="Abre o plano desta campanha para criar outra igual" onclick="lcClonar('${esc(c.id)}',false)">Clonar</button><button class="btn cp-b" title="Abre o plano para você editar e republicar como nova campanha" onclick="lcClonar('${esc(c.id)}',true)">Editar e republicar</button>${ehAdmin() && c.estado !== 'encerrada' ? `<button class="btn cp-b" onclick="lcEncerra('${esc(c.id)}')">Encerrar</button>` : ''}
        ${ehAdmin() ? (c.estado === 'ativa' ? `<button class="btn cp-b" onclick="lcEstado('${esc(c.id)}','pausar')">Pausar</button>` : `<button class="btn cheio cp-b" onclick="LC.feito={id:'${esc(c.id)}',link:'',conjuntos:'?',anuncios:'?',segundos:0,registro:true,estado:'${esc(c.estado)}'};LC.confirmo=false;lcPinta();cmpTopo()">Preparar play</button><button class="vt-x" title="Apagar (pergunta se tira da Meta também)" onclick="lcApagar('${esc(c.id)}')">✕</button>`) : ''}</div></div>`).join('') : '<div class="nota">Nenhuma ainda.</div>') : '<div class="nota">Carregando…</div>'}`; });
}
function lcConta(v){ LC.conta = v; const c0 = (ADS.dados?.contas || []).find(x => x.conta === v); if (c0 && c0.client_id){ LC.cid = c0.client_id; LC.pid = ''; } LC.opc = null; LC.pagina = ''; LC.formulario = ''; LC.pixel = ''; lcPinta(); if (v) { lcOpcoes(); lcSetups(); } }
function lcPagina(v){ LC.pagina = v; const p = (LC.opc.paginas || []).find(x => x.id === v); LC.instagram = p && p.ig_id || ''; lcPinta(); }
async function lcOpcoes(){
  LC.carreg = 'Lendo a conta na Meta (páginas, formulários, pixel, pagamento)…'; lcPinta(); progIni();
  try { LC.opc = await lcFala({ acao:'opcoes', conta: LC.conta });
    const pc = LC.opc.paginas_cliente[0], p = pc && LC.opc.paginas.find(x => x.id === pc.id); if (p) lcPagina(p.id);
    if (LC.cid){ const j = await lcFala({ acao:'criativos', client_id: LC.cid }); LC.pecas = j.pecas || []; } }
  catch(e){ LC.msg = e.message; }
  progFim(); LC.carreg = ''; lcPinta();
}
async function lcPlano(){
  const cn = (clientesReais.find(c => c.id === LC.cid) || {}).name || '', pn = adsNomeProd(LC.pid);
  LC.carreg = 'A Sumi está montando campanha, públicos, horários e anúncios…'; LC.msg = ''; lcPinta(); progIni();
  try { const j = await lcFala({ acao:'plano', texto: LC.doc, cliente: cn, produto: pn, moeda: LC.opc ? LC.opc.conta.moeda : 'BRL' }); LC.plano = j.plano; LC.plano.conjuntos = LC.plano.conjuntos || []; LC.plano.anuncios = LC.plano.anuncios || [];
    const hoje = new Date().toISOString().slice(0, 10); if (!LC.plano.campanha.inicio || LC.plano.campanha.inicio < hoje) LC.plano.campanha.inicio = hoje; if (LC.plano.campanha.fim && LC.plano.campanha.fim < hoje) LC.plano.campanha.fim = '';
    LC.plano.conjuntos.forEach(cj => { const pb = cj.publico = cj.publico || {}; pb.cidades = (pb.cidades || []).map(x => typeof x === 'string' ? { nome:x } : x); pb.interesses = (pb.interesses || []).map(x => typeof x === 'string' ? { nome:x } : x); });
    lcResolver(); }
  catch(e){ LC.msg = e.message; }
  progFim(); LC.carreg = ''; lcPinta();
}
async function lcResolver(){   // os nomes que a Sumi deu viram chaves reais da Meta (cidade e interesse), em silêncio
  for (const [i, cj] of (LC.plano.conjuntos || []).entries()){ const pb = cj.publico;
    for (const c of pb.cidades) if (!c.key && c.nome){ try { const j = await lcFala({ acao:'buscar', tipo:'lugar', q: c.nome.split(',')[0], conta: LC.conta }); const m = (j.itens || []).find(x => x.tipo === 'city') || (j.itens || [])[0]; if (m){ c.key = m.key; c.nome = m.nome; c.tipo = m.tipo; } } catch(e){} }
    for (const c of pb.interesses) if (!c.id && c.nome){ try { const j = await lcFala({ acao:'buscar', tipo:'interesse', q: c.nome, conta: LC.conta }); const q = semAcento(c.nome).toLowerCase(), m = (j.itens || []).find(x => { const n = semAcento(x.nome).toLowerCase(); return n.includes(q) || q.includes(n.replace(/\s*\(.*\)$/, '')); }); if (m){ c.id = m.id; c.nome = m.nome; } } catch(e){} }
    pb.cidades = pb.cidades.filter(c => c.key); lcPinta(); }
}
function lcBuscar(tipo, i, q){ clearTimeout(lcBT); if (!q || q.length < 2){ LC.bus[tipo + i] = []; return; } lcBT = setTimeout(async () => { try { const j = await lcFala({ acao:'buscar', tipo, q, conta: LC.conta }); LC.bus[tipo + i] = j.itens || []; const X = document.getElementById('cxLc'), a = document.activeElement, v = a && a.value; lcPinta(); } catch(e){} }, 450); }
function lcAddCidade(i, k){ const x = LC.bus['lugar' + i][k]; const pb = LC.plano.conjuntos[i].publico; pb.cidades = pb.cidades || []; if (!pb.cidades.some(c => c.key === x.key)) pb.cidades.push({ key:x.key, nome:x.nome, tipo:x.tipo }); LC.bus['lugar' + i] = []; lcPinta(); }
function lcAddInt(i, k){ const x = LC.bus['interesse' + i][k]; const pb = LC.plano.conjuntos[i].publico; pb.interesses = (pb.interesses || []).filter(c => c.id); if (!pb.interesses.some(c => c.id === x.id)) pb.interesses.push({ id:x.id, nome:x.nome }); LC.bus['interesse' + i] = []; lcPinta(); }
function lcRmCidade(i, k){ LC.plano.conjuntos[i].publico.cidades.splice(k, 1); lcPinta(); }
function lcRmInt(i, k){ LC.plano.conjuntos[i].publico.interesses.splice(k, 1); lcPinta(); }
function lcPos(i, p, on){ const pb = LC.plano.conjuntos[i].publico; let l = pb.posicionamentos_manuais && pb.posicionamentos_manuais.length ? pb.posicionamentos_manuais.slice() : ['facebook', 'instagram', 'messenger', 'audience_network']; l = on ? l.concat(l.includes(p) ? [] : [p]) : l.filter(x => x !== p); pb.posicionamentos_manuais = l.length === 4 ? [] : l; lcPinta(); }
function lcPubSalvo(i, id, on){ const pb = LC.plano.conjuntos[i].publico; let l = (pb.publicos_salvos || []).map(x => x.id || x).filter(x => x !== id); if (on) l.push(id); pb.publicos_salvos = l.map(x => ({ id:x })); }
function lcDia(i, k, d, on){ const h = LC.plano.conjuntos[i].horarios[k]; h.dias = (h.dias || []).filter(x => x !== d); if (on) h.dias.push(d); }
async function lcEstimar(i){ LC.est[i] = { erro:'calculando…' }; lcPinta(); try { const j = await lcFala({ acao:'estimar', conta: LC.conta, publico: LC.plano.conjuntos[i].publico, objetivo: LC.plano.campanha.objetivo }); LC.est[i] = j.estimativa || { erro: j.erro || 'sem estimativa' }; } catch(e){ LC.est[i] = { erro:e.message }; } lcPinta(); }
async function lcSubir(){
  const pl = LC.plano; if (!pl) return; const n = pl.conjuntos.length, na = pl.anuncios.length;
  if (!confirm(`Criar na Meta, PAUSADO: 1 campanha, ${n} conjunto${n === 1 ? '' : 's'} e ${na} anúncio${na === 1 ? '' : 's'}? Nada vai ao ar sem o play.`)) return;
  LC.carreg = 'Criando campanha, conjuntos, criativos e anúncios na Meta… (vídeo demora mais)'; LC.msg = ''; lcPinta(); progIni(); cmpTopo();
  try { const j = await lcFala({ acao:'subir', conta: LC.conta, client_id: LC.cid, product_id: LC.pid, plano: pl, pagina: LC.pagina, instagram: LC.instagram, pixel: LC.pixel, formulario: LC.formulario, link: LC.link, whatsapp: LC.whatsapp, doc_id: LC.docId });
    LC.feito = { ...j, estado:'pausada' }; LC.confirmo = false; toast('Campanha criada na Meta, pausada.'); lcLista(); }
  catch(e){ LC.msg = e.message; }
  progFim(); LC.carreg = ''; lcPinta(); cmpTopo();
}
async function lcPlay(id){
  if (!id){ LC.msg = 'Essa campanha não ficou registrada na plataforma; dê o play direto no Gerenciador.'; return lcPinta(); }
  if (!confirm('Dar PLAY agora? A campanha começa a gastar na conta do cliente.')) return;
  LC.carreg = 'Ligando na Meta…'; lcPinta(); progIni();
  try { let j;
    try { j = await lcFala({ acao:'play', id, confirmo: true }); }
    catch(e){ if (/ainda não aprovou/.test(e.message) && confirm('O cliente ainda não aprovou o plano desta campanha. Dar play mesmo assim?')) j = await lcFala({ acao:'play', id, confirmo: true, sem_aprovacao: true }); else throw e; }
    LC.feito.estado = j.estado; if ((j.avisos || []).length) LC.msg = 'Ligou com avisos: ' + j.avisos.join(' · '); toast('No ar.'); lcLista(); }
  catch(e){ LC.msg = e.message; }
  progFim(); LC.carreg = ''; lcPinta();
}
// SETUP DE CAMPANHA POR EXCEL — o mesmo arquivo que a equipe envia pela tarefa; aqui ele vira o plano, sem digitar nada
function lcSetupBloco(){
  if (LC.feito) return '';
  const ss = LC.setups || [];
  return `<div class="cmp-prog" style="margin:8px 0"><div class="lc-acoes" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <b style="flex:1;min-width:150px">Setup da campanha</b>
      <label class="btn cp-b" style="cursor:pointer">Importar Excel preenchido<input type="file" accept=".xlsx" style="display:none" onchange="lcSetupArquivo(this)"></label></div>
    ${ss.length ? `<div style="margin-top:8px">${ss.map((s, i) => `<div class="lc-set" style="display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid rgba(127,127,127,.2)"><div style="flex:1;min-width:0"><b>${esc(s.titulo || 'Setup')}</b>${s.usado_em ? ' <span class="cp-chip">já usado</span>' : ''}<div class="nota">${s.task_id ? 'tarefa ' + esc(s.task_id) + ' · ' : ''}${new Date(s.criado_em).toLocaleDateString('pt-BR')} · ${(s.dados.anuncios || []).length} anúncio(s)</div></div>
        <button class="btn cheio cp-b" onclick="lcSetupUsar(${i})">Usar este setup</button><button class="vt-x" title="Descartar" onclick="lcSetupApaga(${i})">✕</button></div>`).join('')}</div>` : ''}</div>`;
}
function lcSetupLib(){
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Não consegui carregar ' + src.split('/').pop())); document.head.appendChild(s); });
  return (window.XLSX ? Promise.resolve() : add('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js')).then(() => window.CampSetup ? 0 : add('/js/campanha-setup.js?v=548'));
}
async function lcSetups(){ try { const j = await lcFala({ acao:'setup_listar', client_id: LC.cid }); LC.setups = j.setups || []; } catch(e){ LC.setups = []; } lcPinta(); }
async function lcZip(inp){
  const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  LC.zipBusy = true; LC.msg = ''; lcPinta();
  try {
    if (!window.JSZip) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; sc.onload = ok; sc.onerror = () => no(new Error('Não consegui carregar o leitor de ZIP.')); document.head.appendChild(sc); });
    const zip = await JSZip.loadAsync(await f.arrayBuffer());
    const nomes = Object.keys(zip.files).filter(n => !zip.files[n].dir && !/(^|\/)(__MACOSX|\.DS_Store|~\$)/.test(n));
    const z = { nome: f.name, img: 0, vid: 0, xls: 0, outros: 0, nomes };
    let xl = null;
    nomes.forEach(n => { if (/\.(png|jpe?g|webp|gif)$/i.test(n)) z.img++; else if (/\.(mp4|mov|m4v|webm)$/i.test(n)) z.vid++; else if (/\.xlsx$/i.test(n)){ z.xls++; if (!xl) xl = n; } else z.outros++; });
    LC.zip = z;
    if (xl){
      if (!LC.cid) throw new Error('O ZIP foi lido. Escolha a conta de anúncio no passo 2 e envie de novo para importar o Excel de setup.');
      await lcSetupLib(); const d = CampSetup.ler(await zip.files[xl].async('arraybuffer'));
      await lcFala({ acao:'setup_salvar', client_id: LC.cid, product_id: LC.pid || null, dados: d });
      LC.msg = d.avisos.length ? 'Setup do ZIP recebido. Atenção: ' + d.avisos.slice(0, 3).join(' ') : ''; toast('ZIP conferido e setup recebido.'); LC.zipBusy = false; await lcSetups(); return;
    }
  } catch(e){ LC.msg = e.message; }
  LC.zipBusy = false; lcPinta();
}
async function lcSetupArquivo(inp){
  const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  try { await lcSetupLib(); const d = CampSetup.ler(await f.arrayBuffer());
    if (!LC.cid) throw new Error('Escolha primeiro a conta de anúncio do cliente.');
    await lcFala({ acao:'setup_salvar', client_id: LC.cid, product_id: LC.pid || null, dados: d }); LC.msg = d.avisos.length ? 'Setup recebido. Atenção: ' + d.avisos.slice(0, 3).join(' ') : ''; toast('Setup recebido.'); await lcSetups(); }
  catch(e){ LC.msg = e.message; lcPinta(); }
}
async function lcSetupUsar(i){
  const s = (LC.setups || [])[i]; if (!s) return;
  try { await lcSetupLib();
    if (!LC.opc) throw new Error('Escolha a conta de anúncio e espere a plataforma ler a conta na Meta; depois use o setup.');
    const { plano, extras, semPeca } = CampSetup.paraPlano(s.dados, LC.pecas);
    const hoje = new Date().toISOString().slice(0, 10); if (!plano.campanha.inicio || plano.campanha.inicio < hoje) plano.campanha.inicio = hoje; if (plano.campanha.fim && plano.campanha.fim < hoje) plano.campanha.fim = '';
    LC.plano = plano; LC.passo = 3;
    if (extras.whatsapp) LC.whatsapp = extras.whatsapp; if (extras.link) LC.link = extras.link;
    if (extras.formulario){ const q = extras.formulario.toLowerCase(), f = (LC.opc.formularios || []).find(x => String(x.id) === extras.formulario || (x.nome || '').toLowerCase() === q) || (LC.opc.formularios || []).find(x => (x.nome || '').toLowerCase().includes(q)); if (f) LC.formulario = f.id; }
    LC.msg = semPeca.length ? 'Não achei a peça aprovada de: ' + semPeca.join(', ') + '. Escolha a peça nesses anúncios (a coluna PECA precisa bater com o nome do arquivo ou da pasta).' : '';
    lcPinta(); lcResolver(); lcFala({ acao:'setup_usado', id: s.id }).catch(() => {}); toast('Plano montado a partir do setup. Confira e crie pausado.'); }
  catch(e){ LC.msg = e.message; lcPinta(); }
}
async function lcSetupApaga(i){ const s = (LC.setups || [])[i]; if (!s || !confirm('Descartar este setup?')) return; try { await lcFala({ acao:'setup_apagar', id: s.id }); } catch(e){ LC.msg = e.message; } lcSetups(); }
function lcQuando(iso){ return new Date(iso).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }); }
function lcChips(c){
  const ap = LC_APR[c.aprovacao || 'rascunho'] || LC_APR.rascunho, est = { ativa:'No ar', pausada:'Pausada', encerrada:'Encerrada', erro:'Erro' }[c.estado] || c.estado;
  return `<span class="cp-chip">${esc(est)}</span> <span class="cp-chip" ${ap[1] ? `style="color:${ap[1]}"` : ''}>${esc(ap[0])}</span>`
    + (c.play_em && c.estado !== 'ativa' ? ` <span class="cp-chip" title="Liga sozinho nesta hora, se o plano estiver aprovado">Play ${esc(lcQuando(c.play_em))}</span>` : '')
    + (c.pausar_em && c.estado === 'ativa' ? ` <span class="cp-chip">Pausa ${esc(lcQuando(c.pausar_em))}</span>` : '')
    + (c.agenda_erro ? ` <span class="cp-chip" style="color:var(--rosa)" title="${esc(c.agenda_erro)}">Agenda não rodou: ${esc(c.agenda_erro.slice(0, 60))}</span>` : '');
}
function lcBotoes(c){
  const id = esc(c.id);
  return (c.aprovacao_set_id
      ? `<button class="btn cp-b" onclick="window.open('/aprovacao.html?set=${esc(c.aprovacao_set_id)}','_blank','noopener')">Abrir aprovação</button><button class="btn cp-b" title="Reler o que o cliente decidiu" onclick="lcAprovAtual('${id}')">Atualizar</button>`
      : `<button class="btn cp-b" onclick="lcAprov('${id}')">Enviar para aprovação</button>`)
    + (ehAdmin() && c.estado === 'pausada' ? (c.play_em ? `<button class="btn cp-b" onclick="lcDesagenda('${id}')">Cancelar agenda</button>` : `<button class="btn cp-b" onclick="LC.ag={id:'${id}',inicio:'',fim:''};lcPinta()">Agendar play</button>`) : '');
}
function lcAgForm(){
  const a = LC.ag;
  return `<div class="cmp-prog" style="border-style:solid"><b>Agendar play</b><div class="nota">Liga sozinho na hora marcada, só se o cliente já tiver aprovado o plano; se não, avisa a equipe e deixa pausado. A cobrança continua na Meta, com o anunciante.</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px"><label class="nota">Liga em<br><input class="cp-sel1" type="datetime-local" value="${esc(a.inicio || '')}" onchange="LC.ag.inicio=this.value"></label>
    <label class="nota">Pausa em (opcional)<br><input class="cp-sel1" type="datetime-local" value="${esc(a.fim || '')}" onchange="LC.ag.fim=this.value"></label></div>
    <div style="margin-top:8px;display:flex;gap:8px"><button class="btn cheio cp-b" onclick="lcAgSalva()">Agendar</button><button class="btn cp-b" onclick="LC.ag=null;lcPinta()">Cancelar</button></div></div>`;
}
async function lcAgSalva(){
  const a = LC.ag; if (!a || !a.inicio){ LC.msg = 'Escolha quando a campanha deve ligar.'; return lcPinta(); }
  try { const j = await lcFala({ acao:'agendar', id:a.id, inicio:new Date(a.inicio).toISOString(), fim:a.fim ? new Date(a.fim).toISOString() : '' }); LC.ag = null; toast('Play agendado.' + (j.aviso ? ' ' + j.aviso : '')); }
  catch(e){ LC.msg = e.message; }
  lcLista();
}
async function lcDesagenda(id){ try { await lcFala({ acao:'desagendar', id }); toast('Agenda cancelada.'); } catch(e){ LC.msg = e.message; } lcLista(); }
async function lcAprov(id){
  try { const j = await lcFala({ acao:'aprovacao_plano', id }); toast('Plano no lote de aprovação: revise e clique em Liberar para o cliente.'); window.open(j.url, '_blank', 'noopener'); }
  catch(e){ LC.msg = e.message; }
  lcLista();
}
async function lcAprovAtual(id){ try { const j = await lcFala({ acao:'aprovacao_estado', id }); toast((LC_APR[j.aprovacao] || LC_APR.rascunho)[0] + '.'); } catch(e){ LC.msg = e.message; } lcLista(true); }
async function lcApagar(id){ if (!confirm('Tirar esta campanha da lista da plataforma?')) return; const meta = confirm('Apagar também na Meta? (só funciona se estiver pausada)\nOK = apaga na Meta também · Cancelar = só da lista');
  try { const j = await lcFala({ acao:'apagar', id, meta }); toast('Apagada.' + ((j.avisos || []).length ? ' ' + j.avisos.join(' · ') : '')); } catch(e){ LC.msg = e.message; lcPinta(); } lcLista(); }
async function lcEncerra(id){
  if (!confirm('Encerrar esta campanha? Ela será pausada na Meta e marcada como encerrada. O histórico fica guardado e nada é apagado.')) return;
  try { await lcFala({ acao:'encerrar', id }); toast('Campanha encerrada.'); } catch(e){ LC.msg = e.message; }
  lcLista();
}
async function lcClonar(id, republicar){
  try {
    const { campanha:c } = await lcFala({ acao:'plano_ver', id }); const plano = c.plano || {};
    if (!plano.campanha) throw new Error('Esta campanha não guardou o plano; não dá para clonar.');
    LC.cid = c.client_id; LC.pid = c.product_id || ''; LC.conta = c.conta; LC.opc = null; LC.pecas = [];
    abrirSubirCampanha(c.client_id, null, null, c.product_id || '');
    await lcOpcoes();
    const p = JSON.parse(JSON.stringify(plano)); p.campanha = p.campanha || {}; p.campanha.nome = (p.campanha.nome || c.nome || 'Campanha') + (republicar ? ' (nova versão)' : ' (cópia)');
    const hoje = new Date().toISOString().slice(0, 10); p.campanha.inicio = hoje; p.campanha.fim = '';
    LC.plano = p; LC.passo = 3;
    LC.msg = republicar ? 'Plano carregado. Edite o que precisar e crie a nova campanha pausada; depois use Encerrar na versão antiga.' : 'Cópia do plano carregada. Ajuste e crie pausada.';
    lcPinta();
  } catch(e){ LC.msg = e.message; lcPinta(); toast(e.message); }
}
async function lcEstado(id, acao){ try { await lcFala({ acao, id }); toast(acao === 'pausar' ? 'Pausada.' : 'Ligada.'); } catch(e){ LC.msg = e.message; } lcLista(); }
async function lcLista(semRelogio){
  try { const j = await lcFala({ acao:'lista', client_id: LC.cid }); LC.lista = j.campanhas || []; } catch(e){ LC.lista = []; } lcPinta();
  if (semRelogio) return;   // quem espera o cliente: relê em silêncio o que ele decidiu no lote
  const espera = (LC.lista || []).filter(c => c.aprovacao_set_id && (c.aprovacao === 'pendente' || c.aprovacao === 'ajuste'));
  if (!espera.length) return;
  const res = await Promise.all(espera.map(c => lcFala({ acao:'aprovacao_estado', id:c.id }).then(j => [c, j.aprovacao]).catch(() => null)));
  let mudou = false; res.forEach(r => { if (r && r[1] !== r[0].aprovacao){ r[0].aprovacao = r[1]; mudou = true; } }); if (mudou) lcPinta();
}
// DOCUMENTO EDITÁVEL da Sumi/Muru: clique no texto, edite; a versão final (com a mão humana) fica salva e é a que vai para tarefas e PDF
function docObj(o){ return o === 'soc' ? CMP : CCMP; }
function docEd(o){ const d = docObj(o); return `<div class="md ed" id="docEd_${o}" onclick="docEditar('${o}')" title="Clique para editar">${mdHtml(d.resp)}</div>
  <div class="nota" style="margin-top:6px">✎ Clique no texto para editar. ${d.docEstado === 'salvo' ? '✓ Versão final salva.' : d.docEstado === 'salvando' ? 'Salvando…' : d.docEstado === 'erro' ? '<span style="color:var(--rosa)">Não salvou (a tabela v160 já foi criada?). O texto continua aqui.</span>' : 'A sua edição vira a versão final.'}</div>
  <div style="display:flex;gap:8px;margin-top:8px"><input class="cp-sel1" id="docCor_${o}" style="flex:1" placeholder="Corrigir com ${o === 'soc' ? 'a Muru' : 'a Sumi'}: diga o que mudar e ela refaz o documento inteiro" onkeydown="if(event.key==='Enter')docRefazer('${o}')"><button class="btn cheio cp-b" onclick="docRefazer('${o}')" ${d.refazendo ? 'disabled' : ''}>${iaAv(o === 'soc' ? 'muru' : 'sumi', 18)}<span style="margin-left:6px">Refazer</span></button></div>
  ${d.refazendo ? progHtml((o === 'soc' ? 'A Muru' : 'A Sumi') + ' está refazendo o documento com a sua correção…', o === 'soc' ? '#145DEC' : '#18155F') : ''}`; }
async function docRefazer(o){
  const d = docObj(o), el = document.getElementById('docCor_' + o), cor = (el && el.value || '').trim(); if (!cor || d.refazendo) return;
  const ctx = d.ctxDoc || {}; d.refazendo = true; (o === 'soc' ? cmpPinta : ccmpPinta)(); progIni();
  try { const j = await (o === 'soc' ? socFala : adsFala)({ ...ctx, acao:'doc_refazer', texto: d.resp, correcao: cor });
    d.resp = j.resposta; d.custo += j.custo_usd || 0; d.seg += j.segundos || 0; d.docEstado = ''; docSalva(o); }
  catch(e){ d.msg = e.message; }
  progFim(); d.refazendo = false; (o === 'soc' ? cmpPinta : ccmpPinta)();
}
function docEditar(o){ const el = document.getElementById('docEd_' + o), d = docObj(o); if (!el || el.tagName === 'TEXTAREA') return;
  const t = document.createElement('textarea'); t.id = 'docEd_' + o; t.className = 'cp-sel1'; t.style.cssText = 'width:100%;min-height:320px;font:13.5px/1.55 inherit;resize:vertical'; t.value = d.resp;
  t.onblur = () => { const novo = t.value; if (novo !== d.resp){ d.resp = novo; docSalva(o); } if (o === 'soc') cmpPinta(); else ccmpPinta(); };
  el.replaceWith(t); t.focus(); t.setSelectionRange(0, 0); }
async function docSalva(o, novo){   // novo = acabou de gerar (cria o registro); senão, grava a edição
  const d = docObj(o); d.docEstado = 'salvando';
  try {
    const cid = o === 'soc' ? ((ALVO && ALVO.client_id) || '') : (CCMP.sel[0] || ''), base = { origem: o === 'soc' ? 'social' : 'campanhas', client_id: cid, product_id: (ALVO && ALVO.product_id) || '' };
    if (novo || !d.docId){ const j = await adsFala({ acao:'doc_salvar', ...base, titulo: (ALVO && ALVO.titulo) || '', texto_ia: d.respIa || d.resp, texto_final: d.resp !== d.respIa ? d.resp : null }); d.docId = j.id; d.docEstado = j.salvo ? 'salvo' : 'erro'; }
    else { const j = await adsFala({ acao:'doc_salvar', id: d.docId, ...base, texto_final: d.resp }); d.docEstado = j.salvo ? 'salvo' : 'erro'; }
  } catch(e){ d.docEstado = 'erro'; }
}
async function escfCarrega(forcar){ if (!forcar && ESCF.em && Date.now() - ESCF.em < 60e3) return; try { ESCF.d = await escolaFala({ acao:'escola_config' }); ESCF.msg = ''; } catch(e){ ESCF.msg = e.message; } ESCF.em = Date.now(); renderBoard(); }
function escfHtml(){
  if (!ESCF.d){ if (!ESCF.em) setTimeout(() => escfCarrega(), 0); return `<div class="nota">${esc(ESCF.msg || 'Carregando configuração…')}</div>`; }
  const c = ESCF.d.config || {}, ors = ESCF.d.orientacoes || [], adm = !!ESCF.d.admin, hh = v => String(v || '').slice(0, 5);
  const cab = `<div style="display:flex;align-items:center;gap:8px;margin:0 0 6px"><b style="font-size:12.5px;flex:1;cursor:pointer" onclick="ESCF.aberta=!ESCF.aberta;renderBoard()">${ESCF.aberta ? '▾' : '▸'} Configuração da escola</b>${ESCF.aberta && adm ? `<button class="btn cheio" style="min-height:30px;padding:4px 10px;font-size:11.5px" onclick="escfSalvar()" ${ESCF.salvando ? 'disabled' : ''}>Salvar</button>` : ''}</div>`;
  if (!ESCF.aberta) return cab + `<div class="nota" style="font-size:11px;margin:0 0 8px">Professora às ${hh(c.hora_professora)} · virada ${hh(c.hora_virada)} · ${c.max_rodadas_noite || 3} rodadas · teto US$ ${c.teto_noite || 10}/noite · ${ors.length} orientaç${ors.length === 1 ? 'ão' : 'ões'} vigente${ors.length === 1 ? '' : 's'} · arte em aula: ${c.aula_arte_ligada ? 'ligada' : 'desligada'}</div>`;
  const f = (k, lbl, tipo, extra) => `<label class="nota" style="display:grid;gap:2px;font-size:11px">${lbl}<input class="cp-sel1" style="padding:6px 8px" type="${tipo}" id="escf_${k}" value="${esc(String(c[k] == null ? '' : (tipo === 'time' ? hh(c[k]) : c[k])))}" ${adm ? '' : 'disabled'} ${extra || ''}></label>`;
  const t = (k, lbl) => `<label class="nota" style="font-size:11px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="escf_${k}" ${c[k] ? 'checked' : ''} ${adm ? '' : 'disabled'}> ${lbl}</label>`;
  return cab + `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:0 0 8px">
      ${f('hora_professora', 'Manda à professora às', 'time')}${f('hora_virada', 'Volta para a equipe às', 'time')}${f('max_rodadas_noite', 'Rodadas por noite', 'number', 'min="1" max="10"')}${f('teto_noite', 'Teto por noite (US$)', 'number', 'min="1" step="1"')}${f('chamados_dia', 'Avisos à dot por dia', 'number', 'min="1" max="10"')}${f('nota_minima', 'Nota mínima', 'number', 'min="50" max="100"')}</div>
    <div style="display:flex;gap:14px;flex-wrap:wrap;margin:0 0 10px">${t('fins_de_semana', 'A professora trabalha no fim de semana')}${t('aula_arte_ligada', 'Aula de arte em segundo plano (espelho de criativos)')}</div>
    <div class="nota" style="font-size:11px;margin:0 0 4px"><b>Orientações vigentes</b> — valem para todas as IAs (ou só para um cliente). Qualquer pessoa da equipe pode guardar aqui, pelo zap ou pelo chat ("avisa as IAs que…").</div>
    ${ors.length ? ors.map(o => `<div style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-top:.5px solid var(--sep);font-size:12px"><div style="flex:1;min-width:0">${o.escopo === 'cliente' && o.clients ? `<span class="cp-chip">${esc(o.clients.name)}</span> ` : ''}${esc(o.texto)}<div class="nota" style="font-size:10.5px">${o.de ? 'de ' + new Date(o.de + 'T12:00:00').toLocaleDateString('pt-BR') + ' ' : ''}${o.ate ? 'até ' + new Date(o.ate + 'T12:00:00').toLocaleDateString('pt-BR') : 'sem prazo'} · ${esc(o.via)}${o.profiles && o.profiles.name ? ' · ' + esc(o.profiles.name.split(' ')[0]) : ''}</div></div><button class="vt-x" title="Encerrar" onclick="escfApagar('${esc(o.id)}')">✕</button></div>`).join('') : '<div class="nota" style="font-size:11px">Nenhuma orientação vigente.</div>'}
    <div style="display:grid;grid-template-columns:1fr 110px 130px auto;gap:6px;margin-top:8px;align-items:center"><input class="cp-sel1" style="padding:6px 8px" id="escfTxt" placeholder="Nova orientação (ex.: a partir de hoje não citem o sócio X; em novembro, Novembro Azul)"><input class="cp-sel1" style="padding:6px 8px" id="escfAte" type="date" title="até"><input class="cp-sel1" style="padding:6px 8px" id="escfCli" placeholder="cliente (opcional)" list="escfCliL"><datalist id="escfCliL">${(clientesReais || []).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist><button class="btn cheio" style="min-height:30px;padding:4px 10px;font-size:11.5px" onclick="escfOrientar()">Guardar</button></div>
    ${ESCF.msg ? `<div class="nota" style="margin-top:6px">${esc(ESCF.msg)}</div>` : ''}`;
}
async function escfSalvar(){ const v = id => (document.getElementById('escf_' + id) || {}).value, ck = id => !!(document.getElementById('escf_' + id) || {}).checked; ESCF.salvando = true; renderBoard();
  try { await escolaFala({ acao:'escola_config_salvar', hora_professora:v('hora_professora'), hora_virada:v('hora_virada'), max_rodadas_noite:v('max_rodadas_noite'), teto_noite:v('teto_noite'), chamados_dia:v('chamados_dia'), nota_minima:v('nota_minima'), fins_de_semana:ck('fins_de_semana'), aula_arte_ligada:ck('aula_arte_ligada') }); toast('Escola configurada.'); } catch(e){ ESCF.msg = e.message; }
  ESCF.salvando = false; await escfCarrega(true); }
async function escfOrientar(){ const t = (document.getElementById('escfTxt') || {}).value || ''; if (!t.trim()) return; try { const r = await escolaFala({ acao:'orientacao_salvar', texto:t, ate:(document.getElementById('escfAte') || {}).value || null, cliente:(document.getElementById('escfCli') || {}).value || '' }); toast(r.msg || 'Guardado.'); } catch(e){ toast(e.message); } await escfCarrega(true); }
async function escfApagar(id){ try { await escolaFala({ acao:'orientacao_apagar', id }); } catch(e){ toast(e.message); } await escfCarrega(true); }
async function abrirAulas(){
  if (!document.getElementById('cxAul')) abrirJanela('<div class="caixa invertida cp sem-ajuda" style="padding:16px 18px 20px" id="cxAul"></div>', true);
  aulPinta(); aulCarrega();
}
async function aulCarrega(){ AUL.carregando = true; aulPinta(); try { AUL.d = await escolaFala({ acao:'aulas_documento' }); AUL.msg = ''; } catch(e){ AUL.msg = e.message; } AUL.carregando = false; aulPinta(); }
function aulMd(t){ t = esc(String(t || '')); t = t.replace(/^### (.*)$/gm, '<h5>$1</h5>').replace(/^## (.*)$/gm, '<h4>$1</h4>').replace(/^# (.*)$/gm, '<h4>$1</h4>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^(?:- |• |\* )(.*)$/gm, '<li>$1</li>').replace(/^(\d+)[.)] (.*)$/gm, '<li><b>$1.</b> $2</li>').replace(/(<li>[\s\S]*?<\/li>)(\n(?!<li>)|$)/g, '<ul>$1</ul>\n').replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>'); return '<p>' + t + '</p>'; }
function aulGraf(pts, meta, w, h, rot){ w = w || 320; h = h || 110; const M = 80, R = 78; const n = pts.length; if (!n) return `<div class="nota">Sem nota ainda.</div>`;
  const px = i => 28 + (n === 1 ? (w - 40) / 2 : i * (w - 44) / (n - 1)), py = v => 10 + (100 - v) * (h - 30) / 100;
  const linha = pts.map((v, i) => `${i ? 'L' : 'M'}${px(i)},${py(v)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;display:block;overflow:visible">
    <rect x="22" y="${py(100)}" width="${w - 30}" height="${py(M) - py(100)}" fill="rgba(17,186,152,.10)"/><line x1="22" x2="${w - 8}" y1="${py(M)}" y2="${py(M)}" stroke="#11BA98" stroke-width="1" stroke-dasharray="4 3"/><text x="${w - 8}" y="${py(M) - 4}" font-size="9" fill="#11BA98" text-anchor="end">meta ${M}</text>
    <line x1="22" x2="${w - 8}" y1="${py(R)}" y2="${py(R)}" stroke="rgba(255,255,255,.25)" stroke-width=".5" stroke-dasharray="2 3"/>
    ${[0, 50, 100].map(v => `<text x="18" y="${py(v) + 3}" font-size="9" fill="currentColor" opacity=".45" text-anchor="end">${v}</text>`).join('')}
    <path d="${linha}" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".9"/>
    ${pts.map((v, i) => `<circle cx="${px(i)}" cy="${py(v)}" r="4" fill="${v >= M ? '#11BA98' : v >= R ? '#E0B342' : '#E6557A'}"/><text x="${px(i)}" y="${py(v) - 9}" font-size="11" font-weight="600" fill="currentColor" text-anchor="middle">${Math.round(v)}</text><text x="${px(i)}" y="${h - 2}" font-size="9" fill="currentColor" opacity=".55" text-anchor="middle">${rot ? rot(i) : 'R' + (i + 1)}</text>`).join('')}</svg>`; }
function aulPinta(){
  const X = document.getElementById('cxAul'); if (!X) return; const d = AUL.d || { aulas:[], placar:[] };
  const ST = { em_correcao:['com a professora', '#E0B342'], em_exercicio:['aluna refazendo', '#E0B342'], validacao_humana:['sua decisão', '#11BA98'], validada:['lição aprovada', '#11BA98'], reprovada:['sem parecer', '#E6557A'], cancelada:['cancelada', '#888'] };
  if (d.aulas) d.aulas.sort((x, y) => (x.status === 'validacao_humana' ? 0 : 1) - (y.status === 'validacao_humana' ? 0 : 1));
  const face = p => iaAv(p === 'copy' ? 'sumi' : p, 26);
  const corN = v => v == null ? 'inherit' : v >= 80 ? '#11BA98' : v >= 78 ? '#E0B342' : '#E6557A';
  const placar = d.placar.length ? `<div class="cmp-cols" style="grid-template-columns:repeat(${Math.min(3, d.placar.length)},minmax(230px,1fr))">${d.placar.map(p => `<div class="cmp-col"><div class="h">${face(p.personagem)}<div style="min-width:0"><b>${esc(p.personagem)}</b><small>${esc(p.skill_id.toLowerCase().replace(/_/g, ' '))} · ${p.aulas} aula${p.aulas === 1 ? '' : 's'}</small></div><b style="margin-left:auto;font-size:22px;font-weight:300;color:${corN(p.nota_r1_recente)}">${p.nota_r1_recente != null ? p.nota_r1_recente : '—'}</b></div>
      <div class="nota" style="margin:0 0 4px">Nota da 1ª rodada, aula a aula (o que ela já sabe antes de corrigir). Meta: 80.</div>${aulGraf(p.serie || [], 80, 300, 96, i => 'aula ' + (i + 1))}
      <div class="kv"><small>Rodadas até aprovar</small><b>${p.rodadas_ate_ok != null ? p.rodadas_ate_ok : '—'}</b></div></div>`).join('')}</div>` : '<div class="nota">Sem aulas ainda. A primeira nasce quando você cria tarefas de um documento e escolhe "Deixar com a professora esta noite".</div>';
  const linhas = d.aulas.map(a => { const ab = AUL.aberta === a.id; const st = ST[a.status] || [a.status, '#888']; const notas = (a.notas || []).map(n => n.nota); const ult = notas.length ? notas[notas.length - 1] : null; const up = (a.pareceres || [])[ (a.pareceres || []).length - 1 ] || null; const rodadasSobram = Math.max(0, (a.max || 3) - (a.pareceres || []).length);
    const acoes = !ehAdmin() ? (['validacao_humana','reprovada','em_exercicio','em_correcao'].includes(a.status) && !(a.status === 'validacao_humana' && ult != null && ult >= 80) ? `<div style="margin-top:12px"><button class="btn cheio cp-b" onclick="aulContinuar('${a.id}')">Continuar treinando (até chegar na meta)</button></div>` : '') : `<div class="cmp-prog" style="border-style:solid;margin-top:12px"><b>O que você pode fazer agora</b>
        <div class="nota" style="margin:4px 0 8px;line-height:1.5">Meta: <b>80/100</b> (78–79 libera com ressalva). ${ult == null ? 'Ainda sem nota.' : ult >= 80 ? 'A professora aprovou com ' + ult + '.' : ult >= 78 ? 'Ficou em ' + ult + ': dá pra liberar com ressalva ou pedir mais uma rodada.' : 'Ficou em ' + ult + ', abaixo da meta.'} ${rodadasSobram ? 'Ainda cabem ' + rodadasSobram + ' rodada' + (rodadasSobram === 1 ? '' : 's') + ' nesta aula.' : 'As rodadas desta aula acabaram; "pedir mais uma" abre uma extra.'}</div>
        <textarea class="cp-sel1" id="aulPar_${a.id}" rows="2" placeholder="Comentário (opcional). Sem ele, a aluna segue o que o professor pediu."></textarea>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
          ${a.status === 'validacao_humana' ? `<button class="btn cheio cp-b" onclick="aulDecide('${a.id}','aprovar')">Aprovar e guardar a lição</button>` : ''}
          ${['validacao_humana','reprovada'].includes(a.status) ? `<button class="btn cp-b" onclick="aulDecide('${a.id}','revisar')">Pedir mais uma rodada (até chegar na meta)</button>` : ''}
          ${a.status === 'em_correcao' ? `<button class="btn cp-b" onclick="aulPasso('${a.id}')">Conferir se a professora já respondeu</button>` : ''}
          ${a.status === 'em_exercicio' ? `<button class="btn cp-b" onclick="aulPasso('${a.id}')">Mandar a aluna refazer agora</button>` : ''}
          ${a.status === 'validacao_humana' ? `<button class="btn cp-b" onclick="aulDecide('${a.id}','reprovar')">Descartar a lição</button>` : ''}
          ${a.task_id ? `<button class="btn cp-b" onclick="abrirTarefaReal('${esc(a.task_id)}')">Abrir a tarefa ${esc(a.task_id)}</button>` : ''}${a.pasta ? `<a class="btn cp-b" href="${esc(a.pasta)}" target="_blank" rel="noopener">Pasta no Drive</a>` : ''}</div></div>`;
    return `<div class="cmp-p" style="flex-direction:column;align-items:stretch;padding:12px 14px">
      <div style="display:flex;gap:12px;align-items:center;cursor:pointer" onclick="AUL.aberta=AUL.aberta==='${a.id}'?null:'${a.id}';aulPinta()">${face(a.personagem)}
        <div style="flex:1;min-width:0"><b style="font-size:14px">${esc(a.cliente || 'Sem cliente')}</b> <span class="cp-chip">${esc(a.skill_id.toLowerCase().replace(/_/g, ' '))}</span> <span class="cp-chip" style="border-color:${st[1]};color:${st[1]}">${st[0]}</span>
          <div class="nota" style="margin:3px 0 0">${esc(a.personagem)} · rodada ${a.rodada} de ${a.max} · ${a.versoes} vers${a.versoes === 1 ? 'ão' : 'ões'} · ${new Date(a.criada_em).toLocaleDateString('pt-BR')}${a.estado ? ' · agora: <b>' + esc(a.estado.quem) + '</b>' + (a.estado.precisa ? ' — ' + esc(a.estado.precisa) : '') : ''}</div></div>
        <div style="text-align:right;flex:0 0 auto"><div style="font-size:30px;font-weight:300;line-height:1;color:${corN(ult)}">${ult != null ? ult : '—'}</div><div class="nota" style="font-size:10px;letter-spacing:.08em;text-transform:uppercase">meta 80</div></div><span class="nota">${ab ? '▴' : '▾'}</span></div>
      ${ab ? `<div style="padding:12px 2px 2px">
        ${a.estado && a.estado.erro ? `<div class="nota" style="color:var(--rosa);margin:0 0 8px">Erro: ${esc(a.estado.erro)} — a PD tenta de novo sozinha.</div>` : ''}
        <div class="cmp-cols" style="grid-template-columns:minmax(220px,1fr) minmax(220px,1.4fr)"><div class="cmp-col"><div class="ads-sec" style="margin:0 0 6px">Evolução nesta aula</div>${aulGraf(notas, 80, 300, 100)}</div>
          <div class="cmp-col"><div class="ads-sec" style="margin:0 0 6px">${up ? 'Parecer da professora · R' + up.r + ' · nota ' + up.nota : 'Parecer da professora'}</div>${up ? `${up.fortes ? `<div style="margin:0 0 8px"><b style="color:#11BA98">O que está bom / melhorou</b><div class="nota" style="line-height:1.5;margin-top:3px">${aulMd(up.fortes)}</div></div>` : ''}<div><b style="color:#E6557A">O que ainda tem de problema</b><div class="nota" style="line-height:1.5;margin-top:3px">${aulMd(up.problemas || a.ultimo_parecer)}</div></div>${up.humano ? `<div style="margin-top:8px"><b>Seu comentário</b><div class="nota">${esc(up.humano)}</div></div>` : ''}` : '<div class="nota">A professora ainda não respondeu esta rodada.</div>'}</div></div>
        ${a.pendencias ? `<div class="nota" style="color:var(--rosa);margin:8px 0">${esc(a.pendencias)}</div>` : ''}
        <div class="cmp-col" style="margin-top:10px"><div class="ads-sec" style="margin:0 0 6px;display:flex;align-items:center;gap:10px">Trabalho entregue (última versão da aluna)<button class="btn cp-b" style="margin-left:auto" onclick="AUL.toda=AUL.toda==='${a.id}'?null:'${a.id}';aulPinta()">${AUL.toda === a.id ? 'Recolher' : 'Ler inteiro'}</button></div><div class="aul-doc" style="line-height:1.55;font-size:13px;max-height:${AUL.toda === a.id ? 'none' : '160px'};overflow:hidden">${aulMd(AUL.toda === a.id ? a.ultima_toda : a.ultima)}</div></div>
        ${acoes}</div>` : ''}</div>`; }).join('');
  pdMantemRolagem(X, () => { X.innerHTML = `<style>.aul-doc h4{font-size:14px;margin:10px 0 4px;font-weight:600}.aul-doc h5{font-size:12.5px;margin:8px 0 2px;font-weight:600;opacity:.85}.aul-doc ul{margin:4px 0 6px 16px;padding:0}.aul-doc li{margin:2px 0}.aul-doc p{margin:0 0 6px}</style><div class="cp-top">${voltaBtn('Painel', 'fecharJanela()')}<span style="flex:1"></span><button class="btn cp-b" onclick="aulCarrega()" ${AUL.carregando ? 'disabled' : ''}>Atualizar</button><button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <h3 style="margin:10px 0 2px;font-size:22px;font-weight:400">Aulas de job real</h3>
    <div class="nota" style="margin:0 0 8px;line-height:1.5">A aluna entrega, a professora (seu GPT) dá nota e aponta problemas, a aluna refaz — até 3 rodadas por noite. <b>Meta: 80/100</b>; 78–79 libera com ressalva; abaixo disso, revisão. A decisão final de cada lição é sua.</div>
    ${AUL.carregando ? progHtml('Lendo as aulas…', '#11BA98') : ''}${AUL.msg ? `<div class="nota" style="color:var(--rosa)">${esc(AUL.msg)}</div>` : ''}
    <div class="ads-sec">Evolução por IA</div>${placar}
    <div class="ads-sec">Aulas</div><div class="cmp-pl">${linhas || '<div class="nota">Nenhuma aula ainda.</div>'}</div>`; });
}
async function aulPasso(id){ toast('Rodando…'); try { const r = await escolaFala({ acao:'aula_passo', aula_id:id }); toast(r.msg || 'ok'); } catch(e){ toast(e.message); } aulCarrega(); }
async function aulContinuar(id){ toast('Continuando o treino…'); try { const r = await escolaFala({ acao:'aula_continuar', id }); toast(r.msg || 'Treino continuado.'); } catch(e){ toast(e.message); } aulCarrega(); }
async function aulDecide(id, dec){ const p = (document.getElementById('aulPar_' + id) || {}).value || '';
  try { const r = await escolaFala({ acao:'aula_decidir', id, decisao: dec, parecer: p }); toast(r.msg || 'Decisão registrada.'); } catch(e){ toast(e.message); } aulCarrega(); }
function dtEquipe(){ return (PERFIS || []).filter(x => x.name && !x.client_id).map(x => ({ key: chaveDe(x), nome: x.name, funcoes: x.funcoes || [] })).filter(x => x.key); }

// DEPOIS DO DOCUMENTO DA SUMI: primeiro vincula a uma tarefa (existente ou nova); só então pergunta se sobe na Meta
const VINC = { q:'', msg:'', etapa:'escolha', tarefa:null, ocupado:false };
function ccmpVincula(){ if (!CCMP.resp) return; Object.assign(VINC, { q:'', msg:'', etapa:'escolha', tarefa:null, ocupado:false }); vincPinta(); }
function vincFecha(){ document.getElementById('vincOv')?.remove(); }
function vincPinta(){
  let o = document.getElementById('vincOv'); if (!o){ o = document.createElement('div'); o.id = 'vincOv'; document.body.appendChild(o); }
  const cli = ccmpCliente() || (clientesReais.find(c => c.id === CCMP.sel[0]) || {}).name || '';
  const x = semAcento(VINC.q).toLowerCase(), bus = x.length < 2 ? [] : (aindaNao(() => tasksReais, []) || []).filter(t => t.status !== 'ENTREGUE' && (!CCMP.sel[0] || t.client_id === CCMP.sel[0] || x.length > 3) && semAcento((t.id + ' ' + (t.action || '') + ' ' + ((t.clients || {}).name || '')).toLowerCase()).includes(x)).slice(0, 8);
  const topo = `<div class="cp-top"><h3 style="margin:0;font-size:20px;font-weight:400;flex:1">Criar nova estratégia para campanha</h3><button class="acao-cab" style="color:var(--branco)" onclick="vincFecha()" aria-label="Fechar">✕</button></div>`;
  o.innerHTML = `<div class="caixa invertida cp dt-c sem-ajuda">${topo}` + (VINC.etapa === 'meta'
    ? `<div class="msg" style="margin:10px 0">Estratégia vinculada à tarefa <b>${esc(VINC.tarefa.id)}</b> ${esc(VINC.tarefa.titulo)}.</div><b>Quer subir a campanha na Meta agora?</b><div class="msg" style="margin:4px 0 10px">A campanha é criada pausada. Nada vai ao ar sem o play e a aprovação do cliente.</div>
       <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn cheio cp-b" onclick="vincMeta()">Sim, abrir o envio</button><button class="btn cp-b" onclick="vincFecha()">Agora não, só encerrar</button></div>`
    : `<div class="msg" style="margin:8px 0">Primeiro vincule este documento a uma tarefa. Depois você decide se sobe a campanha na Meta.</div>
       <div class="cmp-prog" style="border-style:solid"><b>Anexar a uma tarefa existente</b><input class="cp-sel1" style="width:100%;margin-top:6px" placeholder="Código SD, cliente ou nome da tarefa" value="${esc(VINC.q)}" oninput="VINC.q=this.value;vincBusca()">
         <div id="vincRes">${vincLinhas(bus)}</div></div>
       <div class="cmp-prog" style="border-style:solid"><b>Criar nova tarefa</b><div class="msg" style="margin:2px 0 6px">${esc(cli || 'Sem cliente')} · o documento vai no briefing da tarefa.</div><button class="btn cp-b" onclick="vincNova()" ${VINC.ocupado ? 'disabled' : ''}>Criar tarefa de estratégia</button></div>
       ${VINC.msg ? `<div class="msg" style="color:var(--rosa)">${esc(VINC.msg)}</div>` : ''}`) + `</div>`;
}
function vincLinhas(bus){ return bus.map(t => `<div style="display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid rgba(127,127,127,.2)"><div style="flex:1;min-width:0"><b>${esc(t.id)}</b> ${esc(t.action || '')}<div class="nota">${esc((t.clients || {}).name || '')}</div></div><button class="btn cp-b" onclick="vincAnexa('${esc(t.id)}')" ${VINC.ocupado ? 'disabled' : ''}>Anexar aqui</button></div>`).join(''); }
function vincBusca(){ const el = document.getElementById('vincRes'); if (!el) return; const x = semAcento(VINC.q).toLowerCase();
  el.innerHTML = vincLinhas(x.length < 2 ? [] : (aindaNao(() => tasksReais, []) || []).filter(t => t.status !== 'ENTREGUE' && semAcento((t.id + ' ' + (t.action || '') + ' ' + ((t.clients || {}).name || '')).toLowerCase()).includes(x)).slice(0, 8)); }
async function vincAnexa(id){
  if (VINC.ocupado) return; const t = (tasksReais || []).find(z => z.id === id); if (!t) return; VINC.ocupado = true; VINC.msg = ''; vincPinta();
  try { const { error } = await sbR.from('comments').insert({ task_id: id, user_id: perfil.id, body: 'Estratégia de campanha (Sumi), versão final:\n\n' + String(CCMP.resp).slice(0, 9000) }); if (error) throw error;
    VINC.tarefa = { id, titulo: t.action || '' }; VINC.etapa = 'meta'; toast('Estratégia anexada à ' + id + '.'); }
  catch(e){ VINC.msg = 'Não anexou: ' + e.message; }
  VINC.ocupado = false; vincPinta();
}
async function vincNova(){
  if (VINC.ocupado) return; VINC.ocupado = true; VINC.msg = ''; vincPinta();
  try { const { data: nid, error: eid } = await sbR.rpc('next_task_id'); if (eid || !nid) throw new Error(eid?.message || 'sem id novo');
    const cli = ccmpCliente() || (clientesReais.find(c => c.id === CCMP.sel[0]) || {}).name || '';
    const nova = { id: nid, action: ('Estratégia de campanha' + (cli ? ' · ' + cli : '')).slice(0, 160), status: 'BRIEFING', resp: (chaveDe(perfil) || 'SD').toUpperCase(), project: 'GERAL', week: 'ESTA SEMANA', created_by: perfil.id, obs: String(CCMP.resp).slice(0, 4000) };
    if (CCMP.sel[0]) nova.client_id = CCMP.sel[0]; if (ALVO && ALVO.product_id) nova.product_id = ALVO.product_id;
    const { data, error } = await sbR.from('tasks').insert(nova).select('id,action').single(); if (error) throw error;
    try { await carregarReal(); } catch(e){}
    VINC.tarefa = { id: data.id, titulo: data.action || '' }; VINC.etapa = 'meta'; toast('Tarefa ' + data.id + ' criada.'); }
  catch(e){ VINC.msg = 'Não criou: ' + e.message; }
  VINC.ocupado = false; vincPinta();
}
function vincMeta(){ const t = VINC.tarefa; vincFecha(); abrirSubirCampanha(CCMP.sel[0], CCMP.resp, CCMP.docId, ALVO && ALVO.product_id); if (t){ LC.tarefa = { id: t.id, titulo: t.titulo, cliente: ccmpCliente() }; LC.passo = 3; lcPinta(); } }
async function docTarefas(origem){
  const resp = origem === 'soc' ? CMP.resp : CCMP.resp; if (!resp) return; DT.origem = origem; DT.professora = new Date().getHours() >= 17; DT.afinacao = '';
  DT.cliente = origem === 'soc' ? ((ALVO && ALVO.client_id && (clientesReais.find(c => c.id === ALVO.client_id) || {}).name) || '') : (ccmpCliente() || (clientesReais.find(c => c.id === CCMP.sel[0]) || {}).name || '');
  DT.clientId = origem === 'soc' ? (ALVO && ALVO.client_id) || '' : CCMP.sel[0] || ''; DT.itens = []; DT.msg = ''; DT.carregando = true; dtPinta(); progIni();
  try { const j = await adsFala({ acao:'tarefas_doc', texto: resp, cliente: DT.cliente, equipe: dtEquipe() });
    DT.itens = (j.tarefas || []).map(t => ({ ...t, on:true, prazo:'' })); if (!DT.itens.length) DT.msg = 'Não consegui separar tarefas desse documento. ' + String(j.bruto || '').slice(0, 200); }
  catch(e){ DT.msg = e.message; }
  progFim(); DT.carregando = false; dtPinta();
}
function dtPinta(){
  let o = document.getElementById('dtOv'); if (!o){ o = document.createElement('div'); o.id = 'dtOv'; document.body.appendChild(o); }
  const eq = dtEquipe(), esc2 = esc;
  o.innerHTML = `<div class="caixa invertida cp dt-c sem-ajuda"><div class="cp-top"><h3 style="margin:0;font-size:20px;font-weight:400">Criar tarefas a partir do documento</h3><span style="flex:1"></span>
    <button class="btn cheio cp-b" onclick="dtCriar()" ${DT.carregando || DT.criando || !DT.itens.some(t => t.on) ? 'disabled' : ''}>Criar ${DT.itens.filter(t => t.on).length || ''} tarefa${DT.itens.filter(t => t.on).length === 1 ? '' : 's'}</button>
    <button class="acao-cab" style="color:var(--branco)" onclick="document.getElementById('dtOv').remove()" aria-label="Fechar">✕</button></div>
    <div class="nota" style="margin:6px 0 10px">${esc2(DT.cliente || 'Sem cliente')} · o responsável sugerido vem da função de cada pessoa. Ajuste o que quiser antes de criar.</div>
    ${DT.carregando ? progHtml('Separando o documento em tarefas e escolhendo quem cuida de cada uma…', '#18155F') : ''}
    ${DT.msg ? `<div class="nota" style="color:var(--rosa);margin:8px 0">${esc2(DT.msg)}</div>` : ''}
    ${DT.itens.length ? `<div class="cmp-prog" style="border-style:solid"><b>Quando mandar para produção?</b>
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin:6px 0" class="nota"><label><input type="radio" name="dtQuando" ${!DT.professora ? 'checked' : ''} onchange="DT.professora=false;dtPinta()"> Agora: as tarefas já entram em produção</label>
      <label><input type="radio" name="dtQuando" ${DT.professora ? 'checked' : ''} onchange="DT.professora=true;dtPinta()"> Deixar com a professora esta noite (até 3 rodadas); amanhã o responsável faz a última checagem</label></div>
      <textarea class="cp-sel1" rows="2" placeholder="Afinação (opcional): o que a ${DT.origem === 'soc' ? 'Muru' : 'Sumi'} deve priorizar antes de ir para a professora ou para a produção" onchange="DT.afinacao=this.value">${esc2(DT.afinacao)}</textarea></div>` : ''}
    ${DT.itens.map((t, i) => `<div class="cmp-prog" style="border-style:solid;${t.on ? '' : 'opacity:.5'}"><div style="display:flex;gap:8px;align-items:center"><input type="checkbox" ${t.on ? 'checked' : ''} onchange="DT.itens[${i}].on=this.checked;dtPinta()" aria-label="Incluir">
      <input class="cp-sel1" style="flex:1" value="${esc2(t.titulo)}" onchange="DT.itens[${i}].titulo=this.value"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><select class="cp-sel1" onchange="DT.itens[${i}].resp=this.value"><option value="">Sem responsável</option>${eq.map(e => `<option value="${esc2(e.key)}" ${e.key === t.resp ? 'selected' : ''}>${esc2(e.nome.split(' ')[0])}${(e.funcoes || []).length ? ' · ' + esc2(e.funcoes.slice(0, 2).join('/')) : ''}</option>`).join('')}</select>
      <label class="nota" style="display:flex;align-items:center;gap:6px">Prazo <input type="date" class="cp-sel1" value="${esc2(t.prazo || '')}" onchange="DT.itens[${i}].prazo=this.value"></label>${t.funcao ? `<span class="cp-chip">${esc2(t.funcao)}</span>` : ''}</div>
      <textarea class="cp-sel1" rows="6" style="width:100%" onchange="DT.itens[${i}].obs=this.value">${esc2(t.obs || '')}</textarea></div>`).join('')}</div>`;
}
async function dtCriar(){
  if (DT.criando) return; const lista = DT.itens.filter(t => t.on && t.titulo.trim()); if (!lista.length) return; DT.criando = true; DT.msg = ''; dtPinta();
  const feitas = [], falhas = [];
  for (const t of lista){
    try { const { data: nid, error: eid } = await sbR.rpc('next_task_id'); if (eid || !nid) throw new Error(eid?.message || 'sem id novo');
      const nova = { id: nid, action: t.titulo.slice(0, 160), status: 'BRIEFING', resp: (t.resp || chaveDe(perfil) || 'SD').toUpperCase(), project: t.project || 'GERAL', week: 'ESTA SEMANA', created_by: perfil.id, obs: t.obs ? String(t.obs).slice(0, 4000) : null };
      if (DT.clientId) nova.client_id = DT.clientId; if (t.prazo) nova.date_int = t.prazo;
      const { data, error } = await sbR.from('tasks').insert(nova).select('id,action').single(); if (error) throw error; feitas.push(data);
      // copy: a IA já monta os cards no Studio › Copys a partir do briefing (vira amostra para o cliente, sem subir arquivo); aprovada, gera sozinha a tarefa de criativo
      if (DT.clientId && (t.funcao === 'copy' || /copy|legenda|texto/i.test(t.titulo))) adsFala({ acao:'executar_tarefa', task_id: data.id }, '/pd-copy.php').then(j => toast('Copy da ' + data.id + ' montada no Studio › Copys (' + (j.n || 0) + ' itens).')).catch(() => {});
    } catch(e){ falhas.push(t.titulo.slice(0, 30) + ': ' + e.message); }
  }
  DT.criando = false;
  if (feitas.length && DT.professora){   // a aula nasce do job real: documento + tarefa de estratégia/copy + afinação → professora esta noite
    const d = docObj(DT.origem), alvoT = feitas.find(f => /estrat|copy/i.test(f.action)) || feitas[0];
    try { const r = await escolaFala({ acao:'aula_documento', persona: DT.origem === 'soc' ? 'muru' : 'sumi', texto: d.resp, client_id: DT.clientId, task_id: alvoT.id, doc_id: d.docId || null, origem: DT.origem === 'soc' ? 'social' : 'campanhas', afinacao: DT.afinacao, extra: DT.origem === 'soc' ? {} : { concorrentes: (typeof ccmpVisiveis === 'function' ? ccmpVisiveis() : []).slice(0, 6).map(p => ({ nome:p.nome, tipologia:p.tipologia, praca:p.praca, oferta:p.oferta, preco:p.preco, angulo:p.angulo })) } });
      toast('Aula criada: a professora recebe o aviso agora; a versão volta amanhã às 7h na ' + alvoT.id + (r.aviso ? '' : ' (o aviso não saiu: ' + (r.msg || '') + ')')); }
    catch(e){ falhas.push('aula: ' + e.message); }
  }
  if (feitas.length){ try { await carregarReal(); atualizarVersoApp(); } catch(e){} document.getElementById('dtOv')?.remove(); toast(feitas.length + ' tarefa' + (feitas.length > 1 ? 's criadas' : ' criada') + ': ' + feitas.map(f => f.id).join(', ') + (falhas.length ? ' · falhou: ' + falhas.join(' | ') : '')); }
  else { DT.msg = 'Nada foi criado. ' + falhas.join(' | '); dtPinta(); }
}
function pdfCompararCamp(){
  const vis = ccmpVisiveis().filter(p => !(CCMP.fora || {})[ccmpVk(p.nome)]).slice(0, 5), cn = ccmpCliente(); if (!vis.length && !CCMP.resp) return;
  const cor = ['#2f9e6b','#11BA98','#4c7dff','#e59a2f','#e0526b'], n = vis.length + 1, im = (u, c) => u ? `<img class="${c || 'ph'}" referrerpolicy="no-referrer" src="${esc(u)}" alt="">` : '';
  const li = a => (a || []).length ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const ig = p => { const d = CCMP.dados[p.instagram]; return d && !d.erro ? d : null; };
  const seu = `<div class="col" style="border-top:4px solid #15161A"><div class="ch"><b>${esc(cn)}</b><small>o seu${ALVO ? ' · ' + esc(ALVO.tipo) : ''}</small></div>
    ${ALVO ? `${im(ALVO.imagem)}<p class="t">${esc(ALVO.titulo || '')}</p>${ALVO.texto ? `<p>${esc(ALVO.texto.slice(0, 600))}</p>` : ''}${ALVO.metricas ? `<p class="m">${Object.entries(ALVO.metricas).filter(([, v]) => v != null && v !== '').map(([k, v]) => esc(k) + ': <b>' + esc(String(v)) + '</b>').join(' · ')}</p>` : ''}` : '<p>Cliente inteiro.</p>'}</div>`;
  const cols = vis.map((p, i) => { const pg = p.pagina || {}, d = ig(p), imgs = (pg.imagens && pg.imagens.length ? pg.imagens : [ccmpImg(p)]).filter(Boolean), chips = [].concat(pg.precos || [], pg.metragens || []);
    const ps = d ? (d.parecidos && d.parecidos.length ? d.parecidos : (d.top || [])).slice(0, 2) : [];
    return `<div class="col" style="border-top:4px solid ${cor[i]}"><div class="ch"><b>${esc(p.nome)}</b><small>${esc([p.tipo, p.tipologia, p.praca].filter(Boolean).join(' · '))}</small></div>
      ${im(imgs[0])}${imgs.length > 1 ? `<div class="th">${imgs.slice(1, 4).map(u => im(u, 'tn')).join('')}</div>` : ''}
      ${pg.titulo ? `<p class="t">${esc(pg.titulo)}</p>` : ''}${pg.descricao ? `<p>${esc(pg.descricao)}</p>` : ''}${(pg.chamadas || []).length ? `<p class="q">${pg.chamadas.slice(0, 4).map(c => '“' + esc(c) + '”').join('<br>')}</p>` : ''}
      ${p.oferta ? `<p><b>Oferta:</b> ${esc(p.oferta)}</p>` : ''}${p.preco ? `<p><b>Ticket:</b> ${esc(p.preco)}</p>` : ''}${p.angulo ? `<p><b>Ângulo:</b> ${esc(p.angulo)}</p>` : ''}
      ${chips.length ? `<p class="m">${chips.map(c => `<span class="chip">${esc(c)}</span>`).join('')}</p>` : ''}
      ${(pg.condicoes || []).length ? `<h4>Condições</h4>${li(pg.condicoes.slice(0, 4))}` : ''}${(pg.diferenciais || []).length ? `<h4>Diferenciais</h4>${li(pg.diferenciais.slice(0, 6))}` : ''}
      ${ps.length ? `<h4>Posts ${d.parecidos && d.parecidos.length ? 'parecidos com o seu' : 'que mais engajaram'}</h4>${ps.map(t => `<div class="po">${im(t.imagem, 'pi')}<div><span>${esc((t.texto || '(sem legenda)').slice(0, 150))}</span><i>${t.curtidas != null ? '♥ ' + nf(t.curtidas) + ' · ' : ''}💬 ${nf(t.comentarios)}</i></div></div>`).join('')}` : ''}
      ${p.site ? `<p class="u">${esc(p.site.replace(/^https?:\/\/(www\.)?/, '').slice(0, 50))}</p>` : ''}</div>`; }).join('');
  const comIg = vis.map((p, i) => ({ p, i, d: ig(p) })).filter(x => x.d);
  const barra = (tit, fn, fmt) => { const vs = comIg.map(x => fn(x.d) || 0), mx = Math.max(...vs, 0.0001);
    return `<div class="gr"><h4>${tit}</h4>${comIg.map((x, k) => `<div class="br"><span>${esc(x.p.nome)}</span><div><i style="width:${Math.max(2, vs[k] / mx * 100)}%;background:${cor[x.i]}"></i></div><b>${fmt(vs[k])}</b></div>`).join('')}</div>`; };
  const mix = comIg.length ? `<div class="gr"><h4>Mix de formatos (30 dias)</h4>${comIg.map(x => { const m = x.d.mix_30d || {}, r = m.reels || 0, c = m.carrossel || 0, g = m.imagem || 0, t = (r + c + g) || 1;
      return `<div class="br"><span>${esc(x.p.nome)}</span><div class="mx"><i style="width:${r / t * 100}%;background:#e0526b"></i><i style="width:${c / t * 100}%;background:#4c7dff"></i><i style="width:${g / t * 100}%;background:#e59a2f"></i></div><b>${r}/${c}/${g}</b></div>`; }).join('')}<div class="lg2"><span style="--c:#e0526b">Reels</span><span style="--c:#4c7dff">Carrossel</span><span style="--c:#e59a2f">Imagem</span></div></div>` : '';
  const graf = comIg.length ? `<h2>Instagram lado a lado</h2><div class="grs">${barra('Seguidores', d => d.seguidores, v => nf(v))}${barra('Posts por semana', d => d.por_semana, v => String(v).replace('.', ','))}${barra('Engajamento (%)', d => d.engajamento, v => String(v).replace('.', ',') + '%')}${mix}</div>` : '';
  const css = `.wd{display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:9px;align-items:start}.col{border:1px solid #E4E3DE;border-radius:12px;padding:10px;background:#FBFAF8;min-width:0;font-size:10.5px;line-height:1.4}
  .col p{margin:4px 0;overflow-wrap:anywhere}.col .t{font-weight:600;font-size:11.5px}.col .q{color:#55575F}.col .m{margin:5px 0}.col .u{color:#8A8C94;font-size:9px}.col h4,.gr h4{font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:#6B6D75;margin:8px 0 3px}
  .col ul{margin:0;padding-left:14px}.ch{margin-bottom:6px}.ch b{display:block;font-size:13px}.ch small{color:#6B6D75;font-size:9.5px}.ph{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px;background:#EEE;display:block}
  .th{display:flex;gap:4px;margin-top:4px}.tn{width:calc(33% - 3px);aspect-ratio:1;object-fit:cover;border-radius:6px}.chip{display:inline-block;background:#15161A;color:#fff;border-radius:99px;padding:1px 7px;margin:0 3px 3px 0;font-size:9px}
  .po{display:flex;gap:6px;margin:4px 0;break-inside:avoid}.pi{width:42px;height:42px;border-radius:6px;object-fit:cover;flex:0 0 42px}.po span{display:block}.po i{color:#6B6D75;font-size:9px;font-style:normal}
  .grs{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}.gr{border:1px solid #E4E3DE;border-radius:12px;padding:10px 12px;break-inside:avoid}.br{display:grid;grid-template-columns:110px 1fr 70px;gap:8px;align-items:center;margin:5px 0;font-size:10.5px}
  .br>div{height:12px;background:#ECEBE6;border-radius:99px;overflow:hidden;display:flex}.br>div i{display:block;height:100%}.br b{text-align:right}.br span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lg2{display:flex;gap:12px;margin-top:6px;font-size:9px;color:#6B6D75}.lg2 span:before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--c);margin-right:4px}`;
  pdfDoc('Comparativo de campanhas e discurso comercial', `${cn} · ${vis.length} referência${vis.length === 1 ? '' : 's'} · ${new Date().toLocaleDateString('pt-BR')}`, cn,
    `<h2>Lado a lado</h2><div class="wd">${seu}${cols}</div>${graf}${CCMP.resp ? `<h2>Avaliação e ideias · Sumi Sulo</h2><div style="line-height:1.55">${mdHtml(CCMP.resp)}</div>` : ''}`, { wide:true, css });
}
function ccmpVoto(i, v){
  const p = ccmpVisiveis()[i]; if (!p) return; const k = ccmpVk(p.nome);
  CCMP.votos[k] = CCMP.votos[k] === v && v === 1 ? 0 : v;
  try { localStorage.setItem('pd_votos_conc', JSON.stringify(CCMP.votos)); } catch(e){}
  if (CCMP.votos[k] !== 0) adsFala({ acao:'voto_gravar', client_id: CCMP.sel[0], item: p.nome, voto: CCMP.votos[k] }).catch(() => {});
  ccmpPinta();
}
async function ccmpLer(){
  const hs = ccmpVisiveis().map(p => p.instagram).filter(h => h && !CCMP.dados[h]).slice(0, 5); if (!hs.length) return;
  CCMP.lendo = true;
  try { const j = await socFala({ acao:'comparar', handles:hs, foco_texto: ALVO ? ALVO.texto : '' }); (j.perfis || []).forEach(d => { CCMP.dados[d.handle] = d; }); }
  catch(e){ CCMP.msg = e.message; }
  CCMP.lendo = false; ccmpPinta();
}
async function ccmpPrep(){
  CCMP_SALVA(); if (!CCMP.sel.length) return; CCMP.msg = ''; CCMP.prep = true; ccmpPinta(); progIni();
  try { CCMP.ctx = await adsFala({ acao:'contexto_mercado', client_id: CCMP.sel[0] }); }
  catch(e){ CCMP.msg = e.message; CCMP.ctx = null; }
  progFim(true); CCMP.prep = false; ccmpPinta();
}
async function ccmpTumi(){
  const ex = document.getElementById('ccmpExtra'); if (ex) CCMP.notas = ex.value; else CCMP_SALVA();
  if (!CCMP.sel.length) return;
  CCMP.ctx = null; CCMP.msg = ''; CCMP.tumi = true; ccmpPinta(); progIni();
  try { const pre = (CCMP.sel[0] || '') + '|', votos = Object.keys(CCMP.votos).filter(k => k.startsWith(pre) && CCMP.votos[k]).map(k => ({ item:k.slice(pre.length), voto:CCMP.votos[k] }));
    const j = await adsFala({ acao:'concorrentes', client_id: CCMP.sel[0], cliente: ccmpCliente(), notas: CCMP.notas, votos, alvo: alvoOut() });
    CCMP.fora = {}; CCMP.players = (j.concorrentes || []).concat((CCMP.players || []).filter(x => x.manual)); ccmpAjustaFora(); CCMP.obs = j.obs || ''; CCMP.custo += j.custo_usd || 0; CCMP.seg += j.segundos || 0;
    if (!(j.concorrentes || []).length) CCMP.msg = 'O Tumi não achou concorrentes confiáveis. ' + (j.obs || '') + (j.bruto ? ' Resposta dele: ' + String(j.bruto).slice(0, 300) : ''); }
  catch(e){ CCMP.msg = 'A busca não terminou: ' + e.message + '. Tente de novo; se repetir, é tempo limite do servidor.'; }
  progFim(); await new Promise(r => setTimeout(r, 350)); CCMP.tumi = false; ccmpPinta(); ccmpLer();
}
async function ccmpDirecao(){
  CCMP_SALVA(); if (!CCMP.sel.length) return;
  const por = {}; (ADS.dados?.contas || []).filter(c => !c.erro && c.client_id && CCMP.sel.includes(c.client_id)).forEach(c => { const o = por[c.client_id] = por[c.client_id] || { cliente:c.cliente || c.nome, periodo:pdfPer(), investido:0, leads:0 }; o.investido += c.gasto || 0; o.leads += c.leads || 0; });
  const numeros = Object.values(por).map(o => ({ ...o, cpl: o.leads ? +(o.investido / o.leads).toFixed(2) : null }));
  CCMP.msg = ''; CCMP.pensa = true; ccmpPinta(); progIni(); cmpTopo();
  try { const j = await adsFala(CCMP.ctxDoc = { acao:'direcao_camp', client_id: CCMP.sel[0], cliente: ccmpCliente(), notas: CCMP.notas, foco: CCMP.foco, alvo: alvoOut(), numeros, concorrentes: ccmpVisiveis().map(p => ({ ...p, instagram_dados: (CCMP.dados[p.instagram] && !CCMP.dados[p.instagram].erro) ? (d => ({ seguidores:d.seguidores, posts_por_semana:d.por_semana, engajamento_pct:d.engajamento, mix_30d:d.mix_30d, melhores_posts:(d.top || []).map(t => ({ tipo:t.tipo, texto:t.texto, curtidas:t.curtidas, comentarios:t.comentarios })) }))(CCMP.dados[p.instagram]) : null })) });
    CCMP.resp = j.resposta; CCMP.respIa = j.resposta; CCMP.docId = null; CCMP.docEstado = ''; docSalva('camp', true); CCMP.custo += j.custo_usd || 0; CCMP.seg += j.segundos || 0; }
  catch(e){ CCMP.msg = e.message; }
  progFim(); await new Promise(r => setTimeout(r, 350)); CCMP.pensa = false; ccmpPinta(); cmpTopo();
}
function ccmpToggle(id){ CCMP_SALVA(); if (CCMP.sel[0] === id) return; if (ALVO && ALVO.client_id !== id) ALVO = null; CCMP.sel = [id]; CCMP.players = null; CCMP.dados = {}; CCMP.resp = null; CCMP.ctx = null; CCMP.msg = ''; CCMP.fora = {}; ccmpPinta(); }
// PDF: relatório limpo (logo do cliente + ícone da PD) → imprimir / Salvar como PDF. Usa as informações escolhidas.
function pdfEscopa(css){ return css.replace(/@page\{[^}]*\}/g,'').replace(/(^|\})\s*([^{}@]+)\{/g,(m,a,sel)=>a+sel.split(',').map(x=>{x=x.trim();return x==='*'?'.pdx,.pdx *':x==='body'?'.pdx':'.pdx '+x;}).join(',')+'{'); }
// REGRA DA CASA: todo PDF sai neste padrão — capa preta (logo da PD branco + logo ORIGINAL do cliente numa bolinha, título, data, cliente),
// depois páginas EM PÉ (9:16, feitas para ler no celular). Cada bloco é medido antes e nunca é cortado no meio: se não cabe, vai inteiro
// para a página seguinte (título de seção sempre junto do primeiro bloco dele). Saída com Baixar/Compartilhar/Copiar link.
// opts.wide = conteúdo com colunas lado a lado (página um pouco mais larga); opts.css = estilos do conteúdo; opts.rotulo = etiqueta da capa.
async function pdfDoc(titulo, sub, clienteNome, corpo, opts){ opts = opts || {};
  toast('Preparando o PDF…');
  try {
    if (!window.PDPDF) await new Promise((ok, no) => { const t = document.createElement('script'); t.src = 'js/pd-pdf.js?v=' + SD_VERSAO.split(' ')[0]; t.onload = ok; t.onerror = () => no(new Error('motor de PDF')); document.head.appendChild(t); });
    const cli = clienteDe(clienteNome);
    const r = await window.PDPDF.gerar({ titulo, sub, clienteNome: (cli && cli.name) || clienteNome, logoUrl: cli && cli.logo_url, agNome: (typeof AGENCIA_NOME !== 'undefined' && AGENCIA_NOME) || 'SD Studio Design', corpo, opts });
    venEntrega(r.blob, r.nome, 'application/pdf');
  } catch(e){ toast('Não consegui gerar o PDF: ' + (e.message || e)); }
}
function pdfLinhaCamp(x, c){ const pn = (ADS.prodMap||{})[x.id] ? adsNomeProd(ADS.prodMap[x.id]) : '', [st] = STAN(x.status);
  return `<div class="row"><div class="c"><b class="n">${esc(x.nome)}</b><span class="cp">${esc(st)}</span>${pn ? `<span class="cp p">${esc(pn)}</span>` : ''}${pdfKpis(x)}</div></div>`; }
function pdfCampanha(conta, id){
  const c0 = (ADS.dados?.contas||[]).find(x=>x.conta===conta) || {};
  const c = ((ADS.camps||{})[conta]||[]).find(x=>x.id===id) || {};
  const ads = (ADS.anuncios||{})[id] || [];
  const p = CP.perfil && CP.id === id ? CP.perfil : null;
  const tab = (t, ls) => ls && !ls.erro && ls.length ? `<h2>${t}</h2><table>${ls.slice(0,10).map(l => `<tr><td>${esc(l.rotulo)}</td><td>${nf(l.leads)} leads</td><td>${brl(l.gasto,l.moeda)}</td><td>${l.cpl!=null?'CPL '+brl(l.cpl,l.moeda):''}</td></tr>`).join('')}</table>` : '';
  pdfDoc(c.nome || 'Campanha', `${esc(c0.cliente||c0.nome||'')} · ${pdfPer()}`, c0.cliente || '',
    `<h2>Resultado</h2>${pdfKpis(c)}<h2>Anúncios</h2>` + (ads.map(a => `<div class="row">${a.miniatura||a.imagem ? `<img class="th" src="${esc(a.miniatura||a.imagem)}" alt="">` : '<div style="width:84px;flex:0 0 84px"></div>'}<div class="c"><b class="n">${esc(a.nome)}</b><p>${esc(a.titulo||a.texto||'')}</p>${pdfKpis(a)}</div></div>`).join('') || '<p>Sem anúncios com entrega no período.</p>')
    + (p ? tab('Idade e gênero', p.publico.idade_genero) + tab('Regiões', p.publico.regiao) + tab('Posicionamento', p.publico.posicionamento) : ''));
}
function pdfConta(conta){
  const c0 = (ADS.dados?.contas||[]).find(x=>x.conta===conta) || {}, cs = (ADS.camps||{})[conta] || [];
  pdfDoc('Campanhas · ' + (c0.cliente||c0.nome||''), `${cs.length} campanha${cs.length===1?'':'s'} · ${pdfPer()}`, c0.cliente || '',
    `<h2>Resultado geral</h2>${pdfKpis(somaO(cs))}<h2>Campanhas</h2>${cs.map(x => pdfLinhaCamp(x, c0)).join('') || '<p>Sem campanhas com entrega no período.</p>'}`);
}
function pdfTodas(){
  const todas = cpTodasFiltradas(), por = {}; todas.forEach(t => { const k = t.c.cliente || t.c.nome || t.c.conta; (por[k] = por[k] || []).push(t); });
  // cliente do PDF: o filtrado; senão o dono do produto filtrado; senão o único cliente que aparece nas campanhas
  const prodCli = CP.fprod && CP.fprod !== '_sem' ? ((window.PD_PRODS || []).find(p => p.id === CP.fprod) || (ADS.prods || []).find(p => p.id === CP.fprod) || {}).client_id : '';
  const ids = [...new Set(todas.map(t => t.c.client_id).filter(Boolean))];
  const cliId = CP.fcli || prodCli || (ids.length === 1 ? ids[0] : '');
  const cliN = cliId ? (((clientesReais || []).find(x => x.id === cliId) || {}).name || '') : ((CP.fcli || ids.length) ? '' : (clienteDe(Object.keys(por)[0]) || {}).name || '');
  const prodN = CP.fprod === '_sem' ? 'sem produto' : (CP.fprod ? adsNomeProd(CP.fprod) : '');
  pdfDoc('Campanhas' + (cliN ? ' · ' + cliN : '') + (prodN ? ' · ' + prodN : ''), `${todas.length} campanha${todas.length === 1 ? '' : 's'} · ${pdfPer()}`, cliN,
    `<h2>Resultado ${cliN ? (prodN ? 'do produto' : 'do cliente') : 'geral'}</h2>${pdfKpis(somaO(todas.map(t => t.x)))}` + Object.keys(por).map(k => `<h2>${esc(k)} · ${brl(somaO(por[k].map(t => t.x)).gasto, 'BRL')}</h2>${por[k].map(t => pdfLinhaCamp(t.x, t.c)).join('')}`).join(''));
}
