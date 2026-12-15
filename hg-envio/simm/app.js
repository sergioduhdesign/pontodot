(function(){
'use strict';
var S = window.SIMM, $ = function(s,r){return (r||document).querySelector(s)}, $$ = function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var COARSE = window.matchMedia('(hover: none)').matches;
var AC = ['#01B5B5','#E900BC','#C7D502']; // um acento por convidado

/* ---------- compra: só vai para um destino aprovado ---------- */
(function(){
  var url = S.checkoutUrl || S.consultaUrl, label = S.checkoutUrl ? 'Comprar ingresso' : (S.consultaUrl ? 'Consultar ingressos' : 'Comprar ingresso');
  $$('[data-buy]').forEach(function(a){
    $('[data-buy-label]',a).textContent = label;
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    a.addEventListener('click', function(){ track('clique_compra', {destino: url ? 'externo' : 'bilheteria'}); });
  });
  var st = $('#state');
  if (!url) st.textContent = 'Abertura das vendas: ' + S.vendaAbertura + '.';
  else st.textContent = '';
})();
function track(n,p){ try{ (window.dataLayer = window.dataLayer || []).push(Object.assign({event:n},p||{})); }catch(e){} }

/* ---------- abertura: filme com som, logo em negativo; o painel preto sobe e se encaixa ---------- */
var open = $('#abertura'), stage = $('#stage'), panel = $('#panel'), neg = $('#neg');
function clamp(x,a,b){ return Math.min(b, Math.max(a, x)); }
function eio(t){ t = clamp(t,0,1); return t<.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2; }
function eo(t){ t = clamp(t,0,1); return 1 - Math.pow(1-t,3); }
var tgt = {a:0,f:0}, cur = {a:-1,f:-1}, raf = 0;
function target(){
  var r = open.getBoundingClientRect(), total = open.offsetHeight - innerHeight;
  var p = clamp(-r.top / total, 0, 1);
  tgt.a = eio(p / .55); tgt.f = eo((p - .38) / .5);
}
function draw(){
  stage.style.setProperty('--f', cur.f.toFixed(4));
  stage.style.setProperty('--ls', (1 + cur.a * .32).toFixed(4));
  panel.classList.toggle('on', cur.f > .9);
}
function loop(){
  raf = 0; var k = RM ? 1 : .13;
  cur.a += (tgt.a - cur.a) * k; cur.f += (tgt.f - cur.f) * k;
  if (Math.abs(tgt.a - cur.a) < .0006) cur.a = tgt.a;
  if (Math.abs(tgt.f - cur.f) < .0006) cur.f = tgt.f;
  draw();
  if (cur.a !== tgt.a || cur.f !== tgt.f) raf = requestAnimationFrame(loop);
}
function kick(){ target(); if (!raf) raf = requestAnimationFrame(loop); }
addEventListener('scroll', kick, {passive:true});
addEventListener('resize', kick);
target(); cur.a = tgt.a; cur.f = tgt.f; draw();

/* ---------- filme oficial: um só arquivo, um player por vez (nunca carrega duas vezes) ---------- */
var FILME = S.filme || null, hv = $('#hv');
function filmeTag(extra){ return '<video src="' + FILME.mp4 + '" controls autoplay playsinline preload="auto" title="' + (FILME.titulo || '') + '"' + (extra || '') + '></video>'; }
function pausaTrilha(){ var b = $('#bgm'); if (b && !b.paused) b.pause(); }
function playerAberto(){ return !!$('#edVid video, #fin video'); }
var heroOk = !!FILME && !!hv && !RM && innerWidth > 860 && !(navigator.connection && navigator.connection.saveData);
function heroMonta(){
  if (!heroOk || playerAberto()) return;
  if (!hv.getAttribute("src")) { hv.src = FILME.hero || FILME.mp4; hv.muted = true; }
  hv.play().catch(function(){});
}
function heroDesmonta(){ if (!hv) return; hv.pause(); }
function heroLibera(){ if (!hv || !hv.getAttribute('src')) return; hv.pause(); hv.removeAttribute('src'); hv.load(); }

/* filme na abertura: no computador toca de fundo, mudo, depois que a página carrega; no celular fica o poster e o filme só carrega ao tocar em "Assistir ao filme" */
(function(){
  var open = $('#abertura'), snd = $('#snd'), fPlay = $('#fPlay'), fbox = $('#fbox'), fin = $('#fin'), fbx = $('#fbx'), lastF = null;
  var bgm = $('#bgm'), sv = navigator.connection && navigator.connection.saveData, wantOff = false, inView = true;
  if (bgm) bgm.volume = .7;
  function on(){ return bgm && !bgm.paused; }
  function label(){ snd.setAttribute('aria-pressed', on() ? 'true' : 'false'); snd.firstChild.textContent = on() ? 'Som: desligar' : 'Som: ligar'; }
  function startAudio(){ if (!bgm || wantOff || RM || sv || playerAberto()) return; var p = bgm.play(); if (p && p.then) p.then(label, label); }
  if (!RM && !sv) startAudio();
  label();
  if (heroOk) {
    var go = function(){ if (inView) heroMonta(); };
    /* o filme entra na primeira interação (mouse, rolagem, toque, tecla) ou em 6,5 s: assim o primeiro quadro da página aparece antes e não disputa banda com o filme */
    var armar = function(){
      var feito = false, evs = ['mousemove','pointerdown','keydown','touchstart','wheel','scroll'];
      function rodar(){ if (feito) return; feito = true; evs.forEach(function(ev){ removeEventListener(ev, rodar, true); }); go(); }
      evs.forEach(function(ev){ addEventListener(ev, rodar, {capture:true, passive:true}); });
      setTimeout(rodar, 6500);
    };
    if (document.readyState === 'complete') armar(); else addEventListener('load', armar);
  }
  ['pointerdown','keydown','touchend'].forEach(function(ev){ addEventListener(ev, function once(e){ if (e.target && e.target.closest && e.target.closest('#snd,#fPlay,#fbox')) return; if (inView && !on()) startAudio(); removeEventListener(ev, once, true); }, true); });
  snd.addEventListener('click', function(){ if (on()) { bgm.pause(); wantOff = true; } else { wantOff = false; bgm.play().then(label, label); } label(); });
  if (bgm) { bgm.addEventListener('play', label); bgm.addEventListener('pause', label); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){
    es.forEach(function(e){ inView = e.isIntersecting; if (!e.isIntersecting) { heroDesmonta(); if (bgm) bgm.pause(); } else if (!RM && !sv) { heroMonta(); startAudio(); } });
  }, {threshold:.02}).observe(open);
  document.addEventListener('visibilitychange', function(){ if (document.hidden) { heroDesmonta(); if (bgm) bgm.pause(); } else if (inView && !RM && !sv) { heroMonta(); startAudio(); } });
  /* celular: tela cheia sob demanda */
  function abreFilme(){
    if (!FILME) return; lastF = document.activeElement; heroLibera(); pausaTrilha();
    fin.innerHTML = filmeTag(); fbox.hidden = false; document.body.style.overflow = 'hidden'; fbx.focus(); track('play_filme', {ano: 2026, onde: 'abertura'});
  }
  function fechaFilme(){ var v = $('video', fin); if (v) v.pause(); fin.innerHTML = ''; fbox.hidden = true; document.body.style.overflow = ''; if (lastF) lastF.focus(); }
  if (fPlay) fPlay.addEventListener('click', abreFilme);
  fbx.addEventListener('click', fechaFilme);
  addEventListener('keydown', function(e){ if (e.key === 'Escape' && !fbox.hidden) fechaFilme(); });
})();

/* "Convidados" no menu: leva direto ao painel com as cabeças (fim da abertura) */
$$('a[href="#convidados"]:not(.more)').forEach(function(a){
  a.addEventListener('click', function(ev){
    ev.preventDefault();
    setTimeout(function(){ var y = open.getBoundingClientRect().top + pageYOffset + open.offsetHeight - innerHeight;
      scrollTo({top: y, behavior: RM ? 'auto' : 'smooth'}); }, 60); track('menu_convidados');
  });
});

/* ---------- destaques: no computador, a montagem dos cinco; no celular, retratos em rotação (2,2 s, troca suave de 300 ms) ---------- */
var pt = $('#pt'), sel = $('#sel'), DS = S.destaques, curI = 0, ims = [], ROLL = [], paused = false, userPaused = false, timer = 0, modoCel = null;
var narrow = function(){ return innerWidth <= 860; };
function pessoa(id){ return S.pessoas.filter(function(p){ return p.id === id; })[0]; }
function simmer(id){ return S.simmers.filter(function(p){ return p.id === id; })[0]; }
function ordemDe(chave){ var o = (S.ordem && S.ordem[chave]) || S.pessoas.map(function(p){ return p.id; }); return o.map(pessoa).filter(Boolean); }
var AD = ['#01B5B5','#E900BC','#F46201','#C7D502','#01B5B5'];
/* computador */
(function(){
  var f = $('#mont'), l = $('#dkList');
  f.innerHTML = '<img src="img/d/cinco-destaques-1536.webp" srcset="img/d/cinco-destaques-1100.webp 1100w, img/d/cinco-destaques-1536.webp 1536w" sizes="min(1500px, 88vw)" width="1536" height="1024" alt="' + DS.montagem.alt + '" decoding="async">';
  DS.montagem.ordemLista.forEach(function(id, i){
    var m = simmer(id), li = document.createElement('li'); li.style.setProperty('--ac', AD[i]);
    li.innerHTML = '<b>' + m.nome + '</b><em>' + m.credencial + '</em>'; l.appendChild(li);
  });
})();
/* celular: só monta (e só baixa) quando a tela é estreita */
function limpaTimer(){ if (timer) { clearTimeout(timer); timer = 0; } }
function buildRoll(){
  limpaTimer(); pt.innerHTML = ''; sel.innerHTML = ''; ims = []; curI = 0; paused = false;
  if (!narrow()) { ROLL = []; return; }
  ROLL = DS.celular.map(simmer);
  ROLL.forEach(function(p, i){
    var im = new Image(); im.alt = ''; im.decoding = 'async'; im.width = 1080; im.height = 1350;
    im.src = 'img/d/' + p.id + '-720.webp'; im.srcset = 'img/d/' + p.id + '-720.webp 720w, img/d/' + p.id + '-1080.webp 1080w'; im.sizes = '100vw';
    if (i === 0) im.className = 'on';
    pt.appendChild(im); ims.push(im);
    var li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', p.nome); b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'); b.style.setProperty('--ac', AD[i]);
    b.innerHTML = '<img src="img/s/' + p.id + '-400.webp" alt="" width="400" height="400" decoding="async">';
    b.addEventListener('click', function(){ manual(i); });
    b.addEventListener('focus', function(){ pausa(true); });
    li.appendChild(b); sel.appendChild(li);
  });
  fill(0); agenda();
}
function fill(i){
  var p = ROLL[i]; if (!p) return;
  $('#fName').textContent = p.nome; $('#fLead').textContent = p.credencial; $('#fBio').textContent = p.previa;
  $$('button', sel).forEach(function(b, k){ b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
  $('#fMore').onclick = function(ev){ var c = $('#sm-' + p.id); if (c) { ev.preventDefault(); pausa(true); openSimmer(p.id); } };
}
function go(i){
  if (i === curI || !ROLL.length) return; curI = i;
  ims.forEach(function(m, k){ m.classList.toggle('on', k === i); }); fill(i);
}
function agenda(){
  limpaTimer();
  if (paused || RM || !ROLL.length || document.hidden || !panel.classList.contains('on')) return;
  timer = setTimeout(function(){ timer = 0; go((curI + 1) % ROLL.length); agenda(); }, DS.msPorPessoa);
}
/* pausa por interação (volta sozinha só se a pessoa não pausou de propósito) */
function pausa(on){ paused = on; var z = $('#pz'); z.setAttribute('aria-label', on ? 'Retomar a troca automática' : 'Parar a troca automática'); z.setAttribute('aria-pressed', on ? 'true' : 'false'); if (on) limpaTimer(); else agenda(); }
function manual(i){ go(i); $('#live').textContent = ROLL[i].nome + '. ' + ROLL[i].credencial; pausa(true); }
$('#pz').addEventListener('click', function(){ pausa(!paused); });
(function(){
  var area = $('.mb'), pc = $('#pt');
  [area, pc].forEach(function(el){
    el.addEventListener('pointerdown', function(e){ if (e.target.closest && e.target.closest('#pz')) return; if (!paused) pausa(true); });
    el.addEventListener('focusin', function(e){ if (e.target.closest && e.target.closest('#pz')) return; if (!paused) pausa(true); });
  });
  document.addEventListener('visibilitychange', function(){ if (document.hidden) limpaTimer(); else agenda(); });
  new MutationObserver(agenda).observe(panel, {attributes:true, attributeFilter:['class']});
})();
if (RM) { $('#pz').hidden = true; }
modoCel = narrow(); buildRoll();
addEventListener('resize', function(){ if (narrow() !== modoCel) { modoCel = narrow(); buildRoll(); } });

/* ---------- gaveta do menu (celular) ---------- */
(function(){
  var m = $('#menu'), d = $('#drawer');
  function set(on){ m.setAttribute('aria-expanded', on ? 'true' : 'false'); d.classList.toggle('open', on); d.setAttribute('aria-hidden', on ? 'false' : 'true'); document.body.style.overflow = on ? 'hidden' : ''; }
  m.addEventListener('click', function(){ set(m.getAttribute('aria-expanded') !== 'true'); });
  $$('a', d).forEach(function(l){ l.addEventListener('click', function(){ set(false); }); });
  addEventListener('keydown', function(e){ if (e.key === 'Escape') set(false); });
  addEventListener('resize', function(){ if (innerWidth > 860) set(false); });
})();

/* ---------- convidados: lista indexada com bio ---------- */
var gl = $('#guests');
function pad(n){ return (n < 10 ? '[0' : '[') + n + ']'; }
ordemDe('lista').forEach(function(p, i){
  var li = document.createElement('li'); li.id = 'g-' + p.id;
  li.innerHTML = '<button class="row" type="button" aria-expanded="false" aria-controls="pn-'+p.id+'"><span class="num" aria-hidden="true"></span><b>'+p.nome+'</b><em>'+p.tema+'</em><span class="pl" aria-hidden="true">+</span></button>' +
    '<div class="panel2" id="pn-'+p.id+'" hidden><div class="ph"><img src="img/p/'+p.id+'-540.webp" alt="'+p.nome+'" loading="lazy"></div><div class="bt"><h3>'+p.frase+'</h3><p>'+p.bio+'</p></div></div>';
  gl.appendChild(li);
  $('.row', li).addEventListener('click', function(){ toggleGuest(li); });
});
function toggleGuest(li, force){
  var b = $('.row', li), pn = $('.panel2', li), openNow = force != null ? force : b.getAttribute('aria-expanded') !== 'true';
  $$('#guests li').forEach(function(o){ if (o !== li) { $('.row', o).setAttribute('aria-expanded','false'); $('.panel2', o).hidden = true; } });
  b.setAttribute('aria-expanded', openNow ? 'true' : 'false'); pn.hidden = !openNow;
}
function openGuest(id){
  var li = $('#g-' + id); toggleGuest(li, true);
  li.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'center'});
}

