// Pontodot · Hora de Catum, IAs de Catum, pedidos do cliente e revisão (funções). Saiu do index.html na divisão por assunto; edite aqui.
async function catFala(dados){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-catum.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
  return j;
}
function catLinha(l){
  if (!l || l.estado === 'sem_leitura') return 'Hora de Catum · ainda sem trabalhos pra medir';
  const nome = catNome(l.personagem);
  return 'Hora de Catum · ' + nome + ' acertou ' + l.primeira + ' de ' + l.avaliadas + (l.tendencia === 'sobe' ? ' ↑' : l.tendencia === 'cai' ? ' ↓' : '');
}
function catPilula(){
  let el = document.getElementById('catPil');
  if (el) el.remove(); return;   // a pílula do topo saiu: a Hora de Catum mora na área de Trabalho (barra do Studio) e no termômetro
  if (!window.REAL || !perfil || perfil.role === 'client' || !ehDesk()){ if (el) el.remove(); return; }
  if (!el){ el = document.createElement('button'); el.id = 'catPil'; el.type = 'button'; el.onclick = abrirCatum;
    el.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:90;border:1px solid rgba(255,255,255,.25);background:rgba(20,20,22,.72);color:#fff;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font:500 11.5px/1 inherit;font-family:inherit;letter-spacing:.02em;padding:6px 13px;border-radius:999px;cursor:pointer;opacity:.85;white-space:nowrap;max-width:70vw;overflow:hidden;text-overflow:ellipsis';
    el.onmouseenter = () => el.style.opacity = 1; el.onmouseleave = () => el.style.opacity = .85; document.body.appendChild(el); }
  el.textContent = CAT.d ? catLinha((CAT.d.leituras || [])[0]) : 'Hora de Catum';
  el.title = 'Já posso confiar este trabalho a esta IA? Abrir o termômetro';
}
async function catCarrega(forca){
  if (!window.REAL || !perfil || perfil.role === 'client' || CAT.carregando) return;
  if (!forca && Date.now() - CAT.em < 120000) return;
  CAT.carregando = true;
  try { CAT.d = await catFala({ acao:'ler' }); CAT.em = Date.now(); CAT.erro = ''; } catch(e){ CAT.erro = e.message; }
  CAT.carregando = false; catPilula();
}
function catIniciar(){ catCarrega(true); if (!window._catTimer) window._catTimer = setInterval(() => catCarrega(false), 300000); }
// O tour "abre a coisa de verdade": gadget fechado abre no passo e fecha no próximo.
// E mostra NO LUGAR: passo da frente com o mundo virado faz a frente voltar girando
// (e o fim do tour devolve a pessoa pro lado em que ela estava).
function tourFrente(){
  try {
    if ($('#mundo').classList.contains('virado')){
      virar();
      if (!window._ajudaDesfazTour) window._ajudaDesfazTour = () => { try { if (!$('#mundo').classList.contains('virado')) virar(); } catch(e){} };
    }
  } catch(e){}
}
// O verso no tour: gira uma vez, navega as telas de lá, e desvira só quando o tour termina
function tourVira(){
  try {
    if (!$('#mundo').classList.contains('virado')){
      virar();
      if (!window._ajudaDesfazTour) window._ajudaDesfazTour = () => { try { if ($('#mundo').classList.contains('virado')) virar(); } catch(e){} };
    }
  } catch(e){}
}
function tourView(v){ return () => { tourVira(); const vai = (n = 0) => { try { const w = frameVerso(); if (w && typeof w.setView === 'function'){ w.setView(v); return; } } catch(e){} if (n < 20) setTimeout(() => vai(n + 1), 300); }; setTimeout(() => vai(), 400); return null; }; }
function htmlCatum(){
  const D = CAT.d;
  if (!D) return `<h3 style="margin:0 0 8px;font-size:21px;font-weight:400">Hora de Catum</h3><p style="font-size:14px;line-height:1.5">${esc(CAT.erro || 'Carregando…')}</p>`;
  const T = D.tarefa || {}, L = D.leituras || [], AC = D.a_classificar || [];
  const cards = L.length ? L.map(l => {
    const frase = l.avaliadas === 0 ? 'ainda não tem trabalho avaliado'
      : `acertou de primeira <b>${l.primeira} de ${l.avaliadas}</b>` + (l.estado === 'cotada' ? ` — pronta pra assumir ${Math.round(l.prontidao * 100)}% das vezes` : '');
    const falta = l.estado === 'cotada' ? '' : l.avaliadas === 0 ? '' : `<div style="opacity:.65;font-size:12px;margin-top:4px">Ainda aprendendo: a leitura firma com ${l.minimo} trabalhos avaliados (tem ${l.avaliadas}).</div>`;
    return `<div style="border-top:1px solid rgba(128,128,128,.3);padding:12px 0">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><b style="font-size:15px">${esc(catNome(l.personagem))}</b><span style="font-size:11.5px;opacity:.8">${l.tendencia === 'sobe' ? 'melhorando ↑' : l.tendencia === 'cai' ? 'piorando ↓' : ''}</span></div>
      <div style="font-size:14px;margin-top:6px">${frase}</div>${falta}
      <div style="font-size:12.5px;opacity:.85;margin-top:6px;line-height:1.5">Tempo humano que esse trabalho valeria: <b>${catMinTxt(l.equivalente_min)}</b>.${l.ia_seg_medio_por_peca ? ' A IA leva em média ' + l.ia_seg_medio_por_peca + ' s por peça.' : ''}</div>
      <div style="font-size:11.5px;opacity:.6;margin-top:6px">${l.fora_da_conta ? l.fora_da_conta + ' correção(ões) que não foram culpa dela (mudança de direção ou briefing vago). ' : ''}${l.pendentes ? l.pendentes + ' peça(s) esperando o "tá bom pra mostrar". ' : ''}${l.atribuicao === 'mestre_da_area' ? 'Copys antigas sem autoria: contadas pro mestre da área.' : ''}</div></div>`;
  }).join('') : `<div style="border-top:1px solid rgba(128,128,128,.3);padding:14px 0;font-size:13.5px;line-height:1.5">Ainda não tem trabalho pra medir. A primeira leitura nasce quando uma copy passa pelo "tá bom pra mostrar" da revisão interna.</div>`;
  const motivos = AC.length ? `<div style="border-top:1px solid rgba(128,128,128,.3);padding:12px 0"><b style="font-size:13.5px">Correções a classificar (${AC.length})</b>
      <div style="font-size:12px;opacity:.75;margin:3px 0 8px;line-height:1.45">Por que corrigiu? Só "erro da IA" pesa contra ela.</div>
      ${AC.map((a, i) => `<div style="padding:8px 0;border-top:1px dashed rgba(128,128,128,.25)"><div style="font-size:12.5px"><b>${esc(a.copy)}</b> · ${esc(a.titulo)} · v${a.versao} · ${esc(catNome(a.personagem))}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><input id="catMin${i}" type="number" min="0" placeholder="min" style="width:62px;padding:5px 7px;border-radius:7px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit">
          <button class="btn" style="min-height:30px;padding:4px 10px;font-size:11.5px" onclick="catMotivo('${esc(a.item_id)}','erro_ia',${i})">Erro da IA</button>
          <button class="btn" style="min-height:30px;padding:4px 10px;font-size:11.5px" onclick="catMotivo('${esc(a.item_id)}','mudanca_direcao',${i})">Mudou a direção</button>
          <button class="btn" style="min-height:30px;padding:4px 10px;font-size:11.5px" onclick="catMotivo('${esc(a.item_id)}','briefing_ambiguo',${i})">Briefing ambíguo</button></div></div>`).join('')}</div>` : '';
  const aviso = D.tabela_motivos === false ? `<p style="font-size:12.5px;color:#b45309">Falta rodar o SQL v134 no Supabase para gravar motivos e a tabela de referência.</p>` : '';
  return `<h3 style="margin:0 0 4px;font-size:21px;font-weight:400">Hora de Catum ${ajudaBtn('catum')}</h3>
    <p style="margin:0 0 8px;font-size:13px;opacity:.8">Já dá pra confiar o trabalho a essa IA? Por enquanto, só <b>${esc(T.nome || 'Copy')}</b>.</p>${aviso}${cards}${motivos}
    <button class="btn" style="margin-top:12px;min-height:40px;width:100%;justify-content:center" onclick="fecharJanela()">Fechar</button>`;
}
function abrirModelos(){
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px"><div style="display:flex;align-items:center;gap:12px"><span style="display:inline-flex">${PDM.svg(26)}</span><h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Modelos e padrões</h3><button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button></div><div class="nota" style="margin:8px 0 6px;line-height:1.5">${PDM.sub}</div><div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain">${PDM.listaHtml('session.access_token')}</div></div>`, true);
}
function abrirCatum(){
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:22px 20px 18px;max-height:84vh;overflow:auto">${htmlCatum()}</div>`);
  catCarrega(true).then(() => { const cx = document.querySelector('#janela .caixa'); if (cx && /Hora de Catum/.test(cx.textContent)) cx.innerHTML = htmlCatum(); });
}
async function catMotivo(id, motivo, i){
  const m = (document.getElementById('catMin' + i) || {}).value;
  try { await catFala({ acao:'motivo', item_id:id, motivo, humano_min: m === '' ? null : m }); await catCarrega(true); const cx = document.querySelector('#janela .caixa'); if (cx) cx.innerHTML = htmlCatum(); toast('Anotado.'); }
  catch(e){ toast('Não consegui anotar: ' + e.message); }
}
// Ferramentas do Studio: Copys é de todos; as outras 4 só abrem para quem o admin liberou (perfil.studio_areas). Admin vê tudo.
function estLiberada(k){ try { return k === 'copys' || ehAdmin() || (Array.isArray(perfil && perfil.studio_areas) && perfil.studio_areas.includes(k)); } catch(e){ return k === 'copys'; } }
function estAviso(nome){ toast((nome || 'Essa ferramenta') + ' ainda não está liberada para você. Abri Copys. Peça ao Sérgio para liberar.'); }
function estIrArea(area, cliente){ if (!PD_AREAS[area]) return; if (!estLiberada(area)) return; /* apagado = botão sem função */ const ab = EST_ABAS.find(x => x.area === area); if (ab){ estAbaVai(ab.id); estRestaurar(); return; } abrirEstudio('area=' + area + (cliente ? '&cliente=' + cliente : '')); }
async function estArquivos(){ const box = document.getElementById('estArq'); if (!box) return; EST_ARQ_ABERTO = !EST_ARQ_ABERTO; estAbasRender(); if (!EST_ARQ_ABERTO){ box.style.display = 'none'; return; }
  box.style.display = ''; box.innerHTML = '<div class="nota">Carregando…</div>'; try { const { data:{ session } } = await sbR.auth.getSession(); const r = await fetch('/pd-estudio.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'listar', todas:true }) }); const j = await r.json(); EST.todas = j.itens || []; } catch(e){ EST.todas = EST.d || []; } estArqPinta(); }
function estArqPinta(){ const box = document.getElementById('estArq'); if (!box || !EST_ARQ_ABERTO) return; const q = (EST.aq || '').toLowerCase(); const ps = (EST.todas || EST.d || []).filter(p => !q || ((p.nome || '') + ' ' + (p.cliente || '')).toLowerCase().includes(q));
  box.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input placeholder="buscar peça ou cliente…" value="${esc(EST.aq || '')}" oninput="EST.aq=this.value;estArqPinta()" style="flex:1;height:32px;border:1px solid rgba(128,128,128,.35);border-radius:7px;background:transparent;color:inherit;padding:0 10px;font-size:12.5px"><small class="nota" style="margin:0">${ps.length}</small></div>` +
    (ps.map(p => `<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid rgba(128,128,128,.2);cursor:pointer" onclick="EST_ARQ_ABERTO=false;document.getElementById('estArq').style.display='none';abrirEstudio('${estAbreParams(p)}')">${estIcoTipo(p.tipo, 16)}${p.thumb_url ? `<img src="${esc(p.thumb_url)}" alt="" style="width:36px;height:36px;object-fit:cover;border-radius:6px;flex-shrink:0">` : ''}<span style="min-width:0;flex:1"><b style="display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.nome)}</b><small style="opacity:.65;font-size:11px">${esc(p.cliente || 'sem cliente')} · ${esc(p.sub || '')} · ${new Date(p.mudado_em).toLocaleDateString('pt-BR')}</small></span><button class="btn" style="min-height:28px;width:28px;padding:0;display:inline-grid;place-items:center;flex-shrink:0" title="Apagar (e mandar os arquivos do Drive pra lixeira)" onclick="event.stopPropagation();estApagar('${p.id}')">${ofiIco('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 13)}</button></div>`).join('') || '<div class="nota">Nada ainda.</div>'); }
function estIconeRect(){ const b = [...document.querySelectorAll('.gad .gad-ico')].find(x => /^(Estúdio|Studio Design)/.test(x.title || '')); return b ? b.getBoundingClientRect() : null; }
function estMinimizar(){ EST_MIN = true; estPausa(); EST_ARQ_ABERTO = false; const ov = document.getElementById('estOv'); if (!ov) return; const r = estIconeRect(); renderBoard(); estAceso();
  if (!r){ ov.style.display = 'none'; return; } const cx = r.left + r.width / 2, cy = r.top + r.height / 2; ov.style.transition = 'transform .38s cubic-bezier(.4,0,.2,1), opacity .38s'; ov.style.transform = `translate(${cx - innerWidth / 2}px, ${cy - innerHeight / 2}px) scale(.04)`; ov.style.opacity = '.15';
  setTimeout(() => { ov.style.display = 'none'; ov.style.transition = ''; ov.style.transform = ''; ov.style.opacity = ''; }, 390); }
function estRestaurar(){ EST_MIN = false; estPausa(); const ov = document.getElementById('estOv'); if (!ov || !EST_ABAS.length){ estAceso(); return; } const r = estIconeRect(); estAbasRender(); estAceso();
  if (r){ const cx = r.left + r.width / 2, cy = r.top + r.height / 2; ov.style.transition = 'none'; ov.style.transform = `translate(${cx - innerWidth / 2}px, ${cy - innerHeight / 2}px) scale(.04)`; ov.style.opacity = '.15'; }
  ov.style.display = 'flex'; requestAnimationFrame(() => requestAnimationFrame(() => { ov.style.transition = 'transform .38s cubic-bezier(.4,0,.2,1), opacity .38s'; ov.style.transform = 'none'; ov.style.opacity = '1'; setTimeout(() => { ov.style.transition = ''; ov.style.transform = ''; }, 400); })); renderBoard(); }
function estAceso(){ document.querySelectorAll('.gad .gad-ico').forEach(b => { if (/^(Estúdio|Studio Design|Trabalho)/.test(b.title || '')){ const on = EST_MIN && EST_ABAS.length > 0; b.classList.toggle('est-aceso', on); if (on && !b._estClick){ b._estClick = 1; b.addEventListener('click', e => { if (EST_MIN && EST_ABAS.length){ e.stopPropagation(); e.preventDefault(); estRestaurar(); } }, true); } } }); }
async function estFecharTudo(){ for (const a of EST_ABAS.slice()){ const ok = await estAbaFecha(a.id, true); if (ok === false) return; } }
async function estAbaFecha(id){ const a = EST_ABAS.find(x => x.id === id); if (!a) return; try { const w = a.iframe.contentWindow; if (w && w.antesDeSair){ estAbaVai(id); const ok = await w.antesDeSair(); if (!ok) return false; } } catch(e){}
  a.iframe.remove(); EST_ABAS = EST_ABAS.filter(x => x.id !== id); if (!EST_ABAS.length){ document.getElementById('estOv').style.display = 'none'; EST_MIN = false; EST.d = null; renderBoard(); estAceso(); return true; } if (EST_ATUAL === id) estAbaVai(EST_ABAS[EST_ABAS.length - 1].id); else estAbasRender(); return true; }
// balão da IA: carinha + "terminei xyz!" no canto, some sozinho
function balaoIA(d){ const q = d.quem || {}; let box = document.getElementById('balaoIA'); if (!box){ box = document.createElement('div'); box.id = 'balaoIA'; box.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:9600;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none'; document.body.appendChild(box); }
  const el = document.createElement('div'); el.style.cssText = 'display:flex;align-items:flex-end;gap:8px;pointer-events:auto;animation:balaoEntra .35s ease';
  el.innerHTML = `<div class="vida" style="border-radius:14px 14px 4px 14px;padding:10px 14px;max-width:300px;font-size:13px;line-height:1.4"><b>${esc(q.nome || 'IA de Catum')}</b> <small style="opacity:.6">· avisa</small><br>${esc(d.texto || '')}${d.peca ? `<br><small style="opacity:.6">${esc(d.peca)}</small>` : ''}</div><img src="/icone-ia.php?p=${encodeURIComponent(q.personagem || 'maestro')}&s=128" alt="" style="width:52px;height:52px;border-radius:50%;object-fit:cover;box-shadow:0 6px 18px rgba(0,0,0,.25);flex-shrink:0">`;
  el.onclick = () => el.remove(); box.appendChild(el); setTimeout(() => { el.style.transition = 'opacity .5s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 500); }, 9000);
  if (!document.getElementById('balaoCss')){ const st = document.createElement('style'); st.id = 'balaoCss'; st.textContent = '@keyframes balaoEntra{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}'; document.head.appendChild(st); }
}
async function estVoltar(){ estMinimizar(); }
 function estOuve(u){ try { if (EST_AUD){ EST_AUD.pause(); } EST_AUD = new Audio(u); EST_AUD.play(); } catch(e){ toast('Não consegui tocar.'); } }
// ícone do tipo de trabalho (o mesmo da barra do Studio), pra identificar na frente de cada linha
function estIcoTipo(t, s){ const a = t === 'lote' ? { nome:'Lote de derivações', ico:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>' } : PD_AREAS[EST_AREA_DE[t] || 'digital']; return `<span title="${esc(a.nome)}" style="display:inline-grid;place-items:center;width:${(s || 16) + 6}px;height:${(s || 16) + 6}px;flex-shrink:0;opacity:.75">${ofiIco(a.ico, s || 16)}</span>`; }
function estAbreParams(p){ const cli = p.client_id ? '&cliente=' + p.client_id : ''; if (p.tipo === 'copy') return 'area=copys&copy=' + p.id + cli; if (p.tipo === 'audio') return 'area=audio' + cli; if (p.tipo === 'lote') return p.principal_id ? 'peca=' + p.principal_id + '&pauta=' + p.id : 'area=digital' + cli; return 'peca=' + p.id + '&area=' + (EST_AREA_DE[p.tipo] || 'digital'); }
async function estApagar(id){ const p = [...(EST.d || []), ...(EST.todas || [])].find(x => x.id === id) || (OFI.pautas || []).filter(x => x.id === id).map(x => ({ id:x.id, tipo:'lote', nome:x.nome })).pop(); if (!p) return;
  const quem = { lote:'o lote (as derivações dele; a peça-modelo fica)', arte:'a peça', grafica:'a peça gráfica', video:'o filme', copy:'a copy', audio:'a locução' }[p.tipo] || 'o item';
  if (!await perguntar('Apagar ' + quem + ' "' + (p.nome || '') + '"?\nOs arquivos dela também vão pra lixeira do Drive (dá pra recuperar por 30 dias).', { ok:'Apagar' })) return;
  try { const { data:{ session } } = await sbR.auth.getSession(); const r = await fetch('/pd-estudio.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'item_apagar', tipo:p.tipo, id, drive:true }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'erro ' + r.status);
    toast(j.aviso || ('Apagado' + (j.drive_na_lixeira ? ' · ' + j.drive_na_lixeira + ' arquivo(s) na lixeira do Drive' : '') + '.'));
  } catch(e){ toast('Não consegui apagar: ' + e.message); return; }
  EST.d = (EST.d || []).filter(x => x.id !== id); EST.todas = (EST.todas || []).filter(x => x.id !== id); if (p.tipo === 'lote'){ OFI.pautas = (OFI.pautas || []).filter(x => x.id !== id); try { ofiPautas(); } catch(e){} } renderBoard(); if (document.getElementById('janela') && document.querySelector('#janela .caixa')) try { estTodas(); } catch(e){} try { estArqPinta(); } catch(e){} }
// trabalho É a tarefa: abre no Studio o que já existe dela (peça, filme, copy, locução); se não existe, abre a área certa já ligada à tarefa
async function abrirTrabalho(taskId){ try { const { data:{ session } } = await sbR.auth.getSession(); const r = await fetch('/pd-estudio.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'trabalhos_da_tarefa', task_id: taskId }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'erro');
    const t = j.tarefa || {}; const cli = t.client_id ? '&cliente=' + t.client_id : ''; const pecas = j.pecas || [], copys = j.copys || [];
    if (!pecas.length && !copys.length){ const area = /copy|legenda|texto|roteiro|calend|slogan|nome/i.test(t.action || '') ? 'copys' : /v[ií]deo|reels|filme/i.test(t.action || '') ? 'video' : /locu|trilha|áudio|audio|voz/i.test(t.action || '') ? 'audio' : /timbrado|cart[ãa]o|folder|impress|gr[áa]fica|papelaria|book/i.test(t.action || '') ? 'grafica' : 'digital'; abrirEstudio('area=' + area + '&tarefa=' + taskId + cli); return; }
    const abre = []; copys.forEach(c => abre.push('area=copys&copy=' + c.id + cli)); pecas.forEach(p => abre.push('peca=' + p.id + '&area=' + (/^filme-/.test((p.formato || {}).tipo || '') ? 'video' : ((p.formato || {}).impresso ? 'grafica' : 'digital')))); 
    abre.slice(0, 6).forEach((prm, i) => setTimeout(() => abrirEstudio(prm), i * 150)); if (abre.length > 6) toast('Abri as 6 mais recentes; o resto está em Arquivos.'); }
  catch(e){ toast('Não consegui abrir: ' + e.message); } }
async function estOcultar(id){ if (!await perguntar('Tirar da lista da home?\nA peça continua na lista completa e no Studio Design.', { ok:'Tirar' })) return; try { const { data:{ session } } = await sbR.auth.getSession(); await fetch('/pd-estudio.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'ocultar', id }) }); } catch(e){} EST.d = null; renderBoard(); }
function estTodas(){ const q = (EST.q || '').toLowerCase(); const ps = (EST.d || []).filter(p => !q || ((p.nome || '') + ' ' + (p.cliente || '')).toLowerCase().includes(q));
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px"><div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Todos os trabalhos</h3><button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button></div>
    <div class="f-bar"><input placeholder="buscar…" value="${esc(EST.q || '')}" oninput="EST.q=this.value;estTodas()"></div><div class="nota" style="margin:0 0 8px">${ps.length} trabalhos · arte, gráfica, filme, copy e locução · ∅ = tirada da home</div>
    <div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none">${ps.map(p => window.estLinhaP(p, true)).join('')}</div></div>`, true); }
async function estCarrega(){
  if (EST.busy) return; EST.busy = true;
  try { const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/pd-estudio.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'listar' }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status)); EST.d = j.itens || (j.pecas || []).map(p => ({ id:p.id, tipo: /^filme-/.test((p.formato || {}).tipo || '') ? 'video' : ((p.formato || {}).impresso ? 'grafica' : 'arte'), nome:p.nome, cliente:p.clients?.name || '', client_id:p.client_id, sub:(p.formato || {}).nome || '', thumb_url:p.thumb_url, oculta:p.oculta, mudado_em:p.mudado_em || p.criado_em })); EST.msg = '';
  } catch(e){ EST.d = []; EST.msg = e.message; }
  EST.busy = false;
  renderBoard();
}
function htmlEstudio(){
  if (!window.REAL) return gadCaixa('Trabalho', `<div class="nota">Entre na sua conta.</div>`);
  if (!perfil || !['admin', 'team'].includes(perfil.role)) return gadCaixa('Trabalho', `<div class="nota">Disponível para a equipe.</div>`);
  if (!EST.d && !EST.msg){ estCarrega(); return gadCaixa('Trabalho', `<div class="nota">Carregando…</div>`); }
  const cls = {}; tasksReais.forEach(t => { if (t.client_id && t.clients?.name) cls[t.client_id] = t.clients.name; });
  if (!OFI.pautas && !OFI._pedi){ OFI._pedi = 1; ofiPautas(); }
  const ib2 = 'class="btn" style="min-height:30px;width:30px;padding:0;display:inline-grid;place-items:center;flex-shrink:0"';
  const linhaP = (p, todos) => `<div class="esc-it" style="display:flex;gap:8px;align-items:center;padding:8px 0"><span style="display:flex;gap:8px;align-items:center;flex:1;min-width:0;cursor:pointer" onclick="${todos ? 'fecharJanela();' : ''}abrirEstudio('${estAbreParams(p)}')">${estIcoTipo(p.tipo, 16)}${p.thumb_url ? `<img src="${esc(p.thumb_url)}" alt="" style="width:40px;height:40px;object-fit:cover;border-radius:8px;flex-shrink:0">` : ''}<span style="min-width:0"><b style="display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.nome)}${p.oculta && todos ? ' <small class="nota">∅</small>' : ''}</b><span style="display:block;font-size:11px;line-height:1.35;color:var(--branco2,#9a9a98);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.cliente || 'sem cliente')} / ${esc(p.projeto || 'sem projeto')}</span><span style="display:block;font-size:11px;line-height:1.35;color:var(--branco2,#9a9a98);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.criado_por ? 'criado por ' + esc(String(p.criado_por).split(' ')[0]) + ' · ' : ''}última edição ${p.mudado_em ? new Date(p.mudado_em).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '—'}</span></span></span>${p.tipo === 'audio' && p.audio_url ? `<button ${ib2} title="Ouvir" onclick="event.stopPropagation();estOuve('${esc(p.audio_url)}')">${ofiIco('<path d="m8 5 11 7-11 7z" fill="currentColor"/>', 13)}</button>` : ''}${todos ? `<button ${ib2} title="Apagar (e mandar os arquivos do Drive pra lixeira)" onclick="estApagar('${p.id}')">${ofiIco('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 14)}</button>` : (p.tipo === 'arte' || p.tipo === 'grafica' || p.tipo === 'video' ? `<button ${ib2} title="Tirar da lista da home" onclick="estOcultar('${p.id}')">${ofiIco('<path d="M6 6l12 12M18 6 6 18"/>', 14)}</button>` : `<button ${ib2} title="Apagar" onclick="estApagar('${p.id}')">${ofiIco('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 14)}</button>`)}</div>`;
  const minim = EST_MIN && EST_ABAS.length ? `<div class="esc-it" style="display:flex;align-items:center;gap:10px;cursor:pointer;padding:8px 0" onclick="estRestaurar()"><span style="width:10px;height:10px;border-radius:50%;background:var(--verde,#1f8a55);box-shadow:0 0 10px var(--verde,#1f8a55);flex-shrink:0;animation:estPulsa 1.6s ease-in-out infinite"></span><span style="flex:1;font-size:12.5px"><b>Studio Design aberto</b> · ${EST_ABAS.length} ${EST_ABAS.length > 1 ? 'peças' : 'peça'}: ${esc(EST_ABAS.map(a => a.nome).join(', ')).slice(0, 80)}</span><small class="nota" style="margin:0">voltar →</small></div>` : '';
  const I5 = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const areasVis = Object.entries(PD_AREAS).filter(([k]) => ehDesk() || estLiberada(k));
  const areas = `<div class="nota" style="margin:0 0 6px">Suas ferramentas · apagada = ainda não liberada pra você</div><div style="display:grid;grid-template-columns:repeat(${Math.max(areasVis.length, 1)},1fr);gap:6px;margin:0 0 10px">${areasVis.map(([k, a]) => { const aberta = EST_ABAS.some(x => x.area === k); return `<button class="btn" style="min-height:52px;padding:6px 4px;display:grid;place-items:center;position:relative;${estLiberada(k) ? '' : 'opacity:.3;filter:grayscale(1);'}${aberta ? 'border-color:var(--verde,#1f8a55);box-shadow:0 0 0 1px var(--verde,#1f8a55) inset' : ''}" title="${a.nome}${estLiberada(k) ? (aberta ? ' · aberta' : '') : ' · ainda não liberada para você'}" onclick="estIrArea('${k}', ($('#estCli') || {}).value || '')">${I5(a.ico)}${aberta ? '<i style="position:absolute;right:6px;top:6px;width:7px;height:7px;border-radius:50%;background:var(--verde,#1f8a55);animation:estPulsa 1.6s ease-in-out infinite"></i>' : ''}</button>`; }).join('')}</div>`;
  const visiveis = (EST.d || []).filter(p => !p.oculta); const lista = minim + areas + `<div class="esc-bt" style="margin:0 0 6px;align-items:center"><span class="nota" style="margin:0;flex:1">${visiveis.length ? 'trabalhos recentes' : ''}</span><button class="btn" style="min-height:34px;width:34px;padding:0;display:inline-grid;place-items:center" title="Ver todos os trabalhos (com busca; apaga o que sobrou)" onclick="estTodas()">${ofiIco('<path d="M4 6h16M4 12h16M4 18h10"/>', 16)}</button></div>` + visiveis.slice(0, 6).map(p => linhaP(p, false)).join('') + htmlPautas();
  window.estLinhaP = linhaP;
  return gadCaixa('Trabalho', (EST.msg ? `<div class="nota" style="margin:0 0 6px">${esc(EST.msg)}</div>` : '') +
    `<div class="esc-bt" style="margin:0 0 8px"><select id="estCli" class="esc-ta" style="min-height:0;height:36px;flex:1"><option value="">Nova peça · escolha o cliente</option>${Object.entries(cls).sort((a, b) => a[1].localeCompare(b[1])).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="const c=document.getElementById('estCli').value; if(!c){EST.msg='Escolha o cliente da peça.';renderBoard();return;} abrirEstudio('cliente=' + encodeURIComponent(c))">Criar</button></div>` +
    (lista || '<div class="nota">Nada ainda.</div>'));
}
async function iasCarrega(){ if (IACASA.busy) return; IACASA.busy = true; try { const { data:{ session } } = await sbR.auth.getSession(); const r = await fetch('/pd-escola.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'ias_casa' }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status)); IACASA.d = j; IACASA.msg = ''; } catch(e){ IACASA.d = { ias:[], fixas:[] }; IACASA.msg = e.message; } IACASA.busy = false; renderBoard(); }
// ---- Inteligências de Catum (SD-3149 item 03): cada IA da lista abre a própria ficha; Atualizar diz o que consulta e o que aconteceu ----
function iasTodas(){ const d = IACASA.d || {}; return [...(d.fixas || []), ...(d.ias || [])]; }
function iasAbre(id){ IACASA.sel = id; IACASA.msg = ''; renderBoard(); }
function iasVolta(){ IACASA.sel = null; renderBoard(); }
async function iasAtualiza(){
  if (IACASA.busy || IACASA.atualizando) return;
  const antes = JSON.stringify(IACASA.d || {});
  IACASA.atualizando = true; IACASA.msg = ''; renderBoard();
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/pd-escola.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'ias_casa' }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ('o servidor respondeu ' + r.status));
    const mudou = JSON.stringify(j) !== antes; IACASA.d = j;
    const hh = new Date().toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' });
    IACASA.msg = 'Atualização concluída às ' + hh + ': ' + (mudou ? 'há dados novos.' : 'nenhuma mudança desde a última consulta.');
  } catch(e){ IACASA.msg = 'Não consegui atualizar (' + e.message + '). Os dados abaixo são os da última consulta. Toque em Atualizar para tentar de novo.'; }
  IACASA.atualizando = false; renderBoard();
}
function htmlIAs(){
  if (!window.REAL) return gadCaixa('Inteligências de Catum', `<div class="nota">Entre na sua conta.</div>`);
  if (!IACASA.d && !IACASA.msg){ iasCarrega(); return gadCaixa('Inteligências de Catum', `<div class="nota">Carregando…</div>`); }
  const d = IACASA.d || {}, ref = ['Atualizar', 'iasAtualiza()'];
  const carregando = IACASA.atualizando ? `<div class="msg" role="status" style="display:flex;align-items:center;gap:9px;font-size:11.5px;margin:0 0 8px"><span class="roda-carga" aria-hidden="true"></span>Consultando a lista de IAs, os motores e o uso do mês…</div>` : '';
  const msg = IACASA.msg ? `<div class="msg" role="status" style="margin:0 0 8px;line-height:1.45;font-size:11.5px">${esc(IACASA.msg)}</div>` : '';
  const sel = IACASA.sel && iasTodas().find(x => x.id === IACASA.sel);
  if (sel){
    const rel = sel.relogio || null, h = n => (Math.round((+n || 0) * 10) / 10).toString().replace('.', ',') + ' h';
    const motor = sel.fixa ? ((d.motores || {})[sel.personagem] || '') : ((d.motores || {}).personagens || '');
    const uso = (d.uso_openai && d.uso_openai.servicos) || {}, usoTxt = sel.personagem === 'dot' && Object.keys(uso).length
      ? Object.entries(uso).map(([k, v]) => `${esc(k)}: US$ ${(+v.mes).toFixed(4).replace('.', ',')} no mês (${v.n} uso${v.n === 1 ? '' : 's'})`).join(' · ') : '';
    const sec = (t, c) => `<div style="padding:9px 0;border-top:.5px solid var(--sep)"><div class="nota" style="margin:0 0 3px;font-size:10.5px;letter-spacing:.05em;text-transform:uppercase">${t}</div><div style="font-size:12.5px;line-height:1.5">${c}</div></div>`;
    return gadCaixa(esc(sel.nome), `${carregando}${msg}
      <div style="display:flex;align-items:center;gap:12px;margin:0 0 6px"><img src="/icone-ia.php?p=${encodeURIComponent(sel.personagem)}&s=96" alt="" style="width:52px;height:52px;border-radius:50%;object-fit:cover"><div><b style="font-size:14px">${esc(sel.nome)}</b><div class="nota" style="margin:0">${esc(sel.titulo || '')}${sel.dona ? ' · de ' + esc(sel.dona) : ''}</div></div></div>
      ${sec('Para que serve', esc(sel.titulo || '—') + ((sel.aptas || []).length ? `<br>Já assume: ${esc(sel.aptas.join(' · '))}` : '') + ((sel.formando || []).length ? `<br>Em formação na escola: ${esc(sel.formando.join(' · '))}` : ''))}
      ${sec('Consumo', (motor ? `Motor: ${esc(motor)}.` : '') + (rel ? `<br>Tempo de trabalho acumulado: <b>${h(rel.total_h)}</b> (observou ${h(rel.observou_h)}, entregou ${h(rel.entregou_h)}, estudou ${h(rel.estudou_h)}).` : '<br>Tempo de trabalho: ainda não medido para esta IA.') + (usoTxt ? `<br>Uso do motor: ${usoTxt}.` : '<br>Gasto em dinheiro por IA: ainda não medido.'))}
      ${sec('Atividade atual', rel ? `Hoje: <b>${h(rel.hoje_h)}</b> de trabalho. Total: ${rel.entregas || 0} entrega${(rel.entregas || 0) === 1 ? '' : 's'} e ${rel.aulas || 0} aula${(rel.aulas || 0) === 1 ? '' : 's'}. Nível ${esc(rel.nivel || '—')}${rel.proximo_h ? `, próximo nível aos ${h(rel.proximo_h)}` : ''}.` : (sel.fixa ? 'Fica de prontidão: age quando a PD ou uma pessoa chama.' : 'Sem atividade registrada.'))}`,
      [['‹ Voltar à lista', 'iasVolta()'], ref]);
  }
  const linha = ia => `<button class="gente" style="width:100%;text-align:left;display:flex;align-items:center;gap:10px;padding:8px 0;border:0;border-top:.5px solid var(--sep);background:none;color:inherit;cursor:pointer" onclick="iasAbre('${esc(ia.id)}')" aria-label="Abrir a ficha de ${esc(ia.nome)}"><img src="/icone-ia.php?p=${encodeURIComponent(ia.personagem)}&s=64" alt="" style="width:36px;height:36px;border-radius:50%;object-fit:cover;flex-shrink:0">
    <span style="min-width:0;flex:1"><b style="font-size:12.5px">${esc(ia.nome)}</b> <small class="nota">· ${esc(ia.titulo || '')}${ia.dona ? ' · de ' + esc(ia.dona) : ''}</small><span class="nota" style="display:block;font-size:11px;line-height:1.35">${(ia.aptas || []).length ? esc(ia.aptas.join(' · ')) : (ia.fixa ? '' : 'estudando na escola — ainda não assumiu trabalho')}</span></span><span class="nota" style="font-size:11px;flex-shrink:0">Abrir</span></button>`;
  return gadCaixa('Inteligências de Catum', carregando + msg + `<div class="nota" style="margin:0 0 4px">Toque numa IA para ver para que serve, o consumo e a atividade de agora. “Atualizar” consulta de novo a lista, os motores e o uso do mês.</div>` + iasTodas().map(linha).join(''), [ref]);
}
function htmlEscolaAdmin(abas){
  abas = abas || '';
  if (!window.REAL) return gadCaixa('Escola das IAs', `<div class="nota">Entre na sua conta para ver a formação das IAs.</div>`);
  if (!ESC.em && !ESC.carregando) setTimeout(() => carregarEscola(), 0);
  if (ESC.erro && !ESC.dados) return gadCaixa('Escola das IAs', `<div class="nota" style="line-height:1.5">${esc(ESC.erro)}</div>`);
  if (!ESC.dados) return gadCaixa('Escola das IAs', `<div class="nota">Carregando…</div>`);
  const P = ESC.dados, I = P.incubacao || {}, bp = +(I.boas_para_apto || 3), meta0 = +(I.provas_meta || 30);
  const nomeIA = id => (P.ias.find(x => x.id === id) || {}).nome || 'IA';
  const nomeSk = id => (P.habilidades.find(x => x.skill_id === id) || {}).nome || id;
  // ---- detalhe de uma prova (decisão dentro da caixa)
  if (ESC.sel){
    const A = ESC.det && ESC.det.aula, msg = ESC.msg ? `<div class="nota" style="margin:6px 0">${esc(ESC.msg)}</div>` : '';
    if (!A) return gadCaixa('Prova', msg || `<div class="nota">Abrindo…</div>`, ['‹ Voltar', 'escVolta()']);
    const ent = (A.entregas || []).slice(-1)[0], cor = (A.correcoes || []).slice(-1)[0], ex = A.exercicio || {};
    const img = ent ? `<img class="esc-img" src="data:image/svg+xml;utf8,${encodeURIComponent(ent.svg)}" alt="">` : '';
    const pronta = A.status === 'validacao_humana';
    return gadCaixa(esc(nomeIA(A.ia_user_id)) + ' · ' + esc(nomeSk(A.skill_id)), `
      <div class="nota" style="margin:0 0 4px">${esc((ex.cliente_ficticio || {}).nome || '')} · rodada ${A.rodada}</div>
      ${img}
      ${cor ? `<div style="font-size:12.5px"><b>${esc(cor.professor || 'Professor')}: ${Math.round(cor.nota)}/100</b></div><div class="nota" style="white-space:pre-wrap;margin:4px 0 0">${esc(cor.feedback || '')}</div>${cor.humano ? `<div class="nota" style="margin-top:6px"><b>Seu comentário:</b> ${esc(cor.humano)}</div>` : ''}` : '<div class="nota">Ainda sem correção do professor.</div>'}
      ${pronta ? (A.modo === 'teste' ? `<div class="nota" style="margin-top:8px">Rodada de teste: a PD reconheceu um parecer válido do professor. Se ele veio mesmo do seu GPT, confirme para liberar a rotina.</div><textarea class="esc-ta" id="escCom" placeholder="Observação (opcional)"></textarea>
        <div class="esc-bt"><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="escDecide('aprovar')">Confirmar a ponte</button><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="escDecide('reprovar')">Refazer o teste</button></div>`
        : `<div class="nota" style="margin-top:8px">A decisão é sua. Aprovar = entrega boa e a lição entra no repertório.</div>${(ESC.det.licoes || []).map(l => `<div class="nota" style="margin-top:6px"><b>Lição proposta</b> · escopo ${esc(l.escopo || 'habilidade')}</div><textarea class="esc-ta" id="escLic">${esc(l.regra)}</textarea>`).join('')}<textarea class="esc-ta" id="escCom" placeholder="Comentário ou correção (obrigatório para pedir revisão)"></textarea>
        <div class="esc-bt"><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="escDecide('aprovar')">Entrega boa</button><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="escDecide('revisar')">Pedir revisão</button><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="escDecide('reprovar')">Reprovar</button></div>`)
        : `<div class="nota" style="margin-top:8px">Status: ${esc(A.status.replace(/_/g, ' '))}</div>`}
      ${msg}`, ['‹ Voltar', 'escVolta()']);
  }
  // ---- visão geral
  const fila = (P.aulas || []).filter(a => a.status === 'validacao_humana');
  const forms = (P.formacoes || []).filter(f => f.ativa || f.sit.fechadas);
  const filaH = fila.length ? `<div class="ads-sec" style="margin-top:0">Aguardam você (${fila.length})</div>` + fila.map(a => `<button class="esc-fila" onclick="escAbre('${a.id}')"><span><b>${esc(nomeIA(a.ia_user_id))}</b> · ${esc(nomeSk(a.skill_id))}<br><small style="opacity:.7">${a.modo === 'teste' ? 'TESTE da ponte · ' : ''}professor deu ${Math.round(a.nota_final || 0)} · decidir</small></span><span>›</span></button>`).join('') : '';
  const comGpt = (P.aulas || []).filter(a => a.status === 'em_correcao');
  const gptH = comGpt.length ? `<div class="ads-sec" style="margin-top:${fila.length?10:0}px">Aguardando o professor (${comGpt.length})</div>` + comGpt.map(a => { const h = a.chamado && a.chamado.enviado_em ? Math.max(0, Math.round((Date.now() - new Date(a.chamado.enviado_em)) / 60000)) : null;
    return `<div class="esc-it"><div class="esc-nm"><span><b>${esc(nomeIA(a.ia_user_id))}</b> <small>· ${esc(nomeSk(a.skill_id))}</small></span><small>${a.modo === 'teste' ? 'TESTE · ' : ''}${a.chamado ? (h < 60 ? 'aviso ao dot há ' + h + ' min' : 'aviso ao dot há ' + Math.round(h / 60) + ' h') : 'ainda não avisado'}</small></div>
      <div class="esc-bt" style="margin-top:4px"><button class="btn" style="min-height:32px;padding:5px 11px;font-size:11px" onclick="escPasso('${a.id}')">Conferir resposta</button><button class="btn" style="min-height:32px;padding:5px 11px;font-size:11px" onclick="escReenvia('${a.id}')">Reenviar aviso ao dot</button></div></div>`; }).join('') : '';
  const evo = forms.map(f => {
    const st = f.sit, m = f.meta || meta0, aberta = (P.aulas || []).find(a => a.ia_user_id === f.ia_user_id && a.skill_id === f.skill_id && ['aberta','em_exercicio','em_correcao'].includes(a.status));
    let seg = ''; for (let i = 0; i < m; i++){ const v = st.hist[i]; seg += `<i class="${v === 1 ? 'b' : v === 0 ? 'r' : (i === st.hist.length && aberta ? 'a' : '')}"></i>`; }
    return `<div class="esc-it"><div class="esc-nm"><span><b>${esc(nomeIA(f.ia_user_id))}</b> <small>· ${esc(nomeSk(f.skill_id))}</small></span>${f.apta_em ? '<span class="esc-apta">Apta</span>' : ''}</div>
      <div class="esc-bar" style="grid-template-columns:repeat(${m},1fr)">${seg}</div>
      <div class="esc-nm"><small>${st.fechadas} de ${m} provas · ${st.boas} boas</small><small>seguidas ${Math.min(st.seguidas, bp)}/${bp}</small></div></div>`;
  }).join('') || `<div class="nota" style="line-height:1.5">Nenhuma IA em formação ainda. Matricule em “Gerenciar”.</div>`;
  const aviso = `<div class="nota" style="margin:8px 0 0;line-height:1.45">${I.teste_confirmado_em ? '' : 'Rotina travada: falta a rodada de teste ponta a ponta (em Gerenciar). '}Professor: ${esc(P.professor)}</div>`;
  return gadCaixa('Escola das IAs', abas + `<div style="margin:0 0 8px"><button class="btn cheio" style="min-height:34px;padding:6px 12px;font-size:12px" onclick="abrirAulas()">Aulas de job real · placar</button></div>` + escfHtml() + (ESC.msg ? `<div class="nota" style="margin:0 0 6px">${esc(ESC.msg)}</div>` : '') + filaH + gptH + `<div class="ads-sec">Evolução</div>` + evo + aviso, ['Sala de aula: lições e termômetro', 'abrirSala()']);
}
async function filaCarrega(){
  const antes = JSON.stringify(FILA.m); let semTempo = false, falta = false, m = {}, carga = {};
  try { let r = await sbR.from('pd_fila').select('task_id,client_id,pos,prioridade,frente,est_min,est_lo,est_hi,est_fonte,est_nota');
    if (r.error){ semTempo = true; r = await sbR.from('pd_fila').select('task_id,client_id,pos,prioridade'); }       // v193 ainda não rodou: fica só a ordem
    if (r.error) throw r.error; (r.data || []).forEach(x => { m[x.task_id] = x; }); }
  catch(e){ falta = true; }
  if (!falta && !semTempo){ try { const { data } = await sbR.rpc('pd_fila_carga'); (data || []).forEach(x => { carga[x.frente] = x; }); } catch(e){} }
  FILA = { m, falta, semTempo, carga };
  try { coringaBarra(); } catch(e){}
  try { if (antes !== JSON.stringify(m)) { if (ehCliente()) render(); else filaLembra(); } } catch(e){}
}
// pede à IA de Catum a frente e o tempo das tarefas que ainda não têm (lotes de 12)
async function filaEstimar(ids, forcar){
  ids = (ids || []).filter(Boolean); if (!ids.length || FILA.falta || FILA.semTempo) return 0; let feitos = 0;
  const { data: { session } } = await sbR.auth.getSession();
  for (let i = 0; i < ids.length && i < 48; i += 12){
    try { const r = await fetch('/pd-estima.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token }, body: JSON.stringify({ ids: ids.slice(i, i + 12), forcar: !!forcar }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'falhou');
      (j.itens || []).forEach(x => { const t = tasksReais.find(k => k.id === x.id); FILA.m[x.id] = Object.assign({ task_id: x.id, client_id: t ? t.client_id : null, pos: 0, prioridade: false }, FILA.m[x.id] || {}, { frente: x.frente, est_min: x.est_min, est_lo: x.lo, est_hi: x.hi, est_fonte: 'ia', est_nota: x.nota }); feitos++; });
    } catch(e){ toast(e.message && e.message !== 'falhou' ? e.message : 'A IA não conseguiu estimar agora.'); break; } }
  return feitos;
}
function filaDe(cid){        // o que está em produção, as prioridades, a fila e o que está com o cliente
  const ts = tasksReais.filter(t => t.client_id === cid && t.status !== 'ENTREGUE');
  const pos = t => { const r = FILA.m[t.id]; return r && r.pos > 0 ? r.pos : 100000 + ((Date.parse(t.date_cli || t.date_int || '') / 864e5) || 99999); };
  const br = ts.filter(t => t.status === 'BRIEFING').sort((a, b) => pos(a) - pos(b)), pr = t => !!(FILA.m[t.id] && FILA.m[t.id].prioridade);
  return { agora: ts.filter(t => FILA_PROD.includes(t.status)), prio: br.filter(pr), fila: br.filter(t => !pr(t)), comvc: ts.filter(t => FILA_CLI.includes(t.status)) };
}
function filaLugar(t){       // etiqueta para a equipe: onde este pedido está na fila do cliente
  if (!t || !t.client_id || t.status !== 'BRIEFING' || !FILA.m[t.id] || !(FILA.m[t.id].pos > 0)) return '';
  const f = filaDe(t.client_id), i = f.prio.concat(f.fila).findIndex(x => x.id === t.id); if (i < 0) return '';
  return (FILA.m[t.id].prioridade ? 'prioridade · ' : '') + (i === 0 ? 'próxima' : (i + 1) + 'º da fila');
}
function filaLinha(t, rot, ctrl, num){       // num = posição na fila, bem visível: deixa claro que há ordem
  const nb = num ? `<span style="flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:13px;border:1.5px solid currentColor;${num === 1 ? 'background:var(--text,currentColor);color:var(--bg,#fff);border-color:transparent' : 'opacity:.8'}">${num}</span>` : '';
  return `<div class="ia-linha" style="gap:10px"><button type="button" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;flex:1;min-width:0" onclick="abrirTarefaReal('${t.id}')">${nb || logoCliente(t.clients?.name || '', 30)}<div class="c" style="min-width:0"><div class="n" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.action)}</div><div class="d">${rot}${(() => { const r = FILA.m[t.id] || {}; return (r.frente ? ' · ' + esc(r.frente) : '') + (r.est_min ? ' · ' + fmtMin(r.est_min) : (FILA.semTempo || FILA.falta ? '' : ' · tempo em análise')); })()}${t.date_cli ? ' · para ' + fmtD(t.date_cli) : ''}</div></div></button>${ctrl || ''}</div>`;
}
// as frentes de atuação que este cliente tem na fila, com o tamanho da fila de cada uma na PD inteira
function filaFrentes(f){
  const meus = {}; f.agora.concat(f.prio, f.fila).forEach(t => { const fr = (FILA.m[t.id] || {}).frente; if (fr) meus[fr] = (meus[fr] || 0) + 1; }); const ks = Object.keys(meus); if (!ks.length) return '';
  return `<div class="nota" style="margin:16px 0 2px">Frentes de atuação</div><div class="nota" style="opacity:.75;margin:0 0 6px;text-transform:none;letter-spacing:0">Cada frente tem a própria fila na agência. Quando uma frente está cheia, o pedido novo espera a vez dela.</div>` + ks.map(k => { const c = FILA.carga[k]; return `<div class="ia-linha"><div class="c"><div class="n">${esc(k)}</div><div class="d">${c ? c.tarefas + ' tarefa' + (c.tarefas === 1 ? '' : 's') + ' na PD' + (c.minutos ? ' · ' + fmtMin(c.minutos) + ' na frente' : '') : 'fila da frente em cálculo'} · ${meus[k]} sua${meus[k] === 1 ? '' : 's'}</div></div></div>`; }).join('');
}
function htmlFila(){
  const f = filaDe(perfil.client_id), ord = f.prio.concat(f.fila), n = f.agora.length + ord.length + f.comvc.length;
  const linhas = [...f.agora.map(t => filaLinha(t, 'em produção agora')),
    ...ord.map((t, i) => filaLinha(t, (FILA.m[t.id]?.prioridade ? 'prioridade · ' : '') + (i === 0 && !f.agora.length ? 'próxima a ser pega' : (i + 1) + 'º da fila'), '', i + 1)),
    ...f.comvc.map(t => filaLinha(t, t.status === 'DELEGADA' ? 'esperando você' : 'aprovado'))].slice(0, 6).join('');
  return gadCaixa('Pedidos', `<div class="nota" style="margin:0 0 6px;text-transform:none;letter-spacing:0">${n ? 'Ordem de chegada: cada pedido novo entra no fim da fila e a equipe pega um por vez, do número 1 em diante. Você pode mudar a ordem em Ver todas.' : 'Nenhum pedido aberto. Crie o primeiro: ele entra na fila por ordem de chegada.'}</div>${linhas}${n > 6 ? `<div class="nota">+ ${n - 6} na lista completa</div>` : ''}${FILA.falta ? '<div class="nota">A ordem da fila ainda não está salvando: falta rodar o SQL v192.</div>' : ''}`,
    [['Criar nova tarefa', 'filaNova()'], ['Ver todas', 'filaTodas()'], ['PDF', 'filaPdf()']]);
}
function filaTodas(cid){
  cid = cid || perfil.client_id; window._filaCid = cid; const f = filaDe(cid), nome = (clientesReais.find(c => c.id === cid) || window.CLIENTE_ROW || {}).name || '';
  const bt = (t, a, rot) => `<button class="btn" style="min-height:30px;padding:4px 10px;font-size:11px" onclick="filaAcao('${t.id}','${a}')">${rot}</button>`;
  const ctrl = (t, p) => `<span style="display:flex;gap:6px;flex:none;flex-wrap:wrap;justify-content:flex-end;max-width:46%">${bt(t, 'sobe', 'Subir')}${bt(t, 'desce', 'Descer')}${bt(t, p ? 'normal' : 'prio', p ? 'Tirar prioridade' : 'Priorizar')}</span>`;
  const sec = (tit, nota, arr, fn) => arr.length ? `<div class="nota" style="margin:18px 0 2px">${tit}</div>${nota ? `<div class="nota" style="opacity:.75;margin:0 0 4px;text-transform:none;letter-spacing:0">${nota}</div>` : ''}` + arr.map(fn).join('') : '';
  const livre = !f.agora.length;
  abrirJanela(`<h3>Pedidos${nome && !ehCliente() ? ' · ' + esc(nome) : ''}</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 4px">${ehCliente() ? `<button class="btn" onclick="filaNova()">Criar nova tarefa</button>` : ''}<button class="btn" onclick="filaPdf('${cid}')">PDF</button></div>
    <div class="nota" style="margin:8px 0 0;text-transform:none;letter-spacing:0">A equipe pega um pedido por vez, seguindo os números. Pedido novo entra no fim; para adiantar um, use Subir ou Priorizar.</div>
    ${filaFrentes(f)}
    ${sec('Em produção agora', 'É nisto que a equipe está focada.', f.agora, t => filaLinha(t, ROT_STATUS[t.status] || t.status))}
    ${sec('Fila de prioridades', 'Passam na frente da fila, na ordem em que estão aqui.', f.prio, (t, i) => filaLinha(t, i === 0 && livre ? 'próxima a ser pega' : 'prioridade', ctrl(t, true), i + 1))}
    ${sec('Fila', 'Por ordem de chegada: pedido novo entra no fim. O número é a vez de cada um.', f.fila, (t, i) => filaLinha(t, f.prio.length + i === 0 && livre ? 'próxima a ser pega' : 'na fila', ctrl(t, false), f.prio.length + i + 1))}
    ${sec('Com você', 'Esperando a sua resposta, ou já aprovados.', f.comvc, t => filaLinha(t, t.status === 'DELEGADA' ? 'esperando você' : 'aprovado'))}
    ${!(f.agora.length + f.prio.length + f.fila.length + f.comvc.length) ? '<div class="nota">Nenhum pedido aberto.</div>' : ''}
    ${FILA.falta ? '<div class="nota">A ordem ainda não está salvando: falta rodar o SQL v192.</div>' : ''}`, true);
}
async function filaAcao(id, a){
  const cid = window._filaCid || perfil.client_id, f = filaDe(cid); let P = f.prio.map(t => t.id), N = f.fila.map(t => t.id);
  const troca = (L, d) => { const i = L.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; };
  if (a === 'sobe') { troca(P, -1); troca(N, -1); } else if (a === 'desce') { troca(P, 1); troca(N, 1); }
  else if (a === 'prio') { N = N.filter(x => x !== id); P.push(id); } else if (a === 'normal') { P = P.filter(x => x !== id); N.unshift(id); }
  const agora = new Date().toISOString(), linhas = [...P.map((t, i) => ({ task_id: t, client_id: cid, pos: i + 1, prioridade: true })), ...N.map((t, i) => ({ task_id: t, client_id: cid, pos: P.length + i + 1, prioridade: false }))].map(r => Object.assign(r, { atualizado_por: perfil.id, atualizado_em: agora }));
  linhas.forEach(r => { FILA.m[r.task_id] = r; }); filaTodas(cid);
  try { const { error } = await sbR.from('pd_fila').upsert(linhas); if (error) throw error; } catch(e){ toast('A ordem não salvou agora. Se o SQL v192 ainda não rodou, é isso.'); }
  try { if (ehCliente()) render(); } catch(e){}
}
function filaNova(){
  const campo = 'width:100%;box-sizing:border-box;margin-top:5px;padding:10px 12px;border-radius:12px;border:1px solid var(--sep);background:transparent;color:inherit;font:inherit;font-size:14px';
  abrirJanela(`<h3>Criar nova tarefa</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px"><button class="btn" id="filaBtEnvia" onclick="filaEnviar(this)">Enviar pedido</button></div>
    <label style="display:block;font-size:12px">O que você precisa<input id="filaTit" maxlength="160" placeholder="Ex.: post de lançamento da torre B" style="${campo}"></label>
    <label style="display:block;font-size:12px;margin-top:12px">Detalhes (opcional)<textarea id="filaDet" maxlength="800" rows="4" placeholder="Referências, textos, medidas, o que não pode faltar." style="${campo};resize:vertical"></textarea></label>
    <label style="display:block;font-size:12px;margin-top:12px">Para quando você gostaria (opcional)<input id="filaPrazo" type="date" style="${campo}"></label>
    <label style="display:flex;align-items:center;gap:10px;font-size:13px;margin-top:14px;cursor:pointer"><input id="filaPrio" type="checkbox" style="width:18px;height:18px"> É prioridade: passa na frente da fila</label>
    <div class="nota" style="margin-top:14px;text-transform:none;letter-spacing:0">${(() => { const f = filaDe(perfil.client_id), n = f.prio.length + f.fila.length; return n ? `Hoje há ${n} pedido${n === 1 ? '' : 's'} na sua fila. Este entra como o ${n + 1}º, por ordem de chegada (ou no fim das prioridades, se marcar acima).` : 'Sua fila está vazia: este será o 1º.'; })()} Depois você pode mudar a ordem em Pedidos.</div>`, true);
  setTimeout(() => { try { document.getElementById('filaTit').focus(); } catch(e){} }, 250);
}
async function filaEnviar(btn){
  const tit = (document.getElementById('filaTit')?.value || '').trim(); if (!tit){ toast('Diga o que você precisa.'); document.getElementById('filaTit')?.focus(); return; }
  const det = (document.getElementById('filaDet')?.value || '').trim(), prazo = document.getElementById('filaPrazo')?.value || null, prio = !!document.getElementById('filaPrio')?.checked;
  if (btn){ btn.disabled = true; btn.textContent = 'Enviando…'; }
  try { const { error } = await sbR.rpc('pd_cliente_pede', { p_titulo: tit, p_detalhe: det || null, p_prazo: prazo, p_prioridade: prio }); if (error) throw error;
    toast('Pedido enviado. Entrou na sua fila.'); try { await carregarReal(); } catch(e){} await filaCarrega(); filaTodas(); try { render(); } catch(e){}
    try { const semT = tasksReais.filter(t => t.client_id === perfil.client_id && t.status === 'BRIEFING' && !(FILA.m[t.id] && FILA.m[t.id].est_min)).map(t => t.id); if (semT.length && await filaEstimar(semT)) { filaTodas(); render(); } } catch(e){} }      // a IA já diz a frente e o tempo do pedido novo
  catch(e){ if (btn){ btn.disabled = false; btn.textContent = 'Enviar pedido'; } toast(/pd_cliente_pede|schema cache|does not exist/i.test(e.message || '') ? 'Ainda não dá para criar por aqui: falta rodar o SQL v192.' : (e.message || 'Não consegui enviar agora. Tente de novo.')); }
}
function filaLembra(){        // uma vez por dia: avisa quem tem tarefa sem tempo conferido
  try { const n = filaPendentes().length, k = 'sd_fila_lembrou', hoje = new Date().toISOString().slice(0, 10); if (!n || localStorage.getItem(k) === hoje) return; localStorage.setItem(k, hoje);
    toast(n + ' tarefa' + (n === 1 ? '' : 's') + ' sua' + (n === 1 ? '' : 's') + ' sem tempo conferido. Abra Tarefas e toque em "revisar tempos".'); } catch(e){}
}
async function filaRevisar(soIds){
  if (FILA.falta || FILA.semTempo){ toast('Falta rodar o SQL v193 para revisar os tempos.'); return; }
  const lista = () => (soIds ? tasksReais.filter(t => soIds.includes(t.id)) : filaMinhas()).sort((a, b) => ((FILA.m[a.id]?.est_fonte === 'pessoa') - (FILA.m[b.id]?.est_fonte === 'pessoa')) || String(a.date_int || '9999').localeCompare(String(b.date_int || '9999')));
  const campo = 'padding:7px 9px;border-radius:10px;border:1px solid var(--sep);background:transparent;color:inherit;font:inherit;font-size:12.5px';
  const pinta = (ocupada) => { const L = lista(), falta = L.filter(t => !(FILA.m[t.id]?.est_fonte === 'pessoa')).length;
    abrirJanela(`<h3>Revisão das tarefas</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px"><button class="btn" onclick="filaConfirmaTodas()">Confirmar todas</button><button class="btn" onclick="filaPedeIA()">${ocupada ? 'A IA está estimando…' : 'Pedir sugestão da IA'}</button></div>
      <div class="nota" style="text-transform:none;letter-spacing:0;margin:6px 0 4px">${L.length ? `${falta} de ${L.length} sem conferir. A IA sugere a frente e o tempo de produção a partir do catálogo da PD, do tempo real das tarefas já entregues e do peso de cada cliente. Ajuste o que estiver errado e confirme: é isso que monta a fila de entrega.` : 'Você não tem tarefa aberta.'}</div>
      ${L.map(t => { const r = FILA.m[t.id] || {}, ok = r.est_fonte === 'pessoa';
        return `<div class="ia-linha" style="flex-wrap:wrap;gap:8px" data-fr="${t.id}"><button type="button" style="all:unset;cursor:pointer;flex:1 1 220px;min-width:0" onclick="abrirTarefaReal('${t.id}')"><div class="n" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.action)}</div><div class="d">${esc(t.clients?.name || 'SD')} · ${ROT_STATUS[t.status] || t.status}${r.est_nota ? ' · ' + esc(r.est_nota) : ''}</div></button>
          <select class="fr-f" style="${campo};max-width:170px"><option value="">frente…</option>${FRENTES.map(f => `<option${r.frente === f ? ' selected' : ''}>${f}</option>`).join('')}</select>
          <label style="display:flex;align-items:center;gap:5px;font-size:12px"><input class="fr-h" type="number" min="0" step="0.25" inputmode="decimal" value="${r.est_min ? Math.round(r.est_min / 15) / 4 : ''}" placeholder="horas" style="${campo};width:74px">h</label>
          <button class="btn" style="min-height:32px;padding:5px 11px;font-size:11.5px;${ok ? 'opacity:.55' : ''}" onclick="filaConfirma('${t.id}', this)">${ok ? 'Conferida' : 'Confirmar'}</button></div>`; }).join('')}`, true); };
  window._filaRev = { pinta, lista }; pinta(false);
  const sem = lista().filter(t => !(FILA.m[t.id] && FILA.m[t.id].est_min)).map(t => t.id);
  if (sem.length){ pinta(true); await filaEstimar(sem); if (window._filaRev && window._filaRev.pinta === pinta) pinta(false); }
}
async function filaPedeIA(){ const R = window._filaRev; if (!R) return; const ids = R.lista().filter(t => !(FILA.m[t.id]?.est_fonte === 'pessoa')).map(t => t.id); if (!ids.length){ toast('Tudo já foi conferido.'); return; } R.pinta(true); await filaEstimar(ids, true); R.pinta(false); }
function filaLeLinha(id){ const el = document.querySelector('[data-fr="' + id + '"]'); if (!el) return null; const fr = el.querySelector('.fr-f').value, h = parseFloat(String(el.querySelector('.fr-h').value).replace(',', '.')); if (!fr || !(h > 0)) return null; return { frente: fr, est_min: Math.max(5, Math.round(h * 60 / 5) * 5) }; }
async function filaGrava(pares){        // [[id, {frente, est_min}], ...]
  const agora = new Date().toISOString(), linhas = pares.map(([id, v]) => { const t = tasksReais.find(k => k.id === id) || {}, r = FILA.m[id] || {}; return { task_id: id, client_id: t.client_id || null, pos: r.pos || 0, prioridade: !!r.prioridade, frente: v.frente, est_min: v.est_min, est_fonte: 'pessoa', revisado_por: perfil.id, revisado_em: agora }; });
  linhas.forEach(l => { FILA.m[l.task_id] = Object.assign({}, FILA.m[l.task_id] || {}, l); });
  const { error } = await sbR.from('pd_fila').upsert(linhas); if (error) throw error;
}
async function filaConfirma(id, btn){ const v = filaLeLinha(id); if (!v){ toast('Escolha a frente e diga o tempo em horas.'); return; } if (btn){ btn.disabled = true; btn.textContent = 'Salvando…'; }
  try { await filaGrava([[id, v]]); if (btn){ btn.textContent = 'Conferida'; btn.style.opacity = .55; btn.disabled = false; } try { renderBoard(); } catch(e){} } catch(e){ if (btn){ btn.disabled = false; btn.textContent = 'Confirmar'; } toast('Não salvou agora. Tente de novo.'); } }
async function filaConfirmaTodas(){ const R = window._filaRev; if (!R) return; const pares = R.lista().map(t => [t.id, filaLeLinha(t.id)]).filter(x => x[1]); if (!pares.length){ toast('Preencha a frente e o tempo antes de confirmar.'); return; }
  try { await filaGrava(pares); toast(pares.length + ' tarefa' + (pares.length === 1 ? '' : 's') + ' conferida' + (pares.length === 1 ? '' : 's') + '.'); R.pinta(false); try { renderBoard(); } catch(e){} } catch(e){ toast('Não salvou agora. Tente de novo.'); } }
