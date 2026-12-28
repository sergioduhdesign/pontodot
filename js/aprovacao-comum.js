// =====================================================================
// SD Workflow — APROVAÇÃO: módulo comum
//
// Uma fonte só para o que antes estava duplicado (e divergente) entre
// novo-lote.html, aprovacao.html (equipe) e ver.html (cliente):
//
//   AP.lerPacote(files, opts)   leitor de ZIP/pasta/arquivos soltos
//   AP.lerPlanilha(u8)          leitor do Excel modelo (7 colunas+)
//   AP.casarPecas(pecas, ...)   casa o que subiu com as peças do lote
//   AP.parseComentario(body)    separa ARTE / TEXTO / geral
//   AP.montarComentario(a, t)   monta o comentário a partir dos 2 campos
//   AP.falaHTML(body)           mostra o comentário com os rótulos
//   AP.gerarPDF(opts)           PDF 16:9 com cada arte na proporção real
//   AP.gerarExcelCorrecoes(o)   Excel de correções (mesmo modelo do upload)
//
// Depende de: JSZip (pacote), XLSX (planilhas), jsPDF (PDF), mammoth
// (opcional, .docx). Não depende de login: roda também no link público.
// =====================================================================
(function(){
'use strict';

const AP = {};

const IMG  = /\.(jpe?g|png|webp|gif)$/i;
const VID  = /\.(mp4|mov|webm|m4v)$/i;
const TXT  = /\.(txt|md)$/i;
const DOC  = /\.docx$/i;
const XLS  = /\.xlsx$/i;
const LIXO = /(__MACOSX|\.DS_Store|thumbs\.db|desktop\.ini|(^|\/)\._)/i;
AP.RE = { IMG, VID, TXT, DOC, XLS, LIXO };

// DATA DE PUBLICAÇÃO — sempre horário de Brasília, em qualquer navegador.
// Grava com o fuso escrito (-03:00): serve tanto se a coluna guardar fuso
// quanto se não guardar. Lê: sem fuso = Brasília.
AP.quando = function(v){
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  const s = String(v).trim().replace(' ', 'T');
  const d = new Date(/(Z|[+\-]\d\d:?\d\d)$/i.test(s) ? s : s + '-03:00');
  return isNaN(d) ? null : d;
};
AP.dataBanco = function(dia, hora){
  return dia ? `${dia}T${String(hora || '09:00').slice(0,5)}:00-03:00` : null;
};
AP.instanteBanco = function(d){
  d = AP.quando(d); if (!d) return null;
  const p = new Intl.DateTimeFormat('en-CA', { timeZone:'America/Sao_Paulo', year:'numeric', month:'2-digit',
    day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23' }).formatToParts(d);
  const g = t => (p.find(x => x.type === t) || {}).value;
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}:00-03:00`;
};

AP.mime = function(nome){
  const e = String(nome||'').split('.').pop().toLowerCase();
  return ({ jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp', gif:'image/gif',
            mp4:'video/mp4', mov:'video/quicktime', webm:'video/webm', m4v:'video/mp4',
            pdf:'application/pdf' })[e] || 'application/octet-stream';
};

AP.ehVideo = function(m){
  return ((m?.mime)||'').startsWith('video') || VID.test((m?.name || m?.url || '').split('?')[0]);
};

// ---------------------------------------------------------------------
// NORMALIZAÇÃO DE CHAVES — "01 - Carrossel Margens.jpg" e
// "carrossel_margens" precisam bater. Sem acento, sem extensão,
// separadores viram espaço.
// ---------------------------------------------------------------------
function norm(s){
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().trim()
    .replace(/\.(jpe?g|png|webp|gif|mp4|mov|webm|m4v|pdf|txt|md|psd|ai|pptx?)$/i,'')
    .replace(/[\s_\-.]+/g,' ').trim();
}
// Tira só um número de ORDEM do início ("01 - Carrossel" → "carrossel").
// Datas como "02-10-Stories" ficam intactas: "02 10 stories" não pode
// virar "10 stories", senão o dia 02 e o dia 04 colidem.
function semNumero(s){ return norm(s).replace(/^\d+\s+(?=[^\d\s])/,'').trim(); }
function ultimo(path){ return String(path||'').split('/').filter(Boolean).pop() || ''; }
function variantes(lista){
  const out = new Set();
  lista.forEach(v => {
    if (!v) return;
    [norm(v), norm(ultimo(v)), semNumero(ultimo(v))].forEach(x => { if (x) out.add(x); });
  });
  return out;
}
AP.norm = norm;

// =====================================================================
// LEITOR DE PACOTE
// Aceita: um .zip, vários arquivos soltos, ou uma mistura (zip dentro
// da seleção é expandido). Regras (as mesmas de sempre):
//   · cada subpasta = uma peça (2+ imagens = carrossel, vídeo = reels,
//     "stor" no nome = stories)
//   · arquivos na raiz (ou numa pasta que tem subpastas) = posts soltos
//   · .xlsx no pacote manda no texto (casa por ARQUIVO_OU_PASTA / ID_PECA)
//   · .txt na pasta = legenda · .docx da semana = legenda (opcional)
// =====================================================================
async function entradas(files){
  const out = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      const zip = await JSZip.loadAsync(f);
      Object.values(zip.files).forEach(z => {
        if (z.dir || LIXO.test(z.name)) return;
        out.push({ path: z.name, blob: () => z.async('blob'),
                   text: () => z.async('string'), buf: () => z.async('arraybuffer') });
      });
    } else if (!LIXO.test(f.name)) {
      const path = f.webkitRelativePath || f.name;
      out.push({ path, blob: async () => f, text: () => f.text(), buf: () => f.arrayBuffer() });
    }
  }
  return out;
}

function separarLegenda(txt){
  const tags = [], corpo = [];
  String(txt||'').split(/\r?\n/).forEach(l => {
    const t = l.trim();
    if (t && /^(#[^\s#]+[\s]*)+$/.test(t)) tags.push(t); else corpo.push(l);
  });
  return { legenda: corpo.join('\n').trim(), hashtags: tags.join(' ').trim() };
}
AP.separarLegenda = separarLegenda;

// .txt de ANÚNCIO de campanha (formato que a IA entrega): cabeçalho "CHAVE: valor" + "LEGENDA" + texto.
// O cabeçalho NÃO é legenda: vira dado da campanha; legenda é só o que vem depois de LEGENDA.
const _semAc = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '');
const _chaveTxt = s => _semAc(s).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
const _CAMPOS_ANUNCIO = { ANUNCIO:'anuncio', PUBLICO:'publico', ETAPA:'etapa', RODADA:'rodada', PECA:'peca', TITULO_DO_ANUNCIO:'titulo', TITULO:'titulo', BOTAO:'botao', DESCRICAO:'descricao', DESCRICAO_DO_ANUNCIO:'descricao' };
function lerAnuncioTxt(txt){
  const L = String(txt || '').split(/\r?\n/), meta = {}; let i = 0;
  for (; i < L.length; i++) {
    const t = L[i].trim(); if (!t) continue;
    if (/^LEGENDA\s*:?\s*$/.test(_semAc(t).toUpperCase())) { i++; break; }
    const m = t.match(/^([^:]{2,32}):\s*(.*)$/); const k = m && _CAMPOS_ANUNCIO[_chaveTxt(m[1])];
    if (!k) break; meta[k] = m[2].trim();
  }
  if (!meta.anuncio) return null;
  return { meta, texto: L.slice(i).join('\n').trim() };
}
async function lerTxtPeca(e){
  const bruto = await e.text(), an = lerAnuncioTxt(bruto);
  if (an) { const sep = separarLegenda(an.texto); return { legenda: sep.legenda, hashtags: sep.hashtags, anuncio: an.meta }; }
  const sep = separarLegenda(bruto); return { legenda: sep.legenda, hashtags: sep.hashtags, anuncio: null };
}
AP.lerAnuncioTxt = lerAnuncioTxt;

const DIAS_SEMANA = { segunda:1, terca:2, 'terça':2, quarta:3, quinta:4, sexta:5, sabado:6, 'sábado':6, domingo:7 };
function diaDoNome(texto){
  const t = (texto||'').toLowerCase();
  let m = t.match(/dia[\s._-]*(\d{1,2})/);
  if (m) return +m[1];
  for (const [nome, num] of Object.entries(DIAS_SEMANA)) if (t.includes(nome)) return num;
  m = t.match(/(?:^|[^\d])(\d{1,2})(?:[^\d]|$)/);
  return m ? +m[1] : null;
}

// .docx da semana: H2 = DIA N · H3 = peça (POST/STORY) · H4 = seção
async function lerDocSemana(arrayBuffer){
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer });
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  const dias = {};
  let dia = null, peca = null, secao = null;
  for (const elx of body.children) {
    const tag = elx.tagName, txt = (elx.textContent||'').trim();
    if (!txt || tag === 'H1') continue;
    if (tag === 'H2') {
      const m = txt.match(/dia\s*(\d{1,2})/i);
      if (m) { dia = dias[+m[1]] = { post: null, stories: [] }; peca = null; }
      continue;
    }
    if (!dia) continue;
    if (tag === 'H3') {
      if (/^(post|carrossel|reels|feed)/i.test(txt)) {
        const partes = txt.split('|');
        peca = { tipo:'post', titulo: (partes[1]||partes[0]).trim(), legenda:'' };
        dia.post = peca; secao = null;
      } else if (/^stor/i.test(txt)) {
        peca = { tipo:'story', texto:'' }; dia.stories.push(peca); secao = 'texto';
      } else { peca = null; }
      continue;
    }
    if (tag === 'H4') { secao = /legenda/i.test(txt) ? 'legenda' : null; continue; }
    if (!peca) continue;
    if (peca.tipo === 'post' && secao === 'legenda') peca.legenda += txt + '\n';
    if (peca.tipo === 'story') peca.texto += txt + '\n';
  }
  return dias;
}

// Lê o Excel — modelo novo (ARQUIVO_OU_PASTA…), o de correções (mesmas
// colunas + STATUS, CORRECAO_*, ID_PECA…) e o antigo de 12 colunas.
AP.lerPlanilha = function(u8){
  const wb = XLSX.read(u8, {type:'array'});
  const nome = wb.SheetNames.includes('IMPORTACAO') ? 'IMPORTACAO' : wb.SheetNames[0];
  const raw = XLSX.utils.sheet_to_json(wb.Sheets[nome], {header:1, defval:'', raw:false});

  let h = -1, novo = false;
  for (let i = 0; i < raw.length; i++){
    const up = raw[i].map(c => String(c).trim().toUpperCase());
    if (up.includes('ARQUIVO_OU_PASTA')) { h = i; novo = true; break; }
    if (up.includes('DIA')) { h = i; break; }
  }
  if (h < 0) throw new Error('Não achei o cabeçalho — preciso da coluna ARQUIVO_OU_PASTA (modelo novo) ou DIA (antigo).');

  const head = raw[h].map(x => String(x).trim().toUpperCase());
  const col = n => head.indexOf(n);
  const out = [];
  let temaAtual = '';

  raw.slice(h+1).forEach(l => {
    const g = nm => { const i = col(nm); return i >= 0 ? String(l[i]||'').trim() : ''; };
    const chave = novo ? g('ARQUIVO_OU_PASTA') : g('ARQUIVOS');
    if (!chave && !g('TITULO') && !g('LEGENDA') && !g('ID_PECA')) return;
    if (!novo && g('TEMA')) temaAtual = g('TEMA');

    let tipo = g('TIPO').toUpperCase();
    if (tipo === 'POST') tipo = 'FEED';
    if (tipo === 'POST DE BLOG') tipo = 'BLOG';
    if (tipo === 'CAPA' || tipo === 'CAPA DO SITE') tipo = 'CAPA_SITE';

    const roteiro = novo ? [] : g('ROTEIRO').split('\n').map(x=>x.trim()).filter(Boolean)
      .map(l2 => { const p = l2.split('|').map(x => x.trim());
                   return { cena: p[0]||'', desc: p[1]||'', texto: p[2]||'' }; });

    out.push({
      id: g('ID_PECA') || null,
      dia: g('DIA') || '—',
      data: g('DATA'), hora: g('HORA'),
      tema: temaAtual,
      tipo: ['FEED','CARROSSEL','STORIES','REELS','MATERIAL','BLOG','CAPA_SITE'].includes(tipo) ? tipo : (novo ? '' : 'FEED'),
      titulo: g('TITULO'),
      headline: novo ? '' : g('HEADLINE'),
      arte: novo ? '' : g('DIRECAO_ARTE'),
      legenda: g('LEGENDA'), hashtags: g('HASHTAGS'),
      arquivos: chave.split(';').map(x => x.trim()).filter(Boolean),
      artes: g('ARTES').split(/[;\n]/).map(x => x.trim()).filter(Boolean),
      roteiro
    });
  });
  return out;
};

// =====================================================================
// TIPO DA PEÇA — deduzido, pra ninguém mudar 30 selects na mão.
// Ordem: o NOME do arquivo/pasta fala primeiro; depois o CONTEXTO da
// tarefa (ação, projeto, observação). Impresso/mídia = Material.
// O Excel (coluna TIPO), quando existe, ganha de tudo.
// =====================================================================
const RE_MATERIAL = /\b(press|imprensa|an[uú]ncio|anuncio|jornal|revista|folder|folheto|flyer|panfleto|outdoor|busdoor|front ?light|backlight|banner|faixa|totem|placa|empena|tapume|mupi|mobili[aá]rio|book|apresenta[cç][aã]o|catalogo|cat[aá]logo|manual|papelaria|cart[aã]o|convite|e-?mail ?mkt|email marketing|newsletter|r[aá]dio|spot|impresso|m[ií]dia off|off-?line|plotagem|adesivo|sinaliza[cç][aã]o|stand|lona|material)\b/i;
const RE_STORIES  = /stor(y|ies)/i;
const RE_REELS    = /\breels?\b/i;
const RE_ANUNCIO  = /\b(an[uú]ncios?|ads?|tr[áa]fego pago)\b/i;
const RE_CARROSSEL = /carross|carousel/i;
const RE_SOCIAL   = /\b(post|posts|feed|social|redes|insta|instagram|facebook|linkedin|tiktok|carross|carousel|stor(y|ies)|reels?)\b/i;

AP.deduzirTipo = function(nome, contexto, nArtes, temVideo){
  const n = norm(nome) + ' ' + String(nome || '').toLowerCase();
  const c = String(contexto || '').toLowerCase();
  // 1) o nome do arquivo/pasta
  if (RE_ANUNCIO.test(n)) return 'anuncio';
  if (RE_STORIES.test(n)) return 'stories';
  if (RE_REELS.test(n)) return 'reels';
  if (RE_CARROSSEL.test(n)) return 'carrossel';
  if (/\b(post|feed)\b/i.test(n)) return nArtes >= 2 ? 'carrossel' : 'feed';   // "post" no nome ganha de "revista" (nome de marca)
  if (RE_MATERIAL.test(n)) return 'material';
  // 2) o contexto da tarefa: impresso/mídia sem cara de rede social
  if (RE_MATERIAL.test(c) && !RE_SOCIAL.test(c)) return 'material';
  if (RE_STORIES.test(c) && !RE_SOCIAL.test(c.replace(/stor(y|ies)/gi, ''))) return 'stories';
  // 3) a estrutura
  if (temVideo) return 'reels';
  return nArtes >= 2 ? 'carrossel' : 'feed';
};

// BLOG / CAPA_SITE: peças que vão pro site do cliente (cron w_sites publica no WP quando aprovadas)
const KIND_XLS = { FEED:'feed', CARROSSEL:'carrossel', STORIES:'stories', REELS:'reels', ANUNCIO:'anuncio', MATERIAL:'material',
  BLOG:'blog', 'POST DE BLOG':'blog', CAPA_SITE:'capa_site', 'CAPA DO SITE':'capa_site', CAPA:'capa_site' };

// opts: { doc:true|false, onStatus:fn }
// Retorna { pecas:[...], linhas:[...] }
AP.lerPacote = async function(files, opts){
  opts = opts || {};
  const st = opts.onStatus || (()=>{});
  st('Lendo o pacote…');

  let todas = opts.entradas ? opts.entradas : await entradas([...files]);
  todas = await AP.expandirPdfs(todas, opts, st);

  const porPasta = {};
  todas.forEach(e => {
    const partes = e.path.split('/');
    const arquivo = partes.pop();
    const pasta = partes.join('/');
    (porPasta[pasta] = porPasta[pasta] || []).push({ e, nome: arquivo });
  });

  const pastas = Object.keys(porPasta).sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));
  const ehMidia = a => IMG.test(a.nome) || VID.test(a.nome);
  const totalMidia = todas.filter(e => IMG.test(e.path) || VID.test(e.path)).length;
  let lidas = 0;
  const pecas = [];

  for (const pasta of pastas) {
    const arqs = porPasta[pasta];
    const midias = arqs.filter(ehMidia).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR',{numeric:true}));
    const txts = arqs.filter(a => TXT.test(a.nome));
    if (!midias.length) continue;

    let legPasta = '', hashPasta = '', anuncioPasta = null;
    if (txts.length && pasta !== '') {
      const sep = await lerTxtPeca(txts[0].e);
      legPasta = sep.legenda; hashPasta = sep.hashtags; anuncioPasta = sep.anuncio;
    }

    const temSubpastaComMidia = pastas.some(p2 => p2 !== pasta && p2.startsWith(pasta + '/')
      && porPasta[p2].some(ehMidia));
    // CAMPANHA: vários .txt de anúncio na mesma pasta = um anúncio por arte (casa pelo campo PEÇA ou pelo nome do .txt)
    const anunciosDaPasta = [];
    if (txts.length > 1) for (const t of txts) { try { const r = await lerTxtPeca(t.e); if (r.anuncio) anunciosDaPasta.push({ t, r }); } catch (e) { /* .txt ilegível: segue como antes */ } }
    const individual = pasta === '' || temSubpastaComMidia || anunciosDaPasta.length > 1;
    const grupos = individual
      ? midias.map(m => ({ nomeBase: m.nome.replace(/\.[^.]+$/,''), lista: [m], individual: true }))
      : [{ nomeBase: ultimo(pasta), lista: midias, individual: false }];

    for (const g of grupos) {
      let legenda = legPasta, hashtags = hashPasta, anuncio = anuncioPasta;
      if (g.individual) {
        const basePeca = x => norm(String(x || '').replace(/\.[^.]+$/, ''));
        const dosAnuncios = anunciosDaPasta.find(a => a.r.anuncio.peca && basePeca(a.r.anuncio.peca) === norm(g.nomeBase))
          || anunciosDaPasta.find(a => norm(a.t.nome.replace(/\.[^.]+$/, '')) === norm(g.nomeBase));
        if (dosAnuncios) { legenda = dosAnuncios.r.legenda; hashtags = dosAnuncios.r.hashtags; anuncio = dosAnuncios.r.anuncio; }
        else {
          const t = txts.find(x => norm(x.nome) === norm(g.nomeBase));
          if (t) { const sep = await lerTxtPeca(t.e); legenda = sep.legenda; hashtags = sep.hashtags; anuncio = sep.anuncio; }
          else { legenda = ''; hashtags = ''; anuncio = null; }
        }
      }

      // lê as artes do zip em paralelo (lotes de 6), mantendo a ordem
      const fl = [];
      for (let k = 0; k < g.lista.length; k += 6) {
        const parte = await Promise.all(g.lista.slice(k, k + 6).map(async m => {
          const blob = await m.e.blob();
          let f2 = (blob instanceof File && blob.name === m.nome) ? blob
                   : new File([blob], m.nome, { type: AP.mime(m.nome) });
          if (IMG.test(m.nome)) f2 = await AP.imagemLeve(f2);   // MÁQUINA DE ENTRADA: imagem pesada já nasce leve (antes subia do tamanho original)
          lidas++; st(`Extraindo artes… ${lidas} de ${totalMidia}`);
          return { file: f2, url: URL.createObjectURL(f2), nome: m.nome, path: m.e.path };
        }));
        fl.push(...parte);
      }

      const temVideo = fl.some(f => VID.test(f.nome));
      const kind = AP.deduzirTipo(g.nomeBase + ' ' + pasta, opts.contexto, fl.length, temVideo);

      pecas.push({
        titulo: g.nomeBase.replace(/^\d+[\s.\-_]*/,'').trim() || g.nomeBase,
        ordem: pasta + '/' + g.nomeBase,
        _pasta: pasta, _nomeBase: g.nomeBase, individual: g.individual,
        // A chave que vai pro banco (approval_items.source_key) e volta no
        // Excel como ARQUIVO_OU_PASTA: arquivo solto = nome do arquivo;
        // grupo = caminho da pasta dentro do pacote.
        chave: g.individual ? g.lista[0].nome : pasta,
        kind, files: fl, legenda, hashtags, anuncio: anuncio || null, fonteLegenda: legenda ? 'txt' : '',
        dataPub:'', horaPub:'09:00', linha: null
      });
    }
  }

  // ---- Excel no pacote: casa por chave e GANHA de .txt/.docx ----
  const linhas = [];
  let setupCampanha = null;
  for (const x of todas.filter(e => XLS.test(e.path))) {
    st('Lendo planilha ' + ultimo(x.path) + '…');
    try {
      const buf = await x.buf();
      // Excel de SETUP DE CAMPANHA (abas CAMPANHA + ANUNCIOS): não é planilha de posts — vira o setup da campanha
      if (typeof CampSetup !== 'undefined' && CampSetup.ehSetup(XLSX.read(buf, { type: 'array' }))) {
        if (!setupCampanha) setupCampanha = CampSetup.ler(buf);
        continue;
      }
      const ls = AP.lerPlanilha(new Uint8Array(buf));
      ls.forEach(l => { l._fonte = ultimo(x.path); linhas.push(l); });
    } catch(e) { console.warn('Planilha não lida:', x.path, e.message); }
  }
  if (linhas.length) {
    const porChave = {};
    linhas.forEach(l => [...l.arquivos, ...l.artes].forEach(a => variantes([a]).forEach(k => { porChave[k] = porChave[k] || l; })));
    pecas.forEach(p => {
      const ks = [...variantes([p.chave, p._nomeBase, p._pasta]),
                  ...p.files.flatMap(f => [...variantes([f.nome, f.path])])];
      const l = ks.map(k => porChave[k]).find(Boolean);
      if (!l) return;
      p.linha = l; l._usada = true;
      if (l.legenda) { p.legenda = l.legenda; p.fonteLegenda = 'xlsx'; }
      if (l.hashtags) p.hashtags = l.hashtags;
      if (l.titulo) p.titulo = l.titulo;
      if (l.tipo && KIND_XLS[l.tipo]) p.kind = KIND_XLS[l.tipo];
      if (l.data) {
        const pp = l.data.split('/');
        if (pp.length === 3) p.dataPub = `${pp[2].length===2?'20'+pp[2]:pp[2]}-${pp[1].padStart(2,'0')}-${pp[0].padStart(2,'0')}`;
      }
      if (l.hora) p.horaPub = l.hora;
    });
  }

  // ---- .docx da semana: só preenche o que o Excel não resolveu ----
  if (opts.doc !== false && typeof mammoth !== 'undefined') {
    for (const d of todas.filter(e => DOC.test(e.path))) {
      st('Lendo textos de ' + ultimo(d.path) + '…');
      try {
        const dias = await lerDocSemana(await d.buf());
        const prefixo = d.path.split('/').slice(0,-1).join('/');
        pecas.forEach(p => {
          if (prefixo && !(p._pasta === prefixo || p._pasta.startsWith(prefixo + '/'))) return;
          const dia = diaDoNome(p._pasta.slice(prefixo.length) + ' ' + p._nomeBase);
          const info = dia != null ? dias[dia] : null;
          if (!info) return;
          if (p.kind === 'stories' && info.stories.length && !p.legenda) {
            p.legenda = info.stories.map((sx,i)=>`STORY ${i+1} — ${sx.texto.trim()}`).join('\n\n');
            p.fonteLegenda = 'doc';
          } else if (p.kind !== 'stories' && info.post) {
            if (!p.legenda && info.post.legenda.trim()) { p.legenda = info.post.legenda.trim(); p.fonteLegenda = 'doc'; }
            if (info.post.titulo) p.titulo = info.post.titulo;
          }
        });
      } catch(e) { console.warn('Doc não lido:', d.path, e.message); }
    }
  }

  pecas.sort((a,b)=>a.ordem.localeCompare(b.ordem,'pt-BR',{numeric:true}));
  return { pecas, linhas, setupCampanha };
};

// =====================================================================
// CASAMENTO — o que subiu × as peças que já estão no lote
//
// Força da evidência (maior ganha; empate = ambíguo, a pessoa escolhe):
//   ID_PECA da planilha ........... 1000
//   source_key (chave original) .... 120 / 100
//   pasta original das artes ........ 90
//   nome do arquivo (peça de 1 arte)  70
//   título da peça ................... 50
// =====================================================================
function chavesItem(it){
  const media = Array.isArray(it.media) ? it.media : [];
  const k = { key: variantes([it.source_key]), pasta: new Set(), arquivo: new Set(), titulo: variantes([it.title]) };
  media.forEach(m => {
    if (m.path && m.path.includes('/')) variantes([m.path.split('/').slice(0,-1).join('/')]).forEach(x => k.pasta.add(x));
  });
  if (media.length === 1) variantes([media[0].name, media[0].path]).forEach(x => k.arquivo.add(x));
  return k;
}
function inter(a, b){ for (const x of a) if (b.has(x)) return true; return false; }

AP.pontuar = function(peca, it, ki){
  ki = ki || chavesItem(it);
  if (peca.linha && peca.linha.id && peca.linha.id === it.id) return 1000;
  const pk = variantes([peca.chave, peca._nomeBase, peca.individual ? '' : peca._pasta]);
  const pf = new Set(); peca.files.forEach(f => variantes([f.nome]).forEach(x => pf.add(x)));
  let s = 0;
  if (it.source_key && norm(it.source_key) === norm(peca.chave)) s = Math.max(s, 120);
  if (inter(pk, ki.key)) s = Math.max(s, 100);
  if (!peca.individual && inter(pk, ki.pasta)) s = Math.max(s, 90);
  if (peca.individual && inter(pf, ki.arquivo)) s = Math.max(s, 70);
  if (inter(pk, ki.titulo)) s = Math.max(s, 50);
  // Peça antiga (sem chave gravada): todas as artes que chegaram têm
  // nome de uma arte que já está nesta peça → é ela. Nomes genéricos
  // ("01.jpg") empatam entre peças e caem na escolha manual.
  const nomesItem = new Set();
  (it.media||[]).forEach(m => variantes([m.name, m.path]).forEach(x => nomesItem.add(norm(x))));
  if (peca.files.length && peca.files.every(f => nomesItem.has(norm(f.nome)))) s = Math.max(s, 80);
  if (peca.linha && peca.linha.titulo && inter(variantes([peca.linha.titulo]), ki.titulo)) s = Math.max(s, 50);
  return s;
};

// Devolve o id da peça do lote (ou null se não houver casamento claro)
AP.casarPeca = function(peca, items){
  let melhor = null, nota = 0, empate = false;
  items.forEach(it => {
    const s = AP.pontuar(peca, it);
    if (s > nota) { melhor = it.id; nota = s; empate = false; }
    else if (s && s === nota) empate = true;
  });
  return (nota && !empate) ? melhor : null;
};

AP.casarLinha = function(l, items){
  if (l.id && items.some(i => i.id === l.id)) return l.id;
  const ks = variantes([...l.arquivos, ...l.artes]);
  const tk = variantes([l.titulo]);
  let melhor = null, nota = 0, empate = false;
  items.forEach(it => {
    const ki = chavesItem(it);
    let s = 0;
    if (inter(ks, ki.key)) s = 100;
    else if (inter(ks, ki.pasta)) s = 90;
    else if (inter(ks, ki.arquivo)) s = 70;
    else if (inter(ks, ki.titulo) || inter(tk, ki.titulo)) s = 50;
    if (s > nota) { melhor = it.id; nota = s; empate = false; }
    else if (s && s === nota) empate = true;
  });
  return (nota && !empate) ? melhor : null;
};

// Dentro de uma peça: quais posições (slides) as artes novas substituem.
// Mesmo nome de arquivo (sem extensão) = mesma posição.
AP.casarSlots = function(media, novos){
  const mapa = {};          // índice antigo -> arquivo novo
  const sobra = [];         // novos sem par
  const usados = new Set();
  novos.forEach(f => {
    const nf = norm(f.nome);
    const i = (media||[]).findIndex((m, idx) => !usados.has(idx) &&
      (norm(m.name) === nf || norm(ultimo(m.path)) === nf));
    if (i >= 0) { mapa[i] = f; usados.add(i); } else sobra.push(f);
  });
  return { mapa, sobra };
};

// =====================================================================
// COMENTÁRIO DO CLIENTE — ARTE e TEXTO separados
// Gravado como texto simples (compatível com as funções do banco):
//   ARTE: aumentar o logo
//   TEXTO: trocar "lazer" por "bem-estar"
// =====================================================================
AP.montarComentario = function(arte, texto){
  const a = String(arte||'').trim(), t = String(texto||'').trim();
  const out = [];
  if (a) out.push('ARTE: ' + a);
  if (t) out.push('TEXTO: ' + t);
  return out.join('\n');
};

AP.parseComentario = function(body){
  const r = { arte:'', texto:'', geral:'' };
  let cur = 'geral';
  String(body||'').split(/\r?\n/).forEach(l => {
    const m = l.match(/^\s*(ARTE|CRIATIVO|TEXTO|COPY|LEGENDA)\s*:\s*(.*)$/i);
    if (m) {
      cur = /arte|criativo/i.test(m[1]) ? 'arte' : 'texto';
      r[cur] += (r[cur] ? '\n' : '') + m[2];
    } else {
      r[cur] += (r[cur] ? '\n' : '') + l;
    }
  });
  Object.keys(r).forEach(k => r[k] = r[k].trim());
  return r;
};

AP.falaHTML = function(body){
  const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const p = AP.parseComentario(body);
  if (!p.arte && !p.texto) return esc(body);
  const tag = (t) => `<span style="display:inline-block;font-size:9.5px;font-weight:800;letter-spacing:.06em;
    padding:1px 6px;border-radius:5px;background:#db2777;color:#fff;margin-right:5px;vertical-align:1px">${t}</span>`;
  return [p.geral && esc(p.geral),
          p.arte  && tag('ARTE')  + esc(p.arte),
          p.texto && tag('TEXTO') + esc(p.texto)].filter(Boolean).join('<br>');
};

// =====================================================================
// PDF — 16:9, uma página por peça, cada arte na PROPORÇÃO REAL.
// Stories saem 9:16, feed 4:5 ou 1:1, horizontal sai horizontal.
// A grade é escolhida para dar o maior tamanho possível às artes, e a
// coluna de texto ocupa o espaço que sobra (stories não deixam buraco).
// =====================================================================
function carregarImagem(url, maxPx){
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
        if (!w0 || !h0) return resolve(null);
        const k = Math.min(1, (maxPx || 1200) / Math.max(w0, h0));
        const c = document.createElement('canvas');
        c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve({ data: c.toDataURL('image/jpeg', 0.85), r: w0 / h0, w: w0, h: h0 });
      } catch(e){ resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// Primeiro quadro do vídeo (para reels/stories em vídeo aparecerem com
// a proporção certa em vez de um retângulo genérico).
function quadroVideo(url, maxPx){
  return new Promise(resolve => {
    const v = document.createElement('video');
    let feito = false;
    const fim = (x) => { if (!feito) { feito = true; v.removeAttribute('src'); resolve(x); } };
    const timer = setTimeout(() => fim(null), 8000);
    v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadedmetadata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); } catch(e){ } };
    v.onseeked = () => {
      try {
        const w0 = v.videoWidth, h0 = v.videoHeight;
        if (!w0 || !h0) { clearTimeout(timer); return fim(null); }
        const k = Math.min(1, (maxPx || 1200) / Math.max(w0, h0));
        const c = document.createElement('canvas');
        c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        clearTimeout(timer);
        fim({ data: c.toDataURL('image/jpeg', 0.82), r: w0 / h0, w: w0, h: h0, video: true });
      } catch(e){ clearTimeout(timer); fim(null); }
    };
    v.onerror = () => { clearTimeout(timer); fim(null); };
    v.src = url;
  });
}
AP.carregarImagem = carregarImagem;

function nomeProporcao(w, h){
  if (!w || !h) return '';
  const r = w / h;
  const conhecidas = [[9/16,'9:16'],[4/5,'4:5'],[1,'1:1'],[16/9,'16:9'],[1.91,'1.91:1'],[2/3,'2:3'],[3/4,'3:4'],[4/3,'4:3']];
  const c = conhecidas.find(([v]) => Math.abs(v - r) / v < 0.03);
  return c ? c[1] : (r < 1 ? 'vertical' : 'horizontal');
}
AP.nomeProporcao = nomeProporcao;

// Melhor grade para n artes com proporções rs dentro de W×H.
function melhorGrade(rs, W, H, gap){
  const n = rs.length;
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cw = (W - (cols-1)*gap) / cols, ch = (H - (rows-1)*gap) / rows;
    if (cw <= 0 || ch <= 0) continue;
    let area = 0;
    const fits = rs.map(r => { let w = cw, h = cw / r; if (h > ch) { h = ch; w = ch * r; } area += w*h; return { w, h }; });
    if (!best || area > best.area) best = { cols, rows, cw, ch, fits, area };
  }
  // Encolhe as células até o tamanho real da maior arte: nada de buraco
  const colW = Math.max(...best.fits.map(f => f.w));
  const rowH = Math.max(...best.fits.map(f => f.h));
  best.colW = colW; best.rowH = rowH;
  best.usedW = best.cols * colW + (best.cols-1) * gap;
  best.usedH = best.rows * rowH + (best.rows-1) * gap;
  return best;
}

