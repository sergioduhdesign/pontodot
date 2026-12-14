/* qrcode4.fun · Estúdio (Studio AI). O editor da PD roda aqui "solto": nada vai para a PD.
   As peças e as imagens ficam no navegador (IndexedDB) e saem por download; marca e clientes vêm da conta do qrcode4.fun.
   Este arquivo troca o Supabase e os endpoints da PD por versões locais antes do editor carregar. */
(function(){
'use strict';
var CONTA = null, QRS = [], CLIS = [];
// ---------------- banco local (IndexedDB): pecas, midia
var DBP = null;
function db(){ if (DBP) return DBP; DBP = new Promise(function(ok, no){ var r = indexedDB.open('qr4-estudio', 1); r.onupgradeneeded = function(){ var d = r.result; if (!d.objectStoreNames.contains('pecas')) d.createObjectStore('pecas', { keyPath: 'id' }); if (!d.objectStoreNames.contains('midia')) d.createObjectStore('midia', { keyPath: 'id' }); if (!d.objectStoreNames.contains('kit')) d.createObjectStore('kit', { keyPath: 'id' }); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ no(r.error); }; }); return DBP; }
function tx(loja, modo, fn){ return db().then(function(d){ return new Promise(function(ok, no){ var t = d.transaction(loja, modo), s = t.objectStore(loja), res = fn(s); t.oncomplete = function(){ ok(res && res.result !== undefined ? res.result : res); }; t.onerror = function(){ no(t.error); }; }); }); }
var todos = function(loja){ return tx(loja, 'readonly', function(s){ return s.getAll(); }); };
var um = function(loja, id){ return tx(loja, 'readonly', function(s){ return s.get(id); }); };
var poe = function(loja, v){ return tx(loja, 'readwrite', function(s){ return s.put(v); }); };
var tira = function(loja, id){ return tx(loja, 'readwrite', function(s){ return s.delete(id); }); };
var uid = function(){ return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
var agora = function(){ return new Date().toISOString(); };
// ---------------- conta do qrcode4.fun (sessão do próprio site)
function conta(){
  return fetch('/api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'listar' }) })
    .then(function(r){ if (r.status === 401) { location.replace('/app/'); throw new Error('sair'); } return r.json(); })
    .then(function(j){ CONTA = j.conta; QRS = j.qrs || [];
      if (!CONTA || !CONTA.studio) { location.replace('/app/#plano'); throw new Error('plano'); }
      var nomes = {}; QRS.forEach(function(q){ if (q.cliente) nomes[q.cliente] = 1; });
      CLIS = [{ id: 'minha-marca', name: CONTA.nome ? 'Minha marca' : 'Minha marca', active: true }].concat(Object.keys(nomes).sort().map(function(n){ return { id: 'c:' + n, name: n, active: true }; }));
    });
}
var PRONTA = conta();
function logosDe(cid){
  var nome = cid && cid.indexOf('c:') === 0 ? cid.slice(2) : null, L = {}, i = 0;
  QRS.forEach(function(q){ if ((nome ? q.cliente === nome : !q.cliente) && q.estilo && q.estilo.marcaLogo && i < 4) { var ja = false; for (var k in L) if (L[k].file_url === q.estilo.marcaLogo) ja = true; if (!ja) { L[i ? 'alt' + i : 'principal'] = { file_url: q.estilo.marcaLogo, nome: 'Logo' }; i++; } } });
  return L;
}
// ---------------- Supabase falso: só o que o editor lê (clientes e kit da marca)
function consulta(tab){
  var f = {}, q = {
    select: function(){ return q; }, order: function(){ return q; }, limit: function(){ return q; }, in: function(){ return q; },
    eq: function(k, v){ f[k] = v; return q; },
    maybeSingle: function(){ f._um = true; return q; }, single: function(){ f._um = true; return q; },
    then: function(ok, no){ return PRONTA.then(function(){
      if (tab === 'clients') return { data: CLIS, error: null };
      if (tab === 'brand_kits') return um('kit', f.client_id || 'x').then(function(k){ k = k || { id: f.client_id, colors: [], fonts: [], elements: [] }; k.logos = Object.assign(logosDe(f.client_id), k.logos || {}); return { data: k, error: null }; });
      return { data: f._um ? null : [], error: null };
    }).then(ok, no); }
  };
  return q;
}
window.supabase = { createClient: function(){ return {
  auth: { getSession: function(){ return PRONTA.then(function(){ return { data: { session: { access_token: 'qr4', user: { id: 'qr4', email: CONTA && CONTA.email } } } }; }); }, onAuthStateChange: function(){ return { data: { subscription: { unsubscribe: function(){} } } }; } },
  from: consulta, channel: function(){ var c = { on: function(){ return c; }, subscribe: function(){ return c; } }; return c; }, removeChannel: function(){}
}; } };
// QR da conta como imagem (entra na galeria do editor, pronto para pôr na arte)
var QRIMG = {};
function qrImagem(q){
  if (QRIMG[q.slug]) return QRIMG[q.slug];
  QRIMG[q.slug] = (q.estilo && q.estilo.marcaLogo ? QRArte.carregarUrl(q.estilo.marcaLogo).catch(function(){ return null; }) : Promise.resolve(null))
    .then(function(lg){ return QRArte.gerar('https://qrcode4.fun/c/' + q.slug, lg, { so: (q.estilo && q.estilo.variante) || 'classico', modulo: 16, ler: false }); })
    .then(function(r){ return r.estilos[0] ? r.estilos[0].canvas.toDataURL('image/png') : null; }).catch(function(){ return null; });
  return QRIMG[q.slug];
}
// ---------------- endpoints da PD, respondidos aqui
function baixa(nome, dataUrl){ var a = document.createElement('a'); a.href = dataUrl; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }
function nomeArq(s){ return String(s || 'peca').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'peca'; }
var H = {
  'pd-estudio.php': function(b){
    switch (b.acao) {
      case 'listar': return todos('pecas').then(function(ps){ ps = ps.filter(function(p){ return !p.arquivada && (!b.client_id || p.client_id === b.client_id) && (!b.modelos || p.modelo); }).sort(function(a, c){ return String(c.mudado_em).localeCompare(String(a.mudado_em)); });
        var semDoc = ps.map(function(p){ var x = Object.assign({}, p); delete x.doc; return x; });
        return { pecas: semDoc, itens: semDoc.map(function(p){ var cl = CLIS.filter(function(c){ return c.id === p.client_id; })[0]; return { id: p.id, tipo: p.formato && p.formato.impresso ? 'grafica' : 'arte', nome: p.nome, cliente: cl ? cl.name : '', client_id: p.client_id, mudado_em: p.mudado_em, thumb: p.thumb_url }; }) }; });
      case 'abrir': return um('pecas', b.id).then(function(p){ if (!p) throw new Error('Peça não encontrada neste navegador.'); return { peca: p }; });
      case 'salvar': return (b.id ? um('pecas', b.id) : Promise.resolve(null)).then(function(ant){
        var p = Object.assign({}, ant || { id: uid(), criado_em: agora() }, { nome: (b.nome || 'Sem nome').slice(0, 120), doc: b.doc, client_id: b.client_id || null, formato: b.formato || (ant && ant.formato), modelo: !!b.modelo, mudado_em: agora() });
        if (b.thumb) p.thumb_url = b.thumb;
        return poe('pecas', p).then(function(){ var x = Object.assign({}, p); delete x.doc; return { ok: true, peca: x }; }); });
      case 'arquivar': return um('pecas', b.id).then(function(p){ if (p) { p.arquivada = b.arquivada !== false; return poe('pecas', p); } }).then(function(){ return { ok: true }; });
      case 'ocultar': return { ok: true };
      case 'apagar': return tira('pecas', b.id).then(function(){ return { ok: true }; });
      case 'exportar': var lista = b.arquivos || (b.imagem ? [{ sufixo: '', imagem: b.imagem, tipo: b.tipo || 'png' }] : []), base = nomeArq(b.nome), saida = [];
        lista.slice(0, 12).forEach(function(a, i){ var ext = a.tipo === 'jpg' ? 'jpg' : 'png', n = base + (a.sufixo ? '-' + a.sufixo : '') + '.' + ext; setTimeout(function(){ baixa(n, a.imagem); }, i * 350); saida.push({ nome: n, sufixo: a.sufixo || '', url: a.imagem, em: agora() }); });
        return { ok: true, arquivos: saida, aviso: 'Os arquivos foram baixados para o seu computador.' };
      case 'galeria': return todos('midia').then(function(ms){
        var itens = ms.filter(function(m){ return !b.client_id || !m.client_id || m.client_id === b.client_id; }).map(function(m){ return { id: m.id, nome: m.nome, tipo: m.tipo, arquivo: m.url, url: m.url, thumb: m.url, cheia: m.url, bytes: m.bytes || 0, modificado: m.em }; });
        var nome = b.client_id && b.client_id.indexOf('c:') === 0 ? b.client_id.slice(2) : null;
        var qs = QRS.filter(function(q){ return q.status === 'ativo' && (nome ? q.cliente === nome : true); }).slice(0, 40);
        return Promise.all(qs.map(qrImagem)).then(function(us){ qs.forEach(function(q, i){ if (us[i]) itens.push({ id: 'qr-' + q.slug, nome: 'QR · ' + q.nome, tipo: 'foto', arquivo: us[i], url: us[i], thumb: us[i], cheia: us[i], modificado: q.atualizado_em }); }); return { itens: itens, pasta_url: null }; }); });
      case 'subir': var a = b.arquivo || b; var m = { id: uid(), nome: a.nome || a.name || 'imagem', tipo: /svg/.test(a.mime || '') ? 'vetor' : /video/.test(a.mime || '') ? 'video' : 'foto', url: a.b64 && a.b64.indexOf('data:') === 0 ? a.b64 : 'data:' + (a.mime || 'image/png') + ';base64,' + (a.b64 || ''), client_id: b.client_id || null, em: agora(), bytes: (a.b64 || '').length * .75 };
        return poe('midia', m).then(function(){ return { ok: true, id: m.id, url: m.url }; });
      case 'elementos': return { itens: [] };
      case 'banco_listar': return { bancos: [] };
      case 'banco_salvar': case 'banco_apagar': return { ok: true };
      case 'fontes': return { fontes: [], drive: false };
      case 'fontes_casa': return { fontes: [] };
      case 'fonte_subir': throw new Error('Fontes próprias chegam em breve. Use as fontes da lista.');
      case 'kit_cor_salvar': return um('kit', b.client_id || 'x').then(function(k){ k = k || { id: b.client_id, colors: [], fonts: [], elements: [] }; k.colors = (k.colors || []).concat([{ hex: b.hex || b.cor, nome: b.nome || '' }]); return poe('kit', k).then(function(){ return { ok: true, colors: k.colors }; }); });
      default: return { ok: true };
    }
  },
  'pd-oficina.php': function(b){
    if (b.acao === 'pedir' && b.modulo === 'pdf' && b.entrada && b.entrada.html) {
      var w = window.open('', '_blank'); if (!w) throw new Error('Libere as janelas do navegador para gerar o PDF.');
      w.document.open(); w.document.write(b.entrada.html.replace('</body>', '<script>window.onload=function(){setTimeout(function(){window.print()},700)}<\/script></body>')); w.document.close();
      return { trabalho: { id: null, status: 'pronto' }, aviso: 'Na janela que abriu, escolha Salvar como PDF.' };
    }
    if (b.acao === 'anexar') return { ok: true, url: b.arquivo && b.arquivo.b64 };
    throw new Error('Este recurso ainda não está no Estúdio do qrcode4.fun.');
  },
  'pd-estudio-ia.php': function(){ throw new Error('A IA de derivações chega em breve no Studio AI.'); },
  'pd-banco.php': function(b){ return b.acao === 'listar' || b.acao === 'buscar' ? { itens: [], bancos: [] } : { ok: true }; },
  'pd-copy.php': function(){ return { itens: [], copys: [] }; },
  'pd-escola.php': function(){ return { ok: true }; }
};
var fetchOrig = window.fetch.bind(window);
window.fetch = function(u, op){
  var s = typeof u === 'string' ? u : (u && u.url) || '', m = s.match(/^(?:https?:\/\/[^/]+)?\/(pd-[a-z-]+\.php)/);
  if (m && H[m[1]]) {
    var b = {}; try { b = JSON.parse((op && op.body) || '{}'); } catch(e){}
    return PRONTA.then(function(){ return H[m[1]](b); }).then(function(j){ return new Response(JSON.stringify(j || {}), { status: 200, headers: { 'Content-Type': 'application/json' } }); },
      function(e){ return new Response(JSON.stringify({ error: e.message, erro: e.message }), { status: 400, headers: { 'Content-Type': 'application/json' } }); });
  }
  return fetchOrig(u, op);
};
window.QR4_ESTUDIO = { conta: function(){ return CONTA; }, exporta: function(){ return todos('pecas').then(function(ps){ baixa('estudio-qrcode4fun-' + new Date().toISOString().slice(0, 10) + '.json', 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ versao: 1, pecas: ps }))); }); },
  importa: function(f){ return f.text().then(function(t){ var j = JSON.parse(t); return Promise.all((j.pecas || []).map(function(p){ return poe('pecas', p); })); }); } };
})();