/* ---------- programa ---------- */
var th = $('#themes'), TC = ['#01B5B5','#E900BC','#F46201'];
S.temas.forEach(function(t, i){
  var d = document.createElement('article'); d.className = 'th'; d.style.setProperty('--ac', TC[i]);
  d.innerHTML = '<h3>'+t[0]+'</h3><p>'+t[1]+'</p>'; th.appendChild(d);
});

/* ---------- simmers confirmados: 10 fichas; "Ler mais" abre o resto da bio no próprio cartão (280 ms) ---------- */
function openSimmer(id){
  var c = $('#sm-' + id); if (!c) return;
  var s = $('#simmers'); if (s) s.hidden = false;
  c.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'center'});
  var b = $('.lm', c); if (b && b.getAttribute('aria-expanded') !== 'true') b.click();
}
(function(){
  /* ordem das fichas: os destaques primeiro (na ordem do config); os demais em ordem alfabética, sem contar título (Prof., Dr.) */
  var semTit = function(n){ return String(n || '').replace(/^(prof|profa|dr|dra)\.?\s+/i, ''); };
  var todos = S.simmers || [], lista = todos.filter(function(p){ return p.destaque; }).concat(todos.filter(function(p){ return !p.destaque; }).sort(function(x, y){ return semTit(x.nome).localeCompare(semTit(y.nome), 'pt', { sensitivity: 'base' }); }));
  var box = $('#simmersList'), sec = $('#simmers');
  if (!lista.length || !box || !sec) return;
  var AS = ['#01B5B5','#E900BC','#F46201','#C7D502'];
  function fim(el, fn){ var done = false; function f(e){ if (e && e.target !== el) return; if (done) return; done = true; el.removeEventListener('transitionend', f); fn(); } el.addEventListener('transitionend', f); setTimeout(f, 340); }
  lista.forEach(function(m, i){
    var nome = m.titulo.split(' – ')[0], papel = m.titulo.slice(nome.length);
    var d = document.createElement('article'); d.className = 'sm'; d.id = 'sm-' + m.id; d.style.setProperty('--ac', AS[i % AS.length]);
    var temMais = m.resto && m.resto.length;
    d.innerHTML = '<div class="ph"><img src="img/s/' + m.id + '-400.webp" srcset="img/s/' + m.id + '-400.webp 400w, img/s/' + m.id + '-640.webp 640w" sizes="(max-width: 860px) 92vw, 320px" width="640" height="640" alt="' + m.alt + '" loading="lazy" decoding="async"></div>' +
      '<h3><span class="n">' + nome + '</span><span class="r">' + papel.replace(/^\s*–\s*/, '') + '</span></h3><em>' + m.credencial + '</em><p>' + m.previa + '</p>' +
      (temMais ? '<div class="rest" id="rest-' + m.id + '" hidden>' + m.resto.map(function(t){ return '<p>' + t + '</p>'; }).join('') + '</div>' +
        '<button type="button" class="lm" aria-expanded="false" aria-controls="rest-' + m.id + '">Ler mais</button>' : '');
    box.appendChild(d);
    if (!temMais) return;
    var btn = $('.lm', d), rest = $('.rest', d);
    btn.addEventListener('click', function(){
      var abre = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', abre ? 'true' : 'false'); btn.textContent = abre ? 'Ler menos' : 'Ler mais';
      if (RM) { rest.hidden = !abre; rest.style.height = ''; return; }
      if (abre) {
        rest.hidden = false; rest.style.height = '0px'; rest.offsetHeight; rest.style.height = rest.scrollHeight + 'px';
        fim(rest, function(){ rest.style.height = ''; });
      } else {
        rest.style.height = rest.scrollHeight + 'px'; rest.offsetHeight; rest.style.height = '0px';
        fim(rest, function(){ if (btn.getAttribute('aria-expanded') !== 'true') { rest.hidden = true; rest.style.height = ''; } });
        btn.focus();
      }
    });
  });
  sec.hidden = false; $$('[data-simmers]').forEach(function(x){ x.hidden = false; });
  var cl = $('#cells'); if (cl) cl.classList.add('n7');
})();

