// Pontodot · Escola, banco de mídia e Oficina (funções). Saiu do index.html na divisão por assunto; edite aqui.
async function escFala(dados){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-aula.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
  return j;
}
async function carregarEscola(forcar){
  if (!window.REAL || ESC.carregando) return;
  if (!forcar && ESC.em && Date.now() - ESC.em < 90e3) return;
  ESC.carregando = true;
  try { ESC.dados = await escFala({ acao:'painel' }); ESC.erro = ''; } catch(e){ ESC.erro = e.message; }
  ESC.em = Date.now(); ESC.carregando = false;
  try { renderBoard(); } catch(e){}
}
function abrirEscolaGad(){
  if (!meusGadgets.includes('escola')){ meusGadgets = [...meusGadgets, 'escola']; salvarGadgets(); }
  gadsAbertos.escola = true; carregarEscola(true); renderBoard();
}
async function escAbre(id){ ESC.sel = id; ESC.det = null; ESC.msg = ''; renderBoard(); try { ESC.det = await escFala({ acao:'ver', aula_id:id }); } catch(e){ ESC.msg = e.message; } renderBoard(); }
async function escPasso(id){ ESC.msg = 'Conferindo se o professor respondeu…'; renderBoard(); try { const r = await escFala({ acao:'passo', aula_id:id }); ESC.msg = r.msg || ''; } catch(e){ ESC.msg = e.message; } ESC.em = 0; await carregarEscola(true); }
async function escReenvia(id){ ESC.msg = 'Reenviando o aviso ao dot…'; renderBoard(); try { const r = await escFala({ acao:'reenviar', aula_id:id }); ESC.msg = r.msg || ''; } catch(e){ ESC.msg = e.message; } ESC.em = 0; await carregarEscola(true); }
function escVolta(){ ESC.sel = null; ESC.det = null; ESC.msg = ''; renderBoard(); }
async function escDecide(dec){
  const c = ($('#escCom') || {}).value || '';
  if (dec === 'revisar' && !c.trim()){ ESC.msg = 'Escreva o comentário para pedir a revisão.'; renderBoard(); return; }
  ESC.msg = 'Enviando…'; renderBoard();
  try { await escFala({ acao:'validar', aula_id:ESC.sel, decisao:dec, parecer:c, licao_regra:(($('#escLic') || {}).value || '') }); ESC.msg = dec === 'aprovar' ? 'Entrega aprovada.' : dec === 'revisar' ? 'Voltou para a IA refazer.' : 'Reprovada.'; ESC.sel = null; ESC.det = null; ESC.em = 0; await carregarEscola(true); }
  catch(e){ ESC.msg = e.message; renderBoard(); }
}
async function eshFala(dados){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-escola.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
  return j;
}
async function carregarEscolaH(forcar){
  if (!window.REAL || ESH.carregando) return;
  if (!forcar && ESH.em && Date.now() - ESH.em < 90e3) return;
  ESH.carregando = true;
  try { ESH.d = await eshFala({ acao:'inicio' }); ESH.erro = ''; } catch(e){ ESH.erro = e.message; }
  try { ESH.T = await eshFala({ acao:'termometro' }); } catch(e){ ESH.T = ESH.T || { ias:[], corte:85, meta_provas:30 }; }
  try { ESH.A = (ESH.d && ESH.d.perm && (ESH.d.perm.admin || ESH.d.perm.acompanhar)) ? await eshFala({ acao:'aulas_documento' }) : { aulas:[] }; } catch(e){ ESH.A = ESH.A || { aulas:[] }; }
  ESH.em = Date.now(); ESH.carregando = false;
  try { renderBoard(); } catch(e){}
}
function eshAba(a){ ESH.aba = a; ESH.ia = null; ESH.aula = null; ESH.msg = ''; ESC.sel = null; ESC.det = null; renderBoard(); }
function eshAvisoCurso(){
  if (document.getElementById('eshAviso')) return;
  const d = document.createElement('div'); d.id = 'eshAviso'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px';
  d.onclick = e => { if (e.target === d) d.remove(); };
  d.innerHTML = '<div style="background:#fff;color:#121212;border-radius:16px;max-width:380px;padding:26px 24px;text-align:center"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.5;margin-bottom:10px">Escola das IAs</div><div style="font-size:17px;font-weight:600;line-height:1.35;margin-bottom:10px">Curso ainda não disponível para humanos.</div><div style="font-size:13.5px;line-height:1.5;opacity:.75;margin-bottom:18px">As IAs já estão estudando. Quando a turma humana abrir, você é avisado. Aguarde.</div><button class="btn" style="min-height:38px;padding:8px 22px" onclick="document.getElementById(\'eshAviso\').remove()">Entendi</button></div>';
  document.body.appendChild(d);
}
function eshNovidade(D){
  try {
    const dia = Math.floor(Date.now() / 864e5), hoje = new Date().toISOString().slice(0, 10);
    if (dia % 2) return '';   // dia sim, dia não
    if (localStorage.getItem('pd_esc_banner') === hoje) return '';
    const prontos = (D.cursos || []).filter(c => c.status === 'ativo' && (c.skill_ids || []).some(k => (D.habilidades || []).some(h => h.skill_id === k)));
    if (!prontos.length) return '';
    const c = prontos[Math.floor(dia / 2) % prontos.length];
    return `<div class="nota" style="display:flex;gap:10px;align-items:center;margin:0 0 10px;padding:10px 12px;border-radius:12px;background:rgba(34,168,90,.16);cursor:pointer" onclick="eshFechaBanner();eshAbre('${esc(c.slug)}')"><i style="width:9px;height:9px;border-radius:50%;background:#22a85a;flex-shrink:0;box-shadow:0 0 0 3px rgba(34,168,90,.28)"></i><span style="flex:1;line-height:1.4"><b>Novo curso acabou de chegar:</b> ${esc(c.titulo || c.nome)}.<br><small style="opacity:.75">Inscreva a sua IA e veja como ela evolui.</small></span><button class="btn" style="min-height:28px;padding:3px 9px;font-size:11px" onclick="event.stopPropagation();eshFechaBanner();renderBoard()" aria-label="Dispensar">✕</button></div>`;
  } catch(e){ return ''; }
}
function eshFechaBanner(){ try { localStorage.setItem('pd_esc_banner', new Date().toISOString().slice(0, 10)); } catch(e){} }
function eshAbre(slug){ ESH.aberto = ESH.aberto === slug ? null : slug; renderBoard(); }
async function eshMatricula(skill){
  ESH.msg = 'Matriculando…'; renderBoard();
  try { const r = await eshFala({ acao:'matricular', skill_id:skill }); ESH.msg = 'Matriculada. A primeira prova sai na próxima rodada.'; ESH.aba = 'ias'; }
  catch(e){ ESH.msg = e.message; }
  await carregarEscolaH(true);
}
async function eshSalvaReceita(){
  const t = ($('#eshExtra') || {}).value || '';
  ESH.msg = 'Salvando…'; renderBoard();
  try { await eshFala({ acao:'receita_salvar', texto:t }); ESH.msg = 'Instruções salvas. A sua IA passa a seguir a partir da próxima conversa.'; } catch(e){ ESH.msg = e.message; }
  await carregarEscolaH(true);
}
function eshPend(){ return ((ESH.A && ESH.A.aulas) || []).filter(a => a.status === 'validacao_humana' || a.status === 'reprovada'); }
function eshIA(p){ ESH.ia = p; ESH.sub = 'aulas'; ESH.aula = null; ESH.msg = ''; renderBoard(); }
function eshSub(s){ ESH.sub = s; ESH.aula = null; ESH.msg = ''; renderBoard(); }
function eshAulaAbre(id){ ESH.aula = id; ESH.msg = ''; renderBoard(); }
function eshVolta(){ if (ESH.aula){ ESH.aula = null; } else { ESH.ia = null; } ESH.msg = ''; renderBoard(); }
async function eshAcao(acao, id, extra, ok){ ESH.msg = 'Aguarde…'; renderBoard(); try { const r = await eshFala({ acao, id, ...(extra || {}) }); ESH.msg = r.msg || ok || 'Pronto.'; } catch(e){ ESH.msg = e.message; } await carregarEscolaH(true); }
function eshDecide(id, dec){ const p = (document.getElementById('eshPar_' + id) || {}).value || ''; return eshAcao('aula_decidir', id, { decisao: dec, parecer: p }, 'Decisão registrada.'); }
function eshAulaDet(a){
  const ST = { em_correcao:['com a professora', '#E0B342'], em_exercicio:['aluna refazendo', '#E0B342'], validacao_humana:['aguarda decisão', '#11BA98'], validada:['lição aprovada', '#11BA98'], reprovada:['sem parecer', '#E6557A'] };
  const st = ST[a.status] || [a.status, '#888'], notas = (a.notas || []).map(n => n.nota), ult = notas.length ? notas[notas.length - 1] : null, up = (a.pareceres || []).slice(-1)[0] || null;
  const P = (ESH.d && ESH.d.perm) || {}, atingiu = ult != null && ult >= 80, andando = ['em_exercicio', 'em_correcao'].includes(a.status), parada = ['validacao_humana', 'reprovada'].includes(a.status);
  const bt = (t, f, cheio) => `<button class="btn${cheio ? ' cheio' : ''}" style="min-height:34px;padding:6px 12px;font-size:11.5px" onclick="${f}">${t}</button>`;
  const botoes = [];
  if (P.admin && a.status === 'validacao_humana') botoes.push(bt('Aprovar e guardar a lição', `eshDecide('${a.id}','aprovar')`, true));
  if (!atingiu && (parada || andando)) botoes.push(bt(a.auto ? 'Desligar o automático' : 'Seguir aula no auto', `eshAuto('${a.id}',${a.auto ? 'false' : 'true'})`, !a.auto));
  if (!atingiu && parada) botoes.push(bt('Continuar treinando', `eshContinuar('${a.id}')`));
  if (P.admin && a.status === 'validacao_humana') botoes.push(bt('Descartar a lição', `eshDecide('${a.id}','reprovar')`));
  if (a.task_id) botoes.push(bt('Abrir a tarefa', `abrirTarefaReal('${esc(a.task_id)}')`));
  return `<div class="nota" style="margin:0 0 6px"><b>${esc(a.cliente || 'Sem cliente')}</b> · ${esc(eshSk(a.skill_id))} · <span style="color:${st[1]}">${st[0]}</span>${a.auto ? ' · <b>no automático</b>' : ''} · rodada ${a.rodada} de ${a.max}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px">${botoes.join('')}</div>
    <div class="nota" style="margin:0 0 4px">Nota por rodada. Meta: 80.</div>${aulGraf(notas, 80, 300, 100)}
    ${up ? `${up.fortes ? `<div style="margin-top:10px"><b style="color:#11BA98">O que está bom</b><div class="nota" style="line-height:1.5;margin-top:3px">${aulMd(up.fortes)}</div></div>` : ''}<div style="margin-top:10px"><b style="color:#E6557A">O que falta (professor, R${up.r})</b><div class="nota" style="line-height:1.5;margin-top:3px">${aulMd(up.problemas || a.ultimo_parecer)}</div></div>` : '<div class="nota" style="margin-top:10px">A professora ainda não respondeu.</div>'}
    ${P.admin && a.status === 'validacao_humana' && !atingiu ? `<textarea class="esc-ta" id="eshPar_${a.id}" placeholder="Comentário (opcional)"></textarea><div style="margin-top:6px">${bt('Pedir mais uma rodada', `eshDecide('${a.id}','revisar')`)}</div>` : ''}`;
}
function htmlEscola(){
  if (!window.REAL) return gadCaixa('Escola das IAs', `<div class="nota">Entre na sua conta para ver a escola.</div>`);
  if (!ESH.em && !ESH.carregando) setTimeout(() => carregarEscolaH(), 0);
  if (ESH.erro && !ESH.d) return gadCaixa('Escola das IAs', `<div class="nota" style="line-height:1.5">${esc(ESH.erro)}</div>`);
  if (!ESH.d) return gadCaixa('Escola das IAs', `<div class="nota">Carregando…</div>`);
  const D = ESH.d, P = D.perm || {}, M = D.minha, pend = eshPend(), npend = P.admin ? pend.length : 0;
  const abas = [['cursos', 'Cursos'], ['ias', 'IAs']]; if (P.admin) abas.push(['fila', 'Decidir']);
  if (!['cursos', 'ias', 'fila'].includes(ESH.aba) || (ESH.aba === 'fila' && !P.admin)) ESH.aba = 'cursos';
  const bar = `<div class="esc-tabs">${abas.map(a => `<button class="btn" style="min-height:32px;padding:5px 11px;font-size:11px;${ESH.aba === a[0] ? 'background:rgba(255,255,255,.92);color:#0B0C0B;border-color:transparent;font-weight:700' : ''}" onclick="eshAba('${a[0]}')">${a[1]}${a[0] === 'fila' && npend ? `<i class="esc-badge">${npend}</i>` : ''}</button>`).join('')}</div>`;
  const msg = ESH.msg ? `<div class="nota" style="margin:0 0 6px">${esc(ESH.msg)}</div>` : '';
  const ic = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0">${ICONE_CURSO[k] || ICONE_CURSO.estrela}</svg>`;
  const T = (ESH.T && ESH.T.ias) || [], A = (ESH.A && ESH.A.aulas) || [];
  const linhaIA = (ia, badge) => `<button class="esc-fila" style="background:none;border:.5px solid var(--linha)" onclick="${ESH.aba === 'fila' ? `ESH.ia='${esc(ia.personagem)}';ESH.sub='aulas';ESH.aula=null;renderBoard()` : `eshIA('${esc(ia.personagem)}')`}"><span style="display:flex;gap:10px;align-items:center">${eshAvat(ia.personagem, 36)}<span><b>${esc(eshCap(ia.personagem))}</b>${ia.dona ? ` <small style="opacity:.65">· de ${esc(ia.dona)}</small>` : ''}<br><small style="opacity:.7">${esc(ia.resumo || '')}</small></span></span>${badge ? `<i class="esc-badge" style="position:static">${badge}</i>` : '<span>›</span>'}</button>`;
  // ---------- uma IA aberta: Aulas / Cursos / Evolução (+ Instruções, só da minha)
  if (ESH.ia && ESH.aba === 'ias'){
    const ia = T.find(x => x.personagem === ESH.ia) || { personagem: ESH.ia, habilidades: [] }, minha = M && M.personagem === ia.personagem;
    const aulasIA = A.filter(a => a.personagem === ia.personagem), nome = eshCap(ia.personagem);
    const subs = [['aulas', 'Aulas'], ['cursos', 'Cursos'], ['evolucao', 'Evolução']]; if (minha) subs.push(['receita', 'Instruções']);
    if (!subs.some(s => s[0] === ESH.sub)) ESH.sub = 'aulas';
    const sbar = `<div class="esc-tabs">${subs.map(s => `<button class="btn" style="min-height:30px;padding:4px 10px;font-size:11px;${ESH.sub === s[0] ? 'background:rgba(255,255,255,.92);color:#0B0C0B;border-color:transparent;font-weight:700' : ''}" onclick="eshSub('${s[0]}')">${s[1]}</button>`).join('')}</div>`;
    const cab = `<div style="display:flex;gap:10px;align-items:center;margin:0 0 8px">${eshAvat(ia.personagem, 40)}<div><b>${esc(nome)}</b>${ia.dona ? `<br><small style="opacity:.65">de ${esc(ia.dona)}</small>` : ''}</div></div>`;
    const voltar = ['‹ Voltar', 'eshVolta()'];
    if (ESH.sub === 'aulas' && ESH.aula){
      const a = A.find(x => x.id === ESH.aula);
      return gadCaixa(esc(nome) + ' · aula', msg + (a ? eshAulaDet(a) : '<div class="nota">Aula não encontrada.</div>'), voltar);
    }
    let corpo = '';
    if (ESH.sub === 'aulas'){
      corpo = !(P.admin || P.acompanhar) ? '<div class="nota">Você não tem permissão para ver as aulas. Peça ao administrador.</div>' : aulasIA.map(a => { const ult = (a.notas || []).slice(-1)[0];
        return `<button class="esc-fila" style="background:none;border:.5px solid var(--linha)" onclick="eshAulaAbre('${a.id}')"><span><b>${esc(a.cliente || 'Sem cliente')}</b> · ${esc(eshSk(a.skill_id))}<br><small style="opacity:.7">${esc(({ em_correcao:'com a professora', em_exercicio:'aluna refazendo', validacao_humana:'aguarda decisão', validada:'lição aprovada', reprovada:'sem parecer' })[a.status] || a.status)}${a.auto ? ' · automático' : ''} · rodada ${a.rodada}/${a.max}</small></span><b style="font-size:18px;font-weight:300">${ult ? ult.nota : '—'}</b></button>`; }).join('') || '<div class="nota">Nenhuma aula de trabalho real ainda.</div>';
    } else if (ESH.sub === 'cursos'){
      corpo = ia.habilidades.filter(h => h.inscrita).map(h => `<div class="esc-it"><div class="esc-nm"><span><b>${esc(h.habilidade)}</b></span>${h.apta ? '<span class="esc-apta">Apta</span>' : `<small>${esc(h.situacao)}</small>`}</div><div class="esc-nm"><small>${h.provas} de ${ESH.T.meta_provas} provas</small><small>melhor ${h.melhor != null ? Math.round(h.melhor) : '—'}</small></div></div>`).join('') || '<div class="nota">Esta IA ainda não está matriculada em nenhum curso.</div>';
    } else if (ESH.sub === 'evolucao'){
      const hs = ia.habilidades.filter(h => h.inscrita || h.provas > 0);
      corpo = `<div class="nota" style="margin:0 0 6px">Prova = nota do professor (corte ${ESH.T.corte}). Prática = trabalho real corrigido pela equipe.</div>` + (hs.map(h => `<div class="esc-it"><div class="esc-nm"><span><b>${esc(h.habilidade)}</b></span><small>${esc(h.situacao)}</small></div>
        <div class="esc-bar" style="grid-template-columns:repeat(${ESH.T.meta_provas},1fr)">${Array.from({ length: ESH.T.meta_provas }, (_, i) => `<i class="${i < h.provas ? 'b' : ''}"></i>`).join('')}</div>
        <div class="esc-nm"><small>${h.provas} de ${ESH.T.meta_provas} provas${h.primeira != null ? ' · ' + Math.round(h.primeira) + ' → ' + Math.round(h.ultima) : ''}</small><small>prática ${h.pratica} · lições ${h.licoes_aprovadas}</small></div></div>`).join('') || '<div class="nota">Sem provas ainda.</div>');
      if (minha) corpo += `<div class="ads-sec">Marcos</div>` + ((M.marcos || []).map(m => `<div class="esc-it"><div class="esc-nm"><span>${esc(m.texto)}</span><small>${new Date(m.quando).toLocaleDateString('pt-BR')}</small></div></div>`).join('') || '<div class="nota">Os marcos aparecem quando a IA atinge um resultado.</div>');
    } else {
      const R = M.receita || {};
      corpo = `<div class="nota" style="line-height:1.5">As instruções que você dá à sua IA, somadas ao que ela já aprendeu. Valem a partir da próxima conversa.</div>
        <div class="ads-sec">Lições aprovadas</div>${(R.licoes || []).map(l => `<div class="nota" style="margin:4px 0">• ${esc(l.regra)}</div>`).join('') || '<div class="nota">Ainda nenhuma.</div>'}
        <div class="ads-sec">Suas instruções</div><textarea class="esc-ta" id="eshExtra" maxlength="2000" placeholder="Ex.: respostas curtas; sempre me mostre a opção ousada primeiro…">${esc(M.instrucao_extra || '')}</textarea>
        <div class="esc-bt"><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="eshSalvaReceita()">Salvar instruções</button></div>`;
    }
    return gadCaixa('Escola das IAs', bar + msg + cab + sbar + corpo, voltar);
  }
  // ---------- Decidir: avatar da IA com coisa a decidir > o que decidir
  if (ESH.aba === 'fila'){
    const por = {}; pend.forEach(a => { (por[a.personagem] = por[a.personagem] || []).push(a); });
    const ps = Object.keys(por);
    if (!ps.length) return gadCaixa('Escola das IAs', bar + msg + '<div class="nota" style="line-height:1.5">Nada para decidir agora.</div>');
    if (ESH.ia && por[ESH.ia]){
      if (ESH.aula){ const a = A.find(x => x.id === ESH.aula); return gadCaixa(esc(eshCap(ESH.ia)) + ' · decidir', msg + (a ? eshAulaDet(a) : ''), ['‹ Voltar', 'eshVolta()']); }
      return gadCaixa('Escola das IAs', bar + msg + `<div style="display:flex;gap:10px;align-items:center;margin:0 0 8px">${eshAvat(ESH.ia, 40)}<b>${esc(eshCap(ESH.ia))}</b></div>` + por[ESH.ia].map(a => { const ult = (a.notas || []).slice(-1)[0], n = ult ? ult.nota : null;
        return `<div class="esc-it"><button class="esc-fila" style="margin:0;background:none;border:.5px solid var(--linha)" onclick="eshAulaAbre('${a.id}')"><span><b>${esc(a.cliente || 'Sem cliente')}</b> · ${esc(eshSk(a.skill_id))}<br><small style="opacity:.75">${n != null && n >= 80 ? 'Decidir: aprovar a lição (nota ' + n + ')' : 'Decidir: abaixo da meta (' + (n != null ? n : '—') + '); mais uma rodada ou seguir no auto'}</small></span><b style="font-size:18px;font-weight:300">${n != null ? n : '—'}</b></button>${n == null || n < 80 ? `<div class="esc-bt" style="margin-top:4px"><button class="btn" style="min-height:30px;padding:4px 10px;font-size:11px" onclick="eshAuto('${a.id}',true)">Seguir aula no auto</button></div>` : ''}</div>`; }).join(''), ['‹ Voltar', 'ESH.ia=null;ESH.aula=null;renderBoard()']);
    }
    ESH.ia = null;
    return gadCaixa('Escola das IAs', bar + msg + ps.map(p => linhaIA({ personagem: p, resumo: por[p].length + ' para decidir' }, por[p].length)).join(''));
  }
  // ---------- IAs matriculadas (todas as que estão estudando)
  if (ESH.aba === 'ias'){
    const est = T.map(ia => { const hs = ia.habilidades.filter(h => h.inscrita || h.provas > 0); return { ...ia, hs, resumo: hs.length ? hs.length + ' curso(s) · ' + ia.provas_total + ' provas' + (ia.boa_em.length ? ' · boa em ' + ia.boa_em.slice(0, 2).join(', ') : '') : '' }; }).filter(ia => ia.hs.length);
    return gadCaixa('Escola das IAs', bar + msg + (est.map(ia => linhaIA(ia, 0)).join('') || '<div class="nota" style="line-height:1.5">Nenhuma IA estudando ainda. Matricule em “Cursos”.</div>'));
  }
  // ---------- Cursos: só os liberados
  const fam = {}; (D.cursos || []).filter(c => c.status === 'ativo').forEach(c => { (fam[c.familia] = fam[c.familia] || []).push(c); });
  const minhaSk = new Set(((M && M.formacoes) || []).map(f => f.skill_id));
  const corpo = Object.entries(fam).map(([f, cs]) => `<div class="ads-sec">${esc(f)}</div>` + cs.map(c => {
    const aberto = ESH.aberto === c.slug, crit = (c.criterios || []).map(x => `${esc(x.criterio)} (${x.peso})`).join(' · ');
    const sks = (c.skill_ids || []).filter(k => (D.habilidades || []).some(h => h.skill_id === k)), nm = k => ((D.habilidades || []).find(h => h.skill_id === k) || {}).nome || k;
    return `<div class="esc-it"><button class="esc-fila" style="margin:0;background:none;padding:0;border:0" onclick="eshAbre('${esc(c.slug)}')"><span style="display:flex;gap:10px;align-items:center">${ic(c.icone)}<span><b>${esc(c.titulo || c.nome)}</b><br><small style="opacity:.7">${esc(c.nome)}${(c.professoras || []).length ? ' · aula com ' + esc(c.professoras.join(', ')) : ' · aguardando professora'}${c.personagem ? ' · aluna: ' + esc(eshCap(c.personagem)) : ''}</small></span></span><span class="esc-apta">${c.alunos || 0} aluna(s)</span></button>
      ${aberto ? `<div class="nota" style="line-height:1.5;margin-top:8px">${c.descricao ? esc(c.descricao) + '<br><br>' : ''}<b>O que a IA treina:</b> ${esc(c.exercicio || '—')}<br><br>${c.evidencia ? '<b>Como se vê que aprendeu:</b> ' + esc(c.evidencia) + '<br><br>' : ''}${crit ? '<b>Critérios (peso):</b> ' + crit + '<br><br>' : ''}${sks.length ? (P.matricular ? sks.map(k => minhaSk.has(k) ? `<small>✓ ${esc(nm(k))} — já matriculada</small><br>` : `<button class="btn" style="min-height:34px;padding:6px 12px;font-size:11.5px;margin:2px 4px 2px 0" onclick="eshMatricula('${esc(k)}')">Matricular minha IA · ${esc(nm(k))}</button>`).join('') : '<small>Para matricular a sua IA, peça a liberação ao administrador.</small>') : ''}</div>` : ''}</div>`; }).join('')).join('');
  return gadCaixa('Escola das IAs', bar + msg + eshNovidade(D) + (corpo || '<div class="nota">Nenhum curso liberado ainda.</div>'));
}
async function banFala(dados){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-banco.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
  return j;
}
function banAba(a){ BAN.aba = a; BAN.msg = ''; if (a === 'biblioteca') banLista(); else renderBoard(); }
function banTipo(t){ BAN.tipo = t; renderBoard(); }
async function banBusca(){
  BAN.q = (($('#banQ') || {}).value || '').trim(); if (!BAN.q){ BAN.msg = 'Escreva o que procurar.'; renderBoard(); return; }
  BAN.busy = true; BAN.msg = 'Buscando…'; renderBoard();
  try { const r = await banFala({ acao:'buscar', q:BAN.q, tipo:BAN.tipo }); BAN.res = r.itens || []; BAN.erros = r.erros || []; BAN.fontes = r.fontes;
    BAN.msg = BAN.res.length ? '' : (Object.values(r.fontes || {}).some(Boolean) ? 'Nada encontrado.' : 'Nenhuma fonte ligada: falta cadastrar as chaves no servidor.'); }
  catch(e){ BAN.msg = e.message; }
  BAN.busy = false; renderBoard();
}
async function banSalva(i){
  const it = BAN.res[i]; if (!it) return; const cli = (($('#banCli') || {}).value || '').trim();
  try { await banFala({ acao:'salvar', item:{ ...it, cliente:cli } }); BAN.msg = 'Guardado na biblioteca com a licença registrada.'; } catch(e){ BAN.msg = e.message; }
  renderBoard();
}
async function banLista(){
  BAN.libQ = (($('#banLQ') || {}).value ?? BAN.libQ); BAN.msg = 'Carregando…'; renderBoard();
  try { const r = await banFala({ acao:'listar', q:BAN.libQ }); BAN.lib = r.itens || []; BAN.msg = BAN.lib.length ? '' : 'Biblioteca vazia.'; } catch(e){ BAN.msg = e.message; }
  renderBoard();
}
async function banUso(id){
  const cli = (prompt && window.prompt ? window.prompt('Para qual cliente? (registro de uso da licença)') : '') || ''; if (!cli.trim()) return;
  const proj = window.prompt('Projeto / peça (opcional)') || '';
  try { await banFala({ acao:'uso', item_id:id, cliente:cli, projeto:proj }); BAN.msg = 'Uso registrado.'; await banLista(); } catch(e){ BAN.msg = e.message; renderBoard(); }
}
function htmlBanco(){
  if (!window.REAL) return gadCaixa('Banco de mídia', `<div class="nota">Entre na sua conta.</div>`);
  if (!perfil || !['admin', 'team'].includes(perfil.role)) return gadCaixa('Banco de mídia', `<div class="nota">Disponível para a equipe.</div>`);
  const abas = [['buscar', 'Buscar'], ['biblioteca', 'Biblioteca']];
  const bar = `<div class="esc-bt" style="margin:0 0 8px">${abas.map(a => `<button class="btn" style="min-height:32px;padding:5px 11px;font-size:11px;${BAN.aba === a[0] ? 'background:rgba(255,255,255,.92);color:#0B0C0B;border-color:transparent;font-weight:700' : ''}" onclick="banAba('${a[0]}')">${a[1]}</button>`).join('')}</div>`;
  const msg = BAN.msg ? `<div class="nota" style="margin:0 0 6px">${esc(BAN.msg)}</div>` : '';
  if (BAN.aba === 'biblioteca'){
    const lista = BAN.lib.map(x => { const usos = x.pd_biblioteca_usos || [];
      return `<div class="esc-it"><div class="esc-nm"><span><b>${esc(x.titulo || x.ext_id)}</b> <small>· ${esc(x.fonte)} · ${esc(x.tipo)}</small></span><small>${esc(x.autor)}</small></div>
        ${x.thumb_url ? `<img class="esc-img" src="${esc(x.thumb_url)}" alt="" loading="lazy">` : ''}
        <div class="nota" style="line-height:1.4">${esc(x.licenca)}${x.atribuicao ? ' · creditar: ' + esc(x.atribuicao) : ''}</div>
        <div class="nota" style="line-height:1.4">${usos.length ? 'Usado em: ' + usos.map(u => esc(u.cliente) + (u.projeto ? ' / ' + esc(u.projeto) : '')).join(' · ') : 'Ainda sem uso registrado.'}</div>
        <div class="esc-bt"><button class="btn" style="min-height:32px;padding:5px 11px;font-size:11px" onclick="banUso('${x.id}')">Registrar uso</button>${x.pagina_url ? `<a class="btn" style="min-height:32px;padding:5px 11px;font-size:11px" href="${esc(x.pagina_url)}" target="_blank" rel="noopener">Página de origem ↗</a>` : ''}</div></div>`; }).join('');
    return gadCaixa('Biblioteca da PD', bar + `<div class="esc-bt" style="margin:0 0 8px"><input id="banLQ" class="esc-ta" style="min-height:0;height:36px" placeholder="Buscar na biblioteca (título, autor, cliente)" value="${esc(BAN.libQ)}" onkeydown="if(event.key==='Enter')banLista()"></div>` + msg + lista);
  }
  const grade = BAN.res.map((x, i) => `<div style="position:relative">${x.thumb_url ? `<img src="${esc(x.thumb_url)}" alt="" loading="lazy" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block">` : ''}<div class="nota" style="font-size:10.5px;margin:3px 0">${esc(x.fonte)}${x.tipo === 'video' ? ' · vídeo' : ''} · ${esc(x.autor)}</div><button class="btn" style="min-height:30px;padding:4px 10px;font-size:10.5px" onclick="banSalva(${i})">Guardar</button></div>`).join('');
  return gadCaixa('Banco de mídia', bar + `<div class="esc-bt" style="margin:0 0 6px"><input id="banQ" class="esc-ta" style="min-height:0;height:36px;flex:1" placeholder="O que você procura? (ex.: família na sala de estar)" value="${esc(BAN.q)}" onkeydown="if(event.key==='Enter')banBusca()"><button class="btn" style="min-height:36px;padding:6px 12px;font-size:11.5px" onclick="banBusca()">Buscar</button></div>
    <div class="esc-bt" style="margin:0 0 6px"><button class="btn" style="min-height:30px;padding:4px 10px;font-size:11px;${BAN.tipo === 'foto' ? 'font-weight:700;background:rgba(255,255,255,.92);color:#0B0C0B' : ''}" onclick="banTipo('foto')">Fotos</button><button class="btn" style="min-height:30px;padding:4px 10px;font-size:11px;${BAN.tipo === 'video' ? 'font-weight:700;background:rgba(255,255,255,.92);color:#0B0C0B' : ''}" onclick="banTipo('video')">Vídeos</button><input id="banCli" class="esc-ta" style="min-height:0;height:30px;flex:1;font-size:11px" placeholder="Cliente (opcional, ao guardar)"></div>` + msg +
    (BAN.erros.length ? `<div class="nota" style="margin:0 0 6px">${BAN.erros.map(esc).join(' · ')}</div>` : '') +
    `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px">${grade}</div>` +
    `<div class="nota" style="margin-top:8px;line-height:1.4">Fontes: Pexels, Unsplash e Pixabay (licença de uso comercial). Itens do Envato entram pela Biblioteca, com o registro da licença.</div>`);
}
async function ofiFala(dados){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-oficina.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('servidor respondeu ' + r.status));
  return j;
}
async function ofiCarrega(){ OFI.busy = true; renderBoard(); try { OFI.d = await ofiFala({ acao:'inicio' }); OFI.msg = ''; } catch(e){ OFI.msg = e.message; } OFI.busy = false; renderBoard(); ofiPautas(); try { pintarBolinhas(); } catch(e){} }
async function ofiPautas(){ try { const { data:{ session } } = await sbR.auth.getSession(); const r = await fetch('/pd-estudio-ia.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'pauta_listar' }) }); const j = await r.json().catch(() => ({})); OFI.pautas = r.ok ? (j.pautas || j.itens || []) : []; } catch(e){ OFI.pautas = []; } renderBoard(); try { pintarBolinhas(); } catch(e){} }
function htmlPautas(){ const ps = (OFI.pautas || []).filter(p => !['produzida', 'aprovada'].includes(p.status)); if (!OFI.pautas) return ''; if (!ps.length) return '';
  const fam = { social:'social', papelaria:'papelaria', apresentacao:'apresentação', book:'book' };
  return `<div class="esc-it"><div class="nota" style="margin-bottom:4px"><b>Lotes em andamento</b> · derivações ainda não fechadas</div>` + ps.slice(0, 10).map(p => `<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-top:.5px solid var(--sep);font-size:12px"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(p.nome || 'Lote')}</b> <small class="nota">· ${esc(p.clients?.name || '')} · ${esc(fam[p.familia] || p.familia || '')}${p.rodada ? ' · rodada ' + p.rodada : ''}</small></span><small class="nota" style="white-space:nowrap">${esc(PA_ST[p.status] || p.status || '')}</small><button class="btn" style="min-height:30px;width:30px;padding:0;display:inline-grid;place-items:center" title="Abrir no Estúdio" onclick="marcarVisto('estudio','${p.id}:${p.status}:${p.rodada || 0}');abrirEstudio('peca=${p.principal_id}&pauta=${p.id}')">${ofiIco('<path d="M5 12h14M13 6l6 6-6 6"/>', 14)}</button><button class="btn" style="min-height:30px;width:30px;padding:0;display:inline-grid;place-items:center" title="Apagar o lote" onclick="estApagar('${p.id}')">${ofiIco('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 14)}</button></div>`).join('') + `</div>`; }
function ofiAba(a){ OFI.aba = a; OFI.msg = ''; OFI.ver = null; renderBoard(); }
async function ofiPedir(){
  const cli = (($('#ofiCli') || {}).value || ''); const pedido = (($('#ofiPed') || {}).value || '').trim();
  if (!cli){ OFI.msg = 'Escolha o cliente.'; renderBoard(); return; } if (!pedido && !OFI.avancado){ OFI.msg = 'Escreva o que fazer.'; renderBoard(); return; }
  let entrada = { pedido }; const raw = (($('#ofiEnt') || {}).value || '').trim();
  if (OFI.avancado && raw){ try { entrada = Object.assign(JSON.parse(raw), { pedido }); } catch(e){ OFI.msg = 'A entrada avançada precisa ser JSON válido.'; renderBoard(); return; } }
  const d = { acao:'pedir', modulo:OFI.mod, titulo: pedido.slice(0, 80) || OFI.mod, entrada, client_id:cli, ok_agora: OFI.avancado };
  try { const r = await ofiFala(d); OFI.msg = r.trabalho.status === 'aguardando_ok' ? 'Pedido registrado. A IA monta a receita e você dá o OK na fila.' : ('Na fila. Oficina ' + (r.acordou === 'agora' ? 'acordada agora.' : (r.acordou === 'relogio' ? 'roda no relógio (até 30 min).' : 'não acordou: ' + r.acordou))); OFI.aba = 'fila'; await ofiCarrega(); }
  catch(e){ OFI.msg = e.message; renderBoard(); }
}
async function ofiOcultar(id, lote){ if (!await perguntar('Tirar da lista da home?\nContinua na lista completa (ícone de lista).', { ok:'Tirar' })) return; try { await ofiFala({ acao:'ocultar', id, lote_id:lote }); await ofiCarrega(); } catch(e){ OFI.msg = e.message; renderBoard(); } }
function ofiTodas(){ const D = OFI.d; if (!D) return; try { D.trabalhos.forEach(t => marcarVisto('oficina', t.id + ':' + t.status)); } catch(e){}
  const u = f => [...new Set(D.trabalhos.map(f).filter(Boolean))].sort();
  const sel = (id, rotulo, ops, nomes) => `<select onchange="fO.${id}=this.value;ofiPintar()"><option value="">${rotulo}</option>${ops.map(o => `<option value="${esc(o)}"${fO[id] === o ? ' selected' : ''}>${esc(nomes ? (nomes[o] || o) : o)}</option>`).join('')}</select>`;
  const tipos = {}; OFI_ENTREGA.forEach(e => tipos[e[0]] = e[1]);
  abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Todas as saídas</h3>${D.admin ? `<button class="acao-cab" style="color:var(--branco)" title="Módulos e conectores (admin)" onclick="fecharJanela();setTimeout(ofiAdminJanela,350)">⚙</button>` : ''}<button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button></div>
    <div class="f-bar">${sel('cli', 'cliente: todos', u(t => t.clients?.name || 'SD'))}${sel('st', 'etapa: todas', u(t => t.status), OFI_ST)}${sel('tipo', 'tipo: todos', u(t => t.modulo), tipos)}<input placeholder="buscar…" value="${esc(fO.q || '')}" oninput="fO.q=this.value;ofiPintar()"></div>
    <div class="nota" id="oTot" style="margin:0 0 8px"></div>
    <div style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none" id="oLista"></div></div>`, true);
  ofiPintar(); }
function ofiPintar(){ const L = $('#oLista'); if (!L || !OFI.d) return; const q = (fO.q || '').toLowerCase(); const tipos = {}; OFI_ENTREGA.forEach(e => tipos[e[0]] = e[1]);
  const fil = OFI.d.trabalhos.filter(t => (!fO.cli || (t.clients?.name || 'SD') === fO.cli) && (!fO.st || t.status === fO.st) && (!fO.tipo || t.modulo === fO.tipo) && (!q || ((t.titulo || '') + ' ' + (t.clients?.name || '') + ' ' + (t.lote?.nome || '')).toLowerCase().includes(q)));
  const tot = $('#oTot'); if (tot) tot.textContent = fil.length + ' de ' + OFI.d.trabalhos.length + ' · ∅ = tirada da home · a lixeira apaga de vez (os arquivos no Drive ficam)';
  const fmt = t => { const d = new Date(t.fim_em || t.inicio_em || t.criado_em); return d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }); };
  const ico = (mod, cor) => `<span style="color:${cor};flex-shrink:0;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;border:1.5px solid ${cor}">${ofiIco((OFI_ENTREGA.find(e => e[0] === mod) || [])[2] || '<circle cx="12" cy="12" r="8"/>', 16)}</span>`;
  const bt = 'class="btn" style="min-height:34px;width:34px;padding:0;display:inline-grid;place-items:center"';
  const linha = (t, sub) => { const arqs = (t.saida && t.saida.arquivos) || []; const pasta = arqs[0] && arqs[0].drive_pasta; const link = arqs[0] && (arqs[0].drive_url || arqs[0].url); const cor = OFI_COR[t.status] || 'inherit';
    return `<div class="t-linha" style="${sub ? 'margin-left:30px;width:calc(100% - 30px);min-height:48px;padding:6px 12px' : ''}">${ico(t.modulo, cor)}<span class="t-data">${fmt(t)}</span><span class="t-clichip">${esc(t.clients?.name || 'SD')}</span>
      <div class="t-main"><span class="nome" style="flex:none">${esc(t.titulo || t.modulo)}${t.oculto ? ' <small style="opacity:.6">∅</small>' : ''}</span><small>${esc(tipos[t.modulo] || t.modulo)} · <span style="color:${cor}">${esc(OFI_ST[t.status] || t.status)}</span>${t.status === 'erro' && t.erro ? ' · ' + esc(String(t.erro).slice(0, 70)) : ''}</small></div>
      <span style="display:flex;gap:4px;flex-shrink:0">${pasta ? `<button ${bt} title="Pasta com os arquivos" onclick="window.open('${esc(pasta)}','_blank')">${ofiIco('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', 15)}</button>` : (link ? `<button ${bt} title="Abrir o arquivo" onclick="window.open('${esc(link)}','_blank')">${ofiIco('<path d="M14 4h6v6M20 4l-9 9M5 8v11h11"/>', 15)}</button>` : '')}${t.status === 'aguardando_ok' ? `<button ${bt} title="Dar OK" onclick="ofiAcao('ok','${t.id}').then(ofiTodas)">${ofiIco('<path d="m5 13 4 4L19 7"/>', 15)}</button>` : ''}${['fila', 'aguardando_ok'].includes(t.status) ? `<button ${bt} title="Cancelar" onclick="ofiAcao('cancelar','${t.id}').then(ofiTodas)">${ofiIco('<path d="M6 6l12 12M18 6 6 18"/>', 15)}</button>` : ''}<button ${bt} title="Ficha técnica" onclick="fecharJanela();ofiVer('${t.id}')">${ofiIco('<path d="M6 3h9l5 5v13H6z"/><path d="M15 3v5h5M9 12h6M9 16h6"/>', 15)}</button>${['erro', 'cancelado', 'pronto'].includes(t.status) ? `<button ${bt} title="Apagar de vez" onclick="perguntar('Apagar de vez?\nOs arquivos no Drive ficam.',{ok:'Apagar'}).then(ok=>{if(ok)ofiAcao('apagar','${t.id}').then(ofiTodas)})">${ofiIco('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 15)}</button>` : ''}</span></div>`; };
  const lotes = {}; const ordem = []; fil.forEach(t => { const l = t.lote && t.lote.id; if (!l){ ordem.push(linha(t)); return; } if (!lotes[l]){ lotes[l] = fil.filter(x => x.lote && x.lote.id === l); const its = lotes[l]; const prontos = its.filter(x => x.status === 'pronto').length, erros = its.filter(x => x.status === 'erro').length, rod = its.filter(x => ['fila', 'rodando'].includes(x.status)).length; const st = rod ? 'rodando' : erros ? 'erro' : prontos === its.length ? 'pronto' : 'fila'; const cor = OFI_COR[st]; const pasta = its.map(x => ((x.saida && x.saida.arquivos) || [])[0]).find(a => a && a.drive_pasta);
    ordem.push(`<div class="t-linha"><span style="color:${cor};flex-shrink:0;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;border:1.5px solid ${cor}">${ofiIco('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 20V9"/>', 16)}</span><span class="t-data">${fmt(its[0])}</span><span class="t-clichip">${esc(its[0].clients?.name || 'SD')}</span><div class="t-main"><span class="nome" style="flex:none">Lote · ${esc(t.lote.nome || '')}</span><small>${its.length} peças · <span style="color:${cor}">${prontos}/${its.length} prontas${erros ? ' · ' + erros + ' com erro' : ''}${rod ? ' · ' + rod + ' em produção' : ''}</span></small></div><span style="display:flex;gap:4px;flex-shrink:0">${pasta ? `<button ${bt} title="Pasta do lote (todos os arquivos)" onclick="window.open('${esc(pasta.drive_pasta)}','_blank')">${ofiIco('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', 15)}</button>` : ''}</span></div>` + its.map(x => linha(x, true)).join('')); } });
  L.innerHTML = ordem.join('') || '<div class="nota">Nada com esse filtro.</div>'; }
async function ofiAcao(acao, id){ try { await ofiFala({ acao, id }); await ofiCarrega(); } catch(e){ OFI.msg = e.message; renderBoard(); } }
function ofiVisto(id, lote){ try { (OFI.d.trabalhos || []).forEach(t => { if (t.id === id || (lote && t.lote && t.lote.id === lote)) marcarVisto('oficina', t.id + ':' + t.status); }); } catch(e){} }
async function ofiVer(id){ ofiVisto(id); try { OFI.ver = await ofiFala({ acao:'ver', id }); } catch(e){ OFI.msg = e.message; } renderBoard(); }
async function ofiLigar(slug, campo, valor){ try { await ofiFala({ acao:'modulo_ligar', slug, [campo]:valor }); await ofiCarrega(); } catch(e){ OFI.msg = e.message; renderBoard(); } }
function ofiEditar(slug){ OFI.edit = slug ? (OFI.d.modulos.find(m => m.slug === slug) || null) : { slug:'', nome:'', tipo:'pipeline', onde:'oficina', descricao:'', ficha:'', config:{} }; renderBoard(); }
async function ofiSalvaModulo(){
  const g = id => (($('#' + id) || {}).value || '').trim(); let config = {};
  try { config = JSON.parse(g('omCfg') || '{}'); } catch(e){ OFI.msg = 'A config precisa ser JSON válido.'; renderBoard(); return; }
  try { const r = await ofiFala({ acao:'modulo_salvar', slug:g('omSlug'), nome:g('omNome'), tipo:g('omTipo'), onde:g('omOnde'), descricao:g('omDesc'), ficha:g('omFicha'), config });
    OFI.msg = r.novo ? 'Módulo criado: nasce desligado e em quarentena (só você vê até liberar).' : 'Módulo salvo.'; OFI.edit = null; await ofiCarrega(); }
  catch(e){ OFI.msg = e.message; renderBoard(); }
}
function ofiIco(d, s=16){ return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; }
async function ofiFontes(){ try { const { data:{ session } } = await sbR.auth.getSession(); const r = await fetch('/pd-estudio.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'fontes' }) }); OFI.fontes = (await r.json()).fontes || {}; } catch(e){ OFI.fontes = {}; } renderBoard(); }
function ofiLinhas(trabs, opts){ opts = opts || {}; const ib = 'class="btn" style="min-height:34px;width:34px;padding:0;display:inline-grid;place-items:center"'; const corSt = OFI_COR;
  const dur = t => { const a = t.inicio_em || t.criado_em; if (!a) return ''; const s = Math.max(0, Math.round(((t.fim_em ? new Date(t.fim_em) : new Date()) - new Date(a)) / 1000)); return s < 60 ? s + 's' : Math.floor(s / 60) + 'min' + (s % 60 ? ' ' + (s % 60) + 's' : ''); };
  const quando = t => { const d = new Date(t.fim_em || t.inicio_em || t.criado_em); return d.toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }); };
  // lotes do Estúdio: as peças de um mesmo lote viram uma linha só (pasta do lote no Drive), com as peças abertas por clique
  OFI.abertos = OFI.abertos || {};
  const lotes = {}; const soltos = []; trabs.forEach(t => { const l = t.lote && t.lote.id ? t.lote : null; if (l){ (lotes[l.id] = lotes[l.id] || { lote:l, itens:[] }).itens.push(t); } else soltos.push(t); });
  const linhaLote = g => { const its = g.itens; const prontos = its.filter(t => t.status === 'pronto').length, erros = its.filter(t => t.status === 'erro').length, rod = its.filter(t => ['fila', 'rodando'].includes(t.status)).length;
    const st = rod ? 'rodando' : erros ? 'erro' : prontos === its.length ? 'pronto' : 'fila'; const cor = corSt[st]; const pasta = its.map(t => ((t.saida && t.saida.arquivos) || [])[0]).find(a => a && a.drive_pasta); const ab = !!OFI.abertos[g.lote.id];
    return `<div class="esc-it" style="display:flex;align-items:center;gap:10px"><span style="color:${cor};flex-shrink:0;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;border:1.5px solid ${cor}">${ofiIco('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 20V9"/>', 16)}</span>
      <div style="flex:1;min-width:0"><div style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>Lote · ${esc(g.lote.nome || '')}</b></div><div class="nota" style="font-size:11px">${its.length} peça${its.length > 1 ? 's' : ''} · ${esc(its[0].clients?.name || '')} · ${quando(its[0])} · <span style="color:${cor};font-weight:600">${prontos}/${its.length} prontas${erros ? ' · ' + erros + ' com erro' : ''}${rod ? ' · ' + rod + ' em produção' : ''}</span></div></div>
      <div class="esc-bt" style="margin:0;flex-shrink:0">${pasta ? `<button ${ib} title="Abrir a pasta do lote no Drive (todos os arquivos finais)" onclick="ofiVisto('','${g.lote.id}');window.open('${esc(pasta.drive_pasta)}','_blank')">${ofiIco('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', 15)}</button>` : ''}${opts.todos ? '' : `<button ${ib} title="Tirar o lote da lista da home" onclick="ofiOcultar('','${g.lote.id}')">${ofiIco('<path d="M6 6l12 12M18 6 6 18"/>', 15)}</button>`}</div></div>`; };
  const linha = t => { const arqs = (t.saida && t.saida.arquivos) || []; const link = arqs[0] && (arqs[0].drive_url || arqs[0].url); const ent = OFI_ENTREGA.find(e => e[0] === t.modulo); const cor = corSt[t.status] || 'inherit';
    return `<div class="esc-it" style="display:flex;align-items:center;gap:10px"><span style="color:${cor};flex-shrink:0;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;border:1.5px solid ${cor}">${ofiIco(ent ? ent[2] : '<circle cx="12" cy="12" r="8"/>', 16)}</span>
      <div style="flex:1;min-width:0"><div style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(t.titulo || t.modulo)}</b>${t.oculto && opts.todos ? ' <small class="nota">∅</small>' : ''}</div><div class="nota" style="font-size:11px">${esc(ent ? ent[1] : t.modulo)} · ${esc(t.clients?.name || 'sem cliente')} · ${quando(t)} · <span style="color:${cor};font-weight:600">${esc(OFI_ST[t.status] || t.status)}${['rodando', 'fila'].includes(t.status) ? ' · ' + dur(t) : ''}</span>${t.status === 'erro' && t.erro ? ' · ' + esc(String(t.erro).slice(0, 60)) : ''}</div></div>
      <div class="esc-bt" style="margin:0;flex-shrink:0">${arqs[0] && arqs[0].drive_pasta ? `<button ${ib} title="Abrir a pasta com os arquivos produzidos" onclick="ofiVisto('${t.id}');window.open('${esc(arqs[0].drive_pasta)}','_blank')">${ofiIco('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', 15)}</button>` : (link ? `<button ${ib} title="Abrir o arquivo" onclick="window.open('${esc(link)}','_blank')">${ofiIco('<path d="M14 4h6v6M20 4l-9 9M5 8v11h11"/>', 15)}</button>` : '')}${t.status === 'aguardando_ok' ? `<button ${ib} title="Dar OK" onclick="ofiAcao('ok','${t.id}')">${ofiIco('<path d="m5 13 4 4L19 7"/>', 15)}</button>` : ''}${['fila', 'aguardando_ok'].includes(t.status) ? `<button ${ib} title="Cancelar" onclick="ofiAcao('cancelar','${t.id}')">${ofiIco('<path d="M6 6l12 12M18 6 6 18"/>', 15)}</button>` : ''}<button ${ib} title="Ficha técnica" onclick="ofiVer('${t.id}')">${ofiIco('<path d="M6 3h9l5 5v13H6z"/><path d="M15 3v5h5M9 12h6M9 16h6"/>', 15)}</button>${opts.todos ? (['erro', 'cancelado', 'pronto'].includes(t.status) ? `<button ${ib} title="Apagar de vez (o arquivo no Drive fica)" onclick="ofiAcao('apagar','${t.id}')">${ofiIco('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 15)}</button>` : '') : `<button ${ib} title="Tirar da lista da home" onclick="ofiOcultar('${t.id}','')">${ofiIco('<path d="M6 6l12 12M18 6 6 18"/>', 15)}</button>`}</div></div>`; };
  const ordem = []; const vistos = {}; trabs.forEach(t => { const l = t.lote && t.lote.id; if (l){ if (!vistos[l]){ vistos[l] = 1; ordem.push(linhaLote(lotes[l])); } } else ordem.push(linha(t)); });
  return ordem; }
function ofiAdminHtml(){ const D = OFI.d; if (!D || !D.admin) return '<div class="nota">Só admin.</div>'; const ib = 'class="btn" style="min-height:34px;width:34px;padding:0;display:inline-grid;place-items:center"'; const bt = 'class="btn" style="min-height:32px;padding:5px 11px;font-size:11px"'; let admin = '';
    if (!OFI.fontes) ofiFontes();
    const F = OFI.fontes || {}; const conect = [['drive', 'Google Drive (ponte)'], ['pexels', 'Pexels'], ['unsplash', 'Unsplash'], ['pixabay', 'Pixabay'], ['github', 'GitHub (oficina)']];
    const estado = k => k === 'github' ? D.cfg.acorda_github : F[k];
    admin = `<div class="esc-it"><div class="nota" style="margin-bottom:6px"><b>Conectores de mídia e serviços</b></div>${conect.map(([k, n]) => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0"><span>${n}</span><span style="color:${estado(k) ? 'var(--verde,#1f8a55)' : 'var(--rosa,#c63d32)'}">${OFI.fontes || k === 'github' ? (estado(k) ? 'ligado' : 'sem chave') : '…'}</span></div>`).join('')}<div class="nota" style="margin-top:4px">Chaves ficam no sd-config.php do servidor: SD_PEXELS_KEY · SD_UNSPLASH_KEY · SD_PIXABAY_KEY · SD_GITHUB_TOKEN.</div></div>
      <div class="esc-it"><div class="nota" style="margin-bottom:6px"><b>Módulos da PD</b> · ligado/desligado, poder e quem vê</div>${D.modulos.map(m => `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:5px 0;border-top:.5px solid var(--sep)"><button ${ib} title="${m.ativo ? 'Desligar' : 'Ligar'}" style="${m.ativo ? on : ''};min-height:30px;width:30px;padding:0;display:inline-grid;place-items:center" onclick="ofiLigar('${m.slug}','ativo',${!m.ativo})">${ofiIco('<path d="M12 3v9"/><path d="M6.5 7a7.5 7.5 0 1 0 11 0"/>', 14)}</button><span style="font-size:12px;flex:1;min-width:120px">${esc(m.nome)}${m.quarentena ? ' <small class="nota">· quarentena</small>' : ''}</span>
        <select class="esc-ta" style="min-height:0;height:30px;width:auto;font-size:11px" onchange="ofiLigar('${m.slug}','poder',this.value)">${Object.entries(OFI_PODER).map(([k, v]) => `<option value="${k}" ${k === m.poder ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <input class="esc-ta" style="min-height:0;height:30px;width:110px;font-size:11px" value="${esc((m.visivel || []).join(', '))}" title="quem vê: admin, team, client" onchange="ofiLigar('${m.slug}','visivel',this.value.split(','))">
        <button ${ib} title="Quarentena" style="min-height:30px;width:30px;padding:0;display:inline-grid;place-items:center" onclick="ofiLigar('${m.slug}','quarentena',${!m.quarentena})">${ofiIco('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.5 17.5A2 2 0 0 0 4.2 20.5h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>', 14)}</button><button ${ib} title="Editar ficha" style="min-height:30px;width:30px;padding:0;display:inline-grid;place-items:center" onclick="ofiEditar('${m.slug}')">${ofiIco('<path d="M4 20h4l10-10-4-4L4 16z"/><path d="m12.5 7.5 4 4"/>', 14)}</button></div>`).join('')}
      <div class="esc-bt"><button ${bt} onclick="ofiEditar(null)">Novo módulo</button></div></div>`;
    if (OFI.edit){ const e = OFI.edit; const sel = (id, ops, v) => `<select id="${id}" class="esc-ta" style="min-height:0;height:36px;flex:1">${ops.map(o => `<option value="${o[0]}" ${o[0] === v ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
      admin = `<div class="esc-it"><div class="nota" style="margin-bottom:6px"><b>${e.criado_em ? 'Editar módulo' : 'Novo módulo'}</b></div><div class="esc-bt" style="margin:0 0 6px"><input id="omSlug" class="esc-ta" style="min-height:0;height:36px;flex:1" placeholder="identificador (ex.: editor_post)" value="${esc(e.slug)}" ${e.criado_em ? 'readonly' : ''}><input id="omNome" class="esc-ta" style="min-height:0;height:36px;flex:2" placeholder="Nome" value="${esc(e.nome)}"></div>
        <div class="esc-bt" style="margin:0 0 6px">${sel('omTipo', [['editor', 'editor'], ['pipeline', 'pipeline (gera arquivo)'], ['integracao', 'integração'], ['conhecimento', 'conhecimento'], ['agente', 'agente']], e.tipo)}${sel('omOnde', [['oficina', 'roda na oficina'], ['servidor', 'roda no servidor'], ['navegador', 'roda no navegador'], ['externo', 'serviço externo']], e.onde)}</div>
        <textarea id="omDesc" class="esc-ta" style="min-height:54px;margin-bottom:6px" placeholder="O que faz (uma ou duas linhas)">${esc(e.descricao)}</textarea>
        <textarea id="omFicha" class="esc-ta" style="min-height:120px;margin-bottom:6px" placeholder="Ficha: como usar, regras, o que precisa de entrada, o que devolve. A IA de Catum lê isto.">${esc(e.ficha)}</textarea>
        <textarea id="omCfg" class="esc-ta" style="min-height:54px;font-family:ui-monospace,monospace;font-size:11px" placeholder='Config (JSON, sem chaves/senhas)'>${esc(JSON.stringify(e.config || {}, null, 1))}</textarea>
        <div class="esc-bt faixa-fixa"><button ${bt} onclick="ofiSalvaModulo()">Salvar</button><button ${bt} onclick="OFI.edit=null;renderBoard()">Cancelar</button></div></div>`; }
  return admin; }
function ofiAdminJanela(){ OFI.adminAberto = true; abrirJanela(`<div class="caixa invertida" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px"><div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Módulos e conectores</h3><button class="acao-cab" style="color:var(--branco)" onclick="OFI.adminAberto=false;fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button></div><div id="oAdmin" style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none">${ofiAdminHtml()}</div></div>`, true); }
async function carregarSaudeGad(){
  if (SAU.carregando || !window.REAL || !sbR) return; SAU.carregando = true;
  try {
    const r = await Promise.race([sbR.rpc('pd_saude'), new Promise(ok => setTimeout(() => ok({ error:{ message:'o banco não respondeu em 15 s' } }), 15000))]);
    if (r.error) { SAU.erro = r.error.message || 'erro'; SAU.d = null; } else { SAU.d = r.data || {}; SAU.erro = ''; }
    try { const e = await sbR.from('pd_erros').select('id', { count:'exact', head:true }).gte('quando', new Date(Date.now() - 864e5).toISOString()); SAU.erros = e.error ? null : (e.count || 0); } catch(e){ SAU.erros = null; }
  } catch(e){ SAU.erro = String(e && e.message || e); }
  SAU.carregando = false; SAU.em = Date.now(); try { renderBoard(); } catch(e){}
}
function htmlSaudeGad(){
  if (!window.REAL) return gadCaixa('Saúde da plataforma', `<div class="nota">Entre na sua conta.</div>`);
  if (!ehAdmin()) return gadCaixa('Saúde da plataforma', `<div class="nota">Só o admin vê.</div>`);
  if (!SAU.d && !SAU.erro) { carregarSaudeGad(); return gadCaixa('Saúde da plataforma', `<div class="nota">Olhando…</div>`); }
  if (SAU.erro && !SAU.d) return gadCaixa('Saúde da plataforma', `<div class="nota" style="line-height:1.5">${esc(SAU.erro)}</div>`, ['Tentar de novo', 'SAU.erro="";SAU.d=null;renderBoard()']);
  if (Date.now() - SAU.em > 60000 && !SAU.carregando) setTimeout(carregarSaudeGad, 0);   // reabrir atualiza
  const bat = Object.fromEntries((SAU.d.batimentos || []).map(b => [b.chave, b]));
  const quando = iso => { if (!iso) return 'nunca'; const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? 'agora' : m < 60 ? 'há ' + m + ' min' : m < 2880 ? 'há ' + Math.round(m / 60) + ' h' : 'há ' + Math.round(m / 1440) + ' dias'; };
  let ruins = 0;
  const lin = Object.entries(SAU_RELOGIOS).map(([k, [nome, tol]]) => {
    const b = bat[k]; const m = b ? (Date.now() - new Date(b.ultima_em).getTime()) / 60000 : null;
    const cor = !b ? '#6b7280' : (tol == null ? '#16a34a' : (m > tol ? '#dc2626' : '#16a34a')); if (cor === '#dc2626') ruins++;
    return `<div style="display:flex;align-items:center;gap:9px;padding:6px 0;border-bottom:1px solid rgba(127,127,127,.18)"><span style="width:9px;height:9px;border-radius:50%;background:${cor};flex-shrink:0"></span><span style="flex:1;min-width:0;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${nome}</span><span style="font-size:11.5px;opacity:.7;white-space:nowrap">${b ? quando(b.ultima_em) : (tol == null ? 'ainda não chegou' : 'nunca')}</span></div>`;
  }).join('');
  const z = SAU.d.zap || {}; const fila = (z.por_status || {}).fila || 0;
  const er = SAU.erros;
  const resumo = ruins ? `<div style="font-size:13px;font-weight:600;color:#dc2626;margin:0 0 6px">${ruins} relógio(s) parado(s)</div>` : `<div style="font-size:13px;font-weight:600;color:#16a34a;margin:0 0 6px">Tudo batendo</div>`;
  return gadCaixa('Saúde da plataforma', resumo + lin + `<div class="nota" style="margin-top:8px;line-height:1.5">Zap: ${fila} na fila${z.ultimo_erro ? ' · último erro ' + esc(quando(z.ultimo_erro.quando)) : ''}<br>Erros nas últimas 24 h: ${er == null ? '—' : er}</div>`, ['Abrir Saúde completa', "irAdmin('saude')"]);
}