AP.gerarPDF = async function(o){
  // o: { set, items, clienteNome, logoClienteUrl, onProgress, nomeArquivo, retornarBlob }
  // Usa o motor de PDF da PD (js/pd-pdf.js): capa preta, cabeçalho com bolinha do cliente, rodapé com a PD,
  // nada cortado entre páginas. Peças de arte (anúncio/material) saem em 16:9; copy e social completo saem em pé (9:16),
  // uma peça por página: criativo principal em cima, sequenciais menores embaixo, depois o texto.
  const set = o.set || {}, items = o.items || [], prog = o.onProgress || (()=>{});
  const total = items.length;
  const okN = items.filter(i => i.status === 'aprovado').length, fixN = items.filter(i => i.status === 'ajustar').length;
  const X = v => String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  if (!window.PDPDF) await new Promise((ok, no) => { const t = document.createElement('script'); t.src = '/js/pd-pdf.js?v=663'; t.onload = ok; t.onerror = () => no(new Error('Não carreguei o motor de PDF.')); document.head.appendChild(t); });
  const ROT = { feed:'Feed', carrossel:'Carrossel', stories:'Stories', post:'Post', reels:'Reels', anuncio:'Anúncio', material:'Material', generico:'Material' };
  const comMidia = items.filter(i => (i.media || []).length);
  const wide = comMidia.length > 0 && comMidia.every(i => ['anuncio','material','generico'].includes(i.kind));
  const MAX = wide ? 12 : 10;

  // [cta] / [texto do criativo] / [direção visual] / [cuidados] / [fonte] viram blocos com rótulo
  const secoes = txt => { const out = []; let at = null;
    String(txt || '').split(/\r?\n/).forEach(l => { const m = l.match(/^\s*\[([^\]]{2,40})\]\s*:?\s*(.*)$/);
      if (m) { at = { t: m[1], v: m[2] }; out.push(at); } else if (at) at.v += '\n' + l; else { at = { t: '', v: l }; out.push(at); } });
    return out.map(x => ({ t: x.t, v: x.v.trim() })).filter(x => x.v || x.t); };
  // texto grande é fatiado em blocos menores (por linha/frase) para fluir entre páginas sem cortar
  const fatia = v => { const out = []; let at = ''; String(v).split(/\n/).forEach(l => { (l.length > 700 ? l.match(/[^.!?]+[.!?]*\s*/g) || [l] : [l]).forEach(pc => { if (at && (at + '\n' + pc).length > 700) { out.push(at); at = pc; } else at = at ? at + '\n' + pc : pc; }); }); if (at) out.push(at); return out; };
  const bloco = (t, v, cls) => v ? fatia(v).map((pc, i) => `<div class="sc ${cls || ''}${i ? ' cont' : ''}">${t && !i ? `<small>${X(t)}</small>` : ''}<div class="tv">${X(pc)}</div></div>`).join('') : '';

  const css = `
    .ch{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
    .ch i{font-style:normal;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:4px 9px;border-radius:99px;background:#15161A;color:#fff}
    .ch i.ok{background:#16A34A}.ch i.aj{background:#DB2777}.ch i.pe{background:#9A9CA4}.ch i.v{background:#5A5A62}
    .tt{font-size:21px;line-height:1.25;font-weight:600;margin:0 0 4px;overflow-wrap:anywhere}
    .mt{font-size:11.5px;color:#6B6D75;margin:0 0 12px}
    .main{background:#F4F3EF;border-radius:12px;padding:8px;display:flex;justify-content:center;align-items:center}
    .main img{display:block;max-width:100%;max-height:var(--imh,520px);width:auto;height:auto;border-radius:6px}
    .seq{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
    .seq div{position:relative;background:#F4F3EF;border-radius:8px;padding:4px;height:calc(var(--imh,520px) * .2 + 8px);max-height:112px;display:flex;align-items:center}
    .seq img{display:block;height:100%;width:auto;border-radius:4px}
    .num{position:absolute;left:5px;top:5px;background:#15161A;color:#fff;font-size:9px;font-weight:700;border-radius:4px;padding:1px 5px}
    .sc{margin:0 0 11px}.sc small{display:block;font-size:9.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#6B6D75;margin-bottom:3px}
    .sc .tv{font-size:13.5px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
    .sc.cont{margin-top:-6px}.sc.cli{border-left:3px solid #DB2777;padding-left:11px}.sc.cli .tv{font-style:italic;color:#9D1B5B}
    .sc.mu small,.sc.mu .tv{color:#6B6D75}
    .wi{display:flex;gap:22px}.wi .g{flex:1.45;min-width:0;height:100%;display:grid;gap:7px;grid-template-columns:repeat(var(--c,1),minmax(0,1fr));grid-auto-rows:minmax(0,1fr)}
    .wi .g div{position:relative;background:#F4F3EF;border-radius:8px;display:flex;align-items:center;justify-content:center;overflow:hidden;min-height:0;min-width:0}
    .wi .g img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
    .wi .tc{flex:1;min-width:0;height:100%;overflow:hidden;font-size:var(--fs,12px)}
    .wi .tt{font-size:1.5em}.wi .mt{font-size:.9em}.wi .sc .tv{font-size:1em}.wi .sc small{font-size:.75em}`;

  let n = 0;
  const partes = [];
  for (const it of items) {
    prog(++n, total);
    const midias = (it.media || []).slice(0, MAX);
    const imgs = [];
    for (const m of midias) {
      const src = m.thumb || m.url;
      try { imgs.push(AP.ehVideo(m) ? await quadroVideo(m.url || src, wide ? 900 : 1100) : await carregarImagem(src, wide ? 900 : 1100)); } catch(e){ imgs.push(null); }
    }
    const kind = ROT[it.kind] || 'Peça';
    const est = it.status === 'aprovado' ? ['ok','Aprovado'] : it.status === 'ajustar' ? ['aj','Ajuste pedido'] : ['pe','Pendente'];
    const chips = `<div class="ch"><i>${X(kind)}</i><i class="${est[0]}">${est[1]}</i>${it.version && it.version > 1 ? `<i class="v">V${it.version}</i>` : ''}</div>`;
    const quando = it.publish_at ? 'Publicar: ' + AP.quando(it.publish_at).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '';
    const dims = imgs.filter(Boolean).map(im => `${im.w}×${im.h}`), un = [...new Set(dims)];
    const formato = un.length === 1 ? `${un[0]} (${nomeProporcao(imgs.find(Boolean).w, imgs.find(Boolean).h)})` : un.slice(0, 3).join(' · ');
    const qtd = (it.media || []).length;
    const meta = [quando, qtd ? `${qtd} arte${qtd !== 1 ? 's' : ''}${formato ? ' · ' + formato : ''}` : ''].filter(Boolean).join('  ·  ');
    let txt = '';
    if (it.pitch) txt += bloco('Pitch', it.pitch, 'mu');
    if (it.headline) txt += bloco('Título', it.headline.replace(/\n/g, '  '));
    let txtLongo = '', nLongo = 0;   // no wide, blocos grandes vão para uma página de continuação (nada fica cortado)
    if (it.caption) { const ss = secoes(it.caption); ss.forEach((x, i) => { const b = bloco(x.t || (i === 0 ? 'Legenda' : ''), x.v); if (wide && x.v.length > 420) { txtLongo += bloco((nLongo++ ? '' : (it.title || 'Peça') + ' · ') + (x.t || (i === 0 ? 'Legenda' : '')), x.v); } else txt += b; }); }
    if (it.hashtags) txt += bloco('Hashtags', it.hashtags, 'mu');
    if (it.external_url) txt += bloco('Arquivo final', it.external_url, 'mu');
    (it._talk || []).filter(c => c.is_client).slice(-3).forEach(c => {
      const pc = AP.parseComentario(c.body);
      const corpo = [pc.geral, pc.arte && ('Arte: ' + pc.arte), pc.texto && ('Texto: ' + pc.texto)].filter(Boolean).join('\n');
      txt += bloco('Cliente · ' + (c.author_name || ''), corpo, 'cli'); });
    const cabeca = `${chips}<div class="tt">${X(it.title || 'Sem título')}</div>${meta ? `<div class="mt">${X(meta)}</div>` : ''}`;

    if (wide) {
      const cols = midias.length <= 1 ? 1 : midias.length <= 4 ? 2 : midias.length <= 9 ? 3 : 4;
      const g = midias.length ? `<div class="g" style="--c:${cols}">${midias.map((m, i) => `<div>${imgs[i] ? `<img src="${imgs[i].data}" alt="">` : `<span style="font-size:11px;color:#8A8C94">${AP.ehVideo(m) ? 'vídeo — ver no link' : 'sem prévia'}</span>`}${midias.length > 1 ? `<span class="num">${i + 1}</span>` : ''}</div>`).join('')}</div>` : '';
      partes.push(`<div class="wi" data-pag data-fs="12">${g}<div class="tc" data-tx>${cabeca}${txt}${qtd > MAX ? bloco('', `+ ${qtd - MAX} arte(s): ver todas no link de aprovação`, 'mu') : ''}${txtLongo ? bloco('', 'Texto completo na página seguinte', 'mu') : ''}</div></div>`);
      if (txtLongo) partes.push(`<div class="it" data-pag>${txtLongo}</div>`);
    } else {
      let media = '';
      if (midias.length) {
        const pri = imgs[0];
        media = `<div class="main">${pri ? `<img src="${pri.data}" alt="">` : `<span style="font-size:11px;color:#8A8C94;padding:30px">${AP.ehVideo(midias[0]) ? 'vídeo — ver no link' : 'sem prévia'}</span>`}</div>`;
        if (midias.length > 1) media += `<div class="seq">${midias.slice(1).map((m, i) => imgs[i + 1] ? `<div><img src="${imgs[i + 1].data}" alt=""><span class="num">${i + 2}</span></div>` : '').join('')}</div>`;
        else media += '<div style="height:12px"></div>';
        if (qtd > MAX) media += bloco('', `+ ${qtd - MAX} arte(s): ver todas no link de aprovação`, 'mu');
      }
      partes.push(`<div class="it" data-pag data-imh="${midias.length > 1 ? 470 : 560}">${cabeca}${media}${txt}</div>`);
    }
  }
  const sub = X(set.subtitle || '') + `<div style="margin-top:12px;font-size:.85em;opacity:.8">${total} peça${total !== 1 ? 's' : ''} · ${okN} aprovada${okN !== 1 ? 's' : ''}${fixN ? ' · ' + fixN + ' com ajuste' : ''}</div>`;
  const r = await window.PDPDF.gerar({
    titulo: set.title || 'Aprovação', sub, clienteNome: o.clienteNome || '', logoUrl: o.logoClienteUrl || '',
    agNome: 'SD Studio Design', corpo: partes.join(''),
    opts: { formato: wide ? 'wide' : '', css, rotulo: 'Aprovação', nota: 'Documento de aprovação gerado pela plataforma. Reflete o estado de cada peça (aprovada, pendente ou com ajuste) no momento da geração. Conteúdo confidencial, de uso restrito à agência e ao cliente indicados.' }
  });
  if (o.retornarBlob) return r.blob;
  const nome = (o.nomeArquivo || r.nome.replace(/\.pdf$/, '')) + '.pdf';
  const u = URL.createObjectURL(r.blob), a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000);
};

