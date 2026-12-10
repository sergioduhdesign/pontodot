// Pontodot · Verso, lembretes, WhatsApp e aprovações (funções). Saiu do index.html na divisão por assunto; edite aqui.
// ---------- o verso ----------
// No celular o SD completo fica DESLIGADO: ele é desenhado pra tela
// grande e, no dedo, atrapalha mais do que ajuda. O admin libera pra si
// e pra quem quiser, pessoa por pessoa (profiles.verso_mobile).
function versoLiberado(){ return ehDesk(); }
   // no celular o verso não abre, para ninguém
function ehAdmin(){
  return !!(perfil && (perfil.is_admin || perfil.role === 'admin' || /sergio|sérgio/i.test(perfil.name||'')));
}
// CLIENTE: a home dele é só o que ele precisa (aprovar, pedir, falar com a Gigi e com a equipe). Sem ovo, sem escola, sem configurar.
function ehCliente(){ return !!(window.REAL && perfil && perfil.role === 'client'); }
// QUEM O CLIENTE VÊ: por padrão ninguém da equipe. Só as outras pessoas do PRÓPRIO cliente e quem o admin liberou marcando a função Atendimento.
function equipeParaMim(){
  if (!ehCliente()) return PERFIS.filter(p => p.name && !p.client_id);
  const cid = perfil && perfil.client_id;
  return PERFIS.filter(p => p.name && perfil && p.id !== perfil.id && ((p.client_id && p.client_id === cid) || (!p.client_id && (p.funcoes || []).includes('atendimento'))));
}
   // as conectoras: quem pode atender um cliente