/* ---------- fotos ---------- */
var FOT = [], byId = {};
function cover(id){ return 'img/f/' + id + '-l.webp'; }

/* ---------- edições: ano, imagem, dado e filme mudam juntos ---------- */
function filmesDe(e){ return e.filmes || ((e.yt || e.mp4) ? [{yt: e.yt, mp4: e.mp4, filme: e.filme}] : []); }
var yrs = $('#years'), edPic = $('#edPic'), edYr = $('#edYr'), edTxt = $('#edTxt'), edVid = $('#edVid'), edPlay = $('#edPlay'), edGal = $('#edGal'), edCur = null;
S.edicoes.forEach(function(e, i){
  var li = document.createElement('li'), b = document.createElement('button');
  b.type = 'button'; b.textContent = e.ano; b.setAttribute('aria-pressed','false'); b.style.setProperty('--ac', e.cor);
  b.addEventListener('click', function(){ setEd(i); });
  li.appendChild(b); yrs.appendChild(li);
});
function stopVid(){ edVid.classList.remove('on'); edVid.innerHTML = ''; }
function setEd(i){
  var e = S.edicoes[i]; edCur = i; stopVid();
  $$('button', yrs).forEach(function(b, k){ b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
  var ac = $('#edicoes'); ac.style.setProperty('--ac', e.cor);
  edPic.style.opacity = 0;
  setTimeout(function(){ edPic.src = cover(e.foto); edPic.alt = 'SIMM Brasil ' + e.ano + ', ' + e.nome; edPic.onload = function(){ edPic.style.opacity = 1; }; if (edPic.complete) edPic.style.opacity = 1; }, RM ? 0 : 120);
  edYr.textContent = e.ano; edYr.style.setProperty('--ac', e.cor);
  edTxt.innerHTML = '<b>' + e.ano + ' / ' + e.nome + '</b><br>' + e.texto;
  var fs = filmesDe(e); $$('.ed-act .xf').forEach(function(b){ b.parentNode.removeChild(b); });
  edPlay.hidden = !fs.length; if (fs.length) edPlay.textContent = 'Assistir: ' + fs[0].filme;
  fs.slice(1).forEach(function(f, k){ var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost xf'; b.textContent = 'Assistir: ' + f.filme; b.addEventListener('click', function(){ playEd(k + 1); }); edGal.parentNode.insertBefore(b, edGal); });
  edGal.textContent = 'Ver as fotos de ' + e.ano;
}
function playEd(n){
  var e = S.edicoes[edCur]; if (!e) return; var f = filmesDe(e)[n || 0]; if (!f) return;
  track('play_filme', {ano: e.ano, filme: f.filme});
  heroLibera(); pausaTrilha(); edVid.innerHTML = '';
  if (f.oficial && FILME) edVid.innerHTML = filmeTag();
  else if (f.yt) edVid.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/'+f.yt+'?autoplay=1&rel=0&modestbranding=1" title="'+f.filme+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
  else edVid.innerHTML = '<video src="'+f.mp4+'" controls autoplay muted playsinline preload="none"></video>';
  edVid.classList.add('on');
}
edPlay.addEventListener('click', function(){ playEd(0); });
edGal.addEventListener('click', function(){ setYear(String(S.edicoes[edCur].ano), true); $('#galeria').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); });

/* ---------- galeria ---------- */
var grid = $('#grid'), chips = $('#chips'), galMore = $('#galMore'), yearSel = 'todas', full = false, view = [];
var YEARS = ['2026','2025','2024','2023','2022'], ACY = {};
S.edicoes.forEach(function(e){ ACY[e.ano] = e.cor; });
function chip(v, label){
  var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.v = v; b.setAttribute('aria-pressed','false');
  if (ACY[v]) b.style.setProperty('--ac', ACY[v]);
  b.addEventListener('click', function(){ setYear(v, v !== 'todas'); }); chips.appendChild(b);
}
chip('todas','Todas'); YEARS.forEach(function(y){ chip(y, y); });
function setYear(v, all){ yearSel = v; full = !!all || full && v !== 'todas'; if (v === 'todas' && !all) full = false; render(); }
function pickSet(){
  var rows = [];
  if (yearSel === 'todas') {
    YEARS.forEach(function(y){ var l = FOT.filter(function(f){ return f.y == y; }); rows = rows.concat(full ? l : l.slice(0, 6)); });
  } else rows = FOT.filter(function(f){ return f.y == yearSel; });
  return rows;
}
function render(){
  $$('button', chips).forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.v === yearSel ? 'true' : 'false'); });
  view = pickSet(); grid.innerHTML = '';
  var H = innerWidth <= 860 ? 150 : 250;
  view.forEach(function(f, i){
    var a = document.createElement('a'), ar = f.w / f.h;
    a.className = 'gi'; a.href = 'img/f/' + f.id + '-l.webp'; a.setAttribute('aria-label', 'Abrir foto de ' + f.y);
    a.style.flex = ar.toFixed(3) + ' 1 ' + Math.round(ar * H) + 'px';
    a.style.aspectRatio = f.w + ' / ' + f.h;
        a.innerHTML = '<img src="img/f/' + f.id + '-t.webp" alt="SIMM Brasil ' + f.y + '" loading="lazy" width="' + f.w + '" height="' + f.h + '">' + (yearSel === 'todas' ? '<span class="y">' + f.y + '</span>' : '');
    a.addEventListener('click', function(ev){ ev.preventDefault(); openLb(i); });
    grid.appendChild(a); a.style.setProperty('--i', i % 6); if (io && !RM) io.observe(a); else a.classList.add('in');
  });
  var total = FOT.length;
  galMore.hidden = (yearSel !== 'todas') || full;
  galMore.textContent = 'Abrir a galeria completa (' + total + ' fotos)';
}
galMore.addEventListener('click', function(){ full = true; render(); track('galeria_completa'); });