// =====================================================================
// EXCEL DE CORREÇÕES
// Mesmo modelo do upload (aba IMPORTACAO, cabeçalho na linha 4, as 7
// colunas na mesma ordem) + colunas de correção à direita. Volta pra
// plataforma no ZIP de correções e o sistema entende sozinho:
//   · ID_PECA casa a linha com a peça certa, sem ambiguidade
//   · LEGENDA / HASHTAGS / DATA / HORA alterados = texto atualizado
//   · ARTES = o nome que a arte corrigida deve ter no pacote
// =====================================================================
const TIPO_XLS = { feed:'POST', carrossel:'CARROSSEL', stories:'STORIES', reels:'REELS', material:'MATERIAL', generico:'MATERIAL' };
const STATUS_XLS = { aprovado:'APROVADO', ajustar:'AJUSTAR', pendente:'PENDENTE' };

AP.chaveExcel = function(it){
  if (it.source_key) return it.source_key;
  const media = it.media || [];
  if (media.length === 1 && media[0].name) return media[0].name;
  const pastas = [...new Set(media.map(m => (m.path||'').split('/').slice(0,-1).join('/')).filter(Boolean))];
  if (pastas.length === 1) return pastas[0];
  return it.title || ('peca-' + ((it.position ?? 0) + 1));
};

