// Pontodot · Topo, tema, celular, som e perfil (funções). Saiu do index.html na divisão por assunto; edite aqui.
   // a área de trabalho existe em todo lugar — mobile incluso

// ---------- tema dia/noite ----------
function pintarBtnTema(){
  const dia = document.documentElement.classList.contains('dia');
  document.querySelectorAll('#btnTema,#btnTemaTop,#clTema').forEach(b=>{ b.innerHTML = icoTema(dia); });
}
function icoTema(dia){
  return dia
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M20 13.5A8 8 0 1 1 10.5 4 6.5 6.5 0 0 0 20 13.5z"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/></svg>';
}
function clChat(){
  // chama o campo da IA (frente e verso) e deixa o cursor pronto pra pessoa falar
  if (noVersoAgora()){
    const v = $('#vConversa'); if (v) v.classList.remove('oculto');
    $('#vPe')?.classList.remove('mini');
    try { render(); } catch(e){}
    const c = $('#campoVerso'); if (c) setTimeout(()=>c.focus(), 60);
    return;
  }
  if (!chat) modoChat(true);
  const c = $('#campo'); if (c) setTimeout(()=>c.focus(), 60);
}
// o ＋ mora ao lado da caixa da IA (no lugar da seta quando o campo está vazio):
// preenche o molde de job novo e deixa o cursor no primeiro [campo]
function novoJobNoCampo(){
  const verso = noVersoAgora();
  const c = verso ? $('#campoVerso') : $('#campo'); if (!c) return;
  if (!verso) modoChat(true);
  c.value = 'Job novo da [cliente]: [o que é], prazo [dia].';
  crescerCampo(c); sincronizarManda(c); c.focus();
  try { c.setSelectionRange(c.value.indexOf('['), c.value.indexOf(']')+1); } catch(e){}
  if (verso) $('#vConversa')?.classList.remove('oculto');
}
function clicouManda(lado, ev){
  const c = lado === 'verso' ? $('#campoVerso') : $('#campo');
  if (c && c.value.trim()) { lado === 'verso' ? enviarVerso() : enviar(); return; }
  abrirMenuMais(ev && ev.currentTarget, lado);
}
// o "+" vazio abre as opções: tarefa nova (a caixa de verdade), job pelo chat, chat novo
function abrirMenuMais(bt, lado){
  const velho = document.getElementById('menuMais'); if (velho){ velho.remove(); return; }
  const m = document.createElement('div'); m.id = 'menuMais';
  const ia = esc(typeof nomeDaIA === 'function' ? nomeDaIA() : 'sua IA');
  m.innerHTML = `<button onclick="fecharMenuMais();abrirNovaTarefa()"><b>Criar tarefa</b><small>caixa com os campos para preencher</small></button>
    <button onclick="fecharMenuMais();novoChat()"><b>Falar com ${ia}</b><small>conversa nova</small></button>`;
  document.body.appendChild(m);
  const r = bt ? bt.getBoundingClientRect() : { right: innerWidth - 12, top: innerHeight - 70 };
  m.style.right = Math.max(10, innerWidth - r.right) + 'px';
  m.style.bottom = (innerHeight - r.top + 10) + 'px';
  requestAnimationFrame(() => m.classList.add('on'));
  setTimeout(() => document.addEventListener('click', fecharMenuMais, { once:true }), 0);
}
function fecharMenuMais(){ const m = document.getElementById('menuMais'); if (m){ m.classList.remove('on'); setTimeout(() => m.remove(), 180); } }
// Nova tarefa guiada: o Rascunho abre POR CIMA da tela atual (quadro transparente), sem virar nem navegar
function abrirNovaTarefaCaixa(){
  let ov = document.getElementById('rscOv');
  if (ov){ ov.style.display = 'block'; try { ov.querySelector('iframe').contentWindow.postMessage({ pdRsc:'abrir' }, '*'); } catch(e){} return; }
  ov = document.createElement('div'); ov.id = 'rscOv'; ov.style.cssText = 'position:fixed;inset:0;z-index:9500;background:transparent';
  ov.innerHTML = '<iframe title="Nova tarefa" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent" allowtransparency="true"></iframe>';
  document.body.appendChild(ov);
  ov.querySelector('iframe').src = 'app.html?v=' + encodeURIComponent(window.SD_VERSAO || Date.now()) + '&rascunho=1';
  window.addEventListener('message', e => {
    const d = e.data && e.data.pdRsc; if (!d) return;
    if (d === 'fechou' || d === 'criada'){ ov.style.display = 'none'; if (d === 'criada'){ try { toast('Tarefa criada ✅'); } catch(x){} } }
    if (d === 'erro'){ ov.style.display = 'none'; try { toast('Não consegui abrir a nova tarefa agora. Tenta de novo.'); } catch(x){} }
  });
}
function sincronizarManda(el){
  const caixa = el && el.closest('.rodape,.v-pe'); const bt = caixa && caixa.querySelector('.manda');
  if (bt) bt.classList.toggle('tem-texto', !!el.value.trim());
}
async function carregarVendas(forcar){
  if (!window.REAL || !sbR || VEN.carregando || (!forcar && Date.now() - VEN.em < 60000)) return; VEN.carregando = true;
  try { const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/pd-vendas.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token }, body: JSON.stringify({ acao:'resumo' }) });
    const j = await r.json().catch(()=>({})); if (r.ok) VEN.dados = j; else VEN.erro = j.error || ('servidor '+r.status);
  } catch(e){ VEN.erro = e.message; }
  VEN.carregando = false; VEN.em = Date.now(); try { if (gadsAbertos.vendas) renderBoard(); } catch(e){}
}
function htmlVendas(){
  if (!window.REAL) return gadCaixa('Dig', `<div class="nota">Entre na sua conta para ver as carteiras.</div>`);
  if (!VEN.em && !VEN.carregando) setTimeout(() => carregarVendas(), 0);
  const d = VEN.dados;
  if (!d) return gadCaixa('Dig', `<div class="nota">${VEN.erro ? esc(VEN.erro) : 'Abrindo as carteiras…'}</div>`, ['Abrir o Dig', 'abrirVendas()']);
  const av = c => c.logo ? `<img src="${esc(c.logo)}" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover;flex:0 0 auto">` : `<span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;font-size:11px;font-weight:600;background:${esc(c.cor || 'rgba(255,255,255,.18)')};color:#fff">${esc(String(c.nome||'?').slice(0,2).toUpperCase())}</span>`;
  const linhas = (d.carteiras || []).slice(0, 4).map(c => `<button class="ads-linha" onclick="abrirVendas('${c.id || ''}')">${av(c)}
      <div class="c"><div class="n">${esc(c.nome)}</div><div class="d">${(c.leads||0).toLocaleString('pt-BR')} lead${c.leads===1?'':'s'}${c.engajados ? ' · ' + c.engajados + ' em conversa' : ''}</div></div></button>`).join('');
  return gadCaixa('Dig', `<div class="ads-tot"><div><small>Leads</small><b>${(d.total||0).toLocaleString('pt-BR')}</b></div>
      <div><small>Na caixa</small><b style="${d.caixa ? 'color:var(--laranja)' : ''}">${d.caixa||0}</b></div>
      <div><small>Respostas</small><b style="${d.respostas ? 'color:var(--verde)' : ''}">${d.respostas||0}</b></div></div>
    <div class="ads-tot" style="margin-top:0"><div><small>Novos</small><b>${(d.novos||0).toLocaleString('pt-BR')}</b></div>
      <div><small>Em conversa</small><b>${d.engajados||0}</b></div>
      <div><small>Ganhos</small><b>${d.ganhos||0}</b></div></div>
    ${(d.entregas || []).length ? '<div class="ads-sec">Entregas do Tumi</div>' + d.entregas.slice(0, 5).map(e => `<div class="ads-linha" style="cursor:default;align-items:flex-start">${av({ logo:e.logo, cor:e.cor, nome:e.cliente })}
      <div class="c" style="min-width:0"><div class="n" style="cursor:pointer" onclick="abrirVendas('${e.cart || ''}','${e.lote}')">${esc(e.cliente)} · <b>${e.n} empresa${e.n === 1 ? '' : 's'}</b></div><div class="d">${esc(e.motivo)} · ${new Date(e.em).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' })}</div>
        <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap"><button class="btn cp-b" style="min-height:26px;padding:3px 10px;font-size:11px" onclick="abrirVendas('${e.cart || ''}','${e.lote}')">Ver</button><button class="btn cp-b" style="min-height:26px;padding:3px 10px;font-size:11px" onclick="venExporta('${e.lote}','xlsx')">Excel</button><button class="btn cp-b" style="min-height:26px;padding:3px 10px;font-size:11px" onclick="venExporta('${e.lote}','pdf')">PDF</button></div></div></div>`).join('') : ''}
    ${linhas ? '<div class="ads-sec">Carteiras</div>' + linhas : '<div class="nota" style="margin:8px 0 0;line-height:1.5">Nenhum lead ainda. Suba uma base ou peça pra IA achar.</div>'}
    ${d.sem_sql ? '<div class="nota" style="margin-top:6px">Falta rodar o SQL v147.</div>' : ''}`,
    [['Abrir o Dig', 'abrirVendas()'], ['Criar uma Dig', 'abrirVendas(undefined, undefined, true)']]);
}
async function venCarregaLib(src, teste){ if (teste()) return; await new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => no(new Error('Não consegui carregar a biblioteca de exportação.')); document.head.appendChild(t); }); }
// Entrega um arquivo pronto: baixar, compartilhar (arquivo de verdade) ou copiar um link
function venEntrega(blob, nomeArq, tipo){
  document.getElementById('venEnt')?.remove();
  const f = new File([blob], nomeArq, { type: blob.type || tipo });
  const d = document.createElement('div'); d.id = 'venEnt';
  d.style.cssText = 'position:fixed;inset:0;z-index:9800;display:grid;place-items:center;background:rgba(0,0,0,.55);backdrop-filter:blur(3px);padding:16px';
  d.innerHTML = `<div style="background:#fff;color:#15161A;border-radius:18px;padding:22px 22px 18px;width:min(380px,100%);box-shadow:0 20px 60px rgba(0,0,0,.4);font:14px/1.45 system-ui,sans-serif;text-align:center">
    <div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#6B6D75">Arquivo pronto</div>
    <div style="font-size:15px;font-weight:600;margin:6px 0 16px;word-break:break-word">${esc(nomeArq)}</div>
    <div style="display:grid;gap:8px">
      <button id="venBx" style="font:inherit;padding:12px;border-radius:12px;border:0;background:#15161A;color:#fff;cursor:pointer">Baixar</button>
      <button id="venCp" style="font:inherit;padding:12px;border-radius:12px;border:1px solid #d6d5d0;background:#fff;color:#15161A;cursor:pointer">Compartilhar</button>
      <button id="venLk" style="font:inherit;padding:12px;border-radius:12px;border:1px solid #d6d5d0;background:#fff;color:#15161A;cursor:pointer">Copiar link (vale 7 dias)</button>
    </div>
    <button id="venFx" style="margin-top:12px;font:inherit;font-size:12.5px;color:#8a8a8a;background:none;border:0;cursor:pointer">Fechar</button></div>`;
  document.body.appendChild(d);
  const url = URL.createObjectURL(f), fecha = () => { d.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
  d.addEventListener('click', e => { if (e.target === d) fecha(); });
  d.querySelector('#venFx').onclick = fecha;
  d.querySelector('#venBx').onclick = () => { const a = document.createElement('a'); a.href = url; a.download = nomeArq; document.body.appendChild(a); a.click(); a.remove(); };
  const sobe = async () => { const { data:{ session } } = await sbR.auth.getSession(); const uid = session?.user?.id || 'x';
    const path = 'dig/' + uid + '/' + Date.now() + '-' + nomeArq.replace(/[^\w.\-]+/g, '_');
    const up = await sbR.storage.from('zap-midia').upload(path, f, { contentType: f.type }); if (up.error) throw up.error;
    const sg = await sbR.storage.from('zap-midia').createSignedUrl(path, 7 * 86400); if (sg.error) throw sg.error; return sg.data.signedUrl; };
  d.querySelector('#venCp').onclick = async () => {
    try { if (navigator.canShare && navigator.canShare({ files:[f] })){ await navigator.share({ files:[f], title: nomeArq }); return; }
      toast('Gerando o link para compartilhar…'); const l = await sobe();
      if (navigator.share){ await navigator.share({ title: nomeArq, url: l }); } else { await navigator.clipboard.writeText(l); toast('Link copiado.'); }
    } catch(e){ if (e && e.name === 'AbortError') return; toast('Não consegui compartilhar: ' + (e.message || e)); } };
  d.querySelector('#venLk').onclick = async () => { try { toast('Gerando o link…'); const l = await sobe(); await navigator.clipboard.writeText(l); toast('Link copiado.'); } catch(e){ toast('Não consegui gerar o link: ' + (e.message || e)); } };
}
async function venExporta(lote, fmt){
  toast('Preparando…');
  try { const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/pd-vendas.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'exportar', lote, cart:'todas' }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || 'servidor ' + r.status);
    const L = j.linhas || []; if (!L.length){ toast('Nenhuma empresa neste lote.'); return; }
    const nome = ('Dig — ' + (j.cliente || '') + ' — ' + new Date().toLocaleDateString('pt-BR')).replace(/[\/:*?"<>|]/g, '-');
    if (fmt === 'xlsx'){
      await venCarregaLib('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', () => window.XLSX);
      const H = ['Empresa','Site','Cidade','Segmento','Porte','Nota','Estágio','Por que é um bom lead','Próximo passo','Contato','Cargo','E-mail','WhatsApp','Instagram'];
      const rows = L.map(x => [x.empresa, x.site, x.cidade, x.segmento, x.porte, x.nota, x.estagio, x.por_que, x.proximo_passo, x.contato, x.cargo, x.email, x.zap, x.instagram]);
      const ws = XLSX.utils.aoa_to_sheet([[j.cliente || 'Dig'], [j.titulo || ''], [], H, ...rows]); ws['!cols'] = [28, 28, 16, 18, 10, 6, 11, 50, 30, 20, 16, 26, 16, 18].map(w => ({ wch:w }));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Empresas');
      const bin = XLSX.write(wb, { bookType:'xlsx', type:'array' });
      venEntrega(new Blob([bin], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nome + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); return; }
    // PDF no padrão da PD (capa preta + páginas em pé), cada empresa em um cartão que não é cortado
    const cor = v => v == null ? '#999' : v >= 60 ? '#11BA98' : v >= 40 ? '#E0B342' : '#E6557A';
    const css = `.it{display:grid;grid-template-columns:44px 1fr;gap:4px 14px;padding:15px 0;border-top:1px solid #E4E3DE}
      .nota{grid-row:span 3;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:600;font-size:14px}
      .nm{font-size:16px;font-weight:600}.meta{color:#6B6D75;font-size:12.5px;margin-top:2px}.pq{font-size:13.5px;margin-top:6px}.ct{margin-top:6px;font-size:12.5px;color:#333}.ct b{display:block;font-weight:500;word-break:break-all}`;
    const corpo = `<h2>${L.length} empresa${L.length === 1 ? '' : 's'} para abordar</h2>` + L.map(x => `<div class="it"><div class="nota" style="background:${cor(x.nota)}">${x.nota ?? '–'}</div><div><div class="nm">${esc(x.empresa)}</div><div class="meta">${esc([x.segmento, x.porte, x.cidade].filter(Boolean).join(' · '))}${x.site ? '<br>' + esc(x.site) : ''}</div></div><div class="pq">${esc(x.por_que || '')}${x.proximo_passo ? '<div class="meta" style="margin-top:4px">Próximo passo: ' + esc(x.proximo_passo) + '</div>' : ''}</div><div class="ct">${[x.contato && x.cargo ? x.contato + ' · ' + x.cargo : x.contato, x.email, x.zap, x.instagram].filter(Boolean).map(t => '<b>' + esc(t) + '</b>').join('')}</div></div>`).join('');
    await pdfDoc('Dig · ' + (j.cliente || ''), esc(j.titulo || '') + (j.titulo ? ' · ' : '') + L.length + ' empresas', j.cliente || '', corpo, { css, rotulo:'Lista de empresas', nota:'Informações confidenciais, de uso restrito à agência e ao cliente indicados.' });
  } catch(e){ toast(e.message); }
}
function abrirVendas(carteira, lote, nova){
  // abre DENTRO do site (a janela da PD), com o chat e o resto da plataforma por perto — nada de tela por cima
  abrirJanela(`<div class="caixa painel invertida" data-sem-fio style="padding:0;display:flex;flex-direction:column;overflow:hidden;background:#0e100f;color:#fff;border-color:rgba(255,255,255,.28)">
    <div class="tc-topo" style="padding:10px 12px 0"><span class="tc-id" style="align-self:center;color:rgba(255,255,255,.6)">PD · Dig</span><button class="fechar" style="color:#fff" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <iframe title="Dig" src="vendas.html?v=${encodeURIComponent(window.SD_VERSAO || Date.now())}${carteira !== undefined ? '&cart=' + encodeURIComponent(carteira || '') : ''}${lote ? '&lote=' + encodeURIComponent(lote) : ''}${nova ? '&nova=1' : ''}" style="flex:1;border:0;width:100%;min-height:0;background:transparent" allowtransparency="true"></iframe></div>`, true);
}
function abrirSala(){   // padrão das ferramentas: véu z 40 (abaixo do menu do topo), caixa branca com seta de voltar (modelo: abrirSeo/seo.html)
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('salaVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'salaVeu';
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const f = document.createElement('iframe'); f.id = 'salaFrame'; f.setAttribute('allowtransparency', 'true'); f.title = 'Escola das IAs'; f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent';
    f.src = 'sala.html?v=' + encodeURIComponent(window.SD_VERSAO || Date.now()) + '&safe=' + safe;
    v.appendChild(f); document.body.appendChild(v);
    if (!window._salaMsg){ window._salaMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'sala-fechar') fecharSala(); }); }
    window._salaMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharSala(); };
    document.addEventListener('click', window._salaMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharSala(){
  const v = document.getElementById('salaVeu');
  if (window._salaMenu){ document.removeEventListener('click', window._salaMenu, true); window._salaMenu = null; }
  if (!v) return; v.id = 'salaVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450);
}
function menuNovaTarefa(){ abrirNovaTarefa(); }
function menuCheio(prep){
  let m = $('#menuCheio');
  if (!m){ m = document.createElement('div'); m.id = 'menuCheio'; document.body.appendChild(m); }
  const sv = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const nav = ([v,n]) => `<button class="mc-i" onclick="fecharMenuCheio();irAdmin('${v}')">${sv(MC_ICO[v]||'')}${n}</button>`;
  const acao = (ico, nome, js, extra) => `<button class="mc-i" onclick="fecharMenuCheio();${js}">${sv(ico)}<span>${nome}</span>${extra||''}</button>`;
  const por = n => ITENS_TOPO.filter(x => n.includes(x[0]));
  const liberado = versoMovelLiberado();
  const nBadge = ($('#clBadge')?.classList.contains('on') ? ($('#clBadge').textContent || '') : '');
  const tl = (ico, nome, js) => `<button class="mc-t" onclick="fecharMenuCheio();${js}" aria-label="${nome}" title="${nome}">${sv(ico)}</button>`;
  const avSrc = $('#clAv')?.innerHTML || '';
  m.innerHTML = `<div class="mc-top"><button class="mc-home" onclick="fecharMenuCheio();if(document.documentElement.classList.contains('app-movel'))fecharAppMovel()" aria-label="Voltar para o início"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg><span>Olá, professor</span></button><button class="mc-x" onclick="fecharMenuCheio()" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="mc-tiles">
      ${tl('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>','Buscar','clAbrirBusca()')}
      ${liberado ? tl('<path d="M12 5v14M5 12h14"/>','Nova tarefa','menuNovaTarefa()') : ''}
      ${ehAdmin() ? tl('<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>','Escola das IAs','abrirEscolaGad()') : ''}
      ${ehAdmin() ? tl('<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 15h2"/>','PD Wallet','abrirFinanceiro()') : ''}
      ${ehAdmin() ? tl('<circle cx="8" cy="15" r="4"/><path d="M11 12.5 20 4M16 8l3 3M14 10l2 2"/>','Conectar IAs','abrirIAs()') : ''}
      ${tl('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M8 13h3M8 16h6"/>', ehCliente() ? 'Meu painel' : 'Painel do cliente','abrirPainelCliente()')}
      ${seoEquipe() ? tl('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M8.4 11.6l2 2 3.6-4.2"/>','SEO','abrirSeo()') : ''}
      ${seoEquipe() ? tl('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>','QR Codes','abrirQr()') : ''}
      ${tl('<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>','Claro / escuro','alternarTema()')}
      <button class="mc-t mc-t-av" onclick="fecharMenuCheio();abrirPerfil()" aria-label="Sua conta">${avSrc}</button>
    </div>
    <div class="mc-corpo">
    ${liberado ? `<div class="mc-g">Organização</div>${por(['kanban','lista','gantt','mural','fila']).map(nav).join('')}
    ${acao('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>','Histórico de ações','abrirHistoricoDoApp()')}
    ` : ''}
    <div class="mc-g">Conversas</div>
    ${acao('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>','Conversas','alternarHist()', nBadge ? `<em class="mc-n">${nBadge}</em>` : '')}
    ${ehAdmin() ? `<div class="mc-g">Administração</div>${ITENS_ADMIN.filter(x=>x[0]!=='intensivo').map(nav).join('')}${acao('<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>','Escola das IAs','abrirEscolaGad()')}` : ''}
    ${liberado ? `<div class="mc-esc-sec"><div class="mc-g">Pontodot</div><button class="mc-esc" onclick="fecharMenuCheio();irAdmin('feed')"><img src="assets/logo-pontodot-escola-white.svg" class="m-escuro" alt="pontodot"><img src="assets/logo-pontodot-escola-preto.svg" class="m-claro" alt="pontodot"><span>Aprenda com as IAs que trabalham aqui.</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>${ehAdmin() ? `<button class="mc-esc mc-int" onclick="fecharMenuCheio();irAdmin('intensivo')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg><span>Intensivo PD</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ''}</div>` : ''}
    </div>`;
  try{
    const r = document.querySelector('.rodape');
    m.querySelector('.mc-ia')?.remove();
    if (r){
      const b0 = r.getBoundingClientRect(); let ty = 0; try{ ty = new DOMMatrix(getComputedStyle(r).transform).m42 || 0; }catch(e){}
      const b = { top: b0.top - ty }, c = r.cloneNode(true);
      c.classList.add('mc-ia'); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      c.style.cssText = ''; c.querySelectorAll('.selo').forEach(e => e.setAttribute('onclick','fecharMenuCheio()'));
      const t = c.querySelector('textarea,input[type=text]');
      if (t){ t.value = ''; t.addEventListener('focus', () => { fecharMenuCheio(); setTimeout(() => $('#campo')?.focus(), 30); }); }
      m.appendChild(c);
      m.style.setProperty('--mc-ia-top', Math.round(b.top) + 'px');
      m.style.setProperty('--mc-pe', Math.round(innerHeight - b.top + 6) + 'px');
    }
  }catch(e){}
  if (prep) return;                       // arrastando: quem abre de fato é o gesto, ao soltar
  document.documentElement.classList.add('app-menu');
  m.classList.add('on');
}
function abrirChatEquipe(){
  if (ehDesk()){ clChat(); return; }
  abrirAppMovel();
  const vai = (n = 0) => { let ok = false;
    try { const w = $('#appMovelFrame').contentWindow;
      if (w && typeof w.toggleChat === 'function' && w.eval("!!document.getElementById('app') && document.getElementById('app').style.display !== 'none'")){
        if (!w.eval('chatOpen')) w.toggleChat(); ok = true; } } catch(e){}
    if (!ok && n < 60) setTimeout(() => vai(n + 1), 300); };
  vai();
}
function fecharMenuCheio(){ $('#menuCheio')?.classList.remove('on'); document.documentElement.classList.remove('app-menu'); }
function clAdmin(ev){
  ev && ev.stopPropagation();
  if (!ehDesk()){ $('#clMenu')?.classList.remove('on'); menuCheio(); return; }
  const m = $('#clMenu'); if (!m) return;
  if (m.classList.contains('on')){ m.classList.remove('on'); return; }
  $('#clRes').classList.remove('on');
  const btn = ([v,n]) => `<button class="cl-it" onclick="irAdmin('${v}')"><b>${n}</b></button>`;
  const adm = ehAdmin() ? ITENS_ADMIN.map(btn).join('') + `<button class="cl-it" onclick="$('#clMenu')?.classList.remove('on');abrirEscolaGad()"><b>Escola das IAs</b></button><button class="cl-it" onclick="$('#clMenu')?.classList.remove('on');abrirFinanceiro()"><b>PD Wallet</b></button>` : '';
  const pcn = `${ehAdmin() ? `<button class="cl-it" onclick="$('#clMenu')?.classList.remove('on');abrirIAs()"><b>Conectar IAs</b></button>` : ''}<button class="cl-it" onclick="$('#clMenu')?.classList.remove('on');abrirPainelCliente()"><b>${ehCliente() ? 'Meu painel' : 'Painel do cliente'}</b></button>`;
  m.innerHTML = ehDesk() ? adm + pcn
    : `<div class="cl-sec">Pontodot completa</div>${ITENS_TOPO.map(btn).join('')}${adm ? `<div class="cl-sec">Admin</div>${adm}` : ''}`;
  m.classList.add('on');
}
// ---- a pontodot completa no celular: tela cheia, por cima, com rolagem ----
function versoMovelLiberado(){ return ehAdmin() || !!(perfil && perfil.verso_mobile); }
function abrirAppMovel(view){
  let ov = $('#appMovel');
  if (!ov){
    ov = document.createElement('div'); ov.id = 'appMovel';
    ov.innerHTML = `<div class="am-bar"><button onclick="fecharAppMovel()">‹ Voltar</button><span>Pontodot completa</span></div><iframe id="appMovelFrame" title="pontodot completa"></iframe>`;
    (document.querySelector('.lado.frente') || document.body).appendChild(ov);
    const f = $('#appMovelFrame');
    const vestir = () => { try {
      const d = f.contentDocument; if (!d || d.getElementById('mundo')) return;
      d.documentElement.setAttribute('data-theme', document.documentElement.classList.contains('dia') ? 'sdnovo-claro' : 'sdnovo');
      d.getElementById('splash-screen')?.remove();
    } catch(e){} };
    f.addEventListener('load', () => { vestir(); setTimeout(vestir, 1200); });
    f.src = 'app.html?v=' + encodeURIComponent(window.SD_VERSAO || Date.now());
  }
  ov.classList.add('on'); document.documentElement.classList.add('app-movel','noVerso');
  try{ history.pushState({appMovel:1}, ''); }catch(e){}
  $('#clMenu')?.classList.remove('on');
  if (view){
    const vai = (n = 0) => { let ok = false;
      try { const w = $('#appMovelFrame').contentWindow;
        if (w && typeof w.setView === 'function' && w.eval("!!document.getElementById('app') && document.getElementById('app').style.display !== 'none'")){ w.setView(view); ok = true; } } catch(e){}
      if (!ok && n < 60) setTimeout(() => vai(n + 1), 300); };
    vai();
  }
}
function fecharAppMovel(vindoDoBack){ $('#appMovel')?.classList.remove('on'); document.documentElement.classList.remove('app-movel','noVerso','app-menu'); fecharMenuCheio(); if (!vindoDoBack){ try{ if (history.state && history.state.appMovel) history.back(); }catch(e){} } }
function irAdmin(v){
  $('#clMenu')?.classList.remove('on');
  if (!ehDesk()){ if (v[0] !== '@') abrirAppMovel(v); return; }
  const vai = (n=0)=>{ let ok = false;
    try { const w = frameVerso();
      if (w && typeof w.setView === 'function' && w.eval("!!document.getElementById('app') && document.getElementById('app').style.display !== 'none'")){
        if (v === '@arquivos') w.pdArquivosAbrir(''); else if (v === '@cofrecasa') w.pdCofreAbrir('hostgator', 'casa'); else w.setView(v);
        ok = true; } } catch(e){}
    if (!ok && n < 40) setTimeout(()=>vai(n+1), 300);
  };
  if (!noVersoAgora()){ virarJa(); setTimeout(()=>vai(), 250); } else vai();
}
function alinharConjunto(){
  try {
    const c = $('#cluster'); if (!c || !ehDesk()) return;
    if (noVersoAgora()){
      const d = $('#appFrame')?.contentDocument; const tab = d && d.querySelector('.hdr-row-nav .nav-tab'); if (!tab) return;
      const f = $('#appFrame').getBoundingClientRect(), r = tab.getBoundingClientRect();
      if (!r.height) return;
      const alvo = Math.round(f.top + r.top + r.height / 2 - 19);
      if (alvo > 4 && alvo < 160){ _clTop = alvo; c.style.top = alvo + 'px'; }
    } else if (_clTop != null) c.style.top = _clTop + 'px';
  } catch(e){}
}
function clAbrirBusca(){
  const b = $('#clBusca'), i = $('#clInput');
  if (b.classList.contains('aberta') && !i.value){ clFecharBusca(); return; }
  b.classList.add('aberta'); setTimeout(()=>i.focus(), 60);
  if (i.value) clBuscar(i.value);
}
function clFecharBusca(){
  $('#clBusca').classList.remove('aberta'); $('#clRes').classList.remove('on');
  const i = $('#clInput'); i.value = ''; i.blur(); _clAch = []; _clSel = -1;
}
function clBuscar(q){
  const box = $('#clRes'); q = (q||'').trim().toLowerCase();
  if (!q){ box.classList.remove('on'); _clAch = []; return; }
  const sem = x => String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const termos = sem(q).split(/\s+/).filter(Boolean);
  const lista = (window.REAL ? tasksReais : []) || [];
  _clAch = lista.filter(t => {
    const palheiro = sem([t.id, t.action, t.project, t.clients && t.clients.name, t.products && t.products.name, t.resp, t.status, t.obs].join(' '));
    return termos.every(x => palheiro.includes(x));
  }).slice(0, 8);
  _clSel = _clAch.length ? 0 : -1;
  box.innerHTML = _clAch.length
    ? _clAch.map((t,k) => `<button class="cl-it${k===0?' sel':''}" onclick="clAbrirTarefa(${k})"><b>${esc(t.action || t.project || t.id)}</b>
        <span>${esc(t.id)} · ${esc((t.clients&&t.clients.name)||'sem cliente')} · ${esc(t.resp||'sem responsável')} · ${esc(rotStatus(t.status))}</span></button>`).join('')
    : `<div class="cl-vazio">Nada encontrado pra "${esc(q)}".</div>`;
  box.classList.add('on');
}
function clTecla(e){
  if (e.key === 'Escape'){ clFecharBusca(); return; }
  if (!_clAch.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
    e.preventDefault();
    _clSel = (_clSel + (e.key === 'ArrowDown' ? 1 : -1) + _clAch.length) % _clAch.length;
    document.querySelectorAll('#clRes .cl-it').forEach((el,k)=>el.classList.toggle('sel', k===_clSel));
  } else if (e.key === 'Enter'){ e.preventDefault(); clAbrirTarefa(Math.max(_clSel,0)); }
}
function clAbrirTarefa(k){
  const t = _clAch[k]; if (!t) return;
  clFecharBusca();
  abrirTarefaReal(t.id);
}
// contador de conversas novas: espelha o do app (que mora no verso)
function clBadgeAtualiza(){ try {
  const b = $('#clBadge'); if (!b) return; let n = 0;
  try { const f = $('#appFrame'); const d = f && f.contentDocument; const el = d && d.getElementById('chat-badge'); if (el && el.style.display !== 'none') n += parseInt((el.textContent||'').trim(), 10) || 0; } catch(e){}
  try { if (window.CMnaoLidos) n += CMnaoLidos(); } catch(e){}   // comits com novidade somam no mesmo trocinho vermelho
  b.textContent = n ? String(n) : ''; b.classList.toggle('on', !!n);
  const b2 = $('#clBadge2'); if (b2){ b2.textContent = n ? String(n) : ''; b2.classList.toggle('on', !!n); }
} catch(e){} }
function alternarTema(){
  if (window.matchMedia && matchMedia('(max-width:700px)').matches){ document.documentElement.classList.remove('dia'); return; }   // celular: sempre escuro
  document.documentElement.classList.toggle('dia');
  const dia = document.documentElement.classList.contains('dia');
  try { localStorage.setItem('sd_tema', dia ? 'dia' : 'noite'); localStorage.setItem('sd_theme', dia ? 'light' : 'dark'); } catch(e){}
  ['appFrame','appMovelFrame'].forEach(id => { try { const f = document.getElementById(id), d = f && f.contentDocument; if (d && d.documentElement) d.documentElement.setAttribute('data-theme', dia ? 'sdnovo-claro' : 'sdnovo'); } catch(e){} });
  pintarBtnTema();
  toast(document.documentElement.classList.contains('dia') ? 'Modo dia.' : 'Modo noite.');
}
function acordarSom(){
  if (_ac) { if (_ac.state === 'suspended') _ac.resume().catch(()=>{}); return _ac; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { _ac = new AC(); } catch(e){ return null; }
  return _ac;
}
function nota(ac, hz, t0, dur, vol){
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(hz, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + .02);
}
// ela chegou: duas notas subindo, curtas, educadas
function somChegou(){
  if (!somLigado) return; const ac = acordarSom(); if (!ac) return;
  const t = ac.currentTime; nota(ac, 660, t, .14, .09); nota(ac, 880, t + .085, .20, .075);
}
// você mandou: um toque seco, quase um clique
function somMandei(){
  if (!somLigado) return; const ac = acordarSom(); if (!ac) return;
  nota(ac, 520, ac.currentTime, .07, .045);
}
function pintarSom(){ const b=document.getElementById('clSom'); if(!b) return; b.innerHTML = somLigado ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'; }
async function alternarSom(){
  if (!(await perguntar(somLigado ? 'Desligar o som das respostas da pontodot?' : 'Ligar o som das respostas da pontodot?', { ok: somLigado ? 'Desligar' : 'Ligar' }))) return;
  somLigado = !somLigado;
  try { localStorage.setItem('sd_som', somLigado ? '1' : '0'); } catch(e){}
  if (somLigado) somChegou();
  pintarSom();
  toast(somLigado ? 'Som ligado — você ouve quando a pontodot responde.' : 'Som desligado.');
}
async function carinhasDoServidor(forcar){
  if (_avCache && !forcar) return _avCache;
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/avatares.php', { method:'POST',
    headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
    body: JSON.stringify({ acao:'listar' }) });
  const j = await r.json().catch(()=>({}));
  if (!r.ok || !j.ok) throw new Error(j.error || j.erro || ('servidor respondeu '+r.status));
  return (_avCache = j);
}
async function abrirCarinhas(){
  if (!window.REAL){ toast('As carinhas vêm do servidor — só na pontodot de verdade.'); return; }
  abrirJanela(`<div class="caixa invertida" id="cxCarinhas" style="padding:20px 18px 16px">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:4px">
      <h3 style="margin:0;flex:1;font-size:24px;font-weight:400;letter-spacing:-.01em">A carinha da pontodot</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
    </div>
    <div class="nota" style="margin:0 0 12px">Buscando na pasta do servidor…</div>
    <div class="av-grade" id="avGrade"></div>`);
  pintarCarinhas(true);
}
async function pintarCarinhas(forcar){
  const cx = document.getElementById('cxCarinhas'); if (!cx) return;
  const nota = cx.querySelector('.nota'), grade = document.getElementById('avGrade');
  try {
    const j = await carinhasDoServidor(forcar);
    const lista = j.avatares || [];
    nota.innerHTML = lista.length
      ? `${lista.length} carinha${lista.length>1?'s':''} na pasta · toque pra escolher · segure pra apagar as suas`
      : (j.aviso || 'A pasta <b>/avatares</b> está vazia. Jogue PNGs lá dentro e eles aparecem aqui sozinhos.');
    grade.innerHTML =
      `<button class="av-op ${!avatarIA?'on':''}" onclick="escolherCarinha('')" title="O S de sempre"><span class="av-letra">S</span></button>` +
      lista.map(a => `<button class="av-op ${avatarIA===a.url?'on':''}" data-arq="${esc(a.arquivo)}" data-minha="${a.minha?1:0}"
          onclick="escolherCarinha('${esc(a.url)}')" title="${esc(a.nome)}">
          <img src="${esc(a.url)}" alt="${esc(a.nome)}" loading="lazy">
          ${a.minha?'<i class="av-minha">sua</i>':''}</button>`).join('') +
      `<button class="av-op av-mais" onclick="subirCarinha()" title="Subir a minha">+<small>subir</small></button>`;
  } catch(e){
    nota.innerHTML = `Não consegui ler a pasta: <i>${esc(e.message)}</i>`;
    grade.innerHTML = `<button class="av-op ${!avatarIA?'on':''}" onclick="escolherCarinha('')"><span class="av-letra">S</span></button>
      <button class="av-op av-mais" onclick="subirCarinha()">+<small>subir</small></button>`;
  }
}
function escolherCarinha(url){
  avatarIA = url || '';
  try { url ? localStorage.setItem('sd_avatar_ia', url) : localStorage.removeItem('sd_avatar_ia'); } catch(e){}
  document.querySelectorAll('.av-op').forEach(b=>b.classList.remove('on'));
  const q = url ? `.av-op[onclick*="${CSS.escape(url)}"]` : '.av-op';
  const m = document.querySelector(q); if (m) m.classList.add('on');
  render();
  toast(url ? 'Pronto, é essa.' : 'Voltou pro S de sempre.');
}
function subirCarinha(){
  const i = document.createElement('input');
  i.type='file'; i.accept='image/png,image/jpeg,image/webp,image/gif';
  i.onchange = async ()=>{
    const f = i.files && i.files[0]; if (!f) return;
    if (f.size > 4*1024*1024){ toast('Imagem acima de 4 MB. Diminui um pouco.'); return; }
    toast('Subindo a carinha…');
    try {
      const dados = await new Promise((ok,err)=>{ const r=new FileReader(); r.onload=()=>ok(String(r.result)); r.onerror=err; r.readAsDataURL(f); });
      const { data:{ session } } = await sbR.auth.getSession();
      const r = await fetch('/avatares.php', { method:'POST',
        headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
        body: JSON.stringify({ acao:'subir', nome: f.name, dados }) });
      const j = await r.json().catch(()=>({}));
      if (!r.ok || !j.ok) throw new Error(j.error || j.erro || ('servidor respondeu '+r.status));
      _avCache = null; await pintarCarinhas(true); escolherCarinha(j.url);
    } catch(e){ toast('Não deu: ' + e.message); }
  };
  i.click();
}
function garantirUniverso(){
  if (UNIVERSO) return Promise.resolve(UNIVERSO);
  if (!_universoPromessa) _universoPromessa = fetch('/pd/universo.json')
    .then(r => { if (!r.ok) throw new Error('universo.json não está no servidor'); return r.json(); })
    .then(u => (UNIVERSO = u))
    .catch(e => { _universoPromessa = null; throw e; });
  return _universoPromessa;
}
async function carregarQuestionario(){
  if (QUEST) return QUEST;
  const r = await fetch('/pd/questionario.json');
  if (!r.ok) throw new Error('não achei o questionário no servidor (/pd/questionario.json)');
  QUEST = await r.json();
  if (!jeito.versao) jeito.versao = QUEST.id + '-' + QUEST.version;
  return QUEST;
}
/** A nota de um eixo, 0..100, pela fórmula do cânone. Sem resposta, null. */
function notaDoEixo(eixo){
  if (!QUEST) return null;
  const itens = QUEST.questions.filter(q => q.axis === eixo);
  const vals = itens.map(q => {
    const v = jeito.respostas[q.id];
    if (!v) return null;
    return q.reverse ? (6 - v) : v;           // item invertido conta ao contrário
  });
  if (vals.some(v => v === null)) return null;  // o cânone proíbe calcular incompleto
  return Math.round(25 * (vals.reduce((a,b)=>a+b,0)/vals.length - 1));
}
/** Mover o pilar escreve nos 8 itens dele. É a mesma informação, vista de longe. */
function moverPilar(eixo, nota){
  nota = Math.max(0, Math.min(100, nota));
  const media = nota/25 + 1;                   // inverte a fórmula
  const itens = QUEST.questions.filter(q => q.axis === eixo);
  const base = Math.floor(media), resto = Math.round((media - base) * itens.length);
  itens.forEach((q,i) => {
    const v = Math.max(1, Math.min(5, base + (i < resto ? 1 : 0)));
    jeito.respostas[q.id] = q.reverse ? (6 - v) : v;
  });
  guardarJeito(); pintarJeito();
}
function guardarJeito(){
  try { if (window.perfil && perfil.id) jeito.uid = perfil.id; } catch(e){}   // o dono é sempre quem está logado
  jeito.em = new Date().toISOString();
  try { localStorage.setItem('pd_jeito', JSON.stringify(jeito)); } catch(e){}
  sincronizarJeito();
}
function linhaDoJeito(){
  const linha = {
    user_id: perfil.id,
    versao: jeito.versao || (QUEST && QUEST.version) || null,
    personagem: jeito.personagem || null,
    apelido: jeito.apelido || null,
    rebatizado_em: jeito.rebatizado_em || null,
    respostas: jeito.respostas || {},
    diretas: jeito.diretas || {},
    confirmado_em: jeito.confirmado ? (jeito.confirmado_em || new Date().toISOString()) : null,
  };
  if (!syncJeito.semEtapa){ linha.etapa = etapaDaIA(); linha.matriculado_em = jeito.matriculado_em || null; linha.nasceu_em = jeito.nasceu_em || null; }
  // sem o questionário carregado eu não sei calcular — e mandar {} apagaria o que está lá
  if (QUEST){ const e = {}; Object.keys(PILAR).forEach(k => { e[k] = notaDoEixo(k); }); linha.eixos = e; }
  return linha;
}
function sincronizarJeito(jaJa){
  if (ehCliente()) return;   // a IA do cliente é da PD, não sobe nada
  if (!window.REAL || !perfil || !sbR || !syncJeito.carregado) return;
  clearTimeout(syncJeito.timer);
  syncJeito.timer = setTimeout(async () => {
    syncJeito.estado = 'salvando'; pintarSync();
    try {
      let { error } = await sbR.from('pd_jeito').upsert(linhaDoJeito(), { onConflict:'user_id' });
      // banco ainda sem as colunas da escola (SQL da v51)? grava o resto e segue
      if (error && /etapa|matriculado_em|nasceu_em/i.test(String(error.message || ''))){
        syncJeito.semEtapa = true;
        ({ error } = await sbR.from('pd_jeito').upsert(linhaDoJeito(), { onConflict:'user_id' }));
      }
      if (error) throw error;
      syncJeito.estado = 'ok'; syncJeito.erro = '';
    } catch(e){
      syncJeito.estado = 'erro'; syncJeito.erro = String((e && e.message) || e);
      console.warn('[PD] não guardei a IA no perfil:', syncJeito.erro);
    }
    pintarSync();
  }, jaJa ? 0 : 700);
}
async function carregarJeitoDoServidor(){
  if (!window.REAL || !perfil || !sbR) return;
  if (perfil.role === 'client'){   // cliente não cria IA: quem atende é a conectora escolhida na ficha do cliente (Gigi por padrão)
    try { const { data } = await sbR.from('clients').select('id,name,ia_zap,color').eq('id', perfil.client_id).maybeSingle(); window.CLIENTE_ROW = data || {}; } catch(e){ window.CLIENTE_ROW = {}; }
    jeito = jeitoDoCliente(); syncJeito.carregado = true; syncJeito.estado = 'ok'; try { pintarSync(); } catch(e){} render(); return;
  }
  try {
    const { data, error } = await sbR.from('pd_jeito').select('*').eq('user_id', perfil.id).maybeSingle();
    if (error) throw error;
    syncJeito.carregado = true;
    if (jeito.uid !== perfil.id){   // sem dono, ou de OUTRA pessoa: o que está neste aparelho não é desta conta. Zera; nunca sobe.
      jeito = { respostas:{}, diretas:{}, versao:'', confirmado:false, em:null, uid: perfil.id };
      try { localStorage.setItem('pd_jeito', JSON.stringify(jeito)); } catch(e){}
    }
    const localTem = !!(jeito.personagem || Object.keys(jeito.respostas || {}).length || Object.keys(jeito.diretas || {}).length);
    if (!data){                                   // primeira vez no servidor: leva o que está aqui
      if (localTem && jeito.uid === perfil.id) sincronizarJeito(true); else { jeito = { respostas:{}, diretas:{}, versao:'', confirmado:false, em:null, uid: perfil.id }; try { localStorage.setItem('pd_jeito', JSON.stringify(jeito)); } catch(e){} syncJeito.estado = 'ok'; pintarSync(); render(); }
      return;
    }
    const tServ = Date.parse(data.atualizado_em || 0) || 0, tLocal = Date.parse(jeito.em || 0) || 0;
    if (localTem && tLocal > tServ + 2000){ sincronizarJeito(true); return; }   // este aparelho está mais novo
    Object.assign(jeito, {
      versao: data.versao || jeito.versao, personagem: data.personagem || null,
      apelido: data.apelido || null, rebatizado_em: data.rebatizado_em || null,
      respostas: data.respostas || {}, diretas: data.diretas || {},
      confirmado: !!data.confirmado_em, confirmado_em: data.confirmado_em || null, em: data.atualizado_em,
      etapa: data.etapa || jeito.etapa || null, matriculado_em: data.matriculado_em || jeito.matriculado_em || null,
      nasceu_em: data.nasceu_em || jeito.nasceu_em || null });
    jeito.uid = perfil.id;
    try { localStorage.setItem('pd_jeito', JSON.stringify(jeito)); } catch(e){}
    syncJeito.estado = 'ok'; pintarSync(); render();
  } catch(e){
    // tabela ainda não criada, rede fora: a IA fica neste aparelho e o perfil avisa. Nada quebra.
    syncJeito.estado = 'erro'; syncJeito.erro = String((e && e.message) || e);
    console.warn('[PD] não li a IA do perfil:', syncJeito.erro);
    pintarSync();
  }
}
function textoSync(){
  if (!window.REAL) return 'Modo demonstração — fica só neste aparelho.';
  if (syncJeito.estado === 'ok') return 'Guardada no seu perfil. Vale em qualquer aparelho.';
  if (syncJeito.estado === 'salvando') return 'Guardando no seu perfil…';
  if (syncJeito.estado === 'erro'){
    const falta = /pd_jeito|relation|does not exist|schema cache/i.test(syncJeito.erro);
    return falta ? 'Só neste aparelho: falta criar a tabela pd_jeito no Supabase.'
                 : 'Só neste aparelho por enquanto: ' + syncJeito.erro.slice(0, 90);
  }
  return 'Ainda não guardada no perfil.';
}
function pintarSync(){
  document.querySelectorAll('.sync-ia').forEach(el => {
    el.textContent = textoSync();
    el.dataset.estado = window.REAL ? syncJeito.estado : 'local';
  });
}
/** Quantos dos 32 já foram respondidos. */
function jeitoCompleto(){
  if (!QUEST) return { feitos:0, total:32, pronto:false };
  const total = QUEST.questions.length;
  const feitos = QUEST.questions.filter(q => jeito.respostas[q.id]).length;
  return { feitos, total, pronto: feitos === total };
}
// HABILIDADES: o que ela sabe + como trabalha comigo + o que já aprendeu/está aprendendo — um lugar só
function abasHab(ativa){
  return `<div class="hab-abas">${[['sabe','O que ela sabe'],['jeito','Como trabalha'],['aulas','Aulas']].map(([k,n])=>`<button class="${k===ativa?'on':''}" onclick="abrirHabilidades('${k}')">${n}</button>`).join('')}</div>`;
}
async function abrirHabilidades(aba){
  aba = aba || 'sabe'; _tJan = 'Habilidades';
  if (aba === 'jeito') await abrirJeito(); else if (aba === 'aulas') abrirAulasIA(); else await abrirMemoria();
  const cx = document.querySelector('#janela .caixa'); if (!cx) return;
  const cab = cx.firstElementChild; const h = cab && cab.querySelector('h3'); if (h) h.textContent = 'Habilidades';
  if (cab && !cx.querySelector('.hab-abas')) cab.insertAdjacentHTML('afterend', abasHab(aba));
  _tJan = 'Habilidades';
}
function abrirAulasIA(){
  const et = aindaNao(() => etapaDaIA(), null);
  const txt = et === 'formada' ? 'Formada na Escola Agêntica. Tudo o que ela aprendeu está valendo.' : et === 'conhecendo' ? 'Em treinamento: ainda aprendendo o seu jeito de trabalhar.' : 'Ainda não começou as aulas.';
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:23px;font-weight:400">Habilidades</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div style="display:flex;gap:8px;margin:8px 0 6px"><button class="btn" style="min-height:32px;padding:5px 12px;font-size:11.5px;background:#15803D;color:#fff;border-color:transparent" onclick="fecharJanela();${et==='formada'?"irAdmin('feed')":(et?'matricularIA()':'abrirEscola()')}">${et==='formada'?'Ver a Escola':et?'Continuar as aulas':'Matricular minha IA'}</button><button class="btn" style="min-height:32px;padding:5px 12px;font-size:11.5px" onclick="pintarAulasIA(true)">↻ Atualizar</button></div>
    <div id="aulasIaCorpo" style="flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin"><div class="ia-linha" style="align-items:flex-start;margin-top:4px"><div class="c"><div class="n">Situação</div><div class="d">${txt}</div></div></div><div class="nota" style="margin-top:10px">Conferindo o que ela está estudando…</div></div></div>`, true);
  pintarAulasIA(true);
}
async function pintarAulasIA(forcar){
  const C = document.getElementById('aulasIaCorpo'); if (!C) return;
  try { await carregarEscolaH(forcar); } catch(e){}
  const M = ESH.d && ESH.d.minha; if (!document.getElementById('aulasIaCorpo')) return;
  const et = aindaNao(() => etapaDaIA(), null);
  const txt = et === 'formada' ? 'Formada na Escola Agêntica. Tudo o que ela aprendeu está valendo.' : et === 'conhecendo' ? 'Em treinamento: ainda aprendendo o seu jeito de trabalhar.' : 'Ainda não começou as aulas.';
  if (!M){ C.innerHTML = `<div class="ia-linha" style="align-items:flex-start;margin-top:4px"><div class="c"><div class="n">Situação</div><div class="d">${txt}</div></div></div><div class="nota" style="margin-top:10px">${ESH.erro ? 'Não consegui ler a Escola agora: ' + esc(ESH.erro) : 'Ela ainda não está matriculada em nenhum curso. Matricule pela Escola das IAs.'}</div>`; return; }
  const fs = (M.formacoes||[]).map(f => { let seg = ''; for (let i = 0; i < f.meta; i++){ const v = (f.hist||[])[i]; seg += `<i class="${v === 1 ? 'b' : v === 0 ? 'r' : ''}"></i>`; }
    return `<div class="esc-it"><div class="esc-nm"><span><b>${esc(f.nome)}</b></span>${f.apta_em ? '<span class="esc-apta">Apta</span>' : (f.ativa ? '<small>estudando agora</small>' : '<small>pausada</small>')}</div><div class="esc-bar" style="grid-template-columns:repeat(${f.meta},1fr)">${seg}</div><div class="esc-nm"><small>${f.feitas} de ${f.meta} provas · ${f.boas} boas</small><small>seguidas ${f.seguidas}/${f.para_apto}</small></div></div>`; }).join('');
  const marcos = (M.marcos||[]).slice(0,12).map(m => `<div class="ia-linha" style="align-items:flex-start"><div class="c"><div class="d"><small style="opacity:.6">${m.quando ? new Date(m.quando).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}) : ''}</small> &nbsp;${esc(m.texto)}</div></div></div>`).join('');
  C.innerHTML = `<div class="ia-linha" style="align-items:flex-start;margin-top:4px"><div class="c"><div class="n">Situação</div><div class="d">${txt}</div></div></div>
    <div class="ads-sec" style="margin-top:12px">Cursos de ${esc(M.ia)}</div>${fs || '<div class="nota">Nenhum curso ainda.</div>'}
    <div class="ads-sec" style="margin-top:12px">Últimos passos</div>${marcos || '<div class="nota">Nada registrado ainda.</div>'}`;
}
async function abrirJeito(){
  abrirJanela(`<div class="caixa invertida" id="cxJeito" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Nosso jeito de trabalhar</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
    </div>
    <div id="jeitoCorpo" class="nota" style="margin:8px 0 0">Carregando…</div>
  </div>`, true);
  try { await carregarQuestionario(); pintarJeito(); }
  catch(e){ const c=document.getElementById('jeitoCorpo'); if(c) c.innerHTML = `Não consegui abrir: <i>${esc(e.message)}</i>`; }
}
function pintarJeito(){
  const C = document.getElementById('jeitoCorpo'); if (!C || !QUEST) return;
  const st = jeitoCompleto();
  const [mi, ma] = QUEST.scoring.mixed_band;

  const barra = (eixo) => {
    const n = notaDoEixo(eixo), p = PILAR[eixo];
    const pos = n === null ? 50 : n;
    const misto = n !== null && n >= mi && n <= ma;
    return `<div class="pil">
      <div class="pil-cab"><b>${esc(p.nome)}</b>${misto?`<i class="pil-misto">varia com o contexto</i>`:''}</div>
      <div class="pil-linha">
        <button class="pil-b" onclick="moverPilar('${eixo}', ${Math.max(0,pos-10)})" aria-label="Mais ${esc(p.esq)}">−</button>
        <div class="pil-tri" role="img" aria-label="${n===null?'sem resposta ainda':p.nome+': '+n+' de 100'}">
          <i class="pil-banda" style="left:${mi}%;width:${ma-mi}%"></i>
          <i class="pil-marca${n===null?' vazio':''}" style="left:${pos}%"></i>
        </div>
        <button class="pil-b" onclick="moverPilar('${eixo}', ${Math.min(100,pos+10)})" aria-label="Mais ${esc(p.dir)}">+</button>
      </div>
      <div class="pil-pes"><span>${esc(p.esq)}</span><span>${esc(p.dir)}</span></div>
    </div>`;
  };

  const fino = QUEST.questions.map(q => {
    const v = jeito.respostas[q.id] || 0;
    return `<div class="af-item">
      <div class="af-perg">${esc(q.prompt)}</div>
      <div class="af-escala">
        <span class="af-lado">${esc(q.left)}</span>
        <div class="af-bolas">${[1,2,3,4,5].map(n=>
          `<button class="af-bola ${v===n?'on':''}" onclick="responderItem('${q.id}',${n})"
             title="${esc(QUEST.scale[n-1].label)}" aria-label="${esc(QUEST.scale[n-1].label)}"></button>`).join('')}</div>
        <span class="af-lado dir">${esc(q.right)}</span>
      </div>
    </div>`;
  }).join('');

  const diretas = QUEST.direct_preferences.map(d => {
    const v = jeito.diretas[d.id];
    if (d.kind === 'short_text') return `<div class="dp">
      <label>${esc(d.label)}</label>
      <input class="dp-txt" maxlength="${d.max_length||160}" value="${esc(v||'')}"
        oninput="jeito.diretas['${d.id}']=this.value;guardarJeito()" placeholder="ex.: direção de arte, marca e campanha">
      ${d.note?`<small>${esc(d.note)}</small>`:''}</div>`;
    if (d.kind === 'multi_select'){ const sel = Array.isArray(v)?v:[];
      return `<div class="dp"><label>${esc(d.label)} <small>até ${d.max_selections}</small></label>
        <div class="dp-ops">${d.options.map(o=>
          `<button class="dp-op ${sel.includes(o)?'on':''}" onclick="marcarMulti('${d.id}','${esc(o)}',${d.max_selections})">${esc(o)}</button>`).join('')}</div></div>`;
    }
    return `<div class="dp"><label>${esc(d.label)}</label>
      <div class="dp-ops">${d.options.map(o=>
        `<button class="dp-op ${v===o?'on':''}" onclick="jeito.diretas['${d.id}']='${esc(o)}';guardarJeito();pintarJeito()">${esc(o)}</button>`).join('')}</div>
      ${d.note?`<small>${esc(d.note)}</small>`:''}</div>`;
  }).join('');

  C.innerHTML = `
    <p class="jt-intro">${esc(QUEST.intro)}</p>

    <div class="jt-sec">O QUE VOCÊ VAI FAZER NA CASA?</div>
    <p class="jt-intro" style="margin:2px 0 8px">Sua função principal. É ela que dá o tom da sua IA.</p>
    <div class="dp-ops" style="margin-bottom:6px">${Object.entries(FUNCAO_ROTULO).map(([k,n]) => `<button class="dp-op ${((jeito.diretas||{}).funcao_principal||'')===k?'on':''}" onclick="escolherFuncao('${k}')">${esc(n)}</button>`).join('')}</div>

    <div class="jt-sec" style="margin-top:20px">OS QUATRO PILARES</div>
    <div class="pilares">${Object.keys(PILAR).map(barra).join('')}</div>
    ${st.pronto ? '' : `<p class="jt-aviso">${st.feitos} de ${st.total} perguntas respondidas.
      Mover um pilar preenche as 8 perguntas dele de uma vez — depois dá pra refinar uma a uma.</p>`}

    <details class="af" ${st.pronto?'':'open'}>
      <summary><b>Ajuste fino</b> · as ${st.total} perguntas, uma a uma</summary>
      <div class="af-lista">${fino}</div>
    </details>

    <div class="jt-sec" style="margin-top:20px">COMO VOCÊ QUER SER ATENDIDO</div>
    <div class="dps">${diretas}</div>

    <div class="jt-pe">
      <button class="btn cheio" style="background:var(--verde)" onclick="confirmarJeito()">
        ${jeito.confirmado?'Salvar mudanças':esc(QUEST.result_copy.confirmation)}</button>
      <button class="btn" onclick="zerarJeito()">Começar de novo</button>
    </div>
    <div class="sync-ia nota" data-estado="${window.REAL ? syncJeito.estado : 'local'}">${esc(textoSync())}</div>
    <p class="jt-rodape">${esc(QUEST.status)}. Suas respostas são privadas: só você e a sua IA leem. Ninguém da equipe vê — nem o admin.</p>`;
}
// cuidado: já existe um responder() que fala com a IA. Este tem nome próprio.
function responderItem(id, n){ jeito.respostas[id] = n; guardarJeito(); pintarJeito(); }
function marcarMulti(id, op, teto){
  const atual = Array.isArray(jeito.diretas[id]) ? jeito.diretas[id].slice() : [];
  const i = atual.indexOf(op);
  if (i >= 0) atual.splice(i,1);
  else { if (atual.length >= teto) { toast(`Até ${teto} — tire uma antes.`); return; } atual.push(op); }
  jeito.diretas[id] = atual; guardarJeito(); pintarJeito();
}
function zerarJeito(){
  if (!confirm('Apagar todas as respostas e começar do zero?')) return;
  // apaga as RESPOSTAS. O personagem e o nome que a pessoa deu ficam —
  // o botão diz "respostas", e antes levava a IA inteira junto.
  jeito = { personagem: jeito.personagem || null, apelido: jeito.apelido || null,
            rebatizado_em: jeito.rebatizado_em || null,
            respostas:{}, diretas:{}, versao: QUEST ? QUEST.id+'-'+QUEST.version : '',
            confirmado:false, confirmado_em:null, em:null,
            etapa: jeito.matriculado_em ? 'conhecendo' : null, matriculado_em: jeito.matriculado_em || null };
  guardarJeito(); pintarJeito();
}
/** Confirma e manda pro banco. A confirmação explícita vence a pontuação
 *  — é o que o cânone pede, e é o que faz a IA mudar de verdade. */
async function confirmarJeito(){
  const st = jeitoCompleto();
  if (!(jeito.diretas && jeito.diretas.funcao_principal) && !ehCliente()){ toast('Antes de tudo: escolha o que você vai fazer na PD (topo da tela).'); try { document.getElementById('jeitoCorpo').scrollTo({top:0,behavior:'smooth'}); } catch(e){} return; }
  if (!st.pronto && !confirm(`Faltam ${st.total-st.feitos} perguntas. Salvar assim mesmo?\n\nSem todas, eu não calculo o resultado — mas os ajustes que você escolheu valem.`)) return;
  jeito.confirmado = true;
  jeito.confirmado_em = new Date().toISOString();
  jeito.etapa = 'formada';                      // formação concluída: só aqui
  guardarJeito(); sincronizarJeito(true);
  toast('Pronto. É assim que ela vai trabalhar com você.');
  pintarJeito(); render();
}
/** O que a IA recebe. Preferência confirmada vale mais que pontuação. */
function jeitoParaIA(){
  // Mesmo formato da linha em pd_jeito. A IA lê do PERFIL primeiro; isto
  // aqui só vale se o perfil ainda não tiver a linha (tabela não criada).
  const eixos = {};
  if (QUEST) Object.keys(PILAR).forEach(k => { eixos[k] = notaDoEixo(k); });
  return { personagem: jeito.personagem || null, apelido: jeito.apelido || null,
           diretas: jeito.diretas || {}, eixos };
}
