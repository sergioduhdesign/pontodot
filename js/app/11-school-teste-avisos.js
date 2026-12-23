// Pontodot · School, teste, avisos, go live e preferências (funções). Saiu do index.html na divisão por assunto; edite aqui.
/** Em que ponto da formação a IA está. "Formada" só depois da confirmação final. */
function etapaDaIA(){
  if (jeito.confirmado || jeito.etapa === 'formada') return 'formada';
  if (jeito.etapa === 'conhecendo' || Object.keys(jeito.respostas || {}).length) return 'conhecendo';
  return null;
}
/** A lista da pasta de capas. Uma busca por sessão; falhou, lista vazia. */
function escolaListaDrive(){
  if (_escolaLista) return _escolaLista;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
  _escolaLista = fetch('/pd-imagens.php?pasta=capas', { signal: ctl.signal })
    .then(r => r.ok ? r.json() : { imagens: [] })
    .then(j => (j && Array.isArray(j.imagens)) ? j.imagens.filter(x => x && x.id && x.src) : [])
    .catch(() => [])
    .finally(() => clearTimeout(t));
  return _escolaLista;
}
/** Sorteia até 3 da pasta, mantendo a ordem da pasta (o número no nome manda).
 *  As 3 que já moram no site saem do site — mais rápido que ir ao Drive. */