AP.gerarExcelCorrecoes = function(o){
  // o: { set, items, clienteNome, desdeVersao:{itemId: ISO} , soComAjuste:false }
  const set = o.set || {};
  const desde = o.desdeVersao || {};
  const fmtD = d => d.toLocaleDateString('pt-BR', {day:'2-digit',month:'2-digit',year:'numeric'});
  const fmtH = d => d.toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'});

  const HEAD = ['ARQUIVO_OU_PASTA','LEGENDA','HASHTAGS','TITULO','TIPO','DATA','HORA',
                'STATUS','CORRECAO_CRIATIVO','CORRECAO_COPY','OBS_CLIENTE','ARTES','VERSAO','ID_PECA'];

  const linhas = [];
  let comCorrecao = 0;
  (o.items || []).forEach(it => {
    // Só o que o cliente pediu DEPOIS da última versão enviada — o que
    // já foi corrigido não volta para a fila.
    const corte = desde[it.id] ? new Date(desde[it.id]) : null;
    // Lote antigo (sem versão registrada ainda): não dá pra saber o que
    // já foi corrigido. Regra segura: só traz comentário de peça que
    // ESTÁ em ajuste agora — o resto já foi resolvido ou aprovado.
    const falas = (it._talk || []).filter(c => {
      const interno = AP.ehInterno(c.body);
      if (!c.is_client && !interno) return false;            // resposta da equipe ao cliente
      if (corte) return new Date(c.created_at) > corte;
      return interno || it.status === 'ajustar';
    }).map(c => AP.ehInterno(c.body) ? Object.assign({}, c, { body: AP.semInterno(c.body) }) : c);
    const arte = [], copy = [], geral = [];
    falas.forEach(c => {
      const p = AP.parseComentario(c.body);
      if (p.arte)  arte.push(p.arte);
      if (p.texto) copy.push(p.texto);
      if (p.geral) geral.push(p.geral);
    });
    if (o.soComAjuste && it.status !== 'ajustar') return;
    if (it.status === 'ajustar' || arte.length || copy.length) comCorrecao++;

    const media = it.media || [];
    const pastaKey = AP.chaveExcel(it);
    const artes = media.map(m => {
      const base = m.path || m.name || '';
      // Peça em pasta: "pasta/arquivo"; solta: só o arquivo
      return base.includes('/') ? base : (media.length > 1 && !it.source_key?.match(/\.[a-z0-9]{3,4}$/i)
        ? (pastaKey + '/' + base) : base);
    });
    const d = AP.quando(it.publish_at);
    const junta = a => a.length > 1 ? a.map(x => '• ' + x).join('\n') : (a[0] || '');

    linhas.push([
      pastaKey,
      it.caption || '',
      it.hashtags || '',
      it.title || '',
      TIPO_XLS[it.kind] || 'POST',
      d ? fmtD(d) : '',
      d ? fmtH(d) : '',
      STATUS_XLS[it.status] || 'PENDENTE',
      junta(arte),
      junta(copy),
      junta(geral),
      artes.join('\n'),
      it.version || 1,
      it.id
    ]);
  });

  const aoa = [
    ['PONTODOT — Correções do lote: ' + (set.title || '') + (o.clienteNome ? ' · ' + o.clienteNome : '')],
    ['Mesmo modelo do upload. Uma linha = uma peça. As colunas de correção (STATUS → ID_PECA) são só leitura: corrija as artes e a LEGENDA/HASHTAGS e devolva este arquivo dentro do zip de correções.'],
    [],
    HEAD,
    ...linhas
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [ {wch:28},{wch:60},{wch:28},{wch:28},{wch:12},{wch:12},{wch:8},
                  {wch:11},{wch:48},{wch:48},{wch:36},{wch:34},{wch:8},{wch:38} ];
  ws['!merges'] = [{ s:{r:0,c:0}, e:{r:0,c:13} }, { s:{r:1,c:0}, e:{r:1,c:13} }];
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s:{r:3,c:0}, e:{r:3 + linhas.length, c:13} }) };
  ws['!freeze'] = { xSplit: 1, ySplit: 4 };

  const guia = [
    ['Como aplicar as correções (para a equipe ou para o GPT)'],
    [],
    ['A REGRA', 'Uma linha = uma peça. Corrija só o que tem algo em CORRECAO_CRIATIVO ou CORRECAO_COPY. STATUS = APROVADO não se mexe.'],
    ['CORRECAO_CRIATIVO', 'O que o cliente pediu na ARTE. Aplique no arquivo de arte da peça (ex.: o .pptx no Drive) e exporte de novo.'],
    ['CORRECAO_COPY', 'O que o cliente pediu no TEXTO. Reescreva direto na coluna LEGENDA (e HASHTAGS, se for o caso). Se o texto estiver dentro da arte, aplique também na arte.'],
    ['OBS_CLIENTE', 'Comentário sem rótulo (arte ou texto não especificado). Leia e decida onde aplicar.'],
    ['ARTES', 'Os nomes dos arquivos atuais da peça, na ordem. A ARTE CORRIGIDA DEVE TER O MESMO NOME (a extensão pode mudar: .jpg ↔ .png). Carrossel: troque só os cards corrigidos, mantendo o nome (pasta/arquivo).'],
    ['ID_PECA / VERSAO', 'Não altere. É assim que a plataforma sabe qual peça é qual, mesmo que o nome mude.'],
    [],
    ['DEVOLVER', 'Monte um .zip só com o que mudou: as artes corrigidas (com os nomes da coluna ARTES, nas mesmas pastas) + ESTE Excel com a LEGENDA atualizada. Na plataforma: Ver peças → "Subir correções". Peças que não estiverem no zip ficam como estão.'],
    ['TROCAR TUDO', 'Para substituir o lote inteiro, suba o pacote completo e escolha "Trocar todas as artes" na conferência.'],
  ];
  const wg = XLSX.utils.aoa_to_sheet(guia);
  wg['!cols'] = [{wch:22},{wch:120}];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'IMPORTACAO');
  XLSX.utils.book_append_sheet(wb, wg, 'COMO CORRIGIR');

  const nome = 'correcoes-' + (set.title || 'lote').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9 -]/g,'').trim().replace(/\s+/g,'-').toLowerCase() + '.xlsx';
  if (o.retornarBuffer) return XLSX.write(wb, { bookType:'xlsx', type:'array' });
  XLSX.writeFile(wb, nome);
  return { linhas: linhas.length, comCorrecao };
};

// =====================================================================
// APONTAMENTO INTERNO — nota do gestor que vai pra IA, não pro cliente.
// Gravado como comentário da equipe com a marca [INTERNO] na 1ª linha.
// =====================================================================
const MARCA_INTERNO = '[INTERNO]';
AP.ehInterno = body => String(body || '').trimStart().startsWith(MARCA_INTERNO);
AP.semInterno = body => String(body || '').trimStart().slice(MARCA_INTERNO.length).trim();
AP.montarInterno = (arte, texto) => {
  const c = AP.montarComentario(arte, texto);
  return c ? MARCA_INTERNO + '\n' + c : '';
};