/* ---------- lightbox ---------- */
var lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), li = 0, lastFocus = null;
function showLb(i){
  li = (i + view.length) % view.length; var f = view[li];
  lbImg.src = 'img/f/' + f.id + '-l.webp'; lbImg.alt = 'SIMM Brasil ' + f.y;
  lbCap.textContent = 'SIMM Brasil ' + f.y + '  /  ' + (li + 1) + ' de ' + view.length;
  var n = view[(li + 1) % view.length]; if (n) { var pre = new Image(); pre.src = 'img/f/' + n.id + '-l.webp'; }
}
function openLb(i){ lastFocus = document.activeElement; lb.hidden = false; document.body.style.overflow = 'hidden'; showLb(i); $('#lbX').focus(); }
function closeLb(){ lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
$('#lbX').addEventListener('click', closeLb); $('#lbP').addEventListener('click', function(){ showLb(li - 1); }); $('#lbN').addEventListener('click', function(){ showLb(li + 1); });
lb.addEventListener('click', function(ev){ if (ev.target === lb || ev.target.tagName === 'FIGURE') closeLb(); });
addEventListener('keydown', function(ev){
  if (lb.hidden) return;
  if (ev.key === 'Escape') closeLb(); else if (ev.key === 'ArrowLeft') showLb(li - 1); else if (ev.key === 'ArrowRight') showLb(li + 1);
});
var tx = 0; lb.addEventListener('touchstart', function(e){ tx = e.touches[0].clientX; }, {passive:true});
lb.addEventListener('touchend', function(e){ var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) showLb(li + (d < 0 ? 1 : -1)); }, {passive:true});

