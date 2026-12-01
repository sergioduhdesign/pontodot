// =====================================================================
// Pontodot — CHECKLIST DENTRO DA TAREFA
//   Quem cola uma lista (bullets, tópicos, numerada, uma por linha) ao criar
//   uma tarefa recebe a pergunta "é uma lista de tarefas?". Se sim, vira
//   checklist da tarefa: cada item é ticado e comentado separado, numa tarefa só.
//   Guarda em tasks.checklist (jsonb): [{ t, f, n, np, ne, por, em }]
//     t texto · f feito · n comentário · np autor do comentário · ne quando · por quem ticou · em quando
//   Usado por: index.html (tarefa aberta + chat), app.html (caixa de nova tarefa), pd-tarefa-form.js, pd-tarefa-nova.js
// =====================================================================
(function(){
  if (window.PDCK) return;
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const RB = /^\s*(?:\[[ xX✓✔]?\]|[☐☑□■▪▫◦○●✓✔])\s*(\S.*?)\s*$/;                 // caixinhas e marcadores soltos
  const RC = /^\s*(?:[-–—•*·]|\d{1,3}[.)])\s+(\S.*?)\s*$/;                          // traço, bolinha, 1. ou 1)
  const FEITO = /^\s*(?:\[[xX✓✔]\]|[☑✓✔])/;
  const nome = () => (window.perfil && perfil.name) || (window.profile && profile.name) || '';
  const toastM = m => { try { (window.toast || window.showToast)(m); } catch(e){} };

  // Lê um texto e devolve { ok, itens:[{t,f}], resto }
  function detecta(texto){
    const L = String(texto || '').split(/\r?\n/).map(l => l.replace(/\s+$/, '')).filter(l => l.trim());
    const itens = [], resto = [];
    L.forEach(l => { const m = l.match(RB) || l.match(RC); if (m) itens.push({ t: m[1].trim(), f: FEITO.test(l) }); else resto.push(l.trim()); });
    if (itens.length < 2 && L.length >= 3 && L.every(l => l.trim().length <= 90 && !/https?:\/\//i.test(l))){   // uma por linha, sem marcador
      const cab = /[:：]$/.test(L[0].trim()) ? L[0].trim() : null;
      const base = cab ? L.slice(1) : L;
      if (base.length >= 2) return { ok: true, modo: 'linhas', itens: base.map(l => ({ t: l.trim(), f: false })), resto: cab || '' };
    }
    return { ok: itens.length >= 2, modo: 'marc', itens, resto: resto.join('\n') };
  }
  // Pergunta no chat (mensagem com lista): decide antes de mandar
  function perguntaChat(r, aoSim, aoNao){
    css(); document.getElementById('pdckQ')?.remove();
    const d = document.createElement('div'); d.id = 'pdckQ';
    d.style.cssText = 'position:fixed;inset:0;z-index:9800;display:grid;place-items:center;background:rgba(0,0,0,.5);padding:16px';
    d.innerHTML = `<div style="background:#F4F3EF;color:#15161A;border-radius:18px;padding:22px;width:min(420px,100%);box-shadow:0 20px 60px rgba(0,0,0,.4);font:14px/1.5 system-ui,sans-serif">
      <div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.55">Lista detectada</div>
      <div style="font-size:17px;font-weight:600;margin:6px 0 4px">Isso é uma lista de tarefas?</div>
      <div style="opacity:.75;margin-bottom:12px">${r.itens.length} itens: ${esc(r.itens.slice(0, 3).map(i => i.t).join(' · '))}${r.itens.length > 3 ? ' …' : ''}<br>Posso criar uma tarefa só, com checklist: você tica e comenta item por item.</div>
      <div style="display:grid;gap:8px"><button data-a="s" style="font:inherit;font-weight:600;padding:12px;border-radius:12px;border:0;background:#15161A;color:#fff;cursor:pointer">Sim, criar tarefa com checklist</button>
      <button data-a="n" style="font:inherit;padding:12px;border-radius:12px;border:1px solid #d6d5d0;background:#fff;color:#15161A;cursor:pointer">Não, mandar como mensagem</button></div></div>`;
    document.body.appendChild(d);
    d.onclick = e => { const b = e.target.closest('button'); if (!b && e.target !== d) return; d.remove(); if (b && b.dataset.a === 's') aoSim(); else if (b) aoNao(); };
  }
  async function anexar(cli, id, lista){
    if (!lista || !lista.length) return { ok: true };
    const { data } = await cli.from('tasks').select('checklist').eq('id', id).maybeSingle();
    return salvar(cli, id, (Array.isArray(data && data.checklist) ? data.checklist : []).concat(lista));
  }
  const novo = i => ({ t: String(i.t).slice(0, 300), f: !!i.f, n: '', por: i.f ? nome() : null, em: i.f ? new Date().toISOString() : null });

  // ---- estilo (herda a cor do lugar onde está)
  function css(){
    if (document.getElementById('pdckCss')) return;
    const s = document.createElement('style'); s.id = 'pdckCss';
    s.textContent = `.pdck-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0 2px;padding:10px 12px;border-radius:12px;background:rgba(127,127,127,.12);border:1px solid rgba(127,127,127,.28);font-size:13px;line-height:1.4;color:inherit}
    .pdck-bar span{flex:1;min-width:180px}.pdck-bar button{font:inherit;font-size:12.5px;font-weight:600;padding:7px 14px;border-radius:999px;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;cursor:pointer}
    .pdck-bar button.s{background:#15161A;color:#fff;border-color:#15161A}.pdck-bar.ok{background:rgba(22,163,74,.12);border-color:rgba(22,163,74,.4)}
    .pdck{margin:8px 0 10px;padding:12px 14px;border-radius:14px;border:1px solid rgba(127,127,127,.3);color:inherit;font-size:13px}
    .pdck-h{display:flex;align-items:center;gap:10px;margin-bottom:8px}.pdck-h b{font-weight:500;font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.55}
    .pdck-h em{font-style:normal;font-weight:600;font-size:12px}.pdck-pg{flex:1;height:5px;border-radius:8px;background:rgba(127,127,127,.2);overflow:hidden}.pdck-pg i{display:block;height:100%;background:#16a34a;border-radius:8px;transition:width .25s}
    .pdck-i{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid rgba(127,127,127,.18)}.pdck-i:first-of-type{border-top:0}
    .pdck-c{flex:0 0 22px;width:22px;height:22px;margin-top:1px;border-radius:7px;border:1.6px solid rgba(127,127,127,.55);background:transparent;color:#fff;cursor:pointer;display:grid;place-items:center;font-size:13px;padding:0}
    .pdck-c.on{background:#16a34a;border-color:#16a34a}.pdck-t{flex:1;min-width:0;word-break:break-word}.pdck-t .x{cursor:text}.pdck-i.f .x{text-decoration:line-through;opacity:.55}
    .pdck-t small{display:block;font-size:11px;opacity:.6;margin-top:2px}.pdck-nt{display:block;margin-top:4px;padding:6px 9px;border-radius:9px;background:rgba(127,127,127,.12);font-size:12.5px}
    .pdck-a{flex:0 0 auto;display:flex;gap:2px}.pdck-a button{background:transparent;border:0;color:inherit;opacity:.55;cursor:pointer;font:inherit;font-size:11.5px;padding:3px 7px;border-radius:8px}.pdck-a button:hover{opacity:1;background:rgba(127,127,127,.15)}
    .pdck input.pdck-in{width:100%;font:inherit;font-size:13px;padding:8px 10px;border-radius:10px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;margin-top:6px;box-sizing:border-box}
    .pdck-vazio{display:flex;align-items:center;gap:10px;margin:6px 0 8px;font-size:12px;opacity:.75}.pdck-vazio button{font:inherit;font-size:12px;padding:5px 12px;border-radius:999px;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;cursor:pointer}`;
    document.head.appendChild(s);
  }

  // ---- no campo de texto de criação: pergunta quando aparece uma lista
  function pergunta(el, opts){
    if (!el || el._pdck) return; css(); el._pdck = true; opts = opts || {};
    let bar = null, t = null, ultimo = '';
    const tira = () => { if (bar){ bar.remove(); bar = null; } };
    const mostra = r => {
      tira(); bar = document.createElement('div'); bar.className = 'pdck-bar';
      bar.innerHTML = `<span><b>Isso é uma lista de tarefas?</b> Achei ${r.itens.length} itens. Posso criar como checklist: você vai ticando e comentando item por item, numa tarefa só.</span><button type="button" class="s" data-a="sim">Sim, checklist</button><button type="button" data-a="nao">Não, é texto</button>`;
      el.insertAdjacentElement('afterend', bar);
      bar.onclick = e => { const a = e.target.closest('button'); if (!a) return;
        if (a.dataset.a === 'nao'){ el.dataset.ckNao = el.value; tira(); return; }
        el._ck = (el._ck || []).concat(r.itens.map(novo)); el.value = r.resto; ultimo = el.value; el.dispatchEvent(new Event('input', { bubbles: true }));
        resumo(); };
    };
    const resumo = () => { tira(); if (!(el._ck || []).length) return;
      bar = document.createElement('div'); bar.className = 'pdck-bar ok';
      bar.innerHTML = `<span><b>Checklist com ${el._ck.length} iten${el._ck.length === 1 ? '' : 's'}</b> será criado junto com a tarefa.<br><small style="opacity:.7">${esc(el._ck.slice(0, 3).map(i => i.t).join(' · '))}${el._ck.length > 3 ? ' …' : ''}</small></span><button type="button" data-a="des">Desfazer</button>`;
      el.insertAdjacentElement('afterend', bar);
      bar.onclick = e => { if (!e.target.closest('button')) return; el.value = (el.value ? el.value + '\n' : '') + el._ck.map(i => '- ' + i.t).join('\n'); el._ck = []; el.dataset.ckNao = el.value; tira(); el.dispatchEvent(new Event('input', { bubbles: true })); }; };
    const ve = () => { const v = el.value; if (v === ultimo || v === el.dataset.ckNao) return; ultimo = v; const r = detecta(v); if (r.ok) mostra(r); else tira(); };
    el.addEventListener('paste', () => { clearTimeout(t); t = setTimeout(ve, 60); });
    el.addEventListener('input', () => { clearTimeout(t); t = setTimeout(ve, 700); });
  }
  const itens = el => (el && el._ck) ? el._ck.slice() : [];

  async function salvar(cli, id, lista){
    if (!lista || !lista.length) return { ok: true };
    const { error } = await cli.from('tasks').update({ checklist: lista }).eq('id', id);
    if (error){
      const semColuna = /checklist/i.test(error.message || '');
      if (semColuna){   // coluna ainda não existe: devolve os itens ao briefing como texto, pra nada se perder
        try { const { data } = await cli.from('tasks').select('obs').eq('id', id).maybeSingle();
          await cli.from('tasks').update({ obs: ((data && data.obs ? data.obs + '\n' : '') + lista.map(i => '- ' + i.t).join('\n')).slice(0, 4000) }).eq('id', id); } catch(e){}
      }
      toastM('Checklist ainda não está ativo no banco' + (semColuna ? ': falta rodar o SQL v195 no Supabase. Os itens foram salvos como texto no briefing.' : ': ' + error.message)); return { ok: false, erro: error };
    }
    return { ok: true };
  }

  // ---- dentro da tarefa aberta
  const hora = iso => { try { return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch(e){ return ''; } };
  function desenha(box, lista){
    css(); const st = box._ck, feitos = lista.filter(i => i.f).length;
    if (!lista.length){ box.innerHTML = `<div class="pdck-vazio"><b style="font-weight:500;font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.7">Checklist</b><button type="button" data-a="abrir">+ criar checklist / colar lista</button></div>`; return; }
    box.innerHTML = `<div class="pdck"><div class="pdck-h"><b>Checklist</b><em>${feitos}/${lista.length}</em><div class="pdck-pg"><i style="width:${Math.round(feitos / lista.length * 100)}%"></i></div></div>
      ${lista.map((i, k) => `<div class="pdck-i ${i.f ? 'f' : ''}" data-k="${k}"><button type="button" class="pdck-c ${i.f ? 'on' : ''}" data-a="tog" aria-label="marcar">${i.f ? '✓' : ''}</button>
        <div class="pdck-t"><span class="x" data-a="edit">${esc(i.t)}</span>${i.f && i.por ? `<small>feito por ${esc(String(i.por).split(' ')[0])}${i.em ? ' · ' + hora(i.em) : ''}</small>` : ''}${i.n ? `<span class="pdck-nt">${esc(i.n)}<small>${esc(String(i.np || '').split(' ')[0])}${i.ne ? ' · ' + hora(i.ne) : ''}</small></span>` : ''}</div>
        <div class="pdck-a"><button type="button" data-a="nota">${i.n ? 'editar nota' : 'comentar'}</button><button type="button" data-a="del" aria-label="remover">×</button></div></div>`).join('')}
      <input class="pdck-in" data-a="add" placeholder="Novo item (Enter) — ou cole uma lista aqui" autocomplete="off"></div>`;
  }
  async function ler(box){ const { data, error } = await box._ck.cli.from('tasks').select('checklist').eq('id', box._ck.id).maybeSingle(); if (error) throw error; return Array.isArray(data && data.checklist) ? data.checklist : []; }
  async function mut(box, fn){
    try { const L = await ler(box); const R = fn(L) || L; const { error } = await box._ck.cli.from('tasks').update({ checklist: R }).eq('id', box._ck.id); if (error) throw error; desenha(box, R); }
    catch(e){ toastM('Não consegui salvar o checklist: ' + (e.message || e)); }
  }
  async function montar(cli, id, alvo){
    const box = typeof alvo === 'string' ? document.querySelector(alvo) : alvo; if (!box) return;
    box._ck = { cli, id };
    try { desenha(box, await ler(box)); } catch(e){ box.innerHTML = /checklist/i.test((e && e.message) || '') ? '<div class="pdck-vazio">Checklist indisponível: falta rodar o SQL v195 no Supabase.</div>' : ''; return; }
    if (box._pdckLig) return; box._pdckLig = true;
    box.addEventListener('click', ev => {
      const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, it = b.closest('.pdck-i'), k = it ? +it.dataset.k : -1;
      if (a === 'abrir'){ box.innerHTML = '<div class="pdck"><div class="pdck-h"><b>Checklist</b></div><input class="pdck-in" data-a="add" placeholder="Primeiro item (Enter) — ou cole uma lista aqui" autocomplete="off"></div>'; const i = box.querySelector('.pdck-in'); if (i) i.focus(); return; }
      if (a === 'tog') mut(box, L => { const i = L[k]; if (!i) return; i.f = !i.f; i.por = i.f ? nome() : null; i.em = i.f ? new Date().toISOString() : null; });
      else if (a === 'del'){ if (confirm('Remover este item do checklist?')) mut(box, L => { L.splice(k, 1); }); }
      else if (a === 'edit' || a === 'nota'){
        const campo = it.querySelector('.pdck-in'); if (campo) return;
        const cur = a === 'edit' ? it.querySelector('.x').textContent : (it.querySelector('.pdck-nt') ? it.querySelector('.pdck-nt').firstChild.textContent : '');
        const inp = document.createElement('input'); inp.className = 'pdck-in'; inp.value = cur; inp.placeholder = a === 'edit' ? 'Texto do item' : 'Comentário sobre este item'; inp.dataset.m = a;
        it.querySelector('.pdck-t').appendChild(inp); inp.focus(); inp.select();
        const ok = () => { const v = inp.value.trim(); inp.remove();
          if (a === 'edit'){ if (v && v !== cur) mut(box, L => { if (L[k]) L[k].t = v.slice(0, 300); }); }
          else if (v !== cur) mut(box, L => { if (L[k]){ L[k].n = v.slice(0, 600); L[k].np = v ? nome() : null; L[k].ne = v ? new Date().toISOString() : null; } }); };
        inp.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); inp.onblur = null; ok(); } else if (e.key === 'Escape'){ inp.onblur = null; inp.remove(); } };
        inp.onblur = ok;
      }
    });
    const add = v => { const r = detecta(v); const novos = r.ok ? r.itens : [{ t: v.trim(), f: false }]; if (!novos.some(i => i.t)) return; mut(box, L => L.concat(novos.filter(i => i.t).map(novo))); };
    box.addEventListener('keydown', ev => { const i = ev.target; if (i.dataset && i.dataset.a === 'add' && ev.key === 'Enter'){ ev.preventDefault(); const v = i.value; i.value = ''; add(v); } });
    box.addEventListener('paste', ev => { const i = ev.target; if (!(i.dataset && i.dataset.a === 'add')) return; const tx = (ev.clipboardData || window.clipboardData).getData('text'); if (/\n/.test(tx.trim())){ ev.preventDefault(); add(tx); } });
  }

  window.PDCK = { detecta, pergunta, perguntaChat, itens, salvar, anexar, montar, novo };
})();