// =====================================================================
// CHAMADA AOS ENDPOINTS PHP com a sessão de quem está logado
// =====================================================================
AP.sdFetch = async function(url, body){
  let { data: { session } } = await sb.auth.getSession();
  if (session && session.expires_at && (session.expires_at * 1000 - Date.now() < 60000)) {
    const { data } = await sb.auth.refreshSession();
    if (data?.session) session = data.session;
  }
  if (!session) throw new Error('Sessão expirada. Entre novamente.');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
    body: JSON.stringify(body || {})
  });
  let j = null;
  try { j = await res.json(); } catch(e) {}
  if (!res.ok || !j || j.error) throw new Error((j && j.error) || ('HTTP ' + res.status));
  return j;
};

// =====================================================================
// PONTE COM O DRIVE (navegador → ponte-drive.php → Apps Script)
// =====================================================================
AP.drive = {
  chamar: (acao, dados) => AP.sdFetch('/ponte-drive.php', Object.assign({ acao }, dados || {})),

  async obter(taskId){
    if (!taskId) return null;
    const { data, error } = await sb.from('task_drive').select('*').eq('task_id', taskId).limit(1);
    if (error) return null;               // migration ainda não rodou
    return (data || [])[0] || null;
  },

  // Lista a SAIDA e devolve "entradas virtuais" pro AP.lerPacote: o
  // mesmo leitor do zip, agora lendo a pasta do Drive. Os downloads
  // começam já, 4 de cada vez. Imagem vira JPEG leve (o original
  // continua no Drive; o link vai junto em cada arte).
  // O que a IA entregou, ONDE quer que ela tenha salvo: lê a pasta
  // inteira da tarefa e fica com o que foi criado/alterado depois do
  // marco da rodada (Play ou pedido de correção). Fora: a planilha de
  // controle, o Excel de correções que o SD gravou e cópias temporárias.
  // O caminho perde o prefixo ENTRADA/ ou SAIDA/ — assim o nome da peça
  // é o mesmo, não importa a pasta.
  async entradas(taskId, onStatus){
    const st = onStatus || (() => {});
    const drv = await AP.drive.obter(taskId);
    st('Procurando a entrega da IA na pasta da tarefa…');
    const { arquivos: todos = [] } = await AP.drive.chamar('listar', { task_id: taskId, pasta: 'raiz' });
    const doSD = a => /^SD_CONTROLE/i.test(a.name) || /\(SD temporário\)/.test(a.name) ||
      /^00_/i.test(a.name) || /^DUVIDAS/i.test(a.name) ||
      (/^ENTRADA\//i.test(a.path) && /^correcoes.*\.xlsx$/i.test(a.name));
    const candidatos = todos.filter(a => !doSD(a)).map(a => Object.assign({}, a,
      { path: a.path.replace(/^(SAIDA|ENTRADA)\//i, '') }));
    const marco = drv && drv.marco ? new Date(drv.marco).getTime() - 60000 : null;
    let arquivos = marco ? candidatos.filter(a => new Date(a.modified).getTime() >= marco) : [];
    let origem = 'novos desde o play';
    if (!arquivos.length) {
      // Sem marco (tarefa antiga) ou a IA trabalhou antes do play: usa a SAIDA;
      // se ela estiver vazia, tudo o que houver na pasta.
      const saida = todos.filter(a => /^SAIDA\//i.test(a.path) && !doSD(a))
        .map(a => Object.assign({}, a, { path: a.path.replace(/^SAIDA\//i, '') }));
      arquivos = saida.length ? saida : candidatos;
      origem = saida.length ? 'pasta SAIDA' : 'pasta inteira da tarefa';
    }
    const uteis = arquivos.filter(a => !LIXO.test(a.path) &&
      (IMG.test(a.name) || VID.test(a.name) || TXT.test(a.name) || XLS.test(a.name) || AP.ehDocumento(a) || /\.zip$/i.test(a.name)));
    const ignorados = arquivos.length - uteis.length;
    let feitos = 0;
    const total = uteis.length;

    const errosBaixar = [];
    const baixar = async (a) => {
      if (VID.test(a.name) && a.size > 45 * 1024 * 1024) {
        // Vídeo pesado: não passa pela ponte — a peça aponta pro Drive.
        const f = new File([new Blob([''])], a.name, { type: AP.mime(a.name) });
        f._drive = { id: a.id, url: a.url, soLink: true };
        return f;
      }
      let r;
      try { r = await AP.drive.chamar('baixar', { task_id: taskId, file_id: a.id }); }
      catch (err) {
        // Passou de 30 MB: monta o arquivo em pedaços (só pra imagem/PDF — o resto continua virando link)
        if (/grande demais/i.test(err.message || '') && (IMG.test(a.name) || /\.(pdf|zip)$/i.test(a.name))) {
          try {
            const partes = []; let ini = 0, fim = false;
            while (!fim) {
              const p = await AP.drive.chamar('baixar_parte', { task_id: taskId, file_id: a.id, inicio: ini, tamanho: 8 * 1024 * 1024 });
              const bin = atob(p.b64 || ''), u8 = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
              partes.push(u8); ini += u8.length; fim = !!p.fim || !u8.length;
              st(`Baixando ${a.name} do Drive… ${Math.round(ini / 1048576)} MB`);
            }
            let f = new File(partes, a.name, { type: AP.mime(a.name) });
            if (IMG.test(a.name)) f = await AP.imagemLeve(f);
            f._drive = { id: a.id, url: a.url };
            feitos++; st(`Baixando do Drive… ${feitos} de ${total}`);
            return f;
          } catch (e2) { err = e2; }
        }
        // Um arquivo com problema não derruba a leitura: vira link pro Drive.
        console.warn('Drive: não baixei', a.path, err.message);
        errosBaixar.push(a.name + ': ' + (err.message || err));
        const f = new File([new Blob([''])], a.name, { type: AP.mime(a.name) });
        f._drive = { id: a.id, url: a.url, soLink: true, erro: err.message };
        feitos++; st(`Baixando do Drive… ${feitos} de ${total}`);
        return f;
      }
      const bin = atob(r.b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      let nome = r.name || a.name;
      let f = new File([u8], nome, { type: r.mime || AP.mime(nome) });
      if (IMG.test(nome)) f = await AP.imagemLeve(f);
      f._drive = { id: a.id, url: a.url };
      feitos++; st(`Baixando do Drive… ${feitos} de ${total}`);
      return f;
    };

    // Fila com 4 downloads simultâneos
    const promessas = new Array(uteis.length);
    let prox = 0;
    const trabalhador = async () => {
      while (prox < uteis.length) { const i = prox++; promessas[i] = baixar(uteis[i]); try { await promessas[i]; } catch(e){} }
    };
    const pool = Promise.all([0,1,2,3].map(trabalhador));
    await new Promise(r => setTimeout(r, 0));
    const pega = i => promessas[i] || pool.then(() => promessas[i]);

    // Planilha Google vira .xlsx; apresentação/documento/pptx vira .pdf
    // (a ponte converte) — o leitor expande cada página em imagem.
    const caminho = a => {
      if (a.mime === 'application/vnd.google-apps.spreadsheet') return /\.xlsx$/i.test(a.path) ? a.path : a.path + '.xlsx';
      if (AP.ehDocumento(a) && !/\.pdf$/i.test(a.path)) return a.path.replace(/\.(pptx?|odp|docx?)$/i, '') + '.pdf';
      return a.path;
    };
    const out = uteis.map((a, i) => ({
      path: caminho(a),
      blob: () => pega(i),
      text: async () => (await pega(i)).text(),
      buf:  async () => (await pega(i)).arrayBuffer()
    }));
    // ZIP na pasta (o "mês completo"): abre e lê por dentro, igual ao envio de pasta zipada
    for (let i = out.length - 1; i >= 0; i--) {
      if (!/\.zip$/i.test(out[i].path)) continue;
      st('Abrindo o ZIP ' + out[i].path.split('/').pop() + '…');
      try {
        const zip = await JSZip.loadAsync(await out[i].blob());
        const dentro = [];
        Object.values(zip.files).forEach(z => {
          if (z.dir || LIXO.test(z.name)) return;
          dentro.push({ path: z.name, blob: () => z.async('blob'),
                        text: () => z.async('string'), buf: () => z.async('arraybuffer') });
        });
        out.splice(i, 1, ...dentro);
      } catch (e) { errosBaixar.push(out[i].path + ': não consegui abrir o zip — ' + (e.message || e)); }
    }
    out._ignorados = ignorados;
    out._total = arquivos.length;
    out._origem = origem;
    out._erros = errosBaixar;
    out._nomes = arquivos.slice(0, 6).map(a => a.path);
    return out;
  }
};

// Imagem → JPEG (máx. 2160px, q 0.9), mantendo o NOME original (o nome
// é a chave de casamento). JPEG também é o que o Instagram aceita.
AP.imagemLeve = async function(f){
  if (/gif$/i.test(f.type)) return f;
  try {
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, 2160 / Math.max(bmp.width, bmp.height));
    if (f.type === 'image/jpeg' && k === 1 && f.size < 1.5 * 1024 * 1024) { bmp.close && bmp.close(); return f; }
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k); let blob;
    if (typeof OffscreenCanvas !== 'undefined') {
      const c = new OffscreenCanvas(w, h), ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h);
      blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
    } else {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h);
      blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88));
    }
    bmp.close && bmp.close();
    if (!blob || (blob.size >= f.size && f.type === 'image/jpeg')) return f;   // não piora
    return new File([blob], f.name, { type: 'image/jpeg' });
  } catch(e) { return f; }
};

// MÁQUINA DE ENTRADA DE VÍDEO: vídeo pesado (> 45 MB) é regravado aqui, em MP4 (H.264), no máximo 1080p,
// com bitrate calculado pra ficar perto de 38 MB. Roda ao vivo (60 s de vídeo ≈ 60 s) por trás de um popup com barra.
// É uma OTIMIZAÇÃO, nunca um bloqueio: se o aparelho não consegue, sobe o original e pronto — sem aviso técnico pro usuário.
// Um vídeo por vez. Se a pessoa troca de aba, pausa sozinho e continua quando ela volta (nunca grava vídeo cortado).
AP.VIDEO_LIMITE = 45 * 1024 * 1024;
AP.VIDEO_MAX_SEG = 60;           // acima disso: botão "Arquivos grandes", fora do upload comum
AP._vq = Promise.resolve(); AP._vfila = 0;
AP.videoLeve = function(f, onMsg){ AP._vfila++; const rodar = () => AP._videoLeve(f, onMsg).finally(() => { AP._vfila--; if (!AP._vfila) AP._ovVideo(null); }); return (AP._vq = AP._vq.then(rodar, rodar)); };
AP._ovVideo = function(est){
  let o = document.getElementById('apOvVideo');
  if (!est) { if (o) o.remove(); return; }
  if (!o) {
    o = document.createElement('div'); o.id = 'apOvVideo';
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(10,10,12,.62);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px';
    o.innerHTML = '<div style="background:#fff;color:#111;border-radius:18px;padding:26px 24px 22px;width:min(440px,100%);box-shadow:0 24px 70px rgba(0,0,0,.35);font-family:inherit">'
      + '<div style="font-size:19px;font-weight:600;letter-spacing:-.01em">Otimizando o vídeo</div>'
      + '<div id="apOvNome" style="font-size:12.5px;opacity:.6;margin:4px 0 16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></div>'
      + '<div style="height:10px;border-radius:6px;background:rgba(0,0,0,.1);overflow:hidden"><div id="apOvBarra" style="height:100%;width:0;border-radius:6px;background:#111;transition:width .4s"></div></div>'
      + '<div id="apOvPct" style="font-size:13px;margin-top:8px;font-variant-numeric:tabular-nums"></div>'
      + '<div id="apOvAviso" style="font-size:13px;line-height:1.5;margin-top:14px;padding-top:12px;border-top:1px solid rgba(0,0,0,.1)">Não feche nem troque esta página até terminar, ou o vídeo não conclui a otimização.</div></div>';
    document.body.appendChild(o);
  }
  const q = (i) => document.getElementById(i);
  q('apOvNome').textContent = est.nome || ''; q('apOvBarra').style.width = (est.pct || 0) + '%';
  q('apOvPct').textContent = est.pausado ? 'Pausado — volte para esta página para continuar' : (est.pct || 0) + '%' + (AP._vfila > 1 ? ' · mais ' + (AP._vfila - 1) + ' na fila' : '');
};
// duração em segundos, ou null se não deu pra ler (aí não barra ninguém)
AP.duracaoVideo = function(f){
  return new Promise(ok => { const u = URL.createObjectURL(f), v = document.createElement('video'); let fim = false;
    const sai = d => { if (fim) return; fim = true; try { URL.revokeObjectURL(u); } catch(e){} ok(d); };
    v.preload = 'metadata'; v.onloadedmetadata = () => sai(isFinite(v.duration) ? v.duration : null); v.onerror = () => sai(null); setTimeout(() => sai(null), 8000); v.src = u; });
};
AP._videoLeve = async function(f, onMsg){
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return f;
  const mime = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'].find(m => MediaRecorder.isTypeSupported(m));
  if (!mime) return f;   // este aparelho não regrava: o original segue como está
  const nome = f.name.length > 38 ? f.name.slice(0, 35) + '…' : f.name;
  const url = URL.createObjectURL(f), v = document.createElement('video');
  v.src = url; v.playsInline = true; v.preload = 'auto'; v.muted = false;
  let ac = null, rec = null, vivo = true, pausadoAba = false;
  const aba = () => { if (!rec) return;
    if (document.hidden) { pausadoAba = true; try { v.pause(); rec.state === 'recording' && rec.pause(); } catch(e){} AP._ovVideo({ nome, pct: ultimoPct, pausado: true }); }
    else if (pausadoAba) { pausadoAba = false; try { rec.state === 'paused' && rec.resume(); v.play(); } catch(e){} AP._ovVideo({ nome, pct: ultimoPct }); } };
  let ultimoPct = 0;
  const limpa = () => { vivo = false; document.removeEventListener('visibilitychange', aba); try { v.pause(); } catch(e){} try { URL.revokeObjectURL(url); } catch(e){} try { ac && ac.close(); } catch(e){} };
  try {
    AP._ovVideo({ nome, pct: 0 });
    await new Promise((ok, err) => { v.onloadedmetadata = ok; v.onerror = () => err(new Error('ilegível')); });
    const dur = v.duration || 0; if (!dur || !isFinite(dur)) { limpa(); return f; }
    const k = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.max(2, Math.round(v.videoWidth * k / 2) * 2), h = Math.max(2, Math.round(v.videoHeight * k / 2) * 2);
    const audioBps = 128000, bps = Math.max(1.2e6, Math.min(9e6, Math.floor((38 * 1048576 * 8 / dur) * 0.9) - audioBps));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d');
    const stream = cv.captureStream(30);
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); } catch(e){}
    rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bps, audioBitsPerSecond: audioBps });
    const partes = []; rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
    const fim = new Promise(ok => { rec.onstop = ok; });
    document.addEventListener('visibilitychange', aba);
    const desenha = () => { if (!vivo) return; if (!document.hidden) ctx.drawImage(v, 0, 0, w, h);
      const pct = Math.min(99, Math.floor(v.currentTime / dur * 100)); if (pct !== ultimoPct) { ultimoPct = pct; if (!pausadoAba) AP._ovVideo({ nome, pct }); }
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(desenha); else requestAnimationFrame(desenha); };
    v.onended = () => { vivo = false; setTimeout(() => { try { rec.state !== 'inactive' && rec.stop(); } catch(e){} }, 250); };
    rec.start(1000); if (document.hidden) aba(); else { await v.play(); desenha(); }
    // trava de segurança: só conta tempo com a aba visível
    let visSeg = 0, semProgresso = 0, ult = -1;
    const vigia = setInterval(() => { if (document.hidden) return; visSeg++; if (v.currentTime === ult && !v.paused) semProgresso++; else semProgresso = 0; ult = v.currentTime;
      if (semProgresso > 25 || visSeg > dur * 3 + 60) { vivo = false; try { rec.state !== 'inactive' && rec.stop(); } catch(e){} } }, 1000);
    await fim; clearInterval(vigia); limpa();
    const blob = new Blob(partes, { type: 'video/mp4' });
    if (v.currentTime < dur - 1) return f;   // não terminou: nunca manda vídeo cortado — segue o original
    if (!blob.size || blob.size >= f.size) return f;
    AP._ovVideo({ nome, pct: 100 });
    return new File([blob], f.name.replace(/\.[^.]+$/, '') + '.mp4', { type: 'video/mp4' });
  } catch (e) { limpa(); console.warn('[SD] videoLeve:', e && e.message); return f; }
};

// SUBIDA EM LOTE COM RELATÓRIO: roda a fila (6 por vez); no primeiro erro NÃO começa mais nenhum arquivo.
// Ao terminar, se algo ficou de fora, mostra o que entrou e o que não entrou — com ↻ por arquivo, "tentar todos de novo",
// descartar um a um, ou seguir só com o que já subiu. Devolve { ok:[…], fora:[…] }.
//   itens: [{ nome, rodar: async () => resultado }]     (cada item guarda .res / .erro / .estado)
AP.subirLote = async function(itens, opt){
  opt = opt || {}; const par = opt.paralelo || 6, onProg = opt.onProg || function(){};
  itens.forEach(i => { i.estado = i.estado || 'espera'; });
  const rodar = async (lista) => {
    // Um erro NÃO derruba o lote: cada arquivo tenta até 3 vezes sozinho (pausa curta entre elas) e a fila segue com os demais.
    let prox = 0;
    const pausa = ms => new Promise(r => setTimeout(r, ms));
    const trab = async () => { while (prox < lista.length) { const it = lista[prox++]; it.estado = 'subindo'; it.erro = null;
      for (let t = 1; t <= 3; t++) {
        try { it.res = await it.rodar(); it.estado = 'ok'; it.erro = null; break; }
        catch (e) { it.estado = 'falhou'; it.erro = (e && e.message) || String(e); if (t < 3) await pausa(1500 * t); }
      }
      onProg(itens.filter(x => x.estado === 'ok').length, itens.length); } };
    await Promise.all(Array.from({ length: Math.min(par, lista.length) }, trab));
    lista.forEach(it => { if (it.estado === 'subindo' || it.estado === 'espera') it.estado = 'parado'; });   // não chegou a começar
  };
  await rodar(itens.filter(i => i.estado !== 'ok' && i.estado !== 'descartado'));
  while (true) {
    const fora = itens.filter(i => i.estado === 'falhou' || i.estado === 'parado');
    if (!fora.length) break;
    const acao = await AP._painelFalhas(itens);
    if (acao === 'seguir') break;
    if (acao === 'cancelar') throw new Error('Envio cancelado — o que já subiu ficou salvo no lote.');
    const alvo = Array.isArray(acao) ? acao : fora;   // ↻ de um arquivo ou de todos
    alvo.forEach(i => { i.estado = 'espera'; });
    await rodar(alvo);
  }
  return { ok: itens.filter(i => i.estado === 'ok'), fora: itens.filter(i => i.estado !== 'ok') };
};
AP._painelFalhas = function(itens){
  return new Promise(ok => {
    const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(10,10,12,.62);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px';
    const nOk = itens.filter(i => i.estado === 'ok').length;
    const bt = 'border:0;border-radius:10px;padding:9px 13px;font-size:13px;cursor:pointer;font-family:inherit;';
    o.innerHTML = '<div style="background:#fff;color:#111;border-radius:18px;width:min(560px,100%);max-height:86vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.35)">'
      + '<div style="padding:22px 22px 10px"><div style="font-size:19px;font-weight:600;letter-spacing:-.01em">Nem tudo subiu</div>'
      + '<div style="font-size:13px;margin-top:6px;line-height:1.5"><b style="color:#15803D">✓ ' + nOk + ' salvo' + (nOk === 1 ? '' : 's') + '</b> · <b style="color:#B91C1C">' + itens.filter(i => i.estado === 'falhou' || i.estado === 'parado').length + ' não subiu</b> (de ' + itens.length + ')</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button data-a="todos" style="' + bt + 'background:#111;color:#fff">↻ Tentar todos de novo</button><button data-a="seguir" style="' + bt + 'background:#eee">Seguir só com o que subiu</button><button data-a="cancelar" style="' + bt + 'background:#fff;border:1px solid #ddd">Cancelar</button></div></div>'
      + '<div style="overflow-y:auto;padding:4px 22px 18px;scrollbar-width:thin">'
      + itens.map((it, n) => it.estado === 'ok' ? '<div style="display:flex;gap:8px;padding:7px 0;border-top:1px solid #eee;font-size:12.5px;color:#15803D"><span>✓</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(it.nome) + '</span><span>salvo</span></div>'
        : it.estado === 'descartado' ? ''
        : '<div style="display:flex;gap:8px;align-items:flex-start;padding:8px 0;border-top:1px solid #eee;font-size:12.5px"><span style="color:#B91C1C">✕</span><span style="flex:1;min-width:0"><b style="word-break:break-all">' + esc(it.nome) + '</b><br><span style="opacity:.65">' + esc(it.estado === 'parado' ? 'Não chegou a subir (o envio parou antes).' : (it.erro || 'Erro')) + '</span></span><button data-n="' + n + '" data-a="um" title="Tentar de novo" style="' + bt + 'background:#eee;padding:6px 10px">↻</button><button data-n="' + n + '" data-a="tirar" title="Tirar do lote" style="' + bt + 'background:#fff;border:1px solid #ddd;padding:6px 10px">✕</button></div>').join('')
      + '</div></div>';
    o.onclick = e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, it = itens[+b.dataset.n];
      if (a === 'tirar') { it.estado = 'descartado'; o.remove(); return ok(itens.some(i => i.estado === 'falhou' || i.estado === 'parado') ? AP._painelFalhas(itens) : 'seguir'); }
      o.remove(); ok(a === 'um' ? [it] : a === 'todos' ? null : a); };
    document.body.appendChild(o);
  }).then(r => r === null ? itens.filter(i => i.estado === 'falhou' || i.estado === 'parado') : r);
};