function escolherCenas(lista){
  if (!lista || !lista.length) return ESCOLA_LOCAL.map(escolaLocal);
  const idx = lista.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, 3).sort((a, b) => a - b).map(i => {
    const img = lista[i], loc = ESCOLA_LOCAL.find(l => l.id === img.id);
    if (loc) return escolaLocal(loc);
    const nome = String(img.nome || 'Cena da escola').replace(/[-_]\d+$/, '').trim();
    return { id:img.id, nome, foco:50, alt:`Ilustração da escola em Catum (ficção): ${nome}.`,
             src:img.src, srcset: img.src_m ? `${img.src_m} 1200w, ${img.src} 1800w` : '' };
  });
}
async function abrirEscola(){
  if (escSt.aberta) return;
  escSt.aberta = true;
  escSt.voltarPara = document.activeElement;
  escSt.reduzido = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  carregarQuestionario().catch(() => {});   // quando clicar em Matricular, o questionário já chegou
  escSt.pausaManual = false; escSt.pausaHover = false; escSt.pausaFoco = false; escSt.i = 0;
  // espera a pasta só um instante; se não vier, abre com as cenas da PD
  const lista = await Promise.race([escolaListaDrive(), new Promise(r => setTimeout(() => r(null), 600))]);
  if (!escSt.aberta) return;
  escSt.slides = escolherCenas(lista);
  const comecou = Object.keys(jeito.respostas || {}).length > 0;
  const n = escSt.slides.length;
  const el = document.createElement('div');
  el.id = 'escola';
  el.innerHTML = `
    <div class="esc-janela" role="dialog" aria-modal="true" aria-labelledby="escTit" aria-describedby="escTxt" tabindex="-1">
      <button class="esc-x" type="button" onclick="fecharEscola()" aria-label="Fechar">✕</button>
      <div class="esc-rolo">
        <div class="esc-midia" role="region" aria-roledescription="carrossel" aria-label="Cenas da escola pontodot">
          ${escSt.slides.map((c, i) => `
            <figure class="esc-cena ${i === 0 ? 'on' : ''}" role="group" aria-roledescription="cena"
                    aria-label="${i + 1} de ${n}: ${esc(c.nome)}" ${i === 0 ? '' : 'aria-hidden="true"'} style="--foco:${c.foco}%">
              <img src="${esc(c.src)}" ${c.srcset ? `srcset="${esc(c.srcset)}" sizes="(max-width: 600px) 100vw, 900px"` : ''}
                   alt="${esc(c.alt)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false"
                   onerror="this.closest('.esc-cena').dataset.falhou='1'">
            </figure>`).join('')}
          ${n > 1 ? `<div class="esc-ctl" role="group" aria-label="Trocar de cena">
            ${escSt.slides.map((c, i) => `<button class="esc-ponto" type="button" data-i="${i}"
                aria-label="Cena ${i + 1} de ${n}: ${esc(c.nome)}" ${i === 0 ? 'aria-current="true"' : ''}
                onclick="escolaIr(${i}, true)"><i></i></button>`).join('')}
            ${escSt.reduzido ? '' : `<button class="esc-play" type="button" onclick="escolaPlay()" aria-label="Pausar as cenas">
              <svg class="ic-pausa" viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2.4" width="2.6" height="9.2" rx=".6" fill="currentColor"/><rect x="8.4" y="2.4" width="2.6" height="9.2" rx=".6" fill="currentColor"/></svg>
              <svg class="ic-toca" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 2.2v9.6L11.6 7z" fill="currentColor"/></svg></button>`}
          </div>` : ''}
        </div>
        <div class="esc-marca">
          ${PD_LOGO_SVG}

        </div>
        <div class="esc-corpo">
          <h2 class="esc-tit" id="escTit">A primeira lição da sua IA é conhecer você.</h2>
          <div class="esc-acao">
            <p class="esc-txt" id="escTxt">Aprender a escutar. Conviver com as diferenças. Descobrir como colaborar. Toda formação começa com alguém — a dela começa com você.</p>
            <button class="esc-cta" type="button" onclick="matricularIA()">Matricular minha IA</button>
            <p class="esc-sub">Você responde. Sua IA começa a conhecer seu jeito de trabalhar.</p>
            ${comecou
              ? `<button class="esc-link" type="button" onclick="matricularIA()">Já comecei: continuar</button>`
              : `<button class="esc-link" type="button" onclick="fecharEscola()">Agora não</button>`}
          </div>
        </div>
      </div>
      <p class="esc-sr" aria-live="polite" id="escAviso"></p>
    </div>`;
  el.addEventListener('mousedown', ev => { if (ev.target === el) fecharEscola(); });
  document.body.appendChild(el);
  document.documentElement.classList.add('comJanela');

  // pausa ao interagir: passar o mouse ou focar nos controles segura a cena
  const midia = el.querySelector('.esc-midia'), ctl = el.querySelector('.esc-ctl');
  // "em cima" medido pelo próprio movimento do mouse: não depende do aviso de
  // saída, que o navegador pula quando o que estava sob o cursor muda.
  escSt.mover = ev => {
    if (ev.pointerType && ev.pointerType !== 'mouse') return;
    const h = midia.contains(ev.target);
    if (h !== escSt.pausaHover){ escSt.pausaHover = h; escolaTocar(); }
  };
  document.addEventListener('pointermove', escSt.mover, { passive: true });
  [midia, ctl].filter(Boolean).forEach(z => {
    // foco só segura quando é TECLADO navegando nos pontos. O botão de tocar
    // não segura: quem apertou "continuar" quer que ande, com foco nele ou não.
    z.addEventListener('focusin',  ev => {
      const t = ev.target;
      escSt.pausaFoco = !!(t && t.matches && t.matches(':focus-visible') && !t.classList.contains('esc-play'));
      escolaTocar(); });
    z.addEventListener('focusout', () => { escSt.pausaFoco = false; escolaTocar(); });
  });
  // arrastar pro lado no celular
  let x0 = null;
  midia.addEventListener('pointerdown', ev => { x0 = ev.clientX; });
  midia.addEventListener('pointerup', ev => {
    if (x0 === null) return; const dx = ev.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) escolaIr(escSt.i + (dx < 0 ? 1 : -1), true);
  });
  if (ctl) ctl.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft'){
      ev.preventDefault(); escolaIr(escSt.i + (ev.key === 'ArrowRight' ? 1 : -1), true);
      const b = ctl.querySelector(`.esc-ponto[data-i="${escSt.i}"]`); if (b) b.focus();
    }
  });
  escSt.teclado = ev => {
    if (!document.getElementById('escola')) return;
    if (ev.key === 'Escape'){ ev.preventDefault(); fecharEscola(); return; }
    if (ev.key !== 'Tab') return;
    const f = [...el.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')]
      .filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const pri = f[0], ult = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === pri){ ev.preventDefault(); ult.focus(); }
    else if (!ev.shiftKey && document.activeElement === ult){ ev.preventDefault(); pri.focus(); }
    else if (!el.contains(document.activeElement) || document.activeElement.classList.contains('esc-janela')){
      if (!el.contains(document.activeElement) || !ev.shiftKey){ ev.preventDefault(); (ev.shiftKey ? ult : pri).focus(); }
      else { ev.preventDefault(); ult.focus(); }
    }
  };
  document.addEventListener('keydown', escSt.teclado, true);
  escSt.visivel = () => escolaTocar();
  document.addEventListener('visibilitychange', escSt.visivel);

  pintarPlay();
  el.querySelector('.esc-janela').focus({ preventScroll: true });   // leitor de tela ouve o título; Tab leva ao resto
  escolaTocar();
}
function escolaIr(n, manual){
  const el = document.getElementById('escola'); if (!el || !escSt.slides.length) return;
  const total = escSt.slides.length;
  escSt.i = ((n % total) + total) % total;
  el.querySelectorAll('.esc-cena').forEach((f, i) => {
    f.classList.toggle('on', i === escSt.i);
    if (i === escSt.i) f.removeAttribute('aria-hidden'); else f.setAttribute('aria-hidden', 'true');
  });
  el.querySelectorAll('.esc-ponto').forEach((b, i) => {
    if (i === escSt.i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
  // a próxima já vem carregando, pra troca não piscar
  const prox = el.querySelectorAll('.esc-cena img')[(escSt.i + 1) % total];
  if (prox && prox.loading === 'lazy') prox.loading = 'eager';
  if (manual){
    escSt.pausaManual = true;                                   // mexeu? a escola espera você
    const a = document.getElementById('escAviso');
    if (a) a.textContent = `Cena ${escSt.i + 1} de ${total}: ${escSt.slides[escSt.i].nome}`;
    pintarPlay();
  }
  escolaTocar();
}
function escolaTocar(){
  clearTimeout(escSt.timer);
  if (!escSt.aberta || escSt.reduzido || escSt.pausaManual || escSt.pausaHover || escSt.pausaFoco || document.hidden || escSt.slides.length < 2) return;
  escSt.timer = setTimeout(() => escolaIr(escSt.i + 1, false), 7000);
}
function escolaPlay(){
  escSt.pausaManual = !escSt.pausaManual;
  pintarPlay(); escolaTocar();
}
function pintarPlay(){
  const b = document.querySelector('#escola .esc-play'); if (!b) return;
  const parado = escSt.pausaManual;
  b.setAttribute('aria-label', parado ? 'Continuar as cenas' : 'Pausar as cenas');
  b.dataset.parado = parado ? '1' : '';             // troca o desenho sem tirar nada de baixo do cursor
}
function fecharEscola(devolverFoco = true){
  const el = document.getElementById('escola'); if (!el){ escSt.aberta = false; return; }
  escSt.aberta = false; clearTimeout(escSt.timer);
  document.removeEventListener('keydown', escSt.teclado, true);
  document.removeEventListener('visibilitychange', escSt.visivel);
  document.removeEventListener('pointermove', escSt.mover);
  const fim = () => { el.remove(); if (!document.getElementById('janela') || document.getElementById('janela').classList.contains('oculto'))
    document.documentElement.classList.remove('comJanela'); };
  if (escSt.reduzido) fim(); else { el.classList.add('saindo'); setTimeout(fim, 190); }
  if (devolverFoco){
    const alvo = (escSt.voltarPara && document.contains(escSt.voltarPara)) ? escSt.voltarPara
      : document.querySelector('.gad[data-fk="gad-minhaia"] .gad-ico');
    if (alvo && alvo.focus) try { alvo.focus({ preventScroll: true }); } catch(e){}
  }
}
/** Matricular = começar (ou retomar) o questionário. A etapa vira
 *  "Conhecendo meu humano"; formada, só na confirmação final. */
function matricularIA(){
  fecharEscola(false);
  abrirTeste();
}
async function abrirTeste(){
  try { await carregarQuestionario(); } catch(e){ toast('Não achei o questionário: '+e.message); return; }
  // entrou no questionário = matriculada. Formada, só na confirmação final.
  if (etapaDaIA() !== 'formada' && (jeito.etapa !== 'conhecendo' || !jeito.matriculado_em)){
    jeito.etapa = 'conhecendo';
    if (!jeito.matriculado_em) jeito.matriculado_em = new Date().toISOString();
    guardarJeito();
  }
  // retoma de onde parou
  const primeiraSemResposta = QUEST.questions.findIndex(q => !jeito.respostas[q.id]);
  tst.i = primeiraSemResposta < 0 ? 0 : primeiraSemResposta;
  tst.aberto = true;
  abrirJanela(`<div class="caixa invertida tst-cx" id="cxTeste"></div>`);
  pintarTeste();
}
function pintarTeste(){
  const C = document.getElementById('cxTeste'); if (!C || !QUEST) return;
  const total = QUEST.questions.length;
  const q = QUEST.questions[tst.i];
  const v = jeito.respostas[q.id] || 0;
  const feitos = QUEST.questions.filter(x => jeito.respostas[x.id]).length;
  const E = QUEST.statement_scale;

  C.innerHTML = `
    <span class="tst-escola"><span>pontodot School for AI</span><span>${ETAPAS_ESCOLA[etapaDaIA() || 'conhecendo']}</span></span>
    <div class="tst-topo">
      <button class="tst-x" onclick="fecharTeste()" aria-label="Fechar">✕</button>
      <div class="tst-barra"><i style="width:${Math.round(100*feitos/total)}%"></i></div>
      <span class="tst-cont">${tst.i+1}/${total}</span>
    </div>

    <div class="tst-palco">
      <p class="tst-frase">${esc(q.statement || q.prompt)}</p>
      <div class="tst-regua" role="radiogroup" aria-label="Com que frequência">
        ${E.map(e=>`<button class="tst-op n${e.value} ${v===e.value?'on':''}"
            role="radio" aria-checked="${v===e.value}"
            onclick="responderTeste('${q.id}',${e.value})">
            <b class="tst-op-alvo"><i></i></b><span>${esc(e.label)}</span></button>`).join('')}
      </div>
    </div>

    <div class="tst-pe">
      <button class="tst-nav" onclick="irTeste(-1)" ${tst.i===0?'disabled':''}>‹ voltar</button>
      <button class="tst-nav" onclick="fecharTeste()">salvar e sair</button>
      <button class="tst-nav" onclick="irTeste(1)" ${tst.i>=total-1?'disabled':''}>pular ›</button>
    </div>`;
}
function responderTeste(id, n){
  jeito.respostas[id] = n; guardarJeito();
  // marca a escolha, deixa o olho ver, e segue sozinho
  pintarTeste();
  setTimeout(()=>{
    const total = QUEST.questions.length;
    if (tst.i < total - 1){ tst.i++; pintarTeste(); }
    else if (jeitoCompleto().pronto) fecharTeste(true);
    else { const f = QUEST.questions.findIndex(x=>!jeito.respostas[x.id]); tst.i = f<0?tst.i:f; pintarTeste(); }
  }, 260);
}
function irTeste(d){
  const total = QUEST.questions.length;
  tst.i = Math.max(0, Math.min(total-1, tst.i + d));
  pintarTeste();
}
function fecharTeste(terminou){
  tst.aberto = false; fecharJanela();
  if (terminou) setTimeout(()=>mostrarResultado(), 180);
  else { const st = jeitoCompleto(); toast(st.pronto ? 'Tudo respondido.' : `Guardei ${st.feitos} de ${st.total}. Dá pra voltar depois.`); render(); }
}
/** O resultado: o que as respostas sugerem, e os personagens mais próximos.
 *  Sugere — não diagnostica, não vira sigla, e a escolha é da pessoa. */
async function mostrarResultado(){
  const [mi, ma] = QUEST.scoring.mixed_band;
  const linhas = Object.entries(PILAR).map(([e,p])=>{
    const n = notaDoEixo(e);
    if (n === null) return '';
    const txt = n < mi ? p.esq : n > ma ? p.dir : QUEST.result_copy.mixed;
    return `<div class="rs-linha"><b>${esc(p.nome)}</b><span>${esc(txt)}</span>
      <div class="rs-tri"><i class="rs-banda" style="left:${mi}%;width:${ma-mi}%"></i><i class="rs-marca" style="left:${n}%"></i></div></div>`;
  }).join('');

  let sugestoes = '';
  try {
    try { if (!IACASA.d) await iasCarrega(); } catch(e){}
    const ps = await personagensProximos();
    const rf = ps.referencia;
    sugestoes = `<div class="jt-sec" style="margin-top:18px">QUEM COMBINA COM ISSO</div>
      ${rf ? `<p class="jt-intro" style="margin:6px 0 10px">Seu jeito aponta primeiro para <b>${esc(rf.nome)}</b>, mas ela já é de ${esc((rf.dona||'').split(' ')[0])}. Como cada pessoa do time tem uma IA só sua, estas são as mais próximas que estão livres.</p>` : ''}
      <div class="rs-cards">${ps.map(c=>`
        <button class="rs-card ${jeito.personagem===c.id?'on':''}" onclick="abrirFicha('${c.id}','resultado')">
          <img src="${fotoDe(c,"avatar")}" alt="${esc(c.name)}" onerror="this.style.display='none'">
          <b>${esc(c.name)}</b><small>${esc(c.profile_title||'')}</small>
          ${jeito.personagem===c.id?'<i class="rs-sua">sua IA</i>':(donoDaIA(c.id)?`<i class="rs-ver" style="opacity:.6">já é de ${esc((donoDaIA(c.id).dona||'').split(' ')[0])}</i>`:'<i class="rs-ver">conhecer</i>')}
        </button>`).join('')}</div>
      <p class="jt-rodape">Isso é afinidade de jeito, não probabilidade nem diagnóstico. Escolha a que mais parecer com você.</p>`;
  } catch(e){ sugestoes = `<p class="jt-rodape">Não consegui carregar os personagens agora: ${esc(e.message)}</p>`; }

  abrirJanela(`<div class="caixa invertida" style="padding:22px 18px 16px">
    <h3 style="margin:0 0 4px;font-size:25px;font-weight:400;letter-spacing:-.01em">${esc(QUEST.result_copy.heading)}</h3>
    <p class="jt-intro">${esc(QUEST.result_copy.body)}</p>
    <div class="rs-lista">${linhas}</div>
    ${sugestoes}
    <div class="jt-pe">
      <button class="btn cheio" style="background:var(--verde)" onclick="fecharJanela();abrirJeito()">Ajustar antes de confirmar</button>
      <button class="btn" onclick="confirmarJeito();fecharJanela()">${esc(QUEST.result_copy.confirmation)}</button>
    </div>
  </div>`, true);
}
/** Distância do cânone: bit 0 → 20, bit 1 → 80, soma dos quadrados. */
async function personagensProximos(){
  await garantirUniverso();
  const ordem = UNIVERSO.assessment.axis_order;
  const meu = ordem.map(e => notaDoEixo(e));
  if (meu.some(v => v === null)) return [];
  const com = UNIVERSO.characters.map(c=>{
    const bits = String(c.editorial_workstyle_code||'').split('').map(b => b === '1' ? 80 : 20);
    const d = bits.reduce((acc,b,i)=> acc + Math.pow(b - meu[i], 2), 0);
    // a FUNÇÃO PRINCIPAL dá o tom: personagem de outro ofício leva um peso a mais na distância
    const arq = arquetipoDaPessoa(perfil);
    const pen = arq && c.narrative_archetype && c.narrative_archetype !== arq ? 5000 : 0;
    return { ...c, dist: d + pen };
  }).sort((a,b)=> a.dist - b.dist);
  // BALIZADOR DO TIME: duas pessoas com a mesma IA é perda (cada personagem tem um ofício).
  // Se o mais próximo já é de um colega, ele sai da lista e entram os mais próximos LIVRES.
  const reservados = ['gigi','tumi'];   // papéis da PD, não de uma pessoa
  const tomado = c => iaOcupada(c.id);
  const livres = com.filter(c => !tomado(c));
  const lista = livres.length ? livres : com;
  const corte = lista[2] ? lista[2].dist : Infinity;
  const out = lista.filter((c,i)=> i < 3 || c.dist === corte);
  const topo = com.find(c => !reservados.includes(c.id)) || com[0];
  if (topo && out[0] && topo.id !== out[0].id && donoDaIA(topo.id)) out.referencia = { id: topo.id, nome: topo.name, dona: donoDaIA(topo.id).dona || 'alguém do time' };
  return out;
}
function fotoDe(c, tipo){
  const id = typeof c === 'string' ? c : (c && c.id);
  const viva = IMG_VIVAS && IMG_VIVAS[id];
  if (viva){
    const mapa = { avatar:['avatar','src'], vida:['vida','src'], vidaP:['vida','src_m'], nasc:['nascimento','src'], nascP:['nascimento','src_m'] }[tipo];
    if (mapa && viva[mapa[0]] && viva[mapa[0]][mapa[1]]) return viva[mapa[0]][mapa[1]];
  }
  const arq = { avatar:'avatar.jpg', vida:'vida.jpg', vidaP:'vida-p.jpg', nasc:'nascimento.jpg', nascP:'nascimento-p.jpg' }[tipo] || 'avatar.jpg';
  return `/pd/personagens/${encodeURIComponent(id || '')}/${arq}`;
}
async function abrirFicha(id, origem){
  await garantirUniverso();
  fichaDe = { id, origem: origem || fichaDe.origem || 'seletor', confirmando:false };
  abrirJanela(`<div class="caixa invertida fi" id="cxFicha"></div>`, true);
  pintarFicha();
}
function pintarFicha(){
  const C = document.getElementById('cxFicha'); if (!C) return;
  const c = (UNIVERSO?.characters || []).find(x => x.id === fichaDe.id); if (!c) return;
  const b = c.biography || {}, ja = jeito.personagem === c.id, cor = esc(c.appearance?.avatar_background || '#333');
  const fato = (rot, txt) => txt ? `<div class="fi-fato"><span>${rot}</span><p>${esc(txt)}</p></div>` : '';
  const pe = fichaDe.origem === 'escola' && !ja
    ? `<div class="fi-pe"><button class="btn" onclick="fecharJanela()">Fechar</button></div>`
    : ja
    ? `<div class="fi-pe"><span class="fi-ja">${esc(c.name)} já é a sua IA.</span>
         <button class="btn" onclick="voltarDaFicha()">Voltar</button></div>`
    : fichaDe.confirmando
    ? `<div class="fi-pe fi-conf" role="alertdialog" aria-labelledby="fiConfTit">
         <div class="fi-conf-tx"><b id="fiConfTit">${esc(c.name)} ${esc(c.surname)} vai ser a sua IA?</b>
           <small>${jeito.personagem ? 'A atual sai de cena. ' : ''}Suas preferências e a memória de trabalho continuam. Dá pra trocar depois.</small></div>
         <button class="btn" onclick="fichaDe.confirmando=false;pintarFicha()">Ainda não</button>
         <button class="btn cheio fi-ok" id="fiConfirmar" onclick="confirmarPersonagem('${esc(c.id)}')">Confirmar</button></div>`
    : `<div class="fi-pe"><button class="btn" onclick="voltarDaFicha()">‹ Ver outros</button>
         <button class="btn cheio fi-ok" onclick="fichaDe.confirmando=true;pintarFicha();setTimeout(()=>document.getElementById('fiConfirmar')?.focus(),30)">Escolher ${esc(c.name)}</button></div>`;
  C.innerHTML = `
    <div class="fi-topo">
      <button class="fi-volta" onclick="voltarDaFicha()" aria-label="Voltar">‹ voltar</button>
      <span class="fi-topo-tit">${esc(c.name)} ${esc(c.surname)}</span>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button>
    </div>
    <div class="fi-rolo"><div class="fi-corpo">
      <div class="fi-col-a">
        <div class="fi-hero"><img src="${fotoDe(c,'vida')}" alt="${esc(c.name)} em Catum (ficção)" onerror="this.parentNode.style.display='none'"></div>
        ${(() => { const alb = (IMG_VIVAS && IMG_VIVAS[c.id] && IMG_VIVAS[c.id].album) || [];
          if (alb.length < 2) return '';
          return `<div class="fi-alb">${alb.map((a,i)=>`<button class="fi-alb-t${i?'':' ativa'}" title="Semana de ${esc(a.semana)}" onclick="this.closest('.fi-corpo').querySelector('.fi-hero img').src='${esc(a.src)}';this.parentNode.querySelectorAll('.fi-alb-t').forEach(x=>x.classList.remove('ativa'));this.classList.add('ativa')"><img src="${esc(a.src_m || a.src)}" alt="" loading="lazy"></button>`).join('')}</div>
          <small class="fi-alb-leg">As semanas de ${esc(c.name)} — toque pra rever</small>`; })()}
        <figure class="fi-nasc">
          <img src="${fotoDe(c,'nascP')}" alt="${esc(c.name)} filhote (ficção)" loading="lazy" onerror="this.closest('figure').style.display='none'">
          <figcaption><small>Antes de nos conhecermos</small>${esc(c.origin_memory?.caption || '')}</figcaption>
        </figure>
      </div>
      <div class="fi-col-b">
        <div class="fi-id">
          <div class="fi-cara" style="background:${cor}"><img src="${fotoDe(c,'avatar')}" alt=""></div>
          <div class="fi-nome"><small>Eu sou</small><h3>${esc(c.name)} ${esc(c.surname)}</h3>
            <span>${esc(c.profile_title || '')} · ${esc(c.narrative_archetype || '')}</span>
            ${c.especialidade ? `<em class="fi-esp">${esc(c.especialidade)}</em>` : ''}</div>
        </div>
        <blockquote class="fi-promessa">${esc(c.assistant_promise || '')}</blockquote>
        <div class="fi-fatos">
          ${fato('Quem é', c.bio)}
          ${fato('Família', b.family)}
          ${fato('Hábito', b.habit)}
          ${fato('Curte', (b.likes || []).join(' · '))}
          ${fato('Agora', c.current_arc_first_person || b.current_arc)}
          ${fato('Escola', c.school_course ? 'pontodot — ' + c.school_course : '')}
        </div>
        <p class="fi-ficcao">A vida de ${esc(c.name)} acontece em Catum. Nada dela vem da sua vida real.</p>
      </div>
    </div></div>
    ${pe}`;
}
function voltarDaFicha(){
  if (fichaDe.origem === 'resultado') mostrarResultado(); else if (fichaDe.origem === 'minhaia' || fichaDe.origem === 'escola') fecharJanela(); else abrirSeletor();
}
/** Só aqui a IA muda de personagem. */
function confirmarPersonagem(id, mesmoAssim){
  const c = (UNIVERSO?.characters || []).find(x => x.id === id); if (!c) return;
  if (!ehCliente() && !IACASA.d){ iasCarrega().then(() => confirmarPersonagem(id, mesmoAssim)).catch(()=>{}); return; }   // sem saber quem já tem quem, não decide
  if (!mesmoAssim && !ehCliente()){ const av = avisoIARepetida(id); if (av){
    const r = recomendarIA(perfil);
    abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:22px 20px 18px;max-width:520px;margin:0 auto">
      <h3 style="margin:0 0 8px;font-size:20px;font-weight:400">${esc(c.name)} já tem dupla no time</h3>
      <p style="font-size:14px;line-height:1.55;margin:0 0 14px">${av}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${r && r.id !== id ? `<button class="btn cheio" style="background:var(--verde)" onclick="fecharJanela();abrirFicha('${esc(r.id)}','minhaia')">Conhecer ${esc(r.name)}</button>` : ''}
        <button class="btn" onclick="fecharJanela()">Voltar</button>
      </div></div>`); return; } }
  const primeira = !jeito.personagem;
  jeito.personagem = id;
  jeito.apelido = null;                  // nome novo pertence ao personagem novo
  if (!jeito.nasceu_em || !primeira) jeito.nasceu_em = new Date().toISOString();
  guardarJeito();
  nasceuAgora = true;                    // o quadradinho faz a passagem com calma
  const voltar = fichaDe.origem;
  fecharJanela(); render();
  toast(`${c.name} ${c.surname} é sua. ${c.origin_memory?.caption || ''}`.trim());
  if (voltar === 'resultado') setTimeout(mostrarResultado, 450);   // falta confirmar o jeito
}
// compatibilidade: quem ainda chamar os nomes antigos cai na ficha
function escolherPersonagem(id){ abrirFicha(id, 'resultado'); }
// =====================================================================
// NOME E SINTONIA
//
// O nome vem do cânone (Nix Ena = o nome dela + quem a criou). O dono
// pode rebatizar o PRIMEIRO nome UMA VEZ. O sobrenome não muda: é de
// onde ela vem, e isso não se escolhe.
//
// E a sintonia: responder o questionário NÃO dá permissão nenhuma.
// Dá repertório — ela passa a saber como você gosta de trabalhar.
// Poder de EXECUTAR continua onde sempre esteve: no seu clique.
// =====================================================================

function personagemAtual(){
  if (!UNIVERSO || !jeito.personagem) return null;
  return UNIVERSO.characters.find(c => c.id === jeito.personagem) || null;
}
function nomeDaIA(){
  const c = personagemAtual();
  if (!c) return jeito.apelido || 'SD';
  return `${jeito.apelido || c.name} ${c.surname}`;
}
// Rebatizar é livre: o nome é dela e de quem convive com ela.
// (O sobrenome não — esse é de onde ela vem.)
function podeRebatizar(){ return true; }
function abrirBatismo(){
  const c = personagemAtual();
  if (!c){ toast('Escolha um personagem primeiro.'); return; }
  const usado = false;
  abrirJanela(`<div class="caixa invertida" style="padding:22px 18px 16px">
    <h3 style="margin:0 0 2px;font-size:24px;font-weight:400">O nome dela</h3>
    <p class="jt-intro">Ela chegou como <b>${esc(c.name)} ${esc(c.surname)}</b>.
      ${esc(c.surname)} é ${esc(c.surname_from)} dela — isso vem da história e não muda.
      O primeiro nome é seu pra escolher, quantas vezes quiser.</p>

    <div class="bt-linha">
      <input id="btNome" class="bt-nome" maxlength="18" value="${esc(jeito.apelido || c.name)}"
        ${usado?'disabled':''} placeholder="${esc(c.name)}" autocomplete="off">
      <span class="bt-sobre">${esc(c.surname)}</span>
    </div>

    ${jeito.rebatizado_em ? `<p class="jt-aviso">Hoje ela atende por
      <b>${esc(jeito.apelido||c.name)}</b>. Pode mudar de novo quando quiser.</p>` : ''}

    <div class="jt-pe faixa-fixa">
      <button class="btn cheio" style="background:var(--verde)" onclick="salvarBatismo()">Salvar o nome</button>
      ${jeito.apelido ? `<button class="btn" onclick="voltarNomeOriginal()">Voltar pra ${esc(c.name)}</button>` : ''}
      <button class="btn" onclick="fecharJanela()">Agora não</button>
    </div>
  </div>`);
  setTimeout(()=>{ const i=document.getElementById('btNome'); if(i && !usado){ i.focus(); i.select(); } }, 80);
}
function salvarBatismo(){
  const c = personagemAtual(); if (!c) return;
  const v = (document.getElementById('btNome')?.value || '').trim();
  if (v.length < 2){ toast('Nome muito curto.'); return; }
  if (!/^[\p{L}][\p{L}\p{M}'’\- ]{1,17}$/u.test(v)){ toast('Só letras, hífen e apóstrofo.'); return; }
  jeito.apelido = (v === c.name) ? null : v;
  jeito.rebatizado_em = new Date().toISOString();
  guardarJeito();
  fecharJanela(); render();
  toast(`${v} ${c.surname}. É dela agora.`);
}
function voltarNomeOriginal(){
  const c = personagemAtual(); if (!c) return;
  jeito.apelido = null; guardarJeito(); fecharJanela(); render();
  toast(`Voltou a ser ${c.name} ${c.surname}.`);
}
/** Quanto ela já sabe sobre como você trabalha. NÃO é permissão. */
function sintonia(){
  if (!QUEST) return { pct:0, feitos:0, total:32, diretas:0, totalD:8, ganhos:[], faltam:[] };
  const st = jeitoCompleto();
  const totalD = QUEST.direct_preferences.length;
  const diretas = QUEST.direct_preferences.filter(d=>{
    const v = jeito.diretas[d.id];
    return Array.isArray(v) ? v.length>0 : !!(v && String(v).trim());
  }).length;
  // os pilares valem metade; o que você disse com todas as letras vale a outra
  const pct = Math.round(100 * ((st.feitos/st.total)*0.5 + (diretas/totalD)*0.5));

  const ROTULO = { role:'saber o que você faz', main_help:'saber onde te ajudar',
    verbosity:'acertar o tamanho da resposta', feedback:'acertar o tom da crítica',
    challenge:'saber quando te contrariar', initiative:'saber quando se antecipar',
    reminders:'saber quando te lembrar', narrative:'saber quanto aparecer' };
  const ganhos = [], faltam = [];
  QUEST.direct_preferences.forEach(d=>{
    const v = jeito.diretas[d.id];
    const tem = Array.isArray(v) ? v.length>0 : !!(v && String(v).trim());
    (tem?ganhos:faltam).push(ROTULO[d.id] || d.label);
  });
  if (st.pronto) ganhos.unshift('entender seu jeito de pensar');
  else faltam.unshift(`entender seu jeito de pensar (${st.feitos}/${st.total})`);
  return { pct, feitos:st.feitos, total:st.total, diretas, totalD, ganhos, faltam };
}
function htmlSintonia(){
  const s = sintonia();
  return `<div class="sin">
    <div class="sin-cab"><b>Sintonia</b><span>${s.pct}%</span></div>
    <div class="sin-barra"><i style="width:${s.pct}%"></i></div>
    <p class="sin-nota">${s.pct === 100
      ? 'Ela sabe como você trabalha. Pode mudar quando quiser.'
      : 'Quanto mais ela souber, melhor te atende. Isso muda o <b>jeito</b> dela — nunca o que ela pode fazer sem você.'}</p>
    ${s.faltam.length ? `<ul class="sin-falta">${s.faltam.slice(0,4).map(f=>`<li>${esc(f)}</li>`).join('')}</ul>` : ''}
    <button class="btn cheio" style="background:var(--verde);width:100%;margin-top:10px"
      onclick="${s.feitos < s.total ? 'abrirTeste()' : 'abrirJeito()'}">
      ${s.feitos === 0 ? 'Começar — leva uns 5 minutos'
        : s.feitos < s.total ? `Continuar de onde parei (${s.feitos}/${s.total})`
        : 'Ajustar o jeito dela'}</button>
  </div>`;
}
/** O seletor dos 16. Todos livres, sempre — com um pedaço da
 *  personalidade de cada um, pra escolha não ser só pela cara.
 *  Quem respondeu o teste vê as mais próximas marcadas. */
async function abrirSeletor(){
  abrirJanela(`<div class="caixa invertida" id="cxSel" style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Quem vai te acompanhar</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
    </div>
    <div id="selCorpo" class="nota" style="margin:8px 0 0;flex:1;min-height:0;overflow-y:auto">Carregando…</div>
  </div>`, true);
  try { await pintarSeletor(); }
  catch(e){ const c=document.getElementById('selCorpo'); if(c) c.innerHTML=`Não consegui carregar: <i>${esc(e.message)}</i>`; }
}
async function pintarSeletor(){
  const C = document.getElementById('selCorpo'); if (!C) return;
  await garantirUniverso();
  let proximos = [];
  try { proximos = (await personagensProximos()).slice(0,3).map(c=>c.id); } catch(e){}

  const card = (c) => `<button class="sel-card ${jeito.personagem===c.id?'on':''}" onclick="abrirFicha('${c.id}','seletor')">
      <div class="sel-foto" style="background:${esc(c.appearance?.avatar_background||'#222')}">
        <img src="${fotoDe(c,"avatar")}" alt="" loading="lazy" onerror="this.style.display='none'">
        ${proximos.includes(c.id)?'<i class="sel-combina">combina</i>':''}
      </div>
      <b>${esc(c.name)} ${esc(c.surname)}</b>
      <small class="sel-tit">${esc(c.profile_title||'')}</small>
      <small class="sel-bio">${esc(c.assistant_promise||c.bio||'')}</small>
      <span class="sel-tag">${esc(c.narrative_archetype)} · ${esc(c.family)}</span>
    </button>`;

  C.innerHTML = `
    <p class="jt-intro">Todos estão livres. Escolha quem parece com você — ou quem tem
      o jeito que falta no seu dia. Dá pra trocar depois: suas preferências e sua memória vão junto.</p>
    ${proximos.length?`<p class="jt-aviso">Pelas suas respostas, três combinam mais com o seu jeito. Marquei.</p>`:''}
    <div class="sel-grade">${UNIVERSO.characters.map(card).join('')}</div>`;
}
function escolherDoSeletor(id){ abrirFicha(id, 'seletor'); }
function pushDaPra(){
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
function b64ParaBytes(b64){
  const p = '='.repeat((4 - b64.length % 4) % 4);
  const bruto = atob((b64 + p).replace(/-/g,'+').replace(/_/g,'/'));
  return Uint8Array.from(bruto, c => c.charCodeAt(0));
}
async function pushFala(acao, dados){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/push.php', { method:'POST',
    headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
    body: JSON.stringify(Object.assign({ acao }, dados||{})) });
  const j = await r.json().catch(()=>({}));
  if (!r.ok || !j.ok) throw new Error(j.error || j.erro || j.falta || ('servidor respondeu '+r.status));
  return j;
}
/** Liga os avisos neste aparelho. Devolve o que deu, em português. */
async function ligarAvisos(silencioso, mudo){
  if (!window.REAL) return;
  if (!pushDaPra()){
    if (!silencioso) toast(/iphone|ipad/i.test(navigator.userAgent)
      ? 'No iPhone, primeiro adicione a pontodot à tela de início — só assim o aviso funciona.'
      : 'Este navegador não sabe receber aviso.');
    return;
  }
  try {
    const k = await pushFala('chave');
    if (!k.configurado){ if (!silencioso) toast('O servidor ainda não tem as chaves de aviso.'); return; }

    if (Notification.permission === 'denied'){
      if (!silencioso) toast('Você bloqueou os avisos. Libere nas permissões do site e tente de novo.');
      return;
    }
    if (Notification.permission !== 'granted'){
      if (silencioso) return;                      // não pede sozinho: pedir do nada é abuso
      if (await Notification.requestPermission() !== 'granted'){ toast('Tudo bem — sem avisos.'); return; }
    }

    const reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // chave trocou? a assinatura velha não vale mais
    if (sub){
      const atual = btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey||[])))
        .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
      if (atual && atual !== k.chave){ await sub.unsubscribe(); sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey: b64ParaBytes(k.chave) });

    const j = await pushFala('assinar', { sub: sub.toJSON() });
    pushEstado = { ligado:true, aparelhos: j.aparelhos };
    if (!silencioso && !mudo) toast(`Pronto. Este aparelho vai ser avisado (${j.aparelhos} no total).`);
  } catch(e){
    console.warn('[SD] push:', e);
    if (mudo) throw e;
    if (!silencioso) toast('Não consegui ligar os avisos: ' + e.message);
  }
}
async function desligarAvisos(mudo){
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    const sub = reg && await reg.pushManager.getSubscription();
    if (sub){ await pushFala('sair', { endpoint: sub.endpoint }); await sub.unsubscribe(); }
    pushEstado = { ligado:false };
    if (!mudo) toast('Avisos desligados neste aparelho.');
  } catch(e){ if (mudo) throw e; toast('Não consegui desligar: ' + e.message); }
}
async function testarAviso(){
  toast('Mandando…');
  try { const j = await pushFala('testar'); toast(`Mandei pra ${j.enviados} aparelho${j.enviados>1?'s':''}. Olha a tela.`); }
  catch(e){ toast('Não deu: ' + e.message); }
}
/** O painel dos avisos. A assinatura é DO APARELHO, não da conta:
 *  cada celular, cada computador precisa dizer sim uma vez. O painel
 *  mostra ESTE aparelho em cima, e os outros embaixo, pra ninguém achar
 *  que configurou o celular configurando o desktop. */
async function avisosSituacao(){
  abrirJanela(`<div class="caixa invertida" id="cxAvisos" style="padding:20px 18px 16px">
    <div style="display:flex;align-items:center;gap:12px">
      <h3 style="margin:0;flex:1;font-size:23px;font-weight:400">Avisos (Push)</h3>
      <button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button>
    </div>
    <div id="avCorpo" class="nota" style="margin:10px 0 0">Conferindo…</div></div>`);
  pintarAvisos();
}
function avRecado(txt, cor){
  const el = document.getElementById('avRecado');
  if (el){ el.textContent = txt; el.style.color = cor || ''; el.style.display = txt ? 'block' : 'none'; }
  else toast(txt);
}
// "fcm.googleapis.com" não diz nada pra ninguém: vira o navegador e a data
function nomeAparelho(a){
  const h = String(a && a.onde || '');
  const q = /fcm\.googleapis/.test(h) ? 'Chrome' : /mozilla/.test(h) ? 'Firefox' : /apple/.test(h) ? 'iPhone / Safari'
    : /windows|wns/.test(h) ? 'Edge' : 'aparelho';
  let d = ''; try { if (a && a.em) d = ' · desde ' + new Date(a.em).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }); } catch(e){}
  return q + d;
}
async function pintarAvisos(){
  const C = document.getElementById('avCorpo'); if (!C) return;
  const esteAqui = /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'este iPhone'
    : /android/i.test(navigator.userAgent) ? 'este celular' : 'este computador';

  if (!pushDaPra()){
    C.innerHTML = `<p style="font-size:13.5px;line-height:1.5">Este navegador não sabe receber aviso.</p>
      ${/iphone|ipad/i.test(navigator.userAgent)
        ? '<p style="font-size:13.5px;line-height:1.5">No iPhone só funciona pelo ícone na tela de início: <b>Compartilhar → Adicionar à Tela de Início</b>, e abrir por ele.</p>' : ''}`;
    return;
  }

  let servidor = null, erroServidor = '';
  try { servidor = await pushFala('estado'); } catch(e){ erroServidor = e.message; }

  let sub = null, temSW = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    temSW = !!reg; if (reg) sub = await reg.pushManager.getSubscription();
  } catch(e){}

  const permissao = (typeof Notification !== 'undefined') ? Notification.permission : 'default';
  const ligado = !!sub && permissao === 'granted';
  const aqui = sub ? sub.endpoint : '';
  const outros = ((servidor && servidor.aparelhos) || []).filter(a => !aqui || !aqui.includes(a.onde));

  // o que trava, se trava
  const travas = [];
  if (permissao === 'denied') travas.push('<b>O navegador está bloqueando os avisos deste site.</b> Clique no cadeado à esquerda do endereço → <b>Notificações</b> → <b>Permitir</b>. Depois toque em “Conferir de novo”.');
  if (!servidor && erroServidor) travas.push('<b>O servidor de avisos não respondeu.</b> Não é nada que você fez — é do nosso lado. ' + (/quebrou:/.test(erroServidor) ? 'Motivo: ' + esc(erroServidor) : '(' + esc(erroServidor) + ')'));
  else if (servidor && !servidor.configurado) travas.push('<b>Falta configurar o servidor.</b> ' + esc(servidor.falta || 'Faltam as chaves de aviso.'));
  else if (servidor && servidor.tabela === false) travas.push('<b>Falta um ajuste no banco.</b> ' + esc(servidor.falta || ''));
  const trava = travas.join('<br><br>');

  const botao = trava
    ? ''
    : ligado
      ? `<button class="btn" onclick="acaoAviso('desligar')">Desligar aqui</button>
         <button class="btn cheio" style="background:var(--verde)" onclick="acaoAviso('testar')">Mandar um teste</button>`
      : `<button class="btn cheio" style="background:var(--verde)" onclick="acaoAviso('ligar')">Ligar em ${esteAqui}</button>`;

  C.innerHTML = `
    <div class="av-estado ${ligado?'on':''}">
      <i></i><div><b>${esteAqui.replace(/^este /,'Este ')}: ${ligado?'ligado':'desligado'}</b>
      <small>${ligado ? 'Você recebe lembrete de prazo aqui.' : trava ? 'Ainda não dá pra ligar — veja o que falta abaixo.' : 'Toque em “Ligar” pra receber lembrete de prazo aqui.'}</small></div>
    </div>
    ${trava ? `<p class="av-trava">${trava}</p>` : ''}
    <p style="font-size:12.5px;line-height:1.5;opacity:.75;margin:12px 0 0">
      O aviso é <b>por aparelho</b>, não por conta. Ligar aqui não liga no seu celular —
      lá você precisa abrir a pontodot e ligar também, uma vez só.</p>
    ${outros.length ? `<div class="av-outros"><span>Outros aparelhos seus</span>
      ${outros.map(a=>`<i>${esc(nomeAparelho(a))}</i>`).join('')}</div>` : ''}
    <div id="avRecado" class="av-recado" style="display:none"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">${botao}
      <button class="btn" onclick="pintarAvisos()">Conferir de novo</button></div>
    <details class="av-tec"><summary>detalhes técnicos</summary><pre>${esc([
      'navegador sabe receber: sim',
      'permissão: ' + permissao,
      'service worker: ' + (temSW ? 'registrado' : 'não registrado'),
      'assinatura aqui: ' + (sub ? sub.endpoint.replace(/^https?:\/\/([^/]+).*/,'$1') : 'nenhuma'),
      'chaves no servidor: ' + (servidor ? (servidor.configurado ? 'ok' : 'faltando') : 'não consultei'),
      'aparelhos no total: ' + (servidor ? servidor.quantos : '?'),
    ].join('\n'))}</pre></details>`;
}
async function acaoAviso(qual){
  avRecado(qual === 'testar' ? 'Mandando…' : 'Um instante…');
  try {
    if (qual === 'ligar')    { await ligarAvisos(false, true); avRecado('Pronto. Este aparelho está ligado.', 'var(--verde)'); }
    if (qual === 'desligar') { await desligarAvisos(true);     avRecado('Desligado neste aparelho.'); }
    if (qual === 'testar')   { const j = await pushFala('testar');
      avRecado(`Mandei pra ${j.enviados} aparelho${j.enviados>1?'s':''}. Se não aparecer em 10s, o aparelho pode estar com aviso mudo.`, 'var(--verde)'); }
  } catch(e){ avRecado('Não deu: ' + e.message, 'var(--laranja)'); }
  const r = document.getElementById('avRecado'), txt = r ? r.textContent : '', cor = r ? r.style.color : '';
  await pintarAvisos();
  if (txt) avRecado(txt, cor);
}
/** O convite: uma faixa fina no chat, uma vez só, com um botão. No
 *  celular não existe botão direito — sem isso, ninguém liga o aviso. */
function htmlConviteAviso(){
  try {
    if (!window.REAL || !pushDaPra()) return '';
    if (Notification.permission === 'granted') return '';
    try { if (localStorage.getItem('sd_aviso_nao') === '1') return ''; } catch(e){}
    const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const instalado = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (iOS && !instalado) return `<div class="conv-aviso">
        <span>Pra receber lembrete de prazo no iPhone: <b>Compartilhar → Adicionar à Tela de Início</b>.</span>
        <button onclick="dispensarAviso()" aria-label="Dispensar">✕</button></div>`;
    return `<div class="conv-aviso">
        <span>Quer que eu te lembre dos prazos aqui no aparelho?</span>
        <button class="ca-sim" onclick="ligarAvisos();dispensarAviso()">Quero</button>
        <button onclick="dispensarAviso()" aria-label="Dispensar">✕</button></div>`;
  } catch(e){ return ''; }   // enfeite NUNCA derruba a conversa
}
function dispensarAviso(){ try{ localStorage.setItem('sd_aviso_nao','1'); }catch(e){} render(); }
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2600); }
// o teclado do celular não empurra a barra pra debaixo do mundo:
// a gente mede o que o olho VÊ (visualViewport) e manda a cena caber nisso.
function medirAltura(){
  const vv = window.visualViewport;
  const h = vv ? vv.height : window.innerHeight;
  document.documentElement.style.setProperty('--vh', h + 'px');
  // o iOS às vezes empurra a janela pra cima junto com o teclado: devolve pro lugar
  if (window.scrollY) window.scrollTo(0, 0);
  if (chat){ const c = document.getElementById('rolo'); if (c) c.scrollTop = c.scrollHeight; }
}
// avatar de verdade quando existe; iniciais quando não
function avatarImg(nome, url, s=30){
  if (url) return `<img src="${url}" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover;flex-shrink:0" alt="">`;
  return `<span class="av" style="width:${s}px;height:${s}px;border-radius:50%;display:grid;place-items:center;font-size:${Math.round(s/3)}px;font-weight:700;flex-shrink:0;border:.5px solid rgba(127,127,127,.45)">${(nome||'?').split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase()}</span>`;
}
function clienteDe(nome){
  const n0 = String(nome || '').trim(); if (!n0) return null;
  const nz = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const sem = nz(n0.replace(/\s*[\[(][^\])]*[\])]\s*$/, ''));   // tira "[VF]" / "(Lançamento)" do fim
  const alvo = nz(n0);
  let c = clientesReais.find(x => nz(x.name) === alvo) || clientesReais.find(x => nz(x.name) === sem);
  if (c) return c;
  const pr = (window.PD_PRODS || []).find(p => nz(p.name) === alvo || nz(p.name) === sem);
  if (pr) { c = clientesReais.find(x => x.id === pr.client_id); if (c) return c; }
  const ord = [...clientesReais].sort((a, b) => (b.name || '').length - (a.name || '').length);
  return ord.find(x => nz(x.name).length > 2 && (alvo.startsWith(nz(x.name) + ' ') || alvo.startsWith(nz(x.name) + '-'))) || null;
}
function logoCliente(nome, s=30){
  const c = clienteDe(nome);
  if (c && c.logo_url) return `<img src="${c.logo_url}" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover;flex-shrink:0" alt="">`;
  const nm = (c && c.name) || nome;
  return `<span class="av" style="width:${s}px;height:${s}px;border-radius:50%;display:grid;place-items:center;font-size:${Math.round(s/3)}px;font-weight:700;flex-shrink:0;background:${c?.color||'rgba(127,127,127,.25)'};color:#fff">${(nm||'?').slice(0,2).toUpperCase()}</span>`;
}
function temSupa(){ return typeof window.supabase !== 'undefined' && /^https?:/.test(location.protocol); }
function mostrarLogin(){
  try { if (sessionStorage.getItem('sd_sem_acesso')){ sessionStorage.removeItem('sd_sem_acesso'); setTimeout(()=>toast('Seu acesso está desabilitado. Fale com o administrador.'), 600); } } catch(e){}
  if ($('#loginVeu')) return;
  // sem sessão: o endereço abre a home pública (o ícone redondo de lá entra na plataforma)
  try { sessionStorage.setItem('pd_visitante','1'); } catch(e){}
  if (!/[?&]login=1/.test(location.search)) { location.replace('/'); return; }   // a home pública mora no endereço principal
  const st = document.createElement('style'); st.textContent = LOGIN_CSS; document.head.appendChild(st);
  const d = document.createElement('div'); d.className = 'login-veu'; d.id = 'loginVeu';
  d.innerHTML = `<form class="login-cx" onsubmit="event.preventDefault();fazerLogin()">
    <img src="/pd/escola/logo-pontodot.svg" alt="pontodot" style="height:30px;width:auto;align-self:center;margin:4px 0 10px"
      onerror="this.outerHTML='<h2 style=&quot;text-align:center&quot;>pontodot</h2>'">
    <p style="text-align:center">Entra com o mesmo acesso de sempre.</p>
    <input id="lgEmail" name="username" type="email" placeholder="e-mail" autocomplete="username" autocapitalize="off" spellcheck="false">
    <div style="position:relative;display:flex">
      <input id="lgSenha" name="password" type="password" placeholder="senha" autocomplete="current-password" style="flex:1;padding-right:70px">
      <button type="button" id="lgOlho" onclick="lgVerSenha()" tabindex="-1"
        style="position:absolute;right:6px;top:50%;transform:translateY(-50%);padding:6px 10px;font-size:12px;opacity:.65;cursor:pointer;background:none;border:0;color:inherit">mostrar</button>
    </div>
    <div class="login-err" id="lgErr"></div>
    <button class="btn-entrar" type="submit">Entrar</button>
    <a href="#" onclick="event.preventDefault();lgEsqueci()" style="text-align:center;font-size:12.5px;opacity:.7;text-decoration:underline;margin-top:2px">Esqueci a senha</a>
    <p class="login-legal">NOVA HORDA SERVICOS &amp; NEGOCIOS LTDA · CNPJ 43.383.376/0001-35<br>
      <a href="/privacidade.html" target="_blank" rel="noopener">Privacidade</a> · <a href="/termos.html" target="_blank" rel="noopener">Termos</a></p></form>`;
  document.body.appendChild(d);
  setTimeout(()=>$('#lgEmail')?.focus(), 80);
  if (/[?&]esqueci=1/.test(location.search)) setTimeout(() => { const e = $('#lgErr'); if (e) e.textContent = 'Escreve o seu e-mail e clica em "Esqueci a senha": te mando o link pra criar uma senha nova.'; }, 120);
}
function lgVerSenha(){
  const i = $('#lgSenha'), b = $('#lgOlho'); if (!i) return;
  const ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; if (b) b.textContent = ver ? 'ocultar' : 'mostrar';
}
async function lgEsqueci(){
  const em = ($('#lgEmail').value || '').trim(), err = $('#lgErr');
  if (!em){ err.textContent = 'Escreve o seu e-mail aí em cima e clica de novo em "Esqueci a senha".'; return; }
  err.textContent = '';
  let error = null, aviso = '';
  try { const r = await fetch('/pd-senha.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em }) }); const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) error = { message: j.error || ('HTTP ' + r.status) }; aviso = j.aviso || ''; } catch(e){ error = e; }
  err.style.color = error ? '' : '#2e7d32';
  err.textContent = error ? ('Não rolou: ' + error.message) : (aviso || 'Pronto! Te mandei um e-mail com o link pra criar uma senha nova. Olha também o spam.');
}
async function fazerLogin(){
  $('#lgErr').textContent = '';
  const { data, error } = await sbR.auth.signInWithPassword({ email: $('#lgEmail').value.trim(), password: $('#lgSenha').value });
  if (error){ $('#lgErr').textContent = 'Não rolou: ' + error.message; return; }
  $('#loginVeu')?.remove();
  try { pdAbertura(true); } catch(e){}      // logo grande sobre a imagem da IA, como transição pra capa
  entrarReal(data.session);
}
// ---- CANCELAR A CONTA: dupla checagem, 30 dias para voltar ----
function abrirCancelarConta(){
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:24px 22px 20px;max-width:460px;margin:0 auto">
    <h3 style="margin:0 0 4px;font-size:21px;font-weight:400">Cancelar a sua conta?</h3>
    <div class="nota" style="margin:0 0 12px">Isso é diferente de desconectar. Leia antes de seguir.</div>
    <div style="font-size:13.5px;line-height:1.55">
      <p style="margin:0 0 8px">Ao cancelar, você <b>perde o acesso</b> à plataforma: tarefas, conversas, a sua IA e tudo o que ela aprendeu com você.</p>
      <p style="margin:0 0 8px">Nada é apagado na hora. Você tem <b>30 dias</b> para voltar: é só entrar de novo e reativar, e tudo volta como estava, com o histórico.</p>
      <p style="margin:0">Passados os 30 dias, a conta é excluída de vez e a sua IA deixa de existir.</p></div>
    <label style="display:flex;gap:9px;align-items:flex-start;margin:14px 0 4px;font-size:13px;cursor:pointer"><input type="checkbox" id="cancCiente" style="margin-top:3px" onchange="$('#cancSegue').disabled=!this.checked">
      <span>Entendi e quero continuar.</span></label>
    <div style="display:flex;gap:8px;margin-top:14px"><button class="btn" style="flex:1" onclick="fecharJanela()">Voltar</button>
      <button class="btn" id="cancSegue" style="flex:1;color:#b91c1c" disabled onclick="cancelarContaSenha()">Continuar</button></div></div>`);
}
function cancelarContaSenha(){
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:24px 22px 20px;max-width:460px;margin:0 auto">
    <h3 style="margin:0 0 4px;font-size:21px;font-weight:400">Confirme com a sua senha</h3>
    <div class="nota" style="margin:0 0 12px">Última checagem. Digite a senha e a palavra CANCELAR.</div>
    <input id="cancSenha" type="password" placeholder="sua senha" autocomplete="current-password" style="width:100%;padding:12px 14px;border-radius:12px;border:.5px solid rgba(127,127,127,.5);background:transparent;color:inherit;font-size:15px;margin-bottom:8px">
    <input id="cancPalavra" type="text" placeholder="digite CANCELAR" autocomplete="off" style="width:100%;padding:12px 14px;border-radius:12px;border:.5px solid rgba(127,127,127,.5);background:transparent;color:inherit;font-size:15px">
    <div id="cancErr" class="nota" style="color:#DB2777;min-height:16px;margin-top:8px"></div>
    <div style="display:flex;gap:8px;margin-top:6px"><button class="btn" style="flex:1" onclick="fecharJanela()">Voltar</button>
      <button class="btn" style="flex:1;color:#b91c1c" onclick="cancelarContaFinal()">Cancelar a minha conta</button></div></div>`);
  setTimeout(()=>$('#cancSenha')?.focus(), 80);
}
async function cancelarContaFinal(){
  const err = m => { const e = $('#cancErr'); if (e) e.textContent = m; };
  const senha = $('#cancSenha')?.value || '', pal = ($('#cancPalavra')?.value || '').trim().toUpperCase();
  if (!senha) return err('Digite a senha.');
  if (pal !== 'CANCELAR') return err('Digite a palavra CANCELAR.');
  const r1 = await sbR.auth.signInWithPassword({ email: perfil.email, password: senha });
  if (r1.error) return err('A senha não confere.');
  const { error } = await sbR.rpc('pd_cancelar_conta');
  if (error) return err(error.message.includes('pd_cancelar') ? 'Rode o migration_v75_cancelar_conta.sql no Supabase.' : error.message);
  try { await sbR.auth.signOut(); } catch(e){}
  try { sessionStorage.setItem('sd_cancelada', '1'); } catch(e){}
  location.reload();
}
// conta cancelada que volta a entrar: dentro dos 30 dias, pode reativar
function telaContaCancelada(){
  const st = document.createElement('style'); st.textContent = LOGIN_CSS; document.head.appendChild(st);
  const exc = perfil.exclusao_em ? new Date(perfil.exclusao_em) : null, dentro = exc && exc > new Date();
  const d = document.createElement('div'); d.className = 'login-veu'; d.id = 'cancVeu';
  d.innerHTML = `<div class="login-cx" style="text-align:center">
    <h2>${dentro ? 'Sua conta está cancelada' : 'O prazo acabou'}</h2>
    <p style="margin:0;font-size:13px;line-height:1.5">${dentro
      ? `Ela será excluída de vez em <b>${exc.toLocaleDateString('pt-BR')}</b>. Reative agora e tudo volta como estava: histórico, conversas e a sua IA.`
      : 'Passaram os 30 dias e a conta está marcada para exclusão. Fale com a administração.'}</p>
    <div class="login-err" id="reaErr"></div>
    ${dentro ? `<button class="btn-entrar" onclick="reativarConta()">Reativar minha conta</button>` : ''}
    <button class="btn-sec" onclick="sairConta()">Log Off PD</button></div>`;
  document.body.appendChild(d);
}
async function reativarConta(){
  const { error } = await sbR.rpc('pd_reativar_conta');
  if (error){ const e = $('#reaErr'); if (e) e.textContent = error.message; return; }
  location.reload();
}
async function sairConta(){ try{ await sbR.auth.signOut(); }catch(e){} location.href = '/?login=1'; }
   // sair cai na tela de entrar, não na home pública

async function bootReal(){
  if (!temSupa()) return;
  try {
    sbR = window.supabase.createClient(SB_URL, SB_KEY);
    // sessão que morre não fica muda: avisa e volta pra entrada
    sbR.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && window.REAL){ try { toast('Sua sessão expirou — entre de novo.'); } catch(e){} setTimeout(() => location.reload(), 1800); } });
    // voltou pra aba (ou o computador acordou): confere e renova o login na hora
    document.addEventListener('visibilitychange', () => { if (!document.hidden && window.REAL){ sbR.auth.getSession().catch(()=>{}); } });
    const { data:{ session } } = await sbR.auth.getSession();
    if (!session) { mostrarLogin(); try { if (sessionStorage.getItem('sd_cancelada')){ sessionStorage.removeItem('sd_cancelada'); setTimeout(()=>toast('Conta cancelada. Você tem 30 dias para voltar: é só entrar e reativar.'), 600); } } catch(e){} return; }
    await entrarReal(session);
  } catch(e){ console.warn('[go-live] demo:', e.message); }
}
async function prefsPuxar(){
  const { data, error } = await sbR.from('profiles').select('prefs').eq('id', perfil.id).maybeSingle();
  if (error) { if (/prefs|column/i.test(error.message)) console.warn('[prefs] rode o SQL v144'); return false; }
  prefsServ = (data && data.prefs && typeof data.prefs === 'object') ? data.prefs : {};
  let mudou = false;
  for (const k of PREFS_CHAVES){
    if (!(k in prefsServ)) continue;
    const v = prefsServ[k]; const atual = localStorage.getItem(k);
    if (v === null){ if (atual !== null){ localStorage.removeItem(k); mudou = true; } }
    else if (atual !== v){ localStorage.setItem(k, v); mudou = true; }
  }
  // o que só existe aqui (primeira vez) sobe
  const falta = PREFS_CHAVES.filter(k => !(k in prefsServ) && localStorage.getItem(k) !== null);
  if (falta.length) prefsSubir();
  return mudou;
}
function prefsSubir(){
  clearTimeout(prefsT);
  prefsT = setTimeout(async () => {
    if (!window.REAL || !perfil || !sbR || prefsServ === null) return;
    const p = {}; for (const k of PREFS_CHAVES) p[k] = localStorage.getItem(k);   // null = apagada
    // o modelo novo guarda as escolhas dele no mesmo campo (pd_novo): não apagar
    try { const r = await sbR.from('profiles').select('prefs').eq('id', perfil.id).maybeSingle(); const n = r.data && r.data.prefs && r.data.prefs.pd_novo; if (n) p.pd_novo = n; } catch(e){}
    try { await sbR.from('profiles').update({ prefs: p }).eq('id', perfil.id); prefsServ = p; } catch(e){}
  }, 900);
}
function prefsVigiar(){   // qualquer gravação local de uma chave "da pessoa" vai pro servidor
  if (window._prefsVigiando) return; window._prefsVigiando = true;
  const si = Storage.prototype.setItem, ri = Storage.prototype.removeItem;
  Storage.prototype.setItem = function(k, v){ si.call(this, k, v); if (this === localStorage && PREFS_CHAVES.includes(k)) prefsSubir(); };
  Storage.prototype.removeItem = function(k){ ri.call(this, k); if (this === localStorage && PREFS_CHAVES.includes(k)) prefsSubir(); };
}
async function entrarReal(session){
  const { data: p } = await sbR.from('profiles').select('*').eq('id', session.user.id).single();
  perfil = p || { id: session.user.id, name: 'SD' };
  if (perfil.cancelada_em){ telaContaCancelada(); return; }
  if (perfil.active === false){   // acesso desabilitado pelo admin: sai e avisa
    try { await sbR.auth.signOut(); } catch(e){}
    mostrarLogin();
    setTimeout(()=>toast('Seu acesso está desabilitado. Fale com o administrador.'), 600);
    return;
  }
  // PREFERÊNCIAS SÃO DA PESSOA, NÃO DO NAVEGADOR: layout dos gadgets, carinha da IA, fundo, tema, filtros…
  // moram em profiles.prefs (SQL v144). Ao entrar: o servidor vence; ao mudar: sobe. Trocou de conta no aparelho: limpa e recarrega.
  try {
    const ant = localStorage.getItem('sd_uid');
    const trocou = ant !== perfil.id || localStorage.getItem('sd_limpo') !== 'v333';   // uma vez por versão: o cache antigo não tinha dono
    try { localStorage.setItem('sd_limpo', 'v333'); } catch(e){}
    if (trocou){   // sem dono registrado (ou dono diferente): nada do que está local é desta pessoa
      Object.keys(localStorage).filter(k => (k.startsWith('sd_') || k.startsWith('pd_')) && !['pd_espaco', 'sd_limpo'].includes(k)).forEach(k => localStorage.removeItem(k));
      localStorage.setItem('sd_uid', perfil.id);
    }
    const mudou = await prefsPuxar();          // servidor → navegador (só grava o que estiver diferente)
    if (trocou || mudou){   // no máximo UM recarregamento por minuto: se servidor e navegador não se entenderem, a página segue em vez de piscar sem parar
      const agora = Date.now(), ult = Number(sessionStorage.getItem('sd_prefs_reload') || 0);
      if (agora - ult > 60000){ sessionStorage.setItem('sd_prefs_reload', String(agora)); location.reload(); return; }
    }
  } catch(e){}
  prefsVigiar();
  if (perfil.role === 'client') try { carregarCapasCatum(); } catch(e){}
  // outra aba trocou de conta (ex.: criou senha pra outra pessoa): esta aba acompanha
  window.addEventListener('storage', e => { try { if (!e.key || !/-auth-token$/.test(e.key) || !window.REAL) return; const j = JSON.parse(e.newValue || 'null'); const id = j && j.user && j.user.id; if (id && perfil && id !== perfil.id) location.reload(); } catch(_){} });
  window.REAL = true;
  setTimeout(() => { try { catIniciar(); } catch(e){} }, 2500);
  setTimeout(() => { try {
    if (perfil.role === 'client') window.PD_TOUR = (window.PD_TOUR_CLI || []).slice();   // o cliente tem o tour dele, com a Gigi
    else window.PD_TOUR = (window.PD_TOUR || []).filter(k => !['zap','escola'].includes(k));   // Zap e Escola das IAs não entram no tour da equipe
    ajudaPrimeiraVez();
  } catch(e){} }, 1800);
  $('#cluster')?.classList.add('on');
  if (perfil.role === 'client'){ const cf = $('#cfgArea'); if (cf) cf.style.display = 'none'; }
  { const ad = $('#clAdmin'); if (ad) ad.style.display = ''; }   // o menu é de todo mundo: Conectar IAs e Painel são de qualquer usuário; os itens de admin continuam só para admin
  sbR.from('profiles').select('id,name,avatar_url,client_id,team_key,verso_mobile,presence_status,presence_at,funcoes,eh_ia,active')
    .then(r => r.error ? sbR.from('profiles').select('id,name,avatar_url,client_id,team_key,verso_mobile,presence_status,presence_at,funcoes') : r)   // antes do SQL v203
    .then(r => r.error ? sbR.from('profiles').select('id,name,avatar_url,client_id,team_key,verso_mobile,presence_status,presence_at') : r)
    .then(r => r.error ? sbR.from('profiles').select('id,name,avatar_url,client_id,team_key,verso_mobile') : r)
    .then(r => r.error ? sbR.from('profiles').select('id,name,avatar_url,client_id') : r)
    .then(({data}) => {
    PERFIS = (data || []).filter(x => !(x.eh_ia && x.active === false));
    iasRespCarrega();   // IA que saiu da equipe some das listas
    try { if (sessionStorage.getItem('pd_abrir') === 'campanhas') { sessionStorage.removeItem('pd_abrir'); setTimeout(() => { try { abrirTodasCampanhas(); } catch(e){} }, 700); } } catch(e){}   // vem do modelo novo (criar ou editar campanha)
    try { if (sessionStorage.getItem('pd_abrir') === 'ias') { sessionStorage.removeItem('pd_abrir'); setTimeout(() => { try { abrirIAs(); } catch(e){} }, 700); } } catch(e){}   // veio pelo link pontodot.ai/conectar-ia
    const n = [...new Set(PERFIS.filter(x => !x.eh_ia).map(x=>(x.name||'').split(' ')[0].toUpperCase()).filter(Boolean))];   // IA entra no seletor pela chave dela (IAS_RESP), não pelo primeiro nome
    if (n.length) EQUIPE = n;
    const ini = (perfil && perfil.name) ? perfil.name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase() : 'SD';
    const b = $('#btnPerfilVerso'); if (b) b.textContent = ini;
    try { pintaPilha(); carregaMinhasIAs(); } catch(e){ const av = $('#clAv'); if (av) av.innerHTML = perfil && perfil.avatar_url ? `<img src="${perfil.avatar_url}" alt="">` : ini; }
    const u = $('#userTop');
    if (u){
      u.innerHTML = perfil && perfil.avatar_url
        ? `<img src="${perfil.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" alt="">`
        : ini;
      u.classList.remove('oculto');
    }
  }).catch(()=>{});
  fetch(EDGE_IA, { method:'OPTIONS' }).then(r => { window.IA_ON = r.ok; render(); }).catch(()=>{});
  const lendoIA = carregarJeitoDoServidor();
  await carregarReal();
  await lendoIA;                 // a saudação já sai com a IA certa
  carregarThreadsSalvas();
  saudacaoDaSD();
  setTimeout(recomendacaoSemanal, 9000);
  setTimeout(() => { try { if (window.REAL && perfil && !ehCliente() && String(perfil.zap||'').replace(/\D/g,'').length < 10){ toast('Cadastro incompleto: falta o seu WhatsApp. Informe agora.'); abrirPerfil(); } } catch(e){} }, 4000);
  // a Escola das IAs entra na área de trabalho do admin (uma vez; depois é escolha dele)
  try { if (ehAdmin() && !localStorage.getItem('sd_escola_add')){ localStorage.setItem('sd_escola_add','1'); if (!meusGadgets.includes('escola')){ meusGadgets = [...meusGadgets, 'escola']; salvarGadgets(); renderBoard(); } } } catch(e){}
  // voltou da Meta: abre os Anúncios já atualizados
  if (window._retornoMeta && window._retornoMeta.m === 'ok'){
    if (!meusGadgets.includes('anuncios')){ meusGadgets = [...meusGadgets, 'anuncios']; salvarGadgets(); }
    gadsAbertos.anuncios = true; ADS.em = 0; carregarAds(true);
  }
  if (location.hash === '#leads'){ carregarAds(true).then(() => abrirLeads()); history.replaceState(null, '', location.pathname); }
  if (location.hash === '#publicacao' || location.hash === '#relatorios'){
    if (!meusGadgets.includes('publicacao')){ meusGadgets = [...meusGadgets, 'publicacao']; salvarGadgets(); }
    gadsAbertos.publicacao = true; carregarPub(true); history.replaceState(null, '', location.pathname);
  }
  // o SD completo carrega no fundo: a ponte do Drive e o verso ficam prontos antes do primeiro giro
  setTimeout(()=>{ const go = ()=>{ try { prepararVersoApp(); } catch(e){} }; if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 4000 }); else go(); }, 6000);   // só quando o navegador está folgado, sem competir com a abertura
  const _bg = ()=>{ try { carregarPub(); carregarAds(); } catch(e){} };
  setTimeout(_bg, 2500);
  setTimeout(()=>{ try { falarNome(); carregarFundos(); } catch(e){} }, 3200);
  setInterval(()=>{ if (document.hidden) return; carregarReal().catch(()=>{}); carregarThreadsSalvas(); _bg(); }, 60000);
  if (perfil && ['admin','team'].includes(perfil.role)) {
    setTimeout(roboLote, 8000);
    setInterval(()=>{ if (!document.hidden) roboLote(); }, 90000);
    // o ALARME: pisca e apita até alguém cuidar
    if (window.PDCARD) PDCARD.vigiarAlarmes(sbR, perfil, { abrir: (l, a) => {
      if (!l && a && /^WhatsApp de/.test(a.titulo || '')) l = 'avisos:';
      if (!l) return;
      if (l.startsWith('avisos:')) {
        const k = l.slice(7), vai = n => { try {
          const w = (document.documentElement.classList.contains('app-movel') ? $('#appMovelFrame') : $('#appFrame'))?.contentWindow;
          if (w && w.abrirAvisos) { w.abrirAvisos().then(()=>{ if (k && w.avAbre) w.avAbre(k); }); return true; }
        } catch(e){} return false; };
        if (!vai()) { try { abrirAppMovel(); } catch(e){} setTimeout(vai, 2000); }
      }
      else if (l.startsWith('task:')) abrirTarefaReal(l.slice(5));
      else if (l.startsWith('/') || l.startsWith(location.origin)) location.href = l;
    }});
  }
}
