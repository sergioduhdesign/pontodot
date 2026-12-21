// Pontodot · Wallet, SEO, relatório e Estúdio (funções). Saiu do index.html na divisão por assunto; edite aqui.
async function carregarFinGad(){
  if (FING.carregando || !window.REAL || !sbR || !ehAdmin()) return; FING.carregando = true;
  try {
    const h = new Date(), mk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
    FING.m0 = mk(h); FING.m1 = mk(new Date(h.getFullYear(), h.getMonth() + 1, 1));
    const r = await sbR.from('fin_lancamentos').select('ambiente,mes,sentido,grupo,dia,descricao,valor,pago,conta').in('mes', [FING.m0, FING.m1]).limit(1000);
    if (r.error) { FING.erro = /fin_lancamentos/.test(r.error.message) ? 'Rode o migration_v171 (Financeiro) no Supabase.' : r.error.message; FING.d = null; }
    else { FING.d = (r.data || []).map(x => Object.assign(x, { valor:Number(x.valor) })); FING.erro = ''; }
  } catch(e){ FING.erro = String(e && e.message || e); }
  FING.carregando = false; FING.em = Date.now(); try { renderBoard(); } catch(e){}
}
function finTot(a, m){
  const R = FING.d.filter(l => l.ambiente === a && l.mes === m && l.conta), S = (x, f) => x.reduce((t, l) => t + (!f || f(l) ? l.valor : 0), 0);
  const ent = R.filter(l => l.sentido === 'entrada' && l.grupo !== 'saldo'), sai = R.filter(l => l.sentido === 'saida'), sd = S(R.filter(l => l.grupo === 'saldo'));
  const e = S(ent), s2 = S(sai);
  return { tem:R.length > 0, e, s:s2, sd, total:sd + e - s2, aRec:S(ent, l => !l.pago), aPag:S(sai, l => !l.pago) };
}
function finAv(nome, sentido){
  const n = String(nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase(), pal = n.split(/[^A-Z0-9]+/).filter(Boolean);
  const ini = (n.replace(/[^A-Z0-9 ]/g, '').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('') || '·');
  let url = null;
  try {
    const sa = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
    const pes = () => (typeof PERFIS !== 'undefined' ? PERFIS : []).find(p => p.name && sa(p.name).split(/[^A-Z0-9]+/).some(w => w.length >= 3 && pal.includes(w)));
    const cli = () => (typeof clientesReais !== 'undefined' ? clientesReais : []).find(c => { const cn = sa(c.name), w = cn.split(/[^A-Z0-9]+/).filter(x => x.length >= 3); return c.name && ((cn.length >= 3 && n.includes(cn)) || (w[0] && w[0].length >= 4 && pal.includes(w[0]))); });
    const r = sentido === 'entrada' ? (cli() || pes()) : (pes() || cli()); url = r ? (r.logo_url || r.avatar_url || null) : null;
  } catch(e){}
  return `<span style="position:relative;width:34px;height:34px;border-radius:50%;border:1px solid var(--linha);display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;overflow:hidden">${esc(ini)}${url ? `<img src="${esc(url)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">` : ''}</span>`;
}
function htmlFinanceiroGad(){
  if (!window.REAL) return gadCaixa('PD Wallet', `<div class="nota">Entre na sua conta.</div>`);
  if (!ehAdmin()) return gadCaixa('PD Wallet', `<div class="nota">Só o admin vê.</div>`);
  if (!FING.d && !FING.erro) { carregarFinGad(); return gadCaixa('PD Wallet', `<div class="nota">Olhando os números…</div>`); }
  if (FING.erro && !FING.d) return gadCaixa('PD Wallet', `<div class="nota" style="line-height:1.5">${esc(FING.erro)}</div>`, ['Tentar de novo', 'FING.erro="";FING.d=null;renderBoard()']);
  if (Date.now() - FING.em > 60000 && !FING.carregando) setTimeout(carregarFinGad, 0);
  const hoje = new Date().getDate(), emp = finTot('empresa', FING.m0), cas = finTot('casa', FING.m0), brl = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  const saldoProx = FING.d.filter(l => l.ambiente === 'empresa' && l.mes === FING.m1 && l.grupo === 'saldo' && l.conta).reduce((t, l) => t + l.valor, 0), temProx = FING.d.some(l => l.ambiente === 'empresa' && l.mes === FING.m1 && l.grupo === 'saldo');
  const retirada = temProx ? Math.round((emp.total - saldoProx) * 100) / 100 : null;
  const nomeAmb = a => a === 'casa' ? 'Casa' : 'Empresa';
  const go = (a, aba) => `abrirFinanceiro('${a}','${FING.m0}','${aba || 'mes'}')`;
  const resumo = (nome, t, a) => `<div class="ia-linha" style="display:flex;align-items:center;gap:10px;cursor:pointer" onclick="${go(a)}"><div class="c" style="flex:1;min-width:0"><div class="n">${nome}</div><div class="d">entra ${brl(t.e)} · sai ${brl(t.s)} · falta pagar ${brl(t.aPag)}</div></div><b style="font-size:15px;font-weight:500;white-space:nowrap">${t.total < 0 ? '−' : ''}${brl(Math.abs(t.total))}</b></div>`;
  const pend = FING.d.filter(l => l.mes === FING.m0 && l.conta && !l.pago && l.grupo !== 'saldo');
  const vencem = pend.filter(l => l.sentido === 'saida').sort((x, y) => (x.dia || 99) - (y.dia || 99)).filter(l => !l.dia || l.dia <= hoje + 7).slice(0, 5);
  const chegam = pend.filter(l => l.sentido === 'entrada').sort((x, y) => (x.dia || 99) - (y.dia || 99)).filter(l => !l.dia || l.dia <= hoje + 7).slice(0, 3);
  const lin = (l, sent) => `<div class="ia-linha" style="display:flex;align-items:center;gap:10px;cursor:pointer" onclick="${go(l.ambiente)}">${finAv(l.descricao, sent)}<div class="c" style="flex:1;min-width:0"><div class="n" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(String(l.descricao).replace(/\b\d+\s*de\s*\d+\b/gi, '').trim())}</div><div class="d">${l.dia ? 'dia ' + l.dia : 'sem dia'} · ${nomeAmb(l.ambiente)}${l.dia && l.dia < hoje ? ' · <span style="color:var(--laranja)">atrasado</span>' : ''}</div></div><b style="font-size:13px;font-weight:500;white-space:nowrap">${sent === 'saida' ? '−' : ''}${brl(l.valor)}</b></div>`;
  const ib = 'style="min-height:30px;padding:4px 11px;font-size:11.5px"';
  const topo = `<div style="display:flex;justify-content:flex-end;gap:6px;margin:0 0 6px"><button class="btn" ${ib} onclick="baixarFinGad()" title="Baixar o mês (Excel)">Baixar</button><button class="btn" ${ib} onclick="abrirFinanceiro()">Ver todas</button></div>`;
  return gadCaixa('PD Wallet', topo + resumo('Empresa', emp, 'empresa') + resumo('Casa', cas, 'casa') +
    (retirada != null ? `<div class="nota" style="margin:6px 0 2px">Retirada do mês: <b>${brl(retirada)}</b> · saldo que segue ${brl(saldoProx)}</div>` : '') +
    (vencem.length ? `<div class="nota" style="margin:10px 0 2px">O que vence logo</div>` + vencem.map(l => lin(l, 'saida')).join('') : '') +
    (chegam.length ? `<div class="nota" style="margin:10px 0 2px">O que chega logo</div>` + chegam.map(l => lin(l, 'entrada')).join('') : '') +
    (!vencem.length && !chegam.length ? `<div class="nota" style="margin-top:8px">Nada pendente nos próximos 7 dias.</div>` : ''));
}
function baixarFinGad(){
  if (!FING.d) return;
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', L = [['Ambiente','Mês','Tipo','Grupo','Dia','Descrição','Valor','Pago'].map(q).join(';')];
  FING.d.slice().sort((a, b) => a.ambiente.localeCompare(b.ambiente) || a.mes.localeCompare(b.mes) || (a.dia || 0) - (b.dia || 0)).forEach(l => L.push([l.ambiente, l.mes.slice(0, 7), l.sentido, l.grupo, l.dia, l.descricao, String(l.valor).replace('.', ','), l.pago ? 'sim' : 'não'].map(q).join(';')));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + L.join('\r\n')], { type:'text/csv;charset=utf-8' })); a.download = 'PD-Wallet-' + FING.m0.slice(0, 7) + '.csv'; a.click();
}
function seoEquipe(){ return !!(window.REAL && perfil && ['admin', 'team'].includes(perfil.role)); }
async function carregarSeoGad(){
  if (SEOG.carregando || !seoEquipe() || !sbR) return; SEOG.carregando = true;
  try {
    const [c, a] = await Promise.all([sbR.from('clients').select('id,name,active').order('name'), sbR.from('pd_seo_auditorias').select('client_id,nota,criado_em').order('criado_em', { ascending:false }).limit(600)]);
    if (a.error) { SEOG.erro = /pd_seo_auditorias/.test(a.error.message) ? 'Rode o migration_v176 (SEO) no Supabase.' : a.error.message; SEOG.d = null; }
    else { const ult = {}; (a.data || []).forEach(x => { if (!ult[x.client_id]) ult[x.client_id] = x; }); SEOG.d = { clis:(c.data || []).filter(x => x.active !== false), ult }; SEOG.erro = ''; }
  } catch(e){ SEOG.erro = String(e && e.message || e); }
  SEOG.carregando = false; SEOG.em = Date.now(); try { renderBoard(); } catch(e){}
}
function htmlSeoGad(){
  if (!window.REAL) return gadCaixa('SEO', `<div class="nota">Entre na sua conta.</div>`);
  if (!seoEquipe()) return gadCaixa('SEO', `<div class="nota">Disponível para a equipe.</div>`);
  if (!SEOG.d && !SEOG.erro) { carregarSeoGad(); return gadCaixa('SEO', `<div class="nota">Olhando os sites…</div>`); }
  if (SEOG.erro && !SEOG.d) return gadCaixa('SEO', `<div class="nota" style="line-height:1.5">${esc(SEOG.erro)}</div>`, ['Tentar de novo', 'SEOG.erro="";SEOG.d=null;renderBoard()']);
  if (Date.now() - SEOG.em > 90000 && !SEOG.carregando) setTimeout(carregarSeoGad, 0);
  const { clis, ult } = SEOG.d, com = clis.filter(c => ult[c.id]).sort((x, y) => ult[x.id].nota - ult[y.id].nota), sem = clis.filter(c => !ult[c.id]);
  const cor = n => n >= 80 ? '#2fb36d' : n >= 55 ? '#D97706' : '#DB2777';
  const dt = x => { try { return new Date(x).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' }).replace('.', ''); } catch(e){ return ''; } };
  const lin = c => `<button class="ads-linha" style="gap:9px" onclick="abrirSeo('${c.id}')">${logoCliente(c.name || '', 34)}
      <div class="c"><div class="n">${esc(c.name)}</div><div class="d">${ult[c.id] ? 'auditado em ' + dt(ult[c.id].criado_em) : 'ainda não auditado'}</div></div>
      <div class="v" style="color:${ult[c.id] ? cor(ult[c.id].nota) : 'inherit'}">${ult[c.id] ? ult[c.id].nota : '—'}<small>${ult[c.id] ? '/100' : 'sem nota'}</small></div></button>`;
  const ib = 'style="min-height:30px;padding:4px 11px;font-size:11.5px"';
  const todos = com.concat(sem).slice(0, 6);
  return gadCaixa('SEO', `<div style="display:flex;align-items:center;gap:8px;margin:0 0 6px"><span class="nota" style="margin:0;flex:1">${com.length} site${com.length === 1 ? '' : 's'} com nota${sem.length ? ' · ' + sem.length + ' sem auditoria' : ''}</span><button class="btn" ${ib} onclick="abrirSeo()">Ver todas</button></div>` +
    (todos.length ? todos.map(lin).join('') : `<div class="nota" style="margin:2px 0">Nenhum cliente ainda.</div>`));
}
function abrirSeo(cid){
  if (!seoEquipe()) return;
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('seoVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'seoVeu';
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const q = new URLSearchParams({ v:String(window.SD_VERSAO || Date.now()), safe:String(safe) }); if (cid) q.set('cid', cid);
    const f = document.createElement('iframe'); f.id = 'seoFrame'; f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent'; f.src = 'seo.html?' + q.toString();
    v.appendChild(f); document.body.appendChild(v);
    if (!window._seoMsg){ window._seoMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'seo-fechar') fecharSeo(); }); }
    window._seoMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharSeo(); };
    document.addEventListener('click', window._seoMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharSeo(){
  const v = document.getElementById('seoVeu');
  if (window._seoMenu){ document.removeEventListener('click', window._seoMenu, true); window._seoMenu = null; }
  if (!v) return; v.id = 'seoVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450); SEOG.em = 0;
}
// caixa QR Codes na home: os mais lidos, com o logo do cliente; "Ver todos" no topo; clica e abre o QR
async function carregarQrGad(){
  if (QRG.carregando || !seoEquipe() || !sbR) return; QRG.carregando = true;
  try {
    const r = await sbR.from('qr_codigos').select('id,nome,slug,client_id,leituras,ultima_leitura,status').is('conta_id', null).neq('status', 'arquivado').order('leituras', { ascending:false }).limit(200);
    if (r.error) { QRG.erro = /qr_codigos/.test(r.error.message) ? 'Rode o migration_v207 (QR) no Supabase.' : r.error.message; QRG.d = null; }
    else { QRG.d = r.data || []; QRG.erro = ''; }
  } catch(e){ QRG.erro = String(e && e.message || e); }
  QRG.carregando = false; QRG.em = Date.now(); try { renderBoard(); } catch(e){}
}
function htmlQrGad(){
  if (!window.REAL) return gadCaixa('QR Codes', `<div class="nota">Entre na sua conta.</div>`);
  if (!seoEquipe()) return gadCaixa('QR Codes', `<div class="nota">Disponível para a equipe.</div>`);
  if (!QRG.d && !QRG.erro) { carregarQrGad(); return gadCaixa('QR Codes', `<div class="nota">Contando as leituras…</div>`); }
  if (QRG.erro && !QRG.d) return gadCaixa('QR Codes', `<div class="nota" style="line-height:1.5">${esc(QRG.erro)}</div>`, ['Tentar de novo', 'QRG.erro="";QRG.d=null;renderBoard()']);
  if (Date.now() - QRG.em > 90000 && !QRG.carregando) setTimeout(carregarQrGad, 0);
  const lst = QRG.d, tot = lst.reduce((a, q) => a + Number(q.leituras || 0), 0);
  const nomeCli = id => ((typeof clientesReais !== 'undefined' && Array.isArray(clientesReais) ? clientesReais : []).find(c => c.id === id) || {}).name || '';
  const lin = q => `<button class="ads-linha" style="gap:9px" onclick="abrirQr('${q.id}')">${nomeCli(q.client_id) ? logoCliente(nomeCli(q.client_id), 34) : `<span class="av" style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex-shrink:0;background:rgba(127,127,127,.18)"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><path d="M14 14h2v2h-2zM19 14v.01M14 19h.01M17 19h3v-3"/></svg></span>`}
      <div class="c"><div class="n">${esc(q.nome)}</div><div class="d">qrcode4.fun/c/${esc(q.slug)}${q.status !== 'ativo' ? ' · em pausa' : ''}</div></div>
      <div class="v">${Number(q.leituras || 0).toLocaleString('pt-BR')}<small>leituras</small></div></button>`;
  const ib = 'style="min-height:30px;padding:4px 11px;font-size:11.5px"';
  return gadCaixa('QR Codes', `<div style="display:flex;align-items:center;gap:8px;margin:0 0 6px"><span class="nota" style="margin:0;flex:1">${lst.length} QR · ${tot.toLocaleString('pt-BR')} leituras</span><button class="btn" ${ib} onclick="abrirQr()">Ver todos</button></div>` +
    (lst.length ? lst.slice(0, 6).map(lin).join('') : `<div class="nota" style="margin:2px 0">Nenhum QR ainda. <a href="#" onclick="abrirQr();return false">Criar o primeiro</a>.</div>`));
}
// QR Codes (qrcode4.fun): mesma moldura do SEO (véu z 40, iframe, seta de voltar, Escape, clique no menu do topo fecha)
function abrirQr(qid){
  if (!seoEquipe()) return;
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('qrVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'qrVeu';
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const q = new URLSearchParams({ v:String(window.SD_VERSAO || Date.now()), safe:String(safe) }); if (qid) q.set('id', qid);
    const f = document.createElement('iframe'); f.id = 'qrFrame'; f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent'; f.src = 'qr.html?' + q.toString();
    v.appendChild(f); document.body.appendChild(v);
    if (!window._qrMsg){ window._qrMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'qr-fechar') fecharQr(); }); }
    window._qrMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharQr(); };
    document.addEventListener('click', window._qrMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharQr(){
  const v = document.getElementById('qrVeu');
  if (window._qrMenu){ document.removeEventListener('click', window._qrMenu, true); window._qrMenu = null; }
  if (!v) return; v.id = 'qrVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450); QRG.em = 0;
}
function abrirIAs(){
  if (!(window.REAL && perfil)) return;
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('iasVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'iasVeu';
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const q = new URLSearchParams({ v:String(window.SD_VERSAO || Date.now()), safe:String(safe) }); 
    const f = document.createElement('iframe'); f.id = 'iasFrame'; f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent'; f.src = 'ias.html?' + q.toString();
    v.appendChild(f); document.body.appendChild(v);
    if (!window._iasMsg){ window._iasMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'ias-fechar') fecharIAs(); }); }
    window._iasMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharIAs(); };
    document.addEventListener('click', window._iasMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharIAs(){
  const v = document.getElementById('iasVeu');
  if (window._iasMenu){ document.removeEventListener('click', window._iasMenu, true); window._iasMenu = null; }
  if (!v) return; v.id = 'iasVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450);
}
function abrirPainelCliente(cid){
  if (!(window.REAL && perfil)) return;
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('cpnVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'cpnVeu';
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const q = new URLSearchParams({ v:String(window.SD_VERSAO || Date.now()), safe:String(safe) }); if (cid) q.set('cliente', cid);
    const f = document.createElement('iframe'); f.id = 'cpnFrame'; f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent'; f.src = 'cliente-painel.html?' + q.toString();
    v.appendChild(f); document.body.appendChild(v);
    if (!window._cpnMsg){ window._cpnMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'cpn-fechar') fecharPainelCliente(); }); }
    window._cpnMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharPainelCliente(); };
    document.addEventListener('click', window._cpnMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharPainelCliente(){
  const v = document.getElementById('cpnVeu');
  if (window._cpnMenu){ document.removeEventListener('click', window._cpnMenu, true); window._cpnMenu = null; }
  if (!v) return; v.id = 'cpnVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450);
}
function abrirSocialBI(cid){
  if (!seoEquipe()) return;   // só a equipe
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('sbiVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'sbiVeu';
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const q = new URLSearchParams({ v:String(window.SD_VERSAO || Date.now()), safe:String(safe) }); if (cid) q.set('cid', cid);
    const f = document.createElement('iframe'); f.id = 'sbiFrame'; f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent'; f.src = 'social-bi.html?' + q.toString();
    v.appendChild(f); document.body.appendChild(v);
    if (!window._sbiMsg){ window._sbiMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'sbi-fechar') fecharSocialBI(); }); }
    window._sbiMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharSocialBI(); };
    document.addEventListener('click', window._sbiMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharSocialBI(){
  const v = document.getElementById('sbiVeu');
  if (window._sbiMenu){ document.removeEventListener('click', window._sbiMenu, true); window._sbiMenu = null; }
  if (!v) return; v.id = 'sbiVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450); 
}
// ---- Relatório comentado de campanhas (BI): mesma moldura do seo.html / Social BI ----
function abrirCampBI(esc0){
  if (!seoEquipe()) return;   // só a equipe
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('cbiVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'cbiVeu';
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const q = new URLSearchParams({ v:String(window.SD_VERSAO || Date.now()), safe:String(safe) }); window.CBI_ESCOPO = esc0 || {};
    const f = document.createElement('iframe'); f.id = 'cbiFrame'; f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent'; f.src = 'campanha-bi.html?' + q.toString();
    v.appendChild(f); document.body.appendChild(v);
    if (!window._cbiMsg){ window._cbiMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'cbi-fechar') fecharCampBI(); }); }
    window._cbiMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharCampBI(); };
    document.addEventListener('click', window._cbiMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharCampBI(){
  const v = document.getElementById('cbiVeu');
  if (window._cbiMenu){ document.removeEventListener('click', window._cbiMenu, true); window._cbiMenu = null; }
  if (!v) return; v.id = 'cbiVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450); 
}
function abrirFinanceiro(amb, mes, aba){
  if (!ehAdmin()) return;
  // caixa da home aberta (celular: tela cheia) fecha antes: a Wallet entra no lugar dela, com o mesmo menu do topo
  try { document.querySelectorAll('.gad:not(.fechado):not(.fechando)').forEach(g => { const id = (g.dataset.fk || '').replace('gad-', ''); if (id){ gadsAbertos[id] = true; alternarAbertura(id); } }); } catch(e){}
  let v = document.getElementById('finVeu');
  if (!v){
    const cel = window.matchMedia && matchMedia('(max-width:999px)').matches, dia = document.documentElement.classList.contains('dia') && !cel;
    let safe = 0; try { const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden'; document.body.appendChild(t); safe = t.offsetHeight || 0; t.remove(); } catch(e){}
    v = document.createElement('div'); v.id = 'finVeu';
    // z 40: ABAIXO do menu do topo (z 41/400), que continua à vista e funcionando; clicar nele fecha a Wallet e segue para onde foi
    v.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;transition:opacity .45s ease;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:' + (dia ? 'rgba(244,243,239,.82)' : 'rgba(6,7,6,.84)');
    const q = new URLSearchParams({ v: String(window.SD_VERSAO || Date.now()), safe: String(safe) }); if (amb) q.set('amb', amb); if (mes) q.set('mes', mes); if (aba) q.set('aba', aba);
    const f = document.createElement('iframe'); f.id = 'finFrame'; f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent'; f.src = 'financeiro.html?' + q.toString();
    v.appendChild(f); document.body.appendChild(v); document.documentElement.classList.add('comWallet');
    if (!window._finMsg){ window._finMsg = true; window.addEventListener('message', e => { if (e.data && e.data.tipo === 'fin-fechar') fecharFinanceiro(); }); }
    window._finMenu = ev => { if (ev.target.closest && ev.target.closest('.cluster, #clMenu, .cl-menu, #btnVolta')) fecharFinanceiro(); };   // clicou no menu da PD: a Wallet sai e o menu faz o que pediu
    document.addEventListener('click', window._finMenu, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = '1'; }));
  }
  v.style.display = 'block';
}
function fecharFinanceiro(){
  const v = document.getElementById('finVeu'); document.documentElement.classList.remove('comWallet');
  if (window._finMenu){ document.removeEventListener('click', window._finMenu, true); window._finMenu = null; }
  if (!v) return; v.id = 'finVeuSai'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 450);   // remove o iframe: os números saem da memória
}
function htmlOficina(){
  if (!window.REAL) return gadCaixa('Saída de materiais', `<div class="nota">Entre na sua conta.</div>`);
  if (!perfil || !['admin', 'team'].includes(perfil.role)) return gadCaixa('Saída de materiais', `<div class="nota">Disponível para a equipe.</div>`);
  if (!OFI.d && !OFI.busy && !OFI.msg) { ofiCarrega(); return gadCaixa('Saída de materiais', `<div class="nota">Carregando…</div>`); }
  if (!OFI.d) return gadCaixa('Saída de materiais', `<div class="nota">${esc(OFI.msg || 'Carregando…')}</div>`, ['Tentar de novo', 'ofiCarrega()']);
  const D = OFI.d; const ib = 'class="btn" style="min-height:34px;width:34px;padding:0;display:inline-grid;place-items:center"'; const bt = 'class="btn" style="min-height:32px;padding:5px 11px;font-size:11px"';
  const on = 'background:rgba(255,255,255,.92);color:#0B0C0B;border-color:transparent';
  const msg = OFI.msg ? `<div class="nota" style="margin:0 0 6px">${esc(OFI.msg)}</div>` : '';
  const cls = {}; tasksReais.forEach(t => { if (t.client_id && t.clients?.name) cls[t.client_id] = t.clients.name; });
  // VISOR: o que a oficina entregou por último (e o que está rodando) — atualiza sozinho enquanto algo roda
  const vivos = D.trabalhos.filter(t => t.status !== 'cancelado').slice(0, 6);
  if (D.trabalhos.some(t => ['fila', 'rodando'].includes(t.status))) { clearTimeout(OFI.tick); OFI.tick = setTimeout(() => { if (OFI.d) ofiCarrega(); }, 25000); }
  const rodando = D.trabalhos.some(t => ['fila', 'rodando'].includes(t.status));
  const visor = `<div class="nota" style="line-height:1.45;margin:0 0 8px">Tudo que sai do Studio Design para produção passa por aqui: PDF para gráfica, vídeos, apresentações, books e os lotes de derivações. Cada item mostra o que é, de quem, quando e em que etapa está; a cor é a etapa.${rodando ? ' <i style="display:inline-block;width:9px;height:9px;border:2px solid rgba(128,128,128,.35);border-top-color:currentColor;border-radius:50%;animation:gira .8s linear infinite;vertical-align:-1px"></i> em produção' : ''}</div>`;
  const saude = !D.cfg.worker_chave ? 'Oficina sem chave no servidor (SD_OFICINA_KEY).' : (D.pulso ? 'Oficina viva · último sinal ' + new Date(D.pulso.ultima_em).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : 'A oficina ainda não deu sinal de vida.') + (D.cfg.acorda_github ? '' : ' · Sem SD_GITHUB_TOKEN: roda só no relógio (30 min).');
  if (OFI.ver){ const t = OFI.ver.trabalho; const arqs = (t.saida && t.saida.arquivos) || [];
    const e = t.entrada || {}; const segs = x => x.inicio_em && x.fim_em ? Math.round((new Date(x.fim_em) - new Date(x.inicio_em)) / 1000) : null; const dur = segs(t); const fmtH = d => new Date(d).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' });
    const iguais = D.trabalhos.filter(x => x.titulo === t.titulo && x.client_id === t.client_id); const medias = iguais.map(segs).filter(v => v !== null); const media = medias.length ? Math.round(medias.reduce((a2, b2) => a2 + b2, 0) / medias.length) : null;
    const L = []; const li = (k, v) => { if (v) L.push([k, String(v)]); };
    li('Cliente', t.clients?.name); li('Lote', t.lote && t.lote.nome); li('Etapa', (OFI_ST[t.status] || t.status) + (t.erro ? ' · ' + t.erro : ''));
    if (t.modulo === 'pdf'){ const mk = e.marcas ? 20 : 0; li('Tipo', e.impresso ? 'PDF para gráfica' : 'PDF digital'); if (e.largura_mm) li('Formato', (e.largura_mm - mk) + ' × ' + (e.altura_mm - mk) + ' mm com sangria' + (e.sangria_mm ? ' · corte ' + (e.largura_mm - mk - 2 * e.sangria_mm) + ' × ' + (e.altura_mm - mk - 2 * e.sangria_mm) + ' mm' : '')); li('Sangria', e.sangria_mm ? e.sangria_mm + ' mm' : ''); li('Páginas', e.paginas); li('Cor', e.impresso ? 'CMYK · preto 100% K' + (e.cmyk_map && Object.keys(e.cmyk_map).length ? ' · ' + Object.keys(e.cmyk_map).length + ' cor(es) do kit em CMYK exato' : '') : 'RGB'); if (e.impresso){ li('Texto', 'em curvas'); li('Resolução', '300 dpi'); } li('Marcas', e.marcas ? 'corte, registro, barra de cores, legenda' : 'sem'); }
    else if (t.modulo === 'video'){ li('Tipo', 'Vídeo MP4 (H.264/AAC)'); if (e.w) li('Medida', e.w + ' × ' + e.h + ' px · ' + (e.fps || 30) + ' fps'); li('Cenas', e.cenas && e.cenas.length); } else li('Módulo', t.modulo);
    li('Pedido em', fmtH(t.criado_em)); li('Início', t.inicio_em && fmtH(t.inicio_em)); li('Pronto em', t.fim_em && fmtH(t.fim_em)); li('Produção', dur !== null ? dur + ' s' : ''); li('Humano responsável', t.profiles?.name); li('IA responsável', e.ia || (t.pedido_via === 'ia' ? 'IA de Catum' : ''));
    li('Vezes gerado', iguais.length + (media !== null ? ' · tempo médio ' + media + ' s' : '')); if (arqs.length) li('Arquivos', arqs.map(a => a.nome + ' (' + Math.round((a.bytes || 0) / 1024) + ' KB)').join(', ')); if (arqs[0] && arqs[0].drive_pasta) li('Pasta', arqs[0].drive_pasta);
    const md = '# ' + (t.titulo || t.modulo) + '\n\n' + L.map(([k, v]) => '- **' + k + ':** ' + v).join('\n') + '\n\n_Pontodot · ' + new Date().toLocaleString('pt-BR') + '_'; OFI.md = md;
    return `<div class="caixa painel ficha" style="margin-top:0"><div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><button ${ib} title="Voltar" onclick="OFI.ver=null;renderBoard()">${ofiIco('<path d="M15 6l-6 6 6 6"/>', 16)}</button><h4 style="margin:0;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.titulo || t.modulo)}</h4><button ${ib} title="Copiar a ficha (markdown)" onclick="navigator.clipboard.writeText(OFI.md).then(()=>toast&&toast('Ficha copiada.')).catch(()=>{})">${ofiIco('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', 16)}</button></div>
      ${L.map(([k, v]) => `<div style="display:flex;gap:10px;font-size:12px;line-height:1.35;padding:3px 0;border-top:.5px solid var(--sep)"><span class="nota" style="width:118px;flex-shrink:0;margin:0">${esc(k)}</span><span style="min-width:0;overflow-wrap:anywhere">${k === 'Pasta' ? `<a href="${esc(v)}" target="_blank" rel="noopener">abrir a pasta ↗</a>` : esc(v)}</span></div>`).join('')}
      ${arqs.length ? `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${arqs.map(a => `<a class="btn" style="min-height:32px;padding:5px 10px;font-size:11px;text-decoration:none" href="${esc(a.drive_url || a.url || '#')}" target="_blank" rel="noopener">${ofiIco('<path d="M14 4h6v6M20 4l-9 9M5 8v11h11"/>', 13)} ${esc(a.nome)}</a>`).join('')}</div>` : ''}
      <details style="margin-top:8px"><summary class="nota" style="cursor:pointer;margin:0">Registro da oficina</summary>${OFI.ver.log.map(l => `<div class="nota" style="line-height:1.35;margin:2px 0"><b>${esc(l.evento)}</b> ${esc(l.detalhe)} <small>· ${new Date(l.em).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}</small></div>`).join('') || '<div class="nota">Sem registros.</div>'}</details>
      ${t.status === 'aguardando_ok' || ['fila', 'aguardando_ok'].includes(t.status) ? `<div class="esc-bt" style="margin-top:8px">${t.status === 'aguardando_ok' ? `<button ${bt} onclick="ofiAcao('ok','${t.id}')">Dar OK</button>` : ''}<button ${bt} onclick="ofiAcao('cancelar','${t.id}')">Cancelar</button></div>` : ''}</div>`;
  }
  const abas = `<div class="esc-bt" style="margin:0 0 8px;align-items:center"><button ${ib} title="Atualizar" onclick="ofiCarrega()">${ofiIco('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>', 16)}</button><span style="flex:1"></span><button ${ib} title="Ver todas as saídas (lotes completos, filtros por cliente, etapa e tipo)" onclick="ofiTodas()">${ofiIco('<path d="M4 6h16M4 12h16M4 18h10"/>', 16)}</button></div>`;
  const ordem = ofiLinhas(D.trabalhos.filter(t => !t.oculto), {}); const fila = ordem.slice(0, 6).join('') || '<div class="nota">Nada em produção.</div>'; const verTodas = '';
  const legenda = `<div class="nota" style="font-size:10.5px;margin:4px 0 6px">${Object.entries(OFI_COR).filter(([k]) => k !== 'cancelado').map(([k, c]) => `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:8px"><i style="width:8px;height:8px;border-radius:50%;background:${c};display:inline-block"></i>${esc(OFI_ST[k])}</span>`).join('')}</div>`;
  return gadCaixa('Saída de materiais', visor + abas + msg + legenda + fila + verTodas + `<div class="nota" style="margin-top:8px">${esc(saude)}</div>`);
}
   // [{id, nome, iframe, dirty}]
function abrirEstudio(params){
  let ov = document.getElementById('estOv');
  if (!ov){
    ov = document.createElement('div'); ov.id = 'estOv'; ov.style.cssText = 'position:fixed;inset:0;z-index:9400;background:#f4f3f0;color:#121212;display:none;flex-direction:column;transform-origin:50% 50%';
    ov.innerHTML = '<div id="estBarra" style="display:flex;align-items:flex-end;gap:0;height:44px;padding:0 8px 0 12px;border-bottom:1px solid #cfcdc7;background:#e6e4de;color:#121212;user-select:none"></div><div id="estCorpo" style="flex:1;position:relative"></div><div id="estArq" style="display:none;position:absolute;left:12px;top:46px;z-index:5;width:min(520px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;color:#121212;border:1px solid rgba(128,128,128,.4);border-radius:10px;box-shadow:0 18px 40px rgba(0,0,0,.3);padding:10px"></div>';
    if (!document.getElementById('estCss')){ const st = document.createElement('style'); st.id = 'estCss'; st.textContent = `
      #estBarra .marca{display:flex;align-items:center;gap:8px;height:44px;padding-right:14px;margin-right:6px;border-right:1px solid rgba(128,128,128,.35)}
      #estBarra .marca img{height:16px;width:auto;display:block}#estBarra .marca span{font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;font-weight:300;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#121212;opacity:.9;white-space:nowrap}
      #estBarra .eb{height:44px;margin:0 8px 0 0;padding:0 8px;border:0;background:transparent;color:#121212;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;white-space:nowrap;border-radius:0}
      #estBarra .eb:hover,#estBarra .eb.on{background:rgba(0,0,0,.06)}
      #estBarra .abas{display:flex;align-items:flex-end;gap:0;flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;height:44px;padding-left:4px}
      #estBarra .aba{position:relative;display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 10px 0 14px;max-width:240px;font-size:12.5px;cursor:pointer;white-space:nowrap;border:1px solid rgba(128,128,128,.35);border-bottom:0;border-radius:9px 9px 0 0;background:rgba(128,128,128,.12);opacity:.6;margin-right:-1px;transition:opacity .12s}
      #estBarra .aba:hover{opacity:.85}#estBarra .aba.on{background:#f4f3f0;opacity:1;font-weight:600;height:40px;z-index:2;box-shadow:0 -4px 14px rgba(0,0,0,.08)}
      #estBarra .aba .nm{overflow:hidden;text-overflow:ellipsis;min-width:0}#estBarra .aba .x{border:0;background:transparent;color:inherit;cursor:pointer;font-size:14px;line-height:1;padding:2px 3px;border-radius:5px;opacity:.6}#estBarra .aba .x:hover{opacity:1;background:rgba(128,128,128,.2)}
      #estBarra .mais{height:28px;width:28px;align-self:center;margin:0 0 0 8px;border:1px solid rgba(128,128,128,.35);border-radius:7px;background:transparent;color:#121212;cursor:pointer;font-size:16px;line-height:1;display:grid;place-items:center;padding:0}
      #estBarra .areas{display:flex;align-items:center;gap:2px;height:44px;margin-left:8px;padding:0 10px;border-left:1px solid rgba(128,128,128,.35)}#estBarra .ar{width:34px;height:32px;border:0;border-radius:8px;background:transparent;color:#121212;cursor:pointer;display:grid;place-items:center;opacity:.55;position:relative}#estBarra .ar svg{width:18px;height:18px}#estBarra .ar:hover{opacity:1;background:rgba(0,0,0,.06)}#estBarra .ar.tem{opacity:.9}#estBarra .ar.tem::after{content:'';position:absolute;right:5px;top:5px;width:6px;height:6px;border-radius:50%;background:#1f8a55}#estBarra .ar.on{opacity:1;background:#121212;color:#fff}
      #estBarra .jan{display:flex;align-items:center;gap:4px;height:44px;margin-left:4px;padding-left:10px;border-left:1px solid rgba(128,128,128,.35)}#estBarra .jan button{width:30px;height:30px;border:1px solid rgba(128,128,128,.35);border-radius:7px;background:transparent;color:inherit;cursor:pointer;display:grid;place-items:center}#estBarra .jan button:hover{background:rgba(128,128,128,.14)}
      .gad .gad-ico.est-aceso{box-shadow:0 0 0 2px rgba(255,255,255,.75),0 0 22px rgba(255,255,255,.55);animation:estPulsa 1.6s ease-in-out infinite}html.dia .frente .gad .gad-ico.est-aceso{box-shadow:0 0 0 2px rgba(26,27,30,.6),0 0 18px rgba(26,27,30,.35)}
      @keyframes estPulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
      #estBarra .menuPD{display:contents}#estBarra .eb svg,#estBarra .mini,#estBarra .pdIco,#estBarra .pdIcoW{display:none}
      @media (max-width:999px){
        #estBarra{position:absolute!important;top:0;left:0;right:0;height:56px!important;padding:0!important;gap:0;border:0!important;background:transparent!important;pointer-events:none;z-index:30;overflow:visible!important;color:#121212;transition:color .3s}
        #estBarra.escuro{color:#f2f2f0!important}
        #estBarra>*{pointer-events:auto}
        #estBarra .marca{position:absolute;left:8px;top:8px;width:40px;height:40px;margin:0;padding:0;border:0;border-radius:50%;overflow:hidden;background:#f2f2f0;display:grid;place-items:center;cursor:pointer;z-index:3}
        #estBarra .marca img.lg-k,#estBarra .marca img.lg-w,#estBarra .marca span{display:none!important}
        #estBarra .marca .pdIco{display:block;height:40px;width:40px}#estBarra .marca .pdIcoW{display:none}
        #estBarra.escuro .marca{background:#121212}#estBarra.escuro .marca .pdIco{display:none}#estBarra.escuro .marca .pdIcoW{display:block!important;height:40px;width:40px}
        #estBarra .menuPD{display:flex;position:absolute;left:8px;top:8px;height:40px;width:calc(100% - 16px);box-sizing:border-box;padding:0 48px 0 44px;align-items:center;justify-content:space-between;gap:0;background:#121212;color:#f2f2f0;border-radius:20px;overflow:hidden;z-index:2;transition:width .42s cubic-bezier(.65,0,.25,1),background .3s,color .3s}
        #estBarra.escuro .menuPD{background:#f2f2f0;color:#121212}
        #estBarra:not(.pdOn) .menuPD{width:40px;padding:0;pointer-events:none}
        #estBarra .menuPD>*{transition:opacity .22s ease .14s}
        #estBarra:not(.pdOn) .menuPD>*{opacity:0;transition-delay:0s}
        #estBarra .menuPD .eb,#estBarra .menuPD .mini,#estBarra .menuPD .ar{width:auto;max-width:42px;min-width:0;height:40px;flex:1 1 0;padding:0;margin:0;border:0;border-radius:4px;background:transparent;color:inherit;display:inline-grid;place-items:center;position:relative;cursor:pointer}
        #estBarra .menuPD .eb svg,#estBarra .menuPD .mini svg,#estBarra .menuPD .ar svg{display:block;width:22px;height:22px}
        #estBarra .menuPD .eb span{display:none}
        #estBarra .menuPD .areas{display:contents}
        #estBarra .menuPD .ar{opacity:.5}#estBarra .menuPD .ar.tem{opacity:.95}#estBarra .menuPD .ar.on{opacity:1;background:rgba(128,128,128,.3)}
        #estBarra .menuPD .ar.tem::after{right:4px;top:4px}
        #estBarra .abas{display:none}
        #estBarra .jan{position:absolute;right:8px;top:8px;height:40px;margin:0;padding:0;border:0;z-index:4;display:flex;gap:0;transition:opacity .25s ease}#estBarra:not(.pdOn) .jan{opacity:0;pointer-events:none}
        #estBarra .jan button{width:40px;height:40px;border:0;border-radius:4px;background:transparent;color:inherit;display:grid;place-items:center;transition:color .3s}
        #estBarra .jan button:first-child{display:none}
        #estBarra .jan button svg{width:24px;height:24px}
        #estBarra.pdOn .jan{color:#f2f2f0}#estBarra.pdOn.escuro .jan{color:#121212}
        #estArq{top:60px!important}
      }
      #estCorpo{background:#fff}html:not(.dia) #estCorpo{background:#121212}
      @media (min-width:1000px){html:not(.dia) #estOv{background:#0b0b0a!important;color:#f2f2f0!important}html:not(.dia) #estBarra{filter:invert(1) hue-rotate(180deg)}}`; document.head.appendChild(st); }
    document.body.appendChild(ov);
    window.addEventListener('message', e => { const d = e.data || {}; if (d.tipo === 'est-nome'){ const ab = EST_ABAS.find(x => x.iframe.contentWindow === e.source); if (ab && (ab.nome !== d.nome || ab.dirty !== !!d.dirty)){ ab.nome = d.nome; ab.dirty = !!d.dirty; estAbasRender(); } } else if (d.tipo === 'est-aviso'){ balaoIA(d); if (OFI.d) ofiCarrega(); } else if (d.tipo === 'est-filme'){ abrirEstudio('area=video' + (d.cliente ? '&cliente=' + d.cliente : '')); } else if (d.tipo === 'est-cortes'){ abrirEstudio('area=video&cortes=1' + (d.cliente ? '&cliente=' + d.cliente : '') + (d.tarefa ? '&tarefa=' + encodeURIComponent(d.tarefa) : '') + (d.nome ? '&nome=' + encodeURIComponent(d.nome) : '') + (d.link ? '&link=' + encodeURIComponent(d.link) : '')); } else if (d.tipo === 'est-area'){ estIrArea(d.area, d.cliente); } else if (d.tipo === 'est-acao'){ const ab = EST_ABAS.find(x => x.iframe.contentWindow === e.source); const A = { arquivos: () => estArquivos(), minimizar: () => estMinimizar(), fechar: () => ab && estAbaFecha(ab.id), tema: () => alternarTema(), habilidades: () => { estMinimizar(); abrirHabilidades(); }, som: () => alternarSom(), avisos: () => { estMinimizar(); avisosSituacao(); }, atualizar: () => location.reload(), versao: () => toast('pontodot ' + (window.SD_VERSAO || '')) }; try { (A[d.acao] || (() => {}))(); } catch(err){} } else if (d.tipo === 'est-tarefa'){ try { carregarReal().catch(() => {}); toast('Tarefa ' + d.id + ' criada no funil.'); } catch(e){} } });
  }
  if (params === undefined && EST_ABAS.length){ estRestaurar(); return; }
  EST_MIN = false; estAceso();
  const id = 'est' + Date.now() + Math.random().toString(36).slice(2, 5);
  const f = document.createElement('iframe'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:none'; f.setAttribute('allow', 'clipboard-write');
  const am = /(^|&)area=(\w+)/.exec(params || ''); let area = am ? am[2] : (/(^|&)filme=1/.test(params || '') ? 'video' : 'digital'); let ehCortes = /(^|&)cortes=1/.test(params || ''); if (!estLiberada(ehCortes ? 'video' : area)){ estAviso((PD_AREAS[ehCortes ? 'video' : area] || {}).nome); area = 'copys'; params = 'area=copys'; ehCortes = false; } const ehFilme = area === 'video' && !ehCortes; const pag = ehCortes ? 'cortes.html' : { copys:'copy.html', digital:'estudio.html', grafica:'estudio.html', audio:'audio.html', video:'filme.html' }[area] || 'estudio.html';
  f.src = pag + '?v=' + encodeURIComponent(window.SD_VERSAO || Date.now()) + '&area=' + area + (params ? '&' + params : ''); f.dataset.area = area;
  f.addEventListener('load', () => { try { const d = f.contentDocument, st = d.createElement('style'); st.textContent = '@media(max-width:999px){.top{padding-left:58px!important;padding-right:6px!important}}'; d.head.appendChild(st); d.addEventListener('pointerdown', ev => { if (ev.target && ev.target.closest && ev.target.closest('.top,.barra2') && matchMedia('(max-width:820px)').matches) return; const b = document.getElementById('estBarra'); b && b.classList.remove('pdOn'); if (EST_ARQ_ABERTO) estArquivos(); }, true); (function(){ const bb = document.getElementById('estBarra'); if (!bb || window._cabObs) return; window._cabObs = 1; new MutationObserver(() => { const on = bb.classList.contains('pdOn'); document.querySelectorAll('#estCorpo iframe').forEach(fr => { try { fr.contentDocument.documentElement.classList.toggle('cabAberto', on); } catch(e){} }); }).observe(bb, { attributes: true, attributeFilter: ['class'] }); })(); estTema(); } catch(e){} });
  document.getElementById('estCorpo').appendChild(f); EST_ABAS.push({ id, nome: ehCortes ? 'Cortes' : { copys:'Nova copy', audio:'Locução', video:'Novo filme', grafica:'Nova peça (gráfica)' }[area] || 'Nova peça', iframe: f, dirty: false, area }); estAbaVai(id); const jaAberto = ov.style.display === 'flex'; ov.style.display = 'flex';
  if (!jaAberto && matchMedia('(max-width:999px)').matches){ const bb = document.getElementById('estBarra'); if (bb){ bb.classList.add('pdOn'); clearTimeout(window._estGav); window._estGav = setTimeout(() => bb.classList.remove('pdOn'), 1700); } }   // entra com a barra inteira mostrando as ferramentas; ela recolhe e vira a bolinha da PD
}
// leve: só a aba ativa (e com o Studio à vista) trabalha; as outras ficam abertas mas em pausa (sem polling, sem fila de observação) — retomam na hora
function estPausa(){ EST_ABAS.forEach(a => { try { a.iframe.contentWindow.postMessage({ tipo: (!EST_MIN && a.id === EST_ATUAL) ? 'est-retoma' : 'est-pausa' }, '*'); } catch(e){} }); }
function estAbaVai(id){
  const novo = EST_ABAS.find(a => a.id === id), velho = EST_ABAS.find(a => a.id === EST_ATUAL);
  if (novo && velho && novo !== velho && velho.iframe.style.display !== 'none' && novo.iframe.style.display === 'none'){
    const fn = novo.iframe, fv = velho.iframe;   // a nova ferramenta entra deslizando e surgindo; a antiga some por baixo — sem salto
    fn.style.transition = 'none'; fn.style.opacity = '0'; fn.style.transform = 'translateX(28px)'; fn.style.zIndex = '2'; fn.style.display = 'block'; fv.style.zIndex = '1'; void fn.offsetWidth;
    fn.style.transition = 'opacity .32s ease, transform .38s cubic-bezier(.22,.8,.24,1)'; fn.style.opacity = '1'; fn.style.transform = 'none';
    fv.style.transition = 'opacity .3s ease'; fv.style.opacity = '0';
    clearTimeout(window._estT); window._estT = setTimeout(() => { EST_ABAS.forEach(a => { if (a !== novo){ a.iframe.style.display = 'none'; a.iframe.style.opacity = ''; a.iframe.style.transition = ''; a.iframe.style.zIndex = ''; } }); fn.style.transition = ''; fn.style.transform = ''; fn.style.zIndex = ''; fn.style.opacity = ''; }, 420);
  } else EST_ABAS.forEach(a => { a.iframe.style.display = a.id === id ? 'block' : 'none'; a.iframe.style.opacity = ''; a.iframe.style.transform = ''; });
  EST_ATUAL = id; estAbasRender(); estPausa(); estTema(); setTimeout(estTema, 350); }
function estAbasRender(){ const el = document.getElementById('estBarra'); if (!el) return;
  const I = d => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const html = `<div class="marca" title="PD Studio" onclick="estPdMenu()"><img src="assets/logo-pontodot-white.svg" alt="pontodot" class="lg-w"><img src="assets/logo-pontodot.svg" alt="pontodot" class="lg-k" style="display:none"><img src="assets/logo-pontodot-bolinha.svg" alt="PD" class="pdIco"><img src="assets/logo-pontodot-bolinha-white.svg" alt="PD" class="pdIcoW"><span>studio design</span></div>
    <div class="menuPD"><button class="eb ${EST_ARQ_ABERTO ? 'on' : ''}" onclick="estArquivos()" title="Todos os arquivos — abrem em abas, sem sair daqui">${I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')}<span>Arquivos</span></button>
    <div class="abas">${EST_ABAS.map(a => `<span class="aba ${a.id === EST_ATUAL ? 'on' : ''}" onclick="estAbaVai('${a.id}')" title="${esc(a.nome)} · ${(PD_AREAS[a.area] || {}).nome || ''}"><span style="opacity:.55;display:inline-flex">${I((PD_AREAS[a.area] || PD_AREAS.digital).ico)}</span><span class="nm">${esc(a.nome)}</span>${a.dirty ? '<small style="opacity:.6">•</small>' : ''}<button class="x" title="Fechar esta peça" onclick="event.stopPropagation();estAbaFecha('${a.id}')">×</button></span>`).join('')}<button class="mais" title="Nova aba (na área que estiver aberta)" onclick="abrirEstudio('area=' + ((EST_ABAS.find(x => x.id === EST_ATUAL) || {}).area || 'digital'))">+</button></div>
    <div class="areas">${Object.entries(PD_AREAS).filter(([k]) => ehDesk() || estLiberada(k)).map(([k, a]) => `<button class="ar ${EST_ABAS.some(x => x.id === EST_ATUAL && x.area === k) ? 'on' : ''} ${EST_ABAS.some(x => x.area === k) ? 'tem' : ''}" style="${estLiberada(k) ? '' : 'opacity:.28;filter:grayscale(1)'}" title="${a.nome}${estLiberada(k) ? (EST_ABAS.some(x => x.area === k) ? ' · aberta' : '') : ' · ainda não liberada para você'}" onclick="estIrArea('${k}')">${I(a.ico)}</button>`).join('')}</div>
    <button class="mini" title="Minimizar o Studio (continua trabalhando)" onclick="estMinimizar()">${I('<path d="M5 12h14"/>')}</button></div>
    <div class="jan"><button title="Minimizar: o Studio Design continua trabalhando; o ícone na home fica aceso" onclick="estMinimizar()">${I('<path d="M5 12h14"/>')}</button><button title="Fechar o Studio Design (todas as abas)" onclick="estFecharTudo()">${I('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div>`;
  if (el.dataset.pronto && el.querySelector('.menuPD')){ const t = document.createElement('div'); t.innerHTML = html; el.querySelector('.menuPD').innerHTML = t.querySelector('.menuPD').innerHTML; return; }   // só o conteúdo da gaveta muda: o elemento fica, então a animação de abrir/fechar não pula
  el.innerHTML = html; el.dataset.pronto = '1';
  el.querySelector('.lg-w').style.display = 'none'; el.querySelector('.lg-k').style.display = ''; }
function estPdMenu(){ const b = document.getElementById('estBarra'); if (b) b.classList.toggle('pdOn'); }
function estTema(){ const b = document.getElementById('estBarra'); if (!b) return; const a = EST_ABAS.find(x => x.id === EST_ATUAL); let esc = false; try { const m = (getComputedStyle(a.iframe.contentDocument.body).backgroundColor || '').match(/\d+/g); if (m) esc = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 110; } catch(e){} b.classList.toggle('escuro', esc); }