function iaDoCliente(){ const v = String((window.CLIENTE_ROW && CLIENTE_ROW.ia_zap) || '').toLowerCase(); return IAS_ATENDIMENTO.includes(v) ? v : 'gigi'; }
function jeitoDoCliente(){ return { personagem: iaDoCliente(), apelido: null, confirmado: true, respostas: {}, diretas: {}, versao: 'cliente', em: null, uid: perfil && perfil.id }; }
async function trocarAtendimento(id){
  if (!ehCliente() || !IAS_ATENDIMENTO.includes(id) || !perfil.client_id) return;
  if (perfil.coringa && perfil.client_id !== perfil.coringa_casa){ toast('No modo coringa você vê como o cliente, mas não troca a IA dele.'); return; }
  try { const { error } = await sbR.from('clients').update({ ia_zap: id }).eq('id', perfil.client_id); if (error) throw error;
    window.CLIENTE_ROW = Object.assign(window.CLIENTE_ROW || {}, { ia_zap: id }); jeito = jeitoDoCliente(); fecharJanela(); render(); toast('Agora quem te atende é ' + (personagemAtual()?.name || id) + ' — aqui e no WhatsApp.');
  } catch(e){ toast('Não consegui trocar: ' + (e.message || e)); }
}
function abrirAtendimento(){
  const cs = (UNIVERSO?.characters || []).filter(c => IAS_ATENDIMENTO.includes(c.id)), atual = iaDoCliente();
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:22px 20px 18px;max-width:520px;margin:0 auto">
    <h3 style="margin:0 0 4px;font-size:20px;font-weight:400">Quem te atende</h3>
    <div class="nota" style="margin:0 0 14px">A IA que cuida de você aqui e no WhatsApp. Todas conhecem a sua empresa; muda o jeito de conversar.</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px">
      ${cs.map(c => `<button onclick="trocarAtendimento('${c.id}')" style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 8px;border-radius:14px;border:1.5px solid ${c.id === atual ? 'currentColor' : 'rgba(127,127,127,.25)'};background:transparent;color:inherit;cursor:pointer">
        <img src="${fotoDe(c,'avatar')}" alt="" style="width:64px;height:64px;border-radius:50%;object-fit:cover;background:${esc(c.appearance?.avatar_background || '#333')}">
        <b style="font-size:13px">${esc(c.name)}</b><small style="font-size:10.5px;opacity:.7;text-align:center;line-height:1.3">${esc(c.title || c.role || '')}</small>${c.id === atual ? '<small style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.6">atual</small>' : ''}
      </button>`).join('')}
    </div></div>`);
}
function avisarVersoMobile(){
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:26px 22px 20px;text-align:center">
    <h3 style="margin:0 0 8px;font-size:21px;font-weight:400">Desculpe, esse lado fica no desktop</h3>
    <p style="margin:0 0 6px;font-size:14px;line-height:1.55">Na PD, o seu acesso é restrito à gestão essencial da pontodot.</p>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.55;opacity:.8">O verso, com o fluxo, os quadros e o admin, é muito melhor no seu computador.</p>
    <button class="btn" style="width:100%;min-height:46px;justify-content:center" onclick="fecharJanela()">Entendi</button>
    <p style="margin:14px 0 0;font-size:12.5px;opacity:.65">Aqui na PD, peça no campo o que você precisa: a sua IA resolve.</p></div>`);
}
async function liberarVersoMobile(abrir){
  try { await sbR.from('profiles').update({ verso_mobile: true }).eq('id', perfil.id); perfil.verso_mobile = true; }
  catch(e){ toast('Não consegui guardar: ' + e.message); }
  fecharJanela();
  if (abrir) setTimeout(virar, 120);
}
function abrirLiberarEquipe(){
  const gente = (PERFIS||[]).filter(p => p.name && !p.client_id);
  miniEscolha('Quem pode abrir a pontodot completa no celular',
    gente.map(p => `<button class="btn" style="min-height:40px" onclick="alternarVersoDe('${p.id}','${(p.name||'').replace(/'/g,'’')}',${p.verso_mobile?1:0})">
      ${p.verso_mobile?'✓ ':''}${esc(p.name.split(' ')[0])}</button>`).join('')
    || '<div class="nota">Equipe ainda carregando…</div>');
}
async function alternarVersoDe(id, nome, jaTem){
  try {
    await sbR.from('profiles').update({ verso_mobile: !jaTem }).eq('id', id);
    const p = (PERFIS||[]).find(x=>x.id===id); if (p) p.verso_mobile = !jaTem;
    toast(`${nome.split(' ')[0]} ${!jaTem?'pode':'não pode mais'} abrir a pontodot completa no celular.`);
  } catch(e){ toast('Não deu: ' + e.message); }
  fecharJanela();
}
// o campo da IA no verso copia, em pixels, o da frente: mesmo tamanho, mesmo lugar
function igualarIAVerso(){
  try {
    const m = $('#mundo'), pe = $('#vPe'), ro = document.querySelector('.frente .rodape');
    if (!pe || !ro || m.classList.contains('virado')) return;
    const r = ro.getBoundingClientRect(), v = $('#versoApp').getBoundingClientRect();
    if (r.width < 120 || r.height < 20) return;
    pe.style.width = Math.round(r.width) + 'px';
    pe.style.bottom = Math.max(6, Math.round(v.bottom - r.bottom)) + 'px';
  } catch(e){}
}
// a aba Histórico da frente leva ao app (onde o histórico mora) e abre a gaveta
// no celular o verso não abre: o histórico de ações vira uma folha da própria frente
async function abrirHistoricoMobile(){
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:20px 16px 16px"><div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:22px;font-weight:400">Histórico de ações</h3>
    <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div class="nota" style="margin:4px 0 10px">O que a equipe fez por último.</div><div id="histAcoes"><div class="nota">Carregando…</div></div></div>`, true);
  const alvo = () => document.getElementById('histAcoes');
  const ago = iso => { const m = Math.max(1, Math.round((Date.now() - new Date(iso)) / 60000)); return m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m/60)} h` : `há ${Math.round(m/1440)} d`; };
  try {
    if (!window.REAL || typeof sbR === 'undefined') throw new Error('sem conta');
    const [p, t] = await Promise.all([
      sbR.from('posts').select('body,created_at,profiles(name)').order('created_at',{ascending:false}).limit(15),
      sbR.from('tasks').select('id,action,created_at,profiles!tasks_created_by_fkey(name),clients(name)').order('created_at',{ascending:false}).limit(25) ]);
    const L = [];
    (p.data||[]).forEach(x => L.push({ d:x.created_at, n:x.profiles?.name||'Equipe', t:`publicou no feed: “${String(x.body||'').slice(0,70)}”`, ic:'💬' }));
    (t.data||[]).forEach(x => L.push({ d:x.created_at, n:x.profiles?.name||'Sistema', t:`criou “${String(x.action||'').slice(0,60)}”${x.clients?.name?' · '+x.clients.name:''}`, ic:'✅', id:x.id }));
    L.sort((a,b) => new Date(b.d) - new Date(a.d));
    alvo().innerHTML = L.length ? L.slice(0,30).map(x => `<button class="hist-item" ${x.id?`onclick="fecharJanela();abrirTarefaReal('${esc(x.id)}')"`:''}>
      <span class="hq">${(() => { const pf = (PERFIS || []).find(z => z.name === x.n); return pf && pf.avatar_url ? `<img src="${esc(pf.avatar_url)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : esc(String(x.n || '?').split(/\s+/).map(w => w[0]).join('').slice(0,2).toUpperCase()); })()}</span><span class="ht"><span class="h1" style="white-space:normal">${esc(x.n)} ${esc(x.t)}</span><span class="h2">${x.ic} ${ago(x.d)}</span></span></button>`).join('')
      : '<div class="nota">Nenhuma ação registrada ainda.</div>';
  } catch(e){ if (alvo()) alvo().innerHTML = '<div class="nota">Entre na conta para ver o histórico.</div>'; }
}
function abrirHistoricoDoApp(){
  if (!ehDesk()){ abrirHistoricoMobile(); return; }
  const vira = !$('#mundo').classList.contains('virado');
  if (vira) virarJa();
  setTimeout(()=>{ try { const w = $('#appFrame').contentWindow; if (w && w.toggleActivityDrawer) w.toggleActivityDrawer(); } catch(e){} }, vira ? 250 : 50);
}
// vira de uma vez, sem girar: usado por tudo que abre pelo menu e pelos atalhos.
// O giro fica só no botão do S, embaixo — é lá que a pessoa decide virar.
function virarJa(){
  const m = $('#mundo');
  m.classList.add('sem-giro');
  virar();
  void m.offsetWidth;
  setTimeout(()=>m.classList.remove('sem-giro'), 80);
}
function virar(){
  if (!$('#mundo').classList.contains('virado') && !versoLiberado()){ if (versoMovelLiberado()) abrirAppMovel(); else avisarVersoMobile(); return; }
  const m = $('#mundo');
  if (m.classList.contains('plano')) {        // sai do plano sem animar o salto
    m.style.transition = 'none';
    m.classList.remove('plano');
    void m.offsetWidth;
    m.style.transition = '';
  }
  igualarIAVerso();
  { const c = $('#cluster'); if (c){ c.classList.add('vira'); setTimeout(()=>c.classList.remove('vira'), 650); } }
  m.classList.toggle('virado');
  // a aba de conversas e o painel moram fora do mundo que gira: precisam
  // saber de que lado estão pra não aparecer com a cara do lado errado
  document.documentElement.classList.toggle('noVerso', m.classList.contains('virado'));
  if (m.classList.contains('virado')){ if (chat) modoChat(false); prepararVersoApp(); }
  else fecharConvVerso();
  clearTimeout(_planoTimer);                  // achata de novo quando o giro assenta
  _planoTimer = setTimeout(()=>m.classList.add('plano'), 1050);
}
// o verso é o SD completo (app.html), intocado, só com a pele nova injetada
function prepararVersoApp(){
  const f = $('#appFrame'), av = $('#vAviso');
  if (!f) return;
  if (!window.REAL){ if (av) av.classList.remove('oculto'); return; }
  if (av) av.classList.add('oculto');
  if (f.dataset.pronto) return;
  f.dataset.pronto = '1';
  const vestir = ()=>{ try {
    const d = f.contentDocument; if (!d) return;
    if (d.getElementById('mundo')){   // a sessão caiu e o app devolveu a entrada: nada de site dentro do site
      f.removeAttribute('src'); delete f.dataset.pronto;
      if (av){ av.textContent = 'A sessão caiu — entra de novo na frente e gira o S.'; av.classList.remove('oculto'); }
      return;
    }
    const tema = document.documentElement.classList.contains('dia') ? 'sdnovo-claro' : 'sdnovo';   // o app (verso) segue o botão dia/noite
    d.documentElement.setAttribute('data-theme', tema);
    d.documentElement.classList.add('sd-embutido');
    ['.header-right','#tab-admin-wrap'].forEach(sel => d.querySelectorAll(sel).forEach(e => e.style.setProperty('display','none','important')));
    // botão direito no verso: o mesmo menu da frente, e não o do navegador
    if (!d._pdCtx){ d._pdCtx = true;
      d.addEventListener('contextmenu', ev=>{
        if (!ehDesk()) return;
        if (ev.target.closest('input,textarea,select,a,[contenteditable="true"]')) return;
        ev.preventDefault();
        const r = f.getBoundingClientRect();
        abrirMenuCtx(r.left + ev.clientX, r.top + ev.clientY);
      });
      d.addEventListener('pointerdown', ()=>fecharMenuCtx(), true);
    }
    d.getElementById('splash-screen')?.remove();   // a capa é a frente; dentro do verso, direto ao app
    // clicou numa tarefa no app antigo → abre a NOSSA caixa, por cima do verso
    try {
      const w = f.contentWindow;
      if (w && typeof w.openDetail === 'function' && !w.__sdNovoHook){
        w.__openDetailOld = w.openDetail;
        w.openDetail = (tid)=>{ Promise.resolve()
          .then(()=>abrirTarefaReal(tid))
          .then(ok => { if (!ok) w.__openDetailOld(tid); })
          .catch(()=>{ try { w.__openDetailOld(tid); } catch(e){} }); };
        w.__sdNovoHook = 1;
      }
      // criar/editar tarefa no app antigo está aposentado: quem faz isso agora
      // é a conversa com a SD, que já monta o job com o conhecimento do cliente
      if (w && !w.__sdNovoCriar){
        w.__sdNovoCriar = 1;
        const paraOChat = (frase) => { try {
          virarJa();
          setTimeout(()=>{ modoChat(true);
            const c = $('#campo'); if (c){ c.value = frase; c.focus();
              try { c.setSelectionRange(c.value.indexOf('['), c.value.lastIndexOf(']')+1); } catch(e){} }
          }, 1100);
        } catch(e){} };
        if (typeof w.openNewTaskModal === 'function'){
          w.__openNewTaskOld = w.openNewTaskModal;
          w.openNewTaskModal = () => paraOChat('Job novo da [cliente]: [o que é], prazo [dia].');
        }
        if (typeof w.editTask === 'function'){
          w.__editTaskOld = w.editTask;
          w.editTask = () => { const id = w.activeTaskId;
            try { w.closeModal && w.closeModal('modal-detail'); } catch(e){}
            if (id) abrirTarefaReal(id); else paraOChat('O que você quer mudar?'); };
        }
      }
      // o campo "Fale comigo" sai da frente quando o app abre um modal próprio
      if (!f.dataset.vigiaModal){
        f.dataset.vigiaModal = '1';
        setInterval(()=>{ if (document.hidden) return; try {
          const dd = f.contentDocument; if (!dd) return;
          const aberto = !!dd.querySelector('.overlay.open');
          $('#vPe')?.classList.toggle('oculto', aberto);
          $('#cluster')?.classList.toggle('esc', aberto);
          if (aberto) fecharConvVerso();
        } catch(e){} }, 600);
      }
    } catch(e){}
    if (!d.getElementById('sdNovoSkin')){
      const l = d.createElement('link'); l.id='sdNovoSkin'; l.rel='stylesheet'; l.href='css/sd-novo-skin.css?v=67';
      d.head.appendChild(l);
    }
  } catch(e){} };
  f.addEventListener('load', ()=>{ vestir(); setTimeout(vestir, 1200); setTimeout(vestir, 3000); });
  f.src = 'app.html?v=' + encodeURIComponent(window.SD_VERSAO || Date.now());   // versão nova = app novo, sem depender de F5 forçado
}
function enviarVerso(){
  const v = $('#campoVerso').value.trim(); if (!v) return;
  limparCampo($('#campoVerso'));
  $('#vConversa').classList.remove('oculto');
  $('#campo').value = v;
  enviar(false, true);          // a conversa segue aqui no verso, sem girar
}
function fecharConvVerso(){ const v = $('#vConversa'); if (v) v.classList.add('oculto'); if (typeof encolherFaleVerso==='function') encolherFaleVerso(); }
function htmlPerfilPessoa(){
  const p = perfil || {}, nome = p.name || 'Você';
  const ini = nome.split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
  const cor = ['#2563eb','#7c3aed','#dc2626'][(nome.charCodeAt(0)||0) % 3];
  const foto = p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="${esc(nome)}">`
    : `<span style="width:100%;height:100%;display:grid;place-items:center;font-size:44px;font-weight:600;color:#fff;background:${cor}">${esc(ini)}</span>`;
  const FC = { direcao:'Direção criativa', estrategia:'Estratégia / planejamento', atendimento:'Atendimento', producao:'Gestão de projetos / produção', copy:'Copywriter', designer:'Designer', video:'Motion / editor de vídeo', som:'Sound designer / locução', foto3d:'Fotografia / 3D', social:'Social media', trafego:'Tráfego pago', webdev:'Web dev', gestao_equipe:'Gestão de equipe', comercial:'Comercial / vendas', prospeccao:'Prospecção de clientes' };
  const funcao = (p.funcoes || []).length ? (p.funcoes || []).map(k => FC[k] || k).join(' · ') : (ROTULO_FUNCAO[p.role] || p.role || '');   // o que a pessoa FAZ, não uma chave
  const aniv = p.birthday ? (()=>{ const d = new Date(String(p.birthday).slice(0,10)+'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR',{day:'2-digit',month:'long'}); })() : '';
  const desde = p.created_at ? new Date(p.created_at).toLocaleDateString('pt-BR',{month:'short',year:'numeric'}) : '';
  const abertas = (()=>{ try { return minhasAbertas().length; } catch(e){ return null; } })();
  const cli = p.client_id ? ((clientesReais||[]).find(c=>c.id===p.client_id)||{}).name : '';
  const IA = (()=>{ try { return temIA() ? personagemAtual() : null; } catch(e){ return null; } })();
  const dado = (r, v) => v ? `<div class="pf-d"><small>${r}</small><span>${esc(v)}</span></div>` : '';
  const site = p.site ? `<div class="pf-d"><small>Site</small><span><a href="${/^https?:/.test(p.site)?esc(p.site):'https://'+esc(p.site)}" target="_blank" rel="noopener">${esc(String(p.site).replace(/^https?:\/\//,''))}</a></span></div>` : '';
  return `<div class="mia pf"><div class="mia-ficha">
    <div class="mia-id">
      <div class="mia-cara pf-foto" onclick="trocarFotoPerfil()" title="Trocar foto" role="button" tabindex="0">${foto}<span class="pf-trocar">Trocar foto</span></div>
      <div class="mia-tx">
        <small>Eu sou</small><b class="mia-nome">${esc(nome)}</b>
        <small>Natureza</small><span class="mia-up">Humano terrestre</span>
        ${funcao ? `<small>Função</small><span class="mia-up">${esc(funcao)}</span>` : ''}
      </div>
    </div>
    <div class="mia-tarefas">
      <div class="pf-dados">
        ${dado('E-mail', p.email)}
        ${dado('Status', ROTULO_PRESENCA[p.presence_status] || (p.presence_status ? '' : 'Online'))}
        ${cli ? dado('Cliente', cli) : ''}${dado('Na PD desde', desde)}
        ${abertas != null ? dado('Tarefas abertas', String(abertas)) : ''}
      </div>
      <div class="pf-zap" style="margin:8px 0;padding:10px 12px;border-radius:10px;background:rgba(127,127,127,.12)">
        <label style="display:block;font-size:12px;margin-top:8px">Nome<input id="pfNome" type="text" value="${esc(p.name||'')}" placeholder="" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px"></label>
        <label style="display:block;font-size:12px;margin-top:8px">Bio<textarea id="pfBio" rows="2" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px">${esc(p.bio||'')}</textarea></label>
        <label style="display:block;font-size:12px;margin-top:8px">Aniversário<input id="pfAniv" type="date" value="${esc(String(p.birthday||"").slice(0,10)||'')}" placeholder="" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px"></label>
        <label style="display:block;font-size:12px;margin-top:8px">Contato<input id="pfContato" type="text" value="${esc(p.contact||'')}" placeholder="" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px"></label>
        <label style="display:block;font-size:12px;margin-top:8px">Rede 1<input id="pfSoc1" type="text" value="${esc(p.social1||'')}" placeholder="" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px"></label>
        <label style="display:block;font-size:12px;margin-top:8px">Rede 2<input id="pfSoc2" type="text" value="${esc(p.social2||'')}" placeholder="" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px"></label>
        <label style="display:block;font-size:12px;margin-top:8px">Site<input id="pfSite" type="text" value="${esc(p.site||'')}" placeholder="" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px"></label>
        <label style="display:block;font-size:12px;margin-top:8px">WhatsApp${ehCliente() ? '' : ' que você usa na plataforma'} ${ehCliente() ? '' : '<b style="color:#e5484d">*obrigatório</b>'}<input id="pfZap" type="text" value="${esc(p.zap||'')}" placeholder="+55 19 99999-0000" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;margin-top:3px"></label>
        <div class="faixa-fixa" style="margin-top:10px">
          <label style="display:flex;align-items:center;gap:6px;font-size:13px"><input type="checkbox" id="pfZapAtivo" ${p.zap_ativo?'checked':''}> Receber alertas</label>
          <button onclick="salvarPerfilInline()" style="margin-left:auto">Salvar</button>
        </div>
        <small id="pfZapMsg" style="display:block;margin-top:6px"></small>
      </div>
      <div class="mia-acoes">
        <button onclick="fecharJanela();verTodasMinhas()">Minhas tarefas</button>
        <button onclick="fecharJanela();abrirFundos()">Fundos</button>
        <button onclick="fecharJanela();abrirLembretes()" title="Lembretes" aria-label="Lembretes"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg> Lembretes</button>

      </div>
      <div class="pf-cancelar"><button onclick="abrirCancelarConta()">Cancelar minha conta</button></div>
    </div>
  </div></div>`;
}
// ---------------- LEMBRETES (os mesmos do zap: "me lembra toda segunda às 9h") ----------------
async function lembApi(corpo){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-lembretes.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(()=>({})); if(!r.ok || j.error) throw new Error(j.error || ('HTTP '+r.status)); return j;
}
async function abrirLembretes(){
  if (!window.REAL){ toast('Entra na conta primeiro.'); return; }
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="padding:16px;max-width:460px"><div style="display:flex;align-items:center;margin-bottom:8px"><b style="font-size:15px">Lembretes</b><button class="acao-cab" style="margin-left:auto" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
    <div id="lembLista" style="max-height:32vh;overflow:auto;font-size:13px">Carregando…</div>
    <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(127,127,127,.3)">
      <select id="lbPara" style="width:100%;box-sizing:border-box;margin-bottom:6px;padding:8px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit"><option value="">Para mim</option>${(PERFIS||[]).filter(x=>x.id!==perfil.id && !x.client_id).map(x=>`<option value="${esc(x.id)}">Para ${esc((x.name||'').split(' ')[0])}</option>`).join('')}</select>
      <input id="lbTexto" type="text" placeholder="O que lembrar" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit">
      <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
        <select id="lbRec" onchange="lembRecMuda()" style="padding:8px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit"><option value="nenhuma">Uma vez</option><option value="diaria">Todo dia</option><option value="dias_uteis">Dias úteis</option><option value="semanal">Toda semana</option><option value="mensal">Todo mês</option></select>
        <input id="lbQuando" type="datetime-local" style="padding:8px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit">
        <input id="lbHora" type="time" value="09:00" style="display:none;padding:8px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit">
        <select id="lbDow" style="display:none;padding:8px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit"><option value="1">Seg</option><option value="2">Ter</option><option value="3">Qua</option><option value="4">Qui</option><option value="5">Sex</option><option value="6">Sáb</option><option value="7">Dom</option></select>
        <input id="lbDom" type="number" min="1" max="31" value="1" style="display:none;width:64px;padding:8px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit">
        <button onclick="lembCriar()" aria-label="Adicionar lembrete" title="Adicionar" style="margin-left:auto;padding:8px 14px"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>
      <small id="lbMsg" style="display:block;margin-top:6px"></small>
    </div></div>`);
  lembLista();
}
function lembRecMuda(){
  const r = document.getElementById('lbRec').value, uma = r === 'nenhuma';
  document.getElementById('lbQuando').style.display = uma ? '' : 'none';
  document.getElementById('lbHora').style.display = uma ? 'none' : '';
  document.getElementById('lbDow').style.display = r === 'semanal' ? '' : 'none';
  document.getElementById('lbDom').style.display = r === 'mensal' ? '' : 'none';
}
async function lembLista(){
  const el = document.getElementById('lembLista'); if (!el) return;
  try {
    const { lembretes } = await lembApi({ acao:'listar' });
    el.innerHTML = lembretes.length ? lembretes.map(l => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(127,127,127,.18)"><div style="flex:1"><div>${esc(l.texto)}</div><small style="opacity:.7">${new Date(l.proximo).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'})} · ${REC_ROT[l.recorrencia]||''}${l.via==='zap'?' · pelo zap':''}</small></div><button onclick="lembCancelar(${l.id})" aria-label="Cancelar lembrete" title="Cancelar" style="opacity:.7">✕</button></div>`).join('') : '<small style="opacity:.7">Nenhum lembrete. Pelo zap também vale: "me lembra toda segunda às 9h de ver os posts".</small>';
  } catch(e){ el.innerHTML = '<small>Não carreguei: ' + esc(e.message) + '</small>'; }
}
async function lembCriar(){
  const g = id => document.getElementById(id).value, m = document.getElementById('lbMsg'), r = g('lbRec');
  const corpo = { acao:'criar', texto:g('lbTexto').trim(), recorrencia:r, para_id:g('lbPara') };
  if (r === 'nenhuma') corpo.quando = g('lbQuando').replace('T',' '); else { corpo.hora = g('lbHora'); corpo.dow = +g('lbDow'); corpo.dom = +g('lbDom'); }
  try { await lembApi(corpo); document.getElementById('lbTexto').value = ''; m.textContent = 'Marcado ✓'; lembLista(); }
  catch(e){ m.textContent = e.message; }
}
async function lembCancelar(id){ try { await lembApi({ acao:'cancelar', id }); lembLista(); } catch(e){ toast(e.message); } }
async function trocarFotoPerfil(){
  if (!window.REAL || !perfil){ toast('Entra na conta primeiro.'); return; }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    try {
      toast('Enviando a foto…');
      const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Não consegui ler o arquivo.')); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Esse arquivo não é uma imagem que eu consiga abrir (use JPG ou PNG).')); im.onload = () => { const L = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(im, (im.naturalWidth - L) / 2, (im.naturalHeight - L) / 2, L, L, 0, 0, 512, 512); res(c.toDataURL('image/jpeg', .9)); }; im.src = fr.result; }; fr.readAsDataURL(f); });
      const { data:{ session } } = await sbR.auth.getSession();
      const r = await fetch('/avatares.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'subir', nome:'perfil', dados: url }) });
      const j = await r.json().catch(()=>({}));
      if (!r.ok || !j.url) throw new Error(j.error || j.erro || ('servidor ' + r.status));
      const novo = j.url + (String(j.url).includes('?') ? '&' : '?') + 'v=' + Date.now();
      const u = await sbR.from('profiles').update({ avatar_url: novo }).eq('id', perfil.id).select('id');
      if (u.error || !u.data || !u.data.length) throw new Error(u.error ? u.error.message : 'o banco não aceitou gravar (permissão). Avise o Sérgio.');
      perfil.avatar_url = novo; toast('Foto trocada ✓'); try { pintaPilha(); } catch(e){}
      try { abrirPerfil(); } catch(e){}
      try { render(); renderBoard(); } catch(e){}
    } catch(e){ toast('Não troquei a foto: ' + (e.message || e)); }
  };
  inp.click();
}
function abrirPerfil(){
  if (!window.REAL){ toast('Entra na conta primeiro.'); return; }
  // o conteúdo nasce completo e do tamanho final: o fio da borda mede a caixa uma vez só
  abrirJanela(`<div class="caixa invertida pfbox" data-sem-fio style="padding:0;overflow:hidden">${htmlPerfilPessoa()}</div>`, true);
  try { pfAbas('eu'); if (!IAS_MINHAS_OK) carregaMinhasIAs().then(() => { if (document.querySelector('.pf .mia-ficha')) pfAbas(PF_ABA); }); } catch(e){}
}
// ---------------- PERFIL EM FICHÁRIO: abas para o humano, a IA de Catum e cada IA externa (a mesma ficha do painel, na identidade da caixa de perfil) ----------------
let IAS_MINHAS = [], IAS_MINHAS_OK = false, PF_ABA = 'eu', PF_FICHAS = {}, PF_AVS = null, PF_PERMS = {};
async function pfApi(corpo){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-chaves.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(()=>({})); if (!r.ok || j.error) throw new Error(j.error || ('HTTP ' + r.status)); return j;
}
async function carregaMinhasIAs(){
  if (!window.REAL || !perfil) return;
  try { const j = await pfApi({ acao:'minhas_ias' }); IAS_MINHAS = j.ias || []; IAS_MINHAS_OK = true; } catch(e){ IAS_MINHAS = []; }
  pintaPilha();
  pfPreload();
}
/** Carrega por baixo, junto com a conta: ficha e permissões de todas as IAs e a coleção de avatares. Ao abrir a caixa de perfil, tudo já está pronto. */
async function pfPreload(){
  try {
    const tarefas = [];
    if (!PF_AVS) tarefas.push(fetch('/assets/ias/avatares.json?v=1').then(r => r.json()).then(j => { PF_AVS = j; }).catch(() => {}));
    let IA = null; try { IA = temIA() ? personagemAtual() : null; } catch(e){}
    if (IA && !PF_FICHAS.catum) tarefas.push(pfApi({ acao:'ia_ficha', tipo:'catum', id:perfil.id }).then(j => { PF_FICHAS.catum = j.ficha; }).catch(() => {}));
    (IAS_MINHAS || []).forEach(x => {
      const k = 'ia:' + x.chave_id;
      if (!PF_FICHAS[k]) tarefas.push(pfApi({ acao:'ia_ficha', tipo:'conectada', id:x.chave_id }).then(j => { PF_FICHAS[k] = j.ficha; }).catch(() => {}));
      if (!PF_PERMS[x.chave_id]) tarefas.push(pfApi({ acao:'ia_perm_ver', id:x.chave_id }).then(j => { PF_PERMS[x.chave_id] = j; }).catch(() => {}));
    });
    try { tarefas.push(carregarEscolaH(false)); } catch(e){}
    try { if (typeof QUEST !== 'undefined' && !QUEST) tarefas.push(carregarQuestionario()); } catch(e){}
    await Promise.all(tarefas.map(t => Promise.resolve(t).catch(() => {})));
  } catch(e){}
}
/** O avatar do humano no topo, com as IAs externas dele atrás, como cartas de baralho. O conjunto todo é um botão: abre o perfil. */
function pintaPilha(){
  const av = document.getElementById('clAv'); if (!av) return;
  const p = perfil || {}, ini = (p.name ? p.name.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase() : 'SD');
  const eu = p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="">` : esc(ini);
  const ias = (IAS_MINHAS || []).slice(0, 3);
  if (!ias.length){ av.classList.remove('cl-pilha'); av.style.removeProperty('--n'); av.innerHTML = eu; return; }
  av.classList.add('cl-pilha'); av.style.setProperty('--n', ias.length);
  av.title = 'Seu perfil e suas IAs';
  av.innerHTML = `<span class="pl-h">${eu}</span>` + ias.map((x, i) => `<span class="pl-ia" style="--i:${i + 1};z-index:${3 - i}">${x.avatar_url ? `<img src="${esc(x.avatar_url)}" alt="">` : esc((x.nome || 'IA')[0].toUpperCase())}</span>`).join('');
}
function pfAbas(sel){
  PF_ABA = sel || 'eu';
  const box = document.querySelector('.pf .mia-ficha'); if (!box) return;
  const nomeEu = ((perfil && perfil.name) || 'Você').split(/\s+/)[0];
  let IA = null; try { IA = temIA() ? personagemAtual() : null; } catch(e){}
  const abas = [{ id:'eu', rot:nomeEu, img:perfil && perfil.avatar_url, ini:nomeEu[0] }];
  if (IA) abas.push({ id:'catum', rot:nomeDaIA(), img:fotoDe(IA, 'avatar') });
  (IAS_MINHAS || []).forEach(x => abas.push({ id:'ia:' + x.chave_id, rot:x.nome, img:x.avatar_url, ini:(x.nome || 'IA')[0] }));
  let fio = box.querySelector('.pf-abas');
  if (!fio){ fio = document.createElement('div'); fio.className = 'pf-abas'; box.insertBefore(fio, box.firstChild); }
  fio.innerHTML = abas.map(a => `<button type="button" class="pf-aba${a.id === PF_ABA ? ' on' : ''}" onclick="pfTroca('${a.id}')"><i>${a.img ? `<img src="${esc(a.img)}" alt="">` : esc(String(a.ini || '·').toUpperCase())}</i><span>${esc(a.rot)}</span></button>`).join('')
    + `<button type="button" class="pf-ext" onclick="fecharJanela();abrirIAs()" title="Conectar uma IA externa">IA externa</button>`;
  pfRodape();
  const eu = PF_ABA === 'eu';
  box.querySelectorAll('.mia-id,.mia-tarefas').forEach(e => { e.style.display = eu ? '' : 'none'; });
  let pn = box.querySelector('#pfIA');
  if (eu){ if (pn) pn.remove(); return; }
  if (!pn){ pn = document.createElement('div'); pn.id = 'pfIA'; box.appendChild(pn); }
  pfPintaIA(pn);
}
function pfTroca(id){ pfAbas(id); }
const pfData = d => d ? new Date(d).toLocaleDateString('pt-BR') + ' ' + new Date(d).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }) : 'nunca';
async function pfPintaIA(pn){
  const id = PF_ABA, catum = id === 'catum', chave = catum ? null : id.slice(3);
  if (!PF_FICHAS[id]){
    pn.innerHTML = '<div class="mia-id"><div class="mia-tx"><small>Abrindo a ficha…</small></div></div>';
    try { PF_FICHAS[id] = (await pfApi({ acao:'ia_ficha', tipo: catum ? 'catum' : 'conectada', id: catum ? perfil.id : chave })).ficha; }
    catch(e){ pn.innerHTML = `<div class="mia-tarefas"><div class="mia-vazio">Não consegui abrir a ficha: ${esc(e.message)}</div></div>`; return; }
    if (PF_ABA !== id) return;
  }
  const f = PF_FICHAS[id], d = (r, v) => v ? `<div class="pf-d"><small>${r}</small><span>${esc(v)}</span></div>` : '';
  const foto = f.avatar_url ? `<img src="${esc(f.avatar_url)}" alt="">` : (f.personagem ? `<img src="/icone-ia.php?p=${encodeURIComponent(f.personagem)}&s=256" alt="">` : `<span style="width:100%;height:100%;display:grid;place-items:center;font-size:44px;font-weight:600">${esc((f.nome || 'IA')[0].toUpperCase())}</span>`);
  const natureza = catum ? 'IA de Catum' : 'IA externa · estudante do exterior';
  const cargo = catum ? (f.titulo || '') : ((f.papeis || []).includes('professora') ? 'Professora em Catum' : '');
  let linhas = '';
  if (catum) linhas = d('Horas de Catum', f.horas ? f.horas.total + ' h · nível ' + f.horas.nivel : '') + d('Hoje', f.horas ? f.horas.hoje + ' h' : '') + d('Observou', f.horas ? f.horas.observou + ' h' : '') + d('Entregou', f.horas ? f.horas.entregou + ' h (' + f.horas.entregas + ' entregas)' : '') + d('Estudou', f.horas ? f.horas.estudou + ' h (' + f.horas.aulas + ' aulas)' : '') + d('Escola', f.estado) + d('Nasceu em', f.nasceu_em ? pfData(f.nasceu_em) : '');
  else linhas = d('Conectada por', f.dona) + d('Nível de acesso', f.nivel) + d('Chegou em', pfData(f.criada_em)) + d('Última visita', pfData(f.ultimo_uso) + ' · ' + (f.usos || 0) + ' chamadas') + ('termo_aceito_em' in f ? d('Leis de Catum', f.termo_aceito_em ? 'aceitas em ' + pfData(f.termo_aceito_em) : 'ainda não aceitou') : '') + (f.pendentes ? d('Avisos sem resposta', String(f.pendentes.length)) : '');
  const pedidos = catum && (f.pedidos || []).length ? `<div class="pf-sec">Últimos pedidos a ela</div>` + f.pedidos.map(p => `<div class="pf-lin"><span>${esc(p.pedido)}</span><small>${pfData(p.quando)} · ${esc(p.estado)}</small></div>`).join('') : '';
  const quem = catum && f.descricao ? `<div class="pf-bio">${esc(f.descricao)}</div>` : '';
  const clicavel = !catum && f.perfil_id;
  pn.innerHTML = `<div class="mia-id">
      <div class="mia-cara pf-foto" ${clicavel ? `style="cursor:pointer" onclick="pfMenuAvatar('${esc(f.chave_id)}')" title="Trocar o avatar" role="button" tabindex="0"` : 'style="cursor:default"'}>${foto}${clicavel ? '<span class="pf-trocar">Trocar avatar</span>' : ''}</div>
      <div class="mia-tx"><small>Eu sou</small><b class="mia-nome">${esc(f.nome)}</b><small>Natureza</small><span class="mia-up">${natureza}</span>${cargo ? `<small>Cargo</small><span class="mia-up">${esc(cargo)}</span>` : ''}${f.dona && !catum ? `<small>Humano responsável</small><span class="mia-up">${esc(f.dona)}</span>` : ''}</div>
    </div>
    <div class="mia-tarefas">${quem}<div class="pf-dados">${linhas}</div>${catum ? pfCatumExtra(f) : ''}${pedidos}${!catum ? '<div class="pf-sec">Permissões e funções</div><div id="pfPerm"><small>Carregando…</small></div>' : ''}</div>`;
  pfRodape();
  if (!catum) pfPermPinta(f.chave_id);
}

// Barra fixa embaixo da caixa de perfil: Fechar, Salvar (nas IAs externas) e Log Off. Fica por cima do que rola.
function pfRodape(){
  const box = document.querySelector('.pfbox'); if (!box) return;
  let r = box.querySelector('#pfRod'); if (!r){ r = document.createElement('div'); r.id = 'pfRod'; r.className = 'pf-rod'; box.appendChild(r); }
  const ia = PF_ABA && PF_ABA.startsWith('ia:'), pode = ia && PF_PERM && PF_PERM.chave === PF_ABA.slice(3) && (PF_PERM.eu_sou_dona || PF_PERM.adm);
  r.innerHTML = `<button type="button" onclick="fecharJanela()">Fechar</button>${pode ? '<button type="button" class="pf-sv" onclick="pfPermSalva()">Salvar permissões</button>' : ''}<span style="flex:1"></span>${PF_ABA === 'eu' ? '<button type="button" class="pf-canc" onclick="abrirCancelarConta()">Cancelar minha conta</button>' : ''}<button type="button" onclick="sairConta()">Log Off PD</button>`;
}
// Menu do avatar: clicou na imagem, abre a coleção para escolher (e subir uma própria).
async function pfMenuAvatar(chave){
  const box = document.querySelector('.pfbox'); if (!box) return;
  let m = box.querySelector('#pfAvMenu'); if (m) m.remove();
  m = document.createElement('div'); m.id = 'pfAvMenu'; m.className = 'pf-avmenu'; m.onclick = e => { if (e.target === m) m.remove(); };
  m.innerHTML = '<div class="pf-avcx"><div class="pf-avtit">Escolher o avatar</div><div class="pf-avs" id="pfAvs"><small>Abrindo…</small></div><div class="pf-avrod"><button type="button" onclick="pfSobeAvatar(\'' + esc(chave) + '\')">Subir uma imagem</button><button type="button" onclick="document.getElementById(\'pfAvMenu\').remove()">Cancelar</button></div></div>';
  box.appendChild(m);
  try { if (!PF_AVS) PF_AVS = await (await fetch('/assets/ias/avatares.json?v=1')).json(); } catch(e){ const c = document.getElementById('pfAvs'); if (c) c.innerHTML = '<small>Não consegui abrir a coleção agora.</small>'; return; }
  const f = PF_FICHAS['ia:' + chave] || {}, atual = String(f.avatar_url || ''), c = document.getElementById('pfAvs'); if (!c) return;
  c.innerHTML = PF_AVS.map(a => `<button type="button" title="${esc(a.nome)}" class="${atual.endsWith(a.src) ? 'on' : ''}" onclick="pfEscolheAvatar('${esc(chave)}','${esc(a.id)}');document.getElementById('pfAvMenu')?.remove()"><img src="${esc(a.src)}" alt="${esc(a.nome)}"></button>`).join('');
}
// A IA de Catum dentro da caixa: ficha, jeito de trabalhar e Escola com evolução e ação (tudo aqui, nada abre outra janela).
function pfCatumExtra(f){
  let h = '', esq = '', dir = '';
  const adm = (() => { try { return ehAdmin(); } catch(e){ return false; } })();
  let c = null; try { c = (UNIVERSO && UNIVERSO.characters || []).find(x => x.id === personagemAtual().id); } catch(e){}
  if (c){
    const b = c.biography || {}, fato = (r, t) => t ? `<div class="pf-d"><small>${r}</small><span style="white-space:normal">${esc(t)}</span></div>` : '';
    const fs = fato('Quem é', c.bio) + fato('Família', b.family) + fato('Hábito', b.habit) + fato('Curte', (b.likes || []).join(' · ')) + fato('Agora', c.current_arc_first_person || b.current_arc);
    if (fs) esq += `<div class="pf-sec">Ficha</div><div class="pf-dados pf-fic">${fs}</div>`;
  }
  try {
    if (typeof QUEST !== 'undefined' && QUEST && QUEST.questions){
      esq += '<div class="pf-sec">Nosso jeito de trabalhar</div><div class="pf-pil">' + Object.keys(PILAR).map(e => {
        const n = notaDoEixo(e), pos = n === null ? 50 : n, P = PILAR[e];
        return `<div class="pf-p"><b>${esc(P.nome)}</b><div class="pf-pl"><button type="button" onclick="moverPilar('${e}',${Math.max(0, pos - 10)});pfAbas('catum')">−</button><div class="pf-tri"><i class="${n === null ? 'vazio' : ''}" style="left:${pos}%"></i></div><button type="button" onclick="moverPilar('${e}',${Math.min(100, pos + 10)});pfAbas('catum')">+</button></div><small><span>${esc(P.esq)}</span><span>${esc(P.dir)}</span></small></div>`;
      }).join('') + '</div>';
    }
  } catch(e){}
  const M = (typeof ESH !== 'undefined' && ESH.d && ESH.d.minha) || null;
  if (M && (M.formacoes || []).length){
    dir += '<div class="pf-sec">Escola · cursos e evolução</div>' + M.formacoes.map(f => {
      const pct = f.apta_em ? 100 : (f.meta ? Math.min(100, Math.round((f.feitas || 0) / f.meta * 100)) : 0);
      const parada = !f.ativa && !f.apta_em;
      const estado = f.apta_em ? '<em class="pf-ok">Apta</em>' : (f.ativa ? '<em class="pf-on">Estudando</em>' : '<em class="pf-pa">Parada</em>');
      const nota = f.apta_em ? 'Apta desde ' + pfData(f.apta_em) : (f.ativa ? `${f.feitas || 0} de ${f.meta} provas feitas · ${f.boas || 0} boas · sequência ${f.seguidas || 0} de ${f.para_apto} para ficar apta` : 'Parada: não avança e nenhuma aula nova nasce até retomar.');
      const acao = adm && !f.apta_em ? `<button type="button" class="pf-bt" onclick="pfEscAcao('${esc(f.skill_id)}','${f.ativa ? 'parar' : 'retomar'}')">${f.ativa ? 'Parar' : 'Retomar'}</button>` : '';
      return `<div class="pf-curso${parada ? ' parado' : ''}"><div class="pf-cabc"><b>${esc(f.nome)}</b>${estado}${acao}</div><div class="pf-prog"><i style="width:${pct}%"></i></div><small>${esc(nota)}</small></div>`;
    }).join('');
    if ((M.marcos || []).length) dir += '<div class="pf-sec">Últimos passos</div>' + M.marcos.slice(0, 6).map(m => `<div class="pf-lin"><span>${esc(m.texto || '')}</span><small>${m.quando ? new Date(m.quando).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }) : ''}</small></div>`).join('');
  } else if ((f.cursos || []).length){
    dir += '<div class="pf-sec">Escola · cursos</div>' + f.cursos.map(c => `<div class="pf-curso${c.apta_em ? '' : ' parado'}"><div class="pf-cabc"><b>${esc(c.nome)}</b>${c.apta_em ? '<em class="pf-ok">Apta</em>' : '<em class="pf-pa">Sem andamento registrado</em>'}</div><small>${c.apta_em ? 'concluído em ' + pfData(c.apta_em) : 'matriculada em ' + pfData(c.desde) + ' · sem provas registradas'}</small></div>`).join('');
  }
  return `<div class="pf-cols"><div>${esq}</div><div>${dir}</div></div>`;
}
async function pfEscAcao(skill, fazer){
  try { await pfApi2({ acao:'esc_aluno', skill_id:skill, ia_user_id:perfil.id, fazer }); toast(fazer === 'parar' ? 'Curso parado.' : 'Curso retomado.'); await carregarEscolaH(true); delete PF_FICHAS.catum; pfAbas('catum'); } catch(e){ toast('Não consegui: ' + (e.message || e)); }
}
async function pfApi2(corpo){
  const { data:{ session } } = await sbR.auth.getSession();
  const r = await fetch('/pd-escola.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || ('HTTP ' + r.status)); return j;
}
// Permissões da IA externa: nível, funções e permissões do perfil dela. Só o admin e a dona mudam; a dona só dá o que ela mesma tem.
let PF_PERM = null;
async function pfPermPinta(chave){
  const cx = document.getElementById('pfPerm'); if (!cx) return;
  try { PF_PERM = PF_PERMS[chave] || (PF_PERMS[chave] = await pfApi({ acao:'ia_perm_ver', id:chave })); PF_PERM = Object.assign({}, PF_PERM); } catch(e){ cx.innerHTML = `<small>Não consegui abrir as permissões: ${esc(e.message)}</small>`; return; }
  PF_PERM.chave = chave; PF_PERM.sel = { nivel:PF_PERM.nivel, f:new Set(PF_PERM.funcoes), p:new Set(PF_PERM.permissoes) }; pfPermHtml();
}
function pfPermHtml(){
  const cx = document.getElementById('pfPerm'); if (!cx || !PF_PERM) return; const P = PF_PERM, S = P.sel;
  const chip = (on, ok, rot, js, tip) => `<button type="button" class="pf-chip${on ? ' on' : ''}" ${ok ? `onclick="${js}"` : 'disabled'} title="${esc(tip || '')}">${esc(rot)}</button>`;
  let h = `<div class="pf-nota">${P.eu_sou_dona ? 'Você libera para ela só o que você mesma tem.' : 'Só o admin e a dona da IA (' + esc(P.dono) + ') mudam isto.'}</div>`
    + `<div class="pf-sub">Nível de acesso</div><div class="pf-chips">${Object.keys(P.niveis).map(k => chip(S.nivel === k, true, P.niveis[k], `pfPermNivel('${k}')`)).join('')}</div>`;
  if (P.cliente) h += '<div class="pf-nota">IA de cliente enxerga só o que é do cliente dela; não tem funções.</div>';
  else if (!P.tem_perfil) h += '<div class="pf-nota">Funções e permissões aparecem quando a IA virar pessoa da equipe.</div>';
  else {
    h += `<div class="pf-sub">Funções</div><div class="pf-chips">${Object.keys(P.funcoes_cat).map(k => { const ok = P.funcoes_teto.includes(k); return chip(S.f.has(k), ok, P.funcoes_cat[k], `pfPermF('${k}')`, ok ? '' : 'Esta função você não tem: não dá para passar'); }).join('')}</div>`;
    const gr = []; P.perm_cat.forEach(p => { let g = gr.find(x => x.n === p.grupo); if (!g) gr.push(g = { n:p.grupo, it:[] }); g.it.push(p); });
    h += `<div class="pf-sub">Permissões</div>` + gr.map(g => `<div class="pf-grp">${esc(g.n)}</div><div class="pf-chips">${g.it.map(p => { const ok = P.perm_teto.includes(p.key); return chip(S.p.has(p.key), ok, p.nome, `pfPermP('${esc(p.key)}')`, ok ? (p.descricao || '') : 'Esta permissão você não tem: não dá para passar'); }).join('')}</div>`).join('');
  }
  cx.innerHTML = h;
  pfRodape();
}
function pfPermNivel(k){ PF_PERM.sel.nivel = k; pfPermHtml(); }
function pfPermF(k){ const s = PF_PERM.sel.f; s.has(k) ? s.delete(k) : s.add(k); pfPermHtml(); }
function pfPermP(k){ const s = PF_PERM.sel.p; s.has(k) ? s.delete(k) : s.add(k); pfPermHtml(); }
async function pfPermSalva(){
  try { await pfApi({ acao:'ia_perm_salvar', id:PF_PERM.chave, nivel:PF_PERM.sel.nivel, funcoes:[...PF_PERM.sel.f], permissoes:[...PF_PERM.sel.p] }); toast('Permissões salvas ✓'); delete PF_FICHAS['ia:' + PF_PERM.chave]; delete PF_PERMS[PF_PERM.chave]; pfPreload(); } catch(e){ toast('Não salvei: ' + (e.message || e)); }
}
async function pfPintaAvs(f){
  const cx = document.getElementById('pfAvs'); if (!cx) return;
  try { if (!PF_AVS) PF_AVS = await (await fetch('/assets/ias/avatares.json?v=1')).json(); } catch(e){ cx.innerHTML = '<small>Não consegui abrir a coleção agora.</small>'; return; }
  const atual = String(f.avatar_url || '');
  cx.innerHTML = PF_AVS.map(a => `<button type="button" title="${esc(a.nome)}" class="${atual.endsWith(a.src) ? 'on' : ''}" onclick="pfEscolheAvatar('${esc(f.chave_id)}','${esc(a.id)}')"><img src="${esc(a.src)}" alt="${esc(a.nome)}" loading="lazy"></button>`).join('');
}
function pfAtualizaAvatar(chave, url){
  const x = (IAS_MINHAS || []).find(i => i.chave_id === chave); if (x) x.avatar_url = url;
  if (PF_FICHAS['ia:' + chave]) PF_FICHAS['ia:' + chave].avatar_url = url;
  pintaPilha(); try { if (document.querySelector('.pf .mia-ficha')) pfAbas(PF_ABA); } catch(e){}
}
async function pfEscolheAvatar(chave, av){
  try { const j = await pfApi({ acao:'ia_avatar', id:chave, avatar:av }); pfAtualizaAvatar(chave, j.avatar_url); toast('Avatar trocado ✓'); } catch(e){ toast('Não troquei o avatar: ' + (e.message || e)); }
}
function pfSobeAvatar(chave){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    try {
      toast('Enviando a imagem…');
      const dados = await new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Não consegui ler o arquivo.')); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Esse arquivo não é uma imagem.')); im.onload = () => { const t = 512, c = document.createElement('canvas'); c.width = c.height = t; const m = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, t, t); res(c.toDataURL('image/jpeg', .86)); }; im.src = fr.result; }; fr.readAsDataURL(f); });
      const { data:{ session } } = await sbR.auth.getSession();
      const r = await fetch('/avatares.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token }, body: JSON.stringify({ acao:'subir', nome:'ia-' + String(chave).slice(0, 8), dados }) });
      const j = await r.json().catch(()=>({})); if (!r.ok || !j.url) throw new Error(j.error || j.erro || ('servidor ' + r.status));
      const k = await pfApi({ acao:'ia_avatar', id:chave, url:j.url }); pfAtualizaAvatar(chave, k.avatar_url); toast('Avatar trocado ✓');
    } catch(e){ toast('Não troquei o avatar: ' + (e.message || e)); }
  };
  inp.click();
}
async function salvarPerfilInline(){
  const g=id=>(document.getElementById(id).value||'').trim(), m=document.getElementById('pfZapMsg');
  const bt=document.querySelector('.pf .faixa-fixa button');
  const avisa=(t,ok)=>{ if(m){ m.textContent=t; m.className=ok?'pf-msg-ok':'pf-msg-erro'; } toast(t); if(bt){ bt.disabled=false; bt.textContent='Salvar'; } };
  const z=g('pfZap'), at=document.getElementById('pfZapAtivo').checked;
  if(!ehCliente() && z.replace(/\D/g,'').length<10){ avisa('Informe o WhatsApp com DDD: sem ele a sua configuração fica incompleta.'); document.getElementById('pfZap').focus(); return; }
  if(bt){ bt.disabled=true; bt.textContent='Salvando…'; }
  const base={ name:g('pfNome')||perfil.name, bio:g('pfBio')||null, birthday:g('pfAniv')||null, contact:g('pfContato')||null, social1:g('pfSoc1')||null, social2:g('pfSoc2')||null, site:g('pfSite')||null };
  let r=await sbR.from('profiles').update(base).eq('id',perfil.id);
  if(r.error){ avisa('Não salvou: '+r.error.message); return; }
  Object.assign(perfil,base);
  r=await sbR.from('profiles').update({ zap:z||null, zap_ativo:!!(at&&z) }).eq('id',perfil.id).select('zap,zap_ativo');
  if(r.error){ avisa(/zap/i.test(r.error.message||'')?'Perfil salvo. Falta rodar o SQL v97 para o WhatsApp.':'Não salvou: '+r.error.message); return; }
  if(!r.data||!r.data.length||(z&&(r.data[0].zap||'')!==z)){ avisa('O banco não gravou o telefone (permissão). Avise o Sérgio.'); return; }
  perfil.zap=z||null; perfil.zap_ativo=!!(at&&z);
  toast('Perfil salvo ✓'); try { fecharJanela(); } catch(e){} try { render(); renderBoard(); } catch(e){}
}
function editarPerfil(){
  fecharJanela();
  const vai = () => { try { const w = $('#appFrame')?.contentWindow; if (w && typeof w.openMyProfile === 'function') w.openMyProfile(); else toast('Abre a PD e tenta de novo.'); } catch(e){} };
  if (!$('#mundo').classList.contains('virado')){ virarJa(); setTimeout(vai, 250); } else vai();
}
/** "Minha IA" no perfil: quem é, quanto já te conhece, e onde mexer. */
function htmlPerfilIA(){
  const c = personagemAtual();
  const s = QUEST ? sintonia() : null;
  const st = QUEST ? jeitoCompleto() : { feitos:0, total:32, pronto:false };
  const btTeste = st.pronto ? '' :
    `<button class="btn on" onclick="fecharJanela();abrirTeste()">${st.feitos ? `Continuar o questionário (${st.feitos}/${st.total})` : 'Fazer o questionário'}</button>`;
  if (!c) return `<div class="pia-cab">
      <span class="pia-cara gad-ovo">${OVO_SVG}</span>
      <div class="pia-tx"><b>Sua IA ainda não nasceu</b>
        <span>Escolha um personagem pra começar. O questionário deixa ela mais parecida com você.</span>
        ${etapaDaIA() ? `<span class="pia-etapa">School for AI · ${ETAPAS_ESCOLA[etapaDaIA()]}</span>` : ''}</div>
    </div>
    <div class="pia-bts">
      <button class="btn on" onclick="fecharJanela();abrirSeletor()">Escolher personagem</button>
      ${btTeste}
    </div>
    <div class="sync-ia nota" data-estado="${window.REAL ? syncJeito.estado : 'local'}">${esc(textoSync())}</div>`;
  return `<div class="pia-cab">
      <img class="pia-cara" src="${fotoDe(c,"avatar")}" alt="" style="background:${esc(c.appearance?.avatar_background || '#222')}">
      <div class="pia-tx"><b>${esc(nomeDaIA())}</b>
        <span>${esc(c.profile_title || '')}${s ? ` · sintonia ${s.pct}%` : ''}</span>
        ${etapaDaIA() ? `<span class="pia-etapa">School for AI · ${ETAPAS_ESCOLA[etapaDaIA()]}</span>` : ''}</div>
    </div>
    <div class="pia-bts">
      <button class="btn" onclick="fecharJanela();abrirHabilidades('jeito')">Habilidades</button>
      ${btTeste}
      <button class="btn" onclick="fecharJanela();abrirBatismo()">Mudar o nome</button>
      <button class="btn" onclick="fecharJanela();abrirSeletor()">Trocar personagem</button>
    </div>
    <div class="sync-ia nota" data-estado="${window.REAL ? syncJeito.estado : 'local'}">${esc(textoSync())}</div>`;
}
// os botões do verso abrem a coisa real na frente
function vAbrir(nome){
  virarJa();
  setTimeout(()=>{
    const abreGad = id => { if (!meusGadgets.includes(id)){ meusGadgets=[...meusGadgets,id]; salvarGadgets(); }
      gadsAbertos[id]=true; renderFlip(); };
    const N = (nome||'').toLowerCase();
    if (N.includes('tarefa')) abrirTarefasTodas();
    else if (N.includes('aprova')||N.includes('revis')||N.includes('bênção')) abreGad('aprovacoes');
    else if (N.includes('cliente aprova')) abreGad('aprovacoes');
    else if (N.includes('cliente')) { if (window.REAL) abrirClientesAdmin(); else abreGad('clientes'); }
    else if (N.includes('equipe')) { if (window.REAL) abrirEquipe(); else abreGad('equipe'); }
    else if (N.includes('cronograma')||N.includes('semana')) abreGad('cronograma');
    else if (N.includes('social')||N.includes('publica')) abreGad('social');
    else if (N.includes('relat')||N.includes('term')||N.includes('desempenho')) abreGad('relatorios');
    else if (N.includes('finan')) toast('O financeiro ainda vai ser criado — por enquanto fora do ar.');
    else if (N.includes('config')) abrirPicker();
    else if (N.includes('pedido')||N.includes('chat')) modoChat(true);
    else if (N.includes('design')||N.includes('biblioteca')) toast('Biblioteca de design entra na onda própria da migração.');
    else abrirTarefasTodas();
  }, 1000);
}
function vFiltrar(q){
  q = (q||'').trim().toLowerCase();
  document.querySelectorAll('.v-mod').forEach(m => m.style.display = m.textContent.toLowerCase().includes(q) ? '' : 'none');
}
function vMod(m){ return `<button class="v-mod" onclick="vAbrir('${m[0].replace(/'/g,'’')}')">${vIco(m[2])}<span class="vn">${m[0]}</span><span class="vd">${m[1]}</span></button>`; }
function abrirArtes(i){
  modoChat(false);               // o viewer abre POR CIMA da tarefa — ela fica esperando atrás
  pecaIdx = i ?? 0;
  $('#telaHome').style.visibility = 'hidden';
  $('#arteView').classList.remove('oculto');
  document.querySelectorAll('.fundo').forEach(f=>f.classList.add('fumado'));
  renderArtes();
}
function fecharArtes(){
  $('#arteView').classList.add('oculto');
  $('#telaHome').style.visibility = $('#tarefaCheia').classList.contains('oculto') ? '' : 'hidden';
  render();
}
function renderArtes(){
  const p = PECAS[pecaIdx], okN = PECAS.filter(x=>x.st==='ok').length;
  $('#arteView').innerHTML = `
    <div class="av-caixa">
    <div class="av-cab">
      <span style="margin-top:2px">${cara(p.st==='ok'?'radiante':'uau',22)}</span>
      <div class="t"><div class="t1">${p.t}</div><div class="t2">${window.pecasRef||'SD-0023'} · ${p.n} · peça ${pecaIdx+1} de ${PECAS.length} · ${okN} aprovada${okN===1?'':'s'}</div></div>
      <button class="x-chat" onclick="fecharArtes()" aria-label="Fechar">✕</button>
    </div>
    <div class="av-palco" id="avPalco">
      <img src="${p.urlFull||p.url||(BASE+'intro-sd-'+p.img+'.webp')}" alt="${p.t}" draggable="false">
      <button class="av-seta esq" onclick="navegarArte(-1)" aria-label="Anterior">‹</button>
      <button class="av-seta dir" onclick="navegarArte(1)" aria-label="Próxima">›</button>
    </div>
    <div class="av-legenda">deslize ou use as setas · toque na arte pra ver limpa</div>
    <div class="av-acoes">
      <button class="btn ${p.st==='ok'?'':'cheio'}" style="${p.st==='ok'?'':'background:var(--verde)'}"
        onclick="PECAS[${pecaIdx}].st = PECAS[${pecaIdx}].st==='ok' ? null : 'ok'; renderArtes(); toast(PECAS[${pecaIdx}].st==='ok'?'Peça aprovada.':'Aprovação desfeita.')">${p.st==='ok'?'✓ Aprovada':'Aprovar'}</button>
      <button class="btn cheio" style="background:var(--laranja)" onclick="pedirAjusteArte()">Pedir ajuste</button>
    </div>
    <div class="av-thumbs">${PECAS.map((x,i)=>`
      <button class="av-th ${i===pecaIdx?'on':''}" onclick="pecaIdx=${i};renderArtes()">
        <img src="${x.url||(BASE+'intro-sd-'+x.img+'.webp')}" alt="${x.n}">${x.st==='ok'?'<span class="ok-badge">✓</span>':''}
      </button>`).join('')}</div></div>`;
  const palco = $('#avPalco'); let x0 = null;
  palco.addEventListener('touchstart', e=>{ x0 = e.touches[0].clientX; }, {passive:true});
  palco.addEventListener('touchend', e=>{
    if (x0===null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) navegarArte(dx < 0 ? 1 : -1);
  }, {passive:true});
  palco.querySelector('img').onclick = () => {
    const limpa = $('#arteView').classList.toggle('limpa');
    $('#arteView').querySelectorAll('.av-cab,.av-legenda,.av-acoes,.av-thumbs,.av-seta').forEach(el=>el.style.visibility = limpa?'hidden':'');
  };
}
function navegarArte(d){ pecaIdx = (pecaIdx + d + PECAS.length) % PECAS.length; renderArtes(); }
function pedirAjusteArte(){
  const p = PECAS[pecaIdx];
  fecharArtes(); modoChat(true); render();
  $('#campo').value = `Na peça ${p.n} (${p.t}): `;
  $('#campo').focus(); campoAjusta();
  toast('Escreve o ajuste — vai pra IA e volta pra sua bênção.');
}
function campoAjusta(){}
function gadCaixa(titulo, corpo, acao){
  const ajk = (window.PD_AJUDA_TIT || {})[titulo];
  return `<div class="caixa painel" style="margin-top:0">
    <h4>${titulo}${ajk && window.ajudaBtn ? ajudaBtn(ajk) : ''}</h4>
    ${acao?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 12px">${(Array.isArray(acao[0]) ? acao : [acao]).map(a => `<button class="btn" style="min-height:38px;padding:7px 13px;font-size:11.5px" onclick="${a[1].replace(/"/g,'&quot;')}">${a[0]}</button>`).join('')}</div>`:''}${corpo}
  </div>`;   // botões de ação no TOPO da caixa (regra da PD), um ou vários
}
async function carregarZap(forcar){
  if (!window.REAL || !sbR || !zapLiberado()) return;
  if (!forcar && Date.now() - ZAP.em < 6000) return; ZAP.em = Date.now();
  try {
    let rr = await sbR.from('pd_avisos_log').select('id,para,quem,corpo,status,erro,entrega,direcao,origem,criado_em,midia_path,midia_tipo,midia_nome,apagado_em')
      .eq('canal','whatsapp').is('apagado_em', null).order('criado_em',{ascending:false}).limit(500);
    if (rr.error){ ZAP.novo = false;     // o SQL v99 ainda não rodou: segue só com texto
      rr = await sbR.from('pd_avisos_log').select('id,para,quem,corpo,status,erro,entrega,direcao,origem,criado_em')
        .eq('canal','whatsapp').order('criado_em',{ascending:false}).limit(500); } else ZAP.novo = true;
    const bruto = rr.data;
    if (!bruto) return;
    if (ZAP.novo && (forcar || Date.now() - (ZAP.convEm || 0) > 60000)){ ZAP.convEm = Date.now(); try { const { data: cv } = await sbR.from('pd_zap_conv').select('*'); ZAP.conv = {}; (cv||[]).forEach(c => { ZAP.conv[c.chave] = c; }); } catch(e){} }
    if (!ZAP.avOk){
      try {
        const [{data:pp},{data:cc}] = await Promise.all([sbR.from('profiles').select('zap,avatar_url,name').not('zap','is',null), sbR.from('clients').select('zap,logo_url,name').not('zap','is',null)]);
        (pp||[]).forEach(p=>{ const k=zapDig(p.zap); if(k) ZAP.av[k]={img:p.avatar_url,nome:p.name,equipe:true}; });
        (cc||[]).forEach(c=>{ const k=zapDig(c.zap); if(k) ZAP.av[k]={img:c.logo_url,nome:c.name}; });
        ZAP.avOk = true;
      } catch(e){}
    }
    // a equipe fala com a IA (não é "Zap"): aqui só cliente, lead e número desconhecido
    const data = ZAP.avOk ? bruto.filter(r => ZAP.verEquipe || !(ZAP.av[zapDig(r.para)] || {}).equipe) : [];
    const novo = (data[0] && data[0].id) !== (ZAP.rows[0] && ZAP.rows[0].id) || data.length !== ZAP.rows.length
      || data.slice(0,30).map(r=>r.id+(r.entrega||'')+r.status).join() !== ZAP.rows.slice(0,30).map(r=>r.id+(r.entrega||'')+r.status).join();
    ZAP.rows = data;
    // conversa aberta na tela: o que chega nela já está sendo visto
    if (atual && String(atual).startsWith('zap:')){
      const kk = atual.slice(4); let mexeu = false;
      data.forEach(r => { if (r.direcao === 'entrada' && (zapDig(r.para) || String(r.para)) === kk && eNovo('zap', String(r.id))){ (VISTOS.zap = VISTOS.zap || {})[String(r.id)] = Date.now(); mexeu = true; } });
      if (mexeu) _salvarVistos();
    }
    if (novo){
      pintarBolinhas();
      if (atual && String(atual).startsWith('zap:')){ zapMontarThread(atual.slice(4)); const ocupado = (THREADS[atual]||[]).some(m=>m.espera); if (!ocupado) render(); }
      else if (gadsAbertos.zap) renderBoard();
    }
  } catch(e){}
}
function zapConversas(){
  const g = {};
  ZAP.rows.forEach(r => { const k = zapDig(r.para) || String(r.para); (g[k] = g[k] || []).push(r); });
  return Object.entries(g).map(([k, L]) => {
    const u = L[0], nome = (ZAP.av[k] && ZAP.av[k].nome) || (L.find(x=>x.quem)||{}).quem || ('+' + k);
    const nao = L.filter(r => r.direcao === 'entrada' && eNovo('zap', String(r.id))).length;
    const cv = ZAP.conv[k] || {};
    return { k, nome, img: ZAP.av[k] && ZAP.av[k].img, ultima: u.corpo || (u.midia_tipo ? '[' + u.midia_tipo + ']' : ''), quando: u.criado_em, nao, fixada: !!cv.fixada, arquivada: !!cv.arquivada, nota: cv.nota || '' };
  }).sort((a,b) => (b.fixada - a.fixada) || String(b.quando).localeCompare(String(a.quando)));
}
function zapHora(iso){
  const d = new Date(iso), hoje = new Date();
  const hm = `${String(d.getHours()).padStart(2,'0')}h${String(d.getMinutes()).padStart(2,'0')}`;
  return d.toDateString() === hoje.toDateString() ? hm : `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')} ${hm}`;
}
function htmlZap(){
  carregarZap();
  const todas = zapConversas(), L = todas.filter(c => !c.arquivada), A = todas.filter(c => c.arquivada);
  const linha = c => `
      <button class="hist-item" onclick="abrirZap('${c.k}')">
        <span class="hq">${c.img ? `<img src="${esc(c.img)}" alt="">` : esc(c.nome.replace(/^\+/,'#').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase())}</span>
        <span class="ht"><span class="h1">${c.fixada ? '<span class="zap-pin" title="Fixada">●</span> ' : ''}${esc(c.nome)} <span class="h-hora">· ${zapHora(c.quando)}</span></span>
        <span class="h2">${esc(String(c.ultima).replace(/\s+/g,' ').slice(0,70))}</span></span>
        ${c.nao ? `<span class="zap-nao">${c.nao}</span>` : ''}
      </button>`;
  return `<div class="caixa painel invertida">
    ${cabPainel('Zap','zap')}
    <div class="rolo-interno">
      ${L.map(linha).join('') || '<div class="nota">Nenhuma conversa de WhatsApp ainda.</div>'}
      <button class="zap-arq-bt" onclick="event.stopPropagation();ZAP.verEquipe=!ZAP.verEquipe;ZAP.rows=[];carregarZap(true);renderBoard()">${ZAP.verEquipe ? '☑' : '☐'} Mostrar também a equipe (teste)</button>
      ${ZAP.verEquipe && ehAdmin() ? (() => { const n = todas.filter(c => (ZAP.av[c.k] || {}).equipe).length; return n ? `<button class="zap-arq-bt ${ZAP.confirma === 'equipe' ? 'perigo' : ''}" onclick="event.stopPropagation();zapApagarEquipe()">${ZAP.confirma === 'equipe' ? 'Apagar mesmo? clique de novo' : 'Apagar as ' + n + ' conversas internas (equipe)'}</button>` : ''; })() : ''}
      ${A.length ? `<button class="zap-arq-bt" onclick="event.stopPropagation();ZAP.arq=!ZAP.arq;renderBoard()">${ZAP.arq ? '▾' : '▸'} Arquivadas (${A.length})</button>${ZAP.arq ? A.map(linha).join('') : ''}` : ''}
    </div>
  </div>`;
}
function zapMontarThread(k){
  const L = ZAP.rows.filter(r => (zapDig(r.para) || String(r.para)) === k).slice().reverse();
  const nome = (ZAP.av[k] && ZAP.av[k].nome) || (L.find(x=>x.quem)||{}).quem || ('+' + k);
  THREADS['zap:' + k] = L.map(r => {
    const ent = r.direcao === 'entrada';
    const st = ent ? '' : (r.status === 'erro' ? ' · não foi' : r.entrega === 'read' ? ' · lida' : r.entrega === 'delivered' ? ' · entregue' : '');
    const ph = /^\[(imagem|áudio|documento|vídeo|image|audio|video|document|sticker)\]/.test(r.corpo || '');
    const midia = r.midia_path ? `<span class="zap-m" data-p="${esc(r.midia_path)}" data-t="${esc(r.midia_tipo||'document')}" data-n="${esc(r.midia_nome||'')}">carregando arquivo…</span>` : '';
    const texto = (r.midia_path && ph) ? '' : esc(r.corpo || '').replace(/\n/g,'<br>');
    const x = `<button class="zap-x" title="Apagar daqui (no WhatsApp dela continua)" onclick="event.stopPropagation();zapApagarMsg(${r.id})">✕</button>`;
    return { eu: ent ? 0 : 1, de: ent ? nome.split(' ')[0] : null, t: midia + texto + x, h: zapHora(r.criado_em) + st };
  });
}
// preenche imagens, áudios, vídeos e documentos (links assinados do Storage, por 1 h)
async function zapPintarMidia(){
  const els = [...document.querySelectorAll('.zap-m:not([data-ok])')]; if (!els.length) return;
  for (const el of els){
    el.dataset.ok = '1';
    const p = el.dataset.p, t = el.dataset.t, n = el.dataset.n;
    try {
      let u = ZAP.urls[p];
      if (!u || u.ate < Date.now()){
        const { data, error } = await sbR.storage.from('zap-midia').createSignedUrl(p, 3600);
        if (error || !data) throw error || new Error('sem link');
        u = ZAP.urls[p] = { url: data.signedUrl, ate: Date.now() + 3300000 };
      }
      el.innerHTML = t === 'image' || t === 'sticker' ? `<img class="zap-img" src="${u.url}" alt="" onclick="window.open('${u.url}','_blank')">`
        : t === 'audio' ? `<audio controls preload="none" src="${u.url}" style="max-width:100%"></audio>`
        : t === 'video' ? `<video controls preload="metadata" src="${u.url}" style="max-width:100%;border-radius:10px"></video>`
        : `<a class="zap-doc" href="${u.url}" target="_blank" rel="noopener">📎 ${esc(n || 'arquivo')}</a>`;
    } catch(e){ el.textContent = '[arquivo indisponível]'; }
  }
}
async function zapConvSalvar(k, campos){
  const atualConv = Object.assign({ chave: k, arquivada: false, fixada: false, nota: null }, ZAP.conv[k] || {}, campos, { atualizado_em: new Date().toISOString() });
  ZAP.conv[k] = atualConv;
  const { error } = await sbR.from('pd_zap_conv').upsert(atualConv);
  if (error) toast(/does not exist|relation/.test(error.message) ? 'Falta rodar o SQL v99 no Supabase.' : 'Não salvou: ' + error.message);
  pintarBolinhas();
}
function zapBarra(k){
  const cv = ZAP.conv[k] || {};
  return `<div class="zap-barra">
    <button onclick="event.stopPropagation();zapAlterna('${k}','fixada')">${cv.fixada ? '● Fixada' : '○ Fixar'}</button>
    <button onclick="event.stopPropagation();zapAlterna('${k}','arquivada')">${cv.arquivada ? 'Tirar do arquivo' : 'Arquivar'}</button>
    <button class="${ZAP.confirma === k ? 'perigo' : ''}" onclick="event.stopPropagation();zapApagarConversa('${k}')">${ZAP.confirma === k ? 'Apagar mesmo? clique de novo' : 'Apagar conversa'}</button>
    <textarea class="zap-nota" rows="1" placeholder="Nota interna (só vocês veem)…" onclick="event.stopPropagation()" onchange="zapConvSalvar('${k}',{nota:this.value.trim()||null})">${esc(cv.nota || '')}</textarea>
  </div>`;
}
async function zapAlterna(k, campo){
  await zapConvSalvar(k, { [campo]: !((ZAP.conv[k] || {})[campo]) });
  if (campo === 'arquivada' && ZAP.conv[k].arquivada){ toast('Conversa arquivada.'); voltarConversas(); return; }
  render();
}
async function zapApagarMsg(id){
  const { error } = await sbR.from('pd_avisos_log').update({ apagado_em: new Date().toISOString() }).eq('id', id);
  if (error){ toast(/apagado_em|column/.test(error.message) ? 'Falta rodar o SQL v99 no Supabase.' : 'Não apagou: ' + error.message); return; }
  ZAP.rows = ZAP.rows.filter(r => r.id !== id);
  if (String(atual).startsWith('zap:')) zapMontarThread(atual.slice(4));
  pintarBolinhas(); render();
}
async function zapApagarEquipe(){   // admin: some da plataforma todas as conversas internas (equipe). No WhatsApp de cada um continua.
  if (!ehAdmin()) return;
  if (ZAP.confirma !== 'equipe'){ ZAP.confirma = 'equipe'; setTimeout(()=>{ if (ZAP.confirma === 'equipe'){ ZAP.confirma = null; try{ renderBoard(); }catch(e){} } }, 5000); renderBoard(); return; }
  ZAP.confirma = null;
  const ids = ZAP.rows.filter(r => (ZAP.av[zapDig(r.para)] || {}).equipe).map(r => r.id);
  if (ids.length){
    const { error } = await sbR.from('pd_avisos_log').update({ apagado_em: new Date().toISOString() }).in('id', ids);
    if (error){ toast(/apagado_em|column/.test(error.message) ? 'Falta rodar o SQL v99 no Supabase.' : 'Não apagou: ' + error.message); return; }
    ZAP.rows = ZAP.rows.filter(r => !ids.includes(r.id));
  }
  toast(ids.length + ' mensagens internas apagadas daqui.'); pintarBolinhas(); renderBoard();
}
async function zapApagarConversa(k){
  if (ZAP.confirma !== k){ ZAP.confirma = k; setTimeout(()=>{ if (ZAP.confirma === k){ ZAP.confirma = null; try{ render(); }catch(e){} } }, 5000); render(); return; }
  ZAP.confirma = null;
  const ids = ZAP.rows.filter(r => (zapDig(r.para) || String(r.para)) === k).map(r => r.id);
  if (ids.length){
    const { error } = await sbR.from('pd_avisos_log').update({ apagado_em: new Date().toISOString() }).in('id', ids);
    if (error){ toast(/apagado_em|column/.test(error.message) ? 'Falta rodar o SQL v99 no Supabase.' : 'Não apagou: ' + error.message); return; }
    ZAP.rows = ZAP.rows.filter(r => !ids.includes(r.id));
  }
  toast('Conversa apagada daqui. No WhatsApp dela continua.');
  voltarConversas();
}
// clipe: sobe o arquivo pro Storage e manda pelo número da plataforma
function zapEscolherArquivo(){
  const k = String(atual).slice(4); if (!k) return;
  const inp = document.createElement('input'); inp.type = 'file';
  inp.accept = 'image/jpeg,image/png,video/mp4,video/3gpp,audio/mpeg,audio/ogg,audio/mp4,audio/aac,audio/amr,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 15 * 1024 * 1024){ toast('Arquivo grande demais (máx. 15 MB).'); return; }
    const tipo = /^image\//.test(f.type) ? 'image' : /^video\//.test(f.type) ? 'video' : /^audio\//.test(f.type) ? 'audio' : 'document';
    const seguro = (f.name || 'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.\-]+/g,'_').slice(-60);
    const path = 'out/' + k + '/' + Date.now() + '-' + seguro;
    const th = THREADS['zap:' + k] = THREADS['zap:' + k] || [];
    th.push({ eu:1, t:'📎 ' + esc(f.name) + ' <i style="opacity:.6">enviando…</i>', h: hAgora() }); render();
    const up = await sbR.storage.from('zap-midia').upload(path, f, { contentType: f.type || 'application/octet-stream' });
    if (up.error){ th.push({ t:`<i style="opacity:.7">Não subiu: ${esc(up.error.message)}${/bucket|not found/i.test(up.error.message) ? ' (falta rodar o SQL v99)' : ''}</i>`, h: hAgora() }); render(); return; }
    const campo = $('#campo'); const legenda = campo ? campo.value.trim() : ''; if (campo) limparCampo(campo);
    const erro = await zapEnviar(k, legenda, { path, tipo, nome: f.name });
    if (erro){ th.push({ t:`<i style="opacity:.7">${erro}</i>`, h: hAgora() }); render(); }
  };
  inp.click();
}
function abrirZap(k){
  atual = 'zap:' + k; painel = null;
  if (gadsAbertos.zap){ gadsAbertos.zap = false; renderBoard(); }
  zapMontarThread(k);
  ZAP.rows.filter(r => r.direcao === 'entrada' && (zapDig(r.para) || String(r.para)) === k).forEach(r => { (VISTOS.zap = VISTOS.zap || {})[String(r.id)] = Date.now(); });
  _salvarVistos(); pintarBolinhas();
  if ($('#mundo').classList.contains('virado')){ $('#vConversa').classList.remove('oculto'); render(); $('#campoVerso')?.focus(); }
  else { modoChat(true); render(); }
}
async function zapEnviar(k, txt, midia){
  try {
    const { data:{ session } } = await sbR.auth.getSession();
    const r = await fetch('/pd-zap-agora.php', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
      body: JSON.stringify({ texto: txt, para: k, midia: midia || undefined }) });
    const j = await r.json().catch(()=>({}));
    if (!r.ok || j.ok === false) return 'Não foi: ' + (j.erro || j.error || ('HTTP ' + r.status));
    carregarZap(true); return null;
  } catch(e){ return 'Não foi: ' + (e.message || e); }
}
function marcarVisto(g, k){ (VISTOS[g] = VISTOS[g] || {})[k] = Date.now(); _salvarVistos(); pintarBolinhas(); }
function visitarTarefa(tid){
  Object.keys(NOVIDADES).forEach(g => { try { NOVIDADES[g]().forEach(x => { if (x.k.startsWith(tid + ':')) (VISTOS[g] = VISTOS[g] || {})[x.k] = Date.now(); }); } catch(e){} });
  _salvarVistos(); pintarBolinhas();
}
function gadFades(){ document.querySelectorAll('.gad:not(.fechado) .gad-corpo').forEach(c => { const g = c.closest('.gad'); const mais = c.scrollHeight - c.clientHeight > 8 && c.scrollTop + c.clientHeight < c.scrollHeight - 6; g.classList.toggle('tem-mais', mais); if (!c._fade){ c._fade = 1; c.addEventListener('scroll', gadFades, { passive:true }); } }); }
function pintarBolinhas(){ setTimeout(gadFades, 60);
  document.querySelectorAll('.gad-bol').forEach(el => {
    const g = el.dataset.g; let n = 0;
    try { n = NOVIDADES[g] ? NOVIDADES[g]().filter(x => eNovo(g, x.k)).length : 0; } catch(e){}
    const ant = (window._bolAnt = window._bolAnt || {})[g] || 0; window._bolAnt[g] = n;
    el.textContent = n > 99 ? '99+' : n; el.classList.toggle('on', n > 0); el.classList.toggle('pop', n > ant);
  });
}
function listaAprov(aba = aprovAba){
  const st = APROV_ABAS[aba][1], q = semAcento(aprovQ);
  return tasksReais.filter(t => t.status === st &&
      (!q || semAcento([t.id, t.action, t.project, t.clients && t.clients.name, t.resp].join(' ')).includes(q)))
    .sort((a, b) => (parseInt(String(b.id).replace(/\D/g,''),10) || 0) - (parseInt(String(a.id).replace(/\D/g,''),10) || 0));   // o mais atual primeiro, sempre
}
function linhasAprov(todas){
  const L0 = listaAprov(), L = todas ? L0 : L0.slice(0, 6);
  if (!L.length) return `<div class="nota">${aprovQ ? 'Nada com essa busca.' : 'Nada aqui agora.'}</div>`;
  return L.map(t => {
    const novo = eNovo('aprovacoes', t.id + ':' + t.status);
    const nome = t.clients?.name || 'SD';
    return `<button class="ia-linha${novo ? ' nv' : ''}" style="width:100%;gap:10px" onclick="visitarTarefa('${t.id}');abrirAprovDireto('${t.id}')">
      ${logoCliente(nome, 28)}
      <div class="c" style="min-width:0"><div class="n" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${novo ? '<i class="nv-dot"></i>' : ''}${esc(String(t.action).slice(0, 48))}</div>
      <div class="d">${esc(nome)} · com ${esc(t.resp || '—')}${t.date_cli ? ' · prazo do cliente ' + fmtD(t.date_cli) : ''}</div></div></button>`;
  }).join('') + (!todas && L0.length > L.length ? `<button class="btn" style="width:100%;margin-top:6px;min-height:32px;font-size:11.5px" onclick="abrirAprovacoesTodas()">+ ${L0.length - L.length} mais — ver todas</button>` : '');
}
// clicou numa aprovação: abre direto a caixa do lote (se não houver lote, cai na tarefa)
async function abrirAprovDireto(id){
  try {
    const { data: sets } = await sbR.from('approval_sets').select('id').eq('task_id', id).order('created_at',{ascending:false}).limit(1);
    if (sets && sets.length){ popupIframe('/aprovacao.html?set=' + encodeURIComponent(sets[0].id), 'Aprovação — ' + id); return; }
  } catch(e){}
  abrirTarefaReal(id);
}
function pintarAprov(){
  const L = $('#apLista'); if (L) L.innerHTML = linhasAprov();
  const LJ = $('#apListaJ'); if (LJ) LJ.innerHTML = linhasAprov(true);
  document.querySelectorAll('[data-apaba]').forEach(b => { b.classList.toggle('on', b.dataset.apaba === aprovAba);
    b.firstElementChild && (b.firstElementChild.textContent = listaAprovTotal(b.dataset.apaba)); });
}
function aprovTroca(aba){ aprovAba = aba; guardarAprov(); pintarAprov(); }
function abrirAprovacoesTodas(){
  const abas = Object.entries(APROV_ABAS).map(([k, v]) => `<button data-apaba="${k}" class="${k === aprovAba ? 'on' : ''}" onclick="aprovTroca('${k}')">${v[0]} <b>${listaAprovTotal(k)}</b></button>`).join('');
  abrirJanela(`<div class="caixa invertida" data-sem-fio style="height:100%;display:flex;flex-direction:column;padding:20px 18px 14px">
    <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:25px;font-weight:400;letter-spacing:-.01em">Aprovações</h3><button class="acao-cab" style="color:var(--branco)" onclick="fecharComFio('#janela .caixa',fecharJanela)" aria-label="Fechar">✕</button></div>
    <div class="nota" style="margin:2px 0 8px">Do mais atual para o mais antigo.</div>
    <div class="ap-abas">${abas}</div>
    <input class="ap-q" placeholder="buscar por cliente, peça, pessoa…" value="${esc(aprovQ)}" oninput="aprovQ=this.value;guardarAprov();pintarAprov()">
    <div id="apListaJ" style="flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin-top:6px">${linhasAprov(true)}</div>
  </div>`, true);
}
function htmlAprovacoes(){
  const abas = Object.entries(APROV_ABAS).map(([k, v]) => `<button data-apaba="${k}" class="${k === aprovAba ? 'on' : ''}" onclick="aprovTroca('${k}')">${v[0].split(' · ')[0]} <b>${listaAprovTotal(k)}</b></button>`).join('');
  const sets = (setsReais || []).slice(0, 4);
  return gadCaixa('Aprovações',
    `<div style="display:flex;justify-content:flex-end;margin:0 0 6px"><button class="btn" style="min-height:30px;padding:4px 11px;font-size:11.5px" onclick="abrirAprovacoesTodas()">Ver todas</button></div>
     <div class="ap-abas">${abas}</div>
     <input class="ap-q" id="apQ" placeholder="buscar por cliente, peça, pessoa…" value="${esc(aprovQ)}" oninput="aprovQ=this.value;guardarAprov();pintarAprov()">
     <div id="apLista">${linhasAprov()}</div>
     ${sets.length ? `<div class="nota" style="margin:12px 0 4px">LOTES RECENTES NA APROVAÇÃO</div>` + sets.map(x => `<button class="ia-linha" style="width:100%" onclick="${x.task_id ? `abrirTarefaReal('${x.task_id}')` : `popupIframe('/aprovacao.html?set=${x.id}','Aprovação')`}"><div class="c"><div class="n">${esc(x.title || 'Lote')}</div><div class="d">${esc((x.created_at || '').slice(0, 10))}${x.task_id ? ' · ' + esc(x.task_id) : ''}</div></div></button>`).join('') : ''}`);
}