// Sobe um arquivo pro storage do lote e devolve o objeto de mídia.
// Arquivo que veio do Drive leva junto o link do original.
// Porta de entrada única: imagem pesada vira leve; vídeo pesado é regravado (popup com barra); vídeo > 60 s só entra por "Arquivos grandes".
AP.otimizar = async function(f, extra){
  if (/^image\//.test(f.type) && !/gif$/i.test(f.type)) return AP.imagemLeve(f);
  if (!/\.(mp4|mov|m4v|webm)$/i.test(f.name)) return f;
  // Um botão só, sem travar: vídeo acima de 60 s entra do mesmo jeito, como arquivo grande (sobe o original, sem regravar).
  const d = await AP.duracaoVideo(f), grande = !!(extra && extra.grande) || !!(d && d > AP.VIDEO_MAX_SEG + 1);
  if (f.size > AP.VIDEO_LIMITE && !(grande && d && d > AP.VIDEO_MAX_SEG + 1)) return AP.videoLeve(f);
  return f;
};
AP.subirMidia = async function(f, clientId, setId, extra){
  if (!(f._drive && f._drive.soLink)) f = await AP.otimizar(f, extra);   // regra dos 60 s + compressão de vídeo pesado
  const meta = Object.assign({}, extra || {});
  if (f._drive) { meta.drive_id = f._drive.id; meta.drive_url = f._drive.url; }
  if (f._drive && f._drive.soLink) {
    return Object.assign({ name: f.name, url: f._drive.url, thumb: f._drive.url,
      mime: AP.mime(f.name), source: 'drive_link' }, meta);
  }
  // v62: ARQUIVO DE TRABALHO MORA NO SUPABASE (Pro) até o lote fechar.
  // É rápido (sem a volta pela ponte) e a Meta alcança a URL na hora de
  // publicar. Quando o lote fecha, o relógio da PD faz a CÓPIA pro
  // Drive e, na faxina do mês, o gestor libera a limpeza do que já tem
  // cópia conferida. O Drive vira acervo; o Supabase vira bancada.
  const ext = f.type === 'image/jpeg' ? 'jpg' : ((f.name.split('.').pop() || 'bin').toLowerCase());
  let motivoSb = '', motivoDr = '';
  const mb = (f.size / 1048576).toFixed(0) + ' MB';
  try {
    const caminho = `${clientId}/${setId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from('aprovacao').upload(caminho, f, { contentType: f.type || AP.mime(f.name) });
    if (error) throw new Error(error.message);
    const { data: pub } = sb.storage.from('aprovacao').getPublicUrl(caminho);
    return Object.assign({ name: f.name, url: pub.publicUrl, thumb: pub.publicUrl,
      mime: f.type || AP.mime(f.name), source: 'storage' }, meta);
  } catch (e) {
    // bancada fora do ar não trava ninguém: cai no Drive (o caminho antigo)
    motivoSb = (e && e.message) || 'sem detalhe';
    console.warn('[SD] Supabase recusou, caindo no Drive:', motivoSb);
  }
  try {
    const nova = await AP.subirNoDrive(f, clientId, setId);
    if (nova) return Object.assign(nova, meta);
  } catch (e) {
    motivoDr = (e && e.message) || 'sem detalhe';
    console.warn('[SD] Drive também recusou:', motivoDr);
    const grande = f.size > 45 * 1048576;
    const dica = grande ? ' O arquivo tem ' + mb + ' — provavelmente passou do limite de envio. Comprime o vídeo (até ~40 MB) e tenta de novo.' : '';
    if (typeof AP.aviso === 'function') AP.aviso('Nem Supabase nem Drive aceitaram a arte.' + dica);
    throw new Error('Falha ao subir ' + f.name + ' (' + mb + ') — Supabase: ' + motivoSb + ' · Drive: ' + motivoDr + '.' + dica);
  }
};

// O nome do cliente, que é o nome da pasta. Em cache: a mesma pasta vale
// pro lote inteiro e não faz sentido perguntar a cada arquivo.
AP._nomeCliente = {};
AP.nomeDoCliente = async function(clientId){
  if (AP._nomeCliente[clientId] !== undefined) return AP._nomeCliente[clientId];
  try {
    const { data } = await sb.from('clients').select('name').eq('id', clientId).single();
    return AP._nomeCliente[clientId] = (data && data.name) || 'SEM CLIENTE';
  } catch(e){ return AP._nomeCliente[clientId] = 'SEM CLIENTE'; }
};

/** Sobe pro Drive, em APROVAÇÕES / cliente / lote. Devolve o objeto de
 *  mídia pronto, ou null se a ponte não estiver de pé. */
AP.subirNoDrive = async function(f, clientId, setId){
  const { data:{ session } } = await sb.auth.getSession();
  if (!session) return null;
  const dados = await new Promise((ok, err) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).replace(/^data:[^,]+,/, ''));
    r.onerror = err; r.readAsDataURL(f);
  });
  const r = await fetch('/aprovacoes-drive.php', { method:'POST',
    headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + session.access_token },
    body: JSON.stringify({ acao:'subir', cliente: await AP.nomeDoCliente(clientId), set_id: setId,
                           nome: f.name, mime: f.type || AP.mime(f.name), dados }) });
  const j = await r.json().catch(()=>({}));
  if (!r.ok || !j.ok || !j.drive_id) throw new Error(j.error || j.erro || ('ponte respondeu ' + r.status));
  return { name: f.name, url: j.url, thumb: j.thumb, original: j.original,
           drive_id: j.drive_id, mime: f.type || AP.mime(f.name), source: 'drive' };
};

AP.b64 = async function(buf){
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return btoa(s);
};

// =====================================================================
// PDF / PPTX → IMAGENS DE APROVAÇÃO
// Cada página vira um JPEG. opts.paginas:
//   'peca'  — cada página é uma peça   (nome-01.jpg, nome-02.jpg… soltos)
//   'grupo' — o arquivo é UMA peça     (nome/01.jpg, nome/02.jpg…)
//   'auto'  — "carrossel"/"stories" no nome = grupo; senão, página = peça
// =====================================================================
const DOCS_MIME = ['application/vnd.google-apps.presentation', 'application/vnd.google-apps.document', 'application/pdf'];
AP.ehDocumento = a => /\.(pdf|pptx?|odp)$/i.test(a.name || a.path || '') || DOCS_MIME.includes(a.mime) ||
  /presentationml|ms-powerpoint/.test(a.mime || '');

let _pdfjs = null;
AP.pdfjs = function(){
  if (_pdfjs) return _pdfjs;
  _pdfjs = new Promise((ok, falha) => {
    if (window.pdfjsLib) return ok(window.pdfjsLib);
    const sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    sc.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      ok(window.pdfjsLib);
    };
    sc.onerror = () => { _pdfjs = null; falha(new Error('Não consegui carregar o leitor de PDF.')); };
    document.head.appendChild(sc);
  });
  return _pdfjs;
};

AP.pdfPaginas = async function(file, onPagina){
  const lib = await AP.pdfjs();
  const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out = [];
  const MAX = 300;
  for (let i = 1; i <= Math.min(pdf.numPages, MAX); i++) {
    const pg = await pdf.getPage(i);
    const v1 = pg.getViewport({ scale: 1 });
    const esc = Math.min(4, 1600 / Math.max(v1.width, v1.height));
    const vp = pg.getViewport({ scale: esc });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    out.push(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)));
    if (onPagina) onPagina(i, pdf.numPages);
  }
  return { paginas: out, total: pdf.numPages };
};

AP.expandirPdfs = async function(entradas, opts, st){
  const out = [];
  for (const e of entradas) {
    if (!/\.pdf$/i.test(e.path)) { out.push(e); continue; }
    const nome = ultimo(e.path);
    st('Gerando amostras de ' + nome + '…');
    let f;
    try { f = await e.blob(); } catch(err) { console.warn('PDF:', err.message); continue; }
    if (!f || !f.size || (f._drive && f._drive.soLink)) { continue; }
    let r;
    try { r = await AP.pdfPaginas(f, (i, n) => st(`Gerando amostras de ${nome}… página ${i} de ${n}`)); }
    catch(err) { console.warn('PDF não lido:', nome, err.message); continue; }
    const dir = e.path.split('/').slice(0, -1).join('/');
    const base = nome.replace(/\.[^.]+$/, '');
    let modo = (opts && opts.paginas) || 'auto';
    if (modo === 'auto') modo = /carross|carousel|stor/i.test(base + ' ' + dir) ? 'grupo' : 'peca';
    r.paginas.forEach((blob, i) => {
      const n = String(i + 1).padStart(2, '0');
      const arq = r.paginas.length === 1 ? base + '.jpg'
                : modo === 'grupo' ? base + '/' + n + '.jpg' : base + '-' + n + '.jpg';
      const file = new File([blob], arq.split('/').pop(), { type: 'image/jpeg' });
      if (f._drive) file._drive = f._drive;          // link do original (pptx/pdf) no Drive
      const path = (dir ? dir + '/' : '') + arq;
      out.push({ path, blob: async () => file, text: async () => '', buf: async () => file.arrayBuffer() });
    });
    if (r.total > r.paginas.length) st(`${nome}: usei as primeiras ${r.paginas.length} de ${r.total} páginas.`);
  }
  return out;
};

// =====================================================================
// APROVAR TUDO (cliente) — um clique aprova o lote inteiro. A tela de
// confirmação mostra todas as peças pendentes já marcadas; tocar numa
// peça muda ela pra "corrigir" e abre o campo do ajuste (arte/texto).
//   AP.aprovarTudo(items, executar)
//   executar(id, 'aprovado'|'ajustar', comentario) → Promise
// =====================================================================
AP.aprovarTudo = function(items, executar, aoTerminar, opts){
  opts = opts || {};
  const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const pend = items.filter(opts.pendente || (i => i.status !== 'aprovado'));
  if (!pend.length) return;
  const corrigir = new Set();

  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:99600;background:rgba(10,10,12,.6);backdrop-filter:blur(6px);' +
    '-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-start;justify-content:center;padding:clamp(10px,4vh,40px) 14px;overflow-y:auto';
  ov.innerHTML = `
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:14px;width:100%;max-width:760px;
                box-shadow:0 24px 60px rgba(0,0,0,.4);overflow:hidden">
      <div style="padding:20px 22px 12px">
        <div style="font-size:17px;font-weight:700;letter-spacing:-.01em;margin-bottom:5px">${opts.titulo || 'Aprovar'} ${pend.length} peça${pend.length>1?'s':''}?</div>
        <div style="font-size:12.5px;color:var(--text3);line-height:1.5">Todas estão marcadas pra aprovar. Se alguma precisa de ajuste,
          toque nela e escreva o que mudar — o resto é aprovado de uma vez.</div>
      </div>
      <div id="atGrade" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;padding:4px 22px 6px"></div>
      <div id="atAjustes" style="padding:0 22px"></div>
      <div style="padding:10px 22px 4px">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.07em;margin-bottom:5px">Comentário geral (opcional)</div>
        <textarea id="atGeral" rows="2" placeholder="Ex.: aprovado, só confirmar os horários de publicação."
          style="width:100%;border:1px solid var(--border);border-radius:9px;padding:9px 10px;font:inherit;font-size:12.5px;
                 background:var(--surface);color:var(--text);resize:vertical"></textarea>
      </div>
      <div style="display:flex;gap:8px;padding:14px 22px 20px;align-items:center;flex-wrap:wrap">
        <span id="atInfo" style="font-size:12px;color:var(--text3);flex:1;min-width:160px"></span>
        <button id="atNao" style="height:42px;padding:0 18px;border-radius:7px;border:1px solid var(--border);background:transparent;
          color:var(--text2);font:inherit;font-weight:700;cursor:pointer">Voltar</button>
        <button id="atSim" style="height:42px;padding:0 20px;border-radius:7px;border:none;background:#16a34a;color:#fff;
          font:inherit;font-weight:800;cursor:pointer"></button>
      </div>
    </div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  const fechar = () => { ov.remove(); document.body.style.overflow = ''; };

  const desenhar = () => {
    ov.querySelector('#atGrade').innerHTML = pend.map(it => {
      const m = (it.media || [])[0];
      const fix = corrigir.has(it.id);
      const th = !m ? '' : AP.ehVideo(m)
        ? `<video src="${esc(m.url)}" muted preload="metadata" style="width:100%;aspect-ratio:1;object-fit:cover;display:block"></video>`
        : `<img src="${esc(m.thumb || m.url)}" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">`;
      return `<button data-id="${it.id}" style="all:unset;cursor:pointer;border-radius:9px;overflow:hidden;
          border:2.5px solid ${fix ? '#db2777' : '#16a34a'};background:var(--surface2);position:relative;display:block">
        ${th || '<div style="aspect-ratio:1"></div>'}
        <span style="position:absolute;top:6px;right:6px;font-size:10px;font-weight:800;padding:2px 7px;border-radius:6px;
          background:${fix ? '#db2777' : '#16a34a'};color:#fff">${fix ? '✎ Corrigir' : '✓ Aprovar'}</span>
        <div style="font-size:11px;font-weight:600;padding:6px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)">${esc(it.title || 'Peça')}</div>
      </button>`;
    }).join('');
    ov.querySelectorAll('#atGrade [data-id]').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      corrigir.has(id) ? corrigir.delete(id) : corrigir.add(id);
      desenhar();
      if (corrigir.has(id)) setTimeout(() => ov.querySelector(`#atA_${id}`)?.focus(), 30);
    });

    // Campos de ajuste só das peças marcadas pra corrigir (mantém o que já foi escrito)
    const box = ov.querySelector('#atAjustes');
    const antes = {};
    box.querySelectorAll('textarea').forEach(t => antes[t.id] = t.value);
    box.innerHTML = [...corrigir].map(id => {
      const it = pend.find(x => x.id === id);
      return `<div style="border:1px solid rgba(219,39,119,.35);background:rgba(219,39,119,.05);border-radius:9px;padding:10px 12px;margin-top:10px">
        <div style="font-size:12.5px;font-weight:700;color:#be185d;margin-bottom:6px">✎ ${esc(it.title || 'Peça')}</div>
        <textarea id="atA_${id}" rows="2" placeholder="Ajuste na arte…" style="width:100%;border:1px solid var(--border);border-radius:8px;
          padding:8px 10px;font:inherit;font-size:12.5px;background:var(--surface);color:var(--text);margin-bottom:6px">${esc(antes['atA_'+id]||'')}</textarea>
        <textarea id="atT_${id}" rows="2" placeholder="Ajuste no texto/legenda…" style="width:100%;border:1px solid var(--border);border-radius:8px;
          padding:8px 10px;font:inherit;font-size:12.5px;background:var(--surface);color:var(--text)">${esc(antes['atT_'+id]||'')}</textarea>
      </div>`;
    }).join('');

    const nOk = pend.length - corrigir.size;
    ov.querySelector('#atSim').textContent = corrigir.size
      ? `✓ Aprovar ${nOk} · corrigir ${corrigir.size}` : `✓ Aprovar ${nOk} peça${nOk>1?'s':''}`;
    ov.querySelector('#atInfo').textContent = corrigir.size
      ? `${corrigir.size} marcada(s) pra corrigir — escreva o ajuste de cada uma.` : 'Toque numa peça pra marcar ajuste.';
  };
  desenhar();

  ov.querySelector('#atNao').onclick = fechar;
  ov.onclick = ev => { if (ev.target === ov) fechar(); };
  ov.querySelector('#atSim').onclick = async () => {
    const geral = ov.querySelector('#atGeral').value.trim();
    const ajustes = {};
    for (const id of corrigir) {
      const c = AP.montarComentario(ov.querySelector('#atA_' + id).value, ov.querySelector('#atT_' + id).value);
      if (!c && !geral) { ov.querySelector('#atA_' + id).focus(); ov.querySelector('#atInfo').textContent = 'Escreva o ajuste de cada peça marcada.'; return; }
      ajustes[id] = [c, geral].filter(Boolean).join('\n');
    }
    const btn = ov.querySelector('#atSim');
    btn.disabled = true;
    let n = 0, falhas = 0, primeiraAprov = true;
    for (const it of pend) {
      const fix = corrigir.has(it.id);
      // Comentário geral vai junto das correções; sem correção, entra na 1ª aprovação.
      const com = fix ? ajustes[it.id] : (primeiraAprov && geral && !corrigir.size ? geral : null);
      if (!fix) primeiraAprov = false;
      btn.textContent = `Salvando… ${++n} de ${pend.length}`;
      try { await executar(it.id, fix ? 'ajustar' : 'aprovado', com); } catch(e) { falhas++; console.warn(e); }
    }
    fechar();
    if (aoTerminar) aoTerminar({ aprovadas: pend.length - corrigir.size, corrigir: corrigir.size, falhas });
  };
};