/* ---------- dúvidas ---------- */
var fq = $('#faq');
S.faq.forEach(function(q, i){
  var d = document.createElement('details');
  d.innerHTML = '<summary><b>' + pad(i+1) + '</b><span>' + q[0] + '</span><span class="pl" aria-hidden="true">+</span></summary><p>' + q[1] + '</p>';
  fq.appendChild(d);
});

/* ---------- entrada: cada bloco se encaixa ao entrar na tela; menu marca a seção ---------- */
var RV = ['.head', '.idx > li', '.th', '.sm', '.faq details', '.ed .years', '.ed-img', '.ed-txt', '.chips', '.local .big', '.serv2', '.buy-row', '.close .big', '.note', '.reg', '.gal-more'];
var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, {rootMargin:'0px 0px -8% 0px', threshold:.08}) : null;
function reveal(el, i){ el.classList.add('rv'); el.style.setProperty('--i', i || 0); if (io && !RM) io.observe(el); else el.classList.add('in'); }
RV.forEach(function(q){ $$(q).forEach(function(el, i){ reveal(el, i % 6); }); });
$$('.mos .m, .lp-hero').forEach(function(el, i){ el.style.setProperty('--i', i % 5); if (io && !RM) io.observe(el); else el.classList.add('in'); });
var secs = $$('main section[id]'), cells = $$('.c');
if ('IntersectionObserver' in window) {
  var so = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) cells.forEach(function(c){ c.classList.toggle('cur', c.dataset.s === e.target.id); }); }); }, {rootMargin:'-45% 0px -50% 0px'});
  secs.forEach(function(x){ so.observe(x); });
}

/* ---------- dados ---------- */
fetch('fotos.json').then(function(r){ return r.json(); }).then(function(d){
  FOT = d.filter(function(f){ return YEARS.indexOf(String(f.y)) > -1; });
  setEd(S.edicoes.length - 1); render();
}).catch(function(){ setEd(S.edicoes.length - 1); });
})();