// =====================================================================
// CORREÇÃO DO CLIENTE → IA, na hora. Depois que o cliente pede ajuste,
// a própria tela dele monta o Excel de correções e manda pra pasta da
// tarefa no Drive (via token do link). Lote sem Drive: não faz nada.
// =====================================================================
AP.correcaoParaIA = async function(token, set, items){
  try {
    if (!token || typeof XLSX === 'undefined') return;
    const n = items.filter(i => i.status === 'ajustar').length;
    if (!n) return;
    const buf = AP.gerarExcelCorrecoes({ set, items, retornarBuffer: true });
    const res = await fetch('/ponte-drive.php', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'correcao_cliente', token, n, b64: await AP.b64(buf) })
    });
    return await res.json().catch(() => null);
  } catch(e) { console.warn('Correção pra IA:', e.message); }
};

// =====================================================================
// BRIEFING COMPLETO PRA IA (js/briefing-ia.js) — junta tarefa, cliente,
// produto, pasta, briefings do cliente, tipo de entrega e instruções.
// Grava na pasta (00_BRIEFING_IA.txt) e devolve o texto pra copiar.
// =====================================================================
AP.montarBriefing = async function(taskId, opts){
  opts = opts || {};
  if (typeof BriefingIA === 'undefined') throw new Error('briefing-ia.js não carregado');
  const { data: t } = await sb.from('tasks')
    .select('id,action,project,obs,date_cli,date_int,client_id,clients(name),products(name)').eq('id', taskId).single();
  const drv = await AP.drive.obter(taskId);
  let briefings = [];
  if (t?.client_id) {
    const { data: bf } = await sb.from('client_briefings').select('file_name,file_url').eq('client_id', t.client_id)
      .order('created_at', { ascending:false }).limit(8);
    briefings = bf || [];
  }
  const texto = BriefingIA.montar({
    tarefa: { id: t?.id || taskId, action: t?.action, project: t?.project, obs: t?.obs, prazo: t?.date_int || t?.date_cli },
    cliente: t?.clients?.name, produto: t?.products?.name,
    tipo: drv?.tipo_entrega || '', instrucoes: drv?.instrucoes_ia || '',
    drive: drv || {}, briefings,
    correcao: opts.correcao != null ? opts.correcao : (drv?.status === 'corrigir')
  });
  if (drv && opts.gravar !== false) {
    try { await AP.drive.chamar('briefing', { task_id: taskId, b64: await AP.b64(new TextEncoder().encode(texto)) }); }
    catch(e) { console.warn('Briefing não gravado na pasta:', e.message); }
  }
  return texto;
};

// Decisões do cliente no link público → UM aviso pra equipe, juntando
// os cliques (15 s sem mexer, ou quando ele fecha/troca de aba).
const _decisoes = { token: null, aprovadas: 0, ajustes: 0, timer: null };
function _enviarDecisoes(beacon){
  if (!_decisoes.token || (!_decisoes.aprovadas && !_decisoes.ajustes)) return;
  const corpo = JSON.stringify({ acao: 'cliente_decidiu', token: _decisoes.token,
    aprovadas: _decisoes.aprovadas, ajustes: _decisoes.ajustes });
  _decisoes.aprovadas = 0; _decisoes.ajustes = 0; clearTimeout(_decisoes.timer);
  if (beacon && navigator.sendBeacon) navigator.sendBeacon('/ponte-drive.php', new Blob([corpo], { type: 'application/json' }));
  else fetch('/ponte-drive.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true }).catch(()=>{});
}
AP.registrarDecisao = function(token, decisao, n){
  if (!token) return;
  _decisoes.token = token;
  if (decisao === 'aprovado') _decisoes.aprovadas += (n || 1); else _decisoes.ajustes += (n || 1);
  clearTimeout(_decisoes.timer);
  _decisoes.timer = setTimeout(() => _enviarDecisoes(false), 15000);
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') _enviarDecisoes(true); });
window.addEventListener('pagehide', () => _enviarDecisoes(true));

// Texto pronto pra colar na IA (ChatGPT, Claude, Gemini…)
AP.pedidoIA = function(t, drv, correcao){
  return [
    `Tarefa ${t.id} — ${t.action}${t.cliente ? ' (' + t.cliente + ')' : ''}.`,
    `Pasta no Drive: ${drv.folder_url}`,
    correcao
      ? 'Rodada de CORREÇÃO: leia o correcoes.xlsx na pasta ENTRADA e aplique o que estiver em CORRECAO_CRIATIVO (arte) e CORRECAO_COPY (texto). Mantenha o MESMO NOME de cada arquivo (coluna ARTES).'
      : 'Leia a planilha SD_CONTROLE (o pedido e as referências) e os arquivos da pasta ENTRADA.',
    'Salve tudo o que produzir na pasta SAIDA (subpasta = uma peça; arquivo solto = peça única; textos no Excel modelo).',
    'Quando terminar, escreva TERMINEI na célula B2 da planilha SD_CONTROLE.'
  ].join('\n');
};

// ---- Seções da copy dentro da legenda: [perfil] [cta] [texto do criativo] [telas] [direção visual] [cuidados] [fonte]
AP.secoesCopy = function(caption){
  const ch = { 'perfil':'perfil', 'opcional':'opcional', 'cta':'cta', 'texto do criativo':'criativo', 'telas':'telas', 'direção visual':'visual', 'direcao visual':'visual', 'cuidados':'cuidados', 'fonte':'fonte', 'unidade':'unidade' };
  const b = { legenda:[], perfil:[], opcional:[], cta:[], criativo:[], telas:[], visual:[], cuidados:[], fonte:[], unidade:[] }; let cur = 'legenda';
  String(caption || '').replace(/\r/g, '').split('\n').forEach(l => {
    const m = l.match(/^\[(perfil|opcional|cta|texto do criativo|telas|direção visual|direcao visual|cuidados|fonte|unidade)\]\s*(.*)$/i);
    if (m) { cur = ch[m[1].toLowerCase()]; if (m[2]) b[cur].push(m[2]); } else b[cur].push(l);
  });
  const j = k => b[k].join('\n').trim();
  const telas = b.telas.map(x => x.trim()).filter(Boolean).map(x => { const [a, d] = x.split(' || '); const i = a.indexOf(' | '); return { n: i > 0 ? a.slice(0, i) : '', texto: i > 0 ? a.slice(i + 3) : a, desc: d || '' }; });
  return { legenda: j('legenda'), perfil: j('perfil'), opcional: !!j('opcional'), cta: j('cta'), criativo: j('criativo'), telas, visual: j('visual'), cuidados: j('cuidados'), fonte: j('fonte'), unidade: j('unidade') };
};
// HTML dos textos do criativo (estático: texto da arte; story/carrossel/reels: um bloco por tela/cena)
AP.criativoHTML = function(sec, kind){
  const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const rot = kind === 'reels' ? 'Cena' : kind === 'stories' ? 'Story' : 'Card';
  if (sec.telas && sec.telas.length) return `<div class="ap-cri"><div class="ap-cri-h">${kind === 'reels' ? 'Roteiro cena a cena' : 'Texto de cada card'}</div>${sec.telas.map(t => `<div class="ap-tela"><b>${rot} ${esc(t.n)}</b><span>${esc(String(t.texto).replace(/^\s*(card|cena|story|slide)\s*\d+\s*[|:.-]\s*/i, '').replace(/ \/ /g, '\n'))}</span>${t.desc ? `<i>${esc(t.desc)}</i>` : ''}</div>`).join('')}</div>`;
  if (sec.criativo) return `<div class="ap-cri"><div class="ap-cri-h">${kind === 'stories' ? 'Texto do story' : 'Texto no criativo'}</div><div class="ap-cri-t">${esc(sec.criativo)}</div></div>`;
  return '';
};

// =====================================================================
// AGENDA NO VISUALIZADOR (o MESMO no link do cliente, ver.html, e no da equipe, aprovacao.html)
// - as peças aparecem na ordem do calendário proposto (publish_at); as sem data ficam no fim
// - a peça cuja data já passou aparece como "Publicado": capa em cinza e card apagado (sem filtro no card inteiro, que pesava)
// - passar o mouse numa publicada mostra "Reativar": ela volta ao normal neste navegador
// - um botão na barra inverte a ordem
// =====================================================================
AP.agenda = {
  desc: (() => { try { return localStorage.getItem('pd_ap_ordem') === 'desc'; } catch(e){ return false; } })(),
  tem: false, chave: '',
  reat(){ try { return JSON.parse(localStorage.getItem('pd_ap_reat_' + this.chave) || '[]'); } catch(e){ return []; } },
  ordenar(items, chave){
    this.chave = String(chave || ''); this.tem = (items || []).some(i => i.publish_at);
    if (!this.tem) return items || [];
    const t = i => { const d = AP.quando(i.publish_at); return d ? d.getTime() : Infinity; }, fim = x => x === Infinity, sinal = this.desc ? -1 : 1;
    const out = items.map((i, n) => [i, n]).sort((a, b) => { const x = t(a[0]), y = t(b[0]); if (fim(x) || fim(y)) return (fim(x) - fim(y)) || (a[1] - b[1]); return sinal * (x - y) || (a[1] - b[1]); }).map(x => x[0]);
    const agora = Date.now(), re = this.reat(); out.forEach(i => { i._pub = t(i) < agora && !re.includes(i.id); });
    return out;
  },
  css(){
    if (document.getElementById('apAgendaCss')) return;
    const st = document.createElement('style'); st.id = 'apAgendaCss';
    st.textContent = '.ap-card.pub{position:relative}' +
      '.ap-card.pub img,.ap-card.pub video{filter:grayscale(1)}' +
      '.ap-card.pub::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:inherit;background:var(--surface,#fff);opacity:.5}' +
      '.ap-badge.pub{background:rgba(127,127,127,.18)!important;color:var(--text3,#888)!important}' +
      '.ap-reat{position:absolute;top:10px;right:10px;z-index:4;display:none;border:0;border-radius:20px;padding:7px 14px;font:700 12px inherit;font-family:inherit;cursor:pointer;background:var(--text,#111);color:var(--surface,#fff)}' +
      '.ap-card.pub:hover .ap-reat,.ap-card.pub:focus-within .ap-reat{display:block}' +
      '@media(hover:none){.ap-card.pub .ap-reat{display:block}}' +
      '#apOrdem{margin-left:0;max-width:none;white-space:nowrap;flex:0 0 auto}';
    document.head.appendChild(st);
  },
  marcar(items){
    if (!this.tem) return; this.css();
    (items || []).forEach(i => { if (!i._pub) return;
      document.querySelectorAll('.ap-card[data-id="' + i.id + '"]').forEach(c => {
        if (c.classList.contains('pub')) return; c.classList.add('pub');
        const b = c.querySelector('.ap-badge'); if (b) { b.dataset.antes = b.textContent; b.dataset.cls = b.className; b.textContent = 'Publicado'; b.className = 'ap-badge pub'; }
        const r = document.createElement('button'); r.type = 'button'; r.className = 'ap-reat'; r.textContent = 'Reativar'; r.title = 'Tirar a marca de publicado desta peça';
        r.onclick = ev => { ev.stopPropagation(); i._pub = false; const l = this.reat(); if (!l.includes(i.id)) l.push(i.id); try { localStorage.setItem('pd_ap_reat_' + this.chave, JSON.stringify(l)); } catch(e){}
          c.classList.remove('pub'); r.remove(); if (b) { b.textContent = b.dataset.antes || b.textContent; b.className = b.dataset.cls || b.className; } const n = document.getElementById('nPub'); if (n) n.textContent = (items || []).filter(x => !x._pub).length; };
        c.appendChild(r);
      }); });
  },
  botao(recarrega){   // o botão de ordem mora na barra, ao lado do filtro de tipos
    this.css(); let bo = document.getElementById('apOrdem');
    if (!bo) { const tipo = document.getElementById('apTipo'); if (!tipo) return; bo = document.createElement('button'); bo.id = 'apOrdem'; bo.type = 'button'; bo.className = 'ap-tiposel'; bo.style.cursor = 'pointer'; bo.title = 'Inverter a ordem das peças pela data de publicação'; tipo.insertAdjacentElement('afterend', bo); }
    bo.style.display = this.tem ? '' : 'none'; bo.textContent = this.desc ? 'Ordem: últimas primeiro' : 'Ordem: primeiras primeiro';
    bo.onclick = () => { this.desc = !this.desc; try { localStorage.setItem('pd_ap_ordem', this.desc ? 'desc' : 'asc'); } catch(e){} recarrega(); };
  }
};

// =====================================================================
// PROJETOS NO LOTE (cliente e equipe): quando o lote junta peças de mais de um produto do mesmo cliente,
// o título vem como "Produto · título". Daí sai um filtro "Todos os projetos / só este".
// =====================================================================
AP.projetos = {
  sel: 'all', lista: [],
  de(i){ const m = /^(.{2,60}?)\s+·\s+/.exec(String((i && i.title) || '')); return m ? m[1].trim() : ''; },
  passa(i){ return this.sel === 'all' || this.de(i) === this.sel; },
  ui(items, redesenha){
    const cont = {}; (items || []).forEach(i => { const k = this.de(i); if (k) cont[k] = (cont[k] || 0) + 1; });
    const ks = Object.keys(cont).sort((a, b) => a.localeCompare(b, 'pt-BR')), comNome = ks.reduce((n, k) => n + cont[k], 0);
    const vale = ks.length >= 2 && ks.length <= 12 && comNome >= (items || []).length * 0.8;   // só quando o lote é mesmo dividido por projeto
    let el = document.getElementById('apProj');
    if (!vale) { this.sel = 'all'; this.lista = []; if (el) el.style.display = 'none'; return; }
    if (this.sel !== 'all' && !cont[this.sel]) this.sel = 'all'; this.lista = ks;
    if (!el) { const tipo = document.getElementById('apTipo'); if (!tipo) return; el = document.createElement('select'); el.id = 'apProj'; el.className = 'ap-tiposel'; el.setAttribute('aria-label', 'Filtrar por projeto'); el.style.cssText = 'margin-left:0;max-width:240px'; tipo.insertAdjacentElement('afterend', el); }
    const e = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    el.innerHTML = '<option value="all">Todos os projetos (' + (items || []).length + ')</option>' + ks.map(k => '<option value="' + e(k) + '">' + e(k) + ' (' + cont[k] + ')</option>').join('');
    el.value = this.sel; el.style.display = ''; el.classList.toggle('on', this.sel !== 'all');
    el.onchange = () => { this.sel = el.value; redesenha(); };
  }
};

/* Decisão presa à versão que a pessoa está vendo (vale depois do SQL v945; sem ele, segue como antes) */
AP.decidirPresa = async function (sb, funcao, args, item) {
  const it = item || {};
  let r = await sb.rpc(funcao + '_v', Object.assign({}, args, { p_version: it.version || null, p_status_visto: it.status || null }));
  if (r.error && (r.error.code === 'PGRST202' || r.error.code === '42883')) r = await sb.rpc(funcao, args);
  if (r.error && /PD_MUDOU/.test(r.error.message)) {
    return { mudou: true, error: { message: r.error.message.replace(/^.*PD_MUDOU:\s*/, '') + ' Atualizei a tela: confira e decida de novo.' } };
  }
  return r;
};

window.AP = AP;
})();
